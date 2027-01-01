'use strict';
/* Peoples that live in one country: what they think of each other, who is welcome where, and the quarters in which newcomers live.
   r.duld = [0..100 per people]: what the court of realm r thinks of each people (its own: 100). It moves slowly towards duldGoal (nature, trade, war, faith, years together, the ruler) and jumps when something happens (duldBump).
   r.dwhy = {people: [{n sentence, v, t}]}: the last things that changed it, for the screens.
   t.sam = {people: {t since, n how many, x, y middle of the quarter, h its houses, al its altar, nm its name, nx next building}}: every other people of which at least four live in town t.
   For everybody: samenBoss(t) the people in charge, duldOf(t, people) what the town itself thinks (it may differ from its king), welkom(t, people), duldBump(r, people, v, why), samenInfo(t or r) for the cards. */

let SAMEN_STAP = 1;      /* 1 = opinions, moving and quarters; 2 = also the four ways of living together, anger, laws and habits */
const volkN = q => RACES[q].many.toLowerCase(), samenBoss = t => { const R = realmOf2(t); return R && !R.mini ? R.race : t.race; };
/* before anything has happened [row: who thinks it, column: about whom]. Kabouters are curious, elves look down on everybody, dwarves trust nobody but keep their word, orcs only respect who is strong, and humans differ from country to country (DULDW) */
const DULD0 = [[100, 55, 58, 30, 63], [44, 100, 33, 14, 60], [46, 35, 100, 20, 57], [34, 22, 42, 100, 20], [72, 76, 68, 46, 100]], DULDW = [20, 8, 7, 11, 9];
const duldStart = r => r.duld = DULD0[r.race].map((v, q) => q === r.race ? 100 : clamp(Math.round(v + (hash2(r.id * 7 + q, 431) - 0.5) * 2 * DULDW[r.race]), 4, 94));

/* ------------------------------------------------------------------ the opinion of a country */
/* everything that weighs: [[key, points]], the sentences are in DULDZIN */
function duldWhy(r, q) {
  const o = [], add = (k, v) => { if (Math.abs(v) >= 1) o.push([k, v]); }; add('aard', DULD0[r.race][q] + (hash2(r.id * 7 + q, 431) - 0.5) * 2 * DULDW[r.race]); let tr = 0, war = 0, ally = 0, str = 0;
  for (const z of S.realms) { if (z === r || z.race !== q || z.mini || !z.alive) continue; const L = relIf(r.id, z.id); if (!L || !L.known) continue; tr = Math.max(tr, L.trade || 0); if (L.war) war = 1; if (L.ally) ally = 1; str = Math.max(str, power(z) / Math.max(4, power(r))); }
  add('tij', r.tij ? r.tij[q] : 0); add('handel', Math.min(9, tr * 0.7)); if (war) add('oorlog', -24); if (ally) add('bond', 9); if (r.race === RACE_ORC && str) add(str > 1 ? 'sterk' : 'zwak', clamp((str - 0.9) * 24, -12, 30));
  add('oudzeer', -Math.min(16, 5 * S.oldWars.filter(w => S.time - w.to < YEAR * 40 && (w.ai === r.id && w.br === q || w.bi === r.id && w.ar === q)).length));
  let yrs = 0, f1 = 0, n = 0, wed = 0, sh = 0; for (const t of S.towns) { if (t.realm !== r.id) continue; const s = t.sam && t.sam[q]; if (!s) continue; yrs = Math.max(yrs, (S.time - s.t) / YEAR); n += s.n; f1 += s.fs || 0; wed += s.wed || 0; if (!s.eigen) sh = Math.max(sh, s.n / Math.max(30, t.people.length)); }
  add('jaren', Math.min(11, Math.sqrt(yrs) * 1.5)); add('trouw', Math.min(6, wed * 0.8)); add('druk', -Math.max(0, sh - 0.17) * 75); if (n && r.faith) add(f1 > n * 0.5 ? 'geloof' : 'anders', f1 > n * 0.5 ? 5 : pol(r, 'dwang') ? -9 : -2);
  const k = S.pById.get(r.ruler); if (k) { const v = clamp((has(k, 'vrede') ? 7 : 0) + (has(k, 'wijs') ? 7 : 0) + (has(k, 'vriend') ? 4 : 0) + (has(k, 'teer') ? 2 : 0) - (has(k, 'wreed') ? 14 : 0) - (has(k, 'drift') ? 6 : 0) - (has(k, 'laf') ? 4 : 0), -18, 12); add(v > 0 ? 'goedhart' : 'hardhart', v); }
  add('open', (pol(r, 'handel') ? 4 : 0) + (pol(r, 'vrij') ? 3 : 0)); if (pol(r, 'dicht')) add('dicht', -10); if (r.bok && r.bok.q === q && r.bok.t > S.time) add('bok', -18); { const W = r.wet && r.wet[q]; if (W && W.until > S.time) { const up = W.m === 'gast' || W.m === 'gelijk'; add(up ? 'wet' : 'wetweg', up ? 14 : -10); } } return o;      /* people get used to a law, in both directions */
}
const DULDZIN = { tij: '', wet: 'de wet beschermt ze, en dat went', wetweg: 'de wet houdt ze klein', druk: 'het gaat de oude bewoners te snel', handel: 'er wordt veel gehandeld', oorlog: 'er is oorlog', bond: 'ze zijn bondgenoten', sterk: 'ze zijn sterk, en dat telt hier', zwak: 'ze zijn zwak, en dat telt hier', oudzeer: 'de oude oorlogen zijn niet vergeten', jaren: 'ze wonen al jaren naast elkaar', trouw: 'er zijn gemengde gezinnen', geloof: 'ze delen hun geloof', anders: 'ze geloven iets anders', goedhart: 'de vorst heeft een goed hart', hardhart: 'de vorst moet er niets van hebben', open: 'het hof houdt van open deuren', dicht: 'het hof houdt de grenzen dicht', bok: 'ze kregen de schuld van de slechte tijd' };
const zacht = v => 50 + 44 * Math.tanh((v - 50) / 46);                    /* nobody is loved or hated without end */
const duldGoal = (r, q) => zacht(duldWhy(r, q).reduce((s, z) => s + z[1], 0));
function duldBump(r, q, v, why) { if (!r || r.mini || q === r.race || !v) return; if (!r.duld) duldStart(r); r.duld[q] = clamp(r.duld[q] + v, 2, 98); if (!why) return; const D = r.dwhy || (r.dwhy = {}), L = D[q] || (D[q] = []), m = L.find(z => z.n === why); if (m) { m.v += v; m.t = S.time; } else L.unshift({ n: why, v, t: S.time }); if (L.length > 4) L.length = 4; }
{ const f = realmDay; realmDay = function (r) { f(r); if (r.mini || !r.alive) return; if (!r.duld) duldStart(r); if (SAMEN_STAP > 1) zondebok(r); if ((r.day + r.id) % 3) return; if (!r.tij) r.tij = [0, 0, 0, 0, 0]; for (let q = 0; q < 5; q++) if (q !== r.race) { r.tij[q] = clamp(r.tij[q] * 0.975 + gauss() * 2.2, -20, 20); r.duld[q] += (duldGoal(r, q) - r.duld[q]) * 0.04; } }; }      /* about half of the way in twelve years; r.tij = the mood of the day, that comes and goes in the course of a generation */

/* what the people of one town think: mostly what the court thinks, but a port is used to strangers, and whoever has lived next door for years is no stranger any more */
function duldOf(t, q) {
  if (q === samenBoss(t)) return 100; const R = realmOf2(t), D = R && !R.mini ? R.duld || duldStart(R) : DULD0[t.race], s = t.sam && t.sam[q], v = !R || R.mini || R.race === t.race || q === t.race ? D[q] : (D[q] + DULD0[t.race][q]) / 2;
  return zacht(v + (hash2(t.id * 5 + q, 811) - 0.5) * 22 + (t.hstad ? 6 : 0) + (s ? Math.min(7, (S.time - s.t) / YEAR * 0.3) : 0));
}
const warWith = (R, q) => !!R && S.realms.some(z => z.race === q && z !== R && atWar(R.id, z.id));
/* may somebody of this people come and live here? mercy = they come as refugees */
function welkom(t, q, mercy) { if (q === t.race) return true; const R = realmOf2(t), k = R && S.pById.get(R.ruler); return duldOf(t, q) >= (t.hstad ? 36 : 43) - (mercy ? 9 + (k && (has(k, 'vriend') || has(k, 'teer') || has(k, 'vrede')) ? 8 : 0) : 0) && (mercy || !pol(R, 'dicht') && !warWith(R, q)); }

/* ------------------------------------------------------------------ what happens between peoples */
{ const f = declareWar; declareWar = function (a, b, why, o) { const w = f(a, b, why, o); if (w && a.race !== b.race) { duldBump(a, b.race, -7); duldBump(b, a.race, -12, `${rN(a)} begon een oorlog`); } return w; }; }
{ const f = endWar; endWar = function (w, tell) { const a = S.rById.get(w.a), b = S.rById.get(w.b), n = S.oldWars.length; f(w, tell); const o = S.oldWars[S.oldWars.length - 1]; if (o && o.from === w.start && a && b) { o.ar = a.race; o.br = b.race; } }; }
{ const f = cartArrive; cartArrive = function (p, k, a, b) { f(p, k, a, b); if (k.k === 'aid' && a.race !== b.race) duldBump(realmOf2(b), a.race, 6, `${a.name} hielp met eten in een slechte tijd`); }; }
{ const f = marry; marry = function (p, q) {
  f(p, q); if (p.race === q.race || !p.town) return; const t = S.tById.get(p.town), R = realmOf2(t); if (!t) return; for (const z of [p.race, q.race]) if (z !== t.race) { const s = t.sam && t.sam[z]; if (s) s.wed = (s.wed || 0) + 1; duldBump(R, z, 1.2); }
  if (fresh('gemengd' + t.id, 30)) addLog('hart', `In ${t.name} trouwen ${een(p)} en ${een(q)}: ${fullName(p)} en ${fullName(q)}. ${pick(['De families moeten nog wennen aan elkaars soep', 'Op het feest wordt op twee manieren gedanst', 'Beide oma\'s willen de taart bakken'])}`, p.x, p.y, 2, p.id);
}; }
const een = p => ['een mens', 'een elf', 'een dwerg', 'een ork', 'een kabouter'][p.race];
/* somebody of another people in the same town is a neighbour: how strange that is depends on the town */
{ const f = fitScore; fitScore = function (p, q) { const s = f(p, q); if (s < 0 || p.race === q.race || p.town !== q.town || !p.town) return s; const t = S.tById.get(p.town); return t ? Math.max(0.01, s + clamp((duldOf(t, p.race === t.race ? q.race : p.race) - 52) / 40, -0.6, 1) * 1.2) : s; }; }

