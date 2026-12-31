'use strict';
/* Threats: the god tells a ruler what must happen, and what comes down when it does not. The ruler bows, asks for time, offers something else, wants to see a sign first, or laughs.
   What he does depends on his character, his people, his faith, what he has seen the god do before, and on whether earlier threats turned out to be empty.
   S.threats: {id, r realm, who ruler, k demand, arg, label, pun, t0, end, st 'tijd' | 'teken' | 'nee', hit, hk, hits}; S.strikes: the blows of the last years {k, t, x, y, R}
   r.fear 0..100 how much this people dreads the sky; r.hollow how many empty threats it still remembers */

/* n = name, z = how the god says it, w = how terrible, r = how much each people dreads it [mens, elf, dwerg, ork, kabouter], by = the powers that make it true, tool = what to put in the hand */
const PUNS = {
  bliksem: { n: 'Bliksem', z: 'Anders slaat de bliksem in je paleis', w: 0.4, r: [1, 1, 0.7, 0.9, 1.3], by: ['bliksem', 'storm'], tool: 'bliksem', na: 'de bliksem' },
  vuur: { n: 'Vuur', z: 'Anders valt er vuur uit de hemel', w: 0.55, r: [1.1, 1.5, 0.6, 0.6, 1.2], by: ['vuur', 'laser', 'vulkaan'], tool: 'vuur', na: 'het vuur' },
  ziekte: { n: 'Ziekte', z: 'Anders worden jullie allemaal ziek', w: 0.6, r: [1.3, 0.8, 0.9, 0.9, 1.2], by: ['plaag'], tool: 'plaag', na: 'de ziekte' },
  honger: { n: 'Honger', z: 'Anders groeit er niets meer op je akkers', w: 0.5, r: [1.1, 0.9, 0.7, 1.5, 1.3], by: ['misoogst', 'droogte', 'sprinkhanen'], tool: 'misoogst', na: 'de misoogst' },
  beving: { n: 'Aardbeving', z: 'Anders beeft de aarde onder je voeten', w: 0.65, r: [1, 0.8, 1.6, 0.9, 1.1], by: ['beving', 'zinkgat'], tool: 'beving', na: 'de aardbeving' },
  ster: { n: 'Vallende ster', z: 'Anders valt er een ster op je land', w: 0.75, r: [1, 1.1, 0.9, 1.1, 1.2], by: ['meteoor'], tool: 'meteoor', na: 'de vallende ster' },
  zee: { n: 'De zee', z: 'Anders komt de zee je halen', w: 0.65, r: [1.2, 0.9, 1.3, 1.1, 1.2], by: ['vloed'], tool: 'vloed', na: 'de vloedgolf', kan: r => townsOf(r).some(t => t.seaN > 0.2) },
  donker: { n: 'Duisternis', z: 'Anders doe ik de zon uit', w: 0.45, r: [1, 1.3, 0.3, 1.3, 1.4], by: ['eclips'], tool: 'eclips', na: 'de duisternis' },
  draak: { n: 'Een draak', z: 'Anders stuur ik een draak', w: 0.75, r: [1.1, 0.9, 1.3, 0.7, 1.5], by: ['draak'], tool: 'draak', na: 'de draak' },
  einde: { n: 'Het einde', z: 'Anders blijft er niets van jullie over', w: 1, r: [1, 1, 1, 1, 1], by: ['kernbom', 'zwartgat'], tool: 'kernbom', na: 'de grote vlam' },
};
/* how much it costs a ruler to give in: high = he would rather not */
const DEMAND = { troon: 0.32, geloof: 0.16, stem: 0.14, oudsten: 0.14, priester: 0.14, macht: -0.06, oorlog: 0.12, vrede: 0.09, verbond: 0.06, dwang: 0.08, belasting: 0, feest: -0.16, kniel: 0.04, bouw: -0.04, school: -0.05 };

