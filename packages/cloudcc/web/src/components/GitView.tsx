import { useCallback, useEffect, useState } from 'react';
import { BlockSkeleton } from './Skeletons';
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, FileCode, GitBranch, GitCommitHorizontal, GitPullRequest, Minus, Plus, RefreshCw, Sparkles, Undo2,
} from 'lucide-react';
import type { GitFile, GitStatusResponse } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { timeAgo } from '../lib/format';
import { Trans, useTranslation } from 'react-i18next';
import { Button, cx, EmptyState, ErrorNote, IconButton, Spinner, Toast, useDialog } from './ui';

interface Commit { hash: string; subject: string; author: string; date: string }

function statusLetter(f: GitFile): { l: string; c: string } {
  if (f.untracked) return { l: 'U', c: 'text-ok' };
  const s = f.staged ? f.index : f.worktree;
  if (s === 'A') return { l: 'A', c: 'text-ok' };
  if (s === 'D') return { l: 'D', c: 'text-danger' };
  if (s === 'R') return { l: 'R', c: 'text-info' };
  return { l: s && s !== '.' && s !== ' ' ? s : 'M', c: 'text-accent' };
}

export function DiffView({ diff }: { diff: string }) {
  const { t } = useTranslation(['git', 'common']);
  if (!diff.trim()) return <div className="p-6 text-muted text-[14px]">{t('diff.empty')}</div>;
  return (
    <div className="font-mono text-[12.5px] leading-[1.75] py-2 whitespace-pre overflow-auto">
      {diff.split('\n').map((line, i) => {
        if (/^(diff --git|index |--- |\+\+\+ )/.test(line)) return <div key={i} className="px-4 text-dim">{line}</div>;
        if (line.startsWith('@@')) return <div key={i} className="px-4 text-info bg-info-bg">{line}</div>;
        if (line.startsWith('+')) return <div key={i} className="px-4 bg-ok-bg text-add">{line}</div>;
        if (line.startsWith('-')) return <div key={i} className="px-4 bg-danger-bg text-del">{line}</div>;
        return <div key={i} className="px-4 text-muted">{line || ' '}</div>;
      })}
    </div>
  );
}

