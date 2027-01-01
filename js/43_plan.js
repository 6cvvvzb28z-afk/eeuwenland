'use strict';
/* How a village lies in the land.
   Every village gets a master plan when it is founded: an open place with the best plots around it and a list of streets in the order in which
   they will be needed. The village only opens the next street when there are no good plots left, so a hamlet of three houses is already the
   heart of the later city. Every people has its own plan: humans a green with bending lanes and ring streets, elves glades in the wood,
   dwarves terraces with stairs, orcs circles of huts around a big fire, kabouters a path that winds outwards like a snail shell.
   G.str = what a tile is meant for: 0 free, 1 footpath, 2 street, 3 main street, 4 square, 5 wall, 6 gate.
   G.road = what lies there now: 0 nothing, 1 mud, 2 stone, 3 bridge, 4 gravel, 5 narrow footpath. */

/* ey = how much a circle is flattened (houses are always seen from the south, so rows can lie closer together from north to south)
   sq = half width and half height of the open place; gap = free tiles between houses; keep = share of the trees that may stay between the houses
   base, gravel, stone = surface of main street, street and footpath, and the ages from which they are gravelled or cobbled (9 = never) */
const STY = [
  { ey: 0.78, sq: [3.6, 2.7], gap: 1, keep: 0.10, base: [1, 1, 5], gravel: [1, 1, 3], stone: [2, 3, 9], bend: 1.2 },
  { ey: 0.80, sq: [3.9, 3.1], gap: 2, keep: 1, base: [5, 5, 5], gravel: [2, 3, 9], stone: [3, 9, 9], bend: 3.0 },
  { ey: 0.80, sq: [3.6, 1.4], gap: 0, keep: 0.05, base: [1, 1, 5], gravel: [0, 0, 1], stone: [1, 1, 3], bend: 0.3 },
  { ey: 0.82, sq: [4.5, 3.7], gap: 1, keep: 0.06, base: [1, 1, 5], gravel: [4, 9, 9], stone: [9, 9, 9], bend: 1.4 },
  { ey: 0.80, sq: [2.4, 1.9], gap: 1, keep: 0.30, base: [1, 1, 5], gravel: [1, 1, 2], stone: [3, 9, 9], bend: 0.8 },
];
/* where public buildings like to stand: [distance as a share of the size of the village, fixed distance, bonus on the square, bonus on the main street] */
const PREF = { hall: [0, 4.5, 6, 2], temple: [0, 6, 5, 2], market: [0, 6.5, 5, 4], inn: [0.55, 3.5, 0, 4], store: [0.35, 4.5, 1, 0.5], smith: [0.75, 3, 0, 1], school: [0.45, 4, 1, 1], barracks: [0.95, 2, 0, 3], mill: [1.05, 4, 0, 0], well: [0, 2.6, 9, 0], statue: [0.3, 2, 9, 0], shrine: [0, 5, 3, 1] };

/* ------------------------------------------------------------------ small helpers */
/* slow waves over the land, so that streets bend the same way at every look */
function wave2(x, y, z) { const X = Math.floor(x / z), Y = Math.floor(y / z), u = smooth(0, 1, x / z - X), v = smooth(0, 1, y / z - Y); return lerp(lerp(hash2(X, Y), hash2(X + 1, Y), u), lerp(hash2(X, Y + 1), hash2(X + 1, Y + 1), u), v); }
const freeT = i => { const b = G.bld[i]; if (!b) return true; const B = S.bById.get(b); return !B || !BT[B.type].solid; };
const fieldT = i => { const b = G.bld[i], B = b && S.bById.get(b); return !!B && B.type === 'field'; };
/* the same throw of the dice for one village, every time you ask */
const dice = (t, k) => hash2(t.id * 131 + k * 17, 4711 + k * 3);
/* distance to the heart, measured along the flattened circles of this people */
const heartD = (t, x, y) => Math.hypot(x - t.x, (y - t.y) / STY[t.race].ey);
const okLand = (x, y, reg) => { if (!inb(x, y) || x < 3 || y < 3 || x > G.W - 4 || y > G.H - 5) return false; const i = y * G.W + x; return TERR[G.terr[i]].build && G.region[i] === reg && !G.pit[i]; };
/* how much height there is between the tiles of a rectangle */
function rough(X, Y, w, h) { const W = G.W, e = G.elev; let lo = 255, hi = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = e[(Y + y) * W + X + x]; if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; }
/* how many tiles of this spot disappear on the screen behind high land to the south of it; 0 = in full view */
function hidden(x, y) { const W = G.W, b = landBands()[0] - 3, e0 = Math.max(0, G.elev[y * W + x] - b) * 0.034; let m = 0; for (let k = 1; k < 7 && y + k < G.H; k++) { const e = G.elev[(y + k) * W + x] - b; if (e < 10) continue; const a = Math.min(1, e / 34), l = e * 0.034 + 1.5 * a * a * (3 - 2 * a) - e0; if (l - k > m) m = l - k; } return m; }
const regOf = t => G.region[t.y * G.W + t.x];
/* the street tiles of a village as a list (saved) and as a set (made again when needed) */
const strSet = P => P._s && P._s.size === P.str.length ? P._s : (P._s = new Set(P.str));
function addStr(P, i) { const s = strSet(P); if (!s.has(i)) { s.add(i); P.str.push(i); } }

/* the tiles of all graveyards (with the low wall around them) and all farmyards: nobody builds a house or lays a street there. _ya = null makes it look again */
let _ya = null;
function yards() {
  if (_ya && _ya.s === S) return _ya; const s = _ya = new Set(), W = G.W; s.s = S; for (const t of S.towns) { const P = t.pl; if (!P) continue; if (P.gy) for (const p of [...(P.oy || []), P.gy]) for (let y = -1; y < 5; y++) for (let x = -1; x < 8; x++) s.add((p.y + y) * W + p.x + x); for (const f of P.farm || []) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) s.add((f.Y + y) * W + f.X + x); portYard(t, s); if (typeof vestYard === 'function') vestYard(t, s);
    for (const w of wallsOf(t)) if (w.m) for (const i of w.m.i) s.add(i); const v = P.won; if (v) for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) s.add((v.Y + y) * W + v.X + x); const w = P.work; if (w) for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) s.add((w.Y + y) * W + w.X + x); } if (typeof fortYard === 'function') fortYard(s); if (typeof canalYard === 'function') canalYard(s); if (typeof riverYard === 'function') riverYard(s); return s;
}

/* the forecourt between a harbour building and its jetty (a harbour with a real quay needs none) */
function portYard(t, s) { const W = G.W; for (const b of t.blds) if (b.type === 'port' && t.portAt > 0 && !b.kade) { const x0 = b.x + b.w / 2, y0 = b.y + b.h / 2, x1 = t.portAt % W + 0.5, y1 = ((t.portAt / W) | 0) + 0.5, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let k = 0; k <= n; k++) for (const d of [-0.6, 0.6]) { const q = k / n, i = ((y0 + (y1 - y0) * q + (Math.abs(x1 - x0) > Math.abs(y1 - y0) ? d : 0)) | 0) * W + ((x0 + (x1 - x0) * q + (Math.abs(x1 - x0) > Math.abs(y1 - y0) ? 0 : d)) | 0); if (G.bld[i] !== b.id && !isWater(G.terr[i])) s.add(i); } } return s; }

/* ------------------------------------------------------------------ finding a way for a street or path */
let _keep = null;   // tiles of the reserved plots of the village that is planning now
function keepLots(t) {
  const P = t.pl, s = new Set(); if (!P || !P.lot) { _keep = null; return; }
  for (const k in P.lot) { const L = P.lot[k]; let taken = 0; for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) { const b = G.bld[(L[1] + v) * G.W + L[0] + u], B = b && S.bById.get(b); if (B && B.type !== 'field' && B.type !== k) taken = 1; } const h = t.blds.find(b => b.type === k); if (taken || h && (h.x !== L[0] || h.y !== L[1])) delete P.lot[k]; }   // built elsewhere after all: the plot is free again
  for (const k in P.lot) if (!cntB(t, k)) for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) s.add((P.lot[k][1] + v) * G.W + P.lot[k][0] + u);
  _keep = s.size ? s : null;
}
const PX2 = { n: 0, g: null, from: null, st: null, dn: null, w: null, id: 0, heap: null };
/* o: room = tiles around the straight line, bend = how much it winds, trees / field / wet = extra effort, goal = test instead of an end point,
   line = the ideal curve [[x, y], ...] to follow, apart = keep some distance to streets that are there already
   for roads between places (43_wegen.js): rd = [effort along a main road, along another road], main = tiles of main roads, skip = roads that count as open land, lo = the least effort per tile */
function streetWay(x0, y0, x1, y1, o) {
  const g = G, W = g.W, m = o.room || 9; let ax = Math.min(x0, x1), ay = Math.min(y0, y1), bx = Math.max(x0, x1), by = Math.max(y0, y1); if (o.line) for (const p of o.line) { ax = Math.min(ax, p[0] | 0); ay = Math.min(ay, p[1] | 0); bx = Math.max(bx, p[0] | 0); by = Math.max(by, p[1] | 0); }
  ax = Math.max(1, ax - m); ay = Math.max(1, ay - m); bx = Math.min(W - 2, bx + m); by = Math.min(g.H - 2, by + m); const w = bx - ax + 1, h = by - ay + 1, n = w * h; if (n > 60000) return null;
  if (PX2.n < n) { PX2.n = n; PX2.g = new Float32Array(n); PX2.from = new Int32Array(n); PX2.st = new Int32Array(n); PX2.dn = new Int32Array(n); PX2.w = new Uint8Array(n); PX2.id = 0; PX2.heap = new Heap(8192); }
  const ya = yards(), id = ++PX2.id, gg = PX2.g, fr = PX2.from, st = PX2.st, dn = PX2.dn, wt = PX2.w, hp = PX2.heap, line = o.line || null, goal = o.goal || null; hp.clear();
  if (line) { wt.fill(0, 0, n); for (const p of line) { const X = Math.round(p[0]) - ax, Y = Math.round(p[1]) - ay; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = X + a, y = Y + b; if (x < 0 || y < 0 || x >= w || y >= h) continue; const k = y * w + x, v = a || b ? 1 : 2; if (wt[k] < v) wt[k] = v; } } }
  const s = (y0 - ay) * w + x0 - ax, e = (y1 - ay) * w + x1 - ax, hf = (x, y) => goal ? 0 : (o.far ? o.lo || 0.72 : 0.40) * Math.max(Math.abs(x - x1), Math.abs(y - y1)); gg[s] = 0; st[s] = id; fr[s] = -1; hp.push(0, s); let end = -1, cnt = 0;
  const cost = (i, j) => {
    const t = g.terr[i], q = o.skip && o.skip.has(i) ? 0 : g.str[i]; if (q === 5 || q === 7 || !freeT(i) || o.not && o.not.has(i)) return 0; if (t === T.RIVER) { if (g.road[i] === 3 || q) return 0.6; return o.wet ? o.wet + (bridgeClose(i) ? 14 : 0) : 0; } if (isWater(t) || t >= T.MOUNTAIN) return 0;
    let c = o.skip && o.skip.has(i) ? 1 : o.rd ? o.main && o.main.has(i) ? o.rd[0] : q >= 2 || g.road[i] ? o.rd[1] : 1 : q >= 2 ? 0.45 : q === 1 || g.road[i] ? 0.7 : 1; if (line) c = q >= 2 ? (wt[j] ? 0.5 : 1.3) : wt[j] === 2 ? 1 : wt[j] === 1 ? 1.9 : 3.4; if (!TERR[t].build) c += 4; if (g.bld[i]) c += o.field === undefined ? 7 : o.field; if (o.own && g.own[i] && g.own[i] !== o.own) c += 2.5;
    const f = g.feat[i]; if (f) { if (isTree(f)) { if (g.grow[i] > 90) c += o.trees || 0; } else if (f >= F.ROCK && f <= F.GOLD) c += f === F.ROCK ? 1.5 : 6; else if (f === F.GRAVE) c += 14; }
    if (o.bend && q < 2) c += o.bend * wave2(i % W, (i / W) | 0, o.wz || 5); if (_keep && _keep.has(i) || (q < 1 || q === 4) && ya.has(i) && !o.court) c += 12;
    if (g.pit[i]) return 0; if (o.apart && q < 2) { let z = 0; for (let k = 0; k < 8 && !z; k++) { const e = i + DIR8[k][0] + DIR8[k][1] * W; if (g.str[e] >= 2 && !(o.skip && o.skip.has(e))) z = 1; } if (z) c += o.apart; } return c; };
  while (hp.n) {
    const i = hp.pop(); if (dn[i] === id) continue; dn[i] = id; const x = i % w + ax, y = ((i / w) | 0) + ay, I = y * W + x; if (goal ? goal(I) : i === e) { end = i; break; } if (++cnt > (o.max || 5000)) break; const el = g.elev[I];
    for (let k = 0; k < 8; k++) {
      const X = x + DIR8[k][0], Y = y + DIR8[k][1]; if (X < ax || Y < ay || X > bx || Y > by) continue; const J = Y * W + X, j = (Y - ay) * w + X - ax; if (dn[j] === id) continue; let c = cost(J, j); if (!c) { if (j !== e || goal) continue; c = 1; }
      const wI = g.terr[I] === T.RIVER, wJ = g.terr[J] === T.RIVER; if (k > 3 && (!freeT(y * W + X) || !freeT(Y * W + x) || wI || wJ)) continue; if (wI || wJ) { const ax2 = k < 2 ? 1 : W; if (wJ) { const d = bridgeDir(J); if (d < 0 || d && d !== ax2) continue; } if (wI && fr[i] >= 0) { const f = fr[i], was = Math.abs(f - i) === 1 ? 1 : W; if (was !== ax2) continue; } } const dz = Math.abs(g.elev[J] - el); c += dz * (o.far ? 0.16 : 0.09) + (dz > 4 ? (dz - 4) * (o.far ? 0.4 : 0.28) : 0); const ng = gg[i] + (k > 3 ? c * 1.414 : c); if (st[j] !== id || ng < gg[j]) { st[j] = id; gg[j] = ng; fr[j] = i; hp.push(ng + hf(X, Y), j); }
    }
  }
  if (end < 0) return null; const out = []; for (let i = end; i >= 0; i = fr[i]) out.push((((i / w) | 0) + ay) * W + i % w + ax); return out.reverse();
}
/* a bridge, or a place where one is planned, just up or down the river */
function bridgeClose(i) { const W = G.W, x = i % W, y = (i / W) | 0, n = RING.upto(6); for (let k = 0; k < n; k++) { const X = x + RING.dx[k], Y = y + RING.dy[k]; if (!inb(X, Y)) continue; const j = Y * W + X; if (G.terr[j] === T.RIVER && (G.road[j] === 3 || G.str[j])) return true; } return false; }
/* which way a bridge would lie on this river tile: 1 = west to east, G.W = north to south, 0 = either, -1 = too wide */
function bridgeDir(i) { const g = G, run = d => { let a = i, b = i, c = 1; while (c < 6 && g.terr[a - d] === T.RIVER) { a -= d; c++; } while (c < 6 && g.terr[b + d] === T.RIVER) { b += d; c++; } return isWater(g.terr[a - d]) || isWater(g.terr[b + d]) || !TERR[g.terr[a - d]].cost || !TERR[g.terr[b + d]].cost ? 20 : c; }, h = run(1), v = run(g.W); return Math.min(h, v) > 3 ? -1 : h === v ? 0 : h < v ? 1 : g.W; }
const wetTooLong = w => { let c = 0; for (const i of w) { if (G.terr[i] === T.RIVER && G.road[i] !== 3) { if (++c > 3) return true; } else c = 0; } return false; };

/* reserve tiles for a street of this village. Fields and trees make way; the new street is trodden from its beginning, a few steps a day */
function stampWay(t, list, kind, open) {
  const P = t.pl; for (const i of list) {
    if (G.bld[i]) { if (fieldT(i) && kind >= 2) removeBuilding(S.bById.get(G.bld[i]), false, true); else continue; }
    if (G.str[i] < kind) G.str[i] = kind; addStr(P, i); calcCost(i); if (open && !G.road[i]) (P.todo || (P.todo = [])).push(i);
  }
  if (kind >= 2) thinOut(t, list);
}
/* four street tiles in a square are one too many: take away the one that nobody needs */
const AROUND = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
function thinOut(t, list) {
  const g = G, W = g.W, P = t.pl, S0 = strSet(P), on = i => g.str[i] >= 1 && g.str[i] < 5 || g.str[i] === 6, st = i => g.str[i] === 2 || g.str[i] === 3; let gone = 0;
  const needed = i => { if (!S0.has(i) || g.terr[i] === T.RIVER || g.road[i] === 3) return true; const b = g.bld[i - W], B = b && S.bById.get(b); if (B && BT[B.type].solid && i % W === B.x + (B.w >> 1)) return true; let runs = 0, q = 0; const a = AROUND.map(d => on(i + d[0] + d[1] * W)); for (let k = 0; k < 8; k++) if (a[k]) q++; if (q < 3) return true; for (let k = 0; k < 8; k++) if (a[k] && !a[(k + 7) % 8]) runs++; return runs > 1; };
  for (const i of list) for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const a = i + dx + dy * W, q = [a, a + 1, a + W, a + W + 1]; if (!q.every(st)) continue; for (const j of q.sort((x, y) => g.str[x] - g.str[y] || (g.road[x] ? 1 : 0) - (g.road[y] ? 1 : 0))) if (!needed(j)) { g.str[j] = 0; if (g.road[j] && g.road[j] !== 3) setRoad(j, 0); g.wear[j] = Math.min(g.wear[j], 60); calcCost(j); S0.delete(j); gone++; break; } }
  if (gone) { P.str = P.str.filter(i => S0.has(i)); P._s = new Set(P.str); }
}
/* the open place in the middle: round for most peoples, straight for dwarves */
function stampSquare(t, cx, cy, rx, ry, box) {
  const X0 = Math.ceil(rx) + 1, Y0 = Math.ceil(ry) + 1, reg = regOf(t); for (let dy = -Y0; dy <= Y0; dy++) for (let dx = -X0; dx <= X0; dx++) {
    if (box ? Math.abs(dx) > rx || Math.abs(dy) > ry : Math.hypot(dx / rx, dy / ry) > 1 + (hash2(cx + dx, cy * 3 + dy) - 0.6) * 0.22) continue; const X = cx + dx, Y = cy + dy; if (!okLand(X, Y, reg)) continue; const i = Y * G.W + X, B = G.bld[i] && S.bById.get(G.bld[i]); if (B && B.type !== 'fire' && B.type !== 'field' || G.str[i] > 4) continue;
    if (B && B.type === 'field') removeBuilding(B, false, true); G.str[i] = 4; if (t.race === RACE_ELF && (isTree(G.feat[i]) || !G.feat[i])) { const fl = hash2(X * 3, Y * 5) < 0.22 && G.temp[i] > 40; setFeat(i, fl ? F.FLOWER : 0, fl ? 255 : 0); } calcCost(i); addStr(t.pl, i);
  }
}

/* ------------------------------------------------------------------ the master plan: which streets, and in what order
   A segment: k = name, kind, pts = ideal line, pr = how far from the heart (so when it is needed), sq = small square at its end */
