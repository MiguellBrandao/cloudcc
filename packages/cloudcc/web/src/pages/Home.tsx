import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Activity, Archive, Bell, FolderOpen, GitBranch, MessageSquare, Monitor, Pin, Search, Terminal } from 'lucide-react';
import type { SessionSummary } from '@shared/api';
import { useApp } from '../lib/appContext';
import { greeting, shortPath, timeAgo, tintFor } from '../lib/format';
import { Badge, cx, EmptyState, Loading } from '../components/ui';

type Tab = 'projects' | 'chats' | 'running' | 'archive';

export function HomePage() {
  const { overview, status, multiProfile, profileFilter, profileLabel } = useApp();
  const [params, setParams] = useSearchParams();
  const tab = (['projects', 'chats', 'running', 'archive'].includes(params.get('tab') || '') ? params.get('tab') : 'projects') as Tab;
  const [q, setQ] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (params.get('focus') === 'search') searchRef.current?.focus(); }, [params]);

  const inFilter = (ids: string[]) => profileFilter === 'all' || ids.includes(profileFilter);
  const match = (...s: (string | undefined)[]) => !q || s.some((x) => x?.toLowerCase().includes(q.toLowerCase()));

  const data = useMemo(() => {
    if (!overview) return null;
    const projects = overview.projects.filter((p) => inFilter(p.profileIds) && match(p.name, p.path))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivity - a.lastActivity);
    const f = (l: SessionSummary[]) => l.filter((s) => inFilter([s.profileId]) && match(s.title, s.cwd, s.lastPreview)).sort((a, b) => b.lastActivity - a.lastActivity);
    return { projects, chats: f(overview.chats), running: f(overview.running), archived: f(overview.archived) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview, q, profileFilter]);

  if (!overview || !data) return <Loading />;
  const waiting = overview.running.filter((r) => r.status === 'waiting').length;
  const setTab = (t: Tab) => { const p = new URLSearchParams(params); p.set('tab', t); p.delete('focus'); setParams(p, { replace: true }); };

  return (
    <main className="px-4 py-6 min-[900px]:px-10 min-[900px]:py-8 flex flex-col gap-7 max-w-[1400px] w-full box-border">
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex-1 min-w-[240px]">
          <h1 className="m-0 font-display text-[clamp(24px,3vw,32px)] tracking-tight">{greeting()}{status.user ? `, ${status.user.username}` : ''}</h1>
          <div className="text-[14px] text-muted mt-1">
            {overview.running.length} session{overview.running.length === 1 ? '' : 's'} running{waiting ? ` · ${waiting} waiting for approval` : ''}
          </div>
        </div>
        <label className="flex-[0_1_380px] min-w-[220px] flex items-center gap-2.5 bg-surface border border-line rounded-[10px] px-3.5 min-h-11 text-muted focus-within:border-accent">
          <Search size={16} /><span className="sr-only">Search</span>
          <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects and chats…" className="flex-1 min-w-0 bg-transparent border-0 outline-none text-fg text-[14px]" />
        </label>
      </div>

      {overview.running.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[13px] text-soft uppercase tracking-[.08em]"><Activity size={15} className="text-ok" />Running now</div>
          <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
            {overview.running.slice(0, 6).map((s) => <RunningCard key={s.profileId + s.id} s={s} project={overview.projects.find((p) => p.id === s.projectId)?.name} />)}
          </div>
        </section>
      )}

      <div role="tablist" aria-label="Views" className="flex gap-1 border-b border-line overflow-x-auto">
        {([['projects', 'Projects', data.projects.length], ['chats', 'Chats', data.chats.length], ['running', 'Running', data.running.length], ['archive', 'Archive', data.archived.length]] as const).map(([k, label, n]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={cx('shrink-0 bg-transparent border-0 border-b-2 px-3.5 min-h-11 text-[15px]', tab === k ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg')}>
            {label} <span className="text-[12px] text-muted">{n}</span>
          </button>
        ))}
      </div>

      {tab === 'projects' && (data.projects.length ? (
        <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {data.projects.map((p) => (
            <Link key={p.id} to={`/p/${p.id}`} className="no-underline text-fg bg-surface border border-line rounded-[14px] p-4.5 flex flex-col gap-3 hover:border-line3 transition-colors" style={{ padding: 18 }}>
              <div className="flex items-center gap-2.5">
                <span className="w-[34px] h-[34px] rounded-[9px] bg-[#1F2226] inline-flex items-center justify-center font-display font-bold" style={{ color: tintFor(p.name) }}>{p.name[0]?.toUpperCase()}</span>
                <span className="flex-1 font-semibold text-[16px] truncate">{p.name}</span>
                {p.pinned && <Pin size={14} className="text-muted" />}
                {multiProfile && p.profileIds.map((id) => <Badge key={id}>{profileLabel(id)}</Badge>)}
              </div>
              <div className="font-mono text-[12px] text-dim truncate">{shortPath(p.path)}</div>
              <div className="flex items-center gap-3.5 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1.5"><MessageSquare size={13} />{p.sessionCount}</span>
                {p.branch && <span className="inline-flex items-center gap-1.5 truncate"><GitBranch size={13} />{p.branch}</span>}
                {p.runningCount > 0 && <span className="inline-flex items-center gap-1.5 text-ok"><Activity size={13} />{p.runningCount}</span>}
                <span className="ml-auto whitespace-nowrap">{timeAgo(p.lastActivity)}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : <EmptyState icon={<FolderOpen size={28} />} title={q ? 'No matching projects' : 'No projects yet'}>Projects appear here once you use Claude Code inside a code folder (one with git, package.json, CLAUDE.md…).</EmptyState>)}

      {tab === 'chats' && <SessionList list={data.chats} empty="No loose chats. Chats are sessions started outside a project folder." multiProfile={multiProfile} profileLabel={profileLabel} />}
      {tab === 'running' && <SessionList list={data.running} empty="Nothing is running right now." multiProfile={multiProfile} profileLabel={profileLabel} />}
      {tab === 'archive' && <SessionList list={data.archived} empty="No archived sessions. Archive a session from its menu to hide it from Home." multiProfile={multiProfile} profileLabel={profileLabel} />}
    </main>
  );
}

function RunningCard({ s, project }: { s: SessionSummary; project?: string }) {
  const waiting = s.status === 'waiting';
  const external = s.liveSource === 'external';
  return (
    <Link to={`/s/${s.profileId}/${s.id}${external ? '?view=shell' : ''}`}
      className={cx('no-underline text-fg rounded-xl p-4 flex flex-col gap-2 border', waiting ? 'bg-accent-bg border-accent' : 'bg-surface border-line hover:border-line3')}>
      <div className="flex justify-between gap-2 text-[12px] text-muted">
        <span className="truncate">{project ?? shortPath(s.cwd)}</span>
        {waiting ? <span className="inline-flex items-center gap-1 text-accent whitespace-nowrap"><Bell size={12} /> needs approval</span>
          : external ? <span className="whitespace-nowrap">external{ s.pid ? ` · PID ${s.pid}` : ''}</span>
            : <span className="text-ok whitespace-nowrap">working…</span>}
      </div>
      <div className="font-semibold text-[15px] truncate">{s.title}</div>
      <div className="flex items-center gap-1.5 font-mono text-[12px] text-muted truncate">{external ? <Monitor size={12} /> : <Terminal size={12} />}<span className="truncate">{s.lastPreview || s.model || '…'}</span></div>
    </Link>
  );
}

function SessionList({ list, empty, multiProfile, profileLabel }: { list: SessionSummary[]; empty: string; multiProfile: boolean; profileLabel: (id: string) => string }) {
  if (!list.length) return <EmptyState icon={<Archive size={26} />} title="Nothing here">{empty}</EmptyState>;
  return (
    <div className="flex flex-col border border-line rounded-[14px] overflow-hidden">
      {list.map((c) => (
        <Link key={c.profileId + c.id} to={`/s/${c.profileId}/${c.id}`} className="no-underline text-fg flex flex-wrap gap-x-3 gap-y-1 items-center px-4.5 py-3.5 border-b border-line last:border-b-0 bg-[#121417] hover:bg-surface" style={{ paddingLeft: 18, paddingRight: 18 }}>
          <StatusDot s={c} />
          <span className="flex-[1_1_240px] min-w-0 flex flex-col gap-0.5"><span className="text-[15px] truncate">{c.title}</span>
            {c.lastPreview && <span className="text-[13px] text-muted truncate">{c.lastPreview}</span>}</span>
          {multiProfile && <Badge>{profileLabel(c.profileId)}</Badge>}
          <span className="font-mono text-[12px] text-dim truncate max-w-[260px]">{shortPath(c.cwd)}</span>
          <span className="text-[13px] text-muted min-w-[72px] text-right">{timeAgo(c.lastActivity)}</span>
        </Link>
      ))}
    </div>
  );
}

export function StatusDot({ s }: { s: SessionSummary }) {
  const color = s.status === 'running' ? '#3FB97A' : s.status === 'waiting' ? '#F0883E' : s.status === 'archived' ? '#33373D' : '#6E7177';
  return <span className={cx('w-[9px] h-[9px] rounded-full shrink-0', s.status === 'running' && 'animate-pulse')} style={{ background: color }} title={s.status} />;
}
