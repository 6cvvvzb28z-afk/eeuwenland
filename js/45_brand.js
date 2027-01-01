'use strict';
/* Fire in a town. A burning house is not a few burning tiles but a house with a fire in it: it grows, eats the beams, jumps to the next roof in the row and throws sparks with the wind.
   Thatch and half-timber burn well, brick and stone hardly; water, squares, wide streets and gardens stop it. Everybody comes out, the bell wakes the rest, and they make a line from the canal or the well
   and pass buckets from hand to hand; others run with a bucket of their own. A town that lost a whole quarter builds in stone from then on, and at night somebody walks the streets with a lantern.
   b.fire = how hard it burns, 0..1. b.sn = 1: built of stone after a fire. b.nat = until when its roof is wet. t.steen, t.wacht = until when a town builds in stone, keeps a night watch
   S.brand [{id: town (0 = none), b: [ids of burning houses], t0, n0: houses at the start, lost, max, x, y, last, w: tile where buckets are filled, bell, L: [{p: tiles from the water to the fire, who: [ids], b: house, on: how well it runs}]}]
   The pictures are in 69_scars.js */
const WOODY = { store: 0.85, stal: 1, mill: 0.9, market: 0.8, port: 0.6, inn: 0.62, fish: 0.85, smith: 0.4, school: 0.5, barracks: 0.4, hall: 0.22, temple: 0.26, tower: 0.14, shrine: 0, wonder: 0.12, fire: 0, well: 0, statue: 0, mine: 0, field: 0 }, HOUSEK = [1, 1, 0.62, 0.42, 0.34, 0.4];
/* how well a building burns: 0 = not at all, 1 = like straw */
function woodK(b) { const q = WOODY[b.type]; if (q === 0 || b.type !== 'house' && q === undefined) return 0; if (b.sn) return 0.12; const k = (b.type === 'house' ? HOUSEK[b.tier] || 0.4 : q) * (b.prog < 0.6 ? 0.35 : 1); return b.race === RACE_DWARF ? k * 0.32 : k; }
const houseAt = i => { const b = G.bld[i] && S.bById.get(G.bld[i]); return b && woodK(b) > 0 ? b : null; };
{ const f = burnable; burnable = function (i) { const b = G.bld[i] && S.bById.get(G.bld[i]); if (!b || b.type === 'field') return f(i); return b.fire > 0 ? 0 : woodK(b) * 0.26 * (b.nat > S.time ? 0.3 : 1); }; }
{ const f = ignite; ignite = function (i, force) { const r = f(i, force), b = r && houseAt(i); if (b) catchFire(b, force ? 0.2 : 0.12); return r; }; }
function catchFire(b, v) {
  if (b.fire > 0) { b.fire = Math.min(1, b.fire + v * 0.4); return; } if (b.prog < 0.3) v *= 0.5; b.fire = v; const t = S.tById.get(b.town), id = t ? t.id : 0; if (!S.brand) S.brand = []; let q = S.brand.find(z => z.id === id);
  if (!q) S.brand.push(q = { id, b: [], t0: S.time, n0: t ? t.blds.filter(z => z.type === 'house').length : 0, lost: 0, max: 0, x: b.x + b.w / 2, y: b.y + b.h / 2, last: S.time, w: -1, bell: 0, L: [] }); q.b.push(b.id); q.last = S.time;
}
const fireOf = t => t && S.brand && S.brand.find(q => q.id === t.id && q.b.length) || null;