const curve = (f, a, b, len) => { const n = Math.max(2, Math.ceil(len / 0.45)), o = []; for (let i = 0; i <= n; i++) o.push(f(a + (b - a) * i / n)); return o; };
const lenOf = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
/* streets like the rings of a tree, with lanes from the heart outwards; for humans and orcs */
function ringShape(t, o) {
  const P = t.pl, q = STY[t.race], out = [], f1 = dice(t, 1) * 6.28, f2 = dice(t, 2) * 6.28, K = o.R.length;
  const rad = (k, a) => o.R[k] * (1 + o.wob * Math.sin(2 * a + f1) + o.wob * 0.7 * Math.sin(3 * a + f2)), at = (k, a) => k < 0 ? [t.x + Math.cos(a) * (q.sq[0] - 0.6), t.y + Math.sin(a) * (q.sq[1] - 0.6)] : [t.x + Math.cos(a) * rad(k, a), t.y + o.shift + Math.sin(a) * rad(k, a) * q.ey];
  P._at = at; P._K = K; P._R = o.R; P._L = o.lanes.length;
  // lanes: angle per ring, so that they bend; new lanes begin at an outer ring where the blocks would become too long
  const L = o.lanes.map((l, i) => ({ a: [l[0], l[0]], from: -1, kind: l[1], id: i })); for (const l of L) for (let k = 1; k <= K; k++) l.a[k] = l.a[k - 1] + (dice(t, 10 + l.id * 7 + k) - 0.5) * o.drift;
  const add = (k, kind, pts, bias, x) => { const m = pts[pts.length >> 1]; out.push(Object.assign({ k, kind, pts, pr: heartD(t, m[0], m[1]) + bias }, x || {})); };
  for (let k = 0; k < K; k++) {
    for (const l of L) if (l.from < k && (l.to === undefined || k <= l.to)) { const A = at(k - 1, l.a[k]), B = at(k, l.a[k + 1] === undefined ? l.a[k] : l.a[k + 1]), len = Math.hypot(B[0] - A[0], B[1] - A[1]), bow = (dice(t, 60 + l.id * 5 + k) - 0.5) * len * 0.32, nx = -(B[1] - A[1]) / (len || 1), ny = (B[0] - A[0]) / (len || 1); if (l.from === -1 || k > l.from) add('L' + l.id + '_' + k, l.kind, curve(u => { const z = Math.sin(u * Math.PI) * bow; return [lerp(A[0], B[0], u) + nx * z, lerp(A[1], B[1], u) + ny * z]; }, 0, 1, len), (l.kind === 3 ? -3 : -1.2) + dice(t, 90 + l.id + k * 9) * 1.2); }
    const on = L.filter(l => l.from < k).map(l => [l.a[k + 1] === undefined ? l.a[k] : l.a[k + 1], l]).sort((a, b) => a[0] - b[0]); if (on.length < 2 || o.noRing && k === 0 && o.noRing === 1) continue;
    for (let i = 0; i < on.length; i++) {
      const a = on[i][0]; let b = on[(i + 1) % on.length][0]; if (b <= a + 0.05) b += 6.2832; const len = lenOf(curve(z => at(k, z), a, b, 20)), many = len > o.block * 1.35 ? 2 : 1;
      if (many > 1 && k + 1 < K) { const m = (a + b) / 2 + (dice(t, 200 + k * 13 + i) - 0.5) * 0.25; const nl = { a: [], from: k, kind: 2, id: L.length }; for (let z = 0; z <= K; z++) nl.a[z] = z <= k + 1 ? m : nl.a[z - 1] + (dice(t, 300 + nl.id * 7 + z) - 0.5) * o.drift; L.push(nl); }
      const parts = len > 13 ? 2 : 1; for (let z = 0; z < parts; z++) { const u = a + (b - a) * z / parts, v = a + (b - a) * (z + 1) / parts; add('R' + k + '_' + i + '_' + z, 2, curve(w => at(k, w), u, v, len / parts), dice(t, 400 + k * 11 + i * 3 + z) * 2.4 + (o.sideBias ? o.sideBias((u + v) / 2) : 0), { ring: k }); }
    }
  }
  // later quarters get a small square of their own, where a lane crosses the second or third ring
  if (o.small) { let c = 0; for (const s of out) { const m = /^L(\d+)_([12])$/.exec(s.k); if (m && dice(t, 500 + +m[1] * 3 + +m[2]) < (m[2] === '1' ? 0.42 : 0.6) && c < 5) { s.sq = m[2] === '1' ? 1.7 : 2.0; c++; } } }
  P.dir = P.dir || 1; return out;
}
/* rows against the slope with stairs between them */
function rowShape(t) {
  const P = t.pl, out = [], up = P.up || -1, bl = 7, jog = n => n === 0 ? 0 : (dice(t, 30 + n * 5) < 0.4 ? (dice(t, 31 + n * 5) < 0.5 ? -1 : 1) : 0), jg = x => { const n = Math.round((x - t.x) / 9); return jog(n); };
  const Y = r => t.y + (r === 0 ? 0 : r < 0 ? -5 + (r + 1) * 4 : 5 + (r - 1) * 4), seg = (k, kind, x0, y0, x1, y1, b) => { const pts = curve(u => [lerp(x0, x1, u), lerp(y0, y1, u)], 0, 1, Math.hypot(x1 - x0, y1 - y0)); out.push({ k, kind, pts, pr: heartD(t, (x0 + x1) / 2, (y0 + y1) / 2) + b }); };
  const stairs = {}; let sx = { '-1': t.x, 1: t.x };
  for (let m = 0; m <= 6; m++) for (const s of m ? [-1, 1] : [0]) {
    const r = m * s, bias = r * up < 0 ? 2.6 : 0; let mid = t.x; if (m) { const side = (m % 2 ? 1 : -1) * (dice(t, 7) < 0.5 ? 1 : -1) * s, w = m === 1 ? 0 : 3 + dice(t, 70 + r) * 3; mid = Math.round(sx[s] + side * w); if (Math.abs(mid - t.x) > 7) mid = Math.round(sx[s] - side * w); sx[s] = mid; seg('T' + r, m === 1 ? 3 : 2, mid, Y(r - s) + jg(mid), mid, Y(r) + jg(mid), bias - 2.4); for (const z of [1, -1]) { const X = Math.round(mid + z * (12 + dice(t, 80 + r * 3 + z) * 4)); seg('U' + r + '_' + z, 2, X, Y(r - s) + jg(X), X, Y(r) + jg(X), bias + 3.5); } }
    for (const z of [1, -1]) for (let n = 0; n < 5; n++) { const a = n ? mid + z * n * bl : r ? mid : t.x + z * (STY[2].sq[0] - 0.6), b = mid + z * (n + 1) * bl; if (Math.abs(b - t.x) > 34) break; const ya = Y(r) + jg(a), yb = Y(r) + jg(b), pts = curve(u => [lerp(a, b, u), u < 0.5 ? ya : yb], 0, 1, bl); out.push({ k: 'W' + r + '_' + (z > 0 ? 'o' : 'w') + n, kind: r ? 2 : 3, pts, pr: heartD(t, (a + b) / 2, Y(r)) + bias + (r ? 0 : -2.5) + dice(t, 100 + r * 9 + n * 2 + z) * 1.4 }); }
  }
  return out;
}
/* a snail shell: one long path that turns outwards, with a few short cuts between the windings */
function snailShape(t) {
  const P = t.pl, q = STY[4], out = [], b = 0.93, r0 = 2.6, at = th => { const r = r0 + b * th + Math.sin(th * 1.7 + dice(t, 3) * 6) * 0.35; return [t.x + Math.cos(P.a + P.dir * th) * r, t.y + 0.4 + Math.sin(P.a + P.dir * th) * r * q.ey, r]; }; let th = -0.55, n = 0;
  while (n < 60) { const r = r0 + b * Math.max(0, th), e = th + 7.5 / r; if (r > 26) break; const pts = curve(at, th, e, 7.5); out.push({ k: 'S' + n, kind: n < 3 ? 3 : 2, pts, pr: r + b * 3.75 / r - 0.8 }); th = e; n++; }
  for (let k = 0; k < 9; k++) { const z = 0.9 + k * 2.6 + dice(t, 20 + k) * 0.8, A = at(z), B = at(z + 6.2832), len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (B[2] > 25) break; const w = (dice(t, 40 + k) - 0.5) * 2; out.push({ k: 'K' + k, kind: 1, pts: curve(u => [lerp(A[0], B[0], u) + Math.sin(u * 3.14) * w, lerp(A[1], B[1], u) + Math.sin(u * 3.14) * w * 0.4], 0, 1, len), pr: B[2] + 1.5 }); }
  return out;
}
/* the plan itself is not saved: it follows from the place and the number of the village */
function shapeOf(t) {
  const P = t.pl; if (P._q && P._qr === t.race) return P._q; if (P._qr !== undefined) P._ln = null; P._qr = t.race; let L = []; const d = k => dice(t, k), N = -Math.PI / 2;
  if (t.race === RACE_HUMAN) { const f = P.a || 0; L = ringShape(t, { R: [8.6, 14.3, 20, 25.6], shift: 0.3, wob: 0.05 + d(4) * 0.05, drift: 0.34, block: 12.5, small: 1, lanes: [[f, 3], [Math.PI + f + (d(5) - 0.5) * 0.7, 3], [Math.PI / 2 + (d(6) - 0.5) * 0.7, 2], [N + (d(7) - 0.5) * 0.24, 2]] }); }
  else if (t.race === RACE_ORC) { const f = d(5) * 0.5 - 0.25; L = ringShape(t, { R: [10.2, 16.2, 22], shift: 0.7, wob: 0.03, drift: 0.2, block: 17, lanes: [[Math.PI / 2 + f, 3], [N + 0.95 + f * 0.6, 2], [N - 0.95 + f * 0.6, 2]] }); }
  else if (t.race === RACE_DWARF) L = rowShape(t); else if (t.race === RACE_GNOME) L = snailShape(t);
  L.sort((a, b) => a.pr - b.pr); return P._q = L;
}
/* does a bridge end on this tile? The picture of the bridge reaches onto the bank */
const bankT = i => G.road[i + 1] === 3 || G.road[i - 1] === 3 || G.road[i + G.W] === 3 || G.road[i - G.W] === 3;
/* The town has new masters of another people (t.race has changed; was = the people before). Streets, walls, farms and the graveyard stay as they are;
   from now on the town grows on in the way of its new people, around the old heart. Called by itself on the next day, or at once by whoever changes t.race */
function planRace(t, was) {
  const P = t.pl; if (!P || P.v !== 2) { planTown(t); t.pl.race = t.race; return; } for (const w of wallsOf(t)) if (w.r === undefined) w.r = was === undefined ? t.race : was;
  P.race = t.race; P._q = P._ln = null; P.done = {}; P.no = 0; P.lot = {}; P.grown = 1; if (!P.gl) P.gl = []; if (t.race === RACE_ELF && !P.gl.length) P.gl.push([t.x, t.y, 3.4]); shapeOf(t); keepLots(t);
}
/* the first plan of a new village, or of a village from an older saved world */
function planTown(t) {
  if (!G.str) G.str = new Uint8Array(G.N); const q = STY[t.race], W = G.W, reg = regOf(t), old = t.pl; t.pl = { v: 2, a: 0, dir: dice(t, 0) < 0.5 ? 1 : -1, str: old && old.str ? old.str.filter(i => i >= 0 && i < G.N) : [], done: {}, todo: [], rb: 4, gl: [], lot: {}, no: 0 }; const P = t.pl;
  stampSquare(t, t.x, t.y, q.sq[0], q.sq[1], t.race === RACE_DWARF); if (t.race === RACE_ELF) P.gl.push([t.x, t.y, 3.4]);
  // the main street runs where there is most room, preferably from west to east: then the doors look onto it
  let best = -1e9; for (let k = 0; k < 13; k++) { const a = (k / 12 - 0.5) * 1.5; let s = -Math.abs(a) * 5 + dice(t, 40 + k) * 4; for (const z of [1, -1]) for (let r = 4; r < 15; r++) { const X = Math.round(t.x + Math.cos(a) * r * z), Y = Math.round(t.y + Math.sin(a) * r * z); if (!okLand(X, Y, reg)) s -= 2; else if (G.road[Y * W + X]) s += 1.2; } if (s > best) { best = s; P.a = a; } } if (t.race === RACE_GNOME) P.a = dice(t, 8) * 6.28;
  if (t.race === RACE_DWARF) { let n = 0, s = 0; const m = RING.upto(18); for (let k = 0; k < m; k++) { const X = t.x + RING.dx[k], Y = t.y + RING.dy[k]; if (!inb(X, Y)) continue; const z = G.terr[Y * W + X]; if (z === T.MOUNTAIN || z === T.PEAK || z === T.HILL) { if (RING.dy[k] < 0) n++; else s++; } } P.up = n >= s ? -1 : 1; }
  // the best plots on the north side of the square, facing it, are for the hall and the temple
  { const sw = dice(t, 9) < 0.5, two = t.race === RACE_HUMAN || t.race === RACE_DWARF,  a = two ? t.x - 4 : t.x - 1, b = t.x + 1, put = (k, X) => { let y = t.y; while (y > t.y - 6 && G.str[(y - 1) * W + X + 1] === 4) y--; const Y = y - 3; for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) if (!okLand(X + u, Y + v, reg)) return false; P.lot[k] = [X, Y]; if (two) { const e = X > t.x ? X + 3 : X - 1; if (okLand(e, Y, reg) && okLand(e, Y + 2, reg)) P.lot[k][2] = Math.min(X, e); } for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) { const i = (Y + v) * W + X + u; if (G.str[i]) { G.str[i] = 0; calcCost(i); P.str = P.str.filter(j => j !== i); } } return true; }; const h1 = two && sw ? b : a, h2 = sw ? a : b; if (t.race === RACE_ELF) { put('hall', t.x - 1); const e = [-8, 6], q = dice(t, 9) < 0.5 ? 0 : 1; for (const z of [q, 1 - q]) { let ok = 1; for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) if (!okLand(t.x + e[z] + u, t.y - 2 + v, reg)) ok = 0; if (ok) { P.lot.temple = [t.x + e[z], t.y - 2]; break; } } } else if (put('hall', h1)) { if (two) put('temple', h2); } else if (two) put('hall', h2); }
  keepLots(t); for (const i of P.str) if (G.str[i] === 4 && !greenT(i, t)) P.todo.push(i); const L = shapeOf(t); let n = 0; for (const s of L) { if (n >= (t.race === RACE_HUMAN ? 2 : t.race === RACE_ELF ? 0 : t.race === RACE_ORC ? 1 : 2)) break; if (paveSeg(t, s) === 1) { P.done[s.k] = 1; n++; } }
}
/* lay one street of the plan: 1 = done, 2 = the land does not allow it, 0 = not yet connected to the village */
function paveSeg(t, s) {
  const W = G.W, reg = regOf(t), near2 = p => { const x = Math.round(p[0]), y = Math.round(p[1]); let b = -1, bd = 9; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { if (!inb(x + u, y + v)) continue; const i = (y + v) * W + x + u; if (G.str[i] >= (s.kind === 1 ? 1 : 2) && G.str[i] < 5 && strSet(t.pl).has(i)) { const d = u * u + v * v; if (d < bd) { bd = d; b = i; } } } return b; };
  let pts = s.pts, i0 = near2(pts[0]); if (i0 < 0) { const i1 = near2(pts[pts.length - 1]); if (i1 < 0) return 0; pts = pts.slice().reverse(); i0 = i1; }
  // only as far as the land is good; a street may end at the shore or at the foot of a mountain
  let m = 0, wet = 0; for (let k = 1; k < pts.length; k++) { const x = Math.round(pts[k][0]), y = Math.round(pts[k][1]); if (okLand(x, y, reg)) { m = k; wet = 0; } else if (inb(x, y) && G.terr[y * W + x] === T.RIVER && wet < 14) wet++; else if (++wet > 5) break; }
  if (lenOf(pts.slice(0, m + 1)) < Math.min(3.2, s.len || 99)) return 2; const last = pts[m], full = m >= pts.length - 2, i1 = full ? near2(last) : -1, x1 = i1 >= 0 ? i1 % W : Math.round(last[0]), y1 = i1 >= 0 ? (i1 / W) | 0 : Math.round(last[1]); if (!freeT(y1 * W + x1)) return 2;
  const line = pts.slice(0, m + 1), w = streetWay(i0 % W, (i0 / W) | 0, x1, y1, { line, room: 4, wet: 6, trees: 0.1, field: 0.6, own: t.id, apart: 2.2 }); if (!w || w.length > lenOf(line) * 1.75 + 5 || wetTooLong(w)) return 2; let fresh2 = 0; for (const i of w) if (G.str[i] < 2) fresh2++;
  stampWay(t, w, s.kind, 1); return fresh2 > 1 ? 1 : 2;
}
/* the next street that can be opened now */
function nextSeg(t) { const P = t.pl; for (const s of shapeOf(t)) if (!P.done[s.k]) { const W = G.W, S0 = strSet(P), a = s.pts[0], b = s.pts[s.pts.length - 1]; for (const p of [a, b]) { const x = Math.round(p[0]), y = Math.round(p[1]); for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (inb(x + u, y + v)) { const i = (y + v) * W + x + u; if (S0.has(i) && G.str[i] >= (s.kind === 1 ? 1 : 2) && G.str[i] < 5) return s; } } } return null; }
/* the village needs more room: open the next street of the plan */
function growStreet(t) {
  const P = t.pl; if (P.no > S.time) return false; if (t.race === RACE_ELF) { if (glade(t)) return true; P.no = S.time + YEAR; return false; }
  for (let k = 0; k < 7; k++) { const s = nextSeg(t); if (!s) break; const r = paveSeg(t, s); P.done[s.k] = r || 2; if (r === 1) return true; } P.no = S.time + YEAR; return false;
}
/* elves: a new open place between the trees, with room for a ring of houses */
function glade(t) {
  const P = t.pl, W = G.W, reg = regOf(t); let best = null, bs = 5; if (P.gl.length > 12) return false;
  for (let k = 0; k < 60; k++) {
    const o = P.gl[(hash2(k, t.id + P.gl.length) * P.gl.length) | 0], a = hash2(k * 3 + 1, t.id + P.gl.length * 7) * 6.283, d = 11.5 + hash2(k, 5) * 4, X = Math.round(o[0] + Math.cos(a) * d), Y = Math.round(o[1] + Math.sin(a) * d * 0.84); if (!okLand(X, Y, reg) || heartD(t, X, Y) > 27 || S.towns.some(q => q !== t && dist2(q.x, q.y, X, Y) < 17 * 17) || P.gl.some(z => dist2(z[0], z[1] * 1.15, X, Y * 1.15) < 110)) continue;
    let ok = 0, tr = 0; const n = RING.upto(6); for (let z = 0; z < n; z += 2) { const x = X + RING.dx[z], y = Y + RING.dy[z]; if (!okLand(x, y, reg)) continue; const i = y * W + x; if (G.bld[i] && !fieldT(i)) { ok -= 2; continue; } if (G.own[i] && G.own[i] !== t.id) { ok -= 2; continue; } ok++; if (isTree(G.feat[i])) tr++; } const s = ok * 0.3 + Math.min(tr, 34) * 0.16 - heartD(t, X, Y) * 0.42; if (ok > 34 && s > bs) { bs = s; best = [X, Y, o]; }
  }
  if (!best) return false; const r = 2 + hash2(best[0], best[1]) * 0.7, w = streetWay(best[0], best[1], best[2][0], best[2][1], { bend: 3.4, trees: 0.8, wet: 6, apart: 2, goal: i => G.str[i] >= 2 && dist2(i % W, (i / W) | 0, best[0], best[1]) > 14 }); if (!w || wetTooLong(w) || w.length > 30) return false; stampWay(t, w, 2, 1); stampSquare(t, best[0], best[1], r, r * 0.8); P.gl.push([best[0], best[1], r]); return true;
}

/* ------------------------------------------------------------------ a place for one building */
let _lv = null, _lvId = 0;
/* a summed table around the village: badIn(x, y, w, h) tells at once how many tiles of a rectangle cannot be used. Saves most of the searching */
const FM = { x: 0, y: 0, w: 0, h: 0, a: new Int32Array(0) };
function freeMap(t, reg, R, eat) {
  const ys = yards(), g = G, W = g.W, x0 = Math.max(0, t.x - R), y0 = Math.max(0, t.y - R), x1 = Math.min(W - 1, t.x + R), y1 = Math.min(g.H - 1, t.y + R), w = x1 - x0 + 1, h = y1 - y0 + 1, w1 = w + 1, n = w1 * (h + 1); if (FM.a.length < n) FM.a = new Int32Array(n + 512); const a = FM.a; FM.x = x0; FM.y = y0; FM.w = w; FM.h = h; a.fill(0, 0, w1);
  for (let y = 0; y < h; y++) { let run = 0, i = (y0 + y) * W + x0, k = (y + 1) * w1; a[k++] = 0; for (let x = 0; x < w; x++, i++, k++) { const f = g.feat[i], b = g.bld[i], o = g.own[i]; let bad = g.str[i] || !TERR[g.terr[i]].build || g.region[i] !== reg || (g.road[i] === 2 || g.road[i] === 3) || (o && o !== t.id) || f === F.IRON || f === F.GOLD || f === F.GRAVE || g.pit[i] || ys.has(i) ? 1 : 0; if (b && !bad) { const B = S.bById.get(b); if (!B || !(eat && B.type === 'field' && B.town === t.id && B.st !== 2)) bad = 1; } run += bad; a[k] = a[k - w1] + run; } }
}
function badIn(X, Y, w, h) { const x = X - FM.x, y = Y - FM.y; if (x < 0 || y < 0 || x + w > FM.w || y + h > FM.h) return 99; const a = FM.a, W1 = FM.w + 1, p = y * W1 + x, q = (y + h) * W1 + x; return a[q + w] - a[q] - a[p + w] + a[p]; }
/* may a w x h building stand with its top left corner here? gives a base score (lower is better) or 1e9
   o: reg, gx = free tiles at the sides, eat = may be built on a field of the village, sq = may stand on the square, kind = type of building */
function siteFits(t, X, Y, w, h, o) {
  const g = G, W = g.W; if (X < 3 || Y < 4 || X + w > W - 3 || Y + h > g.H - 4) return 1e9; let s = 0; const solid = o.solid, gx = solid ? o.gx : 0, gy = solid ? 1 : 0, ys = yards(); for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (ys.has((Y + yy) * W + X + xx)) return 1e9;
  if (o.ln && solid && h > 1) for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const q = o.ln.get((Y + yy) * W + X + xx); if (q && q.pr < o.far && !t.pl.done[q.k]) return 1e9; }      // a street will come here
  if (o.kind) for (const k in t.pl.lot) { const L = t.pl.lot[k], a = L[2] === undefined ? L[0] : L[2], z = a + (L[2] === undefined ? 3 : 4); if (k !== o.kind && X < z && X + w > a && Y < L[1] + 4 && Y + h >= L[1]) return 1e9; }
  for (let yy = -gy; yy < h + gy; yy++) for (let xx = -gx; xx < w + gx; xx++) {
    const i = (Y + yy) * W + X + xx, inside = yy >= 0 && xx >= 0 && yy < h && xx < w, b = g.bld[i], B = b && S.bById.get(b);
    if (inside) { const f = g.feat[i]; if (B) { if (B.type === 'field' && B.town === t.id && o.eat && B.st !== 2) s += 0.5; else return 1e9; } if (g.str[i] && !(o.sq && g.str[i] === 4)) return 1e9; if (!TERR[g.terr[i]].build || g.pit[i] || g.region[i] !== o.reg || g.road[i] === 2 || g.road[i] === 3 || f === F.IRON || f === F.GOLD || f === F.GRAVE) return 1e9; if (g.own[i] && g.own[i] !== t.id) return 1e9; if (isTree(f)) s += 0.12; else if (f === F.ROCK) s += 0.3; }
    else if (B && BT[B.type].solid) return 1e9;
  }
  // level ground is pleasant to live on; a steep slope is no place for a house or a field
  { const z = rough(X, Y, w, solid ? h + 1 : h), top = o.kind === 'mine' ? 40 : solid ? 12 : 10; if (z > top) return 1e9; if (z > 4 && o.kind !== 'mine') s += (z - 4) * 0.5; }
  if (solid) {
    const d = (Y + h) * W + X + (w >> 1); if (!g.cost[d] && !(h === 1 && o.sq) || isWater(g.terr[d]) || g.str[d] === 5 || g.str[d] === 7) return 1e9;
    if (h > 1 && g.str[d] < 2) { const B = g.bld[d + W] && S.bById.get(g.bld[d + W]); if (B && BT[B.type].solid) return 1e9; }                                                                    // the door may not look at a wall
    for (let xx = 0; xx < w; xx++) { const u = (Y - 2) * W + X + xx, B = g.bld[u] && S.bById.get(g.bld[u]); if (B && BT[B.type].solid && B.y + B.h === Y - 1 && u % W === B.x + (B.w >> 1) && g.str[u + W] < 2) return 1e9; }   // and we may not be that wall
  } return s;
}
/* from the door to the nearest street or path, around the house itself */
function footWay(t, X, Y, w, h) {
  const W = G.W, hold = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Y + y) * W + X + x; hold.push([i, G.bld[i]]); G.bld[i] = -1; } S.bById.set(-1, { type: 'house' });
  const wy = streetWay(X + (w >> 1), Y + h, t.x, t.y, { trees: 0.3, field: 4, room: 5, max: 500, goal: i => G.str[i] >= 1 && G.str[i] < 5 }); S.bById.delete(-1); for (const [i, b] of hold) G.bld[i] = b; return wy && wy.length <= 13 ? wy : null;
}
function clearFields(t, X, Y, w, h) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = G.bld[(Y + y) * G.W + X + x], B = b && S.bById.get(b); if (B && B.type === 'field') removeBuilding(B, false, true); } }
/* how far the houses reach */
function townSize(t) { const a = []; for (const b of t.blds) if (b.type === 'house') a.push(heartD(t, b.x + 0.5, b.y + 1)); a.sort((p, q) => p - q); return t.pl.rb = a.length ? Math.max(4, a[(a.length * 0.9) | 0]) : 4; }

