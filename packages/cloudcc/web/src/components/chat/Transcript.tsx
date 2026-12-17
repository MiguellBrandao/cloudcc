import { shortPath } from '../../lib/format';
import { useState } from 'react';
import {
  Brain, Check, ChevronDown, ChevronRight, CircleStop, FilePlus, FileText, Globe, ListTodo, Pencil, Search, ShieldAlert, ShieldCheck, Sparkles, Terminal, TriangleAlert, Wrench,
} from 'lucide-react';
import type { Block, ChatMessage } from '@shared/api';
import { Markdown } from '../../lib/markdown';
import type { PendingPermission } from '../../lib/useChatSocket';
import { cx } from '../ui';

type ToolResult = Extract<Block, { type: 'tool_result' }>;

const str = (v: unknown) => (typeof v === 'string' ? v : v === undefined || v === null ? '' : JSON.stringify(v));

function toolIcon(name: string) {
  const n = name.toLowerCase();
  if (n === 'read' || n === 'notebookread') return <FileText size={14} />;
  if (n === 'write') return <FilePlus size={14} />;
  if (n.includes('edit')) return <Pencil size={14} />;
  if (n === 'bash' || n === 'bashoutput' || n === 'killshell') return <Terminal size={14} />;
  if (n === 'grep' || n === 'glob' || n === 'ls') return <Search size={14} />;
  if (n.startsWith('web')) return <Globe size={14} />;
  if (n === 'task' || n === 'agent') return <Sparkles size={14} />;
  if (n === 'todowrite') return <ListTodo size={14} />;
  return <Wrench size={14} />;
}

// Paths in tool cards are shown relative to the session folder (set by the session page).
let baseDir = '';
export function setToolBaseDir(dir: string | undefined) {
  baseDir = (dir ?? '').replace(/\/+$/, '');
}
function rel(p: string): string {
  if (baseDir && p.startsWith(baseDir + '/')) return p.slice(baseDir.length + 1);
  if (baseDir && p === baseDir) return '.';
  return shortPath(p);
}

export function toolSummary(name: string, input: Record<string, unknown>): string {
  const n = name.toLowerCase();
  const p = rel(str(input.file_path || input.notebook_path || input.path));
  if (n === 'bash') return str(input.command);
  if (n === 'grep') return `${str(input.pattern)}${input.path ? ` in ${rel(str(input.path))}` : ''}`;
  if (n === 'glob') return str(input.pattern);
  if (n === 'webfetch') return str(input.url);
  if (n === 'websearch') return str(input.query);
  if (n === 'task' || n === 'agent') return str(input.description || input.prompt).slice(0, 120);
  if (n === 'todowrite') return `${Array.isArray(input.todos) ? input.todos.length : 0} items`;
  if (p) return p;
  const first = Object.values(input).find((v) => typeof v === 'string');
  return first ? String(first).slice(0, 120) : '';
}

function lineCount(s: string) { return s ? s.split('\n').length : 0; }

function EditDiff({ input }: { input: Record<string, unknown> }) {
  const edits: { old_string?: unknown; new_string?: unknown }[] = Array.isArray(input.edits) ? (input.edits as never[]) : [{ old_string: input.old_string, new_string: input.new_string }];
  return (
    <div className="bg-deep py-2 overflow-x-auto whitespace-pre font-mono text-[12px] leading-[1.7]">
      {edits.map((e, i) => (
        <div key={i}>
          {str(e.old_string).split('\n').filter((_, idx, a) => !(idx === a.length - 1 && a[idx] === '')).map((l, j) => <div key={'o' + j} className="px-3.5 bg-danger-bg text-del">− {l}</div>)}
          {str(e.new_string).split('\n').filter((_, idx, a) => !(idx === a.length - 1 && a[idx] === '')).map((l, j) => <div key={'n' + j} className="px-3.5 bg-ok-bg text-add">+ {l}</div>)}
        </div>
      ))}
    </div>
  );
}

