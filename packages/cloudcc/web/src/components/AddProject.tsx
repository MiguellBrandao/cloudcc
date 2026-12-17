// "Add project": open a folder on this computer, clone a repository, or start a new project.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import {
  ArrowLeft, ArrowUp, ChevronRight, Download, Folder, FolderGit2, FolderOpen, FolderPlus, GitBranch, HardDrive, History, House,
  Lock, Plus, RefreshCw, Search, Settings,
} from 'lucide-react';
import type { AddProjectResult, BrowseResponse, CloneJob, GithubReposResponse, Place, PlacesResponse } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { serverError } from '../i18n/server';
import { useApp } from '../lib/appContext';
import { shortPath, timeAgo } from '../lib/format';
import { FloatBox } from './FloatBox';
import { Badge, Button, Card, cx, ErrorNote, Notice, Spinner, TextInput } from './ui';

type View = 'choose' | 'folder' | 'clone' | 'new';

/** The "Add project" button and its dialog. */
export function AddProjectButton({ variant = 'header', onOpen }: { variant?: 'header' | 'row' | 'card'; onOpen?: () => void }) {
  const { t } = useTranslation('addProject');
  const [open, setOpen] = useState(false);
  const show = () => { onOpen?.(); setOpen(true); };
  return (
    <>
      {variant === 'header' ? (
        <button type="button" onClick={show}
          className="shrink-0 inline-flex items-center justify-center gap-2 bg-surface text-fg border border-line hover:bg-raised rounded-[10px] px-4 min-h-11 text-[14px] font-semibold max-[699px]:flex-1">
          <FolderPlus size={16} />{t('button')}
        </button>
      ) : variant === 'card' ? (
        <button type="button" onClick={show}
          className="text-left flex items-center gap-4 bg-transparent border border-dashed border-line3 hover:border-accent hover:bg-surface rounded-[14px] p-4 min-[900px]:p-5 text-fg transition-colors min-w-0">
          <span className="w-11 h-11 min-[900px]:w-12 min-[900px]:h-12 rounded-xl bg-accent-bg border border-accent-line inline-flex items-center justify-center text-accent shrink-0"><FolderPlus size={20} /></span>
          <span className="flex-1 min-w-0"><span className="block font-semibold text-[15.5px]">{t('picker.add')}</span><span className="block text-[13px] text-muted">{t('picker.addDesc')}</span></span>
          <ChevronRight size={18} className="text-dim shrink-0" />
        </button>
      ) : (
        <button type="button" onClick={show}
          className="text-left flex items-center gap-3.5 bg-transparent border border-dashed border-line3 hover:border-accent rounded-2xl px-4 py-3 text-fg">
          <span className="w-10 h-10 rounded-xl bg-chip inline-flex items-center justify-center text-accent shrink-0"><FolderPlus size={18} /></span>
          <span className="flex-1 min-w-0"><span className="block font-semibold">{t('picker.add')}</span><span className="block text-[13px] text-muted truncate">{t('picker.addDesc')}</span></span>
        </button>
      )}
      {open && <AddProjectDialog onClose={() => setOpen(false)} />}
    </>
  );
}