/* the rows right behind a hall or temple disappear behind it, and nothing should stand in front of its door */
function beforeHigh(high, X, Y, w, h) { let s = 0; for (const z of high) { if (X >= z.x + z.w || X + w <= z.x) continue; const up = z.type === 'wonder' ? 6 : z.tier > 1 ? 4 : z.tier ? 2 : 0; if (up && Y + h <= z.y && Y + h > z.y - up) s += 5; const u = Y - z.y - z.h; if (u >= 0 && u < 3) s += 6 - u * 1.5; } return s; }
/* all places along the streets where this building could stand, best first */
function sitesFor(t, type, w, h) {
  const g = G, W = g.W, P = t.pl, q = STY[t.race], elf = t.race === RACE_ELF, reg = regOf(t), pop = t.people.length, house = type === 'house', pr = PREF[type], C = [], rb = P.rb; if (!_lv || _lv.length !== g.N) { _lv = new Int32Array(g.N); _lvId = 0; } const id = ++_lvId; freeMap(t, reg, RING.R + 6, pop > 24 ? 1 : 0);
  const o = { reg, gx: q.gap, eat: pop > 24, sq: 0, solid: BT[type].solid, kind: type, ln: P._ln || (P._ln = shapeLines(t)), far: rb + 8 }, heart = house && (t.race === RACE_HUMAN ? 13 : t.race === RACE_DWARF ? 99 : 0), same = t.blds.filter(b => b.type === type), high = t.blds.filter(b => b.type === 'hall' || b.type === 'temple' || b.type === 'wonder'), nth = same.length, want = pr ? (type === 'store' && nth ? rb * 0.8 + 2 : pr[0] * rb + pr[1]) : 0;
  const sp = house ? specOf(t) : '', wide = sp === 'vee' || sp === 'graan', mine = sp === 'mijn' && t.blds.find(b => b.type === 'mine'), trade = (X, Y) => {
    if (wide) return g.str[(Y + h) * W + X + 1] === 3 || g.str[(Y + h + 1) * W + X + 1] === 3 ? -heartD(t, X, Y) * 0.42 - 1.5 : 0; if (mine) return Math.min(16, Math.hypot(X - mine.x, Y - mine.y)) * 0.3;
    if (sp === 'vis') { const i = nearestTile(X + 1, Y + 1, 9, j => g.region[j] < 0 && g.waterSize[-g.region[j]] > 200); return i < 0 ? 5 : Math.hypot(i % W - X, ((i / W) | 0) - Y) * 0.5; }
    if (sp === 'hout') { let tr = 0; for (let v = -3; v < 5; v += 2) for (let u = -3; u < 5; u += 2) if (isTree(g.feat[(Y + v) * W + X + u])) tr++; return -tr * 0.3; } return 0; };
  const add = (X, Y, pen, cls) => {
    const k = Y * W + X; if (X < 3 || Y < 4 || X >= W - 4 || Y >= g.H - 5 || _lv[k] === id) return; _lv[k] = id; if (badIn(X, Y, w, h)) return; const mx = X + w / 2 - 0.5, my = Y + h / 2 - 0.5, dd = heartD(t, mx, my + 0.8); if (Math.abs(mx - t.x) < 1.2 + w / 2 && Math.abs(my - t.y) < 1.2 + h / 2) return;
    o.gx = dd < heart ? 0 : q.gap; const b = siteFits(t, X, Y, w, h, o); if (b >= 1e9) return; let s = b + pen + hash2(X * 31 + t.id, Y) * (elf ? 2.2 : 1.1) + hidden(X + (w >> 1), Y + h - 1) * 2.4; s += beforeHigh(high, X, Y, w, h);
    if (pr) for (const z of same) { const q = Math.hypot(z.x - X, z.y - Y); if (q < 13) s += (13 - q) * 1.1; }
    if (pr) s += Math.abs(dd - (same.length && type !== 'store' ? Math.max(want, rb * 0.62) : want)) * 0.85 - (cls === 4 ? pr[2] : cls === 3 ? pr[3] : 0);
    else {
      s += dd; if (cls === 3) s -= 0.5; if (sp) s += trade(X, Y); const row = k + (h - 1) * W; let gl = 9, gr = 9; for (let z = 0; z < 4; z++) { if (gl > 8 && !freeT(row - 1 - z)) gl = z; if (gr > 8 && !freeT(row + w + z)) gr = z; }
      if (wide) { for (const z of [gl, gr]) s += z < 2 ? 2.6 : z === 2 ? 0.2 : z === 3 ? -1 : -0.3; } else if (t.race === RACE_HUMAN) { for (const z of [gl, gr]) s += dd > 13 ? (z === 0 ? 1.4 : z < 3 ? -0.5 : 0) : pop < 45 ? (z === 2 ? -1 : z === 1 ? 2.6 : z === 0 ? 1.6 : z === 3 ? 1.2 : 0) : z === 0 ? -2.2 : z === 1 ? 1.6 : z === 3 ? 0.8 : 0; }
      else if (t.race === RACE_DWARF) { for (const z of [gl, gr]) s += z === 0 ? -1.5 : z === 1 ? 1.5 : 0; } else if (!elf) { for (const z of [gl, gr]) s += z === 0 ? 2 : z === 1 ? -0.6 : z === 2 ? -0.3 : 0; } else { let tr = 0; const n = RING.upto(3); for (let z = 5; z < n; z++) { const j = k + RING.dy[z] * W + RING.dx[z]; if (j > 0 && j < g.N && isTree(g.feat[j])) tr++; } s -= Math.min(tr, 14) * 0.2; }
    }
    C.push([s, X, Y]);
  };
  if (elf && h > 1) { for (const c of P.gl) for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283, r = c[2] + 2.2 + hash2(k * 5 + c[0], c[1]) * 2.4, X = Math.round(c[0] + Math.cos(a) * (r + 0.6) - w / 2 + 0.5), Y = Math.round(c[1] + Math.sin(a) * r * 0.86 - h / 2 - 0.2); add(X, Y, Math.sin(a) > 0.45 ? 2.2 : 0, 4); } }
  else for (const i of P.str) {
    const c = g.str[i]; if (c < 2 || c > 4) continue; const x = i % W, y = (i / W) | 0, dx = x - (w >> 1), set = house && heart < 9 ? (hash2((x / 5) | 0, (y / 5) | 0) < 0.55 ? 0.5 : -0.5) : 0.4;   // some streets have front gardens, in others the doors stand on the street
    if (g.terr[i] === T.RIVER) continue; add(dx, y - h, set > 0 ? 0 : 0.5, c); if (house) { add(dx + 1, y - h, 0.2, c); if (heart < 9 || t.race !== RACE_HUMAN) add(dx, y - h - 1, 0.5 + set, c); }   // north of the street: the door looks onto it
    add(x + 1, y - h, 1.1, c); add(x - w, y - h, 0.9, c); if (house && q.gap) { add(x + 2, y - h, 1.5, c); add(x - w - 1, y - h, 1.2, c); }                                                          // beside a street that runs north to south
    if (t.race === RACE_ORC || t.race === RACE_GNOME) { add(dx, y + 1, 2.4, c); add(dx, y + 2, 2.2, c); } else if (pop < 30) add(dx, y + 2, 3.4, c);                                                // south of it, with a path around the house
  }
  return C.sort((a, b) => a[0] - b[0]);
}
const house1 = k => k === 'house';
function planSite(t, type) {
  if (!t.pl || t.pl.v !== 2) planTown(t); const P = t.pl, d = BT[type], W = G.W, reg = regOf(t); P.way = null; keepLots(t); if (type === 'field') return fieldSite(t, reg); if (type === 'stal') { const f = farmPlot(t, (P.farm || []).length > 1); return f ? f.y * W + f.x : -1; } if (type === 'mine' || type === 'fish' || type === 'port' || type === 'tower' || type === 'mill') return outSite(t, type, reg); if (d.w === 1) return smallSite(t, type, reg);
  const w = d.w, h = d.h, done = (X, Y) => { clearFields(t, X, Y, w, h); return Y * W + X; };
  if (P.lot[type]) { const [X, Y] = P.lot[type]; if (siteFits(t, X, Y, w, h, { reg, gx: 0, eat: 1, solid: 1, kind: type }) < 1e9 && !cntB(t, type)) { P.way = G.str[(Y + h) * W + X + (w >> 1)] >= 2 ? null : footWay(t, X, Y, w, h); return done(X, Y); } }
  for (let round = 0; round < 6; round++) {
    const C = sitesFor(t, type, w, h), nx = t.race === RACE_ELF ? null : nextSeg(t); let pick2 = null;
    for (let k = 0; k < Math.min(12, C.length); k++) { const [, X, Y] = C[k]; if (G.str[(Y + h) * W + X + (w >> 1)] >= 2) { pick2 = [C[k], null]; break; } const wy = footWay(t, X, Y, w, h); if (wy) { pick2 = [C[k], wy]; break; } }
    // a new street is opened when it lies nearer to the heart than the best plot that is left
    if (pick2 && (type !== 'house' || (nx ? pick2[0][0] <= nx.pr + 1.6 : t.race !== RACE_ELF || pick2[0][0] < 9 + P.gl.length * 2.2 || P.gl.length > 12) || P.no > S.time)) { P.way = pick2[1]; return done(pick2[0][1], pick2[0][2]); }
    if (!growStreet(t)) { if (t.wall && house1(type)) t.wall.full = S.time; if (pick2) { P.way = pick2[1]; return done(pick2[0][1], pick2[0][2]); } break; }
  }
  return -1;
}
/* well, statue and shrine: on a square, out of the way of the traffic */
function smallSite(t, type, reg) {
  const P = t.pl, W = G.W, g = G; let best = -1, bs = 1e9; const same = t.blds.filter(b => b.type === type), o = { reg, gx: 0, eat: 1, sq: 1, solid: 1, kind: type };
  const look = (X, Y, pen) => { if (X === t.x || siteFits(t, X, Y, 1, 1, o) >= 1e9) return; const i = Y * W + X; if (Y === t.y && Math.abs(X - t.x) < 3) return; let s = pen + hash2(X * 7 + t.id, Y) * 1.5, st = 0; for (let z = 0; z < 8; z++) { const k = g.str[i + DIR8[z][0] + DIR8[z][1] * W]; if (k === 2 || k === 3) st++; } s += st * 1.3; const dd = heartD(t, X, Y); for (const b of same) { const q = Math.hypot(b.x - X, b.y - Y); if (q < 11) s += (11 - q) * 1.6; } if (type === 'well') s += same.length ? dd * 0.1 : Math.abs(dd - 2.8); else if (type === 'shrine') s += Math.abs(dd - 4.6); else { s += dd * 0.12; for (const b of same) if (dist2(b.x, b.y, X, Y) < 60) s += 14; if (dd < 5) s += 3; } if (s < bs) { bs = s; best = i; } };
  for (const i of P.str) { const x = i % W, y = (i / W) | 0; if (g.str[i] === 4) look(x, y, 0); else if (g.str[i] >= 2 && g.str[i] < 5) { const p0 = type === 'well' && same.length ? 1.5 : 5; look(x - 1, y - 1, p0); look(x + 1, y - 1, p0); } } if (t.race === RACE_ELF) for (const c of P.gl) for (let k = 0; k < 8; k++) look(Math.round(c[0] + Math.cos(k) * (c[2] + 1)), Math.round(c[1] + Math.sin(k) * (c[2] + 1) * 0.8), 2); return best;
}

/* ------------------------------------------------------------------ fields, orchards, pens and gardens */
/* how many fields lie together: [columns, rows], tried in this order for every new block */
const CORN = [[4, 3], [5, 2], [3, 3], [4, 2]];
const BLOCK = [[[3, 2], [2, 3], [4, 2], [2, 2]], [[2, 1], [2, 2], [1, 2]], [[4, 1], [5, 1], [4, 2], [3, 1]], [[2, 2], [3, 1], [2, 1]], []];
function fieldSite(t, reg) {
  if (t.race === RACE_GNOME) return gardenSite(t, reg); const g = G, W = g.W, P = t.pl, o = { reg, gx: 0, eat: 0, solid: 0, kind: 'field' }; if (!P.fb) P.fb = []; townSize(t);
  // first fill the block that was begun. A big city has its fields far outside, beyond the houses and the walls
  const RG = P.rb > 13 ? ringWide() : RING; freeMap(t, reg, RG.R + 6, 0);
  for (const b of P.fb) for (let y = 0; y < b[3]; y++) for (let x = 0; x < b[2]; x++) { const X = b[0] + x * 2, Y = b[1] + y * 2; if (!badIn(X, Y, 2, 2) && siteFits(t, X, Y, 2, 2, o) < 1e9 && !(P.rb > 9 && heartD(t, X + 0.5, Y + 0.5) < P.rb * 0.9)) { P.way = fieldPath(t, b); return Y * W + X; } }
  // then look for a new piece of land around the village, close to a street and to the other fields
  const corn = (t.spec === 'graan' || t.race === RACE_HUMAN && P.rb > 13) && t.race !== RACE_ELF, L = corn ? CORN : BLOCK[t.race], n0 = P.fb.length, near0 = t.race === RACE_ORC ? 1.5 : t.race === RACE_DWARF ? 2 : 3, R = Math.min(RG.R - 1, P.rb + 13 + (RG === RING ? 0 : 4)), m = RG.upto(R), k0 = RG.upto(Math.max(0, (P.rb + near0) * STY[t.race].ey - 2)); let best = null, bs = 1e9; const lines = P._ln || (P._ln = shapeLines(t));
  for (let v = 0; v < L.length && !(best && v > 1); v++) {
    const [nx, ny] = L[(v + n0 * 3 + (dice(t, 600 + n0) * 4 | 0)) % L.length], bw = nx * 2, bh = ny * 2;
    for (let k = k0; k < m; k++) {
      const X = t.x + RG.dx[k] - (bw >> 1), Y = t.y + RG.dy[k] - (bh >> 1), dd = heartD(t, t.x + RG.dx[k], t.y + RG.dy[k]); if (dd < P.rb + near0 + ny * 0.7 || (k + n0) % 2 || X < 3 || Y < 4 || X + bw > W - 3 || Y + bh > g.H - 4) continue;
      if (badIn(X, Y, bw, bh) > (nx * ny > 4 ? 4 : 0)) continue; const i = Y * W + X; let ok = 0, fert = 0; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (!badIn(X + x * 2, Y + y * 2, 2, 2)) { ok++; const j = (Y + y * 2) * W + X + x * 2; fert += TERR[g.terr[j]].fert * (0.6 + g.moist[j] / 400); } if (ok < nx * ny - (nx * ny > 4 ? 1 : 0)) continue; fert /= ok; if (t.race === RACE_HUMAN && fert < 0.2) continue;
      let s = Math.abs(dd - P.rb - near0 - 2.5) * 0.9 - fert * (t.race === RACE_HUMAN ? 7 : 3) - ok * 0.35 + hash2(X * 7 + t.id, Y) * 1.6, near1 = 99, str = 0; { const z = rough(X, Y, bw, bh); if (z > 6) s += (z - 6) * 0.3; } for (const b of P.fb) { const ex = Math.max(b[0] - X - bw, X - b[0] - b[2] * 2), ey = Math.max(b[1] - Y - bh, Y - b[1] - b[3] * 2), e = Math.max(ex, ey); if (e < 1) near1 = -1; else if (near1 >= 0) near1 = Math.min(near1, e); } if (near1 < 0) continue; if (P.fb.length) s += Math.min(near1 - 1, 9) * (corn ? 1.1 : 0.5); if (t.race === RACE_DWARF) { let hi = 0; for (let y = 0; y < bh; y += 2) for (let x = 0; x < bw; x += 2) if (g.terr[i + x + y * W] === T.HILL) hi++; s -= hi * 0.7; }
      for (let y = -2; y < bh + 2; y += 1) for (const x of [-2, -1, bw, bw + 1]) if (g.str[i + x + y * W] >= 2) str = 1; for (let x = 0; x < bw; x++) for (const y of [-1, bh, bh + 1]) if (g.str[i + x + y * W] >= 2) str = 1; if (str) s -= 1.6; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (lines.has(i + x + y * W)) s += 0.25; if (s < bs) { bs = s; best = [X, Y, nx, ny]; }
    }
  }
  if (!best) return -1; P.fb.push(best); if (P.fb.length > 40) P.fb = P.fb.filter(b => { for (let y = 0; y < b[3] * 2; y += 2) for (let x = 0; x < b[2] * 2; x += 2) if (fieldT((b[1] + y) * W + b[0] + x)) return true; return b === best; }); for (let y = 0; y < best[3]; y++) for (let x = 0; x < best[2]; x++) { const X = best[0] + x * 2, Y = best[1] + y * 2; if (siteFits(t, X, Y, 2, 2, o) < 1e9) { P.way = fieldPath(t, best); return Y * W + X; } } return -1;
}
/* streets that will come later: fields may lie there, but rather not */
function shapeLines(t) { const s = new Map(), W = G.W; for (const q of shapeOf(t)) if (q.kind > 1) for (const p of q.pts) { const i = Math.round(p[1]) * W + Math.round(p[0]); if (!s.has(i)) s.set(i, q); } return s; }
/* a track from the block to the village, made once */
function fieldPath(t, b) { if (b[4]) return null; b[4] = 1; const g = G, W = g.W, x0 = b[0] - 1, y0 = b[1] - 1, x1 = b[0] + b[2] * 2, y1 = b[1] + b[3] * 2; let s = -1, sd = 1e9; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (y > y0 && y < y1 && x > x0 && x < x1) continue; const i = y * W + x; if (!g.cost[i] || g.bld[i] || g.terr[i] === T.RIVER) continue; const d = heartD(t, x, y); if (d < sd) { sd = d; s = i; } } if (s < 0) return null; const w = streetWay(s % W, (s / W) | 0, t.x, t.y, { trees: 0.3, field: 12, wet: 8, room: 8, max: 2500, bend: 0.7, goal: i => G.str[i] >= 1 && G.str[i] < 5 }); return w && !wetTooLong(w) && w.length < 26 ? w : null; }
/* kabouters: vegetable gardens of a few beds together, beside the houses, and when there is no room left there as allotments at the edge of the village.
   P.gb = [[x, y, width, height], ...]; a garden that was begun is filled first, and there is always a path between two gardens */
const BEDPLOT = [[3, 2], [2, 3], [2, 2], [3, 1], [2, 1]], ALLOT = [[4, 2], [3, 3], [3, 2]];
function gardenSite(t, reg) {
  const g = G, W = g.W, P = t.pl, B = P.gb || (P.gb = []), o = { reg, gx: 0, eat: 0, solid: 0, kind: 'field' }, lines = P._ln || (P._ln = shapeLines(t)), rb = townSize(t); let best = null, bs = 1e9; const bed = q => { for (let y = 0; y < q[3]; y++) for (let x = 0; x < q[2]; x++) if (siteFits(t, q[0] + x, q[1] + y, 1, 1, o) < 1e9) return (q[1] + y) * W + q[0] + x; return -1; };
  for (const q of B) { const i = bed(q); if (i >= 0) return i; }
  freeMap(t, reg, RING.R + 6, 0); const look = (X, Y, w, h, pen) => {
    if (X < 4 || Y < 4 || X + w > W - 4 || Y + h > g.H - 4 || badIn(X, Y, w, h)) return; for (const q of B) if (X < q[0] + q[2] + 1 && X + w + 1 > q[0] && Y < q[1] + q[3] + 1 && Y + h + 1 > q[1]) return; let s = pen - w * h * 0.6 + heartD(t, X + w / 2, Y + h / 2) * 0.22 + hash2(X * 3 + t.id, Y) * 2; if (s > bs) return;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Y + y) * W + X + x, b = g.bld[i - W] && S.bById.get(g.bld[i - W]); if (b && BT[b.type].solid && i % W === b.x + (b.w >> 1)) return; if (lines.has(i)) s += 1.2; if (isTree(g.feat[i])) s += 0.15; } if (s < bs) { bs = s; best = [X, Y, w, h]; } };
  for (const b of t.blds) { if (b.type !== 'house' && b.type !== 'inn' && b.type !== 'school') continue; for (const [w, h] of BEDPLOT) { const y = b.y + b.h - h; for (const z of [0, 1]) { look(b.x - w - z, y, w, h, z * 0.7); look(b.x + b.w + z, y, w, h, z * 0.7); } } }
  if (!best) { const R = Math.ceil(rb + 10); for (let dy = -R; dy <= R; dy++) for (let dx = -R + (dy + R & 1); dx <= R; dx += 2) { const dd = heartD(t, t.x + dx, t.y + dy); if (dd > rb * 0.6 && dd < rb + 9) for (const [w, h] of ALLOT) look(t.x + dx - (w >> 1), t.y + dy - (h >> 1), w, h, Math.abs(dd - rb) * 0.3); } }
  if (!best) return -1; B.push(best); if (B.length > 50) P.gb = B.filter(q => { for (let y = 0; y < q[3]; y++) for (let x = 0; x < q[2]; x++) if (fieldT((q[1] + y) * W + q[0] + x)) return true; return q === best; }); return bed(best);
}
/* beds from an older saved world that lie about by themselves are given up one by one; the village digs new ones in a garden */
function looseBed(t) { const P = t.pl, B = P.gb || (P.gb = []); let n = 0; for (const b of t.blds) { if (b.type !== 'field' || b.w > 1 || b.st === 2 || B.some(q => b.x >= q[0] && b.x < q[0] + q[2] && b.y >= q[1] && b.y < q[1] + q[3])) continue; removeBuilding(b, false, true); if (++n > 1) return; } }

/* ------------------------------------------------------------------ farms: a barn with a fenced meadow at the edge of the village, on the side where the herd grazes
   farmPlot(t, big) tells where the next farm can come, or null when there is no room:
     x, y         tile of the top left corner of the barn (2 x 2; its door is in the south, like every door)
     door         the tile in front of that door
     pen          {x, y, w, h}: the tiles inside the fence, 5 x 4, or 8 x 5 for a large farm
     gate, out    the tile inside and the tile outside the gate in the south fence
     left, big    1 = the barn stands to the left of the meadow; 1 = a large farm
     X, Y, w, h   the whole farmyard
   Build the barn there with startB(t, 'stal') (or with {at: y * G.W + x}): then the land is reserved, the trees are felled and the track is laid by itself.
   farmOf(b) gives the same object for a barn that is there. People walk around the meadow, animals may go where they like inside it. */
