'use strict';
/* Conversations with a ruler. Everything here runs without a screen; js/85_talk.js draws it, js/47_talk_boek*.js holds what is said.

   How a talk goes: at every moment the ruler says something and the player picks one of at most four short answers, or leaves (terug).
     const C = Praat.open(realmId)     starts a talk; null when nobody rules
     C.slag                            the beat of this moment: {zeg, regie, keus: [{t, ic, toon}], terug, houding, gevoel, teken, gevolg: [{t, ok}], v, a, g, dv, da, dg, einde, na}
     Praat.kies(C, i)                  the player picks answer i (-1 = the way back or out); returns the next beat. einde = the talk is over, na = what the screen does next
   v = trust 0..100, a = fear 0..100, g = faith in the god 0..100.

   The book (Praat.lees) is a small language, so that writing stays writing:
     == name | fam=.. | w=2 | als=a,!b     a subject. fam: nu, mens, wereld, god, spel, geheim. A name that starts with a dot is only a pool of sentences
     ? label|label                         how the player brings it up. Without it only the ruler can
     m e d o k *                           a line for mens, elf, dwerg, ork, kabouter or everybody. m[wreed,oorlog] = only when that is so. m+ = a tail that may follow
     > toon[als]: label|label -> doel ...  an answer. toon = mild streng raadsel plaag ja nee vraag geef. doel = a node, ?test yes no (a flag, kans:40, or wil:vrede:e = does he do that for you), *a,b (one of these), @subject
     -- node ...                           the next step. The node 'zelf' is how the ruler brings it up himself
     effects: +v3 -a2 +g4 !name:arg @pose %feeling ~sign
   {slots} are filled from the world (praatFeiten); a line with a slot that has no value now is skipped. {hij/zij} = by the sex of the ruler.
   No sentence is said twice in one talk, and what was said long ago or never goes first.

   What stays (S.praat): m = memory per ruler {v trust, n talks, t last time, z facts}, w = promises of both sides, z = sentences said lately, g = the good the god did lately. */
const PRAAT = {}, PRAATRAS = 'medok', PRAATIC = { mild: 'hart', streng: 'bliksem', raadsel: 'oog', plaag: 'kabouter', ja: 'vink', nee: 'sluit', vraag: 'vraag', geef: 'hand' };
const praatHash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) | 0; return h; };
const praatS = () => S.praat || (S.praat = { m: {}, w: [], z: [], g: [] });
const praatEen = a => a[(Math.random() * a.length) | 0], praatKans = p => Math.random() < p;
const kortN = r => r ? r.name.replace(PREFIX, '').replace(/^./, c => c.toUpperCase()) || r.name : '';
const PRAATTEL = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'], telW = n => PRAATTEL[n] || String(n);

/* ------------------------------------------------------------------ reading the book */
function praatLees(txt) {
  let T0 = null, N = null; const knoop = doe => ({ z: [], s: [], k: [], doe: doe || [] }), fout = l => console.warn('gespreksboek: ' + l);
  for (let l of txt.split('\n')) {
    l = l.trim(); if (!l || l[0] === '#') continue;
    if (l.startsWith('== ')) { const a = l.slice(3).split(' | ').map(s => s.trim()); T0 = PRAAT[a[0]] = { k: a[0], fam: 'wereld', w: 1, als: [], vraag: [], n: {} }; for (const q of a.slice(1)) { const i = q.indexOf('='), p = i < 0 ? q : q.slice(0, i), v = i < 0 ? 1 : q.slice(i + 1); T0[p] = p === 'als' ? v.split(',') : p === 'w' ? +v : v; } N = T0.n.begin = knoop(); continue; }
    if (!T0) { fout(l); continue; } if (l.startsWith('? ')) { for (const s of l.slice(2).split('|')) { const m = /^\s*(?:\[([^\]]*)\])?\s*(.*?)\s*$/.exec(s); T0.vraag.push({ als: m[1] ? m[1].split(',') : [], t: m[2] }); } continue; }
    if (l.startsWith('-- ')) { const a = l.slice(3).split(/\s+/); N = T0.n[a[0]] = knoop(a.slice(1)); continue; }
    if (l[0] === '>') { const m = /^>\s*(\w+)(?:\[([^\]]*)\])?:\s*(.*?)\s*->\s*(.+)$/.exec(l); if (!m) { fout(l); continue; } const d = m[4].split(/\s+/), n = d[0][0] === '?' ? 3 : 1; N.k.push({ toon: m[1], als: m[2] ? m[2].split(',') : [], t: m[3].split('|').map(s => s.trim()), naar: d.slice(0, n), doe: d.slice(n) }); continue; }
    const m = /^([medok*])(\+?)(?:\[([^\]]*)\])?\s+(.*)$/.exec(l); if (!m) { fout(l); continue; } (m[2] ? N.s : N.z).push({ r: m[1], als: m[3] ? m[3].split(',') : [], t: m[4], id: praatHash(m[4]) });
  }
}

