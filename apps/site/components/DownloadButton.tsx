'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Download, Smartphone } from 'lucide-react';
import { type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { BUILDS, DESKTOP_RELEASED, type Detected, type DesktopOs, OS_NAMES, OS_SHORT, buildUrl, detectPlatform, getBuild } from '@/lib/download';
import { OsIcon } from './OsIcon';

const PRIMARY =
  'inline-flex min-h-14 max-w-full items-center gap-2.5 rounded-xl bg-accent px-7 py-2 text-center text-[17px] max-sm:px-5 max-sm:text-[16px] font-semibold text-ink shadow-[0_12px_40px_rgba(240,136,62,0.28)] transition-colors hover:bg-[#f59a55] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

/** Finds the visitor's computer once mounted. The static HTML shows a plain "Download" until then. */
export function useDetected() {
  const [d, setD] = useState<Detected | null>(null);
  useEffect(() => {
    let live = true;
    void detectPlatform().then((v) => live && setD(v));
    return () => { live = false; };
  }, []);
  return d;
}

/**
 * The main download button, for the computer this page is open on. `hero` (home page) sends anything it cannot
 * match to the download page; `page` (the download page) to the list of every build below it. Before the first
 * release, `hero` leads to the download page with an honest "coming soon" and `page` renders nothing.
 */
export function DownloadButton({ locale, t, variant }: { locale: Locale; t: Dict['download']; variant: 'hero' | 'page' }) {
  const d = useDetected();
  const downloadPage = localePath(locale, '/download/');

  if (!DESKTOP_RELEASED) {
    if (variant === 'page') return null;
    return (
      <Link href={downloadPage} className={PRIMARY}>
        <Download size={19} className="flex-none" aria-hidden="true" /> <span className="text-balance">{t.soonBadge}</span> <ArrowRight size={17} className="flex-none" aria-hidden="true" />
      </Link>
    );
  }

  const fallback = variant === 'hero' ? downloadPage : '#all';
  if (!d || d.kind !== 'desktop') {
    return (
      <div className="flex flex-col items-center gap-3">
        <a href={fallback} className={PRIMARY}>
          <Download size={19} aria-hidden="true" /> {t.download}
        </a>
        {d?.kind === 'mobile' && (
          <p className="m-0 flex max-w-[420px] items-start gap-2 text-left text-[13px] leading-relaxed text-faint">
            <Smartphone size={15} className="mt-0.5 flex-none" aria-hidden="true" /> {t.mobile}
          </p>
        )}
      </div>
    );
  }

  const build = getBuild(d.build);
  const other = d.os === 'mac' ? getBuild(d.build === 'mac-arm64' ? 'mac-x64' : 'mac-arm64') : null;
  return (
    <div className="flex flex-col items-center gap-3">
      <a href={buildUrl(build)} className={PRIMARY} data-build={build.id}>
        <OsIcon os={d.os} size={20} /> {t.downloadFor.replace('{os}', OS_SHORT[d.os])}
      </a>
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px] text-faint">
        <span>{t.builds[build.id]} · {build.ext}</span>
        <span aria-hidden="true">·</span>
        <a href={fallback} className="text-muted underline-offset-4 hover:text-accent hover:underline">{t.otherPlatforms}</a>
      </div>
      {other && (
        <div className="text-[13px] text-faint">
          {other.id === 'mac-x64' ? t.macIntel : t.macArm}{' '}
          <a href={buildUrl(other)} className="text-muted underline underline-offset-4 hover:text-accent">
            {other.id === 'mac-x64' ? t.getIntel : t.getArm}
          </a>
        </div>
      )}
    </div>
  );
}

/** One card per system, with every build. The card for the visitor's computer is highlighted. */
export function PlatformCards({ t }: { t: Dict['download'] }) {
  const d = useDetected();
  const mine = d?.kind === 'desktop' ? d.os : null;
  const req = t.requirements.split(' · ');
  const groups: DesktopOs[] = ['mac', 'win', 'linux'];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {groups.map((os, i) => {
        const hl = mine === os;
        return (
          <div
            key={os}
            className={`relative flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6 ${hl ? 'border-accent shadow-[0_20px_60px_rgba(240,136,62,0.10)]' : 'border-line'}`}
          >
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-12 w-12 flex-none items-center justify-center rounded-xl border border-line-strong bg-raised text-fg">
                <OsIcon os={os} size={24} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl font-bold tracking-[-0.01em]">{OS_NAMES[os]}</span>
                <span className="block text-[13px] text-faint">{req[i] ?? ''}</span>
              </span>
              {hl && <span className="flex-none rounded-full border border-accent px-2.5 py-0.5 font-mono text-[11px] text-accent">{t.forThis}</span>}
            </div>
            <div className="flex flex-col gap-2">
              {BUILDS.filter((b) => b.os === os).map((b) =>
                DESKTOP_RELEASED ? (
                  <a
                    key={b.id}
                    href={buildUrl(b)}
                    className="group flex items-center gap-3 rounded-xl border border-line-strong bg-ink/40 px-3.5 py-3 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] text-fg">{t.builds[b.id]}</span>
                      <span className="block truncate font-mono text-xs text-faint">{b.file}</span>
                    </span>
                    <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-raised text-muted transition-colors group-hover:bg-accent group-hover:text-ink">
                      <Download size={17} aria-hidden="true" />
                    </span>
                  </a>
                ) : (
                  <div key={b.id} className="flex items-center gap-3 rounded-xl border border-dashed border-line-strong px-3.5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] text-muted">{t.builds[b.id]}</span>
                      <span className="block font-mono text-xs text-faint">{b.ext}</span>
                    </span>
                    <span className="flex-none rounded-full bg-raised px-2.5 py-1 font-mono text-[11px] text-faint">{t.soonTag}</span>
                  </div>
                ),
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
