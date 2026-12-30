'use strict';
/* Pictures of the great powers: the bomb and its cloud, beams, holes, swarms, storms of sand, showers inside a circle.
   blastFx(kind, x, y, a, b) takes an effect from the queue (called by fxTake in 64_draw.js), blastDraw() paints what goes on (called at the end of buildScene in 65_scene.js).
   What stands in the world is read from S; what only the eye sees (the cloud after a blast) lives here in Blasts, in real seconds. */

const Blasts = [];                                  // {k, x, y, r, t, ...}
const calmEyes = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rgbA = (r, g, b) => ((255 << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0)) >>> 0;
/* colour of something that glows: 1 = white hot, 0.5 = orange, 0 = cold smoke */
const HEAT = [[0, 160, 153, 156], [0.10, 146, 128, 126], [0.22, 178, 104, 76], [0.40, 232, 106, 46], [0.60, 255, 160, 60], [0.80, 255, 218, 118], [1, 255, 252, 232]];
function heatRgb(h, o) { h = h < 0 ? 0 : h > 1 ? 1 : h; let k = 0; while (k < HEAT.length - 2 && HEAT[k + 1][0] < h) k++; const a = HEAT[k], b = HEAT[k + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), d = o === undefined ? 1 : o; return rgbA((a[1] + (b[1] - a[1]) * t) * d, (a[2] + (b[2] - a[2]) * t) * d, (a[3] + (b[3] - a[3]) * t) * d); }

/* ------------------------------------------------------------------ own sprites, added to the picture sheet of the artist */
{
  const f = artBeings; artBeings = add => [...f(add), () => artBlasts(add)];
}
function artBlasts(add) {
  // big billowing puffs: light grey, so that any colour can be laid over them
  const R = artRamp('#5f5a66 #857f89 #aaa5ac #cbc7ca #e6e3e2 #fbfaf6'), B = [[[36, 40, 21], [21, 34, 15], [51, 35, 16], [36, 22, 17], [28, 48, 14], [47, 49, 13]], [[34, 36, 22], [17, 42, 13], [54, 41, 14], [43, 21, 15], [25, 22, 14], [38, 51, 12]], [[40, 38, 21], [22, 40, 16], [55, 32, 13], [33, 22, 16], [50, 50, 12], [20, 26, 11]]];
  for (let v = 0; v < 3; v++) { const c = new PxCanvas(72, 66); artFoliage(c, B[v].map(b => [b[0], b[1], b[2], b[2] * 0.92, 0]), R, { field: artField(5.2, 4.6, 0.45, 101 + v), seed: v * 5 + 2, base: 2.6, kb: 2.5, kw: 0.7, kr: 0.8, rag: 0.16, hole: 0 }); add('bl_puff_' + v, c, 36, 36); }
  { const c = new PxCanvas(24, 46), S1 = artRamp('#20242c #3a414b #59626d #7f8993 #a9b2b8 #d6dcdc'); // the bomb, nose down
    c.ell(12, 27, 7, 15, (x, y, u) => S1[clamp(Math.round(3.1 - u * 2.3 - (y > 36 ? 0.8 : 0)), 0, 5)]); c.rect(5, 20, 14, 2, pxHex('#d8433b')); c.rect(6, 20, 4, 2, pxHex('#f0785a')); c.poly([[12, 14], [4, 2], [4, 11], [9, 17]], S1[2]); c.poly([[12, 14], [20, 2], [20, 11], [15, 17]], S1[1]); c.rect(11, 1, 2, 14, S1[4]); c.rect(4, 2, 16, 2, S1[3]); c.outline(0.7, 0.5); add('bl_bomb', c, 12, 43); }
  { const c = new PxCanvas(64, 64); c.ell(32, 32, 31, 31, (x, y, u, v) => { const q = Math.sqrt(u * u + v * v); return q < 0.80 ? pxHex('#07050d') : q < 0.87 ? pxHex('#2a1440') : q < 0.94 ? pxHex(u + v < 0 ? '#ffe9c0' : '#ffb56a') : pxAlpha(pxHex('#b86bff'), 110); }); add('bl_void', c, 32, 32); }
  { const c = new PxCanvas(20, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 20; x++) { const u = Math.abs(x + 0.5 - 10) / 10, w = (hash2(x, y >> 2) - 0.5) * 0.10; c.set(x, y, u + w < 0.26 ? 0xffffffff : u + w < 0.44 ? pxHex('#fff0b8') : u + w < 0.66 ? pxAlpha(pxHex('#ffb347'), 190) : pxAlpha(pxHex('#ff7a3a'), 84)); } add('bl_beam', c, 10, 63); }
  for (let v = 0; v < 2; v++) { const c = new PxCanvas(9, 7); c.map(v ? ['...y.....', '..yyy....', '.bBBBBb..', 'bBKBBBBbb', '..b..b...'] : ['.........', '..yyyy...', '.bBBBBb..', 'bBKBBBBbb', '.b..b....'], { b: pxHex('#4d5a22'), B: pxHex('#8a9a35'), y: pxHex('#d9d08a'), K: pxHex('#20160e') }, 0, 1); add('bl_bug_' + v, c, 4, 3); }
}

