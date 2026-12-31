'use strict';
/* What the player, as god, can do to the world. This file: life, land, reach, the list of all powers, gifts and weather, meddling.
   45_powers2.js has the older disasters, love, heroes and the hand; 45_wrath.js the great destroyers. The pictures are in 68_blasts.js. */

/* ---- life ---- */
/* newcomers: men and women in turn, about half of them already a couple, and in larger groups a child here and there */
function godPeople(race, x, y, n) {
  let made = 0, last = null; const R = RACES[race]; for (let k = 0; k < n * 14 && made < n; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (0.8 + Math.sqrt(n) * 0.95), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (!inb(X | 0, Y | 0) || !walkable(X, Y)) continue; const kid = n > 7 && made > 3 && last && last.spouse && chance(0.16), man = made % 2 === 0, p = mkPerson(race, kid ? chance(0.5) : man, X, Y, kid ? R.adult * (0.2 + rnd() * 0.6) : R.adult + 1 + rnd() * R.adult * 0.9, kid ? { fam: last.fam } : {}); p.wait = S.time + 2 + rnd() * 3; life(p, 'verscheen op een dag uit het niets');
    if (kid) { const q = S.pById.get(last.spouse), ma = last.male ? q : last, pa = last.male ? last : q; if (ageOf(ma) - ageOf(p) > R.adult * 0.7) { p.ma = ma.id; p.maN = fullName(ma); p.pa = pa.id; p.paN = fullName(pa); ma.kids.push({ id: p.id, n: p.name }); pa.kids.push({ id: p.id, n: p.name }); } else p.born = S.time - (R.adult + 0.5) * YEAR; }
    else if (!man && last && !last.spouse && last.male && chance(0.55) && fancies(p) === 1 && fancies(last) === 0) { p.spouse = last.id; last.spouse = p.id; if (chance(0.5)) { p.x = clamp(last.x + 0.5, 1, G.W - 2); p.y = last.y; if (!walkable(p.x, p.y)) { p.x = X; p.y = Y; } } life(p, `kwam samen met ${last.name}`); life(last, `kwam samen met ${p.name}`); } if (!kid) last = p; made++; fx('spawn', X, Y); }
  if (made) { S.gods++; if (!S.peopleSeen) S.peopleSeen = {}; if (!S.peopleSeen[race]) { S.peopleSeen[race] = 1; addLog('ster', `De eerste ${RACES[race].many.toLowerCase()} betreden de wereld`, x, y, BIG(9)); } } return made;
}
function godAnimal(k, x, y, n) { if (k === 'draak' && typeof threatDeed === 'function') threatDeed(k, x, y, 6); if (typeof faunaPlace === 'function') return faunaPlace(k, x, y, n); let m = 0; for (let z = 0; z < n * 10 && m < n; z++) { const X = x + rrange(-1.5, 1.5), Y = y + rrange(-1.5, 1.5); if (k !== 'draak' && !walkable(X, Y)) continue; const a = mkAnimal(k, X, Y, SPEC[k].life * 0.15); a.day = dayNow(); m++; fx('spawn', X, Y); if (k === 'draak') { a.until = S.time + DAY * 1.6; addLog('draak', `De draak ${a.name} daalt neer uit de hemel`, x, y, BIG(9)); break; } } return m; }

