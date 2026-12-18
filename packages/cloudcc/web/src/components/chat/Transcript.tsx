import { formatNumber, shortPath } from '../../lib/format';
import { useLayoutEffect, useRef, useState } from 'react';
import {
  Brain, Check, ChevronDown, ChevronRight, CircleStop, File as FileIcon, Image as ImageIcon, Pencil, ShieldAlert, ShieldCheck, Terminal, TriangleAlert,
} from 'lucide-react';
import type { Block, ChatMessage } from '@shared/api';
import { Markdown } from '../../lib/markdown';
import { openImages, type LightboxImage } from '../LocalFile';
import { AgentDot, agentElapsed, fmtDuration, useAgents, useNow } from './AgentMap';
import type { PendingPermission } from '../../lib/useChatSocket';
import { cx } from '../ui';
import { Trans, useTranslation } from 'react-i18next';
import i18n from '../../i18n';
import { noticeText, taskLineText } from '../../i18n/server';

type ToolResult = Extract<Block, { type: 'tool_result' }>;

const str = (v: unknown) => (typeof v === 'string' ? v : v === undefined || v === null ? '' : JSON.stringify(v));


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
  if (n === 'grep') return input.path ? i18n.t('chat:tool.patternIn', { pattern: str(input.pattern), path: rel(str(input.path)) }) : str(input.pattern);
  if (n === 'glob') return str(input.pattern);
  if (n === 'webfetch') return str(input.url);
  if (n === 'websearch') return str(input.query);
  if (n === 'task' || n === 'agent') return str(input.description || input.prompt).slice(0, 120);
  if (n === 'todowrite') return i18n.t('chat:tool.items', { count: Array.isArray(input.todos) ? input.todos.length : 0 });
  if (p) return p;
  const first = Object.values(input).find((v) => typeof v === 'string');
  return first ? String(first).slice(0, 120) : '';
}

function lineCount(s: string) { return s ? s.split('\n').length : 0; }

function EditDiff({ input }: { input: Record<string, unknown> }) {
  const edits: { old_string?: unknown; new_string?: unknown }[] = Array.isArray(input.edits) ? (input.edits as never[]) : [{ old_string: input.old_string, new_string: input.new_string ?? input.content }];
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
  if (block.name === 'Agent' || block.name === 'Task') return <AgentCard block={block} result={result} />;
  return <PlainToolCard block={block} result={result} />;
}

const PROMPT_LINES = 6;