/* {v} the ruler, {o} the other realm, {r} the own realm; ruil: [what he offers instead, how he says it, the button of the god] */
const THREATSAY = [
  { buigt: ['Niet doen! Ik geef het bevel, nu meteen.', 'Genade voor mijn volk. Het zal gebeuren.', 'Ik heb gezien wat u kunt. Ik buig.'], tijd: ['Geef mij een jaar. Mijn raad moet nog overtuigd worden.', 'Zoiets regel je niet op één dag. Heb geduld, ik smeek het u.'],
    ruil: [['bouw', 'Niet dit. Maar ik bouw iets voor u, hoger dan mijn eigen huis.', 'Neem genoegen met een bouwwerk'], ['kniel', 'Vraag dat niet. Mijn hele hof zal voor u knielen, dat beloof ik.', 'Laat het hof knielen']],
    teken: ['Mooie woorden. Laat het dan maar eens zien.', 'Iedere zwerver op het plein dreigt met de hemel. Wat kunt u echt?'], lacht: ['Dreigt u mij, in mijn eigen zaal? Nee.', 'Mijn muren zijn dik. Doe wat u niet laten kunt.'] },
  { buigt: ['Wij hebben te veel bladeren zien vallen. Het zal zijn.', 'Laat het woud hierbuiten. Ik doe wat u vraagt.'], tijd: ['Een eik buigt langzaam. Geef mij een jaar.', 'Laat eerst de seizoenen één keer rondgaan.'],
    ruil: [['bomen', 'Dat kan ik niet geven. Wel een heilig woud, waar geen bijl meer komt.', 'Neem genoegen met een heilig woud'], ['kniel', 'Vraag iets zachters. Wij zullen voor u zingen, wij allemaal.', 'Laat ze voor je knielen']],
    teken: ['Donder klinkt ver weg altijd groot. Kom dichterbij.', 'Het woud heeft u nog nooit gezien. Toon u.'], lacht: ['De storm dreigt elke herfst. Wij staan er nog.', 'Wie tegen een boom schreeuwt, krijgt stilte terug.'] },
  { buigt: ['Goed, goed! Laat mijn zalen heel.', 'Hrm. U speelt vals. Maar ik kan tellen. Het gebeurt.'], tijd: ['Eén jaar. Zet het maar in steen.', 'Haastwerk is broddelwerk. Een jaar, niet minder.'],
    ruil: [['bouw', 'Laten we handelen. Dit niet, maar wel een bouwwerk dat er over duizend jaar nog staat.', 'Neem genoegen met een bouwwerk'], ['graan', 'Hrm. Dat niet. Ik leg wel graan opzij voor de armen. Tevreden?', 'Neem genoegen met volle schuren']],
    teken: ['Eerst zien. Zo doen wij dat met elk dreigement.', 'Klop dan eens, als u zo hard kunt slaan.'], lacht: ['Tweehonderd el graniet boven mijn hoofd. Doe uw best.', 'Mijn kelder is dieper dan uw geduld. Nee.'] },
  { buigt: ['STOP! {v} doet al. Kijk. Doet al!', 'Stem heeft grotere knots. {v} snapt dat.'], tijd: ['{v} moet eerst horde slaan tot horde ook wil. Jaar nodig.', 'Eerst eten. Dan jacht. Dan doen. Eén jaar.'],
    ruil: [['feest', 'Dat niet. Maar trommels voor Stem, hele nacht. Goed?', 'Neem genoegen met trommels'], ['leger', 'Nee. Maar {v} maakt horde groter. Voor Stem. Mooi toch?', 'Neem genoegen met een grotere horde']],
    teken: ['Praten kan iedereen. Laat vuur zien!', 'Sla dan! {v} wacht. … Zie je. Niks.'], lacht: ['HAHA! {v} bang voor lucht? Nee!', '{v} bijt bliksem. Kom maar.'] },
  { buigt: ['Iek! Ja! Goed! Doe alstublieft niks raars!', 'O jee, o jee, we beginnen meteen. Iedereen is al onderweg.'], tijd: ['Mag het ook volgend jaar? We zijn net aan de jam begonnen.', 'Een jaartje, toe? Dan doen we het netjes.'],
    ruil: [['feest', 'Kunnen we u blij maken met taart? Een feest, helemaal voor u?', 'Neem genoegen met een feest'], ['kniel', 'Dat durf ik niet. Maar we kunnen wel heel diep buigen. Allemaal tegelijk!', 'Laat ze allemaal buigen']],
    teken: ['Dat zegt de uil ook altijd. Kunt u het echt?', 'Mag ik het eerst zien? Van een afstandje, graag.'], lacht: ['Dat zou u nooit doen. Daar klinkt u veel te aardig voor.', 'Hihi. Wij zitten al onder de tafel, hoor. Nee.'] },
];
const threatOf = rid => (S.threats || []).find(q => q.r === rid && !q.dicht) || null;
const PUNBY = {}; for (const k in PUNS) for (const p of PUNS[k].by) PUNBY[p] = k;

