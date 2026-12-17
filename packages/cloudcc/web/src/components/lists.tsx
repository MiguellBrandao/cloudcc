import { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Activity, Bell, Folder, GitBranch, MessageSquare, Monitor, Pin, Search, Sparkles, Terminal } from 'lucide-react';
import type { Project, SessionSummary, TerminalInfo } from '@shared/api';
import { runningFor, shortPath, timeAgo, tintFor } from '../lib/format';
import { Badge, cx } from './ui';

/** Page wrapper for list pages: fills the width on any screen. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <main className={cx('px-4 pt-2 pb-24 min-[900px]:pt-8 min-[900px]:px-8 min-[1400px]:px-10 min-[900px]:pb-8 flex flex-col gap-5 min-[900px]:gap-6 w-full box-border', className)}>{children}</main>;
}

export function PageHeader({ title, subtitle, icon, right }: { title: React.ReactNode; subtitle?: React.ReactNode; icon?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-4 items-center">
      <div className="flex-[1_1_260px] min-w-0">
        <h1 className="max-[899px]:hidden m-0 flex items-center gap-2.5 font-display text-[clamp(24px,2.4vw,32px)] tracking-tight">{icon}{title}</h1>
        {subtitle && <div className="text-[14px] text-muted min-[900px]:mt-1">{subtitle}</div>}
      </div>
      {right}
    </div>
  );
}

export const SearchBox = forwardRef<HTMLInputElement, { value: string; onChange: (v: string) => void; placeholder: string; className?: string }>(
  function SearchBox({ value, onChange, placeholder, className }, ref) {
    const { t } = useTranslation('lists');
    return (
      <label className={cx('flex-[1_1_320px] max-w-[520px] max-[699px]:max-w-none flex items-center gap-2.5 bg-surface border border-line rounded-[10px] px-3.5 min-h-11 text-muted focus-within:border-accent', className)}>
        <Search size={16} className="shrink-0" /><span className="sr-only">{t('search')}</span>
        <input ref={ref} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="flex-1 min-w-0 bg-transparent border-0 outline-none text-fg text-[14px]" />
      </label>
    );
  },
);

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="m-0 flex items-center gap-2 text-[13px] font-medium text-soft uppercase tracking-[.08em]">{children}</h2>
      {right}
    </div>
  );
}

export function SeeAll({ to, children }: { to: string; children?: React.ReactNode }) {
  const { t } = useTranslation('lists');
  return <Link to={to} className="text-[13px] text-muted hover:text-fg no-underline">{children ?? t('seeAll')}</Link>;
}

export function ProjectGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))' }}>{children}</div>;
}

export function ProjectCard({ p, badges }: { p: Project; badges?: string[] }) {
  return (
    <Link to={`/p/${p.id}`} className="no-underline text-fg bg-surface border border-line rounded-[14px] p-4 flex flex-col gap-3 hover:border-line3 transition-colors min-w-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-[34px] h-[34px] rounded-[9px] bg-chip inline-flex items-center justify-center font-display font-bold shrink-0" style={{ color: tintFor(p.name) }}>{p.name[0]?.toUpperCase()}</span>
        <span className="flex-1 min-w-0 font-semibold text-[16px] truncate">{p.name}</span>
        {p.pinned && <Pin size={14} className="text-muted shrink-0" />}
        {badges?.map((b) => <Badge key={b}>{b}</Badge>)}
      </div>
      <div className="font-mono text-[12px] text-dim truncate">{shortPath(p.path)}</div>
      <div className="flex items-center gap-3.5 text-[13px] text-muted min-w-0">
        <span className="inline-flex items-center gap-1.5"><MessageSquare size={13} />{p.sessionCount}</span>
        {p.branch && <span className="inline-flex items-center gap-1.5 min-w-0"><GitBranch size={13} className="shrink-0" /><span className="truncate">{p.branch}</span></span>}
        {p.runningCount > 0 && <span className="inline-flex items-center gap-1.5 text-ok"><Activity size={13} />{p.runningCount}</span>}
        <span className="ml-auto whitespace-nowrap">{timeAgo(p.lastActivity)}</span>
      </div>
    </Link>
  );
}

export function StatusDot({ s }: { s: Pick<SessionSummary, 'status'> }) {
  const { t } = useTranslation('lists');
  const color = s.status === 'running' ? '#3FB97A' : s.status === 'waiting' ? 'var(--color-accent)' : '#6E7177';
  return <span className={cx('w-[9px] h-[9px] rounded-full shrink-0', s.status !== 'idle' && 'animate-pulse')} style={{ background: color }} title={t(`status.${s.status}`)} />;
}

/** One session per row. On a phone the folder and time move under the title. */
export function SessionRows({ list, badge, showFolder = true }: { list: SessionSummary[]; badge?: (s: SessionSummary) => string | undefined; showFolder?: boolean }) {
  return (
    <div className="flex flex-col border border-line rounded-[14px] overflow-hidden bg-sunken">
      {list.map((c) => {
        const b = badge?.(c);
        return (
          <Link key={c.profileId + c.id} to={`/s/${c.profileId}/${c.id}`}
            className="no-underline text-fg flex items-center gap-3 px-4 py-3 border-b border-line last:border-b-0 hover:bg-surface min-w-0">
            <StatusDot s={c} />
            <span className="flex-1 min-w-0 flex flex-col gap-0.5">
              <span className="text-[15px] truncate">{c.title}</span>
              {c.lastPreview && <span className="text-[13px] text-muted truncate">{c.lastPreview}</span>}
              <span className="min-[700px]:hidden text-[12px] text-dim truncate">{timeAgo(c.lastActivity)}{showFolder ? ` · ${shortPath(c.cwd)}` : ''}</span>
            </span>
            {b && <Badge className="max-[699px]:hidden">{b}</Badge>}
            {showFolder && <span className="max-[699px]:hidden font-mono text-[12px] text-dim truncate max-w-[34%] min-[1600px]:max-w-[480px]">{shortPath(c.cwd)}</span>}
            <span className="max-[699px]:hidden text-[13px] text-muted min-w-[76px] text-right whitespace-nowrap">{timeAgo(c.lastActivity)}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function RunningCard({ s, project }: { s: SessionSummary; project?: string }) {
  const { t } = useTranslation('lists');
  const waiting = s.status === 'waiting';
  const external = s.liveSource === 'external';
  return (
    <Link to={`/s/${s.profileId}/${s.id}${external ? '?view=chat' : ''}`}
      className={cx('no-underline text-fg rounded-[14px] p-4 flex flex-col gap-2 border min-w-0', waiting ? 'bg-accent-bg border-accent' : 'bg-surface border-line hover:border-line3')}>
      <div className="flex justify-between gap-2 text-[12px] text-muted min-w-0">
        <span className="truncate">{project ?? shortPath(s.cwd)}</span>
        {waiting ? <span className="inline-flex items-center gap-1 text-accent whitespace-nowrap"><Bell size={12} /> {t('card.needsApproval')}</span>
          : external ? <span className="whitespace-nowrap">{t('card.inAnotherApp')}{s.pid ? ` · ${t('card.pid', { pid: s.pid })}` : ''}</span>
            : <span className="text-ok whitespace-nowrap inline-flex items-center gap-1.5"><span className="w-[7px] h-[7px] rounded-full bg-ok animate-pulse" />{t('card.working')}</span>}
      </div>
      <div className="font-semibold text-[15px] truncate">{s.title}</div>
      <div className="flex items-center gap-1.5 font-mono text-[12px] text-muted min-w-0">{external ? <Monitor size={12} className="shrink-0" /> : <Terminal size={12} className="shrink-0" />}<span className="truncate">{s.lastPreview || s.model || '…'}</span></div>
    </Link>
  );
}

/** A CloudCC terminal with a command running. Opens that project's Terminal view on this tab. */
export function TerminalCard({ t, project }: { t: TerminalInfo; project?: string }) {
  const { t: tr } = useTranslation('lists');
  const to = t.projectId ? `/p/${t.projectId}/terminal?term=${t.id}` : `/new?cwd=${encodeURIComponent(t.root)}&view=terminal&term=${t.id}`;
  return (
    <Link to={to} className="no-underline text-fg rounded-[14px] p-4 flex flex-col gap-2 border min-w-0 bg-surface border-line hover:border-line3">
      <div className="flex justify-between gap-2 text-[12px] text-muted min-w-0">
        <span className="truncate">{project ?? shortPath(t.root)}</span>
        <span className="text-ok whitespace-nowrap inline-flex items-center gap-1.5"><span className="w-[7px] h-[7px] rounded-full bg-ok animate-pulse" />{t.runningSince ? runningFor(t.runningSince) : tr('card.running')}</span>
      </div>
      <div className="font-semibold text-[15px] truncate font-mono inline-flex items-center gap-2 min-w-0">
        {t.kind === 'claude' ? <Sparkles size={14} className="text-accent shrink-0" /> : <Terminal size={14} className="text-muted shrink-0" />}
        <span className="truncate">{t.label}</span>{t.renamed && <span className="text-[12px] font-normal text-muted truncate">{t.process}</span>}
      </div>
      <div className="flex items-center gap-1.5 font-mono text-[12px] text-muted min-w-0"><Folder size={12} className="shrink-0" /><span className="truncate">{shortPath(t.cwd)}</span></div>
    </Link>
  );
}

export function RunningGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>{children}</div>;
}
