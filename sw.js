/* Eeuwenland works without internet: everything is kept on the phone after the first visit. The version and the list of files are filled in by build.js */
const V = 'eeuwenland-1e82b428ca', FILES = ["./","./index.html","./css/style.css","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png","./js/00_core.js","./js/10_names.js","./js/20_world.js","./js/30_sim.js","./js/32_people.js","./js/34_town.js","./js/36_realm.js","./js/38_faith.js","./js/39_gov.js","./js/40_animals.js","./js/42_nature.js","./js/43_plan.js","./js/44_powers.js","./js/45_powers2.js","./js/46_step.js","./js/47_audience.js","./js/48_story.js","./js/50_art.js","./js/51_buildings.js","./js/52_beings.js","./js/60_app.js","./js/62_gl.js","./js/64_draw.js","./js/65_scene.js","./js/66_input.js","./js/70_sound.js","./js/80_icons.js","./js/82_ui.js","./js/84_cards.js","./js/86_start.js","./js/90_cloud.js","./js/99_main.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('eeuwenland-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => { const h = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('./index.html') : null); return h || fetch(e.request); }));
});
