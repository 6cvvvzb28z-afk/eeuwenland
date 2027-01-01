'use strict';
/* Weddings between realms. A ruler looks for a husband or wife at another court, for himself or for one of his family. The people that is asked decides how it goes: people sign a treaty, elves promise children to each other
   in the cradle, dwarves want gold on a cart, with orcs you fight for it in the ring, and gnomes marry because it is fun. Then a procession goes over the road, there is a feast, and the two realms are friends.
   S.wed = [{ id, st, t: begin of this part, a: who travels, b: who waits, r1, r2: their realms, h1, h2: their houses, from, to: villages, c: the people whose custom it is, ppl: who walks along, why: '' | 'vrede' | 'god' | 'pijl', gold, until }]
     st: 'belofte' (children, they wait until they are grown up) | 'vraag' (a messenger is on his way) | 'verzamel' (they gather on the square) | 'reis' | 'kring' (the fight) | 'feest'
   S.unions = [[time, person, person, house, house, realm, realm, place]], the last 40.
   Whoever walks along has p.trip.k = 'stoet'. For the screens: wedInfo(realm or person id) */
const wedBy = id => (S.wed && S.wed.find(w => w.id === id)) || null, wedOf = p => (S.wed && S.wed.find(w => w.a === p.id || w.b === p.id)) || null;
const PRINS = [['prins', 'prinses'], ['prins', 'prinses'], ['prins', 'prinses'], ['krijgszoon', 'krijgsdochter'], ['prins', 'prinses']];
/* koning, prinses, krijgszoon; in a tribe jonker and jonkvrouw; '' for everybody else */
function royalTitle(p) { const r = realmOf(p); if (r && r.ruler === p.id) return jobName(p); if (r && r.reg && r.reg.k === p.id) return titleFor(r, p); const h = houseBy(p.hu), z = h && thronesOf(h)[0]; return !z ? '' : z.k === 'stam' ? p.male ? 'jonker' : 'jonkvrouw' : PRINS[p.race][p.male ? 0 : 1]; }
const royalName = p => `${royalTitle(p)} ${p.name}`.trim(), byHouse = p => { const h = houseBy(p.hu); return royalName(p) + (h ? ` van ${hN(h)}` : ''); };
/* how close to the throne: 3 = the ruler, 2 = who comes after him, 1 = family */
const royalRank = (p, r) => crownId(r) === p.id ? 3 : (heirOf(r) || {}).id === p.id ? 2 : 1;
const weddable = p => isAdult(p) && !p.spouse && !p.army && !p.trek && !p.trip && !p.prophet && !p.held && !p.sick && !p.foe && ageOf(p) < RACES[p.race].life * 0.52 && !wedOf(p);
/* the ruler himself, his children, his brothers and sisters */
function courtOf(r) { const k = crownOf(r), h = k && thronesOf(houseBy(k.hu) || { thr: [] }).some(z => z.r === r.id) && houseBy(k.hu); if (!h) return []; return houseFolk(h).filter(p => p === k || realmOf(p) === r && /^(zoon|dochter|broer|zus|halfbroer|halfzus)$/.test(kinWord(p, k))); }
/* a child of the ruler does not marry just anybody, as long as there are courts to write to (called from isFree, js/32_people.js) */
function royalKept(p) { if (wedOf(p)) return true; if (S.people.length < 140 || ageOf(p) > RACES[p.race].adult + RACES[p.race].life * 0.09) return false; const r = realmOf(p), k = r && crownOf(r); return !!k && inherits(r) && (p.pa === k.id || p.ma === k.id) && S.realms.some(o => o !== r && o.alive && !o.mini && (q => q && q.known && !q.war)(relIf(r.id, o.id))); }
function courtMatch(L1, L2) { let b = null, bv = 0; for (const p of L1) for (const q of L2) { if (fancies(p) !== q.male || fancies(q) !== p.male || kin(p, q) || p.hu === q.hu) continue; const gap = Math.abs(ageOf(p) / RACES[p.race].life - ageOf(q) / RACES[q.race].life); if (gap > 0.22) continue; const v = 2 - gap * 4 + (cousins(p, q) ? -0.8 : 0) + (p.job === 'vorst' || q.job === 'vorst' ? 0.5 : 0) + rnd() * 0.6; if (v > bv) { bv = v; b = [p, q]; } } return b; }

