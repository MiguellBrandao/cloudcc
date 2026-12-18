import { setToolBaseDir } from '../components/chat/Transcript';
import { ChatSkeleton } from '../components/Skeletons';
import { AddProjectButton } from '../components/AddProject';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, ChevronRight, GitBranch, House, MessageSquare, MessageSquarePlus, Pin } from 'lucide-react';
import { Page, ProjectGrid, SearchBox, SectionTitle } from '../components/lists';
import type { TrustResponse, TerminalInfo, Attachment, EffortLevel, GitStatusResponse, PermissionMode, ProjectDetailResponse, TranscriptResponse } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { useApp } from '../lib/appContext';
import { useLiveChat } from '../lib/useChatSocket';
import { getLastModel, getLastView, setLastModel, setLastView } from '../lib/prefs';
import { shortPath, timeAgo, tintFor } from '../lib/format';
import { SessionBar, type SessionTab } from '../components/SessionBar';
import { ChatView } from '../components/chat/ChatView';
import { FilesView, TerminalView } from '../components/lazy';
import { GitView } from '../components/GitView';
import { ErrorNote, useDialog } from '../components/ui';
import { TrustFindings } from '../components/chat/TrustFindings';
import { useTranslation } from 'react-i18next';

export function SessionPage() {
  const { t: tr } = useTranslation(['chat', 'common']);
  const { profileId: routeProfile, sessionId: routeSession } = useParams();
  const [params, setParams] = useSearchParams();
  const { overview, meta, refreshOverview } = useApp();
  const dialog = useDialog();
  const navigate = useNavigate();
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
  const [mode, setModeState] = useState<PermissionMode>((prefs.mode as PermissionMode) || 'auto');
  // undefined: never chosen, so a resumed session keeps its model; '' = Claude Code's default model
  const [model, setModelState] = useState<string | undefined>(prefs.model);
  const [effort, setEffortState] = useState<EffortLevel>((prefs.effort as EffortLevel) || 'medium');
  const [ultracode, setUltracodeState] = useState<boolean>(!!prefs.ultracode);
  const effectiveModel = model ?? session?.model ?? '';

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
  const setEffort = (e: EffortLevel) => { setEffortState(e); setLastModel({ effort: e, effortChosen: true }); live.setFlags(e, ultracode); };
  const setUltracode = (u: boolean) => { setUltracodeState(u); setLastModel({ ultracode: u }); live.setFlags(effort, u); };

  const onSend = async (text: string, attachments: Attachment[]): Promise<boolean> => {
    if (!profileId || !cwd) { live.setError(tr('session.noFolder')); return false; }
    if (live.liveId && live.state !== 'stopped' && live.state !== 'error') { live.send(text, attachments); return true; }
    // A folder whose own settings run code (hooks, MCP servers…) is trusted once, before Claude first starts there.
    try {
      const trust = await api.get<TrustResponse>(`/api/trust${qs({ profileId, cwd })}`);
      if (!trust.trusted) {
        const ok = await dialog.confirm(tr('trust.title'), <TrustFindings cwd={cwd} findings={trust.findings} />, { confirmLabel: tr('trust.confirm'), danger: true });
        if (!ok) return false;
        await api.post('/api/trust', { cwd });
      }
    } catch (e) {
      live.setError(errMsg(e));
      return false;
    }
    live.start({ profileId, cwd, resume: createdId ?? routeSession, model: effectiveModel, effort, permissionMode: mode, ultracode, text, attachments });
    return true;
  };

  // A message sent to a live chat that a CloudCC restart closed goes again, resuming the session.
  useEffect(() => {
    if (!live.resend) return;
    const r = live.resend;
    live.clearResend();
    void onSend(r.text, r.attachments ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live.resend]);

  // ---- tabs ----
  // Without ?view=, a session opens on the view (chat or terminal) used last on this device.
  const viewParam = params.get('view') === 'shell' ? 'terminal' : params.get('view'); // old links said shell
  const tab = (['chat', 'terminal', 'files', 'git'].includes(viewParam || '') ? viewParam : (isNew ? 'chat' : getLastView())) as SessionTab;
  const [resumeRequest, setResumeRequest] = useState(0);

  // Is this chat open in Claude Code in one of the project's terminals? Then the web chat is read only.
  const [cliTerm, setCliTerm] = useState<TerminalInfo | null>(null);
  useEffect(() => {
    const sid = createdId ?? routeSession;
    if (!sid || (!projectId && !cwd)) { setCliTerm(null); return; }
    let gone = false;
    const tick = () => api.get<{ terminals: TerminalInfo[] }>('/api/terminals' + qs(projectId ? { projectId } : { root: cwd }))
      .then((r) => { if (!gone) setCliTerm(r.terminals.find((t) => t.resume === sid && t.state === 'running' && /claude/i.test(t.process)) ?? null); })
      .catch(() => undefined);
    void tick();
    const t = setInterval(tick, 3000);
    return () => { gone = true; clearInterval(t); };
  }, [projectId, cwd, createdId, routeSession]);
  const openCli = () => { if (!cliTerm) return; setLastView('terminal'); const n = new URLSearchParams(params); n.set('view', 'terminal'); n.set('term', cliTerm.id); setParams(n, { replace: true }); };
  const setTab = (t: SessionTab) => { setLastView(t); const n = new URLSearchParams(params); n.set('view', t); setParams(n, { replace: true }); };
  const [mounted, setMounted] = useState<Set<SessionTab>>(new Set([tab]));
  useEffect(() => { setMounted((m) => (m.has(tab) ? m : new Set(m).add(tab))); }, [tab]);

  const [git, setGit] = useState<GitStatusResponse | null>(null);
  useEffect(() => {
    if (!projectId) return;
    api.get<GitStatusResponse>('/api/git/status' + qs({ root: projectId })).then(setGit).catch(() => undefined);
  }, [projectId, tab]);

  const statusInfo = useMemo(() => {
    if (live.pending.length || session?.status === 'waiting') return { label: tr('session.status.needsApproval'), color: 'var(--color-accent)', pulse: true };
    if (live.state === 'running' || live.state === 'starting') return { label: tr('session.status.running'), color: '#3FB97A', pulse: true };
    if (external) return { label: tr('session.status.runningElsewhere'), color: '#3FB97A', pulse: true };
    if (isNew && !live.liveId) return { label: tr('session.status.new'), color: 'var(--color-muted)' };
    return { label: live.liveId && live.state === 'idle' ? tr('session.status.idle') : tr('session.status.stopped'), color: 'var(--color-muted)' };
  }, [live.pending.length, live.state, live.liveId, session?.status, external, isNew, tr]);

  if (error && !transcript) return <div className="p-6"><ErrorNote>{error}</ErrorNote></div>;
  if (!isNew && !transcript) return <ChatSkeleton />;
  if (isNew && !overview) return <ChatSkeleton />;
  if (isNew && qProject && !project) return <ChatSkeleton />;
  if (isNew && !cwd) return <NewSessionPicker />;

  const title = session?.title || (isNew ? tr('session.newTitle') : tr('session.untitled'));
  const ctxPct = live.usage && live.usage.contextWindow ? Math.round((live.usage.contextTokens / live.usage.contextWindow) * 100) : undefined;
  const backTo = projectId ? `/p/${projectId}` : '/chats';
  const sessionKey = createdId ?? routeSession;
  const terminalScope = projectId ? { projectId } : { root: cwd };

  const menu = routeProfile && routeSession && session ? {
    onRename: async () => {
      const t = await dialog.prompt(tr('session.rename'), session.title, { confirmLabel: tr('common:actions.rename') });
      if (t) { await api.put(`/api/sessions/${routeProfile}/${routeSession}`, { title: t }); await loadTranscript(); void refreshOverview(); }
    },
    onPin: async () => { await api.put(`/api/sessions/${routeProfile}/${routeSession}`, { pinned: !session.pinned }); await loadTranscript(); void refreshOverview(); },
    pinned: session.pinned,
    onContinueInCli: () => { setTab('terminal'); setResumeRequest((n) => n + 1); },
  } : undefined;

  return (
    <div className="flex-1 min-h-0 flex flex-col h-full">
      {dialog.element}
      <SessionBar title={title} backTo={backTo} project={project?.name ?? (cwd ? shortPath(cwd) : undefined)} branch={session?.gitBranch ?? project?.branch}
        status={statusInfo} tab={tab} onTab={setTab} projectTabs={!!projectId} gitChanges={git?.isRepo ? git.files.length : undefined}
        contextPct={ctxPct} menu={menu} />
      <div className="flex-1 min-h-0 flex flex-col relative">
        {mounted.has('chat') && (
          <div className={tab === 'chat' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'}>
            <ChatView history={transcript?.messages ?? []} live={live} meta={meta} projectId={projectId} isNew={isNew}
              externalPid={external ? session?.pid : undefined} cliTerminal={cliTerm} onOpenCli={openCli}
              cutByRestart={!live.liveId ? transcript?.cutByRestart : undefined} onContinue={() => onSend('Continue where you left off.', [])}
              mode={mode} setMode={setMode} model={effectiveModel} setModel={setModel} effort={effort} setEffort={setEffort} ultracode={ultracode} setUltracode={setUltracode} onSend={onSend}
              profiles={isNew ? overview?.profiles.filter((pr) => pr.enabled).map((pr) => ({ id: pr.id, label: pr.label })) : undefined}
              profileId={profileId}
              onProfile={(id) => { const n = new URLSearchParams(params); n.set('profileId', id); setParams(n, { replace: true }); }}
              cwd={cwd} title={title} sessionId={createdId ?? routeSession}
              onNewSession={() => navigate(projectId ? `/new?projectId=${projectId}${profileId ? `&profileId=${profileId}` : ''}` : cwd ? `/new?cwd=${encodeURIComponent(cwd)}` : '/new')} />
          </div>
        )}
        {mounted.has('terminal') && (
          <div className={tab === 'terminal' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'}>
            <TerminalView scope={terminalScope} profileId={profileId} sessionId={sessionKey} initialTerm={params.get('term') ?? undefined}
              resumeRequest={resumeRequest} visible={tab === 'terminal'} />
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

/** /new without a folder: pick a project, or start a loose chat in the home folder. */
function NewSessionPicker() {
  const { t } = useTranslation(['chat', 'common']);
  const { overview, status, profileFilter } = useApp();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const ql = q.trim().toLowerCase();
  const projects = (overview?.projects ?? [])
    .filter((p) => (profileFilter === 'all' || p.profileIds.includes(profileFilter)) && (!ql || p.name.toLowerCase().includes(ql) || p.path.toLowerCase().includes(ql)))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivity - a.lastActivity);
  return (
    <div className="flex flex-col">
      {/* phone: a compact header with a way back (there is no tab bar on this screen) */}
      <header className="min-[900px]:hidden flex items-center gap-3 px-3 pb-1 pt-[max(10px,env(safe-area-inset-top))] shrink-0">
        <Link to="/" aria-label={t('common:actions.back')} className="w-10 h-10 rounded-[10px] text-fg inline-flex items-center justify-center shrink-0"><ArrowLeft size={20} /></Link>
        <div className="min-w-0"><h1 className="m-0 font-display text-[20px] font-bold">{t('session.newTitle')}</h1><div className="text-[13px] text-muted truncate">{t('picker.where')}</div></div>
      </header>
      <Page>
        <div className="flex flex-wrap gap-x-6 gap-y-3 items-center">
          <div className="max-[899px]:hidden flex-[1_1_260px] min-w-0">
            <h1 className="m-0 flex items-center gap-2.5 font-display text-[clamp(24px,2.4vw,32px)] tracking-tight"><MessageSquarePlus size={26} className="text-muted" />{t('session.newTitle')}</h1>
            <div className="text-[14px] text-muted mt-1">{t('picker.where')}</div>
          </div>
          <SearchBox value={q} onChange={setQ} placeholder={t('picker.findPlaceholder')} className="max-[899px]:flex-[1_1_100%]" />
        </div>
        {!ql && (
          <div className="grid gap-3.5 min-[700px]:grid-cols-2">
            {status.homeDir && (
              <button type="button" onClick={() => navigate(`/new?cwd=${encodeURIComponent(status.homeDir!)}`, { replace: true })}
                className="text-left flex items-center gap-4 bg-surface border border-line hover:border-line3 rounded-[14px] p-4 min-[900px]:p-5 text-fg transition-colors min-w-0">
                <span className="w-11 h-11 min-[900px]:w-12 min-[900px]:h-12 rounded-xl bg-chip inline-flex items-center justify-center text-soft shrink-0"><House size={20} /></span>
                <span className="flex-1 min-w-0"><span className="block font-semibold text-[15.5px]">{t('picker.home')}</span><span className="block text-[13px] text-muted">{t('picker.homeHint', { path: shortPath(status.homeDir) })}</span></span>
                <ChevronRight size={18} className="text-dim shrink-0" />
              </button>
            )}
            <AddProjectButton variant="card" />
          </div>
        )}
        <SectionTitle right={<span className="text-[13px] text-dim">{projects.length}</span>}>{t('picker.projects')}</SectionTitle>
        {projects.length ? (
          <ProjectGrid>
            {projects.map((p) => (
              <button key={p.id} type="button" onClick={() => navigate(`/new?projectId=${p.id}`, { replace: true })}
                className="text-left text-fg bg-surface border border-line rounded-[14px] p-4 flex flex-col gap-3 hover:border-line3 transition-colors min-w-0">
                <span className="flex items-center gap-2.5 min-w-0 w-full">
                  <span className="w-[34px] h-[34px] rounded-[9px] bg-chip inline-flex items-center justify-center font-display font-bold shrink-0" style={{ color: tintFor(p.name) }}>{p.name[0]?.toUpperCase()}</span>
                  <span className="flex-1 min-w-0 font-semibold text-[16px] truncate">{p.name}</span>
                  {p.pinned && <Pin size={14} className="text-muted shrink-0" />}
                </span>
                <span className="block w-full font-mono text-[12px] text-dim truncate">{shortPath(p.path)}</span>
                <span className="flex items-center gap-3.5 text-[13px] text-muted min-w-0 w-full">
                  <span className="inline-flex items-center gap-1.5"><MessageSquare size={13} />{p.sessionCount}</span>
                  {p.branch && <span className="inline-flex items-center gap-1.5 min-w-0"><GitBranch size={13} className="shrink-0" /><span className="truncate">{p.branch}</span></span>}
                  <span className="ml-auto whitespace-nowrap">{timeAgo(p.lastActivity)}</span>
                </span>
              </button>
            ))}
          </ProjectGrid>
        ) : (
          <div className="text-[14px] text-muted py-10 text-center border border-dashed border-line rounded-[14px]">{t('picker.none')}</div>
        )}
      </Page>
    </div>
  );
}
