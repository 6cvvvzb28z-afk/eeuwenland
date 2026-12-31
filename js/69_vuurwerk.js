'use strict';
/* Fireworks, only to look at: a rocket climbs, bursts high above the roofs, and the light falls on the village. It runs on the time of the game, like every other explosion.
   They go up when a god gives them (S.vuurw), in a city that celebrates in the evening, and on New Year's Eve of the real calendar in every village of the world. */
const Pijlen = [], VKLEUR = [[255, 92, 84], [255, 205, 92], [124, 255, 146], [122, 178, 255], [226, 136, 255], [255, 240, 214], [255, 150, 60], [120, 240, 240]], VUURMAX = 46;
/* 0 = an ordinary day, 1 = New Year's Eve or New Year's Day, 2 = the first half hour of the new year */
let _oud = { t: -1, k: 0 }; function oudNieuw() { const n = performance.now(); if (_oud.t >= 0 && n - _oud.t < 15000) return _oud.k; const d = new Date(), m = d.getMonth(), a = d.getDate(), h = d.getHours(); _oud = { t: n, k: m === 0 && a === 1 ? h === 0 && d.getMinutes() < 30 ? 2 : 1 : m === 11 && a === 31 && h > 15 ? 1 : 0 }; return _oud.k; }
function pijl(x, y, big) {
  if (Pijlen.length >= VUURMAX) return; const q = Math.random(), c = VKLEUR[(Math.random() * VKLEUR.length) | 0], c2 = VKLEUR[(Math.random() * VKLEUR.length) | 0];
  Pijlen.push({ x, y, t: 0, up: rr(0.85, 1.25), h: rr(6, 10.5) * (big || 1), dx: rr(-0.9, 0.9), k: q < 0.38 ? 0 : q < 0.54 ? 1 : q < 0.72 ? 2 : q < 0.86 ? 3 : 4, c, c2, r: rr(2.6, 4.3) * (big || 1), n: 30 + (Math.random() * 18 | 0), s: (Math.random() * 1e6) | 0, l: rr(1.5, 2.2) });
  if (window.Sound && Sound.fx && Math.random() < 0.5) { const d = clamp(dist(x, y, View.x, View.y) / (View.h / View.s) * 0.8, 0, 1); Sound.fx('rocket', d, clamp(View.s / 24, 0.35, 1)); }
}
function pijlDraw(F, L, q, s) {
  const d = Spr.fx_dot, g = Spr.fx_glow; if (!d || !g) return; const px = clamp(22 / s, 0.95, 5), y = q.y; if (q.t < q.up) {
    const u = q.t / q.up, z = q.h * (1 - (1 - u) * (1 - u)), x = q.x + q.dx * u; for (let k = 0; k < 7; k++) { const v = Math.max(0, u - k * 0.028), zz = q.h * (1 - (1 - v) * (1 - v)); F.add(d, q.x + q.dx * v + (hash2(k, (q.t * 60) | 0) - 0.5) * 0.08 * k, y, zz, px * (1.15 - k * 0.1), 0, 2, 0, 0, 255 - k * 32, k ? rgbA(255, 196, 110) : 0xffffffff, 0, 0, 0, 0, BIAS0); }
    F.add(g, x, y, z, 0.16, 0, 2, 0, 0, 120, rgbA(255, 200, 120), 0, 0, 0, 0, BIAS0); L.push(q.x, y, 2.2, 0, 1, 0.78, 0.45, 0.35 * (1 - u)); return;
  }
  const u = q.t - q.up, X = q.x + q.dx, H = q.h, f = clamp(1 - u / q.l, 0, 1), wil = q.k === 2, G9 = wil ? 1.25 : 0.55; const at = (i, w) => { const a = i / q.n * 6.283 + hash2(q.s, i) * 0.12, e = q.k === 1 ? 1 : q.k === 4 && i & 1 ? 0.5 : Math.sqrt(0.08 + 0.92 * hash2(i, q.s)), r = q.r * e * (1 - Math.exp(-3.4 * w)); return [X + Math.cos(a) * r, H + Math.sin(a) * r - G9 * w * w]; };
  if (u < 0.35) F.add(g, X, y, H, q.r * 0.34 * (0.6 + u * 2), 0, 2, 0, 0, 235 * (1 - u / 0.35) | 0, 0xffffffff, 0, 0, 0, 0, BIAS0); F.add(g, X, y, H - 0.3 * u, q.r * 0.7, 0, 2, 0, 0, 96 * f | 0, rgbA(...q.c), 0, 0, 0, 0, BIAS0);
  const tail = s > 5 ? wil ? 5 : 3 : 1, step = wil ? 0.09 : 0.05; for (let i = 0; i < q.n; i++) { const c = q.k === 4 && i & 1 ? q.c2 : wil ? VKLEUR[1] : q.c, tw = q.k === 3 ? (hash2(i, (q.t * 22) | 0) > 0.42 ? 1 : 0.12) : 1; for (let k = tail - 1; k >= 0; k--) { const w = u - k * step; if (w <= 0) continue; const [x, z] = at(i, w); if (z < 0.05) continue; const a = 255 * Math.pow(f, 0.7) * tw * (1 - k / (tail + 0.6)); if (!k && s > 6) F.add(g, x, y, z, 0.085 * px, 0, 2, 0, 0, a * 0.42 | 0, rgbA(...c), 0, 0, 0, 0, BIAS0); F.add(d, x, y, z, px * (k ? 0.72 : 1.05) * (0.6 + 0.4 * f), 0, 2, 0, 0, a | 0, !k && u < 0.14 ? 0xffffffff : rgbA(...c), 0, 0, 0, 0, BIAS0); } }
  L.push(X, y, 6 + q.r * 1.6, 0, 0.25 + q.c[0] / 340, 0.25 + q.c[1] / 340, 0.25 + q.c[2] / 340, 0.42 * Math.exp(-u * 2.2));
}
let _vlast = 0, _vzei = 0; function vuurDraw(F, L, X0, X1, Y0, Y1, s) {
  const n0 = performance.now(), dt = clamp((n0 - _vlast) / 1000, 0, 0.1); _vlast = n0; const live = Seen.d > 0 ? dt : 0, feest = oudNieuw(), eve = HN >= 18.6 || HN < 1.2, inB = (x, y, r) => x > X0 - r && x < X1 + r && y > Y0 - r && y < Y1 + r + 8, up = (x, y, r, kans, big) => { let c = kans * live; while (c > 0 && Math.random() < c) { const a = Math.random() * 6.283, w = Math.sqrt(Math.random()) * r; pijl(x + Math.cos(a) * w, y + Math.sin(a) * w * 0.8, big); c -= 1; } };
  { const z = feest && new Date().getMonth() === 0 ? 2 : feest; if (z && z !== _vzei && App.started && !App.demo && window.UI && UI.toast) { _vzei = z; UI.toast(z === 2 ? 'Gelukkig nieuwjaar!' : 'Het is oudejaarsavond. Zodra het hier donker wordt, gaat er in elk dorp vuurwerk af.', 6500, 'vuurwerk'); } }
  if (live) { for (const w of S.vuurw || []) if (S.time < w.until && inB(w.x, w.y, w.r)) up(w.x, w.y, w.r, 1.6 + w.r * 0.5, 1.1);
    for (const t of S.towns) { if (t.people.length < 8 || t.siege || !inB(t.x, t.y, 10)) continue; const c = Math.min(3.4, 0.35 + t.people.length / 55); if (feest === 2) up(t.x, t.y - 1, (t.rad || 8) * 0.55, c * 1.5, 1.05); else if (eve && feest) up(t.x, t.y - 1, (t.rad || 8) * 0.5, c * 0.8, 1); else if (eve && HN < 23 && HN > 18 && t.feast === DN && (t.era || 0) >= 3) up(t.x, t.y - 1, 5, 0.7, 0.9); } }
  for (let i = Pijlen.length - 1; i >= 0; i--) { const q = Pijlen[i]; q.t += App.paused ? 0 : Math.min(Seen.d, dt * 2.2); if (q.t > q.up + q.l) { Pijlen.splice(i, 1); continue; } if (inB(q.x, q.y, 6)) pijlDraw(F, L, q, s); }
}
{ const f = villageDraw; villageDraw = function (B, FL, F, L, X0, X1, Y0, Y1, s, now) { f(B, FL, F, L, X0, X1, Y0, Y1, s, now); vuurDraw(F, L, X0, X1, Y0, Y1, s); }; }
