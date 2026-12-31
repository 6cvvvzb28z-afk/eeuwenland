'use strict';
/* War as the player sees it: what an army is made of and what it does, how a war stands, for the cards and the map. The kinds of soldiers are in 35_units.js, the war itself is in 36_realm.js.

   armyInfo(id or army) gives, or null when it is gone:
     id, kind 'Leger', realm, realmId, foe, foeId (names and numbers of both realms), war (name of the war, '' for a raid), warId
     x, y           the middle of the army on the map
     n, n0          men now and at the start;  lost = n0 - n;  kills = enemies they brought down;  fighting = how many are in a fight at this moment
     from, to       villages: where it comes from, what it is after;  state 'muster' | 'march' | 'siege' | 'attack' | 'battle' | 'home';  doing = that in words: 'belegert Lisdam', 'vecht in de Slag bij Lisdam'
     battle         battleInfo (35_battle.js) while it stands in the field, else null;  siege  siegeInfo (35_siege.js) while it lies before a town, else null
     units          [{k, n, name 'zwaardvechters', role 'zwaard', roleName 'zwaardvolk', good 'hakt door speren heen', bad 'kwetsbaar voor schutters'}], many first
     roles          {zwaard: 6, speer: 8, ...};  wolves = tame wolves that run along
     gear           0..4 how good weapons and helmets are, gearName 'brons'
     morale         0..100, moraleName 'vol goede moed'
     food           days of food they still have (one decimal), foodName 'eten voor vier dagen';  supply = the same as 0..100, 100 = bags for six days
     leader         {id, name, title 'ridder', trait 'dapper'} or null
     might          strength as one number, to compare armies with each other;  loot = {food, gold, ...} what they carry home

   warInfo(id or war) gives, or null when it is over:
     id, name 'Grensoorlog', why 'grensgeschillen', days, years;  a, b names, aId, bId (a began it);  help = true when a only helps a friend
     fallenA, fallenB, townsA, townsB (villages taken by a and by b), menA, menB (all fighters: on campaign and at home), moraleA, moraleB, supplyA, supplyB (0..100), powerA, powerB, odds 0..1 the chance that a wins, hope = that in words: 'Hooigouw staat er beter voor'
     A, B           for each side {id, name, race, field = men on campaign, home = trained soldiers at home, units (as above, field and home together), roles, gear, gearName, morale, moraleName, food (days, the hungriest army; without an army the barns at home), supply 0..100, arms = weapons in store, leader, points = how it goes: 3 for a village, 1 for a beaten army}
     armies         [armyInfo, ...]

   Both are worked out once for every moment, so a card may ask as often as it likes. */
