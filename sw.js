/* Offline cache for Vidhyaverse. Change VERSION when the site is updated. */
const VERSION = 'vidhyaverse-web-2026-12-30-w122-laptop';
const CORE = ['./', './index.html'];
const PAGES = ['./manifest.webmanifest', './preview.jpg', './logo-v.png', './11CS_TAMIL_MEDIUM.html', './11CS_ENGLISH_MEDIUM.html', './11CA_TAMIL_MEDIUM.html', './11CA_ENGLISH_MEDIUM.html', './12CS_TAMIL_MEDIUM.html', './12CS_ENGLISH_MEDIUM.html', './12CA_TAMIL_MEDIUM.html', './12CA_ENGLISH_MEDIUM.html', './QUESTION_PAPER_GENERATOR.html', './daily-questions.json', './daily-questions.js', './CAREER_GUIDANCE.html', './EXAM.html', './ACTION_PLAN.html', './QUICK_REVISION_CARDS.html', './CODE_EDITOR.html', './GROUP_CODES.html', ];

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
   Network-first: with internet, always show the newest file from the server (checked with no-cache,
   so a new upload shows on the next opening). If there is no internet, or the server takes more
   than 4 seconds, show the saved copy. Files from other sites (fonts) use the saved copy first. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  const same = new URL(req.url).origin === self.location.origin;
  const isPage = req.mode === 'navigate';
  let key = req;
  if (isPage) {
    const u = new URL(req.url); u.search = ''; u.hash = '';
    key = /\/(index\.html)?$/.test(u.pathname) ? new URL('./', self.registration.scope).href : u.href;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {
    const saved = await cache.match(key, {ignoreSearch: true});
    const fresh = fetch(same ? new Request(req, {cache: 'no-cache'}) : req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
      return res;
    }).catch(() => null);
    if (!same && saved) { e.waitUntil(fresh); return saved; }
    if (!saved) { const r = await fresh; return r || new Response('Offline', {status: 503, headers: {'Content-Type': 'text/plain'}}); }
    const timer = new Promise(r => setTimeout(() => r(null), 4000));
    const r = await Promise.race([fresh, timer]);
    if (r && (r.ok || r.type === 'opaque')) return r;
    e.waitUntil(fresh);
    return saved;
  }));
});
