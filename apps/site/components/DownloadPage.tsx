import { Bell, Check, Eye, Rss, Smartphone, Terminal } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { DownloadHero, ReleaseLink } from '@/components/DownloadHero';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { GITHUB, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n';
import { DESKTOP_RELEASED, RELEASES_FEED } from '@/lib/download';

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-panel p-6">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-line-strong bg-raised text-accent">{icon}</span>
        <h2 className="m-0 font-display text-[19px] font-bold tracking-[-0.01em]">{title}</h2>
      </div>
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

      <DownloadHero t={d} install={t.install} />

      <div className="mx-auto flex max-w-[1040px] flex-col gap-4 px-6 pb-28">
        <div className={`grid gap-4 ${DESKTOP_RELEASED ? 'md:grid-cols-2' : ''}`}>
          <Card icon={<Smartphone size={18} aria-hidden="true" />} title={d.phoneTitle}>
            <p className="m-0 text-[14px] leading-relaxed text-muted">{d.phoneBody}</p>
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px] text-faint">
              {[d.phoneIos, d.phoneAndroid].map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <Check size={14} className="mt-0.5 flex-none text-ok" aria-hidden="true" /> {s}
                </li>
              ))}
            </ul>
          </Card>
          {DESKTOP_RELEASED && (
            <Card icon={<Terminal size={18} aria-hidden="true" />} title={d.terminalTitle}>
              <p className="m-0 text-[14px] leading-relaxed text-muted">{d.terminalBody}</p>
              <div className="mt-auto flex items-center gap-2 rounded-xl border border-line-strong bg-ink py-1.5 pl-4 pr-1.5 font-mono text-[14px]">
                <span className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap"><span className="text-dim">$</span> npx cloudcc</span>
                <CopyButton text="npx cloudcc" labels={copy} className="h-9" />
              </div>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-5 rounded-2xl border border-line bg-panel p-6 md:flex-row md:items-center md:gap-8">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-line-strong bg-raised text-accent">
                <Bell size={18} aria-hidden="true" />
              </span>
              <h2 className="m-0 font-display text-[19px] font-bold tracking-[-0.01em]">{d.notifyTitle}</h2>
            </div>
            <p className="m-0 text-[14px] leading-relaxed text-muted">{d.notifyBody}</p>
            {DESKTOP_RELEASED && <ReleaseLink t={d} className="flex-wrap font-mono text-xs" />}
          </div>
          <div className="flex flex-none flex-wrap gap-2 max-sm:flex-col">
            <a
              href={GITHUB}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-raised px-3.5 text-[14px] font-medium text-fg hover:border-accent"
            >
              <Eye size={15} aria-hidden="true" /> {d.watchCta}
            </a>
            <a
              href={RELEASES_FEED}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-line-strong px-3.5 text-[14px] font-medium text-muted hover:border-accent hover:text-fg"
            >
              <Rss size={15} aria-hidden="true" /> {d.rssCta}
            </a>
          </div>
        </div>

        <p className="m-0 pt-2 text-center font-mono text-xs text-dim">{d.openSource}</p>
      </div>

      <Footer locale={locale} path="/download/" t={t} />
    </div>
  );
}
