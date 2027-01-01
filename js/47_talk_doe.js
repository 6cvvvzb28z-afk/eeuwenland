'use strict';
/* Conversations, part 2: the deeds of the god (advice, gifts, promises, demands), the wishes of the ruler, riddles and the three cups.
   Each is a small conversation of its own, written as a generator: every 'yield slag(...)' is one moment of the talk and gives back what the player picked.
   The words come from the pools in the book (js/47_talk_boek*.js). */
const praatVraag = t => t.split('|').map(q => ({ als: [], t: q.trim() }));
const knop = (C, t, toon = '', ic = '') => ({ t: praatLabel(C, praatVraag(t)) || t.split('|')[0], toon, ic });
const zaakKan = (C, q) => (C.keer[q.go] || 0) < q.max && (q.go !== 'schenk' || C.x.f.gavenmag);
const ZAAK = [{ go: 'raad', max: 2, ic: 'praat', t: 'Ik geef je raad|Luister naar mijn raad|Neem een raad van mij aan' }, { go: 'schenk', max: 2, ic: 'kist', t: 'Ik schenk je iets|Ik heb een geschenk voor je|Steek je handen eens uit' }, { go: 'beloof', max: 1, ic: 'hand', t: 'Ik beloof je iets|Ik doe je een belofte|Je krijgt mijn woord' }, { go: 'eis', max: 1, ic: 'bliksem', t: 'Ik eis iets van je|Jij gaat iets voor mij doen|Dit wordt een bevel' }];
const RAADIC = { oorlog: 'zwaard', vrede: 'duif', verbond: 'hand', feest: 'feest', leger: 'schild', rust: 'duif', belasting: 'munt', bomen: 'boom', kap: 'bijl', bouw: 'hamer', school: 'boek', kolonie: 'dorp', graan: 'aar', handel: 'kraam', dicht: 'put', geloof: 'geloof', dwang: 'tempel', vrij: 'kapel', troon: 'kroon', stem: 'demo', macht: 'heer', oudsten: 'raad', priester: 'tempel', kniel: 'bede' };
const GAVEIC = { oogst: 'oogst', regen: 'regen', genees: 'genees', zegen: 'zegen', goudregen: 'goudregen', wijsheid: 'wijsheid', vrucht: 'vrucht', zon: 'zon', liefde: 'pijl', kind: 'hart', leven: 'boom', steen: 'steen', kracht: 'held' };
const WOORDIC = { oogst: 'aar', regen: 'regen', genees: 'genees', zon: 'zon', vrede: 'duif', schild: 'schild', genade: 'kalm', straf: 'bliksem', goud: 'munt', kind: 'hart', terug: 'praat' };
/* how you say it */
const RAADZEG = { mild: 'Doe het voor je volk|Denk er rustig over na|Het zou mij blij maken|Ik vraag het je vriendelijk|Doe het voor de kinderen', streng: 'Dit is geen verzoek|Doe het. Vandaag nog|Ik zeg dit maar één keer|Spreek mij niet tegen|Ik verwacht dat het gebeurt', raadsel: 'De sterren wezen deze weg|Wie zaait, vraagt niet waarom|Het water weet het al|Sommige deuren gaan één keer open|De wind draait al die kant op', plaag: 'Of durf je niet?|Een kip had dit al bedacht|Je vorige plan was erger|Of moet ik het je moeder vragen?|Zelfs de bakker vindt het slim' };
const DANKZEG = { mild: 'Geniet ervan|Je hebt het verdiend|Omdat ik om je geef|Deel het met je volk', streng: 'Vergeet niet van wie het komt|Ik verwacht dankbaarheid|Verspil het niet', raadsel: 'Elk geschenk is een zaadje|De tijd zal het uitleggen|Wat valt, komt ergens vandaan', plaag: 'Volgende keer krijg je sokken|Zing eens iets voor me|Niet alles tegelijk opmaken|En nu een radslag' };
const BELOOFZEG = { mild: 'Je hebt mijn woord|Slaap gerust|Je kunt op mij bouwen', streng: 'Twijfel nooit aan mij|Ik zeg niets twee keer|Een god liegt niet', raadsel: 'Let op de vogels|De tijd is al onderweg|Je zult het herkennen', plaag: 'Wedden om je kroon?|Erewoord, met een knipoog|Het komt vast. Denk ik' };
const toonKeus = (C, D) => ['mild', 'streng', 'raadsel', 'plaag'].map(toon => ({ toon, t: praatLabel(C, praatVraag(D[toon])) })).filter(q => q.t);
const laatMaar = C => praatPool(C, 'laat') || 'Goed.';
/* choose from a long list: three at a time and 'something else'. Gives the choice or null */
function* kiesUit(C, L, zin, meer, max = 5) { let at = 0; for (let g = 0; g < max; g++) { const D = L.slice(at, at + 3), K = D.map(q => ({ t: q.t, ic: q.ic || '' })), more = L.length > 3; if (more) K.push({ t: praatEen(['Iets anders', 'Nee, iets anders', 'Of nee, wacht', 'Nog iets anders']), ic: 'dobbel' }); if (!K.length) return null; const i = yield slag(C, zin, K, 'Laat maar'); if (i < 0) return null; if (i < D.length) return D[i]; at = at + 3 >= L.length ? 0 : at + 3; zin = praatPool(C, meer) || '…'; } return null; }

