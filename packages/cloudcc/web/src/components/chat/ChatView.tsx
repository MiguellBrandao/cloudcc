import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Info, LoaderCircle, TerminalSquare, RotateCcw } from 'lucide-react';
import type { Attachment, ChatMessage, EffortLevel, MetaResponse, PermissionMode } from '@shared/api';
import type { useLiveChat } from '../../lib/useChatSocket';
import { Composer } from './Composer';
import { MessageList, PermissionCard } from './Transcript';
import { QuestionCard } from './QuestionCard';
import { AgentsProvider, useSessionAgents } from './AgentMap';
import { ErrorNote, Notice } from '../ui';
import { Trans, useTranslation } from 'react-i18next';
import i18n from '../../i18n';
import { noticeText, taskLineText } from '../../i18n/server';
import { formatTime } from '../../lib/format';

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
  onSend: (text: string, attachments: Attachment[]) => void | Promise<boolean>;
  /** new session with more than one Claude profile: pick which account runs it */
  profiles?: { id: string; label: string }[];
  profileId?: string;
  onProfile?: (id: string) => void;
  cwd?: string;
  sessionId?: string;
  title: string;
  onNewSession: () => void;
}) {
  const { t } = useTranslation(['chat', 'common']);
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
            <Notice icon={<Info size={17} />}>{t('session.openElsewhere', { pid: p.externalPid })}</Notice>
          )}
          {p.isNew && messages.length === 0 && (
            <div className="text-center text-muted text-[15px] py-16">
              <div className="font-display text-fg text-[22px] mb-2">{t('session.newTitle')}</div>
              <Trans ns="chat" i18nKey="session.newHint" components={{ k: <span className="font-mono text-soft" /> }} />
              {p.profiles && p.profiles.length > 1 && !live.liveId && (
                <div className="mt-6 flex flex-col items-center gap-2.5">
                  <div className="text-[13px] text-dim">{t('session.whichAccount')}</div>
                  <div role="radiogroup" aria-label={t('session.profile')} className="flex flex-wrap justify-center gap-2">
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
            <div className="flex items-center gap-2 text-[13px] text-muted"><LoaderCircle size={15} className="animate-spin text-accent" />{live.state === 'starting' ? t('session.startingClaude') : t('session.working')}</div>
          )}
          {p.cutByRestart && !running && (
            <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-accent-line bg-accent-bg px-3.5 py-2.5 text-[13.5px]">
              <RotateCcw size={16} className="text-accent shrink-0" />
              <span className="flex-1 min-w-[220px] text-soft"><Trans ns="chat" i18nKey="session.cutByRestart" values={{ time: formatTime(p.cutByRestart) }} components={{ b: <span className="text-fg font-medium" /> }} /></span>
              <button type="button" onClick={p.onContinue} className="shrink-0 rounded-lg border-0 bg-accent text-white px-3 min-h-9 text-[13px] font-medium hover:brightness-110">{t('common:actions.continue')}</button>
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
              <span className="flex-1 min-w-0 text-soft"><Trans ns="chat" i18nKey="session.openInTerminal" components={{ b: <span className="text-fg font-medium" /> }} /></span>
              <button type="button" onClick={p.onOpenCli} className="shrink-0 rounded-lg border-0 bg-accent text-white px-3 min-h-9 text-[13px] font-medium hover:brightness-110">{t('session.goToTerminal')}</button>
            </div>
          )}
          <Composer meta={p.meta} running={running} disabled={!!p.cliTerminal} disabledText={p.cliTerminal ? t('session.readOnly') : undefined}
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
      if (b.type === 'text' && b.text.trim()) {
        const text = b.task ? taskLineText(b.task, b.text.trim()) : b.text.trim();
        out.push(m.role === 'user' ? i18n.t('chat:export.you', { text }) : text, '');
      }
      else if (b.type === 'tool_use') out.push(i18n.t('chat:export.tool', { name: b.name, input: JSON.stringify(b.input).slice(0, 300) }), '');
      else if (b.type === 'notice') out.push(`_${noticeText(b)}_`, '');
    }
  }
  const blob = new Blob([out.join('\n')], { type: 'text/markdown' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${title.replace(/[^\w.-]+/g, '-').slice(0, 60) || 'session'}.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
