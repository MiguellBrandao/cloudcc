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

export const MIN_PASSWORD_LENGTH = 6;

// A short local list of the passwords that top every leaked-password ranking (and their usual
// "add a number and a symbol" variants). It is not a full breach database: CloudCC never sends
// the password anywhere to check it.
const COMMON = new Set(
  `password passw0rd p@ssw0rd p@ssword password1 password1! password123 password123! pass123! qwerty qwerty1!
   qwerty123 qwerty123! abc123 abc123! abc@123 admin admin1! admin123 admin@123 admin123! welcome welcome1!
   welcome123 welcome@123 letmein letmein1! iloveyou iloveyou1! monkey dragon football baseball sunshine
   princess superman starwars whatever trustno1 changeme changeme1! test123! test@123 user123! root123!
   123456 1234567 12345678 123456789 1234567890 111111 000000 123123 654321 a1b2c3 a1b2c3! 1q2w3e 1q2w3e!
   1q2w3e4r 1q2w3e4r! zaq12wsx zaq1@wsx qazwsx qazwsx1! asdfgh asdf123! senha senha123 senha@123 senha123!`
    .split(/\s+/)
    .filter(Boolean),
);

export function checkPassword(username: string, password: string): PasswordCheckResponse {
  const lower = password.toLowerCase();
  const minLength = password.length >= MIN_PASSWORD_LENGTH;
  const hasLetter = /\p{L}/u.test(password);
  const hasNumber = /\p{N}/u.test(password);
  const hasSymbol = /[^\p{L}\p{N}]/u.test(password);
  const notCommon = !COMMON.has(lower) && !/^(.)\1+$/.test(password);
  const notUsername = !username || !lower.includes(username.toLowerCase());
  let classes = 0;
  if (/[a-z]/.test(password)) classes++;
  if (/[A-Z]/.test(password)) classes++;
  if (hasNumber) classes++;
  if (hasSymbol) classes++;
  // Strength meter only (the rules above decide what is accepted): mostly length, then variety.
  let score = 0;
  if (minLength) score++;
  if (password.length >= 8 && classes >= 3) score++;
  if (password.length >= 10 && classes >= 3) score++;
  if (password.length >= 14 && classes >= 3) score++;
  if (!notCommon || !notUsername) score = Math.min(score, 1);
  return { minLength, hasLetter, hasNumber, hasSymbol, notCommon, notUsername, score: score as PasswordCheckResponse['score'] };
}

export function passwordAcceptable(username: string, password: string) {
  const c = checkPassword(username, password);
  return c.minLength && c.hasLetter && c.hasNumber && c.hasSymbol && c.notCommon && c.notUsername;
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

export function loginLocked() {
  return getConfig().failedLogins.lockedUntil > Date.now();
}

export function recordFailedLogin() {
  updateConfig((cfg) => {
    cfg.failedLogins.count += 1;
    if (cfg.failedLogins.count >= MAX_FAILED) cfg.failedLogins = { count: 0, lockedUntil: Date.now() + LOCK_MS };
  });
}

export function clearFailedLogins() {
  updateConfig((cfg) => { cfg.failedLogins = { count: 0, lockedUntil: 0 }; });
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
