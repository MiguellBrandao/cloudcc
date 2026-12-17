import type { Metadata } from 'next';
import { DownloadPage } from '@/components/DownloadPage';
import { getDict } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { pageMetadata } from '@/i18n/metadata';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale as Locale, '/download/', getDict(locale as Locale).download.meta);
}

export default async function Download({ params }: Props) {
  const { locale } = await params;
  return <DownloadPage locale={locale as Locale} />;
}
