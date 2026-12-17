import { useEffect, useState } from 'react';
import type { ProfileUsage } from '@shared/api';
import { api } from './api';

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

export function useUsage() {
  const [, tick] = useState(0);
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
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ${m % 60} min`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ${h % 24} h`;
}

export function barColor(p: number) {
  return p >= 90 ? 'var(--color-danger)' : p >= 70 ? 'var(--color-accent)' : 'var(--color-ok)';
}
