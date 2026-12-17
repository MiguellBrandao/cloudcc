import { useEffect, useRef, useState } from 'react';
import { ArrowUp, AtSign, Brain, ChevronDown, File as FileIcon, Hand, Image as ImageIcon, ListTodo, Paperclip, Pencil, Slash, Square, X, Zap } from 'lucide-react';
import type { Attachment, EffortLevel, FileEntry, MetaResponse, PermissionMode } from '@shared/api';
import { api, qs } from '../../lib/api';
import { fileToBase64 } from '../../lib/format';
import { cx } from '../ui';
import { useIsMobile } from '../../lib/useMedia';

export const MODE_ORDER: PermissionMode[] = ['auto', 'plan', 'acceptEdits', 'default'];
const MODE_UI: Record<string, { label: string; icon: React.ReactNode; cls: string }> = {
  auto: { label: 'Auto', icon: <Zap size={15} />, cls: 'bg-accent-bg border-accent text-accent' },
  plan: { label: 'Plan', icon: <ListTodo size={15} />, cls: 'bg-info-bg border-info text-info' },
  acceptEdits: { label: 'Accept edits', icon: <Pencil size={15} />, cls: 'bg-ok-bg border-ok text-ok' },
  default: { label: 'Manual', icon: <Hand size={15} />, cls: 'bg-transparent border-line2 text-soft' },
  bypassPermissions: { label: 'Bypass', icon: <Zap size={15} />, cls: 'bg-danger-bg border-danger text-danger' },
};
const EFFORT_LABEL: Record<EffortLevel, string> = { low: 'Low', medium: 'Medium', high: 'High', xhigh: 'X-High', max: 'Max' };

const FALLBACK_COMMANDS = [
  { name: 'compact', description: 'Summarize the conversation' },
  { name: 'clear', description: 'Start fresh' },
  { name: 'review', description: 'Review the current changes' },
  { name: 'init', description: 'Create CLAUDE.md' },
  { name: 'cost', description: 'Tokens and cost' },
];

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
  usage?: { contextTokens: number; contextWindow: number };
  projectId?: string | null;
  onSend: (text: string, attachments: Attachment[]) => void;
  onStop: () => void;
}

