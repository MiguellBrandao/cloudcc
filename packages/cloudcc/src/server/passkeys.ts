import crypto from 'node:crypto';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import type { PasskeyInfo } from '../shared/api.js';
import { getConfig, updateConfig, type PasskeyRecord } from './store.js';
import { HttpError } from './files.js';

// Passkeys (WebAuthn). A passkey signs in on its own, without the password: it already proves two things,
// the device that holds the key and the fingerprint, face or PIN that unlocks it (user verification is required).
//
// A passkey belongs to one web address (the "relying party"). One made on http://localhost does not work on
// https://cloudcc.example.com, so each record keeps the address it was made on, and you can add one per address.
// Browsers only allow passkeys on https:// pages and on localhost.

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const challenges = new Map<string, { challenge: string; expires: number }>();

function putChallenge(key: string, challenge: string) {
  const now = Date.now();
  for (const [k, v] of challenges) if (v.expires < now) challenges.delete(k);
  challenges.set(key, { challenge, expires: now + CHALLENGE_TTL_MS });
}

function takeChallenge(key: string) {
  const c = challenges.get(key);
  challenges.delete(key);
  if (!c || c.expires < Date.now()) throw new HttpError(400, 'The passkey request expired. Try again.', 'passkeyExpired');
  return c.challenge;
}

/** The page's origin and the relying-party id (its host name), from the browser's Origin header. */
export function relyingParty(origin: string | undefined) {
  if (!origin) throw new HttpError(400, 'Passkeys need a browser request');
  let url: URL;
  try { url = new URL(origin); } catch { throw new HttpError(400, 'Invalid origin'); }
  const local = url.hostname === 'localhost' || url.hostname.endsWith('.localhost');
  if (url.protocol !== 'https:' && !local) {
    throw new HttpError(400, 'Passkeys only work on https:// addresses or on localhost. Open CloudCC through your domain or on this computer.', 'passkeyHttps');
  }
  return { origin: url.origin, rpID: url.hostname };
}

function info(p: PasskeyRecord): PasskeyInfo {
  return { id: p.id, name: p.name, rpID: p.rpID, createdAt: p.createdAt, lastUsed: p.lastUsed };
}

export function listPasskeys(): PasskeyInfo[] {
  return (getConfig().user?.passkeys ?? []).map(info);
}

/** Is there at least one passkey for this address? Lets the sign-in page show the passkey button only when it can work. */
export function hasPasskeyFor(rpID: string) {
  return (getConfig().user?.passkeys ?? []).some((p) => p.rpID === rpID);
}

export async function registrationOptions(sessionId: string, origin: string | undefined) {
  const { rpID } = relyingParty(origin);
  const user = getConfig().user;
  if (!user) throw new HttpError(400, 'No account yet', 'noAccount');
  let userHandle = user.passkeyUserId;
  if (!userHandle) {
    userHandle = crypto.randomBytes(16).toString('base64url');
    updateConfig((c) => { c.user!.passkeyUserId = userHandle; });
  }
  const options = await generateRegistrationOptions({
    rpName: 'CloudCC',
    rpID,
    userName: user.username,
    userDisplayName: `${user.username} · CloudCC`,
    userID: new Uint8Array(Buffer.from(userHandle, 'base64url')),
    attestationType: 'none',
    excludeCredentials: (user.passkeys ?? []).filter((p) => p.rpID === rpID).map((p) => ({ id: p.id, transports: p.transports })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
  });
  putChallenge('reg:' + sessionId, options.challenge);
  return options;
}

export async function verifyRegistration(sessionId: string, origin: string | undefined, response: RegistrationResponseJSON, fallbackName: string) {
  const rp = relyingParty(origin);
  const expectedChallenge = takeChallenge('reg:' + sessionId);
  const r = await verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: rp.origin,
    expectedRPID: rp.rpID,
    requireUserVerification: true,
  }).catch((e: Error) => { throw new HttpError(400, `The passkey could not be verified: ${e.message}`, 'passkeyVerifyFailed', { detail: e.message }); });
  if (!r.verified) throw new HttpError(400, 'The passkey could not be verified', 'passkeyVerifyFailed');
  const cred = r.registrationInfo.credential;
  const provider = r.registrationInfo.passkeyProviderMetadata?.friendlyNames;
  const name = (provider && (provider['en-US'] || Object.values(provider)[0])) || fallbackName;
  const rec: PasskeyRecord = {
    id: cred.id,
    publicKey: Buffer.from(cred.publicKey).toString('base64url'),
    counter: cred.counter,
    transports: cred.transports,
    rpID: rp.rpID,
    name,
    createdAt: Date.now(),
  };
  updateConfig((c) => {
    c.user!.passkeys = [...(c.user!.passkeys ?? []).filter((p) => p.id !== rec.id), rec];
  });
  return info(rec);
}

