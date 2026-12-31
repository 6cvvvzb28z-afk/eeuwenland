'use strict';
/* Forts and castles, far from the towns, where it matters who is the master: at a bridge, in a mountain pass, on the border, at the mouth of a river.
   A town sends a handful of people. They sleep in tents, dig the moat, and the earth makes the hill on which the castle will stand (43_works.js); then come the keep, the wall and the barracks.
   When it is ready some of them stay as the garrison, and every few years others take their place. In a war the garrison lights a fire on the keep when an army comes, shoots at it,
   and an army that wants to get past has to deal with the fort first. Who takes it keeps it.

   S.forts = [{ id, n: name, x, y: tile in front of the door of the keep, k: 'brug' bridge | 'pas' pass | 'grens' border | 'mond' mouth of a river, at: the tile it watches, ab: [names of the two villages at the ends of that road],
     realm, town: the village that feeds it, r: the people that built it, st: 1 digging, 2 building, 3 ready, sz: 0 small .. 2 large,
     w: its wall (made as the round wall of a town, 43_vest.js), vs: its bank and moat, in: tiles inside, rd: tiles of its road, hb: the keep (a building of type 'fort'), wk: number of the earthwork,
     men: how many people it wants, t0: begun, t1: ready, hist: [[time, text], ...], fire: until then the beacon burns, siege: the army that lies before it }]
   All its buildings carry b.fort; they are not in t.blds, so the town does not count them as its own.
   p.post = number of the fort where somebody lives now, p.postT = until when.
   For the makers of war, see 43_burcht.js: what an army can do at a fort */
BT.fort = { n: 'burcht', w: 2, h: 2, cost: { wood: 20, stone: 40 }, work: 90, solid: 1 };
const FORTSIZE = [[9, 8, 1], [11, 10, 2], [13, 11, 2]], FORTCORN = [[[1, 2, 3], 4, 4], [[1, 3], 3, 3], [[2, 2], 2, 2], [[1, 2], 3, 2], [[2, 3], 2, 3], [[1, 2, 3], 4, 4]];
const FORTAT = { brug: 'bij de brug', pas: 'in de bergpas', grens: 'aan de grens', mond: 'aan de riviermonding' }, FORTDONE = { brug: 'Wie over de brug wil, moet er langs', pas: 'Wie door de bergen wil, moet er langs', grens: 'Vanaf de toren zie je het land van de buren', mond: 'Geen schip vaart de rivier nog ongezien op' };
const FORTA = [['Valken', 'Raven', 'Leeuwen', 'Arends', 'Wolfs', 'Zwarten', 'Hoogen', 'Storm', 'IJzer', 'Haviks', 'Graven', 'Ouden', 'Doorn', 'Konings'], ['Zilver', 'Maan', 'Sterren', 'Nevel', 'Licht', 'Dauw', 'Schemer', 'Linde'], ['Hamer', 'IJzer', 'Graniet', 'Goud', 'Aambeeld', 'Diep', 'Baard', 'Steen'], ['Schedel', 'Botten', 'Bloed', 'Tand', 'Vuist', 'Rook', 'Klauw', 'Brul'], ['Padden', 'Hoeden', 'Eikel', 'Mos', 'Knoop', 'Pudding', 'Klompen', 'Egel']];
const FORTB = [['stein', 'burg', 'horst', 'wacht', 'berg', 'schans', 'slot'], ['wacht', 'spits', 'poort', 'schijn', 'toren'], ['burcht', 'poort', 'vuist', 'wacht', 'schild'], ['burcht', 'post', 'kamp', 'kuil', 'hol'], ['burcht', 'wacht', 'poort', 'hoek', 'toren']];
function fortName(r) { const on = new Set((S.forts || []).map(f => f.n)); for (let k = 0; k < 40; k++) { const n = pick(FORTA[r]) + pick(FORTB[r]); if (!on.has(n) && !S.names.has(n)) return n; } return 'Eenzaam'; }
const fortAt = id => { const L = S.forts; if (L) for (const f of L) if (f.id === id) return f; return null; }, fortsOf = t => (S.forts || []).filter(f => f.town === t.id), fortNm = b => { const f = b.fort && fortAt(b.fort); return f ? 'burcht ' + f.n : 'burcht'; };
/* the people who live there now, and its buildings */
function fortMen(f) { const t = S.tById.get(f.town), o = []; if (t) for (const p of t.people) if (p.post === f.id) o.push(p); return o; }
const fortBlds = f => S.buildings.filter(b => b.fort === f.id), fortKeepB = f => f.hb ? S.bById.get(f.hb) || null : null;

