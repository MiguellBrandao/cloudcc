import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp, Bot, Check, ChevronDown, File as FileIcon, Hand, Image as ImageIcon, ListTodo, Loader2, Mic, Paperclip, Pencil, Square, SquareSlash, X, Zap,
} from 'lucide-react';
import type { Attachment, ChatMessage, CommandInfo, EffortLevel, FileEntry, MetaResponse, PermissionMode } from '@shared/api';
import { api, qs } from '../../lib/api';
import { useApp } from '../../lib/appContext';
import { fileToBase64, formatNumber } from '../../lib/format';
import { useIsMobile } from '../../lib/useMedia';
import { cx } from '../ui';
import { FloatBox } from '../FloatBox';
import { UsageBox } from '../UsageWidgets';
import { AgentMapPanel, useAgentActivity } from './AgentMap';
import { InstructionsBox, McpBox, SlashCommandsBox, StatusBox, mergeCommands } from './Panels';
import { EffortSlider, ModelMenu, effortLabel, modelLabelFor } from './ModelMenu';
import { Trans, useTranslation } from 'react-i18next';
import { useDictation } from '../../lib/dictation';
import i18n from '../../i18n';

export const MODE_ORDER: PermissionMode[] = ['auto', 'plan', 'acceptEdits', 'default'];
// The mode button is always plain grey; the mode shows in the send button's colour instead.
const NEUTRAL_DESK = 'bg-transparent text-soft hover:bg-hover hover:text-fg';
const NEUTRAL_CHIP = 'bg-transparent border-line2 text-soft';
// label and hint: chat.json mode.<key>.label / .hint
const MODE_UI: Record<string, { key: 'auto' | 'plan' | 'acceptEdits' | 'default' | 'bypassPermissions'; icon: React.ReactNode; desk: string; chip: string; send: string }> = {
  auto: { key: 'auto', icon: <Zap size={15} />, desk: NEUTRAL_DESK, chip: NEUTRAL_CHIP, send: 'bg-accent text-white' },
  plan: { key: 'plan', icon: <ListTodo size={15} />, desk: NEUTRAL_DESK, chip: NEUTRAL_CHIP, send: 'bg-[#2563eb] text-white' },
  acceptEdits: { key: 'acceptEdits', icon: <Pencil size={15} />, desk: NEUTRAL_DESK, chip: NEUTRAL_CHIP, send: 'bg-white text-black' },
  default: { key: 'default', icon: <Hand size={15} />, desk: NEUTRAL_DESK, chip: NEUTRAL_CHIP, send: 'bg-accent text-white' },
  bypassPermissions: { key: 'bypassPermissions', icon: <Zap size={15} />, desk: NEUTRAL_DESK, chip: NEUTRAL_CHIP, send: 'bg-accent text-white' },
};

export interface ComposerProps {
  meta?: MetaResponse;
  running: boolean;
  disabled?: boolean;
  /** placeholder while disabled, instead of "Connecting…" */
  disabledText?: string;
  mode: PermissionMode;
  onMode: (m: PermissionMode) => void;
  model: string;
  onModel: (m: string) => void;
  effort: EffortLevel;
  onEffort: (e: EffortLevel) => void;
  ultracode: boolean;
  onUltracode: (u: boolean) => void;
  /** Stop was pressed and the turn has not ended yet */
  stopping?: boolean;
  usage?: { contextTokens: number; contextWindow: number; costUsd?: number };
  projectId?: string | null;
  cwd?: string;
  profileId?: string;
  sessionId?: string;
  title: string;
  messages: ChatMessage[];
  /** may answer later: false puts the text and attachments back (the send was cancelled, e.g. at the trust step) */
  onSend: (text: string, attachments: Attachment[]) => void | Promise<boolean>;
  onStop: () => void;
  onNewSession: () => void;
  onExport: () => void;
}

type Panel = 'none' | 'mode' | 'commands' | 'mention' | 'model' | 'mcp' | 'slash-list' | 'status' | 'agents' | 'usage' | 'instructions';
type LocalAction = Panel | 'new' | 'export' | 'help';

const sourceGroup = (s: NonNullable<CommandInfo['source']>) => i18n.t(`chat:composer.source.${s}`);
const SOURCE_ORDER: NonNullable<CommandInfo['source']>[] = ['project', 'user', 'plugin', 'builtin'];

interface MenuItem { id: string; group: string; label: string; hint?: React.ReactNode; keywords?: string; run: () => void; right?: React.ReactNode }

// Commands typed in full that CloudCC answers itself with a panel, like the VS Code extension does.
const LOCAL: Record<string, LocalAction> = {
  mcp: 'mcp', model: 'model', status: 'status', context: 'status', agents: 'agents', tasks: 'agents', usage: 'usage', memory: 'instructions',
  clear: 'new', new: 'new', export: 'export', help: 'help', commands: 'slash-list', skills: 'slash-list',
};