/* ------------------------------------------------------------------ what is going on: f = true or false, s = words for the slots */
const GOEDEN = { oogst: 'de volle akkers', regen: 'de regen', genees: 'de genezing', zegen: 'het licht', goudregen: 'het goud uit de lucht', wijsheid: 'de nieuwe wijsheid', vrucht: 'de vruchtbare jaren', zon: 'de zon', pijl: 'de liefdespijl', held: 'de held', beek: 'de nieuwe beek' };
const praatDaad = () => { const D = praatS().g; return D; };
{ const f = godDo; godDo = function (k, x, y, R) { const n = f(k, x, y, R); if (GOEDEN[k] && S && (n > 0 || k === 'regen')) { const D = praatDaad(); D.push({ k, t: Math.round(S.time), x: Math.round(x), y: Math.round(y) }); if (D.length > 40) D.shift(); praatWoordDaad(k, x, y, R); } return n; }; }
const praatDichtbij = (r, x, y, R = 0) => { const o = inb(x | 0, y | 0) && S.tById.get(G.own[(y | 0) * G.W + (x | 0)]); if (o && o.realm === r.id) return true; const far = 11 + R * 1.2; return townsOf(r).some(t => dist2(t.x, t.y, x, y) < far * far); };
/* memory of one ruler; a successor starts with a little of what the one before him felt */
function praatMem(r, k) {
  const P = praatS(); let M = P.m[k.id]; if (M) return M; const was = Object.values(P.m).filter(q => q.r === r.id && q.id !== k.id).sort((a, b) => b.t - a.t)[0], h = q => has(k, q) ? 1 : 0;
  const v = 34 + Audience.awe(r) * 26 + [4, 0, -5, 0, 12][r.race] + h('vriend') * 9 + h('charm') * 3 + h('vroom') * 6 - h('twijfel') * 11 - h('wreed') * 6 - (r.fear || 0) * 0.12 + (was ? (was.v - 50) * 0.3 : 0);
  M = P.m[k.id] = { id: k.id, r: r.id, naam: k.name, v: Math.round(clamp(v, 5, 90)), n: 0, t: -1e9, z: {} }; const L = Object.values(P.m); if (L.length > 70) delete P.m[L.sort((a, b) => a.t - b.t)[0].id]; return M;
}
const praatJaren = d => { const y = Math.round(d / YEAR); return y < 1 ? 'nog geen jaar' : y === 1 ? 'een jaar' : telW(y) + ' jaar'; };
const praatZoon = p => p.male ? 'zoon' : 'dochter';
function praatFeiten(r, k, M) {
  const ts = townsOf(r), c = S.tById.get(r.cap) || ts[0], now = S.time, f = {}, s = {}, R = r.race, age = ageOf(k) / RACES[k.race].life, x = { r, k, M, c, ts, f, s, id: r.id }; let food = 0, eat = 0, gold = 0, wood = 0, stone = 0, sick = 0, hun = 0, n = 0;
  for (const t of ts) { food += t.food; eat += t.eat; gold += t.gold; wood += t.wood; stone += t.stone; sick += t.sickN || 0; if (t.hunger > 0) hun++; n += t.people.length; } eat = Math.max(1, eat); x.food = food; x.eat = eat; x.gold = gold; x.sick = sick; x.n = n;
  Object.assign(s, { v: k.name, fv: fullName(k), fam: k.fam, koning: jobName(k), rijk: rN(r), r: kortN(r), stad: c.name, volk: RACES[R].many.toLowerCase(), n: String(n), jaar: String(yearNow()), titel: godTitle(), leeftijd: String(Math.floor(ageOf(k))), hijk: k.male ? 'hij' : 'zij', hemk: k.male ? 'hem' : 'haar', zijnk: k.male ? 'zijn' : 'haar' });
  { const o = ts.filter(t => t !== c); s.dorp = o.length ? praatEen(o).name : ''; f.dorpen = o.length > 0; f.groot = n > 150; f.klein = n < 45; } f[['mens', 'elf', 'dwerg', 'ork', 'kabouter'][R]] = 1; f['g_' + (r.gov ? r.gov.k : 'stam')] = 1; f.gekozen = !!(r.gov && GOV[r.gov.k].term); f.erfelijk = !!(r.gov && r.gov.k === 'kroon');
  // food, money, illness
  f.honger = hun > 0; f.krap = !hun && food < eat * 5; f.vol = food > eat * 9; f.rijk = gold > n * 0.7; f.arm = gold < 8; f.ziek = sick > 2; f.kziek = !!k.sick; s.eten = food / eat < 1 ? 'nog geen dag' : food / eat < 1.5 ? 'één dag' : telW(Math.round(food / eat)) + ' dagen'; { const t = ts.find(t => t.hunger > 0) || ts.find(t => t.sickN > 1); s.nood = t ? t.name : ''; }
  // war and neighbours
  const w = S.wars.find(q => (q.a === r.id || q.b === r.id) && S.rById.has(q.a === r.id ? q.b : q.a)), L = S.realms.filter(q => q !== r && q.alive && !q.mini).map(q => ({ q, L: relIf(r.id, q.id) })).filter(z => z.L && z.L.known).sort((a, b) => a.L.v - b.L.v); f.buren = L.length > 0; f.oorlog = !!w; f.rustig = !w;
  const rijkS = (p, q) => { if (!q) return; const v = S.pById.get(q.ruler); s[p] = kortN(q); s[p + 'volk'] = RACES[q.race].many.toLowerCase(); s[p + 'vorst'] = v ? v.name : ''; x[p] = q; };
  if (w) { const me = w.a === r.id, e = S.rById.get(me ? w.b : w.a), pa = power(r), pb = power(e), odds = (pa + 1) * (1 + (me ? w.ta : w.tb) * 0.3) / ((pa + 1) * (1 + (me ? w.ta : w.tb) * 0.3) + (pb + 1) * (1 + (me ? w.tb : w.ta) * 0.3)); x.w = w; rijkS('e', e); f.wint = odds > 0.56; f.verliest = odds < 0.44; f.gelijk = !f.wint && !f.verliest; f.langoorlog = now - w.start > YEAR * 1.6; f.zelfbegonnen = me; const d = me ? w.la : w.lb; f.doden = d > 0; s.doden = d ? d === 1 ? 'één man' : telW(d) + ' man' : ''; s.oorlogsduur = praatJaren(now - w.start); s.reden = { machtshonger: '', oorlog: '' }[w.why] === undefined && w.why.length < 34 ? w.why : ''; }
  { const o = L.find(z => !z.L.war), b = L.slice().reverse().find(z => !z.L.war && z !== o); if (o && o.L.v < 12) { rijkS('o', o.q); f.rivaal = true; f.vijandig = o.L.v < -28; f.cijns = !!(o.L.trib && o.L.trib.from === r.id); const m = o.L.mods.filter(m => m.v < -3 && m.n.length < 30 && !/hemel|oorlog$/.test(m.n)).sort((p, q) => p.v - q.v)[0]; s.twist = m ? m.n : ''; } if (b && b.L.v > 8) { rijkS('b', b.q); f.bevriend = true; f.bond = !!b.L.ally; } }
  // family
  const kids = k.kids.map(q => S.pById.get(q.id)).filter(q => q && !q.dead), grown = kids.filter(isAdult), sp = k.spouse && S.pById.get(k.spouse); f.kinderen = kids.length > 0; f.geenkind = !kids.length; f.veelkind = kids.length > 4; s.nk = kids.length ? telW(kids.length) : ''; f.partner = !!sp; f.alleen = !sp; if (sp) { s.p = sp.name; s.hijp = sp.male ? 'hij' : 'zij'; s.hemp = sp.male ? 'hem' : 'haar'; s.manp = sp.male ? 'man' : 'vrouw'; s.zijnp = sp.male ? 'zijn' : 'haar'; f.zwanger = !!(sp.preg || k.preg); x.p = sp; }
  const heir = grown.slice().sort((a, b) => a.born - b.born)[0] || kids.slice().sort((a, b) => a.born - b.born)[0], baby = kids.filter(q => ageOf(q) < 1.3).sort((a, b) => b.born - a.born)[0]; f.geboren = !!baby;
  const over = (p, z) => { if (!z) return; s[p] = z.name; s[p + 'zoon'] = praatZoon(z); s[p + 'hij'] = z.male ? 'hij' : 'zij'; s[p + 'hem'] = z.male ? 'hem' : 'haar'; s[p + 'zijn'] = z.male ? 'zijn' : 'haar'; s[p + 'jaar'] = String(Math.floor(ageOf(z))); x[p] = z; }; over('i', heir); over('bb', baby); f.erfgenaam = !!heir; f.ivolw = !!(heir && isAdult(heir)); if (heir) for (const q of ['lui', 'dapper', 'laf', 'wreed', 'wijs', 'gulzig', 'dromer']) f['i_' + q] = has(heir, q);
  for (const h of k.hist.slice(-6)) { if (now - h.t > YEAR * 3.2) continue; let m = /^verloor (zoon|dochter) (.+)$/.exec(h.text); if (m) { f.kinddood = true; s.dk = m[2]; s.dkzoon = m[1]; } else if ((m = /^verloor (.+)$/.exec(h.text))) { f.partnerdood = true; s.dp = m[1]; } } const ma = k.ma && S.pById.get(k.ma), pa = k.pa && S.pById.get(k.pa); f.moeder = !!ma; f.vader = !!pa; s.ma = ma ? ma.name : ''; s.pa = pa ? pa.name : ''; f.soldaat = k.hist.some(h => /werd soldaat|krijg|boogschutter|hamerwacht/.test(h.text)); f.winterkind = k.hist.some(h => /groot in de Lange Winter/.test(h.text));
  if (k.rival) { const q = S.pById.get(typeof k.rival === 'object' ? k.rival.id : k.rival); if (q) { s.vijand = q.name; f.vijand = true; } } const vr = k.bonds.map(b => S.pById.get(b.id)).find(q => q && q.id !== k.spouse && !q.dead); if (vr) { s.vriend = vr.name; f.maat = true; s.vriendjob = jobName(vr); }
  // the ruler
  f.oud = isOld(k) || age > 0.74; f.jong = ageOf(k) < RACES[k.race].adult + 7; f.nieuw = now - r.since < YEAR * 1.3; f.lange = now - r.since > YEAR * 18; s.regeert = praatJaren(now - r.since); f.held = !!k.hero; f.man = !!k.male; f.vrouw = !k.male; f.kmoe = k.mood < 38;
  // faith and the god
  const fa = k.faith && S.fById.get(k.faith), awe = Audience.awe(r); x.awe = awe; f.geloof = !!fa; f.ongeloof = !fa; s.god = fa ? fa.god : ''; s.geloof = fa ? rN(fa) : ''; f.vast = awe > 0.6; f.twijfelt = awe < 0.26; const pr = S.people.find(p => p.prophet && p.town && ts.some(t => t.id === p.town) && p !== k); f.profeet = !!pr; if (pr) { s.prof = pr.name; s.profzij = pr.male ? 'hij' : 'zij'; const z = S.fById.get(pr.prophet); s.profgod = z ? z.god : ''; }
  { const t = c && doneB(c, 'temple'); f.tempel = !!t; } const D = (S.strikes || []).filter(d => now - d.t < YEAR * 1.6 && PUNBY[d.k] && threatNear(r, d.k, d.x, d.y, d.R || 0)).pop(), g = praatDaad().filter(d => now - d.t < YEAR * 1.6 && d.t > (M.t > 0 ? M.t - DAY : -1e9) && praatDichtbij(r, d.x, d.y, 4)).pop(); if (D) { f.gestraft = D.t > M.t - DAY || M.n === 0; s.straf = PUNS[PUNBY[D.k]].na; } if (g) { f.begunstigd = true; s.gunst = GOEDEN[g.k]; }
  // people and power
  const u = r.gov ? r.gov.unrest : 0, why = r.gov ? unrestWhy(r).filter(q => q.v > 6).sort((a, b) => b.v - a.v)[0] : null; x.u = u; f.onrust = u > 44; f.woede = u > 64; f.opstand = !!(r.gov && r.gov.up); f.tevreden = u < 22; f.schande = !!(r.gov && r.gov.scan && r.gov.scan.until > now); s.schande = f.schande ? r.gov.scan.n : ''; s.klacht = why ? why.n : ''; f.belasting = pol(r, 'belasting'); f.leger = pol(r, 'leger'); f.dwang = pol(r, 'dwang'); f.feest = !!(c && c.feast === dayNow());
  // a world wonder
  const q = S.wonders && S.wonders[R]; if (q && !q.lost && ts.some(t => t.id === q.town)) { f.wonderaf = !!q.done && now - q.done < YEAR * 6; f.wonderbouw = !q.done; s.wonder = WONDER[R].n; s.wonderjaren = praatJaren(now - q.t0); x.wonder = q; }
  // time, weather, hour
  const a = ageNow(), h = hourNow(), W = S.weather || {}; f.lwinter = a === 'winter'; f.lnacht = a === 'nacht'; f.dageraad = a === 'dageraad'; f.ldag = a === 'dag'; f.schemer = a === 'schemer'; f.kou = CN === 3; f.winter = CN === 3 && a === 'gewoon'; s.ltijd = f.lwinter || f.lnacht ? praatJaren(now - S.age.t0) : ''; f.nachtuur = a !== 'dag' && (h < 5.4 || h > 22); f.ochtend = h >= 5.4 && h < 11; f.avond = h >= 18 && h <= 22; f.regen = (W.rain || 0) > 0.3; f.sneeuw = (W.snow || 0) > 0.4; f.droog = S.drought > now;
  // the two of you
  f.eerste = !M.n; f.net = now - M.t < DAY * 1.4; f.langgeleden = M.n > 0 && now - M.t > YEAR * 7; s.stil = praatJaren(now - M.t); f.vertrouwt = M.v >= 62; f.wantrouwt = M.v < 32; f.bang = (r.fear || 0) >= 42; f.hol = (r.hollow || 0) >= 0.8; const th = threatOf(r.id); f.dreigt = !!th; if (th) { s.eis = th.label.charAt(0).toLowerCase() + th.label.slice(1); f.dtijd = th.st === 'tijd'; f.dnee = th.st !== 'tijd'; x.th = th; } f.vorige = Object.values(praatS().m).some(q => q.r === r.id && q.id !== k.id && q.n > 0); s.vijandstad = ''; { const q = x.e || x.o, c = q && S.tById.get(q.cap); if (c) s.vijandstad = c.name; } { const q = Object.values(praatS().m).filter(q => q.r === r.id && q.id !== k.id && q.n > 0).sort((a, b) => b.t - a.t)[0]; s.vorige = q ? q.naam : ''; } for (const z in M.z) { f['z_' + z] = 1; if (typeof M.z[z] === 'string') { s['z_' + z] = M.z[z]; f['z_' + z + '_' + M.z[z]] = 1; } }
  { const P = praatS().w, W1 = van => P.filter(w => w.r === r.id && w.van === van && !w.zei), g = W1('god').filter(w => w.st === 'ja' || w.st === 'nee').pop(), z = W1('vorst').filter(w => (w.st === 'ja' || w.st === 'nee') && w.who === k.id).pop(), open = P.filter(w => w.r === r.id && w.van === 'god' && w.st === 'open' && w.k !== 'terug').pop(); if (g) { x.woord = g; f.woordja = g.st === 'ja'; f.woordnee = g.st === 'nee'; s.belofte = praatWat(g); f.anderevorst = g.who !== k.id; s.beloofdaan = g.naam; } if (z) { x.zwoord = z; f.zijnja = z.st === 'ja'; f.zijnnee = z.st === 'nee'; s.zwoord = VORSTWOORD[z.k].n; f.gelogen = !!z.lieg; } if (open) { f.woordopen = true; s.wacht = praatWat(open); } f.gebroken = P.some(w => w.r === r.id && w.van === 'god' && w.st === 'nee' && now - w.eind < YEAR * 12); f.gehouden = !f.gebroken && P.some(w => w.r === r.id && w.van === 'god' && w.st === 'ja'); }
  { const mag = (c, k) => typeof doelNee !== 'function' || !doelNee(c, k); f.zonmag = mag('tijd', 'dageraad'); f.gavenmag = mag('hemel', 'zegen'); f.donkerkomt = typeof nachtWacht === 'function' && nachtWacht(); f.spaart = pol(r, 'graan'); }          /* inside a challenge (49_doel.js) not everything may be given */
  f.kankind = !f.oud && PRAATGAVE.kind.kan(x); f.kanlief = !sp && !f.oud && PRAATGAVE.liefde.kan(x);
  // how he takes your tone
  f.grap = (R === RACE_GNOME || R === RACE_DWARF || has(k, 'vriend') || has(k, 'charm') || has(k, 'gulzig') || M.v > 56) && !((has(k, 'drift') || has(k, 'wreed') || has(k, 'ambitie')) && M.v < 64); f.buigt = (has(k, 'laf') || (r.fear || 0) > 40 || (has(k, 'vroom') && awe > 0.4) || awe > 0.75) && !has(k, 'dapper'); f.snapt = R === RACE_ELF || has(k, 'wijs') || has(k, 'dromer') || has(k, 'vroom') || has(k, 'kunst'); return x;
}