/* ------------------------------------------------------------------ newcomers */
/* some towns have something that draws strangers */
const lokt = t => 0.12 + Math.pow(hash2(t.id, 909), 1.6) * 2, samenMax = t => { const h = hash2(t.id, 909); return t.hstad || isHeart(t) ? 0.045 + Math.pow(h, 3) * 0.3 : 0.03 + Math.pow(h, 9) * 0.3; }      /* capitals and trading cities take in strangers more often than an ordinary town */, samenCap = (t, q) => clamp(0.05 + (duldOf(t, q) - 42) * 0.0068, 0.03, 0.33);
function samenTrek(t) {
  const pop = t.people.length, P = t.past; if (pop < (t.hstad ? 45 : 62) || t.siege || t.brand || t.fever > S.time || hardNow() || S.time < t.alarm || P && !P.end && P.k !== 'thuis' || t.food < t.eat * 2 || t.beds < pop - 5) return;
  const vr = vreemd(t); if (vr > pop * samenMax(t) || !chance(0.027 * lokt(t) * (t.hstad ? 1.7 : 1) * (isHeart(t) ? 1.4 : 1) * Math.min(1.8, pop / 90))) return; const R = realmOf2(t), i0 = t.y * G.W + t.x; let best = null, bs = 0.12;
  for (const z of S.towns) {
    if (z === t || z.race === t.race || z.people.length < 24 || z.siege || z.brand || z.fever > S.time || z.noway[t.id] > S.time || G.region[z.y * G.W + z.x] !== G.region[i0]) continue; const d = dist(z.x, z.y, t.x, t.y); if (d > 130 || !welkom(t, z.race)) continue; const Z = realmOf2(z), L = Z && R && Z !== R ? relIf(Z.id, R.id) : null; if (Z !== R && (!L || !L.known || L.war || L.v < -25)) continue;
    const s = t.sam && t.sam[z.race], cap = samenCap(t, z.race), w = (1.3 - d / 115) * (1 - (s ? s.n : 0) / (pop * cap)) * (s ? 1.5 : vr > 3 ? 0.45 : 1) * (Z === R ? 1.5 : clamp(0.75 + L.v / 70, 0.35, 1.5)) * (z.people.length > comfort(z) ? 1.3 : 0.8) * (z.food < z.eat * 1.2 ? 1.8 : 1) * (z.mood < 42 ? 1.5 : 1) * (0.5 + rnd()); if (w > bs) { bs = w; best = z; }
  }
  if (!best) return; const q = best.race, Q = RACES[q], young = Q.adult + (Q.life * 0.56 - Q.adult) * 0.5, n = t.sam && t.sam[q] ? 1 : 2, ok = shuffle(best.people.filter(p => p.race === q && isAdult(p) && ageOf(p) < young && !p.army && !p.trip && !p.trek && !p.prophet && !p.preg && !p.love && !['vorst', 'leider', 'priest', 'leraar', 'soldaat'].includes(p.job))).sort((a, b) => (b.spouse ? 1 : 0) + (has(b, 'zwerf') ? 2 : 0) - (a.spouse ? 1 : 0) - (has(a, 'zwerf') ? 2 : 0));
  let m = 0; for (const p of ok) { if (m >= n) break; if (p.town !== best.id) continue; const F = famOf(p, best); if (F.length > 7 || F.some(z => ['vorst', 'leider', 'priest'].includes(z.job))) continue; m++; for (const z of F) moveTo(z, best, t, isAdult(z) ? pick(TREKZIN).replace('{o}', t.name).replace('{v}', volkN(t.race)) : ''); }
}
const vreemd = t => { let n = 0; for (const q in t.sam || {}) if (!t.sam[q].eigen) n += t.sam[q].n; return n; };
/* with more newcomers than the town has room or work for, young families go back to their own people */
function samenTerug(t) {
  const pop = t.people.length, P = t.past; if (pop < 40 || t.siege || t.brand || P && !P.end && P.k !== 'thuis') return; const vr = vreemd(t) / pop, max = samenMax(t); if (vr < max * 1.2 + 0.015 || vr > 0.5 || !chance(Math.min(0.2, 0.05 * (vr / max - 1)))) return;
  const q = Object.keys(t.sam).map(Number).filter(q => !t.sam[q].eigen && q !== samenBoss(t)).sort((a, b) => t.sam[b].n - t.sam[a].n)[0]; if (q === undefined) return; const z = S.towns.filter(z => z !== t && z.race === q && samenBoss(z) === q && !z.siege && !z.brand && !(t.noway[z.id] > S.time) && z.food > z.eat * 1.5 && mayVisit(t, z) && G.region[z.y * G.W + z.x] === G.region[t.y * G.W + t.x] && dist2(z.x, z.y, t.x, t.y) < 30000).sort((a, b) => dist2(a.x, a.y, t.x, t.y) - dist2(b.x, b.y, t.x, t.y))[0]; if (!z) return;
  const Q = RACES[q], p = shuffle(t.people.filter(p => p.race === q && isAdult(p) && ageOf(p) < Q.life * 0.5 && !p.army && !p.trip && !p.trek && !p.prophet && !p.preg && !p.love && p.job !== 'vorst' && p.job !== 'leider')).find(p => famOf(p, t).every(z => z.race === q)); if (!p) return; for (const m of famOf(p, t)) moveTo(m, t, z, isAdult(m) ? `ging terug naar het eigen volk, in ${z.name}` : '');
}
const TREKZIN = ['zocht werk in {o}, bij de {v}', 'ging wonen in {o}, een stad van de {v}', 'verhuisde naar {o}, waar de {v} handen tekortkwamen'];
/* people without a home knock on the gate of strangers */
function poortDag() {
  const L = S.people.filter(p => !p.town && !p.trek && !p.army && !p.held && isAdult(p) && S.time > (p.wait || 0)), seen = new Set(); if (L.length < 3) return;
  for (const p of L) {
    if (seen.has(p)) continue; const g = L.filter(q => q.race === p.race && !seen.has(q) && dist2(q.x, q.y, p.x, p.y) < 500); for (const q of g) seen.add(q); if (g.length < 3) continue; const h = g.map(q => q.hist.find(h => /^vluchtte uit /.test(h.text) && S.time - h.t < YEAR * 3)).find(Boolean); if (!h) continue;
    const reg = G.region[(p.y | 0) * G.W + (p.x | 0)], C = S.towns.filter(t => !t.siege && !t.brand && G.region[t.y * G.W + t.x] === reg && dist2(t.x, t.y, p.x, p.y) < 2900).sort((a, b) => dist2(a.x, a.y, p.x, p.y) - dist2(b.x, b.y, p.x, p.y)); if (!C.length || C.some(t => t.race === p.race)) continue; const van = h.text.slice(13);
    for (const t of C.slice(0, 2)) {
      const R = realmOf2(t), in1 = welkom(t, p.race, 1), key = 'poort' + t.id + '_' + p.race; if (t.food < t.eat * 1.2) continue; if (in1) { for (const q of g) go(q, t.x, t.y, 'join', t.id, 2, 6000); if (fresh(key, 2)) { addLog('hand', `Voor de poort van ${t.name} staan ${volkN(p.race)} die uit ${van} zijn gevlucht. De poort gaat open`, t.x, t.y, 2); duldBump(R, p.race, 3, `${t.name} nam vluchtelingen op`); } break; }
      if (fresh(key, 2)) { addLog('ruzie', `Voor de poort van ${t.name} staan ${volkN(p.race)} die uit ${van} zijn gevlucht. De poort blijft dicht`, t.x, t.y, 2); for (const o of S.realms) if (o.race === p.race && !o.mini && R) { addMod(o.id, R.id, `de dichte poort van ${t.name}`, -6, 0.98); duldBump(o, R.race, -4, `${t.name} hield de poort dicht voor vluchtelingen`); } }
    }
  }
}

{ const f = faithDay; faithDay = function () { f(); poortDag(); }; }

