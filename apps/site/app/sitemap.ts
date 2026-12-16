import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://cloudcc.dev/', changeFrequency: 'weekly', priority: 1 },
    { url: 'https://cloudcc.dev/docs', changeFrequency: 'weekly', priority: 0.8 },
  ];
}
