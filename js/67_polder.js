'use strict';
/* The ditches of a polder (45_polder.js), flat on the ground between the strips of fields. The mills on the dyke are ordinary buildings, the dyke itself is drawn by the ground shader. */
const _pdl = new WeakMap();
function polderLines(p) { let q = _pdl.get(p); if (q && q.n === p.i.length) return q; q = []; q.n = p.i.length; for (const i of p.i) { const k = polderDitch(p, i); if (k) q.push(i, k); } _pdl.set(p, q); return q; }
function polderDraw(FL, X0, X1, Y0, Y1) {
  const v = Spr.sloot_v, h = Spr.sloot_h, W = G.W; if (!v || !h || !S.polder) return; for (const p of S.polder) {
    if (p.b[2] < X0 - 1 || p.b[0] > X1 + 1 || p.b[3] < Y0 - 1 || p.b[1] > Y1 + 1) continue; const L = polderLines(p); for (let k = 0; k < L.length; k += 2) { const i = L[k], x = i % W, y = (i / W) | 0; if (x < X0 - 1 || x > X1 + 1 || y < Y0 - 1 || y > Y1 + 1 || isWater(G.terr[i]) || G.bld[i]) continue; FL.add(L[k + 1] === 1 ? v : h, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, Bf.w > 0.02 ? snowBias(i) : BIAS0); }
  }
}
{ const f = villageDraw; villageDraw = function (B, FL, F, L, X0, X1, Y0, Y1, s, now) { if (s > 4) polderDraw(FL, X0, X1, Y0, Y1); f(B, FL, F, L, X0, X1, Y0, Y1, s, now); }; }
