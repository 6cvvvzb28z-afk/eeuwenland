'use strict';
/* Villages: choosing a site, planning houses and fields, dividing the work, growing and shrinking. */

/* how good is this spot for a new village of this people? */
const SOILW = [0.5, 0.3, 0.18, 0.28, 0.45], WETW = [0.8, 0.7, 0.45, 0.6, 0.8];
function siteScore(race, x, y) {
  const g = G; if (x < 5 || y < 5 || x > g.W - 6 || y > g.H - 6) return -1; const i0 = y * g.W + x; if (!TERR[g.terr[i0]].build || g.bld[i0] || g.pit[i0]) return -1;
  let ok = 0, fert = 0, wood = 0, water = 0, rock = 0, forest = 0, bush = 0, wet = 0; const m = RING.upto(9);
  for (let k = 0; k < m; k++) {
    const X = x + RING.dx[k], Y = y + RING.dy[k]; if (X < 0 || Y < 0 || X >= g.W || Y >= g.H) continue; const i = Y * g.W + X, t = g.terr[i], D = TERR[t];
    if (k < 60 && D.build && !g.pit[i]) ok++; if (k < 90 && t === T.RIVER) wet++; if (D.build && !isTree(g.feat[i])) fert += D.fert; const f = g.feat[i]; if (isTree(f)) wood++; if (t === T.FOREST || t === T.JUNGLE) forest++; if (isWater(t)) water++; if (t === T.HILL || t === T.MOUNTAIN || f === F.ROCK) rock++; if (f === F.BUSH || f === F.MUSH) bush++;
  }
  if (ok < 50) return -1; let s = Math.min(fert, 110) * SOILW[race] + Math.min(wood, 45) * 0.7 + Math.min(water, 28) * WETW[race] + Math.min(bush, 8) * 2 + Math.min(rock, 14) * 0.5; if (race !== RACE_ELF && wood > 170) s -= 14; if (fert < 14 && race !== RACE_DWARF && race !== RACE_ORC) s -= 24;
  if (race === RACE_ELF) s += Math.min(forest, 120) * 0.45; if (race === RACE_DWARF) s += Math.min(rock, 60) * 0.95; if (race === RACE_GNOME) s += Math.min(forest, 90) * 0.32 + bush * 2; if (race === RACE_ORC && (g.terr[i0] === T.SAVANNA || g.terr[i0] === T.DESERT || g.terr[i0] === T.TUNDRA)) s += 26;
  s -= Math.min(24, wet * 2.4); if (g.temp[i0] < 38) s -= 22;      // beside a stream, not on top of it
  if (g.own[i0]) s -= 60; return s;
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

/* ---- founding ---- */
/* a hermit or a single family has a homestead, not a village: it is named after them */
const LONEHOME = ['Kluis van ', 'Lommer van ', 'Groeve van ', 'Kamp van ', 'Holletje van '], FAMHOME = ['Hoeve ', 'Lommer ', 'Groeve ', 'Kamp ', 'Holletje '];
function homestead(race, p, n) { let s = n < 2 ? LONEHOME[race] + p.name : FAMHOME[race] + p.fam, k = 2; const b = s; while (S.names.has(s)) s = b + ' ' + ['', '', 'II', 'III', 'IV', 'V', 'VI', 'VII'][k++ % 8]; return s; }
/* a village that was wiped off the map while its people escaped: within two years they may give a new village the old name */
function lostHome(p, race, x, y) {
  const L = S.razed; if (!L || !L.length) return null; for (let k = L.length - 1; k >= 0; k--) { const q = L[k]; if (S.time - q.t > YEAR * 2.5) { L.splice(k, 1); continue; } if (q.race !== race || dist2(q.x, q.y, x, y) > 8100) continue; const base = String(q.name).replace(/^Nieuw-/, ''); let nw = 'Nieuw-' + base; if (S.names.has(nw)) continue; L.splice(k, 1); q.nw = nw; return q; } return null;
}
/* people of one kind who settle close together belong to one realm */
function kinRealm(race, x, y) { const reg = G.region[y * G.W + x]; let b = null, bd = 2100; for (const t of S.towns) { const r = realmOf2(t); if (!r || !r.alive || r.race !== race || t.race !== race || G.region[t.y * G.W + t.x] !== reg) continue; const d = dist2(t.x, t.y, x, y); if (d < bd) { bd = d; b = r; } } return b; }
/* realm: the country it belongs to, nothing (then kin close by or a new one), or 'vrij' for settlers who want a land of their own */
function foundTown(p, x, y, realm) {
  const free = realm === 'vrij'; if (free) realm = null;
  const race = realm ? realm.race : p.race, geo = geoOf(x, y); if (!realm && !free) realm = kinRealm(race, x, y);
  const with1 = []; near(x, y, 16, false, q => { if (q !== p && !q.town && !q.army && !q.trek && q.race === race) with1.push(q); }); with1.sort((a, b) => dist2(a.x, a.y, x, y) - dist2(b.x, b.y, x, y)); if (with1.length > 39) with1.length = 39;
  const old = lostHome(p, race, x, y), small = with1.length + 1 < 7 && !realm && !free, name = old ? old.nw : small ? homestead(race, p, with1.length + 1) : placeName(race, geo, S.names); S.names.add(name);
  const t = {
    id: S.nid++, name, race, realm: realm ? realm.id : 0, x, y, founded: S.time, people: [], blds: [], food: 14, wood: 8, stone: 0, iron: 0, gold: 0, tools: 0, arms: 0, made: {}, cap: 60, rad: 7, era: realm ? realm.era : 0, leader: 0, alarm: 0, feast: -9,
    beds: 0, eat: 1, cem: 0, shore: [], pave: [], cut: 0, green: 0, temp: G.temp[y * G.W + x], wed: 0, births: 0, deaths: 0, loyal: 80, captured: 0, faith: 0, fshare: 0, day: dayNow(), plan: S.time + 1.5, partners: [], fert: 0, geo, orig: realm ? realm.id : 0, trades: 0, noway: {},
    ripe: 0, mess: 0, rebuild: [], hurt: null, wei: 0, herd: 0, spots: null, nice: null, ease: 0, fun: 0, fever: 0, feverT: 0, sickN: 0, cold: 0, crop: null, siege: 0, sober: 0, wantW: 30, hunger: 0,
  };
  S.towns.push(t); S.tById.set(t.id, t); addBuilding('fire', x, y, t, { done: true });
  p.trek = 0; joinTown(p, t, true); life(p, `stichtte ${name}`); for (const q of with1) joinTown(q, t); const isNew = !realm;
  if (!realm) { realm = newRealm(race, t, p, small ? name : '', small); if (old) { realm.era = t.era = Math.max(realm.era, old.era); realm.know = Math.max(realm.know, old.know); if (old.faith && S.fById.has(old.faith)) realm.faith = old.faith; } } else if (realm.mini) growUp(realm, t); else { t.leader = p.id; if (realm.ruler !== p.id) p.job = 'leider'; } p.sched = null;
  t.food += t.people.length * 3; claim(t); t.shore = findShore(t); t.seaN = t.shore.length ? t.shore.filter(s => isSea(G.terr[s[1]])).length / t.shore.length : 0; t.nice = nicePlaces(t); planJobs(t); t.feast = HN < 19 ? dayNow() : t.feast; G.dirtyC = true;
  if (old) { addLog('huis', old.laat ? `Waar eens ${old.name} lag, staat nu ${name}` : `De overlevenden van ${old.name} stichten ${name}`, x, y, BIG(5), p.id); for (const q of t.people) life(q, `begon opnieuw in ${name}`); } else addLog('huis', `${name} is gesticht door ${fullName(p)}`, x, y, isNew ? BIG(5) : 2, p.id); return t;
}
/* a homestead that has grown becomes a real village with a chief */
function growUp(r, t) {
  const old = r.name, h = S.tById.get(r.cap); r.mini = 0; if (h && h === t) { const was = t.name; t.name = placeName(t.race, t.geo, S.names); S.names.add(t.name); addLog('huis', `${opZin(was)} is een dorp geworden en heet voortaan ${t.name}`, t.x, t.y, 2); } else r.cap = t.id;
  r.name = realmName(r.race, t.name, r.dyn); let g = 0; while (S.realms.some(q => q !== r && q.name === r.name) && g++ < 9) r.name = realmName(r.race, t.name, r.dyn); let k = S.pById.get(r.ruler); if (!k || k.town !== t.id && !(k.town && S.tById.get(k.town))) k = t.people.filter(isAdult).sort((a, b) => b.cha - a.cha)[0]; if (k) crown(r, k); if (typeof govInit === 'function') govInit(r); addLog('kroon', `${RN(r)} is ontstaan`, t.x, t.y, BIG(4)); G.dirtyC = true; return old;
}
function joinTown(p, t, quiet) {
  if (p.town === t.id) return; if (p.town) leaveTown(p); p.town = t.id; t.people.push(p); p.trek = 0; p.trip = null; p.nap = null; p.home = 0; p.inside = 0; p.sched = null; const child = ageOf(p) < RACES[p.race].adult, R = realmOf2(t); p.job = child ? 'kind' : R && R.ruler === p.id && !R.mini ? 'vorst' : p.prophet ? 'priest' : isOld(p) ? 'oud' : '';
  if (!quiet) life(p, `vestigde zich in ${t.name}`);
}
function leaveTown(p) { const t = S.tById.get(p.town); if (t) { if (t.leftT !== S.time) { t.leftT = S.time; t.leftN = 0; } t.leftN++; const k = t.people.indexOf(p); if (k >= 0) t.people.splice(k, 1); if (t.leader === p.id) t.leader = 0; } const b = p.home && S.bById.get(p.home); if (b) { const k = b.res.indexOf(p.id); if (k >= 0) b.res.splice(k, 1); } p.town = 0; p.home = 0; p.inside = 0; p.sched = null; p.wait = S.time + 1; p.land = S.time; if (p.job !== 'vorst') p.job = 'nomad'; }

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
/* pretty places around the village where lovers meet */
function nicePlaces(t) { const o = [], n = RING.upto(12), reg = G.region[t.y * G.W + t.x], W = G.W; for (let k = RING.upto(4); k < n && o.length < 9; k++) { const X = t.x + RING.dx[k], Y = t.y + RING.dy[k]; if (X < 2 || Y < 2 || X > W - 3 || Y > G.H - 3) continue; const i = Y * W + X; if (G.region[i] !== reg || !G.cost[i] || G.cost[i] > 6 || G.bld[i] || G.terr[i] === T.RIVER) continue; if ((G.feat[i] === F.FLOWER || G.feat[i] === F.MUSH || isWater(G.terr[i - 1]) || isWater(G.terr[i + 1]) || isWater(G.terr[i - W]) || isWater(G.terr[i + W]) || (isTree(G.feat[i - 1]) && isTree(G.feat[i + 1]))) && hash2(i, t.id) < 0.4) o.push(i); } return o; }
function meetingSpots(t) { const o = [[t.x, t.y, 0], [t.x, t.y, 0]]; for (const k of ['market', 'well', 'temple', 'inn', 'shrine', 'statue']) { const b = doneB(t, k); if (b) { const d = doorOf(b); o.push([d[0], d[1], 1]); if (k === 'market') o.push([d[0], d[1], 1]); } } return o; }

/* ---- where to put a building: every people has its own kind of village ---- */
function findSite(t, type) {
  const C = CULT[t.race], d = BT[type], kind = type === 'field' ? C.crop : '', w = kind ? CROP[kind].w : d.w, h = kind ? CROP[kind].w : d.h, g = G, W = g.W, reg = g.region[t.y * W + t.x], solid = d.solid, m = solid ? C.gap : kind === 'moestuin' ? 0 : 0, st = C.style, R = type === 'mine' ? 26 : type === 'port' ? 22 : Math.min(26, t.rad + 5 + (st === 'los' ? 3 : 0)), n = RING.upto(R), free = st === 'ruig' ? 2.4 : 1.6;
  const homes = kind === 'moestuin' || st === 'knus' ? t.blds.filter(b => b.type === 'house') : null; let best = -1, bs = 1e9;
  for (let k = 0; k < n; k++) {
    const X = t.x + RING.dx[k], Y = t.y + RING.dy[k], dd = Math.sqrt(RING.dx[k] * RING.dx[k] + RING.dy[k] * RING.dy[k]); if (dd * 0.35 - 12 > bs) break; if (X < 2 || Y < 2 || X + w > W - 2 || Y + h > g.H - 3) continue;
    const cx = X + w / 2 - 0.5 - t.x, cy = Y + h / 2 - 0.5 - t.y; if (Math.abs(cx) < free + w / 2 && Math.abs(cy) < free + h / 2) continue;
    let s = dd + hash2(X * 31 + t.id, Y) * (st === 'ruig' ? 5.5 : 2.2), ok = true, fert = 0, trees = 0, stone = 0; const e = Math.max(m, 1);
    for (let yy = -e; yy < h + e && ok; yy++) for (let xx = -e; xx < w + e; xx++) {
      const i = (Y + yy) * W + X + xx, inside = yy >= 0 && xx >= 0 && yy < h && xx < w, b = g.bld[i], f = g.feat[i];
      if (inside) { if (b || !TERR[g.terr[i]].build || g.region[i] !== reg || g.road[i] >= 2 || f === F.IRON || f === F.GOLD || f === F.GRAVE) { ok = false; break; } if (g.own[i] && g.own[i] !== t.id) { ok = false; break; } if (isTree(f)) s += st === 'los' ? 1 : 0.45; if (g.road[i]) s += solid ? 2.5 : 1.2; if (g.terr[i] === T.HILL) stone += 2; fert += TERR[g.terr[i]].fert; }
      else { if (b && solid) { const B = S.bById.get(b); if (B && BT[B.type].solid) { ok = false; break; } } if (isTree(f)) trees++; if (g.terr[i] === T.MOUNTAIN || g.terr[i] === T.HILL) stone++; }
    }
    if (!ok) continue; const door = (Y + h) * W + X + (w >> 1); if (solid && (!g.cost[door] || g.terr[door] === T.RIVER)) continue; fert /= w * h;
    if (type === 'field') {
      if (kind === 'moestuin') { if (fert < 0.15) continue; let dh = 9; for (const q of homes) { const z = Math.abs(X - q.x - 0.5) + Math.abs(Y - q.y - 0.5); if (z < dh) dh = z; } const up = g.bld[(Y - 1) * W + X], U = up && S.bById.get(up); if (U && BT[U.type].solid && X === doorX(U)) continue; s = dd * 0.25 + Math.abs(dh - 2) * 2.2 + hash2(X, Y) - fert; }
      else {
        if (kind === 'graan' ? fert < 0.28 : kind === 'boomgaard' && fert < 0.12) continue; if (kind === 'graan') s -= fert * 5; else if (kind === 'boomgaard') s -= Math.min(7, trees) * 0.5 + fert * 2; else if (kind === 'zwammen') s -= Math.min(9, stone) * 0.7; else s += Math.abs(dd - 7.5) * 0.35;
        if (dd < 4.5) s += 7; for (const [a, b] of [[-1, 0], [w, 0], [0, -1], [0, h]]) { const q = g.bld[(Y + b) * W + X + a], B = q && S.bById.get(q); if (B && B.type === 'field') s -= kind === 'boomgaard' ? 0.6 : 2.4; } if ((X - t.x) & 1) s += 0.9; if ((Y - t.y) & 1) s += 0.9;
      }
    } else {
      if (st === 'straten') { if ((((Y + h - t.y - 1) % 4) + 4) % 4) s += 3.4; if ((((X - t.x) % 3) + 3) % 3) s += 0.7; } else if (st === 'los') s -= Math.min(8, trees) * 0.45; else if (st === 'dicht') s += dd * 0.3 - Math.min(6, stone) * 0.5; else if (st === 'knus') s -= Math.min(7, trees) * 0.35;
      if (type === 'house') {
        s += fert * 1.2; if (st === 'ruig') s += Math.abs(dd - 6) * 0.4;
        if (st === 'knus' && homes.length) { let dn = 99, c5 = 0; for (const q of homes) { const z = dist(X, Y, q.x, q.y); if (z < dn) dn = z; if (z < 5.2) c5++; } s = dd * 0.4 + hash2(X, Y) * 1.5 - Math.min(7, trees) * 0.35 + (c5 > 3 ? 9 : c5 ? Math.abs(dn - 3.2) * 1.6 : 3.5 + Math.max(0, 8 - dn) * 1.4); }
      } else if (type === 'temple' || type === 'hall') s += Math.abs(dd - 5.5) * 0.8; else if (type === 'tower') s = Math.abs(dd - t.rad * 0.85) * 1.5; else if (type === 'barracks' || type === 'mill') s += Math.abs(dd - 9) * 0.7; else if (type === 'smith') s += Math.abs(dd - 7) * 0.4;
      else if (type === 'mine') { const q = nearestTile(X, Y, 3, i => g.terr[i] === T.MOUNTAIN); if (q < 0 && g.terr[Y * W + X] !== T.HILL) continue; s += q >= 0 ? -6 : 4; } else if (type === 'fish') { if (nearestTile(X + 0.5, Y + 0.5, 3, i => isWater(g.terr[i])) < 0) continue; }
      else if (type === 'port') { if (nearestTile(X + 0.5, Y + 0.5, 3, i => g.region[i] < 0 && g.waterSize[-g.region[i]] > 260) < 0) continue; }
    }
    if (s < bs) { bs = s; best = Y * W + X; }
  }
  return best;
}
function soilOf(b) { let f = 0; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const j = (b.y + y) * G.W + b.x + x; f += TERR[G.terr[j]].fert * (0.6 + G.moist[j] / 400); } return f / (b.w * b.h); }
function startB(t, type, o = {}) {
  const i = o.at !== undefined ? o.at : findSite(t, type); if (i < 0) { t.nosite = t.nosite || {}; t.nosite[type] = S.time + DAY * 3; return null; }
  if (type !== 'field') for (let y = 0; y < BT[type].h; y++) for (let x = 0; x < BT[type].w; x++) if (G.pit[i + y * G.W + x]) { t.nosite = t.nosite || {}; t.nosite[type] = S.time + DAY * 2; return null; }
  const b = addBuilding(type, i % G.W, (i / G.W) | 0, t, o); if (type === 'field') { b.fert = soilOf(b); b.prog = 0.01; } if (type === 'temple' || type === 'shrine') b.faith = t.faith; return b;
}

