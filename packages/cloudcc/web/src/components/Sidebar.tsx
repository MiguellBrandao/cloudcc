import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Activity, Check, ChevronsUpDown, Copy, Folder, FolderKanban, Globe, House, LogOut, MessageSquare, MessagesSquare, Plus, Puzzle, Search, Settings } from 'lucide-react';
import { SidebarUsage } from './UsageWidgets';
import { useApp } from '../lib/appContext';
import { api } from '../lib/api';
import { cx, Logo } from './ui';
import { useTranslation } from 'react-i18next';

function NavLinkRow({ to, icon, label, active, right, onNavigate }: { to: string; icon: React.ReactNode; label: string; active: boolean; right?: React.ReactNode; onNavigate?: () => void }) {
  return (
    <Link to={to} onClick={onNavigate} aria-current={active ? 'page' : undefined}
      className={cx('flex items-center gap-2.5 px-2.5 min-h-10 min-[900px]:min-h-9 rounded-lg text-[14px] no-underline', active ? 'bg-raised text-fg' : 'text-soft hover:bg-hover hover:text-fg')}>
      <span className="shrink-0 inline-flex">{icon}</span><span className="flex-1 truncate">{label}</span>{right}
    </Link>
  );
}

function Count({ n, tone }: { n: number; tone?: 'ok' }) {
  if (!n) return null;
  return <span className={cx('text-[12px] rounded-full px-2', tone === 'ok' ? 'text-ok bg-ok-bg' : 'text-muted')}>{n}</span>;
}

