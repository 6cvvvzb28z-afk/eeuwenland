'use strict';
/* The land has a real height on every tile: G.elev, 0..255. Sea level is 97, plains lie around 98 to 135, hills, mountains and peaks above that.
   Here: digging craters (landDig), heaping up land (landRaise), tearing it open (landCrack), and the water that runs into a hole when a sea, a lake or a river touches it.
   G.pit marks dug ground, S.pits remembers every pit: {x, y, r, f: floor, l: lip, w: water surface (same scale as the height), t, src: real water feeds it, god: until when poured in water stays}. */

const SEA_LEVEL = 97;
/* from which height the land counts as hill, mountain and peak in this world: [hill, mountain, peak] */
function landBands() {
  if (S && S.bands) return S.bands; const q = [[], [], []]; for (let i = 0; i < G.N; i += 3) { const t = G.terr[i]; if (t >= T.HILL && t <= T.PEAK) q[t - T.HILL].push(G.elev[i]); }
  const at = (a, d) => { if (a.length < 8) return d; a.sort((x, y) => x - y); return a[(a.length * 0.06) | 0]; }; let h = at(q[0], 137), m = Math.max(h + 6, at(q[1], 149)), p = Math.max(m + 8, at(q[2], 168)); const b = [h, m, p]; if (S) S.bands = b; return b;
}
/* the kind of ground that belongs to a height */
function landKind(e, flat) { const b = landBands(); return e >= b[2] ? T.PEAK : e >= b[1] ? T.MOUNTAIN : e >= b[0] ? T.HILL : flat; }
/* height at any point, flowing smoothly from tile to tile */
function landHeight(x, y) { const g = G, fx = clamp(x - 0.5, 0, g.W - 1.001), fy = clamp(y - 0.5, 0, g.H - 1.001), x0 = fx | 0, y0 = fy | 0, i = y0 * g.W + x0, u = fx - x0, v = fy - y0, e = g.elev; return (e[i] * (1 - u) + e[i + 1] * u) * (1 - v) + (e[i + g.W] * (1 - u) + e[i + g.W + 1] * u) * v; }

/* people and animals step aside when their ground turns into water or rock */
function landShoo(i) {
  const x = i % G.W, y = (i / G.W) | 0; near(x + 0.5, y + 0.5, 0.8, false, p => { const j = nearestTile(x, y, 30, q => G.cost[q] > 0 && !isWater(G.terr[q])); if (j >= 0) { p.x = j % G.W + 0.5; p.y = ((j / G.W) | 0) + 0.5; p.path = null; p.g = ''; p.t = 0.2; p.inside = 0; } });
  near(x + 0.5, y + 0.5, 0.8, true, a => { if (a.k === 'draak' || beastFloats(a)) return; const j = nearestTile(x, y, 30, q => G.cost[q] > 0 && !isWater(G.terr[q])); if (j >= 0) { a.x = j % G.W + 0.5; a.y = ((j / G.W) | 0) + 0.5; } });
}
/* a building that stands in the way; the heart of a village takes the village with it */
function landClear(i, hard) {
  const b = G.bld[i] && S.bById.get(G.bld[i]); if (!b) return; if (b.type === 'fire') { if (!hard) return; const t = S.tById.get(b.town); if (t) { for (const p of t.people.slice()) { leaveTown(p); p.wait = S.time + 2; p.path = null; p.g = ''; } dropTown(t); } return; }
  removeBuilding(b, true);
}

/* soft noise between 0 and 1: slopes and ridges instead of loose blocks */
const landNoise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (hash2(a, b) * (1 - s) + hash2(a + 1, b) * s) * (1 - t) + (hash2(a, b + 1) * (1 - s) + hash2(a + 1, b + 1) * s) * t; };
/* A crater: radius r tiles, depth in height units, with a raised rim unless o.rim === 0.
   o.ground: what the floor becomes (default ash), o.burn === 0: no scorch marks, o.keep: leave buildings alone, o.pit === 0: do not remember it as a pit.
   People are not hurt here: that is up to the power that digs. Returns the number of tiles changed. */
