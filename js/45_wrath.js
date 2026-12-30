'use strict';
/* The great destroyers: atomic bomb, laser, black hole, sinkhole, locusts, ice age and sandstorm, and what they leave behind for years.
   Everything here is state in S (so it is saved): S.bombs, S.shocks, S.fallout, S.beam, S.holes, S.swarms, S.ice, S.sands. The pictures are in 68_blasts.js.
   For the people in the world the bomb has no name: they speak of the Second Sun. */

Object.assign(CAUSE, { kernbom: 'verdween in het licht van de Tweede Zon', straling: 'bezweek aan de asziekte', laser: 'werd geraakt door de straal uit de hemel', zwartgat: 'verdween in het zwarte gat', zinkgat: 'verdween in de diepte', zand: 'verdween in de zandstorm', kou: 'bezweek aan de kou' });
Object.assign(BLOWS, { kernbom: 'de Tweede Zon', laser: 'de brandende straal', zwartgat: 'het zwarte gat', zinkgat: 'de verzakking', zandstorm: 'de zandstorm' });

/* ------------------------------------------------------------------ the atomic bomb */
POWER.kernbom = (x, y, R) => { const r = byReach(R, [8, 11, 13, 17, 22]), v = tempo(); if (!S.bombs) S.bombs = []; S.bombs.push({ x, y, r, t0: S.time, at: S.time + 2.3 * v }); fx('bombfall', x, y); return 1; };
function detonate(q) {
  const { x, y, r } = q, k = r / 13, i = clampY(y) * G.W + clampX(x), wet = isWater(G.terr[i]) ? 1 : 0, n0 = S.people.length, hit = S.towns.filter(t => dist(t.x + 0.5, t.y + 0.5, x, y) < r * 3.6).sort((a, b) => dist2(a.x, a.y, x, y) - dist2(b.x, b.y, x, y)), names = hit.map(t => t.name), realms = [...new Set(hit.map(t => t.realm))].filter(id => S.rById.has(id)); S.blow = { k: 'kernbom', t: S.time }; fx('nuke', x, y, r, wet);
  const gone = hit.filter(t => dist(t.x + 0.5, t.y + 0.5, x, y) < r), T1 = hit[0]; addLog('vuur', gone.length ? `Een tweede zon gaat op boven ${gone[0].name}. Waar het dorp lag, gaapt een krater` : T1 ? `Een tweede zon gaat op bij ${T1.name}. De muren vallen om als gras` : wet ? 'Een tweede zon gaat op boven het water. De golven koken' : 'Een tweede zon gaat op boven het lege land en laat een krater achter', x, y, BIG(9));
  witness('zegen', x, y, r * 5.5, false); hurt(x, y, r * 1.06, r * 1.06, 0, 'kernbom', { all: 1 }); for (const b of S.buildings.slice()) if (b.type !== 'fire' && dist(b.x + b.w / 2, b.y + b.h / 2, x, y) < r) removeBuilding(b, false); for (const t of gone) if (S.tById.has(t.id)) lostTown(t, x, y);
  dig(x, y, r, Math.min(150, 110 * Math.sqrt(k)), { rim: 0.24 }); if (!S.lava) S.lava = []; disc(x, y, r * 0.42, (j, X, Y, d) => { if (!isWater(G.terr[j]) && !G.bld[j] && chance(1 - d / (r * 0.5))) { if (G.feat[j]) setFeat(j, 0, 0); setTerr(j, T.LAVA); S.lava.push({ i: j, t: S.time + DAY * (0.12 + rnd() * 0.3) }); } });      // the floor of the crater glows for a while
  if (!S.shocks) S.shocks = []; S.shocks.push({ x, y, r, a: r * 0.95, to: r * 3.9, v: 17 / tempo(), run: 0, fire: 0 }); if (!S.fallout) S.fallout = []; const f = { id: S.nid++, x, y, r: r * 2.9, c: r, t0: S.time, until: S.time + YEAR * (6 + rnd() * 3), n0, dead: 0, names, realms, wet }; S.fallout.push(f); if (S.fallout.length > 12) S.fallout.shift();
  later('zwarteas', 0.35, x, y, { id: f.id }); later('telling', 1.1, x, y, { id: f.id }); later('angst', 0.6, x, y, { id: f.id }); later('gedenksteen', 9 + rnd() * 4, x, y, { id: f.id }); for (let z = 1; z < 5; z++) later('hulp', z * 0.9, x, y, { id: f.id });
}
/* the shock wave: a ring that runs outward and throws everything over; s = how strong it still is, 1 at the crater and 0 at the end */
function shockTick(w, dt) {
  const { x, y, r } = w, a = w.a, b = Math.min(w.to, a + w.v * dt), S0 = d => clamp(1 - (d - r) / (w.to - r), 0, 1), s = S0((a + b) / 2); w.a = b;
  batter(x, y, a, b, d => 18 + 240 * Math.pow(S0(d), 1.35), { why: 'kernbom', fire: 0.5 * s, kill: 0.5 + s * 0.6 });
  disc(x, y, b, (i, X, Y, d) => {
    const t = G.terr[i], f = G.feat[i], z = S0(d); if (isWater(t)) { if (chance(0.03)) fx('steam', X + 0.5, Y + 0.5); return; } if (isTree(f)) { if (rnd() < 0.18 + z * 1.1) { if (w.fire < 110 && rnd() < 0.10 + z * 0.25) { ignite(i, true); w.fire++; } else setFeat(i, G.grow[i] > 70 && rnd() < 0.62 ? F.BURNT : F.STUMP, 0); if (chance(0.05)) fx('leaf', X + 0.5, Y + 0.5); } }
    else if (f === F.FLOWER || f === F.BUSH || f === F.REED || f === F.MUSH) { if (rnd() < z * 1.6) setFeat(i, 0, 0); } const sc = z > 0.25 ? 255 * Math.min(1, z * 1.5) * (0.55 + rnd() * 0.45) : z * 400 * rnd(); if (sc > G.scorch[i]) G.scorch[i] = sc; if (z > 0.45 && (t < T.HILL) && !G.bld[i] && !G.road[i] && rnd() < (z - 0.45) * 2.4) setTerr(i, T.ASH);
  }, a); G.dirtyB = true;
  const L = [], B = []; near(x, y, b, false, (p, d) => { if (d >= a * a && !p.held) L.push(p); }); near(x, y, b, true, (q, d) => { if (d >= a * a) B.push(q); });
  for (const p of L) { const z = S0(dist(p.x, p.y, x, y)); p.hp -= p.mhp * 1.75 * Math.pow(z, 1.25) * rrange(0.6, 1.25) * (p.inside ? 0.5 : 1) * (p.hero ? 0.3 : 1); if (p.hp <= 0) { z > 0.55 ? vanish(p, 'kernbom') : die(p, 'kernbom'); continue; } p.mood = Math.max(3, p.mood - 34); if (chance(z * 0.6) && !p.hero) p.sick = Math.max(p.sick, 1.5 + rnd() * 2.5); if (chance(0.5)) life(p, 'zag een tweede zon opgaan'); if (!p.army && !p.trip && w.run < 130 && ageOf(p) > 2) { p.inside = 0; if (runFrom(p, x, y, 16)) w.run++; } }
  for (const q of B) { const z = S0(dist(q.x, q.y, x, y)); if (q.k === 'draak') q.hp -= 700 * z; else if (rnd() < z * 1.5) { killAnimal(q, true); continue; } else scare(q, x, y); if (q.hp <= 0) killAnimal(q); }
}
const falloutOf = q => (S.fallout || []).find(f => f.id === q.id);
/* how strong the fall-out is at a place, 0..1 */
function falloutAt(x, y) { let m = 0; for (const f of S.fallout || []) { const d = dist2(f.x, f.y, x, y); if (d > f.r * f.r || S.time > f.until) continue; const v = (1 - (S.time - f.t0) / (f.until - f.t0)) * (1.15 - Math.sqrt(d) / f.r); if (v > m) m = v; } return clamp(m, 0, 1); }
LATER.zwarteas = q => { const f = falloutOf(q); if (!f) return; const L = S.towns.filter(t => dist2(t.x, t.y, f.x, f.y) < f.r * f.r * 1.2).map(t => t.name).slice(0, 3); addLog('schedel', L.length ? `Zwarte as valt op ${lijst(L)}. Er is geen vogel meer te horen` : 'Zwarte as daalt neer op het lege land. Er is geen vogel meer te horen', f.x, f.y, 2); };
LATER.telling = q => {
  const f = falloutOf(q); if (!f) return; f.dead = Math.max(0, (S.why.kernbom || 0) - (f.why0 || 0)); const [lost, grew] = shakeFaith(f.x, f.y, f.c * 9, 0.4);
  if (f.dead > 1) addLog('ziel', `De Tweede Zon nam ${f.dead} levens${f.names.length ? ' in ' + lijst(f.names.slice(0, 3)) : ''}. Wie nog leeft, trekt weg`, f.x, f.y, BIG(6)); if (lost > 5) addLog('geloof', `Waar was de hemel? ${lost} mensen verliezen hun geloof${grew > 5 ? `, ${grew} anderen bidden harder dan ooit` : ''}`, f.x, f.y, 2);
};
/* the other realms are frightened: wars stop, weapons are put away, and some feel pity */
LATER.angst = q => {
  const f = falloutOf(q); if (!f) return; let told = 0; for (const w of S.wars.slice()) { const a = S.rById.get(w.a), b = S.rById.get(w.b); if (!a || !b) continue; const near1 = [a, b].some(r => f.realms.includes(r.id) || townsOf(r).some(t => dist2(t.x, t.y, f.x, f.y) < 6400)); if (!near1) continue; endWar(w, 0); if (!told++) addLog('duif', `Uit angst voor de hemel leggen ${rN(a)} en ${rN(b)} de wapens neer`, f.x, f.y, BIG(6)); }
  for (const o of S.realms) { if (o.mini || !o.policy) continue; const c = S.tById.get(o.cap); if (!c || dist2(c.x, c.y, f.x, f.y) > 19600) continue; o.policy.rust = Math.max(o.policy.rust || 0, S.time + YEAR * 5); if (o.policy.leger) o.policy.leger = 0; for (const id of f.realms) { const r = S.rById.get(id); if (!r || r === o || r.mini) continue; const L = rel(o.id, r.id); if (L.known) addMod(o.id, r.id, 'medelijden na de Tweede Zon', 14, 0.985); } }
};
/* carts with food from places that can spare it */
LATER.hulp = q => { const f = falloutOf(q); if (!f || HN > 13 || HN < 5) { if (f && HN > 13 && !q.z) later('hulp', (31 - HN) / 24, q.x, q.y, { id: q.id, z: 1 }); return; } const need = S.towns.filter(t => dist2(t.x, t.y, f.x, f.y) < f.r * f.r * 2 && t.people.length > 2 && t.food < t.eat * 3).slice(0, 3); for (const t of need) { let b = null, bd = 8100; for (const o of S.towns) { if (o === t || o.siege || atWar(o.realm, t.realm) || o.food < o.eat * 3 || o.people.length < 8 || G.region[o.y * G.W + o.x] !== G.region[t.y * G.W + t.x] || dist2(o.x, o.y, f.x, f.y) < f.r * f.r * 0.6) continue; const d = dist2(o.x, o.y, t.x, t.y); if (d < bd) { bd = d; b = o; } } if (b) b.cart = { to: t.id, k: 'food', n: Math.floor(Math.min(24, b.food * 0.3)), aid: 1 }; } };
/* years later a stone with the names stands at the edge of the crater */
LATER.gedenksteen = q => {
  const f = falloutOf(q) || { x: q.x, y: q.y, c: 13, dead: 0 }; let t = null, bd = 12100; for (const s of S.towns) { const d = dist2(s.x, s.y, f.x, f.y); if (d < bd && s.people.length > 7) { bd = d; t = s; } } if (!t || !f.dead) return; const a = Math.atan2(t.y - f.y, t.x - f.x), i = nearestTile(f.x + Math.cos(a) * f.c * 1.55, f.y + Math.sin(a) * f.c * 1.55, 7, j => !G.bld[j] && TERR[G.terr[j]].build && G.cost[j] > 0 && !G.road[j]); if (i < 0) return;
  addBuilding('statue', i % G.W, (i / G.W) | 0, t, { done: true }); addLog('graf', `Aan de rand van de krater zet ${t.name} een steen met ${f.dead} ${f.dead === 1 ? 'naam' : 'namen'}`, i % G.W, (i / G.W) | 0, BIG(5)); let n = 0; for (const p of t.people) if (isAdult(p) && !p.army && !p.trip && !p.inside && n < 14 && go(p, clampX(i % G.W + rint(5) - 2), clampY(((i / G.W) | 0) + 1 + rint(3)), 'mourn', 0, 1, 3000)) n++;
};
/* every day in the sick land: illness, dying trees, empty fields, families that leave */
DAILY.push(() => {
  const L = S.fallout; if (!L || !L.length) return; for (let z = L.length - 1; z >= 0; z--) {
    const f = L[z]; if (S.time > f.until) { L.splice(z, 1); addLog('zegen', 'Rond de oude krater groeit weer gras. De eerste vogels komen terug', f.x, f.y, BIG(4)); LATER.bloei({ x: f.x | 0, y: f.y | 0, r: Math.min(30, f.r) }); continue; } const k = 1 - (S.time - f.t0) / (f.until - f.t0), day = (S.time - f.t0) / DAY, S0 = d => k * (1.15 - d / f.r);
    near(f.x, f.y, f.r, false, (p, d) => { if (p.hero || p.held) return; p.mood = Math.max(4, p.mood - 5 * k); if (!p.sick && !(p.bless > S.time) && chance(0.13 * S0(Math.sqrt(d)))) { p.sick = 1.6 + rnd() * 2.2; if (chance(0.25)) life(p, 'werd ziek van de zwarte as'); } }); const dead = []; near(f.x, f.y, f.r, true, (a, d) => { if (a.k !== 'draak' && chance(0.3 * S0(Math.sqrt(d)))) dead.push(a); }); for (const a of dead) killAnimal(a, true);
    for (const b of S.buildings) if (b.type === 'field' && b.prog >= 1) { const d = dist(b.x + 1, b.y + 1, f.x, f.y); if (d < f.r && rnd() < 1.3 * S0(d)) { if (b.st === 2) { const t = S.tById.get(b.town); if (t && t.ripe > 0) t.ripe--; b.st = 1; } b.gr *= 0.25; b.vis = 1; } }
    disc(f.x, f.y, f.r, (i, X, Y, d) => { const t = G.terr[i]; if (isWater(t)) return; const s = S0(d); if (isTree(G.feat[i])) { if (rnd() < 0.10 * s) setFeat(i, F.BURNT, 0); } else if ((G.feat[i] === F.BUSH || G.feat[i] === F.FLOWER) && rnd() < 0.4 * s) setFeat(i, 0, 0); if (d < f.c * 2.1 && t < T.HILL && t !== T.BEACH && !G.bld[i] && !G.road[i] && rnd() < 0.35 * s) setTerr(i, T.ASH); const sc = 190 * s * (0.4 + hash2(X, Y) * 0.8); if (sc > G.scorch[i] && !G.bld[i]) G.scorch[i] = Math.min(255, sc); }); G.dirtyB = true;
    if (day < 9) for (const t of S.towns.slice()) { if (dist2(t.x, t.y, f.x, f.y) > f.r * f.r || t.people.length < 3) continue; const o = S.towns.filter(q => q !== t && dist2(q.x, q.y, f.x, f.y) > f.r * f.r && !q.siege && (q.race === t.race || affinity(q.race, t.race) > 5) && mayVisit(t, q) && G.region[q.y * G.W + q.x] === G.region[t.y * G.W + t.x]).sort((a, b) => dist2(a.x, a.y, t.x, t.y) - dist2(b.x, b.y, t.x, t.y))[0]; if (!o) continue; let n = Math.ceil(t.people.length * 0.09); for (const p of shuffle(t.people.slice())) { if (n <= 0) break; if (!isAdult(p) || p.army || p.trip || p.job === 'vorst' || p.town !== t.id || has(p, 'dapper') && chance(0.6)) continue; for (const q of famOf(p, t)) { moveTo(q, t, o, isAdult(q) ? `vluchtte voor de zwarte as naar ${o.name}` : ''); n--; } } }
  }
});
TICKS.push(dt => {
  const B = S.bombs; if (B) for (let k = B.length - 1; k >= 0; k--) if (S.time >= B[k].at) { const q = B[k]; B.splice(k, 1); const w0 = S.why.kernbom || 0; detonate(q); const f = S.fallout[S.fallout.length - 1]; if (f) f.why0 = w0; }
  const L = S.shocks; if (L) for (let k = L.length - 1; k >= 0; k--) { shockTick(L[k], dt); if (L[k].a >= L[k].to - 0.01) { startle(L[k].x, L[k].y, L[k].to * 1.8, DAY * 0.12, 12); L.splice(k, 1); } }
});
