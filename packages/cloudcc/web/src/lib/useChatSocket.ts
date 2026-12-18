import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Attachment, ChatClientMessage, ChatEvent, ChatMessage, ChatServerMessage, EffortLevel, PermissionMode,
} from '@shared/api';
import i18n from '../i18n';
import { checkLink, onReconnect } from './connection';

type Listener = (msg: ChatServerMessage) => void;

/** One shared, auto-reconnecting WebSocket to /ws/chat. */
class ChatSocket {
  private ws: WebSocket | null = null;
  private queue: string[] = [];
  private listeners = new Set<Listener>();
  private subscribed = new Set<string>();
  private retry = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  connected = false;
  private statusListeners = new Set<(c: boolean) => void>();

  private url() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    return `${proto}://${location.host}/ws/chat`;
  }

  ensure() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
    const ws = new WebSocket(this.url());
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
      this.setConnected(true);
      for (const id of this.subscribed) ws.send(JSON.stringify({ type: 'subscribe', liveId: id } satisfies ChatClientMessage));
      const q = this.queue;
      this.queue = [];
      for (const m of q) ws.send(m);
    };
    ws.onmessage = (e) => {
      let msg: ChatServerMessage;
      try { msg = JSON.parse(String(e.data)); } catch { return; }
      for (const l of this.listeners) l(msg);
    };
    ws.onclose = () => {
      const wasOpen = this.connected;
      this.setConnected(false);
      this.ws = null;
      if (this.listeners.size === 0) return;
      // A dropped socket may mean the server restarted: let the page check, so it shows "Reconnecting" if so.
      if (wasOpen) checkLink();
      const delay = Math.min(10000, 500 * 2 ** this.retry++);
      if (this.timer) clearTimeout(this.timer);
      this.timer = setTimeout(() => this.ensure(), delay);
    };
    ws.onerror = () => { try { ws.close(); } catch { /* ignore */ } };
  }

  private setConnected(c: boolean) {
    this.connected = c;
    for (const l of this.statusListeners) l(c);
  }

  /** The server answers again: reconnect now instead of waiting out the backoff. */
  reconnectNow() {
    if (this.connected || this.listeners.size === 0) return;
    this.retry = 0;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.ensure();
  }

  onStatus(fn: (c: boolean) => void) { this.statusListeners.add(fn); return () => { this.statusListeners.delete(fn); }; }

  send(msg: ChatClientMessage) {
    const s = JSON.stringify(msg);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(s);
    else { this.queue.push(s); this.ensure(); }
  }

  subscribe(liveId: string) {
    if (this.subscribed.has(liveId)) return;
    this.subscribed.add(liveId);
    this.send({ type: 'subscribe', liveId });
  }

  listen(fn: Listener) {
    this.listeners.add(fn);
    this.ensure();
    return () => { this.listeners.delete(fn); };
  }
}

export const chatSocket = new ChatSocket();
onReconnect(() => chatSocket.reconnectNow());

export interface PendingPermission { requestId: string; toolName: string; input: Record<string, unknown>; reason?: string; always?: string }

export interface StartParams {
  profileId: string;
  cwd: string;
  resume?: string;
  model: string;
  effort: EffortLevel;
  permissionMode: PermissionMode;
  ultracode?: boolean;
  text: string;
  attachments?: Attachment[];
}

export type LiveState = 'none' | 'starting' | 'running' | 'idle' | 'stopped' | 'error';

function upsertDelta(list: ChatMessage[], messageId: string, kind: 'text' | 'thinking', text: string): ChatMessage[] {
  const idx = list.findIndex((m) => m.id === messageId);
  const base: ChatMessage = idx >= 0 ? list[idx] : { id: messageId, role: 'assistant', blocks: [], ts: Date.now() };
  const blocks = [...base.blocks];
  const lastBlock = blocks[blocks.length - 1];
  if (lastBlock && lastBlock.type === kind) blocks[blocks.length - 1] = { type: kind, text: lastBlock.text + text };
  else blocks.push({ type: kind, text });
  const next = { ...base, blocks };
  if (idx >= 0) { const copy = [...list]; copy[idx] = next; return copy; }
  return [...list, next];
}

