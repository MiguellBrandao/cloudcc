import type { Metadata, Viewport } from 'next';
import { Inter, Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk', weight: ['500', '600', '700'] });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono', weight: ['400', '500', '700'] });

const title = 'CloudCC — your own cloud for Claude Code';
const description =
  'Open source web UI for Claude Code that runs on your computer. Open your projects, chats, live sessions, shell, files and git from your phone, laptop or your own domain. One command: npx cloudcc.';

export const metadata: Metadata = {
  metadataBase: new URL('https://cloudcc.dev'),
  title: { default: title, template: '%s · CloudCC' },
  description,
  keywords: ['Claude Code', 'Claude Code web UI', 'Claude Code mobile', 'remote Claude Code', 'self-hosted', 'AI coding agent', 'terminal', 'cloudcc'],
  applicationName: 'CloudCC',
  authors: [{ name: 'CloudCC contributors' }],
  alternates: { canonical: '/' },
  openGraph: { type: 'website', url: 'https://cloudcc.dev', siteName: 'CloudCC', title, description },
  twitter: { card: 'summary_large_image', title, description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: '#08090A', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable} ${mono.variable}`}>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
