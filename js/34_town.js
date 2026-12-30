'use strict';
/* Villages: choosing a site, planning houses and fields, dividing the work. */

/* how good is this spot for a new village of this people? */
function siteScore(race, x, y) {
  const g = G; if (x < 5 || y < 5 || x > g.W - 6 || y > g.H - 6) return -1; const i0 = y * g.W + x; if (!TERR[g.terr[i0]].build || g.bld[i0]) return -1;
  let ok = 0, fert = 0, wood = 0, water = 0, rock = 0, forest = 0, n = 0, bush = 0;
  const m = RING.upto(9);
  for (let k = 0; k < m; k++) {
    const X = x + RING.dx[k], Y = y + RING.dy[k]; if (X < 0 || Y < 0 || X >= g.W || Y >= g.H) continue; const i = Y * g.W + X, t = g.terr[i], D = TERR[t]; n++;
    if (k < 60 && D.build) ok++; if (D.build && !isTree(g.feat[i])) fert += D.fert; const f = g.feat[i]; if (isTree(f)) wood++; if (t === T.FOREST || t === T.JUNGLE) forest++; if (isWater(t)) water++; if (t === T.HILL || t === T.MOUNTAIN || f === F.ROCK) rock++; if (f === F.BUSH || f === F.MUSH) bush++;
  }
  if (ok < 50) return -1; let s = Math.min(fert, 110) * 0.5 + Math.min(wood, 45) * 0.7 + Math.min(water, 28) * 0.8 + Math.min(bush, 8) * 2 + Math.min(rock, 14) * 0.5; if (wood > 170) s -= 14; if (fert < 14) s -= 24;
  if (race === RACE_ELF) s += Math.min(forest, 120) * 0.45; if (race === RACE_DWARF) s += Math.min(rock, 60) * 0.95; if (race === RACE_GNOME) s += Math.min(forest, 90) * 0.32 + bush * 2; if (race === RACE_ORC && (g.terr[i0] === T.SAVANNA || g.terr[i0] === T.DESERT || g.terr[i0] === T.TUNDRA)) s += 26;
  if (g.temp[i0] < 38) s -= 22; if (g.own[i0]) s -= 60; return s;
}
function findTownSite(race, x, y, r, realm, minGap = 20) {
  const reg = G.region[(y | 0) * G.W + (x | 0)]; let best = -1, bs = 6;
  for (let k = 0; k < 70; k++) {
    const a = rnd() * 6.283, d = (realm ? 0.35 + 0.65 * Math.sqrt(rnd()) : Math.sqrt(rnd())) * r, X = Math.round(x + Math.cos(a) * d), Y = Math.round(y + Math.sin(a) * d); if (!inb(X, Y) || G.region[Y * G.W + X] !== reg) continue;
    if (S.towns.some(t => dist2(t.x, t.y, X, Y) < minGap * minGap)) continue; const o = G.own[Y * G.W + X]; if (o && realm) { const q = S.tById.get(o); if (q && q.realm !== realm.id) continue; }
    const s = siteScore(race, X, Y) - d * 0.35; if (s > bs) { bs = s; best = Y * G.W + X; }
  }
  return best;
}
function geoOf(x, y) { const near1 = (r, f) => nearestTile(x, y, r, f) >= 0; return { river: near1(6, i => G.terr[i] === T.RIVER), coast: near1(8, i => isSea(G.terr[i])), hill: near1(6, i => G.terr[i] >= T.HILL && G.terr[i] <= T.PEAK), wood: countTiles(x, y, 8, i => isTree(G.feat[i])) > 45, wet: near1(7, i => G.terr[i] === T.SWAMP) }; }

