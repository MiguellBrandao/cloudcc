// Passkeys for the desktop app, through the system browser.
//
// Electron has no WebAuthn UI and cannot reach the system's passkeys (iCloud Keychain / Touch ID needs entitlements a
// browser gets from Apple; Electron shows no prompt at all), so navigator.credentials.get in the window never
// settles. "Sign in with a passkey" in the app runs the ceremony in the default browser instead, like native apps do
// with OAuth (RFC 8252: a loopback redirect plus PKCE):
//   1. Here: a random verifier, its SHA-256 (the code challenge), a random state and a one-shot listener on
//      127.0.0.1. The browser opens <origin>/desktop-passkey with the challenge, the state and the listener's port.
//   2. In the browser the user signs in with a passkey; the server answers with a one-time code bound to the
//      challenge, and the page sends the browser to http://127.0.0.1:<port>/cloudcc-passkey?code=…&state=….
//   3. The listener checks the state, hands code + verifier to the window's page, which exchanges them for its own
//      session cookie (POST /api/auth/passkey/desktop/exchange).
// The verifier never leaves this computer and no cookie ever travels in a URL. Same origin in both places (local
// engine on http://localhost:<port>, or the remote https:// origin), so the same passkeys work.
import crypto from 'node:crypto';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { ipcMain, shell } from 'electron';
import { currentOrigin, isEngineUrl, showWindow } from './window';

const TIMEOUT_MS = 5 * 60 * 1000;
const CALLBACK_PATH = '/cloudcc-passkey';

export type PasskeyResult = { ok: true; code: string; verifier: string } | { ok: false; error: 'cancelled' | 'timeout' | 'browser' };

let pending: { finish: (r: PasskeyResult) => void } | undefined;

export function setupPasskeys() {
  ipcMain.handle('cloudcc:passkey:start', (e) => {
    if (!isEngineUrl(e.senderFrame?.url ?? '')) throw new Error('Not allowed');
    return start();
  });
  ipcMain.on('cloudcc:passkey:cancel', (e) => {
    if (isEngineUrl(e.senderFrame?.url ?? '')) pending?.finish({ ok: false, error: 'cancelled' });
  });
  // "Open in browser" (adding a passkey happens there): only a path on the origin the window shows.
  ipcMain.handle('cloudcc:open-in-browser', async (e, p: unknown) => {
    if (!isEngineUrl(e.senderFrame?.url ?? '')) throw new Error('Not allowed');
    if (typeof p !== 'string' || !p.startsWith('/') || p.startsWith('//') || p.length > 500) return false;
    const url = new URL(p, currentOrigin());
    if (!isEngineUrl(url.toString())) return false;
    await shell.openExternal(url.toString());
    return true;
  });
}

function start(): Promise<PasskeyResult> {
  pending?.finish({ ok: false, error: 'cancelled' });
  const origin = currentOrigin();
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const state = crypto.randomBytes(16).toString('base64url');

  return new Promise<PasskeyResult>((resolve) => {
    let done = false;
    const server = http.createServer((req, res) => {
      const u = new URL(req.url ?? '/', 'http://127.0.0.1');
      const code = u.searchParams.get('code') ?? '';
      if (req.method !== 'GET' || u.pathname !== CALLBACK_PATH || u.searchParams.get('state') !== state || !/^[A-Za-z0-9_-]{20,100}$/.test(code)) {
        res.writeHead(404, { 'content-type': 'text/plain', connection: 'close' }).end('Not found');
        return;
      }
      // Back to the CloudCC page, which says "go back to the app"; the code leaves the address bar.
      res.writeHead(302, { location: `${origin}/desktop-passkey?done=1`, 'cache-control': 'no-store', connection: 'close' }).end();
      showWindow();
      finish({ ok: true, code, verifier });
    });
    const timer = setTimeout(() => finish({ ok: false, error: 'timeout' }), TIMEOUT_MS);
    const me = { finish: (r: PasskeyResult) => finish(r) };
    pending = me;
    function finish(r: PasskeyResult) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      server.close();
      if (pending === me) pending = undefined;
      resolve(r);
    }
    server.on('error', () => finish({ ok: false, error: 'browser' }));
    server.listen(0, '127.0.0.1', () => {
      const port = (server.address() as AddressInfo).port;
      const url = new URL('/desktop-passkey', origin);
      url.searchParams.set('c', challenge);
      url.searchParams.set('s', state);
      url.searchParams.set('p', String(port));
      shell.openExternal(url.toString()).catch(() => finish({ ok: false, error: 'browser' }));
    });
  });
}
