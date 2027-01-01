'use strict';
/* What becomes of a town that has fallen into other hands. The winners use what is there: whoever stays keeps his house, families of the winners move into the empty ones, a new lord sits in the hall,
   and over the years one building after another is renewed in the way of the new people. A part of the old town stays for ever. Only great hate burns a village down, and after some years somebody builds on the ruins again.
   t.past: {was people before, r and n the realm before (number, name), by the realm that took it, t since when, k 'mild' | 'hard' | 'thuis' (it came home), n0 people then, next = the next building, set = the next settlers, b renewed so far, end = the town has become theirs}
   S.burnt: villages that were burnt down or left behind {id, n name, race, r their realm, by the realm that burnt it (0 = left behind), x, y, t, str: their streets [tile, kind, ...], go: settlers are on their way since, her: the village that stands there now}
   t.brand: the realm that is burning this village down right now */

const FELLHOW = { storm: 0.16, bres: 0.16, ladder: 0.12, toren: 0.14, honger: 0, verraad: -0.1, opstand: -0.3, overgave: -0.34 };
/* how much hate the winners carry into the town, about 0 to 1.2: their nature, what lies between the two realms, faith, their own dead, earlier wars, their ruler, and how the town fell */
function hateOf(t, old, R, w, how) {
  const L = old && relIf(R.id, old.id), k = S.pById.get(R.ruler), fa = S.fById.get(R.faith), fb = S.fById.get(t.faith), tr = (q, v) => k && has(k, q) ? v : 0; let h = -0.02 - affinity(R.race, t.race) / 110; if (L) h += clamp(-L.v, -30, 90) / 330;
  if (fa && fb && fa !== fb) h += (0.05 + Math.max(0, -fa.ten.open) * 0.1 + Math.max(0, fa.ten.strijd) * 0.06) * (w && /geloof/.test(w.why) ? 2 : 1);
  if (w) h += Math.min(0.22, (w.a === R.id ? w.la : w.lb) / Math.max(14, R.pop) * 0.9);
  if (old) h += Math.min(0.15, S.oldWars.filter(q => S.time - q.to < YEAR * 45 && (q.ai === R.id && q.bi === old.id || q.ai === old.id && q.bi === R.id)).length * 0.05);
  h += (FELLHOW[how] === undefined ? 0.1 : FELLHOW[how]) + tr('wreed', 0.17) + tr('drift', 0.08) - tr('vrede', 0.17) - tr('wijs', 0.09) - tr('teer', 0.07) + [0, -0.03, 0, 0.07, -0.2][R.race];
  return (w && /opstand|afscheiding|burger/.test(w.why) ? h * 0.55 : h) - (pol(R, 'spaar') ? 0.5 : 0);
}
const manyOf = race => RACES[race].many.toLowerCase(), isTown = t => t.people.length >= 70 || t.size > 0;

const pastOf = (t, old, R, k) => ({ was: t.race, r: old ? old.id : 0, n: old ? rN(old) : '', by: R.id, t: S.time, k, n0: t.people.length, next: S.time + YEAR * (0.8 + rnd()), set: S.time + YEAR * (0.3 + rnd() * 0.5), b: 0 });

