'use strict';
/* What becomes of a colony (skipper Sietske): the people who lived there already, and the day it wants to decide for itself.

   town.kol (38_kolonie.js) also has: b = 1 when the neighbours have been to have a look, wil = 0..100 how much they want to be free, e = how far that has come (1 they grumble, 2 they refuse to pay, 3 they fly
   their own flag), gul = until when the mother country is generous to them, vrij = since when they are free. It takes two or three generations. When the day comes the ruler at home lets them go with a feast, or sends
   his fleet: that depends on who he is and how his country is governed. */
const WILLOVE = [1, 0.85, 0.9, 1.35, 0.7];
/* how friendly somebody is by nature, about -1 .. 1 */
const mildness = p => p ? (has(p, 'charm') ? 0.35 : 0) + (has(p, 'vriend') ? 0.35 : 0) + (has(p, 'vrede') ? 0.55 : 0) + (has(p, 'wijs') ? 0.25 : 0) - (has(p, 'wreed') ? 0.8 : 0) - (has(p, 'drift') ? 0.45 : 0) - (has(p, 'ambitie') ? 0.15 : 0) : 0;

/* ------------------------------------------------------------------ who lives there already: once, a day or two after the first house. duldOf (39_samen.js) is what a town thinks of a people, 0..100 */
function landFolk(t, R) {
  const q = t.kol; q.b = 1; const reg = townReg(t); let T1 = null, bd = 9800; for (const o of S.towns) { if (o.realm === R.id || townReg(o) !== reg || o.people.length < 5) continue; const d = dist2(o.x, o.y, t.x, t.y), O = realmOf2(o); if (O && !O.mini && d < bd) { bd = d; T1 = o; } } if (!T1) return;
  const O = realmOf2(T1), L = rel(R.id, O.id), volk = typeof samenBoss === 'function' ? samenBoss(T1) : T1.race, a = S.pById.get(t.leader), b = S.pById.get(T1.leader) || S.pById.get(O.ruler), v = affinity(t.race, volk) + L.v * 0.4 + mildness(a) * 16 + mildness(b) * 20 - O.aggro * 20 - (bd < 1700 ? 8 : 0) + (typeof duldOf === 'function' ? (duldOf(T1, t.race) - 50) * 0.3 : 0) + rnd() * 30 + 4, big = first('koloburen') ? BIG(4) : 2.4; if (!L.known) { L.known = 1; L.since = S.time; }
  if (v > 10) { const n = Math.min(26, 8 + T1.food * 0.15); T1.food = Math.max(0, T1.food - n * 0.4); t.food += n; addMod(R.id, O.id, 'hulp in de eerste winter', 14, 0.988); for (const p of t.people) p.mood = Math.min(100, p.mood + 6); addLog('hand', `De ${folk(volk)} van ${T1.name} laten de mensen van ${t.name} zien ${pick(['wat je hier kunt eten', 'waar de beste vis zit', 'hoe je hier de winter doorkomt'])}`, t.x, t.y, big, a ? a.id : 0); if (a) life(a, `werd geholpen door de ${folk(volk)} van ${T1.name}`); }
  else if (v > -14) { addMod(R.id, O.id, 'ruilen met de nieuwe buren', 6, 0.98); const k = t.tools >= 2 ? 1 : 0; if (k) { t.tools -= 1; T1.tools += 1; } t.food += 8; addLog('hand', `De ${folk(volk)} van ${T1.name} komen kijken bij ${t.name}. Ze ruilen ${k ? 'een ketel' : 'een mes'} tegen ${pick(['gedroogd vlees', 'een warme vacht', 'een mand noten'])}`, t.x, t.y, big, a ? a.id : 0); }
  else { addMod(R.id, O.id, 'vreemden op ons land', -19, 0.99); O.raidT = Math.min(O.raidT === undefined ? 1e9 : O.raidT, S.time + DAY * 2); raiseAlarm(t, 6); addLog('ruzie', `${RN(O)} wil geen vreemden op dit land. ${pick([`Bij ${t.name} staan 's nachts mannen met fakkels`, `De boten van ${t.name} liggen 's ochtends op de bodem`, `Aan de poort van ${t.name} hangt een dode vis`])}`, t.x, t.y, big, b ? b.id : 0); if (a) life(a, `bleef, al wilde ${rN(O)} hen weg hebben`); }
}