/* what the court of r thinks of another people (js/39_samen.js): 0..100 */
const hofDuld = (r, q) => q === r.race ? 100 : r.duld ? r.duld[q] : 50;
/* ------------------------------------------------------------------ who asks whom. Once a day for two realms that know each other (pairDay, js/36_realm.js) */
function royalWooing(r, o, L) {
  if (L.war || !inherits(r) && !inherits(o) || S.people.length < 90 || (L.wooT || 0) > S.time || (S.wed || []).some(w => w.r1 === r.id && w.r2 === o.id || w.r1 === o.id && w.r2 === r.id) || (S.wed || []).filter(w => w.st !== 'belofte').length > 2) return;
  const feud = typeof hfRealms === 'function' && hfRealms(r, o);       /* families with a feud (49_vetes.js): a wise ruler tries a wedding */
  for (const [x, y] of chance(0.5) ? [[r, o], [o, r]] : [[o, r], [r, o]]) {
    if (!inherits(x) || !inherits(y) || pol(x, 'geentrouw') || pol(y, 'geentrouw') || x.war > 1) continue; const k = S.pById.get(x.ruler), fresh1 = L.truce > S.time && L.v > -45 && L.v < 12, m = (L.v > 8 ? (L.v - 2) / 45 : 0) + (fresh1 ? 0.5 : 0) + (L.foe ? 0.25 : 0) + (y.race === RACE_GNOME && L.v > -10 ? 0.35 : 0) + (k && has(k, 'ambitie') ? 0.15 : 0) + (k && has(k, 'vrede') ? 0.15 : 0) + (feud && k && (has(k, 'vrede') || has(k, 'wijs')) ? 0.55 : 0);
    const dm = Math.min(hofDuld(x, y.race), hofDuld(y, x.race)); if (m <= 0.1 || dm < 30 && !fresh1 || !chance(0.04 * m * (x.race === y.race ? 1 : clamp(dm / 55, 0.4, 1.2)))) continue; const A1 = courtOf(x), B1 = courtOf(y), q = courtMatch(A1.filter(weddable), B1.filter(weddable)); if (q) return makeWed(x, y, q[0], q[1], feud ? 'verzoening' : fresh1 ? 'vrede' : '');
    if (x.race === RACE_ELF || y.race === RACE_ELF) { const kid = p => !isAdult(p) && !wedOf(p) && !p.trip, z = courtMatch(A1.filter(kid), B1.filter(kid)); if (z) return promiseWed(x, y, z[0], z[1]); }
  }
}
function addWed(x, y, p, q, st, why, c) { const w = { id: S.nid++, st, t: S.time, a: p.id, b: q.id, r1: x.id, r2: y.id, h1: p.hu, h2: q.hu, from: p.town, to: q.town, c, ppl: [], why: why || '', gold: 0, until: 0 }; if (!S.wed) S.wed = []; S.wed.push(w); for (const z of [p, q]) if (z.love) { const l = S.pById.get(z.love); if (l && l.love === z.id) { l.love = 0; l.grief = S.time + DAY * 2; life(l, `zag ${z.name} naar een ander hof vertrekken`); } z.love = 0; } return w; }
/* x asks for the hand of q, for p. Who stands nearer to the throne stays at home: the other one travels */
function makeWed(x, y, p, q, why) {
  const L = rel(x.id, y.id); L.wooT = S.time + YEAR * (5 + rnd() * 6); const c = y.race, free = why === 'pijl' || why === 'god' || why === 'vete', swap = c !== RACE_ORC && royalRank(p, x) > royalRank(q, y), w = swap ? addWed(y, x, q, p, 'vraag', why, c) : addWed(x, y, p, q, 'vraag', why, c), A1 = S.tById.get(x.cap), B1 = S.tById.get(y.cap); w.ask = x.id; if (!A1 || !B1) return wedGone(w);
  if (free || c === RACE_GNOME || c === RACE_ORC) { setOut(w); return w; }
  const e = A1.people.filter(z => z !== p && weddableEnvoy(z)).sort((m, n) => n.cha - m.cha)[0]; if (!e || !startTrip(e, 'envoy', B1, { what: 'hand', wed: w.id, n: 1 })) { wedGone(w); return null; }
  addLog('hart', `Een bode uit ${A1.name} vraagt aan het hof van ${B1.name} om de hand van ${royalName(swap ? p === S.pById.get(w.b) ? S.pById.get(w.a) : q : q)}`, A1.x, A1.y, 1, e.id); return w;
}
const weddableEnvoy = z => isAdult(z) && !isOld(z) && !z.army && !z.trip && !z.trek && !z.preg && !z.sick && !z.foe && z.job !== 'vorst' && z.job !== 'leider' && z.job !== 'genees' && !wedOf(z);
/* elves do not wait until children are grown up */
function promiseWed(x, y, p, q) { const L = rel(x.id, y.id); L.wooT = S.time + YEAR * 12; const w = addWed(x, y, p, q, 'belofte', '', RACE_ELF), c = S.tById.get(p.town) || p; addMod(x.id, y.id, 'een belofte tussen kinderen', 12, 0.99); for (const [m, n] of [[p, q], [q, p]]) life(m, `werd als kind beloofd aan ${royalName(n)}`); addLog('hart', `Nog in de kinderjaren beloofd: ${p.name} uit ${(S.tById.get(p.town) || x).name} en ${q.name} uit ${(S.tById.get(q.town) || y).name} trouwen als ze groot zijn`, c.x, c.y, 2, p.id); return w; }
{ const f = envoyArrive; envoyArrive = function (p, k, a, b) { if (k.what !== 'hand') return f(p, k, a, b); const w = wedBy(k.wed); if (w && w.st === 'vraag') handAsked(w, p); }; }
/* the messenger has spoken. What does this court say? */
function handAsked(w, e) {
  const x = S.rById.get(w.ask), y = S.rById.get(w.ask === w.r1 ? w.r2 : w.r1), A1 = x && S.tById.get(x.cap), B1 = y && S.tById.get(y.cap), p = S.pById.get(w.ask === w.r1 ? w.a : w.b), q = S.pById.get(w.ask === w.r1 ? w.b : w.a); if (!x || !y || !A1 || !B1 || !p || !q) return wedGone(w); const k = S.pById.get(y.ruler), L = rel(x.id, y.id); let s = 0.62 + L.v / 110 + (w.why ? 0.12 : 0) + (k && has(k, 'vrede') ? 0.12 : 0) + (k && has(k, 'ambitie') ? 0.08 : 0) - (k && has(k, 'drift') ? 0.1 : 0) - (k && has(k, 'twijfel') ? 0.05 : 0); let need = 0;
  if (w.c === RACE_DWARF) { need = Math.round(clamp(6 + B1.gold * 0.2 + y.era * 4, 8, 45)); if (A1.gold < need) { addLog('ruzie', `De dwergen van ${B1.name} tellen het goud uit ${A1.name} na en schudden hun hoofd. Geen huwelijk tussen ${p.name} en ${q.name}`, B1.x, B1.y, 2, q.id); return wedNo(w, x, y, -5); } s += 0.2; }
  if (!chance(clamp(s, 0.05, 0.96))) { addLog('ruzie', w.c === RACE_ELF ? `De elfen van ${B1.name} kijken naar de sterren en zeggen nee. Geen huwelijk tussen ${p.name} en ${q.name}` : `Geen huwelijk: ${rN(y)} wijst ${royalName(p)} uit ${A1.name} af`, B1.x, B1.y, 2, q.id); life(p, `werd afgewezen door het hof van ${B1.name}`); return wedNo(w, x, y, -7); }
  if (need) { A1.gold -= need; w.gold = need; addLog('munt', `De dwergen van ${B1.name} willen ${need} goud zien voor ${q.name} trouwt. In ${A1.name} laden ze de kar`, A1.x, A1.y, 2, q.id); }
  else addLog('hart', w.c === RACE_ELF ? `De sterren staan goed, zeggen de elfen van ${B1.name}: ${q.name} trouwt met ${p.name} uit ${A1.name}` : `${RN(x)} en ${rN(y)} tekenen een huwelijksverdrag: ${p.name} en ${q.name} gaan trouwen`, B1.x, B1.y, 2, q.id); setOut(w);
}
function wedNo(w, x, y, v) { addMod(x.id, y.id, 'afgewezen huwelijk', v, 0.97); rel(x.id, y.id).wooT = S.time + YEAR * (9 + rnd() * 8); wedGone(w); return null; }
/* off the list; whoever walked along goes home */
function wedGone(w) { const i = S.wed.indexOf(w); if (i >= 0) S.wed.splice(i, 1); for (const p of wedFolk(w)) { const k = p.trip; if (k.from === k.to) { p.trip = null; p.g = ''; p.t = rnd(); } else { p.trip = { k: 'visit', to: k.to, from: k.from, back: 1, n: 0, until: S.time + DAY * 3, stay: 1 }; p.path = null; p.g = ''; p.t = rnd() * 2; } } return null; }
const wedFolk = w => w.ppl.map(id => S.pById.get(id)).filter(p => p && p.trip && p.trip.k === 'stoet' && p.trip.w === w.id);

