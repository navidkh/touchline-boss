// Offline play: always ask the server first, fall back to the last copy. Saves are never cached here.
const C = 'touchline', CORE = ['./', 'style.css', 'iran.js', 'leagues.js', 'engine.js', 'stage.js', 'three.module.min.js', 'three.core.min.js', 'ui.js', 'manifest.json', 'icon.svg', 'icon.png', 'icon-192.png', 'disp.woff2', 'disp-ext.woff2', 'text.woff2', 'text-ext.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(CORE))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && !r.redirected) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
