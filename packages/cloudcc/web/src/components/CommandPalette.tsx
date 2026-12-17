import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Activity, CornerDownLeft, FolderKanban, Globe, House, MessageSquare, MessagesSquare, Monitor, Plus, Search, Server, ShieldCheck, Users, GitBranch, Folder,
} from 'lucide-react';
import type { OverviewResponse } from '@shared/api';
import { shortPath, timeAgo } from '../lib/format';
import { cx } from './ui';
import { Trans, useTranslation } from 'react-i18next';

interface Item { id: string; group: string; label: string; /** what the query matches, when it is not the label */ match?: string; hint?: string; icon: React.ReactNode; to: string; keywords?: string; rank?: number }

// Labels are keys under nav:palette.pages, translated when the palette opens. Keywords stay English on purpose:
// they are extra search terms, and the translated label is searched too.
const PAGES: (Omit<Item, 'group' | 'label'> & { label: PageKey })[] = [
  { id: 'p-home', label: 'home', icon: <House size={16} />, to: '/' },
  { id: 'p-projects', label: 'projects', icon: <FolderKanban size={16} />, to: '/projects' },
  { id: 'p-chats', label: 'chats', icon: <MessagesSquare size={16} />, to: '/chats' },
  { id: 'p-running', label: 'running', icon: <Activity size={16} />, to: '/running' },
  { id: 's-remote', label: 'remote', icon: <Globe size={16} />, to: '/settings/remote', keywords: 'domain cloudflare tailscale lan network phone' },
  { id: 's-security', label: 'security', icon: <ShieldCheck size={16} />, to: '/settings/security', keywords: 'password passkey two-factor 2fa devices' },
  { id: 's-profiles', label: 'profiles', icon: <Users size={16} />, to: '/settings/profiles' },
  { id: 's-git', label: 'git', icon: <GitBranch size={16} />, to: '/settings/git', keywords: 'github gitlab' },
  { id: 's-service', label: 'service', icon: <Server size={16} />, to: '/settings/service', keywords: 'service autostart awake' },
  { id: 's-appearance', label: 'appearance', icon: <Monitor size={16} />, to: '/settings/appearance', keywords: 'theme light dark color size' },
];

type PageKey = 'home' | 'projects' | 'chats' | 'running' | 'remote' | 'security' | 'profiles' | 'git' | 'service' | 'appearance';

function score(q: string, ...fields: (string | undefined)[]) {
  let best = 0;
  for (const f of fields) {
    const v = f?.toLowerCase();
    if (!v) continue;
    if (v.startsWith(q)) best = Math.max(best, 3);
    else if (v.split(/[\s/._-]+/).some((w) => w.startsWith(q))) best = Math.max(best, 2);
    else if (v.includes(q)) best = Math.max(best, 1);
  }
  return best;
}