/* every heavy blow is remembered for twenty years, and may answer an open threat */
function threatDeed(k, x, y, R) {
  if (!PUNBY[k]) return; const D = S.strikes || (S.strikes = []); if (!D.length || D[D.length - 1].k !== k || S.time - D[D.length - 1].t > 6 || dist2(D[D.length - 1].x, D[D.length - 1].y, x, y) > 100) D.push({ k, t: S.time, x: Math.round(x), y: Math.round(y), R }); if (D.length > 60) D.shift();
  for (const q of S.threats || []) { if (q.dicht) continue; const r = S.rById.get(q.r); if (!r) continue; if (!threatNear(r, k, x, y, R)) continue; const right = PUNBY[k] === q.pun; if (q.hit && S.time - q.hit < DAY * 0.4) { if (right) q.ok1 = 1; continue; } q.hit = S.time; q.hk = PUNBY[k]; q.ok1 = right ? 1 : 0; q.hits = (q.hits || 0) + 1; r.fear = clamp((r.fear || 0) + 12 + PUNS[q.hk].w * 24, 0, 100); later('dreig', 0.32, x, y, { id: q.id }); }
}
/* does a blow at x, y strike this realm? */
function threatNear(r, k, x, y, R) { if (k === 'eclips') return true; const o = inb(x | 0, y | 0) && S.tById.get(G.own[(y | 0) * G.W + (x | 0)]); if (o && o.realm === r.id) return true; const far = 9 + (R || 0) * 1.3; return townsOf(r).some(t => dist2(t.x, t.y, x, y) < far * far); }
const threatSeen = (r, pun) => (S.strikes || []).some(d => S.time - d.t < YEAR * 20 && (!pun || PUNBY[d.k] === pun) && threatNear(r, d.k, d.x, d.y, (d.R || 0) + 14));

