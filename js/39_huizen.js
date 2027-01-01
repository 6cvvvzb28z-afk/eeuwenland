'use strict';
/* Royal houses. Where power goes from parent to child (a tribe, a kingdom, a warlord) the family of the ruler has a name and a coat of arms. It lives on as long as there are relatives, also when somebody else sits on the throne.
   S.houses = [{ id, k: people, n: 'van de Zwarte Zwaan', a: [colour of the field, colour of the sign, sign], by: who it began with, t: when, end: when it died out or 0,
       of: the house it broke away from, cl: the realm where it still thinks it belongs on the throne (both only for a branch),
       thr: [{ r: realm id, n: its name, p: person id, m: his name, j: title, k: form of government, f: from, t: until (0 = now), e: 'dood' | 'af' (alive, but no longer on the throne) | 'rijk' (the realm is gone) }] }]
   p.hu = the house somebody was born in. Only by blood: who marries in keeps his own.
   S.tree = { id: [...] } = the dead of these families, written short (TREEROW). At most TREEMAX: what matters least is forgotten first.
   For the screens: houseInfo(id), familyTree(id, options), personOf(id) = anybody, alive or dead, houseOf(p), houseList(), kinWord(p, q) = what p is to q. */

/* what can be on a shield: [article, word, picture in js/80_icons.js or kind of animal, peoples that like it]. No picture yet = it waits for one, and no house takes it */
const SIGNS = {
  zwaan: ['de', 'Zwaan', 'zwaan', '01'], leeuw: ['de', 'Leeuw', 'leeuw', '0'], hert: ['het', 'Hert', 'hert', '01'], beer: ['de', 'Beer', 'beer', '023'], arend: ['de', 'Arend', 'arend', '01'], vos: ['de', 'Vos', 'vos', '01'], zwijn: ['het', 'Everzwijn', 'zwijn', '03'], tulp: ['de', 'Tulp', 'bloem', '014'], eik: ['de', 'Eik', 'boom', '0'], ster: ['de', 'Ster', 'ster', '01'], toren: ['de', 'Toren', 'toren', '02'],
  schip: ['het', 'Schip', 'schip', '0'], zon: ['de', 'Zon', 'zon', '0'], reiger: ['de', 'Reiger', 'reiger', '01'], ooievaar: ['de', 'Ooievaar', 'ooievaar', '0'], paard: ['het', 'Paard', 'paard', '0'], aar: ['de', 'Korenaar', 'aar', '0'], molen: ['de', 'Molen', 'molen', '0'], hart: ['het', 'Hart', 'hart', '0'], klok: ['de', 'Klok', 'bel', '0'], vis: ['de', 'Vis', 'vis', '04'], zwaard: ['het', 'Zwaard', 'kling', '0'],
  maan: ['de', 'Maan', 'maan', '1'], uil: ['de', 'Uil', 'uil', '1'], linde: ['de', 'Linde', 'boom', '1'], veer: ['de', 'Veer', 'veer', '1'], lied: ['het', 'Lied', 'muziek', '1'], wolk: ['de', 'Wolk', 'wolk', '1'], boog: ['de', 'Boog', 'boog', '1'], komeet: ['de', 'Komeet', 'komeet', '1'],
  hamer: ['de', 'Hamer', 'hamer', '2'], aambeeld: ['het', 'Aambeeld', 'aambeeld', '2'], bijl: ['de', 'Bijl', 'bijl', '23'], berg: ['de', 'Berg', 'berg', '2'], kist: ['de', 'Kist', 'kist', '2'], kroes: ['de', 'Kroes', 'kroes', '24'], vuur: ['het', 'Vuur', 'vuur', '2'], houweel: ['het', 'Houweel', 'houweel', '2'], bok: ['de', 'Bok', 'geit', '2'], boek: ['het', 'Boek', 'boek', '2'], munt: ['de', 'Munt', 'munt', '2'],
  schedel: ['de', 'Schedel', 'schedel', '3'], klauw: ['de', 'Klauw', 'poot', '3'], wolf: ['de', 'Wolf', 'wolf', '3'], oog: ['het', 'Oog', 'oog', '3'], kraai: ['de', 'Kraai', 'kraai', '3'], slang: ['de', 'Slang', 'slang', '3'], vuist: ['de', 'Vuist', 'w_vuist', '3'], vlam: ['de', 'Vlam', 'vlam', '3'], gier: ['de', 'Gier', 'gier', '3'],
  bel: ['de', 'Bel', 'bel', '4'], konijn: ['het', 'Konijn', 'konijn', '4'], eekhoorn: ['de', 'Eekhoorn', 'eekhoorn', '4'], kip: ['de', 'Kip', 'kip', '4'], eend: ['de', 'Eend', 'eend', '4'], brood: ['het', 'Brood', 'brood', '4'], mand: ['de', 'Mand', 'mand', '4'], lach: ['de', 'Glimlach', 'gezicht', '4'], haas: ['de', 'Haas', 'haas', '4'],
  sleutel: ['de', 'Sleutel', 'w_sleutel', '02'], roos: ['de', 'Roos', 'w_roos', '0'], lelie: ['de', 'Lelie', 'w_lelie', '01'], haan: ['de', 'Haan', 'w_haan', '0'], vlinder: ['de', 'Vlinder', 'w_vlinder', '1'], harp: ['de', 'Harp', 'w_harp', '1'], blad: ['het', 'Blad', 'w_blad', '1'], baard: ['de', 'Baard', 'w_baard', '2'], edelsteen: ['de', 'Edelsteen', 'w_edelsteen', '2'], tand: ['de', 'Tand', 'w_tand', '3'], bot: ['het', 'Bot', 'w_bot', '3'], trommel: ['de', 'Trommel', 'w_trommel', '3'], hoorn: ['de', 'Hoorn', 'w_hoorn', '3'],
  muts: ['de', 'Muts', 'w_muts', '4'], lepel: ['de', 'Lepel', 'w_lepel', '4'], paddenstoel: ['de', 'Paddenstoel', 'w_paddenstoel', '4'], slak: ['de', 'Slak', 'w_slak', '4'], dennenappel: ['de', 'Dennenappel', 'w_dennenappel', '4'], taart: ['de', 'Taart', 'w_taart', '4'], laars: ['de', 'Laars', 'w_laars', '4'], bij: ['de', 'Bij', 'w_bij', '4'], egel: ['de', 'Egel', 'w_egel', '4'], kikker: ['de', 'Kikker', 'w_kikker', '4'], kers: ['de', 'Kers', 'w_kers', '4'],
};
/* what it looks like: [word, colour of the sign or ''], for every people */
const SIGNLOOK = [
  [['Zwarte', '#23262e'], ['Witte', '#f6f3ea'], ['Rode', '#c9302c'], ['Gouden', '#f3b72f'], ['Zilveren', '#cdd6e4'], ['Blauwe', '#2c62c8'], ['Groene', '#3f9142'], ['Trotse', ''], ['Oude', ''], ['Stille', ''], ['Slapende', '']],
  [['Zilveren', '#d3dcec'], ['Witte', '#f6f3ea'], ['Gouden', '#f3b72f'], ['Groene', '#4fa84a'], ['Blauwe', '#4a86dc'], ['Stille', ''], ['Zingende', ''], ['Verre', ''], ['Oude', ''], ['Zachte', '']],
  [['IJzeren', '#8b95a5'], ['Gouden', '#f3b72f'], ['Koperen', '#cd7f3b'], ['Stenen', '#a29c90'], ['Gloeiende', '#f0702a'], ['Zwarte', '#23262e'], ['Rode', '#c9302c'], ['Zware', ''], ['Oude', ''], ['Koppige', '']],
  [['Gebroken', ''], ['Bloedige', '#a8231c'], ['Zwarte', '#23262e'], ['Rode', '#c9302c'], ['Brandende', '#f0702a'], ['Gele', '#e6c32f'], ['Bleke', '#e9e1cd'], ['Scherpe', ''], ['Vette', ''], ['Lachende', '']],
  [['Kromme', ''], ['Rode', '#d23a34'], ['Blauwe', '#3a78d8'], ['Gele', '#f0cc3a'], ['Groene', '#58ad4c'], ['Gestippelde', '#d23a34'], ['Vrolijke', ''], ['Bolle', ''], ['Slaperige', ''], ['Scheve', ''], ['Dikke', '']],
];
/* how every people calls such a family */
const HOUSEWORD = [['het', 'Huis'], ['de', 'Lijn'], ['het', 'Huis'], ['het', 'Bloed'], ['de', 'Familie']];
const armsOf = h => ({ field: h.a[0], ink: h.a[1], sign: h.a[2], icon: (SIGNS[h.a[2]] || [])[2] || 'kroon', word: SIGNS[h.a[2]] ? SIGNS[h.a[2]][1] : '' }), houseTitle = h => `${HOUSEWORD[h.k][1]} ${h.n}`, hN = h => `${HOUSEWORD[h.k][0]} ${houseTitle(h)}`, HN_ = h => cap1(hN(h));       // 'Huis van de Zwarte Zwaan', 'het Huis van de Zwarte Zwaan', and at the start of a sentence

