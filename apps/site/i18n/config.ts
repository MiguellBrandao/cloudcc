export const locales = ['en', 'pt-PT', 'pt-BR', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh-TW', 'id'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

/** Every locale except English, which lives at the site root. */
export const prefixedLocales = locales.filter((l) => l !== defaultLocale) as Exclude<Locale, 'en'>[];

export const nativeNames: Record<Locale, string> = {
  en: 'English',
  'pt-PT': 'Português (Portugal)',
  'pt-BR': 'Português (Brasil)',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  ja: '日本語',
  ko: '한국어',
  'zh-TW': '繁體中文 (台灣)',
  id: 'Bahasa Indonesia',
};

/**
 * Round flag for each language, from public/flags (circle-flags by HatScripts, MIT, see public/flags/LICENSE.txt).
 * English uses the US flag: it matches the en_US Open Graph locale and the US English the site is written in.
 */
export const flags: Record<Locale, string> = {
  en: '/flags/us.svg',
  'pt-PT': '/flags/pt.svg',
  'pt-BR': '/flags/br.svg',
  es: '/flags/es.svg',
  fr: '/flags/fr.svg',
  de: '/flags/de.svg',
  it: '/flags/it.svg',
  ja: '/flags/jp.svg',
  ko: '/flags/kr.svg',
  'zh-TW': '/flags/tw.svg',
  id: '/flags/id.svg',
};

/** Open Graph locale codes. */
export const ogLocales: Record<Locale, string> = {
  en: 'en_US',
  'pt-PT': 'pt_PT',
  'pt-BR': 'pt_BR',
  es: 'es_ES',
  fr: 'fr_FR',
  de: 'de_DE',
  it: 'it_IT',
  ja: 'ja_JP',
  ko: 'ko_KR',
  'zh-TW': 'zh_TW',
  id: 'id_ID',
};

export const SITE = 'https://cloudcc.dev';
export const GITHUB = 'https://github.com/MiguellBrandao/cloudcc';
/** localStorage key for a language picked by hand in the switcher. */
export const LANG_KEY = 'cloudcc.lang';

export function isLocale(v: string): v is Locale {
  return (locales as readonly string[]).includes(v);
}

/** Pages of the site, as paths without a locale prefix (trailing slash, as exported). */
export const pages = ['/', '/download/', '/docs/'] as const;
export type PagePath = (typeof pages)[number];

/** `/docs/` in `pt-PT` becomes `/pt-PT/docs/`; English stays at the root. */
export function localePath(locale: Locale, path: string): string {
  return locale === defaultLocale ? path : `/${locale}${path}`;
}

/** Strips a locale prefix from a pathname: `/pt-PT/docs/` gives `{ locale: 'pt-PT', path: '/docs/' }`. */
export function splitPath(pathname: string): { locale: Locale; path: string } {
  const seg = pathname.split('/')[1] ?? '';
  if (isLocale(seg) && seg !== defaultLocale) {
    const rest = pathname.slice(seg.length + 1) || '/';
    return { locale: seg, path: rest };
  }
  return { locale: defaultLocale, path: pathname || '/' };
}
