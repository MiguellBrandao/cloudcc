// The CloudCC engine: the one server that serves the web app, runs chats and terminals, and answers the phone.
//
// The app never runs a second server. It talks to the background service when there is one, installs it from the
// CloudCC copy bundled in the app when there is none, and controls it through the bundled CLI
// (`cloudcc service install|start|stop|status`). The CLI and the service run on the app's own runtime: the Electron
// binary with ELECTRON_RUN_AS_NODE=1 behaves as the Node.js it embeds, so no separate Node install is needed.
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import { DATA_DIR, ENGINE_MODE, HOME_OVERRIDE, LAUNCHER, LOG_FILE, engineCli, enginePort } from './config';

export interface DesktopStatus {
  version: string;
  setupComplete: boolean;
  setupPath?: string;
  chats: { running: number; waiting: number };
  terminals: number;
}

export interface ServiceInfo {
  installed: boolean;
  manager: string;
  location: string;
  owner: 'desktop' | 'cli' | null;
  running: boolean;
  port: number;
  version: string;
}

/** `GET /api/status` (public): the version of the server on the port, or undefined when nothing answers. */
export async function health(port = enginePort()): Promise<string | undefined> {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/status`, { signal: AbortSignal.timeout(1500) });
    const j = (await r.json()) as { version?: string };
    return typeof j.version === 'string' ? j.version : undefined;
  } catch {
    return undefined;
  }
}

export async function waitForHealth(ms: number, port = enginePort()): Promise<string | undefined> {
  const end = Date.now() + ms;
  for (;;) {
    const v = await health(port);
    if (v || Date.now() > end) return v;
    await new Promise((r) => setTimeout(r, 400));
  }
}

/** The token the server writes for this app (see packages/cloudcc/src/server/desktop.ts). */
function desktopToken(): string | undefined {
  try {
    return fs.readFileSync(path.join(DATA_DIR, 'desktop-token'), 'utf8').trim() || undefined;
  } catch {
    return undefined;
  }
}

/** Chats, approvals and the setup link. `unsupported` when the server is older than this channel. */
export async function desktopStatus(): Promise<DesktopStatus | 'down' | 'unsupported'> {
  const token = desktopToken();
  try {
    const r = await fetch(`http://127.0.0.1:${enginePort()}/api/desktop/status`, {
      headers: token ? { 'x-cloudcc-desktop-token': token } : {},
      signal: AbortSignal.timeout(2000),
    });
    if (r.status === 404 || r.status === 401 || r.status === 403) return 'unsupported';
    if (!r.ok) return 'down';
    return (await r.json()) as DesktopStatus;
  } catch {
    return 'down';
  }
}

/** The setup link of a fresh install, read from config.json when the status channel is not there. */
export function setupPathFromConfig(): string | undefined {
  try {
    const c = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')) as { setupComplete?: boolean; setupToken?: string };
    return !c.setupComplete && c.setupToken ? `/setup?token=${encodeURIComponent(c.setupToken)}` : undefined;
  } catch {
    return undefined;
  }
}

// ---------------- environment ----------------

let shellPath: string | undefined;

/**
 * Apps opened from the Dock or Finder get a bare PATH (/usr/bin:/bin:…). The service keeps the PATH it was installed
 * with, and Claude, git, gh and the shell need the user's real one, so ask the login shell once.
 */
async function loginShellPath(): Promise<string | undefined> {
  if (process.platform === 'win32') return process.env.PATH;
  if (shellPath) return shellPath;
  const shell = process.env.SHELL || (process.platform === 'darwin' ? '/bin/zsh' : '/bin/sh');
  shellPath = await new Promise<string | undefined>((resolve) => {
    const p = spawn(shell, ['-ilc', 'printf "__CLOUDCC_PATH__%s__CLOUDCC_PATH__" "$PATH"'], { stdio: ['ignore', 'pipe', 'ignore'] });
    let out = '';
    const timer = setTimeout(() => {
      p.kill();
      resolve(undefined);
    }, 5000);
    p.stdout.on('data', (b: Buffer) => (out += b.toString()));
    p.on('error', () => resolve(undefined));
    p.on('close', () => {
      clearTimeout(timer);
      resolve(/__CLOUDCC_PATH__(.*?)__CLOUDCC_PATH__/s.exec(out)?.[1] || undefined);
    });
  });
  return shellPath;
}

async function engineEnv(extra: Record<string, string> = {}): Promise<NodeJS.ProcessEnv> {
  const env: NodeJS.ProcessEnv = { ...process.env, ELECTRON_RUN_AS_NODE: '1', ...extra };
  const p = await loginShellPath();
  if (p) env.PATH = p;
  if (HOME_OVERRIDE) env.CLOUDCC_HOME = HOME_OVERRIDE;
  else delete env.CLOUDCC_HOME;
  delete env.CLOUDCC_DESKTOP_ENGINE;
  return env;
}