function foundTown(p, x, y, realm) {
  const race = realm ? realm.race : p.race, geo = geoOf(x, y), name = placeName(race, geo, S.names); S.names.add(name);
  const t = {
    id: S.nid++, name, race, realm: realm ? realm.id : 0, x, y, founded: S.time, people: [], blds: [], food: 14, wood: 8, stone: 0, iron: 0, gold: 0, tools: 0, arms: 0, made: {}, cap: 60, rad: 7, era: realm ? realm.era : 0, leader: 0, alarm: 0, feast: -9,
    beds: 0, eat: 1, cem: 0, shore: [], pave: [], cut: 0, green: 0, temp: G.temp[y * G.W + x], wed: 0, births: 0, deaths: 0, loyal: 80, captured: 0, faith: 0, fshare: 0, day: dayNow(), plan: S.time + 2, partners: [], fert: 0, geo, orig: realm ? realm.id : 0, trades: 0, noway: {},
  };
  S.towns.push(t); S.tById.set(t.id, t); addBuilding('fire', x, y, t, { done: true });
  p.trek = 0; joinTown(p, t, true); life(p, `stichtte ${name}`); if (!realm) realm = newRealm(race, t, p); if (realm.ruler !== p.id) p.job = 'leider'; t.leader = p.id; p.sched = null;
  near(x, y, 16, false, q => { if (q !== p && !q.town && !q.army && !q.trek && (q.race === race)) joinTown(q, t); });
  t.food += t.people.length * 3; claim(t); t.shore = findShore(t); planJobs(t); addLog('huis', `${name} is gesticht door ${fullName(p)}`, x, y, S.towns.length < 14 ? 3 : 2, p.id); return t;
}
function joinTown(p, t, quiet) {
  if (p.town === t.id) return; if (p.town) leaveTown(p); p.town = t.id; t.people.push(p); p.trek = 0; p.trip = null; p.home = 0; p.inside = 0; p.sched = null; const child = ageOf(p) < RACES[p.race].adult; { const R = realmOf2(t); p.job = child ? 'kind' : R && R.ruler === p.id ? 'vorst' : p.prophet ? 'priest' : isOld(p) ? 'oud' : ''; }
  if (!quiet) life(p, `vestigde zich in ${t.name}`);
}
function leaveTown(p) { const t = S.tById.get(p.town); if (t) { const k = t.people.indexOf(p); if (k >= 0) t.people.splice(k, 1); if (t.leader === p.id) t.leader = 0; } const b = p.home && S.bById.get(p.home); if (b) { const k = b.res.indexOf(p.id); if (k >= 0) b.res.splice(k, 1); } p.town = 0; p.home = 0; p.inside = 0; p.sched = null; p.wait = S.time + 1; p.land = S.time; if (p.job !== 'vorst') p.job = 'nomad'; }

/* land that belongs to the village */
function claim(t) {
  const n = RING.upto(t.rad), id = t.id;
  for (let k = 0; k < n; k++) {
    const X = t.x + RING.dx[k], Y = t.y + RING.dy[k]; if (!inb(X, Y)) continue; const i = Y * G.W + X, o = G.own[i]; if (o === id || G.terr[i] <= T.SEA || G.terr[i] === T.LAKE) continue;
    if (o) { const q = S.tById.get(o); if (q) { const dq = dist2(X, Y, q.x, q.y), dt = RING.dx[k] * RING.dx[k] + RING.dy[k] * RING.dy[k]; if (q.realm === t.realm ? dq <= dt : dq < dt * 2.2) continue; } }
    G.own[i] = id;
  }
  G.dirtyC = true;
}
function findShore(t) {
  const out = [], n = RING.upto(20), reg = G.region[t.y * G.W + t.x];
  for (let k = 0; k < n && out.length < 14; k++) { const X = t.x + RING.dx[k], Y = t.y + RING.dy[k]; if (!inb(X, Y)) continue; const i = Y * G.W + X; if (G.region[i] !== reg || !G.cost[i] || G.terr[i] === T.RIVER) continue; for (let z = 0; z < 4; z++) { const a = X + DIR8[z][0], b = Y + DIR8[z][1]; if (inb(a, b) && isWater(G.terr[b * G.W + a]) && G.road[b * G.W + a] !== 3) { if (!out.some(o => dist2(o[0] % G.W, (o[0] / G.W) | 0, X, Y) < 3)) out.push([i, b * G.W + a]); break; } } }
  return out;
}