function ToolCard({ block, result }: { block: Extract<Block, { type: 'tool_use' }>; result?: ToolResult }) {
  const isEdit = /edit/i.test(block.name) && (block.input.old_string !== undefined || Array.isArray(block.input.edits));
  const isTodo = block.name === 'TodoWrite' && Array.isArray(block.input.todos);
  const [open, setOpen] = useState(isEdit || isTodo);
  const summary = toolSummary(block.name, block.input);
  const added = isEdit ? (Array.isArray(block.input.edits) ? (block.input.edits as { new_string?: string }[]).reduce((a, e) => a + lineCount(str(e.new_string)), 0) : lineCount(str(block.input.new_string))) : 0;
  const removed = isEdit ? (Array.isArray(block.input.edits) ? (block.input.edits as { old_string?: string }[]).reduce((a, e) => a + lineCount(str(e.old_string)), 0) : lineCount(str(block.input.old_string))) : 0;
  const pending = !result;
  const blocked = !!result?.isError && DENIED.test(result.content);
  return (
    <div className="border border-line rounded-xl overflow-hidden font-mono text-[12px]">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="w-full flex items-center gap-2.5 px-3.5 min-h-[38px] bg-surface text-soft text-left border-0">
        <span className={cx('inline-flex shrink-0', blocked ? 'text-accent' : result?.isError ? 'text-danger' : pending ? 'text-accent animate-pulse' : 'text-ok')}>
          {blocked ? <ShieldAlert size={14} /> : result?.isError ? <TriangleAlert size={14} /> : pending ? toolIcon(block.name) : <Check size={14} />}
        </span>
        <span className="text-fg shrink-0">{block.name}</span>
        <span className="text-dim truncate min-w-0 flex-1">{summary}</span>
        {blocked && <span className="shrink-0 font-sans text-[11px] text-accent border border-accent-line rounded px-1.5">Blocked</span>}
        {isEdit && <span className="shrink-0 whitespace-nowrap"><span className="text-ok">+{added}</span> <span className="text-danger">−{removed}</span></span>}
        {open ? <ChevronDown size={14} className="shrink-0 text-dim" /> : <ChevronRight size={14} className="shrink-0 text-dim" />}
      </button>
      {open && (
        <div className="border-t border-line">
          {isEdit ? <EditDiff input={block.input} /> : isTodo ? (
            <ul className="list-none m-0 px-3.5 py-2.5 flex flex-col gap-1.5 font-sans text-[13px]">
              {(block.input.todos as { content?: string; status?: string }[]).map((t, i) => (
                <li key={i} className={cx('flex gap-2 items-start', t.status === 'completed' ? 'text-dim line-through' : t.status === 'in_progress' ? 'text-fg' : 'text-soft')}>
                  <span className={cx('mt-0.5 w-3.5 h-3.5 rounded border shrink-0 inline-flex items-center justify-center', t.status === 'completed' ? 'border-ok text-ok' : t.status === 'in_progress' ? 'border-accent' : 'border-line3')}>{t.status === 'completed' && <Check size={10} />}</span>{t.content}
                </li>
              ))}
            </ul>
          ) : block.name === 'Bash' ? (
            <div className="px-3.5 py-2 bg-deep text-fg whitespace-pre-wrap break-all">$ {str(block.input.command)}</div>
          ) : (
            <pre className="m-0 px-3.5 py-2 bg-deep text-soft whitespace-pre-wrap break-all max-h-[240px] overflow-auto">{JSON.stringify(block.input, null, 2)}</pre>
          )}
          {result && result.content && (
            <pre className={cx('m-0 px-3.5 py-2 border-t border-line whitespace-pre-wrap break-all max-h-[320px] overflow-auto', result.isError ? 'text-del bg-danger-bg' : 'text-muted bg-sunken')}>
              {result.content.length > 8000 ? result.content.slice(0, 8000) + '\n… (truncated)' : result.content}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

function cleanUserText(t: string): string | null {
  const s = t.trim();
  if (!s) return null;
  if (/^<(system-reminder|local-command-stdout|local-command-caveat)>/.test(s)) return null;
  const cmd = /<command-name>([^<]+)<\/command-name>/.exec(s);
  if (cmd) {
    const args = /<command-args>([^<]*)<\/command-args>/.exec(s)?.[1] ?? '';
    return `${cmd[1].startsWith('/') ? '' : '/'}${cmd[1]} ${args}`.trim();
  }
  return s.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim() || null;
}

function NoticeLine({ tone, text }: { tone: 'info' | 'warn' | 'error'; text: string }) {
  const color = tone === 'error' ? 'text-del' : tone === 'warn' ? 'text-accent' : 'text-muted';
  const Icon = tone === 'error' ? TriangleAlert : tone === 'warn' ? ShieldAlert : CircleStop;
  return (
    <div role="status" className={cx('flex items-start gap-2 text-[13px] leading-snug pl-1', color)}>
      <span className="text-dim font-mono select-none">⎿</span><Icon size={14} className="mt-0.5 shrink-0" /><span className="whitespace-pre-wrap break-words min-w-0">{text}</span>
    </div>
  );
}

const DENIED = /denied|doesn't want|does not want|rejected|Interrupted by the user|blocked/i;

export function MessageList({ messages, streamingId }: { messages: ChatMessage[]; streamingId?: string }) {
  const results = new Map<string, ToolResult>();
  for (const m of messages) for (const b of m.blocks) if (b.type === 'tool_result') results.set(b.toolUseId, b);

  return (
    <>
      {messages.map((m) => {
        if (m.role === 'system') {
          const notices = m.blocks.filter((b): b is Extract<Block, { type: 'notice' }> => b.type === 'notice');
          if (notices.length) return notices.map((n, i) => <NoticeLine key={m.id + i} tone={n.tone} text={n.text} />);
          const t = m.blocks.map((b) => (b.type === 'text' ? b.text : '')).join(' ').trim();
          return t ? <div key={m.id} className="text-center text-[12px] text-dim">{t}</div> : null;
        }
        if (m.role === 'user') {
          const raw = m.blocks.filter((b): b is Extract<Block, { type: 'text' }> => b.type === 'text').map((b) => b.text.trim()).join(' ');
          if (/^\[Request interrupted by user/.test(raw)) return <NoticeLine key={m.id} tone="info" text="Interrupted. Tell Claude what to do instead." />;
          const texts = m.blocks.filter((b): b is Extract<Block, { type: 'text' }> => b.type === 'text').map((b) => cleanUserText(b.text)).filter(Boolean) as string[];
          const imgs = m.blocks.filter((b): b is Extract<Block, { type: 'image' }> => b.type === 'image');
          if (!texts.length && !imgs.length) return null;
          return (
            <div key={m.id} className="self-end max-w-[85%] bg-raised rounded-[14px] px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
              {imgs.length > 0 && <div className="flex flex-wrap gap-2 mb-2">{imgs.map((im, i) => im.data
                ? <img key={i} src={`data:${im.mediaType};base64,${im.data}`} alt="Attached image" className="max-h-40 rounded-lg" />
                : <span key={i} className="text-[12px] text-muted font-mono">[image]</span>)}</div>}
              {texts.join('\n')}
            </div>
          );
        }
        return (
          <div key={m.id} className="flex flex-col gap-3 text-[15px] leading-relaxed min-w-0">
            {m.blocks.map((b, i) => {
              if (b.type === 'text') return b.text.trim() ? <Markdown key={i} text={b.text} /> : null;
              if (b.type === 'thinking') return b.text.trim() ? <Thinking key={i} text={b.text} live={streamingId === m.id && i === m.blocks.length - 1} /> : null;
              if (b.type === 'tool_use') return <ToolCard key={b.id} block={b} result={results.get(b.id)} />;
              return null;
            })}
          </div>
        );
      })}
    </>
  );
}

function Thinking({ text, live }: { text: string; live?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="text-[13px] text-muted">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="bg-transparent border-0 p-0 text-muted inline-flex items-center gap-1.5 hover:text-soft">
        <Brain size={14} className={live ? 'animate-pulse text-accent' : ''} />{live ? 'Thinking…' : 'Thought process'}{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
      </button>
      {open && <div className="pl-5 pt-2 whitespace-pre-wrap leading-relaxed">{text}</div>}
    </div>
  );
}

export function PermissionCard({ req, onRespond }: { req: PendingPermission; onRespond: (decision: 'allow' | 'allow_always' | 'deny', message?: string) => void }) {
  const [denying, setDenying] = useState(false);
  const [msg, setMsg] = useState('');
  const isBash = req.toolName === 'Bash';
  const detail = isBash ? str(req.input.command) : toolSummary(req.toolName, req.input);
  const alwaysLabel = isBash ? `Always allow "${str(req.input.command).split(/\s+/).slice(0, 2).join(' ')}"` : `Always allow ${req.toolName}`;
  return (
    <div className="border border-accent bg-accent-bg rounded-xl px-4 py-3.5 flex flex-col gap-2.5" role="group" aria-label="Permission request">
      <div className="flex items-center gap-2 text-[14px] font-semibold"><ShieldCheck size={16} className="text-accent" />
        {isBash ? 'Claude wants to run a command' : `Claude wants to use ${req.toolName}`}</div>
      {req.reason && <div className="text-[13px] text-muted">{req.reason}</div>}
      {detail && <div className="font-mono text-[13px] bg-deep rounded-lg px-3 py-2.5 overflow-x-auto whitespace-pre-wrap break-all">{detail}</div>}
      {/edit/i.test(req.toolName) && req.input.old_string !== undefined && <div className="rounded-lg overflow-hidden border border-line"><EditDiff input={req.input} /></div>}
      {!denying ? (
        <div className="grid grid-cols-2 min-[900px]:flex min-[900px]:flex-wrap gap-2">
          <button type="button" onClick={() => onRespond('allow')} className="bg-fg text-bg border-0 rounded-[10px] px-4 min-h-12 min-[900px]:min-h-10 text-[15px] min-[900px]:text-[14px] font-semibold">Allow</button>
          <button type="button" onClick={() => setDenying(true)} className="min-[900px]:order-last bg-transparent text-fg min-[900px]:text-soft border border-line2 rounded-[10px] px-4 min-h-12 min-[900px]:min-h-10 text-[15px] min-[900px]:text-[14px]">Deny</button>
          <button type="button" onClick={() => onRespond('allow_always')} className="col-span-2 bg-transparent text-soft min-[900px]:text-fg border border-line2 rounded-[10px] px-4 min-h-10 text-[14px] max-w-full truncate">{alwaysLabel}</button>
        </div>
      ) : (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); onRespond('deny', msg.trim() || undefined); }}>
          <input value={msg} onChange={(e) => setMsg(e.target.value)} autoFocus placeholder="Tell Claude what to do instead (optional)"
            className="flex-1 min-w-[200px] bg-bg border border-line2 rounded-lg px-3 min-h-10 text-fg text-[14px] outline-none focus:border-accent" />
          <button type="submit" className="bg-transparent text-fg border border-line2 rounded-lg px-4 min-h-10 text-[14px]">Deny</button>
          <button type="button" onClick={() => setDenying(false)} className="bg-transparent text-muted border-0 px-2 min-h-10 text-[14px]">Cancel</button>
        </form>
      )}
    </div>
  );
}
