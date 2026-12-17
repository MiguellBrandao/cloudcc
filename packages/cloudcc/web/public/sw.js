// CloudCC service worker: makes the app installable on phones and tablets, keeps the app shell for a flaky
// connection, and shows Web Push notifications. It never caches /api or /ws: live data always comes from the server.
//
// Pages (index.html): network first, the cached copy only when offline, so a CloudCC update shows at once.
// /assets/*: Vite's hashed files never change, so cache first.
// Other files (icons, manifest): network first.

const VERSION = 'v1';
const SHELL = `cloudcc-shell-${VERSION}`;
const ASSETS = `cloudcc-assets-${VERSION}`;
const MAX_ASSETS = 120;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/', '/icon-192.png'])).catch(() => undefined).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('cloudcc-') && k !== SHELL && k !== ASSETS) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function trimAssets() {
  const c = await caches.open(ASSETS);
  const keys = await c.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_ASSETS))) await c.delete(k);
}

async function networkFirst(request, cacheKey) {
  const c = await caches.open(SHELL);
  try {
    const res = await fetch(request);
    if (res.ok && res.type === 'basic') await c.put(cacheKey ?? request, res.clone());
    return res;
  } catch (e) {
    const hit = await c.match(cacheKey ?? request);
    if (hit) return hit;
    throw e;
  }
}

async function cacheFirst(request) {
  const c = await caches.open(ASSETS);
  const hit = await c.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && res.type === 'basic') { await c.put(request, res.clone()); void trimAssets(); }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/') || url.pathname === '/sw.js') return;
  if (req.mode === 'navigate') { event.respondWith(networkFirst(req, '/')); return; }
  if (url.pathname.startsWith('/assets/')) { event.respondWith(cacheFirst(req)); return; }
  event.respondWith(networkFirst(req));
});

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: 'CloudCC', body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(data.title || 'CloudCC', {
    body: data.body || '',
    tag: data.tag || undefined,
    renotify: !!data.tag,
    icon: '/icon-192.png',
    badge: '/icon-maskable-192.png',
    data: { url: data.url || '/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = wins.find((w) => new URL(w.url).origin === self.location.origin);
    if (win) {
      await win.focus();
      // The page moves with its own router, so it keeps its state.
      win.postMessage({ type: 'cloudcc-open', url: target });
      return;
    }
    await self.clients.openWindow(target);
  })());
});