/* ---- the shape: a ring with four corners that are never quite the same. side: 0 the gate looks north, 1 east, 2 south, 3 west. Gives { nodes, gates, cx, cy, per } as vestLine does */
function fortLine(cx, cy, W0, H0, side, sd) {
  for (let k = 0; k < 24; k++) {
    const c = [0, 1, 2, 3].map(q => FORTCORN[(hash2(sd + k * 7, q + 3) * FORTCORN.length) | 0]), run = [W0 - c[3][2] - c[0][1], H0 - c[0][2] - c[1][1], W0 - c[1][2] - c[2][1], H0 - c[2][2] - c[3][1]]; if (run.some((r, q) => r < (q === side ? 3 : 1))) continue;
    const dirs = [], at = []; for (let q = 0; q < 4; q++) { at.push(dirs.length); for (let e = 0; e < run[q]; e++) dirs.push(q * 4); for (const d of c[q][0]) dirs.push((d + q * 4) % 16); }
    let x = cx - (W0 >> 1) + c[3][2], y = cy - (H0 >> 1); const nodes = []; for (const d of dirs) { nodes.push([x, y]); x += VSTEP[d][0]; y += VSTEP[d][1]; } if (x !== nodes[0][0] || y !== nodes[0][1]) continue;
    const m = at[side] + ((run[side] - 1) >> 1), a = nodes[m], b = nodes[m + 1]; return { nodes, gates: [[Math.min(a[0], b[0]), Math.min(a[1], b[1]), side % 2 ? 'v' : 'h']], cx: cx + 0.5, cy: cy + 0.5, per: 2 * (W0 + H0) };
  }
  return null;
}
/* ---- where: the places worth a look, the best ones first: [[tile, kind, score, road], ...]. FORTFAR = how far from the houses of a town: bridges and river mouths lie closer by */
const FORTFAR = { brug: 7, mond: 8, pas: 11, grens: 14 };
function fortCands(R) {
  if (!S.ways || !S.ways.length) return []; const g = G, W = g.W, ts = townsOf(R), ids = new Set(ts.map(t => t.id)), rock = i => g.terr[i] >= T.MOUNTAIN && g.terr[i] <= T.PEAK, far = (x, y, r) => S.towns.every(t => dist(t.x, t.y, x, y) > townSize(t) + r) && !(S.forts || []).some(f => dist2(f.x, f.y, x, y) < 1300), C = [];
  for (const w of S.ways) {
    if (!ids.has(w.a) && !ids.has(w.b)) continue; const p = w.p, n = p.length, A1 = S.tById.get(w.a), B1 = S.tById.get(w.b); if (!A1 || !B1 || n < 34) continue; const mine = ids.has(w.a), both = mine && ids.has(w.b), L = both ? null : relIf(R.id, mine ? B1.realm : A1.realm), hot = L ? L.war ? 5 : L.v < 35 ? 3.5 : L.v < 55 ? 1.5 : 0 : 0, big = (w.lv || 0) * 0.6 + (A1.people.length + B1.people.length) * 0.006;
    if (!both) { const k = Math.round(n * (mine ? 0.42 : 0.58)); for (const e of [0, -5, 5, -10, 10, -15, 15]) { const i = p[clamp(k + e, 6, n - 7)]; C.push([i, 'grens', 2.5 + hot + big - Math.abs(e) * 0.05, w]); } }
    for (let k = 9; k < n - 9; k++) {
      const i = p[k], x = i % W, y = (i / W) | 0; if (g.road[i] === 3 && g.road[p[k - 1]] !== 3) { let e = k; while (e < n - 9 && g.road[p[e]] === 3) e++; const a = p[k - 4], b = p[Math.min(n - 1, e + 3)]; for (const j of mine ? [a, b] : [b, a]) C.push([j, 'brug', 3.7 + hot * 0.7 + big - (j === (mine ? a : b) ? 0 : 0.6), w]); }
      if (k % 3 || g.road[i] === 3) continue; const a = p[k - 2], b = p[k + 2], dx = Math.sign(b % W - a % W), dy = Math.sign(((b / W) | 0) - ((a / W) | 0)); let l = 0, r = 0; for (let q = 2; q < 13; q++) { const u = i - dy * q + dx * q * W, v = i + dy * q - dx * q * W; if (!l && u > 0 && u < g.N && rock(u)) l = q; if (!r && v > 0 && v < g.N && rock(v)) r = q; } if (l && r) C.push([i, 'pas', 5.4 - (l + r) * 0.06 + hot * 0.7 + big, w]);
    } }
  // where a real river runs into the sea (that is where its line begins), not too far from a village
  for (const L of G.riv || []) { const n = L.length; if (n < 60) continue; const X = L[0] | 0, Y = L[1] | 0; if (!inb(X, Y) || !ts.some(t => dist2(t.x, t.y, X, Y) < 3600)) continue; let sea = 0; for (let k = 0, m = RING.upto(6); k < m && !sea; k++) { const x = X + RING.dx[k], y = Y + RING.dy[k]; if (inb(x, y) && (g.terr[y * W + x] === T.SHALLOW || g.terr[y * W + x] === T.SEA)) sea = 1; } if (!sea) continue; const j = nearestTile(X + 0.5, Y + 0.5, 9, q => g.cost[q] > 0 && !isWater(g.terr[q]) && !g.bld[q] && ts.some(t => regOf(t) === g.region[q])); if (j >= 0) C.push([j, 'mond', 4 + (R.war ? 1.5 : 0) + L[2] * 0.8, { a: 0, b: 0 }]); }
  C.sort((a, b) => b[2] - a[2]); const no = { brug: 0, pas: 0, grens: 0, mond: 0 }, o = []; for (const c of C) if (no[c[1]] < 10 && far(c[0] % W, (c[0] / W) | 0, FORTFAR[c[1]])) { no[c[1]]++; o.push(c); } return o.slice(0, 30);
}
/* is there room at one of them, and is there a village that can build and feed it? */
function fortTry(R, c) {
  const W = G.W, [at, k, sc, w] = c, s = fortSpot(R, at, k, yards(), i => G.terr[i] >= T.MOUNTAIN && G.terr[i] <= T.PEAK); if (!s) return null; let own = null, od = 1e9; for (const t of townsOf(R)) { const d = dist2(t.x, t.y, s.x, s.y); if (t.people.length > 34 && G.region[t.y * W + t.x] === G.region[at] && d < od) { od = d; own = t; } } return !own || od > 95 * 95 ? null : Object.assign(s, { k, at, sc, town: own.id, ab: [w.a, w.b] });
}
function fortPlot(R, why) { for (const c of fortCands(R)) { const s = fortTry(R, c); if (why) why.push(c[1] + (s ? '+' : '-')); if (s) return s; } return null; }
/* a free piece of land beside it, large or else small. All ground that the ring, the bank and the moat need must be free, and no town may lie close by */
function fortSpot(R, at, kind, ya, rock) {
  const g = G, W = g.W, ax = at % W, ay = (at / W) | 0, M = 24, x0 = ax - M, y0 = ay - M, n = 2 * M + 1; if (x0 < 4 || y0 < 4 || ax + M > W - 5 || ay + M > g.H - 5) return null; const reg = g.region[at], bad = new Int32Array((n + 1) * (n + 1)), wet = new Int32Array((n + 1) * (n + 1));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y + y0) * W + x + x0, r = g.terr[i], o = g.own[i] && S.tById.get(g.own[i]), z = (y + 1) * (n + 1) + x + 1, dry = !isWater(r) && !rock(i), b = g.bld[i] && !fieldT(i) || g.str[i] || g.road[i] && g.road[i] !== 3 || g.pit[i] || g.feat[i] === F.GRAVE || ya.has(i) || o && o.realm !== R.id || dry && (!TERR[r].build || g.region[i] !== reg) || g.kad && g.kad[i] ? 1 : 0; bad[z] = b + bad[z - 1] + bad[z - n - 1] - bad[z - n - 2]; wet[z] = (dry ? 0 : 1) + wet[z - 1] + wet[z - n - 1] - wet[z - n - 2]; }
  const sum = (Q, a, b, c, d) => { a = Math.max(0, a - x0); b = Math.max(0, b - y0); c = Math.min(n, c - x0 + 1); d = Math.min(n, d - y0 + 1); return Q[d * (n + 1) + c] - Q[b * (n + 1) + c] - Q[d * (n + 1) + a] + Q[b * (n + 1) + a]; }, level = (x, y, r) => { let s = 0, m = 0; for (let v = -r; v <= r; v += 2) for (let u = -r; u <= r; u += 2) { s += g.elev[clampY(y + v) * W + clampX(x + u)]; m++; } return s / m; };
  const H = []; for (const t of S.towns) { if (Math.abs(t.x - ax) > 85 || Math.abs(t.y - ay) > 85) continue; for (const b of t.blds) if (b.type !== 'field' && Math.abs(b.x - ax) < 44 && Math.abs(b.y - ay) < 44) H.push(b.x + b.w / 2, b.y + b.h / 2); for (const w of ringsOf(t)) for (let k = 0; k < w.i.length; k += 4) if (Math.abs(w.i[k] % W - ax) < 44) H.push(w.i[k] % W, (w.i[k] / W) | 0); }
  const alone = (x, y, r) => { for (let k = 0; k < H.length; k += 2) if ((H[k] - x) ** 2 + (H[k + 1] - y) ** 2 < r * r) return false; return true; }, e0 = level(ax, ay, 8);
  for (let sz = 2; sz >= 0; sz--) {
    const [w0, h0, wd] = FORTSIZE[sz]; let best = null, bs = -1e9; for (let dy = -18; dy <= 18; dy++) for (let dx = -19; dx <= 19; dx++) {
      const cx = ax + dx, cy = ay + dy, hor = Math.abs(dx) > Math.abs(dy) * 1.5, gap = hor ? Math.abs(dx) - (w0 >> 1) : Math.abs(dy) - (h0 >> 1); if (gap < wd + 4 || gap > wd + 10) continue; const m = wd + 2, a = cx - (w0 >> 1), b = cy - (h0 >> 1), c = a + w0, d = b + h0;
      if (sum(bad, a - 1, b - 1, c + 1, d + 1) || sum(wet, a - 1, b - 1, c + 1, d + 1)) continue; if (sum(bad, a - m, b + 1, c + m, d - 1) || sum(bad, a + 1, b - m, c - 1, d + m)) continue; const q = sum(wet, a - m, b - m, c + m, d + m); if (q > (kind === 'grens' ? 34 : 60)) continue;
      const side = hor ? (dx > 0 ? 3 : 1) : dy > 0 ? 0 : 2, s = (level(cx, cy, 4) - e0) * 0.16 - Math.abs(gap - wd - 5) * 0.6 - q * (kind === 'grens' ? 0.03 : 0.01) - (side === 2 ? 0 : side === 0 ? 0.6 : 0.9) + hash2(cx, cy) * 1.2 - (hor ? Math.abs(dy) : Math.abs(dx)) * 0.25; if (s > bs && alone(cx, cy, FORTFAR[kind] + 4 + (w0 >> 1))) { bs = s; best = { x: cx, y: cy, side, sz }; } }
    if (best) return best; }
  return null;
}
/* ---- begin: the ring is marked out, the crew leaves the town */
function fortStart(R, s) {
  const t = S.tById.get(s.town), W = G.W, [w0, h0, wd] = FORTSIZE[s.sz]; if (!t) return null; const V = fortLine(s.x, s.y, w0, h0, s.side, s.x * 31 + s.y), q = V && vestWall(t, V); if (!q || q.i.some(i => !G.cost[i] || G.bld[i] && !fieldT(i) || isWater(G.terr[i]))) return null;
  const f = { id: S.nid++, n: '', x: s.x, y: s.y, k: s.k, at: s.at, ab: (s.ab || []).map(id => (S.tById.get(id) || {}).name || ''), realm: R.id, town: t.id, r: t.race, st: 1, sz: s.sz, w: null, vs: null, in: [], rd: [], hb: 0, wk: 0, men: 5 + s.sz * 2, t0: S.time, t1: 0, hist: [], fire: 0, siege: 0 }; f.n = fortName(t.race);
  const w = f.w = { i: q.i, k: q.k, d: q.i.map(() => 0), o: q.i.map(() => 0), n: 0, at: 0, t: S.time, v: 2, r: t.race, nd: V.nodes.flat(), fort: f.id };
  (S.forts || (S.forts = [])).push(f); f.in = fortInside(f); for (const i of w.i) ringClear(t, i); w.i.forEach((i, z) => { G.str[i] = 'HGVWg'.includes(w.k[z]) ? 6 : 7; if (G.feat[i]) setFeat(i, 0, 0); calcCost(i); }); _wat = null; _ya = null;
  if (!fortDig(f, t, wd)) { fortGone(f); return null; } fortRoad(f, t); fortGround(f); const men = fortCrew(f, t, f.men); f.hist.push([S.time, `${t.name} begon te bouwen`]);
  addLog('toren', `${t.name} bouwt een burcht ${FORTAT[f.k]}: ${f.n}. ${men} ${men === 1 ? 'bouwer is' : 'mensen zijn'} op weg met schoppen en tenten`, f.x, f.y, 2); return f;
}
/* the tiles inside the ring */
function fortInside(f) { const W = G.W, on = new Set(f.w.i), st = [f.y * W + f.x], seen = new Set(st); while (st.length && seen.size < 400) { const i = st.pop(); for (const e of [1, -1, W, -W]) if (!on.has(i + e) && !seen.has(i + e)) { seen.add(i + e); st.push(i + e); } } return [...seen]; }
/* where the keep stands: its top left tile. A little away from the gate */
const fortKeep = f => { const g = vestGates(f.w)[0] || [0, 0, 'h', 1]; return [f.x - 1 - (g[2] === 'v' ? g[3] : 0), f.y - 2 - (g[2] === 'h' && g[3] < 0 ? -1 : 0)]; };
/* the moat is dug and the earth lifts the whole castle: the yard, a hill under the keep and the bank behind the moat. All of it is used, nothing is left over */
function fortDig(f, t, wd) {
  const R = vestRings(t, f.w, wd), W = G.W, cut = [], fill = []; let vol = 0; if (R.m.length < 14) return false; for (const i of R.m) { ringClear(t, i); const e = Math.max(66, G.elev[i] - (wd > 1 ? 9 : 10)); cut.push([i, e, 0]); vol += Math.max(0, G.elev[i] - e); }
  const [kx, ky] = fortKeep(f), L = []; for (const i of f.in) { const d = Math.hypot((i % W) + 0.5 - kx - 1, (((i / W) | 0) + 0.5 - ky - 1.2) * 1.2), q = clamp(1.2 - d / 4, 0, 1); L.push([i, 0.46 + 0.54 * q * q * (3 - 2 * q), 0]); } for (const i of R.b) L.push([i, 0.42, KD.dijk]);
  let s = 0; for (const q of L) s += q[1]; const top = Math.min(24, vol / s); let left = vol; const H = L.map(q => { const h = Math.floor(q[1] * top); left -= h; return h; }); for (let k = 0; left > 0 && k < 4000; k++) { H[k % L.length]++; left--; }
  L.map((q, z) => [q, H[z]]).sort((a, b) => b[1] - a[1]).forEach(([q, h]) => { if (q[2]) ringClear(t, q[0]); fill.push([q[0], Math.min(250, G.elev[q[0]] + h), q[2]]); });
  const k = workStart(t, 'fort', cut, fill, { near: [f.x, f.y] }); k.fort = f.id; f.wk = k.id; f.vs = { st: 1, w: null, nd: f.w.nd, b: R.b, m: R.m, br: R.br, gt: R.gt, wd, wet: 0, wk: k.id, t: S.time }; return true;
}
/* a road from the gate to the road it watches, with open ground on both sides of the bridge */
function fortRoad(f, t) {
  const W = G.W, [x, y, o, e] = f.vs.gt[0] || vestGates(f.w)[0], far = f.vs.wd + 2, gx = o === 'h' ? x : x + e * far, gy = o === 'h' ? y + e * far : y; for (let k = 1; k <= far + 4; k++) for (const u of [-1, 0, 1, 2]) { const i = o === 'h' ? (y + e * k) * W + x + u : (y + u) * W + x + e * k; if (inb(i % W, (i / W) | 0) && isTree(G.feat[i])) { setFeat(i, 0, 0); calcCost(i); } }
  const way = streetWay(gx, gy, f.at % W, (f.at / W) | 0, { trees: 0.3, room: 12, max: 4000, wet: 9, bend: 0.6, not: new Set([...f.vs.m, ...f.vs.b, ...f.w.i]), goal: i => i === f.at || G.str[i] > 0 && G.road[i] > 0 && G.road[i] !== 3 }); f.rd = way && way.length < 44 && !wetTooLong(way) ? way.filter(i => !G.road[i] && !G.str[i] && !isWater(G.terr[i]) && !G.bld[i]) : [];
  for (const i of f.rd) { G.str[i] = 2; if (G.feat[i]) setFeat(i, 0, 0); G.wear[i] = 215; setRoad(i, f.r === RACE_DWARF ? 2 : f.r === RACE_ORC ? 1 : 4); calcCost(i); }
}
/* the yard: trodden earth while they build, later stones or gravel around the keep and on the way to the gate, and grass along the wall. Elves and kabouters keep the grass */
function fortGround(f) {
  const W = G.W, on = new Set(f.w.i), [x, y, o, e] = f.vs.gt[0], b = fortKeepB(f), soft = f.r === RACE_ELF || f.r === RACE_GNOME, kind = f.st < 3 ? 1 : f.r === RACE_DWARF ? 2 : f.r === RACE_ORC ? 1 : 4, [kx, ky] = fortKeep(f);
  for (const i of f.in) { if (G.bld[i]) { if (G.str[i]) G.str[i] = 0; continue; } const X = i % W, Y = (i / W) | 0; let edge = 0; for (const d of [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) if (on.has(i + d)) edge = 1; const lane = o === 'h' ? (X === x || X === x + 1) && (Y - y) * -e > 0 && (Y - (ky + 2)) * -e <= 1 : (Y === y || Y === y + 1) && (X - x) * -e > 0 && (X - kx) * -e <= 3, court = soft ? Math.abs(X + 0.5 - kx - 1) < 2.2 && Y >= ky + 2 && Y < ky + 4 : !edge;
    const s = lane || court ? 4 : 0; if (G.str[i] !== s) { G.str[i] = s; G.dirtyB = true; } if (s) { if (G.feat[i]) setFeat(i, 0, 0); if (G.road[i] !== kind) setRoad(i, kind); G.wear[i] = Math.max(G.wear[i], 200); } else { if (G.wear[i] > 120) G.wear[i] = 120; if (G.road[i]) setRoad(i, 0); } calcCost(i); }
  if (b) return;
}
/* barracks, a stable and a smithy against the wall of a larger castle */
function fortSheds(f, t) {
  const W = G.W, on = new Set(f.in), [x, y, o, e] = f.vs.gt[0], [kx, ky] = fortKeep(f), used = new Set(), ring = new Set(f.w.i); for (const b of fortBlds(f)) for (let v = -1; v <= b.h; v++) for (let u = -1; u <= b.w; u++) used.add((b.y + v) * W + b.x + u);
  for (const type of f.sz > 1 ? ['barracks', 'stal', 'smith'] : f.sz ? ['barracks'] : []) {
    const d = BT[type]; let best = -1, bs = -1e9; for (const i of f.in) { const X = i % W, Y = (i / W) | 0; let ok = 1, wall = 0; for (let v = 0; v <= d.h && ok; v++) for (let u = 0; u < d.w; u++) { const j = (Y + v) * W + X + u; if (!on.has(j) || used.has(j) || G.bld[j] || (o === 'h' ? (X + u === x || X + u === x + 1) && (Y + v - y) * -e < Math.abs(y - ky) + 1 : (Y + v === y || Y + v === y + 1) && (X + u - x) * -e < Math.abs(x - kx) + 1)) { ok = 0; break; } } if (!ok) continue;
      if (X < kx + 3 && X + d.w > kx - 1 && Y + d.h > ky - 5 && Y < ky + 1) continue; for (let u = 0; u < d.w; u++) if (ring.has((Y - 1) * W + X + u)) wall++; for (let v = 0; v < d.h; v++) for (const j of [(Y + v) * W + X - 1, (Y + v) * W + X + d.w]) if (ring.has(j)) wall++; const s = wall + Math.hypot(X + d.w / 2 - kx - 1, Y + 1 - ky - 1) * 0.45 + hash2(i, f.id) * 0.5; if (s > bs) { bs = s; best = i; } }
    if (best < 0) continue; const b = addBuilding(type, best % W, (best / W) | 0, null, { race: f.r }); b.town = t.id; b.race = f.r; b.fort = f.id; for (let v = -1; v <= d.h; v++) for (let u = -1; u <= d.w; u++) used.add(best + v * W + u); }
}
/* ---- people for the fort: soldiers and builders without small children first. Returns how many there are now */
function fortCrew(f, t, want) {
  let n = 0; for (const p of t.people) if (p.post === f.id) n++; if (n >= want || t.siege || S.time < t.alarm) return n; const max = Math.max(3, Math.round(t.people.length * 0.09)), kids = new Set(); for (const p of t.people) if (!isAdult(p) && ageOf(p) < RACES[p.race].adult * 0.5) { kids.add(p.ma); kids.add(p.pa); }
  const C = []; for (const p of t.people) { if (!isAdult(p) || isOld(p) || p.army || p.trip || p.trek || p.post || p.preg || p.prophet || p.held || p.sick || p.fav || p.id === t.leader || ({ vorst: 1, priest: 1, leraar: 1, genees: 1, waard: 1, handel: 1, vis: 1, bard: 1 })[p.job]) continue; C.push([(p.job === 'soldaat' ? 0 : f.st < 3 && (p.job === 'bouw' || p.job === 'ambacht' || p.job === 'mijn') ? 0.5 : p.job === 'boer' ? 2.4 : 1.4) + (p.spouse ? 0.7 : 0) + (kids.has(p.id) ? 2 : 0) + hash2(p.id, f.id) * 0.8, p]); }
  C.sort((a, b) => a[0] - b[0]); for (const [, p] of C) { if (n >= want || n >= max) break; p.post = f.id; p.postT = S.time + YEAR * (2 + rnd() * 2.5); p.dig = 0; if (!p.foe && !p.path) { p.g = ''; p.t = rnd(); } n++; } return n;
}
function fortLeave(p, why) { const f = fortAt(p.post); p.post = 0; p.postT = 0; p.dig = 0; p.inside = 0; p.path = null; p.nap = null; p.g = ''; p.t = rnd(); if (f && f.st > 2 && why !== 'stil') life(p, `stond op wacht op de burcht ${f.n}`); }
/* ---- a day at the fort */
Object.assign(DOING, { naarburcht: ['is op weg naar de burcht', 'komt aan bij de burcht'], metsel: ['sjouwt stenen naar de burcht', 'bouwt aan de burcht'], opwacht: ['loopt naar zijn plek op de muur', 'staat op wacht'], langsweg: ['loopt een ronde langs de weg', 'houdt de weg in de gaten'], tentslaap: ['zoekt zijn slaapplek op', 'slaapt'], kampmaal: ['gaat eten', 'eet uit de grote pot'], kampvuur: ['loopt naar het vuur', 'zit bij het vuur'] });
FINISH.metsel = 1; const fortSpots = f => { if (f._sp && f._sp.n === f.st) return f._sp; const W = G.W, o = f.in.filter(i => G.cost[i] && !G.bld[i]); o.n = f.st; return f._sp = o; };
const fortSpot1 = (f, a, b) => { const L = fortSpots(f); return L.length ? L[(hash2(a, b) * L.length) | 0] : f.y * G.W + f.x; };
GOALS.naarburcht = { at(p) { act(p, A.IDLE, 0.5); } };
GOALS.metsel = { at(p) { act(p, A.BUILD, 5); }, end(p) { const f = fortAt(p.post), t = f && S.tById.get(f.town); if (f && t && f.st === 2) fortBuild(f, t, p); } };
GOALS.opwacht = GOALS.langsweg = { at(p) { act(p, A.GUARD, 8 + rnd() * 8); } }; GOALS.tentslaap = { at(p) { const f = fortAt(p.post), b = f && fortKeepB(f); if (b && b.prog >= 1) p.inside = b.id; act(p, A.SLEEP, Math.max(3, (HN > 12 ? 29.6 - HN : 5.6 - HN) * HOUR)); }, end(p) { p.inside = 0; } };
GOALS.kampmaal = { at(p) { act(p, A.EAT, 2.5); }, end(p) { const t = S.tById.get(p.town); if (t) eatMeal(p, t); } }; GOALS.kampvuur = { at(p) { if (chance(0.4)) meet(p); else act(p, A.SIT, 6 + rnd() * 6); }, end(p) { chat(p); } };
function fortThink(p, f, t) {
  const W = G.W, h = HN, night = h > 21.6 || h < 5.2, d = dist2(p.x, p.y, f.x, f.y), to = (i, g, near = 0, gi = f.id) => go(p, i % W, (i / W) | 0, g, gi, near, 3000);
  if (d > 330) { if (go(p, f.x, f.y, 'naarburcht', f.id, 3, 16000)) return; if (++p.fails > 6) return fortLeave(p, 'stil'); act(p, A.IDLE, 2); return; }
  if (p.sat < 62 && t.food > 0.4) { if (to(fortSpot1(f, p.id, DN * 3 + (h | 0)), 'kampmaal', 1)) return; p.g = 'kampmaal'; act(p, A.EAT, 2.5); return; }
  const foe = f.siege && S.aById.get(f.siege); if (foe && foe.ft && (!night || hash2(p.id, DN) < 0.5)) {       // the enemy lies before the wall: everybody to his post, on that side first
    const L = wallSpots(f).slice(0, -2).sort((i, j) => dist2(i % W, (i / W) | 0, foe.ft.cx, foe.ft.cy) - dist2(j % W, (j / W) | 0, foe.ft.cx, foe.ft.cy)), i = L[(hash2(p.id, DN * 24 + (h | 0)) * Math.min(L.length, 6)) | 0]; p.dig = 0; if (i !== undefined) { if (dist2(p.x, p.y, i % W + 0.5, ((i / W) | 0) + 0.5) < 1.2) { p.g = 'opwacht'; p.gi = f.id; act(p, A.GUARD, 3 + rnd() * 4); return; } if (to(i, 'opwacht')) return; } }
  if (night && !(f.st > 2 && hash2(p.id, DN) < 0.34)) { const b = fortKeepB(f); if (b && b.prog >= 1) { const q = doorOf(b); if (go(p, q[0], q[1], 'tentslaap', f.id, 1, 2000)) return; } if (to(fortSpot1(f, p.id, f.id), 'tentslaap')) return; p.g = 'tentslaap'; GOALS.tentslaap.at(p); return; }
  const wet = S.weather.rain > 0.8 || S.frost > 1.4, rest = h > 18.6 || h > 12 && h < 13, key = DN * 24 + (h | 0);
  if (f.st === 1 && !rest && !wet) { p.dig = f.wk; if (digWork(p, t)) return; }
  if (f.st === 2 && !rest && !wet) { const z = fortNext(f, p.id); if (z && to(z[1], 'metsel', 1, z[0])) return; }
  if (f.st === 3 && (!rest || night)) { const L = wallSpots(f); if (!night && hash2(p.id, key) < 0.2 && to(f.at, 'langsweg', 1)) return; if (chance(0.75) && L.length && to(L[(hash2(p.id, key) * L.length) | 0], 'opwacht')) return; if (chance(0.5) && to(fortSpot1(f, p.id, key), 'train')) return; }
  if (to(fortSpot1(f, p.id + ((h / 2) | 0), DN), 'kampvuur', 1)) return; p.g = 'kampvuur'; GOALS.kampvuur.at(p);
}
/* places just behind the wall, at towers and beside the gate, and one before the gate */
function wallSpots(f) { if (f._ws && f._ws.n === f.w.i.length) return f._ws; const W = G.W, inn = new Set(f.in), o = []; f.w.i.forEach((i, z) => { if (!'cHVW'.includes(f.w.k[z])) return; for (const e of [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) if (inn.has(i + e) && G.cost[i + e] && !G.bld[i + e]) { o.push(i + e); break; } }); const [x, y, q, s] = f.vs.gt[0]; for (const e of [0, 1]) o.push(q === 'h' ? (y + s) * W + x + e : (y + e) * W + x + s); o.n = f.w.i.length; return f._ws = o; }
/* what is still to be built: [piece of wall, or minus the number of a building; tile to stand on]. First the keep, then the wall from the gate on and what stands against it */
function fortNext(f, k) {
  const W = G.W, keep = fortKeepB(f), at = b => { const q = doorOf(b); return [-b.id, q[1] * W + q[0]]; }; if (keep && (keep.prog < 1 || keep.tier) && k % 3) return at(keep); const w = f.w, L = []; for (let z = 0; z < w.i.length && L.length < 4; z++) if (!w.d[z]) L.push(z);
  if (!L.length || k % 4 === 1) { const b = fortBlds(f).find(q => q.prog < 1); if (b) return at(b); if (!L.length) return keep && keep.tier ? at(keep) : null; } const z = L[k % L.length], i = w.i[z], inn = f._in || (f._in = new Set(f.in)); for (const e of [W, -W, 1, -1, W + 1, W - 1, 1 - W, -1 - W]) if (inn.has(i + e) && G.cost[i + e]) return [z, i + e]; return [z, i];
}
function fortBuild(f, t, p) {
  const human = f.r === RACE_HUMAN || f.r === RACE_DWARF, m = human ? 'stone' : 'wood'; fx('dust', p.x, p.y); if (p.gi < 0) { const b = S.bById.get(-p.gi); if (b && b.prog >= 1 && b.tier) { if (t[m] >= 6) { t[m] -= 1; if (chance(0.07)) { b.tier = 0; G.dirtyB = true; } } } else if (b && b.prog < 1 && t[m] >= 6) { const big = b.type === 'fort'; t[m] -= big ? 0.9 : 0.6; b.prog = Math.min(1, b.prog + (big ? 0.022 : 0.05)); G.dirtyB = true; if (b.prog >= 1) { b.built = b.done = S.time; fx('dust', b.x + 1, b.y + 2); } } }
  else { let z = p.gi; if (z >= f.w.i.length || f.w.d[z]) z = f.w.d.indexOf(0); if (z >= 0 && t[m] >= 8) wallPiece(f.w.i[z]); } fortReady(f);
}
function fortReady(f) {
  if (f.st !== 2 || f.w.n < f.w.i.length || !fortKeepB(f) || fortBlds(f).some(b => b.prog < 1 || b.tier)) return; f.st = 3; f.t1 = f.t1 || S.time; f.men = 3 + f.sz; f._sp = null; f.w.ok = 1; fortGround(f);
  if (f.hist.some(h => h[1] === 'klaar')) return; f.hist.push([S.time, 'klaar']); addLog('toren', `De burcht ${f.n} ${FORTAT[f.k]} is klaar. ${FORTDONE[f.k]}`, f.x, f.y, 2); for (const p of fortMen(f)) life(p, `bouwde mee aan de burcht ${f.n}`);
}
/* the digging is done: water in the moat when there is water near, and the keep can begin */
function fortOpen(w, t) {
  const f = fortAt(w.fort); w.st = 2; w.t1 = S.time; S.works = S.works.filter(q => q !== w); for (const p of S.people) if (p.dig === w.id) { p.dig = 0; p.earth = 0; } if (!f) return; const v = f.vs, W = G.W; v.st = 2; let low = 0; for (const i of v.m) if (G.elev[i] < 116) low++;
  let near = low * 2 > v.m.length; if (!near) for (let k = 0; k < v.m.length && !near; k += 3) if (nearestTile(v.m[k] % W + 0.5, ((v.m[k] / W) | 0) + 0.5, 16, i => isWater(G.terr[i])) >= 0) near = 1;
  if (near) { if (!G.flow) G.flow = new Uint8Array(G.N); const wet = i => { if (isWater(G.terr[i]) || !freeT(i)) return; landShoo(i); if (G.feat[i]) setFeat(i, 0, 0); G.pit[i] = 0; G.flow[i] = 150; setTerr(i, T.RIVER); calcCost(i); }; for (const i of v.m) wet(i); for (const i of v.br) { wet(i); if (isWater(G.terr[i])) setRoad(i, 3); calcCost(i); } for (const L of vestStream(v)) G.riv.push(L); fortJoin(v); G.dirtyR = true; v.wet = 1; const [x, y] = v.gt[0]; fx('inflow', x + 0.5, y + 0.5, 3); }
  f.st = 2; f._sp = null; const [kx, ky] = fortKeep(f), b = addBuilding('fort', kx, ky, null, { race: f.r }); b.town = t.id; b.race = f.r; b.fort = f.id; f.hb = b.id; f.y = ky + 2; f.x = kx + 1; fortSheds(f, t); fortGround(f); G.dirtyE = G.dirtyB = true; _ya = null;
}
/* where the moat touches a river or the sea the two run into each other, without a strip of land in between */
function fortJoin(v) { const W = G.W, on = new Set([...v.m, ...v.br]); let n = 0; for (const i of v.m) { if (n > 24) break; for (const d of [1, -1, W, -W]) { const j = i + d; if (on.has(j) || !isWater(G.terr[j])) continue; const x = i % W + 0.5, y = ((i / W) | 0) + 0.5, dx = d === 1 ? 1 : d === -1 ? -1 : 0, dy = d === W ? 1 : d === -W ? -1 : 0; G.riv.push([x - dx * 0.4, y - dy * 0.4, 0.95, x + dx * 0.6, y + dy * 0.6, 0.95, x + dx * 1.5, y + dy * 1.5, 0.8]); n++; break; } } }
{ const f = workOpen; workOpen = function (w, t) { return w.k === 'fort' ? fortOpen(w, t) : f(w, t); }; }
/* another village takes care of it, or another realm is the master now */
function fortTown(f, b) { const t = S.tById.get(f.town); if (t) for (const p of t.people) if (p.post === f.id) fortLeave(p); f.town = b.id; f.realm = b.realm; const w = f.wk && workById(f.wk); if (w) w.town = b.id; for (const k of fortBlds(f)) k.town = b.id; _wat = null; }
/* ---- every day */
function fortDay(f) {
  let t = S.tById.get(f.town); const R = S.rById.get(f.realm); if (!t || !t.people.length || !R || t.realm !== f.realm) {      // the village that kept it is gone or has another lord: another village of the realm, else whoever lives closest by
    const near = (L, far) => { let b = null, bd = far * far; for (const q of L) { const d = dist2(q.x, q.y, f.x, f.y); if (q.people.length > 11 && d < bd) { bd = d; b = q; } } return b; }, b = R && R.alive && near(townsOf(R), 120) || (f.st > 2 ? near(S.towns, 75) : null); if (!b) return fortGone(f);
    if (b.realm !== f.realm) { const N = S.rById.get(b.realm); addLog('vlag', `De burcht ${f.n} stond leeg. ${b.name} trekt erin`, f.x, f.y, 1); f.hist.push([S.time, `kwam in handen van ${N ? N.name : b.name}`]); } fortTown(f, b); t = b; }
  if (f.st > 1 && !fortKeepB(f)) return fortGone(f, 1); if (f.st === 1) { const w = workById(f.wk); if (!w) return fortGone(f); workStep(w, t); if (f.st === 1) fortGround(f); } else fortGround(f);
  if (f.siege) return; const men = fortMen(f); let n = men.length; for (const p of men) if (p.army || p.trek || p.trip) { p.post = 0; n--; } else if (f.st > 2 && p.postT < S.time && n > 2 && !t.siege && !(R && R.war)) { fortLeave(p); n--; } if (f.st < 3 || n < 2 || (S.time / DAY | 0) % 2 === 0) fortCrew(f, t, f.men);
  if (f.st === 3 && (f.w.n < f.w.i.length || fortBlds(f).some(b => b.tier || b.prog < 1)) && !t.siege) { f.st = 2; f.men = 5 + f.sz; f._sp = null; }      // damage is mended
}
/* a fort nobody keeps any more: pieces of the wall stand there as a ruin, and in the end the land takes it back */
function fortGone(f, hit) {
  for (const p of S.people) if (p.post === f.id) { p.post = 0; p.dig = 0; p.inside = 0; if (!p.army) { p.path = null; p.g = ''; p.t = rnd(); } } for (const b of fortBlds(f)) removeBuilding(b, true, true); f.w.i.forEach((i, z) => { if (G.str[i] >= 5) G.str[i] = 0; if (f.w.d[z] && hash2(i, 3) < 0.55 && !isWater(G.terr[i])) setFeat(i, F.RUIN, 255); calcCost(i); }); for (const i of [...f.in, ...f.rd]) if (G.str[i] && G.str[i] < 5) { G.str[i] = 0; calcCost(i); }
  if (f.st > 2 || hit) addLog('ruine', hit ? `De burcht ${f.n} is een ruïne` : `Niemand woont meer op de burcht ${f.n}. De muren storten langzaam in`, f.x, f.y, 2); if (S.works) S.works = S.works.filter(w => w.fort !== f.id); for (const i of f.vs ? f.vs.m : []) if (G.pit[i] === 2) { G.pit[i] = 0; calcCost(i); } for (const i of f.vs ? f.vs.b : []) if (G.kad && G.kad[i] === KD.dijk) kadSet(i, 0); S.forts = S.forts.filter(q => q !== f); _wat = null; _ya = null; G.dirtyB = true;
}
/* a realm thinks about a new one now and then, sooner when the neighbours are no friends. It looks at two places a day, and only one realm a day does so, so that nobody notices the search. True when it has been looking */
function fortWish(R) {
  if (R.mini || (R.era || 0) < 1) { R._fq = null; return false; } if (R._fq) { const Q = R._fq; for (let k = 0; k < 2 && Q.length; k++) { const s = fortTry(R, Q.shift()); if (!s) continue; R._fq = null; R.fortT = S.time + YEAR * (R.war ? 3 : 5); fortStart(R, s); return true; } if (!Q.length) { R._fq = null; R.fortT = S.time + YEAR * 4; } return true; }
  if ((R.fortT || 0) > S.time || (dayNow() + R.id * 3) % 5) return false; const ts = townsOf(R), n = (S.forts || []).filter(f => f.realm === R.id).length; if (ts.length < 2 || n >= Math.min(4, 1 + ((ts.length / 3) | 0)) || ts.reduce((s, t) => s + t.people.length, 0) < 90 || (S.forts || []).some(f => f.realm === R.id && f.st < 3)) return false;
  if (ts.some(t => t.people.length > 34 && !t.siege && !(t.hunger > 1) && t.food > t.eat * 1.5 && t[t.race === RACE_HUMAN || t.race === RACE_DWARF ? 'stone' : 'wood'] >= 30)) { R._fq = fortCands(R); return true; } return false;
}
{ const f = think; think = function (p) { if (p.post && !p.army && !p.trek && !p.trip) { const q = fortAt(p.post), t = S.tById.get(p.town); if (q && t && q.town === t.id && !(p.sick > 0.4 && q.st < 2)) { if (p.cn > 0) p.cn = 0; return fortThink(p, q, t); } fortLeave(p, 'stil'); } f(p); }; }
{ const f = levy; levy = function (r, s, n) { return f(r, s, n).filter(p => !p.post); }; }
{ const f = faithDay; faithDay = function () { f(); if (S.forts) for (const q of S.forts.slice()) fortDay(q); const L = S.realms, n = L.length, d = dayNow(); for (let k = 0; k < n; k++) { const r = L[(k + d) % n]; if (r.alive && fortWish(r)) break; } }; }
/* nobody else builds here */
function fortYard(s) { const W = G.W; for (const f of S.forts || []) { for (const L of [f.in, f.w.i, f.vs ? f.vs.b : [], f.vs ? f.vs.m : [], f.vs ? f.vs.br : []]) for (const i of L) s.add(i); if (f.vs) for (const [x, y, o, e] of f.vs.gt) for (let k = f.vs.wd + 2; k < f.vs.wd + 5; k++) for (const u of [0, 1]) s.add(o === 'h' ? (y + e * k) * W + x + u : (y + u) * W + x + e * k); } }
/* for the cards: name, where, between which villages, whose it is, how it stands, who lives there */
function fortInfo(q) { const f = q && typeof q === 'object' ? q.fort ? fortAt(q.fort) : q : fortAt(q); if (!f || !f.w) return null; const R = S.rById.get(f.realm), t = S.tById.get(f.town), m = fortMen(f), b = fortKeepB(f); return { id: f.id, name: f.n, where: FORTAT[f.k], between: f.ab.filter(Boolean), realm: R ? R.name : '', realmId: f.realm, town: t ? t.name : '', townId: f.town, builders: f.r, state: f.st, doing: f.st === 1 ? 'de gracht wordt gegraven' : f.st === 2 ? f.t1 ? 'de schade wordt hersteld' : 'de muur groeit' : f.fire > S.time ? 'de baak brandt: vijand in zicht' : 'op wacht', men: m.map(p => p.id), want: f.men, wall: f.w.n / f.w.i.length, keep: b ? b.prog : 0, begun: f.t0, ready: f.t1, hist: f.hist }; }
