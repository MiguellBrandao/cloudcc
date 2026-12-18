import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import net from 'node:net';
import dns from 'node:dns/promises';
import https from 'node:https';
import type { IncomingMessage } from 'node:http';
import type { LookupAddress } from 'node:dns';
import { DATA_DIR } from './store.js';

// Icons for plugins and connectors. The server finds them (a file in the plugin, a GitHub owner avatar or a site's
// favicon), keeps them on disk under CLOUDCC_HOME/icons and serves them from its own origin, so the browser never
// calls a third party and icons keep showing offline. Only https sources and real image bytes are accepted.

/** Where an icon may come from, tried in order. */
export type IconSource =
  | { file: string; root: string } // a file inside a plugin folder
  | { url: string } // an https image
  | { avatar: string } // a GitHub user or organization
  | { site: string }; // a host name: its favicon (then its parent domain's)

const DIR = path.join(DATA_DIR, 'icons');
const KEY_RE = /^[a-f0-9]{32}$/;
const MAX_IMAGE = 512 * 1024;
const MAX_HTML = 384 * 1024;
const MAX_FILE = 1024 * 1024;
const FRESH = 30 * 24 * 3600_000; // re-read a found icon after a month
const RETRY = 24 * 3600_000; // look again for one that was not found after a day
const STEP_MS = 5000;
const TOTAL_MS = 12_000;

const known = new Map<string, IconSource[]>();
const inflight = new Map<string, Promise<Icon | null>>();
const written = new Set<string>();

export interface Icon { body: Buffer; type: string }

/** Registers where an icon can come from and returns its same-origin URL, or undefined when there is nothing to try. */
export function iconUrl(sources: (IconSource | undefined | null | false)[]): string | undefined {
  const list: IconSource[] = [];
  const seen = new Set<string>();
  for (const s of sources) {
    if (!s) continue;
    const k = JSON.stringify(s);
    if (seen.has(k)) continue;
    seen.add(k);
    list.push(s);
  }
  if (!list.length) return undefined;
  const key = crypto.createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 32);
  if (!known.has(key)) known.set(key, list);
  if (!written.has(key)) {
    written.add(key);
    // kept on disk so the URL still works after a restart, before the lists are read again
    try {
      fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
      const f = path.join(DIR, `${key}.src.json`);
      if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(list));
    } catch { /* the in-memory copy still works */ }
  }
  return `/api/plugins/icon/${key}`;
}

/** The icon for a key from iconUrl, or null when none of its sources has one. */
export async function getIcon(key: string): Promise<Icon | null> {
  if (!KEY_RE.test(key)) return null;
  const sources = known.get(key) ?? readJson<IconSource[]>(path.join(DIR, `${key}.src.json`));
  if (!Array.isArray(sources)) return null;
  known.set(key, sources);
  // a file in the plugin folder is read each time: it changes when the plugin updates
  for (const s of sources) {
    if ('file' in s) {
      const icon = readLocal(s.file, s.root);
      if (icon) return icon;
    }
  }
  const remote = sources.filter((s) => !('file' in s));
  if (!remote.length) return null;
  const cached = readCache(key);
  if (cached && Date.now() - cached.at < FRESH) return cached.icon;
  const none = path.join(DIR, `${key}.none`);
  if (!cached && fs.existsSync(none) && Date.now() - fs.statSync(none).mtimeMs < RETRY) return null;
  let p = inflight.get(key);
  if (!p) {
    p = resolveRemote(remote).then((icon) => {
      try {
        fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
        if (icon) {
          fs.writeFileSync(path.join(DIR, `${key}.img`), icon.body);
          fs.writeFileSync(path.join(DIR, `${key}.json`), JSON.stringify({ type: icon.type, at: Date.now() }));
          fs.rmSync(none, { force: true });
        } else if (!cached) fs.writeFileSync(none, '');
      } catch { /* served from memory this time */ }
      return icon ?? cached?.icon ?? null; // offline: keep the old one
    }).finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  return p;
}

function readJson<T>(f: string): T | undefined {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')) as T; } catch { return undefined; }
}

function readCache(key: string): { icon: Icon; at: number } | undefined {
  const meta = readJson<{ type?: string; at?: number }>(path.join(DIR, `${key}.json`));
  if (!meta?.type) return undefined;
  try { return { icon: { body: fs.readFileSync(path.join(DIR, `${key}.img`)), type: meta.type }, at: meta.at ?? 0 }; } catch { return undefined; }
}

// ---------------- image checks ----------------

/** The image type from the bytes themselves; undefined when it is not an image we serve. */
export function sniff(buf: Buffer): string | undefined {
  if (buf.length < 16) return undefined;
  if (buf[0] === 0x89 && buf.subarray(1, 4).toString('latin1') === 'PNG') return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 4).toString('latin1') === 'GIF8') return 'image/gif';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  if (buf[0] === 0 && buf[1] === 0 && buf[2] === 1 && buf[3] === 0) return 'image/x-icon';
  const head = buf.subarray(0, 2048).toString('utf8').replace(/^﻿/, '').trimStart();
  if (head.startsWith('<') && /<svg[\s>]/i.test(head) && !/<html[\s>]/i.test(head)) return 'image/svg+xml';
  return undefined;
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|ico)$/i;

