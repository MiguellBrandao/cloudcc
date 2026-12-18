import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { query, type Query, type SDKUserMessage, type PermissionResult, type PermissionUpdate } from '@anthropic-ai/claude-agent-sdk';
import type WebSocket from 'ws';
import type {
  Attachment,
  ChatClientMessage,
  ChatEvent,
  ChatMessage,
  ChatServerMessage,
  EffortLevel,
  PermissionMode,
  MessageParams,
  NoticeCode,
  NotifyKind,
} from '../shared/api.js';
import { appLive, findProject, findSession, invalidateOverview, profileById, profileIdFor } from './indexer.js';
import { notify } from './notify.js';
import { blocksFrom, notificationId, notificationLine, notificationTask } from './transcript.js';
import { awakeHold, awakeRelease } from './system.js';
import { chromeArgs, entrypointFor } from './insight.js';
import fs from 'node:fs';
import { DATA_DIR } from './store.js';
import { projectSettingsAllowed } from './trust.js';

// Chats that were mid-turn when CloudCC stopped (a restart, an update, the machine going down), so the chat can
// offer to continue. Kept in a small file, keyed "profileId:sessionId".
const CUT_FILE = path.join(DATA_DIR, 'interrupted.json');
let cut: Record<string, number> | null = null;
function cutMap() {
  if (!cut) { try { cut = JSON.parse(fs.readFileSync(CUT_FILE, 'utf8')); } catch { cut = {}; } }
  return cut!;
}
function saveCut() { try { fs.writeFileSync(CUT_FILE, JSON.stringify(cutMap())); } catch { /* best effort */ } }
export function cutByRestart(profileId: string, sessionId: string): number | undefined { return cutMap()[`${profileId}:${sessionId}`]; }
function clearCut(profileId: string, sessionId?: string) {
  if (sessionId && cutMap()[`${profileId}:${sessionId}`]) { delete cutMap()[`${profileId}:${sessionId}`]; saveCut(); }
}

/** A push-based async iterable used as the streaming input of query(). */
class Pushable<T> implements AsyncIterable<T> {
  private queue: T[] = [];
  private waiters: ((r: IteratorResult<T>) => void)[] = [];
  private done = false;
  push(v: T) {
    const w = this.waiters.shift();
    if (w) w({ value: v, done: false });
    else this.queue.push(v);
  }
  end() {
    this.done = true;
    for (const w of this.waiters.splice(0)) w({ value: undefined as never, done: true });
  }
  [Symbol.asyncIterator](): AsyncIterator<T> {
    return {
      next: () => {
        if (this.queue.length) return Promise.resolve({ value: this.queue.shift()!, done: false });
        if (this.done) return Promise.resolve({ value: undefined as never, done: true });
        return new Promise((r) => this.waiters.push(r));
      },
    };
  }
}

const IDLE_CLOSE_MS = 45 * 60 * 1000;

interface PendingPermission {
  resolve: (r: PermissionResult) => void;
  input: Record<string, unknown>;
  suggestions?: PermissionUpdate[];
  event: Extract<ChatEvent, { kind: 'permission_request' }>;
}

/** Image types sent to Claude as images. Others (SVG is a document that can hold script) go as text or not at all. */
export const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);
/** What CloudCC lets a chat run in: never bypassPermissions, which the app does not offer. */
const MODES = new Set<PermissionMode>(['default', 'acceptEdits', 'plan', 'auto']);
function checkMode(mode: unknown): PermissionMode {
  if (typeof mode !== 'string' || !MODES.has(mode as PermissionMode)) throw new Error('That permission mode is not available');
  return mode as PermissionMode;
}

