'use strict';
/* Trails. Feet wear paths into the grass (treadOn in 43_plan.js: road 1 without a street or a way, G.str 0). Where many people cross the same meadow that gave little rings and double lines that no meadow has.
   So trails tidy themselves: every day a strip of the map is looked at, and where a trail runs in a small ring the stretch that is used least grows over. One clear path is left, and because a path walks
   easier than grass, everybody takes that one from then on. Streets, the roads between villages and paths to a door are never touched. */
const trailT = i => G.road[i] === 1 && !G.str[i] && !G.bld[i], pathT = i => G.road[i] > 0 || G.str[i] > 0 && G.str[i] < 5;
/* the neighbours a piece of path is joined to: the straight ones, and a slanting one when no straight one lies in between */
function trailNb(i) {
  const W = G.W, n = pathT(i - W), e = pathT(i + 1), s = pathT(i + W), w = pathT(i - 1), o = []; if (n) o.push(i - W); if (e) o.push(i + 1); if (s) o.push(i + W); if (w) o.push(i - 1);
  if (!n && !e && pathT(i - W + 1)) o.push(i - W + 1); if (!s && !e && pathT(i + W + 1)) o.push(i + W + 1); if (!s && !w && pathT(i + W - 1)) o.push(i + W - 1); if (!n && !w && pathT(i - W - 1)) o.push(i - W - 1); return o;
}
/* do the ends of this tile meet again within so many steps, without this tile? */
function trailRing(i, N, far) { const W = G.W, x = i % W, y = (i / W) | 0, want = new Set(N.slice(1)), seen = new Set([i, N[0]]); let L = [N[0]]; for (let d = 0; d < far && L.length; d++) { const M = []; for (const j of L) for (const k of trailNb(j)) { if (seen.has(k) || Math.abs(k % W - x) > 8 || Math.abs(((k / W) | 0) - y) > 8) continue; seen.add(k); want.delete(k); if (!want.size) return true; M.push(k); } L = M; } return !want.size; }
/* the stretch between two junctions in which this tile lies */
function trailPiece(i) { const o = [i], on = new Set(o); for (const j0 of trailNb(i)) { let j = j0, p = i; while (o.length < 18 && trailT(j) && !on.has(j)) { const N = trailNb(j); if (N.length !== 2) break; on.add(j); o.push(j); const k = N[0] === p ? N[1] : N[0]; p = j; j = k; } } return o; }
function trailTidy(y0, y1, max) {
  const g = G, W = g.W; let n = 0; for (let y = Math.max(3, y0); y < Math.min(g.H - 3, y1) && n < max; y++) for (let x = 3; x < W - 3; x++) {
    const i = y * W + x; if (!trailT(i)) continue; const N = trailNb(i); if (N.length < 2) continue; let low = true; for (let b = -1; b <= 1 && low; b++) for (let a = -1; a <= 1; a++) { const j = i + b * W + a; if (j !== i && trailT(j) && g.wear[j] < g.wear[i]) { low = false; break; } }
    if (!low || !trailRing(i, N, 13)) continue; for (const j of trailPiece(i)) { setRoad(j, 0); if (g.wear[j] > 64) g.wear[j] = 64; } G.dirtyB = true; n++;
  } return n;
}
{ const f = tickClock; let day = -1; tickClock = function () { f(); if (DN === day) return; const jump = day < 0; day = DN; if (jump) return; const k = DN % 5, h = Math.ceil(G.H / 5); trailTidy(k * h, (k + 1) * h, 90); }; }