PRAAT.zaak = { k: 'zaak', fam: 'doen', w: 0, als: ['nooit'], n: {}, vraag: praatVraag('Nu ter zake|Ik kom met een reden|Ik wil iets doen|Luister, dit is belangrijk|Er is nog iets|Ik ben hier niet voor de thee|Tijd voor iets groots|Hoor wat de hemel wil'), gen: function* (C) {
  const L = ZAAK.filter(q => zaakKan(C, q)), i = yield slag(C, praatPool(C, 'zaak') || 'Zeg het maar.', L.map(q => knop(C, q.t, '', q.ic)), 'Iets anders'); if (i < 0) return laatMaar(C); const k = L[i].go; C.keer[k] = (C.keer[k] || 0) + 1; return yield* PRAAT[k].gen(C);
} };

/* ------------------------------------------------------------------ advice */
PRAAT.raad = { k: 'raad', fam: 'doen', w: 0, als: ['nooit'], n: {}, vraag: [], gen: function* (C) {
  const all = raadLijst(C).map(q => Object.assign(q, { ic: RAADIC[q.k] })), L = all.slice(0, 3);
  const i = yield slag(C, praatPool(C, 'raad_vraag') || 'Ik luister.', [...L.map(q => ({ t: q.t, ic: q.ic })), { t: praatEen(['Iets anders', 'Over iets anders']), ic: 'dobbel' }], 'Laat maar'); if (i < 0) return laatMaar(C); if (i < L.length) return yield* raadGeef(C, L[i]);
  const G1 = Object.keys(RAADG).filter(g => all.some(q => RAADG[g].includes(q.k))), j = yield slag(C, praatPool(C, 'raad_waarover') || 'Waarover dan?', G1.map(g => ({ t: RAADGN[g], ic: { buren: 'wereld', volk: 'mensen', macht: 'kroon' }[g] })), 'Laat maar'); if (j < 0) return laatMaar(C);
  const q = yield* kiesUit(C, all.filter(q => RAADG[G1[j]].includes(q.k)), praatPool(C, 'raad_meer') || 'Zeg het maar.', 'raad_meer'); return q ? yield* raadGeef(C, q) : laatMaar(C);
} };
function* raadGeef(C, q) {
  const { r, k, s, M } = C.x, o = q.arg && (S.rById.get(q.arg) || S.fById.get(q.arg)); s.arg = o ? (S.rById.has(q.arg) ? kortN(o) : rN(o)) : (S.tById.get(q.arg) || { name: '' }).name; const base = Audience.chance1(r, k, q.k, q.arg), T4 = toonKeus(C, RAADZEG);
  const i = yield slag(C, praatPool(C, base > 0.52 ? 'raad_graag' : base > 0.27 ? 'raad_aarzel' : 'raad_tegen') || 'Hm.', T4, 'Laat maar'); if (i < 0) return laatMaar(C); const toon = T4[i].toon; praatToon(C, toon); let c = base + raadToon(C, toon, q.k) + (M.v - 50) / 280;
  if (praatKans(clamp(c, 0.03, 0.97))) { praatMeet(C, 'g', 2); C.uit.houding = praatEen(['knikt', 'knikt', 'juicht']); const t = praatPool(C, 'ja_' + q.k) || praatPool(C, 'raad_ja'); praatGevolg(C, Audience.effect(r, k, q.k, q.arg)); return t || 'Het zal gebeuren.'; }
  C.uit.houding = 'schudt'; const n = yield slag(C, praatPool(C, 'nee_' + q.k) || praatPool(C, 'raad_nee') || 'Nee.', [knop(C, 'Waarom niet?|Leg dat eens uit|En wat is er mis mee?', 'vraag'), knop(C, 'En met twintig goud erbij?|Goud maakt veel goed|Ik leg er goud bij', 'geef', 'munt'), knop(C, 'Dan dwing ik je|Dan wordt het een bevel|Dan praten we anders', 'streng'), knop(C, 'Het is jouw rijk|Goed, jij beslist|Dan niet. Even goede vrienden', 'mild')], 'Laat maar');
  if (n < 0) return laatMaar(C); if (n === 3) { praatToon(C, 'mild'); praatMeet(C, 'v', 2); return praatPool(C, 'raad_laat') || laatMaar(C); }
  if (n === 2) { praatToon(C, 'streng'); C.keer.eis = 1; return yield* eisStraf(C, q); }
  if (n === 1) { PRAATDOE.goud(C, 20); C.uit.teken = 'goud'; c += r.race === RACE_DWARF || has(k, 'zuinig') || has(k, 'ambitie') ? 0.5 : r.race === RACE_ELF ? 0.1 : 0.3; if (praatKans(clamp(c, 0.05, 0.95))) { const t = praatPool(C, 'goud_ja'); praatGevolg(C, Audience.effect(r, k, q.k, q.arg)); return t || 'Goed dan.'; } praatGevolg(C, 'Het goud is weg, het antwoord blijft nee.', false); return praatPool(C, 'goud_nee') || 'Nog steeds nee.'; }
  const m = yield slag(C, praatPool(C, 'waarom') || 'Omdat ik het zeg.', [knop(C, 'Doe het toch|Toch vraag ik het je|Vertrouw me maar', 'mild'), knop(C, 'Dat is een smoes|Zwak hoor|Ik ken je beter dan dat', 'plaag'), knop(C, 'Dat begrijp ik|Daar zit iets in|Je hebt gelijk', 'ja')], 'Laat maar');
  if (m < 0) return laatMaar(C); if (m === 2) { praatMeet(C, 'v', 6); return praatPool(C, 'raad_laat') || laatMaar(C); } praatToon(C, m ? 'plaag' : 'mild'); if (praatKans(clamp(c * 0.8 + (m ? (C.x.f.grap ? 0.14 : -0.1) : M.v / 420), 0.04, 0.8))) { const t = praatPool(C, 'raad_toch'); praatGevolg(C, Audience.effect(r, k, q.k, q.arg)); return t || 'Vooruit dan.'; } return praatPool(C, 'raad_echtniet') || 'Nee is nee.';
}

