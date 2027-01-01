'use strict';
/* The lines over the ocean on the map (skipper Sietske, js/45_oceaan.js): a fine dotted line with its name when you look from far away, as on an old chart. Only Math.random here, never rnd. */
const LINEINK = col('#d8f1ff');
function oceanChart(FL, X0, X1, Y0, Y1, s, now) {
  const dot = Spr.fx_dot; if (!S.lijn || !S.lijn.length || s > 12 || !dot) return; const a = (clamp((12 - s) / 5, 0, 1) * 150) | 0, st = 10 / s, sc = 2.4 / s * 32 / Math.max(4, dot[2]), ph = (now * 0.35) % 1;
  for (const q of S.lijn) { const P = lijnWeg(q); if (!P) continue; let left = ph * st; for (let k = 2; k < P.length; k += 2) { const x0 = P[k - 2], y0 = P[k - 1], dx = P[k] - x0, dy = P[k + 1] - y0, l = Math.hypot(dx, dy) || 1e-6; let d = left; for (; d < l; d += st) { const x = x0 + dx * d / l, y = y0 + dy * d / l; if (x > X0 && x < X1 && y > Y0 && y < Y1) FL.add(dot, x, y, 0, sc, 0, 3, 0, 0, a, LINEINK, 0, 0, 0, 0, BIAS0); } left = d - l; } }
}
/* the points of a line, from the ways its harbours remember */
function lijnWeg(q) { if (_hbS !== S) return null; const h = HB.get(q.a), w = h && h.ways.get(q.b); return w ? w.p : null; }
{ const f = shipsDraw; shipsDraw = function (B, FL, F, L, X0, X1, Y0, Y1, s, now, dt) { oceanChart(FL, X0, X1, Y0, Y1, s, now); f(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt); }; }
/* their names; called by warLabels in 69_zeeslag.js */
function oceanLabels(put, s) { if (!S.lijn || s > 7) return; for (const q of S.lijn) { const P = lijnWeg(q); if (!P) continue; const [x, y] = wayPoint(P, wayLen(P) * 0.5); put('zl' + q.id, { x, y }, 0, [z => -9, z => 9], cap1(q.n.replace(/^de /, '')), 'tn', '#3f7fb5'); } }
