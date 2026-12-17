// The local channel between the CloudCC desktop app and this server.
//
// The app (tray, dock badge) needs a little state without the user's sign-in: how many chats run, how many wait for
// an approval, and the setup link on a fresh install. The server writes a random token to `<CLOUDCC_HOME>/desktop-token`
// (mode 0600). Only processes of the same OS user can read it, which is the same trust boundary as config.json. The
// app sends it in a header; requests that came through a proxy (Tailscale Serve, Cloudflare Tunnel, a reverse proxy)
// are refused even with the right token, so the token never works from outside this machine.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Context } from 'hono';
import { DATA_DIR, getConfig } from './store.js';
import { appLive } from './indexer.js';
import { runningTerminals } from './shell.js';
import { VERSION } from './version.js';

export const DESKTOP_TOKEN_FILE = path.join(DATA_DIR, 'desktop-token');
export const DESKTOP_HEADER = 'x-cloudcc-desktop-token';

let token: string | undefined;

/** Creates the token on first start; keeps it across restarts so a running app does not lose the channel. */
export function ensureDesktopToken(): string {
  try {
    const t = fs.readFileSync(DESKTOP_TOKEN_FILE, 'utf8').trim();
    if (t.length >= 32) return (token = t);
  } catch {
    /* not there yet */
  }
  token = crypto.randomBytes(32).toString('base64url');
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  fs.writeFileSync(DESKTOP_TOKEN_FILE, token, { mode: 0o600 });
  return token;
}

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const PROXY_HEADERS = ['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded', 'cf-connecting-ip', 'tailscale-user-login'];

/** True only for a direct loopback request that carries the right token. */
export function desktopAllowed(c: Context): boolean {
  if (!token) return false;
  const remote = (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)?.incoming?.socket?.remoteAddress;
  if (!remote || !LOOPBACK.has(remote)) return false;
  if (PROXY_HEADERS.some((h) => c.req.header(h) !== undefined)) return false;
  const sent = c.req.header(DESKTOP_HEADER);
  if (!sent) return false;
  const a = Buffer.from(sent);
  const b = Buffer.from(token);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export interface DesktopStatus {
  version: string;
  setupComplete: boolean;
  /** `/setup?token=…` while the account is not created yet */
  setupPath?: string;
  chats: { running: number; waiting: number };
  terminals: number;
}

export function desktopStatus(): DesktopStatus {
  const cfg = getConfig();
  let running = 0;
  let waiting = 0;
  for (const l of appLive.values()) {
    if (l.waiting) waiting++;
    else if (l.state === 'running') running++;
  }
  return {
    version: VERSION,
    setupComplete: cfg.setupComplete,
    setupPath: !cfg.setupComplete && cfg.setupToken ? `/setup?token=${encodeURIComponent(cfg.setupToken)}` : undefined,
    chats: { running, waiting },
    terminals: runningTerminals().length,
  };
}
