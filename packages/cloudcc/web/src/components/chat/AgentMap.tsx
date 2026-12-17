import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Check, ChevronDown, ChevronRight, CircleDashed, LoaderCircle } from 'lucide-react';
import type { ChatMessage, SessionAgentsResponse, SubAgentInfo, SubAgentState } from '@shared/api';
import { api } from '../../lib/api';
import { Markdown } from '../../lib/markdown';
import { cx } from '../ui';
import { useTranslation } from 'react-i18next';
import i18n from '../../i18n';
import { formatNumber } from '../../lib/format';

export interface TodoInfo { content: string; status: 'pending' | 'in_progress' | 'completed'; activeForm?: string }

// ---------------- data: the session's sub-agents, from the server ----------------

interface AgentsCtx {
  data: SessionAgentsResponse | null;
  byId: Map<string, SubAgentInfo>;
  /** the agent map is open: poll fast */
  setWatching: (on: boolean) => void;
}
const Ctx = createContext<AgentsCtx>({ data: null, byId: new Map(), setWatching: () => {} });
export const AgentsProvider = Ctx.Provider;
export const useAgents = () => useContext(Ctx);

/**
 * Polls GET /api/sessions/:profile/:session/agents: every 2s while the map is open, Claude is working or an
 * agent is running; otherwise only when the transcript changes.
 */
export function useSessionAgents(profileId: string | undefined, sessionId: string | undefined, opts: { working: boolean; changeKey: unknown }): AgentsCtx {
  const [data, setData] = useState<SessionAgentsResponse | null>(null);
  const [watching, setWatching] = useState(false);
  const key = profileId && sessionId ? `/api/sessions/${encodeURIComponent(profileId)}/${encodeURIComponent(sessionId)}/agents` : null;
  const busy = useRef(false);
  const load = useCallback(async () => {
    if (!key || busy.current) return;
    busy.current = true;
    try { setData(await api.get<SessionAgentsResponse>(key)); } catch { /* keep the last answer */ } finally { busy.current = false; }
  }, [key]);
  useEffect(() => { setData(null); }, [key]);
  useEffect(() => { void load(); }, [load, opts.changeKey]);
  const anyRunning = !!data?.agents.some((a) => a.state === 'running');
  const fast = watching || opts.working || anyRunning;
  useEffect(() => {
    if (!fast || !key) return;
    const t = setInterval(() => { if (!document.hidden) void load(); }, 2000);
    return () => clearInterval(t);
  }, [fast, key, load]);
  const byId = useMemo(() => new Map((data?.agents ?? []).map((a) => [a.id, a])), [data]);
  return useMemo(() => ({ data, byId, setWatching }), [data, byId]);
}

/** The agents the map shows (since the last compaction) and the latest todo list. */
export function useAgentActivity(messages: ChatMessage[]) {
  const { data } = useAgents();
  return useMemo(() => {
    let todos: TodoInfo[] = [];
    for (const m of messages) for (const b of m.blocks) if (b.type === 'tool_use' && b.name === 'TodoWrite' && Array.isArray(b.input.todos)) todos = b.input.todos as TodoInfo[];
    const agents = (data?.agents ?? []).filter((a) => a.current);
    const activeAgents = agents.filter((a) => a.state === 'running').length;
    const doneTodos = todos.filter((t) => t.status === 'completed').length;
    return { agents, todos, activeAgents, doneTodos, main: data?.main };
  }, [messages, data]);
}

// ---------------- formatting ----------------

export function fmtDuration(ms: number | undefined): string {
  if (ms === undefined || !Number.isFinite(ms)) return '';
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return i18n.t('chat:task.duration.seconds', { s });
  const m = Math.floor(s / 60);
  if (m < 60) return i18n.t('chat:task.duration.minutes', { m, s: s % 60 });
  return i18n.t('chat:task.duration.hours', { h: Math.floor(m / 60), m: m % 60 });
}
const oneDecimal = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
export function fmtTokens(n: number | undefined): string {
  if (!n) return '';
  return n >= 1000 ? i18n.t('chat:agent.tokens', { value: formatNumber(n / 1000, oneDecimal) }) : i18n.t('chat:agentMap.tokens', { count: n, value: formatNumber(n) });
}

/** A clock that ticks every second while `on`. */
export function useNow(on: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [on]);
  return on ? Date.now() : now;
}

export function agentElapsed(a: SubAgentInfo, now: number) {
  return a.state === 'running' ? now - a.startedAt : (a.durationMs ?? (a.endedAt ? a.endedAt - a.startedAt : undefined));
}

/** Orange hollow ring while running, green when finished, red when it failed, grey when stopped. */
export function AgentDot({ state, className }: { state: SubAgentState | 'main'; className?: string }) {
  return (
    <span aria-label={state === 'main' ? undefined : i18n.t(`chat:agentMap.state.${state}`)} title={state === 'main' ? undefined : i18n.t(`chat:agentMap.state.${state}`)}
      className={cx('inline-block w-2.5 h-2.5 rounded-full shrink-0', className,
        state === 'running' ? 'border-2 border-accent animate-pulse'
          : state === 'finished' ? 'bg-ok'
            : state === 'failed' ? 'bg-del'
              : state === 'main' ? 'bg-fg' : 'bg-dim')} />
  );
}

