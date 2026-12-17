import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { CircleCheck, File, FilePlus, Folder, Save, Trash2, TriangleAlert } from 'lucide-react';
import type { PluginActionResult, PluginFileContent, PluginFilesResponse, PluginValidation } from '@shared/api';
import { errMsg } from '../../lib/api';
import { languageFor, type LoadedLanguage } from '../../lib/lang';
import { isLightTheme } from '../../lib/prefs';
import { useIsMobile } from '../../lib/useMedia';
import { FloatBox } from '../FloatBox';
import { Button, cx, ErrorNote, Spinner, useDialog } from '../ui';
import { areaCls, Field, inputCls, pluginsApi, type PluginTarget } from './shared';

const PARTS = ['skills', 'agents', 'hooks', 'mcp'] as const;

/** Create a plugin (claude plugin init), then edit its files. Also opens existing plugins made on this computer. */
export default function PluginEditor({ target, plugin: initial, onClose, onChanged }:
  { target: PluginTarget; plugin?: string; onClose: () => void; onChanged: (m: string, r?: Partial<PluginActionResult>) => void }) {
  const { t } = useTranslation(['plugins', 'common']);
  const [plugin, setPlugin] = useState<string | undefined>(initial);
  return plugin
    ? <FileEditor target={target} plugin={plugin} onClose={onClose} onChanged={onChanged} />
    : <CreateStep target={target} onClose={onClose} onCreated={(name, r) => { setPlugin(name); onChanged(t('editor.created', { name }), r); }} />;
}

function slug(s: string) { return s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, '').slice(0, 64); }

function CreateStep({ target, onClose, onCreated }: { target: PluginTarget; onClose: () => void; onCreated: (name: string, r: Partial<PluginActionResult>) => void }) {
  const { t } = useTranslation(['plugins', 'common']);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parts, setParts] = useState<string[]>(['skills']);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const create = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await pluginsApi.post<PluginFilesResponse & PluginActionResult>(target, '/api/plugins/create', { name, description, with: parts });
      onCreated(name, r);
    } catch (e) { setErr(errMsg(e)); setBusy(false); }
  };
  return (
    <FloatBox place="center" width={560} tall title={t('editor.createTitle')} onClose={onClose}
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>{t('common:actions.cancel')}</Button><Button variant="primary" loading={busy} disabled={!name} onClick={() => void create()}>{t('editor.createAndEdit')}</Button></div>}>
      <form className="px-4 pb-4 overflow-y-auto flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (name) void create(); }}>
        <p className="m-0 text-[13px] text-muted leading-relaxed">{t('editor.intro')}</p>
        <Field label={t('editor.name')} hint={t('editor.savedIn', { path: `${target.profileDir ? `${target.profileDir}/skills` : '~/.claude/skills'}/${name || 'name'}` })}>
          <input value={name} onChange={(e) => setName(slug(e.target.value))} placeholder="my-plugin" className={`${inputCls} font-mono text-[13px]`} autoFocus />
        </Field>
        <Field label={t('editor.description')}>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder={t('editor.descriptionPlaceholder')} className={areaCls} />
        </Field>
        <div className="flex flex-col gap-2 text-[13.5px] text-soft">{t('editor.startWith')}
          <div className="grid grid-cols-1 min-[520px]:grid-cols-2 gap-2">
            {PARTS.map((k) => (
              <label key={k} className={cx('flex items-start gap-2.5 rounded-xl border px-3 py-2.5 cursor-pointer', parts.includes(k) ? 'border-accent-line bg-accent-bg' : 'border-line bg-surface')}>
                <input type="checkbox" checked={parts.includes(k)} onChange={(e) => setParts((x) => (e.target.checked ? [...x, k] : x.filter((y) => y !== k)))} className="mt-1 accent-[var(--color-accent)]" />
                <span><span className="block text-fg">{t(`editor.parts.${k}`)}</span><span className="block text-[12px] text-muted">{t(`editor.parts.${k}Hint`)}</span></span>
              </label>
            ))}
          </div>
        </div>
        {err && <ErrorNote>{err}</ErrorNote>}
      </form>
    </FloatBox>
  );
}

function ValidationBar({ v, checking }: { v?: PluginValidation; checking: boolean }) {
  const { t } = useTranslation(['plugins', 'common']);
  if (checking) return <div className="flex items-center gap-2 text-[12.5px] text-muted"><Spinner size={13} />{t('editor.checking')}</div>;
  if (!v) return null;
  if (v.ok) {
    const p = v.provides;
    const what = p ? [
      p.skills.length && t('components.skills', { count: p.skills.length }),
      p.mcpServers.length && t('components.connectors', { count: p.mcpServers.length }),
      p.agents.length && t('components.agents', { count: p.agents.length }),
      p.commands.length && t('components.commands', { count: p.commands.length }),
    ].filter(Boolean).join(' · ') : '';
    return <div className="flex items-center gap-2 text-[12.5px] text-ok min-w-0"><CircleCheck size={14} className="shrink-0" /><span className="truncate">{what ? t('editor.validWith', { what }) : t('editor.valid')}{v.warnings.length ? ` · ${t('components.warnings', { count: v.warnings.length })}` : ''}</span></div>;
  }
  return (
    <div className="flex items-start gap-2 text-[12.5px] text-danger min-w-0"><TriangleAlert size={14} className="shrink-0 mt-0.5" />
      <div className="min-w-0">{v.errors.slice(0, 3).map((e) => <div key={e} className="break-words">{e}</div>)}</div></div>
  );
}

