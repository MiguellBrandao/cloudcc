import crypto from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { generateSecret, totpStep, keyUri } from './totp.js';
import QRCode from 'qrcode';
import type { PasswordCheckResponse } from '../shared/api.js';
import { getConfig, updateConfig, sha256, type AuthSession } from './store.js';
import { logEvent } from './security-log.js';

export const COOKIE = 'cloudcc_session';
/** The session cookie on https: the __Host- prefix makes the browser refuse it from http or from another subdomain. */
export const COOKIE_SECURE = '__Host-cloudcc_session';
export const SETUP_COOKIE = 'cloudcc_setup';
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30; // 30 days without use
const SESSION_ABSOLUTE_MS = 1000 * 60 * 60 * 24 * 90; // 90 days at most, used or not
/** Sensitive actions (passkeys, two-factor, remote access) need a sign-in or re-confirmation this recent. */
export const REAUTH_WINDOW_MS = 10 * 60 * 1000;

export const MIN_PASSWORD_LENGTH = 10;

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
  const now = Date.now();
  const session: AuthSession = {
    id: crypto.randomBytes(8).toString('hex'),
    tokenHash: sha256(token),
    label,
    createdAt: now,
    lastSeen: now,
    authAt: now,
  };
  updateConfig((c) => {
    c.sessions = c.sessions.filter(alive);
    c.sessions.push(session);
  });
  return { cookie: token, session };
}

const alive = (s: AuthSession, now = Date.now()) => now - s.lastSeen < SESSION_MAX_AGE_MS && now - s.createdAt < SESSION_ABSOLUTE_MS;

let lastSeenWrite = 0;
export function sessionFromCookie(cookie: string | undefined): AuthSession | undefined {
  if (!cookie) return undefined;
  const h = sha256(cookie);
  const s = getConfig().sessions.find((x) => x.tokenHash === h);
  if (!s || !alive(s)) return undefined;
  s.lastSeen = Date.now();
  if (Date.now() - lastSeenWrite > 60_000) {
    lastSeenWrite = Date.now();
    updateConfig(() => {});
  }
  return s;
}

/** The session cookie of a request: the https one first, then the plain one (http, localhost). */
export function sessionCookie(cookieHeader: string | undefined) {
  const all = parseCookies(cookieHeader);
  return all[COOKIE_SECURE] ?? all[COOKIE];
}

/** Is this session still valid? (open sockets check it again, so a revoked device loses them too) */
export function sessionValid(id: string) {
  return getConfig().sessions.some((s) => s.id === id && alive(s));
}

export function revokeSession(id: string) {
  updateConfig((c) => {
    c.sessions = c.sessions.filter((s) => s.id !== id);
  });
}

/** Proved who they are recently enough for a sensitive action. */
export function recentlyAuthed(s: AuthSession) {
  return Date.now() - (s.authAt ?? s.createdAt) < REAUTH_WINDOW_MS;
}

export function markAuthed(id: string) {
  updateConfig((c) => {
    const s = c.sessions.find((x) => x.id === id);
    if (s) s.authAt = Date.now();
  });
}

export function cookieHeader(name: string, value: string, maxAgeSec: number, secure: boolean) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
}

/** Set-Cookie for a new session (or, with an empty value, to sign out). */
export function sessionCookieHeaders(value: string, secure: boolean): string[] {
  const max = value ? SESSION_MAX_AGE_MS / 1000 : 0;
  if (!secure) return [cookieHeader(COOKIE, value, max, false)];
  // on https use the __Host- cookie, and drop a plain one left from before
  return [cookieHeader(COOKIE_SECURE, value, max, true), cookieHeader(COOKIE, '', 0, true)];
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i <= 0) continue;
    const raw = part.slice(i + 1).trim();
    let v = raw;
    try { v = decodeURIComponent(raw); } catch { /* a malformed escape: keep it as sent */ }
    out[part.slice(0, i).trim()] = v;
  }
  return out;
}

// ---------- brute-force protection ----------
//
// Per client address: 5 free attempts, then a lock that doubles with every further failure (1 min, 2, 4… up to 1 h).
// For everyone together: more than 100 failures in an hour locks password sign-in for 15 minutes (someone is trying
// from many addresses). Passkeys cannot be guessed, so they keep working through both locks: the owner is never
// locked out by a stranger.
//
// An attempt is counted before the password is checked and handed back when it succeeds, so firing many requests at
// once cannot slip past the limit, and at most a few password checks (argon2, ~19 MB each) run at the same time.

interface Bucket { fails: number; lockedUntil: number; last: number }
const buckets = new Map<string, Bucket>();
const FREE_ATTEMPTS = 5;
const BASE_LOCK_MS = 60_000;
const MAX_LOCK_MS = 60 * 60_000;
const GLOBAL_WINDOW_MS = 60 * 60_000;
const GLOBAL_MAX_FAILS = 100;
const GLOBAL_LOCK_MS = 15 * 60_000;
const MAX_CHECKS_IN_FLIGHT = 4;
let globalFails: number[] = [];
let inFlight = 0;

