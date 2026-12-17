import { useEffect, useRef, useState } from 'react';
import { FileArchive, Puzzle, RefreshCw, ShieldAlert, Sparkles, Store, Trash2, Upload } from 'lucide-react';
import type { MarketplaceInfo, PluginActionResult, PluginUploadPreview, SkillContent } from '@shared/api';
import { api, errMsg } from '../../lib/api';
import { formatBytes } from '../../lib/format';
import { FloatBox } from '../FloatBox';
import { Button, ErrorNote, Notice, Spinner, useDialog } from '../ui';
import { ComponentList } from './PluginDetail';
import { areaCls, Field, inputCls, pluginsApi, Segmented, type PluginTarget } from './shared';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, '').slice(0, 64);

// ---------------- skill editor ----------------

const SKILL_TEMPLATE = `# What this skill does

Explain the task in a few lines.

## Steps

1. First step Claude should take
2. Next step

## Notes

- Anything Claude should keep in mind
`;

/** New skill, or edit a personal or project skill: name, when to use it, and the instructions. */
export function SkillEditor({ target, edit, onClose, onDone }:
  { target: PluginTarget; edit?: { source: 'personal' | 'project'; name: string }; onClose: () => void; onDone: (r: PluginActionResult) => void }) {
  const [source, setSource] = useState<'personal' | 'project'>(edit?.source ?? (target.projectId ? 'project' : 'personal'));
  const [name, setName] = useState(edit?.name ?? '');
  const [description, setDescription] = useState('');
  const [body, setBody] = useState(edit ? '' : SKILL_TEMPLATE);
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
    if (!(await dialog.confirm(`Delete the skill ${edit.name}?`, 'Its folder moves to the trash in the skills folder.', { confirmLabel: 'Delete', danger: true }))) return;
    setBusy(true);
    try { onDone(await pluginsApi.post(target, '/api/plugins/skills/delete', { source: edit.source, name: edit.name })); } catch (e) { setErr(errMsg(e)); setBusy(false); }
  };

  return (
    <FloatBox place="center" width={680} tall title={edit ? `Edit ${edit.name}` : 'New skill'} onClose={onClose}
      footer={<div className="flex items-center gap-2">
        {edit && <Button variant="danger" onClick={() => void remove()} disabled={busy}><Trash2 size={14} />Delete</Button>}
        <span className="flex-1" />
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" loading={busy} disabled={loading || !name || !description.trim()} onClick={() => void save()}>{edit ? 'Save' : 'Create skill'}</Button>
      </div>}>
      <div className="px-4 pb-4 overflow-y-auto flex flex-col gap-4">
        {loading ? <div className="py-8 flex justify-center"><Spinner /></div> : (<>
          {!edit && <p className="m-0 text-[13px] text-muted leading-relaxed">A skill is a set of instructions Claude loads when a request matches its description. Saved as SKILL.md in its own folder.</p>}
          {!edit && (
            <div className="flex flex-col gap-1.5 text-[13.5px] text-soft">Save for
              <Segmented value={source} onChange={setSource} options={[{ value: 'personal', label: 'Me, in every project' }, { value: 'project', label: 'This project', disabled: !target.projectId }]} />
              <span className="text-[12px] text-dim">{source === 'project' ? 'In .claude/skills of the project, so it can be shared with the repository.' : 'In the skills folder of this Claude profile.'}</span>
            </div>
          )}
          <Field label="Name" hint={edit ? path : 'Lowercase letters, numbers and dashes. People can also run it as /name.'}>
            <input value={name} disabled={!!edit} onChange={(e) => setName(slug(e.target.value))} placeholder="release-notes" className={`${inputCls} font-mono text-[13px] disabled:opacity-70`} autoFocus={!edit} />
          </Field>
          <Field label="When should Claude use it?" hint="Claude matches requests against this text, so name the tasks and phrases that should trigger it.">
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={1024} placeholder="Write release notes from merged pull requests. Use when the user asks for release notes, a changelog or what changed since a version." className={areaCls} />
          </Field>
          <Field label="Instructions (Markdown)">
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
    <FloatBox place="center" width={540} tall title="Upload plugin" onClose={onClose}
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button>
        {preview && <Button variant="accent" loading={busy} disabled={preview.exists || !v?.ok} onClick={() => void confirm()}>Add and allow it to run</Button>}</div>}>
      <div className="px-4 pb-4 overflow-y-auto flex flex-col gap-4 text-[14px]">
        <button type="button" onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files[0]); }}
          className={`flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-7 bg-transparent text-muted ${drag ? 'border-accent text-fg' : 'border-line3 hover:border-accent hover:text-fg'}`}>
          {busy && !preview ? <Spinner /> : <Upload size={22} />}
          <span className="text-fg">Choose a .zip or .plugin file</span>
          <span className="text-[12.5px]">or drop it here. Up to 25 MB.</span>
        </button>
        <input ref={input} type="file" accept=".zip,.plugin,.skill" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
        {preview && (
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-sunken p-3.5">
            <div className="flex items-center gap-2.5"><FileArchive size={17} className="text-accent" /><span className="font-semibold text-fg">{preview.name}</span>{preview.version && <span className="text-[12.5px] text-muted">v{preview.version}</span>}
              <span className="ml-auto text-[12.5px] text-muted">{preview.files} files · {formatBytes(preview.bytes)}</span></div>
            {preview.description && <div className="text-soft text-[13.5px]">{preview.description}</div>}
            {v?.provides && <ComponentList c={{ skills: v.provides.skills, agents: v.provides.agents, commands: v.provides.commands, mcpServers: v.provides.mcpServers, hooks: 0, lspServers: 0 }} />}
            {v && v.errors.length > 0 && <ErrorNote><div className="font-medium">This plugin has problems:</div>{v.errors.slice(0, 6).map((e) => <div key={e} className="text-[13px]">{e}</div>)}</ErrorNote>}
            {v && v.warnings.length > 0 && <div className="text-[12.5px] text-muted">{v.warnings.length} warning{v.warnings.length === 1 ? '' : 's'}: {v.warnings.slice(0, 2).join('; ')}</div>}
            {preview.exists && <ErrorNote>{preview.name} already exists in your skills folder. Remove it first.</ErrorNote>}
            <div className="flex gap-2.5 text-soft text-[13px]"><ShieldAlert size={16} className="text-accent shrink-0 mt-0.5" />It goes in your skills folder and loads in new chats. Plugins can run code on this computer, so add only files you trust.</div>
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
  const [source, setSource] = useState('');
  const [scope, setScope] = useState<'user' | 'project' | 'local'>('user');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const dialog = useDialog();

  const run = async (key: string, fn: () => Promise<PluginActionResult>) => {
    setBusy(key); setErr(null);
    try { const r = await fn(); onToast(r.message ?? 'Done'); onChanged(); return true; } catch (e) { setErr(errMsg(e)); return false; } finally { setBusy(null); }
  };
  const add = async () => { if (await run('add', () => pluginsApi.post(target, '/api/plugins/marketplaces', { source: source.trim(), scope }))) setSource(''); };

  return (
    <FloatBox place="center" width={560} tall title="Marketplaces" onClose={onClose}>
      <div className="px-4 pb-4 overflow-y-auto flex flex-col gap-4 text-[14px]">
        <p className="m-0 text-[13px] text-muted leading-relaxed">A marketplace is a catalog of plugins, usually a GitHub repository. Plugins from added marketplaces show up in Browse.</p>
        <div className="flex flex-col border border-line rounded-xl overflow-hidden">
          {list.length === 0 && <div className="px-3.5 py-4 text-muted text-[13.5px]">No marketplaces yet.</div>}
          {list.map((m) => (
            <div key={m.name} className="flex items-center gap-3 px-3.5 py-2.5 border-b border-line last:border-b-0">
              <Store size={16} className="text-soft shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-fg truncate">{m.name}</div>
                <div className="font-mono text-[12px] text-dim truncate">{m.repo ?? m.url ?? m.displayPath ?? m.source}{m.pluginCount !== undefined ? ` · ${m.pluginCount} plugins` : ''}</div>
              </div>
              <button type="button" title="Update" aria-label={`Update ${m.name}`} onClick={() => void run(`u:${m.name}`, () => pluginsApi.post(target, '/api/plugins/marketplaces/update', { name: m.name }))}
                className="w-9 h-9 rounded-lg bg-transparent border-0 text-muted hover:text-fg inline-flex items-center justify-center">{busy === `u:${m.name}` ? <Spinner size={14} /> : <RefreshCw size={15} />}</button>
              <button type="button" title="Remove" aria-label={`Remove ${m.name}`} onClick={async () => {
                if (await dialog.confirm(`Remove ${m.name}?`, 'Plugins installed from it stop getting updates and may be removed by Claude Code.', { confirmLabel: 'Remove', danger: true })) await run(`r:${m.name}`, () => pluginsApi.post(target, '/api/plugins/marketplaces/remove', { name: m.name }));
              }} className="w-9 h-9 rounded-lg bg-transparent border-0 text-muted hover:text-danger inline-flex items-center justify-center">{busy === `r:${m.name}` ? <Spinner size={14} /> : <Trash2 size={15} />}</button>
            </div>
          ))}
        </div>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (source.trim()) void add(); }}>
          <Field label="Add a marketplace" hint="owner/repo on GitHub, a git URL, a URL to marketplace.json, or a folder on this computer.">
            <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="anthropics/claude-plugins-official" className={`${inputCls} font-mono text-[13px]`} />
          </Field>
          <Segmented value={scope} onChange={setScope} options={[{ value: 'user', label: 'Everywhere' }, { value: 'local', label: 'This project, only me', disabled: !target.projectId }, { value: 'project', label: 'This project, shared', disabled: !target.projectId }]} />
          <Button type="submit" variant="primary" loading={busy === 'add'} disabled={!source.trim()} className="self-end">Add marketplace</Button>
        </form>
        {err && <ErrorNote>{err}</ErrorNote>}
      </div>
      {dialog.element}
    </FloatBox>
  );
}