/* ---- shaping the land ---- */
const LANDTOOLS = {
  hoger: 'Land omhoog', lager: 'Land omlaag', bos: 'Bos', gras: 'Grasland', bloem: 'Bloemen', zand: 'Woestijn', sneeuw: 'Sneeuw', moeras: 'Moeras', berg: 'Gebergte', rivier: 'Water', rots: 'Rotsen', erts: 'IJzererts', goud: 'Goud', struik: 'Bessen', wis: 'Kaal maken',
};
function drownAt(i) { const x = i % G.W, y = (i / G.W) | 0, b = G.bld[i] && S.bById.get(G.bld[i]); if (b) { if (b.type === 'fire') { const t = S.tById.get(b.town); if (t) { for (const p of t.people.slice()) { leaveTown(p); p.wait = S.time + 2; p.path = null; p.g = ''; } dropTown(t); } } else removeBuilding(b); } near(x + 0.5, y + 0.5, 0.8, false, p => { const j = nearestTile(x, y, 5, q => G.cost[q] > 0); if (j >= 0 && chance(0.8)) { p.x = j % G.W + 0.5; p.y = ((j / G.W) | 0) + 0.5; p.path = null; p.g = ''; p.t = 0.2; p.inside = 0; } else { p.hp = 0; die(p, 'verdronken'); } }); near(x + 0.5, y + 0.5, 0.7, true, a => { if (a.k !== 'draak' && !beastFloats(a)) killAnimal(a, true); }); }
function baseTerr(i) { const tp = G.temp[i] / 255, ms = G.moist[i] / 255; if (tp < 0.15) return T.SNOW; if (tp < 0.27) return T.TUNDRA; if (tp < 0.7) return ms > 0.62 ? T.MEADOW : T.GRASS; return ms < 0.38 ? T.DESERT : T.SAVANNA; }
/* a hand-made river tile is drawn as one dot of river line */
function riverDot(x, y) { if (!G.riv) G.riv = []; const X = x + 0.5, Y = y + 0.5; if (!G.riv.some(q => q.length === 6 && q[0] === X && q[1] === Y)) G.riv.push([X, Y, 0.62, X, Y, 0.62]); }
/* raising and lowering speak the same language as blowing up (js/41_land.js): real heights, water that flows in, pits that fill with rain. Villages are spared */
function shapeLand(tool, cx, cy, r) {
  const e = landHeight(cx, cy), B = landBands(), wet = isWater(G.terr[clampY(cy) * G.W + clampX(cx)]); if (tool === 'lager') return lowerLand(cx, cy, r * 1.1 + 0.3); let R = r * 1.2 + 0.4, h = tool === 'berg' ? clamp((wet ? B[0] + 14 - e : B[2] + 28 - e) * 0.55, 9, 90) : wet ? 17 : 7, top = 0, nb = 99;
  disc(cx, cy, R + 1.5, (i, x, y, d) => { if (G.bld[i]) { if (d < nb) nb = d; if (d < R && G.elev[i] > top) top = G.elev[i]; } }); if (tool === 'berg') { R = Math.min(R, nb - 0.9); if (R < 0.8) return 0; } else if (top) { h = Math.min(h, B[1] - 2 - top); if (h < 1) return 0; }
  const n = landRaise(cx, cy, R, h); if (n && tool === 'berg') disc(cx, cy, R, i => { if (G.terr[i] === T.MOUNTAIN && !G.feat[i] && !G.bld[i] && rnd() < 0.02) setFeat(i, F.IRON, 255); }); return n;
}
function lowerLand(cx, cy, R) {
  const old = []; disc(cx, cy, R + 1, i => old.push(i, G.terr[i], G.feat[i], G.grow[i], G.road[i])); const n = landDig(cx, cy, R, 8, { rim: 0, burn: 0, keep: 1, ground: T.GRASS });
  for (let k = 0; k < old.length; k += 5) { const i = old[k], t = old[k + 1], f = old[k + 2]; if (isWater(G.terr[i])) continue; if (!isWater(t) && t < T.HILL || t === T.ASH) { if (G.terr[i] !== t) setTerr(i, t); } else if (G.terr[i] === T.GRASS && t !== T.GRASS) setTerr(i, baseTerr(i)); if (f && !G.feat[i] && !G.bld[i]) setFeat(i, f, old[k + 3]); if (old[k + 4] && !G.road[i] && !G.bld[i]) setRoad(i, old[k + 4]); } sinkHouses(cx, cy, R + 3); return n;
}
/* the surface of the water next to a dug tile, or 0 when it is dry all around */
function waterBeside(i) { let m = 0; for (const d of [1, -1, G.W, -G.W]) { const j = i + d, t = G.terr[j]; if (!isWater(t)) continue; let v = t <= T.SHALLOW ? SEA_LEVEL : G.elev[j] + 1; if (t === T.LAKE && G.pit[j]) for (const p of S.pits || []) if (p.w > v && dist2(p.x, p.y, j % G.W + 0.5, ((j / G.W) | 0) + 0.5) <= (p.r + 1) * (p.r + 1)) v = p.w; if (v > m) m = v; } return m; }
/* a building whose ground lies under water does not stay afloat: it goes down with a splash. The village moves its square to dry land, or everybody flees */
function sinkHouses(x, y, r) {
  if (!G.pit) return 0; const W = G.W, hearts = [], tiles = []; let n = 0;
  for (let round = 0; round < 6; round++) { let c = 0; for (const b of S.buildings.slice()) {
    if (x !== undefined && (Math.abs(b.x - x) > r + 3 || Math.abs(b.y - y) > r + 3) || hearts.includes(b)) continue; let wet = 0; for (let v = 0; v < b.h && !wet; v++) for (let u = 0; u < b.w; u++) { const i = (b.y + v) * W + b.x + u; if (G.pit[i] && G.elev[i] < waterBeside(i)) { wet = 1; break; } } if (!wet) continue; c++; n++; if (b.type === 'fire') { hearts.push(b); continue; }
    const X = b.x + b.w / 2, Y = b.y + b.h / 2; if (n < 40) fx('plons', X, Y, Math.min(1.1, b.w * 0.35)); for (const p of S.people) if (p.inside === b.id) { p.inside = 0; p.hp = Math.max(1, p.hp * 0.75); p.x = X; p.y = Y; } removeBuilding(b, b.type !== 'field'); tiles.length = 0; for (let v = 0; v < b.h; v++) for (let u = 0; u < b.w; u++) tiles.push((b.y + v) * W + b.x + u);
    for (const i of tiles) { const l = waterBeside(i); G.scorch[i] = 0; if (G.elev[i] < l) { if (G.feat[i]) setFeat(i, 0, 0); landShoo(i); setTerr(i, l <= SEA_LEVEL && G.elev[i] < SEA_LEVEL - 9 ? T.SHALLOW : T.LAKE); } } } if (!c) break; }
  for (const b of hearts) { const t = S.tById.get(b.town), i = b.y * W + b.x, l = waterBeside(i); if (!t) continue; if (!moveHeart(t, b.x + 0.5, b.y + 0.5, 1.4, 'water')) { addLog('golf', `${t.name} verdwijnt onder water`, t.x, t.y, BIG(6)); lostTown(t, t.x + 0.5, t.y + 0.5); } if (!G.bld[i] && l) { if (G.feat[i]) setFeat(i, 0, 0); landShoo(i); setTerr(i, T.LAKE); } } if (n) { G.dirtyA = G.dirtyB = true; S.blow = { k: 'water', t: S.time }; } return n;
}
function godLand(tool, cx, cy, r) {
  if ((tool === 'hoger' || tool === 'lager' || tool === 'berg') && typeof landRaise === 'function') return shapeLand(tool, cx, cy, r);
  const n = RING.upto(r); let ch = 0, rv = 0;
  for (let k = 0; k < n; k++) {
    const dx = RING.dx[k], dy = RING.dy[k], d = Math.sqrt(dx * dx + dy * dy); if (d > r + 0.3) continue; const x = (cx | 0) + dx, y = (cy | 0) + dy; if (x < 1 || y < 1 || x >= G.W - 1 || y >= G.H - 1) continue; const i = y * G.W + x, t = G.terr[i], wat = isWater(t); if (d > r * 0.6 && rnd() < 0.35) continue;
    if (tool === 'hoger') { const e = Math.min(255, G.elev[i] + 9); if (wat) { if (t === T.DEEP) { setTerr(i, T.SEA); G.elev[i] = 60; } else if (t === T.SEA) { setTerr(i, T.SHALLOW); G.elev[i] = 84; } else { setTerr(i, t === T.RIVER || t === T.LAKE ? baseTerr(i) : T.BEACH); G.elev[i] = Math.max(100, e); } } else { G.elev[i] = e; if (t === T.BEACH) setTerr(i, baseTerr(i)); else if (e > 232 && !G.bld[i]) setTerr(i, T.PEAK); else if (e > 200 && t !== T.PEAK && !G.bld[i]) { setTerr(i, T.MOUNTAIN); if (isTree(G.feat[i])) setFeat(i, 0, 0); } else if (e > 164 && t !== T.MOUNTAIN && t !== T.PEAK) setTerr(i, T.HILL); } ch++; }
    else if (tool === 'lager') { if (t === T.PEAK) { setTerr(i, T.MOUNTAIN); G.elev[i] = 215; } else if (t === T.MOUNTAIN) { setTerr(i, T.HILL); G.elev[i] = 175; } else if (t === T.HILL) { setTerr(i, baseTerr(i)); G.elev[i] = 140; } else if (!wat && t !== T.BEACH) { G.elev[i] = Math.max(100, G.elev[i] - 16); if (G.elev[i] <= 104) setTerr(i, T.BEACH); } else if (t === T.BEACH || t === T.RIVER || t === T.LAKE) { drownAt(i); setTerr(i, T.SHALLOW); G.elev[i] = 86; } else if (t === T.SHALLOW) { setTerr(i, T.SEA); G.elev[i] = 62; } else { setTerr(i, T.DEEP); G.elev[i] = 25; } ch++; }
    else if (tool === 'rivier') { if (!wat && t !== T.PEAK) { drownAt(i); if (!G.flow) G.flow = new Uint8Array(G.N); G.flow[i] = 150; G.elev[i] = Math.max(98, G.elev[i] - 5); setTerr(i, r < 1.6 ? T.RIVER : T.LAKE); if (r < 1.6) riverDot(x, y); ch++; } }
    else if (tool === 'berg') { if (!wat && !G.bld[i]) { const c = d < r * 0.35 && r > 2; G.elev[i] = Math.max(G.elev[i], c ? 236 : 205); setFeat(i, rnd() < 0.05 ? F.IRON : 0, 255); setTerr(i, c ? T.PEAK : d > r * 0.8 ? T.HILL : T.MOUNTAIN); ch++; } }
    else if (wat) continue;
    else if (tool === 'bos') { if (t === T.MOUNTAIN || t === T.PEAK || G.bld[i] || G.road[i]) continue; if (t === T.GRASS || t === T.MEADOW || t === T.ASH) setTerr(i, G.temp[i] > 190 ? T.JUNGLE : T.FOREST); else if (t === T.SAVANNA || t === T.DESERT) setTerr(i, T.JUNGLE); if (!G.feat[i] && rnd() < 0.7) { setFeat(i, wildTree(G.terr[i], G.temp[i]), 40 + rint(150)); ch++; } }
    else if (tool === 'struik' || tool === 'rots' || tool === 'erts' || tool === 'goud') { if (t === T.PEAK || G.bld[i] || G.road[i] >= 2 || isTree(G.feat[i]) || rnd() < 0.55) continue; setFeat(i, tool === 'struik' ? F.BUSH : tool === 'rots' ? F.ROCK : tool === 'erts' ? F.IRON : F.GOLD, 255); ch++; }
    else if (tool === 'wis') { if (G.feat[i] && !G.bld[i]) { setFeat(i, 0, 0); ch++; } }
    else { const to = { gras: T.GRASS, bloem: T.MEADOW, zand: T.DESERT, sneeuw: T.SNOW, moeras: T.SWAMP }[tool]; if (to === undefined || t === to) continue; if (tool === 'moeras' && G.bld[i]) continue; if (t === T.MOUNTAIN || t === T.PEAK) G.elev[i] = 140; if (tool === 'sneeuw') G.temp[i] = Math.min(G.temp[i], 30); if (tool === 'zand') { G.temp[i] = Math.max(G.temp[i], 185); G.moist[i] = Math.min(G.moist[i], 70); if (isTree(G.feat[i]) && rnd() < 0.8) setFeat(i, 0, 0); } if (tool === 'gras' || tool === 'bloem') { G.temp[i] = clamp(G.temp[i], 85, 175); G.moist[i] = Math.max(G.moist[i], 130); } setTerr(i, to); if (tool === 'bloem' && !G.feat[i] && rnd() < 0.4) setFeat(i, F.FLOWER, 255); ch++; }
    if ((t === T.RIVER) !== (G.terr[i] === T.RIVER)) rv = 1;
  }
  if (ch) { G.dirtyE = G.dirtyA = true; } if (rv) G.dirtyR = true; return ch;
}

/* ------------------------------------------------------------------ reach
   The player chooses how far a power goes: R = 0 is one person or one house, then 3, 7, 14 and 28 tiles. The zoom has no influence.
   Every power stands in POWER: key -> (x, y, R, t, i) => how many it reached; 0 = nobody or nothing here, below 0 = not possible (powerSay tells why). */
