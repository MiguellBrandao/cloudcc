// CloudCC desktop: a native window and a tray / menu bar icon on top of the CloudCC background service.
//
// Start-up:
//   1. Something answers on the engine port: connect to it (a service installed with `npx cloudcc`, or by this app).
//   2. A service is installed but not running: start it.
//   3. No service: install one that runs the CloudCC copy bundled in this app, then open the setup page.
// Quitting the app leaves the service running, so the phone can always reach this computer.
import path from 'node:path';
import { app, dialog, Menu, nativeImage, shell, Tray, type MenuItemConstructorOptions } from 'electron';
import { ENGINE_MODE, LOG_FILE, bundledVersion, engineOrigin, isolateUserData, versionLess } from './config';
import * as engine from './engine';
import { initLang, t } from './i18n';
import { getOpenAtLogin, loginItemSupported, openedAtLogin, setOpenAtLogin } from './login-item';
import { buildMenu } from './menu';
import { getPrefs, setPrefs } from './prefs';
import { checkForUpdatesNow, initUpdater } from './updater';
import * as win from './window';

type EngineState = 'starting' | 'running' | 'paused' | 'stopped';

let state: EngineState = 'starting';
let status: engine.DesktopStatus | 'unsupported' | undefined;
let tray: Tray | undefined;
let busy = false;

isolateUserData();
app.setName('CloudCC');
if (process.platform === 'win32') app.setAppUserModelId('dev.cloudcc.app');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => win.showWindow());
  app.whenReady().then(main, (e) => console.error(e));
}

async function main() {
  initLang();
  buildMenu({ checkUpdates: () => void checkForUpdatesNow() });
  win.setupSession();
  win.onSplashAction((name) => void (name === 'resume' ? resume() : boot()));
  win.onWindowRecreated(() => void reloadWindow());
  createTray();

  if (loginItemSupported() && !getPrefs().loginItemInitialized) {
    setOpenAtLogin(true);
    setPrefs({ loginItemInitialized: true });
  }

  const hidden = openedAtLogin();
  if (hidden && process.platform === 'darwin') app.dock?.hide();
  win.createWindow(!hidden);
  await boot();
  setInterval(() => void poll(), 4000);
  initUpdater();
}

app.on('activate', () => win.showWindow());
app.on('before-quit', () => win.setQuitting());
// The tray keeps the app alive; the window only hides.
app.on('window-all-closed', () => {});

// ---------------- engine ----------------

async function boot() {
  if (busy) return;
  busy = true;
  try {
    setState('starting');
    await win.showSplash({ title: t('splash.starting'), busy: true });
    const ok = await ensureEngine();
    if (!ok) {
      setState('stopped');
      await win.showSplash({ title: t('splash.failed'), hint: t('splash.failedHint', { path: LOG_FILE }), action: { name: 'retry', label: t('splash.retry') } });
      return;
    }
    setState('running');
    await openEngine();
    void offerServiceUpdate();
  } finally {
    busy = false;
  }
}

async function ensureEngine(): Promise<boolean> {
  if (await engine.health()) return true;

  if (ENGINE_MODE === 'child') {
    await engine.startChild();
    return !!(await engine.waitForHealth(30_000));
  }

  if (!(await moveToApplicationsIfNeeded())) return false;
  const info = await engine.serviceInfo();
  try {
    if (info?.installed) {
      await win.showSplash({ title: t('splash.startingService'), busy: true });
      await engine.startService();
      if (await engine.waitForHealth(20_000)) return true;
      // Installed but it does not come up, e.g. it points at a removed npm install. Ours: reinstall. npm's: ask first.
      if (info.owner !== 'desktop') {
        const r = await dialog.showMessageBox({
          type: 'warning',
          message: t('broken.title'),
          detail: t('broken.detail', { path: LOG_FILE }),
          buttons: [t('upd.cli.ok'), t('dlg.cancel')],
          defaultId: 0,
          cancelId: 1,
        });
        if (r.response !== 0) return false;
      }
    }
    await win.showSplash({ title: t('splash.installing'), busy: true });
    await engine.installService();
    return true;
  } catch (e) {
    dialog.showErrorBox(t('err.install'), (e as Error).message);
    return false;
  }
}

/** On macOS the service must not point into ~/Downloads or a mounted disk image (App Translocation). */
async function moveToApplicationsIfNeeded(): Promise<boolean> {
  if (process.platform !== 'darwin' || !app.isPackaged || app.isInApplicationsFolder()) return true;
  const r = await dialog.showMessageBox({
    type: 'question',
    message: t('move.title'),
    detail: t('move.detail'),
    buttons: [t('move.ok'), t('dlg.notNow')],
    defaultId: 0,
    cancelId: 1,
  });
  if (r.response === 0) {
    try {
      // Relaunches from /Applications on success.
      return !app.moveToApplicationsFolder();
    } catch {
      return true;
    }
  }
  return true;
}

