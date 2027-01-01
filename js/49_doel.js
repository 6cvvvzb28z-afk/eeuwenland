'use strict';
/* Challenges: ready-made worlds with a goal, beside the free game.

   For the screen:
     DOELEN                 the list, in order: {k, n: name, ic: picture, zin: the goal in one line, uitleg: two or three sentences, wereld: {seed, W, H, kind, climate, ages}, jaren: years you have (0 = no limit), ster: [what 1, 2 and 3 stars ask]}
     App.newWorld(doelOpties(k))       makes that world; newGame sees o.doel and sets everything up
     doelInfo()             null in a free world, else {k, n, ic, zin, uitleg, regel, st: 'bezig' | 'gehaald' | 'mislukt', stand: how it goes in one plain sentence, tip: a hint or '', deel: 0..1, over: years left or -1, ster: stars won, kans: stars if it ended now, eisen: [3 x a line], slot: the little story at the end}
     doelNee(cat, k)        '' when the god may use this, else a short reason. cat as in TOOLS: leven, dier, land, hemel, toorn, volken, tijd. cat may be '' for a power
     App.onDoel(doelInfo()) is called when it is won or lost, if it exists
   In the world: S.doel = {k, t0, st, best: how far it ever came, ster, eind: when it ended, slot, d: {what this challenge remembers}}. Saved, loaded and taken back in time with everything else.

   A challenge: begin(d) sets up the world, dag(d, y) runs once a day (y = years since the start), stap(d, dt) all the time, klaar(d) = 0..1, mis(d) = true when it is lost, stand(d, over), tip(d), maat(d, y) = the number the stars look at,
   sterren = [1, 2, 3 stars] (going down means: less is better), niet(d) = {cat or power: reason}, mijl = [[how far, what the news says]], slot(d, won) = the story at the end. */
const DOELEN = [], DOELWEG = { mensen: 'Het moet met deze mensen.', zon: 'Aan de zon kom je nu niet.' };
const doelVan = k => DOELEN.find(q => q.k === k) || null, doelNu = () => S && S.doel ? doelVan(S.doel.k) : null, doelLoopt = () => !!(S && S.doel && S.doel.st === 'bezig');
const doelJaar = () => S.doel ? ((S.doel.st === 'bezig' ? S.time : S.doel.eind) - S.doel.t0) / YEAR : 0, doelOver = D => D.jaren ? Math.max(0, D.jaren - doelJaar()) : -1;
const doelOpties = k => { const D = doelVan(k); return D ? Object.assign({ peoples: 'geen', title: D.n, doel: k }, D.wereld) : null; };
/* what sort of tool a power is, for a call that only knows its key */
const DOELTOORN = new Set('bliksem vuur meteoor kernbom bommen tsaar laser zwartgat vulkaan beving rolsteen zinkgat vloed wind storm zandstorm sprinkhanen misoogst droogte plaag ijstijd eclips draak'.split(' '));
let _doelZelf = 0;                                          // the challenge itself is busy: nothing is forbidden
function doelNee(cat, k) { const D = doelLoopt() && !_doelZelf ? doelNu() : null; if (!D || !D.niet) return ''; const N = D.niet(S.doel.d); if (!cat) cat = DOELTOORN.has(k) ? 'toorn' : 'hemel'; return N[k] || N[cat] || (N.alles && cat !== 'kijken' && !(cat === 'volken' && k === 'praat') ? N.alles : ''); }
const doelMag = (cat, k) => !doelNee(cat, k);