const houseBy = id => (id && S.houses && S.houses.find(h => h.id === id)) || null;
/* the house of somebody, alive or dead (also by number) */
const houseOf = p => { const q = typeof p === 'number' ? S.pById.get(p) || treeRead(p) : p; return q ? houseBy(q.hu) : null; };
/* forms of government where the throne stays in the family */
const INHERITS = { stam: 1, kroon: 1, heer: 1 }, inherits = r => !!r && !r.mini && !!INHERITS[r.gov ? r.gov.k : 'stam'];
const reignedIn = (h, id) => h.thr.some(z => z.p === id);
/* who wears the crown: the ruler, or the child for whom a regent rules (r.reg, 49_troon.js) */
const crownId = r => r.reg && S.pById.has(r.reg.k) ? r.reg.k : r.ruler, crownOf = r => S.pById.get(crownId(r)) || null;
/* the realms where this house sits on the throne at this moment. Somebody of a house can also be chosen (consul, eldest): that is an office, not a throne */
const thronesOf = h => h.thr.filter(z => !z.t && INHERITS[z.k]), officesOf = h => h.thr.filter(z => !z.t && !INHERITS[z.k]);
const houseFolk = h => S.people.filter(p => p.hu === h.id);

/* ------------------------------------------------------------------ the dead: one short row for everybody
   TREEROW: [first name, family name, man 1 + people * 2 + born outside marriage 16 + ruled 32, born, died, mother, father, husband or wife, house, cause, title, skin, hair, hairdress, village, traits, life story (rulers only)] */
