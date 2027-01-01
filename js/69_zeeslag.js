'use strict';
/* Battles at sea on the screen (skipper Sietske): what flies through the air, fire on deck, bees, swimmers, and what is left of a ship. What happens is in 37_zeeslag.js; ships that lean over and go down are drawn by
   69_ships.js. Only Math.random here, never rnd. */

/* somebody in the water: only his head and arms, in a ring of foam; WET is how many pixels of him are under water, per people */
const WET = [14, 16, 9, 15, 7];
function swimmer(p, B, F, now, s) {
  const q = sp2('p_' + RK[p.race] + (p.male ? '_m' : '_f') + (p.id & 1 ? 'b_' : '_'), (now * 2.2 + p.id) % 1 < 0.5 ? 'd0' : 'a0'), C = lookOf(p); if (!q) return; const wet = WET[p.race] || 14, bob = Math.sin(now * 3 + p.id) * 0.05; B.add(q, p.x, p.y, -wet / 32 + bob, 0.98, Math.sin(now * 2 + p.id) * 0.12, 17, p.dir < 0, 0, 255, C.a, C.b, C.c, C.d, clamp(((q[3] - q[5]) + wet - bob * 32) / q[3] * 255, 1, 255) | 0, BIAS0);
  const r = Spr.fx_ring; if (r && s > 7) Bf.flat.add(r, p.x, p.y + 0.02, 0, 0.42 + 0.12 * ((now * 1.3 + p.id * 0.3) % 1), 0, 2, 0, 0, 130 * (1 - (now * 1.3 + p.id * 0.3) % 1) + 40 | 0, 0xfffff4e8, 0, 0, 0, 0, BIAS0); if (s > 9 && Math.random() < 0.05) part({ n: 'fx_drop', m: 0, x: p.x + rr(-0.3, 0.3), y: p.y, z: 0.1, vx: rr(-0.5, 0.5), vz: rr(0.6, 1.4), g: 6, d: rr(0.25, 0.45), s: 0.55 });
}
{ const f = personSprites; personSprites = function (p, B, F, now, s) { if (p.trip && p.trip.k === 'zwem') return swimmer(p, B, F, now, s); return f(p, B, F, now, s); }; }

