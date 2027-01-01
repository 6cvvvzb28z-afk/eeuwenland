'use strict';
/* The ground: tiles, climate, rivers, trees, ore, and finding a way across it.
   G is the current ground, one typed array per property, index = y * W + x. */

const T = { DEEP: 0, SEA: 1, SHALLOW: 2, RIVER: 3, LAKE: 4, BEACH: 5, GRASS: 6, MEADOW: 7, FOREST: 8, JUNGLE: 9, SAVANNA: 10, DESERT: 11, SWAMP: 12, TUNDRA: 13, SNOW: 14, HILL: 15, MOUNTAIN: 16, PEAK: 17, LAVA: 18, ASH: 19 };
/* cost: 0 = cannot walk, 4 = normal. fert: how well crops grow. build: houses allowed. */
const TERR = [
  { name: 'diepe zee', cost: 0, fert: 0, build: 0, map: '#1d4f86' }, { name: 'zee', cost: 0, fert: 0, build: 0, map: '#2a6ba6' }, { name: 'ondiep water', cost: 0, fert: 0, build: 0, map: '#4a9cc0' },
  { name: 'rivier', cost: 30, fert: 0, build: 0, map: '#4aa0cc' }, { name: 'meer', cost: 0, fert: 0, build: 0, map: '#3f8fc0' }, { name: 'strand', cost: 5, fert: 0.1, build: 1, map: '#e6d295' },
  { name: 'grasland', cost: 4, fert: 0.8, build: 1, map: '#76ad4a' }, { name: 'bloemenweide', cost: 4, fert: 1, build: 1, map: '#8cbf52' }, { name: 'bosgrond', cost: 5, fert: 0.7, build: 1, map: '#55873c' },
  { name: 'oerwoud', cost: 7, fert: 0.6, build: 1, map: '#3f7a35' }, { name: 'savanne', cost: 4, fert: 0.45, build: 1, map: '#bfb055' }, { name: 'woestijn', cost: 5, fert: 0.05, build: 1, map: '#e2c077' },
  { name: 'moeras', cost: 9, fert: 0.35, build: 0, map: '#5f7347' }, { name: 'toendra', cost: 5, fert: 0.25, build: 1, map: '#a3ab8a' }, { name: 'sneeuw', cost: 6, fert: 0.05, build: 1, map: '#e8eff3' },
  { name: 'heuvels', cost: 7, fert: 0.3, build: 1, map: '#8f9468' }, { name: 'gebergte', cost: 16, fert: 0, build: 0, map: '#7d766e' }, { name: 'bergtop', cost: 0, fert: 0, build: 0, map: '#cfd4d8' },
  { name: 'lava', cost: 0, fert: 0, build: 0, map: '#e2561c' }, { name: 'as', cost: 5, fert: 0.9, build: 1, map: '#575250' },
];
const isWater = t => t <= T.LAKE;
const isSea = t => t <= T.SHALLOW;

const F = { NONE: 0, OAK: 1, BIRCH: 2, PINE: 3, PALM: 4, JUNGLE: 5, ACACIA: 6, WILLOW: 7, CACTUS: 8, STUMP: 9, BUSH: 10, ROCK: 11, IRON: 12, GOLD: 13, REED: 14, MUSH: 15, GRAVE: 16, RUIN: 17, FLOWER: 18, BURNT: 19 };
const FEAT = ['', 'eik', 'berk', 'den', 'palm', 'woudreus', 'acacia', 'wilg', 'cactus', 'boomstronk', 'bessenstruik', 'rotsblok', 'ijzererts', 'goudader', 'riet', 'reuzenpaddenstoel', 'graf', 'ruïne', 'bloemen', 'verkoolde boom'];
const isTree = f => f >= F.OAK && f <= F.WILLOW;

const CH = 32;     // chunk size for drawing trees, rocks and mountains
let G = null;

function newGround(W, H, seed) {
  const N = W * H;
  return {
    W, H, N, seed,
    terr: new Uint8Array(N), elev: new Uint8Array(N), temp: new Uint8Array(N), moist: new Uint8Array(N),
    feat: new Uint8Array(N), grow: new Uint8Array(N), wear: new Uint8Array(N), road: new Uint8Array(N), str: new Uint8Array(N),   // road: 0 none 1 mud 2 stone 3 bridge 4 gravel 5 footpath; str: what the village keeps free for streets (35_plan.js)
    bld: new Int32Array(N), own: new Int32Array(N), cost: new Uint8Array(N), region: new Int32Array(N),
    burn: new Uint8Array(N), scorch: new Uint8Array(N), resv: new Int32Array(N), pit: new Uint8Array(N),                      // pit: ground dug out by a power (41_land.js)
    cw: Math.ceil(W / CH), ch: Math.ceil(H / CH), chunkDirty: new Uint8Array(Math.ceil(W / CH) * Math.ceil(H / CH)).fill(1),
    dirtyA: true, dirtyB: true, dirtyC: true, dirtyE: true, regionDirty: true
  };
}
const inb = (x, y) => x >= 0 && y >= 0 && x < G.W && y < G.H;
const markChunk = i => { const x = i % G.W, y = (i / G.W) | 0; G.chunkDirty[((y / CH) | 0) * G.cw + ((x / CH) | 0)] = 1; };

