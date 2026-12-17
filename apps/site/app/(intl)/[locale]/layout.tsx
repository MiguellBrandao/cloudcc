import type { Viewport } from 'next';
import { notFound } from 'next/navigation';
import { isLocale, prefixedLocales } from '@/i18n/config';
import { fontVars } from '@/lib/fonts';
import '../../globals.css';

export const dynamicParams = false;
export const generateStaticParams = () => prefixedLocales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: '#08090A', width: 'device-width', initialScale: 1 };

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} className={fontVars}>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
