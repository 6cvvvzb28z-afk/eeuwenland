'use strict';
/* How a village lies in the land. Streets come first and houses stand along them, and every people does it in its own way:
   humans around a green with bending side streets, elves in loose rings around glades in the wood, dwarves in terraces,
   orcs in rings around a fire, kabouters along a path that winds outwards like a snail shell.
   G.str = what a tile is meant for: 0 free, 1 footpath, 2 street, 3 main street, 4 square.
   G.road = what lies there now: 0 nothing, 1 mud, 2 stone, 3 bridge, 4 gravel, 5 narrow footpath. */

const STY = [
  { sq: 2.4, gap: 1, front: 0, bend: 1.5, trees: 0.3, len: [7, 12], apart: 5, stone: [9, 2, 3], gravel: [1, 1, 2] },   // stone and gravel: from which age, for main street, street, footpath (9 = never)
  { sq: 2.2, gap: 2, front: 1, bend: 3.4, trees: 1.5, len: [8, 12], apart: 7, stone: [3, 9, 9], gravel: [1, 1, 2] },
  { sq: 2.2, gap: 1, front: 0, bend: 0.5, trees: 0.3, len: [8, 13], apart: 4, stone: [1, 1, 2], gravel: [0, 1, 1] },
  { sq: 3.2, gap: 1, front: 0, bend: 1.8, trees: 0.2, len: [6, 10], apart: 5, stone: [4, 9, 9], gravel: [2, 3, 9] },
  { sq: 1.9, gap: 1, front: 1, bend: 1.0, trees: 0.8, len: [6, 9], apart: 5, stone: [2, 3, 9], gravel: [1, 1, 1] },
];
STY[0].stone = [2, 3, 9];
/* where public buildings like to stand: distance from the square, bonus for the square and for the main street */
const PREF = { hall: [4, 7, 1], temple: [5, 6, 1], market: [3, 8, 2], inn: [5, 4, 3], store: [5, 1, 1], smith: [8, 0, 2], school: [8, 1, 1], barracks: [11, 0, 2], mill: [13, 0, 0], well: [2, 9, 0], statue: [2, 9, 0], shrine: [4, 5, 1] };