const POWER = {}, TAPR = 1.2;
const byReach = (R, a) => a[R < 1 ? 0 : R < 5 ? 1 : R < 10 ? 2 : R < 20 ? 3 : 4];
/* the one person under the finger (a body stands above its feet), and the one building */
const tapPerson = (x, y, r = TAPR, ok) => nearest(x, y + 0.35, r, false, p => !p.inside && !p.held && (!ok || ok(p)));
function tapHouse(x, y, r = 0.7, ok) { let b = null, bd = r; for (const q of S.buildings) { const dx = Math.max(q.x - x, 0, x - q.x - q.w), dy = Math.max(q.y - 0.6 - y, 0, y - q.y - q.h); if (dx >= r || dy >= r || (ok && !ok(q))) continue; const d = Math.sqrt(dx * dx + dy * dy); if (d < bd || (d === bd && b && q.y > b.y)) { bd = d; b = q; } } return b; }
/* whom a power touches: everyone in the circle, or with R = 0 one person, or else the household under the finger */
function touched(x, y, R, ok) {
  const a = []; if (R > 0) { near(x, y, R, false, p => { if (!p.held && (!ok || ok(p))) a.push(p); }); return a; }
  const p = tapPerson(x, y, TAPR, ok); if (p) return [p]; const b = tapHouse(x, y, 0.7, q => BT[q.type].solid);
  if (b) for (const q of S.people) if ((q.inside === b.id || (q.home === b.id && !q.trip && !q.army)) && (!ok || ok(q))) a.push(q); return a;
}
/* the villages a power touches: the one whose land is under the finger, and every village whose heart lies in the circle */
function townsIn(x, y, R) { const o = [], t = S.tById.get(G.own[(y | 0) * G.W + (x | 0)]); if (t) o.push(t); if (R > 2) for (const q of S.towns) if (q !== t && dist2(q.x, q.y, x, y) < (R + 2) * (R + 2)) o.push(q); return o; }
function fieldsIn(x, y, R) { if (R > 0) return S.buildings.filter(b => b.type === 'field' && b.prog >= 1 && dist2(b.x + b.w / 2, b.y + b.h / 2, x, y) <= (R + 0.6) * (R + 0.6)); const b = tapHouse(x, y, 0.8, q => q.type === 'field' && q.prog >= 1); return b ? [b] : []; }
/* f(i, x, y, d) for every tile whose middle lies between r0 and r from (cx, cy); also for circles larger than RING */
function disc(cx, cy, r, f, r0 = 0) { const W = G.W, x0 = Math.max(1, Math.floor(cx - r)), x1 = Math.min(W - 2, Math.ceil(cx + r)), y0 = Math.max(1, Math.floor(cy - r)), y1 = Math.min(G.H - 2, Math.ceil(cy + r)), a = r * r, b = r0 * r0; for (let y = y0; y <= y1; y++) { const dy = y + 0.5 - cy; for (let x = x0; x <= x1; x++) { const dx = x + 0.5 - cx, d = dx * dx + dy * dy; if (d <= a && d >= b) f(y * W + x, x, y, Math.sqrt(d)); } } }
/* the same as disc for the thin edge of a large circle: only the tiles between r0 and r are visited, row by row */
function discRing(cx, cy, r, f, r0) {
  const W = G.W, a = r * r, b = r0 * r0, y0 = Math.max(1, Math.floor(cy - r)), y1 = Math.min(G.H - 2, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) { const dy = y + 0.5 - cy, q = a - dy * dy; if (q < 0) continue; const xo = Math.sqrt(q), p = b - dy * dy, xi = p > 0 ? Math.sqrt(p) : 0, two = xi > 2.5;
    for (let h = 0; h < (two ? 2 : 1); h++) { const xa = two ? h ? cx + xi - 1 : cx - xo - 1 : cx - xo - 1, xb = two ? h ? cx + xo + 1 : cx - xi + 1 : cx + xo + 1; for (let x = Math.max(1, Math.floor(xa)), e = Math.min(W - 2, Math.ceil(xb)); x <= e; x++) { const dx = x + 0.5 - cx, d = dx * dx + dy * dy; if (d <= a && d >= b) f(y * W + x, x, y, Math.sqrt(d)); } } }
}
/* what the player must be able to follow with the eyes (a falling bomb, a beam) takes equally long at every speed */
const tempo = () => typeof App !== 'undefined' && App.started && !App.busy ? clamp(App.speed, 1, 100) : 1;
/* the ground itself is changed by js/41_land.js */
const dig = (x, y, r, d, o) => { if (typeof landDig === 'function') { if (!o || !o.flow) return landDig(x, y, r, d, o); const wet = [], c = landDig(x, y, r, d, Object.assign({}, o, { wet })); inflow(x, y, r, wet, o.flow, o.hot); return c; } let n = 0; disc(x, y, r, (i, X, Y, q) => { const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type !== 'fire') removeBuilding(b, true); if (G.bld[i] || isWater(G.terr[i])) return; if (G.feat[i]) setFeat(i, 0, 0); setTerr(i, T.ASH); G.elev[i] = Math.max(98, G.elev[i] - d * (1 - q * q / (r * r))); G.scorch[i] = 255; n++; }); G.dirtyE = G.dirtyB = true; return n; };
const heap = (x, y, r, h, o) => typeof landRaise === 'function' ? landRaise(x, y, r, h, o) : 0;
const crack = (a, b, c, d, w, h, o) => { if (typeof landCrack !== 'function') return 0; if (!o || !o.flow) return landCrack(a, b, c, d, w, h, o); const wet = [], n = landCrack(a, b, c, d, w, h, Object.assign({}, o, { wet })); inflow((a + c) / 2, (b + d) / 2, dist(a, b, c, d) / 2 + w, wet, o.flow, o.hot); return n; };
/* Water that breaks into a fresh hole: not at once, but some seconds later (o.flow), first down to the deepest point and then rising tile by tile.
   S.flows {x, y, r, at, q: [tile, level, sea or not, ...], n, m: tiles filled, lev, hot: it steams} */
function inflow(x, y, r, wet, wait, hot) {
  disc(x, y, r + 1, i => { if (!G.pit[i] || G.terr[i] !== T.LAKE) return; for (const d of [1, -1, G.W, -G.W]) if (G.pit[i + d] && !isWater(G.terr[i + d]) && G.elev[i + d] <= G.elev[i]) wet.push(i + d, G.elev[i] + 1, 0); });      /* a new furrow that joins one with water in it */
  if (!S.flows) S.flows = []; let w = S.flows.find(f => dist(f.x, f.y, x, y) < f.r + r + 1); if (!wet.length && !w) return; if (!w) S.flows.push(w = { x, y, r, at: S.time + wait * tempo(), q: [], n: 0, m: 0, lev: 0, hot: hot || 0 }); else { const d = dist(w.x, w.y, x, y); if (d + r > w.r) w.r = d + r; }
  for (const v of wet) w.q.push(v); for (const p of S.pits || []) if (dist(p.x, p.y, x, y) < p.r + r) p.flow = w.at + 90 * tempo();
}

