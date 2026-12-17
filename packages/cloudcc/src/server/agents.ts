import fs from 'node:fs';
import path from 'node:path';
import type { SessionAgentsResponse, SubAgentInfo, SubAgentState } from '../shared/api.js';

// Sub-agents of a session, as the agent map of the Claude extension for VS Code shows them.
//
// Claude Code writes:
// - in the session transcript: the Agent/Task tool_use, its tool_result (for a background agent an
//   "Async agent launched" result with the agentId, right away), later a <task-notification> with the
//   final status and usage, and the agent's report as a hand-back message;
// - next to it, <sessionId>/subagents/agent-<agentId>.jsonl (the sub-agent's own transcript) and
//   agent-<agentId>.meta.json.
// Transcripts only grow, so each file is read incrementally: only the bytes added since the last poll.

/** Reads the complete lines a file gained since the last call. Starts over when the file shrank or was replaced. */
class LineTail {
  private offset = 0;
  private ino = 0;
  constructor(readonly file: string) {}
  /** returns false when the file was reset (the caller should rebuild its state from scratch) */
  read(onLine: (line: string) => void): boolean {
    let st: fs.Stats;
    try {
      st = fs.statSync(this.file);
    } catch {
      return true;
    }
    let fresh = true;
    if (st.size < this.offset || (this.ino && st.ino !== this.ino)) {
      this.offset = 0;
      fresh = false;
    }
    this.ino = st.ino;
    if (st.size === this.offset) return fresh;
    const fd = fs.openSync(this.file, 'r');
    try {
      const len = st.size - this.offset;
      const buf = Buffer.alloc(len);
      let got = 0;
      while (got < len) {
        const n = fs.readSync(fd, buf, got, len - got, this.offset + got);
        if (n <= 0) break;
        got += n;
      }
      const end = buf.lastIndexOf(0x0a, got - 1);
      if (end < 0) return fresh; // no complete line yet
      let start = 0;
      while (start <= end) {
        let nl = buf.indexOf(0x0a, start);
        if (nl < 0 || nl > end) nl = end;
        if (nl > start) onLine(buf.toString('utf8', start, nl));
        start = nl + 1;
      }
      this.offset += end + 1;
    } finally {
      fs.closeSync(fd);
    }
    return fresh;
  }
}

interface Notification { status: string; ts: number; tokens?: number; toolUses?: number; durationMs?: number }

interface Launch {
  toolUseId: string;
  description: string;
  subagentType?: string;
  background: boolean;
  ts: number;
  /** compaction epoch it was launched in */
  epoch: number;
  agentId?: string;
  /** a foreground agent's tool_result */
  result?: { ts: number; isError: boolean; tokens?: number; durationMs?: number; toolUses?: number; text: string };
  notif?: Notification;
  handbackTs?: number;
  report?: string;
}

interface MainState {
  tail: LineTail;
  epoch: number;
  launches: Map<string, Launch>;
  byAgent: Map<string, string>; // agentId -> toolUseId
  handbacks: Map<string, { ts: number; report?: string }>; // by agentId, may arrive before we know the mapping
  model?: string;
  contextTokens?: number;
}

interface SubState {
  tail: LineTail;
  firstTs?: number;
  lastTs?: number;
  tokens?: number;
  toolUses: number;
  lastTool?: { name: string; input: Record<string, unknown> };
}

const mains = new Map<string, MainState>();
const subs = new Map<string, SubState>();

const tsOf = (d: Record<string, any>) => (d.timestamp ? Date.parse(d.timestamp) : 0) || 0;

function usageTotal(u: any): number | undefined {
  if (!u || typeof u !== 'object') return undefined;
  const t = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.output_tokens ?? 0);
  return t || undefined;
}

const tag = (s: string, name: string) => new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(s)?.[1]?.trim();

/** All <task-notification> blocks in a piece of text. */
export function parseTaskNotifications(text: string) {
  const out: { taskId?: string; toolUseId?: string; status?: string; summary?: string; result?: string; tokens?: number; toolUses?: number; durationMs?: number }[] = [];
  for (const m of text.matchAll(/<task-notification>([\s\S]*?)<\/task-notification>/g)) {
    const b = m[1];
    const num = (n: string) => { const v = Number(tag(b, n)); return Number.isFinite(v) && tag(b, n) ? v : undefined; };
    out.push({ taskId: tag(b, 'task-id'), toolUseId: tag(b, 'tool-use-id'), status: tag(b, 'status'), summary: tag(b, 'summary'), result: tag(b, 'result'), tokens: num('subagent_tokens'), toolUses: num('tool_uses'), durationMs: num('duration_ms') });
  }
  return out;
}

