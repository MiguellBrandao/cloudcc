'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, Star, X } from 'lucide-react';
import { Logo } from './Logo';

const GITHUB = 'https://github.com/MiguellBrandao/cloudcc';
const links = [
  { href: '/#features', label: 'Features' },
  { href: '/#how', label: 'How it works' },
  { href: '/#remote', label: 'Remote access' },
  { href: '/docs', label: 'Docs' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1200px] items-center gap-6 px-6 py-4">
        <Logo />
        <nav className="hidden flex-1 gap-6 text-sm md:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-muted hover:text-accent">
              {l.label}
            </Link>
          ))}
        </nav>
        <span className="flex-1 md:hidden" />
        <a href={GITHUB} className="hidden items-center gap-1.5 text-sm text-muted hover:text-accent md:flex">
          <Star size={15} aria-hidden="true" /> Star on GitHub
        </a>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-line-strong bg-card md:hidden"
        >
          {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-line px-6 pb-4 md:hidden" aria-label="Mobile">
          {[...links, { href: GITHUB, label: 'GitHub' }].map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-3 text-base text-fg border-b border-line last:border-0">
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
