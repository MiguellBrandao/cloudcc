// Per-device preferences, kept in localStorage.

// ---- last session view: a session opens on the view (chat or terminal) you used last ----
export type SessionView = 'chat' | 'terminal';
export function getLastView(): SessionView {
  const v = localStorage.getItem('cloudcc.lastView');
  if (v === 'shell') localStorage.setItem('cloudcc.lastView', 'terminal'); // the view was called Shell before
  return v === 'shell' || v === 'terminal' ? 'terminal' : 'chat';
}
export function setLastView(v: string) {
  if (v === 'chat' || v === 'terminal') localStorage.setItem('cloudcc.lastView', v);
}

// ---- language: 'auto' follows the browser (navigator.languages), else a code from i18n/languages.ts ----
export function getLanguagePref(): string {
  return localStorage.getItem('cloudcc.language') || 'auto';
}
export function setLanguagePref(code: string) {
  if (code === 'auto') localStorage.removeItem('cloudcc.language');
  else localStorage.setItem('cloudcc.language', code);
}

// ---- dictation: 'claude' (Claude Code's speech to text, through the chat account's login) or 'browser' ----
export type DictationEngine = 'claude' | 'browser';
export function getDictationEngine(): DictationEngine {
  return localStorage.getItem('cloudcc.dictation') === 'browser' ? 'browser' : 'claude';
}
export function setDictationEngine(e: DictationEngine) {
  localStorage.setItem('cloudcc.dictation', e);
}

interface ChatPrefs { model?: string; effort?: string; effortChosen?: boolean; mode?: string; ultracode?: boolean }
export const DEFAULT_EFFORT = 'medium';

/**
 * model '' = Claude Code's default model; a missing key = never chosen.
 * Effort counts only once the user picked it (effortChosen); older saved prefs without that mark fall back to Medium.
 */
export function getLastModel(): ChatPrefs {
  let p: ChatPrefs;
  try { p = JSON.parse(localStorage.getItem('cloudcc.chatPrefs') || '{}'); } catch { p = {}; }
  if (!p.effortChosen || !p.effort) p.effort = DEFAULT_EFFORT;
  return p;
}
export function setLastModel(p: ChatPrefs) {
  localStorage.setItem('cloudcc.chatPrefs', JSON.stringify({ ...getLastModel(), ...p }));
}

// ---- appearance ----
export type BaseTheme = 'graphite' | 'slate' | 'zinc' | 'light';
export type AccentName = 'orange' | 'blue' | 'green' | 'violet' | 'rose' | 'amber' | 'teal';
export type UiScale = '0.9' | '1' | '1.1' | '1.25' | '1.4';
export type ChatWidth = 'comfortable' | 'wide' | 'full';

export interface Appearance { base: BaseTheme; accent: AccentName; scale: UiScale; chatWidth: ChatWidth }
export const DEFAULT_APPEARANCE: Appearance = { base: 'graphite', accent: 'orange', scale: '1', chatWidth: 'wide' };

type Tokens = 'bg' | 'panel' | 'surface' | 'raised' | 'hover' | 'line' | 'line2' | 'line3' | 'sunken' | 'deep' | 'chip' | 'field'
  | 'fg' | 'soft' | 'muted' | 'dim' | 'ok-bg' | 'danger-bg' | 'info-bg' | 'ok-line' | 'danger-line' | 'info-line' | 'add' | 'del';
type Palette = Record<Tokens, string>;

const DARK_TEXT = { fg: '#ECEAE4', soft: '#B9BBC0', muted: '#9A9DA3', dim: '#8A8D93', 'ok-bg': '#12261B', 'danger-bg': '#2A1517', 'info-bg': '#0F1620', 'ok-line': '#1F4D33', 'danger-line': '#5A2A2A', 'info-line': '#1F3A55', add: '#8FD9AE', del: '#F0A3A0' };

