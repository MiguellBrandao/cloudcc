import type { MetadataRoute } from 'next';
import { SITE, localePath, locales, pages } from '@/i18n/config';
import { languageAlternates } from '@/i18n/metadata';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.flatMap((path) => {
    const languages = Object.fromEntries(Object.entries(languageAlternates(path)).map(([k, v]) => [k, `${SITE}${v}`]));
    return locales.map((l) => ({
      url: `${SITE}${localePath(l, path)}`,
      changeFrequency: 'weekly' as const,
      priority: path === '/' ? 1 : 0.8,
      alternates: { languages },
    }));
  });
}