/** Live chat state for one CloudCC live session. */
export function useLiveChat(initialLiveId?: string) {
  const [liveId, setLiveId] = useState<string | undefined>(initialLiveId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<PendingPermission[]>([]);
  const [state, setState] = useState<LiveState>(initialLiveId ? 'running' : 'none');
  const [error, setError] = useState<string | undefined>();
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [mode, setModeState] = useState<PermissionMode | undefined>();
  const [model, setModelState] = useState<string | undefined>();
  const [usage, setUsage] = useState<{ contextTokens: number; contextWindow: number; costUsd?: number } | undefined>();
  const [connected, setConnected] = useState(chatSocket.connected);
  const liveRef = useRef(liveId);
  const lastSend = useRef<{ text: string; attachments?: Attachment[] } | null>(null);
  const [resend, setResend] = useState<{ text: string; attachments?: Attachment[] } | null>(null);
  liveRef.current = liveId;
  const clientRef = useRef<string | null>(null);
  // Stop pressed: further Stop clicks or Esc do nothing until the turn ends.
  const [interrupting, setInterrupting] = useState(false);
  const interruptingRef = useRef(false);
  const endInterrupt = () => { interruptingRef.current = false; setInterrupting(false); };

  useEffect(() => chatSocket.onStatus(setConnected), []);

  useEffect(() => {
    if (initialLiveId && initialLiveId !== liveRef.current) { setLiveId(initialLiveId); setState('running'); }
  }, [initialLiveId]);

  const handleEvent = useCallback((ev: ChatEvent) => {
    switch (ev.kind) {
      case 'init':
        setSessionId(ev.sessionId); setModeState(ev.permissionMode); setModelState(ev.model);
        break;
      case 'text_delta':
        setMessages((l) => upsertDelta(l, ev.messageId, 'text', ev.text));
        break;
      case 'thinking_delta':
        setMessages((l) => upsertDelta(l, ev.messageId, 'thinking', ev.text));
        break;
      case 'message':
        setMessages((l) => {
          let list = l;
          if (ev.message.role === 'user') {
            const optimistic = list.findIndex((m) => m.id.startsWith('local-'));
            if (optimistic >= 0) list = list.filter((_, i) => i !== optimistic);
          }
          const idx = list.findIndex((m) => m.id === ev.message.id);
          if (idx >= 0) { const c = [...list]; c[idx] = ev.message; return c; }
          return [...list, ev.message];
        });
        break;
      case 'permission_request':
        setPending((p) => (p.some((x) => x.requestId === ev.requestId) ? p : [...p, { requestId: ev.requestId, toolName: ev.toolName, input: ev.input, reason: ev.reason, always: ev.always }]));
        break;
      case 'permission_resolved':
        setPending((p) => p.filter((x) => x.requestId !== ev.requestId));
        break;
      case 'state':
        setState(ev.state);
        if (ev.state !== 'running') endInterrupt();
        if (ev.state === 'error') setError(ev.error || i18n.t('chat:socket.somethingWrong'));
        if (ev.state !== 'running') setPending((p) => (ev.state === 'stopped' || ev.state === 'idle' ? [] : p));
        break;
      case 'usage':
        setUsage({ contextTokens: ev.contextTokens, contextWindow: ev.contextWindow, costUsd: ev.costUsd });
        break;
    }
  }, []);

  useEffect(() => {
    return chatSocket.listen((msg) => {
      if (msg.type === 'started') {
        if (clientRef.current && msg.clientRef === clientRef.current) {
          clientRef.current = null;
          setLiveId(msg.liveId);
          chatSocket.subscribe(msg.liveId);
          setState('running');
        }
        return;
      }
      if (msg.type === 'error') {
        if (msg.code === 'gone' && msg.liveId && msg.liveId === liveRef.current) {
          // CloudCC restarted and this live chat is gone: forget it; a message that was on its way is sent again
          // by starting the session afresh (the page does that through `resend`)
          liveRef.current = undefined;
          setLiveId(undefined);
          setState('stopped');
          const lost = lastSend.current;
          lastSend.current = null;
          if (lost) {
            setMessages((l) => l.filter((m) => !m.id.startsWith('local-')));
            setResend(lost);
          }
          return;
        }
        if (!msg.liveId || msg.liveId === liveRef.current) { setError(msg.code === 'gone' ? i18n.t('errors:chatGone') : msg.code === 'untrusted' ? i18n.t('errors:chatUntrusted') : msg.message); if (!liveRef.current) setState('error'); }
        return;
      }
      if (msg.type === 'event' && msg.liveId === liveRef.current) { lastSend.current = null; handleEvent(msg.event); }
    });
  }, [handleEvent]);

  useEffect(() => { if (liveId) chatSocket.subscribe(liveId); }, [liveId]);

  const addOptimistic = (text: string, attachments?: Attachment[]) => {
    const blocks: ChatMessage['blocks'] = [];
    for (const a of attachments ?? []) if (a.mediaType.startsWith('image/')) blocks.push({ type: 'image', mediaType: a.mediaType, data: a.dataBase64 });
    if (text) blocks.push({ type: 'text', text });
    setMessages((l) => [...l, { id: `local-${Date.now()}`, role: 'user', blocks, ts: Date.now() }]);
  };

  const start = useCallback((p: StartParams) => {
    const ref = `c${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
    clientRef.current = ref;
    setError(undefined);
    endInterrupt();
    setState('starting');
    setModeState(p.permissionMode);
    setModelState(p.model);
    addOptimistic(p.text, p.attachments);
    chatSocket.send({ type: 'start', clientRef: ref, ...p });
  }, []);

  const send = useCallback((text: string, attachments?: Attachment[]) => {
    if (!liveRef.current) return;
    lastSend.current = { text, attachments };
    setError(undefined);
    addOptimistic(text, attachments);
    endInterrupt();
    setState('running');
    chatSocket.send({ type: 'send', liveId: liveRef.current, text, attachments });
  }, []);

  const interrupt = useCallback(() => {
    if (!liveRef.current || interruptingRef.current) return;
    interruptingRef.current = true;
    setInterrupting(true);
    setPending([]); // an interrupt denies every open request
    chatSocket.send({ type: 'interrupt', liveId: liveRef.current });
  }, []);
  const setFlags = useCallback((effort: EffortLevel, ultracode: boolean) => {
    if (liveRef.current) chatSocket.send({ type: 'set_flags', liveId: liveRef.current, effort, ultracode });
  }, []);
  const stop = useCallback(() => { if (liveRef.current) chatSocket.send({ type: 'stop', liveId: liveRef.current }); }, []);
  const setMode = useCallback((m: PermissionMode) => {
    setModeState(m);
    if (liveRef.current) chatSocket.send({ type: 'set_mode', liveId: liveRef.current, mode: m });
  }, []);
  const setModel = useCallback((m: string) => {
    setModelState(m);
    if (liveRef.current) chatSocket.send({ type: 'set_model', liveId: liveRef.current, model: m });
  }, []);
  const respond = useCallback((requestId: string, decision: 'allow' | 'allow_always' | 'deny', message?: string) => {
    if (!liveRef.current) return;
    chatSocket.send({ type: 'permission', liveId: liveRef.current, requestId, decision, message });
    setPending((p) => p.filter((x) => x.requestId !== requestId));
  }, []);
  const answer = useCallback((requestId: string, answers: Record<string, string>, notes?: Record<string, string>) => {
    if (!liveRef.current) return;
    chatSocket.send({ type: 'answer', liveId: liveRef.current, requestId, answers, notes });
    setPending((p) => p.filter((x) => x.requestId !== requestId));
  }, []);

  return { liveId, messages, pending, state, error, sessionId, mode, model, usage, connected, interrupting, start, send, interrupt, stop, setMode, setModel, setFlags, respond, answer, setError, resend, clearResend: () => setResend(null) };
}
