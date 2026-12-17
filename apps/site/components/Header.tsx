'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, Star, X } from 'lucide-react';
import { GITHUB, type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';

export function Header({ locale, path, t }: { locale: Locale; path: string; t: Dict['nav'] }) {
  const [open, setOpen] = useState(false);
  const home = localePath(locale, '/');
  const links = [
    { href: `${home}#features`, label: t.features },
    { href: `${home}#how`, label: t.how },
    { href: `${home}#remote`, label: t.remote },
    { href: localePath(locale, '/download/'), label: t.download },
    { href: localePath(locale, '/docs/'), label: t.docs },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1200px] items-center gap-6 px-6 py-4">
        <Logo href={home} />
        <nav className="hidden flex-1 gap-6 text-sm md:flex" aria-label={t.main}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap text-muted hover:text-accent">
              {l.label}
            </Link>
          ))}
        </nav>
        <span className="flex-1 md:hidden" />
        <a href={GITHUB} className="hidden items-center gap-1.5 whitespace-nowrap text-sm text-muted hover:text-accent lg:flex">
          <Star size={15} aria-hidden="true" /> {t.star}
        </a>
        <LanguageSwitcher locale={locale} path={path} label={t.language} className="hidden md:block" />
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? t.closeMenu : t.openMenu}
          aria-expanded={open}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-line-strong bg-card md:hidden"
        >
          {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-line px-6 pb-4 md:hidden" aria-label={t.mobile}>
          {[...links, { href: GITHUB, label: 'GitHub' }].map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-3 text-base text-fg border-b border-line">
              {l.label}
            </a>
          ))}
          <LanguageSwitcher locale={locale} path={path} label={t.language} className="pt-4" />
        </nav>
      )}
    </header>
  );
}