/* ------------------------------------------------------------------ quarters */
const WIJKN = [['Mensenstraat', 'Mensenbuurt'], ['Elfenhof', 'Elfenbuurt'], ['Dwergenhoek', 'Dwergenstraat'], ['Orkenkwartier', 'Orkenkamp'], ['Kabouterstraat', 'Kabouterbuurt']];
const KOMEN = ['Ze vragen de hele dag hoe laat het is', 'Ze hebben alle bomen al een hand gegeven', 'Het bier was binnen een week op', 'Het is er wat luider geworden', 'Alle vensterbanken staan ineens vol jampotten'];
{ const f = townDay; townDay = function (t) { f(t); if (S.tById.has(t.id)) samenDay(t); }; }
function samenDay(t) {
  samenHaken(); const boss = samenBoss(t), n = [0, 0, 0, 0, 0], fs = [0, 0, 0, 0, 0]; for (const p of t.people) { n[p.race]++; if (p.faith && p.faith === t.faith) fs[p.race]++; } const A = t.sam;
  for (let q = 0; q < 5; q++) {
    if (q === t.race) { if (boss === q || n[q] < 6 || SAMEN_STAP < 2) { if (A) delete A[q]; continue; } const s = (t.sam || (t.sam = {}))[q] || (t.sam[q] = { t: S.time, n: 0, eigen: 1, x: -1, y: -1, h: [], al: 0, nm: '', nx: 1e12, wed: 0 }); s.n = n[q]; s.fs = fs[q]; manierDag(t, q, s); samenVrucht(t, q, s, realmOf2(t)); onvrede(t, q, s); continue; }
    let s = A && A[q]; if (s && s.eigen) { s.eigen = 0; s.nx = S.time + YEAR * (0.5 + rnd()); } if (!s) { if (n[q] < 4) continue; s = (t.sam || (t.sam = {}))[q] = { t: S.time, n: 0, x: -1, y: -1, h: [], al: 0, nm: '', nx: S.time + YEAR * (0.5 + rnd()), wed: 0 }; if (!t.past && t.people.length > 30 && fresh('samen' + t.id + '_' + q, 25)) addLog('huis', `In ${t.name} wonen nu ook ${volkN(q)}. ${KOMEN[q]}`, t.x, t.y, 2); }
    s.n = n[q]; s.fs = fs[q]; if (n[q] < 2) { delete A[q]; continue; } if (s.n < 6) s.h = []; else if ((t.day + t.id + q) % 3 === 0) wijkDag(t, q, s);
    if (q === boss) { s.m = ''; s.u = 0; s.st = 0; } else if (SAMEN_STAP > 1) { manierDag(t, q, s); samenVrucht(t, q, s, realmOf2(t)); if (t.sam && t.sam[q] === s) onvrede(t, q, s); }
  }
  if (t.sam && !Object.keys(t.sam).length) t.sam = null; if (SAMEN_STAP > 1 && (t.sam || t.wet)) { wetDag(t); gewoonte(t); } if (t.sam) samenTerug(t); samenTrek(t);
}
const inWijk = b => { const t = S.tById.get(b.town), A = t && t.sam; if (A) for (const q in A) if (+q === b.race && A[q].h && A[q].h.includes(b.id)) return true; return false; };
const thuisIn = b => b.res.map(id => S.pById.get(id)).filter(Boolean);
function wijkDag(t, q, s) {
  const H = t.blds.filter(b => b.type === 'house' && (b.prog >= 1 || b.up)); if (H.length < 5) return; if (s.x < 0 || !H.some(b => dist2(b.x, b.y, s.x, s.y) < 90)) wijkPlek(t, q, s, H);
  const other = new Set(); for (const z in t.sam) if (+z !== q) for (const id of t.sam[z].h || []) other.add(id); const mixed = p => { const m = p.spouse && S.pById.get(p.spouse); return !!m && m.race !== q; };
  const folk = t.people.filter(p => p.race === q && !mixed(p) && (b => !b || b.type === 'house')(p.home && S.bById.get(p.home))), L = H.filter(b => !other.has(b.id)).sort((a, b) => dist2(a.x, a.y, s.x, s.y) - dist2(b.x, b.y, s.x, s.y)), W = []; let beds = 0; for (const b of L) { if (beds > folk.length * 1.05 + 1) break; W.push(b); beds += bedsIn(b); } s.h = W.map(b => b.id); const In = new Set(W);
  // the quarter fills up: a family of newcomers changes houses with a family that lives there
  let m = 0; const away = folk.filter(p => isAdult(p) && !In.has(S.bById.get(p.home)));
  for (const p of away) {
    if (m > 2) break; const a = p.home && S.bById.get(p.home); if (p.home && In.has(a)) continue; const F = a ? thuisIn(a).filter(z => z.race === q) : famOf(p, t).filter(z => z.race === q);
    for (const b of W) {
      const R0 = thuisIn(b), vr = R0.filter(z => z.race !== q); if (b.prog < 1 && !b.up) continue; if (!vr.length && bedsIn(b) - R0.length >= F.length) { for (const z of F) moveIn(z, b); m++; break; }
      if (!a || !vr.length || vr.length < R0.length || vr.some(z => z.job === 'vorst' || z.job === 'leider' || z.race === q)) continue; const rest = a.res.length - F.length; if (bedsIn(a) - rest < vr.length || bedsIn(b) < F.length) continue; for (const z of vr) moveIn(z, a); for (const z of F) moveIn(z, b); m++; break;
    }
  }
  if (!s.nm && s.n > 9 && W.filter(b => thuisIn(b).some(z => z.race === q)).length > 2) { s.nm = WIJKN[q][(hash2(t.id, q) * 2) | 0]; addLog('huis', `Een stuk van ${t.name} heeft een nieuwe naam: ${/hof|kwartier|kamp/.test(s.nm) ? 'het' : 'de'} ${s.nm}`, s.x, s.y, 2); }
  if (S.time > s.nx && s.m !== 'onderdrukt') { s.nx = S.time + YEAR * (wijkBouw(t, q, s, W) ? 0.4 + rnd() * 0.6 : 0.3); if (!s.al) wijkAltaar(t, q, s, folk); }
}
/* where the quarter comes: near their own trading house or the houses they already have, not on the square and not in the fields */
function wijkPlek(t, q, s, H) {
  const K = t.blds.find(b => b.type === 'kantoor' && b.race === q), far = Math.max(6, ...H.map(b => dist(b.x, b.y, t.x, t.y))), O = Object.keys(t.sam).filter(z => +z !== q && t.sam[z].x >= 0).map(z => t.sam[z]); let best = null, bs = -1e9;
  for (const b of H) { let v = -Math.abs(dist(b.x, b.y, t.x, t.y) / far - 0.66) * 5 + hash2(b.id, 17) * 1.5; if (K) v += 5 - dist(b.x, b.y, K.x, K.y) * 0.4; for (const z of H) if (dist2(z.x, z.y, b.x, b.y) < 50) { if (z.race === q) v += 1.2; v += 0.12; for (const p of thuisIn(z)) if (p.race === q) v += 0.25; } for (const o of O) v -= Math.max(0, 9 - dist(o.x, o.y, b.x, b.y)); if (v > bs) { bs = v; best = b; } }
  if (best) { s.x = best.x; s.y = best.y; }
}
/* one house after another gets the roof and the door they know from home */
function wijkBouw(t, q, s, W) {
  const b = W.filter(b => b.prog >= 1 && b.race !== q).map(b => [b, thuisIn(b)]).filter(([, L]) => L.length && L.filter(z => z.race === q).length * 2 >= L.length).map(z => z[0])[0]; if (!b || t.siege || t.hurt && t.rebuild.length || t.blds.filter(b => b.prog < 1).length > 1 + t.people.length / 20) return 0;
  const c = costOf('house', b.tier, q).cost; for (const g in c) if (t[g] < c[g] * 0.7 + (g === 'wood' && CN > 1 ? t.people.length * 0.25 : 0)) return 0; b.race = q; upgrade(b, b.tier); b.vis = 1; return 1;
}
/* an altar of their own, when they believe something else and the town has a temple already */
function wijkAltaar(t, q, s, folk) {
  const c = {}; let f = 0; for (const p of folk) if (p.faith && p.faith !== t.faith) { c[p.faith] = (c[p.faith] || 0) + 1; if (c[p.faith] > (c[f] || 0)) f = p.faith; } if (!f || c[f] < 9 || !doneB(t, 'temple') || duldOf(t, q) < 45 || !S.fById.has(f)) return;
  const reg = G.region[t.y * G.W + t.x], i = nearestTile(s.x, s.y + 2, 7, j => !G.bld[j] && !G.road[j] && G.cost[j] > 0 && G.cost[j] < 8 && G.region[j] === reg && (!G.str[j] || G.str[j] === 4) && !G.pit[j]); if (i < 0) { s.al = -1; return; } const b = startB(t, 'shrine', { at: i }); if (!b) return; b.faith = f; b.race = q; s.al = b.id;
  const F = S.fById.get(f); addLog('geloof', `De ${volkN(q)} van ${t.name} krijgen een eigen altaar voor ${F.god}`, b.x, b.y, 2);
}
{ const f = goPray; goPray = function (p, t) { const s = t.sam && p.race !== t.race && t.sam[p.race], b = s && s.al > 0 && S.bById.get(s.al); if (b && b.prog >= 1 && b.faith === p.faith) { const d = doorOf(b); if (go(p, clampX(d[0] + rint(5) - 2), clampY(d[1] + rint(3) - 1), 'pray', b.id, 1)) return true; } return f(p, t); }; }

/* ------------------------------------------------------------------ four ways to live together */
/* s.m = 'gelijk' (everybody counts), 'gast' (live and trade, no say), 'apart' (a quarter and a tax of their own, only certain work) or 'onderdrukt' (heavy work, small portions, indoors after dark).
   It follows from what the town thinks (duldOf), or from a law of the land: r.wet = {people: {m, until, by}}. Under a foreign lord it is the people of the town itself that is treated like this; then t.sam holds them too, with eigen = 1.
   s.mt since when, s.u anger 0..100, s.st the one who speaks for them, s.stk the day they lay down their work. Oppression costs more than it brings: slow work, guards, angry neighbours; and it always ends, in a talk, in fear, in an exodus or in a war */
const MANIER = { onderdrukt: 0, apart: 1, gast: 2, gelijk: 3 }, HOE = ['onderdrukt', 'apart', 'gast', 'gelijk'];
const samenVan = p => { const t = p.town && S.tById.get(p.town), s = t && t.sam && t.sam[p.race]; return s && s.m && p.race !== samenBoss(t) ? s : null; }, hoeP = p => { const s = samenVan(p); return s ? MANIER[s.m] : 3; };
const LICHT = { ambacht: 1, handel: 1, vis: 1, jacht: 1, smid: 1, waard: 1, genees: 1, bard: 1 }, ZWAAR = { mijn: 1, hout: 1, bouw: 1, boer: 1, herder: 1, zoek: 1 };
/* may this person do this work? */
function samenMag(p, k) { const s = samenVan(p); if (!s || s.m === 'gelijk' || k === 'zoek' || k === 'priest' && p.prophet) return true; if (s.m === 'gast') return k !== 'soldaat' && k !== 'leraar' && (k !== 'priest' || !!s.eigen); return !!ZWAAR[k] || s.m === 'apart' && (!!LICHT[k] || k === 'priest' && !!s.eigen); }
/* nobody repairs or improves a house in a quarter that is kept small */
const samenKrot = (t, b) => { for (const q in t.sam) { const s = t.sam[q]; if (s.m === 'onderdrukt' && s.h && s.h.includes(b.id)) return true; } return false; };
const samenKracht = p => [0.62, 0.92, 1, 1.05][hoeP(p)], samenMood = p => { const s = samenVan(p); return !s ? 0 : s.m === 'onderdrukt' ? -20 : s.m === 'apart' ? -7 : s.m === 'gelijk' ? 4 : 0; };
const samenWacht = t => { let n = 0; for (const q in t.sam || {}) if (t.sam[q].m === 'onderdrukt') n += t.sam[q].n; return n ? 1 + n / 9 : 0; }, samenKlok = p => (HN > 20 || HN < 4.5) && hoeP(p) === 0 && S.time > (S.tById.get(p.town).alarm || 0);
GOALS.klok = { at(p) { GOALS.home.at(p); } }; DOING.klok = ['haast zich naar huis voor de avondklok', 'zit binnen. Het is avondklok'];
DOING.staak = ['loopt met de handen in de zakken naar het plein', 'staakt']; GOALS.staak = { at(p) { act(p, chance(0.5) ? A.SIT : A.TALK, 6 + rnd() * 5); }, end(p) { chat(p); } }; LAZY.staak = 1;
DOING.fluister = ['sluipt door de steeg', 'fluistert met anderen in het donker']; GOALS.fluister = { at(p) { act(p, A.TALK, 7 + rnd() * 3); } }; OWNTIME.fluister = 1;
{ const f = patrol; patrol = function (p, t) { if (t.sam && chance(0.5)) for (const q in t.sam) { const s = t.sam[q]; if (s.m === 'onderdrukt' && s.x >= 0) return go(p, clampX(s.x + rint(7) - 3), clampY(s.y + rint(7) - 3), 'patrol', 0, 1); } return f(p, t); }; }