/* ------------------------------------------------------------------ gifts */
const gaven = C => { const x = C.x; return Object.keys(PRAATGAVE).filter(k => PRAATGAVE[k].kan(x)).map(k => ({ k, ic: GAVEIC[k], t: praatLabel(C, PRAATGAVE[k].t.map(t => ({ als: [], t }))), v: PRAATGAVE[k].w(x) * (0.5 + Math.random()) })).filter(q => q.t).sort((a, b) => b.v - a.v); };
PRAAT.schenk = { k: 'schenk', fam: 'doen', w: 0, als: ['nooit'], n: {}, vraag: [], gen: function* (C) { const q = yield* kiesUit(C, gaven(C), praatPool(C, 'schenk_vraag') || 'Een geschenk?', 'schenk_meer'); return q ? yield* schenkNu(C, q.k) : laatMaar(C); } };
function* schenkNu(C, k) {
  const x = C.x; praatMeet(C, 'v', x.M.v < 32 ? 9 : 6); praatMeet(C, 'g', 5); praatMeet(C, 'a', -4); const g = praatSchenk(C, k); praatGevolg(C, g); C.uit.gevoel = 'hart'; C.uit.houding = praatEen(['juicht', 'knielt', 'juicht']); const zin = praatPool(C, 'dank_' + k) || praatPool(C, 'dank') || 'Dank u.'; if (praatKans(0.3)) return zin;
  const T4 = toonKeus(C, DANKZEG), i = yield slag(C, zin, T4, 'Zwijgen'); if (i < 0) return praatPool(C, 'dankna_stil') || laatMaar(C); praatToon(C, T4[i].toon); return praatPool(C, 'dankna_' + T4[i].toon) || laatMaar(C);
}