/* ------------------------------------------------------------------ small helpers */
const PX2 = { n: 0, g: null, from: null, st: null, dn: null, id: 0, heap: null };
/* slow waves over the land, so that streets bend the same way at every look */
function wave2(x, y, z) { const X = Math.floor(x / z), Y = Math.floor(y / z), u = smooth(0, 1, x / z - X), v = smooth(0, 1, y / z - Y); return lerp(lerp(hash2(X, Y), hash2(X + 1, Y), u), lerp(hash2(X, Y + 1), hash2(X + 1, Y + 1), u), v); }
const freeT = i => { const b = G.bld[i]; if (!b) return true; const B = S.bById.get(b); return !B || !BT[B.type].solid; };
const fieldT = i => { const b = G.bld[i], B = b && S.bById.get(b); return !!B && B.type === 'field'; };
/* a way for a street: follows the lie of the land, bends a little, uses streets that are there already */
function streetWay(x0, y0, x1, y1, o) {
  const g = G, W = g.W, m = o.room || 9, ax = Math.max(1, Math.min(x0, x1) - m), ay = Math.max(1, Math.min(y0, y1) - m), bx = Math.min(W - 2, Math.max(x0, x1) + m), by = Math.min(g.H - 2, Math.max(y0, y1) + m), w = bx - ax + 1, h = by - ay + 1, n = w * h; if (n > 40000) return null;
  if (PX2.n < n) { PX2.n = n; PX2.g = new Float32Array(n); PX2.from = new Int32Array(n); PX2.st = new Int32Array(n); PX2.dn = new Int32Array(n); PX2.id = 0; PX2.heap = new Heap(4096); }
  const id = ++PX2.id, gg = PX2.g, fr = PX2.from, st = PX2.st, dn = PX2.dn, hp = PX2.heap; hp.clear(); const s = (y0 - ay) * w + x0 - ax, e = (y1 - ay) * w + x1 - ax, goal = o.goal || null; const hf = (x, y) => goal ? 0 : 0.36 * Math.max(Math.abs(x - x1), Math.abs(y - y1)); gg[s] = 0; st[s] = id; fr[s] = -1; hp.push(0, s); let end = -1, cnt = 0;
  const cost = i => { const t = g.terr[i], q = g.str[i]; if (!freeT(i)) return 0; if (t === T.RIVER) return g.road[i] === 3 ? 0.5 : o.wet ? o.wet : 0; if (isWater(t) || t >= T.MOUNTAIN) return 0; let c = q >= 2 ? 0.4 : q === 1 || g.road[i] ? 0.6 : 1; if (!TERR[t].build) c += 4; if (fieldT(i)) c += o.field || 7; const f = g.feat[i]; if (isTree(f) && g.grow[i] > 90) c += o.trees || 0; else if (f >= F.ROCK && f <= F.GOLD) c += 3; else if (f === F.GRAVE) c += 9; if (!q && o.bend) c += o.bend * wave2(i % W, (i / W) | 0, 5); return c; };
  while (hp.n) {
    const i = hp.pop(); if (dn[i] === id) continue; dn[i] = id; const x = i % w + ax, y = ((i / w) | 0) + ay, I = y * W + x; if (goal ? goal(I) : i === e) { end = i; break; } if (++cnt > (o.max || 5000)) break; const el = g.elev[I];
    for (let k = 0; k < 8; k++) { const X = x + DIR8[k][0], Y = y + DIR8[k][1]; if (X < ax || Y < ay || X > bx || Y > by) continue; const J = Y * W + X, j = (Y - ay) * w + X - ax; if (dn[j] === id) continue; let c = cost(J); if (!c) { if (j !== e || goal) continue; c = 1; } if (k > 3 && (!freeT(y * W + X) || !freeT(Y * W + x))) continue; if (k > 3 && (g.terr[I] === T.RIVER || g.terr[J] === T.RIVER)) continue; c += Math.abs(g.elev[J] - el) * 0.10; const ng = gg[i] + (k > 3 ? c * 1.414 : c); if (st[j] !== id || ng < gg[j]) { st[j] = id; gg[j] = ng; fr[j] = i; hp.push(ng + hf(X, Y), j); } }
  }
  if (end < 0) return null; const out = []; for (let i = end; i >= 0; i = fr[i]) out.push((((i / w) | 0) + ay) * W + i % w + ax); return out.reverse();
}
/* reserve tiles for a street of this village */
function stampWay(t, list, kind) { const P = t.pl; for (const i of list) { if (G.bld[i]) { if (fieldT(i) && kind >= 2) removeBuilding(S.bById.get(G.bld[i]), false); else continue; } if (G.str[i] < kind) { if (!G.str[i] || !P.has) { if (!P.str.includes(i)) P.str.push(i); } G.str[i] = kind; calcCost(i); } else if (!P.str.includes(i)) P.str.push(i); } }
function stampSquare(t, cx, cy, r) { const n = RING.upto(r + 1); for (let k = 0; k < n; k++) { const dx = RING.dx[k], dy = RING.dy[k]; if (Math.hypot(dx, dy * 1.18) > r + hash2(cx + dx, cy * 3 + dy) * 0.5) continue; const X = cx + dx, Y = cy + dy; if (!inb(X, Y)) continue; const i = Y * G.W + X, b = G.bld[i], B = b && S.bById.get(b); if (isWater(G.terr[i]) || (B && B.type !== 'fire' && B.type !== 'field')) continue; if (B && B.type === 'field') removeBuilding(B, false); G.str[i] = 4; calcCost(i); if (!t.pl.str.includes(i)) t.pl.str.push(i); } }
const okLand = (x, y, reg) => { if (!inb(x, y) || x < 3 || y < 3 || x > G.W - 4 || y > G.H - 5) return false; const i = y * G.W + x; return TERR[G.terr[i]].build && G.region[i] === reg; };

