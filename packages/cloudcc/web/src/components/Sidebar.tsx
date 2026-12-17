import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Activity, ChevronsUpDown, Folder, FolderKanban, Globe, House, LogOut, Menu, MessageSquare, MessagesSquare, Plus, Search, Settings, X } from 'lucide-react';
import { useApp } from '../lib/appContext';
import { api } from '../lib/api';
import { cx, Logo } from './ui';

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
  return (
    <div className="flex flex-col gap-0.5 shrink-0">
      <div className="flex items-center justify-between px-2.5 pt-1 pb-1">
        <span className="text-[11px] uppercase tracking-[.1em] text-dim">{title}</span>
        <Link to={to} onClick={onNavigate} className="text-[12px] text-muted hover:text-fg no-underline">See all</Link>
      </div>
      {children}
    </div>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { overview, multiProfile, profileFilter, setProfileFilter, status } = useApp();
  const loc = useLocation();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const path = loc.pathname;

  const inFilter = (ids: string[]) => profileFilter === 'all' || ids.includes(profileFilter);
  const projects = (overview?.projects ?? []).filter((p) => inFilter(p.profileIds))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivity - a.lastActivity);
  const allChats = (overview?.chats ?? []).filter((c) => inFilter([c.profileId]));
  const running = (overview?.running ?? []).filter((c) => inFilter([c.profileId]));
  const enabled = overview?.profiles.filter((p) => p.enabled) ?? [];
  const currentLabel = profileFilter === 'all' ? `All profiles (${enabled.length})` : enabled.find((p) => p.id === profileFilter)?.label ?? 'Profile';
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
              {[{ id: 'all', label: `All profiles (${enabled.length})` }, ...enabled.map((p) => ({ id: p.id, label: p.label }))].map((p) => (
                <button key={p.id} type="button" onClick={() => { setProfileFilter(p.id); setProfileOpen(false); }}
                  className={cx('w-full text-left px-3 min-h-9 rounded-lg text-[13px]', profileFilter === p.id ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')}>{p.label}</button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <Link to="/new" onClick={onNavigate} className="flex-1 no-underline flex items-center justify-center gap-1.5 bg-fg text-bg rounded-[10px] text-[14px] font-semibold min-h-10"><Plus size={16} /> New session</Link>
        <button type="button" aria-label="Search" title="Search" onClick={() => { navigate('/?focus=search'); onNavigate?.(); }}
          className="w-11 bg-field border border-line rounded-[10px] text-soft inline-flex items-center justify-center"><Search size={16} /></button>
      </div>

      <div className="flex flex-col gap-0.5">
        <NavLinkRow to="/" onNavigate={onNavigate} icon={<House size={16} />} label="Home" active={path === '/'} />
        <NavLinkRow to="/running" onNavigate={onNavigate} icon={<Activity size={16} className={running.length ? 'text-ok' : undefined} />} label="Running" active={path === '/running'}
          right={<Count n={running.length} tone="ok" />} />
        <NavLinkRow to="/projects" onNavigate={onNavigate} icon={<FolderKanban size={16} />} label="Projects" active={path === '/projects'} right={<Count n={projects.length} />} />
        <NavLinkRow to="/chats" onNavigate={onNavigate} icon={<MessagesSquare size={16} />} label="Chats" active={path === '/chats'} right={<Count n={allChats.length} />} />
      </div>

      {/* Recent projects and chats scroll together, so long lists never overlap. */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3.5 -mx-1 px-1 border-t border-line pt-3">
        <Group title="Recent projects" to="/projects" onNavigate={onNavigate}>
          {projects.slice(0, 8).map((p) => (
            <Link key={p.id} to={`/p/${p.id}`} onClick={onNavigate}
              className={cx('flex items-center gap-2.5 px-2.5 min-h-10 min-[900px]:min-h-[34px] rounded-lg text-[14px] no-underline', activeProject === p.id ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')}>
              <Folder size={15} className="text-dim shrink-0" /><span className="flex-1 truncate">{p.name}</span>
              {p.runningCount > 0 && <span className="w-[7px] h-[7px] rounded-full bg-ok" />}
            </Link>
          ))}
          {projects.length === 0 && <div className="px-2.5 text-[13px] text-dim">No projects yet</div>}
        </Group>

        {allChats.length > 0 && (
          <Group title="Recent chats" to="/chats" onNavigate={onNavigate}>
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

      <div className="shrink-0 flex flex-col gap-1.5 border-t border-line pt-3">
        <NavLinkRow to="/settings" onNavigate={onNavigate} icon={<Settings size={16} />} label="Settings" active={path.startsWith('/settings')} />
        <button type="button" onClick={logout} className="flex items-center gap-2.5 px-2.5 min-h-10 min-[900px]:min-h-9 rounded-lg text-[14px] text-soft hover:bg-hover hover:text-fg text-left bg-transparent border-0">
          <LogOut size={16} /> Sign out{status.user ? <span className="text-dim text-[12px] truncate">· {status.user.username}</span> : null}
        </button>
        <RemoteChip />
      </div>
    </div>
  );
}

function RemoteChip() {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    api.get<{ remote: { publicUrl?: string; status: string }; lan: { enabled: boolean; urls: string[] } }>('/api/system')
      .then((s) => {
        if (!alive) return;
        if (s.remote.publicUrl && s.remote.status === 'connected') setLabel(s.remote.publicUrl.replace(/^https?:\/\//, ''));
        else if (s.lan.enabled && s.lan.urls[0]) setLabel(s.lan.urls[0].replace(/^https?:\/\//, ''));
        else setLabel('localhost only');
      }).catch(() => undefined);
    return () => { alive = false; };
  }, []);
  if (!label) return null;
  return <div className="flex items-center gap-2 px-2.5 py-1 font-mono text-[11px] text-muted truncate"><Globe size={13} className="text-ok shrink-0" />{label}</div>;
}

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); }, [loc.pathname, loc.search]);
  // Sessions have their own header with a menu and a back button; on a phone a second bar would waste space.
  const inSession = /^\/(s\/|new)/.test(loc.pathname);

  return (
    <>
      {/* Desktop */}
      <nav aria-label="Main navigation" className="hidden min-[900px]:flex w-[264px] shrink-0 flex-col bg-panel border-r border-line px-3 py-4 overflow-y-auto">
        <SidebarBody />
      </nav>

      {/* Mobile top bar */}
      {!inSession && (
        <div className="min-[900px]:hidden flex items-center gap-2 px-3 py-2 bg-panel border-b border-line shrink-0" style={{ paddingTop: 'max(8px, env(safe-area-inset-top))' }}>
          <button type="button" aria-label="Open navigation" onClick={() => setOpen(true)} className="w-10 h-10 rounded-[10px] border border-line bg-transparent text-fg inline-flex items-center justify-center"><Menu size={20} /></button>
          <Link to="/" className="flex-1 no-underline text-fg"><Logo /></Link>
          <Link to="/?focus=search" aria-label="Search" className="w-10 h-10 rounded-[10px] border border-line text-soft inline-flex items-center justify-center"><Search size={18} /></Link>
          <Link to="/new" aria-label="New session" className="w-10 h-10 rounded-[10px] bg-fg text-bg inline-flex items-center justify-center"><Plus size={20} /></Link>
        </div>
      )}

      {open && <MobileDrawer onClose={() => setOpen(false)} />}
    </>
  );
}

export function MobileDrawer({ onClose }: { onClose: () => void }) {
  return (
    <div className="min-[900px]:hidden fixed inset-0 z-40 flex">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <nav aria-label="Main navigation" className="relative w-[86vw] max-w-[320px] h-full bg-panel border-r border-line px-3 py-4 overflow-y-auto box-border" style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}>
        <button type="button" aria-label="Close navigation" onClick={onClose} className="absolute right-3 top-3 w-10 h-10 rounded-[10px] bg-transparent border-0 text-soft inline-flex items-center justify-center"><X size={20} /></button>
        <SidebarBody onNavigate={onClose} />
      </nav>
    </div>
  );
}
