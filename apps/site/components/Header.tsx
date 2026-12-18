'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Download, Menu, Star, X } from 'lucide-react';
import { GITHUB, type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { DESKTOP_RELEASED } from '@/lib/download';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';

export function Header({ locale, path, t }: { locale: Locale; path: string; t: Dict['nav'] }) {
  const [open, setOpen] = useState(false);
  const home = localePath(locale, '/');
  const download = localePath(locale, '/download/');
  // The header button starts the download for this computer; phones and unknown systems land on /download/.
  const start = DESKTOP_RELEASED ? localePath(locale, '/download/start/') : download;
  const links = [
    { href: `${home}#features`, label: t.features },
    { href: `${home}#how`, label: t.how },
    { href: `${home}#remote`, label: t.remote },
    { href: localePath(locale, '/docs/'), label: t.docs },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] items-center gap-6 px-6 py-3.5 max-md:gap-2.5 max-md:px-4">
        <Logo href={home} />
        <nav className="hidden flex-1 gap-6 text-sm md:flex" aria-label={t.main}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap text-muted hover:text-accent">
              {l.label}
            </Link>
          ))}
        </nav>
        <span className="flex-1 md:hidden" />
        <div className="flex items-center gap-2 md:gap-3">
          <a href={GITHUB} className="hidden items-center gap-1.5 whitespace-nowrap px-1 text-sm text-muted hover:text-accent xl:flex">
            <Star size={15} aria-hidden="true" /> {t.star}
          </a>
          <LanguageSwitcher locale={locale} path={path} label={t.language} className="hidden md:block" />
          <Link
            href={start}
            aria-current={path === '/download/' ? 'page' : undefined}
            className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-[10px] bg-accent px-4 text-sm font-semibold text-ink shadow-[0_6px_24px_rgba(240,136,62,0.22)] hover:bg-[#f59a55] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-md:px-3"
          >
            <Download size={16} aria-hidden="true" /> {t.download}
          </Link>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label={open ? t.closeMenu : t.openMenu}
            aria-expanded={open}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-line-strong bg-card md:hidden"
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="max-h-[calc(100dvh-70px)] overflow-y-auto border-t border-line px-5 pb-6 md:hidden" aria-label={t.mobile}>
          {[...links, { href: download, label: t.download }, { href: GITHUB, label: 'GitHub' }].map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block border-b border-line py-3 text-base text-fg">
              {l.label}
            </a>
          ))}
          <LanguageSwitcher locale={locale} path={path} label={t.language} variant="grid" className="pt-5" />
        </nav>
      )}
    </header>
  );
}
