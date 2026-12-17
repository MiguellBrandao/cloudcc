import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import type { Profile, Project, SessionSummary, OverviewResponse } from '../shared/api.js';
import { getConfig, getMeta, updateConfig, SCAN_HOME, sha256 } from './store.js';

// ---------------- profiles ----------------

export function tildify(p: string) {
  const h = os.homedir();
  return p === h ? '~' : p.startsWith(h + path.sep) ? `~${p.slice(h.length)}` : p;
}

export function profileIdFor(dir: string) {
  return path.basename(dir).replace(/^\./, '') || 'claude';
}

function defaultLabel(dir: string) {
  const base = path.basename(dir).replace(/^\./, '');
  if (base === 'claude') return 'Personal';
  const rest = base.replace(/^claude[-_]?/, '');
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : base;
}

/** Finds every ~/.claude* folder that holds Claude Code sessions. */
export function discoverProfileDirs(): string[] {
  const found: string[] = [];
  try {
    for (const name of fs.readdirSync(SCAN_HOME)) {
      if (!name.startsWith('.claude')) continue;
      const dir = path.join(SCAN_HOME, name);
      try {
        if (fs.statSync(dir).isDirectory() && fs.statSync(path.join(dir, 'projects')).isDirectory()) found.push(dir);
      } catch {
        /* not a profile */
      }
    }
  } catch {
    /* unreadable home */
  }
  if (process.env.CLAUDE_CONFIG_DIR && fs.existsSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'projects'))) {
    found.push(path.resolve(process.env.CLAUDE_CONFIG_DIR));
  }
  return [...new Set(found)].sort((a, b) => (path.basename(a) === '.claude' ? -1 : path.basename(b) === '.claude' ? 1 : a.localeCompare(b)));
}

/** Merges discovered folders into the saved settings (new folders start enabled). */
export function syncProfiles() {
  const dirs = discoverProfileDirs();
  updateConfig((c) => {
    for (const dir of dirs) {
      if (!c.profiles.some((p) => p.dir === dir)) {
        c.profiles.push({ dir, label: defaultLabel(dir), enabled: true, isDefault: c.profiles.length === 0 });
      }
    }
    if (c.profiles.length && !c.profiles.some((p) => p.isDefault)) c.profiles[0].isDefault = true;
    // at least one profile is always on (older versions let every one be turned off)
    if (c.profiles.length && !c.profiles.some((p) => p.enabled)) (c.profiles.find((p) => p.isDefault) ?? c.profiles[0]).enabled = true;
    // the default is one that is on
    const def = c.profiles.find((p) => p.isDefault);
    if (def && !def.enabled) { def.isDefault = false; c.profiles.find((p) => p.enabled)!.isDefault = true; }
  });
}

export function addProfileDir(dir: string) {
  const abs = path.resolve(dir.replace(/^~(?=$|\/)/, os.homedir()));
  if (!fs.existsSync(path.join(abs, 'projects'))) throw new Error('That folder has no projects/ directory, so it is not a Claude profile.');
  updateConfig((c) => {
    if (!c.profiles.some((p) => p.dir === abs)) c.profiles.push({ dir: abs, label: defaultLabel(abs), enabled: true, isDefault: c.profiles.length === 0 });
  });
}

export function enabledProfiles() {
  return getConfig().profiles.filter((p) => p.enabled);
}

export function profileById(id: string) {
  return getConfig().profiles.find((p) => profileIdFor(p.dir) === id);
}

// ---------------- session files ----------------

interface ParsedSession {
  sessionId: string;
  cwd: string;
  title: string;
  createdAt: number;
  lastActivity: number;
  messageCount: number;
  model?: string;
  gitBranch?: string;
  lastPreview?: string;
}

const fileCache = new Map<string, { mtime: number; size: number; parsed: ParsedSession | null }>();

function textOf(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .filter((b) => b && typeof b === 'object' && (b as { type?: string }).type === 'text')
      .map((b) => (b as { text: string }).text)
      .join('\n');
  }
  return '';
}