/** Runs the bundled CLI with the app's runtime. */
export async function runCli(args: string[], extra: Record<string, string> = {}): Promise<{ code: number; stdout: string; stderr: string }> {
  const env = await engineEnv(extra);
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [engineCli(), ...args], { env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let stdout = '';
    let stderr = '';
    p.stdout.on('data', (b: Buffer) => (stdout += b.toString()));
    p.stderr.on('data', (b: Buffer) => (stderr += b.toString()));
    p.on('error', (e) => resolve({ code: -1, stdout, stderr: stderr + e.message }));
    p.on('close', (code) => resolve({ code: code ?? -1, stdout, stderr }));
  });
}

// ---------------- the background service ----------------

function assertServiceMode() {
  // Development and test runs must never install, start or stop the real service.
  if (ENGINE_MODE !== 'service') throw new Error('The background service is not used in this run (CLOUDCC_DESKTOP_ENGINE=child).');
}

export async function serviceInfo(): Promise<ServiceInfo | undefined> {
  assertServiceMode();
  const r = await runCli(['service', 'status', '--json']);
  try {
    return JSON.parse(r.stdout.trim().split('\n').pop() ?? '') as ServiceInfo;
  } catch {
    return undefined;
  }
}

/**
 * The executable the service runs. It must stay valid across app updates: the app bundle on macOS (keep it in
 * /Applications), the installed exe on Windows, the AppImage file itself on Linux (its mount point changes on
 * every run), or the deb's binary.
 */
function stableExecutable(): string {
  if (process.platform === 'linux' && process.env.APPIMAGE) return process.env.APPIMAGE;
  return process.execPath;
}

/**
 * The service runs this small launcher instead of the engine's own path. It finds the engine next to whatever runs
 * it (process.execPath), so it keeps working after the app updates itself and with an AppImage, whose files live in
 * a different temporary mount on every run.
 */
const LAUNCHER_SOURCE = `// Written by the CloudCC desktop app. The CloudCC background service runs this file with the app's own runtime
// (ELECTRON_RUN_AS_NODE=1). It starts the copy of CloudCC bundled inside the app, wherever the app is now.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = path.dirname(process.execPath);
const candidates = [
  path.join(dir, '..', 'Resources', 'engine', 'dist', 'cli.js'), // macOS: CloudCC.app/Contents/MacOS/CloudCC
  path.join(dir, 'resources', 'engine', 'dist', 'cli.js'), // Windows and Linux
];
const cli = candidates.find((p) => fs.existsSync(p));
if (!cli) {
  console.error('CloudCC: the app that runs this service was not found next to ' + process.execPath + '. Reinstall the CloudCC app, or run: npx cloudcc service install');
  process.exit(78);
}
await import(pathToFileURL(cli).href);
`;

function writeLauncher() {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  fs.writeFileSync(LAUNCHER, LAUNCHER_SOURCE, { mode: 0o644 });
}

function cliError(r: { stdout: string; stderr: string }) {
  return new Error((r.stderr || r.stdout).trim().split('\n').slice(-3).join('\n') || 'Unknown error');
}

/** Installs (or reinstalls) the service so it runs the engine bundled in this app, then waits until it answers. */
export async function installService(): Promise<void> {
  assertServiceMode();
  writeLauncher();
  const r = await runCli(['service', 'install'], { CLOUDCC_SERVICE_EXEC: stableExecutable(), CLOUDCC_SERVICE_ENTRY: LAUNCHER });
  if (r.code !== 0) throw cliError(r);
  if (!(await waitForHealth(30_000))) throw new Error(`The service did not answer. See ${LOG_FILE}`);
}

export async function startService(): Promise<void> {
  assertServiceMode();
  const r = await runCli(['service', 'start']);
  if (r.code !== 0) throw cliError(r);
}

export async function stopService(): Promise<void> {
  assertServiceMode();
  const r = await runCli(['service', 'stop']);
  if (r.code !== 0) throw cliError(r);
}

// ---------------- development: the engine as a child process ----------------

let child: ChildProcess | undefined;

export async function startChild(): Promise<void> {
  if (child) return;
  const env = await engineEnv({ CLOUDCC_NO_SERVICE: '1' });
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
  const log = fs.openSync(LOG_FILE, 'a');
  const p = spawn(process.execPath, [engineCli(), 'start', '--no-open', '--port', String(enginePort())], { env, stdio: ['ignore', log, log], windowsHide: true });
  child = p;
  p.on('exit', () => {
    if (child === p) child = undefined;
    fs.closeSync(log);
  });
}

export async function stopChild(): Promise<void> {
  const p = child;
  if (!p) return;
  child = undefined;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      p.kill('SIGKILL');
      resolve();
    }, 5000);
    p.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
    p.kill('SIGTERM');
  });
}

export const childRunning = () => !!child;

// The development engine lives and dies with the app.
app.on('will-quit', () => child?.kill('SIGTERM'));
process.on('exit', () => child?.kill('SIGTERM'));