const ARMY_DOING = { muster: 'verzamelt zich', march: 'trekt op', siege: 'belegert', attack: 'valt aan', battle: 'staat in slagorde', home: 'keert naar huis' };
const ARMY_KIND = { leger: 'Leger', ontzet: 'Ontzettingsleger', hulp: 'Hulptroepen', veld: 'Leger', uitval: 'Uitval', mee: 'Bondgenoten', plundertocht: 'Plundertocht', hinderlaag: 'Hinderlaag' };
const TELWAR = ['geen', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven'];
const moraleName = m => m < 15 ? 'wil naar huis' : m < 32 ? 'wankelt' : m < 48 ? 'is moe' : m < 66 ? 'houdt vol' : m < 82 ? 'vol goede moed' : 'onverslaanbaar, denkt het zelf', foodName = d => d < 0.25 ? 'heeft niets meer te eten' : d < 1 ? 'eten voor minder dan een dag' : `eten voor ${TELWAR[Math.round(d)] || Math.round(d)} ${Math.round(d) === 1 ? 'dag' : 'dagen'}`;
const gearAvg = L => { let s = 0; for (const p of L) s += gearOf(p); return L.length ? Math.round(s / L.length) : 0; };
function armyMight(a) { const R = S.rById.get(a.realm); let m = 0; if (R) for (const p of menOf(a)) m += mightOf(p, R, R.era); return m; }
const warOf = q => q && typeof q === 'object' ? q : S.wars.find(w => w.id === q) || null, armyOf = q => q && typeof q === 'object' ? q : S.aById.get(q) || null;
const LEADTR = ['dapper', 'wijs', 'wreed', 'drift', 'ambitie', 'charm', 'laf', 'sterk', 'vrede'];
function leadInfo(a) { const p = a.led && S.pById.get(a.led); if (!p || p.army !== a.id) return null; const k = LEADTR.find(q => has(p, q)); return { id: p.id, name: fullName(p), title: jobName(p), trait: k ? TRAITS[k] : '' }; }
/* days of food: half a portion a day for everyone, as on a journey */
const foodDays = a => a.ppl.length ? (a.food || 0) / (a.ppl.length * RATION) : 0, RATION = 0.5;
const supplyOf = d => Math.round(clamp(d / 6, 0, 1) * 100), _info = { t: -1, s: null, m: new Map() };
function infoOnce(key, f) { if (_info.t !== S.time || _info.s !== S) { _info.t = S.time; _info.s = S; _info.m.clear(); } let v = _info.m.get(key); if (v === undefined) _info.m.set(key, v = f()); return v; }
const armyInfo = q => { const a = armyOf(q); return a ? infoOnce('a' + a.id, () => armyTell(a)) : null; }, warInfo = q => { const w = warOf(q); return w ? infoOnce('w' + w.id, () => warTell(w)) : null; };
function armyTell(a) {
  const R = S.rById.get(a.realm), F1 = S.rById.get(a.foe), t = S.tById.get(a.tgt), s = S.tById.get(a.src), w = a.war && S.wars.find(z => z.id === a.war), L = menOf(a), m = mixOf(L), g = gearAvg(L), d = foodDays(a), mor = Math.round(a.mor === undefined ? 60 : a.mor); let f = 0, wolves = 0; for (const p of L) if (p.foe) f++; if (R && R.race === RACE_ORC) for (const b of S.animals) if (b.mee === a.id) wolves++;
  return { id: a.id, kind: ARMY_KIND[a.k] || 'Leger', realm: R ? R.name : '', realmId: a.realm, foe: F1 ? F1.name : '', foeId: a.foe, war: w ? w.name : '', warId: w ? w.id : 0, x: a.x, y: a.y, n: L.length, n0: a.n0, lost: Math.max(0, a.n0 - L.length), kills: a.kills || 0, fighting: f, from: s ? s.name : '', to: t ? t.name : '', state: a.state,
    battle: a.bat ? battleInfo(a.bat) : null, siege: a.sg && t && t.siege === a.id ? siegeInfo(t) : null, doing: a.hold ? 'wacht op bondgenoten' : a.bat ? battleDoing(a) : a.k === 'veld' ? 'gaat de vijand tegemoet' : (ARMY_DOING[a.state] || '') + (t && a.state !== 'home' && a.state !== 'muster' ? (a.state === 'march' ? ' naar ' : ' ') + t.name : ''), units: mixInfo(m.u), roles: m.r, wolves, gear: g, gearName: GEARNAME[g], morale: mor, moraleName: moraleName(mor), food: Math.round(d * 10) / 10, foodName: foodName(d), supply: supplyOf(d), leader: leadInfo(a), might: Math.round(armyMight(a)), loot: a.loot || {} };
}
const battleDoing = a => { const b = battleOf(a.bat); return !b || b.ph < 2 ? ARMY_DOING.battle : b.ph === 4 ? b.sd[b.lose].A.includes(a.id) ? 'slaat op de vlucht' : b.hunt ? 'achtervolgt de vijand' : 'heeft gewonnen' : `vecht in de ${b.name}`; };
/* how one side of a war stands */
function sideInfo(r, w) {
  const L = [], A1 = S.armies.filter(a => a.realm === r.id && a.war === w.id); let field = 0, home = 0, mor = 0, food = 99, led = null; for (const a of A1) { const M = menOf(a); field += M.length; mor += (a.mor === undefined ? 60 : a.mor) * M.length; food = Math.min(food, foodDays(a)); led = led || leadInfo(a); for (const p of M) L.push(p); }
  for (const t of townsOf(r)) for (const p of t.people) if (p.job === 'soldaat' && !p.army) { home++; L.push(p); } if (!field) { let f = 0, e = 0; for (const t of townsOf(r)) { f += t.food; e += t.eat; } food = f / Math.max(1, e); } const m = mixOf(L), g = gearAvg(L), mm = Math.round(field ? mor / field : clamp(50 + (r.id === w.a ? 1 : -1) * ((w.va || 0) - (w.vb || 0)) * 6, 10, 90));
  return { id: r.id, name: r.name, race: r.race, field, home, units: mixInfo(m.u), roles: m.r, gear: g, gearName: GEARNAME[g], morale: mm, moraleName: moraleName(mm), food: Math.round(food * 10) / 10, supply: supplyOf(food), arms: Math.round(r.arms || 0), leader: led, points: warScore(w, r.id) };
}
/* the chance that a wins: strength of the whole realm, what happened so far, and which kinds stand against which */
function warOdds(w, a, b, ma, mb) { const k = mixEdge(ma || {}, mb || {}), va = (power(a) + 0.01) * Math.pow(k, 0.7) * (1 + warScore(w, a.id) * 0.12), vb = (power(b) + 0.01) * Math.pow(1 / k, 0.7) * (1 + warScore(w, b.id) * 0.12); return clamp(va / (va + vb), 0.03, 0.97); }
function warTell(w) {
  const a = S.rById.get(w.a), b = S.rById.get(w.b); if (!a || !b) return null; const X = sideInfo(a, w), Y = sideInfo(b, w), o = warOdds(w, a, b, X.roles, Y.roles), d = Math.floor((S.time - w.start) / DAY);
  return { id: w.id, name: w.name || (w.aid ? 'Hulp aan een bondgenoot' : 'Oorlog'), why: w.why, help: !!w.aid, days: d, years: Math.floor(d / DAYS_PER_YEAR), a: a.name, b: b.name, aId: w.a, bId: w.b, fallenA: w.la, fallenB: w.lb, townsA: w.ta, townsB: w.tb, menA: X.field + X.home, menB: Y.field + Y.home, moraleA: X.morale, moraleB: Y.morale, supplyA: X.supply, supplyB: Y.supply, powerA: Math.round(power(a)), powerB: Math.round(power(b)), odds: o,
    hope: o > 0.66 ? `${opZin(a.name)} staat er veel beter voor` : o > 0.55 ? `${opZin(a.name)} staat er beter voor` : o < 0.34 ? `${opZin(b.name)} staat er veel beter voor` : o < 0.45 ? `${opZin(b.name)} staat er beter voor` : 'Niemand weet wie er gaat winnen', A: X, B: Y, armies: S.armies.filter(z => z.war === w.id).map(armyInfo) };
}
/* is this person a fighter right now, and for which realm? 0 = no */
function soldierOf(p) { if (p.army) { const a = S.aById.get(p.army); return a ? a.realm : 0; } if (p.job !== 'soldaat' && !p.foe) return 0; const t = p.town && S.tById.get(p.town), r = t && S.rById.get(t.realm); return r && (r.war > 0 || t.siege || p.foe) ? r.id : 0; }

/* ---- who is winning. w.va and w.vb: points of a and b; a village taken counts for 3, a beaten army or a siege that was broken for 1 ---- */
function warPoint(w, realm, n) { if (!w) return; if (w.a === realm) w.va = (w.va || 0) + n; else if (w.b === realm) w.vb = (w.vb || 0) + n; else { const o = w.of ? S.wars.find(z => z.id === w.of) : null; if (o) warPoint(o, realm, n); } }
const warScore = (w, realm) => w.a === realm ? w.va || 0 : w.b === realm ? w.vb || 0 : 0;

/* ---- the heart of an army: a.mor courage 0..100, a.food portions, a.led its leader ---- */
function armyBorn(a, r, src, men) {
  let b = null, bv = -1; for (const p of men) { const v = p.brave + p.cha * 0.8 + p.skill + (p.job === 'vorst' ? 3 : 0) + (p.hero ? 4 : 0) + (p.job === 'soldaat' ? 0.4 : 0); if (v > bv) { bv = v; b = p; } } a.led = b ? b.id : 0;
  const want = men.length * RATION * 6, got = Math.min(want, src.food * 0.25); src.food -= got; a.food = got; a.mor = armyGoal(a, men); a.hT = 0; wolvesAlong(a, src);
}
function armyGoal(a, P) {
  const n = P.length || 1, led = a.led && S.pById.get(a.led), w = S.weather, d = (S.time - a.t0) / DAY; let s = 0, drum = 0, hero = 0, bless = 0; for (const p of P) { if (p.job === 'soldaat') s++; const U = unitOf(p); if (U && U.moed) drum = 1; if (p.hero) hero = 1; if (p.bless > S.time) bless++; }
  return clamp(56 + (led ? led.cha * 14 + (has(led, 'dapper') ? 6 : 0) + (has(led, 'laf') ? -10 : 0) : -12) + s / n * 14 + drum * 9 + hero * 14 + bless / n * 16 - Math.max(0, 1 - P.length / a.n0) * 90 + Math.min(1, (a.kills || 0) / a.n0) * 34 - (a.food > 0 ? 0 : 26) - Math.max(0, d - 2) * 4 - (w.rain > 0.4 ? 5 : 0) - (CN === 3 ? 7 : 0), 0, 100);
}
/* once an hour they eat, first from the bags, then from what they took */
function armyHeart(a, P, dt) {
  a.hT = (a.hT === undefined ? 0 : a.hT) - dt; if (a.hT > 0) return; a.hT += HOUR; if (a.mor === undefined) { a.mor = 60; a.food = P.length * RATION * 3; const R = S.rById.get(a.realm); if (R) drill(P, R, null, 0); }       /* an army from an older version of the game */
  const eat = P.length * RATION / 24; if (a.food < eat * 6 && a.loot && a.loot.food > 0) { const g = Math.min(a.loot.food, eat * 12); a.loot.food -= g; a.food += g; } a.food = Math.max(0, a.food - eat);
  if (a.led && !(S.pById.get(a.led) || {}).army) { a.led = 0; a.mor = Math.max(0, a.mor - 16); let b = null; for (const p of P) if (!b || p.brave + p.cha > b.brave + b.cha) b = p; if (b) a.led = b.id; } a.mor += (armyGoal(a, P) - a.mor) * 0.14;
}
/* what part of the men has to be left, or the army breaks and runs: the more courage, the longer they stand */
const breakAt = (a, raid) => raid ? 0.72 - (a.mor === undefined ? 50 : a.mor) * 0.0024 : 0.62 - (a.mor === undefined ? 50 : a.mor) * 0.0028;