function contentFor(text: string, attachments: Attachment[] = []) {
  const parts: any[] = [];
  for (const a of attachments) {
    // other image types (HEIC, BMP, TIFF, SVG…) would otherwise be pasted in as text
    if (a.mediaType.startsWith('image/') && !IMAGE_TYPES.has(a.mediaType)) throw new Error('Only PNG, JPEG, GIF and WebP images can be sent');
    if (IMAGE_TYPES.has(a.mediaType)) {
      parts.push({ type: 'image', source: { type: 'base64', media_type: a.mediaType, data: a.dataBase64 } });
    } else if (a.mediaType === 'application/pdf') {
      parts.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: a.dataBase64 }, title: a.name });
    } else {
      const body = Buffer.from(a.dataBase64, 'base64').toString('utf8');
      parts.push({ type: 'text', text: `Attached file: ${a.name}\n\n\`\`\`\n${body}\n\`\`\`` });
    }
  }
  if (text) parts.push({ type: 'text', text });
  return parts;
}

export class LiveSession {
  readonly liveId = crypto.randomBytes(8).toString('hex');
  sessionId?: string;
  state: 'running' | 'idle' | 'stopped' | 'error' = 'running';
  private input = new Pushable<SDKUserMessage>();
  private q: Query;
  private subscribers = new Set<WebSocket>();
  private messages = new Map<string, ChatMessage>(); // in-memory copy for re-attach
  private order: string[] = [];
  private pending = new Map<string, PendingPermission>();
  private idleTimer?: NodeJS.Timeout;
  private lastUsage?: Extract<ChatEvent, { kind: 'usage' }>;
  private initEvent?: Extract<ChatEvent, { kind: 'init' }>;

  constructor(
    readonly profileId: string,
    readonly cwd: string,
    /** '' = Claude Code's default model */
    public model: string,
    public effort: EffortLevel,
    public mode: PermissionMode,
    resume?: string,
    public ultracode = false,
  ) {
    const prof = profileById(profileId);
    const env: Record<string, string | undefined> = { ...process.env };
    const defaultDir = path.join(os.homedir(), '.claude');
    if (prof && path.resolve(prof.dir) !== defaultDir) env.CLAUDE_CONFIG_DIR = prof.dir;
    else delete env.CLAUDE_CONFIG_DIR;
    env.CLAUDE_CODE_ENTRYPOINT = entrypointFor(profileId);
    if (resume) this.sessionId = resume;
    clearCut(profileId, resume); // continuing it now
    this.q = query({
      prompt: this.input,
      options: {
        cwd,
        model: model || undefined,
        effort,
        ...(ultracode ? { settings: { ultracode: true } } : {}),
        permissionMode: mode,
        resume,
        includePartialMessages: true,
        env,
        // Claude in Chrome, as the CLI and the VS Code extension enable it (see chromeFor)
        extraArgs: chromeArgs(profileId),
        systemPrompt: { type: 'preset', preset: 'claude_code' },
        canUseTool: (toolName, input, opts) => this.askPermission(toolName, input, opts),
        stderr: (d) => {
          if (process.env.CLOUDCC_DEBUG) process.stderr.write(`[claude] ${d}`);
        },
      },
    });
    awakeHold();
    void this.pump();
  }

  private key() {
    return this.sessionId ? `${this.profileId}:${this.sessionId}` : undefined;
  }

  /** Tells the user's devices about this chat (they skip it when someone is looking at it). */
  private notifyUser(kind: NotifyKind, extra: { detail?: string; code?: string; params?: MessageParams } = {}) {
    if (!this.sessionId) return;
    let chat: string | undefined;
    let project: string | undefined;
    try {
      const s = findSession(this.profileId, this.sessionId);
      chat = s?.title;
      project = s?.projectId ? findProject(s.projectId)?.name : undefined;
    } catch { /* a name is a nicety */ }
    if (!chat || chat === 'Untitled session') chat = this.firstPrompt;
    void notify({ kind, profileId: this.profileId, sessionId: this.sessionId, chat, project, url: `/s/${this.profileId}/${this.sessionId}?view=chat`, ...extra });
  }
  private firstPrompt?: string;
  /** one error notification per turn */
  private turnErrored = false;