/* ------------------------------------------------------------------ the first streets of a new village */
function planTown(t) {
  if (!G.str) G.str = new Uint8Array(G.N); const q = STY[t.race], reg = G.region[t.y * G.W + t.x]; t.pl = { a: 0, str: [], rb: 4, sp: 0, gl: [[t.x, t.y]], ring: 0, no: 0, dir: hash2(t.id, 7) < 0.5 ? 1 : -1 }; stampSquare(t, t.x, t.y, q.sq);
  // the main street runs where there is most room, preferably from west to east: then the doors look onto it
  let best = -1e9; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI, f = Math.abs(Math.cos(a)); let s = f * 7 + hash2(t.id, k) * 5; for (const z of [1, -1]) for (let r = 3; r < 13; r++) { const X = Math.round(t.x + Math.cos(a) * r * z), Y = Math.round(t.y + Math.sin(a) * r * z); if (!okLand(X, Y, reg)) s -= 2.2; else { const i = Y * G.W + X; if (G.road[i]) s += 1.5; s -= Math.abs(G.elev[i] - G.elev[t.y * G.W + t.x]) * 0.03; } } if (s > best) { best = s; t.pl.a = a; } }
  if (t.race === RACE_HUMAN) { arm(t, t.pl.a, 7, 3); arm(t, t.pl.a + Math.PI, 7, 3); } else if (t.race === RACE_DWARF) { arm(t, 0, 8, 3); arm(t, Math.PI, 8, 3); } else if (t.race === RACE_ELF) { arm(t, t.pl.a, 7, 2); } else if (t.race === RACE_ORC) { ringPart(t); ringPart(t); } else { spiral(t); }
}
/* one straight-ish arm out of a point (default: the square) */
function arm(t, a, len, kind, from) {
  const q = STY[t.race], reg = G.region[t.y * G.W + t.x], x0 = from === undefined ? t.x : from % G.W, y0 = from === undefined ? t.y : (from / G.W) | 0; for (let l = len; l >= 4; l -= 1.5) { const x1 = Math.round(x0 + Math.cos(a) * l), y1 = Math.round(y0 + Math.sin(a) * l * 0.95); if (!okLand(x1, y1, reg)) continue; const w = streetWay(x0, y0, x1, y1, { bend: q.bend, trees: q.trees, wet: 7 }); if (!w || w.length > l * 2.2 || wetTooLong(w)) continue; stampWay(t, w, kind); return w; } return null;
}
const wetTooLong = w => { let c = 0; for (const i of w) { if (G.terr[i] === T.RIVER && G.road[i] !== 3) { if (++c > 3) return true; } else c = 0; } return false; };
function ringPart(t) { // a quarter of a ring around the fire, with a lane towards it
  const P = t.pl, reg = G.region[t.y * G.W + t.x], k = P.ring++, R = 5.4 + 5.6 * ((k / 4) | 0), a0 = P.a + P.dir * (k % 4) * Math.PI / 2, pts = []; if (R > 24) return false; for (let j = 0; j <= 5; j++) { const a = a0 + P.dir * j / 5 * Math.PI / 2, x = Math.round(t.x + Math.cos(a) * R), y = Math.round(t.y + Math.sin(a) * R * 0.9); if (okLand(x, y, reg)) pts.push([x, y]); } if (pts.length < 2) return true;
  const o = { bend: 0.3, trees: 0.1, wet: 8, room: 4 }; for (let j = 1; j < pts.length; j++) { const w = streetWay(pts[j - 1][0], pts[j - 1][1], pts[j][0], pts[j][1], o); if (w && w.length < 16 && !wetTooLong(w)) stampWay(t, w, 2); } const w = streetWay(pts[0][0], pts[0][1], t.x, t.y, { bend: 0.4, trees: 0.1, wet: 8, goal: i => G.str[i] === 4 || (R > 7 && G.str[i] >= 2 && dist2(i % G.W, (i / G.W) | 0, t.x, t.y) < (R - 3) * (R - 3)) }); if (w && !wetTooLong(w)) stampWay(t, w, 3); return true;
}
function spiral(t) { // the next stretch of the snail shell
  const P = t.pl, reg = G.region[t.y * G.W + t.x], at = th => { const r = 2.6 + th * 0.92; return [Math.round(t.x + Math.cos(P.a + P.dir * th) * r), Math.round(t.y + Math.sin(P.a + P.dir * th) * r * 0.92), r]; }; let done = 0, last = P.last === undefined ? t.y * G.W + t.x : P.last; for (let k = 0; k < 40 && done < 9; k++) { const step = 2.2 / (2.6 + P.sp * 0.92); P.sp += step; const q = at(P.sp); if (q[2] > 17) return done > 0; if (!okLand(q[0], q[1], reg)) continue; const w = streetWay(last % G.W, (last / G.W) | 0, q[0], q[1], { bend: 0.5, trees: 0.3, wet: 7, room: 5 }); if (!w || w.length > 12 || wetTooLong(w)) continue; stampWay(t, w, 2); last = q[1] * G.W + q[0]; done += w.length; } P.last = last; return done > 0;
}
/* the village needs more room: which new street gives most places to build? */
function growStreet(t) {
  const P = t.pl, q = STY[t.race], W = G.W, reg = G.region[t.y * W + t.x]; if (P.no > S.time) return false; if (t.race === RACE_ORC && ringPart(t)) return true; if (t.race === RACE_GNOME && spiral(t)) return true; if (t.race === RACE_ELF && glade(t)) return true;
  const src = P.str.filter(i => G.str[i] >= 2 && G.str[i] <= 3 && G.region[i] === reg); if (!src.length) { P.no = S.time + YEAR; return false; } let best = null, bs = 2.5; const tries = Math.min(40, src.length);
  for (let k = 0; k < tries; k++) {
    const i = src[(hash2(k * 31 + P.str.length, t.id) * src.length) | 0], x = i % W, y = (i / W) | 0; let ax = 0, ay = 0, nb = 0; for (let z = 0; z < 8; z++) { const j = i + DIR8[z][0] + DIR8[z][1] * W; if (G.str[j] >= 2) { nb++; const s = ax * DIR8[z][0] + ay * DIR8[z][1] < 0 ? -1 : 1; ax += DIR8[z][0] * s; ay += DIR8[z][1] * s; } } const along = Math.atan2(ay, ax), dc = Math.sqrt(dist2(x, y, t.x, t.y)), end = nb <= 1;
    for (const da of end ? [0.25, -0.25, 1.2, -1.2] : [1.35, 1.75, -1.35, -1.75]) {
      let a = along + da; if (end && dist2(x + Math.cos(a), y + Math.sin(a), t.x, t.y) < dc * dc) a += Math.PI; if (t.race === RACE_DWARF) a = Math.abs(Math.cos(a)) > 0.6 ? (Math.cos(a) > 0 ? 0 : Math.PI) + (hash2(i, k) - 0.5) * 0.24 : (Math.sin(a) > 0 ? 1 : -1) * Math.PI / 2 + (hash2(i, k) - 0.5) * 0.3; const L = q.len[0] + hash2(i, k * 7) * (q.len[1] - q.len[0]), cx = Math.cos(a), cy = Math.sin(a) * 0.95; let s = Math.abs(cx) * 3.2, wet = 0, bad = 0;
      for (let l = 2; l <= L; l++) { const X = Math.round(x + cx * l), Y = Math.round(y + cy * l); if (!inb(X, Y)) { bad = 9; break; } const j = Y * W + X; if (G.terr[j] === T.RIVER) { if (++wet > 3) { bad = 9; break; } s -= 1; continue; } if (!okLand(X, Y, reg) || !freeT(j)) { bad++; s -= 2; continue; } if (G.str[j] && l > 2) s -= 3; for (const z of [2, -2, 3, -3]) { const A = Math.round(X - cy * z), B = Math.round(Y + cx * z); if (!inb(A, B)) continue; const m = B * W + A; if (G.str[m] >= 2 && l > q.apart - 1) s -= 1.1; else if (okLand(A, B, reg) && !G.bld[m]) s += fieldT(m) ? 0.1 : 0.42; } } if (bad > 2) continue;
      const ex = x + cx * L, ey = y + cy * L; s -= Math.sqrt(dist2(ex, ey, t.x, t.y)) * 0.62; if (s > bs) { bs = s; best = [i, a, L, dc]; }
    }
  }
  if (!best) { P.no = S.time + YEAR * 1.5; return false; } const w = arm(t, best[1], best[2], best[3] < 9 && t.race !== RACE_ELF && hash2(best[0], 3) < 0.35 ? 3 : 2, best[0]); if (!w) { P.no = S.time + DAY; return false; } return true;
}
function glade(t) { // a new open place between the trees, with room for a ring of houses
  const P = t.pl, W = G.W, reg = G.region[t.y * W + t.x]; let best = null, bs = 6; for (let k = 0; k < 46; k++) { const o = P.gl[(hash2(k, t.id + P.gl.length) * P.gl.length) | 0], a = hash2(k * 3 + 1, t.id + P.gl.length * 7) * 6.283, d = 8 + hash2(k, 5) * 4.5, X = Math.round(o[0] + Math.cos(a) * d), Y = Math.round(o[1] + Math.sin(a) * d); if (!okLand(X, Y, reg)) continue; if (P.gl.some(z => dist2(z[0], z[1], X, Y) < 60)) continue; let ok = 0, tr = 0; const n = RING.upto(4); for (let z = 0; z < n; z++) { const x = X + RING.dx[z], y = Y + RING.dy[z]; if (!okLand(x, y, reg)) continue; const i = y * W + x; if (G.bld[i] && !fieldT(i)) { ok -= 2; continue; } ok++; if (isTree(G.feat[i])) tr++; } const s = ok * 0.45 + Math.min(tr, 26) * 0.2 - Math.sqrt(dist2(X, Y, t.x, t.y)) * 0.55; if (ok > 34 && s > bs) { bs = s; best = [X, Y, o]; } }
  if (!best || P.gl.length > 9) return false; const w = streetWay(best[0], best[1], best[2][0], best[2][1], { bend: 3.2, trees: 1.3, wet: 6, goal: i => G.str[i] >= 2 && dist2(i % W, (i / W) | 0, best[0], best[1]) > 9 }); if (!w || wetTooLong(w) || w.length > 26) return false; stampWay(t, w, 2); stampSquare(t, best[0], best[1], 1.7); P.gl.push([best[0], best[1]]); return true;
}

