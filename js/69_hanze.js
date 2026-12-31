'use strict';
/* What you see of trading cities and their league (js/45_hanze.js) besides the banners on the quay (67_haven.js): a pennant in the mast of every ship of the league, and from far away the routes over the sea
   between its towns as fine dotted lines, as on an old chart. Nothing here changes the world. */
const WIMPEL = [[1, 10], [5, 19], [-4, 27], [6, 18], [1, 33]];      // where the pennant hangs: pixels to the right of the anchor, and below the top of the mast
{ const f = shipOne; shipOne = function (b, B, F, L, s, now, dt) {
  f(b, B, F, L, s, now, dt); if (s < 7 || b.k !== 'koopman' || !S.bond || !S.bond.m.includes(b.home)) return; const q = shipPics(b.r), w = Spr['bondwimpel_' + (((now * 3.2 + b.id) | 0) & 1)]; if (!q || !w) return;
  const sc = shipSize(s, false), k = b.dir < 0 ? -1 : 1, M = WIMPEL[b.r], rot = b.dry ? 0.08 * k : Math.sin(now * 1.1 + b.id) * 0.03, h = (q.a[5] - M[1]) * sc / 32; B.add(w, b.x + M[0] * sc / 32 * k + Math.sin(rot) * h, b.y + (b.dry ? 0 : Math.sin(now * 1.6 + b.id) * 0.04), h, sc, rot, 0, b.dir < 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 3);
}; }
/* every town of the league with the two nearest others: [points, length] */
let _bondL = null; function bondLines() {
  const B = S.bond, k = B.m.join() + ':' + SEAV + ':' + DN; if (_bondL && _bondL.k === k && _bondL.s === S) return _bondL; const o = [], seen = new Set(); o.k = k; o.s = S;
  for (const t of bondTowns()) { const h = harbour(t); if (!h) continue; const L = B.m.filter(id => id !== t.id && h.ways.has(id)).map(id => [h.ways.get(id), id]).sort((a, b) => a[0].l - b[0].l).slice(0, 2); for (const [w, id] of L) { const q = Math.min(id, t.id) + '_' + Math.max(id, t.id); if (seen.has(q)) continue; seen.add(q); o.push([w.p, w.l]); } } return _bondL = o;
}
function bondDraw(FL, X0, X1, Y0, Y1, s, now) {
  if (!S.bond || s > 11) return; const dot = Spr.fx_dot; if (!dot) return; const a = (clamp((11 - s) / 4, 0, 1) * 150) | 0, step = 11 / s, c = col('#fff3cf'), z = 2.6 / s * 32 / Math.max(4, dot[2]);
  for (const [P] of bondLines()) { let left = 0; for (let k = 2; k < P.length; k += 2) { const x0 = P[k - 2], y0 = P[k - 1], dx = P[k] - x0, dy = P[k + 1] - y0, l = Math.hypot(dx, dy); let d = left; for (; d < l; d += step) { const x = x0 + dx * d / l, y = y0 + dy * d / l; if (x < X0 || x > X1 || y < Y0 || y > Y1) continue; FL.add(dot, x, y, 0, z, 0, 0, 0, 0, a, c, 0, 0, 0, 0, BIAS0); } left = d - l; } }
}
{ const f = shipsDraw; shipsDraw = function (B, FL, F, L, X0, X1, Y0, Y1, s, now, dt) { bondDraw(FL, X0, X1, Y0, Y1, s, now); f(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt); }; }