/* ---- what the interface shows: n = name, uitleg = one short line, reach = does the circle matter; tel = what is counted [one, many], leeg = nobody here, nee = why not */
const POWER_INFO = {
  zegen: { n: 'Zegen', uitleg: 'Maakt mensen gezond, blij en sterk.', reach: true, tel: ['mens is gezegend', 'mensen zijn gezegend'], leeg: 'Hier is niemand. De grond bloeit er wel van op.' },
  genees: { n: 'Genees', uitleg: 'Zieken en gewonden worden meteen beter.', reach: true, tel: ['zieke is beter', 'zieken en gewonden zijn beter'], leeg: 'Niemand is hier ziek of gewond.' },
  oogst: { n: 'Goede oogst', uitleg: 'De akkers staan meteen vol eten.', reach: true, tel: ['akker staat vol', 'akkers staan vol'], leeg: 'Geen akker binnen de cirkel. Kies een groter bereik.' },
  vrucht: { n: 'Vruchtbaar', uitleg: 'Meer kinderen, en alles groeit sneller.', reach: true, tel: ['kind is op komst', 'kinderen zijn op komst'], leeg: 'Alles staat in bloei. Er komt nu geen kind bij.' },
  regen: { n: 'Regen', uitleg: 'Een bui die akkers laat groeien en brand blust.', reach: true },
  zon: { n: 'Zon', uitleg: 'De lucht klaart overal op.', reach: false },
  sneeuw: { n: 'Sneeuw', uitleg: 'Een sneeuwbui. Kinderen spelen, vuren doven.', reach: true },
  wijsheid: { n: 'Wijsheid', uitleg: 'Een heel rijk leert in één klap veel bij.', reach: false, leeg: 'Tik op het land van een dorp.' },
  goudregen: { n: 'Goudregen', uitleg: 'Het regent goud. Buren worden soms jaloers.', reach: true, tel: ['mens raapt goud op', 'mensen rapen goud op'], leeg: 'Hier is niemand om het goud op te rapen.' },
  pijl: { n: 'Liefdespijl', uitleg: 'Wie alleen is, wordt op slag verliefd.', reach: true, tel: ['nieuw paar', 'nieuwe paren'], leeg: 'Tik op iemand, of kies een groter bereik.', nee: ['Dit kan alleen bij een volwassene.', 'Er is hier niemand die bij elkaar past.'] },
  held: { n: 'Held maken', uitleg: 'Eén mens wordt een halfgod.', reach: false, leeg: 'Tik op iemand. Zoom iets verder in.', nee: ['Dit kan alleen bij een volwassene.'] },
  bliksem: { n: 'Bliksem', uitleg: 'Eén inslag, of een hele bui van bliksems.', reach: true },
  vuur: { n: 'Vuur', uitleg: 'Sticht brand. In de zomer gaat het hard.', reach: true, leeg: 'Hier wil niets branden.' },
  vulkaan: { n: 'Vulkaan', uitleg: 'Een berg van vuur rijst op en barst uit.', reach: true },
  meteoor: { n: 'Vallende ster', uitleg: 'Slaat een krater. Groot bereik: een hele regen.', reach: true },
  beving: { n: 'Aardbeving', uitleg: 'Huizen storten in en de grond scheurt open.', reach: true },
  vloed: { n: 'Vloedgolf', uitleg: 'De zee komt het land op en gaat weer terug.', reach: true, leeg: 'Kies een plek in de buurt van zee.' },
  wind: { n: 'Wervelwind', uitleg: 'Sleurt bomen, daken en mensen mee.', reach: true },
  storm: { n: 'Onweer', uitleg: 'Een zware bui met bliksem trekt over het land.', reach: true },
  misoogst: { n: 'Misoogst', uitleg: 'De akkers verdorren waar je bij staat.', reach: true, tel: ['akker is verdord', 'akkers zijn verdord'], leeg: 'Geen akker binnen de cirkel. Kies een groter bereik.' },
  droogte: { n: 'Droogte', uitleg: 'Heel lang geen regen. Het gras wordt geel.', reach: true },
  plaag: { n: 'Ziekte', uitleg: 'Er breekt een besmettelijke ziekte uit.', reach: true, tel: ['mens is ziek', 'mensen zijn ziek'], leeg: 'Hier is niemand om ziek te maken.' },
  eclips: { n: 'Zonsverduistering', uitleg: 'De zon gaat uit en iedereen schrikt.', reach: false },
  kernbom: { n: 'Atoombom', uitleg: 'Eén flits en alles is weg. Het land blijft jaren ziek.', reach: true },
  draak: { n: 'Draak', uitleg: 'Een draak daalt neer. Dorpen, berg je.', reach: false },
  hand: { n: 'Hand', uitleg: 'Til een mens of dier op en zet het ergens neer.', reach: false },
  praat: { n: 'Audiëntie', uitleg: 'Praat met de leider van een rijk.', reach: false }, oorlog: { n: 'Oorlog stoken', uitleg: 'Tik op twee rijken en ze vallen elkaar aan.', reach: false },
  vrede: { n: 'Vrede stichten', uitleg: 'Tik op twee rijken en ze houden op met vechten.', reach: false }, verbond: { n: 'Verbond sluiten', uitleg: 'Tik op twee rijken en ze worden bondgenoten.', reach: false },
  twist: { n: 'Ruzie zaaien', uitleg: 'Tik op twee rijken en ze vertrouwen elkaar niet meer.', reach: false }, opstand: { n: 'Opstand stoken', uitleg: 'Het volk keert zich tegen de macht.', reach: false },
  kalm: { n: 'Volk kalmeren', uitleg: 'De onrust in een rijk zakt weg.', reach: false }, profeet: { n: 'Profeet roepen', uitleg: 'Iedereen kan profeet worden, ook een kind of een koning.', reach: false },
};
/* what to tell the player after a power was used; '' = the picture says enough */
function powerSay(k, n) { const q = POWER_INFO[k]; if (!q) return ''; if (n > 0 && q.koud && (S.frost || 0) > 0.6) return q.koud; if (n > 0) return q.tel ? `${fmt(n)} ${n === 1 ? q.tel[0] : q.tel[1]}.` : ''; if (n < 0) return (Array.isArray(q.nee) ? q.nee[-n - 1] : q.nee) || 'Dat lukt hier niet.'; return q.leeg || 'Hier gebeurt niets.'; }

/* how large a power really is for a chosen reach, in tiles: what the ring on the map shows */
const POWER_RING = { regen: R => byReach(R, [1.7, 3.6, 7.5, 14, 28]), storm: R => byReach(R, [3.6, 3.6, 7.5, 14, 28]), droogte: R => byReach(R, [2.5, 6, 11, 19, 34]), beving: R => byReach(R, [5, 9, 16, 24, 36]), vulkaan: R => byReach(R, [3.4, 4.6, 6, 8, 11]) * 1.4, meteoor: R => byReach(R, [2, 3.6, 5.2, 14, 28]), kernbom: R => byReach(R, [8, 11, 13, 17, 22]) * 1.9, vloed: R => byReach(R, [4, 6, 9, 15, 24]), wind: R => Math.max(2, R) };
POWER_RING.sneeuw = POWER_RING.regen;
const powerRing = (k, R) => POWER_RING[k] ? POWER_RING[k](R) : POWER_INFO[k] && !POWER_INFO[k].reach ? 1.4 : Math.max(0.9, R);

/* the reach that belongs to a call without one, for the buttons on the cards of a person or a village */
const POWER_R = { bliksem: 0, pijl: 0, held: 0, vuur: 1.5, meteoor: 7, laser: 0 };
/* While time stands still the player can go on placing things. What needs time to happen waits in S.pending as 'straks' and starts when time runs again. */
const HOLD = { bliksem: 1, vuur: 1, vulkaan: 1, beving: 1, vloed: 1, eclips: 1, laser: 1, zwartgat: 1, zinkgat: 1, rolsteen: 1, beek: 1, zweef: 1 };
const stillTime = () => typeof App !== 'undefined' && App.started && App.paused && !App.busy;
function godAct(k, x, y, R = POWER_R[k] === undefined ? 7 : POWER_R[k]) {
  if (!POWER[k]) return 0; x = clamp(x, 1, G.W - 1.01); y = clamp(y, 1, G.H - 1.01); R = clamp(+R || 0, 0, 28); S.gods++; if (!HOLD[k] || !stillTime()) return godDo(k, x, y, R);
  let at = S.time; if (k === 'laser') for (const q of S.pending) if (q.k === 'straks' && q.p === k && q.at >= at) at = q.at + 0.035; S.pending.push({ k: 'straks', p: k, x, y, R, at }); fx('mark', x, y); return 1;
}
function godDo(k, x, y, R) { if (typeof threatDeed === 'function') threatDeed(k, x, y, R); const i = (y | 0) * G.W + (x | 0); return POWER[k](x, y, R, S.tById.get(G.own[i]) || (R > 2 ? townsIn(x, y, R)[0] : null) || null, i); }

/* ---- things that happen in a moment (EVENT, in seconds), things that go on for a while (TICKS), and what only shows a day or a year later (LATER) ---- */
const EVENT = { straks: q => godDo(q.p, q.x, q.y, q.R) }, TICKS = [], DAILY = [], LATER = {};
/* the water that is on its way into a fresh hole (see inflow) */
let dryT = 0;                                       /* whoever still stands in the water of a pit steps out of it */
TICKS.push(dt => { dryT -= dt; if (dryT > 0) return; dryT = 1.2; if (!G.pit || !S.pits || !S.pits.length) return; for (const b of S.buildings) if (G.pit[b.y * G.W + b.x] || G.pit[(b.y + b.h - 1) * G.W + b.x + b.w - 1]) { sinkHouses(); break; } const wet = o => { const i = (o.y | 0) * G.W + (o.x | 0); return G.pit[i] && isWater(G.terr[i]) && !G.road[i] ? i : -1; }, L = []; for (const p of S.people) if (!p.inside && !p.held) { const i = wet(p); if (i >= 0) L.push(i); } for (const a of S.animals) if (a.k !== 'draak' && !a.held) { const i = wet(a); if (i >= 0) L.push(i); } for (const i of L) landShoo(i); });
TICKS.push(dt => {
  const L = S.flows; if (!L || !L.length) return; for (const w of L) {
    if (S.time < w.at) continue; const q = w.q; if (!w.on) { w.on = 1; near(w.x, w.y, w.r + 1, false, p => { p.inside = 0; runFrom(p, w.x, w.y, w.r + 9); }); near(w.x, w.y, w.r + 1, true, a => scare(a, w.x, w.y)); if (w.r > 2.5) fx('inflow', q.length ? q[0] % G.W + 0.5 : w.x, q.length ? ((q[0] / G.W) | 0) + 0.5 : w.y, w.r); }
    w.n += dt / tempo() * (9 + w.r * 1.9); while (w.n >= 1 && q.length) {
      let b = 0, e = 999; for (let k = 0; k < q.length; k += 3) if (G.elev[q[k]] < e) { e = G.elev[q[k]]; b = k; } const [i, lev, sea] = q.splice(b, 3); if (!G.pit || !G.pit[i] || e >= lev || isWater(G.terr[i]) || G.bld[i]) continue;      /* the lowest spot first */
      w.n--; w.m++; if (lev > w.lev) w.lev = lev; if (sea) w.sea = 1; landShoo(i); if (G.feat[i]) setFeat(i, 0, 0); setTerr(i, sea && e < SEA_LEVEL - 9 ? T.SHALLOW : T.LAKE); if (chance(w.hot ? 0.4 : 0.07)) fx(w.hot ? 'steam' : 'splash', i % G.W + 0.5, ((i / G.W) | 0) + 0.5); for (const d of [1, -1, G.W, -G.W]) { const j = i + d; if (G.pit[j] && !isWater(G.terr[j]) && G.elev[j] < lev) q.push(j, lev, sea); }
    } if (q.length) continue; w.end = 1; for (const p of S.pits || []) if (dist(p.x, p.y, w.x, w.y) < p.r + w.r) { p.flow = 0; let on = 0; if (w.m) disc(p.x, p.y, p.r, i => { if (G.pit[i] && isWater(G.terr[i])) on++; }); if (on) { p.src = 1; p.top = Math.max(p.top || 0, w.lev); p.w = Math.max(p.w, Math.min(p.l - 1, w.lev)); } }
  } S.flows = L.filter(w => !w.end);
});
function later(k, days, x, y, o) { if (!S.later) S.later = []; S.later.push(Object.assign({ k, at: S.time + DAY * days, x: x | 0, y: y | 0 }, o)); if (S.later.length > 240) S.later.shift(); }
function eventsTick(dt) {
  if (S.pending.length) { const now = []; S.pending = S.pending.filter(q => { if (S.time < q.at) return true; now.push(q); return false; }); if (now.length > 1) now.sort((a, b) => a.at - b.at); for (const q of now) if (EVENT[q.k]) EVENT[q.k](q); }
  for (const f of TICKS) f(dt); const L = S.later; if (L && L.length) for (let k = L.length - 1; k >= 0; k--) { const q = L[k]; if (!q || S.time < q.at) continue; L.splice(k, 1); if (LATER[q.k]) LATER[q.k](q); }
  if (S.pday !== DN) { S.pday = DN; for (const f of DAILY) f(); } if (S.plague && S.time > S.plague) S.plague = 0;
}