/* called by capture (36_realm.js) when the town has just changed hands */
function aftermath(t, old, R, a, w, how) {
  const P = t.past, home = t.orig === R.id || !!P && P.r === R.id && P.k !== 'thuis' && !P.end; if (home) return comeHome(t, R);
  const h = hateOf(t, old, R, w, how) + (rnd() + rnd() - 1) * 0.28, big = isTown(t); if (h > 0.88 && !big && a) return burnTown(t, old, R);
  const hard = h > 0.5, L = old && old.alive ? relIf(old.id, R.id) : null; t.past = pastOf(t, old, R, hard ? 'hard' : 'mild');
  // a new lord in the hall
  let lord = null; for (const p of t.people) if (p.race === R.race && p.job === 'soldaat' && isAdult(p) && !p.army && (!lord || p.cha > lord.cha)) lord = p; if (lord && t.id !== R.cap) { t.leader = lord.id; lord.job = 'leider'; lord.sched = null; life(lord, `werd heer van ${t.name}`); }
  const F = fleeTown(t, old, clamp(hard ? 0.2 + (h - 0.5) * 0.5 : 0.02 + h * 0.16, 0.02, 0.45), R), to = F.to ? `vluchten naar ${F.to.name}` : 'vluchten de wildernis in';
  if (!hard) {
    for (const p of t.people) p.mood = Math.max(10, p.mood - 8); if (L) addMod(old.id, R.id, `genade voor ${t.name}`, 6, 0.99);
    t.loyal = Math.min(75, t.loyal + 10); addLog('hand', `${RN(R)} spaart de mensen van ${t.name}: wie blijft, houdt huis en land`, t.x, t.y, 2);
  } else {
    /* part of the town burns, a large town never as a whole */
    const H = shuffle(t.blds.filter(b => b.type === 'house' && b.prog >= 1 && heartFar(t, b) > 3)), m = Math.min(H.length * 0.25, 1 + H.length * (h > 0.78 ? 0.2 : 0.07)) | 0; S.blow = { k: 'oorlog', t: S.time }; for (const b of H.slice(0, m)) { const i = b.y * G.W + b.x; ignite(i); ignite(i + G.W + 1); }
    for (const p of t.people) p.mood = Math.max(5, p.mood - 26); t.loyal = Math.max(8, t.loyal - 12); if (L) addMod(old.id, R.id, `de plundering van ${t.name}`, -14, 0.985);
    addLog('vuur', F.n > 2 ? `Soldaten plunderen ${t.name}. ${F.n} mensen ${to}` : `Soldaten plunderen ${t.name}`, t.x, t.y, 2);
  }
  if (R.faith && t.faith && R.faith !== t.faith) { const f = S.fById.get(R.faith), b = doneB(t, 'temple'); if (f && b && (hard && f.ten.open < 0.2 || w && /geloof/.test(w.why))) { b.faith = f.id; b.vis = 1; for (const p of t.people) sway(p, f.id, 0.25); addLog('geloof', `In de tempel van ${t.name} klinkt voortaan de naam van ${f.god}`, b.x, b.y, 2); } }
}
const heartFar = (t, b) => dist(b.x + b.w / 2, b.y + b.h / 2, t.x, t.y);

/* the town belongs to its own people again */
function comeHome(t, R) {
  const P = t.past; for (const p of t.people) p.mood = Math.min(100, p.mood + 20); t.loyal = Math.max(t.loyal, 74); t.captured = 0; t.feast = Math.max(t.feast, DN); t.orig = R.id;
  if (P) { P.k = 'thuis'; P.by = R.id; P.t = S.time; P.next = S.time + YEAR * (0.6 + rnd()); P.end = 0; if (!t.blds.some(b => alien(t, b, t.race))) t.past = null; } addLog('feest', `In ${t.name} zingen ze op het plein: ze horen weer bij ${rN(R)}`, t.x, t.y, 2);
}

/* families that do not want to live under the new lord take to the road: to a town of their own people, or into the wild. share 0..1 */
function fleeTown(t, old, share, R) {
  const out = [], seen = new Set(), goal = share >= 1 ? 1e9 : Math.round(t.people.length * share); if (goal < 1) return { n: 0, to: null }; const i0 = t.y * G.W + t.x, own = q => old && q.realm === old.id ? 0 : 60;
  for (const p of shuffle(t.people.filter(p => isAdult(p) && !p.army && !p.held && p.race === t.race && p.id !== t.leader))) { if (out.length >= goal) break; for (const q of famOf(p, t)) if (!seen.has(q)) { seen.add(q); out.push(q); } } if (share >= 1) for (const p of t.people) if (!seen.has(p) && !p.army && !p.held) out.push(p); if (!out.length) return { n: 0, to: null };
  let to = null, path = null; for (const q of S.towns.filter(q => q !== t && q.realm !== R.id && q.race === t.race && !q.siege && !q.brand && !(t.noway[q.id] > S.time) && G.region[q.y * G.W + q.x] === G.region[i0] && dist2(q.x, q.y, t.x, t.y) < 14400).sort((p, q) => own(p) + dist(p.x, p.y, t.x, t.y) - own(q) - dist(q.x, q.y, t.x, t.y)).slice(0, 3)) { path = routeOf(t, q); if (path && path.length) { to = q; break; } }
  let k = null; if (to) { k = { id: S.nid++, realm: to.realm, site: to.y * G.W + to.x, x: to.x, y: to.y, lead: 0, town: to.id, until: S.time + DAY * (3 + path.length / 22), from: t.id, vlucht: t.name }; S.treks.push(k); S.kById.set(k.id, k); }
  const bread = Math.min(3, Math.floor(t.food * 0.3 / out.length / 0.34)); t.food -= bread * 0.34 * out.length; const life1 = `vluchtte uit ${t.name}`;
  for (const p of out) {
    leaveTown(p); dropGoal(p); p.trip = null; p.foe = p.foeA = p.love = 0; p.mood = Math.max(5, p.mood - 20); p.pack = Math.max(p.pack || 0, bread); life(p, life1); p.cn = 0; p.ck = ''; if (isAdult(p) && !isOld(p) && t.food > 4) { t.food -= 2; p.cn = 2; p.ck = 'food'; }      /* with what they can carry */
    if (!k) { p.wait = S.time + DAY * (0.5 + rnd()); runFrom(p, t.x, t.y, 14); continue; }
    p.trek = k.id; const l = findPath(p.x, p.y, t.x, t.y, 1400, 2) || []; p.path = l.concat(path); p.pi = 0; p.g = 'trek'; p.gi = k.id; p.tx = to.x; p.ty = to.y; p.tn = 2; p.tries = 0; p.act = A.WALK;
  }
  if (share >= 1) for (const p of t.people.slice()) if (p.army || p.held) { t.people.splice(t.people.indexOf(p), 1); p.home = 0; p.town = to && p.army ? to.id : 0; if (p.town) to.people.push(p); }      /* its soldiers in the field have no home any more */
  return { n: out.length, to };
}

