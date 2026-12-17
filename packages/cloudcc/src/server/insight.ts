import os from 'node:os';
import path from 'node:path';
import { query, type Query, type SDKUserMessage } from '@anthropic-ai/claude-agent-sdk';
import type { CommandInfo, McpServerInfo, ProfileUsage, UsageWindow } from '../shared/api.js';
import { getConfig } from './store.js';
import { profileById, profileIdFor } from './indexer.js';
import { liveForCwd } from './live.js';

// Read-only facts from Claude Code that have no file to read: plan usage limits, MCP server status and the
// slash commands of a folder. A "probe" is a Claude Code process started with no prompt; it answers control
// requests (the same ones the VS Code extension uses) and is closed after a short idle time. A live session
// in the same folder answers instead, when there is one.

const IDLE_MS = 90_000;
const never: AsyncIterable<SDKUserMessage> = { [Symbol.asyncIterator]: () => ({ next: () => new Promise<IteratorResult<SDKUserMessage>>(() => {}) }) };

interface Probe { q: Query; timer?: NodeJS.Timeout; started: number }
const probes = new Map<string, Probe>();

function envFor(profileId: string) {
  const prof = profileById(profileId);
  const env: Record<string, string | undefined> = { ...process.env };
  if (prof && path.resolve(prof.dir) !== path.join(os.homedir(), '.claude')) env.CLAUDE_CONFIG_DIR = prof.dir;
  else delete env.CLAUDE_CONFIG_DIR;
  env.CLAUDE_CODE_ENTRYPOINT = 'sdk-ts';
  return env;
}

function probe(profileId: string, cwd: string): Query {
  const live = liveForCwd(profileId, cwd);
  if (live) return live;
  const key = `${profileId}\u0000${cwd}`;
  let p = probes.get(key);
  if (!p) {
    const q = query({ prompt: never, options: { cwd, env: envFor(profileId), persistSession: false, settingSources: ['user', 'project', 'local'] } });
    p = { q, started: Date.now() };
    probes.set(key, p);
  }
  clearTimeout(p.timer);
  const entry = p;
  p.timer = setTimeout(() => {
    probes.delete(key);
    try { entry.q.close(); } catch { /* gone */ }
  }, IDLE_MS);
  return p.q;
}

function withTimeout<T>(pr: Promise<T>, ms: number, what: string): Promise<T> {
  return Promise.race([pr, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`${what} took too long`)), ms))]);
}

export function closeProbes() {
  for (const p of probes.values()) { clearTimeout(p.timer); try { p.q.close(); } catch { /* gone */ } }
  probes.clear();
}

// ---- usage ----

const usageCache = new Map<string, { at: number; data: ProfileUsage }>();

function windowOf(w: { utilization: number | null; utilization_precise?: number | null; resets_at: string | null } | null | undefined): UsageWindow | undefined {
  if (!w || w.utilization === null || w.utilization === undefined) return undefined;
  return { percent: w.utilization_precise ?? w.utilization, blocked: w.utilization >= 100, resetsAt: w.resets_at ? Date.parse(w.resets_at) : undefined };
}

export async function profileUsage(profileId: string, fresh = false): Promise<ProfileUsage> {
  const hit = usageCache.get(profileId);
  if (hit && !fresh && Date.now() - hit.at < 60_000) return hit.data;
  const prof = getConfig().profiles.find((p) => profileIdFor(p.dir) === profileId);
  const label = prof?.label ?? profileId;
  try {
    const q = probe(profileId, os.homedir());
    const [u, acct] = await withTimeout(Promise.all([
      q.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true }),
      q.accountInfo().catch(() => undefined),
    ]), 45_000, 'Reading usage');
    const rl = u.rate_limits as Record<string, Parameters<typeof windowOf>[0]> | null;
    const data: ProfileUsage = {
      profileId, label,
      plan: u.subscription_type ?? acct?.subscriptionType ?? undefined,
      email: acct?.email,
      available: u.rate_limits_available && !!rl,
      fiveHour: windowOf(rl?.five_hour),
      sevenDay: windowOf(rl?.seven_day),
      sevenDayOpus: windowOf(rl?.seven_day_opus),
      sevenDaySonnet: windowOf(rl?.seven_day_sonnet),
      sessionCostUsd: u.session?.total_cost_usd,
      checkedAt: Date.now(),
    };
    usageCache.set(profileId, { at: Date.now(), data });
    return data;
  } catch (e) {
    const data: ProfileUsage = { profileId, label, available: false, error: (e as Error).message, checkedAt: Date.now() };
    usageCache.set(profileId, { at: Date.now() - 45_000, data }); // retry a failure sooner
    return data;
  }
}

export async function allUsage(fresh = false): Promise<ProfileUsage[]> {
  const profiles = getConfig().profiles.filter((p) => p.enabled);
  return Promise.all(profiles.map((p) => profileUsage(profileIdFor(p.dir), fresh)));
}

// ---- MCP servers ----

export async function mcpServers(profileId: string, cwd: string): Promise<McpServerInfo[]> {
  const q = probe(profileId, cwd);
  let list = await withTimeout(q.mcpServerStatus(), 30_000, 'Reading MCP servers');
  // A fresh probe reports "pending" while servers connect; give them a moment to settle.
  for (let i = 0; i < 6 && list.some((s) => s.status === 'pending'); i++) {
    await new Promise((r) => setTimeout(r, 1000));
    list = await q.mcpServerStatus();
  }
  return list.map((s) => ({
    name: s.name.replace(/^claude\.ai /, ''),
    status: s.status,
    scope: s.scope ?? 'other',
    error: s.error,
    version: s.serverInfo?.version,
    tools: (s as { tools?: unknown[] }).tools?.length,
  }));
}

// ---- slash commands ----

const commandCache = new Map<string, { at: number; data: CommandInfo[] }>();

export async function commands(profileId: string, cwd: string): Promise<CommandInfo[]> {
  const key = `${profileId}\u0000${cwd}`;
  const hit = commandCache.get(key);
  if (hit && Date.now() - hit.at < 120_000) return hit.data;
  const list = await withTimeout(probe(profileId, cwd).supportedCommands(), 30_000, 'Reading commands');
  const data = list.map((c) => ({ name: c.name, description: c.description, argumentHint: (c as { argumentHint?: string }).argumentHint }));
  commandCache.set(key, { at: Date.now(), data });
  return data;
}
