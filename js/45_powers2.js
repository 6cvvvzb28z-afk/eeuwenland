'use strict';
/* More godly tools: volcanoes, flood, harvests, the eraser, the hand, love, heroes, gold, eclipse. */

Object.assign(LANDTOOLS, { gum: 'Gum' });

/* ---- the eraser: takes away what is dead, burnt or fallen, leaves what lives ---- */
function godErase(cx, cy, r) {
  const n = RING.upto(r); let c = 0;
  for (let k = 0; k < n; k++) {
    if (Math.hypot(RING.dx[k], RING.dy[k]) > r + 0.3) continue; const x = (cx | 0) + RING.dx[k], y = (cy | 0) + RING.dy[k]; if (!inb(x, y)) continue; const i = y * G.W + x, f = G.feat[i];
    if (f === F.STUMP || f === F.RUIN || f === F.BURNT) { setFeat(i, 0, 0); c++; } if (G.scorch[i]) { G.scorch[i] = 0; G.dirtyB = true; c++; } if (G.terr[i] === T.ASH) { setTerr(i, baseTerr(i)); c++; }
    if (G.burn[i]) { const q = S.fires.findIndex(z => z.x === x && z.y === y); if (q >= 0) S.fires.splice(q, 1); G.burn[i] = 0; c++; }
  }
  if (c) fx('clear', cx, cy, r); return c;
}

