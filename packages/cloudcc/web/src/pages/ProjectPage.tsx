import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { FileText, MessageSquare, Terminal } from 'lucide-react';
import type { GitStatusResponse, ProjectDetailResponse, SessionSummary } from '@shared/api';
import { api, qs } from '../lib/api';
import { useApp } from '../lib/appContext';
import { useAsync } from '../lib/useAsync';
import { timeAgo } from '../lib/format';
import { Markdown } from '../lib/markdown';
import { ProjectHeader } from '../components/ProjectHeader';
import { FilesView } from '../components/lazy';
import { GitView } from '../components/GitView';
import { Badge, cx, EmptyState, ErrorNote, Loading } from '../components/ui';
import { StatusDot } from '../components/lists';

type Filter = 'all' | 'running' | 'idle';

export function ProjectPage({ tab }: { tab: 'chats' | 'files' | 'git' }) {
  const { projectId = '' } = useParams();
  const { multiProfile, profileLabel, overview } = useApp();
  const navigate = useNavigate();
  const detail = useAsync(() => api.get<ProjectDetailResponse>(`/api/projects/${encodeURIComponent(projectId)}`), [projectId], { intervalMs: 8000 });
  const git = useAsync(() => api.get<GitStatusResponse>('/api/git/status' + qs({ root: projectId })), [projectId, tab], { intervalMs: 15000 });
  const [filter, setFilter] = useState<Filter>('all');
  const defaultProfile = overview?.profiles.find((p) => p.isDefault && p.enabled)?.id ?? overview?.profiles.find((p) => p.enabled)?.id;
  const [profile, setProfile] = useState<string | undefined>(undefined);
  const chosenProfile = profile ?? defaultProfile;

  if (detail.error && !detail.data) return <div className="p-6"><ErrorNote>{detail.error}</ErrorNote></div>;
  if (!detail.data) return <Loading />;
  const { project, sessions, claudeMd } = detail.data;
  const changes = git.data?.isRepo ? git.data.files.length : undefined;

  const counts = {
    all: sessions.length,
    running: sessions.filter((s) => s.status === 'running' || s.status === 'waiting').length,
    idle: sessions.filter((s) => s.status === 'idle').length,
  };
  const rows = sessions.filter((s) => filter === 'all' ? true : filter === 'running' ? (s.status === 'running' || s.status === 'waiting') : s.status === filter)
    .sort((a, b) => b.lastActivity - a.lastActivity);

  return (
    <div className="flex flex-col min-h-full">
      <ProjectHeader project={project} tab={tab} changes={changes} newSessionProfile={chosenProfile}
        profileLabels={multiProfile ? project.profileIds.map(profileLabel) : undefined} />
      {tab === 'files' && <div className="flex-1 min-h-[520px] flex"><FilesView root={projectId} /></div>}
      {tab === 'git' && <div className="flex-1 min-h-[520px] flex"><GitView root={projectId} onChange={() => void git.reload()} /></div>}
      {tab === 'chats' && (
        <div className="grid gap-6 px-4 py-5 min-[900px]:px-8 min-[900px]:py-6 box-border min-[1200px]:grid-cols-[minmax(0,1fr)_340px] min-[1800px]:grid-cols-[minmax(0,1fr)_400px] items-start">
          <section className="min-w-0 flex flex-col gap-3.5">
            <div className="flex flex-wrap gap-2">
              {([['all', 'All'], ['running', 'Running'], ['idle', 'Stopped']] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => setFilter(k)}
                  className={cx('rounded-full border border-line px-3.5 min-h-9 text-[13px]', filter === k ? 'bg-fg text-bg' : 'bg-transparent text-soft hover:text-fg')}>{l} · {counts[k]}</button>
              ))}
            </div>
            {rows.length ? (
              <div className="flex flex-col border border-line rounded-[14px] overflow-hidden">
                {rows.map((r) => <SessionRow key={r.profileId + r.id} s={r} badge={multiProfile ? profileLabel(r.profileId) : undefined} />)}
              </div>
            ) : <EmptyState icon={<MessageSquare size={26} />} title="No sessions here">Start a new chat or a terminal in this project.</EmptyState>}
          </section>

          <aside className="min-w-0 flex flex-col gap-3.5">
            <div className="bg-surface border border-line rounded-[14px] p-4.5 flex flex-col gap-3" style={{ padding: 18 }}>
              <div className="font-semibold text-[15px]">New session</div>
              {multiProfile && (
                <label className="flex flex-col gap-1.5 text-[13px] text-muted">Profile
                  <select value={chosenProfile} onChange={(e) => setProfile(e.target.value)} className="w-full min-w-0 bg-bg border border-line2 text-fg rounded-lg px-2.5 min-h-[42px] text-[14px]">
                    {overview?.profiles.filter((p) => p.enabled).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </label>
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => navigate(`/new?projectId=${project.id}${chosenProfile ? `&profileId=${chosenProfile}` : ''}`)}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-fg text-bg rounded-lg min-h-[42px] text-[14px] font-semibold border-0"><MessageSquare size={15} /> Chat</button>
                <button type="button" onClick={() => navigate(`/new?projectId=${project.id}${chosenProfile ? `&profileId=${chosenProfile}` : ''}&view=shell`)}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-transparent text-fg border border-line2 rounded-lg min-h-[42px] text-[14px]"><Terminal size={15} /> Shell</button>
              </div>
            </div>
            {project.hasClaudeMd && (
              <div className="bg-surface border border-line rounded-[14px] flex flex-col gap-2.5" style={{ padding: 18 }}>
                <div className="flex justify-between items-center text-[15px]"><span className="inline-flex items-center gap-2 font-semibold"><FileText size={15} /> CLAUDE.md</span>
                  <Link to={`/p/${project.id}/files?open=CLAUDE.md`} className="text-[13px] text-accent no-underline">Edit</Link></div>
                <div className="text-[13px] text-soft max-h-[260px] overflow-auto">{claudeMd ? <Markdown text={claudeMd} /> : <span className="text-dim">Empty</span>}</div>
              </div>
            )}
            <div className="bg-surface border border-line rounded-[14px] grid grid-cols-2 gap-3.5" style={{ padding: 18 }}>
              <Stat label="Chats" value={String(project.sessionCount)} />
              <Stat label="Running" value={String(project.runningCount)} color={project.runningCount ? '#3FB97A' : undefined} />
              <Stat label="Last activity" value={timeAgo(project.lastActivity) || 'never'} small />
              <Stat label="Git" value={project.hasGit ? (project.branch ?? 'repo') : 'none'} small />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color, small }: { label: string; value: string; color?: string; small?: boolean }) {
  return <div className="min-w-0"><div className="text-[12px] text-muted">{label}</div><div className={cx('font-display font-semibold truncate', small ? 'text-[16px] mt-1' : 'text-[24px]')} style={{ color }}>{value}</div></div>;
}

export function SessionRow({ s, badge }: { s: SessionSummary; badge?: string }) {
  const statusLabel = s.status === 'running' ? 'running' : s.status === 'waiting' ? 'needs approval' : 'stopped';
  return (
    <Link to={`/s/${s.profileId}/${s.id}`} className="no-underline text-fg flex items-center gap-3 px-4 py-3 border-b border-line last:border-b-0 bg-sunken hover:bg-surface min-w-0">
      <StatusDot s={s} />
      <span className="flex-1 min-w-0 flex flex-col gap-0.5"><span className="text-[15px] truncate">{s.title}</span>
        <span className="text-[13px] text-muted truncate">{s.lastPreview || `${s.messageCount} messages`}</span>
        <span className="min-[700px]:hidden text-[12px] text-dim truncate">{statusLabel} · {timeAgo(s.lastActivity)}</span></span>
      {badge && <Badge className="max-[699px]:hidden">{badge}</Badge>}
      {s.model && <span className="max-[899px]:hidden font-mono text-[12px] text-muted">{s.model.replace(/^claude-/, '')}</span>}
      <Badge className="max-[699px]:hidden" tone={s.status === 'waiting' ? 'accent' : s.status === 'running' ? 'ok' : 'neutral'}>{statusLabel}</Badge>
      <span className="max-[699px]:hidden text-[13px] text-muted min-w-[70px] text-right whitespace-nowrap">{timeAgo(s.lastActivity)}</span>
    </Link>
  );
}
