import { useCallback, useEffect, useRef, useState } from 'react';
import { errMsg } from './api';
import { onReconnect } from './connection';

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], opts: { intervalMs?: number } = {}) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const alive = useRef(true);

  const reload = useCallback(async () => {
    try {
      const d = await fnRef.current();
      if (alive.current) { setData(d); setError(undefined); }
    } catch (e) {
      if (alive.current) setError(errMsg(e));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    setLoading(true);
    void reload();
    let t: ReturnType<typeof setInterval> | undefined;
    if (opts.intervalMs) t = setInterval(() => { if (!document.hidden) void reload(); }, opts.intervalMs);
    // Back after the server was out of reach (a restart, a network change): load again.
    const off = onReconnect(() => void reload());
    return () => { alive.current = false; off(); if (t) clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error, loading, reload, setData };
}
