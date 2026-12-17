import type { Viewport } from 'next';
import { fontVars } from '@/lib/fonts';
import { redirectScript } from '@/lib/redirect';
import '../globals.css';

export const viewport: Viewport = { themeColor: '#08090A', width: 'device-width', initialScale: 1 };

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: redirectScript }} />
      </head>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