/* ---- what was lost is rebuilt on the same spot ---- */
const BLOWS = { brand: 'de brand', aardbeving: 'de aardbeving', meteoor: 'de inslag', storm: 'de wervelwind', vloed: 'de vloed', vulkaan: 'de uitbarsting', oorlog: 'de oorlog', onweer: 'het onweer', kernbom: 'de grote klap', laser: 'de straal uit de hemel', zinkgat: 'het zinkgat', zwartgat: 'het zwarte gat', zandstorm: 'de zandstorm', ramp: 'de ramp' };
function mourned(t, b) {
  if (b.type === 'fire') return; t.mess = (t.mess || 0) + b.w * b.h; if (!t.rebuild) t.rebuild = []; t.rebuild.push({ type: b.type, tier: b.tier, x: b.x, y: b.y }); if (t.rebuild.length > 40) t.rebuild.shift();
  let k = S.blow && S.time - S.blow.t < 45 ? S.blow.k : 'ramp'; if (k === 'ramp') { if (S.floods && S.floods.length) k = 'vloed'; else if (S.volcs && S.volcs.some(v => v.t > 0 && dist2(v.x, v.y, t.x, t.y) < 2500)) k = 'vulkaan'; else if (S.time < t.alarm && t.siege) k = 'oorlog'; else if (G.burn[b.y * G.W + b.x] || b.burnt) k = 'brand'; }
  if (!t.hurt || S.time - t.hurt.t > DAY * 8) t.hurt = { k, t: S.time, n: 0 }; t.hurt.n++; t.hurt.t = S.time; if (t.plan > S.time + 3) t.plan = S.time + 3;
}
function fits(t, type, X, Y) { const w = type === 'field' ? CROP[CULT[t.race].crop].w : BT[type].w, h = type === 'field' ? w : BT[type].h, reg = G.region[t.y * G.W + t.x]; if (X < 2 || Y < 2 || X + w > G.W - 2 || Y + h > G.H - 2) return false; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Y + y) * G.W + X + x; if (G.bld[i] || !TERR[G.terr[i]].build || G.pit[i] || G.region[i] !== reg || G.burn[i] || (G.own[i] && G.own[i] !== t.id)) return false; } return true; }
function rebuildOne(t) {
  while (t.rebuild.length) { const q = t.rebuild[0]; if (q.type === 'house' && t.beds > t.people.length + 6) { t.rebuild.shift(); continue; } if (!fits(t, q.type, q.x, q.y)) { t.rebuild.shift(); continue; } let tier = q.type === 'house' ? Math.min(q.tier, 1) : 0; if (q.type === 'house' && q.tier > 1) { const c = costOf('house', q.tier, t.race).cost; let ok = true; for (const k in c) if (t[k] < c[k]) ok = false; if (ok) tier = q.tier; } t.rebuild.shift(); const b = startB(t, q.type, { tier, at: q.y * G.W + q.x }); if (b) { b.re = 1; return true; } }
  return false;
}
/* the village stands again */
function recovered(t) { if (!t.hurt || t.rebuild.length || t.blds.some(b => b.re && b.prog < 1)) return; if (t.hurt.n > 2) { addLog('huis', `${t.name} is weer opgebouwd na ${BLOWS[t.hurt.k] || 'de ramp'}`, t.x, t.y, t.hurt.n > 9 ? BIG(3) : 2); t.feast = Math.max(t.feast, DN); } t.hurt = null; }

