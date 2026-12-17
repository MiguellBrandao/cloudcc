import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowUp, Bot, Brain, ChevronDown, ChevronRight, File as FileIcon, Hand, Image as ImageIcon, ListTodo, Paperclip, Pencil, Search, Square, X, Zap,
} from 'lucide-react';
import type { Attachment, ChatMessage, CommandInfo, EffortLevel, FileEntry, McpServerInfo, MetaResponse, PermissionMode } from '@shared/api';
import { api, errMsg, qs } from '../../lib/api';
import { useApp } from '../../lib/appContext';
import { fileToBase64 } from '../../lib/format';
import { useIsMobile } from '../../lib/useMedia';
import { cx, Spinner } from '../ui';
import { AgentMapPanel, useAgentActivity } from './AgentMap';

export const MODE_ORDER: PermissionMode[] = ['auto', 'plan', 'acceptEdits', 'default'];
const MODE_UI: Record<string, { label: string; icon: React.ReactNode; cls: string; hint: string }> = {
  auto: { label: 'Auto', icon: <Zap size={15} />, cls: 'bg-accent-bg border-accent-line text-accent', hint: 'Claude decides; risky actions are checked' },
  plan: { label: 'Plan', icon: <ListTodo size={15} />, cls: 'bg-info-bg border-info-line text-info', hint: 'Plans first, changes nothing' },
  acceptEdits: { label: 'Accept edits', icon: <Pencil size={15} />, cls: 'bg-ok-bg border-ok-line text-ok', hint: 'File edits run without asking' },
  default: { label: 'Manual', icon: <Hand size={15} />, cls: 'bg-transparent border-line2 text-soft', hint: 'Asks before every action' },
  bypassPermissions: { label: 'Bypass', icon: <Zap size={15} />, cls: 'bg-danger-bg border-danger text-danger', hint: 'Never asks' },
};
const EFFORT_LABEL: Record<EffortLevel, string> = { low: 'Low', medium: 'Medium', high: 'High', xhigh: 'X-High', max: 'Max' };

export interface ComposerProps {
  meta?: MetaResponse;
  running: boolean;
  disabled?: boolean;
  mode: PermissionMode;
  onMode: (m: PermissionMode) => void;
  model: string;
  onModel: (m: string) => void;
  effort: EffortLevel;
  onEffort: (e: EffortLevel) => void;
  usage?: { contextTokens: number; contextWindow: number; costUsd?: number };
  projectId?: string | null;
  cwd?: string;
  profileId?: string;
  title: string;
  messages: ChatMessage[];
  onSend: (text: string, attachments: Attachment[]) => void;
  onStop: () => void;
  onNewSession: () => void;
  onExport: () => void;
}

type Panel = 'none' | 'commands' | 'mention' | 'model' | 'mcp' | 'slash-list' | 'status' | 'agents';
type LocalAction = Panel | 'usage' | 'new' | 'export' | 'help';

interface MenuItem { id: string; group: string; label: string; hint?: React.ReactNode; keywords?: string; run: () => void; right?: React.ReactNode }

// Commands typed in full that CloudCC answers itself with a panel, like the VS Code extension does.
const LOCAL: Record<string, LocalAction> = {
  mcp: 'mcp', model: 'model', status: 'status', context: 'status', agents: 'agents', tasks: 'agents',
  usage: 'usage', clear: 'new', new: 'new', export: 'export', help: 'help', commands: 'slash-list', skills: 'slash-list',
};

