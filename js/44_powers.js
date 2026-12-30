'use strict';
/* What the player, as god, can do to the world. */

/* ---- life ---- */
function godPeople(race, x, y, n) {
  let made = 0; for (let k = 0; k < n * 12 && made < n; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (1 + n * 0.22), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (!inb(X | 0, Y | 0) || !walkable(X, Y)) continue; const R = RACES[race], p = mkPerson(race, made % 2 === 0, X, Y, R.adult + 1 + rnd() * R.adult * 1.1); p.wait = S.time + 2 + rnd() * 3; life(p, 'verscheen op een dag uit het niets'); made++; fx('spawn', X, Y); }
  if (made) { S.gods++; if (!S.peopleSeen) S.peopleSeen = {}; if (!S.peopleSeen[race]) { S.peopleSeen[race] = 1; addLog('ster', `De eerste ${RACES[race].many.toLowerCase()} betreden de wereld`, x, y, 3); } } return made;
}
function godAnimal(k, x, y, n) { let m = 0; for (let z = 0; z < n * 10 && m < n; z++) { const X = x + rrange(-1.5, 1.5), Y = y + rrange(-1.5, 1.5); if (k !== 'draak' && !walkable(X, Y)) continue; const a = mkAnimal(k, X, Y, SPEC[k].life * 0.15); a.day = dayNow(); m++; fx('spawn', X, Y); if (k === 'draak') { a.until = S.time + DAY * 1.6; addLog('draak', `De draak ${a.name} daalt neer uit de hemel`, x, y, 3); break; } } return m; }

