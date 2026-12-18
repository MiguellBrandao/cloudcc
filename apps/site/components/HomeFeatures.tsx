import {
  ArrowUp,
  BellRing,
  Check,
  FolderOpen,
  GitBranch,
  MessageSquare,
  Network,
  Paperclip,
  Puzzle,
  ShieldQuestion,
  Smartphone,
  Terminal,
  Users,
} from 'lucide-react';
import type { Dict } from '@/i18n/dict/en';

type Tile = { icon: typeof Terminal; c: string[] };

const CARD = 'relative flex flex-col overflow-hidden rounded-2xl border border-line bg-panel';

function TileIcon({ icon: Icon }: { icon: Tile['icon'] }) {
  return (
    <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-line-strong bg-raised text-accent">
      <Icon size={19} aria-hidden="true" />
    </span>
  );
}

function TileText({ icon, c: [title, body], big = false }: Tile & { big?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <TileIcon icon={icon} />
      <h3 className={`m-0 font-semibold ${big ? 'font-display text-[22px] tracking-[-0.01em]' : 'text-lg'}`}>{title}</h3>
      <p className="m-0 text-[15px] leading-relaxed text-muted">{body}</p>
    </div>
  );
}

/** A small product window drawn in HTML: the frame every visual in the grid sits in. */
function Frame({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div aria-hidden="true" className={`rounded-xl border border-line-strong bg-card text-left shadow-[0_20px_60px_rgba(0,0,0,0.35)] ${className}`}>
      {children}
    </div>
  );
}

function ChatVisual({ t, m }: { t: Dict['mock']; m: Dict['features']['mock'] }) {
  return (
    <Frame className="flex h-full flex-col text-[13px] leading-relaxed">
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-[12px] text-faint">
        <span className="h-2 w-2 rounded-full bg-ok" />
        <span className="text-muted">acme-store</span>
        <span>·</span>
        <span className="truncate">{t.task}</span>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 p-4">
      {/* an earlier turn, so the window reads like a chat already under way */}
      <div className="rounded-lg border border-line bg-panel px-3 py-2 font-mono text-[11.5px] leading-[1.8] text-muted opacity-70">
        <span className="text-ok">✓ Glob</span> src/**/*.ts <span className="text-faint">· 42 files</span>
        <br />
        <span className="text-ok">✓ Grep</span> discount <span className="text-faint">· 6 matches</span>
        <br />
        <span className="text-ok">✓ Read</span> src/lib/checkout.ts
      </div>
      <div className="max-w-[85%] self-end rounded-xl bg-raised px-3.5 py-2.5">{t.user}</div>
      <div className="max-w-[90%] text-[#c9cbcf]">{t.claude}</div>
      <div className="rounded-lg border border-line bg-panel px-3 py-2 font-mono text-[11.5px] leading-[1.8] text-muted">
        <span className="text-ok">✓ Read</span> src/lib/cart.ts
        <br />
        <span className="text-ok">✓ Edit</span> src/lib/payments.ts <span className="text-ok">+18</span> <span className="text-bad">−1</span>
      </div>
      <div className="flex flex-col items-start gap-3 rounded-lg sm:flex-row sm:items-center border border-accent/50 bg-accent/[0.06] px-3 py-2.5">
        <ShieldQuestion size={16} className="hidden flex-none text-accent sm:block" />
        <span className="w-full min-w-0 sm:w-auto sm:flex-1">
          <span className="block text-fg">{m.wants}</span>
          <span className="font-mono text-[11.5px] text-muted">pnpm test</span>
        </span>
        <span className="flex gap-2">
          <span className="rounded-md bg-accent px-3 py-1 text-[12px] font-semibold text-ink">{m.allow}</span>
          <span className="rounded-md border border-line-strong px-3 py-1 text-[12px] text-muted">{m.deny}</span>
        </span>
      </div>
      <div className="mt-1 flex items-center gap-2 rounded-xl border border-line-strong bg-panel px-3 py-2.5 text-faint">
        <Paperclip size={14} className="flex-none" />
        <span className="min-w-0 flex-1 truncate">{t.composer}</span>
        <span className="hidden flex-none gap-1.5 font-mono text-[11px] sm:flex">
          <span className="rounded-md border border-line-strong px-1.5 py-0.5">Opus 5.5</span>
          <span className="rounded-md border border-line-strong px-1.5 py-0.5">High</span>
          <span className="rounded-md border border-accent/60 px-1.5 py-0.5 text-accent">Plan</span>
        </span>
        <span className="inline-flex h-6 w-6 flex-none items-center justify-center rounded-md bg-accent text-ink">
          <ArrowUp size={14} strokeWidth={2.5} />
        </span>
      </div>
      </div>
    </Frame>
  );
}

