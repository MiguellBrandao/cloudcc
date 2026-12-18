import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import WebSocket from 'ws';
import type { DictationErrorCode, DictationServerMessage, DictationStatusResponse } from '../shared/api.js';
import { profileById } from './indexer.js';
import { profileUsage } from './insight.js';

/*
 * "Claude" dictation: the speech to text that Claude Code's own voice mode (/voice) uses, reached with the claude.ai
 * login of the chat's profile. The browser streams microphone audio to /ws/dictation; this module relays it to
 * claude.ai and sends back only the recognised text. The login token is read from where Claude Code keeps it, only
 * when a dictation starts, is held in memory for that one connection and never logged or sent to the browser.
 * This is not a documented API: it may change or stop working, in which case the web app falls back to the
 * browser's own speech recognition.
 *
 * Protocol, as Claude Code 2.1.x uses it (read from the CLI binary and checked against the live service):
 *
 *   URL      wss://claude.ai/api/ws/speech_to_text/voice_stream  (VOICE_STREAM_BASE_URL replaces the origin)
 *   query    encoding=linear16  sample_rate=16000  channels=1  language=<code, e.g. en, pt>
 *            endpointing_ms=300  utterance_end_ms=1000  use_conversation_engine=true  keyterms=<word> (repeated)
 *   headers  Authorization: Bearer <claude.ai OAuth access token>, User-Agent: claude-cli/<version> (...), x-app: cli
 *   send     binary frames of 16 kHz mono signed 16-bit little-endian PCM (about 100 ms each);
 *            text {"type":"KeepAlive"} right after the socket opens and every few seconds while it is open;
 *            text {"type":"CloseStream"} to finish: the service sends what is left, then closes.
 *   receive  {"type":"TranscriptText","data":"..."}    the text so far; with use_conversation_engine it is the
 *                                                       whole text of the stream, updated as words come in
 *            {"type":"TranscriptInterim","data":"..."} words in progress, not yet final (other modes)
 *            {"type":"TranscriptEndpoint"}              the speaker paused; a TranscriptText after it may start a
 *                                                       new segment
 *            {"type":"TranscriptError", ...} / {"type":"error", ...}
 *            {"type":"TranscriptStreamEnd","outcome":"ok","complete":true}  after CloseStream, then close 1000
 *   errors   the upgrade is refused with HTTP 401/403 for a missing, expired or unsuitable login.
 *
 * The token: on macOS the login Keychain item "Claude Code-credentials" (account: the user name), with
 * "-<first 8 hex of sha256(CLAUDE_CONFIG_DIR)>" added for a profile that is not ~/.claude; elsewhere (and as a
 * fallback on macOS) <config dir>/.credentials.json. Both hold { claudeAiOauth: { accessToken, expiresAt, ... } }.
 * CloudCC never refreshes the token itself: when it is about to expire, a short Claude Code call for that profile
 * (the plan usage read) makes Claude Code renew and save it, and the token is read again.
 */

const PATH = '/api/ws/speech_to_text/voice_stream';
const KEYTERMS = ['Claude', 'Claude Code', 'CloudCC'];
const MAX_FRAME = 64 * 1024;           // one browser frame (about 2 s of audio)
const MAX_PENDING = 640 * 1024;        // audio held while claude.ai connects (about 20 s)
const MAX_MS = 10 * 60_000;            // one dictation
const IDLE_MS = 30_000;                // no audio from the browser
const KEEPALIVE_MS = 5_000;
const FINISH_MS = 8_000;               // after stop, wait this long for the last words
const REFRESH_BEFORE_MS = 3 * 60_000;

interface Login { accessToken: string; expiresAt?: number }

function claudeCodeVersion() {
  try {
    const req = createRequire(import.meta.url);
    return (req('@anthropic-ai/claude-agent-sdk/package.json') as { claudeCodeVersion?: string }).claudeCodeVersion ?? '2.1.0';
  } catch {
    return '2.1.0';
  }
}
let version: string | undefined;

function isDefaultDir(dir: string) {
  return path.resolve(dir) === path.join(os.homedir(), '.claude');
}

function keychainServices(dir: string) {
  if (isDefaultDir(dir)) return ['Claude Code-credentials'];
  const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 8);
  return [...new Set([hash(dir), hash(path.resolve(dir))])].map((h) => `Claude Code-credentials-${h}`);
}

function security(args: string[]): Promise<string | undefined> {
  return new Promise((resolve) => {
    execFile('security', args, { timeout: 8_000, maxBuffer: 1024 * 1024 }, (err, stdout) => resolve(err ? undefined : String(stdout).trim()));
  });
}