/* ---- shaping the land ---- */
const LANDTOOLS = {
  hoger: 'Land omhoog', lager: 'Land omlaag', bos: 'Bos', gras: 'Grasland', bloem: 'Bloemen', zand: 'Woestijn', sneeuw: 'Sneeuw', moeras: 'Moeras', berg: 'Gebergte', rivier: 'Water', rots: 'Rotsen', erts: 'IJzererts', goud: 'Goud', struik: 'Bessen', wis: 'Kaal maken',
};
function drownAt(i) { const x = i % G.W, y = (i / G.W) | 0, b = G.bld[i] && S.bById.get(G.bld[i]); if (b) { if (b.type === 'fire') { const t = S.tById.get(b.town); if (t) { for (const p of t.people.slice()) { leaveTown(p); p.wait = S.time + 2; p.path = null; p.g = ''; } dropTown(t); } } else removeBuilding(b); } near(x + 0.5, y + 0.5, 0.8, false, p => { const j = nearestTile(x, y, 5, q => G.cost[q] > 0); if (j >= 0 && chance(0.8)) { p.x = j % G.W + 0.5; p.y = ((j / G.W) | 0) + 0.5; p.path = null; p.g = ''; p.t = 0.2; p.inside = 0; } else { p.hp = 0; die(p, 'verdronken'); } }); near(x + 0.5, y + 0.5, 0.7, true, a => { if (a.k !== 'draak') killAnimal(a, true); }); }
function baseTerr(i) { const tp = G.temp[i] / 255, ms = G.moist[i] / 255; if (tp < 0.15) return T.SNOW; if (tp < 0.27) return T.TUNDRA; if (tp < 0.7) return ms > 0.62 ? T.MEADOW : T.GRASS; return ms < 0.38 ? T.DESERT : T.SAVANNA; }
/* a hand-made river tile is drawn as one dot of river line */
function riverDot(x, y) { if (!G.riv) G.riv = []; const X = x + 0.5, Y = y + 0.5; if (!G.riv.some(q => q.length === 6 && q[0] === X && q[1] === Y)) G.riv.push([X, Y, 0.62, X, Y, 0.62]); }
function godLand(tool, cx, cy, r) {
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

/* ---- signs from above ---- */
function witness(k, x, y, r, good) {
  S.miracle = { k, t: S.time, x, y }; let n = 0, best = null, seenF = 0; near(x, y, r, false, p => { if (p.inside || ageOf(p) < 5) return; n++; if (p.faith) seenF = seenF || p.faith; if (!p.prophet && isAdult(p) && !p.army && !p.trip && p.town && (!best || p.cha > best.cha)) best = p; if (good) { p.mood = Math.min(100, p.mood + 14); } else p.mood = Math.max(5, p.mood - 14); });
  if (!n) return; const t = best && S.tById.get(best.town), fid = (t && t.faith) || seenF; near(x, y, r, false, p => { if (p.inside || ageOf(p) < 5) return; if (p.faith) p.dev = Math.min(100, p.dev + (good ? 22 : 12)); else if (fid) sway(p, fid, 0.7); if (chance(0.3)) life(p, good ? 'was getuige van een wonder' : 'zag de toorn van de hemel'); });
  if (!fid && best && S.faiths.length < 12 && chance(0.75)) { const f = newFaith(best, { divine: 1 }); addLog('geloof', `Na een teken uit de hemel sticht ${fullName(best)} ${f.name}`, best.x, best.y, 3, best.id); near(x, y, r, false, p => { if (!p.inside && !p.faith && ageOf(p) > 5) { p.faith = f.id; p.dev = 45; p.sched = null; } }); }
}
function strike(x, y, divine) {
  fx('bolt', x + 0.5, y + 0.5); const i = y * G.W + x; ignite(i, true); for (let k = 0; k < 4; k++) { const j = i + DIR8[k][0] + DIR8[k][1] * G.W; if (j >= 0 && j < G.N && chance(0.3)) ignite(j); }
  near(x + 0.5, y + 0.5, 1.5, false, (p, d) => { if (p.inside) return; p.hp -= d < 0.8 ? 60 : 16; if (p.hp <= 0) die(p, divine ? 'god' : 'bliksem'); }); near(x + 0.5, y + 0.5, 1.4, true, a => { a.hp -= a.k === 'draak' ? 160 : 60; if (a.hp <= 0) killAnimal(a); }); const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type !== 'fire' && b.type !== 'field') { b.hp -= 45; if (b.hp <= 0) burnDown(b); } if (divine) witness('bliksem', x, y, 9, false);
}
function godAct(k, x, y) {
  x = clamp(x | 0, 1, G.W - 2); y = clamp(y | 0, 1, G.H - 2); S.gods++; const t = S.tById.get(G.own[y * G.W + x]), tn = t ? t.name : '';
  switch (k) {
    case 'zegen': { fx('bless', x + 0.5, y + 0.5, 5); let n = 0; near(x, y, 5.5, false, p => { p.bless = S.time + DAY * 2; p.hp = p.mhp; p.sick = 0; p.mood = Math.min(100, p.mood + 20); n++; }); if (t) t.fert = Math.max(t.fert, S.time + DAY * 2); witness('zegen', x, y, 7, true); if (n && t) addLog('zegen', `Een hemels licht zegent ${tn}`, x, y, 2); return n; }
    case 'genees': { fx('bless', x + 0.5, y + 0.5, 4); let n = 0; near(x, y, 5.5, false, p => { if (p.sick || p.hp < p.mhp) n++; p.sick = 0; p.hp = p.mhp; if (p.path === null && p.sat < 40) p.sat = 60; }); if (n > 2) witness('zegen', x, y, 6, true); return n; }
    case 'vrucht': { fx('bless', x + 0.5, y + 0.5, 6); if (t) { t.fert = S.time + DAY * 6; addLog('zegen', `Vruchtbare jaren breken aan voor ${tn}`, x, y, 2); } const n = RING.upto(7); for (let q = 0; q < n; q++) { const X = x + RING.dx[q], Y = y + RING.dy[q]; if (!inb(X, Y)) continue; const i = Y * G.W + X, b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type === 'field' && b.st === 1) b.gr = 1; if (G.feat[i] === F.BUSH || G.feat[i] === F.MUSH || isTree(G.feat[i])) { G.grow[i] = 255; calcCost(i); markChunk(i); } else if (!G.feat[i] && !G.bld[i] && !G.road[i] && TERR[G.terr[i]].fert > 0.3 && chance(0.06)) setFeat(i, F.FLOWER, 255); } return 1; }
    case 'wijsheid': { const R = realmOf2(t); if (!R) return 0; fx('bless', x + 0.5, y + 0.5, 4); const nx = ERAS[Math.min(R.era + 1, ERAS.length - 1)].k; R.know += Math.max(20, (nx - ERAS[R.era].k) * 0.34); addLog('boek', `De hemel fluistert geheimen in het oor van ${R.name}`, x, y, 2); return 1; }
    case 'regen': S.weather.k = 'regen'; S.weather.until = S.time + DAY * 0.45; S.drought = 0; if (t) witness('regen', x, y, 6, true); return 1;
    case 'zon': S.weather.k = 'helder'; S.weather.until = S.time + DAY * 0.7; return 1;
    case 'sneeuw': S.weather.k = 'sneeuw'; S.weather.until = S.time + DAY * 0.45; return 1;
    case 'bliksem': strike(x, y, true); if (t && chance(0.5)) addLog('vuur', `De bliksem slaat in bij ${tn}`, x, y, 1); return 1;
    case 'vuur': { let n = 0; for (let q = 0; q < 9; q++) if (ignite((y + ((q / 3) | 0) - 1) * G.W + x + q % 3 - 1, q === 4)) n++; if (t) witness('vuur', x, y, 7, false); return n; }
    case 'storm': S.weather.k = 'storm'; S.weather.until = S.time + DAY * 0.3; return 1;
    case 'meteoor': S.pending.push({ at: S.time + 1.3, k, x, y }); fx('meteor', x + 0.5, y + 0.5); return 1;
    case 'beving': fx('quake', x, y); addLog('vuur', t ? `Een aardbeving treft ${tn}` : 'Een aardbeving schudt het land', x, y, 3); near(x, y, 15, false, p => { if (chance(0.1)) { p.hp -= 18; if (p.hp <= 0) die(p, 'aardbeving'); } }); for (const b of S.buildings.slice()) { const d = dist(b.x, b.y, x, y); if (d > 16 || b.type === 'field' || b.type === 'fire') continue; b.hp -= (1 - d / 17) * rrange(25, 130); if (b.hp <= 0) { fx('dust', b.x + 1, b.y + 1); removeBuilding(b, true); } } for (let q = 0; q < 40; q++) { const X = x + rint(25) - 12, Y = y + rint(25) - 12; if (inb(X, Y)) { G.scorch[Y * G.W + X] = 170; } } G.dirtyB = true; witness('beving', x, y, 14, false); return 1;
    case 'wind': S.twisters.push({ x: x + 0.5, y: y + 0.5, a: rnd() * 6.283, t: 14, n: 0 }); addLog('vuur', t ? `Een wervelwind raast door ${tn}` : 'Een wervelwind raast over het land', x, y, 2); return 1;
    case 'plaag': { let n = 0; near(x, y, 4, false, p => { if (!p.sick) { p.sick = 3 + rnd() * 2; n++; } }); if (n) { S.plague = S.time + DAY * 14; fx('plague', x + 0.5, y + 0.5, 4); addLog('schedel', `Een vreemde ziekte breekt uit${t ? ' in ' + tn : ''}`, x, y, 3); witness('plaag', x, y, 6, false); } return n; }
    case 'droogte': S.drought = S.time + DAY * 3; S.weather.k = 'helder'; S.weather.until = S.time + DAY * 2; addLog('vuur', 'De hemel sluit zich: een lange droogte begint', x, y, 3); return 1;
  }
  return 0;
}
function impact(q) {
  const { x, y } = q; fx('boom', x + 0.5, y + 0.5); addLog('vuur', 'Een vallende ster slaat een krater in het land', x, y, 3); const n = RING.upto(5);
  near(x + 0.5, y + 0.5, 4.6, false, (p, d) => { p.hp -= d < 9 ? 200 : 26; p.inside = 0; if (p.hp <= 0) die(p, 'meteoor'); }); near(x + 0.5, y + 0.5, 4.2, true, a => { a.hp -= 300; if (a.hp <= 0) killAnimal(a); });
  for (let k = 0; k < n; k++) { const X = x + RING.dx[k], Y = y + RING.dy[k], d = Math.hypot(RING.dx[k], RING.dy[k]); if (X < 1 || Y < 1 || X >= G.W - 1 || Y >= G.H - 1) continue; const i = Y * G.W + X, b = G.bld[i] && S.bById.get(G.bld[i]); if (b && d < 4.2) { if (b.type === 'fire') { b.hp = 100; } else removeBuilding(b, true); } if (isWater(G.terr[i])) continue; G.scorch[i] = 255; if (d < 3.4 && !(G.bld[i])) { setFeat(i, d < 3 && chance(0.12) ? F.IRON : 0, 255); if (G.terr[i] !== T.PEAK) { setTerr(i, T.ASH); G.elev[i] = Math.max(98, G.elev[i] - (3.5 - d) * 9); } } else if (chance(0.5)) ignite(i, true); } G.dirtyE = G.dirtyB = true; witness('ster', x, y, 14, false);
}
function eventsTick(dt) {
  for (let k = S.pending.length - 1; k >= 0; k--) if (S.time >= S.pending[k].at) { const q = S.pending[k]; S.pending.splice(k, 1); if (q.k === 'meteoor') impact(q); }
  for (let k = S.twisters.length - 1; k >= 0; k--) { const w = S.twisters[k]; w.t -= dt; w.a += rrange(-1, 1) * dt * 2.4; w.x = clamp(w.x + Math.cos(w.a) * 2.2 * dt, 2, G.W - 3); w.y = clamp(w.y + Math.sin(w.a) * 2.2 * dt, 2, G.H - 3); w.n -= dt; if (w.n <= 0) { w.n = 0.25; const i = (w.y | 0) * G.W + (w.x | 0); for (let z = 0; z < 9; z++) { const j = i + (z % 3) - 1 + (((z / 3) | 0) - 1) * G.W; if (isTree(G.feat[j]) && chance(0.4)) { setFeat(j, F.STUMP, 0); fx('leaf', j % G.W, (j / G.W) | 0); } const b = G.bld[j] && S.bById.get(G.bld[j]); if (b && b.type !== 'fire') { b.hp -= b.type === 'field' ? 0 : 9; if (b.type === 'field') { b.st = 0; b.gr = 0; } if (b.hp <= 0) removeBuilding(b, true); } } near(w.x, w.y, 1.6, false, p => { if (p.inside) return; p.hp -= 5; if (p.hp <= 0) return die(p, 'storm'); const a = rnd() * 6.283, X = p.x + Math.cos(a) * 3, Y = p.y + Math.sin(a) * 3; if (walkable(X, Y)) { p.x = X; p.y = Y; p.path = null; p.g = ''; p.t = 1; } }); } if (w.t <= 0) S.twisters.splice(k, 1); }
  if (S.plague && S.time > S.plague) S.plague = 0;
}

