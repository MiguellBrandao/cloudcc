import { useState } from 'react';
import { ProjectSkeleton } from '../components/Skeletons';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Activity, Clock, Eye, FileText, Folder, GitBranch, MessageSquare, Pencil, Plus, Trash2, Users } from 'lucide-react';
import type { GitStatusResponse, ProjectDetailResponse, SessionSummary } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { useApp } from '../lib/appContext';
import { useAsync } from '../lib/useAsync';
import { shortPath, timeAgo } from '../lib/format';
import { Markdown } from '../lib/markdown';
import { ProjectHeader } from '../components/ProjectHeader';
import { FilesView, TerminalView } from '../components/lazy';
import { GitView } from '../components/GitView';
import { Badge, Button, cx, EmptyState, ErrorNote, Modal, useDialog } from '../components/ui';
import { StatusDot } from '../components/lists';

type Filter = 'all' | 'running' | 'idle';

export function ProjectPage({ tab }: { tab: 'chats' | 'terminal' | 'files' | 'git' }) {
  const { projectId = '' } = useParams();
  const [params] = useSearchParams();
  const { multiProfile, profileLabel, overview, refreshOverview } = useApp();
  const { t } = useTranslation('home');
  const { t: ta } = useTranslation('addProject');
  const navigate = useNavigate();
  const dialog = useDialog();
  const [removeError, setRemoveError] = useState<string | null>(null);
  const detail = useAsync(() => api.get<ProjectDetailResponse>(`/api/projects/${encodeURIComponent(projectId)}`), [projectId], { intervalMs: 8000 });
  const git = useAsync(() => api.get<GitStatusResponse>('/api/git/status' + qs({ root: projectId })), [projectId, tab], { intervalMs: 15000 });
  const [filter, setFilter] = useState<Filter>('all');
  const [mdOpen, setMdOpen] = useState(false);

  if (detail.error && !detail.data) return <div className="p-6"><ErrorNote>{detail.error}</ErrorNote></div>;
  if (!detail.data) return <ProjectSkeleton />;
  const { project, sessions, claudeMd } = detail.data;
  const changes = git.data?.isRepo ? git.data.files.length : undefined;
  // a folder added with "Add project" that has no chats can leave the list (its files stay)
  const removeSaved = async () => {
    if (!(await dialog.confirm(ta('project.removeTitle', { name: project.name }), ta('project.removeBody'), { confirmLabel: ta('project.removeConfirm'), danger: true }))) return;
    try {
      await api.post('/api/add-project/remove', { projectId: project.id });
      await refreshOverview();
      navigate('/projects');
    } catch (e) { setRemoveError(errMsg(e)); }
  };

  const counts = {
    all: sessions.length,
    running: sessions.filter((s) => s.status === 'running' || s.status === 'waiting').length,
    idle: sessions.filter((s) => s.status === 'idle').length,
  };
  const rows = sessions.filter((s) => filter === 'all' ? true : filter === 'running' ? (s.status === 'running' || s.status === 'waiting') : s.status === filter)
    .sort((a, b) => b.lastActivity - a.lastActivity);

  return (
    <div className={tab === 'terminal' ? 'flex flex-col h-full min-h-0' : 'flex flex-col min-h-full'}>
      {dialog.element}
      <ProjectHeader project={project} tab={tab} changes={changes}
        profileLabels={multiProfile ? project.profileIds.map(profileLabel) : undefined} />
      <Modal open={mdOpen} onClose={() => setMdOpen(false)} title="CLAUDE.md" width={860}
        footer={<Link to={`/p/${project.id}/files?open=CLAUDE.md`} onClick={() => setMdOpen(false)} className="no-underline inline-flex items-center gap-2 bg-fg text-bg rounded-[10px] px-4 min-h-10 text-[14px] font-semibold"><Pencil size={14} />{t('project.edit')}</Link>}>
        <div className="md text-[15px] text-fg leading-relaxed max-h-[70dvh] overflow-y-auto pr-1">{claudeMd ? <Markdown text={claudeMd} /> : <span className="text-dim">{t('project.empty')}</span>}</div>
      </Modal>
      {tab === 'terminal' && (
        <div className="flex-1 min-h-[420px] flex flex-col">
          <TerminalView scope={{ projectId }} initialTerm={params.get('term') ?? undefined}
            profileId={project.profileIds.find((id) => overview?.profiles.find((p) => p.id === id)?.isDefault) ?? project.profileIds[0]} />
        </div>
      )}
      {tab === 'files' && <div className="flex-1 min-h-[520px] flex"><FilesView root={projectId} /></div>}
      {tab === 'git' && <div className="flex-1 min-h-[520px] flex"><GitView root={projectId} onChange={() => void git.reload()} /></div>}
      {tab === 'chats' && (
        <div className="grid gap-6 px-4 py-5 min-[900px]:px-8 min-[900px]:py-6 box-border min-[1200px]:grid-cols-[minmax(0,1fr)_340px] min-[1800px]:grid-cols-[minmax(0,1fr)_400px] items-start">
          <section className="min-w-0 flex flex-col gap-3.5">
            <div className="flex flex-wrap gap-2">
              {(['all', 'running', 'idle'] as const).map((k) => (
                <button key={k} type="button" onClick={() => setFilter(k)}
                  className={cx('rounded-full border border-line px-3.5 min-h-9 text-[13px]', filter === k ? 'bg-fg text-bg' : 'bg-transparent text-soft hover:text-fg')}>{t('project.filterCount', { label: t(`project.filter.${k}`), count: counts[k] })}</button>
              ))}
            </div>
            {rows.length ? (
              <div className="flex flex-col border border-line rounded-[14px] overflow-hidden">
                {rows.map((r) => <SessionRow key={r.profileId + r.id} s={r} badge={multiProfile ? profileLabel(r.profileId) : undefined} />)}
              </div>
            ) : project.sessionCount === 0 ? (
              <EmptyState icon={<MessageSquare size={26} />} title={ta('project.emptyTitle')}>
                {ta('project.emptyHint')}
                <span className="flex justify-center mt-3.5">
                  <Link to={`/new?projectId=${project.id}`} className="no-underline inline-flex items-center gap-2 bg-fg text-bg rounded-[10px] px-4 min-h-10 text-[14px] font-semibold"><Plus size={16} />{ta('project.startChat')}</Link>
                </span>
              </EmptyState>
            ) : <EmptyState icon={<MessageSquare size={26} />} title={t('project.noSessions')}>{t('project.noSessionsHint')}</EmptyState>}
          </section>

          <aside className="min-w-0 flex flex-col gap-3.5">
            {project.hasClaudeMd && (
              <div className="bg-surface border border-line rounded-[14px] flex flex-col gap-2.5 p-4">
                <div className="flex items-center gap-2 text-[15px]">
                  <FileText size={15} className="text-muted" /><span className="flex-1 font-semibold">CLAUDE.md</span>
                  <button type="button" onClick={() => setMdOpen(true)} className="inline-flex items-center gap-1.5 text-[13px] text-soft hover:text-fg bg-transparent border border-line2 rounded-lg px-2.5 min-h-8"><Eye size={14} />{t('project.view')}</button>
                  <Link to={`/p/${project.id}/files?open=CLAUDE.md`} className="inline-flex items-center gap-1.5 text-[13px] text-soft hover:text-fg no-underline border border-line2 rounded-lg px-2.5 min-h-8"><Pencil size={13} />{t('project.edit')}</Link>
                </div>
                <button type="button" onClick={() => setMdOpen(true)} className="relative text-left text-[13px] text-soft max-h-[200px] overflow-hidden bg-transparent border-0 p-0 cursor-pointer">
                  {claudeMd ? <Markdown text={claudeMd} /> : <span className="text-dim">{t('project.empty')}</span>}
                  {claudeMd && claudeMd.length > 400 && <span className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-surface to-transparent" />}
                </button>
              </div>
            )}
            <div className="bg-surface border border-line rounded-[14px] p-2">
              <div className="px-2.5 pt-1.5 pb-2 text-[12px] uppercase tracking-[.1em] text-dim">{t('project.overview')}</div>
              <InfoRow icon={<MessageSquare size={15} />} label={t('project.sessions')} value={String(project.sessionCount)} />
              <InfoRow icon={<Activity size={15} className={project.runningCount ? 'text-ok' : undefined} />} label={t('project.runningNow')}
                value={project.runningCount ? <span className="text-ok">{t('project.working', { count: project.runningCount })}</span> : t('project.none')} />
              <InfoRow icon={<Clock size={15} />} label={t('project.lastActivity')} value={timeAgo(project.lastActivity) || t('project.never')} />
              {project.hasGit ? (
                <Link to={`/p/${project.id}/git`} className="no-underline text-inherit block rounded-lg hover:bg-hover">
                  <InfoRow icon={<GitBranch size={15} />} label={t('project.branch')} value={<>{project.branch ?? t('project.detached')}{changes ? <span className="text-accent"> · {t('project.changes', { count: changes })}</span> : <span className="text-dim"> · {t('project.clean')}</span>}</>} />
                </Link>
              ) : <InfoRow icon={<GitBranch size={15} />} label={t('project.git')} value={<span className="text-dim">{t('project.notRepo')}</span>} />}
              {multiProfile && <InfoRow icon={<Users size={15} />} label={t('project.profiles')} value={project.profileIds.map(profileLabel).join(', ')} />}
              <InfoRow icon={<Folder size={15} />} label={t('project.folder')} value={<span className="font-mono text-[12px]" title={project.path}>{shortPath(project.path)}</span>} />
            </div>
            {project.saved && project.sessionCount === 0 && (
              <Button variant="ghost" size="sm" className="self-start" onClick={() => void removeSaved()}><Trash2 size={13} />{ta('project.remove')}</Button>
            )}
            {removeError && <ErrorNote>{removeError}</ErrorNote>}
          </aside>
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-2.5 min-h-10 text-[14px] min-w-0">
      <span className="text-muted shrink-0 inline-flex">{icon}</span>
      <span className="text-muted shrink-0">{label}</span>
      <span className="flex-1 min-w-0 text-right text-fg truncate">{value}</span>
    </div>
  );
}

export function SessionRow({ s, badge }: { s: SessionSummary; badge?: string }) {
  const { t } = useTranslation('home');
  const statusLabel = t(`project.status.${s.status === 'running' ? 'running' : s.status === 'waiting' ? 'waiting' : 'stopped'}`);
  return (
    <Link to={`/s/${s.profileId}/${s.id}`} className="no-underline text-fg flex items-center gap-3 px-4 py-3 border-b border-line last:border-b-0 bg-sunken hover:bg-surface min-w-0">
      <StatusDot s={s} />
      <span className="flex-1 min-w-0 flex flex-col gap-0.5"><span className="text-[15px] truncate">{s.title}</span>
        <span className="text-[13px] text-muted truncate">{s.lastPreview || t('project.messages', { count: s.messageCount })}</span>
        <span className="min-[700px]:hidden text-[12px] text-dim truncate">{statusLabel} · {timeAgo(s.lastActivity)}</span></span>
      {badge && <Badge className="max-[699px]:hidden">{badge}</Badge>}
      {s.model && <span className="max-[899px]:hidden font-mono text-[12px] text-muted">{s.model.replace(/^claude-/, '')}</span>}
      <Badge className="max-[699px]:hidden" tone={s.status === 'waiting' ? 'accent' : s.status === 'running' ? 'ok' : 'neutral'}>{statusLabel}</Badge>
      <span className="max-[699px]:hidden text-[13px] text-muted min-w-[70px] text-right whitespace-nowrap">{timeAgo(s.lastActivity)}</span>
    </Link>
  );
}
