import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import {
  ArrowLeft, ChevronDown, ChevronRight, Download, ExternalLink, File, FileCode, FilePlus, FileText, Folder, FolderOpen, FolderPlus,
  Image as ImageIcon, Lock, Pencil, RefreshCw, Save, Search, Trash2, Upload, X,
} from 'lucide-react';
import type { FileEntry, FileReadResponse } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { formatBytes, timeAgo } from '../lib/format';
import { isLightTheme } from '../lib/prefs';
import { languageFor, type LoadedLanguage } from '../lib/lang';
import { useTranslation } from 'react-i18next';
import { Button, cx, ErrorNote, IconButton, Spinner, Toast, useDialog } from './ui';

const CODE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|py|rb|go|rs|java|kt|swift|c|cc|cpp|h|hpp|cs|php|sh|bash|zsh|json|yml|yaml|toml|css|scss|html|vue|svelte|sql|xml)$/i;

function fileIcon(e: FileEntry) {
  if (/\.(png|jpe?g|gif|webp|svg|ico|avif)$/i.test(e.name)) return <ImageIcon size={15} className="text-[#D2A8FF]" />;
  if (/^\.env/.test(e.name)) return <Lock size={15} className="text-dim" />;
  if (/\.(md|mdx|txt)$/i.test(e.name)) return <FileText size={15} className="text-dim" />;
  if (CODE_EXT.test(e.name)) return <FileCode size={15} className="text-info" />;
  return <File size={15} className="text-dim" />;
}

const parentOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');