function landDig(cx, cy, r, depth, o = {}) {
  const g = G, W = g.W, x0 = Math.floor(cx), y0 = Math.floor(cy), rim = o.rim === 0 ? 0 : o.rim || 0.2, R = r * (rim ? 1.45 : 1) + 0.6, Ri = Math.ceil(R), floor0 = o.ground === undefined ? T.ASH : o.ground, bands = landBands();
  if (!g.pit) g.pit = new Uint8Array(g.N); let ch = 0, lo = 255, lip = 0, ln = 0; const low = [];
  /* a great crater is one smooth bowl: the streets and terraces that were there are blown flat, and its edge has ridges that point outward */
  const great = rim && r > 6, n1 = great ? Math.min(0.18, 5 / depth) : 0.18, p1 = cx * 1.7 + cy, p2 = cy * 2.3 - cx; let mid = 0; if (great) { let a = 0, n = 0; discRing(cx, cy, r * 1.4, i => { if (!isWater(g.terr[i])) { a += g.elev[i]; n++; } }, r * 0.9); if (n > 20) { mid = a / n; depth = Math.min(depth, Math.max(40, mid - 26)); } }          /* never a flat floor: that is where the lake lies round */
  for (let dy = -Ri; dy <= Ri; dy++) for (let dx = -Ri; dx <= Ri; dx++) {
    const X = x0 + dx, Y = y0 + dy; if (X < 1 || Y < 1 || X >= W - 1 || Y >= g.H - 1) continue; const d = Math.hypot(X + 0.5 - cx, Y + 0.5 - cy); if (d > R) continue;
    const i = Y * W + X, an = great ? Math.atan2(dy, dx) : 0, q = d / Math.max(0.5, r) + (r > 1.5 ? ((hash2(X * 7 + 3, Y * 13 + 1) - 0.5) * n1 + (great ? (landNoise(X / 3.3 + 40, Y / 3.3 + 9) - 0.5) * 0.17 + Math.sin(an * 11 + p1) * Math.sin(an * 5 + p2) * 0.055 : 0)) * smooth(0.55, 1, d / r) : 0), t = g.terr[i]; let e0 = g.elev[i], dh; if (mid && q < 1 && !isWater(t)) e0 += (mid - e0) * 0.8 * (1 - q * q);
    if (q < 1) dh = -depth * (1 - q * q) - 0.5; else if (rim && q < 1.45) dh = depth * rim * Math.sin((q - 1) / 0.45 * Math.PI); else { if (!isWater(t)) { lip += e0; ln++; } continue; }
    if (isWater(t) && !((t === T.RIVER || t === T.LAKE && (g.pit[i] || !realWater(i))) && q < 1 && depth > 12)) { if (dh < 0) { const e = Math.max(22, Math.round(e0 + dh * 0.5)); g.elev[i] = e; if (t === T.SHALLOW && e < 78) setTerr(i, T.SEA); else if (t === T.SEA && e < 50) setTerr(i, T.DEEP); ch++; } continue; }
    const e = clamp(Math.round(e0 + dh), 24, 255); if (q < 1) {
      if (!o.keep && g.bld[i]) landClear(i, dh < -9); if (g.feat[i] && (great || g.feat[i] !== F.GRAVE)) { if (g.feat[i] === F.GRAVE) S.graves.delete(i); setFeat(i, 0, 0); } if (g.road[i]) setRoad(i, 0); g.wear[i] = 0; if (o.burn !== 0) g.scorch[i] = 255;
      g.elev[i] = e; g.pit[i] = 1; if (!g.bld[i]) setTerr(i, e >= bands[2] ? T.PEAK : e >= bands[1] ? T.MOUNTAIN : e >= bands[0] ? T.HILL : floor0); if (e < lo) lo = e; low.push(i); markChunk(i);
    } else { g.elev[i] = e; if (t < T.HILL && t !== T.BEACH && e >= bands[0] + 3 && !g.bld[i] && depth > 30) { if (isTree(g.feat[i])) setFeat(i, 0, 0); setTerr(i, T.HILL); } lip += e0; ln++; markChunk(i); }
    ch++;
  }
  if (!ch) return 0; g.dirtyE = g.dirtyB = true;
  if (o.pit !== 0 && low.length && depth >= 5) pitAdd({ x: cx, y: cy, r: r + 0.5, f: lo, l: Math.max(lo + 2, ln ? Math.round(lip / ln) : lo + depth), w: lo, t: S.time, src: 0 });
  if (low.length) inflow(cx, cy, r, o.flow === undefined ? 0.6 : o.flow, o.hot);          /* water that lies next to the hole runs in */
  return ch;
}
/* Heaping up: a dome of the given height. o.ground: what flat land becomes. Peaks and mountains push buildings and people away. */
function landRaise(cx, cy, r, height, o = {}) {
  const g = G, W = g.W, x0 = Math.floor(cx), y0 = Math.floor(cy), Ri = Math.ceil(r + 0.6), bands = landBands(); let ch = 0;
  for (let dy = -Ri; dy <= Ri; dy++) for (let dx = -Ri; dx <= Ri; dx++) {
    const X = x0 + dx, Y = y0 + dy; if (X < 1 || Y < 1 || X >= W - 1 || Y >= g.H - 1) continue; const d = Math.hypot(X + 0.5 - cx, Y + 0.5 - cy), q = d / Math.max(0.5, r) + (r > 1.5 ? (hash2(X * 5 + 1, Y * 11 + 7) - 0.5) * 0.22 : 0); if (q >= 1) continue;
    const i = Y * W + X, t = g.terr[i], e0 = g.elev[i], e = Math.min(255, Math.round(e0 + height * Math.pow(1 - q * q, 1.3) + 0.5)); if (e === e0) continue; g.elev[i] = e; if (g.pit) g.pit[i] = 0; ch++; markChunk(i);
    if (isWater(t)) { if (e > SEA_LEVEL) { setTerr(i, e >= bands[0] ? landKind(e, T.HILL) : e <= SEA_LEVEL + 4 ? T.BEACH : o.ground === undefined ? baseTerr(i) : o.ground); } else if (t === T.DEEP && e >= 50) setTerr(i, T.SEA); else if (t === T.SEA && e >= 78) setTerr(i, T.SHALLOW); continue; }
    const nt = landKind(e, o.ground === undefined ? (t >= T.HILL && t <= T.PEAK || t === T.ASH ? baseTerr(i) : t) : o.ground); if (nt === t) continue;
    if (nt === T.MOUNTAIN || nt === T.PEAK) { if (g.bld[i]) landClear(i, true); if (g.bld[i]) continue; if (isTree(g.feat[i]) || g.feat[i] === F.BUSH || g.feat[i] === F.FLOWER) setFeat(i, 0, 0); if (g.road[i]) setRoad(i, 0); if (nt === T.PEAK) landShoo(i); }
    setTerr(i, nt);
  }
  if (ch) { g.dirtyE = g.dirtyB = true; if (S.pits) S.pits = S.pits.filter(p => Math.hypot(p.x - cx, p.y - cy) > r * 0.6 || height < 8); } return ch;
}
/* A fissure from one point to another: w tiles wide, with a ragged course */
function landCrack(xa, ya, xb, yb, w, depth, o = {}) {
  const len = Math.hypot(xb - xa, yb - ya), n = Math.max(1, Math.ceil(len / Math.max(0.6, w * 0.7))), nx = -(yb - ya) / (len || 1), ny = (xb - xa) / (len || 1); let ch = 0, off = 0;
  for (let k = 0; k <= n; k++) { const t = k / n; off = clamp(off + (hash2(k * 31 + (xa | 0), (ya | 0) + k) - 0.5) * w * 1.1, -w * 1.6, w * 1.6); ch += landDig(lerp(xa, xb, t) + nx * off, lerp(ya, yb, t) + ny * off, w * (0.75 + hash2(k, 77) * 0.5), depth * (0.6 + hash2(k, 5) * 0.5), Object.assign({ rim: 0, burn: 0 }, o)); }
  return ch;
}

