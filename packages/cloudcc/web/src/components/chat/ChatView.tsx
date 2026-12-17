import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Info, LoaderCircle, TerminalSquare, RotateCcw } from 'lucide-react';
import type { Attachment, ChatMessage, EffortLevel, MetaResponse, PermissionMode } from '@shared/api';
import type { useLiveChat } from '../../lib/useChatSocket';
import { Composer } from './Composer';
import { MessageList, PermissionCard } from './Transcript';
import { QuestionCard } from './QuestionCard';
import { AgentsProvider, useSessionAgents } from './AgentMap';
import { ErrorNote, Notice } from '../ui';

type Live = ReturnType<typeof useLiveChat>;

export function ChatView(p: {
  history: ChatMessage[];
  live: Live;
  meta?: MetaResponse;
  projectId?: string | null;
  externalPid?: number;
  /** this chat is open in Claude Code in one of the project's terminals: read only here until it leaves */
  cliTerminal?: { id: string; label: string } | null;
  onOpenCli?: () => void;
  /** CloudCC stopped while Claude was working on this chat */
  cutByRestart?: number;
  onContinue?: () => void;
  isNew: boolean;
  mode: PermissionMode; setMode: (m: PermissionMode) => void;
  model: string; setModel: (m: string) => void;
  effort: EffortLevel; setEffort: (e: EffortLevel) => void;
  ultracode: boolean; setUltracode: (u: boolean) => void;
  onSend: (text: string, attachments: Attachment[]) => void;
  /** new session with more than one Claude profile: pick which account runs it */
  profiles?: { id: string; label: string }[];
  profileId?: string;
  onProfile?: (id: string) => void;
  cwd?: string;
  sessionId?: string;
  title: string;
  onNewSession: () => void;
}) {
  const { live } = p;
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  const messages = useMemo(() => {
    const ids = new Set(live.messages.map((m) => m.id));
    return [...p.history.filter((m) => !ids.has(m.id)), ...live.messages];
  }, [p.history, live.messages]);

  const running = live.state === 'running' || live.state === 'starting';
  const lastAssistant = [...live.messages].reverse().find((m) => m.role === 'assistant');
  const streamingId = running ? lastAssistant?.id : undefined;
  const agents = useSessionAgents(p.profileId, live.sessionId ?? p.sessionId, { working: running || !!p.externalPid, changeKey: messages.length });

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => { stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120; };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages, live.pending]);
  useLayoutEffect(() => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight; }, [p.history.length]);

  return (
    <AgentsProvider value={agents}>
    <div className="flex-1 min-h-0 flex flex-col">
      <div ref={scroller} className="flex-1 min-h-0 overflow-y-auto px-4 min-[900px]:px-6 pt-7 pb-4">
        <div className="chat-col flex flex-col gap-[18px]">
          {p.externalPid && !p.cliTerminal && (
            <Notice icon={<Info size={17} />}>This session is open in another app (PID {p.externalPid}). You can follow it here. Sending a message continues it from CloudCC, so stop it in the other app first to avoid two writers.</Notice>
          )}
          {p.isNew && messages.length === 0 && (
            <div className="text-center text-muted text-[15px] py-16">
              <div className="font-display text-fg text-[22px] mb-2">New session</div>
              Ask Claude anything about this folder. Use <span className="font-mono text-soft">/</span> for commands and <span className="font-mono text-soft">@</span> to mention files.
              {p.profiles && p.profiles.length > 1 && !live.liveId && (
                <div className="mt-6 flex flex-col items-center gap-2.5">
                  <div className="text-[13px] text-dim">Run it with which Claude account?</div>
                  <div role="radiogroup" aria-label="Claude profile" className="flex flex-wrap justify-center gap-2">
                    {p.profiles.map((pr) => (
                      <button key={pr.id} type="button" role="radio" aria-checked={p.profileId === pr.id} onClick={() => p.onProfile?.(pr.id)}
                        className={'inline-flex items-center gap-2 rounded-full border px-4 min-h-10 text-[14px] ' + (p.profileId === pr.id ? 'border-accent bg-accent-bg text-fg' : 'border-line2 bg-transparent text-soft hover:text-fg')}>
                        <span className={'w-2 h-2 rounded-full ' + (p.profileId === pr.id ? 'bg-accent' : 'bg-line3')} />{pr.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          <MessageList messages={messages} streamingId={streamingId} />
          {live.pending.filter((r) => r.toolName !== 'AskUserQuestion').map((r) => <PermissionCard key={r.requestId} req={r} onRespond={(d, msg) => live.respond(r.requestId, d, msg)} />)}
          {running && !live.pending.length && (
            <div className="flex items-center gap-2 text-[13px] text-muted"><LoaderCircle size={15} className="animate-spin text-accent" />{live.state === 'starting' ? 'Starting Claude…' : 'Working…'}</div>
          )}
          {p.cutByRestart && !running && (
            <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-accent-line bg-accent-bg px-3.5 py-2.5 text-[13.5px]">
              <RotateCcw size={16} className="text-accent shrink-0" />
              <span className="flex-1 min-w-[220px] text-soft"><span className="text-fg font-medium">Claude was stopped mid-task</span> because CloudCC restarted at {new Date(p.cutByRestart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. It can pick up from where it stopped.</span>
              <button type="button" onClick={p.onContinue} className="shrink-0 rounded-lg border-0 bg-accent text-white px-3 min-h-9 text-[13px] font-medium hover:brightness-110">Continue</button>
            </div>
          )}
          {live.error && <ErrorNote>{live.error}</ErrorNote>}
        </div>
      </div>
      <div className="px-3 min-[900px]:px-6 pb-4 pt-1 shrink-0" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
        <div className="chat-col">
          {/* Claude's questions sit just above the message box, fixed at the bottom; the chat scrolls behind them */}
          {live.pending.filter((r) => r.toolName === 'AskUserQuestion').slice(0, 1).map((r) => (
            <div key={r.requestId} className="relative z-10 -mt-3 mb-2 max-h-[min(60dvh,560px)] overflow-y-auto rounded-xl shadow-[0_-12px_40px_rgba(0,0,0,.45)]">
              <QuestionCard req={r} onAnswer={(a, n) => live.answer(r.requestId, a, n)} />
            </div>
          ))}
          {p.cliTerminal && (
            <div role="status" className="mb-2 flex items-center gap-3 rounded-xl border border-accent-line bg-accent-bg px-3.5 py-2.5 text-[13.5px]">
              <TerminalSquare size={17} className="text-accent shrink-0" />
              <span className="flex-1 min-w-0 text-soft"><span className="text-fg font-medium">This chat is open in the Terminal.</span> Messages from it show here as they come. Leave Claude there (/exit) to write here again.</span>
              <button type="button" onClick={p.onOpenCli} className="shrink-0 rounded-lg border-0 bg-accent text-white px-3 min-h-9 text-[13px] font-medium hover:brightness-110">Go to Terminal</button>
            </div>
          )}
          <Composer meta={p.meta} running={running} disabled={!!p.cliTerminal} disabledText={p.cliTerminal ? 'Open in the Terminal. Read only here.' : undefined}
            mode={p.mode} onMode={p.setMode} model={p.model} onModel={p.setModel} effort={p.effort} onEffort={p.setEffort} ultracode={p.ultracode} onUltracode={p.setUltracode} stopping={live.interrupting}
            usage={live.usage} projectId={p.projectId} cwd={p.cwd} profileId={p.profileId} sessionId={live.sessionId ?? p.sessionId} title={p.title} messages={messages}
            onSend={p.onSend} onStop={live.interrupt} onNewSession={p.onNewSession} onExport={() => exportMarkdown(p.title, messages)} />
        </div>
      </div>
    </div>
    </AgentsProvider>
  );
}

/** Download the conversation as Markdown (text, tool calls and results in short). */
function exportMarkdown(title: string, messages: ChatMessage[]) {
  const out: string[] = [`# ${title}`, ''];
  for (const m of messages) {
    for (const b of m.blocks) {
      if (b.type === 'text' && b.text.trim()) out.push(m.role === 'user' ? `**You:** ${b.text.trim()}` : b.text.trim(), '');
      else if (b.type === 'tool_use') out.push(`> Tool: ${b.name} ${JSON.stringify(b.input).slice(0, 300)}`, '');
      else if (b.type === 'notice') out.push(`_${b.text}_`, '');
    }
  }
  const blob = new Blob([out.join('\n')], { type: 'text/markdown' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${title.replace(/[^\w.-]+/g, '-').slice(0, 60) || 'session'}.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
