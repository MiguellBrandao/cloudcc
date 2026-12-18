// The CloudCC desktop app (apps/desktop): running inside it, and offering it to people who use CloudCC in a
// desktop browser.
import i18n from '../i18n';
import { isMobileDevice } from './pwa';

/**
 * Turn on once the first `desktop-v*` release is published on GitHub. While false, the web app never offers the
 * desktop app (no banner, no setup step). The site has the same switch in apps/site/lib/download.ts.
 */
export const DESKTOP_RELEASED = false;

export type DesktopPasskeyResult = { ok: true; code: string; verifier: string } | { ok: false; error: 'cancelled' | 'timeout' | 'browser' };
interface DesktopBridge {
  isDesktop: true; platform: string; focus(): void; action(name: string): void;
  /** Newer apps only: a passkey sign-in in the system browser (apps/desktop/src/passkey.ts). */
  passkeySignIn?(): Promise<DesktopPasskeyResult>;
  cancelPasskeySignIn?(): void;
  openInBrowser?(path: string): Promise<boolean>;
}
declare global { interface Window { cloudccDesktop?: DesktopBridge } }

/** This page runs inside the CloudCC desktop app (its preload exposes window.cloudccDesktop). */
export const isDesktopApp = () => typeof window !== 'undefined' && !!window.cloudccDesktop;

/** Offer the desktop app here: a computer's browser, not a phone or tablet, and not the app itself. */
export const canOfferDesktopApp = () => DESKTOP_RELEASED && !isDesktopApp() && !isMobileDevice();

/** The site's download page in the active language (the site has the same languages as the app). */
export function desktopDownloadUrl() {
  const lang = i18n.resolvedLanguage || i18n.language || 'en';
  return lang === 'en' ? 'https://cloudcc.dev/download/' : `https://cloudcc.dev/${lang}/download/`;
}

export type DesktopOs = 'mac' | 'win' | 'linux';

/** The computer's system, for "Download for Mac". Null when it is not clear. */
export function desktopOs(): DesktopOs | null {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const p = nav.userAgentData?.platform || nav.platform || nav.userAgent;
  if (/CrOS|Chrome OS/i.test(p) || /CrOS/.test(nav.userAgent)) return null;
  if (/Mac/i.test(p)) return 'mac';
  if (/Win/i.test(p)) return 'win';
  if (/Linux|X11/i.test(p)) return 'linux';
  return null;
}

export const OS_LABEL: Record<DesktopOs, string> = { mac: 'Mac', win: 'Windows', linux: 'Linux' };

// ---------- the top banner ----------

const BANNER_KEY = 'cloudcc.desktopBanner.dismissed';
export const bannerDismissed = () => { try { return localStorage.getItem(BANNER_KEY) === '1'; } catch { return false; } };
export const dismissBanner = () => { try { localStorage.setItem(BANNER_KEY, '1'); } catch { /* private mode */ } };