/* ---- volcanoes ---- */
/* S.volcs: {x, y, t: seconds of eruption left, r: reach, heat, name, n} ; sleeping ones stay on the map */
function volcAt(x, y, r) { return (S.volcs || []).find(v => dist2(v.x, v.y, x, y) < r * r); }
function godVolcano(x, y) {
  if (!S.volcs) S.volcs = []; let v = volcAt(x, y, 7); const i = y * G.W + x, t = G.terr[i], own = S.tById.get(G.own[i]);
  if (!v) {
    const onRock = t === T.MOUNTAIN || t === T.PEAK || t === T.HILL; v = { id: S.nid++, x, y, t: 0, name: pick(['Vuurberg', 'De Oude Smid', 'Rookhoorn', 'Gloeikop', 'Donderketel', 'Asvader', 'De Rode Reus', 'Brandkruin']) }; let g = 0; while (S.volcs.some(q => q.name === v.name) && g++ < 9) v.name = v.name + ' II'; S.volcs.push(v);
    // the ground swells into a cone; from the sea rises a new island
    const R = onRock ? 3 : 4.6, n = RING.upto(R + 2.5); for (let k = 0; k < n; k++) { const X = x + RING.dx[k], Y = y + RING.dy[k], d = Math.hypot(RING.dx[k], RING.dy[k]) + (hash2(X, Y) - 0.5) * 1.3; if (X < 1 || Y < 1 || X >= G.W - 1 || Y >= G.H - 1) continue; const j = Y * G.W + X, b = G.bld[j] && S.bById.get(G.bld[j]); if (d < R) { if (b && b.type !== 'fire') removeBuilding(b, true); if (G.bld[j]) continue; if (G.feat[j]) setFeat(j, 0, 0); setTerr(j, d < R * 0.5 ? T.PEAK : T.MOUNTAIN); G.elev[j] = Math.max(G.elev[j], 236 - d * 9); } else if (d < R + 2 && isWater(G.terr[j])) { setTerr(j, d < R + 1 ? T.ASH : T.BEACH); G.elev[j] = 112; } }
    G.dirtyE = true; addLog('vuur', isWater(t) ? `Uit zee rijst een vulkaan op: ${v.name}` : onRock ? `De berg barst open: ${v.name} is een vulkaan` : `De aarde scheurt en een vulkaan rijst op: ${v.name}`, x, y, 3);
  } else addLog('vuur', `${v.name} barst uit${own ? ' boven ' + own.name : ''}`, v.x, v.y, 3);
  v.t = 26 + rnd() * 10; v.r = 6 + rnd() * 3; v.n = 0; v.flow = []; v.last = S.time; const a0 = rnd() * 6.283; for (let k = 0; k < 4; k++) v.flow.push({ x: v.x + 0.5, y: v.y + 0.5, a: a0 + k * 1.57 + rrange(-0.5, 0.5), n: 9 + rint(9) });
  fx('volcano', v.x + 0.5, v.y + 0.5, v.id); near(v.x, v.y, 34, false, p => { if (!p.inside && !p.army) p.mood = Math.max(5, p.mood - 15); }); for (const q of S.towns) if (dist2(q.x, q.y, v.x, v.y) < 700) q.alarm = Math.max(q.alarm, S.time + 14); witness('vuur', v.x, v.y, 18, false); return 1;
}
function lavaAt(i) { if (G.terr[i] === T.LAVA) return; const b = G.bld[i] && S.bById.get(G.bld[i]); if (b) { if (b.type === 'fire') return; burnDown(b); } const x = i % G.W + 0.5, y = ((i / G.W) | 0) + 0.5; near(x, y, 0.75, false, p => { p.hp -= 60; if (p.hp <= 0) die(p, 'lava'); }); near(x, y, 0.75, true, a => { if (a.k !== 'draak') killAnimal(a); }); if (G.feat[i]) setFeat(i, 0, 0); G.wear[i] = 0; G.road[i] = 0; const w = isWater(G.terr[i]); setTerr(i, w ? T.ASH : T.LAVA); if (w) { G.elev[i] = 108; G.dirtyE = true; fx('steam', x, y); } else { S.lava.push({ i, t: S.time + 10 + rnd() * 26 }); } }
function volcTick(dt) {
  if (!S.lava) S.lava = [];
  for (let k = S.lava.length - 1; k >= 0; k--) { const q = S.lava[k]; if (S.time > q.t) { S.lava.splice(k, 1); if (G.terr[q.i] === T.LAVA) { setTerr(q.i, T.ASH); G.scorch[q.i] = 160; G.dirtyB = true; } } else if (rnd() < dt * 0.35) { const d = DIR8[rint(8)], j = q.i + d[0] + d[1] * G.W; if (j > 0 && j < G.N && burnable(j)) ignite(j); } }
  if (!S.volcs || !S.volcs.length) return;
  for (const v of S.volcs) {
    if (v.t <= 0) { if (rnd() < dt / (YEAR * 90)) { v.t = 14 + rnd() * 10; v.r = 6; v.n = 0; v.flow = [{ x: v.x + 0.5, y: v.y + 0.5, a: rnd() * 6.283, n: 8 }]; addLog('vuur', `${v.name} wordt wakker en spuwt vuur`, v.x, v.y, 3); fx('volcano', v.x + 0.5, v.y + 0.5, v.id); } continue; }
    v.t -= dt; v.n -= dt; if (v.n > 0) continue; v.n = 0.55;
    for (const q of v.flow) { if (q.n <= 0) continue; q.n--; // lava looks for the way down
      let best = -1, bs = 1e9; for (let z = 0; z < 8; z++) { const X = (q.x | 0) + DIR8[z][0], Y = (q.y | 0) + DIR8[z][1]; if (X < 1 || Y < 1 || X >= G.W - 1 || Y >= G.H - 1) continue; const j = Y * G.W + X; if (G.terr[j] === T.LAVA) continue; const s = G.elev[j] - 10 * (Math.cos(q.a) * DIR8[z][0] + Math.sin(q.a) * DIR8[z][1]) + rnd() * 9; if (s < bs) { bs = s; best = j; } } if (best < 0) { q.n = 0; continue; } q.x = best % G.W + 0.5; q.y = ((best / G.W) | 0) + 0.5; lavaAt(best); if (rnd() < 0.3) lavaAt(best + (rnd() < 0.5 ? 1 : -1)); if (isWater(G.terr[best])) q.n -= 3; }
    if (rnd() < 0.5) { const a = rnd() * 6.283, r = 3 + rnd() * (v.r + 5), X = clamp(Math.round(v.x + Math.cos(a) * r), 1, G.W - 2), Y = clamp(Math.round(v.y + Math.sin(a) * r), 1, G.H - 2); fx('lavaball', v.x + 0.5, v.y - 1, X + 0.5, Y + 0.5); S.pending.push({ at: S.time + 1.1, k: 'bom', x: X, y: Y }); }
    for (let z = 0; z < 7; z++) { const X = v.x + rint(27) - 13, Y = v.y + rint(27) - 13; if (inb(X, Y)) { const j = Y * G.W + X; if (!isWater(G.terr[j])) { G.scorch[j] = Math.min(255, G.scorch[j] + 40); G.dirtyB = true; } } } if (v.t <= 0) addLog('vuur', `${v.name} komt tot rust. De as maakt de grond vruchtbaar`, v.x, v.y, 2);
  }
}
function lavaBomb(q) { const i = q.y * G.W + q.x; fx('boomje', q.x + 0.5, q.y + 0.5); ignite(i, true); near(q.x + 0.5, q.y + 0.5, 1.3, false, p => { if (p.inside) return; p.hp -= 24; if (p.hp <= 0) die(p, 'lava'); }); const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type !== 'fire' && b.type !== 'field') { b.hp -= 35; if (b.hp <= 0) burnDown(b); } }
CAUSE.lava = 'kwam om in de lava'; CAUSE.vloed = 'werd meegesleurd door de vloed';