/* ------------------------------------------------------------------ effects from the queue */
const BLASTSND = { nuke: ['nuke', 'boom'], laser: ['laser', 'flame'], sink: ['sinkhole', 'quake'], suck: 0, zwart: ['blackhole', 'eclipse'], swarm: ['locusts', 'plague'], sand: ['sandstorm', 'wave'], freeze: ['freeze', 'eclipse'], crumble: ['crumble', 'quake'], fill: ['splash', 'splash'], rumble: ['quake', 'quake'], bombfall: ['meteor', 'meteor'], gier: ['meteor', 'meteor'], heal: ['bless', 'bless'], bless: ['bless', 'bless'], ripe: 0, wither: 0, sun: ['bless', 'bless'], cupid: ['love', 'heart'], ignite: ['flame', 'flame'], wind: ['wave', 'wave'], implode: ['boom', 'boom'], boom: ['boom', 'boom'], gold: ['gold', 'gold'], plague: ['plague', 'plague'] };
/* sound from high up is softer, but the great powers are always heard */
function blastSnd(k, x, y, loud = 1) { const L = BLASTSND[k]; if (!L || !window.Sound || !Sound.fx) return; const d = clamp(dist(x, y, View.x, View.y) / (View.h / View.s) * 0.8, 0, 1), s = clamp(View.s / 24, 0.35, 1) * loud; if (!Sound.fx(L[0], d, s) && L[1] !== L[0]) Sound.fx(L[1], d, s); }
const ring01 = (R, i, n, j = 0.2) => { const a = i / n * 6.2832 + rr(-j, j); return [Math.cos(a) * R, Math.sin(a) * R]; };
/* returns true when the effect was taken care of here */
function blastFx(k, x, y, a, b) {
  const v = View, seen = Math.abs(x - v.x) < v.w / 2 / v.s + 8 && Math.abs(y - v.y) < v.h / 2 / v.s + 14, few = v.s < 5 ? 0.6 : 1;
  switch (k) {
    case 'nuke': {
      Blasts.push({ k, x, y, r: a, t: 0, wet: b, seed: (Math.random() * 1e6) | 0, p: null }); shake = seen ? 2.4 : 0.8; flash = seen ? 1 : 0.35; Birds.length = 0; blastSnd(k, x, y, 1); for (let i = 0; i < 70 * few; i++) { const q = rr(0, 6.28), w = rr(3, 15) * a / 13; part({ x, y, vx: Math.cos(q) * w, vy: Math.sin(q) * w * 0.6, vz: rr(5, 17), g: 9, d: rr(1, 2.8), s: rr(1, 3), c: Math.random() < 0.5 ? 0xff3a8cff : 0xff2a2f3a, t: -rr(0.1, 0.4) }); }
      // the camera steps back, so that the whole cloud is in sight
      if (seen && !calmEyes && !Touch.pts.size && !App.followId) { const s1 = clamp(v.h * 0.86 / (43 * a / 13), v.min, v.s), up = 11 * a / 13; if (s1 < v.s - 0.2 || Math.abs(y - up - v.y) * v.s > v.h * 0.2) { v.fly(x - 0.5, y - up - 0.5, s1); v.f.d = 2.6; } } return true;
    }
    case 'bombfall': blastSnd(k, x, y); return true;
    case 'gier': blastSnd(k, x, y); return true;
  }
  return false;
}