/* how much this ruler wants to give in, about 0..1 */
function threatFear(r, k, what, arg, pun) {
  const q = PUNS[pun], t = x => has(k, x), L = arg && relIf(r.id, arg), cost = (DEMAND[what] === undefined ? 0.03 : DEMAND[what]) + (what === 'oorlog' ? -(r.aggro - 0.45) * 0.5 : what === 'vrede' ? (r.aggro - 0.45) * 0.3 : what === 'verbond' && L ? -L.v / 300 : 0);
  return 0.05 + Audience.awe(r) * 0.4 + q.w * q.r[r.race] * 0.34 + (r.fear || 0) / 100 * 0.36 + (threatSeen(r, pun) ? 0.24 : threatSeen(r) ? 0.12 : 0) - Math.min(0.5, (r.hollow || 0) * 0.15) - cost
    + (t('laf') ? 0.18 : 0) + (t('vroom') ? 0.1 : 0) + (t('vrede') ? 0.06 : 0) + (t('teer') ? 0.05 : 0) - (t('dapper') ? 0.16 : 0) - (t('twijfel') ? 0.12 : 0) - (t('wreed') ? 0.08 : 0) - (t('drift') ? 0.08 : 0) - (t('ambitie') ? 0.05 : 0);
}
/* the chance that a ruler bows after the blow has fallen */
function threatBow(r, k, q) { const t = (n, v) => has(k, n) ? v : 0, pride = t('dapper', 0.26) + t('wreed', 0.13) + t('ambitie', 0.11) + t('drift', 0.08) + t('twijfel', 0.05) - t('laf', 0.14) - t('teer', 0.06) - t('vrede', 0.05); return clamp(0.35 + threatFear(r, k, q.k, q.arg, q.pun) * 0.5 + (q.ok1 ? 0.07 : 0) - Math.min(0.42, pride) + ((q.hits || 1) - 1) * 0.2, 0.1, 0.96); }
const threatDice = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.3;
function threatEnd(q, how) { q.dicht = 1; q.af = how; q.eind = S.time; const L = S.threats; while (L.length > 24) L.splice(Math.max(0, L.findIndex(z => z.dicht)), 1); }
/* a whole city kneels: whoever is outside and awake near the hall */
function threatKneel(t, days) { let n = 0; for (const p of t.people) { if (n > 90) break; if (p.inside || p.army || p.trip || p.sick || p.act === A.SLEEP || dist2(p.x, p.y, t.x, t.y) > 420) continue; p.path = null; p.g = 'pray'; p.act = A.PRAY; p.t = 5 + rnd() * 5; p.dev = p.faith ? Math.min(100, p.dev + 14) : p.dev; n++; } return n; }

