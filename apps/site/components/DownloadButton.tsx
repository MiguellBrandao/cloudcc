'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Download, Smartphone } from 'lucide-react';
import { type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { DESKTOP_RELEASED, type Detected, OS_SHORT, buildUrl, detectPlatform, getBuild } from '@/lib/download';
import { OsIcon } from './OsIcon';

const PRIMARY =
  'inline-flex min-h-14 items-center gap-2.5 rounded-xl bg-accent px-7 text-[17px] font-semibold text-ink shadow-[0_12px_40px_rgba(240,136,62,0.25)] hover:bg-[#f59a55]';

/** Finds the visitor's computer once mounted. The static HTML shows a plain "Download" until then. */
function useDetected() {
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
 * match to the download page; `page` (the download page) to the list of every build below it.
 */
export function DownloadButton({ locale, t, variant }: { locale: Locale; t: Dict['download']; variant: 'hero' | 'page' }) {
  const d = useDetected();
  const downloadPage = localePath(locale, '/download/');

  if (!DESKTOP_RELEASED) {
    if (variant === 'page') return null;
    return (
      <Link
        href={downloadPage}
        className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-card px-4 py-2 text-sm text-muted hover:border-accent hover:text-fg"
      >
        <Download size={15} className="text-accent" aria-hidden="true" /> {t.soonBadge} <ChevronRight size={15} aria-hidden="true" />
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
