'use client';

import { useState } from 'react';
import { Cloud, Globe, Lock, Monitor, Network, Router, Server, ShieldCheck, Smartphone, Wifi } from 'lucide-react';
import type { Dict } from '@/i18n/dict/en';

type Way = 'lan' | 'tailscale' | 'domain' | 'proxy';

const WAYS: { id: Way; icon: typeof Wifi; mid: typeof Wifi; url: string; secure: boolean }[] = [
  { id: 'lan', icon: Wifi, mid: Router, url: 'http://192.168.1.20:4317', secure: false },
  { id: 'tailscale', icon: ShieldCheck, mid: Network, url: 'https://my-pc.tail-net.ts.net', secure: true },
  { id: 'domain', icon: Globe, mid: Cloud, url: 'https://claude.yourdomain.com', secure: true },
  { id: 'proxy', icon: Server, mid: Server, url: 'https://code.example.com', secure: true },
];

function Node({ icon: Icon, label, sub, hl = false }: { icon: typeof Wifi; label: string; sub?: string; hl?: boolean }) {
  return (
    <div className="flex w-[72px] flex-none flex-col items-center gap-2 text-center sm:w-[104px]">
      <span
        className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border transition-colors sm:h-16 sm:w-16 ${
          hl ? 'border-accent/70 bg-accent/10 text-accent shadow-[0_0_40px_rgba(240,136,62,0.25)]' : 'border-line-strong bg-raised text-fg'
        }`}
      >
        <Icon size={24} aria-hidden="true" />
      </span>
      <span className="text-[12px] leading-tight text-fg sm:text-[13px]">{label}</span>
      {sub && <span className="font-mono text-[10.5px] text-faint">{sub}</span>}
    </div>
  );
}

function Link_({ secure }: { secure: boolean }) {
  return (
    <span aria-hidden="true" className="relative mt-6 h-px min-w-3 flex-1 sm:mt-8">
      <span className={`absolute inset-0 border-t border-dashed ${secure ? 'border-accent/60' : 'border-line-strong'}`} />
      <span className="cc-flow absolute -top-[3px] left-0 h-[7px] w-[7px] rounded-full bg-accent shadow-[0_0_10px_rgba(240,136,62,0.8)]" />
    </span>
  );
}

/** The remote access section: pick a way to connect and the little diagram on the left follows it. */
export function HomeRemote({ t }: { t: Dict['remote'] }) {
  const [way, setWay] = useState<Way>('domain');
  const cur = WAYS.find((w) => w.id === way)!;
  const tags: Record<Way, { tag: string; hl: boolean }> = {
    lan: { tag: t.free, hl: false },
    tailscale: { tag: t.free, hl: false },
    domain: { tag: t.recommended, hl: true },
    proxy: { tag: t.manual, hl: false },
  };
  return (
    <div className="grid gap-10 rounded-[20px] border border-[#26292e] bg-panel p-[clamp(22px,5vw,56px)] lg:grid-cols-[1.05fr_1fr] lg:gap-14">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="font-mono text-[13px] text-accent">{t.eyebrow}</div>
        <h2 className="m-0 font-display text-[clamp(32px,4.5vw,44px)] font-bold leading-[1.05] tracking-[-0.03em]">{t.title}</h2>
        <p className="m-0 text-base leading-relaxed text-muted">{t.lead}</p>

        <div className="relative mt-4 overflow-hidden rounded-2xl border border-line bg-card px-3 py-6 sm:px-6" aria-live="polite">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(240,136,62,0.10),transparent_60%)]" />
          <div className="relative flex items-start justify-between">
            <Node icon={Monitor} label={t.you} sub="localhost:4317" />
            <Link_ secure={cur.secure} />
            <Node icon={cur.mid} label={t.via[way]} hl />
            <Link_ secure={cur.secure} />
            <Node icon={Smartphone} label={t.device} />
          </div>
          <div className="relative mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-line-strong bg-panel px-3 py-2 font-mono text-[12px] text-muted">
              {cur.secure ? <Lock size={13} className="flex-none text-ok" aria-hidden="true" /> : <Wifi size={13} className="flex-none text-faint" aria-hidden="true" />}
              <span className="truncate">{cur.url}</span>
            </div>
            <span
              className={`inline-flex flex-none items-center gap-1.5 self-start rounded-full border px-2.5 py-1 text-[12px] sm:self-auto ${
                cur.secure ? 'border-ok/40 text-ok' : 'border-line-strong text-faint'
              }`}
            >
              <ShieldCheck size={13} aria-hidden="true" /> {t.note[way]}
            </span>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-center gap-3" role="group" aria-label={t.pick}>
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
              className={`flex w-full items-center gap-3.5 rounded-xl border px-4 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                on ? 'border-accent bg-accent/[0.07]' : 'border-[#26292e] hover:border-line-strong hover:bg-raised/40'
              }`}
            >
              <span
                className={`inline-flex h-10 w-10 flex-none items-center justify-center rounded-xl border ${
                  on ? 'border-accent/60 text-accent' : 'border-line-strong text-muted'
                }`}
              >
                <Icon size={19} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-fg">{title}</span>
                  <span className={`rounded-full border px-2 py-0.5 font-mono text-[11px] sm:hidden ${hl ? 'border-accent/60 text-accent' : 'border-line-strong text-faint'}`}>{tag}</span>
                </span>
                <span className="block text-sm text-muted">{body}</span>
              </span>
              <span
                className={`hidden flex-none rounded-full border px-2 py-0.5 font-mono text-[11px] sm:inline-flex ${
                  hl ? 'border-accent/60 text-accent' : 'border-line-strong text-faint'
                }`}
              >
                {tag}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
