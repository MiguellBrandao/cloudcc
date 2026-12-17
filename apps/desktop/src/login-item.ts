// "Open at Login" for the app itself. The engine has its own start at login: it is the background service.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app } from 'electron';
import { REAL_INSTALL } from './config';

const HIDDEN_ARG = '--hidden';
const linuxFile = () => path.join(os.homedir(), '.config', 'autostart', 'dev.cloudcc.app.desktop');
const linuxExec = () => process.env.APPIMAGE || process.execPath;

/** Only the installed app registers itself; development and test runs never end up in the user's login items. */
export const loginItemSupported = () => REAL_INSTALL;

export function getOpenAtLogin(): boolean {
  if (!loginItemSupported()) return false;
  if (process.platform === 'linux') return fs.existsSync(linuxFile());
  return app.getLoginItemSettings({ args: [HIDDEN_ARG] }).openAtLogin;
}

export function setOpenAtLogin(on: boolean) {
  if (!loginItemSupported()) return;
  if (process.platform === 'linux') {
    if (on) {
      fs.mkdirSync(path.dirname(linuxFile()), { recursive: true });
      fs.writeFileSync(
        linuxFile(),
        `[Desktop Entry]\nType=Application\nName=CloudCC\nExec="${linuxExec()}" ${HIDDEN_ARG}\nIcon=cloudcc\nX-GNOME-Autostart-enabled=true\nTerminal=false\n`,
      );
    } else {
      fs.rmSync(linuxFile(), { force: true });
    }
    return;
  }
  app.setLoginItemSettings({ openAtLogin: on, args: [HIDDEN_ARG] });
}

/** Started by the login item: stay in the tray instead of opening the window. */
export function openedAtLogin(): boolean {
  if (process.argv.includes(HIDDEN_ARG)) return true;
  return process.platform === 'darwin' && app.getLoginItemSettings().wasOpenedAtLogin;
}