function readLocal(file: string, root: string): Icon | null {
  try {
    const realRoot = fs.realpathSync(root);
    const real = fs.realpathSync(file);
    if (!real.startsWith(realRoot + path.sep) || !IMAGE_EXT.test(real)) return null;
    const st = fs.statSync(real);
    if (!st.isFile() || st.size > MAX_FILE) return null;
    const body = fs.readFileSync(real);
    const type = sniff(body);
    return type ? { body, type } : null;
  } catch { return null; }
}

// ---------------- fetching ----------------

function privateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b, c] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127
      || (a === 100 && b >= 64 && b < 128) // carrier-grade NAT, Tailscale
      || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168)
      || (a === 192 && b === 0 && c === 0) // IETF protocol assignments
      || (a === 192 && b === 0 && c === 2) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113) // documentation
      || (a === 198 && (b === 18 || b === 19)) // benchmarking
      || a >= 224; // multicast and reserved
  }
  if (!net.isIPv6(ip)) return true;
  const v = ip.toLowerCase().replace(/%.*$/, '');
  const words = expand6(v);
  if (!words) return true;
  if (words.every((w) => w === 0)) return true; // ::
  if (words.slice(0, 7).every((w) => w === 0) && words[7] === 1) return true; // ::1
  const v4 = (hi: number, lo: number) => `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
  // IPv4-mapped (::ffff:a.b.c.d) and IPv4-compatible (::a.b.c.d): judge the IPv4 address inside
  if (words.slice(0, 5).every((w) => w === 0) && (words[5] === 0xffff || words[5] === 0)) return privateIp(v4(words[6], words[7]));
  if (words[0] === 0x64 && words[1] === 0xff9b) return true; // NAT64 (64:ff9b::/96 and /48) reaches IPv4 hosts
  if (words[0] === 0x2002) return true; // 6to4 carries an IPv4 address
  if (words[0] === 0x2001 && words[1] === 0) return true; // Teredo
  if (words[0] === 0x2001 && words[1] === 0xdb8) return true; // documentation
  if ((words[0] & 0xfe00) === 0xfc00) return true; // unique local fc00::/7
  if ((words[0] & 0xffc0) === 0xfe80) return true; // link-local fe80::/10
  if ((words[0] & 0xffc0) === 0xfec0) return true; // old site-local
  if ((words[0] & 0xff00) === 0xff00) return true; // multicast
  return false;
}

/** The eight 16-bit words of an IPv6 address (with a dotted IPv4 tail allowed), or null. */
function expand6(v: string): number[] | null {
  let s = v;
  const tail = /(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (tail) {
    const p = tail[1].split('.').map(Number);
    s = s.slice(0, tail.index) + ((p[0] << 8) | p[1]).toString(16) + ':' + ((p[2] << 8) | p[3]).toString(16);
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const parse = (x: string) => (x ? x.split(':').map((h) => parseInt(h, 16)) : []);
  const head = parse(halves[0]);
  const rest = halves.length === 2 ? parse(halves[1]) : [];
  const fill = 8 - head.length - rest.length;
  if (fill < 0 || (halves.length === 1 && fill !== 0)) return null;
  const out = [...head, ...Array(fill).fill(0), ...rest];
  return out.some((w) => Number.isNaN(w) || w < 0 || w > 0xffff) ? null : out;
}

/**
 * Only public host names: no IP addresses, no local names, and nothing that resolves to a private address. Returns
 * the address the request must connect to: it is resolved once here and pinned, so a DNS answer that changes
 * between this check and the connection (DNS rebinding) cannot point the request at this computer or the LAN.
 */
async function publicAddress(host: string): Promise<LookupAddress | null> {
  const h = host.toLowerCase().replace(/\.$/, '');
  if (!h.includes('.') || net.isIP(h.replace(/^\[|\]$/g, ''))) return null;
  if (/\.(local|localhost|internal|lan|home|arpa|test|invalid|corp)$/.test(h)) return null;
  try {
    const addrs = await dns.lookup(h, { all: true });
    return addrs.length > 0 && addrs.every((a) => !privateIp(a.address)) ? addrs[0] : null;
  } catch { return null; }
}

/** One https GET that connects only to `addr` (the TLS name is still the URL's host). */
function pinnedGet(u: URL, addr: LookupAddress, timeoutMs: number): Promise<IncomingMessage | null> {
  return new Promise((resolve) => {
    const req = https.request(u, {
      method: 'GET',
      lookup: ((_host: string, opts: { all?: boolean }, cb: (...a: unknown[]) => void) => {
        if (opts?.all) cb(null, [addr]);
        else cb(null, addr.address, addr.family);
      }) as never,
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CloudCC icon fetch)', Accept: 'image/*,text/html;q=0.8,*/*;q=0.5', 'Accept-Encoding': 'identity' },
    }, (res) => resolve(res));
    req.on('error', () => resolve(null));
    req.end();
  });
}

async function fetchCapped(url: string, max: number, deadline: number): Promise<{ body: Buffer; type: string; url: string } | null> {
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  for (let hop = 0; hop < 5; hop++) {
    if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null;
    const addr = await publicAddress(u.hostname);
    if (!addr) return null;
    const left = deadline - Date.now();
    if (left < 300) return null;
    const res = await pinnedGet(u, addr, Math.min(STEP_MS, left));
    if (!res) return null;
    const status = res.statusCode ?? 0;
    const header = (n: string) => { const v = res.headers[n]; return Array.isArray(v) ? v[0] : v; };
    if (status >= 300 && status < 400) {
      const loc = header('location');
      res.destroy();
      if (!loc) return null;
      try { u = new URL(loc, u); } catch { return null; }
      continue;
    }
    if (status < 200 || status >= 300) { res.destroy(); return null; }
    const len = Number(header('content-length') ?? 0);
    if (len > max) { res.destroy(); return null; }
    const chunks: Buffer[] = [];
    let size = 0;
    try {
      for await (const chunk of res as AsyncIterable<Buffer>) {
        size += chunk.length;
        if (size > max) { res.destroy(); return null; }
        chunks.push(chunk);
      }
    } catch { return null; }
    return { body: Buffer.concat(chunks), type: (header('content-type') ?? '').split(';')[0].trim().toLowerCase(), url: u.toString() };
  }
  return null;
}

async function fetchImage(url: string, deadline: number): Promise<Icon | null> {
  const r = await fetchCapped(url, MAX_IMAGE, deadline);
  if (!r) return null;
  // the server must call it an image (or say nothing useful) and the bytes must be one
  if (r.type && !r.type.startsWith('image/') && r.type !== 'application/octet-stream' && r.type !== 'binary/octet-stream') return null;
  const type = sniff(r.body);
  if (!type || r.body.length < 64) return null;
  return { body: r.body, type };
}

interface LinkIcon { href: string; score: number }

/** Icon links in a page's head, best first: large touch icons and sized PNGs, then SVG, then the rest. */
export function iconLinks(html: string, base: string): string[] {
  const out: LinkIcon[] = [];
  const head = html.slice(0, MAX_HTML);
  for (const m of head.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    const attr = (n: string) => new RegExp(`\\b${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(1).find((x) => x !== undefined);
    const rel = (attr('rel') ?? '').toLowerCase();
    if (!/\b(icon|apple-touch-icon|apple-touch-icon-precomposed)\b/.test(rel) || /mask-icon/.test(rel)) continue;
    const href = attr('href');
    if (!href || href.startsWith('data:')) continue;
    let abs: string;
    try { abs = new URL(href.replace(/&amp;/g, '&'), base).toString(); } catch { continue; }
    const sizes = /(\d+)x\d+/.exec(attr('sizes') ?? '');
    const type = (attr('type') ?? '').toLowerCase();
    let score = sizes ? Number(sizes[1]) : rel.includes('apple-touch-icon') ? 180 : /\.svg(\?|$)/i.test(abs) || type.includes('svg') ? 120 : 32;
    if (score > 256) score = 256 - score / 100; // huge ones last among the big
    out.push({ href: abs, score });
  }
  return out.sort((a, b) => b.score - a.score).map((x) => x.href);
}