function calcCost(i) {
  const g = G, t = g.terr[i], r = g.road[i];
  let c = TERR[t].cost;
  if (r === 3) c = 2;
  else if (c > 0) {
    const f = g.feat[i];
    if (isTree(f) && g.grow[i] > 90) c += 3; else if (f >= F.ROCK && f <= F.GOLD) c += 4;
    if (r === 2 || r === 4) c = 2; else if (r === 1) c = g.str[i] >= 2 ? 2 : 3; else if (r === 5 || g.str[i]) c = 3;
  }
  const b = g.bld[i]; if (b && c > 0) { const B = S && S.bById.get(b); if (B && BT[B.type].solid) c = 0; else if (B && B.type === 'field') c += 3; }
  g.cost[i] = c;
}
function setTerr(i, t) {
  const g = G; if (g.terr[i] === t) return;
  const was = TERR[g.terr[i]].cost > 0; if ((g.terr[i] === T.RIVER) !== (t === T.RIVER)) g.dirtyR = true; g.terr[i] = t; if (isWater(t) || t === T.PEAK || t === T.LAVA) { g.feat[i] = 0; g.grow[i] = 0; if (g.road[i] && (g.road[i] !== 3 || t !== T.RIVER)) { g.road[i] = 0; g.roadN = (g.roadN || 0) + 1; } g.wear[i] = 0; }
  if (was !== (TERR[t].cost > 0)) g.regionDirty = true;
  calcCost(i); markChunk(i); g.dirtyA = g.dirtyB = true;
}
function setFeat(i, f, gr = 255) { const g = G; g.feat[i] = f; g.grow[i] = gr; calcCost(i); markChunk(i); }
function setRoad(i, r) { const g = G; if (g.road[i] === r) return; if (!TERR[g.terr[i]].cost && (r === 3 || g.road[i] === 3)) g.regionDirty = true; g.road[i] = r; g.roadN = (g.roadN || 0) + 1; if (r) { g.wear[i] = 255; if (g.feat[i] && g.feat[i] !== F.GRAVE) { g.feat[i] = 0; g.grow[i] = 0; markChunk(i); } } calcCost(i); g.dirtyB = true; }

/* which plants belong where */
function wildTree(t, temp) {
  switch (t) {
    case T.JUNGLE: return chance(0.82) ? F.JUNGLE : F.PALM;
    case T.SAVANNA: return F.ACACIA; case T.DESERT: return F.CACTUS; case T.SWAMP: return F.WILLOW;
    case T.BEACH: return F.PALM; case T.TUNDRA: case T.SNOW: return F.PINE; case T.HILL: return temp < 170 ? F.PINE : F.ACACIA;
    default: return temp < 92 ? F.PINE : temp < 118 ? (chance(0.5) ? F.PINE : F.BIRCH) : temp > 178 ? (chance(0.4) ? F.PALM : F.OAK) : (chance(0.72) ? F.OAK : chance(0.75) ? F.BIRCH : F.PINE);
  }
}

/* ------------------------------------------------------------------ world generator */
/* Terra: two great lands with an ocean between them, each with a size, a slant and a coast of its own. In the ocean lie a few groups of islands, stepping stones for ships.
   x, y = 0..1 over the whole map, asp = its width in heights, wob and low = noise. Gives how much higher or lower the land is than the plain noise would make it */