/* ---- the village council decides what to build next ---- */
const MOREOF = [['well', 70], ['smith', 130], ['inn', 120], ['school', 200], ['temple', 240], ['market', 220], ['barracks', 260], ['mill', 260]];
function wantFields(t) { const C = CULT[t.race], K = CROP[C.crop], per = K.y * K.py * (longNow() ? 1 : 0.7) * (C.crop === 'graan' && t.temp >= 185 ? 1.3 : 1) * (1 + 0.2 * t.era); const R = S.rById.get(t.realm), big = isHeart(t) && R.tn > 2, x = C.crop === 'moestuin' ? 3 : 1; return Math.min((big ? 40 : 56) * x, Math.ceil(t.eat * 4 * C.share * (pol(R, 'graan') ? 1.25 : 1) * (CN === 1 && longNow() && t.food < t.eat * storeDays(t) * 0.6 ? 1.2 : 1) * (t.fk || 1) * (t.spec === 'graan' ? 1.3 : t.spec && t.spec !== 'kruid' ? 0.8 : 1) * (big ? 1 : 1 + (R && R.load || 0)) / per)); }
function planBuild(t) {
  t.plan = S.time + DAY / 4; const pop = t.people.length; if (!pop || t.siege) return; const R = realmOf2(t), big = pol(R, 'bouw'), open = t.blds.filter(b => b.prog < 1); if (t.rebuild && t.rebuild.length && open.length < 3 + pop / 10) { if (rebuildOne(t)) { t.plan = S.time + 4; return; } } else if (t.hurt) recovered(t);
  if (open.length >= 1 + Math.ceil(pop / 11) + (big ? 2 : 0)) return; const n = k => cntB(t, k), ok = k => !(t.nosite && t.nosite[k] > S.time), era = t.era, N = CULT[t.race].need, go1 = (k, o) => ok(k) && startB(t, k, o), opens = k => open.filter(b => b.type === k).length;
  let beds = 0, hs = 0; for (const b of t.blds) if (b.type === 'house') { beds += bedsIn(b); hs++; } let pairs = 0; for (const p of t.people) if (p.male && p.spouse) pairs++;
  if (!hs) return go1('house', { tier: 0 }); if (pop < 2) { if (n('field') < 2 && go1('field')) return; const b = doneB(t, 'house'); if (b && b.tier < 1 && t.wood > 16) upgrade(b, 1); return; }
  if (!n('store') && pop >= N.store && !(beds < pop && opens('house') < 1)) { if (go1('store')) return; }
  const heart = isHeart(t), room = pop + 2 + pop * 0.08 + (heart ? 4 : 0); if (pop > 90 && era >= 2 && beds < room && opens('house') < 1 + pop / 30 && chance(0.6) && betterHouse(t, 1)) return;
  if ((beds < room || (hs < pairs + 1 && beds < pop * 1.5 + 6)) && opens('house') < 1 + pop / 16) { if (go1('house', { tier: t.wood > 14 && pop > 5 ? 1 : 0 })) { if (beds < pop) t.plan = S.time + 5; return; } }
  if (pop >= 3 && !hardNow() && n('field') < wantFields(t) && opens('field') < 1 + pop / 14) { if (go1('field')) return; }
  if (pop >= N.fish && !n('fish') && t.shore.length > 2 && go1('fish')) return;
  if (pop >= 14 && t.race !== RACE_ELF && t.herd > 4 && n('stal') < 1 + (t.vee ? Math.min(2, (t.herd / 16) | 0) : 0) && !opens('stal') && t.wood > 26 && go1('stal')) return;
  { const barn = t.cap * 1.4, want = t.eat * storeDays(t); if ((t.wood > t.cap * 0.75 && n('store') < 1 + pop / 40 || want > barn * 1.02 && t.food > barn * 0.55 && n('store') < 2 + pop / 9) && !opens('store') && go1('store')) return; }
  if (pop >= N.mine && !n('mine') && go1('mine')) return;
  if (big && betterHouse(t, 1)) return;
  if (pop >= N.shrine && t.faith && t.fshare > 0.3 && !n('temple') && !n('shrine') && go1('shrine')) return;
  if (pop >= N.hall && !n('hall') && go1('hall')) return;
  if (pop >= N.well && !n('well') && go1('well')) return;
  if (pop >= N.tower && !n('tower') && (t.stone > 14 || t.race === RACE_ORC) && go1('tower')) return;
  if (pop >= N.inn && !n('inn') && go1('inn')) return;
  if (pop >= N.temple && t.faith && t.fshare > 0.35 && !n('temple') && go1('temple')) return;
  if ((era >= 1 || t.race === RACE_DWARF) && pop >= N.smith && !n('smith') && go1('smith')) return;
  if (pop >= N.market && !n('market') && go1('market')) return;
  if ((pop >= N.barracks || (N.barracks < 900 && pop >= 20 && R && (R.war || pol(R, 'leger')))) && !n('barracks') && go1('barracks')) return;
  if ((era >= 1 && pop >= N.school || pol(R, 'school') && pop >= 18) && !n('school') && go1('school')) return;
  if (era >= 1 && pop >= N.mill && !n('mill') && n('field') > 5 && go1('mill')) return;
  if (pop >= N.port && !n('port') && t.geo.coast && go1('port')) return;
  if (N.tower < 900 && pop >= N.tower * 1.6 && n('tower') < Math.min(4, 1 + ((pop / 50) | 0) + (R && R.war ? 1 : 0)) && t.stone > 20 && go1('tower')) return;
  if (betterHouse(t, 1.4)) return;
  if (pop > 110) for (const [k, per] of MOREOF) if (N[k] < 900 && n(k) && n(k) < 1 + ((pop / per) | 0) && !opens(k) && go1(k)) return;
  if (era >= 3 && R && R.cap === t.id && pop >= 45) { const h = doneB(t, 'hall'); if (h && h.tier === 0 && t.stone > 50 && t.wood > 40) { h.tier = 1; h.up = 1; h.prog = 0.3; h.need = { wood: 40, stone: 70 }; h.tot = 110; h.got = 33; h.work = 140; t._i = null; addLog('huis', `In ${t.name} begint de bouw van ${deB(h).replace(/^de |^het /, 'een ')}`, t.x, t.y, 2); return; } }
  if (era >= 2 && pop >= 60 && t.fshare > 0.4) { const h = doneB(t, 'temple'); if (h && h.tier === 0 && t.stone > 50) { h.tier = 1; h.up = 1; h.prog = 0.3; h.need = { wood: 24, stone: 60 }; h.tot = 84; h.got = 25; h.work = 130; t._i = null; return; } }
  if ((era >= 2 && pop >= N.statue || big && pop >= 24) && t.stone > 48 && n('statue') < 1 + pop / 90 && chance(big ? 0.6 : 0.15)) return go1('statue');
}
/* better houses when there is plenty */
/* which town house fits on this spot: 4 from the Iron Age, 5 from the Middle Ages, only near the centre of a town of 90 or more; 0 = an ordinary house. The town planner may replace this */
function cityTier(t, b) { const pop = t.people.length; if (t.era < 2 || pop < 90) return 0; const d = dist(b.x + 1, b.y + 1, t.x, t.y), r = 4 + Math.sqrt(pop) * 0.62; return t.era >= 3 && d < r * 0.6 ? 5 : d < r ? 4 : 0; }
function nextTier(t, b) { const c = cityTier(t, b); if (c && HOUSE[c].q > HOUSE[b.tier].q) return c; return b.tier < (t.era >= 3 ? 3 : t.era >= 1 ? 2 : 1) ? b.tier + 1 : 0; }
function betterHouse(t, k0) {
  let low = null, bs = 1e9, to = 0; for (const b of t.blds) { if (b.type !== 'house' || b.prog < 1 || t.sam && typeof samenKrot === 'function' && samenKrot(t, b)) continue; const n = nextTier(t, b); if (!n) continue; const s = HOUSE[b.tier].q * 10 + dist(b.x, b.y, t.x, t.y) - (n > 3 ? 25 : 0); if (s < bs) { bs = s; low = b; to = n; } }
  if (!low) return false; const c = costOf('house', to, t.race).cost; for (const k in c) if (t[k] < c[k] * (k === 'gold' ? 1 : k0) + (k === 'wood' ? (CN > 1 ? 8 : 0) + (longNow() && CN ? t.wantW * 0.5 : 0) : 0)) return false; upgrade(low, to); return true;
}
function upgrade(b, tier) { b.tier = tier; b.up = 1; b.prog = 0.3; setCost(b, costOf('house', tier, b.race)); b.got = b.tot * 0.3; for (const k in b.need) b.need[k] = Math.ceil(b.need[k] * 0.7); b.tot = b.got; for (const k in b.need) b.tot += b.need[k]; const t = S.tById.get(b.town); if (t) t._i = null; }

