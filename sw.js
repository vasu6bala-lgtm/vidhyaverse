/* Offline cache for 12 CS • CA. Change VERSION when the site is updated. */
const VERSION = 'vidhyaverse-2026-12-08c';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './preview.jpg'];
const MODS = ["./m/12CA_BOOKBACK_QA_EM.html", "./m/12CA_BookBack_QA.html", "./m/12CA_INTERACTIVE_LESSONS.html", "./m/12CA_INTERACTIVE_LESSONS_EM.html", "./m/12CA_NOTES_OF_LESSON_EM.html", "./m/12CA_Notes_of_Lesson.html", "./m/12CA_PHP_PRACTICALS.html", "./m/12CA_PHP_PROGRAM.html", "./m/12CA_PHP_PROGRAM_EM.html", "./m/12CA_PRACTICALS_EM.html", "./m/12CS_BOOKBACK_QA_EM.html", "./m/12CS_BookBack_QA.html", "./m/12CS_INTERACTIVE_LESSONS.html", "./m/12CS_INTERACTIVE_LESSONS_EM.html", "./m/12CS_NOTES_OF_LESSON_EM.html", "./m/12CS_Notes_of_Lesson.html", "./m/12CS_PRACTICALS.html", "./m/12CS_PRACTICALS_EM.html", "./m/12CS_PYTHON_PROGRAM.html", "./m/12CS_PYTHON_PROGRAM_EM.html"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE).then(() => c.addAll(MODS).catch(() => {}))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Stale-while-revalidate: show the saved copy at once, fetch a fresh copy in the background. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  const isPage = req.mode === 'navigate';
  e.respondWith(caches.open(VERSION).then(async cache => {
    const key = isPage ? './' : req;
    const saved = await cache.match(key, {ignoreSearch: isPage});
    const fresh = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
      return res;
    }).catch(() => null);
    if (saved) { e.waitUntil(fresh); return saved; }
    const res = await fresh;
    return res || new Response('Offline', {status: 503, headers: {'Content-Type': 'text/plain'}});
  }));
});
