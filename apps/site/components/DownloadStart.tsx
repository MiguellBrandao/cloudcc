'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Download, ShieldQuestion } from 'lucide-react';
import { type Locale, localePath } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { type Build, OS_NAMES, buildUrl, detectPlatform, getBuild, isAutomated, isBuildId } from '@/lib/download';
import { CopyButton } from './CopyButton';
import { AppIcon, WhatsNewLink } from './DownloadHero';
import { OsIcon } from './OsIcon';

type Copy = { copy: string; copied: string; copyCommand: string };

/** Long enough for the page to paint before the browser takes over with the file. */
const START_DELAY = 600;

function Command({ text, labels }: { text: string; labels: Copy }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-ink py-1.5 pl-3 pr-1.5 text-left font-mono text-[12px]">
      <span className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-1"><span className="text-dim">$</span> {text}</span>
      <CopyButton text={text} labels={labels} className="h-8 px-2" />
    </div>
  );
}

/** Three steps for that build: two of its own plus "it sets itself up", and the unsigned-app note when it applies. */
function NextSteps({ t, build, labels }: { t: Dict['download']; build: Build; labels: Copy }) {
  const own =
    build.os === 'mac' ? t.steps.mac : build.os === 'win' ? t.steps.win : build.id === 'linux-deb' ? t.steps.deb : t.steps.appImage;
  const command =
    build.os !== 'linux' ? null : build.id === 'linux-deb' ? `sudo apt install ./${build.file}` : `chmod +x ${build.file}`;
  const steps = [...own, t.setupStep];
  const unsigned = build.os === 'mac' ? t.unsigned.mac : build.os === 'win' ? t.unsigned.win : null;
  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-8 px-6">
      <h2 className="m-0 font-mono text-xs uppercase tracking-[0.14em] text-faint">{t.nextTitle}</h2>
      <ol className="m-0 grid list-none gap-x-10 gap-y-8 p-0 md:grid-cols-3">
        {steps.map(([title, body], i) => (
          <li key={title} className="flex min-w-0 flex-col gap-2.5 border-t border-line-strong pt-5">
            <span className="font-mono text-[13px] font-semibold tabular-nums text-accent">{String(i + 1).padStart(2, '0')}</span>
            <span className="text-[17px] font-semibold leading-snug text-fg">{title}</span>
            <span className="text-[14.5px] leading-relaxed text-muted">{body}</span>
            {i === 0 && command && <Command text={command} labels={labels} />}
          </li>
        ))}
      </ol>
      {unsigned && (
        <details className="group rounded-xl border border-line bg-ink/40 open:bg-ink/60">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-[14px] text-muted hover:text-fg [&::-webkit-details-marker]:hidden">
            <ShieldQuestion size={17} className="flex-none text-accent" aria-hidden="true" />
            <span className="min-w-0 flex-1">{unsigned[0]}</span>
            <ChevronDown size={16} className="flex-none transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="m-0 px-4 pb-4 pl-[46px] text-[14px] leading-relaxed text-faint">{unsigned[1]}</p>
        </details>
      )}
    </div>
  );
}

/**
 * The "Downloading CloudCC" screen. It works out the build (the `?build=` in the address, else this computer), shows
 * it, then hands the browser the file a moment later; GitHub sends it as an attachment, so the page stays. Phones and
 * systems without a build go to the download page instead, and crawlers never trigger a download.
 */
export function DownloadStart({ locale, t, install }: { locale: Locale; t: Dict['download']; install: Dict['install'] }) {
  const [build, setBuild] = useState<Build | null>(null);
  const downloadPage = localePath(locale, '/download/');
  const labels: Copy = { copy: install.copy, copied: install.copied, copyCommand: install.copyCommand };

  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const asked = new URLSearchParams(window.location.search).get('build');
    void detectPlatform().then((d) => {
      if (!live) return;
      const b = isBuildId(asked) ? getBuild(asked) : d.kind === 'desktop' ? getBuild(d.build) : null;
      if (!b) {
        window.location.replace(downloadPage);
        return;
      }
      setBuild(b);
      if (isAutomated()) return;
      timer = setTimeout(() => { window.location.href = buildUrl(b); }, START_DELAY);
    });
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [downloadPage]);

  const label = build ? `${OS_NAMES[build.os]} (${t.arch[build.id]})` : '';

  return (
    <>
      <section className="relative mx-auto flex max-w-[860px] flex-col items-center gap-6 px-6 pb-20 pt-[clamp(64px,10vw,120px)] text-center">
        <AppIcon busy />
        <h1
          aria-live="polite"
          className="m-0 mt-6 max-w-[820px] text-balance font-display text-[clamp(32px,5.2vw,56px)] font-bold leading-[1.06] tracking-[-0.035em]"
        >
          {build ? t.downloading.replace('{os}', label) : t.preparing}
        </h1>
        <p className={`m-0 min-h-[1.6em] max-w-[560px] text-pretty text-[clamp(15px,1.9vw,18px)] leading-[1.6] text-muted transition-opacity ${build ? 'opacity-100' : 'opacity-0'}`}>
          {build &&
            t.downloadingBody.split('{file}').flatMap((part, i) =>
              i === 0
                ? [part]
                : [<span key={i} className="whitespace-nowrap rounded-md border border-line-strong bg-card px-1.5 py-0.5 font-mono text-[0.82em] text-fg">{build.file}</span>, part],
            )}
        </p>
        <div className="h-1 w-full max-w-[260px] overflow-hidden rounded-full bg-raised" aria-hidden="true">
          <div className="h-full w-1/3 animate-[cc-slide_1.4s_ease-in-out_infinite] rounded-full bg-accent" />
        </div>

        <div className={`mt-4 flex flex-col items-center gap-4 transition-opacity duration-300 ${build ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[14px] text-faint">
            <span>{t.notStarted}</span>
            <a
              href={build ? buildUrl(build) : downloadPage}
              className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border border-line-strong bg-raised px-4 text-[14px] font-medium text-fg transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {build ? <OsIcon os={build.os} size={15} /> : <Download size={15} aria-hidden="true" />} {t.retry}
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[13px] text-faint">
            <span>
              {t.notYours}{' '}
              <Link href={`${downloadPage}#other`} className="inline-flex items-center gap-1 text-muted underline-offset-4 hover:text-accent hover:underline">
                {t.pickAnother} <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </span>
            <span aria-hidden="true" className="text-dim max-sm:hidden">·</span>
            <WhatsNewLink t={t} className="text-muted" />
          </div>
        </div>
      </section>

      <section className={`border-t border-line bg-[linear-gradient(180deg,#0f1113,#08090a)] pb-24 pt-14 transition-opacity duration-300 ${build ? 'opacity-100' : 'opacity-0'}`}>
        {build && <NextSteps t={t} build={build} labels={labels} />}
      </section>
    </>
  );
}
