'use strict';
/* Feuds between royal houses. A murder, a broken promise, a lost town or a stolen throne is not forgotten when the people of that day are dead: whoever becomes the head of the house inherits it. It ends with a wedding,
   a great gesture, a god who asks for it, or because nobody remembers what it was about.
   S.vetes = [{ id, a: the house that was wronged, b: the house that did it, v: heat 0..100, t, why: how it began (HFWRONG), deeds: [[time, sentence, kind]], n: {kind: how often}, ga, gb: how often it went to a next generation on both sides,
                ha, hb: the heads now, nx: next deed, lv: two who are in love in spite of it, end, how }]
   For the screens: houseFeudInfo(house id), houseFeud(house id, house id) */
const HFWRONG = { moord: 62, duel: 34, verbannen: 40, belofte: 32, stad: 22, hoofdstad: 44, gesneuveld: 36, troon: 40, tak: 42 }, HFFADE = [1.3, 0.55, 0.4, 1.1, 2.4];
const houseFeud = (x, y) => (S.vetes && x !== y && S.vetes.find(f => !f.end && (f.a === x && f.b === y || f.a === y && f.b === x))) || null, houseFeuds = id => (S.vetes || []).filter(f => f.a === id || f.b === id);
/* who speaks for a house: the one on the throne, or else the oldest grown-up */
function headOfHouse(h) { if (!h) return null; const z = thronesOf(h)[0], k = z && S.pById.get(z.p); return k || houseFolk(h).filter(isAdult).sort((a, b) => a.born - b.born)[0] || null; }
/* how long it is going on: 'negen jaar' or 'drie generaties' */
const hfYears = f => Math.max(1, Math.round(((f.end || S.time) - f.t) / YEAR)), hfGen = f => 1 + Math.min(Math.max(f.ga, f.gb), Math.floor(hfYears(f) / 13)), hfSay = f => { const y = hfYears(f); return hfGen(f) > 1 ? `${tel1(hfGen(f))} generaties` : y === 1 ? 'een jaar' : `${tel1(y)} jaar`; };
function hfNote(f, kind, text) { f.deeds.push([Math.round(S.time), text, kind]); if (f.deeds.length > 9) f.deeds.splice(1, 1); f.n[kind] = (f.n[kind] || 0) + 1; }
/* doer did something to hurt: both are houses, and text is what people will tell about it */
function hfAdd(doer, hurt, kind, text, x, y) {
  if (!doer || !hurt || doer === hurt || doer.end || hurt.end) return null; if (!S.vetes) S.vetes = []; let f = houseFeud(doer.id, hurt.id); const n = HFWRONG[kind] || 10, now = S.time; if (f) { f.v = Math.min(100, f.v + n * 0.6 * (1.3 - f.v / 100)); hfNote(f, kind, text); return f; }
  const on = S.vetes.filter(q => !q.end).sort((p, q) => p.v - q.v), max = clamp(Math.ceil((S.houses || []).filter(h => !h.end).length / 3), 1, 5); if (n < 20 || kind === 'stad' && !chance(0.4)) return null; if (on.length >= max) { if (n < 34 || on[0].v > n * 0.6) return null; hfEnd(on[0], 'vergeten'); }
  const ha = headOfHouse(hurt), hb = headOfHouse(doer); S.vetes.push(f = { id: S.nid++, a: hurt.id, b: doer.id, v: n, t: now, why: kind, deeds: [], n: {}, ga: 0, gb: 0, ha: ha ? ha.id : 0, hb: hb ? hb.id : 0, nx: now + YEAR * (2 + rnd() * 4), lv: null, end: 0, how: '' }); hfNote(f, kind, text); if (S.vetes.length > 30) { const i = S.vetes.findIndex(q => q.end); if (i >= 0) S.vetes.splice(i, 1); }
  addLog('ruzie', `Vete tussen ${hN(hurt)} en ${hN(doer)}: ${text}`, x || 0, y || 0, BIG(3), ha ? ha.id : 0); return f;
}
/* called from 49_troon.js: somebody was poisoned, killed in a duel or driven out, or a family broke in two */
function houseWrong(kind, doer, victim) { const a = houseBy(doer.hu), b = houseBy(victim.hu), t = S.tById.get(victim.town) || victim; hfAdd(a, b, kind, kind === 'moord' ? `${doer.name} liet ${victim.name} vergiftigen` : kind === 'duel' ? `${doer.name} doodde ${victim.name} in een duel` : kind === 'tak' ? `${doer.name} en ${victim.name} wilden allebei de troon` : `${doer.name} joeg ${victim.name} het land uit`, t.x, t.y); }
/* a town is taken from a realm */
{ const f = capture; capture = function (t, R, a, w, how) { const old = S.rById.get(t.realm), ho = old && crownOf(old) && houseBy(crownOf(old).hu), k = crownOf(R), cap = !!old && old.cap === t.id, out = f(t, R, a, w, how); if (ho && k && k.hu && t.realm === R.id) hfAdd(houseBy(k.hu), ho, cap ? 'hoofdstad' : 'stad', `${rN(R)} nam ${t.name}`, t.x, t.y); return out; }; }
/* a ruler, or a child of a ruler, falls in battle */
{ const f = die; die = function (p, why, by, ...r) { const h = !p.dead && why === 'strijd' && by && by !== p && p.hu && houseBy(p.hu), nm = h ? royalName(p) : '', royal = nm && nm !== p.name, o = royal && S.rById.get(sideOf(by)), k = o && crownOf(o), rule = p.job === 'vorst', x = p.x, y = p.y, out = f(p, why, by, ...r); if (k && k.hu && p.dead && (rule || houseFeud(k.hu, h.id) || chance(0.3))) hfAdd(houseBy(k.hu), h, 'gesneuveld', `${nm} sneuvelde tegen ${rN(o)}`, x, y); return out; }; }
/* somebody of another family takes the throne while the old ruler is still alive */
{ const f = crown; crown = function (r, p) { const k = r.ruler && S.pById.get(r.ruler), out = f(r, p); if (k && k !== p && k.hu && p.hu && k.hu !== p.hu && inherits(r) && !r.reg) hfAdd(houseBy(p.hu), houseBy(k.hu), 'troon', `${p.name} nam de troon van ${k.name}`, p.x, p.y); return out; }; }
/* a wedding that does not go on */
{ const f = wedBroken; wedBroken = function (w, p, q, x, y, why) { const a = houseBy(w.h1), b = houseBy(w.h2), left = p.spouse || !q.spouse && hash2(w.id, 4) < 0.5; f(w, p, q, x, y, why); if (a && b && (houseFeud(a.id, b.id) || chance(0.6))) hfAdd(left ? a : b, left ? b : a, 'belofte', `het huwelijk van ${p.name} en ${q.name} ging niet door`, p.x, p.y); }; }

