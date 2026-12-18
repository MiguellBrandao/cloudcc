import type { Metadata } from 'next';
import { DownloadStart } from '@/components/DownloadStart';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { type Locale, localePath } from '@/i18n/config';
import { getDict } from '@/i18n';
import { pageMetadata } from '@/i18n/metadata';

/** The "Downloading" page is a step, not a page to find: canonical to /download/ and kept out of search results. */
export function downloadStartMetadata(locale: Locale): Metadata {
  const base = pageMetadata(locale, '/download/', getDict(locale).download.startMeta);
  return { ...base, alternates: { canonical: localePath(locale, '/download/') }, robots: { index: false, follow: true } };
}

export function DownloadStartPage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-ink text-fg">
      <Header locale={locale} path="/download/" t={t.nav} />
      <main className="flex-1">
        <DownloadStart locale={locale} t={t.download} install={t.install} />
      </main>
      <Footer locale={locale} path="/download/" t={t} />
    </div>
  );
}
