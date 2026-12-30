/* In the home screen app: keep a copy of the game on the phone, look for a new version at the start, when the player comes back and every half hour. */
(() => {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  const sw = navigator.serviceWorker; if (!sw) return; let first = !sw.controller;
  sw.register('sw.js').then(r => { const look = () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); }; look(); document.addEventListener('visibilitychange', look); setInterval(look, 1800000); }).catch(() => {});
  sw.addEventListener('controllerchange', () => { if (first) { first = false; return; } if (window.App && App.newVersion) App.newVersion(); else location.reload(); });
})();
