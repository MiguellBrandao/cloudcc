import { useEffect, useRef, useState } from 'react';
import type { ProfileUsage } from '@shared/api';
import { api } from './api';
import { useApp } from './appContext';

// Plan usage for every Claude profile, shared by the sidebar, the phone home and the Usage page.
let cache: ProfileUsage[] | null = null;
let loading: Promise<void> | null = null;
let error: string | null = null;
const subs = new Set<() => void>();

async function load(fresh = false) {
  if (loading && !fresh) return loading;
  loading = api.get<ProfileUsage[]>('/api/usage' + (fresh ? '?fresh=1' : ''))
    .then((d) => { cache = d; error = null; })
    .catch((e) => { error = e instanceof Error ? e.message : String(e); })
    .finally(() => { loading = null; subs.forEach((f) => f()); });
  return loading;
}

/** Fetch again now, e.g. after a profile was turned on or off. */
export function refreshUsage() { return load(); }

export function useUsage() {
  const [, tick] = useState(0);
  const { overview } = useApp();
  // The list follows the enabled profiles: reload when they change.
  const key = overview?.profiles.filter((p) => p.enabled).map((p) => p.id).join(',') ?? '';
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    void load();
  }, [key]);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    if (!cache) void load();
    const t = setInterval(() => { if (!document.hidden) void load(); }, 120_000);
    return () => { subs.delete(f); clearInterval(t); };
  }, []);
  return { usage: cache, error, loading: !!loading, refresh: () => load(true) };
}

export function resetsIn(ts?: number) {
  if (!ts) return '';
  const m = Math.max(0, Math.round((ts - Date.now()) / 60000));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${m % 60}m`;
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24}h`;
}

/** "Fri, Dec 18 at 9:00 AM" */
export function resetsAt(ts: number) {
  const d = new Date(ts);
  return `${d.toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric' })} at ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
}

export function barColor(p: number) {
  return p >= 90 ? 'var(--color-danger)' : p >= 75 ? 'var(--color-accent)' : 'var(--color-info)';
}
