import type { Metadata, Viewport } from 'next';
import { NotFoundView } from '@/components/NotFoundView';
import { fontVars } from '@/lib/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: '404 · Page not found · CloudCC',
  robots: { index: false, follow: true },
};
export const viewport: Viewport = { themeColor: '#08090A', width: 'device-width', initialScale: 1 };

export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVars}>
      <body className="font-sans antialiased min-h-screen bg-ink text-fg">
        <NotFoundView />
      </body>
    </html>
  );
}
