// "Add project": folders the person picks on this computer, clones from GitHub or any git URL, and new empty projects.
// The browser cannot read local paths, so the folder browser runs here. Every path is checked with realpath and
// system folders are refused.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { promisify } from 'node:util';
import type { Hono } from 'hono';
import type {
  AddProjectResult, BrowseEntry, BrowseResponse, CloneJob, ErrorCode, GithubReposResponse, Place, PlacesResponse,
} from '../shared/api.js';
import { getConfig, updateConfig } from './store.js';
import { buildOverview, forgetFolder, invalidateOverview, projectIdFor } from './indexer.js';
import { commandExists } from './system.js';
import { HttpError } from './files.js';

const exec = promisify(execFile);
const WIN = process.platform === 'win32';
const CASELESS = WIN || process.platform === 'darwin';

// ---------------- paths ----------------

function expand(p: string) {
  const t = p.trim();
  if (t === '~') return os.homedir();
  if (/^~[/\\]/.test(t)) return path.join(os.homedir(), t.slice(2));
  return t;
}

const norm = (p: string) => (CASELESS ? p.toLowerCase() : p);

/** Folders nobody browses into or adds: the OS itself. */
function blockedRoots(): string[] {
  if (WIN) {
    const sys = process.env.SystemRoot || 'C:\\Windows';
    const drive = sys.slice(0, 3);
    return [sys, path.join(drive, 'Program Files'), path.join(drive, 'Program Files (x86)'), path.join(drive, 'ProgramData'),
      path.join(drive, '$Recycle.Bin'), path.join(drive, 'System Volume Information'), path.join(drive, 'Recovery')];
  }
  return ['/System', '/usr', '/bin', '/sbin', '/etc', '/dev', '/proc', '/sys', '/boot', '/Library', '/cores', '/private/etc',
    '/private/var', '/var', '/lib', '/lib64', '/run', '/snap', '/root'];
}

function isBlocked(p: string) {
  const n = norm(p);
  return blockedRoots().some((r) => { const b = norm(r); return n === b || n.startsWith(b + path.sep); });
}

/** Folders that can be browsed but are not a project themselves: a disk root, the home folder, the folder of homes… */
function notAddable(p: string): boolean {
  const n = norm(p);
  if (path.parse(p).root === p) return true;
  const home = os.homedir();
  const plain = [home, path.join(home, 'Library'), path.join(home, 'Desktop'), path.join(home, 'Documents'), path.join(home, 'Downloads'),
    '/Volumes', '/Users', '/home', '/private', '/mnt', '/media', '/opt', '/Applications', '/tmp', '/private/tmp'];
  return plain.some((x) => norm(x) === n);
}

/** Resolves a folder the person typed or clicked to its real path, or throws a coded error. */
export function checkFolder(input: string): string {
  if (typeof input !== 'string' || !input.trim()) throw new HttpError(400, 'Type the full path of a folder', 'absolutePathNeeded');
  const abs = expand(input);
  if (!path.isAbsolute(abs)) throw new HttpError(400, 'Type the full path of a folder', 'absolutePathNeeded');
  const resolved = path.resolve(abs);
  if (isBlocked(resolved)) throw new HttpError(403, 'That is a system folder', 'systemFolder');
  let real: string;
  try {
    real = fs.realpathSync(resolved);
  } catch {
    throw new HttpError(404, 'Folder not found', 'folderNotFound');
  }
  if (isBlocked(real)) throw new HttpError(403, 'That is a system folder', 'systemFolder');
  let st: fs.Stats;
  try {
    st = fs.statSync(real);
  } catch {
    throw new HttpError(404, 'Folder not found', 'folderNotFound');
  }
  if (!st.isDirectory()) throw new HttpError(400, 'That is a file, not a folder', 'notAFolder');
  try {
    fs.accessSync(real, fs.constants.R_OK | fs.constants.X_OK);
  } catch {
    throw new HttpError(403, 'CloudCC cannot open that folder', 'folderUnreadable');
  }
  return real;
}

