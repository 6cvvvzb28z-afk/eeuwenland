'use strict';
/* A town becomes a city: closed blocks of row houses along slightly bending streets, gardens behind the houses, a market with the church and the hall.
   The village that came first keeps the streets of 43_plan.js. When the town gets its city rights a plan is drawn around the old heart; block after block is
   opened, from the market outwards, and one by one the old houses make way for houses in a row.
   Humans, dwarves and the small ones build in rows. Elves and orcs build in rings: houses around a court with a great tree or a fire, all doors look inwards,
   a tower on every corner and one gate in the south.
   t.pl.c = { s: seed of the plan, q: half the width of the market, y: row of the market street, r: 1 rows, 2 rings, d: 0 bends, 1 straight, 2 bends more, o: [the blocks that are opened], t: when it began }.
   cityOf(t) works out the plan itself from these few numbers (it is not saved): the course of the streets, the blocks and the lots of 2 x 2 tiles.
   A house on a lot has b.ry: v = front to the south, a = seen from behind (its door is on the street in the north), w and o = door on the west or the east,
   l and r = the corner houses of a front row, n and t = the towers of a ring with their door on the north or the south. G.str 8 = garden inside a block: nobody builds or walks there. */

const CITYRACE = [1, 2, 1, 2, 1], CITYBEND = [0, 1, 1, 1, 2], CITYPOP = [58, 46, 52, 56, 50];      /* 1 = rows, 2 = rings; the pictures come from js/54_city.js */
const CBK = 4;                                    /* rows of blocks on either side of the market */

/* ------------------------------------------------------------------ the course of the streets */
function cityLines(t, s, q, y0) {
  const h = k => hash2(s * 13 + k * 7, 977 + k * 5), c0 = t.pl && t.pl.c, bd = c0 ? c0.d : CITYBEND[t.race], dw = bd === 1, ring = (c0 ? c0.r || 1 : CITYRACE[t.race]) === 2, CBH = ring ? 10 : 8, f0 = h(1) * 6.28, A = dw ? 0 : bd === 2 ? 1.7 + h(2) * 0.9 : 1.1 + h(2) * 0.9, cx = t.x;
  const ease = x => smooth(q + 1, q + 9, Math.abs(x)), top = [];                                                           /* the market lies flat, further away the streets begin to bend */
  const real = (k, x) => y0 + k * CBH + (dw ? 0 : ease(x) * A * Math.sin(x / 10.5 + f0) + (k ? 0.85 : ease(x) * 0.7) * Math.sin(x / 5.8 + h(20 + k) * 6.28));
  const at = (k, x) => { const m = top[k + CBK] || (top[k + CBK] = new Map()); let v = m.get(x); if (v === undefined) m.set(x, v = Math.round(real(k, x + 0.5))); return v; };
  return { cx, y0, s, q, h, real, at, ring };          /* at(k, x) = the upper of the two tile rows of street k, x measured from the heart */
}
/* the blocks of one row, between street k and street k + 1: [first column, last column, number]. Column -1 and 0 are the main street from north to south */
function cityLanes(L, k) {
  const o = [], w = n => L.ring ? 10 + 2 * ((L.h(100 + k * 31 + n) * 2) | 0) : 8 + 2 * ((L.h(100 + k * 31 + n) * 3) | 0), g = L.ring ? 2 : 1;
  if (!k) { let a = L.q + 2, b = -L.q - 3; for (let n = 1; a < 34; n++) { const c = w(n); o.push([a, a + c - 1, n]); a += c + g; } for (let n = 1; b > -36; n++) { const c = w(-n); o.push([b - c + 1, b, -n]); b -= c + g; } }
  else { let a = 1, b = -2; for (let n = 1; a < 34; n++) { const c = w(n); o.push([a, a + c - 1, n]); a += c + g; } for (let n = 1; b > -36; n++) { const c = w(-n); o.push([b - c + 1, b, -n]); b -= c + g; } }
  return o;
}
/* the whole plan; the same three numbers always give the same city */
function cityPlan(t, s, q, y0) {
  const L = cityLines(t, s, q, y0), cx = t.x, W = G.W, blk = [], C = { L, blk, q, y0, byKey: new Map() };
  const lots = (b, x, y, d, k) => b.lots.push({ x: cx + x, y, d, d2: k });
  for (let k = -CBK; k < CBK; k++) for (const [x0, x1, n] of cityLanes(L, k)) {
    const b = { k, n, x0: cx + x0, x1: cx + x1, key: k + '_' + n, lots: [], yard: [] }, last = x1 - 1; if (L.ring) { ringBlock(t, L, b, x0, x1, lots); blk.push(b); C.byKey.set(b.key, b); continue; }
    for (let x = x0; x < x1; x += 2) { const y = Math.max(L.at(k, x), L.at(k, x + 1)) + 2, z = Math.min(L.at(k + 1, x), L.at(k + 1, x + 1)) - 2; if (z - y < 2) continue;
      lots(b, x, y, x === x0 ? 'w' : x === last ? 'o' : 'a', 0); lots(b, x, z, x === x0 ? 'l' : x === last ? 'r' : 'v', 2); if (x === x0 || x === last) for (let m = y + 2; m + 2 <= z; m += 2) lots(b, x, m, x === x0 ? 'w' : 'o', 1);
      for (let u = x; u < x + 2; u++) for (let m = y + 2; m < z; m++) b.yard.push(m * W + cx + u); }
    const taken = new Set(); for (const l of b.lots) for (const i of [0, 1, W, W + 1]) taken.add(l.y * W + l.x + i); b.yard = b.yard.filter(i => !taken.has(i));
    const mx = cx + (x0 + x1 + 1) / 2, my = L.at(k, (x0 + x1) >> 1) + 5; b.pr = Math.hypot(mx - cx, (my - y0 - 3) * 1.15) + (L.h(300 + k * 17 + n) - 0.5) * 2.5; blk.push(b); C.byKey.set(b.key, b);
  }
  /* the row of houses along the south side of the market, left and right of the main street */
  for (const e of [-1, 1]) { const x0 = e < 0 ? -1 - q : 1, x1 = x0 + q - 1, b = { k: 0, n: 0, x0: cx + x0, x1: cx + x1, key: e < 0 ? 'mw' : 'mo', lots: [], yard: [], pr: 3 + e * 0.1 }; for (let x = x0; x < x1; x += 2) lots(b, x, Math.min(L.at(1, x), L.at(1, x + 1)) - 2, x === x0 ? 'l' : x === x1 - 1 ? 'r' : 'v', 2); blk.push(b); C.byKey.set(b.key, b); }
  blk.sort((a, b) => a.pr - b.pr); return C;
}
/* one ring: towers on the corners, fronts in the north, backs in the south with the gate between them, side houses left and right. What stands in the middle of the court is closed off like a garden */
function ringBlock(t, L, b, x0, x1, lots) {
  const W = G.W, cx = t.x, y = L.at(b.k, x0) + 2, n = x1 - x0 - 3, G0 = t.pl && t.pl.c && t.pl.c.g, g = G0 && G0[b.key] !== undefined ? G0[b.key] : 2 * (n >> 2), last = x1 - 1, elf = t.race !== RACE_ORC; b.ring = 1; b.y = y; b.w = n;
  for (const [x, v, d] of [[x0, 0, 'n'], [last, 0, 'n'], [x0, 6, 't'], [last, 6, 't'], [x0, 2, 'o'], [x0, 4, 'o'], [last, 2, 'w'], [last, 4, 'w']]) lots(b, x, y + v, d, 1);
  for (let x = 0; x < n; x += 2) { lots(b, x0 + 2 + x, y, 'v', 1); if (x !== g) lots(b, x0 + 2 + x, y + 6, 'a', 1); }
  b.gate = cx + x0 + 2 + g; b.court = []; for (let v = 0; v < 4; v++) for (let u = 0; u < n; u++) b.court.push((y + 2 + v) * W + cx + x0 + 2 + u); b.court.push((y + 6) * W + b.gate, (y + 7) * W + b.gate);
  b.mid = [cx + x0 + 2 + (n >> 1), y + 4]; b.yard = elf ? [b.mid[1] * W + b.mid[0]] : [b.mid[1] * W + b.mid[0], b.mid[1] * W + b.mid[0] - 1]; b.yard.push((y + 6) * W + b.gate + 1, (y + 7) * W + b.gate + 1); const no = new Set(b.yard); b.court = b.court.filter(i => !no.has(i));
  b.pr = Math.hypot((x0 + x1 + 1) / 2, (y + 4 - L.y0 - 4) * 1.1) + (L.h(300 + b.k * 17 + b.n) - 0.5) * 2.5;
}
/* all street tiles around one block: [tile, kind, far]. far = the half of a street on the other side: it is only laid when there are houses on that side too, so the city ends in a lane and not in an empty road */
function cityStreets(t, C, b) {
  const L = C.L, W = G.W, o = [], cx = t.x, a = b.x0 - cx - 1, z = b.x1 - cx + 1, add = (x, y, kind, far) => o.push([y * W + cx + x, kind, kind < 3 && far ? 1 : 0]);
  for (const k of [b.k, b.k + 1]) for (let x = a; x <= z; x++) for (let y = 0; y < 2; y++) add(x, L.at(k, x) + y, k ? 2 : 3, k === b.k ? !y : y);
  for (const x of [a, z]) { const main = x === -1 || x === 0, from = L.at(b.k, x), to = L.at(b.k + 1, x) + 1; for (let y = from; y <= to; y++) { add(x, y, main ? 3 : 2, y === from || y === to); if (main) add(x === -1 ? 0 : -1, y, 3); } }
  if (b.court) for (const i of b.court) o.push([i, 4, 0, 'c']); return o;
}
function cityMarket(t, C) { const o = [], L = C.L, W = G.W; for (let x = -1 - C.q; x <= C.q; x++) { const y1 = Math.min(L.at(1, x), L.at(1, x + 1), L.at(1, x - 1)) - 3; for (let y = L.at(0, x); y <= y1; y++) o.push(y * W + t.x + x); } return o; }

