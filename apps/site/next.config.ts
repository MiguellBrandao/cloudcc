import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  // One 404 page for the whole site: it has two root layouts, English at `/` and `/[locale]` for the rest.
  experimental: { globalNotFound: true },
};

export default nextConfig;
