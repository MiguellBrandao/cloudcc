import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileArchive, Puzzle, RefreshCw, ShieldAlert, Sparkles, Store, Trash2, Upload } from 'lucide-react';
import type { MarketplaceInfo, PluginActionResult, PluginUploadPreview, SkillContent } from '@shared/api';
import { api, errMsg } from '../../lib/api';
import { formatBytes } from '../../lib/format';
import { FloatBox } from '../FloatBox';
import { Button, ErrorNote, Notice, Spinner, useDialog } from '../ui';
import { ComponentList } from './PluginDetail';
import { areaCls, Field, inputCls, pluginsApi, resultHead, Segmented, type PluginTarget } from './shared';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, '').slice(0, 64);

// ---------------- skill editor ----------------

/** New skill, or edit a personal or project skill: name, when to use it, and the instructions. */
export function SkillEditor({ target, edit, onClose, onDone }:
  { target: PluginTarget; edit?: { source: 'personal' | 'project'; name: string }; onClose: () => void; onDone: (r: PluginActionResult) => void }) {
  const { t } = useTranslation(['plugins', 'common']);
  const [source, setSource] = useState<'personal' | 'project'>(edit?.source ?? (target.projectId ? 'project' : 'personal'));
  const [name, setName] = useState(edit?.name ?? '');
  const [description, setDescription] = useState('');
  const [body, setBody] = useState(() => (edit ? '' : t('skillEditor.template')));
  const [loading, setLoading] = useState(!!edit);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [path, setPath] = useState<string | undefined>();
  const dialog = useDialog();

  useEffect(() => {
    if (!edit) return;
    pluginsApi.get<SkillContent>(target, '/api/plugins/skill', { source: edit.source, name: edit.name })
      .then((s) => { setDescription(s.description); setBody(s.body); setPath(s.displayPath); })
      .catch((e) => setErr(errMsg(e))).finally(() => setLoading(false));
  }, [edit, target]);

  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const payload = { source, name, description, body };
      onDone(edit ? await pluginsApi.put(target, '/api/plugins/skills', payload) : await pluginsApi.post(target, '/api/plugins/skills', payload));
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!edit) return;
    if (!(await dialog.confirm(t('skillEditor.deleteTitle', { name: edit.name }), t('skillEditor.deleteBody'), { confirmLabel: t('common:actions.delete'), danger: true }))) return;
    setBusy(true);
    try { onDone(await pluginsApi.post(target, '/api/plugins/skills/delete', { source: edit.source, name: edit.name })); } catch (e) { setErr(errMsg(e)); setBusy(false); }
  };

  return (
    <FloatBox place="center" width={680} tall title={edit ? t('skillEditor.editTitle', { name: edit.name }) : t('skillEditor.newTitle')} onClose={onClose}
      footer={<div className="flex items-center gap-2">
        {edit && <Button variant="danger" onClick={() => void remove()} disabled={busy}><Trash2 size={14} />{t('common:actions.delete')}</Button>}
        <span className="flex-1" />
        <Button variant="ghost" onClick={onClose}>{t('common:actions.cancel')}</Button>
        <Button variant="primary" loading={busy} disabled={loading || !name || !description.trim()} onClick={() => void save()}>{edit ? t('common:actions.save') : t('skillEditor.create')}</Button>
      </div>}>
      <div className="px-4 pb-4 overflow-y-auto flex flex-col gap-4">
        {loading ? <div className="py-8 flex justify-center"><Spinner /></div> : (<>
          {!edit && <p className="m-0 text-[13px] text-muted leading-relaxed">{t('skillEditor.intro')}</p>}
          {!edit && (
            <div className="flex flex-col gap-1.5 text-[13.5px] text-soft">{t('skillEditor.saveFor')}
              <Segmented value={source} onChange={setSource} options={[{ value: 'personal', label: t('skillEditor.forMe') }, { value: 'project', label: t('skillEditor.forProject'), disabled: !target.projectId }]} />
              <span className="text-[12px] text-dim">{source === 'project' ? t('skillEditor.projectHint') : t('skillEditor.personalHint')}</span>
            </div>
          )}
          <Field label={t('skillEditor.name')} hint={edit ? path : t('skillEditor.nameHint')}>
            <input value={name} disabled={!!edit} onChange={(e) => setName(slug(e.target.value))} placeholder="release-notes" className={`${inputCls} font-mono text-[13px] disabled:opacity-70`} autoFocus={!edit} />
          </Field>
          <Field label={t('skillEditor.when')} hint={t('skillEditor.whenHint')}>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={1024} placeholder={t('skillEditor.whenPlaceholder')} className={areaCls} />
          </Field>
          <Field label={t('skillEditor.instructions')}>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={14} spellCheck={false} className={`${areaCls} font-mono text-[13px] leading-relaxed min-h-[240px]`} />
          </Field>
          {err && <ErrorNote>{err}</ErrorNote>}
        </>)}
      </div>
      {dialog.element}
    </FloatBox>
  );
}