/* ------------------------------------------------------------------ choosing words */
function praatAls(C, L) { for (let q of L) { const no = q[0] === '!'; if (no) q = q.slice(1); const m = /^([vag])([<>])(\d+)$/.exec(q), M = C.x.M; let y; if (m) { const n = m[1] === 'v' ? M.v : m[1] === 'a' ? C.x.r.fear || 0 : C.x.awe * 100; y = m[2] === '>' ? n > +m[3] : n < +m[3]; } else y = TRAITS[q] ? has(C.x.k, q) : !!C.x.f[q]; if (y === no) return false; } return true; }
function praatVul(C, t) { let ok = true; const s = C.x.s, out = t.replace(/\{([^{}/]*)\/([^{}]*)\}/g, (m, a, b) => C.x.k.male ? a : b).replace(/\{(\w+)\}/g, (m, q, at, all) => { const v = s[q]; if (v === undefined || v === null || v === '') { ok = false; return ''; } return at === 0 || /[.!?…] $/.test(all.slice(0, at)) ? cap1(v) : v; }); return ok ? out : ''; }
const praatDelen = t => t.split(/(?<=[.!?…])\s+/).filter(q => q.length > 13);
/* the best line of a pool for this ruler and this moment */
function praatRegel(C, L, soft) {
  const me = PRAATRAS[C.x.r.race], Z = praatS().z; let b = null, bv = -1e9; for (const l of L) { if ((l.r !== me && l.r !== '*') || C.zei.has(l.id) || !praatAls(C, l.als)) continue; const t = praatVul(C, l.t); if (!t || praatDelen(t).some(q => C.deel.has(q))) continue; const at = Z.lastIndexOf(l.id), v = l.als.filter(q => q[0] !== '!').length * 1.5 + (l.r === me ? 0.6 : 0) + Math.random() * 1.7 - (at < 0 ? 0 : 1.5 + 3 * (at + 1) / Z.length); if (v > bv) { bv = v; b = [l, t]; } }
  if (!b || (soft && !praatKans(soft))) return ''; C.zei.add(b[0].id); for (const q of praatDelen(b[1])) C.deel.add(q); Z.push(b[0].id); if (Z.length > 900) Z.splice(0, Z.length - 900); return b[1];
}
const praatPool = (C, k) => { const T1 = PRAAT['.' + k]; return T1 ? praatRegel(C, T1.n.begin.z) : ''; };
const praatZin = (C, N) => { const a = praatRegel(C, N.z), b = N.s.length ? praatRegel(C, N.s, 0.6) : ''; return a && b ? a + ' ' + b : a || b; };
/* a label for a button: one that fits, never too long */
function praatLabel(C, L) { const o = []; for (const q of L) { const als = q.als || [], t = praatAls(C, als) ? praatVul(C, q.t || q) : ''; if (t && t.length <= 38 && !C.kop.has(t)) o.push([als.length * 2 + Math.random(), t]); } if (!o.length) return ''; o.sort((a, b) => b[0] - a[0]); return o[0][1]; }

