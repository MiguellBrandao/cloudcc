import { useState } from 'react';
import { Bot, Download, FileCode, Webhook, Plug, Puzzle, RefreshCw, ShieldAlert, Sparkles, SquareSlash, Trash2 } from 'lucide-react';
import type { PluginActionResult, PluginCommandApproval, PluginComponents, PluginDetails } from '@shared/api';
import { errMsg } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import { FloatBox } from '../FloatBox';
import { Badge, Button, ErrorNote, Notice, Spinner, Switch, useDialog } from '../ui';
import { formatCount, PluginIcon, pluginsApi, ScopeBadge, Segmented, summarize, type PluginTarget } from './shared';

function Section({ icon, title, items }: { icon: React.ReactNode; title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 text-[12.5px] text-muted">{icon}{title} ({items.length})</div>
      <div className="flex flex-wrap gap-1.5">{items.slice(0, 40).map((s) => <span key={s} className="font-mono text-[12px] bg-chip text-soft rounded-md px-2 py-0.5">{s}</span>)}
        {items.length > 40 && <span className="text-[12px] text-dim">and {items.length - 40} more</span>}</div>
    </div>
  );
}

export function ComponentList({ c }: { c: PluginComponents }) {
  const empty = !c.skills.length && !c.mcpServers.length && !c.agents.length && !c.commands.length && !c.hooks && !c.lspServers;
  if (empty) return <div className="text-[13px] text-dim">Nothing to list yet.</div>;
  return (
    <div className="flex flex-col gap-3">
      <Section icon={<Sparkles size={13} />} title="Skills" items={c.skills} />
      <Section icon={<Plug size={13} />} title="Connectors" items={c.mcpServers} />
      <Section icon={<Bot size={13} />} title="Agents" items={c.agents} />
      <Section icon={<SquareSlash size={13} />} title="Commands" items={c.commands} />
      {c.hooks > 0 && <div className="flex items-center gap-2 text-[12.5px] text-muted"><Webhook size={13} />{c.hooks} hook{c.hooks === 1 ? '' : 's'}: run commands when things happen in a chat</div>}
    </div>
  );
}

