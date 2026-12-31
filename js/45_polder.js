'use strict';
/* Polders: new land out of the shallow sea. The people of a town at the coast lay a ring dyke around a piece of shallow water (earthwork, 43_works.js), build windmills on it and pump it dry.
   What appears is fat clay, lower than the sea, in long strips between ditches. Because it lies so low the dyke has to hold: when a bomb, a quake or a flood breaks it the water runs in,
   tile after tile. Then the town mends the dyke and starts pumping all over again.

   S.polder = [{ id, n: name, town, t0: begun, st: 0 the dyke is being made, 1 pumping, 2 dry, 3 the water runs in, 4 under water, waiting for repair,
     b: [x0, y0, x1, y1], dir: where the land is (0 north 1 east 2 south 3 west), rd: row or column of the road, i: tiles inside, those that fall dry first in front, d: tiles of the dyke in the order in which they are made,
     ml: places of the mills (top left tile), w: number of the work, k: how many tiles of i are dry, t1: dry since, f: the water that runs in { q: [tile, distance, ...], k, T } }] */
const POLDERS = [[22, 12], [20, 10], [18, 9], [16, 8], [13, 7], [12, 20], [10, 18], [9, 16], [8, 14], [7, 12]], POLDER_H = 118, POLDER_LOW = 90, POLDER_PUMP = 9;
const POLDERNAAM = ['Zwanen', 'Riet', 'Kievits', 'Lepelaars', 'Zilver', 'Klei', 'Noorder', 'Zuider', 'Konings', 'Meeuwen', 'Otter', 'Wilgen', 'Zoute', 'Ganzen', 'Reiger', 'Molen', 'Nieuwe', 'Slik', 'Wulpen', 'Grote'];
const poldersOf = t => (S.polder || []).filter(p => p.town === t.id), polderOn = p => p.st < 5;
function polderName() { const on = new Set((S.polder || []).map(p => p.n)); for (let k = 0; k < 30; k++) { const a = pick(POLDERNAAM), los = a === 'Zoute' || a === 'Nieuwe' || a === 'Grote', n = 'de ' + (los ? a + ' ' + cap1(pick(['polder', 'waard', 'koog'])) : a + pick(['polder', 'polder', 'waard', 'koog'])); if (!on.has(n)) return n; } return 'de Lage Polder'; }

