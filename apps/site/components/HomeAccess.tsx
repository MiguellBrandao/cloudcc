'use client';

import { useState } from 'react';
import { Cloud, Globe, Lock, Monitor, Network, Router, Server, ShieldCheck, Smartphone, Wifi } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dict/en';
import { Shot, Window } from './HomeShots';

type Way = 'lan' | 'tailscale' | 'domain' | 'proxy';

const WAYS: { id: Way; icon: typeof Wifi; mid: typeof Wifi; url: string; secure: boolean }[] = [
  { id: 'lan', icon: Wifi, mid: Router, url: 'http://192.168.1.20:4317', secure: false },
  { id: 'tailscale', icon: ShieldCheck, mid: Network, url: 'https://my-pc.tail-net.ts.net', secure: true },
  { id: 'domain', icon: Globe, mid: Cloud, url: 'https://claude.yourdomain.com', secure: true },
  { id: 'proxy', icon: Server, mid: Server, url: 'https://code.example.com', secure: true },
];

function Node({ icon: Icon, label, hl = false }: { icon: typeof Wifi; label: string; hl?: boolean }) {
  return (
    <div className="flex w-[76px] flex-none flex-col items-center gap-2 text-center sm:w-[112px]">
      <span
        className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border transition-colors sm:h-14 sm:w-14 ${
          hl ? 'border-accent/70 bg-accent/10 text-accent shadow-[0_0_40px_rgba(240,136,62,0.25)]' : 'border-line-strong bg-raised text-fg'
        }`}
      >
        <Icon size={22} aria-hidden="true" />
      </span>
      <span className="text-[12px] leading-tight text-fg sm:text-[13px]">{label}</span>
    </div>
  );
}

function Wire({ secure }: { secure: boolean }) {
  return (
    <span aria-hidden="true" className="relative mt-6 h-px min-w-3 flex-1 sm:mt-7">
      <span className={`absolute inset-0 border-t border-dashed ${secure ? 'border-accent/60' : 'border-line-strong'}`} />
      <span className="cc-flow absolute -top-[3px] left-0 h-[7px] w-[7px] rounded-full bg-accent shadow-[0_0_10px_rgba(240,136,62,0.8)]" />
    </span>
  );
}

/** Remote access: pick a way to connect, the path above the settings screenshot follows it. */
export function HomeAccess({ locale, t, alt }: { locale: Locale; t: Dict['remote']; alt: string }) {
  const [way, setWay] = useState<Way>('domain');
  const cur = WAYS.find((w) => w.id === way)!;
  const tags: Record<Way, { tag: string; hl: boolean }> = {
    lan: { tag: t.free, hl: false },
    tailscale: { tag: t.free, hl: false },
    domain: { tag: t.recommended, hl: true },
    proxy: { tag: t.manual, hl: false },
  };
  return (
    <section id="remote" className="relative isolate scroll-mt-24 overflow-hidden border-y border-line bg-[linear-gradient(180deg,#0d0f11,#0a0b0c)]">
      <div aria-hidden="true" className="pointer-events-none absolute -left-[10%] top-0 -z-10 h-full w-[60%] bg-[radial-gradient(closest-side,rgba(240,136,62,0.10),transparent)]" />
      <div className="mx-auto grid w-full max-w-[1280px] gap-12 px-6 py-[clamp(80px,10vw,136px)] sm:px-8 lg:grid-cols-12 lg:gap-16">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <div className="font-mono text-[13px] text-accent">{t.eyebrow}</div>
          <h2 className="m-0 text-balance font-display text-[clamp(34px,4.6vw,52px)] font-bold leading-[1.04] tracking-[-0.035em]">{t.title}</h2>
          <p className="m-0 text-[17px] leading-relaxed text-muted">{t.lead}</p>

          <div className="mt-5 flex flex-col gap-2" role="group" aria-label={t.pick}>
            {WAYS.map(({ id, icon: Icon }) => {
              const [title, body] = t[id];
              const on = id === way;
              const { tag, hl } = tags[id];
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setWay(id)}
                  className={`flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    on ? 'border-accent/70 bg-accent/[0.07]' : 'border-transparent hover:border-line-strong hover:bg-white/[0.02]'
                  }`}
                >
                  <Icon size={19} className={`flex-none ${on ? 'text-accent' : 'text-muted'}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-fg">{title}</span>
                    <span className="block text-sm text-muted">{body}</span>
                  </span>
                  <span className={`flex-none rounded-full border px-2 py-0.5 font-mono text-[11px] ${hl ? 'border-accent/60 text-accent' : 'border-line-strong text-faint'}`}>{tag}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7 lg:pt-6">
          <div className="rounded-2xl border border-white/[0.07] bg-[#0c0d0f] px-3 py-6 sm:px-7" aria-live="polite">
            <div className="flex items-start justify-between">
              <Node icon={Monitor} label={t.you} />
              <Wire secure={cur.secure} />
              <Node icon={cur.mid} label={t.via[way]} hl />
              <Wire secure={cur.secure} />
              <Node icon={Smartphone} label={t.device} />
            </div>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-line-strong bg-panel px-3 py-2 font-mono text-[12px] text-muted">
                {cur.secure ? <Lock size={13} className="flex-none text-ok" aria-hidden="true" /> : <Wifi size={13} className="flex-none text-faint" aria-hidden="true" />}
                <span className="truncate">{cur.url}</span>
              </div>
              <span className={`inline-flex flex-none items-center gap-1.5 self-start rounded-full border px-2.5 py-1 text-[12px] sm:self-auto ${cur.secure ? 'border-ok/40 text-ok' : 'border-line-strong text-faint'}`}>
                <ShieldCheck size={13} aria-hidden="true" /> {t.note[way]}
              </span>
            </div>
          </div>
          <Window url="" className="hidden sm:block">
            <Shot locale={locale} name="remote" alt={alt} sizes="(min-width: 1280px) 720px, (min-width: 1024px) 56vw, 92vw" />
          </Window>
        </div>
      </div>
    </section>
  );
}
