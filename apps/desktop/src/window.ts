// The app window: the CloudCC web app (from the local engine, or from a CloudCC on another computer), the start
// screen that chooses between the two, and a small status screen while the engine starts.
import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, ipcMain, screen, session, shell, type Rectangle } from 'electron';
import { enginePort } from './config';
import { currentLang } from './i18n';

let win: BrowserWindow | undefined;
let quitting = false;
let onAction: (name: SplashAction) => void = () => {};
let onCreated: () => void = () => {};
/** The origin of a CloudCC on another computer, when the app is connected to one. Unset: the local engine. */
let remote: string | undefined;

export function setRemoteOrigin(origin: string | undefined) {
  remote = origin;
}
export const remoteOrigin = () => remote;
/** Where the web app comes from right now. */
export const currentOrigin = () => remote ?? `http://localhost:${enginePort()}`;

export const setQuitting = () => (quitting = true);
export const isQuitting = () => quitting;
export const mainWindow = () => win;
export function onSplashAction(fn: (name: SplashAction) => void) {
  onAction = fn;
}
/** Called when the window had to be created again (it was destroyed), so it can load the right page. */
export function onWindowRecreated(fn: () => void) {
  onCreated = fn;
}

const assets = () => path.join(__dirname, '..', 'assets');
const splashFile = () => path.join(assets(), 'splash.html');
const startFile = () => path.join(assets(), 'start.html');

/**
 * Only the CloudCC the app is connected to loads inside the window: the remote origin exactly, or the local engine
 * (both spellings of loopback). Only http and https documents: `blob:https://host/…` has the origin of the host it
 * was made on, and a blob or data document (an image a transcript turned into a blob, say an SVG or HTML one) must
 * never run as the engine, with its permissions and the preload bridge.
 */
export function isEngineUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    if (remote) return u.origin === remote;
    return u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1') && Number(u.port) === enginePort();
  } catch {
    return false;
  }
}

function isFile(raw: string, file: string) {
  try {
    const u = new URL(raw);
    return u.protocol === 'file:' && path.resolve(decodeURIComponent(u.pathname)) === path.resolve(file);
  } catch {
    return false;
  }
}
const isSplashUrl = (raw: string) => isFile(raw, splashFile());
export const isStartUrl = (raw: string) => isFile(raw, startFile());

/** Only web and mail links leave the app, never file:, smb:, custom schemes and the like. */
function openExternal(raw: string) {
  try {
    const u = new URL(raw);
    if (u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'mailto:') void shell.openExternal(u.toString());
  } catch {
    /* not a URL */
  }
}

// ---------------- size and position ----------------

interface WindowState extends Partial<Rectangle> {
  maximized?: boolean;
}
const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');

function loadState(): WindowState {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8')) as WindowState;
    if (s.x !== undefined && s.y !== undefined && s.width && s.height) {
      // Forget a position on a display that is gone.
      const area = screen.getDisplayMatching(s as Rectangle).workArea;
      const visible = s.x < area.x + area.width && s.x + s.width > area.x && s.y < area.y + area.height && s.y + s.height > area.y;
      if (!visible) return { width: s.width, height: s.height, maximized: s.maximized };
    }
    return s;
  } catch {
    return {};
  }
}

function saveState(w: BrowserWindow) {
  try {
    const b = w.getNormalBounds();
    fs.mkdirSync(path.dirname(stateFile()), { recursive: true });
    fs.writeFileSync(stateFile(), JSON.stringify({ ...b, maximized: w.isMaximized() }));
  } catch {
    /* not important */
  }
}

// ---------------- the window ----------------

export function createWindow(show: boolean): BrowserWindow {
  const s = loadState();
  const w = new BrowserWindow({
    x: s.x,
    y: s.y,
    width: s.width ?? 1280,
    height: s.height ?? 820,
    minWidth: 380,
    minHeight: 520,
    show: false,
    title: 'CloudCC',
    backgroundColor: '#0C0D0F',
    icon: process.platform === 'linux' ? path.join(assets(), 'icon.png') : undefined,
    autoHideMenuBar: process.platform !== 'darwin',
    webPreferences: {
      ...secureWebPreferences(),
      // Keep chats, timers and notifications alive while the window is hidden in the tray.
      backgroundThrottling: false,
    },
  });
  win = w;
  if (s.maximized) w.maximize();

  w.once('ready-to-show', () => {
    if (show) w.show();
  });

  let saveTimer: NodeJS.Timeout | undefined;
  const queueSave = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveState(w), 400);
  };
  w.on('resize', queueSave);
  w.on('move', queueSave);

  // Closing the window keeps the app (and the engine) running in the tray or menu bar.
  w.on('close', (e) => {
    saveState(w);
    if (quitting) return;
    e.preventDefault();
    if (w.isFullScreen()) {
      w.once('leave-full-screen', () => w.hide());
      w.setFullScreen(false);
    } else {
      w.hide();
    }
    if (process.platform === 'darwin') app.dock?.hide();
  });
  w.on('closed', () => {
    if (win === w) win = undefined;
  });

  // Links, popups and navigation: see guardWebContents, applied to every web contents of the app.
  return w;
}

// ---------------- what may load where ----------------

/** The same locked-down settings for the main window and every popup the engine opens. */
const secureWebPreferences = (): Electron.WebPreferences => ({
  preload: path.join(__dirname, 'preload.cjs'),
  contextIsolation: true,
  nodeIntegration: false,
  nodeIntegrationInSubFrames: false,
  sandbox: true,
  webviewTag: false,
  webSecurity: true,
  allowRunningInsecureContent: false,
  spellcheck: true,
});

