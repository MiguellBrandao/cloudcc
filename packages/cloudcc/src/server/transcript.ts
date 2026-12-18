import fs from 'node:fs';
import type { Block, ChatMessage, TaskLine } from '../shared/api.js';
import { cleanUserText } from './indexer.js';
import { parseTaskNotifications } from './agents.js';

function fmtDuration(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/** Text the harness injects as a user turn (background task results, messages from sub-agents): not typed by the user. */
function harnessText(t: string): 'notification' | 'hidden' | undefined {
  const s = t.trim();
  if (/^<task-notification>[\s\S]*<\/task-notification>$/.test(s)) return 'notification';
  if (/^(Another Claude session sent a message:\s*)?<agent-message[\s>]/.test(s)) return 'hidden';
  if (/^(<system-reminder>[\s\S]*?<\/system-reminder>\s*)+$/.test(s)) return 'hidden';
  return undefined;
}

/** One quiet line for a finished background task: Agent “X” finished · 1m 47s */
export function notificationLine(n: { summary?: string; status?: string; durationMs?: number }): string {
  let line = (n.summary ?? (n.status ? `Background task ${n.status}` : 'Background task finished')).replace(/^Agent "(.+)"/, 'Agent “$1”').replace(/^Background command "(.+?)"/, 'Background command “$1”');
  if (n.durationMs) line += ` · ${fmtDuration(n.durationMs)}`;
  return line;
}

/** The same line as data, so the web app can show it in the user's language. */
export function notificationTask(n: { summary?: string; status?: string; durationMs?: number }): TaskLine {
  const m = /^(Agent|Background command) "(.+?)" (\w+)$/.exec(n.summary ?? '');
  const status = m?.[3] ?? n.status ?? 'completed';
  const out: TaskLine = { kind: m ? (m[1] === 'Agent' ? 'agent' : 'command') : 'task', status: status === 'finished' ? 'completed' : status };
  if (m) out.label = m[2];
  if (n.durationMs) out.durationMs = n.durationMs;
  return out;
}

/** Message id of a notification line: the same whether it came live (task_notification) or from the transcript file. */
export function notificationId(n: { taskId?: string; status?: string; durationMs?: number }) {
  return `task-${n.taskId}-${n.status ?? 'completed'}-${n.durationMs ?? ''}`;
}

function notificationBlocks(text: string): Block[] {
  return parseTaskNotifications(text).map((n) => {
    const task = notificationTask(n);
    // a summary CloudCC cannot read as "<kind> "<label>" <status>" keeps its English text
    return task.kind === 'task' && n.summary ? { type: 'text', text: notificationLine(n) } : { type: 'text', text: notificationLine(n), task };
  });
}

function toolResultText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((c) => {
        if (c?.type === 'text') return c.text as string;
        if (c?.type === 'image') return '[image]';
        return '';
      })
      .filter(Boolean)
      .join('\n');
  }
  return content == null ? '' : JSON.stringify(content);
}

const MAX_RESULT = 20_000;

/** Converts Anthropic API content into our Block list. */
export function blocksFrom(content: unknown, role: 'user' | 'assistant'): Block[] {
  if (typeof content === 'string') {
    const t = role === 'user' ? cleanUserText(content) : content;
    return t ? [{ type: 'text', text: t }] : [];
  }
  if (!Array.isArray(content)) return [];
  const out: Block[] = [];
  for (const b of content) {
    if (!b || typeof b !== 'object') continue;
    switch (b.type) {
      case 'text': {
        const t = role === 'user' ? cleanUserText(b.text ?? '') : (b.text ?? '');
        // a text file the app attached inline (see contentFor in live.ts)
        const att = role === 'user' ? /^Attached file: (.+)\n\n```/.exec(t) : null;
        if (att) out.push({ type: 'file', name: att[1] });
        else if (t) out.push({ type: 'text', text: t });
        break;
      }
      case 'document':
        if (role === 'user') out.push({ type: 'file', name: String(b.title ?? 'Document'), mediaType: b.source?.media_type });
        break;
      case 'thinking':
        if (b.thinking) out.push({ type: 'thinking', text: b.thinking });
        break;
      case 'tool_use':
        out.push({ type: 'tool_use', id: b.id, name: b.name, input: (b.input ?? {}) as Record<string, unknown> });
        break;
      case 'tool_result': {
        let text = toolResultText(b.content);
        if (text.length > MAX_RESULT) text = `${text.slice(0, MAX_RESULT)}\n… (${text.length - MAX_RESULT} more characters)`;
        out.push({ type: 'tool_result', toolUseId: b.tool_use_id, content: text, isError: !!b.is_error });
        break;
      }
      case 'image':
      {
        // only raster types reach the page as data: an "image" of another type (SVG, HTML) could run script there
        const mt = b.source?.media_type ?? 'image/png';
        const safe = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(mt);
        out.push({ type: 'image', mediaType: safe ? mt : 'image/png', data: safe && b.source?.type === 'base64' && b.source.data?.length < 2_000_000 ? b.source.data : undefined });
      }
        break;
    }
  }
  return out;
}

/** Reads a Claude Code transcript (.jsonl) into ordered chat messages. Assistant chunks that share an API message id are merged. */
export function readTranscript(file: string): ChatMessage[] {
  const out: ChatMessage[] = [];
  const byApiId = new Map<string, ChatMessage>();
  let raw = '';
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    return out;
  }
  for (const line of raw.split('\n')) {
    if (!line || line[0] !== '{') continue;
    let d: Record<string, any>;
    try {
      d = JSON.parse(line);
    } catch {
      continue;
    }
    if (d.isSidechain) continue;
    const ts = d.timestamp ? Date.parse(d.timestamp) : 0;
    if (d.type === 'user') {
      if (d.isMeta) continue;
      const raw = typeof d.message?.content === 'string' ? d.message.content
        : Array.isArray(d.message?.content) && d.message.content.every((b: any) => b?.type === 'text') ? d.message.content.map((b: any) => b.text ?? '').join('\n') : '';
      const kind = d.origin?.kind === 'task-notification' ? 'notification' : raw ? harnessText(raw) : undefined;
      if (kind === 'hidden') continue;
      if (kind === 'notification') {
        const lines = notificationBlocks(raw);
        const one = parseTaskNotifications(raw);
        const id = one.length === 1 && one[0].taskId ? notificationId(one[0]) : d.uuid ?? `n${out.length}`;
        if (lines.length && !out.some((m) => m.id === id)) out.push({ id, role: 'system', blocks: lines, ts });
        continue;
      }
      const blocks = blocksFrom(d.message?.content, 'user');
      if (!blocks.length) continue;
      out.push({ id: d.uuid ?? `u${out.length}`, role: 'user', blocks, ts });
    } else if (d.type === 'assistant') {
      const apiId: string = d.message?.id ?? d.uuid;
      const blocks = blocksFrom(d.message?.content, 'assistant');
      const existing = byApiId.get(apiId);
      if (existing) {
        existing.blocks.push(...blocks);
        continue;
      }
      const msg: ChatMessage = { id: apiId, role: 'assistant', blocks, ts, model: d.message?.model };
      byApiId.set(apiId, msg);
      out.push(msg);
    }
  }
  return out.filter((m) => m.blocks.length > 0);
}
