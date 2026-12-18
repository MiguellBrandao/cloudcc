import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Folder, FolderOpen, History, Pencil, Plus, Sparkles, Terminal, X } from 'lucide-react';
import type { FileEntry, ShellClientMessage, TerminalInfo } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { useIsMobile } from '../lib/useMedia';
import { Trans, useTranslation } from 'react-i18next';
import i18n from '../i18n';
import { FloatBox } from './FloatBox';
import { Button, cx, useDialog } from './ui';

/** Terminals belong to a project (projectId) or, for chats outside a project, to their folder (root). */
export interface TerminalScope { projectId?: string; root?: string }

// label/aria: plain key names stay as they are; `t:` marks a terminal namespace key
const KEYS: { id: string; label: string; data: string; aria?: string; icon?: React.ReactNode }[] = [
  { id: 'esc', label: 'Esc', data: '\x1b' },
  { id: 'tab', label: 'Tab', data: '\t' },
  { id: 'shiftTab', label: 't:keys.shiftTabMode', data: '\x1b[Z', aria: 't:keys.shiftTabAria' },
  { id: 'ctrlC', label: 'Ctrl+C', data: '\x03' },
  { id: 'up', label: '', data: '\x1b[A', aria: 't:keys.arrowUp', icon: <ArrowUp size={15} /> },
  { id: 'down', label: '', data: '\x1b[B', aria: 't:keys.arrowDown', icon: <ArrowDown size={15} /> },
  { id: 'enter', label: 'Enter', data: '\r' },
];
const keyText = (s: string) => (s.startsWith('t:') ? i18n.t(`terminal:${s.slice(2)}` as 'terminal:keys.arrowUp') : s);

const scopeKey = (s: TerminalScope) => s.projectId ?? `dir:${s.root ?? ''}`;
const rememberKey = (s: TerminalScope) => `cloudcc.term.${scopeKey(s)}`;

/** The status dot: green while a command runs, grey at the prompt, red after a failure, hollow after a clean exit. */
export function TermDot({ t, className }: { t: Pick<TerminalInfo, 'state' | 'exitCode'>; className?: string }) {
  const { t: tr } = useTranslation(['terminal', 'common']);
  const title = t.state === 'running' ? tr('state.running') : t.state === 'idle' ? tr('state.idle') : tr('state.exitedWithCode', { code: t.exitCode ?? 0 });
  return (
    <span title={title} aria-label={title} className={cx('shrink-0 w-[7px] h-[7px] rounded-full',
      t.state === 'running' ? 'bg-ok' : t.state === 'idle' ? 'bg-dim/70' : t.exitCode ? 'bg-danger' : 'border border-dim bg-transparent', className)} />
  );
}

function relCwd(t: TerminalInfo) {
  if (t.cwd === t.root) return '';
  return t.cwd.startsWith(t.root + '/') ? t.cwd.slice(t.root.length + 1) : t.cwd;
}