/* ---- where to put a building ---- */
function findSite(t, type) {
  const d = BT[type], w = d.w, h = d.h, g = G, reg = g.region[t.y * g.W + t.x], solid = d.solid, R = type === 'mine' ? 26 : type === 'port' ? 22 : Math.min(26, t.rad + 5), n = RING.upto(R); let best = -1, bs = 1e9;
  for (let k = 0; k < n; k++) {
    const X = t.x + RING.dx[k], Y = t.y + RING.dy[k], dd = Math.sqrt(RING.dx[k] * RING.dx[k] + RING.dy[k] * RING.dy[k]); if (dd - 12 > bs) break; if (X < 2 || Y < 2 || X + w > g.W - 2 || Y + h > g.H - 3) continue;
    const cx = X + w / 2 - 0.5 - t.x, cy = Y + h / 2 - 0.5 - t.y; if (Math.abs(cx) < 1.6 + w / 2 && Math.abs(cy) < 1.6 + h / 2) continue;
    let s = dd + hash2(X * 31 + t.id, Y) * 2.2, ok = true, fert = 0;
    const m = solid ? 1 : 0;
    for (let yy = -m; yy < h + m && ok; yy++) for (let xx = -m; xx < w + m; xx++) {
      const i = (Y + yy) * g.W + X + xx, inside = yy >= 0 && xx >= 0 && yy < h && xx < w, b = g.bld[i];
      if (inside) { const f = g.feat[i]; if (b || !TERR[g.terr[i]].build || g.region[i] !== reg || g.road[i] >= 2 || f === F.IRON || f === F.GOLD || f === F.GRAVE) { ok = false; break; } if (g.own[i] && g.own[i] !== t.id) { ok = false; break; } if (isTree(f)) s += 0.45; if (g.road[i]) s += solid ? 2.5 : 1.2; fert += TERR[g.terr[i]].fert; }
      else if (b) { const B = S.bById.get(b); if (B && BT[B.type].solid) { ok = false; break; } }
    }
    if (!ok) continue; const door = (Y + h) * g.W + X + (w >> 1); if (solid && (!g.cost[door] || g.terr[door] === T.RIVER)) continue; fert /= w * h;
    if (type === 'field') { if (fert < 0.28) continue; s -= fert * 5; if (dd < 4.5) s += 7; for (const [a, b] of [[-1, 0], [w, 0], [0, -1], [0, h]]) { const q = g.bld[(Y + b) * g.W + X + a], B = q && S.bById.get(q); if (B && B.type === 'field') s -= 2.4; } if ((X - t.x) & 1) s += 0.9; if ((Y - t.y) & 1) s += 0.9; }
    else if (type === 'house') { s += fert * 1.4; } else if (type === 'temple' || type === 'hall') s += Math.abs(dd - 5.5) * 0.8; else if (type === 'tower') s = Math.abs(dd - t.rad * 0.85) * 1.5; else if (type === 'barracks' || type === 'mill') s += Math.abs(dd - 9) * 0.7; else if (type === 'smith') s += Math.abs(dd - 7) * 0.4;
    else if (type === 'mine') { const q = nearestTile(X, Y, 3, i => g.terr[i] === T.MOUNTAIN); if (q < 0 && g.terr[Y * g.W + X] !== T.HILL) continue; s += q >= 0 ? -6 : 4; } else if (type === 'fish') { if (nearestTile(X + 0.5, Y + 0.5, 3, i => isWater(g.terr[i])) < 0) continue; }
    else if (type === 'port') { if (nearestTile(X + 0.5, Y + 0.5, 3, i => g.region[i] < 0 && g.waterSize[-g.region[i]] > 260) < 0) continue; }
    if (s < bs) { bs = s; best = Y * g.W + X; }
  }
  return best;
}
function startB(t, type, o = {}) {
  const i = findSite(t, type); if (i < 0) { t.nosite = t.nosite || {}; t.nosite[type] = S.time + DAY * 3; return null; }
  const b = addBuilding(type, i % G.W, (i / G.W) | 0, t, o); if (type === 'field') { let f = 0; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const j = i + x + y * G.W; f += TERR[G.terr[j]].fert * (0.6 + G.moist[j] / 400); } b.fert = f / 4; b.prog = 0.01; } if (type === 'temple' || type === 'shrine') b.faith = t.faith; return b;
}

