import type { Metadata } from 'next';
import { DownloadStartPage, downloadStartMetadata } from '@/components/DownloadStartPage';
import type { Locale } from '@/i18n/config';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return downloadStartMetadata(locale as Locale);
}

export default async function DownloadStart({ params }: Props) {
  const { locale } = await params;
  return <DownloadStartPage locale={locale as Locale} />;
}