/* ------------------------------------------------------------------ from day to day */
function doelBegin(k) { const D = doelVan(k); if (!D) return false; S.doel = { k, t0: S.time, st: 'bezig', best: 0, ster: 0, eind: 0, slot: '', d: {}, m: 0 }; _doelZelf = 1; try { D.begin(S.doel.d); } finally { _doelZelf = 0; } S.gods = 0; S.deeds = {}; S.doel.t0 = S.time; return true; }
/* stars for a number: a row that goes down (36, 32, 28 years) wants less, a row that goes up wants more */
const doelSter = (D, v) => { const s = D.sterren, up = s[2] >= s[0]; return s.filter(z => up ? v >= z - 1e-9 : v <= z + 1e-9).length; };
function doelKlaar(won) {
  const q = S.doel, D = doelNu(), d = q.d; q.eind = S.time; q.ster = won ? Math.max(1, doelSter(D, D.maat(d, (S.time - q.t0) / YEAR))) : 0; q.st = won ? 'gehaald' : 'mislukt'; if (won) q.best = 1; q.slot = D.slot(d, won);
  const t = S.towns.slice().sort((a, b) => b.people.length - a.people.length)[0] || { x: G.W / 2, y: G.H / 2 }; addLog(won ? 'ster' : 'maan', won ? `Gelukt! ${D.ja(d)}` : `Het is niet gelukt. ${D.nee(d)}`, t.x, t.y, BIG(9.4)); if (won) for (const p of S.people) p.mood = Math.min(100, p.mood + 12); if (typeof App !== 'undefined' && App.onDoel) App.onDoel(doelInfo());
}
function doelDag() {
  if (!doelLoopt()) return; const q = S.doel, D = doelNu(); if (!D) { q.st = 'weg'; return; } const y = doelJaar(); _doelZelf = 1; try { if (D.dag) D.dag(q.d, y); } finally { _doelZelf = 0; }
  const v = clamp(D.klaar(q.d), 0, 1); q.best = Math.max(q.best, v); const M = D.mijl || []; while (q.m < M.length && v >= M[q.m][0]) { const tx = M[q.m++][1](q.d); if (tx && v < 1) { const t = S.towns[0]; addLog('ster', tx, t ? t.x : G.W / 2, t ? t.y : G.H / 2, 2); } }
  if (D.mis && D.mis(q.d)) return doelKlaar(false); if (v >= 1) return doelKlaar(true); const over = doelOver(D); if (D.jaren && over <= 0) return doelKlaar(false); if (D.jaren && over <= 5 && !q.laat) { q.laat = 1; const t = S.towns[0]; addLog('t_schemer', 'Nog vijf jaar. Dan is de tijd om', t ? t.x : G.W / 2, t ? t.y : G.H / 2, BIG(4)); }
}
DAILY.push(doelDag);
TICKS.push(dt => { if (!doelLoopt()) return; const D = doelNu(); if (D && D.stap) D.stap(S.doel.d, dt); });
function doelInfo() {
  const q = S && S.doel, D = doelNu(); if (!q || !D) return null; const over = doelOver(D), bezig = q.st === 'bezig', v = bezig ? clamp(D.klaar(q.d), 0, 1) : q.best, y = doelJaar();
  return { k: D.k, n: D.n, ic: D.ic, zin: D.zin, uitleg: D.uitleg, regel: D.regel || '', st: q.st, stand: bezig ? D.stand(q.d, Math.ceil(over - 1e-6)) : q.st === 'gehaald' ? 'Gelukt!' : 'Niet gelukt', tip: bezig && D.tip ? D.tip(q.d) || '' : '', deel: v, over: over < 0 ? -1 : Math.ceil(over - 1e-6), ster: q.ster, kans: bezig ? doelSter(D, D.maat(q.d, y)) : q.ster, eisen: D.ster, slot: q.slot };
}

/* the news of a challenge in the words of the storyteller (48_story.js): [who, verb, rest] in the past, or null when this line is not ours */
function doelZin(t) {
  let m = /^(Gelukt!|Het is niet gelukt\.) /.exec(t); if (m) { const D = S && S.doel && doelVan(S.doel.k), ok = m[1][0] === 'G'; return D && D.boek ? D.boek(ok) : ok ? ['de opgave van de hemel', 'was', 'volbracht'] : ['de opgave van de hemel', 'bleef', 'onvoltooid']; }
  if (t === 'Nog vijf jaar. Dan is de tijd om') return ['de tijd', 'begon', 'te dringen']; for (const D of DOELEN) for (const [re, f] of D.nieuws || []) if ((m = re.exec(t))) return f(m); return null;
}

/* ------------------------------------------------------------------ the rules hold for every way a god can act */
{ const f = newGame; newGame = function (o) { const s = f(o); if (o && o.doel) doelBegin(o.doel); return s; }; }
{ const f = godAct; godAct = function (k, x, y, R) { return doelNee('', k) ? -99 : f(k, x, y, R); }; }
{ const f = powerSay; powerSay = function (k, n) { return n === -99 ? doelNee('', k) || 'Dat mag hier niet.' : f(k, n); }; }
{ const f = godPeople; godPeople = function (race, x, y, n) { return doelNee('leven', 'mensen') ? 0 : f(race, x, y, n); }; }
{ const f = godAnimal; godAnimal = function (k, x, y, n) { return doelNee(k === 'draak' ? 'toorn' : 'dier', k) ? 0 : f(k, x, y, n); }; }
{ const f = godLand; godLand = function (k, x, y, r) { return doelNee('land', k) ? 0 : f(k, x, y, r); }; }
{ const f = ageSet; ageSet = function (k, years, god) { return god && doelNee('tijd', k) ? false : f(k, years, god); }; }