async function siteIcon(host: string, deadline: number): Promise<Icon | null> {
  const hosts = [host];
  const parts = host.split('.');
  // docs.example.com -> example.com (not for short second levels such as co.uk)
  if (parts.length > 2 && parts[parts.length - 2].length > 3) hosts.push(parts.slice(-2).join('.'));
  for (const h of hosts) {
    if (Date.now() > deadline) return null;
    const page = await fetchCapped(`https://${h}/`, MAX_HTML, deadline);
    const links = page && page.type.includes('html') ? iconLinks(page.body.toString('utf8'), page.url) : [];
    const origin = page ? new URL(page.url).origin : `https://${h}`;
    for (const href of [...links.slice(0, 3), `${origin}/favicon.ico`]) {
      const icon = await fetchImage(href, deadline);
      if (icon) return icon;
    }
  }
  return null;
}

async function resolveRemote(sources: IconSource[]): Promise<Icon | null> {
  const deadline = Date.now() + TOTAL_MS;
  for (const s of sources) {
    if (Date.now() > deadline) break;
    let icon: Icon | null = null;
    if ('url' in s) icon = await fetchImage(s.url, deadline);
    else if ('avatar' in s) icon = await fetchImage(`https://github.com/${encodeURIComponent(s.avatar)}.png?size=96`, deadline);
    else if ('site' in s) icon = await siteIcon(s.site, deadline);
    if (icon) return icon;
  }
  return null;
}