/* ---- the village council decides what to build next ---- */
function planBuild(t) {
  t.plan = S.time + DAY / 4; const pop = t.people.length; if (pop < 2) return; const open = t.blds.filter(b => b.prog < 1); if (open.length >= 1 + ((pop / 13) | 0)) return;
  const n = k => cntB(t, k), R = realmOf2(t), ok = k => !(t.nosite && t.nosite[k] > S.time), era = t.era; let beds = 0; for (const b of t.blds) if (b.type === 'house') beds += HOUSE[b.tier].cap;
  const go1 = (k, o) => ok(k) && startB(t, k, o);
  if (!n('store') && pop >= 3) return go1('store');
  if (beds < pop + 2 + pop * 0.08 && open.filter(b => b.type === 'house').length < 1 + pop / 20) { const tier = t.wood > 14 && pop > 5 ? 1 : 0; if (go1('house', { tier })) return; }
  const grain = t.race === RACE_ELF || t.race === RACE_GNOME ? 0.6 : t.race === RACE_ORC ? 0.55 : 0.85, wantF = Math.min(60, Math.ceil(t.eat * grain / 2.5)); if (n('field') < wantF && pop >= 4 && open.filter(b => b.type === 'field').length < 1 + pop / 25) { if (go1('field')) return; }
  if (pop >= 7 && !n('fish') && t.shore.length > 2 && go1('fish')) return;
  if (t.wood > t.cap * 0.75 || t.food > t.cap * 1.3) if (n('store') < 1 + pop / 45 && go1('store')) return;
  const rocky = t.race === RACE_DWARF ? 8 : 15; if (pop >= rocky && !n('mine') && go1('mine')) return;
  if (pop >= 11 && t.faith && t.fshare > 0.3 && !n('temple') && !n('shrine') && go1('shrine')) return;
  if (pop >= 16 && !n('hall') && go1('hall')) return;
  if (pop >= 18 && !n('well') && go1('well')) return;
  if (pop >= 20 && t.faith && t.fshare > 0.35 && !n('temple') && go1('temple')) return;
  if (era >= 1 && pop >= 20 && !n('smith') && go1('smith')) return;
  if (pop >= 24 && !n('inn') && go1('inn')) return;
  if (pop >= 26 && !n('market') && go1('market')) return;
  if ((pop >= 28 || (R && R.war && pop >= 18)) && !n('barracks') && go1('barracks')) return;
  if (era >= 1 && pop >= 32 && !n('school') && go1('school')) return;
  if (era >= 2 && pop >= 34 && !n('mill') && n('field') > 5 && go1('mill')) return;
  if (pop >= 30 && n('tower') < Math.min(4, 1 + ((pop / 60) | 0) + (R && R.war ? 1 : 0)) && t.stone > 14 && go1('tower')) return;
  if (era >= 1 && pop >= 30 && !n('port') && t.geo.coast && go1('port')) return;
  // better houses when there is plenty
  const maxT = era >= 3 ? 3 : era >= 1 ? 2 : 1; let low = null; for (const b of t.blds) if (b.type === 'house' && b.prog >= 1 && b.tier < maxT && (!low || b.tier < low.tier)) low = b;
  if (low) { const c = HOUSE[low.tier + 1].cost; let rich = true; for (const k in c) if (t[k] < c[k] * (k === 'gold' ? 1 : 1.4)) rich = false; if (rich) return upgrade(low, low.tier + 1); }
  if (era >= 3 && R && R.cap === t.id && pop >= 45) { const h = doneB(t, 'hall'); if (h && h.tier === 0 && t.stone > 50 && t.wood > 40) { h.tier = 1; h.up = 1; h.prog = 0.3; h.need = { wood: 40, stone: 70 }; h.tot = 110; h.got = 33; h.work = 120; addLog('huis', `In ${t.name} begint de bouw van ${t.race === RACE_ELF ? 'een paleis' : t.race === RACE_ORC ? 'een fort' : t.race === RACE_GNOME ? 'een grote stronk' : 'een kasteel'}`, t.x, t.y, 2); return; } }
  if (era >= 2 && pop >= 60 && t.fshare > 0.4) { const h = doneB(t, 'temple'); if (h && h.tier === 0 && t.stone > 50) { h.tier = 1; h.up = 1; h.prog = 0.3; h.need = { wood: 24, stone: 60 }; h.tot = 84; h.got = 25; h.work = 110; return; } }
  if (era >= 2 && t.stone > 60 && n('statue') < 1 + pop / 90 && chance(0.2)) return go1('statue');
}
function upgrade(b, tier) { b.tier = tier; b.up = 1; b.prog = 0.3; setCost(b, HOUSE[tier]); b.got = b.tot * 0.3; for (const k in b.need) b.need[k] = Math.ceil(b.need[k] * 0.7); b.tot = b.got; for (const k in b.need) b.tot += b.need[k]; }

function built(b, t, p) {
  b.up = 0; b.done = S.time; const big = { temple: 1, hall: 1, barracks: 1, school: 1, inn: 1, market: 1, mill: 1, port: 1, smith: 1, mine: 1, statue: 1 };
  if (b.type === 'house') assignHomes(t); if (b.type === 'field') { b.st = 0; } if (b.type === 'port') t.portAt = findDock(b);
  if (big[b.type]) { addLog('huis', `${t.name} heeft ${/^(kathedraal|markt|mijn|molen|haven|kazerne|herberg|smederij|tempel|grote stronk|school)$/.test(bName(b)) ? 'nu een' : 'nu een'} ${bName(b)}`, b.x, b.y, b.tier ? 3 : 1); life(p, `bouwde mee aan ${/^(raadhuis|kasteel|fort|paleis|standbeeld)$/.test(bName(b)) ? 'het' : 'de'} ${bName(b)} van ${t.name}`); fx('done', b.x + b.w / 2, b.y); if (b.type === 'temple') t.feast = dayNow(); }
}
function findDock(b) { return nearestTile(b.x + 0.5, b.y + 0.5, 5, i => G.region[i] < 0 && G.waterSize[-G.region[i]] > 260); }