function Group({ title, to, onNavigate, children }: { title: string; to: string; onNavigate?: () => void; children: React.ReactNode }) {
  const { t } = useTranslation('nav');
  return (
    <div className="flex flex-col gap-0.5 shrink-0">
      <div className="flex items-center justify-between px-2.5 pt-1 pb-1">
        <span className="text-[11px] uppercase tracking-[.1em] text-dim">{title}</span>
        <Link to={to} onClick={onNavigate} className="text-[12px] text-muted hover:text-fg no-underline">{t('seeAll')}</Link>
      </div>
      {children}
    </div>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { overview, multiProfile, profileFilter, setProfileFilter, status, openSearch } = useApp();
  const { t } = useTranslation('nav');
  const loc = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const path = loc.pathname;

  const inFilter = (ids: string[]) => profileFilter === 'all' || ids.includes(profileFilter);
  const projects = (overview?.projects ?? []).filter((p) => inFilter(p.profileIds))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivity - a.lastActivity);
  const allChats = (overview?.chats ?? []).filter((c) => inFilter([c.profileId]));
  const running = (overview?.running ?? []).filter((c) => inFilter([c.profileId]));
  const enabled = overview?.profiles.filter((p) => p.enabled) ?? [];
  const currentLabel = profileFilter === 'all' ? t('allProfiles', { count: enabled.length }) : enabled.find((p) => p.id === profileFilter)?.label ?? t('profile');
  const activeProject = /^\/p\/([^/]+)/.exec(path)?.[1];
  const activeSession = /^\/s\/[^/]+\/([^/?]+)/.exec(path)?.[1];

  const logout = async () => {
    try { await api.post('/api/auth/logout'); } finally { window.location.href = '/login'; }
  };

  return (
    <div className="flex flex-col gap-3.5 h-full">
      <div className="px-1.5 pt-1"><Logo /></div>

      {multiProfile && (
        <div className="relative">
          <button type="button" onClick={() => setProfileOpen((v) => !v)} aria-expanded={profileOpen}
            className="w-full flex items-center gap-2 bg-field border border-line rounded-[10px] px-3 min-h-10 text-[13px] text-fg">
            <span className="w-2 h-2 rounded-full bg-accent shrink-0" /><span className="flex-1 text-left truncate">{currentLabel}</span><ChevronsUpDown size={15} className="text-muted" />
          </button>
          {profileOpen && (
            <div className="absolute z-30 left-0 right-0 mt-1 bg-surface border border-line2 rounded-xl p-1 shadow-2xl">
              {[{ id: 'all', label: t('allProfiles', { count: enabled.length }) }, ...enabled.map((p) => ({ id: p.id, label: p.label }))].map((p) => (
                <button key={p.id} type="button" onClick={() => { setProfileFilter(p.id); setProfileOpen(false); }}
                  className={cx('w-full text-left px-3 min-h-9 rounded-lg text-[13px]', profileFilter === p.id ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')}>{p.label}</button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <Link to="/new" onClick={onNavigate} className="flex-1 no-underline flex items-center justify-center gap-1.5 bg-fg text-bg rounded-[10px] text-[14px] font-semibold min-h-10"><Plus size={16} /> {t('newSession')}</Link>
        <button type="button" aria-label={t('searchShortcut')} title={t('searchShortcut')} onClick={() => { openSearch(); onNavigate?.(); }}
          className="w-11 bg-field border border-line rounded-[10px] text-soft inline-flex items-center justify-center"><Search size={16} /></button>
      </div>

      <div className="flex flex-col gap-0.5">
        <NavLinkRow to="/" onNavigate={onNavigate} icon={<House size={16} />} label={t('home')} active={path === '/'} />
        <NavLinkRow to="/running" onNavigate={onNavigate} icon={<Activity size={16} className={running.length ? 'text-ok' : undefined} />} label={t('running')} active={path === '/running'}
          right={<Count n={running.length} tone="ok" />} />
        <NavLinkRow to="/projects" onNavigate={onNavigate} icon={<FolderKanban size={16} />} label={t('projects')} active={path === '/projects'} right={<Count n={projects.length} />} />
        <NavLinkRow to="/chats" onNavigate={onNavigate} icon={<MessagesSquare size={16} />} label={t('chats')} active={path === '/chats'} right={<Count n={allChats.length} />} />
        <NavLinkRow to="/plugins" onNavigate={onNavigate} icon={<Puzzle size={16} />} label={t('plugins')} active={path === '/plugins'} />
      </div>

      {/* Recent projects and chats scroll together, so long lists never overlap. */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3.5 -mx-1 px-1 border-t border-line pt-3">
        <Group title={t('recentProjects')} to="/projects" onNavigate={onNavigate}>
          {projects.slice(0, 8).map((p) => (
            <Link key={p.id} to={`/p/${p.id}`} onClick={onNavigate}
              className={cx('flex items-center gap-2.5 px-2.5 min-h-10 min-[900px]:min-h-[34px] rounded-lg text-[14px] no-underline', activeProject === p.id ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')}>
              <Folder size={15} className="text-dim shrink-0" /><span className="flex-1 truncate">{p.name}</span>
              {p.runningCount > 0 && <span className="w-[7px] h-[7px] rounded-full bg-ok" />}
            </Link>
          ))}
          {projects.length === 0 && <div className="px-2.5 text-[13px] text-dim">{t('noProjects')}</div>}
        </Group>

        {allChats.length > 0 && (
          <Group title={t('recentChats')} to="/chats" onNavigate={onNavigate}>
            {allChats.slice(0, 6).map((c) => (
              <Link key={c.profileId + c.id} to={`/s/${c.profileId}/${c.id}`} onClick={onNavigate}
                className={cx('flex items-center gap-2.5 px-2.5 min-h-10 min-[900px]:min-h-[34px] rounded-lg text-[14px] no-underline', activeSession === c.id ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')}>
                <MessageSquare size={15} className="text-dim shrink-0" /><span className="flex-1 truncate">{c.title}</span>
                {c.status !== 'idle' && <span className="w-[7px] h-[7px] rounded-full bg-ok" />}
              </Link>
            ))}
          </Group>
        )}
      </div>

      <div className="shrink-0 flex flex-col gap-1.5">
        <RemoteChip />
        <SidebarUsage />
      </div>
      <div className="shrink-0 flex flex-col gap-1.5 border-t border-line pt-3">
        <NavLinkRow to="/settings" onNavigate={onNavigate} icon={<Settings size={16} />} label={t('settings')} active={path.startsWith('/settings')} />
        <button type="button" onClick={logout} className="flex items-center gap-2.5 px-2.5 min-h-10 min-[900px]:min-h-9 rounded-lg text-[14px] text-soft hover:bg-hover hover:text-fg text-left bg-transparent border-0">
          <LogOut size={16} /> {t('signOut')}{status.user ? <span className="text-dim text-[12px] truncate">· {status.user.username}</span> : null}
        </button>
      </div>
    </div>
  );
}

/** Where this CloudCC can be opened: public link, LAN address or localhost. Click to copy. */
function RemoteChip() {
  const [info, setInfo] = useState<{ url: string; kind: 'public' | 'lan' | 'local' } | null>(null);
  const [copied, setCopied] = useState(false);
  const { t } = useTranslation('nav');
  useEffect(() => {
    let alive = true;
    api.get<{ port: number; remote: { publicUrl?: string; status: string }; lan: { enabled: boolean; urls: string[] } }>('/api/system')
      .then((s) => {
        if (!alive) return;
        if (s.remote.publicUrl && s.remote.status === 'connected') setInfo({ url: s.remote.publicUrl, kind: 'public' });
        else if (s.lan.enabled && s.lan.urls[0]) setInfo({ url: s.lan.urls[0], kind: 'lan' });
        else setInfo({ url: `http://localhost:${s.port}`, kind: 'local' });
      }).catch(() => undefined);
    return () => { alive = false; };
  }, []);
  if (!info) return null;
  const label = info.url.replace(/^https?:\/\//, '');
  const copy = async () => {
    try { await navigator.clipboard.writeText(info.url); } catch {
      const ta = document.createElement('textarea'); ta.value = info.url; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div className="shrink-0 flex items-center gap-2 rounded-lg border border-line bg-field pl-2.5 pr-1 py-1">
      <Globe size={14} className={info.kind === 'local' ? 'text-muted shrink-0' : 'text-ok shrink-0'} />
      <span className="flex-1 min-w-0">
        <span className="block font-mono text-[12px] text-fg truncate" title={info.url}>{label}</span>
        <span className="block text-[10.5px] text-dim">{t(`remote.${info.kind}`)}</span>
      </span>
      <button type="button" onClick={copy} aria-label={t('remote.copy')} title={t('remote.copy')} className="w-8 h-8 rounded-md bg-transparent border-0 text-muted hover:text-fg inline-flex items-center justify-center shrink-0">
        {copied ? <Check size={14} className="text-ok" /> : <Copy size={14} />}
      </button>
    </div>
  );
}

export function Sidebar() {
  const { t } = useTranslation('nav');
  return (
    <nav aria-label={t('mainNavigation')} className="hidden min-[900px]:flex w-[244px] shrink-0 flex-col bg-panel border-r border-line px-2.5 py-3.5 overflow-y-auto">
      <SidebarBody />
    </nav>
  );
}