/* the place is remembered, with its streets; after so many years somebody may build there again */
function ruinOf(t, old, by, years) {
  const str = []; for (const i of t.pl && t.pl.str || []) if (G.str[i] && G.str[i] < 5 && str.length < 700) str.push(i, G.str[i]); if (!S.burnt) S.burnt = [];
  const q = { id: S.nid++, n: t.name, race: t.race, r: old ? old.id : 0, by, x: t.x, y: t.y, t: S.time, str }; S.burnt.push(q); if (S.burnt.length > 16) S.burnt.shift(); later('herbouw', DAYS_PER_YEAR * years, t.x, t.y, { id: q.id, z: 0 }); return q;
}
/* a village that was simply left behind is not forgotten either. Where a bomb fell the crater has its own story (45_wrath2.js) */
{ const f = dropTown; dropTown = function (t) { if (!t.brand && S.time - t.founded > YEAR * 5 && t.blds.filter(b => b.type === 'house').length > 3 && !(S.scars || []).some(s => dist2(s.x, s.y, t.x, t.y) < s.c * s.c * 4)) ruinOf(t, S.rById.get(t.realm), 0, 5 + rnd() * 6); f(t); }; }
/* great hate: the village goes up in flames. Everybody flees; the fire runs through the streets in a few waves */
function burnTown(t, old, R) {
  const n = t.people.length, F = fleeTown(t, old, 1, R); ruinOf(t, old, R.id, 3 + rnd() * 3); if (!S.razed) S.razed = []; S.razed.push({ name: t.name, race: t.race, x: t.x, y: t.y, t: S.time, era: t.era, know: old ? old.know * 0.9 : 0, faith: t.faith }); if (S.razed.length > 12) S.razed.shift();
  t.brand = R.id; t.siege = 0; S.blow = { k: 'oorlog', t: S.time }; later('dorpsbrand', 0.01, t.x, t.y, { id: t.id, z: 0 });
  /* the whole world hears about it */
  const why = `het platbranden van ${t.name}`; if (old && old.alive) addMod(old.id, R.id, why, -42, 0.994); for (const o of S.realms) { if (o === R || o === old || o.mini || !o.alive) continue; const L = relIf(o.id, R.id); if (L && L.known) addMod(o.id, R.id, why, (o.race === t.race ? -18 : -8) * (o.race === RACE_ORC ? 0.3 : 1), 0.98); }
  addLog('vuur', `${RN(R)} steekt ${t.name} in brand. ${F.n || n} mensen ${F.to ? `vluchten naar ${F.to.name}` : 'vluchten de wildernis in'}`, t.x, t.y, BIG(5));
}
LATER.dorpsbrand = q => {
  const t = S.tById.get(q.id); if (!t || !t.brand) return; const L = t.blds.filter(b => b.type !== 'fire'), H = L.filter(b => b.type !== 'field');
  for (const b of H) if (b.lit) { fx('dust', b.x + b.w / 2, b.y + b.h / 2); removeBuilding(b, true, true); } else if (b.hp < 45) burnDown(b);
  const rest = shuffle(H.filter(b => !b.lit && t.blds.includes(b))), m = Math.ceil(L.length * 0.24); for (const b of rest.slice(0, m)) { b.lit = 1; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) ignite((b.y + y) * G.W + b.x + x, true); } for (const b of L) if (b.type === 'field' && chance(0.3)) ignite(b.y * G.W + b.x, true);
  if (rest.length || q.z < 1) return later('dorpsbrand', 0.11 + rnd() * 0.04, q.x, q.y, { id: q.id, z: q.z + 1 }); if (H.some(b => t.blds.includes(b))) return later('dorpsbrand', 0.13, q.x, q.y, { id: q.id, z: q.z + 1 }); dropTown(t);
};
{ const f = townDay; townDay = function (t) { if (!t.brand) return f(t); t.day = DN; if (!(S.later || []).some(q => q.k === 'dorpsbrand' && q.id === t.id)) dropTown(t); }; }
{ const f = burnDown; burnDown = function (b) { const t = S.tById.get(b.town); if (!t || !t.brand) return f(b); fx('dust', b.x + b.w / 2, b.y + b.h / 2); removeBuilding(b, true, true); }; }

