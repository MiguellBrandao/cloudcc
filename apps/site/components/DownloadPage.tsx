import { ArrowUpRight, Check, Plus, Rss, Terminal } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { DownloadHero, ReleaseArt, WhatsNewLink } from '@/components/DownloadHero';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { GITHUB, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n';
import { DESKTOP_RELEASED, RELEASES_FEED } from '@/lib/download';

/** A small phone with CloudCC added to its home screen. */
function PhoneArt() {
  return (
    <div className="relative h-[96px] w-[58px] rounded-[15px] border-2 border-line-strong bg-ink p-[5px] shadow-[0_14px_40px_rgba(0,0,0,0.45)]" aria-hidden="true">
      <span className="absolute left-1/2 top-[5px] h-[5px] w-[18px] -translate-x-1/2 rounded-full bg-line-strong" />
      <div className="grid h-full grid-cols-3 content-center gap-[5px] rounded-[10px] bg-panel px-[5px]">
        {Array.from({ length: 9 }, (_, i) =>
          i === 4 ? (
            <span key={i} className="flex aspect-square items-center justify-center rounded-[4px] bg-accent text-ink shadow-[0_0_14px_rgba(240,136,62,0.6)]">
              <Terminal size={8} strokeWidth={3} />
            </span>
          ) : (
            <span key={i} className="aspect-square rounded-[4px] bg-raised" />
          ),
        )}
      </div>
      <span className="absolute -right-2.5 -top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-fg text-ink">
        <Plus size={13} strokeWidth={3} />
      </span>
    </div>
  );
}

/** A tiny terminal window running the command. */
function TerminalArt({ copy }: { copy: { copy: string; copied: string; copyCommand: string } }) {
  return (
    <div className="w-full max-w-[290px] overflow-hidden rounded-xl border border-line-strong bg-ink shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
      <div className="flex items-center gap-1.5 border-b border-line px-3 py-2" aria-hidden="true">
        <span className="h-2 w-2 rounded-full bg-line-strong" />
        <span className="h-2 w-2 rounded-full bg-line-strong" />
        <span className="h-2 w-2 rounded-full bg-line-strong" />
      </div>
      <div className="flex items-center gap-2 py-1.5 pl-3.5 pr-1.5 font-mono text-[14px]">
        <span className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap"><span className="text-accent">$</span> npx cloudcc</span>
        <CopyButton text="npx cloudcc" labels={copy} className="h-8 px-2" />
      </div>
    </div>
  );
}

function Way({ art, title, children }: { art: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 px-7 py-8 max-md:gap-3.5 max-md:px-5 max-md:py-7">
      <div className="flex items-center md:h-[104px]">{art}</div>
      <h3 className="m-0 font-display text-[19px] font-bold tracking-[-0.01em]">{title}</h3>
      {children}
    </div>
  );
}

export function DownloadPage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const d = t.download;
  const copy = { copy: t.install.copy, copied: t.install.copied, copyCommand: t.install.copyCommand };

  return (
    <div className="min-h-screen overflow-x-clip bg-ink text-fg">
      <Header locale={locale} path="/download/" t={t.nav} />

      <DownloadHero t={d} install={t.install} locale={locale} />

      <section aria-labelledby="more-ways" className="mx-auto flex max-w-[1100px] flex-col gap-7 px-6 pb-24">
        <div className="flex items-center gap-4">
          <span className="h-px flex-1 bg-[linear-gradient(90deg,transparent,var(--color-line-strong))]" aria-hidden="true" />
          <h2 id="more-ways" className="m-0 text-center font-mono text-xs uppercase tracking-[0.14em] text-faint">{d.moreTitle}</h2>
          <span className="h-px flex-1 bg-[linear-gradient(270deg,transparent,var(--color-line-strong))]" aria-hidden="true" />
        </div>

        <div
          className={`relative grid overflow-hidden rounded-3xl border border-line bg-[radial-gradient(120%_90%_at_50%_0%,rgba(240,136,62,0.06),transparent_60%),linear-gradient(180deg,#0f1113,#0b0c0e)] max-md:divide-y max-md:divide-line md:divide-x md:divide-line ${DESKTOP_RELEASED ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}
        >
          <Way art={<PhoneArt />} title={d.phoneTitle}>
            <p className="m-0 text-[14px] leading-relaxed text-muted">{d.phoneBody}</p>
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px] text-faint">
              {[d.phoneIos, d.phoneAndroid].map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <Check size={14} className="mt-0.5 flex-none text-ok" aria-hidden="true" /> {s}
                </li>
              ))}
            </ul>
          </Way>

          {DESKTOP_RELEASED && (
            <Way art={<TerminalArt copy={copy} />} title={d.terminalTitle}>
              <p className="m-0 text-[14px] leading-relaxed text-muted">{d.terminalBody}</p>
            </Way>
          )}

          <Way art={<ReleaseArt t={d} />} title={d.notifyTitle}>
            <p className="m-0 text-[14px] leading-relaxed text-muted">{d.notifyBody}</p>
            <div className="mt-auto flex flex-col gap-2 pt-1 text-[13px]">
              {DESKTOP_RELEASED && <WhatsNewLink t={d} className="font-medium text-accent" />}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-muted">
                <a href={GITHUB} className="inline-flex items-center gap-1 hover:text-fg">
                  {d.watchCta} <ArrowUpRight size={13} aria-hidden="true" />
                </a>
                <a href={RELEASES_FEED} className="inline-flex items-center gap-1 hover:text-fg">
                  <Rss size={13} aria-hidden="true" /> {d.rssCta}
                </a>
              </div>
            </div>
          </Way>
        </div>

        <p className="m-0 text-center font-mono text-xs text-dim">{d.openSource}</p>
      </section>

      <Footer locale={locale} path="/download/" t={t} />
    </div>
  );
}