export function renamePasskey(id: string, name: string) {
  const clean = name.trim().slice(0, 60);
  if (!clean) throw new HttpError(400, 'Give the passkey a name', 'passkeyNameNeeded');
  updateConfig((c) => {
    const p = c.user?.passkeys?.find((x) => x.id === id);
    if (!p) throw new HttpError(404, 'Passkey not found', 'passkeyNotFound');
    p.name = clean;
  });
}

export function deletePasskey(id: string) {
  updateConfig((c) => {
    if (c.user?.passkeys) c.user.passkeys = c.user.passkeys.filter((p) => p.id !== id);
  });
}

export async function loginOptions(origin: string | undefined) {
  const { rpID } = relyingParty(origin);
  // No allowCredentials: the browser offers the passkeys it holds for this address (they are discoverable),
  // so the sign-in page does not reveal which credentials exist.
  const options = await generateAuthenticationOptions({ rpID, userVerification: 'required' });
  const challengeId = crypto.randomBytes(16).toString('base64url');
  putChallenge('auth:' + challengeId, options.challenge);
  return { options, challengeId };
}

/** Checks a passkey sign-in. Returns false for a wrong or unknown passkey (the caller counts it as a failed attempt). */
export async function verifyLogin(origin: string | undefined, challengeId: string, response: AuthenticationResponseJSON) {
  const rp = relyingParty(origin);
  const expectedChallenge = takeChallenge('auth:' + challengeId);
  const user = getConfig().user;
  const rec = user?.passkeys?.find((p) => p.id === response.id && p.rpID === rp.rpID);
  if (!user || !rec) return false;
  // The user handle the authenticator returns must be this account's.
  if (response.response.userHandle && user.passkeyUserId && response.response.userHandle !== user.passkeyUserId) return false;
  const r = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: rp.origin,
    expectedRPID: rp.rpID,
    credential: { id: rec.id, publicKey: new Uint8Array(Buffer.from(rec.publicKey, 'base64url')), counter: rec.counter, transports: rec.transports },
    requireUserVerification: true,
  }).catch(() => null);
  if (!r?.verified) return false;
  updateConfig((c) => {
    const p = c.user?.passkeys?.find((x) => x.id === rec.id);
    if (p) { p.counter = r.authenticationInfo.newCounter; p.lastUsed = Date.now(); }
  });
  return true;
}

// ---- signing in to the desktop app with a passkey from the system browser ----
//
// Electron cannot use the system's passkeys (Touch ID / iCloud Keychain, Windows Hello, phones): it has no WebAuthn
// UI, so navigator.credentials.get never settles. The desktop app hands the ceremony to the default browser instead,
// as native apps do with OAuth (RFC 8252, loopback redirect with PKCE):
//   1. The app keeps a random verifier and opens <origin>/desktop-passkey with sha256(verifier) (the code challenge),
//      a state value and the port of a one-shot listener on 127.0.0.1.
//   2. The browser signs in with a passkey there. The server returns a one-time code bound to the code challenge and
//      the page sends it to http://127.0.0.1:<port> on the same computer. The browser gets no session.
//   3. The app's page exchanges code + verifier for its own session cookie.
// A code is single-use, lives two minutes and is useless without the verifier, which never leaves the app; a link
// someone else crafted only sends the code to the loopback of the computer that opened it.

const DESKTOP_CODE_TTL_MS = 2 * 60 * 1000;
const desktopCodes = new Map<string, { challenge: string; expires: number }>();
const B64URL_SHA256 = /^[A-Za-z0-9_-]{43}$/;

export const validCodeChallenge = (c: unknown): c is string => typeof c === 'string' && B64URL_SHA256.test(c);

/** After a verified passkey sign-in in the browser: a one-time code for the desktop app that made `codeChallenge`. */
export function desktopCode(codeChallenge: string) {
  if (!validCodeChallenge(codeChallenge)) throw new HttpError(400, 'Invalid request from the CloudCC app', 'desktopPasskeyRequest');
  const now = Date.now();
  for (const [k, v] of desktopCodes) if (v.expires < now) desktopCodes.delete(k);
  const code = crypto.randomBytes(32).toString('base64url');
  desktopCodes.set(hashCode(code), { challenge: codeChallenge, expires: now + DESKTOP_CODE_TTL_MS });
  return code;
}

/** The app's half: true once, for a fresh code and the verifier whose hash made it. */
export function takeDesktopCode(code: unknown, verifier: unknown): boolean {
  if (typeof code !== 'string' || typeof verifier !== 'string' || code.length > 200 || verifier.length > 200) return false;
  const key = hashCode(code);
  const rec = desktopCodes.get(key);
  desktopCodes.delete(key);
  if (!rec || rec.expires < Date.now()) return false;
  const got = Buffer.from(crypto.createHash('sha256').update(verifier).digest('base64url'));
  const want = Buffer.from(rec.challenge);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

const hashCode = (code: string) => crypto.createHash('sha256').update(code).digest('base64url');
