// Loading states: the boot screen while the app starts, and page skeletons shaped like the page that is coming.
// Skeletons fade in after 200ms (.skel-in), so a fast load shows nothing at all instead of a flash.
import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from './ui';

/**
 * The centred logo and progress bar. index.html shows the same markup before any script runs; the animations here
 * continue from where that one is (negative delays from page start), so the hand-over is seamless.
 */
export function BootScreen({ label }: { label?: string }) {
  const { t } = useTranslation();
  const since = typeof performance !== 'undefined' ? performance.now() : 0;
  return (
    <div className="boot" role="status" aria-live="polite" style={{ '--boot-t': `${-since}ms` } as CSSProperties}>
      <div className="boot-inner">
        <span className="boot-mark">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="4 17 10 11 4 5" /><line x1="12" x2="20" y1="19" y2="19" />
          </svg>
        </span>
        <span className="boot-bar"><span /></span>
        <span className="boot-label">{label ?? t('status.loading')}</span>
      </div>
    </div>
  );
}

/** One grey block. */
export function Skel({ w, h = 14, r, className, style }: { w?: number | string; h?: number | string; r?: number; className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={cx('skel block', className)} style={{ width: w, height: h, borderRadius: r, ...style }} />;
}

function Frame({ children, className }: { children: ReactNode; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={cx('skel-in', className)} role="status" aria-busy="true">
      <span className="sr-only">{t('status.loading')}</span>
      {children}
    </div>
  );
}

const Page = ({ children }: { children: ReactNode }) => (
  <div className="px-4 pt-3 pb-24 min-[900px]:pt-8 min-[900px]:px-8 min-[1400px]:px-10 min-[900px]:pb-8 flex flex-col gap-5 min-[900px]:gap-6 w-full box-border">{children}</div>
);

function Header({ right = true }: { right?: boolean }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-4 items-center">
      <div className="flex-[1_1_260px] min-w-0 flex flex-col gap-2.5">
        <Skel w="min(320px, 70%)" h={30} r={8} className="max-[899px]:hidden" />
        <Skel w={170} h={13} />
      </div>
      {right && <Skel w="min(280px, 100%)" h={40} r={10} />}
    </div>
  );
}

function CardSkel() {
  return (
    <div className="bg-surface border border-line rounded-[14px] p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2.5"><Skel w={34} h={34} r={9} /><Skel w="55%" h={15} /></div>
      <Skel w="80%" h={11} />
      <div className="flex gap-2"><Skel w={64} h={11} /><Skel w={48} h={11} /></div>
    </div>
  );
}

