import { projectSettingsAllowed } from './trust.js';
import os from 'node:os';
import path from 'node:path';
import { query, type Query, type SDKUserMessage } from '@anthropic-ai/claude-agent-sdk';
import fs from 'node:fs';
import type { ClaudeStatus, CommandInfo, InstructionFile, McpServerInfo, ProfileUsage, UsageWindow } from '../shared/api.js';
import { getConfig } from './store.js';
import { profileById, profileIdFor } from './indexer.js';
import { liveForCwd } from './live.js';
import { HttpError } from './files.js';
import { redactSecrets } from './plugins.js';

// Read-only facts from Claude Code that have no file to read: plan usage limits, MCP server status and the
// slash commands of a folder. A "probe" is a Claude Code process started with no prompt; it answers control
// requests (the same ones the VS Code extension uses) and is closed after a short idle time. A live session
// in the same folder answers instead, when there is one.

const IDLE_MS = 90_000;
const never: AsyncIterable<SDKUserMessage> = { [Symbol.asyncIterator]: () => ({ next: () => new Promise<IteratorResult<SDKUserMessage>>(() => {}) }) };

interface Probe { q: Query; timer?: NodeJS.Timeout; started: number }
const probes = new Map<string, Probe>();

export function envFor(profileId: string) {
  const prof = profileById(profileId);
  const env: Record<string, string | undefined> = { ...process.env };
  if (prof && path.resolve(prof.dir) !== path.join(os.homedir(), '.claude')) env.CLAUDE_CONFIG_DIR = prof.dir;
  else delete env.CLAUDE_CONFIG_DIR;
  env.CLAUDE_CODE_ENTRYPOINT = entrypointFor(profileId);
  return env;
}

/**
 * Claude Code serves its claude-artifacts MCP (and the artifact skills) only to IDE hosts. CloudCC is an editor-like
 * host too, so with artifacts on it identifies as one (`claude-vscode`); nothing else changes for SDK sessions.
 */
export function artifactsOn(profileId: string) {
  return profileById(profileId)?.artifacts !== false;
}
export function entrypointFor(profileId: string) {
  return artifactsOn(profileId) ? 'claude-vscode' : 'sdk-ts';
}

// ---- Claude in Chrome ----

/**
 * Claude Code only starts its Claude in Chrome server in an SDK session when asked (`--chrome`); the CLI and the
 * VS Code extension turn it on by themselves when the account's "Enabled by default" setting is on. CloudCC does
 * the same: on when that setting (claudeInChromeDefaultEnabled in the profile's .claude.json) is on and the
 * extension was seen, unless the profile has a CloudCC override.
 */
export function chromeFor(profileId: string): { on: boolean; source: 'claude' | 'cloudcc'; installed: boolean } {
  const prof = profileById(profileId);
  const dir = prof?.dir ?? path.join(os.homedir(), '.claude');
  const file = path.resolve(dir) === path.join(os.homedir(), '.claude') ? path.join(os.homedir(), '.claude.json') : path.join(dir, '.claude.json');
  let enabledByDefault = false;
  let installed = false;
  try {
    const j = JSON.parse(fs.readFileSync(file, 'utf8')) as { claudeInChromeDefaultEnabled?: unknown; cachedChromeExtensionInstalled?: unknown };
    enabledByDefault = j.claudeInChromeDefaultEnabled === true;
    installed = j.cachedChromeExtensionInstalled === true;
  } catch { /* no config yet */ }
  if (typeof prof?.chrome === 'boolean') return { on: prof.chrome, source: 'cloudcc', installed };
  return { on: enabledByDefault && installed, source: 'claude', installed };
}

/** extraArgs for a Claude Code process of this profile. */
export function chromeArgs(profileId: string): Record<string, null> {
  return chromeFor(profileId).on ? { chrome: null } : {};
}

export function probe(profileId: string, cwd: string): Query {
  const live = liveForCwd(profileId, cwd);
  if (live) return live;
  const key = `${profileId}\u0000${cwd}`;
  let p = probes.get(key);
  if (!p) {
    // An untrusted folder's own settings (hooks, MCP servers, apiKeyHelper…) would run code: read user settings only.
    const settingSources: ('user' | 'project' | 'local')[] = projectSettingsAllowed(cwd, profileId) ? ['user', 'project', 'local'] : ['user'];
    const q = query({ prompt: never, options: { cwd, env: envFor(profileId), persistSession: false, settingSources, extraArgs: chromeArgs(profileId) } });
    p = { q, started: Date.now() };
    probes.set(key, p);
  }
  clearTimeout(p.timer);
  const entry = p;
  p.timer = setTimeout(() => {
    probes.delete(key);
    try { entry.q.close(); } catch { /* gone */ }
  }, IDLE_MS);
  return p.q;
}

export function withTimeout<T>(pr: Promise<T>, ms: number, what: string): Promise<T> {
  return Promise.race([pr, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`${what} took too long`)), ms))]);
}