/* ---- flood: the sea comes ashore and goes back ---- */
function godFlood(x, y) {
  const s = nearestTile(x, y, 30, i => G.region[i] < 0 && G.waterSize[-G.region[i]] > 120); if (s < 0) return 0; const sx = s % G.W, sy = (s / G.W) | 0; let dx = x - sx, dy = y - sy; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  S.floods = S.floods || []; S.floods.push({ x: sx - dx * 3, y: sy - dy * 3, dx, dy, go: Math.min(26, l + 9), n: 0, w: 9, hit: {} }); const t = S.tById.get(G.own[y * G.W + x]); addLog('golf', t ? `Een vloedgolf rolt op ${t.name} af` : 'Een vloedgolf rolt het land op', x, y, 3); if (t) t.alarm = S.time + 9; fx('wave', sx, sy); return 1;
}
function floodTick(dt) {
  if (!S.floods) return; for (let k = S.floods.length - 1; k >= 0; k--) {
    const f = S.floods[k], v = 4.4 * dt; f.x += f.dx * v; f.y += f.dy * v; f.go -= v; f.n -= dt; if (f.n <= 0) {
      f.n = 0.2; for (let q = -f.w; q <= f.w; q += 0.8) { const X = Math.round(f.x - f.dy * q + rrange(-0.6, 0.6)), Y = Math.round(f.y + f.dx * q + rrange(-0.6, 0.6)); if (!inb(X, Y)) continue; const i = Y * G.W + X; if (isWater(G.terr[i]) || G.elev[i] > 176) continue; if (chance(0.5)) fx('splash', X + 0.5, Y + 0.5); if (G.burn[i]) { const z = S.fires.findIndex(p => p.x === X && p.y === Y); if (z >= 0) S.fires.splice(z, 1); G.burn[i] = 0; } G.scorch[i] = 0; G.dirtyB = true; G.wear[i] = Math.max(0, G.wear[i] - 60); const f1 = G.feat[i]; if (f1 && f1 !== F.IRON && f1 !== F.GOLD && f1 !== F.ROCK && chance(isTree(f1) ? 0.22 : 0.6)) setFeat(i, isTree(f1) ? F.STUMP : 0, 0);
        const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && !f.hit[b.id]) { f.hit[b.id] = 1; if (b.type === 'field') { b.st = 0; b.gr = 0; } else if (b.type !== 'fire') { b.hp -= rrange(30, 95) * (b.tier >= 2 || b.race === RACE_DWARF ? 0.6 : 1); if (b.hp <= 0) removeBuilding(b, true); } } near(X + 0.5, Y + 0.5, 0.9, false, p => { if (p.inside || f.hit['p' + p.id]) return; f.hit['p' + p.id] = 1; p.hp -= rrange(8, 34); p.path = null; p.g = ''; p.t = 0.6; const x2 = p.x + f.dx * 2.5, y2 = p.y + f.dy * 2.5; if (walkable(x2, y2)) { p.x = x2; p.y = y2; } if (p.hp <= 0) die(p, 'vloed'); }); near(X + 0.5, Y + 0.5, 0.8, true, a => { if (a.k !== 'draak' && chance(0.3)) killAnimal(a, true); }); }
    } if (f.go <= 0) S.floods.splice(k, 1);
  }
}