/* ------------------------------------------------------------------ the wish to be free: once a day */
function kolWil(t, R) {
  const q = t.kol, m = S.tById.get(q.m), k = S.pById.get(R.ruler), age = (S.time - q.t0) / YEAR, n = t.people.length; if (t.id === R.cap || !m) return;
  const d = (age < 12 ? 0.04 : 0.17) + clamp((n - 25) / 60, 0, 1) * 0.28 + (pol(R, 'belasting') ? 0.15 : 0) + (R.war ? 0.07 : 0) + ((t.mood === undefined ? 55 : t.mood) < 45 ? 0.1 : 0) - mildness(k) * 0.07 - (pol(R, 'vrij') ? 0.08 : 0) - (q.gul > S.time ? 0.3 : 0); q.wil = clamp((q.wil || 0) + d * WILLOVE[t.race], 0, 100); const e = q.e || 0;
  if (e < 1 && q.wil > 42) { q.e = 1; addLog('praat', `In ${t.name} moppert men: waarom beslist ${m.name} over ons?`, t.x, t.y, 1.8); }
  else if (e < 2 && q.wil > 60) { q.e = 2; const mild = mildness(k) + (R.gov && (R.gov.k === 'demo' || R.gov.k === 'repub' || R.gov.k === 'raad') ? 0.3 : 0) - R.aggro * 0.5 + rnd() * 0.7 - 0.25; if (mild > 0) { q.gul = S.time + YEAR * 10; q.wil -= 20; for (const p of t.people) p.mood = Math.min(100, p.mood + 8); addLog('munt', `${t.name} hoeft geen belasting meer te betalen aan ${m.name}. Op de kade wordt gedanst`, t.x, t.y, 2.4, k ? k.id : 0); } else { q.wil += 7; addLog('munt', `${m.name} stuurt een belastinginner naar ${t.name}. Een uur later ligt hij in de haven`, t.x, t.y, 2.4, k ? k.id : 0); } }
  else if (e < 3 && q.wil > 80) { q.e = 3; addLog('vlag', `In ${t.name} hangt een eigen vlag uit het raam, en niemand haalt hem weg`, t.x, t.y, 2.4); }
  else if (q.wil > 91 && n > 17 && !t.siege && chance(0.2)) setFreeColony(t, R);
}
/* the day itself. The other colonies on the same land may come along */
function setFreeColony(t, R) {
  let c = null; for (const p of t.people) if (isAdult(p) && !isOld(p) && !p.army && !p.trip && !p.prophet && (!c || p.cha + p.brave > c.cha + c.brave)) c = p; if (!c) return null; const q = t.kol, m = S.tById.get(q.m), k = S.pById.get(R.ruler), reg = townReg(t), r = newRealm(t.race, t, c, ''); r.era = R.era; r.know = Math.max(ERAS[R.era].k, R.know * 0.95); r.faith = c.faith || R.faith; r.faithT = S.time; r.lands = landsOf(R).slice(); const all = [t];
  for (const o of townsOf(R)) if (o !== t && o.kol && o.id !== R.cap && townReg(o) === reg && (o.kol.wil || 0) > 45 && dist2(o.x, o.y, t.x, t.y) < 40000) all.push(o); for (const o of all) { o.realm = r.id; o.orig = r.id; o.loyal = 88; o.captured = 0; o.gr = 0; o.kol.vrij = S.time; o.feast = Math.max(o.feast, DN + 1); for (const b of fleet(o.id)) b.realm = r.id; for (const p of o.people) p.mood = Math.min(100, p.mood + 12); } r.pop = realmPop(r); G.dirtyC = true;
  const mild = mildness(k) + (R.gov && (R.gov.k === 'demo' || R.gov.k === 'raad' || R.gov.k === 'repub') ? 0.35 : 0) + (q.gul ? 0.25 : 0) - R.aggro * 0.8 + rnd() * 0.8 - 0.35, peace = mild > 0 || R.war > 0 && chance(0.7), L = rel(r.id, R.id), names = lijst(all.map(o => o.name)); L.known = 1; L.since = S.time; life(c, `leidde ${t.name} naar de vrijheid`);
  if (peace) { addMod(r.id, R.id, 'oude band met het moederland', 30, 0.996); L.v = 30; L.truce = S.time + YEAR * 25; if (m) m.feast = Math.max(m.feast, DN + 1); addLog('vlag', `${names} ${all.length > 1 ? 'zijn' : 'is'} voortaan vrij. ${RN(R)} en ${rN(r)} vieren het samen`, t.x, t.y, BIG(5.2), c.id); }
  else { addMod(r.id, R.id, 'de strijd om de vrijheid', -34, 0.992); L.v = -34; addLog('vlag', `Onafhankelijk! ${names} ${all.length > 1 ? 'horen' : 'hoort'} niet langer bij ${rN(R)}. ${fullName(c)} leidt het nieuwe land`, t.x, t.y, BIG(5.8), c.id); if (!R.war) declareWar(R, r, 'de kolonie terughalen'); } checkRealm(R); return r;
}
/* every year they remember that day */
function freeDay(t) { const q = t.kol, y = Math.floor((S.time - q.vrij) / YEAR); if (y < 1 || q.vj === y) return; q.vj = y; t.feast = Math.max(t.feast, DN); if (y === 1 || y % 25 === 0) addLog('feest', `${t.name} viert dat het ${y === 1 ? 'een jaar' : `${y} jaar`} vrij is`, t.x, t.y, 2); }