{ const f = eatMeal; eatMeal = function (p, t) { if (!t.sam || hoeP(p) > 0) return f(p, t); const r = t.ration, a = p.sat; t.ration = (r || 1) * 0.78; f(p, t); t.ration = r; p.sat = a + (p.sat - a) * 0.9; }; }
{ const f = moodGoal; moodGoal = function (p, t) { return f(p, t) + (t.sam ? samenMood(p) + (t.gew ? Math.min(3, t.gew.length) : 0) : 0); }; }
{ const f = think; think = function (p) {
  if (p.town && !p.army && !p.trip && !p.trek) { const t = S.tById.get(p.town), s = t && t.sam && t.sam[p.race]; if (s && !t.siege && p.sat > 30 && isAdult(p)) { if (s.m === 'onderdrukt' && samenKlok(p) && !p.sick && p.sched && p.sched[schedIdx(p, HN)][1] !== 'slaap' && p.sched[schedIdx(p, HN)][1] !== 'eten' && goHome(p, t, 'klok')) return; if (s.stk === DN && HN > 8 && HN < 17 && p.sched && p.sched[schedIdx(p, HN)][1] === 'werk' && goPlaza(p, t, 'staak')) return; } }
  f(p);
}; }

const vorstN = R => { const k = R && S.pById.get(R.ruler); return k ? `${cap1(jobName(k))} ${k.name}` : 'De raad'; };
/* one step up or down, and what people say about it */
function hoeNu(t, q, s, R, m, law) {
  const was = s.m ? MANIER[s.m] : 2, Q = volkN(q), n = t.name, V = vorstN(R), first1 = !s.m; s.m = HOE[m]; s.mt = S.time; for (const p of t.people) if (p.race === q) { p.mood = clamp(p.mood + (m - was) * 9, 4, 100); p.sched = null; } if (first1 && m > 1 || s.n < 4) return; planJobs(t);
  for (const o of S.realms) if (o.race === q && !o.mini && o !== R) { const L = relIf(o.id, R.id); if (!L || !L.known) continue; if (m < was) { addMod(o.id, R.id, `hoe het de ${Q} van ${n} vergaat`, m ? -7 : -16, 0.985); duldBump(o, samenBoss(t), m ? -3 : -8, `${n} behandelt de ${Q} slecht`); } else if (m > was) addMod(o.id, R.id, `hoe het de ${Q} van ${n} vergaat`, 12, 0.98); }
  if (law) return;
  const z = s.eigen ? [`De nieuwe heren van ${n} laten de ${Q} het zware werk doen. Na donker moeten ze binnenblijven`, `Onder de nieuwe heren van ${n} betalen de ${Q} een eigen belasting`, `In ${n} mogen de ${Q} weer werken waar ze willen. De nieuwe heren zijn eraan gewend`, `In ${n} zitten de ${Q} weer in de raad, naast hun nieuwe heren`][m]
    : m > was ? [0, `In ${n} hoeven de ${Q} na donker niet meer binnen te blijven. Ook het zware werk wordt eerlijker verdeeld`, `In ${n} mogen de ${Q} weer wonen en werken waar ze willen`, `In ${n} tellen de ${Q} voortaan mee. Ze mogen stemmen, dienen en mopperen, net als iedereen`][m]
    : [`In ${n} moeten de ${Q} voortaan het zware werk doen en na donker binnenblijven. ${V} noemt dat orde`, `${V} geeft de ${Q} van ${n} een eigen wijk, een eigen poort en een eigen belasting`, `In ${n} mogen de ${Q} niet meer meepraten in de raad. ${V} vond het er te druk`][m];
  if (z) addLog(m > was ? 'hand' : 'ruzie', z, t.x, t.y, m === 0 || m === 3 ? BIG(2.6) : 2);
}
/* what the town thinks decides, one step at a time, unless there is a law */
function manierDag(t, q, s) {
  const R = realmOf2(t); if (!R || R.mini || t.people.length < 12) { s.m = s.m || 'gast'; return; } if (S.time < (s.mn || 0)) return; s.mn = S.time + DAY * 3;
  const W = R.wet && R.wet[q] && R.wet[q].until > S.time ? R.wet[q] : null, P = t.past, d = duldOf(t, q) - (s.eigen && P && P.k === 'hard' && S.time - P.t < YEAR * 12 ? 16 : 0), was = s.m ? MANIER[s.m] : -1; let m = W ? MANIER[W.m] : d >= (was > 2 ? 60 : 68) && S.time - s.t > YEAR * 5 ? 3 : d >= (was > 1 ? 40 : 46) ? 2 : d >= (was > 0 ? 24 : 28) ? 1 : 0; if (m < 1 && s.n < 6) m = 1;
  if (was < 0) return hoeNu(t, q, s, R, m); if (m === was || !W && S.time - s.mt < YEAR * 4) return; hoeNu(t, q, s, R, W ? m : was + Math.sign(m - was), W);
}
/* free by law, in the whole country: how = praat | angst | volk | wijs | hemel */
function samenVrij(t, q, s, R, how, z) {
  const yrs = 22 + rnd() * 14; (R.wet || (R.wet = {}))[q] = { m: 'gast', until: S.time + YEAR * yrs, by: how }; R.duld = R.duld || duldStart(R); R.duld[q] = Math.max(R.duld[q], 46) + 3; s.u = 6;
  for (const o of S.towns) { const a = o.realm === R.id && o.sam && o.sam[q]; if (!a || !a.m || MANIER[a.m] > 1) continue; a.u = Math.min(a.u || 0, 10); hoeNu(o, q, a, R, 2, 1); for (const p of o.people) if (p.race === q) { p.mood = Math.min(100, p.mood + 16); if (isAdult(p) && chance(0.5)) life(p, `vierde dat de ${volkN(q)} van ${o.name} weer vrij waren`); } } t.feast = Math.max(t.feast || 0, DN + 1); addLog('hand', z, t.x, t.y, BIG(3));
}

