'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Download, Smartphone } from 'lucide-react';
import { type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { DESKTOP_RELEASED, type Detected, OS_SHORT, detectPlatform, getBuild, startPath } from '@/lib/download';
import { OsIcon } from './OsIcon';

export const PRIMARY =
  'inline-flex min-h-14 max-w-full items-center justify-center gap-2.5 rounded-xl bg-accent px-7 py-2 text-center text-[17px] max-sm:px-5 max-sm:text-[16px] font-semibold text-ink shadow-[0_12px_40px_rgba(240,136,62,0.28)] transition-colors hover:bg-[#f59a55] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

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
 * The home page's download button, for the computer the page is open on: it opens the "Downloading" page for that
 * build. Phones and anything it cannot match go to the download page. Before the first release it leads to the
 * download page with an honest "coming soon".
 */
export function DownloadButton({ locale, t }: { locale: Locale; t: Dict['download'] }) {
  const d = useDetected();
  const downloadPage = localePath(locale, '/download/');
  const start = localePath(locale, '/download/start/');

  if (!DESKTOP_RELEASED) {
    return (
      <Link href={downloadPage} className={PRIMARY}>
        <Download size={19} className="flex-none" aria-hidden="true" /> <span className="text-balance">{t.soonBadge}</span> <ArrowRight size={17} className="flex-none" aria-hidden="true" />
      </Link>
    );
  }

  if (!d || d.kind !== 'desktop') {
    return (
      <div className="flex flex-col items-center gap-3">
        <Link href={d?.kind === 'mobile' ? downloadPage : start} className={PRIMARY}>
          <Download size={19} aria-hidden="true" /> {t.download}
        </Link>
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
      <Link href={startPath(start, build.id)} className={PRIMARY} data-build={build.id}>
        <OsIcon os={d.os} size={20} /> {t.downloadFor.replace('{os}', OS_SHORT[d.os])}
      </Link>
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px] text-faint">
        <span>{t.builds[build.id]} · {build.ext}</span>
        <span aria-hidden="true">·</span>
        <Link href={`${downloadPage}#other`} className="text-muted underline-offset-4 hover:text-accent hover:underline">{t.otherPlatforms}</Link>
      </div>
      {other && (
        <div className="text-[13px] text-faint">
          {other.id === 'mac-x64' ? t.macIntel : t.macArm}{' '}
          <Link href={startPath(start, other.id)} className="text-muted underline underline-offset-4 hover:text-accent">
            {other.id === 'mac-x64' ? t.getIntel : t.getArm}
          </Link>
        </div>
      )}
    </div>
  );
}