/* water that is shallow enough to be shut in */
const polderShoal = i => (G.terr[i] === T.SHALLOW || G.terr[i] === T.SEA || G.terr[i] === T.LAKE && !G.pit[i] && G.elev[i] < 97 && G.region[i] < 0 && G.waterSize[-G.region[i]] > 160) && G.elev[i] >= 66;
/* where: a piece of shallow water against the coast, away from harbours, river mouths and other people's shores */
function polderSite(t) {
  const g = G, W = g.W, R = 38, x0 = Math.max(4, t.x - R), y0 = Math.max(4, t.y - R), w = Math.min(W - 5, t.x + R) - x0 + 1, h = Math.min(g.H - 5, t.y + R) - y0 + 1, w1 = w + 1, reg = regOf(t), A = new Int32Array(w1 * (h + 1)), B = new Int32Array(w1 * (h + 1)), D = new Int32Array(w1 * (h + 1)), V = new Int32Array(w1 * (h + 1)), no = new Uint8Array(w * h);
  const block = (X, Y, r) => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const x = X + u - x0, y = Y + v - y0; if (x >= 0 && y >= 0 && x < w && y < h) no[y * w + x] = 1; } };
  for (const q of S.towns) { if (Math.abs(q.x - t.x) > 90 || Math.abs(q.y - t.y) > 90) continue; for (const hq of havens(q)) { const b = hq.b, m = hq.st > 2 || hq.w ? 7 : 5; for (let y = b[1] - m; y <= b[3] + m; y++) for (let x = b[0] - m; x <= b[2] + m; x++) { const X = x - x0, Y = y - y0; if (X >= 0 && Y >= 0 && X < w && Y < h) no[Y * w + X] = 1; } } for (const b of q.blds) if (b.type === 'port' || b.type === 'fish') block(b.x, b.y, b.type === 'port' ? 6 : 3); for (const v of vestsOf(q)) for (const i of v.m || []) block(i % W, (i / W) | 0, 2); }
  for (const p of S.polder || []) for (const i of p.d) block(i % W, (i / W) | 0, 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + y0) * W + x + x0; if (g.terr[i] === T.RIVER) block(x + x0, y + y0, 2); else if (g.kad && g.kad[i] || g.pit[i] && isWater(g.terr[i]) || isWater(g.terr[i]) && g.own[i] && g.own[i] !== t.id) no[y * w + x] = 1; }
  for (let y = 0; y < h; y++) { let a = 0, b = 0, d = 0, e = 0; for (let x = 0; x < w; x++) { const i = (y + y0) * W + x + x0, z = polderShoal(i), l = !isWater(g.terr[i]); if (z) a++; else if (!l) d++; else if (g.region[i] !== reg || g.own[i] && g.own[i] !== t.id) e++; if (no[y * w + x] && z) b++; const k = (y + 1) * w1 + x + 1; A[k] = A[k - w1] + a; B[k] = B[k - w1] + b; D[k] = D[k - w1] + d; V[k] = V[k - w1] + e; } }
  const sum = (M, x, y, a, b) => M[(y + b) * w1 + x + a] - M[y * w1 + x + a] - M[(y + b) * w1 + x] + M[y * w1 + x], C = [];
  for (const [a, b] of POLDERS) for (let y = 1; y + b < h - 1; y += 1) for (let x = 1 + (y & 1); x + a < w - 1; x += 2) {
    if (sum(B, x, y, a, b)) continue; const z = sum(A, x, y, a, b), n = a * b, dp = sum(D, x, y, a, b); if (z < n * 0.45 || z > n * 0.95 || dp > n * 0.35 || sum(V, x, y, a, b) > (n - z - dp) * 0.3) continue;
    const land = (x, y, a, b) => a * b - sum(A, x, y, a, b) - sum(D, x, y, a, b), sides = [land(x, y, a, 1), land(x + a - 1, y, 1, b), land(x, y + b - 1, a, 1), land(x, y, 1, b)], per = [a, b, a, b]; let d = 0; for (let k = 1; k < 4; k++) if (sides[k] / per[k] > sides[d] / per[d]) d = k; if (sides[d] < per[d] * 0.5) continue; const len = 2 * (a + b) - sides[0] - sides[1] - sides[2] - sides[3], dd = Math.hypot(x + x0 + a / 2 - t.x, (y + y0 + b / 2 - t.y));
    if (z > 50 + t.people.length * 1.5) continue; const s = len * 1.2 - z * 0.75 + dd * 0.75 + hash2(x + t.id, y) * 3; C.push([s, x + x0, y + y0, x + x0 + a - 1, y + y0 + b - 1, d]);
  }
  /* the best one that can really be made and leaves the ships their way out */
  C.sort((a, b) => a[0] - b[0]); let best = null, bs = 1e9; for (let k = 0, n = 0; k < C.length && n < 48; k += 1 + (n >> 3), n++) { const P = polderPlan(t, C[k].slice(1)); if (!P) continue; const s = P.d.length * 1.2 - P.i.length * 0.75 + Math.hypot((P.b[0] + P.b[2]) / 2 - t.x, (P.b[1] + P.b[3]) / 2 - t.y) * 0.75; if (s < bs && polderFree(t, P)) { bs = s; best = P; } } return best;
}
/* the plan on that place: which tiles become dyke and which land. The corners are round, and where the sea falls away the dyke follows the edge of the shoal */
function polderPlan(t, Q) {
  const g = G, W = g.W, [x0, y0, x1, y1, dir] = Q, in0 = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && Math.min(x - x0, x1 - x) + Math.min(y - y0, y1 - y) >= 2, P0 = new Map(), inP = (x, y) => { if (!in0(x, y)) return false; const k = y * W + x; let r = P0.get(k); if (r !== undefined) return r; let c = 0, m = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!in0(x + u, y + v)) continue; m++; const i = k + u + v * W; if (!isWater(g.terr[i]) || polderShoal(i)) c++; } r = c * 2 > m; P0.set(k, r); return r; }, wat = i => isWater(g.terr[i]), D = [], I = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (!inP(x, y) || !wat(i)) continue; let edge = 0; for (const [a, b] of DIR8) if (!inP(x + a, y + b) && wat(i + a + b * W)) edge = 1; (edge ? D : I).push(i); }
  if (I.length < 34 || D.length < 12) return null;
  /* begin at the shore and work outwards from both sides, so that everybody can walk over what is ready */
  const on = new Set(D), seen = new Set(), q = []; for (const i of D) if ([1, -1, W, -W].some(o => !wat(i + o) && g.region[i + o] === regOf(t))) { seen.add(i); q.push(i); } if (q.length < 2) return null; for (let z = 0; z < q.length; z++) for (const [a, b] of DIR8) { const j = q[z] + a + b * W; if (on.has(j) && !seen.has(j)) { seen.add(j); q.push(j); } } if (q.length !== D.length) return null;
  const rd = dir % 2 ? (y0 + y1) >> 1 : (x0 + x1) >> 1; I.sort((a, b) => g.elev[b] - g.elev[a]); return { i: I, d: q, b: [x0, y0, x1, y1], dir, rd, wt: g.terr[I[0]] === T.LAKE ? T.LAKE : T.SHALLOW };
}
/* the ships of the neighbourhood must still be able to reach the open sea */
function polderFree(t, P) {
  const g = G, W = g.W, shut = new Set([...P.i, ...P.d]); for (const q of S.towns) { const b = q.blds.find(b => b.type === 'port'), s = q.hv && q.hv.b ? nearestTile((q.hv.b[0] + q.hv.b[2]) / 2, (q.hv.b[1] + q.hv.b[3]) / 2, 9, i => shipWater(i) && g.region[i] < 0) : b ? nearestTile(b.x + 1, b.y + 1, 8, i => shipWater(i) && g.region[i] < 0) : -1; if (s < 0 || Math.abs(q.x - t.x) > 70 || Math.abs(q.y - t.y) > 70 || shut.has(s)) continue;
    const seen = new Set([s]), Q = [s]; for (let z = 0; z < Q.length && Q.length < 900; z++) for (const o of [1, -1, W, -W]) { const j = Q[z] + o; if (seen.has(j) || shut.has(j) || j < 0 || j >= g.N || !shipWater(j)) continue; seen.add(j); Q.push(j); } if (Q.length < 900 && g.waterSize[-g.region[s]] >= 900) return false; } return true;
}
let _polderIn = null;
/* the bottom of the sea is dredged outside the ring, not inside it */
{ const f = moreEarth; moreEarth = function (t, w, lack) { const p = w.k === 'polder' && (_polderIn || (S.polder || []).find(q => q.w === w.id)); if (!p) return f(t, w, lack); const n = w.c.length; w.c.push(...p.i); const r = f(t, w, lack), more = w.c.slice(n + p.i.length); w.c.length = n; w.c.push(...more); return r; }; }
function polderStart(t) {
  const P = polderSite(t); if (!P) return null; const p = Object.assign({ id: S.nid++, n: polderName(), town: t.id, t0: S.time, st: 0, ml: [], w: 0, k: 0, t1: 0, f: null }, P);
  _polderIn = p; const w = workStart(t, 'polder', [], p.d.map(i => [i, POLDER_H, KD.dijk])); _polderIn = null; p.w = w.id; (S.polder || (S.polder = [])).push(p); _ya = null;
  addLog('golf', `${t.name} gaat land maken uit de zee. Eerst komt er een dijk om het ondiepe water van ${p.n}`, (p.b[0] + p.b[2]) >> 1, (p.b[1] + p.b[3]) >> 1, BIG(3)); return p;
}
/* two mills or more on mounds inside the dyke, as far apart as possible */
function polderMills(p) {
  const W = G.W, I = new Set(p.i), D = new Set(p.d), n = clamp(Math.round(p.i.length / 60), 1, 4), C = []; for (const i of p.i) { const L = [i, i + 1, i + W, i + W + 1]; if (!L.every(j => I.has(j))) continue; const x = i % W, y = (i / W) | 0; if (p.dir % 2 ? y <= p.rd && y + 1 >= p.rd : x <= p.rd && x + 1 >= p.rd) continue; let c = 0; for (let v = -1; v < 3; v++) for (let u = -1; u < 3; u++) if (D.has(i + u + v * W)) c++; if (c > 1) C.push([i, c]); }
  C.sort((a, b) => b[1] - a[1] || a[0] - b[0]); p.ml = []; const far = i => { const [x0, y0, x1, y1] = p.b, x = i % W, y = (i / W) | 0; return [x - x0, x1 - x, y - y0, y1 - y][[2, 1, 3, 0][p.dir]]; }; while (p.ml.length < n && C.length) { let b = null, bs = -1e9; for (const [i, c] of C) { let d = 14; for (const j of p.ml) d = Math.min(d, Math.hypot(i % W - j % W, ((i / W) | 0) - ((j / W) | 0))); if (p.ml.length && d < 5) continue; const s = d + c * 0.4 + far(i) * 0.12; if (s > bs) { bs = s; b = i; } } if (b === null) break; p.ml.push(b); }
}
const polderMound = i => { const g = G; if (isWater(g.terr[i])) { landShoo(i); terrBox(i, T.GRASS); } g.elev[i] = POLDER_H - 14; g.pit[i] = 0; g.wear[i] = 200; calcCost(i); };
/* the ring is closed */
function polderRing(p, t) {
  p.w = 0; p.st = 1; p.k = 0; const W = G.W, first = !p.ml.length; if (first) polderMills(p); const on = new Set(); for (const m of p.ml) for (const o of [0, 1, W, W + 1]) on.add(m + o); if (first) p.i = p.i.filter(i => !on.has(i)); for (const i of on) if (!G.bld[i]) polderMound(i); G.dirtyE = G.dirtyB = true; polderBuild(p, t);
  addLog('golf', first ? `De dijk om ${p.n} is dicht. Nu bouwt ${t.name} molens om het water weg te malen` : `De dijk van ${p.n} is hersteld. De molens draaien weer`, (p.b[0] + p.b[2]) >> 1, (p.b[1] + p.b[3]) >> 1, 2);
}
function polderBuild(p, t) { for (const m of p.ml) { const b = G.bld[m] && S.bById.get(G.bld[m]); if (b) continue; if (t.wood < 14 || [0, 1, G.W, G.W + 1].some(o => isWater(G.terr[m + o]) || G.bld[m + o])) continue; const h = startB(t, 'mill', { at: m }); if (h) { h.pm = p.id; h.race = t.race; } return; } }
{ const f = workOpen; workOpen = function (w, t) { f(w, t); if (w.k !== 'polder') return; const p = (S.polder || []).find(q => q.w === w.id); if (p) polderRing(p, t); }; }

