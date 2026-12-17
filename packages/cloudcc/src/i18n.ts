// Terminal messages in the user's language. No dependencies: the catalogs are bundled by tsup.
import { stripVTControlCharacters } from 'node:util';
import { en, type CliKey } from './locales/cli/en.js';
import { ptPT } from './locales/cli/pt-PT.js';
import { ptBR } from './locales/cli/pt-BR.js';
import { es } from './locales/cli/es.js';
import { fr } from './locales/cli/fr.js';
import { de } from './locales/cli/de.js';
import { it } from './locales/cli/it.js';
import { ja } from './locales/cli/ja.js';
import { ko } from './locales/cli/ko.js';
import { zhTW } from './locales/cli/zh-TW.js';
import { id } from './locales/cli/id.js';

export const LANGS = ['en', 'pt-PT', 'pt-BR', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh-TW', 'id'] as const;
export type Lang = (typeof LANGS)[number];

const catalogs: Record<Lang, Record<CliKey, string>> = {
  en,
  'pt-PT': ptPT,
  'pt-BR': ptBR,
  es,
  fr,
  de,
  it,
  ja,
  ko,
  'zh-TW': zhTW,
  id,
};

/** Maps a locale such as `pt_BR.UTF-8`, `zh-Hant-TW` or `in` to a supported language. */
export function normalizeLang(raw: string | undefined): Lang | undefined {
  if (!raw) return undefined;
  const tag = raw.trim().split(/[.@]/)[0].replace(/_/g, '-');
  if (!tag || /^(c|posix)$/i.test(tag)) return undefined;
  const [base, ...rest] = tag.toLowerCase().split('-');
  if (base === 'pt') return rest.includes('br') ? 'pt-BR' : 'pt-PT';
  if (base === 'zh') return 'zh-TW';
  if (base === 'in' || base === 'id') return 'id';
  return (LANGS as readonly string[]).includes(base) ? (base as Lang) : 'en';
}

function argLang(argv: string[]): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') break;
    if (a === '--lang') return argv[i + 1];
    if (a.startsWith('--lang=')) return a.slice('--lang='.length);
  }
  return undefined;
}

/** Order: `--lang`, `CLOUDCC_LANG`, `LC_ALL`, `LC_MESSAGES`, `LANG`, then the OS locale. */
export function detectLang(argv = process.argv.slice(2), env = process.env): Lang {
  const sources = [argLang(argv), env.CLOUDCC_LANG, env.LC_ALL, env.LC_MESSAGES, env.LANG];
  for (const s of sources) {
    const l = normalizeLang(s);
    if (l) return l;
  }
  try {
    return normalizeLang(Intl.DateTimeFormat().resolvedOptions().locale) ?? 'en';
  } catch {
    return 'en';
  }
}

export const lang: Lang = detectLang();

export function t(key: CliKey, params?: Record<string, string | number>): string {
  const s = catalogs[lang][key] ?? en[key];
  return params ? s.replace(/\{\{(\w+)\}\}/g, (m, k: string) => (k in params ? String(params[k]) : m)) : s;
}

function wide(cp: number) {
  return (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0x303e) ||
    (cp >= 0x3041 && cp <= 0x33ff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0xa000 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe4f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x20000 && cp <= 0x3fffd)
  );
}

/** Columns a string takes in a terminal: CJK characters count twice, colors not at all. */
export function displayWidth(str: string): number {
  let w = 0;
  for (const ch of stripVTControlCharacters(str)) w += wide(ch.codePointAt(0)!) ? 2 : 1;
  return w;
}

export function padEnd(str: string, width: number): string {
  return str + ' '.repeat(Math.max(0, width - displayWidth(str)));
}
