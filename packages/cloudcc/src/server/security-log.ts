// A short history of sign-ins and security changes, shown in Settings, so the owner can spot a sign-in that was not
// theirs. One JSON object per line in <CLOUDCC_HOME>/security.log (mode 0600), trimmed to the newest entries.
import fs from 'node:fs';
import path from 'node:path';
import type { SecurityEvent, SecurityEventKind } from '../shared/api.js';
import { DATA_DIR } from './store.js';

const FILE = path.join(DATA_DIR, 'security.log');
const KEEP = 300;
const MAX_BYTES = 256 * 1024;

let cache: SecurityEvent[] | null = null;

function load(): SecurityEvent[] {
  if (cache) return cache;
  try {
    cache = fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).flatMap((l) => {
      try { return [JSON.parse(l) as SecurityEvent]; } catch { return []; }
    });
  } catch {
    cache = [];
  }
  return cache;
}

// Failed sign-ins can come in floods: keep one line per address and minute, so they cannot push real events out.
const lastFail = new Map<string, number>();

export function logEvent(kind: SecurityEventKind, info: { ip?: string; device?: string; detail?: string } = {}) {
  const now = Date.now();
  if (kind === 'loginFailed') {
    const k = info.ip ?? '';
    if (now - (lastFail.get(k) ?? 0) < 60_000) return;
    lastFail.set(k, now);
    if (lastFail.size > 1000) lastFail.clear();
  }
  const e: SecurityEvent = { at: now, kind, ...clean(info) };
  const list = load();
  list.push(e);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    let size = 0;
    try { size = fs.statSync(FILE).size; } catch { /* new */ }
    if (size > MAX_BYTES || list.length > KEEP * 2) {
      cache = list.slice(-KEEP);
      fs.writeFileSync(FILE, cache.map((x) => JSON.stringify(x)).join('\n') + '\n', { mode: 0o600 });
    } else {
      fs.appendFileSync(FILE, JSON.stringify(e) + '\n', { mode: 0o600 });
    }
  } catch {
    /* the log is a nicety: never fail a sign-in over it */
  }
}

function clean(info: { ip?: string; device?: string; detail?: string }) {
  const out: { ip?: string; device?: string; detail?: string } = {};
  if (info.ip) out.ip = info.ip.slice(0, 64);
  if (info.device) out.device = info.device.slice(0, 80);
  if (info.detail) out.detail = info.detail.slice(0, 160);
  return out;
}

export function listEvents(limit = 100): SecurityEvent[] {
  return load().slice(-limit).reverse();
}