/* called for every frame by shipsDraw (69_ships.js) */
const SHOTPIC = { kogel: ['t_kogel', 1, 'rock_0', 0.42], korf: ['t_bijenkorf', 1, 't_korf', 1.05] };      /* picture and size, and what to use as long as that is not there */
function seaDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt) {
  const seen = (x, y) => x > X0 - 4 && x < X1 + 4 && y > Y0 - 2 && y < Y1 + 6;
  if (S.wrecks) for (const w of S.wrecks) if (seen(w.x, w.y)) wreckDraw(w, B, FL, s, now);
  for (const b of S.boats) { if (b.fire > 0 && seen(b.x, b.y)) burning(b, F, L, s, now, dt); if (b.bees > S.time && s > 8 && seen(b.x, b.y)) for (let k = 0; k < 7; k++) { const u = now * 5 + k * 2.1, d = Spr.fx_dot; if (d) F.add(d, b.x + Math.cos(u + k) * 0.9, b.y, 0.9 + Math.sin(u * 1.3 + k) * 0.45, 0.3, 0, 3, 0, 0, 255, k & 1 ? 0xff30c8ff : 0xff203040, 0, 0, 0, 0, BIAS0 + 12); } }
  if (S.seabat) for (const b of S.seabat) {
    if (!seen(b.x, b.y) && !seen(b.x + 9, b.y) && !seen(b.x - 9, b.y)) continue; let n = 0; for (const q of b.sd) for (const id of q.sh) { const c = boatOf(id); if (c && !c.sink) n += c.crew.length; } if (b.ph === 1 || b.ph === 2) SHOW.battle = (SHOW.battle || 0) + Math.min(30, n);
    const sg = Spr.bub_fight; if (sg && b.ph === 2) F.add(sg, b.mx || b.x, b.my || b.y, 5 + Math.abs(Math.sin(now * 5)) * 0.25, Math.max(1.2, 46 / s), 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0);
    for (const q of b.sh) { const P = SHOTPIC[q.k], own = P && Spr[P[0]], z = own || P && Spr[P[2]], u = (S.time - q.t0) / Math.max(0.05, q.t1 - q.t0); if (!z || u < 0 || u > 1) continue; const c = boatOf(q.i), g = c && (shipPics(c.r, 'oorlog') || {}).wapen, x0 = g ? q.x + g[0] / 32 * (q.u > q.x ? 1 : -1) : q.x, z0 = g ? g[1] / 32 : 0.7;
      if (q.k === 'kogel' && u < 0.12 && s > 6) { const fl = Spr.fx_flame_0; if (fl) F.add(fl, x0, q.y, z0 - 0.2, 0.9, q.u > q.x ? 1.5 : -1.5, 2, 0, 0, 230, 0xff9fdcff, 0, 0, 0, 0, BIAS0 + 10); if (!App.paused && Math.random() < dt * 40) part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, x: x0, y: q.y, z: z0, vz: rr(0.2, 0.6), vx: rr(-0.2, 0.2), d: rr(0.8, 1.6), s: 0.5, s1: rr(1.1, 1.8), a: 0.7 }); }
      B.add(z, lerp(x0, q.u, u), lerp(q.y, q.v, u), lerp(z0, 0.5, u) + 5.2 * u * (1 - u) * Math.min(1, Math.abs(q.u - q.x) / 7), own ? P[1] : P[3], now * 9, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 10); }
  }
}
/* flames along the deck, black smoke, and light on the water */
function burning(b, F, L, s, now, dt) {
  const n = 1 + Math.round(b.fire * 4), deep = b.sink ? clamp((S.time - b.sink) / 9, 0, 1) : 0; for (let k = 0; k < n; k++) { const fl = Spr['fx_flame_' + ((now * 9 + k * 1.7 + b.id | 0) & 3)], u = (hash2(b.id, k + 3) - 0.5) * 1.7; if (fl) F.add(fl, b.x + u, b.y, 0.34 + hash2(b.id, k + 9) * 0.5 - deep * 1.6, 0.7 + b.fire * 0.8, 0, 2, 0, 0, 255 * (1 - deep) | 0, 0xff9fdcff, 0, 0, 0, 0, BIAS0 + 9); }
  if (L.length < 1500) L.push(b.x, b.y - 0.4, 3 + b.fire * 4, 0, 1, 0.62, 0.26, (0.14 + Lit.night * 0.6) * b.fire + 0.05 * Math.sin(now * 11 + b.id)); if (!App.paused && Math.random() < dt * (3 + b.fire * 9)) part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, c: 0xff30343a, x: b.x + rr(-0.7, 0.7), y: b.y, z: 0.9, vz: rr(0.7, 1.4), vx: rr(0.1, 0.5), d: rr(1.4, 2.6), s: 0.6, s1: rr(1.4, 2.4), a: 0.55 });
}
/* planks and barrels drift about for a day; the mast looks out of shallow water for years, and the hull lies on the bottom */
function wreckDraw(w, B, FL, s, now) {
  const t = S.time - w.t, y1 = t / YEAR, odd = w.t % 2 < 1; if (y1 > 14 || s < 4) return; const fade = clamp((14 - y1) / 2, 0, 1) * clamp((t - 7) / 3, 0, 1);
  /* in shallow water she lies there for years, and rots; on the bottom of the deep sea there is only a shadow */
  if (w.m && fade) { const p = Spr['wrak_' + w.r + (y1 > 4 ? '_1' : '_0')] || Spr['wrak_' + w.r + '_0']; if (p) B.add(p, w.x, w.y, Math.sin(now * 0.7 + w.t) * 0.012, 1, 0, 0, odd, 0, 255 * fade | 0, WHITE, 0, 0, 0, 0, BIAS0); }
  else if (fade && y1 < 6) { const h = Spr['schip_' + w.r + '_0']; if (h) FL.add(h, w.x, w.y + 0.7, 0, 0.95, odd ? 0.35 : -0.35, 0, odd, 0, 34 * fade | 0, 0xff8a6a3a, 0, 0, 0, 0, BIAS0); }
  /* planks and casks float around for a day */
  if (t < DAY * 1.2 && s > 6) for (let k = 0; k < 6; k++) { const p = Spr['wrakhout_' + k % 3], a = hash2(w.x * 10 | 0, k) * 6.283, d = 0.7 + Math.min(2.8, t * 0.09) * (0.4 + hash2(k, w.y * 10 | 0) * 0.6), x = w.x + Math.cos(a) * d, y = w.y + 0.3 + Math.sin(a) * d * 0.6 + Math.sin(now * 1.6 + k * 2) * 0.03; if (p && shipWater((y | 0) * G.W + (x | 0))) FL.add(p, x, y, 0, 0.9, Math.sin(now * 0.6 + k * 1.7) * 0.18, 0, k & 1, 0, 255 * clamp((DAY * 1.2 - t) / 12, 0, 1) | 0, WHITE, 0, 0, 0, 0, BIAS0); }
}
/* the name of the battle on the map */
{ const f = warLabels; warLabels = function (put, v, s) { f(put, v, s); if (typeof oceanLabels === 'function') oceanLabels(put, s); if (S.seabat && s <= 30) for (const b of S.seabat) put('v' + b.id, b.mx ? { x: b.mx, y: b.my } : b, 0, [z => -7.6 * z, z => 6.8 * z], b.name, 'tn cap', '#c0392b'); }; }
