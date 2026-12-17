import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import type WebSocket from 'ws';
import type { IPty } from '@lydell/node-pty';
import { randomUUID } from 'node:crypto';
import type { ShellClientMessage, TerminalInfo, TerminalKind } from '../shared/api.js';
import { profileById } from './indexer.js';
import { HttpError } from './files.js';
import { notify } from './notify.js';

const require = createRequire(import.meta.url);

/** node-pty's prebuilt spawn-helper sometimes ships without the executable bit (posix_spawnp failed). */
export function fixPtyPermissions() {
  if (process.platform === 'win32') return;
  const roots: string[] = [];
  for (const pkg of ['@lydell/node-pty', `@lydell/node-pty-${process.platform}-${process.arch}`]) {
    try {
      roots.push(path.dirname(require.resolve(`${pkg}/package.json`)));
    } catch {
      /* not installed */
    }
  }
  const walk = (d: string, depth: number) => {
    if (depth > 4) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory() && e.name !== 'node_modules') walk(p, depth + 1);
      else if (e.name === 'spawn-helper') {
        const mode = fs.statSync(p).mode;
        if ((mode & 0o111) === 0) fs.chmodSync(p, mode | 0o755);
      }
    }
  };
  for (const r of roots) {
    try {
      walk(r, 0);
    } catch {
      /* best effort */
    }
  }
}

// ---------------- terminals ----------------
// Terminals belong to a scope: a project (its id) or, for chats outside a project, a folder.
// They keep running with no viewer until their process ends; an ended one stays listed until closed.

export interface TerminalScope { key: string; projectId: string | null; root: string }

interface Term {
  id: string;
  scope: TerminalScope;
  kind: TerminalKind;
  cwd: string;
  profileId?: string;
  resume?: string;
  createdAt: number;
  customLabel?: string;
  pty: IPty;
  shellName: string;
  clients: Set<WebSocket>;
  buffer: string;
  proc: string;
  runningSince?: number;
  exitCode?: number;
  exited: boolean;
}

const terms = new Map<string, Term>();
const BUFFER_MAX = 200_000;
export const MAX_PER_SCOPE = 12;
export const MAX_TOTAL = 40;

function defaultShell() {
  if (process.platform === 'win32') return 'powershell.exe';
  return process.env.SHELL || (process.platform === 'darwin' ? '/bin/zsh' : '/bin/bash');
}

const baseName = (p: string) => path.basename(p).replace(/^-/, '').replace(/\.exe$/i, '');

function spawnPty(o: { cwd: string; profileId?: string; kind: TerminalKind; resume?: string }): IPty {
  const ptyMod = require('@lydell/node-pty') as typeof import('@lydell/node-pty');
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) if (v !== undefined) env[k] = v;
  env.TERM = 'xterm-256color';
  env.COLORTERM = 'truecolor';
  delete env.CLOUDCC_SERVICE;
  // CloudCC may itself run inside Claude Code; a nested claude must not think it is a child of that session.
  delete env.CLAUDECODE;
  delete env.CLAUDE_CODE_ENTRYPOINT;
  delete env.CLAUDE_CODE_SSE_PORT;
  const prof = o.profileId ? profileById(o.profileId) : undefined;
  if (prof && path.resolve(prof.dir) !== path.join(os.homedir(), '.claude')) env.CLAUDE_CONFIG_DIR = prof.dir;
  else delete env.CLAUDE_CONFIG_DIR;

  const shell = defaultShell();
  let args: string[] = [];
  if (o.kind === 'claude' && process.platform === 'win32') args = ['-NoLogo', '-NoExit', '-Command', claudeCommand(o.resume)];
  else if (process.platform !== 'win32') args = ['-l'];
  const cwd = fs.existsSync(o.cwd) ? o.cwd : os.homedir();
  return ptyMod.spawn(shell, args, { name: 'xterm-256color', cols: 100, rows: 30, cwd, env });
}

function claudeCommand(resume?: string) {
  return `claude${resume && /^[0-9a-f-]{36}$/i.test(resume) ? ` --resume ${resume}` : ''}`;
}

