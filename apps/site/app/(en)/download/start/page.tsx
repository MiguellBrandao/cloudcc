import type { Metadata } from 'next';
import { DownloadStartPage, downloadStartMetadata } from '@/components/DownloadStartPage';

export const metadata: Metadata = downloadStartMetadata('en');

export default function DownloadStart() {
  return <DownloadStartPage locale="en" />;
}