// ---------------- create with Claude ----------------

export function CreateWithClaude({ target, onClose, onStart }: { target: PluginTarget; onClose: () => void; onStart: (prompt: string) => void }) {
  const [kind, setKind] = useState<'skill' | 'plugin'>('skill');
  const [what, setWhat] = useState('');
  const where = target.projectId ? `this project's .claude/skills folder` : `my personal skills folder (${target.profileDir ? `${target.profileDir}/skills` : '~/.claude/skills'})`;
  const prompt = kind === 'skill'
    ? `Help me create a new Claude Code skill.\n\nWhat it should do: ${what.trim() || '(ask me)'}\n\nAsk me anything you need first. Then write it to ${where} as <name>/SKILL.md, with YAML frontmatter that has a lowercase-dash \`name\` and a \`description\` saying when to use it, followed by clear step-by-step instructions. Add any helper files it needs next to SKILL.md.`
    : `Help me create a new Claude Code plugin.\n\nWhat it should do: ${what.trim() || '(ask me)'}\n\nAsk me anything you need first. Then scaffold it with \`claude plugin init <name> --with skills\` (add agents, hooks or mcp if it needs them), fill in its skills, agents, hooks or connectors, and check it with \`claude plugin validate\` on its folder.`;
  return (
    <FloatBox place="center" width={520} title="Create with Claude" onClose={onClose}
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onStart(prompt)}><Sparkles size={15} />Start chat</Button></div>}>
      <div className="px-4 pb-4 overflow-y-auto flex flex-col gap-4">
        <p className="m-0 text-[13px] text-muted leading-relaxed">Opens a new chat with a prompt ready to send. Claude asks what you need, then writes the files.</p>
        <Segmented value={kind} onChange={setKind} options={[{ value: 'skill', label: 'A skill' }, { value: 'plugin', label: 'A plugin' }]} />
        <Field label={`What should the ${kind} do?`}>
          <textarea value={what} onChange={(e) => setWhat(e.target.value)} rows={4} autoFocus placeholder={kind === 'skill' ? 'Write release notes from the merged pull requests since the last tag' : 'Review database migrations before they run, with a skill and a hook'} className={areaCls} />
        </Field>
        <Notice icon={<Puzzle size={15} />}>{target.projectId ? `The chat opens in ${target.projectName ?? 'this project'}.` : 'The chat opens in your home folder.'}</Notice>
      </div>
    </FloatBox>
  );
}