/** A parent folder for a clone or a new project. Missing folders are created, if their first existing ancestor is allowed. */
function ensureParent(input: string): string {
  if (typeof input !== 'string' || !input.trim()) throw new HttpError(400, 'Type the full path of a folder', 'absolutePathNeeded');
  const abs = expand(input);
  if (!path.isAbsolute(abs)) throw new HttpError(400, 'Type the full path of a folder', 'absolutePathNeeded');
  const resolved = path.resolve(abs);
  if (isBlocked(resolved)) throw new HttpError(403, 'That is a system folder', 'systemFolder');
  if (!fs.existsSync(resolved)) {
    let up = path.dirname(resolved);
    while (!fs.existsSync(up) && path.dirname(up) !== up) up = path.dirname(up);
    checkFolder(up);
    try {
      fs.mkdirSync(resolved, { recursive: true });
    } catch {
      throw new HttpError(403, 'CloudCC cannot open that folder', 'folderUnreadable');
    }
  }
  const real = checkFolder(resolved);
  try {
    fs.accessSync(real, fs.constants.W_OK);
  } catch {
    throw new HttpError(403, 'CloudCC cannot write in that folder', 'folderUnreadable');
  }
  return real;
}

function checkName(name: unknown): string {
  const n = typeof name === 'string' ? name.trim() : '';
  if (!n || n.length > 120 || n === '.' || n === '..' || /[/\\:*?"<>|\x00-\x1f]/.test(n) || n.endsWith('.')) {
    throw new HttpError(400, 'Use a folder name without / \\ : * ? " < > |', 'folderNameInvalid');
  }
  return n;
}

/** The new folder must not exist yet, or be empty. */
function checkTarget(parent: string, name: string): string {
  const target = path.join(parent, name);
  if (isBlocked(target)) throw new HttpError(403, 'That is a system folder', 'systemFolder');
  let st: fs.Stats | undefined;
  try {
    st = fs.lstatSync(target);
  } catch {
    return target;
  }
  if (!st.isDirectory()) throw new HttpError(409, `${name} already exists here and is not a folder`, 'targetExists', { name });
  if (fs.readdirSync(target).length) throw new HttpError(409, `The folder ${name} already exists and is not empty`, 'targetNotEmpty', { name });
  return target;
}

export function projectsDir() {
  return getConfig().projectsDir || path.join(os.homedir(), 'Projects');
}

/** Folders that hold projects but are too broad to suggest as the place for a new one. */
function tooBroad(dir: string) {
  if (path.parse(dir).root === dir || isBlocked(dir)) return true;
  const n = norm(dir);
  return [os.homedir(), '/Volumes', '/Users', '/home', '/mnt', '/media', '/private', '/tmp', '/private/tmp'].some((x) => norm(x) === n);
}

/** The folder most of the person's projects live in (the most recent one wins a tie). */
function commonParent(): string | undefined {
  const counts = new Map<string, { dir: string; n: number; last: number }>();
  for (const p of buildOverview().projects) {
    const dir = path.dirname(p.path);
    const k = norm(dir);
    const c = counts.get(k) ?? { dir, n: 0, last: 0 };
    c.n += 1;
    c.last = Math.max(c.last, p.lastActivity || 0);
    counts.set(k, c);
  }
  const ranked = [...counts.values()].sort((a, b) => b.n - a.n || b.last - a.last);
  for (const c of ranked) {
    if (tooBroad(c.dir)) continue;
    try { if (fs.statSync(c.dir).isDirectory()) return c.dir; } catch { /* gone */ }
  }
  return undefined;
}

/** Where clones and new projects go by default: the Projects folder from Settings, else where most projects live, else ~/Projects. */
export function defaultParent(): { path: string; from: PlacesResponse['defaultParentFrom'] } {
  const set = getConfig().projectsDir;
  if (set) return { path: set, from: 'setting' };
  const common = commonParent();
  if (common) return { path: common, from: 'common' };
  return { path: path.join(os.homedir(), 'Projects'), from: 'default' };
}

function saveProject(real: string): AddProjectResult {
  updateConfig((c) => {
    const list = (c.savedProjects ??= []);
    if (!list.some((x) => x.path === real)) list.push({ path: real, addedAt: Date.now() });
  });
  forgetFolder(real);
  invalidateOverview();
  return { projectId: projectIdFor(real), path: real };
}

function projectIdsByPath() {
  return new Map(buildOverview().projects.map((p) => [p.path, p.id]));
}

// ---------------- browse ----------------

function crumbsFor(real: string) {
  const root = path.parse(real).root;
  const out = [{ name: WIN ? root.replace(/\\$/, '') : '/', path: root }];
  let acc = root;
  for (const part of real.slice(root.length).split(path.sep).filter(Boolean)) {
    acc = path.join(acc, part);
    out.push({ name: part, path: acc });
  }
  return out;
}

export function browse(input: string | undefined, showHidden: boolean, allowMissing = false): BrowseResponse {
  let real: string;
  let missing: string[] | undefined;
  try {
    real = checkFolder(input || os.homedir());
  } catch (e) {
    // A folder that does not exist yet (a parent for a clone): open its nearest existing ancestor instead.
    if (!allowMissing || !input || !(e instanceof HttpError) || e.code !== 'folderNotFound') throw e;
    let up = path.resolve(expand(input));
    const parts: string[] = [];
    while (!fs.existsSync(up) && path.dirname(up) !== up) { parts.unshift(path.basename(up)); up = path.dirname(up); }
    real = checkFolder(up);
    missing = parts.length ? parts : undefined;
  }
  const ids = projectIdsByPath();
  const entries: BrowseEntry[] = [];
  let truncated = false;
  let dirents: fs.Dirent[] = [];
  try {
    dirents = fs.readdirSync(real, { withFileTypes: true });
  } catch {
    throw new HttpError(403, 'CloudCC cannot open that folder', 'folderUnreadable');
  }
  dirents.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }));
  for (const d of dirents) {
    if (!showHidden && (d.name.startsWith('.') || (WIN && /^(\$|ntuser)/i.test(d.name)))) continue;
    if (d.name === 'node_modules') continue;
    const full = path.join(real, d.name);
    let isDir = d.isDirectory();
    if (!isDir && d.isSymbolicLink()) {
      try { isDir = fs.statSync(full).isDirectory(); } catch { isDir = false; }
    }
    if (!isDir || isBlocked(full)) continue;
    if (entries.length >= 400) { truncated = true; break; }
    entries.push({ name: d.name, path: full, hasGit: fs.existsSync(path.join(full, '.git')), projectId: ids.get(full) });
  }
  const parent = path.dirname(real) !== real ? path.dirname(real) : undefined;
  return {
    path: real,
    parent: parent && !isBlocked(parent) ? parent : undefined,
    crumbs: crumbsFor(real),
    entries,
    hasGit: fs.existsSync(path.join(real, '.git')),
    projectId: ids.get(real),
    refused: notAddable(real) ? 'systemFolder' : undefined,
    truncated: truncated || undefined,
    missing,
    target: missing ? path.join(real, ...missing) : undefined,
  };
}