export function Composer(p: ComposerProps) {
  const { status, overview } = useApp();
  const navigate = useNavigate();
  const mobile = useIsMobile();
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [panel, setPanel] = useState<Panel>('none');
  const [mentionItems, setMentionItems] = useState<FileEntry[]>([]);
  const [sel, setSel] = useState(0);
  const [cmds, setCmds] = useState<CommandInfo[] | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const activity = useAgentActivity(p.messages, p.running);

  const slashQuery = /^\/(\S*)$/.exec(text)?.[1];
  const mentionMatch = /(?:^|\s)@([^\s@]*)$/.exec(text);
  const target = p.projectId ? { projectId: p.projectId } : { cwd: p.cwd };

  // open/close the typing panels
  useEffect(() => {
    if (slashQuery !== undefined) { setPanel('commands'); setSel(0); return; }
    if (mentionMatch && p.projectId) { setPanel('mention'); setSel(0); return; }
    setPanel((m) => (m === 'commands' || m === 'mention' ? 'none' : m));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  // close panels on an outside click
  useEffect(() => {
    if (panel === 'none') return;
    const h = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setPanel('none'); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [panel]);

  // the folder's slash commands (skills, custom and plugin commands), loaded when a menu needs them
  useEffect(() => {
    if ((panel !== 'commands' && panel !== 'slash-list') || cmds) return;
    api.get<CommandInfo[]>('/api/commands' + qs({ profileId: p.profileId, ...target })).then(setCmds).catch(() => setCmds([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel, cmds, p.profileId, p.projectId, p.cwd]);

  const mentionQuery = mentionMatch?.[1] ?? '';
  useEffect(() => {
    if (panel !== 'mention' || !p.projectId) return;
    const dir = mentionQuery.includes('/') ? mentionQuery.slice(0, mentionQuery.lastIndexOf('/')) : '';
    const needle = mentionQuery.slice(mentionQuery.lastIndexOf('/') + 1).toLowerCase();
    const t = setTimeout(() => {
      api.get<{ entries: FileEntry[] }>('/api/files/list' + qs({ root: p.projectId!, path: dir }))
        .then((r) => setMentionItems(r.entries.filter((e) => e.name.toLowerCase().includes(needle)).slice(0, 8))).catch(() => setMentionItems([]));
    }, 120);
    return () => clearTimeout(t);
  }, [panel, mentionQuery, p.projectId]);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 240) + 'px';
  }, [text]);

  const addFiles = async (files: FileList | File[]) => {
    const list: Attachment[] = [];
    for (const f of Array.from(files)) {
      if (f.size > 20 * 1024 * 1024) continue;
      list.push({ name: f.name || 'pasted-image.png', mediaType: f.type || 'application/octet-stream', dataBase64: await fileToBase64(f) });
    }
    setAttachments((a) => [...a, ...list]);
  };

  const cycle = () => p.onMode(MODE_ORDER[(MODE_ORDER.indexOf(p.mode) + 1) % MODE_ORDER.length]);
  const clearInput = () => { setText(''); setPanel('none'); };
  const runLocal = (k: LocalAction) => {
    if (k === 'usage') { clearInput(); navigate('/usage'); return; }
    if (k === 'new') { clearInput(); p.onNewSession(); return; }
    if (k === 'export') { clearInput(); p.onExport(); return; }
    if (k === 'help') { clearInput(); window.open('https://code.claude.com/docs', '_blank', 'noopener'); return; }
    setText(''); setPanel(k); setSel(0);
  };

  const submit = () => {
    const t = text.trim();
    if ((!t && !attachments.length) || p.disabled) return;
    const local = /^\/([\w-]+)$/.exec(t)?.[1];
    if (local && LOCAL[local] && !attachments.length) { runLocal(LOCAL[local]); return; }
    p.onSend(t, attachments);
    setText('');
    setAttachments([]);
    setPanel('none');
  };

  // ---- the "/" menu ----
  const modelLabel = p.meta?.models.find((m) => m.value === p.model)?.label ?? p.model.replace(/^claude-/, '');
  const items = useMemo<MenuItem[]>(() => {
    const q = (slashQuery ?? '').toLowerCase();
    const modeUi = MODE_UI[p.mode] ?? MODE_UI.default;
    const base: MenuItem[] = [
      { id: 'attach', group: 'Context', label: 'Attach file', keywords: 'upload image', run: () => { clearInput(); fileRef.current?.click(); } },
      ...(p.projectId ? [{ id: 'mention', group: 'Context', label: 'Mention a file from this project', keywords: '@', run: () => { setText('@'); taRef.current?.focus(); } }] : []),
      { id: 'new', group: 'Session', label: 'New session', hint: 'Start fresh in this folder', keywords: 'clear', run: () => runLocal('new') },
      { id: 'compact', group: 'Session', label: 'Compact conversation', hint: 'Summarize to free context', run: () => { setText(''); p.onSend('/compact', []); } },
      { id: 'export', group: 'Session', label: 'Export session', hint: 'Download as Markdown', run: () => runLocal('export') },
      { id: 'agents', group: 'Session', label: 'Agents and tasks', hint: activity.agents.length || activity.todos.length ? `${activity.agents.length} agents · ${activity.doneTodos}/${activity.todos.length} tasks` : 'Sub-agents and the task list', keywords: 'todo', run: () => runLocal('agents') },
      { id: 'model', group: 'Model', label: 'Switch model', right: <span className="text-muted text-[12px]">{modelLabel}</span>, run: () => runLocal('model') },
      { id: 'effort', group: 'Model', label: `Effort (${EFFORT_LABEL[p.effort]})`, keywords: 'thinking reasoning', right: <EffortDots value={p.effort} efforts={p.meta?.efforts} onChange={p.onEffort} />, run: () => {
        const list = p.meta?.efforts ?? ['low', 'medium', 'high', 'xhigh', 'max'];
        p.onEffort(list[(list.indexOf(p.effort) + 1) % list.length]);
      } },
      { id: 'mode', group: 'Model', label: `Mode (${modeUi.label})`, hint: modeUi.hint, keywords: 'permission auto plan manual', run: cycle },
      { id: 'mcp', group: 'Customize', label: 'MCP servers', hint: 'Connected tools', run: () => runLocal('mcp') },
      { id: 'slash', group: 'Customize', label: 'Slash commands', hint: 'Skills and custom commands', keywords: 'skills', run: () => runLocal('slash-list') },
      ...(p.projectId ? [{ id: 'instructions', group: 'Customize', label: 'Instructions', hint: 'CLAUDE.md', keywords: 'claude.md memory', run: () => { clearInput(); navigate(`/p/${p.projectId}/files?open=CLAUDE.md`); } }] : []),
      { id: 'usage', group: 'Account', label: 'Usage', hint: 'Plan limits', run: () => runLocal('usage') },
      { id: 'status', group: 'Support', label: 'Status', hint: 'Version, model, context', keywords: 'context', run: () => runLocal('status') },
      { id: 'help', group: 'Support', label: 'View help docs', run: () => runLocal('help') },
    ];
    const match = (i: MenuItem) => !q || i.label.toLowerCase().includes(q) || i.id.includes(q) || (i.keywords ?? '').includes(q);
    const out = base.filter(match);
    if (q) {
      const extra = (cmds ?? []).filter((c) => c.name.toLowerCase().includes(q)).slice(0, 12);
      out.push(...extra.map((c) => ({ id: 'cmd-' + c.name, group: 'Commands', label: '/' + c.name, hint: c.description, run: () => { setText(`/${c.name} `); setPanel('none'); taRef.current?.focus(); } })));
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slashQuery, cmds, p.model, p.effort, p.mode, p.meta, p.projectId, activity, modelLabel]);

  const pickMention = (e: FileEntry) => {
    const replacement = e.type === 'dir' ? `@${e.path}/` : `@${e.path} `;
    setText((t) => t.replace(/@([^\s@]*)$/, replacement));
    if (e.type !== 'dir') setPanel('none');
    taRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (panel === 'commands') {
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); setSel((s) => (s + 1) % items.length); return; }
      if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); setSel((s) => (s - 1 + items.length) % items.length); return; }
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey) {
        const exact = /^\/([\w:-]+)$/.exec(text)?.[1];
        e.preventDefault();
        if (e.key === 'Enter' && exact && LOCAL[exact]) { runLocal(LOCAL[exact]); return; }
        if (e.key === 'Enter' && exact && (cmds ?? []).some((c) => c.name === exact)) { submit(); return; }
        if (items[sel]) { items[sel].run(); return; }
        if (e.key === 'Enter') submit();
        return;
      }
    }
    if (panel === 'mention' && mentionItems.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => (s + 1) % mentionItems.length); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => (s - 1 + mentionItems.length) % mentionItems.length); return; }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); pickMention(mentionItems[sel]); return; }
    }
    if (e.key === 'Escape') {
      if (panel !== 'none') { setPanel('none'); return; }
      if (p.running) { p.onStop(); return; }
    }
    if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); cycle(); return; }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !mobile) { e.preventDefault(); submit(); }
  };

  const mode = MODE_UI[p.mode] ?? MODE_UI.default;
  const canSend = !p.disabled && (!!text.trim() || attachments.length > 0);
  // While Claude works and the box is empty, the send button becomes Stop.
  const showStop = p.running && !canSend;
  const profileLabel = overview?.profiles.find((x) => x.id === p.profileId)?.label;
  const pill = mobile ? 'h-10 rounded-full px-3.5 text-[14px]' : 'h-9 rounded-lg px-2.5 text-[13px]';

  const sendBtn = showStop ? (
    <button type="button" aria-label="Stop Claude" title="Stop (Esc)" onClick={p.onStop}
      className={cx('shrink-0 w-10 h-10 bg-fg text-bg border-0 inline-flex items-center justify-center', mobile ? 'rounded-full' : 'rounded-[10px]')}><Square size={14} fill="currentColor" /></button>
  ) : (
    <button type="button" aria-label="Send" onClick={submit} disabled={!canSend}
      className={cx('shrink-0 w-10 h-10 bg-accent text-bg border-0 inline-flex items-center justify-center', mobile ? 'rounded-full' : 'rounded-[10px]')}><ArrowUp size={18} /></button>
  );
  const agentBtn = (
    <button type="button" onClick={() => setPanel((x) => (x === 'agents' ? 'none' : 'agents'))} aria-expanded={panel === 'agents'} title="Agents and tasks"
      className={cx('shrink-0 inline-flex items-center gap-1.5 border border-line2 bg-transparent text-soft hover:text-fg', pill)}>
      <Bot size={16} className={activity.activeAgents ? 'text-accent' : undefined} />
      {activity.activeAgents > 0 ? <span className="text-accent tabular-nums">{activity.activeAgents}</span>
        : activity.todos.length > 0 ? <span className="tabular-nums">{activity.doneTodos}/{activity.todos.length}</span>
          : <span className={mobile ? '' : 'max-[1100px]:hidden'}>Agents</span>}
    </button>
  );
  const modelBtn = (
    <button type="button" onClick={() => setPanel((x) => (x === 'model' ? 'none' : 'model'))} aria-expanded={panel === 'model'}
      className={cx('shrink-0 inline-flex items-center gap-1.5 border border-line2 bg-transparent text-fg', pill)}>
      {modelLabel}<span className="text-muted">· {EFFORT_LABEL[p.effort]}</span><ChevronDown size={14} />
    </button>
  );
  const modeBtn = (
    <button type="button" onClick={cycle} title={`${mode.hint}. Click or Shift+Tab to change.`}
      className={cx('shrink-0 inline-flex items-center gap-1.5 border', pill, mode.cls)}>{mode.icon}{mode.label}</button>
  );
  const attachList = attachments.length > 0 && (
    <div className="flex gap-1.5 flex-wrap">
      {attachments.map((a, i) => (
        <span key={i} className="inline-flex gap-1.5 items-center text-[12px] text-soft bg-raised rounded-md pl-2 pr-1 py-1 max-w-[240px]">
          {a.mediaType.startsWith('image/') ? <ImageIcon size={12} /> : <Paperclip size={12} />}<span className="truncate">{a.name}</span>
          <button type="button" aria-label={`Remove ${a.name}`} onClick={() => setAttachments((l) => l.filter((_, j) => j !== i))} className="w-5 h-5 inline-flex items-center justify-center bg-transparent border-0 text-dim hover:text-fg"><X size={12} /></button>
        </span>
      ))}
    </div>
  );
  const textarea = (
    <>
      <label htmlFor="composer" className="sr-only">Message</label>
      <textarea id="composer" ref={taRef} rows={mobile ? 1 : 2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown}
        onPaste={(e) => { const files = Array.from(e.clipboardData.files); if (files.length) { e.preventDefault(); void addFiles(files); } }}
        placeholder={p.disabled ? 'Connecting…' : p.running ? 'Claude is working. Type to queue a message…' : mobile ? 'Message or / command…' : 'Ask Claude… / for commands, @ for files'}
        className={cx('bg-transparent border-0 resize-none text-fg outline-none focus-visible:outline-none placeholder:text-dim', mobile ? 'flex-1 min-w-0 text-[16px] leading-normal py-2' : 'text-[15px] leading-relaxed')} />
    </>
  );

  return (
    <div className="relative" ref={boxRef}>
      <input ref={fileRef} type="file" multiple hidden onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ''; }} />

      {panel === 'commands' && (
        <Floating>
          <div className="px-3.5 pt-2.5 pb-2 text-[13px] text-muted border-b border-line shrink-0">{slashQuery ? <>Filter: <span className="text-fg font-mono">/{slashQuery}</span></> : 'Commands · type to filter'}</div>
          <div className="overflow-y-auto p-1.5" role="listbox" aria-label="Commands">
            {items.length === 0 && <div className="px-3 py-4 text-[13px] text-muted">No command matches. Press Enter to send it to Claude as written.</div>}
            {items.map((it, i) => (
              <div key={it.id}>
                {(i === 0 || items[i - 1].group !== it.group) && <div className={cx('px-2.5 pb-1 text-[12px] text-dim', i > 0 && 'pt-2.5 mt-1 border-t border-line')}>{it.group}</div>}
                <div role="option" aria-selected={i === sel} onMouseMove={() => setSel(i)} onMouseDown={(e) => { e.preventDefault(); it.run(); }}
                  className={cx('flex items-center gap-3 px-2.5 min-h-9 rounded-lg cursor-pointer text-[14px]', i === sel ? 'bg-raised text-fg ring-1 ring-line3' : 'text-soft')}>
                  <span className={cx('shrink-0', it.group === 'Commands' && 'font-mono text-accent')}>{it.label}</span>
                  <span className="text-[12.5px] text-dim truncate flex-1 min-w-0">{it.hint}</span>
                  {it.right}
                </div>
              </div>
            ))}
          </div>
        </Floating>
      )}
      {panel === 'mention' && mentionItems.length > 0 && (
        <Floating narrow>
          <div className="overflow-y-auto p-1.5">
            {mentionItems.map((e, i) => (
              <button key={e.path} type="button" onMouseDown={(ev) => { ev.preventDefault(); pickMention(e); }}
                className={cx('w-full flex gap-2.5 text-left px-2.5 min-h-9 items-center rounded-lg border-0 font-mono text-[13px]', i === sel ? 'bg-raised text-fg' : 'bg-transparent text-soft hover:bg-hover')}>
                <FileIcon size={14} className="text-dim shrink-0" /><span className="truncate">{e.path}{e.type === 'dir' ? '/' : ''}</span>
              </button>
            ))}
          </div>
        </Floating>
      )}
      {panel === 'model' && p.meta && (
        <Floating narrow title="Model" onClose={() => setPanel('none')}>
          <div className="p-1.5 overflow-y-auto">
            {p.meta.models.map((m) => (
              <button key={m.value} type="button" onClick={() => { p.onModel(m.value); setPanel('none'); }}
                className={cx('w-full flex justify-between gap-2.5 px-2.5 min-h-10 items-center rounded-lg border-0 text-fg text-[14px]', p.model === m.value ? 'bg-raised' : 'bg-transparent hover:bg-hover')}>
                <span>{m.label}</span><span className="text-muted text-[12px]">{m.note}</span>
              </button>
            ))}
            <div className="border-t border-line mt-1.5 px-2.5 pt-2.5 pb-1 text-[12px] text-muted flex items-center gap-1.5"><Brain size={13} />Effort · {EFFORT_LABEL[p.effort]}</div>
            <div className="flex gap-1 px-1.5 pb-1.5 pt-1">
              {p.meta.efforts.map((e) => (
                <button key={e} type="button" onClick={() => p.onEffort(e)}
                  className={cx('flex-1 rounded-md border border-line2 min-h-9 text-[12px]', p.effort === e ? 'bg-fg text-bg' : 'bg-transparent text-soft')}>{EFFORT_LABEL[e]}</button>
              ))}
            </div>
          </div>
        </Floating>
      )}
      {panel === 'agents' && (
        <Floating title="Agent map" onClose={() => setPanel('none')}>
          <div className="overflow-y-auto p-1.5"><AgentMapPanel title={p.title} model={modelLabel} contextTokens={p.usage?.contextTokens} activity={activity} /></div>
        </Floating>
      )}
      {panel === 'mcp' && <Floating title="MCP servers" onClose={() => setPanel('none')} tall><McpPanel profileId={p.profileId} target={target} /></Floating>}
      {panel === 'slash-list' && (
        <Floating title="Slash commands" onClose={() => setPanel('none')} tall>
          <SlashList cmds={cmds} onPick={(n) => { setText(`/${n} `); setPanel('none'); taRef.current?.focus(); }} />
        </Floating>
      )}
      {panel === 'status' && (
        <Floating narrow title="Status" onClose={() => setPanel('none')}>
          <div className="p-3.5 pt-1 flex flex-col gap-2 text-[13px] overflow-y-auto">
            <StatusRow k="CloudCC" v={`v${status.version}`} />
            <StatusRow k="Model" v={`${modelLabel} · ${EFFORT_LABEL[p.effort]} effort`} />
            <StatusRow k="Mode" v={mode.label} />
            {profileLabel && <StatusRow k="Claude profile" v={profileLabel} />}
            <StatusRow k="Context" v={p.usage?.contextWindow ? `${(p.usage.contextTokens / 1000).toFixed(1)}k of ${Math.round(p.usage.contextWindow / 1000)}k tokens (${Math.round((p.usage.contextTokens / p.usage.contextWindow) * 100)}%)` : 'Measured after the next reply.'} />
            {p.usage?.costUsd !== undefined && <StatusRow k="Session cost" v={`$${p.usage.costUsd.toFixed(2)}`} />}
            {p.cwd && <StatusRow k="Folder" v={<span className="font-mono text-[12px] break-all">{p.cwd}</span>} />}
          </div>
        </Floating>
      )}

      {mobile ? (
        <div className="flex flex-col gap-2" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files); }}>
          <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-0.5">{modeBtn}{modelBtn}{agentBtn}</div>
          {attachList}
          <div className="flex items-end gap-1.5 bg-surface border border-line2 rounded-[24px] px-1.5 py-1.5 focus-within:border-line3">
            <button type="button" aria-label="Attach file or image" onClick={() => fileRef.current?.click()} className="w-10 h-10 rounded-full bg-transparent border-0 text-muted inline-flex items-center justify-center shrink-0"><Paperclip size={19} /></button>
            {textarea}
            {sendBtn}
          </div>
        </div>
      ) : (
        <div className="bg-surface border border-line2 rounded-2xl p-3 flex flex-col gap-2.5 focus-within:border-line3"
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files); }}>
          {attachList}
          {textarea}
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Attach file or image" title="Attach file or image" onClick={() => fileRef.current?.click()}
              className="shrink-0 w-9 h-9 rounded-lg border border-line2 bg-transparent text-soft hover:text-fg inline-flex items-center justify-center"><Paperclip size={16} /></button>
            {agentBtn}
            {modelBtn}
            <span className="flex-1" />
            {modeBtn}
            {sendBtn}
          </div>
        </div>
      )}
    </div>
  );
}

