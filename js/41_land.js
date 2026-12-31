'use strict';
/* The land has a real height on every tile: G.elev, 0..255. Sea level is 97, plains lie around 98 to 135, hills, mountains and peaks above that.
   Here: digging craters (landDig), heaping up land (landRaise), tearing it open (landCrack), and pits that fill with water when it rains.
   G.pit marks dug ground, S.pits remembers every pit: {x, y, r, f: floor, l: lip, w: water surface (same scale as the height), t}. */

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

/* A crater: radius r tiles, depth in height units, with a raised rim unless o.rim === 0.
   o.ground: what the floor becomes (default ash), o.burn === 0: no scorch marks, o.keep: leave buildings alone, o.pit === 0: do not remember it as a pit.
   People are not hurt here: that is up to the power that digs. Returns the number of tiles changed. */
function landDig(cx, cy, r, depth, o = {}) {
  const g = G, W = g.W, x0 = Math.floor(cx), y0 = Math.floor(cy), rim = o.rim === 0 ? 0 : o.rim || 0.2, R = r * (rim ? 1.45 : 1) + 0.6, Ri = Math.ceil(R), floor0 = o.ground === undefined ? T.ASH : o.ground, bands = landBands();
  if (!g.pit) g.pit = new Uint8Array(g.N); let ch = 0, lo = 255, lip = 0, ln = 0; const low = [];
  for (let dy = -Ri; dy <= Ri; dy++) for (let dx = -Ri; dx <= Ri; dx++) {
    const X = x0 + dx, Y = y0 + dy; if (X < 1 || Y < 1 || X >= W - 1 || Y >= g.H - 1) continue; const d = Math.hypot(X + 0.5 - cx, Y + 0.5 - cy); if (d > R) continue;
    const i = Y * W + X, q = d / Math.max(0.5, r) + (r > 1.5 ? (hash2(X * 7 + 3, Y * 13 + 1) - 0.5) * 0.18 * smooth(0.55, 1, d / r) : 0), e0 = g.elev[i], t = g.terr[i]; let dh;
    if (q < 1) dh = -depth * (1 - q * q) - 0.5; else if (rim && q < 1.45) dh = depth * rim * Math.sin((q - 1) / 0.45 * Math.PI); else { if (!isWater(t)) { lip += e0; ln++; } continue; }
    if (isWater(t) && !(t === T.RIVER && q < 1 && depth > 12)) { if (dh < 0) { const e = Math.max(22, Math.round(e0 + dh * 0.5)); g.elev[i] = e; if (t === T.SHALLOW && e < 78) setTerr(i, T.SEA); else if (t === T.SEA && e < 50) setTerr(i, T.DEEP); ch++; } continue; }
    const e = clamp(Math.round(e0 + dh), 24, 255); if (q < 1) {
      if (!o.keep && g.bld[i]) landClear(i, dh < -9); if (g.feat[i] && g.feat[i] !== F.GRAVE) setFeat(i, 0, 0); if (g.road[i]) setRoad(i, 0); g.wear[i] = 0; if (o.burn !== 0) g.scorch[i] = 255;
      g.elev[i] = e; g.pit[i] = 1; if (!g.bld[i]) setTerr(i, e >= bands[2] ? T.PEAK : e >= bands[1] ? T.MOUNTAIN : e >= bands[0] ? T.HILL : floor0); if (e < lo) lo = e; low.push(i); markChunk(i);
    } else { g.elev[i] = e; if (t < T.HILL && t !== T.BEACH && e >= bands[0] + 3 && !g.bld[i] && depth > 30) { if (isTree(g.feat[i])) setFeat(i, 0, 0); setTerr(i, T.HILL); } lip += e0; ln++; markChunk(i); }
    ch++;
  }
  if (!ch) return 0; g.dirtyE = g.dirtyB = true;
  // water that lies next to the hole runs in at once
  const wet = []; for (const i of low) { for (let k = 0; k < 4; k++) { const j = i + (k === 0 ? 1 : k === 1 ? -1 : k === 2 ? W : -W), tj = g.terr[j]; if (isWater(tj) && !g.pit[j]) { const lev = tj <= T.SHALLOW ? SEA_LEVEL : g.elev[j] + 1; if (g.elev[i] < lev) { wet.push(i, lev, tj <= T.SHALLOW ? 1 : 0); break; } } } }
  let flooded = 0, fl = 0; if (o.wet) for (const v of wet) o.wet.push(v);      // o.wet: the caller lets the water in later (inflow in 44_powers.js)
  if (wet.length && !o.wet) { const seen = new Set(), st = []; for (let k = 0; k < wet.length; k += 3) { st.push(wet[k], wet[k + 1], wet[k + 2]); } while (st.length) { const sea = st.pop(), lev = st.pop(), i = st.pop(); if (seen.has(i) || !g.pit[i] || g.elev[i] >= lev || g.bld[i]) continue; seen.add(i); landShoo(i); setTerr(i, sea && g.elev[i] < SEA_LEVEL - 9 ? T.SHALLOW : T.LAKE); flooded++; if (lev > fl) fl = lev; st.push(i + 1, lev, sea, i - 1, lev, sea, i + W, lev, sea, i - W, lev, sea); } }
  if (o.pit !== 0 && low.length && depth >= 5) pitAdd({ x: cx, y: cy, r: r + 0.5, f: lo, l: Math.max(lo + 2, ln ? Math.round(lip / ln) : lo + depth), w: flooded ? fl : lo, t: S.time, src: flooded ? 1 : 0 });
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

/* ---- pits and their water ---- */
function pitAdd(p) {
  if (!S.pits) S.pits = []; const L = S.pits;
  for (let k = L.length - 1; k >= 0; k--) { const q = L[k], d = Math.hypot(q.x - p.x, q.y - p.y); if (d < Math.max(q.r, p.r) * 0.75) { const far = Math.max(q.r, p.r, d + Math.min(q.r, p.r)); p = { x: q.r > p.r ? q.x : p.x, y: q.r > p.r ? q.y : p.y, r: Math.min(far, Math.max(q.r, p.r) * 1.5), f: Math.min(q.f, p.f), l: Math.min(q.l, p.l) > Math.min(q.f, p.f) + 2 ? Math.min(q.l, p.l) : Math.max(q.l, p.l), w: Math.max(q.w > q.f + 0.5 ? q.w : 0, p.w > p.f + 0.5 ? p.w : 0, Math.min(q.f, p.f)), t: p.t, src: q.src || p.src, flow: Math.max(q.flow || 0, p.flow || 0), top: Math.max(q.top || 0, p.top || 0) }; L.splice(k, 1); } }          // digging deeper in a dry pit leaves it dry
  L.push(p); if (L.length > 260) { let b = 0; for (let k = 1; k < L.length; k++) if (L[k].r < L[b].r) b = k; L.splice(b, 1); } pitWater(p);
}
/* lay the water of one pit on the map: tiles below the surface become water, tiles above it fall dry again */
function pitWater(p) {
  const g = G, W = g.W, R = Math.ceil(p.r + 1), x0 = Math.floor(p.x), y0 = Math.floor(p.y); if (!g.pit) return; let n = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const X = x0 + dx, Y = y0 + dy; if (X < 1 || Y < 1 || X >= W - 1 || Y >= g.H - 1 || dx * dx + dy * dy > (p.r + 1) * (p.r + 1)) continue; const i = Y * W + X; if (!g.pit[i]) continue; const t = g.terr[i], e = g.elev[i];
    if (e < p.w - 0.5 && p.w > p.f + 0.5) { if (!isWater(t) && !g.bld[i] && t !== T.LAVA) { landShoo(i); setTerr(i, T.LAKE); n++; } }
    else if (t === T.LAKE && e >= p.w + 0.5) { let other = false; for (const q of S.pits) if (q !== p && q.w > e + 0.5 && Math.hypot(q.x - X, q.y - Y) <= q.r + 1) { other = true; break; } if (!other) { setTerr(i, landKind(e, T.ASH)); n++; } }
  }
  p.shown = Math.round(p.w); if (n) g.dirtyB = true; return n;
}
/* rain, melting snow and a god's cloud fill the pits; sun and drought empty them slowly */
function pitsTick(dt) {
  const L = S.pits; if (!L || !L.length) return; const w = S.weather, rain = w.rain * 0.36 + (w.snow || 0) * 0.05, dry = S.drought > S.time ? 0.05 : w.k === 'helder' ? 0.006 : 0.002;
  for (const p of L) { if (p.flow > S.time) continue; const top = Math.min(p.l - 1, p.top || 255); if (p.src) { if (p.w < top) p.w = Math.min(top, p.w + dt * 2.5); } else { let add = rain; if (p.rain > S.time) add += 1.4; p.w = clamp(p.w + (add - (add > 0.02 ? 0 : dry)) * dt, p.f, top); } if (Math.round(p.w) !== p.shown) { pitWater(p); if (!p.told && p.r >= 3 && pitFull(p) > 0.45) { p.told = 1; fx('crater', p.x, p.y); } } }
}
/* a power pours water on a place: every pit within reach gets `amount` height units of water */
function landWet(x, y, r, amount) { let n = 0; if (S.pits) for (const p of S.pits) if (Math.hypot(p.x - x, p.y - y) <= r + p.r) { p.w = clamp(p.w + amount, p.f, p.l - 1); if (Math.round(p.w) !== p.shown) pitWater(p); n++; } return n; }
/* how full a pit is, 0..1 */
const pitFull = p => clamp((p.w - p.f) / Math.max(1, p.l - 1 - p.f), 0, 1);
{ const f = tickClock; let last = -1; tickClock = function () { f(); landSaved(); const dt = S.time - last; last = S.time; if (dt > 0 && dt <= 2) pitsTick(dt); }; }
/* the list of saved map layers is made in 46_step.js, after this file: add ours as soon as the game starts */
function landSaved() { if (typeof ARRS !== 'undefined' && !ARRS.includes('pit')) ARRS.push('pit'); }
