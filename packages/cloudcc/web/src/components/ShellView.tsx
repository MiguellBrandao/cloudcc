import { useEffect, useRef, useState } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { ArrowDown, ArrowUp, Plus, Sparkles, Terminal, X } from 'lucide-react';
import type { ShellClientMessage } from '@shared/api';
import { qs } from '../lib/api';
import { cx } from './ui';

interface TabDef { id: string; mode: 'claude' | 'shell'; resume?: string; label: string }

export interface ShellTarget { projectId?: string; cwd?: string; profileId?: string }

const KEYS: { label: string; data: string; aria?: string; icon?: React.ReactNode }[] = [
  { label: 'Esc', data: '\x1b' },
  { label: 'Tab', data: '\t' },
  { label: '⇧Tab mode', data: '\x1b[Z', aria: 'Shift Tab, change mode' },
  { label: 'Ctrl+C', data: '\x03' },
  { label: '', data: '\x1b[A', aria: 'Arrow up', icon: <ArrowUp size={15} /> },
  { label: '', data: '\x1b[B', aria: 'Arrow down', icon: <ArrowDown size={15} /> },
  { label: 'Enter', data: '\r' },
];

export function ShellView({ target, initialMode, resume, visible = true }: { target: ShellTarget; initialMode: 'claude' | 'shell'; resume?: string; visible?: boolean }) {
  const [tabs, setTabs] = useState<TabDef[]>(() => [{ id: 't1', mode: initialMode, resume, label: initialMode === 'claude' ? 'claude' : 'shell' }]);
  const [active, setActive] = useState('t1');
  const senders = useRef<Record<string, (d: string) => void>>({});

  const add = (mode: 'claude' | 'shell') => {
    const id = `t${Date.now()}`;
    setTabs((t) => [...t, { id, mode, label: mode === 'claude' ? 'claude' : 'shell' }]);
    setActive(id);
  };
  const close = (id: string) => {
    setTabs((t) => {
      const n = t.filter((x) => x.id !== id);
      if (active === id && n.length) setActive(n[n.length - 1].id);
      return n.length ? n : [{ id: `t${Date.now()}`, mode: 'shell', label: 'shell' }];
    });
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#08090A]">
      <div className="flex items-center gap-0.5 px-3 pt-2 bg-bg border-b border-line overflow-x-auto shrink-0">
        {tabs.map((t) => (
          <div key={t.id} className={cx('shrink-0 flex items-center gap-2 pl-3.5 pr-1.5 min-h-9 font-mono text-[12px] rounded-t-lg border border-b-0', active === t.id ? 'bg-[#08090A] border-line text-fg' : 'border-transparent text-muted')}>
            <button type="button" onClick={() => setActive(t.id)} className="bg-transparent border-0 p-0 text-inherit inline-flex items-center gap-2">
              {t.mode === 'claude' ? <Sparkles size={13} className="text-accent" /> : <Terminal size={13} />}{t.label}
            </button>
            <button type="button" aria-label={`Close ${t.label}`} onClick={() => close(t.id)} className="w-6 h-6 rounded bg-transparent border-0 text-dim hover:text-fg inline-flex items-center justify-center"><X size={12} /></button>
          </div>
        ))}
        <button type="button" aria-label="New shell tab" title="New shell" onClick={() => add('shell')} className="shrink-0 w-9 h-9 bg-transparent border-0 text-muted hover:text-fg inline-flex items-center justify-center"><Plus size={16} /></button>
        <button type="button" onClick={() => add('claude')} className="shrink-0 bg-transparent border-0 text-muted hover:text-fg text-[12px] inline-flex items-center gap-1.5 px-2 min-h-9"><Sparkles size={13} />New claude</button>
        <span className="flex-1" />
        <span className="max-[899px]:hidden font-mono text-[11px] text-dim pr-2">PTY</span>
      </div>
      <div className="flex-1 min-h-0 relative">
        {tabs.map((t) => (
          <TermPane key={t.id} tab={t} target={target} visible={visible && active === t.id} register={(fn) => { senders.current[t.id] = fn; }} />
        ))}
      </div>
      <div aria-label="Quick keys" className="flex gap-1.5 px-3 py-2.5 border-t border-line bg-bg overflow-x-auto shrink-0">
        {KEYS.map((k) => (
          <button key={k.aria ?? k.label} type="button" aria-label={k.aria ?? k.label} onClick={() => senders.current[active]?.(k.data)}
            className="shrink-0 bg-surface border border-line text-fg rounded-lg px-3 min-h-10 min-w-10 font-mono text-[12px] inline-flex items-center justify-center">{k.icon ?? k.label}</button>
        ))}
      </div>
    </div>
  );
}

function TermPane({ tab, target, visible, register }: { tab: TabDef; target: ShellTarget; visible: boolean; register: (fn: (d: string) => void) => void }) {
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
      const url = `${proto}://${location.host}/ws/shell` + qs({ projectId: target.projectId, cwd: target.projectId ? undefined : target.cwd, profileId: target.profileId, mode: tab.mode, resume: tab.resume, cols: term.cols, rows: term.rows });
      const ws = new WebSocket(url);
      wsRef.current = ws;
      ws.onopen = () => { retry = 0; sendMsg({ type: 'resize', cols: term.cols, rows: term.rows }); };
      ws.onmessage = (e) => { term.write(typeof e.data === 'string' ? e.data : new Uint8Array(e.data as ArrayBuffer)); };
      ws.onclose = (e) => {
        if (closed) return;
        if (e.code === 4000 || e.code === 1000) { term.write('\r\n\x1b[90m[process exited]\x1b[0m\r\n'); return; }
        term.write('\r\n\x1b[90m[connection lost, reconnecting…]\x1b[0m\r\n');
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
