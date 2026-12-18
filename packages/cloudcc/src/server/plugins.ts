import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import type {
  AvailablePlugin, AvailablePluginsResponse, ConnectorAddRequest, ConnectorInfo, ConnectorType, InstalledPlugin, MarketplaceInfo,
  PluginActionResult, PluginComponents, PluginDetails, PluginFileContent, PluginFilesResponse, PluginsOverview, PluginUploadPreview,
  PluginValidation, SkillContent, SkillInfo,
} from '../shared/api.js';
import { HttpError, safeJoin } from './files.js';
import { profileById, tildify } from './indexer.js';
import { closeProbesFor, envFor, probe, withTimeout } from './insight.js';
import { liveForCwd, sessions } from './live.js';
import { extractZip, ZipError } from './unzip.js';
import { connectorIconSources, iconUrl, pluginIconSources } from './icons.js';

// Plugins, skills and MCP connectors of one Claude profile. Reads come from the Claude Code CLI (`claude plugin
// list --json`), the config files and a probe (live MCP status). Changes go through the CLI wherever it has a
// command, always with the profile's CLAUDE_CONFIG_DIR, as argument arrays (never a shell string).

// ---------------- the claude binary ----------------

let binCache: string | undefined;

/** The native binary the Agent SDK runs (its per-platform package), else `claude` on PATH. */
export function claudeBin(): string {
  if (binCache) return binCache;
  const override = process.env.CLOUDCC_CLAUDE_BIN;
  if (override && fs.existsSync(override)) return (binCache = override);
  const exe = process.platform === 'win32' ? 'claude.exe' : 'claude';
  try {
    const req = createRequire(import.meta.url);
    const sdkMain = req.resolve('@anthropic-ai/claude-agent-sdk');
    const sdkReq = createRequire(sdkMain);
    const names = [`@anthropic-ai/claude-agent-sdk-${process.platform}-${process.arch}`];
    if (process.platform === 'linux') names.unshift(`@anthropic-ai/claude-agent-sdk-linux-${process.arch}-musl`);
    for (const n of names) {
      try {
        const bin = path.join(path.dirname(sdkReq.resolve(`${n}/package.json`)), exe);
        if (fs.existsSync(bin)) return (binCache = bin);
      } catch { /* not installed for this platform */ }
    }
  } catch { /* SDK not resolvable */ }
  const dirs = [...(process.env.PATH ?? '').split(path.delimiter), path.join(os.homedir(), '.local', 'bin'), path.join(os.homedir(), '.claude', 'local')];
  for (const d of dirs) {
    const p = path.join(d, exe);
    if (d && fs.existsSync(p)) return (binCache = p);
  }
  throw new HttpError(500, 'Could not find the Claude Code program. Install Claude Code, or set CLOUDCC_CLAUDE_BIN.', 'claudeNotFound');
}

interface CliResult { code: number; stdout: string; stderr: string }

function runCli(profileId: string, args: string[], opts: { cwd?: string; input?: string; timeoutMs?: number } = {}): Promise<CliResult> {
  const env = envFor(profileId);
  delete env.CLAUDE_CODE_ENTRYPOINT;
  env.NO_COLOR = '1';
  return new Promise((resolve, reject) => {
    const child = spawn(claudeBin(), args, { cwd: opts.cwd ?? os.homedir(), env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    let stdout = '';
    let stderr = '';
    const cap = 80 * 1024 * 1024;
    child.stdout.on('data', (d) => { if (stdout.length < cap) stdout += d; });
    child.stderr.on('data', (d) => { if (stderr.length < 1024 * 1024) stderr += d; });
    const timer = setTimeout(() => { child.kill('SIGTERM'); reject(new HttpError(504, `claude ${args.slice(0, 2).join(' ')} took too long`, 'claudeTimeout', { command: `claude ${args.slice(0, 2).join(' ')}` })); }, opts.timeoutMs ?? 60_000);
    child.on('error', (e) => { clearTimeout(timer); reject(new HttpError(500, `Could not run Claude Code: ${e.message}`, 'claudeRunFailed', { detail: e.message })); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code: code ?? 1, stdout, stderr }); });
    child.stdin.on('error', () => { /* closed early */ });
    child.stdin.end(opts.input ?? '');
  });
}

/** The machine-readable result of a --json command: the whole output, or its last JSON line. */
function parseJson<T = Record<string, unknown>>(out: string): T | undefined {
  const t = out.trim();
  if (!t) return undefined;
  try { return JSON.parse(t) as T; } catch { /* several lines */ }
  for (const line of t.split('\n').reverse()) {
    const l = line.trim();
    if (!l.startsWith('{') && !l.startsWith('[')) continue;
    try { return JSON.parse(l) as T; } catch { /* not this one */ }
  }
  return undefined;
}

function cliError(r: CliResult, fallback: string): HttpError {
  const j = parseJson<{ message?: string; error?: string }>(r.stdout);
  const msg = j?.message || j?.error || r.stderr.trim().split('\n').filter(Boolean).slice(-3).join('\n') || r.stdout.trim().split('\n').slice(-3).join('\n') || fallback;
  return new HttpError(400, msg.replace(/^✘\s*/, ''));
}

/** Runs a --json command that reports {outcome}; throws its message when it failed. */
async function runAction(profileId: string, args: string[], opts: { cwd?: string; input?: string; timeoutMs?: number } = {}) {
  const r = await runCli(profileId, args, opts);
  const j = parseJson<{ outcome?: string; message?: string; success?: boolean }>(r.stdout);
  if (r.code !== 0 || j?.outcome === 'failed' || j?.success === false) throw cliError(r, `claude ${args.slice(0, 2).join(' ')} failed`);
  return { result: j, raw: r };
}

// ---------------- profile and folders ----------------

export interface Target { profileId: string; dir: string; cwd: string; projectId?: string }

function claudeJsonPath(dir: string) {
  return path.resolve(dir) === path.join(os.homedir(), '.claude') ? path.join(os.homedir(), '.claude.json') : path.join(dir, '.claude.json');
}

function readJsonFile<T>(file: string): T | undefined {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) as T; } catch { return undefined; }
}

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
function checkName(name: unknown, what: 'skill' | 'plugin'): string {
  if (typeof name !== 'string' || !NAME_RE.test(name)) throw new HttpError(400, `Use lowercase letters, numbers and dashes for the ${what} name (up to 64)`, what === 'skill' ? 'skillNameFormat' : 'pluginNameFormat');
  return name;
}

function skillsDir(t: Target, source: 'personal' | 'project') {
  if (source === 'project') {
    if (!t.projectId) throw new HttpError(400, 'Pick a project first', 'pickProjectFirst');
    return path.join(t.cwd, '.claude', 'skills');
  }
  return path.join(t.dir, 'skills');
}

function isDir(p: string) { try { return fs.statSync(p).isDirectory(); } catch { return false; } }
function isLink(p: string) { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } }

/**
 * Refuses to write `file` when it is a link, or when its real folder is outside `base`. A cloned repo can ship
 * .claude/skills/x/SKILL.md (or a folder on the way) as a link to a file elsewhere, like a shell profile.
 */
function checkInside(base: string, file: string, code: 'skillLinked' | 'linkedFolder') {
  if (isLink(file)) throw new HttpError(403, 'This file is a link to another place; edit it there', code);
  let real: string;
  let baseReal: string;
  try {
    real = fs.realpathSync(path.dirname(file));
    baseReal = fs.realpathSync(base);
  } catch { return; } // nothing there yet: mkdir/write will create it inside base
  if (real !== baseReal && !real.startsWith(baseReal + path.sep)) throw new HttpError(403, 'This file is in a linked folder; edit it there', code);
}

/**
 * A project's skills folder must really be inside the project: a cloned repo can make .claude or .claude/skills a
 * link to anywhere (~/.ssh). Checked before anything is created. (The personal skills folder may be a link: the
 * person made it.)
 */
function checkProjectBase(t: Target, source: 'personal' | 'project', base: string) {
  if (source !== 'project') return;
  let rootReal: string;
  try { rootReal = fs.realpathSync(t.cwd); } catch { return; }
  let p = path.resolve(base);
  while (!fs.existsSync(p) && path.dirname(p) !== p) p = path.dirname(p);
  const real = fs.realpathSync(p);
  if (real !== rootReal && !real.startsWith(rootReal + path.sep)) throw new HttpError(403, 'This skills folder is a link to another place', 'skillLinked');
}

