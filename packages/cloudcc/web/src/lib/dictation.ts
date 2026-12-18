import { useEffect, useRef, useState } from 'react';
import { locale } from '../i18n';
import { isDesktopApp } from './desktop';

// Voice dictation with the browser's own speech recognition (Chrome, Edge, Safari on Mac, iPhone and Android).
// The browser does the recognition, so the audio goes to its maker's service (Google or Apple), not to CloudCC.
// Firefox has none, and Electron's Chromium has no recognition service, so the desktop app hides the button.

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

export const dictationSupported = () => typeof window !== 'undefined' && !!ctor() && !isDesktopApp();

/** A BCP-47 tag the recognisers know for the app language (zh-TW, pt-PT and pt-BR are kept as they are). */
function speechLang() {
  const l = locale();
  const full: Record<string, string> = { en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', ja: 'ja-JP', ko: 'ko-KR', id: 'id-ID' };
  return full[l] ?? l;
}

/**
 * Dictation into a text field. `onText` gets the full text to show: what was there when dictation started, plus
 * the words recognised so far (final and in progress).
 */
export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const cb = useRef(onText);
  cb.current = onText;

  useEffect(() => () => rec.current?.abort(), []);

  const start = (base: string) => {
    const C = ctor();
    if (!C || listening) return;
    setError(null);
    const r = new C();
    r.lang = speechLang();
    r.continuous = true;
    r.interimResults = true;
    const prefix = base && !/\s$/.test(base) ? base + ' ' : base;
    let finals = '';
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finals += res[0].transcript;
        else interim += res[0].transcript;
      }
      cb.current((prefix + finals + interim).replace(/\s+$/, interim ? '' : ' ').trimStart());
    };
    r.onerror = (e) => { if (e.error !== 'aborted' && e.error !== 'no-speech') setError(e.error); };
    r.onend = () => { setListening(false); rec.current = null; };
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const stop = () => rec.current?.stop();
  return { listening, error, start, stop, clearError: () => setError(null) };
}