/* ------------------------------------------------------------------ promises */
const BELOOFW = { oogst: f => f.honger ? 9 : f.krap ? 6 : 2, regen: f => f.droog ? 9 : 0, genees: f => f.ziek ? 8 : 0, zon: f => f.lwinter || f.lnacht ? 9 : 0, vrede: f => f.oorlog ? 7 : 0, schild: f => f.oorlog || f.vijandig ? 5 : 3, genade: f => f.gestraft || f.bang ? 7 : 1.4, straf: f => f.oorlog || f.rivaal ? 4 : 0, goud: f => f.arm ? 5 : 1.6, kind: (f, C) => f.geenkind && praatMoeder(C.x) ? 5 : 0, terug: () => 3.4 };
PRAAT.beloof = { k: 'beloof', fam: 'doen', w: 0, als: ['nooit'], n: {}, vraag: [], gen: function* (C) {
  const x = C.x, was = x.s.o; if (x.e) x.s.o = x.s.e; const L = Object.keys(WOORD).map(k => ({ k, ic: WOORDIC[k], t: praatLabel(C, WOORD[k].t.map(t => ({ als: [], t }))), v: BELOOFW[k](x.f, C) * (0.6 + Math.random() * 0.8) })).filter(q => q.v > 0 && q.t && !praatS().w.some(w => w.r === x.id && w.k === q.k && w.st === 'open' && w.van === 'god')).sort((a, b) => b.v - a.v); x.s.o = was;
  const q = yield* kiesUit(C, L, praatPool(C, 'beloof_vraag') || 'Een belofte?', 'beloof_meer', 4); return q ? yield* beloofNu(C, q.k) : laatMaar(C);
} };
function* beloofNu(C, k) {
  const x = C.x; if (k === 'straf' && x.e) x.s.o = x.s.e; const t = praatPool(C, 'belofte_' + k) || praatPool(C, 'belofte') || 'Dat onthoud ik.'; praatMeet(C, 'v', x.f.gebroken ? 1 : 5); praatMeet(C, 'g', 2); praatGevolg(C, praatBeloof(C, k, k === 'vrede' ? 'e' : k === 'straf' ? (x.e ? 'e' : 'o') : 0));
  const T4 = toonKeus(C, BELOOFZEG), i = yield slag(C, t, T4, 'Zwijgen'); if (i < 0) return praatPool(C, 'dankna_stil') || laatMaar(C); praatToon(C, T4[i].toon); return praatPool(C, 'beloofd_' + T4[i].toon) || laatMaar(C);
}