/** The foreground process of a terminal, read from the PTY (macOS and Linux). */
function readProc(t: Term): string {
  if (t.exited) return t.proc;
  try {
    const name = baseName(t.pty.process || '');
    return name || t.shellName;
  } catch {
    return t.proc || t.shellName;
  }
}

/** A command that ran this long and then gave the prompt back is worth a notification. */
const NOTIFY_AFTER_MS = 15_000;

function refresh(t: Term) {
  if (t.exited) return;
  const proc = readProc(t);
  if (proc === t.shellName && t.proc !== t.shellName && t.runningSince && Date.now() - t.runningSince >= NOTIFY_AFTER_MS) {
    const label = t.kind === 'claude' && /^\d+\.\d+/.test(t.proc) ? 'claude' : t.proc;
    void notify({
      kind: 'terminal',
      terminalId: t.id,
      chat: t.customLabel || label,
      project: path.basename(t.scope.root),
      detail: t.customLabel ? label : undefined,
      params: { seconds: Math.round((Date.now() - t.runningSince) / 1000) },
      url: t.scope.projectId ? `/p/${t.scope.projectId}/terminal?term=${t.id}` : `/new?cwd=${encodeURIComponent(t.scope.root)}&view=terminal&term=${t.id}`,
    });
  }
  if (proc === t.shellName) t.runningSince = undefined;
  else if (proc !== t.proc || !t.runningSince) t.runningSince = Date.now();
  t.proc = proc;
}

// Poll the foreground process cheaply, so "running since" is known even when nobody looks.
let poller: NodeJS.Timeout | undefined;
function ensurePoller() {
  if (poller) return;
  poller = setInterval(() => {
    if (!terms.size) {
      clearInterval(poller);
      poller = undefined;
      return;
    }
    for (const t of terms.values()) refresh(t);
  }, 2000);
  poller.unref();
}

function info(t: Term): TerminalInfo {
  refresh(t);
  // Claude Code's native binary names its process after its version ("2.1.3").
  const procLabel = t.kind === 'claude' && /^\d+\.\d+/.test(t.proc) ? 'claude' : t.proc;
  return {
    id: t.id,
    projectId: t.scope.projectId,
    root: t.scope.root,
    cwd: t.cwd,
    kind: t.kind,
    label: t.customLabel || procLabel,
    renamed: !!t.customLabel,
    process: procLabel,
    state: t.exited ? 'exited' : t.proc !== t.shellName ? 'running' : 'idle',
    exitCode: t.exited ? t.exitCode : undefined,
    runningSince: t.exited ? undefined : t.runningSince,
    resume: t.resume,
    profileId: t.profileId,
    createdAt: t.createdAt,
  };
}

export function listTerminals(scopeKey: string): TerminalInfo[] {
  return [...terms.values()].filter((t) => t.scope.key === scopeKey).map(info);
}

/** Terminals with a command running, across every scope (for the Running page). */
export function runningTerminals(): TerminalInfo[] {
  return [...terms.values()].map(info).filter((t) => t.state === 'running');
}

export function getTerminal(id: string): TerminalInfo | undefined {
  const t = terms.get(id);
  return t && info(t);
}