const BIGWORK = { temple: 1, hall: 1, barracks: 1, school: 1, inn: 1, market: 1, mill: 1, stal: 1, port: 1, smith: 1, mine: 1, statue: 1, tower: 1 };
function built(b, t, p) {
  b.up = 0; b.done = S.time; t._i = null; if (b.type === 'house') assignHomes(t); if (b.type === 'field') b.st = 0; if (b.type === 'port') t.portAt = findDock(b);
  if (b.type === 'house' && !b.re && p && t.people.length < 40 && first('dak' + t.id)) small('huis', `Het eerste dak van ${t.name} staat. ${fullName(p)} sloeg de laatste spijker`, p, 1);
  if (BIGWORK[b.type]) { if (!b.re) addLog('huis', `${t.name} heeft nu een ${bName(b)}`, b.x, b.y, b.tier ? BIG(3.2) : 1); life(p, `bouwde mee aan ${deB(b)} van ${t.name}`); fx('done', b.x + b.w / 2, b.y); if (b.type === 'temple') t.feast = dayNow(); } b.re = 0;
}
function findDock(b) { return nearestTile(b.x + 0.5, b.y + 0.5, 5, i => G.region[i] < 0 && G.waterSize[-G.region[i]] > 260); }
/* too many houses or fields for the people who are left: the emptiest house falls into decay, the farthest field goes back to nature */
function shrink(t) {
  const pop = t.people.length; if (t.day % 2) return; if (t.beds > pop * 1.7 + 12 && !(t.past && S.time - t.past.t < YEAR * 8)) { let b = null; for (const q of t.blds) if (q.type === 'house' && q.prog >= 1 && !q.res.length && (!b || q.tier < b.tier || (q.tier === b.tier && dist2(q.x, q.y, t.x, t.y) > dist2(b.x, b.y, t.x, t.y)))) b = q; if (b) removeBuilding(b, true, true); }
  const want = wantFields(t), f = t.blds.filter(b => b.type === 'field'); if (f.length > want * 1.45 + 3) { const b = f.sort((p, q) => dist2(q.x, q.y, t.x, t.y) - dist2(p.x, p.y, t.x, t.y))[0]; if (b.st !== 2) removeBuilding(b, false, true); }
}

/* how many fires must be kept burning; houses in a row keep each other warm */
const hearths = t => { let n = 0; for (const b of doneAll(t, 'house')) n += b.ry ? 0.6 : 1; return n; };
/* ---- who lives where ---- */
function assignHomes(t) {
  const hs = t.blds.filter(b => (b.type === 'house' || b.type === 'pakhuis') && (b.prog >= 1 || b.up)); t.beds = 0; for (const b of hs) { b.res = b.res.filter(id => { const p = S.pById.get(id); return p && p.town === t.id && p.home === b.id; }); t.beds += bedsIn(b); }
  const free = b => bedsIn(b) - b.res.length, move = (p, b) => { if (p.home === b.id) return; const o = p.home && S.bById.get(p.home); if (o) { const k = o.res.indexOf(p.id); if (k >= 0) o.res.splice(k, 1); } p.home = b.id; b.res.push(p.id); };
  for (const p of t.people) { const b = p.home && S.bById.get(p.home); if (p.home && (!b || b.town !== t.id || !b.res.includes(p.id))) p.home = 0; }
  const empty = () => hs.find(b => b.res.length === 0);
  for (const p of t.people) { if (!p.spouse || p.male) continue; const q = S.pById.get(p.spouse); if (!q || q.town !== t.id) continue; if (p.home && p.home === q.home) { const h = S.bById.get(p.home); if (free(h) >= 0 || !empty()) continue; } const e = empty(); let b = e; if (!b) for (const z of [p.home, q.home]) { const h = z && S.bById.get(z); if (h && free(h) >= 1) { b = h; break; } } if (!b) b = hs.find(z => free(z) >= 2); if (b) { move(p, b); move(q, b); } }
  for (const p of t.people) { if (isAdult(p)) continue; const m = S.pById.get(p.ma) || S.pById.get(p.pa); if (m && m.home && m.home !== p.home && m.town === t.id) { const b = S.bById.get(m.home); if (b && b.res.length < bedsIn(b) + 2) move(p, b); } }
  // the homeless go where there is a bed; after a disaster neighbours take them in
  for (const p of t.people) { if (p.home) continue; let b = null, bf = t.hurt || !isAdult(p) ? -3 : 0; for (const z of hs) { const f = free(z); if (f > bf) { bf = f; b = z; } } if (b) { const host = bf <= 0 && t.hurt && S.pById.get(b.res[0]); move(p, b); if (host && isAdult(p) && chance(0.4)) life(p, `vond onderdak bij ${host.name}`); } }
  for (const b of hs) { if (free(b) >= 0) continue; const e = hs.find(z => free(z) > 1); if (!e) break; const p = b.res.map(id => S.pById.get(id)).find(q => q && isAdult(q) && !q.spouse); if (p) move(p, e); }
}

/* ---- who does what ---- */
function planJobs(t) {
  const R = realmOf2(t), C = CULT[t.race], ad = [], pop = t.people.length; for (const p of t.people) if (isAdult(p) && p.job !== 'oud' && !p.army) { if (p.job === 'vorst' || p.job === 'leider') continue; ad.push(p); }
  const n = ad.length; if (!n) return; let left = n; const q = {}, take = (k, c) => { c = Math.min(left, Math.max(0, Math.round(c))); if (c) { q[k] = (q[k] || 0) + c; left -= c; } };
  const prophets = ad.filter(p => p.prophet).length; take('priest', prophets); const eat = Math.max(0.5, t.eat), days = t.food / eat, fields = t.blds.filter(b => b.type === 'field' && b.prog >= 1).length, warm = warmth(t) >= 185, winter = CN === 3 && !warm, hard = winter && longNow();
  // food: the crop feeds a part, the rest comes from the woods, the water and the hunt
  const goal = hard ? winterLeft() : longNow() ? storeDays(t) * 0.75 : [4.5, 3.4, 5.5, 5.5][SN], short = clamp(1.7 - days / goal, 0.25, 2.2), other = eat * clamp(1.15 - C.share, 0.2, 0.8) * short + (days < 1.2 ? eat * 0.6 : 0);
  /* mouths per pair of hands. A young people that grows up slowly (gnomes, elves) has five children for every grown-up: then nobody serves beer or sings, more of them farm, and the older children lend a hand (wHands) */
  const mouths = pop / n, busy = mouths > 2.6 && days < goal * 1.3; t.mouths = mouths; t.hands = clamp((mouths - 1.9) * 0.22 + (short > 1.3 ? 0.15 : 0), 0, 0.6);
  if (n >= 3) take('boer', Math.min(n * clamp(0.22 + mouths * 0.1, 0.4, 0.68), fields / (C.crop === 'moestuin' ? 8 : 4) * (winter ? hard ? CROP[C.crop].win * 1.2 : CROP[C.crop].gr[3] < 0.1 ? 0.3 : 1 : 1)));
  const game = (t.game || 0) * C.hunt, sh = t.shore.length * 1.2 * C.fish, bs = winter ? (t.bush || 0) * 0.1 : (t.bush || 0) * 0.5 * C.gather, tot = game + sh + bs + 0.01, fr = other / 8;
  take('zoek', Math.max(n < 5 ? 1 : 0, Math.min(fr * bs / tot, 2 + (t.bush || 0) * 0.35))); take('vis', Math.min(fr * sh / tot, t.shore.length * 1.6)); take('jacht', Math.min(fr * game / tot, 1 + (t.game || 0) * 0.5)); take('herder', herdWant(t)); if (typeof seaCrew === 'function') take('vis', seaCrew(t) - (q.vis || 0)); const sp = t.spec || ''; if (sp === 'vis' && t.shore.length > 3) take('vis', 1 + n * 0.12); else if (sp === 'kruid') take('zoek', 1 + n * 0.12); else if (sp === 'jacht') take('jacht', 1 + n * 0.1);
  let open = 0, mat = 0, st = 0, wk = 0; for (const b of t.blds) if (b.prog < 1) { open++; mat += b.need.wood || 0; st += b.need.stone || 0; wk += b.work * (1 - b.prog); }
  if (open || t.pave.length > 3 || t.mess > 2) take('bouw', Math.min(n * 0.34, 1 + wk / 26 + (t.mess > 2 ? 1 : 0)) * (pol(R, 'bouw') ? 1.6 : 1));
  t.wantW = 22 + mat + pop * 0.7 + (warm ? 0 : Math.min(t.cap * 0.75, hearths(t) * 1.35 * woodDays())); const log1 = (pol(R, 'kap') ? 2.4 : 1) * (sp === 'hout' ? 1.7 : 1); take('hout', t.wood < t.wantW * log1 ? (1 + n / (t.wood < t.wantW * 0.35 ? 6 : 11)) * log1 : n > 14 ? 1 : 0);
  if ((t.era >= 1 || pop >= 12 || t.race === RACE_DWARF) && t.rock) take('mijn', (t.stone < 22 + st + pop * (sp === 'mijn' ? 1.6 : 0.4) || (t.era >= 1 && t.iron < 6) ? 1 + n / (sp === 'mijn' ? 5 : 11) : 0.4) * (sp === 'mijn' ? Math.max(1, C.mine) : C.mine));
  if (t.faith && t.fshare > 0.25 && pop > 9 && !busy) take('priest', Math.max(0, 1 + pop / 55 - prophets));
  if (R && !R.mini && pop >= 12) take('soldaat', Math.min(n * 0.34, n * (0.03 + R.aggro * 0.06 + (R.war ? 0.12 : 0) + (pol(R, 'leger') ? 0.13 : 0) + (pol(R, 'dicht') ? 0.05 : 0)) * C.sold * gov(R, 'army')) + (t.sam && typeof samenWacht === 'function' ? samenWacht(t) : 0));
  if (pop >= 11 && t.partners.length && !pol(R, 'dicht')) take('handel', (1 + pop / 48) * C.tr * gov(R, 'trade') * (pol(R, 'handel') ? 2 : 1) * 0.8);
  if (doneB(t, 'smith')) take('smid', doneAll(t, 'smith').length + (pop > 70 || R && R.war ? 1 : 0)); if (doneB(t, 'inn') && !busy) take('waard', doneAll(t, 'inn').length); if (doneB(t, 'school') && !busy) take('leraar', doneAll(t, 'school').length + (pop > 90 || pol(R, 'school') ? 1 : 0)); if (pop >= 20 && !busy || t.sickN > 1 && pop > 7) take('genees', 1 + pop / 90 + (t.sickN > pop * 0.12 ? 1 : 0)); if (pop >= 26 && !busy) take('bard', 1 + pop / 120); if (pop >= 40 && !busy) take('ambacht', n * clamp((pop - 30) / 420, 0.03, 0.34));
  while (left > 0) { const b = left; take('hout', t.wood < t.cap * 0.7 ? left * 0.3 + 0.5 : 0); take('bouw', open ? left * 0.25 + 0.3 : 0); if (pop >= 10) take('ambacht', left * (short > 0.95 ? 0.3 : 0.75)); take('mijn', t.rock && t.stone < t.cap * 0.6 ? left * 0.3 * Math.min(1, C.mine) : 0); take('zoek', short > 0.95 || pop < 10 ? left * 0.5 + 0.5 : left * 0.2); if (b === left) { take(pop >= 10 ? 'ambacht' : 'zoek', left); break; } }
  // keep people in the job they have, then fill the gaps with whoever suits it best
  const have = {}, pool = [], mag = t.sam && typeof samenMag === 'function' ? samenMag : () => true; ad.sort((a, b) => b.skill - a.skill);
  for (const p of ad) { if (p.prophet) { setJob(p, 'priest'); have.priest = (have.priest || 0) + 1; continue; } if (q[p.job] && (have[p.job] || 0) < q[p.job] && mag(p, p.job)) have[p.job] = (have[p.job] || 0) + 1; else pool.push(p); }
  const fit = (p, k) => rnd() * 1.2 + (k === 'soldaat' ? p.brave * 2 + (has(p, 'sterk') ? 1 : 0) - (has(p, 'vrede') ? 3 : 0) : k === 'priest' ? p.dev / 40 + (has(p, 'vroom') ? 1.5 : 0) - (p.faith === t.faith ? 0 : 6) : k === 'handel' ? p.cha + (has(p, 'zwerf') ? 1 : 0) : k === 'bard' ? (has(p, 'kunst') ? 3 : 0) : k === 'leraar' ? (has(p, 'wijs') ? 2 : 0) + p.know * 0.05 : k === 'hout' ? (has(p, 'sterk') ? 0.8 : 0) - (has(p, 'groen') ? 0.6 : 0) : k === 'boer' || k === 'herder' ? (has(p, 'groen') ? 0.6 : 0) : k === 'bouw' || k === 'smid' || k === 'ambacht' ? (has(p, 'handig') ? 1.4 : 0) + (k === 'ambacht' && has(p, 'kunst') ? 1 : 0) : k === 'genees' ? (has(p, 'vriend') ? 1 : 0) + (has(p, 'wijs') ? 1 : 0) : 0);
  for (const k of ['priest', 'soldaat', 'bard', 'leraar', 'genees', 'smid', 'handel', 'waard', 'herder', 'ambacht', 'mijn', 'bouw', 'hout', 'boer', 'vis', 'jacht', 'zoek']) { let m = (q[k] || 0) - (have[k] || 0); while (m-- > 0 && pool.length) { let bi = 0, bv = -9; for (let i = 0; i < pool.length; i++) { const v = mag(pool[i], k) ? fit(pool[i], k) : -99; if (v > bv) { bv = v; bi = i; } } if (bv === -9) break; setJob(pool[bi], k); pool.splice(bi, 1); } }
  for (const p of pool) setJob(p, mag(p, 'ambacht') ? 'zoek' : t.rock ? 'mijn' : 'hout');
}
function setJob(p, k) { if (p.job === k) return; const first = p.job === ''; p.job = k; p.sched = null; p.skill *= 0.5; if (first || k === 'priest' || k === 'soldaat') life(p, `werd ${jobName(p)}`); }