export function FilesView({ root }: { root: string }) {
  const { t } = useTranslation(['files', 'common']);
  const [params] = useSearchParams();
  const [tree, setTree] = useState<Record<string, FileEntry[]>>({});
  const [expanded, setExpanded] = useState<Set<string>>(new Set(['']));
  const [loadingDir, setLoadingDir] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState<{ path: string; file: FileReadResponse; content: string; dirty: boolean } | null>(null);
  const [lang, setLang] = useState<LoadedLanguage | null>(null);
  const [opening, setOpening] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);
  const dialog = useDialog();

  const loadDir = useCallback(async (path: string) => {
    setLoadingDir(path);
    try {
      const r = await api.get<{ entries: FileEntry[] }>('/api/files/list' + qs({ root, path }));
      setTree((t) => ({ ...t, [path]: r.entries }));
    } catch (e) { setError(errMsg(e)); } finally { setLoadingDir(null); }
  }, [root]);

  useEffect(() => { setTree({}); setExpanded(new Set([''])); setOpen(null); void loadDir(''); }, [root, loadDir]);

  const openFile = useCallback(async (path: string) => {
    if (open?.dirty && !(await dialog.confirm(t('discard.title'), t('discard.body', { path: open.path }), { confirmLabel: t('common:actions.discard'), danger: true }))) return;
    setOpening(true); setError(null);
    try {
      const file = await api.get<FileReadResponse>('/api/files/read' + qs({ root, path }));
      setOpen({ path, file, content: file.content, dirty: false });
      setLang(await languageFor(path));
    } catch (e) { setError(errMsg(e)); } finally { setOpening(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, open?.dirty, open?.path]);

  useEffect(() => {
    const p = params.get('open');
    if (p) void openFile(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  const save = useCallback(async () => {
    if (!open || open.file.binary) return;
    setSaving(true);
    try {
      await api.put('/api/files/write', { root, path: open.path, content: open.content });
      setOpen((o) => (o ? { ...o, dirty: false } : o));
      setToast(t('saved'));
    } catch (e) { setError(errMsg(e)); } finally { setSaving(false); }
  }, [open, root]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  const toggle = (path: string) => {
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(path)) n.delete(path); else { n.add(path); if (!tree[path]) void loadDir(path); }
      return n;
    });
  };

  const currentDir = open ? parentOf(open.path) : '';

  const upload = async (files: FileList | File[], dir = currentDir) => {
    const arr = Array.from(files);
    if (!arr.length) return;
    const form = new FormData();
    for (const f of arr) form.append('files', f, f.name);
    try {
      const r = await api.upload<{ ok: true; saved: string[] }>('/api/files/upload' + qs({ root, path: dir }), form);
      setToast(t('uploaded', { count: r.saved.length }));
      await loadDir(dir);
      setExpanded((s) => new Set(s).add(dir));
    } catch (e) { setError(errMsg(e)); }
  };

  const create = async (kind: 'file' | 'dir') => {
    const name = await dialog.prompt(kind === 'file' ? t('create.file') : t('create.folder'), currentDir ? currentDir + '/' : '', { confirmLabel: t('common:actions.create'), placeholder: kind === 'file' ? 'src/new-file.ts' : 'src/components' });
    if (!name) return;
    try {
      if (kind === 'dir') await api.post('/api/files/mkdir', { root, path: name });
      else await api.put('/api/files/write', { root, path: name, content: '' });
      await loadDir(parentOf(name));
      setExpanded((s) => new Set(s).add(parentOf(name)));
      if (kind === 'file') await openFile(name);
    } catch (e) { setError(errMsg(e)); }
  };

  const rename = async (path: string) => {
    const to = await dialog.prompt(t('common:actions.rename'), path, { confirmLabel: t('common:actions.rename') });
    if (!to || to === path) return;
    try {
      await api.post('/api/files/rename', { root, from: path, to });
      await loadDir(parentOf(path));
      if (parentOf(to) !== parentOf(path)) await loadDir(parentOf(to));
      if (open?.path === path) setOpen((o) => (o ? { ...o, path: to } : o));
    } catch (e) { setError(errMsg(e)); }
  };

  const remove = async (path: string) => {
    if (!(await dialog.confirm(t('delete.title', { path }), t('delete.body'), { confirmLabel: t('common:actions.delete'), danger: true }))) return;
    try {
      await api.post('/api/files/delete', { root, path });
      await loadDir(parentOf(path));
      if (open?.path === path) setOpen(null);
    } catch (e) { setError(errMsg(e)); }
  };

  const rawUrl = (path: string, download = false) => '/api/files/raw' + qs({ root, path, download: download ? 1 : undefined });
  const isImage = open && /^image\//.test(open.file.mediaType);

  // With no file open, the file list uses the whole width (with size and date columns).
  const wide = !open;

  const renderDir = (path: string, depth: number): React.ReactNode => {
    const entries = (tree[path] ?? []).filter((e) => !filter || e.type === 'dir' || e.name.toLowerCase().includes(filter.toLowerCase()));
    return entries.map((e) => (
      <div key={e.path}>
        <div className={cx('group flex items-center gap-1.5 rounded-md pr-1 font-mono cursor-pointer', wide ? 'min-h-[38px] text-[13.5px]' : 'min-h-[34px] min-[900px]:min-h-[30px] text-[13px]', open?.path === e.path ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')}
          style={{ paddingLeft: 6 + depth * 16 }}
          onClick={() => (e.type === 'dir' ? toggle(e.path) : void openFile(e.path))}
          onDragOver={(ev) => { if (e.type === 'dir') ev.preventDefault(); }}
          onDrop={(ev) => { if (e.type === 'dir') { ev.preventDefault(); ev.stopPropagation(); setDrag(false); void upload(ev.dataTransfer.files, e.path); } }}>
          {e.type === 'dir' ? (expanded.has(e.path) ? <ChevronDown size={13} className="shrink-0 text-dim" /> : <ChevronRight size={13} className="shrink-0 text-dim" />) : <span className="w-[13px] shrink-0" />}
          {e.type === 'dir' ? (expanded.has(e.path) ? <FolderOpen size={15} className="text-accent shrink-0" /> : <Folder size={15} className="text-dim shrink-0" />) : fileIcon(e)}
          <span className="flex-1 truncate">{e.name}</span>
          <span className="hidden group-hover:inline-flex touch-show gap-0.5">
            <button type="button" aria-label={t('renameItem', { name: e.name })} onClick={(ev) => { ev.stopPropagation(); void rename(e.path); }} className="w-6 h-6 rounded text-dim hover:text-fg inline-flex items-center justify-center bg-transparent border-0"><Pencil size={12} /></button>
            <button type="button" aria-label={t('deleteItem', { name: e.name })} onClick={(ev) => { ev.stopPropagation(); void remove(e.path); }} className="w-6 h-6 rounded text-dim hover:text-danger inline-flex items-center justify-center bg-transparent border-0"><Trash2 size={12} /></button>
          </span>
          {loadingDir === e.path && <Spinner size={12} />}
          {e.git && <span className={cx('text-[11px] w-3 text-center', e.git === 'A' || e.git === '?' ? 'text-ok' : e.git === 'D' ? 'text-danger' : 'text-accent')}>{e.git === '?' ? 'U' : e.git}</span>}
          {wide && <span className="max-[699px]:hidden w-[90px] text-right text-[12px] text-dim font-sans">{e.type === 'file' ? formatBytes(e.size) : ''}</span>}
          {wide && <span className="max-[699px]:hidden w-[110px] text-right text-[12px] text-dim font-sans pr-2">{timeAgo(e.mtime)}</span>}
        </div>
        {e.type === 'dir' && expanded.has(e.path) && renderDir(e.path, depth + 1)}
      </div>
    ));
  };

  return (
    <div className="flex-1 flex flex-wrap min-h-0 w-full">
      {dialog.element}
      <Toast message={toast} onDone={() => setToast(null)} />
      <input ref={uploadRef} type="file" multiple hidden onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ''; }} />

      <aside className={cx('w-full p-3 flex flex-col gap-2.5 box-border min-[900px]:h-full min-[900px]:overflow-y-auto', wide ? 'min-[900px]:px-8 min-[900px]:py-5' : 'min-[900px]:w-[300px] min-[900px]:border-r border-line', open && 'max-[899px]:hidden')}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void upload(e.dataTransfer.files, ''); }}>
        <div className="flex gap-1.5">
          <label className={cx('flex-1 flex items-center gap-2 bg-surface border border-line rounded-lg px-2.5 min-h-10 text-dim focus-within:border-accent', wide && 'min-[900px]:max-w-[420px] min-[900px]:mr-auto')}>
            <Search size={14} /><span className="sr-only">{t('filter.label')}</span>
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t('filter.placeholder')} className="w-full bg-transparent border-0 outline-none text-fg text-[13px]" />
          </label>
          <IconButton label={t('create.file')} onClick={() => void create('file')}><FilePlus size={16} /></IconButton>
          <IconButton label={t('create.folder')} onClick={() => void create('dir')}><FolderPlus size={16} /></IconButton>
          <IconButton label={t('uploadFiles')} onClick={() => uploadRef.current?.click()}><Upload size={16} /></IconButton>
          {opening && <span className="inline-flex items-center px-1"><Spinner size={14} /></span>}
        </div>
        {wide && (
          <div className="max-[699px]:hidden flex items-center gap-1.5 pr-1 pl-[26px] pt-1 text-[11px] uppercase tracking-[.08em] text-dim border-b border-line pb-2">
            <span className="flex-1">{t('columns.name')}</span><span className="w-[90px] text-right">{t('columns.size')}</span><span className="w-[110px] text-right pr-2">{t('columns.modified')}</span>
          </div>
        )}
        <div className="flex flex-col">
          {!tree[''] && loadingDir === '' && <div className="p-3"><Spinner /></div>}
          {renderDir('', 0)}
          {tree['']?.length === 0 && <div className="text-[13px] text-dim p-2">{t('emptyFolder')}</div>}
        </div>
        <div className={cx('mt-auto border border-dashed rounded-[10px] p-3.5 flex flex-col items-center gap-1.5 text-center text-[12px] max-[899px]:hidden', drag ? 'border-accent text-accent' : 'border-line3 text-muted')}>
          <Upload size={18} />{wide ? t('dropToUploadWide') : t('dropToUpload')}
        </div>
      </aside>

      {error && !open && <ErrorNote className="m-3 w-full">{error}</ErrorNote>}
      <section className={cx('flex-1 min-w-0 flex flex-col min-h-[420px]', !open && 'hidden')}>
        {error && open && <ErrorNote className="m-3">{error}</ErrorNote>}
        {open && (
          <>
            <div className="flex items-center gap-2 border-b border-line flex-wrap px-2 py-1.5">
              <IconButton label={t('editor.backToFiles')} className="min-[900px]:hidden border-0" onClick={() => setOpen(null)}><ArrowLeft size={18} /></IconButton>
              <IconButton label={t('editor.closeFile')} className="max-[899px]:hidden" onClick={async () => {
                if (open.dirty && !(await dialog.confirm(t('discard.title'), t('discard.body', { path: open.path }), { confirmLabel: t('common:actions.discard'), danger: true }))) return;
                setOpen(null);
              }}><X size={16} /></IconButton>
              <div className="flex-1 min-w-0 flex items-center gap-1 font-mono text-[12px] text-dim truncate px-1">
                {open.path.split('/').map((seg, i, a) => <span key={i} className={i === a.length - 1 ? 'text-fg' : ''}>{seg}{i < a.length - 1 && <ChevronRight size={11} className="inline mx-0.5" />}</span>)}
                {open.dirty && <span className="text-accent ml-1" aria-label={t('editor.unsaved')}>●</span>}
              </div>
              <IconButton label={t('editor.reload')} onClick={() => void openFile(open.path)}><RefreshCw size={15} /></IconButton>
              <a href={rawUrl(open.path, true)} aria-label={t('editor.download')} title={t('editor.download')} className="inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-line text-soft hover:text-fg"><Download size={16} /></a>
              <a href={rawUrl(open.path)} target="_blank" rel="noreferrer" aria-label={t('editor.openInNewTab')} title={t('editor.openInNewTab')} className="inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-line text-soft hover:text-fg"><ExternalLink size={16} /></a>
              {!open.file.binary && !open.file.tooLarge && (
                <Button variant="primary" size="sm" className="min-h-10" onClick={() => void save()} loading={saving} disabled={!open.dirty}><Save size={14} />{t('common:actions.save')}<span className="opacity-60 max-[899px]:hidden">⌘S</span></Button>
              )}
            </div>
            <div className="flex-1 min-h-0 overflow-auto bg-deep">
              {isImage ? (
                <div className="p-6 flex justify-center"><img src={rawUrl(open.path)} alt={open.path} className="max-w-full max-h-[70vh] rounded-lg bg-[repeating-conic-gradient(#1D2024_0_25%,#15171A_0_50%)] [background-size:16px_16px]" /></div>
              ) : open.file.binary || open.file.tooLarge ? (
                <div className="p-8 text-center text-muted text-[14px]">
                  {open.file.tooLarge ? t('editor.tooLarge', { size: formatBytes(open.file.size) }) : t('editor.binary', { size: formatBytes(open.file.size) })}
                </div>
              ) : (
                <CodeMirror value={open.content} height="100%" theme={isLightTheme() ? 'light' : oneDark} extensions={lang ? [lang] : []}
                  onChange={(v) => setOpen((o) => (o ? { ...o, content: v, dirty: v !== o.file.content } : o))}
                  basicSetup={{ foldGutter: true, highlightActiveLine: true }} style={{ height: '100%' }} />
              )}
            </div>
            <div className="flex gap-4 px-4 py-1.5 border-t border-line font-mono text-[11px] text-dim flex-wrap">
              <span>{open.file.mediaType}</span><span>{formatBytes(open.file.size)}</span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
