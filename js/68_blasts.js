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
/* the sound of an effect, and what to play when the sound file does not know it */
const BLASTSND = { nuke: ['nuke', 'boom'], nukefall: ['nukefall', 'meteor'], laser: ['laser', 'flame'], blackhole: ['blackhole', 'eclipse'], sinkhole: ['sinkhole', 'quake'], locusts: ['locusts', 'plague'], sandstorm: ['sandstorm', 'wave'], crumble: ['crumble', 'quake'], quake: ['quake'], gier: ['meteor'], heal: ['bless'], bless: ['bless'], sun: ['bless'], cupid: ['love', 'heart'], ignite: ['flame'], wind: ['wave'], implode: ['boom'], boom: ['boom'], boomklein: ['boomje'], gold: ['gold'], plague: ['plague'], mark: ['drop'] };
/* from high up everything is softer, but the great powers are always heard */
function blastSnd(k, x, y, loud = 1) { const L = BLASTSND[k]; if (!L || !window.Sound || !Sound.fx) return; const d = clamp(dist(x, y, View.x, View.y) / (View.h / View.s) * 0.8, 0, 1), s = clamp(View.s / 24, 0.35, 1) * loud; if (!Sound.fx(L[0], d, s) && L[1]) Sound.fx(L[1], d, s); }
/* the beam that is on right now (Eye.on = seconds left) and the furrow that still glows behind it */
const Eye = { x: 0, y: 0, w: 1, on: 0, x0: 0, snd: -9, bug: -9, sand: -9 }, Embers = [], now3 = () => performance.now() / 1000;
/* a point somewhere in a circle, seen a little from the side */
const inDisc = (r, q = 1) => { const a = rr(0, 6.283), w = Math.sqrt(Math.random()) * r; return [Math.cos(a) * w, Math.sin(a) * w * q]; };
const many = (n, f) => { n = Math.round(n * (View.s < 5 ? 0.65 : 1)); for (let i = 0; i < n; i++) f(i, n); };
/* returns true when the effect was taken care of here */
function blastFx(k, x, y, a, b) {
  const v = View, seen = Math.abs(x - v.x) < v.w / 2 / v.s + 8 + (+a || 0) && Math.abs(y - v.y) < v.h / 2 / v.s + 14 + (+a || 0), R = +a || 1, Z = clamp(32 / v.s, 1, 8), Y1 = clamp(17 / v.s, 1, 6), P = part;      // seen from high up everything is drawn larger: Z for sparks and coins, Y1 for smoke and flames
  switch (k) {
    case 'nuke': {
      Blasts.push({ k, x, y, r: R, t: 0, wet: b, seed: (Math.random() * 1e6) | 0, p: null }); shake = seen ? 2.4 : 0.8; flash = seen ? 1 : 0.35; Birds.length = 0; blastSnd(k, x, y); many(70, () => { const q = rr(0, 6.28), w = rr(3, 15) * R / 13; P({ x, y, vx: Math.cos(q) * w, vy: Math.sin(q) * w * 0.6, vz: rr(5, 17), g: 9, d: rr(1, 2.8), s: rr(1, 3), c: Math.random() < 0.5 ? 0xff3a8cff : 0xff2a2f3a, t: -rr(0.3, 0.6) }); });
      // the camera steps back, so that the whole cloud is in sight
      if (seen && !calmEyes && !App.paused && !Touch.pts.size && !App.followId) { const s1 = clamp(v.h * 0.86 / (43 * R / 13), v.min, v.s), up = 11 * R / 13; if (s1 < v.s - 0.2 || Math.abs(y - up - v.y) * v.s > v.h * 0.2) { v.fly(x - 0.5, y - up - 0.5, s1); v.f.d = 2.6; } } return true;
    }
    case 'nukefall': case 'gier': blastSnd(k, x, y); return true;
    case 'locusts': case 'sandstorm': return true;          // their sound goes on as long as they are in sight, see blastDraw
    case 'mark': blastSnd(k, x, y); many(8, i => P({ n: 'fx_spark', m: 2, x: x + Math.cos(i * 0.785) * 0.8, y: y + Math.sin(i * 0.785) * 0.6, z: 0.1, d: 0.6, s: 0.8 * Z })); return true;
    case 'boom': {
      if (seen) blastSnd(R > 2.4 ? 'boom' : 'boomklein', x, y); shake = Math.max(shake, seen ? 0.25 + R * 0.2 : 0.1); flash = Math.max(flash, seen ? 0.12 + R * 0.1 : 0.04); Blasts.push({ k, x, y, r: R, t: 0, wet: b, seed: (Math.random() * 1e6) | 0 });
      many(12 + R * 8, () => { const q = rr(0, 6.28), w = rr(1, 7) * (0.5 + R * 0.12); P({ x, y, vx: Math.cos(q) * w, vy: Math.sin(q) * w * 0.6, vz: rr(2, 9) * (0.6 + R * 0.09), g: 9, d: rr(0.6, 1.8), s: rr(0.6, 1.9) * Z ** 0.5, c: b ? 0xfff4e4c8 : Math.random() < 0.5 ? 0xff3a8cff : 0xff2a2f3a }); }); return true;
    }
    case 'bless': case 'hero': case 'heal': {
      blastSnd(k === 'heal' ? 'heal' : 'bless', x, y); if (k === 'hero') return false; const g = k === 'heal', c = g ? 0xffa8ffb8 : 0xff86e2ff, n = R < 5 ? 1 : R < 10 ? 3 : R < 20 ? 6 : 11;
      many(n, i => { const [dx, dy] = i ? inDisc(R * 0.85, 0.9) : [0, 0], w = clamp(R * (n > 1 ? 0.26 : 0.62), 0.9, 3.6) * clamp(9 / v.s, 1, 3); for (let z = 0; z < 9; z++) P({ n: 'bl_beam', m: 2, x: x + dx, y: y + dy, z: z * 2 * w, d: 1.7 + z * 0.04, s: w, a: 0.42, c, t: -i * 0.09 }); P({ n: 'fx_glow', m: 2, x: x + dx, y: y + dy, d: 2, s: w * 0.8, s1: w * 1.5, a: 0.75, c, t: -i * 0.09, light: [1.1, w * 3 + 4] }); });
      if (R > 1.5) many(clamp(R * 4, 14, 72), (i, m) => { const q = i / m * 6.283; P({ n: 'fx_star', m: 2, x: x + Math.cos(q) * R, y: y + Math.sin(q) * R, z: 0.1, vz: 0.25, d: 1.8, s: 0.62 * Z, t: -0.25 - (i % 5) * 0.05, c }); });
      many(clamp(20 + R * R * 0.45, 22, 130), i => { const [dx, dy] = inDisc(R); P({ n: g && i % 4 === 0 ? 'fx_heart' : i % 4 ? 'fx_spark' : 'fx_star', m: 2, x: x + dx, y: y + dy, z: rr(0, 0.6), vz: rr(0.6, 1.7), d: rr(1.2, 2.6), s: rr(0.6, 1.05) * Z, t: -rr(0, 0.8), c: g && i % 4 ? 0xffb0ffc0 : WHITE }); }); return true;
    }
    case 'ripe': many(5, i => P({ n: i ? 'fx_spark' : 'fx_star', m: 2, x: x + rr(-0.9, 0.9), y: y + rr(-0.7, 0.7), z: rr(0, 0.4), vz: rr(0.4, 1.2), d: rr(0.7, 1.5), s: rr(0.6, 1) * Z, t: -rr(0, 0.5), c: 0xff6fdcff })); return true;
    case 'wither': many(4, i => P({ n: 'fx_smoke_' + i % 3, m: 0, c: 0xff4f7090, x: x + rr(-0.8, 0.8), y: y + rr(-0.6, 0.6), vz: rr(0.2, 0.5), d: rr(0.9, 1.7), s: 0.5 * Y1, s1: 1.1 * Y1, a: 0.65 })); return true;
    case 'sun': flash = Math.max(flash, 0.35); blastSnd(k, v.x, v.y); many(40, () => { P({ n: 'fx_spark', m: 2, x: v.x + rr(-0.5, 0.5) * v.w / v.s, y: v.y + rr(-0.5, 0.5) * v.h / v.s, z: rr(0, 1), vz: 0.4, d: rr(0.8, 1.6), s: rr(0.7, 1.2) * Z, t: -rr(0, 0.7), c: 0xff8fe4ff }); }); return true;
    case 'cupid': blastSnd(k, x, y); many(clamp(8 + R * 2.6, 10, 80), () => { const [dx, dy] = inDisc(R); P({ n: 'fx_heart', m: 2, x: x + dx, y: y + dy, z: rr(0.3, 1.2), vz: rr(0.4, 1.1), vx: rr(-0.2, 0.2), d: rr(1.1, 2.2), s: rr(0.8, 1.2) * Z, t: -rr(0, 0.9) }); }); return true;
    case 'ignite': blastSnd(k, x, y); many(clamp(8 + R * 3, 8, 60), i => { const [dx, dy] = inDisc(R); P({ n: 'fx_flame_' + i % 4, m: 2, x: x + dx, y: y + dy + 0.4, d: rr(0.5, 1.1), s: rr(0.7, 1.3) * Y1, s1: 0.4, vz: 0.8, t: -rr(0, 0.4), light: i % 6 ? null : [0.7, 4] }); if (i % 3 === 0) P({ n: 'fx_smoke_1', m: 0, c: 0xff666666, x: x + dx, y: y + dy, z: 0.8, vz: 1.2, d: rr(1.2, 2.4), s: 0.6 * Y1, s1: 1.8 * Y1, a: 0.5 }); }); return true;
    case 'wind': blastSnd(k, x, y); many(24, () => P({ n: 'fx_leaf', m: 0, x: x + rr(-2, 2), y: y + rr(-1, 1), z: rr(0, 2), vx: rr(-4, 4), vz: rr(1, 5), vr: 6, d: rr(0.8, 1.6), s: 0.9 * Z })); return true;
    case 'gold': blastSnd(k, x, y); many(clamp(16 + R * R * 0.8, 20, 170), () => { const [dx, dy] = inDisc(R); P({ n: 'fx_coin', m: 0, x: x + dx, y: y + dy, z: rr(5, 11), vz: -rr(3, 5), g: 2, d: rr(1.3, 2.6), s: 0.9 * Z, vr: rr(-5, 5), t: -rr(0, 1.4), fade: 0 }); }); return true;
    case 'plague': blastSnd(k, x, y); many(clamp(18 + R * R * 0.4, 20, 120), i => { const [dx, dy] = inDisc(R); P({ n: 'bl_puff_' + i % 3, m: 0, c: i % 3 ? 0xff48d6c0 : 0xff3a7a62, x: x + dx, y: y + dy, z: 0.2, vz: rr(0.15, 0.6), vx: rr(-0.3, 0.3), d: rr(1.6, 3.4), s: 0.12 * Y1, s1: rr(0.35, 0.7) * Y1, a: 0.72, t: -rr(0, 0.7) }); }); return true;
    case 'quake': shake = seen ? 1.3 : 0.5; blastSnd(k, x, y); if (R > 1) many(clamp(R * 3, 16, 90), i => { const [dx, dy] = inDisc(R); P({ n: 'bl_puff_' + i % 3, m: 0, c: 0xff9cb4c6, x: x + dx, y: y + dy, z: 0.1, vz: rr(0.3, 0.9), d: rr(0.9, 2.2), s: 0.18 * Y1, s1: rr(0.45, 0.8) * Y1, a: 0.7, t: -rr(0, 1.6) }); }); return true;
    case 'rumble': shake = Math.max(shake, seen ? 0.9 : 0.3); many(26, i => { const q = i / 26 * 6.283, c = Math.cos(q), n = Math.sin(q); P({ n: 'bl_puff_' + i % 3, m: 0, c: 0xff8fa4b4, x: x + c * R, y: y + n * R * 0.8, vx: c * 1.4, vy: n, vz: 0.5, d: rr(1, 1.9), s: 0.35 * Y1, s1: 1.1 * Y1, a: 0.8 }); }); return true;
    case 'crumble': shake = Math.max(shake, seen ? 1 : 0.3); blastSnd(k, x, y); many(30, i => { const q = rr(0, 6.28), w = rr(0.6, 3.2); P({ x: x + rr(-1, 1), y: y - 0.5, z: rr(0.6, 2.6), vx: Math.cos(q) * w, vy: Math.abs(Math.sin(q)) * w, vz: rr(0.4, 2), g: 7, d: rr(0.9, 2), s: rr(1.2, 3) * Z ** 0.6, c: i % 3 ? 0xff6d767d : 0xff8e979c }); if (i % 2) P({ n: 'bl_puff_' + i % 3, m: 0, c: 0xffa8b0b6, x: x + rr(-R, R), y: y + rr(-R, R) * 0.6, z: rr(0, 1), vx: rr(-0.8, 0.8), vz: rr(0.3, 1), d: rr(1.6, 3.6), s: 0.5 * Y1, s1: rr(1, 1.9) * Y1, a: 0.85, t: -rr(0, 0.9) }); }); return true;
    case 'laser': {
      if (!Eye.x0 || now3() - Eye.snd > 0.2) { Eye.snd = now3(); blastSnd(k, x, y); } const px = Eye.on > 0 && b ? Eye.x : x, py = Eye.on > 0 && b ? Eye.y : y, n = Math.max(1, Math.ceil(dist(px, py, x, y) / Math.max(0.45, R * 0.4))); for (let i = 1; i <= n; i++) Embers.push({ x: lerp(px, x, i / n) + rr(-0.12, 0.12), y: lerp(py, y, i / n) + rr(-0.1, 0.1), w: R, t: rr(-0.4, 0.4) }); if (Embers.length > 420) Embers.splice(0, Embers.length - 420);
      Eye.x = x; Eye.y = y; Eye.w = R; Eye.on = 0.34; Eye.x0 = 1; shake = Math.max(shake, seen ? 0.22 : 0); many(3, () => P({ x: x + rr(-R, R) * 0.5, y, vx: rr(-4, 4), vy: rr(-1, 1), vz: rr(2, 7), g: 9, d: rr(0.3, 0.8), s: rr(0.6, 1.4) * Z ** 0.6, c: Math.random() < 0.5 ? 0xff6fc8ff : 0xffd8f4ff, m: 2 })); if (Math.random() < 0.6) P({ n: 'bl_puff_' + ((Math.random() * 3) | 0), m: 0, c: 0xff8a8484, x: x + rr(-R, R), y, z: 0.3, vz: rr(0.8, 1.8), vx: rr(-0.3, 0.6), d: rr(1.4, 3), s: 0.16 * Y1, s1: rr(0.5, 1) * Y1, a: 0.55 }); return true;
    }
    case 'blackhole': blastSnd(k, x, y); shake = Math.max(shake, seen ? 0.7 : 0.2); return true;
    case 'suck': { const q = rr(0.45, 0.9), c = [0xff3f8f55, 0xff4a6a8a, 0xff6d767d][(Math.random() * 3) | 0]; many(3, i => P({ n: i ? 'fx_dot' : 'fx_leaf', m: i ? 3 : 0, x, y, z: rr(0.2, 1), vx: (a - x) / q + rr(-1, 1), vy: (b - y) / q + rr(-1, 1), vz: rr(0.6, 2.6), g: 1, vr: rr(-6, 6), d: q, fade: 0, s: rr(0.8, 1.6) * Z ** 0.5, c: i ? c : WHITE, t: -i * 0.05 })); return true; }
    case 'implode': blastSnd(k, x, y); shake = Math.max(shake, seen ? 1.9 : 0.6); flash = Math.max(flash, seen ? 0.8 : 0.2); Blasts.push({ k, x, y, r: R, t: 0, seed: (Math.random() * 1e6) | 0 }); return true;
    case 'sinkhole': blastSnd(k, x, y); shake = Math.max(shake, seen ? 0.6 : 0.2); return true;
    case 'sinkdust': shake = Math.max(shake, seen ? 0.35 : 0.1); many(clamp(R * 7, 10, 60), (i, n) => { const q = i / n * 6.283 + rr(-0.1, 0.1), c = Math.cos(q), z = Math.sin(q); P({ n: 'bl_puff_' + i % 3, m: 0, c: i % 2 ? 0xff86a0b4 : 0xffa4bccc, x: x + c * R, y: y + z * R * 0.95, z: 0.1, vx: c * 0.5, vy: z * 0.4, vz: rr(0.2, 0.8), d: rr(0.9, 1.9), s: 0.2 * Y1, s1: rr(0.4, 0.8) * Y1, a: 0.8, t: -rr(0, 0.2) }); if (i % 3 === 0) P({ x: x + c * R, y: y + z * R, z: 0.3, vx: -c * rr(1, 3), vy: -z * rr(1, 3), vz: rr(0.5, 1.6), g: 6, d: rr(0.5, 1), s: rr(1, 2.2) * Z ** 0.5, c: 0xff4f5f70 }); }); return true;
  }
  return false;
}
/* the ring that shows the reach has the real size of the chosen power */
{ const f = App.showReach; App.showReach = function (x, y, ms) { f.call(this, x, y, ms); const t = this.tool; if (t && t.cat !== 'land' && this.ring && POWER[t.k]) this.ring.r = powerRing(t.k, this.REACH[this.reach].r); }; }