/* ------------------------------------------------------------------ what they do to each other, every people in its own way: [now, how it is told later]. {t} = a village of the others */
const HFDEED = [
  [['laat in alle herbergen van {t} een spotlied zingen', 'liet in alle herbergen van {t} een spotlied zingen'], ['laat midden in de nacht de paarden van {t} los', 'liet midden in de nacht de paarden van {t} los'], ['stuurt een lege kist naar {t}, met een briefje erin', 'stuurde een lege kist naar {t}, met een briefje erin']],
  [['laat in een nacht alle bloemen in {t} verwelken', 'liet in een nacht alle bloemen in {t} verwelken'], ['hangt zwarte linten in de bomen rond {t}', 'hing zwarte linten in de bomen rond {t}'], ['stuurt {t} een lied dat niemand meer uit zijn hoofd krijgt', 'stuurde {t} een lied dat niemand meer uit zijn hoofd kreeg']],
  [['schrijft met grote letters op de poort van {t} wat ze daar nog schuldig zijn', 'schreef met grote letters op de poort van {t} wat ze daar nog schuldig waren'], ['laat het bier van {t} zuur worden', 'liet het bier van {t} zuur worden'], ['graaft een gang tot onder de schatkamer van {t}', 'groef een gang tot onder de schatkamer van {t}']],
  [['gooit een dode geit over het hek van {t}', 'gooide een dode geit over het hek van {t}'], ['laat de hele nacht trommelen voor {t}', 'liet de hele nacht trommelen voor {t}'], ['eet het feestmaal van {t} op en laat de botten liggen', 'at het feestmaal van {t} op en liet de botten liggen']],
  [['ruilt al het zout van {t} om voor suiker', 'ruilde al het zout van {t} om voor suiker'], ['bindt in {t} alle schoenen aan elkaar', 'bond in {t} alle schoenen aan elkaar'], ['schildert een snor op het standbeeld van {t}', 'schilderde een snor op het standbeeld van {t}']],
];
/* 'laat het bier van Askamp zuur worden' -> ['liet', 'het bier van Askamp zuur worden'], for the story (js/48_story.js) */
function hfTold(s) { for (const L of HFDEED) for (const [a, b] of L) { const [p, q] = a.split('{t}'); if (s.startsWith(p) && s.endsWith(q) && s.length > p.length + q.length) { const z = b.replace('{t}', s.slice(p.length, s.length - q.length)), i = z.indexOf(' '); return [z.slice(0, i), z.slice(i + 1)]; } } const i = s.indexOf(' '); return ['deed', 'iets terug']; }
CAUSE.vete2 = 'werd vermoord om een oude vete';
const hfHot = p => (has(p, 'drift') ? 0.5 : 0) + (has(p, 'wreed') ? 0.5 : 0) + (has(p, 'ambitie') ? 0.2 : 0) - (has(p, 'vrede') ? 0.8 : 0) - (has(p, 'wijs') ? 0.2 : 0);
function hfDeed(f) {
  const a = houseBy(f.a), b = houseBy(f.b), ha = headOfHouse(a), hb = headOfHouse(b); if (!ha || !hb) return; const ta = hfHot(ha) + rnd() * 0.8, tb = hfHot(hb) + rnd() * 0.8, flip = tb > ta + 0.15, x = flip ? hb : ha, y = flip ? ha : hb, hx = flip ? b : a, hy = flip ? a : b, t = S.tById.get(y.town), fun = x.race === RACE_GNOME; if (!t || !x.town) return;
  /* two who would rather have peace */
  if (Math.max(ta, tb) < 0.3 && f.v < 62 && chance(0.4)) { hfEnd(f, 'gebaar', x, y); return; } const grown = h => houseFolk(h).filter(z => isAdult(z) && !isOld(z) && !z.army && !z.trip && !z.sick && z.town && !z.held), cruel = has(x, 'wreed') || has(x, 'ambitie') && f.v > 55;
  /* two who do not care about it at all */
  if (!f.lv && (hfGen(f) > 1 || S.time - f.t > YEAR * 14) && chance(0.2)) { const m = courtMatch(grown(a).filter(weddable), grown(b).filter(weddable)); if (m) { const [p, q] = m; f.lv = [p.id, q.id]; for (const [u, v] of [[p, q], [q, p]]) life(u, `schreef in het geheim brieven aan ${v.name}, van de andere familie`); addLog('hart', `In het geheim schrijven ${p.name} van ${hN(a)} en ${q.name} van ${hN(b)} elkaar brieven. Hun families hebben al ${hfSay(f)} ruzie`, p.x, p.y, 2, p.id); later('vetelief', 2.4 + rnd() * 3, p.x, p.y, { f: f.id }); return; } }
  /* somebody is sent in the dark */
  if (cruel && !fun && f.v > 40 && chance(0.34)) {
    const C = houseFolk(hy).filter(p => !p.army && !p.held && p.town && isAdult(p)), v = C.length > 1 && pick(C); if (v) {
      const u = S.tById.get(v.town) || t; if (chance(v.hero ? 0 : 0.3)) { const nm = royalName(v); hfNote(f, 'moord', `${x.name} liet ${v.name} vermoorden`); f.v = Math.min(100, f.v + 30 * (1.3 - f.v / 100)); addLog('schedel', `${cap1(nm)} van ${hN(hy)} wordt 's nachts vermoord in ${u.name}. Iedereen kijkt naar ${hN(hx)}`, v.x, v.y, BIG(3.4), v.id); life(x, `liet ${v.name} vermoorden, zegt men`); v.hp = 0; die(v, 'vete2'); }
      else { f.v = Math.min(100, f.v + 12 * (1.3 - f.v / 100)); hfNote(f, 'poging', `${x.name} wilde ${v.name} laten vermoorden`); addLog('zwaard', `In ${u.name} pakken ze iemand met een mes, vlak bij ${v.name}. Na lang vragen valt de naam van ${x.name}`, v.x, v.y, 2, v.id); } return; }
  }
  /* two young ones meet, and it gets out of hand */
  if (f.v > 30 && chance(0.26)) {
    const L = grown(hx), M = grown(hy), p = L.length && pick(L), q = M.length && pick(M); if (p && q) { const m = ringMight(p), n = ringMight(q), win = chance(clamp(m / (m + n), 0.15, 0.85)) ? p : q, lose = win === p ? q : p, soft = p.race === RACE_GNOME || q.race === RACE_GNOME, dood = !soft && chance(0.2); f.v = Math.min(100, f.v + (dood ? 24 : 6) * (1.3 - f.v / 100)); hfNote(f, 'duel', `${win.name} ${dood ? 'doodde' : 'versloeg'} ${lose.name} in een duel`);
      fx('hit', p.x, p.y); addLog('zwaard', `${p.name} en ${q.name} ${soft ? 'gooien elkaar in de sloot' : 'vechten een duel'} om de oude vete. ${win.name} wint${dood ? `, ${lose.name} staat niet meer op` : ''}`, p.x, p.y, 2, win.id); life(win, `won van ${lose.name}, om een oude vete`); if (dood) { lose.hp = 0; die(lose, 'duel', win); } else { if (!soft) lose.hp = Math.max(lose.mhp * 0.3, lose.hp - lose.mhp * 0.4); life(lose, `verloor van ${win.name}, om een oude vete`); } return; }
  }
  const [now, then] = pick(HFDEED[x.race]); f.v = Math.min(100, f.v + 7 * (1 - f.v / 100)); hfNote(f, 'plagerij', `${x.name} ${then.replace('{t}', t.name)}`); for (const p of t.people) p.mood = Math.max(5, p.mood - 3); const A1 = realmOf(x), B1 = realmOf(y); if (A1 && B1 && A1 !== B1) addMod(A1.id, B1.id, 'pesterijen', -4); addLog('ruzie', `${HN_(hx)} ${now.replace('{t}', t.name)}`, t.x, t.y, fresh('vetedaad' + f.id, 9) ? 2 : 1, x.id);
}
/* the letters are found, or they marry in spite of everything */
LATER.vetelief = z => {
  const f = (S.vetes || []).find(q => q.id === z.f); if (!f || f.end || !f.lv) return; const p = S.pById.get(f.lv[0]), q = S.pById.get(f.lv[1]); f.lv = null; if (!p || !q || !weddable(p) || !weddable(q)) return; const a = houseBy(f.a), b = houseBy(f.b), x = realmOf(p), y = realmOf(q), ha = headOfHouse(a), hb = headOfHouse(b), t = S.tById.get(p.town); if (!x || !y || !t || !ha || !hb) return;
  if (x !== y && rel(x.id, y.id).war || chance(clamp(0.34 + (hfHot(ha) + hfHot(hb)) * 0.2 + f.v / 400, 0.1, 0.8))) { f.v = Math.min(100, f.v + 4); hfNote(f, 'verbod', `${p.name} en ${q.name} mochten elkaar niet meer zien`); for (const u of [p, q]) { u.mood = Math.max(5, u.mood - 30); u.grief = S.time + DAY * 2; } addLog('hart', `De brieven van ${p.name} en ${q.name} worden gevonden. Ze mogen elkaar nooit meer zien`, p.x, p.y, 2, p.id); return; }
  if (x === y) { marry(p, q); hfEnd(f, 'trouw', p, q); return; } if (makeWed(x, y, p, q, 'vete')) addLog('hart', `${p.name} en ${q.name} willen trouwen, vete of geen vete. In ${t.name} weten ze niet waar ze moeten kijken`, p.x, p.y, 2, p.id);
};
/* once a day: it cools down, it is inherited, something happens */
function hfDay(f) {
  const a = houseBy(f.a), b = houseBy(f.b), gone = !a || a.end ? f.a : !b || b.end ? f.b : 0; if (gone) { const o = houseBy(gone === f.a ? f.b : f.a), g = houseBy(gone), h = o && headOfHouse(o); f.end = S.time; f.how = 'uitgestorven'; if (o && g && f.end - f.t > YEAR * 8 && !houseFeuds(gone).some(q => q.t < f.t && (!q.end || q.end > S.time - DAY * 2))) addLog('ziel', `Van ${hN(g)} is niemand meer over. De vete met ${hN(o)} is voorbij, na ${hfSay(f)}`, h ? h.x : 0, h ? h.y : 0, hfGen(f) > 2 ? 2 : 1, h ? h.id : 0); return; }
  f.v = Math.max(0, f.v - (HFFADE[a.k] + HFFADE[b.k]) / 8);
  for (const [k, g, h, o] of [['ha', 'ga', a, b], ['hb', 'gb', b, a]]) {
    const n = headOfHouse(h); if (!n || n.id === f[k]) continue; const old = kinOf(f[k]); f[k] = n.id; if (!old || !old.dead) continue; if (/^(zoon|dochter|klein|achter|neef|nicht)/.test(kinWord(n, old))) f[g]++; const mild = has(n, 'vrede') || has(n, 'teer'), wild = has(n, 'drift') || has(n, 'wreed'); f.v = clamp(f.v * (mild ? 0.55 : wild ? 1.12 : 0.9), 0, 100); life(n, `erfde de vete met ${hN(o)}`);
    if (mild && f.v > 12) addLog('hand', `${n.name} heeft geen zin in de oude vete met ${hN(o)}. Maar nog niet iedereen in de familie is zover`, n.x, n.y, 1, n.id); else if (f.v > 30) addLog('ruzie', f.v > 58 ? `${n.name} zweert bij het graf van ${old.name}: ${hN(o)} zal boeten` : `${n.name} erft van ${old.name} de vete met ${hN(o)}`, n.x, n.y, 2, n.id);
  }
  if (f.v < 7) { hfEnd(f, 'vergeten'); return; } if (S.time < f.nx) return; f.nx = S.time + YEAR * (3 + rnd() * 6) / (0.5 + f.v / 90); const x = realmOf(headOfHouse(a) || {}), y = realmOf(headOfHouse(b) || {}); if (x && y && x !== y && atWar(x.id, y.id)) return; hfDeed(f);
}
/* it is over. how: 'bruiloft' (on the feast of p and q) | 'trouw' (p and q marry in the same country) | 'gebaar' (p reaches out to q) | 'god' (p listened) | 'vergeten' */
function hfEnd(f, how, p, q) {
  f.end = S.time; f.how = how; f.lv = null; if (f.deeds.length > 5) f.deeds = f.deeds.slice(0, 1).concat(f.deeds.slice(-4)); const a = houseBy(f.a), b = houseBy(f.b), A1 = hN(a), B1 = hN(b), g = hfSay(f), w = p || headOfHouse(a) || { x: 0, y: 0, id: 0 }, x = realmOf(headOfHouse(a) || {}), z = realmOf(headOfHouse(b) || {});
  addLog(how === 'vergeten' ? 'ziel' : 'hand', how === 'bruiloft' ? `Op de bruiloft van ${p.name} en ${q.name} leggen ${A1} en ${B1} hun vete bij, na ${g}` : how === 'trouw' ? `${p.name} en ${q.name} trouwen. De vete tussen ${A1} en ${B1} is voorbij, na ${g}` : how === 'gebaar' ? `${cap1(royalName(p))} geeft ${royalName(q)} een hand. De vete tussen ${A1} en ${B1} is voorbij, na ${g}` : how === 'god' ? `Een stem van boven vraagt om vrede, en ${royalName(p)} luistert. De vete tussen ${A1} en ${B1} is voorbij, na ${g}`
    : `Niemand weet nog waarom ${A1} en ${B1} ruzie hadden. De vete is voorbij, na ${g}`, w.x, w.y, how === 'vergeten' ? 2 : hfGen(f) > 1 ? BIG(4.2) : 2, w.id);
  for (const m of [p, q]) if (m) life(m, how === 'bruiloft' || how === 'trouw' ? 'trouwde een oude vete weg' : 'maakte een eind aan een oude vete'); if (x && z && x !== z) { addMod(x.id, z.id, 'een bijgelegde vete', how === 'vergeten' ? 6 : 24, 0.99); const L = rel(x.id, z.id); if (how !== 'vergeten') L.truce = Math.max(L.truce, S.time + YEAR * 8); }
}
/* for the story: how it once began and what came after it, told at the end. t = the moment it ended */
const HFCOUNT = { moord: ['een moord', 'moorden'], poging: ['een mislukte moord', 'mislukte moorden'], duel: ['een duel', 'duels'], oorlog: ['een oorlog', 'oorlogen'], plagerij: ['een pesterij', 'pesterijen'], stad: ['een verloren stad', 'verloren steden'], hoofdstad: ['een verloren hoofdstad', 'verloren hoofdsteden'], gesneuveld: ['een dode op het slagveld', 'doden op het slagveld'], verbannen: ['een verbanning', 'verbanningen'], belofte: ['een gebroken belofte', 'gebroken beloftes'], troon: ['een verloren troon', 'verloren tronen'] };
/* how much such a feud matters in the book: the longer it lasted, the more */
const hfAt = (t, end, text) => { const L = (S.vetes || []).filter(q => Math.abs((end ? q.end : q.t) - t) < 2), n = id => (houseBy(id) || { n: '?' }).n; return L.find(q => text.includes(n(q.a)) && text.includes(n(q.b))) || L[0]; };
const hfWeight = (e, end) => { const f = hfAt(e.t, end, e.text), g = f ? hfGen(f) : 1; return end ? 2.5 + g * 0.9 : 2.3 + g * 0.8; };
function hfTale(e) {
  const f = hfAt(e.t, 1, e.text); if (!f || !f.deeds.length) return []; const L = []; for (const k in HFCOUNT) { const n = (f.n[k] || 0) - (k === f.why ? 1 : 0); if (n > 0) L.push(n === 1 ? HFCOUNT[k][0] : `${tel1(n)} ${HFCOUNT[k][1]}`); }
  return [`Zo was het ooit begonnen: ${f.deeds[0][1]}.`, ...(L.length ? [`Daarna ${L.length > 1 || !/^een /.test(L[0]) ? 'kwamen' : 'kwam'} er nog ${lijst(L.slice(0, 4))}.`] : [])];
}
/* two realms whose rulers have a feud do not like each other, and it is a reason for war */
const hfRealms = (A1, B1) => { const p = A1 && crownOf(A1), q = B1 && crownOf(B1); return p && q && p.hu && q.hu ? houseFeud(p.hu, q.hu) : null; };
{ const f = relReasons; relReasons = function (A1, B1) { const o = f(A1, B1), z = S.vetes && S.vetes.length && hfRealms(A1, B1); if (z) o.push({ n: 'vete tussen de vorstenhuizen', v: -Math.round(6 + z.v * 0.28) }); return o; }; }
{ const f = declareWar; declareWar = function (a, b, why, o) { const z = hfRealms(a, b); if (z && z.v > 40 && /afkeer|machtshonger|oud zeer|mogen elkaar niet|oude oorlogswonden/.test(why)) why = 'vete tussen de vorstenhuizen'; const w = f(a, b, why, o); if (w && z) { z.v = Math.min(100, z.v + 8); hfNote(z, 'oorlog', `${rN(a)} verklaarde de oorlog aan ${rN(b)}`); } return w; }; }
/* a wedding across a feud ends it; a town that is given back, or bread in a bad time, takes the sting out of it */
{ const f = feastBegin; feastBegin = function (w, p, q, ...r) { const z = houseFeud(w.h1, w.h2), out = f(w, p, q, ...r); if (z && !z.end) hfEnd(z, 'bruiloft', p, q); return out; }; }
function hfSoft(z, n, text, p, q) { z.v -= n; hfNote(z, 'gebaar', text); if (z.v < 20 && p && q) hfEnd(z, 'gebaar', p, q); }
{ const f = giveBack; giveBack = function (r, t) { const q = takenBy(r).find(z => z.t === t), z = q && hfRealms(r, q.o), a = crownOf(r), out = f(r, t); if (z && out && !z.end) hfSoft(z, 52, `${a.name} gaf ${t.name} terug`, a, crownOf(q.o)); return out; }; }
{ const f = cartArrive; cartArrive = function (p, k, a, b) { const out = f(p, k, a, b); if (k.k === 'aid' && S.vetes && S.vetes.length) { const x = S.rById.get(a.realm), y = S.rById.get(b.realm), z = x !== y && hfRealms(x, y); if (z) hfSoft(z, 16, `${a.name} stuurde eten naar het hongerige ${b.name}`, crownOf(x), crownOf(y)); } return out; }; }
DAILY.push(() => { if (S.vetes) for (const f of S.vetes) if (!f.end) hfDay(f); });

