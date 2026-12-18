import { browserSupportsWebAuthn, startAuthentication, startRegistration, WebAuthnAbortService, WebAuthnError } from '@simplewebauthn/browser';
import type { PasskeyInfo } from '@shared/api';
import { api } from './api';
import { isDesktopApp } from './desktop';
import i18n from '../i18n';

/**
 * The desktop app (Electron) cannot use the system's passkeys: it has no WebAuthn prompt, so a ceremony there never
 * ends. It signs in through the system browser instead (desktopSignIn), and passkeys are added in a browser.
 */
export const desktopPasskeys = () => isDesktopApp() && typeof window.cloudccDesktop?.passkeySignIn === 'function';

/** Browsers allow passkeys only on https:// pages and on localhost. */
export function passkeySupport(): { ok: true } | { ok: false; reason: string } {
  if (!window.isSecureContext) {
    return { ok: false, reason: i18n.t('auth:passkeyBrowser.insecure') };
  }
  // An older desktop app without the browser hand-off: the ceremony would hang, so do not offer it.
  if (isDesktopApp() && !desktopPasskeys()) return { ok: false, reason: i18n.t('auth:passkeyBrowser.unsupported') };
  if (!browserSupportsWebAuthn()) return { ok: false, reason: i18n.t('auth:passkeyBrowser.unsupported') };
  return { ok: true };
}

/** The user closed the prompt or chose Cancel: nothing to show. */
export class PasskeyCancelled extends Error {}

function friendly(e: unknown): Error {
  if (e instanceof PasskeyCancelled) return e;
  const name = e instanceof WebAuthnError ? (e.cause as Error | undefined)?.name : (e as Error)?.name;
  if (name === 'NotAllowedError' || name === 'AbortError') return new Error(i18n.t('auth:passkeyBrowser.cancelled'));
  if (e instanceof WebAuthnError && e.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED') return new Error(i18n.t('auth:passkeyBrowser.alreadyRegistered'));
  return e instanceof Error ? e : new Error(String(e));
}

/**
 * A ceremony that cannot hang: browsers enforce the options' timeout themselves, but some (embedded ones, a
 * prompt that never shows) do not. After `ms` the ceremony is aborted and a clear error comes back.
 */
async function withTimeout<T>(ms: number, run: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      WebAuthnAbortService.cancelCeremony();
      reject(new Error(i18n.t('auth:passkeyBrowser.timeout')));
    }, ms);
  });
  try { return await Promise.race([run(), timeout]); } finally { clearTimeout(timer); }
}

/** The options' own timeout (60 s by default) plus a margin for the browser's prompt. */
const ceremonyMs = (o: { timeout?: number }) => (o.timeout ?? 60_000) + 15_000;

export async function registerPasskey(): Promise<PasskeyInfo> {
  const optionsJSON = await api.post<Parameters<typeof startRegistration>[0]['optionsJSON']>('/api/auth/passkey/register/options');
  let response;
  try { response = await withTimeout(ceremonyMs(optionsJSON), () => startRegistration({ optionsJSON })); } catch (e) { throw friendly(e); }
  return api.post<PasskeyInfo>('/api/auth/passkey/register/verify', { response });
}

type LoginOptions = { options: Parameters<typeof startAuthentication>[0]['optionsJSON']; challengeId: string };

/** The passkey ceremony in this browser. Returns what the server's verify calls take. */
export async function passkeyAssertion(optionsUrl = '/api/auth/passkey/login/options') {
  const { options, challengeId } = await api.post<LoginOptions>(optionsUrl);
  let response;
  try { response = await withTimeout(ceremonyMs(options), () => startAuthentication({ optionsJSON: options })); } catch (e) { throw friendly(e); }
  return { challengeId, response };
}

export async function signInWithPasskey(): Promise<void> {
  if (isDesktopApp()) return desktopSignIn();
  await api.post('/api/auth/passkey/login/verify', await passkeyAssertion());
}

/** In the desktop app: the system browser signs in, the app gets a one-time code and exchanges it for a session. */
async function desktopSignIn(): Promise<void> {
  const bridge = window.cloudccDesktop;
  if (!bridge?.passkeySignIn) throw new Error(i18n.t('auth:passkeyBrowser.unsupported'));
  const r = await bridge.passkeySignIn();
  if (!r.ok) {
    if (r.error === 'cancelled') throw new PasskeyCancelled();
    throw new Error(i18n.t(r.error === 'timeout' ? 'auth:passkeyDesktop.timeout' : 'auth:passkeyDesktop.browserFailed'));
  }
  await api.post('/api/auth/passkey/desktop/exchange', { code: r.code, verifier: r.verifier });
}

/** Confirms who you are with a passkey (for a sensitive action), in this browser. */
export async function reauthWithPasskey(): Promise<void> {
  await api.post('/api/auth/reauth/passkey/verify', await passkeyAssertion('/api/auth/reauth/passkey/options'));
}

export const cancelDesktopSignIn = () => window.cloudccDesktop?.cancelPasskeySignIn?.();