/* ---- the land inside: a road from the shore, strips of fields across it and a ditch after every strip */
const polderRoad = (p, i) => (p.dir % 2 ? ((i / G.W) | 0) === p.rd : i % G.W === p.rd);
/* 0 = land, 1 = ditch from top to bottom, 2 = ditch from left to right */
function polderDitch(p, i) { const x = i % G.W, y = (i / G.W) | 0; if (polderRoad(p, i)) return 0; return p.dir % 2 ? ((x - p.b[0]) % 3 === 1 ? 1 : 0) : ((y - p.b[1]) % 3 === 1 ? 2 : 0); }
function polderDry(p, i) { const g = G; if (!isWater(g.terr[i])) return; g.elev[i] = POLDER_LOW + (hash2(i, 3) * 2 | 0); g.pit[i] = 0; terrBox(i, T.GRASS); g.wear[i] = 230; g.moist[i] = Math.max(g.moist[i], 190); if (polderRoad(p, i)) { g.str[i] = 2; const t = S.tById.get(p.town); if (t && t.pl) addStr(t.pl, i); setRoad(i, 5); } calcCost(i); }
function polderWet(p, i, hard) {
  const g = G; if (isWater(g.terr[i])) return; const b = g.bld[i] && S.bById.get(g.bld[i]); if (b) { if (b.type === 'mill' && !hard) return; removeBuilding(b, b.type !== 'field', true); } const x = i % g.W + 0.5, y = ((i / g.W) | 0) + 0.5; near(x, y, 0.8, false, q => { if (q.inside || q.held) return; q.hp -= rrange(4, 26); if (q.hp <= 0) die(q, 'vloed'); });
  landShoo(i); if (g.str[i] && g.str[i] < 5) { g.str[i] = 0; const t = S.tById.get(p.town); if (t && t.pl) { t.pl.str = t.pl.str.filter(j => j !== i); t.pl._s = null; } } terrBox(i, p.wt || T.SHALLOW); g.elev[i] = 86 + (hash2(i, 5) * 5 | 0); if (chance(0.2)) fx('splash', x, y); calcCost(i);
}
const dykeOk = i => G.kad && G.kad[i] === KD.dijk && !isWater(G.terr[i]) && G.elev[i] > 99;
/* the water comes in at tile j and spreads over the low land */
function polderBreak(p, j, why) {
  const W = G.W, on = new Set(p.i.filter(i => !isWater(G.terr[i]))), q = [], seen = new Set([j]); let Q = [[j, 0]]; if (!on.size) { p.st = 4; p.t = S.time; p.k = 0; return; }
  if (!on.has(j) && ![...DIR8].some(([a, b]) => on.has(j + a + b * W))) { let b = -1, bd = 1e9; for (const i of on) { const d = dist2(i % W, (i / W) | 0, j % W, (j / W) | 0); if (d < bd) { bd = d; b = i; } } Q = [[b, 1]]; seen.add(b); q.push(b, 1); }
  for (let z = 0; z < Q.length; z++) for (let k = 0; k < 8; k++) { const i = Q[z][0] + DIR8[k][0] + DIR8[k][1] * W; if (seen.has(i) || !on.has(i)) continue; seen.add(i); const a = Q[z][1] + (k < 4 ? 1 : 1.3) * (0.8 + hash2(i, 9) * 0.5); Q.push([i, a]); q.push(i, a); } for (const i of on) if (!seen.has(i)) q.push(i, 40);
  const L = []; for (let k = 0; k < q.length; k += 2) L.push([q[k], q[k + 1]]); L.sort((a, b) => a[1] - b[1]); p.st = 3; p.f = { q: L.flat(), k: 0, T: 0 }; fx('inflow', j % W + 0.5, ((j / W) | 0) + 0.5, 4); panic(j % W + 0.5, ((j / W) | 0) + 0.5, 0, 22, 12, 60);
  const t = S.tById.get(p.town); addLog('golf', why || `De dijk van ${p.n} breekt door! Het water stroomt ${p.i.length > 90 ? 'het hele lage land' : 'de polder'} in`, j % W, (j / W) | 0, BIG(5)); if (t) t.alarm = Math.max(t.alarm || 0, S.time + HOUR * 5);
}
function polderTick(dt) {
  const L = S.polder; if (!L || !L.length) return; for (const p of L) {
    if (p.st === 3 && p.f) { const f = p.f; f.T += dt; let n = 0; while (f.k < f.q.length && f.q[f.k + 1] * FLOWT <= f.T) { polderWet(p, f.q[f.k]); f.k += 2; n++; } if (n) G.dirtyE = G.dirtyB = true; if (f.k >= f.q.length) { p.st = 4; p.f = null; p.t = S.time; p.k = 0; } continue; }
    if (p.st !== 1 && p.st !== 2) continue; p.z = (p.z || 0) + dt; if (p.z < 1) continue; p.z = 0; for (const j of p.d) if (!dykeOk(j)) { if (p.st === 2 || p.k > 0) polderBreak(p, j); else { p.st = 4; p.t = S.time; } break; }
  }
}
TICKS.push(polderTick);
/* a wave that comes over the dyke does the same */
{ const f = tideHit; tideHit = function (q, i, a) { f(q, i, a); if (!S.polder) return; for (const p of S.polder) if (p.st === 2 && i % G.W >= p.b[0] && i % G.W <= p.b[2] && ((i / G.W) | 0) >= p.b[1] && ((i / G.W) | 0) <= p.b[3] && p.i.includes(i)) { p.over = (p.over || 0) + 1; if (p.over > 6) { p.over = 0; polderBreak(p, i, `De vloed slaat over de dijk van ${p.n}. Het lage land loopt onder`); } break; } }; }