/* ---- signs from above: who sees it is moved by it, and now and then a faith is born ---- */
function witness(k, x, y, r, good) {
  S.miracle = { k, t: S.time, x, y }; let n = 0, best = null, seenF = 0; near(x, y, r, false, p => { if (p.inside || ageOf(p) < 5) return; n++; if (p.faith) seenF = seenF || p.faith; if (!p.prophet && isAdult(p) && !p.army && !p.trip && p.town && (!best || p.cha > best.cha)) best = p; if (good) { p.mood = Math.min(100, p.mood + 14); } else p.mood = Math.max(5, p.mood - 14); });
  if (!n) return; const t = best && S.tById.get(best.town), fid = (t && t.faith) || seenF, part = n > 40 ? 12 / n : 0.3; near(x, y, r, false, p => { if (p.inside || ageOf(p) < 5) return; if (p.faith) p.dev = Math.min(100, p.dev + (good ? 22 : 12)); else if (fid) sway(p, fid, 0.7); if (chance(part)) life(p, good ? 'was getuige van een wonder' : 'zag de toorn van de hemel'); });
  if (!fid && best && S.faiths.length < 12 && chance(0.75)) { const f = newFaith(best, { divine: 1 }); addLog('geloof', `Na een teken uit de hemel sticht ${fullName(best)} ${rN(f)}`, best.x, best.y, BIG(9), best.id); near(x, y, r, false, p => { if (!p.inside && !p.faith && ageOf(p) > 5) { p.faith = f.id; p.dev = 45; p.sched = null; } }); }
}
/* after a great blow some lose their faith, and others hold on to it tighter than ever */
function shakeFaith(x, y, r, blow) { let lost = 0, grew = 0; near(x, y, r, false, p => { if (!p.faith || p.prophet || ageOf(p) < 5) return; const firm = p.dev / 125 + (has(p, 'vroom') ? 0.45 : 0) - (has(p, 'twijfel') ? 0.4 : 0); if (rnd() < firm) { p.dev = Math.min(100, p.dev + 28); grew++; } else if (chance(blow)) { p.faith = 0; p.dev = 0; p.sched = null; lost++; if (lost < 30) life(p, 'verloor het geloof na de ramp'); } }); return [lost, grew]; }
/* run away from (x, y), as far as the land allows */
function runFrom(p, x, y, far = 12) {
  if (p.dead || p.held || p.army || p.trek || p.foe || p.foeA) return false; const a = Math.atan2(p.y - y, p.x - x);
  for (let k = 0; k < 4; k++) { const g = a + rrange(-0.45, 0.45) * (1 + k * 0.7), d = far * (0.65 + rnd() * 0.5) / (1 + k * 0.3), X = clampX(p.x + Math.cos(g) * d), Y = clampY(p.y + Math.sin(g) * d); if (!G.cost[Y * G.W + X]) continue; const tr = p.trip; if (!tr) dropGoal(p); p.inside = 0; p.nap = null; if (go(p, X, Y, 'flee', 0, 1, 600)) return true; } return false;
}
/* everybody in the ring between r0 and r1 runs, at most max people so that the world keeps moving */
function panic(x, y, r0, r1, far, max = 90) { const L = []; near(x, y, r1, false, p => { if (!p.inside && !p.trip && ageOf(p) > 2 && dist2(p.x, p.y, x, y) >= r0 * r0) L.push(p); }); let n = 0; for (const p of shuffle(L)) { if (n >= max) break; if (runFrom(p, x, y, far)) n++; } return n; }
/* the villages around hear or see it */
function startle(x, y, r, secs, mood = 8) { for (const t of S.towns) if (dist2(t.x, t.y, x, y) < r * r) { t.alarm = Math.max(t.alarm, S.time + secs); for (const p of t.people) if (!p.army) p.mood = Math.max(5, p.mood - mood); } }
/* gone without a trace: no grave, but the family mourns. Rulers and prophets get the full news */
function vanish(p, why) { if (p.dead) return; p.hp = 0; const t = p.town && S.tById.get(p.town), r = t && S.rById.get(t.realm); if (!t || p.prophet || p.fav || (r && r.ruler === p.id)) return die(p, why); const k = t.people.indexOf(p); if (k >= 0) t.people.splice(k, 1); t.deaths++; if (t.leader === p.id) t.leader = 0; p.town = 0; die(p, why); }