/* ------------------------------------------------------------------ the procession */
function setOut(w) {
  const p = S.pById.get(w.a), q = S.pById.get(w.b), a = p && S.tById.get(p.town), b = q && S.tById.get(q.town), x = S.rById.get(w.r1), y = S.rById.get(w.r2); if (!a || !b || !x || !y) return wedGone(w); w.from = a.id; w.to = b.id; w.st = 'verzamel'; w.t = S.time; const way = a === b ? [] : routeOf(a, b); if (!way) return wedGone(w);
  const fun = w.c === RACE_GNOME || a.race === RACE_GNOME, big = a.people.length, n = Math.round(clamp((fun ? 10 : 5) + big / 40, 3, Math.max(3, big * (fun ? 0.24 : 0.14)))), L = []; for (const z of a.people) { if (z === p || z.army || z.trip || z.trek || z.held || z.sick || z.preg || z.foe || z.prophet || isOld(z) || ageOf(z) < RACES[z.race].adult * (fun ? 0.45 : 1) || ['vorst', 'leider', 'genees', 'waard'].includes(z.job) || wedOf(z)) continue; L.push([(kin(p, z) ? 3 : 0) + (z.job === 'soldaat' ? 1.4 : 0) + (z.job === 'bard' ? 2.5 : 0) + rnd() * 1.5, z]); }
  const G1 = L.sort((m, n1) => n1[0] - m[0]).slice(0, Math.min(n, 15)).map(z => z[1]), mid = Math.min(G1.length, 2), line = G1.slice(0, mid).concat(p, G1.slice(mid)); w.ppl = line.map(z => z.id);       /* two walk in front, then bride or groom, then the others */
  line.forEach((z, i) => { dropGoal(z); z.inside = 0; z.nap = null; z.love = z === p ? 0 : z.love; z.trip = { k: 'stoet', w: w.id, from: a.id, to: b.id, back: 0, n: 1, i, until: S.time + DAY * 9 }; z.pack = 2; z.t = rnd() * 0.5; });
  if (w.c === RACE_GNOME && !w.why) addLog('hart', `${p.name} en ${q.name} vinden elkaar leuk. Half ${a.name} loopt mee naar de bruiloft in ${b.name}`, a.x, a.y, 2, p.id); else if (w.c === RACE_ORC && !w.why) addLog('zwaard', `${cap1(royalName(p))} uit ${a.name} gaat naar ${b.name}, om in de kring te vechten voor ${q.name}`, a.x, a.y, 2, p.id);
}
DOING.stoet = ['loopt mee in een bruidsstoet naar {o}', 'viert de bruiloft in {o}']; HASTE.stoet = 0.74; HASTE.stoetl = 0.42; HASTE.stoets = 1.05; for (const g of ['stoet', 'stoetl', 'stoets']) { DOING[g] = DOING.stoet; OWNTIME[g] = 1; GOALS[g] = { at(p) { act(p, A.IDLE, 0.3); } }; }       /* a stately pace; slower for who is ahead of his place, faster for who is behind */
{ const f = tripThink; tripThink = function (p) { return p.trip.k === 'stoet' ? stoetThink(p) : f(p); }; }
/* what somebody does who walks along */
function stoetThink(p) {
  const k = p.trip, w = wedBy(k.w), a = S.tById.get(k.from), b = S.tById.get(k.to); if (!w || !a || !b || p.town !== a.id && p.town !== b.id || S.time > k.until) { p.trip = null; p.pack = 0; p.g = ''; return; }
  const night = HN > 21.8 || HN < 5, near1 = (x, y, r) => go(p, clampX(x + rint(r * 2 + 1) - r), clampY(y + rint(r * 2 + 1) - r), 'stoet', b.id, 1, 9000); if (p.sat < 35) { p.sat += 45; act(p, A.EAT, 2.5); return; } p.g = 'stoet'; p.gi = b.id;
  if (w.st === 'verzamel') { if (dist2(p.x, p.y, a.x, a.y) > 20 && near1(a.x, a.y, 2)) return; act(p, chance(0.4) ? A.TALK : chance(0.2) ? A.DANCE : A.IDLE, 0.7 + rnd()); return; }
  if (w.st === 'reis') {
    if (dist2(p.x, p.y, b.x, b.y) < 42) { if (night) { p.g = 'sleep'; act(p, A.SLEEP, 2 * HOUR); } else act(p, chance(0.5) ? A.DANCE : A.TALK, 1 + rnd()); return; } if (night) { p.g = 'sleep'; p.gi = 0; act(p, A.SLEEP, ((HN > 12 ? 29.2 - HN : 5.2 - HN) + k.i * 0.05) * HOUR); return; }
    const wait = w.t + k.i * 0.42 - S.time; if (wait > 0) { act(p, A.IDLE, wait); return; }
    if (dist2(p.x, p.y, a.x, a.y) < 300) { const r = routeOf(a, b), l = r && r.length && findPath(p.x, p.y, a.x, a.y, 1200, 2); if (l) { p.path = l.concat(r); p.pi = 0; p.tx = b.x; p.ty = b.y; p.tn = 4; p.tries = 0; p.act = A.WALK; p.inside = 0; p.fails = 0; return; } } if (near1(b.x, b.y, 2)) return; act(p, A.IDLE, 2); return;
  }
  if (w.st === 'kring') { const c = w.ring; if (c && (p.id === w.a || p.id === c.k)) { const s = p.id === w.a ? -1 : 1, X = c.x + s * 0.62; if (dist2(p.x, p.y, X, c.y) > 0.6 && Math.hypot(p.x - X, p.y - c.y) > 1.3 && go(p, clampX(X), clampY(c.y), 'stoet', b.id, 0, 900)) return; p.x += (X - p.x) * 0.5; p.y += (c.y - p.y) * 0.5; p.dir = -s; act(p, c.on ? A.FIGHT : A.GUARD, 0.4); return; } if (c && dist2(p.x, p.y, c.x, c.y) > 16) { const g = k.i * 1.1; if (go(p, clampX(c.x + Math.cos(g) * 2.6), clampY(c.y + Math.sin(g) * 2.2), 'stoet', b.id, 1, 900)) return; } act(p, chance(0.5) ? A.DANCE : A.TALK, 1 + rnd()); return; }
  if (HN > 22.4 || HN < 5.5) { const inn = doneB(b, 'inn'); if (inn && !p.inside && goB(p, inn, 'sleep')) return; p.g = 'sleep'; act(p, A.SLEEP, 1.5 * HOUR); return; } if (dist2(p.x, p.y, b.x, b.y) > 30 && near1(b.x, b.y, 3)) return; act(p, pick([A.DANCE, A.DANCE, A.TALK, A.EAT, A.DRINK]), 2 + rnd() * 3); p.mood = Math.min(100, p.mood + 1);
}