function terraForm(seed, asp) {
  const r = n => hash2(seed, 900 + n), big = (r(1) - 0.5) * 0.07, L = [0, 1].map(k => { const a = (r(2 + k) - 0.5) * 0.9; return { x: (k ? 0.75 : 0.25) * asp + (r(4 + k) - 0.5) * 0.05 + big * 0.5 * (k ? 1 : 1), y: 0.5 + (r(6 + k) - 0.5) * 0.09, rx: 0.335 + (k ? -big : big) + (r(8 + k) - 0.5) * 0.05, ry: 0.455 + (r(10 + k) - 0.5) * 0.05, c: Math.cos(a), s: Math.sin(a) }; });
  const bend = r(12) * 6.28, isl = []; for (let k = 0; k < 5; k++) isl.push([(0.5 + (r(20 + k) - 0.5) * 0.09) * asp + big * 0.5, 0.1 + 0.2 * k + (r(30 + k) - 0.5) * 0.12, 0.05 + r(40 + k) * 0.045]);
  return (x, y, wob, low) => {
    const X = x * asp; let d = 9; for (const q of L) { const dx = X - q.x, dy = y - q.y, u = (dx * q.c + dy * q.s) / q.rx, v = (dy * q.c - dx * q.s) / q.ry, z = Math.pow(Math.pow(Math.abs(u), 2.5) + Math.pow(Math.abs(v), 2.5), 0.4); if (z < d) d = z; }
    let b = 0.3 - smooth(0.5, 1.16, d + wob * 0.5) * 1.05; const mid = Math.abs(X - asp * 0.5 - big * 0.5 - Math.sin(y * 5 + bend) * 0.05 - low * 0.08) / asp; b -= smooth(0.085, 0.035, mid) * 1.1;
    for (const q of isl) { const z = Math.hypot(X - q[0], y - q[1]) / q[2]; if (z < 1.6) b += smooth(1.5, 0.2, z) * (1.25 + low * 1.4); } return b;
  };
}
/* o.grof = n: the same land on a grid n times as coarse, in a fraction of the time: for a picture beforehand of a very large world */
function genWorld(o) {
  const W = o.W, H = o.H, Z = o.grof || 1, seed = o.seed, N = W * H, g = newGround(W, H, seed); G = g; seedRnd(seed ^ 0x51ab3);
  const n1 = new Noise(seed * 7 + 1), n2 = new Noise(seed * 13 + 5), n3 = new Noise(seed * 29 + 11), n4 = new Noise(seed * 31 + 17), SZ = Math.min(W, H) * Z;
  // a larger world gets more mountain ranges, woods and seas, and only slightly larger ones
  const K1 = Math.pow(SZ / 224, 0.62) / SZ * Z, K2 = Math.pow(SZ / 224, 0.86) / SZ * Z;
  const kind = o.kind || 'continent', freq = kind === 'eilanden' ? 3.3 : kind === 'pangea' ? 1.25 : 1.9, land = kind === 'eilanden' ? 0.4 : kind === 'pangea' ? 0.56 : kind === 'terra' ? 0.47 : 0.5, terra = kind === 'terra' ? terraForm(seed, W / H) : null;
  const e = new Float32Array(N), mt = new Float32Array(N);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const u = x * K1, v = y * K1;
    const wx = n2.fbm(u * 1.7 + 3, v * 1.7 + 7, 3) * 0.38, wy = n2.fbm(u * 1.7 + 40, v * 1.7 + 11, 3) * 0.38;
    let b = n1.fbm((u + wx) * freq, (v + wy) * freq, 5, 0.52);
    const dx = Math.abs(x / (W - 1) * 2 - 1), dy = Math.abs(y / (H - 1) * 2 - 1);
    const d = Math.pow(Math.pow(dx, 2.6) + Math.pow(dy, 2.6), 1 / 2.6) + n2.fbm(u * 2.3 + 60, v * 2.3 + 80, 4) * 0.42;
    b -= (terra ? -terra(x / (W - 1), y / (H - 1), n2.fbm(u * 2.3 + 60, v * 2.3 + 80, 4), n4.fbm(u * 1.9 + 210, v * 1.9 + 130, 3)) : smooth(0.55, 1.12, d) * 0.72) + smooth(0.9, 0.985, Math.max(dx, dy)) * 2;
    if (kind === 'pangea') b += (0.6 - Math.sqrt(dx * dx + dy * dy)) * 0.4;
    const m = n3.ridged((u + wx * 0.7) * 1.75 + 9, (v + wy * 0.7) * 1.75 + 5, 4), mask = smooth(-0.1, 0.22, n3.fbm(u * 1.5 + 50, v * 1.5 + 20, 2));
    mt[i] = Math.pow(clamp((m - 0.7) / 0.3, 0, 1), 1.25) * mask;
    e[i] = b + n1.fbm(u * 9, v * 9, 3) * 0.12;
  }
  const quant = (arr, q) => { const s = Float32Array.from(arr).sort(); return s[clamp((q * s.length) | 0, 0, s.length - 1)]; };
  const sea = quant(e, 1 - land); let mx = -9, mn = 9; for (let i = 0; i < N; i++) { if (e[i] > mx) mx = e[i]; if (e[i] < mn) mn = e[i]; }
  const h = new Float32Array(N), isL = new Uint8Array(N), landH = [];
  for (let i = 0; i < N; i++) {
    if (e[i] > sea) { const q = (e[i] - sea) / (mx - sea); isL[i] = 1; h[i] = q * 0.34 + mt[i] * smooth(0.02, 0.22, q) * 0.9; landH.push(h[i]); }
    else h[i] = -(sea - e[i]) / (sea - mn);
  }
  // remove tiny ponds and specks
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; let c = 0; for (const [a, b] of DIR8) c += isL[i + a + b * W]; if (isL[i] && c < 2) { isL[i] = 0; h[i] = -0.02; } else if (!isL[i] && c > 6) { isL[i] = 1; h[i] = 0.02; } }
  const qP = quant(landH, 0.982), qM = quant(landH, 0.925), qH = quant(landH, 0.82);

  // ocean = water that touches the map edge
  const ocean = new Uint8Array(N), st = [];
  for (let x = 0; x < W; x++) { st.push(x, (H - 1) * W + x); } for (let y = 0; y < H; y++) { st.push(y * W, y * W + W - 1); }
  while (st.length) { const i = st.pop(); if (ocean[i] || isL[i]) continue; ocean[i] = 1; const x = i % W, y = (i / W) | 0; if (x) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y) st.push(i - W); if (y < H - 1) st.push(i + W); }

  // Water takes the route of least effort through a rough landscape. Because the roughness varies at every
  // scale and flowing uphill is very expensive, valleys gather the water and rivers wind like real ones.
  const rough = new Float32Array(N);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const u = x * K2, v = y * K2; rough[i] = 0.18 + 2.6 * Math.pow(clamp(0.5 + n1.fbm(u * 15 + 5, v * 15 + 3, 3, 0.6) * 1.05, 0, 1), 2.2) + hash2(i, seed) * 0.35; }
  const down = new Int32Array(N).fill(-1), dk = new Float32Array(N).fill(1e9), fin = new Uint8Array(N), order = [], hp = new Heap(N * 8);
  for (let i = 0; i < N; i++) if (ocean[i]) { fin[i] = 1; const x = i % W, y = (i / W) | 0; for (const [a, b] of DIR8) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && !ocean[Y * W + X]) { fin[i] = 0; dk[i] = 0; hp.push(0, i); break; } } }
  while (hp.n) {
    const i = hp.pop(); if (fin[i]) continue; fin[i] = 1; order.push(i); const x = i % W, y = (i / W) | 0;
    for (let k = 0; k < 8; k++) { const X = x + DIR8[k][0], Y = y + DIR8[k][1]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (fin[j] || ocean[j]) continue; const c = dk[i] + (k > 3 ? 1.414 : 1) * (isL[j] ? rough[j] : 0.1) + Math.max(0, h[i] - h[j]) * 170; if (c < dk[j]) { dk[j] = c; down[j] = i; hp.push(c, j); } }
  }
  const acc = new Float32Array(N);
  for (let k = order.length - 1; k >= 0; k--) { const i = order[k]; if (ocean[i]) continue; acc[i] += 0.35 + clamp(h[i] - 0.1, 0, 0.8) * 3.2; if (down[i] >= 0) acc[down[i]] += acc[i]; }
  const river = new Uint8Array(N); drawRivers({ W, H, N, SZ, seed, down, acc, order, ocean, isL, h, qM, river, g, n: n2, Z });

  // distance to water, for beaches, shallows and moisture
  const dw = new Float32Array(N).fill(99), dl = new Float32Array(N).fill(99);
  const spread = (d, src) => { const q = []; for (let i = 0; i < N; i++) if (src(i)) { d[i] = 0; q.push(i); } for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W, y = (i / W) | 0; if (d[i] > 14) continue; for (let z = 0; z < 4; z++) { const X = x + DIR8[z][0], Y = y + DIR8[z][1]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } } } };
  spread(dw, i => !isL[i] || river[i]); spread(dl, i => isL[i]);

  // Rain comes in from the sea on a westerly wind and falls when the land rises: behind mountains it is dry.
  const hum = new Float32Array(N), tmp = new Float32Array(N), DRY = Math.pow(224 / (W * Z / (terra ? 2 : 1)), 0.75) * Z;
  for (let y = 0; y < H; y++) { let q = 1; for (let x = 0; x < W; x++) { const i = y * W + x; if (!isL[i]) { q = Math.min(1, q + (ocean[i] ? 0.09 : 0.03) * Z); } else { const rise = x > 1 ? Math.max(0, Math.max(0, h[i]) - Math.max(0, h[i - 2])) : 0; q -= q * (0.0075 * DRY + rise * 1.5); q = Math.max(0.12, q + 0.0016 * DRY); } hum[i] = q; } }
  for (let pass = 0; pass < 3; pass++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0, c = 0; for (let k = -4; k <= 4; k += 2) { const Y = y + k; if (Y < 0 || Y >= H) continue; a += hum[Y * W + x]; c++; } tmp[y * W + x] = a / c; } hum.set(tmp); }
  const warm = o.climate === 'koud' ? -0.24 : o.climate === 'warm' ? 0.2 : 0;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const u = x * K2, v = y * K2, hi = h[i];
    let tp = 0.06 + 0.92 * (y / (H - 1)) + n4.fbm(x * K1 * 2.4, y * K1 * 2.4, 3) * 0.3 + warm; if (isL[i]) tp -= Math.max(0, hi - qH) * 0.75; tp = clamp(tp, 0, 1);
    let ms = 0.2 + hum[i] * 0.46 + n4.fbm(u * 2.8 + 70, v * 2.8 + 30, 4) * 0.8 + (isL[i] ? smooth(6, 0, dw[i]) * 0.14 : 0); ms = clamp(ms, 0, 1);
    g.temp[i] = tp * 255; g.moist[i] = ms * 255;
    let t;
    if (!isL[i]) {
      g.elev[i] = clamp(95 - Math.min(dl[i], 16) * 3.3 - (n2.fbm(u * 6 + 20, v * 6 + 60, 3) + 0.2) * 16, 30, 94);
      if (!ocean[i]) t = T.LAKE; else t = dl[i] <= 1.5 + n2.at(u * 14, v * 14) * 1.5 ? T.SHALLOW : dl[i] > 6 + n2.at(u * 9, v * 9) * 5 ? T.DEEP : T.SEA;
    } else {
      g.elev[i] = clamp(98 + Math.pow(clamp(hi, 0, 1), 0.85) * 185 - g.cut[i], 98, 255);
      const fo = n2.fbm(u * 7 + 90, v * 7 + 10, 3);
      if (hi > qP) t = T.PEAK; else if (hi > qM) t = T.MOUNTAIN; else if (hi > qH) t = T.HILL;
      else if (tp < 0.15) t = T.SNOW; else if (tp < 0.27) t = ms + fo * 0.8 > 0.52 ? T.FOREST : T.TUNDRA;
      else if (tp < 0.7) { if (ms > 0.72 && hi < 0.12 && fo > 0.02) t = T.SWAMP; else if (ms * 0.7 + fo * 1.1 > 0.355) t = T.FOREST; else t = fo < -0.17 && ms > 0.4 ? T.MEADOW : T.GRASS; }
      else { if (ms < 0.38) t = T.DESERT; else if (ms * 0.8 + fo > 0.56) t = T.JUNGLE; else t = ms > 0.55 ? T.GRASS : T.SAVANNA; }
      if (t !== T.PEAK && t !== T.MOUNTAIN && t !== T.HILL && t !== T.SNOW) { let s = 99; for (let z = 0; z < 8; z++) { const X = x + DIR8[z][0], Y = y + DIR8[z][1]; if (X >= 0 && Y >= 0 && X < W && Y < H && ocean[Y * W + X]) s = 1; } if (s === 1 && n1.at(u * 11, v * 11) > -0.28) t = T.BEACH; }
      if (river[i] && t !== T.PEAK) t = T.RIVER;
    }
    g.terr[i] = t;
  }
  // smooth out single odd tiles between biomes
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, t = g.terr[i]; if (t < T.GRASS || t >= T.HILL) continue; let same = 0; const cnt = {};
    for (const [a, b] of DIR8) { const q = g.terr[i + a + b * W]; if (q === t) same++; else if (q >= T.GRASS && q < T.HILL) cnt[q] = (cnt[q] || 0) + 1; }
    if (same < 3) { let bt = t, bc = 3; for (const k in cnt) if (cnt[k] > bc) { bc = cnt[k]; bt = +k; } g.terr[i] = bt; }
  }
  // plants, rocks and ore
  const dens = []; dens[T.FOREST] = 0.78; dens[T.JUNGLE] = 0.86; dens[T.GRASS] = 0.035; dens[T.MEADOW] = 0.02; dens[T.SAVANNA] = 0.06; dens[T.DESERT] = 0.02; dens[T.SWAMP] = 0.28; dens[T.TUNDRA] = 0.05; dens[T.SNOW] = 0.03; dens[T.HILL] = 0.1; dens[T.BEACH] = 0.03;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const t = g.terr[i], tp = g.temp[i], r = rnd(); if (isWater(t) || t === T.PEAK) continue;
    const gl = n3.fbm(x * K2 * 16, y * K2 * 16, 2);
    if (t === T.MOUNTAIN) { if (r < 0.05) { g.feat[i] = F.IRON; g.grow[i] = 255; } else if (r < 0.064) { g.feat[i] = F.GOLD; g.grow[i] = 255; } continue; }
    let d = dens[t] || 0; if (t === T.FOREST || t === T.JUNGLE) d *= gl < -0.24 ? 0.12 : 1; if (t === T.BEACH && tp < 150) d = 0; if (t === T.SNOW && gl > 0.02) d = 0.5;
    if (r < d) { g.feat[i] = wildTree(t, tp); g.grow[i] = 150 + rint(106); }
    else if (t === T.HILL) { const q = rnd(); if (q < 0.12) { g.feat[i] = F.ROCK; g.grow[i] = 255; } else if (q < 0.145) { g.feat[i] = F.IRON; g.grow[i] = 255; } else if (q < 0.151) { g.feat[i] = F.GOLD; g.grow[i] = 255; } }
    else if ((t === T.GRASS || t === T.MEADOW || t === T.FOREST || t === T.TUNDRA || t === T.SAVANNA) && rnd() < (t === T.FOREST ? 0.16 : 0.028)) { g.feat[i] = t === T.FOREST && chance(0.35) ? F.MUSH : F.BUSH; g.grow[i] = 120 + rint(136); }
    else if (rnd() < 0.006 && t !== T.SWAMP) { g.feat[i] = F.ROCK; g.grow[i] = 255; }
    else if (t === T.MEADOW && rnd() < 0.3) { g.feat[i] = F.FLOWER; g.grow[i] = 255; }
    if (!g.feat[i] && dw[i] <= 1 && t !== T.BEACH && t !== T.SNOW && rnd() < 0.2) { g.feat[i] = F.REED; g.grow[i] = 255; }
  }
  for (let i = 0; i < N; i++) calcCost(i);
  delete g.cut; buildRegions(); seaFloor(g);
  return g;
}

