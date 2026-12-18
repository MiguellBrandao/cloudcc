'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ChevronDown, Download, ExternalLink, Smartphone, Terminal } from 'lucide-react';
import type { Dict } from '@/i18n/dict/en';
import {
  BUILDS,
  type Build,
  DESKTOP_RELEASED,
  type DesktopRelease,
  type DesktopOs,
  OS_NAMES,
  OS_SHORT,
  RELEASES_PAGE,
  buildUrl,
  getBuild,
  latestDesktopRelease,
} from '@/lib/download';
import { CopyButton } from './CopyButton';
import { PRIMARY, useDetected } from './DownloadButton';
import { InstallBox } from './InstallBox';
import { OsIcon } from './OsIcon';

type Copy = { copy: string; copied: string; copyCommand: string };

/** The newest desktop release, looked up once in the browser. */
export function useLatestRelease() {
  const [r, setR] = useState<DesktopRelease | null>(null);
  useEffect(() => {
    if (!DESKTOP_RELEASED) return;
    let live = true;
    void latestDesktopRelease().then((v) => live && setR(v));
    return () => { live = false; };
  }, []);
  return r;
}

/** "Version 0.1.0 · Release notes", or just "Latest release" until GitHub answers. */
export function ReleaseLink({ t, className = '' }: { t: Dict['download']; className?: string }) {
  const r = useLatestRelease();
  return (
    <a href={r?.url ?? RELEASES_PAGE} className={`inline-flex items-center gap-1.5 text-muted hover:text-accent ${className}`}>
      {r ? t.version.replace('{v}', r.version) : t.latest} · {t.releaseNotes} <ExternalLink size={12} aria-hidden="true" />
    </a>
  );
}

function AppIcon({ downloading }: { downloading: boolean }) {
  return (
    <div className="relative" aria-hidden="true">
      <div className="absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,rgba(240,136,62,0.28),transparent)]" />
      <span className="relative inline-flex h-[84px] w-[84px] items-center justify-center rounded-[22px] bg-accent text-ink shadow-[0_18px_50px_rgba(240,136,62,0.35),inset_0_1px_0_rgba(255,255,255,0.35)]">
        <Terminal size={44} strokeWidth={2.4} />
      </span>
      {downloading && (
        <span className="absolute -bottom-2 -right-2 inline-flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-ink bg-fg text-ink">
          <ArrowDown size={18} strokeWidth={2.6} className="animate-bounce" />
        </span>
      )}
    </div>
  );
}

function Command({ text, labels }: { text: string; labels: Copy }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-ink py-1.5 pl-3 pr-1.5 text-left font-mono text-[12px]">
      <span className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-1"><span className="text-dim">$</span> {text}</span>
      <CopyButton text={text} labels={labels} className="h-8 px-2" />
    </div>
  );
}

/** Every build, grouped by system: the "Other platforms" list. */
function BuildList({ t, onPick, mine }: { t: Dict['download']; onPick: (b: Build) => void; mine: string | null }) {
  const groups: DesktopOs[] = ['mac', 'win', 'linux'];
  return (
    <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-line-strong bg-panel text-left">
      {groups.map((os) => (
        <div key={os} className="border-b border-line last:border-b-0">
          {BUILDS.filter((b) => b.os === os).map((b) => (
            <a
              key={b.id}
              href={buildUrl(b)}
              onClick={() => onPick(b)}
              data-build={b.id}
              className="group flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-raised/60 focus-visible:bg-raised/60 focus-visible:outline-none"
            >
              <OsIcon os={os} size={18} className={`flex-none group-hover:text-fg ${mine === b.id ? 'text-accent' : 'text-muted'}`} />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] text-fg">{OS_NAMES[os]}</span>
                <span className="block truncate text-[13px] text-faint">{t.builds[b.id]}</span>
              </span>
              <span className="hidden font-mono text-xs text-dim sm:inline">{b.ext}</span>
              <Download size={16} className="flex-none text-faint transition-colors group-hover:text-accent" aria-hidden="true" />
            </a>
          ))}
        </div>
      ))}
    </div>
  );
}