async function reloadWindow() {
  if (state === 'running') await openEngine();
  else if (state === 'paused') await win.showSplash({ title: t('splash.paused'), hint: t('splash.pausedHint'), action: { name: 'resume', label: t('splash.resume') } });
  else if (state === 'stopped') await win.showSplash({ title: t('splash.failed'), hint: t('splash.failedHint', { path: LOG_FILE }), action: { name: 'retry', label: t('splash.retry') } });
  else await win.showSplash({ title: t('splash.starting'), busy: true });
}

async function openEngine() {
  const s = await engine.desktopStatus();
  if (typeof s === 'object') status = s;
  const setup = typeof s === 'object' ? s.setupPath : engine.setupPathFromConfig();
  await win.loadEngine(setup ?? '/');
  updateTray();
}

/** The service runs an older CloudCC than the one in this app. Never replace an npm install without asking. */
async function offerServiceUpdate() {
  if (ENGINE_MODE !== 'service') return;
  const running = await engine.health();
  const bundled = bundledVersion();
  if (!running || !versionLess(running, bundled)) return;
  const info = await engine.serviceInfo();
  if (!info?.installed) return; // `cloudcc start` in a terminal: not ours to replace.
  const busyCount = typeof status === 'object' ? status.chats.running + status.chats.waiting + status.terminals : 0;

  if (info.owner === 'desktop') {
    // Our own service still runs the previous app version (the app updated itself). Restart it when idle.
    if (busyCount > 0) {
      const r = await dialog.showMessageBox({
        type: 'question',
        message: t('upd.app.title'),
        detail: t('upd.app.detail', { old: running, new: bundled, n: busyCount }),
        buttons: [t('upd.app.ok'), t('dlg.later')],
        defaultId: 1,
        cancelId: 1,
      });
      if (r.response !== 0) return;
    }
  } else {
    if (getPrefs().skipServiceUpdate === bundled) return;
    const r = await dialog.showMessageBox({
      type: 'question',
      message: t('upd.cli.title'),
      detail: t('upd.cli.detail', { old: running, new: bundled }),
      buttons: [t('upd.cli.ok'), t('dlg.notNow')],
      checkboxLabel: t('upd.dontAsk'),
      defaultId: 0,
      cancelId: 1,
    });
    if (r.checkboxChecked) setPrefs({ skipServiceUpdate: bundled });
    if (r.response !== 0) return;
  }
  await reinstallService();
}

async function reinstallService() {
  busy = true;
  try {
    setState('starting');
    await win.showSplash({ title: t('splash.installing'), busy: true });
    await engine.installService();
    setState('running');
    await openEngine();
  } catch (e) {
    dialog.showErrorBox(t('err.install'), (e as Error).message);
    setState('stopped');
  } finally {
    busy = false;
  }
}

/** A development run controls only the engine it started itself, never a server it merely connected to. */
const canControl = () => ENGINE_MODE === 'service' || engine.childRunning();

function activeCount() {
  return typeof status === 'object' ? status.chats.running + status.chats.waiting + status.terminals : 0;
}

async function confirmStop(): Promise<boolean> {
  const n = activeCount();
  if (n === 0) return true;
  const r = await dialog.showMessageBox({
    type: 'warning',
    message: t('stop.title'),
    detail: t('stop.detail', { n }),
    buttons: [t('stop.ok'), t('dlg.cancel')],
    defaultId: 1,
    cancelId: 1,
  });
  return r.response === 0;
}

async function pause() {
  if (busy || !(await confirmStop())) return;
  busy = true;
  try {
    if (ENGINE_MODE === 'child') await engine.stopChild();
    else await engine.stopService();
    status = undefined;
    setState('paused');
    await win.showSplash({ title: t('splash.paused'), hint: t('splash.pausedHint'), action: { name: 'resume', label: t('splash.resume') } });
  } catch (e) {
    dialog.showErrorBox(t('tray.stopped'), (e as Error).message);
  } finally {
    busy = false;
  }
}

async function resume() {
  if (busy) return;
  busy = true;
  try {
    setState('starting');
    await win.showSplash({ title: t('splash.startingService'), busy: true });
    if (ENGINE_MODE === 'child') await engine.startChild();
    else await engine.startService();
    if (await engine.waitForHealth(20_000)) {
      setState('running');
      await openEngine();
    } else {
      setState('stopped');
      await win.showSplash({ title: t('splash.failed'), hint: t('splash.failedHint', { path: LOG_FILE }), action: { name: 'retry', label: t('splash.retry') } });
    }
  } catch (e) {
    dialog.showErrorBox(t('tray.stopped'), (e as Error).message);
    setState('stopped');
  } finally {
    busy = false;
  }
}

async function stopAndQuit() {
  if (!(await confirmStop())) return;
  try {
    if (ENGINE_MODE === 'child') await engine.stopChild();
    else await engine.stopService();
  } catch (e) {
    dialog.showErrorBox(t('tray.stopped'), (e as Error).message);
  }
  app.quit();
}