/* ---- meddling with people, faiths and realms ---- */
function godProphet(p, o) { const f = newFaith(p, Object.assign({ divine: 1 }, o)); for (const id of [p.spouse, ...p.kids.map(k => k.id)]) { const q = id && S.pById.get(id); if (q && !q.prophet) { q.faith = f.id; q.dev = 70; q.sched = null; } } near(p.x, p.y, 7, false, q => { if (q.id !== p.id && !q.prophet && ageOf(q) > 5 && chance(0.55)) { q.faith = f.id; q.dev = 45; q.sched = null; } }); fx('bless', p.x, p.y, 4); addLog('geloof', `Een stem uit de hemel roept ${fullName(p)} tot profeet van ${f.name}`, p.x, p.y, 3, p.id); S.gods++; return f; }
function godTenet(f, k, v) { const old = f.ten[k]; f.ten[k] = v; if (Math.abs(old - v) > 0.7) { let n = 0; for (const p of S.people) if (p.faith === f.id && !p.prophet && has(p, 'twijfel')) { p.dev -= 25; n++; } } f.hist.push({ t: S.time, k, v }); S.gods++; }
function godRelation(a, b, d) { const L = addMod(a.id, b.id, d > 0 ? 'hemelse verzoening' : 'hemelse tweedracht', d, 0.985); L.known = 1; L.v = clamp(L.v + d * 0.8, -100, 100); S.gods++; return L; }
function godPeace(a, b) { const L = relIf(a.id, b.id); if (!L) return; const w = L.war && S.wars.find(q => q.id === L.war); if (w) { endWar(w, 0); addLog('duif', `De hemel dwingt ${a.name} en ${b.name} tot vrede`, S.tById.get(a.cap).x, S.tById.get(a.cap).y, 3); } S.gods++; }
function godWar(a, b) { const L = rel(a.id, b.id); L.known = 1; L.truce = 0; L.v = Math.min(L.v, -45); S.gods++; return declareWar(a, b, 'een teken uit de hemel'); }
function godAlly(a, b) { const L = rel(a.id, b.id); if (L.war) godPeace(a, b); L.known = 1; L.ally = 1; addMod(a.id, b.id, 'hemels verbond', 40, 0.99); L.v = Math.max(L.v, 50); addLog('hand', `Onder het oog van de hemel sluiten ${a.name} en ${b.name} een verbond`, S.tById.get(a.cap).x, S.tById.get(a.cap).y, 3); S.gods++; }
function godCrown(p) { const r = realmOf(p); if (!r) return false; const o = r.ruler && S.pById.get(r.ruler); if (o && o !== p) { o.job = ''; o.sched = null; life(o, `werd afgezet als ${jobName(Object.assign({}, o, { job: 'vorst' }))}`); } const c = S.tById.get(r.cap); if (c && p.town !== c.id) joinTown(p, c, true); r.dyn = p.fam; crown(r, p); addLog('kroon', `Door de hemel aangewezen: ${fullName(p)} is de nieuwe ${jobName(p)} van ${r.name}`, p.x, p.y, 3, p.id); S.gods++; return true; }
