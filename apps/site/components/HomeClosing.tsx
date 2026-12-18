import Link from 'next/link';
import { BookOpen, Star } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { DownloadButton } from '@/components/DownloadButton';
import { GITHUB, type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { DESKTOP_RELEASED } from '@/lib/download';

/** The end of the home page: one strong download, the npx command for developers, and where to read more. */
export function HomeClosing({ locale, t }: { locale: Locale; t: Dict }) {
  return (
    <section className="relative isolate overflow-hidden px-6 pb-[clamp(96px,12vw,160px)] pt-[clamp(96px,12vw,150px)]">
      {/* light rising from below the fold, full width */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[85%] bg-[radial-gradient(55%_70%_at_50%_100%,rgba(240,136,62,0.22),transparent_70%)]" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-70 [background-image:radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_70%_at_50%_70%,black,transparent)]"
      />

      <div className="cc-reveal mx-auto flex max-w-[720px] flex-col items-center gap-7 text-center">
        <svg viewBox="0 0 32 32" width={72} height={72} aria-hidden="true" className="cc-breathe rounded-[20px] shadow-[0_18px_60px_rgba(240,136,62,0.35)]">
          <rect width="32" height="32" rx="8" fill="#F0883E" />
          <g fill="none" stroke="#08090A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m8 21 6-5-6-5" />
            <path d="M16 23h8" />
          </g>
        </svg>
        <div className="flex flex-col gap-4">
          <h2 className="m-0 text-balance font-display text-[clamp(38px,6vw,72px)] font-bold leading-[1] tracking-[-0.04em]">{t.cta.title}</h2>
          <p className="m-0 text-balance text-[clamp(16px,2vw,19px)] leading-relaxed text-muted">{t.cta.lead}</p>
        </div>

        <DownloadButton locale={locale} t={t.download} />

        <div className="flex w-full max-w-[440px] flex-col items-center gap-3">
          <div className="flex w-full items-center justify-center gap-3 text-center text-[13px] text-faint">
            <span className="hidden h-px flex-1 bg-line-strong sm:block" aria-hidden="true" />
            <span className="text-balance">{DESKTOP_RELEASED ? t.download.devs : t.download.soonNow}</span>
            <span className="hidden h-px flex-1 bg-line-strong sm:block" aria-hidden="true" />
          </div>
          <div className="flex w-full items-center gap-2 rounded-xl border border-line-strong bg-card/80 py-1.5 pl-4 pr-1.5 backdrop-blur">
            <code className="min-w-0 flex-1 truncate text-left font-mono text-[15px] text-fg">
              <span className="text-dim">$</span> npx cloudcc
            </code>
            <CopyButton text="npx cloudcc" labels={t.install} />
          </div>
          <p className="m-0 text-[12.5px] text-faint">{t.install.npxHint}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-[14px]">
          <Link href={localePath(locale, '/docs/')} className="inline-flex items-center gap-2 text-muted hover:text-accent">
            <BookOpen size={16} aria-hidden="true" /> {t.cta.docs}
          </Link>
          <a href={GITHUB} className="inline-flex items-center gap-2 text-muted hover:text-accent">
            <Star size={16} aria-hidden="true" /> GitHub
          </a>
          <span className="text-faint">{t.download.openSource}</span>
        </div>
      </div>
    </section>
  );
}