/* ---- who lives where ---- */
function assignHomes(t) {
  const hs = t.blds.filter(b => b.type === 'house' && (b.prog >= 1 || b.up)); t.beds = 0; for (const b of hs) { b.res = b.res.filter(id => { const p = S.pById.get(id); return p && p.town === t.id && p.home === b.id; }); t.beds += HOUSE[b.tier].cap; }
  const free = b => HOUSE[b.tier].cap - b.res.length, move = (p, b) => { if (p.home === b.id) return; const o = p.home && S.bById.get(p.home); if (o) { const k = o.res.indexOf(p.id); if (k >= 0) o.res.splice(k, 1); } p.home = b.id; b.res.push(p.id); };
  for (const p of t.people) if (p.home && !S.bById.has(p.home)) p.home = 0;
  const empty = () => hs.find(b => b.res.length === 0);
  for (const p of t.people) { if (!p.spouse || p.male) continue; const q = S.pById.get(p.spouse); if (!q || q.town !== t.id) continue; if (p.home && p.home === q.home) continue; const e = empty(); let b = e; if (!b) for (const z of [p.home, q.home]) { const h = z && S.bById.get(z); if (h && free(h) >= 1) { b = h; break; } } if (!b) b = hs.find(z => free(z) >= 2); if (b) { move(p, b); move(q, b); } }
  for (const p of t.people) { if (isAdult(p)) continue; const m = S.pById.get(p.ma) || S.pById.get(p.pa); if (m && m.home && m.home !== p.home && m.town === t.id) { const b = S.bById.get(m.home); if (b && (free(b) > 0 || b.res.length < HOUSE[b.tier].cap + 2)) move(p, b); } }
  for (const p of t.people) { if (p.home) continue; let b = null, bf = 0; for (const z of hs) { const f = free(z); if (f > bf) { bf = f; b = z; } } if (b) move(p, b); }
  const cr = hs.filter(b => free(b) < 0); for (const b of cr) { const e = hs.find(z => free(z) > 1); if (!e) break; const p = b.res.map(id => S.pById.get(id)).find(q => q && isAdult(q) && !q.spouse); if (p) move(p, e); }
}

