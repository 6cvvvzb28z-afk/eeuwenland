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
  { ey: 0.80, sq: [3.9, 3.1], gap: 2, keep: 1, base: [5, 5, 5], gravel: [2, 3, 9], stone: [9, 9, 9], bend: 3.0 },
  { ey: 0.80, sq: [3.6, 1.4], gap: 0, keep: 0.05, base: [1, 1, 5], gravel: [0, 0, 1], stone: [1, 1, 3], bend: 0.3 },
  { ey: 0.82, sq: [4.5, 3.7], gap: 1, keep: 0.06, base: [1, 1, 5], gravel: [3, 4, 9], stone: [9, 9, 9], bend: 1.4 },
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
const okLand = (x, y, reg) => { if (!inb(x, y) || x < 3 || y < 3 || x > G.W - 4 || y > G.H - 5) return false; const i = y * G.W + x; return TERR[G.terr[i]].build && G.region[i] === reg; };
const regOf = t => G.region[t.y * G.W + t.x];
/* the street tiles of a village as a list (saved) and as a set (made again when needed) */
const strSet = P => P._s && P._s.size === P.str.length ? P._s : (P._s = new Set(P.str));
function addStr(P, i) { const s = strSet(P); if (!s.has(i)) { s.add(i); P.str.push(i); } }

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
   line = the ideal curve [[x, y], ...] to follow, apart = keep some distance to streets that are there already */
function streetWay(x0, y0, x1, y1, o) {
  const g = G, W = g.W, m = o.room || 9; let ax = Math.min(x0, x1), ay = Math.min(y0, y1), bx = Math.max(x0, x1), by = Math.max(y0, y1); if (o.line) for (const p of o.line) { ax = Math.min(ax, p[0] | 0); ay = Math.min(ay, p[1] | 0); bx = Math.max(bx, p[0] | 0); by = Math.max(by, p[1] | 0); }
  ax = Math.max(1, ax - m); ay = Math.max(1, ay - m); bx = Math.min(W - 2, bx + m); by = Math.min(g.H - 2, by + m); const w = bx - ax + 1, h = by - ay + 1, n = w * h; if (n > 60000) return null;
  if (PX2.n < n) { PX2.n = n; PX2.g = new Float32Array(n); PX2.from = new Int32Array(n); PX2.st = new Int32Array(n); PX2.dn = new Int32Array(n); PX2.w = new Uint8Array(n); PX2.id = 0; PX2.heap = new Heap(8192); }
  const id = ++PX2.id, gg = PX2.g, fr = PX2.from, st = PX2.st, dn = PX2.dn, wt = PX2.w, hp = PX2.heap, line = o.line || null, goal = o.goal || null; hp.clear();
  if (line) { wt.fill(0, 0, n); for (const p of line) { const X = Math.round(p[0]) - ax, Y = Math.round(p[1]) - ay; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = X + a, y = Y + b; if (x < 0 || y < 0 || x >= w || y >= h) continue; const k = y * w + x, v = a || b ? 1 : 2; if (wt[k] < v) wt[k] = v; } } }
  const s = (y0 - ay) * w + x0 - ax, e = (y1 - ay) * w + x1 - ax, hf = (x, y) => goal ? 0 : 0.40 * Math.max(Math.abs(x - x1), Math.abs(y - y1)); gg[s] = 0; st[s] = id; fr[s] = -1; hp.push(0, s); let end = -1, cnt = 0;
  const cost = (i, j) => {
    const t = g.terr[i], q = g.str[i]; if (q === 5 || !freeT(i)) return 0; if (t === T.RIVER) { if (g.road[i] === 3 || q >= 2) return 0.6; return o.wet ? o.wet + (bridgeClose(i) ? 14 : 0) : 0; } if (isWater(t) || t >= T.MOUNTAIN) return 0;
    let c = q >= 2 ? 0.45 : q === 1 || g.road[i] ? 0.7 : 1; if (line) c = wt[j] === 2 ? (q >= 2 ? 0.8 : 1) : wt[j] === 1 ? 2.1 : q >= 2 ? 2.3 : 3.6; if (!TERR[t].build) c += 4; if (g.bld[i]) c += o.field === undefined ? 7 : o.field; if (o.own && g.own[i] && g.own[i] !== o.own) c += 2.5;
    const f = g.feat[i]; if (f) { if (isTree(f)) { if (g.grow[i] > 90) c += o.trees || 0; } else if (f >= F.ROCK && f <= F.GOLD) c += f === F.ROCK ? 1.5 : 6; else if (f === F.GRAVE) c += 14; }
    if (o.bend && q < 2) c += o.bend * wave2(i % W, (i / W) | 0, 5); if (_keep && _keep.has(i)) c += 12;
    if (o.apart && q < 2) { let z = 0; for (let k = 0; k < 8 && !z; k++) if (g.str[i + DIR8[k][0] + DIR8[k][1] * W] >= 2) z = 1; if (z) c += o.apart; } return c; };
  while (hp.n) {
    const i = hp.pop(); if (dn[i] === id) continue; dn[i] = id; const x = i % w + ax, y = ((i / w) | 0) + ay, I = y * W + x; if (goal ? goal(I) : i === e) { end = i; break; } if (++cnt > (o.max || 5000)) break; const el = g.elev[I];
    for (let k = 0; k < 8; k++) {
      const X = x + DIR8[k][0], Y = y + DIR8[k][1]; if (X < ax || Y < ay || X > bx || Y > by) continue; const J = Y * W + X, j = (Y - ay) * w + X - ax; if (dn[j] === id) continue; let c = cost(J, j); if (!c) { if (j !== e || goal) continue; c = 1; }
      if (k > 3 && (!freeT(y * W + X) || !freeT(Y * W + x) || g.terr[I] === T.RIVER || g.terr[J] === T.RIVER)) continue; c += Math.abs(g.elev[J] - el) * 0.08; const ng = gg[i] + (k > 3 ? c * 1.414 : c); if (st[j] !== id || ng < gg[j]) { st[j] = id; gg[j] = ng; fr[j] = i; hp.push(ng + hf(X, Y), j); }
    }
  }
  if (end < 0) return null; const out = []; for (let i = end; i >= 0; i = fr[i]) out.push((((i / w) | 0) + ay) * W + i % w + ax); return out.reverse();
}
/* a bridge, or a place where one is planned, just up or down the river */
function bridgeClose(i) { const W = G.W, x = i % W, y = (i / W) | 0, n = RING.upto(6); for (let k = 0; k < n; k++) { const X = x + RING.dx[k], Y = y + RING.dy[k]; if (!inb(X, Y)) continue; const j = Y * W + X; if (G.terr[j] === T.RIVER && (G.road[j] === 3 || G.str[j] >= 2)) return true; } return false; }
const wetTooLong = w => { let c = 0; for (const i of w) { if (G.terr[i] === T.RIVER && G.road[i] !== 3) { if (++c > 3) return true; } else c = 0; } return false; };

