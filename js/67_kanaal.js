'use strict';
/* The drawbridges over a canal (43_kanaal.js): klapbrug_<h, v>_0 down, _1 half way, _2 up, over three tiles of water. As long as these pictures are not there the ordinary bridge is drawn */
const klapPics = () => !!(Spr.klapbrug_h_0 && Spr.klapbrug_v_0);
let _klPier = null; function klapPier(i) { if (!klapPics() || !KLAPS.length) return false; if (!_klPier || _klPier.k !== KLAPS) { _klPier = new Set(); _klPier.k = KLAPS; for (const q of KLAPS) for (const j of q.i) _klPier.add(j); G.roadN = (G.roadN || 0) + 1; } return _klPier.has(i); }
{ const f = pierAt; pierAt = function (i) { return f(i) || klapPier(i); }; }
function klapDraw(B, FL, X0, X1, Y0, Y1, s) {
  if (!klapPics()) return; const cold = Bf.w > 0.02, W = G.W; for (const q of KLAPS) {
    if (q.x < X0 - 6 || q.x > X1 + 6 || q.y < Y0 - 6 || q.y > Y1 + 7 || G.road[q.i[0]] !== 3) continue; const z = 'klapbrug_' + (q.h ? 'h' : 'v') + '_', n = q.o < 0.12 ? 0 : q.o < 0.72 ? 1 : 2, g = Spr[z + n], bias = cold ? snowBias(q.y * W + q.x) : BIAS0, put = (Q, p, x, y, d = 0) => { if (p) Q.add(p, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bias + d); };   // d: so many 32sts of a tile nearer, for what reaches over the bank in front
    for (const i of q.i) { const x = i % W, y = (i / W) | 0, d = q.h ? Math.abs(x - q.x) : Math.abs(y - q.y); if (d > 1) { put(FL, Spr[q.h ? 'brug_0_h_1' : 'brug_0_v_1'], x, y); if (q.h) put(B, Spr.brug_0_h_1_f, x, y); } } if (!n) { put(FL, g, q.x, q.y, 84); put(B, Spr[z + '0_f'], q.x, q.y, q.h ? 0 : 37); } else if (q.h) put(B, g, q.x, q.y); else { const k = g[5] - 56; put(B, [g[0], g[1], g[2], k, g[4], g[5]], q.x, q.y, -32); put(B, [g[0], g[1] + k, g[2], g[3] - k, g[4], g[5] - k], q.x, q.y, 37); }   // north to south: the far gate stands behind a ship, the near one in front of it
  }
}
{ const f = villageDraw; villageDraw = function (B, FL, F, L, X0, X1, Y0, Y1, s, now) { if (s > 4) klapDraw(B, FL, X0, X1, Y0, Y1, s); f(B, FL, F, L, X0, X1, Y0, Y1, s, now); }; }