/** The app's own pages (start screen, status screen) load only in the main window, where their IPC is meant to be. */
function mayLoad(wc: Electron.WebContents, url: string) {
  if (isEngineUrl(url)) return true;
  return !!win && !win.isDestroyed() && wc === win.webContents && (isSplashUrl(url) || isStartUrl(url));
}

/** A subframe may show the engine or an empty document; nothing else (no iframes of other sites inside the app). */
const subframeMayLoad = (url: string) => isEngineUrl(url) || url === 'about:blank' || url === 'about:srcdoc';

/**
 * One policy for every web contents the app ever creates (the main window, popups the engine opens, anything else):
 *  - window.open / target=_blank: an engine URL opens as a child window with the same secure settings; an http(s)
 *    or mailto link opens in the default browser; everything else (blob:, data:, file:, javascript:…) is denied;
 *  - navigation and redirects: only the engine and the app's own pages load in the app; a web link goes to the
 *    default browser, anything else is blocked;
 *  - <webview> is never attached.
 */
function guardWebContents(wc: Electron.WebContents) {
  wc.setWindowOpenHandler(({ url }) => {
    if (isEngineUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: { backgroundColor: '#0C0D0F', autoHideMenuBar: true, webPreferences: secureWebPreferences() },
      };
    }
    openExternal(url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (e) => {
    if (mayLoad(wc, e.url)) return;
    e.preventDefault();
    openExternal(e.url);
  });
  wc.on('will-redirect', (e) => {
    if (e.isMainFrame ? mayLoad(wc, e.url) : subframeMayLoad(e.url)) return;
    e.preventDefault();
    if (e.isMainFrame) openExternal(e.url);
  });
  // Subframes only: the main frame is handled by will-navigate above (both events fire for it).
  wc.on('will-frame-navigate', (e) => {
    if (e.isMainFrame || subframeMayLoad(e.url)) return;
    e.preventDefault();
  });
  wc.on('will-attach-webview', (e) => e.preventDefault());
}

/** Call once, before any window exists. */
export function installNavigationGuards() {
  app.on('web-contents-created', (_e, wc) => guardWebContents(wc));
}

export function showWindow() {
  let w = win;
  if (!w) {
    w = createWindow(true);
    onCreated();
  }
  if (process.platform === 'darwin') void app.dock?.show();
  if (w.isMinimized()) w.restore();
  w.show();
  w.focus();
}

export interface SplashOptions {
  title: string;
  hint?: string;
  busy?: boolean;
  action?: { name: SplashAction; label: string };
  /** A second, quieter button. */
  action2?: { name: SplashAction; label: string };
}

export type SplashAction = 'resume' | 'retry' | 'switch';

export async function showSplash(o: SplashOptions) {
  const w = win;
  if (!w) return;
  const query: Record<string, string> = { title: o.title, lang: currentLang() };
  if (o.hint) query.hint = o.hint;
  if (o.busy) query.busy = '1';
  if (o.action) {
    query.action = o.action.name;
    query.label = o.action.label;
  }
  if (o.action2) {
    query.action2 = o.action2.name;
    query.label2 = o.action2.label;
  }
  await w.loadFile(splashFile(), { query }).catch(() => {});
}

/** The start screen: use this computer, or connect to another one. */
export async function showStart() {
  const w = win;
  if (!w) return;
  await w.loadFile(startFile(), { query: { lang: currentLang() } }).catch(() => {});
}

export async function loadEngine(pathAndQuery = '/') {
  const w = win;
  if (!w) return;
  await w.loadURL(`${currentOrigin()}${pathAndQuery}`).catch(() => {});
}

export const showingEngine = () => !!win && isEngineUrl(win.webContents.getURL());
export const showingStart = () => !!win && isStartUrl(win.webContents.getURL());

// ---------------- permissions and the preload bridge ----------------

export function setupSession() {
  const allowed = new Set(['notifications', 'clipboard-sanitized-write', 'clipboard-read', 'fullscreen']);
  // The microphone, for dictation in the message box: audio only (never the camera or the screen), and only for
  // the CloudCC origin the window shows. macOS still asks the person once (NSMicrophoneUsageDescription).
  const audioOnly = (types: readonly string[] | undefined) => !!types?.length && types.every((t) => t === 'audio');
  session.defaultSession.setPermissionRequestHandler((wc, permission, done, details) => {
    if (permission === 'media') return done(isEngineUrl(wc.getURL()) && audioOnly((details as { mediaTypes?: string[] }).mediaTypes));
    done(isEngineUrl(wc.getURL()) && allowed.has(permission));
  });
  session.defaultSession.setPermissionCheckHandler((wc, permission, _origin, details) => {
    if (!wc || !isEngineUrl(wc.getURL())) return false;
    if (permission === 'media') return (details as { mediaType?: string }).mediaType === 'audio';
    return allowed.has(permission);
  });

  ipcMain.on('cloudcc:focus', (e) => {
    if (isEngineUrl(e.senderFrame?.url ?? '')) showWindow();
  });
  ipcMain.on('cloudcc:action', (e, name: unknown) => {
    if (isSplashUrl(e.senderFrame?.url ?? '') && (name === 'resume' || name === 'retry' || name === 'switch')) onAction(name);
  });
}

/** The start screen's calls. Only the start screen file may make them. */
export function handleStart(handlers: Record<'init' | 'check' | 'choose' | 'forget', (arg: unknown) => unknown>) {
  for (const [name, fn] of Object.entries(handlers)) {
    ipcMain.handle(`cloudcc:start:${name}`, (e, arg: unknown) => {
      if (!isStartUrl(e.senderFrame?.url ?? '')) throw new Error('Not allowed');
      return fn(arg);
    });
  }
}