/* ---- love between villages, and strangers for those who are all alone ---- */
function matchSingles(t) {
  const f = shuffle(t.people.filter(isFree)); if (!f.length) return; let out = 0;
  for (const p of f) {
    if (!isFree(p)) continue; const wait = ageOf(p) - RACES[p.race].adult, picky = wait < 2 ? 1.6 : wait < 5 ? 0.9 : 0.25; let b = null, bv = picky; for (const q of f) { if (!isFree(q) || p.ln && p.ln === q.ln && typeof lineForbids === 'function' && lineForbids(p, q)) continue; const v = fitScore(p, q); if (v > bv) { bv = v; b = q; } }
    if (b) { fallInLove(p, b); continue; } if (out > 1 || t.siege || t.fever > S.time || !chance(0.5)) continue;
    let o = null; bv = 0.9; for (const z of S.towns) { if (z === t || z.siege || z.fever > S.time || t.noway[z.id] > S.time || dist2(z.x, z.y, t.x, t.y) > 5200 || !mayVisit(t, z) || G.region[z.y * G.W + z.x] !== G.region[t.y * G.W + t.x]) continue; if (z.realm !== t.realm) { const L = relIf(t.realm, z.realm); if (L && L.v < -30) continue; } const far = dist(z.x, z.y, t.x, t.y) * 0.012; for (const q of z.people) { if (!isFree(q)) continue; const v = fitScore(p, q) - far; if (v > bv) { bv = v; b = q; o = z; } } }
    if (b) { fallInLove(p, b); if (startTrip(p, 'court', o, { who: b.id, n: 9 })) { out++; p.oth = b.id; } else p.love = b.love = 0; continue; }
    const rc = S.rcount ? S.rcount[p.race] : 0; if (wait > (rc < 20 ? 0.9 : 2.5) && t.day - (S.said.vreemd || -99) > 3 && rc < 70 && chance(rc < 20 ? 0.3 : 0.12)) stranger(t, p);
  }
}
/* somebody from beyond the edge of the map walks in and stays; this keeps very small groups from dying out */
function stranger(t, p) {
  const reg = G.region[t.y * G.W + t.x]; let bi = -1; for (let k = 0; k < 60; k++) { const a = rnd() * 6.283, r = 18 + rnd() * 16, x = Math.round(t.x + Math.cos(a) * r), y = Math.round(t.y + Math.sin(a) * r); if (x < 3 || y < 3 || x > G.W - 4 || y > G.H - 4) continue; const i = y * G.W + x; if (G.region[i] === reg && G.cost[i] && G.cost[i] < 8 && !G.own[i]) { bi = i; break; } } if (bi < 0) return;
  S.said.vreemd = t.day; const R = RACES[p.race], q = mkPerson(p.race, fancies(p), bi % G.W + 0.5, ((bi / G.W) | 0) + 0.5, R.adult + 1 + rnd() * R.adult * 0.5); life(q, 'kwam uit verre streken'); for (let k = 0; k < 30 && fancies(q) !== p.male; k++) { S.pById.delete(q.id); q.id = S.nid++; S.pById.set(q.id, q); } joinTown(q, t, true); life(q, `vond een thuis in ${t.name}`); fallInLove(p, q); if (fresh('vreemd' + t.id, 12)) addLog('vlag', `Uit verre streken komt ${fullName(q)} aan in ${t.name}`, t.x, t.y, 2, q.id);
}