/* ------------------------------------------------------------------ anger, and every way out */
/* they meet at night, without a lantern */
function fluisterNu(z) {
  const t = S.tById.get(z.id), s = t && t.sam && t.sam[z.q]; if (!s || HN < 20.5 || t.siege) return; const L = shuffle(t.people.filter(p => p.race === z.q && isAdult(p) && !p.army && !p.trip && !p.held && !p.sick && !p.prophet)).slice(0, 7); if (L.length < 4) return;
  const i = nearestTile(s.x >= 0 ? s.x + 2 : t.x + 7, s.x >= 0 ? s.y + 3 : t.y + 7, 8, j => G.cost[j] > 0 && G.cost[j] < 8 && !G.bld[j]); if (i < 0) return; if (s.st && S.pById.get(s.st) && !L.some(p => p.id === s.st)) L[0] = S.pById.get(s.st);
  L.forEach((p, k) => { if (!p || p.town !== t.id) return; dropGoal(p); p.inside = 0; p.oth = (L[(k + 1) % L.length] || p).id; if (!go(p, clampX(i % G.W + k % 3 - 1), clampY(((i / G.W) | 0) + (k / 3 | 0) - 1), 'fluister', 0, 1)) p.oth = 0; }); s.u = Math.min(100, s.u + 2);
}
/* equal peoples learn from each other and trade more; whoever keeps a people small loses friends */
function samenVrucht(t, q, s, R) {
  if (!R || R.mini || !s.m) return; const m = MANIER[s.m]; if (m > 2) R.know += Math.min(0.06, s.n * 0.002); if (m === 2 || m === 3 || m === 0) for (const z of S.realms) { if (z === R || z.race !== q || z.mini) continue; const L = relIf(z.id, R.id); if (L && L.known && !L.war) L.trade = m ? Math.min(20, (L.trade || 0) + 0.012 * m) : (L.trade || 0) * 0.97; }
  if (m > 2 && s.n > 6 && !t.siege && !hardNow() && chance(0.008) && fresh('samenfeest' + t.id, 9)) { t.feast = Math.max(t.feast || 0, DN + 1); duldBump(R, q, 2, `ze vierden samen feest in ${t.name}`); addLog('feest', `In ${t.name} vieren ${volkN(samenBoss(t))} en ${volkN(q)} samen feest. Het duurt twee keer zo lang, want niemand wil als eerste naar huis`, t.x, t.y, 2); }
}
/* once a day for a people that is kept small */
function onvrede(t, q, s) {
  const R = realmOf2(t), m = MANIER[s.m], k = R && S.pById.get(R.ruler), Q = volkN(q), n = t.name, h = (x, v) => k && has(k, x) ? v : 0, st = s.st ? S.pById.get(s.st) : null; if (s.st && (!st || st.town !== t.id)) s.st = 0;
  s.u = clamp((s.u || 0) + [0.95, 0.15, -0.35, -0.8][m] + (m > 1 ? 0 : (t.ration < 0.7 ? 0.4 : 0) + (st ? 0.35 : 0) + h('wreed', 0.25) + (S.time - s.mt > YEAR * 24 ? 1.5 : 0)), 0, 100); const u = s.u; if (m > 1 || !R || R.mini || t.siege || t.brand || R.war && t.alarm > S.time) return;
  const day = HN < 12, folk = () => t.people.filter(p => p.race === q && isAdult(p) && !p.army && !p.trip && !p.held);
  if (u > 14 && chance(0.045)) { later('fluister', Math.max(0.05, (21.6 - HN) / 24), t.x, t.y, { id: t.id, q }); if (fresh('fluister' + t.id, 7)) addLog('ruzie', `In ${n} komen ${Q} 's nachts bij elkaar, zonder lantaarn. Wie het vraagt, hoort dat ze zitten te kaarten`, s.x >= 0 ? s.x : t.x, s.x >= 0 ? s.y : t.y, 2); }
  if (u > 28 && chance(0.014)) { s.stk = DN + 1; for (const p of folk()) { p.sched = null; if (chance(0.3)) life(p, 'legde het werk neer'); } if (fresh('staak' + t.id, 3)) addLog('ruzie', `De ${Q} van ${n} leggen het werk neer. ${t.rock && !s.eigen ? 'De mijn is stil' : 'Niemand hakt hout'}, en in het raadhuis zoeken ze uit hoe een bezem werkt`, t.x, t.y, 2); if (chance(0.22 + h('wijs', 0.25) + h('vriend', 0.2) + h('vrede', 0.2) + h('laf', 0.15) - h('wreed', 0.2))) return hoeNu(t, q, s, R, m + 1); s.u += 5; }
  if (u > 36 && chance(0.02)) samenVlucht(t, q, s, R);
  if (u > 42 && !st && chance(0.04)) { const c = folk().filter(p => !isOld(p)).sort((a, b) => b.cha + b.brave * 0.5 - a.cha - a.brave * 0.5)[0]; if (c) { s.st = c.id; life(c, `werd de stem van de ${Q} van ${n}`); if (!c.title) c.title = 'de Stem'; addLog('ziel', `${fullName(c)} zegt hardop wat de ${Q} van ${n} al jaren fluisteren. Steeds meer mensen blijven staan om te luisteren`, c.x, c.y, 2, c.id); } }
  if (st && k && chance(0.005 + h('wijs', 0.014) + h('vrede', 0.014) + h('vriend', 0.009) - h('wreed', 0.005) + st.cha * 0.006)) { life(st, `praatte een nacht lang met ${vorstN(R).toLowerCase().replace(k.name.toLowerCase(), k.name)}`); return samenVrij(t, q, s, R, 'praat', `${st.name} en ${vorstN(R).charAt(0).toLowerCase() + vorstN(R).slice(1)} praten een hele nacht. In de ochtend is de wet op de ${Q} van ${n} van tafel`); }
  if (k && chance(0.0015 + h('wijs', 0.006) + h('vrede', 0.006))) return samenVrij(t, q, s, R, 'wijs', `${vorstN(R)} leest de wet op de ${Q} van ${n} nog eens hardop voor, schaamt zich en gooit hem in het vuur`);
  if (u > 60 && k && chance(0.012 + h('laf', 0.03))) return samenVrij(t, q, s, R, 'angst', `${vorstN(R)} schrapt de wet op de ${Q} van ${n}. Uit goedheid, zegt ${k.male ? 'hij' : 'zij'}. Het bed stond al een week voor de deur geschoven`);
  if (u > 40 && R.war === 0 && CN < 3 && chance(0.008)) { const z = S.realms.filter(z => z.race === q && z !== R && !z.mini && z.alive && !z.war && power(z) > power(R) * 0.8).map(z => [z, relIf(z.id, R.id)]).filter(([, L]) => L && L.known && L.reach && !L.ally && !L.war && S.time > L.truce && L.v < 30)[0]; if (z) { declareWar(z[0], R, `de vrijheid van de ${Q} van ${n}`); s.u = Math.min(100, s.u + 12); return; } }
  if (day && (u > 97 || u > 78 && chance(0.05))) samenOpstand(t, q, s, R, folk());
}
/* families slip away at night, to a town of their own people */
function samenVlucht(t, q, s, R) {
  const z = eigenStad(t, q, R)[0]; if (!z) return 0;
  const out = new Set(); for (const p of shuffle(t.people.filter(p => p.race === q && isAdult(p) && !p.army && !p.trip && !p.held && p.id !== s.st))) { if (out.size > 5) break; const F = famOf(p, t); if (F.every(z => z.race === q) && F.length < 7) for (const z of F) out.add(z); } if (!out.size) return 0;
  for (const p of out) moveTo(p, t, z, isAdult(p) ? `vluchtte 's nachts uit ${t.name} naar ${z.name}` : ''); if (fresh('vlucht' + t.id, 4)) addLog('hand', `In de nacht zijn ${out.size} ${volkN(q)} uit ${t.name} vertrokken naar ${z.name}. Op tafel staat de soep nog warm`, t.x, t.y, 2); return out.size;
}
/* the day it bursts */
function samenOpstand(t, q, s, R, F) {
  const Q = volkN(q), n = t.name, k = S.pById.get(R.ruler), st = s.st ? S.pById.get(s.st) : null, V = vorstN(R); if (s.eigen) { s.u = 30; t.loyal = 5; for (const p of F) p.mood = Math.min(100, p.mood + 20); revolt(t, R); return; }
  if (s.n > t.people.length * 0.56 && t.id !== R.cap) return samenOver(t, q, s, R);
  let me = 0, them = 0; for (const p of F) if (!isOld(p)) me += 0.5 + p.brave; for (const p of t.people) if (p.race !== q && isAdult(p) && !p.army) them += p.job === 'soldaat' ? 2.2 : p.brave > 0.7 ? 0.35 : 0.06; const x = me / Math.max(1, them) + (rnd() - 0.5) * 0.7 + (st ? st.cha * 0.3 : 0) - (k && has(k, 'wreed') ? 0.35 : 0);
  for (const p of F) { dropGoal(p); p.inside = 0; go(p, clampX(t.x + rint(7) - 3), clampY(t.y + 2 + rint(4)), 'staak', 0, 1); }
  if (x > 0.75) return samenVrij(t, q, s, R, 'volk', `Alle ${Q} van ${n} lopen zwijgend naar het raadhuis${st ? `, met ${fullName(st)} voorop` : ''}. De wachters doen een stap opzij. Die avond is de wet verscheurd`);
  if (s.n > 5 && samenUit(t, q, s, R, st)) return;
  s.u = 34; for (const p of F) if (chance(0.15)) { p.hp = Math.max(p.mhp * 0.3, p.hp - p.mhp * 0.4); life(p, `werd van het plein van ${n} gejaagd`); } for (const o of S.realms) if (o !== R && !o.mini && o.alive) { const L = relIf(o.id, R.id); if (L && L.known) addMod(o.id, R.id, `het plein van ${n}`, o.race === q ? -22 : -7, 0.985); } for (const z of t.people) if (z.race !== q) z.mood = Math.max(5, z.mood - 6);
  if (st) { const z = eigenStad(t, q, R)[0]; if (z) moveTo(st, t, z, `ontsnapte over de daken uit ${n}`); s.st = 0; }
  addLog('ruzie', `Soldaten jagen de ${Q} van het plein van ${n}. ${st ? `${fullName(st)} ontsnapt over de daken` : 'Het plein blijft leeg achter'}. ${V} laat alle deuren dubbel op slot doen`, t.x, t.y, BIG(3));
}
/* they are with most by now: the town changes hands without a siege, and goes to a country of their own people or its own way */
function samenOver(t, q, s, R) {
  const was = t.race, z = S.realms.filter(z => z !== R && z.race === q && z.alive && !z.mini && (L => L && L.known && L.reach && L.dist < 90)(relIf(z.id, R.id))).sort((a, b) => b.pop - a.pop)[0]; t.race = q; t.orig = z ? z.id : 0; t.past = null; if (typeof planRace === 'function') planRace(t, was); t._i = null; G.dirtyB = true;
  delete t.sam[q]; const l = S.pById.get(t.leader); if (l && l.race !== q) { if (l.job === 'leider') l.job = ''; l.sched = null; t.leader = 0; } addLog('vlag', `In ${t.name} zijn de ${volkN(q)} met de meesten, en ze zijn het zat. Het dorpsbord wordt overgeschilderd`, t.x, t.y, 2); revolt(t, R);
}
/* no empty land left: then all of them to the nearest town of their own people */
function samenThuis(t, q, s, R, st) {
  const z = eigenStad(t, q, R)[0], grp = t.people.filter(p => p.race === q && !p.army && !p.trip && !p.held && !(z => z && z.race !== q && z.town === t.id)(p.spouse && S.pById.get(p.spouse))); if (!z || grp.filter(isAdult).length < 4) return false; const lead = st && grp.includes(st) ? st : grp.filter(isAdult).sort((a, b) => b.cha - a.cha)[0];
  for (const p of grp) { p.mood = Math.min(100, p.mood + 10); moveTo(p, t, z, isAdult(p) ? `liep met alle ${volkN(q)} de poort van ${t.name} uit` : ''); } addLog('vlag', `Alle ${grp.length} ${volkN(q)} van ${t.name} lopen de poort uit, ${fullName(lead)} voorop, naar ${z.name}. De volgende dag is er in ${t.name} geen brood`, t.x, t.y, BIG(3.4), lead.id); duldBump(R, q, 4); return true;
}
const eigenStad = (t, q, R) => S.towns.filter(z => z !== t && z.race === q && samenBoss(z) === q && !z.siege && !z.brand && !(t.noway[z.id] > S.time) && !(z.noway[t.id] > S.time) && G.region[z.y * G.W + z.x] === G.region[t.y * G.W + t.x] && z.realm !== R.id && dist2(z.x, z.y, t.x, t.y) < 24000).sort((a, b) => dist2(a.x, a.y, t.x, t.y) - dist2(b.x, b.y, t.x, t.y));
/* they all leave together, and build a place of their own */
function samenUit(t, q, s, R, st) {
  const site = findTownSite(q, t.x, t.y, 70, null, 24); if (site < 0) return samenThuis(t, q, s, R, st); const x = site % G.W, y = (site / G.W) | 0, path = findPath(t.x, t.y, x, y, 16000); if (!path || !path.length) return samenThuis(t, q, s, R, st); const end = path[path.length - 1]; if (dist2(end % G.W, (end / G.W) | 0, x, y) > 9) return samenThuis(t, q, s, R, st);
  const grp = t.people.filter(p => p.race === q && !p.army && !p.trip && !p.held && !(z => z && z.race !== q && z.town === t.id)(p.spouse && S.pById.get(p.spouse))); if (grp.filter(isAdult).length < 6) return samenThuis(t, q, s, R, st); const lead = st && grp.includes(st) ? st : grp.filter(isAdult).sort((a, b) => b.cha - a.cha)[0], k = { id: S.nid++, realm: 0, site, x, y, lead: lead.id, town: 0, until: S.time + DAY * 7, from: t.id, uit: t.name }; S.treks.push(k); S.kById.set(k.id, k); k.food = Math.min(t.food * 0.3, grp.length * 5); t.food -= k.food; k.wood = Math.min(t.wood * 0.25, 30); t.wood -= k.wood;
  for (const p of grp) { leaveTown(p); dropGoal(p); p.trek = k.id; const a = findPath(p.x, p.y, t.x, t.y, 1400, 2) || []; p.path = a.concat(path); p.pi = 0; p.g = 'trek'; p.gi = k.id; p.tx = x; p.ty = y; p.tn = 2; p.tries = 0; p.act = A.WALK; p.inside = 0; p.foe = p.foeA = 0; p.mood = Math.min(100, p.mood + 15); life(p, `liep met alle ${volkN(q)} de poort van ${t.name} uit`); }
  addLog('vlag', `Alle ${grp.length} ${volkN(q)} van ${t.name} lopen de poort uit, ${fullName(lead)} voorop. Niemand houdt ze tegen. De volgende dag is er in ${t.name} geen brood`, t.x, t.y, BIG(3.6), lead.id); duldBump(R, q, 4); return true;
}
/* when barns are empty or a fever goes round a poor ruler looks for somebody to blame */
function zondebok(r) {
  if (r.bok && S.time < r.bok.t + YEAR * 10) return; const k = S.pById.get(r.ruler); if (!k) return; for (const t of S.towns) {
    if (t.realm !== r.id || !t.sam || !(t.hunger > 2 || t.sickN > t.people.length * 0.1)) continue; if (!chance(0.035 * (has(k, 'wreed') ? 2.2 : 1) * (has(k, 'laf') ? 1.8 : 1) * (has(k, 'wijs') ? 0.15 : 1) * (has(k, 'vrede') || has(k, 'vriend') ? 0.35 : 1))) continue; const q = Object.keys(t.sam).map(Number).filter(q => q !== samenBoss(t) && t.sam[q].n > 3).sort((a, b) => r.duld[a] - r.duld[b])[0]; if (q === undefined) continue;
    r.bok = { q, t: S.time + YEAR * 5 }; duldBump(r, q, -13, `${k.name} gaf ze de schuld van ${t.hunger > 2 ? 'de lege schuren' : 'de koorts'}`); addLog('ruzie', t.hunger > 2 ? `In ${t.name} zijn de schuren leeg. ${vorstN(r)} wijst naar de ${volkN(q)}, en niet naar de eigen rekensom` : `In ${t.name} gaat de koorts rond. ${vorstN(r)} wijst naar de ${volkN(q)}. Die liggen zelf ook in bed`, t.x, t.y, 2); return;
  }
}