/* ------------------------------------------------------------------ a place for one building */
let _lv = null, _lvId = 0;
/* may a w x h building stand with its top left corner here? gives a base score (lower is better) or 1e9 */
function siteFits(t, type, X, Y, w, h, o) {
  const g = G, W = g.W; if (X < 2 || Y < 3 || X + w > W - 2 || Y + h > g.H - 3) return 1e9; let s = 0; const solid = BT[type].solid, gx = solid ? o.gx : 0, gy = solid ? 1 : 0;
  for (let yy = -gy; yy < h + gy; yy++) for (let xx = -gx; xx < w + gx; xx++) {
    const i = (Y + yy) * W + X + xx, inside = yy >= 0 && xx >= 0 && yy < h && xx < w, b = g.bld[i], B = b && S.bById.get(b);
    if (inside) { const f = g.feat[i]; if (B) { if (B.type === 'field' && B.town === t.id && o.eat) s += 1.3; else return 1e9; } if (g.str[i] && !(o.sq && g.str[i] === 4)) return 1e9; if (!TERR[g.terr[i]].build || g.region[i] !== o.reg || g.road[i] === 2 || g.road[i] === 3 || f === F.IRON || f === F.GOLD || f === F.GRAVE) return 1e9; if (g.own[i] && g.own[i] !== t.id) return 1e9; if (isTree(f)) s += 0.35; }
    else if (B && BT[B.type].solid) return 1e9;
  }
  if (solid) { const d = (Y + h) * W + X + (w >> 1); if (!g.cost[d] || g.terr[d] === T.RIVER) return 1e9; } return s;
}
function planSite(t, type) {
  if (!t.pl) planTown(t); const d = BT[type], g = G, W = g.W, reg = g.region[t.y * W + t.x]; if (type === 'field') return fieldSite(t, reg); if (type === 'mine' || type === 'fish' || type === 'port' || type === 'tower') return outSite(t, type, reg);
  const P = t.pl, q = STY[t.race], w = d.w, h = d.h, pop = t.people.length, pr = PREF[type], tight = (t.race === RACE_HUMAN && pop > 60) || (t.race === RACE_DWARF && pop > 24), eat = pop > 34; if (!_lv || _lv.length !== g.N) { _lv = new Int32Array(g.N); _lvId = 0; }
  for (let round = 0; round < 4; round++) {
    const id = ++_lvId, C = [], small = w === 1, o = { reg, gx: q.gap, eat, sq: small || type === 'market' };
    const add = (X, Y, pen, si, cls) => {
      const k = Y * W + X; if (X < 2 || Y < 2 || X >= W - 3 || Y >= g.H - 3 || _lv[k] === id) return; _lv[k] = id; const cx = X + w / 2 - 0.5 - t.x, cy = Y + h / 2 - 0.5 - t.y, dd = Math.hypot(cx, cy); if (Math.abs(cx) < 1.1 + w / 2 && Math.abs(cy) < 1.1 + h / 2) return; o.gx = tight && dd < 13 && type === 'house' ? 0 : q.gap; const b = siteFits(t, type, X, Y, w, h, o); if (b >= 1e9) return;
      let s = b + pen + hash2(X * 31 + t.id, Y) * 1.8; if (pr) s += Math.abs(dd - pr[0]) * 0.8 - (cls === 4 ? pr[1] : cls === 3 ? pr[2] : 0); else { s += dd * (t.race === RACE_ELF ? 0.35 : 0.8); if (cls === 3) s -= 1.2; if (cls === 4 && t.race !== RACE_ELF) s += 5; let nb = 0; for (const [a, c] of [[-2, 0], [w + 1, 0], [-1, 0], [w, 0]]) { const z = g.bld[(Y + c) * W + X + a], B = z && S.bById.get(z); if (B && B.type === 'house') nb = 1; } s -= nb * (t.race === RACE_ELF ? -0.6 : 2.2); if (t.race === RACE_ELF) { let tr = 0; const n = RING.upto(3); for (let z = 5; z < n; z++) { const j = (Y + RING.dy[z]) * W + X + RING.dx[z]; if (j > 0 && j < g.N && isTree(g.feat[j])) tr++; } s -= Math.min(tr, 12) * 0.22; } }
      C.push([s, X, Y, si]);
    };
    for (const i of P.str) {
      const c = g.str[i]; if (c < 2 && !small) continue; const x = i % W, y = (i / W) | 0; if (small) { add(x, y, 0, i, c); for (let z = 0; z < 4; z++) add(x + DIR8[z][0], y + DIR8[z][1], 1, i, c); continue; }
      const dx = x - (w >> 1); for (const z of [0, -1, 1]) { add(dx + z, y - h, (z ? 0.5 : 0) + (q.front ? 0.8 : 0), i, c); add(dx + z, y - h - 1, (z ? 0.6 : 0.2) + (q.front ? 0 : 1.1), i, c); }           // north of the street: the door looks onto it
      for (const z of [0, 1]) { add(x + 1 + z, y - h, 1 + z, i, c); add(x - w - z, y - h, 1 + z, i, c); add(x + 1 + z, y - h + 1, 1 + z, i, c); add(x - w - z, y - h + 1, 1 + z, i, c); }                                        // beside a street that runs north to south
      add(dx, y + 1, 2.6, i, c); add(dx - 1, y + 1, 2.9, i, c);                                                                                                                             // south of it, with a path around the house
    }
    C.sort((a, b) => a[0] - b[0]);
    // the first good place whose door can be reached from the street
    for (let k = 0; k < Math.min(14, C.length); k++) { const [, X, Y] = C[k], door = (Y + h) * W + X + (w >> 1); if (small) { if (type !== 'well' && type !== 'statue' && type !== 'shrine') continue; if (blocks(X, Y)) continue; t.pl.way = null; return Y * W + X; } if (g.str[door] >= 2) { t.pl.way = null; clearFields(t, X, Y, w, h); return Y * W + X; } const wy = footWay(t, X, Y, w, h); if (wy) { t.pl.way = wy; clearFields(t, X, Y, w, h); return Y * W + X; } }
    if (!growStreet(t)) break;
  }
  return -1;
}
/* small things on the square may not stand in the way of the street */
const blocks = (X, Y) => { const i = Y * G.W + X; return G.str[i] === 3 || G.str[i] === 2 || G.str[i] === 1; };
function clearFields(t, X, Y, w, h) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = G.bld[(Y + y) * G.W + X + x], B = b && S.bById.get(b); if (B && B.type === 'field') removeBuilding(B, false); } }
/* from the door to the nearest street, around the house itself */
function footWay(t, X, Y, w, h) { const W = G.W, hold = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Y + y) * W + X + x; hold.push([i, G.bld[i]]); G.bld[i] = -1; } const f0 = S.bById.get(-1); S.bById.set(-1, { type: 'house' }); const wy = streetWay(X + (w >> 1), Y + h, t.x, t.y, { trees: 0.4, field: 5, room: 6, max: 700, goal: i => G.str[i] >= 2 }); S.bById.delete(-1); if (f0) S.bById.set(-1, f0); for (const [i, b] of hold) G.bld[i] = b; return wy && wy.length <= 12 ? wy : null; }