/* ------------------------------------------------------------------ helpers to set up a world */
/* the best place for a people: on land of at least min and at most max tiles, far enough from everybody else */
function doelPlek(race, o = {}) {
  let b = -1, bv = -1e9; for (let k = 0; k < 1800; k++) { const i = rint(G.N), x = i % G.W, y = (i / G.W) | 0, n = G.region[i] > 0 ? G.regionSize[G.region[i]] : 0; if (n < (o.min || 350) || n > (o.max || 1e9) || x < 14 || y < 14 || x > G.W - 15 || y > G.H - 15) continue; if (S.people.some(p => dist2(p.x, p.y, x, y) < (o.ver || 900))) continue; if (o.ok && !o.ok(x, y, i)) continue; const v = siteScore(race, x, y); if (v > bv) { bv = v; b = i; } }
  return b < 0 ? null : { x: b % G.W + 0.5, y: ((b / G.W) | 0) + 0.5, i: b };
}
const doelMensen = (race, P, n) => { const was = new Set(S.people); godPeople(race, P.x, P.y, n); return S.people.filter(p => !was.has(p)); };
const doelDorp = () => S.towns.slice().sort((a, b) => b.people.length - a.people.length)[0], doelLeven = L => (L || []).map(id => S.pById.get(id)).filter(p => p && !p.dead);
const doelJong = () => S.people.reduce((b, p) => !b || p.born > b.born ? p : b, null), nogJaar = j => j === 1 ? 'nog één jaar' : `nog ${j} jaar`;
/* how many days the food of all villages together will last in the cold: people eat less and less as the barns get empty */
const doelSchuur = () => { let f = 0, e = 0; for (const t of S.towns) { f += t.food; e += t.eat; } return e ? f / e * 1.5 : 0; };