/* he gives in after all, some time later: do it and tell it */
function threatObey(q, r, k, why) {
  const c = S.tById.get(r.cap) || k, nm = `${jobName(k)} ${k.name}`; r.fear = clamp((r.fear || 0) + 8, 0, 100); threatEnd(q, 'buigt'); addLog('kroon', cap1(why(nm)), c.x, c.y, BIG(5), k.id); life(k, 'boog voor de toorn van de hemel'); if (c.people) threatKneel(c); return Audience.effect(r, k, q.k, q.arg);
}
/* the blow has fallen: what does the ruler do now? */
LATER.dreig = z => {
  const q = (S.threats || []).find(t => t.id === z.id); if (!q || q.dicht) return; const r = S.rById.get(q.r), k = r && r.alive !== false && S.pById.get(r.ruler); if (!r || !townsOf(r).length) { threatEnd(q, 'weg'); return; } if (!k) { later('dreig', 0.6, z.x, z.y, { id: q.id }); return; }
  const c = S.tById.get(r.cap) || k, na = PUNS[q.hk || q.pun].na, was = q.who !== k.id && q.naam;
  for (const o of S.realms) if (o !== r && o.alive !== false) { const L = relIf(o.id, r.id); if (L && L.known) o.fear = clamp((o.fear || 0) + 7, 0, 100); }          /* the neighbours hear about it */
  govInit(r); if (q.st === 'nee' || q.st === 'teken') { r.gov.unrest = Math.min(94, r.gov.unrest + 14); r.gov.scan = { n: 'de hemel straft ons om onze vorst', until: S.time + YEAR * 4 }; }
  if (was) { q.who = k.id; q.naam = k.name; if (rnd() < 0.86) { threatObey(q, r, k, nm => `${nm} zag hoe ${was} ten onder ging en doet wat de hemel vraagt`); return; } }
  /* on average seven out of ten bow after one blow on the capital, of the brave fewer than half; cruel and ambitious rulers are stubborn too, and every next blow helps */
  if (rnd() < threatBow(r, k, q)) { threatObey(q, r, k, nm => `Na ${na} valt ${nm} van ${rN(r)} op de knieën`); return; }
  addLog('kroon', r.race === RACE_ORC ? `${cap1(jobName(k))} ${k.name} staat op uit de as en brult naar de hemel` : r.race === RACE_GNOME ? `${cap1(jobName(k))} ${k.name} klopt het stof van zijn muts en schudt van nee`.replace('zijn', k.male ? 'zijn' : 'haar') : `${cap1(jobName(k))} ${k.name} van ${rN(r)} balt een vuist naar de hemel en geeft niet toe`, c.x, c.y, 2, k.id); life(k, 'trotseerde de hemel'); q.st = 'nee'; q.end = Math.max(q.end, S.time + YEAR * 0.8);
};
/* once a day: promises that are due, and threats that turn out to be empty */
DAILY.push(() => {
  for (const r of S.realms) { if (r.fear) r.fear *= 0.988; if (r.hollow && DN % 24 === 0) r.hollow = Math.max(0, r.hollow - 1); } if (S.strikes) while (S.strikes.length && S.time - S.strikes[0].t > YEAR * 20) S.strikes.shift();
  for (const q of S.threats || []) {
    if (q.dicht) continue; const r = S.rById.get(q.r); if (!r || r.alive === false || !townsOf(r).length) { threatEnd(q, 'weg'); continue; } if (S.time < q.end) continue; const k = S.pById.get(r.ruler), c = S.tById.get(r.cap); if (!k || !c) { q.end = S.time + DAY; continue; }
    if (q.st === 'tijd') { const x = threatFear(r, k, q.k, q.arg, q.pun); if (rnd() < clamp(0.34 + x * 0.72, 0.2, 0.95)) threatObey(q, r, k, nm => `Het jaar is om en ${nm} van ${rN(r)} houdt woord`); else { q.st = 'nee'; q.end = S.time + YEAR; addLog('kroon', `Het jaar is om, maar ${jobName(k)} ${k.name} van ${rN(r)} heeft niets gedaan`, c.x, c.y, BIG(4), k.id); } continue; }
    if (q.hits) { threatEnd(q, 'trots'); continue; } threatEnd(q, 'leeg'); r.hollow = Math.min(4, (r.hollow || 0) + 1); r.fear = (r.fear || 0) * 0.6; k.dev = Math.max(0, k.dev - 15);
    addLog('kroon', [`Er gebeurt niets. In ${rN(r)} maken ze grapjes over de boze hemel`, `Er gebeurt niets. In ${rN(r)} zingen ze over een wind die dacht dat hij een god was`, `Er gebeurt niets. In ${c.name} halen ze opgelucht adem, en dan de schouders op`, `Niks gebeurd! In ${c.name} doen ze Stem na, met een hoog piepstemmetje`, `Er gebeurt niets. In ${c.name} vieren ze dat met een rondje taart`][r.race], c.x, c.y, 2, k.id); life(k, 'hoorde een dreigement uit de hemel waar niets van kwam');
  }
});

