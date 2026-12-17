import type { Metadata } from 'next';
import { DownloadPage } from '@/components/DownloadPage';
import { getDict } from '@/i18n';
import { pageMetadata } from '@/i18n/metadata';

export const metadata: Metadata = pageMetadata('en', '/download/', getDict('en').download.meta);

export default function Download() {
  return <DownloadPage locale="en" />;
}