function textOf(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((c) => (c?.type === 'text' ? String(c.text ?? '') : '')).join('\n');
  return '';
}

function onMainLine(st: MainState, line: string) {
  // cheap filter before parsing: most lines are plain chatter
  if (!(line.includes('compact_boundary') || line.includes('"assistant"') || line.includes('tool_result') || line.includes('task-notification') || line.includes('"handback"'))) return;
  let d: Record<string, any>;
  try {
    d = JSON.parse(line);
  } catch {
    return;
  }
  if (d.isSidechain) return;
  const ts = tsOf(d);
  if (d.type === 'system' && d.subtype === 'compact_boundary') {
    st.epoch++;
    return;
  }
  if (d.type === 'assistant') {
    const msg = d.message ?? {};
    if (msg.model && msg.model !== '<synthetic>') {
      st.model = msg.model;
      const t = usageTotal(msg.usage);
      if (t) st.contextTokens = t;
    }
    for (const b of Array.isArray(msg.content) ? msg.content : []) {
      if (b?.type !== 'tool_use' || (b.name !== 'Agent' && b.name !== 'Task')) continue;
      const input = (b.input ?? {}) as Record<string, unknown>;
      st.launches.set(b.id, {
        toolUseId: b.id,
        description: String(input.description ?? '').trim() || String(input.prompt ?? 'Sub-agent').split('\n')[0].slice(0, 80),
        subagentType: input.subagent_type ? String(input.subagent_type) : undefined,
        background: !!input.run_in_background,
        ts,
        epoch: st.epoch,
      });
    }
    return;
  }
  const notifText = d.type === 'user' ? textOf(d.message?.content)
    : d.type === 'attachment' && d.attachment?.type === 'queued_command' ? String(d.attachment.prompt ?? '')
      : d.type === 'queue-operation' && d.operation === 'enqueue' ? String(d.content ?? '') : '';
  if (notifText.includes('<task-notification>')) {
    for (const n of parseTaskNotifications(notifText)) {
      const l = (n.toolUseId && st.launches.get(n.toolUseId)) || (n.taskId && st.launches.get(st.byAgent.get(n.taskId) ?? ''));
      if (!l) continue;
      if (n.taskId && !l.agentId) { l.agentId = n.taskId; st.byAgent.set(n.taskId, l.toolUseId); }
      l.background = true;
      // a background agent's report comes in its notification (the tool_result only said it started)
      if (n.result) l.report = n.result;
      // the same notification is written more than once (queued, then delivered): keep the first sighting
      if (l.notif && l.notif.durationMs === n.durationMs && l.notif.status === (n.status ?? 'completed')) continue;
      l.notif = { status: n.status ?? 'completed', ts, tokens: n.tokens, toolUses: n.toolUses, durationMs: n.durationMs };
    }
  }
  if (d.type === 'user') {
    const origin = d.origin;
    if (origin?.kind === 'peer' && origin.handback && origin.from) {
      const hb = { ts, report: typeof origin.handbackReportText === 'string' ? origin.handbackReportText : undefined };
      st.handbacks.set(String(origin.from), hb);
      const l = st.launches.get(st.byAgent.get(String(origin.from)) ?? '');
      if (l) { l.handbackTs = ts; if (hb.report) l.report = hb.report; }
    }
    const content = d.message?.content;
    if (!Array.isArray(content)) return;
    for (const b of content) {
      if (b?.type !== 'tool_result') continue;
      const l = st.launches.get(b.tool_use_id);
      if (!l) continue;
      const r = d.toolUseResult && typeof d.toolUseResult === 'object' ? d.toolUseResult : {};
      const text = textOf(b.content);
      const agentId: string | undefined = r.agentId ?? /agentId:\s*([\w-]+)/.exec(text)?.[1];
      if (agentId) {
        l.agentId = agentId;
        st.byAgent.set(agentId, l.toolUseId);
        const hb = st.handbacks.get(agentId);
        if (hb) { l.handbackTs = hb.ts; if (hb.report) l.report = hb.report; }
      }
      if (r.status === 'async_launched' || r.isAsync || /^Async agent launched/.test(text.trim())) {
        l.background = true;
        continue;
      }
      const hr = r.handbackReport;
      const report = typeof hr === 'string' ? hr : hr && typeof hr === 'object' && typeof hr.text === 'string' ? hr.text : undefined;
      if (report) l.report = report;
      l.result = { ts, isError: !!b.is_error, tokens: r.totalTokens, durationMs: r.totalDurationMs, toolUses: r.totalToolUseCount, text };
    }
  }
}