/* ------------------------------------------------------------------ the plan on the real land */
/* these stand where they stand; everything else can move to a better place */
const STAYS = { hall: 1, temple: 1, wonder: 1, port: 1, mine: 1, mill: 1, fish: 1, stal: 1, fire: 1, field: 1, pakhuis: 1, vismarkt: 1, helling: 1 };
const inRow = { house: 1, inn: 1, school: 1, smith: 1 };
const cityOn = t => !!(t.pl && t.pl.c);
const yards0 = yards;                             /* the yards of 43_plan.js without the gardens and lots of the cities */
function cityOf(t) {
  const P = t.pl, c = P.c, K = P._c; if (K && K.id === c.s + '_' + c.q + '_' + c.y && K.no === c.o.length) return K; const C = cityPlan(t, c.s, c.q, c.y); C.id = c.s + '_' + c.q + '_' + c.y; C.no = c.o.length; C.open = c.o.map(k => C.byKey.get(k)).filter(Boolean);
  /* what belongs to the opened part: s street, m market, l lot, y garden */
  const A = C.area = new Map(); C.lotAt = new Map(); for (const i of cityMarket(t, C)) A.set(i, 'm'); C.str = new Map(); for (const b of C.open) for (const [i, k, far, c] of cityStreets(t, C, b)) { if (far || A.get(i) === 'm') continue; A.set(i, c || 's'); if ((C.str.get(i) || 0) < k) C.str.set(i, k); }
  for (const b of C.open) { b.green = b.yard.slice(); for (const i of b.yard) if (!A.has(i)) A.set(i, 'y'); for (const l of b.lots) { l.b = b; C.lotAt.set(l.y * G.W + l.x, l); const z = lotState(t, l); for (const d of [0, 1, G.W, G.W + 1]) { const i = l.y * G.W + l.x + d; if (z) A.set(i, 'l'); else if (!A.has(i)) { A.set(i, 'y'); b.green.push(i); } } } } for (const i of c.p || []) A.set(i, 'p'); if (c.p) { const no = new Set(c.p); for (const b of C.open) { b.green = b.green.filter(i => !no.has(i)); for (const l of b.lots) for (const d of [0, 1, G.W, G.W + 1]) if (no.has(l.y * G.W + l.x + d)) l.no = 1; } } _cpv = null; return P._c = C;
}
/* the tiles of all city streets and markets: they are paved from house to house (roadWide in 67_stad.js) */
let _cpv = null;
function cityPaved(i) { if (!_cpv || _cpv.s !== S) { _cpv = new Set(); _cpv.s = S; for (const t of S.towns) if (cityOn(t)) { cityOf(t); break; } const N = new Set(); N.s = S; for (const t of S.towns) if (cityOn(t)) for (const [j, k] of cityOf(t).area) if (k === 'm' || t.race !== RACE_ELF && (k === 's' || k === 'c')) N.add(j); _cpv = N; } return _cpv.has(i); }
/* 0 = not possible, 1 = free, 2 = something old still stands here, 3 = the right house stands here */
function lotState(t, l) {
  if (l.no) return 0; const g = G, W = g.W, reg = regOf(t); if (l.x < 3 || l.y < 4 || l.x > W - 6 || l.y > g.H - 8) return 0; const ys = yards0(), at = l.y * W + l.x, B0 = g.bld[at] && S.bById.get(g.bld[at]); if (B0 && B0.x === l.x && B0.y === l.y && B0.w === 2 && B0.h === 2 && B0.town === t.id && inRow[B0.type]) return 3; let st = 1;
  if (S.polder && (polderLand(at) || polderLand(at + W + 1))) return 0; for (const d of [0, 1, W, W + 1]) { const i = at + d, b = g.bld[i], z = g.str[i], f = g.feat[i]; if (!TERR[g.terr[i]].build || g.region[i] !== reg || g.pit[i] || g.own[i] && g.own[i] !== t.id || z >= 5 && z <= 7 || g.road[i] === 3 || f === F.IRON || f === F.GOLD || f === F.GRAVE || g.kad && g.kad[i]) return 0; if (b) { const B = S.bById.get(b); if (!B || B.town !== t.id || STAYS[B.type] && B.type !== 'field') return 0; if (B.type !== 'field') st = 2; } else if (ys.has(i)) return 0; }
  for (let y = -1; y < 3; y++) for (let x = -1; x < 3; x++) { const z = g.str[at + x + y * W]; if (z === 5 || z === 7) return 0; }                       /* one tile stays free along the wall, for the guards */
  return rough(l.x, l.y, 2, 3) > 12 ? 0 : st;
}
/* the tiles in front of the door of a lot */
const lotDoors = l => { const W = G.W, i = l.y * W + l.x; return l.d === 'a' ? [i - W + 1, i - W] : l.d === 'w' ? [i + W - 1, i - 1] : l.d === 'o' ? [i + W + 2, i + 2] : [i + 2 * W + 1, i + 2 * W]; };
const wayT = i => { const g = G, z = g.str[i]; return (z >= 1 && z < 5 || z === 6 || g.road[i] > 0 || quayT(i)) && g.cost[i] > 0; };
/* all street tiles that hang together with the market */
function cityReach(t) { const W = G.W, C = cityOf(t), on = new Set(), Q = []; for (const [i, k] of C.area) if (k === 'm' && wayT(i)) { on.add(i); Q.push(i); } while (Q.length) { const i = Q.pop(); for (let k = 0; k < 8; k++) { const j = i + DIR8[k][0] + DIR8[k][1] * W; if (j < 0 || j >= G.N || on.has(j) || !wayT(j) || Math.abs(j % W - t.x) > 46 || Math.abs(((j / W) | 0) - t.y) > 46) continue; on.add(j); Q.push(j); } } return C.on = on; }

