import { privateIPv4 } from './listeners.js';
import { spawn, execFile, type ChildProcess } from 'node:child_process';
import dns from 'node:dns';
import fs from 'node:fs';
import https from 'node:https';
import { randomBytes } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import type { OsKind, SystemResponse } from '../shared/api.js';
import { DATA_DIR, getConfig, updateConfig } from './store.js';
import { VERSION } from './version.js';
import { HttpError } from './files.js';

const run = promisify(execFile);
const started = Date.now();

// ---------------- OS ----------------

export function osInfo(): { kind: OsKind; name: string; release: string } {
  const p = process.platform;
  const kind: OsKind = p === 'darwin' ? 'mac' : p === 'win32' ? 'win' : 'linux';
  let name = kind === 'mac' ? 'macOS' : kind === 'win' ? 'Windows' : 'Linux';
  const release = os.release();
  if (kind === 'linux') {
    try {
      const m = /^PRETTY_NAME="?([^"\n]+)"?/m.exec(fs.readFileSync('/etc/os-release', 'utf8'));
      if (m) name = `${m[1]} (Linux)`;
    } catch {
      /* not available */
    }
  } else if (kind === 'mac') {
    const major = Number(release.split('.')[0]);
    if (major >= 25) name = `macOS ${major + 1}`; // Darwin 25 -> macOS 26 (year-based numbering)
    else if (major >= 20) name = `macOS ${major - 9}`; // Darwin 24 -> macOS 15
  } else if (kind === 'win') {
    const build = Number(release.split('.')[2] ?? 0);
    name = build >= 22000 ? 'Windows 11' : 'Windows 10';
  }
  return { kind, name, release };
}

async function has(cmd: string) {
  try {
    await run(process.platform === 'win32' ? 'where' : 'which', [cmd]);
    return true;
  } catch {
    return false;
  }
}

// ---------------- keep awake ----------------

let awakeCount = 0;
let awakeProc: ChildProcess | undefined;

export function awakeHold() {
  awakeCount++;
  if (awakeCount === 1 && getConfig().keepAwake) startAwake();
}
export function awakeRelease() {
  awakeCount = Math.max(0, awakeCount - 1);
  if (awakeCount === 0) stopAwake();
}
function startAwake() {
  if (awakeProc) return;
  try {
    if (process.platform === 'darwin') awakeProc = spawn('caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore' });
    else if (process.platform === 'linux') awakeProc = spawn('systemd-inhibit', ['--what=idle:sleep', '--who=CloudCC', '--why=Claude is working', 'sleep', 'infinity'], { stdio: 'ignore' });
    else if (process.platform === 'win32') {
      const ps = `Add-Type -Name P -Namespace W -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'; [W.P]::SetThreadExecutionState(0x80000001) | Out-Null; while ($true) { Start-Sleep 60 }`;
      awakeProc = spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', ps], { stdio: 'ignore', windowsHide: true });
    }
    awakeProc?.on('error', () => (awakeProc = undefined));
    awakeProc?.on('exit', () => (awakeProc = undefined));
  } catch {
    awakeProc = undefined;
  }
}
function stopAwake() {
  awakeProc?.kill();
  awakeProc = undefined;
}

// ---------------- background service ----------------

const LABEL = 'dev.cloudcc';
const home = os.homedir();
const plistPath = path.join(home, 'Library', 'LaunchAgents', `${LABEL}.plist`);
const unitPath = path.join(home, '.config', 'systemd', 'user', 'cloudcc.service');
const vbsPath = path.join(DATA_DIR, 'start-hidden.vbs');
const logDir = path.join(DATA_DIR, 'logs');

function serviceManager(): SystemResponse['service']['manager'] {
  return process.platform === 'darwin' ? 'launchd' : process.platform === 'win32' ? 'schtasks' : 'systemd';
}

function serviceLocation() {
  const m = serviceManager();
  return m === 'launchd' ? plistPath : m === 'systemd' ? unitPath : 'Task Scheduler › CloudCC (at log on)';
}

async function serviceInstalled(): Promise<boolean> {
  const m = serviceManager();
  if (m === 'launchd') return fs.existsSync(plistPath);
  if (m === 'systemd') return fs.existsSync(unitPath);
  try {
    await run('schtasks', ['/Query', '/TN', 'CloudCC']);
    return true;
  } catch {
    return false;
  }
}

