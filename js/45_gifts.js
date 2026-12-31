'use strict';
/* What stays of the good powers, long after the light has gone: a bed of flowers in the shape of a sun or a heart, a spring that heals, a school after a flash
   of insight, a statue of gold, a rainbow after the rain. And two wonders: an island that rises from the sea, and a comet the whole world talks about.
   State in S: S.beds [{x, y, r, v: shape, t}], S.springs [{x, y, t}], S.bows [{x, y, r, t0, until}], S.comet {t0, until}. The pictures are in 68_blasts.js. */

/* the best open spot near a place where a circle of r tiles is as good as free: [x, y], or null */
function openSpot(x, y, r, far, min = 0.72) {
  const W = G.W, ok = i => !G.bld[i] && !G.road[i] && !isWater(G.terr[i]) && G.terr[i] < T.HILL && !(G.pit && G.pit[i]) && G.feat[i] !== F.GRAVE && !(G.str && G.str[i]); let b = null, bs = -1e9; const n = RING.upto(Math.min(30, far));
  for (let k = 0; k < n; k += k < 40 ? 1 : 3) { const X = (x | 0) + RING.dx[k], Y = (y | 0) + RING.dy[k]; if (X < r + 2 || Y < r + 2 || X > W - r - 3 || Y > G.H - r - 3 || !ok(Y * W + X)) continue; let a = 0, m = 0, tr = 0; disc(X + 0.5, Y + 0.5, r, i => { m++; if (ok(i)) { a++; if (isTree(G.feat[i])) tr++; } }); const q = a / Math.max(1, m); if (q < min) continue; const s = q * 10 - tr / m * 5 - Math.hypot(RING.dx[k], RING.dy[k]) * 0.16; if (s > bs) { bs = s; b = [X, Y]; } } return b;
}
/* u and v run from -1 to 1 over the bed; true = a flower stands there */
const BEDS = {
  zon: (u, v) => { const r = Math.hypot(u, v); return r < 0.36 || (r > 0.52 && r < 1 && Math.cos(Math.atan2(v, u) * 8) > 0.35); },
  hart: (u, v) => { const x = u * 1.22, y = 0.16 - v * 1.2, q = x * x + y * y - 1; return q * q * q - x * x * y * y * y <= 0; },
};
LATER.bloemen = q => {
  const s = openSpot(q.x, q.y, q.r, 16, 0.6); if (!s) return LATER.bloei({ x: q.x, y: q.y, r: q.r }); const [cx, cy] = s; let n = 0;
  disc(cx + 0.5, cy + 0.5, q.r * 1.05, (i, X, Y) => { if (G.bld[i] || G.road[i] || isWater(G.terr[i]) || G.terr[i] >= T.HILL || G.feat[i] === F.GRAVE) return; const on = BEDS[q.vorm]((X - cx) / q.r, (Y - cy) / q.r); if (G.feat[i] && G.feat[i] < F.IRON) setFeat(i, 0, 0); if (!on) return; if (G.terr[i] === T.FOREST) setTerr(i, T.GRASS); G.wear[i] = 0; n++; }); G.dirtyB = true; if (!S.beds) S.beds = []; S.beds.push({ x: cx + 0.5, y: cy + 0.5, r: q.r, v: q.vorm, t: S.time }); if (S.beds.length > 20) S.beds.shift(); fx('ripe', cx + 0.5, cy + 0.5, 1);
  const t = townsIn(cx, cy, 12)[0]; if (n > 9 && t && fresh('bloemen' + t.id, 6)) addLog(q.vorm === 'hart' ? 'hart' : 'bloem', `Bij ${t.name} bloeit een veld in de vorm van een ${q.vorm}. Niemand heeft het gezaaid`, cx, cy, 2);
};
/* a spring wells up where the sick were healed */
LATER.bron = q => {
  const s = openSpot(q.x, q.y, 2, 14, 0.8); if (!s) return; if ((S.springs || []).some(b => dist2(b.x, b.y, s[0], s[1]) < 200)) return; const [cx, cy] = s, t = townsIn(cx, cy, 14)[0]; if (!S.springs) S.springs = [];
  disc(cx + 0.5, cy + 0.5, 1.45, (i, X, Y, d) => { if (G.feat[i]) setFeat(i, 0, 0); if (d < 1.1) { G.elev[i] = Math.max(98, G.elev[i] - 2); setTerr(i, T.LAKE); landShoo(i); } }); disc(cx + 0.5, cy + 0.5, 3.1, i => { if (!isWater(G.terr[i]) && !G.feat[i] && !G.bld[i] && !G.road[i] && G.terr[i] < T.HILL && chance(0.55)) setFeat(i, chance(0.35) ? F.REED : F.FLOWER, 255); }, 1.45); G.dirtyE = true;
  S.springs.push({ x: cx + 0.5, y: cy + 0.5, t: S.time }); if (S.springs.length > 24) S.springs.shift(); fx('splash', cx + 0.5, cy + 0.5); if (t) addLog('zegen', `Bij ${t.name} ontspringt een bron. Wie ervan drinkt, wordt zelden nog ziek`, cx, cy, 2);
};
DAILY.push(() => { const L = S.springs; if (!L || !L.length) return; for (let k = L.length - 1; k >= 0; k--) { const b = L[k]; if (!isWater(G.terr[(b.y | 0) * G.W + (b.x | 0)])) { L.splice(k, 1); continue; } near(b.x, b.y, 15, false, p => { if (p.sick && chance(0.6)) { p.sick = 0; p.hp = Math.max(p.hp, p.mhp * 0.7); life(p, 'dronk uit de bron en werd beter'); } p.imm = Math.max(p.imm, S.time + DAY * 2); p.mood = Math.min(100, p.mood + 1); }); } });
/* a flash of insight becomes a school, or a clever invention */
const INVENT = ['een ploeg die half zo zwaar trekt', 'een molen die ook bij weinig wind draait', 'een kalender die de winter voorspelt', 'een bril van geslepen steen', 'een kraan die drie mannen vervangt', 'een kompas van zeilsteen', 'een put met een emmer aan een wiel', 'een klok die op water loopt', 'een oven die niet rookt', 'een kar met een rem'];
LATER.inval = q => {
  const t = S.tById.get(q.id); if (!t || t.people.length < 5) return; if (t.people.length > 13 && !t.blds.some(b => b.type === 'school') && BT.school && startB(t, 'school')) { addLog('boek', `${t.name} bouwt een school, vol nieuwe gedachten`, t.x, t.y, 2); return; }
  const p = t.people.filter(z => isAdult(z) && !z.army).sort((a, b) => b.know - a.know)[0]; if (!p) return; const v = pick(INVENT); give(t, 'tools', 6); t.fert = Math.max(t.fert, S.time + DAY * 4); p.know += 12; p.mood = Math.min(100, p.mood + 15); life(p, `bedacht ${v}`); fx('idea', p.x, p.y); addLog('boek', `In ${t.name} bedenkt ${fullName(p)} ${v}`, p.x, p.y, 2, p.id);
};
/* the gold from heaven becomes a statue on the square */
LATER.goudbeeld = q => { const t = S.tById.get(q.id); if (!t || t.people.length < 7 || !BT.statue || t.blds.filter(b => b.type === 'statue').length > 1) return; const i = nearestTile(t.x, t.y, 9, (j, X, Y) => dist2(X, Y, t.x, t.y) > 3 && !G.bld[j] && TERR[G.terr[j]].build && G.cost[j] > 0 && G.road[j] !== 3 && !(G.str && G.str[j] > 1 && G.str[j] !== 4)); if (i < 0) return; if (G.feat[i]) setFeat(i, 0, 0); addBuilding('statue', i % G.W, (i / G.W) | 0, t, { done: true }); addLog('beeld', `${t.name} giet een beeld van het goud uit de hemel`, i % G.W, (i / G.W) | 0, 2); };
/* so much bread: a new barn */
{ const f = LATER.overvloed; LATER.overvloed = q => { f(q); const t = S.tById.get(q.id); if (t && t.people.length > 8 && t.food > t.eat * 4 && t.blds.filter(b => b.type === 'store').length < 1 + t.people.length / 30) startB(t, 'store'); }; }

