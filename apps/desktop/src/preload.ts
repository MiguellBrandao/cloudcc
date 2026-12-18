// The only bridge between the web app and the desktop app. It runs sandboxed, with context isolation, and exposes
// a few calls: bring the window forward (used when a notification is clicked), the status screen's buttons, and
// passkeys through the system browser. The app's own start screen (a local file) also gets the calls that choose
// what to connect to; the main process checks the sender of every call again.
import { contextBridge, ipcRenderer, webFrame } from 'electron';

contextBridge.exposeInMainWorld('cloudccDesktop', {
  isDesktop: true,
  platform: process.platform,
  focus: () => ipcRenderer.send('cloudcc:focus'),
  action: (name: string) => ipcRenderer.send('cloudcc:action', name),
  // Passkeys run in the system browser (see passkey.ts): resolves with a one-time code and its verifier.
  passkeySignIn: () => ipcRenderer.invoke('cloudcc:passkey:start'),
  cancelPasskeySignIn: () => ipcRenderer.send('cloudcc:passkey:cancel'),
  openInBrowser: (path: string) => ipcRenderer.invoke('cloudcc:open-in-browser', path),
});

if (location.protocol === 'file:') {
  contextBridge.exposeInMainWorld('cloudccStart', {
    init: () => ipcRenderer.invoke('cloudcc:start:init'),
    check: (url: string) => ipcRenderer.invoke('cloudcc:start:check', url),
    choose: (choice: unknown) => ipcRenderer.invoke('cloudcc:start:choose', choice),
    forget: (origin: string) => ipcRenderer.invoke('cloudcc:start:forget', origin),
  });
}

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
