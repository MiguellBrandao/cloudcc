import { Check, ChevronDown, ExternalLink, Eye, Folder, LogOut, MonitorSmartphone, Smartphone, SquareArrowOutUpRight, Terminal } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { DownloadButton, PlatformCards } from '@/components/DownloadButton';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { InstallBox } from '@/components/InstallBox';
import { OsIcon } from '@/components/OsIcon';
import { GITHUB, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n';
import type { Dict } from '@/i18n/dict/en';
import { DESKTOP_RELEASED, RELEASES_PAGE, getBuild } from '@/lib/download';

const APPIMAGE = getBuild('linux-appimage').file;
const DEB = getBuild('linux-deb').file;
const LINUX_APPIMAGE = `chmod +x ${APPIMAGE}\n./${APPIMAGE}`;
const LINUX_DEB = `sudo apt install ./${DEB}`;

type Labels = { copy: string; copied: string; copyCommand: string };

function Command({ text, labels }: { text: string; labels: Labels }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-line-strong bg-ink py-2 pl-3.5 pr-2 font-mono text-[12.5px] leading-[1.7]">
      <pre className="m-0 min-w-0 flex-1 overflow-x-auto whitespace-pre py-1">{text}</pre>
      <CopyButton text={text} labels={labels} className="h-8 px-2" />
    </div>
  );
}

function H2({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h2 id={id} className="m-0 font-display text-[clamp(28px,4vw,40px)] font-bold leading-[1.05] tracking-[-0.03em]">
      {children}
    </h2>
  );
}

function AppIcon({ size = 18 }: { size?: number }) {
  return (
    <span className="inline-flex flex-none items-center justify-center rounded-[6px] bg-accent text-ink" style={{ width: size, height: size }}>
      <Terminal size={Math.round(size * 0.6)} strokeWidth={2.6} aria-hidden="true" />
    </span>
  );
}