/* ------------------------------------------------------------------ a rainbow, when the sun comes back after rain */
function rainbow(x, y, r) { if (DARK > 0.3 || (S.frost || 0) > 0.6) return; if (!S.bows) S.bows = []; S.bows.push({ x, y, r, t0: S.time, until: S.time + 16 * clamp(tempo(), 1, 12) }); if (S.bows.length > 5) S.bows.shift(); near(x, y, r + 6, false, p => { p.mood = Math.min(100, p.mood + 7); if (!p.inside && !p.path && !p.army && !p.foe && chance(0.35)) { p.act = A.IDLE; p.t = 3 + rnd() * 3; p.g = ''; } }); let c = 0; near(x, y, r + 14, false, p => { if (c > 13 || isAdult(p) || ageOf(p) < 3 || p.inside && chance(0.4) || p.held || p.act === A.SLEEP || p.foe) return; const X = clampX(x + (p.x < x ? -1 : 1) * r + rrange(-1.5, 1.5)), Y = clampY(y + rrange(-0.5, 1.5)); dropGoal(p); p.inside = 0; if (go(p, X, Y, 'boogvoet', 0, 2, 1200)) c++; }); const t = townsIn(x, y, r)[0]; if (t && fresh('regenboog' + t.id, 8)) addLog('zon', `Een regenboog staat boven ${t.name}`, x, y, 1); }
let _wet = 0;
TICKS.push(dt => { const w = S.weather.rain, L = S.bows; if (w > 0.35) _wet = Math.min(20, _wet + dt); else if (w < 0.08 && _wet > 0) { if (_wet > 8 && S.towns.length && chance(0.5)) { const t = S.towns[rint(S.towns.length)]; rainbow(clampX(t.x + rint(13) - 6), clampY(t.y + rint(9) - 4), 9 + rnd() * 5); } _wet = 0; } if (L && L.length && S.time > L[0].until) L.shift(); });

