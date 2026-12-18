// How the HTTP server listens. The server always listens on 127.0.0.1, and the local network gets a separate listener
// that hands its connections to the same server. Turning the local network on or off only opens or closes that extra
// listener, so pages opened through localhost (and the desktop app) keep their connections.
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

function lanAddresses(): string[] {
  const out: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list ?? []) if (i.family === 'IPv4' && !i.internal) out.push(i.address);
  }
  return out;
}

export function createLanListener(server: http.Server, port: number) {
  /** Listeners by address: '0.0.0.0', or one per interface where the system refuses the wildcard next to 127.0.0.1. */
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
      return listeners.size > 0;
    },
    async open() {
      if (listeners.size) return;
      const srv = make();
      try {
        await listenOn(srv, port, '0.0.0.0');
        listeners.set('0.0.0.0', srv);
      } catch (e) {
        srv.close();
        if ((e as NodeJS.ErrnoException).code !== 'EADDRINUSE') throw e;
        // Linux refuses 0.0.0.0 while 127.0.0.1 holds the port: listen on each network address instead, and pick up
        // addresses that appear later (another Wi-Fi network, a new DHCP lease).
        await bindInterfaces();
        rescan = setInterval(() => void bindInterfaces(), 30_000);
        rescan.unref();
      }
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