/* ------------------------------------------------------------------ what words do */
/* trust, fear and faith, by the character of the one who listens */
function praatToon(C, toon) {
  const k = C.x.k, h = (...a) => a.some(q => has(k, q)) ? 1 : 0, R = C.x.r.race; C.toon[toon] = (C.toon[toon] || 0) + 1;
  if (toon === 'mild') { praatMeet(C, 'v', 3 + h('teer', 'vriend', 'vrede', 'laf') * 2 - h('wreed') * 2); praatMeet(C, 'a', -2); } else if (toon === 'streng') { praatMeet(C, 'a', 5 + h('laf', 'teer') * 4 - h('dapper') * 3); praatMeet(C, 'v', -3 - h('drift', 'ambitie') * 2 + (R === RACE_ORC ? 3 : 0)); } else if (toon === 'raadsel') { if (C.x.f.snapt) { praatMeet(C, 'g', 4); praatMeet(C, 'v', 1); } else if (h('drift', 'ijver') || R === RACE_ORC) praatMeet(C, 'v', -1); else praatMeet(C, 'g', 1); } else if (toon === 'plaag') praatMeet(C, 'v', C.x.f.grap ? 4 : -4);
}
function praatMeet(C, w, n) { const x = C.x; if (!n) return; if (w === 'v') { const o = x.M.v; x.M.v = clamp(x.M.v + n, 0, 100); C.uit.dv += x.M.v - o; } else if (w === 'a') { const o = x.r.fear || 0; x.r.fear = clamp(o + n, 0, 100); C.uit.da += x.r.fear - o; } else { const o = x.k.dev; x.k.dev = clamp(o + n, 0, 100); C.uit.dg += x.k.dev - o; } }
const praatGevolg = (C, t, ok = true) => { if (t) C.uit.gevolg.push({ t, ok }); };
function praatDoe(C, L) { for (const q of L) { const m = /^([+-])([vag])(\d+)$/.exec(q); if (m) praatMeet(C, m[2], (m[1] === '-' ? -1 : 1) * +m[3]); else if (q[0] === '@') C.uit.houding = q.slice(1); else if (q[0] === '%') C.uit.gevoel = q.slice(1); else if (q[0] === '~') C.uit.teken = q.slice(1); else if (q[0] === '!') { const [n, ...a] = q.slice(1).split(':'); if (PRAATDOE[n]) praatGevolg(C, PRAATDOE[n](C, ...a) || ''); else console.warn('onbekend gevolg ' + q); } } }
const PRAATBIJNAAM = [['de Bovenbuur', 'de Hoogste Hoogheid', 'de Grote Meekijker', 'de Wolkenbaas'], ['Avondstem', 'het Oog in de Kruin', 'de Stille Regen', 'Wie Nooit Slaapt'], ['het Dak', 'Baas Boven', 'de Klopper', 'de Grote Bemoeial'], ['GROTE KEEL', 'WOLKENKOP', 'BAAS DONDER', 'LUIDE LUCHT'], ['Wolkje', 'Donderkoekje', 'de Hele Grote', 'Bovenbuurtje']];
const capXY = x => { const c = x.c || x.k; return [c.x + 0.5, c.y + 0.5]; };
const PRAATDOE = {
  /* a power, right now, on the capital. The world stands still while you talk: it shows as soon as time runs again */
  geef(C, k) { return praatSchenk(C, k); },
  beloof(C, k, arg) { return praatBeloof(C, k, arg); },
  /* the ruler gives his word; whether he keeps it depends on who he is */
  woord(C, k) { return praatVorstWoord(C, k); },
  beleid(C, k) { return Audience.effect(C.x.r, C.x.k, k, 0); },
  vrede(C) { return C.x.e ? Audience.effect(C.x.r, C.x.k, 'vrede', C.x.e.id) : ''; },
  verbond(C) { return C.x.b ? Audience.effect(C.x.r, C.x.k, 'verbond', C.x.b.id) : C.x.o ? Audience.effect(C.x.r, C.x.k, 'verbond', C.x.o.id) : ''; },
  oorlog(C, w) { const q = C.x[w || 'o']; return q ? Audience.effect(C.x.r, C.x.k, 'oorlog', q.id) : ''; },
  /* wood and stone for whatever he is planning */
  hout(C, n) { const c = C.x.c; if (!c) return ''; c.wood += +n; c.stone += Math.round(n * 0.7); return 'Op het plein ligt ineens hout en steen.'; },
  /* the name he gives the voice; he keeps using it */
  bijnaam(C) { const n = praatEen(PRAATBIJNAAM[C.x.r.race].filter(q => q !== C.x.M.z.bijnaam)); C.x.M.z.bijnaam = n; C.x.f.z_bijnaam = 1; C.x.s.z_bijnaam = n; return ''; },
  verzoen(C, w, n) { const q = C.x[w]; if (!q) return ''; addMod(C.x.r.id, q.id, 'hemels advies', +n, 0.985); return +n > 0 ? `De band met ${kortN(q)} wordt beter.` : `De band met ${kortN(q)} wordt slechter.`; },
  onrust(C, n) { const g = C.x.r.gov; if (!g) return ''; g.unrest = clamp(g.unrest + +n, 0, 94); return +n < 0 ? 'Het volk komt tot rust.' : 'Het volk mort.'; },
  blij(C, n) { for (const t of C.x.ts) for (const p of t.people) p.mood = clamp(p.mood + +n, 5, 100); return ''; },
  weet(C, k, v) { C.x.M.z[k] = v || 1; C.x.f['z_' + k] = 1; if (v) { C.x.f['z_' + k + '_' + v] = 1; C.x.s['z_' + k] = v; } return ''; },
  vergeet(C, k) { delete C.x.M.z[k]; return ''; },
  leven(C, ...a) { life(C.x.k, a.join(':').replace(/_/g, ' ')); return ''; },
  verklap(C) { return praatVerklap(C); },
  belastinglaag(C) { const p = C.x.r.policy; if (p) p.belasting = 0; if (C.x.r.gov) C.x.r.gov.unrest = Math.max(4, C.x.r.gov.unrest - 9); const [a, b] = capXY(C.x); addLog('kroon', `${cap1(jobName(C.x.k))} ${C.x.k.name} van ${rN(C.x.r)} verlaagt de belasting`, a, b, 2, C.x.k.id); return 'De belasting gaat omlaag.'; },
  /* the promise he began about has been talked through */
  gezegd(C, z) { const w = z ? C.x.zwoord : C.x.woord; if (w) w.zei = 1; return ''; },
  /* a small sign that harms nobody */
  teken(C, k) { const [a, b] = capXY(C.x); fx(k === 'bliksem' ? 'bolt' : 'bless', a + 2.5, b - 1.5, 2); C.uit.teken = k; return ''; },
  goud(C, n) { const c = C.x.c; if (c) c.gold = Math.max(0, c.gold + +n); return ''; },
};