/* ------------------------------------------------------------------ twice a second */
JOY.kring = { ring: 18, w: [8, 0, 0, 1, 3], tell: 0.3, doe: 'stond te juichen bij de kring' }; JOY.bruiloft = { ring: 20, w: [6, 0, 3, 1, 3], tell: 0.25, doe: 'danste op een koninklijke bruiloft' };
let _wt = 0; function wedTick(dt) { _wt -= dt; if (_wt > 0 || !S.wed || !S.wed.length) return; _wt = 0.5; for (const w of S.wed.slice()) { const p = S.pById.get(w.a), q = S.pById.get(w.b), x = S.rById.get(w.r1), y = S.rById.get(w.r2); if (!p || !q || !x || !y || !x.alive || !y.alive) { wedLost(w, p, q, x, y); continue; } wedStep(w, p, q, x, y); } }
TICKS.push(wedTick);
function wedLost(w, p, q, x, y) { const t = S.tById.get(w.to), d = personOf(p ? w.b : w.a), l = p || q; if (w.st !== 'feest' && t && d && l && x && y) { addLog('ziel', w.st === 'belofte' ? `${d.name} haalt de bruiloft met ${l.name} niet. De belofte vervalt` : `Geen bruiloft in ${t.name}: ${d.name} is gestorven. ${l.name} blijft alleen achter`, t.x, t.y, 2, l.id); life(l, `verloor ${d.name} nog voor de bruiloft`); l.grief = S.time + DAY * 3; } wedGone(w); }
function wedStep(w, p, q, x, y) {
  const a = S.tById.get(w.from), b = S.tById.get(w.to), L = rel(x.id, y.id), age = S.time - w.t;
  if (p.spouse || q.spouse) { if (w.st === 'belofte') wedBroken(w, p, q, x, y, `${p.spouse ? p.name : q.name} trouwt met een ander`); else if (w.st !== 'feest') wedGone(w); if (w.st !== 'feest') return; }
  if (L.war && w.st !== 'feest') { wedBroken(w, p, q, x, y, 'het is oorlog'); return; }
  if (w.st === 'belofte') { if (isAdult(p) && isAdult(q) && !p.army && !q.army && !p.trip && !q.trip && CN < 3) { if (L.v < -25) wedBroken(w, p, q, x, y, 'de hoven praten niet meer met elkaar'); else { if (royalRank(p, x) > royalRank(q, y)) { [w.a, w.b, w.r1, w.r2, w.h1, w.h2] = [w.b, w.a, w.r2, w.r1, w.h2, w.h1]; } w.why = 'belofte'; addLog('hart', `${p.name} en ${q.name} zijn groot geworden. De belofte van vroeger gaat door`, p.x, p.y, 2, p.id); setOut(w); } } return; }
  if (w.st === 'vraag') { if (age > DAY * 7) wedGone(w); return; } if (!a || !b) { wedGone(w); return; } if (b.siege || a.siege && w.st === 'verzamel') { if (age > DAY * 2) wedGone(w); return; } const F1 = wedFolk(w), go1 = F1.includes(p);
  if (!go1 && w.st !== 'feest') { wedGone(w); return; }
  if (w.st === 'verzamel') { let n = 0; for (const z of F1) if (dist2(z.x, z.y, a.x, a.y) < 40) n++; if (HN > 6 && HN < 15.5 && (n >= F1.length * 0.8 || age > DAY * 0.5)) { w.st = a === b ? 'feest' : 'reis'; w.t = S.time; for (const z of F1) { z.path = null; z.g = ''; z.t = rnd() * 0.3; } if (a !== b) addLog('hart', `De bruidsstoet van ${royalName(p)} vertrekt uit ${a.name} naar ${b.name}`, a.x, a.y, 1, p.id); } return; }
  if (w.st === 'reis') {
    const left = F1.filter(z => z.path).map(z => z.path.length - z.pi).sort((m, n) => m - n), mid = left.length ? left[left.length >> 1] : 0; for (const z of F1) if (z.path && /^stoet/.test(z.g)) { const d = mid - (z.path.length - z.pi) - (F1.length / 2 - z.trip.i) * 0.95; z.g = d > 1.4 ? 'stoetl' : d < -1.6 ? 'stoets' : 'stoet'; }
    if (age > DAY * 6) { wedGone(w); return; } let n = 0; for (const z of F1) if (dist2(z.x, z.y, b.x, b.y) < 130) n++; if (dist2(p.x, p.y, b.x, b.y) < 60 && (n >= F1.length * 0.7 || (w.wait = (w.wait || 0) + 0.5) > 25) && HN > 7.5 && HN < 18.6) { if (w.c === RACE_ORC && !w.why) ringBegin(w, p, q, b); else feastBegin(w, p, q, x, y, a, b); } return;
  }
  if (w.st === 'kring') { ringStep(w, p, q, x, y, a, b); return; }
  /* the feast: rockets in the evening above a large place, and the next morning the guests go home */
  if (b.people.length >= 70 && HN > 20.4 && HN < 22.5 && !w.fw) { w.fw = 1; (S.vuurw || (S.vuurw = [])).push({ x: b.x + 0.5, y: b.y - 1, r: b.people.length > 220 ? 13 : 8, t0: S.time, until: S.time + HOUR * 4 }); if (S.vuurw.length > 12) S.vuurw.shift(); addLog('ster', `Vuurwerk boven ${b.name} voor ${p.name} en ${q.name}`, b.x, b.y, 1); }
  if (S.time > w.until) wedGone(w);
}
function wedBroken(w, p, q, x, y, why) { const t = S.tById.get(w.to) || p; addMod(x.id, y.id, 'gebroken belofte', -16, 0.985); addLog('ruzie', `Geen bruiloft voor ${p.name} en ${q.name}: ${why}. ${RN(x)} en ${rN(y)} vergeten dat niet snel`, t.x, t.y, 2, p.id); for (const z of [p, q]) life(z, `zou trouwen met ${z === p ? q.name : p.name}, maar ${why}`); S.broken = { t: S.time, r1: x.id, r2: y.id, h1: w.h1, h2: w.h2 }; wedGone(w); }

