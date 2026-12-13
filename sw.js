/* Offline cache for Vidhyaverse. Change VERSION when the site is updated. */
const VERSION = 'vidhyaverse-2026-12-13f';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './preview.jpg', './logo-v.png'];
const PAGES = ['./11CS_TAMIL_MEDIUM.html', './11CS_ENGLISH_MEDIUM.html', './11CA_TAMIL_MEDIUM.html', './11CA_ENGLISH_MEDIUM.html', './12CS_TAMIL_MEDIUM.html', './12CS_ENGLISH_MEDIUM.html', './12CA_TAMIL_MEDIUM.html', './12CA_ENGLISH_MEDIUM.html'];

/* Save a fresh copy of a file. The ?v= part makes sure the browser does not hand back an old copy. */
const save = (c, u) => fetch(u + '?v=' + VERSION).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); });

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(CORE.map(u => save(c, u))).then(() => Promise.all(PAGES.map(u => save(c, u).catch(() => {})))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Pages (HTML): network first, so a new upload on GitHub shows at once.
   If there is no internet, the saved copy is shown.
   Other files (pictures, videos): saved copy first, fresh copy fetched in the background. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  const u = new URL(req.url);
  const isPage = req.mode === 'navigate' || /\.html$/.test(u.pathname) || /\/$/.test(u.pathname);
  let key = req;
  if (isPage) {
    u.search = ''; u.hash = '';
    key = /\/(index\.html)?$/.test(u.pathname) ? new URL('./', self.registration.scope).href : u.href;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {
    if (isPage) {
      try {
        const res = await fetch(req, {cache: 'no-cache'});
        if (res && res.ok) cache.put(key, res.clone());
        return res;
      } catch (err) {
        const saved = await cache.match(key, {ignoreSearch: true});
        return saved || new Response('Offline', {status: 503, headers: {'Content-Type': 'text/plain'}});
      }
    }
    const saved = await cache.match(key, {ignoreSearch: true});
    const fresh = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
      return res;
    }).catch(() => null);
    if (saved) { e.waitUntil(fresh); return saved; }
    const res = await fresh;
    return res || new Response('Offline', {status: 503, headers: {'Content-Type': 'text/plain'}});
  }));
});