const TREEMAX = 400;
function treeRead(id) {
  const r = S.tree && S.tree[id]; if (!r) return null;
  return { id: +id, name: r[0], fam: r[1], male: r[2] & 1, race: r[2] >> 1 & 7, bas: r[2] >> 4 & 1, ruled: r[2] >> 5 & 1, born: r[3], died: r[4], ma: r[5], pa: r[6], spouse: r[7], hu: r[8], why: r[9], titel: r[10], sk: r[11], ha: r[12], hs: r[13], townN: r[14], tr: r[15] || [], hist: r[16] || [], dead: 1 };
}
/* anybody of a family: the living person, or the row of somebody who died */
const kinOf = id => (id && (S.pById.get(id) || treeRead(id))) || null;
/* who is written down when he dies: the family itself, and who shared a life or a child with it */
function treeKeep(p) { if (!S.houses) return false; if (p.hu) return true; const s = p.spouse && S.pById.get(p.spouse); return !!(s && s.hu) || p.kids.some(k => { const q = kinOf(k.id); return !!q && !!q.hu; }); }
function treeAdd(p, why) {
  const h = houseBy(p.hu), z = h && h.thr.filter(q => q.p === p.id).pop(), t = S.tById.get(p.town), big = !!z; if (!S.tree) S.tree = {};
  S.tree[p.id] = [p.name, p.fam, (p.male ? 1 : 0) + p.race * 2 + (p.bas ? 16 : 0) + (big ? 32 : 0), Math.round(p.born), Math.round(S.time), p.ma, p.pa, p.spouse || 0, p.hu || 0, why || '', z ? z.j : '', p.sk, p.ha, p.hs, t ? t.name : '', p.tr.slice(0, 4)];
  if (big) S.tree[p.id].push(p.hist.slice(0, 1).concat(p.hist.slice(1).slice(-6)).map(q => ({ t: Math.round(q.t), text: q.text })));
}
{ const f = die; die = function (p, why, ...r) { const keep = !p.dead && treeKeep(p); if (keep) treeAdd(p, why); const out = f(p, why, ...r); if (keep && !p.dead) delete S.tree[p.id]; return out; }; }

