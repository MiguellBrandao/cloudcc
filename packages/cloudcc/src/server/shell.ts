import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import type WebSocket from 'ws';
import type { IPty } from '@lydell/node-pty';
import type { ShellClientMessage } from '../shared/api.js';
import { profileById } from './indexer.js';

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

interface PtyEntry {
  pty: IPty;
  clients: Set<WebSocket>;
  buffer: string;
  killTimer?: NodeJS.Timeout;
}

const ptys = new Map<string, PtyEntry>();
const KEEP_MS = 10 * 60 * 1000; // keep a disconnected terminal alive for 10 minutes
const BUFFER_MAX = 200_000;

function defaultShell() {
  if (process.platform === 'win32') return 'powershell.exe';
  return process.env.SHELL || (process.platform === 'darwin' ? '/bin/zsh' : '/bin/bash');
}

export interface ShellOptions {
  key: string;            // reuse key (same params + same login)
  cwd: string;
  profileId?: string;
  mode: 'shell' | 'claude';
  resume?: string;
}

function spawnPty(o: ShellOptions): IPty {
  const ptyMod = require('@lydell/node-pty') as typeof import('@lydell/node-pty');
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) if (v !== undefined) env[k] = v;
  env.TERM = 'xterm-256color';
  env.COLORTERM = 'truecolor';
  delete env.CLOUDCC_SERVICE;
  const prof = o.profileId ? profileById(o.profileId) : undefined;
  if (prof && path.resolve(prof.dir) !== path.join(os.homedir(), '.claude')) env.CLAUDE_CONFIG_DIR = prof.dir;
  else delete env.CLAUDE_CONFIG_DIR;

  const shell = defaultShell();
  let args: string[] = [];
  if (o.mode === 'claude') {
    const resume = o.resume && /^[0-9a-f-]{36}$/i.test(o.resume) ? ` --resume ${o.resume}` : '';
    if (process.platform === 'win32') args = ['-NoLogo', '-NoExit', '-Command', `claude${resume}`];
    else args = ['-l', '-c', `claude${resume}; exec "${shell}" -l`];
  } else if (process.platform !== 'win32') {
    args = ['-l'];
  }
  const cwd = fs.existsSync(o.cwd) ? o.cwd : os.homedir();
  return ptyMod.spawn(shell, args, { name: 'xterm-256color', cols: 100, rows: 30, cwd, env });
}

export function attachShell(ws: WebSocket, o: ShellOptions) {
  let entry = ptys.get(o.key);
  if (!entry) {
    let pty: IPty;
    try {
      pty = spawnPty(o);
    } catch (e) {
      ws.send(`\r\n\x1b[31mCould not start the terminal: ${(e as Error).message}\x1b[0m\r\n`);
      ws.close();
      return;
    }
    const created: PtyEntry = { pty, clients: new Set(), buffer: '' };
    entry = created;
    ptys.set(o.key, created);
    pty.onData((d) => {
      created.buffer = (created.buffer + d).slice(-BUFFER_MAX);
      for (const c of created.clients) if (c.readyState === 1) c.send(d);
    });
    pty.onExit(({ exitCode }) => {
      for (const c of created.clients) {
        if (c.readyState === 1) {
          c.send(`\r\n\x1b[90m[process exited with code ${exitCode}]\x1b[0m\r\n`);
          c.close(4000, 'exited');
        }
      }
      ptys.delete(o.key);
    });
  } else if (entry.buffer) {
    clearTimeout(entry.killTimer);
    ws.send(entry.buffer);
  }
  const e = entry;
  e.clients.add(ws);
  ws.on('message', (raw) => {
    let m: ShellClientMessage;
    try {
      m = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (m.type === 'input' && typeof m.data === 'string') e.pty.write(m.data);
    else if (m.type === 'resize' && m.cols > 0 && m.rows > 0) {
      try {
        e.pty.resize(Math.min(500, Math.floor(m.cols)), Math.min(200, Math.floor(m.rows)));
      } catch {
        /* exited */
      }
    }
  });
  ws.on('close', () => {
    e.clients.delete(ws);
    if (e.clients.size === 0) {
      clearTimeout(e.killTimer);
      e.killTimer = setTimeout(() => {
        if (e.clients.size === 0) {
          e.pty.kill();
          ptys.delete(o.key);
        }
      }, KEEP_MS);
    }
  });
}

export function killAllPtys() {
  for (const e of ptys.values()) e.pty.kill();
  ptys.clear();
}