/* ------------------------------------------------------------------ in an audience: make up with that other family. The voices as in 49_spoils.js */
DEMAND.bijleg = 0.05; RAAD.bijleg = ['Leg de vete met {arg} bij', 'Vergeef {arg}']; RAADG.buren.push('bijleg'); RAADIC.bijleg = 'hand';
{ const f = Audience.wishes; Audience.wishes = function (id) { const o = f.call(this, id), r = S.rById.get(id); if (!o.length || !r || !S.vetes) return o; for (const q of S.realms) if (q !== r && q.alive && !q.mini && hfRealms(r, q)) o.push({ k: 'bijleg', arg: q.id, label: `Leg de vete met ${rN(q)} bij`, w: 8 }); return o; }; }
{ const f = Audience.chance1; Audience.chance1 = function (r, k, what, arg) { const c = f.call(this, r, k, what, arg); if (what !== 'bijleg') return c; const z = hfRealms(r, S.rById.get(arg)), h = (q, v) => has(k, q) ? v : 0; return clamp(c + 0.1 - (z ? z.v / 220 : 0) + [0, -0.08, -0.14, -0.06, 0.2][r.race] + h('vrede', 0.28) + h('wijs', 0.1) + h('teer', 0.12) - h('drift', 0.16) - h('wreed', 0.18), 0.02, 0.95); }; }
{ const f = Audience.effect; Audience.effect = function (r, k, what, arg) { if (what !== 'bijleg') return f.call(this, r, k, what, arg); const o = S.rById.get(arg), z = hfRealms(r, o); if (!z) return 'Er is geen vete meer om bij te leggen.'; life(k, 'hoorde een stem en volgde haar raad'); z.v -= 48; if (z.v < 24) { hfEnd(z, 'god', k, crownOf(o)); return `De vete met ${rN(o)} is voorbij.`; } const c = S.tById.get(r.cap) || k; hfNote(z, 'gebaar', `${k.name} stak een hand uit naar ${rN(o)}`); addMod(r.id, o.id, 'een uitgestoken hand', 14, 0.985); addLog('hand', `${cap1(jobName(k))} ${k.name} steekt een hand uit naar ${rN(o)}. De oude vete wordt minder`, c.x, c.y, 2, k.id); return 'De woede zakt, maar helemaal weg is zij nog niet.'; }; }
Praat.lees(`
== .ja_bijleg
m Mijn vader zou zich omdraaien. Maar goed. Ik schrijf {arg} een brief.
m U hebt gelijk. Mijn kinderen hoeven dit niet ook nog te erven.
e De doden vragen niets meer van ons. Laat {arg} weten dat het stil mag zijn.
e Een boom die alleen naar de wond kijkt, groeit krom. Goed.
d Hrm. Ik streep {arg} door. Eén keer. Met potlood.
d Goed. Maar ze betalen de hamer terug. Dan zijn we quitt.
o Ruzie met {arg} is oud. {v} weet niet meer wie begon. Goed, stoppen!
o {v} slaat {arg} op schouder. Zacht. Beetje zacht.
k O gelukkig! Ik vond het al zo vermoeiend om boos te blijven.
k Ik bak een taart voor {arg}, met heel grote letters erop: sorry.
== .nee_bijleg
m Er ligt bloed tussen ons en {arg}. Dat veegt u niet weg met woorden.
m Niet zolang ik leef. Vraag het mijn kinderen.
e Elfen vergeten niets. Ook {arg} niet. Juist {arg} niet.
e Het lied is nog niet uit. Nee.
d Bladzij twaalf, regel drie: {arg}. Niet betaald. Dus nee.
d Mijn opa was er boos om, mijn vader was er boos om. Ik ga niet de eerste zijn die ophoudt.
o {arg} begon! {v} maakt af! Nee!
o Vete is leuk. Vete houdt {v} warm in winter.
k Ze hebben iets heel gemeens gezegd over mijn oma! Nee!
k Eerst zij sorry. Dan ik sorry. Maar eerst zij.
`);