const PEN = [[5, 4], [8, 5]];
function farmPlot(t, big) {
  if (!t.pl || t.pl.v !== 2) planTown(t); const g = G, W = g.W, P = t.pl, rb = townSize(t), lines = P._ln || (P._ln = shapeLines(t)), L = P.farm || [], [pw, ph] = PEN[big ? 1 : 0], w = pw + 3, h = ph + 1, R = Math.ceil(rb + 16), wx = t.wei ? t.wei % W - t.x : 0, wy = t.wei ? ((t.wei / W) | 0) - t.y : 0, wl = Math.hypot(wx, wy), C = [], E = []; let bs = 1e9; freeMap(t, regOf(t), R + 8, 0); P._fp = null;
  // all places with enough free land, at the right distance and on the side of the pasture; then the best of them are looked at closely
  for (let dy = -R; dy <= R; dy++) for (let dx = -R + (dy + R & 1); dx <= R; dx += 2) {
    const cx = t.x + dx, cy = t.y + dy, X = cx - (w >> 1), Y = cy - (h >> 1), dd = heartD(t, cx, cy); if (dd < rb + 2 + h * 0.6 || dd > rb + 17 || X < 4 || Y < 5 || X + w > W - 4 || Y + h > g.H - 6 || badIn(X, Y, w, h)) continue;
    let s = Math.abs(dd - rb - 6) * 0.55 + hash2(X * 7 + t.id, Y) * 1.2; if (wl > 2) s += (1 - (dx * wx + dy * wy) / ((Math.hypot(dx, dy) || 1) * wl)) * 3.4; for (const f of L) if (Math.hypot(f.X - X, f.Y - Y) < 15) s -= 1.2; C.push([s, X, Y]);
  }
  C.sort((a, b) => a[0] - b[0]); for (let k = 0; k < C.length && k < 70; k++) {
    let [s, X, Y] = C[k]; if (s > bs + 2) break; const z = rough(X, Y, w, h); if (z > 14) continue; if (z > 5) s += (z - 5) * 0.35; s += hidden(X + (w >> 1), Y + h - 1) * 1.5 + Math.min(20, badIn(X - 1, Y - 1, w + 2, h + 2)) * 0.12;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Y + y) * W + X + x; if (isTree(g.feat[i])) s += 0.05; if (lines.has(i)) s += 0.3; if (g.wear[i] > 120) s += 0.1; } let st = 7; for (let q = 0; q < 6 && st > 6; q++) for (let x = 0; x < w; x += 2) { const c = g.str[(Y + h - 1 + q) * W + X + x]; if (c >= 1 && c < 5) st = q; } s += st * 0.35; if (s < bs) bs = s; E.push([s, X, Y]);
  }
  if (!E.length) return null; E.sort((a, b) => a[0] - b[0]);
  // the farmer must be able to walk to the village without going all the way round a wall or a lake
  let best = E[0]; keepLots(t); for (let k = 0, z = 0; k < E.length && z < 6; k++) { const [, X, Y] = E[k]; if (z && E.slice(0, k).some(e => Math.abs(e[1] - X) + Math.abs(e[2] - Y) < 7)) continue; z++; const q = streetWay(t.x < X + w / 2 ? X + 1 : X + pw + 2, Y + h - 1, t.x, t.y, { trees: 0.3, field: 7, room: 11, max: 2600, wet: 8, goal: i => g.str[i] >= 1 && g.str[i] < 5 }); if (q && q.length < 34 && !wetTooLong(q)) { best = E[k]; break; } }
  const [, X, Y] = best, left = t.x < X + w / 2 ? 1 : 0, x = left ? X : X + pw + 1, y = Y + ph - 2, px = left ? X + 3 : X, gx = left ? px + 1 : px + pw - 2; return P._fp = { x, y, door: (y + 2) * W + x + 1, pen: { x: px, y: Y, w: pw, h: ph }, gate: (Y + ph - 1) * W + gx, out: (Y + ph) * W + gx, left, big: big ? 1 : 0, X, Y, w, h };
}
/* where one animal of the herd grazes: [x, y, how far it strays]. As many as fit walk inside the fences of the farms, the others in the open pasture; null = there is no farm yet */
function grazeOf(a, t) {
  const L = t.pl && t.pl.farm; if (!L || !L.length) return null; let cap = 0; for (const f of L) { const b = S.bById.get(f.b); if (b && b.prog >= 1) cap += f.big ? 13 : 8; } if (!cap) return null;
  let u = hash2(a.id, 77) * Math.max(cap, t.herd || 0); for (const f of L) { const b = S.bById.get(f.b); if (!b || b.prog < 1) continue; const c = f.big ? 13 : 8; if (u >= c) { u -= c; continue; } const p = f.pen, r = p.h / 2 - 0.55; return [p.x + p.w / 2 + (hash2(a.id, 5) - 0.5) * (p.w - p.h), p.y + p.h / 2 + 0.1, r]; } return null;
}
/* the herd grazes at the edge of the village on open grass, near the farms; when the houses come closer it moves along */
function meadow(t) {
  if (!t.pl || t.pl.v !== 2) planTown(t); const g = G, W = g.W, reg = regOf(t), rb = townSize(t), R = Math.ceil(rb + 15), F1 = (t.pl.farm || [])[0], old = t.wei || 0; let best = 0, bs = 1e9; freeMap(t, reg, R + 5, 0);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R + (dy + R & 1); dx <= R; dx += 2) {
    const x = t.x + dx, y = t.y + dy, dd = heartD(t, x, y); if (dd < rb + 4.5 || dd > rb + 16 || x < 5 || y < 5 || x > W - 6 || y > g.H - 6) continue; const c = badIn(x - 3, y - 2, 7, 5); if (c > 7 || badIn(x - 2, y - 1, 5, 3) > 1) continue; const i = y * W + x, r = g.terr[i]; if (g.region[i] !== reg || g.bld[i] || !g.cost[i] || yards().has(i)) continue;
    let s = Math.abs(dd - rb - 7) * 0.5 + c * 0.5 + hash2(i, t.id) * 2 + (r === T.GRASS || r === T.MEADOW || r === T.SAVANNA ? 0 : 7) + rough(x - 2, y - 2, 5, 5) * 0.2; if (s > bs) continue; for (let v = -2; v <= 2; v++) for (let u = -3; u <= 3; u++) if (isTree(g.feat[i + u + v * W])) s += 0.22; if (old) s += Math.hypot(x - old % W, y - ((old / W) | 0)) * 0.06; if (F1) s += Math.hypot(x - F1.X - 4, y - F1.Y - 2) * 0.14; if (s < bs) { bs = s; best = i; }
  } return best;
}
/* the barn has been started: take the land, clear it, and lay the track */
function farmStart(t, b) {
  const g = G, W = g.W, P = t.pl, L = P.farm || (P.farm = []); let f = L.find(q => q.x === b.x && q.y === b.y); if (!f) { f = P._fp; if (!f || f.x !== b.x || f.y !== b.y) return; L.push(f); } P._fp = null; f.b = b.id; f.t = S.time; _ya = _pens = null;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const i = (f.Y + y) * W + f.X + x; if (g.bld[i]) continue; if (g.feat[i]) setFeat(i, 0, 0); if (penAt(i)) g.wear[i] = Math.max(g.wear[i], 26 + hash2(i, 5) * 54); calcCost(i); } G.dirtyB = true;
  const row = [], a = f.door % W, c = f.out % W; for (let x = Math.min(a, c); x <= Math.max(a, c); x++) row.push((f.Y + f.h - 1) * W + x); stampWay(t, row, 2, 1); keepLots(t); const on = new Set(row), w = streetWay(a, f.Y + f.h - 1, t.x, t.y, { trees: 0.3, field: 7, room: 11, max: 4000, wet: 8, bend: 0.8, goal: i => g.str[i] >= 1 && g.str[i] < 5 && !on.has(i) }); if (w && !wetTooLong(w) && w.length < 46) stampWay(t, w, 2, 1);
}
const farmOf = b => { const t = b && S.tById.get(b.town); return t && t.pl && t.pl.farm && t.pl.farm.find(f => f.b === b.id) || null; };
/* is this tile inside the fence of a farm? */
let _pens = null; const penAt = i => { if (!_pens || _pens.s !== S) { _pens = new Set(); _pens.s = S; for (const t of S.towns) for (const f of (t.pl && t.pl.farm) || []) for (let y = 0; y < f.pen.h; y++) for (let x = 0; x < f.pen.w; x++) _pens.add((f.pen.y + y) * G.W + f.pen.x + x); } return _pens.has(i); };
/* ------------------------------------------------------------------ villages with a trade of their own (t.spec, chosen by the simulation)
   Such a village gets one large working yard, so that you see from afar what it lives on, and it grows in its own way: farmers live wide apart along the
   road to the city, fishermen by the water, miners in rows close to the mine, woodcutters at the edge of the wood.
   t.pl.work = {k: trade, X, Y, w, h: the yard, n: how far it is laid out (0..4), t: begun, sea: side where the water lies} ; 67_village.js draws it */
const WERF = { hout: [8, 5], vis: [8, 3], mijn: [7, 5], kruid: [7, 5], graan: [6, 5] }, WERFROAD = { hout: 1, vis: 1, mijn: 4, graan: 1 };      // size, and what the ground is made of: 1 = trodden earth, 4 = gravel
const specOf = t => t.spec && t.people.length < 100 ? t.spec : '';
function workPlot(t, k, D = WERF[k]) {
  if (!D) return null; const g = G, W = g.W, P = t.pl, rb = townSize(t), [w, h] = D, R = Math.ceil(rb + 13), lines = P._ln || (P._ln = shapeLines(t)), C = []; freeMap(t, regOf(t), R + 7, 0); const mine = k === 'mijn' && t.blds.find(b => b.type === 'mine'), fl = k === 'graan' ? t.blds.filter(b => b.type === 'field') : [], sea = i => g.region[i] < 0 && g.waterSize[-g.region[i]] > 200 || isSea(g.terr[i]);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (k !== 'vis' && (dx + dy) & 1) continue; const cx = t.x + dx, cy = t.y + dy, X = cx - (w >> 1), Y = cy - (h >> 1), dd = heartD(t, cx, cy); if (dd < Math.max(6, rb * 0.55) || dd > rb + 12 || X < 4 || Y < 5 || X + w > W - 4 || Y + h > g.H - 6 || badIn(X, Y, w, h) > (k === 'vis' ? 5 : 0)) continue; let s = (k === 'vis' ? dd * 0.55 : Math.abs(dd - rb - 2) * 0.4) + hash2(X * 5 + t.id, Y) * 1.5;
    if (k === 'vis') { let wet = 0, north = 0; for (let x = 0; x < w; x += 2) { for (const [y, q] of [[-1, 1], [-2, 1], [h, 0], [h + 1, 0]]) if (sea((Y + y) * W + X + x)) { wet++; if (q) north++; } } for (let y = 0; y < h; y++) for (const x of [-1, w]) if (sea((Y + y) * W + X + x)) wet++; if (wet < 3) continue; s -= Math.min(wet, 7) * 1.6; }
    else if (k === 'mijn') { if (mine) s += Math.abs(Math.hypot(cx - mine.x - 1, cy - mine.y - 2) - 6) * 0.9; }
    else if (k === 'graan') { let near1 = 0; for (const b of fl) if (Math.abs(b.x - cx) < 7 && Math.abs(b.y - cy) < 6) near1++; s -= Math.min(near1, 6) * 0.9; }
    C.push([s, X, Y]);
  }
  C.sort((a, b) => a[0] - b[0]); let best = null, bs = 1e9; for (let q = 0; q < C.length && q < 60; q++) {
    let [s, X, Y] = C[q]; const z = rough(X, Y, w, h); if (z > (k === 'mijn' ? 18 : 11)) continue; if (z > 5) s += (z - 5) * 0.3; s += hidden(X + (w >> 1), Y + h - 1) * 2; let tr = 0; for (let y = -3; y < h + 3; y++) for (let x = -3; x < w + 3; x++) { const i = (Y + y) * W + X + x, inside = x >= 0 && y >= 0 && x < w && y < h; if (isTree(g.feat[i])) { if (inside) s += k === 'hout' ? 0 : 0.1; else tr++; } if (inside && lines.has(i)) s += 0.25; } if (k === 'hout') s -= Math.min(tr, 50) * 0.16; else s += tr * 0.02;
    let st = 8; for (let y = -2; y < h + 5 && st > 1; y++) for (let x = -2; x < w + 2; x++) { const c = g.str[(Y + y) * W + X + x]; if (c >= 1 && c < 5) { st = 1; break; } } s += st * 0.2; if (s < bs) { bs = s; best = { k, X, Y, w, h, n: 0, t: S.time }; }
  }
  if (best && k === 'vis') { const c = [0, 0, 0, 0]; for (let x = 0; x < w; x++) { for (const y of [-1, -2]) if (sea((best.Y + y) * W + best.X + x)) c[0]++; for (const y of [h, h + 1]) if (sea((best.Y + y) * W + best.X + x)) c[1]++; } for (let y = 0; y < h; y++) { for (const x of [-1, -2]) if (sea((best.Y + y) * W + best.X + x)) c[2] += 2; for (const x of [w, w + 1]) if (sea((best.Y + y) * W + best.X + x)) c[3] += 2; } best.sea = c.indexOf(Math.max(...c)); } return best;
}
/* the ground of the yard: a round piece of trodden earth or gravel, that nobody builds on */
function workGround(t, w) { const g = G, W = g.W, r = WERFROAD[w.k]; if (!r) return; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const i = (w.Y + y) * W + w.X + x, u = Math.hypot((x + 0.5) / w.w * 2 - 1, (y + 0.5) / w.h * 2 - 1); if (g.bld[i] || g.str[i] || g.road[i] || isWater(g.terr[i]) || g.terr[i] === T.BEACH || g.pit[i] || u > 1.0 + hash2(i, 9) * 0.14) continue; g.str[i] = 4; setRoad(i, r); calcCost(i); } }
function workGone(t) { const w = t.pl && t.pl.work; if (!w) return; const own = strSet(t.pl); for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const i = (w.Y + y) * G.W + w.X + x; if (G.str[i] !== 4 || own.has(i)) continue; G.str[i] = 0; if (G.road[i] && G.road[i] !== 3) setRoad(i, 0); G.wear[i] = 90; calcCost(i); } t.pl.work = null; _ya = null; }
function specDay(t) {
  const P = t.pl, k = specOf(t); if ((t.day + t.id) % 3) return; if (P.work && (P.work.k !== k && P.work.k !== t.spec || k && k !== 'vis' && t.people.length > 50 && heartD(t, P.work.X + P.work.w / 2, P.work.Y + P.work.h / 2) < townSize(t) * 0.5)) workGone(t);      // another trade, or the houses have grown around it
  if (k && P.sp !== k) { P.sp = k; if (k === 'vee' || k === 'graan' || k === 'mijn') longStreet(t); } if (!k) return;
  const g = G, W = g.W; let w = P.work; if (!w && WERF[k] && !(P.wno > S.time) && !t.siege) { w = workPlot(t, k); if (!w && k === 'vis') for (const D of [[3, 7], [6, 3], [3, 5], [4, 3]]) if (w = workPlot(t, k, D)) break; if (!w) { P.wno = S.time + YEAR * 2; return; } P.work = w; _ya = null; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const i = (w.Y + y) * W + w.X + x; if (g.feat[i] && !g.bld[i] && !isWater(g.terr[i])) setFeat(i, 0, 0); }
    keepLots(t); const Q = streetWay(w.X + (w.w >> 1), w.Y + w.h - 1, t.x, t.y, { trees: 0.3, field: 6, room: 10, max: 2600, wet: 8, goal: i => g.str[i] >= 1 && g.str[i] < 5 }); if (Q && Q.length < 30 && !wetTooLong(Q)) stampWay(t, Q.filter(i => { const x = i % W - w.X, y = ((i / W) | 0) - w.Y; return x < 0 || y < 0 || x >= w.w || y >= w.h; }), 2, 1); }
  if (!w) return; if (w.n < 4) w.n++; workGround(t, w); for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const i = (w.Y + y) * W + w.X + x; if (isTree(g.feat[i]) || g.feat[i] === F.BUSH) setFeat(i, 0, 0); }
}
/* farmers and miners build along the road to the city: the first stretch of it becomes the main street */
function longStreet(t) { const P = t.pl, R = realmOf2(t), c = R && S.tById.get(R.cap); if (!c || !S.ways) return; let best = null, bd = 1e9; for (const w of S.ways) { if (w.a !== t.id && w.b !== t.id) continue; const o = S.tById.get(w.a === t.id ? w.b : w.a); if (!o) continue; const d = o === c ? -1 : dist2(o.x, o.y, c.x, c.y); if (d < bd) { bd = d; best = w; } } if (!best) return; const L = best.a === t.id ? best.p : best.p.slice().reverse(); for (let k = 0; k < Math.min(26, L.length * 0.45); k++) { const i = L[k]; if (G.str[i] < 5 && G.str[i] !== 4 && !G.bld[i]) { G.str[i] = 3; addStr(P, i); calcCost(i); } } }
/* a farm that has ended up in the middle of the town moves out, and the land of a farm that is gone is given back */
function farmDay(t) {
  const P = t.pl, L = P.farm; if (!L || !L.length || (t.day + t.id) % 4) return; for (const f of L) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const i = (f.Y + y) * G.W + f.X + x; if (isTree(G.feat[i]) || G.feat[i] === F.BUSH) setFeat(i, 0, 0); } const rb = townSize(t), off = []; for (const f of L) { const b = S.bById.get(f.b); if (b) { f.t = S.time; if (t.people.length > 60 && b.prog >= 1 && heartD(t, f.X + f.w / 2, f.Y + f.h / 2) < rb * 0.72) { removeBuilding(b, false, true); off.push(f); } } else if (S.time - f.t > YEAR * 1.5) off.push(f); } if (!off.length) return;
  P.farm = L.filter(f => !off.includes(f)); _ya = _pens = null; for (const f of off) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) calcCost((f.Y + y) * G.W + f.X + x);
}

/* ------------------------------------------------------------------ mine, harbour, fisherman, mill and watchtower look for rock, water, wind or a wide view */
function outSite(t, type, reg) {
  const g = G, W = g.W, d = BT[type], P = t.pl, rb = townSize(t), R = type === 'mine' ? 29 : type === 'port' ? 26 : Math.min(RING.R - 1, rb / 0.8 + 8), n = RING.upto(R), o = { reg, gx: 1, eat: type === 'tower' ? 0 : 1, solid: 1, kind: type }, k0 = type === 'tower' || type === 'mill' ? RING.upto(Math.max(0, rb * 0.6)) : RING.upto(3), high = t.blds.filter(b => b.type === 'hall' || b.type === 'temple'); let C = [], lim = 1e9; freeMap(t, reg, RING.R + 4, o.eat);
  for (let k = k0; k < n; k++) {
    const X = t.x + RING.dx[k], Y = t.y + RING.dy[k], dd = heartD(t, X + (d.w >> 1), Y + 1); if (dd < 5 || dd - 9 > lim || badIn(X, Y, d.w, d.h)) continue; const i = Y * W + X; let s = hash2(X * 31 + t.id, Y) * 1.5;
    if (type === 'tower') { let st = 0; s += beforeHigh(high, X, Y, 1, 1); for (let z = 0; z < 8; z++) { const c = g.str[i + DIR8[z][0] + DIR8[z][1] * W]; if (c === 3) st = 2; else if (c === 2 && !st) st = 1; } s += Math.abs(dd - rb - 2) * 1.2 - st * 1.6 - (g.elev[i] - 110) * 0.03; for (const b of t.blds) if (b.type === 'tower') { const q = dist2(b.x, b.y, X, Y); if (q < 170) s += (170 - q) * 0.09; } }
    else if (type === 'mill') { let c = 0, wet = 0; for (let v = -3; v <= 4; v++) for (let u = -3; u <= 4; u++) { const j = i + u + v * W; if (j < 0 || j >= g.N) continue; if (!freeT(j)) c++; if (isTree(g.feat[j])) c += 0.25; if (g.terr[j] === T.RIVER) wet = 1; } s += Math.abs(dd - rb - 3) * 0.7 + c * 0.35 - wet * 2 - (g.elev[i] - g.elev[t.y * W + t.x]) * 0.05; for (const b of t.blds) if (b.type === 'field' && dist2(b.x, b.y, X, Y) < 40) { s -= 0.25; } }
    else if (type === 'mine') { const q = nearestTile(X, Y, 3, j => g.terr[j] === T.MOUNTAIN); if (q < 0 && g.terr[i] !== T.HILL) continue; s += dd + (q >= 0 ? -7 : 4) + (Y > ((q / W) | 0) && q >= 0 ? -2 : 0); }
    else if (type === 'fish') { if (nearestTile(X + 0.5, Y + 0.5, 2.3, j => isWater(g.terr[j])) < 0) continue; s += dd * 0.9; } else { const q = nearestTile(X + 0.5, Y + 0.5, 2.6, j => g.region[j] < 0 && g.waterSize[-g.region[j]] > 260); if (q < 0) continue; s += dd * 0.9; }
    if (s < lim) lim = s; C.push([s, X, Y]);
  }
  C.sort((a, b) => a[0] - b[0]); for (let k = 0, z = 0; k < C.length && z < 5; k++) { const [, X, Y] = C[k]; if (siteFits(t, X, Y, d.w, d.h, o) >= 1e9) continue; z++; const w = streetWay(X + (d.w >> 1), Y + d.h, t.x, t.y, { trees: 0.3, bend: type === 'tower' ? 0.3 : 1.2, wet: 7, room: 9, max: 3000, own: t.id, goal: i => G.str[i] >= 1 && G.str[i] < 5 }); if (!w || wetTooLong(w)) continue; P.way = w; clearFields(t, X, Y, d.w, d.h); return Y * W + X; } return -1;
}
/* the quay: a street from the door of the harbour to the place where the ships lie, with nothing growing in between */
function quayWay(t) {
  const P = t.pl, b = doneB(t, 'port'), W = G.W; if (!b || !(t.portAt > 0) || P.quay === t.portAt) return; P.quay = t.portAt; _ya = null; let e = -1, ed = 1e9; for (let k = 0; k < 8; k++) { const i = t.portAt + DIR8[k][0] + DIR8[k][1] * W; if (isWater(G.terr[i]) || !G.cost[i] || G.bld[i]) continue; const d = dist2(i % W, (i / W) | 0, b.x + 0.5, b.y + 1) + (k > 3 ? 1 : 0); if (d < ed) { ed = d; e = i; } } if (e < 0) return;
  const w = streetWay(b.x + (b.w >> 1), b.y + b.h, e % W, (e / W) | 0, { trees: 0.1, field: 1, room: 5, max: 900 }); if (w && w.length < 16 && !w.some(i => G.terr[i] === T.RIVER)) { stampWay(t, w, 2, 1); for (const i of w) for (const d of [0, 1, -1, W, -W]) if (G.feat[i + d] && !G.bld[i + d] && !isWater(G.terr[i + d])) setFeat(i + d, 0, 0); }
}
/* called when the building has been placed: keep its path free; when it is finished the path is laid */
function wayFor(t, b) { const P = t.pl, w = P.way; P.way = null; if (!w) return; b.way = w.slice(0, 60); const far = b.type === 'mine' || b.type === 'port'; for (const i of w) if (!G.bld[i] || fieldT(i)) { if (G.bld[i]) removeBuilding(S.bById.get(G.bld[i]), false, true); if (!G.str[i]) { G.str[i] = far ? 2 : 1; addStr(P, i); calcCost(i); } } }
function layWay(t, b) {
  if (!t.pl) return; keepLots(t); const lay = (i, n) => { if (G.bld[i] || G.terr[i] === T.RIVER || G.road[i] >= 2 || greenT(i, t)) return; G.wear[i] = Math.min(255, G.wear[i] + n); if (G.wear[i] > 150 && !G.road[i]) setRoad(i, firstRoad(i, t)); }; if (b.way) for (const i of b.way) lay(i, 170); if (b.type === 'field') return;
  const i = b.way && b.way.length ? b.way[b.way.length - 1] : (b.y + b.h) * G.W + b.x + (b.w >> 1); if (!inb(i % G.W, (i / G.W) | 0)) return; const w = streetWay(i % G.W, (i / G.W) | 0, t.x, t.y, { trees: 1, wet: 5, room: 8, max: 2600 }); if (w) for (const j of w) if (G.str[j]) lay(j, 90);
}
/* the green in the heart of a young human village, and every glade of the elves, stays grass. In the first age the whole open place is green, later a street runs around it */
let greenT = (i, t) => { if (G.str[i] !== 4) return false; if (t.race === RACE_ELF) return true; if (t.race !== RACE_HUMAN || (t.era || 0) > 1) return false; return (t.era || 0) < 1 || Math.hypot((i % G.W - t.x) / 2.7, (((i / G.W) | 0) - t.y) / 1.9) < 1; };