/* Turns the drainage tree into rivers: first the main stream from mouth to source, then its side streams.
   Every stream gets rounded bends and meanders (wider in flat land), and grows wider towards the sea. */
function drawRivers(o) {
  const { W, H, N, SZ, seed, down, acc, order, ocean, isL, h, qM, river, g, n, Z = 1 } = o, TH = 300 * Math.pow(SZ / 224, 0.7) * (Z > 1 ? 2.6 / (Z * Z) : 1), up = new Map();
  for (const i of order) { const d = down[i]; if (d >= 0 && acc[i] > TH * 0.16) { let a = up.get(d); if (!a) up.set(d, a = []); a.push(i); } }
  for (const a of up.values()) a.sort((p, q) => acc[q] - acc[p]);
  const pos = new Map(), stack = []; const mouths = []; for (const i of order) if (!ocean[i] && isL[i] && acc[i] > TH && down[i] >= 0 && ocean[down[i]]) mouths.push(i); mouths.sort((p, q) => acc[q] - acc[p]); for (const m of mouths) stack.push([m, down[m]]);
  g.flow = new Uint8Array(N); g.riv = []; let nr = 0;
  while (stack.length) {
    const [s0, from] = stack.pop(), pts = [], fl = [], cells = []; const f0 = pos.get(from) || [from % W + 0.5, ((from / W) | 0) + 0.5]; pts.push(f0); fl.push(acc[s0]);
    let c = s0, big = true;
    while (c >= 0) { cells.push(c); pts.push([c % W + 0.5, ((c / W) | 0) + 0.5]); fl.push(acc[c]); const ch = up.get(c); if (!ch) break; let nx = -1; for (const q of ch) { if (nx < 0) nx = q; else if (acc[q] > TH) stack.push([q, c]); } if (nx < 0 || h[c] > qM || (acc[nx] < TH && acc[nx] < TH * 0.16)) break; c = nx; }
    if (pts.length < 9) continue; nr++;
    // round off the staircase of tiles
    let P = pts.map(p => p.slice()); const L = P.length;
    for (let k = 0; k < 4; k++) { const Q = P.map(p => p.slice()); for (let i = 1; i < L - 1; i++) { Q[i][0] = (P[i - 1][0] + P[i][0] * 2 + P[i + 1][0]) / 4; Q[i][1] = (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4; } P = Q; }
    // meanders: bends swing left and right, wide in the lowlands and tight in the hills
    const ph = hash2(s0, seed) * 6.28, wl = 9 + hash2(s0, seed + 1) * 6, R = []; let len = 0, phase = ph;
    for (let i = 0; i < L; i++) {
      const a = P[Math.max(0, i - 2)], b = P[Math.min(L - 1, i + 2)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; if (i) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      const cc = cells[Math.max(0, i - 1)], flat = 1 - smooth(0.05, 0.3, h[cc]), size = clamp(Math.sqrt(fl[i] / TH), 0.5, 3), nz = n.at(P[i][0] * 0.09 + 7, P[i][1] * 0.09 + 3); phase += (i ? Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) : 0) * 6.283 / (wl * (0.75 + size * 0.28)) * (1 + nz * 0.7);
      const env = smooth(0, 5, i) * smooth(0, 4, L - 1 - i), am = (0.5 + flat * 1.5) * (0.75 + size * 0.3) * (0.7 + nz) * env, off = Math.sin(phase) * am + n.at(P[i][0] * 0.3, P[i][1] * 0.3 + 40) * 1.1 * env;
      R.push([P[i][0] - ty * off, P[i][1] + tx * off]);
    }
    for (let i = 1; i < L; i++) pos.set(cells[i - 1], R[i]);
    const line = []; for (let i = 0; i < L; i++) line.push(Math.round(R[i][0] * 100) / 100, Math.round(R[i][1] * 100) / 100, Math.round(clamp(0.15 + Math.sqrt(fl[i] / TH) * 0.27, 0.2, 1.75) * (i < 5 ? 1.5 - i * 0.1 : 1) * 100) / 100); g.riv.push(line);
    // paint the bed
    for (let i = 1; i < L; i++) {
      const [ax, ay] = R[i - 1], [bx, by] = R[i], d = Math.hypot(bx - ax, by - ay), st = Math.max(1, Math.ceil(d / 0.35)), size = Math.sqrt(fl[i] / TH), rad = size < 1.5 ? 0 : Math.min(1.7, 0.45 + (size - 1.5) * 0.42) * (i < 5 ? 1.35 - i * 0.07 : 1);
      for (let k = 0; k <= st; k++) {
        const x = lerp(ax, bx, k / st), y = lerp(ay, by, k / st), put = (X, Y) => { if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) return; const j = Y * W + X; if (!isL[j]) return; river[j] = 1; g.flow[j] = Math.max(g.flow[j], clamp(size * 62, 24, 255)); }; put(x | 0, y | 0);
        if (rad > 0.4) for (let Y = Math.floor(y - rad); Y <= y + rad; Y++) for (let X = Math.floor(x - rad); X <= x + rad; X++) if (dist2(X + 0.5, Y + 0.5, x, y) < rad * rad) put(X, Y);
      }
    }
  }
  // rivers cut a gentle valley
  const cut = new Float32Array(N); for (let i = 0; i < N; i++) if (river[i]) { const x = i % W, y = (i / W) | 0, z = 3 + g.flow[i] / 60; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = z * (1 - Math.hypot(a, b) / 4); if (q > cut[Y * W + X]) cut[Y * W + X] = q; } } g.cut = cut; g.rivers = nr;
}