/* ------------------------------------------------------------------ the funny side: a law that comes by itself when strangers live in town */
/* t.wet = {k which one, t since, until}. Mild, silly, and the joke is on the law. {t} town, {Q} the strangers (many), {een} one of them, {P} a name, {V} the ruler. maak = when it is made, n = small news, weg = when it goes, doe(p) = what you see somebody do */
const WETTEN = [
  [ /* mensen */
    { n: 'Ieder volk een eigen rij bij de bakker', maak: 'In {t} krijgt ieder volk een eigen rij bij de bakker. De bakker heeft maar één arm per kant', nu: ['De {q}rij bij de bakker van {t} was zo kort dat drie mensen zich verkleedden', '{P} uit {t} stond een ochtend lang in de verkeerde rij, en kreeg toen het warmste brood', 'De bakker van {t} weet niet in welke rij zijn eigen vrouw hoort'], weg: 'De rijen bij de bakker van {t} zijn afgeschaft. Iedereen dringt weer gewoon voor', doe: p => p.act === A.TRADE || p.g === 'plaza' && p.act === A.IDLE ? 'staat in de eigen rij bij de bakker' : '' },
    { n: 'Wie het raadhuis binnengaat, neemt de hoed af', maak: 'Wie in {t} het raadhuis in wil, moet de hoed afnemen. Ook wie geen hoed heeft', nu: ['{P} uit {t} leende een hoed om hem af te kunnen nemen', 'Bij het raadhuis van {t} staat een rek met honderd hoeden. Niemand weet welke van wie is'], weg: 'In {t} mag de hoed weer ophouden in het raadhuis. Het tochtte er al jaren', doe: p => p.g === 'rule' || p.g === 'plaza' && p.act === A.SIT ? 'draait een geleende hoed rond in de handen' : '' },
    { n: 'Op straat wordt de tijd gezegd', maak: 'In {t} moet iedereen weten hoe laat het is. Wie het niet weet, moet het drie keer vragen', nu: ['{P} uit {t} zegt al de hele dag dat het bijna middag is. Eén keer klopte het', 'In {t} hebben de {Q} een eigen klok gemaakt. Hij loopt achteruit, maar wel heel precies'], weg: 'In {t} mag weer iedereen te laat komen. De raad was zelf te laat voor de stemming', doe: p => p.g === 'plaza' && p.act === A.IDLE ? 'vraagt voor de derde keer hoe laat het is' : '' },
  ],
  [ /* elfen */
    { n: 'Na zonsondergang spreekt iedereen zacht', maak: 'Na zonsondergang mag er in {t} alleen nog gefluisterd worden. Ook door {Q}', nu: ['In {t} moesten drie {Q} fluisterend ruzie maken', '{P} uit {t} moest niezen na zonsondergang, en bood het bos daarna zijn excuses aan', 'In {t} snurkt een van de {Q}. De raad vergadert er al drie avonden over, heel zacht'], weg: 'In {t} mag er weer hardop gepraat worden in het donker. Niemand verstond de raad nog', doe: p => p.act === A.TALK && (HN > 20 || HN < 6 || DARK > 0.6) ? p.race === RACE_ORC ? 'maakt fluisterend ruzie' : 'praat heel zachtjes' : '' },
    { n: 'Wie langs een boom loopt, groet hem', maak: 'In {t} moet iedereen de bomen groeten, ook wie haast heeft', nu: ['{P} uit {t} groette elke boom en kwam pas tegen de avond op het werk aan', 'Een van de {Q} van {t} heeft per ongeluk een paal gegroet. De paal is nu een boom, zegt de raad'], weg: 'In {t} hoeft niemand de bomen meer te groeten. De bomen laten niets merken', doe: p => p.path && p.g === 'walk' ? 'groet beleefd elke boom' : p.g === 'rest' && p.act === A.SIT ? 'zegt gedag tegen een boom' : '' },
    { n: 'Eten gebeurt met houten lepels', maak: 'Metaal klinkt lelijk, vinden ze in {t}. Eten mag er alleen nog met houten lepels', nu: ['{P} uit {t} heeft de lepel opgegeten. Het smaakte beter dan de soep, zegt {hij}', 'De {Q} van {t} snijden nu lepels met steeds meer krullen. De elfen doen alsof ze dat niet mooi vinden'], weg: 'In {t} mogen de gewone lepels weer op tafel. De houten waren op', doe: p => p.act === A.EAT && !p.path ? 'eet soep met een veel te mooie houten lepel' : '' },
  ],
  [ /* dwergen */
    { n: 'Wie geen baard heeft, betaalt baardbelasting', maak: 'In {t} moet iedereen zonder baard belasting betalen. Per kin', goud: 1, nu: ['{P} uit {t} draagt een baard van schapenwol. De belastingman keek twee keer, en groette beleefd', 'Wie valse baarden maakt, heeft een topjaar in {t}', 'In {t} vroeg een van de {Q} geld terug voor een snor. De raad rekent nog'], weg: 'De baardbelasting van {t} is afgeschaft. Zelfs de schapen droegen er een', doe: p => p.g === 'plaza' && p.act !== A.DANCE && !p.path ? 'kamt een baard van schapenwol' : p.act === A.TRADE ? 'houdt een valse baard op zijn plaats' : '' },
    { n: 'Deuren zijn niet hoger dan een dwerg', maak: 'Nieuwe deuren in {t} mogen niet hoger zijn dan een dwerg met helm', nu: ['{P} uit {t} heeft vandaag twaalf keer het hoofd gestoten. De dwergen noemen dat aankloppen', 'In {t} lopen de {Q} nu overal achterwaarts naar binnen'], weg: 'In {t} mogen de deuren weer hoger. Er zaten te veel deuken in de balken', doe: p => p.g === 'home' && p.path ? 'bukt alvast voor de deur' : '' },
    { n: 'Een afspraak telt pas na een kroes bier', maak: 'In {t} telt een afspraak pas na een volle kroes', nu: ['{P} uit {t} wilde alleen een brood kopen, en moest naar huis gedragen worden', 'Een handelaar maakte in {t} vijf afspraken op een ochtend. Hij weet er nog twee'], weg: 'In {t} tellen afspraken nu ook zonder bier. De raad stemde er met dubbele tong over', doe: p => p.act === A.TRADE ? 'proost op een koop' : '' },
  ],
  [ /* orks */
    { n: 'Wie zich wast, is verdacht', maak: 'Wie zich wast, is in {t} voortaan verdacht. {V} ruikt het meteen', nu: ['{P} uit {t} werd betrapt met een stuk zeep. Het was voor een vriend', 'In {t} wassen de {Q} zich nu in het donker. De orks ruiken aan iedereen die lacht', 'In {t} is zeep nu duurder dan vlees. Niemand geeft toe dat hij het koopt'], weg: 'In {t} mag iedereen zich weer wassen. De vliegen hadden geklaagd', doe: p => p.g === 'swim' ? 'wast zich stiekem' : p.g === 'plaza' && p.act === A.IDLE ? 'wrijft wat modder op de wang' : '' },
    { n: 'Groeten gaat met gebrul', maak: 'In {t} telt een groet alleen nog als hij gebruld is', nu: ['{P} uit {t} oefende een week op een brul. Het werd een piep, maar hij telde', 'De {Q} van {t} brullen elkaar nu ook thuis goedenacht. De kinderen slapen er niet beter van'], weg: 'In {t} mag groeten weer met knikken. Iedereen was schor', doe: p => p.act === A.TALK && !p.path ? 'oefent op een groet met gebrul' : '' },
    { n: 'Wie een bord gebruikt, is verwend', maak: 'Borden zijn voor slappelingen, zegt {V}. In {t} eten ze voortaan uit de hand, ook soep', nu: ['{P} uit {t} at soep uit de hand en had na een uur nog honger', 'In {t} eten de {Q} nu van een plank. Dat is geen bord, zeggen ze'], weg: 'In {t} zijn borden weer toegestaan. Ze bleken ook goed te vliegen', doe: p => p.act === A.EAT && !p.path ? 'eet soep uit de hand' : '' },
  ],
  [ /* kabouters */
    { n: 'Een commissie stempelt alles', maak: 'In {t} is een commissie begonnen die alles moet stempelen. Ook de commissie', nu: ['{P} uit {t} kreeg drie stempels op het voorhoofd, en mag nu officieel hoesten', 'In {t} wacht een van de {Q} al sinds gisteren op een stempel om te mogen wachten', 'De stempel van {t} is kwijt. Zonder stempel mag niemand hem zoeken'], weg: 'De stempelcommissie van {t} is opgeheven. Het besluit is netjes gestempeld', doe: p => p.act === A.IDLE && !p.path || p.g === 'chores' && p.act === A.SIT ? 'wacht op een stempel' : '' },
    { n: 'Iedereen draagt een puntmuts', maak: 'In {t} draagt iedereen voortaan een puntmuts. Ook wie nergens in past', nu: ['{P} uit {t} draagt drie mutsen over elkaar, anders past er geen een', 'De mutsen van de {Q} van {t} zijn zo groot dat er een vogel in is gaan wonen'], weg: 'In {t} is de muts weer vrij. Bijna iedereen houdt hem op', doe: p => p.g === 'plaza' && !p.path ? 'trekt een veel te kleine puntmuts recht' : '' },
    { n: 'Grote voeten lopen op kousen', maak: 'Wie grote voeten heeft, loopt in {t} voortaan op kousen. Dat is beter voor de tulpen', nu: ['{P} uit {t} loopt op zulke zachte kousen dat iedereen zich de hele dag een hoedje schrikt', 'De {Q} van {t} hebben samen twintig paar sokken gekregen. Het zijn er negentien en een halve'], weg: 'In {t} mogen de laarzen weer aan. Alle sokken zijn op', doe: p => p.path && p.g === 'walk' ? 'loopt voorzichtig op kousen' : '' },
  ],
];
function wetZin(s, t, q) {
  const C = t.people.filter(p => p.race === q && isAdult(p) && !p.trip && !p.army), p = C.length ? pick(C) : null, R = realmOf2(t); if (/\{P\}/.test(s) && !p) return null;
  return [s.replace(/\{t\}/g, t.name).replace(/\{Q\}/g, volkN(q)).replace(/\{q\}/g, ['mensen', 'elfen', 'dwergen', 'orken', 'kabouter'][q]).replace(/\{P\}/g, p ? p.name : '').replace(/\{hij\}/g, p && !p.male ? 'zij' : 'hij').replace(/\{V\}/g, vorstN(R)), p];
}
function wetDag(t) {
  const b = samenBoss(t), R = realmOf2(t), W = t.wet, Q = Object.keys(t.sam || {}).map(Number).filter(q => q !== b && t.sam[q].n > 4).sort((x, y) => t.sam[y].n - t.sam[x].n), q = Q[0];
  if (W) { if (q === undefined || S.time > W.until) { const w = WETTEN[W.b][W.k]; t.wet = null; t.wetT = S.time + YEAR * (5 + rnd() * 9); if (q !== undefined) addLog('hand', wetZin(w.weg, t, q)[0], t.x, t.y, 2); return; } const w = WETTEN[W.b][W.k]; if (w.goud) t.gold = Math.min(t.cap, t.gold + t.sam[q].n * 0.004);
    if (chance(0.03) && fresh('wet' + t.id, 4)) { const z = wetZin(pick(w.nu), t, q); if (z) { addLog('boekrol', z[0], z[1] ? z[1].x : t.x, z[1] ? z[1].y : t.y, S.people.length < 700 ? 2 : 1, z[1] ? z[1].id : 0); if (z[1]) life(z[1], `kwam in het nieuws door de wet "${w.n}"`); } } return; }
  if (q === undefined || !R || R.mini || S.time < (t.wetT || 0) || MANIER[t.sam[q].m || 'gast'] < 1 || S.time - t.sam[q].t < YEAR * 1.5 || t.siege || !chance(0.03)) return; const k = rint(WETTEN[b].length); t.wet = { b, k, t: S.time, until: S.time + YEAR * (14 + rnd() * 22) }; addLog('boekrol', wetZin(WETTEN[b][k].maak, t, q)[0], t.x, t.y, 2);
}
/* what somebody is seen doing because of the law */
const samenDoet = p => { const t = p.town && S.tById.get(p.town), W = t && t.wet; if (!W || p.race === W.b || !isAdult(p) || p.foe || p.foeA || p.army || p.trip) return ''; return WETTEN[W.b][W.k].doe(p) || ''; };
{ const f = doingText; doingText = function (p) { return samenDoet(p) || f(p); }; }

