import { Link } from 'react-router';
import { Gauge } from 'lucide-react';
import type { ProfileUsage, UsageWindow } from '@shared/api';
import { barColor, resetsIn, useUsage } from '../lib/usage';
import { cx } from './ui';

export function Bar({ w, className }: { w?: UsageWindow; className?: string }) {
  const p = Math.min(100, Math.max(0, w?.percent ?? 0));
  return (
    <span className={cx('block h-1.5 rounded-full bg-line2 overflow-hidden', className)}>
      <span className="block h-full rounded-full transition-[width]" style={{ width: `${p}%`, background: barColor(p) }} />
    </span>
  );
}

function headline(u: ProfileUsage) {
  // The window closest to its limit is what matters right now.
  const w = [u.fiveHour, u.sevenDay].filter(Boolean).sort((a, b) => b!.percent - a!.percent)[0];
  return w;
}

/** Sidebar: one compact bar per profile; opens the Usage page. */
export function SidebarUsage() {
  const { usage } = useUsage();
  if (!usage) return null;
  const shown = usage.filter((u) => u.available);
  if (!shown.length) return null;
  const multi = usage.length > 1;
  return (
    <Link to="/usage" className="shrink-0 no-underline text-inherit flex flex-col gap-2 rounded-lg px-2.5 py-2 hover:bg-hover" title="Plan usage">
      {shown.slice(0, 3).map((u) => {
        const w = headline(u);
        return (
          <span key={u.profileId} className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-[12px] text-muted">
              <Gauge size={13} className="shrink-0" />
              <span className="flex-1 truncate">{multi ? u.label : 'Usage'}{w === u.sevenDay ? ' · week' : ' · 5h'}</span>
              <span className="text-soft tabular-nums">{Math.round(w?.percent ?? 0)}%</span>
            </span>
            <Bar w={w} />
          </span>
        );
      })}
    </Link>
  );
}

/** Phone home: a small card with the same numbers. */
export function UsageStrip() {
  const { usage } = useUsage();
  const shown = usage?.filter((u) => u.available) ?? [];
  if (!shown.length) return null;
  return (
    <Link to="/usage" className="no-underline text-fg flex flex-col gap-2.5 bg-surface border border-line rounded-2xl px-4 py-3">
      {shown.slice(0, 3).map((u) => (
        <span key={u.profileId} className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2 text-[13px]">
            <Gauge size={14} className="text-muted" />
            <span className="flex-1 truncate text-soft">{usage!.length > 1 ? u.label : 'Plan usage'}</span>
            <span className="text-muted">5h <b className="text-fg font-medium tabular-nums">{Math.round(u.fiveHour?.percent ?? 0)}%</b></span>
            <span className="text-muted">week <b className="text-fg font-medium tabular-nums">{Math.round(u.sevenDay?.percent ?? 0)}%</b></span>
          </span>
          <Bar w={headline(u)} />
        </span>
      ))}
    </Link>
  );
}

export function WindowRow({ title, w }: { title: string; w?: UsageWindow }) {
  if (!w) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline gap-2 text-[14px]">
        <span className="flex-1 text-soft">{title}</span>
        <span className="font-semibold tabular-nums" style={{ color: w.blocked ? 'var(--color-danger)' : undefined }}>{Math.round(w.percent)}%{w.blocked ? ' · limit reached' : ''}</span>
      </div>
      <Bar w={w} className="h-2" />
      {w.resetsAt && <div className="text-[12px] text-dim">Resets in {resetsIn(w.resetsAt)} · {new Date(w.resetsAt).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</div>}
    </div>
  );
}