export function TerminalView({ scope, profileId, sessionId, initialTerm, resumeRequest = 0, visible = true }: {
  scope: TerminalScope;
  profileId?: string;
  /** set when opened from a chat: offers "Continue this chat in the CLI" */
  sessionId?: string;
  /** a terminal id to show first (from ?term=) */
  initialTerm?: string;
  /** bump to run "Continue this chat in the CLI" (from the chat's menu) */
  resumeRequest?: number;
  visible?: boolean;
}) {
  const { t: tr } = useTranslation(['terminal', 'common']);
  const mobile = useIsMobile();
  const dialog = useDialog();
  const [terms, setTerms] = useState<TerminalInfo[] | null>(null);
  const [active, setActiveState] = useState<string | undefined>(initialTerm);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const senders = useRef<Record<string, (d: string) => void>>({});
  const key = scopeKey(scope);
  const scopeBody = scope.projectId ? { projectId: scope.projectId } : { root: scope.root };

  const setActive = useCallback((id: string) => {
    setActiveState(id);
    try { localStorage.setItem(rememberKey(scope), id); } catch { /* private mode */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const load = useCallback(async () => {
    try {
      const r = await api.get<{ terminals: TerminalInfo[] }>('/api/terminals' + qs(scopeBody));
      setTerms(r.terminals);
      setError(null);
    } catch (e) { setError(errMsg(e)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Opening the view: make sure the project has a terminal (a plain shell at its root).
  useEffect(() => {
    let off = false;
    api.post<{ terminals: TerminalInfo[] }>('/api/terminals/ensure', { ...scopeBody, profileId })
      .then((r) => { if (!off) { setTerms(r.terminals); setError(null); } })
      .catch((e) => { if (!off) setError(errMsg(e)); });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // A link to a given terminal (?term=) wins over the remembered one.
  useEffect(() => { if (initialTerm) setActiveState(initialTerm); }, [initialTerm]);

  // Labels and dots follow the running program.
  useEffect(() => {
    if (!visible) return;
    const t = setInterval(() => { if (!document.hidden) void load(); }, 2000);
    return () => clearInterval(t);
  }, [visible, load]);

  // Keep the selection on a terminal that still exists.
  useEffect(() => {
    if (!terms) return;
    if (active && terms.some((t) => t.id === active)) return;
    let remembered: string | null = null;
    try { remembered = localStorage.getItem(rememberKey(scope)); } catch { /* ignore */ }
    const next = terms.find((t) => t.id === remembered) ?? terms[terms.length - 1];
    if (next) setActiveState(next.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terms, active]);

  useEffect(() => { if (active) setSeen((s) => (s.has(active) ? s : new Set(s).add(active))); }, [active]);

  const create = async (body: { kind: 'shell' | 'claude'; path?: string; resume?: string }) => {
    setMenuOpen(false);
    try {
      const t = await api.post<TerminalInfo>('/api/terminals', { ...scopeBody, profileId, ...body });
      setTerms((list) => [...(list ?? []).filter((x) => x.id !== t.id), t]);
      setActive(t.id);
      setError(null);
    } catch (e) { setError(errMsg(e)); }
  };

  const continueInCli = async () => {
    setMenuOpen(false);
    if (!sessionId) return;
    const open = terms?.find((t) => t.resume === sessionId && t.state !== 'exited');
    if (open) { setActive(open.id); return; }
    const ok = await dialog.confirm(tr('continueInCli.title'),
      <p className="m-0 text-[14px] text-soft leading-relaxed"><Trans t={tr} i18nKey="continueInCli.body" components={{ mono: <span className="font-mono" /> }} /></p>,
      { confirmLabel: tr('continueInCli.confirm') });
    if (ok) await create({ kind: 'claude', resume: sessionId });
  };

  // "Continue this chat in the CLI" from the chat's menu.
  const handledResume = useRef(0);
  useEffect(() => {
    if (!resumeRequest || resumeRequest === handledResume.current || !terms) return;
    handledResume.current = resumeRequest;
    void continueInCli();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeRequest, terms]);

  const close = async (t: TerminalInfo) => {
    if (t.state === 'running') {
      const ok = await dialog.confirm(tr('close.title'),
        <p className="m-0 text-[14px] text-soft leading-relaxed"><Trans t={tr} i18nKey="close.body" values={{ process: t.process }} components={{ mono: <span className="font-mono text-fg" /> }} /></p>,
        { confirmLabel: tr('close.confirm'), danger: true });
      if (!ok) return;
    }
    try {
      await api.del(`/api/terminals/${encodeURIComponent(t.id)}`);
      setTerms((list) => (list ?? []).filter((x) => x.id !== t.id));
      delete senders.current[t.id];
    } catch (e) { setError(errMsg(e)); }
  };

  const rename = async (t: TerminalInfo) => {
    const label = await dialog.prompt(tr('rename.title'), t.renamed ? t.label : '', {
      confirmLabel: tr('common:actions.rename'), placeholder: t.process,
      body: <p className="m-0 text-[13px] text-muted">{tr('rename.body')}</p>,
    });
    if (label === null) return;
    try {
      const n = await api.put<TerminalInfo>(`/api/terminals/${encodeURIComponent(t.id)}`, { label });
      setTerms((list) => (list ?? []).map((x) => (x.id === n.id ? n : x)));
    } catch (e) { setError(errMsg(e)); }
  };

  const list = terms ?? [];
  const current = list.find((t) => t.id === active);
  const index = current ? list.indexOf(current) : -1;

  const menuItems = (
    <div className="flex flex-col p-1">
      {sessionId && (
        <>
          <MenuItem icon={<History size={15} className="text-accent" />} title={tr('menu.openChatInCli')} note={tr('menu.openChatInCliNote')} onClick={() => void continueInCli()} />
          <div className="h-px bg-line mx-2 my-1" />
        </>
      )}
      <MenuItem icon={<Terminal size={15} />} title={tr('menu.terminal')} note={tr('menu.terminalNote')} onClick={() => void create({ kind: 'shell' })} />
      {scope.projectId && <MenuItem icon={<FolderOpen size={15} />} title={tr('menu.terminalInFolder')} note={tr('menu.terminalInFolderNote')} onClick={() => { setMenuOpen(false); setPickerOpen(true); }} />}
      {/* a new CLI session only makes sense outside a chat; in a chat it is this chat that moves to the CLI */}
      {!sessionId && <MenuItem icon={<Sparkles size={15} className="text-accent" />} title={tr('menu.claudeCli')} note={tr('menu.claudeCliNote')} onClick={() => void create({ kind: 'claude' })} />}
    </div>
  );

  const plusButtons = (
    <div className="relative shrink-0 flex items-center">
      <button type="button" aria-label={tr('newTerminal')} title={tr('newTerminal')} onClick={() => void create({ kind: 'shell' })}
        className="w-9 h-9 bg-transparent border-0 text-muted hover:text-fg inline-flex items-center justify-center rounded-md hover:bg-hover"><Plus size={16} /></button>
      <button type="button" aria-label={tr('moreKinds')} aria-expanded={menuOpen} title={tr('common:actions.more')}
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMenuAt({ x: r.left, y: r.bottom }); setMenuOpen((v) => !v); }}
        className="w-6 h-9 bg-transparent border-0 text-muted hover:text-fg inline-flex items-center justify-center rounded-md hover:bg-hover"><ChevronDown size={14} /></button>
      {/* drawn over the page: the tab strip scrolls sideways and would clip it */}
      {menuOpen && !mobile && menuAt && createPortal(
        <>
          <div className="fixed inset-0 z-[70]" onMouseDown={() => setMenuOpen(false)} />
          <div className="fixed z-[71] w-72 bg-surface border border-line2 rounded-xl shadow-2xl"
            style={{ left: Math.min(menuAt.x, window.innerWidth - 300), top: menuAt.y + 4 }}>{menuItems}</div>
        </>,
        document.body,
      )}
    </div>
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#08090A]">
      {dialog.element}
      {mobile ? (
        <div className="flex items-center gap-1 px-2.5 py-1.5 bg-bg border-b border-line shrink-0">
          <button type="button" onClick={() => setListOpen(true)} aria-label={tr('chooseTerminal')}
            className="flex-1 min-w-0 flex items-center gap-2 bg-surface border border-line rounded-lg px-3 min-h-9 text-[13px] font-mono text-fg">
            {current && <TermDot t={current} />}
            {current?.kind === 'claude' ? <Sparkles size={13} className="text-accent shrink-0" /> : <Terminal size={13} className="shrink-0 text-muted" />}
            <span className="truncate">{current ? current.label : tr('terminal')}</span>
            {current && relCwd(current) && <span className="truncate text-dim">./{relCwd(current)}</span>}
            <span className="flex-1" />
            {list.length > 1 && <span className="text-[11px] text-dim">{index + 1}/{list.length}</span>}
            <ChevronDown size={14} className="text-muted shrink-0" />
          </button>
          {plusButtons}
        </div>
      ) : (
        <div role="tablist" aria-label={tr('terminals')} className="flex items-center gap-0.5 px-3 pt-2 bg-bg border-b border-line overflow-x-auto shrink-0">
          {list.map((t) => (
            <div key={t.id} role="tab" aria-selected={active === t.id}
              className={cx('group shrink-0 flex items-center gap-2 pl-3 pr-1 min-h-9 font-mono text-[12px] rounded-t-lg border border-b-0', active === t.id ? 'bg-[#08090A] border-line text-fg' : 'border-transparent text-muted hover:text-soft')}>
              <button type="button" onClick={() => setActive(t.id)} onDoubleClick={() => void rename(t)} title={tr('tabTitle', { label: t.label, cwd: relCwd(t) ? ` · ./${relCwd(t)}` : '' })}
                className="bg-transparent border-0 p-0 text-inherit inline-flex items-center gap-2 max-w-[220px]">
                <TermDot t={t} />
                {t.kind === 'claude' ? <Sparkles size={13} className="text-accent shrink-0" /> : <Terminal size={13} className="shrink-0" />}
                <span className="truncate">{t.label}</span>
                {relCwd(t) && <span className="truncate text-dim">./{relCwd(t)}</span>}
                {t.state === 'exited' && <span className="text-dim">{tr('state.exited')}</span>}
              </button>
              <button type="button" aria-label={tr('close.aria', { label: t.label })} title={tr('common:actions.close')} onClick={() => void close(t)}
                className="w-6 h-6 rounded bg-transparent border-0 text-dim hover:text-fg hover:bg-hover inline-flex items-center justify-center"><X size={12} /></button>
            </div>
          ))}
          {plusButtons}
          <span className="flex-1" />
          {current && <span className="font-mono text-[11px] text-dim pr-2 truncate max-w-[40%]" title={current.cwd}>{current.state === 'exited' ? tr('state.exitedCode', { code: current.exitCode ?? 0 }) : current.state === 'running' ? tr('state.runningProcess', { process: current.process }) : tr('state.idleShort')}</span>}
        </div>
      )}

      {error && <div role="alert" className="px-4 py-2 text-[13px] text-danger bg-danger-bg border-b border-danger-line shrink-0 flex items-center gap-2"><span className="flex-1">{error}</span><button type="button" aria-label={tr('dismiss')} onClick={() => setError(null)} className="bg-transparent border-0 text-danger"><X size={14} /></button></div>}

      <div className="flex-1 min-h-0 relative">
        {list.filter((t) => seen.has(t.id)).map((t) => (
          <TermPane key={t.id} id={t.id} visible={visible && active === t.id} register={(fn) => { senders.current[t.id] = fn; }} />
        ))}
        {terms && !list.length && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted text-[14px]">
            <Terminal size={26} />
            <span>{tr('emptyProject')}</span>
            <Button variant="secondary" onClick={() => void create({ kind: 'shell' })}><Plus size={15} />{tr('newTerminal')}</Button>
          </div>
        )}
      </div>
      <div aria-label={tr('keys.quickKeys')} className="flex gap-1.5 px-3 py-2.5 border-t border-line bg-bg overflow-x-auto shrink-0">
        {KEYS.map((k) => (
          <button key={k.id} type="button" aria-label={keyText(k.aria ?? k.label)} onClick={() => active && senders.current[active]?.(k.data)}
            className="shrink-0 bg-surface border border-line text-fg rounded-lg px-3 min-h-10 min-w-10 font-mono text-[12px] inline-flex items-center justify-center">{k.icon ?? keyText(k.label)}</button>
        ))}
      </div>

      {menuOpen && mobile && <FloatBox title={tr('newTerminal')} onClose={() => setMenuOpen(false)}>{menuItems}</FloatBox>}

      {listOpen && (
        <FloatBox title={tr('terminals')} onClose={() => setListOpen(false)}
          footer={<button type="button" onClick={() => { setListOpen(false); setMenuOpen(true); }} className="w-full inline-flex items-center justify-center gap-2 bg-transparent border-0 text-soft min-h-10 text-[14px]"><Plus size={15} />{tr('newTerminal')}</button>}>
          <div className="flex flex-col p-1 overflow-y-auto">
            {list.map((t) => (
              <div key={t.id} className={cx('flex items-center gap-1 rounded-lg', active === t.id && 'bg-hover')}>
                <button type="button" onClick={() => { setActive(t.id); setListOpen(false); }} className="flex-1 min-w-0 flex items-center gap-2.5 bg-transparent border-0 text-left px-3 min-h-12 text-fg">
                  <TermDot t={t} />
                  {t.kind === 'claude' ? <Sparkles size={15} className="text-accent shrink-0" /> : <Terminal size={15} className="shrink-0 text-muted" />}
                  <span className="flex-1 min-w-0">
                    <span className="block font-mono text-[14px] truncate">{t.label}</span>
                    <span className="block text-[12px] text-muted truncate">{t.state === 'exited' ? tr('state.exitedCode', { code: t.exitCode ?? 0 }) : t.state === 'running' ? tr('state.runningProcess', { process: t.process }) : tr('state.idleShort')}{relCwd(t) ? ` · ./${relCwd(t)}` : ''}</span>
                  </span>
                </button>
                <button type="button" aria-label={tr('rename.aria', { label: t.label })} onClick={() => void rename(t)} className="w-10 h-10 bg-transparent border-0 text-muted inline-flex items-center justify-center"><Pencil size={15} /></button>
                <button type="button" aria-label={tr('close.aria', { label: t.label })} onClick={() => void close(t)} className="w-10 h-10 bg-transparent border-0 text-muted inline-flex items-center justify-center"><X size={16} /></button>
              </div>
            ))}
            {!list.length && <div className="px-3 py-4 text-[14px] text-muted">{tr('empty')}</div>}
          </div>
        </FloatBox>
      )}

      {pickerOpen && scope.projectId && (
        <FolderPicker projectId={scope.projectId} onClose={() => setPickerOpen(false)} onPick={(p) => { setPickerOpen(false); void create({ kind: 'shell', path: p }); }} />
      )}
    </div>
  );
}

function MenuItem({ icon, title, note, onClick }: { icon: React.ReactNode; title: string; note?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full flex items-start gap-2.5 px-3 py-2 rounded-lg text-left bg-transparent border-0 text-soft hover:bg-hover hover:text-fg">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className="min-w-0"><span className="block text-[14px] text-fg">{title}</span>{note && <span className="block text-[12px] text-muted">{note}</span>}</span>
    </button>
  );
}

/** Pick a folder inside the project for a new terminal. */
function FolderPicker({ projectId, onClose, onPick }: { projectId: string; onClose: () => void; onPick: (path: string) => void }) {
  const { t } = useTranslation(['terminal', 'common']);
  const [dir, setDir] = useState('');
  const [entries, setEntries] = useState<FileEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    setEntries(null);
    api.get<{ entries: FileEntry[] }>('/api/files/list' + qs({ root: projectId, path: dir }))
      .then((r) => { if (!off) { setEntries(r.entries.filter((e) => e.type === 'dir')); setError(null); } })
      .catch((e) => { if (!off) setError(errMsg(e)); });
    return () => { off = true; };
  }, [projectId, dir]);
  const parts = dir ? dir.split('/') : [];
  return (
    <FloatBox title={t('picker.title')} place="center" width={480} onClose={onClose}
      footer={<div className="flex items-center gap-2 justify-end">
        <Button variant="ghost" onClick={onClose}>{t('common:actions.cancel')}</Button>
        <Button variant="primary" onClick={() => onPick(dir)}><Terminal size={15} />{t('picker.openHere')}</Button>
      </div>}>
      <div className="px-4 pb-2 flex items-center gap-1 flex-wrap font-mono text-[12px] text-muted">
        <button type="button" onClick={() => setDir('')} className={cx('bg-transparent border-0 p-0', dir ? 'text-soft hover:text-fg' : 'text-fg')}>{t('picker.projectRoot')}</button>
        {parts.map((p, i) => (
          <span key={i} className="inline-flex items-center gap-1"><ChevronRight size={12} />
            <button type="button" onClick={() => setDir(parts.slice(0, i + 1).join('/'))} className={cx('bg-transparent border-0 p-0', i === parts.length - 1 ? 'text-fg' : 'text-soft hover:text-fg')}>{p}</button>
          </span>
        ))}
      </div>
      <div className="flex flex-col px-1 pb-2 overflow-y-auto min-h-[160px]">
        {error && <div className="px-3 py-2 text-[13px] text-danger">{error}</div>}
        {!entries && !error && <div className="px-3 py-2 text-[13px] text-muted">{t('common:status.loading')}</div>}
        {entries && !entries.length && <div className="px-3 py-2 text-[13px] text-muted">{t('picker.noFolders')}</div>}
        {entries?.map((e) => (
          <button key={e.path} type="button" onClick={() => setDir(e.path)} className="flex items-center gap-2.5 px-3 min-h-10 rounded-lg bg-transparent border-0 text-left text-soft hover:bg-hover hover:text-fg text-[14px]">
            <Folder size={15} className="text-muted shrink-0" /><span className="flex-1 truncate">{e.name}</span><ChevronRight size={14} className="text-dim" />
          </button>
        ))}
      </div>
    </FloatBox>
  );
}

function TermPane({ id, visible, register }: { id: string; visible: boolean; register: (fn: (d: string) => void) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const termRef = useRef<XTerm | null>(null);

  useEffect(() => {
    const term = new XTerm({
      cursorBlink: true,
      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      fontSize: 13,
      lineHeight: 1.2,
      theme: { background: '#08090A', foreground: '#C9CBCF', cursor: '#ECEAE4', selectionBackground: '#33373D', black: '#15171A', red: '#E5534B', green: '#3FB97A', yellow: '#E5C07B', blue: '#6CB6FF', magenta: '#D2A8FF', cyan: '#56D4DD', white: '#ECEAE4', brightBlack: '#6E7177' },
      allowProposedApi: true,
      scrollback: 5000,
      // OSC 8 links printed by programs: only http(s), opened in a new tab without access to this page. xterm's own
      // handler asks with window.confirm, which blocks the page (and the desktop app's window).
      linkHandler: {
        activate: (_e, uri) => {
          try {
            const u = new URL(uri);
            if (u.protocol === 'http:' || u.protocol === 'https:') window.open(u.href, '_blank', 'noopener,noreferrer');
          } catch { /* not a URL */ }
        },
      },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.loadAddon(new WebLinksAddon());
    term.open(host.current!);
    fitRef.current = fit;
    termRef.current = term;
    try { fit.fit(); } catch { /* not visible yet */ }

    let closed = false;
    let retry = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sendMsg = (m: ShellClientMessage) => { if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify(m)); };

    const connect = () => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(`${proto}://${location.host}/ws/terminal` + qs({ id }));
      wsRef.current = ws;
      ws.onopen = () => {
        retry = 0;
        term.reset(); // the server replays the whole scrollback on every attach
        sendMsg({ type: 'resize', cols: term.cols, rows: term.rows });
      };
      ws.onmessage = (e) => { term.write(typeof e.data === 'string' ? e.data : new Uint8Array(e.data as ArrayBuffer)); };
      ws.onclose = (e) => {
        if (closed) return;
        if (e.code === 4000) return; // exited: the replay already says so
        if (e.code === 4404) { term.write(`\r\n\x1b[90m${i18n.t('terminal:pane.closed')}\x1b[0m\r\n`); return; }
        term.write(`\r\n\x1b[90m${i18n.t('terminal:pane.reconnecting')}\x1b[0m\r\n`);
        timer = setTimeout(connect, Math.min(8000, 600 * 2 ** retry++));
      };
    };
    connect();
    const dataSub = term.onData((d) => sendMsg({ type: 'input', data: d }));
    register((d) => { sendMsg({ type: 'input', data: d }); term.focus(); });

    const ro = new ResizeObserver(() => {
      if (!host.current || host.current.offsetParent === null) return;
      try { fit.fit(); sendMsg({ type: 'resize', cols: term.cols, rows: term.rows }); } catch { /* ignore */ }
    });
    ro.observe(host.current!);

    return () => {
      closed = true;
      if (timer) clearTimeout(timer);
      ro.disconnect();
      dataSub.dispose();
      wsRef.current?.close();
      term.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      try {
        fitRef.current?.fit();
        const term = termRef.current;
        if (term && wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows } satisfies ShellClientMessage));
        term?.focus();
      } catch { /* ignore */ }
    }, 30);
    return () => clearTimeout(t);
  }, [visible]);

  return <div ref={host} className={cx('absolute inset-0', !visible && 'invisible')} />;
}