/* land that hangs together gets one number, so we never search for impossible routes.
   A bridge over a lake, the sea or a canal belongs to the land, so both banks are one land. Ships pass under it: the water on both sides is one water (shipWater(i) says where a ship can be) */
const shipWater = i => { const t = G.terr[i]; return t <= T.LAKE && t !== T.RIVER; };
/* connected pieces of a mask, row by row: whole stretches of tiles are joined with the stretches they touch in the row above. Ten times as fast as walking from tile to tile, which counts on a map
   of two million tiles. diag = corners touch too. each(first tile, length, root) is called for every stretch, in reading order */
const RUN = { m: null, a: new Int32Array(4096), n: new Int32Array(4096), p: new Int32Array(4096) };
function joinRuns(M, W, H, diag, each) {
  let A = RUN.a, L = RUN.n, P = RUN.p, n = 0, p0 = 0, p1 = 0; const find = k => { while (P[k] !== k) { P[k] = P[P[k]]; k = P[k]; } return k; };
  for (let y = 0; y < H; y++) {
    const row = y * W, end = row + W, n0 = n; let i = row, q = p0;
    while (i < end) {
      if (!M[i]) { i++; continue; } const s = i; while (i < end && M[i]) i++; if (n === A.length) { const g = a => { const b = new Int32Array(a.length * 2); b.set(a); return b; }; A = RUN.a = g(A); L = RUN.n = g(L); P = RUN.p = g(P); }
      A[n] = s; L[n] = i - s; P[n] = n; const a = s - W - diag, b = i - 1 - W + diag; while (q < p1 && A[q] + L[q] - 1 < a) q++; for (let k = q; k < p1 && A[k] <= b; k++) { const u = find(k), v = find(n); if (u !== v) { if (u < v) P[v] = u; else P[u] = v; } } n++;
    } p0 = n0; p1 = n;
  }
  for (let k = 0; k < n; k++) each(A[k], L[k], find(k));
}
/* which tiles can be reached from each other on foot (positive numbers) and which water by boat (negative numbers) */
function buildRegions() {
  const g = G, { W, H, N } = g, r = g.region, te = g.terr, ro = g.road, M = RUN.m && RUN.m.length === N ? RUN.m : RUN.m = new Uint8Array(N), ok = Uint8Array.from(TERR, t => t.cost ? 1 : 0), wet = Uint8Array.from(TERR, (t, k) => k <= T.LAKE && k !== T.RIVER ? 1 : 0); let id = 0, no = new Map();
  for (let i = 0; i < N; i++) M[i] = ok[te[i]] || ro[i] === 3 ? 1 : 0; r.fill(0); g.regionSize = [0]; joinRuns(M, W, H, 1, (s, n, q) => { let k = no.get(q); if (!k) { no.set(q, k = ++id); g.regionSize[k] = 0; } g.regionSize[k] += n; r.fill(k, s, s + n); });
  /* water bodies for boats; under a bridge the water goes on, although the bridge itself counts as land */
  for (let i = 0; i < N; i++) M[i] = wet[te[i]]; id = 0; no = new Map(); g.waterSize = [0]; const wait = new Map(); joinRuns(M, W, H, 0, (s, n, q) => { let k = no.get(q); if (!k) { let free = false; for (let i = s; i < s + n; i++) if (!r[i]) { free = true; break; } if (!free) { wait.set(q, (wait.get(q) || 0) + n); return; } no.set(q, k = ++id); g.waterSize[k] = wait.get(q) || 0; } g.waterSize[k] += n; for (let i = s; i < s + n; i++) if (!r[i]) r[i] = -k; });
  g.regionDirty = false;
}

