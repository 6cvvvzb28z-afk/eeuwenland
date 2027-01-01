'use strict';
/* Pictures of a fire in a town (js/45_brand.js): flames on the roofs, a plume of smoke that leans with the wind, buckets that go from hand to hand, people who run with a bucket,
   the night watch with a lantern, and the stone fronts that come afterwards. brandDraw() is called at the end of blastDraw, together with scarsDraw. */
const BrandG = { t: -9, L: [] };
function brandDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now) {
  const g = Spr.fx_glow, d = Spr.fx_dot, q0 = S.brand; if (!g || !d) return; const n = Lit.night;
  if (now - BrandG.t > 0.5 || now < BrandG.t) { BrandG.t = now; BrandG.L = S.brand && S.brand.length || S.towns.some(t => t.wacht > S.time) ? S.people.filter(p => p.g === 'blus' || p.g === 'emmer' || p.g === 'ronde') : []; }
  if (s > 5) for (const p of BrandG.L) {
    if (p.inside || p.dead || p.x < X0 - 1 || p.x > X1 + 1 || p.y < Y0 - 1 || p.y > Y1 + 2) continue; const k = p.dir < 0 ? -1 : 1;
    if (p.g === 'ronde') { const fl = 0.88 + 0.12 * Math.sin(now * 6 + p.id); if (n < 0.1) continue; F.add(Spr.bl_licht || d, p.x + k * 0.34, p.y, 0.3, clamp(12 / s, 0.9, 2), 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); F.add(g, p.x + k * 0.34, p.y, 0.4, 0.62 * fl, 0, 2, 0, 0, 150 * n | 0, 0xff78d0ff, 0, 0, 0, 0, BIAS0); if (L.length < 3500) L.push(p.x, p.y, 5, 0, 1, 0.76, 0.42, 0.5 * n * fl); continue; }
    const e = Spr[p.g === 'blus' ? 'bl_emmer_1' : 'bl_emmer_0']; if (e) B.add(e, p.x + k * 0.27, p.y + 0.01, 0.22 + 0.03 * Math.abs(Math.sin(now * 9 + p.id)), clamp(9 / s, 1, 1.5), 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 3);
  }
  if (!q0 || !q0.length) return; const wa = S.windA || 0, wk = Math.min(2.1, 0.3 + 1.6 * windNow()), wx = Math.cos(wa) * wk, wy = Math.sin(wa) * wk, Z = clamp(9 / s, 1, 2.6);
  for (const q of q0) {
    for (const id of q.b) {
      const b = S.bById.get(id); if (!b || !(b.fire > 0)) continue; const cx = b.x + b.w / 2, cy = b.y + b.h * 0.8, v = b.fire, h = i => hash2(b.id * 3 + i, i * 7 + 1); if (cx < X0 - 9 || cx > X1 + 9 || cy < Y0 - 8 || cy > Y1 + 12) continue; const fl = 0.85 + 0.15 * Math.sin(now * 11 + b.id);
      /* smoke first, then the flames in front of it */
      const m = s < 5 ? 5 : 11; for (let k = 0; k < m; k++) { const u = (now * 0.10 * (0.8 + h(k) * 0.4) + k / m + h(9)) % 1, t = 28 + 46 * u; putPuff(F, k + b.id, cx + (h(k + 20) - 0.5) * b.w * 0.6 + wx * u * u * 8 + Math.sin(now + k) * 0.15, cy + wy * u * u * 3, 1.7 + u * 6.2, (0.34 + u * 1.5) * (0.7 + v * 0.5) * (s < 5 ? 1.5 : 1), rgbA(t + 6, t, t + 2), 205 * Math.sqrt(v) * Math.min(1, u * 7) * (1 - u) * lerp(1, 0.6, clamp((s - 16) / 14, 0, 1)), 0); }
      F.add(g, cx, cy, 0.9, (0.75 + v * 0.65) * fl, 0, 2, 0, 0, (60 + 120 * v) | 0, 0xff2c8cff, 0, 0, 0, 0, BIAS0); if (L.length < 3400) L.push(cx, cy - 0.6, 4.5 + 5 * v, 0, 1, 0.52, 0.2, 0.42 * v * fl);
      for (let k = 0, e = Math.ceil(v * (s < 5 ? 3 : 6)); k < e; k++) { const p = sp2('fx_flame_', ((now * 10 + k * 3 + b.id) | 0) % 4 + ''), x = b.x + 0.25 + h(k + 40) * (b.w - 0.5), z = 0.5 + h(k + 60) * (1.5 + v * 0.8); if (p) F.add(p, x, cy, z, (0.85 + v * 0.95) * (0.75 + h(k + 80) * 0.5) * Z * fl, (h(k + 90) - 0.5) * 0.25 + wx * 0.12, 2, h(k) > 0.5, 0, 246, WHITE, 0, 0, 0, 0, BIAS0); }
      if (s > 6) for (let k = 0, e = Math.ceil(v * 9); k < e; k++) { const u = (now * (0.34 + h(k + 100) * 0.3) + h(k + 120)) % 1; F.add(d, cx + (h(k + 130) - 0.5) * b.w + wx * u * u * 3.4 + Math.sin(now * 3 + k) * 0.12, cy + wy * u * u, 1.4 + u * 4.4, clamp(15 / s, 0.7, 2) * (1.1 - u * 0.5), 0, 2, 0, 0, 255 * (1 - u) | 0, u < 0.4 ? 0xff9ae6ff : 0xff3a96ff, 0, 0, 0, 0, BIAS0); }
    }
    /* the line: full buckets go to the fire, empty ones come back */
    if (s > 4.5) for (const l of q.L || []) { if (!l.on) continue; const N = l.p.length - 1; if (N < 1) continue; for (let k = 0, m = Math.max(2, Math.ceil(N * 0.62)); k < m * 2; k++) { const back = k >= m, u = ((S.time * (back ? 1.25 : 1.05) + (k % m) * N / m) % N + N) % N, a = back ? N - u : u, i = Math.min(N - 1, a | 0), f = a - i, A = l.p[i], C = l.p[i + 1], x = lerp(A % G.W, C % G.W, f) + 0.5, y = lerp((A / G.W) | 0, (C / G.W) | 0, f) + 0.5; if (x < X0 || x > X1 || y < Y0 || y > Y1 + 1) continue; const e = Spr[back ? 'bl_emmer_0' : 'bl_emmer_1']; if (e) F.add(e, x, y + (back ? 0.06 : 0.02), (back ? 0.2 : 0.36) + 0.10 * Math.sin(f * Math.PI), clamp(9 / s, 1, 1.5), 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); } }
  }
}
{ const f = scarsDraw; scarsDraw = function (B, FL, F, L, X0, X1, Y0, Y1, s, now) { f(B, FL, F, L, X0, X1, Y0, Y1, s, now); brandDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now); }; }
/* houses of stone: in a row the brick fronts, standing alone the stepped gables */
const STEENRIJ = { v: ['2_2', 'd_6', '2_2', 'd_7', '3_1'], rijk: ['2_2', 'd_7', 'd_6'], w: ['zw_1'], o: ['zo_1'], l: ['h2_1'], r: ['h2_0'] }, SnB = [0, 1].map(v => ({ type: 'house', race: 0, tier: 4, id: v, v, ry: '' }));
{ const f = rijName; rijName = function (b) { if (!b.sn) return f(b); const L = STEENRIJ[b.ry]; if (!L) return f(b); const n = L[((b.x >> 1) + (b.y >> 1)) % (b.ry === 'v' ? 4 : L.length)]; return rijPic(b.race, n) ? n : f(b); }; }
{ const f = bSprite; bSprite = function (b) { return b.sn && b.type === 'house' && !b.ry && b.race === 0 && b.tier === 2 ? f(SnB[b.v & 1]) : f(b); }; }