/* ================================================================== 1. five people */
DOELEN.push({ k: 'vijf', n: 'De laatste vijf', ic: 'mensje', zin: 'Maak van vijf mensen een dorp van 100.', uitleg: 'Een eiland met vijf mensen, en verder niemand. Je hebt 34 jaar. Er komen geen nieuwe mensen bij: het moet met deze vijf.', regel: 'Geen nieuwe mensen neerzetten.',
  wereld: { seed: 62, W: 112, H: 144, kind: 'eilanden', climate: 'gematigd', ages: 0 }, jaren: 34, sterren: [34, 29, 25], ster: ['100 mensen binnen 34 jaar', 'Binnen 29 jaar', 'Binnen 25 jaar'], niet: () => ({ mensen: DOELWEG.mensen, leven: DOELWEG.mensen }),
  begin(d) { const P = doelPlek(0, { min: 900, max: 7000 }) || doelPlek(0), L = doelMensen(0, P, 5); d.p = L.map(p => p.id); addLog('mensje', `${lijst(L.map(p => p.name))} komen aan land. Verder is er niemand meer`, P.x, P.y, BIG(9)); },
  /* three bad days in those years; somebody who pays attention can do something about each of them */
  dag(d, y) {
    const t = doelDorp(); if (!t) return;
    if (y >= 9 && !d.graan && CN === 1) { d.graan = 1; d.g0 = S.time; for (const b of t.blds) if (b.type === 'field' && b.prog >= 1) { b.gr = 0; b.st = 0; } t.food *= 0.35; addLog('honger', `Zwart graan in ${t.name}. De hele oogst is rot, en de winter wacht niet`, t.x, t.y, BIG(5)); }
    if (y >= 17 && !d.koorts && t.people.length > 9) { d.koorts = 1; t.feverT = 0; if (startFever(t, null)) { for (const p of shuffle(t.people.slice()).slice(0, Math.ceil(t.people.length * 0.3))) if (!p.sick) p.sick = 2 + rnd() * 2; } }
    if (y >= 25 && !d.brand) { const b = t.blds.find(b => b.type === 'store' && b.prog >= 1) || t.blds.find(b => b.type === 'house' && b.prog >= 1); if (b && !(S.weather.rain > 0.3)) { d.brand = 1; ignite(b.y * G.W + b.x, true); addLog('vuur', `Er is brand in ${t.name}, midden in de nacht`, b.x, b.y, BIG(5)); } }
  },
  klaar: () => S.people.length / 100, mis: () => !S.people.length, maat: (d, y) => y, stand: (d, j) => `${S.people.length} van de 100 bewoners, ${nogJaar(j)}`,
  tip(d) { const t = doelDorp(); if (!t) return S.people.length ? 'Ze zoeken nog een plek voor hun vuur.' : ''; if (t.hunger || t.food < t.eat * 1.5) return 'Ze hebben honger. Een goede oogst helpt.'; if (t.sickN > 2) return 'Er zijn zieken. Jij kunt ze genezen.'; if (S.fires.length > 1) return 'Het brandt. Regen blust.'; if (S.people.filter(p => isAdult(p) && !p.spouse && !isOld(p)).length > 5) return 'Veel harten zijn nog alleen. Een liefdespijl?'; return 'Vruchtbare jaren brengen kinderen.'; },
  mijl: [[0.25, () => `${S.people.length} mensen. De vijf van toen hebben nu buren`], [0.5, () => { const t = doelDorp(); return t ? `De helft. In ${t.name} moet je nu zwaaien om iedereen te groeten` : ''; }], [0.75, () => 'Driekwart. Niemand kent nog alle namen']],
  nieuws: [[/^(.+) komen aan land\. Verder is er niemand meer$/, m => [m[1], 'kwamen', 'aan land. Verder was er niemand meer']], [/^Zwart graan in (.+)\. De hele oogst/, m => [`de oogst van ${m[1]}`, 'was', 'zwart en rot, vlak voor de winter']], [/^Er is brand in (.+), midden in de nacht$/, m => [`in ${m[1]}`, 'brandde', 'het, midden in de nacht']]],
  boek: ok => ok ? ['het dorp', 'telde', 'honderd mensen. Het was begonnen met vijf'] : ['het eiland', 'bleef', 'een klein dorp met veel ruimte'],
  ja: () => `${doelDorp() ? doelDorp().name : 'Het eiland'} telt honderd mensen. Het begon met vijf`, nee: () => S.people.length ? `De jaren zijn om, en er wonen ${S.people.length} mensen` : 'Het eiland is weer van de vogels',
  slot(d, won) { const L = doelLeven(d.p), j = doelJong(), oud = L.length > 1 ? `Van de eerste vijf leven ${lijst(L.map(p => p.name))} nog. Ze zitten vooraan en zeggen niets.` : L.length ? `Van de eerste vijf leeft alleen ${L[0].name} nog, en die zit vooraan.` : 'De eerste vijf liggen bij elkaar, op de heuvel met het beste uitzicht.';
    return won ? `De honderdste heet ${j ? j.name : 'nog niets'} en huilt alsof ${j && !j.male ? 'zij' : 'hij'} het weet. ${oud}` : S.people.length ? `Geen honderd. Wel ${Math.max(0, S.people.length - 5)} mensen die er zonder die vijf nooit waren geweest. ${oud}` : 'In het gras ligt nog een kam. Verder is er alleen wind.'; } });