/* ------------------------------------------------------------------ the ring of the orcs: the strongest of the village against who came to ask. Nobody has to die */
const ringMight = p => (0.5 + p.skill * 0.7 + p.brave * 0.6 + (p.job === 'soldaat' ? 0.3 : 0)) * RACES[p.race].str / 10 * (has(p, 'sterk') ? 1.3 : has(p, 'teer') ? 0.75 : 1) * (p.hero ? 4 : 1) * (p.bless > S.time ? 1.9 : 1) * clamp(p.hp / p.mhp, 0.3, 1);
/* an open place near the square, with nothing high in front of it: everybody has to see it */
function ringSpot(b) {
  const W = G.W, n = RING.upto(15), yd = yards(), bad = (x, y) => { const i = clampY(y) * W + clampX(x); return !G.cost[i] || isWater(G.terr[i]) ? 3 : G.bld[i] || yd.has(i) ? 2 : isTree(G.feat[i]) || G.feat[i] === F.ROCK ? 1.5 : G.str[i] >= 5 ? 2 : 0; }; let best = [b.x + 0.5, b.y + 1.5], bs = 1e9; const near1 = b.people.length > 40 ? 7 : 2;       /* the stalls and statues of the square stand around the heart */
  for (let k = 0; k < n; k += 2) { const X = b.x + RING.dx[k], Y = b.y + RING.dy[k]; if (!inb(X, Y)) continue; const d = Math.hypot(RING.dx[k], RING.dy[k]); let s = d < near1 ? (near1 - d) * 7 : (d - near1) * 0.5; for (let y = -2; y < 6 && s < bs; y++) for (let x = -3; x < 4; x++) if (y < 3 ? x * x + y * y * 1.6 < 9 : Math.abs(x) < 3) s += bad(X + x, Y + y) * (y < 3 ? 1 : 0.7); if (s < bs) { bs = s; best = [X + 0.5, Y + 0.5]; } } return best;
}
function ringBegin(w, p, q, b) {
  const own = q.brave > 0.62 && !q.preg, L = b.people.filter(z => isAdult(z) && !isOld(z) && !z.army && !z.trip && !z.sick && !z.preg && !z.foe && !z.held && z.job !== 'vorst' && !wedOf(z)).sort((m, n) => ringMight(n) - ringMight(m)), k = own ? q : L[Math.min(L.length - 1, rint(3))]; if (!k) { const x = S.rById.get(w.r1), y = S.rById.get(w.r2); return feastBegin(w, p, q, x, y, S.tById.get(w.from), b); }
  const c = ringSpot(b); w.st = 'kring'; w.t = S.time; w.ring = { x: c[0], y: c[1], k: k.id, on: 0, own: own ? 1 : 0 }; if (!own) w.ppl.push(k.id); dropGoal(k); k.inside = 0; k.nap = null; k.trip = { k: 'stoet', w: w.id, from: b.id, to: b.id, back: 0, n: 1, i: 0, until: S.time + DAY * 3 }; if (own) w.ppl.push(k.id); for (const z of wedFolk(w)) { z.path = null; z.t = rnd() * 0.3; }
  addLog('zwaard', own ? `${cap1(royalName(q))} stapt zelf de kring van ${b.name} in. Wie met haar wil trouwen, moet eerst van haar winnen`.replace(/haar/g, q.male ? 'hem' : 'haar') : `In ${b.name} maken de orks een kring. ${p.name} vecht tegen ${k.name} om ${q.name}`, b.x, b.y, 1, p.id);
}
function ringStep(w, p, q, x, y, a, b) {
  const c = w.ring, k = S.pById.get(c.k), age = S.time - w.t; if (!k || !k.trip || k.trip.w !== w.id) { feastBegin(w, p, q, x, y, a, b); return; } const near1 = z => dist2(z.x, z.y, c.x, c.y) < 2.2;
  if (!c.on) { if (near1(p) && near1(k) || age > 22) { c.on = S.time; joyNear(c.x, c.y, 15, 'kring', 60); } return; } if (S.time - c.on < 11) { if (chance(0.55)) { fx('hit', c.x + rrange(-0.2, 0.2), c.y - 0.3); if (chance(0.2)) fx('dust', c.x, c.y); } return; }
  const m = ringMight(p), n = ringMight(k), win = chance(clamp(m / (m + n) + (p.bless > S.time ? 0.15 : 0), 0.12, 0.92)), lose = win ? k : p; lose.hp = Math.max(lose.mhp * 0.3, lose.hp - lose.mhp * 0.45); (win ? p : k).skill = Math.min(1, (win ? p : k).skill + 0.04); if (k !== q) { k.trip = null; k.g = ''; k.t = 1; w.ppl = w.ppl.filter(id => id !== k.id); } else { k.trip = null; k.t = 0.5; w.ppl = w.ppl.filter(id => id !== k.id); }
  life(p, win ? `won in de kring van ${b.name} en kreeg ${q.name}` : `verloor in de kring van ${b.name} van ${k.name}`); life(k, win ? `verloor in de kring van ${p.name}` : `won in de kring van ${p.name}`);
  if (win) { addLog('zwaard', `${cap1(royalName(p))} wint in de kring van ${b.name} en mag trouwen met ${q.name}`, b.x, b.y, 2, p.id); feastBegin(w, p, q, x, y, a, b); } else { addLog('zwaard', `${cap1(royalName(p))} gaat neer in de kring van ${b.name}. ${q.name} trouwt niet`, b.x, b.y, 2, p.id); addMod(x.id, y.id, 'een goed gevecht', 4, 0.97); wedGone(w); }
}