/* ------------------------------------------------------------------ gifts */
POWER.zegen = (x, y, R, t) => {
  const L = touched(x, y, R), r = Math.max(1.2, R); fx('bless', x, y, r); for (const p of L) { p.bless = Math.max(p.bless, S.time + DAY * 3); p.hp = p.mhp; p.sick = 0; p.grief = 0; p.mood = Math.min(100, p.mood + 24); if (L.length < 9) life(p, 'voelde een warm licht uit de hemel'); }
  rejoice(L, 'licht', x, y); if (isCold()) warm(x, y, Math.max(2.4, R * 1.1), 96, 1.3, 'licht'); for (const q of townsIn(x, y, R)) if (R >= 7 || L.length > q.people.length * 0.4) q.fert = Math.max(q.fert, S.time + DAY * 3); if (L.length > 1) witness('zegen', x, y, r + 2, true); if (R > 2) later('bloemen', 0.8, x, y, { r: clamp(R * 0.6, 5, 7.6), vorm: 'zon' }); else later('bloei', 0.6, x, y, { r: 1.5 }); if (L.length > 2 && t) later('dank', 1.2 + rnd(), t.x, t.y, { id: t.id, w: 'licht' });
  if (L.length > 2 && t && R > 0) addLog('zegen', `Een hemels licht zegent ${t.name}`, x, y, 2); return L.length;
};
POWER.genees = (x, y, R, t) => {
  const r = Math.max(1.2, R), L = touched(x, y, R, p => p.sick || p.hp < p.mhp * 0.95); fx('heal', x, y, r); for (const p of L) { p.sick = 0; p.hp = p.mhp; p.imm = Math.max(p.imm, S.time + YEAR * 3); p.mood = Math.min(100, p.mood + 12); if (L.length < 14) life(p, 'werd op slag beter en weet niet waarom'); } rejoice(L, 'beter', x, y, 60); if (L.length > 1) joyNear(x, y, Math.max(4, R), 'beter', 40);
  let n = 0; for (const q of townsIn(x, y, R)) if (q.fever > S.time && (R >= 7 || R > 0 && q.people.length < 14)) { q.fever = S.time; q.fdead = 0; for (const p of q.people) if (p.sick) { p.sick = 0; p.hp = Math.max(p.hp, p.mhp * 0.7); p.imm = S.time + YEAR * 3; n++; } addLog('zegen', `De koorts verlaat ${q.name} als bij toverslag`, q.x, q.y, 2); }
  for (const f of S.fallout || []) if (R > 3 && dist2(f.x, f.y, x, y) < (f.r + R) * (f.r + R)) f.until -= DAY * 2;      /* the sick land heals a little faster too */
  if (L.length + n > 2) { witness('zegen', x, y, r + 2, true); if (t) later('dank', 1.2 + rnd(), t.x, t.y, { id: t.id, w: 'genezing' }); if (R > 2) later('bron', 1.6 + rnd(), x, y, {}); } return L.length + n;
};
POWER.vrucht = (x, y, R, t) => {
  const r = Math.max(1.2, R); fx('bless', x, y, r); let n = 0; const room = clamp((1.15 - S.people.length / S.cap) / 0.3, 0, 1), L = touched(x, y, R, p => isAdult(p) && p.spouse), seen = new Set();
  for (const p of L) { const w = p.male ? S.pById.get(p.spouse) : p, h = w && S.pById.get(w.spouse); if (!w || !h || w.male || !h.male || w.preg || seen.has(w.id) || ageOf(w) > RACES[w.race].life * 0.58 || w.army || w.trip || !w.town) continue; seen.add(w.id); if (R === 0 || chance(0.75 * room)) { w.preg = S.time + DAY * (1.6 + rnd() * 1.2); n++; fx('heart', w.x, w.y); life(w, 'verwacht een kind'); } }
  for (const b of fieldsIn(x, y, R)) if (b.st === 1) { b.gr = Math.max(b.gr, 0.96); b.vis = 1; } growAll(x, y, Math.max(1.6, R), 1); if (t && R > 2) { for (const q of townsIn(x, y, R)) q.fert = S.time + DAY * 6; addLog('zegen', `Vruchtbare jaren breken aan voor ${t.name}`, x, y, 2); later('wiegen', 5, t.x, t.y, { id: t.id, b: t.births }); } later('bloei', 0.5, x, y, { r: Math.max(1.6, R) }); return n;
};
/* everything green in the circle grows: young trees become big, bushes bear fruit, flowers open */
function growAll(x, y, r, k) { disc(x, y, r, i => { const f = G.feat[i]; if (f === F.BUSH || f === F.MUSH || isTree(f)) { if (G.grow[i] < 255) { G.grow[i] = Math.min(255, G.grow[i] + (isTree(f) ? 150 : 255) * k); calcCost(i); markChunk(i); } } else if (f === F.STUMP || f === F.BURNT) { if (chance(0.4 * k)) setFeat(i, wildTree(G.terr[i], G.temp[i]), 50); } else if (!f && !G.bld[i] && !G.road[i] && !isWater(G.terr[i]) && TERR[G.terr[i]].fert > 0.3 && G.wear[i] < 40 && chance(0.07 * k)) setFeat(i, F.FLOWER, 255); }); }
/* flowers come up where the light has shone */
LATER.bloei = q => { let n = 0; disc(q.x + 0.5, q.y + 0.5, q.r, i => { if (!G.feat[i] && !G.bld[i] && !G.road[i] && G.wear[i] < 50 && !isWater(G.terr[i]) && TERR[G.terr[i]].fert > 0.15 && G.terr[i] !== T.HILL && chance(0.16)) { if (G.terr[i] === T.GRASS && chance(0.5)) setTerr(i, T.MEADOW); setFeat(i, F.FLOWER, 255); n++; } }); return n; };
/* a village that was helped says thanks: a shrine if there is none yet, or a feast */
LATER.dank = q => { const t = S.tById.get(q.id); if (!t || t.people.length < 6) return; if (t.faith && !t.blds.some(b => b.type === 'shrine' || b.type === 'temple') && t.people.length > 8 && !t.siege) { const b = startB(t, 'shrine'); if (b) { if (fresh('dank' + t.id, 20)) addLog('geloof', `${t.name} bouwt een heiligdom, uit dank voor ${q.w === 'licht' ? 'het licht' : 'de genezing'}`, t.x, t.y, 2); return; } } t.feast = Math.max(t.feast, DN + (HN > 18 ? 1 : 0)); if (fresh('dank' + t.id, 12)) addLog('feest', `${t.name} viert feest, uit dank voor ${q.w === 'licht' ? 'het licht uit de hemel' : 'de genezing'}`, t.x, t.y, 1); };
LATER.wiegen = q => { const t = S.tById.get(q.id), n = t ? t.births - q.b : 0; if (t && n > 3) addLog('hart', `In ${t.name} staan de wiegen op een rij: ${n} kinderen in korte tijd`, t.x, t.y, 2); };
POWER.wijsheid = (x, y, R, t) => { const L = [...new Set(townsIn(x, y, R < 14 ? 0 : R).map(realmOf2).filter(Boolean))]; if (!L.length && t && realmOf2(t)) L.push(realmOf2(t)); for (const r of L) { const nx = ERAS[Math.min(r.era + 1, ERAS.length - 1)].k; r.know += Math.max(20, (nx - ERAS[r.era].k) * 0.34); addLog('boek', `De hemel fluistert geheimen in het oor van ${rN(r)}`, x, y, 2); for (const q of townsOf(r)) for (const p of q.people) if (isAdult(p) && chance(0.3)) { p.know += 6; p.skill = Math.min(1, p.skill + 0.12); } const c = t && realmOf2(t) === r ? t : S.tById.get(r.cap); if (c) later('inval', 1 + rnd() * 1.5, c.x, c.y, { id: c.id }); } if (L.length) { fx('wise', x, y, Math.max(4, R)); joyNear(x, y, 14, 'wijs', 60); } return L.length; };
POWER.oogst = (x, y, R) => harvest(x, y, R, 1); POWER.misoogst = (x, y, R) => harvest(x, y, R, -1);
/* v = 1: every field in the circle is ripe at once; v = -1: everything withers */
function harvest(x, y, R, v) {
  const L = fieldsIn(x, y, R), by = new Map(); if (!L.length) return 0;
  for (const b of L) { by.set(b.town, (by.get(b.town) || 0) + 1); if (v > 0) { if (b.st !== 2) { b.st = 2; b.gr = 1; b.ripe = S.time; const t = S.tById.get(b.town); if (t) t.ripe = (t.ripe || 0) + 1; } else b.ripe = S.time; } else { if (b.st === 2) { const t = S.tById.get(b.town); if (t && t.ripe > 0) t.ripe--; } b.st = b.st ? 1 : 0; b.gr = 0.02; } b.vis = 1; if (L.length < 60 || chance(0.4)) fx(v > 0 ? 'ripe' : 'wither', b.x + b.w / 2, b.y + b.h / 2, b.w); }
  for (const [id, n] of by) { const t = S.tById.get(id); if (!t) continue; const all = t.blds.filter(b => b.type === 'field' && b.prog >= 1).length, part = n / Math.max(1, all); if (v > 0) { if (part > 0.34) { t.crop = { v: 1, until: S.time + DAY * 4 }; t.feast = Math.max(t.feast, DN + (HN > 18 ? 1 : 0)); addLog('aar', `De akkers van ${t.name} buigen door onder het graan`, t.x, t.y, 2); later('overvloed', 3.4, t.x, t.y, { id }); } } else { t.food *= 1 - 0.4 * part; if (part > 0.34) { t.crop = { v: -1, until: S.time + DAY * 4 }; addLog('honger', `De oogst van ${t.name} verdort op het veld`, t.x, t.y, 2); later('mager', 3, t.x, t.y, { id }); } } }
  if (L.length > 1) witness(v > 0 ? 'regen' : 'vuur', x, y, Math.max(6, R), v > 0); if (v > 0) { const b = L[rint(L.length)]; joyNear(b.x + b.w / 2, b.y + b.h + 2, Math.max(9, R * 0.8), 'oogst', 60); } return L.length;
}
LATER.overvloed = q => { const t = S.tById.get(q.id); if (!t || t.food < t.eat * 4) return; t.fert = Math.max(t.fert, S.time + DAY * 3); if (fresh('overvloed' + t.id, 15)) addLog('aar', `De schuren van ${t.name} zijn zo vol dat er brood wordt uitgedeeld`, t.x, t.y, 1); for (const p of t.people) p.mood = Math.min(100, p.mood + 8); };
LATER.mager = q => { const t = S.tById.get(q.id); if (!t || t.food > t.eat * 1.5) return; if (fresh('mager' + t.id, 10)) addLog('honger', `In ${t.name} wordt de soep steeds dunner`, t.x, t.y, 1); for (const p of t.people) p.mood = Math.max(5, p.mood - 8); };

/* ------------------------------------------------------------------ weather that stays within the circle
   S.showers: {k: regen | storm | sneeuw, x, y, r, t0, until, dx, dy, n}; S.dries: {x, y, r, t0, until} */