/* ------------------------------------------------------------------ a house begins, and who belongs to it */
const hexPart = (h, k) => parseInt(h.slice(1 + k * 2, 3 + k * 2), 16), hexLight = h => hexPart(h, 0) * 0.3 + hexPart(h, 1) * 0.59 + hexPart(h, 2) * 0.11, hexBlend = (a, b, t) => '#' + [0, 1, 2].map(k => Math.round(hexPart(a, k) * (1 - t) + hexPart(b, k) * t).toString(16).padStart(2, '0')).join('');
/* the field keeps the colour of the realm, but lighter or darker until the sign stands out on it */
function fieldFor(field, ink) { const dark = hexLight(ink) > hexLight(field) || hexLight(ink) > 150; for (let t = 0; t < 0.86; t += 0.06) { const c = hexBlend(field, dark ? '#141c36' : '#fff8e6', t); if (Math.abs(hexLight(c) - hexLight(ink)) > 78) return c; } return dark ? '#232c4c' : '#f4ead0'; }
function houseName(race) {
  const L = Object.keys(SIGNS).filter(k => SIGNS[k][2] && SIGNS[k][3].includes(race)); let sign = '', look = null, n = '';
  for (let g = 0; g < 40; g++) { sign = pick(L); look = pick(SIGNLOOK[race]); n = `van ${SIGNS[sign][0]} ${look[0]} ${SIGNS[sign][1]}`; if (!S.houses.some(h => h.n === n || g < 20 && !h.end && h.a[2] === sign)) break; } return [n, sign, look[1]];
}
function newHouse(p, r, name) {
  if (!S.houses) S.houses = []; const [n, sign, c] = name || houseName(p.race), base = r ? REALM_COLORS[r.color] : pick(REALM_COLORS), ink = c || (hexLight(base) > 150 ? '#23262e' : sign === 'zon' || sign === 'ster' || hash2(p.id, 6) < 0.3 ? '#f3b72f' : '#f6f3ea');
  const h = { id: S.nid++, k: p.race, n, a: [fieldFor(base, ink), ink, sign], by: p.id, t: S.time, end: 0, thr: [] }; S.houses.push(h);
  // his children belong to it, his brothers and sisters, and the next generation as long as the family is not too large
  const kids = q => q.kids.map(c => S.pById.get(c.id)).filter(Boolean), A1 = kids(p), B1 = S.people.filter(q => q !== p && (p.ma && q.ma === p.ma || p.pa && q.pa === p.pa)); let n1 = 0; for (const [L, max] of [[[p, ...A1], 99], [B1, 99], [A1.flatMap(kids), HOUSESIZE], [B1.flatMap(kids), HOUSESIZE]]) for (const q of L) if (!q.hu && n1 < max) { q.hu = h.id; n1++; }
  life(p, `werd het hoofd van ${hN(h)}`); return h;
}
/* a branch of the family goes its own way: p with children and grandchildren, under the same sign in another colour. r = the realm where they live now. null when it makes no sense */
function houseSplit(p, r, claim) {
  const h = houseBy(p.hu); if (!h || h.end || S.houses.filter(z => !z.end).length > 24) return null; const L = [p]; for (let i = 0; i < L.length; i++) for (const c of L[i].kids) { const q = S.pById.get(c.id); if (q && q.hu === h.id && !L.includes(q)) L.push(q); }
  const on = thronesOf(h).filter(z => z.p !== p.id); if (L.some(q => on.some(z => z.p === q.id)) || houseFolk(h).length <= L.length) return null; const S1 = SIGNS[h.a[2]], C = S1 ? SIGNLOOK[h.k].filter(([w, c]) => c && c !== h.a[1] && !S.houses.some(z => z.n === `van ${S1[0]} ${w} ${S1[1]}`)) : [], k = C.length ? pick(C) : null;
  for (const q of L) q.hu = 0; const n = newHouse(p, r, k && [`van ${S1[0]} ${k[0]} ${S1[1]}`, h.a[2], k[1]]); n.of = h.id; if (claim) n.cl = claim; for (const z of h.thr.filter(z => z.p === p.id && !z.t)) { h.thr.splice(h.thr.indexOf(z), 1); n.thr.push(z); } return n;
}
/* so many living relatives are enough: a grandchild of a ruler who is born after that belongs to the common people */
const HOUSESIZE = 14;
/* how many generations ago an ancestor of this house ruled: 1 = child of a ruler */
function gradeOf(p, h) { let L = [p.ma, p.pa]; for (let d = 1; d < 5; d++) { const N = []; for (const id of L) { if (!id) continue; if (reignedIn(h, id)) return d; const q = kinOf(id); if (q) N.push(q.ma, q.pa); } L = N; } return 9; }
/* a child belongs to the house of its father or mother; when both have one, to the house with the throne. Far from the throne the family name fades away, as long as there are enough others */
function houseBaby(c, m, f) {
  const a = m && houseBy(m.hu), b = f && houseBy(f.hu); if (!a && !b) return; const v = (h, p) => !h || h.end ? -1 : (p.job === 'vorst' ? 4 : 0) + (thronesOf(h).length ? 2 : 0) + hash2(c.id, h.id), h = v(a, m) >= v(b, f) ? a : b; if (!h || h.end) return;
  const g = gradeOf(c, h); if (g > 1 && houseFolk(h).length >= (g > 2 ? 6 : HOUSESIZE)) return; c.hu = h.id;
}
/* no two living brothers or sisters of such a family with the same first name: later on they may both want the throne */
function namesAround(p) { const h = p.spouse && S.pById.get(p.spouse), o = new Set(); if (!p.hu && !(h && h.hu)) return null; for (const q of [p, h]) if (q) { o.add(q.name); for (const c of q.kids) if (S.pById.has(c.id)) o.add(c.n); } return o; }
{ const f = birth; birth = function (p, t) { const n = p.kids.length, taken = namesAround(p), first1 = firstName; if (taken) firstName = (race, male) => { let s = first1(race, male); for (let g = 0; g < 8 && taken.has(s); g++) s = first1(race, male); taken.add(s); return s; }; let out; try { out = f(p, t); } finally { firstName = first1; } for (const q of p.kids.slice(n)) { const c = S.pById.get(q.id); if (c) houseBaby(c, p, c.pa && kinOf(c.pa)); } return out; }; }