export function cleanUserText(t: string) {
  return t
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '')
    .replace(/<ide_[a-z_]+>[\s\S]*?<\/ide_[a-z_]+>/g, '')
    .replace(/<command-(name|message|args)>[\s\S]*?<\/command-\1>/g, (m) => m.replace(/<[^>]+>/g, ' '))
    .replace(/<local-command-stdout>[\s\S]*?<\/local-command-stdout>/g, '')
    .trim();
}

function readLines(file: string, size: number): string[] {
  // Very large transcripts: read the head (cwd, first prompt) and the tail (title, last activity).
  if (size > 12 * 1024 * 1024) {
    const fd = fs.openSync(file, 'r');
    try {
      const head = Buffer.alloc(256 * 1024);
      fs.readSync(fd, head, 0, head.length, 0);
      const tailLen = 1024 * 1024;
      const tail = Buffer.alloc(tailLen);
      fs.readSync(fd, tail, 0, tailLen, size - tailLen);
      const h = head.toString('utf8').split('\n');
      const t = tail.toString('utf8').split('\n');
      return [...h.slice(0, -1), ...t.slice(1)];
    } finally {
      fs.closeSync(fd);
    }
  }
  return fs.readFileSync(file, 'utf8').split('\n');
}

function parseSessionFile(file: string, size: number): ParsedSession | null {
  let sessionId = path.basename(file, '.jsonl');
  let cwd = '';
  let aiTitle = '';
  let customTitle = '';
  let summary = '';
  let firstPrompt = '';
  let createdAt = 0;
  let lastActivity = 0;
  let messageCount = 0;
  let model: string | undefined;
  let gitBranch: string | undefined;
  let lastPreview: string | undefined;
  for (const line of readLines(file, size)) {
    if (!line || line[0] !== '{') continue;
    let d: Record<string, any>;
    try {
      d = JSON.parse(line);
    } catch {
      continue;
    }
    const ts = d.timestamp ? Date.parse(d.timestamp) : 0;
    if (ts) {
      if (!createdAt || ts < createdAt) createdAt = ts;
      if (ts > lastActivity) lastActivity = ts;
    }
    if (d.cwd && !cwd) cwd = d.cwd;
    if (d.gitBranch) gitBranch = d.gitBranch;
    if (d.sessionId) sessionId = d.sessionId;
    switch (d.type) {
      case 'ai-title':
        if (d.aiTitle) aiTitle = d.aiTitle;
        break;
      case 'custom-title':
        if (d.customTitle) customTitle = d.customTitle;
        break;
      case 'summary':
        if (d.summary) summary = d.summary;
        break;
      case 'user': {
        if (d.isMeta || d.isSidechain) break;
        const t = cleanUserText(textOf(d.message?.content));
        if (t) {
          messageCount++;
          if (!firstPrompt) firstPrompt = t;
        }
        break;
      }
      case 'assistant': {
        if (d.isSidechain) break;
        if (d.message?.model && d.message.model !== '<synthetic>') model = d.message.model;
        const t = textOf(d.message?.content);
        if (t) {
          lastPreview = t;
          messageCount++;
        }
        break;
      }
    }
  }
  if (!firstPrompt && !aiTitle && !customTitle) return null; // metadata-only files
  const title = customTitle || aiTitle || summary || firstPrompt.split('\n')[0].slice(0, 120) || 'Untitled session';
  return {
    sessionId,
    cwd,
    title,
    createdAt: createdAt || lastActivity,
    lastActivity,
    messageCount,
    model,
    gitBranch,
    lastPreview: lastPreview?.replace(/\s+/g, ' ').slice(0, 160),
  };
}

function parsedFor(file: string): ParsedSession | null {
  let st: fs.Stats;
  try {
    st = fs.statSync(file);
  } catch {
    return null;
  }
  const hit = fileCache.get(file);
  if (hit && hit.mtime === st.mtimeMs && hit.size === st.size) return hit.parsed;
  let parsed: ParsedSession | null = null;
  try {
    parsed = parseSessionFile(file, st.size);
  } catch {
    parsed = null;
  }
  fileCache.set(file, { mtime: st.mtimeMs, size: st.size, parsed });
  return parsed;
}