Object.assign(Audience, {
  /* everything a god may demand of this ruler: [{k, arg, label}] */
  demands(id) { const seen = new Set(), o = []; for (const q of [{ k: 'kniel', arg: 0, label: 'Kniel voor mij' }, ...this.wishes(id).filter(q => q.k !== 'gave' && q.k !== 'ruil').sort((a, b) => b.w - a.w)]) { const key = q.k + q.arg; if (seen.has(key)) continue; seen.add(key); o.push({ k: q.k, arg: q.arg, label: q.label }); } return o; },
  /* what he can be threatened with: [{k, n, z}] */
  puns(id) { const r = S.rById.get(id); return r ? Object.keys(PUNS).filter(k => !PUNS[k].kan || PUNS[k].kan(r)).map(k => ({ k, n: PUNS[k].n, z: PUNS[k].z })) : []; },
  /* the sentence of the god */
  threatLine(label, pun) { return `${label}. ${PUNS[pun].z}.`; },
  /* the open threat of a realm, for the card: {text, days, tool, x, y, st} */
  threat(id) { const q = threatOf(id), r = S.rById.get(id); if (!q || !r) return null; const c = S.tById.get(r.cap) || { x: 0, y: 0 }, d = Math.max(0, (q.end - S.time) / DAY); return { text: q.label, pun: q.pun, n: PUNS[q.pun].n, tool: PUNS[q.pun].tool, st: q.st, days: d, x: c.x, y: c.y, zin: q.st === 'tijd' ? 'Je hebt een jaar bedenktijd gegeven.' : q.hits ? 'Je hebt gestraft. Nog geen gehoorzaamheid.' : 'Straf nu, of het was een leeg dreigement.' }; },
  /* decide at once: what does he say to this threat? {text, ok, effect, st: buigt | ruil | tijd | teken | lacht} */
  dreig(id, what, arg, pun) {
    const r = S.rById.get(id), k = this.ruler(r); if (!k) return { text: 'Er komt geen antwoord. De troon is leeg.', ok: false, effect: '', st: 'weg' }; const L = THREATSAY[r.race], hij = k.male ? 'Hij' : 'Zij', label = (this.demands(id).find(q => q.k === what && q.arg === arg) || { label: '' }).label, old = threatOf(id); S.gods++;
    if (old) { if (!old.hits && old.st !== 'tijd') r.hollow = Math.min(4, (r.hollow || 0) + 0.5); threatEnd(old, 'nieuw'); }        /* who keeps changing the threat is not taken seriously */
    const x = threatFear(r, k, what, arg, pun) + threatDice(), soft = ['feest', 'kniel', 'bouw', 'graan'].includes(what), q = { id: S.nid++, r: id, who: k.id, naam: k.name, k: what, arg, label, pun, t0: S.time, end: S.time + YEAR, st: '', hit: 0, hits: 0 }; let st = x > 0.6 ? 'buigt' : x > 0.46 ? (Math.random() < 0.45 && !soft ? 'ruil' : 'tijd') : x > 0.28 ? 'teken' : 'lacht';
    if (st === 'buigt') { k.dev = clamp(k.dev + 6, 0, 100); k.mood = Math.max(5, k.mood - 15); r.fear = clamp((r.fear || 0) + 6, 0, 100); const text = this.fill(pick2t(L.buigt), r, k, arg); life(k, 'boog voor een dreigement uit de hemel'); return { text, ok: true, effect: this.effect(r, k, what, arg), st }; }
    (S.threats || (S.threats = [])).push(q);
    if (st === 'ruil') { const z = pick2t(L.ruil.filter(z => z[0] !== what)); q.st = 'tijd'; q.ruil = z[0]; q.rl = z[2]; return { text: this.fill(z[1], r, k, arg), ok: false, effect: `${hij} biedt je iets anders aan.`, st }; }
    if (st === 'tijd') { q.st = 'tijd'; return { text: this.fill(pick2t(L.tijd), r, k, arg), ok: true, effect: `${hij} krijgt een jaar. Daarna weet je of het een belofte was.`, st }; }
    q.st = st === 'teken' ? 'teken' : 'nee'; k.dev = Math.max(0, k.dev - (st === 'lacht' ? 4 : 0)); return { text: this.fill(pick2t(L[st]), r, k, arg), ok: false, effect: st === 'teken' ? `${hij} wil het eerst zien. Je hebt een jaar.` : `${hij} gelooft je niet. Straf binnen een jaar, of het was een leeg dreigement.`, st };
  },
  async threaten(id, what, arg, pun) {
    if (typeof window !== 'undefined' && window.Sound && Sound.fx) Sound.fx('whisper', 0, 1); if (this.busy) return { text: '…', ok: false, effect: '' }; this.busy = true;
    try { await new Promise(q => setTimeout(q, 650 + Math.random() * 700)); return this.dreig(id, what, arg, pun); } finally { this.busy = false; }
  },
});