/* ------------------------------------------------------------------ years later somebody builds on the ruins: the old people if they live near, otherwise whoever dares */
const burntAt = (x, y) => (S.burnt || []).find(q => !q.her && dist2(q.x, q.y, x, y) < 10);
LATER.herbouw = q => {
  const s = (S.burnt || []).find(z => z.id === q.id); if (!s || s.her || q.z > 11) return; const again = () => later('herbouw', DAYS_PER_YEAR * (1.5 + rnd() * 2), q.x, q.y, { id: q.id, z: q.z + 1 }), i = s.y * G.W + s.x; if (S.towns.some(t => dist2(t.x, t.y, s.x, s.y) < 400) || (S.fallout || []).some(f => S.time < f.until && dist2(f.x, f.y, s.x, s.y) < f.r * f.r)) return again();
  const own = t => t.race === s.race ? t.realm === s.r ? 0 : 25 : t.realm === s.by ? 45 : 80, L = S.towns.filter(t => t.people.length > (q.z > 4 ? 20 : 26) && !t.siege && !t.brand && dist2(t.x, t.y, s.x, s.y) < 11000 && G.region[t.y * G.W + t.x] === G.region[i] && (q.z > 1 || t.race === s.race)).sort((a, b) => own(a) + dist(a.x, a.y, s.x, s.y) - own(b) - dist(b.x, b.y, s.x, s.y));
  for (const t of L.slice(0, 3)) {
    const R = realmOf2(t); if (!R || R.mini || R.war) continue; let b = -1, bs = 0; for (let k = 0; k < 24; k++) { const X = s.x + RING.dx[k], Y = s.y + RING.dy[k]; if (k > 8 && b >= 0 || !inb(X, Y)) break; const v = siteScore(t.race, X, Y) - k * 0.5 + (G.own[Y * G.W + X] ? 60 : 0); if (v > bs) { bs = v; b = Y * G.W + X; } } if (b < 0) continue;
    const f = findTownSite; let ok = false; findTownSite = () => b; try { ok = sendSettlers(R, t); } finally { findTownSite = f; } if (!ok) continue; const kin = t.race === s.race; s.go = S.time;
    if (kin) { if (!S.razed) S.razed = []; S.razed.push({ name: s.n, laat: 1, race: t.race, x: b % G.W, y: (b / G.W) | 0, t: S.time, era: t.era, know: R.know, faith: R.faith }); } addLog('vlag', kin ? `Uit ${t.name} trekken mensen naar de resten van ${s.n}. Ze bouwen het weer op` : `${cap1(manyOf(t.race))} uit ${t.name} zoeken een plek tussen de resten van ${s.n}`, s.x, s.y, 2); return again();
  }
  again();
};
{ const f = foundTown; foundTown = function (p, x, y, realm) {
  const q = burntAt(x, y), t = f(p, x, y, realm); if (!q || !t) return t; q.her = t.id; t.stone += 16; t.wood += 6;                                                  /* the stones and the streets of the old village are still there */
  if (t.pl && t.pl.str) for (let k = 0; k < q.str.length; k += 2) { const i = q.str[k]; if (G.str[i] || G.bld[i] || !G.cost[i] || G.own[i] && G.own[i] !== t.id || q.str[k + 1] > 3 || isWater(G.terr[i])) continue; G.str[i] = q.str[k + 1]; addStr(t.pl, i); calcCost(i); }
  if (t.race !== q.race) addLog('huis', `Op de ${q.by ? 'as' : 'resten'} van ${q.n} bouwen ${manyOf(t.race)} hun eigen dorp: ${t.name}`, x, y, 2); return t;
}; }

