import type { Metadata } from 'next';
import { HomePage } from '@/components/HomePage';
import { pageMetadata } from '@/i18n/metadata';

export const metadata: Metadata = pageMetadata('en', '/');

export default function Home() {
  return <HomePage locale="en" />;
}
