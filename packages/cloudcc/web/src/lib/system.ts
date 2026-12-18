// The service's state (GET /api/system), shared by the sidebar's address chip and Settings, so a change made in one
// place (turning the local network off, connecting a tunnel) shows everywhere at once.
import { useEffect, useSyncExternalStore } from 'react';
import type { SystemResponse } from '@shared/api';
import { api } from './api';
import { onReconnect } from './connection';

let current: SystemResponse | null = null;
let loading: Promise<SystemResponse> | null = null;
const subs = new Set<() => void>();
const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };

export function setSystem(s: SystemResponse) {
  current = s;
  for (const f of subs) f();
}

/** Fetches the state again and hands it to everything that shows it. */
export function refreshSystem(): Promise<SystemResponse> {
  if (!loading) {
    loading = api.get<SystemResponse>('/api/system')
      .then((s) => { setSystem(s); return s; })
      .finally(() => { loading = null; });
  }
  return loading;
}

onReconnect(() => { if (subs.size) void refreshSystem().catch(() => undefined); });

/** The shared state; fetched on first use. */
export function useSystemInfo(): SystemResponse | null {
  const s = useSyncExternalStore(subscribe, () => current);
  useEffect(() => { if (!current) void refreshSystem().catch(() => undefined); }, []);
  return s;
}

/**
 * True when this page reached CloudCC through the local network listener: any address but localhost and the public
 * link (a tunnel or Tailscale proxies to localhost, so those stay up when the local network is turned off).
 */
export function openedOverLan(sys: SystemResponse, hostname = location.hostname) {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (h === 'localhost' || h.endsWith('.localhost') || h.startsWith('127.') || h === '::1') return false;
  if (h.endsWith('.ts.net')) return false;
  try { if (sys.remote.publicUrl && new URL(sys.remote.publicUrl).hostname.toLowerCase() === h) return false; } catch { /* not a URL */ }
  return true;
}