/** An Agent / Task call, like the VS Code extension: state dot, "Agent" and the description, live activity or duration. */
function AgentCard({ block, result }: { block: Extract<Block, { type: 'tool_use' }>; result?: ToolResult }) {
  const { t } = useTranslation(['chat', 'common']);
  const [open, setOpen] = useState(false);
  const [fullPrompt, setFullPrompt] = useState(false);
  const info = useAgents().byId.get(block.id);
  const async = !!result && /^Async agent launched/.test(result.content.trim());
  // before the server answers: a result that is not a background launch means it is done
  const state = info?.state ?? (result && !async ? (result.isError ? 'failed' : 'finished') : 'running');
  const now = useNow(state === 'running' && !!info);
  const description = str(block.input.description) || str(block.input.prompt).split('\n')[0].slice(0, 80) || t('agent.subAgent');
  const prompt = str(block.input.prompt);
  const lines = prompt ? prompt.split('\n') : [];
  const shownPrompt = fullPrompt || lines.length <= PROMPT_LINES ? prompt : lines.slice(0, PROMPT_LINES).join('\n');
  const report = info?.report ?? (result && !async ? result.content : '');
  const right = state === 'running' ? (info?.activity ?? (async ? t('agent.background') : t('agent.starting'))) : info ? fmtDuration(agentElapsed(info, now)) : '';
  return (
    <div className="text-[13.5px] min-w-0">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={ROW}>
        <span className="w-[15px] inline-flex justify-center shrink-0"><AgentDot state={state} className="!w-2 !h-2 ring-[3px] ring-bg bg-clip-padding" /></span>
        <span className="shrink-0 text-muted">{t('agent.label')}</span>
        <span className="font-semibold text-fg truncate min-w-0">{description}</span>
        <span className={cx('flex-1 min-w-0 truncate text-right text-[12px]', state === 'running' ? 'text-muted font-mono' : state === 'finished' ? 'text-dim tabular-nums' : 'text-del')} title={right}>
          {state === 'failed' ? t('tool.failed') : state === 'stopped' ? (right ? t('agent.stoppedAfter', { time: right }) : t('agent.stopped')) : right}
        </span>
        <ChevronRight size={14} className={cx('shrink-0 text-dim transition-transform', open ? 'rotate-90' : 'opacity-0 group-hover:opacity-100')} />
      </button>
      {open && (
        <div className={BODY}>
          {prompt && (
            <div className="px-3 py-2.5">
              <div className={LABEL}>{t('agent.prompt')}</div>
              <div className="whitespace-pre-wrap break-words text-soft text-[13px] leading-relaxed max-h-[360px] overflow-y-auto">{shownPrompt}</div>
              {lines.length > PROMPT_LINES && <MoreBtn open={fullPrompt} more={lines.length - PROMPT_LINES} onClick={() => setFullPrompt((v) => !v)} />}
            </div>
          )}
          <div className="px-3 py-2.5 border-t border-line">
            <div className={LABEL}>{info?.report ? t('agent.report') : t('agent.result')}</div>
            {report
              ? <div className="max-h-[420px] overflow-y-auto text-[13.5px]"><Markdown text={report.length > 20000 ? report.slice(0, 20000) + '\n\n' + t('tool.truncated') : report} /></div>
              : <div className="text-[13px] text-dim">{state === 'running' ? t('agent.stillWorking') : t('agent.noReport')}</div>}
            {info && (info.tokens || info.toolUses !== undefined) && (
              <div className="mt-2 text-[12px] text-dim">{[info.subagentType, info.toolUses !== undefined ? t('agent.toolUses', { count: info.toolUses }) : '', info.tokens ? t('agent.tokens', { value: formatNumber(info.tokens / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }) : ''].filter(Boolean).join(' · ')}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// One look for every tool call, like the VS Code extension: a quiet row with a status dot, the tool name and
// what it does; the details open in a light block underneath.
const ROW = 'group w-full flex items-center gap-2 min-h-[24px] bg-transparent border-0 p-0 text-left text-soft';
const BODY = 'ml-[23px] mt-2 rounded-lg border border-line bg-sunken overflow-hidden';
const LABEL = 'text-[10.5px] uppercase tracking-[.08em] text-dim mb-1 font-sans';

function MoreBtn({ open, more, onClick }: { open: boolean; more: number; onClick: () => void }) {
  const { t } = useTranslation(['chat', 'common']);
  return (
    <button type="button" onClick={onClick} className="mt-1 p-0 border-0 bg-transparent text-[12px] font-sans text-muted hover:text-fg">
      {open ? t('common:actions.showLess') : t('tool.moreLines', { count: more })}
    </button>
  );
}

/** Text clamped to a few visual lines (wrapped lines count too) with a "more" toggle. */
function Clamp({ text, lines, className }: { text: string; lines: number; className?: string }) {
  const { t } = useTranslation(['chat', 'common']);
  const [full, setFull] = useState(false);
  const [over, setOver] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const all = text.split('\n');
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !full) setOver(el.scrollHeight > el.clientHeight + 2);
  }, [text, full]);
  const hidden = all.length - lines;
  return (
    <>
      <div ref={ref} className={cx('whitespace-pre-wrap break-all', className, full ? 'max-h-[420px] overflow-y-auto' : 'overflow-hidden')}
        style={full ? undefined : { maxHeight: `${lines * 1.625}em` }}>{text}</div>
      {(over || full) && (
        <button type="button" onClick={() => setFull((v) => !v)} className="mt-1 p-0 border-0 bg-transparent text-[12px] font-sans text-muted hover:text-fg">
          {full ? t('common:actions.showLess') : hidden > 0 ? t('tool.moreLines', { count: hidden }) : t('common:actions.showMore')}
        </button>
      )}
    </>
  );
}

function PlainToolCard({ block, result }: { block: Extract<Block, { type: 'tool_use' }>; result?: ToolResult }) {
  const isEdit = /edit/i.test(block.name) && (block.input.old_string !== undefined || Array.isArray(block.input.edits));
  const isTodo = block.name === 'TodoWrite' && Array.isArray(block.input.todos);
  const { t } = useTranslation(['chat', 'common']);
  const isBash = block.name === 'Bash';
  const filePath = str(block.input.file_path || block.input.notebook_path);
  const isFile = !!filePath && !isEdit;
  const [open, setOpen] = useState(isTodo);
  const summary = toolSummary(block.name, block.input);
  const firstQuestion = block.name === 'AskUserQuestion' && Array.isArray(block.input.questions) ? str((block.input.questions as { question?: string }[])[0]?.question) : '';
  const description = isBash ? str(block.input.description) : firstQuestion;
  const added = isEdit ? (Array.isArray(block.input.edits) ? (block.input.edits as { new_string?: string }[]).reduce((a, e) => a + lineCount(str(e.new_string)), 0) : lineCount(str(block.input.new_string))) : 0;
  const removed = isEdit ? (Array.isArray(block.input.edits) ? (block.input.edits as { old_string?: string }[]).reduce((a, e) => a + lineCount(str(e.old_string)), 0) : lineCount(str(block.input.old_string))) : 0;
  const pending = !result;
  const blocked = !!result?.isError && DENIED.test(result.content);
  const failed = !!result?.isError && !blocked;
  const name = block.name === 'AskUserQuestion' ? t('tool.question') : block.name.startsWith('mcp__') ? block.name.split('__').slice(-1)[0] : block.name;
  const output = result?.content ? (result.content.length > 8000 ? result.content.slice(0, 8000) + '\n' + t('tool.truncated') : result.content) : '';
  // Bash shows its command and output straight away, like the VS Code extension; other tools open on click
  const showBody = isBash || open;
  const file = isFile ? splitPath(rel(filePath)) : null;
  return (
    <div className="text-[14px] min-w-0">
      <button type="button" onClick={() => !isBash && setOpen((v) => !v)} aria-expanded={showBody} className={cx(ROW, isBash && 'cursor-default')} title={block.name}>
        <span className="w-[15px] inline-flex justify-center shrink-0">
          <span className={cx('w-2 h-2 rounded-full ring-[3px] ring-bg', blocked ? 'bg-accent' : failed ? 'bg-del' : pending ? 'border-2 border-accent bg-bg animate-pulse' : 'bg-ok')} />
        </span>
        <span className="shrink-0 text-muted">{name}</span>
        {description ? <span className="font-semibold text-fg truncate min-w-0">{description}</span>
          : file ? <span className="truncate min-w-0"><span className="text-info">{file.name}</span>{file.dir && <span className="text-dim text-[12.5px] ml-2">{file.dir}</span>}</span>
            : <span className="font-mono text-[12.5px] text-soft truncate min-w-0">{summary}</span>}
        <span className="flex-1" />
        {blocked && <span className="shrink-0 text-[11.5px] text-accent bg-accent-bg rounded-md px-2 py-0.5">{t('tool.blocked')}</span>}
        {failed && <span className="shrink-0 text-[11.5px] text-del bg-danger-bg rounded-md px-2 py-0.5">{t('tool.failed')}</span>}
        {isEdit && <span className="shrink-0 whitespace-nowrap font-mono text-[12px]"><span className="text-ok">+{added}</span> <span className="text-danger">−{removed}</span></span>}
        {!isBash && <ChevronRight size={14} className={cx('shrink-0 text-dim transition-transform', open ? 'rotate-90' : 'opacity-0 group-hover:opacity-100')} />}
      </button>
      {showBody && (
        <div className={cx(BODY, 'font-mono text-[12.5px]')}>
          {isEdit ? <EditDiff input={block.input} /> : isTodo ? (
            <ul className="list-none m-0 px-3 py-2.5 flex flex-col gap-1.5 font-sans text-[13px]">
              {(block.input.todos as { content?: string; status?: string }[]).map((t, i) => (
                <li key={i} className={cx('flex gap-2 items-start', t.status === 'completed' ? 'text-dim line-through' : t.status === 'in_progress' ? 'text-fg' : 'text-soft')}>
                  <span className={cx('mt-0.5 w-3.5 h-3.5 rounded border shrink-0 inline-flex items-center justify-center', t.status === 'completed' ? 'border-ok text-ok' : t.status === 'in_progress' ? 'border-accent' : 'border-line3')}>{t.status === 'completed' && <Check size={10} />}</span>{t.content}
                </li>
              ))}
            </ul>
          ) : isBash ? (
            <div className="px-3.5 py-2.5 text-fg leading-relaxed"><Clamp text={'$ ' + str(block.input.command)} lines={3} /></div>
          ) : (
            <div className="px-3.5 py-2.5 text-soft leading-relaxed"><Clamp text={inputText(block.input)} lines={6} /></div>
          )}
          {output && !isTodo && (
            <div className={cx('px-3.5 py-2.5 border-t border-line leading-relaxed', result?.isError ? 'text-del' : 'text-muted')}>
              <Clamp text={output} lines={isBash ? 5 : 8} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function splitPath(p: string) {
  const i = p.lastIndexOf('/');
  return i < 0 ? { name: p, dir: '' } : { name: p.slice(i + 1), dir: p.slice(0, i) };
}

/** Tool input as "key: value" lines, short values first. */
function inputText(input: Record<string, unknown>) {
  return Object.entries(input).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join('\n');
}

function cleanUserText(t: string): string | null {
  const s = t.trim();
  if (!s) return null;
  if (/^<(system-reminder|local-command-stdout|local-command-caveat|task-notification)>/.test(s)) return null;
  if (/^(Another Claude session sent a message:\s*)?<agent-message[\s>]/.test(s)) return null;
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

type TurnItem = { key: string; kind: 'text' | 'thinking' | 'tool' | 'notice'; node: React.ReactNode };

export function MessageList({ messages, streamingId }: { messages: ChatMessage[]; streamingId?: string }) {
  const results = new Map<string, ToolResult>();
  for (const m of messages) for (const b of m.blocks) if (b.type === 'tool_result') results.set(b.toolUseId, b);

  // Claude's side of the conversation is grouped into turns (everything between two user messages) and drawn as one
  // timeline, like the VS Code extension: a dot per step and a line that runs from the first step to the answer.
  const out: React.ReactNode[] = [];
  let turn: TurnItem[] = [];
  const flush = () => { if (turn.length) out.push(<Timeline key={'t-' + turn[0].key} items={turn} />); turn = []; };

  for (const m of messages) {
    if (m.role === 'system') {
      const notices = m.blocks.filter((b): b is Extract<Block, { type: 'notice' }> => b.type === 'notice');
      if (notices.length) { notices.forEach((n, i) => turn.push({ key: m.id + i, kind: 'notice', node: <NoticeLine tone={n.tone} text={noticeText(n)} /> })); continue; }
      const lines = m.blocks.map((b) => (b.type !== 'text' ? '' : b.task ? taskLineText(b.task, b.text.trim()) : b.text.trim())).filter(Boolean);
      if (lines.length) turn.push({ key: m.id, kind: 'notice', node: (
        <div className="flex flex-col gap-0.5">
          {lines.map((t, i) => <div key={i} className="flex items-center gap-2 text-[12.5px] text-dim pl-1"><span className="font-mono select-none">⎿</span><span className="truncate min-w-0">{t}</span></div>)}
        </div>
      ) });
      continue;
    }
    if (m.role === 'user') {
      const raw = m.blocks.filter((b): b is Extract<Block, { type: 'text' }> => b.type === 'text').map((b) => b.text.trim()).join(' ');
      if (/^\[Request interrupted by user/.test(raw)) { turn.push({ key: m.id, kind: 'notice', node: <NoticeLine tone="info" text={i18n.t('chat:notice.interrupted')} /> }); continue; }
      const texts = m.blocks.filter((b): b is Extract<Block, { type: 'text' }> => b.type === 'text').map((b) => cleanUserText(b.text)).filter(Boolean) as string[];
      const imgs = m.blocks.filter((b): b is Extract<Block, { type: 'image' }> => b.type === 'image');
      const files = m.blocks.filter((b): b is Extract<Block, { type: 'file' }> => b.type === 'file');
      if (!texts.length && !imgs.length && !files.length) continue;
      flush();
      out.push(
        <div key={m.id} className="self-end max-w-[85%] bg-raised rounded-[14px] px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
          {texts.join('\n')}
          {(imgs.length > 0 || files.length > 0) && <AttachmentChips imgs={imgs} files={files} spaced={texts.length > 0} />}
        </div>,
      );
      continue;
    }
    m.blocks.forEach((b, i) => {
      const key = m.id + ':' + i;
      if (b.type === 'text' && b.text.trim()) turn.push({ key, kind: 'text', node: <div className="text-[15px] leading-relaxed min-w-0"><Markdown text={b.text} /></div> });
      else if (b.type === 'thinking' && b.text.trim()) turn.push({ key, kind: 'thinking', node: <Thinking text={b.text} live={streamingId === m.id && i === m.blocks.length - 1} /> });
      else if (b.type === 'tool_use') turn.push({ key: b.id, kind: 'tool', node: <ToolCard block={b} result={results.get(b.id)} /> });
    });
  }
  flush();
  return <>{out}</>;
}

// vertical centre of each kind's first line, where its dot sits
const DOT_Y: Record<TurnItem['kind'], number> = { text: 12, thinking: 10, tool: 12, notice: 9 };

function Timeline({ items }: { items: TurnItem[] }) {
  return (
    <div className="relative flex flex-col min-w-0">
      {items.length > 1 && <span aria-hidden className="absolute left-[7px] top-0 bottom-0 w-px bg-line2" />}
      {items.map((it, i) => {
        const y = DOT_Y[it.kind];
        const prev = items[i - 1];
        const gap = i === 0 ? 0 : it.kind === 'notice' || prev.kind === 'notice' ? 8 : 16;
        return (
          <div key={it.key} className="relative min-w-0" style={{ marginTop: gap }}>
            {/* the line starts at the first dot and stops at the last one */}
            {i === 0 && <span aria-hidden className="absolute left-0 top-0 w-[15px] bg-bg" style={{ height: y }} />}
            {i === items.length - 1 && <span aria-hidden className="absolute left-0 bottom-0 w-[15px] bg-bg" style={{ top: y }} />}
            {(it.kind === 'text' || it.kind === 'thinking') && (
              <span aria-hidden className="absolute left-[4px] w-[7px] h-[7px] rounded-full bg-muted ring-[3px] ring-bg z-[1]" style={{ top: y - 3.5 }} />
            )}
            <div className={cx('relative min-w-0', it.kind !== 'tool' && 'pl-[23px]')}>{it.node}</div>
          </div>
        );
      })}
    </div>
  );
}

/** Only raster images become data: URLs in the page (see LocalFile's openFullSize). */
const SAFE_IMAGE = /^image\/(png|jpeg|gif|webp)$/;

/** Attachments of a user message as small chips, like VS Code: "Image 1", "Image 2", then the files. */
function AttachmentChips({ imgs, files, spaced }: { imgs: Extract<Block, { type: 'image' }>[]; files: Extract<Block, { type: 'file' }>[]; spaced: boolean }) {
  const { t } = useTranslation(['chat', 'common']);
  const viewable: LightboxImage[] = [];
  const idx = imgs.map((im, i) => (im.data && SAFE_IMAGE.test(im.mediaType) ? viewable.push({ src: `data:${im.mediaType};base64,${im.data}`, name: t('attachment.image', { n: i + 1 }) }) - 1 : -1));
  const chip = 'inline-flex items-center gap-1.5 h-7 max-w-[240px] rounded-lg border border-line2 bg-surface text-soft text-[12.5px] whitespace-nowrap';
  return (
    <div className={cx('flex flex-wrap gap-1.5', spaced && 'mt-2.5')}>
      {imgs.map((im, i) => (idx[i] >= 0 ? (
        <button key={'i' + i} type="button" onClick={() => openImages(viewable, idx[i])} title={t('attachment.image', { n: i + 1 })}
          className={cx(chip, 'pl-[3px] pr-2.5 hover:border-line3 hover:bg-hover cursor-zoom-in')}>
          <img src={viewable[idx[i]].src} alt="" className="w-5 h-5 rounded-[5px] object-cover bg-deep" />{t('attachment.image', { n: i + 1 })}
        </button>
      ) : (
        <span key={'i' + i} className={cx(chip, 'px-2.5 text-muted')} title={t('attachment.tooLarge')}><ImageIcon size={14} />{t('attachment.image', { n: i + 1 })}</span>
      )))}
      {files.map((f, i) => (
        <span key={'f' + i} className={cx(chip, 'px-2.5')} title={f.name}><FileIcon size={14} className="shrink-0 text-muted" /><span className="truncate">{f.name}</span></span>
      ))}
    </div>
  );
}

function Thinking({ text, live }: { text: string; live?: boolean }) {
  const { t } = useTranslation(['chat', 'common']);
  const [open, setOpen] = useState(false);
  return (
    <div className="text-[13px] text-muted">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="bg-transparent border-0 p-0 text-muted inline-flex items-center gap-1.5 hover:text-soft">
        <Brain size={14} className={live ? 'animate-pulse text-accent' : ''} />{live ? t('transcript.thinking') : t('transcript.thoughtProcess')}{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
      </button>
      {open && <div className="pl-5 pt-2 whitespace-pre-wrap leading-relaxed">{text}</div>}
    </div>
  );
}

/** "Bash(npm test:*)" -> "npm test" commands; "Edit" -> Edit; falls back to the command's first word. */
function alwaysText(req: PendingPermission): React.ReactNode {
  const rule = req.always?.split(', ')[0];
  const m = rule && /^(\w+)\((.+)\)$/.exec(rule);
  if (m && m[1] === 'Bash') return <Trans ns="chat" i18nKey={m[2].endsWith(':*') ? 'permission.alwaysCommands' : 'permission.alwaysCommand'} values={{ cmd: m[2].replace(/:\*$/, '') }} components={{ code: <code className="font-mono text-[12.5px]" /> }} />;
  if (m) return <Trans ns="chat" i18nKey="permission.alwaysToolPath" values={{ tool: m[1], path: shortPath(m[2]) }} components={{ code: <code className="font-mono text-[12.5px]" /> }} />;
  if (rule) return i18n.t('chat:permission.alwaysRule', { rule });
  if (req.toolName === 'Bash') {
    const first = str(req.input.command).replace(/^(\s*\w+=('[^']*'|"[^"]*"|\S*)\s+)+/, '').trim().split(/\s+/)[0];
    return first ? <Trans ns="chat" i18nKey="permission.alwaysCommands" values={{ cmd: first.slice(0, 24) }} components={{ code: <code className="font-mono text-[12.5px]" /> }} /> : i18n.t('chat:permission.always');
  }
  return i18n.t('chat:permission.alwaysRule', { rule: req.toolName });
}

const PREVIEW_LINES = 12;

export function PermissionCard({ req, onRespond }: { req: PendingPermission; onRespond: (decision: 'allow' | 'allow_always' | 'deny', message?: string) => void }) {
  const { t } = useTranslation(['chat', 'common']);
  const [denying, setDenying] = useState(false);
  const [msg, setMsg] = useState('');
  const [full, setFull] = useState(false);
  const isBash = req.toolName === 'Bash';
  const isEdit = /edit|write/i.test(req.toolName) && (req.input.old_string !== undefined || req.input.content !== undefined);
  const detail = isBash ? str(req.input.command) : isEdit ? '' : toolSummary(req.toolName, req.input);
  const lines = detail.split('\n');
  const long = lines.length > PREVIEW_LINES;
  const shown = long && !full ? lines.slice(0, PREVIEW_LINES).join('\n') : detail;
  const file = str(req.input.file_path);
  const title = isBash ? t('permission.runCommand')
    : isEdit ? <Trans ns="chat" i18nKey={req.input.old_string !== undefined ? 'permission.editFile' : 'permission.writeFile'} values={{ path: shortPath(file) }} components={{ path: <span className="font-mono text-[13.5px]" /> }} />
      : t('permission.useTool', { tool: req.toolName });
  const what = isBash ? str(req.input.description) : '';
  return (
    <div className="rounded-xl border border-line2 bg-surface overflow-hidden shadow-[0_8px_28px_rgba(0,0,0,.25)]" role="group" aria-label={t('permission.label')}>
      <div className="h-[3px] bg-accent" />
      <div className="px-4 pt-3.5 pb-3 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 w-8 h-8 rounded-lg bg-accent-bg text-accent inline-flex items-center justify-center shrink-0">{isBash ? <Terminal size={16} /> : isEdit ? <Pencil size={15} /> : <ShieldCheck size={16} />}</span>
          <div className="flex-1 min-w-0">
            <div className="text-[14.5px] font-semibold text-fg leading-snug">{title}</div>
            {(what || req.reason) && <div className="text-[13px] text-muted mt-0.5">{what || req.reason}</div>}
          </div>
          <span className="shrink-0 text-[11.5px] font-mono text-dim border border-line2 rounded-md px-1.5 py-0.5 max-[520px]:hidden">{req.toolName}</span>
        </div>
        {what && req.reason && <div className="flex items-start gap-2 text-[12.5px] text-accent/90 -mt-1"><ShieldAlert size={14} className="mt-px shrink-0" />{req.reason}</div>}
        {detail && (
          <div className="rounded-lg bg-deep border border-line overflow-hidden">
            <pre className="m-0 px-3 py-2.5 font-mono text-[12.5px] leading-relaxed text-fg overflow-x-auto whitespace-pre-wrap break-words max-h-[360px] overflow-y-auto">
              {isBash && <span className="text-accent select-none">$ </span>}{shown}
            </pre>
            {long && (
              <button type="button" onClick={() => setFull((v) => !v)} className="w-full border-0 border-t border-line bg-transparent text-[12px] text-muted hover:text-fg py-1.5">
                {full ? t('common:actions.showLess') : t('permission.showAllLines', { count: lines.length })}
              </button>
            )}
          </div>
        )}
        {isEdit && <div className="rounded-lg overflow-hidden border border-line max-h-[360px] overflow-y-auto"><EditDiff input={req.input} /></div>}
        {!denying ? (
          <div className="flex flex-wrap gap-2 max-[899px]:grid max-[899px]:grid-cols-2">
            <button type="button" onClick={() => onRespond('allow')}
              className="bg-accent text-white border-0 rounded-[10px] px-5 min-h-10 max-[899px]:min-h-12 text-[14px] font-semibold hover:brightness-110">{t('permission.allow')}</button>
            <button type="button" onClick={() => setDenying(true)}
              className="min-[900px]:order-last min-[900px]:ml-auto bg-transparent text-soft hover:text-fg border border-line2 rounded-[10px] px-4 min-h-10 max-[899px]:min-h-12 text-[14px]">{t('permission.deny')}</button>
            <button type="button" onClick={() => onRespond('allow_always')}
              className="max-[899px]:col-span-2 bg-raised text-fg border-0 rounded-[10px] px-4 min-h-10 text-[13.5px] max-w-full truncate hover:bg-hover">{alwaysText(req)}</button>
          </div>
        ) : (
          <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); onRespond('deny', msg.trim() || undefined); }}>
            <input value={msg} onChange={(e) => setMsg(e.target.value)} autoFocus placeholder={t('permission.denyPlaceholder')}
              className="flex-1 min-w-[200px] bg-bg border border-line2 rounded-lg px-3 min-h-10 text-fg text-[14px] outline-none focus:border-accent" />
            <button type="submit" className="bg-transparent text-fg border border-line2 rounded-lg px-4 min-h-10 text-[14px]">{t('permission.deny')}</button>
            <button type="button" onClick={() => setDenying(false)} className="bg-transparent text-muted border-0 px-2 min-h-10 text-[14px]">{t('common:actions.cancel')}</button>
          </form>
        )}
      </div>
    </div>
  );
}
