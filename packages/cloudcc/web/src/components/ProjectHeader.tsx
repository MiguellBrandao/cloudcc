import { Link } from 'react-router';
import { ArrowLeft, FileCode, GitBranch, MessageSquare, Plus, Puzzle, Terminal } from 'lucide-react';
import type { Project } from '@shared/api';
import { shortPath, tintFor } from '../lib/format';
import { Badge, cx } from './ui';
import { useTranslation } from 'react-i18next';

export function ProjectHeader({ project, tab, profileLabels, changes }:
  { project: Project; tab: 'chats' | 'terminal' | 'files' | 'git'; profileLabels?: string[]; changes?: number }) {
  const { t: tr } = useTranslation('nav');
  const q = `projectId=${project.id}`;
  const tabs = [
    { k: 'chats', label: tr('project.tabs.chats'), icon: <MessageSquare size={15} />, to: `/p/${project.id}`, extra: <span className="text-[12px] text-muted">{project.sessionCount}</span> },
    { k: 'terminal', label: tr('project.tabs.terminal'), icon: <Terminal size={15} />, to: `/p/${project.id}/terminal` },
    { k: 'files', label: tr('project.tabs.files'), icon: <FileCode size={15} />, to: `/p/${project.id}/files` },
    { k: 'git', label: tr('project.tabs.git'), icon: <GitBranch size={15} />, to: `/p/${project.id}/git`, extra: changes ? <span className="text-[12px] text-accent">{changes}</span> : null },
  ];
  return (
    <header className="bg-bg border-b border-line px-4 min-[900px]:px-8 pt-[max(12px,env(safe-area-inset-top))] min-[900px]:pt-5 flex flex-col gap-3 min-[900px]:gap-3.5 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <Link to="/" aria-label={tr('project.back')} className="min-[900px]:hidden -ml-1 w-9 h-10 text-fg inline-flex items-center justify-center shrink-0"><ArrowLeft size={21} /></Link>
        <span className="max-[899px]:hidden w-10 h-10 rounded-[10px] bg-chip inline-flex items-center justify-center font-display font-bold text-[18px] shrink-0" style={{ color: tintFor(project.name) }}>{project.name[0]?.toUpperCase()}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="m-0 font-display text-[20px] min-[900px]:text-[22px] font-bold truncate">{project.name}</h1>
            {profileLabels?.map((l) => <Badge key={l} className="max-[699px]:hidden">{l}</Badge>)}
            {project.branch && <span className="max-[699px]:hidden inline-flex items-center gap-1 text-[12px] text-muted"><GitBranch size={13} />{project.branch}{changes ? ` · ${tr('project.changes', { count: changes })}` : ''}</span>}
          </div>
          <div className="font-mono text-[12px] text-dim mt-0.5 truncate">{shortPath(project.path)}</div>
        </div>
        <Link to={`/new?${q}`} aria-label={tr('newSession')} title={tr('newSession')} className="shrink-0 no-underline inline-flex items-center justify-center gap-2 bg-fg text-bg rounded-[10px] max-[699px]:w-10 min-[700px]:px-4 min-h-10 text-[14px] font-semibold">
          <Plus size={16} /><span className="max-[699px]:hidden">{tr('newSession')}</span>
        </Link>
      </div>
      <nav aria-label={tr('project.sections')} className="flex gap-1 overflow-x-auto">
        {tabs.map((t) => (
          <Link key={t.k} to={t.to} className={cx('shrink-0 no-underline inline-flex items-center gap-2 border-b-2 px-3.5 min-h-[42px] text-[14px]', tab === t.k ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg')}>
            {t.icon}{t.label}{t.extra}
          </Link>
        ))}
        <span className="flex-1" />
        <Link to={`/plugins?projectId=${project.id}`} title={tr('project.pluginsTitle')}
          className="shrink-0 no-underline inline-flex items-center gap-2 border-b-2 border-transparent px-3.5 min-h-[42px] text-[14px] text-muted hover:text-fg">
          <Puzzle size={15} /><span className="max-[699px]:hidden">{tr('project.pluginsForProject')}</span><span className="min-[700px]:hidden">{tr('project.plugins')}</span>
        </Link>
      </nav>
    </header>
  );
}