/* ------------------------------------------------------------------ gifts */
const PRAATGAVE = {
  oogst: { t: ['Een goede oogst', 'Akkers vol eten'], w: x => (x.f.honger ? 9 : x.f.krap ? 6 : 2), kan: x => !hardNow() && x.ts.some(t => t.blds.some(b => b.type === 'field' && b.prog >= 1)), g: x => x.ts.reduce((n, t) => n + Math.max(0, godAct('oogst', t.x + 0.5, t.y + 0.5, 14)), 0), z: n => n > 0 ? `${fmt(n)} akkers staan vol eten.` : 'De akkers slapen nog.' },
  regen: { t: ['Regen voor de akkers', 'Een malse bui'], w: x => (x.f.droog ? 9 : 1.4), kan: x => !x.f.kou && !x.f.regen, g: x => { godAct('regen', ...capXY(x), 14); return 1; }, z: () => 'Boven de stad trekken wolken samen.' },
  genees: { t: ['Genezing voor je volk', 'Ik maak je zieken beter'], w: x => x.f.ziek ? 9 : 3, kan: x => x.sick > 0 || x.k.sick, g: x => { x.k.sick = 0; x.k.hp = x.k.mhp; return x.ts.reduce((n, t) => n + Math.max(0, godAct('genees', t.x + 0.5, t.y + 0.5, 14)), 0); }, z: n => n > 0 ? `${fmt(n)} zieken staan op uit bed.` : 'Iedereen is gezond.' },
  zegen: { t: ['Mijn zegen voor {stad}', 'Mijn zegen'], w: () => 3.5, kan: () => true, g: x => godAct('zegen', ...capXY(x), 14), z: () => 'Er valt een warm licht over de stad.' },
  goudregen: { t: ['Goud uit de hemel', 'Een regen van goud'], w: x => x.f.arm ? 6 : has(x.k, 'zuinig') || x.r.race === RACE_DWARF ? 4.5 : 2.4, kan: () => true, g: x => godAct('goudregen', ...capXY(x), 7) || 1, z: () => 'Het regent goud op het plein.' },
  wijsheid: { t: ['Wijsheid voor je volk', 'Een geheim van de hemel'], w: x => has(x.k, 'wijs') ? 5 : 2.6, kan: () => true, g: x => godAct('wijsheid', ...capXY(x), 0) || 1, z: () => 'Het volk leert ineens veel bij.' },
  vrucht: { t: ['Vruchtbare jaren', 'Wiegen vol kinderen'], w: x => x.f.klein ? 5 : 2.2, kan: () => true, g: x => godAct('vrucht', ...capXY(x), 14), z: n => n > 0 ? (n === 1 ? 'Er is een kind op komst.' : `Er zijn ${telW(n)} kinderen op komst.`) : 'Alles staat in bloei.' },
  zon: { t: ['Ik roep de zon terug', 'De zon mag weer opkomen'], w: () => 10, kan: x => x.f.lwinter || x.f.lnacht, g: () => ageSet('dageraad', undefined, true) ? 1 : 0, z: n => n ? 'De Dageraad begint.' : 'De zon wil nog niet.' },
  liefde: { t: ['Iemand om van te houden', 'De liefde'], w: () => 5, kan: x => !x.k.spouse && !x.f.oud && !!praatLief(x), g: x => { const q = praatLief(x); if (!q) return 0; marry(x.k, q); fx('cupid', x.k.x, x.k.y); return q; }, z: q => q ? `${fullName(q)} kan ineens aan niemand anders meer denken.` : 'De liefde laat op zich wachten.' },
  kind: { t: ['Een kind', 'Een wieg in de slaapkamer'], w: x => x.f.geenkind ? 7 : 2, kan: x => { const m = praatMoeder(x); return !!m && !m.preg; }, g: x => { const m = praatMoeder(x); if (!m) return 0; m.preg = S.time + DAY * (1.5 + Math.random()); life(m, 'verwacht een kind, een geschenk van de hemel'); fx('heart', m.x, m.y); return 1; }, z: n => n ? 'Er is een kind op komst aan het hof.' : 'Dat lukt nu niet.' },
  leven: { t: ['Een lang leven', 'Nog vele jaren'], w: x => x.f.oud ? 7 : 1.5, kan: x => !x.M.z.leven, g: x => { x.k.life = Math.max(x.k.life, ageOf(x.k)) + RACES[x.k.race].life * 0.16; x.k.hp = x.k.mhp; x.k.sick = 0; x.M.z.leven = 1; return 1; }, z: () => 'De jaren glijden van de schouders.' },
  steen: { t: ['Steen voor {wonder}', 'Steen en hout voor je bouwwerk'], w: () => 6, kan: x => x.f.wonderbouw, g: x => { const t = S.tById.get(x.wonder.town); if (!t) return 0; t.stone += 90; t.wood += 60; return 1; }, z: () => 'Op de bouwplaats ligt vanochtend een berg steen.' },
  kracht: { t: ['Kracht als een halfgod', 'Kracht in je armen'], w: x => has(x.k, 'dapper') || has(x.k, 'ambitie') ? 3 : 1, kan: x => !x.k.hero, g: x => godHero(x.k.x, x.k.y, 1, x.k), z: () => 'Er staat ineens een halfgod in de zaal.' },
};
/* somebody free who fits, for a lonely ruler; and the one who can carry a child */
function praatLief(x) { const k = x.k; let b = null, bv = 0; for (const t of x.ts) for (const q of t.people) { if (q === k || !isFree(q)) continue; const v = fitScore(k, q); if (v > bv) { bv = v; b = q; } } return b; }
function praatMoeder(x) { const k = x.k, p = x.p, m = !k.male ? k : p && !p.male ? p : null; return m && (k.spouse || !k.male) && ageOf(m) < RACES[m.race].life * 0.52 && !(k.male === (p && p.male)) ? m : null; }
function praatSchenk(C, k) { const D = PRAATGAVE[k]; if (!D) return ''; if (!C.x.f.gavenmag || k === 'zon' && !C.x.f.zonmag) return 'De hemel heeft vandaag niets te geven.'; const n = D.g(C.x); C.uit.teken = C.uit.teken || { regen: 'regen', zon: 'zon', goudregen: 'goud', oogst: 'zon', liefde: 'hart', kind: 'hart' }[k] || 'licht'; C.x.M.z.gaven = (C.x.M.z.gaven || 0) + 1; return D.z(n); }

