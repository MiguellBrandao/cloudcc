import type { Metadata } from 'next';
import { type Locale, type PagePath, SITE, localePath, locales, ogLocales } from './config';
import { getDict } from './index';

/** hreflang alternates for one page, plus x-default pointing at English. */
export function languageAlternates(path: PagePath): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of locales) out[l] = localePath(l, path);
  out['x-default'] = path;
  return out;
}

/** Shared metadata for a page in a locale: canonical, hreflang, Open Graph and Twitter. */
export function pageMetadata(locale: Locale, path: PagePath, page?: { title: string; description: string }): Metadata {
  const d = getDict(locale);
  const fullTitle = page ? `${page.title} · CloudCC` : d.meta.title;
  const description = page?.description ?? d.meta.description;
  const url = `${SITE}${localePath(locale, path)}`;
  return {
    metadataBase: new URL(SITE),
    title: page ? { absolute: fullTitle } : { absolute: d.meta.title },
    description,
    keywords: d.meta.keywords,
    applicationName: 'CloudCC',
    authors: [{ name: 'CloudCC contributors' }],
    alternates: { canonical: localePath(locale, path), languages: languageAlternates(path) },
    openGraph: {
      type: 'website',
      url,
      siteName: 'CloudCC',
      title: fullTitle,
      description,
      locale: ogLocales[locale],
      alternateLocale: locales.filter((l) => l !== locale).map((l) => ogLocales[l]),
      images: [{ url: `/og/${locale}.jpg`, width: 1200, height: 630, alt: d.meta.title, type: 'image/jpeg' }],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [`/og/${locale}.jpg`] },
    robots: { index: true, follow: true },
  };
}