// Names are translated in Settings (settings:appearance.themes.<key>).
export const BASES: Record<BaseTheme, { dark: boolean; palette: Palette }> = {
  graphite: { dark: true, palette: { ...DARK_TEXT, bg: '#0C0D0F', panel: '#111316', surface: '#15171A', raised: '#1D2024', hover: '#1A1D21', line: '#26292E', line2: '#2A2E33', line3: '#33373D', sunken: '#121417', deep: '#0A0B0D', chip: '#1F2226', field: '#181A1E' } },
  slate: { dark: true, palette: { ...DARK_TEXT, bg: '#0B1017', panel: '#0F1620', surface: '#131B26', raised: '#1B2533', hover: '#18212D', line: '#223043', line2: '#283548', line3: '#324157', sunken: '#101823', deep: '#080D13', chip: '#1A2431', field: '#141D29', soft: '#B8C2CF', muted: '#94A0AE', dim: '#8693A2' } },
  zinc: { dark: true, palette: { ...DARK_TEXT, bg: '#18181B', panel: '#1C1C20', surface: '#222226', raised: '#2C2C31', hover: '#27272B', line: '#34343A', line2: '#3A3A41', line3: '#46464E', sunken: '#1E1E22', deep: '#141417', chip: '#2A2A2F', field: '#232327', soft: '#C4C4C9', muted: '#A1A1A8', dim: '#93939A' } },
  light: {
    dark: false, palette: {
      bg: '#F7F7F5', panel: '#EFEFEC', surface: '#FFFFFF', raised: '#E9E9E5', hover: '#EDEDEA', line: '#E2E2DD', line2: '#D7D7D1', line3: '#C5C5BE', sunken: '#FBFBFA', deep: '#F2F2EF', chip: '#ECECE7', field: '#FFFFFF',
      fg: '#1A1B1E', soft: '#3C3F45', muted: '#5F636A', dim: '#767A81', 'ok-bg': '#E5F5EC', 'danger-bg': '#FCEBEA', 'info-bg': '#E8F1FC', 'ok-line': '#A9DDC0', 'danger-line': '#F1B8B3', 'info-line': '#B3D0F2', add: '#1B7A44', del: '#B42318',
    },
  },
};

// Names are translated in Settings (settings:appearance.accents.<key>).
export const ACCENTS: Record<AccentName, { color: string }> = {
  orange: { color: '#F0883E' },
  blue: { color: '#4C9AFF' },
  green: { color: '#3FB97A' },
  violet: { color: '#A371F7' },
  rose: { color: '#F2557A' },
  amber: { color: '#E3B341' },
  teal: { color: '#2DC5B6' },
};

// `name` is the key of its label in settings:appearance.scales.
export const SCALES: { value: UiScale; name: 'small' | 'medium' | 'large' | 'larger' | 'largest' }[] = [
  { value: '0.9', name: 'small' },
  { value: '1', name: 'medium' },
  { value: '1.1', name: 'large' },
  { value: '1.25', name: 'larger' },
  { value: '1.4', name: 'largest' },
];

export function getAppearance(): Appearance {
  let a: Appearance;
  try { a = { ...DEFAULT_APPEARANCE, ...JSON.parse(localStorage.getItem('cloudcc.appearance') || '{}') }; } catch { a = DEFAULT_APPEARANCE; }
  if (!BASES[a.base]) a.base = 'graphite';                    // e.g. the old "midnight"
  if (!SCALES.some((x) => x.value === a.scale)) a.scale = '1'; // e.g. the old "auto"
  if (!ACCENTS[a.accent]) a.accent = 'orange';
  return a;
}

export function isLightTheme() { return !BASES[getAppearance().base].dark; }

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number) {
  const x = hexToRgb(a), y = hexToRgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export function resolvedScale(a: Appearance = getAppearance()): number {
  return Number(a.scale) || 1;
}

export function applyAppearance(a: Appearance = getAppearance()) {
  const root = document.documentElement;
  const base = BASES[a.base] ?? BASES.graphite;
  const pal = base.palette;
  for (const [k, v] of Object.entries(pal)) root.style.setProperty(`--color-${k}`, v);
  const accent = ACCENTS[a.accent]?.color ?? ACCENTS.orange.color;
  root.style.setProperty('--color-accent', accent);
  root.style.setProperty('--color-accent-bg', mix(pal.bg, accent, base.dark ? 0.09 : 0.1));
  root.style.setProperty('--color-accent-line', mix(pal.bg, accent, base.dark ? 0.35 : 0.45));
  root.style.setProperty('--accent-ring', `rgba(${hexToRgb(accent).join(',')},0.2)`);
  root.style.setProperty('--ui-zoom', String(resolvedScale(a)));
  root.style.setProperty('--chat-width', a.chatWidth === 'comfortable' ? '820px' : a.chatWidth === 'full' ? '100%' : 'clamp(820px, 72%, 1320px)');
  root.dataset.theme = base.dark ? 'dark' : 'light';
  // index.html paints the boot screen in these colours before any script loads.
  try { localStorage.setItem('cloudcc.boot', JSON.stringify({ bg: pal.bg, line: pal.line, muted: pal.muted, accent, dark: base.dark })); } catch { /* storage full or blocked */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pal.bg);
}

export function setAppearance(p: Partial<Appearance>) {
  const next = { ...getAppearance(), ...p };
  localStorage.setItem('cloudcc.appearance', JSON.stringify(next));
  applyAppearance(next);
  window.dispatchEvent(new Event('cloudcc:appearance'));
  return next;
}
