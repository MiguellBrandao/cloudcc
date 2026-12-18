import Link from 'next/link';
import { GITHUB, type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';

export function Footer({ locale, path, t }: { locale: Locale; path: string; t: Dict }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-5 px-6 py-7 text-sm text-faint">
        <div className="flex flex-wrap items-center gap-4">
          <Logo size={24} href={localePath(locale, '/')} />
          <span>{t.footer.legal}</span>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <Link href={localePath(locale, '/download/')} className="text-muted hover:text-accent">{t.nav.download}</Link>
          <Link href={localePath(locale, '/docs/')} className="text-muted hover:text-accent">{t.footer.docs}</Link>
          <a href={GITHUB} className="text-muted hover:text-accent">GitHub</a>
          <a href={`${GITHUB}/releases`} className="text-muted hover:text-accent">{t.footer.changelog}</a>
          <LanguageSwitcher locale={locale} path={path} label={t.nav.language} up showName />
        </div>
      </div>
    </footer>
  );
}