export function places(): PlacesResponse {
  const home = os.homedir();
  const out: Place[] = [{ kind: 'home', name: path.basename(home) || home, path: home }];
  const seen = new Set([norm(home)]);
  const add = (kind: Place['kind'], name: string, p: string) => {
    try {
      const real = fs.realpathSync(p);
      if (seen.has(norm(real)) || !fs.statSync(real).isDirectory() || isBlocked(real)) return;
      seen.add(norm(real));
      out.push({ kind, name, path: real });
    } catch { /* missing */ }
  };
  const pd = projectsDir();
  add('projects', path.basename(pd), pd);
  for (const n of ['Projects', 'Developer', 'code', 'Code', 'dev', 'src', 'repos', 'GitHub', path.join('Documents', 'GitHub'), 'Desktop', 'Documents']) {
    add('folder', path.basename(n), path.join(home, n));
  }
  if (process.platform === 'darwin') {
    try {
      for (const v of fs.readdirSync('/Volumes')) {
        const p = path.join('/Volumes', v);
        try { if (fs.realpathSync(p) !== '/') add('volume', v, p); } catch { /* gone */ }
      }
    } catch { /* none */ }
  } else if (WIN) {
    for (const l of 'CDEFGHIJKLMNOPQRSTUVWXYZ') {
      const p = `${l}:\\`;
      try { if (fs.existsSync(p)) { seen.add(norm(p)); out.push({ kind: 'drive', name: `${l}:`, path: p }); } } catch { /* not ready */ }
    }
  } else {
    for (const base of ['/mnt', path.join('/media', os.userInfo().username)]) {
      try { for (const v of fs.readdirSync(base)) add('volume', v, path.join(base, v)); } catch { /* none */ }
    }
  }
  // recent: folders that hold your latest projects
  const recent: Place[] = [];
  const rseen = new Set<string>();
  for (const p of buildOverview().projects.slice().sort((a, b) => b.lastActivity - a.lastActivity)) {
    const dir = path.dirname(p.path);
    if (rseen.has(norm(dir)) || isBlocked(dir) || !fs.existsSync(dir)) continue;
    rseen.add(norm(dir));
    recent.push({ kind: 'recent', name: path.basename(dir) || dir, path: dir });
    if (recent.length >= 6) break;
  }
  const def = defaultParent();
  return {
    home, projectsDir: pd, projectsDirDefault: !getConfig().projectsDir, defaultParent: def.path, defaultParentFrom: def.from,
    defaultParentExists: fs.existsSync(def.path), sep: path.sep, places: out, recent,
  };
}