/* ---- pits ---- */
function pitAdd(p) {
  if (!S.pits) S.pits = []; const L = S.pits;
  for (let k = L.length - 1; k >= 0; k--) { const q = L[k], d = Math.hypot(q.x - p.x, q.y - p.y); if (d < Math.max(q.r, p.r) * 0.75) { const far = Math.max(q.r, p.r, d + Math.min(q.r, p.r)), fed = q.src || p.src ? 1 : 0; p = { x: q.r > p.r ? q.x : p.x, y: q.r > p.r ? q.y : p.y, r: Math.min(far, Math.max(q.r, p.r) * 1.5), f: Math.min(q.f, p.f), l: Math.min(q.l, p.l) > Math.min(q.f, p.f) + 2 ? Math.min(q.l, p.l) : Math.max(q.l, p.l), w: fed ? Math.max(q.src ? q.w : 0, p.src ? p.w : 0) : Math.min(q.f, p.f), t: p.t, src: fed, flow: Math.max(q.flow || 0, p.flow || 0) }; L.splice(k, 1); } }          // digging in a pit throws out the rainwater a god poured in
  L.push(p); if (L.length > 260) { let b = 0; for (let k = 1; k < L.length; k++) if (L[k].r < L[b].r) b = k; L.splice(b, 1); } p.shown = Math.round(p.w); if (!p.src && !(p.flow > S.time)) pitWater(p);
}
/* lay the water of one pit on the map: tiles below the surface become water, tiles above it fall dry again and turn green */
function pitWater(p) {
  const g = G, W = g.W, R = Math.ceil(p.r + 1), x0 = Math.floor(p.x), y0 = Math.floor(p.y); if (!g.pit) return; let n = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const X = x0 + dx, Y = y0 + dy; if (X < 1 || Y < 1 || X >= W - 1 || Y >= g.H - 1 || dx * dx + dy * dy > (p.r + 1) * (p.r + 1)) continue; const i = Y * W + X; if (g.pit[i] !== 1) continue; const t = g.terr[i], e = g.elev[i];
    if (e < p.w - 0.5 && p.w > p.f + 0.5) { if (!isWater(t) && !g.bld[i] && t !== T.LAVA) { landShoo(i); wetTile(i, T.LAKE); n++; } }
    else if (t === T.LAKE && e >= p.w - 0.5) { let other = false; for (const q of S.pits) if (q !== p && q.w > e + 0.5 && Math.hypot(q.x - X, q.y - Y) <= q.r + 1) { other = true; break; } if (!other) { wetTile(i, landKind(e, baseTerr(i))); n++; } }
  }
  p.shown = Math.round(p.w); if (n) g.dirtyB = true; return n;
}
/* Rain does not fill a pit: the ground drinks it. Water stays where a sea, a lake or a river feeds it; what a god poured in stays some years and then sinks away in a few days */
function pitsTick(dt) {
  const L = S.pits; if (!L || !L.length) return; if (S.pitV !== 2) pitsOld();
  if (S.pitD !== DN) { S.pitD = DN; for (const p of L.slice()) if (!p.src && !(p.flow > S.time) && flowSrc(p.x, p.y, p.r).length) inflow(p.x, p.y, p.r, 0.5); }          /* somebody dug a way for the water to an old pit */
  for (const p of L) {
    if (p.flow > S.time) continue; if (p.add > 0) { const a = Math.min(p.add, dt * 1.2); p.add = p.add - a < 0.01 ? 0 : p.add - a; if (!p.src) p.w = clamp(Math.max(p.w, p.f) + a, p.f, p.l - 1); }          /* p.add: water that is still pouring in */
    else if (p.src || !(p.w > p.f + 0.5) || p.god > S.time) continue; else p.w = Math.max(p.f, p.w - dt * Math.max(8, p.l - p.f) / (DAY * (S.drought > S.time ? 1.5 : 2.5)));
    if (Math.round(p.w) !== p.shown) pitWater(p);
  }
}
/* a power pours water on a place: every pit within reach gets `amount` height units of water, and keeps it for two years */
function landWet(x, y, r, amount) { let n = 0; if (S.pits) for (const p of S.pits) if (Math.hypot(p.x - x, p.y - y) <= r + p.r) { p.add = Math.min(60, (p.add || 0) + amount); p.god = S.time + YEAR * 2; n++; } return n; }
/* how full a pit is, 0..1 */
const pitFull = p => clamp((p.w - p.f) / Math.max(1, p.l - 1 - p.f), 0, 1);