/* lay the streets: old streets of the same town become part of them, trees and fields make way. Says how many tiles have to wait for an old building */
function cityStamp(t, now) {
  const P = t.pl, C = cityOf(t), g = G, W = g.W, reg = regOf(t), ys = yards0(); let wait = 0; const put = (i, kind) => {
    const z = g.str[i], te = g.terr[i]; if (z >= 5 && z <= 7 || g.kad && g.kad[i]) return; if (isWater(te) ? te !== T.RIVER || kind < 3 || bridgeDir(i) < 0 : !TERR[te].cost || g.region[i] !== reg || g.pit[i]) return; if (ys.has(i) && !g.bld[i]) return; const B = g.bld[i] && S.bById.get(g.bld[i]);
    if (B && B.type !== 'fire') { if (B.type === 'field') removeBuilding(B, false, true); else { if (!STAYS[B.type] && BT[B.type].w > 1) wait++; return; } } if (z !== kind) { g.str[i] = kind; strSet(P).has(i) || addStr(P, i); } else if (!strSet(P).has(i)) addStr(P, i);
    if (isWater(te)) { calcCost(i); return; } if (g.feat[i]) { if (isTree(g.feat[i]) && !now) give(t, 'wood', 1.5); setFeat(i, 0, 0); } if (greenT(i, t)) { if (g.road[i] && g.road[i] !== 3) setRoad(i, 0); g.wear[i] = Math.min(g.wear[i], 40); } else if (now) { const r = roadKind(i, t); g.wear[i] = 215; if (r !== WALLWORK && r !== MOATWORK) setRoad(i, r); } else if (!g.road[i]) (P.todo || (P.todo = [])).push(i); calcCost(i); };
  for (const [i, k] of C.area) if (k === 'm') put(i, 4); for (const [i, k] of C.str) put(i, k);
  /* old streets that now run through gardens and houses disappear */
  let gone = 0; const S0 = strSet(P); for (const [i, k] of C.area) if ((k === 'l' || k === 'y') && g.str[i] >= 1 && g.str[i] <= 4) { g.str[i] = 0; if (g.road[i] && g.road[i] !== 3) setRoad(i, 0); g.wear[i] = 40; S0.delete(i); gone++; calcCost(i); } if (gone) { P.str = P.str.filter(i => S0.has(i)); P._s = new Set(P.str); }
  if (P.todo) P.todo = P.todo.filter(i => g.str[i] && g.str[i] < 5); _ya = null; return wait;
}
/* streets, roads and gates that were cut off get a new way to the market */
function cityLinks(t, now) {
  const g = G, W = g.W, P = t.pl; let on = cityReach(t), n = 0; const seen = new Set(), starts = []; for (const q of gatesOf(t)) if (wayT(q.in)) starts.push(q.in);
  for (const i of P.str) if (g.str[i] >= 1 && g.str[i] < 5 && !on.has(i) && wayT(i)) starts.push(i); for (const w of S.ways || []) if (w.a === t.id || w.b === t.id) for (const i of w.p) if (g.road[i] && g.cost[i] && !on.has(i) && Math.abs(i % W - t.x) < 40 && Math.abs(((i / W) | 0) - t.y) < 40) starts.push(i);
  for (const i of starts) {
    if (on.has(i) || seen.has(i) || n > 24) continue; const comp = [], Q = [i]; seen.add(i); while (Q.length) { const a = Q.pop(); comp.push(a); if (comp.length > 900) break; for (let k = 0; k < 8; k++) { const j = a + DIR8[k][0] + DIR8[k][1] * W; if (seen.has(j) || on.has(j) || !wayT(j)) continue; seen.add(j); Q.push(j); } }
    if (comp.length < 4 && g.str[i] !== 6) continue; let b = -1, bd = 1e9; for (const j of comp) { const d = heartD(t, j % W, (j / W) | 0); if (d < bd) { bd = d; b = j; } } if (bd > 44) continue; const w = streetWay(b % W, (b / W) | 0, t.x, t.y, { room: 12, max: 4000, wet: 9, trees: 0.4, field: 2, court: 1, goal: j => on.has(j) }); if (!w || w.length > 34 || wetTooLong(w)) continue;
    for (const j of w) { if (g.str[j] >= 5 && g.str[j] <= 7) continue; if (fieldT(j)) removeBuilding(S.bById.get(g.bld[j]), false, true); if (g.bld[j]) continue; if (g.str[j] < 2 || g.str[j] === 8) g.str[j] = 2; addStr(P, j); if (g.feat[j]) setFeat(j, 0, 0); if (g.terr[j] !== T.RIVER) { if (now) { g.wear[j] = 215; setRoad(j, roadKind(j, t)); } else if (!g.road[j]) (P.todo || (P.todo = [])).push(j); } calcCost(j); } n++; on = cityReach(t);
  } return n;
}
/* the gate of a ring must lead somewhere: the place nearest to the middle that is not shut off by a church, a mill or the water. Null when there is none */
function ringGate(t, b) {
  const g = G, W = g.W, x0 = b.x0 + 2, n = b.w, m = 2 * (n >> 2), C = []; for (let k = 0; k < n; k += 2) C.push(k); C.sort((p, q) => Math.abs(p - m) - Math.abs(q - m));
  const open = i => { const B = g.bld[i] && S.bById.get(g.bld[i]); return TERR[g.terr[i]].cost > 0 && !isWater(g.terr[i]) && !g.pit[i] && !(g.str[i] >= 5 && g.str[i] <= 7) && !(B && STAYS[B.type] && B.type !== 'field' && B.type !== 'fire'); };
  for (const k of C) { const i = (b.y + 5) * W + x0 + k; if (open(i) && open(i + W) && open(i + 2 * W) && open(i + 3 * W)) return k; } return null;
}
/* open the next block: the nearest one that has room enough and touches what is there. Within the wall first */
function cityOpen(t, now) {
  const c = t.pl.c, C = cityOf(t), walled = t.wall && t.wall.n * 2 > t.wall.i.length; let best = null, bs = 1e9, far0 = 0; for (const b of C.open) far0 = Math.max(far0, b.pr);       /* over a wall or a stream the city goes on, but only when there is no room left beside it */
  for (const b of C.blk) { if (c.o.includes(b.key) || c.x && c.x.includes(b.key)) continue; let jump = 0, n = 0, on = 0; for (const l of b.lots) if (lotState(t, l)) { n++; if (walled && !inWall(t, l.x, l.y)) on++; } if (n < Math.min(b.ring ? 7 : 4, b.lots.length)) continue; if (c.o.length) { let near = 0; for (const [i] of cityStreets(t, C, b)) if (C.area.has(i)) { near = 1; break; } if (!near) { if (b.pr > far0 + 15) continue; jump = 28; } } const s = b.pr + jump + (n < b.lots.length * 0.5 ? 5 : 0) + (on * 2 > n ? 60 : 0); if (s < bs) { bs = s; best = b; } }
  if (best && best.ring) { const k = ringGate(t, best); if (k === null) { (c.x || (c.x = [])).push(best.key); return cityOpen(t, now); } (c.g || (c.g = {}))[best.key] = k; }
  if (!best || best.pr > 42) return null; c.o.push(best.key); t.pl._c = null; cityStamp(t, now);
  /* the new streets have to hang together with the market. If they do not, a way is made, if need be through a new gate; if that fails too, this block is left alone for now */
  if (c.o.length > 1 && !cityTouch(t, best.key)) { cityGates(t); cityLinks(t, now); if (!cityTouch(t, best.key)) { c.o.pop(); (c.x || (c.x = [])).push(best.key); t.pl._c = null; return cityOpen(t, now); } } return best;
}
function cityTouch(t, key) { const on = cityReach(t), b = cityOf(t).byKey.get(key); return b.lots.some(l => lotState(t, l) && lotDoors(l).some(i => on.has(i))); }
/* a free lot for this kind of building, best first */
function cityLot(t, type, dry) {
  const C = cityOf(t), on = C.on || cityReach(t), house = type === 'house'; let best = null, bs = 1e9, free = 0; const same = house ? null : t.blds.filter(b => b.type === type);
  for (const b of C.open) for (const l of b.lots) { if (lotState(t, l) !== 1 || !lotDoors(l).some(i => on.has(i))) continue; free++; let s = b.pr + (2 - l.d2) * 1.2 + Math.abs(l.x + 1 - t.x) * 0.12 + hash2(l.x, l.y) * 0.8; if (!house) { if (l.d === 'a' || l.d === 'w' || l.d === 'o' || l.d === 'n') continue; s = Math.abs(heartD(t, l.x + 1, l.y + 2) - (type === 'inn' ? 7 : type === 'school' ? 9 : 13)) + (l.d === 'l' || l.d === 'r' ? -2 : 0); for (const q of same) s += Math.max(0, 14 - dist(q.x, q.y, l.x, l.y)); } if (s < bs) { bs = s; best = l; } }
  C.free = free; return best;
}

