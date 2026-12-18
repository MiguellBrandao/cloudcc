import type { ReactNode } from 'react';

/** The table of contents: groups of section anchors, in page order. */
export const docGroups = {
  start: ['install', 'first-run', 'sign-in'],
  use: ['home', 'chat', 'terminal', 'files', 'git', 'plugins', 'chrome-artifacts', 'accounts', 'notifications', 'settings'],
  anywhere: ['desktop', 'phone', 'remote'],
  reference: ['service', 'cli', 'config', 'security', 'troubleshooting', 'faq'],
} as const;

export type DocGroup = keyof typeof docGroups;
export type DocId = (typeof docGroups)[DocGroup][number];
export const docGroupIds = Object.keys(docGroups) as DocGroup[];

export type DocsContent = {
  meta: { title: string; description: string };
  eyebrow: string;
  title: string;
  onThisPage: string;
  backHome: string;
  /** Group headings in the table of contents. */
  groups: Record<DocGroup, string>;
  /** Section titles: used in the table of contents and as the h2 of each section. */
  toc: Record<DocId, string>;
  /** The article body: intro paragraph and every section, in order. */
  body: ReactNode;
};