/* ---- every day */
function polderDay(p, t) {
  const mills = p.ml.filter(m => { const b = G.bld[m] && S.bById.get(G.bld[m]); return b && b.type === 'mill' && b.prog >= 1; }).length; p.over = 0;
  if (p.st === 0 && !workById(p.w)) { p.st = 4; p.t = S.time; return; }
  if (p.st === 1) { if (mills < p.ml.length && !t.blds.some(b => b.pm === p.id && b.prog < 1)) polderBuild(p, t); if (!mills || S.frost > 1) return; const n = Math.ceil(mills * POLDER_PUMP * (0.7 + S.weather.wind * 0.6)); for (let k = 0; k < n && p.k < p.i.length; k++, p.k++) polderDry(p, p.i[p.k]); G.dirtyE = G.dirtyB = true; if (p.k < p.i.length) return;
    const again = p.t1; p.st = 2; p.t1 = S.time; addLog('golf', again ? `${cap1(p.n)} is weer droog. De boeren van ${t.name} beginnen opnieuw` : `${cap1(p.n)} is droog. ${t.name} heeft land gemaakt waar eerst de zee was`, (p.b[0] + p.b[2]) >> 1, (p.b[1] + p.b[3]) >> 1, BIG(again ? 3 : 5)); t.feast = Math.max(t.feast || 0, DN); t.nosite = null; return; }
  if (p.st === 4 && S.time - (p.t || 0) > DAY * 2 && !worksOf(t).length && !t.siege && t.food > t.eat && !hardNow()) {
    const bad = p.d.filter(i => !dykeOk(i)); if (bad.length > p.d.length * 0.8 && S.time - p.t0 > YEAR * 3 && p.t1) { p.st = 5; S.polder = S.polder.filter(q => q !== p); addLog('golf', `${t.name} geeft ${p.n} terug aan de zee`, p.b[0], p.b[1], 2); return; }
    for (const i of bad) if (G.pit[i] === 1) G.pit[i] = 0; if (!bad.length) { p.st = 1; p.k = 0; polderBuild(p, t); return; } _polderIn = p; const w = workStart(t, 'polder', [], bad.map(i => [i, POLDER_H, KD.dijk])); _polderIn = null; p.w = w.id; p.st = 0; addLog('golf', `${t.name} herstelt de dijk van ${p.n}`, bad[0] % G.W, (bad[0] / G.W) | 0, 1);
  }
}
/* who begins a polder: a town of people at the sea that is well fed and at peace, and not more than one for every ninety mouths */
function polderWish(t) {
  if (t.race !== RACE_HUMAN || (t.era || 0) < 2 || t.people.length < 64 || t.siege || hardNow() || CN === 3 || t.hunger > 0 || t.food < t.eat * 1.6 || (t.pono || 0) > S.time || worksOf(t).length || havens(t).some(h => h.w)) return false; const R = S.rById.get(t.realm); if (R && R.war) return false;
  const L = poldersOf(t); return L.length < 1 + (t.people.length / 90 | 0) && L.every(p => p.st === 2) && L.length < 4;
}
{ const f = townDay; townDay = function (t) {
  f(t); if (S.tById.get(t.id) !== t || !t.people.length) return; for (const p of poldersOf(t)) polderDay(p, t);
  if ((t.day + t.id) % 5 === 0 && polderWish(t) && !polderStart(t)) t.pono = S.time + YEAR * 12;
}; }
/* nobody is left to look after the mills: the water comes back slowly */
{ const f = dropTown; dropTown = function (t) { for (const p of poldersOf(t)) if (p.st === 2 || p.st === 1) { const o = S.towns.find(q => q !== t && q.race === RACE_HUMAN && dist2(q.x, q.y, t.x, t.y) < 3600); if (o) { p.town = o.id; continue; } if (p.i.length) polderBreak(p, p.i[p.i.length - 1], `Niemand maalt meer. ${cap1(p.n)} loopt langzaam vol`); } f(t); if (S.polder) S.polder = S.polder.filter(p => S.tById.has(p.town) || p.st === 3); }; }

