'use strict';
/* Pictures of what a great bomb leaves behind (js/45_wrath2.js): the ground that glows at night, toadstools as high as a house, purple plants, black rain clouds that travel with the wind,
   a ghostly northern light above the crater, animals and hair with a strange light, the candles of the silent day, and the name of the place on the map. scarsDraw() is called at the end of blastDraw. */
POSE[A.VAL] = ['z0', 'z0', 1, '']; POSE[A.WIJS] = ['d0', 'a0', 0.9, ''];
/* colours of changed animals (0xAABBGGRR): violet, green, light blue, pink */
const MUTC = [0, 0xffffa0d0, 0xff96ffa0, 0xffffe88c, 0xffd8a0ff], Tint = { T: null, c: 0, add(s, x, y, z, a, b, c, d, e, f, g, h, i, j, k, m) { this.T.add(s, x, y, z, a, b, c, d, e, f, g === WHITE ? Tint.c : g, h, i, j, k, m); } }, TintB = Object.create(Tint), TintF = Object.create(Tint), TintL = Object.create(Tint);
{ const f = faunaOne; faunaOne = function (a, B, FL, F, s, now, asc) {
  if (!a.mut) return f(a, B, FL, F, s, now, asc); Tint.c = MUTC[a.mut] || WHITE; TintB.T = B; TintF.T = F; TintL.T = FL; f(a, TintB, TintL, TintF, s, now, asc * (a.big || 1)); const g = Spr.fx_glow, n = Lit.night; if (!g || a.st === 3) return; const z = a._s && a._s.fly ? birdZ(a) : 0, r = (a.big || 1) * 0.42; FL.add(g, a.x, a.y - 0.1, z, r * (1.3 + 0.2 * Math.sin(now * 2 + a.id)), 0, 2, 0, 0, 40 + 90 * n | 0, Tint.c, 0, 0, 0, 0, BIAS0); if (n > 0.3 && Bf.lights.length < 3600) Bf.lights.push(a.x, a.y - 0.4 - z, 1.8 + r * 2, 0, (Tint.c & 255) / 255 * 0.8, (Tint.c >> 8 & 255) / 255 * 0.8, (Tint.c >> 16 & 255) / 255 * 0.8, 0.30 * n);
}; }
/* hair that gives light */
const HairG = { t: -9, L: [] }; { const f = lookOf; lookOf = function (p) { const L = f(p); return p.glow > S.time ? L.gl || (L.gl = Object.assign({}, L, { b: 0xffb4ff8a, hex: [L.hex[0], '#8affb4', L.hex[2], L.hex[3]] })) : L; }; }
/* the name of the place */
{ const f = warLabels; warLabels = function (put, v, s) { f(put, v, s); if (s > 2 && s < 30) for (const w of S.scars || []) if (w.n) put('g' + w.id, w, 0, [0, 26, -26, 52], cap1(w.n), 'tn', w.st === 9 ? '#4f9a4a' : '#8a5ac4'); if (s > 4) for (const m of S.marks || []) if (m.n && (m.k === 'kloof' ? s < 26 : s > 10)) put('m' + m.id, m, m.k === 'kloof' ? 0 : 1.4, [0, 26, -26, 52], cap1(m.n), 'tn', m.k === 'kloof' ? '#8a6a48' : '#3f78b8'); }; }

function scarsDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now) {
  const n = Lit.night, g = Spr.fx_glow, d = Spr.fx_dot, inn = (x, y, r) => x > X0 - r && x < X1 + r && y > Y0 - r && y < Y1 + r + 6; if (!g || !d) return;
  // giant toadstools and crooked plants: they come up, stand for years and shrink away
  if (s > 2.4) for (const m of S.mad || []) {
    if (!inn(m.x, m.y, 3)) continue; const e = clamp((S.time - m.t) / (YEAR * 0.7), 0.1, 1) * clamp((m.until - S.time) / (YEAR * 1.2), 0, 1), nm = 'bl_' + m.k + '_' + m.v, q = Spr[nm], h = hash2(m.x * 9 | 0, m.y * 7 | 0), sc = m.s * (m.k === 'zwam' ? 1.0 : m.k === 'krom' ? 1.15 : 0.95) * (0.25 + 0.75 * e) * clamp(7 / s, 1, 1.6), sw = m.k === 'krom' ? 16 : m.k === 'zwam' ? 3 : 0; if (!q || e < 0.02) continue;
    if (Spr.shadow_2) FL.add(Spr.shadow_2, m.x + 0.1, m.y + 0.04, 0, sc * (m.k === 'zwam' ? 0.9 : 0.62), 0, 0, 0, 0, 120, WHITE, 0, 0, 0, 0, BIAS0); B.add(q, m.x, m.y, 0, sc, 0, 0, h > 0.5, sw, 255, WHITE, 0, 0, 0, 0, BIAS0);
    if (n > 0.12) { const w = Spr[nm + '_g'], pu = 0.72 + 0.28 * Math.sin(now * (0.7 + h) + h * 20), c = m.k === 'zwam' ? m.v === 1 ? 0xffa0f2ff : 0xffd8ffc8 : m.k === 'krom' ? 0xff9affd8 : 0xffb0ffe0; if (w) F.add(w, m.x, m.y, 0, sc, 0, 2, h > 0.5, sw, 255 * n * pu | 0, WHITE, 0, 0, 0, 0, BIAS0); F.add(g, m.x, m.y, sc * (m.k === 'zwam' ? 1.5 : 0.8), sc * 0.85, 0, 2, 0, 0, 74 * n * pu | 0, c, 0, 0, 0, 0, BIAS0); if (L.length < 3600) L.push(m.x, m.y - sc, 2.4 + sc * 1.4, 0, 0.5, 1, 0.75, 0.32 * n * pu); }
  }
  for (const f of S.fallout || []) {
    if (!inn(f.x, f.y, f.r)) continue; const k = falloutPower(f); if (k < 0.03) continue;
    /* the ground itself glows in the dark, in veins and spots. The spots lie on a grid of the land, so that they stay in place when the view moves; far out there are fewer and larger ones */
    if (n > 0.15) {
      const e = s > 13 ? 1.7 : s > 8 ? 2.4 : s > 5 ? 3.5 : 5.2, x0 = Math.floor(Math.max(X0 - 2, f.x - f.r) / e), x1 = Math.ceil(Math.min(X1 + 2, f.x + f.r) / e), y0 = Math.floor(Math.max(Y0 - 2, f.y - f.r) / e), y1 = Math.ceil(Math.min(Y1 + 4, f.y + f.r) / e), z = f.id % 97, ds = clamp(9 / s, 0.45, 2);
      for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) {
        const h = hash2(a * 3 + 1, b * 5 + z); if (h < 0.36) continue; const x = (a + hash2(a + 9, b + z)) * e, y = (b + hash2(a + z, b + 5)) * e, q = Math.hypot(x - f.x, y - f.y); if (q > f.r || !inb(x | 0, y | 0)) continue; const j = (y | 0) * G.W + (x | 0); if (isWater(G.terr[j]) || G.bld[j] || G.road[j]) continue;
        const v = Math.min(1, falloutHere(f, q, k) * (h - 0.16) * 1.5); if (v < 0.05) continue; const pu = 0.7 + 0.3 * Math.sin(now * 0.9 + h * 50), c = h > 0.965 ? 0xffe890d0 : h > 0.90 ? 0xffe8e07c : h > 0.62 ? 0xff72f496 : 0xff5ce0b0, al = 255 * n * v * pu;
        FL.add(g, x, y, 0, e * (0.34 + 0.22 * h), 0, 2, 0, 0, al * 0.42 | 0, c, 0, 0, 0, 0, BIAS0); FL.add(g, x, y, 0, e * 0.15, 0, 2, 0, 0, al * 0.62 | 0, c, 0, 0, 0, 0, BIAS0); if (L.length < 3400 && (a + b) % 3 === 0) L.push(x, y, e * 1.9, 0, (c & 255) / 255 * 0.8, (c >> 8 & 255) / 255 * 0.8, (c >> 16 & 255) / 255 * 0.8, 0.34 * n * v * pu);
        if (s > 6) for (let i = 0; i < 4; i++) { const w = hash2(a * 7 + i, b * 3 + z) * 6.283, r = e * (0.12 + 0.42 * hash2(b + i, a + 3)); FL.add(d, x + Math.cos(w) * r, y + Math.sin(w) * r * 0.8, 0, ds * (0.7 + 0.5 * hash2(i, a + b)), 0, 2, 0, 0, al * 0.85 | 0, c, 0, 0, 0, 0, BIAS0); }
        if (h > 0.78 && s > 5) { const u = (now * 0.13 + h * 31) % 1; F.add(d, x + Math.sin(now * 0.6 + h * 60) * 0.45, y, 0.15 + u * 2.1, clamp(14 / s, 0.7, 2.4), 0, 3, 0, 0, 230 * n * v * Math.min(1, u * 6) * (1 - u) | 0, 0xffc0ffd0, 0, 0, 0, 0, BIAS0); }
      }
    }
    /* a ghostly northern light above the hole: curtains of light that wave slowly */
    if (f.c > 7 && n > 0.2 && Spr.bl_noord) {
      const A = air(F, liftAt(f.x, f.y)), near1 = clamp(1.7 - s / 17, 0.22, 1), H = clamp(f.c * 0.17, 1.6, 5.2), N = 34;
      for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) {
        const u = i / (N - 1) * 2 - 1, w = Math.sin(u * 3.1 + now * 0.16 + r * 2.1) + 0.45 * Math.sin(u * 7.3 - now * 0.27 + r), fold = 0.5 + 0.5 * Math.sin(u * 13 + now * 0.42 + r * 1.7 + w * 1.6), al = 150 * k * near1 * clamp((n - 0.2) * 1.5, 0, 1) * (0.25 + 0.75 * fold) * (1 - Math.pow(Math.abs(u), 3)) * (0.62 + 0.38 * Math.sin(now * 0.21 + r * 2 + f.id)); if (al < 3) continue;
        const x = f.x + u * f.c * 1.05, y = f.y + (r - 1) * f.c * 0.26 + w * f.c * 0.11, z = 1.4 + r * 0.8; A.add(Spr.bl_noord, x, y, z, H * (0.85 + 0.3 * fold), 0, 2, 0, 0, al * 0.62 | 0, r === 1 ? 0xffd8f078 : 0xff9cf48a, 0, 0, 0, 0, BIAS0); A.add(Spr.bl_noord, x, y, z + H * 0.9, H * 1.05, 0, 2, 0, 0, al * 0.34 | 0, r === 2 ? 0xffe888f0 : 0xfff09ab8, 0, 0, 0, 0, BIAS0);
      }
    }
  }
  // black clouds that travel with the wind, and the rain under them
  for (const w of S.drift || []) if (S.time > w.t0 && inn(w.x, w.y, w.r + 3)) {
    const on = clamp(Math.min((S.time - w.t0) / 12, (w.until - S.time) / 14), 0, 1), z0 = clamp(150 / s, 5, 13), near1 = clamp((s - 13) / 17, 0, 1), m = Math.max(5, Math.round(w.r * 0.95)), H = (i, j) => hash2(i * 31 + (w.t0 | 0), j * 17 + 3); FL.add(g, w.x, w.y, 0, w.r * 0.6, 0, 0, 0, 0, 190 * on | 0, rgbA(12, 8, 18), 0, 0, 0, 0, BIAS0);
    for (let i = 0, e = clamp(w.r * w.r * (s < 5 ? 1 : 2.4), 40, 330); i < e; i++) { const c = now * 1.9 * (0.85 + H(i, 1) * 0.3) + H(i, 2), j = Math.floor(c), u = c - j, a = H(i, j % 97 + 3) * 6.283, q = Math.sqrt(H(i, j % 89 + 7)) * w.r, x = w.x + Math.cos(a) * q, y = w.y + Math.sin(a) * q, D = Spr['fx_rain_' + i % 3] || Spr.fx_drop; if (D && inn(x, y, 1)) F.add(D, x, y, z0 * (1 - u), clamp((D === Spr.fx_drop ? 9 : 17 + i % 5 * 3) / D[3] * 32 / s, 0.2, 9), 0, 0, 0, 0, 235 * on | 0, 0xff1c141c, 0, 0, 0, 0, BIAS0); }
    for (let i = 0; i < m; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / m) * w.r * 0.82, c = Spr['fx_cloud_' + i % 3]; if (c) F.add(c, w.x + Math.cos(a) * q + Math.sin(now * 0.3 + i) * 0.3, w.y + Math.sin(a) * q * 0.72, z0 + 0.6 + H(i, 9) * 1.4, clamp(w.r * 0.17, 0.5, 2) * (0.85 + H(i, 5) * 0.4), 0, 0, i & 1, 0, lerp(238, 78, near1) * on | 0, i % 3 ? 0xff4e4248 : 0xff665a62, 0, 0, 0, 0, BIAS0); }
  }
  // the lights of the silent day
  for (const w of S.vigil || []) if (inn(w.x, w.y, 8)) for (const id of w.ids) { const p = S.pById.get(id); if (!p || p.inside || p.g !== 'stil') continue; const fl = 0.86 + 0.14 * Math.sin(now * 7 + p.id), q = Spr.bl_licht, x = p.x + (p.dir < 0 ? -0.3 : 0.3), y = p.y + 0.02; if (q && s > 4) F.add(q, x, y, 0.34, clamp(12 / s, 0.8, 2), 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); F.add(g, x, y, 0.4, clamp(7 / s, 0.42, 1.4) * fl, 0, 2, 0, 0, 150, 0xff6ac8ff, 0, 0, 0, 0, BIAS0); if (L.length < 3600) L.push(x, y - 0.3, 2.4, 0, 1, 0.72, 0.36, 0.24 * fl); }
  // hair that gives light
  if (now - HairG.t > 1.5 || now < HairG.t) { HairG.t = now; HairG.L = S.people.filter(p => p.glow > S.time); } if (s > 5) for (const p of HairG.L) { if (p.inside || p.dead || !inn(p.x, p.y, 1)) continue; const h = isAdult(p) ? 0.9 : 0.62, pu = 0.8 + 0.2 * Math.sin(now * 1.6 + p.id); F.add(g, p.x, p.y, h, 0.3, 0, 2, 0, 0, (60 + 120 * n) * pu | 0, 0xffa8ff90, 0, 0, 0, 0, BIAS0); if (n > 0.2 && L.length < 3600) L.push(p.x, p.y - h, 2.4, 0, 0.45, 1, 0.6, 0.4 * n * pu); }
  // what a flood, a quake and a volcano left behind (45_traces.js): the ship in the meadows, the post with the stripe, the warm bath
  for (const m of S.marks || []) {
    if (m.k === 'kloof' || !inn(m.x, m.y, 5)) continue; const i = clampY(m.y) * G.W + clampX(m.x); if (isWater(G.terr[i]) !== (m.k === 'bad') || G.bld[i]) continue;
    if (m.k === 'schip') {
      if (Spr.shadow_2) FL.add(Spr.shadow_2, m.x, m.y + 0.05, 0, 2.1 * shipSize(s, m.v === 'visser'), 0, 0, 0, 0, 170, WHITE, 0, 0, 0, 0, BIAS0); shipOne({ id: m.id, k: m.v, r: m.r, realm: m.realm, x: m.x, y: m.y, dir: m.dir, dry: 1, go: 0, crew: [] }, B, F, L, s, now, 0); if (!m.st) continue;
      if (n > 0.15) { const fl = 0.85 + 0.15 * Math.sin(now * 5 + m.id); F.add(g, m.x + m.dir * 0.35, m.y, 0.75, 0.32 * fl, 0, 2, 0, 0, 230 * n | 0, 0xff70c8ff, 0, 0, 0, 0, BIAS0); if (L.length < 3400) L.push(m.x, m.y, 3.4, 0, 1, 0.7, 0.36, 0.4 * n * fl); }
      if (s > 5) for (let k = 0; k < 4; k++) { const u = (now * 0.16 + k / 4 + m.id * 0.37) % 1; putPuff(F, k, m.x - m.dir * 0.3 + u * u * 0.7, m.y, 1.5 + u * 2.4, 0.12 + u * 0.34, 0xffd8d0cc, 120 * Math.min(1, u * 5) * (1 - u), 0); }
    } else if (m.k === 'paal') { const q = Spr.bl_paal; if (q && s > 5) B.add(q, m.x, m.y, 0, clamp(9 / s, 1, 1.6), 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); }
    else { FL.add(g, m.x, m.y, 0, 0.95, 0, 2, 0, 0, 165 - 40 * n | 0, 0xffdcf08a, 0, 0, 0, 0, BIAS0); if (L.length < 3400) L.push(m.x, m.y, 3.2, 0, 0.5, 0.95, 0.85, 0.22 * n); const c = clamp((S.frost || 0), 0, 1), k1 = s < 5 ? 6 : 17; for (let k = 0; k < k1; k++) { const u = (now * 0.13 * (0.8 + hash2(k, m.id & 63) * 0.5) + k / k1) % 1, a = k * 2.4; putPuff(F, k, m.x + Math.cos(a) * (0.3 + k % 4 * 0.35) + Math.sin(now * 0.5 + k) * 0.2, m.y + Math.sin(a) * (0.2 + k % 4 * 0.3), 0.1 + u * (1.7 + c), (0.26 + u * 0.55) * clamp(8 / s, 1, 2), WHITE, (175 + 60 * c) * Math.min(1, u * 4) * (1 - u), n > 0.5 ? 1 : 0); } }
  }
  // who stares at the sky with an open mouth
  if (s > 7.5 && (S.awe && S.awe.length || Blasts.some(b => b.k === 'nuke' || b.k === 'tsaar') || (S.bombs || []).length)) { const q = Spr.bub_wow; let c = 0; if (q) for (const p of S.people) { if (p.g !== 'kijkop' || p.inside || p.path || !inn(p.x, p.y, 0)) continue; if (c++ > 90) break; if (hash2(p.id, 7) < 0.7) F.add(q, p.x + 0.1, p.y, isAdult(p) ? 0.98 : 0.74, clamp(25 / s, 0.62, 1.2), 0, 2, 0, 0, 250, WHITE, 0, 0, 0, 0, BIAS0); } }
}
