import { useEffect, useRef, useState } from 'react';
import type { DictationErrorCode, DictationServerMessage, DictationStatusResponse } from '@shared/api';
import { locale } from '../i18n';
import { api, qs } from './api';
import { isDesktopApp } from './desktop';
import { getDictationEngine } from './prefs';

// Voice dictation into the message box, with one of two engines:
// - "claude": Claude Code's own speech to text. The page records the microphone, turns it into 16 kHz mono PCM and
//   streams it to CloudCC (/ws/dictation), which relays it to Anthropic with the chat account's Claude Code login
//   (src/server/dictation.ts). Works wherever the page may use the microphone: a secure address (https or
//   localhost), including Firefox and the desktop app.
// - "browser": the browser's own speech recognition (Chrome, Edge, Safari on Mac, iPhone and Android). The audio goes
//   to the browser maker's service. Firefox has none, and Electron's Chromium has no recognition service.
// The setting picks one; when it cannot be used the other one is used, and a failure of "claude" before any words
// falls back to "browser".

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function ctor(): (new () => Recognition) | undefined {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** The browser's own recognition can run here. */
export const browserDictationSupported = () => typeof window !== 'undefined' && !!ctor() && !isDesktopApp();
/** The page may record the microphone here (a secure address, and an audio API). */
export const micCaptureSupported = () =>
  typeof window !== 'undefined' && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia && typeof AudioContext !== 'undefined';

/** Whether a profile can use Claude dictation, asked once per page load (a failed start asks again). */
const statusCache = new Map<string, Promise<boolean>>();
function claudeStatus(profileId: string): Promise<boolean> {
  let p = statusCache.get(profileId);
  if (!p) {
    p = api.get<DictationStatusResponse>(`/api/dictation${qs({ profileId })}`).then((r) => r.claude, () => false);
    statusCache.set(profileId, p);
  }
  return p;
}

/** A BCP-47 tag the recognisers know for the app language (zh-TW, pt-PT and pt-BR are kept as they are). */
function speechLang() {
  const l = locale();
  const full: Record<string, string> = { en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', ja: 'ja-JP', ko: 'ko-KR', id: 'id-ID' };
  return full[l] ?? l;
}

const joinText = (prefix: string, words: string) => (prefix + words).trimStart();
const prefixFor = (base: string) => (base && !/\s$/.test(base) ? base + ' ' : base);
/** Puts the dictated text before `after` (the text that followed the cursor), with one space between them. */
const withAfter = (before: string, body: string, words: string, after: string) => {
  if (!after) return body;
  if (!words.trim()) return before + after;
  return body.replace(/\s+$/, '') + (/^\s/.test(after) ? '' : ' ') + after;
};

// ---- microphone to 16 kHz mono s16le ----

const WORKLET = `class P extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('cloudcc-mic',P)`;
const TARGET_RATE = 16_000;
const CHUNK = 1_600; // 100 ms

/** Averages the input down to 16 kHz (a box filter is enough for speech) and hands out 100 ms Int16 chunks. */
class Resampler {
  private rest: Float32Array = new Float32Array(0);
  private t = 0;
  private out: number[] = [];
  constructor(private ratio: number, private emit: (pcm: Int16Array<ArrayBuffer>) => void) {}
  push(input: Float32Array) {
    const a = new Float32Array(this.rest.length + input.length);
    a.set(this.rest);
    a.set(input, this.rest.length);
    let t = this.t;
    while (t + this.ratio <= a.length) {
      const s = Math.floor(t);
      const e = Math.max(s + 1, Math.floor(t + this.ratio));
      let sum = 0;
      for (let i = s; i < e; i++) sum += a[i];
      const v = Math.max(-1, Math.min(1, sum / (e - s)));
      this.out.push(v < 0 ? v * 0x8000 : v * 0x7fff);
      t += this.ratio;
    }
    const keep = Math.floor(t);
    this.rest = a.slice(keep);
    this.t = t - keep;
    while (this.out.length >= CHUNK) this.emit(Int16Array.from(this.out.splice(0, CHUNK)));
  }
  flush() {
    if (this.out.length) this.emit(Int16Array.from(this.out.splice(0)));
  }
}

interface Capture { stop: () => void }

async function captureMic(onPcm: (pcm: Int16Array<ArrayBuffer>) => void): Promise<Capture> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const ctx = new AudioContext();
  const src = ctx.createMediaStreamSource(stream);
  const rs = new Resampler(ctx.sampleRate / TARGET_RATE, onPcm);
  let node: AudioNode;
  try {
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const w = new AudioWorkletNode(ctx, 'cloudcc-mic', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
    w.port.onmessage = (e: MessageEvent<Float32Array>) => rs.push(e.data);
    node = w;
  } catch {
    // No AudioWorklet (older browsers): the deprecated ScriptProcessor still works everywhere.
    const sp = ctx.createScriptProcessor(4096, 1, 1);
    sp.onaudioprocess = (e) => rs.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    sp.connect(ctx.destination);
    node = sp;
  }
  src.connect(node);
  if (ctx.state === 'suspended') await ctx.resume().catch(() => undefined);
  return {
    stop: () => {
      try { src.disconnect(); node.disconnect(); } catch { /* gone */ }
      stream.getTracks().forEach((t) => t.stop());
      rs.flush();
      void ctx.close().catch(() => undefined);
    },
  };
}

// ---- the hook ----

export type DictationError = 'not-allowed' | `claude.${DictationErrorCode}` | string;

/**
 * Dictation into a text field. `onText` gets the full text to show: what was there when dictation started, plus
 * the words recognised so far (final and in progress).
 */
export function useDictation(onText: (text: string) => void, profileId?: string) {
  const [listening, setListening] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<DictationError | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [claudeOk, setClaudeOk] = useState<boolean | undefined>(undefined);
  const stopRef = useRef<(() => void) | null>(null);
  const abortRef = useRef<(() => void) | null>(null);
  const cb = useRef(onText);
  cb.current = onText;
  const [liveFrom, setLiveFrom] = useState(0);
  const [liveTail, setLiveTail] = useState(0);

  useEffect(() => {
    setClaudeOk(undefined);
    if (!profileId || !micCaptureSupported()) { setClaudeOk(false); return; }
    let live = true;
    void claudeStatus(profileId).then((ok) => { if (live) setClaudeOk(ok); });
    return () => { live = false; };
  }, [profileId]);
  useEffect(() => () => abortRef.current?.(), []);

  const browserOk = browserDictationSupported();
  const engine: 'claude' | 'browser' | null = (() => {
    const pref = getDictationEngine();
    if (pref === 'browser' && browserOk) return 'browser';
    if (claudeOk) return 'claude';
    return browserOk ? 'browser' : null;
  })();

  const done = () => { setListening(false); setFinishing(false); stopRef.current = null; abortRef.current = null; };

  const startBrowser = (base: string, after: string) => {
    const C = ctor();
    if (!C) return;
    const r = new C();
    r.lang = speechLang();
    r.continuous = true;
    r.interimResults = true;
    const prefix = prefixFor(base);
    let finals = '';
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finals += res[0].transcript;
        else interim += res[0].transcript;
      }
      cb.current(withAfter(base, joinText(prefix, finals + interim).replace(/\s+$/, interim ? '' : ' '), finals + interim, after));
    };
    r.onerror = (e) => { if (e.error !== 'aborted' && e.error !== 'no-speech') setError(e.error); };
    r.onend = done;
    stopRef.current = () => r.stop();
    abortRef.current = () => r.abort();
    try {
      r.start();
      setListening(true);
    } catch (e) {
      done();
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const startClaude = (base: string, after: string) => {
    if (!profileId) return;
    const prefix = prefixFor(base);
    let gotText = false;
    let ended = false;
    let mic: Capture | undefined;
    let safety: ReturnType<typeof setTimeout> | undefined;
    const queue: Int16Array<ArrayBuffer>[] = [];
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws/dictation${qs({ profileId, lang: locale() })}`);
    ws.binaryType = 'arraybuffer';
    const sendPcm = (pcm: Int16Array<ArrayBuffer>) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(pcm);
      else if (ws.readyState === WebSocket.CONNECTING) queue.push(pcm);
    };
    const finish = (err?: DictationErrorCode) => {
      if (ended) return;
      ended = true;
      clearTimeout(safety);
      mic?.stop();
      mic = undefined;
      try { ws.close(); } catch { /* gone */ }
      done();
      if (!err) return;
      statusCache.delete(profileId);
      if (!gotText && browserOk && err !== 'tooLong') {
        // Claude dictation failed before any words: carry on with the browser's.
        setNote('fallback');
        startBrowser(base, after);
        return;
      }
      setError(`claude.${err}`);
      if (err === 'noLogin') setClaudeOk(false);
    };
    ws.onopen = () => { for (const pcm of queue.splice(0)) ws.send(pcm); };
    ws.onmessage = (e) => {
      if (typeof e.data !== 'string') return;
      let m: DictationServerMessage;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'text') { gotText = true; cb.current(withAfter(base, joinText(prefix, m.text) + ' ', m.text, after)); }
      else if (m.type === 'error') finish(m.code);
      else if (m.type === 'end') finish();
    };
    ws.onclose = () => finish(gotText ? undefined : 'unavailable');
    stopRef.current = () => {
      if (ended) return;
      setFinishing(true);
      mic?.stop();
      mic = undefined;
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'stop' }));
      else finish();
      safety = setTimeout(() => finish(), 12_000);
    };
    abortRef.current = () => { ended = true; mic?.stop(); try { ws.close(); } catch { /* gone */ } };
    setListening(true);
    captureMic(sendPcm).then((m) => {
      if (ended) { m.stop(); return; }
      mic = m;
    }, (e: unknown) => {
      ended = true;
      try { ws.close(); } catch { /* gone */ }
      done();
      const name = (e as { name?: string })?.name;
      setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'not-allowed' : name === 'NotFoundError' ? 'no-mic' : String((e as Error)?.message ?? e));
    });
  };

  /** Dictates between `base` (the text before the cursor) and `after` (the text after it). */
  const start = (base: string, after = '') => {
    if (listening || !engine) return;
    setLiveFrom(prefixFor(base).trimStart().length);
    setLiveTail(after.length);
    setError(null);
    setNote(null);
    if (engine === 'claude') startClaude(base, after);
    else startBrowser(base, after);
  };
  const stop = () => stopRef.current?.();
  return {
    available: engine !== null,
    engine,
    listening,
    finishing,
    /** Where the words being dictated start in the text, while the microphone is on or finishing. */
    liveFrom: listening || finishing ? liveFrom : null,
    /** How many characters at the end of the text came after the cursor, untouched by dictation. */
    liveTail,
    error,
    note,
    start,
    stop,
    clearError: () => { setError(null); setNote(null); },
  };
}