/* ------------------------------------------------------------------ the throne */
/* what somebody would be called as a ruler of this realm */
function titleFor(r, p) { const a = r.gov && GOVT[r.gov.k], q = a && (a[p.race] || a[0]) || RULER[p.race]; return q[p.male ? 0 : 1]; }
/* somebody rules this realm (from now on): keeps the list of reigns right, and gives him a house when he needs one */
function throneTaken(r, p) {
  if (r.mini) return; p = r.reg && S.pById.get(r.reg.k) || p; const now = S.time; for (const h of S.houses || []) for (const z of h.thr) if (z.r === r.id && !z.t && z.p !== p.id) { z.t = now; z.e = S.pById.has(z.p) ? 'af' : 'dood'; }
  let h = houseBy(p.hu); if (!h) { if (!inherits(r)) return; h = newHouse(p, r); } let z = h.thr.find(q => q.r === r.id && q.p === p.id && !q.t); if (!z) h.thr.push(z = { r: r.id, n: '', p: p.id, m: fullName(p), j: '', k: '', f: Math.min(now, r.since || now), t: 0, e: '' });
  z.n = r.name; z.j = p.job === 'vorst' ? jobName(p) : titleFor(r, p); z.k = r.gov ? r.gov.k : 'stam';
}
{ const f = crown; crown = function (r, p) { const out = f(r, p); throneTaken(r, p); return out; }; }

/* ------------------------------------------------------------------ once a day */
function housesDay() {
  if (!S.houses) { S.houses = []; S.tree = S.tree || {}; } const n = new Map(); for (const p of S.people) if (p.hu) n.set(p.hu, (n.get(p.hu) || 0) + 1);
  for (const r of S.realms) if (r.alive && !r.mini && r.ruler) { const k = S.pById.get(r.ruler); if (k) throneTaken(r, k); }
  for (const h of S.houses) {
    for (const z of h.thr) if (!z.t) { const r = S.rById.get(z.r); if (!r || !r.alive || crownId(r) !== z.p) { z.t = S.time; z.e = !r || !r.alive ? 'rijk' : S.pById.has(z.p) ? 'af' : 'dood'; } }
    if (!h.end && !n.get(h.id) && !houseFolk(h).length) { h.end = S.time; const z = h.thr[h.thr.length - 1], c = z && S.rById.get(z.r), t = c && S.tById.get(c.cap); if (z && (h.thr.length > 2 || h.thr.some(q => q.k !== 'stam'))) addLog('ziel', `${HN_(h)} is uitgestorven. ${cap1(z.j)} ${z.m} was de laatste op de troon`, t ? t.x : 0, t ? t.y : 0, 2); }
  }
  // a small family that ruled one tribe and died out long ago is forgotten
  S.houses = S.houses.filter(h => !(h.end && S.time - h.end > YEAR * (h.thr.length > 2 || h.thr.some(q => q.k !== 'stam') ? 400 : 30))); treeTidy();
}
{ const f = realmDay; realmDay = function (r) { const out = f(r); if (S.houseD !== DN) { S.houseD = DN; housesDay(); } return out; }; }
/* when there are too many: who has no children in the book and mattered least goes first. So the tree always stays in one piece */
function treeTidy() {
  const T = S.tree; if (!T) return; let ids = Object.keys(T); if (ids.length <= TREEMAX) return; const now = S.time, live = new Set(S.houses.map(h => h.id));
  for (let round = 0; round < 12 && ids.length > TREEMAX * 0.92; round++) {
    const par = new Set(), mates = new Set(); for (const id of ids) { par.add(T[id][5]); par.add(T[id][6]); if (T[id][2] & 32) mates.add(T[id][7]); } for (const p of S.people) if (p.hu) { par.add(p.ma); par.add(p.pa); if (p.spouse) mates.add(p.spouse); }
    const worth = id => { const q = T[id]; return (q[2] & 32 ? 260 : 0) + (mates.has(+id) ? 90 : 0) + ((q[4] - q[3]) / YEAR >= RACES[q[2] >> 1 & 7].adult ? 40 : 0) - (q[8] && !live.has(q[8]) ? 200 : 0) - (now - q[4]) / YEAR; }, L = ids.filter(id => !par.has(+id)).map(id => [worth(id), id]).sort((a, b) => a[0] - b[0]);
    if (!L.length) break; for (const [, id] of L.slice(0, Math.max(8, ids.length - Math.floor(TREEMAX * 0.92)))) delete T[id]; ids = Object.keys(T);
  }
}