/** Closes the idle probes in one folder (it was just trusted: the next probe loads its settings). */
export function closeProbesIn(cwd: string) {
  for (const [key, p] of probes) {
    if (key.slice(key.indexOf('\u0000') + 1) !== cwd) continue;
    probes.delete(key);
    clearTimeout(p.timer);
    try { p.q.close(); } catch { /* gone */ }
  }
}

/** Closes the idle probes of one profile, so the next read sees plugins and servers changed on disk. */
export function closeProbesFor(profileId: string) {
  for (const [key, p] of probes) {
    if (!key.startsWith(`${profileId}\u0000`)) continue;
    clearTimeout(p.timer);
    probes.delete(key);
    try { p.q.close(); } catch { /* gone */ }
  }
  for (const key of commandCache.keys()) if (key.startsWith(`${profileId}\u0000`)) commandCache.delete(key);
}

export function closeProbes() {
  for (const p of probes.values()) { clearTimeout(p.timer); try { p.q.close(); } catch { /* gone */ } }
  probes.clear();
}

// ---- usage ----

const usageCache = new Map<string, { at: number; data: ProfileUsage }>();

function windowOf(w: { utilization: number | null; utilization_precise?: number | null; resets_at: string | null } | null | undefined): UsageWindow | undefined {
  if (!w || w.utilization === null || w.utilization === undefined) return undefined;
  return { percent: w.utilization_precise ?? w.utilization, blocked: w.utilization >= 100, resetsAt: w.resets_at ? Date.parse(w.resets_at) : undefined };
}

export async function profileUsage(profileId: string, fresh = false): Promise<ProfileUsage> {
  const hit = usageCache.get(profileId);
  if (hit && !fresh && Date.now() - hit.at < 60_000) return hit.data;
  const prof = getConfig().profiles.find((p) => profileIdFor(p.dir) === profileId);
  const label = prof?.label ?? profileId;
  try {
    const q = probe(profileId, os.homedir());
    const [u, acct] = await withTimeout(Promise.all([
      q.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true }),
      q.accountInfo().catch(() => undefined),
    ]), 45_000, 'Reading usage');
    const rl = u.rate_limits as Record<string, Parameters<typeof windowOf>[0]> | null;
    const data: ProfileUsage = {
      profileId, label,
      plan: u.subscription_type ?? acct?.subscriptionType ?? undefined,
      email: acct?.email,
      available: u.rate_limits_available && !!rl,
      fiveHour: windowOf(rl?.five_hour),
      sevenDay: windowOf(rl?.seven_day),
      sevenDayOpus: windowOf(rl?.seven_day_opus),
      sevenDaySonnet: windowOf(rl?.seven_day_sonnet),
      scoped: ((rl?.model_scoped ?? []) as unknown as ({ display_name: string } & NonNullable<Parameters<typeof windowOf>[0]>)[])
        .map((m) => ({ name: m.display_name, window: windowOf(m) }))
        .filter((m): m is { name: string; window: UsageWindow } => !!m.window),
      organization: acct?.organization,
      sessionCostUsd: u.session?.total_cost_usd,
      checkedAt: Date.now(),
    };
    usageCache.set(profileId, { at: Date.now(), data });
    return data;
  } catch (e) {
    const data: ProfileUsage = { profileId, label, available: false, error: (e as Error).message, checkedAt: Date.now() };
    usageCache.set(profileId, { at: Date.now() - 45_000, data }); // retry a failure sooner
    return data;
  }
}

export async function allUsage(fresh = false): Promise<ProfileUsage[]> {
  const profiles = getConfig().profiles.filter((p) => p.enabled);
  return Promise.all(profiles.map((p) => profileUsage(profileIdFor(p.dir), fresh)));
}

// ---- MCP servers ----

export async function mcpServers(profileId: string, cwd: string): Promise<McpServerInfo[]> {
  const q = probe(profileId, cwd);
  let list = await withTimeout(q.mcpServerStatus(), 30_000, 'Reading MCP servers');
  // A fresh probe reports "pending" while servers connect; give them a moment to settle.
  for (let i = 0; i < 6 && list.some((s) => s.status === 'pending'); i++) {
    await new Promise((r) => setTimeout(r, 1000));
    list = await q.mcpServerStatus();
  }
  return list.map((s) => ({
    name: s.name.replace(/^claude\.ai /, ''),
    status: s.status,
    scope: s.scope ?? 'other',
    error: s.error ? redactSecrets(s.error) : undefined,
    version: s.serverInfo?.version,
    tools: (s as { tools?: unknown[] }).tools?.length,
  }));
}

// ---- slash commands ----

const commandCache = new Map<string, { at: number; data: CommandInfo[] }>();