/* ------------------------------------------------------------------ path finding (A*) */
const PF = { g: null, from: null, stamp: null, done: null, id: 0, heap: null, n: 0, calls: 0, nodes: 0, nb: null }, NBA = [0, 0, 0, 0, 0, 0, 1, 1], NBB = [0, 0, 0, 0, 2, 3, 2, 3];   // the two straight steps beside every slanted one
function pfInit() { const N = G.N; if (PF.n !== N) { PF.n = N; PF.g = new Float32Array(N); PF.from = new Int32Array(N); PF.stamp = new Int32Array(N); PF.done = new Int32Array(N); PF.heap = new Heap(N + 64); PF.id = 0; } if (!PF.nb || PF.nb[2] !== G.W) PF.nb = Int32Array.from(DIR8, d => d[0] + d[1] * G.W); }

/* walks a straight line; returns true when nothing is in the way and the ground is even */
function clearLine(x0, y0, x1, y1) {
  const g = G, W = g.W, c = g.cost; let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, er = dx - dy, x = x0, y = y0;
  for (let k = 0; k < 64; k++) { const q = c[y * W + x]; if (q === 0 || q > 7) return false; if (x === x1 && y === y1) return true; const e2 = er * 2; if (e2 > -dy) { er -= dy; x += sx; } if (e2 < dx) { er += dx; y += sy; } }
  return false;
}
function linePath(x0, y0, x1, y1) {
  const W = G.W, out = []; let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, er = dx - dy, x = x0, y = y0;
  while (!(x === x1 && y === y1)) { const e2 = er * 2; if (e2 > -dy) { er -= dy; x += sx; } if (e2 < dx) { er += dx; y += sy; } out.push(y * W + x); }
  return out;
}
/* returns a list of tile indexes to walk, [] when already there, null when there is no way */
function findPath(sx, sy, tx, ty, limit = 1400, near = 0) {
  const g = G, W = g.W, cost = g.cost;
  sx = clamp(sx | 0, 1, W - 2); sy = clamp(sy | 0, 1, g.H - 2); tx = clamp(tx | 0, 1, W - 2); ty = clamp(ty | 0, 1, g.H - 2);   // the outer edge is always deep sea
  const s = sy * W + sx, goal = ty * W + tx; if (s === goal) return [];
  if (!near && cost[goal] === 0) near = 1.5;
  const rs = g.region[s], rg = g.region[goal]; if (!near && rs > 0 && rg > 0 && rs !== rg) return null;
  const ax0 = sx > tx ? sx - tx : tx - sx, ay0 = sy > ty ? sy - ty : ty - sy, D = ax0 > ay0 ? ax0 : ay0;
  if (D < 6 && (!near || cost[goal]) && clearLine(sx, sy, tx, ty)) { const p = linePath(sx, sy, tx, ty); if (near >= 1) p.pop(); return p; }
  pfInit(); PF.calls++;
  const id = ++PF.id, gg = PF.g, from = PF.from, stamp = PF.stamp, done = PF.done, K = PF.heap.k, V = PF.heap.v, cap = PF.heap.cap, nb = PF.nb, near2 = near ? near * near + 0.01 : -1;
  const hs = D > 40 ? 3.4 : 3.6; // a little greedy: much faster, still sensible
  let hn = 1, n = 0, best = -1, bestH = 1e9, end = -1; gg[s] = 0; stamp[s] = id; from[s] = -1; K[0] = 0; V[0] = s;
  while (hn > 0) {
    const i = V[0]; hn--;
    if (hn > 0) { const key = K[hn], val = V[hn]; let q = 0; for (;;) { let c = q * 2 + 1; if (c >= hn) break; if (c + 1 < hn && K[c + 1] < K[c]) c++; if (K[c] >= key) break; K[q] = K[c]; V[q] = V[c]; q = c; } K[q] = key; V[q] = val; }
    if (done[i] === id) continue; done[i] = id;
    const y = (i / W) | 0, x = i - y * W, dx = x > tx ? x - tx : tx - x, dy = y > ty ? y - ty : ty - y;
    if (i === goal || dx * dx + dy * dy <= near2) { end = i; break; }
    const hh = dx > dy ? dx + 0.414 * dy : dy + 0.414 * dx; if (hh < bestH) { bestH = hh; best = i; }
    if (++n > limit) break;
    const gi = gg[i];
    for (let k = 0; k < 8; k++) {
      const j = i + nb[k], c = cost[j]; if (c === 0 || done[j] === id) continue;
      if (k > 3) { if (cost[i + nb[NBA[k]]] === 0 || cost[i + nb[NBB[k]]] === 0) continue; }   // no cutting corners of houses
      const ng = gi + (k > 3 ? c * 1.414 : c);
      if (stamp[j] !== id || ng < gg[j]) {
        stamp[j] = id; gg[j] = ng; from[j] = i; if (hn >= cap) continue;
        const Y = (j / W) | 0, X = j - Y * W, a = X > tx ? X - tx : tx - X, b = Y > ty ? Y - ty : ty - Y, key = ng + hs * (a > b ? a + 0.414 * b : b + 0.414 * a);
        let q = hn++; while (q > 0) { const u = (q - 1) >> 1; if (K[u] <= key) break; K[q] = K[u]; V[q] = V[u]; q = u; } K[q] = key; V[q] = j;
      }
    }
  }
  PF.nodes += n;
  if (end < 0) { if (n > limit && best >= 0 && best !== s) end = best; else return null; }   // very far: walk the first part, then look again
  let m = 0; for (let i = end; i !== s && i >= 0; i = from[i]) m++;
  const out = new Array(m); for (let i = end; m > 0; i = from[i]) out[--m] = i; return out;
}
/* boats: plain search over water tiles */
function findWaterPath(s, goal, limit = 9000) {
  const g = G, W = g.W, H = g.H; if (s === goal) return []; if (g.region[s] >= 0 || g.region[s] !== g.region[goal]) return null; pfInit();
  const id = ++PF.id, gg = PF.g, from = PF.from, stamp = PF.stamp, done = PF.done, hp = PF.heap, tx = goal % W, ty = (goal / W) | 0; hp.clear();
  const hf = (x, y) => { const a = Math.abs(x - tx), b = Math.abs(y - ty); return 1.05 * (a > b ? a + 0.414 * b : b + 0.414 * a); };
  gg[s] = 0; stamp[s] = id; from[s] = -1; hp.push(0, s); let n = 0, ok = false;
  while (hp.n) {
    const i = hp.pop(); if (done[i] === id) continue; done[i] = id; if (i === goal) { ok = true; break; } if (++n > limit) break; const x = i % W, y = (i / W) | 0;
    for (let k = 0; k < 8; k++) { const X = x + DIR8[k][0], Y = y + DIR8[k][1]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (g.region[j] >= 0 || done[j] === id) continue; if (k > 3 && (g.region[y * W + X] >= 0 || g.region[Y * W + x] >= 0)) continue; const ng = gg[i] + (k > 3 ? 1.414 : 1) * (g.terr[j] === T.SHALLOW ? 1.3 : 1); if (stamp[j] !== id || ng < gg[j]) { stamp[j] = id; gg[j] = ng; from[j] = i; hp.push(ng + hf(X, Y), j); } }
  }
  if (!ok) return null; const out = []; for (let i = goal; i !== s; i = from[i]) out.push(i); out.reverse(); return out;
}

/* nearest tile around (x,y) for which test(index) holds */
function nearestTile(x, y, r, test) {
  const g = G, W = g.W, H = g.H, n = RING.upto(Math.min(r, RING.R)); x |= 0; y |= 0;
  for (let k = 0; k < n; k++) { const X = x + RING.dx[k], Y = y + RING.dy[k]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const i = Y * W + X; if (test(i, X, Y)) return i; }
  return -1;
}
function countTiles(x, y, r, test) { const g = G, n = RING.upto(Math.min(r, RING.R)); let c = 0; for (let k = 0; k < n; k++) { const X = (x | 0) + RING.dx[k], Y = (y | 0) + RING.dy[k]; if (X < 0 || Y < 0 || X >= g.W || Y >= g.H) continue; if (test(Y * g.W + X)) c++; } return c; }