/* ------------------------------------------------------------------ for the screens: the feuds of this house, the ones that are still going on first
   [{ id, with: house id, name, arms, race, line, why, since, until, heat 0..100, heatName, generations, wars, mine: true when this house was wronged, deeds: [{year, text}], how }] */
function houseFeudInfo(id) {
  const HEAT = v => v > 70 ? 'brandt' : v > 42 ? 'broeit' : v > 20 ? 'smeult' : 'is bijna vergeten', HOW = { bruiloft: 'weggetrouwd', trouw: 'weggetrouwd', gebaar: 'bijgelegd met een hand', god: 'bijgelegd na een stem van boven', vergeten: 'vergeten', uitgestorven: 'uitgestorven' };
  return houseFeuds(id).sort((a, b) => (a.end ? 1 : 0) - (b.end ? 1 : 0) || b.v - a.v).map(f => { const o = houseBy(f.a === id ? f.b : f.a); return !o ? null : { id: f.id, with: o.id, name: houseTitle(o), arms: armsOf(o), race: o.k, line: f.end ? `voorbij in jaar ${yearOf(f.end)}: ${HOW[f.how] || ''}` : `${HEAT(f.v)}, sinds jaar ${yearOf(f.t)}${hfGen(f) > 1 ? `, al ${hfSay(f)} lang` : ''}`, why: f.deeds.length ? cap1(f.deeds[0][1]) : '', since: yearOf(f.t), until: f.end ? yearOf(f.end) : 0, heat: Math.round(f.v), heatName: f.end ? '' : HEAT(f.v), generations: hfGen(f), wars: f.n.oorlog || 0, mine: f.a === id, deeds: f.deeds.map(([t, text]) => ({ year: yearOf(t), text: cap1(text) })), how: f.how }; }).filter(Boolean);
}