/* ------------------------------------------------------------------ family */
/* what p is to q: 'zoon', 'halfzus', 'oom', 'kleindochter', 'neef', 'man', 'verwant' or '' when they are not related */
function kinWord(p, q) {
  p = typeof p === 'number' ? kinOf(p) : p; q = typeof q === 'number' ? kinOf(q) : q; if (!p || !q || p.id === q.id) return ''; const m = p.male, w = (a, b) => m ? a : b; if (p.spouse === q.id || q.spouse === p.id) return w('man', 'vrouw');
  const up = a => { const o = new Map([[a.id, 0]]); let L = [a]; for (let d = 1; d < 5; d++) { const N = []; for (const z of L) for (const id of [z.ma, z.pa]) if (id && !o.has(id)) { o.set(id, d); const k = kinOf(id); if (k) N.push(k); } L = N; } return o; }, A1 = up(p), B1 = up(q); let bi = 9, bj = 9, both = 0;
  for (const [id, i] of A1) if (B1.has(id)) { const j = B1.get(id); if (i + j < bi + bj) { bi = i; bj = j; both = 1; } else if (i === bi && j === bj) both++; } if (bi === 9) return '';
  const k = bi + '' + bj; if (k === '01') return w('vader', 'moeder'); if (k === '02') return w('opa', 'oma'); if (bi === 0) return w('voorvader', 'voormoeder'); if (k === '10') return w('zoon', 'dochter'); if (k === '20') return w('kleinzoon', 'kleindochter'); if (k === '30') return w('achterkleinzoon', 'achterkleindochter'); if (bj === 0) return 'nazaat';
  if (k === '11') return both > 1 || !(p.ma && q.ma && p.pa && q.pa) ? w('broer', 'zus') : w('halfbroer', 'halfzus'); if (k === '12') return w('oom', 'tante'); if (k === '13') return w('oudoom', 'oudtante'); if (k === '21' || k === '22') return w('neef', 'nicht'); if (k === '31' || k === '32' || k === '23') return w('achterneef', 'achternicht'); return 'verwant';
}

/* ------------------------------------------------------------------ for the screens */
/* anybody, alive or dead, with the fields the card of a person needs. null = nobody remembers */
function personOf(id) {
  const p = S.pById.get(id) || S.past && S.past[id]; if (p) return p; const r = treeRead(id); if (!r) return null; const m = kinOf(r.ma), f = kinOf(r.pa), kids = [];
  for (const q of S.people) if (q.ma === r.id || q.pa === r.id) kids.push({ id: q.id, n: q.name, b: q.born }); for (const k in S.tree) { const q = S.tree[k]; if (q[5] === r.id || q[6] === r.id) kids.push({ id: +k, n: q[0], b: q[3] }); } kids.sort((a, b) => a.b - b.b);
  return Object.assign(blankPerson(), { id: r.id, race: r.race, male: r.male, name: r.name, fam: r.fam, born: r.born, died: r.died, dead: 1, why: r.why, job: r.ruled ? 'vorst' : '', titel: r.titel, title: '', hist: r.hist, kids, bonds: [], ma: r.ma, pa: r.pa, maN: m ? fullName(m) : '', paN: f ? fullName(f) : '', spouse: 0, exs: r.spouse, tr: r.tr, gp: [], townN: r.townN, sk: r.sk, ha: r.ha, hs: r.hs, hu: r.hu, hp: 0, big: r.ruled });
}
/* a person in short for a list or a tree */
function personShort(id, h) {
  const p = kinOf(id); if (!p) return null; const z = h ? h.thr.filter(q => q.p === id) : [], now = z.find(q => !q.t), last = z[z.length - 1], age = Math.floor(((p.dead ? p.died : S.time) - p.born) / YEAR);
  return { id, name: p.name, full: fullName(p), male: !!p.male, race: p.race, born: Math.max(0, yearOf(p.born)), died: p.dead ? yearOf(p.died) : 0, dead: !!p.dead, age, child: age < RACES[p.race].adult, bastard: !!p.bas, blood: !!h && p.hu === h.id, rules: !!now, ruled: z.length > 0, title: last ? last.j : '', reign: last ? [yearOf(last.f), last.t ? yearOf(last.t) : 0] : null,
    sub: now ? `${last.j}, sinds jaar ${yearOf(last.f)}` : last ? `${last.j}, jaar ${yearOf(z[0].f)} tot ${yearOf(last.t)}` : p.dead ? age < 1 ? 'leefde nog geen jaar' : `werd ${age} jaar` : age < 1 ? 'nog geen jaar' : `${age} jaar` };
}
/* who would follow the ruler now, as far as anybody can tell: {id, how} or null */
function heirOf(r) {
  const k = r && crownOf(r), h = k && houseBy(k.hu); if (!h || !inherits(r)) return null; const L = k.kids.map(c => S.pById.get(c.id)).filter(q => q && !q.prophet).sort((a, b) => a.born - b.born), c = L.find(isAdult) || L[0] || houseFolk(h).filter(q => q !== k && isAdult(q) && !isOld(q)).sort((a, b) => a.born - b.born)[0]; return c ? { id: c.id, how: kinWord(c, k) || 'verwant' } : null;
}
/* since when this house has held that throne without a break */
function seatSince(h, r) { const L = h.thr.filter(z => z.r === r).sort((a, b) => b.f - a.f); let f = L[0].f; for (const z of L.slice(1)) { if (f - z.t > YEAR * 1.5) break; f = z.f; } return f; }
/* everything a screen wants to know about a house; null when there is none with that number */
function houseInfo(id) {
  const h = houseBy(id); if (!h) return null; const M = houseFolk(h).sort((a, b) => a.born - b.born), on = thronesOf(h), off = officesOf(h)[0], last = h.thr.filter(z => INHERITS[z.k]).pop() || h.thr[h.thr.length - 1], big = on.length ? on.slice().sort((a, b) => ((S.rById.get(b.r) || {}).pop || 0) - ((S.rById.get(a.r) || {}).pop || 0))[0] : null, head = big ? big.p : off ? off.p : (M.find(isAdult) || M[0] || { id: 0 }).id, R = big && S.rById.get(big.r), e = R && heirOf(R), rl = h.thr.slice().sort((a, b) => a.f - b.f);
  const END = { dood: 'tot de dood', af: 'moest van de troon', rijk: 'tot het rijk ophield' }, N = new Set(rl.map(z => z.p));
  const line = h.end ? `stierf uit in jaar ${yearOf(h.end)}` : R ? `zit sinds jaar ${yearOf(seatSince(h, R.id))} op de troon van ${rN(R)}` : off ? `levert nu de ${off.j} van ${inZin(off.n)}` : last && last.t ? `verloor in jaar ${yearOf(last.t)} de troon van ${inZin(last.n)}` : 'zat nog nooit op een troon';
  return {
    id, name: houseTitle(h), the: hN(h), race: h.k, arms: armsOf(h), from: houseBy(h.of) ? { id: h.of, name: houseTitle(houseBy(h.of)) } : null, branches: S.houses.filter(z => z.of === id).map(z => ({ id: z.id, name: houseTitle(z) })), feuds: typeof houseFeudInfo === 'function' ? houseFeudInfo(id) : [], state: h.end ? 'uitgestorven' : on.length ? 'troon' : 'zonder troon', line, since: yearOf(h.t), founder: personShort(h.by, h) || { id: h.by, name: rl[0] ? rl[0].m : '', dead: true }, head: head ? personShort(head, h) : null,
    heir: e ? Object.assign(personShort(e.id, h), { how: e.how }) : null, realms: on.concat(officesOf(h)).map(z => ({ id: z.r, name: z.n, since: yearOf(seatSince(h, z.r)), throne: !!INHERITS[z.k] })), rulers: rl.map(z => ({ id: z.p, name: z.m, title: z.j, realmId: z.r, realm: z.n, from: yearOf(z.f), to: z.t ? yearOf(z.t) : 0, end: z.t ? END[z.e] || '' : '' })), count: N.size, living: M.length, members: M.map(p => personShort(p.id, h)),
  };
}
/* all houses, for a list: on a throne first, then without one, then the lost ones */
function houseList() { const v = { troon: 0, 'zonder troon': 1, uitgestorven: 2 }; return (S.houses || []).map(h => { const q = houseInfo(h.id); return { id: q.id, name: q.name, race: q.race, arms: q.arms, state: q.state, line: q.line, living: q.living, count: q.count, head: q.head }; }).sort((a, b) => v[a.state] - v[b.state] || b.count - a.count || b.living - a.living); }

