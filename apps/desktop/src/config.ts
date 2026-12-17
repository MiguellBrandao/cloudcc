// Where the app finds the CloudCC engine and its data, with the overrides used for development and tests.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app } from 'electron';

/**
 * `service` (the installed app): the engine is the CloudCC background service (launchd, Task Scheduler, systemd).
 * The app installs it when it is missing and never stops it on quit.
 * `child` (development and tests, the default when not packaged): the app connects to whatever already answers on the
 * port, or else runs the engine as its own child process. It never installs, starts or stops the service.
 * CLOUDCC_DESKTOP_ENGINE=service|child overrides it.
 */
const modeEnv = process.env.CLOUDCC_DESKTOP_ENGINE;
export const ENGINE_MODE: 'service' | 'child' = modeEnv === 'child' || modeEnv === 'service' ? modeEnv : app.isPackaged ? 'service' : 'child';

/** Set only when overridden; the service then keeps the same CLOUDCC_HOME. */
export const HOME_OVERRIDE = process.env.CLOUDCC_DESKTOP_HOME || process.env.CLOUDCC_HOME || undefined;

/**
 * The installed app in normal use. Login items and self-updates are left alone in every other run (development,
 * the child engine, or a data folder moved for tests), so a test run never changes the user's system.
 */
export const REAL_INSTALL = app.isPackaged && ENGINE_MODE === 'service' && !process.env.CLOUDCC_DESKTOP_HOME;
export const DATA_DIR = HOME_OVERRIDE || path.join(os.homedir(), '.cloudcc');
const PORT_OVERRIDE = Number(process.env.CLOUDCC_DESKTOP_PORT || process.env.CLOUDCC_PORT) || undefined;

/** The launcher the service runs (see engine.ts); its file name marks a service installed by this app. */
export const LAUNCHER = path.join(DATA_DIR, 'desktop-engine.mjs');
export const LOG_FILE = path.join(DATA_DIR, 'logs', 'cloudcc.log');

export function enginePort(): number {
  if (PORT_OVERRIDE) return PORT_OVERRIDE;
  try {
    const port = (JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')) as { port?: number }).port;
    if (port) return port;
  } catch {
    /* no config yet */
  }
  return 4317;
}

export const engineOrigin = () => `http://localhost:${enginePort()}`;

/** The CloudCC package the app ships: resources/engine when packaged, the workspace package in development. */
export function engineDir(): string {
  return app.isPackaged ? path.join(process.resourcesPath, 'engine') : path.resolve(__dirname, '..', '..', '..', 'packages', 'cloudcc');
}

export const engineCli = () => path.join(engineDir(), 'dist', 'cli.js');

export function bundledVersion(): string {
  try {
    return (JSON.parse(fs.readFileSync(path.join(engineDir(), 'package.json'), 'utf8')) as { version: string }).version;
  } catch {
    return '0.0.0';
  }
}

/** Keeps dev and test runs (with an overridden home) away from the real app's settings. Call before `ready`. */
export function isolateUserData() {
  if (HOME_OVERRIDE) app.setPath('userData', path.join(DATA_DIR, 'desktop-app'));
}

/** True when a < b for plain x.y.z versions (a pre-release suffix counts as older). */
export function versionLess(a: string, b: string): boolean {
  const parse = (v: string) => {
    const [core, pre] = v.replace(/^v/, '').split('-', 2);
    return { nums: core.split('.').map((n) => Number(n) || 0), pre: pre ?? '' };
  };
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i++) {
    if ((x.nums[i] ?? 0) !== (y.nums[i] ?? 0)) return (x.nums[i] ?? 0) < (y.nums[i] ?? 0);
  }
  if (x.pre && !y.pre) return true;
  if (!x.pre && y.pre) return false;
  return x.pre < y.pre;
}
