import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CloudCC',
    short_name: 'CloudCC',
    description: 'Your own cloud for Claude Code. Open source, runs on your computer.',
    start_url: '/',
    display: 'browser',
    background_color: '#08090A',
    theme_color: '#08090A',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