export async function commands(profileId: string, cwd: string): Promise<CommandInfo[]> {
  const key = `${profileId}\u0000${cwd}`;
  const hit = commandCache.get(key);
  if (hit && Date.now() - hit.at < 120_000) return hit.data;
  const list = await withTimeout(probe(profileId, cwd).supportedCommands(), 30_000, 'Reading commands');
  const data: CommandInfo[] = list.map((c) => {
    // Claude Code tags custom ones at the end of the description: "… (project)", "… (user)"
    const tag = /\s*\((project|user)\)\s*$/.exec(c.description);
    const source: CommandInfo['source'] = tag ? (tag[1] as 'project' | 'user') : c.name.includes(':') ? 'plugin' : 'builtin';
    return { name: c.name, description: tag ? c.description.slice(0, tag.index) : c.description, argumentHint: (c as { argumentHint?: string }).argumentHint, source };
  });
  commandCache.set(key, { at: Date.now(), data });
  return data;
}

// ---- status ----

function loginMethod(a: { subscriptionType?: string; apiKeySource?: string; tokenSource?: string; apiProvider?: string } | undefined) {
  if (!a) return undefined;
  if (a.apiProvider && a.apiProvider !== 'firstParty') return { bedrock: 'Amazon Bedrock', vertex: 'Google Vertex AI', foundry: 'Microsoft Foundry', gateway: 'Gateway' }[a.apiProvider] ?? a.apiProvider;
  if (a.subscriptionType) return `${/^claude/i.test(a.subscriptionType) ? '' : 'Claude '}${a.subscriptionType[0].toUpperCase()}${a.subscriptionType.slice(1)} account`;
  if (a.apiKeySource) return `API key (${a.apiKeySource})`;
  return a.tokenSource;
}

export async function claudeStatus(profileId: string, cwd: string): Promise<ClaudeStatus> {
  const q = probe(profileId, cwd);
  const [init, mcp] = await Promise.all([
    withTimeout(q.initializationResult(), 30_000, 'Reading status'),
    q.mcpServerStatus().catch(() => []),
  ]);
  const acct = init.account;
  return {
    version: (init as { claude_code_version?: string }).claude_code_version,
    loginMethod: loginMethod(acct),
    email: acct?.email,
    organization: acct?.organization,
    mcp: {
      connected: mcp.filter((s) => s.status === 'connected').length,
      needsAuth: mcp.filter((s) => s.status === 'needs-auth').length,
      failed: mcp.filter((s) => s.status === 'failed').length,
      total: mcp.length,
    },
  };
}

// ---- CLAUDE.md instructions ----

function tilde(p: string) {
  const home = os.homedir();
  return p.startsWith(home + path.sep) ? '~' + p.slice(home.length) : p;
}

function instructionPaths(profileId: string, cwd: string): Omit<InstructionFile, 'exists' | 'content'>[] {
  const prof = profileById(profileId);
  const userDir = prof?.dir ?? path.join(os.homedir(), '.claude');
  // Claude Code reads ./CLAUDE.md or ./.claude/CLAUDE.md; edit the one that exists, else the root one.
  const nested = path.join(cwd, '.claude', 'CLAUDE.md');
  const project = !fs.existsSync(path.join(cwd, 'CLAUDE.md')) && fs.existsSync(nested) ? nested : path.join(cwd, 'CLAUDE.md');
  return [
    { scope: 'user', path: path.join(userDir, 'CLAUDE.md'), display: tilde(path.join(userDir, 'CLAUDE.md')) },
    { scope: 'project', path: project, display: './' + path.relative(cwd, project) },
    { scope: 'local', path: path.join(cwd, 'CLAUDE.local.md'), display: './CLAUDE.local.md' },
  ];
}

export function instructions(profileId: string, cwd: string): InstructionFile[] {
  return instructionPaths(profileId, cwd).map((f) => {
    let content: string | undefined;
    try { content = fs.readFileSync(f.path, 'utf8').slice(0, 512 * 1024); } catch { /* missing */ }
    return { ...f, exists: content !== undefined, content };
  });
}

export function writeInstructions(profileId: string, cwd: string, scope: InstructionFile['scope'], content: string) {
  const f = instructionPaths(profileId, cwd).find((x) => x.scope === scope);
  if (!f) throw new Error('Unknown scope');
  if (scope !== 'user') {
    // A cloned repo can ship CLAUDE.md (or .claude/) as a link to a file elsewhere, like a shell profile: writing
    // through it would change that file. The user's own CLAUDE.md may be a link (dotfiles), which is theirs to make.
    const linked = (p: string) => { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } };
    if (linked(f.path)) throw new HttpError(403, 'This file is a link to another place; edit it there', 'linkedFolder');
    try {
      const dir = fs.realpathSync(path.dirname(f.path));
      const root = fs.realpathSync(cwd);
      if (dir !== root && !dir.startsWith(root + path.sep)) throw new HttpError(403, 'This file is in a linked folder; edit it there', 'linkedFolder');
    } catch (e) { if (e instanceof HttpError) throw e; }
  }
  fs.mkdirSync(path.dirname(f.path), { recursive: true });
  fs.writeFileSync(f.path, content);
}