/* reserve tiles for a street of this village. Fields and trees make way; the new street is trodden from its beginning, a few steps a day */
function stampWay(t, list, kind, open) {
  const P = t.pl; for (const i of list) {
    if (G.bld[i]) { if (fieldT(i) && kind >= 2) removeBuilding(S.bById.get(G.bld[i]), false, true); else continue; }
    if (G.str[i] < kind) G.str[i] = kind; addStr(P, i); calcCost(i); if (open && !G.road[i]) (P.todo || (P.todo = [])).push(i);
  }
}
/* the open place in the middle: round for most peoples, straight for dwarves */
function stampSquare(t, cx, cy, rx, ry, box) {
  const X0 = Math.ceil(rx) + 1, Y0 = Math.ceil(ry) + 1, reg = regOf(t); for (let dy = -Y0; dy <= Y0; dy++) for (let dx = -X0; dx <= X0; dx++) {
    if (box ? Math.abs(dx) > rx || Math.abs(dy) > ry : Math.hypot(dx / rx, dy / ry) > 1 + (hash2(cx + dx, cy * 3 + dy) - 0.6) * 0.22) continue; const X = cx + dx, Y = cy + dy; if (!okLand(X, Y, reg)) continue; const i = Y * G.W + X, B = G.bld[i] && S.bById.get(G.bld[i]); if (B && B.type !== 'fire' && B.type !== 'field') continue;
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
  const P = t.pl; if (P._q) return P._q; let L = []; const d = k => dice(t, k), N = -Math.PI / 2;
  if (t.race === RACE_HUMAN) { const f = P.a || 0; L = ringShape(t, { R: [8.6, 14.3, 20, 25.6], shift: 0.3, wob: 0.05 + d(4) * 0.05, drift: 0.34, block: 12.5, small: 1, lanes: [[f, 3], [Math.PI + f + (d(5) - 0.5) * 0.7, 3], [Math.PI / 2 + (d(6) - 0.5) * 0.7, 2], [N + (d(7) - 0.5) * 0.24, 2]] }); }
  else if (t.race === RACE_ORC) { const f = d(5) * 0.5 - 0.25; L = ringShape(t, { R: [10.2, 16.2, 22], shift: 0.7, wob: 0.03, drift: 0.2, block: 17, lanes: [[Math.PI / 2 + f, 3], [N + 0.95 + f * 0.6, 2], [N - 0.95 + f * 0.6, 2]] }); }
  else if (t.race === RACE_DWARF) L = rowShape(t); else if (t.race === RACE_GNOME) L = snailShape(t);
  L.sort((a, b) => a.pr - b.pr); return P._q = L;
}
/* the first plan of a new village, or of a village from an older saved world */
function planTown(t) {
  if (!G.str) G.str = new Uint8Array(G.N); const q = STY[t.race], W = G.W, reg = regOf(t), old = t.pl; t.pl = { v: 2, a: 0, dir: dice(t, 0) < 0.5 ? 1 : -1, str: old && old.str ? old.str.filter(i => i >= 0 && i < G.N) : [], done: {}, todo: [], rb: 4, gl: [], lot: {}, no: 0 }; const P = t.pl;
  stampSquare(t, t.x, t.y, q.sq[0], q.sq[1], t.race === RACE_DWARF); if (t.race === RACE_ELF) P.gl.push([t.x, t.y, 3.4]);
  // the main street runs where there is most room, preferably from west to east: then the doors look onto it
  let best = -1e9; for (let k = 0; k < 13; k++) { const a = (k / 12 - 0.5) * 1.5; let s = -Math.abs(a) * 5 + dice(t, 40 + k) * 4; for (const z of [1, -1]) for (let r = 4; r < 15; r++) { const X = Math.round(t.x + Math.cos(a) * r * z), Y = Math.round(t.y + Math.sin(a) * r * z); if (!okLand(X, Y, reg)) s -= 2; else if (G.road[Y * W + X]) s += 1.2; } if (s > best) { best = s; P.a = a; } } if (t.race === RACE_GNOME) P.a = dice(t, 8) * 6.28;
  if (t.race === RACE_DWARF) { let n = 0, s = 0; const m = RING.upto(18); for (let k = 0; k < m; k++) { const X = t.x + RING.dx[k], Y = t.y + RING.dy[k]; if (!inb(X, Y)) continue; const z = G.terr[Y * W + X]; if (z === T.MOUNTAIN || z === T.PEAK || z === T.HILL) { if (RING.dy[k] < 0) n++; else s++; } } P.up = n >= s ? -1 : 1; }
  // the best plots on the north side of the square, facing it, are for the hall and the temple
  { const sw = dice(t, 9) < 0.5, two = t.race === RACE_HUMAN || t.race === RACE_DWARF,  a = two ? t.x - 4 : t.x - 1, b = t.x + 1, put = (k, X) => { let y = t.y; while (y > t.y - 6 && G.str[(y - 1) * W + X + 1] === 4) y--; const Y = y - 3; for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) if (!okLand(X + u, Y + v, reg)) return false; P.lot[k] = [X, Y]; for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) { const i = (Y + v) * W + X + u; if (G.str[i]) { G.str[i] = 0; calcCost(i); P.str = P.str.filter(j => j !== i); } } return true; }; const h1 = two && sw ? b : a, h2 = sw ? a : b; if (put('hall', h1)) { if (two) put('temple', h2); } else if (two) put('hall', h2); }
  keepLots(t); for (const i of P.str) if (G.str[i] === 4 && !greenT(i, t)) P.todo.push(i); const L = shapeOf(t); let n = 0; for (const s of L) { if (n >= (t.race === RACE_HUMAN ? 2 : t.race === RACE_ELF ? 0 : t.race === RACE_ORC ? 1 : 2)) break; if (paveSeg(t, s) === 1) { P.done[s.k] = 1; n++; } }
}
/* lay one street of the plan: 1 = done, 2 = the land does not allow it, 0 = not yet connected to the village */
function paveSeg(t, s) {
  const W = G.W, reg = regOf(t), near2 = p => { const x = Math.round(p[0]), y = Math.round(p[1]); let b = -1, bd = 9; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { if (!inb(x + u, y + v)) continue; const i = (y + v) * W + x + u; if (G.str[i] >= (s.kind === 1 ? 1 : 2) && G.str[i] < 5 && strSet(t.pl).has(i)) { const d = u * u + v * v; if (d < bd) { bd = d; b = i; } } } return b; };
  let pts = s.pts, i0 = near2(pts[0]); if (i0 < 0) { const i1 = near2(pts[pts.length - 1]); if (i1 < 0) return 0; pts = pts.slice().reverse(); i0 = i1; }
  // only as far as the land is good; a street may end at the shore or at the foot of a mountain
  let m = 0, wet = 0; for (let k = 1; k < pts.length; k++) { const x = Math.round(pts[k][0]), y = Math.round(pts[k][1]); if (okLand(x, y, reg)) { m = k; wet = 0; } else if (inb(x, y) && G.terr[y * W + x] === T.RIVER && wet < 14) wet++; else if (++wet > 5) break; }
  if (lenOf(pts.slice(0, m + 1)) < Math.min(3.2, s.len || 99)) return 2; const last = pts[m], full = m >= pts.length - 2, i1 = full ? near2(last) : -1, x1 = i1 >= 0 ? i1 % W : Math.round(last[0]), y1 = i1 >= 0 ? (i1 / W) | 0 : Math.round(last[1]); if (!freeT(y1 * W + x1)) return 2;
  const line = pts.slice(0, m + 1), w = streetWay(i0 % W, (i0 / W) | 0, x1, y1, { line, room: 4, wet: 6, trees: 0.1, field: 0.6, own: t.id, apart: 1.2 }); if (!w || w.length > lenOf(line) * 1.75 + 5 || wetTooLong(w)) return 2; let fresh2 = 0; for (const i of w) if (G.str[i] < 2) fresh2++;
  stampWay(t, w, s.kind, 1); return fresh2 > 1 ? 1 : 2;
}
/* the next street that can be opened now */
function nextSeg(t) { const P = t.pl; for (const s of shapeOf(t)) if (!P.done[s.k]) { const W = G.W, S0 = strSet(P), a = s.pts[0], b = s.pts[s.pts.length - 1]; for (const p of [a, b]) { const x = Math.round(p[0]), y = Math.round(p[1]); for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (inb(x + u, y + v)) { const i = (y + v) * W + x + u; if (S0.has(i) && G.str[i] >= (s.kind === 1 ? 1 : 2)) return s; } } } return null; }
/* the village needs more room: open the next street of the plan */
function growStreet(t) {
  const P = t.pl; if (P.no > S.time) return false; if (t.race === RACE_ELF) { if (glade(t)) return true; P.no = S.time + YEAR; return false; }
  for (let k = 0; k < 7; k++) { const s = nextSeg(t); if (!s) break; const r = paveSeg(t, s); P.done[s.k] = r || 2; if (r === 1) return true; } P.no = S.time + YEAR; return false;
}
/* elves: a new open place between the trees, with room for a ring of houses */
function glade(t) {
  const P = t.pl, W = G.W, reg = regOf(t); let best = null, bs = 5; if (P.gl.length > 12) return false;
  for (let k = 0; k < 60; k++) {
    const o = P.gl[(hash2(k, t.id + P.gl.length) * P.gl.length) | 0], a = hash2(k * 3 + 1, t.id + P.gl.length * 7) * 6.283, d = 11.5 + hash2(k, 5) * 4, X = Math.round(o[0] + Math.cos(a) * d), Y = Math.round(o[1] + Math.sin(a) * d * 0.84); if (!okLand(X, Y, reg) || P.gl.some(z => dist2(z[0], z[1] * 1.15, X, Y * 1.15) < 110)) continue;
    let ok = 0, tr = 0; const n = RING.upto(6); for (let z = 0; z < n; z += 2) { const x = X + RING.dx[z], y = Y + RING.dy[z]; if (!okLand(x, y, reg)) continue; const i = y * W + x; if (G.bld[i] && !fieldT(i)) { ok -= 2; continue; } if (G.own[i] && G.own[i] !== t.id) { ok -= 2; continue; } ok++; if (isTree(G.feat[i])) tr++; } const s = ok * 0.3 + Math.min(tr, 34) * 0.16 - heartD(t, X, Y) * 0.42; if (ok > 34 && s > bs) { bs = s; best = [X, Y, o]; }
  }
  if (!best) return false; const r = 2 + hash2(best[0], best[1]) * 0.7, w = streetWay(best[0], best[1], best[2][0], best[2][1], { bend: 3.4, trees: 0.8, wet: 6, apart: 2, goal: i => G.str[i] >= 2 && dist2(i % W, (i / W) | 0, best[0], best[1]) > 14 }); if (!w || wetTooLong(w) || w.length > 30) return false; stampWay(t, w, 2, 1); stampSquare(t, best[0], best[1], r, r * 0.8); P.gl.push([best[0], best[1], r]); return true;
}

