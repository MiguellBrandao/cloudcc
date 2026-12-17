// CloudCC as an app on phones and tablets (a PWA). On a computer CloudCC is a desktop app, so a desktop browser
// gets no manifest and no service worker, and Chrome shows no install button there.
import { useEffect, useState } from 'react';

/** A phone or a tablet, iPad included (it says "Macintosh" but has touch). Never the desktop app. */
export function isMobileDevice(): boolean {
  if (window.cloudccDesktop) return false;
  const ua = navigator.userAgent;
  const uaData = (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData;
  if (uaData?.mobile) return true;
  if (/Android|iPhone|iPod|iPad|Mobile|Silk|Kindle/i.test(ua)) return true;
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return true; // iPadOS
  return false;
}

/** Opened from the home screen, not in a browser tab. */
export function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || window.matchMedia('(display-mode: fullscreen)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export type InstallPlatform = 'ios-safari' | 'ios-other' | 'android-chrome' | 'android-other' | 'other';

export function installPlatform(): InstallPlatform {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|DuckDuckGo|YaBrowser|Instagram|FBAN|FBAV/.test(ua) ? 'ios-other' : 'ios-safari';
  if (/Android/.test(ua)) {
    const chrome = /Chrome\//.test(ua) && !/SamsungBrowser|Firefox|OPR|EdgA|UCBrowser|YaBrowser|wv\)/.test(ua);
    return chrome ? 'android-chrome' : 'android-other';
  }
  return 'other';
}

/** Service workers, install and push need HTTPS (localhost counts as secure). */
export const secureContext = () => window.isSecureContext;

// ---------- install prompt (Android Chrome) ----------

interface BeforeInstallPromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const changed = () => { for (const l of listeners) l(); };

/** The browser's one-tap install, when it offers one. */
export function useInstallPrompt() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const l = () => setTick((n) => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return {
    canPrompt: !!deferred,
    installed: isStandalone(),
    prompt: async () => {
      if (!deferred) return false;
      const e = deferred;
      await e.prompt();
      const { outcome } = await e.userChoice;
      deferred = null;
      changed();
      return outcome === 'accepted';
    },
  };
}

// ---------- setup ----------

let registration: Promise<ServiceWorkerRegistration | null> = Promise.resolve(null);

/** The service worker, when this device runs CloudCC as an app (phones and tablets over HTTPS). */
export function swRegistration() { return registration; }

/** Called once at start: the manifest and the service worker on phones and tablets only. */
export function initPwa() {
  if (!isMobileDevice()) {
    // A computer: no install. A service worker left from an earlier version goes away.
    void navigator.serviceWorker?.getRegistrations?.().then((rs) => rs.forEach((r) => void r.unregister())).catch(() => undefined);
    return;
  }
  if (!document.querySelector('link[rel="manifest"]')) {
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = '/manifest.webmanifest';
    document.head.appendChild(link);
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as BeforeInstallPromptEvent; changed(); });
  window.addEventListener('appinstalled', () => { deferred = null; changed(); });
  if ('serviceWorker' in navigator && secureContext() && !import.meta.env.DEV) {
    registration = navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then((r) => { void r.update().catch(() => undefined); return r; })
      .catch(() => null);
  }
}