async function poll() {
  if (busy || state === 'paused') return;
  const s = await engine.desktopStatus();
  if (s === 'down') {
    // A restart of the service (KeepAlive, an update): the web app reconnects by itself.
    if (state === 'running') setState('stopped');
    status = undefined;
  } else {
    status = s;
    if (state !== 'running') {
      setState('running');
      if (!win.showingEngine()) await openEngine();
    }
  }
  updateTray();
}

function setState(s: EngineState) {
  state = s;
  updateTray();
}

// ---------------- tray / menu bar ----------------

function trayImage() {
  const dir = path.join(__dirname, '..', 'assets');
  if (process.platform === 'darwin') {
    const img = nativeImage.createFromPath(path.join(dir, 'trayTemplate.png'));
    img.setTemplateImage(true);
    return img;
  }
  return nativeImage.createFromPath(path.join(dir, process.platform === 'win32' ? 'tray@2x.png' : 'tray.png'));
}

function createTray() {
  tray = new Tray(trayImage());
  tray.setToolTip('CloudCC');
  // Windows and Linux: a click opens the window, the menu is on right-click. macOS shows the menu on click.
  if (process.platform !== 'darwin') tray.on('click', () => win.showWindow());
  updateTray();
}

function stateLine(): string {
  if (state === 'starting') return t('tray.starting');
  if (state === 'paused') return t('tray.paused');
  if (state === 'stopped') return t('tray.stopped');
  return t('tray.running');
}

export function trayTemplate(): MenuItemConstructorOptions[] {
  const items: MenuItemConstructorOptions[] = [{ label: stateLine(), enabled: false }];
  if (state === 'running') {
    if (status === 'unsupported') items.push({ label: t('tray.noStatus'), enabled: false });
    else if (status) {
      const { running, waiting } = status.chats;
      if (!running && !waiting) items.push({ label: t('tray.noChats'), enabled: false });
      if (running) items.push({ label: t('tray.chats', { n: running }), click: () => win.showWindow() });
      if (waiting) items.push({ label: t('tray.waiting', { n: waiting }), click: () => win.showWindow() });
      if (status.terminals) items.push({ label: t('tray.terminals', { n: status.terminals }), enabled: false });
    }
  }
  items.push(
    { type: 'separator' },
    { label: t('tray.open'), click: () => win.showWindow() },
    { label: t('menu.openBrowser'), enabled: state === 'running', click: () => void shell.openExternal(engineOrigin()) },
    { type: 'separator' },
    state === 'paused' || state === 'stopped'
      ? { label: t('tray.resume'), enabled: !busy, click: () => void resume() }
      : { label: t('tray.pause'), enabled: state === 'running' && !busy && canControl(), click: () => void pause() },
    {
      label: loginItemSupported() ? t('tray.atLogin') : t('tray.atLoginDev'),
      type: 'checkbox',
      enabled: loginItemSupported(),
      checked: getOpenAtLogin(),
      click: (item) => setOpenAtLogin(item.checked),
    },
    { label: t('menu.checkUpdates'), click: () => void checkForUpdatesNow() },
    { type: 'separator' },
    { label: t('tray.quit'), click: () => app.quit() },
    { label: t('tray.stopQuit'), enabled: state !== 'paused' && canControl(), click: () => void stopAndQuit() },
  );
  return items;
}

function updateTray() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate(trayTemplate()));
  const waiting = typeof status === 'object' ? status.chats.waiting : 0;
  if (process.platform === 'darwin') {
    tray.setTitle(waiting ? String(waiting) : '');
    app.dock?.setBadge(waiting ? String(waiting) : '');
  } else {
    app.setBadgeCount(waiting);
  }
}

// ---------------- test hook ----------------
// CLOUDCC_DESKTOP_SNAPSHOT=<dir>: once the engine page has loaded, write the tray menu (labels) and a capture of the
// page to <dir>. Used to check the app without clicking through it; it does nothing otherwise.
const snapshotDir = process.env.CLOUDCC_DESKTOP_SNAPSHOT;
if (snapshotDir) {
  app.whenReady().then(() => {
    const timer = setInterval(async () => {
      const w = win.mainWindow();
      if (!w || !win.showingEngine() || w.webContents.isLoading() || !status) return;
      clearInterval(timer);
      await new Promise((r) => setTimeout(r, 2500));
      const fs = await import('node:fs');
      fs.mkdirSync(snapshotDir, { recursive: true });
      const labels = trayTemplate().map((i) => (i.type === 'separator' ? '---' : `${i.type === 'checkbox' ? (i.checked ? '[x] ' : '[ ] ') : ''}${i.label}${i.enabled === false ? ' (disabled)' : ''}`));
      fs.writeFileSync(path.join(snapshotDir, 'tray-menu.txt'), labels.join('\n') + '\n');
      const img = await w.webContents.capturePage();
      fs.writeFileSync(path.join(snapshotDir, 'page.png'), img.toPNG());
    }, 1000);
  });
}