/* ================================================================== 2. the night is coming */
const NACHT = { jaar: 11.75, lang: 3.75, vangst: 0.115 }, nachtWacht = () => doelLoopt() && S.doel.k === 'nacht' && !S.doel.d.n0;       /* years until the night (just after the twelfth harvest), how long it lasts, and the part of what they eat that hunters and ice fishers still find */
/* the key to this one is talking: a country whose ruler has been persuaded to save grain builds barns for twice as long, and the closer the night, the better they listen */
{ const f = storeDays; storeDays = function (t) { const v = f(t); return nachtWacht() && pol(S.rById.get(t.realm), 'graan') ? v * 2.1 : v; }; }
{ const f = wantFields; wantFields = function (t) { const v = f(t); return nachtWacht() && pol(S.rById.get(t.realm), 'graan') ? Math.ceil(v * 1.5) : v; }; }
{ const f = Audience.chance1; Audience.chance1 = function (r, k, what, arg) { const c = f.call(this, r, k, what, arg); return what === 'graan' && nachtWacht() ? clamp(c + 0.12 + 0.03 * doelJaar(), 0.1, 0.97) : c; }; }
{ const f = Audience.wishes; Audience.wishes = function (id) { const L = f.call(this, id); if (nachtWacht()) for (const q of L) if (q.k === 'graan') q.w = 30; return L; }; }
const nachtTaal = () => S.realms.filter(r => r.alive !== false && !(r.policy && r.policy.graan > S.time) && Audience.ruler(r)).sort((a, b) => b.pop - a.pop)[0];
DOELEN.push({ k: 'nacht', n: 'De Lange Nacht komt', ic: 't_nacht', zin: 'Over twaalf jaar dooft de zon. Zorg dat ze klaar zijn.', uitleg: 'Bijna vier jaar lang groeit er niets en eten ze wat in de schuren ligt. Praat met de vorsten, zegen de oogst. In het donker kun jij alleen nog kijken.', regel: 'Geen nieuwe mensen, en in de nacht geen krachten.',
  wereld: { seed: 31, W: 112, H: 144, kind: 'continent', climate: 'gematigd', ages: 0 }, jaren: 0, sterren: [0.75, 0.9, 0.97], ster: ['Driekwart ziet de zon terug', '90 van de 100 zien de zon terug', '97 van de 100 zien de zon terug'],
  niet: d => d.n0 ? { alles: 'Het is nacht. Je kunt nu alleen kijken.', tijd: 'Zelfs jij krijgt de zon nu niet terug.' } : { mensen: DOELWEG.mensen, leven: DOELWEG.mensen, tijd: DOELWEG.zon },
  begin(d) { const N = []; for (const r of [0, 2, 4]) { const P = doelPlek(r, { min: 400, ver: 900 }); if (P) { doelMensen(r, P, 10); N.push(P); } } d.f = -1; const P = N[0] || { x: G.W / 2, y: G.H / 2 }; addLog('t_nacht', 'Een sterrenkijker telt de dagen en schrikt. Over twaalf jaar komt de zon niet meer op', P.x, P.y, BIG(9)); },
  dag(d, y) {
    const t = doelDorp(), nw = (k, at, txt) => { if (!d[k] && y >= at && t) { d[k] = 1; addLog('maan', txt(t), t.x, t.y, k === 'c' ? BIG(4) : 2); } };
    nw('a', 4, t => `In ${t.name} lachen ze om de sterrenkijker. Hij kocht gisteren vier zakken zout`); nw('b', 8, t => `De avonden in ${t.name} worden korter. Oude mensen kijken naar hun schuren`); nw('c', 11, () => 'De vogels vertrekken. Allemaal, en allemaal tegelijk');
    if (y >= NACHT.jaar && !d.n0) { d.n0 = Math.max(1, S.people.length); d.t1 = S.time; d.f = S.towns.reduce((n, t) => n + t.food, 0); ageSet('nacht', NACHT.lang); S.pleas = []; }
  },
  /* nothing grows in this night. Hunters and ice fishers bring home a small part of what is eaten; whatever comes in beyond that is not there. Villages may still share */
  stap(d, dt) { if (!d.n0 || ageNow() !== 'nacht') return; let n = 0, e = 0; for (const t of S.towns) { n += t.food; e += t.eat; } d.v = Math.min(e * 0.5, (d.v || 0) + e * NACHT.vangst * dt / DAY); if (n > d.f) { const ok = Math.min(n - d.f, d.v); d.v -= ok; if (n > d.f + ok + 0.01) { const q = (d.f + ok) / n; for (const t of S.towns) t.food *= q; } d.f += ok; } else d.f = n; for (const p of S.people) if (p.sat <= 0) p.hp = Math.min(p.mhp, p.hp + dt / DAY * p.mhp * 0.5 * (0.15 + 0.72 * hash2(p.id, 7)));       /* they share the last crumbs: who is tough holds out for a week, others only two days */
    if (S.pleas && S.pleas.length) S.pleas.length = 0; },
  klaar: d => !d.n0 ? Math.min(0.5, (S.time - S.doel.t0) / YEAR / NACHT.jaar * 0.5) : ageNow() !== 'nacht' ? 1 : Math.min(0.99, 0.5 + (S.time - d.t1) / YEAR / NACHT.lang * 0.49), mis: d => !!d.n0 && S.people.length < d.n0 * 0.75 || !S.people.length, maat: d => d.n0 ? S.people.length / d.n0 : 0,
  stand(d) { const k = Math.round(NACHT.lang * 4); if (d.n0) { const j = Math.max(0, Math.ceil((d.t1 + NACHT.lang * YEAR - S.time) / DAY)); return `${S.people.length} van de ${d.n0} leven nog, ${j === 1 ? 'nog één dag' : `nog ${j} dagen`} donker`; } const j = Math.max(1, Math.ceil(NACHT.jaar - (S.time - S.doel.t0) / YEAR)); return S.towns.length ? `${cap1(nogJaar(j))} licht. Eten voor ${Math.min(k, Math.floor(doelSchuur()))} van de ${k} dagen` : `${cap1(nogJaar(j))} licht`; },
  tip(d) { if (d.n0) return ''; const r = nachtTaal(); if (r) return `${Audience.ruler(r).name} spaart geen graan. Ga eens praten.`; let t = null, m = 99; for (const q of S.towns) { const v = q.food / Math.max(1, q.eat) * 1.5; if (v < m) { m = v; t = q; } } if (!t) return 'Eerst moeten ze een dorp hebben.'; return m < NACHT.lang * 4 ? `${t.name} heeft het minst. Zegen de oogst.` : 'De schuren zijn vol. Kijk nu naar de zieken.'; },
  nieuws: [[/^Een sterrenkijker telt de dagen en schrikt\. /, () => ['een sterrenkijker', 'telde', 'de dagen en schrok: over twaalf jaar zou de zon niet meer opkomen']], [/^De vogels vertrekken\. Allemaal/, () => ['de vogels', 'vertrokken', 'allemaal tegelijk. Iedereen keek ze na, en daarna naar de schuren']]],
  boek: ok => ok ? ['de mensen', 'zagen', 'de zon terugkomen. Ze hadden op tijd naar de sterrenkijker geluisterd'] : ['de schuren', 'waren', 'eerder leeg dan de nacht'],
  ja: d => `De zon is terug, en ${S.people.length} van de ${d.n0} mensen staan buiten`, nee: d => 'De nacht duurt nog voort, en meer dan een kwart is er niet meer',
  slot(d, won) { const t = doelDorp(); return won ? `Niemand juicht. Ze staan met hun ogen dicht in het licht, en iemand in ${t ? t.name : 'het dorp'} begint zacht te lachen. Het sterftegetal van de sterrenkijker klopte niet. Daar is hij blij om.`.replace('Het sterftegetal van de sterrenkijker klopte niet. Daar is hij blij om.', 'De sterrenkijker had op minder gerekend.') : `De schuren waren eerder leeg dan de nacht. In ${t ? t.name : 'het laatste dorp'} branden ze de stoelen op, en zingen ze voor wie nog wakker is.`; } });