function mainState(file: string): MainState {
  let st = mains.get(file);
  const fresh = (): MainState => ({ tail: new LineTail(file), epoch: 0, launches: new Map(), byAgent: new Map(), handbacks: new Map() });
  if (!st) { st = fresh(); mains.set(file, st); }
  const s = st;
  const ok = s.tail.read((line) => onMainLine(s, line));
  if (!ok) {
    const n = fresh();
    mains.set(file, n);
    n.tail.read((line) => onMainLine(n, line));
    return n;
  }
  return s;
}

function onSubLine(st: SubState, line: string) {
  let d: Record<string, any>;
  try {
    d = JSON.parse(line);
  } catch {
    return;
  }
  const ts = tsOf(d);
  if (ts && (d.type === 'user' || d.type === 'assistant')) {
    st.firstTs ??= ts;
    st.lastTs = ts;
  }
  if (d.type !== 'assistant') return;
  const t = usageTotal(d.message?.usage);
  if (t) st.tokens = t;
  for (const b of Array.isArray(d.message?.content) ? d.message.content : []) {
    if (b?.type === 'tool_use') {
      st.toolUses++;
      st.lastTool = { name: String(b.name), input: (b.input ?? {}) as Record<string, unknown> };
    }
  }
}

function subState(file: string): SubState | undefined {
  if (!fs.existsSync(file)) return undefined;
  let st = subs.get(file);
  const fresh = (): SubState => ({ tail: new LineTail(file), toolUses: 0 });
  if (!st) { st = fresh(); subs.set(file, st); }
  const s = st;
  if (!s.tail.read((line) => onSubLine(s, line))) {
    const n = fresh();
    subs.set(file, n);
    n.tail.read((line) => onSubLine(n, line));
    return n;
  }
  return s;
}

const leftCut = (s: string, n: number) => (s.length > n ? '…' + s.slice(s.length - n + 1) : s);
const rightCut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/** "Writing …/components/LocalFile.tsx", "Bash · npm test", or the bare tool name. */
export function activityText(name: string, input: Record<string, unknown>, cwd?: string): string {
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  let p = str(input.file_path || input.notebook_path || input.path);
  if (p && cwd && p.startsWith(cwd.replace(/\/+$/, '') + '/')) p = p.slice(cwd.replace(/\/+$/, '').length + 1);
  const file = leftCut(p, 56);
  const firstLine = (s: string) => rightCut(s.split('\n')[0].trim(), 80);
  switch (name) {
    case 'Write': return file ? `Writing ${file}` : name;
    case 'Edit': case 'MultiEdit': case 'NotebookEdit': return file ? `Editing ${file}` : name;
    case 'Read': case 'NotebookRead': return file ? `Reading ${file}` : name;
    case 'Bash': return `Bash · ${firstLine(str(input.command))}`;
    case 'Grep': return `Searching ${rightCut(str(input.pattern), 60)}`;
    case 'Glob': return `Finding ${rightCut(str(input.pattern), 60)}`;
    case 'WebFetch': return `Fetching ${rightCut(str(input.url), 70)}`;
    case 'WebSearch': return `Searching the web · ${rightCut(str(input.query), 60)}`;
    case 'Agent': case 'Task': return `Agent · ${rightCut(str(input.description), 60)}`;
    case 'TodoWrite': return 'Updating tasks';
    case 'SubagentHandback': return 'Reporting back';
    default: return name;
  }
}

const NOTIF_STATE: Record<string, SubAgentState> = { completed: 'finished', failed: 'failed', killed: 'stopped', stopped: 'stopped', cancelled: 'stopped' };
/** without a live Claude Code process, an agent with no news for this long is not coming back */
const DEAD_AFTER_MS = 3 * 60_000;
/** even with one, an agent silent this long is shown as stopped */
const STALE_AFTER_MS = 45 * 60_000;