/* ---- the fire itself, twice a second ---- */
let _brT = 0;
TICKS.push(dt => { const B = S.brand; if (!B || !B.length) return; _brT += dt; if (_brT < 0.5) return; const h = Math.min(_brT, 1.5); _brT = 0; const at = new Map(); for (const f of S.fires) at.set(f.y * G.W + f.x, f); for (const q of B) townFire(q, h, at); if (B.some(q => q.end)) S.brand = B.filter(q => !q.end); });
function townFire(q, h, at) {
  const t = S.tById.get(q.id), wet = S.weather.rain + (S.weather.snow || 0) * 0.5, dry = (CN === 1 ? 1.25 : CN === 3 ? 0.6 : 1) * (S.drought > S.time ? 1.25 : 1), live = [], on = new Set(), rain = (S.showers || []).filter(w => w.k !== 'zand' && dist2(w.x, w.y, q.x, q.y) < (w.r + 60) ** 2); let sx = 0, sy = 0;
  for (const id of q.b.slice()) { const b = S.bById.get(id); if (!b || !(b.fire > 0)) continue; burnHouse(b, q, h, at, rain.some(w => dist2(w.x, w.y, b.x + 1, b.y + 1) < w.r * w.r) ? Math.max(wet, 1.4) : wet, dry); if (b.fire > 0 && S.bById.has(id)) { live.push(id); on.add(id); sx += b.x + b.w / 2; sy += b.y + b.h / 2; } }
  for (const id of q.b) if (!on.has(id)) { const b = S.bById.get(id); if (b && b.fire > 0) { live.push(id); on.add(id); sx += b.x; sy += b.y; } } q.b = live; const n = live.length; if (n > q.max) q.max = n;
  if (!n) { q.L = []; if (S.time - q.last > 5) { q.end = 1; fireOver(q, t); } return; } q.last = S.time; q.x = sx / n; q.y = sy / n;
  for (const p of S.people) if (p.inside && on.has(p.inside) && S.bById.get(p.inside).fire > 0.16) outOf(p, S.bById.get(p.inside)); if (t) fightFire(t, q, h);
}
/* out of the burning house, coughing */
function outOf(p, b) { p.inside = 0; p.nap = null; const X = clampX(b.x + b.w / 2), Y = clampY(b.y + b.h + 0.3); if (G.cost[Y * G.W + X]) { p.x = X + 0.2 + rnd() * 0.6; p.y = Y + 0.3; } if (p.army || p.trip) return; dropGoal(p); if (b.fire > 0.6 && !(p.brT > S.time)) { p.hp -= p.mhp * 0.12; if (p.hp <= 0) return die(p, 'brand'); } p.brT = S.time + 60; if (chance(0.08)) life(p, 'ontsnapte uit een brandend huis'); runFrom(p, b.x + b.w / 2, b.y + b.h / 2, 5); }
function burnHouse(b, q, h, at, wet, dry) {
  const k = woodK(b), A = b.w * b.h, W = G.W; b.fire = Math.min(k < 0.2 ? 0.4 : 1, b.fire + h * (0.022 + 0.05 * b.fire) * Math.sqrt(k) * dry * (1 - b.fire * 0.5)) - h * (wet * 0.09 + (k < 0.2 ? 0.016 : 0)); if (b.fire <= 0.03) { b.fire = 0; return; }
  b.hp -= h * (0.35 + 3.5 * b.fire) * (0.2 + 0.8 * k); b.vis = 1; const n = clamp(Math.ceil(b.fire * A), 1, A);
  for (let c = 0; c < n; c++) { const z = (c + b.id) % A, i = (b.y + (z / b.w | 0)) * W + b.x + z % b.w, f = at.get(i); if (f) f.t = Math.max(f.t, 1.6); else if (S.fires.length < 640) { const g = { x: i % W, y: (i / W) | 0, t: 1.6, n: rnd() * 0.5 }; G.burn[i] = 1; S.fires.push(g); at.set(i, g); G.dirtyB = true; } }
  /* sparks fly with the wind and look for thatch and timber, over a street or a canal */
  const wv = windNow(); if (b.fire > 0.5 && rnd() < h * 0.085 * dry * (1 - Math.min(0.9, wet)) * (0.4 + k) * (0.6 + wv)) { const a = windAt() + rrange(-0.95, 0.95) / (1 + 1.3 * wv), d = 2.4 + rnd() * rnd() * (3.5 + 8 * wv), X = clampX(b.x + b.w / 2 + Math.cos(a) * d), Y = clampY(b.y + b.h / 2 + Math.sin(a) * d), j = Y * W + X, z = houseAt(j); fx('vonk', b.x + b.w / 2, b.y + b.h / 2, X + 0.5, Y + 0.5); if (z ? !(z.fire > 0) && rnd() < woodK(z) * (z.nat > S.time ? 0.15 : 0.5) : !G.bld[j] && chance(0.35)) ignite(j); }
  if (b.hp <= 0) { b.fire = 0; q.lost++; fx('instort', b.x + b.w / 2, b.y + b.h / 2, b.w); burnDown(b); }
}

