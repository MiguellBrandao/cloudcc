// Shows notifications from /ws/events: a toast while the page is in front, the browser's notification (and an
// unread count on the tab) while it is in the background. Never for the chat the user is looking at.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { Bell, Bot, CircleCheck, Gauge, LogIn, MessageCircleQuestion, ShieldAlert, SquareTerminal, TriangleAlert, X } from 'lucide-react';
import type { AppNotification } from '@shared/api';
import i18n from '../i18n';
import { bumpUnread, clearUnread, eventsSocket, notificationText, notifyPermission, pushEndpoint, syncPush } from '../lib/notify';
import { isDesktopApp } from '../lib/desktop';
import { swRegistration } from '../lib/pwa';
import { cx } from './ui';

const ICONS: Record<AppNotification['kind'], React.ReactNode> = {
  approval: <ShieldAlert size={18} className="text-accent" />,
  question: <MessageCircleQuestion size={18} className="text-accent" />,
  finished: <CircleCheck size={18} className="text-ok" />,
  error: <TriangleAlert size={18} className="text-danger" />,
  agent: <Bot size={18} className="text-soft" />,
  terminal: <SquareTerminal size={18} className="text-soft" />,
  usage: <Gauge size={18} className="text-accent" />,
  signin: <LogIn size={18} className="text-accent" />,
  test: <Bell size={18} className="text-accent" />,
};

/**
 * The browser's own notification. Android only allows them through the service worker. The desktop app always
 * uses `new Notification()`, which Electron shows as a native one (its preload brings the window back on a click).
 */
async function showSystem(n: AppNotification, open: (url: string) => void) {
  const { title, body } = notificationText(n);
  const tag = n.sessionId ? `${n.profileId}:${n.sessionId}` : n.terminalId ?? n.id;
  const reg = isDesktopApp() ? null : await swRegistration();
  if (reg) { await reg.showNotification(title, { body, tag, icon: '/icon-192.png', data: { url: n.url } }).catch(() => undefined); return; }
  try {
    const note = new Notification(title, { body, tag, icon: '/icon-192.png' });
    note.onclick = () => { window.focus(); open(n.url); note.close(); };
  } catch { /* this browser only shows them from a service worker */ }
}

interface Shown { n: AppNotification; title: string; body: string }

export function NotificationHost() {
  const { t } = useTranslation('notify');
  const navigate = useNavigate();
  const location = useLocation();
  const [toasts, setToasts] = useState<Shown[]>([]);
  const viewing = useRef<{ profileId?: string; sessionId?: string }>({});

  const open = useCallback((url: string) => {
    try { const u = new URL(url, window.location.href); navigate(u.pathname + u.search); } catch { navigate('/'); }
  }, [navigate]);
  const openRef = useRef(open);
  openRef.current = open;

  // What the page shows, for the server and for the check below.
  useEffect(() => {
    const m = location.pathname.match(/^\/s\/([^/]+)\/([^/]+)/);
    const view = new URLSearchParams(location.search).get('view');
    viewing.current = m && view !== 'terminal' ? { profileId: decodeURIComponent(m[1]), sessionId: decodeURIComponent(m[2]) } : {};
    eventsSocket.viewing = viewing.current;
    eventsSocket.report();
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onChange = () => {
      eventsSocket.report();
      if (document.visibilityState === 'visible' && document.hasFocus()) clearUnread();
    };
    document.addEventListener('visibilitychange', onChange);
    window.addEventListener('focus', onChange);
    window.addEventListener('blur', onChange);
    // a click on a push notification, sent by the service worker
    const onSw = (e: MessageEvent) => { if (e.data?.type === 'cloudcc-open' && typeof e.data.url === 'string') openRef.current(e.data.url); };
    navigator.serviceWorker?.addEventListener('message', onSw);
    void syncPush().then(() => eventsSocket.report());
    const onLang = () => void syncPush();
    i18n.on('languageChanged', onLang);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
      window.removeEventListener('focus', onChange);
      window.removeEventListener('blur', onChange);
      navigator.serviceWorker?.removeEventListener('message', onSw);
      i18n.off('languageChanged', onLang);
    };
  }, []);

  useEffect(() => eventsSocket.listen((n) => {
    const visible = document.visibilityState === 'visible';
    const focused = visible && document.hasFocus();
    const here = !!n.sessionId && viewing.current.profileId === n.profileId && viewing.current.sessionId === n.sessionId;
    if (n.kind !== 'test' && here && focused) return;
    // With push on, this device's notifications come from the service worker when the page is not in front.
    const system = notifyPermission() === 'granted' && !pushEndpoint();
    if (visible) {
      const { title, body } = notificationText(n);
      setToasts((list) => [...list.filter((x) => x.n.id !== n.id).slice(-2), { n, title, body }]);
      if (system && (!focused || n.kind === 'test')) void showSystem(n, openRef.current);
    } else {
      bumpUnread();
      if (system) void showSystem(n, openRef.current);
    }
  }), []);

  const dismiss = (id: string) => setToasts((list) => list.filter((x) => x.n.id !== id));

  return (
    <div aria-live="polite" className="fixed z-[60] flex flex-col gap-2 pointer-events-none top-[max(10px,env(safe-area-inset-top))] left-3 right-3 min-[900px]:top-auto min-[900px]:left-auto min-[900px]:bottom-5 min-[900px]:right-5 min-[900px]:w-[380px]">
      {toasts.map((x) => <ToastCard key={x.n.id} shown={x} onOpen={() => { dismiss(x.n.id); open(x.n.url); }} onDismiss={() => dismiss(x.n.id)} label={t('toast.dismiss')} />)}
    </div>
  );
}

function ToastCard({ shown, onOpen, onDismiss, label }: { shown: Shown; onOpen: () => void; onDismiss: () => void; label: string }) {
  const { n, title, body } = shown;
  const urgent = n.kind === 'approval' || n.kind === 'question';
  useEffect(() => {
    const timer = setTimeout(onDismiss, urgent ? 15000 : 7000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [where, detail] = body.split('\n');
  return (
    <div role="status" className={cx('pointer-events-auto flex items-start gap-3 rounded-2xl border bg-raised shadow-2xl pl-3.5 pr-1.5 py-2.5', urgent ? 'border-accent' : 'border-line2')}>
      <button type="button" onClick={onOpen} className="flex-1 min-w-0 flex items-start gap-3 text-left bg-transparent border-0 p-0 text-fg cursor-pointer">
        <span className="mt-0.5 shrink-0">{ICONS[n.kind]}</span>
        <span className="min-w-0 flex flex-col gap-0.5">
          <span className="text-[14px] font-semibold leading-snug">{title}</span>
          {where && <span className={cx("text-[13px] text-soft", detail ? "truncate" : "line-clamp-2 break-words")}>{where}</span>}
          {detail && <span className="text-[13px] text-muted line-clamp-2 break-words">{detail}</span>}
        </span>
      </button>
      <button type="button" aria-label={label} onClick={onDismiss} className="shrink-0 w-8 h-8 rounded-lg bg-transparent border-0 text-muted hover:text-fg inline-flex items-center justify-center">
        <X size={15} />
      </button>
    </div>
  );
}
