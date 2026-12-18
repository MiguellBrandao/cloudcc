// Notifications: events from chats and terminals go to every open page over /ws/events, and as Web Push to the
// devices that subscribed. Push is sent from this machine with the VAPID keys kept in CLOUDCC_HOME.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Context, Hono } from 'hono';
import type WebSocket from 'ws';
import { generateVAPIDKeys, sendNotification } from 'web-push';
import type {
  AppNotification, EventsClientMessage, EventsServerMessage, NotifyKind, NotifyPrefs, NotifySettingsResponse, NotifyStrings,
  PushDevice, PushSubscribeRequest,
} from '../shared/api.js';
import { DATA_DIR, getConfig } from './store.js';
import { deviceLabel } from './auth.js';

const FILE = path.join(DATA_DIR, 'notifications.json');

export const DEFAULT_PREFS: NotifyPrefs = {
  approval: true, question: true, finished: true, error: true, agent: false, terminal: false, usage: false, signin: true,
};

interface PushSub {
  id: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  label: string;
  userAgent: string;
  /** the sign-in it was made with: when that device is signed out, it gets nothing more */
  authSessionId: string;
  strings: NotifyStrings;
  lang: string;
  createdAt: number;
  lastUsed?: number;
}

interface Data {
  vapid?: { publicKey: string; privateKey: string };
  subs: PushSub[];
  prefs: Partial<NotifyPrefs>;
}

