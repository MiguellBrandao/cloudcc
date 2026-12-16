import { setToolBaseDir } from '../components/chat/Transcript';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import type { Attachment, EffortLevel, GitStatusResponse, PermissionMode, ProjectDetailResponse, TranscriptResponse } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { useApp } from '../lib/appContext';
import { useLiveChat } from '../lib/useChatSocket';
import { getDefaultView, getLastModel, setLastModel } from '../lib/prefs';
import { shortPath } from '../lib/format';
import { SessionBar, type SessionTab } from '../components/SessionBar';
import { ChatView } from '../components/chat/ChatView';
import { FilesView, ShellView } from '../components/lazy';
import { GitView } from '../components/GitView';
import { ErrorNote, Loading, useDialog } from '../components/ui';

export function SessionPage() {
  const { profileId: routeProfile, sessionId: routeSession } = useParams();
  const [params, setParams] = useSearchParams();
  const { overview, meta, refreshOverview } = useApp();
  const dialog = useDialog();
  const isNew = !routeSession;

  // ---- resolve target (profile, cwd, project) ----
  const qProject = params.get('projectId') || undefined;
  const qCwd = params.get('cwd') || undefined;
  const defaultProfile = overview?.profiles.find((p) => p.enabled && p.isDefault)?.id ?? overview?.profiles.find((p) => p.enabled)?.id;
  const [transcript, setTranscript] = useState<TranscriptResponse | null>(null);
  const [project, setProject] = useState<ProjectDetailResponse['project'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | undefined>();

  const session = transcript?.session;
  const projectId = session?.projectId ?? qProject ?? null;
  const profileId = routeProfile ?? params.get('profileId') ?? defaultProfile;
  const cwd = session?.cwd ?? project?.path ?? qCwd;
  setToolBaseDir(project?.path ?? cwd);

  const loadTranscript = useCallback(async () => {
    if (!routeProfile || !routeSession) return;
    try {
      setTranscript(await api.get<TranscriptResponse>(`/api/sessions/${encodeURIComponent(routeProfile)}/${encodeURIComponent(routeSession)}/messages`));
      setError(null);
    } catch (e) { setError(errMsg(e)); }
  }, [routeProfile, routeSession]);

  useEffect(() => { setTranscript(null); setCreatedId(undefined); void loadTranscript(); }, [loadTranscript]);

  useEffect(() => {
    if (!projectId) { setProject(null); return; }
    api.get<ProjectDetailResponse>(`/api/projects/${encodeURIComponent(projectId)}`).then((d) => setProject(d.project)).catch(() => setProject(null));
  }, [projectId]);

  // external running sessions: poll the transcript to follow along
  const external = session?.liveSource === 'external' && (session.status === 'running' || session.status === 'waiting');
  useEffect(() => {
    if (!external) return;
    const t = setInterval(() => { if (!document.hidden) void loadTranscript(); }, 4000);
    return () => clearInterval(t);
  }, [external, loadTranscript]);

  // ---- live chat ----
  const live = useLiveChat(session?.liveSource === 'app' ? session.liveId : undefined);
  const prefs = getLastModel();
  const [mode, setModeState] = useState<PermissionMode>((prefs.mode as PermissionMode) || 'default');
  const [model, setModelState] = useState<string>(prefs.model || '');
  const [effort, setEffortState] = useState<EffortLevel>((prefs.effort as EffortLevel) || 'high');
  const effectiveModel = model || session?.model || meta?.models[0]?.value || 'claude-opus-5-5';

  useEffect(() => { if (live.mode) setModeState(live.mode); }, [live.mode]);

  // new session got its Claude id: update the URL without remounting (keeps the live stream)
  useEffect(() => {
    if (isNew && live.sessionId && profileId && !createdId) {
      setCreatedId(live.sessionId);
      const view = params.get('view');
      window.history.replaceState(window.history.state, '', `/s/${encodeURIComponent(profileId)}/${encodeURIComponent(live.sessionId)}${view ? `?view=${view}` : ''}`);
      void refreshOverview();
    }
  }, [isNew, live.sessionId, profileId, createdId, params, refreshOverview]);

  const setMode = (m: PermissionMode) => { setModeState(m); setLastModel({ mode: m }); live.setMode(m); };
  const setModel = (m: string) => { setModelState(m); setLastModel({ model: m }); live.setModel(m); };
  const setEffort = (e: EffortLevel) => { setEffortState(e); setLastModel({ effort: e }); };

  const onSend = (text: string, attachments: Attachment[]) => {
    if (!profileId || !cwd) { live.setError('This session has no folder to run in.'); return; }
    if (live.liveId && live.state !== 'stopped' && live.state !== 'error') live.send(text, attachments);
    else live.start({ profileId, cwd, resume: createdId ?? routeSession, model: effectiveModel, effort, permissionMode: mode, text, attachments });
  };

  // ---- tabs ----
  const tab = (['chat', 'shell', 'files', 'git'].includes(params.get('view') || '') ? params.get('view') : (isNew ? (params.get('view') || 'chat') : getDefaultView())) as SessionTab;
  const setTab = (t: SessionTab) => { const n = new URLSearchParams(params); n.set('view', t); setParams(n, { replace: true }); };
  const [mounted, setMounted] = useState<Set<SessionTab>>(new Set([tab]));
  useEffect(() => { setMounted((m) => (m.has(tab) ? m : new Set(m).add(tab))); }, [tab]);

  const [git, setGit] = useState<GitStatusResponse | null>(null);
  useEffect(() => {
    if (!projectId) return;
    api.get<GitStatusResponse>('/api/git/status' + qs({ root: projectId })).then(setGit).catch(() => undefined);
  }, [projectId, tab]);

  const statusInfo = useMemo(() => {
    if (live.pending.length || session?.status === 'waiting') return { label: 'needs approval', color: '#F0883E', pulse: true };
    if (live.state === 'running' || live.state === 'starting') return { label: 'running', color: '#3FB97A', pulse: true };
    if (external) return { label: 'running elsewhere', color: '#3FB97A', pulse: true };
    if (session?.status === 'archived') return { label: 'archived', color: '#8A8D93' };
    if (isNew && !live.liveId) return { label: 'new', color: '#9A9DA3' };
    return { label: live.liveId && live.state === 'idle' ? 'idle' : 'stopped', color: '#9A9DA3' };
  }, [live.pending.length, live.state, live.liveId, session?.status, external, isNew]);

  if (error && !transcript) return <div className="p-6"><ErrorNote>{error}</ErrorNote></div>;
  if (!isNew && !transcript) return <Loading label="Loading session…" />;
  if (isNew && !overview) return <Loading />;
  if (isNew && qProject && !project) return <Loading label="Opening project…" />;
  if (isNew && !cwd) return <div className="p-6"><ErrorNote>Choose a project or folder for the new session. Open a project and use New chat.</ErrorNote></div>;

  const title = session?.title || (isNew ? (createdId ? 'New session' : 'New session') : 'Session');
  const ctxPct = live.usage && live.usage.contextWindow ? Math.round((live.usage.contextTokens / live.usage.contextWindow) * 100) : undefined;
  const backTo = projectId ? `/p/${projectId}` : '/?tab=chats';
  const sessionKey = createdId ?? routeSession;
  const shellTarget = { projectId: projectId ?? undefined, cwd, profileId };
  const shellMode: 'claude' | 'shell' = params.get('mode') === 'shell' ? 'shell' : 'claude';

  const menu = routeProfile && routeSession && session ? {
    onRename: async () => {
      const t = await dialog.prompt('Rename session', session.title, { confirmLabel: 'Rename' });
      if (t) { await api.put(`/api/sessions/${routeProfile}/${routeSession}`, { title: t }); await loadTranscript(); void refreshOverview(); }
    },
    onPin: async () => { await api.put(`/api/sessions/${routeProfile}/${routeSession}`, { pinned: !session.pinned }); await loadTranscript(); void refreshOverview(); },
    pinned: session.pinned,
    onArchive: async () => { await api.put(`/api/sessions/${routeProfile}/${routeSession}`, { archived: session.status !== 'archived' }); await loadTranscript(); void refreshOverview(); },
    archived: session.status === 'archived',
  } : undefined;

  return (
    <div className="flex-1 min-h-0 flex flex-col h-full">
      {dialog.element}
      <SessionBar title={title} backTo={backTo} project={project?.name ?? (cwd ? shortPath(cwd) : undefined)} branch={session?.gitBranch ?? project?.branch}
        status={statusInfo} tab={tab} onTab={setTab} projectTabs={!!projectId} gitChanges={git?.isRepo ? git.files.length : undefined}
        contextPct={ctxPct} canStop={!!live.liveId && live.state !== 'stopped'} onStop={() => live.stop()} menu={menu} />
      <div className="flex-1 min-h-0 flex flex-col relative">
        {mounted.has('chat') && (
          <div className={tab === 'chat' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'}>
            <ChatView history={transcript?.messages ?? []} live={live} meta={meta} projectId={projectId} isNew={isNew}
              externalPid={external ? session?.pid : undefined}
              mode={mode} setMode={setMode} model={effectiveModel} setModel={setModel} effort={effort} setEffort={setEffort} onSend={onSend} />
          </div>
        )}
        {mounted.has('shell') && (
          <div className={tab === 'shell' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'}>
            <ShellView target={shellTarget} initialMode={isNew ? shellMode : 'claude'} resume={isNew ? undefined : sessionKey} visible={tab === 'shell'} />
          </div>
        )}
        {mounted.has('files') && projectId && (
          <div className={tab === 'files' ? 'flex-1 min-h-0 flex overflow-hidden' : 'hidden'}><FilesView root={projectId} /></div>
        )}
        {mounted.has('git') && projectId && (
          <div className={tab === 'git' ? 'flex-1 min-h-0 flex overflow-hidden' : 'hidden'}><GitView root={projectId} onChange={() => api.get<GitStatusResponse>('/api/git/status' + qs({ root: projectId })).then(setGit).catch(() => undefined)} /></div>
        )}
      </div>
    </div>
  );
}
