import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Activity, Bell, FolderOpen, MessagesSquare } from 'lucide-react';
import type { Project, SessionSummary } from '@shared/api';
import { useApp } from '../lib/appContext';
import { greeting, timeAgo, tintFor } from '../lib/format';
import { cx, EmptyState, Loading } from '../components/ui';
import { UsageStrip } from '../components/UsageWidgets';
import {
  Page, PageHeader, ProjectCard, ProjectGrid, RunningCard, RunningGrid, SearchBox, SectionTitle, SeeAll, SessionRows,
} from '../components/lists';

export { StatusDot } from '../components/lists';

/** Home: what is running, then your latest projects and chats. */
export function HomePage() {
  const { overview, status, multiProfile, profileFilter, profileLabel } = useApp();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (params.get('focus') === 'search') searchRef.current?.focus(); }, [params]);

  const data = useMemo(() => {
    if (!overview) return null;
    const inFilter = (ids: string[]) => profileFilter === 'all' || ids.includes(profileFilter);
    const ql = q.trim().toLowerCase();
    const match = (...s: (string | undefined)[]) => !ql || s.some((x) => x?.toLowerCase().includes(ql));
    const projects = overview.projects.filter((p) => inFilter(p.profileIds) && match(p.name, p.path))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivity - a.lastActivity);
    const chats = overview.chats.filter((s) => inFilter([s.profileId]) && match(s.title, s.cwd, s.lastPreview)).sort((a, b) => b.lastActivity - a.lastActivity);
    const running = overview.running.filter((s) => inFilter([s.profileId])).sort((a, b) => Number(b.status === 'waiting') - Number(a.status === 'waiting') || b.lastActivity - a.lastActivity);
    return { projects, chats, running };
  }, [overview, q, profileFilter]);

  if (!overview || !data) return <Loading />;
  const waiting = data.running.filter((r) => r.status === 'waiting').length;
  const badge = (id: string) => (multiProfile ? profileLabel(id) : undefined);
  const searching = !!q.trim();
  const projectName = (id: string | null) => overview.projects.find((p) => p.id === id)?.name;

  return (
    <>
      <MobileHome projects={data.projects} chats={data.chats} running={data.running} projectName={projectName} />

      <Page className="max-[899px]:hidden">
        <PageHeader
          title={`${greeting()}${status.user ? `, ${status.user.username}` : ''}`}
          subtitle={data.running.length ? `${data.running.length} session${data.running.length === 1 ? '' : 's'} running${waiting ? ` · ${waiting} waiting for approval` : ''}` : 'Nothing running right now'}
          right={<SearchBox ref={searchRef} value={q} onChange={setQ} placeholder="Filter projects and chats…" />} />

        <div className="grid gap-x-8 gap-y-7 min-[1300px]:grid-cols-[minmax(0,1.75fr)_minmax(340px,1fr)] items-start">
          <div className="flex flex-col gap-7 min-w-0">
            {!searching && data.running.length > 0 && (
              <section className="flex flex-col gap-3">
                <SectionTitle right={<SeeAll to="/running">{data.running.length > 3 ? `See all ${data.running.length}` : 'Open'}</SeeAll>}>
                  <Activity size={15} className="text-ok" />Running now
                </SectionTitle>
                <RunningGrid>
                  {data.running.slice(0, 3).map((s) => <RunningCard key={s.profileId + s.id} s={s} project={projectName(s.projectId)} />)}
                </RunningGrid>
              </section>
            )}

            <section className="flex flex-col gap-3 min-w-0">
              <SectionTitle right={!searching && data.projects.length > 8 ? <SeeAll to="/projects">See all {data.projects.length}</SeeAll> : undefined}>
                <FolderOpen size={15} />{searching ? `Projects · ${data.projects.length}` : 'Recent projects'}
              </SectionTitle>
              {data.projects.length ? (
                <ProjectGrid>{data.projects.slice(0, searching ? 24 : 8).map((p) => <ProjectCard key={p.id} p={p} badges={multiProfile ? p.profileIds.map(profileLabel) : undefined} />)}</ProjectGrid>
              ) : (
                <EmptyState icon={<FolderOpen size={26} />} title={searching ? 'No matching projects' : 'No projects yet'}>
                  {searching ? 'Try another name or folder.' : 'Projects appear once you use Claude Code inside a code folder (one with git, package.json, CLAUDE.md…).'}
                </EmptyState>
              )}
            </section>
          </div>

          <section className="flex flex-col gap-3 min-w-0">
            <SectionTitle right={!searching && data.chats.length > 10 ? <SeeAll to="/chats">See all {data.chats.length}</SeeAll> : undefined}>
              <MessagesSquare size={15} />{searching ? `Chats · ${data.chats.length}` : 'Recent chats'}
            </SectionTitle>
            {data.chats.length ? (
              <SessionRows list={data.chats.slice(0, searching ? 30 : 10)} badge={(s) => badge(s.profileId)} showFolder={false} />
            ) : (
              <EmptyState icon={<MessagesSquare size={26} />} title={searching ? 'No matching chats' : 'No chats yet'}>
                {searching ? 'Try other words.' : 'Chats are sessions started outside a project folder.'}
              </EmptyState>
            )}
          </section>
        </div>
      </Page>
    </>
  );
}

