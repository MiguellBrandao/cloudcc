// Every open WebSocket (chat, terminal, events, dictation) belongs to the sign-in that opened it. When that sign-in
// ends (sign out, "sign out this device", a password change, expiry, `cloudcc reset-password`), its sockets close too:
// otherwise a device that was signed out would keep a live terminal.
import type WebSocket from 'ws';
import { sessionValid } from './auth.js';

const owners = new Map<WebSocket, string>();

export function trackSocket(ws: WebSocket, sessionId: string) {
  owners.set(ws, sessionId);
  ws.once('close', () => owners.delete(ws));
}

/** Closes the sockets of sign-ins that are no longer valid. Call it after revoking sessions. */
export function closeSignedOut() {
  for (const [ws, id] of owners) {
    if (sessionValid(id)) continue;
    owners.delete(ws);
    try { ws.close(4401, 'signed out'); } catch { /* already closing */ }
    // a peer that ignores the close handshake is cut off
    setTimeout(() => { try { ws.terminate(); } catch { /* gone */ } }, 3000).unref();
  }
}

// Sessions also end without a request here (expiry, a reset from the CLI): check now and then.
setInterval(closeSignedOut, 30_000).unref();