/* fields lie together behind the houses, in blocks of two rows with a path between them */
function fieldSite(t, reg) {
  const g = G, W = g.W, P = t.pl, gno = t.race === RACE_GNOME; let rb = 0, c = 0; for (const b of t.blds) if (b.type === 'house') { rb += Math.sqrt(dist2(b.x + 1, b.y + 1, t.x, t.y)); c++; } P.rb = c ? clamp(rb / c * 1.35, 4, 26) : 4; const R = Math.min(RING.R - 3, Math.max(t.rad + 3, P.rb + 9)), n = RING.upto(R), fs = t.blds.filter(b => b.type === 'field'); if (!fs.length || P.fx === undefined) { P.fx = fs.length ? fs[0].x : undefined; P.fy = fs.length ? fs[0].y : undefined; } let best = -1, bs = 1e9; const o = { reg, gx: 0, eat: false };
  for (let k = 0; k < n; k++) {
    const X = t.x + RING.dx[k], Y = t.y + RING.dy[k], dd = Math.sqrt(RING.dx[k] * RING.dx[k] + RING.dy[k] * RING.dy[k]); if (X < 2 || Y < 2 || X > W - 4 || Y > g.H - 5) continue; const i = Y * W + X; if (g.bld[i] || g.str[i] || dd < 3.6) continue;
    if (P.fx !== undefined) { const ry = ((Y - P.fy) % 5 + 5) % 5; if (ry !== 0 && ry !== 2) continue; if (((X - P.fx) & 1) && dist2(X, Y, P.fx, P.fy) < 900) continue; }
    const b = siteFits(t, 'field', X, Y, 2, 2, o); if (b >= 1e9) continue; let fert = 0, adj = 0, hs = 0; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) fert += TERR[g.terr[i + x + y * W]].fert * (0.6 + g.moist[i + x + y * W] / 400); fert /= 4; if (fert < 0.2) continue;
    for (const [a, z] of [[-1, 0], [2, 0], [0, -1], [0, 2]]) { const q = g.bld[(Y + z) * W + X + a], B = q && S.bById.get(q); if (B && B.type === 'field') adj++; } for (const [a, z] of [[-2, 0], [3, 1], [0, -2], [1, 3], [-1, 0], [2, 1], [0, -1], [1, 2]]) { const j = (Y + z) * W + X + a; if (j < 0 || j >= g.N) continue; const q = g.bld[j], B = q && S.bById.get(q); if (B && BT[B.type].solid) hs++; }
    const s = b * 1.6 + Math.abs(dd - (gno ? P.rb * 0.8 : P.rb + 3.5)) * (dd < P.rb ? 1.5 : 0.75) - fert * 7 - adj * 2.7 + (gno ? -Math.min(hs, 1) * 1.5 : hs * 1.6) + hash2(X * 7 + t.id, Y) * 1.2; if (s < bs) { bs = s; best = i; }
  }
  if (best >= 0 && P.fx === undefined) { P.fx = best % W; P.fy = (best / W) | 0; } P.way = null; if (best >= 0 && !fs.some(b => Math.abs(b.x - best % W) + Math.abs(b.y - ((best / W) | 0)) <= 2)) P.way = footWay(t, best % W, (best / W) | 0, 2, 2); return best;
}
/* mine, harbour, fisherman and watchtower look for rock, water or a wide view */
function outSite(t, type, reg) {
  const g = G, W = g.W, d = BT[type], R = type === 'mine' ? 28 : type === 'port' ? 24 : Math.min(RING.R, t.rad + 5), n = RING.upto(R), o = { reg, gx: 1, eat: false }; let best = -1, bs = 1e9;
  for (let k = 0; k < n; k++) {
    const X = t.x + RING.dx[k], Y = t.y + RING.dy[k], dd = Math.sqrt(RING.dx[k] * RING.dx[k] + RING.dy[k] * RING.dy[k]); if (dd - 10 > bs) break; const s0 = siteFits(t, type, X, Y, d.w, d.h, o); if (s0 >= 1e9) continue; let s = s0 + dd + hash2(X * 31 + t.id, Y) * 2;
    if (type === 'tower') { s = Math.abs(dd - t.rad * 0.85) * 1.5 - (g.elev[Y * W + X] - 100) * 0.02; for (const b of t.blds) if (b.type === 'tower' && dist2(b.x, b.y, X, Y) < 90) s += 12; } else if (type === 'mine') { const q = nearestTile(X, Y, 3, i => g.terr[i] === T.MOUNTAIN); if (q < 0 && g.terr[Y * W + X] !== T.HILL) continue; s += q >= 0 ? -6 : 4; } else if (type === 'fish') { if (nearestTile(X + 0.5, Y + 0.5, 3, i => isWater(g.terr[i])) < 0) continue; } else if (nearestTile(X + 0.5, Y + 0.5, 3, i => g.region[i] < 0 && g.waterSize[-g.region[i]] > 260) < 0) continue;
    if (s < bs) { bs = s; best = Y * W + X; }
  }
  t.pl.way = null; if (best >= 0) { const X = best % W, Y = (best / W) | 0, wy = streetWay(X + (d.w >> 1), Y + d.h, t.x, t.y, { trees: 0.5, bend: 0.8, wet: 7, room: 8, max: 4000, goal: i => G.str[i] >= 2 }); if (wy && !wetTooLong(wy)) t.pl.way = wy; } return best;
}
/* called when the building has been placed: keep its path free, and when it is finished: lay the path */
function wayFor(t, b) { const w = t.pl && t.pl.way; t.pl.way = null; if (!w) return; b.way = w.slice(0, 60); const far = b.type === 'mine' || b.type === 'port' || b.type === 'fish'; for (const i of w) if (!G.str[i] && !G.bld[i]) { G.str[i] = far ? 2 : 1; t.pl.str.push(i); calcCost(i); } }
function layWay(t, b) {
  if (!t.pl) return; const lay = (i, n) => { if (G.bld[i] || G.terr[i] === T.RIVER || G.road[i] >= 2) return; const k = G.str[i]; if (k === 4 && t.race === RACE_ELF) return; G.wear[i] = Math.min(255, G.wear[i] + n); if (G.wear[i] > 150 && !G.road[i]) setRoad(i, k === 1 ? 5 : 1); }; if (b.way) for (const i of b.way) lay(i, 170); let i = b.way && b.way.length ? b.way[b.way.length - 1] : (b.y + b.h) * G.W + b.x + (b.w >> 1); if (!inb(i % G.W, (i / G.W) | 0)) return; const w = streetWay(i % G.W, (i / G.W) | 0, t.x, t.y, { bend: 0, trees: 1, wet: 5, room: 10, max: 3000 }); if (w) for (const j of w) if (G.str[j]) lay(j, 74);
}