/* ------------------------------------------------------------------ promises, of the god and of the ruler */
/* n = what was promised (after 'U beloofde ...'), jaar = how long there is for it, daad = powers that keep it, klaar = kept as soon as this is so, breuk = broken as soon as this is so, eind = kept after all when this is so at the end */
const WOORD = {
  oogst: { n: 'een goede oogst', t: ['Volgend jaar een goede oogst', 'Een goede oogst, binnen een jaar'], jaar: 1.05, daad: ['oogst', 'vrucht'], eind: (w, r) => { let f = 0, e = 1; for (const t of townsOf(r)) { f += t.food; e += t.eat; if (t.hunger > 0) return false; } return f > e * 7; } },
  regen: { n: 'regen', t: ['Er komt regen'], jaar: 0.6, daad: ['regen', 'storm'] },
  genees: { n: 'genezing', t: ['De zieken worden beter'], jaar: 0.6, daad: ['genees', 'zegen'], eind: (w, r) => !townsOf(r).some(t => t.sickN > 1) },
  zon: { n: 'de zon', t: ['De zon komt terug', 'Binnen een jaar zie je de zon'], jaar: 1.1, klaar: () => ageNow() !== 'winter' && ageNow() !== 'nacht' },
  vrede: { n: 'vrede met {o}', t: ['Er komt vrede', 'Ik maak een eind aan deze oorlog'], jaar: 1.05, klaar: (w, r) => { const L = relIf(r.id, w.arg); return !L || !L.war; } },
  schild: { n: 'dat u over ons zou waken', t: ['Ik waak over {stad}', 'Niemand neemt {stad} in'], jaar: 3, breuk: (w, r) => townsOf(r).length < w.n0 || r.cap !== w.cap, eind: () => true },
  genade: { n: 'dat u ons met rust zou laten', t: ['Geen bliksem meer, vier jaar lang', 'Ik laat jullie met rust'], jaar: 4, eind: () => true },
  straf: { n: 'een straf voor {o}', t: ['Ik zal {o} straffen'], jaar: 1.05, klaar: (w, r) => { const q = S.rById.get(w.arg); return !q || (S.strikes || []).some(d => d.t > w.t0 && threatNear(q, d.k, d.x, d.y, d.R || 0)); } },
  goud: { n: 'goud', t: ['Er komt goud'], jaar: 1.05, daad: ['goudregen'] },
  kind: { n: 'een kind', t: ['Er komt een kind'], jaar: 2.1, klaar: (w, r) => { const k = S.pById.get(w.who), p = k && k.spouse && S.pById.get(k.spouse); return !!k && (!!k.preg || !!(p && p.preg) || k.kids.length > w.n0); } },
  terug: { n: 'dat u terug zou komen', t: ['Ik kom terug, binnen een jaar', 'We praten verder, binnen een jaar'], jaar: 1.2, stil: 1 },
};
const praatWat = w => { const o = w.arg && S.rById.get(w.arg); return WOORD[w.k].n.replace('{o}', o ? kortN(o) : 'de vijand'); };
function praatBeloof(C, k, arg) {
  const x = C.x, D = WOORD[k], q = { id: S.nid++, van: 'god', r: x.id, who: x.k.id, naam: x.k.name, k, arg: arg === 'e' ? x.e && x.e.id : arg === 'o' ? x.o && x.o.id : +arg || 0, t0: S.time, end: S.time + YEAR * D.jaar, st: 'open', n0: k === 'kind' ? x.k.kids.length : x.ts.length, cap: x.r.cap }; const P = praatS(); P.w = P.w.filter(w => !(w.r === x.id && w.k === k && w.st === 'open' && w.van === 'god')); P.w.push(q); while (P.w.length > 60) P.w.splice(Math.max(0, P.w.findIndex(w => w.st !== 'open')), 1); if (!D.stil) life(x.k, `kreeg een belofte van de hemel: ${praatWat(q)}`.replace('dat u over ons zou waken', 'bescherming').replace('dat u ons met rust zou laten', 'rust')); return k === 'terug' ? 'Je hebt beloofd terug te komen, binnen een jaar.' : `Je hebt ${{ schild: 'bescherming', genade: 'genade' }[k] || praatWat(q)} beloofd. ${cap1(x.k.male ? 'hij' : 'zij')} onthoudt dat.`;
}
/* kept or broken: the ruler (or whoever sits there now) will begin about it, and the story hears it */
const WOORDS = { oogst: 'een goede oogst', regen: 'regen', genees: 'genezing', zon: 'de zon', vrede: 'vrede', schild: 'bescherming', genade: 'rust', straf: 'wraak', goud: 'goud', kind: 'een kind' };
function praatWoordKlaar(w, ok) {
  if (w.st !== 'open') return; w.st = ok ? 'ja' : 'nee'; w.eind = S.time; const r = S.rById.get(w.r), M = praatS().m[w.who], k = S.pById.get(w.who), c = r && S.tById.get(r.cap); if (!r) { w.zei = 1; return; } if (M) M.v = clamp(M.v + (ok ? 13 : -20), 0, 100); if (k) { k.dev = clamp(k.dev + (ok ? 9 : -11), 0, 100); if (!ok) life(k, 'wachtte vergeefs op een belofte van de hemel'); } if (!ok) r.hollow = Math.min(4, (r.hollow || 0) + 0.4);
  if (!WOORD[w.k].stil && c) { const nm = k && r.ruler === k.id ? `${jobName(k)} ${k.name} van ${rN(r)}` : `${rN(r)}`; addLog('geloof', ok ? `De hemel houdt woord en geeft ${nm} ${WOORDS[w.k]}` : `De hemel beloofde ${nm} ${WOORDS[w.k]}, maar er kwam niets`, c.x, c.y, 2, k ? k.id : 0); }
}
function praatWoordDaad(k, x, y, R) { for (const w of praatS().w) { if (w.st !== 'open' || w.van !== 'god') continue; const D = WOORD[w.k], r = S.rById.get(w.r); if (D && D.daad && D.daad.includes(k) && r && praatDichtbij(r, x, y, R)) praatWoordKlaar(w, true); } }
/* a blow from heaven breaks the promise to leave them alone, or to watch over them */
{ const f = godDo; godDo = function (k, x, y, R) { if (S && S.praat && typeof PUNBY !== 'undefined' && PUNBY[k]) for (const w of S.praat.w) if (w.st === 'open' && (w.k === 'genade' || w.k === 'schild')) { const r = S.rById.get(w.r); if (r && threatNear(r, k, x, y, R)) praatWoordKlaar(w, false); } return f(k, x, y, R); }; }

/* what a ruler may promise: n = after 'U beloofde mij', doe = how he keeps it */
const VORSTWOORD = {
  tempel: { n: 'een heiligdom', doe: (r, k, c) => { const b = !c.blds.some(b => b.type === 'shrine' && b.prog < 1) && startB(c, doneB(c, 'shrine') ? 'statue' : 'shrine'); return b ? 'bouwt een heiligdom voor de stem uit de hemel' : 'laat de tempel met bloemen versieren voor de hemel'; } },
  feest: { n: 'een feest te mijner ere', doe: (r, k) => { for (const t of townsOf(r)) { t.feast = dayNow(); for (const p of t.people) { p.mood = Math.min(100, p.mood + 8); if (p.faith) p.dev = Math.min(100, p.dev + 6); } } return 'geeft een feest ter ere van de hemel'; } },
  armen: { n: 'dat je de armen zou helpen', doe: (r, k, c) => { c.gold = Math.max(0, c.gold - 10); for (const t of townsOf(r)) for (const p of t.people) p.mood = Math.min(100, p.mood + 7); if (r.gov) r.gov.unrest = Math.max(3, r.gov.unrest - 12); return 'deelt brood en goud uit aan de armen'; } },
  vrede: { n: 'dat je vrede zou sluiten', doe: (r, k) => { const w = S.wars.find(w => w.a === r.id || w.b === r.id); if (w) endWar(w, 1); return 'legt de wapens neer, zoals beloofd aan de hemel'; } },
  bidden: { n: 'dat je volk voor mij zou bidden', doe: (r, k, c) => { threatKneel(c); return 'laat heel de stad bidden tot de hemel'; } },
};
const VLIEG = { ambitie: 0.22, wreed: 0.3, gulzig: 0.16, lui: 0.3, twijfel: 0.16, vroom: -0.35, vriend: -0.15, wijs: -0.15, ijver: -0.2, laf: -0.1 };
function praatVorstWoord(C, k) { const x = C.x; if (k === 'iets') k = praatEen(['feest', 'armen', 'bidden', 'tempel']); let l = 0.24 - (x.M.v - 50) / 220 - (x.r.fear || 0) / 260; for (const q in VLIEG) if (has(x.k, q)) l += VLIEG[q]; praatS().w.push({ id: S.nid++, van: 'vorst', r: x.id, who: x.k.id, naam: x.k.name, k, arg: 0, t0: S.time, end: S.time + DAY * (1.6 + Math.random() * 2), st: 'open', lieg: praatKans(clamp(l, 0.03, 0.75)) ? 1 : 0 }); return `${cap1(x.s.hijk)} belooft je ${{ tempel: 'een heiligdom', feest: 'een feest', armen: 'hulp voor de armen', vrede: 'vrede', bidden: 'gebeden' }[k]}.`; }
DAILY.push(() => {
  if (!S.praat) return; for (const w of S.praat.w) {
    if (w.st !== 'open') continue; const r = S.rById.get(w.r); if (!r || !r.alive || !townsOf(r).length) { w.st = 'weg'; w.zei = 1; continue; }
    if (w.van === 'vorst') { if (S.time < w.end) continue; const k = S.pById.get(w.who), c = S.tById.get(r.cap); if (!k || r.ruler !== k.id || !c) { w.st = 'weg'; w.zei = 1; continue; } if (w.k === 'vrede' && !r.war) { w.st = 'ja'; w.eind = S.time; continue; } w.eind = S.time; if (w.lieg) { w.st = 'nee'; continue; } w.st = 'ja'; const t = VORSTWOORD[w.k].doe(r, k, c); addLog('geloof', `${cap1(jobName(k))} ${k.name} van ${rN(r)} houdt woord en ${t}`, c.x, c.y, 2, k.id); life(k, 'hield woord aan de hemel'); continue; }
    const D = WOORD[w.k]; if (!D) { w.st = 'weg'; continue; } if (D.klaar && D.klaar(w, r)) praatWoordKlaar(w, true); else if (D.breuk && D.breuk(w, r)) praatWoordKlaar(w, false); else if (S.time >= w.end) praatWoordKlaar(w, !!(D.eind && D.eind(w, r)));
  }
});
/* the secret of a ruler comes out: nobody forgets that for years */
function praatVerklap(C) { const x = C.x, r = x.r, k = x.k, g = GEHEIM[x.M.z.geheim] || 'iets waar niemand over wil praten'; govInit(r); r.gov.scan = { n: `het geheim van ${k.name}`, until: S.time + YEAR * 4 }; r.gov.unrest = Math.min(94, r.gov.unrest + 16); const [a, b] = capXY(x); addLog('ruzie', `Een stem uit de hemel verklapt het geheim van ${jobName(k)} ${k.name} van ${rN(r)}: ${g}`, a, b, BIG(3.6), k.id); life(k, 'zag een geheim op straat liggen'); delete x.M.z.geheim; x.M.z.verraden = 1; return 'Morgen weet heel het rijk het.'; }
const GEHEIM = {};       /* key -> how the story tells it (js/47_talk_boek*.js) */