export function GitView({ root, onChange }: { root: string; onChange?: () => void }) {
  const { t } = useTranslation(['git', 'common']);
  const [status, setStatus] = useState<GitStatusResponse | null>(null);
  const [branches, setBranches] = useState<{ current: string; branches: string[] } | null>(null);
  const [log, setLog] = useState<Commit[]>([]);
  const [selected, setSelected] = useState<{ path: string; staged: boolean } | null>(null);
  const [diff, setDiff] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [branchOpen, setBranchOpen] = useState(false);
  const dialog = useDialog();

  const refresh = useCallback(async () => {
    try {
      const s = await api.get<GitStatusResponse>('/api/git/status' + qs({ root }));
      setStatus(s);
      if (s.isRepo) {
        const [b, l] = await Promise.all([
          api.get<{ current: string; branches: string[] }>('/api/git/branches' + qs({ root })),
          api.get<{ commits: Commit[] }>('/api/git/log' + qs({ root })),
        ]);
        setBranches(b); setLog(l.commits);
      }
      onChange?.();
    } catch (e) { setError(errMsg(e)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  useEffect(() => { setStatus(null); setSelected(null); void refresh(); }, [refresh]);

  useEffect(() => {
    if (!selected) { setDiff(null); return; }
    setDiff(null);
    api.get<{ diff: string }>('/api/git/diff' + qs({ root, path: selected.path, staged: selected.staged ? 1 : 0 }))
      .then((r) => setDiff(r.diff)).catch((e) => setError(errMsg(e)));
  }, [selected, root, status]);

  const act = async (name: string, fn: () => Promise<unknown>, okMsg?: string) => {
    setBusy(name); setError(null);
    try { await fn(); if (okMsg) setToast(okMsg); await refresh(); } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };

  if (!status) return <BlockSkeleton rows={6} />;
  if (!status.isRepo) return <div className="p-6 w-full"><EmptyState icon={<GitBranch size={26} />} title={t('notRepo.title')}><Trans t={t} i18nKey="notRepo.body" components={{ mono: <span className="font-mono text-fg" /> }} /></EmptyState></div>;

  const staged = status.files.filter((f) => f.staged);
  const changes = status.files.filter((f) => !f.staged);
  const gh = status.remoteUrl && /github\.com[:/](.+?)(\.git)?$/.exec(status.remoteUrl);
  const prUrl = gh && status.branch ? `https://github.com/${gh[1]}/compare/${encodeURIComponent(status.branch)}?expand=1` : null;

  const FileRow = ({ f }: { f: GitFile }) => {
    const s = statusLetter(f);
    const isSel = selected?.path === f.path && selected.staged === f.staged;
    return (
      <div className={cx('group flex items-center gap-2 px-2 min-h-[34px] rounded-md font-mono text-[13px] cursor-pointer', isSel ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')}
        onClick={() => setSelected({ path: f.path, staged: f.staged })}>
        <FileCode size={14} className="text-info shrink-0" />
        <span className="flex-1 truncate" title={f.path}>{f.path}</span>
        <span className="inline-flex gap-0.5 opacity-100 min-[900px]:opacity-0 group-hover:opacity-100">
          {f.staged
            ? <RowBtn label={t('file.unstage')} onClick={() => act('unstage', () => api.post('/api/git/unstage', { root, paths: [f.path] }))}><Minus size={13} /></RowBtn>
            : <>
              <RowBtn label={t('file.discard')} onClick={async () => {
                if (await dialog.confirm(t('file.discardTitle', { path: f.path }), f.untracked ? t('file.discardUntracked') : t('file.discardTracked'), { confirmLabel: t('common:actions.discard'), danger: true }))
                  void act('discard', () => api.post('/api/git/discard', { root, paths: [f.path] }));
              }}><Undo2 size={13} /></RowBtn>
              <RowBtn label={t('file.stage')} onClick={() => act('stage', () => api.post('/api/git/stage', { root, paths: [f.path] }))}><Plus size={13} /></RowBtn>
            </>}
        </span>
        <span className={cx('w-3 text-center', s.c)}>{s.l}</span>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-wrap w-full min-h-0">
      {dialog.element}
      <Toast message={toast} onDone={() => setToast(null)} />
      <aside className={cx('w-full min-[900px]:w-[350px] min-[900px]:border-r border-line p-4 flex flex-col gap-3.5 box-border min-[900px]:h-full min-[900px]:overflow-y-auto', selected && 'max-[899px]:hidden')}>
        <div className="flex gap-2 items-center relative">
          <button type="button" onClick={() => setBranchOpen((v) => !v)} aria-expanded={branchOpen}
            className="flex-1 min-w-0 flex items-center gap-2 bg-surface border border-line text-fg rounded-lg px-3 min-h-10 font-mono text-[13px]">
            <GitBranch size={15} /><span className="flex-1 text-left truncate">{status.branch ?? t('branch.detached')}</span><ChevronDown size={14} />
          </button>
          <Button size="sm" className="min-h-10" aria-label={t('sync.pullAria', { count: status.behind })} loading={busy === 'pull'} onClick={() => act('pull', () => api.post('/api/git/pull', { root }), t('sync.pulled'))}><ArrowDown size={14} />{status.behind}</Button>
          <Button size="sm" className="min-h-10" aria-label={t('sync.pushAria', { count: status.ahead })} loading={busy === 'push'} onClick={() => act('push', () => api.post('/api/git/push', { root }), t('sync.pushed'))}><ArrowUp size={14} />{status.ahead}</Button>
          <IconButton label={t('common:actions.refresh')} onClick={() => void refresh()}><RefreshCw size={15} /></IconButton>
          {branchOpen && branches && (
            <div className="absolute z-30 top-full left-0 right-0 mt-1 bg-surface border border-line2 rounded-xl p-1 shadow-2xl max-h-[300px] overflow-y-auto">
              {branches.branches.map((b) => (
                <button key={b} type="button" onClick={() => { setBranchOpen(false); if (b !== branches.current) void act('checkout', () => api.post('/api/git/checkout', { root, branch: b }), t('branch.switched', { branch: b })); }}
                  className={cx('w-full flex items-center gap-2 text-left px-3 min-h-9 rounded-lg font-mono text-[13px] bg-transparent border-0', b === branches.current ? 'text-fg' : 'text-soft hover:bg-hover')}>
                  {b === branches.current ? <Check size={13} className="text-ok" /> : <span className="w-[13px]" />}{b}
                </button>
              ))}
              <button type="button" onClick={async () => {
                setBranchOpen(false);
                const name = await dialog.prompt(t('branch.new'), '', { confirmLabel: t('branch.createAndSwitch'), placeholder: 'feat/my-change' });
                if (name) void act('checkout', () => api.post('/api/git/checkout', { root, branch: name, create: true }), t('branch.created', { branch: name }));
              }} className="w-full flex items-center gap-2 text-left px-3 min-h-9 rounded-lg text-[13px] text-accent bg-transparent border-0 border-t border-line mt-1"><Plus size={13} />{t('branch.newMenu')}</button>
            </div>
          )}
        </div>
        {status.remoteUrl && <div className="flex items-center gap-2 text-[12px] text-muted truncate"><span className="w-[7px] h-[7px] rounded-full bg-ok shrink-0" />{status.upstream ?? 'origin'} · {status.remoteUrl.replace(/^https?:\/\/|^git@/, '').replace(/\.git$/, '')}</div>}

        <label className="flex flex-col gap-1.5">
          <span className="text-[12px] text-muted">{t('commit.messageLabel')}</span>
          <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('commit.messagePlaceholder')}
            className="bg-surface border border-line2 rounded-[10px] px-3 py-2.5 text-fg text-[14px] resize-none outline-none focus:border-accent" />
        </label>
        <div className="flex gap-2">
          <Button variant="primary" className="flex-1" disabled={!message.trim() || (!staged.length && !changes.length)} loading={busy === 'commit'}
            onClick={() => act('commit', async () => {
              if (!staged.length) await api.post('/api/git/stage', { root, paths: changes.map((f) => f.path) });
              await api.post('/api/git/commit', { root, message: message.trim() });
              setMessage('');
            }, t('commit.committed'))}>
            <GitCommitHorizontal size={16} />{staged.length ? t('commit.commit') : t('commit.commitAll')}
          </Button>
          <Button variant="outlineAccent" loading={busy === 'suggest'} disabled={!staged.length && !changes.length}
            onClick={() => act('suggest', async () => {
              if (!staged.length) await api.post('/api/git/stage', { root, paths: changes.map((f) => f.path) });
              const r = await api.post<{ message: string }>('/api/git/suggest-message', { root });
              setMessage(r.message);
            })}><Sparkles size={14} />{t('commit.writeIt')}</Button>
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}

        <div className="flex flex-col gap-0.5">
          <div className="flex justify-between items-center px-1 py-1.5 text-[11px] tracking-[.08em] uppercase text-dim"><span>{t('lists.staged', { count: staged.length })}</span>
            {staged.length > 0 && <button type="button" className="bg-transparent border-0 text-dim hover:text-fg normal-case tracking-normal text-[12px]" onClick={() => act('unstage', () => api.post('/api/git/unstage', { root, paths: staged.map((f) => f.path) }))}>{t('lists.unstageAll')}</button>}</div>
          {staged.map((f) => <FileRow key={'s' + f.path} f={f} />)}
          <div className="flex justify-between items-center px-1 pt-3 pb-1.5 text-[11px] tracking-[.08em] uppercase text-dim"><span>{t('lists.changes', { count: changes.length })}</span>
            {changes.length > 0 && <button type="button" className="bg-transparent border-0 text-dim hover:text-fg normal-case tracking-normal text-[12px]" onClick={() => act('stage', () => api.post('/api/git/stage', { root, paths: changes.map((f) => f.path) }))}>{t('lists.stageAll')}</button>}</div>
          {changes.map((f) => <FileRow key={'c' + f.path} f={f} />)}
          {!status.files.length && <div className="px-2 py-2 text-[13px] text-dim">{t('lists.clean')}</div>}
        </div>

        {log.length > 0 && (
          <div className="mt-auto flex flex-col gap-1">
            <div className="text-[11px] tracking-[.08em] uppercase text-dim px-1 pb-1">{t('lists.history')}</div>
            {log.slice(0, 8).map((c) => (
              <div key={c.hash} className="text-[13px] px-1 py-1.5 flex gap-2.5"><span className="font-mono text-dim">{c.hash.slice(0, 7)}</span>
                <span className="flex-1 text-soft truncate" title={c.subject}>{c.subject}</span><span className="text-dim whitespace-nowrap">{timeAgo(Date.parse(c.date))}</span></div>
            ))}
          </div>
        )}
      </aside>

      <section className={cx('flex-1 min-w-0 flex flex-col min-h-[420px]', !selected && 'max-[899px]:hidden')}>
        {selected ? (
          <>
            <div className="flex items-center gap-3 px-3 py-2 border-b border-line flex-wrap">
              <IconButton label={t('common:actions.back')} className="min-[900px]:hidden border-0" onClick={() => setSelected(null)}><ArrowLeft size={18} /></IconButton>
              <span className="font-mono text-[13px] truncate min-w-0 flex-1">{selected.path}</span>
              <span className="text-[12px] text-muted">{selected.staged ? t('detail.staged') : t('detail.workingTree')}</span>
            </div>
            <div className="flex-1 bg-deep overflow-auto">{diff === null ? <div className="p-6"><Spinner /></div> : <DiffView diff={diff} />}</div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted text-[14px] p-8 text-center">{t('detail.selectFile')}</div>
        )}
        {prUrl && (
          <div className="px-4 py-3 border-t border-line flex gap-2.5 items-center flex-wrap text-[13px] text-muted">
            <span>{t('detail.afterPushing')}</span>
            <a href={prUrl} target="_blank" rel="noreferrer" className="no-underline inline-flex items-center gap-2 bg-surface border border-line text-fg rounded-lg px-3.5 min-h-[38px] text-[13px]"><GitPullRequest size={15} />{t('detail.openPullRequest')}</a>
          </div>
        )}
      </section>
    </div>
  );
}

function RowBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={(e) => { e.stopPropagation(); onClick(); }} className="w-7 h-7 rounded text-dim hover:text-fg hover:bg-raised inline-flex items-center justify-center bg-transparent border-0">{children}</button>;
}