/* ---- harvest ---- */
function godHarvest(x, y, v) { const t = S.tById.get(G.own[y * G.W + x]); if (!t) return 0; t.crop = { v, until: S.time + DAY * 4 }; let n = 0; for (const b of t.blds) if (b.type === 'field' && b.prog >= 1) { n++; if (v > 0) { if (b.st === 0) b.st = 1; b.gr = 1; b.st = 2; } else { b.st = b.st === 2 ? 1 : b.st; b.gr *= 0.15; } fx(v > 0 ? 'bless' : 'plague', b.x + 1, b.y + 1, 1.2); } if (v < 0) t.food *= 0.55; else t.feast = dayNow(); addLog(v > 0 ? 'aar' : 'honger', v > 0 ? `De akkers van ${t.name} buigen door onder het graan` : `De oogst van ${t.name} verdort op het veld`, t.x, t.y, 2); witness(v > 0 ? 'regen' : 'vuur', t.x, t.y, 9, v > 0); return 1; }

/* ---- people ---- */
function nearestPerson(x, y, r = 2.6) { return nearest(x, y, r, false, p => !p.inside); }
function godLove(x, y) {
  const p = nearestPerson(x, y); if (!p) return 0; if (!isAdult(p)) return -1; const ok = q => q.id !== p.id && isAdult(q) && !kin(p, q) && q.id !== p.spouse && !q.army; let q = nearest(p.x, p.y, 14, false, z => ok(z) && !z.spouse && z.male !== p.male) || nearest(p.x, p.y, 14, false, z => ok(z) && !z.spouse); if (!q) return -2;
  if (p.spouse) { const s = S.pById.get(p.spouse); if (s) { s.spouse = 0; s.mood = Math.max(5, s.mood - 35); s.grief = S.time + DAY; s.sched = null; life(s, `werd verlaten door ${p.name}`); } p.spouse = 0; life(p, 'verloor plots het hart aan een ander'); } marry(p, q); fx('love', p.x, p.y); fx('love', q.x, q.y); addLog('hart', `Getroffen door een liefdespijl: ${fullName(p)} en ${fullName(q)}`, p.x, p.y, 2, p.id); if (!p.path) { p.dir = q.x >= p.x ? 1 : -1; p.act = A.LOVE; p.t = 3; } return 1;
}
function godHero(x, y) { const p = nearestPerson(x, y); if (!p) return 0; if (!isAdult(p)) return -1; p.hero = 1; p.bless = S.time + YEAR * 400; p.mhp = Math.max(p.mhp, 160); p.hp = p.mhp; p.skill = 1; p.brave = 1; p.sick = 0; p.life = Math.max(p.life, ageOf(p) + RACES[p.race].life * 0.9); p.title = p.title || pick(['de Gezegende', 'Hemelkind', 'de Onoverwinnelijke', 'de Lichtdrager', 'met de Gouden Hand']); fx('bless', p.x, p.y, 3); life(p, 'werd door de hemel tot halfgod verheven'); addLog('ster', `${fullName(p)} wordt een halfgod: ${p.title}`, p.x, p.y, 3, p.id); witness('zegen', p.x, p.y, 8, true); return 1; }
function godGold(x, y) { const t = S.tById.get(G.own[y * G.W + x]); if (!t) return 0; const n = 20 + rint(15); t.gold = Math.min(t.cap, t.gold + n); for (const p of t.people) p.mood = Math.min(100, p.mood + 10); fx('gold', x + 0.5, y + 0.5); addLog('munt', `Het regent goud in ${t.name}`, t.x, t.y, 2); witness('zegen', x, y, 7, true); return n; }
function godEclipse(x, y) { S.eclipse = S.time + 12; S.eclipse0 = S.time; let n = 0; for (const p of S.people) { if (p.inside || ageOf(p) < 5) continue; if (p.faith) p.dev = Math.min(100, p.dev + 18); else n++; p.mood = Math.max(5, p.mood - 6); if (!p.path && !p.army && !p.foe && chance(0.5)) { p.act = A.PRAY; p.t = 3 + rnd() * 4; p.g = 'pray'; } } fx('eclipse', x, y); addLog('zon', 'De zon verdwijnt aan een heldere hemel. Overal vallen mensen op hun knieën', x, y, 3); witness('ster', x, y, 30, true); return 1; }
/* the hand: lift someone up and put them down somewhere else */
function handPick(x, y) { const p = nearestPerson(x, y, 1.6), a = p ? null : nearest(x, y, 1.6, true, q => q.k !== 'draak'); const o = p || a; if (!o) return null; if (p) { p.path = null; p.g = ''; p.foe = p.foeA = 0; p.act = A.PLAY; p.t = 999; } else { a.tx = -1; a.foe = a.foeA = 0; a.act = 0; a.t = 999; } o.held = 1; fx('pick', o.x, o.y); return { o, person: !!p }; }
function handMove(h, x, y) { h.o.x = clamp(x, 0.6, G.W - 0.6); h.o.y = clamp(y, 0.6, G.H - 0.6); }
function handDrop(h) {
  const o = h.o; o.held = 0; o.t = 0.8; o.act = 0; if (o.dead) return; const i = (o.y | 0) * G.W + (o.x | 0), t = G.terr[i]; fx('drop', o.x, o.y);
  if (t === T.LAVA) { if (h.person) { o.hp = 0; die(o, 'lava'); } else killAnimal(o); return; } if (!G.cost[i]) { const j = nearestTile(o.x, o.y, isWater(t) ? 4 : 6, q => G.cost[q] > 0); if (j < 0) { fx('splash', o.x, o.y); if (h.person) { o.hp = 0; die(o, 'verdronken'); } else killAnimal(o, true); return; } if (isWater(t)) fx('splash', o.x, o.y); o.x = j % G.W + 0.5; o.y = ((j / G.W) | 0) + 0.5; }
  if (h.person) { o.trip = null; o.path = null; o.g = ''; o.rs = -1; const tn = o.town && S.tById.get(o.town); if (!o.lifted) { o.lifted = 1; life(o, 'werd opgetild door een onzichtbare hand'); if (!o.faith && chance(0.5)) { const f = S.faiths.find(q => SYMBOLS[q.sym].k === 'oog'); if (f) { o.faith = f.id; o.dev = 70; } } else o.dev = Math.min(100, o.dev + 25); } if (tn && dist2(o.x, o.y, tn.x, tn.y) > 2500) { const nt = S.towns.filter(q => dist2(q.x, q.y, o.x, o.y) < 260)[0]; if (o.job !== 'vorst') { leaveTown(o); o.wait = S.time + 1.5; if (nt) joinTown(o, nt); } } }
}