/* ------------------------------------------------------------------ once a day: life goes on under the new lord */
/* a building in the style of another people. One in four is never touched: the old town stays visible */
const NEVERNEW = { fire: 1, field: 1, well: 1, statue: 1, shrine: 1, wonder: 1, port: 1, pakhuis: 1, vismarkt: 1, helling: 1 }, alien = (t, b, race) => b.race !== race && !NEVERNEW[b.type], keepsake = b => b.type !== 'hall' && (hash2(b.id, 71) < 0.26 || typeof inWijk === 'function' && inWijk(b));
const newShare = (t, race) => { let n = 0; for (const p of t.people) if (p.race === race) n++; return n / Math.max(1, t.people.length); };
DAILY.push(() => { for (const t of S.towns.slice()) if (t.past && !t.brand && t.people.length) townShift(t, t.past); });
function townShift(t, P) {
  const R = realmOf2(t); if (!R || R.mini || t.siege) return; if (P.by !== R.id) { if (t.orig === R.id || P.r === R.id || R.race === t.race) { P.k = 'thuis'; P.end = 0; } P.by = R.id; } const race = P.k === 'thuis' ? t.race : R.race, same = race === P.was && P.k !== 'thuis', sh = newShare(t, race);
  if (P.k !== 'thuis' && S.time > P.set) { P.set = S.time + YEAR * (P.end ? 6 : 0.7 + rnd() * 0.9); settleIn(t, R, P, sh); } if (same) { if (!P.end && S.time - P.t > YEAR * 12) P.end = S.time; return; }
  if (S.time > P.next) { const slow = 1.5 / (0.3 + sh * 2.2 + t.people.length / 65) * (P.end ? 2.5 : P.k === 'mild' ? 1.2 : 1); const k = renewOne(t, race, sh, P); P.next = S.time + YEAR * (k ? clamp(slow, k > 1 ? 1 : 0.25, 3.5) : 0.35); }
  if (P.k === 'thuis') return;
  if (!P.end && S.time - P.t > YEAR * 7 && sh >= 0.5) { let n = 0, m = 0; for (const b of t.blds) if (b.type === 'house') { n++; if (b.race === race) m++; } if (m >= n * 0.34) turnTown(t, R, P, n - m); }
}
/* families from the towns of the new lord get the empty houses */
function settleIn(t, R, P, sh) {
  const pop = t.people.length, room = Math.max(t.beds - pop, P.n0 * 0.9 - pop); if (R.war && S.time < t.alarm || room < 3 || t.food < t.eat * 1.6 || P.end && sh > 0.6) return; const reg = G.region[t.y * G.W + t.x];
  const z = S.towns.filter(q => q !== t && q.realm === R.id && q.race === R.race && q.people.length > 20 && !q.siege && G.region[q.y * G.W + q.x] === reg && !(q.noway[t.id] > S.time) && dist2(q.x, q.y, t.x, t.y) < 16900).sort((a, b) => dist2(a.x, a.y, t.x, t.y) - a.people.length * 12 - dist2(b.x, b.y, t.x, t.y) + b.people.length * 12)[0]; if (!z) return;
  const stay = { vorst: 1, leider: 1, priest: 1 }, C = shuffle(z.people.filter(p => isAdult(p) && !isOld(p) && !p.army && !p.trip && !p.trek && !p.prophet && !stay[p.job] && (p.spouse || chance(0.3)))), max = Math.min(room, 4 + z.people.length * 0.07, 14), out = new Set(); for (const p of C) { if (out.size >= max) break; const F = famOf(p, z); if (F.some(q => stay[q.job])) continue; for (const q of F) out.add(q); }
  if (out.size < 2) return; for (const p of out) moveTo(p, z, t, isAdult(p) ? `kreeg een huis in het veroverde ${t.name}` : ''); if (!P.said) { P.said = 1; addLog('huis', `Gezinnen uit ${z.name} trekken in de lege huizen van ${t.name}`, t.x, t.y, 2); }
}
/* the next building gets a new face. The old one stands until the builders are ready */
function renewOne(t, race, sh, P) {
  const L = t.blds.filter(b => b.prog >= 1 && alien(t, b, race) && (P.k === 'thuis' || !keepsake(b))); if (!L.length || t.blds.filter(b => b.prog < 1).length > 1 + t.people.length / 22 || t.hurt && t.rebuild.length) return 0; let b = null, bs = 1e9;
  for (const q of L) { let s = 10 + hash2(q.id, 5) * 5 + heartFar(t, q) * 0.4; if (q.type === 'hall') s = 0; else if (q.type === 'house' && q.res.some(id => { const p = S.pById.get(id); return p && p.race === race; })) s -= 9; else if (sh < 0.3 && P.k !== 'thuis') s += 90; if (s < bs) { bs = s; b = q; } } if (!b) return 0;       /* first the hall, then the houses where the new people live, then the rest from the square outwards */
  const c = costOf(b.type, b.tier, race), k = b.type === 'house' ? 0.7 : 0.5; for (const g in c.cost) if (t[g] < c.cost[g] * k + (g === 'wood' && CN > 1 ? t.people.length * 0.25 : 0)) return 0; b.race = race; P.b++;
  if (b.type === 'house') upgrade(b, b.tier); else { b.up = 1; b.prog = 0.3; b.need = {}; b.tot = 0; for (const g in c.cost) { b.need[g] = Math.ceil(c.cost[g] * k); b.tot += b.need[g]; } b.got = b.tot * 0.43; b.tot += b.got; b.work = c.work * 0.6; b.re = 1; t._i = null; } b.vis = 1;
  if (b.type === 'hall') addLog('huis', P.k === 'thuis' ? `${t.name} bouwt zijn raadhuis weer op zijn eigen manier` : `Het raadhuis van ${t.name} wordt verbouwd zoals de ${manyOf(race)} het willen`, b.x, b.y, 2); return bs > 60 ? 2 : 1;
}
/* most people are of the new kind by now: from here on the town grows in their way, around the old heart */
function turnTown(t, R, P, left) {
  const was = t.race; P.end = S.time; t.race = R.race; t.orig = R.id; planRace(t, was); t._i = null; G.dirtyB = true; for (const p of t.people) if (p.race === R.race && chance(0.3)) life(p, `noemt ${t.name} nu thuis`);
  const o = manyOf(was); addLog('huis', `${t.name} is nu ${isTown(t) ? 'een stad' : 'een dorp'} van de ${manyOf(R.race)}. ${left > 1 ? `Er staan nog ${left} huizen van de ${o}` : `Van de ${o} blijven alleen de verhalen`}`, t.x, t.y, BIG(3.6));
}
/* who was spared remembers that, who was plundered remembers it longer; and the new families stand behind their own lord */
{ const f = loyalty; loyalty = function (t, R) {
  const P = t.past; if (P && P.k !== 'thuis' && R && !R.mini && t.id !== R.cap) { const y = (S.time - P.t) / YEAR; t.loyal = clamp(t.loyal + 0.08 * ((P.k === 'mild' ? 8 * clamp(2 - y / 12, 0, 1) : -9 * clamp(2 - y / 9, 0, 1)) + newShare(t, R.race) * (R.race === t.race ? 0 : 24)), 0, 100); } f(t, R);
}; }
/* what is built in the meantime follows the people who live there */
{ const f = startB; startB = function (t, type, o) { const b = f(t, type, o), P = t.past; if (b && P && P.k !== 'thuis' && type !== 'field' && type !== 'fire') { const R = realmOf2(t); if (R && R.race !== b.race && chance(newShare(t, R.race) * 1.2)) { b.race = R.race; setCost(b, costOf(type, b.tier, b.race)); } } return b; }; }