/* the heart of a country: the seat of the ruler, once there is a country around it */
/* two villages that parted in anger: t.feud = { id: the other one, v: below 0 = they still want nothing to do with each other } */
const oldSore = (a, b) => { const f = a.feud && a.feud.id === b.id ? a.feud : b.feud && b.feud.id === a.id ? b.feud : null; return f ? f.v : 0; };
const isHeart = t => { const R = t && S.rById.get(t.realm); return !!R && !R.mini && R.cap === t.id && (R.tn > 1 || t.people.length > 55); };
/* a comfortable size for a village; what grows beyond it looks for work in the city */
const comfort = t => 32 + 5 * t.era;
/* can people from t reach the capital, and is there bread, a bed and peace? 0 = no, 1 = a good time to go */
function cityPull(t, c, R) {
  if (c.siege || c.fever > S.time || t.noway[c.id] > S.time || c.beds + 2 < c.people.length || G.region[c.y * G.W + c.x] !== G.region[t.y * G.W + t.x]) return 0; const d = c.food / Math.max(1, c.eat);
  return (d > 2.2 ? 1 : d > 1 ? 0.45 : 0) * clamp(1.5 - dist(c.x, c.y, t.x, t.y) / 75, 0.25, 1.1) * (t.race === c.race ? 1 : 0.35) * (t.loyal < 30 ? 0.4 : 1) * (pol(R, 'bouw') ? 1.3 : 1);
}
const TOWNWARD = ['trok naar {o} om een vak te leren', 'ging het geluk zoeken in {o}', 'vond werk in de grote stad {o}', 'verruilde het land voor de straten van {o}'];
function toCity(t, c, n) {
  const Q = RACES[t.race], young = Q.adult + (Q.life * 0.56 - Q.adult) * 0.55, ok = shuffle(t.people.filter(p => isAdult(p) && ageOf(p) < young && !p.army && !p.trip && !p.trek && !p.prophet && !p.preg && !p.love && !['vorst', 'leider', 'priest', 'leraar'].includes(p.job))), one = ok.filter(p => !p.spouse), two = ok.filter(p => p.spouse);
  while (n-- > 0) { const p = one.length && (chance(0.7) || !two.length) ? one.pop() : two.pop(); if (!p || p.town !== t.id) return; for (const q of famOf(p, t)) if (!q.army && !q.trip) moveTo(q, t, c, isAdult(q) ? q === p || q.spouse ? pick(TOWNWARD).replace('{o}', c.name) : '' : ''); }
}
/* a country lives together: a village sends what it can spare to the city, or to a neighbour in need */
function planCarts(t, R, days) {
  t.cart = null; if (!R || R.mini || !(R.tn > 1) || t.siege || t.fever > S.time || t.people.length < 7) return; const sp = t.spec || '', size = 20 + 8 * t.era + (pol(R, 'handel') ? 8 : 0) + (sp ? 6 : 0), reg = G.region[t.y * G.W + t.x], mine = isHeart(t); let bs = 0.25;
  for (const o of S.towns) {
    if (o === t || o.siege || o.fever > S.time || t.noway[o.id] > S.time || G.region[o.y * G.W + o.x] !== reg || (t.feud || o.feud) && oldSore(t, o) < 0) continue; const d = dist(o.x, o.y, t.x, t.y), heart = R.cap === o.id, od = o.food / Math.max(1, o.eat);
    if (o.realm !== t.realm) { if (od < 0.8 && days > (hardNow() ? winterLeft() * 0.6 : 3) && d < 55 && o.people.length > 5) { const L = relIf(t.realm, o.realm); if (L && L.known && !L.war && (L.ally || L.v > 42) && t.food * 0.15 > bs * 4) { t.cart = { to: o.id, k: 'food', n: Math.floor(Math.min(size, t.food * 0.15)), aid: 1 }; bs = 1.5; } } continue; }
    if (d > (heart ? 110 : 60)) continue;
    const add = (k, n, s, aid) => { n = Math.floor(Math.min(size, n, maxOf(o, k) - o[k])); s -= d * 0.004; if (n < (k === 'iron' ? 3 : 7) || s <= bs) return; bs = s; t.cart = { to: o.id, k, n, aid }; };
    const sd = hardNow() ? winterLeft() : storeDays(t); if (od < 1.2 && days > 2.6) add('food', (days - 1.8) * t.eat * 0.5, 4 - od, 1); else if (!mine && days > sd * 0.5 && days > od + 1.2) add('food', (days - Math.max(1.5, sd * 0.4)) * t.eat * 0.5, (heart ? 1 : 0.15) + (days - od) * 0.1, 0);
    if (mine) continue; const ow = o.wood / Math.max(20, o.wantW || 30); if (ow < (heart ? 1.6 : 0.5) && t.wood > t.wantW * (sp === 'hout' ? 0.95 : 1.3)) add('wood', t.wood - t.wantW * (sp === 'hout' ? 0.8 : 1.1), (heart ? 0.9 : 0.3) + (1.6 - ow) * 0.3, 0);
    if (t.stone > (sp === 'mijn' ? 20 : 34) && o.stone < (heart ? 60 + o.people.length * 0.5 : 10)) add('stone', t.stone - (sp === 'mijn' ? 12 : 24), heart ? 0.85 : 0.3, 0); if (heart && t.iron > 5 && o.iron < 10 && doneB(o, 'smith') && !doneB(t, 'smith')) add('iron', t.iron - 1, 1.1, 0);
  }
}
/* once in some years a country looks at what each village around the city does best: the land decides, and two of the same is one too many */
function specialise(R, ts) {
  const cap = S.tById.get(R.cap), have = {}, L = []; for (const t of ts) { if (t === cap || t.people.length < 16) { if (t === cap && t.spec) { t.spec = ''; t.vee = 0; } continue; } L.push(t); } if (ts.length < 3) return; L.sort((a, b) => (b.spec ? 1 : 0) - (a.spec ? 1 : 0) || b.people.length - a.people.length);
  for (const t of L) {
    let gr = 0, tr = 0; const n = RING.upto(18), W = G.W; for (let k = 0; k < n; k += 2) { const x = t.x + RING.dx[k], y = t.y + RING.dy[k]; if (!inb(x, y)) continue; const i = y * W + x, q = G.terr[i]; if (isTree(G.feat[i])) tr++; else if (q === T.GRASS || q === T.MEADOW || q === T.SAVANNA) gr++; }
    const C = CULT[t.race], v = { graan: gr / 260 * (t.temp < 70 ? 0.4 : 1), vee: gr / 230 * (t.race === RACE_ELF ? 0.2 : t.race === RACE_ORC ? 1.4 : t.race === RACE_DWARF ? 0.9 : 1), hout: C.fell ? tr / 230 : 0, vis: t.shore.length > 5 ? (0.45 + (t.seaN || 0) * 0.8) * Math.min(1.2, C.fish) : 0, mijn: Math.min(1.3, (t.rock || 0) / 45) * Math.min(1.4, C.mine), kruid: t.race === RACE_ELF || t.race === RACE_GNOME ? tr / 260 + 0.3 : 0 };
    let b = '', bv = 0.2; for (const k in v) { const s = v[k] * (1 - 0.34 * (have[k] || 0)) * (t.spec === k ? 1.5 : 1); if (s > bv) { bv = s; b = k; } } if (b !== (t.spec || '')) { t.spec = b; if (b && fresh('ambt' + t.id, 25)) addLog('markt', `${t.name} wordt een ${SPECS[b].n}`, t.x, t.y, 1); } have[b] = (have[b] || 0) + 1; t.vee = b === 'vee' ? 1 : 0;
  }
}
/* when a village has become a town, and a town a city */
const SIZES = [[100, 'stad', 4], [250, 'grote stad', 5], [500, 'wereldstad', 7]];
function cityGrown(t, pop) { const k = t.size || 0, q = SIZES[k]; if (!q || pop < q[0]) return; t.size = k + 1; addLog('huis', k === 0 ? `${t.name} is geen dorp meer maar een stad: er wonen nu honderd ${RACES[t.race].many.toLowerCase()}` : `${t.name} telt nu ${q[0]} inwoners en is een ${q[1]} geworden`, t.x, t.y, BIG(q[2])); t.feast = Math.max(t.feast, DN); }

/* ---- families move to where life is better ---- */
function famOf(p, t) { const g = [p], s = p.spouse && S.pById.get(p.spouse); if (s && s.town === t.id && !s.army && !s.trip) g.push(s); for (const k of p.kids) { const c = S.pById.get(k.id); if (c && !isAdult(c) && c.town === t.id && !g.includes(c)) g.push(c); } return g; }
function townMoves(t, R) {
  const pop = t.people.length; if (t.siege) return; const c0 = R && !R.mini && R.cap !== t.id && S.tById.get(R.cap), over = pop - comfort(t) * 0.92;
  if (c0 && pop > 12 && over > 0 && chance(Math.min(0.85, over * 0.013 * cityPull(t, c0, R)))) return toCity(t, c0, over > 20 ? 2 : 1); if (pol(R, 'dicht')) return;
  const days = t.food / Math.max(1, t.eat), crowd = t.beds < pop * 0.92 || pop > (isHeart(t) ? 900 : 95), hungry = days < (t.ration < 0.7 ? 1.3 : 0.8), tiny = pop < 6 && S.time - t.founded > YEAR * 6; if (!(tiny ? chance(0.06) : hungry ? chance(0.3) : crowd ? chance(0.12) : pop > 24 && chance(0.03))) return;
  let o = null, bv = tiny || hungry ? 0 : 3; for (const z of S.towns) { if (z === t || z.siege || z.fever > S.time || t.noway[z.id] > S.time || dist2(z.x, z.y, t.x, t.y) > 4900 || !mayVisit(t, z) || G.region[z.y * G.W + z.x] !== G.region[t.y * G.W + t.x]) continue; if (z.race !== t.race && (z.realm !== t.realm || affinity(z.race, t.race) < 5)) continue; const zd = z.food / Math.max(1, z.eat); if (zd < 1.5) continue; const v = (z.people.length < 22 ? 6 : 0) + Math.min(4, zd) + (z.beds > z.people.length ? 3 : 0) + (z.realm === t.realm ? 2 : 0) + (R && R.cap === z.id ? 5 : z.people.length > 80 ? -5 : 0) - dist(z.x, z.y, t.x, t.y) * 0.08; if (v > bv) { bv = v; o = z; } }
  if (!o) return; const c = tiny ? t.people.filter(p => isAdult(p) && !p.army && !p.trip) : shuffle(t.people.filter(p => isAdult(p) && !isOld(p) && !p.army && !p.trip && !p.prophet && !['vorst', 'leider', 'priest'].includes(p.job))).slice(0, hungry ? 2 : 1); if (!c.length) return;
  if (tiny && R && R.cap === t.id && townsOf(R).length === 1 && o.realm !== t.realm && !chance(0.5)) return; const seen = new Set(); let m = 0; for (const p of c) for (const q of famOf(p, t)) { if (seen.has(q)) continue; seen.add(q); m++; moveTo(q, t, o, isAdult(q) ? (hungry ? `verliet ${t.name} vanwege de honger` : tiny ? `trok uit het stille ${t.name} naar ${o.name}` : `verhuisde met het gezin naar ${o.name}`) : ''); }
  if (tiny && m) addLog('vlag', `De laatste bewoners van ${t.name} trekken naar ${o.name}`, t.x, t.y, 2);
}