/* ------------------------------------------------------------------ a place for one building */
let _lv = null, _lvId = 0;
/* may a w x h building stand with its top left corner here? gives a base score (lower is better) or 1e9
   o: reg, gx = free tiles at the sides, eat = may be built on a field of the village, sq = may stand on the square, kind = type of building */
function siteFits(t, X, Y, w, h, o) {
  const g = G, W = g.W; if (X < 3 || Y < 4 || X + w > W - 3 || Y + h > g.H - 4) return 1e9; let s = 0; const solid = o.solid, gx = solid ? o.gx : 0, gy = solid ? 1 : 0;
  if (o.kind) for (const k in t.pl.lot) { const L = t.pl.lot[k]; if (k !== o.kind && X < L[0] + 3 && X + w > L[0] && Y < L[1] + 4 && Y + h >= L[1]) return 1e9; }
  for (let yy = -gy; yy < h + gy; yy++) for (let xx = -gx; xx < w + gx; xx++) {
    const i = (Y + yy) * W + X + xx, inside = yy >= 0 && xx >= 0 && yy < h && xx < w, b = g.bld[i], B = b && S.bById.get(b);
    if (inside) { const f = g.feat[i]; if (B) { if (B.type === 'field' && B.town === t.id && o.eat && B.st !== 2) s += 0.5; else return 1e9; } if (g.str[i] && !(o.sq && g.str[i] === 4)) return 1e9; if (!TERR[g.terr[i]].build || g.region[i] !== o.reg || g.road[i] === 2 || g.road[i] === 3 || f === F.IRON || f === F.GOLD || f === F.GRAVE) return 1e9; if (g.own[i] && g.own[i] !== t.id) return 1e9; if (isTree(f)) s += 0.12; else if (f === F.ROCK) s += 0.3; }
    else if (B && BT[B.type].solid) return 1e9;
  }
  if (solid && h > 1) {
    const d = (Y + h) * W + X + (w >> 1); if (!g.cost[d] || g.terr[d] === T.RIVER || g.str[d] === 5) return 1e9;
    if (g.str[d] < 2) { const B = g.bld[d + W] && S.bById.get(g.bld[d + W]); if (B && BT[B.type].solid) return 1e9; }                                                                    // the door may not look at a wall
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

/* all places along the streets where this building could stand, best first */
function sitesFor(t, type, w, h) {
  const g = G, W = g.W, P = t.pl, q = STY[t.race], elf = t.race === RACE_ELF, reg = regOf(t), pop = t.people.length, house = type === 'house', pr = PREF[type], C = [], rb = P.rb; if (!_lv || _lv.length !== g.N) { _lv = new Int32Array(g.N); _lvId = 0; } const id = ++_lvId;
  const o = { reg, gx: q.gap, eat: pop > 24, sq: 0, solid: BT[type].solid, kind: type }, heart = house && (t.race === RACE_HUMAN ? (pop > 45 ? Math.min(12, 4 + pop / 14) : 0) : t.race === RACE_DWARF ? 99 : 0), nth = cntB(t, type), want = pr ? (type === 'store' && nth ? rb * 0.8 + 2 : pr[0] * rb + pr[1]) : 0;
  const add = (X, Y, pen, cls) => {
    const k = Y * W + X; if (X < 3 || Y < 4 || X >= W - 4 || Y >= g.H - 5 || _lv[k] === id) return; _lv[k] = id; const mx = X + w / 2 - 0.5, my = Y + h / 2 - 0.5, dd = heartD(t, mx, my + 0.8); if (Math.abs(mx - t.x) < 1.2 + w / 2 && Math.abs(my - t.y) < 1.2 + h / 2) return;
    o.gx = dd < heart ? 0 : q.gap; const b = siteFits(t, X, Y, w, h, o); if (b >= 1e9) return; let s = b + pen + hash2(X * 31 + t.id, Y) * (elf ? 2.2 : 1.1);
    if (pr) s += Math.abs(dd - want) * 0.85 - (cls === 4 ? pr[2] : cls === 3 ? pr[3] : 0);
    else {
      s += dd; if (cls === 3) s -= 0.5; const B1 = g.bld[k + (h - 1) * W - 1 - o.gx], B2 = g.bld[k + (h - 1) * W + w + o.gx], n1 = B1 && S.bById.get(B1), n2 = B2 && S.bById.get(B2);
      if (!elf) { if (n1 && n1.type === 'house') s -= n1.y === Y ? 1.5 : 0.5; if (n2 && n2.type === 'house') s -= n2.y === Y ? 1.5 : 0.5; } else { let tr = 0; const n = RING.upto(3); for (let z = 5; z < n; z++) { const j = k + RING.dy[z] * W + RING.dx[z]; if (j > 0 && j < g.N && isTree(g.feat[j])) tr++; } s -= Math.min(tr, 14) * 0.2; }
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
function planSite(t, type) {
  if (!t.pl || t.pl.v !== 2) planTown(t); const P = t.pl, d = BT[type], W = G.W, reg = regOf(t); P.way = null; keepLots(t); if (type === 'field') return fieldSite(t, reg); if (type === 'mine' || type === 'fish' || type === 'port' || type === 'tower' || type === 'mill') return outSite(t, type, reg); if (d.w === 1) return smallSite(t, type, reg);
  const w = d.w, h = d.h, done = (X, Y) => { clearFields(t, X, Y, w, h); return Y * W + X; };
  if (P.lot[type]) { const [X, Y] = P.lot[type]; if (siteFits(t, X, Y, w, h, { reg, gx: 0, eat: 1, solid: 1, kind: type }) < 1e9 && !cntB(t, type)) { P.way = G.str[(Y + h) * W + X + (w >> 1)] >= 2 ? null : footWay(t, X, Y, w, h); return done(X, Y); } }
  for (let round = 0; round < 6; round++) {
    const C = sitesFor(t, type, w, h), nx = t.race === RACE_ELF ? null : nextSeg(t); let pick2 = null;
    for (let k = 0; k < Math.min(12, C.length); k++) { const [, X, Y] = C[k]; if (G.str[(Y + h) * W + X + (w >> 1)] >= 2) { pick2 = [C[k], null]; break; } const wy = footWay(t, X, Y, w, h); if (wy) { pick2 = [C[k], wy]; break; } }
    // a new street is opened when it lies nearer to the heart than the best plot that is left
    if (pick2 && (type !== 'house' || (nx ? pick2[0][0] <= nx.pr + 1.6 : t.race !== RACE_ELF || pick2[0][0] < 9 + P.gl.length * 2.2 || P.gl.length > 12) || P.no > S.time)) { P.way = pick2[1]; return done(pick2[0][1], pick2[0][2]); }
    if (!growStreet(t)) { if (pick2) { P.way = pick2[1]; return done(pick2[0][1], pick2[0][2]); } break; }
  }
  return -1;
}
/* well, statue and shrine: on a square, out of the way of the traffic */
function smallSite(t, type, reg) {
  const P = t.pl, W = G.W, g = G; let best = -1, bs = 1e9; const same = t.blds.filter(b => b.type === type), o = { reg, gx: 0, eat: 1, sq: 1, solid: 1, kind: type };
  const look = (X, Y, pen) => { if (X === t.x || siteFits(t, X, Y, 1, 1, o) >= 1e9) return; const i = Y * W + X; if (Y === t.y && Math.abs(X - t.x) < 3) return; let s = pen + hash2(X * 7 + t.id, Y) * 1.5, st = 0; for (let z = 0; z < 8; z++) { const k = g.str[i + DIR8[z][0] + DIR8[z][1] * W]; if (k === 2 || k === 3) st++; } s += st * 1.3; const dd = heartD(t, X, Y); if (type === 'well') s += Math.abs(dd - 2.8); else if (type === 'shrine') s += Math.abs(dd - 4.6); else { s += dd * 0.12; for (const b of same) if (dist2(b.x, b.y, X, Y) < 60) s += 14; if (dd < 5) s += 3; } if (s < bs) { bs = s; best = i; } };
  for (const i of P.str) { const x = i % W, y = (i / W) | 0; if (g.str[i] === 4) look(x, y, 0); else if (g.str[i] >= 2) { look(x - 1, y - 1, 5); look(x + 1, y - 1, 5); } } if (t.race === RACE_ELF) for (const c of P.gl) for (let k = 0; k < 8; k++) look(Math.round(c[0] + Math.cos(k) * (c[2] + 1)), Math.round(c[1] + Math.sin(k) * (c[2] + 1) * 0.8), 2); return best;
}

/* ------------------------------------------------------------------ fields, orchards, pens and gardens */
/* how many fields lie together: [columns, rows], tried in this order for every new block */
const BLOCK = [[[3, 2], [2, 3], [4, 2], [2, 2]], [[2, 1], [2, 2], [1, 2]], [[4, 1], [5, 1], [4, 2], [3, 1]], [[2, 2], [3, 1], [2, 1]], []];
function fieldSite(t, reg) {
  if (t.race === RACE_GNOME) return gardenSite(t, reg); const g = G, W = g.W, P = t.pl, o = { reg, gx: 0, eat: 0, solid: 0, kind: 'field' }; if (!P.fb) P.fb = []; townSize(t);
  // first fill the block that was begun
  for (const b of P.fb) for (let y = 0; y < b[3]; y++) for (let x = 0; x < b[2]; x++) { const X = b[0] + x * 2, Y = b[1] + y * 2; if (siteFits(t, X, Y, 2, 2, o) < 1e9 && !(P.rb > 9 && heartD(t, X + 0.5, Y + 0.5) < P.rb * 0.9)) { P.way = fieldPath(t, b); return Y * W + X; } }
  // then look for a new piece of land around the village, close to a street and to the other fields
  const L = BLOCK[t.race], n0 = P.fb.length, near0 = t.race === RACE_ORC ? 1.5 : t.race === RACE_DWARF ? 2 : 3, R = Math.min(RING.R - 1, P.rb / STY[t.race].ey + 14), m = RING.upto(R); let best = null, bs = 1e9; const lines = P._ln || (P._ln = shapeLines(t));
  for (let v = 0; v < L.length && !(best && v > 1); v++) {
    const [nx, ny] = L[(v + n0 * 3 + (dice(t, 600 + n0) * 4 | 0)) % L.length], bw = nx * 2, bh = ny * 2;
    for (let k = 0; k < m; k++) {
      const X = t.x + RING.dx[k] - (bw >> 1), Y = t.y + RING.dy[k] - (bh >> 1), dd = heartD(t, t.x + RING.dx[k], t.y + RING.dy[k]); if (dd < P.rb + near0 + ny * 0.7 || (k + n0) % 2 || X < 3 || Y < 4 || X + bw > W - 3 || Y + bh > g.H - 4) continue;
      const i = Y * W + X; if (g.bld[i] || g.str[i] || g.bld[i + bw - 1 + (bh - 1) * W] || !TERR[g.terr[i]].build) continue; let ok = 0, fert = 0; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (siteFits(t, X + x * 2, Y + y * 2, 2, 2, o) < 1e9) { ok++; const j = (Y + y * 2) * W + X + x * 2; fert += TERR[g.terr[j]].fert * (0.6 + g.moist[j] / 400); } if (ok < nx * ny - (nx * ny > 4 ? 1 : 0)) continue; fert /= ok; if (t.race === RACE_HUMAN && fert < 0.2) continue;
      let s = Math.abs(dd - P.rb - near0 - 2.5) * 0.9 - fert * (t.race === RACE_HUMAN ? 7 : 3) - ok * 0.35 + hash2(X * 7 + t.id, Y) * 1.6, near1 = 99, str = 0; for (const b of P.fb) { const ex = Math.max(b[0] - X - bw, X - b[0] - b[2] * 2), ey = Math.max(b[1] - Y - bh, Y - b[1] - b[3] * 2), e = Math.max(ex, ey); if (e < 1) near1 = -1; else if (near1 >= 0) near1 = Math.min(near1, e); } if (near1 < 0) continue; if (P.fb.length) s += Math.min(near1 - 1, 9) * 0.5; if (t.race === RACE_DWARF) { let hi = 0; for (let y = 0; y < bh; y += 2) for (let x = 0; x < bw; x += 2) if (g.terr[i + x + y * W] === T.HILL) hi++; s -= hi * 0.7; }
      for (let y = -2; y < bh + 2; y += 1) for (const x of [-2, -1, bw, bw + 1]) if (g.str[i + x + y * W] >= 2) str = 1; for (let x = 0; x < bw; x++) for (const y of [-1, bh, bh + 1]) if (g.str[i + x + y * W] >= 2) str = 1; if (str) s -= 1.6; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (lines.has(i + x + y * W)) s += 0.25; if (s < bs) { bs = s; best = [X, Y, nx, ny]; }
    }
  }
  if (!best) return -1; P.fb.push(best); if (P.fb.length > 40) P.fb = P.fb.filter(b => { for (let y = 0; y < b[3] * 2; y += 2) for (let x = 0; x < b[2] * 2; x += 2) if (fieldT((b[1] + y) * W + b[0] + x)) return true; return b === best; }); for (let y = 0; y < best[3]; y++) for (let x = 0; x < best[2]; x++) { const X = best[0] + x * 2, Y = best[1] + y * 2; if (siteFits(t, X, Y, 2, 2, o) < 1e9) { P.way = fieldPath(t, best); return Y * W + X; } } return -1;
}
/* streets that will come later: fields may lie there, but rather not */
function shapeLines(t) { const s = new Set(), W = G.W; for (const q of shapeOf(t)) for (const p of q.pts) s.add(Math.round(p[1]) * W + Math.round(p[0])); return s; }
/* a track from the block to the village, made once */
function fieldPath(t, b) { if (b[4]) return null; b[4] = 1; const g = G, W = g.W, x0 = b[0] - 1, y0 = b[1] - 1, x1 = b[0] + b[2] * 2, y1 = b[1] + b[3] * 2; let s = -1, sd = 1e9; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (y > y0 && y < y1 && x > x0 && x < x1) continue; const i = y * W + x; if (!g.cost[i] || g.bld[i] || g.terr[i] === T.RIVER) continue; const d = heartD(t, x, y); if (d < sd) { sd = d; s = i; } } if (s < 0) return null; const w = streetWay(s % W, (s / W) | 0, t.x, t.y, { trees: 0.3, field: 12, wet: 8, room: 8, max: 2500, bend: 0.7, goal: i => G.str[i] >= 1 && G.str[i] < 5 }); return w && !wetTooLong(w) && w.length < 26 ? w : null; }
/* kabouters: a little garden beside or behind every house */
function gardenSite(t, reg) {
  const g = G, W = g.W, o = { reg, gx: 0, eat: 0, solid: 0, kind: 'field' }; let best = -1, bs = 1e9; const lines = t.pl._ln || (t.pl._ln = shapeLines(t));
  for (const b of t.blds) { if (b.type !== 'house' && b.type !== 'inn') continue; const door = b.x + (b.w >> 1);
    for (let yy = -2; yy <= b.h + 1; yy++) for (let xx = -2; xx <= b.w + 1; xx++) { const X = b.x + xx, Y = b.y + yy, ring = Math.max(xx < 0 ? -xx : xx - b.w + 1, yy < 0 ? -yy : yy - b.h + 1); if (ring < 1 || X === door && yy >= b.h || siteFits(t, X, Y, 1, 1, o) >= 1e9) continue; const i = Y * W + X; if (lines.has(i)) continue; let n = 0, m = 0, str = 0; for (let z = 0; z < 8; z++) { const j = i + DIR8[z][0] + DIR8[z][1] * W; if (fieldT(j)) { if (z < 4) n++; m++; } if (g.str[j] >= 2) str = 1; } const s = heartD(t, X, Y) * 0.25 + (ring - 1) * 1.6 + (n === 1 ? -1.4 : n ? 1.5 : 0) + (m > 3 ? 3 : 0) + (yy < 0 ? 0.6 : 0) - (str ? 0.8 : 0) + hash2(X * 3 + t.id, Y) * 2.4; if (s < bs) { bs = s; best = i; } } }
  return best;
}

/* ------------------------------------------------------------------ mine, harbour, fisherman, mill and watchtower look for rock, water, wind or a wide view */
function outSite(t, type, reg) {
  const g = G, W = g.W, d = BT[type], P = t.pl, rb = townSize(t), R = type === 'mine' ? 29 : type === 'port' ? 26 : Math.min(RING.R - 1, rb / 0.8 + 8), n = RING.upto(R), o = { reg, gx: 1, eat: type === 'tower' ? 0 : 1, solid: 1, kind: type }; let C = [];
  for (let k = 0; k < n; k++) {
    const X = t.x + RING.dx[k], Y = t.y + RING.dy[k], dd = heartD(t, X + (d.w >> 1), Y + 1); if (dd < 5) continue; const s0 = siteFits(t, X, Y, d.w, d.h, o); if (s0 >= 1e9) continue; const i = Y * W + X; let s = s0 + hash2(X * 31 + t.id, Y) * 1.5;
    if (type === 'tower') { let st = 0; for (let z = 0; z < 8; z++) { const c = g.str[i + DIR8[z][0] + DIR8[z][1] * W]; if (c === 3) st = 2; else if (c === 2 && !st) st = 1; } s += Math.abs(dd - rb - 2) * 1.2 - st * 1.6 - (g.elev[i] - 110) * 0.03; for (const b of t.blds) if (b.type === 'tower') { const q = dist2(b.x, b.y, X, Y); if (q < 170) s += (170 - q) * 0.09; } }
    else if (type === 'mill') { let c = 0, wet = 0; for (let v = -3; v <= 4; v++) for (let u = -3; u <= 4; u++) { const j = i + u + v * W; if (j < 0 || j >= g.N) continue; if (!freeT(j)) c++; if (isTree(g.feat[j])) c += 0.25; if (g.terr[j] === T.RIVER) wet = 1; } s += Math.abs(dd - rb - 3) * 0.7 + c * 0.35 - wet * 2 - (g.elev[i] - g.elev[t.y * W + t.x]) * 0.05; for (const b of t.blds) if (b.type === 'field' && dist2(b.x, b.y, X, Y) < 40) { s -= 0.25; } }
    else if (type === 'mine') { const q = nearestTile(X, Y, 3, j => g.terr[j] === T.MOUNTAIN); if (q < 0 && g.terr[i] !== T.HILL) continue; s += dd + (q >= 0 ? -7 : 4) + (Y > ((q / W) | 0) && q >= 0 ? -2 : 0); }
    else if (type === 'fish') { if (nearestTile(X + 0.5, Y + 0.5, 2.3, j => isWater(g.terr[j])) < 0) continue; s += dd * 0.9; } else { const q = nearestTile(X + 0.5, Y + 0.5, 2.6, j => g.region[j] < 0 && g.waterSize[-g.region[j]] > 260); if (q < 0) continue; s += dd * 0.9; }
    C.push([s, X, Y]);
  }
  C.sort((a, b) => a[0] - b[0]); for (let k = 0; k < Math.min(5, C.length); k++) { const [, X, Y] = C[k], w = streetWay(X + (d.w >> 1), Y + d.h, t.x, t.y, { trees: 0.3, bend: type === 'tower' ? 0.3 : 1.2, wet: 7, room: 9, max: 3000, own: t.id, goal: i => G.str[i] >= 1 && G.str[i] < 5 }); if (!w || wetTooLong(w)) continue; P.way = w; clearFields(t, X, Y, d.w, d.h); return Y * W + X; } return -1;
}
/* called when the building has been placed: keep its path free; when it is finished the path is laid */
function wayFor(t, b) { const P = t.pl, w = P.way; P.way = null; if (!w) return; b.way = w.slice(0, 60); const far = b.type === 'mine' || b.type === 'port'; for (const i of w) if (!G.bld[i] || fieldT(i) && far) { if (G.bld[i]) removeBuilding(S.bById.get(G.bld[i]), false, true); if (!G.str[i]) { G.str[i] = far ? 2 : 1; addStr(P, i); calcCost(i); } } }
function layWay(t, b) {
  if (!t.pl) return; keepLots(t); const lay = (i, n) => { if (G.bld[i] || G.terr[i] === T.RIVER || G.road[i] >= 2 || greenT(i, t)) return; G.wear[i] = Math.min(255, G.wear[i] + n); if (G.wear[i] > 150 && !G.road[i]) setRoad(i, firstRoad(i, t)); }; if (b.way) for (const i of b.way) lay(i, 170); if (b.type === 'field') return;
  const i = b.way && b.way.length ? b.way[b.way.length - 1] : (b.y + b.h) * G.W + b.x + (b.w >> 1); if (!inb(i % G.W, (i / G.W) | 0)) return; const w = streetWay(i % G.W, (i / G.W) | 0, t.x, t.y, { trees: 1, wet: 5, room: 8, max: 2600 }); if (w) for (const j of w) if (G.str[j]) lay(j, 90);
}
/* the green in the heart of a young human village, and every glade of the elves, stays grass */
const greenT = (i, t) => { if (G.str[i] !== 4) return false; if (t.race === RACE_ELF) return true; if (t.race !== RACE_HUMAN || (t.era || 0) > 1) return false; return Math.hypot((i % G.W - t.x) / 2.7, (((i / G.W) | 0) - t.y) / 1.9) < 1; };

/* ------------------------------------------------------------------ what a street is made of */
const strClass = i => { const k = G.str[i]; return k >= 3 ? 0 : k === 2 ? 1 : 2; };
const firstRoad = (i, t) => STY[t.race].base[strClass(i)];
/* which surface belongs here in this age: 1 mud, 4 gravel, 2 stone, 5 footpath */
function roadKind(i, t) { if (G.terr[i] === T.RIVER) return 3; const q = STY[t.race], c = strClass(i), era = t.era || 0; if (era >= q.stone[c]) return 2; if (era >= q.gravel[c]) return 4; return q.base[c]; }
/* the pave list for the builders: bridges first, then from the square outwards */
function planPave(t) {
  if (!t.pl || t.pl.v !== 2) planTown(t); const W = G.W, max = 12 + Math.min(18, t.people.length >> 4); t.pave = t.pave.filter(i => G.terr[i] === T.RIVER ? G.road[i] !== 3 && crossing(i) : !G.bld[i] && G.road[i] && G.road[i] !== roadKind(i, t)); if (t.pave.length > max) return; const C = [], on = new Set(t.pave);
  for (const i of t.pl.str) { if (on.has(i)) continue; const dd = heartD(t, i % W, (i / W) | 0); if (G.terr[i] === T.RIVER) { if (G.road[i] !== 3) { const z = crossing(i); if (z) C.push([dd - 60, i, z]); } continue; } if (G.bld[i] || t.stone < 14 || (!G.road[i] && G.str[i] !== 4) || greenT(i, t)) continue; const k = roadKind(i, t); if (k !== G.road[i] && (k === 4 || k === 2) && G.road[i] !== 2) C.push([dd + strClass(i) * 7, i, null]); }
  C.sort((a, b) => a[0] - b[0]); for (const c of C.slice(0, max)) if (!c[2]) t.pave.push(c[1]); else for (const j of c[2]) if (G.road[j] !== 3 && !t.pave.includes(j)) t.pave.push(j);
}
/* feet: streets wear quickly, the grass beside them hardly */
function treadOn(i) {
  if (G.bld[i]) return; const r = G.road[i]; if (r >= 2) return; const w = G.wear[i], k = G.str ? G.str[i] : 0;
  if (k) { const o = S.tById.get(G.own[i]); if (k === 4 && o && greenT(i, o)) { if (w < 70) G.wear[i] = w + 1; return; } if (w < 250) { G.wear[i] = Math.min(255, w + 5); if ((w & 15) > 9) G.dirtyB = true; } if (w > 150 && !r && G.terr[i] !== T.RIVER) setRoad(i, o ? firstRoad(i, o) : k === 1 ? 5 : 1); return; }
  if (rnd() > 0.5) return; if (G.own[i]) { if (w < 84) G.wear[i] = w + 1; return; } if (w < 250) { G.wear[i] = w + 3; if ((w & 15) > 12) G.dirtyB = true; if (w > 150 && !r && G.terr[i] !== T.RIVER && !(isTree(G.feat[i]) && G.grow[i] > 120)) setRoad(i, 1); }
}

/* ------------------------------------------------------------------ every day: open new streets, clear the plots, move the fields along */
function planDay(t) {
  const P = t.pl; if (!P || P.v !== 2) { planTown(t); return; } const g = G, W = g.W, pop = t.people.length, q = STY[t.race];
  // the newest streets are trodden, beginning at the village
  if (P.todo && P.todo.length) { for (const i of P.todo.splice(0, 5 + (pop >> 2))) if (!g.bld[i] && !g.road[i] && g.terr[i] !== T.RIVER && g.str[i] && !greenT(i, t)) { g.wear[i] = 215; setRoad(i, firstRoad(i, t)); } }
  // trees between the houses are cut for timber; a few stay for shade
  if (q.keep >= 1) { let n = 5; for (const i of P.str) if (n && isTree(g.feat[i]) && g.str[i] >= 2 && !g.bld[i]) { setFeat(i, 0, 0); n--; } } else if (pop > 5) { let n = 2 + (pop >> 4), cut = 0; const fell = i => { const f = g.feat[i]; if (!f || g.bld[i]) return; const X = i % W, Y = (i / W) | 0; if (isTree(f) ? hash2(X * 5 + 3, Y * 7 + 1) < q.keep && g.str[i] < 2 : f !== F.STUMP && f !== F.BURNT && !(f === F.ROCK && t.race !== RACE_DWARF)) return; setFeat(i, 0, 0); n--; if (isTree(f)) cut++; };
    const step = 1 + (P.str.length / 160 | 0), o0 = (t.day || 0) % step; for (let k = o0; k < P.str.length && n > 0; k += step) { const i = P.str[k]; if (g.str[i] < 2) continue; for (let y = -3; y <= 1 && n > 0; y++) for (let x = -3; x <= 3 && n > 0; x++) fell(i + x + y * W); }
    for (const b of t.blds) { if (n <= 0) break; if (b.type === 'field' || (b.id + (t.day || 0)) % 3) continue; for (let y = -2; y <= b.h + 1; y++) for (let x = -2; x <= b.w + 1; x++) if (n > 0) fell((b.y + y) * W + b.x + x); } if (cut) give(t, 'wood', cut * 1.5); }
  // the town has grown around an old field: it becomes building land, a new one is laid out further away
  if (t.race !== RACE_GNOME && pop > 40 && (t.day + t.id) % 2 === 0) { const rb = townSize(t); let c = null, cs = rb * 0.8; for (const b of t.blds) { if (b.type !== 'field' || b.st === 2) continue; const s = heartD(t, b.x + 0.5, b.y + 0.5); if (s < cs) { cs = s; c = b; } } if (c) removeBuilding(c, false, true); }
  // small squares appear once the quarter around them is there
  if (pop > 60 && (t.day + t.id) % 4 === 0) for (const s of shapeOf(t)) if (s.sq && P.done[s.k] === 1 && !P.done['q' + s.k]) { const e = s.pts[s.pts.length - 1], X = Math.round(e[0]), Y = Math.round(e[1]); P.done['q' + s.k] = 1; let hs = 0; for (const b of t.blds) if (b.type === 'house' && dist2(b.x + 0.5, b.y + 1, X, Y) < 34) hs++; if (hs < 4) { P.done['q' + s.k] = 0; continue; } if (inb(X, Y) && strSet(P).has(Y * W + X)) { stampSquare(t, X, Y, s.sq, s.sq * 0.82); break; } }
}

/* ------------------------------------------------------------------ the graveyard: a small plot with neat rows, behind the houses */
function graveSpot(t) {
  const g = G, W = g.W, reg = regOf(t); if (!t.pl || t.pl.v !== 2) planTown(t); const P = t.pl, ok = i => !g.bld[i] && !g.str[i] && !g.road[i] && g.cost[i] && g.cost[i] < 9 && g.region[i] === reg && (!g.own[i] || g.own[i] === t.id);
  if (!P.gy || (P.gy.full && P.gy.n < 3 && t.people.length > 40)) { const lines = P._ln || (P._ln = shapeLines(t)), rb = townSize(t); let best = null, bs = 1e9; const n = RING.upto(Math.min(28, rb / 0.8 + 9)); for (let k = 0; k < n; k++) { const X = t.x + RING.dx[k] - 3, Y = t.y + RING.dy[k] - 2, dd = heartD(t, X + 3, Y + 2); if (dd < 7 || X < 3 || Y < 3 || X > W - 11 || Y > g.H - 8) continue; let tr = 0, bad = 0, ln = 0; for (let y = 0; y < 4 && !bad; y++) for (let x = 0; x < 7; x++) { const i = (Y + y) * W + X + x; if (!ok(i)) { bad = 1; break; } if (isTree(g.feat[i])) tr++; if (lines.has(i)) ln++; } if (bad) continue; const s = Math.abs(dd - rb - 3) + tr * 0.12 + ln * 0.5 + (Y > t.y ? 2 : 0) + hash2(X + t.id, Y) * 2; if (s < bs) { bs = s; best = { x: X, y: Y, n: P.gy ? P.gy.n + 1 : 1, full: 0 }; } } if (!best) return; P.gy = best; }
  const p = P.gy, free = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) { const X = p.x + x, Y = p.y + y, i = Y * W + X; if ((X + Y * 2) % 2 === 0 && ok(i) && g.feat[i] !== F.GRAVE) free.push(i); }
  if (free.length) { const i = free[0]; if (g.feat[i]) setFeat(i, 0, 0); t.cem = i; return; } p.full = 1; let old = -1, od = 1e9; for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) { const i = (p.y + y) * W + p.x + x, v = S.graves.get(i); if (v && v.day < od) { od = v.day; old = i; } } if (old >= 0) { S.graves.delete(old); setFeat(old, 0, 0); t.cem = old; }
}

/* ------------------------------------------------------------------ roads from village to village */
function planWays(r) {
  if (!S.ways) S.ways = []; const ts = townsOf(r); if (!ts.length) return; const cap = S.tById.get(r.cap) || ts[0], has2 = (a, b) => S.ways.some(w => (w.a === a.id && w.b === b.id) || (w.a === b.id && w.b === a.id));
  if (S.ways.length < 260) { // the village that is not connected yet and lies nearest to one that is
    const on = new Set([cap.id]); for (let go = true; go;) { go = false; for (const w of S.ways) if (on.has(w.a) !== on.has(w.b)) { on.add(w.a); on.add(w.b); go = true; } } let best = null, bd = 118 * 118; for (const t of ts) if (!on.has(t.id) && t.people.length > 5) for (const o of ts) if (on.has(o.id)) { const d = dist2(t.x, t.y, o.x, o.y); if (d < bd) { bd = d; best = [t, o]; } } if (!best && chance(0.12)) for (const t of ts) for (const id of t.partners || []) { const o = S.tById.get(id && id.id ? id.id : id); if (o && o.realm !== t.realm && !has2(t, o) && t.people.length > 14 && o.people.length > 14) { const d = dist2(t.x, t.y, o.x, o.y); if (d < bd) { bd = d; best = [t, o]; } } }
    if (best && !best[0].noroad) { const [a, b] = best, p = findPath(a.x, a.y, b.x, b.y, 26000, 1); if (p && p.length && dist2(p[p.length - 1] % G.W, (p[p.length - 1] / G.W) | 0, b.x, b.y) < 16 && !wetTooLong(p)) { S.ways.push({ a: a.id, b: b.id, p, k: 0 }); for (const t of [a, b]) { if (!t.pl || t.pl.v !== 2) planTown(t); for (const i of p) if (!G.bld[i] && dist2(i % G.W, (i / G.W) | 0, t.x, t.y) < 150) addStr(t.pl, i); } for (const i of p) if (!G.bld[i] && G.str[i] < 2) { G.str[i] = 2; calcCost(i); } addLog('hand', `${a.name} en ${b.name} leggen een weg aan`, (a.x + b.x) >> 1, (a.y + b.y) >> 1, 1); } else best[0].noroad = 1; }
  }
}
/* every day a road grows from both ends */
function waysDay() {
  if (!S.ways) return; for (let z = S.ways.length - 1; z >= 0; z--) {
    const w = S.ways[z], a = S.tById.get(w.a), b = S.tById.get(w.b); if (!a || !b) { S.ways.splice(z, 1); for (const i of w.p) if (!G.own[i] && G.str[i] === 2) { G.str[i] = 0; calcCost(i); } continue; } const n = w.p.length, half = Math.ceil(n / 2); if (w.k >= half) { if ((dayNow() + z) % 9 === 0) for (const i of w.p) if (!G.bld[i] && !G.road[i] && G.terr[i] !== T.RIVER) { G.wear[i] = 200; setRoad(i, 1); } continue; }
    const add = 3 + Math.min(5, ((a.people.length + b.people.length) / 30) | 0); for (let q = 0; q < add && w.k < half; q++, w.k++) for (const [i, t] of [[w.p[w.k], a], [w.p[n - 1 - w.k], b]]) { if (i === undefined || G.bld[i]) continue; if (G.terr[i] === T.RIVER) { if (G.road[i] === 3) continue; if (t.wood >= 3) { t.wood -= 3; setRoad(i, 3); } } else if (!G.road[i]) { G.wear[i] = 210; setRoad(i, 1); } }
  }
}
/* the village is gone: the land may use the streets again */
function forgetPlan(t) { if (t.pl) for (const i of t.pl.str) if (G.own[i] === t.id || !G.own[i]) { G.str[i] = 0; calcCost(i); } }

/* ------------------------------------------------------------------ hooks: the simulation asks us where things go */
findSite = planSite; planRoads = planPave; tread = treadOn;
{ const f = startB; startB = function (t, type, o) { if (t.pl) t.pl.way = null; const b = f(t, type, o); if (b && t.pl) wayFor(t, b); return b; }; }
{ const f = built; built = function (b, t, p) { f(b, t, p); layWay(t, b); }; }
{ const f = foundTown; foundTown = function (p, x, y, realm) { const t = f(p, x, y, realm); if (t && !t.pl) planTown(t); return t; }; }
{ const f = dropTown; dropTown = function (t) { forgetPlan(t); f(t); }; }
{ const f = townDay; townDay = function (t) { if (t.people.length) planDay(t); f(t); }; }
{ const f = bury; bury = function (p, t) { graveSpot(t); f(p, t); }; }
{ const f = faithDay; faithDay = function () { f(); waysDay(); const d = dayNow(); for (const r of S.realms.slice()) if (r.alive && (d + r.id) % 3 === 0) planWays(r); }; }