/* ------------------------------------------------------------------ painting */
const PUFF = ['bl_puff_0', 'bl_puff_1', 'bl_puff_2'];
function putPuff(F, i, x, y, z, sc, tint, alpha, hot, rot) { const q = Spr[PUFF[i % 3]] || Spr.fx_smoke_1; if (q) F.add(q, x, y, z, sc, rot || 0, hot ? 2 : 0, i & 4, 0, alpha, tint, 0, 0, 0, 0, BIAS0); }
/* the whole screen white (or any colour) */
function veil(F, tint, alpha) { const v = View; if (alpha > 2 && Spr.fx_dot) F.add(Spr.fx_dot, v.x, v.y + v.h / v.s, 0, (v.w + v.h) / v.s * 32 / 2, 0, 2, 0, 0, Math.min(255, alpha) | 0, tint, 0, 0, 0, 0, BIAS0); }
/* The mushroom cloud. Puffs roll around a ring (the cap), rise in a column (the stem) and roll away over the ground (the skirt).
   Everything follows from the time since the flash, so the cloud looks the same whether you see it from above the clouds or from the next village. */
function mushroom(F, L, b) {
  const T = b.t, k = b.r / 13, e1 = (r, t) => 1 - Math.exp(-r * Math.max(0, t)), H = i => hash2(b.seed + i * 7, i * 13 + 5), gone = clamp((T - 14) / 7, 0, 1), al = 255 * (1 - gone), drift = 0.035 * T * T * k, day = 1 - Lit.night * 0.5, GLOW = 0.27;
  const zc = k * (3 + 20.5 * e1(0.40, T - 0.25)), Rc = k * (1.2 + 8.6 * e1(0.36, T - 0.7)), rc = k * (4.0 + 2.4 * e1(0.4, T)), hot = Math.exp(-Math.max(0, T - 0.4) * 0.17), roll = 7.5 * e1(0.22, T), puff = (i, x, y, z, w, h, lum, a) => putPuff(F, i, x, y, z, w / 1.9, heatRgb(h, h > GLOW ? 1 : lum), a, h > GLOW);
  L.push(b.x, b.y - zc * 0.4, 62 * k, 0, 1, 0.80, 0.52, 1.5 * Math.exp(-T * 0.42) + 0.12 * (1 - gone));
  // skirt: dust that rolls outward over the ground, far side first
  const n1 = 64, R1 = b.r * (0.72 + 1.15 * e1(0.62, T)), a1 = al * clamp(1.5 - T / 6.5, 0, 0.92); if (a1 > 3 && T > 0.15) for (const back of [1, 0]) for (let i = 0; i < n1; i++) { const a = (i + H(i) * 0.8) / n1 * 6.283, s = Math.sin(a); if ((s < 0) !== !!back) continue; const q = R1 * (0.90 + H(i + 70) * 0.20), up = 0.5 + 0.5 * Math.sin(i * 1.9 + T * 2.2); puff(i, b.x + Math.cos(a) * q, b.y + s * q * 0.74, k * (0.4 + up * 1.5 * e1(0.7, T)), k * (2.3 + 1.7 * e1(0.5, T)) * (0.75 + H(i + 140) * 0.45), b.wet ? 0 : hot * 0.5 - T * 0.05, b.wet ? day * 1.5 : day * (0.92 + up * 0.14), a1); }
  // stem: narrow in the middle, wide where it leaves the ground and where it runs into the cap
  if (T > 0.45) { const n2 = 34, Rs = k * (2.0 + 0.9 * e1(0.3, T)); for (let i = 0; i < n2; i++) { const u = ((i + 0.5) / n2 + T * 0.045) % 1, z = zc * u, w = Rs * (1 + 1.9 * Math.pow(1 - u, 6) + 0.9 * Math.pow(u, 5)), sx = Math.sin(i * 2.4 + T * 0.4) * w * 0.5; puff(i, b.x + sx + drift * u, b.y + 0.2, z, w * 1.5 * (0.85 + H(i + 230) * 0.35), hot * (0.30 + 0.45 * u + 0.12 * Math.sin(i * 3.1)) - 0.05, b.wet && u < 0.55 ? day * 1.4 : day * (0.80 + 0.2 * u + H(i + 260) * 0.08), al); } }
  // cap: a ring of rolling puffs, back half first, then the dome, then the front half; the under side keeps glowing longest
  if (!b.p) { b.p = []; for (let i = 0; i < 84; i++) b.p.push([(i + H(i + 300) * 0.9) / 84 * 6.283, H(i + 400) * 6.283, 0.72 + H(i + 500) * 0.45, i]); b.p.sort((p, q) => Math.sin(p[0]) - Math.sin(q[0])); }
  const cap = p => { const f = p[1] + roll, c = Math.cos(f), s = Math.sin(f), q = Rc + rc * 0.74 * c, h = hot * (0.80 - s * 0.36 - c * 0.12) - 0.04 - gone * 0.2; puff(p[3], b.x + Math.cos(p[0]) * q + drift, b.y + Math.sin(p[0]) * q * 0.30, zc + s * rc * 0.60, rc * p[2] * 0.92, h, day * (0.86 + s * 0.20), al); };
  if (T > 0.3) { const mid = b.p.length >> 1; for (let i = 0; i < mid; i++) cap(b.p[i]); for (let i = 0; i < 30; i++) { const a = H(i + 600) * 6.283, q = Rc * 1.0 * Math.sqrt(H(i + 640)), w = 1 - q / Math.max(0.1, Rc) * 0.7; puff(i + 1, b.x + Math.cos(a) * q + drift, b.y + Math.sin(a) * q * 0.26, zc + rc * (0.30 + w * 0.52), rc * (0.72 + H(i + 680) * 0.4), hot * (0.62 + H(i + 720) * 0.14) - 0.05, day * (0.98 + H(i + 760) * 0.12), al); } for (let i = mid; i < b.p.length; i++) cap(b.p[i]); }
  // the fireball of the first seconds, and the thin white ring of cold air around it
  if (T < 2.4) { const q = k * 9 * e1(3.4, T), g = Spr.fx_glow, a0 = 255 * clamp(1.7 - T * 0.78, 0, 1); for (let i = 0; i < 16; i++) { const a = i * 2.4, d = q * 0.5 * Math.sqrt(H(i + 800)); putPuff(F, i, b.x + Math.cos(a) * d, b.y, zc * 0.75 + Math.sin(a) * d * 0.85, q * 0.30, heatRgb(1.04 - T * 0.2 - H(i + 820) * 0.10), a0, 1); } if (g) F.add(g, b.x, b.y, zc * 0.7, q * 0.95, 0, 2, 0, 0, a0 * 0.9 | 0, rgbA(255, 236, 190), 0, 0, 0, 0, BIAS0); }
  if (T > 0.2 && T < 2.4) { const q = k * (5 + 15 * (T - 0.2)), a2 = 170 * (1 - (T - 0.2) / 2.2), p = Spr.fx_smoke_1; if (p) for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283; F.add(p, b.x + Math.cos(a) * q, b.y + Math.sin(a) * q * 0.42, k * 9, k * 3.0, 0, 2, 0, 0, a2 | 0, WHITE, 0, 0, 0, 0, BIAS0); } }
  if (!App.paused && Math.random() < 0.5 && T < 9) part({ x: b.x + rr(-3, 3) * k, y: b.y, z: rr(1, 6), vx: rr(-1, 1), vz: rr(3, 8), g: 0, d: rr(1, 2.4), s: rr(0.8, 1.8), c: 0xff4aa8ff, glow: 1 });
}
/* the front of the shock wave: a wall of dust that races over the land */
function shockRing(F, x, y, R, w, al) { const v = View, n = clamp(Math.round(R * 6.283 / (w * 0.62)), 24, 170), hw = v.w / 2 / v.s + 4, hh = v.h / 2 / v.s + 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = R + Math.sin(i * 5.1) * w * 0.35, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; if (Math.abs(X - v.x) > hw || Math.abs(Y - v.y) > hh) continue; const wet = inb(X | 0, Y | 0) && isWater(G.terr[(Y | 0) * G.W + (X | 0)]); putPuff(F, i, X, Y, 0.2 + (i % 3) * 0.4, w / 2 * (0.8 + (i * 7 % 5) * 0.12), wet ? 0xfffff6ea : i % 3 ? 0xffa9c0d2 : 0xffc6d8e6, al | 0, 0); } }