/* ---- the people ---- */
/* where a bucket can be filled: beside a well, a canal, a river, a lake or the sea that is not frozen */
function waterSpot(x, y, r = 24) { const W = G.W, wet = j => isWater(G.terr[j]) && !G.road[j] && !iceAt(j) || G.bld[j] && (S.bById.get(G.bld[j]) || 0).type === 'well'; return nearestTile(x, y, r, i => G.cost[i] > 0 && G.cost[i] < 20 && !G.bld[i] && !G.burn[i] && !isWater(G.terr[i]) && (wet(i + 1) || wet(i - 1) || wet(i + W) || wet(i - W))); }
const besideHouse = b => nearestTile(b.x + b.w / 2, b.y + b.h + 0.4, 4, i => G.cost[i] > 0 && G.cost[i] < 20 && !G.bld[i] && !G.burn[i] && !isWater(G.terr[i]));
const helper = p => aweFree(p) && !p.army && !p.trip && !p.trek && !p.sick && p.job !== 'vorst' && p.g !== 'keten' && p.g !== 'emmer' && p.g !== 'blus' && ageOf(p) > RACES[p.race].adult * 0.8;
function fightFire(t, q, h) {
  const night = HN > 21.5 || HN < 5.5, wait = night ? t.wacht > S.time ? 3 : 9 : 2; if (!q.bell && S.time - q.t0 > wait) { q.bell = 1; fx('klok', t.x + 0.5, t.y + 0.5); let c = 0; for (const p of t.people) if (p.act === A.SLEEP && dist2(p.x, p.y, q.x, q.y) < 900 && !p.army && !p.trip && c++ < 120) { p.inside = 0; dropGoal(p); p.nap = null; p.t = rnd() * 2.5; } }
  if (!q.bell || t.siege && t.people.length < 30) return; q.n = (q.n || 0) - h; if (q.n > 0) return linesWork(t, q, h); q.n = 1.4;
  if (q.w < 0 || G.burn[q.w] || dist2(q.w % G.W, (q.w / G.W) | 0, q.x, q.y) > 700 || !q.w0 || S.time - q.w0 > 20) { q.w = waterSpot(q.x, q.y); q.w0 = S.time; }
  const L = []; for (const p of t.people) if (helper(p)) { const d = dist2(p.x, p.y, q.x, q.y); if (d < 1100) L.push([d, p]); } L.sort((a, b) => a[0] - b[0]); let free = L.map(z => z[1]);
  /* the house that can still be saved comes first; a house that is lost already is left to burn */
  const H = q.b.map(id => S.bById.get(id)).filter(Boolean).sort((a, b) => (a.fire > 0.75 ? 2 : 0) + a.fire - (b.fire > 0.75 ? 2 : 0) - b.fire), want = q.w < 0 ? 0 : clamp(Math.floor((t.people.length - 14) / 30), 0, 3);
  q.L = q.L.filter(l => { const b = S.bById.get(l.b); if (b && b.fire > 0) return true; const z = H.find(z => !q.L.some(m => m !== l && m.b === z.id) && dist2(z.x, z.y, l.p[l.p.length - 1] % G.W, (l.p[l.p.length - 1] / G.W) | 0) < 20); if (!z) return false; l.b = z.id; return true; });
  while (q.L.length < want && free.length > 5) { const b = H.find(z => !q.L.some(l => l.b === z.id)); if (!b) break; const e = besideHouse(b); if (e < 0) break; const P = findPath(q.w % G.W, (q.w / G.W) | 0, e % G.W, (e / G.W) | 0, 1600, 0); if (!P || P.length > 34) break; let T1 = [q.w, ...P]; if (T1.length > 15) T1 = T1.filter((z, k) => k % 2 === 0 || k === T1.length - 1); q.L.push({ p: T1, who: T1.map(() => 0), b: b.id, on: 0 }); if (q.L.length === 1 && T1.length > 4 && !q.told) { q.told = 1; addLog('golf', `In ${t.name} gaan emmers water van hand tot hand naar het vuur`, b.x, b.y, 1.6); } }
  for (const l of q.L) for (let k = 0; k < l.p.length; k++) { const p = l.who[k] && S.pById.get(l.who[k]); if (p && p.g === 'keten' && !p.dead && p.gi === l.p[k]) continue; l.who[k] = 0; if (!free.length) continue; const x = l.p[k] % G.W, y = (l.p[k] / G.W) | 0; let bi = -1, bd = 1e9; for (let z = 0; z < free.length && z < 50; z++) { const d = dist2(free[z].x, free[z].y, x, y); if (d < bd) { bd = d; bi = z; } } const s = free[bi]; free.splice(bi, 1); dropGoal(s); s.inside = 0; s.nap = null; if (bd < 0.7) { s.g = 'keten'; s.gi = l.p[k]; GOALS.keten.at(s); l.who[k] = s.id; } else if (go(s, x, y, 'keten', l.p[k], 0, 900)) l.who[k] = s.id; }
  /* the others run with a bucket of their own, and some can only watch */
  let run = 0; for (const p of t.people) if (p.g === 'emmer' || p.g === 'blus') run++; const most = q.most = q.w < 0 ? 0 : clamp(3 + q.b.length * 3, 5, 30); for (const p of free) { if (run >= most) break; if (runner(p, q)) run++; } q.run = run; let see = 0; for (const p of free) if (see < 14 && p.g !== 'emmer' && p.g !== 'kijkop' && chance(0.12) && dist2(p.x, p.y, q.x, q.y) < 300) { see++; awe(p, 'staar', rnd(), { x: q.x, y: q.y, d: 9, b: 1 }); }
  linesWork(t, q, h);
}
function runner(p, q) { if (q.w < 0) return false; const a = q.w % G.W, c = (q.w / G.W) | 0; dropGoal(p); p.inside = 0; p.nap = null; return go(p, clampX(a + rint(3) - 1), clampY(c + rint(3) - 1), 'emmer', q.id, 1.6, 900); }
/* a line works when nearly every place is taken; its water also keeps the neighbours' roofs wet */
function linesWork(t, q, h) { for (const l of q.L) { let n = 0; for (let k = 0; k < l.p.length; k++) { const p = l.who[k] && S.pById.get(l.who[k]); if (p && p.g === 'keten' && !p.path && p.gi === l.p[k]) n++; } const u = n / l.p.length; l.on = u > 0.7 ? u : 0; const b = S.bById.get(l.b); if (l.on && b) wetHouse(b, h * 0.052 * u, 1); } }
function wetHouse(b, v, round) { if (b.fire > 0) b.fire = Math.max(0, b.fire - v); b.nat = S.time + 14; if (round && chance(0.25)) for (const [u, w] of [[-1, 0], [b.w, 0], [0, -1], [0, b.h]]) { const z = houseAt((b.y + w) * G.W + b.x + u); if (z) z.nat = S.time + 14; } if (chance(0.3)) fx('splash', b.x + rnd() * b.w, b.y + b.h * 0.7); }
Object.assign(DOING, { keten: ['rent naar de rij met emmers', 'geeft emmers water door'], emmer: ['haalt water voor de brand', 'schept een emmer vol'], blus: ['rent met een emmer water naar het vuur', 'gooit water op het vuur'], ronde: ['loopt met lantaarn en ratel door de straten', 'roept het uur om'] }); Object.assign(OWNTIME, { keten: 1, emmer: 1, blus: 1, ronde: 1 });
Object.assign(GOALS, {
  keten: { at(p) { const t = S.tById.get(p.town), q = fireOf(t), l = q && q.L.find(z => z.p.includes(p.gi)); if (l) { const k = l.p.indexOf(p.gi), j = l.p[Math.min(l.p.length - 1, k + 1)]; p.dir = j % G.W >= p.x ? 1 : -1; } act(p, A.LOAD, 2.2); }, end(p) { const q = fireOf(S.tById.get(p.town)); if (q && q.L.some(l => l.who[l.p.indexOf(p.gi)] === p.id)) { p.g = 'keten'; GOALS.keten.at(p); return; } p.mood = Math.min(100, p.mood + 4); if (chance(0.03)) life(p, 'stond in de rij die de brand bluste'); } },
  emmer: { at(p) { act(p, A.LOAD, 0.8); }, end(p) { const q = fireOf(S.tById.get(p.town)); if (!q) return; let b = null, bs = 1e9; for (const id of q.b) { const z = S.bById.get(id); if (!z) continue; const s = dist2(z.x, z.y, p.x, p.y) * (z.fire > 0.8 ? 2.4 : 1); if (s < bs) { bs = s; b = z; } } const e = b ? besideHouse(b) : -1; if (e >= 0) go(p, e % G.W, (e / G.W) | 0, 'blus', b.id, 1.2, 900); } },
  blus: { at(p) { const b = S.bById.get(p.gi); if (b) p.dir = b.x + b.w / 2 >= p.x ? 1 : -1; act(p, A.LOAD, 0.5); }, end(p) { const b = S.bById.get(p.gi), q = fireOf(S.tById.get(p.town)); if (b && b.fire > 0) wetHouse(b, 0.055); fx('splash', b ? b.x + b.w / 2 : p.x, b ? b.y + b.h * 0.6 : p.y); for (const f of S.fires) if (!G.bld[f.y * G.W + f.x] && dist2(f.x, f.y, p.x, p.y) < 5) f.t -= 5; if (q && !p.sick && !(q.run > q.most + 6)) runner(p, q); } },
  ronde: { at(p) { act(p, A.TALK, 1.6); }, end(p) { if (HN < 4.6 || HN > 21) nightWalk(p, p.gi - 1); } },
});
/* nobody goes back into a burning house */
{ const f = goHome; goHome = function (p, t, g) { const b = p.home && S.brand && S.brand.length && S.bById.get(p.home); return b && b.fire > 0 ? false : f(p, t, g); }; }
{ const f = douse; douse = function (p, t) { const q = fireOf(t); if (!q) return f(p, t); if (!q.bell || !(q.run < q.most) || !helper(p) || dist2(p.x, p.y, q.x, q.y) > 1100) return false; if (!runner(p, q)) return false; q.run++; return true; }; }