/* ------------------------------------------------------------------ the city: dense and high in the heart, low and green at the edge
   The simulation decides when a house is improved, here is decided which house may become what. */
function houseMix(t) { const m = t._hm; if (m && m.t === S.time) return m; let n = 0, city = 0, five = 0, rich = 0; for (const b of t.blds) if (b.type === 'house') { n++; if (b.tier > 3) city++; if (b.tier === 5) five++; if (b.tier === 3) rich++; } return t._hm = { t: S.time, n, city, five, rich }; }
/* 4 = town house, 5 = corner house or the largest kind: round the square and along the main street first, further into the side streets as the town grows; 0 = not here */
function townTier(t, b) {
  const pop = t.people.length; if (!t.pl || t.pl.v !== 2 || (t.era || 0) < 2 || pop < 90) return 0; const dd = heartD(t, b.x + 0.5, b.y + 2), zone = 4 + Math.sqrt(pop) * 0.6; if (dd > zone || t.wall && t.wall.n * 2 > t.wall.i.length && wallSide(t, b.x, b.y, t.wall) < 0) return 0;
  const W = G.W, d = (b.y + 2) * W + b.x; let m = 0, c = 0; for (let x = -1; x <= 2; x++) for (let y = 0; y < 2; y++) { const k = G.str[d + x + y * W]; if (k === 3 || k === 4) m = 1; } if (!m && dd > zone * 0.78 && hash2(b.id, 3) < 0.6) return 0;
  const M = houseMix(t); for (const [x, y] of [[-1, 0], [-1, -1], [2, 0], [2, -1]]) { const k = G.str[d + x + y * W]; if (k >= 2 && k < 5) c++; } return t.era >= 3 && HOUSE[5] && (c || t.race !== RACE_HUMAN) && (b.tier === 5 || M.five * 3 < M.city + 1) ? 5 : 4;
}
function townNext(t, b) {
  const era = t.era || 0, c = townTier(t, b); if (c && HOUSE[c] && (HOUSE[c].q || c) > (HOUSE[b.tier].q || b.tier)) return c; if (b.tier > 2 || c && b.tier === 2) return 0;
  if (b.tier === 2) { if (era < 3) return 0; const M = houseMix(t), d = (b.y + 2) * G.W + b.x + 1, k = G.str[d] >= 2 ? G.str[d] : G.str[d + G.W] || 0; return M.rich < 1 + M.n * (t.people.length > 90 ? 0.12 : 0.2) && (k === 3 || hash2(b.id, 8) < 0.3) ? 3 : 0; }      // only a few become a manor
  return b.tier < (era >= 1 ? 2 : 1) ? b.tier + 1 : 0;
}

/* ------------------------------------------------------------------ the city wall: a polygon with long straight sides, gates where streets go through
   t.wall = { i: tiles, k: kind per tile, d: built per tile, n: how many are built, at: number of houses when it was planned }
   kinds: h v = straight piece, c = tower, H and G = both tiles of a gate in a horizontal wall, V (west) or W (east) and g = both tiles of a gate in a vertical wall
   G.str: 7 = will become wall, 5 = wall, 6 = gate */
const WALLNAME = ['stadsmuur', 'levende haag', 'ringmuur', 'palissade', 'haag'], WALLWORK = 7;
function wallWish(t) { const pop = t.people.length, e = t.era || 0, d = dice(t, 77), war = realmOf2(t) && realmOf2(t).war ? 0.75 : 1; return t.race === RACE_ORC ? e >= 1 && pop >= 42 * war : t.race === RACE_HUMAN || t.race === RACE_DWARF ? e >= 2 && pop >= 85 * war : t.race === RACE_GNOME ? e >= 2 && pop >= 64 && d < 0.7 : e >= 2 && pop >= 60 && d < 0.6; }
function planWall(t, two) {
  const g = G, W = g.W, rb = townSize(t), core = [], in0 = two && t.wall ? wallBox(wallsOf(t).pop()) : null; let L = 1e9, T0 = 1e9, R = 0, B0 = 0, cL = 0, cT = 0, cR = 0, cB = 0; for (const b of t.blds) { if (b.type === 'field' || b.type === 'mine' || b.type === 'port' || b.type === 'fish' || b.type === 'mill') continue; if (heartD(t, b.x + 0.5, b.y + 1) > (t.race === RACE_ELF ? 10 : rb + 1.5) && (b.type !== 'hall' && b.type !== 'temple' || t.race === RACE_ELF)) continue; core.push(b); L = Math.min(L, b.x); T0 = Math.min(T0, b.y); R = Math.max(R, b.x + b.w - 1); B0 = Math.max(B0, b.y + b.h - 1); } if (core.length < (t.race === RACE_ELF ? 4 : 8)) return false; let mT = 2, mB = 2, mS = 2; cL = L - 2; cT = T0 - 3; cR = R + 2; cB = B0 + 2;
  if (cityOn(t)) { const Z = cityBox(t); L = Math.min(L, Z[0]); T0 = Math.min(T0, Z[1]); R = Math.max(R, Z[2]); B0 = Math.max(B0, Z[3]); mT = 3; mB = 2; mS = 2; }      // around all the blocks that are open (43_stad.js)
  else if (t.race === RACE_HUMAN || t.race === RACE_ORC) {      // just outside a ring street; the lanes run on through the gates
    const Z = shapeOf(t), P1 = t.pl; const hs = t.blds.filter(b => b.type === 'house').map(b => heartD(t, b.x + 0.5, b.y + 1)), part = r => hs.filter(d => d < r + 3.2).length / Math.max(1, hs.length); let k = 0; while (k < P1._K - 1 && part(P1._R[k]) < (t.race === RACE_ORC ? 0.62 : 0.8)) k++; if (part(P1._R[k]) < 0.5) return false; for (const s of Z) { const v = /^L(\d+)_(\d)$/.exec(s.k); if (v && +v[1] < P1._L && +v[2] <= k + 1 && !P1.done[s.k]) P1.done[s.k] = paveSeg(t, s) || 2; }
    for (let q = 0; q < 48; q++) { const e = P1._at(k, q / 48 * 6.2832), x = Math.round(e[0]), y = Math.round(e[1]); if (!okLand(x, y, regOf(t)) || g.own[y * W + x] && g.own[y * W + x] !== t.id) continue; L = Math.min(L, x); R = Math.max(R, x); T0 = Math.min(T0, y); B0 = Math.max(B0, y); } mT = 4; mB = 2; mS = 3;
  } else if (t.race === RACE_DWARF) { mT = 3; mB = 5; mS = 3; for (const s of shapeOf(t)) { const v = /^W0_([ow])(\d)$/.exec(s.k); if (v && +v[2] * 7 < rb + 9 && !t.pl.done[s.k]) t.pl.done[s.k] = paveSeg(t, s) || 2; } } else if (t.race === RACE_GNOME) { mT = 4; mB = 4; mS = 5; }
  const ys = yards(), cost1 = (x, y, hor) => { if (x < 3 || y < 4 || x > W - 4 || y > g.H - 5) return 4; const i = y * W + x; if (ys.has(i)) return 12; const r = g.terr[i], q = g.str[i], b = g.bld[i], B = b && S.bById.get(b), up = g.bld[i - W], U = up && S.bById.get(up); if (U && BT[U.type].solid) return x === U.x + (U.w >> 1) ? 70 : 7; if (B) return B.type === 'field' ? 0.2 : 90; if (g.own[i] && g.own[i] !== t.id) return 40; if (r === T.RIVER) return 0.9; if (isWater(r)) return 0.1; if (r >= T.MOUNTAIN && r <= T.PEAK) return 0.3; if (g.feat[i] === F.GRAVE) return 12; if (q >= 2 && q < 5) { const a = hor ? 1 : W; return g.str[i - a] >= 2 && g.str[i + a] >= 2 ? 6 : 0.4; } return q === 1 ? 0.7 : g.feat[i] === F.IRON || g.feat[i] === F.GOLD ? 3 : 0.02; };
  const lineH = (y, a, b) => { let s = 0; for (let x = a; x <= b; x++) s += cost1(x, y, 1); return s; }, lineV = (x, a, b) => { let s = 0; for (let y = a; y <= b; y++) s += cost1(x, y, 0); return s; };
  const side = (n0, dir, f, lim) => { let bv = 1e9, bn = n0; for (let k = -Math.max(0, (n0 - lim) * dir); k < 5; k++) { const v = f(n0 + dir * k) + Math.abs(k) * 1.1; if (v < bv) { bv = v; bn = n0 + dir * k; } } return bn; };
  let T1 = side(T0 - mT, -1, y => lineH(y, L - 3, R + 3), cT), B1 = side(B0 + mB, 1, y => lineH(y, L - 3, R + 3), cB), L1 = side(L - mS, -1, x => lineV(x, T1, B1), cL), R1 = side(R + mS, 1, x => lineV(x, T1, B1), cR); if (in0) { L1 = Math.min(L1, in0[0] - 5); T1 = Math.min(T1, in0[1] - 5); R1 = Math.max(R1, in0[2] + 5); B1 = Math.max(B1, in0[3] + 5); }      // the second ring keeps its distance from the inner city all around
  if (t.race === RACE_ELF && lineH(T1, L1, R1) + lineH(B1, L1, R1) + lineV(L1, T1, B1) + lineV(R1, T1, B1) > 90) return false;
  // the four corners are cut off as far as the houses allow: that makes a town instead of a box
  const cut = (sx, sy) => { let best = null, bs = 6; const X = sx < 0 ? L1 : R1, Y = sy < 0 ? T1 : B1, mw = Math.floor((R1 - L1) * 0.3), mh = Math.floor((B1 - T1) * 0.3); for (let w = 4; w <= mw; w++) for (let h = 4; h <= mh; h++) { const x0 = sx < 0 ? X : X - w, x1 = sx < 0 ? X + w : X, y0 = sy < 0 ? Y : Y - h, y1 = sy < 0 ? Y + h : Y; const gain = Math.min(w, 6) * Math.min(h, 5) * 0.6 - (w + h) * 0.12; if (gain < bs) continue; let hit = in0 && x0 - 3 <= in0[2] && x1 + 3 >= in0[0] && y0 - 3 <= in0[3] && y1 + 3 >= in0[1] ? 1 : 0; if (!hit) for (const b of core) if (b.x <= x1 + 1 && b.x + b.w - 1 >= x0 - 1 && b.y <= y1 + 2 && b.y + b.h - 1 >= y0 - 1) { hit = 1; break; } if (hit) continue; let tooClose = 0; for (const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) for (let q = 0; q < 9; q++) { const i = (cy + (q / 3 | 0) - 1) * W + cx + q % 3 - 1; if (g.str[i] >= 2 && g.str[i] < 5) tooClose += 2; } const s = gain - tooClose - (lineH(sy < 0 ? y1 : y0, x0, x1) + lineV(sx < 0 ? x1 : x0, y0, y1)) * 1.6; if (s > bs) { bs = s; best = [w, h]; } } return best; };
  const a = cut(-1, -1), b = cut(1, -1), c = cut(1, 1), d = cut(-1, 1), P = []; if (a) P.push([L1, T1 + a[1]], [L1 + a[0], T1 + a[1]], [L1 + a[0], T1]); else P.push([L1, T1]); if (b) P.push([R1 - b[0], T1], [R1 - b[0], T1 + b[1]], [R1, T1 + b[1]]); else P.push([R1, T1]); if (c) P.push([R1, B1 - c[1]], [R1 - c[0], B1 - c[1]], [R1 - c[0], B1]); else P.push([R1, B1]); if (d) P.push([L1 + d[0], B1], [L1 + d[0], B1 - d[1]], [L1, B1 - d[1]]); else P.push([L1, B1]);
  // walk around it: towers on the corners, pieces in between
  const tiles = [], kinds = [], edge = [], ok = i => { const r = g.terr[i], q = g.bld[i], z = q && S.bById.get(q); const up = g.bld[i - W], U = up && S.bById.get(up); return !(isWater(r) || g.str[i] >= 5 || g.pit[i] === 2 || r >= T.MOUNTAIN && r <= T.PEAK || z && z.type !== 'field' || g.own[i] && g.own[i] !== t.id || U && BT[U.type].solid && i % W === U.x + (U.w >> 1)); };
  for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1]), n = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]); tiles.push(p[1] * W + p[0]); kinds.push('c'); edge.push(-1); for (let z = 1; z < n; z++) { tiles.push((p[1] + dy * z) * W + p[0] + dx * z); kinds.push(dx ? 'h' : 'v'); edge.push(k); } }
  if (t.race === RACE_HUMAN || t.race === RACE_ORC) { const line = new Set(tiles), P1 = t.pl; for (let id = 0; id < P1._L; id++) { let e = null, hit = 0; for (const s of shapeOf(t)) if (s.k.startsWith('L' + id + '_') && P1.done[s.k] === 1) { e = s.pts; for (const p of s.pts) if (line.has(Math.round(p[1]) * W + Math.round(p[0]))) hit = 1; } if (!e || hit) continue;
    const a = e[e.length - 1], c = e[Math.max(0, e.length - 9)], len = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1, ux = (a[0] - c[0]) / len, uy = (a[1] - c[1]) / len; let far = 0; for (let q = 1; q < 10 && !far; q++) if (line.has(Math.round(a[1] + uy * q) * W + Math.round(a[0] + ux * q))) far = q + 3; if (!far) continue; const pts = curve(u => [a[0] + ux * far * u, a[1] + uy * far * u], 0, 1, far); paveSeg(t, { k: 'x', kind: 2, pts }); } }
  const n = tiles.length; for (const i of tiles) { const x = i % W, y = (i / W) | 0; if (x < 2 || y < 2 || x > W - 3 || y > g.H - 3) return false; }
  // gates: first the roads to other villages and the main street, then the other streets, not too close together
  const Q = []; for (let z = 0; z < n; z++) { const i = tiles[z], s = g.str[i]; if (edge[z] < 0 || !(s >= 2 && s < 5) || !ok(i)) continue; const e = edge[z], f = z ? z - 1 : n - 1; if (Q.length && Q[Q.length - 1].e === e && Q[Q.length - 1].z1 === f) { Q[Q.length - 1].z1 = z; if (s === 3) Q[Q.length - 1].p = 2; continue; } Q.push({ e, z0: z, z1: z, p: s === 3 || (S.ways || []).some(w => (w.a === t.id || w.b === t.id) && w.p.includes(i)) ? 2 : 1 }); }
  Q.sort((p, q) => q.p - p.p || (q.z1 - q.z0) - (p.z1 - p.z0)); const gates = [], max = 2 + Math.floor(n / 30), sepOk = z => gates.every(v => { const q = Math.abs(v - z); return Math.min(q, n - q) >= 8; });
  const put = z => { const e = edge[z]; for (const s of [z, z - 1, z + 1]) { const u = s + 1; if (s < 0 || u >= n || edge[s] !== e || edge[u] !== e || !ok(tiles[s]) || !ok(tiles[u]) || (z !== s && z !== u && g.str[tiles[z]] >= 2)) continue; const hor = kinds[s] === 'h', lo = tiles[s] < tiles[u] ? s : u, hi = lo === s ? u : s; if (hor) { kinds[lo] = 'H'; kinds[hi] = 'G'; } else { kinds[lo] = tiles[lo] % W > t.x ? 'W' : 'V'; kinds[hi] = 'g'; } gates.push(z); return true; } return false; };
  for (const q of Q) if (gates.length < max && sepOk(q.z0)) put(q.z0);
  // at least two ways in and out
  for (let tries = 0; gates.length < 2 && tries < 6; tries++) { let bz = -1, bv = 1e9; for (let z = 0; z < n; z++) { if (edge[z] < 0 || !ok(tiles[z]) || !sepOk(z) || edge[z - 1] !== edge[z] || edge[z + 1] !== edge[z] || edge[z + 2] !== edge[z]) continue; const x = tiles[z] % W, y = (tiles[z] / W) | 0, v = heartD(t, x, y) + hash2(tiles[z], tries) * 6; if (v < bv) { bv = v; bz = z; } } if (bz < 0) break; const x = tiles[bz] % W, y = (tiles[bz] / W) | 0, w = streetWay(x, y, t.x, t.y, { room: 6, trees: 0.1, max: 2500, goal: i => g.str[i] >= 2 && g.str[i] < 5 && strSet(t.pl).has(i) }); if (w && !wetTooLong(w)) { stampWay(t, w, 2, 1); if (!put(bz)) break; } else break; } if (!gates.length) return false;
  let foe = 0; for (const i of tiles) if (g.own[i] && g.own[i] !== t.id) foe++; if (foe > n * 0.14) return false;
  // where the wall meets water or rock it ends in a tower
  const skip = new Uint8Array(n); for (let z = 0; z < n; z++) if (!ok(tiles[z])) skip[z] = 1; for (let z = 0; z < n; z++) if (!skip[z] && (kinds[z] === 'h' || kinds[z] === 'v') && (skip[(z + 1) % n] || skip[(z + n - 1) % n]) && kinds[(z + 1) % n] !== 'c' && kinds[(z + n - 1) % n] !== 'c') kinds[z] = 'c'; for (let z = 0; z < n; z++) if (!skip[z] && kinds[z] === 'c' && skip[(z + 1) % n] && skip[(z + n - 1) % n]) skip[z] = 1;
  { const box = [L1, T1, R1, B1], inside = new Set(tiles), done = new Set(), homes = new Set(); for (const b of core) for (let v = 0; v < b.h; v++) for (let u = 0; u < b.w; u++) homes.add((b.y + v) * W + b.x + u);
    for (let z = 0; z < n; z++) { if (skip[z] || done.has(z)) continue; const run = []; for (let q = z; q < z + n && !skip[q % n] && !done.has(q % n); q++) { run.push(q % n); done.add(q % n); } if (z === 0) for (let q = n - 1; q > 0 && !skip[q] && !done.has(q); q--) { run.push(q); done.add(q); }
      const seen = new Set(), st = []; let home = 0; for (const q of run) st.push(tiles[q]); while (st.length && !home) { const i = st.pop(), x = i % W, y = (i / W) | 0; for (let k = 0; k < 4; k++) { const X = x + DIR8[k][0], Y = y + DIR8[k][1], j = Y * W + X; if (X <= box[0] || Y <= box[1] || X >= box[2] || Y >= box[3] || seen.has(j) || inside.has(j)) continue; seen.add(j); if (homes.has(j)) { home = 1; break; } if (isWater(g.terr[j]) || g.terr[j] >= T.MOUNTAIN && g.terr[j] <= T.PEAK) continue; st.push(j); } }
      if (!home) for (const q of run) skip[q] = 1; } }
  const zg = gates.find(z => !skip[z]), z0 = zg === undefined ? 0 : zg, wall = { i: [], k: '', d: [], o: [], n: 0, at: core.length, t: S.time }; for (let q = 0; q < n; q++) { const z = (z0 + q) % n; if (skip[z]) continue; wall.i.push(tiles[z]); wall.k += kinds[z]; wall.d.push(0); wall.o.push(g.str[tiles[z]] < 5 ? g.str[tiles[z]] : 0); } if (wall.i.length < 24) return false;
  const off = new Set(); wall.i.forEach((i, z) => { if (g.bld[i] && fieldT(i)) removeBuilding(S.bById.get(g.bld[i]), false, true); const gate = 'HGVWg'.includes(wall.k[z]); if (!gate && g.str[i]) off.add(i); g.str[i] = gate ? 6 : 7; if (gate) addStr(t.pl, i); calcCost(i); }); if (off.size) { t.pl.str = t.pl.str.filter(i => !off.has(i)); t.pl._s = null; } wall.r = t.race; t[in0 ? wallSlot(t) : 'wall'] = wall; _wat = null; return true;
}
/* A town grows ring by ring: t.wall is the first wall and stays for ever as the wall of the inner city, t.wall2, t.wall3 and t.wall4 are the wider rings a large city builds around its suburbs.
   w.r = the people that built it (a conquered town keeps the wall of its builders), w.m = its moat */
