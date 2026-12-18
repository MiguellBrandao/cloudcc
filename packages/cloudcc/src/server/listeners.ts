// How the HTTP server listens. The server always listens on 127.0.0.1, and the local network gets a separate listener
// that hands its connections to the same server. Turning the local network on or off only opens or closes that extra
// listener, so pages opened through localhost (and the desktop app) keep their connections.
//
// "Local network" means private addresses only (192.168.x, 10.x, 172.16-31.x, 100.64/10 for Tailscale, link-local).
// The listener never binds 0.0.0.0: on a computer with a public address (a cloud server) that would put CloudCC, over
// plain http, on the internet.
import net from 'node:net';
import os from 'node:os';
import type http from 'node:http';

const listenOn = (srv: net.Server, port: number, host: string) =>
  new Promise<void>((resolve, reject) => {
    const fail = (e: Error) => reject(e);
    srv.once('error', fail);
    srv.listen(port, host, () => {
      srv.off('error', fail);
      resolve();
    });
  });

export function privateIPv4(a: string) {
  const p = a.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  return p[0] === 10 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168)
    || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || (p[0] === 169 && p[1] === 254);
}

function lanAddresses(): string[] {
  const out: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list ?? []) if (i.family === 'IPv4' && !i.internal && privateIPv4(i.address)) out.push(i.address);
  }
  return out;
}

export function createLanListener(server: http.Server, port: number) {
  /** Listeners by address: one per private network address of this computer. */
  const listeners = new Map<string, net.Server>();
  const sockets = new Set<net.Socket>();
  let rescan: NodeJS.Timeout | undefined;

  const make = () =>
    net.createServer((socket) => {
      sockets.add(socket);
      socket.once('close', () => sockets.delete(socket));
      server.emit('connection', socket);
    });

  async function bindInterfaces() {
    for (const addr of lanAddresses()) {
      if (listeners.has(addr)) continue;
      const srv = make();
      try {
        await listenOn(srv, port, addr);
        listeners.set(addr, srv);
      } catch {
        srv.close();
      }
    }
  }

  return {
    get active() {
      return listeners.size > 0 || !!rescan;
    },
    async open() {
      if (listeners.size || rescan) return;
      await bindInterfaces();
      // pick up addresses that appear later (another Wi-Fi network, a new DHCP lease)
      rescan = setInterval(() => void bindInterfaces(), 30_000);
      rescan.unref();
    },
    /** Stops listening on the network and drops the connections that came through it. Localhost is untouched. */
    close() {
      if (rescan) clearInterval(rescan);
      rescan = undefined;
      for (const srv of listeners.values()) srv.close();
      listeners.clear();
      for (const s of sockets) s.destroy();
      sockets.clear();
    },
  };
}