/* ------------------------------------------------------------------ what a street is made of */
const strClass = i => { const k = G.str[i]; return k >= 3 ? 0 : k === 2 ? 1 : 2; };
/* which surface belongs here in this age: 1 mud, 4 gravel, 2 stone, 5 footpath */
function roadKind(i, t) { if (G.terr[i] === T.RIVER) return 3; const q = STY[t.race], c = strClass(i), era = t.era || 0; if (era >= q.stone[c]) return 2; if (era >= q.gravel[c]) return 4; return c === 2 ? 5 : 1; }
/* the pave list for the builders: bridges first, then from the square outwards */
function planPave(t) {
  if (!t.pl) planTown(t); const W = G.W; t.pave = t.pave.filter(i => G.terr[i] === T.RIVER ? G.road[i] !== 3 && crossing(i) : !G.bld[i] && G.road[i] && G.road[i] !== roadKind(i, t)); if (t.pave.length > 12) return; const C = [];
  for (const i of t.pl.str) { const x = i % W, y = (i / W) | 0, dd = Math.sqrt(dist2(x, y, t.x, t.y)); if (G.terr[i] === T.RIVER) { if (G.road[i] !== 3 && !t.pave.includes(i)) { const z = crossing(i); if (z) C.push([dd - 60, i, z]); } continue; } if (G.bld[i] || !G.road[i] || t.stone < 14 || t.pave.includes(i)) continue; const k = roadKind(i, t); if (k !== G.road[i] && (k === 4 || k === 2) && G.road[i] !== 2) C.push([dd + strClass(i) * 9, i, null]); }
  C.sort((a, b) => a[0] - b[0]); for (const c of C.slice(0, 12)) if (!c[2]) t.pave.push(c[1]); else for (const j of c[2]) if (G.road[j] !== 3 && !t.pave.includes(j)) t.pave.push(j);
}
/* feet: streets wear quickly, the grass beside them hardly */
function treadOn(i) {
  if (G.bld[i]) return; const r = G.road[i]; if (r >= 2) return; const w = G.wear[i], k = G.str ? G.str[i] : 0; if (k) { if (w < 250) { G.wear[i] = Math.min(255, w + 5); if ((w & 15) > 9) G.dirtyB = true; } if (w > 150 && !r && G.terr[i] !== T.RIVER) { const o = S.tById.get(G.own[i]); if (!(k === 4 && o && o.race === RACE_ELF)) setRoad(i, k === 1 ? 5 : 1); } return; }
  if (rnd() > 0.5) return; if (G.own[i]) { if (w < 96) G.wear[i] = w + 1; return; } if (w < 250) { G.wear[i] = w + 3; if ((w & 15) > 12) G.dirtyB = true; if (w > 150 && !r && G.terr[i] !== T.RIVER && !(isTree(G.feat[i]) && G.grow[i] > 120)) setRoad(i, 1); }
}