function shower(k, x, y, R, days) { const r = POWER_RING.regen(R); if (!S.showers) S.showers = []; if (S.showers.length > 11) S.showers.shift(); const w = { k, x, y, r, t0: S.time, until: S.time + DAY * days, dx: 0, dy: 0, n: 0 }; S.showers.push(w); return w; }
const inRain = (x, y) => (S.showers || []).some(w => w.k !== 'sneeuw' && dist2(w.x, w.y, x, y) < w.r * w.r);
POWER.regen = (x, y, R) => {
  if ((S.frost || 0) > 0.6) return POWER.sneeuw(x, y, R);          /* in the Long Winter it can only snow */
  // by day the rain stops while the sun is still up: then there is a rainbow. A short shower is a heavier one (w.f)
  const h = hourNow(), long = DARK < 0.2 && h > 5 && h < 18 && !(longNow() && S.sky > 0.5) ? clamp((16 - h) / 24, 0.13, 0.45) : 0.45, w = shower('regen', x, y, R, long), ts = townsIn(x, y, R); let dry = S.drought > S.time; if (S.drought > S.time) S.drought = R >= 14 ? 0 : S.drought - DAY * 0.5;
  w.f = 0.45 / long; for (const d of (S.dries || []).slice()) if (dist2(d.x, d.y, x, y) < (d.r + w.r) * (d.r + w.r)) { dry = true; if (w.r > d.r * 0.5) d.until = Math.min(d.until, S.time + DAY * 0.2); }
  if (dry) for (const t of ts) { t.feast = Math.max(t.feast, DN); if (fresh('regenfeest' + t.id, 6)) addLog('regen', `Eindelijk regen in ${t.name}. Kinderen dansen in de plassen`, t.x, t.y, 2); } if (ts.length && R > 2) witness('regen', x, y, w.r, true); joyNear(x, y, w.r, 'regen', dry ? 90 : 36); return 1;
};
POWER.storm = (x, y, R) => { const cold = (S.frost || 0) > 0.6, w = shower(cold ? 'sneeuw' : 'storm', x, y, Math.max(3, R), 0.34), a = rnd() * 6.283, v = 0.35 + rnd() * 0.3; w.dx = Math.cos(a) * v; w.dy = Math.sin(a) * v * 0.7; S.blow = { k: 'onweer', t: S.time }; const t = townsIn(x, y, R)[0]; if (t && fresh('onweer' + t.id, 5)) addLog(cold ? 'sneeuw' : 'vuur', cold ? `Een sneeuwstorm raast over ${t.name}` : `Zwaar onweer trekt over ${t.name}`, x, y, 1); return 1; };
POWER.sneeuw = (x, y, R) => { const w = shower('sneeuw', x, y, R, 0.5); near(x, y, w.r, false, p => { if (ageOf(p) < RACES[p.race].adult) p.mood = Math.min(100, p.mood + 10); }); const t = townsIn(x, y, R)[0]; if (t && CN !== 3 && fresh('sneeuw' + t.id, 8)) addLog('sneeuw', `Er valt sneeuw op ${t.name}, midden in de ${SEASON_NAMES[CN].toLowerCase()}`, x, y, 2); return 1; };
POWER.zon = (x, y) => { S.weather.k = 'helder'; S.weather.until = S.time + DAY * 0.7; for (const w of S.showers || []) w.until = Math.min(w.until, S.time + 2); if ((S.frost || 0) < 0.6) for (const t of shuffle(S.towns.slice()).slice(0, 12)) later('bloei', 0.4 + rnd() * 0.6, t.x + rint(9) - 4, t.y + rint(9) - 4, { r: 5 }); fx('sun', 0, 0); for (const p of S.people) p.mood = Math.min(100, p.mood + 4); joyNear(x, y, 20, 'zon', 60); return 1; };
POWER.droogte = (x, y, R) => { const r = POWER_RING.droogte(R); if (!S.dries) S.dries = []; S.dries.push({ x, y, r, t0: S.time, until: S.time + DAY * 4 }); if (S.dries.length > 8) S.dries.shift(); if (R >= 28) S.drought = Math.max(S.drought || 0, S.time + DAY * 3); for (const w of S.showers || []) if (w.k !== 'sneeuw' && dist2(w.x, w.y, x, y) < r * r) w.until = S.time; if (S.weather.rain > 0) { S.weather.k = 'helder'; S.weather.until = S.time + DAY; } const t = townsIn(x, y, r)[0]; addLog('vuur', t ? `Boven ${t.name} sluit de hemel zich: een lange droogte begint` : 'De hemel sluit zich: een lange droogte begint', x, y, R > 7 ? BIG(9) : 2); return 1; };
TICKS.push(dt => {
  const L = S.showers; if (L && L.length) for (let k = L.length - 1; k >= 0; k--) {
    const w = L[k]; if (S.time > w.until) { L.splice(k, 1); if (w.k !== 'sneeuw') { LATER.bloei({ x: w.x | 0, y: w.y | 0, r: w.r * 0.8 }); if (typeof rainbow === 'function') rainbow(w.x, w.y, clamp(w.r * 1.15, 6, 22)); } continue; } w.x = clamp(w.x + w.dx * dt, 1, G.W - 2); w.y = clamp(w.y + w.dy * dt, 1, G.H - 2); w.n -= dt; if (w.n > 0) continue; w.n = 0.5; const r2 = w.r * w.r, wet = w.k !== 'sneeuw';
    for (const f of S.fires) if (dist2(f.x + 0.5, f.y + 0.5, w.x, w.y) < r2) f.t -= 1.8; if (!wet) continue;
    for (const b of S.buildings) if (b.type === 'field' && b.st === 1 && b.prog >= 1 && dist2(b.x + 1, b.y + 1, w.x, w.y) < r2) { const g = b.gr; b.gr = Math.min(1, b.gr + 0.0055 * (w.f || 1)); if ((g * 4 | 0) !== (b.gr * 4 | 0)) b.vis = 1; }
    // the soil drinks: bushes and saplings grow, soot is washed away, and after many showers even a desert turns green
    for (let n = Math.ceil(r2 * 0.12); n > 0; n--) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * w.r, X = (w.x + Math.cos(a) * d) | 0, Y = (w.y + Math.sin(a) * d) | 0; if (!inb(X, Y)) continue; const i = Y * G.W + X, t = G.terr[i], f = G.feat[i]; if (isWater(t)) continue; if (G.scorch[i]) { G.scorch[i] = Math.max(0, G.scorch[i] - 60); G.dirtyB = true; } if ((f === F.BUSH || f === F.MUSH || isTree(f)) && G.grow[i] < 255) { G.grow[i] = Math.min(255, G.grow[i] + 26); markChunk(i); calcCost(i); } if (t !== T.HILL && t < T.HILL) { const m = G.moist[i] = Math.min(235, G.moist[i] + 5); if (t === T.DESERT && m > 112) setTerr(i, T.SAVANNA); else if (t === T.SAVANNA && m > 176 && G.temp[i] < 215) setTerr(i, T.GRASS); G.dirtyA = true; } }
    if (typeof landWet === 'function') landWet(w.x, w.y, w.r, 0.5 * (w.f || 1)); if (w.k === 'storm') { if (chance(0.1 + w.r * 0.011)) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * w.r; bolt(w.x + Math.cos(a) * d, w.y + Math.sin(a) * d, false); } }
  }
  const D = S.dries; if (D && D.length) { S.dryN = (S.dryN || 0) - dt; if (S.dryN <= 0) { S.dryN = 1; for (let k = D.length - 1; k >= 0; k--) { const q = D[k]; if (S.time > q.until) { D.splice(k, 1); G.dirtyA = true; continue; } const r2 = q.r * q.r; for (const b of S.buildings) if (b.type === 'field' && b.st === 1 && dist2(b.x + 1, b.y + 1, q.x, q.y) < r2) b.gr = Math.max(0, b.gr - 0.0085 * (1 - (CROP[b.kind] || CROP.graan).hardy * 0.7)); for (let n = Math.ceil(r2 * 0.03); n > 0; n--) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * q.r, i = clampY(q.y + Math.sin(a) * d) * G.W + clampX(q.x + Math.cos(a) * d); if (isWater(G.terr[i])) continue; G.moist[i] = Math.max(20, G.moist[i] - 4); if (G.feat[i] === F.FLOWER) setFeat(i, 0, 0); else if (G.feat[i] === F.BUSH && G.grow[i] > 40) { G.grow[i] -= 30; markChunk(i); } } } } }
});