{ const f = kolDay; kolDay = function (t) { const q = t.kol, R = S.rById.get(t.realm); if (!R) return; if (q.vrij) return freeDay(t); if (t.realm !== q.r) return; if (!q.b && S.time - q.t0 > DAY * 1.3) landFolk(t, R); kolWil(t, R); if (S.tById.has(t.id) && t.realm === q.r) f(t); }; }
{ const f = colonyInfo; colonyInfo = function (x) { const o = f(x), t = o && (x && typeof x === 'object' ? x : S.tById.get(x)); if (!o) return o; const q = t.kol, w = q.wil || 0; o.free = q.vrij || 0; o.wish = Math.round(w); o.wishName = q.vrij ? 'vrij' : w > 80 ? 'wil vrij zijn' : w > 60 ? 'betaalt liever geen belasting' : w > 42 ? 'moppert' : 'trouw aan het moederland'; if (q.vrij) o.line = `Was een kolonie van ${o.mother || 'een ver land'}, vrij sinds jaar ${yearOf(q.vrij)}`; return o; }; }
SEA_TELL.push(
  [/^De (.+) van (.+) laten de mensen van (.+) zien (wat je hier kunt eten|waar de beste vis zit|hoe je hier de winter doorkomt)$/, 'koloburen', 3.2, m => ({ one: [`de ${m[1]} van ${m[2]}`, 'lieten', `de mensen van ${m[3]} zien ${m[4].replace('hier kunt', 'daar kon').replace('zit', 'zat').replace('hier de winter doorkomt', 'daar de winter doorkwam')}`] })],
  [/^(.+) wil geen vreemden op dit land\. (.+)$/, 'koloburen', 3.2, m => ({ one: [m[1], 'wilde', 'geen vreemden op zijn land'] })],
  [/^De (.+) van (.+) komen kijken bij (.+)\. Ze ruilen (.+)$/, 'koloburen', 2.6, m => ({ one: [`de ${m[1]} van ${m[2]}`, 'kwamen', `kijken bij ${m[3]}. Ze ruilden ${m[4]}`] })],
  [/^(.+) stuurt een belastinginner naar (.+)\. Een uur later ligt hij in de haven$/, 'vrijheid', 3, m => ({ one: [m[1], 'stuurde', `een belastinginner naar ${m[2]}. Een uur later lag hij in de haven`] })],
  [/^(.+) hoeft geen belasting meer te betalen aan (.+)\. Op de kade wordt gedanst$/, 'vrijheid', 2.6, m => ({ one: [m[1], 'hoefde', `geen belasting meer te betalen aan ${m[2]}`] })],
  [/^(.+) (?:is|zijn) voortaan vrij\. (.+) en (.+) vieren het samen$/, 'vrijheid', 5, m => ({ one: [m[1], / en |, /.test(m[1]) ? 'werden' : 'werd', `vrij, en ${inZin(m[2])} en ${m[3]} vierden het samen`] })],
  [/^Onafhankelijk! (.+) (?:hoort|horen) niet langer bij (.+?)\. (.+) leidt het nieuwe land$/, 'vrijheid', 5.6, m => ({ one: [m[1], / en |, /.test(m[1]) ? 'maakten' : 'maakte', `zich los van ${m[2]}, onder leiding van ${m[3]}`] })],
  [/^(.+) viert dat het (.+) vrij is$/, 'vrijheid', 1.6, m => ({ one: [m[1], 'vierde', `dat het ${m[2]} vrij was`] })],
);