/* ------------------------------------------------------------------ city rights */
const cityWish = t => !!CITYRACE[t.race] && !!t.pl && t.pl.v === 2 && (t.era || 0) >= 2 && t.people.length >= CITYPOP[t.race] && !t.siege;
/* try a number of plans and take the one that suits the land and what stands there: the church, the castle, the wall */
function cityStart(t) {
  const P = t.pl, g = G, W = g.W, hall = t.blds.find(b => b.type === 'hall'), pop = t.people.length, q = pop > 130 ? 6 : 4, c = P.c = { s: 0, q, y: 0, r: CITYRACE[t.race], d: CITYBEND[t.race], o: [], t: S.time }; const R = (c.r === 2 ? 13 : 9) + Math.sqrt(pop) * 1.1, near0 = Math.abs((hall ? hall.y + hall.h : -99) - t.y) < 5, church = t.blds.find(b => b.type === 'temple' && b.y + b.h > t.y - 7 && b.y + b.h < t.y + 3), hy = near0 ? hall.y + hall.h : -9, ky = church ? church.y + church.h : -9, ys = [...new Set([...(near0 ? [hy] : []), ...(church ? [ky] : []), t.y - 2, t.y - 3, t.y - 1])]; let best = null, bs = -1e9;
  for (let k = 0; k < 54; k++) {
    const y0 = ys[k % ys.length], sd = ((hash2(t.id * 7 + k, 91) * 9000) | 0) + 1, C = cityPlan(t, sd, q, y0); let v = -k * 0.01 + (y0 === hy ? 9 : 0) + (y0 === ky ? 7 : 0); const st = new Map(); for (const b of C.blk) { if (b.pr > R) break; let n = 0; for (const l of b.lots) { const z = lotState(t, l); if (z) n++; } v += n - (n < b.lots.length * 0.6 ? 2 : 0); for (const [i, kd] of cityStreets(t, C, b)) st.set(i, kd); }
    for (const [i, kd] of st) { const B = g.bld[i] && S.bById.get(g.bld[i]); if (B && STAYS[B.type] && B.type !== 'field' && B.type !== 'fire') v -= kd === 3 ? 6 : 4; if (g.str[i] === 6) v += 3; }
    if (v > bs) { bs = v; best = [sd, y0]; }
  }
  c.s = best[0]; c.y = best[1]; P._c = null; P._q = P._ln = null; return c;
}
/* buildings that stand in the way of the plan, the most troublesome first */
function cityOld(t) {
  const C = cityOf(t), W = G.W, o = []; for (const b of t.blds) { if (STAYS[b.type] || b.up && b.prog < 1) continue; const l = C.lotAt.get(b.y * W + b.x); if (l && b.w === 2 && b.h === 2 && inRow[b.type]) continue; let s = 0; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const k = C.area.get((b.y + y) * W + b.x + x); if (k) s = Math.max(s, k === 's' || k === 'c' ? 3 : k === 'l' ? 2 : k === 'm' ? (b.w === 1 || b.type === 'market' ? 0 : 3) : 1); } if (b.type === 'market' && s < 3 || b.w === 1 && s < 2) continue; if (s) o.push([s * 30 - heartD(t, b.x, b.y), b]); } return o.sort((a, b) => b[0] - a[0]).map(q => q[1]);
}
/* pick a building up and put it down somewhere else, with everybody who lives in it */
function cityMove(b, x, y) {
  const g = G, W = g.W; for (let v = 0; v < b.h; v++) for (let u = 0; u < b.w; u++) { const i = (b.y + v) * W + b.x + u; if (g.bld[i] === b.id) g.bld[i] = 0; calcCost(i); } b.x = x; b.y = y; stepAside(b); for (let v = 0; v < b.h; v++) for (let u = 0; u < b.w; u++) { const i = (y + v) * W + x + u; const F0 = g.bld[i] && S.bById.get(g.bld[i]); if (F0 && F0 !== b && F0.type === 'field') removeBuilding(F0, false, true); g.bld[i] = b.id; if (g.feat[i]) setFeat(i, 0, 0); g.wear[i] = 0; if (g.road[i] && g.road[i] !== 3) setRoad(i, 0); calcCost(i); } g.dirtyB = true; const t = S.tById.get(b.town); if (t) t._i = null;
}
/* a place on the market for a well, a statue or a shrine, out of the way of the traffic */
function citySpot(t) {
  const C = cityOf(t), g = G, W = g.W, L = C.L, solid = t.blds.filter(b => BT[b.type].solid || b.type === 'fire'); let best = -1, bs = 1e9; for (const i of cityMarket(t, C)) { const x = i % W, y = (i / W) | 0, X = x - t.x; if (g.bld[i] || !g.cost[i] || isWater(g.terr[i]) || X > -3 && X < 2 || y < L.at(0, X) + 2) continue; let s = hash2(x, y) * 2 + Math.abs(Math.abs(X) - C.q * 0.7) * 0.5, n = 0; for (let k = 0; k < 8; k++) if (g.str[i + DIR8[k][0] + DIR8[k][1] * W] !== 4) n++; s += n * 0.6; for (const b of solid) { const d = Math.max(Math.abs(b.x + b.w / 2 - x - 0.5) - b.w / 2, Math.abs(b.y + b.h / 2 - y - 0.5) - b.h / 2); if (d < 1.5) s += 9; else if (d < 3) s += 2; } if (s < bs) { bs = s; best = i; } } return bs < 9 ? best : -1;
}
/* old streets outside the blocks stay only as long as they lead somewhere: from a door, a gate or a road to the city */
function cityPrune(t) {
  const P = t.pl, C = cityOf(t), g = G, W = g.W, S0 = strSet(P), on = cityReach(t), from = new Map(), Q = [], keep = new Set(); for (const [i, k] of C.area) if ((k === 's' || k === 'm') && on.has(i)) { from.set(i, -1); Q.push(i); }
  for (let z = 0; z < Q.length; z++) { const i = Q[z]; for (let k = 0; k < 8; k++) { const j = i + DIR8[k][0] + DIR8[k][1] * W; if (from.has(j) || !on.has(j)) continue; from.set(j, i); Q.push(j); } }
  const mark = (x, y, r) => { let b = -1, bd = 1e9; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const j = (y + v) * W + x + u, d = u * u + v * v; if (from.has(j) && d < bd) { bd = d; b = j; } } for (let i = b, n = 0; i >= 0 && n < 400; i = from.get(i), n++) keep.add(i); };
  for (const b of t.blds) { if (b.type === 'field' || b.ry) continue; const [x, y] = doorOf(b); mark(x, y, 4); } for (const q2 of gatesOf(t)) { mark(q2.in % W, (q2.in / W) | 0, 1); mark(q2.out % W, (q2.out / W) | 0, 2); } for (const w of S.ways || []) if (w.a === t.id || w.b === t.id) for (const i of w.p) { keep.add(i); if (from.has(i)) { mark(i % W, (i / W) | 0, 0); } }
  if (P.gy) mark(P.gy.x + 3, P.gy.y + 4, 4); for (const i of P.ave || []) keep.add(i); let n = 0; for (const i of P.str) { if (keep.has(i) || C.area.has(i) || g.str[i] >= 5 || g.road[i] === 3 || g.terr[i] === T.RIVER) continue; g.str[i] = 0; if (g.road[i]) setRoad(i, 0); g.wear[i] = 60; S0.delete(i); calcCost(i); n++; } if (n) { P.str = P.str.filter(i => S0.has(i)); P._s = new Set(P.str); C.on = null; } return n;
}
/* where a main street runs into the wall there should be a gate */
function cityGates(t) {
  if (!t.wall || t.siege) return; const C = cityOf(t), L = C.L, W = G.W; for (const w of wallsOf(t)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 6; k < 46; k++) {
    const x = t.x + dx * k, y = dx ? L.at(0, dx * k) : t.y + dy * k; if (!inb(x, y)) break; const i = y * W + x, z = G.str[i]; if (isWater(G.terr[i]) && G.road[i] !== 3) break; if (z < 5 || z > 7 || !wallAt(i) || wallAt(i)[2] !== w) continue; if (z === 6) break;
    if (!gatesOf(t).some(q => wallsOf(t)[q.wall] === w && Math.hypot(q.a % W - x, ((q.a / W) | 0) - y) < 9)) openGate(t, x + dx * 5, y + dy * 5, w); break; }
}
const rowMark = (t, b) => { if (b.type !== 'house' || !t.pl.c) return; const C = cityOf(t), l = C.lotAt.get(b.y * G.W + b.x); b.ry = l ? l.d : ''; b.oy = l ? lotShift(C, t, l) : 0; };
/* a street bends more smoothly than the tiles: a small shift in the drawing */
function lotShift(C, t, l) { if (l.d2 === 1) return 0; const x = l.x + 1 - t.x, z = l.d2 === 2 ? C.L.real(l.b.k + 1, x) - l.y - 2 : C.L.real(l.b.k, x) + 2 - l.y; return Math.round(clamp(z, -0.55, 0.55) * 32) / 32; }
/* a smithy or a church that stood there before the city keeps a path from its door, through the gardens, to the nearest street (c.p: those tiles) */
function cityPaths(t) {
  const c = t.pl.c, C = cityOf(t), g = G, W = g.W, A = C.area; let n = 0; for (const b of t.blds) {
    if (!BT[b.type].solid || b.ry || b.w < 2 || b.type === 'port' || b.type === 'wonder') continue; const d = doorY(b) * W + doorX(b), k = A.get(d); if (k !== 'y' && k !== 'l' || g.bld[d]) continue;
    const from = new Map([[d, -1]]), Q = [d]; let end = -1; for (let z = 0; z < Q.length && z < 160 && end < 0; z++) { const i = Q[z]; for (const o of [W, 1, -1, -W]) { const j = i + o, a = A.get(j); if (from.has(j) || j < 0 || j >= g.N || g.bld[j] || !TERR[g.terr[j]].cost || isWater(g.terr[j]) || g.pit[j] || g.str[j] >= 5 && g.str[j] <= 7) continue; from.set(j, i); if (a === 's' || a === 'm' || a === 'c' || !a && !g.str[j] || g.str[j] >= 1 && g.str[j] < 5) { end = j; break; } Q.push(j); } }
    if (end < 0) continue; const L = c.p || (c.p = []); for (let i = from.get(end); i >= 0; i = from.get(i)) { if (!L.includes(i)) L.push(i); A.set(i, 'p'); g.str[i] = 1; addStr(t.pl, i); if (g.feat[i]) setFeat(i, 0, 0); g.wear[i] = 215; if (!g.road[i]) setRoad(i, 5); calcCost(i); n++; }
  } return n;
}
/* gardens: closed off as soon as no old house stands in the block any more */
function cityYards(t) {
  const C = cityOf(t), g = G, W = g.W, set = new Set(); for (const b of C.open) { let n = 0, old = 0; for (const l of b.lots) { const z = lotState(t, l); if (z === 3) n++; else if (z === 2) old = 1; } for (const i of b.green) { const B = g.bld[i] && S.bById.get(g.bld[i]); if (B && !STAYS[B.type]) old = 1; } if (old || n < Math.min(4, b.lots.length * 0.5)) continue; for (const i of b.green) if (g.bld[i] && !fieldT(i)) continue; else if (!g.str[i] && !isWater(g.terr[i]) && !g.pit[i] && !(g.kad && g.kad[i])) { if (g.bld[i]) removeBuilding(S.bById.get(g.bld[i]), false, true); g.str[i] = 8; if (g.feat[i]) setFeat(i, 0, 0); if (g.road[i] && g.road[i] !== 3) setRoad(i, 0); g.wear[i] = 0; calcCost(i); set.add(i); } }
  if (!set.size) return; const C2 = cityOf(t), out = [...(C2.on || cityReach(t))]; for (const p of S.people) if (!p.inside && set.has((p.y | 0) * W + (p.x | 0))) { let b = -1, bd = 1e9; for (const i of out) { const d = dist2(i % W, (i / W) | 0, p.x, p.y); if (d < bd) { bd = d; b = i; } } if (b >= 0) { p.x = b % W + 0.5; p.y = ((b / W) | 0) + 0.5; p.path = null; } }
}
/* every day in a city: families move into their new house, old houses make way, new blocks are opened */
function cityDay(t) {
  const P = t.pl, c = P.c, pop = t.people.length; for (const b of t.blds.slice()) if (b.vv && b.prog >= 1) { const o = S.bById.get(b.vv); b.vv = 0; if (o && o.town === t.id) { for (const id of o.res.slice()) { const p = S.pById.get(id); if (p && p.home === o.id) { p.home = b.id; b.res.push(id); } } o.res = []; removeBuilding(o, false, true); } }
  if (t.siege) return; for (const b of t.blds) if (b.type === 'house' && !b.ry && b.prog >= 1) rowMark(t, b); if (!c.o.length) { cityOpen(t); return; }
  /* more blocks only when the open ones are not enough for everybody who lives here */
  const all = t.blds.filter(b => b.type === 'house').length; if (cityRoom(t) < Math.max(all, Math.ceil(pop / 3.6)) + 3) cityOpen(t);
  if ((t.day + t.id) % 6 === 0) { cityStamp(t); cityGates(t); cityLinks(t); if ((t.day + t.id) % 24 === 0) cityPrune(t); if (c.x && (t.day + t.id) % 96 === 0) c.x = c.x.filter(k => cityOf(t).byKey.get(k).ring && ringGate(t, cityOf(t).byKey.get(k)) === null); if (cityPaths(t)) t.pl._c = null; cityYards(t); }
  /* old houses make way, a few at a time: the new one is built first, from half the material because the old beams and stones are used again */
  let n = 1 + (pop / 80 | 0) - t.blds.filter(b => b.vv).length; const old = cityOld(t); for (const b of old) {
    if (n <= 0 || t.wood < 20 || t.stone < 12) return; if (t.blds.some(q => q.vv === b.id)) continue; n--;
    if (b.type === 'house') { const l = cityLot(t, 'house'); if (l) { const h = startB(t, 'house', { tier: Math.max(2, b.tier), at: l.y * G.W + l.x }); if (h) { h.vv = b.id; for (const k in h.need) h.need[k] = Math.ceil(h.need[k] * 0.5); h.tot = 0; for (const k in h.need) h.tot += h.need[k]; } } else if (t.beds - bedsIn(b) >= pop || old.length > all * 0.5) { t.beds -= bedsIn(b); removeBuilding(b, false, true); } continue; }
    const z = b.type === 'well' || b.type === 'statue' || b.type === 'shrine' ? citySpot(t) : -1; if (z >= 0) cityMove(b, z % G.W, (z / G.W) | 0); else if (!inRow[b.type] || cityLot(t, b.type)) removeBuilding(b, false, true);                /* the council will build it again in a better place */
  }
}
/* how many houses the open blocks can hold */
function cityRoom(t) { let n = 0; for (const b of cityOf(t).open) for (const l of b.lots) { const z = lotState(t, l); if (z === 1 || z === 2) n++; else if (z === 3) { const B = S.bById.get(G.bld[l.y * G.W + l.x]); if (B && B.type === 'house') n++; } } return n; }
/* the whole town at once: for worlds that were made before there were cities like this */
function cityNow(t) {
  const P = t.pl, W = G.W; P.grown = 1; if (!P.c) cityStart(t); const pop = t.people.length, hs = t.blds.filter(b => b.type === 'house'), want = Math.max(hs.length, Math.ceil(pop / 3.6)); let guard = 0; cityOpen(t, 1); cityReach(t);
  while (cityRoom(t) < want + 3 && guard++ < 24 && cityOpen(t, 1));
  /* first everything that is in the way is taken up, then it is put down in the rows */
  const lift = cityOld(t), inside = new Set(lift), g = G; for (const b of lift) { for (let v = 0; v < b.h; v++) for (let u = 0; u < b.w; u++) { const i = (b.y + v) * W + b.x + u; if (g.bld[i] === b.id) g.bld[i] = 0; calcCost(i); } b.x = b.y = -9; }
  cityStamp(t, 1); cityLinks(t, 1); const put = (b, l) => { b.x = l.x; b.y = l.y; cityMove(b, l.x, l.y); rowMark(t, b); };
  for (const b of lift.filter(b => b.type !== 'house')) { const l = inRow[b.type] && cityLot(t, b.type), z2 = b.type === 'well' || b.type === 'statue' || b.type === 'shrine' ? citySpot(t) : -1; if (l) put(b, l); else if (z2 >= 0) { b.x = z2 % W; b.y = (z2 / W) | 0; cityMove(b, b.x, b.y); } else { b.x = b.y = -9; const k = t.blds.indexOf(b); if (k >= 0) t.blds.splice(k, 1); const z = S.buildings.indexOf(b); if (z >= 0) S.buildings.splice(z, 1); S.bById.delete(b.id); for (const p of S.people) if (p.inside === b.id) p.inside = 0; } }
  for (const b of lift.filter(b => b.type === 'house').sort((a, b) => b.tier - a.tier)) { let l = cityLot(t, 'house'); if (!l) { cityOpen(t, 1); cityReach(t); l = cityLot(t, 'house'); } if (l) { if (b.tier < 2) b.tier = 2; put(b, l); } else { const i = S.buildings.indexOf(b); if (i >= 0) S.buildings.splice(i, 1); S.bById.delete(b.id); const k = t.blds.indexOf(b); if (k >= 0) t.blds.splice(k, 1); for (const p of S.people) { if (p.inside === b.id) p.inside = 0; if (p.home === b.id) p.home = 0; } } }
  for (const b of t.blds) if (b.type === 'house' && !b.ry) { rowMark(t, b); if (b.ry && b.tier < 2) b.tier = 2; }
  for (let n = t.blds.filter(b => b.ry).length; n < want; n++) { const l = cityLot(t, 'house'); if (!l) break; const b = addBuilding('house', l.x, l.y, t, { tier: 2, done: 1 }); rowMark(t, b); }
  t._i = null; cityStamp(t, 1); cityGates(t); cityLinks(t, 1); cityPrune(t); if (cityPaths(t)) t.pl._c = null; cityYards(t); townSize(t); assignHomes(t); G.dirtyB = true;
}