/* ------------------------------------------------------------------ the wedding */
function feastBegin(w, p, q, x, y, a, b) {
  w.st = 'feest'; w.t = S.time; w.until = S.time + (HN < 12 ? 1 : 1.25) * DAY - (HN - 8) * HOUR; const t = q.town === b.id ? b : S.tById.get(q.town) || b, back = royalRank(p, x) > royalRank(q, y); p.trip = null; w.ppl = w.ppl.filter(id => id !== p.id); p.g = ''; p.path = null; if (p.town !== t.id) joinTown(p, t, true); b.feast = Math.max(b.feast, DN + (HN > 19 ? 1 : 0)); b.wed++;
  for (const z of [p, q]) if (z.love) { const l = S.pById.get(z.love); if (l && l !== p && l !== q && l.love === z.id) { l.love = 0; l.grief = S.time + DAY; } } p.love = q.love = 0; p.spouse = q.id; q.spouse = p.id; p.sched = q.sched = null; p.job = p.job === 'vorst' ? p.job : ''; for (const [m, n] of [[p, q], [q, p]]) { life(m, `trouwde in ${b.name} met ${byHouse(n)}`); granted(m, 'liefde', 'vond de ware liefde'); m.mood = Math.min(100, m.mood + 20); m.dates = 3; if (!m.path && !m.inside) act(m, A.LOVE, 6); } fx('love', p.x, p.y); fx('love', q.x, q.y); if (w.gold) { give(b, 'gold', w.gold); }
  const L = rel(x.id, y.id), fun = w.c === RACE_GNOME && !w.why, old = L.v; L.known = 1; L.wooT = Math.max(L.wooT || 0, S.time + YEAR * (15 + rnd() * 13)); L.truce = Math.max(L.truce, S.time + YEAR * (fun ? 6 : 14)); addMod(x.id, y.id, 'koninklijk huwelijk', fun ? 22 : 32, 0.991); L.v = Math.min(100, L.v + 12); if (!fun || L.v > 15) L.ally = 1; if (!S.unions) S.unions = []; S.unions.push([Math.round(S.time), p.id, q.id, w.h1, w.h2, x.id, y.id, b.id]); if (S.unions.length > 40) S.unions.shift();
  addLog('hart', `Koninklijke bruiloft in ${b.name}: ${byHouse(p)} trouwt met ${byHouse(q)}`, b.x, b.y, BIG(3.8), q.id); if (old < -12) addLog('duif', `${RN(x)} en ${rN(y)} waren vijanden. De bruiloft van ${p.name} en ${q.name} maakt er vrienden van`, b.x, b.y, 2);
  if (p.race !== q.race) for (const [r, m, n] of [[x, q, p], [y, p, q]]) duldBump(r, m.race, 5, `${m.name} trouwde met ${n.name} uit ons vorstenhuis`);
  joyNear(b.x, b.y, 17, 'bruiloft', 90); for (const z of b.people) z.mood = Math.min(100, z.mood + 6); for (const z of wedFolk(w)) { z.path = null; z.t = rnd(); life(z, `liep mee in de bruidsstoet van ${p.name}`); } if (back) later('naarhuis', 1.3, b.x, b.y, { a: p.id, b: q.id, to: x.cap });
}
/* who rules or will rule at home takes the other one along, when the feast is over */
LATER.naarhuis = z => { const p = S.pById.get(z.a), q = S.pById.get(z.b), t = S.tById.get(z.to); if (!p || !q || !t || p.spouse !== q.id || p.army || q.army) return; for (const m of [p, q]) { const from = S.tById.get(m.town); if (from && from !== t) moveTo(m, from, t, m === q ? `ging mee naar ${t.name}` : ''); } };

