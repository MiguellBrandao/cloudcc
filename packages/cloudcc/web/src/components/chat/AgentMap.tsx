import { useMemo } from 'react';
import { Bot, Check, CircleDashed, LoaderCircle, TriangleAlert } from 'lucide-react';
import type { ChatMessage } from '@shared/api';
import { cx } from '../ui';

export interface AgentInfo { id: string; description: string; type?: string; state: 'running' | 'done' | 'failed' }
export interface TodoInfo { content: string; status: 'pending' | 'in_progress' | 'completed'; activeForm?: string }

/** Sub-agents (Task / Agent tool calls) and the latest todo list, read from the conversation. */
export function useAgentActivity(messages: ChatMessage[], running: boolean) {
  return useMemo(() => {
    const results = new Map<string, boolean>(); // tool_use id -> isError
    for (const m of messages) for (const b of m.blocks) if (b.type === 'tool_result') results.set(b.toolUseId, b.isError);
    const agents: AgentInfo[] = [];
    let todos: TodoInfo[] = [];
    for (const m of messages) {
      for (const b of m.blocks) {
        if (b.type !== 'tool_use') continue;
        if (b.name === 'Task' || b.name === 'Agent') {
          const done = results.has(b.id);
          agents.push({
            id: b.id,
            description: String(b.input.description ?? b.input.prompt ?? 'Sub-agent').slice(0, 120),
            type: b.input.subagent_type ? String(b.input.subagent_type) : undefined,
            state: done ? (results.get(b.id) ? 'failed' : 'done') : running ? 'running' : 'failed',
          });
        } else if (b.name === 'TodoWrite' && Array.isArray(b.input.todos)) {
          todos = b.input.todos as TodoInfo[];
        }
      }
    }
    const activeAgents = agents.filter((a) => a.state === 'running').length;
    const doneTodos = todos.filter((t) => t.status === 'completed').length;
    return { agents, todos, activeAgents, doneTodos };
  }, [messages, running]);
}

export function AgentMapPanel({ title, model, contextTokens, activity }: {
  title: string; model: string; contextTokens?: number; activity: ReturnType<typeof useAgentActivity>;
}) {
  const { agents, todos, doneTodos } = activity;
  const running = agents.filter((a) => a.state === 'running');
  const earlier = agents.filter((a) => a.state !== 'running');
  return (
    <div className="flex flex-col gap-3 p-1">
      <div className="text-[13px] text-muted px-2">{agents.length + 1} agent{agents.length ? 's' : ''}{running.length ? ` · ${running.length} working` : ''}</div>
      <div className="flex flex-col gap-0.5">
        <div className="flex items-start gap-2.5 px-2 py-1.5">
          <span className="mt-1.5 w-2 h-2 rounded-full bg-fg shrink-0" />
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-fg truncate">{title}</div>
            <div className="text-[12px] text-muted">Main agent · {model}{contextTokens ? ` · ${(contextTokens / 1000).toFixed(1)}k tokens in context` : ''}</div>
          </div>
        </div>
        {[...running, ...earlier].map((a) => (
          <div key={a.id} className="flex items-start gap-2.5 pl-6 pr-2 py-1.5 border-l border-line ml-[11px]">
            <span className={cx('mt-0.5 shrink-0', a.state === 'running' ? 'text-accent' : a.state === 'failed' ? 'text-del' : 'text-ok')}>
              {a.state === 'running' ? <LoaderCircle size={14} className="animate-spin" /> : a.state === 'failed' ? <TriangleAlert size={14} /> : <Check size={14} />}
            </span>
            <div className="min-w-0">
              <div className="text-[13px] text-fg truncate">{a.description}</div>
              <div className="text-[11.5px] text-dim">{a.type ?? 'general-purpose'} · {a.state === 'running' ? 'working' : a.state === 'failed' ? 'stopped' : 'done'}</div>
            </div>
          </div>
        ))}
        {!agents.length && <div className="pl-[30px] text-[12.5px] text-dim">No sub-agents in this session yet.</div>}
      </div>
      <div className="border-t border-line pt-2.5">
        <div className="flex items-center justify-between px-2 pb-1.5 text-[12px] uppercase tracking-[.08em] text-dim">
          <span>Tasks</span>{todos.length > 0 && <span className="normal-case tracking-normal">{doneTodos}/{todos.length} done</span>}
        </div>
        {todos.length ? (
          <ul className="list-none m-0 p-0 flex flex-col">
            {todos.map((t, i) => (
              <li key={i} className={cx('flex items-start gap-2.5 px-2 py-1 text-[13px]', t.status === 'completed' ? 'text-dim line-through' : t.status === 'in_progress' ? 'text-fg' : 'text-soft')}>
                <span className={cx('mt-0.5 shrink-0', t.status === 'in_progress' ? 'text-accent' : t.status === 'completed' ? 'text-ok' : 'text-line3')}>
                  {t.status === 'completed' ? <Check size={14} /> : t.status === 'in_progress' ? <LoaderCircle size={14} className="animate-spin" /> : <CircleDashed size={14} />}
                </span>
                <span className="min-w-0">{t.status === 'in_progress' && t.activeForm ? t.activeForm : t.content}</span>
              </li>
            ))}
          </ul>
        ) : <div className="px-2 text-[12.5px] text-dim">Claude has not made a task list in this session.</div>}
      </div>
    </div>
  );
}

export function AgentButtonIcon() { return <Bot size={16} />; }