/* ------------------------------------------------------------------ woven into the town plan of 43_plan.js */
/* the gardens inside a block are there to be looked at: G.resv (-8) keeps away whoever picks, fells or plants, and who wants to stand about there stands in the street instead */
{ const f = calcCost; calcCost = function (i) { f(i); if (!G.str) return; if (G.str[i] === 8) { G.cost[i] = 0; G.resv[i] = -8; } else if (G.resv[i] === -8) G.resv[i] = 0; }; }
{ const f = go; go = function (p, x, y, g, gi, near, limit) {
  if (G.str && G.str[y * G.W + x] === 8) { const j = nearestTile(x, y, 9, q => G.road[q] > 0 && G.cost[q] > 0 && !G.bld[q]); if (j < 0) { p.fails++; return false; } x = j % G.W; y = (j / G.W) | 0; } return f(p, x, y, g, gi, near, limit);
}; }
/* a harbour may take lots that nobody has built on yet */
let _lotsFree = 0;
{ const f = havenLand; havenLand = function (t, no) { _lotsFree = 1; try { return f(t, no); } finally { _lotsFree = 0; } }; }
{ const f = yards; let last = null, all = null, ver = ''; yards = function () { const s = f(); if (_lotsFree) return s; let v = ''; for (const t of S.towns) if (cityOn(t)) v += t.id + ':' + t.pl.c.o.length + ' '; if (s === last && v === ver) return all; last = s; ver = v; if (!v) return all = s; all = new Set(s); all.s = S; for (const t of S.towns) if (cityOn(t)) for (const [i, k] of cityOf(t).area) if (k !== 's' && k !== 'm') all.add(i); return all; }; }
/* the market of the elves is paved, their courts stay green; elsewhere only the court of an elf is */
{ const f = greenT; greenT = (i, t) => { if (G.str[i] === 4 && cityOn(t)) { const k = cityOf(t).area.get(i); if (k === 'm') return false; if (k === 'c') return t.race === RACE_ELF; } return f(i, t); }; }
{ const f = shapeOf; shapeOf = function (t) { return cityOn(t) ? [] : f(t); }; }
{ const f = growStreet; growStreet = function (t) { return cityOn(t) ? false : f(t); }; }
{ const f = thinOut; thinOut = function (t, list) { if (!cityOn(t)) f(t, list); }; }
{ const f = planSite; planSite = function (t, type) { if (cityOn(t) && inRow[type]) { cityOf(t); let l = cityLot(t, type); if (!l && type === 'house' && cityOpen(t)) { cityReach(t); l = cityLot(t, type); } if (l) { t.pl.way = null; clearFields(t, l.x, l.y, 2, 2); return l.y * G.W + l.x; } } return f(t, type); }; findSite = planSite; }
{ const f = startB; startB = function (t, type, o) { if (type === 'house' && cityOn(t) && !(o && o.at !== undefined)) o = Object.assign({}, o, { tier: Math.max(2, (o && o.tier) || 0) }); const b = f(t, type, o); if (b && t.pl && t.pl.c && type === 'house') rowMark(t, b); return b; }; }
{ const f = planDay; planDay = function (t) { f(t); if (S.stad === undefined) S.stad = 2; if (cityOn(t)) cityDay(t); else if (!(t.pl && t.pl.c) && (t.day + t.id) % 4 === 0 && cityWish(t)) { cityStart(t); if (!t.pl.c) return; addLog('huis', t.pl.c.r === 2 ? `${t.name} is nu een stad: rond de markt komen hoven, elk om ${t.race === RACE_ELF ? 'een grote boom' : 'een eigen vuur'}` : `${t.name} krijgt stadsrechten: rond de markt worden nieuwe straten uitgezet`, t.x, t.y, BIG(2.6)); t.feast = Math.max(t.feast || 0, DN); } }; }
/* worlds from before: their towns get their new shape at once */
function cityOldWorld() { if (S.stad > 1) return 0; S.stad = 2; let n = 0; for (const t of S.towns) if (cityWish(t) && !t.pl.c) { try { cityNow(t); n++; } catch (e) { console.warn('stad', t.name, e); } } if (n) { RT.clear(); RTV++; for (const t of S.towns) t.spots = meetingSpots(t); } return n; }
/* the box around the blocks in which people live, for the wall */
function cityBox(t) { const C = cityOf(t), o = [1e9, 1e9, 0, 0]; for (const b of C.open) { let n = 0; for (const l of b.lots) if (lotState(t, l) === 3) n++; if (n < 3) continue; for (const l of b.lots) if (lotState(t, l)) { o[0] = Math.min(o[0], l.x - 2); o[1] = Math.min(o[1], l.y - 2); o[2] = Math.max(o[2], l.x + 3); o[3] = Math.max(o[3], l.y + 3); } } return o; }
