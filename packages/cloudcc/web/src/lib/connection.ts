// The link to the CloudCC server. A request that cannot reach it, or a socket that drops, marks the link as lost; the
// page then checks the server with growing pauses until it answers, and tells everything that listens to refetch.
import { useSyncExternalStore } from 'react';

export type LinkState = 'online' | 'lost';

let state: LinkState = 'online';
const stateListeners = new Set<() => void>();
const backListeners = new Set<() => void>();
let probeTimer: ReturnType<typeof setTimeout> | null = null;
let attempt = 0;
let probing = false;

function set(next: LinkState) {
  if (state === next) return;
  state = next;
  for (const l of stateListeners) l();
}

async function ping() {
  probing = true;
  try {
    const r = await fetch('/api/status', { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(4000) });
    return r.ok || r.status === 401;
  } catch {
    return false;
  } finally {
    probing = false;
  }
}

async function probe() {
  probeTimer = null;
  if (probing) { probeTimer = setTimeout(() => void probe(), 500); return; }
  const ok = await ping();
  if (ok) {
    attempt = 0;
    const wasLost = state === 'lost';
    set('online');
    if (wasLost) for (const l of backListeners) l();
    return;
  }
  probeTimer = setTimeout(() => void probe(), Math.min(8000, 600 * 2 ** attempt++));
}

/** Something failed to reach the server: show "Reconnecting" and start checking until it answers. */
export function reportLinkLost() {
  set('lost');
  if (!probeTimer && !probing) probeTimer = setTimeout(() => void probe(), 400);
}

/** A socket closed: check the server soon, without showing anything until a check fails. */
export function checkLink() {
  if (state === 'lost' || probeTimer || probing) return;
  void ping().then((ok) => { if (!ok) reportLinkLost(); });
}

/** Calls `fn` each time the server answers again after the link was lost. */
export function onReconnect(fn: () => void) {
  backListeners.add(fn);
  return () => { backListeners.delete(fn); };
}

export function linkState() { return state; }

const subscribe = (fn: () => void) => { stateListeners.add(fn); return () => { stateListeners.delete(fn); }; };

export function useLinkState(): LinkState {
  return useSyncExternalStore(subscribe, () => state);
}

/** fetch() rejects with a TypeError ("Failed to fetch", "Load failed", "NetworkError…") when the server is out of reach. */
export function isNetworkError(e: unknown) {
  return e instanceof TypeError || (e instanceof DOMException && (e.name === 'TimeoutError' || e.name === 'NetworkError'));
}

/** Check again right away (the network came back, the page came to the front). */
function retryNow() {
  if (state !== 'lost') return;
  attempt = 0;
  if (probeTimer) clearTimeout(probeTimer);
  probeTimer = null;
  void probe();
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', retryNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') retryNow(); });
}