/** One plugin: what it adds, and install, remove, turn on or off, update. */
export function PluginDetailModal({ id, target, onClose, onChanged, onEditFiles, onToast }:
  { id: string; target: PluginTarget; onClose: () => void; onChanged: () => void; onEditFiles: (name: string) => void; onToast: (m: string, r?: PluginActionResult) => void }) {
  const { data, error, loading, reload } = useAsync(() => pluginsApi.get<PluginDetails>(target, '/api/plugins/details', { id }), [id, target.profileId, target.projectId]);
  const dialog = useDialog();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [scope, setScope] = useState<'user' | 'project' | 'local'>('user');
  const [confirming, setConfirming] = useState(false);
  const [approval, setApproval] = useState<PluginCommandApproval | null>(null);

  const act = async (key: string, fn: () => Promise<PluginActionResult | PluginCommandApproval>, done?: string) => {
    setBusy(key); setErr(null);
    try {
      const r = await fn();
      if ('needsApproval' in r) { setApproval(r); return; }
      onToast(done ?? r.message ?? 'Done', r);
      onChanged();
      await reload();
      setConfirming(false); setApproval(null);
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(null); }
  };

  const d = data;
  const inst = d?.installed;
  const install = (acceptCommand?: string) => act('install', () => pluginsApi.post<PluginActionResult | PluginCommandApproval>(target, '/api/plugins/install', { id, scope, confirm: true, acceptCommand }));
  const remove = async () => {
    if (!d || !inst) return;
    const ok = await dialog.confirm(`Remove ${inst.displayName ?? d.name}?`,
      inst.editable ? 'The plugin folder moves to the trash in your skills folder, so you can get it back.' : 'Claude Code uninstalls it. You can install it again later.', { confirmLabel: 'Remove', danger: true });
    if (ok) await act('remove', () => pluginsApi.post(target, '/api/plugins/uninstall', { id }));
  };

  return (
    <FloatBox place="center" width={600} tall onClose={onClose}
      title={<span className="flex items-center gap-2.5 min-w-0">{inst?.builtin ? <span className="w-8 h-8 rounded-lg bg-chip inline-flex items-center justify-center text-accent shrink-0"><Puzzle size={16} /></span> : <PluginIcon src={d?.icon} name={d?.name ?? id} size={32} />}<span className="truncate">{inst?.displayName ?? d?.name ?? id.split('@')[0]}</span></span>}
      footer={d && (
        <div className="flex flex-wrap items-center gap-2 justify-end">
          {err && <div className="w-full"><ErrorNote>{err}</ErrorNote></div>}
          {!inst && !confirming && !approval && <Button variant="primary" onClick={() => setConfirming(true)}><Download size={15} />Install</Button>}
          {!inst && confirming && !approval && (<>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
            <Button variant="accent" loading={busy === 'install'} onClick={() => void install()}>Install and allow it to run</Button>
          </>)}
          {approval && (<>
            <Button variant="ghost" onClick={() => setApproval(null)}>Cancel</Button>
            <Button variant="accent" loading={busy === 'install'} onClick={() => void install(approval.sha256)}>Run this command and install</Button>
          </>)}
          {inst && !inst.builtin && <Button variant="danger" loading={busy === 'remove'} onClick={() => void remove()}><Trash2 size={14} />Remove</Button>}
          {inst && inst.editable && <Button onClick={() => onEditFiles(inst.name)}><FileCode size={14} />Edit files</Button>}
          {inst && !inst.builtin && !inst.editable && inst.scope !== 'synced' && <Button loading={busy === 'update'} onClick={() => void act('update', () => pluginsApi.post(target, '/api/plugins/update', { id }))}><RefreshCw size={14} />Update</Button>}
        </div>
      )}>
      <div className="px-4 pb-4 overflow-y-auto flex flex-col gap-4 text-[14px]">
        {loading && !d && <div className="py-8 flex justify-center"><Spinner /></div>}
        {error && <ErrorNote>{error}</ErrorNote>}
        {d && (<>
          <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
            <Badge>{d.marketplace === 'skills-dir' ? 'Made on this computer' : d.marketplace}</Badge>
            {d.version && <span>v{d.version}</span>}
            {d.installCount !== undefined && <span>{formatCount(d.installCount)} installs</span>}
            {inst && <ScopeBadge scope={inst.scope} />}
            {inst && !inst.enabled && <Badge>Off</Badge>}
          </div>
          {d.description && <p className="m-0 text-soft leading-relaxed">{d.description}</p>}
          {inst && !inst.locked && (
            <div className="flex items-center gap-3 rounded-xl border border-line bg-sunken px-3.5 py-3">
              <div className="flex-1 min-w-0">
                <div className="text-fg">{inst.enabled ? 'On' : 'Off'}{target.projectId ? ' in this project' : ''}</div>
                <div className="text-[12.5px] text-muted">{target.projectId ? 'Only for you, saved in this project.' : 'Turn it off to keep it installed but unused.'}</div>
              </div>
              {busy === 'toggle' ? <Spinner size={16} /> : <Switch label="Plugin on" checked={inst.enabled} onChange={(v) => void act('toggle', () => pluginsApi.post(target, '/api/plugins/enable', { id, enabled: v }), v ? 'Turned on' : 'Turned off')} />}
            </div>
          )}
          {inst?.locked && <Notice>Your organization manages this plugin, so it cannot be changed here.</Notice>}

          <div className="flex flex-col gap-2">
            <div className="text-[12px] uppercase tracking-[.08em] text-dim">What it adds{d.components ? `: ${summarize(d.components) || 'nothing yet'}` : ''}</div>
            {d.components ? <ComponentList c={d.components} /> : <div className="text-[13px] text-muted">The contents are listed after it is installed. It comes from {d.sourceLabel ?? 'its marketplace'}.</div>}
            {d.alwaysOnTokens && <div className="text-[12.5px] text-muted">Uses about {d.alwaysOnTokens.replace(/\s*tok$/, ' tokens')} in every chat.</div>}
          </div>
          {d.sourceLabel && <div className="text-[12.5px] text-dim">Source: <span className="font-mono">{d.sourceLabel}</span></div>}
          {inst?.displayPath && <div className="text-[12.5px] text-dim">Folder: <span className="font-mono break-all">{inst.displayPath}</span></div>}

          {!inst && (confirming || approval) && (
            <div className="flex flex-col gap-3 rounded-xl border border-accent-line bg-accent-bg p-3.5">
              <div className="flex gap-2.5 text-soft"><ShieldAlert size={17} className="text-accent shrink-0 mt-0.5" />
                <span>Plugins can run code on this computer with your permissions, through hooks and connectors. Install only plugins you trust.</span></div>
              {!approval && (<>
                <div className="text-[13px] text-muted">Install for</div>
                <Segmented value={scope} onChange={setScope} options={[
                  { value: 'user', label: 'Everywhere' },
                  { value: 'project', label: 'This project, shared', disabled: !target.projectId },
                  { value: 'local', label: 'This project, only me', disabled: !target.projectId },
                ]} />
                {!target.projectId && <div className="text-[12px] text-dim">Pick a project at the top of the page to install it there only.</div>}
              </>)}
              {approval && (<>
                <div className="text-[13px] text-soft">{approval.message}</div>
                <pre className="m-0 font-mono text-[12px] bg-deep border border-line rounded-lg p-2.5 whitespace-pre-wrap break-all">{approval.command}</pre>
                {approval.mode && <div className="text-[12px] text-dim">{approval.mode === 'link' ? 'Claude Code uses the folder this command prints where it is, without copying it.' : `Mode: ${approval.mode}`}</div>}
                <div className="text-[12px] text-dim">Installs for {scope === 'user' ? 'every project' : scope === 'project' ? 'this project, shared' : 'this project, only you'}.</div>
              </>)}
            </div>
          )}
        </>)}
      </div>
      {dialog.element}
    </FloatBox>
  );
}