/* ------------------------------------------------------------------ what a town learns from its neighbours */
/* t.gew = [{q, k, t}]: habits of another people that a town has taken over for good */
const GEWOON = [
  ['een weekmarkt', 'In {t} houden ze nu elke week markt, zoals de mensen dat doen'], ['liedjes voor het slapengaan', 'In {t} zingt iedereen nu een lied voor het slapengaan. Dat hebben ze van de elfen'], ['dwergenstamppot', 'In {t} eten ze nu dwergenstamppot. De lepel blijft erin staan, en zo hoort het'], ['trommelen op het feest', 'Op de feesten van {t} wordt nu getrommeld zoals de orks het doen. De ramen trillen, niemand klaagt'], ['taart om vier uur', 'In {t} ligt om vier uur al het werk stil voor taart. Dat hebben ze van de kabouters'],
];
function gewoonte(t) {
  if (!t.sam || !chance(0.012)) return; const G1 = t.gew || (t.gew = []), L = Object.keys(t.sam).map(Number).filter(q => q !== t.race && t.sam[q].n > 7 && MANIER[t.sam[q].m || 'gast'] > 1 && S.time - t.sam[q].t > YEAR * 8 && !G1.some(g => g.q === q)); if (!L.length) return; const q = pick(L);
  G1.push({ q, t: S.time }); duldBump(realmOf2(t), q, 3, `${t.name} nam een gewoonte van ze over`); addLog('feest', GEWOON[q][1].replace('{t}', t.name), t.x, t.y, 2);
}

/* ------------------------------------------------------------------ the god between the peoples */
/* an order from above, or from a ruler who listens: samenEis(r, people, 'gelijk' | 'gast' | 'apart' | 'onderdrukt') makes it the law of the land for some years. Gives the number of towns where it makes a difference */
function samenEis(r, q, m, by = 'hemel') {
  if (!r || q === r.race || MANIER[m] === undefined) return 0; const up = MANIER[m] > 1, yrs = up ? 20 + rnd() * 15 : 8 + rnd() * 8; if (!r.duld) duldStart(r); (r.wet || (r.wet = {}))[q] = { m, until: S.time + YEAR * yrs, by }; r.duld[q] = up ? Math.max(r.duld[q], m === 'gelijk' ? 60 : 46) + 3 : Math.min(r.duld[q], m === 'apart' ? 40 : 24);
  let n = 0; for (const t of townsOf(r)) { const s = t.sam && t.sam[q]; if (!s || q === samenBoss(t)) continue; if (up) s.u = Math.min(s.u || 0, 8); if (s.m === m) continue; hoeNu(t, q, s, r, MANIER[m], 1); n++; } return n;
}
/* what a god could ask of this ruler: [{ras, m, label, w}], the most pressing first */
function samenWensen(r) {
  const o = []; for (let q = 0; q < 5; q++) { if (q === r.race) continue; let lo = 9, n = 0; for (const t of townsOf(r)) { const s = t.sam && t.sam[q]; if (s && s.m && q !== samenBoss(t)) { lo = Math.min(lo, MANIER[s.m]); n += s.n; } } if (n < 4) continue; const Q = volkN(q);
    if (lo === 0) o.push({ ras: q, m: 'gast', label: `Schrap de wet op de ${Q}`, w: 9 }); else if (lo === 1) o.push({ ras: q, m: 'gast', label: `Laat de ${Q} wonen waar ze willen`, w: 6 }); else if (lo === 2) o.push({ ras: q, m: 'gelijk', label: `Geef de ${Q} een stem in de raad`, w: 4 }); if (lo > 1) o.push({ ras: q, m: 'apart', label: `Geef de ${Q} een eigen wijk en een eigen belasting`, w: 1 }); }
  return o.sort((a, b) => b.w - a.w);
}
/* how willing the ruler is, 0..1; awe is what 47_audience.js knows */
function samenKans(r, k, q, m) { const d = (r.duld || duldStart(r))[q], up = MANIER[m] > 1, h = (x, v) => k && has(k, x) ? v : 0; return clamp(0.2 + (up ? d - 45 : 45 - d) / 90 + (up ? 1 : -1) * (h('wijs', 0.16) + h('vrede', 0.2) + h('vriend', 0.12) + h('teer', 0.08) - h('wreed', 0.25) - h('drift', 0.08)), 0.03, 0.9); }
/* light from above falls on everybody at the same time: that gives to think */
function samenLicht(t, v = 5) { const R = realmOf2(t); if (!t.sam || !R || R.mini) return; for (const q in t.sam) { const s = t.sam[q]; s.u = Math.max(0, (s.u || 0) - v * 2); duldBump(R, +q, v, v > 0 ? `het licht viel in ${t.name} op iedereen tegelijk` : `er viel een schaduw over ${t.name}`); } }
let _samenHaak = 0;
/* these names come from files that are loaded after this one */
function samenHaken() {
  if (_samenHaak || SAMEN_STAP < 2) return; _samenHaak = 1; if (typeof LATER !== 'undefined') LATER.fluister = fluisterNu;
  if (typeof POWER !== 'undefined' && POWER.zegen) { const f = POWER.zegen; POWER.zegen = function (x, y, R, t) { const n = f(x, y, R, t); if (R > 0) for (const q of townsIn(x, y, R)) samenLicht(q); return n; }; }
  if (typeof godRelation === 'function') { const f = godRelation; godRelation = function (a, b, d) { if (a.race !== b.race) { duldBump(a, b.race, d * 0.25, d > 0 ? 'de hemel sprak goed van ze' : 'de hemel zaaide ruzie'); duldBump(b, a.race, d * 0.25, d > 0 ? 'de hemel sprak goed van ze' : 'de hemel zaaide ruzie'); } return f(a, b, d); }; }
  if (typeof godProphet === 'function') { const f = godProphet; godProphet = function (p, ...a) { const n = f(p, ...a), t = p && p.town && S.tById.get(p.town), s = t && samenVan(p); if (s && p.prophet) { duldBump(realmOf2(t), p.race, 7, `de hemel koos iemand van hen, in ${t.name}`); if (MANIER[s.m] < 2) { s.st = p.id; s.u = Math.min(100, (s.u || 0) + 8); } } return n; }; }
  if (typeof PLEA !== 'undefined' && !PLEA.samen) {
    PLEASAY.samen = [['Na donker moet ik binnen blijven, alsof ik de sterren kapot zou kijken. Maakt u daar een eind aan?', 'Mijn kinderen vragen waarom wij een andere deur moeten nemen. Ik weet het niet. Weet u het?'], ['Zij hebben de maan voor ons verboden. Geef hem terug.', 'Wij zingen nu alleen nog in de kelder. Laat ons weer buiten zingen.'], ['Ik heb die brug gebouwd, en ik mag er niet op. Dat klopt niet. Zet het recht.', 'Zwaar werk, dunne soep en om acht uur naar bed. Ik ben geen kind. Schrap die wet.'], ['Ork werkt. Ork krijgt halve soep. Ork wil hele soep en buiten zijn.', 'Kleine baas zegt: binnen. {P} wil buiten. Zeg het tegen kleine baas.'], ['We mogen na het eten niet meer buiten spelen. En we zijn al tachtig! Kunt u iets doen?', 'Ze hebben ons een eigen poort gegeven, maar hij is te klein. Zelfs voor ons. Helpt u even?']];
    const vast = t => { if (!t || !t.sam) return -1; let b = -1, u = 12; for (const q in t.sam) { const s = t.sam[q]; if (s.m && MANIER[s.m] < 2 && +q !== samenBoss(t) && (s.u || 0) + (s.m === 'onderdrukt' ? 20 : 0) > u) { b = +q; u = (s.u || 0) + (s.m === 'onderdrukt' ? 20 : 0); } } return b; };
    PLEA.samen = { w: 5, days: 7, knop: 'Schrap de wet', find(t) { const q = vast(t); if (q < 0) return null; const L = pAdults(t).filter(p => p.race === q), p = L.length && pPick(L); return p ? { who: p, arg: q, text: pleaSay('samen', p, { t }).replace('{P}', p.name) } : null; }, over: q => vast(S.tById.get(q.town)) < 0, ja(q) { const t = S.tById.get(q.town), R = t && realmOf2(t), s = t && t.sam && t.sam[q.arg]; if (!s || !R || R.mini) return 0; fx('bless', t.x, t.y, 2); samenVrij(t, q.arg, s, R, 'hemel', `Een stem uit de hemel leest in ${t.name} de wet op de ${volkN(q.arg)} voor, en lacht. Daarna durft niemand hem nog te gebruiken`); S.gods++; return 1; }, dank: 'bad om vrijheid voor het eigen volk, en de wet verdween', nee: 'bad om vrijheid voor het eigen volk, maar de wet bleef' };
    if (!PLEA_KEYS.includes('samen')) PLEA_KEYS.push('samen');
  }
}