/* ------------------------------------------------------------------ painting */
const PUFF = ['bl_puff_0', 'bl_puff_1', 'bl_puff_2'];
function putPuff(F, i, x, y, z, sc, tint, alpha, hot, rot) { const q = Spr[PUFF[i % 3]] || Spr.fx_smoke_1; if (q) F.add(q, x, y, z, sc, rot || 0, hot ? 2 : 0, i & 4, 0, alpha, tint, 0, 0, 0, 0, BIAS0); }
/* the whole screen white (or any colour) */
function veil(F, tint, alpha) { const v = View; if (alpha > 2 && Spr.fx_dot) F.add(Spr.fx_dot, v.x, v.y + v.h / v.s, 0, (v.w + v.h) / v.s * 32 / 2, 0, 2, 0, 0, Math.min(255, alpha) | 0, tint, 0, 0, 0, 0, BIAS0); }
/* The mushroom cloud. Puffs roll around a ring (the cap), rise in a column (the stem) and roll away over the ground (the skirt).
   Everything follows from the time since the flash, so the cloud looks the same whether you see it from above the clouds or from the next village. */
function mushroom(F, L, b) {
  const T = b.t, k = b.r / 13, e1 = (r, t) => 1 - Math.exp(-r * Math.max(0, t)), H = i => hash2(b.seed + i * 7, i * 13 + 5), gone = clamp((T - 14) / 7, 0, 1), al = 255 * (1 - gone), drift = 0.035 * T * T * k, day = 1 + Lit.night * 0.25, GLOW = 0.27;
  const zc = k * (3 + 20.5 * e1(0.40, T - 0.25)), Rc = k * (1.2 + 8.6 * e1(0.36, T - 0.7)), rc = k * (4.0 + 2.4 * e1(0.4, T)), hot = Math.exp(-Math.max(0, T - 0.4) * 0.17), roll = 7.5 * e1(0.22, T), puff = (i, x, y, z, w, h, lum, a) => putPuff(F, i, x, y, z, w / 1.9, heatRgb(h, h > GLOW ? 1 : lum), a, h > GLOW);
  L.push(b.x, b.y - zc * 0.4, 62 * k, 0, 1, 0.80, 0.52, 1.5 * Math.exp(-T * 0.42) + 0.12 * (1 - gone));
  // skirt: a broad wave of dust that rolls outward over the ground, far side first; the inner rows are thinner
  const R1 = b.r * (0.72 + 1.15 * e1(0.62, T)), a1 = al * clamp(1.5 - T / 6.5, 0, 0.92), rows = [[1, 58, 1, 1], [0.84, 40, 0.62, 1.2], [0.66, 26, 0.40, 1.35]]; if (a1 > 3 && T > 0.12) for (const back of [1, 0]) for (let z = rows.length - 1; z >= 0; z--) { const [rq, n1, ra, rw] = rows[z]; for (let i = 0; i < n1; i++) { const a = (i + H(i + z * 97) * 0.8) / n1 * 6.283, s = Math.sin(a); if ((s < 0) !== !!back) continue; const q = R1 * rq * (0.90 + H(i + 70 + z * 31) * 0.20), up = 0.5 + 0.5 * Math.sin(i * 1.9 + T * 2.2 + z); puff(i + z, b.x + Math.cos(a) * q, b.y + s * q * 0.74, k * (0.4 + up * 1.5 * e1(0.7, T)), k * (2.3 + 1.9 * e1(0.5, T)) * rw * (0.75 + H(i + 140 + z * 53) * 0.45), b.wet ? 0 : hot * 0.5 - T * 0.05 - z * 0.04, b.wet ? day * 1.5 : day * (0.92 + up * 0.14), a1 * ra); } }
  // stem: narrow in the middle, wide where it leaves the ground and where it runs into the cap
  if (T > 0.45) { const n2 = 40, Rs = k * (2.0 + 0.9 * e1(0.3, T)), foot = 26, spread = e1(0.8, T - 0.45);
    // the foot: smaller puffs that are dragged inward over the ground and up, far side first
    for (const back of [1, 0]) for (let i = 0; i < foot; i++) { const a = (i + H(i + 860) * 0.7) / foot * 6.283, v = Math.sin(a); if ((v < 0) !== !!back) continue; const m = (H(i + 880) + T * 0.10) % 1, q = Rs * (2.5 - 1.75 * m) * (0.6 + 0.4 * spread); puff(i, b.x + Math.cos(a) * q, b.y + v * q * 0.42 + 0.2, Rs * (0.15 + 1.5 * m * m), Rs * (0.62 + 0.34 * m + H(i + 900) * 0.22), hot * (0.16 + 0.34 * m) - 0.04, b.wet ? day * 1.45 : day * (0.82 + H(i + 920) * 0.16), al * Math.min(1, m * 5) * Math.min(1, (1 - m) * 6)); }
    for (let i = 0; i < n2; i++) { const u = ((i + 0.5) / n2 + T * 0.045) % 1, z = zc * u, w = Rs * (1 + 1.0 * Math.pow(1 - u, 6) + 0.9 * Math.pow(u, 5)), h = Math.min(w * 1.5, Rs * 1.75) * (0.80 + H(i + 230) * 0.35), sx = Math.sin(i * 2.4 + T * 0.4) * (w * 1.12 - h * 0.36); puff(i, b.x + sx + drift * u, b.y + 0.2, z + Rs * 0.4 * (1 - u), h, hot * (0.30 + 0.45 * u + 0.12 * Math.sin(i * 3.1)) - 0.05, b.wet && u < 0.55 ? day * 1.4 : day * (0.80 + 0.2 * u + H(i + 260) * 0.08), al); } }
  // cap: a ring of rolling puffs, back half first, then the dome, then the front half; the under side keeps glowing longest
  if (!b.p) { b.p = []; for (let i = 0; i < 84; i++) b.p.push([(i + H(i + 300) * 0.9) / 84 * 6.283, H(i + 400) * 6.283, 0.72 + H(i + 500) * 0.45, i]); b.p.sort((p, q) => Math.sin(p[0]) - Math.sin(q[0])); }
  const cap = p => { const f = p[1] + roll, c = Math.cos(f), s = Math.sin(f), q = Rc + rc * 0.74 * c, h = hot * (0.80 - s * 0.36 - c * 0.12) - 0.04 - gone * 0.2; puff(p[3], b.x + Math.cos(p[0]) * q + drift, b.y + Math.sin(p[0]) * q * 0.30, zc + s * rc * 0.60, rc * p[2] * 0.92, h, day * (0.86 + s * 0.20), al); };
  if (T > 0.3) { const mid = b.p.length >> 1; for (let i = 0; i < mid; i++) cap(b.p[i]); for (let i = 0; i < 30; i++) { const a = H(i + 600) * 6.283, q = Rc * 1.0 * Math.sqrt(H(i + 640)), w = 1 - q / Math.max(0.1, Rc) * 0.7; puff(i + 1, b.x + Math.cos(a) * q + drift, b.y + Math.sin(a) * q * 0.26, zc + rc * (0.30 + w * 0.52), rc * (0.72 + H(i + 680) * 0.4), hot * (0.62 + H(i + 720) * 0.14) - 0.05, day * (0.98 + H(i + 760) * 0.12), al); } for (let i = mid; i < b.p.length; i++) cap(b.p[i]); }
  // the fireball of the first seconds, and the thin white ring of cold air around it
  if (T < 2.4) { const q = k * 11.5 * e1(3.2, T), g = Spr.fx_glow, a0 = 255 * clamp(2.1 - T * 0.92, 0, 1); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = q * 0.62 * Math.sqrt(H(i + 800)); putPuff(F, i, b.x + Math.cos(a) * d, b.y, zc * 0.75 + Math.sin(a) * d * 0.9, q * 0.27, heatRgb(1.05 - T * 0.2 - d / q * 0.16 - H(i + 820) * 0.08), a0, 1); } if (g) F.add(g, b.x, b.y, zc * 0.7, q * 0.95, 0, 2, 0, 0, a0 * 0.9 | 0, rgbA(255, 236, 190), 0, 0, 0, 0, BIAS0); }
  if (T > 0.2 && T < 2.4) { const q = k * (5 + 15 * (T - 0.2)), a2 = 170 * (1 - (T - 0.2) / 2.2), p = Spr.fx_smoke_1; if (p) for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283; F.add(p, b.x + Math.cos(a) * q, b.y + Math.sin(a) * q * 0.42, k * 9, k * 3.0, 0, 2, 0, 0, a2 | 0, WHITE, 0, 0, 0, 0, BIAS0); } }
  if (!App.paused && Math.random() < 0.5 && T < 9) part({ x: b.x + rr(-3, 3) * k, y: b.y, z: rr(1, 6), vx: rr(-1, 1), vz: rr(3, 8), g: 0, d: rr(1, 2.4), s: rr(0.8, 1.8), c: 0xff4aa8ff, glow: 1 });
}
/* the front of the shock wave: a wall of dust that races over the land, with a thinner trail behind it */
function shockRing(F, x, y, R, w, al) { const v = View, hw = v.w / 2 / v.s + 4, hh = v.h / 2 / v.s + 5; for (const [q0, qa, qw] of [[0.86, 0.30, 1.5], [0.94, 0.55, 1.25], [1, 1, 1]]) { const n = clamp(Math.round(R * 6.283 / (w * 0.62 * qw)), 24, 150); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + q0, q = R * q0 + Math.sin(i * 5.1) * w * 0.35, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; if (Math.abs(X - v.x) > hw || Math.abs(Y - v.y) > hh) continue; const wet = inb(X | 0, Y | 0) && isWater(G.terr[(Y | 0) * G.W + (X | 0)]); putPuff(F, i, X, Y, 0.2 + (i % 3) * 0.4, w / 2 * qw * (0.8 + (i * 7 % 5) * 0.12), wet ? 0xfffff6ea : i % 3 ? 0xffa9c0d2 : 0xffc6d8e6, al * qa | 0, 0); } } }