/* ------------------------------------------------------------------ advice, demands and threats: at once, in the words of the book */
const RAAD = { oorlog: ['Val {arg} aan', 'Verklaar {arg} de oorlog'], vrede: ['Sluit vrede met {arg}'], verbond: ['Word vrienden met {arg}', 'Zoek een verbond met {arg}'], feest: ['Geef een groot feest'], leger: ['Maak je leger sterker'], rust: ['Begin geen oorlogen meer'], belasting: ['Verhoog de belasting'], bomen: ['Bescherm het bos'], kap: ['Kap meer bos'], bouw: ['Bouw iets groots'], school: ['Laat je volk leren'], kolonie: ['Sticht nieuwe dorpen'], graan: ['Spaar je graan'], handel: ['Drijf meer handel'], dicht: ['Sluit je grenzen'], geloof: ['Bekeer je tot {arg}'], dwang: ['Duld maar één geloof'], vrij: ['Laat ieder geloven wat hij wil'], troon: ['Doe afstand van de troon'], stem: ['Laat het volk stemmen'], macht: ['Grijp alle macht'], oudsten: ['Luister naar de oudsten'], priester: ['Laat de priesters regeren'], kniel: ['Kniel voor mij'] };
const RAADG = { buren: ['oorlog', 'vrede', 'verbond', 'leger', 'rust', 'dicht', 'handel'], volk: ['feest', 'belasting', 'graan', 'school', 'bouw', 'kolonie', 'kap', 'bomen'], macht: ['geloof', 'dwang', 'vrij', 'stem', 'macht', 'oudsten', 'priester', 'troon'] }, RAADGN = { buren: 'Over je buren', volk: 'Over je volk en je land', macht: 'Over macht en geloof' };
const raadT = q => { const o = q.arg && (S.rById.get(q.arg) || S.fById.get(q.arg)), n = o ? (S.rById.has(q.arg) ? kortN(o) : rN(o)) : (S.tById.get(q.arg) || { name: '' }).name, L = RAAD[q.k].map(t => t.replace('{arg}', n)).filter(t => t.length < 39); return L.length ? praatEen(L) : { oorlog: 'Verklaar die buren de oorlog', vrede: 'Sluit vrede', verbond: 'Zoek een verbond', geloof: 'Bekeer je tot een ander geloof' }[q.k]; };
const raadLijst = C => { const seed = Math.random() * 1e6 | 0; return Audience.wishes(C.x.id).filter(q => RAAD[q.k]).map((q, i) => Object.assign({ t: raadT(q), v: q.w + hash2(seed, i) * 4 }, q)).sort((a, b) => b.v - a.v).filter((q, i, L) => L.findIndex(z => z.t === q.t) === i); };
/* how a tone works on somebody who gets advice */
function raadToon(C, toon, k) { const h = (...a) => a.some(q => has(C.x.k, q)) ? 1 : 0, f = C.x.f, R = C.x.r.race; return toon === 'mild' ? 0.05 + h('vriend', 'teer', 'vrede', 'wijs') * 0.12 - h('wreed') * 0.08 : toon === 'streng' ? (f.buigt ? 0.24 : -0.02) + (C.x.r.fear || 0) / 420 - h('dapper', 'ambitie', 'drift') * 0.14 + (R === RACE_ORC ? 0.08 : 0) : toon === 'raadsel' ? (f.snapt ? 0.18 : -0.05) - h('twijfel') * 0.1 : (h('dapper', 'drift', 'ambitie') || R === RACE_ORC ? 0.17 : 0) + (f.grap ? 0.05 : -0.06) - h('teer') * 0.1; }

/* ------------------------------------------------------------------ the beats */
const praatLeeg = () => ({ gevolg: [], houding: '', gevoel: '', teken: '', dv: 0, da: 0, dg: 0 });
/* one moment: what he says and what you can answer. L = [label or {t, toon, ic}] */
function slag(C, zeg, L = [], terug = '', o = {}) {
  const x = C.x, u = C.uit; if (!zeg || zeg === '…') zeg = praatPool(C, 'hm') || 'Hm.'; C.uit = praatLeeg(); C.n++; const b = Object.assign({ zeg, regie: o.regie === undefined ? (C.n > 1 && praatKans(0.4) ? praatRegie(C, u) : '') : o.regie, keus: L.map(q => typeof q === 'string' ? { t: q, toon: '', ic: '' } : { t: q.t, toon: q.toon || '', ic: q.ic || PRAATIC[q.toon] || '' }), terug, v: Math.round(x.M.v), a: Math.round(x.r.fear || 0), g: Math.round(Audience.awe(x.r) * 100), einde: false, na: null }, u, o); C.kop.clear(); return C.slag = b;
}
/* a line of stage direction, by what he feels */
function praatRegie(C, u) { const g = u.gevoel || (u.dv < -2 ? 'boos' : u.da > 4 ? 'bang' : u.dv > 3 ? 'blij' : ''); C.x.f.g_boos = g === 'boos'; C.x.f.g_bang = g === 'bang'; C.x.f.g_blij = g === 'blij' || g === 'hart'; C.x.f.g_kalm = !g; return praatPool(C, 'regie'); }
function* speel(C, T1, start = 'begin', voor = '') {
  let N = T1.n[start]; if (!C.g) C.x.f.begin = true; C.gedaan.add(T1.k); let kom = start;
  for (let guard = 0; guard < 12; guard++) {
    praatDoe(C, N.doe); let zin = praatZin(C, N); if (voor) { zin = zin ? voor + ' ' + zin : voor; voor = ''; } if (!zin) zin = praatPool(C, 'stil') || '…';
    const src = N.k.length ? N : kom === 'zelf' ? T1.n.begin : N, L = src.k.filter(q => praatAls(C, q.als)).map(q => ({ q, t: praatLabel(C, q.t), toon: q.toon })).filter(q => q.t); if (!L.length) return zin; while (L.length > 4) L.splice((Math.random() * L.length) | 0, 1);
    const i = yield slag(C, zin, L, 'Iets anders'); if (i < 0) return praatPool(C, 'laat') || '…';
    const { q } = L[i]; if (PRAATIC[q.toon] && 'mild streng raadsel plaag'.includes(q.toon)) praatToon(C, q.toon); praatDoe(C, q.doe); let doel = q.naar[0]; if (doel[0] === '?') { const w = doel.slice(1), kans = /^kans:(\d+)$/.exec(w), wil = /^wil:(\w+)(?::(\w))?$/.exec(w); doel = (kans ? Math.random() * 100 < +kans[1] : wil ? Math.random() < Audience.chance1(C.x.r, C.x.k, wil[1], wil[2] && C.x[wil[2]] ? C.x[wil[2]].id : 0) + raadToon(C, q.toon, wil[1]) : praatAls(C, w.split(','))) ? q.naar[1] : q.naar[2]; } if (doel[0] === '*') doel = praatEen(doel.slice(1).split(','));
    if (doel[0] === '@') { const Q = PRAAT[doel.slice(1)]; return Q.gen ? yield* Q.gen(C) : yield* speel(C, Q); } if (!T1.n[doel]) { console.warn('gespreksboek: geen stap ' + T1.k + '.' + doel); return '…'; } N = T1.n[doel]; kom = doel;
  } return '…';
}
const doeOnderwerp = (C, T1, start, voor) => { C.gedaan.add(T1.k); C.x.M.z['l_' + T1.fam] = 1; return T1.gen ? T1.gen(C, voor) : speel(C, T1, start, voor); };
/* what there is to talk about now: something that is going on, something about him, something about the world or about you. Never two of a kind */
function onderwerpen(C, n) {
  const o = [], V = C.x.M.z.vorig || ''; for (const k in PRAAT) { const T1 = PRAAT[k]; if (!T1.vraag || !T1.vraag.length || C.gedaan.has(k) || !praatAls(C, T1.als)) continue; if (T1.kan && !T1.kan(C)) continue; const t = praatLabel(C, T1.vraag); if (!t) continue; o.push({ T1, t, w: T1.w * (V.includes('|' + k + '|') && T1.fam !== 'nu' ? 0.35 : 1) * (0.35 + Math.random()) }); }
  o.sort((a, b) => b.w - a.w); const uit = [], fam = new Set(); for (const q of o) if (uit.length < n && !fam.has(q.T1.fam)) { uit.push(q); fam.add(q.T1.fam); } for (const q of o) if (uit.length < n && !uit.includes(q)) uit.push(q); return uit;
}
/* what is on his mind: subjects with a node 'zelf', the most pressing first */
function zelfOnderwerp(C, least) { let b = null, bv = least; for (const k in PRAAT) { const T1 = PRAAT[k]; if (!(T1.n && T1.n.zelf) && !T1.zelf || C.gedaan.has(k) || !praatAls(C, T1.als)) continue; if (T1.kan && !T1.kan(C)) continue; if (T1.n && T1.n.zelf && !praatKanRegel(C, T1.n.zelf.z)) continue; const v = (T1.zw === undefined ? T1.w : +T1.zw) * (0.55 + Math.random() * 0.9); if (v > bv) { bv = v; b = T1; } } return b; }
const praatKanRegel = (C, L) => { const me = PRAATRAS[C.x.r.race]; return L.some(l => (l.r === me || l.r === '*') && !C.zei.has(l.id) && praatAls(C, l.als) && praatVul(C, l.t)); };