function FileEditor({ target, plugin, onClose, onChanged }: { target: PluginTarget; plugin: string; onClose: () => void; onChanged: (m: string, r?: Partial<PluginActionResult>) => void }) {
  const { t } = useTranslation(['plugins', 'common']);
  const mobile = useIsMobile();
  const dialog = useDialog();
  const [files, setFiles] = useState<PluginFilesResponse | null>(null);
  const [open, setOpen] = useState<{ path: string; file: PluginFileContent; content: string } | null>(null);
  const [lang, setLang] = useState<LoadedLanguage | null>(null);
  const [validation, setValidation] = useState<PluginValidation | undefined>();
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showTree, setShowTree] = useState(true);

  const loadTree = useCallback(async () => {
    try { setFiles(await pluginsApi.get<PluginFilesResponse>(target, '/api/plugins/files', { plugin })); } catch (e) { setErr(errMsg(e)); }
  }, [target, plugin]);

  const openFile = useCallback(async (p: string) => {
    setErr(null);
    try {
      const file = await pluginsApi.get<PluginFileContent>(target, '/api/plugins/file', { plugin, path: p });
      setOpen({ path: p, file, content: file.content });
      setLang(await languageFor(p));
      if (mobile) setShowTree(false);
    } catch (e) { setErr(errMsg(e)); }
  }, [target, plugin, mobile]);

  useEffect(() => {
    void loadTree().then(() => undefined);
    pluginsApi.get<PluginValidation>(target, '/api/plugins/validate', { plugin }).then(setValidation).catch(() => undefined).finally(() => setChecking(false));
  }, [loadTree, target, plugin]);

  // open the main file first
  useEffect(() => {
    if (!files || open) return;
    const first = files.entries.find((e) => e.path === 'SKILL.md') ?? files.entries.find((e) => e.path === '.claude-plugin/plugin.json') ?? files.entries.find((e) => e.type === 'file');
    if (first) void openFile(first.path);
  }, [files, open, openFile]);

  const dirty = !!open && open.content !== open.file.content;
  const save = useCallback(async () => {
    if (!open || !dirty) return;
    setSaving(true); setErr(null); setChecking(true);
    try {
      const r = await pluginsApi.put<{ validation: PluginValidation } & PluginActionResult>(target, '/api/plugins/file', { plugin, path: open.path, content: open.content });
      setOpen((o) => (o ? { ...o, file: { ...o.file, content: o.content } } : o));
      setValidation(r.validation);
      onChanged(t('editor.saved', { path: open.path }), r);
    } catch (e) { setErr(errMsg(e)); } finally { setSaving(false); setChecking(false); }
  }, [open, dirty, target, plugin, onChanged, t]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  const close = async () => {
    if (dirty && !(await dialog.confirm(t('editor.closeTitle'), t('editor.closeBody', { path: open?.path }), { confirmLabel: t('common:actions.close'), danger: true }))) return;
    onClose();
  };

  const addFile = async () => {
    const p = await dialog.prompt(t('editor.addFile'), open?.path.includes('/') ? open.path.replace(/[^/]+$/, '') : 'skills/', { confirmLabel: t('common:actions.add'), placeholder: 'skills/my-skill/SKILL.md', body: t('editor.addFileBody') });
    if (!p?.trim()) return;
    const path = p.trim().replace(/^\/+/, '');
    const name = path.split('/').pop() ?? '';
    const starter = name === 'SKILL.md' ? `---\nname: ${path.split('/').slice(-2, -1)[0] ?? 'my-skill'}\ndescription: ${t('editor.skillStarterDescription')}\n---\n\n# ${t('editor.skillStarterHeading')}\n` : '';
    try {
      const r = await pluginsApi.put<{ validation: PluginValidation } & PluginActionResult>(target, '/api/plugins/file', { plugin, path, content: starter, create: true });
      setValidation(r.validation);
      await loadTree();
      await openFile(path);
    } catch (e) { setErr(errMsg(e)); }
  };

  const removeFile = async (p: string) => {
    if (!(await dialog.confirm(t('editor.deleteTitle', { path: p }), t('editor.deleteBody'), { confirmLabel: t('common:actions.delete'), danger: true }))) return;
    try {
      const r = await pluginsApi.post<{ validation: PluginValidation } & PluginActionResult>(target, '/api/plugins/file/delete', { plugin, path: p });
      setValidation(r.validation);
      if (open && (open.path === p || open.path.startsWith(p + '/'))) setOpen(null);
      await loadTree();
    } catch (e) { setErr(errMsg(e)); }
  };

  const depth = (p: string) => p.split('/').length - 1;
  const tree = (
    <div className="flex flex-col min-h-0 h-full">
      <div className="flex items-center gap-1 px-2 py-1.5 border-b border-line">
        <span className="flex-1 text-[11px] uppercase tracking-[.08em] text-dim px-1">{t('editor.files')}</span>
        <button type="button" onClick={() => void addFile()} title={t('editor.addFile')} aria-label={t('editor.addFile')} className="w-8 h-8 rounded-md bg-transparent border-0 text-muted hover:text-fg inline-flex items-center justify-center"><FilePlus size={15} /></button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto py-1">
        {!files && <div className="p-3"><Spinner size={14} /></div>}
        {files?.entries.map((e) => (
          <div key={e.path} className={cx('group flex items-center gap-1.5 pr-1 min-h-8 text-[13px]', open?.path === e.path ? 'bg-raised text-fg' : 'text-soft hover:bg-hover')} style={{ paddingLeft: 10 + depth(e.path) * 14 }}>
            {e.type === 'dir'
              ? <span className="flex-1 min-w-0 flex items-center gap-1.5 text-muted"><Folder size={13} className="shrink-0" /><span className="truncate">{e.path.split('/').pop()}</span></span>
              : <button type="button" onClick={() => void openFile(e.path)} className="flex-1 min-w-0 flex items-center gap-1.5 bg-transparent border-0 text-inherit text-left min-h-8 px-0"><File size={13} className="shrink-0 text-dim" /><span className="truncate font-mono text-[12.5px]">{e.path.split('/').pop()}</span></button>}
            <button type="button" onClick={() => void removeFile(e.path)} aria-label={t('editor.deletePath', { path: e.path })} title={t('common:actions.delete')} className="opacity-0 group-hover:opacity-100 focus:opacity-100 max-[899px]:opacity-60 w-7 h-7 rounded bg-transparent border-0 text-dim hover:text-danger inline-flex items-center justify-center shrink-0"><Trash2 size={13} /></button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <FloatBox place="center" width={1080} tall onClose={() => void close()} bodyClass="min-h-[min(560px,62dvh)]"
      title={<span className="flex items-center gap-2 min-w-0"><span className="truncate">{plugin}</span><span className="font-mono text-[11.5px] text-dim font-normal truncate max-[899px]:hidden">{files?.displayPath}</span></span>}
      footer={<div className="flex items-center gap-3">
        <div className="flex-1 min-w-0"><ValidationBar v={validation} checking={checking} /></div>
        <Button variant="ghost" size="sm" onClick={() => void addFile()}><FilePlus size={14} />{t('editor.addFile')}</Button>
        <Button variant="primary" size="sm" loading={saving} disabled={!dirty} onClick={() => void save()}><Save size={14} />{t('common:actions.save')}<span className="opacity-60 max-[899px]:hidden">⌘S</span></Button>
      </div>}>
      {err && <div className="px-4 pb-2"><ErrorNote>{err}</ErrorNote></div>}
      <div className="flex-1 min-h-0 flex border-t border-line">
        {(!mobile || showTree) && <div className={cx('min-h-0 border-r border-line bg-sunken', mobile ? 'w-full' : 'w-[240px] shrink-0')}>{tree}</div>}
        {(!mobile || !showTree) && (
          <div className="flex-1 min-w-0 min-h-0 flex flex-col">
            <div className="flex items-center gap-2 px-3 min-h-9 border-b border-line font-mono text-[12px] text-dim">
              {mobile && <button type="button" onClick={() => setShowTree(true)} className="bg-transparent border-0 text-accent text-[12.5px] px-0 min-h-8 font-sans">{t('editor.files')}</button>}
              <span className="truncate text-soft">{open?.path ?? t('editor.noFile')}</span>{dirty && <span className="text-accent" aria-label={t('editor.unsaved')}>●</span>}
            </div>
            <div className="flex-1 min-h-0 overflow-auto bg-deep">
              {!open ? <div className="p-8 text-center text-muted text-[13.5px]">{t('editor.pickFile')}</div>
                : open.file.binary ? <div className="p-8 text-center text-muted text-[13.5px]">{t('editor.binary')}</div>
                  : <CodeMirror value={open.content} height="100%" theme={isLightTheme() ? 'light' : oneDark} extensions={lang ? [lang] : []}
                    onChange={(v) => setOpen((o) => (o ? { ...o, content: v } : o))} basicSetup={{ foldGutter: true, highlightActiveLine: true }} style={{ height: '100%' }} />}
            </div>
          </div>
        )}
      </div>
      {dialog.element}
    </FloatBox>
  );
}