function Floating({ children, title, onClose, narrow, tall }: { children: React.ReactNode; title?: string; onClose?: () => void; narrow?: boolean; tall?: boolean }) {
  return (
    <div className={cx('absolute bottom-full mb-2 left-0 z-30 bg-panel border border-line2 rounded-xl shadow-[0_18px_48px_rgba(0,0,0,.45)] flex flex-col overflow-hidden',
      narrow ? 'w-[min(380px,100%)]' : 'w-[min(600px,100%)]', tall ? 'max-h-[min(560px,70dvh)]' : 'max-h-[min(480px,60dvh)]')}>
      {title && (
        <div className="flex items-center gap-2 px-3.5 pt-3 pb-2 shrink-0">
          <span className="flex-1 font-semibold text-[15px]">{title}</span>
          {onClose && <button type="button" aria-label="Close" onClick={onClose} className="w-8 h-8 rounded-md bg-transparent border-0 text-muted hover:text-fg inline-flex items-center justify-center"><X size={16} /></button>}
        </div>
      )}
      {children}
    </div>
  );
}

function EffortDots({ value, efforts, onChange }: { value: EffortLevel; efforts?: EffortLevel[]; onChange: (e: EffortLevel) => void }) {
  const list = efforts ?? ['low', 'medium', 'high', 'xhigh', 'max'];
  const idx = list.indexOf(value);
  return (
    <span className="inline-flex items-center gap-1.5 bg-bg border border-line2 rounded-full px-2 py-1.5">
      {list.map((e, i) => (
        <button key={e} type="button" aria-label={EFFORT_LABEL[e]} title={EFFORT_LABEL[e]} onMouseDown={(ev) => { ev.preventDefault(); ev.stopPropagation(); onChange(e); }}
          className={cx('rounded-full border-0 p-0', i === idx ? 'w-3 h-3 bg-fg' : 'w-1.5 h-1.5', i < idx ? 'bg-accent' : i > idx ? 'bg-line3' : '')} />
      ))}
    </span>
  );
}