export function agentStatusText(a: SubAgentInfo) {
  if (a.state === 'running') return a.activity ?? i18n.t('chat:agent.starting');
  if (a.state === 'failed') return i18n.t('chat:tool.failed');
  if (a.state === 'stopped') return i18n.t('chat:agent.stopped');
  return i18n.t('chat:agentMap.finished');
}

// ---------------- the map ----------------

export function AgentMapPanel({ model, contextTokens, activity }: {
  model: string; contextTokens?: number; activity: ReturnType<typeof useAgentActivity>;
}) {
  const { t } = useTranslation(['chat', 'common']);
  const { agents, todos, doneTodos } = activity;
  const { setWatching } = useAgents();
  useEffect(() => { setWatching(true); return () => setWatching(false); }, [setWatching]);
  const now = useNow(agents.some((a) => a.state === 'running'));
  const total = agents.length + 1;
  return (
    <div className="flex flex-col gap-3 p-1">
      <div className="text-[13px] text-muted px-2">{t('agentMap.agents', { count: total })}{activity.activeAgents > 0 && <span className="text-accent"> · {t('agentMap.running', { count: activity.activeAgents })}</span>}</div>
      <div>
        <div className="px-2 pb-1 text-[11px] uppercase tracking-[.1em] text-dim">{t('agentMap.main')}</div>
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
          <AgentDot state="main" />
          <div className="min-w-0 text-[13.5px] truncate">
            <span className="text-fg font-medium">{t('agentMap.mainAgent')}</span>
            <span className="text-muted"> · {model}{contextTokens ? ` · ${t('agentMap.inContext', { value: formatNumber(contextTokens / 1000, oneDecimal) })}` : ''}</span>
          </div>
        </div>
      </div>
      {agents.length > 0 && (
        <div>
          <div className="px-2 pb-1 text-[11px] uppercase tracking-[.1em] text-dim">{t('agentMap.subAgents')}</div>
          <div className="flex flex-col">
            {agents.map((a) => <AgentRow key={a.id} a={a} now={now} />)}
          </div>
        </div>
      )}
      {!agents.length && <div className="px-2 text-[12.5px] text-dim">{t('agentMap.noSubAgents')}</div>}
      <div className="border-t border-line pt-2.5">
        <div className="flex items-center justify-between px-2 pb-1.5 text-[11px] uppercase tracking-[.1em] text-dim">
          <span>{t('agentMap.tasks')}</span>{todos.length > 0 && <span className="normal-case tracking-normal text-[12px]">{t('agentMap.done', { done: doneTodos, total: todos.length })}</span>}
        </div>
        {todos.length ? (
          <ul className="list-none m-0 p-0 flex flex-col">
            {todos.map((td, i) => (
              <li key={i} className={cx('flex items-start gap-2.5 px-2 py-1 text-[13px]', td.status === 'completed' ? 'text-dim line-through' : td.status === 'in_progress' ? 'text-fg' : 'text-soft')}>
                <span className={cx('mt-0.5 shrink-0', td.status === 'in_progress' ? 'text-accent' : td.status === 'completed' ? 'text-ok' : 'text-line3')}>
                  {td.status === 'completed' ? <Check size={14} /> : td.status === 'in_progress' ? <LoaderCircle size={14} className="animate-spin" /> : <CircleDashed size={14} />}
                </span>
                <span className="min-w-0">{td.status === 'in_progress' && td.activeForm ? td.activeForm : td.content}</span>
              </li>
            ))}
          </ul>
        ) : <div className="px-2 text-[12.5px] text-dim">{t('agentMap.noTasks')}</div>}
      </div>
    </div>
  );
}

function AgentRow({ a, now }: { a: SubAgentInfo; now: number }) {
  const { t } = useTranslation(['chat', 'common']);
  const [open, setOpen] = useState(false);
  const running = a.state === 'running';
  return (
    <div className="rounded-lg hover:bg-hover">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="w-full flex items-center gap-3 px-2 py-2 bg-transparent border-0 text-left">
        <AgentDot state={a.state} />
        <span className="flex-1 min-w-0">
          <span className="block text-[13.5px] text-fg truncate">{a.description}</span>
          <span className={cx('block text-[12px] truncate', running ? 'text-muted' : 'text-dim')} title={running ? a.activity : undefined}>{agentStatusText(a)}</span>
        </span>
        <span className="shrink-0 flex flex-col items-end text-[12px] tabular-nums leading-tight">
          <span className="text-soft">{fmtDuration(agentElapsed(a, now))}</span>
          <span className="text-dim">{fmtTokens(a.tokens)}</span>
        </span>
        {open ? <ChevronDown size={15} className="shrink-0 text-dim" /> : <ChevronRight size={15} className="shrink-0 text-dim" />}
      </button>
      {open && (
        <div className="pl-[34px] pr-3 pb-2.5 flex flex-col gap-1.5 text-[12.5px] text-muted">
          <div>{a.subagentType ?? 'general-purpose'}{a.background ? ` · ${t('agentMap.background')}` : ''}{a.toolUses !== undefined ? ` · ${t('agentMap.toolUses', { count: a.toolUses })}` : ''}</div>
          {a.report && <div className="max-h-[240px] overflow-y-auto rounded-md bg-deep border border-line px-3 py-2 text-[13px] text-soft"><Markdown text={a.report.length > 4000 ? a.report.slice(0, 4000) + '\n\n…' : a.report} /></div>}
        </div>
      )}
    </div>
  );
}

export function AgentButtonIcon() { return <Bot size={16} />; }
