import i18n, { locale } from '../i18n';

export function timeAgo(ts: number): string {
  if (!ts) return '';
  const t = i18n.t;
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 45) return t('time.now');
  if (s < 3600) return t('time.ago.minutes', { count: Math.round(s / 60) });
  if (s < 86400) return t('time.ago.hours', { count: Math.round(s / 3600) });
  const d = Math.round(s / 86400);
  if (d === 1) return t('time.ago.yesterday');
  if (d < 7) return t('time.ago.days', { count: d });
  if (d < 30) return t('time.ago.weeks', { count: Math.round(d / 7) });
  return new Date(ts).toLocaleDateString(locale());
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return i18n.t('greeting.night');
  if (h < 12) return i18n.t('greeting.morning');
  if (h < 18) return i18n.t('greeting.afternoon');
  return i18n.t('greeting.evening');
}

/** A number in the active language's style, e.g. 1,234.5 or 1.234,5. */
export function formatNumber(n: number, opts?: Intl.NumberFormatOptions): string {
  return n.toLocaleString(locale(), opts);
}

export function formatBytes(n: number): string {
  if (n < 1024) return i18n.t('units.bytes', { value: formatNumber(n) });
  const one = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
  if (n < 1024 * 1024) return i18n.t('units.kilobytes', { value: formatNumber(n / 1024, one) });
  return i18n.t('units.megabytes', { value: formatNumber(n / 1024 / 1024, one) });
}

/** Date and time in the active language. */
export function formatDateTime(ts: number | Date, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }): string {
  return new Date(ts).toLocaleString(locale(), opts);
}
export function formatDate(ts: number | Date, opts?: Intl.DateTimeFormatOptions): string {
  return new Date(ts).toLocaleDateString(locale(), opts);
}
export function formatTime(ts: number | Date, opts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }): string {
  return new Date(ts).toLocaleTimeString(locale(), opts);
}

let homeDir = '';
export function setHomeDir(dir: string | undefined) {
  homeDir = (dir ?? '').replace(/[\\/]+$/, '');
}

export function shortPath(p: string): string {
  if (homeDir && (p === homeDir || p.startsWith(homeDir + '/') || p.startsWith(homeDir + '\\'))) return '~' + p.slice(homeDir.length);
  return p.replace(/^\/(Users|home)\/[^/]+/, '~').replace(/^[A-Z]:\\Users\\[^\\]+/i, '~');
}

const tints = ['#F0883E', '#6CB6FF', '#3FB97A', '#D2A8FF', '#E5C07B'];
export function tintFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return tints[h % tints.length];
}

export function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/** How long something has run: "40s", "12 min", "2 h 5 min". */
export function runningFor(since: number): string {
  const t = i18n.t;
  const s = Math.max(0, Math.floor((Date.now() - since) / 1000));
  if (s < 60) return t('time.seconds', { count: s });
  const m = Math.floor(s / 60);
  if (m < 60) return t('time.minutes', { count: m });
  const h = Math.floor(m / 60);
  return m % 60 ? t('time.hoursMinutes', { hours: h, minutes: m % 60 }) : t('time.hours', { count: h });
}
