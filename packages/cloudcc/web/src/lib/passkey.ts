import { browserSupportsWebAuthn, startAuthentication, startRegistration, WebAuthnError } from '@simplewebauthn/browser';
import type { PasskeyInfo } from '@shared/api';
import { api } from './api';

/** Browsers allow passkeys only on https:// pages and on localhost. */
export function passkeySupport(): { ok: true } | { ok: false; reason: string } {
  if (!window.isSecureContext) {
    return { ok: false, reason: 'Passkeys need a secure address. Open CloudCC on this computer (localhost) or through your https:// domain.' };
  }
  if (!browserSupportsWebAuthn()) return { ok: false, reason: 'This browser does not support passkeys.' };
  return { ok: true };
}

function friendly(e: unknown): Error {
  const name = e instanceof WebAuthnError ? (e.cause as Error | undefined)?.name : (e as Error)?.name;
  if (name === 'NotAllowedError' || name === 'AbortError') return new Error('The passkey request was cancelled or timed out.');
  if (e instanceof WebAuthnError && e.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED') return new Error('This device already has a passkey for CloudCC at this address.');
  return e instanceof Error ? e : new Error(String(e));
}

export async function registerPasskey(): Promise<PasskeyInfo> {
  const optionsJSON = await api.post<Parameters<typeof startRegistration>[0]['optionsJSON']>('/api/auth/passkey/register/options');
  let response;
  try { response = await startRegistration({ optionsJSON }); } catch (e) { throw friendly(e); }
  return api.post<PasskeyInfo>('/api/auth/passkey/register/verify', { response });
}

export async function signInWithPasskey(): Promise<void> {
  const { options, challengeId } = await api.post<{ options: Parameters<typeof startAuthentication>[0]['optionsJSON']; challengeId: string }>('/api/auth/passkey/login/options');
  let response;
  try { response = await startAuthentication({ optionsJSON: options }); } catch (e) { throw friendly(e); }
  await api.post('/api/auth/passkey/login/verify', { challengeId, response });
}
