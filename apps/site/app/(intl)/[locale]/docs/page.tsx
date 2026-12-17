import type { Metadata } from 'next';
import { DocsPage } from '@/components/DocsPage';
import { getDocs } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { pageMetadata } from '@/i18n/metadata';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale as Locale, '/docs/', getDocs(locale as Locale).meta);
}

export default async function Docs({ params }: Props) {
  const { locale } = await params;
  return <DocsPage locale={locale as Locale} />;
}