/** Path of the cli.js the service should run. An npx run lives in a temporary cache, so install globally first. */
async function stableCliPath(): Promise<string> {
  const current = fileURLToPath(new URL(import.meta.url));
  const cli = current.endsWith('cli.js') ? current : path.join(path.dirname(current), 'cli.js');
  if (!/[\\/]_npx[\\/]/.test(cli)) return cli;
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  await run(npm, ['install', '-g', `cloudcc@${VERSION}`], { shell: process.platform === 'win32' });
  const { stdout } = await run(npm, ['root', '-g'], { shell: process.platform === 'win32' });
  return path.join(stdout.trim(), 'cloudcc', 'dist', 'cli.js');
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Extra environment the service keeps. The CloudCC desktop app runs the engine with its own runtime
 * (Electron's Node, ELECTRON_RUN_AS_NODE=1) through a small launcher, and says so with CLOUDCC_SERVICE_EXEC and
 * CLOUDCC_SERVICE_ENTRY. They stay in the service definition so a reinstall from inside the service (Settings)
 * writes the same thing again.
 */
function serviceEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  if (process.versions.electron) env.ELECTRON_RUN_AS_NODE = '1';
  for (const k of ['CLOUDCC_HOME', 'CLOUDCC_SERVICE_EXEC', 'CLOUDCC_SERVICE_ENTRY']) {
    const v = process.env[k];
    if (v) env[k] = v;
  }
  return env;
}

/** Marker of a service installed by the desktop app: its launcher file name. */
export const DESKTOP_LAUNCHER = 'desktop-engine.mjs';

/** The service log can hold paths and error text: keep its folder to this user only (also fixes older installs). */
export function secureLogDir() {
  fs.mkdirSync(logDir, { recursive: true, mode: 0o700 });
  if (process.platform === 'win32') return;
  try { if (fs.statSync(logDir).uid === process.getuid?.()) fs.chmodSync(logDir, 0o700); } catch { /* not ours */ }
}

export async function installService() {
  if (process.env.CLOUDCC_NO_SERVICE) throw new Error('The background service is turned off for this run (CLOUDCC_NO_SERVICE).');
  const cli = process.env.CLOUDCC_SERVICE_ENTRY || (await stableCliPath());
  const node = process.env.CLOUDCC_SERVICE_EXEC || process.execPath;
  const extra = serviceEnv();
  secureLogDir();
  const m = serviceManager();
  if (m === 'launchd') {
    fs.mkdirSync(path.dirname(plistPath), { recursive: true });
    const envPath = process.env.PATH ?? '/usr/bin:/bin';
    const extraXml = Object.entries(extra)
      .map(([k, v]) => `<key>${xml(k)}</key><string>${xml(v)}</string>`)
      .join('');
    fs.writeFileSync(
      plistPath,
      `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array><string>${xml(node)}</string><string>${xml(cli)}</string><string>start</string><string>--no-open</string></array>
  <key>EnvironmentVariables</key>
  <dict><key>CLOUDCC_SERVICE</key><string>1</string><key>PATH</key><string>${xml(envPath)}</string>${extraXml}</dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>${xml(path.join(logDir, 'cloudcc.log'))}</string>
  <key>StandardErrorPath</key><string>${xml(path.join(logDir, 'cloudcc.log'))}</string>
</dict>
</plist>
`,
    );
    const uid = process.getuid?.() ?? 501;
    await run('launchctl', ['bootout', `gui/${uid}`, plistPath]).catch(() => {});
    await run('launchctl', ['bootstrap', `gui/${uid}`, plistPath]);
  } else if (m === 'systemd') {
    fs.mkdirSync(path.dirname(unitPath), { recursive: true });
    const extraLines = Object.entries(extra)
      .map(([k, v]) => `Environment="${k}=${v}"\n`)
      .join('');
    fs.writeFileSync(
      unitPath,
      `[Unit]
Description=CloudCC - your own cloud for Claude Code
After=network-online.target

[Service]
ExecStart="${node}" "${cli}" start --no-open
Environment=CLOUDCC_SERVICE=1
Environment=PATH=${process.env.PATH ?? '/usr/bin:/bin'}
${extraLines}Restart=always
RestartSec=5

[Install]
WantedBy=default.target
`,
    );
    await run('systemctl', ['--user', 'daemon-reload']);
    await run('systemctl', ['--user', 'enable', '--now', 'cloudcc.service']);
    // A reinstall over a running unit (not from inside it) must pick up the new definition.
    if (!process.env.CLOUDCC_SERVICE) await run('systemctl', ['--user', 'restart', 'cloudcc.service']).catch(() => {});
    await run('loginctl', ['enable-linger', os.userInfo().username]).catch(() => {});
  } else {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const vbsEnv = Object.entries({ CLOUDCC_SERVICE: '1', ...extra })
      .map(([k, v]) => `sh.Environment("PROCESS")("${k}") = "${v.replace(/"/g, '""')}"\r\n`)
      .join('');
    fs.writeFileSync(vbsPath, `Set sh = CreateObject("WScript.Shell")\r\n${vbsEnv}sh.Run """${node}"" ""${cli}"" start --no-open", 0, False\r\n`);
    await run('schtasks', ['/Create', '/TN', 'CloudCC', '/TR', `wscript.exe "${vbsPath}"`, '/SC', 'ONLOGON', '/RL', 'LIMITED', '/F']);
  }
  updateConfig({ autostart: true });
}

/** Text of the service definition (plist, unit or launcher script), to tell who installed it. */
function serviceDefinition(): string {
  const file = { launchd: plistPath, systemd: unitPath, schtasks: vbsPath }[serviceManager()];
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

/** 'desktop' when the CloudCC app installed the service, 'cli' when `cloudcc service install` (npm) did. */
export async function serviceOwner(): Promise<'desktop' | 'cli' | undefined> {
  if (!(await serviceInstalled())) return undefined;
  return serviceDefinition().includes(DESKTOP_LAUNCHER) ? 'desktop' : 'cli';
}

async function waitUntil(check: () => Promise<boolean>, ms: number) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

async function portAnswers(port: number) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/status`, { signal: AbortSignal.timeout(1000) });
    return r.ok;
  } catch {
    return false;
  }
}

/** Starts the installed service. It keeps its definition, so it also starts at the next login. */
export async function startService() {
  if (process.env.CLOUDCC_NO_SERVICE) throw new Error('The background service is turned off for this run (CLOUDCC_NO_SERVICE).');
  const m = serviceManager();
  if (m === 'launchd') {
    const uid = process.getuid?.() ?? 501;
    // bootstrap fails when the job is already loaded; kickstart then makes sure it runs.
    await run('launchctl', ['bootstrap', `gui/${uid}`, plistPath]).catch(() => {});
    await run('launchctl', ['kickstart', `gui/${uid}/${LABEL}`]).catch(() => {});
  } else if (m === 'systemd') {
    await run('systemctl', ['--user', 'start', 'cloudcc.service']);
  } else {
    await run('schtasks', ['/Run', '/TN', 'CloudCC']);
  }
  await waitUntil(() => portAnswers(getConfig().port), 15_000);
}

/**
 * Stops the service until it is started again or the user logs in again. Chats and terminals running inside
 * CloudCC stop with it. On Windows the scheduled task only launches the server, so the server is asked to quit.
 */
export async function stopService(shutdownRequest?: () => Promise<void>) {
  if (process.env.CLOUDCC_NO_SERVICE) throw new Error('The background service is turned off for this run (CLOUDCC_NO_SERVICE).');
  const m = serviceManager();
  if (m === 'launchd') {
    const uid = process.getuid?.() ?? 501;
    await run('launchctl', ['bootout', `gui/${uid}/${LABEL}`]).catch(() => {});
  } else if (m === 'systemd') {
    await run('systemctl', ['--user', 'stop', 'cloudcc.service']);
  } else {
    await shutdownRequest?.().catch(() => {});
    // Older servers have no shutdown request: end whatever listens on the port.
    if (!(await waitUntil(async () => !(await portAnswers(getConfig().port)), 5_000))) await killPortOwnerWindows(getConfig().port);
  }
  await waitUntil(async () => !(await portAnswers(getConfig().port)), 10_000);
}

async function killPortOwnerWindows(port: number) {
  try {
    const { stdout } = await run('netstat', ['-ano', '-p', 'TCP']);
    const pids = new Set<string>();
    for (const line of stdout.split(/\r?\n/)) {
      const cols = line.trim().split(/\s+/);
      if (cols[3] === 'LISTENING' && /[:.]\d+$/.test(cols[1]) && cols[1].endsWith(`:${port}`)) pids.add(cols[4]);
    }
    for (const pid of pids) if (pid !== String(process.pid)) await run('taskkill', ['/PID', pid, '/T', '/F']).catch(() => {});
  } catch {
    /* netstat not available */
  }
}

export async function uninstallService() {
  if (process.env.CLOUDCC_NO_SERVICE) throw new Error('The background service is turned off for this run (CLOUDCC_NO_SERVICE).');
  const m = serviceManager();
  if (m === 'launchd') {
    const uid = process.getuid?.() ?? 501;
    if (process.env.CLOUDCC_SERVICE) {
      // We are the service: remove the file first, then unload ourselves last.
      fs.rmSync(plistPath, { force: true });
      setTimeout(() => void run('launchctl', ['bootout', `gui/${uid}/${LABEL}`]).catch(() => {}), 500);
    } else {
      await run('launchctl', ['bootout', `gui/${uid}`, plistPath]).catch(() => {});
      fs.rmSync(plistPath, { force: true });
    }
  } else if (m === 'systemd') {
    await run('systemctl', ['--user', 'disable', 'cloudcc.service']).catch(() => {});
    fs.rmSync(unitPath, { force: true });
    await run('systemctl', ['--user', 'daemon-reload']).catch(() => {});
    if (process.env.CLOUDCC_SERVICE) setTimeout(() => void run('systemctl', ['--user', 'stop', 'cloudcc.service']).catch(() => {}), 500);
  } else {
    await run('schtasks', ['/Delete', '/TN', 'CloudCC', '/F']).catch(() => {});
    fs.rmSync(vbsPath, { force: true });
  }
  updateConfig({ autostart: false });
}

export async function serviceStatus() {
  return { installed: await serviceInstalled(), manager: serviceManager(), location: serviceLocation() };
}

// ---------------- LAN ----------------

export function lanUrls(port: number): string[] {
  const out: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list ?? []) {
      if (i.family === 'IPv4' && !i.internal && privateIPv4(i.address)) out.push(`http://${i.address}:${port}`);
    }
  }
  return out;
}

