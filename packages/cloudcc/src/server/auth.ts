import crypto from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { generateSecret, checkTotp, keyUri } from './totp.js';
import QRCode from 'qrcode';
import type { PasswordCheckResponse } from '../shared/api.js';
import { getConfig, updateConfig, sha256, type AuthSession } from './store.js';

export const COOKIE = 'cloudcc_session';
export const SETUP_COOKIE = 'cloudcc_setup';
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;

// A short list of the most common passwords. Long, unique passwords are what really matters,
// and the 12-character minimum already rules out most of the leaked-password lists.
const COMMON = new Set(
  `123456789012 password1234 password12345 qwertyuiop12 123123123123 iloveyou1234 admin1234567 welcome12345
   passw0rd1234 letmein12345 qwerty123456 abc123456789 111111111111 000000000000 password123! changeme1234
   correcthorsebatterystaple trustno112345 superman1234 football1234 baseball1234 monkey123456 dragon123456
   sunshine1234 princess1234 starwars1234 whatever1234 qazwsxedcrfv 1q2w3e4r5t6y zaq12wsxcde3 asdfghjkl123`
    .split(/\s+/)
    .filter(Boolean),
);

export function checkPassword(username: string, password: string): PasswordCheckResponse {
  const minLength = password.length >= 12;
  const lower = password.toLowerCase();
  const notCommon = !COMMON.has(lower) && !/^(.)\1+$/.test(password) && !/^(0123456789|1234567890)+/.test(password);
  const notUsername = !username || !lower.includes(username.toLowerCase());
  let classes = 0;
  if (/[a-z]/.test(password)) classes++;
  if (/[A-Z]/.test(password)) classes++;
  if (/[0-9]/.test(password)) classes++;
  if (/[^a-zA-Z0-9]/.test(password)) classes++;
  let score = 0;
  if (password.length >= 8) score++;
  if (minLength) score++;
  if (password.length >= 16 || (minLength && classes >= 3)) score++;
  if (password.length >= 20 && classes >= 2) score++;
  if (!notCommon || !notUsername) score = Math.min(score, 1);
  return { minLength, notCommon, notUsername, score: score as PasswordCheckResponse['score'] };
}

export function passwordAcceptable(username: string, password: string) {
  const c = checkPassword(username, password);
  return c.minLength && c.notCommon && c.notUsername;
}

export async function hashPassword(password: string) {
  return hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

export function ensureSetupToken(): string {
  const c = getConfig();
  if (c.setupComplete) return '';
  if (c.setupToken) return c.setupToken;
  const token = crypto.randomBytes(18).toString('base64url');
  updateConfig({ setupToken: token });
  return token;
}

export function setupTokenMatches(token: string | undefined | null) {
  const c = getConfig();
  if (c.setupComplete || !c.setupToken || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(c.setupToken);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function createSession(label: string): { cookie: string; session: AuthSession } {
  const token = crypto.randomBytes(32).toString('base64url');
  const session: AuthSession = {
    id: crypto.randomBytes(8).toString('hex'),
    tokenHash: sha256(token),
    label,
    createdAt: Date.now(),
    lastSeen: Date.now(),
  };
  updateConfig((c) => {
    c.sessions = c.sessions.filter((s) => Date.now() - s.lastSeen < SESSION_MAX_AGE_MS);
    c.sessions.push(session);
  });
  return { cookie: token, session };
}

let lastSeenWrite = 0;
export function sessionFromCookie(cookie: string | undefined): AuthSession | undefined {
  if (!cookie) return undefined;
  const h = sha256(cookie);
  const s = getConfig().sessions.find((x) => x.tokenHash === h);
  if (!s) return undefined;
  if (Date.now() - s.lastSeen > SESSION_MAX_AGE_MS) return undefined;
  s.lastSeen = Date.now();
  if (Date.now() - lastSeenWrite > 60_000) {
    lastSeenWrite = Date.now();
    updateConfig(() => {});
  }
  return s;
}

export function revokeSession(id: string) {
  updateConfig((c) => {
    c.sessions = c.sessions.filter((s) => s.id !== id);
  });
}

export function cookieHeader(name: string, value: string, maxAgeSec: number, secure: boolean) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export type LoginResult = 'ok' | 'need_totp' | 'invalid' | 'locked';

export async function attemptLogin(username: string, password: string, code?: string): Promise<LoginResult> {
  const c = getConfig();
  if (c.failedLogins.lockedUntil > Date.now()) return 'locked';
  const user = c.user;
  const fail = (): LoginResult => {
    updateConfig((cfg) => {
      cfg.failedLogins.count += 1;
      if (cfg.failedLogins.count >= MAX_FAILED) {
        cfg.failedLogins = { count: 0, lockedUntil: Date.now() + LOCK_MS };
      }
    });
    return 'invalid';
  };
  if (!user || user.username !== username) {
    await hashPassword(password); // constant-ish timing
    return fail();
  }
  const ok = await verify(user.passwordHash, password).catch(() => false);
  if (!ok) return fail();
  if (user.totpSecret) {
    if (!code) return 'need_totp';
    const clean = code.replace(/\s+/g, '');
    const totpOk = checkTotp(clean, user.totpSecret);
    const recoveryIdx = user.recoveryCodes?.indexOf(sha256(clean.toLowerCase())) ?? -1;
    if (!totpOk && recoveryIdx < 0) return fail();
    if (recoveryIdx >= 0) {
      updateConfig((cfg) => {
        cfg.user!.recoveryCodes!.splice(recoveryIdx, 1);
      });
    }
  }
  updateConfig((cfg) => {
    cfg.failedLogins = { count: 0, lockedUntil: 0 };
  });
  return 'ok';
}

export async function startTotp() {
  const c = getConfig();
  if (!c.user) throw new Error('No account yet');
  const secret = generateSecret();
  const otpauthUrl = keyUri(c.user.username, 'CloudCC', secret);
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 220 });
  updateConfig((cfg) => {
    cfg.user!.totpPending = secret;
  });
  return { secret, otpauthUrl, qrDataUrl };
}

export function verifyTotp(code: string): string[] | null {
  const c = getConfig();
  const pending = c.user?.totpPending;
  if (!pending || !checkTotp(code.replace(/\s+/g, ''), pending)) return null;
  const codes = Array.from({ length: 10 }, () => crypto.randomBytes(5).toString('hex'));
  updateConfig((cfg) => {
    cfg.user!.totpSecret = pending;
    cfg.user!.totpPending = undefined;
    cfg.user!.recoveryCodes = codes.map((x) => sha256(x));
  });
  return codes;
}

export function deviceLabel(ua: string | undefined) {
  if (!ua) return 'Unknown device';
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Device';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${os} · ${br}`;
}