// ---------------- phone ----------------

function MobileHome({ projects, chats, running, projectName }: { projects: Project[]; chats: SessionSummary[]; running: SessionSummary[]; projectName: (id: string | null) => string | undefined }) {
  const { status } = useApp();
  const waiting = running.filter((s) => s.status === 'waiting');
  const working = running.filter((s) => s.status !== 'waiting');
  const line = running.length
    ? `${running.length} session${running.length === 1 ? '' : 's'} running${waiting.length ? ` · ${waiting.length} waiting for you` : ''}`
    : 'All quiet. Nothing is running.';
  return (
    <div className="min-[900px]:hidden flex flex-col gap-5 px-4 pt-1 pb-24">
      <div>
        <h2 className="m-0 font-display text-[26px] font-bold tracking-tight leading-tight">{greeting()}{status.user ? `, ${status.user.username}` : ''}</h2>
        <div className={cx('text-[14px] mt-1 inline-flex items-center gap-2', running.length ? 'text-ok' : 'text-muted')}>
          {running.length > 0 && <span className="w-2 h-2 rounded-full bg-ok animate-pulse" />}{line}
        </div>
      </div>

      {waiting.map((s) => (
        <Link key={s.profileId + s.id} to={`/s/${s.profileId}/${s.id}`} className="no-underline flex gap-3 items-start rounded-2xl border border-accent bg-accent-bg px-4 py-3.5">
          <Bell size={20} className="text-accent shrink-0 mt-0.5" />
          <span className="flex-1 min-w-0 flex flex-col gap-0.5">
            <span className="text-[13px] text-accent truncate">Needs approval · {projectName(s.projectId) ?? 'Chat'}</span>
            <span className="font-mono text-[15px] font-semibold text-fg truncate">{s.lastPreview || s.title}</span>
            <span className="text-[13px] text-muted">Tap to review</span>
          </span>
        </Link>
      ))}

      <UsageStrip />

      {working.length > 0 && (
        <MobileSection title="Running now" to="/running" more={working.length > 3}>
          {working.slice(0, 3).map((s) => <MobileSessionRow key={s.profileId + s.id} s={s} sub={projectName(s.projectId)} />)}
        </MobileSection>
      )}

      <MobileSection title="Recent projects" to="/projects" more={projects.length > 4}>
        {projects.length ? projects.slice(0, 4).map((p) => (
          <Link key={p.id} to={`/p/${p.id}`} className="no-underline text-fg flex items-center gap-3.5 bg-surface border border-line rounded-2xl px-3.5 py-3">
            <span className="w-10 h-10 rounded-xl bg-chip inline-flex items-center justify-center font-display font-bold text-[17px] shrink-0" style={{ color: tintFor(p.name) }}>{p.name[0]?.toUpperCase()}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-[16px] font-semibold truncate">{p.name}</span>
              <span className="block text-[13px] text-muted truncate">{p.sessionCount} session{p.sessionCount === 1 ? '' : 's'} · {timeAgo(p.lastActivity)}</span>
            </span>
            {p.runningCount > 0 && <span className="w-2.5 h-2.5 rounded-full bg-ok shrink-0" />}
          </Link>
        )) : <EmptyState icon={<FolderOpen size={26} />} title="No projects yet">Use Claude Code inside a code folder and it shows up here.</EmptyState>}
      </MobileSection>

      {chats.length > 0 && (
        <MobileSection title="Recent chats" to="/chats" more={chats.length > 4}>
          {chats.slice(0, 4).map((s) => <MobileSessionRow key={s.profileId + s.id} s={s} />)}
        </MobileSection>
      )}
    </div>
  );
}

function MobileSection({ title, to, more, children }: { title: string; to: string; more?: boolean; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="m-0 text-[13px] font-medium uppercase tracking-[.08em] text-soft">{title}</h3>
        <Link to={to} className="text-[13px] text-muted no-underline">{more ? 'See all' : 'Open'}</Link>
      </div>
      {children}
    </section>
  );
}

function MobileSessionRow({ s, sub }: { s: SessionSummary; sub?: string }) {
  const dot = s.status === 'waiting' ? 'bg-accent' : s.status === 'running' ? 'bg-ok' : '';
  return (
    <Link to={`/s/${s.profileId}/${s.id}`} className="no-underline text-fg flex items-center gap-3 bg-surface border border-line rounded-2xl px-4 py-3">
      <span className="flex-1 min-w-0">
        <span className="block text-[15.5px] font-medium truncate">{s.title}</span>
        <span className="block text-[13px] text-muted truncate">{sub ? `${sub} · ` : ''}{s.status === 'waiting' ? 'needs approval' : timeAgo(s.lastActivity)}</span>
      </span>
      {dot && <span className={cx('w-2.5 h-2.5 rounded-full shrink-0', dot)} />}
    </Link>
  );
}
