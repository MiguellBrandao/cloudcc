import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Activity, FolderOpen, MessagesSquare } from 'lucide-react';
import { useApp } from '../lib/appContext';
import { greeting } from '../lib/format';
import { EmptyState, Loading } from '../components/ui';
import {
  Page, PageHeader, ProjectCard, ProjectGrid, RunningCard, RunningGrid, SearchBox, SectionTitle, SeeAll, SessionRows,
} from '../components/lists';

export { StatusDot } from '../components/lists';

/** Home: what is running, then your latest projects and chats, with one search over everything. */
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

  return (
    <Page>
      <PageHeader
        title={`${greeting()}${status.user ? `, ${status.user.username}` : ''}`}
        subtitle={data.running.length ? `${data.running.length} session${data.running.length === 1 ? '' : 's'} running${waiting ? ` · ${waiting} waiting for approval` : ''}` : 'Nothing running right now'}
        right={<SearchBox ref={searchRef} value={q} onChange={setQ} placeholder="Search projects and chats…" />} />

      {!searching && data.running.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle right={data.running.length > 3 ? <SeeAll to="/running">See all {data.running.length}</SeeAll> : <SeeAll to="/running">Open</SeeAll>}>
            <Activity size={15} className="text-ok" />Running now
          </SectionTitle>
          <RunningGrid>
            {data.running.slice(0, 3).map((s) => <RunningCard key={s.profileId + s.id} s={s} project={overview.projects.find((p) => p.id === s.projectId)?.name} />)}
          </RunningGrid>
        </section>
      )}

      <div className="grid gap-x-8 gap-y-6 min-[1300px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] items-start">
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

        <section className="flex flex-col gap-3 min-w-0">
          <SectionTitle right={!searching && data.chats.length > 8 ? <SeeAll to="/chats">See all {data.chats.length}</SeeAll> : undefined}>
            <MessagesSquare size={15} />{searching ? `Chats · ${data.chats.length}` : 'Recent chats'}
          </SectionTitle>
          {data.chats.length ? (
            <SessionRows list={data.chats.slice(0, searching ? 30 : 8)} badge={(s) => badge(s.profileId)} showFolder={false} />
          ) : (
            <EmptyState icon={<MessagesSquare size={26} />} title={searching ? 'No matching chats' : 'No chats yet'}>
              {searching ? 'Try other words.' : 'Chats are sessions started outside a project folder.'}
            </EmptyState>
          )}
        </section>
      </div>
    </Page>
  );
}