/* ------------------------------------------------------------------ what a god can do */
/* an arrow in somebody of a royal family: he or she falls for a royal child of another realm. A second arrow soon after that, in somebody of another court, chooses who it is */
const royalKid = p => { const r = realmOf(p); return !!r && inherits(r) && courtOf(r).includes(p); };
function arrowRoyal(p) {
  const r = realmOf(p), now = typeof performance !== 'undefined' && typeof window !== 'undefined' ? performance.now() / 1000 : S.time / 3, l = S.arrow, first1 = l && now - l.n < 40 && S.pById.get(l.id), o1 = first1 && realmOf(first1), free = z => z && !z.spouse && !z.army && !z.trek && isAdult(z); if (!free(p)) return 0;
  const start = (m, n) => { const a = realmOf(m), b = realmOf(n); if (!a || !b || a === b || kin(m, n) || rel(a.id, b.id).war || !routeOf(S.tById.get(m.town) || {}, S.tById.get(n.town) || {})) return 0; for (const z of [m, n]) { const w = wedOf(z); if (w) { if (w.st === 'feest') return 0; wedGone(w); } if (z.trip) return 0; } rel(a.id, b.id).known = 1; const w = makeWed(a, b, m, n, 'pijl'); if (!w) return 0; fx('love', m.x, m.y); fx('love', n.x, n.y); addLog('hart', `Getroffen door een liefdespijl: ${royalName(m)} uit ${S.tById.get(m.town).name} en ${royalName(n)} uit ${S.tById.get(n.town).name} willen met elkaar trouwen`, n.x, n.y, 2, n.id); return 1; };
  if (first1 && first1 !== p && o1 && o1 !== r && start(first1, p)) { S.arrow = null; return 1; }
  const C = []; for (const o of S.realms) { const L = o !== r && o.alive && !o.mini && inherits(o) && relIf(r.id, o.id); if (L && L.known && !L.war) for (const q of courtOf(o)) if (free(q) && !q.trip && !wedOf(q)) C.push(q); } const q = courtMatch([p], C); S.arrow = { id: p.id, n: now }; return q ? start(p, q[1]) : 0;
}
{ const f = godLove; godLove = function (x, y) { const p = tapPerson(x, y, 1.5); if (p && royalKid(p)) { const n = arrowRoyal(p); if (n) return n; } return f(x, y); }; }
/* in an audience: ask for a wedding with another court, or forbid it. whom = the realm */
function askWedding(r, whom) { const o = S.rById.get(whom); if (!o) return ''; const q = courtMatch(courtOf(r).filter(weddable), courtOf(o).filter(weddable)); if (!q || rel(r.id, o.id).war) return ''; const w = makeWed(r, o, q[0], q[1], 'god'); return w ? `${cap1(royalName(q[0]))} gaat trouwen met ${royalName(q[1])} uit ${(S.tById.get(q[1].town) || o).name}.` : ''; }
const canWed = (r, o) => inherits(r) && inherits(o) && !rel(r.id, o.id).war && !!courtMatch(courtOf(r).filter(weddable), courtOf(o).filter(weddable));