const wallsOf = t => !t.wall ? [] : !t.wall2 ? [t.wall] : !t.wall3 ? [t.wall, t.wall2] : !t.wall4 ? [t.wall, t.wall2, t.wall3] : [t.wall, t.wall2, t.wall3, t.wall4], wallSlot = t => !t.wall ? 'wall' : !t.wall2 ? 'wall2' : !t.wall3 ? 'wall3' : 'wall4';
const wallRace = (t, w) => w.r === undefined ? t.race : w.r, wallStone = (t, w) => { const r = wallRace(t, w); return r === RACE_HUMAN || r === RACE_DWARF ? 'stone' : 'wood'; };
function wallBox(w) { const W = G.W; let a = 1e9, b = 1e9, c = 0, d = 0; for (const i of w.i) { const x = i % W, y = (i / W) | 0; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; }
/* tile -> [village, place in its wall], made again when a wall changes */
let _wat = null; const wallAt = i => { if (!_wat || _wat.s !== S) { _wat = new Map(); _wat.s = S; for (const t of S.towns) for (const w of wallsOf(t)) w.i.forEach((j, z) => _wat.set(j, [t, z, w])); for (const f of S.forts || []) { const t = S.tById.get(f.town); if (t) f.w.i.forEach((j, z) => _wat.set(j, [t, z, f.w])); } } return _wat.get(i); };
/* one piece is finished: from now on nobody walks through it, except through the gates */
function wallPiece(i) {
  const v = wallAt(i); if (!v) return; const [t, z, w] = v, k = w.k[z], gate = 'HGVWg'.includes(k); if (w.d[z]) return; const c = k === 'c' ? 4 : gate ? 3 : 2, m = wallStone(t, w); t[m] = Math.max(0, t[m] - c); w.d[z] = 1; if (w.bres) delete w.bres[z]; w.n++;
  if (gate) { const q = wallAt('HVW'.includes(k) ? i + (k === 'H' ? 1 : G.W) : i - (k === 'G' ? 1 : G.W)); if (q && !w.d[q[1]]) { w.d[q[1]] = 1; w.n++; } } else { G.str[i] = 5; if (G.road[i] && G.road[i] !== 3) setRoad(i, 0); G.wear[i] = 0; } if (G.feat[i]) setFeat(i, 0, 0); calcCost(i); G.dirtyB = true; fx('dust', i % G.W + 0.5, ((i / G.W) | 0) + 0.9);
  if (w.n >= w.i.length && !w.ok && !w.fort) { w.ok = 1; wallCheck(t); addLog('toren', `De ${w !== t.wall ? 'buitenmuur' : WALLNAME[wallRace(t, w)]} van ${t.name} is klaar`, t.x, t.y, 2); }
}
/* nobody may be locked in or out: when the wall is the reason that a house cannot be reached any more, it is opened at that place. A house that is shut in by something else does not count */
function wallCheck(t) {
  const W = G.W, R = 46, near = j => Math.abs(j % W - t.x) <= R && Math.abs(((j / W) | 0) - t.y) <= R, flood = (i0, max) => { const seen = new Set([i0]), st = [i0]; while (st.length && seen.size < max) { const i = st.pop(); for (const e of [1, -1, W, -W]) { const j = i + e; if (seen.has(j) || j < 0 || j >= G.N || !near(j) || !G.cost[j]) continue; seen.add(j); st.push(j); } } return seen; }, given = new Set();
  for (let round = 0; round < 6; round++) {
    const seen = flood(t.y * W + t.x, 1e5), bad = t.blds.find(b => { if (b.type === 'field' || b.type === 'fire' || given.has(b.id)) return false; const d = doorOf(b), i = d[1] * W + d[0]; return near(i) && G.cost[i] && G.region[i] === regOf(t) && !seen.has(i); }); if (!bad) return; given.add(bad.id);
    const d = doorOf(bad), comp = flood(d[1] * W + d[0], 6000); let bz = -1, bd = 1e9, bw = null; for (const w of wallsOf(t)) w.i.forEach((i, z) => { if (!w.d[z] || G.str[i] !== 5) return; let x = 0, y = 0; for (const e of [1, -1, W, -W]) { if (seen.has(i + e)) x = 1; if (comp.has(i + e)) y = 1; } if (!x || !y) return; const q = dist2(i % W, (i / W) | 0, d[0], d[1]); if (q < bd) { bd = q; bz = z; bw = w; } }); if (bz < 0) continue;
    if (bw.k[bz] === 'h' || bw.k[bz] === 'v') { const i = bw.i[bz]; if (openGate(t, i % W, (i / W) | 0, bw) && flood(d[1] * W + d[0], 6000).has(t.y * W + t.x)) continue; } G.str[wallCut(t, bz, bw)] = 1; calcCost(bw.x);
  }
}
/* take one tile out of the wall */
function wallCut(t, z, w = t.wall) { const i = w.i[z]; if (w.bres) delete w.bres; if (w.d[z]) w.n--; w.i.splice(z, 1); w.d.splice(z, 1); if (w.o) w.o.splice(z, 1); w.k = w.k.slice(0, z) + w.k.slice(z + 1); w._b = null; _wat = null; return w.x = i; }
/* one more gate in a wall that is there or is being built, on the way from (x, y) to the square. True when there was a good place for it */
function openGate(t, x, y, w = t.wall) {
  const W = G.W; if (!w) return false; const n = w.i.length; let bz = -1, bs = 1e9;
  for (let z = 0; z + 1 < n; z++) {
    const a = w.i[z], b = w.i[z + 1], k = w.k[z]; if (k !== w.k[z + 1] || k !== 'h' && k !== 'v' || Math.abs(a - b) !== (k === 'h' ? 1 : W)) continue; const e = k === 'h' ? W : 1; let ok = 1; for (const i of [a, b]) for (const d of [e, -e, 2 * e, -2 * e]) if (!G.cost[i + d] || !freeT(i + d) || isWater(G.terr[i + d]) || G.str[i + d] === 7) ok = 0;
    for (let q = Math.max(0, z - 4); q < Math.min(n, z + 6) && ok; q++) if ('HGVWg'.includes(w.k[q])) ok = 0; if (!ok) continue; const X = a % W, Y = (a / W) | 0, s = Math.hypot(X - x, Y - y) + Math.hypot(X - t.x, Y - t.y); if (s < bs) { bs = s; bz = z; }
  }
  if (bz < 0) return false; const lo = w.i[bz] < w.i[bz + 1] ? bz : bz + 1, hi = lo === bz ? bz + 1 : bz, K = w.k.split(''); if (K[bz] === 'h') { K[lo] = 'H'; K[hi] = 'G'; } else { K[lo] = w.i[lo] % W > t.x ? 'W' : 'V'; K[hi] = 'g'; } w.k = K.join('');
  if (w.d[lo] !== w.d[hi]) { w.d[lo] = w.d[hi] = 1; w.n++; } for (const z of [lo, hi]) { const i = w.i[z]; if (G.bld[i] && fieldT(i)) removeBuilding(S.bById.get(G.bld[i]), false, true); G.str[i] = 6; addStr(t.pl, i); calcCost(i); } _wat = null; G.dirtyB = true; return true;
}
/* the wall comes down: its place becomes a street or grass again */
function dropWall(t) { for (const k of ['wall4', 'wall3', 'wall2']) if (t[k]) { const a = t.wall; t.wall = t[k]; t[k] = null; dropWall(t); t.wall = a; } const w = t.wall; if (!w) return; let m = 0; w.i.forEach((i, z) => { if (w.d[z]) m++; if (G.str[i] >= 5) { G.str[i] = (w.o && w.o[z]) || ('HGVWg'.includes(w.k[z]) ? 2 : 0); if (G.str[i] && t.pl) addStr(t.pl, i); } calcCost(i); }); t.wall = null; _wat = null; if (t.pl) { for (const k in t.pl.done) if (t.pl.done[k] === 2) delete t.pl.done[k]; t.pl.no = 0; } t[wallStone(t, w)] += m; G.dirtyB = true; }
/* All tiles inside a wall: what you can reach from the heart without crossing the wall, open water or mountains. So a town with its back to the sea counts as
   closed. When the wall has a gap over land, only what lies within its outline counts. Remembered until the wall changes */
function wallInside(t, w) {
  if (w._in && w._inN === w.i.length) return w._in; const g = G, W = g.W, [a, b, c, d] = wallBox(w), M = 6, x0 = Math.max(1, a - M), y0 = Math.max(1, b - M), x1 = Math.min(W - 2, c + M), y1 = Math.min(g.H - 2, d + M), wall = new Set(w.i), seen = new Set([t.y * W + t.x]), st = [t.y * W + t.x]; let leak = 0;
  while (st.length) { const i = st.pop(), x = i % W, y = (i / W) | 0; if (x <= x0 || x >= x1 || y <= y0 || y >= y1) { leak = 1; continue; } for (const e of [1, -1, W, -W]) { const j = i + e; if (seen.has(j) || wall.has(j)) continue; const r = g.terr[j]; if (isWater(r) && g.road[j] !== 3 || r >= T.MOUNTAIN && r <= T.PEAK) continue; seen.add(j); st.push(j); } }
  if (leak) for (const i of [...seen]) { const x = i % W, y = (i / W) | 0; if (x < a || x > c || y < b || y > d) seen.delete(i); } w._in = seen; w._inN = w.i.length; return seen;
}
/* is this tile inside the wall? 1 = yes, -1 = no */
function wallSide(t, x, y, w = t.wall) { return !w || wallInside(t, w).has(y * G.W + x) ? 1 : -1; }
/* once a day: plan the first wall, build on, dig the moat, or begin the second ring around the suburbs. A wall is never pulled down again */
function ring2Wish(t) {
  const L = wallsOf(t), k = L.length, w = L[k - 1], pop = t.people.length, e = t.era || 0, r = t.race; if (!w || k > 3 || w.n < w.i.length || t.siege || (t.nowall || 0) > S.time || S.time - (w.t || 0) < YEAR * 8 || t.stone < 60) return false;
  if (!(r === RACE_ORC ? e >= 2 && pop >= [130, 300, 600][k - 1] : (r === RACE_HUMAN || r === RACE_DWARF) && e >= 3 && pop >= [200, 420, 800][k - 1])) return false; let hs = 0, out = 0; for (const b of t.blds) if (b.type === 'house') { hs++; if (!inWall(t, b.x, b.y)) out++; } return out > 9 && out > hs * (k > 1 ? 0.22 : 0.3);
}
function wallDay(t) {
  const w = t.wall; if (!w) { if ((t.day + t.id) % 6 === 0 && (!t.nowall || t.nowall < S.time) && !t.siege && wallWish(t)) { if (planWall(t)) addLog('toren', `${t.name} begint aan een ${WALLNAME[t.race]}`, t.x, t.y, 1); else t.nowall = S.time + YEAR * 3; } return; }
  if (w.n >= w.i.length) moatDay(t, w);      // the diggers go on while the masons build the second ring
  for (const q of wallsOf(t)) if (q.n < q.i.length) { for (let z = q.i.length - 1; z >= 0; z--) if (!q.d[z] && G.str[q.i[z]] < 5) wallCut(t, z, q); const on = t.pave.filter(i => G.str[i] >= 6).length; if (on > 7 || t.siege || t[wallStone(t, q)] < 24) return; let c = 4 + Math.min(6, t.people.length >> 6); for (let z = 0; z < q.i.length && c > 0; z++) if (!q.d[z] && !t.pave.includes(q.i[z]) && !'Gg'.includes(q.k[z])) { t.pave.push(q.i[z]); c--; } return; }
  if ((t.day + t.id) % 12 === 0 && ring2Wish(t)) { if (planWall(t, 1)) addLog('toren', `${t.name} is uit zijn muren gegroeid. De oude muur blijft staan om de binnenstad, en ver om de voorsteden begint een ${['tweede', 'tweede', 'derde', 'vierde'][wallsOf(t).length - 1]}`, t.x, t.y, 2); else t.nowall = S.time + YEAR * 5; }
}

/* ------------------------------------------------------------------ the moat: a ditch dug one tile outside the wall of the inner city
   w.m = { i: tiles in order around, k: per tile 'm' ditch or 'b' the place in front of a gate (stays a dam, becomes a bridge when the water comes),
           d: 0 to dig, 1 dug, 2 left out (a house, or water that was there), n: how many are done, wet: 1 = filled, f: the tiles of the feeder }
   The builders dig it tile by tile, like the wall. When the ring is ready and a river, a lake or the sea lies near, they dig a feeder and the water comes in all at once.
   The water is of the kind RIVER: slow to wade through but never a barrier that cuts the land in two (a lake would be), so nobody is ever locked in.
   G.pit = 2 marks a dug moat tile: nobody builds or lays a street there */
const MOATWORK = 8;
let _mat = null; const moatAt = i => { if (!_mat || _mat.s !== S) { _mat = new Map(); _mat.s = S; for (const t of S.towns) for (const w of wallsOf(t)) if (w.m) w.m.i.forEach((j, z) => _mat.set(j, [t, w, z])); } return _mat.get(i); };
const moatTodo = i => { const v = moatAt(i); return !!v && !v[1].m.d[v[2]]; };
function moatWish(t, w) { const r = wallRace(t, w), e = t.era || 0, pop = t.people.length; return w.n >= w.i.length && !t.siege && S.time - (w.t || 0) > YEAR * 3 && e >= 2 && (r === RACE_HUMAN || r === RACE_DWARF ? pop >= 100 : r === RACE_ORC && pop >= 80); }
function moatPlan(t, w) {
  const g = G, W = g.W, n = w.i.length, set = new Set(w.i), reg = regOf(t), I = [], K = [], seen = new Set(); let far = 0, tot = 0;
  const out = d => d === 1 ? -W : d === W ? 1 : d === -1 ? W : d === -W ? -1 : 0, step = z => { const i = w.i[z]; return [out(i - w.i[(z + n - 1) % n]), out(w.i[(z + 1) % n] - i)]; };
  // which side is the outside? the one that lies further from the heart
  for (let z = 0; z < n; z += 2) { const oa = step(z)[0]; if (!oa) continue; const i = w.i[z], j = i + oa; tot++; if (dist2(j % W, (j / W) | 0, t.x, t.y) > dist2(i % W, (i / W) | 0, t.x, t.y)) far++; } const sg = far * 2 >= tot ? 1 : -1;
  const add = (j, gate) => { if (j < W * 3 || j >= g.N - W * 3 || seen.has(j) || set.has(j)) return; seen.add(j); const x = j % W, r = g.terr[j]; if (x < 3 || x > W - 4 || isWater(r) || r >= T.MOUNTAIN && r <= T.PEAK || g.region[j] !== reg || !freeT(j) || g.str[j] >= 5 || g.pit[j] || g.own[j] && g.own[j] !== t.id || polderLand(j)) return; const up = g.bld[j - W], U = up && S.bById.get(up); if (U && BT[U.type].solid && x === U.x + (U.w >> 1)) return; I.push(j); K.push(gate ? 'b' : 'm'); };
  for (let z = 0; z < n; z++) { const q = step(z), oa = q[0] * sg, ob = q[1] * sg, i = w.i[z], gate = 'HGVWg'.includes(w.k[z]); if (oa) add(i + oa, gate); if (oa && ob && oa !== ob && oa !== -ob) add(i + oa + ob, 0); if (ob && ob !== oa) add(i + ob, gate); }
  if (I.length < 20) return false; w.m = { i: I, k: K.join(''), d: K.map(k => k === 'b' ? 1 : 0), n: K.filter(k => k === 'b').length, wet: 0, t: S.time }; _mat = null; _ya = null; return true;
}
function moatDig(i) {
  const v = moatAt(i); if (!v) return; const [t, w, z] = v, m = w.m; if (m.d[z]) return; m.d[z] = 1; m.n++; const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type === 'field') removeBuilding(b, false, true); if (G.feat[i]) setFeat(i, 0, 0);
  if (G.str[i] && G.str[i] < 5) { G.str[i] = 0; if (t.pl && t.pl.str) { t.pl.str = t.pl.str.filter(j => j !== i); t.pl._s = null; } } if (G.road[i]) setRoad(i, 0); G.pit[i] = 2; G.wear[i] = 235; calcCost(i); G.dirtyB = true; fx('dust', i % G.W + 0.5, ((i / G.W) | 0) + 0.9);
}
function moatDay(t, w) {
  const m = w.m; if (!m) { if ((t.day + t.id) % 8 === 3 && !(w.mno > S.time) && moatWish(t, w)) { if (moatPlan(t, w)) addLog('toren', `${t.name} begint een gracht te graven om de ${WALLNAME[wallRace(t, w)]}`, t.x, t.y, 1); else w.mno = S.time + YEAR * 4; } return; }
  if (m.n < m.i.length) { let on = 0; for (let z = 0; z < m.i.length; z++) if (!m.d[z]) { const i = m.i[z]; if (!freeT(i) || isWater(G.terr[i]) || polderLand(i)) { m.d[z] = 2; m.n++; } else if (t.pave.includes(i)) on++; } if (on > 5 || t.siege) return; let c = 3 + Math.min(4, t.people.length >> 6); for (let z = 0; z < m.i.length && c > 0; z++) if (!m.d[z] && !t.pave.includes(m.i[z])) { const i = m.i[z], b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type === 'field') removeBuilding(b, false, true); t.pave.push(i); c--; } return; }      // a field on the line of the ditch is given up
  if (m.wet) return; if ((t.day + t.id) % 8 === 5) for (let z = 0; z < m.i.length; z++) if (m.d[z] === 1 && m.k[z] === 'm' && !G.road[m.i[z]]) G.wear[m.i[z]] = 235;       // bare earth, as long as the ditch is dry
  if (!(m.no > S.time) && !t.siege) { if (moatFill(t, w)) addLog('golf', `De gracht van ${t.name} loopt vol water`, t.x, t.y, 2); else { m.no = S.time + YEAR * 2; if (!m.told) { m.told = 1; addLog('toren', `De droge gracht van ${t.name} is klaar`, t.x, t.y, 1); } } }
}
/* look for water within sixteen tiles of the ditch, dig a feeder to it, and let the water in. False when there is none */
function moatFill(t, w) {
  const g = G, W = g.W, m = w.m, mine = new Set(m.i), ya = yards(), R = 16; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, touch = 0; for (const i of m.i) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const d of [1, -1, W, -W]) if (!mine.has(i + d) && isWater(g.terr[i + d])) touch = 1; }
  x0 = Math.max(2, x0 - R); y0 = Math.max(2, y0 - R); x1 = Math.min(W - 3, x1 + R); y1 = Math.min(g.H - 3, y1 + R); const bw = x1 - x0 + 1, D = new Float32Array(bw * (y1 - y0 + 1)).fill(1e9), from = new Int32Array(D.length).fill(-1), done = new Uint8Array(D.length), hp = new Heap(20000), id = i => (((i / W) | 0) - y0) * bw + i % W - x0, feeder = []; let end = -1, sea = -1;
  if (!touch) { for (const i of m.i) { D[id(i)] = 0; hp.push(0, i); }
    while (hp.n && end < 0) { const i = hp.pop(), k = id(i); if (done[k]) continue; done[k] = 1; if (D[k] > R) break; for (const d of [1, -1, W, -W]) { const j = i + d, x = j % W, y = (j / W) | 0; if (x < x0 || x > x1 || y < y0 || y > y1 || mine.has(j)) continue; const r = g.terr[j]; if (isWater(r)) { end = i; sea = j; break; } if (!freeT(j) || g.str[j] >= 5 || g.pit[j] || r >= T.MOUNTAIN && r <= T.PEAK || polderLand(j)) continue; const c = D[k] + 1 + (g.str[j] >= 2 ? 3 : 0) + (ya.has(j) ? 8 : 0) + (g.bld[j] ? 1.5 : 0) + hash2(j, 7) * 0.3, q = id(j); if (c < D[q]) { D[q] = c; from[q] = i; hp.push(c, j); } } }
    if (end < 0) return false; for (let i = end; i >= 0 && D[id(i)] > 0; i = from[id(i)]) feeder.push(i); }
  const wet = (i, bridge) => { const rd = g.road[i], st = g.str[i] >= 1 && g.str[i] < 5, b = g.bld[i] && S.bById.get(g.bld[i]); if (b && b.type === 'field') removeBuilding(b, false, true); if (g.feat[i]) setFeat(i, 0, 0); if (!g.flow) g.flow = new Uint8Array(g.N); g.flow[i] = 150; setTerr(i, T.RIVER); if (bridge || rd || st) setRoad(i, 3); calcCost(i); };
  const line = (L, r) => { const o = []; for (const i of L) o.push(i % W + 0.5, ((i / W) | 0) + 0.5, r); if (o.length === 3) o.push(o[0], o[1], o[2]); if (o.length) G.riv.push(o); }, near1 = (a, b) => Math.abs(a % W - b % W) <= 1 && Math.abs(((a / W) | 0) - ((b / W) | 0)) <= 1;
  if (!G.riv) G.riv = []; let cur = []; const runs = [cur]; m.i.forEach((i, z) => { if (m.d[z] === 2) { cur = []; runs.push(cur); return; } if (cur.length && !near1(cur[cur.length - 1], i)) { cur = []; runs.push(cur); } cur.push(i); wet(i, m.k[z] === 'b'); if (m.k[z] === 'b') for (const d of [1, -1, W, -W]) if (wallAt(i - d) && wallAt(i - d)[2] === w) for (let k = 1; k < 3; k++) { const j = i + d * k; if (g.str[j] || g.road[j] || !freeT(j) || isWater(g.terr[j]) || g.pit[j] || !g.cost[j]) break; g.str[j] = 1; if (t.pl) addStr(t.pl, j); if (g.feat[j]) setFeat(j, 0, 0); g.wear[j] = 215; setRoad(j, 5); calcCost(j); } });      // and a short path leads on from every bridge
  if (runs.length === 1 && cur.length > 3 && near1(cur[0], cur[cur.length - 1])) cur.push(cur[0]); for (const L of runs) line(L, 0.43); if (feeder.length) { for (const i of feeder) wet(i, 0); const a = feeder[feeder.length - 1]; let st = a; for (const d of [1, -1, W, -W]) if (mine.has(a + d)) st = a + d; line([sea, ...feeder, st], 0.36); }
  G.dirtyR = G.dirtyB = true; m.wet = 1; m.f = feeder; fx('inflow', (sea >= 0 ? sea : m.i[0]) % W + 0.5, (((sea >= 0 ? sea : m.i[0]) / W) | 0) + 0.5, 3); return true;
}

/* ------------------------------------------------------------------ for the makers of war
   gatesOf(t)       every gate: { wall: 0 inner or 1 outer, a, b: its two tiles, front: the tile before it (a bridge when there is a moat), out: one tile further, in: the tile behind it, built }
   inWall(t, x, y)  0 = outside, 1 = inside the outer wall only, 2 = in the inner city (or inside the only wall)
   wallBreach(i)    knocks a hole in a piece of wall: people can walk through, and the town lays it again later (until then w.bres[z] is 1, so that the rubble is drawn). False for a gate or a piece that is not there
   wallPosts(t, n)  up to n tiles just behind the wall beside towers and gates, where defenders can stand
   gatesShut(t, on) closes all gates (nobody gets through, friend or foe) or opens them again. Open them when the siege is over: a town with shut gates starves
   siegeRing(t)     how far from the heart an army has to stay to lie outside the walls
   moatAt(i)        is this tile part of a moat; wallShare(t) how closed the best wall is, 0 .. 1 */
function gatesOf(t) { const o = [], W = G.W; wallsOf(t).forEach((w, k) => { for (let z = 0; z < w.i.length; z++) { const c = w.k[z]; if (c !== 'H' && c !== 'V' && c !== 'W') continue; const a = w.i[z], b = a + (c === 'H' ? 1 : W), e = c === 'H' ? W : 1, s = dist2((a + e) % W, ((a + e) / W) | 0, t.x, t.y) > dist2((a - e) % W, ((a - e) / W) | 0, t.x, t.y) ? e : -e; o.push({ wall: k, a, b, front: a + s, out: a + 2 * s, in: a - s, built: w.d[z] ? 1 : 0 }); } }); return o; }
const inWall = (t, x, y) => t.wall && wallSide(t, x, y, t.wall) > 0 || !t.wall && t.vs && t.vs.w && wallSide(t, x, y, t.vs.w) > 0 ? 2 : t.wall2 && wallsOf(t).some((w, k) => k && wallSide(t, x, y, w) > 0) ? 1 : 0;      // t.vs: only a bank of earth so far (43_vest.js)
function wallBreach(i) { const v = wallAt(i); if (!v) return false; const [t, z, w] = v; if (!w.d[z] || 'HGVWg'.includes(w.k[z])) return false; w.d[z] = 0; (w.bres || (w.bres = {}))[z] = 1; w.n--; w.ok = 0; G.str[i] = 7; calcCost(i); G.scorch[i] = 200; G.dirtyB = true; fx('dust', i % G.W + 0.5, ((i / G.W) | 0) + 0.9); return true; }
function wallPosts(t, n) { const o = [], W = G.W, seen = new Set(); for (const w of wallsOf(t).reverse()) for (let z = 0; z < w.i.length && o.length < n; z++) { if (!'cHVW'.includes(w.k[z]) || !w.d[z]) continue; const i = w.i[z]; let b = -1, bd = 1e9; for (let k = 0; k < 8; k++) { const j = i + DIR8[k][0] + DIR8[k][1] * W; if (!G.cost[j] || G.str[j] >= 5 || G.bld[j] || isWater(G.terr[j]) || seen.has(j)) continue; const d = dist2(j % W, (j / W) | 0, t.x, t.y); if (d < bd) { bd = d; b = j; } } if (b >= 0 && bd < dist2(i % W, (i / W) | 0, t.x, t.y)) { seen.add(b); o.push(b); } } return o; }
const shutAt = i => { const v = wallAt(i); return !!v && !!v[0].shut; };
function gatesShut(t, on) { t.shut = on ? 1 : 0; for (const w of wallsOf(t)) w.i.forEach((i, z) => { if ('HGVWg'.includes(w.k[z])) calcCost(i); }); if (typeof RT !== 'undefined') { RT.clear(); RTV++; } }
function siegeRing(t) { const W = G.W; let r = 0; for (const w of wallsOf(t)) for (const i of w.i) r = Math.max(r, Math.hypot(i % W - t.x, ((i / W) | 0) - t.y)); return r ? r + 4 : (t.rad || 8) + 3; }

