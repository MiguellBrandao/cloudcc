'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, ChevronDown, Download, ExternalLink, Smartphone, Terminal } from 'lucide-react';
import { type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import {
  BUILDS,
  DESKTOP_RELEASED,
  type DesktopRelease,
  type DesktopOs,
  OS_NAMES,
  OS_SHORT,
  RELEASES_PAGE,
  getBuild,
  latestDesktopRelease,
  startPath,
} from '@/lib/download';
import { PRIMARY, useDetected } from './DownloadButton';
import { InstallBox } from './InstallBox';
import { OsIcon } from './OsIcon';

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

/** "What's new in 0.1.0", or "Release notes" until GitHub answers. */
export function WhatsNewLink({ t, className = '' }: { t: Dict['download']; className?: string }) {
  const r = useLatestRelease();
  return (
    <a href={r?.url ?? RELEASES_PAGE} className={`inline-flex items-center gap-1.5 hover:text-accent ${className}`}>
      {r ? t.whatsNew.replace('{v}', r.version) : t.releaseNotes} <ExternalLink size={12} aria-hidden="true" />
    </a>
  );
}

/** A small release feed: the newest version on top, older ones fading below. */
export function ReleaseArt({ t }: { t: Dict['download'] }) {
  const r = useLatestRelease();
  return (
    <div className="flex items-center gap-3.5" aria-hidden="true">
      <span className="relative inline-flex h-11 w-11 flex-none items-center justify-center rounded-full border border-line-strong bg-ink text-accent shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
        <Bell size={19} />
        <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-ink bg-accent" />
      </span>
      <span className="flex flex-col gap-1.5">
        <span className="inline-flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-2.5 py-1 font-mono text-[12px] text-fg">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> {r ? `v${r.version}` : t.latest}
        </span>
        <span className="h-[22px] w-[86px] rounded-lg border border-line bg-ink/60" />
      </span>
    </div>
  );
}

/** The app icon with its glow. `busy` adds the spinning ring of the "Downloading" screen. */
export function AppIcon({ busy = false }: { busy?: boolean }) {
  return (
    <div className="relative" aria-hidden="true">
      <div className={`absolute -inset-12 rounded-full bg-[radial-gradient(closest-side,rgba(240,136,62,0.28),transparent)] ${busy ? 'cc-breathe' : ''}`} />
      {busy && (
        <>
          <span className="absolute -inset-[15px] rounded-full border-[3px] border-accent/15" />
          <span className="cc-ring absolute -inset-[15px] rounded-full border-[3px] border-transparent border-t-accent" />
        </>
      )}
      <span className="relative inline-flex h-[84px] w-[84px] items-center justify-center rounded-[22px] bg-accent text-ink shadow-[0_18px_50px_rgba(240,136,62,0.35),inset_0_1px_0_rgba(255,255,255,0.35)]">
        <Terminal size={44} strokeWidth={2.4} />
      </span>
    </div>
  );
}

/** Every build, grouped by system: the "Other platforms" list. */
function BuildList({ t, start, mine }: { t: Dict['download']; start: string; mine: string | null }) {
  const groups: DesktopOs[] = ['mac', 'win', 'linux'];
  return (
    <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-line-strong bg-panel text-left">
      {groups.map((os) => (
        <div key={os} className="border-b border-line last:border-b-0">
          {BUILDS.filter((b) => b.os === os).map((b) => (
            <Link
              key={b.id}
              href={startPath(start, b.id)}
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
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * The top of the download page: one button for this computer and the other builds one click away. Every button
 * goes to the "Downloading" page (/download/start/?build=…), which starts the file and says what to do next.
 */
export function DownloadHero({ t, install, locale }: { t: Dict['download']; install: Dict['install']; locale: Locale }) {
  const detected = useDetected();
  const [open, setOpen] = useState(false);
  const start = localePath(locale, '/download/start/');

  // The home page's "Other platforms" link and the "Choose another download" link land on #other.
  useEffect(() => {
    if (window.location.hash === '#other') setOpen(true);
  }, []);
  // Phones and unknown systems get the full list straight away.
  useEffect(() => {
    if (detected && detected.kind !== 'desktop') setOpen(true);
  }, [detected]);

  if (!DESKTOP_RELEASED) {
    return (
      <section className="mx-auto flex max-w-[760px] flex-col items-center gap-6 px-6 pb-16 pt-[clamp(56px,9vw,104px)] text-center">
        <AppIcon />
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

  return (
    <section className="mx-auto flex max-w-[760px] flex-col items-center gap-6 px-6 pb-20 pt-[clamp(56px,9vw,104px)] text-center">
      <AppIcon />
      <h1 className="m-0 mt-3 font-display text-[clamp(40px,6.5vw,68px)] font-bold leading-[1.02] tracking-[-0.04em]">
        {t.title}
      </h1>
      <p className="m-0 max-w-[560px] text-[clamp(16px,2vw,18px)] leading-[1.6] text-muted">{t.lead}</p>

      <div className="mt-2 flex flex-col items-center gap-3">
        {mine ? (
          <Link href={startPath(start, mine.id)} className={PRIMARY} data-build={mine.id}>
            <OsIcon os={mine.os} size={20} /> {t.downloadFor.replace('{os}', OS_SHORT[mine.os])}
          </Link>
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
            <BuildList t={t} start={start} mine={mine?.id ?? null} />
            <span className="text-[12px] text-dim">{t.requirements}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
