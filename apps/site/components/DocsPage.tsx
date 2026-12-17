import Link from 'next/link';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { Logo } from '@/components/Logo';
import { type Locale, localePath } from '@/i18n/config';
import { getDict, getDocs } from '@/i18n';
import { docIds } from '@/i18n/docs/types';

export function DocsPage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const d = getDocs(locale);
  const home = localePath(locale, '/');
  return (
    <div className="min-h-screen bg-ink text-fg">
      <Header locale={locale} path="/docs/" t={t.nav} />
      <div className="mx-auto flex max-w-[1200px] gap-12 px-6 py-12">
        <aside className="hidden w-52 flex-none lg:block">
          <nav aria-label={d.onThisPage} className="sticky top-24 flex flex-col gap-1 text-sm">
            <div className="mb-2 text-[11px] uppercase tracking-[.08em] text-faint">{d.onThisPage}</div>
            {docIds.map((id) => (
              <a key={id} href={`#${id}`} className="rounded-md px-2 py-1.5 text-muted hover:bg-card hover:text-fg">
                {d.toc[id]}
              </a>
            ))}
          </nav>
        </aside>

        <article className="prose-docs min-w-0 max-w-[760px] flex-1">
          <div className="font-mono text-[13px] text-accent">{d.eyebrow}</div>
          <h1 className="mt-3 font-display text-[clamp(36px,5vw,52px)] font-bold leading-[1.05] tracking-[-0.03em]">{d.title}</h1>
          {d.body}

          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm text-faint">
            <Logo size={24} href={home} />
            <Link href={home} className="text-muted hover:text-accent">{d.backHome}</Link>
          </div>
        </article>
      </div>
      <Footer locale={locale} path="/docs/" t={t} />
    </div>
  );
}