/* ---- who does what ---- */
function planJobs(t) {
  const R = realmOf2(t), ad = [], pop = t.people.length; for (const p of t.people) if (isAdult(p) && p.job !== 'oud' && !p.army) { if (p.job === 'vorst' || p.job === 'leider') continue; ad.push(p); }
  const n = ad.length; if (!n) return; let left = n; const q = {}, take = (k, c) => { c = Math.min(left, Math.max(0, Math.round(c))); if (c) { q[k] = (q[k] || 0) + c; left -= c; } };
  const prophets = ad.filter(p => p.prophet).length; take('priest', prophets);
  const days = t.food / Math.max(0.5, t.eat), fields = t.blds.filter(b => b.type === 'field' && b.prog >= 1).length, winter = seasonNow() === 3 && t.temp < 185;
  const needF = t.eat * (days < 1.5 ? 1.7 : days < 4 ? 1.15 : days < 8 ? 0.85 : 0.45) - (winter ? 0 : fields * 2.1);
  if (n >= 3) take('boer', winter ? fields / 9 : fields / 4.5);
  const fr = Math.max(0, needF) / 5.5; const game = t.game || 0, sh = t.shore.length, bs = t.bush || 0, tot = game + sh * 1.4 + bs * 0.6 + 0.01;
  if (fr > 0) { take('zoek', Math.max(n < 5 ? 1 : 0, Math.ceil(fr * bs * 0.6 / tot))); take('vis', fr * sh * 1.4 / tot); take('jacht', fr * game / tot); }
  let open = 0, mat = 0, st = 0; for (const b of t.blds) if (b.prog < 1) { open++; mat += b.need.wood || 0; st += b.need.stone || 0; }
  if (open || t.pave.length > 3) take('bouw', 1 + n / 7);
  const wantW = 24 + mat + pop * 0.7; take('hout', t.wood < wantW ? 1 + n / (t.wood < 8 ? 6 : 10) : n > 12 ? 1 : 0);
  if ((t.era >= 1 || pop >= 12 || t.race === RACE_DWARF) && t.rock) take('mijn', t.stone < 26 + st || t.iron < 6 ? 1 + n / 11 : t.race === RACE_DWARF ? n / 9 : 0);
  if (t.faith && t.fshare > 0.25 && pop > 9) take('priest', Math.max(0, 1 + pop / 55 - prophets));
  if (R && pop >= 14) take('soldaat', n * (0.05 + R.aggro * 0.08 + (R.war ? 0.14 : 0)) * gov(R, 'army'));
  if (pop >= 11 && t.partners.length) take('handel', 1 + pop / 48);
  if (doneB(t, 'smith')) take('smid', 1 + (pop > 70 ? 1 : 0)); if (doneB(t, 'inn')) take('waard', 1); if (doneB(t, 'school')) take('leraar', 1 + (pop > 90 ? 1 : 0)); if (pop >= 22) take('genees', 1 + pop / 90); if (pop >= 28) take('bard', 1 + pop / 120);
  while (left > 0) { const b = left; take('hout', left * 0.3 + 0.5); take('bouw', left * 0.3 + 0.3); take('boer', fields ? left * 0.4 : 0); take('zoek', left * 0.5 + 0.5); if (b === left) break; }
  // keep people in the job they have, then fill the gaps with whoever suits it best
  const have = {}; const pool = []; ad.sort((a, b) => b.skill - a.skill);
  for (const p of ad) { if (p.prophet) { setJob(p, 'priest'); have.priest = (have.priest || 0) + 1; continue; } if (q[p.job] && (have[p.job] || 0) < q[p.job]) have[p.job] = (have[p.job] || 0) + 1; else pool.push(p); }
  const fit = (p, k) => rnd() * 1.2 + (k === 'soldaat' ? p.brave * 2 + (has(p, 'sterk') ? 1 : 0) - (has(p, 'vrede') ? 3 : 0) : k === 'priest' ? p.dev / 40 + (has(p, 'vroom') ? 1.5 : 0) - (p.faith === t.faith ? 0 : 6) : k === 'handel' ? p.cha + (has(p, 'zwerf') ? 1 : 0) : k === 'bard' ? (has(p, 'kunst') ? 3 : 0) : k === 'leraar' ? (has(p, 'wijs') ? 2 : 0) + p.know * 0.05 : k === 'hout' ? (has(p, 'sterk') ? 0.8 : 0) - (has(p, 'groen') ? 0.6 : 0) : k === 'boer' ? (has(p, 'groen') ? 0.6 : 0) : k === 'bouw' || k === 'smid' ? (has(p, 'handig') ? 1.4 : 0) : k === 'genees' ? (has(p, 'vriend') ? 1 : 0) + (has(p, 'wijs') ? 1 : 0) : 0);
  for (const k of ['priest', 'soldaat', 'bard', 'leraar', 'genees', 'smid', 'handel', 'waard', 'mijn', 'bouw', 'hout', 'boer', 'vis', 'jacht', 'zoek']) { let m = (q[k] || 0) - (have[k] || 0); while (m-- > 0 && pool.length) { let bi = 0, bv = -9; for (let i = 0; i < pool.length; i++) { const v = fit(pool[i], k); if (v > bv) { bv = v; bi = i; } } setJob(pool[bi], k); pool.splice(bi, 1); } }
  for (const p of pool) setJob(p, 'zoek');
}
function setJob(p, k) { if (p.job === k) return; const first = p.job === ''; p.job = k; p.sched = null; p.skill = p.skill * 0.5; if (first || k === 'priest' || k === 'soldaat') life(p, `werd ${jobName(p)}`); }

