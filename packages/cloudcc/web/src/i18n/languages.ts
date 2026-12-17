// The languages CloudCC ships. `en` is the source; the others live in locales/<code>/ and load on demand.
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'pt-PT', name: 'Português (Portugal)' },
  { code: 'pt-BR', name: 'Português (Brasil)' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'it', name: 'Italiano' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
  { code: 'zh-TW', name: '繁體中文 (台灣)' },
  { code: 'id', name: 'Bahasa Indonesia' },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]['code'];
export const LANGUAGE_CODES: readonly string[] = LANGUAGES.map((l) => l.code);

/** Maps one BCP 47 tag (from navigator.languages) to a shipped language, or undefined. */
export function matchLanguage(tag: string): LanguageCode | undefined {
  const t = tag.trim().replace(/_/g, '-').toLowerCase();
  if (!t) return undefined;
  const [base, ...rest] = t.split('-');
  if (base === 'pt') return rest[0] === 'br' ? 'pt-BR' : 'pt-PT';
  if (base === 'zh') return 'zh-TW'; // zh-TW, zh-HK, zh-Hant*, and any other Chinese: the only Chinese we ship
  if (base === 'in' || base === 'id') return 'id';
  return LANGUAGES.find((l) => l.code === base)?.code;
}

/** The first shipped language in the browser's list, else English. */
export function detectLanguage(tags: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language]): LanguageCode {
  for (const tag of tags) {
    const m = matchLanguage(tag);
    if (m) return m;
  }
  return 'en';
}
