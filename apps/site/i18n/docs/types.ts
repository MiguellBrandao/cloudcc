import type { ReactNode } from 'react';

export const docIds = ['install', 'desktop', 'first-run', 'onboarding', 'using', 'remote', 'service', 'cli', 'security', 'troubleshooting', 'faq'] as const;
export type DocId = (typeof docIds)[number];

export type DocsContent = {
  meta: { title: string; description: string };
  eyebrow: string;
  title: string;
  onThisPage: string;
  backHome: string;
  toc: Record<DocId, string>;
  /** The article body: intro paragraph and every section, in order. */
  body: ReactNode;
};
