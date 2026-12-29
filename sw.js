/* Offline shell: network-first for app files, cache-first for fonts.
   The encrypted data file is never cached here (the app keeps its own copy). */
const CACHE = 'honeymoon-v8';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'store.js', 'manifest.json', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'api.github.com' || url.pathname.endsWith('data.enc.json')) return;
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || url.hostname.endsWith('.wikimedia.org')) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // 'no-cache' makes the browser check with the server every time (a cheap 304 when nothing changed),
  // so a new deploy shows up on the next load instead of after the HTTP cache expires.
  const net = fetch(req.url, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  });
  const saved = () => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'));
  // On a signal too weak to answer within 5 seconds, open from the saved copy instead of hanging.
  const slow = new Promise((ok) => setTimeout(ok, 5000)).then(() => caches.match(req, { ignoreSearch: true })).then((r) => r || net);
  e.respondWith(Promise.race([net, slow]).catch(saved));
});
