'use client';

import { useEffect, useState } from 'react';
import { LANG_KEY, type Locale, isLocale, localePath, splitPath } from '@/i18n/config';
import { notFoundText } from '@/i18n/notFound';

/** GitHub Pages serves one 404.html for every path, so the language comes from the URL, then the saved choice. */
export function NotFoundView() {
  const [locale, setLocale] = useState<Locale>('en');
  useEffect(() => {
    let l = splitPath(location.pathname).locale;
    if (l === 'en') {
      try {
        const saved = localStorage.getItem(LANG_KEY);
        if (saved && isLocale(saved)) l = saved;
      } catch {}
    }
    setLocale(l);
    document.documentElement.lang = l;
    document.title = `404 · ${notFoundText[l].title} · CloudCC`;
  }, []);
  const t = notFoundText[locale];
  return (
    <main className="mx-auto flex min-h-screen max-w-[640px] flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="font-mono text-[13px] text-accent">404</div>
      <h1 className="m-0 font-display text-[clamp(36px,6vw,56px)] font-bold leading-[1.05] tracking-[-0.03em]">{t.title}</h1>
      <p className="m-0 text-lg text-muted">{t.body}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <a href={localePath(locale, '/')} className="inline-flex min-h-12 items-center rounded-[10px] bg-fg px-5 text-[15px] font-semibold text-ink hover:bg-white">
          {t.home}
        </a>
        <a href={localePath(locale, '/docs/')} className="inline-flex min-h-12 items-center rounded-[10px] border border-line-strong px-5 text-[15px] font-semibold text-fg hover:border-accent">
          {t.docs}
        </a>
      </div>
    </main>
  );
}