/** Moves a folder into the skills folder's .trash (as Claude Code does) instead of deleting it. */
function toTrash(base: string, target: string) {
  const trash = path.join(base, '.trash');
  fs.mkdirSync(trash, { recursive: true });
  const dest = path.join(trash, `${Date.now()}-cloudcc-${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(dest);
  const to = path.join(dest, path.basename(target));
  try { fs.renameSync(target, to); } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EXDEV') throw e;
    fs.cpSync(target, to, { recursive: true, verbatimSymlinks: true }); // another disk: copy, then remove
    fs.rmSync(target, { recursive: true });
  }
}

// ---------------- frontmatter ----------------

function unquote(v: string) {
  const s = v.trim();
  if (s.startsWith('"') && s.endsWith('"')) { try { return JSON.parse(s) as string; } catch { return s.slice(1, -1); } }
  if (s.startsWith("'") && s.endsWith("'")) return s.slice(1, -1).replace(/''/g, "'");
  return s;
}

/** Reads the YAML frontmatter keys Claude Code uses (simple scalars, folded continuations, > and | blocks). */
export function parseFrontmatter(text: string): { data: Record<string, string>; body: string; rawLines: string[] } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { data: {}, body: text, rawLines: [] };
  const data: Record<string, string> = {};
  const lines = m[1].split(/\r?\n/);
  let key = '';
  let block = false;
  for (const line of lines) {
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (kv && !/^\s/.test(line)) {
      key = kv[1];
      const v = kv[2];
      block = v === '>' || v === '|' || v === '>-' || v === '|-';
      data[key] = block ? '' : unquote(v);
    } else if (key && /^\s+\S/.test(line)) {
      data[key] = (data[key] ? data[key] + ' ' : '') + line.trim();
      if (!block) data[key] = unquote(data[key]);
    }
  }
  return { data, body: text.slice(m[0].length), rawLines: lines };
}

function yamlScalar(v: string) {
  const one = v.replace(/\s*\n\s*/g, ' ').trim();
  return /^[A-Za-z0-9(][^:#\n"']*$/.test(one) && !/\s$/.test(one) ? one : JSON.stringify(one);
}

function skillFile(name: string, description: string, body: string, keep: string[] = []) {
  const front = [`name: ${name}`, `description: ${yamlScalar(description)}`, ...keep];
  return `---\n${front.join('\n')}\n---\n\n${body.replace(/^\s*\n/, '')}${body.endsWith('\n') ? '' : '\n'}`;
}

/** Frontmatter lines other than name and description (with their continuation lines), to keep on edit. */
function otherFrontLines(rawLines: string[]) {
  const out: string[] = [];
  let skip = false;
  for (const line of rawLines) {
    const kv = /^([A-Za-z0-9_-]+):/.exec(line);
    if (kv && !/^\s/.test(line)) skip = kv[1] === 'name' || kv[1] === 'description';
    if (!skip) out.push(line);
  }
  return out;
}

function readSkillMeta(dir: string): { name?: string; description?: string } | undefined {
  try {
    const text = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8').slice(0, 64 * 1024);
    const { data } = parseFrontmatter(text);
    return { name: data.name, description: data.description };
  } catch { return undefined; }
}

// ---------------- plugin contents ----------------

function listMd(dir: string) {
  try { return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')); } catch { return []; }
}

function skillDirsUnder(dir: string) {
  try {
    return fs.readdirSync(dir).filter((d) => !d.startsWith('.') && fs.existsSync(path.join(dir, d, 'SKILL.md')));
  } catch { return []; }
}

/** The MCP servers a plugin folder declares: .mcp.json (with or without the mcpServers key) and the manifest. */
function mcpServersIn(root: string, manifest?: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const file = readJsonFile<Record<string, unknown>>(path.join(root, '.mcp.json'));
  if (file && typeof file === 'object') {
    const inner = file.mcpServers;
    const servers = inner && typeof inner === 'object' && !Array.isArray(inner) ? inner as Record<string, unknown> : file;
    for (const [k, v] of Object.entries(servers)) if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = v;
  }
  const m = manifest?.mcpServers;
  if (m && typeof m === 'object' && !Array.isArray(m)) {
    const mm = m as Record<string, unknown>;
    const servers = mm.mcpServers && typeof mm.mcpServers === 'object' ? mm.mcpServers as Record<string, unknown> : mm;
    for (const [k, v] of Object.entries(servers)) if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = v;
  }
  return out;
}

/** Counts what a plugin folder holds, from its manifest and the usual folders. */
export function scanPlugin(root: string | undefined, knownServers?: Record<string, unknown>): PluginComponents {
  const c: PluginComponents = { skills: [], agents: [], commands: [], mcpServers: [], hooks: 0, lspServers: 0 };
  if (!root || !isDir(root)) {
    if (knownServers) c.mcpServers = Object.keys(knownServers);
    return c;
  }
  const manifest = readJsonFile<Record<string, unknown>>(path.join(root, '.claude-plugin', 'plugin.json')) ?? {};
  const skills = new Set<string>();
  const skillPaths = Array.isArray(manifest.skills) ? manifest.skills as string[] : typeof manifest.skills === 'string' ? [manifest.skills] : [];
  for (const rel of ['skills', ...skillPaths]) {
    const p = path.resolve(root, rel);
    if (!p.startsWith(path.resolve(root))) continue;
    if (fs.existsSync(path.join(p, 'SKILL.md'))) skills.add(readSkillMeta(p)?.name || path.basename(p));
    for (const d of skillDirsUnder(p)) skills.add(readSkillMeta(path.join(p, d))?.name || d);
  }
  c.skills = [...skills];
  c.agents = listMd(path.join(root, 'agents'));
  c.commands = listMd(path.join(root, 'commands'));
  const servers = new Set<string>(Object.keys(knownServers ?? {}));
  for (const k of Object.keys(mcpServersIn(root, manifest))) servers.add(k);
  c.mcpServers = [...servers];
  const hooks = readJsonFile<{ hooks?: Record<string, unknown[]> }>(path.join(root, 'hooks', 'hooks.json'));
  c.hooks = Object.values(hooks?.hooks ?? {}).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0);
  const lsp = readJsonFile<Record<string, unknown>>(path.join(root, '.lsp.json'));
  c.lspServers = lsp ? Object.keys(lsp).length : 0;
  return c;
}

// ---------------- icons ----------------

interface MarketEntry { name?: string; source?: unknown; homepage?: string; repository?: unknown; author?: unknown }
interface MarketHit { e: MarketEntry; dir: string; owner?: string }

const marketIdx = new Map<string, { at: number; map: Map<string, MarketHit> }>();

/** The marketplace.json entries of the profile's marketplaces on disk, by plugin id (read again after a minute). */
function marketIndex(dir: string): Map<string, MarketHit> {
  const hit = marketIdx.get(dir);
  if (hit && Date.now() - hit.at < 60_000) return hit.map;
  const map = new Map<string, MarketHit>();
  const known = readJsonFile<Record<string, { source?: { repo?: string; url?: string }; installLocation?: string }>>(path.join(dir, 'plugins', 'known_marketplaces.json')) ?? {};
  for (const [market, m] of Object.entries(known)) {
    if (!m?.installLocation) continue;
    const mdir = path.resolve(m.installLocation);
    const j = readJsonFile<{ owner?: { name?: string }; plugins?: MarketEntry[] }>(path.join(mdir, '.claude-plugin', 'marketplace.json'));
    const owner = githubOwnerOf(m.source?.repo ?? m.source?.url);
    for (const e of j?.plugins ?? []) if (e && typeof e.name === 'string') map.set(`${e.name}@${market}`, { e, dir: mdir, owner });
  }
  marketIdx.set(dir, { at: Date.now(), map });
  return map;
}

function githubOwnerOf(u: unknown) {
  return typeof u === 'string' ? /^(?:https?:\/\/github\.com\/)?([A-Za-z0-9-]+)\/[\w.-]+/.exec(u)?.[1] : undefined;
}

const urlOf = (v: unknown): string | undefined => (typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as { url?: unknown }).url === 'string' ? (v as { url: string }).url : undefined);
const authorOf = (v: unknown) => (typeof v === 'string' ? { name: v.replace(/\s*[<(].*$/, '') } : v && typeof v === 'object' ? v as { name?: string; url?: string } : undefined);

/** The icon URL of a plugin, from its folder (installed, or kept inside a marketplace) and its listing. */
function pluginIcon(t: Target, id: string, opts: { root?: string; source?: CliAvailable['source']; manifest?: Record<string, unknown> } = {}): string | undefined {
  const m = marketIndex(t.dir).get(id);
  let root = opts.root;
  const ms = m?.e.source;
  if (!root && m && typeof ms === 'string') {
    const r = path.resolve(m.dir, ms);
    if (r.startsWith(m.dir + path.sep)) root = r;
  }
  const src = opts.source && typeof opts.source === 'object' ? opts.source : undefined;
  const msrc = ms && typeof ms === 'object' ? ms as { url?: string; repo?: string } : undefined;
  const man = opts.manifest ?? (root ? readJsonFile<Record<string, unknown>>(path.join(root, '.claude-plugin', 'plugin.json')) : undefined);
  const author = authorOf(m?.e.author) ?? authorOf(man?.author);
  return iconUrl(pluginIconSources({
    root,
    homepage: urlOf(m?.e.homepage) ?? urlOf(man?.homepage),
    repositories: [urlOf(m?.e.repository), msrc?.url, msrc?.repo, src?.url, src?.repo, urlOf(man?.repository)],
    authorName: author?.name,
    authorUrl: author?.url,
    marketOwner: m?.owner,
    mcpUrls: root ? Object.values(mcpServersIn(root, man)).map((c) => (c && typeof c === 'object' ? urlOf(c) : undefined)).filter((u): u is string => !!u).slice(0, 3) : undefined,
  }));
}

// ---------------- installed plugins ----------------

interface CliPlugin {
  id: string; version?: string; scope: string; enabled: boolean; installPath?: string; installedAt?: string; lastUpdated?: string;
  mcpServers?: Record<string, unknown>; displayName?: string; summary?: string; category?: string; lock?: string; projectEnabled?: boolean;
}

function splitId(id: string) {
  const at = id.lastIndexOf('@');
  return at > 0 ? { name: id.slice(0, at), marketplace: id.slice(at + 1) } : { name: id, marketplace: '' };
}

async function cliPlugins(t: Target): Promise<CliPlugin[]> {
  const r = await runCli(t.profileId, ['plugin', 'list', '--json'], { cwd: t.cwd, timeoutMs: 45_000 });
  const list = parseJson<CliPlugin[]>(r.stdout);
  if (!Array.isArray(list)) throw cliError(r, 'Could not list plugins');
  return list;
}

function toInstalled(t: Target, p: CliPlugin): InstalledPlugin {
  const { name, marketplace } = splitId(p.id);
  const builtin = marketplace === 'builtin';
  const root = p.installPath;
  const manifest = root ? readJsonFile<{ description?: string; displayName?: string } & Record<string, unknown>>(path.join(root, '.claude-plugin', 'plugin.json')) : undefined;
  const skillsRoot = path.resolve(t.dir, 'skills') + path.sep;
  return {
    id: p.id,
    name,
    marketplace,
    displayName: p.displayName ?? manifest?.displayName,
    description: p.summary ?? manifest?.description,
    version: p.version && p.version !== 'unknown' ? p.version : undefined,
    scope: builtin ? 'builtin' : p.scope,
    enabled: p.enabled,
    locked: p.lock === 'on' || p.lock === 'off' || p.scope === 'managed',
    builtin,
    editable: marketplace === 'skills-dir' && !!root && path.resolve(root).startsWith(skillsRoot) && !isLink(root),
    displayPath: root ? tildify(root) : undefined,
    components: builtin ? { skills: [], agents: [], commands: [], mcpServers: [], hooks: 0, lspServers: 0 } : scanPlugin(root, p.mcpServers),
    installedAt: p.installedAt,
    lastUpdated: p.lastUpdated,
    category: p.category,
    icon: builtin ? undefined : pluginIcon(t, p.id, { root, manifest }),
  };
}

// ---------------- skills ----------------

function listSkills(t: Target, plugins: InstalledPlugin[], pluginRoots: Map<string, string>): SkillInfo[] {
  const out: SkillInfo[] = [];
  const personal = path.join(t.dir, 'skills');
  for (const d of safeReaddir(personal)) {
    if (d.startsWith('.') || d === 'synced') continue;
    const dir = path.join(personal, d);
    if (fs.existsSync(path.join(dir, '.claude-plugin', 'plugin.json'))) continue; // a skills-dir plugin, listed with plugins
    if (!fs.existsSync(path.join(dir, 'SKILL.md'))) continue;
    const meta = readSkillMeta(dir);
    out.push({ name: d, description: meta?.description, source: 'personal', displayPath: tildify(dir), editable: !isLink(dir) });
  }
  if (t.projectId) {
    const proj = path.join(t.cwd, '.claude', 'skills');
    for (const d of skillDirsUnder(proj)) {
      const dir = path.join(proj, d);
      out.push({ name: d, description: readSkillMeta(dir)?.description, source: 'project', displayPath: dir, editable: !isLink(dir) });
    }
  }
  const synced = path.join(personal, 'synced');
  const seen = new Set<string>();
  for (const bucket of safeReaddir(synced)) {
    if (bucket.startsWith('.')) continue;
    for (const d of skillDirsUnder(path.join(synced, bucket))) {
      if (seen.has(d)) continue;
      seen.add(d);
      out.push({ name: d, description: readSkillMeta(path.join(synced, bucket, d))?.description, source: 'claude.ai', displayPath: 'claude.ai', editable: false });
    }
  }
  for (const p of plugins) {
    if (p.builtin) continue;
    const root = pluginRoots.get(p.id);
    for (const s of p.components.skills) {
      let description: string | undefined;
      if (root) description = readSkillMeta(path.join(root, 'skills', s))?.description ?? (s === p.name ? readSkillMeta(root)?.description : undefined);
      out.push({ name: s, description, source: 'plugin', plugin: p.id, displayPath: p.displayPath ?? p.id, editable: false });
    }
  }
  return out;
}

function safeReaddir(dir: string) { try { return fs.readdirSync(dir); } catch { return []; } }

export function readSkill(t: Target, source: 'personal' | 'project', name: string): SkillContent {
  const dir = path.join(skillsDir(t, source), checkName(name, 'skill'));
  let text: string;
  try { text = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'); } catch { throw new HttpError(404, 'Skill not found', 'skillNotFound'); }
  const { data, body } = parseFrontmatter(text);
  return { name, description: data.description ?? '', body: body.replace(/^\r?\n/, ''), source, displayPath: source === 'personal' ? tildify(dir) : dir };
}

export async function writeSkill(t: Target, source: 'personal' | 'project', name: string, description: string, body: string, create: boolean): Promise<PluginActionResult> {
  checkName(name, 'skill');
  if (typeof description !== 'string' || !description.trim()) throw new HttpError(400, 'Describe when Claude should use this skill', 'skillDescriptionNeeded');
  if (description.length > 1024) throw new HttpError(400, 'Keep the description under 1024 characters', 'skillDescriptionTooLong');
  if (typeof body !== 'string' || body.length > 512 * 1024) throw new HttpError(400, 'The skill text is too long', 'skillTooLong');
  const base = skillsDir(t, source);
  const dir = path.join(base, name);
  const file = path.join(dir, 'SKILL.md');
  checkProjectBase(t, source, base);
  if (create) {
    if (fs.existsSync(dir)) throw new HttpError(409, `A skill named ${name} already exists`, 'skillExists', { name });
    fs.mkdirSync(dir, { recursive: true });
    checkInside(base, file, 'skillLinked');
    fs.writeFileSync(file, skillFile(name, description, body));
  } else {
    if (!fs.existsSync(file)) throw new HttpError(404, 'Skill not found', 'skillNotFound');
    if (isLink(dir)) throw new HttpError(403, 'This skill is linked from another folder; edit it there', 'skillLinked');
    checkInside(base, file, 'skillLinked');
    const { rawLines } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    fs.writeFileSync(file, skillFile(name, description, body, otherFrontLines(rawLines)));
  }
  return { ok: true, ...(await applyChange(t.profileId, 'skills')) };
}

export async function deleteSkill(t: Target, source: 'personal' | 'project', name: string): Promise<PluginActionResult> {
  const base = skillsDir(t, source);
  const dir = path.join(base, checkName(name, 'skill'));
  if (!fs.existsSync(path.join(dir, 'SKILL.md'))) throw new HttpError(404, 'Skill not found', 'skillNotFound');
  if (isLink(dir)) fs.unlinkSync(dir); // only the link; the linked folder stays
  else toTrash(path.join(t.dir, 'skills'), dir); // the profile's trash, never inside a repository
  return { ok: true, message: `Removed ${name}`, code: 'removed' as const, params: { name }, ...(await applyChange(t.profileId, 'skills')) };
}

// ---------------- connectors (MCP servers) ----------------

interface McpConfig { type?: string; url?: string; command?: string; args?: string[]; env?: Record<string, string>; headers?: Record<string, string> }

// Long opaque path parts are often keys put in the URL itself (https://host/mcp/<key>/sse).
const OPAQUE_PART = /^[A-Za-z0-9_-]{24,}$/;
function maskUrl(u: string) {
  try {
    const url = new URL(u);
    if (url.username || url.password) { url.username = url.username ? '•••' : ''; url.password = url.password ? '•••' : ''; }
    for (const k of [...url.searchParams.keys()]) url.searchParams.set(k, '•••');
    url.pathname = url.pathname.split('/').map((p) => (OPAQUE_PART.test(p) ? '•••' : p)).join('/');
    return url.toString().replace(/%E2%80%A2/g, '•');
  } catch { return u.replace(/\?.*$/, '?•••'); }
}

/** Hides secrets inside free text (MCP errors, args): auth headers, bearer tokens, NAME_KEY=value, keys in URLs. */
export function redactSecrets(text: string) {
  return text
    .replace(/\b(authorization|proxy-authorization|x-api-key|api-key|cookie)(\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;]+(\s+[^\s,;]+)?)/gi, (_m, k, sep) => `${k}${sep}•••`)
    .replace(/\b(bearer|basic|token)\s+[A-Za-z0-9._~+/=-]{8,}/gi, (_m, k) => `${k} •••`)
    .replace(/\b([A-Za-z_][A-Za-z0-9_]*(KEY|TOKEN|SECRET|PASSWORD|PASS|AUTH)[A-Za-z0-9_]*=)[^\s&"']+/gi, '$1•••')
    .replace(/\b(sk|pk|ghp|gho|ghs|github_pat|glpat|xox[abp])[-_][A-Za-z0-9_-]{12,}/g, '•••')
    .replace(/https?:\/\/[^\s"'<>]+/g, (u) => maskUrl(u));
}

const SECRET_ARG = /^(--?[\w-]*(key|token|secret|password|auth)[\w-]*=).+$/i;
const SECRET_ENV_ARG = /^([A-Za-z_][A-Za-z0-9_]*(KEY|TOKEN|SECRET|PASSWORD|PASS|AUTH)[A-Za-z0-9_]*=).+$/i;
function maskArgs(args: string[] = []) {
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = String(args[i]);
    const prev = String(args[i - 1] ?? '');
    if (SECRET_ARG.test(a)) out.push(a.replace(SECRET_ARG, '$1•••'));
    else if (SECRET_ENV_ARG.test(a)) out.push(a.replace(SECRET_ENV_ARG, '$1•••'));
    else if (/^(--header|-H|--headers|--env|-e)$/.test(prev)) out.push(a.replace(/^([^:=]+[:=]\s*).*$/, '$1•••'));
    else if (/^--?[\w-]*(key|token|secret|password|auth)[\w-]*$/i.test(prev)) out.push('•••');
    else if (/^(sk|pk|ghp|gho|xox[abp])[-_][A-Za-z0-9_-]{12,}$/.test(a) || /^[A-Za-z0-9_-]{32,}$/.test(a)) out.push('•••');
    else if (/^https?:\/\//i.test(a)) out.push(maskUrl(a));
    else out.push(redactSecrets(a));
  }
  return out;
}

function typeOf(c: { type?: string; url?: string; command?: string } | undefined): ConnectorType {
  const t = c?.type;
  if (t === 'claudeai-proxy') return 'claude.ai';
  if (t === 'http' || t === 'sse' || t === 'ws' || t === 'sdk') return t;
  if (t === 'stdio' || (!t && c?.command)) return 'stdio';
  if (!t && c?.url) return 'http';
  return 'other';
}

function describeConfig(c: McpConfig | undefined): Pick<ConnectorInfo, 'type' | 'target' | 'envKeys' | 'headerKeys'> {
  const type = typeOf(c);
  if (!c) return { type };
  const target = c.url ? maskUrl(c.url) : c.command ? [c.command, ...maskArgs(c.args)].join(' ') : undefined;
  return {
    type,
    target: type === 'claude.ai' ? undefined : target,
    envKeys: c.env && Object.keys(c.env).length ? Object.keys(c.env) : undefined,
    headerKeys: c.headers && Object.keys(c.headers).length ? Object.keys(c.headers) : undefined,
  };
}

interface ClaudeJson { mcpServers?: Record<string, McpConfig>; projects?: Record<string, { mcpServers?: Record<string, McpConfig>; disabledMcpServers?: string[] }> }

async function listConnectors(t: Target): Promise<{ list: ConnectorInfo[]; error?: string }> {
  const cj = readJsonFile<ClaudeJson>(claudeJsonPath(t.dir)) ?? {};
  const projectCfg = cj.projects?.[t.cwd];
  const disabled = new Set(projectCfg?.disabledMcpServers ?? []);
  const files = new Map<string, { scope: 'user' | 'local' | 'project'; cfg: McpConfig }>();
  for (const [n, cfg] of Object.entries(cj.mcpServers ?? {})) files.set(n, { scope: 'user', cfg });
  if (t.projectId) {
    for (const [n, cfg] of Object.entries(projectCfg?.mcpServers ?? {})) files.set(n, { scope: 'local', cfg });
    const mcp = readJsonFile<{ mcpServers?: Record<string, McpConfig> }>(path.join(t.cwd, '.mcp.json'));
    for (const [n, cfg] of Object.entries(mcp?.mcpServers ?? {})) files.set(n, { scope: 'project', cfg });
  }

  let status: Awaited<ReturnType<ReturnType<typeof probe>['mcpServerStatus']>> = [];
  let error: string | undefined;
  try {
    const q = probe(t.profileId, t.cwd);
    status = await withTimeout(q.mcpServerStatus(), 25_000, 'Reading connectors');
    for (let i = 0; i < 4 && status.some((s) => s.status === 'pending'); i++) {
      await new Promise((r) => setTimeout(r, 1000));
      status = await q.mcpServerStatus();
    }
  } catch (e) { error = redactSecrets((e as Error).message); }

  const out: ConnectorInfo[] = [];
  const done = new Set<string>();
  for (const s of status) {
    const f = files.get(s.name);
    const scope = f?.scope ?? s.scope ?? (s as { source?: string }).source ?? 'other';
    const plugin = /^plugin:([^:]+):/.exec(s.name)?.[1];
    const displayName = s.name.replace(/^claude\.ai /, '').replace(/^plugin:[^:]+:/, '');
    const cfg = (f?.cfg ?? s.config) as McpConfig | undefined;
    out.push({
      name: s.name,
      displayName,
      scope: plugin ? 'plugin' : scope,
      plugin,
      ...describeConfig((f?.cfg ?? s.config) as McpConfig | undefined),
      status: s.status,
      error: s.error ? redactSecrets(s.error).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300) : undefined,
      tools: (s.tools ?? []).map((x) => x.name),
      enabled: s.status !== 'disabled' && !disabled.has(s.name),
      removable: !!f,
      toggleable: !!t.projectId,
      icon: plugin ? undefined : iconUrl(connectorIconSources(displayName, cfg?.url)),
    });
    done.add(s.name);
  }
  for (const [n, f] of files) {
    if (done.has(n)) continue;
    out.push({ name: n, displayName: n, scope: f.scope, ...describeConfig(f.cfg), enabled: !disabled.has(n), removable: true, toggleable: !!t.projectId, icon: iconUrl(connectorIconSources(n, f.cfg.url)) });
  }
  for (const n of disabled) {
    if (done.has(n) || files.has(n)) continue;
    out.push({ name: n, displayName: n.replace(/^claude\.ai /, ''), icon: iconUrl(connectorIconSources(n.replace(/^claude\.ai /, ''))), scope: n.startsWith('claude.ai ') ? 'claudeai' : 'other', type: n.startsWith('claude.ai ') ? 'claude.ai' : 'other', status: 'disabled', enabled: false, removable: false, toggleable: !!t.projectId });
  }
  return { list: out, error };
}

export async function addConnector(t: Target, req: ConnectorAddRequest): Promise<PluginActionResult> {
  const name = String(req.name ?? '').trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(name)) throw new HttpError(400, 'Use letters, numbers, dots, dashes or underscores for the name', 'connectorNameFormat');
  if (!['user', 'local', 'project'].includes(req.scope)) throw new HttpError(400, 'Pick where to add it', 'pickScope');
  if (req.scope !== 'user' && !t.projectId) throw new HttpError(400, 'Pick a project to add it there', 'pickProjectForScope');
  const clean = (o?: Record<string, string>) => {
    const r: Record<string, string> = {};
    for (const [k, v] of Object.entries(o ?? {})) if (k.trim()) r[k.trim()] = String(v ?? '');
    return Object.keys(r).length ? r : undefined;
  };
  let cfg: Record<string, unknown>;
  if (req.type === 'stdio') {
    const command = String(req.command ?? '').trim();
    if (!command) throw new HttpError(400, 'Enter the command that starts the server', 'commandNeeded');
    if (req.confirm !== true) throw new HttpError(428, 'A local server runs a program on this computer. Confirm to add it.', 'confirmLocalServer');
    cfg = { type: 'stdio', command, args: (req.args ?? []).map(String).filter((a) => a !== ''), env: clean(req.env) };
  } else if (req.type === 'http' || req.type === 'sse') {
    const url = String(req.url ?? '').trim();
    try { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) throw new Error(); } catch { throw new HttpError(400, 'Enter an http or https URL', 'urlNeeded'); }
    cfg = { type: req.type, url, headers: clean(req.headers) };
  } else throw new HttpError(400, 'Pick a server type', 'pickServerType');
  await runAction(t.profileId, ['mcp', 'add-json', '-s', req.scope, name, '-'], { cwd: t.cwd, input: JSON.stringify(cfg), timeoutMs: 30_000 });
  return { ok: true, message: `Added ${name}`, code: 'added' as const, params: { name }, ...(await applyChange(t.profileId, 'plugins')) };
}

export async function removeConnector(t: Target, name: string, scope: string): Promise<PluginActionResult> {
  if (!['user', 'local', 'project'].includes(scope)) throw new HttpError(400, 'This connector cannot be removed here', 'connectorNotRemovable');
  if (scope !== 'user' && !t.projectId) throw new HttpError(400, 'Pick the project it belongs to', 'pickConnectorProject');
  await runAction(t.profileId, ['mcp', 'remove', '-s', scope, String(name)], { cwd: t.cwd, timeoutMs: 30_000 });
  return { ok: true, message: `Removed ${name}`, ...(await applyChange(t.profileId, 'plugins')) };
}

function disabledList(file: string, cwd: string): string[] {
  return readJsonFile<ClaudeJson>(file)?.projects?.[cwd]?.disabledMcpServers ?? [];
}

/** Turns a connector on or off for one folder. Claude Code keeps this in projects[folder].disabledMcpServers. */
export async function toggleConnector(t: Target, name: string, enabled: boolean): Promise<PluginActionResult> {
  if (!t.projectId) throw new HttpError(400, 'Pick a project: Claude Code turns connectors on and off per folder', 'connectorToggleNeedsProject');
  if (typeof name !== 'string' || !name) throw new HttpError(400, 'Bad request', 'badRequest');
  const file = claudeJsonPath(t.dir);
  // The SDK's toggleMcpServer only changes the running process (checked: it does not save), and Claude Code has
  // no CLI command for it, so save it the way /mcp does: projects[folder].disabledMcpServers in .claude.json.
  // Careful edit of that one key: re-read right before writing, write to a temp file, then rename.
  if (disabledList(file, t.cwd).includes(name) === !enabled) return { ok: true, reloaded: 0, pending: 0 };
  const raw = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '{}';
  const j = JSON.parse(raw) as ClaudeJson & Record<string, unknown>;
  j.projects ??= {};
  const proj = (j.projects[t.cwd] ??= {});
  const list = new Set(proj.disabledMcpServers ?? []);
  if (enabled) list.delete(name); else list.add(name);
  proj.disabledMcpServers = [...list];
  const tmp = `${file}.cloudcc-${process.pid}.tmp`;
  const mode = fs.existsSync(file) ? fs.statSync(file).mode & 0o777 : 0o600;
  fs.writeFileSync(tmp, JSON.stringify(j, null, 2), { mode });
  if ((fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '{}') !== raw) { fs.unlinkSync(tmp); throw new HttpError(409, 'Claude Code changed its settings at the same moment. Try again.', 'settingsRace'); }
  fs.renameSync(tmp, file);
  // A chat open in this folder gets the change now too (connecting a server can take a while: do not wait).
  liveForCwd(t.profileId, t.cwd)?.toggleMcpServer(name, enabled).catch(() => undefined);
  closeProbesFor(t.profileId);
  return { ok: true, reloaded: 0, pending: 0 };
}

// ---------------- overview ----------------

let cliVersion: string | undefined;

export async function overview(t: Target): Promise<PluginsOverview> {
  const [list, conn, markets] = await Promise.all([
    cliPlugins(t),
    listConnectors(t),
    marketplaces(t).catch(() => [] as MarketplaceInfo[]),
  ]);
  if (!cliVersion) runCli(t.profileId, ['--version'], { timeoutMs: 15_000 }).then((r) => { cliVersion = r.stdout.trim().split(' ')[0] || undefined; }).catch(() => undefined);
  const plugins = list.map((p) => toInstalled(t, p));
  const roots = new Map(list.filter((p) => p.installPath).map((p) => [p.id, p.installPath!]));
  // a connector a plugin ships shows that plugin's icon
  for (const c of conn.list) {
    if (c.icon || !c.plugin) continue;
    c.icon = plugins.find((p) => p.name === c.plugin || p.id === c.plugin)?.icon;
  }
  return {
    profileId: t.profileId,
    projectId: t.projectId,
    cwd: t.cwd,
    plugins,
    skills: listSkills(t, plugins, roots),
    connectors: conn.list,
    connectorsError: conn.error,
    marketplaces: markets,
    cliVersion,
  };
}

// ---------------- marketplaces and the catalog ----------------

interface CliMarket { name: string; source: string; repo?: string; url?: string; path?: string; installLocation?: string }

async function cliMarketplaces(t: Target): Promise<CliMarket[]> {
  const r = await runCli(t.profileId, ['plugin', 'marketplace', 'list', '--json'], { cwd: t.cwd, timeoutMs: 30_000 });
  const list = parseJson<CliMarket[]>(r.stdout);
  if (!Array.isArray(list)) throw cliError(r, 'Could not list marketplaces');
  return list;
}

async function marketplaces(t: Target): Promise<MarketplaceInfo[]> {
  const list = await cliMarketplaces(t);
  const avail = availCache.get(t.profileId);
  return list.map((m) => ({
    name: m.name,
    source: m.source,
    repo: m.repo,
    url: m.url,
    displayPath: m.installLocation ? tildify(m.installLocation) : m.path ? tildify(m.path) : undefined,
    pluginCount: avail ? avail.list.filter((p) => p.marketplaceName === m.name).length : undefined,
  }));
}

interface CliAvailable { pluginId: string; name: string; description?: string; marketplaceName: string; installCount?: number; version?: string; source?: string | { source?: string; url?: string; repo?: string; path?: string; command?: string } }

const availCache = new Map<string, { at: number; list: CliAvailable[]; installed: Set<string>; markets: Map<string, string> }>();
const AVAIL_TTL = 10 * 60_000;

async function catalog(t: Target, fresh = false) {
  const hit = availCache.get(t.profileId);
  if (hit && !fresh && Date.now() - hit.at < AVAIL_TTL) return hit;
  const [r, markets] = await Promise.all([
    runCli(t.profileId, ['plugin', 'list', '--available', '--json'], { timeoutMs: 120_000 }),
    cliMarketplaces(t).catch(() => [] as CliMarket[]),
  ]);
  const j = parseJson<{ installed?: CliPlugin[]; available?: CliAvailable[] }>(r.stdout);
  if (!j || !Array.isArray(j.available)) throw cliError(r, 'Could not read the plugin catalog');
  const entry = {
    at: Date.now(),
    list: j.available.filter((p) => p && typeof p.pluginId === 'string'),
    installed: new Set((j.installed ?? []).map((p) => p.id)),
    markets: new Map(markets.filter((m) => m.installLocation).map((m) => [m.name, m.installLocation!])),
  };
  availCache.set(t.profileId, entry);
  return entry;
}

function sourceLabel(s: CliAvailable['source']) {
  if (!s) return 'Unknown source';
  if (typeof s === 'string') return 'Included in the marketplace';
  if (s.source === 'command' && s.command) return `Installed by running a command: ${s.command}`;
  if (s.repo) return `github.com/${s.repo}`;
  if (s.url) return s.url.replace(/^https?:\/\//, '').replace(/\.git$/, '');
  return s.source ?? 'Unknown source';
}

export async function available(t: Target, q: string, marketplace: string, page: number, pageSize: number, fresh: boolean): Promise<AvailablePluginsResponse> {
  const c = await catalog(t, fresh);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  let list = c.list;
  if (marketplace) list = list.filter((p) => p.marketplaceName === marketplace);
  if (words.length) {
    list = list.filter((p) => {
      const hay = `${p.name} ${p.description ?? ''} ${p.marketplaceName}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    // name matches first, then popularity
    const score = (p: CliAvailable) => (p.name.toLowerCase().includes(words[0]) ? 1 : 0);
    list = [...list].sort((a, b) => score(b) - score(a) || (b.installCount ?? 0) - (a.installCount ?? 0));
  } else list = [...list].sort((a, b) => (b.installCount ?? 0) - (a.installCount ?? 0));
  // The same plugin is often listed by two marketplaces: keep the most installed copy.
  const seen = new Set<string>();
  list = list.filter((p) => { const k = `${p.name}\u0000${p.source && typeof p.source === 'object' ? p.source.url ?? p.source.repo ?? '' : p.marketplaceName}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const size = Math.min(Math.max(pageSize || 30, 1), 100);
  const pg = Math.max(page || 0, 0);
  const items: AvailablePlugin[] = list.slice(pg * size, pg * size + size).map((p) => ({
    id: p.pluginId,
    name: p.name,
    description: p.description,
    marketplace: p.marketplaceName,
    installCount: p.installCount,
    version: p.version,
    sourceLabel: sourceLabel(p.source),
    installed: c.installed.has(p.pluginId),
    icon: pluginIcon(t, p.pluginId, { source: p.source }),
  }));
  return { total: list.length, page: pg, pageSize: size, items, marketplaces: [...new Set(c.list.map((p) => p.marketplaceName))], cachedAt: c.at };
}

export async function details(t: Target, id: string): Promise<PluginDetails> {
  if (typeof id !== 'string' || !id.includes('@')) throw new HttpError(400, 'Bad plugin id');
  const { name, marketplace } = splitId(id);
  const [list, cat] = await Promise.all([cliPlugins(t), catalog(t).catch(() => undefined)]);
  const inst = list.find((p) => p.id === id);
  const entry = cat?.list.find((p) => p.pluginId === id);
  const out: PluginDetails = {
    id, name, marketplace,
    description: entry?.description,
    version: entry?.version,
    installCount: entry?.installCount,
    sourceLabel: entry ? sourceLabel(entry.source) : undefined,
    components: null,
    icon: pluginIcon(t, id, { source: entry?.source }),
  };
  if (inst) {
    out.installed = toInstalled(t, inst);
    out.components = out.installed.components;
    out.icon = out.installed.icon ?? out.icon;
    out.description ??= out.installed.description;
    out.version = out.installed.version ?? out.version;
    if (!out.installed.builtin) {
      const r = await runCli(t.profileId, ['plugin', 'details', id], { cwd: t.cwd, timeoutMs: 30_000 }).catch(() => undefined);
      if (r && r.code === 0) {
        const parsed = parseDetails(r.stdout);
        if (parsed.components) {
          // union of what the folder holds and what the CLI reports; the CLI counts commands as skills
          const base = out.components;
          const pc = parsed.components;
          const union = (a: string[], b?: string[]) => [...new Set([...a, ...(b ?? [])])];
          out.components = {
            ...base,
            skills: union(base.skills, pc.skills).filter((x) => !base.commands.includes(x) && !/^skill \d+$/.test(x)),
            agents: union(base.agents, pc.agents),
            mcpServers: union(base.mcpServers, pc.mcpServers),
            hooks: Math.max(base.hooks, pc.hooks ?? 0),
            lspServers: Math.max(base.lspServers, pc.lspServers ?? 0),
          };
        }
        out.alwaysOnTokens = parsed.alwaysOn;
        out.description ??= parsed.description;
      }
    }
  } else if (entry && typeof entry.source === 'string' && cat?.markets.get(marketplace)) {
    // A plugin kept inside a marketplace we already have on disk: read what it holds without installing it.
    const base = path.resolve(cat.markets.get(marketplace)!);
    const root = path.resolve(base, entry.source);
    if (root.startsWith(base + path.sep)) out.components = scanPlugin(root);
  }
  return out;
}

/** Reads the text of `claude plugin details` (it has no --json). */
function parseDetails(text: string) {
  const comp: Partial<PluginComponents> = {};
  let alwaysOn: string | undefined;
  let description: string | undefined;
  for (const line of text.split('\n')) {
    const d = /^\s+Description:\s*(.+)$/.exec(line);
    if (d) description = d[1].trim();
    const m = /^\s+(Skills|Agents|Hooks|MCP servers|LSP servers) \((\d+)\)\s*(.*)$/.exec(line);
    if (m) {
      const names = m[3].replace(/\s*\(.*\)\s*$/, '').split(',').map((s) => s.trim()).filter(Boolean);
      const n = Number(m[2]);
      if (m[1] === 'Skills') comp.skills = names.length ? names : Array.from({ length: n }, (_, i) => `skill ${i + 1}`);
      else if (m[1] === 'Agents') comp.agents = names;
      else if (m[1] === 'MCP servers') comp.mcpServers = names;
      else if (m[1] === 'Hooks') comp.hooks = n;
      else comp.lspServers = n;
    }
    const a = /Always-on:\s*(~?[\d,.]+k?\s*tok)/.exec(line);
    if (a) alwaysOn = a[1];
  }
  return { components: Object.keys(comp).length ? comp : undefined, alwaysOn, description };
}

// ---------------- install, remove, enable, update ----------------

async function installedEntry(t: Target, id: string) {
  const p = (await cliPlugins(t)).find((x) => x.id === id);
  if (!p) throw new HttpError(404, 'That plugin is not installed', 'pluginNotInstalled');
  return p;
}

function checkScope(t: Target, scope: unknown): 'user' | 'project' | 'local' {
  if (scope !== 'user' && scope !== 'project' && scope !== 'local') throw new HttpError(400, 'Pick where to install it', 'pickInstallScope');
  if (scope !== 'user' && !t.projectId) throw new HttpError(400, 'Pick a project to install it there', 'pickProjectForInstall');
  return scope;
}

export async function install(t: Target, id: string, scope: unknown, confirm: unknown, acceptCommand?: string) {
  if (confirm !== true) throw new HttpError(428, 'Installing a plugin lets it run code on this computer. Confirm to install it.', 'confirmPluginInstall');
  if (typeof id !== 'string' || !/^[\w.:-]+@[\w.:-]+$/.test(id)) throw new HttpError(400, 'Bad plugin id');
  const s = checkScope(t, scope);
  const args = ['plugin', 'install', id, '--scope', s, '--json'];
  if (acceptCommand) {
    if (!/^[a-f0-9]{64}$/.test(acceptCommand)) throw new HttpError(400, 'Bad command fingerprint');
    args.push('--accept-command', acceptCommand);
  }
  const r = await runCli(t.profileId, args, { cwd: t.cwd, timeoutMs: 180_000 });
  const j = parseJson<{ outcome?: string; message?: string; failureCode?: string; shownCommand?: { command?: string; sha256?: string; mode?: string; acceptCommandMatched?: boolean } }>(r.stdout);
  // Once the person approved this exact command, a failure is the command's own error: report it, do not ask again.
  if (j?.shownCommand?.sha256 && j.outcome !== 'ok' && acceptCommand !== j.shownCommand.sha256) {
    // The CLI's own message points at its terminal and /plugin pane; say what it means here instead.
    return {
      needsApproval: true as const,
      command: j.shownCommand.command ?? '',
      sha256: j.shownCommand.sha256,
      mode: j.shownCommand.mode,
      changed: !!acceptCommand,
      message: (acceptCommand ? 'The install command changed since you approved it. ' : '')
        + 'This plugin is installed by running the command below on this computer, with your permissions. Claude Code has not run it. Check it, and run it only if you trust where it comes from.',
    };
  }
  if (acceptCommand && j?.failureCode === 'command_source_refused' && j.shownCommand?.acceptCommandMatched) {
    // Claude Code matched the approval and still refused. It does that when it runs inside one of its own sessions,
    // so that an agent cannot approve commands for a person; CloudCC inherits that when started from such a session.
    const inSession = /inside a Claude Code session/i.test(`${r.stdout}\n${r.stderr}`);
    throw new HttpError(409, inSession
      ? `Claude Code did not run the command: CloudCC was started from inside a Claude Code session, where approvals are refused. Start CloudCC from a normal terminal or as a service, or run "claude plugin install ${id}" in a terminal.`
      : `Claude Code did not accept the approval here. Run "claude plugin install ${id}" in a terminal to review and run the command.`,
    inSession ? 'installRefusedInSession' : 'installRefused', { command: `claude plugin install ${id}` });
  }
  if (r.code !== 0 || j?.outcome === 'failed') throw cliError(r, 'Could not install the plugin');
  availCache.delete(t.profileId);
  return { ok: true as const, message: j?.message ?? `Installed ${splitId(id).name}`, ...(j?.message ? {} : { code: 'installed' as const, params: { name: splitId(id).name } }), ...(await applyChange(t.profileId, 'plugins')) };
}

export async function uninstall(t: Target, id: string): Promise<PluginActionResult> {
  const p = await installedEntry(t, id);
  const { marketplace, name } = splitId(id);
  if (marketplace === 'builtin') throw new HttpError(400, 'Built-in plugins can only be turned off', 'builtinOffOnly');
  if (marketplace === 'skills-dir') {
    // Made on this computer: Claude Code says "Remove: delete the directory". Move it to the skills trash.
    const base = path.resolve(t.dir, 'skills');
    const root = path.resolve(p.installPath ?? '');
    if (!root.startsWith(base + path.sep)) throw new HttpError(403, 'That plugin is not in this profile\'s skills folder', 'pluginNotInSkillsFolder');
    if (isLink(root)) fs.unlinkSync(root); else toTrash(base, root);
  } else {
    if (p.scope !== 'user' && p.scope !== 'project' && p.scope !== 'local') throw new HttpError(400, 'This plugin is managed elsewhere and cannot be removed here', 'pluginManagedElsewhere');
    if (p.scope !== 'user' && !t.projectId) throw new HttpError(400, 'Open this project to remove a plugin installed there', 'openProjectToRemovePlugin');
    await runAction(t.profileId, ['plugin', 'uninstall', id, '--scope', p.scope, '--json'], { cwd: t.cwd, timeoutMs: 60_000 });
  }
  availCache.delete(t.profileId);
  return { ok: true, message: `Removed ${name}`, ...(await applyChange(t.profileId, 'plugins')) };
}

export async function setEnabled(t: Target, id: string, enabled: boolean): Promise<PluginActionResult> {
  const p = await installedEntry(t, id);
  if (p.lock === 'on' || p.lock === 'off' || p.scope === 'managed') throw new HttpError(403, 'Your organization manages this plugin', 'orgManaged');
  const args = ['plugin', enabled ? 'enable' : 'disable', id, '--json'];
  // In a project view, the switch applies to this project only (its .claude/settings.local.json).
  if (t.projectId) args.push('--scope', 'local');
  else if (p.scope === 'user' || p.scope === 'project' || p.scope === 'local') args.push('--scope', p.scope);
  await runAction(t.profileId, args, { cwd: t.cwd, timeoutMs: 45_000 });
  return { ok: true, ...(await applyChange(t.profileId, 'plugins')) };
}

/**
 * What in a plugin runs programs on its own: hooks (hooks/hooks.json or the manifest's `hooks`), MCP servers and LSP
 * servers. Compared before and after an update so that an update cannot quietly add code that runs.
 */
/**
 * The hooks and servers of an installed version, as text to compare across an update. The install folder and the
 * version number change with every update, so they are replaced by placeholders: only a real change counts.
 */
function codeSurface(root: string | undefined, knownServers?: Record<string, unknown>, version?: string) {
  let out = rawSurface(root, knownServers);
  const swap = (from: string | undefined, to: string) => {
    if (!from) return;
    for (const f of new Set([from, JSON.stringify(from).slice(1, -1)])) out = out.split(f).join(to);
  };
  if (root) {
    swap(path.resolve(root), '${CLAUDE_PLUGIN_ROOT}');
    try { swap(fs.realpathSync(root), '${CLAUDE_PLUGIN_ROOT}'); } catch { /* gone */ }
  }
  if (version && version.length >= 3) swap(version, '${VERSION}');
  return out;
}

function rawSurface(root: string | undefined, knownServers?: Record<string, unknown>) {
  if (!root || !isDir(root)) return JSON.stringify({ mcp: knownServers ?? {} });
  const manifest = readJsonFile<Record<string, unknown>>(path.join(root, '.claude-plugin', 'plugin.json')) ?? {};
  const base = path.resolve(root);
  const hookFiles = ['hooks/hooks.json'];
  const mh = manifest.hooks;
  const inline: unknown[] = [];
  for (const h of Array.isArray(mh) ? mh : [mh]) {
    if (typeof h === 'string') hookFiles.push(h);
    else if (h && typeof h === 'object') inline.push(h);
  }
  const hooks = hookFiles.map((f) => {
    const abs = path.resolve(base, f);
    return abs.startsWith(base + path.sep) ? readJsonFile<unknown>(abs) ?? null : null;
  });
  return JSON.stringify({ hooks, inline, mcp: { ...(knownServers ?? {}), ...mcpServersIn(root, manifest) }, lsp: readJsonFile<unknown>(path.join(root, '.lsp.json')) ?? null });
}

export async function update(t: Target, id: string): Promise<PluginActionResult> {
  const before = await installedEntry(t, id);
  const surfaceBefore = codeSurface(before.installPath, before.mcpServers, before.version);
  const { result } = await runAction(t.profileId, ['plugin', 'update', id, '--json'], { cwd: t.cwd, timeoutMs: 180_000 });
  // Claude Code updates in one step, so the new version cannot be checked first. When it adds or changes hooks or
  // servers (code that runs on this computer), turn the plugin off before any chat picks it up: turning it back on
  // is the person's confirmation, like the one install asks for.
  const after = (await cliPlugins(t).catch(() => [])).find((x) => x.id === id);
  if (after && after.enabled && codeSurface(after.installPath, after.mcpServers, after.version) !== surfaceBefore) {
    const scope = after.scope === 'user' || after.scope === 'project' || after.scope === 'local' ? after.scope : undefined;
    const managed = after.lock === 'on' || after.lock === 'off' || after.scope === 'managed';
    if (scope && !managed) {
      await runAction(t.profileId, ['plugin', 'disable', id, '--scope', scope, '--json'], { cwd: t.cwd, timeoutMs: 45_000 });
      return {
        ok: true,
        message: 'Updated. The new version adds or changes hooks or servers, which run code on this computer, so it was turned off. Check it, and turn it on again only if you trust it.',
        ...(await applyChange(t.profileId, 'plugins')),
      };
    }
  }
  return { ok: true, message: result?.message ?? 'Updated', ...(result?.message ? {} : { code: 'updated' as const }), ...(await applyChange(t.profileId, 'plugins')) };
}

export async function marketplaceAdd(t: Target, source: string, scope: unknown): Promise<PluginActionResult> {
  const src = String(source ?? '').trim();
  if (!src || src.length > 500 || /^-/.test(src) || /[\s]/.test(src)) throw new HttpError(400, 'Enter owner/repo, a git URL, a URL to marketplace.json or a folder path', 'marketplaceSource');
  const s = checkScope(t, scope ?? 'user');
  const { result } = await runAction(t.profileId, ['plugin', 'marketplace', 'add', src, '--scope', s, '--json'], { cwd: t.cwd, timeoutMs: 180_000 });
  availCache.delete(t.profileId);
  return { ok: true, message: result?.message ?? 'Marketplace added', ...(result?.message ? {} : { code: 'marketplaceAdded' as const }), reloaded: 0, pending: 0 };
}

export async function marketplaceRemove(t: Target, name: string): Promise<PluginActionResult> {
  if (typeof name !== 'string' || !/^[\w.-]+$/.test(name)) throw new HttpError(400, 'Bad marketplace name');
  await runAction(t.profileId, ['plugin', 'marketplace', 'remove', name, '--json'], { cwd: t.cwd, timeoutMs: 60_000 });
  availCache.delete(t.profileId);
  return { ok: true, message: `Removed ${name}`, ...(await applyChange(t.profileId, 'plugins')) };
}

export async function marketplaceUpdate(t: Target, name?: string): Promise<PluginActionResult> {
  const args = ['plugin', 'marketplace', 'update'];
  if (name) {
    if (!/^[\w.-]+$/.test(name)) throw new HttpError(400, 'Bad marketplace name');
    args.push(name, '--json');
  }
  await runAction(t.profileId, args, { cwd: t.cwd, timeoutMs: 180_000 });
  availCache.delete(t.profileId);
  return { ok: true, message: 'Marketplaces updated', code: 'marketplacesUpdated' as const, reloaded: 0, pending: 0 };
}

// ---------------- plugins made here: create, files, validate ----------------

function pluginRoot(t: Target, name: string) {
  const root = path.join(t.dir, 'skills', checkName(name, 'plugin'));
  if (!fs.existsSync(path.join(root, '.claude-plugin', 'plugin.json'))) throw new HttpError(404, 'Plugin not found in this profile\'s skills folder', 'pluginNotFoundInSkills');
  if (isLink(root)) throw new HttpError(403, 'This plugin is linked from another folder; edit it there', 'pluginLinked');
  return root;
}

export async function createPlugin(t: Target, name: string, description: string, withParts: string[]) {
  checkName(name, 'plugin');
  if (fs.existsSync(path.join(t.dir, 'skills', name))) throw new HttpError(409, `${name} already exists in the skills folder`, 'alreadyInSkills', { name });
  const parts = (withParts ?? []).filter((w) => ['skills', 'agents', 'hooks', 'mcp'].includes(w));
  const args = ['plugin', 'init', name];
  if (description?.trim()) args.push('--description', description.trim().slice(0, 500));
  if (parts.length) args.push('--with', ...parts);
  await runAction(t.profileId, args, { cwd: os.homedir(), timeoutMs: 30_000 });
  const files = listPluginFiles(t, name);
  return { ...files, validation: await validatePlugin(t, name), ...(await applyChange(t.profileId, 'plugins')) };
}

export function listPluginFiles(t: Target, name: string): PluginFilesResponse {
  const root = pluginRoot(t, name);
  const entries: PluginFilesResponse['entries'] = [];
  const walk = (dir: string, rel: string, depth: number) => {
    if (depth > 8 || entries.length >= 800) return;
    let names: fs.Dirent[];
    try { names = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    names.sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name));
    for (const d of names) {
      if (d.name === '.git' || d.name === 'node_modules' || d.name === '.DS_Store') continue;
      const r = rel ? `${rel}/${d.name}` : d.name;
      if (d.isDirectory()) { entries.push({ path: r, type: 'dir', size: 0 }); walk(path.join(dir, d.name), r, depth + 1); }
      else if (d.isFile()) entries.push({ path: r, type: 'file', size: fs.statSync(path.join(dir, d.name)).size });
    }
  };
  walk(root, '', 0);
  return { plugin: name, displayPath: tildify(root), entries };
}

function relPath(p: unknown) {
  if (typeof p !== 'string' || !p.trim() || p.length > 400 || p.includes('\0')) throw new HttpError(400, 'Bad file path', 'badFilePath');
  return p.replace(/\\/g, '/').replace(/^\/+/, '');
}

export function readPluginFile(t: Target, name: string, rel: string): PluginFileContent {
  const file = safeJoin(pluginRoot(t, name), relPath(rel));
  let st: fs.Stats;
  try { st = fs.statSync(file); } catch { throw new HttpError(404, 'File not found', 'fileNotFound'); }
  if (!st.isFile()) throw new HttpError(400, 'Not a file', 'notAFile');
  if (st.size > 1024 * 1024) return { path: rel, content: '', binary: true, size: st.size };
  const buf = fs.readFileSync(file);
  const binary = buf.subarray(0, 8000).includes(0);
  return { path: rel, content: binary ? '' : buf.toString('utf8'), binary, size: st.size };
}

export async function writePluginFile(t: Target, name: string, rel: string, content: string, create: boolean) {
  const root = pluginRoot(t, name);
  const r = relPath(rel);
  if (typeof content !== 'string' || content.length > 1024 * 1024) throw new HttpError(400, 'The file is too large', 'fileTooLarge');
  const abs = path.resolve(root, r);
  if (!abs.startsWith(path.resolve(root) + path.sep)) throw new HttpError(403, 'Path is outside the plugin', 'outsidePlugin');
  // refuse linked folders on the way before creating anything
  let cur = path.resolve(root);
  for (const part of path.relative(cur, path.dirname(abs)).split(path.sep).filter(Boolean)) {
    cur = path.join(cur, part);
    if (isLink(cur)) throw new HttpError(403, 'Path goes through a linked folder', 'linkedFolder');
  }
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const file = safeJoin(root, r);
  if (create && fs.existsSync(file)) throw new HttpError(409, 'A file with that name already exists', 'fileExists');
  if (!create && !fs.existsSync(file)) throw new HttpError(404, 'File not found', 'fileNotFound');
  checkInside(root, file, 'linkedFolder');
  fs.writeFileSync(file, content);
  return { validation: await validatePlugin(t, name), ...(await applyChange(t.profileId, 'plugins')) };
}

export async function deletePluginFile(t: Target, name: string, rel: string) {
  const root = pluginRoot(t, name);
  const file = safeJoin(root, relPath(rel));
  if (path.resolve(file) === path.resolve(root)) throw new HttpError(400, 'Remove the whole plugin from its details instead', 'removeWholePlugin');
  const st = fs.lstatSync(file);
  if (st.isDirectory()) fs.rmSync(file, { recursive: true });
  else fs.unlinkSync(file);
  return { validation: await validatePlugin(t, name), ...(await applyChange(t.profileId, 'plugins')) };
}

function validationOf(r: CliResult): PluginValidation {
  type Issue = string | { message?: string; path?: string };
  const j = parseJson<{ success?: boolean; manifest?: { errors?: Issue[]; warnings?: Issue[] }; contents?: { errors?: Issue[]; warnings?: Issue[] }[]; provides?: Record<string, unknown[]> }>(r.stdout);
  const text = (i: Issue) => (typeof i === 'string' ? i : [i.path, i.message].filter(Boolean).join(': ') || JSON.stringify(i));
  if (!j) return { ok: r.code === 0, errors: r.code === 0 ? [] : [r.stderr.trim() || r.stdout.trim() || 'Validation failed'], warnings: [] };
  const errors = [...(j.manifest?.errors ?? []), ...(j.contents ?? []).flatMap((c) => c.errors ?? [])].map(text);
  const warnings = [...(j.manifest?.warnings ?? []), ...(j.contents ?? []).flatMap((c) => c.warnings ?? [])].map(text);
  const names = (k: string) => (j.provides?.[k] ?? []).map((x) => (typeof x === 'string' ? x : (x as { name?: string }).name ?? '')).filter(Boolean);
  return {
    ok: j.success !== false && errors.length === 0,
    errors, warnings,
    provides: j.provides ? { skills: names('skills'), agents: names('agents'), commands: names('commands'), mcpServers: names('mcpServers') } : undefined,
  };
}

async function validateDir(profileId: string, dir: string) {
  return validationOf(await runCli(profileId, ['plugin', 'validate', '--json', dir], { timeoutMs: 45_000 }));
}

export async function validatePlugin(t: Target, name: string) {
  return validateDir(t.profileId, pluginRoot(t, name));
}

// ---------------- upload a .zip or .plugin ----------------

const uploads = new Map<string, { profileId: string; dir: string; root: string; name: string; at: number }>();

function dropUpload(token: string) {
  const u = uploads.get(token);
  if (!u) return;
  uploads.delete(token);
  if (u.dir.startsWith(path.join(os.tmpdir(), 'cloudcc-plugin-'))) fs.rmSync(u.dir, { recursive: true, force: true });
}

setInterval(() => { for (const [k, u] of uploads) if (Date.now() - u.at > 15 * 60_000) dropUpload(k); }, 60_000).unref();

export async function uploadPreview(t: Target, fileName: string, data: Buffer): Promise<PluginUploadPreview> {
  if (!/\.(zip|plugin|skill)$/i.test(fileName)) throw new HttpError(400, 'Choose a .zip or .plugin file', 'chooseZip');
  if (data.length > 25 * 1024 * 1024) throw new HttpError(413, 'The file is larger than 25 MB', 'fileTooLarge25');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloudcc-plugin-'));
  const token = crypto.randomBytes(16).toString('hex');
  try {
    const { files, bytes } = extractZip(data, dir);
    // The archive may hold the plugin folder itself, or its contents.
    let root = dir;
    const top = fs.readdirSync(dir).filter((n) => !n.startsWith('.') || n === '.claude-plugin');
    if (top.length === 1 && isDir(path.join(dir, top[0])) && top[0] !== '.claude-plugin') root = path.join(dir, top[0]);
    const manifest = readJsonFile<{ name?: string; description?: string; version?: string }>(path.join(root, '.claude-plugin', 'plugin.json'));
    const skill = manifest ? undefined : readSkillMeta(root);
    if (!manifest && !skill) throw new HttpError(400, 'No .claude-plugin/plugin.json or SKILL.md found in this file', 'zipNoManifest');
    const name = String(manifest?.name ?? skill?.name ?? '').trim();
    if (!NAME_RE.test(name)) throw new HttpError(400, `The plugin name "${name}" must use lowercase letters, numbers and dashes`, 'uploadedPluginName', { name });
    uploads.set(token, { profileId: t.profileId, dir, root, name, at: Date.now() });
    return {
      token, name, files, bytes,
      description: manifest?.description ?? skill?.description,
      version: manifest?.version,
      validation: await validateDir(t.profileId, root),
      exists: fs.existsSync(path.join(t.dir, 'skills', name)),
    };
  } catch (e) {
    uploads.delete(token);
    fs.rmSync(dir, { recursive: true, force: true });
    if (e instanceof ZipError) throw new HttpError(400, e.message);
    throw e;
  }
}

export async function uploadConfirm(t: Target, token: string, confirm: unknown): Promise<PluginActionResult> {
  const u = uploads.get(String(token));
  if (!u || u.profileId !== t.profileId) throw new HttpError(404, 'That upload expired. Choose the file again.', 'uploadExpired');
  if (confirm !== true) throw new HttpError(428, 'A plugin can run code on this computer. Confirm to install it.', 'confirmUpload');
  const target = path.join(t.dir, 'skills', u.name);
  if (fs.existsSync(target)) throw new HttpError(409, `${u.name} already exists in the skills folder. Remove it first.`, 'uploadExists', { name: u.name });
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(u.root, target, { recursive: true, errorOnExist: true, force: false, verbatimSymlinks: true });
  dropUpload(String(token));
  return { ok: true, message: `Added ${u.name}`, code: 'added' as const, params: { name: u.name }, ...(await applyChange(t.profileId, 'plugins')) };
}

// ---------------- apply to running chats ----------------

/** Reloads idle chats of this profile so they see the change now. Busy chats get it in their next chat. */
export async function applyChange(profileId: string, what: 'plugins' | 'skills'): Promise<{ reloaded: number; pending: number }> {
  closeProbesFor(profileId);
  let reloaded = 0;
  let pending = 0;
  const live = [...sessions.values()].filter((s) => s.profileId === profileId && s.state !== 'stopped' && s.state !== 'error');
  await Promise.all(live.map(async (s) => {
    if (s.state !== 'idle') { pending++; return; }
    try {
      if (what === 'skills') await withTimeout(s.query.reloadSkills(), 15_000, 'Reloading skills');
      else await withTimeout(s.query.reloadPlugins({ refuseIfBusy: true }), 20_000, 'Reloading plugins');
      reloaded++;
    } catch { pending++; }
  }));
  return { reloaded, pending };
}
