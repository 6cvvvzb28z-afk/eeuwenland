'use strict';
/* Earthwork. The peoples change the land themselves: they dig earth away, carry it somewhere and heap it up. One system for everything: harbour basins, breakwaters,
   dykes, the wall of earth inside a moat. Nothing disappears: what is dug (w.uit) lies somewhere else (w.inn), and what is left over becomes a hill outside the town.

   S.works = [{ id, k: what for ('haven', 'dijk', 'wal'), town, t0, st: 1 at work, 2 done,
     c, ce, ck, cs: tiles to dig, the height they get, what they become (0 = water, let in at the very end; -1 = sea bottom that is dredged; else a code of G.kad), 1 = ready
     f, fe, fk, fs: the same for tiles to heap up, in the order in which they are filled;  hp: how many tiles at the end of f are the hill of what is left over
     uit, inn: earth dug and earth heaped up so far, in units of height of one tile }]
   G.kad (one byte a tile, saved): ground made by people, drawn by the ground shader with straight edges: see KD.
   Diggers are ordinary villagers who get this work for a day (p.dig = number of the work). They dig a load, wheel it away and tip it out. The basin stays dry until all is ready. */
const KD = { steen: 1, hout: 2, dam: 3, dijk: 4, blok: 5, put: 6, diep: 7 }, QUAYLEVEL = 101, BASINLEVEL = 80;
function kadMap() { if (!G.kad || G.kad.length !== G.N) G.kad = new Uint8Array(G.N); if (typeof ARRS !== 'undefined' && !ARRS.includes('kad')) ARRS.push('kad'); return G.kad; }
{ const f = tickClock; tickClock = function () { f(); if (!G.kad) kadMap(); }; }
/* only the piece of the map that changed goes to the screen again */
function kadBox(i) { const x = i % G.W, y = (i / G.W) | 0, q = G.aBox; if (!q) G.aBox = [x, y, x, y]; else { if (x < q[0]) q[0] = x; if (y < q[1]) q[1] = y; if (x > q[2]) q[2] = x; if (y > q[3]) q[3] = y; } }
function kadSet(i, k) { const K = kadMap(); if (K[i] === k) return; K[i] = k; kadBox(i); markChunk(i); G.kadN = (G.kadN || 0) + 1; }
let _kadOwn = 0; function terrBox(i, t) { const a = G.dirtyA; _kadOwn = 1; setTerr(i, t); _kadOwn = 0; if (!a) { G.dirtyA = false; kadBox(i); } }
/* a bomb, a god or the sea changes the ground: then the quay that was there is gone. Grass that slowly turns to savanna under it changes nothing */
{ const f = setTerr; setTerr = function (i, t) { if (_kadOwn || !G.kad || !G.kad[i] || G.terr[i] === t || !isWater(t) && t !== T.LAVA && t !== T.ASH && t !== T.MOUNTAIN && t !== T.PEAK) return f(i, t); f(i, t); if (G.str[i] === 4) G.str[i] = 0; kadSet(i, 0); }; }
{ const f = dropTown; dropTown = function (t) { if (S.works) for (const w of S.works) if (w.town === t.id) { for (const i of w.c) { if (G.kad && (G.kad[i] === KD.put || G.kad[i] === KD.diep)) { kadSet(i, 0); if (G.pit[i] === 2) G.pit[i] = 0; calcCost(i); } else if (w.k === 'wal' && G.pit[i] === 2) { G.pit[i] = 0; calcCost(i); } } w.st = 3; } if (S.works) S.works = S.works.filter(w => w.st === 1); f(t); }; }
const quayT = i => { const k = G.kad ? G.kad[i] : 0; return k === 1 || k === 2 || k === 5; };
const worksOf = t => (S.works || []).filter(w => w.town === t.id && w.st === 1 && !w.fort);      // a fort far away has its own people (43_fort.js)
/* begin a work. cut and fill: [[tile, height, what it becomes], ...]. When more is dug than is needed the rest becomes a hill; when there is too little the bottom of the sea is dredged */
function workStart(t, k, cut, fill, o = {}) {
  const w = { id: S.nid++, k, town: t.id, t0: S.time, st: 1, c: [], ce: [], ck: [], cs: [], f: [], fe: [], fk: [], fs: [], uit: 0, inn: 0, hp: 0 }; let V = 0, F0 = 0;
  for (const [i, e, q] of cut) { w.c.push(i); w.ce.push(e); w.ck.push(q); w.cs.push(0); V += Math.max(0, G.elev[i] - e); } for (const [i, e, q] of fill) { w.f.push(i); w.fe.push(e); w.fk.push(q); w.fs.push(0); F0 += Math.max(0, e - G.elev[i]); }
  if (V > F0 + 12) { const H = hillPlot(t, V - F0, new Set([...w.c, ...w.f]), o.near); for (const [i, e] of H) { w.f.push(i); w.fe.push(e); w.fk.push(0); w.fs.push(0); } w.hp = H.length; }
  else if (F0 > V) moreEarth(t, w, F0 - V);
  (S.works || (S.works = [])).push(w); _ya = null; return w;
}
/* there is more to fill than comes out of the ground: the bottom of the sea close to the work is dredged. Returns how much is still wanting */
function moreEarth(t, w, lack) {
  const W = G.W, seen = new Set([...w.c, ...w.f]), L = w.f.slice(0, w.f.length - w.hp), reg = regOf(t), n = RING.upto(26); if (!L.length) return lack; let sx = 0, sy = 0; for (const i of L) { sx += i % W; sy += (i / W) | 0; } sx = Math.round(sx / L.length); sy = Math.round(sy / L.length);
  for (const deep of [15, 40]) for (let k = 0; k < n && lack > 0; k++) { const x = sx + RING.dx[k], y = sy + RING.dy[k], i = y * W + x; if (!inb(x, y) || seen.has(i) || !shipWater(i)) continue; const d = Math.min(deep, G.elev[i] - 36); if (d < 5 || nearestTile(x + 0.5, y + 0.5, 8, j => G.cost[j] > 0 && G.region[j] === reg && G.terr[j] !== T.RIVER) < 0) continue; seen.add(i); w.c.push(i); w.ce.push(G.elev[i] - d); w.ck.push(-1); w.cs.push(0); lack -= d; }
  return lack;
}
/* where the earth goes that nobody needs: a hill at the edge of the town, on open ground */
function hillPlot(t, vol, not, near) {
  const g = G, W = g.W, rb = townSize(t), reg = regOf(t), ya = yards(), top = 26; let r = 2; while (r < 6 && 3.14 * r * r * 0.8 * top * 0.5 < vol) r += 0.5; let best = null, bs = 1e9; const R = Math.ceil(rb + 16), nx = near ? near[0] : t.x, ny = near ? near[1] : t.y;
  for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) { const X = t.x + dx, Y = t.y + dy, dd = heartD(t, X, Y); if (dd < rb + r + 1 || X < 8 || Y < 8 || X > W - 9 || Y > g.H - 9) continue; let bad = 0, s = Math.hypot(X - nx, Y - ny) * 0.6 + hash2(X, Y) * 2; for (let y = -Math.ceil(r); y <= r && !bad; y++) for (let x = -Math.ceil(r); x <= r; x++) { if (x * x + y * y * 1.5 > r * r) continue; const i = (Y + y) * W + X + x; if (not.has(i) || ya.has(i) || !TERR[g.terr[i]].build || g.region[i] !== reg || g.str[i] || g.road[i] || g.pit[i] || g.own[i] && g.own[i] !== t.id || g.bld[i] && !fieldT(i)) { bad = 1; break; } if (g.bld[i]) s += 0.8; if (isTree(g.feat[i])) s += 0.15; } if (!bad && s < bs) { bs = s; best = [X, Y]; } }
  const o = []; if (!best) return o; let sum = 0; for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) { const q = (x * x + y * y * 1.5) / (r * r); if (q > 1) continue; const h = Math.pow(1 - q, 0.7) + 0.12; o.push([(best[1] + y) * W + best[0] + x, h]); sum += h; } o.sort((a, b) => b[1] - a[1]); return o.map(([i, p]) => [i, clamp(Math.round(g.elev[i] + p / sum * vol), 0, 250)]);
}
/* ---- digging and tipping */
const loadOf = p => p.race === RACE_DWARF ? 16 : p.race === RACE_ORC ? 14 : p.race === RACE_GNOME ? 9 : 12;
function cutBegin(i) { const b = G.bld[i] && S.bById.get(G.bld[i]); if (b) { if (b.type !== 'field') return false; removeBuilding(b, false, true); } if (G.feat[i]) setFeat(i, 0, 0); if (G.str[i] && G.str[i] < 5) { G.str[i] = 0; const o = S.tById.get(G.own[i]); if (o && o.pl && strSet(o.pl).has(i)) { o.pl.str = o.pl.str.filter(j => j !== i); o.pl._s = null; } } if (G.road[i]) setRoad(i, 0); return true; }
function workDig(w, z, n) {
  const i = w.c[z]; if (w.cs[z] || i === undefined) return 0; const sea = isWater(G.terr[i]); if (!sea && !G.kad[i] && !cutBegin(i)) { w.cs[z] = 1; return 0; } const left = G.elev[i] - w.ce[z]; n = Math.max(0, Math.min(n, left)); G.elev[i] -= n; w.uit += n; w.ch = 1;
  if (!sea && w.ck[z] === 0) { G.pit[i] = 2; G.wear[i] = 255; if (w.k !== 'wal') kadSet(i, left - n < 11 ? KD.diep : KD.put); calcCost(i); } if (G.elev[i] <= w.ce[z]) { w.cs[z] = 1; if (sea && (G.terr[i] === T.SHALLOW && G.elev[i] < 76 || G.terr[i] === T.SEA && G.elev[i] < 50)) terrBox(i, G.elev[i] < 50 ? T.DEEP : T.SEA); if (!sea && w.ck[z] > 0) madeGround1(i, w.ck[z]); } return n;
}
/* earth was tipped where a boat lay: she is pulled to the nearest water, and nobody moors there any more */
function boatsOff(i) { const W = G.W, at = q => (q[1] | 0) * W + (q[0] | 0) === i; for (const h of HB.values()) if (h.berths && h.berths.length > 1 && h.berths.some(at)) h.berths = h.berths.filter(q => !at(q)); for (const b of S.boats || []) { if (b.dry || b.hid || (b.y | 0) * W + (b.x | 0) !== i) continue; const j = nearestTile(b.x | 0, b.y | 0, 9, q => q !== i && shipWater(q)); if (j >= 0) { b.x = j % W + 0.5; b.y = ((j / W) | 0) + 0.5; } } }
/* this tile has got its height: now it is quay, breakwater or dyke */
function madeGround1(i, k) {
  if (!k) { if (G.feat[i]) setFeat(i, 0, 0); G.wear[i] = Math.max(G.wear[i], 190); calcCost(i); G.dirtyB = true; return; }      // the hill of what was left over: bare earth, soon overgrown
  if (isWater(G.terr[i])) { terrBox(i, T.BEACH); boatsOff(i); } if (G.feat[i]) setFeat(i, 0, 0); G.pit[i] = 0; kadSet(i, k); if (k === KD.dijk) { G.wear[i] = 250; if (G.terr[i] === T.BEACH) terrBox(i, T.GRASS); calcCost(i); }
  else { if (G.str[i] < 5) G.str[i] = 4; if (G.road[i] !== 2) setRoad(i, 2); G.wear[i] = 0; } G.dirtyB = true;
}
function workTip(w, z, n) {
  w.ch = 1; for (let q = 0; q < w.f.length && n > 0; q++) { const y = (z + q) % w.f.length, i = w.f[y]; if (w.fs[y]) continue; const m = Math.min(n, w.fe[y] - G.elev[i]); if (m > 0) { G.elev[i] += m; w.inn += m; n -= m; } if (G.elev[i] >= w.fe[y]) w.fs[y] = 1; }
  if (n > 0) { const L = w.hp ? w.f.slice(-w.hp) : w.f.filter((i, y) => w.fk[y] === KD.dam); let b = -1; for (const i of L) if (b < 0 || G.elev[i] < G.elev[b]) b = i; if (b >= 0) { G.elev[b] = Math.min(255, G.elev[b] + n); w.inn += n; } }      // everything full: a little higher on the hill
}
/* a place on dry land where somebody can stand who digs or tips at tile i */
function standAt(t, i) { const reg = regOf(t); if (G.cost[i] && G.region[i] === reg && freeT(i)) return i; return nearestTile(i % G.W + 0.5, ((i / G.W) | 0) + 0.5, 9, j => G.cost[j] > 0 && G.region[j] === reg && freeT(j) && G.terr[j] !== T.RIVER); }
const workById = id => (S.works || []).find(w => w.id === id);
function firstOpen(L, p, m) { let n = 0, b = -1; const want = p.id % m; for (let z = 0; z < L.length; z++) if (!L[z]) { b = z; if (n++ >= want) break; } return b; }
function digWork(p, t) {
  const w = workById(p.dig); if (!w || w.st !== 1 || w.town !== t.id) { p.dig = 0; return false; } if (t.siege || S.time < t.alarm || t.hunger > 2 || hardNow() && S.frost > 1.2) return false;
  const z = firstOpen(w.cs, p, 7); if (z < 0) return false; const s = standAt(t, w.c[z]); if (s < 0) return false; return go(p, s % G.W, (s / G.W) | 0, 'spit', w.c[z], 0, 4000);
}
A.DIG = 36; Object.assign(DOING, { spit: ['loopt met een schop naar het grondwerk', 'graaft'], stort: ['rijdt een kruiwagen vol aarde weg', 'stort de aarde'] }); FINISH.spit = FINISH.stort = 1;
GOALS.spit = { at(p) { act(p, A.DIG, 6); }, end(p) {
  const w = workById(p.dig), t = S.tById.get(p.town); if (!w || w.st !== 1 || !t) return; let z = w.c.indexOf(p.gi); if (z < 0 || w.cs[z]) z = firstOpen(w.cs, p, 7); if (z < 0) return; const n = workDig(w, z, loadOf(p)); if (!n) return; fx('dust', p.x, p.y); p.earth = (p.earth || 0) + n;
  const y = firstOpen(w.fs, p, 3); if (y < 0) { workTip(w, 0, p.earth); p.earth = 0; return; } const s = standAt(t, w.f[y]); if (s < 0 || !go(p, s % G.W, (s / G.W) | 0, 'stort', w.f[y], 0, 4000)) { workTip(w, y, p.earth); p.earth = 0; } } };
