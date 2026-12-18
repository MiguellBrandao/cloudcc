import { setHomeDir } from './format';
import type { ApiErrorBody, ErrorCode, MessageParams, StatusResponse } from '@shared/api';
import i18n from '../i18n';
import { serverError } from '../i18n/server';
import { isNetworkError, reportLinkLost } from './connection';

/** A failed request. `message` is already in the user's language when the server sent a code it knows. */
export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: ErrorCode, public params?: MessageParams) { super(message); }
}

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

/** Asks the person to confirm who they are (password, code or passkey); true when they did. See ReauthRequest. */
let onReauth: (() => Promise<boolean>) | null = null;
export function setReauthHandler(fn: (() => Promise<boolean>) | null) { onReauth = fn; }

async function request<T>(method: string, url: string, body?: unknown, retried = false): Promise<T> {
  const reqBody = body;
  const init: RequestInit = { method, credentials: 'include', headers: {} };
  if (body instanceof FormData) init.body = body;
  else if (body !== undefined) {
    (init.headers as Record<string, string>)['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (e) {
    // The server is out of reach (restarting, or the network changed): say so in words, and start reconnecting.
    if (!isNetworkError(e)) throw e;
    reportLinkLost();
    throw new ApiError(0, i18n.t('errors:network'));
  }
  if (!res.ok) {
    let msg = res.statusText || i18n.t('errors:requestFailed', { status: res.status });
    let body: ApiErrorBody | undefined;
    try {
      const j = await res.json();
      if (j && typeof j.error === 'string') { body = j; msg = j.error; }
    } catch { /* not json */ }
    // A sensitive action and the last sign-in is not recent: confirm who you are, then the same request goes again.
    if (res.status === 403 && body?.code === 'reauthRequired' && onReauth && !retried) {
      if (await onReauth()) return request<T>(method, url, reqBody, true);
    }
    if (res.status === 401 && onUnauthorized && !url.startsWith('/api/auth/login') && !url.startsWith('/api/setup')) onUnauthorized();
    throw new ApiError(res.status, body ? serverError(body) : msg, body?.code, body?.params);
  }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return (await res.json()) as T;
  return (await res.text()) as unknown as T;
}

export const api = {
  get: <T>(url: string) => request<T>('GET', url),
  post: <T>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  put: <T>(url: string, body?: unknown) => request<T>('PUT', url, body ?? {}),
  del: <T>(url: string) => request<T>('DELETE', url),
  upload: <T>(url: string, form: FormData) => request<T>('POST', url, form),
  status: () => request<StatusResponse>('GET', '/api/status').then((s) => {
    setHomeDir(s.homeDir);
    return s;
  }),
};

export function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : '';
}

export function errMsg(e: unknown): string {
  if (isNetworkError(e)) return i18n.t('errors:network');
  return e instanceof Error ? e.message : String(e);
}