  /** The last text Claude wrote in this process, for the "finished" notification. */
  private lastReply(): string | undefined {
    for (let i = this.order.length - 1; i >= 0; i--) {
      const m = this.messages.get(this.order[i]);
      if (m?.role === 'user' && m.blocks.some((b) => b.type === 'text')) return undefined;
      if (m?.role !== 'assistant') continue;
      const text = m.blocks.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text).join(' ').replace(/\s+/g, ' ').trim();
      if (text) return text.slice(0, 200);
    }
    return undefined;
  }

  private register() {
    const k = this.key();
    if (k) appLive.set(k, { liveId: this.liveId, profileId: this.profileId, state: this.state, waiting: this.pending.size > 0 });
    invalidateOverview();
  }

  private emit(event: ChatEvent) {
    if (event.kind === 'message') {
      if (!this.messages.has(event.message.id)) this.order.push(event.message.id);
      this.messages.set(event.message.id, event.message);
    }
    const payload: ChatServerMessage = { type: 'event', liveId: this.liveId, event };
    const raw = JSON.stringify(payload);
    for (const ws of this.subscribers) if (ws.readyState === 1) ws.send(raw);
  }

  private setState(state: LiveSession['state'], error?: string) {
    this.state = state;
    this.register();
    this.emit({ kind: 'state', state, error });
    clearTimeout(this.idleTimer);
    if (state === 'idle') this.idleTimer = setTimeout(() => this.stop(), IDLE_CLOSE_MS);
  }

  subscribe(ws: WebSocket) {
    this.subscribers.add(ws);
    ws.on('close', () => this.subscribers.delete(ws));
    const send = (event: ChatEvent) => ws.send(JSON.stringify({ type: 'event', liveId: this.liveId, event } satisfies ChatServerMessage));
    if (this.initEvent) send(this.initEvent);
    for (const id of this.order) send({ kind: 'message', message: this.messages.get(id)! });
    for (const p of this.pending.values()) send(p.event);
    if (this.lastUsage) send(this.lastUsage);
    send({ kind: 'state', state: this.state });
  }

  send(text: string, attachments?: Attachment[]) {
    if (this.state === 'stopped') throw new Error('This live session has ended. Start it again from the transcript.');
    const uuid = crypto.randomUUID() as `${string}-${string}-${string}-${string}-${string}`;
    const content = contentFor(text, attachments);
    this.emit({ kind: 'message', message: { id: uuid, role: 'user', blocks: blocksFrom(content, 'user'), ts: Date.now() } });
    if (!this.firstPrompt && text.trim()) this.firstPrompt = text.trim().split('\n')[0].slice(0, 80);
    this.turnErrored = false;
    this.input.push({ type: 'user', message: { role: 'user', content }, parent_tool_use_id: null, uuid });
    // a new turn: the next Stop may interrupt again
    this.lastInterruptAt = 0;
    this.interruptNoticed = false;
    this.setState('running');
  }

  /** The SDK query, for read-only control requests (MCP status, commands, usage). */
  get query(): Query { return this.q; }

  /** A status line in the conversation, like Claude Code shows. */
  notice(tone: 'info' | 'warn' | 'error', text: string, code?: NoticeCode, params?: MessageParams) {
    this.emit({ kind: 'message', message: { id: `notice-${crypto.randomBytes(6).toString('hex')}`, role: 'system', blocks: [{ type: 'notice', tone, text, ...(code ? { code } : {}), ...(params ? { params } : {}) }], ts: Date.now() } });
    if (tone === 'error' && !this.turnErrored) {
      this.turnErrored = true;
      this.notifyUser('error', { detail: text, code, params });
    } else if (code === 'limitWarning') this.notifyUser('usage', { code, params });
  }

  /** when the last interrupt landed, to quiet the error result it produces */
  private interruptedAt = 0;
  /** for repeat Stop clicks (or Stop plus Esc): the first one wins */
  private interrupting = false;
  private lastInterruptAt = 0;
  private interruptNoticed = false;

  async interrupt() {
    const now = Date.now();
    if (this.interrupting || now - this.lastInterruptAt < 4000) return;
    this.interrupting = true;
    this.lastInterruptAt = now;
    try {
      await this.doInterrupt();
    } finally {
      this.interrupting = false;
    }
  }

  private async doInterrupt() {
    const wasWorking = this.state === 'running' || this.pending.size > 0;
    this.interruptedAt = Date.now();
    for (const [id, p] of this.pending) {
      p.resolve({ behavior: 'deny', message: 'Interrupted by the user.', interrupt: true });
      this.pending.delete(id);
      this.emit({ kind: 'permission_resolved', requestId: id, decision: 'deny' });
    }
    this.register();
    await this.q.interrupt().catch(() => {});
    if (wasWorking && !this.interruptNoticed) {
      this.interruptNoticed = true;
      this.notice('info', 'Interrupted. Tell Claude what to do instead.', 'interrupted');
    }
  }

  async setMode(mode: PermissionMode) {
    this.mode = mode;
    await this.q.setPermissionMode(mode).catch(() => {});
  }

  async setModel(model: string) {
    this.model = model;
    await this.q.setModel(model || undefined).catch(() => {});
  }

  /** Effort and Ultracode, applied mid-session. Both keys go together: an effort change alone turns Ultracode off. */
  async setFlags(effort: EffortLevel, ultracode: boolean) {
    if (effort === this.effort && ultracode === this.ultracode) return;
    const turnedOn = ultracode && !this.ultracode;
    try {
      await this.q.applyFlagSettings({ effortLevel: effort, ultracode });
      this.effort = effort;
      this.ultracode = ultracode;
    } catch (e) {
      this.notice('warn', turnedOn ? `Ultracode could not be turned on: ${(e as Error).message}` : `The setting could not be changed: ${(e as Error).message}`,
        turnedOn ? 'ultracodeFailed' : 'settingFailed', { detail: (e as Error).message });
    }
  }

  resolvePermission(requestId: string, decision: 'allow' | 'allow_always' | 'deny', message?: string) {
    const p = this.pending.get(requestId);
    if (!p) return;
    this.pending.delete(requestId);
    if (decision === 'deny') {
      p.resolve({ behavior: 'deny', message: message || 'The user denied this action.' });
      this.notice('warn', `Blocked: you denied ${p.event.toolName === 'Bash' ? 'the command' : p.event.toolName}.${message ? ` Your note: ${message}` : ''}`,
        p.event.toolName === 'Bash' ? 'deniedCommand' : 'deniedTool', { tool: p.event.toolName, ...(message ? { note: message } : {}) });
    }
    else p.resolve({ behavior: 'allow', updatedInput: p.input, updatedPermissions: decision === 'allow_always' ? p.suggestions : undefined });
    this.emit({ kind: 'permission_resolved', requestId, decision });
    this.register();
  }

  /** AskUserQuestion is not an action to approve: it carries questions, and the answers go back in its input. */
  answerQuestion(requestId: string, answers: Record<string, string>, notes?: Record<string, string>) {
    const p = this.pending.get(requestId);
    if (!p || p.event.toolName !== 'AskUserQuestion') return;
    this.pending.delete(requestId);
    const clean: Record<string, string> = {};
    for (const [q, a] of Object.entries(answers ?? {})) if (typeof a === 'string') clean[q] = a.slice(0, 4000);
    const annotations: Record<string, { notes: string }> = {};
    for (const [q, n] of Object.entries(notes ?? {})) if (typeof n === 'string' && n.trim()) annotations[q] = { notes: n.slice(0, 4000) };
    p.resolve({ behavior: 'allow', updatedInput: { ...p.input, answers: clean, ...(Object.keys(annotations).length ? { annotations } : {}) } });
    this.emit({ kind: 'permission_resolved', requestId, decision: 'answer' });
    this.register();
  }

  stop() {
    if (this.state === 'stopped') return;
    for (const p of this.pending.values()) p.resolve({ behavior: 'deny', message: 'Session stopped.' });
    this.pending.clear();
    this.input.end();
    try {
      this.q.close();
    } catch {
      /* already closed */
    }
    this.setState('stopped');
    const k = this.key();
    if (k) appLive.delete(k);
    sessions.delete(this.liveId);
    awakeRelease();
    invalidateOverview();
  }

  private askPermission(
    toolName: string,
    input: Record<string, unknown>,
    opts: { signal: AbortSignal; suggestions?: PermissionUpdate[]; decisionReason?: string },
  ): Promise<PermissionResult> {
    return new Promise((resolve) => {
      const requestId = crypto.randomBytes(6).toString('hex');
      const always = (opts.suggestions ?? []).flatMap((u) => (u.type === 'addRules' && u.behavior === 'allow' ? u.rules.map((r) => (r.ruleContent ? `${r.toolName}(${r.ruleContent})` : r.toolName)) : []));
      const event: Extract<ChatEvent, { kind: 'permission_request' }> = { kind: 'permission_request', requestId, toolName, input, reason: opts.decisionReason, always: always.length ? always.join(', ') : undefined };
      this.pending.set(requestId, { resolve, input, suggestions: opts.suggestions, event });
      opts.signal.addEventListener('abort', () => {
        if (this.pending.delete(requestId)) { resolve({ behavior: 'deny', message: 'Cancelled.' }); this.emit({ kind: 'permission_resolved', requestId, decision: 'deny' }); this.register(); }
      });
      this.emit(event);
      this.register();
      if (toolName === 'AskUserQuestion') {
        const qs = (input as { questions?: { question?: string }[] }).questions;
        this.notifyUser('question', { detail: String(qs?.[0]?.question ?? '') });
      } else {
        const what = String(input.description ?? input.command ?? input.file_path ?? input.url ?? '').split('\n')[0];
        this.notifyUser('approval', { detail: what ? `${toolName}: ${what}` : toolName });
      }
    });
  }

  private async pump() {
    const assistantBlocks = new Map<string, ChatMessage>();
    /** background agents and commands started in this process, by tool_use id, to name their end */
    const launches = new Map<string, { kind: 'Agent' | 'Background command'; label: string }>();
    let currentId = '';
    try {
      for await (const m of this.q) {
        switch (m.type) {
          case 'system':
            if (m.subtype === 'init') {
              this.sessionId = m.session_id;
              this.initEvent = { kind: 'init', sessionId: m.session_id, model: m.model, permissionMode: m.permissionMode as PermissionMode, commands: m.slash_commands };
              this.emit(this.initEvent);
              this.register();
            } else if (m.subtype === 'task_notification' && !m.ambient && !m.skip_transcript) {
              // A background agent or command ended: the same quiet line the transcript file shows. The SDK's
              // summary is the agent's report, so the line is built from the tool call that started it.
              const launch = m.tool_use_id ? launches.get(m.tool_use_id) : undefined;
              const verb = m.status === 'completed' ? 'finished' : m.status;
              const summary = launch ? `${launch.kind} "${launch.label}" ${verb}` : `Background task ${verb}`;
              const n = { taskId: m.task_id, status: m.status, summary, durationMs: m.usage?.duration_ms ?? m.duration_ms };
              this.emit({ kind: 'message', message: { id: notificationId(n), role: 'system', blocks: [{ type: 'text', text: notificationLine(n), task: notificationTask(n) }], ts: Date.now() } });
              if (launch?.kind === 'Agent') this.notifyUser('agent', { detail: launch.label, params: { status: m.status } });
            }
            break;
          case 'stream_event': {
            const ev = m.event as any;
            if (ev.type === 'message_start') currentId = ev.message?.id ?? currentId;
            else if (ev.type === 'content_block_delta') {
              if (ev.delta?.type === 'text_delta') this.emit({ kind: 'text_delta', messageId: currentId, text: ev.delta.text });
              else if (ev.delta?.type === 'thinking_delta') this.emit({ kind: 'thinking_delta', messageId: currentId, text: ev.delta.thinking });
            }
            break;
          }
          case 'assistant': {
            if (m.parent_tool_use_id) break; // sub-agent chatter stays inside its Task card
            if ((m as any).error) {
              const code = String((m as any).error);
              const text: Record<string, string> = {
                authentication_failed: 'Claude Code is not signed in for this profile. Run claude in a terminal and sign in.',
                rate_limit: 'You reached a usage limit. Wait for it to reset or switch profile.',
                billing_error: 'There is a billing problem with this account.',
                overloaded: 'Claude is overloaded right now. Try again in a moment.',
                max_output_tokens: 'The reply hit the maximum length and was cut off.',
              };
              const codes: Record<string, NoticeCode> = { authentication_failed: 'authFailed', rate_limit: 'rateLimit', billing_error: 'billing', overloaded: 'overloaded', max_output_tokens: 'maxOutput' };
              this.notice(code === 'max_output_tokens' ? 'warn' : 'error', text[code] ?? `Claude returned an error (${code}).`, codes[code] ?? 'apiError', { code });
            }
            const apiId = (m.message as any).id ?? m.uuid;
            let msg = assistantBlocks.get(apiId);
            if (!msg) {
              msg = { id: apiId, role: 'assistant', blocks: [], ts: Date.now(), model: (m.message as any).model };
              assistantBlocks.set(apiId, msg);
            }
            const fresh = blocksFrom((m.message as any).content, 'assistant');
            for (const b of fresh) {
              if (b.type !== 'tool_use') continue;
              const label = String(b.input.description ?? b.input.command ?? '').split('\n')[0].slice(0, 80);
              if (b.name === 'Agent' || b.name === 'Task') launches.set(b.id, { kind: 'Agent', label: label || 'Sub-agent' });
              else if (b.name === 'Bash' && b.input.run_in_background) launches.set(b.id, { kind: 'Background command', label });
            }
            msg.blocks.push(...fresh);
            if (msg.blocks.length) this.emit({ kind: 'message', message: { ...msg, blocks: [...msg.blocks] } });
            break;
          }
          case 'user': {
            if (m.parent_tool_use_id) break;
            const blocks = blocksFrom((m.message as any).content, 'user').filter((b) => b.type === 'tool_result');
            if (blocks.length) this.emit({ kind: 'message', message: { id: m.uuid ?? crypto.randomUUID(), role: 'user', blocks, ts: Date.now() } });
            break;
          }
          case 'result': {
            const usage = await this.q.getContextUsage().catch(() => undefined);
            this.lastUsage = { kind: 'usage', contextTokens: usage?.totalTokens ?? 0, contextWindow: usage?.maxTokens ?? 0, costUsd: (m as any).total_cost_usd };
            this.emit(this.lastUsage);
            // Internal diagnostics and the error result an interrupt produces are not news to the user.
            const errs: string[] = ((m as any).errors ?? []).filter((x: string) => !/^\[\w+_diagnostic\]/.test(String(x)));
            const justInterrupted = Date.now() - this.interruptedAt < 15_000;
            if (m.subtype === 'error_max_turns') this.notice('warn', 'Stopped: the maximum number of turns was reached.', 'maxTurns');
            else if (!justInterrupted && m.subtype !== 'success' && (m as any).is_error && errs.length && !/interrupt|abort/i.test(errs.join(' '))) this.notice('error', errs.join('\n'));
            this.setState('idle');
            if (m.subtype === 'success' && !justInterrupted && !this.turnErrored) this.notifyUser('finished', { detail: this.lastReply() });
            break;
          }
          case 'rate_limit_event': {
            const info = (m as any).rate_limit_info ?? {};
            if (info.status === 'rejected' || info.status === 'allowed_warning') {
              const resetsAt = info.resetsAt ? info.resetsAt * (info.resetsAt < 1e12 ? 1000 : 1) : 0;
              const when = resetsAt ? new Date(resetsAt).toLocaleString() : '';
              const which = info.rateLimitType === 'five_hour' ? '5-hour' : info.rateLimitType ? 'weekly' : 'usage';
              const limit = info.rateLimitType === 'five_hour' ? 'fiveHour' : info.rateLimitType ? 'weekly' : 'usage';
              const percent = Math.round(info.utilization ?? 0);
              this.notice(info.status === 'rejected' ? 'error' : 'warn', info.status === 'rejected'
                ? `You reached your ${which} limit.${when ? ` It resets ${when}.` : ''}`
                : `You have used ${percent}% of your ${which} limit.${when ? ` It resets ${when}.` : ''}`,
                info.status === 'rejected' ? 'limitReached' : 'limitWarning', { limit, percent, ...(resetsAt ? { resetsAt } : {}) });
            }
            break;
          }
        }
      }
      if (this.state !== 'stopped') this.stop();
    } catch (e) {
      if (!this.turnErrored) { this.turnErrored = true; this.notifyUser('error', { detail: (e as Error).message }); }
      this.setState('error', (e as Error).message);
      this.stop();
    }
  }
}

