// Per-device preferences, kept in localStorage.

// ---- last session view: a session opens on the view (chat or shell) you used last ----
export type SessionView = 'chat' | 'shell';
export function getLastView(): SessionView {
  return localStorage.getItem('cloudcc.lastView') === 'shell' ? 'shell' : 'chat';
}
export function setLastView(v: string) {
  if (v === 'chat' || v === 'shell') localStorage.setItem('cloudcc.lastView', v);
}

export function getLastModel(): { model?: string; effort?: string; mode?: string } {
  try { return JSON.parse(localStorage.getItem('cloudcc.chatPrefs') || '{}'); } catch { return {}; }
}
export function setLastModel(p: { model?: string; effort?: string; mode?: string }) {
  localStorage.setItem('cloudcc.chatPrefs', JSON.stringify({ ...getLastModel(), ...p }));
}

// ---- appearance ----
export type BaseTheme = 'graphite' | 'midnight' | 'slate' | 'zinc';
export type AccentName = 'orange' | 'blue' | 'green' | 'violet' | 'rose' | 'amber' | 'teal';
export type UiScale = 'auto' | '0.9' | '1' | '1.1' | '1.25' | '1.4';
export type ChatWidth = 'comfortable' | 'wide' | 'full';

export interface Appearance { base: BaseTheme; accent: AccentName; scale: UiScale; chatWidth: ChatWidth }
export const DEFAULT_APPEARANCE: Appearance = { base: 'graphite', accent: 'orange', scale: 'auto', chatWidth: 'wide' };

type Palette = Record<'bg' | 'panel' | 'surface' | 'raised' | 'hover' | 'line' | 'line2' | 'line3' | 'sunken' | 'deep' | 'chip' | 'field', string>;

export const BASES: Record<BaseTheme, { label: string; palette: Palette }> = {
  graphite: { label: 'Graphite', palette: { bg: '#0C0D0F', panel: '#111316', surface: '#15171A', raised: '#1D2024', hover: '#1A1D21', line: '#26292E', line2: '#2A2E33', line3: '#33373D', sunken: '#121417', deep: '#0A0B0D', chip: '#1F2226', field: '#181A1E' } },
  midnight: { label: 'Midnight', palette: { bg: '#000000', panel: '#08080A', surface: '#0F0F12', raised: '#18181C', hover: '#141417', line: '#1F1F24', line2: '#26262C', line3: '#303037', sunken: '#0A0A0C', deep: '#040405', chip: '#1A1A1F', field: '#121215' } },
  slate: { label: 'Slate', palette: { bg: '#0B1017', panel: '#0F1620', surface: '#131B26', raised: '#1B2533', hover: '#18212D', line: '#223043', line2: '#283548', line3: '#324157', sunken: '#101823', deep: '#080D13', chip: '#1A2431', field: '#141D29' } },
  zinc: { label: 'Zinc', palette: { bg: '#18181B', panel: '#1C1C20', surface: '#222226', raised: '#2C2C31', hover: '#27272B', line: '#34343A', line2: '#3A3A41', line3: '#46464E', sunken: '#1E1E22', deep: '#141417', chip: '#2A2A2F', field: '#232327' } },
};

export const ACCENTS: Record<AccentName, { label: string; color: string }> = {
  orange: { label: 'Orange', color: '#F0883E' },
  blue: { label: 'Blue', color: '#4C9AFF' },
  green: { label: 'Green', color: '#3FB97A' },
  violet: { label: 'Violet', color: '#A371F7' },
  rose: { label: 'Rose', color: '#F2557A' },
  amber: { label: 'Amber', color: '#E3B341' },
  teal: { label: 'Teal', color: '#2DC5B6' },
};

export const SCALES: { value: UiScale; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: '0.9', label: 'Small' },
  { value: '1', label: 'Default' },
  { value: '1.1', label: 'Large' },
  { value: '1.25', label: 'Larger' },
  { value: '1.4', label: 'Largest' },
];

export function getAppearance(): Appearance {
  try { return { ...DEFAULT_APPEARANCE, ...JSON.parse(localStorage.getItem('cloudcc.appearance') || '{}') }; } catch { return DEFAULT_APPEARANCE; }
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number) {
  const x = hexToRgb(a), y = hexToRgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** Auto scale follows the window width, so very large screens are not full of tiny text. */
export function resolvedScale(a: Appearance = getAppearance()): number {
  if (a.scale !== 'auto') return Number(a.scale);
  const w = window.innerWidth;
  return w >= 2600 ? 1.3 : w >= 2100 ? 1.2 : w >= 1700 ? 1.1 : 1;
}

export function applyAppearance(a: Appearance = getAppearance()) {
  const root = document.documentElement.style;
  const pal = BASES[a.base]?.palette ?? BASES.graphite.palette;
  for (const [k, v] of Object.entries(pal)) root.setProperty(`--color-${k}`, v);
  const accent = ACCENTS[a.accent]?.color ?? ACCENTS.orange.color;
  root.setProperty('--color-accent', accent);
  root.setProperty('--color-accent-bg', mix(pal.bg, accent, 0.09));
  root.setProperty('--color-accent-line', mix(pal.bg, accent, 0.35));
  root.setProperty('--accent-ring', `rgba(${hexToRgb(accent).join(',')},0.18)`);
  root.setProperty('--ui-zoom', String(resolvedScale(a)));
  root.setProperty('--chat-width', a.chatWidth === 'comfortable' ? '820px' : a.chatWidth === 'full' ? '100%' : 'clamp(820px, 72%, 1320px)');
}

export function setAppearance(p: Partial<Appearance>) {
  const next = { ...getAppearance(), ...p };
  localStorage.setItem('cloudcc.appearance', JSON.stringify(next));
  applyAppearance(next);
  window.dispatchEvent(new Event('cloudcc:appearance'));
  return next;
}
