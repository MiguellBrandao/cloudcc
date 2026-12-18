// The CloudCC desktop app downloads: the release flag, the files and which one fits the visitor's computer.
import { GITHUB } from '@/i18n/config';

/**
 * Turn on once the first `desktop-v*` release is published on GitHub. While false, the site shows "Coming soon"
 * and `npx cloudcc` instead of download buttons. The web app has the same switch in
 * packages/cloudcc/web/src/lib/desktop.ts.
 */
export const DESKTOP_RELEASED = true;

/** Always the newest published release: GitHub redirects to the file of that name in it. */
const LATEST = `${GITHUB}/releases/latest/download`;
export const RELEASES_PAGE = `${GITHUB}/releases/latest`;

export type DesktopOs = 'mac' | 'win' | 'linux';
export type BuildId = 'mac-arm64' | 'mac-x64' | 'win-x64' | 'linux-appimage' | 'linux-deb';

export interface Build {
  id: BuildId;
  os: DesktopOs;
  /** Exact asset name, from artifactName in apps/desktop/electron-builder.yml (no version, so /latest/ works). */
  file: string;
  ext: string;
}

export const BUILDS: Build[] = [
  { id: 'mac-arm64', os: 'mac', file: 'CloudCC-mac-arm64.dmg', ext: '.dmg' },
  { id: 'mac-x64', os: 'mac', file: 'CloudCC-mac-x64.dmg', ext: '.dmg' },
  { id: 'win-x64', os: 'win', file: 'CloudCC-win-x64.exe', ext: '.exe' },
  { id: 'linux-appimage', os: 'linux', file: 'CloudCC-linux-x86_64.AppImage', ext: '.AppImage' },
  { id: 'linux-deb', os: 'linux', file: 'CloudCC-linux-amd64.deb', ext: '.deb' },
];

export const buildUrl = (b: Build) => `${LATEST}/${b.file}`;
export const getBuild = (id: BuildId) => BUILDS.find((b) => b.id === id)!;

export const OS_NAMES: Record<DesktopOs, string> = { mac: 'macOS', win: 'Windows', linux: 'Linux' };
/** Short names for buttons: "Download for Mac". */
export const OS_SHORT: Record<DesktopOs, string> = { mac: 'Mac', win: 'Windows', linux: 'Linux' };

export type Detected =
  | { kind: 'desktop'; os: DesktopOs; build: BuildId }
  | { kind: 'mobile' }
  | { kind: 'unknown' };

type UAData = {
  mobile?: boolean;
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string; bitness?: string }>;
};

/** Apple Silicon or Intel. Chromium tells us; elsewhere the GPU name is the best hint. Defaults to Apple Silicon. */
async function macArch(uaData: UAData | undefined): Promise<'arm64' | 'x64'> {
  try {
    const v = await uaData?.getHighEntropyValues?.(['architecture']);
    if (v?.architecture === 'arm') return 'arm64';
    if (v?.architecture === 'x86') return 'x64';
  } catch { /* not allowed: guess below */ }
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = gl && ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/Apple M\d|Apple GPU/i.test(renderer)) return 'arm64';
    if (/Intel|AMD|Radeon|NVIDIA/i.test(renderer)) return 'x64';
  } catch { /* no WebGL */ }
  return 'arm64';
}

/** The visitor's computer, in the browser only. */
export async function detectPlatform(): Promise<Detected> {
  const nav = navigator as Navigator & { userAgentData?: UAData };
  const ua = nav.userAgent || '';
  const uaData = nav.userAgentData;
  if (uaData?.mobile) return { kind: 'mobile' };
  if (/Android|iPhone|iPod|iPad|Mobile|Silk|Kindle/i.test(ua)) return { kind: 'mobile' };
  if (/Macintosh/.test(ua) && nav.maxTouchPoints > 1) return { kind: 'mobile' }; // iPadOS
  const platform = uaData?.platform || nav.platform || ua;
  if (/CrOS|Chrome OS/i.test(platform) || /CrOS/.test(ua)) return { kind: 'unknown' };
  if (/Mac/i.test(platform)) return { kind: 'desktop', os: 'mac', build: (await macArch(uaData)) === 'x64' ? 'mac-x64' : 'mac-arm64' };
  if (/Win/i.test(platform)) return { kind: 'desktop', os: 'win', build: 'win-x64' };
  if (/Linux|X11/i.test(platform)) return { kind: 'desktop', os: 'linux', build: /Ubuntu|Debian|Mint/i.test(ua) ? 'linux-deb' : 'linux-appimage' };
  return { kind: 'unknown' };
}

export const RELEASES_FEED = `${GITHUB}/releases.atom`;

export interface DesktopRelease { version: string; url: string }

/**
 * The newest published desktop release (`desktop-v*` tag), from the GitHub API, in the browser only. Null when
 * there is none yet or GitHub can't be reached; the page then just links to the releases page.
 */
export async function latestDesktopRelease(): Promise<DesktopRelease | null> {
  try {
    const api = GITHUB.replace('https://github.com/', 'https://api.github.com/repos/');
    const res = await fetch(`${api}/releases?per_page=20`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) return null;
    const list = (await res.json()) as { tag_name: string; html_url: string; draft: boolean; prerelease: boolean }[];
    const r = list.find((x) => !x.draft && !x.prerelease && x.tag_name.startsWith('desktop-v'));
    return r ? { version: r.tag_name.replace(/^desktop-v/, ''), url: r.html_url } : null;
  } catch {
    return null;
  }
}

/** The page that starts a download: `/download/start/`, or with `?build=` to start that build instead of the detected one. */
export function startPath(downloadStart: string, build?: BuildId): string {
  return build ? `${downloadStart}?build=${build}` : downloadStart;
}

export const isBuildId = (v: string | null): v is BuildId => !!v && BUILDS.some((b) => b.id === v);

/** Crawlers, previews and automated browsers: they see the page but never trigger a download. */
export function isAutomated(): boolean {
  const ua = navigator.userAgent || '';
  return navigator.webdriver === true || /bot|crawl|spider|slurp|preview|facebookexternalhit|lighthouse|headless|prerender/i.test(ua);
}