// ---------------- building the sources ----------------

const GITHUB_OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
// code hosts and package sites: their favicon says nothing about the plugin
const GENERIC_HOSTS = /(^|\.)(github\.com|gitlab\.com|bitbucket\.org|npmjs\.com|pypi\.org|codeberg\.org|sr\.ht|githubusercontent\.com|github\.io)$/i;

/** The owner of a github.com URL (or owner/repo), if it is one. */
export function githubOwner(u: string | undefined): string | undefined {
  if (!u) return undefined;
  const m = /^(?:git\+)?(?:https?:\/\/|git@)?(?:www\.)?github\.com[/:]([^/]+)/i.exec(u.trim()) ?? /^([A-Za-z0-9-]+)\/[\w.-]+$/.exec(u.trim());
  const owner = m?.[1];
  return owner && GITHUB_OWNER.test(owner) ? owner : undefined;
}

/** The host of an https or http URL, when it is a public-looking name worth a favicon. */
export function siteOf(u: string | undefined): string | undefined {
  if (!u) return undefined;
  try {
    const url = new URL(u.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    const h = url.hostname.toLowerCase();
    if (!h.includes('.') || net.isIP(h.replace(/^\[|\]$/g, '')) || GENERIC_HOSTS.test(h)) return undefined;
    return h;
  } catch { return undefined; }
}

const ICON_FILES = ['.claude-plugin/icon.png', '.claude-plugin/icon.svg', '.claude-plugin/logo.png', '.claude-plugin/logo.svg', 'icon.png', 'icon.svg', 'logo.png', 'logo.svg', 'assets/icon.png', 'assets/icon.svg', 'assets/logo.png', 'assets/logo.svg'];
const MANIFESTS = ['.claude-plugin/plugin.json', 'plugin.json', '.cursor-plugin/plugin.json', '.codex-plugin/plugin.json', 'gemini-extension.json'];

/** Icon or logo paths named in a manifest, a few levels deep (some keep it under extensions.*.interface). */
function manifestIcons(o: unknown, depth = 0, out: string[] = []): string[] {
  if (!o || typeof o !== 'object' || depth > 4 || out.length > 6) return out;
  for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
    if (typeof v === 'string' && /^(icon|logo|iconPath|logoPath|composerIcon|logoUrl|iconUrl)$/i.test(k)) out.push(v);
    else if (v && typeof v === 'object' && !Array.isArray(v)) manifestIcons(v, depth + 1, out);
  }
  return out;
}