/** What to do after the download starts, for that build: two steps of its own plus "it sets itself up". */
function NextSteps({ t, build, labels }: { t: Dict['download']; build: Build; labels: Copy }) {
  const own =
    build.os === 'mac' ? t.steps.mac : build.os === 'win' ? t.steps.win : build.id === 'linux-deb' ? t.steps.deb : t.steps.appImage;
  const command =
    build.os !== 'linux' ? null : build.id === 'linux-deb' ? `sudo apt install ./${build.file}` : `chmod +x ${build.file}`;
  const steps = [...own, t.setupStep];
  return (
    <div className="flex w-full flex-col gap-5">
      <h2 className="m-0 font-mono text-xs uppercase tracking-[0.14em] text-faint">{t.nextTitle}</h2>
      <ol className="m-0 grid list-none gap-3 p-0 text-left md:grid-cols-3">
        {steps.map(([title, body], i) => (
          <li key={title} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-5">
            <span className="font-mono text-[13px] font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span>
            <span className="text-[16px] font-semibold leading-snug text-fg">{title}</span>
            <span className="text-[14px] leading-relaxed text-muted">{body}</span>
            {i === 0 && command && <Command text={command} labels={labels} />}
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The top of the download page: one button for this computer, the other builds one click away, and once a
 * download starts, a "Downloading…" state with what to do next. The file comes from GitHub as an attachment, so
 * the page stays where it is.
 */
export function DownloadHero({ t, install }: { t: Dict['download']; install: Dict['install'] }) {
  const detected = useDetected();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<Build | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const labels: Copy = { copy: install.copy, copied: install.copied, copyCommand: install.copyCommand };

  // The home page's "Other platforms" link lands on #other.
  useEffect(() => {
    if (window.location.hash === '#other') setOpen(true);
  }, []);
  // Phones and unknown systems get the full list straight away.
  useEffect(() => {
    if (detected && detected.kind !== 'desktop') setOpen(true);
  }, [detected]);

  function start(b: Build) {
    setActive(b);
    setOpen(false);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  if (!DESKTOP_RELEASED) {
    return (
      <section className="mx-auto flex max-w-[760px] flex-col items-center gap-6 px-6 pb-16 pt-[clamp(56px,9vw,104px)] text-center">
        <AppIcon downloading={false} />
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-accent/50 bg-accent/10 px-3 py-1 font-mono text-[12px] text-accent">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
          </span>
          {t.soonTitle}
        </div>
        <h1 className="m-0 font-display text-[clamp(40px,6.5vw,68px)] font-bold leading-[1.02] tracking-[-0.04em]">{t.title}</h1>
        <p className="m-0 max-w-[600px] text-[clamp(16px,2vw,18px)] leading-[1.6] text-muted">{t.soonBody}</p>
        <div className="flex items-center gap-2 font-mono text-[13px] text-faint">
          {(['mac', 'win', 'linux'] as DesktopOs[]).map((os) => (
            <span key={os} className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-3 py-1">
              <OsIcon os={os} size={13} /> {OS_SHORT[os]}
            </span>
          ))}
        </div>
        <div className="mt-4 flex w-full flex-col items-center gap-3">
          <div className="flex items-center gap-3 text-[13px] text-faint">
            <span className="h-px w-8 flex-none bg-line-strong" aria-hidden="true" />
            <span className="text-balance">{t.soonNow}</span>
            <span className="h-px w-8 flex-none bg-line-strong" aria-hidden="true" />
          </div>
          <InstallBox t={install} />
        </div>
      </section>
    );
  }

  const mine = detected?.kind === 'desktop' ? getBuild(detected.build) : null;

  if (active) {
    return (
      <section className="mx-auto flex max-w-[1040px] flex-col items-center gap-6 px-6 pb-20 pt-[clamp(56px,9vw,104px)] text-center">
        <AppIcon downloading />
        <h1
          ref={heading}
          tabIndex={-1}
          aria-live="polite"
          className="m-0 mt-3 max-w-[820px] text-balance font-display text-[clamp(34px,5.5vw,60px)] font-bold leading-[1.05] tracking-[-0.035em] outline-none"
        >
          {t.downloading.replace('{os}', OS_NAMES[active.os])}
        </h1>
        <p className="m-0 max-w-[560px] text-[clamp(15px,1.9vw,18px)] leading-[1.6] text-muted">
          {t.downloadingBody.split('{file}').flatMap((part, i) =>
            i === 0 ? [part] : [<span key={i} className="rounded-md border border-line-strong bg-card px-1.5 py-0.5 font-mono text-[0.85em] text-fg">{active.file}</span>, part],
          )}
        </p>
        <div className="h-1 w-full max-w-[280px] overflow-hidden rounded-full bg-raised" aria-hidden="true">
          <div className="h-full w-1/3 animate-[cc-slide_1.4s_ease-in-out_infinite] rounded-full bg-accent" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[14px] text-faint">
          <span>
            {t.notStarted}{' '}
            <a href={buildUrl(active)} className="font-medium text-accent underline-offset-4 hover:underline">{t.retry}</a>
          </span>
          <span aria-hidden="true" className="max-sm:hidden">·</span>
          <button
            type="button"
            onClick={() => { setActive(null); setOpen(true); }}
            className="inline-flex items-center gap-1.5 text-muted hover:text-fg"
          >
            <ArrowLeft size={14} aria-hidden="true" /> {t.pickAnother}
          </button>
        </div>
        <div className="mt-10 w-full">
          <NextSteps t={t} build={active} labels={labels} />
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto flex max-w-[760px] flex-col items-center gap-6 px-6 pb-20 pt-[clamp(56px,9vw,104px)] text-center">
      <AppIcon downloading={false} />
      <h1 ref={heading} tabIndex={-1} className="m-0 mt-3 font-display text-[clamp(40px,6.5vw,68px)] font-bold leading-[1.02] tracking-[-0.04em] outline-none">
        {t.title}
      </h1>
      <p className="m-0 max-w-[560px] text-[clamp(16px,2vw,18px)] leading-[1.6] text-muted">{t.lead}</p>

      <div className="mt-2 flex flex-col items-center gap-3">
        {mine ? (
          <a href={buildUrl(mine)} onClick={() => start(mine)} className={PRIMARY} data-build={mine.id}>
            <OsIcon os={mine.os} size={20} /> {t.downloadFor.replace('{os}', OS_SHORT[mine.os])}
          </a>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className={PRIMARY}>
            <Download size={19} aria-hidden="true" /> {t.download}
          </button>
        )}
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[13px] text-faint">
          {mine && (
            <>
              <span>{t.builds[mine.id]} · {mine.ext}</span>
              <span aria-hidden="true" className="max-sm:hidden">·</span>
            </>
          )}
          <ReleaseLink t={t} />
        </div>
        {detected?.kind === 'mobile' && (
          <p className="m-0 flex max-w-[420px] items-start gap-2 text-left text-[13px] leading-relaxed text-faint">
            <Smartphone size={15} className="mt-0.5 flex-none" aria-hidden="true" /> {t.mobile}
          </p>
        )}
      </div>

      <div id="other" className="flex w-full scroll-mt-24 flex-col items-center gap-4">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="other-builds"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[14px] text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
        >
          {t.otherPlatforms}
          <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <div id="other-builds" hidden={!open} className="w-full">
          <div className="flex flex-col items-center gap-3">
            <BuildList t={t} onPick={start} mine={mine?.id ?? null} />
            <span className="text-[12px] text-dim">{t.requirements}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