/* The family tree, ready to draw. One box for everybody, 1 wide and 1 high; x and y are the middle, y = the generation (0 = the oldest).
   options: kort 1 = only the rulers and whoever stands between them, kort 2 = and all children of the rulers, van = a person: only the family around him (op = generations up, neer = down, 2 each). Without options everybody: that can be 80 wide
   returns { id, name, w, h, nodes, lines, mid: {x, y} of the head of the house }
     node = personShort + { key (a husband or wife can be a member as well, then the same id is there twice), x, y, mate: key of the one he stands beside, or '', heir }
     line = { x, y, to: [[x, y], ...] } from the middle between two parents to the middle of every child. Draw it in three parts: down to y + 0.5, sideways, down to the child */
function familyTree(id, o = {}) {
  const h = houseBy(id); if (!h) return null; const M = new Map(), K = new Map(); for (const p of S.people) if (p.hu === id) M.set(p.id, p); for (const k in S.tree || {}) if (S.tree[k][8] === id) M.set(+k, treeRead(k)); for (const z of S.houses) if (z.of === id) { const p = kinOf(z.by); if (p) M.set(p.id, p); }       /* who began a branch of his own is still shown, without his children */
  /* the parent through whom somebody belongs to the house */
  const up = p => M.has(p.pa) && M.has(p.ma) ? reignedIn(h, p.ma) && !reignedIn(h, p.pa) ? p.ma : p.pa : M.has(p.pa) ? p.pa : M.has(p.ma) ? p.ma : 0; for (const p of M.values()) { const u = up(p); if (u) { if (!K.has(u)) K.set(u, []); K.get(u).push(p); } }
  let roots = [...M.values()].filter(p => !up(p)), deep = 99; const keep = new Map(), R = thronesOf(h)[0], realm = R && S.rById.get(R.r), heir = (realm && heirOf(realm) || {}).id || 0;
  if (o.van && M.has(o.van)) { let r = M.get(o.van), n = o.op === undefined ? 2 : o.op, k = 0; while (k < n && up(r)) { r = M.get(up(r)); k++; } roots = [r]; deep = k + (o.neer === undefined ? 2 : o.neer); }
  const wanted = (p, d) => { if (d > deep) return false; if (!o.kort) return true; if (keep.has(p.id)) return keep.get(p.id); const v = reignedIn(h, p.id) || p.id === heir || o.kort > 1 && (reignedIn(h, p.ma) || reignedIn(h, p.pa)) && (!p.dead || p.died - p.born > YEAR * 3) || (K.get(p.id) || []).some(c => wanted(c, d + 1)); keep.set(p.id, !!v); return !!v; };
  const nodes = [], lines = [], put = (q, x, y, mate) => { const s = personShort(q, h) || null; if (!s) return null; const n = Object.assign(s, { key: mate ? mate + '+' + q : 'p' + q, x, y, mate: mate || '', heir: q === heir }); nodes.push(n); return n; };
  /* one person with husbands and wives side by side, the children below; returns how far it reaches to the left and the right in every row */
  const build = (p, y) => {
    const kids = (K.get(p.id) || []).filter(c => wanted(c, y + 1)).sort((a, b) => a.born - b.born), other = c => c.pa === p.id ? c.ma : c.pa, mates = []; for (const c of kids.concat((K.get(p.id) || []).filter(c => !kids.includes(c)))) { const q = other(c); if (q && !mates.includes(q)) mates.push(q); } if (p.spouse && !mates.includes(p.spouse)) mates.push(p.spouse);
    const self = put(p.id, 0, y), side = mates.map(q => put(q, 0, y, 'p' + p.id)).filter(Boolean), own = [self, ...side], sub = []; let L = [], Rr = [];
    for (const c of kids) { const s = build(c, y + 1); if (sub.length) { let d = -1e9; for (let i = 0; i < s.L.length && i < Rr.length; i++) d = Math.max(d, Rr[i] - s.L[i] + (i ? 0.45 : 0.25)); for (const n of s.all) n.x += d; for (const l of s.lines) { l.x += d; for (const q of l.to) q[0] += d; } s.L = s.L.map(v => v + d); s.R = s.R.map(v => v + d); s.x += d; } s.L.forEach((v, i) => { L[i] = L[i] === undefined ? v : Math.min(L[i], v); }); s.R.forEach((v, i) => { Rr[i] = Rr[i] === undefined ? v : Math.max(Rr[i], v); }); sub.push(s); }
    const mid = sub.length ? (sub[0].x + sub[sub.length - 1].x) / 2 : 0, x0 = mid - (own.length > 1 ? 0.5 : 0); own.forEach((n, i) => { n.x = x0 + i; }); const ln = [], by = new Map(); for (const s of sub) { const q = other(s.p), i = side.findIndex(n => n.id === q); if (!by.has(i)) by.set(i, []); by.get(i).push([s.x, y + 1]); } for (const [i, to] of by) ln.push({ x: i < 0 ? self.x : i === 0 ? self.x + 0.5 : side[i].x, y, to });
    const all = own.concat(...sub.map(s => s.all)), deepL = ln.concat(...sub.map(s => s.lines)); return { p, x: self.x, all, lines: deepL, L: [x0 - 0.5, ...L], R: [x0 + own.length - 0.5, ...Rr] };
  };
  /* brothers and sisters of the founder: their parents stand above them, as far as anybody knows them */
  roots = roots.filter(p => wanted(p, 0)).sort((a, b) => a.born - b.born); let x = 0; const T = [], fam1 = roots.length > 1 && !o.van ? [...new Set(roots.flatMap(p => [p.pa, p.ma]))].filter(q => kinOf(q)) : [], y0 = fam1.length ? 1 : 0;
  for (const r of roots) { const s = build(r, y0); let lo = Math.min(...s.L); const d = x - lo; for (const n of s.all) n.x += d; for (const l of s.lines) { l.x += d; for (const q of l.to) q[0] += d; } s.x += d; x = Math.max(...s.R) + d + 0.6; lines.push(...s.lines); T.push(s); }
  if (fam1.length) { const mid = (T[0].x + T[T.length - 1].x) / 2, n = fam1.slice(0, 2).map((q, i, a) => put(q, mid + i - (a.length - 1) / 2, 0)).filter(Boolean); if (n.length) lines.push({ x: mid, y: 0, to: T.map(s => [s.x, 1]) }); }
  let w = 0, hh = 0, lo = 1e9; for (const n of nodes) lo = Math.min(lo, n.x); for (const n of nodes) { n.x += 0.5 - lo; w = Math.max(w, n.x + 0.5); hh = Math.max(hh, n.y + 1); } for (const l of lines) { l.x += 0.5 - lo; for (const q of l.to) q[0] += 0.5 - lo; }
  const f = houseInfo(id).head, m = f && nodes.find(n => n.id === f.id && !n.mate) || nodes[0] || { x: 0, y: 0 }; return { id, name: houseTitle(h), w: nodes.length ? w : 0, h: hh, nodes, lines, mid: { x: m.x, y: m.y } };
}