/* ---- the fields: always two wide, along the ditches. They come before any other place */
function polderField(t) {
  const W = G.W; for (const p of S.polder || []) { if (p.town !== t.id || p.st !== 2 || S.time - p.t1 < YEAR * 0.5) continue; const [x0, y0, x1, y1] = p.b, on = p._on && p._on.n === p.i.length ? p._on : p._on = Object.assign(new Set(p.i), { n: p.i.length });
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (p.dir % 2 ? (x - x0) % 3 !== 2 || (y < p.rd ? (p.rd - y) % 2 : (y - p.rd - 1) % 2) : (y - y0) % 3 !== 2 || (x < p.rd ? (p.rd - x) % 2 : (x - p.rd - 1) % 2)) continue; const i = y * W + x, L = [i, i + 1, i + W, i + W + 1]; if (L.every(j => on.has(j) && !G.bld[j] && !G.str[j] && !G.pit[j] && !polderRoad(p, j) && !isWater(G.terr[j]) && G.cost[j] > 0)) return i; } }
  return -1;
}
{ const f = planSite; planSite = function (t, type) { if (type === 'field' && t.race === RACE_HUMAN && S.polder && S.polder.length) { const i = polderField(t); if (i >= 0) { if (t.pl) t.pl.way = null; return i; } } return f(t, type); }; findSite = planSite; }
/* the town plan leaves the polder alone: no houses, walls or graves there */
let _pland = null; function polderLand(i) { const L = S.polder; if (!L || !L.length) return false; const v = L.map(p => p.id).join(); if (!_pland || _pland.s !== S || _pland.v !== v) { _pland = new Set(); _pland.s = S; _pland.v = v; for (const p of L) { for (const j of p.i) _pland.add(j); for (const j of p.d) _pland.add(j); } } return _pland.has(i); }
{ const f = yards; let last = null, all = null, ver = null; yards = function () { const s = f(); if (!S.polder || !S.polder.length) return s; polderLand(0); if (s === last && ver === _pland) return all; last = s; ver = _pland; all = new Set(s); all.s = S; for (const i of _pland) all.add(i); return all; }; }
/* a town with new land grows more than it needs itself: the rest is traded */
{ const f = wantFields; wantFields = function (t) { const n = f(t); if (!S.polder || t.race !== RACE_HUMAN) return n; let a = 0; for (const p of S.polder) if (p.town === t.id && p.st === 2) a += p.i.length; return a ? n + Math.min(n + 6, a / 7 | 0) : n; }; }
/* which polder lies here? for the card of a tile */
const polderAt = i => (S.polder || []).find(p => i % G.W >= p.b[0] && i % G.W <= p.b[2] && ((i / G.W) | 0) >= p.b[1] && ((i / G.W) | 0) <= p.b[3] && (p.d.includes(i) || p.i.includes(i) || p.ml.some(m => m === i || m + 1 === i || m + G.W === i || m + G.W + 1 === i))) || null;
