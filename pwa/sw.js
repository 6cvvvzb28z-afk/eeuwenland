/* Eeuwenland works without internet: everything is kept on the phone after the first visit. The version and the list of files are filled in by build.js */
const V = 'eeuwenland-__VERSION__', FILES = __FILES__;
/* the pictures carry their fingerprint in their name: when they did not change they are taken from the version before, which makes an update a small one */
const fetchAll = async () => { const c = await caches.open(V); await Promise.all(FILES.map(async f => { if (/\/art-\w+\.bin$/.test(f)) { const old = await caches.match(f); if (old) return c.put(f, old); } return c.add(new Request(f, { cache: 'reload' })); })); };
self.addEventListener('install', e => { e.waitUntil(fetchAll().then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('eeuwenland-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => { const h = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('./index.html') : null); return h || fetch(e.request); }));
});