/* ---- meddling with people, faiths and realms ---- */
/* Anyone alive can be called: a child, an elder, a ruler (who keeps the throne), a soldier (who lays down the weapons), a traveller (who goes on as a preacher), someone without a village. */
function godProphet(p, o) {
  if (!p || p.dead) return null; const kid = !isAdult(p), baby = ageOf(p) < RACES[p.race].adult * 0.1, title = p.job === 'vorst' ? jobName(p) + ' ' : ''; let t = p.town ? S.tById.get(p.town) : null; p.inside = 0; p.foe = p.foeA = 0; p.nap = null; p.sick = 0; p.hp = p.mhp; p.grief = 0;
  if (p.army) { const a = S.aById.get(p.army); p.army = 0; p.armed = 0; p.fled = 0; if (a) { a.ppl = a.ppl.filter(id => id !== p.id); if (!a.ppl.length) disband(a); } life(p, 'legde de wapens neer en liep weg uit het leger'); if (!t) p.town = 0; }
  const k = p.trip; if (k && !k.back && { trade: 1, visit: 1, pilgrim: 1, envoy: 1 }[k.k] && S.tById.has(k.to) && k.x === undefined) { const a = S.tById.get(k.from); if (a && k.good) give(a, k.good, k.amt || 0); if (p.g === k.k) p.g = 'mission'; k.k = 'mission'; k.good = ''; k.n = 5; }
  const f = newFaith(p, Object.assign({ divine: 1 }, o)); if (kid) p.job = t ? 'kind' : 'nomad'; else if (!t && p.job !== 'vorst') p.job = 'nomad'; p.sched = null; p.wait = Math.min(p.wait, S.time + 8);      /* newFaith makes a priest of everyone */
  for (const id of [p.spouse, p.ma, p.pa, ...p.kids.map(q => q.id)]) { const q = id && S.pById.get(id); if (q && !q.prophet && ageOf(q) > 2) { q.faith = f.id; q.dev = 70; q.sched = null; } } near(p.x, p.y, 7, false, q => { if (q.id !== p.id && !q.prophet && ageOf(q) > 5 && chance(0.55)) { q.faith = f.id; q.dev = 45; q.sched = null; } });
  // the preaching starts at once, and whoever is near comes to listen
  if (!p.trip && !p.trek && !p.held && !baby) { dropGoal(p); if (t) goPlaza(p, t, 'preach'); if (!p.path) GOALS[p.g = kid ? 'kinderpreek' : 'preach'].at(p); } gather(p, 12); fx('bless', p.x, p.y, 3);
  addLog('geloof', `Een stem uit de hemel roept ${title}${fullName(p)}${kid ? `, pas ${Math.max(0, Math.floor(ageOf(p)))} jaar oud,` : ''} tot profeet van ${rN(f)}`, p.x, p.y, BIG(9), p.id); later('leerlingen', 3 + rnd(), p.x, p.y, { id: p.id, f: f.id }); S.gods++; return f;
}
DOING.kinderpreek = ['huppelt naar het plein om iets te vertellen', 'vertelt met grote ogen wat de stem heeft gezegd']; DOING.luister = ['gaat luisteren naar {o}', 'luistert ademloos naar {o}'];
GOALS.kinderpreek = { at(p) { act(p, A.PREACH, 6); }, end(p) { GOALS.preach.end(p); if (chance(0.5)) gather(p, 4, 8); } };
GOALS.luister = { at(p) { const q = S.pById.get(p.gi); if (!q) return giveUp(p); p.oth = q.id; p.dir = q.x >= p.x ? 1 : -1; act(p, A.SIT, 6 + rnd() * 5); }, end(p) { const q = S.pById.get(p.gi); if (!q || !q.faith) return; if (p.faith === q.faith) p.dev = Math.min(100, p.dev + 6); else sway(p, q.faith, 0.45 * (0.5 + q.cha)); } };
/* people nearby drop what they are doing and come to listen to p */
function gather(p, n, r = 11) { const X = p.path ? p.tx : p.x | 0, Y = p.path ? p.ty : p.y | 0, L = []; let m = 0; near(X, Y, r, false, q => { if (q !== p && !q.prophet && !q.army && !q.trip && !q.trek && !q.foe && !q.foeA && !q.held && !q.sick && ageOf(q) > 3 && (q.act !== A.SLEEP || chance(0.35))) L.push(q); }); for (const q of shuffle(L)) { if (m >= n) break; const a = rnd() * 6.283, d = 1.3 + rnd() * 1.5; dropGoal(q); q.inside = 0; if (go(q, clampX(X + Math.cos(a) * d), clampY(Y + Math.sin(a) * d), 'luister', p.id, 1, 500)) { q.oth = p.id; m++; } } return m; }
LATER.leerlingen = q => { const p = S.pById.get(q.id), f = S.fById.get(q.f); if (!p || !f) return; const n = S.people.reduce((c, z) => c + (z.faith === f.id ? 1 : 0), 0); if (n > 5) { life(p, `had ${n} volgelingen`); addLog('geloof', `${n} mensen volgen nu ${isAdult(p) ? '' : 'het kind '}${fullName(p)} en geloven in ${f.god}`, p.x, p.y, 2, p.id); } };
/* how the others preach: children between their games, rulers on the square, babies by just lying there, wanderers to whoever they meet */
{ const f = goPlay; goPlay = function (p, t) { if (p.prophet && ageOf(p) > RACES[p.race].adult * 0.18 && chance(0.65)) { if (dist2(p.x, p.y, t.x, t.y) < 26 || !goPlaza(p, t, 'kinderpreek')) { p.g = 'kinderpreek'; GOALS.kinderpreek.at(p); } return; } return f(p, t); }; }
{ const f = goPlaza; goPlaza = function (p, t, g) { return f(p, t, p.prophet && (g === 'plaza' || g === 'preach') ? (isAdult(p) ? (g === 'preach' || chance(0.6) ? 'preach' : g) : 'kinderpreek') : g); }; }
{ const f = thinkBaby; thinkBaby = function (p, t, k) { f(p, t, k); if (p.prophet && k !== 'slaap') near(p.x, p.y, 3, false, q => { if (q !== p && ageOf(q) > 5 && chance(0.2)) sway(q, p.faith, 0.5); }); }; }
{ const f = thinkNomad; thinkNomad = function (p) { if (p.prophet && HN > 6 && HN < 21 && chance(0.4) && nearest(p.x, p.y, 7, false, q => q !== p && q.faith !== p.faith && !q.prophet && !q.inside && ageOf(q) > 5)) { p.g = isAdult(p) ? 'preach' : 'kinderpreek'; GOALS[p.g].at(p); return; } return f(p); }; }
function godTenet(f, k, v) { const old = f.ten[k]; f.ten[k] = v; if (Math.abs(old - v) > 0.7) { let n = 0; for (const p of S.people) if (p.faith === f.id && !p.prophet && has(p, 'twijfel')) { p.dev -= 25; n++; } } f.hist.push({ t: S.time, k, v }); S.gods++; }
function godRelation(a, b, d) { const L = addMod(a.id, b.id, d > 0 ? 'hemelse verzoening' : 'hemelse tweedracht', d, 0.985); L.known = 1; L.v = clamp(L.v + d * 0.8, -100, 100); S.gods++; return L; }
/* where the news of a realm comes from; its capital may be gone since this morning */
const newsAt = r => S.tById.get(r.cap) || townsOf(r)[0] || { x: 0, y: 0 };
function godPeace(a, b) { const L = relIf(a.id, b.id); if (!L) return; const w = L.war && S.wars.find(q => q.id === L.war); if (w) { endWar(w, 0); addLog('duif', `De hemel dwingt ${rN(a)} en ${rN(b)} tot vrede`, newsAt(a).x, newsAt(a).y, 3); } S.gods++; }
function godWar(a, b) { const L = rel(a.id, b.id); L.known = 1; L.truce = 0; L.v = Math.min(L.v, -45); S.gods++; return declareWar(a, b, 'een teken uit de hemel'); }
function godAlly(a, b) { const L = rel(a.id, b.id); if (L.war) godPeace(a, b); L.known = 1; L.ally = 1; addMod(a.id, b.id, 'hemels verbond', 40, 0.99); L.v = Math.max(L.v, 50); addLog('hand', `Onder het oog van de hemel sluiten ${rN(a)} en ${rN(b)} een verbond`, newsAt(a).x, newsAt(a).y, 3); S.gods++; }
/* whole countries at once, chosen by the player: A and B are lists of realm ids, kind is oorlog | vrede | verbond | twist. In a war everybody on one side becomes an ally first;
   the two largest carry the war and the others fight along as long as it lasts. Returns how many pairs changed */
function godSides(kind, A, B) {
  const R = L => (L || []).map(id => S.rById.get(id)).filter(r => r && r.alive !== false).sort((x, y) => y.adults - x.adults), a = R(A), b = R(B).filter(r => !a.includes(r)); let n = 0; const friends = L => L.forEach((x, i) => L.slice(i + 1).forEach(y => { const q = relIf(x.id, y.id); if (!(q && q.ally)) { godAlly(x, y); n++; } }));
  if (kind === 'verbond') { friends([...a, ...b]); return n; } if (!a.length || !b.length) return 0;
  if (kind === 'oorlog') { friends(a); friends(b); const old = relIf(a[0].id, b[0].id); let w = old && old.war ? S.wars.find(q => q.id === old.war) : godWar(a[0], b[0]); if (w && !(old && old.war)) n++; for (const x of a) for (const y of b) { const q = rel(x.id, y.id); q.known = 1; q.truce = 0; q.v = Math.min(q.v, -45); if (!q.war && declareWar(x, y, 'trouw aan een bondgenoot', w ? { of: w.id } : {})) n++; } return n; }
  for (const x of a) for (const y of b) { const q = relIf(x.id, y.id); if (kind === 'vrede') { if (q && q.war) godPeace(x, y); else godRelation(x, y, 30); n++; } else if (kind === 'twist') { godRelation(x, y, -35); n++; } } return n;
}
function godCrown(p) { const r = realmOf(p); if (!r) return false; const o = r.ruler && S.pById.get(r.ruler); if (o && o !== p) { o.job = ''; o.sched = null; life(o, `werd afgezet als ${jobName(Object.assign({}, o, { job: 'vorst' }))}`); } const c = S.tById.get(r.cap); if (c && p.town !== c.id) joinTown(p, c, true); r.dyn = p.fam; crown(r, p); addLog('kroon', `Door de hemel aangewezen: ${fullName(p)} is de nieuwe ${jobName(p)} van ${rN(r)}`, p.x, p.y, BIG(9), p.id); S.gods++; return true; }