/** Absolute path of a session transcript, or undefined. */
export function sessionFile(profileDir: string, sessionId: string): string | undefined {
  const root = path.join(profileDir, 'projects');
  try {
    for (const d of fs.readdirSync(root)) {
      const f = path.join(root, d, `${sessionId}.jsonl`);
      if (fs.existsSync(f)) return f;
    }
  } catch {
    /* none */
  }
  return undefined;
}

// ---------------- running sessions ----------------

export interface ExternalLive { pid: number; sessionId: string; cwd: string; status: string }

function alive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

export function externalLiveSessions(profileDir: string): ExternalLive[] {
  const dir = path.join(profileDir, 'sessions');
  const out: ExternalLive[] = [];
  try {
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.json')) continue;
      try {
        const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        if (d.pid && d.sessionId && alive(d.pid)) out.push({ pid: d.pid, sessionId: d.sessionId, cwd: d.cwd ?? '', status: d.status ?? 'idle' });
      } catch {
        /* partial write */
      }
    }
  } catch {
    /* no sessions dir */
  }
  return out;
}

// Live sessions started inside CloudCC register here (see live.ts).
export const appLive = new Map<string, { liveId: string; profileId: string; state: string; waiting: boolean }>(); // key: profileId:sessionId

// ---------------- classification ----------------

const MARKERS = ['.git', 'package.json', 'pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod', 'composer.json', 'Gemfile', 'pom.xml', 'build.gradle', 'build.gradle.kts', 'deno.json', 'CLAUDE.md', '.claude', 'Makefile', 'CMakeLists.txt', 'pubspec.yaml', 'Package.swift'];
const classifyCache = new Map<string, { at: number; isProject: boolean; hasGit: boolean; branch?: string; hasClaudeMd: boolean }>();

function looksTemporary(p: string) {
  const plain = ['', 'Downloads', 'Documents', 'Desktop'].flatMap((x) => [path.join(os.homedir(), x), path.join(SCAN_HOME, x)]);
  if (plain.includes(p) || /\/(scratch|scratch-workspaces)(\/|$)/i.test(p)) return true;
  if (process.env.CLOUDCC_ALLOW_TMP) return false; // demos live in a temp folder
  return /\/(tmp|temp)(\/|$)/i.test(p) || p.startsWith(os.tmpdir());
}