function CardGrid({ n = 8, min = 270 }: { n?: number; min?: number }) {
  return (
    <div className="grid gap-3.5" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${min}px), 1fr))` }}>
      {Array.from({ length: n }, (_, i) => <CardSkel key={i} />)}
    </div>
  );
}

function RowSkel({ i }: { i: number }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line last:border-b-0">
      <Skel w={28} h={28} r={8} />
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <Skel w={`${[62, 48, 70, 54, 40, 66][i % 6]}%`} h={13} />
        <Skel w={`${[38, 30, 44, 26, 34, 40][i % 6]}%`} h={10} />
      </div>
      <Skel w={44} h={10} className="max-[599px]:hidden" />
    </div>
  );
}

function Rows({ n = 7 }: { n?: number }) {
  return <div className="bg-surface border border-line rounded-[14px] overflow-hidden">{Array.from({ length: n }, (_, i) => <RowSkel key={i} i={i} />)}</div>;
}

/** Home: greeting, recent projects and recent chats. */
export function HomeSkeleton() {
  return (
    <Frame>
      <Page>
        <Header />
        <div className="grid gap-x-8 gap-y-7 min-[1300px]:grid-cols-[minmax(0,1.75fr)_minmax(340px,1fr)] items-start">
          <div className="flex flex-col gap-3"><Skel w={130} h={13} /><CardGrid n={6} /></div>
          <div className="flex flex-col gap-3"><Skel w={110} h={13} /><Rows n={5} /></div>
        </div>
      </Page>
    </Frame>
  );
}

/** Projects (cards) or Chats and Running (rows). */
export function ListSkeleton({ kind = 'rows' }: { kind?: 'cards' | 'rows' }) {
  return (
    <Frame>
      <Page>
        <Header />
        {kind === 'cards' ? <CardGrid n={9} /> : <Rows n={8} />}
      </Page>
    </Frame>
  );
}

/** A project: its header with tabs, then its chats. */
export function ProjectSkeleton() {
  return (
    <Frame className="flex flex-col min-h-full">
      <div className="border-b border-line px-4 min-[900px]:px-8 pt-3 min-[900px]:pt-5 flex flex-col gap-3.5">
        <div className="flex items-center gap-3">
          <Skel w={40} h={40} r={10} className="max-[899px]:hidden" />
          <div className="flex-1 flex flex-col gap-2"><Skel w="min(240px, 60%)" h={20} /><Skel w="min(320px, 80%)" h={11} /></div>
          <Skel w={130} h={40} r={10} className="max-[699px]:hidden" />
        </div>
        <div className="flex gap-5 pb-3">{[64, 70, 50, 42].map((w, i) => <Skel key={i} w={w} h={14} />)}</div>
      </div>
      <div className="px-4 min-[900px]:px-8 py-5 flex flex-col gap-4">
        <div className="flex gap-2">{[52, 72, 56].map((w, i) => <Skel key={i} w={w} h={30} r={15} />)}</div>
        <Rows n={6} />
      </div>
    </Frame>
  );
}

/** A chat: the bar on top, a few messages, the message box at the bottom. */
export function ChatSkeleton() {
  return (
    <Frame className="flex-1 min-h-0 flex flex-col h-full">
      <div className="border-b border-line px-3 min-[900px]:px-4 py-2.5 flex items-center gap-3">
        <Skel w={40} h={40} r={10} />
        <div className="flex-1 flex flex-col gap-2"><Skel w="min(260px, 60%)" h={14} /><Skel w="min(180px, 40%)" h={10} /></div>
        <Skel w={150} h={34} r={10} className="max-[699px]:hidden" />
      </div>
      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="mx-auto w-full px-4 py-6 flex flex-col gap-7" style={{ maxWidth: 'var(--chat-width, 820px)' }}>
          <div className="self-end w-[min(420px,75%)]"><Skel h={46} r={14} /></div>
          <div className="flex flex-col gap-2.5"><Skel w="92%" h={12} /><Skel w="86%" h={12} /><Skel w="64%" h={12} /></div>
          <Skel w="min(360px, 80%)" h={34} r={10} />
          <div className="flex flex-col gap-2.5"><Skel w="88%" h={12} /><Skel w="74%" h={12} /></div>
          <div className="self-end w-[min(300px,60%)]"><Skel h={38} r={14} /></div>
          <div className="flex flex-col gap-2.5"><Skel w="90%" h={12} /><Skel w="80%" h={12} /><Skel w="45%" h={12} /></div>
        </div>
      </div>
      <div className="px-4 pb-4 pt-2">
        <div className="mx-auto w-full" style={{ maxWidth: 'var(--chat-width, 820px)' }}><Skel h={104} r={16} /></div>
      </div>
    </Frame>
  );
}

/** A settings section: a couple of cards with rows. */
export function SettingsSkeleton() {
  return (
    <Frame className="flex flex-col gap-4">
      {[3, 2].map((n, c) => (
        <div key={c} className="bg-surface border border-line rounded-2xl p-4 min-[900px]:p-5 flex flex-col gap-4">
          <div className="flex items-start gap-3.5"><Skel w={22} h={22} r={6} /><div className="flex-1 flex flex-col gap-2"><Skel w={160} h={15} /><Skel w="70%" h={11} /></div><Skel w={40} h={22} r={11} /></div>
          {Array.from({ length: n }, (_, i) => <Skel key={i} w={`${[90, 75, 60][i]}%`} h={12} />)}
        </div>
      ))}
    </Frame>
  );
}

/** A small panel or list inside a page (files, git, a card). */
export function BlockSkeleton({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <Frame className={cx('p-4 flex flex-col gap-3', className)}>
      {Array.from({ length: rows }, (_, i) => <Skel key={i} w={`${[70, 55, 82, 48, 64][i % 5]}%`} h={12} />)}
    </Frame>
  );
}