let data: Data | null = null;
function load(): Data {
  if (!data) {
    try { data = { subs: [], prefs: {}, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch { data = { subs: [], prefs: {} }; }
  }
  return data!;
}
function save() {
  const d = load();
  fs.mkdirSync(path.dirname(FILE), { recursive: true, mode: 0o700 });
  const tmp = `${FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(d, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, FILE);
}

/** VAPID keys, made on first use and kept. */
function vapid() {
  const d = load();
  if (!d.vapid) { d.vapid = generateVAPIDKeys(); save(); }
  return d.vapid;
}

export function prefs(): NotifyPrefs { return { ...DEFAULT_PREFS, ...load().prefs }; }

// ---------- open pages ----------

interface Presence { authSessionId: string; visible: boolean; focused: boolean; profileId?: string; sessionId?: string; endpoint?: string; at: number }
const pages = new Map<WebSocket, Presence>();
const STALE_MS = 45_000;

/** One /ws/events connection: it receives notifications and reports what the page shows. */
export function handleEventsSocket(ws: WebSocket, authSessionId: string) {
  pages.set(ws, { authSessionId, visible: true, focused: false, at: Date.now() });
  ws.on('message', (raw) => {
    let m: EventsClientMessage;
    try { m = JSON.parse(String(raw)); } catch { return; }
    if (m?.type !== 'viewing') return;
    pages.set(ws, {
      authSessionId,
      visible: !!m.visible,
      focused: !!m.focused,
      profileId: typeof m.profileId === 'string' ? m.profileId : undefined,
      sessionId: typeof m.sessionId === 'string' ? m.sessionId : undefined,
      endpoint: typeof m.endpoint === 'string' ? m.endpoint : undefined,
      at: Date.now(),
    });
  });
  ws.on('close', () => pages.delete(ws));
}

const fresh = (p: Presence) => Date.now() - p.at < STALE_MS;

/** Someone is looking at this chat right now, on any device: it is not news to them. */
function watched(n: AppNotification) {
  if (!n.sessionId) return false;
  for (const p of pages.values()) if (fresh(p) && p.visible && p.focused && p.profileId === n.profileId && p.sessionId === n.sessionId) return true;
  return false;
}

/** A page of this device is open and visible: it shows the event itself, so no push. */
function deviceShowing(endpoint: string) {
  for (const p of pages.values()) if (fresh(p) && p.visible && p.endpoint === endpoint) return true;
  return false;
}

// ---------- push text ----------

function fill(tpl: string | undefined, params: Record<string, string | number | undefined>) {
  return (tpl ?? '').replace(/\{\{(\w+)\}\}/g, (_, k) => String(params[k] ?? ''));
}

/** Title and body of a push, in the device's language, from the templates it sent. English when one is missing. */
export function pushText(n: AppNotification, s: NotifyStrings) {
  const en: NotifyStrings = {
    'title.approval': 'Claude needs your approval', 'title.question': 'Claude has a question', 'title.finished': 'Claude finished',
    'title.error': 'Claude stopped with an error', 'title.agent': 'A sub-agent finished', 'title.terminal': 'A command finished',
    'title.usage': 'Usage near the limit', 'title.signin': 'New sign-in to CloudCC', 'title.test': 'CloudCC notifications work', 'body.test': 'You will get notifications like this one on this device.',
    'usage': '{{percent}}% of your limit used', 'untitled': 'Chat',
  };
  const t = (k: string) => s[k] ?? en[k] ?? '';
  const title = t(`title.${n.kind}`);
  if (n.kind === 'test') return { title, body: t('body.test') };
  if (n.kind === 'signin') return { title, body: n.detail ?? '' };
  const where = [n.project, n.chat || t('untitled')].filter(Boolean).join(' · ');
  let detail = n.detail ?? '';
  if (n.kind === 'error' && n.code && s[`error.${n.code}`]) detail = fill(s[`error.${n.code}`], n.params ?? {});
  if (n.kind === 'usage') detail = fill(t('usage'), n.params ?? {});
  return { title, body: detail ? `${where}\n${detail}` : where };
}

// ---------- sending ----------

const recent = new Map<string, number>();

/** Raises a notification: to open pages at once, and as a push to devices that do not show it. */
export async function notify(input: Omit<AppNotification, 'id' | 'ts'>, opts: { onlyAuthSession?: string } = {}): Promise<number> {
  try {
    return await raise(input, opts);
  } catch (e) {
    if (process.env.CLOUDCC_DEBUG) console.error('[notify]', e);
    return 0;
  }
}

async function raise(input: Omit<AppNotification, 'id' | 'ts'>, opts: { onlyAuthSession?: string }): Promise<number> {
  const kind = input.kind;
  if (kind !== 'test' && !prefs()[kind]) return 0;
  // The same event twice in a row (an error notice and the error result of the same turn) is one notification.
  const key = `${kind}:${input.profileId ?? ''}:${input.sessionId ?? input.terminalId ?? ''}`;
  const now = Date.now();
  if (kind !== 'test' && now - (recent.get(key) ?? 0) < 5000) return 0;
  recent.set(key, now);
  if (recent.size > 500) for (const [k, at] of recent) if (now - at > 60_000) recent.delete(k);

  const n: AppNotification = { ...input, detail: input.detail?.slice(0, 200), id: crypto.randomBytes(6).toString('hex'), ts: now };
  const raw = JSON.stringify({ type: 'notify', notification: n } satisfies EventsServerMessage);
  for (const [ws, p] of pages) if (ws.readyState === 1 && (!opts.onlyAuthSession || p.authSessionId === opts.onlyAuthSession)) ws.send(raw);
  if (kind !== 'test' && watched(n)) return 0;
  return sendPush(n, (s) => kind === 'test' || !deviceShowing(s.endpoint));
}

async function sendPush(n: AppNotification, want: (s: PushSub) => boolean): Promise<number> {
  const d = load();
  if (!d.subs.length) return 0;
  const keys = vapid();
  const signedIn = new Set(getConfig().sessions.map((s) => s.id));
  let sent = 0;
  let changed = false;
  await Promise.all(d.subs.map(async (s) => {
    if (!signedIn.has(s.authSessionId)) { d.subs = d.subs.filter((x) => x !== s); changed = true; return; }
    if (!want(s)) return;
    const { title, body } = pushText(n, s.strings);
    const payload = JSON.stringify({ title, body, url: n.url, tag: n.sessionId ? `${n.profileId}:${n.sessionId}` : n.terminalId ?? n.id, kind: n.kind });
    try {
      await sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload, {
        vapidDetails: { subject: 'https://cloudcc.dev', publicKey: keys.publicKey, privateKey: keys.privateKey },
        TTL: 60 * 60 * 6,
        urgency: n.kind === 'approval' || n.kind === 'question' ? 'high' : 'normal',
        timeout: 15_000,
      });
      s.lastUsed = Date.now();
      changed = true;
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      // 404/410: the browser dropped this subscription for good.
      if (status === 404 || status === 410) { d.subs = d.subs.filter((x) => x !== s); changed = true; }
      else if (process.env.CLOUDCC_DEBUG) console.error('[push]', status, (e as Error).message);
    }
  }));
  if (changed) save();
  return sent;
}

// ---------- routes ----------

function devices(endpoint?: string): PushDevice[] {
  const signedIn = new Set(getConfig().sessions.map((s) => s.id));
  return load().subs.filter((s) => signedIn.has(s.authSessionId))
    .map((s) => ({ id: s.id, label: s.label, userAgent: s.userAgent, createdAt: s.createdAt, lastUsed: s.lastUsed, current: !!endpoint && s.endpoint === endpoint }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

function settings(endpoint?: string): NotifySettingsResponse {
  return { prefs: prefs(), publicKey: vapid().publicKey, devices: devices(endpoint) };
}

const isPushUrl = (u: string) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

/** /api/notify routes. Mount after the sign-in check: they read the session id it sets. */
export function notifyRoutes(app: Hono) {
  const sessionId = (c: Context) => c.get('sessionId' as never) as unknown as string;

  app.get('/api/notify', (c) => c.json(settings(c.req.query('endpoint'))));

  app.put('/api/notify/prefs', async (c) => {
    const body = await c.req.json<{ prefs?: Partial<NotifyPrefs> }>();
    const d = load();
    for (const k of Object.keys(DEFAULT_PREFS) as NotifyKind[]) if (typeof body.prefs?.[k] === 'boolean') d.prefs[k] = body.prefs[k];
    save();
    return c.json(settings(c.req.query('endpoint')));
  });

  app.post('/api/notify/subscribe', async (c) => {
    const body = await c.req.json<PushSubscribeRequest>();
    const sub = body.subscription;
    if (!sub || !isPushUrl(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return c.json({ error: 'Bad subscription', code: 'badRequest' }, 400);
    const strings: NotifyStrings = {};
    for (const [k, v] of Object.entries(body.strings ?? {}).slice(0, 60)) if (typeof v === 'string' && /^[\w.]{1,40}$/.test(k)) strings[k] = v.slice(0, 200);
    const d = load();
    const ua = c.req.header('user-agent') ?? '';
    const existing = d.subs.find((s) => s.endpoint === sub.endpoint);
    const rec: PushSub = {
      id: existing?.id ?? crypto.randomBytes(6).toString('hex'),
      endpoint: sub.endpoint,
      keys: { p256dh: str(sub.keys.p256dh, 200), auth: str(sub.keys.auth, 100) },
      label: deviceLabel(ua),
      userAgent: ua.slice(0, 300),
      authSessionId: sessionId(c),
      strings,
      lang: str(body.lang, 20),
      createdAt: existing?.createdAt ?? Date.now(),
      lastUsed: existing?.lastUsed,
    };
    d.subs = [...d.subs.filter((s) => s.endpoint !== sub.endpoint), rec];
    save();
    return c.json(settings(sub.endpoint));
  });

  app.post('/api/notify/unsubscribe', async (c) => {
    const { endpoint } = await c.req.json<{ endpoint?: string }>();
    const d = load();
    d.subs = d.subs.filter((s) => s.endpoint !== endpoint);
    save();
    return c.json(settings());
  });

  app.delete('/api/notify/devices/:id', (c) => {
    const d = load();
    d.subs = d.subs.filter((s) => s.id !== c.req.param('id'));
    save();
    return c.json(settings(c.req.query('endpoint')));
  });

  app.post('/api/notify/test', async (c) => {
    // The test goes to this browser's open pages and to every device with push on.
    const sent = await notify({ kind: 'test', url: '/settings/notifications' }, { onlyAuthSession: sessionId(c) });
    return c.json({ sent });
  });
}