function AgentVisual() {
  const kids = [
    { name: 'Explore', note: 'src/lib', live: true },
    { name: 'Plan', note: 'checkout', live: false },
  ];
  return (
    <Frame className="p-3.5 font-mono text-[11.5px]">
      <div className="flex items-center gap-2 text-fg">
        <span className="h-2 w-2 rounded-full bg-accent" /> Claude
      </div>
      <div className="ml-[3px] mt-1 flex flex-col gap-1.5 border-l border-line-strong pl-3.5 pt-1">
        {kids.map((k) => (
          <div key={k.name} className="flex items-center gap-2 rounded-md border border-line bg-panel px-2 py-1.5 text-muted">
            {k.live ? (
              <span className="relative flex h-2 w-2 flex-none">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
            ) : (
              <Check size={12} className="flex-none text-ok" />
            )}
            <span className="text-fg">{k.name}</span>
            <span className="ml-auto truncate text-faint">{k.note}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

function UsageVisual({ m }: { m: Dict['features']['mock'] }) {
  const rows = [
    { name: `${m.personal} · Max`, a: 38, b: 61 },
    { name: `${m.work} · Pro`, a: 72, b: 24 },
  ];
  return (
    <Frame className="flex flex-col gap-3 p-3.5 text-[12px]">
      {rows.map((r) => (
        <div key={r.name} className="flex flex-col gap-1.5">
          <div className="text-fg">{r.name}</div>
          {[
            [m.session, r.a],
            [m.weekly, r.b],
          ].map(([label, v]) => (
            <div key={label} className="flex items-center gap-2 text-faint">
              <span className="w-[72px] flex-none truncate">{label}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised">
                <span className={`block h-full rounded-full ${Number(v) > 70 ? 'bg-accent' : 'bg-ok'}`} style={{ width: `${v}%` }} />
              </span>
              <span className="w-8 flex-none text-right font-mono text-[11px]">{v}%</span>
            </div>
          ))}
        </div>
      ))}
    </Frame>
  );
}

function AppsVisual({ m }: { m: Dict['features']['mock'] }) {
  return (
    <div aria-hidden="true">
      <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line-strong bg-card px-3 py-2.5 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
        <span className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-accent text-ink">
          <Terminal size={15} strokeWidth={2.4} />
        </span>
        <span className="min-w-0 flex-1 text-[12px] leading-snug">
          <span className="flex justify-between gap-2 text-faint">
            <span className="font-semibold text-fg">CloudCC</span>
            <span>{m.now}</span>
          </span>
          <span className="block text-muted">{m.alert}</span>
        </span>
        <Smartphone size={16} className="flex-none text-faint" />
      </div>
    </div>
  );
}

function TerminalVisual() {
  const keys = ['Esc', 'Tab', 'Ctrl', '↑', '↓', '←', '→'];
  return (
    <Frame className="overflow-hidden font-mono text-[12px]">
      <div className="flex items-center gap-1 border-b border-line px-2 pt-2">
        {['claude', 'dev', 'zsh'].map((tab, i) => (
          <span
            key={tab}
            className={`rounded-t-md px-3 py-1.5 ${i === 0 ? 'border border-b-0 border-line-strong bg-panel text-fg' : 'text-faint'}`}
          >
            {tab}
          </span>
        ))}
        <span className="px-2 text-faint">+</span>
      </div>
      <div className="bg-panel px-3.5 py-3 leading-[1.8] text-muted">
        <span className="text-dim">$</span> <span className="text-fg">claude</span>
        <br />
        <span className="text-accent">✻</span> Welcome to Claude Code
        <br />
        <span className="text-ok">✓</span> pnpm test · 8 passed
        <br />
        <span className="text-dim">&gt;</span> <span className="inline-block h-[13px] w-[7px] translate-y-[2px] bg-fg/80" />
      </div>
      <div className="flex gap-1.5 overflow-hidden border-t border-line px-2.5 py-2">
        {keys.map((k) => (
          <span key={k} className="flex-none rounded-md border border-line-strong bg-raised px-2 py-1 text-[11px] text-muted">
            {k}
          </span>
        ))}
      </div>
    </Frame>
  );
}

/** Home page features: a bento grid. 6 columns on desktop, 2 on tablets, 1 on phones; no empty cells at any size. */
export function HomeFeatures({ t }: { t: Dict }) {
  const f = t.features;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
      {/* Chat: the big one, two rows tall. */}
      <div className={`${CARD} gap-7 p-7 md:col-span-2 lg:col-span-4 lg:row-span-2`}>
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[70%] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative max-w-[520px]">
          <TileText icon={MessageSquare} c={f.chat} big />
        </div>
        <div className="relative flex min-h-0 flex-1 flex-col">
          <ChatVisual t={t.mock} m={f.mock} />
        </div>
      </div>

      <div className={`${CARD} gap-5 p-6 lg:col-span-2`}>
        <TileText icon={Network} c={f.agents} />
        <div className="mt-auto">
          <AgentVisual />
        </div>
      </div>

      <div className={`${CARD} gap-5 p-6 lg:col-span-2`}>
        <TileText icon={Users} c={f.accounts} />
        <div className="mt-auto">
          <UsageVisual m={f.mock} />
        </div>
      </div>

      {[
        { icon: FolderOpen, c: f.files },
        { icon: GitBranch, c: f.git },
        { icon: Puzzle, c: f.plugins },
      ].map((tile) => (
        <div key={tile.c[0]} className={`${CARD} p-6 lg:col-span-2`}>
          <TileText {...tile} />
        </div>
      ))}

      <div className={`${CARD} gap-5 p-6 lg:col-span-2`}>
        <TileText icon={BellRing} c={f.apps} />
        <div className="mt-auto">
          <AppsVisual m={f.mock} />
        </div>
      </div>

      {/* Terminal: wide, text beside the visual on desktop. */}
      <div className={`${CARD} gap-7 p-7 md:col-span-2 lg:col-span-4 lg:flex-row lg:items-center`}>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-0 h-56 w-[60%] rounded-full bg-accent/[0.07] blur-3xl" />
        <div className="relative lg:max-w-[300px] lg:flex-none">
          <TileText icon={Terminal} c={f.shell} big />
        </div>
        <div className="relative min-w-0 flex-1">
          <TerminalVisual />
        </div>
      </div>
    </div>
  );
}