function* gesprek(C) {
  const x = C.x; x.f.begin = true; let zin = praatPool(C, x.f.wantrouwt ? 'groet_koel' : x.f.vertrouwt || x.awe > 0.62 ? 'groet_warm' : 'groet'); const los = praatPool(C, 'groet_nu'); if (los && praatKans(0.72)) zin = los; if (!zin) zin = los || 'Ik luister.';
  const eerst = zelfOnderwerp(C, 2.4); if (eerst) { C.geduld--; zin = yield* doeOnderwerp(C, eerst, 'zelf', zin.length < 84 ? zin : ''); praatVers(C); if (C.na || C.weg) return zin; }
  for (let ronde = 0; ronde < 14; ronde++) {
    /* he has had enough, or he begins about something himself */
    if (C.geduld <= 0) { const g = praatPool(C, 'genoeg'); return yield* afscheid(C, g ? zin + ' ' + g : zin); }
    if (ronde > 0 && praatKans(0.3)) { C.x.f.begin = false; const T1 = zelfOnderwerp(C, 1.1); if (T1) { C.geduld--; const over = praatPool(C, 'overigens'); zin = yield* doeOnderwerp(C, T1, 'zelf', [zin.length < 120 ? zin : '', over].filter(Boolean).join(' ')); praatVers(C); if (C.na || C.weg) return zin; continue; } }
    const L = onderwerpen(C, 3), K = L.map(q => ({ t: q.t, ic: q.T1.ic || '', toon: '' })); if (ZAAK.some(q => zaakKan(C, q))) K.push({ t: praatLabel(C, PRAAT.zaak.vraag) || 'Ik kom met een reden', ic: 'zegen' }); if (!K.length) return yield* afscheid(C, zin);
    const i = yield slag(C, zin, K, 'Vaarwel', { rust: true }); if (i < 0) return yield* afscheid(C, ''); C.geduld--; const T1 = i < L.length ? L[i].T1 : PRAAT.zaak; x.M.z.vorig = ((x.M.z.vorig || '|') + T1.k + '|').slice(-160); zin = yield* doeOnderwerp(C, T1, 'begin', ''); praatVers(C); if (C.na || C.weg) return zin;
  }
  return yield* afscheid(C, zin);
}
/* after something has changed in the world the facts are looked up again */
function praatVers(C) { const r = S.rById.get(C.id), k = r && Audience.ruler(r); if (!r || !k || k.id !== C.x.k.id) { C.weg = true; return; } C.x = praatFeiten(r, k, C.x.M); }
function* afscheid(C, zin) {
  const x = C.x, A = PRAAT['.afscheid']; if (!zin) zin = praatPool(C, 'gaatu') || 'U gaat al?'; const L = A.n.begin.k.filter(q => praatAls(C, q.als)).map(q => ({ q, t: praatLabel(C, q.t), toon: q.toon })).filter(q => q.t); while (L.length > 4) L.splice((Math.random() * L.length) | 0, 1);
  const i = yield slag(C, zin, L, 'Zwijgend gaan', { rust: true }); let uit = ''; if (i < 0) uit = praatPool(C, 'dag_stil'); else { const { q } = L[i]; praatToon(C, q.toon); praatDoe(C, q.doe); x.M.z.dag = q.toon; let d = q.naar[0]; if (d[0] === '?') d = praatAls(C, d.slice(1).split(',')) ? q.naar[1] : q.naar[2]; uit = praatZin(C, A.n[d]); } return uit || 'Vaarwel.';
}

const Praat = {
  lees: praatLees,
  open(id) {
    const r = S.rById.get(id), k = r && Audience.ruler(r); if (!r || !k) return null; if (!r.gov) govInit(r); const M = praatMem(r, k), C = { id, n: 0, x: praatFeiten(r, k, M), zei: new Set(), deel: new Set(), kop: new Set(), gedaan: new Set(), toon: {}, uit: praatLeeg(), slag: null, geduld: 5, keer: {}, na: null, klaar: false };
    C.geduld = 5 + (M.v > 60 ? 1 : 0) + (M.v < 25 ? -1 : 0) + (has(k, 'vriend') ? 1 : 0) - (has(k, 'drift') ? 1 : 0) + (praatKans(0.4) ? 1 : 0); for (const w of praatS().w) if (w.r === id && w.who === k.id && w.k === 'terug' && w.st === 'open') { praatWoordKlaar(w, true); w.zei = 1; C.x.f.terug = true; }
    S.gods++; C.g = gesprek(C); this.stap(C, undefined); M.n++; M.t = S.time; k.dev = clamp(k.dev + 1, 0, 100); return C;
  },
  stap(C, i) { let q; try { q = C.g.next(i); } catch (e) { console.error(e); q = { done: true, value: '…' }; } if (q.done) { C.klaar = true; const b = slag(C, q.value || '…', [], 'Sluiten', { einde: true, na: C.na || null }); this.sluit(C); return b; } return q.value; },
  kies(C, i) { if (C.klaar) return C.slag; const b = C.slag; if (i >= b.keus.length || i < -1) return b; const u = this.stap(C, i); return u; },
  /* also called when the player walks away in the middle */
  sluit(C) { if (C.dicht) return; C.dicht = true; const M = C.x.M; M.t = S.time; const t = Object.keys(C.toon).sort((a, b) => C.toon[b] - C.toon[a])[0]; if (t) M.z.toon = t; if (!C.klaar) M.z.dag = 'weg'; },
};
if (typeof window !== 'undefined') window.Praat = Praat;