/* an ordinary explosion: a ball of fire that turns to smoke, and dust that runs off over the ground */
function burst(F, L, b) {
  const T = b.t, r = b.r, e1 = (q, t) => 1 - Math.exp(-q * Math.max(0, t)), H = i => hash2(b.seed + i * 7, i * 13 + 5), al = 255 * clamp(1.5 - T / 2.2, 0, 1), day = 1 + Lit.night * 0.25, n = clamp(Math.round(6 + r * 2.4), 7, 20), q = r * 0.85 * e1(5, T) + T * 0.4, z0 = T * 2.4 * Math.sqrt(r / 4); L.push(b.x, b.y, r * 5 + 3, 0, 1, 0.74, 0.42, 1.3 * Math.exp(-T * 2.2));
  const m = Math.round(8 + r * 5), R1 = r * (0.7 + 1.5 * e1(2, T)), a1 = 210 * clamp(1.3 - T / 1.5, 0, 1); if (a1 > 3) for (let i = 0; i < m; i++) { const a = (i + H(i)) / m * 6.283; putPuff(F, i, b.x + Math.cos(a) * R1, b.y + Math.sin(a) * R1 * 0.75, 0.3 + H(i + 30) * 0.5, (0.5 + r * 0.10) * (0.8 + H(i + 60) * 0.5) * (1 + T * 0.4), b.wet ? rgbA(232, 242, 248) : heatRgb(0.16 - T * 0.2, day), a1, 0); }
  for (let i = 0; i < n; i++) { const a = i * 2.4, d = q * 0.72 * Math.sqrt(H(i + 90)), h = 1.02 - T * 0.95 - H(i + 120) * 0.16; putPuff(F, i, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d * 0.5, z0 + (0.6 + H(i + 150)) * r * 0.42 * e1(4, T), (q * 0.42 + 0.12) * (0.8 + H(i + 180) * 0.5), b.wet && h < 0.5 ? rgbA(226, 238, 246) : heatRgb(h, h > 0.27 ? 1 : day), al, h > 0.27); }
}
/* the beam: a pillar of light from the top of the screen to the ground, and the glowing furrow it leaves */
function beamDraw(FL, F, L, s, now, live, Y0) {
  const g = Spr.fx_glow; for (let i = Embers.length - 1; i >= 0; i--) { const e = Embers[i]; e.t += live; if (e.t > 6) { Embers.splice(i, 1); continue; } const h = clamp(1 - e.t / 6, 0, 1); if (g) FL.add(g, e.x, e.y, 0, e.w * 0.36 + 0.10, 0, 2, 0, 0, 215 * Math.pow(h, 1.4) | 0, heatRgb(0.25 + h * 0.6), 0, 0, 0, 0, BIAS0); if (i % 5 === 0 && h > 0.3 && L.length < 1400) L.push(e.x, e.y, e.w + 2.6, 0, 1, 0.5, 0.18, 0.22 * h); }
  if (Eye.on <= 0) return; Eye.on -= live; const p = Spr.bl_beam, fl = 0.92 + 0.08 * Math.sin(now * 61), k = Math.max(Eye.w * 1.9, 24 / s) * fl, n = clamp(Math.ceil((Eye.y - Y0 + 4) / (2 * k)), 2, 60), al = 255 * clamp(Eye.on / 0.12, 0, 1); if (p) for (let i = 0; i < n; i++) F.add(p, Eye.x, Eye.y + 0.1, i * 1.98 * k, k, 0, 2, i & 1, 0, al | 0, WHITE, 0, 0, 0, 0, BIAS0);
  if (g) { F.add(g, Eye.x, Eye.y, 0, k * 0.62, 0, 2, 0, 0, al * 0.95 | 0, 0xffe8fbff, 0, 0, 0, 0, BIAS0); F.add(g, Eye.x, Eye.y, 0, k * 1.5, 0, 2, 0, 0, al * 0.45 | 0, 0xff7ac0ff, 0, 0, 0, 0, BIAS0); } L.push(Eye.x, Eye.y, 9 + Eye.w * 5, 0, 1, 0.82, 0.55, 1.2);
}
/* the black hole: a dark disc with a whirl of light around it, everything turning inward */
function voidDraw(FL, F, L, w, s, now) {
  const u = clamp((S.time - w.t0) / Math.max(0.01, w.until - w.t0), 0, 1), sc = smooth(0, 0.22, u + 0.05) * (1 + 0.05 * Math.sin(now * 9)), r = w.r, g = Spr.fx_glow, d = Spr.fx_dot, age = u * 3.4, H = i => hash2(i * 13 + 5, i * 7 + 3), z = 0.7 + r * 0.10; if (!g || !d) return; FL.add(g, w.x, w.y, 0, r * 0.62 * sc, 0, 0, 0, 0, 235, rgbA(14, 6, 26), 0, 0, 0, 0, BIAS0);
  const n = clamp(Math.round(44 + r * 7), 56, 150), zz = clamp(20 / s, 0.8, 7), ring = front => { for (let i = 0; i < n; i++) { const q0 = H(i) - age * (0.42 + H(i + 900) * 0.3), q = q0 - Math.floor(q0), a0 = H(i + 300) * 6.283 + age * 4.2; if ((Math.sin(a0 + (1 - q) * 5.2) > 0) !== front) continue; const c = q < 0.2 ? 0xffd8f6ff : q < 0.42 ? 0xff62b4ff : q < 0.7 ? 0xffd66aa8 : 0xffb04a6a; for (let t = 0; t < 5; t++) { const p = q + t * 0.022, R1 = r * sc * (0.30 + 1.15 * p * p), a = a0 + (1 - p) * 5.2; F.add(d, w.x + Math.cos(a) * R1, w.y + Math.sin(a) * R1 * 0.62, z * (1 - p * 0.6), zz * (1.7 - p) * (0.75 + H(i + 600) * 0.7) * (1 - t * 0.15), 0, 2, 0, 0, 255 * clamp((1 - p) * 3.2, 0, 1) * (1 - t * 0.17) | 0, c, 0, 0, 0, 0, BIAS0); } } };
  ring(false); F.add(g, w.x, w.y, z, r * 0.30 * sc, 0, 2, 0, 0, 200, 0xffb06a9a, 0, 0, 0, 0, BIAS0); if (Spr.bl_void) F.add(Spr.bl_void, w.x, w.y, z, Math.max(r * 0.30, 9 / s) * sc, 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); ring(true); L.push(w.x, w.y, r * 2.4, 0, 0.62, 0.42, 1, 0.55 * sc);
}
/* it closes: a white flash that runs outward as a thin ring */
function snapDraw(F, L, b) { const T = b.t, q = b.r * (0.4 + 3.4 * (1 - Math.exp(-3.2 * T))), al = 255 * clamp(1.1 - T / 1.1, 0, 1), g = Spr.fx_glow, n = clamp(Math.round(q * 5), 30, 130); if (al < 2) return; if (g) F.add(g, b.x, b.y, 0.5, b.r * (0.9 + T * 0.8), 0, 2, 0, 0, al * 0.85 * clamp(1.2 - T * 1.6, 0, 1) | 0, 0xfffff0ff, 0, 0, 0, 0, BIAS0); for (let i = 0; i < n; i++) { const a = i / n * 6.283; putPuff(F, i, b.x + Math.cos(a) * q, b.y + Math.sin(a) * q * 0.72, 0.4, 0.35 + b.r * 0.05, i % 3 ? 0xffffe4f4 : 0xffffb8d8, al, 1); } L.push(b.x, b.y, b.r * 5, 0, 0.8, 0.7, 1, 1.4 * Math.exp(-T * 3)); }
/* locusts: hundreds of specks that swirl through each other, with their shadow on the land; close by you see wings */
function swarmDraw(FL, F, w, s, now) {
  const on = clamp(Math.min((S.time - w.t0) / 2 + 0.35, (w.until - S.time) / 3), 0, 1), n = clamp(Math.round(w.r * w.r * 7 + 70), 90, 560) * on, g = Spr.fx_glow, d = Spr.fx_dot, near1 = s > 9, zz = clamp(20 / s, 0.8, 7), H = i => hash2(i * 13 + 7, i * 5 + 11); if (g) F.add(g, w.x, w.y, 0.4, w.r * 0.66, 0, 0, 0, 0, 200 * on | 0, rgbA(30, 28, 8), 0, 0, 0, 0, BIAS0);
  // the body of the swarm: thin dark clouds that turn slowly
  const m = clamp(Math.round(w.r * 2.6), 7, 34); for (let i = 0; i < m; i++) { const a = i * 2.4 + now * 0.35 * (i & 1 ? 1 : -0.8), q = w.r * 0.86 * Math.sqrt((i + 0.4) / m); putPuff(F, i, w.x + Math.cos(a) * q, w.y + Math.sin(a) * q * 0.88, 0.8 + H(i + 20) * 1.6, 0.7 + w.r * 0.05, i % 2 ? 0xff28524e : 0xff1c3c40, (58 + 26 * Math.sin(now * 2 + i)) * on, 0); }
  for (let i = 0; i < n; i++) { const a = H(i) * 6.283 + now * (0.5 + H(i + 400) * 0.9) * (i & 1 ? 1 : -0.7), q = w.r * Math.sqrt(H(i + 800)) * (0.75 + 0.35 * Math.sin(now * 1.3 + i)), x = w.x + Math.cos(a) * q + Math.sin(now * 5 + i * 1.7) * 0.22, y = w.y + Math.sin(a) * q * 0.9, z = 0.3 + H(i + 70) * 2.6 + Math.sin(now * 3 + i) * 0.3; if (near1 && i % 3) { const b = Spr['bl_bug_' + ((now * 14 + i) & 1)]; if (b) F.add(b, x, y, z, clamp(25 / s, 0.95, 2.4) * (0.8 + H(i + 60) * 0.4), 0, 0, i & 1, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); } else F.add(d, x, y, z, zz * (0.7 + H(i + 50) * 0.7), 0, 3, 0, 0, 245, i % 2 ? 0xff183230 : 0xff3f8f8c, 0, 0, 0, 0, BIAS0); }
}
/* the wall of sand: rolling clouds as high as a tower, a haze and flying grains behind it */
function sandDraw(FL, F, w, s, now) {
  const on = clamp(Math.min((w.L - w.go) / 4 + 0.25, w.go / 5), 0, 1), px = -w.dy, py = w.dx, H = i => hash2(i * 17 + 3, i * 29 + 1), g = Spr.fx_glow, d = Spr.fx_dot, m = Math.ceil(w.w * 1.25), side = q => Math.sqrt(Math.max(0, 1 - q * q)); if (g) for (let k = 0; k < 3; k++) F.add(g, w.x - w.dx * (3 + k * 4.5), w.y - w.dy * (3 + k * 4.5), 0.5, w.w * (0.60 - k * 0.07), 0, 0, 0, 0, (150 - k * 38) * on | 0, rgbA(222, 176, 104), 0, 0, 0, 0, BIAS0);
  for (let i = 0; i < 90; i++) { const q = H(i) * 2 - 1, u = (H(i + 200) + now * (0.5 + H(i + 300) * 0.5)) % 1, b = 11 * (1 - u) - 1; F.add(d, w.x + px * q * w.w - w.dx * b, w.y + py * q * w.w - w.dy * b, 0.2 + H(i + 100) * 2.6, clamp(11 / s, 0.6, 4), 0, 3, 0, 0, 220 * on | 0, i % 3 ? 0xff7ec4ec : 0xff5a94c0, 0, 0, 0, 0, BIAS0); }
  // rows from behind to the front; every row is a line of puffs that turn over
  for (const [back, z, sc, al, hue] of [[6.5, 0.8, 1.15, 120, 0], [4.4, 1.5, 1.3, 170, 1], [2.4, 2.6, 1.35, 215, 2], [1.0, 1.4, 1.3, 240, 1], [0, 0.35, 1.05, 250, 0]]) for (let i = -m; i <= m; i++) { const q = i / m, arc = side(q), roll = Math.sin(now * 2.6 + i * 1.7 + back), x = w.x + px * q * w.w - w.dx * (back + (1 - arc) * 4 + roll * 0.3), y = w.y + py * q * w.w - w.dy * (back + (1 - arc) * 4); putPuff(F, i + 99, x, y, z * (0.5 + arc * 0.7) + roll * 0.25, sc * (0.62 + arc * 0.5) * (0.85 + H(i + 40 + hue * 9) * 0.3), [0xff78b0d4, 0xff8cc6ea, 0xffa4d8f6][(hue + (i & 1)) % 3], al * on, 0); }
}
/* rain, snow and thunder that stay within their circle, with the cloud they fall from */
function showerDraw(FL, F, w, s, now, X0, X1, Y0, Y1) {
  const age = S.time - w.t0, on = clamp(Math.min(age * 1.4 + 0.3, (w.until - S.time) / 2.5), 0, 1); if (on <= 0) return; const sn = w.k === 'sneeuw', dark = w.k === 'storm', near1 = clamp((s - 13) / 17, 0, 1), dr = sn ? Spr.fx_flake : Spr.fx_drop, g = Spr.fx_glow, z0 = clamp(150 / s, 5, 13), k = clamp((sn ? 26 : 30) / s, 0.8, 5), H = (i, j) => hash2(i * 31 + (w.x | 0), j * 17 + (w.y | 0));
  if (g && !sn) FL.add(g, w.x, w.y, 0, w.r * 0.58, 0, 0, 0, 0, (dark ? 190 : 140) * on | 0, rgbA(18, 30, 60), 0, 0, 0, 0, BIAS0);
  const n = clamp(Math.round(w.r * w.r * (s < 5 ? 0.9 : 2.2) + 14), 18, s < 5 ? 170 : 330) * (sn ? 0.8 : 1), sp = sn ? 0.26 : 2.1; for (let i = 0; i < n; i++) { const c = now * sp * (0.85 + H(i, 1) * 0.3) + H(i, 2), j = Math.floor(c), u = c - j, a = H(i, j + 3) * 6.283, q = Math.sqrt(H(i, j + 7)) * w.r, x = w.x + Math.cos(a) * q + (sn ? Math.sin(now * 1.3 + i) * 0.3 : 0), y = w.y + Math.sin(a) * q; if (x < X0 || x > X1 || y < Y0 - 2 || y > Y1 + 3) continue; F.add(dr, x, y, z0 * (1 - u), k * (sn ? 0.95 : 0.9), 0, 0, 0, 0, (sn ? 235 : 190) * on | 0, WHITE, 0, 0, 0, 0, BIAS0); }
  const m = Math.max(1, Math.round(w.r * 0.55)), al = lerp(245, 70, near1) * on; for (let i = 0; i < m; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / m) * w.r * 0.82, c = Spr['fx_cloud_' + i % 3]; if (c) F.add(c, w.x + Math.cos(a) * q + Math.sin(now * 0.3 + i) * 0.3, w.y + Math.sin(a) * q * 0.72, z0 + 0.6 + H(i, 9) * 1.2, clamp(w.r * 0.17, 0.5, 2) * (0.85 + H(i, 5) * 0.4), 0, 0, i & 1, 0, al | 0, sn ? 0xfffaf4ee : dark ? 0xff786a64 : 0xffac9c94, 0, 0, 0, 0, BIAS0); }
}
/* a falling star on its way, and in standing time a mark on the place where it will land */
function starDraw(FL, F, L, q, s, live) {
  const r = q.r || 5; if (S.time < q.t0) { if (App.paused && Spr.fx_ring) FL.add(Spr.fx_ring, q.x, q.y, 0, r * 0.9, 0, 2, 0, 0, 190, 0xff2e64f0, 0, 0, 0, 0, BIAS0); return; }
  const u = clamp((S.time - q.t0) / Math.max(0.01, q.at - q.t0), 0, 1), m = Spr.fx_meteor, z = 17 * (1 - u), x = q.x + 11 * (1 - u), k = Math.max(0.4 + r * 0.24, 20 / s * 32 / 86); if (m) F.add(m, x, q.y, z, k, 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); L.push(x, q.y - z * 0.5, 5 + r * 1.6, 0, 1, 0.72, 0.4, 0.9); if (Spr.shadow_2) FL.add(Spr.shadow_2, q.x, q.y, 0, r * (0.3 + u * 0.6), 0, 0, 0, 0, 40 + u * 120 | 0, WHITE, 0, 0, 0, 0, BIAS0); if (live && Math.random() < 0.8) part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, c: 0xff8a94a8, x: x + 0.6 * k, y: q.y, z: z + 0.8 * k, d: rr(0.5, 1.1), s: 0.4 * k, s1: 0.9 * k, a: 0.6 });
}
/* what waits for time to run again: a ghost of what is going to happen */
const GHOST = { bliksem: ['fx_bolt_0', 0.7], vuur: ['fx_flame_0', 1.4], vulkaan: ['volcano_0', 0.9], beving: ['fx_ring', 1.6], vloed: ['fx_wave_0', 1.4], eclips: ['fx_eclipse', 1], laser: ['fx_spark', 0.9], zwartgat: ['bl_void', 1], zinkgat: ['fx_ring', 1.2] };
function ghostDraw(FL, F, q, s) { const g = GHOST[q.p]; if (!g || !Spr[g[0]]) return; const p = Spr[g[0]], r = powerRing(q.p, q.R), n = q.p === 'laser' ? 0 : clamp(Math.round(r * 5), 14, 60); F.add(p, q.x, q.y, 0, Math.max(g[1], (q.p === 'laser' ? 6 : 22) / s * 32 / p[3]), 0, 2, 0, 0, 170, WHITE, 0, 0, 0, 0, BIAS0); for (let i = 0; i < n; i++) F.add(Spr.fx_dot, q.x + Math.cos(i / n * 6.283) * r, q.y + Math.sin(i / n * 6.283) * r, 0, clamp(3.2 / s * 8 / 3, 0.18, 2.2), 0, 3, 0, 0, 220, i & 1 ? WHITE : 0xff1e64f0, 0, 0, 0, 0, BIAS0); }