/* ------------------------------------------------------------------ an island rises from the sea in five jolts; a year later it is green */
Object.assign(POWER_INFO, { eiland: { n: 'Eiland', uitleg: 'Een nieuw eiland rijst op uit de zee.', reach: true, nee: ['Kies een plek op zee.'] }, komeet: { n: 'Staartster', uitleg: 'De hele wereld kijkt omhoog en ziet er een teken in.', reach: false } });
POWER_RING.eiland = R => byReach(R, [2.8, 4.6, 7.5, 12, 18]) * 1.1;
const ISLN = ['Nieuwoog', 'Zeerug', 'Vogelwaard', 'Walvisrug', 'Schuimoord', 'Godsoog', 'Zilterland', 'Verrezen Land', 'Meeuwenrust', 'Paarlzand'];
POWER.eiland = (x, y, R) => {
  const i = clampY(y) * G.W + clampX(x); if (!isWater(G.terr[i]) || G.terr[i] > T.SHALLOW) return -1; const r = byReach(R, [2.8, 4.6, 7.5, 12, 18]), used = S.isles || (S.isles = []), n = ISLN.find(z => !used.includes(z)) || 'het Nieuwe Land'; used.push(n);
  for (let z = 0; z < 5; z++) S.pending.push({ k: 'oprijzen', at: S.time + (0.2 + z * 0.75) * tempo(), x, y, r, z }); S.said.eiland = S.time; addLog('land', `Uit zee rijst een eiland op. Vissers noemen het ${n}`, x, y, BIG(9)); later('eilandgroen', 3.2 + rnd(), x, y, { r, n }); startle(x, y, r + 22, 4, 0); return 1;
};
EVENT.oprijzen = q => {
  const left = 5 - q.z, top = SEA_LEVEL + 9 + q.r * 1.9, e = landHeight(q.x, q.y), h = Math.max(4, (top - e) / left); heap(q.x, q.y, q.r * (1.45 - q.z * 0.04), h); fx('rise', q.x, q.y, q.r); for (const b of (S.boats || []).slice()) if (dist(b.x, b.y, q.x, q.y) < q.r * 1.3) { const j = nearestTile(b.x, b.y, 30, k => G.terr[k] === T.SEA || G.terr[k] === T.DEEP); if (j >= 0) { b.x = j % G.W + 0.5; b.y = ((j / G.W) | 0) + 0.5; } }
  if (q.z > 2) softLand(q.x, q.y, q.r * 1.6, 2);
  if (q.z === 4) disc(q.x, q.y, q.r * 1.6, (i, X, Y) => { if (isWater(G.terr[i])) return; let sea = 0; for (let k = 0; k < 8; k++) if (isWater(G.terr[i + DIR8[k][0] + DIR8[k][1] * G.W])) sea++; if (sea && G.terr[i] < T.HILL) setTerr(i, T.BEACH); else if (G.terr[i] !== T.BEACH && chance(0.05)) setFeat(i, F.ROCK, 255); });
};
/* new land gets soft slopes and a round coast; land that belongs to someone keeps its shape */
function softLand(x, y, r, n) {
  const W = G.W, L = []; disc(x, y, r, i => { if (!G.own[i] && !G.bld[i] && !G.road[i] && !(G.pit && G.pit[i])) L.push(i); }); const v = new Float32Array(L.length); for (let z = 0; z < n; z++) { for (let k = 0; k < L.length; k++) { const i = L[k], e = G.elev; v[k] = (e[i] * 4 + (e[i - 1] + e[i + 1] + e[i - W] + e[i + W]) * 2 + e[i - W - 1] + e[i - W + 1] + e[i + W - 1] + e[i + W + 1]) / 16; } for (let k = 0; k < L.length; k++) G.elev[L[k]] = Math.round(v[k]); }
  for (const i of L) { const e = G.elev[i], t = G.terr[i]; if (e > SEA_LEVEL) { if (isWater(t)) { setTerr(i, e < SEA_LEVEL + 5 ? T.BEACH : baseTerr(i)); landShoo(i); } } else if (!isWater(t)) { if (G.feat[i]) setFeat(i, 0, 0); landShoo(i); setTerr(i, T.SHALLOW); } else if (t <= T.SHALLOW) { const s = e < 50 ? T.DEEP : e < 78 ? T.SEA : T.SHALLOW; if (s !== t) setTerr(i, s); } } G.dirtyE = true;
}
LATER.eilandgroen = q => {
  let n = 0; disc(q.x + 0.5, q.y + 0.5, q.r * 1.5, i => { const t = G.terr[i]; if (isWater(t) || G.feat[i] || G.bld[i] || t >= T.HILL && t <= T.PEAK) return; const warm = G.temp[i] > 165; if (t === T.BEACH) { if (warm && chance(0.10)) setFeat(i, F.PALM, 110 + rint(140)); return; } if (chance(0.30)) setFeat(i, warm && chance(0.6) ? F.PALM : wildTree(t, G.temp[i]), 60 + rint(150)); else if (chance(0.25)) setFeat(i, chance(0.5) ? F.FLOWER : F.BUSH, 255); n++; }); if (n < 4) return;
  if (q.r > 4) for (const k of ['konijn', 'meeuw', 'schaap']) try { godAnimal(k, q.x + 0.5, q.y + 0.5, 3); } catch (e) { /* not every world knows every animal */ } addLog('bloem', `Op ${q.n} groeit gras. De eerste vogels broeden er`, q.x, q.y, 2);
};