/* ---- once a day for every village ---- */
function townDay(t) {
  t.day = dayNow(); const R = realmOf2(t), pop = t.people.length; if (!pop) return dropTown(t);
  if (R) t.era = R.era; t.food *= 0.965; t.eat = 0; for (const p of t.people) t.eat += isAdult(p) ? 1.0 : 0.6;
  t.cap = 60 + (doneB(t, 'store') ? 150 * allB(t, 'store').filter(b => b.prog >= 1).length : 0) + (doneB(t, 'hall') ? 90 : 0) + (doneB(t, 'market') ? 60 : 0);
  t.rad = clamp(6 + Math.sqrt(pop) * 1.25 + (doneB(t, 'hall') ? 1.5 : 0), 7, 26); if ((t.day + t.id) % 2 === 0) claim(t);
  if ((t.day + t.id) % 6 === 0 || !t.shore.length) t.shore = findShore(t);
  const reg = G.region[t.y * G.W + t.x]; t.bush = countTiles(t.x, t.y, 20, i => (G.feat[i] === F.BUSH || G.feat[i] === F.MUSH) && G.grow[i] > 150 && G.region[i] === reg); let gm = 0; near(t.x, t.y, 24, true, a => { if (SPEC[a.k].meat && !SPEC[a.k].pred) gm++; }); t.game = Math.min(20, gm); t.rock = countTiles(t.x, t.y, 24, i => (G.feat[i] === F.ROCK || G.terr[i] === T.MOUNTAIN || G.feat[i] === F.IRON) && G.region[i] === reg);
  if (!t.leader || !S.pById.has(t.leader)) { const k = R && R.ruler && S.pById.get(R.ruler); if (k && k.town === t.id) t.leader = k.id; else { let b = null; for (const p of t.people) if (isAdult(p) && !p.army && !p.prophet && (!b || p.cha + ageOf(p) * 0.004 > b.cha + ageOf(b) * 0.004)) b = p; if (b) { t.leader = b.id; b.job = 'leider'; b.sched = null; life(b, `werd dorpshoofd van ${t.name}`); } } }
  assignHomes(t); townFaith(t); findPartners(t); planJobs(t); planBuild(t); planRoads(t); loyalty(t, R); townProphet(t, R);
  if (seasonNow() === 2 && t.food > t.eat * 2.5 && pop > 8) { t.feast = t.day; if (chance(0.25)) addLog('feest', `${t.name} viert oogstfeest`, t.x, t.y, 1); }
  if (t.food < 0.5 && t.eat > 4) { t.hunger = (t.hunger || 0) + 1; if (t.hunger === 3) addLog('honger', `Hongersnood in ${t.name}`, t.x, t.y, 2); if (t.hunger > 3 && chance(0.25)) emigrate(t, 2 + rint(4)); } else t.hunger = 0;
}
/* when a village is empty its houses fall to ruin */
function dropTown(t) {
  addLog('ruine', `${t.name} is verlaten`, t.x, t.y, 2); for (const b of t.blds.slice()) removeBuilding(b, chance(0.7)); const i = S.towns.indexOf(t); if (i >= 0) S.towns.splice(i, 1); S.tById.delete(t.id);
  for (let k = 0; k < G.N; k++) if (G.own[k] === t.id) G.own[k] = 0; G.dirtyC = true; const R = S.rById.get(t.realm); if (R) checkRealm(R);
}
function emigrate(t, n) { const c = shuffle(t.people.filter(p => isAdult(p) && !p.army && !p.trip && p.job !== 'vorst')); for (const p of c.slice(0, n)) { const o = S.towns.filter(q => q !== t && q.food > q.eat * 3 && G.region[q.y * G.W + q.x] === G.region[t.y * G.W + t.x] && (q.realm === t.realm || affinity(q.race, p.race) >= 0)).sort((a, b) => dist2(a.x, a.y, t.x, t.y) - dist2(b.x, b.y, t.x, t.y))[0]; if (!o || dist2(o.x, o.y, t.x, t.y) > 6400) return; const fam = [p]; const s = p.spouse && S.pById.get(p.spouse); if (s && s.town === t.id && !s.army) fam.push(s); for (const k of p.kids) { const c2 = S.pById.get(k.id); if (c2 && !isAdult(c2) && c2.town === t.id) fam.push(c2); } for (const f of fam) { leaveTown(f); f.wait = 0; f.path = null; f.g = ''; f.t = 0.1; life(f, `verliet ${t.name} vanwege de honger`); } } }
/* a bridge lies across the water: land on two opposite sides, at most three tiles apart. Returns all tiles of the crossing, or null */
function crossing(i) {
  const W = G.W, land = j => j > 0 && j < G.N && !isWater(G.terr[j]) && G.cost[j] > 0; let best = null;
  for (const d of [W, 1]) {
    let a = i, b = i, n = 1; while (n < 5 && G.terr[a - d] === T.RIVER) { a -= d; n++; } while (n < 5 && G.terr[b + d] === T.RIVER) { b += d; n++; }
    if (n > 3 || !land(a - d) || !land(b + d) || (best && best.length <= n)) continue; best = []; for (let j = a; j <= b; j += d) best.push(j);
  }
  return best;
}
/* is there already a bridge (built or planned) close by? */
function bridgeNear(i, plan) { const x = i % G.W, y = (i / G.W) | 0; if (plan.some(j => G.terr[j] === T.RIVER && dist2(j % G.W, (j / G.W) | 0, x, y) < 36)) return true; return nearestTile(x, y, 5.5, j => G.road[j] === 3) >= 0; }
/* tracks that are used a lot become cobbled roads, fords get a bridge */
function planRoads(t) {
  t.pave = t.pave.filter(i => G.road[i] < 2 && (G.terr[i] === T.RIVER ? crossing(i) : G.road[i] === 1)); if (t.pave.length > 14) return;
  const n = RING.upto(Math.min(28, t.rad + 8)), c = [];
  for (let k = 0; k < n; k++) { const X = t.x + RING.dx[k], Y = t.y + RING.dy[k]; if (!inb(X, Y)) continue; const i = Y * G.W + X; if (G.road[i] >= 2 || G.bld[i]) continue; if (G.terr[i] === T.RIVER) { if (G.wear[i] > 24 && !t.pave.includes(i)) { const z = crossing(i); if (z) c.push([i, 500 + G.wear[i], z]); } } else if (t.era >= 1 && t.stone > 22 && G.road[i] === 1 && G.wear[i] > 200 && !t.pave.includes(i)) c.push([i, G.wear[i] - RING.dx[k] * RING.dx[k] - RING.dy[k] * RING.dy[k]]); }
  c.sort((a, b) => b[1] - a[1]); for (const q of c.slice(0, 10)) if (!q[2]) t.pave.push(q[0]); else if (!bridgeNear(q[0], t.pave)) for (const j of q[2]) if (G.road[j] < 2) t.pave.push(j);
}