/* ------------------------------------------------------------------ demands and threats (js/47_threat.js decides how much he dares) */
PRAAT.eis = { k: 'eis', fam: 'doen', w: 0, als: ['nooit'], n: {}, vraag: [], gen: function* (C) {
  const L = Audience.demands(C.x.id).filter(q => RAAD[q.k]).map((q, i) => Object.assign({ t: raadT(q), ic: RAADIC[q.k], z: Math.random() * 5 - i * 0.5 + (q.k === 'kniel' ? 1 : 0) }, q)).sort((a, b) => b.z - a.z).filter((q, i, A1) => A1.findIndex(z => z.t === q.t) === i), q = yield* kiesUit(C, L, praatPool(C, 'eis_vraag') || 'Een eis?', 'eis_meer', 8); return q ? yield* eisStraf(C, q) : laatMaar(C);
} };
function* eisStraf(C, q) {
  const x = C.x, o = q.arg && S.rById.get(q.arg); x.s.arg = o ? kortN(o) : (S.tById.get(q.arg) || { name: '' }).name; const P = Audience.puns(x.id).map(p => ({ k: p.k, t: p.n, ic: PUNS[p.k].tool, v: Math.random() - (PUNS[p.k].w > 0.9 ? 0.6 : 0) })).sort((a, b) => b.v - a.v), p = yield* kiesUit(C, P, praatPool(C, 'eis_en') || 'En zo niet?', 'eis_meer', 6); if (!p) return laatMaar(C);
  const a = Audience.dreig(x.id, q.k, q.arg, p.k); praatMeet(C, 'v', -7); C.uit.da += 6; const T1 = threatOf(x.id), jaar = () => { if (T1) T1.end = S.time + YEAR; };
  if (a.st === 'buigt') { C.uit.houding = 'knielt'; C.uit.gevoel = 'bang'; praatGevolg(C, a.effect); return praatPool(C, 'dreig_buigt') || a.text; }
  a.text = praatPool(C, 'dreig_' + a.st) || a.text;
  if (a.st === 'ruil') { praatGevolg(C, a.effect); const i = yield slag(C, a.text, [knop(C, 'Goed, daar neem ik genoegen mee|Afgesproken', 'ja'), knop(C, 'Nee. Doe wat ik zei|Ik onderhandel niet', 'streng'), knop(C, 'Je krijgt een jaar|Denk er een jaar over na', 'mild')], 'Laat maar'); if (i < 0) return laatMaar(C); if (i === 0) { const ruil = T1.ruil; threatEnd(T1, 'ruil'); praatMeet(C, 'v', 5); praatGevolg(C, Audience.effect(x.r, x.k, ruil, 0)); return praatPool(C, 'dreig_ruilja') || 'Afgesproken.'; } if (i === 2) { praatToon(C, 'mild'); jaar(); return praatPool(C, 'dreig_jaar') || 'Een jaar.'; } praatToon(C, 'streng'); return dreigDruk(C, T1, 0.06); }
  if (a.st === 'tijd') { praatGevolg(C, a.effect); const i = yield slag(C, a.text, [knop(C, 'Eén jaar. Geen dag langer|Goed. Eén jaar', 'streng'), knop(C, 'Nee. Nu|Een jaar? Vandaag', 'streng'), knop(C, 'Ik heb alle tijd van de wereld|Ik ben geduldig', 'mild')], 'Laat maar'); if (i < 0) return laatMaar(C); praatToon(C, i === 2 ? 'mild' : 'streng'); return i === 1 ? dreigDruk(C, T1, 0) : praatPool(C, 'dreig_jaar') || 'Een jaar.'; }
  C.uit.houding = a.st === 'lacht' ? 'lacht' : ''; praatGevolg(C, a.effect, false); const i = yield slag(C, a.text, [knop(C, 'Kijk dan maar naar buiten|Zoals je wilt. Kijk|Schrik niet', 'streng'), knop(C, 'Straf nu, ik kies zelf waar|Nu zul je het voelen', '', PUNS[p.k].tool), knop(C, 'Je hebt één jaar|Ik wacht. Eén jaar', 'raadsel'), knop(C, 'Het was een grapje|Laat maar, ik plaag je', 'plaag')], 'Laat maar');
  if (i < 0) return laatMaar(C); if (i === 1) return strafNu(C, T1); if (i === 2) { praatToon(C, 'streng'); jaar(); return praatPool(C, 'dreig_wacht') || 'We zullen zien.'; } if (i === 3) { if (T1) threatEnd(T1, 'grap'); x.r.hollow = Math.min(4, (x.r.hollow || 0) + 0.5); praatToon(C, 'plaag'); return praatPool(C, x.f.grap ? 'dreig_grap' : 'dreig_grapboos') || 'Een grap.'; }
  /* a bolt beside the palace: it really falls, as soon as time runs again */
  const [X, Y] = capXY(x); godAct('bliksem', X + 2.5, Y - 2.5, 0); C.uit.teken = 'bliksem'; C.uit.gevoel = 'bang'; praatMeet(C, 'a', 14); return dreigDruk(C, T1, 0.28 + (has(x.k, 'dapper') ? -0.1 : 0), true);
}
/* pushing on: does he give in now? */
function dreigDruk(C, q, extra, sloeg) {
  const x = C.x; if (!q || q.dicht) return praatPool(C, 'dreig_wacht') || '…'; const v = threatFear(x.r, x.k, q.k, q.arg, q.pun) + extra + (Math.random() - 0.5) * 0.3;
  if (v > 0.52) { threatEnd(q, 'buigt'); life(x.k, 'boog voor een dreigement uit de hemel'); C.uit.houding = 'knielt'; C.uit.gevoel = 'bang'; praatGevolg(C, Audience.effect(x.r, x.k, q.k, q.arg)); return praatPool(C, sloeg ? 'dreig_bliksem' : 'dreig_buigt') || 'Goed! Goed!'; }
  q.st = 'nee'; q.end = Math.max(q.end, S.time + YEAR * 0.9); C.uit.houding = 'vuist'; praatMeet(C, 'v', -4); praatGevolg(C, `${cap1(x.s.hijk)} geeft niet toe. Je hebt een jaar om woord te houden.`, false); return praatPool(C, sloeg ? 'dreig_trots' : 'dreig_nee') || 'Nee.';
}
/* the talk stops here and the player gets the power in the hand; the circle is made wide enough to find the fields (js/85_talk.js) */
function strafNu(C, q) { const [x, y] = capXY(C.x); C.na = { k: 'straf', tool: q ? PUNS[q.pun].tool : 'bliksem', x, y, r: C.id }; C.uit.gevoel = 'bang'; return praatPool(C, 'straf_nu') || 'Wacht!'; }
/* the threat that still hangs in the air */
PRAAT.dreigt = { k: 'dreigt', fam: 'nu', ic: 'bliksem', w: 5, als: ['dreigt'], n: {}, zelf: true, zw: 3.2, vraag: praatVraag('Denk je nog aan mijn eis?|Mijn geduld raakt op|Je weet wat ik wil'), gen: function* (C, voor) {
  const q = C.x.th, tijd = q.st === 'tijd'; let z = praatPool(C, tijd ? 'dreig_open' : 'dreig_opennee') || 'Die eis van u…'; if (voor) z = voor + ' ' + z;
  const i = yield slag(C, z, [knop(C, 'Doe het nu, dan ben ik mild|Buig, en het is voorbij', 'mild'), tijd ? knop(C, 'Neem nog een jaar|Je krijgt er een jaar bij', 'raadsel') : knop(C, 'Straf nu, ik kies zelf waar|Nu zul je het voelen', '', PUNS[q.pun].tool), knop(C, 'Doe het, of het wordt erger|Dit is je laatste kans', 'streng'), knop(C, 'Vergeet het. Ik trek het in|Laat die eis maar zitten', 'ja')], 'Iets anders');
  if (i < 0) return laatMaar(C); if (i === 3) { threatEnd(q, 'mild'); C.x.r.hollow = Math.min(4, (C.x.r.hollow || 0) + 0.4); praatMeet(C, 'v', 11); praatMeet(C, 'a', -10); praatGevolg(C, 'De dreiging is van de baan.'); return praatPool(C, 'dreig_ingetrokken') || 'Dank u.'; }
  if (i === 1 && tijd) { q.end = S.time + YEAR; praatMeet(C, 'v', 4); return praatPool(C, 'dreig_jaar') || 'Een jaar.'; } if (i === 1) return strafNu(C, q); praatToon(C, i ? 'streng' : 'mild'); return dreigDruk(C, q, i ? 0.04 : (C.x.M.v - 45) / 260);
} };