/* the two requests in an audience, in the five voices (47_audience.js, 47_talk.js) */
POLICY.geentrouw = { n: 'Geen vreemd huwelijk', d: 'Het hof trouwt met niemand van buiten.' }; DEMAND.trouw = 0.06; DEMAND.geentrouw = 0.02; RAAD.trouw = ['Zoek een huwelijk met {arg}', 'Trouw met {arg}']; RAAD.geentrouw = ['Trouw niet met vreemden']; RAADG.buren.push('trouw', 'geentrouw'); RAADIC.trouw = 'hart'; RAADIC.geentrouw = 'put';
{ const f = Audience.wishes; Audience.wishes = function (id) {
  const o = f.call(this, id), r = S.rById.get(id); if (!o.length || !r || !inherits(r) || pol(r, 'geentrouw')) return o; const C = S.realms.filter(q => q !== r && q.alive && !q.mini && (relIf(r.id, q.id) || {}).known && !(S.wed || []).some(w => [w.r1, w.r2].includes(r.id) && [w.r1, w.r2].includes(q.id)) && canWed(r, q)).sort((a, b) => relIf(r.id, b.id).v - relIf(r.id, a.id).v);
  for (const q of C.slice(0, 2)) o.push({ k: 'trouw', arg: q.id, label: `Zoek een huwelijk met ${rN(q)}`, w: 5 }); if (C.length || (S.wed || []).some(w => w.r1 === r.id || w.r2 === r.id)) o.push({ k: 'geentrouw', arg: 0, label: 'Trouw niet met vreemden', w: 2 }); return o;
}; }
{ const f = Audience.chance1; Audience.chance1 = function (r, k, what, arg) {
  const c = f.call(this, r, k, what, arg); if (what !== 'trouw' && what !== 'geentrouw') return c; const h = (q, v) => has(k, q) ? v : 0, L = arg && relIf(r.id, arg);
  return clamp(c + (what === 'trouw' ? 0.06 + (L ? L.v / 200 : 0) + [0.05, 0, -0.03, -0.02, 0.2][r.race] + h('ambitie', 0.12) + h('vrede', 0.12) + h('vriend', 0.08) - h('wreed', 0.1) : -0.06 + [0, 0.08, 0.1, 0.05, -0.2][r.race] + h('laf', 0.1) - h('ambitie', 0.12)), 0.02, 0.97);
}; }
{ const f = Audience.effect; Audience.effect = function (r, k, what, arg) {
  if (what !== 'trouw' && what !== 'geentrouw') return f.call(this, r, k, what, arg); life(k, 'hoorde een stem en volgde haar raad'); const c = S.tById.get(r.cap) || k, nm = `${cap1(jobName(k))} ${k.name}`; if (what === 'trouw') { if (r.policy) r.policy.geentrouw = 0; return askWedding(r, arg) || 'Maar op dit moment is er aan een van de hoven niemand om mee te trouwen.'; }
  const yrs = 10 + Math.round(Math.random() * 8); r.policy = r.policy || {}; r.policy.geentrouw = S.time + YEAR * yrs; for (const w of (S.wed || []).slice()) if ((w.r1 === r.id || w.r2 === r.id) && w.st !== 'feest' && w.st !== 'kring') { const p = S.pById.get(w.a), q = S.pById.get(w.b), x = S.rById.get(w.r1), y = S.rById.get(w.r2); if (p && q && x && y) wedBroken(w, p, q, x, y, 'het hof wil geen vreemden meer'); } addLog('kroon', `${nm} van ${rN(r)} wil geen huwelijken met vreemden meer`, c.x, c.y, 2, k.id); return `${yrs} jaar lang trouwt niemand van dit hof met een vreemde.`;
}; }
Praat.lees(`
== .ja_trouw
m Een bruiloft met {arg}. Laat de zaal maar versieren, en vraag meteen wat het kost.
m Familie vecht minder hard. Goed, ik stuur een bode naar {arg}.
e Twee takken, één boom. Ik schrijf {arg} op het mooiste blad.
e De maan staat er goed voor. Laat {arg} weten dat wij komen.
d {arg}? Hm. Hebben ze goud? Dan kan er getrouwd worden.
d Goed. Maar ik schrijf alles op wat we meegeven. Alles.
o Trouwen met {arg}? Goed! Eerst vechten, dan taart!
o {v} stuurt sterkste kind naar {arg}. Dat winnen wij gewoon!
k Een bruiloft! Een bruiloft! Wie bakt de taart? Ik bak de taart!
k {arg} in de familie! Dan moeten er wel meer stoelen komen.
== .nee_trouw
m Mijn bloed en dat van {arg}? Over mijn lijk, en dat bedoel ik zo.
m Kinderen zijn geen koopwaar. Niet voor u, en niet voor {arg}.
e {arg} zingt in een andere toon. Dat wordt nooit één lied.
e Nog niet. Een knop die je openbreekt, bloeit niet.
d Met {arg}? Die konden de vorige keer het bier niet eens betalen.
d Nee. Dan erven zij straks mijn berg. Daar trap ik niet in.
o {arg}? Bah. Kleine tanden. Nee.
o Niemand uit {arg} houdt het vol in de kring. Zonde van de taart.
k Maar niemand van ons vindt iemand van {arg} leuk. Dan gaat het toch niet?
k Nee hoor. Eerst moeten ze samen een taart bakken, dan zien we wel.
== .ja_geentrouw
m Goed. Geen vreemde ringen meer aan dit hof.
m U hebt gelijk. Elke bruiloft buiten de deur kost me vroeg of laat een stuk land.
e Dan blijft ons bloed bij onze eigen bomen.
e Het zij zo. Er waait geen zaad meer over de grens.
d Graag zelfs. Dat scheelt een bruidsschat.
d Goed. De poort dicht, en de kist met ringen ook.
o Goed! Horde trouwt met horde. Vreemden ruiken raar.
o {v} houdt sterke kinderen zelf!
k Jammer van de taart. Maar goed, dan trouwen we gewoon met elkaar.
k O. Nou, vooruit. Dan zeg ik de slingers af.
== .nee_geentrouw
m Een huwelijk is goedkoper dan een oorlog. Nee, die deur blijft open.
m Zonder vreemd bloed trouwen we straks met onze eigen neven. Nee.
e Wie de wind buiten houdt, houdt ook de lente buiten. Nee.
e Nee. Een belofte aan een kind breek je niet, ook niet voor u.
d En de bruidsschatten die ik nog kan krijgen dan? Nee.
d Nee. Ik heb net een mooi aanbod binnen.
o Nee! Kring is leeg zonder vreemden om te slaan!
o {v} wil meer bruiloften. Meer vlees!
k Geen bruiloften? Maar dan kan ik mijn goede muts nooit op!
k Nee, dat vind ik zielig voor wie verliefd is.
`);

/* ------------------------------------------------------------------ for the screens: the weddings that are coming, of a realm or a person (id), or all of them
   [{ id, state, line, a, b (personShort), from, to (names), fromId, toId, x, y = where to look }] */
function wedInfo(id) {
  const SAY = { belofte: 'ze zijn elkaar beloofd en trouwen als ze groot zijn', vraag: 'een bode vraagt om de hand', verzamel: 'de stoet verzamelt zich', reis: 'de stoet is onderweg', kring: 'in de kring wordt erom gevochten', feest: 'het is feest' };
  return (S.wed || []).filter(w => !id || [w.r1, w.r2, w.a, w.b].includes(id)).map(w => { const p = S.pById.get(w.a), q = S.pById.get(w.b), a = S.tById.get(w.from), b = S.tById.get(w.to); return p && q ? { id: w.id, state: w.st, line: SAY[w.st], a: personShort(p.id, houseBy(w.h1)), b: personShort(q.id, houseBy(w.h2)), from: a ? a.name : '', to: b ? b.name : '', fromId: w.from, toId: w.to, x: w.st === 'feest' || w.st === 'kring' ? q.x : p.x, y: w.st === 'feest' || w.st === 'kring' ? q.y : p.y } : null; }).filter(Boolean);
}