// ---------------- upload a plugin file ----------------

export function UploadPlugin({ target, onClose, onDone }: { target: PluginTarget; onClose: () => void; onDone: (r: PluginActionResult, name: string) => void }) {
  const { t } = useTranslation(['plugins', 'common']);
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<PluginUploadPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true); setErr(null); setPreview(null);
    const form = new FormData();
    form.append('file', f);
    form.append('profileId', target.profileId);
    try { setPreview(await api.upload<PluginUploadPreview>('/api/plugins/upload', form)); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const confirm = async () => {
    if (!preview) return;
    setBusy(true); setErr(null);
    try { onDone(await pluginsApi.post(target, '/api/plugins/upload/confirm', { token: preview.token, confirm: true }), preview.name); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const v = preview?.validation;

  return (
    <FloatBox place="center" width={540} tall title={t('upload.title')} onClose={onClose}
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>{t('common:actions.cancel')}</Button>
        {preview && <Button variant="accent" loading={busy} disabled={preview.exists || !v?.ok} onClick={() => void confirm()}>{t('upload.addAndAllow')}</Button>}</div>}>
      <div className="px-4 pb-4 overflow-y-auto flex flex-col gap-4 text-[14px]">
        <button type="button" onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files[0]); }}
          className={`flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-7 bg-transparent text-muted ${drag ? 'border-accent text-fg' : 'border-line3 hover:border-accent hover:text-fg'}`}>
          {busy && !preview ? <Spinner /> : <Upload size={22} />}
          <span className="text-fg">{t('upload.choose')}</span>
          <span className="text-[12.5px]">{t('upload.drop')}</span>
        </button>
        <input ref={input} type="file" accept=".zip,.plugin,.skill" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
        {preview && (
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-sunken p-3.5">
            <div className="flex items-center gap-2.5"><FileArchive size={17} className="text-accent" /><span className="font-semibold text-fg">{preview.name}</span>{preview.version && <span className="text-[12.5px] text-muted">v{preview.version}</span>}
              <span className="ml-auto text-[12.5px] text-muted">{t('upload.files', { count: preview.files })} · {formatBytes(preview.bytes)}</span></div>
            {preview.description && <div className="text-soft text-[13.5px]">{preview.description}</div>}
            {v?.provides && <ComponentList c={{ skills: v.provides.skills, agents: v.provides.agents, commands: v.provides.commands, mcpServers: v.provides.mcpServers, hooks: 0, lspServers: 0 }} />}
            {v && v.errors.length > 0 && <ErrorNote><div className="font-medium">{t('upload.problems')}</div>{v.errors.slice(0, 6).map((e) => <div key={e} className="text-[13px]">{e}</div>)}</ErrorNote>}
            {v && v.warnings.length > 0 && <div className="text-[12.5px] text-muted">{t('upload.warnings', { count: v.warnings.length, list: v.warnings.slice(0, 2).join('; ') })}</div>}
            {preview.exists && <ErrorNote>{t('upload.exists', { name: preview.name })}</ErrorNote>}
            <div className="flex gap-2.5 text-soft text-[13px]"><ShieldAlert size={16} className="text-accent shrink-0 mt-0.5" />{t('upload.trust')}</div>
          </div>
        )}
        {err && <ErrorNote>{err}</ErrorNote>}
      </div>
    </FloatBox>
  );
}

// ---------------- marketplaces ----------------

