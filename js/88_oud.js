'use strict';
/* Old worlds: grown beforehand for a hundred years and more, for who wants to begin in the middle of the story. They were made by pwa/oud.js and lie next to the app as oud/<k>.eeuwenland
   (1 to 4 MB each, the same kind of file as a world that a player keeps), with a picture oud/<k>.jpg. Such a file is fetched once, when it is chosen; from then on it is a world of the player
   like any other, on the phone itself. App.OUD = [{ k, n: name, y: year, p: people, r: realms, s: towns, mb, zin }] comes from oud/lijst.js, which pwa/oud.js writes. */
App.OUD = window.OUDE_WERELDEN || [];
App.oudeWereld = async function (k, tell) {
  const r = await fetch('oud/' + k + '.eeuwenland'); if (!r.ok) throw new Error('Deze wereld kon niet worden opgehaald. Is er internet?'); const all = +r.headers.get('content-length') || ((App.OUD.find(o => o.k === k) || {}).mb || 2) * 1e6, L = []; let n = 0;
  if (r.body && r.body.getReader) { const R = r.body.getReader(); for (;;) { const q = await R.read(); if (q.done) break; L.push(q.value); n += q.value.length; if (tell) tell(Math.min(0.9, n / all * 0.9)); } } else L.push(await r.arrayBuffer());
  return App.importWorld(new Blob(L));
};
