'use strict';
/* Main roads through open country are drawn wider than any other road (43_wegen.js says which they are): width 4 in the ground shader (62_gl.js). */
let _wmain = null; function mainRoad(i) {
  const N = wayNet(); if (!_wmain || _wmain.net !== N) { _wmain = new Set(); _wmain.net = N; const near = S.towns.filter(t => t.pl); for (const q of N.seg) { if (q.L < q.m * 0.7) continue; for (const j of q.p) if (G.str[j] === 3 && !near.some(t => Math.abs(j % G.W - t.x) < 40 && Math.abs(((j / G.W) | 0) - t.y) < 40 && inTown(t, j))) _wmain.add(j); } } return _wmain.has(i);
}
{ const f = roadWide; roadWide = function (i) { return G.str[i] === 3 && G.road[i] !== 3 && G.road[i] !== 5 && S && S.ways && S.ways.length && mainRoad(i) ? 4 : f(i); }; }