/** The desktop app, drawn: a native window with the CloudCC chat, and the tray menu next to it. Decorative. */
function AppWindowMock({ t, preview }: { t: Dict; preview: boolean }) {
  const d = t.download;
  return (
    <div className="relative mx-auto w-full max-w-[1040px]" aria-hidden="true">
      <div className="pointer-events-none absolute -inset-x-10 -top-10 bottom-0 rounded-[48px] bg-[radial-gradient(60%_60%_at_50%_30%,rgba(240,136,62,0.18),transparent_70%)]" />
      <div className="relative overflow-hidden rounded-[14px] border border-[#2c3036] bg-panel shadow-[0_50px_140px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.03)_inset]">
        {/* Title bar */}
        <div className="relative flex items-center gap-2 border-b border-line bg-[#14171a] px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          <span className="absolute inset-x-0 mx-auto flex w-max items-center gap-2 text-[13px] font-medium text-muted">
            <AppIcon size={16} /> CloudCC
          </span>
          {preview && (
            <span className="ml-3 inline-flex items-center gap-1.5 rounded-full border border-line-strong px-2.5 py-0.5 font-mono text-[11px] text-faint">
              <Eye size={12} /> {d.preview}
            </span>
          )}
        </div>
        <div className="flex min-h-[clamp(300px,42vw,460px)]">
          {/* Sidebar */}
          <div className="hidden w-[220px] flex-none flex-col gap-1 border-r border-line bg-[#0c0e10] p-3.5 text-[13px] sm:flex">
            <div className="px-2 py-1.5 text-[11px] uppercase tracking-[.08em] text-faint">{t.mock.projects}</div>
            <div className="flex items-center gap-2 rounded-lg bg-raised px-2.5 py-2 text-fg">
              <Folder size={14} className="text-accent" /> acme-store
            </div>
            <div className="flex items-center gap-2 px-2.5 py-2 text-muted">
              <Folder size={14} className="text-faint" /> pixel-blog
            </div>
            <div className="flex items-center gap-2 px-2.5 py-2 text-muted">
              <Folder size={14} className="text-faint" /> weather-api
            </div>
            <div className="px-2 pb-1.5 pt-3.5 text-[11px] uppercase tracking-[.08em] text-faint">{t.mock.running}</div>
            <div className="flex items-center gap-2 px-2.5 py-2 text-muted">
              <span className="h-2 w-2 flex-none rounded-full bg-ok shadow-[0_0_10px_rgba(63,185,122,0.8)]" />
              <span className="truncate">{t.mock.task}</span>
            </div>
          </div>
          {/* Chat */}
          <div className="flex min-w-0 flex-1 flex-col gap-4 p-[clamp(16px,3vw,28px)] text-left text-[clamp(13px,1.4vw,14px)] leading-relaxed">
            <div className="max-w-[80%] self-end rounded-xl bg-raised px-4 py-3">{t.mock.user}</div>
            <div className="max-w-[85%] text-[#c9cbcf]">{t.mock.claude}</div>
            <div className="rounded-[10px] border border-line bg-card px-3.5 py-3 font-mono text-xs leading-[1.8] text-muted">
              <span className="text-ok">✓ Edit</span> src/lib/payments.ts <span className="text-ok">+18</span> <span className="text-bad">−1</span>
              <br />
              <span className="text-ok">✓ Bash</span> pnpm test · {t.mock.passed}
            </div>
            <div className="mt-auto flex flex-wrap justify-between gap-2 rounded-xl border border-line-strong px-3.5 py-3 text-faint">
              <span className="truncate">{t.mock.composer}</span>
              <span className="hidden font-mono text-xs sm:inline">Opus 5.5 · Auto · 38%</span>
            </div>
          </div>
        </div>
      </div>
      {/* Tray menu */}
      <div className="absolute -right-4 -top-8 hidden w-[250px] rounded-xl border border-line-strong bg-[#16191c]/95 p-1.5 text-left text-[13px] shadow-[0_30px_80px_rgba(0,0,0,0.6)] backdrop-blur lg:block xl:-right-16">
        <div className="flex items-center gap-2.5 px-2.5 py-2">
          <AppIcon size={20} />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 font-medium text-fg">
              <span className="h-1.5 w-1.5 rounded-full bg-ok" /> {d.trayRunning}
            </span>
            <span className="block font-mono text-[11px] text-faint">localhost:4317</span>
          </span>
        </div>
        <div className="my-1 h-px bg-line-strong" />
        <div className="flex items-center gap-2.5 rounded-lg bg-accent/15 px-2.5 py-1.5 text-fg">
          <SquareArrowOutUpRight size={14} className="text-accent" /> {d.trayOpen}
        </div>
        <div className="flex items-center gap-2.5 px-2.5 py-1.5 text-muted">
          <MonitorSmartphone size={14} /> {d.trayPhone}
        </div>
        <div className="my-1 h-px bg-line-strong" />
        <div className="flex items-center gap-2.5 px-2.5 py-1.5 text-muted">
          <LogOut size={14} /> {d.trayQuit}
        </div>
      </div>
    </div>
  );
}

/** A QR code look-alike for the "open on your phone" step. Decorative, it encodes nothing. */
function FakeQr() {
  const n = 21;
  const finder = (x: number, y: number) => {
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      const dx = x - fx, dy = y - fy;
      if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) {
        return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4) ? 1 : 0;
      }
    }
    return -1;
  };
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const f = finder(x, y);
      const on = f === -1 ? ((x * 7 + y * 13 + x * y) % 5) < 2 : f === 1;
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  }
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="h-[88px] w-[88px] rounded-md bg-fg p-0.5 text-ink" fill="currentColor" aria-hidden="true">
      {cells}
    </svg>
  );
}

