import fs from 'node:fs';
import type { Block, ChatMessage } from '../shared/api.js';
import { cleanUserText } from './indexer.js';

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
        if (t) out.push({ type: 'text', text: t });
        break;
      }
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
        out.push({ type: 'image', mediaType: b.source?.media_type ?? 'image/png', data: b.source?.type === 'base64' && b.source.data?.length < 2_000_000 ? b.source.data : undefined });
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