/* ================================================================== 3. after the bomb */
const ASTWAALF = 12, asNu = () => (S.fallout || []).find(f => !f.spot && f.until > S.time), asZiek = () => { const f = asNu(); return f ? S.people.filter(p => p.sick > 0 && dist2(p.x, p.y, f.x, f.y) < f.r * f.r) : []; };
DOELEN.push({ k: 'as', n: 'Na de bom', ic: 'kernbom', zin: 'Twaalf overlevers en een krater. Word weer een volk van 150.', uitleg: 'Hier stond een stad. Nu ligt er as, en wie daarin loopt wordt ziek. Zieken gaan dood als jij niets doet. Je hebt 40 jaar.', regel: 'Geen nieuwe mensen neerzetten.',
  wereld: { seed: 62, W: 112, H: 144, kind: 'continent', climate: 'gematigd', ages: 0 }, jaren: 40, sterren: [1, 2, 3], ster: ['150 mensen binnen 40 jaar', 'Binnen 34 jaar', 'En niemand van de twaalf sterft aan het as'], niet: () => ({ mensen: DOELWEG.mensen, leven: DOELWEG.mensen }),
  begin(d) {
    const n0 = S.log.length, a0 = S.annals ? S.annals.length : 0, C = doelPlek(0, { min: 1500, ok: (x, y) => x > 26 && y > 26 && x < G.W - 27 && y < G.H - 27 }) || doelPlek(0), f = detonate({ k: 'atoom', x: C.x, y: C.y, r: 9 }); S.shocks = []; S.later = (S.later || []).filter(q => q.k === 'gedenksteen' || q.k === 'plaatsnaam'); S.log.length = n0; if (S.annals) S.annals.length = a0; S.strikes = []; S.blow = null; S.miracle = null;
    d.naam = placeName(0, {}, S.names); S.names.add(d.naam); f.gone = d.naam; f.names = [d.naam]; f.race = 0; const s = S.scars && S.scars.find(s => s.id === f.id); if (s) { s.gone = d.naam; s.race = 0; }
    disc(C.x, C.y, 19, (i, x, y, q) => { if (!isWater(G.terr[i]) && G.cost[i] > 0 && !G.bld[i] && chance(0.2 * (1.2 - q / 19))) setFeat(i, F.RUIN, 200); }, 9.8);          /* what is left of the houses */
    const P = doelPlek(0, { min: 900, ver: 0, ok: (x, y) => { const q = dist(x, y, C.x, C.y); return q > 13 && q < 19; } }) || doelPlek(0, { min: 900, ver: 0, ok: (x, y) => { const q = dist(x, y, C.x, C.y); return q > 19 && q < 34; } }) || doelPlek(0), L = doelMensen(0, P, ASTWAALF); d.p = L.map(p => p.id); d.as = 0; for (const p of L) { p.grief = DAY; p.hist = []; life(p, `was net buiten de muren toen ${d.naam} verdween`); if (chance(0.3)) p.sick = 2; }
    addLog('kernbom', `Van ${d.naam} is alleen een krater over. ${cap1(telW(L.length))} mensen kruipen uit het as`, P.x, P.y, BIG(9.5));
  },
  /* the sickness of the ash is not a cold: who is still not healed after a day may die of it */
  dag(d) { const was = new Set(d.z || []), L = asZiek(); d.z = L.map(p => p.id); for (const p of L) if (was.has(p.id) && chance(0.26)) { if (d.p.includes(p.id)) d.as++; die(p, 'straling'); } },
  klaar: () => S.people.length / 150, mis: () => !S.people.length, maat: (d, y) => y > 34 ? 1 : d.as ? 2 : 3, stand: (d, j) => `${S.people.length} van de 150 mensen, ${nogJaar(j)}`,
  tip(d) { const t = doelDorp(), z = asZiek().length; if (z) return `${z === 1 ? 'Er is iemand' : `Er zijn er ${telW(z)}`} ziek van het as. Genees ze snel.`; if (!t) return 'Ze zoeken een plek zonder as.'; if (t.hunger || t.food < t.eat * 1.5) return 'Ze hebben honger. Een goede oogst helpt.'; if (asNu() && dist2(t.x, t.y, asNu().x, asNu().y) < asNu().r * asNu().r) return 'Genezing laat ook het as sneller verdwijnen.'; return 'Vruchtbare jaren brengen kinderen.'; },
  mijl: [[0.2, () => 'Dertig mensen. Ergens wordt weer gehamerd, en iemand fluit daarbij'], [0.5, d => `Vijfenzeventig. De kinderen vragen wat ${d.naam} was`], [0.8, () => 'Honderdtwintig. Er is weer een markt, en er is weer ruzie over de prijs van kool']],
  nieuws: [[/^Van (.+) is alleen een krater over\. (.+) mensen kruipen uit het as$/, m => [`van ${m[1]}`, 'bleef', `alleen een krater over. ${m[2]} mensen kropen uit het as`]]],
  boek: ok => ok ? ['rond de krater', 'woonden', 'weer honderdvijftig mensen'] : ['rond de krater', 'bleef', 'het stil'],
  ja: () => `Er wonen weer honderdvijftig mensen rond de krater`, nee: () => S.people.length ? `Er wonen ${S.people.length} mensen, en het as heeft gewonnen van de tijd` : 'In het as staat geen voetstap meer',
  slot(d, won) { const L = doelLeven(d.p), oud = L.length > 1 ? `Van de twaalf leven er nog ${telW(L.length)}.` : L.length ? `Van de twaalf leeft alleen ${L[0].name} nog.` : 'De twaalf zelf zijn er niet meer.'; return won ? `Waar ${d.naam} stond, groeit gras. Kinderen spelen er verstoppertje, en de ouderen kijken dan even de andere kant op. ${oud}` : S.people.length ? `Ze zijn er nog, en dat is meer dan iemand had durven denken. ${oud}` : `De laatste schreef in het as: wij waren van ${d.naam}. Toen kwam de wind.`; } });
