import type { Metadata } from 'next';
import { DocsPage } from '@/components/DocsPage';
import { getDocs } from '@/i18n';
import { pageMetadata } from '@/i18n/metadata';

export const metadata: Metadata = pageMetadata('en', '/docs/', getDocs('en').meta);

export default function Docs() {
  return <DocsPage locale="en" />;
}