// ---------------- add, create, remove ----------------

export function addFolder(input: string): AddProjectResult {
  const real = checkFolder(input);
  if (notAddable(real)) throw new HttpError(403, 'Pick a project folder inside this one', 'systemFolder');
  return saveProject(real);
}

export async function createProject(body: { name?: string; parent?: string; gitInit?: boolean; readme?: boolean }): Promise<AddProjectResult> {
  const name = checkName(body.name);
  if (body.gitInit && !(await commandExists('git'))) throw new HttpError(400, 'Git is not installed on this computer', 'gitMissing');
  const parent = ensureParent(body.parent || defaultParent().path);
  const target = checkTarget(parent, name);
  fs.mkdirSync(target, { recursive: true });
  const real = fs.realpathSync(target);
  if (body.readme && !fs.existsSync(path.join(real, 'README.md'))) fs.writeFileSync(path.join(real, 'README.md'), `# ${name}\n`);
  if (body.gitInit) {
    try {
      await exec('git', ['init'], { cwd: real, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    } catch (e) {
      throw new HttpError(500, ((e as { stderr?: string }).stderr || (e as Error).message).trim());
    }
  }
  return saveProject(real);
}

export function removeSaved(projectId: string) {
  const p = buildOverview().projects.find((x) => x.id === projectId);
  if (!p) throw new HttpError(404, 'Unknown project', 'unknownProject');
  if (!p.saved) throw new HttpError(400, 'This project comes from your Claude Code chats', 'notSavedProject');
  if (p.sessionCount > 0) throw new HttpError(409, 'This project has chats, so it stays in the list', 'projectHasChats');
  updateConfig((c) => { c.savedProjects = (c.savedProjects ?? []).filter((x) => x.path !== p.path); });
  invalidateOverview();
}

export function setProjectsDir(input: unknown) {
  const v = typeof input === 'string' ? input.trim() : '';
  if (!v) { updateConfig((c) => { delete c.projectsDir; }); return; }
  const abs = expand(v);
  if (!path.isAbsolute(abs)) throw new HttpError(400, 'Type the full path of a folder', 'projectsDirInvalid');
  const resolved = path.resolve(abs);
  if (isBlocked(resolved) || path.parse(resolved).root === resolved) throw new HttpError(403, 'That is a system folder', 'systemFolder');
  if (fs.existsSync(resolved)) checkFolder(resolved);
  updateConfig((c) => { c.projectsDir = resolved; });
}

// ---------------- GitHub ----------------

let ghPath: string | undefined;
async function gh(): Promise<string | undefined> {
  if (ghPath) return ghPath;
  if (!(await commandExists('gh'))) return undefined;
  try {
    const { stdout } = await exec(WIN ? 'where' : 'which', ['gh']);
    ghPath = stdout.split(/\r?\n/)[0].trim() || undefined;
  } catch { /* not found */ }
  return ghPath;
}

let repoCache: { at: number; data: GithubReposResponse } | undefined;

export async function githubRepos(fresh: boolean): Promise<GithubReposResponse> {
  if (!fresh && repoCache && Date.now() - repoCache.at < 60_000) return repoCache.data;
  const bin = await gh();
  if (!bin) return { cliInstalled: false, repos: [] };
  let user: string | undefined;
  try {
    user = (await exec(bin, ['api', 'user', '--jq', '.login'], { timeout: 10_000 })).stdout.trim() || undefined;
  } catch { /* not signed in */ }
  if (!user) return { cliInstalled: true, repos: [] };
  const jq = '.[] | [.full_name, .name, .private, (.description // ""), .updated_at, .clone_url, .ssh_url, .fork, .archived] | @json';
  const { stdout } = await exec(bin, ['api', '-X', 'GET', 'user/repos', '-f', 'per_page=100', '-f', 'sort=updated',
    '-f', 'affiliation=owner,collaborator,organization_member', '--paginate', '--jq', jq], { timeout: 30_000, maxBuffer: 32 * 1024 * 1024 });
  const repos: GithubReposResponse['repos'] = [];
  for (const line of stdout.split('\n')) {
    if (!line.trim()) continue;
    try {
      const [fullName, name, priv, description, updatedAt, cloneUrl, sshUrl, fork, archived] = JSON.parse(line);
      repos.push({ fullName, name, private: !!priv, description: description || undefined, updatedAt, cloneUrl, sshUrl, fork: !!fork, archived: !!archived });
    } catch { /* skip */ }
  }
  const data = { cliInstalled: true, user, repos };
  repoCache = { at: Date.now(), data };
  return data;
}

// ---------------- clone ----------------

function checkUrl(input: unknown): { url: string; host?: string; https: boolean } {
  const url = typeof input === 'string' ? input.trim() : '';
  if (!url || url.startsWith('-') || /\s/.test(url)) throw new HttpError(400, 'Paste a git URL (https or ssh)', 'cloneUrlInvalid');
  if (/^(https?|ssh|git):\/\//i.test(url)) {
    let u: URL;
    try { u = new URL(url); } catch { throw new HttpError(400, 'Paste a git URL (https or ssh)', 'cloneUrlInvalid'); }
    if (!u.hostname) throw new HttpError(400, 'Paste a git URL (https or ssh)', 'cloneUrlInvalid');
    if (u.password) throw new HttpError(400, 'Remove the password or token from the URL', 'cloneUrlCredentials');
    return { url, host: u.hostname.toLowerCase(), https: /^https:/i.test(url) };
  }
  const scp = /^[\w.-]+@([\w.-]+):(?!\/\/)\S+$/.exec(url);
  if (scp) return { url, host: scp[1].toLowerCase(), https: false };
  throw new HttpError(400, 'Paste a git URL (https or ssh)', 'cloneUrlInvalid');
}

export function nameFromUrl(url: string) {
  const last = url.replace(/[/\\]+$/, '').split(/[/:\\]/).pop() ?? '';
  return last.replace(/\.git$/i, '') || 'repository';
}

interface Job extends CloneJob { child?: ChildProcess; finishedAt?: number; cancelled?: boolean }
const jobs = new Map<string, Job>();

const PHASES: [RegExp, number, number][] = [
  [/^(Enumerating|Counting|Compressing) objects$/, 0, 10],
  [/^Receiving objects$/, 10, 75],
  [/^Resolving deltas$/, 85, 10],
  [/^(Updating|Checking out) files$/, 95, 5],
];

function publicJob(j: Job): CloneJob {
  const { child: _c, finishedAt: _f, cancelled: _x, ...rest } = j;
  return { ...rest, log: rest.log.slice(-40) };
}

function failure(j: Job, text: string): { code: ErrorCode; error: string } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !/%\s*\(/.test(l));
  const fatal = lines.filter((l) => /^(fatal|error|ERROR|remote: (error|fatal))/i.test(l));
  const detail = (fatal.length ? fatal : lines).slice(-3).join('\n') || `git exited`;
  if (/Authentication failed|could not read (Username|Password)|Permission denied \(publickey|Host key verification failed|terminal prompts disabled|Invalid username or (password|token)/i.test(text)) {
    return { code: 'cloneAuthFailed', error: detail };
  }
  if (/Repository not found|not found|does not exist|Could not resolve host|does not appear to be a git repository/i.test(text)) {
    return { code: 'cloneNotFound', error: detail };
  }
  void j;
  return { code: 'cloneFailed', error: detail };
}

export async function startClone(body: { url?: string; parent?: string; name?: string }): Promise<CloneJob> {
  if (!(await commandExists('git'))) throw new HttpError(400, 'Git is not installed on this computer', 'gitMissing');
  const { url, host, https } = checkUrl(body.url);
  const name = checkName(body.name?.trim() || nameFromUrl(url));
  const parent = ensureParent(body.parent || defaultParent().path);
  const target = checkTarget(parent, name);
  for (const j of jobs.values()) {
    if (j.state === 'running' && j.target === target) throw new HttpError(409, `The folder ${name} already exists and is not empty`, 'targetNotEmpty', { name });
  }
  const args: string[] = [];
  // GitHub over https with the gh CLI signed in: gh hands git the token for this one command. Nothing goes in the URL
  // or in .git/config, and nothing is stored.
  const bin = https && host === 'github.com' ? await gh() : undefined;
  if (bin) args.push('-c', `credential.helper=!"${bin.replace(/\\/g, '/').replace(/"/g, '')}" auth git-credential`);
  args.push('clone', '--progress', '--', url, target);
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', LC_ALL: 'C', LANG: 'C', LANGUAGE: 'C' };
  delete env.GIT_ASKPASS;
  delete env.SSH_ASKPASS;
  if (!env.GIT_SSH_COMMAND) env.GIT_SSH_COMMAND = 'ssh -o BatchMode=yes';

  const job: Job = { id: crypto.randomBytes(9).toString('base64url'), url, target, state: 'running', percent: 0, log: [] };
  jobs.set(job.id, job);
  const child = spawn('git', args, { cwd: parent, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  job.child = child;
  let buf = '';
  let all = '';
  const onLine = (line: string) => {
    const l = line.trim();
    if (!l) return;
    const m = /^(?:remote:\s*)?([A-Z][A-Za-z ]+?):\s+(\d+)%/.exec(l);
    if (m) {
      job.phase = m[1];
      job.phasePercent = Number(m[2]);
      const ph = PHASES.find(([re]) => re.test(m[1]));
      if (ph) job.percent = Math.max(job.percent, Math.min(99, Math.round(ph[1] + (ph[2] * job.phasePercent) / 100)));
      const tr = /,\s*([\d.]+ [KMGT]?i?B(?: \| [\d.]+ [KMGT]?i?B\/s)?)/.exec(l);
      if (tr) job.transfer = tr[1];
      if (/done\.?$/.test(l)) job.log.push(l);
      return;
    }
    job.log.push(l);
    if (job.log.length > 200) job.log.splice(0, job.log.length - 200);
  };
  const onData = (d: Buffer) => {
    const s = d.toString('utf8');
    all = (all + s).slice(-20_000);
    buf += s;
    const parts = buf.split(/[\r\n]/);
    buf = parts.pop() ?? '';
    parts.forEach(onLine);
  };
  child.stderr?.on('data', onData);
  child.stdout?.on('data', onData);
  child.on('error', (e) => {
    job.state = 'failed';
    job.code = 'cloneFailed';
    job.error = e.message;
    job.finishedAt = Date.now();
  });
  child.on('close', (code) => {
    if (buf) onLine(buf);
    job.child = undefined;
    job.finishedAt = Date.now();
    if (job.state !== 'running') return;
    if (job.cancelled) { job.state = 'cancelled'; return; }
    if (code === 0) {
      try {
        const r = saveProject(fs.realpathSync(target));
        job.projectId = r.projectId;
        job.state = 'done';
        job.percent = 100;
        repoCache = undefined;
      } catch (e) {
        job.state = 'failed';
        job.code = 'cloneFailed';
        job.error = (e as Error).message;
      }
      return;
    }
    const f = failure(job, all);
    job.state = 'failed';
    job.code = f.code;
    job.error = f.error;
  });
  // forget finished jobs after a while
  for (const [id, j] of jobs) if (j.finishedAt && Date.now() - j.finishedAt > 15 * 60_000) jobs.delete(id);
  return publicJob(job);
}

export function cloneJob(id: string): CloneJob {
  const j = jobs.get(id);
  if (!j) throw new HttpError(404, 'That clone is no longer running', 'cloneJobUnknown');
  return publicJob(j);
}

/** Stops git; git removes the folder it was cloning into. */
export function cancelClone(id: string): CloneJob {
  const j = jobs.get(id);
  if (!j) throw new HttpError(404, 'That clone is no longer running', 'cloneJobUnknown');
  if (j.state === 'running' && j.child) {
    j.cancelled = true;
    j.child.kill('SIGTERM');
  }
  return publicJob(j);
}

// ---------------- routes ----------------

export function addProjectRoutes(app: Hono) {
  app.get('/api/add-project/places', (c) => c.json(places()));
  app.get('/api/add-project/browse', (c) => c.json(browse(c.req.query('path') || undefined, c.req.query('hidden') === '1', c.req.query('create') === '1')));
  app.post('/api/add-project/folder', async (c) => {
    const { path: p } = await c.req.json<{ path: string }>();
    return c.json(addFolder(p ?? ''));
  });
  app.post('/api/add-project/create', async (c) => c.json(await createProject(await c.req.json())));
  app.get('/api/add-project/github', async (c) => {
    try {
      return c.json(await githubRepos(c.req.query('fresh') === '1'));
    } catch (e) {
      throw new HttpError(502, ((e as { stderr?: string }).stderr || (e as Error).message).trim().split('\n').slice(-2).join('\n'));
    }
  });
  app.post('/api/add-project/clone', async (c) => c.json(await startClone(await c.req.json())));
  app.get('/api/add-project/clone/:id', (c) => c.json(cloneJob(c.req.param('id'))));
  app.post('/api/add-project/clone/:id/cancel', (c) => c.json(cancelClone(c.req.param('id'))));
  app.post('/api/add-project/remove', async (c) => {
    const { projectId } = await c.req.json<{ projectId: string }>();
    removeSaved(projectId ?? '');
    return c.json({ ok: true });
  });
  app.put('/api/add-project/settings', async (c) => {
    const { projectsDir: dir } = await c.req.json<{ projectsDir?: string }>();
    setProjectsDir(dir);
    return c.json(places());
  });
}
