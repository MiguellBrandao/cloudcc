// The only bridge between the web app and the desktop app. It runs sandboxed, with context isolation, and exposes
// two calls: bring the window forward (used when a notification is clicked) and the start screen's button.
import { contextBridge, ipcRenderer, webFrame } from 'electron';

contextBridge.exposeInMainWorld('cloudccDesktop', {
  isDesktop: true,
  platform: process.platform,
  focus: () => ipcRenderer.send('cloudcc:focus'),
  action: (name: string) => ipcRenderer.send('cloudcc:action', name),
});

// The web app shows notifications with the standard Notification API; Electron turns them into native ones. A click
// should bring the window back even when it is hidden in the tray, which a page cannot do on its own.
void webFrame.executeJavaScript(`(() => {
  const N = window.Notification;
  if (!N || N.__cloudccDesktop) return;
  class DesktopNotification extends N {
    constructor(title, options) {
      super(title, options);
      this.addEventListener('click', () => window.cloudccDesktop && window.cloudccDesktop.focus());
    }
  }
  DesktopNotification.__cloudccDesktop = true;
  window.Notification = DesktopNotification;
})();`);