export function AddProjectDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('addProject');
  const { refreshOverview } = useApp();
  const navigate = useNavigate();
  const [view, setView] = useState<View>('choose');
  const [places, setPlaces] = useState<PlacesResponse | null>(null);
  // a folder picker over the clone / new forms
  const [picking, setPicking] = useState<null | { start: string; onPick: (p: string) => void }>(null);
  // a running clone keeps the dialog from closing by accident
  const busy = useRef(false);

  useEffect(() => { api.get<PlacesResponse>('/api/add-project/places').then(setPlaces).catch(() => undefined); }, []);

  const opened = useCallback(async (projectId: string) => {
    await refreshOverview().catch(() => undefined);
    onClose();
    navigate(`/p/${projectId}`);
  }, [navigate, onClose, refreshOverview]);

  const close = () => { if (!busy.current) onClose(); };
  const titles: Record<View, string> = { choose: t('title'), folder: t('browse.title'), clone: t('clone.title'), new: t('create.title') };
  const back = picking ? () => setPicking(null) : view !== 'choose' ? () => { if (!busy.current) setView('choose'); } : undefined;
  const title = (
    <span className="flex items-center gap-1.5 min-w-0">
      {back && <button type="button" onClick={back} aria-label={t('back')} className="-ml-2 w-8 h-8 rounded-md bg-transparent border-0 text-muted hover:text-fg hover:bg-hover inline-flex items-center justify-center shrink-0"><ArrowLeft size={16} /></button>}
      <span className="truncate">{picking ? t('browse.pickTitle') : titles[view]}</span>
    </span>
  );

  return (
    <FloatBox place="center" width={view === 'choose' ? 520 : 720} tall title={title} onClose={close} bodyClass="min-h-0">
      {/* The clone and new forms stay mounted (hidden) under the picker, so what was typed and the picked folder survive. */}
      {picking && <FolderBrowser places={places} start={picking.start} mode="pick" onPick={(p) => { picking.onPick(p); setPicking(null); }} />}
      <div className={cx('flex flex-col min-h-0 flex-1', picking && 'hidden')}>
      {view === 'choose' ? (
        <div className="flex flex-col gap-2.5 px-4 pb-4 pt-1 overflow-y-auto">
          {([
            ['folder', <FolderOpen size={20} />, t('choose.folder'), t('choose.folderDesc')],
            ['clone', <Download size={20} />, t('choose.clone'), t('choose.cloneDesc')],
            ['new', <Plus size={20} />, t('choose.new'), t('choose.newDesc')],
          ] as const).map(([k, icon, label, desc]) => (
            <button key={k} type="button" onClick={() => setView(k)}
              className="text-left flex items-center gap-3.5 bg-surface border border-line hover:border-line3 rounded-2xl px-4 py-3.5 text-fg">
              <span className="w-11 h-11 rounded-xl bg-chip inline-flex items-center justify-center text-accent shrink-0">{icon}</span>
              <span className="flex-1 min-w-0"><span className="block font-semibold text-[15px]">{label}</span><span className="block text-[13px] text-muted">{desc}</span></span>
              <ChevronRight size={16} className="text-dim shrink-0" />
            </button>
          ))}
        </div>
      ) : view === 'folder' ? (
        <FolderBrowser places={places} mode="add" onAdded={opened} />
      ) : view === 'clone' ? (
        <CloneForm places={places} onPickParent={(start, onPick) => setPicking({ start, onPick })} onDone={opened} busyRef={busy} />
      ) : (
        <NewForm places={places} onPickParent={(start, onPick) => setPicking({ start, onPick })} onDone={opened} />
      )}
      </div>
    </FloatBox>
  );
}

// ---------------- folder browser ----------------

function placeIcon(p: Place) {
  if (p.kind === 'home') return <House size={14} />;
  if (p.kind === 'volume' || p.kind === 'drive') return <HardDrive size={14} />;
  if (p.kind === 'recent') return <History size={14} />;
  return <Folder size={14} />;
}