export async function qrDataUrl(text: string) {
  return QRCode.toDataURL(text, { margin: 1, width: 240 });
}

// ---------------- remote access ----------------

let remoteStatus: SystemResponse['remote']['status'] = 'off';
let remoteMessage: string | undefined;
let verifyingSince: number | undefined;
let verifyTimer: NodeJS.Timeout | undefined;
let verifyRun = 0;
const PROBE = randomBytes(12).toString('hex');

export function probeToken() {
  return PROBE;
}

const publicResolver = new dns.promises.Resolver({ timeout: 4000, tries: 1 });
publicResolver.setServers(['1.1.1.1', '8.8.8.8']);

/** Looks a name up on public DNS first, so a stale cache on this computer does not hide an address that already works. */
async function lookupHost(host: string): Promise<{ address: string; family: 4 | 6 } | undefined> {
  try {
    const [a] = await publicResolver.resolve4(host);
    if (a) return { address: a, family: 4 };
  } catch { /* try the system resolver */ }
  try {
    const r = await dns.promises.lookup(host);
    return { address: r.address, family: r.family === 6 ? 6 : 4 };
  } catch {
    return undefined;
  }
}

/** True when the public URL reaches this very server (it answers with this process's probe token). */
async function publicUrlAnswers(publicUrl: string): Promise<boolean> {
  let u: URL;
  try { u = new URL('/api/remote/probe', publicUrl); } catch { return false; }
  const ip = await lookupHost(u.hostname);
  if (!ip) return false;
  const mod = u.protocol === 'http:' ? await import('node:http') : https;
  return new Promise((resolve) => {
    const req = mod.get(u, {
      timeout: 8000,
      lookup: (_h: string, opts: { all?: boolean }, cb: (...a: unknown[]) => void) =>
        opts?.all ? cb(null, [ip]) : cb(null, ip.address, ip.family),
    } as https.RequestOptions, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (d: string) => { if (body.length < 2000) body += d; });
      res.on('end', () => resolve(res.statusCode === 200 && body.includes(PROBE)));
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}

/** Moves the remote status to connected only once the public address answers; until then it stays "verifying". */
function verifyPublic() {
  const run = ++verifyRun;
  clearTimeout(verifyTimer);
  const url = getConfig().remote.publicUrl;
  if (!url) { remoteStatus = 'connected'; return; }
  remoteStatus = 'verifying';
  verifyingSince = Date.now();
  const attempt = async () => {
    if (run !== verifyRun) return;
    const ok = await publicUrlAnswers(url);
    if (run !== verifyRun) return;
    if (ok) { remoteStatus = 'connected'; verifyingSince = undefined; remoteMessage = undefined; return; }
    // Every 4 s for the first two minutes, then every 15 s.
    verifyTimer = setTimeout(() => void attempt(), Date.now() - (verifyingSince ?? 0) < 120_000 ? 4000 : 15_000);
  };
  void attempt();
}

function stopVerify() {
  verifyRun++;
  clearTimeout(verifyTimer);
  verifyingSince = undefined;
}
let tunnelProc: ChildProcess | undefined;
let loginProc: ChildProcess | undefined;
const cloudflaredDir = path.join(home, '.cloudflared');

export async function cloudflareLogin(): Promise<string> {
  if (!(await has('cloudflared'))) throw new Error('cloudflared is not installed.');
  loginProc?.kill();
  return new Promise((resolve, reject) => {
    const p = spawn('cloudflared', ['tunnel', 'login'], { stdio: ['ignore', 'pipe', 'pipe'] });
    loginProc = p;
    let found = false;
    const onData = (b: Buffer) => {
      const m = /(https:\/\/dash\.cloudflare\.com\/\S+)/.exec(b.toString());
      if (m && !found) {
        found = true;
        resolve(m[1]);
      }
    };
    p.stdout?.on('data', onData);
    p.stderr?.on('data', onData);
    p.on('exit', (code) => {
      if (!found) {
        if (fs.existsSync(path.join(cloudflaredDir, 'cert.pem'))) resolve('');
        else reject(new Error(`cloudflared tunnel login exited with code ${code}`));
      }
    });
    setTimeout(() => !found && reject(new Error('Timed out waiting for the Cloudflare login link.')), 20_000);
  });
}

export function cloudflareLoggedIn() {
  return fs.existsSync(path.join(cloudflaredDir, 'cert.pem'));
}

async function ensureTunnel(): Promise<string> {
  const { stdout } = await run('cloudflared', ['tunnel', 'list', '--output', 'json']);
  const list = (JSON.parse(stdout.trim() || 'null') ?? []) as { id: string; name: string }[];
  const found = list.find((t) => t.name === 'cloudcc');
  if (found) return found.id;
  const created = await run('cloudflared', ['tunnel', 'create', '--output', 'json', 'cloudcc']);
  return (JSON.parse(created.stdout) as { id: string }).id;
}

export async function cloudflareSetup(hostname: string) {
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(hostname)) throw new Error('Enter a hostname like claude.example.com');
  if (!cloudflareLoggedIn()) throw new Error('Sign in to Cloudflare first.');
  const tunnelId = await ensureTunnel();
  await run('cloudflared', ['tunnel', 'route', 'dns', '--overwrite-dns', 'cloudcc', hostname]);
  updateConfig((c) => {
    c.remote = { mode: 'cloudflare', hostname, tunnelId, publicUrl: `https://${hostname}` };
  });
  startTunnel();
}

/** On start: bring the tunnel up, or check that a Tailscale or own-setup address answers. */
export function startRemote() {
  const mode = getConfig().remote.mode;
  if (mode === 'cloudflare') startTunnel();
  else if (mode === 'tailscale' || mode === 'manual') verifyPublic();
}

export function startTunnel() {
  const c = getConfig();
  if (c.remote.mode !== 'cloudflare') return;
  tunnelProc?.kill();
  stopVerify();
  remoteStatus = 'starting';
  remoteMessage = undefined;
  const p = spawn('cloudflared', ['tunnel', '--no-autoupdate', 'run', '--url', `http://127.0.0.1:${c.port}`, 'cloudcc'], { stdio: ['ignore', 'pipe', 'pipe'] });
  tunnelProc = p;
  const onData = (b: Buffer) => {
    const s = b.toString();
    if (/Registered tunnel connection|Connection [a-f0-9-]+ registered/i.test(s) && remoteStatus === 'starting') verifyPublic();
    if (/ERR/i.test(s) && remoteStatus === 'starting') remoteMessage = s.trim().split('\n').pop();
  };
  p.stdout?.on('data', onData);
  p.stderr?.on('data', onData);
  p.on('error', (e) => {
    remoteStatus = 'error';
    remoteMessage = e.message;
  });
  p.on('exit', () => {
    if (tunnelProc !== p) return;
    tunnelProc = undefined;
    if (getConfig().remote.mode === 'cloudflare') {
      stopVerify();
      remoteStatus = 'error';
      setTimeout(startTunnel, 10_000);
    }
  });
}

export async function tailscaleEnable() {
  if (!(await has('tailscale'))) throw new Error('Tailscale is not installed.');
  const port = getConfig().port;
  await run('tailscale', ['serve', '--bg', String(port)]);
  let publicUrl: string | undefined;
  try {
    const { stdout } = await run('tailscale', ['status', '--json']);
    const dns = (JSON.parse(stdout).Self?.DNSName as string | undefined)?.replace(/\.$/, '');
    if (dns) publicUrl = `https://${dns}`;
  } catch {
    /* status unavailable */
  }
  updateConfig((c) => {
    c.remote = { mode: 'tailscale', publicUrl };
  });
  verifyPublic();
}

/** Host names and addresses that only a private network reaches (LAN, Tailscale, this computer). */
function privateHost(host: string) {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.ts.net')) return true;
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    return a === 10 || a === 127 || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254);
  }
  return h === '::1' || /^f[cd][0-9a-f]{2}:/.test(h) || /^fe[89ab][0-9a-f]:/.test(h);
}