export function Composer(p: ComposerProps) {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [menu, setMenu] = useState<'none' | 'slash' | 'mention' | 'model'>('none');
  const [mentionItems, setMentionItems] = useState<FileEntry[]>([]);
  const [sel, setSel] = useState(0);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const commands = (p.meta?.commands?.length ? p.meta.commands : FALLBACK_COMMANDS);
  const slashQuery = /^\/(\S*)$/.exec(text)?.[1];
  const mentionMatch = /(?:^|\s)@([^\s@]*)$/.exec(text);
  const filteredCommands = slashQuery !== undefined ? commands.filter((c) => c.name.toLowerCase().startsWith(slashQuery.toLowerCase())).slice(0, 8) : [];

  useEffect(() => {
    if (slashQuery !== undefined) { setMenu('slash'); setSel(0); return; }
    if (mentionMatch && p.projectId) { setMenu('mention'); setSel(0); return; }
    setMenu((m) => (m === 'slash' || m === 'mention' ? 'none' : m));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const mentionQuery = mentionMatch?.[1] ?? '';
  useEffect(() => {
    if (menu !== 'mention' || !p.projectId) return;
    const dir = mentionQuery.includes('/') ? mentionQuery.slice(0, mentionQuery.lastIndexOf('/')) : '';
    const needle = mentionQuery.slice(mentionQuery.lastIndexOf('/') + 1).toLowerCase();
    const t = setTimeout(() => {
      api.get<{ entries: FileEntry[] }>('/api/files/list' + qs({ root: p.projectId!, path: dir }))
        .then((r) => setMentionItems(r.entries.filter((e) => e.name.toLowerCase().includes(needle)).slice(0, 8))).catch(() => setMentionItems([]));
    }, 120);
    return () => clearTimeout(t);
  }, [menu, mentionQuery, p.projectId]);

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

  const submit = () => {
    const t = text.trim();
    if ((!t && !attachments.length) || p.disabled) return;
    p.onSend(t, attachments);
    setText('');
    setAttachments([]);
    setMenu('none');
  };

  const pickCommand = (name: string) => { setText(`/${name} `); setMenu('none'); taRef.current?.focus(); };
  const pickMention = (e: FileEntry) => {
    const replacement = e.type === 'dir' ? `@${e.path}/` : `@${e.path} `;
    setText((t) => t.replace(/@([^\s@]*)$/, replacement));
    if (e.type !== 'dir') setMenu('none');
    taRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const items = menu === 'slash' ? filteredCommands.length : menu === 'mention' ? mentionItems.length : 0;
    if (items > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => (s + 1) % items); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => (s - 1 + items) % items); return; }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
        e.preventDefault();
        if (menu === 'slash') pickCommand(filteredCommands[sel].name); else pickMention(mentionItems[sel]);
        return;
      }
      if (e.key === 'Escape') { setMenu('none'); return; }
    }
    if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); cycle(); return; }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
  };

  const cycle = () => {
    const i = MODE_ORDER.indexOf(p.mode);
    p.onMode(MODE_ORDER[(i + 1) % MODE_ORDER.length]);
  };

  const mode = MODE_UI[p.mode] ?? MODE_UI.default;
  const modelLabel = p.meta?.models.find((m) => m.value === p.model)?.label ?? p.model.replace(/^claude-/, '');
  const pct = p.usage && p.usage.contextWindow ? Math.min(100, Math.round((p.usage.contextTokens / p.usage.contextWindow) * 100)) : 0;
  const circ = 2 * Math.PI * 14;
  const mobile = useIsMobile();

  return (
    <div className="relative">
      {menu === 'slash' && filteredCommands.length > 0 && (
        <Popover className="left-0 w-[min(380px,100%)]">
          {filteredCommands.map((c, i) => (
            <button key={c.name} type="button" onMouseDown={(e) => { e.preventDefault(); pickCommand(c.name); }}
              className={cx('w-full flex gap-3 text-left px-2.5 min-h-9 items-center rounded-lg border-0', i === sel ? 'bg-raised' : 'bg-transparent hover:bg-hover')}>
              <span className="font-mono text-accent w-[96px] shrink-0 truncate">/{c.name}</span><span className="text-soft truncate">{c.description}</span>
            </button>
          ))}
        </Popover>
      )}
      {menu === 'mention' && mentionItems.length > 0 && (
        <Popover className="left-0 w-[min(420px,100%)]">
          {mentionItems.map((e, i) => (
            <button key={e.path} type="button" onMouseDown={(ev) => { ev.preventDefault(); pickMention(e); }}
              className={cx('w-full flex gap-2.5 text-left px-2.5 min-h-9 items-center rounded-lg border-0 font-mono text-[13px]', i === sel ? 'bg-raised text-fg' : 'bg-transparent text-soft hover:bg-hover')}>
              <FileIcon size={14} className="text-dim shrink-0" /><span className="truncate">{e.path}{e.type === 'dir' ? '/' : ''}</span>
            </button>
          ))}
        </Popover>
      )}
      {menu === 'model' && p.meta && (
        <Popover className="right-0 w-[min(310px,100%)]">
          {p.meta.models.map((m) => (
            <button key={m.value} type="button" onClick={() => p.onModel(m.value)}
              className={cx('w-full flex justify-between gap-2.5 px-2.5 min-h-[38px] items-center rounded-lg border-0 text-fg text-[14px]', p.model === m.value ? 'bg-raised' : 'bg-transparent hover:bg-hover')}>
              <span>{m.label}</span><span className="text-muted text-[12px]">{m.note}</span>
            </button>
          ))}
          <div className="border-t border-line mt-1.5 px-2.5 pt-2.5 pb-1 text-[12px] text-muted flex items-center gap-1.5"><Brain size={13} />Reasoning effort</div>
          <div className="flex gap-1 px-1.5 pb-1.5 pt-1">
            {p.meta.efforts.map((e) => (
              <button key={e} type="button" onClick={() => p.onEffort(e)}
                className={cx('flex-1 rounded-md border border-line2 min-h-8 text-[12px]', p.effort === e ? 'bg-fg text-bg' : 'bg-transparent text-soft')}>{EFFORT_LABEL[e]}</button>
            ))}
          </div>
        </Popover>
      )}

      <input ref={fileRef} type="file" multiple hidden onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ''; }} />
      {mobile ? (
        // Phone: settings as chips on top, then a single rounded input with attach and send.
        <div className="flex flex-col gap-2" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files); }}>
          <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-0.5">
            <button type="button" onClick={cycle} title="Change mode" className={cx('shrink-0 inline-flex items-center gap-1.5 h-10 rounded-full px-3.5 border text-[14px]', mode.cls)}>{mode.icon}{mode.label}</button>
            <button type="button" onClick={() => setMenu((m) => (m === 'model' ? 'none' : 'model'))} aria-expanded={menu === 'model'}
              className="shrink-0 inline-flex items-center gap-1.5 h-10 rounded-full px-3.5 border border-line2 bg-transparent text-fg text-[14px]">
              {modelLabel}<span className="text-muted">· {EFFORT_LABEL[p.effort]}</span><ChevronDown size={14} />
            </button>
            <span title="Context used" className="shrink-0 inline-flex items-center gap-1.5 h-10 rounded-full px-3.5 border border-line2 text-muted text-[14px] font-mono"><Brain size={15} />{pct}%</span>
            {p.running && <button type="button" onClick={p.onStop} className="shrink-0 inline-flex items-center gap-1.5 h-10 rounded-full px-3.5 border border-line2 bg-transparent text-fg text-[14px]"><Square size={12} fill="currentColor" />Stop</button>}
          </div>
          {attachments.length > 0 && (
            <div className="flex gap-1.5 flex-wrap">
              {attachments.map((a, i) => (
                <span key={i} className="inline-flex gap-1.5 items-center text-[12px] text-soft bg-raised rounded-md pl-2 pr-1 py-1 max-w-[240px]">
                  {a.mediaType.startsWith('image/') ? <ImageIcon size={12} /> : <Paperclip size={12} />}<span className="truncate">{a.name}</span>
                  <button type="button" aria-label={`Remove ${a.name}`} onClick={() => setAttachments((l) => l.filter((_, j) => j !== i))} className="w-5 h-5 inline-flex items-center justify-center bg-transparent border-0 text-dim hover:text-fg"><X size={12} /></button>
                </span>
              ))}
            </div>
          )}
          <div className="flex items-end gap-1.5 bg-surface border border-line2 rounded-[24px] pl-1.5 pr-1.5 py-1.5 focus-within:border-line3">
            <button type="button" aria-label="Attach file or image" onClick={() => fileRef.current?.click()} className="w-10 h-10 rounded-full bg-transparent border-0 text-muted inline-flex items-center justify-center shrink-0"><Paperclip size={19} /></button>
            <label htmlFor="composer" className="sr-only">Message</label>
            <textarea id="composer" ref={taRef} rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown}
              onPaste={(e) => { const files = Array.from(e.clipboardData.files); if (files.length) { e.preventDefault(); void addFiles(files); } }}
              placeholder={p.disabled ? 'Connecting…' : 'Message or / command…'}
              className="flex-1 min-w-0 bg-transparent border-0 resize-none text-fg text-[16px] outline-none focus-visible:outline-none leading-normal py-2 placeholder:text-dim" />
            <button type="button" aria-label="Send" onClick={submit} disabled={p.disabled || (!text.trim() && !attachments.length)}
              className="w-10 h-10 rounded-full bg-accent text-bg border-0 inline-flex items-center justify-center shrink-0"><ArrowUp size={19} /></button>
          </div>
        </div>
      ) : (
      <div className="bg-surface border border-line2 rounded-2xl p-3 flex flex-col gap-2.5 focus-within:border-line3"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files); }}>
        {attachments.length > 0 && (
          <div className="flex gap-1.5 flex-wrap">
            {attachments.map((a, i) => (
              <span key={i} className="inline-flex gap-1.5 items-center text-[12px] text-soft bg-raised rounded-md pl-2 pr-1 py-1 max-w-[240px]">
                {a.mediaType.startsWith('image/') ? <ImageIcon size={12} /> : <Paperclip size={12} />}<span className="truncate">{a.name}</span>
                <button type="button" aria-label={`Remove ${a.name}`} onClick={() => setAttachments((l) => l.filter((_, j) => j !== i))} className="w-5 h-5 inline-flex items-center justify-center bg-transparent border-0 text-dim hover:text-fg"><X size={12} /></button>
              </span>
            ))}
          </div>
        )}
        <label htmlFor="composer" className="sr-only">Message</label>
        <textarea id="composer" ref={taRef} rows={2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown}
          onPaste={(e) => { const files = Array.from(e.clipboardData.files); if (files.length) { e.preventDefault(); void addFiles(files); } }}
          placeholder={p.disabled ? 'Connecting…' : 'Ask Claude… / for commands, @ for files'}
          className="bg-transparent border-0 resize-none text-fg text-[15px] outline-none leading-relaxed placeholder:text-dim" />
        <div className="flex flex-wrap items-center gap-1.5">
          <ToolBtn label="Attach file or image" onClick={() => fileRef.current?.click()}><Paperclip size={16} /></ToolBtn>
          {p.projectId && <ToolBtn label="Mention a file" onClick={() => { setText((t) => (t && !t.endsWith(' ') ? t + ' @' : t + '@')); taRef.current?.focus(); }}><AtSign size={16} /></ToolBtn>}
          <ToolBtn label="Commands" active={menu === 'slash'} onClick={() => { setText((t) => (t.startsWith('/') ? t : '/')); taRef.current?.focus(); }}><Slash size={16} /></ToolBtn>
          <button type="button" onClick={cycle} title="Change mode (Shift+Tab)" className={cx('inline-flex items-center gap-1.5 h-9 rounded-lg px-2.5 border text-[13px]', mode.cls)}>
            {mode.icon}{mode.label}
          </button>
          <span className="flex-1" />
          <div className="inline-flex items-center gap-1.5 ml-auto">
          <span title={p.usage ? `${p.usage.contextTokens.toLocaleString()} / ${p.usage.contextWindow.toLocaleString()} tokens of context` : 'Context used'}
            className="inline-flex items-center gap-1.5 font-mono text-[12px] text-muted">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 36 36"><circle cx="18" cy="18" r="14" fill="none" stroke="var(--color-line2)" strokeWidth="5" />
              <circle cx="18" cy="18" r="14" fill="none" stroke="var(--color-accent)" strokeWidth="5" strokeDasharray={`${(pct / 100) * circ} ${circ}`} transform="rotate(-90 18 18)" /></svg>
            <span className="max-[899px]:hidden">{p.usage ? `${Math.round(p.usage.contextTokens / 1000)}k / ${Math.round(p.usage.contextWindow / 1000)}k` : 'Context'}</span>
          </span>
          <button type="button" onClick={() => setMenu((m) => (m === 'model' ? 'none' : 'model'))} aria-expanded={menu === 'model'}
            className="inline-flex items-center gap-1.5 h-9 rounded-lg px-2.5 border border-line2 bg-transparent text-fg text-[13px]">
            {modelLabel}<span className="text-muted max-[899px]:hidden">· {EFFORT_LABEL[p.effort]}</span><ChevronDown size={14} />
          </button>
          {p.running ? (
            <button type="button" aria-label="Stop" title="Stop (interrupt)" onClick={p.onStop} className="w-10 h-10 rounded-[10px] bg-fg text-bg border-0 inline-flex items-center justify-center"><Square size={14} fill="currentColor" /></button>
          ) : null}
          <button type="button" aria-label="Send" onClick={submit} disabled={p.disabled || (!text.trim() && !attachments.length)}
            className="w-10 h-10 rounded-[10px] bg-accent text-bg border-0 inline-flex items-center justify-center"><ArrowUp size={18} /></button>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

function Popover({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx('absolute bottom-full mb-2 z-20 bg-surface border border-line2 rounded-xl p-1.5 shadow-[0_16px_40px_rgba(0,0,0,.5)] text-[14px] max-h-[320px] overflow-y-auto', className)}>{children}</div>;
}

function ToolBtn({ label, onClick, children, active }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className={cx('w-9 h-9 rounded-lg border border-line2 text-soft inline-flex items-center justify-center', active ? 'bg-raised' : 'bg-transparent hover:text-fg')}>{children}</button>;
}
