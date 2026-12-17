import { Link, useLocation } from 'react-router';
import { Activity, FolderKanban, House, MessagesSquare, Plus, Search, Settings } from 'lucide-react';
import { useApp } from '../lib/appContext';
import { cx, LogoMark } from './ui';
import { useTranslation } from 'react-i18next';

// Phone layout (below 900px): a slim title bar on top and a tab bar at the bottom, like a native app.
// Sessions and new sessions use the whole screen, so neither bar shows there.

const TITLES: [RegExp, 'home' | 'projects' | 'chats' | 'running' | 'settings' | 'usage' | 'plugins'][] = [
  [/^\/$/, 'home'],
  [/^\/projects/, 'projects'],
  [/^\/chats/, 'chats'],
  [/^\/running/, 'running'],
  [/^\/settings/, 'settings'],
  [/^\/usage/, 'usage'],
  [/^\/plugins/, 'plugins'],
];

export function MobileTopBar() {
  const { openSearch } = useApp();
  const { t } = useTranslation('nav');
  const { pathname } = useLocation();
  const key = TITLES.find(([re]) => re.test(pathname))?.[1];
  if (!key) return null;
  const title = key === 'home' ? 'CloudCC' : t(key); // project pages and sessions have their own header
  return (
    <header className="min-[900px]:hidden flex items-center gap-3 px-4 pb-2 bg-bg shrink-0" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
      <LogoMark size={30} />
      <h1 className="flex-1 m-0 font-display text-[22px] font-bold tracking-tight truncate">{title}</h1>
      <button type="button" aria-label={t('search')} onClick={openSearch} className="w-11 h-11 rounded-xl border border-line bg-surface text-fg inline-flex items-center justify-center"><Search size={19} /></button>
    </header>
  );
}

export function BottomNav() {
  const { overview, profileFilter } = useApp();
  const { t: tr } = useTranslation('nav');
  const { pathname } = useLocation();
  if (/^\/(s\/|new)/.test(pathname)) return null;
  const running = (overview?.running ?? []).filter((s) => profileFilter === 'all' || s.profileId === profileFilter);
  const waiting = running.some((s) => s.status === 'waiting');
  const tabs = [
    { to: '/', label: tr('home'), icon: <House size={21} />, active: pathname === '/' },
    { to: '/running', label: tr('running'), icon: <Activity size={21} />, active: pathname.startsWith('/running'), badge: running.length },
    { to: '/projects', label: tr('projects'), icon: <FolderKanban size={21} />, active: pathname.startsWith('/projects') || pathname.startsWith('/p/') },
    { to: '/chats', label: tr('chats'), icon: <MessagesSquare size={21} />, active: pathname.startsWith('/chats') },
    { to: '/settings', label: tr('settings'), icon: <Settings size={21} />, active: pathname.startsWith('/settings') || pathname.startsWith('/usage') || pathname.startsWith('/plugins') },
  ];
  return (
    <nav aria-label={tr('mainNavigation')} className="min-[900px]:hidden shrink-0 grid grid-cols-5 bg-panel border-t border-line" style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}>
      {tabs.map((t) => (
        <Link key={t.to} to={t.to} aria-current={t.active ? 'page' : undefined}
          className={cx('relative no-underline flex flex-col items-center justify-center gap-1 pt-2.5 pb-1.5 text-[11.5px]', t.active ? 'text-fg' : 'text-muted')}>
          <span className="relative inline-flex">
            {t.icon}
            {!!t.badge && (
              <span className={cx('absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-semibold inline-flex items-center justify-center text-bg', waiting ? 'bg-accent' : 'bg-ok')}>{t.badge}</span>
            )}
          </span>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Phone: the create button for the current page. It sits above the tab bar and never scrolls with the page. */
export function MobileFab() {
  const { pathname } = useLocation();
  const { status } = useApp();
  const { t } = useTranslation('nav');
  const fab =
    pathname === '/' || pathname === '/running' || pathname === '/projects' ? { to: '/new', label: t('newSession') }
      : pathname === '/chats' && status.homeDir ? { to: `/new?cwd=${encodeURIComponent(status.homeDir)}`, label: t('newChat') }
        : null;
  if (!fab) return null;
  return (
    <Link to={fab.to} className="min-[900px]:hidden absolute z-30 right-4 bottom-4 no-underline inline-flex items-center gap-2 bg-fg text-bg rounded-2xl px-5 min-h-[52px] text-[16px] font-semibold shadow-[0_10px_30px_rgba(0,0,0,.35)]">
      <Plus size={19} />{fab.label}
    </Link>
  );
}