export function inspectFolder(p: string) {
  const hit = classifyCache.get(p);
  if (hit && Date.now() - hit.at < 30_000) return hit;
  let isProject = false;
  let hasGit = false;
  let hasClaudeMd = false;
  let branch: string | undefined;
  try {
    if (fs.statSync(p).isDirectory()) {
      const names = new Set(fs.readdirSync(p));
      hasGit = names.has('.git');
      hasClaudeMd = names.has('CLAUDE.md');
      isProject = !looksTemporary(p) && MARKERS.some((m) => names.has(m));
      if (hasGit) {
        try {
          let gitDir = path.join(p, '.git');
          if (fs.statSync(gitDir).isFile()) {
            const m = /gitdir:\s*(.+)/.exec(fs.readFileSync(gitDir, 'utf8'));
            if (m) gitDir = path.resolve(p, m[1].trim());
          }
          const head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
          branch = head.startsWith('ref:') ? head.replace(/^ref:\s*refs\/heads\//, '') : head.slice(0, 7);
        } catch {
          /* no HEAD */
        }
      }
    }
  } catch {
    /* folder gone */
  }
  const r = { at: Date.now(), isProject, hasGit, branch, hasClaudeMd };
  classifyCache.set(p, r);
  return r;
}

/** Drops the cached look of a folder (after a clone or git init in it). */
export function forgetFolder(p: string) {
  classifyCache.delete(p);
}

/** Sessions in Claude Code worktrees (…/.claude/worktrees/x) belong to the parent project. */
function projectRootFor(cwd: string) {
  const m = /^(.*?)\/\.claude\/worktrees\/[^/]+/.exec(cwd);
  return m ? m[1] : cwd;
}

export const projectIdFor = (p: string) => sha256(p).slice(0, 12);

// ---------------- overview ----------------

let memo: { at: number; data: OverviewResponse } | undefined;

export function invalidateOverview() {
  memo = undefined;
}

export function buildOverview(): OverviewResponse {
  if (memo && Date.now() - memo.at < 1500) return memo.data;
  const meta = getMeta();
  const cfg = getConfig();
  const profiles: Profile[] = [];
  const sessions: SessionSummary[] = [];
  const projectMap = new Map<string, Project>();
  // folders added with "Add project" are projects even when they look temporary
  const saved = new Map((cfg.savedProjects ?? []).map((x) => [x.path, x]));

  for (const p of cfg.profiles) {
    const profileId = profileIdFor(p.dir);
    const prof: Profile = { id: profileId, dir: p.dir, displayDir: tildify(p.dir), label: p.label, enabled: p.enabled, isDefault: p.isDefault, projectCount: 0, chatCount: 0 };
    profiles.push(prof);
    if (!p.enabled) continue;
    const external = new Map(externalLiveSessions(p.dir).map((e) => [e.sessionId, e]));
    const root = path.join(p.dir, 'projects');
    let dirs: string[] = [];
    try {
      dirs = fs.readdirSync(root);
    } catch {
      continue;
    }
    const projSet = new Set<string>();
    for (const d of dirs) {
      let files: string[] = [];
      try {
        files = fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.jsonl'));
      } catch {
        continue;
      }
      for (const f of files) {
        const parsed = parsedFor(path.join(root, d, f));
        if (!parsed || !parsed.cwd) continue;
        const key = `${profileId}:${parsed.sessionId}`;
        const m = meta.sessions[key] ?? {};
        const rootPath = projectRootFor(parsed.cwd);
        const info = inspectFolder(rootPath);
        const override = meta.projects[rootPath]?.kind;
        const isProject = override ? override === 'project' : saved.has(rootPath) || info.isProject;
        const ext = external.get(parsed.sessionId);
        const app = appLive.get(key);
        let status: SessionSummary['status'] = 'idle';
        if (app && app.state !== 'stopped') status = app.waiting ? 'waiting' : 'running';
        else if (ext) status = /wait|permission|input/i.test(ext.status) ? 'waiting' : 'running';
        const s: SessionSummary = {
          id: parsed.sessionId,
          profileId,
          title: m.title || parsed.title,
          cwd: parsed.cwd,
          projectId: isProject ? projectIdFor(rootPath) : null,
          kind: isProject ? 'project' : 'chat',
          createdAt: parsed.createdAt,
          lastActivity: parsed.lastActivity,
          messageCount: parsed.messageCount,
          model: parsed.model,
          gitBranch: parsed.gitBranch,
          status,
          liveSource: app && app.state !== 'stopped' ? 'app' : ext ? 'external' : undefined,
          liveId: app && app.state !== 'stopped' ? app.liveId : undefined,
          pid: ext?.pid,
          lastPreview: parsed.lastPreview,
          pinned: !!m.pinned,
        };
        sessions.push(s);
        if (isProject) {
          projSet.add(rootPath);
          const id = projectIdFor(rootPath);
          let proj = projectMap.get(id);
          if (!proj) {
            proj = {
              id,
              name: meta.projects[rootPath]?.name || path.basename(rootPath),
              path: rootPath,
              profileIds: [],
              sessionCount: 0,
              runningCount: 0,
              lastActivity: 0,
              hasGit: info.hasGit,
              branch: info.branch,
              hasClaudeMd: info.hasClaudeMd,
              pinned: !!meta.projects[rootPath]?.pinned,
            };
            projectMap.set(id, proj);
          }
          if (!proj.profileIds.includes(profileId)) proj.profileIds.push(profileId);
          proj.sessionCount++;
          if (s.status === 'running' || s.status === 'waiting') proj.runningCount++;
          proj.lastActivity = Math.max(proj.lastActivity, s.lastActivity);
        } else {
          prof.chatCount++;
        }
      }
    }
    prof.projectCount = projSet.size;
  }

  // saved folders: listed without chats too, and shown for every profile that is on
  const enabledIds = cfg.profiles.filter((p) => p.enabled).map((p) => profileIdFor(p.dir));
  for (const sp of saved.values()) {
    const id = projectIdFor(sp.path);
    let proj = projectMap.get(id);
    if (!proj) {
      let isDir = false;
      try { isDir = fs.statSync(sp.path).isDirectory(); } catch { /* gone */ }
      if (!isDir) continue;
      const info = inspectFolder(sp.path);
      proj = {
        id, name: meta.projects[sp.path]?.name || path.basename(sp.path), path: sp.path, profileIds: [], sessionCount: 0, runningCount: 0,
        lastActivity: sp.addedAt, hasGit: info.hasGit, branch: info.branch, hasClaudeMd: info.hasClaudeMd, pinned: !!meta.projects[sp.path]?.pinned,
      };
      projectMap.set(id, proj);
    }
    proj.saved = true;
    for (const pid of enabledIds) if (!proj.profileIds.includes(pid)) proj.profileIds.push(pid);
  }

  sessions.sort((a, b) => b.lastActivity - a.lastActivity);
  const projects = [...projectMap.values()].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivity - a.lastActivity);
  const data: OverviewResponse = {
    profiles,
    projects,
    chats: sessions.filter((s) => s.kind === 'chat'),
    running: sessions.filter((s) => s.status === 'running' || s.status === 'waiting'),
  };
  memo = { at: Date.now(), data };
  return data;
}