/* ------------------------------------------------------------------ for the screens */
/* samenInfo(town) = {baas: people in charge, volken: [{race, volk, n, pct, sinds (year), wijk, mening 0..100, waarom}]}; samenInfo(realm) = {volken: [{race, volk, n, mening, waarom}]} */
function samenInfo(o) {
  const why = (r, q) => { if (!r || !r.duld) return ''; const L = duldWhy(r, q).filter(z => z[0] !== 'aard').sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2).map(z => DULDZIN[z[0]]).filter(Boolean); return L.length ? cap1(L.join(', en ')) + '.' : ''; };
  if (o.people) { const R = realmOf2(o), n = [0, 0, 0, 0, 0], a = Math.max(1, o.people.length); for (const p of o.people) n[p.race]++; return { baas: samenBoss(o), wet: o.wet ? WETTEN[o.wet.b][o.wet.k].n : '', wetSinds: o.wet ? yearOf(o.wet.t) : 0, gewoonten: (o.gew || []).map(g => GEWOON[g.q][0]), volken: [0, 1, 2, 3, 4].filter(q => n[q] && (q === o.race || n[q] > 1)).sort((a, b) => n[b] - n[a]).map(q => { const s = o.sam && o.sam[q]; return { race: q, volk: volkN(q), n: n[q], pct: Math.round(n[q] / a * 100), sinds: s ? yearOf(s.t) : 0, wijk: s ? s.nm : '', hoe: s && s.m || '', hoeSinds: s && s.mt ? yearOf(s.mt) : 0, boos: s ? Math.round(s.u || 0) : 0, stem: s && s.st && S.pById.get(s.st) ? fullName(S.pById.get(s.st)) : '', mening: Math.round(duldOf(o, q)), waarom: q === o.race ? '' : why(R, q) }; }) }; }
  const n = [0, 0, 0, 0, 0]; for (const t of townsOf(o)) for (const p of t.people) n[p.race]++; return { volken: [0, 1, 2, 3, 4].filter(q => q !== o.race).map(q => ({ race: q, volk: volkN(q), n: n[q], wet: o.wet && o.wet[q] && o.wet[q].until > S.time ? o.wet[q].m : '', laatst: (o.dwhy && o.dwhy[q] || []).map(z => cap1(z.n)), mening: Math.round((o.duld || duldStart(o))[q]), waarom: why(o, q) })) };
}
/* for the test: how close together do they live? */
function quarterTest(t) {
  if (!t.sam) return ''; return Object.keys(t.sam).map(q => { const s = t.sam[q], h = new Set(s.h), F = t.people.filter(p => { const m = p.spouse && S.pById.get(p.spouse), b = p.home && S.bById.get(p.home); return p.race === +q && !(m && m.race !== p.race) && !(b && b.type !== 'house'); }), In = F.filter(p => h.has(p.home)).length, st = s.h.filter(id => { const b = S.bById.get(id); return b && b.race === +q; }).length; return `${s.nm || 'geen naam'}: ${In} van ${F.length} in de wijk, ${st} van ${s.h.length} huizen in eigen stijl${s.al > 0 ? ', altaar' : ''}, ${s.m || 'baas'}${s.eigen ? ' (eigen volk onder vreemde heer)' : ''}, boos ${Math.round(s.u || 0)}, mening ${Math.round(duldOf(t, +q))}, sinds ${yearOf(s.t)}`; }).join('; ');
}
/* how the storyteller tells it (js/48_story.js puts these lines with its own) */
const lc1 = s => s.charAt(0).toLowerCase() + s.slice(1);
const SAMEN_TELL = [
  [/^In (.+) wonen nu ook (mensen|elfen|dwergen|orks|kabouters)\. .+$/, 'samen', 1.7, m => ({ one: [m[2], 'kwamen', `wonen in ${m[1]}`] })],
  [/^Een stuk van (.+) heeft een nieuwe naam: ((?:de|het) .+)$/, 'wijk', 1.3, m => ({ one: [`een stuk van ${m[1]}`, 'kreeg', `een nieuwe naam: ${m[2]}`] })],
  [/^Voor de poort van (.+) staan (.+) die uit (.+) zijn gevlucht\. De poort gaat open$/, 'toevlucht', 2, m => ({ one: [m[1], 'opende', `de poort voor ${m[2]} die uit ${m[3]} waren gevlucht`] })],
  [/^Voor de poort van (.+) staan (.+) die uit (.+) zijn gevlucht\. De poort blijft dicht$/, 'toevlucht', 2, m => ({ one: [m[1], 'hield', `de poort dicht voor ${m[2]} die uit ${m[3]} waren gevlucht`] })],
  [/^De (mensen|elfen|dwergen|orks|kabouters) van (.+) krijgen een eigen altaar voor (.+)$/, 'altaar', 1.1, m => ({ one: [`de ${m[1]} van ${m[2]}`, 'kregen', `een eigen altaar voor ${m[3]}`] })],
  [/^(?:De nieuwe heren van (.+) laten de|In (.+) moeten de) (\S+) (?:voortaan )?het zware werk doen.+$/, 'dwang2', 2.6, m => ({ one: [`de ${m[3]} van ${m[1] || m[2]}`, 'moesten', 'voortaan het zware werk doen, en na donker binnenblijven'] })],
  [/^(.+) geeft de (\S+) van (.+) een eigen wijk, een eigen poort en een eigen belasting$/, 'dwang2', 1.6, m => ({ one: [`de ${m[2]} van ${m[3]}`, 'kregen', 'een eigen wijk, een eigen poort en een eigen belasting'] })],
  [/^Onder de nieuwe heren van (.+) betalen de (\S+) een eigen belasting$/, 'dwang2', 1.4, m => ({ one: [`de ${m[2]} van ${m[1]}`, 'betaalden', 'hun nieuwe heren een eigen belasting'] })],
  [/^In (.+) tellen de (\S+) voortaan mee\. .+$/, 'samen', 2.6, m => ({ one: [`de ${m[2]} van ${m[1]}`, 'kregen', 'een stem in de raad'] })],
  [/^In (.+) (?:mogen de (\S+) weer (?:wonen en )?werken waar ze willen|hoeven de (\S+) na donker niet meer binnen te blijven).*$/, 'samen', 1.8, m => ({ one: [`de ${m[2] || m[3]} van ${m[1]}`, 'kregen', 'weer meer ruimte om te leven'] })],
  [/^In (.+) zitten de (\S+) weer in de raad.+$/, 'samen', 2.2, m => ({ one: [`de ${m[2]} van ${m[1]}`, 'zaten', 'weer in de raad, naast hun nieuwe heren'] })],
  [/^(.+) en (.+) praten een hele nacht\. In de ochtend is de wet op de (\S+) van (.+) van tafel$/, 'vrij2', 3.4, m => ({ one: [`${m[1]} en ${m[2]}`, 'praatten', `een hele nacht, en in de ochtend was de wet op de ${m[3]} van ${m[4]} van tafel`] })],
  [/^(.+) leest de wet op de (\S+) van (.+) nog eens hardop voor.+$/, 'vrij2', 3.2, m => ({ one: [lc1(m[1]), 'schaamde', `zich voor de wet op de ${m[2]} van ${m[3]} en gooide hem in het vuur`] })],
  [/^(.+) schrapt de wet op de (\S+) van (.+)\. Uit goedheid.+$/, 'vrij2', 3.2, m => ({ one: [lc1(m[1]), 'schrapte', `de wet op de ${m[2]} van ${m[3]}. Uit goedheid, heette het`] })],
  [/^Alle (\S+) van (.+?) lopen zwijgend naar het raadhuis(?:, met (.+) voorop)?\. .+$/, 'vrij2', 3.8, m => ({ one: [`alle ${m[1]} van ${m[2]}`, 'liepen', `zwijgend naar het raadhuis${m[3] ? `, met ${m[3]} voorop` : ''}. Die avond was de wet verscheurd`] })],
  [/^Een stem uit de hemel leest in (.+) de wet op de (\S+) voor.+$/, 'vrij2', 3.6, m => ({ one: ['een stem uit de hemel', 'las', `in ${m[1]} de wet op de ${m[2]} voor, en lachte. Daarna durfde niemand hem nog te gebruiken`] })],
  [/^Alle (\d+) (\S+) van (.+) lopen de poort uit, (.+) voorop, naar (.+?)\. .+$/, 'uittocht2', 3.4, m => ({ one: [`alle ${m[1]} ${m[2]} van ${m[3]}`, 'liepen', `de poort uit, met ${m[4]} voorop, naar ${m[5]}`] })],
  [/^Alle (\d+) (\S+) van (.+) lopen de poort uit, (.+) voorop\. .+$/, 'uittocht2', 4, m => ({ one: [`alle ${m[1]} ${m[2]} van ${m[3]}`, 'liepen', `de poort uit, met ${m[4]} voorop, om ergens anders opnieuw te beginnen`] })],
  [/^In (.+) vieren (\S+) en (\S+) samen feest\. .+$/, 'samen', 1.3, m => ({ one: [`de ${m[2]} en ${m[3]} van ${m[1]}`, 'vierden', 'samen feest, twee keer zo lang als anders'] })],
  [/^Soldaten jagen de (\S+) van het plein van (.+?)\. .+$/, 'dwang2', 3.2, m => ({ one: ['soldaten', 'joegen', `de ${m[1]} van het plein van ${m[2]}`] })],
  [/^In (.+) zijn de (\S+) met de meesten, en ze zijn het zat.+$/, 'vrij2', 2.4, m => ({ one: [`de ${m[2]} van ${m[1]}`, 'waren', 'inmiddels met de meesten, en ze waren het zat'] })],
  [/^De (\S+) van (.+) leggen het werk neer\. .+$/, 'dwang2', 1.5, m => ({ one: [`de ${m[1]} van ${m[2]}`, 'legden', 'het werk neer'] })],
  [/^(.+) zegt hardop wat de (\S+) van (.+) al jaren fluisteren\. .+$/, 'stem2', 2, m => ({ one: [m[1], 'zei', `hardop wat de ${m[2]} van ${m[3]} al jaren fluisterden`] })],
  [/^In de nacht zijn (\d+) (\S+) uit (.+) vertrokken naar (.+)\. Op tafel.+$/, 'dwang2', 1.4, m => ({ one: [`${m[1]} ${m[2]} uit ${m[3]}`, 'vertrokken', `in de nacht naar ${m[4]}. Op tafel stond de soep nog warm`] })],
  [/^In (.+) (?:zijn de schuren leeg|gaat de koorts rond)\. (.+) wijst naar de (\S+?)[,.].+$/, 'bok', 1.8, m => ({ one: [lc1(m[2]), 'gaf', `de ${m[3]} van ${m[1]} de schuld van de slechte tijd`] })],
  [/^In (.+) trouwen een (.+) en een (.+?): (.+) en (.+?)\. .+$/, 'gemengd', 1.4, m => ({ one: [`${m[4]} en ${m[5]}`, 'trouwden', `in ${m[1]}, een ${m[2]} en een ${m[3]}`] })],
];