const _godAct0 = godAct;
godAct = function (k, x, y) {
  x = clamp(x | 0, 1, G.W - 2); y = clamp(y | 0, 1, G.H - 2);
  switch (k) { case 'vulkaan': S.gods++; return godVolcano(x, y); case 'vloed': S.gods++; return godFlood(x, y); case 'oogst': S.gods++; return godHarvest(x, y, 1); case 'misoogst': S.gods++; return godHarvest(x, y, -1); case 'pijl': S.gods++; return godLove(x, y); case 'held': S.gods++; return godHero(x, y); case 'goudregen': S.gods++; return godGold(x, y); case 'eclips': S.gods++; return godEclipse(x, y); }
  return _godAct0(k, x, y);
};
const _godLand0 = godLand;
godLand = function (tool, cx, cy, r) { return tool === 'gum' ? godErase(cx, cy, r) : _godLand0(tool, cx, cy, r); };
const _eventsTick0 = eventsTick;
eventsTick = function (dt) { for (let k = S.pending.length - 1; k >= 0; k--) { const q = S.pending[k]; if (S.time < q.at) continue; if (q.k === 'bom') { S.pending.splice(k, 1); lavaBomb(q); } else if (q.k === 'opstand') { S.pending.splice(k, 1); risingEnds(q.r); } } _eventsTick0(dt); volcTick(dt); floodTick(dt); };