/* the cathedral or castle of a capital is 4 x 3 tiles: may this hall or temple grow that wide? returns the tile of its new top left corner, or -1.
   A field, a footpath, or one or two ordinary houses beside it make way for it; a street, a square or another public building does not */
function grandSite(t, b) {
  const W = G.W, reg = regOf(t); let best = -1, bc = 26; for (const X of [b.x - 1, b.x]) { let c = X === b.x ? 0.5 : 0; const seen = new Set();
    for (let y = 0; y < 3 && c < bc; y++) for (let x = 0; x < 4; x++) { const i = (b.y + y) * W + X + x, z = G.bld[i], B = z && S.bById.get(z); if (z === b.id) continue; if (G.str[i] > 1 || !TERR[G.terr[i]].build || G.region[i] !== reg || G.pit[i]) { c = 99; break; } if (G.str[i]) c += 2; if (B && !seen.has(z)) { seen.add(z); c += B.type === 'field' ? 1 : B.type === 'house' ? 8 + B.tier : B.type === 'store' || B.type === 'well' || B.type === 'tower' || B.type === 'statue' || B.type === 'shrine' ? 9 : 99; } }
    for (let x = 0; x < 4 && c < bc; x++) { const u = (b.y - 2) * W + X + x, B = G.bld[u] && S.bById.get(G.bld[u]); if (B && B !== b && BT[B.type].solid && B.y + B.h === b.y - 1 && X + x === B.x + (B.w >> 1) && G.str[u + W] < 2) c = 99; }
    if (c < bc) { bc = c; best = b.y * W + X; } } return best;
}
/* The great cathedral and the great castle. makeGrand(t, b) starts the work on a hall or temple that stands finished, and says whether that worked:
   the building gets its 4 x 3 tiles, fields and trees make way, and the door gets its path. need = what the builders still have to bring */
const GRAND = { hall: { pop: 150, need: { wood: 60, stone: 130 }, work: 260 }, temple: { pop: 200, need: { wood: 40, stone: 120 }, work: 240 } };
function makeGrand(t, b) {
  const D = GRAND[b.type], W = G.W; if (!D || b.tier > 1 || b.prog < 1) return false; const at = grandSite(t, b); if (at < 0) return false; const X = at % W;
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { const i = (b.y + y) * W + X + x, z = G.bld[i] && S.bById.get(G.bld[i]); if (z && z !== b) removeBuilding(z, false, true); if (G.str[i] === 1) G.str[i] = 0; } if (t.pl && t.pl.str) { t.pl.str = t.pl.str.filter(i => G.str[i]); t.pl._s = null; } for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const i = (b.y + y) * W + b.x + x; if (G.bld[i] === b.id) G.bld[i] = 0; }
  b.x = X; b.w = 4; b.h = 3; stepAside(b); for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { const i = (b.y + y) * W + X + x; G.bld[i] = b.id; if (G.feat[i]) { G.feat[i] = 0; G.grow[i] = 0; } G.wear[i] = 0; if (G.road[i] !== 3) G.road[i] = 0; calcCost(i); markChunk(i); } G.dirtyB = true;
  b.tier = 2; b.up = 1; b.prog = 0.3; b.need = Object.assign({}, D.need); let m = 0; for (const k in b.need) m += b.need[k]; b.tot = Math.round(m / 0.7); b.got = b.tot - m; b.work = D.work; t._i = null; if (t.pl && t.pl.lot) delete t.pl.lot[b.type];
  const d = (b.y + 3) * W + X + 2; if (t.pl && t.pl.v === 2 && !(G.str[d] >= 1 && G.str[d] < 5)) { keepLots(t); const w = footWay(t, X, b.y, 4, 3); if (w) stampWay(t, w, 2, 1); } return true;
}
function grandDay(t) {
  if ((t.day + t.id) % 4 || (t.era || 0) < 3 || t.siege) return; const pop = t.people.length, R = realmOf2(t); if (pop < 150 || t.stone < 100 || t.wood < 60) return;
  for (const b of t.blds) { const D = GRAND[b.type]; if (!D || b.tier !== 1 || b.prog < 1 || pop < D.pop || b.type === 'hall' && !(R && R.cap === t.id)) continue; if (b.nog > S.time) continue; if (!makeGrand(t, b)) { b.nog = S.time + YEAR * 5; continue; } addLog(b.type === 'hall' ? 'kroon' : 'huis', b.type === 'hall' ? `${t.name} is de hoofdstad van een groot rijk: ${deB(b)} wordt groter dan ooit` : `In ${t.name} begint de bouw van een reusachtige ${bName(b)}`, t.x, t.y, 2); return; }
}
/* ------------------------------------------------------------------ a place for a world wonder (6 x 4 tiles, js/43_wonder.js)
   wonderPlot(t, at): the tile of the top left corner, or -1. at = the land that suits it: 'kust', 'bos', 'berg', 'vlakte' or 'heuvel'.
   It comes just outside the houses, in full view, rather north of the town than south (every front looks to the south), with open ground before its door.
   Fields that lie there are given up at once. wonderCourt(t, b), after the building has been placed: a forecourt that stays free, and an avenue to the square */
function wonderPlot(t, at) {
  if (!t.pl || t.pl.v !== 2) planTown(t); const g = G, W = g.W, P = t.pl, rb = townSize(t), R = Math.ceil(rb + 17), lines = P._ln || (P._ln = shapeLines(t)), C = [], up = landBands()[0]; freeMap(t, regOf(t), R + 10, 1); let best = null, bs = 1e9;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R + (dy + R & 1); dx <= R; dx += 2) {
    const cx = t.x + dx, cy = t.y + dy, X = cx - 3, Y = cy - 2, dd = heartD(t, cx, cy); if (dd < Math.max(9, rb * 0.6) || dd > rb + 15 || X < 5 || Y < 7 || X > W - 12 || Y > g.H - 12 || badIn(X, Y, 6, 4)) continue; const court = badIn(X - 1, Y + 4, 8, 4); if (court > 7) continue;
    let wet = 0, rock = 0, tree = 0, wall = 0; for (let r = 5; r < 12; r += 2) for (let q = 0; q < 8; q++) { const x = cx + DIR8[q][0] * r * (q > 3 ? 0.75 : 1) | 0, y = cy + DIR8[q][1] * r * (q > 3 ? 0.75 : 1) | 0; if (!inb(x, y)) continue; const i = y * W + x, z = g.terr[i]; if (isSea(z)) wet++; if (z >= T.HILL && z <= T.PEAK) rock += DIR8[q][1] < 0 ? 1.5 : 0.7; if (isTree(g.feat[i])) tree++; if (g.str[i] === 5 || g.str[i] === 7) wall++; }
    const fit = at === 'kust' ? Math.min(9, wet) * 1.5 : at === 'bos' ? Math.min(14, tree) * 0.8 : at === 'berg' ? Math.min(11, rock) * 1.1 : at === 'heuvel' ? clamp((g.elev[cy * W + cx] - up + 26) * 0.35, 0, 11) : 11 - Math.min(11, tree * 0.6 + rock + wet * 0.7);
    C.push([Math.abs(dd - rb - 5) * 0.55 + court * 0.8 + (dy > 0 ? Math.min(1, dy / rb) * 4 : 0) + wall * 0.2 + hash2(X * 7 + t.id, Y) * 1.5 - fit, X, Y]);
  }
  C.sort((a, b) => a[0] - b[0]); for (let k = 0; k < C.length && k < 90; k++) {
    let [s, X, Y] = C[k]; if (s > bs) break; const z = rough(X, Y, 6, 5); if (z > 22) continue; if (z > 6) s += (z - 6) * 0.3; for (const x of [0, 3, 5]) s += hidden(X + x, Y + 3) * 2.2; for (let y = 0; y < 8; y++) for (let x = -1; x < 7; x++) { const i = (Y + y) * W + X + x; if (lines.has(i)) s += 0.12; if (fieldT(i)) s += 0.05; }
    for (let y = 1; y < 6; y++) for (let x = 0; x < 6; x++) if (!freeT((Y - y) * W + X + x)) s += 0.45; if (s < bs) { bs = s; best = [X, Y]; }      // it is high: whatever stands right behind it disappears
  }
  if (!best) return -1; clearFields(t, best[0], best[1], 6, 4); return best[1] * W + best[0];
}
function wonderCourt(t, b) {
  const P = t.pl; if (!P || P.v !== 2) return; const g = G, W = g.W, X = b.x, Y = b.y + b.h; P.won = { X: X - 1, Y, w: 8, h: 4 }; _ya = null; clearFields(t, X - 1, Y, 8, 4); stampSquare(t, X + 3, Y + 1, 4.2, 1.6, 1);
  const court = []; for (let y = 0; y < 3; y++) for (let x = -2; x < 9; x++) { const i = (Y + y) * W + X + x; if (g.str[i] === 4) { court.push(i); if (g.feat[i]) setFeat(i, 0, 0); if (!greenT(i, t)) (P.todo || (P.todo = [])).push(i); } }
  keepLots(t); const on = new Set(court), sq = STY[t.race].sq, road = () => streetWay(X + 3, Y + 2, t.x, t.y, { trees: 0, field: 0.5, room: 14, wet: 9, max: 7000, court: 1, goal: i => g.str[i] === 4 && !on.has(i) && Math.abs(i % W - t.x) <= sq[0] + 1 && Math.abs(((i / W) | 0) - t.y) <= sq[1] + 1 }); let w = road(); if (t.wall && (!w || w.length > Math.hypot(X + 3 - t.x, Y + 2 - t.y) * 1.5 + 5) && openGate(t, X + 3, Y + 2)) w = road() || w; if (w && !wetTooLong(w)) { stampWay(t, w, 3, 1); P.ave = w.filter(i => g.str[i] === 3); }
}
/* how well does the wall protect: 0 = no wall, 1 = closed all around */
const wallShare = t => { let s = 0; if (t) for (const w of wallsOf(t)) s = Math.max(s, w.n / w.i.length); return s; };

/* ------------------------------------------------------------------ what a street is made of */
const strClass = i => { const k = G.str[i]; return k >= 3 ? 0 : k === 2 ? 1 : 2; };
const hamlet = t => !!t.pl && !t.pl.grown;
const firstRoad = (i, t) => hamlet(t) ? 5 : STY[t.race].base[strClass(i)];
/* which surface belongs here in this age: 1 mud, 4 gravel, 2 stone, 5 footpath */
function roadKind(i, t) { if (G.terr[i] === T.RIVER) return 3; if (G.str[i] >= 6) { const v = wallAt(i); if (v && !v[2].d[v[1]]) return WALLWORK; } if (moatTodo(i)) return MOATWORK; const q = STY[t.race], c = strClass(i), era = t.era || 0; if (era >= q.stone[c]) return 2; if (era >= q.gravel[c]) return 4; return q.base[c]; }
/* the pave list for the builders: bridges first, then from the square outwards */
function planPave(t) {
  if (!t.pl || t.pl.v !== 2) planTown(t); const W = G.W, max = 12 + Math.min(18, t.people.length >> 4); t.pave = t.pave.filter(i => G.str[i] >= 5 ? roadKind(i, t) === WALLWORK : moatTodo(i) ? freeT(i) : G.terr[i] === T.RIVER ? G.road[i] !== 3 && bridgeDir(i) >= 0 : !G.bld[i] && G.road[i] && G.road[i] !== roadKind(i, t)); wallDay(t); if (t.pave.length > max) return; const C = [], on = new Set(t.pave);
  for (const i of t.pl.str) { if (on.has(i)) continue; const dd = heartD(t, i % W, (i / W) | 0); if (G.terr[i] === T.RIVER) { if (G.road[i] !== 3 && bridgeDir(i) >= 0) C.push([dd - 60, i, [i]]); continue; } if (G.bld[i] || t.stone < 14 || !t.pl.grown || (!G.road[i] && G.str[i] !== 4) || greenT(i, t)) continue; const k = roadKind(i, t); if (k !== G.road[i] && (k === 4 || k === 2) && G.road[i] !== 2) C.push([dd + strClass(i) * 7, i, null]); }
  C.sort((a, b) => a[0] - b[0]); for (const c of C.slice(0, max)) if (!c[2]) t.pave.push(c[1]); else for (const j of c[2]) if (G.road[j] !== 3 && !t.pave.includes(j)) t.pave.push(j);
}
/* feet: streets wear quickly, the grass beside them hardly */
function treadOn(i) {
  if (G.bld[i]) return; const r = G.road[i]; if (r >= 2) return; const w = G.wear[i], k = G.str ? G.str[i] : 0;
  if (k) { const o = S.tById.get(G.own[i]); if (k === 4 && o && greenT(i, o)) { if (w < 70) G.wear[i] = w + 1; return; } if (w < 250) { G.wear[i] = Math.min(255, w + 5); if ((w & 15) > 9) G.dirtyB = true; } if (w > 150 && !r && G.terr[i] !== T.RIVER) setRoad(i, o ? firstRoad(i, o) : k === 1 ? 5 : 1); return; }
  if (rnd() > 0.5) return; if (G.own[i]) { if (w < 84) G.wear[i] = w + 1; return; } if (w < 250) { G.wear[i] = w + 3; if ((w & 15) > 12) G.dirtyB = true; if (w > 150 && !r && G.terr[i] !== T.RIVER && !(isTree(G.feat[i]) && G.grow[i] > 120)) setRoad(i, 1); }
}

/* a tree here would hide the front of a house */
const facade = i => { for (const d of [G.W, G.W * 2]) for (const x of [-1, 0, 1]) { const b = G.bld[i - d + x], B = b && S.bById.get(b); if (B && BT[B.type].solid) return true; } return false; };
/* The first years: a handful of settlers around a fire. The square and the streets are planned but nobody has paved anything yet. Footpaths run from the
   doors to the fire, and the bare ground around it grows with the number of feet. From fourteen people on, or in the next age, it becomes a village (P.grown) */
function hamletDay(t) {
  const P = t.pl, pop = t.people.length, g = G, W = g.W; if (P.grown) return; if (pop >= 14 || (t.era || 0) > 0 || t.blds.length > 20) { P.grown = 1; P.pad = P.paths = null; return; }
  const q = (1.15 + pop * 0.13) * (t.race === RACE_ORC ? 1.3 : 1), green = t.race === RACE_HUMAN || t.race === RACE_ELF; for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const i = (t.y + y) * W + t.x + x; if (!inb(t.x + x, t.y + y) || g.str[i] !== 4 || g.bld[i] || g.road[i]) continue; const d = Math.hypot(x, y / 0.8); if (green) { if (d < 1.7 && g.wear[i] < 160) { g.wear[i] = Math.min(160, g.wear[i] + 50); g.dirtyB = true; } } else if (d < q) { g.wear[i] = 215; setRoad(i, STY[t.race].base[0]); } }
  // a path from every new door to the fire, or to a path that leads there; five or six steps are trodden each day
  const L = P.paths || (P.paths = []), T0 = P.pad || (P.pad = []); for (const b of t.blds) { if (b.prog < 1 || !BT[b.type].solid || b.w < 2 || L.includes(b.id)) continue; L.push(b.id); keepLots(t); const x = b.x + (b.w >> 1), y = b.y + b.h, w = streetWay(x, y, t.x, t.y, { trees: 0.3, field: 7, room: 8, max: 1500, bend: 1.4, wz: 4, wet: 8, goal: i => dist2(i % W, (i / W) | 0, t.x, t.y) < 3.2 || g.road[i] === 5 && (i % W !== x || ((i / W) | 0) !== y) }); if (w && w.length < 26 && !wetTooLong(w)) for (const i of w) T0.push(i); }
  for (const i of T0.splice(0, 6)) if (!g.bld[i] && !g.road[i] && g.terr[i] !== T.RIVER && g.str[i] < 5) { if (!g.str[i]) { g.str[i] = 1; addStr(P, i); calcCost(i); } if (g.feat[i]) setFeat(i, 0, 0); g.wear[i] = 215; setRoad(i, 5); }
}
/* a building that has all its materials and is as good as ready gets its last nail. The hammering stops at 99 percent now and then, and then all builders keep standing around it */
function lastNail(t) { for (const b of t.blds) if (b.prog >= 0.985 && b.prog < 1) { let open = 0; for (const k in b.need) if (b.need[k] > 0) open = 1; if (open) continue; b.prog = 1; b.hp = 100; built(b, t, t.people.find(isAdult) || t.people[0]); } }
/* ------------------------------------------------------------------ every day: open new streets, clear the plots, move the fields along */
function planDay(t) {
  const P = t.pl; if (!P || P.v !== 2) { planTown(t); return; } if (P.race === undefined) P.race = t.race; else if (P.race !== t.race) planRace(t, P.race); if (t.race === RACE_ELF && !(P.gl && P.gl.length)) P.gl = [[t.x, t.y, 3.4]];      /* elves always have a first glade to build around */ const g = G, W = g.W, pop = t.people.length, q = STY[t.race];
  // the newest streets are trodden, beginning at the village
  hamletDay(t); { const c = t.y * W + t.x, r = g.road[c + W]; if (r && r !== 3 && r !== g.road[c] && g.road[c - W] && g.str[c + W] === 4) setRoad(c, r); }      // under the fire lies the same ground as around it
  if (P.grown) { let n = 3 + (pop >> 4); const base = q.base; for (const i of P.str) { if (!n) break; if (g.road[i] !== 5 || g.str[i] < 2 || g.str[i] > 4 || g.bld[i] || greenT(i, t)) continue; const r = base[strClass(i)]; if (r !== 5) { setRoad(i, r); n--; } } }
  if (P.grown && P.todo && P.todo.length) { for (const i of P.todo.splice(0, 5 + (pop >> 2))) if (!g.bld[i] && !g.road[i] && g.terr[i] !== T.RIVER && g.str[i] && !greenT(i, t)) { g.wear[i] = 215; setRoad(i, firstRoad(i, t)); } }
  // trees between the houses are cut for timber; a few stay for shade
  { let n = 3 + (pop >> 5); for (const i of P.str) { if (!n) break; if (g.str[i] > 4) continue; if (g.road[i] === 3) for (const j of [i + 1, i - 1, i + W, i - W]) if (g.feat[j] && !isWater(g.terr[j]) && !g.bld[j]) setFeat(j, 0, 0); for (const j of [i, i + W]) if (n && isTree(g.feat[j]) && !g.bld[j] && (j === i || g.grow[j] > 60)) { setFeat(j, 0, 0); n--; } } }
  if (q.keep >= 1) { /* the elves leave all the other trees */ } else if (pop > 5) { let n = 2 + (pop >> 4), cut = 0; const fell = i => { const f = g.feat[i]; if (!f || g.bld[i]) return; const X = i % W, Y = (i / W) | 0; if (isTree(f) ? hash2(X * 5 + 3, Y * 7 + 1) < q.keep && g.str[i] < 2 && !facade(i) : f !== F.STUMP && f !== F.BURNT && !(f === F.ROCK && t.race !== RACE_DWARF)) return; setFeat(i, 0, 0); n--; if (isTree(f)) cut++; };
    const step = 1 + (P.str.length / 160 | 0), o0 = (t.day || 0) % step; for (let k = o0; k < P.str.length && n > 0; k += step) { const i = P.str[k]; if (g.str[i] < 2) continue; for (let y = -3; y <= 1 && n > 0; y++) for (let x = -3; x <= 3 && n > 0; x++) fell(i + x + y * W); }
    for (const b of t.blds) { if (n <= 0) break; if (b.type === 'field' || (b.id + (t.day || 0)) % 3) continue; for (let y = -2; y <= b.h + 1; y++) for (let x = -2; x <= b.w + 1; x++) if (n > 0) fell((b.y + y) * W + b.x + x); } if (cut) give(t, 'wood', cut * 1.5); }
  // a few trees for shade beside the streets, never in front of a house
  if (q.keep < 1 && pop > 12 && SN < 3) { let n = 1 + (pop >> 6); for (let k = (t.day * 37 + t.id) % Math.max(1, P.str.length), z = 0; z < 60 && n > 0 && z < P.str.length; z++, k = (k + 7) % P.str.length) { const i = P.str[k]; if (g.str[i] < 2 || g.str[i] > 4) continue; for (const d of [1, -1, W, -W, 2, -2]) { const j = i + d, X = j % W, Y = (j / W) | 0; if (hash2(X * 5 + 3, Y * 7 + 1) >= q.keep || g.bld[j] || g.str[j] || g.road[j] || g.feat[j] || g.wear[j] > 90 || g.own[j] !== t.id || TERR[g.terr[j]].fert < 0.12 || facade(j) || yards().has(j) || bankT(j)) continue; setFeat(j, wildTree(g.terr[j], g.temp[j]), 95); n--; break; } } }
  // the herd does not graze between the houses
  if (t.wei && (t.day + t.id) % 5 === 0 && (heartD(t, t.wei % W, (t.wei / W) | 0) < P.rb + 2.5 || yards().has(t.wei))) t.wei = pasture(t); if (t.pen && yards().has(t.pen)) t.pen = 0;
  // barns do not stay in the heart of a town: the next one is built at the edge
  if (pop > 80 && (t.race === RACE_HUMAN || t.race === RACE_DWARF) && (t.day + t.id) % 8 === 0) { const st = t.blds.filter(b => b.type === 'store' && b.prog >= 1); if (st.length > 1) { const b = st.sort((x, y) => heartD(t, x.x, x.y) - heartD(t, y.x, y.y))[0]; if (heartD(t, b.x + 0.5, b.y + 1) < 9) removeBuilding(b, false, true); } }
  // the town has grown around an old field: it becomes building land, a new one is laid out further away
  if (t.race === RACE_GNOME && (t.day + t.id) % 2 === 0) looseBed(t); if ((t.day + t.id) % 6 === 0) { quayWay(t); if (P.won && !t.blds.some(b => b.type === 'wonder')) { P.won = P.ave = null; _ya = null; } }
  if (t.race !== RACE_GNOME && pop > 40 && (t.day + t.id) % 2 === 0) { const rb = townSize(t); let c = null, cs = rb * 0.8; for (const b of t.blds) { if (b.type !== 'field' || b.st === 2) continue; const s = heartD(t, b.x + 0.5, b.y + 0.5); if (s < cs) { cs = s; c = b; } } if (c) removeBuilding(c, false, true); }
  // small squares appear once the quarter around them is there
  if (pop > 60 && (t.day + t.id) % 4 === 0) for (const s of shapeOf(t)) if (s.sq && P.done[s.k] === 1 && !P.done['q' + s.k]) { const e = s.pts[s.pts.length - 1], X = Math.round(e[0]), Y = Math.round(e[1]); P.done['q' + s.k] = 1; let hs = 0; for (const b of t.blds) if (b.type === 'house' && dist2(b.x + 0.5, b.y + 1, X, Y) < 34) hs++; if (hs < 4) { P.done['q' + s.k] = 0; continue; } if (inb(X, Y) && strSet(P).has(Y * W + X)) { stampSquare(t, X, Y, s.sq, s.sq * 0.82); break; } }
}