/** Search everything from anywhere: Cmd/Ctrl+K, or the search buttons. */
export function CommandPalette({ open, onClose, overview, profileFilter }: { open: boolean; onClose: () => void; overview?: OverviewResponse; profileFilter: string | 'all' }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation(['nav', 'common']);

  useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => inputRef.current?.focus(), 0); } }, [open]);

  const items = useMemo<Item[]>(() => {
    if (!overview) return [];
    const ql = q.trim().toLowerCase();
    const inFilter = (ids: string[]) => profileFilter === 'all' || ids.includes(profileFilter);
    const projectName = (id: string | null) => overview.projects.find((p) => p.id === id)?.name;
    const out: Item[] = [];
    const add = (group: string, list: Omit<Item, 'group'>[], limit: number, match: (i: Omit<Item, 'group'>) => number) => {
      const ranked = list.map((i) => ({ ...i, group, rank: ql ? match(i) : 1 })).filter((i) => i.rank > 0);
      if (ql) ranked.sort((a, b) => b.rank - a.rank);
      out.push(...ranked.slice(0, limit));
    };
    const running = overview.running.filter((s) => inFilter([s.profileId]));
    add(t('palette.groups.running'), running.map((s) => ({ id: 'r' + s.id, label: s.title, hint: s.status === 'waiting' ? t('palette.needsApproval') : projectName(s.projectId) ?? t('palette.runningHint'), icon: <Activity size={16} className="text-ok" />, to: `/s/${s.profileId}/${s.id}`, keywords: s.cwd })), 6, (i) => score(ql, i.label, i.hint, i.keywords));
    const projects = overview.projects.filter((p) => inFilter(p.profileIds));
    add(t('palette.groups.projects'), projects.map((p) => ({ id: 'pr' + p.id, label: p.name, hint: shortPath(p.path), icon: <Folder size={16} />, to: `/p/${p.id}`, keywords: p.path })), ql ? 6 : 5, (i) => score(ql, i.label, i.keywords));
    if (ql) {
      add(t('palette.groups.newChat'), projects.map((p) => ({ id: 'nc' + p.id, label: t('palette.newChatIn', { name: p.name }), match: p.name, icon: <Plus size={16} />, to: `/new?projectId=${p.id}` })), 2, (i) => score(ql, i.match));
    }
    const chats = overview.chats.filter((s) => inFilter([s.profileId]));
    add(t('palette.groups.chats'), chats.map((s) => ({ id: 'c' + s.id, label: s.title, hint: timeAgo(s.lastActivity), icon: <MessageSquare size={16} />, to: `/s/${s.profileId}/${s.id}`, keywords: s.lastPreview })), ql ? 8 : 5, (i) => score(ql, i.label, i.keywords));
    add(t('palette.groups.goTo'), PAGES.map((p) => ({ ...p, label: t(`palette.pages.${p.label}`) })), ql ? 5 : 4, (i) => score(ql, i.label, i.keywords));
    return out;
  }, [overview, q, profileFilter, t, i18n.language]);

  useEffect(() => { setSel(0); }, [q]);
  useEffect(() => { listRef.current?.querySelector(`[data-idx="${sel}"]`)?.scrollIntoView({ block: 'nearest' }); }, [sel]);

  if (!open) return null;
  const go = (i: Item | undefined) => { if (!i) return; onClose(); navigate(i.to); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(items[sel]); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };

  let lastGroup = '';
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-[2px] px-3 pt-[max(12px,env(safe-area-inset-top))] min-[700px]:pt-[12vh]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={t('search')} className="w-full max-w-[640px] bg-panel border border-line2 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,.55)] overflow-hidden flex flex-col max-h-[min(640px,80dvh)]" onKeyDown={onKey}>
        <div className="flex items-center gap-3 px-4 border-b border-line">
          <Search size={18} className="text-muted shrink-0" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('palette.placeholder')} aria-label={t('search')}
            className="flex-1 min-w-0 bg-transparent border-0 outline-none focus-visible:outline-none text-fg text-[16px] min-h-14" />
          <kbd className="max-[699px]:hidden text-[11px] text-dim border border-line2 rounded px-1.5 py-0.5 font-mono">esc</kbd>
        </div>
        <div ref={listRef} className="overflow-y-auto p-2">
          {items.length === 0 && <div className="px-3 py-8 text-center text-[14px] text-muted">{overview ? t('palette.nothingFound', { query: q }) : t('common:status.loading')}</div>}
          {items.map((i, idx) => {
            const header = i.group !== lastGroup ? i.group : null;
            lastGroup = i.group;
            return (
              <div key={i.group + i.id}>
                {header && <div className="px-3 pt-2.5 pb-1 text-[11px] uppercase tracking-[.1em] text-dim">{header}</div>}
                <button type="button" data-idx={idx} onMouseMove={() => setSel(idx)} onClick={() => go(i)}
                  className={cx('w-full flex items-center gap-3 px-3 min-h-11 rounded-lg text-left border-0 text-[14px]', idx === sel ? 'bg-raised text-fg' : 'bg-transparent text-soft')}>
                  <span className="shrink-0 text-muted inline-flex">{i.icon}</span>
                  <span className="flex-1 min-w-0 truncate">{i.label}</span>
                  {i.hint && <span className="max-w-[40%] truncate text-[12px] text-dim">{i.hint}</span>}
                  {idx === sel && <CornerDownLeft size={14} className="text-dim shrink-0 max-[699px]:hidden" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="max-[699px]:hidden flex items-center gap-4 px-4 py-2 border-t border-line text-[11px] text-dim">
          <span><Trans t={t} i18nKey="palette.move" components={{ kbd: <kbd className="font-mono" /> }} /></span><span><Trans t={t} i18nKey="palette.open" components={{ kbd: <kbd className="font-mono" /> }} /></span><span className="ml-auto">{t('palette.anywhere')}</span>
        </div>
      </div>
    </div>
  );
}