const Ashes = [];
function blastDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt) {
  const v = View, live = App.paused ? 0 : dt, box = (x, y, r) => x > X0 - r && x < X1 + r && y > Y0 - r && y < Y1 + r + 30;
  // the falling bomb and its shadow
  for (const q of S.bombs || []) { const u = clamp((S.time - q.t0) / Math.max(0.01, q.at - q.t0), 0, 1), z = 34 * (1 - u * u), p = Spr.bl_bomb, k = Math.max(1.5, 26 / s * 32 / 46); if (p) F.add(p, q.x, q.y, z, k, Math.sin(now * 5) * 0.05, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); if (Spr.shadow_2) FL.add(Spr.shadow_2, q.x, q.y, 0, (0.4 + u * 1.1) * Math.max(1, 12 / s), 0, 0, 0, 0, 60 + u * 150 | 0, WHITE, 0, 0, 0, 0, BIAS0); }
  for (const w of S.shocks || []) if (w.a < w.to && box(w.x, w.y, w.a)) { const u = (w.a - w.r) / (w.to - w.r); shockRing(F, w.x, w.y, w.a, Math.max(2.6, 8 / s) * (1.25 - u * 0.35), 215 * (1 - u * 0.8)); }
  for (let i = Blasts.length - 1; i >= 0; i--) { const b = Blasts[i]; b.t += live; if (b.t > 21) { Blasts.splice(i, 1); continue; } if (box(b.x, b.y, 30 * b.r / 13)) mushroom(F, L, b); }
  // black ash keeps falling on the sick land for years
  let ash = 0; for (const f of S.fallout || []) { const k = 1 - (S.time - f.t0) / (f.until - f.t0), d = Math.max(0, dist(f.x, f.y, v.x, v.y) - f.r); if (k > 0 && box(f.x, f.y, f.r)) { ash = Math.max(ash, (0.25 + 0.75 * k) * clamp(1 - d / 20, 0, 1)); const g = Spr.fx_glow; if (g) FL.add(g, f.x, f.y, 0, f.r * 0.62, 0, 0, 0, 0, 50 * k | 0, rgbA(96, 112, 70), 0, 0, 0, 0, BIAS0); } }
  const want = s < 3 ? 0 : Math.round(ash * 70); while (Ashes.length < want) Ashes.push({ x: rr(X0, X1), y: rr(Y0, Y1), z: rr(0, 7), p: rr(0, 6) }); if (Ashes.length > want) Ashes.length = want; for (const q of Ashes) { q.z -= live * 0.9; q.x += Math.sin(now * 0.9 + q.p) * live * 0.5; if (q.z <= 0 || q.x < X0 - 1 || q.x > X1 + 1 || q.y < Y0 - 1 || q.y > Y1 + 1) { q.x = rr(X0, X1); q.y = rr(Y0, Y1); q.z = rr(4, 7); } if (Spr.fx_dot && falloutAt(q.x, q.y) > 0) F.add(Spr.fx_dot, q.x, q.y, q.z, clamp(9 / s, 0.35, 1.7), 0, 3, 0, 0, 215, 0xff3a3438, 0, 0, 0, 0, BIAS0); }
  // the flash comes last, over everything
  for (const b of Blasts) if (b.k === 'nuke' && b.t < 1.6 && box(b.x, b.y, 60)) { const T = b.t, a = T < 0.12 ? 255 : 255 * Math.pow(clamp(1 - (T - 0.12) / 1.3, 0, 1), 1.7); veil(F, T < 0.35 ? WHITE : rgbA(255, 238, 205), a * (calmEyes ? 0.45 : 1)); }
}
