// App updates from GitHub Releases (electron-updater; the feed comes from electron-builder's `publish` setting).
//
// Windows (NSIS) and Linux (AppImage) update in place. macOS only installs updates into a signed app (Squirrel.Mac
// checks the signature), so until the app is signed with a Developer ID the Mac build only tells the user that a new
// version exists and opens the download page. Set CLOUDCC_MAC_SIGNED=1 when bundling a signed build.
import { app, dialog, shell } from 'electron';
import { autoUpdater } from 'electron-updater';
import { REAL_INSTALL } from './config';
import { t } from './i18n';
import { getPrefs, setPrefs } from './prefs';

declare const __MAC_SIGNED__: boolean;

const RELEASES = 'https://github.com/MiguellBrandao/cloudcc/releases/latest';
const manualOnly = process.platform === 'darwin' && !__MAC_SIGNED__;
let started = false;
let interactive = false;

export function initUpdater() {
  if (!REAL_INSTALL || started) return;
  started = true;
  autoUpdater.autoDownload = !manualOnly;
  autoUpdater.autoInstallOnAppQuit = !manualOnly;

  autoUpdater.on('update-available', (info) => {
    if (!manualOnly) return;
    if (!interactive && getPrefs().announcedUpdate === info.version) return;
    setPrefs({ announcedUpdate: info.version });
    void dialog
      .showMessageBox({
        type: 'info',
        message: t('au.manual.title', { v: info.version }),
        detail: t('au.manual.detail'),
        buttons: [t('au.manual.ok'), t('dlg.later')],
        defaultId: 0,
        cancelId: 1,
      })
      .then((r) => {
        if (r.response === 0) void shell.openExternal(RELEASES);
      });
  });
  autoUpdater.on('update-not-available', () => {
    if (!interactive) return;
    void dialog.showMessageBox({ type: 'info', message: t('au.none.title'), detail: t('au.none.detail', { v: app.getVersion() }) });
  });
  autoUpdater.on('update-downloaded', (info) => {
    void dialog
      .showMessageBox({
        type: 'info',
        message: t('au.ready.title', { v: info.version }),
        detail: t('au.ready.detail'),
        buttons: [t('au.ready.ok'), t('dlg.later')],
        defaultId: 0,
        cancelId: 1,
      })
      .then((r) => {
        if (r.response === 0) {
          // Installing quits the app; the background service is not stopped by the app.
          setImmediate(() => autoUpdater.quitAndInstall());
        }
      });
  });
  autoUpdater.on('error', (e) => {
    if (!interactive) return;
    void dialog.showMessageBox({ type: 'warning', message: t('au.error.title'), detail: String(e?.message ?? e) });
  });

  void check(false);
  setInterval(() => void check(false), 6 * 60 * 60 * 1000).unref();
}

async function check(asked: boolean) {
  interactive = asked;
  try {
    await autoUpdater.checkForUpdates();
  } catch {
    /* reported through the 'error' event */
  }
}

export async function checkForUpdatesNow() {
  if (!REAL_INSTALL) {
    await dialog.showMessageBox({ type: 'info', message: t('au.dev') });
    return;
  }
  initUpdater();
  await check(true);
}