/**
 * Sub-agents of a session transcript. `active` says whether a Claude Code process is running the session:
 * without one, unfinished agents count as stopped once they go quiet.
 */
export function sessionAgents(file: string, opts: { active: boolean; cwd?: string }): SessionAgentsResponse {
  const st = mainState(file);
  const dir = path.join(path.dirname(file), path.basename(file, '.jsonl'), 'subagents');
  const now = Date.now();
  const agents: SubAgentInfo[] = [];
  for (const l of st.launches.values()) {
    const ended = l.result ?? l.notif ?? l.handbackTs;
    const current = l.epoch === st.epoch;
    // the sub-agent transcript: for the map (current agents), and to know if an unfinished one is still alive
    let sub: SubState | undefined;
    let meta: Record<string, any> | undefined;
    if (l.agentId && (current || !ended)) {
      sub = subState(path.join(dir, `agent-${l.agentId}.jsonl`));
      try {
        meta = JSON.parse(fs.readFileSync(path.join(dir, `agent-${l.agentId}.meta.json`), 'utf8'));
      } catch { /* none */ }
    }
    let state: SubAgentState;
    let endedAt: number | undefined;
    if (l.result) {
      state = l.result.isError ? (/interrupt|cancel|abort|denied/i.test(l.result.text) ? 'stopped' : 'failed') : 'finished';
      endedAt = l.result.ts;
    } else if (l.notif && !(sub?.lastTs && sub.lastTs > l.notif.ts + 5000)) {
      // a later entry in its transcript means it was resumed after this notification
      state = NOTIF_STATE[l.notif.status] ?? 'finished';
      endedAt = l.notif.ts;
    } else if (l.handbackTs && !(sub?.lastTs && sub.lastTs > l.handbackTs + 5000)) {
      state = 'finished';
      endedAt = l.handbackTs;
    } else if (meta?.finished && !l.notif) {
      state = 'finished';
      endedAt = sub?.lastTs;
    } else {
      const lastNews = Math.max(sub?.lastTs ?? 0, l.ts);
      const quiet = now - lastNews;
      if ((!opts.active && quiet > DEAD_AFTER_MS) || quiet > STALE_AFTER_MS) { state = 'stopped'; endedAt = lastNews; }
      else state = 'running';
    }
    if (!current && state !== 'running') {
      // before the last compaction: only the tool card needs it
      agents.push({ id: l.toolUseId, agentId: l.agentId, description: l.description, subagentType: l.subagentType, background: l.background, state, current, startedAt: l.ts, endedAt,
        durationMs: l.notif?.durationMs ?? l.result?.durationMs ?? (endedAt ? endedAt - l.ts : undefined), tokens: l.notif?.tokens ?? l.result?.tokens, toolUses: l.notif?.toolUses ?? l.result?.toolUses, report: cap(l.report) });
      continue;
    }
    const startedAt = l.ts || sub?.firstTs || now;
    const resumed = state === 'running' && !!l.notif; // running again after a notification: its usage is old
    agents.push({
      id: l.toolUseId,
      agentId: l.agentId,
      description: l.description,
      subagentType: l.subagentType ?? meta?.agentType,
      background: l.background,
      state,
      current: true,
      startedAt,
      endedAt,
      durationMs: state === 'running' ? undefined : (l.notif?.durationMs ?? l.result?.durationMs ?? (endedAt ? endedAt - startedAt : undefined)),
      tokens: (resumed ? undefined : l.notif?.tokens ?? l.result?.tokens) ?? sub?.tokens,
      toolUses: (resumed ? undefined : l.notif?.toolUses ?? l.result?.toolUses) ?? (sub ? sub.toolUses : undefined),
      activity: sub?.lastTool ? activityText(sub.lastTool.name, sub.lastTool.input, opts.cwd) : undefined,
      lastActivityAt: sub?.lastTs,
      report: cap(l.report),
    });
  }
  return { main: { model: st.model, contextTokens: st.contextTokens }, agents };
}

function cap(s?: string) {
  if (!s) return undefined;
  const t = s.replace(/^\s+|\s+$/g, '');
  return t.length > 40_000 ? t.slice(0, 40_000) + '\n… (truncated)' : t;
}