/* ---- families that leave to start a new village ---- */
function sendSettlers(R, t) {
  const site = findTownSite(t.race, t.x, t.y, 46 + R.era * 8, R, 23); if (site < 0) return false; const x = site % G.W, y = (site / G.W) | 0, path = findPath(t.x, t.y, x, y, 16000); if (!path || !path.length) return false;
  const end = path[path.length - 1]; if (dist2(end % G.W, (end / G.W) | 0, x, y) > 9) return false;
  const pairs = shuffle(t.people.filter(p => p.male && isAdult(p) && !isOld(p) && p.spouse && !p.army && !p.trip && p.job !== 'vorst' && p.job !== 'leider' && p.job !== 'priest')), grp = [];
  for (const p of pairs) { if (grp.length >= 6) break; const s = S.pById.get(p.spouse); if (!s || s.town !== t.id || s.army || s.trip || s.job === 'vorst' || s.job === 'leider') continue; grp.push(p, s); for (const k of p.kids) { const c = S.pById.get(k.id); if (c && c.town === t.id && !isAdult(c)) grp.push(c); } }
  for (const p of shuffle(t.people.slice())) { if (grp.length >= 9) break; if (isAdult(p) && !isOld(p) && !p.spouse && !p.army && !p.trip && !grp.includes(p) && !['vorst', 'leider', 'priest'].includes(p.job)) grp.push(p); }
  if (grp.filter(p => isAdult(p)).length < 4) return false; const lead = grp.slice().filter(p => isAdult(p)).sort((a, b) => b.cha - a.cha)[0], k = { id: S.nid++, realm: R.id, site, x, y, lead: lead.id, town: 0, until: S.time + DAY * 6, from: t.id }; S.treks.push(k);
  const f = Math.min(t.food * 0.35, grp.length * 4); t.food -= f; k.food = f; const w = Math.min(t.wood * 0.3, 14); t.wood -= w; k.wood = w;
  for (const p of grp) { leaveTown(p); p.trek = k.id; const a = findPath(p.x, p.y, t.x, t.y, 1400, 2) || []; p.path = a.concat(path); p.pi = 0; p.g = 'trek'; p.gi = k.id; p.tx = x; p.ty = y; p.tn = 2; p.tries = 0; p.act = A.WALK; p.foe = p.foeA = 0; life(p, `trok weg uit ${t.name} op zoek naar nieuw land`); }
  addLog('vlag', `${fullName(lead)} leidt ${grp.length} kolonisten uit ${t.name} naar nieuw land`, t.x, t.y, 1, lead.id); return true;
}
function trekThink(p) {
  const k = S.treks.find(q => q.id === p.trek); if (!k || S.time > k.until) { p.trek = 0; if (p.job !== 'nomad') p.job = 'nomad'; return thinkNomad(p); }
  if (k.town) { const t = S.tById.get(k.town); if (t) { if (dist2(p.x, p.y, t.x, t.y) < 30) { joinTown(p, t); if (k.lead === p.id) { t.leader = p.id; p.job = 'leider'; } return; } if (go(p, t.x, t.y, 'trek', k.id, 2, 9000)) return; } p.trek = 0; return; }
  if (!go(p, k.x, k.y, 'trek', k.id, 2, 9000)) { p.trek = 0; }
}
function trekArrive(p) {
  const k = S.treks.find(q => q.id === p.trek); if (!k) { p.trek = 0; return; } if (k.town) return trekThink(p); if (!isAdult(p)) { act(p, A.IDLE, 3); return; }
  if (dist2(p.x, p.y, k.x, k.y) > 40) return; const R = S.rById.get(k.realm); if (S.towns.some(t => dist2(t.x, t.y, k.x, k.y) < 300) || G.bld[k.site]) { k.until = 0; p.trek = 0; return; }
  const t = foundTown(p, k.x, k.y, R && R.alive ? R : null); k.town = t.id; t.food += k.food; t.wood += k.wood; if (k.lead !== p.id && S.pById.has(k.lead)) { p.job = ''; t.leader = 0; planJobs(t); }
}
