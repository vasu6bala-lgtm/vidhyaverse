/* Offline cache for Vidhyaverse. New uploads show automatically (network-first). VERSION only needs changing for a new file added to the lists below. */
const VERSION = 'vidhyaverse-2026-12-30-app78-vivid';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png', './preview.jpg', './logo-v.png'];
const PAGES = ['./11CS_TAMIL_MEDIUM.html', './11CS_ENGLISH_MEDIUM.html', './11CA_TAMIL_MEDIUM.html', './11CA_ENGLISH_MEDIUM.html', './12CS_TAMIL_MEDIUM.html', './12CS_ENGLISH_MEDIUM.html', './12CA_TAMIL_MEDIUM.html', './12CA_ENGLISH_MEDIUM.html', './VIDHYAVERSE_11_12_QUIZ.html', './QUESTION_PAPER_GENERATOR.html', './ASK_V.html', './daily-questions.json', './daily-questions.js', './CAREER_GUIDANCE.html', './QUICK_REVISION_CARDS.html', './CODE_EDITOR.html', './consistency-banner.jpg', './consistency-full.jpg',];

/* Save a fresh copy of a file. The ?v= part makes sure the browser does not hand back an old copy. */
const save = (c, u) => fetch(u + '?v=' + VERSION).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); });

/* Big pages already on the phone are moved to the new cache, not downloaded again. */
const keep = (c, u) => caches.match(u, {ignoreSearch: true}).then(r => r ? c.put(u, r) : save(c, u));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(CORE.map(u => save(c, u))).then(() => Promise.all(PAGES.map(u => keep(c, u).catch(() => {})))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Every page, picture and script: the saved copy opens at once, and the newest copy is saved in the
   background, so a new upload shows on the NEXT opening. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  const same = new URL(req.url).origin === self.location.origin;
  const isPage = req.mode === 'navigate';
  let key = req, home = false;
  if (isPage) {
    const u = new URL(req.url); u.search = ''; u.hash = '';
    home = /\/(index\.html)?$/.test(u.pathname);
    key = home ? new URL('./', self.registration.scope).href : u.href;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {
    const saved = await cache.match(key, {ignoreSearch: true});
    const fresh = fetch(same ? new Request(req, {cache: 'no-cache'}) : req).then(res => {
      if (res && (res.status === 200 || res.type === 'opaque')) cache.put(key, res.clone());
      return res;
    }).catch(() => null);
    if (saved) { e.waitUntil(fresh); return saved; }
    const r = await fresh;
    return r || new Response('Offline', {status: 503, headers: {'Content-Type': 'text/plain'}});
  }));
});
