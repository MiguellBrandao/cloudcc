import { Download, ExternalLink } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { DownloadButton } from '@/components/DownloadButton';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { InstallBox } from '@/components/InstallBox';
import { OsIcon } from '@/components/OsIcon';
import { type Locale } from '@/i18n/config';
import { getDict } from '@/i18n';
import { BUILDS, DESKTOP_RELEASED, type DesktopOs, OS_NAMES, RELEASES_PAGE, buildUrl, getBuild } from '@/lib/download';

const APPIMAGE = getBuild('linux-appimage').file;
const DEB = getBuild('linux-deb').file;
const LINUX_APPIMAGE = `chmod +x ${APPIMAGE}\n./${APPIMAGE}`;
const LINUX_DEB = `sudo apt install ./${DEB}`;

function Command({ text, labels }: { text: string; labels: { copy: string; copied: string; copyCommand: string } }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-line-strong bg-ink py-2 pl-3.5 pr-2 font-mono text-[12.5px] leading-[1.7]">
      <pre className="m-0 min-w-0 flex-1 overflow-x-auto whitespace-pre py-1">{text}</pre>
      <CopyButton text={text} labels={labels} className="h-8 px-2" />
    </div>
  );
}

export function DownloadPage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const d = t.download;
  const copy = { copy: t.install.copy, copied: t.install.copied, copyCommand: t.install.copyCommand };
  const groups: DesktopOs[] = ['mac', 'win', 'linux'];

  return (
    <div className="min-h-screen bg-ink text-fg">
      <Header locale={locale} path="/download/" t={t.nav} />

      <section className="mx-auto flex max-w-[1200px] flex-col items-center gap-6 px-6 pb-16 pt-[clamp(56px,9vw,96px)] text-center">
        <div className="font-mono text-[13px] text-accent">{d.eyebrow}</div>
        <h1 className="m-0 max-w-[900px] font-display text-[clamp(40px,7vw,72px)] font-bold leading-[1] tracking-[-0.04em]">{d.title}</h1>
        <p className="m-0 max-w-[620px] text-[clamp(16px,2vw,19px)] leading-[1.55] text-muted">{d.lead}</p>
        {DESKTOP_RELEASED ? (
          <DownloadButton locale={locale} t={d} variant="page" />
        ) : (
          <div className="flex w-full max-w-[560px] flex-col items-center gap-5 rounded-2xl border border-line-strong bg-panel p-6 sm:p-8">
            <span className="rounded-full border border-accent px-3 py-1 font-mono text-xs text-accent">{d.soonTitle}</span>
            <p className="m-0 text-[15px] leading-relaxed text-muted">{d.soonBody}</p>
            <InstallBox t={t.install} />
          </div>
        )}
        <div className="font-mono text-xs text-faint">{d.requirements}</div>
      </section>

      {/* EVERY BUILD */}
      <section id="all" className="mx-auto max-w-[1200px] scroll-mt-20 px-6 pb-20">
        <h2 className="mb-6 mt-0 font-display text-[clamp(26px,3.5vw,34px)] font-bold tracking-[-0.02em]">{d.allTitle}</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
          {groups.map((os) => (
            <div key={os} className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-5">
              <div className="flex items-center gap-2.5 text-lg font-semibold">
                <OsIcon os={os} size={20} className="text-accent" /> {OS_NAMES[os]}
              </div>
              {BUILDS.filter((b) => b.os === os).map((b) =>
                DESKTOP_RELEASED ? (
                  <a
                    key={b.id}
                    href={buildUrl(b)}
                    className="group flex items-center gap-3 rounded-xl border border-line-strong px-3.5 py-3 hover:border-accent"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px]">{d.builds[b.id]}</span>
                      <span className="block truncate font-mono text-xs text-faint">{b.file}</span>
                    </span>
                    <Download size={17} className="flex-none text-muted group-hover:text-accent" aria-hidden="true" />
                  </a>
                ) : (
                  <div key={b.id} className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 opacity-70">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px]">{d.builds[b.id]}</span>
                      <span className="block font-mono text-xs text-faint">{b.ext}</span>
                    </span>
                    <span className="flex-none font-mono text-[11px] text-faint">{d.soonTag}</span>
                  </div>
                ),
              )}
            </div>
          ))}
        </div>
        {DESKTOP_RELEASED && (
          <a href={RELEASES_PAGE} className="mt-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-accent">
            {d.releases} <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </section>

      {/* FIRST LAUNCH */}
      <section id="install" className="mx-auto max-w-[1200px] scroll-mt-20 px-6 pb-20">
        <h2 className="mb-2 mt-0 font-display text-[clamp(26px,3.5vw,34px)] font-bold tracking-[-0.02em]">{d.installTitle}</h2>
        <p className="mb-6 mt-0 text-[15px] text-muted">{d.installLead}</p>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-5">
            <div className="flex items-center gap-2.5 font-semibold"><OsIcon os="mac" className="text-accent" /> macOS</div>
            <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-[14px] leading-relaxed text-muted">
              {d.mac.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-5">
            <div className="flex items-center gap-2.5 font-semibold"><OsIcon os="win" className="text-accent" /> Windows</div>
            <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-[14px] leading-relaxed text-muted">
              {d.win.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-card p-5">
            <div className="flex items-center gap-2.5 font-semibold"><OsIcon os="linux" className="text-accent" /> Linux</div>
            <p className="m-0 text-[14px] leading-relaxed text-muted">{d.linuxAppImage}</p>
            <Command text={LINUX_APPIMAGE} labels={copy} />
            <p className="m-0 text-[14px] leading-relaxed text-muted">{d.linuxDeb}</p>
            <Command text={LINUX_DEB} labels={copy} />
          </div>
        </div>
        <p className="mb-0 mt-5 text-[14px] leading-relaxed text-faint">{d.after}</p>
      </section>

      {/* TERMINAL */}
      {DESKTOP_RELEASED && (
        <section className="mx-auto max-w-[1200px] px-6 pb-24">
          <div className="flex flex-wrap items-center gap-8 rounded-[20px] border border-[#26292e] bg-panel p-[clamp(24px,4vw,44px)]">
            <div className="flex flex-[1_1_300px] flex-col gap-3">
              <h2 className="m-0 font-display text-[clamp(24px,3vw,30px)] font-bold tracking-[-0.02em]">{d.terminalTitle}</h2>
              <p className="m-0 text-[15px] leading-relaxed text-muted">{d.terminalBody}</p>
            </div>
            <div className="flex flex-[1_1_360px] justify-center">
              <InstallBox t={t.install} />
            </div>
          </div>
        </section>
      )}

      <Footer locale={locale} path="/download/" t={t} />
    </div>
  );
}