/* ------------------------------------------------------------------ the ruler asks for something: give it, promise it, refuse, or make a deal */
const WENS = { oogst: f => f.honger ? 9 : f.krap ? 5 : 0, regen: f => f.droog && !f.kou ? 7 : 0, genees: f => f.ziek ? 8 : f.kziek ? 6 : 0, zon: f => f.lnacht ? 8 : f.lwinter ? 6 : 0, straf: f => f.oorlog && !f.wint ? 6 : f.vijandig ? 3.4 : 0, vrede: f => f.oorlog && f.langoorlog ? 5 : 0, kind: (f, C) => f.geenkind && PRAATGAVE.kind.kan(C.x) ? 4 : 0, liefde: (f, C) => PRAATGAVE.liefde.kan(C.x) ? 3.4 : 0, leven: f => f.oud ? 3.6 : 0, goudregen: f => f.arm ? 3 : 1.2, steen: f => f.wonderbouw ? 4 : 0 };
const wensen = C => Object.keys(WENS).map(k => ({ k, v: WENS[k](C.x.f, C) * (0.6 + Math.random() * 0.8) })).filter(q => q.v > 0 && !C.x.M.z['w_' + q.k] && (!PRAATGAVE[q.k] || PRAATGAVE[q.k].kan(C.x) || WOORD[q.k])).sort((a, b) => b.v - a.v);
const wensDruk = (r, k) => { const C = { x: praatFeiten(r, k, praatMem(r, k)) }; return Math.max(0, ...Object.keys(WENS).map(q => WENS[q](C.x.f, C))); };
PRAAT.verzoek = { k: 'verzoek', fam: 'nu', ic: 'hand', w: 2.6, zw: 3, als: [], n: {}, zelf: true, kan: C => C.x.f.gavenmag && wensen(C).length > 0, vraag: praatVraag('Wat heb je nodig?|Vraag mij iets|Je kijkt alsof je iets wilt|Is er iets wat je dwarszit?|Wat wens je het meest?'), gen: function* (C, voor) {
  const x = C.x, k = wensen(C)[0].k; for (const z in x.M.z) if (z.startsWith('w_')) delete x.M.z[z]; x.M.z['w_' + k] = 1; if (k === 'straf' && x.e) x.s.o = x.s.e; let zin = praatPool(C, 'wens_' + k) || 'Help ons.'; if (voor) zin = voor + ' ' + zin; const W1 = { goudregen: 'goud', leven: '', liefde: '', steen: '' }[k], woord = W1 === undefined ? k : W1, kanNu = !PRAATGAVE[k] || PRAATGAVE[k].kan(x);
  const nu = function* () {
    if (k === 'vrede') { if (x.e) godPeace(x.r, x.e); praatMeet(C, 'v', 9); praatGevolg(C, `De wapens zwijgen tussen ${x.s.r} en ${x.s.e}.`); return praatPool(C, 'dank') || 'Dank u.'; }
    if (k === 'straf') { const q = x.e || x.o, c = q && S.tById.get(q.cap); if (c) godAct('bliksem', c.x + 0.5, c.y + 0.5, 0); C.uit.teken = 'bliksem'; praatMeet(C, 'v', 8); praatMeet(C, 'a', 4); praatGevolg(C, `De bliksem slaat in bij ${c ? c.name : 'de vijand'}.`); return praatPool(C, 'dank_straf') || 'Ha!'; }
    if (!kanNu) return yield* beloofNu(C, woord); return yield* schenkNu(C, k);
  };
  const i = yield slag(C, zin, [kanNu ? knop(C, 'Kijk maar naar buiten|Het gebeurt nu|Goed. Voor jou|Zo gezegd, zo gedaan', 'ja') : knop(C, 'Zodra het land het toelaat|Nu kan het nog niet. Straks wel', 'mild'), woord ? knop(C, 'Ik beloof het je|Het komt. Heb geduld|Je krijgt mijn woord', 'geef') : knop(C, 'Dat kun je zelf|Zoek het dichter bij huis', 'mild'), knop(C, 'En wat krijg ik daarvoor?|Wat staat daar tegenover?|Laten we handelen', 'plaag', 'munt'), knop(C, 'Nee|Nee. Los het zelf op|Daar begin ik niet aan', 'nee')], 'Iets anders');
  if (i < 0) return laatMaar(C); if (i === 0) return yield* nu(); if (i === 1) { if (woord) return yield* beloofNu(C, woord); praatMeet(C, 'v', -2); return praatPool(C, 'wens_zelf') || 'Hm.'; } if (i === 3) { praatMeet(C, 'v', -6); C.uit.houding = 'draait'; return praatPool(C, 'wens_nee') || 'Dan niet.'; }
  const bod = praatEen(['tempel', 'feest', 'armen', 'bidden']), j = yield slag(C, praatPool(C, 'bod_' + bod) || 'Een feest?', [knop(C, 'Afgesproken', 'ja'), knop(C, 'Is dat alles?|Dat is wel weinig|Doe er iets bij', 'plaag'), knop(C, 'Houd het maar. Je krijgt het zo|Laat maar, je krijgt het zo', 'mild')], 'Laat maar');
  if (j < 0) return laatMaar(C); if (j === 2) { praatMeet(C, 'v', 6); return yield* nu(); } if (j === 0) { praatGevolg(C, praatVorstWoord(C, bod)); return yield* nu(); }
  if (praatKans(0.45 + (x.f.buigt ? 0.25 : 0) - (has(x.k, 'drift') || has(x.k, 'zuinig') ? 0.25 : 0))) { praatGevolg(C, praatVorstWoord(C, bod)); C.uit.houding = 'knielt'; const m = yield slag(C, praatPool(C, 'bod_meer') || 'En ik kniel.', [knop(C, 'Nu is het goed', 'ja'), knop(C, 'Toch maar niet|Nee, ik bedenk me', 'nee')], 'Laat maar'); if (m === 0) return yield* nu(); praatMeet(C, 'v', -8); return praatPool(C, 'wens_nee') || 'Dan niet.'; }
  praatMeet(C, 'v', -5); C.uit.houding = 'vuist'; return praatPool(C, 'bod_boos') || 'Dan niet.';
} };