function StatusRow({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex gap-3"><span className="w-[110px] shrink-0 text-muted">{k}</span><span className="flex-1 min-w-0 text-fg break-words">{v}</span></div>;
}

const SCOPE_LABEL: Record<string, string> = { user: 'User', project: 'Project', local: 'Local', claudeai: 'claude.ai', plugin: 'Plugins', dynamic: 'Session', managed: 'Managed', enterprise: 'Enterprise', agent: 'Agents' };
const STATUS_UI: Record<McpServerInfo['status'], { label: string; cls: string }> = {
  connected: { label: 'Connected', cls: 'text-ok' },
  'needs-auth': { label: 'Needs sign-in', cls: 'text-accent' },
  failed: { label: 'Failed', cls: 'text-del' },
  pending: { label: 'Connecting…', cls: 'text-muted' },
  disabled: { label: 'Disabled', cls: 'text-dim' },
};

function McpPanel({ profileId, target }: { profileId?: string; target: { projectId?: string; cwd?: string } }) {
  const [list, setList] = useState<McpServerInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const load = () => { setList(null); setError(null); api.get<McpServerInfo[]>('/api/mcp' + qs({ profileId, ...target })).then(setList).catch((e) => setError(errMsg(e))); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [profileId, target.projectId, target.cwd]);
  const shown = (list ?? []).filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));
  const groups = new Map<string, McpServerInfo[]>();
  for (const s of shown) groups.set(s.scope, [...(groups.get(s.scope) ?? []), s]);
  return (
    <>
      <div className="px-3.5 pb-2 shrink-0">
        <label className="flex items-center gap-2 bg-bg border border-line2 rounded-lg px-2.5 min-h-9 text-muted focus-within:border-accent">
          <Search size={14} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter servers…" className="flex-1 min-w-0 bg-transparent border-0 outline-none focus-visible:outline-none text-fg text-[13px]" />
        </label>
      </div>
      <div className="overflow-y-auto px-1.5 pb-2">
        {!list && !error && <div className="flex items-center gap-2 px-3 py-4 text-[13px] text-muted"><Spinner size={14} />Asking Claude Code…</div>}
        {error && <div className="px-3 py-3 text-[13px] text-del">{error}</div>}
        {list && list.length === 0 && <div className="px-3 py-4 text-[13px] text-muted">No MCP servers are configured for this folder.</div>}
        {[...groups.entries()].map(([scope, servers]) => (
          <div key={scope} className="mb-1">
            <div className="px-2.5 pt-2 pb-1 text-[12.5px] font-semibold text-soft">{SCOPE_LABEL[scope] ?? scope} ({servers.length})</div>
            {servers.map((s) => {
              const k = scope + s.name;
              return (
                <div key={k}>
                  <button type="button" onClick={() => setOpen(open === k ? null : k)}
                    className="w-full flex items-center gap-2.5 px-2.5 min-h-9 rounded-lg bg-transparent border-0 text-left text-[13.5px] text-fg hover:bg-hover">
                    <span className="flex-1 truncate">{s.name}</span>
                    <span className={cx('inline-flex items-center gap-1.5 text-[12.5px]', STATUS_UI[s.status].cls)}>
                      {s.status === 'connected' && <span className="w-1.5 h-1.5 rounded-full bg-ok" />}{STATUS_UI[s.status].label}
                    </span>
                    <ChevronRight size={14} className={cx('text-dim transition-transform', open === k && 'rotate-90')} />
                  </button>
                  {open === k && (
                    <div className="mx-2.5 mb-1.5 px-3 py-2 rounded-lg bg-sunken border border-line text-[12.5px] text-muted flex flex-col gap-1">
                      {s.version && <span>Version {s.version}</span>}
                      {s.tools !== undefined && <span>{s.tools} tool{s.tools === 1 ? '' : 's'}</span>}
                      {s.error && <span className="text-del break-words">{s.error}</span>}
                      {s.status === 'needs-auth' && <span>Sign in from a terminal: run <span className="font-mono text-soft">claude</span>, then <span className="font-mono text-soft">/mcp</span>.</span>}
                      {s.status === 'connected' && !s.version && s.tools === undefined && <span>Ready to use in this session.</span>}
                      {s.status === 'pending' && <span>Still connecting. Refresh in a moment.</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 px-3.5 py-2 border-t border-line text-[12px] text-dim shrink-0">
        <span className="flex-1">Add servers with <span className="font-mono text-soft">claude mcp add</span> in a terminal.</span>
        <button type="button" onClick={load} className="bg-transparent border-0 text-soft hover:text-fg text-[12px]">Refresh</button>
      </div>
    </>
  );
}

function SlashList({ cmds, onPick }: { cmds: CommandInfo[] | null; onPick: (name: string) => void }) {
  const [q, setQ] = useState('');
  const shown = (cmds ?? []).filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.description.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="px-3.5 pb-2 shrink-0">
        <label className="flex items-center gap-2 bg-bg border border-line2 rounded-lg px-2.5 min-h-9 text-muted focus-within:border-accent">
          <Search size={14} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter commands…" className="flex-1 min-w-0 bg-transparent border-0 outline-none focus-visible:outline-none text-fg text-[13px]" />
        </label>
      </div>
      <div className="overflow-y-auto px-1.5 pb-2">
        {!cmds && <div className="flex items-center gap-2 px-3 py-4 text-[13px] text-muted"><Spinner size={14} />Loading…</div>}
        {cmds && shown.length === 0 && <div className="px-3 py-4 text-[13px] text-muted">No commands found.</div>}
        {shown.map((c) => (
          <button key={c.name} type="button" onClick={() => onPick(c.name)} className="w-full flex items-baseline gap-3 px-2.5 py-2 rounded-lg bg-transparent border-0 text-left hover:bg-hover">
            <span className="font-mono text-[13px] text-accent shrink-0">/{c.name}</span>
            <span className="text-[12.5px] text-muted line-clamp-2 min-w-0">{c.description}</span>
          </button>
        ))}
      </div>
    </>
  );
}