const Ashes = [];
function blastDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt) {
  const v = View, live = App.paused ? 0 : dt, box = (x, y, r) => x > X0 - r && x < X1 + r && y > Y0 - r && y < Y1 + r + 30;
  // the falling bomb and its shadow
  for (const q of S.bombs || []) { const u = clamp((S.time - q.t0) / Math.max(0.01, q.at - q.t0), 0, 1), z = 34 * (1 - u * u), p = Spr.bl_bomb, k = Math.max(1.5, 26 / s * 32 / 46); if (p) F.add(p, q.x, q.y, z, k, Math.sin(now * 5) * 0.05, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); if (Spr.shadow_2) FL.add(Spr.shadow_2, q.x, q.y, 0, (0.4 + u * 1.1) * Math.max(1, 12 / s), 0, 0, 0, 0, 60 + u * 150 | 0, WHITE, 0, 0, 0, 0, BIAS0); }
  if (App.paused) for (const q of S.pending) if (q.k === 'straks' && box(q.x, q.y, 20)) ghostDraw(FL, F, q, s);
  for (const w of S.holes || []) if (w.k === 'zwart' && box(w.x, w.y, w.r * 1.6)) voidDraw(FL, F, L, w, s, now);
  if (Embers.length || Eye.on > 0) beamDraw(FL, F, L, s, now, live, Y0);
  for (const w of S.swarms || []) if (box(w.x, w.y, w.r + 2)) { swarmDraw(FL, F, w, s, now); if (live && now3() - Eye.bug > 1.2) { Eye.bug = now3(); blastSnd('locusts', w.x, w.y); } }
  for (const w of S.sands || []) if (box(w.x, w.y, w.w + 8)) { sandDraw(FL, F, w, s, now); if (live && now3() - Eye.sand > 1.4) { Eye.sand = now3(); blastSnd('sandstorm', w.x, w.y); } }
  for (const w of S.showers || []) if (box(w.x, w.y, w.r + 4)) showerDraw(FL, F, w, s, now, X0, X1, Y0, Y1);
  for (const w of S.dries || []) if (box(w.x, w.y, w.r) && Spr.fx_glow) FL.add(Spr.fx_glow, w.x, w.y, 0, w.r * 0.6, 0, 0, 0, 0, 70 * clamp(Math.min((S.time - w.t0) / 8 + 0.2, (w.until - S.time) / 20), 0, 1) | 0, rgbA(244, 196, 84), 0, 0, 0, 0, BIAS0);
  for (const q of S.pending) if (q.k === 'meteoor' && box(q.x, q.y, 14)) starDraw(FL, F, L, q, s, live);
  for (const w of S.shocks || []) if (w.a < w.to && !(w.w > 0) && box(w.x, w.y, w.a)) { const u = (w.a - w.r) / (w.to - w.r); shockRing(F, w.x, w.y, w.a, Math.max(2.6, 8 / s) * (1.25 - u * 0.35), 215 * (1 - u * 0.8)); }
  for (let i = Blasts.length - 1; i >= 0; i--) { const b = Blasts[i]; b.t += live; if (b.t > (b.k === 'nuke' ? 21 : 3.3)) { Blasts.splice(i, 1); continue; } if (b.k === 'nuke') { if (box(b.x, b.y, 30 * b.r / 13)) mushroom(F, L, b); } else if (b.k === 'implode') snapDraw(F, L, b); else if (box(b.x, b.y, b.r * 3)) burst(F, L, b); }
  // black ash keeps falling on the sick land for years
  let ash = 0; for (const f of S.fallout || []) { const k = 1 - (S.time - f.t0) / (f.until - f.t0), d = Math.max(0, dist(f.x, f.y, v.x, v.y) - f.r); if (k > 0 && box(f.x, f.y, f.r)) { ash = Math.max(ash, (0.25 + 0.75 * k) * clamp(1 - d / 20, 0, 1)); const g = Spr.fx_glow; if (g) FL.add(g, f.x, f.y, 0, f.r * 0.62, 0, 0, 0, 0, 50 * k | 0, rgbA(96, 112, 70), 0, 0, 0, 0, BIAS0); } }
  const want = s < 3 ? 0 : Math.round(ash * 70); while (Ashes.length < want) Ashes.push({ x: rr(X0, X1), y: rr(Y0, Y1), z: rr(0, 7), p: rr(0, 6) }); if (Ashes.length > want) Ashes.length = want; for (const q of Ashes) { q.z -= live * 0.9; q.x += Math.sin(now * 0.9 + q.p) * live * 0.5; if (q.z <= 0 || q.x < X0 - 1 || q.x > X1 + 1 || q.y < Y0 - 1 || q.y > Y1 + 1) { q.x = rr(X0, X1); q.y = rr(Y0, Y1); q.z = rr(4, 7); } if (Spr.fx_dot && falloutAt(q.x, q.y) > 0) F.add(Spr.fx_dot, q.x, q.y, q.z, clamp(9 / s, 0.35, 1.7), 0, 3, 0, 0, 215, 0xff3a3438, 0, 0, 0, 0, BIAS0); }
  // the flash comes last, over everything
  for (const b of Blasts) if (b.k === 'nuke' && b.t < 1.6 && box(b.x, b.y, 60)) { const T = b.t, a = T < 0.12 ? 255 : 255 * Math.pow(clamp(1 - (T - 0.12) / 1.3, 0, 1), 1.7); veil(F, T < 0.35 ? WHITE : rgbA(255, 238, 205), a * (calmEyes ? 0.45 : 1)); }
}