/* ------------------------------------------------------------------ roads from village to village */
function planWays(r) {
  if (!S.ways) S.ways = []; const ts = townsOf(r); if (!ts.length) return; const cap = S.tById.get(r.cap) || ts[0], has2 = (a, b) => S.ways.some(w => (w.a === a.id && w.b === b.id) || (w.a === b.id && w.b === a.id));
  if (S.ways.length < 260) { // the village that is not connected yet and lies nearest to one that is
    const on = new Set([cap.id]); for (let go = true; go;) { go = false; for (const w of S.ways) if (on.has(w.a) !== on.has(w.b)) { on.add(w.a); on.add(w.b); go = true; } } let best = null, bd = 118 * 118; for (const t of ts) if (!on.has(t.id) && t.people.length > 5) for (const o of ts) if (on.has(o.id)) { const d = dist2(t.x, t.y, o.x, o.y); if (d < bd) { bd = d; best = [t, o]; } } if (!best && chance(0.12)) for (const t of ts) for (const id of t.partners || []) { const o = S.tById.get(id && id.id ? id.id : id); if (o && o.realm !== t.realm && !has2(t, o) && t.people.length > 14 && o.people.length > 14) { const d = dist2(t.x, t.y, o.x, o.y); if (d < bd) { bd = d; best = [t, o]; } } }
    if (best && !best[0].noroad) { const [a, b] = best, p = findPath(a.x, a.y, b.x, b.y, 26000, 1); if (p && p.length && dist2(p[p.length - 1] % G.W, (p[p.length - 1] / G.W) | 0, b.x, b.y) < 16 && !wetTooLong(p)) { S.ways.push({ a: a.id, b: b.id, p, k: 0 }); for (const t of [a, b]) { if (!t.pl) planTown(t); for (const i of p) if (!G.bld[i] && dist2(i % G.W, (i / G.W) | 0, t.x, t.y) < 150 && !t.pl.str.includes(i)) t.pl.str.push(i); } for (const i of p) if (!G.bld[i] && G.str[i] < 2) { G.str[i] = 2; calcCost(i); } addLog('hand', `${a.name} en ${b.name} leggen een weg aan`, (a.x + b.x) >> 1, (a.y + b.y) >> 1, 1); } else best[0].noroad = 1; }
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
{ const f = faithDay; faithDay = function () { f(); waysDay(); const d = dayNow(); for (const r of S.realms.slice()) if (r.alive && (d + r.id) % 3 === 0) planWays(r); }; }