export function Marketplaces({ target, list, onClose, onChanged, onToast }:
  { target: PluginTarget; list: MarketplaceInfo[]; onClose: () => void; onChanged: () => void; onToast: (m: string, r?: PluginActionResult) => void }) {
  const { t } = useTranslation(['plugins', 'common']);
  const [source, setSource] = useState('');
  const [scope, setScope] = useState<'user' | 'project' | 'local'>('user');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const dialog = useDialog();

  const run = async (key: string, fn: () => Promise<PluginActionResult>) => {
    setBusy(key); setErr(null);
    try { const r = await fn(); onToast(resultHead(r, t('common:actions.done'))); onChanged(); return true; } catch (e) { setErr(errMsg(e)); return false; } finally { setBusy(null); }
  };
  const add = async () => { if (await run('add', () => pluginsApi.post(target, '/api/plugins/marketplaces', { source: source.trim(), scope }))) setSource(''); };

  return (
    <FloatBox place="center" width={560} tall title={t('marketplaces.title')} onClose={onClose}>
      <div className="px-4 pb-4 overflow-y-auto flex flex-col gap-4 text-[14px]">
        <p className="m-0 text-[13px] text-muted leading-relaxed">{t('marketplaces.intro')}</p>
        <div className="flex flex-col border border-line rounded-xl overflow-hidden">
          {list.length === 0 && <div className="px-3.5 py-4 text-muted text-[13.5px]">{t('marketplaces.none')}</div>}
          {list.map((m) => (
            <div key={m.name} className="flex items-center gap-3 px-3.5 py-2.5 border-b border-line last:border-b-0">
              <Store size={16} className="text-soft shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-fg truncate">{m.name}</div>
                <div className="font-mono text-[12px] text-dim truncate">{m.repo ?? m.url ?? m.displayPath ?? m.source}{m.pluginCount !== undefined ? ` · ${t('marketplaces.plugins', { count: m.pluginCount })}` : ''}</div>
              </div>
              <button type="button" title={t('marketplaces.update')} aria-label={t('marketplaces.updateName', { name: m.name })} onClick={() => void run(`u:${m.name}`, () => pluginsApi.post(target, '/api/plugins/marketplaces/update', { name: m.name }))}
                className="w-9 h-9 rounded-lg bg-transparent border-0 text-muted hover:text-fg inline-flex items-center justify-center">{busy === `u:${m.name}` ? <Spinner size={14} /> : <RefreshCw size={15} />}</button>
              <button type="button" title={t('common:actions.remove')} aria-label={t('marketplaces.removeName', { name: m.name })} onClick={async () => {
                if (await dialog.confirm(t('marketplaces.removeTitle', { name: m.name }), t('marketplaces.removeBody'), { confirmLabel: t('common:actions.remove'), danger: true })) await run(`r:${m.name}`, () => pluginsApi.post(target, '/api/plugins/marketplaces/remove', { name: m.name }));
              }} className="w-9 h-9 rounded-lg bg-transparent border-0 text-muted hover:text-danger inline-flex items-center justify-center">{busy === `r:${m.name}` ? <Spinner size={14} /> : <Trash2 size={15} />}</button>
            </div>
          ))}
        </div>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (source.trim()) void add(); }}>
          <Field label={t('marketplaces.add')} hint={t('marketplaces.addHint')}>
            <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="anthropics/claude-plugins-official" className={`${inputCls} font-mono text-[13px]`} />
          </Field>
          <Segmented value={scope} onChange={setScope} options={[{ value: 'user', label: t('where.everywhere') }, { value: 'local', label: t('where.projectOnlyMe'), disabled: !target.projectId }, { value: 'project', label: t('where.projectShared'), disabled: !target.projectId }]} />
          <Button type="submit" variant="primary" loading={busy === 'add'} disabled={!source.trim()} className="self-end">{t('marketplaces.submit')}</Button>
        </form>
        {err && <ErrorNote>{err}</ErrorNote>}
      </div>
      {dialog.element}
    </FloatBox>
  );
}

// ---------------- create with Claude ----------------

export function CreateWithClaude({ target, onClose, onStart }: { target: PluginTarget; onClose: () => void; onStart: (prompt: string) => void }) {
  const { t } = useTranslation(['plugins', 'common']);
  const [kind, setKind] = useState<'skill' | 'plugin'>('skill');
  const [what, setWhat] = useState('');
  const where = target.projectId ? t('createWithClaude.whereProject') : t('createWithClaude.wherePersonal', { path: target.profileDir ? `${target.profileDir}/skills` : '~/.claude/skills' });
  const ask = what.trim() || t('createWithClaude.askMe');
  const prompt = kind === 'skill'
    ? t('createWithClaude.skillPrompt', { what: ask, where })
    : t('createWithClaude.pluginPrompt', { what: ask });
  return (
    <FloatBox place="center" width={520} title={t('createWithClaude.title')} onClose={onClose}
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>{t('common:actions.cancel')}</Button><Button variant="primary" onClick={() => onStart(prompt)}><Sparkles size={15} />{t('createWithClaude.start')}</Button></div>}>
      <div className="px-4 pb-4 overflow-y-auto flex flex-col gap-4">
        <p className="m-0 text-[13px] text-muted leading-relaxed">{t('createWithClaude.intro')}</p>
        <Segmented value={kind} onChange={setKind} options={[{ value: 'skill', label: t('createWithClaude.aSkill') }, { value: 'plugin', label: t('createWithClaude.aPlugin') }]} />
        <Field label={kind === 'skill' ? t('createWithClaude.whatSkill') : t('createWithClaude.whatPlugin')}>
          <textarea value={what} onChange={(e) => setWhat(e.target.value)} rows={4} autoFocus placeholder={kind === 'skill' ? t('createWithClaude.skillPlaceholder') : t('createWithClaude.pluginPlaceholder')} className={areaCls} />
        </Field>
        <Notice icon={<Puzzle size={15} />}>{target.projectId ? t('createWithClaude.opensInProject', { name: target.projectName ?? t('createWithClaude.thisProject') }) : t('createWithClaude.opensInHome')}</Notice>
      </div>
    </FloatBox>
  );
}