/* for the card of a town: {jaar, van, volk, hoe, zin, nieuw, oud}, or null when nothing ever happened to it */
function townPast(t) {
  const P = t.past; if (!P) return null; const jaar = Math.max(1, Math.floor(P.t / YEAR) + 1), R = realmOf2(t), race = P.k === 'thuis' || !R ? t.race : R.race; let nieuw = 0, oud = 0; for (const b of t.blds) if (b.type !== 'fire' && b.type !== 'field') if (b.race === race) nieuw++; else oud++;
  return { jaar, van: P.n, volk: manyOf(P.was), hoe: P.k, nieuw, oud, zin: P.k === 'thuis' ? `Sinds jaar ${jaar} weer van het eigen volk.` : `Veroverd${P.n ? ' op ' + P.n : ''} in jaar ${jaar}.${race !== P.was ? ` ${oud ? `${oud} van de ${oud + nieuw} gebouwen zijn nog van de ${manyOf(P.was)}` : `Alles is vernieuwd door de ${manyOf(race)}`}.` : ''}` };
}

/* ------------------------------------------------------------------ given back without a fight: the demand 'Geef <stad> terug' */
/* towns of this realm that were taken from somebody who still has a country: [{t, o}] */
const takenBy = r => { const L = []; for (const t of townsOf(r)) { const P = t.past, id = P && P.k !== 'thuis' && P.r || t.orig, o = id && id !== r.id && S.rById.get(id); if (o && o.alive && !o.mini && t.id !== r.cap && !t.brand) L.push({ t, o }); } return L.sort((a, b) => (b.t.past ? b.t.past.t : 0) - (a.t.past ? a.t.past.t : 0)); };
function giveBack(r, t) {
  const q = takenBy(r).find(z => z.t === t); if (!q) return ''; const o = q.o, L = addMod(o.id, r.id, `de teruggave van ${t.name}`, 34, 0.99); t.realm = o.id; const l = S.pById.get(t.leader); if (l && l.race !== t.race) { l.job = ''; l.sched = null; t.leader = 0; } if (t.race === o.race) comeHome(t, o); else { t.past = pastOf(t, r, o, 'mild'); t.captured = 0; t.loyal = 55; } L.truce = Math.max(L.truce, S.time + YEAR * 3); G.dirtyC = true; checkRealm(r); return `${t.name} hoort weer bij ${rN(o)}.`;
}
/* what a god may ask of a ruler about conquered towns: give one back, or spare whoever is beaten */
POLICY.spaar = { n: 'Genade', d: 'Wie verslagen is, houdt huis en land.' }; DEMAND.terug = 0.2; DEMAND.spaar = 0.02; RAAD.terug = ['Geef {arg} terug', 'Laat {arg} vrij']; RAAD.spaar = ['Spaar wie verslagen is', 'Steek geen dorpen in brand']; RAADG.buren.push('terug', 'spaar'); RAADIC.terug = 'dorp'; RAADIC.spaar = 'hand';
{ const f = Audience.wishes; Audience.wishes = function (id) {
  const o = f.call(this, id), r = S.rById.get(id); if (!o.length || !r) return o; for (const q of takenBy(r).slice(0, 2)) o.push({ k: 'terug', arg: q.t.id, label: `Geef ${q.t.name} terug`, w: q.t.past && S.time - q.t.past.t < YEAR * 8 ? 6 : 3 });
  if (!pol(r, 'spaar') && r.race !== RACE_GNOME && (r.war || r.aggro > 0.6)) o.push({ k: 'spaar', arg: 0, label: 'Spaar wie verslagen is', w: r.war ? 5 : 2 }); return o;
}; }
{ const f = Audience.chance1; Audience.chance1 = function (r, k, what, arg) {
  const c = f.call(this, r, k, what, arg); if (what !== 'terug' && what !== 'spaar') return c; const h = (q, v) => has(k, q) ? v : 0, q = what === 'terug' && takenBy(r).find(z => z.t.id === arg), L = q && relIf(r.id, q.o.id);
  return clamp(c + (what === 'terug' ? -0.12 - (r.aggro - 0.4) * 0.35 + (L ? L.v / 300 : 0) + (q && q.t.loyal < 35 ? 0.12 : 0) + h('vrede', 0.22) + h('teer', 0.1) - h('ambitie', 0.18) : 0.08 + [0.05, 0.08, 0.02, -0.25, 0.3][r.race] + h('vrede', 0.25) + h('teer', 0.2) - h('wreed', 0.4) - h('drift', 0.12)), 0.02, 0.97);
}; }
{ const f = Audience.effect; Audience.effect = function (r, k, what, arg) {
  if (what !== 'terug' && what !== 'spaar') return f.call(this, r, k, what, arg); life(k, 'hoorde een stem en volgde haar raad'); const c = S.tById.get(r.cap) || k, nm = `${cap1(jobName(k))} ${k.name}`;
  if (what === 'terug') { const t = S.tById.get(arg), q = t && takenBy(r).find(z => z.t === t); if (!q) return ''; const s = giveBack(r, t); addLog('hand', `${nm} geeft ${t.name} terug aan ${rN(q.o)}`, t.x, t.y, BIG(4), k.id); return s; }
  const yrs = 8 + Math.round(Math.random() * 6); r.policy = r.policy || {}; r.policy.spaar = S.time + YEAR * yrs; addLog('kroon', `${nm} van ${rN(r)} belooft verslagen steden te sparen`, c.x, c.y, 2, k.id); return `Genade: ${yrs} jaar lang. Wie verslagen is, houdt huis en land.`;
}; }
Praat.lees(`
== .ja_terug
m {arg} was nooit echt van ons. Morgen gaat onze vlag daar naar beneden.
m Goed. Ik geef {arg} terug. Mijn generaals zullen dagenlang niet met mij praten.
e {arg} hoort bij wie er de bomen plantte. Laat het zo zijn.
e Een lied dat je steelt, zing je altijd vals. {arg} mag naar huis.
d {arg} terug? Hrm. Goed. Maar de nieuwe schoorstenen wil ik vergoed zien.
d Vooruit. Ik streep {arg} door in het boek. Met potlood.
o {arg} terug? Goed. Eten was daar toch op.
o {v} geeft {arg} weg! {v} zo sterk, {v} kan steden weggeven!
k O, gelukkig! Ik voelde me er al die tijd zo naar over. {arg} mag naar huis.
k Goed! En ik doe er een mandje eieren bij, voor de schrik.
== .nee_terug
m Mijn mannen zijn voor {arg} gestorven. Nee.
m {arg} teruggeven? Dan kan ik de poorten hier ook wel openzetten.
e Er staan nu jonge bomen in {arg}. Die laat ik niet achter.
e {arg} slaapt eindelijk rustig. Maak het niet wakker. Nee.
d Wat in het boek staat, staat in het boek. {arg} staat in het boek.
d Weet u wel wat we aan {arg} vertimmerd hebben? Nee.
o {arg} van {v}! {v} heeft gewonnen! Zo werkt winnen!
o Terug? Wie geeft er nou iets terug? Raar woord.
k Maar we hebben er net gordijntjes opgehangen!
k {arg}? Ze vinden ons daar nu juist aardig. Denk ik. Nee.
== .ja_spaar
m Geen brandende dorpen meer. Wie zijn wapen neerlegt, slaapt in zijn eigen bed.
m U heeft gelijk. Van as kun je geen belasting vragen, en geen vrienden maken.
e Wie een dorp verbrandt, verbrandt ook de liedjes. Wij zullen het niet meer doen.
e Goed. De pijl stopt waar het wapen valt.
d Een heel huis is meer waard dan een verbrand huis. Dat had ik zelf kunnen uitrekenen.
d Goed. Verslagen is verslagen. Hun gereedschap mogen ze houden. De helft.
o Niet branden? Hmm. Goed. Dan kan {v} later nog eens komen!
o {v} spaart ze. Maar {v} mag wel hard brullen, ja?
k O ja, natuurlijk! We brengen ze zelfs soep!
k Dat wilde ik ook! Niemand durfde het te zeggen!
== .nee_spaar
m Zij hebben ons ook niet gespaard. Nee.
m Genade is voor na de oorlog.
e Zij kapten de oudste boom. Vraag mij niet om zachtheid.
e Niet nu. Het woud vraagt om iets anders.
d Wie mijn muur kapotmaakt, krijgt zijn huis ook kapot. Zo staat het er.
d Nee. Eerst betalen ze. Dan praten we over sparen.
o Sparen? Horde lacht {v} uit! Nee!
o Nee! Vuur is het leukste stuk!
k Eerst moeten zij sorry zeggen. Dan pas.
k Ik ben nu even heel boos. Vraag het morgen nog eens.
`);
/* and the people of such a town pray for it themselves (49_pleas.js) */
PLEASAY.bevrijd = [['De vlag boven {t} is niet de onze. Breng ons terug naar huis.', 'Mijn kinderen leren nu de liedjes van {e}. Maak {t} weer vrij.'], ['Vreemde voeten lopen over ons mos. Geef {t} terug aan wie het plantte.', 'Wij zingen nu fluisterend. Laat {t} weer hardop zingen.'], ['Er zit een vreemde in onze hal, op de stoel van mijn grootvader. Haal hem eruit.', '{t} is door ons gehakt en door {e} gepikt. Zet dat recht.'], ['Ork buigt niet. Ork buigt nu toch. Maak {t} vrij!', '{E} is nu baas in {t}. Stomme baas. Geef {t} terug.'], ['Er wonen nu vreemden in {t}, en ze vegen hun voeten niet! Mogen ze weer weg?', 'Wij willen zo graag weer gewoon van onszelf zijn. Helpt u {t}?']];
const heldTown = t => { const P = t && t.past, q = P && P.k !== 'thuis' && !P.end && realmOf2(t); return q && takenBy(q).some(z => z.t === t) ? q : null; };
PLEA.bevrijd = { w: 5, days: 6, knop: 'Maak het dorp vrij', find(t) { const R = heldTown(t); if (!R || S.time - t.past.t < YEAR * 0.7) return null; const p = pPick(pAdults(t).filter(p => p.race === t.race && p.id !== t.leader)); return p && { who: p, arg: R.id, text: pleaSay('bevrijd', p, { t, e: R }) }; }, over: q => !heldTown(S.tById.get(q.town)), ja(q) { const t = S.tById.get(q.town), R = heldTown(t); if (!R) return 0; fx('bless', t.x, t.y, 2); giveBack(R, t); S.gods++; return 1; }, dank: 'bad om vrijheid, en kreeg die', nee: 'bad om vrijheid, maar de vreemde heer bleef' }; PLEA_KEYS.push('bevrijd');
TICKS.push(gateWatch);      /* 35_siege.js: gates open again when the enemy is gone */