/** Icons shipped inside a plugin folder: known file names and icon fields of its manifests. */
export function folderIcons(root: string | undefined): IconSource[] {
  if (!root) return [];
  let base: string;
  try { base = path.resolve(root); if (!fs.statSync(base).isDirectory()) return []; } catch { return []; }
  const out: IconSource[] = [];
  for (const m of MANIFESTS) {
    const j = readJson<unknown>(path.join(base, m));
    if (!j) continue;
    for (const v of manifestIcons(j)) {
      if (/^https:\/\//i.test(v)) out.push({ url: v });
      else if (!/^[a-z]+:/i.test(v)) {
        const f = path.resolve(path.dirname(path.join(base, m)), v);
        if (f.startsWith(base + path.sep) && IMAGE_EXT.test(f) && fs.existsSync(f)) out.push({ file: f, root: base });
      }
    }
  }
  for (const rel of ICON_FILES) {
    const f = path.join(base, rel);
    if (fs.existsSync(f)) out.push({ file: f, root: base });
  }
  // PNG before SVG among local files is fine; keep at most a few
  return out.slice(0, 4);
}

export interface PluginIconInfo {
  root?: string;
  homepage?: string;
  repositories?: (string | undefined)[];
  authorName?: string;
  authorUrl?: string;
  /** the GitHub owner of the marketplace that lists it, e.g. anthropics */
  marketOwner?: string;
  /** URLs of remote MCP servers the plugin ships */
  mcpUrls?: string[];
}

/**
 * Sources for a plugin's icon: a file it ships, its homepage's favicon, its repository owner's GitHub avatar, its
 * author's site. A marketplace's own GitHub owner is used only when the plugin is by that owner (or names no
 * author), so a partner plugin kept in Anthropic's repository does not get Anthropic's avatar.
 */
export function pluginIconSources(i: PluginIconInfo): IconSource[] {
  const out: IconSource[] = [...folderIcons(i.root)];
  const author = (i.authorName ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ownerOk = (owner: string) => {
    if (!i.marketOwner || owner.toLowerCase() !== i.marketOwner.toLowerCase()) return true;
    if (!author) return true;
    const o = owner.toLowerCase().replace(/[^a-z0-9]/g, '');
    return o.includes(author) || author.includes(o.replace(/s$/, ''));
  };
  const homeSite = siteOf(i.homepage);
  if (homeSite) out.push({ site: homeSite });
  const owners = [i.homepage, ...(i.repositories ?? [])].map(githubOwner).filter((o): o is string => !!o);
  for (const o of owners) if (ownerOk(o)) out.push({ avatar: o });
  const authorSite = siteOf(i.authorUrl);
  if (authorSite) out.push({ site: authorSite });
  // "GitHub", "Microsoft", "Upstash": a one-word author is very often its GitHub organization
  const one = (i.authorName ?? '').trim();
  if (GITHUB_OWNER.test(one) && one.length > 2) out.push({ avatar: one.toLowerCase() });
  for (const u of i.mcpUrls ?? []) out.push(...connectorIconSources('', u));
  return out;
}

/** claude.ai connectors carry no URL of their service: the sites of the common ones. */
const CONNECTOR_SITES: Record<string, string> = {
  gmail: 'mail.google.com', 'google calendar': 'calendar.google.com', 'google drive': 'drive.google.com', 'google docs': 'docs.google.com',
  'google sheets': 'sheets.google.com', 'google slides': 'slides.google.com', slack: 'slack.com', notion: 'notion.so', linear: 'linear.app',
  asana: 'asana.com', atlassian: 'atlassian.com', jira: 'atlassian.com', confluence: 'atlassian.com', box: 'box.com', hubspot: 'hubspot.com',
  intercom: 'intercom.com', 'monday.com': 'monday.com', figma: 'figma.com', canva: 'canva.com', github: 'github.com', gitlab: 'gitlab.com',
  sentry: 'sentry.io', stripe: 'stripe.com', vercel: 'vercel.com', cloudflare: 'cloudflare.com', supabase: 'supabase.com', zapier: 'zapier.com',
  airtable: 'airtable.com', dropbox: 'dropbox.com', 'microsoft 365': 'microsoft.com', outlook: 'outlook.com', teams: 'teams.microsoft.com',
  salesforce: 'salesforce.com', zoom: 'zoom.us', trello: 'trello.com', clickup: 'clickup.com', miro: 'miro.com', paypal: 'paypal.com',
  shopify: 'shopify.com', hostinger: 'hostinger.com', dokploy: 'dokploy.com', '1to10': '1to10.com', claude: 'claude.ai',
};

const SPECIAL_ICON_HOSTS: Record<string, string> = { 'mail.google.com': 'gmail.com' };

/** Sources for a connector's icon: the site behind its URL, or the service a claude.ai connector is named after. */
export function connectorIconSources(displayName: string, url?: string): IconSource[] {
  const out: IconSource[] = [];
  const host = siteOf(url) ?? (githubOwner(url) ? 'github.com' : undefined);
  if (host && !/(^|\.)(anthropic\.com|claude\.ai)$/.test(host)) {
    // mcp.example.com and api.example.com say less than example.com
    const bare = host.replace(/^(mcp|api|server|remote|sse)[.-]/, '');
    if (bare.includes('.')) out.push({ site: bare });
    if (bare !== host) out.push({ site: host });
  }
  const n = displayName.toLowerCase().replace(/^claude\.ai\s+/, '').replace(/[-_]+/g, ' ').trim();
  const site = CONNECTOR_SITES[n] ?? CONNECTOR_SITES[n.split(' ')[0]] ?? (/^[a-z0-9-]+\.[a-z]{2,}$/.test(n) ? n : undefined);
  if (site) out.push({ site: SPECIAL_ICON_HOSTS[site] ?? site });
  return out;
}