/* ---- once a day for every village ---- */
function townDay(t) {
  t.day = DN; const R = realmOf2(t), pop = t.people.length; if (!pop) return dropTown(t); const C = CULT[t.race];
  if (R) t.era = R.era; t.wary = prudence(t); if (!hardNow() && !(t.crop && t.crop.v < 0)) { const g = longNow() ? storeDays(t) * 0.65 : 4; t.fk = clamp((t.fk || 1) * (1 + clamp((g - t.food / Math.max(1, t.eat)) / g, -0.5, 0.7) * 0.03), 0.6, 2.8); }      // a village learns how many fields it needs here
  t.fsh = Math.min(1, (t.fsh === undefined ? 1 : t.fsh) + (hardNow() ? S.frost > 1.3 ? 0.015 : 0.025 : 0.04) * (1 + 2 * (t.seaN || 0))); t.food *= hardNow() ? 0.992 : pol(R, 'graan') ? 0.985 : 0.968; t.harv = (t.harv || 0) * 0.75; t.eat = 0; let mood = 0, sick = 0, ad = 0; for (const p of t.people) { const a = isAdult(p); t.eat += a ? 1.0 : 0.6; mood += p.mood; if (p.sick) sick++; if (a) ad++; } t.mood = mood / pop; t.sickN = sick;
  if (R && R.mini && pop > 6 && ad > 3) growUp(R, t);
  t.cap = 50 + 110 * doneAll(t, 'store').length + (doneB(t, 'hall') ? 50 : 0) + (doneB(t, 'market') ? 50 : 0) + pop * 0.8;
  t.rad = clamp(6 + Math.sqrt(pop) * 1.25 + (doneB(t, 'hall') ? 1.5 : 0) + (C.style === 'los' ? 1.5 : 0), 7, 30); if ((t.day + t.id) % 2 === 0) claim(t);
  if ((t.day + t.id) % 6 === 0 || !t.shore.length) { t.shore = findShore(t); t.seaN = t.shore.length ? t.shore.filter(s => isSea(G.terr[s[1]])).length / t.shore.length : 0; t.nice = nicePlaces(t); } t.spots = meetingSpots(t);
  const W = G.W, reg = G.region[t.y * W + t.x]; t.bush = countTiles(t.x, t.y, 20, i => (G.feat[i] === F.BUSH || G.feat[i] === F.MUSH) && G.grow[i] > 150 && G.resv[i] !== -8 && G.region[i] === reg); let gm = 0, own = 0; near(t.x, t.y, 24, true, a => { if (a.own === t.id) own++; else if (!a.own && SPEC[a.k].meat && !SPEC[a.k].pred) gm++; }); t.game = Math.min(20, gm); t.herd = own; t.rock = countTiles(t.x, t.y, 24, i => (G.feat[i] === F.ROCK || G.terr[i] === T.MOUNTAIN || G.feat[i] === F.IRON) && G.region[i] === reg);
  if (t.stock) { own = 0; for (const k in t.stock) own += t.stock[k]; t.herd = own; } herdDay(t);
  t.mess = countTiles(t.x, t.y, Math.min(26, t.rad + 3), i => (G.feat[i] === F.RUIN || G.feat[i] === F.BURNT) && G.region[i] === reg);
  if (!t.leader || !S.pById.has(t.leader) || S.pById.get(t.leader).town !== t.id) { const k = R && R.ruler && S.pById.get(R.ruler); if (k && k.town === t.id) t.leader = k.id; else { let b = null; for (const p of t.people) if (isAdult(p) && !p.army && !p.prophet && !p.trip && (!t.sam || typeof hoeP !== 'function' || hoeP(p) > 2) && (!b || p.cha + ageOf(p) * 0.004 + (p.wish === 'hoofd' ? 0.2 : 0) > b.cha + ageOf(b) * 0.004 + (b.wish === 'hoofd' ? 0.2 : 0))) b = p; if (b) { t.leader = b.id; b.job = 'leider'; b.sched = null; if (pop > 6) { life(b, `werd dorpshoofd van ${t.name}`); granted(b, 'hoofd', 'kreeg de leiding, zoals altijd gedroomd'); } } } }
  // winter: every house needs firewood
  t.cold = 0; const wm = warmth(t), hard = hardNow(); if (CN === 3 && wm < 185) { const w = hearths(t) * (wm < 90 ? 1.8 : wm < 130 ? 1.45 : 1.1) * (S.year.k === 'streng' && !hard ? 1.6 : 1); if (t.wood >= w) t.wood -= w; else { t.wood = 0; if (pop > 6) t.cold = 1; } } t.tools *= 0.985; t.arms *= 0.996;
  // good and bad years for this village alone
  if (t.crop && t.crop.until < S.time) t.crop = null; t.fun = (doneB(t, 'inn') ? 2 : 0) + (doneB(t, 'market') ? 1 : 0) + (doneB(t, 'temple') ? 1.5 : 0) + (doneB(t, 'well') ? 1 : 0) + Math.min(3, doneAll(t, 'statue').length * 1.5) - (pol(R, 'belasting') ? 9 : 0) - (pol(R, 'graan') ? 3 : 0) + (pol(R, 'feest') ? 3 : 0) + (t.crop ? t.crop.v * 6 : 0) + (t.cloth > S.time ? 2 : 0); t.minor = pol(R, 'dwang') ? -14 : pol(R, 'vrij') ? 5 : 0;
  // mushrooms from the cellar: little, but it keeps a village alive when a winter does not end
  if (hard && CROP[C.crop].win < 0.4) give(t, 'food', t.eat * clamp(0.03 + (S.time - (S.win ? S.win.t : S.age.t0)) / DAY * 0.01, 0.03, 0.27));
  const days = t.food / Math.max(1, t.eat); { const need = hard ? winterLeft() : 0; let q = pol(R, 'graan') ? 0.88 : 1; if (hard && wm < 185) q = Math.min(q, days > need * 0.9 ? 1 : days > need * 0.5 ? 0.82 : 0.66); else { const poor = t.crop && t.crop.v < 0 || S.drought > S.time; if (days < (poor ? 1.3 : 0.8)) q = 0.66; else if (days < (poor ? 3 : 1.7)) q = Math.min(q, 0.82); } if (q < 0.7 && !(t.ration < 0.7) && pop > 9 && fresh('karig' + t.id, 8)) addLog('honger', `In ${t.name} zijn de porties klein`, t.x, t.y, 1); t.ration = q; t.hs = !hard ? 0 : (q < 0.7 ? 2.2 : q < 0.9 ? 0.5 : 0) + (t.cold ? 1.4 : 0) + (S.frost > 1.3 ? 0.4 : 0) + (S.time - (S.win ? S.win.t : S.age.t0) > YEAR * 3 ? 0.3 : 0); const got = (t.made.food || 0) - (t.got0 || 0); t.got0 = t.made.food || 0; t.feed = days < 0.7 ? clamp((got + t.food) / (t.eat * 0.72), 0.25, 1) : 1; } t.ease = R && R.war ? 0 : clamp((days - 3.5) / 14, 0, 0.22) + (t.wood > t.cap * 0.55 ? 0.05 : 0) + (t.stone > t.cap * 0.5 ? 0.04 : 0);
  assignHomes(t); townFaith(t); findPartners(t); matchSingles(t); planJobs(t); planBuild(t); planRoads(t); footbridge(t); shrink(t); loyalty(t, R); townProphet(t, R); townFever(t, pop); townMoves(t, R); feasts(t, R, days, pop); planCarts(t, R, days); cityGrown(t, pop);
  if (days < 0.4 && t.eat > 4) { t.hunger = (t.hunger || 0) + 1; if (t.hunger === 3 && fresh('honger' + t.id, 6)) addLog('honger', `Hongersnood in ${t.name}`, t.x, t.y, 2); } else t.hunger = 0;
}
/* what the flock gives in a day; js/40_animals.js knows better once it has herdYield */
function herdDay(t) { if (typeof herdYield === 'function') { const y = herdYield(t); if (y) { give(t, 'food', y.food || 0); if (y.cloth || y.wares) t.wares = Math.min(20 + t.people.length, (t.wares || 0) + (y.cloth || 0) + (y.wares || 0)); } return; } give(t, 'food', t.herd * (CN === 3 ? hardNow() ? 0.08 : 0.12 : 0.24)); }
function pasture(t) { const n = RING.upto(14), W = G.W, reg = G.region[t.y * W + t.x]; for (let k = RING.upto(7); k < n; k++) { const x = t.x + RING.dx[k], y = t.y + RING.dy[k]; if (x < 4 || y < 4 || x > W - 5 || y > G.H - 5) continue; const i = y * W + x; if (G.region[i] !== reg || G.bld[i] || (G.terr[i] !== T.GRASS && G.terr[i] !== T.MEADOW && G.terr[i] !== T.SAVANNA) || hash2(i, t.id) > 0.5) continue; let c = 0; for (let z = 0; z < 8; z++) { const j = i + DIR8[z][0] * 2 + DIR8[z][1] * 2 * W; if (!G.bld[j] && G.cost[j] && G.cost[j] < 6) c++; } if (c > 5) return i; } return 0; }
/* feasts: harvest, midwinter, spring, and whenever the ruler wants one */
const FEAST = [['lentefeest', 'het lentefeest'], ['zomerfeest', 'het zomerfeest'], ['oogstfeest', 'het oogstfeest'], ['midwinterfeest', 'het midwinterfeest']];
function feasts(t, R, days, pop) {
  if (pop < 8 || t.siege || t.feast >= DN || DN - (t.feastD || -9) < 3 || t.ration < 0.7) return; const often = pol(R, 'feest'), merry = t.race === RACE_GNOME || t.race === RACE_ORC ? 1.5 : 1, once = SN === 2;
  // the harvest feast wants a harvest, midwinter needs something on the table, spring and summer are for good years
  const go = often ? days > 1.6 : CN === 2 ? (t.harv || 0) > t.eat * 0.9 && days > 2 && chance(0.8) : CN === 3 ? days > (hardNow() ? winterLeft() * 0.7 : 2.5) && (!longNow() || once) && chance(0.45 * merry) : longNow() ? once && days > 3 && chance(0.7) : days > 3.5 && chance(0.12 * merry); if (!go) return;
  t.feast = DN; t.feastD = DN; t.feastK = FEAST[CN][0]; t.food -= Math.min(t.food * 0.2, t.eat * 0.35); if (fresh('feest' + t.id, 9)) addLog('feest', `${t.name} viert ${FEAST[CN][1]}`, t.x, t.y, 1);
}
/* a fever starts now and then in crowded places, spreads with travellers and dies out again */
function townFever(t, pop) {
  if (t.fever > S.time) return; if (t.fever) { if ((t.fdead || 0) > 2) addLog('schedel', `De koorts in ${t.name} is voorbij. Er zijn ${t.fdead} doden te betreuren`, t.x, t.y, t.fdead > 9 ? BIG(3.6) : 2); t.fever = 0; t.fdead = 0; return; }
  if (pop > 18 && S.time > t.feverT && chance(0.0012 * pop / 40 * (doneB(t, 'well') ? 0.6 : 1.3) * (CN === 3 ? 1.7 : 1) * (t.hunger ? 2.5 : 1) * (hardNow() ? 0.6 : 1))) startFever(t, null);
}
function startFever(t, from) { if (S.time < t.feverT || t.fever > S.time) return false; t.fever = S.time + DAY * (2.5 + rnd() * 3); t.feverT = S.time + YEAR * (9 + rnd() * 8); t.fdead = 0; const c = shuffle(t.people.slice()).slice(0, 1 + t.people.length / 14); for (const p of c) if (!p.sick && p.imm < S.time) p.sick = 1.5 + rnd() * 2; addLog('schedel', from ? `Reizigers brengen de koorts van ${from.name} mee naar ${t.name}` : `De koorts heerst in ${t.name}`, t.x, t.y, 2); return true; }
/* travellers can carry an illness home or abroad */
function carryFever(a, b) { if (a.fever > S.time && b.fever < S.time && chance(0.1)) startFever(b, a); else if (b.fever > S.time && a.fever < S.time && chance(0.08)) startFever(a, b); }