/* ------------------------------------------------------------------ craters: a small pit between the houses is filled up again, around a large one the streets find a new way */
function pitDay(t) {
  if (!S.pits || !S.pits.length) return; const P = t.pl, W = G.W, seen = P.px || (P.px = []);
  for (const p of S.pits.slice()) {
    const d = heartD(t, p.x, p.y); if (d > (P.rb || 8) + 16) continue;
    if (p.r <= 2.4 && d < (P.rb || 8) + 3) { if (S.time - p.t > DAY * 5 && !t.siege) { fillPit(p); seen.length = 0; return; } }
    const key = Math.round(p.t * 4) + (p.x | 0) * 7; if (seen.includes(key)) continue; seen.push(key); if (seen.length > 30) seen.shift(); pitRound(t, p);
  }
}
/* the villagers throw earth into it until it is level */
function fillPit(p) {
  const g = G, W = g.W, R = Math.ceil(p.r + 1), x0 = p.x | 0, y0 = p.y | 0; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const X = x0 + x, Y = y0 + y, i = Y * W + X; if (!inb(X, Y) || !g.pit[i]) continue; g.pit[i] = 0; g.elev[i] = clamp(Math.round(p.l) - 1, 98, 255); g.scorch[i] = 0; const k = landKind(g.elev[i], baseTerr(i)); if (g.terr[i] !== k) setTerr(i, k); else { calcCost(i); markChunk(i); } fx('dust', X + 0.5, Y + 0.9); }
  S.pits = S.pits.filter(q => q !== p); g.dirtyE = g.dirtyB = true;
}
function pitRound(t, p) {
  const g = G, P = t.pl, W = g.W, R = Math.ceil(p.r * 1.3) + 2, x0 = p.x | 0, y0 = p.y | 0; let cut = 0; const ends = [];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const X = x0 + x, Y = y0 + y, i = Y * W + X; if (!inb(X, Y) || !g.pit[i] || !g.str[i]) continue; if (g.str[i] > 4) { const v = wallAt(i); if (v) wallCut(v[0], v[1], v[2]); } g.str[i] = 0; calcCost(i); cut++; } if (!cut) return;
  P.str = P.str.filter(i => g.str[i]); P._s = null; if (P.todo) P.todo = P.todo.filter(i => g.str[i]);
  // the streets that end at the edge now are joined by a path along it
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const X = x0 + x, Y = y0 + y, i = Y * W + X; if (!inb(X, Y) || g.pit[i] || g.str[i] < 1 || g.str[i] > 4) continue; let e = 0; for (let k = 0; k < 8 && !e; k++) if (g.pit[i + DIR8[k][0] + DIR8[k][1] * W]) e = 1; if (e) ends.push([Math.atan2(Y + 0.5 - p.y, X + 0.5 - p.x), X, Y, g.str[i]]); }
  ends.sort((a, b) => a[0] - b[0]); const E = []; for (const e of ends) { const q = E[E.length - 1]; if (q && dist2(q[1], q[2], e[1], e[2]) < 9) { if (e[3] > q[3]) E[E.length - 1] = e; } else E.push(e); } if (E.length < 2) return; keepLots(t);
  for (let k = 0; k < (E.length === 2 ? 1 : E.length); k++) { const a = E[k], b = E[(k + 1) % E.length], w = streetWay(a[1], a[2], b[1], b[2], { room: R + 3, trees: 0.2, field: 2, wet: 8, max: 4000 }); if (w && w.length < p.r * 7 + 14 && !wetTooLong(w)) stampWay(t, w, Math.min(2, Math.max(1, Math.min(a[3], b[3]))), 1); }
}
/* a country road with a hole in it is laid around the hole */
function pitWays() {
  if (!S.pits || !S.pits.length || !S.ways) return; for (let z = S.ways.length - 1; z >= 0; z--) { const w = S.ways[z]; let a = -1, b = -1; for (let k = 0; k < w.p.length; k++) if (G.pit[w.p[k]]) { if (a < 0) a = k; b = k; } if (a < 0) continue; const W = G.W, i = w.p[a - 1], j = w.p[b + 1]; for (let k = a; k <= b; k++) if (G.pit[w.p[k]] && G.str[w.p[k]] && G.str[w.p[k]] < 5) { G.str[w.p[k]] = 0; calcCost(w.p[k]); }
    const q = i === undefined || j === undefined ? null : streetWay(i % W, (i / W) | 0, j % W, (j / W) | 0, { room: 16, max: 9000, wet: 9, trees: 0.7, field: 4 }); if (!q || wetTooLong(q)) { S.ways.splice(z, 1); continue; } for (const v of q) if (!G.bld[v] && G.str[v] < 2) { G.str[v] = 2; calcCost(v); } w.p.splice(a - 1, b - a + 3, ...q); w.m = Math.min(w.m, a - 1); }
}

/* ------------------------------------------------------------------ the graveyard: a small plot with neat rows, behind the houses */
function graveSpot(t) {
  const g = G, W = g.W, reg = regOf(t); if (!t.pl || t.pl.v !== 2) planTown(t); const P = t.pl, ok = i => !g.bld[i] && !g.str[i] && !g.road[i] && g.cost[i] && g.cost[i] < 9 && g.region[i] === reg && (!g.own[i] || g.own[i] === t.id), ys = yards();
  if (!P.gy || (P.gy.full && P.gy.n < 3 && t.people.length > 40 && !(P.gyNo > S.time))) {
    const lines = P._ln || (P._ln = shapeLines(t)), rb = townSize(t); let best = null, bs = 1e9; const n = RING.upto(Math.min(28, rb / 0.8 + 9));
    // first with room for the low wall around it, otherwise without
    for (const m of [1, 0]) for (let k = 0; k < n && !(best && !m); k++) { const X = t.x + RING.dx[k] - 3, Y = t.y + RING.dy[k] - 2, dd = heartD(t, X + 3, Y + 2); if (dd < 7 || X < 4 || Y < 4 || X > W - 12 || Y > g.H - 9) continue; let tr = 0, bad = 0, ln = 0; for (let y = -m; y < 4 + m && !bad; y++) for (let x = -m; x < 7 + m; x++) { const i = (Y + y) * W + X + x; if (!ok(i) || ys.has(i)) { bad = 1; break; } if (isTree(g.feat[i])) tr++; if (lines.has(i)) ln++; } if (bad) continue; const s = Math.abs(dd - rb - 3) + tr * 0.09 + ln * 0.4 + (Y > t.y ? 2 : 0) + hash2(X + t.id, Y) * 2; if (s < bs) { bs = s; best = { x: X, y: Y, n: P.gy ? P.gy.n + 1 : 1, full: 0 }; } }
    if (!best) { P.gyNo = S.time + YEAR; if (!P.gy) return; } else { if (P.gy) (P.oy || (P.oy = [])).push({ x: P.gy.x, y: P.gy.y }); P.gy = best; _ya = null; keepLots(t); const w = streetWay(best.x + 3, best.y + 4, t.x, t.y, { trees: 0.3, field: 9, room: 8, max: 1800, bend: 0.5, goal: i => g.str[i] >= 1 && g.str[i] < 5 }); if (w && w.length < 24 && !wetTooLong(w)) stampWay(t, w, 1, 1); } }
  const p = P.gy, free = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) { const X = p.x + x, Y = p.y + y, i = Y * W + X; if ((X + Y * 2) % 2 === 0 && ok(i) && g.feat[i] !== F.GRAVE) free.push(i); }
  if (free.length) { const i = free[0]; if (g.feat[i]) setFeat(i, 0, 0); t.cem = i; return; } p.full = 1; let old = -1, od = 1e9; for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) { const i = (p.y + y) * W + p.x + x, v = S.graves.get(i); if (v && v.day < od) { od = v.day; old = i; } } if (old >= 0) { S.graves.delete(old); setFeat(old, 0, 0); t.cem = old; }
}

/* ------------------------------------------------------------------ room for every village: open country lies between two places, and more of it around a city */
/* a new village keeps this distance to an existing one; larger maps can spare more land */
const elbow = q => clamp(25 + (G.W - 224) * 0.03, 25, 34) + clamp(q.rad || 7, 8, 30) * 0.85;
/* the heart of a village lies on level ground, and not hidden behind a mountain */
function heartLand(x, y) { if (x < 6 || y < 5 || x > G.W - 7 || y > G.H - 6) return 0; let p = hidden(x, y) * 7; for (const [a, b] of [[-3, -2], [3, -2], [0, -4], [-4, 1], [4, 1]]) p += hidden(x + a, y + b) * 2.5; const z = rough(x - 4, y - 3, 9, 7); return p + (z > 7 ? Math.min(20, (z - 7) * 0.7) : 0); }
function findSpot(race, x, y, r, realm, minGap = 20) {
  const W = G.W, reg = G.region[(y | 0) * W + (x | 0)], near1 = S.towns.filter(t => dist2(t.x, t.y, x, y) < (r * 2.2 + 60) * (r * 2.2 + 60)), gaps = near1.map(t => { const g = realm ? elbow(t) : Math.max(minGap, elbow(t) - 8); return g * g; }); let best = -1, bs = 6; if (realm) r = Math.max(r, Math.min(90, 62 + (G.W - 224) * 0.06));
  for (let k = 0; k < (realm ? 130 : 80); k++) {
    const a = rnd() * 6.283, d = (realm ? 0.4 + 0.6 * Math.sqrt(rnd()) : Math.sqrt(rnd())) * r, X = Math.round(x + Math.cos(a) * d), Y = Math.round(y + Math.sin(a) * d); if (!inb(X, Y) || G.region[Y * W + X] !== reg) continue;
    let bad = 0; for (let z = 0; z < near1.length && !bad; z++) if (dist2(near1[z].x, near1[z].y, X, Y) < gaps[z]) bad = 1; if (bad) continue; const o = G.own[Y * W + X]; if (o && realm) { const q = S.tById.get(o); if (q && q.realm !== realm.id) continue; }
    const s = siteScore(race, X, Y) - d * (realm ? 0.24 : 0.35) - heartLand(X, Y); if (s > bs) { bs = s; best = Y * W + X; }
  }
  return best;
}

/* ------------------------------------------------------------------ roads from village to village
   S.ways: a, b = villages, p = tiles, k = how far built from both ends, lv = 0 mud, 1 gravel, 2 stone, m = how far that surface has come */
/* a road looks for the easy way: round the hills and the woods, over one bridge, and along roads that are there already */
function wayPath(a, b) { _keep = null; return streetWay(a.x, a.y, b.x, b.y, { room: 26, max: 45000, wet: 9, trees: 0.7, bend: 1.5, wz: 9, apart: 2.6, field: 5, far: 1 }); }
function layWayTo(a, b) {
  const p = wayPath(a, b); if (!p || wetTooLong(p)) return false; S.ways.push({ a: a.id, b: b.id, p, k: 0, lv: 0, m: 0 }); const mine = [a, b].map(t => { if (!t.pl || t.pl.v !== 2) planTown(t); return t.pl.rb + 9; });
  for (const i of p) { if (G.bld[i]) { if (fieldT(i)) removeBuilding(S.bById.get(G.bld[i]), false, true); else continue; } if (G.str[i] < 2) { G.str[i] = 2; calcCost(i); } [a, b].forEach((t, z) => { if (heartD(t, i % G.W, (i / G.W) | 0) < mine[z]) addStr(t.pl, i); }); }
  if (fresh('weg' + a.realm, 6)) addLog('hand', `${a.name} en ${b.name} leggen een weg aan`, (a.x + b.x) >> 1, (a.y + b.y) >> 1, 1); return true;
}
/* how far is it over the roads? */
function wayDist(a, b) { const D = new Map([[a.id, 0]]), Q = [a.id]; while (Q.length) { let bi = 0; for (let z = 1; z < Q.length; z++) if (D.get(Q[z]) < D.get(Q[bi])) bi = z; const u = Q.splice(bi, 1)[0]; if (u === b.id) return D.get(u); for (const w of S.ways) { const v = w.a === u ? w.b : w.b === u ? w.a : 0; if (!v) continue; const d = D.get(u) + w.p.length; if (!D.has(v) || d < D.get(v)) { D.set(v, d); if (!Q.includes(v)) Q.push(v); } } } return 1e9; }
function planWays(r) {
  if (!S.ways) S.ways = []; const ts = townsOf(r); if (!ts.length || S.ways.length > 320) return; const cap = S.tById.get(r.cap) || ts[0], has2 = (a, b) => S.ways.some(w => (w.a === a.id && w.b === b.id) || (w.a === b.id && w.b === a.id)), ok = (a, b) => { const v = a.noway2 && a.noway2[b.id]; return !(v > S.time); }, no = (a, b) => { (a.noway2 || (a.noway2 = {}))[b.id] = S.time + YEAR * 12; };
  // the village that is not connected yet and lies nearest to one that is
  const on = new Set([cap.id]); for (let go2 = true; go2;) { go2 = false; for (const w of S.ways) if (on.has(w.a) !== on.has(w.b)) { on.add(w.a); on.add(w.b); go2 = true; } } let best = null, bd = 125 * 125;
  for (const t of ts) if (!on.has(t.id) && t.people.length > 5) for (const o of ts) if (on.has(o.id) && ok(t, o)) { const d = dist2(t.x, t.y, o.x, o.y); if (d < bd) { bd = d; best = [t, o]; } }
  // short cuts between larger places, and roads to friends in other realms
  if (!best && chance(0.2)) { bd = 80 * 80; for (const t of ts) if (t.people.length > 26) for (const o of ts) if (o.id > t.id && o.people.length > 26 && !has2(t, o) && ok(t, o)) { const d = dist2(t.x, t.y, o.x, o.y); if (d < bd && wayDist(t, o) > Math.sqrt(d) * 2.1) { bd = d; best = [t, o]; } } }
  if (!best && chance(0.16)) { bd = 100 * 100; for (const t of ts) for (const id of t.partners || []) { const o = S.tById.get(id && id.id ? id.id : id); if (o && o.realm !== t.realm && !has2(t, o) && ok(t, o) && t.people.length > 14 && o.people.length > 14 && !atWar(t.realm, o.realm)) { const d = dist2(t.x, t.y, o.x, o.y); if (d < bd && wayDist(t, o) > Math.sqrt(d) * 1.9) { bd = d; best = [t, o]; } } } }
  if (best && !layWayTo(best[0], best[1])) no(best[0], best[1]);
}
/* every day a road grows from both ends; busy roads get gravel, and later stone */
function waysDay() {
  if (!S.ways) return; const D0 = dayNow(); for (let z = S.ways.length - 1; z >= 0; z--) {
    const w = S.ways[z], a = S.tById.get(w.a), b = S.tById.get(w.b); if (!a || !b) { S.ways.splice(z, 1); const used = new Set(); for (const q of S.ways) for (const i of q.p) used.add(i); for (const i of w.p) if (!G.own[i] && G.str[i] === 2 && !used.has(i)) { G.str[i] = 0; calcCost(i); } continue; }
    const n = w.p.length, half = Math.ceil(n / 2), pop = a.people.length + b.people.length;
    if (w.k < half) { const add = 3 + Math.min(6, (pop / 30) | 0); for (let q = 0; q < add && w.k < half; q++, w.k++) for (const [i, t] of [[w.p[w.k], a], [w.p[n - 1 - w.k], b]]) { if (i === undefined || G.bld[i] || G.str[i] === 5 || greenT(i, t)) continue; if (G.terr[i] === T.RIVER) { if (G.road[i] === 3 || bridgeDir(i) < 0) continue; if (t.wood >= 3) { t.wood -= 3; setRoad(i, 3); } } else if (!G.road[i]) { G.wear[i] = 230; setRoad(i, 1); } } continue; }
    if ((D0 + z) % 9 === 0) for (const i of w.p) if (G.road[i] === 3) { for (const j of [i + 1, i - 1, i + G.W, i - G.W]) if (G.feat[j] && !isWater(G.terr[j]) && !G.bld[j]) setFeat(j, 0, 0); } else if (!G.bld[i] && !G.road[i] && G.str[i] && G.str[i] < 4) { if (G.terr[i] !== T.RIVER) { G.wear[i] = 220; setRoad(i, 1); } else if (bridgeDir(i) >= 0 && a.wood > 12) { a.wood -= 3; setRoad(i, 3); } }
    // the better surface starts at the largest place and is laid piece by piece
    if ((D0 + z) % 2) continue; const era = Math.min(a.era || 0, b.era || 0), busy = pop * (a.partners && a.partners.some(q => q.id === b.id) ? 1.4 : 1), heavy = a.spec === 'mijn' || b.spec === 'mijn', want = era >= (heavy ? 2 : 3) && busy > (heavy ? 80 : 190) ? 2 : era >= 1 && busy > (a.spec || b.spec ? 45 : 75) ? 1 : 0, kind = want === 2 ? 2 : 4; if (!want) continue; if (w.lv !== want) { if (want < (w.lv || 0)) continue; w.lv = want; w.m = 0; }
    const big = a.people.length >= b.people.length ? a : b; for (let q = 0; q < 6 && w.m < n; w.m++) { const i = w.p[big === a ? w.m : n - 1 - w.m], r = G.road[i]; if (!r || r === 3 || r === 2 || r === kind || G.bld[i] || G.str[i] > 3) continue; if (big.stone < 30) break; big.stone -= want === 2 ? 0.8 : 0.4; setRoad(i, kind); q++; }
  }
}
/* the village is gone: the land may use the streets again */
function forgetPlan(t) { dropWall(t); if (t.pl) { workGone(t); const F = t.pl.farm || []; t.pl.farm = []; t.pl.gy = null; t.pl.oy = []; t.pl.won = null; _ya = _pens = null; for (const f of F) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) calcCost((f.Y + y) * G.W + f.X + x); } if (t.pl) for (const i of t.pl.str) if (G.own[i] === t.id || !G.own[i]) { G.str[i] = 0; calcCost(i); } }

/* where people keep wading through a stream they lay a footbridge, with a path to it from both sides. Never close to another bridge, or to a place where a street will cross */
function fordBridge(t) {
  if (t.wood < 9 || t.siege || !WADE.size || !t.pl || t.pl.v !== 2) return; const g = G, W = g.W, r = (t.rad + 8) * (t.rad + 8); let best = -1, bw = 7;
  for (const [i, n] of WADE) { if (n <= bw || dist2(i % W, (i / W) | 0, t.x, t.y) > r || (g.own[i] && g.own[i] !== t.id) || g.terr[i] !== T.RIVER || g.road[i] === 3 || !crossing(i) || bridgeNear(i, t.pave) || bridgeClose(i)) continue; bw = n; best = i; }
  if (best < 0) return; const land = j => !isWater(g.terr[j]) && g.cost[j] > 0, z = crossing(best), d = z.length > 1 ? z[1] - z[0] : land(best - W) && land(best + W) ? W : 1, a = z[0] - d, b = z[z.length - 1] + d; for (const i of z) WADE.delete(i); keepLots(t);
  const to = e => streetWay(e % W, (e / W) | 0, t.x, t.y, { trees: 0.3, field: 4, room: 9, max: 1600, bend: 0.6, goal: i => g.str[i] >= 1 && g.str[i] < 5 && g.terr[i] !== T.RIVER }), ok = w => w && w.length < 22 && !w.some(i => g.terr[i] === T.RIVER), A = to(a), B = to(b); if (!ok(A) && !ok(B)) return;
  // on the far side the path follows the footsteps a little way, and fades out in the grass
  const on = (e, dir) => { const L = [e]; let c = e, v = dir; for (let k = 0; k < 6; k++) { let n = -1, bs = -1e9; for (let q = 0; q < 8; q++) { const D = DIR8[q][0] + DIR8[q][1] * W, j = c + D; if (L.includes(j) || !g.cost[j] || isWater(g.terr[j]) || g.bld[j] || g.pit[j]) continue; const s = g.wear[j] * 0.02 + (D === v ? 2.5 : Math.abs(D - v) === 1 || Math.abs(D - v) === W ? 1 : -3) - (isTree(g.feat[j]) ? 1 : 0) + hash2(j, 3); if (s > bs) { bs = s; n = j; } } if (n < 0) break; L.push(n); c = n; } return L; };
  stampWay(t, ok(A) ? A : on(a, -d), 1, 1); stampWay(t, ok(B) ? B : on(b, d), 1, 1); for (const i of z) { if (!g.str[i]) g.str[i] = 1; addStr(t.pl, i); } t.pave = z.concat(t.pave);
}

/* ------------------------------------------------------------------ hooks: the simulation asks us where things go */
footbridge = fordBridge; pasture = meadow;
findSite = planSite; planRoads = planPave; tread = treadOn; findTownSite = findSpot;
{ const f = startB; startB = function (t, type, o) { if (t.pl) t.pl.way = null; const b = f(t, type, o); if (b && t.pl) { wayFor(t, b); if (type === 'stal') farmStart(t, b); } return b; }; }
{ const f = calcCost; calcCost = function (i) { f(i); const q = G.str[i]; if (q === 5 || q === 6 && shutAt(i)) G.cost[i] = 0; else if (G.pit[i] === 2 && G.cost[i] && G.terr[i] !== T.RIVER) G.cost[i] = Math.min(31, G.cost[i] + 12); else if (S && S.towns && G.cost[i] && penAt(i)) G.cost[i] = Math.min(30, G.cost[i] + 6); }; }
{ const f = setRoad; setRoad = function (i, r) { if (r === WALLWORK) wallPiece(i); else if (r === MOATWORK) moatDig(i); else f(i, r); }; }
{ const f = homeEdge; homeEdge = function (p) { const e = f(p), t = p.army ? null : S.tById.get(p.town); if (!t || !t.wall) return e; const r = wallRace(t, t.wall); return e * (1 + wallShare(t) * (r === RACE_HUMAN || r === RACE_DWARF ? 0.4 : r === RACE_ORC ? 0.28 : 0.1)); }; }
cityTier = townTier; nextTier = townNext;
{ const f = built; built = function (b, t, p) { f(b, t, p); if (b.type === 'port') _ya = null; layWay(t, b); }; }
{ const f = foundTown; foundTown = function (p, x, y, realm) { const t = f(p, x, y, realm); if (t && !t.pl) planTown(t); return t; }; }
{ const f = dropTown; dropTown = function (t) { forgetPlan(t); f(t); }; }
{ const f = townDay; townDay = function (t) { if (t.people.length) { lastNail(t); if (t.pl && t.pl.v === 2) { pitDay(t); farmDay(t); grandDay(t); specDay(t); } planDay(t); } f(t); }; }
{ const f = bury; bury = function (p, t) { graveSpot(t); f(p, t); }; }
{ const f = faithDay; faithDay = function () { f(); pitWays(); waysDay(); const d = dayNow(); for (const r of S.realms.slice()) if (r.alive && (d + r.id) % 3 === 0) planWays(r); }; }
