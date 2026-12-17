import type { Metadata } from 'next';
import { HomePage } from '@/components/HomePage';
import type { Locale } from '@/i18n/config';
import { pageMetadata } from '@/i18n/metadata';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale as Locale, '/');
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  return <HomePage locale={locale as Locale} />;
}
