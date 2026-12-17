import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en';
import { getLanguagePref, setLanguagePref } from '../lib/prefs';
import { detectLanguage, LANGUAGE_CODES, type LanguageCode } from './languages';

export { LANGUAGES, type LanguageCode } from './languages';

// One lazy chunk per language: locales/<code>/index.ts gathers that language's namespaces.
const bundles = import.meta.glob<{ default: Record<string, Record<string, unknown>> }>(['../locales/*/index.ts', '!../locales/en/index.ts']);

export const NAMESPACES = Object.keys(en) as (keyof typeof en)[];

async function ensureLoaded(code: LanguageCode) {
  if (code === 'en' || i18n.hasResourceBundle(code, 'common')) return;
  const load = bundles[`../locales/${code}/index.ts`];
  if (!load) return;
  const mod = await load();
  for (const [ns, data] of Object.entries(mod.default)) i18n.addResourceBundle(code, ns, data, true, true);
}

/** The language to use: the saved choice, else the browser's. */
export function resolveLanguage(): LanguageCode {
  const saved = getLanguagePref();
  return saved !== 'auto' && LANGUAGE_CODES.includes(saved) ? (saved as LanguageCode) : detectLanguage();
}

/** Loads and switches to the language from the prefs (call after changing them). */
export async function applyLanguage() {
  const code = resolveLanguage();
  try { await ensureLoaded(code); } catch { /* offline or a missing chunk: stay on English strings */ }
  await i18n.changeLanguage(code);
}

/** Saves the choice ('auto' or a code) and switches to it at once, without a reload. */
export async function setLanguage(code: 'auto' | LanguageCode) {
  setLanguagePref(code);
  await applyLanguage();
}

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

export async function initI18n() {
  await i18n.use(initReactI18next).init({
    resources: { en },
    lng: 'en',
    fallbackLng: 'en',
    supportedLngs: LANGUAGE_CODES as string[],
    load: 'currentOnly',
    ns: NAMESPACES,
    defaultNS: 'common',
    partialBundledLanguages: true,
    interpolation: { escapeValue: false }, // React escapes
    returnNull: false,
    react: { useSuspense: false },
  });
  await applyLanguage();
}

/** The active language as a BCP 47 tag for Intl and toLocale* calls. */
export function locale(): string {
  return i18n.resolvedLanguage || i18n.language || 'en';
}

export default i18n;
