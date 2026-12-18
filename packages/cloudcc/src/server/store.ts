import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type { RemoteMode } from '../shared/api.js';

/** Where CloudCC keeps its own data. Override with CLOUDCC_HOME (used for demos and tests). */
export const DATA_DIR = process.env.CLOUDCC_HOME || path.join(os.homedir(), '.cloudcc');
/** Home folder scanned for .claude* profiles. Override with CLOUDCC_SCAN_HOME. */
export const SCAN_HOME = process.env.CLOUDCC_SCAN_HOME || os.homedir();

export interface UserRecord {
  username: string;
  passwordHash: string;
  totpSecret?: string;
  totpPending?: string;
  recoveryCodes?: string[]; // sha256 hashes
  /** time step (30 s) of the last accepted code: a code is never accepted twice (RFC 6238 §5.2) */
  totpLastStep?: number;
  passwordChangedAt: number;
  passkeyUserId?: string;   // random WebAuthn user handle (base64url)
  passkeys?: PasskeyRecord[];
}

export interface PasskeyRecord {
  id: string;          // credential id (base64url)
  publicKey: string;   // COSE public key (base64url)
  counter: number;
  transports?: string[];
  rpID: string;        // host name the passkey was made on
  name: string;
  createdAt: number;
  lastUsed?: number;
}

export interface AuthSession {
  id: string;          // public id
  tokenHash: string;   // sha256 of the cookie value
  label: string;
  createdAt: number;
  lastSeen: number;
  /** last time this device proved who it is (sign-in or re-confirmation): sensitive actions need it to be recent */
  authAt?: number;
}

export interface ProfileSetting {
  dir: string; label: string; enabled: boolean; isDefault: boolean;
  /** Claude in Chrome in new chats; unset follows Claude Code's own "Enabled by default" setting */
  chrome?: boolean;
  /** Claude's artifacts (claude-artifacts MCP) in chats; default on */
  artifacts?: boolean;
}

export interface Config {
  version: 1;
  port: number;
  host: string;
  setupComplete: boolean;
  setupToken?: string;
  sessionSecret: string;
  user?: UserRecord;
  sessions: AuthSession[];
  profiles: ProfileSetting[];
  autostart: boolean;
  keepAwake: boolean;
  lan: boolean;
  remote: { mode: RemoteMode; publicUrl?: string; hostname?: string; tunnelId?: string };
  failedLogins: { count: number; lockedUntil: number };
  /** folders added with "Add project": real paths, shown even before they have chats */
  savedProjects?: { path: string; addedAt: number }[];
  /** where clones and new projects go; unset means ~/Projects */
  projectsDir?: string;
  /** folders whose own Claude Code settings (hooks, MCP servers…) may load: see trust.ts */
  trustedFolders?: string[];
}

export interface Meta {
  sessions: Record<string, { title?: string; pinned?: boolean }>; // key: profileId:sessionId
  projects: Record<string, { name?: string; pinned?: boolean; kind?: 'project' | 'chat' }>; // key: absolute path
}

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const META_FILE = path.join(DATA_DIR, 'meta.json');

function defaultConfig(): Config {
  return {
    version: 1,
    port: 4317,
    host: '127.0.0.1',
    setupComplete: false,
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    sessions: [],
    profiles: [],
    autostart: true,
    keepAwake: true,
    lan: false,
    remote: { mode: 'none' },
    failedLogins: { count: 0, lockedUntil: 0 },
  };
}

let config: Config = { ...defaultConfig(), ...readJson<Partial<Config>>(CONFIG_FILE, {}) };
let configMtime = mtimeOf(CONFIG_FILE);
let lastCheck = 0;

function mtimeOf(file: string) {
  try {
    return fs.statSync(file).mtimeMs;
  } catch {
    return 0;
  }
}

/** Another process (e.g. `cloudcc reset-password`) changed config.json: pick it up. */
function refreshIfChanged() {
  if (Date.now() - lastCheck < 1000) return;
  lastCheck = Date.now();
  const m = mtimeOf(CONFIG_FILE);
  if (m && m !== configMtime) {
    config = { ...defaultConfig(), ...readJson<Partial<Config>>(CONFIG_FILE, {}) };
    configMtime = m;
  }
}
let meta: Meta = { sessions: {}, projects: {}, ...readJson<Partial<Meta>>(META_FILE, {}) };

export function getConfig(): Config {
  refreshIfChanged();
  return config;
}

export function updateConfig(patch: Partial<Config> | ((c: Config) => void)) {
  lastCheck = 0;
  refreshIfChanged();
  if (typeof patch === 'function') patch(config);
  else config = { ...config, ...patch };
  writeJsonAtomic(CONFIG_FILE, config);
  configMtime = mtimeOf(CONFIG_FILE);
}

export function reloadConfig() {
  config = { ...defaultConfig(), ...readJson<Partial<Config>>(CONFIG_FILE, {}) };
  configMtime = mtimeOf(CONFIG_FILE);
}

let metaTimer: NodeJS.Timeout | undefined;
export function getMeta(): Meta {
  return meta;
}
export function updateMeta(fn: (m: Meta) => void) {
  fn(meta);
  clearTimeout(metaTimer);
  metaTimer = setTimeout(() => writeJsonAtomic(META_FILE, meta), 200);
}

export function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  // mkdir keeps the mode of a folder that already exists: tighten it (config.json holds the password hash and sessions)
  try { if (process.platform !== 'win32') fs.chmodSync(DATA_DIR, 0o700); } catch { /* not ours to change */ }
  if (!fs.existsSync(CONFIG_FILE)) writeJsonAtomic(CONFIG_FILE, config);
}

export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