export function Composer(p: ComposerProps) {
  const { t: tr } = useTranslation(['chat', 'common']);
  const { status, overview } = useApp();
  const mobile = useIsMobile();
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [panel, setPanel] = useState<Panel>('none');
  // The menu opened from the "/" button keeps the text and has its own filter box.
  const [menuQ, setMenuQ] = useState<string | null>(null);
  const [mentionItems, setMentionItems] = useState<FileEntry[]>([]);
  const [sel, setSel] = useState(0);
  const [cmds, setCmds] = useState<CommandInfo[] | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const activity = useAgentActivity(p.messages);

  const typedSlash = /^\/(\S*)$/.exec(text)?.[1];
  const slashQuery = menuQ ?? typedSlash;
  const mentionMatch = /(?:^|\s)@([^\s@]*)$/.exec(text);
  const target = { profileId: p.profileId, ...(p.projectId ? { projectId: p.projectId } : { cwd: p.cwd }) };
  const close = () => { setPanel('none'); setMenuQ(null); };

  // open/close the typing panels
  // Set state only on a real change: a no-op update on every key press adds up to nested renders.
  const typingPanel: Panel | null = typedSlash !== undefined ? 'commands' : mentionMatch && p.projectId ? 'mention' : null;
  useEffect(() => {
    if (menuQ !== null) {
      // "/" typed in the message box while the button's menu is open: the typed menu takes over
      if (typedSlash !== undefined) { setMenuQ(null); setPanel('commands'); setSel(0); }
      return;
    }
    const next = typingPanel ?? (panel === 'commands' || panel === 'mention' ? 'none' : panel);
    if (next !== panel) { setPanel(next); setSel(0); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  useEffect(() => { if (panel === 'commands' && menuQ === null) setSel(0); }, [typedSlash]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setSel(0), [menuQ]);

  // Close panels that sit above the box on a click elsewhere. Capture phase, so it runs before React
  // re-renders the menu (a clicked item is gone from the page by the time a bubbling listener runs).
  useEffect(() => {
    if (panel === 'none') return;
    const h = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (boxRef.current?.contains(t) || t.closest?.('[role=dialog]')) return;
      close();
    };
    document.addEventListener('mousedown', h, true);
    return () => document.removeEventListener('mousedown', h, true);
  }, [panel]);

  // the folder's slash commands (skills, custom and plugin commands), read again each time a menu opens so a plugin
  // installed meanwhile shows up (the server caches the list and drops it on every plugin change); the old list
  // stays on screen until the new one arrives
  useEffect(() => {
    if (panel !== 'commands' && panel !== 'slash-list') return;
    let alive = true;
    api.get<CommandInfo[]>('/api/commands' + qs(target)).then((l) => { if (alive) setCmds(l); }).catch(() => { if (alive) setCmds((c) => c ?? []); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel, p.profileId, p.projectId, p.cwd]);

  const mentionQuery = mentionMatch?.[1] ?? '';
  useEffect(() => {
    if (panel !== 'mention' || !p.projectId) return;
    const dir = mentionQuery.includes('/') ? mentionQuery.slice(0, mentionQuery.lastIndexOf('/')) : '';
    const needle = mentionQuery.slice(mentionQuery.lastIndexOf('/') + 1).toLowerCase();
    const t = setTimeout(() => {
      api.get<{ entries: FileEntry[] }>('/api/files/list' + qs({ root: p.projectId!, path: dir }))
        .then((r) => setMentionItems(r.entries.filter((e) => e.name.toLowerCase().includes(needle)).slice(0, 8))).catch(() => setMentionItems([]));
    }, 120);
    return () => clearTimeout(t);
  }, [panel, mentionQuery, p.projectId]);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 240) + 'px';
  }, [text]);

  const addFiles = async (files: FileList | File[]) => {
    const list: Attachment[] = [];
    for (const f of Array.from(files)) {
      if (f.size > 20 * 1024 * 1024) continue;
      list.push({ name: f.name || 'pasted-image.png', mediaType: f.type || 'application/octet-stream', dataBase64: await fileToBase64(f) });
    }
    setAttachments((a) => [...a, ...list]);
  };

  const cycle = () => p.onMode(MODE_ORDER[(MODE_ORDER.indexOf(p.mode) + 1) % MODE_ORDER.length]);
  const dictation = useDictation(setText, p.profileId);
  const canDictate = dictation.available;
  const liveFrom = dictation.liveFrom ?? 0;
  const liveTo = text.length - dictation.liveTail;
  const live = dictation.liveFrom !== null && liveTo > liveFrom;
  const mirrorRef = useRef<HTMLDivElement>(null);
  // Where the cursor was when the mic was pressed: dictation goes there. Null (field not in use) means the end.
  const caretRef = useRef<{ start: number; end: number } | null>(null);
  const rememberCaret = () => {
    const ta = taRef.current;
    caretRef.current = ta && document.activeElement === ta ? { start: ta.selectionStart, end: ta.selectionEnd } : null;
  };
  const startOrStopDictation = () => {
    if (dictation.listening) { dictation.stop(); return; }
    const c = caretRef.current;
    caretRef.current = null;
    if (!c || c.start >= text.length) dictation.start(text);
    else dictation.start(text.slice(0, c.start), text.slice(c.end));
  };
  // When dictation ends, leave the cursor right after the dictated words.
  const wasLive = useRef(false);
  useEffect(() => {
    const on = dictation.liveFrom !== null;
    if (wasLive.current && !on && dictation.liveTail > 0) {
      const ta = taRef.current;
      const at = text.length - dictation.liveTail;
      if (ta) { ta.focus(); ta.setSelectionRange(at, at); }
    }
    wasLive.current = on;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dictation.liveFrom]);
  // A typed "/…" is replaced; text written before opening the menu with the button is kept.
  const dropSlash = () => { if (menuQ === null) setText(''); };
  const runLocal = (k: LocalAction) => {
    dropSlash();
    setMenuQ(null);
    if (k === 'new') { setPanel('none'); p.onNewSession(); return; }
    if (k === 'export') { setPanel('none'); p.onExport(); return; }
    if (k === 'help') { setPanel('none'); window.open('https://code.claude.com/docs', '_blank', 'noopener'); return; }
    setPanel(k); setSel(0);
  };
  const insertCommand = (name: string) => {
    setText((t) => (menuQ !== null && t.trim() ? `/${name} ${t.replace(/^\/\S*\s*/, '')}` : `/${name} `));
    close();
    requestAnimationFrame(() => taRef.current?.focus());
  };
  const pickCommand = (name: string) => (LOCAL[name] ? runLocal(LOCAL[name]) : insertCommand(name));

  const submit = () => {
    const t = text.trim();
    if ((!t && !attachments.length) || p.disabled) return;
    const local = /^\/([\w-]+)$/.exec(t)?.[1];
    if (local && LOCAL[local] && !attachments.length) { setText(''); runLocal(LOCAL[local]); return; }
    if (dictation.listening) dictation.stop();
    const sent = p.onSend(t, attachments);
    const files = attachments;
    setText('');
    setAttachments([]);
    close();
    void sent?.then((ok) => {
      if (ok) return;
      // nothing typed meanwhile: give the message back as it was
      setText((cur) => cur || t);
      setAttachments((cur) => (cur.length ? cur : files));
    });
  };

  // ---- the "/" menu ----
  const modelLabel = modelLabelFor(p.model, p.meta);
  const items = useMemo<MenuItem[]>(() => {
    const q = (slashQuery ?? '').toLowerCase().replace(/^\//, '');
    const modeUi = MODE_UI[p.mode] ?? MODE_UI.default;
    const g = (k: 'context' | 'session' | 'model' | 'customize' | 'account' | 'support') => tr(`composer.group.${k}`);
    const m = (k: string) => tr(`composer.menu.${k as 'attach'}`);
    const base: MenuItem[] = [
      { id: 'attach', group: g('context'), label: m('attach'), keywords: 'upload image', run: () => { dropSlash(); close(); fileRef.current?.click(); } },
      ...(p.projectId ? [{ id: 'mention', group: g('context'), label: m('mention'), keywords: '@', run: () => { setText((t) => (menuQ !== null ? `${t}${t && !t.endsWith(' ') ? ' ' : ''}@` : '@')); close(); taRef.current?.focus(); } }] : []),
      { id: 'new', group: g('session'), label: m('new'), hint: m('newHint'), keywords: 'clear', run: () => runLocal('new') },
      { id: 'compact', group: g('session'), label: m('compact'), hint: m('compactHint'), run: () => { dropSlash(); close(); p.onSend('/compact', []); } },
      { id: 'export', group: g('session'), label: m('export'), hint: m('exportHint'), run: () => runLocal('export') },
      { id: 'agents', group: g('session'), label: m('agents'), hint: activity.agents.length || activity.todos.length ? tr('composer.menu.agentsCount', { count: activity.agents.length, done: activity.doneTodos, total: activity.todos.length }) : m('agentsHint'), keywords: 'todo', run: () => runLocal('agents') },
      { id: 'model', group: g('model'), label: m('model'), right: <span className="text-muted text-[12px]">{modelLabel}</span>, run: () => runLocal('model') },
      { id: 'effort', group: g('model'), label: tr('composer.menu.effort', { effort: effortLabel(p.effort) }), keywords: 'thinking reasoning', right: <EffortSlider value={p.effort} efforts={p.meta?.efforts} onChange={p.onEffort} />, run: () => {
        const list = p.meta?.efforts ?? ['low', 'medium', 'high', 'xhigh', 'max'];
        p.onEffort(list[(list.indexOf(p.effort) + 1) % list.length]);
      } },
      { id: 'mode', group: g('model'), label: tr('composer.menu.mode', { mode: tr(`mode.${modeUi.key}.label`) }), hint: tr(`mode.${modeUi.key}.hint`), keywords: 'permission auto plan manual', run: cycle },
      { id: 'mcp', group: g('customize'), label: m('mcp'), hint: m('mcpHint'), run: () => runLocal('mcp') },
      { id: 'slash', group: g('customize'), label: m('slash'), hint: m('slashHint'), keywords: 'skills commands', run: () => runLocal('slash-list') },
      { id: 'instructions', group: g('customize'), label: m('instructions'), hint: 'CLAUDE.md', keywords: 'claude.md memory', run: () => runLocal('instructions') },
      { id: 'usage', group: g('account'), label: m('usage'), hint: m('usageHint'), run: () => runLocal('usage') },
      { id: 'status', group: g('support'), label: m('status'), hint: m('statusHint'), keywords: 'context', run: () => runLocal('status') },
      { id: 'help', group: g('support'), label: m('help'), run: () => runLocal('help') },
    ];
    const match = (i: MenuItem) => !q || i.label.toLowerCase().includes(q) || i.id.includes(q) || (i.keywords ?? '').includes(q);
    const out = base.filter(match);
    const cmdItem = (c: CommandInfo): MenuItem => ({ id: 'cmd-' + c.name, group: sourceGroup(c.source ?? 'builtin'), label: '/' + c.name, hint: c.description, run: () => insertCommand(c.name) });
    if (q) {
      // the folder's own skills and commands first, then the user's, plugins and Claude Code's
      const extra = mergeCommands(cmds ?? []).filter((c) => !LOCAL[c.name] && c.name.toLowerCase().includes(q))
        .sort((a, b) => SOURCE_ORDER.indexOf(a.source ?? 'builtin') - SOURCE_ORDER.indexOf(b.source ?? 'builtin')).slice(0, 16);
      out.push(...extra.map(cmdItem));
    } else {
      // just "/": the project's skills and commands are listed straight away, above the rest
      const project = (cmds ?? []).filter((c) => c.source === 'project' && !LOCAL[c.name]);
      out.unshift(...project.map(cmdItem));
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slashQuery, menuQ, cmds, p.model, p.effort, p.mode, p.meta, p.projectId, activity, modelLabel, tr]);

  const pickMention = (e: FileEntry) => {
    const replacement = e.type === 'dir' ? `@${e.path}/` : `@${e.path} `;
    setText((t) => t.replace(/@([^\s@]*)$/, replacement));
    if (e.type !== 'dir') setPanel('none');
    taRef.current?.focus();
  };

  // arrow keys and Enter in the "/" menu, from the textarea or from the menu's own filter box
  const menuKeys = (e: React.KeyboardEvent): boolean => {
    if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); setSel((s) => (s + 1) % items.length); return true; }
    if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); setSel((s) => (s - 1 + items.length) % items.length); return true; }
    if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey) {
      e.preventDefault();
      const exact = menuQ === null ? /^\/([\w:-]+)$/.exec(text)?.[1] : undefined;
      if (e.key === 'Enter' && exact && LOCAL[exact]) { setText(''); runLocal(LOCAL[exact]); return true; }
      if (e.key === 'Enter' && exact && (cmds ?? []).some((c) => c.name === exact)) { submit(); return true; }
      if (items[sel]) { items[sel].run(); return true; }
      if (e.key === 'Enter' && menuQ === null) submit();
      return true;
    }
    if (e.key === 'Escape') { e.preventDefault(); close(); if (menuQ !== null) taRef.current?.focus(); return true; }
    return false;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (panel === 'commands' && menuQ === null && menuKeys(e)) return;
    if (panel === 'mention' && mentionItems.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => (s + 1) % mentionItems.length); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => (s - 1 + mentionItems.length) % mentionItems.length); return; }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); pickMention(mentionItems[sel]); return; }
    }
    if (e.key === 'Escape') {
      if (panel !== 'none') { close(); return; }
      if (p.running) { if (!p.stopping) p.onStop(); return; }
    }
    if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); cycle(); return; }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !mobile) { e.preventDefault(); submit(); }
  };

  const mode = MODE_UI[p.mode] ?? MODE_UI.default;
  const canSend = !p.disabled && (!!text.trim() || attachments.length > 0);
  // While Claude works and the box is empty, the send button becomes Stop.
  const showStop = p.running && !canSend;
  const profileLabel = overview?.profiles.find((x) => x.id === p.profileId)?.label;
  const toggle = (k: Panel) => { setMenuQ(null); setPanel((x) => (x === k ? 'none' : k)); };
  const openMenu = () => {
    if (panel === 'commands' && menuQ !== null) { close(); return; }
    // a typed "/…" moves into the menu's own filter box, so only one menu is ever open
    if (typedSlash !== undefined) { setText(''); setMenuQ(typedSlash); } else setMenuQ('');
    setPanel('commands'); setSel(0);
  };

  // Desktop: plain buttons. Phone: chips with a border that always fit the width.
  const btn = mobile
    ? 'h-9 rounded-full px-3 text-[13px] border border-line2 bg-transparent'
    : 'h-9 rounded-lg px-2.5 text-[13px] border-0 bg-transparent hover:bg-hover';
  const roundSend = mobile ? 'rounded-full' : 'rounded-[10px]';
  const sendBtn = showStop ? (
    <button type="button" aria-label={p.stopping ? tr('composer.stopping') : tr('composer.stopClaude')} title={p.stopping ? tr('composer.stoppingEllipsis') : tr('composer.stopEsc')} onClick={p.onStop} disabled={p.stopping}
      className={cx('shrink-0 w-10 h-10 border-0 inline-flex items-center justify-center hover:brightness-110 disabled:opacity-50', mode.send, ' disabled:hover:brightness-100', roundSend)}><Square size={13} fill="currentColor" strokeWidth={0} /></button>
  ) : (
    <button type="button" aria-label={tr('composer.send')} onClick={submit} disabled={!canSend}
      className={cx('shrink-0 w-10 h-10 border-0 inline-flex items-center justify-center hover:brightness-110 disabled:opacity-60', mode.send, ' disabled:hover:brightness-100', roundSend)}><ArrowUp size={18} strokeWidth={2.4} /></button>
  );
  const slashBtn = (
    <button type="button" onClick={openMenu} aria-expanded={panel === 'commands' && menuQ !== null} aria-label={tr('composer.commands')} title={tr('composer.commandsSlash')}
      className={cx('shrink-0 inline-flex items-center justify-center text-soft hover:text-fg', btn, mobile ? 'w-9 px-0' : 'w-9 px-0', panel === 'commands' && menuQ !== null && 'bg-raised text-fg')}>
      <SquareSlash size={17} />
    </button>
  );
  const agentBtn = (
    <button type="button" onClick={() => toggle('agents')} aria-expanded={panel === 'agents'} title={tr('composer.menu.agents')}
      className={cx('shrink-0 inline-flex items-center gap-1.5 text-soft hover:text-fg', btn, panel === 'agents' && 'bg-raised text-fg')}>
      <Bot size={16} className={activity.activeAgents ? 'text-accent' : undefined} />
      {activity.activeAgents > 0 ? <span className="text-accent tabular-nums">{activity.activeAgents}</span>
        : activity.todos.length > 0 ? <span className="tabular-nums">{activity.doneTodos}/{activity.todos.length}</span>
          : <span className={mobile ? 'max-[380px]:hidden' : 'max-[1100px]:hidden'}>{tr('composer.agents')}</span>}
    </button>
  );
  const modelBtn = (
    <button type="button" onClick={() => toggle('model')} aria-expanded={panel === 'model'}
      className={cx('inline-flex items-center gap-1.5 text-fg min-w-0', btn, mobile ? 'shrink' : 'shrink-0', panel === 'model' && 'bg-raised')}>
      <span className="truncate">{modelLabel}<span className="text-muted"> · {effortLabel(p.effort)}</span></span><ChevronDown size={14} className="shrink-0 text-muted" />
    </button>
  );
  const micBtn = canDictate && (
    <button type="button" onPointerDown={rememberCaret} onClick={startOrStopDictation} aria-pressed={dictation.listening} disabled={dictation.finishing}
      aria-label={tr(dictation.finishing ? 'composer.mic.finishing' : dictation.listening ? 'composer.mic.stop' : 'composer.mic.start')}
      title={tr(dictation.finishing ? 'composer.mic.finishing' : dictation.listening ? 'composer.mic.stop' : 'composer.mic.start')}
      className={cx('shrink-0 inline-flex items-center justify-center border-0', mobile ? 'w-10 h-10 rounded-full' : 'w-9 h-9 rounded-lg',
        dictation.finishing ? 'bg-transparent text-muted' : dictation.listening ? 'bg-transparent text-info hover:bg-hover' : 'bg-transparent text-soft hover:text-fg hover:bg-hover')}>
      {dictation.finishing ? <Loader2 size={mobile ? 18 : 16} className="animate-spin" /> : <Mic size={mobile ? 19 : 17} />}
    </button>
  );
  const dictationError = (e: string) => {
    if ((e === 'not-allowed' || e === 'service-not-allowed') && !window.isSecureContext) return tr('composer.mic.insecure');
    if (e === 'not-allowed' || e === 'service-not-allowed') return tr('composer.mic.denied');
    if (e === 'no-mic') return tr('composer.mic.noMic');
    if (e.startsWith('claude.')) return tr(`composer.mic.claude.${e.slice(7)}`, { defaultValue: tr('composer.mic.claude.failed') });
    return tr('composer.mic.error', { error: e });
  };
  const insecureMic = !!dictation.error && /not-allowed/.test(dictation.error) && !window.isSecureContext;
  const dictationNote = (dictation.error || dictation.note) && (
    <div role="status" className={cx('flex items-center gap-2 text-[12.5px]', dictation.error ? 'text-del' : 'text-muted')}>
      <span className="flex-1">
        {dictation.error ? dictationError(dictation.error) : tr('composer.mic.fallback')}
        {/* on a plain http:// address the browser refuses the microphone without asking: offer this PC's localhost */}
        {insecureMic && <> <a href={`http://localhost:${location.port}${location.pathname}${location.search}`} className="underline text-fg">{tr('composer.mic.openLocal')}</a></>}
      </span>
      <button type="button" onClick={dictation.clearError} className="border-0 bg-transparent text-muted hover:text-fg p-0"><X size={13} /></button>
    </div>
  );
  const modeBtn = (
    <button type="button" onClick={() => toggle('mode')} aria-expanded={panel === 'mode'} title={tr('composer.modeTitle', { hint: tr(`mode.${mode.key}.hint`) })}
      className={cx('shrink-0 inline-flex items-center gap-1.5', mobile ? `h-9 rounded-full px-3 text-[13px] border ${mode.chip}` : `h-9 rounded-lg px-2.5 text-[13px] border-0 ${mode.desk}`)}>
      {mode.icon}<span className={mobile ? 'max-[360px]:hidden' : undefined}>{tr(`mode.${mode.key}.label`)}</span>
    </button>
  );
  const attachList = attachments.length > 0 && (
    <div className="flex gap-1.5 flex-wrap">
      {attachments.map((a, i) => (
        <span key={i} className="inline-flex gap-1.5 items-center text-[12px] text-soft bg-raised rounded-md pl-2 pr-1 py-1 max-w-[240px]">
          {a.mediaType.startsWith('image/') ? <ImageIcon size={12} /> : <Paperclip size={12} />}<span className="truncate">{a.name}</span>
          <button type="button" aria-label={tr('composer.removeAttachment', { name: a.name })} onClick={() => setAttachments((l) => l.filter((_, j) => j !== i))} className="w-5 h-5 inline-flex items-center justify-center bg-transparent border-0 text-dim hover:text-fg"><X size={12} /></button>
        </span>
      ))}
    </div>
  );
  const textarea = (
    <>
      <label htmlFor="composer" className="sr-only">{tr('composer.message')}</label>
      {/* While dictating, the words still being heard show dimmer; a copy of the text behind the field draws the colors. */}
      <div className={cx('relative min-w-0', mobile ? 'flex-1 flex' : 'flex flex-col')}>
        {live && (
          <div ref={mirrorRef} aria-hidden className={cx('absolute inset-0 overflow-hidden pointer-events-none whitespace-pre-wrap break-words text-fg', mobile ? 'text-[16px] leading-normal py-2' : 'text-[15px] leading-relaxed')}>
            {text.slice(0, liveFrom)}<span className="text-muted">{text.slice(liveFrom, liveTo)}</span>{text.slice(liveTo)}{'\u200b'}
          </div>
        )}
        <textarea id="composer" ref={taRef} rows={mobile ? 1 : 2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown}
          onScroll={(e) => { if (mirrorRef.current) mirrorRef.current.scrollTop = e.currentTarget.scrollTop; }}
          onPaste={(e) => { const files = Array.from(e.clipboardData.files); if (files.length) { e.preventDefault(); void addFiles(files); } }}
          placeholder={p.disabled ? (p.disabledText ?? tr('common:status.connecting')) : p.running ? tr('composer.placeholderRunning') : mobile ? tr('composer.placeholderMobile') : tr('composer.placeholder')}
          className={cx('relative w-full bg-transparent border-0 resize-none outline-none focus-visible:outline-none placeholder:text-dim', live ? 'text-transparent caret-fg' : 'text-fg', mobile ? 'flex-1 min-w-0 text-[16px] leading-normal py-2' : 'text-[15px] leading-relaxed')} />
      </div>
    </>
  );
  const ctx = p.usage?.contextWindow ? tr('composer.status.contextValue', { used: formatNumber(p.usage.contextTokens / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), total: formatNumber(Math.round(p.usage.contextWindow / 1000)), percent: Math.round((p.usage.contextTokens / p.usage.contextWindow) * 100) }) : tr('composer.status.contextPending');

  return (
    <div className="relative min-w-0" ref={boxRef}>
      <input ref={fileRef} type="file" multiple hidden onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ''; }} />

      {panel === 'commands' && (
        <Floating>
          {menuQ !== null ? (
            <div className="p-2 pb-1.5 border-b border-line shrink-0">
              <label className="flex items-center gap-2 bg-bg border border-info/70 rounded-lg px-2.5 min-h-9 text-muted">
                <SquareSlash size={14} />
                <input autoFocus value={menuQ} onChange={(e) => setMenuQ(e.target.value)} onKeyDown={(e) => { menuKeys(e); }} placeholder={tr('composer.filterPlaceholder')} aria-label={tr('composer.filterLabel')}
                  className="flex-1 min-w-0 bg-transparent border-0 outline-none focus-visible:outline-none text-fg text-[14px]" />
              </label>
            </div>
          ) : (
            <div className="px-3.5 pt-2.5 pb-2 text-[13px] text-muted border-b border-line shrink-0">{slashQuery ? <Trans ns="chat" i18nKey="composer.filter" values={{ query: '/' + slashQuery }} components={{ q: <span className="text-fg font-mono" /> }} /> : tr('composer.typeToFilter')}</div>
          )}
          <div className="overflow-y-auto p-1.5" role="listbox" aria-label={tr('composer.commands')}>
            {items.length === 0 && <div className="px-3 py-4 text-[13px] text-muted">{menuQ !== null ? tr('composer.noMatch') : tr('composer.noMatchSend')}</div>}
            {items.map((it, i) => (
              <div key={it.id}>
                {(i === 0 || items[i - 1].group !== it.group) && <div className={cx('px-2.5 pb-1 text-[12px] text-dim', i > 0 && 'pt-2.5 mt-1 border-t border-line')}>{it.group}</div>}
                <div role="option" aria-selected={i === sel} onMouseMove={() => setSel(i)} onClick={() => it.run()}
                  onMouseDown={(e) => e.preventDefault()}
                  className={cx('flex items-center gap-3 px-2.5 min-h-9 rounded-lg cursor-pointer text-[14px]', i === sel ? 'bg-raised text-fg ring-1 ring-line3' : 'text-soft')}>
                  <span className={cx('shrink-0', it.id.startsWith('cmd-') && 'font-mono text-accent')}>{it.label}</span>
                  <span className="text-[12.5px] text-dim truncate flex-1 min-w-0">{it.hint}</span>
                  {it.right}
                </div>
              </div>
            ))}
          </div>
        </Floating>
      )}
      {panel === 'mention' && mentionItems.length > 0 && (
        <Floating narrow>
          <div className="overflow-y-auto p-1.5">
            {mentionItems.map((e, i) => (
              <button key={e.path} type="button" onMouseDown={(ev) => { ev.preventDefault(); pickMention(e); }}
                className={cx('w-full flex gap-2.5 text-left px-2.5 min-h-9 items-center rounded-lg border-0 font-mono text-[13px]', i === sel ? 'bg-raised text-fg' : 'bg-transparent text-soft hover:bg-hover')}>
                <FileIcon size={14} className="text-dim shrink-0" /><span className="truncate">{e.path}{e.type === 'dir' ? '/' : ''}</span>
              </button>
            ))}
          </div>
        </Floating>
      )}
      {panel === 'mode' && (
        <FloatBox onClose={close} width={400} alignEnd title={(
          <span className="flex items-center gap-2">
            <span className="flex-1">{tr('composer.modeMenu.title')}</span>
            <span className="inline-flex items-center gap-1 text-[12px] font-normal text-muted">
              <kbd className="rounded border border-line2 bg-raised px-1.5 py-px font-sans text-[11px] text-soft">Shift</kbd>
              <kbd className="rounded border border-line2 bg-raised px-1.5 py-px font-sans text-[11px] text-soft">Tab</kbd>
              {tr('composer.modeMenu.toSwitch')}
            </span>
          </span>
        )}>
          <div className="px-1.5 pb-1.5" role="listbox" aria-label={tr('composer.modeMenu.title')}>
            {(['default', 'acceptEdits', 'plan', 'auto'] as PermissionMode[]).map((m) => {
              const ui = MODE_UI[m];
              const on = p.mode === m;
              return (
                <button key={m} type="button" role="option" aria-selected={on} onClick={() => { p.onMode(m); close(); }}
                  className={cx('w-full flex items-start gap-3 rounded-lg border-0 px-2.5 py-2 text-left', on ? 'bg-raised' : 'bg-transparent hover:bg-hover')}>
                  <span className={cx('mt-0.5 shrink-0', on ? 'text-fg' : 'text-soft')}>{ui.icon}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[14px] font-medium text-fg">{tr(`mode.${ui.key}.label`)}</span>
                    <span className="block text-[12.5px] text-muted leading-snug">{tr(`mode.${ui.key}.desc`)}</span>
                  </span>
                  {on && <Check size={16} className="mt-1 shrink-0 text-fg" />}
                </button>
              );
            })}
          </div>
        </FloatBox>
      )}
      {panel === 'model' && p.meta && (
        <ModelMenu meta={p.meta} model={p.model} onModel={p.onModel} effort={p.effort} onEffort={p.onEffort}
          ultracode={p.ultracode} onUltracode={p.onUltracode} onClose={close} />
      )}
      {panel === 'agents' && (
        <FloatBox title={tr('composer.agentMap')} onClose={close} place="center" width={560} tall>
          <div className="overflow-y-auto px-2 pb-3"><AgentMapPanel model={activity.main?.model ? modelLabelFor(activity.main.model, p.meta) : modelLabel} contextTokens={p.usage?.contextTokens || activity.main?.contextTokens} activity={activity} /></div>
        </FloatBox>
      )}
      {panel === 'mcp' && <McpBox target={target} onClose={close} />}
      {panel === 'slash-list' && <SlashCommandsBox cmds={cmds} onClose={close} onPick={pickCommand} />}
      {panel === 'instructions' && <InstructionsBox target={target} onClose={close} />}
      {panel === 'usage' && <UsageBox place="center" onClose={close} profileId={p.profileId} />}
      {panel === 'status' && (
        <StatusBox target={target} onClose={close} onMcp={() => setPanel('mcp')} rows={{
          session: [
            [tr('composer.status.sessionName'), p.title],
            ...(p.sessionId ? [[tr('composer.status.sessionId'), <span key="id" className="font-mono text-[12.5px] break-all">{p.sessionId}</span>] as [string, React.ReactNode]] : []),
            ...(p.cwd ? [[tr('composer.status.workingFolder'), <span key="cwd" className="font-mono text-[12.5px] break-all">{p.cwd}</span>] as [string, React.ReactNode]] : []),
            ...(profileLabel ? [[tr('composer.status.profile'), profileLabel] as [string, React.ReactNode]] : []),
          ],
          env: [
            [tr('composer.status.model'), `${p.model || tr('modelMenu.default')} · ${tr('composer.status.effort', { effort: effortLabel(p.effort) })}${p.ultracode ? ' · Ultracode' : ''}`],
            [tr('composer.status.mode'), tr(`mode.${mode.key}.label`)],
            [tr('composer.status.context'), ctx],
            ...(p.usage?.costUsd !== undefined ? [[tr('composer.status.cost'), formatNumber(p.usage.costUsd, { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 })] as [string, React.ReactNode]] : []),
            ['CloudCC', `v${status.version}`],
          ],
        }} />
      )}

      {mobile ? (
        <div className="flex flex-col gap-2 min-w-0" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files); }}>
          <div className="flex gap-1.5 min-w-0">{modeBtn}{modelBtn}{agentBtn}{slashBtn}</div>
          {attachList}
          <div className="flex items-end gap-1.5 bg-surface border border-line2 rounded-[24px] px-1.5 py-1.5 focus-within:border-line3 min-w-0">
            <button type="button" aria-label={tr('composer.attach')} onClick={() => fileRef.current?.click()} className="w-10 h-10 rounded-full bg-transparent border-0 text-muted inline-flex items-center justify-center shrink-0"><Paperclip size={19} /></button>
            {textarea}
            {(!text.trim() || dictation.listening) && micBtn}
            {sendBtn}
          </div>
          {dictationNote}
        </div>
      ) : (
        <div className="bg-surface border border-line2 rounded-2xl p-3 flex flex-col gap-2.5 focus-within:border-line3"
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files); }}>
          {attachList}
          {textarea}
          {dictationNote}
          <div className="flex items-center gap-0.5">
            <button type="button" aria-label={tr('composer.attach')} title={tr('composer.attach')} onClick={() => fileRef.current?.click()}
              className="shrink-0 w-9 h-9 rounded-lg border-0 bg-transparent text-soft hover:text-fg hover:bg-hover inline-flex items-center justify-center"><Paperclip size={17} /></button>
            {slashBtn}
            {agentBtn}
            {modelBtn}
            <span className="flex-1" />
            {micBtn}
            {modeBtn}
            <span className="w-1.5" />
            {sendBtn}
          </div>
        </div>
      )}
    </div>
  );
}

function Floating({ children, narrow }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <div className={cx('absolute bottom-full mb-2 left-0 z-30 bg-panel border border-line2 rounded-xl shadow-[0_18px_48px_rgba(0,0,0,.45)] flex flex-col overflow-hidden max-h-[min(480px,60dvh)]',
      narrow ? 'w-[min(380px,100%)]' : 'w-[min(600px,100%)]')}>
      {children}
    </div>
  );
}