export function createTerminal(scope: TerminalScope, o: { kind: TerminalKind; cwd: string; profileId?: string; resume?: string }): TerminalInfo {
  const inScope = [...terms.values()].filter((t) => t.scope.key === scope.key).length;
  if (inScope >= MAX_PER_SCOPE) throw new HttpError(429, `This project already has ${MAX_PER_SCOPE} terminals. Close one to open another.`, 'tooManyProjectTerminals', { count: MAX_PER_SCOPE });
  if (terms.size >= MAX_TOTAL) throw new HttpError(429, `CloudCC already runs ${MAX_TOTAL} terminals. Close some to open another.`, 'tooManyTerminals', { count: MAX_TOTAL });
  let pty: IPty;
  try {
    pty = spawnPty(o);
  } catch (e) {
    throw new HttpError(500, `Could not start the terminal: ${(e as Error).message}`, 'terminalStartFailed', { detail: (e as Error).message });
  }
  const shellName = baseName(defaultShell());
  const t: Term = {
    id: randomUUID().slice(0, 8),
    scope,
    kind: o.kind,
    cwd: o.cwd,
    profileId: o.profileId,
    resume: o.kind === 'claude' ? o.resume : undefined,
    createdAt: Date.now(),
    pty,
    shellName,
    clients: new Set(),
    buffer: '',
    proc: shellName,
    exited: false,
  };
  terms.set(t.id, t);
  pty.onData((d) => {
    t.buffer = (t.buffer + d).slice(-BUFFER_MAX);
    for (const c of t.clients) if (c.readyState === 1) c.send(d);
  });
  pty.onExit(({ exitCode }) => {
    t.exited = true;
    t.exitCode = exitCode;
    t.runningSince = undefined;
    const note = `\r\n\x1b[90m[process exited with code ${exitCode}]\x1b[0m\r\n`;
    t.buffer = (t.buffer + note).slice(-BUFFER_MAX);
    for (const c of t.clients) {
      if (c.readyState === 1) {
        c.send(note);
        c.close(4000, 'exited');
      }
    }
    t.clients.clear();
  });
  // Claude runs as a command typed into an interactive shell (not `sh -c`): the shell gives it its own
  // foreground process group, so the tab can see it running, and the shell stays when it ends.
  if (o.kind === 'claude' && process.platform !== 'win32') {
    let sent = false;
    const send = () => {
      if (sent || t.exited) return;
      sent = true;
      sub.dispose();
      t.pty.write(claudeCommand(o.resume) + '\r');
    };
    const sub = pty.onData(() => setTimeout(send, 150)); // the shell printed its prompt
    setTimeout(send, 2500).unref();
  }
  ensurePoller();
  return info(t);
}

/** Makes sure the scope has a terminal: opening the view gives a plain shell at the root. */
export function ensureTerminal(scope: TerminalScope, profileId?: string): TerminalInfo[] {
  if (![...terms.values()].some((t) => t.scope.key === scope.key)) createTerminal(scope, { kind: 'shell', cwd: scope.root, profileId });
  return listTerminals(scope.key);
}

export function renameTerminal(id: string, label: string): TerminalInfo {
  const t = terms.get(id);
  if (!t) throw new HttpError(404, 'This terminal was closed', 'terminalClosed');
  t.customLabel = label.trim().slice(0, 40) || undefined;
  return info(t);
}

export function closeTerminal(id: string) {
  const t = terms.get(id);
  if (!t) return;
  terms.delete(id);
  for (const c of t.clients) if (c.readyState === 1) c.close(4404, 'closed');
  t.clients.clear();
  if (!t.exited) {
    try {
      t.pty.kill();
    } catch {
      /* already gone */
    }
  }
}

/** Attaches a browser to a terminal: replays the scrollback, then streams. */
export function attachTerminal(ws: WebSocket, id: string) {
  const t = terms.get(id);
  if (!t) {
    ws.close(4404, 'closed');
    return;
  }
  if (t.buffer) ws.send(t.buffer);
  if (t.exited) {
    ws.close(4000, 'exited');
    return;
  }
  t.clients.add(ws);
  ws.on('message', (raw) => {
    if (t.exited) return;
    let m: ShellClientMessage;
    try {
      m = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (m.type === 'input' && typeof m.data === 'string') t.pty.write(m.data);
    else if (m.type === 'resize' && m.cols > 0 && m.rows > 0) {
      try {
        t.pty.resize(Math.min(500, Math.floor(m.cols)), Math.min(200, Math.floor(m.rows)));
      } catch {
        /* exited */
      }
    }
  });
  ws.on('close', () => t.clients.delete(ws));
}

/** On shutdown: end every terminal. */
export function killAllPtys() {
  for (const t of terms.values()) {
    for (const c of t.clients) if (c.readyState === 1) c.close(1001, 'shutdown');
    if (!t.exited) {
      try {
        t.pty.kill();
      } catch {
        /* already gone */
      }
    }
  }
  terms.clear();
}
