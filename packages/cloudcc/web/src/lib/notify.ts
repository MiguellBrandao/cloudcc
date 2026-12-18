// Notifications in the browser: the /ws/events socket, the text of a notification in the user's language, the
// browser's Notification API, and Web Push on phones. Nothing here assumes a PWA, so the desktop app (Electron)
// can use the same code: there `new Notification()` shows a native one.
import type {
  AppNotification, EventsClientMessage, EventsServerMessage, NotifyKind, NotifySettingsResponse, NotifyStrings, PushSubscribeRequest,
} from '@shared/api';
import i18n from '../i18n';
import { api } from './api';
import { checkLink, onReconnect } from './connection';
import { isMobileDevice, secureContext, swRegistration } from './pwa';

export const NOTIFY_KINDS: NotifyKind[] = ['approval', 'question', 'finished', 'error', 'agent', 'terminal', 'usage', 'signin'];

// ---------- text ----------

/** Templates for push text, in the active language (the server fills them in when it sends a push). */
export function pushStrings(): NotifyStrings {
  const t = (k: string) => i18n.t(`notify:${k}` as never) as unknown as string;
  const s: NotifyStrings = {};
  for (const k of [...NOTIFY_KINDS, 'test']) s[`title.${k}`] = t(`title.${k}`);
  s['body.test'] = t('testBody');
  s.usage = t('usageBody');
  s.untitled = t('untitled');
  for (const code of ['limitReached', 'rateLimit', 'authFailed', 'billing', 'overloaded', 'apiError']) s[`error.${code}`] = t(`error.${code}`);
  return s;
}

/** Title and body of a notification, in the active language. */
export function notificationText(n: AppNotification): { title: string; body: string } {
  const t = (k: string, o?: Record<string, unknown>) => i18n.t(`notify:${k}` as never, o as never) as unknown as string;
  const title = t(`title.${n.kind}`);
  if (n.kind === 'test') return { title, body: t('testBody') };
  if (n.kind === 'signin') return { title, body: n.detail ?? '' };
  const where = [n.project, n.chat || t('untitled')].filter(Boolean).join(' · ');
  let detail = n.detail ?? '';
  if (n.kind === 'error' && n.code && i18n.exists(`notify:error.${n.code}`)) detail = t(`error.${n.code}`, n.params);
  if (n.kind === 'usage') detail = t('usageBody', n.params);
  return { title, body: detail ? `${where}\n${detail}` : where };
}

// ---------- permission and push ----------

export type NotifyPermission = NotificationPermission | 'unsupported';

export function notifyPermission(): NotifyPermission {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

/** Web Push: phones and tablets with the service worker (it needs HTTPS). */
export function pushCapable() {
  return isMobileDevice() && secureContext() && 'serviceWorker' in navigator && 'PushManager' in window;
}

let endpoint: string | undefined;
/** This device's push endpoint, once known. */
export const pushEndpoint = () => endpoint;

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushCapable()) return null;
  const reg = await swRegistration();
  const sub = reg ? await reg.pushManager.getSubscription().catch(() => null) : null;
  endpoint = sub?.endpoint;
  return sub;
}

