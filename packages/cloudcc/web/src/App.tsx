import { ReauthDialog } from './components/Reauth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';
import type { MetaResponse, OverviewResponse, StatusResponse } from '@shared/api';
import { api, ApiError, errMsg, setUnauthorizedHandler } from './lib/api';
import { onReconnect } from './lib/connection';
import { BootScreen } from './components/Skeletons';
import { ConnectionStatus } from './components/ConnectionStatus';
import { AppContext } from './lib/appContext';
import { Sidebar } from './components/Sidebar';
import { BottomNav, MobileFab, MobileTopBar } from './components/MobileNav';
import { CommandPalette } from './components/CommandPalette';
import { LocalFileHost } from './components/LocalFile';
import { NotificationHost } from './components/Notifications';
import { DesktopBanner } from './components/DesktopBanner';
import { ErrorNote, LogoMark } from './components/ui';
import { SetupPage } from './pages/Setup';
import { LoginPage } from './pages/Login';
import { DesktopPasskeyPage } from './pages/DesktopPasskey';
import { HomePage } from './pages/Home';
import { ChatsPage, ProjectsPage, RunningPage } from './pages/Lists';
import { ProjectPage } from './pages/ProjectPage';
import { SessionPage } from './pages/SessionPage';
import { SettingsPage } from './pages/SettingsPage';
import { UsagePage } from './pages/UsagePage';
import { PluginsPage } from './pages/PluginsPage';

export function App() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The server did not answer at all (still starting, or restarting): keep the boot screen and try again.
  const [unreachable, setUnreachable] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  // Re-renders the whole app when the language changes, so helpers like timeAgo() update too.
  const { t } = useTranslation();

  const loadStatus = useCallback(async () => {
    try { setStatus(await api.status()); setError(null); setUnreachable(false); } catch (e) {
      if (e instanceof ApiError && e.status === 0) setUnreachable(true);
      else setError(errMsg(e));
    }
  }, []);

  useEffect(() => { void loadStatus(); }, [loadStatus]);
  useEffect(() => {
    if (!unreachable || status) return;
    const id = setTimeout(() => void loadStatus(), 1500);
    return () => clearTimeout(id);
  }, [unreachable, status, loadStatus]);
  // Back after a restart or a network change: the session may have ended meanwhile.
  useEffect(() => onReconnect(() => void loadStatus()), [loadStatus]);
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void api.status().then((s) => { setStatus(s); if (!s.authenticated) navigate(s.setupComplete ? '/login' : '/setup' + location.search); });
    });
  }, [navigate, location.search]);

  if (error && !status) {
    return (
      <div className="min-h-full flex items-center justify-center p-6">
        <div className="max-w-md w-full flex flex-col gap-4">
          <LogoMark size={36} />
          <ErrorNote>{t('app.unreachable', { error })}</ErrorNote>
          <button className="text-accent text-sm self-start" onClick={() => void loadStatus()}>{t('actions.tryAgain')}</button>
        </div>
      </div>
    );
  }
  if (!status) return <BootScreen label={unreachable ? t('status.waitingForServer') : ''} />;

  const path = location.pathname;
  // Opened in the system browser by the desktop app; it works signed in or not.
  if (path === '/desktop-passkey') return <DesktopPasskeyPage status={status} />;
  if (!status.setupComplete && !path.startsWith('/setup')) return <Navigate to={'/setup' + location.search} replace />;
  if (status.setupComplete && !status.authenticated && path !== '/login') return <Navigate to="/login" replace />;

  return (
    <>
    <ConnectionStatus />
    {/* sensitive actions ask "Confirm it's you" anywhere a session exists, the setup wizard included */}
    {status.authenticated && <ReauthDialog status={status} />}
    <Routes>
      <Route path="/setup" element={status.setupComplete ? <Navigate to="/" replace /> : <SetupPage status={status} onStatus={loadStatus} />} />
      <Route path="/login" element={status.authenticated ? <Navigate to="/" replace /> : <LoginPage passkey={!!status.passkeyLogin} onLoggedIn={loadStatus} />} />
      <Route element={<Shell status={status} />}>
        <Route index element={<HomePage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/chats" element={<ChatsPage />} />
        <Route path="/running" element={<RunningPage />} />
        <Route path="/usage" element={<UsagePage />} />
        <Route path="/plugins" element={<PluginsPage />} />
        <Route path="/p/:projectId" element={<ProjectPage tab="chats" />} />
        <Route path="/p/:projectId/terminal" element={<ProjectPage tab="terminal" />} />
        <Route path="/p/:projectId/files" element={<ProjectPage tab="files" />} />
        <Route path="/p/:projectId/git" element={<ProjectPage tab="git" />} />
        <Route path="/s/:profileId/:sessionId" element={<SessionPage />} />
        <Route path="/new" element={<SessionPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/:section" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </>
  );
}

function Shell({ status }: { status: StatusResponse }) {
  const [overview, setOverview] = useState<OverviewResponse | undefined>();
  const [meta, setMeta] = useState<MetaResponse | undefined>();
  const [profileFilter, setProfileFilter] = useState<string | 'all'>(() => localStorage.getItem('cloudcc.profile') || 'all');
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen((v) => !v); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const refreshOverview = useCallback(async () => {
    try { setOverview(await api.get<OverviewResponse>('/api/overview')); } catch { /* handled by 401 handler / retry */ }
  }, []);

  useEffect(() => {
    void refreshOverview();
    void api.get<MetaResponse>('/api/meta').then(setMeta).catch(() => undefined);
    const t = setInterval(() => { if (!document.hidden) void refreshOverview(); }, 8000);
    // Back after the server was out of reach: refresh what the sidebar and pages show.
    const off = onReconnect(() => {
      void refreshOverview();
      void api.get<MetaResponse>('/api/meta').then(setMeta).catch(() => undefined);
    });
    return () => { clearInterval(t); off(); };
  }, [refreshOverview]);

  const enabledProfiles = overview?.profiles.filter((p) => p.enabled) ?? [];
  const multiProfile = enabledProfiles.length > 1;
  const effectiveFilter = multiProfile ? profileFilter : 'all';

  const ctx = useMemo(() => ({
    status,
    overview,
    meta,
    refreshOverview,
    multiProfile,
    profileFilter: effectiveFilter,
    setProfileFilter: (id: string | 'all') => { localStorage.setItem('cloudcc.profile', id); setProfileFilter(id); },
    profileLabel: (id: string) => overview?.profiles.find((p) => p.id === id)?.label ?? id,
    openSearch: () => setSearchOpen(true),
  }), [status, overview, meta, refreshOverview, multiProfile, effectiveFilter]);

  return (
    <AppContext.Provider value={ctx}>
      <div className="ui-zoom flex flex-col bg-bg overflow-hidden">
      <DesktopBanner />
      <div className="flex-1 min-h-0 flex flex-col min-[900px]:flex-row overflow-hidden">
        <Sidebar />
        <MobileTopBar />
        {/* The scroll area sits inside a fixed frame, so the phone's create button stays put while the page scrolls. */}
        <div className="flex-1 min-w-0 min-h-0 relative flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col">
            <Outlet />
          </div>
          <MobileFab />
        </div>
        <BottomNav />
      </div>
      </div>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} overview={overview} profileFilter={effectiveFilter} />
      <LocalFileHost />
      <NotificationHost />
    </AppContext.Provider>
  );
}
