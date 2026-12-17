import { useState } from 'react';
import { ChevronRight, Gauge, RefreshCw } from 'lucide-react';
import type { ProfileUsage, UsageWindow } from '@shared/api';
import { barColor, resetsAt, resetsIn, useUsage } from '../lib/usage';
import { FloatBox } from './FloatBox';
import { cx, Spinner } from './ui';
import { useTranslation } from 'react-i18next';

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
  return [u.fiveHour, u.sevenDay, ...(u.scoped ?? []).map((s) => s.window)].filter(Boolean).sort((a, b) => b!.percent - a!.percent)[0];
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Sidebar: one compact bar per profile; opens the usage box. */
export function SidebarUsage() {
  const { t } = useTranslation('usage');
  const { usage } = useUsage();
  const [open, setOpen] = useState(false);
  const shown = usage?.filter((u) => u.available) ?? [];
  if (!shown.length) return null;
  const multi = shown.length > 1;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} title={t('planUsage')}
        className="shrink-0 w-full text-left bg-transparent border-0 text-inherit flex flex-col gap-2 rounded-lg px-2.5 py-2 hover:bg-hover">
        {shown.slice(0, 3).map((u) => {
          const w = headline(u);
          return (
            <span key={u.profileId} className="flex flex-col gap-1">
              <span className="flex items-center gap-1.5 text-[12px] text-muted">
                <Gauge size={13} className="shrink-0" />
                <span className="flex-1 truncate">{multi ? u.label : t('usage')}</span>
                <span className="text-soft tabular-nums">{Math.round(w?.percent ?? 0)}%</span>
              </span>
              <Bar w={w} />
            </span>
          );
        })}
      </button>
      {open && <UsageBox place="sidebar" onClose={() => setOpen(false)} />}
    </>
  );
}

/** Phone home: a small card with the same numbers; opens the usage sheet. */
export function UsageStrip() {
  const { t } = useTranslation('usage');
  const { usage } = useUsage();
  const [open, setOpen] = useState(false);
  const shown = usage?.filter((u) => u.available) ?? [];
  if (!shown.length) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="w-full text-left text-fg flex flex-col gap-3 bg-surface border border-line rounded-2xl px-4 py-3.5">
        {shown.slice(0, 3).map((u) => {
          const w = headline(u);
          return (
            <span key={u.profileId} className="flex flex-col gap-1.5">
              <span className="flex items-center gap-2 text-[13.5px]">
                <Gauge size={15} className="text-muted shrink-0" />
                <span className="flex-1 truncate text-soft">{shown.length > 1 ? u.label : t('planUsage')}</span>
                <span className="font-semibold tabular-nums">{Math.round(w?.percent ?? 0)}%</span>
                <ChevronRight size={15} className="text-dim" />
              </span>
              <Bar w={w} />
            </span>
          );
        })}
      </button>
      {open && <UsageBox onClose={() => setOpen(false)} />}
    </>
  );
}

/** The "Account and usage" box, like /usage in Claude Code. */
export function UsageBox({ onClose, place = 'composer', profileId }: { onClose: () => void; place?: 'composer' | 'sidebar' | 'center'; profileId?: string }) {
  const { t } = useTranslation('usage');
  const { refresh, loading } = useUsage();
  return (
    <FloatBox title={t('title')} onClose={onClose} place={place} width={420}
      footer={(
        <div className="flex items-center gap-3 text-[13px]">
          <a href="https://claude.ai/settings/usage" target="_blank" rel="noopener noreferrer" className="flex-1 text-info no-underline hover:underline">{t('manage')}</a>
          <button type="button" onClick={() => void refresh()} className="inline-flex items-center gap-1.5 bg-transparent border-0 text-muted hover:text-fg text-[12.5px]">
            {loading ? <Spinner size={12} /> : <RefreshCw size={12} />}{t('refresh')}
          </button>
        </div>
      )}>
      <UsageContent profileId={profileId} />
    </FloatBox>
  );
}