/* ------------------------------------------------------------------ riddles, both ways, and the three cups */
const RAADSELS = [];     /* [question, right, wrong, wrong, wrong, short name] (in the book) */
const raadselVrij = C => { const D = praatS().r || (praatS().r = []), o = RAADSELS.map((q, i) => i).filter(i => !D.includes(i) && !(C.rs || []).includes(i)), i = o.length ? praatEen(o) : (Math.random() * RAADSELS.length) | 0; (C.rs = C.rs || []).push(i); D.push(i); if (D.length > RAADSELS.length * 0.7) D.shift(); return RAADSELS[i]; };
const klein1 = t => t.charAt(0).toLowerCase() + t.slice(1);
PRAAT.raadselv = { k: 'raadselv', fam: 'spel', ic: 'vraag', w: 1.6, zw: 1.2, als: ['!oorlog', '!honger', '!wantrouwt'], n: {}, zelf: true, kan: () => RAADSELS.length > 3, vraag: praatVraag('Ken je een raadsel?|Geef mij eens een raadsel|Daag me uit'), gen: function* (C, voor) {
  const q = raadselVrij(C), A1 = q.slice(1, 5).map((t, i) => ({ t, ok: i === 0 })).sort(() => Math.random() - 0.5), z = praatPool(C, 'raadsel_intro') || 'Let op.', i = yield slag(C, `${voor && voor.length < 60 ? voor + ' ' : ''}${z} ${q[0]}`, A1.map(q => ({ t: q.t })), 'Ik geef het op');
  if (i >= 0 && A1[i].ok) { praatMeet(C, 'v', 6); praatMeet(C, 'g', 3); C.uit.gevoel = 'ster'; C.uit.houding = 'juicht'; return praatPool(C, 'raadsel_goed') || 'Goed!'; } praatMeet(C, 'v', 2); C.uit.houding = 'lacht'; return `${praatPool(C, i < 0 ? 'raadsel_op' : 'raadsel_fout') || 'Mis!'} Het was ${klein1(q[1])}.`;
} };
PRAAT.raadselg = { k: 'raadselg', fam: 'spel', ic: 'oog', w: 1.3, als: ['!wantrouwt'], n: {}, kan: () => RAADSELS.length > 6, vraag: praatVraag('Ik heb een raadsel voor je|Los dit eens op|Hoe slim ben jij eigenlijk?'), gen: function* (C) {
  const Q = [raadselVrij(C), raadselVrij(C), raadselVrij(C)], i = yield slag(C, praatPool(C, 'raadsel_graag') || 'Kom maar op.', Q.map(q => ({ t: cap1(q[5]), ic: 'vraag' })), 'Toch niet'); if (i < 0) return laatMaar(C); const q = Q[i], h = x => has(C.x.k, x) ? 1 : 0, R = C.x.r.race;
  const goed = praatKans(0.34 + h('wijs') * 0.36 + h('dromer') * 0.1 - h('lui') * 0.1 + (R === RACE_ELF || R === RACE_GNOME ? 0.14 : 0) - (R === RACE_ORC ? 0.16 : 0)), A1 = goed ? q[1] : praatEen(q.slice(2, 5)); C.x.s.gok = klein1(A1);
  const j = yield slag(C, praatPool(C, 'raadsel_gok') || `Is het ${C.x.s.gok}?`, [knop(C, 'Goed geraden|Dat is het', 'ja'), knop(C, 'Mis|Helaas, fout', 'nee'), knop(C, 'Dat verklap ik niet|Denk daar maar een jaar over na', 'raadsel')], 'Laat maar'); if (j < 0) return laatMaar(C); if (j === 2) { praatToon(C, 'raadsel'); return praatPool(C, 'raadsel_geheim') || 'Oneerlijk.'; }
  const eerlijk = (j === 0) === goed; praatMeet(C, 'v', eerlijk ? 4 : -2); if (j === 0) { C.uit.houding = 'juicht'; return praatPool(C, 'raadsel_won') || 'Ha!'; } return praatPool(C, eerlijk ? 'raadsel_verloor' : 'raadsel_gelogen') || 'Niet?';
} };
PRAAT.bekers = { k: 'bekers', fam: 'spel', ic: 'dobbel', w: 1.4, zw: 0.9, als: ['!honger', '!wantrouwt', '!lnacht'], n: {}, zelf: true, vraag: praatVraag('Zullen we ergens om spelen?|Zin in een spelletje?|Durf je tegen mij te spelen?'), gen: function* (C, voor) {
  let z = praatPool(C, 'bekers') || 'Drie bekers, één munt.'; if (voor && voor.length < 70) z = voor + ' ' + z; const i = yield slag(C, z, [{ t: 'De linker', ic: 'kroes' }, { t: 'De middelste', ic: 'kroes' }, { t: 'De rechter', ic: 'kroes' }, knop(C, 'Ik gluur even van bovenaf|Ik speel een beetje vals', 'plaag', 'oog')], 'Liever niet'); if (i < 0) return laatMaar(C);
  const vals = i === 3; if (vals && praatKans(has(C.x.k, 'wijs') ? 0.65 : 0.35)) { praatMeet(C, 'v', C.x.f.grap ? 4 : -6); C.uit.houding = C.x.f.grap ? 'lacht' : 'vuist'; return praatPool(C, 'bekers_vals') || 'U speelt vals!'; } if (vals || praatKans(0.42)) { praatGevolg(C, praatVorstWoord(C, praatEen(['feest', 'armen', 'bidden']))); return praatPool(C, 'bekers_winst') || 'U wint.'; }
  praatMeet(C, 'v', 4); C.uit.houding = 'juicht'; const j = yield slag(C, praatPool(C, 'bekers_verlies') || 'Mis! U bent mij iets schuldig.', [knop(C, 'Goed, een handvol goud', 'geef', 'munt'), knop(C, 'Een god is niemand iets schuldig|Ik betaal nooit', 'streng'), knop(C, 'Je krijgt een mooie droom|Vannacht droom je van de zee', 'raadsel')], 'Laat maar'); if (j < 0) return laatMaar(C);
  if (j === 0) { PRAATDOE.goud(C, 15); C.uit.teken = 'goud'; praatMeet(C, 'v', 4); praatGevolg(C, 'Er rolt een handvol goud over de vloer.'); return praatPool(C, 'bekers_betaald') || 'Dank u.'; } praatToon(C, j === 1 ? 'streng' : 'raadsel'); return praatPool(C, j === 1 ? 'bekers_wanbetaler' : 'bekers_droom') || 'Hm.';
} };