function parseLogin(raw: string | undefined): Login | undefined {
  if (!raw) return undefined;
  let text = raw;
  if (!text.startsWith('{') && /^[0-9a-f]+$/i.test(text)) text = Buffer.from(text, 'hex').toString('utf8');
  try {
    const o = (JSON.parse(text) as { claudeAiOauth?: { accessToken?: unknown; expiresAt?: unknown } }).claudeAiOauth;
    if (!o || typeof o.accessToken !== 'string' || !o.accessToken) return undefined;
    return { accessToken: o.accessToken, expiresAt: typeof o.expiresAt === 'number' ? o.expiresAt : undefined };
  } catch {
    return undefined;
  }
}

/** The claude.ai login Claude Code keeps for this profile folder, or undefined (API key, cloud provider, signed out). */
async function readLogin(dir: string): Promise<Login | undefined> {
  if (process.platform === 'darwin') {
    for (const svc of keychainServices(dir)) {
      const login = parseLogin(await security(['find-generic-password', '-a', os.userInfo().username, '-s', svc, '-w']))
        ?? parseLogin(await security(['find-generic-password', '-s', svc, '-w']));
      if (login) return login;
    }
  }
  try {
    return parseLogin(fs.readFileSync(path.join(dir, '.credentials.json'), 'utf8'));
  } catch {
    return undefined;
  }
}

/** A login that is good for a few more minutes: asks Claude Code to renew it first when it is about to expire. */
async function freshLogin(profileId: string, force = false): Promise<Login | undefined> {
  const prof = profileById(profileId);
  if (!prof) return undefined;
  let login = await readLogin(prof.dir);
  if (!login) return undefined;
  const expiring = login.expiresAt !== undefined && login.expiresAt - Date.now() < REFRESH_BEFORE_MS;
  if (force || expiring) {
    await profileUsage(profileId, true).catch(() => undefined);
    login = await readLogin(prof.dir);
  }
  return login;
}

export async function dictationStatus(profileId: string): Promise<DictationStatusResponse> {
  const prof = profileById(profileId);
  return { claude: !!prof && !!(await readLogin(prof.dir)) };
}