export const sessions = new Map<string, LiveSession>();

export function liveForSession(profileId: string, sessionId: string) {
  for (const s of sessions.values()) if (s.profileId === profileId && s.sessionId === sessionId && s.state !== 'stopped') return s;
  return undefined;
}

/** Handles one /ws/chat connection. */
export function handleChatSocket(ws: WebSocket) {
  const fail = (message: string, liveId?: string) => ws.send(JSON.stringify({ type: 'error', liveId, message } satisfies ChatServerMessage));
  ws.on('message', async (raw) => {
    let msg: ChatClientMessage;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return fail('Bad message');
    }
    try {
      if (msg.type === 'start') {
        if (!profileById(msg.profileId)) return fail('Unknown profile');
        checkMode(msg.permissionMode);
        if (typeof msg.cwd !== 'string' || !path.isAbsolute(msg.cwd) || !fs.existsSync(msg.cwd)) return fail('Folder not found');
        // a folder whose own settings would run code (hooks, MCP servers…) must be trusted first (trust.ts)
        if (!projectSettingsAllowed(msg.cwd, msg.profileId)) {
          return ws.send(JSON.stringify({ type: 'error', code: 'untrusted', message: 'Trust this folder before Claude starts in it.' } satisfies ChatServerMessage));
        }
        const existing = msg.resume ? liveForSession(msg.profileId, msg.resume) : undefined;
        const live = existing ?? new LiveSession(msg.profileId, msg.cwd, msg.model ?? '', msg.effort ?? 'medium', msg.permissionMode, msg.resume, !!msg.ultracode);
        if (!existing) sessions.set(live.liveId, live);
        ws.send(JSON.stringify({ type: 'started', clientRef: msg.clientRef, liveId: live.liveId } satisfies ChatServerMessage));
        live.subscribe(ws);
        if (msg.text || msg.attachments?.length) live.send(msg.text, msg.attachments);
        return;
      }
      const live = sessions.get(msg.liveId);
      if (!live) return ws.send(JSON.stringify({ type: 'error', liveId: msg.liveId, code: 'gone', message: 'This chat was closed by a CloudCC restart.' } satisfies ChatServerMessage));
      switch (msg.type) {
        case 'subscribe':
          live.subscribe(ws);
          break;
        case 'send':
          live.send(msg.text, msg.attachments);
          break;
        case 'interrupt':
          await live.interrupt();
          break;
        case 'stop':
          live.stop();
          break;
        case 'set_mode':
          await live.setMode(checkMode(msg.mode));
          break;
        case 'set_model':
          await live.setModel(msg.model);
          break;
        case 'set_flags':
          await live.setFlags(msg.effort ?? 'medium', !!msg.ultracode);
          break;
        case 'permission':
          live.resolvePermission(msg.requestId, msg.decision, msg.message);
          break;
        case 'answer':
          live.answerQuestion(msg.requestId, msg.answers, msg.notes);
          break;
      }
    } catch (e) {
      fail((e as Error).message, 'liveId' in msg ? (msg as { liveId?: string }).liveId : undefined);
    }
  });
}

/** A running live session in this folder for this profile, if any. */
export function liveForCwd(profileId: string, cwd: string): Query | undefined {
  for (const s of sessions.values()) if (s.profileId === profileId && s.cwd === cwd && s.state !== 'stopped') return s.query;
  return undefined;
}

export function stopAllLive() {
  const now = Date.now();
  let changed = false;
  for (const s of sessions.values()) {
    if (s.state === 'running' && s.sessionId) { cutMap()[`${s.profileId}:${s.sessionId}`] = now; changed = true; }
    s.stop();
  }
  // keep a week at most
  for (const [k, at] of Object.entries(cutMap())) if (now - at > 7 * 864e5) { delete cutMap()[k]; changed = true; }
  if (changed) saveCut();
}

export { profileIdFor };
