import { useMemo, useState } from 'react';
import { ListSkeleton } from '../components/Skeletons';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Activity, FolderKanban, MessagesSquare, Plus } from 'lucide-react';
import { useApp } from '../lib/appContext';
import { cx, EmptyState } from '../components/ui';
import { AddProjectButton } from '../components/AddProject';
import { Page, PageHeader, ProjectCard, ProjectGrid, RunningCard, RunningGrid, SearchBox, SessionRows, TerminalCard } from '../components/lists';

function CreateButton({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className="max-[899px]:hidden shrink-0 no-underline inline-flex items-center gap-2 bg-fg text-bg rounded-[10px] px-4 min-h-11 text-[14px] font-semibold">
      <Plus size={16} />{children}
    </Link>
  );
}

function useFilter() {
  const { profileFilter } = useApp();
  return (ids: string[]) => profileFilter === 'all' || ids.includes(profileFilter);
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-0.5 bg-surface border border-line rounded-[10px] p-[3px] shrink-0">
      {options.map(([v, l]) => (
        <button key={v} type="button" onClick={() => onChange(v)} aria-pressed={value === v}
          className={cx('px-3 min-h-9 rounded-[8px] text-[13px] border-0', value === v ? 'bg-line2 text-fg' : 'bg-transparent text-muted hover:text-fg')}>{l}</button>
      ))}
    </div>
  );
}

export function ProjectsPage() {
  const { overview, multiProfile, profileLabel } = useApp();
  const { t } = useTranslation('lists');
  const inFilter = useFilter();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'recent' | 'name'>('recent');
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return (overview?.projects ?? []).filter((p) => inFilter(p.profileIds) && (!ql || p.name.toLowerCase().includes(ql) || p.path.toLowerCase().includes(ql)))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (sort === 'name' ? a.name.localeCompare(b.name) : b.lastActivity - a.lastActivity));
  }, [overview, q, sort, inFilter]);
  if (!overview) return <ListSkeleton kind="cards" />;
  return (
    <Page>
      <PageHeader icon={<FolderKanban size={26} className="text-muted" />} title={t('projects.title')} subtitle={t('projects.subtitle', { count: list.length })}
        right={<div className="flex flex-wrap gap-2.5 flex-[2_1_600px] justify-end max-[699px]:justify-stretch">
          <SearchBox value={q} onChange={setQ} placeholder={t('projects.search')} className="min-[700px]:flex-[1_1_220px]" />
          <Segmented value={sort} onChange={setSort} options={[['recent', t('projects.sortRecent')], ['name', t('projects.sortName')]]} />
          <AddProjectButton />
          <CreateButton to="/new">{t('newSession')}</CreateButton>
        </div>} />
      {list.length ? (
        <ProjectGrid>{list.map((p) => <ProjectCard key={p.id} p={p} badges={multiProfile ? p.profileIds.map(profileLabel) : undefined} />)}</ProjectGrid>
      ) : (
        <EmptyState icon={<FolderKanban size={26} />} title={q ? t('projects.noMatching') : t('projects.none')}>
          {q ? t('projects.tryAnother') : t('projects.explain')}
        </EmptyState>
      )}
    </Page>
  );
}

export function ChatsPage() {
  const { overview, multiProfile, profileLabel, status } = useApp();
  const { t } = useTranslation('lists');
  const inFilter = useFilter();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return (overview?.chats ?? []).filter((s) => inFilter([s.profileId]) && (!ql || [s.title, s.cwd, s.lastPreview].some((x) => x?.toLowerCase().includes(ql))))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivity - a.lastActivity);
  }, [overview, q, inFilter]);
  if (!overview) return <ListSkeleton />;
  return (
    <Page>
      <PageHeader icon={<MessagesSquare size={26} className="text-muted" />} title={t('chats.title')} subtitle={t('chats.subtitle', { count: list.length })}
        right={<div className="flex flex-wrap gap-2.5 flex-[1_1_420px] justify-end max-[699px]:justify-stretch">
          <SearchBox value={q} onChange={setQ} placeholder={t('chats.search')} />
          {status.homeDir && <CreateButton to={`/new?cwd=${encodeURIComponent(status.homeDir)}`}>{t('newChat')}</CreateButton>}
        </div>} />
      {list.length ? (
        <SessionRows list={list} badge={(s) => (multiProfile ? profileLabel(s.profileId) : undefined)} />
      ) : (
        <EmptyState icon={<MessagesSquare size={26} />} title={q ? t('chats.noMatching') : t('chats.none')}>
          {q ? t('chats.tryOther') : t('chats.explain')}
        </EmptyState>
      )}
    </Page>
  );
}

export function RunningPage() {
  const { overview } = useApp();
  const { t: tr } = useTranslation('lists');
  const inFilter = useFilter();
  if (!overview) return <ListSkeleton />;
  const list = overview.running.filter((s) => inFilter([s.profileId]))
    .sort((a, b) => Number(b.status === 'waiting') - Number(a.status === 'waiting') || b.lastActivity - a.lastActivity);
  const waiting = list.filter((s) => s.status === 'waiting');
  const working = list.filter((s) => s.status !== 'waiting');
  const project = (id: string | null) => overview.projects.find((p) => p.id === id)?.name;
  const terminals = (overview.terminals ?? []).filter((t) => !t.projectId || inFilter(overview.projects.find((p) => p.id === t.projectId)?.profileIds ?? []))
    .sort((a, b) => (a.runningSince ?? 0) - (b.runningSince ?? 0));
  const parts = [
    list.length ? `${tr('running.sessionsWorking', { count: list.length })}${waiting.length ? ` · ${tr('running.waitingForYou', { count: waiting.length })}` : ''}` : '',
    terminals.length ? tr('running.terminals', { count: terminals.length }) : '',
  ].filter(Boolean);
  return (
    <Page>
      <PageHeader icon={<Activity size={26} className={list.length || terminals.length ? 'text-ok' : 'text-muted'} />} title={tr('running.title')}
        subtitle={parts.length ? tr('running.updates', { parts: parts.join(' · ') }) : tr('running.explainShort')}
        right={<CreateButton to="/new">{tr('newSession')}</CreateButton>} />
      {waiting.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-[13px] font-medium text-accent uppercase tracking-[.08em]">{tr('running.waitingApproval')}</h2>
          <RunningGrid>{waiting.map((s) => <RunningCard key={s.profileId + s.id} s={s} project={project(s.projectId)} />)}</RunningGrid>
        </section>
      )}
      {working.length > 0 && (
        <section className="flex flex-col gap-3">
          {waiting.length > 0 && <h2 className="m-0 text-[13px] font-medium text-soft uppercase tracking-[.08em]">{tr('running.working')}</h2>}
          <RunningGrid>{working.map((s) => <RunningCard key={s.profileId + s.id} s={s} project={project(s.projectId)} />)}</RunningGrid>
        </section>
      )}
      {terminals.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-[13px] font-medium text-soft uppercase tracking-[.08em]">{tr('running.terminalsTitle')}</h2>
          <RunningGrid>{terminals.map((t) => <TerminalCard key={t.id} t={t} project={project(t.projectId)} />)}</RunningGrid>
        </section>
      )}
      {!list.length && !terminals.length && (
        <EmptyState icon={<Activity size={26} />} title={tr('running.nothing')}>
          {tr('running.explain')}
        </EmptyState>
      )}
    </Page>
  );
}