function StepVisual({ i, t }: { i: number; t: Dict }) {
  if (i === 0) {
    return (
      <div className="w-full max-w-[240px] rounded-lg border border-line-strong bg-[#16191c] text-left text-[12px]">
        <div className="flex items-center justify-end gap-3 border-b border-line px-2.5 py-1.5 text-faint">
          <span className="h-1.5 w-8 rounded-full bg-line-strong" />
          <span className="rounded-[5px] bg-raised p-0.5"><AppIcon size={14} /></span>
          <span className="font-mono text-[10px]">9:41</span>
        </div>
        <div className="flex items-center gap-2 px-2.5 py-2 text-fg">
          <span className="h-1.5 w-1.5 rounded-full bg-ok" /> {t.download.trayRunning}
        </div>
      </div>
    );
  }
  if (i === 1) {
    return (
      <div className="w-full max-w-[240px] rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-left font-mono text-[12px] leading-[1.8] text-muted">
        <span className="text-ok">✓</span> {t.how.setup.account}
        <br />
        <span className="text-ok">✓</span> {t.how.setup.github}
        <br />
        <span className="text-faint">–</span> {t.how.setup.twoFactor}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <FakeQr />
      <span className="flex max-w-[110px] items-center gap-1.5 text-left text-[12px] text-faint">
        <Smartphone size={14} className="flex-none" aria-hidden="true" /> {t.download.scanHint}
      </span>
    </div>
  );
}

function FirstLaunch({ os, summary, children }: { os: 'mac' | 'win' | 'linux'; summary: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-2xl border border-line bg-card open:border-line-strong">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-5 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <OsIcon os={os} size={18} className="flex-none text-muted" />
        <span className="flex-1 text-[15px] font-medium">{summary}</span>
        <ChevronDown size={18} className="flex-none text-faint transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="flex flex-col gap-3 px-5 pb-5 pl-[52px] text-[14px] leading-relaxed text-muted">{children}</div>
    </details>
  );
}

export function DownloadPage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const d = t.download;
  const copy = { copy: t.install.copy, copied: t.install.copied, copyCommand: t.install.copyCommand };

  return (
    <div className="min-h-screen overflow-x-clip bg-ink text-fg">
      <Header locale={locale} path="/download/" t={t.nav} />

      {/* HERO */}
      <section className="mx-auto flex max-w-[1200px] flex-col items-center gap-6 px-6 pb-10 pt-[clamp(48px,8vw,88px)] text-center">
        {DESKTOP_RELEASED ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#26292e] px-3.5 py-1.5 font-mono text-[13px] text-muted">
            <AppIcon size={16} /> {d.eyebrow}
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/60 bg-accent/10 px-3.5 py-1.5 font-mono text-[13px] text-accent">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            {d.eyebrow} · {d.soonTitle}
          </div>
        )}
        <h1 className="m-0 max-w-[900px] font-display text-[clamp(40px,7vw,76px)] font-bold leading-[1] tracking-[-0.04em]">{d.title}</h1>
        <p className="m-0 max-w-[640px] text-[clamp(16px,2vw,19px)] leading-[1.55] text-muted">{DESKTOP_RELEASED ? d.lead : d.soonBody}</p>
        {DESKTOP_RELEASED ? (
          <>
            <DownloadButton locale={locale} t={d} variant="page" />
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-xs text-faint">
              <span>{d.openSource}</span>
              <span aria-hidden="true">·</span>
              <a href={RELEASES_PAGE} className="inline-flex items-center gap-1 text-muted hover:text-accent">
                {d.latest}: {d.releaseNotes} <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
          </>
        ) : (
          <div className="flex w-full max-w-[600px] flex-col items-center gap-3 rounded-2xl border border-line-strong bg-panel/80 p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[14px] font-medium text-fg">
              <Terminal size={16} className="text-accent" aria-hidden="true" /> {d.soonNow}
            </div>
            <InstallBox t={t.install} />
          </div>
        )}
      </section>

      <section className="mx-auto max-w-[1200px] px-6 pb-24 pt-10">
        <AppWindowMock t={t} preview={!DESKTOP_RELEASED} />
      </section>

      {/* EVERY BUILD */}
      <section id="all" className="mx-auto flex max-w-[1200px] scroll-mt-20 flex-col gap-6 px-6 pb-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <H2>{d.allTitle}</H2>
          {DESKTOP_RELEASED ? (
            <a href={RELEASES_PAGE} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-accent">
              {d.releases} <ExternalLink size={14} aria-hidden="true" />
            </a>
          ) : (
            <span className="font-mono text-xs text-faint">{d.openSource}</span>
          )}
        </div>
        <PlatformCards t={d} />
      </section>

      {/* AFTER YOU INSTALL */}
      <section className="mx-auto flex max-w-[1200px] flex-col gap-6 px-6 pb-24">
        <div className="flex flex-col gap-2">
          <H2>{d.afterTitle}</H2>
          <p className="m-0 text-[15px] text-muted">{d.afterLead}</p>
        </div>
        <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
          {d.afterSteps.map(([title, body], i) => (
            <li key={title} className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-5 sm:p-6">
              <div className="flex h-[96px] items-center justify-center rounded-xl border border-line bg-panel px-4">
                <StepVisual i={i} t={t} />
              </div>
              <div className="flex items-start gap-3">
                <span className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-full bg-accent font-mono text-[13px] font-bold text-ink">{i + 1}</span>
                <span>
                  <span className="block text-[17px] font-semibold">{title}</span>
                  <span className="mt-1 block text-[14px] leading-relaxed text-muted">{body}</span>
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* FIRST LAUNCH */}
      {DESKTOP_RELEASED && (
        <section id="install" className="mx-auto flex max-w-[1200px] scroll-mt-20 flex-col gap-6 px-6 pb-24">
          <div className="flex flex-col gap-2">
            <H2>{d.installTitle}</H2>
            <p className="m-0 max-w-[720px] text-[15px] leading-relaxed text-muted">{d.installLead}</p>
          </div>
          <div className="flex flex-col gap-3">
            <FirstLaunch os="mac" summary={d.macSummary}>
              <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5">{d.mac.map((s) => <li key={s}>{s}</li>)}</ol>
            </FirstLaunch>
            <FirstLaunch os="win" summary={d.winSummary}>
              <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5">{d.win.map((s) => <li key={s}>{s}</li>)}</ol>
            </FirstLaunch>
            <FirstLaunch os="linux" summary={d.linuxSummary}>
              <p className="m-0">{d.linuxAppImage}</p>
              <Command text={LINUX_APPIMAGE} labels={copy} />
              <p className="m-0">{d.linuxDeb}</p>
              <Command text={LINUX_DEB} labels={copy} />
            </FirstLaunch>
          </div>
        </section>
      )}

      {/* PHONE AND TERMINAL */}
      <section className="mx-auto grid max-w-[1200px] gap-4 px-6 pb-28 md:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-[20px] border border-[#26292e] bg-panel p-[clamp(22px,3.5vw,36px)]">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-raised text-accent">
            <Smartphone size={20} aria-hidden="true" />
          </span>
          <h2 className="m-0 font-display text-[clamp(22px,2.6vw,28px)] font-bold tracking-[-0.02em]">{d.phoneTitle}</h2>
          <p className="m-0 text-[15px] leading-relaxed text-muted">{d.phoneBody}</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[14px] text-muted">
            {[d.phoneIos, d.phoneAndroid].map((s) => (
              <li key={s} className="flex items-start gap-2.5">
                <Check size={16} className="mt-0.5 flex-none text-ok" aria-hidden="true" /> {s}
              </li>
            ))}
          </ul>
        </div>
        {DESKTOP_RELEASED ? (
          <div className="flex min-w-0 flex-col gap-4 rounded-[20px] border border-[#26292e] bg-panel p-[clamp(22px,3.5vw,36px)]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-raised text-accent">
              <Terminal size={20} aria-hidden="true" />
            </span>
            <h2 className="m-0 font-display text-[clamp(22px,2.6vw,28px)] font-bold tracking-[-0.02em]">{d.terminalTitle}</h2>
            <p className="m-0 text-[15px] leading-relaxed text-muted">{d.terminalBody}</p>
            <div className="mt-auto flex justify-center">
              <InstallBox t={t.install} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 rounded-[20px] border border-[#26292e] bg-panel p-[clamp(22px,3.5vw,36px)]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-raised text-accent">
              <Eye size={20} aria-hidden="true" />
            </span>
            <h2 className="m-0 font-display text-[clamp(22px,2.6vw,28px)] font-bold tracking-[-0.02em]">{d.watchTitle}</h2>
            <p className="m-0 text-[15px] leading-relaxed text-muted">{d.watchBody}</p>
            <a
              href={GITHUB}
              className="mt-auto inline-flex min-h-11 w-max items-center gap-2 rounded-[10px] border border-line-strong px-4 text-[15px] font-semibold text-fg hover:border-accent"
            >
              <ExternalLink size={16} aria-hidden="true" /> {d.watchCta}
            </a>
          </div>
        )}
      </section>

      <Footer locale={locale} path="/download/" t={t} />
    </div>
  );
}