/** The language code for the service, from the app's language (en, pt-PT, zh-TW…). */
function serviceLanguage(lang: string | null) {
  const l = (lang ?? 'en').toLowerCase();
  const base = l.split('-')[0];
  const known = new Set(['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'id', 'zh', 'nl', 'ru', 'hi', 'pl', 'tr', 'sv', 'da', 'no', 'fi', 'uk']);
  if (base === 'zh') return 'zh-TW';
  return known.has(base) ? base : 'en';
}

function upstreamUrl(lang: string) {
  const base = (process.env.VOICE_STREAM_BASE_URL || 'wss://claude.ai').replace(/\/+$/, '');
  const q = new URLSearchParams({
    encoding: 'linear16', sample_rate: '16000', channels: '1', language: lang,
    endpointing_ms: '300', utterance_end_ms: '1000', use_conversation_engine: 'true',
  });
  for (const k of KEYTERMS) q.append('keyterms', k);
  return `${base}${PATH}?${q}`;
}

/** One dictation per signed-in session: a new one ends the one before. */
const active = new Map<string, () => void>();

export function handleDictationSocket(ws: WebSocket, authSessionId: string, profileId: string, lang: string | null) {
  const send = (m: DictationServerMessage) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
  let up: WebSocket | undefined;
  let done = false;
  let stopping = false;
  let pending: Buffer[] = [];
  let pendingBytes = 0;
  let lastAudio = Date.now();
  let keepAlive: NodeJS.Timeout | undefined;
  let finishTimer: NodeJS.Timeout | undefined;
  // the text: segments ended by a pause, plus the one in progress
  let committed = '';
  let current = '';
  let interim = '';
  let afterEndpoint = false;
  let sentText = '';

  const textNow = () => [committed, current, interim].map((s) => s.trim()).filter(Boolean).join(' ');
  const pushText = () => {
    const t = textNow();
    if (t !== sentText) { sentText = t; send({ type: 'text', text: t }); }
  };

  const finish = (error?: DictationErrorCode) => {
    if (done) return;
    done = true;
    clearInterval(keepAlive);
    clearTimeout(finishTimer);
    clearTimeout(maxTimer);
    clearInterval(idleTimer);
    if (active.get(authSessionId) === end) active.delete(authSessionId);
    if (error) send({ type: 'error', code: error });
    else { pushText(); send({ type: 'end' }); }
    try { up?.terminate(); } catch { /* gone */ }
    up = undefined;
    pending = [];
    if (ws.readyState === WebSocket.OPEN) ws.close(1000);
  };
  const end = () => finish();
  active.get(authSessionId)?.();
  active.set(authSessionId, end);

  const maxTimer = setTimeout(() => finish('tooLong'), MAX_MS);
  const idleTimer = setInterval(() => { if (!stopping && Date.now() - lastAudio > IDLE_MS) stop(); }, 5_000);

  const stop = () => {
    if (stopping || done) return;
    stopping = true;
    finishTimer = setTimeout(() => finish(), FINISH_MS);
    if (up?.readyState === WebSocket.OPEN) up.send(JSON.stringify({ type: 'CloseStream' }));
    else if (!up || up.readyState !== WebSocket.CONNECTING) finish();
    // still connecting: the stream is closed as soon as it opens
  };

  const onUpstreamMessage = (raw: WebSocket.RawData, isBinary: boolean) => {
    if (isBinary) return;
    let m: { type?: unknown; data?: unknown };
    try { m = JSON.parse(String(raw)); } catch { return; }
    const data = typeof m.data === 'string' ? m.data : '';
    switch (m.type) {
      case 'TranscriptText': {
        // After a pause the service may start a new segment instead of repeating the text so far.
        const head = current.slice(0, Math.min(12, current.length)).toLowerCase();
        if (afterEndpoint && current && !data.toLowerCase().startsWith(head)) committed = [committed, current].filter(Boolean).join(' ');
        current = data;
        interim = '';
        afterEndpoint = false;
        pushText();
        break;
      }
      case 'TranscriptInterim':
        interim = data;
        pushText();
        break;
      case 'TranscriptEndpoint':
        afterEndpoint = true;
        break;
      case 'TranscriptStreamEnd':
        finish();
        break;
      case 'TranscriptError':
      case 'error':
        // Words already recognised are kept; only a failure before any text is reported.
        if (textNow()) finish();
        else finish('failed');
        break;
    }
  };

  const connect = async (retried: boolean) => {
    const login = await freshLogin(profileId, retried).catch(() => undefined);
    if (done) return;
    if (!login) return finish('noLogin');
    version ??= claudeCodeVersion();
    const sock = new WebSocket(upstreamUrl(serviceLanguage(lang)), {
      headers: { Authorization: `Bearer ${login.accessToken}`, 'User-Agent': `claude-cli/${version} (external, sdk-ts)`, 'x-app': 'cli' },
      handshakeTimeout: 15_000,
      maxPayload: 1024 * 1024,
    });
    up = sock;
    sock.on('unexpected-response', (_req, res) => {
      res.resume();
      const status = res.statusCode ?? 0;
      up = undefined;
      try { sock.terminate(); } catch { /* gone */ }
      if ((status === 401 || status === 403) && !retried && !done) { void connect(true); return; }
      finish(status === 401 || status === 403 ? 'denied' : 'unavailable');
    });
    sock.on('open', () => {
      if (done || up !== sock) { sock.terminate(); return; }
      sock.send(JSON.stringify({ type: 'KeepAlive' }));
      for (const b of pending) sock.send(b);
      pending = [];
      pendingBytes = 0;
      keepAlive = setInterval(() => { if (sock.readyState === WebSocket.OPEN) sock.send(JSON.stringify({ type: 'KeepAlive' })); }, KEEPALIVE_MS);
      send({ type: 'ready' });
      if (stopping) sock.send(JSON.stringify({ type: 'CloseStream' }));
    });
    sock.on('message', onUpstreamMessage);
    sock.on('error', () => { if (up === sock) finish(textNow() ? undefined : 'unavailable'); });
    sock.on('close', () => { if (up === sock) finish(); });
  };

  ws.on('message', (raw, isBinary) => {
    if (done) return;
    if (!isBinary) {
      let m: { type?: unknown };
      try { m = JSON.parse(String(raw)); } catch { return; }
      if (m?.type === 'stop') stop();
      return;
    }
    if (stopping) return;
    const buf = Array.isArray(raw) ? Buffer.concat(raw) : Buffer.from(raw as ArrayBuffer);
    if (buf.length > MAX_FRAME || buf.length % 2) { finish('failed'); return; }
    lastAudio = Date.now();
    if (up?.readyState === WebSocket.OPEN) up.send(buf);
    else if (pendingBytes + buf.length <= MAX_PENDING) { pending.push(buf); pendingBytes += buf.length; }
  });
  ws.on('close', () => finish());
  ws.on('error', () => finish());

  if (!profileById(profileId)) { finish('noLogin'); return; }
  void connect(false);
}