export function setManual(publicUrl: string) {
  let u: URL;
  try {
    u = new URL(publicUrl);
  } catch {
    throw new Error('Enter a full URL, like https://claude.example.com');
  }
  // Plain http sends the password and session cookie in clear text: only over a private network.
  if (u.protocol === 'http:' && !privateHost(u.hostname)) throw new HttpError(400, 'Use an https address. Plain http is only allowed on a private network', 'publicUrlNeedsHttps');
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('Enter a full URL, like https://claude.example.com');
  updateConfig((c) => {
    c.remote = { mode: 'manual', publicUrl: u.origin };
  });
  verifyPublic();
}

export async function disableRemote() {
  const mode = getConfig().remote.mode;
  if (mode === 'cloudflare') {
    const p = tunnelProc;
    tunnelProc = undefined;
    p?.kill();
  }
  // Only CloudCC's own mapping (what `tailscale serve --bg <port>` added: https on 443). `serve reset` would also
  // wipe anything else the person serves with Tailscale.
  if (mode === 'tailscale') await run('tailscale', ['serve', '--https=443', 'off']).catch(() => {});
  updateConfig((c) => {
    c.remote = { mode: 'none' };
  });
  stopVerify();
  remoteStatus = 'off';
  remoteMessage = undefined;
}

export function stopRemoteProcesses() {
  const p = tunnelProc;
  tunnelProc = undefined;
  p?.kill();
  loginProc?.kill();
  stopAwake();
}

export async function systemInfo(): Promise<SystemResponse> {
  const c = getConfig();
  const mode = c.remote.mode;
  return {
    version: VERSION,
    os: osInfo(),
    port: c.port,
    uptimeSec: Math.round((Date.now() - started) / 1000),
    service: await serviceStatus(),
    keepAwake: c.keepAwake,
    lan: { enabled: c.lan, urls: c.lan ? lanUrls(c.port) : [] },
    remote: { mode, publicUrl: c.remote.publicUrl, status: mode === 'none' ? 'off' : remoteStatus, message: remoteMessage, verifyingSince: remoteStatus === 'verifying' ? verifyingSince : undefined },
    tools: { cloudflared: await has('cloudflared'), tailscale: await has('tailscale'), gh: await has('gh') },
  };
}

export { has as commandExists };