/* ---- running water ----
   All water runs on the time of the game and at one pace: its front moves a tile in FLOWT seconds, however large or deep the hole is. First it runs down to the lowest place,
   then the pool there rises until it stands as high as the water it comes from; POOLT seconds for every tile that the pool gets wider.
   S.flows {x, y, r: the hole, at: when it breaks in, src: [tile, level, sea or not, ...] where it comes in, q: [tile, second, 1 = sea + 2 = running stream, ...] in the order in which it gets there, k: how far in q, T: its clock, lev: how high it will stand, lv: how high the pool stands now, hot: it steams} */
const FLOWT = 0.8, POOLT = 5, RIVERPOOL = 130;
/* is this water a real sea, lake, river, harbour, moat (G.pit = 2) or canal, and not a puddle or the water in a crater? */
function realWater(j) {
  const t = G.terr[j]; if (!isWater(t)) return false; if (G.pit[j] === 1) return t === T.RIVER; if (t !== T.LAKE || G.pit[j]) return true; const st = [j], seen = new Set([j]);
  while (st.length && seen.size < 16) { const i = st.pop(); for (const d of [1, -1, G.W, -G.W]) { const k = i + d, u = G.terr[k]; if (seen.has(k) || G.pit[k] === 1 || !isWater(u)) continue; if (u !== T.LAKE || G.pit[k]) return true; seen.add(k); st.push(k); } } return seen.size >= 16;
}
/* how high the water stands on a tile; 0 = there is none, or it is only a puddle. any: count the rainwater of a god in a pit too */
function waterLevel(j, any) {
  const t = G.terr[j]; if (!isWater(t)) return 0; if (G.pit[j] === 1 && t !== T.RIVER) { let v = 0, c = 0; for (const p of S.pits || []) if (dist2(p.x, p.y, j % G.W + 0.5, ((j / G.W) | 0) + 0.5) <= (p.r + 1) * (p.r + 1)) { c = 1; if (p.w > v && (p.src || any && p.w > p.f + 0.5)) v = p.w; } return c ? v : G.elev[j] + 1; }
  return t <= T.SHALLOW ? SEA_LEVEL : any || realWater(j) ? G.elev[j] + 1 : 0;
}
/* where water stands beside dug ground that lies lower: [tile, level, sea or not, ...] */
function flowSrc(x, y, r) { const o = []; if (G.pit) disc(x, y, r + 1.6, i => { if (G.pit[i] !== 1 || isWater(G.terr[i]) || G.bld[i]) return; let l = 0, s = 0; for (const d of [1, -1, G.W, -G.W]) { if (!isWater(G.terr[i + d])) continue; const v = waterLevel(i + d); if (v > l) { l = v; s = G.terr[i + d] <= T.SHALLOW ? 1 : 0; } } if (l > G.elev[i]) o.push(i, l, s); }); return o; }
/* a hole was dug at (x, y): if there is water at its edge it will run in after `wait` seconds */
function inflow(x, y, r, wait, hot) {
  let w = (S.flows || []).find(f => dist(f.x, f.y, x, y) < f.r + r + 1.5);
  if (w) { const d = dist(w.x, w.y, x, y); if (d + r > w.r) w.r = d + r; w.q = null; if (hot) w.hot = 1; if (!w.on) w.at = Math.max(w.at, S.time + Math.min(wait, 3)); }          /* the hole has changed: think again about where the water goes */
  else { if (!flowSrc(x, y, r).length) return 0; if (!S.flows) S.flows = []; S.flows.push(w = { x, y, r, at: S.time + wait, T: 0, hot: hot ? 1 : 0 }); }
  for (const p of S.pits || []) if (dist(p.x, p.y, x, y) < p.r + r) p.flow = S.time + YEAR; return 1;
}
/* when will the water be where? */
function flowPlan(w) {
  const W = G.W, el = G.elev, D4 = [1, -1, W, -W], src = w.src || (w.src = []), had = new Set(); for (let k = 0; k < src.length; k += 3) had.add(src[k]); const more = flowSrc(w.x, w.y, w.r); for (let k = 0; k < more.length; k += 3) if (!had.has(more[k])) src.push(more[k], more[k + 1], more[k + 2]);
  // everything that lies lower than the water it is joined to
  const S3 = []; for (let k = 0; k < src.length; k += 3) S3.push([src[k], src[k + 1], src[k + 2]]); S3.sort((a, b) => b[1] - a[1]); const lev = new Map(), sea = new Set(), st = []; let top = 0;
  for (const [i0, l, s] of S3) { st.push(i0); while (st.length && lev.size < 9000) { const i = st.pop(); if (lev.has(i) || G.pit[i] !== 1 || el[i] >= l || G.bld[i]) continue; lev.set(i, l); if (l > top) top = l; if (s) sea.add(i); for (const d of D4) st.push(i + d); } st.length = 0; }
  let left = 0; for (const i of lev.keys()) if (!isWater(G.terr[i])) left++; w.lev = top; w.q = []; w.k = 0; if (!left) return;
  // down to the lowest place: a few streams, a tile at a time
  const tm = new Map(), run = new Set(); let r1 = Math.sqrt(lev.size / Math.PI), T0 = w.T, low = 999, tb = 1e9, floor = 999; for (const i of lev.keys()) { if (el[i] < floor) floor = el[i]; if (isWater(G.terr[i])) tm.set(i, T0); }
  const rich = S3.some(q => { for (const d of D4) { const j = q[0] + d, t = G.terr[j]; if (isWater(t) && G.pit[j] !== 1 && t !== T.RIVER || t !== T.RIVER && G.pit[j] === 1 && isWater(t) && waterLevel(j) >= q[1]) return true; } return false; }), ends = [];
  /* a stream looks for the way down, with a bend here and there. A small hollow on the way runs full and the stream goes on behind it; a real bowl is the end */
  const over = i => { const par = new Map([[i, -1]]), Q = [i]; let n = 0; while (Q.length && n++ < 170) { let b = 0; for (let k = 1; k < Q.length; k++) if (el[Q[k]] < el[Q[b]]) b = k; const j = Q[b]; Q[b] = Q[Q.length - 1]; Q.pop(); if (el[j] - el[i] > 25) return null; if (el[j] < el[i]) { const w = []; for (let z = j; z !== i; z = par.get(z)) w.push(z); return w.reverse(); } for (const d of D4) { const u = j + d; if (lev.has(u) && !par.has(u)) { par.set(u, j); Q.push(u); } } } return null; };
  const heads = [], from = new Set(); for (let k = 0; k < src.length; k += 3) from.add(src[k]); for (const i of lev.keys()) if (!tm.has(i)) { let h = from.has(i); for (const d of D4) if (tm.has(i + d) && el[i + d] >= el[i]) h = true; if (h) heads.push(i); } heads.sort((a, b) => el[a] - el[b]); const on = [];
  for (const h of heads) { const x = h % W, y = (h / W) | 0, riv = D4.some(d => G.terr[h + d] === T.RIVER && G.pit[h + d] !== 1); if (on.length > (riv ? 7 : 1 + r1 / 5) || on.some(o => dist2(o % W, (o / W) | 0, x, y) < (riv ? 36 : Math.max(9, r1 * r1 * 0.5)))) continue; on.push(h); let i = h, t = T0 + (on.length - 1) * 0.35; const seen = new Set([h]);
    for (let go2 = true; go2;) {
      if (!(tm.get(i) <= t)) { tm.set(i, t); run.add(i); } let b = -1, e = 1e9; for (const d of D4) { const j = i + d; if (!lev.has(j) || seen.has(j) || el[j] > el[i] + 1) continue; const v = el[j] + landNoise((j % W) / 4.3, ((j / W) | 0) / 4.3 + 70) * 17; if (v < e) { e = v; b = j; } }
      const way = b >= 0 ? [b] : over(i); if (!way) break; for (const j of way) { i = j; seen.add(i); t += FLOWT; if (tm.get(i) <= t) { t = tm.get(i); go2 = false; break; } if (!(tm.get(i) <= t)) { tm.set(i, t); run.add(i); } }
    } ends.push(i); if (el[i] < low || el[i] === low && t < tb) { low = el[i]; tb = t; } }
  /* A sea or a lake fills a hole to the brim. A river or a moat cannot keep up with what the ground drinks: it feeds a lake in the deep of a large crater, RIVERPOOL tiles for every place where it comes in */
  const flows = clamp(on.length, 1, 4); if (!rich && lev.size > RIVERPOOL * flows * 1.25) {
    const keep = new Set(), Q = ends.length ? ends.slice() : [...lev.keys()].filter(i => el[i] === floor).slice(0, 1), seen = new Set(Q), cap = RIVERPOOL * flows; top = 0;
    const key = i => el[i] + dist(i % W, (i / W) | 0, w.x, w.y) / 400; while (Q.length && keep.size < cap) { let b = 0, bk = key(Q[0]); for (let k = 1; k < Q.length; k++) { const v = key(Q[k]); if (v < bk) { bk = v; b = k; } } const i = Q[b]; Q[b] = Q[Q.length - 1]; Q.pop(); keep.add(i); if (el[i] + 1 > top) top = el[i] + 1; for (const d of D4) { const j = i + d; if (lev.has(j) && !seen.has(j)) { seen.add(j); Q.push(j); } } }
    for (let z = 0; z < 3; z++) for (const i of lev.keys()) if (!keep.has(i)) { let n = 0; for (const d of D4) if (keep.has(i + d)) n++; if (n > 2) keep.add(i); }          /* no loose tiles in the lake */
    for (const i of [...lev.keys()]) if (!keep.has(i) && !run.has(i) && !isWater(G.terr[i])) lev.delete(i); r1 = Math.sqrt(keep.size / Math.PI); w.lev = top;
  }
  // and then the pool rises, everywhere at the same pace; it never runs faster than the front of a stream
  if (low > 998) { low = floor; tb = T0; } const span = Math.max(1, top - low), z0 = w.lv > low ? Math.sqrt(Math.min(1, (w.lv - low) / span)) : 0, when = e => e <= low ? tb : Math.max(tb, tb + POOLT * r1 * (Math.sqrt((e - low) / span) - z0)), B = [];
  const put = (i, t) => { const b = Math.max(0, Math.floor((t - T0) * 4)); (B[b] = B[b] || []).push(i, t); }; for (const [i, t] of tm) put(i, t); const done = new Set();
  for (let b = 0; b < B.length; b++) { const L = B[b]; if (L) for (let k = 0; k < L.length; k += 2) { const i = L[k], t = L[k + 1]; if (done.has(i) || t > tm.get(i) + 1e-6) continue; done.add(i); if (!isWater(G.terr[i])) w.q.push(i, Math.round(t * 100) / 100, (sea.has(i) ? 1 : 0) + (run.has(i) ? 2 : 0)); for (const d of D4) { const j = i + d; if (!lev.has(j) || done.has(j)) continue; const u = Math.max(t + FLOWT, when(el[j])); if (!(tm.get(j) <= u)) { tm.set(j, u); put(j, u); } } } }
}
/* a tile that gets wet or dry: only that piece of the map goes to the screen again (43_works.js) */
const wetTile = (i, t) => typeof terrBox === 'function' ? terrBox(i, t) : setTerr(i, t);
function flowsTick(dt) {
  const L = S.flows; if (!L || !L.length) return; const clean = !G.regionDirty; let ch = 0;
  for (const w of L) {
    if (w.T === undefined) { w.T = 0; w.q = null; w.src = null; w.on = 0; }          /* from an older world */
    if (S.time < w.at) continue; if (!w.q) flowPlan(w);
    if (!w.on && w.q.length) { w.on = 1; near(w.x, w.y, w.r + 1, false, p => { p.inside = 0; runFrom(p, w.x, w.y, w.r + 9); }); near(w.x, w.y, w.r + 1, true, a => scare(a, w.x, w.y)); if (w.r > 2.5) fx('inflow', w.q[0] % G.W + 0.5, ((w.q[0] / G.W) | 0) + 0.5, w.r); }
    w.T += dt; while (w.k < w.q.length && w.q[w.k + 1] <= w.T) { const i = w.q[w.k], how = w.q[w.k + 2], sea = how & 1; w.k += 3; if (G.pit[i] !== 1 || isWater(G.terr[i]) || G.bld[i]) continue; if (how < 2 && !(w.lv >= G.elev[i])) w.lv = G.elev[i]; landShoo(i); if (G.feat[i]) setFeat(i, 0, 0); G.scorch[i] = 0; wetTile(i, sea && G.elev[i] < SEA_LEVEL - 9 ? T.SHALLOW : T.LAKE); ch = 1; if (chance(w.hot ? 0.4 : 0.1)) fx(w.hot ? 'steam' : 'splash', i % G.W + 0.5, ((i / G.W) | 0) + 0.5); }
    if (w.k < w.q.length) continue; w.end = 1; for (const p of S.pits || []) if (dist(p.x, p.y, w.x, w.y) < p.r + w.r + 1) { p.flow = 0; let on = 0; disc(p.x, p.y, p.r + 0.5, i => { if (G.pit[i] === 1 && isWater(G.terr[i])) on++; }); if (on && w.lev) { p.src = 1; p.w = Math.max(p.src ? p.w : 0, w.lev); p.shown = Math.round(p.w); } } if (w.on) G.regionDirty = true;
  }
  if (ch && clean && !L.some(w => w.end)) G.regionDirty = false;          /* a lake in a hole changes no road: which land hangs together is worked out again once, when the water stands still */
  if (L.some(w => w.end)) S.flows = L.filter(w => !w.end);
}
/* worlds from before this: whatever rain filled falls dry in a few days, what touches a sea, a lake or a river keeps its water */
function pitsOld() {
  S.pitV = 2; const g = G, W = g.W, N = g.N, seen = new Uint8Array(N); if (!g.pit || !S.pits) return;
  for (let s = W; s < N - W; s++) {
    if (seen[s] || g.pit[s] !== 1 || !isWater(g.terr[s])) continue; const L = [s]; seen[s] = 1; let fed = 0, f = 255, l = 0; for (let k = 0; k < L.length; k++) { const i = L[k]; if (g.elev[i] < f) f = g.elev[i]; if (g.elev[i] > l) l = g.elev[i]; for (const d of [1, -1, W, -W]) { const j = i + d; if (j < 0 || j >= N || !isWater(g.terr[j])) continue; if (g.pit[j] !== 1) { if (!fed && realWater(j)) fed = 1; } else if (!seen[j]) { seen[j] = 1; L.push(j); } } }
    let any = 0, sx = 0, sy = 0; for (const i of L) { sx += i % W + 0.5; sy += ((i / W) | 0) + 0.5; } sx /= L.length; sy /= L.length; const has = (p, i) => dist2(p.x, p.y, i % W + 0.5, ((i / W) | 0) + 0.5) <= (p.r + 1) * (p.r + 1); for (const p of S.pits) { let c = 0; for (const i of L) if (has(p, i)) c++; if (!c) continue; any += c; p.src = fed; if (fed) p.w = Math.max(p.w, l + 1); } if (fed || any >= L.length) continue;
    let r = 0; for (const i of L) r = Math.max(r, Math.hypot(i % W + 0.5 - sx, ((i / W) | 0) + 0.5 - sy)); S.pits.push({ x: sx, y: sy, r: r + 0.5, f, l: l + 2, w: l + 1, t: S.time, src: 0 });
  }
  for (const p of S.pits) { p.shown = Math.round(p.w); p.flow = 0; }
}
{ const f = tickClock; let last = -1; tickClock = function () { f(); landSaved(); const dt = S.time - last; last = S.time; if (dt > 0 && dt <= 2) { pitsTick(dt); flowsTick(dt); } }; }
/* the list of saved map layers is made in 46_step.js, after this file: add ours as soon as the game starts */
function landSaved() { if (typeof ARRS !== 'undefined' && !ARRS.includes('pit')) ARRS.push('pit'); }
