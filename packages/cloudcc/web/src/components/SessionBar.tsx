import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Archive, ArrowLeft, Brain, Ellipsis, FileCode, GitBranch, MessageSquare, Pencil, Pin, Square, Terminal } from 'lucide-react';
import { cx } from './ui';

export type SessionTab = 'chat' | 'shell' | 'files' | 'git';

export function SessionBar(p: {
  title: string;
  backTo: string;
  project?: string;
  branch?: string;
  status: { label: string; color: string; pulse?: boolean };
  tab: SessionTab;
  onTab: (t: SessionTab) => void;
  projectTabs: boolean;
  gitChanges?: number;
  contextPct?: number;
  canStop: boolean;
  onStop: () => void;
  menu?: { onRename?: () => void; onArchive?: () => void; archived?: boolean; onPin?: () => void; pinned?: boolean };
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [menuOpen]);

  const tabs: { k: SessionTab; label: string; icon: React.ReactNode; disabled?: boolean; badge?: number }[] = [
    { k: 'chat', label: 'Chat', icon: <MessageSquare size={16} /> },
    { k: 'shell', label: 'Shell', icon: <Terminal size={16} /> },
    { k: 'files', label: 'Files', icon: <FileCode size={16} />, disabled: !p.projectTabs },
    { k: 'git', label: 'Git', icon: <GitBranch size={16} />, disabled: !p.projectTabs, badge: p.gitChanges },
  ];

  return (
    <header className="bg-bg border-b border-line px-3 min-[900px]:px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-2.5 shrink-0">
      <Link to={p.backTo} aria-label="Back" className="w-10 h-10 rounded-[10px] border border-line text-soft inline-flex items-center justify-center shrink-0"><ArrowLeft size={18} /></Link>
      <div className="flex-[1_1_180px] min-w-0">
        <div className="text-[15px] font-semibold truncate">{p.title}</div>
        <div className="text-[12px] text-muted flex gap-1.5 items-center whitespace-nowrap overflow-hidden">
          {p.project && <><span className="truncate">{p.project}</span><span>·</span></>}
          {p.branch && <><span className="inline-flex items-center gap-1"><GitBranch size={12} />{p.branch}</span><span>·</span></>}
          <span className="inline-flex items-center gap-1.5" style={{ color: p.status.color }}><span className={cx('w-[7px] h-[7px] rounded-full', p.status.pulse && 'animate-pulse')} style={{ background: p.status.color }} />{p.status.label}</span>
        </div>
      </div>

      <nav aria-label="Session views" className="max-[899px]:basis-full max-[899px]:order-last flex gap-0.5 bg-surface border border-line rounded-xl p-[3px]">
        {tabs.map((t) => (
          <button key={t.k} type="button" aria-label={t.label} aria-current={p.tab === t.k ? 'page' : undefined} disabled={t.disabled}
            title={t.disabled ? 'Files and Git are available for sessions inside a project' : t.label}
            onClick={() => p.onTab(t.k)}
            className={cx('flex-1 inline-flex items-center justify-center gap-[7px] px-3 min-h-9 rounded-[9px] text-[13px] font-medium border-0', p.tab === t.k ? 'bg-line2 text-fg' : 'bg-transparent text-muted hover:text-fg')}>
            {t.icon}<span className="max-[899px]:hidden">{t.label}</span>
            {!!t.badge && <span className="text-[11px] text-bg bg-accent rounded-full min-w-[18px] h-[18px] inline-flex items-center justify-center px-1">{t.badge}</span>}
          </button>
        ))}
      </nav>

      <div className="flex gap-1.5 items-center" ref={ref}>
        {p.contextPct !== undefined && (
          <span title="Context used" className="max-[899px]:hidden inline-flex items-center gap-1.5 font-mono text-[12px] text-muted border border-line rounded-[10px] px-2.5 h-10"><Brain size={14} className="text-accent" />{p.contextPct}%</span>
        )}
        <button type="button" aria-label="Stop session" title="Stop" disabled={!p.canStop} onClick={p.onStop} className="w-10 h-10 rounded-[10px] border border-line bg-transparent text-fg inline-flex items-center justify-center"><Square size={15} /></button>
        {p.menu && (
          <div className="relative">
            <button type="button" aria-label="More: rename, pin, archive" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)} className="w-10 h-10 rounded-[10px] border border-line bg-transparent text-soft inline-flex items-center justify-center"><Ellipsis size={18} /></button>
            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 z-30 w-48 bg-surface border border-line2 rounded-xl p-1 shadow-2xl">
                {p.menu.onRename && <MenuItem icon={<Pencil size={14} />} onClick={() => { setMenuOpen(false); p.menu!.onRename!(); }}>Rename</MenuItem>}
                {p.menu.onPin && <MenuItem icon={<Pin size={14} />} onClick={() => { setMenuOpen(false); p.menu!.onPin!(); }}>{p.menu.pinned ? 'Unpin' : 'Pin'}</MenuItem>}
                {p.menu.onArchive && <MenuItem icon={<Archive size={14} />} onClick={() => { setMenuOpen(false); p.menu!.onArchive!(); }}>{p.menu.archived ? 'Restore from archive' : 'Archive'}</MenuItem>}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

function MenuItem({ icon, onClick, children }: { icon: React.ReactNode; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className="w-full flex items-center gap-2.5 px-3 min-h-9 rounded-lg text-[14px] text-soft hover:bg-hover hover:text-fg bg-transparent border-0 text-left">{icon}{children}</button>;
}