/* ------------------------------------------------------------------ the comet: S.comet {t0, until}. Everybody sees it, and everybody sees something else in it */
POWER.komeet = (x, y) => {
  if (S.comet && S.time < S.comet.until) return -1; S.comet = { t0: S.time, until: S.time + clamp(40 * tempo(), DAY * 1.6, DAY * 6) }; fx('comet', x, y); addLog('ster', 'Een staartster staat aan de hemel. De hele wereld kijkt omhoog', x, y, BIG(9));
  for (const p of S.people) { if (ageOf(p) < 3) continue; const t = p.town && S.tById.get(p.town); if (p.faith) p.dev = Math.min(100, p.dev + 10); else if (t && t.faith && chance(0.12)) { p.faith = t.faith; p.dev = 35; p.sched = null; life(p, 'begon te geloven toen de staartster verscheen'); } if (!p.inside && !p.path && !p.army && !p.foe && !p.trip && chance(0.6)) { p.act = chance(0.3) ? A.PRAY : A.IDLE; p.t = 2 + rnd() * 5; p.g = ''; } }
  later('teken', 0.5, x, y, {}); later('sterrenkind', 1 + rnd(), x, y, {}); return 1;
};
POWER_INFO.komeet.nee = ['Er staat al een staartster aan de hemel.'];
LATER.teken = () => {
  let told = 0; for (const w of S.wars.slice()) { if (!chance(0.45)) continue; const a = S.rById.get(w.a), b = S.rById.get(w.b); if (!a || !b) continue; endWar(w, 0); if (told++ < 2) addLog('duif', `Onder de staartster leggen ${rN(a)} en ${rN(b)} de wapens neer`, 0, 0, BIG(5)); }
  let n = 0; for (const r of shuffle(S.realms.filter(z => z.alive !== false && !z.mini))) { const c = S.tById.get(r.cap); if (!c) continue; const good = chance(clamp(0.72 - r.aggro * 0.5, 0.2, 0.8)); for (const t of townsOf(r)) { if (good) t.feast = Math.max(t.feast, DN + (HN > 18 ? 1 : 0)); for (const p of t.people) p.mood = clamp(p.mood + (good ? 9 : -6), 5, 100); } if (!good) for (const o of S.realms) { const L = o !== r && !o.mini && relIf(r.id, o.id); if (L && L.known && !L.ally) addMod(r.id, o.id, 'het kwade teken', -7, 0.97); } if (n++ < 3) addLog(good ? 'feest' : 'zwaard', good ? `${RN(r)} ziet in de staartster een belofte en viert feest` : `${RN(r)} leest oorlog in de staartster en scherpt de zwaarden`, c.x, c.y, 2); }
};
/* a child born under the comet: at once a little different, and later perhaps very great */
LATER.sterrenkind = q => {
  const p = S.people.filter(z => z.town && ageOf(z) < 0.6).sort((a, b) => b.born - a.born)[0]; if (!p) { if (!q.z) later('sterrenkind', 0.7, q.x, q.y, { z: 1 }); return; } const t = S.tById.get(p.town); p.star = 1; p.life *= 1.15; p.cha = 1; p.brave = Math.max(p.brave, 0.9); life(p, 'werd geboren onder het licht van de staartster'); addLog('ster', `In ${t.name} is ${fullName(p)} geboren, onder het licht van de staartster`, p.x, p.y, 2, p.id); later('sterrengroot', Math.max(1, RACES[p.race].adult - ageOf(p)) * 4 + 3 + rnd() * 6, p.x, p.y, { id: p.id });
};
LATER.sterrengroot = q => { const p = S.pById.get(q.id); if (!p || p.dead || p.prophet || p.hero) return; if (!isAdult(p)) return later('sterrengroot', 2, p.x, p.y, { id: p.id }); p.skill = 1; p.know += 20; const t = p.town && S.tById.get(p.town); if (chance(0.5)) { godProphet(p); return; } p.hero = 1; p.mhp = Math.max(p.mhp, 160); p.hp = p.mhp; p.title = p.title || 'Kind van de Staartster'; life(p, 'groeide uit tot een held, zoals de sterren al zeiden'); addLog('ster', `${fullName(p)}, geboren onder de staartster, is uitgegroeid tot een held${t ? ' van ' + t.name : ''}`, p.x, p.y, 3, p.id); };
