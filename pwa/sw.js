/* Eeuwenland works without internet: everything is kept on the phone after the first visit. The version and the list of files are filled in by build.js */
const V = 'eeuwenland-__VERSION__', FILES = __FILES__;
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('eeuwenland-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => { const h = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('./index.html') : null); return h || fetch(e.request); }));
});
