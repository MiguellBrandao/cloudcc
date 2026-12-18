// "Connect to another computer": checks a URL the user typed and tells whether a CloudCC answers there.
//
// The check goes through Chromium's network stack (net.fetch), so it uses the system's certificates and proxy, and
// a certificate error fails it like it would fail the window. Nothing here bypasses certificate checks.
import net from 'node:net';
import { net as enet } from 'electron';
import { getPrefs, setPrefs } from './prefs';

export type ProbeError = 'invalid' | 'unreachable' | 'notCloudcc' | 'cert';
export type ProbeResult = { ok: true; origin: string; version: string; name: string; insecure: boolean } | { ok: false; error: ProbeError; origin?: string };

/** `my-pc.ts.net`, `https://x.dev/some/path` or `192.168.1.64:4317` become an origin. Only http and https. */
export function normalizeRemote(input: string): string | undefined {
  let raw = input.trim();
  if (!raw) return undefined;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    // No scheme: plain http for an IP address, localhost or a LAN name (how CloudCC serves the LAN), https for any
    // other name (a public URL, Tailscale Serve on *.ts.net).
    const host = raw.startsWith('[') ? raw.slice(0, raw.indexOf(']') + 1) : raw.split(/[/:?#]/)[0];
    const h = host.replace(/^\[|\]$/g, '').toLowerCase();
    const lan = net.isIP(h) !== 0 || h === 'localhost' || !h.includes('.') || /\.(local|lan|home\.arpa)$/.test(h);
    raw = (lan ? 'http://' : 'https://') + raw;
  }
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return undefined;
    if (u.username || u.password || !u.hostname) return undefined;
    return u.origin;
  } catch {
    return undefined;
  }
}

/** Loopback, LAN, link-local, Tailscale (100.64.0.0/10, *.ts.net) or a .local name: no plain-http warning there. */
export function isPrivateHost(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.ts.net') || h.endsWith('.lan') || h.endsWith('.home.arpa')) return true;
  if (!h.includes('.') && net.isIP(h) === 0) return true; // a bare machine name on the LAN
  if (net.isIPv4(h)) {
    const [a, b] = h.split('.').map(Number);
    return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127);
  }
  if (net.isIPv6(h)) return h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80');
  return false;
}

/** This computer: 127.0.0.0/8, ::1 or localhost. */
export function isLoopbackHost(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (h === 'localhost' || h.endsWith('.localhost') || h === '::1') return true;
  return net.isIPv4(h) && h.startsWith('127.');
}

/** Tailscale: its CGNAT range 100.64.0.0/10 or a MagicDNS name. Tailscale encrypts the traffic itself (WireGuard). */
export function isTailscaleHost(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (h.endsWith('.ts.net')) return true;
  if (!net.isIPv4(h)) return false;
  const [a, b] = h.split('.').map(Number);
  return a === 100 && b >= 64 && b <= 127;
}

/**
 * Plain http anywhere but this computer or Tailscale: passwords and chats travel unencrypted. That includes the LAN
 * (192.168.x.x, *.local…): on a shared Wi-Fi anyone on the network can read them, so the user is warned there too.
 */
export function isInsecureRemote(origin: string): boolean {
  const u = new URL(origin);
  return u.protocol === 'http:' && !isLoopbackHost(u.hostname) && !isTailscaleHost(u.hostname);
}

export const remoteName = (origin: string) => new URL(origin).host;

/** Asks `GET /api/status` (public on every CloudCC) and checks the answer looks like one. */
export async function probeRemote(input: string, timeoutMs = 8000): Promise<ProbeResult> {
  const origin = normalizeRemote(input);
  if (!origin) return { ok: false, error: 'invalid' };
  let r: Response;
  try {
    r = await enet.fetch(`${origin}/api/status`, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: 'application/json' },
      // A remote probe must not send the window's cookies or reuse its cache.
      credentials: 'omit',
      cache: 'no-store',
    } as RequestInit);
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    return { ok: false, origin, error: /CERT|SSL|certificate/i.test(msg) ? 'cert' : 'unreachable' };
  }
  // A redirect (http to https, a bare name to its canonical host) is followed: the window opens where it ended.
  let final = origin;
  try {
    const u = new URL(r.url);
    if (u.pathname === '/api/status' && (u.protocol === 'https:' || u.protocol === 'http:')) final = u.origin;
    else return { ok: false, origin, error: 'notCloudcc' };
  } catch {
    /* keep the typed origin */
  }
  try {
    const j = (await r.json()) as { version?: unknown; setupComplete?: unknown; os?: { name?: unknown } };
    if (!r.ok || typeof j.version !== 'string' || typeof j.setupComplete !== 'boolean' || typeof j.os?.name !== 'string') {
      return { ok: false, origin, error: 'notCloudcc' };
    }
    return { ok: true, origin: final, version: j.version, name: remoteName(final), insecure: isInsecureRemote(final) };
  } catch {
    return { ok: false, origin, error: 'notCloudcc' };
  }
}

// ---------------- the saved choice ----------------

const MAX_RECENT = 5;

export const savedConnection = () => getPrefs().connection;
export const recentRemotes = () => (getPrefs().recentRemotes ?? []).filter((o) => normalizeRemote(o) === o);

export function saveLocal() {
  setPrefs({ connection: { mode: 'local' } });
}

export function saveRemote(origin: string) {
  const recent = [origin, ...recentRemotes().filter((o) => o !== origin)].slice(0, MAX_RECENT);
  setPrefs({ connection: { mode: 'remote', origin }, recentRemotes: recent });
}

export function forgetRemote(origin: string) {
  setPrefs({ recentRemotes: recentRemotes().filter((o) => o !== origin) });
}