function keyBytes(base64url: string) {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function sendSubscription(sub: PushSubscription) {
  const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const body: PushSubscribeRequest = { subscription: { endpoint: json.endpoint, keys: json.keys }, strings: pushStrings(), lang: i18n.language };
  endpoint = sub.endpoint;
  return api.post<NotifySettingsResponse>('/api/notify/subscribe', body);
}

/** Subscribes this device to Web Push and registers it with CloudCC. */
export async function subscribePush(publicKey: string): Promise<NotifySettingsResponse | null> {
  const reg = await swRegistration();
  if (!reg) return null;
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options.applicationServerKey) {
    // a subscription made with other keys (CloudCC data reset) does not work: make a new one
    const now = new Uint8Array(sub.options.applicationServerKey);
    const want = keyBytes(publicKey);
    if (now.length !== want.length || now.some((b, i) => b !== want[i])) { await sub.unsubscribe().catch(() => undefined); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
  return sendSubscription(sub);
}

export async function unsubscribePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await api.post('/api/notify/unsubscribe', { endpoint: sub.endpoint }).catch(() => undefined);
  await sub.unsubscribe().catch(() => undefined);
  endpoint = undefined;
}

/** Asks for permission, then turns on push where the device has it. */
export async function enableNotifications(publicKey: string): Promise<NotifyPermission> {
  if (typeof Notification === 'undefined') return 'unsupported';
  const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (p === 'granted' && pushCapable()) await subscribePush(publicKey).catch(() => null);
  return p;
}

/** At start and when the language changes: refresh this device's push text on the server. */
export async function syncPush() {
  if (notifyPermission() !== 'granted') { await currentSubscription(); return; }
  const sub = await currentSubscription();
  if (sub) await sendSubscription(sub).catch(() => undefined);
}

// ---------- the events socket ----------

type Listener = (n: AppNotification) => void;

class EventsSocket {
  private ws: WebSocket | null = null;
  private retry = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private beat: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<Listener>();
  private open = false;
  /** what the page shows: the chat open, if any */
  viewing: { profileId?: string; sessionId?: string } = {};

  start() {
    if (this.ws) return;
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/events`);
    this.ws = ws;
    ws.onopen = () => { this.retry = 0; this.open = true; this.report(); };
    ws.onmessage = (e) => {
      let m: EventsServerMessage;
      try { m = JSON.parse(String(e.data)); } catch { return; }
      if (m.type === 'notify') for (const l of this.listeners) l(m.notification);
    };
    ws.onclose = () => {
      this.ws = null;
      const wasOpen = this.open;
      this.open = false;
      if (!this.listeners.size) return;
      if (wasOpen) checkLink();
      if (this.timer) clearTimeout(this.timer);
      this.timer = setTimeout(() => this.start(), Math.min(15000, 1000 * 2 ** this.retry++));
    };
    ws.onerror = () => { try { ws.close(); } catch { /* ignore */ } };
    if (!this.beat) this.beat = setInterval(() => this.report(), 20_000);
  }

  /** The server answers again: reconnect now instead of waiting out the backoff. */
  reconnectNow() {
    if (this.ws || !this.listeners.size) return;
    this.retry = 0;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.start();
  }

  /** Tells the server what this page shows, so it can skip what the user already sees. */
  report() {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    const msg: EventsClientMessage = {
      type: 'viewing',
      visible: document.visibilityState === 'visible',
      focused: document.hasFocus(),
      profileId: this.viewing.profileId,
      sessionId: this.viewing.sessionId,
      endpoint,
    };
    this.ws.send(JSON.stringify(msg));
  }

  listen(fn: Listener) {
    this.listeners.add(fn);
    this.start();
    return () => { this.listeners.delete(fn); };
  }
}

export const eventsSocket = new EventsSocket();
onReconnect(() => eventsSocket.reconnectNow());

// ---------- unread badge: tab title and favicon ----------

let unread = 0;
let baseTitle = '';
let iconHref = '';

function drawBadge(on: boolean) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) return;
  if (!iconHref) iconHref = link.href;
  if (!on) { link.href = iconHref; link.type = 'image/svg+xml'; return; }
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    if (!g) return;
    g.drawImage(img, 0, 0, 64, 64);
    g.beginPath(); g.arc(50, 14, 13, 0, Math.PI * 2); g.fillStyle = '#0C0D0F'; g.fill();
    g.beginPath(); g.arc(50, 14, 10, 0, Math.PI * 2); g.fillStyle = '#E5534B'; g.fill();
    link.type = 'image/png';
    link.href = c.toDataURL('image/png');
  };
  img.src = iconHref;
}

export function bumpUnread() {
  if (!unread) baseTitle = document.title.replace(/^\(\d+\)\s*/, '');
  unread++;
  document.title = `(${unread}) ${baseTitle}`;
  if (unread === 1) drawBadge(true);
}

export function clearUnread() {
  if (!unread) return;
  unread = 0;
  document.title = baseTitle || document.title.replace(/^\(\d+\)\s*/, '');
  drawBadge(false);
}
