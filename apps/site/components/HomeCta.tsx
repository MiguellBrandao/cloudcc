import Link from 'next/link';
import { BookOpen, Star, Terminal } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { DownloadButton } from '@/components/DownloadButton';
import { GITHUB, type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { DESKTOP_RELEASED } from '@/lib/download';

/** The closing block of the home page: a contained panel with a soft glow, the download and the npx command. */
export function HomeCta({ locale, t }: { locale: Locale; t: Dict }) {
  const docsHref = localePath(locale, '/docs/');
  return (
    <div className="relative isolate overflow-hidden rounded-[28px] border border-[#26292e] bg-panel px-5 py-[clamp(48px,7vw,88px)] sm:px-10">
      {/* Glow and a faint dot grid, faded towards the edges. */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[420px] w-[min(900px,120%)] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(240,136,62,0.22),transparent)]" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_50%_0%,black,transparent_70%)]"
      />

      <div className="mx-auto flex max-w-[680px] flex-col items-center gap-6 text-center">
        <span className="cc-breathe inline-flex h-16 w-16 items-center justify-center rounded-[18px] bg-accent text-ink shadow-[0_16px_50px_rgba(240,136,62,0.35)]" aria-hidden="true">
          <Terminal size={32} strokeWidth={2.4} />
        </span>
        <div className="flex flex-col gap-3.5">
          <h2 className="m-0 text-balance font-display text-[clamp(34px,5.5vw,56px)] font-bold leading-[1.02] tracking-[-0.03em]">{t.cta.title}</h2>
          <p className="m-0 text-balance text-[clamp(16px,2vw,18px)] leading-relaxed text-muted">{t.cta.lead}</p>
        </div>

        <DownloadButton locale={locale} t={t.download} />

        <div className="flex w-full max-w-[440px] flex-col items-center gap-3">
          <div className="flex w-full items-center justify-center gap-3 text-center text-[13px] text-faint">
            <span className="hidden h-px flex-1 bg-line-strong sm:block" aria-hidden="true" />
            <span className="text-balance">{DESKTOP_RELEASED ? t.download.devs : t.download.soonNow}</span>
            <span className="hidden h-px flex-1 bg-line-strong sm:block" aria-hidden="true" />
          </div>
          <div className="flex w-full items-center gap-2 rounded-xl border border-line-strong bg-card py-1.5 pl-4 pr-1.5">
            <code className="min-w-0 flex-1 truncate text-left font-mono text-[15px] text-fg">
              <span className="text-dim">$</span> npx cloudcc
            </code>
            <CopyButton text="npx cloudcc" labels={t.install} />
          </div>
          <p className="m-0 text-[12.5px] text-faint">{t.install.npxHint}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-line pt-6 text-[14px]">
          <Link href={docsHref} className="inline-flex items-center gap-2 text-muted hover:text-accent">
            <BookOpen size={16} aria-hidden="true" /> {t.cta.docs}
          </Link>
          <a href={GITHUB} className="inline-flex items-center gap-2 text-muted hover:text-accent">
            <Star size={16} aria-hidden="true" /> GitHub
          </a>
          <span className="text-faint">{t.download.openSource}</span>
        </div>
      </div>
    </div>
  );
}