/* ---- afterwards ---- */
function fireOver(q, t) {
  if (!t) return; const n = q.lost, big = n >= 9 || n >= 5 && n > q.n0 * 0.2; if (big) { t.steen = S.time + YEAR * 60; later('steenwet', 1.2 + rnd(), t.x, t.y, { id: t.id }); addLog('vuur', `De Grote Brand van ${t.name}: ${n} gebouwen liggen in de as`, q.x, q.y, BIG(6)); for (const p of t.people) if (chance(0.1)) life(p, `zag de Grote Brand van ${t.name}`); }
  else if (n > 0 && S.time - q.t0 > 8) addLog('vuur', `${t.name} blust de brand. ${n === 1 ? 'Eén gebouw is' : n + ' gebouwen zijn'} verloren`, q.x, q.y, 1.5); else if (!n && S.time - q.t0 > 14 && fresh('geblust' + t.id, 2)) addLog('golf', `${t.name} blust een brand voordat er een dak instort`, q.x, q.y, 1);
}
LATER.steenwet = q => { const t = S.tById.get(q.id); if (!t) return; t.wacht = S.time + YEAR * 60; if (t.race === RACE_HUMAN || t.race === RACE_DWARF) addLog('huis', `Na de brand mag er in ${t.name} alleen nog in steen gebouwd worden`, t.x, t.y, BIG(3)); else addLog('huis', `Na de brand houdt ${t.name} de daken ver uit elkaar en staat er overal een ton met water`, t.x, t.y, BIG(3)); };
/* new houses in stone: less wood, more stone. The old ones get a stone front one by one, when there is stone to spare */
{ const f = startB; startB = function (t, type, o) { const b = f(t, type, o); if (b && t.steen > S.time && type === 'house' && b.tier >= 2) { b.sn = 1; const w = Math.floor((b.need.wood || 0) * 0.5); if (w) { b.need.wood -= w; b.need.stone = (b.need.stone || 0) + w; } } return b; }; }
DAILY.push(() => {
  for (const t of S.towns) {
    if (t.steen > S.time && t.stone > 70 && !fireOf(t)) { const L = t.blds.filter(b => b.type === 'house' && !b.sn && b.tier >= 2 && b.prog >= 1); if (L.length > t.blds.length * 0.15) { const b = pick(L); b.sn = 1; b.vis = 1; t.stone -= 8; G.dirtyB = true; } }
    if (t.people.length > 39 && !t.siege && rnd() < t.people.length * CANDLE * (CN === 1 ? 1.6 : CN === 3 ? 0.7 : 1) * (S.drought > S.time ? 1.5 : 1)) later('kaars', rnd() * 0.95, t.x, t.y, { id: t.id });
    if (t.wacht > S.time && t.people.length > 24 && !t.siege) later('nachtwacht', 0.9, t.x, t.y, { id: t.id });
  }
});
/* now and then a candle falls over: in the whole world once in a few years, and nearly always the neighbours are in time */
LATER.kaars = q => { const t = S.tById.get(q.id); if (!t || S.weather.rain > 0.3 || fireOf(t)) return; const L = t.blds.filter(b => b.prog >= 1 && woodK(b) > 0.3 && (b.type === 'house' || b.type === 'inn' || b.type === 'smith' || b.type === 'store')), b = L.length ? pick(L) : null; if (!b) return; ignite((b.y + b.h - 1) * G.W + b.x + (b.w >> 1), true); if (b.fire > 0) addLog('vuur', `In ${t.name} valt een kaars om, en ${deB(b)} vat vlam`, b.x, b.y, 1.4); };
LATER.nachtwacht = q => { const t = S.tById.get(q.id); if (!t || HN > 5 && HN < 20) return; const p = t.people.find(z => isAdult(z) && z.job !== 'vorst' && helper(z) && hash2(z.id, DN) < 0.2); if (p) { p.inside = 0; dropGoal(p); p.nap = null; nightWalk(p, 9); } };
const CANDLE = 0.00005;          /* the chance per inhabitant per day */
function nightWalk(p, n) { const t = S.tById.get(p.town); if (!t || n <= 0) return; const a = rnd() * 6.283, d = 4 + rnd() * 11, i = nearestTile(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, 6, j => G.road[j] > 0 && G.cost[j] > 0); if (i >= 0) go(p, i % G.W, (i / G.W) | 0, 'ronde', n, 0, 1200); }
