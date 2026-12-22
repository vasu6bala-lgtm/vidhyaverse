/* Offline cache for Vidhyaverse. Change VERSION when the site is updated. */
const VERSION = 'vidhyaverse-2026-12-22-kp36';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png', './preview.jpg', './logo-v.png'];
const PAGES = ['./11CS_TAMIL_MEDIUM.html', './11CS_ENGLISH_MEDIUM.html', './11CA_TAMIL_MEDIUM.html', './11CA_ENGLISH_MEDIUM.html', './12CS_TAMIL_MEDIUM.html', './12CS_ENGLISH_MEDIUM.html', './12CA_TAMIL_MEDIUM.html', './12CA_ENGLISH_MEDIUM.html', './VIDHYAVERSE_11_12_QUIZ.html', './QUESTION_PAPER_GENERATOR.html', './daily-questions.json', './daily-questions.js', './CAREER_GUIDANCE.html', './QUICK_REVISION_CARDS.html',];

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

/* Each page is saved under its own address (the home page under './').
   Stale-while-revalidate: show the saved copy at once, fetch a fresh copy in the background. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  const isPage = req.mode === 'navigate';
  let key = req;
  if (isPage) {
    const u = new URL(req.url); u.search = ''; u.hash = '';
    key = /\/(index\.html)?$/.test(u.pathname) ? new URL('./', self.registration.scope).href : u.href;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {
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