function FolderBrowser({ places, start, mode, onPick, onAdded }:
  { places: PlacesResponse | null; start?: string; mode: 'add' | 'pick'; onPick?: (p: string) => void; onAdded?: (id: string) => void }) {
  const { t } = useTranslation('addProject');
  const [dir, setDir] = useState<BrowseResponse | null>(null);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [adding, setAdding] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const crumbsRef = useRef<HTMLElement>(null);
  // keep the current folder in view at the end of long breadcrumbs
  useEffect(() => { const n = crumbsRef.current; if (n) n.scrollLeft = n.scrollWidth; }, [dir?.path]);

  const [startNote, setStartNote] = useState<string | null>(null);
  const go = useCallback(async (p?: string, showHidden = hidden): Promise<boolean> => {
    setLoading(true);
    setError(null);
    setStartNote(null);
    try {
      // when picking a parent, a folder that does not exist yet opens at its nearest existing folder
      const d = await api.get<BrowseResponse>('/api/add-project/browse' + qs({ path: p, hidden: showHidden ? 1 : undefined, create: mode === 'pick' ? 1 : undefined }));
      setDir(d);
      setTyped(d.target ?? d.path);
      listRef.current?.scrollTo({ top: 0 });
      return true;
    } catch (e) {
      setError(errMsg(e));
      return false;
    } finally {
      setLoading(false);
    }
  }, [hidden, mode]);

  // The first view is never an empty error: a start folder that cannot be opened falls back to the home folder.
  useEffect(() => {
    void go(start).then(async (ok) => {
      if (ok || !start) return;
      const msg = t('browse.startFallback', { path: shortPath(start) });
      if (await go(undefined)) setStartNote(msg);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const add = async () => {
    if (!dir) return;
    if (dir.projectId) { onAdded?.(dir.projectId); return; }
    setAdding(true);
    setError(null);
    try {
      const r = await api.post<AddProjectResult>('/api/add-project/folder', { path: dir.path });
      onAdded?.(r.projectId);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setAdding(false);
    }
  };

  const allPlaces = [...(places?.places ?? [])];
  const recent = places?.recent ?? [];
  const chip = (p: Place) => (
    <button key={p.kind + p.path} type="button" onClick={() => void go(p.path)} title={p.path}
      className={cx('shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 min-h-8 text-[13px] max-w-[220px]',
        dir?.path === p.path ? 'bg-fg text-bg border-transparent' : 'bg-surface border-line text-soft hover:text-fg')}>
      {placeIcon(p)}<span className="truncate">{p.kind === 'home' ? '~' : p.name}</span>
    </button>
  );

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="px-4 pb-2 flex flex-col gap-2.5 shrink-0">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void go(typed); }}>
          <label className="flex-1 min-w-0 flex items-center gap-2 bg-surface border border-line2 rounded-[10px] px-3 min-h-10 focus-within:border-accent">
            <span className="sr-only">{t('browse.pathLabel')}</span>
            <Folder size={15} className="text-muted shrink-0" />
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t('browse.pathPlaceholder')} spellCheck={false} autoCapitalize="off" autoCorrect="off"
              className="flex-1 min-w-0 bg-transparent border-0 outline-none text-fg font-mono text-[13px]" />
          </label>
          <Button type="submit" variant="secondary">{t('browse.go')}</Button>
        </form>
        <div className="flex gap-1.5 overflow-x-auto -mx-4 px-4 pb-0.5" aria-label={t('browse.places')}>
          {allPlaces.map(chip)}
          {recent.length > 0 && <span className="shrink-0 w-px bg-line mx-1" />}
          {recent.map(chip)}
        </div>
        {dir && (
          <div className="flex items-center gap-1 min-w-0">
            <button type="button" disabled={!dir.parent} onClick={() => dir.parent && void go(dir.parent)} aria-label={t('browse.up')} title={t('browse.up')}
              className="w-8 h-8 rounded-md border border-line bg-transparent text-soft hover:text-fg disabled:opacity-40 inline-flex items-center justify-center shrink-0"><ArrowUp size={15} /></button>
            <nav ref={crumbsRef} className="flex items-center gap-0.5 overflow-x-auto min-w-0 text-[13px] whitespace-nowrap">
              {dir.crumbs.map((c, i) => (
                <span key={c.path} className="inline-flex items-center">
                  {i > 0 && <ChevronRight size={13} className="text-dim" />}
                  <button type="button" onClick={() => void go(c.path)}
                    className={cx('bg-transparent border-0 px-1.5 min-h-8 rounded-md hover:bg-hover', i === dir.crumbs.length - 1 && !dir.missing ? 'text-fg font-medium' : 'text-muted')}>{c.name}</button>
                </span>
              ))}
              {dir.missing?.map((m, i) => (
                <span key={i} className="inline-flex items-center" title={t('browse.willBeCreated')}>
                  <ChevronRight size={13} className="text-dim" />
                  <span className="inline-flex items-center gap-1 px-1.5 min-h-7 rounded-md border border-dashed border-accent text-accent font-medium"><FolderPlus size={12} />{m}</span>
                </span>
              ))}
            </nav>
            <label className="ml-auto shrink-0 inline-flex items-center gap-1.5 text-[12px] text-muted pl-2 cursor-pointer">
              <input type="checkbox" checked={hidden} onChange={(e) => { setHidden(e.target.checked); void go(dir.path, e.target.checked); }} className="accent-[var(--color-accent)]" />
              <span className="max-[499px]:hidden">{t('browse.showHidden')}</span><span className="min-[500px]:hidden">.*</span>
            </label>
          </div>
        )}
      </div>
      <div ref={listRef} className="h-[min(340px,38dvh)] shrink-0 overflow-y-auto border-y border-line bg-sunken">
        {!dir && loading && <div className="p-6 flex justify-center"><Spinner /></div>}
        {dir?.missing && mode === 'pick' && (
          <div className="flex items-start gap-2.5 px-4 py-3 border-b border-line bg-accent-bg text-[13px] text-soft">
            <FolderPlus size={15} className="text-accent shrink-0 mt-0.5" />
            <span className="min-w-0"><Trans t={t} i18nKey="browse.missingNote" values={{ name: dir.missing.join(places?.sep ?? '/'), parent: shortPath(dir.path) }} components={{ b: <b className="font-semibold text-fg" /> }} /></span>
          </div>
        )}
        {dir && dir.entries.length === 0 && <div className="p-6 text-center text-[14px] text-muted">{t('browse.empty')}</div>}
        {dir?.entries.map((e) => (
          <button key={e.path} type="button" onClick={() => void go(e.path)}
            className="w-full text-left flex items-center gap-3 px-4 min-h-11 border-0 border-b border-line last:border-b-0 bg-transparent hover:bg-hover text-fg">
            {e.hasGit ? <FolderGit2 size={17} className="text-accent shrink-0" /> : <Folder size={17} className="text-muted shrink-0" />}
            <span className="flex-1 min-w-0 truncate text-[14px]">{e.name}</span>
            {e.projectId && <Badge tone="ok">{t('browse.project')}</Badge>}
            {e.hasGit && <Badge className="max-[499px]:hidden">{t('browse.git')}</Badge>}
            <ChevronRight size={15} className="text-dim shrink-0" />
          </button>
        ))}
        {dir?.truncated && <div className="p-3 text-center text-[12px] text-dim">{t('browse.truncated')}</div>}
      </div>
      <div className="px-4 pt-3 pb-4 flex flex-col gap-2.5 shrink-0">
        {startNote && <Notice>{startNote}</Notice>}
        {error && <ErrorNote>{error}</ErrorNote>}
        {dir && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-[1_1_240px] min-w-0">
              <div className="font-mono text-[13px] text-fg truncate [direction:rtl] text-left" title={dir.target ?? dir.path}><bdi>{shortPath(dir.target ?? dir.path)}</bdi></div>
              <div className="text-[12px] text-muted flex items-center gap-1.5 mt-0.5">
                {dir.missing && mode === 'pick' ? <span className="text-accent inline-flex items-center gap-1.5"><FolderPlus size={13} />{t('browse.willBeCreated')}</span>
                  : dir.refused && mode === 'add' ? t('browse.refused')
                  : dir.projectId ? <span className="text-ok">{t('browse.alreadyProject')}</span>
                    : dir.hasGit ? <><FolderGit2 size={13} className="text-accent" />{t('browse.isRepo')}</> : t('browse.notRepo')}
              </div>
            </div>
            {mode === 'pick' ? (
              <Button variant="primary" onClick={() => onPick?.(dir.target ?? dir.path)} className="max-[499px]:w-full">{t('browse.use')}</Button>
            ) : (
              <Button variant="primary" loading={adding} disabled={!!dir.refused && !dir.projectId} onClick={() => void add()} className="max-[499px]:w-full">
                {dir.projectId ? t('browse.open') : t('browse.add')}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- destination (parent + name) ----------------

function Destination({ parent, setParent, name, setName, nameLabel, namePlaceholder, onPickParent, sep, preview, places }:
  { parent: string; setParent: (v: string) => void; name: string; setName: (v: string) => void; nameLabel: string; namePlaceholder?: string;
    onPickParent: () => void; sep: string; preview: (path: string) => string; places: PlacesResponse | null }) {
  const { t } = useTranslation('addProject');
  // where the suggested parent comes from, while it is still the suggestion
  const hint = places && parent === places.defaultParent
    ? t(`clone.parentFrom.${places.defaultParentFrom}`) + (places.defaultParentExists ? '' : ` ${t('clone.parentCreated')}`)
    : undefined;
  const full = parent && name ? `${parent.replace(/[/\\]+$/, '')}${sep}${name}` : '';
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 min-[600px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <TextInput label={t('clone.parent')} hint={hint} value={parent} onChange={(e) => setParent(e.target.value)} spellCheck={false} autoCapitalize="off" inputClassName="font-mono text-[13px]"
          right={<button type="button" onClick={onPickParent} className="shrink-0 mr-1.5 px-2.5 min-h-8 rounded-md bg-chip border-0 text-[13px] text-soft hover:text-fg">{t('clone.choose')}</button>} />
        <TextInput label={nameLabel} value={name} placeholder={namePlaceholder} onChange={(e) => setName(e.target.value)} spellCheck={false} autoCapitalize="off" inputClassName="font-mono text-[13px]" />
      </div>
      {full && <div className="text-[12.5px] text-muted break-all">{preview(shortPath(full))}</div>}
    </div>
  );
}

// ---------------- clone ----------------

const phaseKey = (p?: string) =>
  !p ? 'starting' : /Counting|Enumerating/.test(p) ? 'counting' : /Compressing/.test(p) ? 'compressing' : /Receiving/.test(p) ? 'receiving'
    : /Resolving/.test(p) ? 'resolving' : /Updating|Checking out/.test(p) ? 'checkout' : undefined;

const nameFromUrl = (url: string) => (url.trim().replace(/[/\\]+$/, '').split(/[/:\\]/).pop() ?? '').replace(/\.git$/i, '');

function CloneForm({ places, onPickParent, onDone, busyRef }:
  { places: PlacesResponse | null; onPickParent: (start: string, onPick: (p: string) => void) => void; onDone: (id: string) => void; busyRef: React.MutableRefObject<boolean> }) {
  const { t } = useTranslation('addProject');
  const [source, setSource] = useState<'github' | 'url'>('github');
  const [gh, setGh] = useState<GithubReposResponse | null>(null);
  const [ghError, setGhError] = useState<string | null>(null);
  const [ghLoading, setGhLoading] = useState(true);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [url, setUrl] = useState('');
  const [parent, setParent] = useState('');
  const [name, setName] = useState('');
  const [nameEdited, setNameEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [job, setJob] = useState<CloneJob | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [showLog, setShowLog] = useState(false);

  useEffect(() => { if (places && !parent) setParent(places.defaultParent); }, [places]); // eslint-disable-line react-hooks/exhaustive-deps
  const loadGh = useCallback((fresh = false) => {
    setGhLoading(true);
    setGhError(null);
    api.get<GithubReposResponse>('/api/add-project/github' + qs({ fresh: fresh ? 1 : undefined }))
      .then((r) => { setGh(r); if (!r.user) setSource((s) => (s === 'github' && !fresh ? 'url' : s)); })
      .catch((e) => setGhError(errMsg(e))).finally(() => setGhLoading(false));
  }, []);
  useEffect(() => { loadGh(); }, [loadGh]);

  const setUrlAndName = (u: string) => { setUrl(u); if (!nameEdited) setName(nameFromUrl(u)); };
  const repos = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return (gh?.repos ?? []).filter((r) => !ql || r.fullName.toLowerCase().includes(ql) || r.description?.toLowerCase().includes(ql));
  }, [gh, q]);

  // poll the running clone
  useEffect(() => {
    if (!job || job.state !== 'running') { busyRef.current = false; return; }
    busyRef.current = true;
    const id = job.id;
    const timer = setInterval(() => {
      api.get<CloneJob>(`/api/add-project/clone/${id}`).then((j) => {
        setJob(j);
        if (j.state === 'done' && j.projectId) { busyRef.current = false; setTimeout(() => onDone(j.projectId!), 500); }
        if (j.state === 'cancelled') { setNote(t('clone.cancelled')); setJob(null); }
      }).catch((e) => { setError(errMsg(e)); setJob(null); });
    }, 400);
    return () => clearInterval(timer);
  }, [job?.id, job?.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    setStarting(true);
    setError(null);
    setNote(null);
    try {
      setJob(await api.post<CloneJob>('/api/add-project/clone', { url, parent, name }));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setStarting(false);
    }
  };
  const cancel = async () => { if (job) setJob(await api.post<CloneJob>(`/api/add-project/clone/${job.id}/cancel`).catch(() => job)); };

  if (job) {
    const key = phaseKey(job.phase);
    const failed = job.state === 'failed';
    return (
      <div className="flex flex-col gap-4 px-4 pb-4 pt-1 overflow-y-auto">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-11 h-11 rounded-xl bg-chip inline-flex items-center justify-center text-accent shrink-0">{failed ? <Download size={20} /> : job.state === 'done' ? <FolderGit2 size={20} /> : <Spinner size={20} />}</span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold truncate">{t('clone.cloning', { name: nameFromUrl(job.url) })}</div>
            <div className="font-mono text-[12px] text-muted truncate">{shortPath(job.target)}</div>
          </div>
        </div>
        {!failed && (
          <div className="flex flex-col gap-2">
            <div className="h-2 rounded-full bg-chip overflow-hidden"><div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${job.percent}%` }} /></div>
            <div className="flex items-center gap-3 text-[13px] text-muted">
              <span className="flex-1 min-w-0 truncate">{job.state === 'done' ? t('clone.done') : `${key ? t(`clone.phase.${key}`) : job.phase}${job.phasePercent !== undefined && job.phase ? ` · ${job.phasePercent}%` : ''}`}</span>
              {job.transfer && <span className="font-mono text-[12px] shrink-0">{job.transfer}</span>}
              <span className="font-semibold text-fg shrink-0">{job.percent}%</span>
            </div>
          </div>
        )}
        {failed && <ErrorNote><span className="font-semibold">{t('clone.failed')}</span>{job.error ? <span className="block font-mono text-[12px] whitespace-pre-wrap mt-1">{job.error}</span> : null}</ErrorNote>}
        {failed && job.code && job.code !== 'cloneFailed' && <ErrorNote>{serverError({ error: job.error ?? '', code: job.code })}</ErrorNote>}
        {job.log.length > 0 && (
          <div>
            <button type="button" onClick={() => setShowLog((v) => !v)} className="bg-transparent border-0 p-0 text-[12.5px] text-muted hover:text-fg inline-flex items-center gap-1">
              <ChevronRight size={13} className={cx('transition-transform', showLog && 'rotate-90')} />{t('clone.details')}
            </button>
            {showLog && <pre className="mt-2 max-h-40 overflow-auto bg-deep border border-line rounded-lg p-2.5 text-[11.5px] text-soft whitespace-pre-wrap">{job.log.join('\n')}</pre>}
          </div>
        )}
        <div className="flex justify-end gap-2">
          {job.state === 'running' && <Button variant="danger" onClick={() => void cancel()}>{t('clone.cancel')}</Button>}
          {failed && <Button variant="primary" onClick={() => setJob(null)}>{t('clone.tryAgain')}</Button>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="px-4 pb-2 shrink-0">
        <div className="flex gap-0.5 bg-surface border border-line rounded-[10px] p-[3px] self-start w-fit">
          {(['github', 'url'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={source === s} onClick={() => setSource(s)}
              className={cx('inline-flex items-center gap-1.5 px-3 min-h-9 rounded-[8px] text-[13px] border-0', source === s ? 'bg-line2 text-fg' : 'bg-transparent text-muted hover:text-fg')}>
              {s === 'github' ? <GitBranch size={14} /> : <Download size={14} />}{s === 'github' ? t('clone.fromGithub') : t('clone.fromUrl')}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 flex flex-col gap-4">
        {source === 'github' ? (
          ghLoading && !gh ? <div className="py-8 flex items-center justify-center gap-2 text-[14px] text-muted"><Spinner />{t('clone.loading')}</div>
            : ghError ? <ErrorNote>{ghError}</ErrorNote>
              : !gh?.user ? (
                <Notice icon={<GitBranch size={16} />}>
                  <Trans t={t} i18nKey={gh?.cliInstalled ? 'clone.notSignedIn' : 'clone.noCli'} components={{ mono: <span className="font-mono text-fg" /> }} />
                  <span className="flex flex-wrap gap-2 mt-2.5">
                    <Button size="sm" variant="secondary" onClick={() => setSource('url')}>{t('clone.pasteUrl')}</Button>
                    <Link to="/settings/git" className="no-underline inline-flex items-center gap-1.5 min-h-8 px-3 rounded-[10px] text-[12.5px] border border-line2 text-soft hover:text-fg"><Settings size={13} />{t('clone.openSettings')}</Link>
                    <Button size="sm" variant="ghost" onClick={() => loadGh(true)}><RefreshCw size={13} />{t('clone.refresh')}</Button>
                  </span>
                </Notice>
              ) : (
                <div className="flex flex-col gap-2 min-h-0">
                  <div className="flex items-center gap-2">
                    <label className="flex-1 min-w-0 flex items-center gap-2 bg-surface border border-line2 rounded-[10px] px-3 min-h-10 text-muted focus-within:border-accent">
                      <Search size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('clone.search')} aria-label={t('clone.search')} className="flex-1 min-w-0 bg-transparent border-0 outline-none text-fg text-[14px]" />
                    </label>
                    <button type="button" onClick={() => loadGh(true)} aria-label={t('clone.refresh')} title={t('clone.refresh')}
                      className="w-10 h-10 rounded-[10px] border border-line bg-transparent text-soft hover:text-fg inline-flex items-center justify-center shrink-0">{ghLoading ? <Spinner size={15} /> : <RefreshCw size={15} />}</button>
                  </div>
                  <div className="text-[12px] text-dim">{t('clone.signedInAs', { user: gh.user })}</div>
                  <div className="border border-line rounded-xl overflow-y-auto max-h-[min(300px,34dvh)] bg-sunken" data-repo-list>
                    {repos.length === 0 && <div className="p-5 text-center text-[14px] text-muted">{t('clone.noRepos')}</div>}
                    {repos.map((r) => (
                      <button key={r.fullName} type="button" aria-pressed={picked === r.fullName}
                        onClick={() => { setPicked(r.fullName); setUrl(r.cloneUrl); if (!nameEdited) setName(r.name); }}
                        className={cx('w-full text-left flex items-start gap-3 px-3.5 py-2.5 border-0 border-b border-line last:border-b-0 text-fg', picked === r.fullName ? 'bg-raised' : 'bg-transparent hover:bg-hover')}>
                        <span className={cx('mt-1 w-3.5 h-3.5 rounded-full border shrink-0', picked === r.fullName ? 'border-accent bg-accent' : 'border-line3')} />
                        <span className="flex-1 min-w-0">
                          <span className="flex items-center gap-2 min-w-0 flex-wrap">
                            <span className="font-medium text-[14px] truncate">{r.fullName}</span>
                            {r.private ? <Badge tone="accent"><Lock size={11} />{t('clone.private')}</Badge> : <Badge>{t('clone.public')}</Badge>}
                            {r.fork && <Badge>{t('clone.fork')}</Badge>}
                            {r.archived && <Badge>{t('clone.archived')}</Badge>}
                          </span>
                          {r.description && <span className="block text-[12.5px] text-muted truncate">{r.description}</span>}
                        </span>
                        <span className="text-[12px] text-dim whitespace-nowrap shrink-0 max-[499px]:hidden">{timeAgo(Date.parse(r.updatedAt))}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )
        ) : (
          <TextInput label={t('clone.urlLabel')} hint={t('clone.urlHint')} value={url} placeholder={t('clone.urlPlaceholder')} autoFocus spellCheck={false} autoCapitalize="off"
            onChange={(e) => setUrlAndName(e.target.value)} inputClassName="font-mono text-[13px]" />
        )}
        <Destination parent={parent} setParent={setParent} name={name} setName={(v) => { setName(v); setNameEdited(true); }} nameLabel={t('clone.name')}
          sep={places?.sep ?? '/'} preview={(p) => t('clone.willCreate', { path: p })} onPickParent={() => onPickParent(parent || places?.home || '', setParent)} places={places} />
        {note && <Notice>{note}</Notice>}
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="flex justify-end">
          <Button variant="primary" loading={starting} disabled={!url.trim() || !parent.trim()} onClick={() => void start()} className="max-[499px]:w-full"><Download size={15} />{t('clone.start')}</Button>
        </div>
      </div>
    </div>
  );
}

// ---------------- new project ----------------

function NewForm({ places, onPickParent, onDone }:
  { places: PlacesResponse | null; onPickParent: (start: string, onPick: (p: string) => void) => void; onDone: (id: string) => void }) {
  const { t } = useTranslation('addProject');
  const [parent, setParent] = useState('');
  const [name, setName] = useState('');
  const [gitInit, setGitInit] = useState(true);
  const [readme, setReadme] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (places && !parent) setParent(places.defaultParent); }, [places]); // eslint-disable-line react-hooks/exhaustive-deps
  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<AddProjectResult>('/api/add-project/create', { name, parent, gitInit, readme });
      onDone(r.projectId);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const Check = ({ v, set, title, desc }: { v: boolean; set: (v: boolean) => void; title: string; desc: string }) => (
    <label className="flex items-start gap-3 bg-surface border border-line rounded-xl px-3.5 py-3 cursor-pointer">
      <input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} className="w-[18px] h-[18px] mt-0.5 accent-[var(--color-accent)] shrink-0" />
      <span className="min-w-0"><span className="block font-medium text-[14px] text-fg">{title}</span><span className="block text-[12.5px] text-muted">{desc}</span></span>
    </label>
  );
  return (
    <form className="flex flex-col gap-4 px-4 pb-4 pt-1 overflow-y-auto" onSubmit={(e) => { e.preventDefault(); void create(); }}>
      <Destination parent={parent} setParent={setParent} name={name} setName={setName} nameLabel={t('create.name')} namePlaceholder={t('create.namePlaceholder')}
        sep={places?.sep ?? '/'} preview={(p) => t('create.willCreate', { path: p })} onPickParent={() => onPickParent(parent || places?.home || '', setParent)} places={places} />
      <div className="grid gap-2.5 min-[600px]:grid-cols-2">
        <Check v={gitInit} set={setGitInit} title={t('create.gitInit')} desc={t('create.gitInitDesc')} />
        <Check v={readme} set={setReadme} title={t('create.readme')} desc={t('create.readmeDesc')} />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex justify-end">
        <Button type="submit" variant="primary" loading={busy} disabled={!name.trim() || !parent.trim()} className="max-[499px]:w-full"><Plus size={15} />{t('create.submit')}</Button>
      </div>
    </form>
  );
}

// ---------------- Settings › Git accounts: the Projects folder ----------------

export function ProjectsFolderCard({ toast }: { toast?: (m: string) => void }) {
  const { t } = useTranslation('addProject');
  const [places, setPlaces] = useState<PlacesResponse | null>(null);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    api.get<PlacesResponse>('/api/add-project/places').then((p) => { setPlaces(p); setValue(p.projectsDirDefault ? '' : p.projectsDir); }).catch((e) => setError(errMsg(e)));
  }, []);
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const p = await api.put<PlacesResponse>('/api/add-project/settings', { projectsDir: value });
      setPlaces(p);
      setValue(p.projectsDirDefault ? '' : p.projectsDir);
      setSaved(true);
      toast?.(t('settings.saved'));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex gap-2.5 items-center"><FolderPlus size={20} className="text-soft" /><div className="font-semibold">{t('settings.title')}</div></div>
      <div className="text-[13px] text-muted">{t('settings.desc')}</div>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <TextInput className="flex-[1_1_260px]" value={value} onChange={(e) => { setValue(e.target.value); setSaved(false); }} placeholder={places ? shortPath(places.home) + (places.sep ?? '/') + 'Projects' : '~/Projects'}
          aria-label={t('settings.title')} spellCheck={false} autoCapitalize="off" inputClassName="font-mono text-[13px]" />
        <Button type="submit" variant={saved ? 'ghost' : 'primary'} loading={busy} disabled={!places}>{t('settings.save')}</Button>
      </form>
      {error && <ErrorNote>{error}</ErrorNote>}
    </Card>
  );
}