GOALS.stort = { at(p) { act(p, A.LOAD, 1); }, end(p) { const w = workById(p.dig), t = S.tById.get(p.town); if (w && p.earth) { workTip(w, Math.max(0, w.f.indexOf(p.gi)), p.earth); fx('dust', p.x, p.y); } p.earth = 0; if (w && t && w.st === 1 && workLeft(p) > 0.6) digWork(p, t); } };
{ const f = work; work = function (p, t) { return p.dig && digWork(p, t) || f(p, t); }; }
/* ---- every day: who digs today, which tiles are ready, and is it time to let the water in? */
/* ready tiles become quay, breakwater or dyke; all changes of one day go to the screen together */
function workDone(w) { for (let z = 0; z < w.f.length; z++) if (w.fs[z] === 1) { w.fs[z] = 2; madeGround1(w.f[z], w.fk[z]); } if (w.ch) { w.ch = 0; G.dirtyE = true; } }
/* a work with people of its own: only the bookkeeping of the day */
function workStep(w, t) {
  let n = 0; for (const p of t.people) if (p.dig === w.id) { n++; if (p.earth && p.g !== 'stort') { workTip(w, 0, p.earth); p.earth = 0; } } let lack = n && w.s0 !== undefined && w.uit + w.inn - w.s0 < 6 && !t.siege ? n * 22 : 0, e = 0; for (let z = 0; z < w.c.length && lack > 0; z++) if (!w.cs[z]) { const m = workDig(w, z, lack); lack -= m; e += m; } if (e) workTip(w, Math.max(0, w.fs.findIndex(q => !q)), e); w.s0 = w.uit + w.inn; workDone(w); workRest(w, t);
}
function worksDay(t) {
  const L = worksOf(t); if (!L.length) return; const w = L[0], W = G.W; for (const p of t.people) { if (p.post) continue; if (p.earth && p.g !== 'stort') { workTip(w, 0, p.earth); p.earth = 0; } if (p.dig && p.dig !== w.id) p.dig = 0; }
  workDone(w);
  // a tenth of the grown-ups dig, fewer when there is little to eat; never the people who bring in the food
  const can = t.people.filter(p => isAdult(p) && !isOld(p) && !p.army && !p.trip && !p.post && !p.preg && ({ ambacht: 1, bouw: 1, hout: 1, zoek: 1, mijn: 1 })[p.job]), ad = t.people.filter(p => isAdult(p)).length, want = Math.min(can.length, clamp(Math.round(ad * (t.food < t.eat ? 0.03 : t.food < t.eat * 2 ? 0.07 : w.k === 'kanaal' ? 0.2 : 0.13)), 2, w.k === 'kanaal' ? 30 : 20)); let n = 0; for (const p of can) if (p.dig && n < want) n++; else p.dig = 0;
  for (const g of [1, 0]) for (const p of can) if (!p.dig && n < want && (!g || p.job === 'bouw' || p.job === 'ambacht')) { p.dig = w.id; n++; }
  // a work never stands still for years. What the diggers did not manage today (a wall in between, too far out in the sea) is done by men with ropes and boats whom you do not see
  { const did = w.uit + w.inn, goal = Math.max(2, n) * 26; let lack = w.s0 === undefined ? 0 : goal - (did - w.s0); if (lack > 0 && !t.siege && t.hunger < 2 && !hardNow()) { let e = 0; for (let z = 0; z < w.c.length && lack > 0; z++) if (!w.cs[z]) { const m = workDig(w, z, lack); lack -= m; e += m; } if (e) workTip(w, Math.max(0, w.fs.findIndex(q => !q)), e); } w.s0 = w.uit + w.inn; }
  workRest(w, t);
}
/* the second half of a day at a work: is there earth enough, and is it ready? */
function workRest(w, t) {
  const W = G.W;
  // everything is dug, but the quay or the breakwater is not high enough yet: dredge on, and then stones from the store
  if (w.cs.every(q => q) && !w.fs.every(q => q) && !t.people.some(p => p.earth && p.dig === w.id)) {
    let lack = 0; for (let z = 0; z < w.f.length; z++) if (!w.fs[z]) lack += Math.max(0, w.fe[z] - G.elev[w.f[z]]); const m = w.c.length; if (lack > 0) moreEarth(t, w, lack); else for (let z = 0; z < w.f.length; z++) if (!w.fs[z]) w.fs[z] = 1;
    if (w.c.length === m && lack > 0) { const k = Math.min(Math.ceil(lack / 9), Math.max(0, Math.floor((t.stone - 12) * 0.5))); if (k > 0) { t.stone -= k; w.uit += k * 9; workTip(w, 0, k * 9); } }
  }
  if (!w.half && w.uit > 0 && w.cs.filter(q => q).length * 2 > w.cs.length) { w.half = 1; if (w.k === 'haven') addLog('golf', `De nieuwe haven van ${t.name} is half uitgegraven. Van de aarde groeit een dam de zee in`, w.c[0] % W, (w.c[0] / W) | 0, 2); }
  if (w.cs.every(q => q) && w.fs.every(q => q === 2)) workOpen(w, t);
}
function workOpen(w, t) {
  heapKeep(w);
  if (w.k === 'wal') return vestOpen(w, t);
  /* a basin dug beside a lake is filled by the lake, one beside the sea by the sea */
  let wk = w.wt || T.SHALLOW; if (!w.wt) for (const i of w.c) for (const o of [1, -1, G.W, -G.W]) if (G.terr[i + o] === T.LAKE) wk = T.LAKE;
  w.st = 2; w.t1 = S.time; let sea = 0; for (let z = 0; z < w.c.length; z++) { const i = w.c[z]; if (w.ck[z] !== 0) continue; if (!isWater(G.terr[i])) { landShoo(i); G.pit[i] = 0; G.str[i] = 0; G.wear[i] = 0; terrBox(i, wk); } G.pit[i] = 0; kadSet(i, 0); calcCost(i); sea = i; }
  S.works = S.works.filter(q => q.st === 1 || S.time - (q.t1 || 0) < DAY); for (const p of S.people) if (p.dig === w.id) { p.dig = 0; p.earth = 0; } G.dirtyE = G.dirtyB = true; _ya = null; if (sea) fx('inflow', sea % G.W + 0.5, ((sea / G.W) | 0) + 0.5, 3); if (typeof havenReady === 'function' && w.k === 'haven') havenReady(w, t);
}
/* everything at once, for tests and for the pictures */
function workRush(w) { const t = S.tById.get(w.town); for (let g = 0; g < 20000 && w.cs.some(q => !q); g++) { const z = w.cs.findIndex(q => !q), n = workDig(w, z, 9); if (n) workTip(w, 0, n); else w.cs[z] = 1; } for (let z = 0; z < w.f.length; z++) if (w.fs[z] !== 2) { w.fs[z] = 2; madeGround1(w.f[z], w.fk[z]); } workOpen(w, t); }
/* how the books stand: earth dug, heaped up, and under way in barrows */
function workBooks(w) { let u = 0; for (const p of S.people) if (p.earth && p.dig === w.id) u += p.earth; return { uit: w.uit, gestort: w.inn, onderweg: u, verschil: w.uit ? Math.abs(w.uit - w.inn - u) / w.uit : 0 }; }
/* the hills and ridges of earth that was left over: tracks of the barrows fade within two years, then grass, bushes and trees take them over. S.heaps = [{ i: tiles, t: since }] */
function heapKeep(w) { const L = w.f.filter((i, z) => !w.fk[z]); if (L.length > 6 && !w.fort) (S.heaps || (S.heaps = [])).push({ i: L, t: S.time }); }
function heapsDay() {
  if (!S.heaps || !S.heaps.length) return; const d = dayNow(); for (const h of S.heaps) { const age = (S.time - h.t) / YEAR, L = h.i, n = L.length; if (age < 0.8) continue; for (let k = d % 3; k < n; k += 3) { const i = L[k]; if (G.str[i] || G.bld[i] || isWater(G.terr[i])) continue; if (G.road[i] && G.road[i] !== 3) { setRoad(i, 0); G.wear[i] = 60; calcCost(i); } else if (G.wear[i] > 60) { G.wear[i] -= 40; G.dirtyB = true; } }
    if (age > 1.6 && (CN === 0 || CN === 2) && !(S.frost > 0.4)) for (let q = 0; q < 1 + n / 60; q++) { const i = L[(hash2(h.t | 0, d * 7 + q) * n) | 0]; if (G.feat[i] || G.str[i] || G.road[i] || G.bld[i] || !TERR[G.terr[i]].build || G.terr[i] === T.DESERT || G.terr[i] === T.BEACH || hash2(i, 77) > 0.3) continue; const tp = G.temp[i]; setFeat(i, hash2(i, 5) < 0.4 ? F.BUSH : tp < 95 ? F.PINE : tp > 178 ? F.ACACIA : hash2(i, 9) < 0.5 ? F.OAK : F.BIRCH, 40); } }
  S.heaps = S.heaps.filter(h => S.time - h.t < YEAR * 9);
}
{ const f = faithDay; faithDay = function () { f(); heapsDay(); }; }
{ const f = townDay; townDay = function (t) { f(t); if (t.people.length && S.tById.get(t.id) === t) { if (S.works && S.works.length) worksDay(t); if (typeof havenDay === 'function') havenDay(t); } }; }