function bucket(ip: string) {
  const now = Date.now();
  let b = buckets.get(ip);
  // forget an address that has been quiet for a day
  if (b && now - b.last > 24 * 60 * 60_000) b = undefined;
  if (!b) { b = { fails: 0, lockedUntil: 0, last: now }; buckets.set(ip, b); }
  if (buckets.size > 10_000) for (const [k, v] of buckets) if (now - v.last > 60 * 60_000 && v.lockedUntil < now) buckets.delete(k);
  return b;
}

/** Milliseconds this address (or everyone, for passwords) must still wait; 0 when it may try. */
export function lockedFor(ip: string, method: 'password' | 'passkey' = 'password') {
  const now = Date.now();
  const b = buckets.get(ip);
  const own = b && b.lockedUntil > now ? b.lockedUntil - now : 0;
  const global = method === 'password' ? Math.max(0, getConfig().failedLogins.lockedUntil - now) : 0;
  return Math.max(own, global);
}

function countFail(ip: string) {
  const b = bucket(ip);
  b.fails += 1;
  b.last = Date.now();
  if (b.fails >= FREE_ATTEMPTS) b.lockedUntil = Date.now() + Math.min(MAX_LOCK_MS, BASE_LOCK_MS * 2 ** (b.fails - FREE_ATTEMPTS));
  return b;
}

/**
 * Counts an attempt before it is checked. `undo` hands just this attempt back (the password was right but a code is
 * still needed: earlier failures stay counted); `clear` forgets the address's failures after a full sign-in.
 */
function reserve(ip: string) {
  const prev = buckets.get(ip);
  const before = prev ? { fails: prev.fails, lockedUntil: prev.lockedUntil } : { fails: 0, lockedUntil: 0 };
  const b = countFail(ip);
  const now = Date.now();
  globalFails = globalFails.filter((t) => now - t < GLOBAL_WINDOW_MS);
  globalFails.push(now);
  if (globalFails.length > GLOBAL_MAX_FAILS) {
    updateConfig((cfg) => { cfg.failedLogins = { count: 0, lockedUntil: now + GLOBAL_LOCK_MS }; });
    globalFails = [];
  }
  const giveBack = () => { const i = globalFails.indexOf(now); if (i >= 0) globalFails.splice(i, 1); };
  return {
    // put the address back exactly as it was before this attempt (its earlier failures and lock included)
    undo: () => {
      b.fails = before.fails;
      b.lockedUntil = before.lockedUntil;
      giveBack();
    },
    clear: () => { buckets.delete(ip); giveBack(); },
  };
}

/** A failed passkey sign-in (a wrong or unknown passkey): counts for that address only. */
export function recordFailedLogin(ip: string) {
  countFail(ip);
}

export function clearFailedLogins(ip: string) {
  buckets.delete(ip);
}

export type LoginResult = 'ok' | 'need_totp' | 'invalid' | 'locked' | 'busy';

/**
 * Checks a username, password and (with two-factor on) code from the client at `ip`.
 * `need_totp` means the password was right and a code is still needed; the attempt is not counted as a failure.
 */
export async function attemptLogin(username: string, password: string, code: string | undefined, ip: string): Promise<LoginResult> {
  if (lockedFor(ip) > 0) return 'locked';
  if (inFlight >= MAX_CHECKS_IN_FLIGHT) return 'busy';
  if (typeof username !== 'string' || typeof password !== 'string' || password.length > 1024) return 'invalid';
  const attempt = reserve(ip);
  inFlight++;
  let ok: boolean;
  const user = getConfig().user;
  try {
    const nameOk = !!user && user.username.length === username.length && crypto.timingSafeEqual(Buffer.from(user.username), Buffer.from(username));
    if (!user || !nameOk) {
      await hashPassword(password); // same time as a real check, so the answer does not tell whether the name exists
      ok = false;
    } else {
      ok = await verify(user.passwordHash, password).catch(() => false);
    }
  } finally {
    inFlight--;
  }
  if (!ok) {
    logEvent('loginFailed', { ip });
    if (lockedFor(ip) > 0) logEvent('locked', { ip });
    return 'invalid';
  }
  const u = getConfig().user!; // read again: another request may have used a code meanwhile
  if (u.totpSecret) {
    if (!code) { attempt.undo(); return 'need_totp'; }
    const clean = code.replace(/\s+/g, '');
    const step = totpStep(clean, u.totpSecret);
    const totpOk = step !== null && step > (u.totpLastStep ?? -1);
    const recoveryIdx = u.recoveryCodes?.indexOf(sha256(clean.toLowerCase())) ?? -1;
    if (!totpOk && recoveryIdx < 0) {
      logEvent('loginFailed', { ip, detail: 'code' });
      return 'invalid';
    }
    updateConfig((cfg) => {
      if (totpOk) cfg.user!.totpLastStep = step!;
      else cfg.user!.recoveryCodes!.splice(recoveryIdx, 1);
    });
  }
  attempt.clear();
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
  const step = pending ? totpStep(code.replace(/\s+/g, ''), pending) : null;
  if (!pending || step === null) return null;
  const codes = Array.from({ length: 10 }, () => crypto.randomBytes(5).toString('hex'));
  updateConfig((cfg) => {
    cfg.user!.totpSecret = pending;
    cfg.user!.totpPending = undefined;
    cfg.user!.totpLastStep = step;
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