export function UsageContent({ profileId }: { profileId?: string }) {
  const { t } = useTranslation('usage');
  const { usage, error } = useUsage();
  const [sel, setSel] = useState<string | undefined>(profileId);
  if (!usage) return error ? <div className="px-4 pb-4 text-[13px] text-del">{error}</div> : <div className="flex items-center gap-2 px-4 pb-4 text-[13px] text-muted"><Spinner size={14} />{t('asking')}</div>;
  if (!usage.length) return <div className="px-4 pb-4 text-[13px] text-muted">{t('noProfile')}</div>;
  const current = usage.find((u) => u.profileId === sel) ?? usage[0];
  return (
    <div className="flex flex-col min-h-0">
      {usage.length > 1 && (
        <div className="flex gap-1 mx-4 mb-2 p-1 rounded-lg bg-sunken border border-line shrink-0 overflow-x-auto" role="tablist">
          {usage.map((u) => {
            const w = u.available ? headline(u) : undefined;
            return (
              <button key={u.profileId} type="button" role="tab" aria-selected={u.profileId === current.profileId} onClick={() => setSel(u.profileId)}
                className={cx('flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 rounded-md border-0 px-2.5 min-h-8 text-[13px] whitespace-nowrap',
                  u.profileId === current.profileId ? 'bg-raised text-fg' : 'bg-transparent text-muted hover:text-fg')}>
                <span className="truncate">{u.label}</span>
                {w && <span className="tabular-nums text-[11.5px]" style={{ color: barColor(w.percent) }}>{Math.round(w.percent)}%</span>}
              </button>
            );
          })}
        </div>
      )}
      <div className="overflow-y-auto px-4 pb-4">
        <ProfileUsageView u={current} />
      </div>
    </div>
  );
}

function ProfileUsageView({ u }: { u: ProfileUsage }) {
  const { t } = useTranslation('usage');
  const plan = u.plan ? t('plan', { plan: cap(u.plan) }) : null;
  return (
    <div className="flex flex-col">
      <div className="pb-3 border-b border-line">
        <div className="font-semibold text-[14px] text-fg truncate">{u.email ?? u.label}</div>
        <div className="text-[13px] text-muted truncate">{[plan, u.organization].filter(Boolean).join(' · ') || t('account')}</div>
      </div>
      {u.available ? (
        <div className="flex flex-col gap-4 pt-3.5">
          <LimitRow title={t('limits.fiveHour')} w={u.fiveHour} />
          <LimitRow title={t('limits.weekly')} w={u.sevenDay} />
          <LimitRow title={t('limits.opus')} w={u.sevenDayOpus} />
          <LimitRow title={t('limits.sonnet')} w={u.sevenDaySonnet} />
          {u.scoped?.map((s) => <LimitRow key={s.name} title={t('limits.scoped', { name: s.name })} w={s.window} />)}
        </div>
      ) : (
        <div className="pt-3.5 text-[13px] text-muted">{u.error ? t('readError', { error: u.error }) : t('notApplicable')}</div>
      )}
    </div>
  );
}

function LimitRow({ title, w }: { title: string; w?: UsageWindow }) {
  const { t } = useTranslation('usage');
  if (!w) return null;
  const pct = Math.round(w.percent);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline gap-2 text-[13.5px]">
        <span className="flex-1 text-fg">{title}</span>
        <span className={cx('tabular-nums', pct > 0 ? 'font-semibold text-fg' : 'text-muted')} style={{ color: w.blocked ? 'var(--color-danger)' : undefined }}>
          {w.blocked ? t('limitReached') : `${pct}%`}
        </span>
      </div>
      {w.resetsAt && <div className="text-[12px] text-muted -mt-1">{t('resets', { at: resetsAt(w.resetsAt), in: resetsIn(w.resetsAt) })}</div>}
      <Bar w={w} className="h-2" />
    </div>
  );
}
