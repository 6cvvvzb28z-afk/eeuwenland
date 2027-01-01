'use strict';
/* Far over the sea (skipper Sietske). On the largest worlds ships cross an ocean that is hundreds of tiles wide. Looking at every tile of it, the way seaFlood does (37_sea.js), takes too long there. So here the
   open sea is seen in squares of 8 x 8 tiles, and only the last stretch to a harbour tile by tile.
     ozOpen(c) = is square c open water all over? OZ.g keeps the answer until the coast changes (OZ.s = the SEAV of the answer), so only squares that somebody passes are ever looked at
     OZ.d[c] = how far it is from where the last look began (5 a tile, like SF.d; -1 = not reached), OZ.f[c] = the square that came before it
   harbour.gates = [{c: a square of open sea near the harbour, q: how far, p: the way to it}], one in every direction: the doors through which ships go out to the open sea. */
const OZK = 8, NEARSHORE = 64, GATE = 88, OZ = { G: null, w: 0, h: 0, g: null, s: null, d: null, f: null, runs: 0 }, OZX = [1, -1, 0, 0, 1, 1, -1, -1], OZY = [0, 0, 1, -1, 1, -1, 1, -1];
const ozMid = c => (((c / OZ.w) | 0) * OZK + 4) * G.W + (c % OZ.w) * OZK + 4, bigWorld = () => OZ.test ? OZ.test > 0 : G.N > 260000;      /* on smaller worlds seaFlood sees everything that matters */
function ozLook() { if (OZ.G === G) return; const w = (G.W / OZK) | 0, h = (G.H / OZK) | 0; OZ.G = G; OZ.w = w; OZ.h = h; OZ.g = new Uint8Array(w * h); OZ.s = new Int32Array(w * h).fill(-1); OZ.d = new Int32Array(w * h); OZ.f = new Int32Array(w * h); }
function ozOpen(c) {
  if (OZ.s[c] === SEAV) return OZ.g[c]; OZ.s[c] = SEAV; const W = G.W, w = OZ.w, x = c % w, y = (c / w) | 0, r = G.terr; if (x < 1 || y < 1 || x > w - 2 || y > OZ.h - 2 || G.temp[ozMid(c)] < 8) return OZ.g[c] = 0;      /* where the ice never melts nobody sails */
  for (let b = 0; b < OZK; b++) { let i = (y * OZK + b) * W + x * OZK; for (let a = 0; a < OZK; a++, i++) if (r[i] > T.LAKE || r[i] === T.RIVER) return OZ.g[c] = 0; } return OZ.g[c] = 1;
}
/* the open squares that the last seaFlood reached, with how far they are: see(c, d) */
function ozNear(i0, far, see) { const W = G.W, R = ((far / OZK) | 0) + 1, X = ((i0 % W) / OZK) | 0, Y = (((i0 / W) | 0) / OZK) | 0; for (let y = Math.max(1, Y - R); y <= Math.min(OZ.h - 2, Y + R); y++) for (let x = Math.max(1, X - R); x <= Math.min(OZ.w - 2, X + R); x++) { const c = y * OZ.w + x, q = SF.d[ozMid(c)]; if (q <= SF.lim && ozOpen(c)) see(c, q); } }
/* from a few squares [{c, q}] over the open sea, no further than `far` tiles. see(c, d) is called for every square in order of distance; true = stop, that was the one */
function ozSpread(L0, far, see) {
  const w = OZ.w, d = OZ.d.fill(-1), f = OZ.f, lim = far * 5, B = [], put = (c, v, p) => { if (d[c] < 0 || v < d[c]) { d[c] = v; f[c] = p; (B[v] || (B[v] = [])).push(c); } }; for (const e of L0) if (ozOpen(e.c)) put(e.c, e.q, -1);
  for (let v = 0; v <= lim && v < B.length; v++) { const L = B[v]; if (!L) continue; for (let z = 0; z < L.length; z++) { const c = L[z]; if (d[c] !== v) continue; if (see(c, v)) return c; for (let k = 0; k < 8; k++) { const e = c + OZX[k] + OZY[k] * w, q = v + (k < 4 ? 40 : 56); if (d[e] >= 0 && d[e] <= q || !ozOpen(e) || k > 3 && !(ozOpen(c + OZX[k]) && ozOpen(c + OZY[k] * w))) continue; put(e, q, c); } } B[v] = null; } return -1;
}
function ozFlood(i0, far, see) { ozLook(); seaFlood(i0, NEARSHORE); const L = []; ozNear(i0, NEARSHORE, (c, q) => L.push({ c, q })); return ozSpread(L, far, see); }
/* the squares from the start to square c, as tiles */
function ozChain(c) { const o = [c]; while (OZ.f[o[o.length - 1]] >= 0) o.push(OZ.f[o[o.length - 1]]); return o.reverse(); }
/* the way between two tiles of water, however far apart: {p: points, l: tiles} or null */
function farWay(i0, i1, far = 2600) {
  if (!shipWater(i0) || !shipWater(i1)) return null; if (!bigWorld()) { seaFlood(i0, Math.min(far, 1100)); const T1 = seaTrace(i1); if (!T1) return null; const p = seaPull(T1); return { p, l: Math.round(wayLen(p)) }; } ozLook(); OZ.runs++; seaFlood(i1, NEARSHORE); if (SF.d[i0] <= SF.lim) { const T1 = seaTrace(i0); if (T1) { const p = wayBack(seaPull(T1)); return { p, l: Math.round(wayLen(p)) }; } }
  const E = new Map(); ozNear(i1, NEARSHORE, (c, q) => E.set(c, q)); if (!E.size) return null; let best = 1e9, bc = -1; ozFlood(i0, far, (c, v) => { if (v >= best) return true; const e = E.get(c); if (e !== undefined && v + e < best) { best = v + e; bc = c; } return false; }); if (bc < 0) return null;
  const C = ozChain(bc), A1 = seaTrace(ozMid(C[0])); if (!A1) return null; seaFlood(i1, NEARSHORE); const B1 = seaTrace(ozMid(bc)); if (!B1) return null; const p = seaPull(A1.concat(C.slice(1).map(ozMid), B1.reverse().slice(1))); return wayOk(p) ? { p, l: Math.round(wayLen(p)) } : null;
}
/* a way of points, pulled straight where there is open water between them */
function pullWay(P) { const o = [P[0], P[1]], n = P.length; let a = 0; while (a < n - 2) { let b = a + 2; for (let k = a + 4; k < n; k += 2) { if (!seaClear(P[a], P[a + 1], P[k], P[k + 1], 0.9)) break; b = k; } o.push(P[b], P[b + 1]); a = b; } return o; }
/* On a large world a harbour looks tile by tile only close by, and over the squares of open sea for the rest: the same as harbourFlood (37_sea.js), but it costs a tenth. Called with SF filled from harbour h as far as GATE */
function seaDoors(h) { const X = h.i % G.W, Y = (h.i / G.W) | 0, B = []; ozNear(h.i, GATE, (c, q) => { const m = ozMid(c), dx = m % G.W - X, dy = ((m / G.W) | 0) - Y, k = (dx > 0 ? 1 : 0) + (dy > 0 ? 2 : 0) + (Math.abs(dx) > Math.abs(dy) ? 4 : 0); if (!B[k] || q < B[k].q) B[k] = { c, q }; }); h.gates = []; for (const e of B) { const T1 = e && seaTrace(ozMid(e.c)); if (T1) h.gates.push({ c: e.c, q: e.q, p: seaPull(T1) }); } h.gv = SEAV; }
function farHarbours(h) {
  if (!h.gates.length) return; const E = new Map(); let left = 0; for (const o of HB.values()) { if (o === h || !o.ok || o.seen === h.id || !o.gates || !S.tById.has(o.id)) continue; left++; for (const e of o.gates) { if (!E.has(e.c)) E.set(e.c, []); E.get(e.c).push([o, e]); } } if (!left) return;
  const best = new Map(); ozSpread(h.gates, SEAFAR, (c, v) => { const L = E.get(c); if (L) for (const [o, e] of L) { const b = best.get(o.id); if (!b || v + e.q < b.v) best.set(o.id, { v: v + e.q, c, o, e }); } return false; });
  for (const { c, o, e, v } of best.values()) { if (v > SEAFAR * 5) continue; const w = h.ways.get(o.id); if (w && w.v === SEAV) continue; const C = ozChain(c), g = h.gates.find(q => q.c === C[0]); if (!g) continue; const P = g.p.slice(); for (const m of C.slice(1).map(ozMid)) P.push(m % G.W + 0.5, ((m / G.W) | 0) + 0.5); const p = pullWay(P.concat(wayBack(e.p).slice(2))); if (!wayOk(p)) continue; const l = Math.round(wayLen(p)); h.ways.set(o.id, { p, l, v: SEAV }); o.ways.set(h.id, { p: wayBack(p), l, v: SEAV }); }
}
/* the two halves of such a look are done in different steps, so that the game never stands still for it */
let _ozq = []; { const f = seaFresh; seaFresh = function () { _ozq = []; f(); }; } { const f = seaTick; seaTick = function (dt) { f(dt); if (_ozq.length && S.time - SF.t > 0.7) { const h = HB.get(_ozq.shift()); if (h && h.ok && h.gates) { ozLook(); farHarbours(h); } } }; }
/* the lands that lie within reach over the sea: Map region -> {j: tile of water off that coast, d: how far}. Small rocks do not count */
function farShores(i0, far) {
  const M = new Map(), W = G.W, r = G.region, big = G.regionSize; ozFlood(i0, far, (c, v) => { const cx = c % OZ.w, cy = (c / OZ.w) | 0; for (let k = 0; k < 8; k++) { const e = c + OZX[k] + OZY[k] * OZ.w; if (ozOpen(e)) continue; const x0 = (cx + OZX[k]) * OZK, y0 = (cy + OZY[k]) * OZK; for (let b = 1; b < OZK; b += 2) for (let a = 1; a < OZK; a += 2) { const q = r[(y0 + b) * W + x0 + a]; if (q > 0 && big[q] >= LANDMIN && !M.has(q)) M.set(q, { c, d: v / 5 }); } } return false; });
  for (const [q, o] of M) { const m = ozMid(o.c); o.j = nearestTile(m % W, (m / W) | 0, 15, i => shipWater(i) && (r[i + 1] === q || r[i - 1] === q || r[i + W] === q || r[i - W] === q)); if (o.j < 0) M.delete(q); } return M;
}
/* a way between two harbours that lie too far apart for harbourFlood. It is kept in harbour.ways like every other, with far = 1 */
function farLink(h, o) {
  const w0 = h.ways.get(o.id); if (w0 && (w0.v === SEAV || wayOk(w0.p))) { w0.v = SEAV; return w0; } const w = farWay(h.i, o.i); if (!w) { if (w0) { h.ways.delete(o.id); o.ways.delete(h.id); } return null; }
  h.ways.set(o.id, { p: w.p, l: w.l, v: SEAV, far: 1 }); o.ways.set(h.id, { p: wayBack(w.p), l: w.l, v: SEAV, far: 1 }); return h.ways.get(o.id);
}