/* when a village is empty its houses fall to ruin */
function dropTown(t) {
  const R = S.rById.get(t.realm), fled = t.leftT === S.time && t.leftN > 3 && S.time - t.founded > YEAR; if (fled) { if (!S.razed) S.razed = []; S.razed.push({ name: t.name, race: t.race, x: t.x, y: t.y, t: S.time, era: t.era, know: R ? R.know * 0.9 : 0, faith: t.faith }); if (S.razed.length > 12) S.razed.shift(); } if (!(R && R.mini) && !t.brand) addLog('ruine', fled ? `${t.name} is van de kaart geveegd. ${t.leftN} overlevenden trekken weg` : `${t.name} is verlaten`, t.x, t.y, fled ? BIG(4.5) : 2); for (const b of t.blds.slice()) removeBuilding(b, chance(0.7), true); const i = S.towns.indexOf(t); if (i >= 0) S.towns.splice(i, 1); S.tById.delete(t.id); for (const a of S.animals) if (a.own === t.id) a.own = 0;
  for (let k = 0; k < G.N; k++) if (G.own[k] === t.id) G.own[k] = 0; G.dirtyC = true; if (R) checkRealm(R);
}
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
/* where people keep wading through the water the village lays a bridge */
function footbridge(t) {
  if (t.wood < 9 || t.siege || !WADE.size) return; const W = G.W, r = (t.rad + 8) * (t.rad + 8); let best = null, bw = 7;
  for (const [i, n] of WADE) { if (n <= bw || dist2(i % W, (i / W) | 0, t.x, t.y) > r || (G.own[i] && G.own[i] !== t.id) || G.terr[i] !== T.RIVER || G.road[i] === 3) continue; const z = crossing(i); if (!z || bridgeNear(i, t.pave)) continue; bw = n; best = z; }
  if (best) { t.pave = best.concat(t.pave); for (const i of best) WADE.delete(i); }
}
function dryUp() { for (const [i, n] of WADE) if (n < 2 || G.road[i] === 3) WADE.delete(i); else WADE.set(i, n * 0.6); }
/* tracks that are used a lot become cobbled roads (dwarves pave early, elves late), fords get a bridge, and rich villages pave the road to their neighbours */
function planRoads(t) {
  t.pave = t.pave.filter(i => G.road[i] < 2 && !G.bld[i] && (G.terr[i] === T.RIVER ? crossing(i) : G.cost[i] > 0)); if (t.pave.length > 14) return; const W = G.W, R = realmOf2(t), big = pol(R, 'bouw'), stoneOk = t.era >= CULT[t.race].pave - (big ? 1 : 0) && t.stone > (big ? 10 : 20);
  const n = RING.upto(Math.min(28, t.rad + 8)), c = [];
  for (let k = 0; k < n; k++) { const X = t.x + RING.dx[k], Y = t.y + RING.dy[k]; if (!inb(X, Y)) continue; const i = Y * W + X; if (G.road[i] >= 2 || G.bld[i]) continue; if (G.terr[i] === T.RIVER) { if (G.wear[i] > 24 && !t.pave.includes(i)) { const z = crossing(i); if (z) c.push([i, 500 + G.wear[i], z]); } } else if (stoneOk && G.road[i] === 1 && G.wear[i] > 190 && !t.pave.includes(i)) c.push([i, G.wear[i] - RING.dx[k] * RING.dx[k] - RING.dy[k] * RING.dy[k]]); }
  c.sort((a, b) => b[1] - a[1]); for (const q of c.slice(0, 10)) if (!q[2]) t.pave.push(q[0]); else if (!bridgeNear(q[0], t.pave)) for (const j of q[2]) if (G.road[j] < 2) t.pave.push(j);
  if (t.pave.length < 4 && t.era >= 2 - (big ? 1 : 0) && CULT[t.race].pave <= t.era && t.stone > t.cap * (big ? 0.2 : 0.5) && t.partners.length) { const o = S.tById.get(t.partners[0].id), r = o && o.people.length > 14 && routeOf(t, o); if (r) { let m = 0; for (let k = 0; k < r.length * 0.6 && m < 12; k++) { const i = r[k]; if (G.road[i] >= 2 || G.bld[i]) continue; if (G.terr[i] === T.RIVER) { const z = crossing(i); if (z && !bridgeNear(i, t.pave)) for (const j of z) if (G.road[j] < 2) t.pave.push(j); continue; } t.pave.push(i); m++; } } }
}

/* ---- families that leave to start a new village ---- */
function sendSettlers(R, t) {
  const site = findTownSite(t.race, t.x, t.y, 46 + R.era * 8, R, 23); if (site < 0) return false; const x = site % G.W, y = (site / G.W) | 0, path = findPath(t.x, t.y, x, y, 16000); if (!path || !path.length) return false;
  const end = path[path.length - 1]; if (dist2(end % G.W, (end / G.W) | 0, x, y) > 9) return false; const stay = { vorst: 1, leider: 1, priest: 1 };
  const pairs = shuffle(t.people.filter(p => p.male && isAdult(p) && !isOld(p) && ageOf(p) < RACES[p.race].life * 0.5 && p.spouse && !p.army && !p.trip && !stay[p.job])), grp = [], max = Math.min(16, Math.round(t.people.length * 0.3));
  for (const p of pairs) { if (grp.length >= max - 3) break; const s = S.pById.get(p.spouse); if (!s || s.town !== t.id || s.army || s.trip || stay[s.job]) continue; for (const q of famOf(p, t)) if (!grp.includes(q)) grp.push(q); }
  for (const p of shuffle(t.people.slice())) { if (grp.length >= max) break; if (isAdult(p) && !isOld(p) && !p.spouse && !p.army && !p.trip && !p.prophet && !grp.includes(p) && !stay[p.job]) grp.push(p); }
  if (grp.filter(p => isAdult(p)).length < 5) return false; const lead = grp.filter(p => isAdult(p)).sort((a, b) => b.cha - a.cha)[0], k = { id: S.nid++, realm: R.id, site, x, y, lead: lead.id, town: 0, until: S.time + DAY * 6, from: t.id }; S.treks.push(k); S.kById.set(k.id, k);
  const f = Math.min(t.food * 0.35, grp.length * 4); t.food -= f; k.food = f; const w = Math.min(t.wood * 0.3, 24); t.wood -= w; k.wood = w;
  for (const p of grp) { leaveTown(p); dropGoal(p); p.trek = k.id; const a = findPath(p.x, p.y, t.x, t.y, 1400, 2) || []; p.path = a.concat(path); p.pi = 0; p.g = 'trek'; p.gi = k.id; p.tx = x; p.ty = y; p.tn = 2; p.tries = 0; p.act = A.WALK; p.foe = p.foeA = 0; p.love = 0; life(p, `trok weg uit ${t.name} op zoek naar nieuw land`); }
  addLog('vlag', `${fullName(lead)} leidt ${grp.length} kolonisten uit ${t.name} naar nieuw land`, t.x, t.y, 1, lead.id); return true;
}
function trekThink(p) {
  const k = S.kById.get(p.trek); if (!k || S.time > k.until) { p.trek = 0; p.job = 'nomad'; return thinkNomad(p); }
  if (k.town) { const t = S.tById.get(k.town); if (t) { if (dist2(p.x, p.y, t.x, t.y) < 30) { joinTown(p, t); if (k.lead === p.id && t.leader !== p.id) { const o = S.pById.get(t.leader); if (o && o.job === 'leider') { o.job = ''; o.sched = null; } t.leader = p.id; if (p.job !== 'vorst') p.job = 'leider'; } return; } if (go(p, t.x, t.y, 'trek', k.id, 2, 9000)) return; } p.trek = 0; return; }
  if (!go(p, k.x, k.y, 'trek', k.id, 2, 9000)) p.trek = 0;
}
/* settlers far from home, with a proud leader or a ruler nobody loves, start a country of their own */
function ownLand(p, k, R) { const c = S.tById.get(R.cap), far = c ? dist(c.x, c.y, k.x, k.y) : 60, r = S.pById.get(R.ruler); return R.tn > 2 && chance((0.1 + (far > 48 ? 0.14 : 0) + (has(p, 'ambitie') || has(p, 'zwerf') ? 0.2 : 0) + (r && r.cha < 0.35 ? 0.12 : 0) + (p.faith && R.faith && p.faith !== R.faith ? 0.15 : 0) + (k.feud && k.feud.v < 0 ? 0.5 : 0)) * roomForRealm()); }
function freeLand(t, R, p) { const r = realmOf2(t); if (!r || r === R) return; r.era = R.era; t.era = R.era; r.know = Math.max(ERAS[R.era].k, R.know * 0.85); r.faith = p.faith || R.faith; r.faithT = S.time; addMod(r.id, R.id, 'aanspraak op het oude land', -12, 0.995); const L = addMod(r.id, R.id, 'weggelopen kolonisten', -14); L.known = 1; L.truce = S.time + YEAR * 6; addLog('vlag', `De kolonisten in ${t.name} willen geen heer boven zich: zij noemen hun land ${rN(r)}`, t.x, t.y, BIG(3.6), p.id); }
function trekArrive(p) {
  const k = S.kById.get(p.trek); if (!k) { p.trek = 0; return; } if (k.town) return trekThink(p); if (!isAdult(p)) { p.g = 'trek'; act(p, A.IDLE, 3); return; }
  if (dist2(p.x, p.y, k.x, k.y) > 40) return; const R = S.rById.get(k.realm); if (S.towns.some(t => dist2(t.x, t.y, k.x, k.y) < 300) || G.bld[k.site]) { k.until = 0; p.trek = 0; return; }
  const own = R && R.alive && ownLand(p, k, R), t = foundTown(p, k.x, k.y, own ? 'vrij' : R && R.alive ? R : null); if (own) freeLand(t, R, p); if (k.feud) t.feud = k.feud; k.town = t.id; t.food += k.food; t.wood += k.wood;
}
