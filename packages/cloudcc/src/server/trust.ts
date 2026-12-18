// Folder trust, like Claude Code's "Do you trust the files in this folder?" dialog.
//
// A project folder can carry settings that run code the moment Claude Code starts there: hooks, stdio MCP servers in
// .mcp.json, apiKeyHelper, a status line command, env overrides, plugins, broad permission rules. The CLI asks before
// it loads them; the Agent SDK does not. So CloudCC asks instead: until a folder is trusted, its project settings are
// not loaded (probes read user settings only) and a chat does not start there.
//
// A folder counts as trusted when the person trusted it (or a folder above it) in CloudCC, or when Claude Code itself
// already did (projects[folder].hasTrustDialogAccepted in the profile's .claude.json). A folder without any such
// settings needs no decision: there is nothing in it that would run.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TrustFinding, TrustResponse } from '../shared/api.js';
import { getConfig, updateConfig, SCAN_HOME } from './store.js';
import { profileById } from './indexer.js';

function realOrResolved(p: string) {
  try { return fs.realpathSync(p); } catch { return path.resolve(p); }
}

/** The folder and every folder above it. */
function selfAndAncestors(dir: string): string[] {
  const out: string[] = [];
  let cur = path.resolve(dir);
  for (;;) {
    out.push(cur);
    const up = path.dirname(cur);
    if (up === cur) return out;
    cur = up;
  }
}

function claudeJsonFor(profileId: string | undefined) {
  const prof = profileId ? profileById(profileId) : undefined;
  const dir = prof?.dir ?? path.join(os.homedir(), '.claude');
  return path.resolve(dir) === path.join(os.homedir(), '.claude') ? path.join(os.homedir(), '.claude.json') : path.join(dir, '.claude.json');
}

function readJson(file: string): any {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return undefined; }
}

// The home folder and the root hold everything: trusting them would trust every project below. Like Claude Code,
// trust there lasts until CloudCC restarts, for that exact folder only, and never counts for folders below it.
const homes = () => [os.homedir(), SCAN_HOME];
const BROAD = () => new Set([...homes().flatMap((h) => [path.resolve(h), realOrResolved(h)]), path.parse(process.cwd()).root, '/']);
const sessionTrust = new Set<string>();

/** Trusted in CloudCC or in Claude Code, directly or through a folder above it (never through home or the root). */
export function isTrusted(cwd: string, profileId?: string): boolean {
  const real = realOrResolved(cwd);
  if (sessionTrust.has(real)) return true;
  const broad = BROAD();
  const chain = new Set([...selfAndAncestors(cwd), ...selfAndAncestors(real)].filter((p) => !broad.has(p)));
  const mine = getConfig().trustedFolders ?? [];
  if (mine.some((f) => chain.has(f))) return true;
  const projects = readJson(claudeJsonFor(profileId))?.projects;
  if (projects && typeof projects === 'object') {
    for (const p of chain) if (projects[p]?.hasTrustDialogAccepted === true) return true;
  }
  return false;
}

export function trustFolder(cwd: string) {
  const real = realOrResolved(cwd);
  if (BROAD().has(real) || BROAD().has(path.resolve(cwd))) { sessionTrust.add(real); return; }
  updateConfig((c) => {
    const list = new Set(c.trustedFolders ?? []);
    list.add(real);
    c.trustedFolders = [...list];
  });
}

const clip = (s: unknown, n = 160) => {
  const t = typeof s === 'string' ? s : JSON.stringify(s) ?? '';
  return t.length > n ? `${t.slice(0, n)}…` : t;
};

/** Everything in the folder's own Claude Code settings that would run code or widen what Claude may do. */
export function findings(cwd: string): TrustFinding[] {
  const out: TrustFinding[] = [];
  // in the home folder, .claude/ is the user's own Claude Code folder (user settings, already in effect everywhere)
  const home = homes().some((h) => realOrResolved(cwd) === realOrResolved(h));
  for (const name of home ? [] : ['settings.json', 'settings.local.json']) {
    const file = `.claude/${name}`;
    const s = readJson(path.join(cwd, '.claude', name));
    if (!s || typeof s !== 'object') continue;
    if (s.hooks && typeof s.hooks === 'object') {
      for (const [event, groups] of Object.entries<any>(s.hooks)) {
        for (const g of Array.isArray(groups) ? groups : []) {
          for (const h of Array.isArray(g?.hooks) ? g.hooks : []) {
            out.push({ kind: 'hook', name: event, detail: clip(h?.command ?? h?.url ?? h?.prompt ?? h?.type), file });
          }
        }
      }
    }
    for (const key of ['apiKeyHelper', 'awsAuthRefresh', 'awsCredentialExport', 'otelHeadersHelper']) {
      if (typeof s[key] === 'string' && s[key]) out.push({ kind: 'command', name: key, detail: clip(s[key]), file });
    }
    for (const key of ['statusLine', 'fileSuggestion']) {
      if (s[key]?.command) out.push({ kind: 'command', name: key, detail: clip(s[key].command), file });
    }
    if (s.env && typeof s.env === 'object' && Object.keys(s.env).length) {
      out.push({ kind: 'env', name: 'env', detail: Object.keys(s.env).join(', '), file });
    }
    if (s.enabledPlugins && typeof s.enabledPlugins === 'object') {
      for (const [id, on] of Object.entries(s.enabledPlugins)) if (on) out.push({ kind: 'plugin', name: id, file });
    }
    if (s.extraKnownMarketplaces && typeof s.extraKnownMarketplaces === 'object') {
      for (const id of Object.keys(s.extraKnownMarketplaces)) out.push({ kind: 'plugin', name: id, detail: 'marketplace', file });
    }
    if (s.enableAllProjectMcpServers === true) out.push({ kind: 'mcp', name: 'enableAllProjectMcpServers', detail: 'true', file });
    const allow = s.permissions?.allow;
    if (Array.isArray(allow)) {
      // Rules that let Claude run any command (or edit anything) without asking.
      const broad = allow.filter((r: unknown) => typeof r === 'string' && /^(Bash|PowerShell)(\((\*|:?\*|[^)]*\*\s*)\))?$/.test(r));
      if (broad.length) out.push({ kind: 'permission', name: 'permissions.allow', detail: clip(broad.join(', ')), file });
    }
    const mode = s.permissions?.defaultMode;
    if (mode === 'bypassPermissions') out.push({ kind: 'permission', name: 'defaultMode', detail: mode, file });
  }
  const mcp = readJson(path.join(cwd, '.mcp.json'));
  if (mcp?.mcpServers && typeof mcp.mcpServers === 'object') {
    for (const [name, srv] of Object.entries<any>(mcp.mcpServers)) {
      const detail = srv?.command ? [srv.command, ...(Array.isArray(srv.args) ? srv.args : [])].join(' ') : srv?.url;
      out.push({ kind: 'mcp', name, detail: clip(detail), file: '.mcp.json' });
    }
  }
  return out;
}

export function trustStatus(cwd: string, profileId?: string): TrustResponse {
  const trusted = isTrusted(cwd, profileId);
  const found = trusted ? [] : findings(cwd);
  return { trusted: trusted || found.length === 0, findings: found };
}

/** Project settings may load here: trusted, or nothing in the folder that would run. */
export function projectSettingsAllowed(cwd: string, profileId?: string) {
  return trustStatus(cwd, profileId).trusted;
}
