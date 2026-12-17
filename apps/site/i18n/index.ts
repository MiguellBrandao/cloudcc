import type { Locale } from './config';
import type { Dict } from './dict/en';
import type { DocsContent } from './docs/types';
import en from './dict/en';
import ptPT from './dict/pt-PT';
import ptBR from './dict/pt-BR';
import es from './dict/es';
import fr from './dict/fr';
import de from './dict/de';
import it from './dict/it';
import ja from './dict/ja';
import ko from './dict/ko';
import zhTW from './dict/zh-TW';
import id from './dict/id';
import docsEn from './docs/en';
import docsPtPT from './docs/pt-PT';
import docsPtBR from './docs/pt-BR';
import docsEs from './docs/es';
import docsFr from './docs/fr';
import docsDe from './docs/de';
import docsIt from './docs/it';
import docsJa from './docs/ja';
import docsKo from './docs/ko';
import docsZhTW from './docs/zh-TW';
import docsId from './docs/id';

const dicts: Record<Locale, Dict> = { en, 'pt-PT': ptPT, 'pt-BR': ptBR, es, fr, de, it, ja, ko, 'zh-TW': zhTW, id };
const docs: Record<Locale, DocsContent> = {
  en: docsEn,
  'pt-PT': docsPtPT,
  'pt-BR': docsPtBR,
  es: docsEs,
  fr: docsFr,
  de: docsDe,
  it: docsIt,
  ja: docsJa,
  ko: docsKo,
  'zh-TW': docsZhTW,
  id: docsId,
};

export const getDict = (locale: Locale): Dict => dicts[locale];
export const getDocs = (locale: Locale): DocsContent => docs[locale];
export type { Dict, DocsContent };