export function allSessions(): SessionSummary[] {
  const o = buildOverview();
  // running is a subset; rebuild the list from chats + running
  const map = new Map<string, SessionSummary>();
  for (const s of [...o.chats, ...o.running]) map.set(`${s.profileId}:${s.id}`, s);
  return [...map.values()];
}

/** Every session of one project. */
export function projectSessions(projectId: string): SessionSummary[] {
  buildOverview();
  return memoSessionsByProject(projectId);
}

function memoSessionsByProject(projectId: string): SessionSummary[] {
  // Rebuild cheaply from the cache: parsedFor is memoised per file.
  const out: SessionSummary[] = [];
  const meta = getMeta();
  for (const p of enabledProfiles()) {
    const profileId = profileIdFor(p.dir);
    const external = new Map(externalLiveSessions(p.dir).map((e) => [e.sessionId, e]));
    const root = path.join(p.dir, 'projects');
    let dirs: string[] = [];
    try {
      dirs = fs.readdirSync(root);
    } catch {
      continue;
    }
    for (const d of dirs) {
      let files: string[] = [];
      try {
        files = fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.jsonl'));
      } catch {
        continue;
      }
      for (const f of files) {
        const parsed = parsedFor(path.join(root, d, f));
        if (!parsed?.cwd || projectIdFor(projectRootFor(parsed.cwd)) !== projectId) continue;
        const key = `${profileId}:${parsed.sessionId}`;
        const m = meta.sessions[key] ?? {};
        const ext = external.get(parsed.sessionId);
        const app = appLive.get(key);
        let status: SessionSummary['status'] = 'idle';
        if (app && app.state !== 'stopped') status = app.waiting ? 'waiting' : 'running';
        else if (ext) status = /wait|permission|input/i.test(ext.status) ? 'waiting' : 'running';
        out.push({
          id: parsed.sessionId,
          profileId,
          title: m.title || parsed.title,
          cwd: parsed.cwd,
          projectId,
          kind: 'project',
          createdAt: parsed.createdAt,
          lastActivity: parsed.lastActivity,
          messageCount: parsed.messageCount,
          model: parsed.model,
          gitBranch: parsed.gitBranch,
          status,
          liveSource: app && app.state !== 'stopped' ? 'app' : ext ? 'external' : undefined,
          liveId: app && app.state !== 'stopped' ? app.liveId : undefined,
          pid: ext?.pid,
          lastPreview: parsed.lastPreview,
          pinned: !!m.pinned,
        });
      }
    }
  }
  return out.sort((a, b) => b.lastActivity - a.lastActivity);
}

export function findSession(profileId: string, sessionId: string): SessionSummary | undefined {
  const o = buildOverview();
  const direct = [...o.chats, ...o.running].find((s) => s.profileId === profileId && s.id === sessionId);
  if (direct) return direct;
  for (const proj of o.projects) {
    const s = memoSessionsByProject(proj.id).find((x) => x.profileId === profileId && x.id === sessionId);
    if (s) return s;
  }
  return undefined;
}

export function findProject(projectId: string): Project | undefined {
  return buildOverview().projects.find((p) => p.id === projectId);
}
