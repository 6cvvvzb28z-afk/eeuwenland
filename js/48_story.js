'use strict';
/* The memory of the world: a census of everything alive, and its history told as a book in chapters.
   Nothing here is written by an AI: events are recognised one by one and told with sentence patterns. */

function census() {
  const race = [0, 0, 0, 0, 0], kinds = {}; for (const k of SPECK) kinds[k] = 0; for (const p of S.people) race[p.race]++; for (const a of S.animals) kinds[a.k] = (kinds[a.k] || 0) + 1;
  return { total: S.people.length + S.animals.length, people: S.people.length, animals: S.animals.length, race, kinds, towns: S.towns.length, realms: S.realms.length, faiths: S.faiths.length, born: S.born, dead: S.dead };
}

/* ---- important events are kept apart from the chronicle, which forgets small things ----
   one line: [time, icon, text, x, y, importance, who, race, 1 = a woman] */
const KEEP2 = { schip: 1, ziel: 1, toren: 1, kroon: 1, geloof: 1, vlag: 1, zwaard: 1, duif: 1, hart: 1, honger: 1, zegen: 1, ruine: 1, hand: 1, munt: 1, aar: 1, vuur: 1, ster: 1, boek: 1, huis: 1, golf: 1, zon: 1, schedel: 1, draak: 1, regen: 1, sneeuw: 1 };
/* small news that is kept as well: a village that bears a grudge against the capital, because it may explain a revolt years later (GRIEVE in 36_realm.js) */
const WROK2 = / (mort over |is boos over een oneerlijk vonnis|wacht al jaren op |voelt zich vergeten door |ruziet met .+ over de waterrechten$|vindt dat .+ weglokt$)/;
const _addLog0 = addLog;
addLog = function (k, text, x, y, imp = 2, who = 0) {
  _addLog0(k, text, x, y, imp, who); if (!S.annals) S.annals = [];
  if (imp >= 3 || (imp === 2 && KEEP2[k]) || (imp === 1 && k === 'ruzie' && WROK2.test(text))) { const p = who ? S.pById.get(who) : null; S.annals.push([Math.round(S.time), k, text, x | 0, y | 0, imp, who | 0, p ? p.race : -1, p && !p.male ? 1 : 0]); if (S.annals.length > 1600) { const i = S.annals.findIndex(a => a[5] < 3); S.annals.splice(i >= 0 ? i : 0, 1); } }
};

const storyTitle = () => `De kronieken van ${S.title || 'de wereld'}`;

const story = (() => {
  const TEL = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'], tel = n => TEL[n] || fmt(n), lijst = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1];
  const TITEL = /^(Koning|Koningin|Woudheer|Woudvrouwe|Bergkoning|Bergkoningin|Krijgsheer|Krijgsvrouwe|Oudste|Stamhoofd|Woudhoeder|Woudhoedster|Klanhoofd|Dorpsoudste|Raadsoudste|Consul|Eerste burger|Gildemeester|Gildemeesteres|Hogepriester|Hogepriesteres|Generaal|Pijlheer|Pijlvrouwe|Hamermeester|Hamermeesteres|Opperkrijgsheer|Opperkrijgsvrouwe|Opperkabouter|Profeet|Dorpshoofd|Prins|Prinses|Jonker|Jonkvrouw|Krijgszoon|Krijgsdochter)\b/;
  const VROUW = /^(koningin|woudvrouwe|bergkoningin|krijgsvrouwe|woudhoedster|gildemeesteres|hogepriesteres|pijlvrouwe|hamermeesteres|opperkrijgsvrouwe)\b/i, lc = s => TITEL.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  const SOORT = { schuur: 1, boerderij: 1, molen: 1, herberg: 1, smederij: 1, school: 1, markt: 1, haven: 1, mijn: 1, kazerne: 1, tempel: 1, kathedraal: 1 };
  /* what a war was about, as the end of "Het begon met ..." */
  const REDEN = { 'belediging aan het hof': 'een belediging aan het hof', grensincident: 'een vechtpartij aan de grens', 'gestolen vee': 'gestolen vee', 'gebroken belofte': 'een gebroken belofte', 'oude oorlogswonden': 'wonden van vroeger die nooit waren geheeld', 'oude afkeer tussen volken': 'een afkeer die ouder was dan hun dorpen', 'ander geloof': 'de vraag wiens god de ware was', grensgeschillen: 'een strook land die beide kanten opeisten', 'vorsten mogen elkaar niet': 'twee heersers die elkaar niet konden luchten', 'hemelse tweedracht': 'een tweedracht die uit de lucht kwam vallen', machtshonger: 'honger naar macht', 'de burgeroorlog': 'een rijk dat in tweeën brak', afscheiding: 'dorpen die hun eigen weg wilden gaan', 'de opstand neerslaan': 'een opstand die gebroken moest worden', opstand: 'een opstand', 'een teken uit de hemel': 'een teken uit de hemel', 'een stem in het hoofd van de vorst': 'een stem die alleen de heerser hoorde', 'verslagen leger': 'wraak voor een verslagen leger', oorlog: 'oude haat' };
  /* the time when a new age begins: first people to get there, and those who follow */
  const TIJD = { Bronstijd: ['leerde als eerste koper en tin tot brons smelten', 'het geheim van het brons'], IJzertijd: ['smeedde als eerste ijzer', 'het ijzer'], Middeleeuwen: ['bouwde als eerste hoog in steen, met torens en poorten', 'de kunst van torens en poorten'], 'Gouden Eeuw': ['werd zo rijk dat men sprak van een gouden eeuw', 'eenzelfde rijkdom'] };

  /* names of realms are compared without their article and told with it: "in de Horde Tandvlakte", "het Koninkrijk Eikendam" */
  const RIJKT = 'Heilig Rijk|Koninkrijk|Keizerrijk|Hertogdom|Graafschap|Rijk van|Bergrijk|Hof van|Republiek|Gildenstaat|Legerstaat|Vrije Staat|Dorpenbond|Raad van|Stam van|Kring van|Klan|Horde|Gemeenschap|Hoeve van|Kluis van', HETN = /^(Heilig|Koninkrijk|Keizerrijk|Hertogdom|Graafschap|Rijk|Bergrijk|Hof)/;
  const KAAL = new RegExp(`\\b(?:[Dd]e|[Hh]et) (?=(?:${RIJKT}) [A-Z])`, 'g'), RIJKN = new RegExp(`(\\b(?:[Dd]e|[Hh]et) )?\\b(${RIJKT})(?= [A-Z])`, 'g'), kaal = s => s.replace(KAAL, ''), lidw = s => s.replace(RIJKN, (q, art, n) => (art ? art.toLowerCase() : HETN.test(n) ? 'het ' : 'de ') + n), lid = s => lidw(s).replace(/(^|[.!?] )(het|de) (?=[A-Z])/g, (q, a, w) => a + cap1(w) + ' ');
  const laag = s => s.replace(/^(De|Het|Een) /, q => q.toLowerCase()), MV = /(Kinderen|Zusters|roepers|[Bb]roeders|Dienaren|Getuigen|Zaaiers|kijkers|Volgelingen|Lichten)\b/;     // faiths with a plural name
  /* what a ruler decides (POLSAY in 36_realm.js, effect() in 47_audience.js), told in the past tense */
  const BELEID = { 'laat het leger versterken': 'liet het leger versterken', 'zweert de oorlog af': 'zwoer de oorlog af', 'verhoogt de belasting': 'verhoogde de belasting', 'laat elk seizoen feest vieren': 'liet elk seizoen feest vieren', 'roept een groot feest uit': 'riep een groot feest uit', 'neemt de bossen in bescherming': 'nam de bossen in bescherming', 'laat het bos kappen': 'liet het bos kappen', 'wil grootse bouwwerken zien': 'wilde grootse bouwwerken zien', 'stuurt het volk naar school': 'stuurde het volk naar school', 'zoekt nieuw land voor het volk': 'zocht nieuw land voor het volk', 'laat de voorraadschuren vullen': 'liet de voorraadschuren vullen', 'laat de graanschuren vullen': 'liet de graanschuren vullen', 'opent de poorten voor handelaars': 'opende de poorten voor handelaars', 'sluit de grenzen': 'sloot de grenzen', 'duldt nog maar één geloof': 'duldde nog maar één geloof', 'geeft ieder zijn eigen geloof': 'gaf ieder zijn eigen geloof' };
  const split = s => { const i = s.indexOf(' '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };
  /* the long times (31_ages.js): in which one lay moment t ('' = no longer known), and did the player start it? */
  const tijdBij = t => { const L = S.ageLog; if (!L || !L.length) return 'gewoon'; let k = t < L[0][1] - 1 && L.length < 80 ? 'gewoon' : ''; for (const q of L) if (q[1] <= t + 1) k = q[0]; else break; return k; }, vanBoven = (t, k) => (S.ageLog || []).some(q => q[0] === k && q[2] && Math.abs(q[1] - t) < 1.5), KOUD = { winter: 1, nacht: 1 };
  const NDE = ['', 'eerste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde', 'zevende', 'achtste', 'negende', 'tiende', 'elfde', 'twaalfde'], nde = n => NDE[n] || n + 'e';
  /* a village's grudge against the capital c: [pattern, told as news, told as the reason of a revolt (p = the village, or '' when it is clear)] */
  const er = p => p ? 'in ' + p : 'er', WROK = [
    [/^mort over de karren graan die naar (.+) moeten$/, c => ['morde', `over de karren graan die naar ${c} moesten`], (c, p) => `Al jaren morde men ${er(p)} over de karren graan die naar ${c} moesten.`],
    [/^is boos over een oneerlijk vonnis van het hof$/, () => ['was', 'boos over een oneerlijk vonnis van het hof'], (c, p) => `Een oneerlijk vonnis van het hof was ${er(p)} nooit vergeten.`],
    [/^wacht al jaren op een beloofde weg$/, () => ['wachtte', 'al jaren op een beloofde weg'], (c, p) => `Op de beloofde weg had men ${er(p)} altijd vergeefs gewacht.`],
    [/^voelt zich vergeten door (.+)$/, c => ['voelde', `zich vergeten door ${c}`], (c, p) => `Men voelde zich ${er(p)} al jaren vergeten door ${c}.`],
    [/^ruziet met (.+) over de waterrechten$/, c => ['ruziede', `met ${c} over het water`], (c, p) => `De ruzie met ${c} over het water was ${er(p)} nooit bijgelegd.`],
    [/^mort over een verdwenen lading graan$/, () => ['morde', 'over een verdwenen lading graan'], (c, p) => `Een verdwenen lading graan was ${er(p)} nooit vergeten.`],
    [/^vindt dat (.+) te veel jongeren weglokt$/, c => ['verloor', `steeds meer jongeren aan ${c}`], (c, p) => p ? `Te veel jongeren uit ${p} waren naar ${c} vertrokken.` : `Te veel jongeren waren er naar ${c} vertrokken.`],
  ];
  /* 1 = a woman, 0 = a man, 2 = the title does not tell */
  const sekse = s => VROUW.test(s) ? 1 : /^(Koning|Woudheer|Bergkoning|Krijgsheer|Woudhoeder|Gildemeester|Hogepriester|Pijlheer|Hamermeester|Opperkrijgsheer)\b/.test(s) ? 0 : 2, zijn = f => f === 2 ? '' : f ? 'haar ' : 'zijn ';

  /* [pattern, kind, weight, (match, event, tools) => [who, verb, rest]]. The verb stands alone so that a time can go in front: "In het jaar 9 stichtte Yda ..."
     The first pattern that fits is used. New news in the simulation needs a line here: node test/story_lines.js shows what is missing. */
  const R = [
    [/^De eerste (\S+) betreden de wereld$/, 'komst', 9, m => ({ list: ['de eerste ' + m[1]], z: L => L.length > 1 ? [lijst(L), 'kwamen', 'het land binnen'] : [L[0], 'stonden', 'ineens tussen de bomen. Niemand wist waar ze vandaan kwamen, zijzelf ook niet'] })],
    // a new long time begins (AGE_NEWS in 31_ages.js); lt = which one. What a winter cost is added in vertel()
    [/^De eerste sneeuw blijft liggen\. De Lange Winter is begonnen$/, 'lang', 3.4, (m, e, t) => { const a = t.first('winter1'), g = vanBoven(e.t, 'winter'); return { lt: 'winter', w: a ? 8 : g ? 6 : 3.4, one: g ? ['de hemel', 'stuurde', 'de Lange Winter. De eerste sneeuw viel en bleef liggen'] : a ? ['de eerste sneeuw', 'bleef', 'liggen. De Lange Winter was begonnen, en niemand wist hoelang hij zou duren'] : t.turn('winter', [['de Lange Winter', 'kwam', 'terug. De ouden telden de zakken graan en zeiden niets'], ['de eerste sneeuw', 'bleef', 'weer liggen. Wie kon, haalde nog snel hout uit het bos'], ['de Lange Winter', 'klopte', 'opnieuw aan. Deze keer lagen de schuren voller'], ['de rivieren', 'vroren', 'dicht, en de Lange Winter was terug. Kinderen gleden over het ijs, hun ouders keken naar de voorraad'], ['de wind', 'draaide', 'naar het noorden. Een week later lag alles onder de sneeuw, en iedereen wist hoe het heette'], ['de Lange Winter', 'begon', 'weer. Er waren er nu genoeg die er een hadden overleefd om te weten wat te doen']]) }; }],
    [/^De zon komt niet meer op\. De Lange Nacht is begonnen$/, 'lang', 7, (m, e, t) => { const a = t.first('nacht1'), g = vanBoven(e.t, 'nacht'); return { lt: 'nacht', w: a ? 9 : 7, one: g ? ['de hemel', 'doofde', 'de zon. Zo begon de Lange Nacht'] : a ? ['de zon', 'kwam', 'niet meer op. Zo begon de Lange Nacht'] : t.turn('nacht', [['de zon', 'bleef', 'weer weg. Opnieuw was het de Lange Nacht'], ['het', 'werd', 'op een ochtend geen dag. De Lange Nacht was terug'], ['de zon', 'zakte', 'achter de bergen en kwam niet meer terug. In elk dorp gingen de fakkels aan'], ['de Lange Nacht', 'viel', 'opnieuw. Er waren kinderen die nog nooit het donker hadden gezien']]) }; }],
    [/^De zon keert terug en het ijs breekt\. De Dageraad is begonnen$/, 'lang', 2.4, (m, e, t) => ({ lt: 'dageraad', w: t.first('dageraad1') ? 4.5 : 2.4, one: vanBoven(e.t, 'dageraad') ? ['de hemel', 'liet', 'de zon terugkeren, en het ijs brak'] : t.turn('dageraad', [['de zon', 'keerde', 'terug en het ijs brak'], ['het ijs', 'kraakte', 'en liet los, en de zon kwam terug'], ['de eerste bloemen', 'staken', 'hun kop door de sneeuw. De zon was terug'], ['de zon', 'klom', 'weer boven de heuvels, en overal druppelden de daken']]) })],
    [/^De zon wil niet meer ondergaan\. De Lange Dag is begonnen$/, 'lang', 1.4, (m, e, t) => { const a = t.first('dag1'), g = vanBoven(e.t, 'dag'); return { lt: 'dag', w: a ? 4.5 : g ? 4 : 1.4, one: g ? ['de hemel', 'hield', 'de zon vast. De Lange Dag was begonnen, en alles groeide'] : ['de zon', 'wilde', 'niet meer ondergaan. De Lange Dag was begonnen, en alles groeide'] }; }],
    [/^De zon zakt weer achter de heuvels\. De Schemering is begonnen/, 'lang', 1.2, (m, e, t) => { const a = t.first('schemer1'), g = vanBoven(e.t, 'schemer'); return { lt: 'schemer', w: a ? 3 : g ? 3 : 1.2, one: g ? ['de hemel', 'liet', 'de zon weer zakken. De winter komt, zeiden de ouden'] : ['de zon', 'zakte', 'weer achter de heuvels. De winter komt, zeiden de ouden'] }; }],
    [/^De jaren krijgen weer hun gewone gang/, 'lang', 5, (m, e) => ({ lt: 'gewoon', one: vanBoven(e.t, 'gewoon') ? ['de hemel', 'gaf', 'de jaren hun gewone gang terug: lente, zomer, herfst en winter'] : ['de jaren', 'kregen', 'weer hun gewone gang: lente, zomer, herfst en winter'] })],
    [/^(.+) is gesticht door (.+)$/, 'stad', 3, (m, e, t) => ({ list: [m[1]], one: STICHT[e.race] ? t.v(STICHT[e.race](m[2], m[1], e.f)) : [m[2], 'stichtte', m[1]], z: L => L.length === 2 ? [lijst(L), 'verrezen', 'aan de rand van het bekende land'] : ['er', 'kwamen', `${tel(L.length)} dorpen bij: ${lijst(L)}`] })],
    [/^(.+) betreedt de (Bronstijd|IJzertijd|Middeleeuwen|Gouden Eeuw)(?:, als eerste.*)?$/, 'tijd', 3, (m, e, t) => t.first('t' + m[2]) ? { w: 6, one: [m[1], ...split((TIJD[m[2]] || [`betrad als eerste de ${m[2]}`])[0])] } : { kind: 'tijd' + m[2], list: [m[1]], z: L => [L.length > 1 ? lijst(L) : 'ook ' + L[0], L.length > 1 ? 'volgden' : 'kende', L.length > 1 ? 'snel en kenden nu ook ' + (TIJD[m[2]] || ['', 'het'])[1] : 'nu ' + (TIJD[m[2]] || ['', 'het'])[1]] }],
    [/^(.+) verklaart de oorlog aan (.+)\. Reden: (.+)$/, 'oorlog', 8, m => ({ a: m[1], b: m[2], why: m[3] })],
    [/^(.+) schiet bondgenoot (.+) te hulp$/, 'hulp', 1, m => ({ a: m[1], b: m[2], one: [m[1], 'schoot', `bondgenoot ${m[2]} te hulp`] })],
    [/^Een leger van (\d+) uit (.+) trekt op tegen (.+)$/, 'leger', 1, m => ({ n: +m[1], from: m[2], to: m[3], one: [`een leger van ${m[1]} krijgers uit ${m[2]}`, 'trok', `op tegen ${m[3]}`] })],
    [/^(.+) leidt de eerste (.+) op$/, 'troep', 1.2, m => ({ one: [m[1], 'leidde', `de eerste ${m[2]} op`] })],
    [/^(.+) valt (.+) aan$/, 'aanval', 1.5, m => ({ a: m[1], to: m[2], one: [m[1], 'viel', m[2] + ' aan'] })],
    [/^(.+) verovert (.+?)(?: op (.+))?$/, 'verover', 5, m => ({ a: m[1], to: m[2], b: m[3] || '', one: [m[1], 'veroverde', m[2] + (m[3] ? ' op ' + m[3] : '')] })],
    [/^Het leger van (.+) slaat op de vlucht$/, 'vlucht', 0.5, m => ({ a: m[1], one: [`het leger van ${m[1]}`, 'sloeg', 'op de vlucht'] })],
    [/^Vrede: (.+) wint de oorlog van (.+) \((\d+) gevallenen\)$/, 'einde', 3, m => ({ a: m[1], b: m[2], n: +m[3], win: m[1], one: [m[1], 'won', `de oorlog van ${m[2]}`] })],
    [/^(.+) en (.+) sluiten vrede \((\d+) gevallenen\)$/, 'einde', 3, m => ({ a: m[1], b: m[2], n: +m[3], one: [`${m[1]} en ${m[2]}`, 'sloten', 'vrede'] })],
    [/^Vrede: (.+) wint de (.+) van (.+), na (\d+) jaar en (\d+) gevallenen$/, 'einde', 3, m => ({ a: m[1], b: m[3], n: +m[5], win: m[1], one: [m[1], 'won', `de ${m[2]} van ${m[3]}`] })],
    [/^(.+) en (.+) sluiten vrede na (\d+) jaar strijd en (\d+) gevallenen(?:\. (.+) betaalt voortaan schatting)?$/, 'einde', 3, m => ({ a: m[1], b: m[2], n: +m[4], cijns: m[5] || '', one: [`${m[1]} en ${m[2]}`, 'sloten', 'vrede'] })],
    [/^(?:Bij (.+)|Op de open vlakte) staan de legers van (.+) en (.+) tegenover elkaar$/, 'slagorde', 0.4, m => ({ a: m[2], b: m[3], one: [`de legers van ${m[2]} en ${m[3]}`, 'stonden', `${m[1] ? 'bij ' + m[1] : 'op de open vlakte'} tegenover elkaar`] })],
    [/^De ((?:\S+ )?Slag (?:bij|op) .+): (.+) verslaat (.+)\. (?:(\d+) krijgers keren niet terug|(Eén) krijger keert niet terug|Er valt geen enkele dode)$/, 'slag', 4, m => { const n = m[5] ? 1 : +(m[4] || 0); return { a: m[2], b: m[3], n, slag: m[1], w: 3 + Math.min(2.5, n / 8), one: [m[2], 'versloeg', `${m[3]} in de ${m[1]}. ${n > 1 ? `${cap1(tel(n))} krijgers kwamen niet thuis` : n ? 'Eén krijger kwam niet thuis' : 'Iedereen kwam weer thuis'}`] }; }],
    [/^Midden in de (.+) (valt er licht uit de hemel op|treft de hemel) de krijgers van (.+)$/, 'slagteken', 2.6, m => ({ a: m[3], one: m[2][0] === 'v' ? ['er', 'viel', `midden in de ${m[1]} licht uit de hemel op de krijgers van ${m[3]}`] : ['de hemel', 'trof', `midden in de ${m[1]} de krijgers van ${m[3]}`] })],
    [/^In het kamp voor (.+) breekt ziekte uit$/, 'beleg', 1.6, m => ({ to: m[1], zin: `In het kamp voor ${m[1]} brak ziekte uit.`, one: ['in het kamp voor ' + m[1], 'brak', 'ziekte uit'] })],
    [/^(Een stormram beukt een gat in de muur|Stenen uit de katapult slaan een gat in de muur) van (.+)$/, 'beleg', 1.8, m => { const ram = m[1][0] === 'E', z = ram ? ['een stormram', 'beukte', `een gat in de muur van ${m[2]}`] : ['stenen uit de katapult', 'sloegen', `een gat in de muur van ${m[2]}`]; return { to: m[2], zin: cap1(z.join(' ')) + '.', one: z }; }],
    [/^Een (.+) beukt (de poort|een gat in de muur) van (.+?)( open)?$/, 'beleg', 1.9, m => { const z = ['een ' + m[1], 'beukte', `${m[2]} van ${m[3]}${m[4] || ''}`]; return { to: m[3], zin: cap1(z.join(' ')) + '.', one: z }; }],
    [/^Een (.+) schiet een gat in de muur van (.+)$/, 'beleg', 1.9, m => { const z = ['een ' + m[1], 'schoot', `een gat in de muur van ${m[2]}`]; return { to: m[2], zin: cap1(z.join(' ')) + '.', one: z }; }],
    [/^Een (.+) staat tegen de muur van (.+)$/, 'beleg', 1.5, m => { const z = ['een ' + m[1], 'stond', `tegen de muur van ${m[2]}`]; return { to: m[2], zin: cap1(z.join(' ')) + '.', one: z }; }],
    [/^Over de brug van een (.+) springen (\S+) op de muur van (.+)$/, 'beleg', 2.3, m => { const z = ['over de brug van een ' + m[1], 'sprongen', `${m[2]} op de muur van ${m[3]}`]; return { to: m[3], zin: cap1(z.join(' ')) + '.', one: z }; }],
    [/^Onder de muur van (.+) is gegraven: een stuk stort in$/, 'beleg', 1.8, m => ({ to: m[1], zin: `Gravers haalden de muur van ${m[1]} van onderen neer.`, one: ['gravers', 'haalden', `de muur van ${m[1]} van onderen neer`] })],
    [/^(.+) slaat de bestorming af$/, 'beleg', 2, m => ({ to: m[1], zin: `${m[1]} sloeg een bestorming af.`, one: [m[1], 'sloeg', 'een bestorming af'] })],
    [/^(.+) breekt het beleg van (.+) op\. (.+)$/, 'beleg', 2, m => { const w = { 'Het eten is op': 'omdat het eten op was', 'Thuis is er gevaar': 'omdat er thuis gevaar was', 'De winter is te koud': 'omdat de winter te koud was', 'De helft van het kamp is ziek': 'omdat het halve kamp ziek was', 'De soldaten willen naar huis': 'omdat de soldaten naar huis wilden', 'Ze zagen een teken aan de hemel': 'na een teken aan de hemel' }[m[3]] || ''; return { a: m[1], to: m[2], zin: `${m[1]} brak het beleg van ${m[2]} op, ${w}.`, one: [m[1], 'brak', `het beleg van ${m[2]} op, ${w}`] }; }],
    [/^In (.+) brandt de hele nacht licht en zingen ze op de muur$/, 'beleg', 1.7, m => ({ to: m[1], zin: `In ${m[1]} brandde de hele nacht licht en zongen ze op de muur.`, one: ['in ' + m[1], 'brandde', 'de hele nacht licht, en ze zongen op de muur'] })],
    [/^Uit het donker rond (.+) komen pijlen, en niemand ziet een elf$/, 'beleg', 1.7, m => ({ to: m[1], zin: `Uit het donker rond ${m[1]} kwamen pijlen, en niemand zag een elf.`, one: ['uit het donker rond ' + m[1], 'kwamen', 'pijlen, en niemand zag een elf'] })],
    [/^Dwergen halen 's nachts eten naar (.+) door een oude mijngang$/, 'beleg', 1.7, m => ({ to: m[1], zin: `De dwergen haalden 's nachts eten naar ${m[1]} door een oude mijngang.`, one: ['dwergen', 'haalden', `'s nachts eten naar ${m[1]} door een oude mijngang`] })],
    [/^Op de muur van (.+) slaan orks de hele nacht op hun trommels$/, 'beleg', 1.7, m => ({ to: m[1], zin: `Op de muur van ${m[1]} sloegen orks de hele nacht op hun trommels.`, one: ['op de muur van ' + m[1], 'sloegen', 'orks de hele nacht op hun trommels'] })],
    [/^Kabouters sluipen 's nachts het kamp voor (.+) in en stelen de soep$/, 'beleg', 1.9, m => ({ to: m[1], zin: `Kabouters slopen 's nachts het kamp voor ${m[1]} in en stalen de soep.`, one: ['kabouters', 'slopen', `'s nachts het kamp voor ${m[1]} in en stalen de soep`] })],
    [/^De wacht van (.+) betrapt (.+) 's nachts met een boodschap voor de vijand$/, 'beleg', 2, m => ({ to: m[1], zin: `De wacht van ${m[1]} betrapte ${m[2]} 's nachts met een boodschap voor de vijand.`, one: ['de wacht van ' + m[1], 'betrapte', `${m[2]} 's nachts met een boodschap voor de vijand`] })],
    [/^Verraad: (.+) wijst de vijand 's nachts een sluipweg (.+) in$/, 'beleg', 4, m => ({ to: m[2], zin: `Op een nacht wees ${m[1]} de vijand een sluipweg ${m[2]} in.`, one: [m[1], 'wees', `de vijand op een nacht een sluipweg ${m[2]} in`] })],
    [/^Verraad: (.+) opent 's nachts de poort van (.+) voor de vijand$/, 'beleg', 4, m => ({ to: m[2], zin: `Op een nacht opende ${m[1]} de poort van ${m[2]} voor de vijand.`, one: [m[1], 'opende', `op een nacht de poort van ${m[2]} voor de vijand`] })],
    [/^Opstand in het belegerde (.+): de mensen jagen (.+) weg en openen de poort$/, 'beleg', 4.5, m => ({ to: m[1], zin: `De hongerige mensen van ${m[1]} joegen ${m[2]} weg en openden zelf de poort.`, one: ['de hongerige mensen van ' + m[1], 'joegen', `${m[2]} weg en openden zelf de poort`] })],
    [/^Opstand in het belegerde (.+): (.+) jaagt (.+) van de troon en sluit vrede$/, 'beleg', 5, m => ({ to: m[1], zin: `In het belegerde ${m[1]} joeg ${m[2]} ${m[3]} van de troon, en sloot vrede.`, one: ['in het belegerde ' + m[1], 'joeg', `${m[2]} ${m[3]} van de troon, en sloot vrede`] })],
    [/^(.+) hijst de witte vlag en krijgt een nieuwe heer$/, 'beleg', 2.6, m => ({ to: m[1], zin: `${m[1]} hees de witte vlag en kreeg een nieuwe heer.`, one: [m[1], 'hees', 'de witte vlag en kreeg een nieuwe heer'] })],
    [/^(.+) koopt de vijand af met (\d+) goud$/, 'beleg', 2.4, m => ({ to: m[1], zin: `${m[1]} kocht de vijand af met ${tel(+m[2])} goud.`, one: [m[1], 'kocht', `de vijand af met ${tel(+m[2])} goud`] })],
    [/^(.+) geeft (.+) als gijzelaar mee naar (.+)\. Het beleg is voorbij$/, 'beleg', 3, m => ({ to: m[1], zin: `${m[1]} gaf ${m[2]} als gijzelaar mee naar ${m[3]}, en werd met rust gelaten.`, one: [m[1], 'gaf', `${m[2]} als gijzelaar mee naar ${m[3]}, en werd met rust gelaten`] })],
    [/^(.+) doet de schuren open\. De vijand neemt mee wat hij dragen kan en trekt weg$/, 'beleg', 2.2, m => ({ to: m[1], zin: `${m[1]} deed de schuren open. De vijand nam mee wat hij dragen kon en trok weg.`, one: [m[1], 'deed', 'de schuren open. De vijand nam mee wat hij dragen kon en trok weg'] })],
    [/^De poort van (.+) gaat open: (\d+) verdedigers doen een uitval$/, 'beleg', 1.8, m => ({ to: m[1], zin: `Uit ${m[1]} kwamen ${tel(+m[2])} verdedigers naar buiten om zelf aan te vallen.`, one: ['uit ' + m[1], 'kwamen', `${tel(+m[2])} verdedigers naar buiten om zelf aan te vallen`] })],
    [/^Licht uit de hemel valt op het (kamp voor|belegerde) (.+?)(?:\. De mensen vatten moed)?$/, 'beleg', 2.8, m => ({ to: m[2], zin: `Licht uit de hemel viel op het ${m[1]} ${m[2]}.`, one: ['licht uit de hemel', 'viel', `op het ${m[1]} ${m[2]}`] })],
    [/^De hemel (treft het kamp voor|treft het belegerde|slaat een gat in de muur van) (.+)$/, 'beleg', 2.8, m => { const k = m[1][0] === 's' ? 'sloeg een gat in de muur van' : m[1].replace('treft', 'trof'); return { to: m[2], zin: `De hemel ${k} ${m[2]}.`, one: ['de hemel', k.split(' ')[0], `${k.split(' ').slice(1).join(' ')} ${m[2]}`] }; }],
    [/^(.+) spaart de mensen van (.+): wie blijft, houdt huis en land$/, 'lot', 2.1, m => ({ to: m[2], zin: `${cap1(m[1])} spaarde de mensen van ${m[2]}: wie bleef, hield huis en land.`, one: [m[1], 'spaarde', `de mensen van ${m[2]}: wie bleef, hield huis en land`] })],
    [/^Soldaten plunderen (.+?)(?:\. (\d+) mensen vluchten (naar .+|de wildernis in))?$/, 'lot', 2.3, m => { const z = m[2] ? `. ${cap1(tel(+m[2]))} mensen vluchtten ${m[3]}` : ''; return { to: m[1], zin: `Soldaten plunderden ${m[1]}${z}.`, one: ['soldaten', 'plunderden', m[1] + z] }; }],
    [/^(.+) steekt (.+) in brand\. (\d+) mensen vluchten (naar .+|de wildernis in)$/, 'lot', 4.6, m => ({ to: m[2], zin: `${cap1(m[1])} stak ${m[2]} in brand. ${cap1(tel(+m[3]))} mensen vluchtten ${m[4]}.`, one: [m[1], 'stak', `${m[2]} in brand. ${cap1(tel(+m[3]))} mensen vluchtten ${m[4]}`] })],
    [/^In de tempel van (.+) klinkt voortaan de naam van (.+)$/, 'lot', 1.5, m => ({ to: m[1], zin: `In de tempel van ${m[1]} klonk voortaan de naam van ${m[2]}.`, one: ['in de tempel van ' + m[1], 'klonk', 'voortaan de naam van ' + m[2]] })],
    [/^In (.+) zingen ze op het plein: ze horen weer bij (.+)$/, 'thuis', 2.6, m => ({ one: ['in ' + m[1], 'zongen', `ze op het plein: ze hoorden weer bij ${m[2]}`] })],
    [/^Uit (.+) trekken mensen naar de resten van (.+)\. Ze bouwen het weer op$/, 'thuis', 2.4, m => ({ one: ['uit ' + m[1], 'trokken', `mensen naar de resten van ${m[2]}, om het weer op te bouwen`] })],
    [/^(\S+) uit (.+) zoeken een plek tussen de resten van (.+)$/, 'thuis', 2, m => ({ one: [`${m[1].toLowerCase()} uit ${m[2]}`, 'zochten', `een plek tussen de resten van ${m[3]}`] })],
    [/^Op de (as|resten) van (.+) bouwen (\S+) hun eigen dorp: (.+)$/, 'thuis', 2.8, m => ({ one: [`op de ${m[1]} van ${m[2]}`, 'bouwden', `${m[3]} hun eigen dorp: ${m[4]}`] })],
    [/^Gezinnen uit (.+) trekken in de lege huizen van (.+)$/, 'thuis', 1.7, m => ({ one: ['gezinnen uit ' + m[1], 'trokken', `in de lege huizen van ${m[2]}`] })],
    [/^(.+) bouwt zijn raadhuis weer op zijn eigen manier$/, 'thuis', 1.5, m => ({ one: [m[1], 'bouwde', 'zijn raadhuis weer op zijn eigen manier'] })],
    [/^Het raadhuis van (.+) wordt verbouwd zoals de (\S+) het willen$/, 'thuis', 1.5, m => ({ one: ['het raadhuis van ' + m[1], 'werd', `verbouwd zoals de ${m[2]} het wilden`] })],
    [/^(.+) is nu een (stad|dorp) van de (\S+)\. (?:Er staan nog (\d+) huizen van de (\S+)|Van de (\S+) blijven alleen de verhalen)$/, 'thuis', 3.4, m => ({ one: [m[1], 'werd', `een ${m[2]} van de ${m[3]}. ${m[4] ? `Er stonden nog ${tel(+m[4])} huizen van de ${m[5]}` : `Van de ${m[6]} bleven alleen de verhalen`}`] })],
    [/^(.+) geeft (.+) terug aan (.+)$/, 'thuis', 3.4, m => ({ one: [m[1], 'gaf', `${m[2]} terug aan ${m[3]}`] })],
    [/^(.+) belooft verslagen steden te sparen$/, 'thuis', 1.8, m => ({ one: [m[1], 'beloofde', 'verslagen steden te sparen'] })],
    [/^(.+) belegert (.+)$/, 'aanval', 1.5, m => ({ a: m[1], to: m[2], one: [m[1], 'belegerde', m[2]] })],
    [/^(.+) houdt stand: het leger van (.+) slaat op de vlucht$/, 'vlucht', 1.6, m => ({ a: m[2], to: m[1], one: [m[1], 'hield', `stand, en het leger van ${m[2]} sloeg op de vlucht`] })],
    [/^(.+) onderwerpt zich aan (.+) en betaalt voortaan schatting$/, 'buig', 5, m => ({ one: [m[1], 'boog', `voor ${m[2]} en betaalde voortaan schatting`] })],
    [/^(Orks|Een bende) uit (.+) plunder(?:en|t) (.+)$/, 'roof', 1.5, m => ({ one: [`${m[1].charAt(0).toLowerCase() + m[1].slice(1)} uit ${m[2]}`, m[1] === 'Orks' ? 'plunderden' : 'plunderde', m[3]] })],
    [/^Elfen uit (.+) verjagen de houthakkers van (.+): het woud is geen brandhout$/, 'roof', 1.8, m => ({ one: [`elfen uit ${m[1]}`, 'verjoegen', `de houthakkers van ${m[2]}. Het woud was geen brandhout, vonden ze`] })],
    [/^De hemel dwingt (.+) en (.+) tot vrede$/, 'einde', 6, m => ({ a: m[1], b: m[2], sky: 1, one: ['de hemel', 'dwong', `${m[1]} en ${m[2]} tot vrede`] })],
    [/^(.+) is niet meer \((\d+) jaar oud geworden\)$/, 'val', 7, m => ({ a: m[1], one: +m[2] > 60 ? [m[1], 'hield', `na ${m[2]} jaar op te bestaan. Wat bleef, waren verhalen en een paar stenen`] : [m[1], 'verdween', `van de kaart, nog maar ${tel(+m[2])} jaar oud`] })],
    // small news of the first years: the very first of its kind in a world is worth a line in the book, later ones only when little else happened
    [/^Het eerste dak van (.+) staat\. (.+) sloeg de laatste spijker$/, 'begin', 0.7, (m, e, t) => ({ w: t.first('dak') ? 2.8 : 0.7, one: t.turn('dak', [[m[2], 'sloeg', `de laatste spijker in het eerste dak van ${m[1]}`], [`het eerste dak van ${m[1]}`, 'stond', 'overeind. Die nacht sliep niemand meer in de regen']]) })],
    [/^Het eerste kind van (.+) is geboren: (.+), (dochter|zoon) van (.+) en (.+)$/, 'begin', 1, (m, e, t) => ({ w: t.first('kind') ? 3.2 : 1, one: t.turn('kind', [[m[2], 'werd', `geboren, het eerste kind van ${m[1]}`], [`${m[4]} en ${m[5]}`, 'kregen', `een ${m[3]}, ${m[2]}. Het was het eerste kind van ${m[1]}`]]) })],
    [/^De eerste oogst van (.+) is binnen$/, 'begin', 0.7, (m, e, t) => ({ w: t.first('oogst') ? 2.6 : 0.7, one: t.turn('oogst', [[m[1], 'haalde', 'zijn eerste oogst binnen'], [`de eerste oogst van ${m[1]}`, 'was', 'klein, maar hij was van henzelf']]) })],
    [/^Bruiloft in (.+): (.+) en (.+) trouwen, en iedereen danst$/, 'begin', 0.9, m => ({ one: [`${m[2]} en ${m[3]}`, 'trouwden', `in ${m[1]}, en iedereen danste`] })],
    [/^(.+) is van de kaart geveegd\. (\d+) overlevenden trekken weg$/, 'geveegd', 4.6, (m, e, t) => ({ one: t.v([[m[1], 'werd', `van de kaart geveegd. ${cap1(tel(+m[2]))} mensen kwamen er levend uit en trokken weg met wat ze konden dragen`], [m[1], 'bestond', `niet meer. De ${tel(+m[2])} overlevenden keken nog één keer om en gingen op weg`]]) })],
    [/^De overlevenden van (.+) stichten (.+)$/, 'herrijzen', 4.2, (m, e, t) => ({ one: t.v([['de overlevenden van ' + m[1], 'begonnen', `opnieuw. Hun nieuwe dorp noemden ze ${m[2]}`], ['de overlevenden van ' + m[1], 'stichtten', `${m[2]}, met de oude naam erin zodat niemand het zou vergeten`]]) })],
    [/^(.+) is verlaten$/, 'leeg', 2.6, (m, e, t) => ({ list: [m[1]], one: t.v([[m[1], 'liep', 'leeg. Het gras groeide er weer over de drempels'], [m[1], 'werd', 'verlaten. De wind had er voortaan het rijk alleen']]), z: L => [lijst(L), 'liepen', 'leeg'] })],
    [/^De laatste bewoners van (.+) trekken naar (.+)$/, 'leeg', 2.4, m => ({ list: [m[1]], one: ['de laatste bewoners van ' + m[1], 'trokken', `naar ${m[2]}. Achter hen viel de deur in het slot`], z: L => [lijst(L), 'liepen', 'leeg'] })],
    [/^(.+) is ontstaan$/, 'rijk', 2, m => ({ one: [m[1], 'ontstond', ''] })],
    [/^Profeet (.+?) (stierf|bezweek|sneuvelde|werd|kwam|verdween|verdronk|verloor)(.*) op (\d+)-jarige leeftijd$/, 'dood', 3.2, m => ({ who: m[1], one: ['profeet ' + m[1], ...dood(m[2] + m[3], +m[4])] })],
    [/^(.+?) van (.+) (stierf|bezweek|sneuvelde|werd|kwam|verdween|verdronk|verloor)\b(.*) \((\d+) jaar\)$/, 'dood', 2.4, m => ({ who: m[1], r: m[2], w: /ouderdom/.test(m[4]) ? 2.2 : 3.4, f: sekse(m[1]), one: [`${lc(m[1])} van ${m[2]}`, ...dood(m[3] + m[4], +m[5])] })],
    [new RegExp(`^(.+?) van ((?:${RIJKT}) .+?) (stierf|bezweek|sneuvelde|werd|kwam|verdween|verdronk|verloor)\\b(.*?)(?: na (\\d+) jaar aan de macht)?$`), 'dood', 2.2, (m, e, t) => { const y = +m[5] || 0, oud = /ouderdom/.test(m[4]), na = y ? `na ${y} jaar aan de macht` : ''; return { who: m[1], r: m[2], w: (oud ? 2 : 3.4) + Math.min(1.6, y / 28), f: sekse(m[1]), one: [`${lc(m[1])} van ${m[2]}`, ...(oud ? t.v([['stierf', na || 'oud en moe'], ['sloot', 'voorgoed de ogen' + (na && ', ' + na)], ['overleed', y ? `na een bewind van ${y} jaar` : 'vredig in bed'], ['blies', 'de laatste adem uit' + (na && ', ' + na)], ['stierf', 'oud en moe' + (y ? `, na een bewind van ${y} jaar` : '')]]) : [m[3], m[4].trim() + (na && (m[4].trim() ? ', ' : '') + na)])] }; }],
    [/^(.+), (\S+) van (\S+), is de nieuwe (.+) van (.+)$/, 'kroon', 1.4, m => ({ r: m[5], na: f => cap1(`${zijn(f)}${m[2]} ${m[1]} nam de macht over.`), one: [m[1], 'volgde', `${m[3]} op als ${m[4]} van ${m[5]}`] })],
    // who comes next, and the struggle for the throne (49_troon.js)
    [/^De oudsten van (.+) kiezen (.+), de wijste van (.+), tot (.+)$/, 'kroon', 1.8, m => ({ r: m[1], na: () => `De oudsten kozen de wijste van de familie: ${m[2]}.`, one: [`de oudsten van ${m[1]}`, 'kozen', `${m[2]} tot ${m[4]}, de wijste van de familie`] })],
    [/^(.+) legt een meesterstuk op tafel waar niemand iets op te zeggen heeft, en wordt (.+) van (.+)$/, 'kroon', 2, m => ({ r: m[3], na: () => `${m[1]} maakte het mooiste meesterstuk, en kreeg de troon.`, one: [m[1], 'maakte', `het mooiste meesterstuk en werd ${m[2]} van ${m[3]}`] })],
    [/^(.+) blijft als laatste overeind in de kring en wordt (.+) van (.+)$/, 'kroon', 2.2, m => ({ r: m[3], na: () => `De kinderen vochten erom in de kring. ${m[1]} bleef staan.`, one: [m[1], 'bleef', `als laatste overeind in de kring en werd ${m[2]} van ${m[3]}`] })],
    [/^Uit de muts komt de naam van (.+)\. Iedereen klapt: dat is de nieuwe (.+) van (.+)$/, 'kroon', 2, m => ({ r: m[3], na: () => `Alle namen gingen in een muts, en die van ${m[1]} kwam eruit. Niemand klaagde.`, one: ['de naam van ' + m[1], 'kwam', `uit de muts, en zo kreeg ${m[3]} een nieuwe ${m[2]}`] })],
    [/^(.+) is er niet meer\. In (.+) zitten de oudsten bij elkaar: wie is de wijste van (.+)\?$/, 'rest', 1, m => ({ one: [`de oudsten in ${m[2]}`, 'zochten', 'de wijste van de familie'] })],
    [/^(.+) willen (?:allebei|alle drie) de troon van (.+)\. Wie het mooiste meesterstuk maakt, krijgt hem$/, 'rest', 1, m => ({ one: [m[1], 'maakten', `een meesterstuk, want ze wilden allemaal de troon van ${m[2]}`] })],
    [/^(.+) is dood, en (.+) (?:stappen|stapt) de kring van (.+) in\. Wie blijft staan, krijgt (.+)$/, 'rest', 1, m => ({ one: [m[2], 'vochten', `in de kring van ${m[3]} om ${m[4]}`] })],
    [/^In (.+) gaan alle namen van (.+) in een grote muts\. Wie eruit komt, krijgt de kroon$/, 'rest', 1, m => ({ one: ['alle namen', 'gingen', `in ${m[1]} in een grote muts`] })],
    [/^(.+) is pas (.+) en draagt de kroon van (.+)\. (.+) regeert zolang$/, 'kroon', 2.4, m => ({ r: m[3], na: () => `De nieuwe vorst, ${m[1]}, was pas ${m[2]}. ${m[4]} regeerde zolang.`, one: [m[1], 'kreeg', `de kroon van ${m[3]}, pas ${m[2]}. ${m[4]} regeerde zolang`] })],
    [/^(.+) regeert voortaan voor (.+), die nog te jong is voor de troon van (.+)$/, 'rest', 1.2, m => ({ one: [m[1], 'regeerde', `voortaan voor ${m[2]}, die nog te jong was`] })],
    [/^Het kind op de troon van (.+) leeft niet meer\. Regent (.+) houdt de kroon$/, 'kroon', 2.6, m => ({ one: ['het kind op de troon van ' + m[1], 'stierf', `en regent ${m[2]} hield de kroon`] })],
    [/^(.+) is groot\. (?:Regent (.+) geeft de kroon terug, en )?(.+) is nu echt (.+) van (.+)$/, 'kroon', 1.8, m => ({ one: [m[1], 'was', `groot geworden${m[2] ? `, en regent ${m[2]} gaf de kroon terug` : ' en regeerde nu zelf'}`] })],
    [/^In (.+) is niemand van het oude huis meer over\. (.+) uit (.+), krijgt de kroon$/, 'kroon', 3, m => ({ one: [`${m[2]} uit ${m[3]}`, 'kreeg', `de kroon van ${m[1]}, want van het oude huis was niemand meer over`] })],
    [/^(.+), eist vanuit (.+) de troon van (.+?)\. (.+)\. De steden moeten kiezen$/, 'troon', 4, m => ({ one: [m[1], 'eiste', `vanuit ${m[2]} de troon van ${m[3]}, en de steden moesten kiezen`] })],
    [/^(.+), wil de troon van (.+?) ook\. (.+)$/, 'troon', 2.4, m => ({ one: [m[1], 'wilde', `de troon van ${m[2]} ook`] })],
    [/^Licht uit de hemel valt op (.+)\. (?:.+ nu ook voor .+|Niemand twijfelt nu nog aan .+)$/, 'hemel', 5, m => ({ one: ['licht uit de hemel', 'viel', `op ${m[1]}, en toen wisten veel steden het zeker`] })],
    [/^De hemel treft (.+)\. (?:.+ over naar (.+)|Dat zien ze in heel (.+))$/, 'hemel', 5, m => ({ one: ['de hemel', 'trof', `${m[1]}, midden in de strijd om de troon`] })],
    [/^(.+) leeft niet meer\. (.+) heeft de troon van (.+) nu voor zich alleen$/, 'troon', 2.4, m => ({ one: [m[1], 'stierf', `en ${m[2]} had de troon van ${m[3]} voor zich alleen`] })],
    [/^(.+) is er niet meer\. (.+) trekt (.+) binnen en krijgt (.+)$/, 'troon', 4, m => ({ one: [m[2], 'trok', `${m[3]} binnen en kreeg ${m[4]}, want ${m[1]} was er niet meer`] })],
    [/^(.+) eet iets verkeerds en staat niet meer op\. In (.+) fluisteren ze de naam van (.+)$/, 'troon', 5, m => ({ one: [m[1], 'at', `iets verkeerds en stond niet meer op. In ${m[2]} fluisterden ze de naam van ${m[3]}`] })],
    [/^(Bijna alle steden kiezen|.+ kiest) voor (.+)\. (.+) legt de kroon(?: van (.+))? neer$/, 'troon', 4, m => ({ one: [m[3], 'legde', `de kroon${m[4] ? ' van ' + m[4] : ''} neer. ${m[2]} had de steden achter zich`] })],
    [/^(.+) en (.+) leggen het bij: (.+) houdt de kroon van (.+), en (.+) krijgt (.+)$/, 'troon', 3, m => ({ one: [`${m[1]} en ${m[2]}`, 'legden', `het bij. ${m[3]} hield de kroon van ${m[4]}, ${m[5]} kreeg ${m[6]}`] })],
    [/^(.+) buigt voor (.+)\. De strijd om de troon van (.+) is voorbij$/, 'troon', 2.6, m => ({ one: [m[1], 'boog', `voor ${m[2]}, en de strijd om de troon van ${m[3]} was voorbij`] })],
    [/^(.+) houdt de kroon van (.+?)\. (.+) (?:vlucht naar (.+), en vergeet het niet|moet het land uit)$/, 'troon', 3, m => ({ one: [m[1], 'hield', `de kroon van ${m[2]}, en ${m[3]} ${m[4] ? 'vluchtte naar ' + m[4] : 'moest het land uit'}`] })],
    [/^(.+) en (.+) vechten zelf uit wie (.+) krijgt\. (.+) wint(?:, (.+) sterft| en laat (.+) leven)$/, 'troon', 5, m => ({ one: [`${m[1]} en ${m[2]}`, 'vochten', `zelf uit wie ${m[3]} kreeg. ${m[4]} won${m[5] ? `, en ${m[5]} stierf` : ` en liet ${m[6]} leven`}`] })],
    [/^Oorlog om de troon van (.+)\. (.+) (?:volgt|volgen) (.+), de rest blijft bij (.+)$/, 'troon', 7, m => ({ one: ['er', 'brak', `oorlog uit om de troon van ${m[1]}. ${m[2]} ${/^Een /.test(m[2]) ? 'volgde' : 'volgden'} ${m[3]}, de rest bleef bij ${m[4]}`] })],
    [/^Na (.+) is er weer een kroon: (.+) is weer heel$/, 'troon', 3, m => ({ one: [m[2], 'was', `na ${m[1]} weer heel`] })],
    [/^(.+) en (.+) vechten niet meer\. Uit een rijk zijn er twee geworden: (.+) en (.+)$/, 'troon', 4.5, m => ({ one: [`${m[1]} en ${m[2]}`, 'hielden', `op met vechten, en uit een rijk waren er twee geworden: ${m[3]} en ${m[4]}`] })],
    [/^Na (.+) oorlog is (.+) weer een geheel\. (.+)$/, 'troon', 5, m => ({ one: [m[2], 'was', `na ${m[1]} oorlog weer een geheel`] })],
    [/^Een (.+) draagt nu de kroon van (.+)\. (.+)$/, 'kroon', 2.2, m => ({ one: ['een ' + m[1], 'droeg', `voortaan de kroon van ${m[2]}`] })],
    [/^([^,]+) is de nieuwe (.+) van (.+)$/, 'kroon', 1.4, m => ({ r: m[3], na: () => `${m[1]} nam de macht over.`, one: [m[1], 'werd', `de nieuwe ${m[2]} van ${m[3]}`] })],
    [/^(.+) uit (.+) krijgt een kind, (.+)\. Iedereen ziet van wie (?:hij|zij) de ogen heeft: van (.+)$/, 'hof', 2, m => ({ one: [`${m[1]} uit ${m[2]}`, 'kreeg', `een kind, ${m[3]}, met de ogen van ${m[4]}`] })],
    [/^(.+) krijgt een kind, (.+)\. Dat (?:hij|zij) op (.+) lijkt, zegt niemand hardop$/, 'hof', 2, m => ({ one: [lc(m[1]), 'kreeg', `een kind, ${m[2]}. Dat het op ${m[3]} leek, zei niemand hardop`] })],
    [/^(Het Huis|De Lijn|Het Bloed|De Familie) (van .+) is uitgestorven\. (.+) was de laatste op de troon$/, 'kroon', 3, m => ({ one: [`${m[1].charAt(0).toLowerCase()}${m[1].slice(1)} ${m[2]}`, 'stierf', `uit. ${m[3]} was de laatste op de troon`] })],
    [/^(.+) is gekozen tot (.+) van (.+)$/, 'kroon', 1.4, m => ({ r: m[3], na: () => `Het volk wees ${m[1]} aan als opvolger.`, one: [m[1], 'werd', `gekozen tot ${m[2]} van ${m[3]}`] })],
    [/^Verkiezingen: (.+) wint met (\d+)% en volgt (.+) op als (.+) van (.+)$/, 'stem', 1.8, m => ({ r: m[5], one: [m[1], 'won', `de verkiezingen in ${m[5]} met ${m[2]}% van de stemmen en loste ${m[3]} af als ${m[4]}`] })],
    [/^Verkiezingen: (.+) wint met (\d+)% in (.+)$/, 'stem', 1.8, m => ({ r: m[3], one: [m[1], 'won', `de verkiezingen in ${m[3]} met ${m[2]}% van de stemmen`] })],
    [/^(.+) kiest (.+) tot (.+)$/, 'kroon', 1.4, m => ({ r: m[1], na: () => `Er kwamen verkiezingen, en ${m[2]} won.`, one: [m[1], 'koos', `${m[2]} tot ${m[3]}`] })],
    [/^De oudsten van (.+) wijzen (.+) aan als (.+)$/, 'kroon', 1.4, m => ({ r: m[1], na: () => `De oudsten staken de hoofden bij elkaar en wezen ${m[2]} aan.`, one: [`de oudsten van ${m[1]}`, 'wezen', `${m[2]} aan als ${m[3]}`] })],
    [/^(.+) verslaat (.+) in een duel en grijpt de macht in (.+)$/, 'kroon', 3.4, (m, e, t) => ({ r: m[3], na: () => t.turn('duel', [`${m[1]} en ${m[2]} vochten om de macht. Alleen ${m[1].split(' ')[0]} stond daarna nog overeind.`, `Er was een duel om de troon. ${m[1]} won het van ${m[2]}.`, `${m[2]} dacht de macht al in handen te hebben. ${m[1]} dacht daar anders over, en won.`, `Bij het vuur daagde ${m[1]} ${m[2]} uit. Toen de zon opkwam, was er een nieuwe leider.`]), one: [m[1], 'versloeg', `${m[2]} in een duel en greep de macht in ${m[3]}`] })],
    [/^(.+) neemt het bevel over (.+)$/, 'kroon', 1.6, m => ({ r: m[2], na: () => `${m[1]} nam het bevel over.`, one: [m[1], 'nam', `het bevel over ${m[2]}`] })],
    [/^(.+), (zoon|dochter) van (.+), bestijgt de troon van (.+)$/, 'kroon', 1.6, m => ({ r: m[4], na: f => cap1(`${zijn(f)}${m[2]} ${m[1]} besteeg de troon.`), one: [m[1], 'besteeg', `de troon van ${m[4]}`] })],
    [/^(.+) wordt (hogepriester|hogepriesteres) van (.+)$/, 'kroon', 1.6, m => ({ r: m[3], na: () => `${m[1]} werd ${m[2]}.`, one: [m[1], 'werd', `${m[2]} van ${m[3]}`] })],
    [/^Door de hemel aangewezen: (.+) is de nieuwe (.+) van (.+)$/, 'hemel', 5, m => ({ one: ['de hemel', 'wees', `${m[1]} aan als ${m[2]} van ${m[3]}. Tegen de hemel spreekt niemand op`] })],
    [/^(.+) is geboren, kind van (.+)$/, 'kind', 0.2, m => ({ name: m[1], pa: m[2], one: [`${m[1]}, kind van ${m[2]},`, 'werd', 'geboren'] })],
    [/^(.+) is geboren: (.+) laat zich kronen tot (.+)$/, 'macht', 3.4, m => ({ one: [m[2], 'liet', `zich kronen tot ${m[3]}. Zo begon ${m[1]}`] })],
    [/^De stam groeit uit tot (.+?)(?:, met (.+) als (.+))?$/, 'macht', 2.6, m => ({ one: ['een stam', 'groeide', `uit tot ${m[1]}${m[2] ? `, met ${m[2]} als ${m[3]}` : ''}`] })],
    [/^(.+) wordt (.+): (.+) regeert als ([^,]+)(?:, (.+))?$/, 'omslag', 6, m => ({ r: m[2], one: [m[1], 'werd', `${m[2]}, met ${m[3]} als ${m[4]}${m[5] ? '. ' + cap1(verl(m[5])) : ''}`] })],
    [/^(.+) geeft vrijwillig macht aan het volk: (.+) wordt (.+)$/, 'omslag', 5, m => ({ one: [m[1], 'gaf', `uit vrije wil de macht aan het volk. ${m[2]} heette voortaan ${m[3]}`] })],
    [/^(.+) verandert alles: (.+) wordt (.+)$/, 'omslag', 5, m => ({ one: [m[1], 'gooide', `alles om. ${m[2]} heette voortaan ${m[3]}`] })],
    [/^(.+) doet afstand van de troon$/, 'omslag', 4, m => ({ one: [lc(m[1]), 'deed', 'afstand van de troon'] })],
    /* a god who threatens (47_threat.js) */
    [/^Na (.+) valt (.+) van (.+) op de knieën$/, 'hemel', 5, m => ({ one: [`${m[2]} van ${m[3]}`, 'viel', `na ${m[1]} op de knieën en deed wat de hemel had geëist`] })],
    [/^(.+) zag hoe (.+) ten onder ging en doet wat de hemel vraagt$/, 'hemel', 5, m => ({ one: [lc(m[1]), 'zag', `hoe ${m[2]} ten onder ging, en deed wat de hemel vroeg`] })],
    [/^(.+) balt een vuist naar de hemel en geeft niet toe$/, 'hemel', 4, m => ({ one: [lc(m[1]), 'balde', 'een vuist naar de hemel en gaf niet toe'] })],
    [/^(.+) staat op uit de as en brult naar de hemel$/, 'hemel', 4, m => ({ one: [lc(m[1]), 'stond', 'op uit de as en brulde naar de hemel'] })],
    [/^(.+) klopt het stof van (zijn|haar) muts en schudt van nee$/, 'hemel', 4, m => ({ one: [lc(m[1]), 'klopte', `het stof van ${m[2]} muts en schudde van nee tegen de hemel`] })],
    [/^Het jaar is om en (.+) van (.+) houdt woord$/, 'hemel', 4, m => ({ one: [`${m[1]} van ${m[2]}`, 'hield', 'woord en deed wat de hemel had geëist'] })],
    [/^Het jaar is om, maar (.+) van (.+) heeft niets gedaan$/, 'hemel', 3.4, m => ({ one: [`${m[1]} van ${m[2]}`, 'liet', 'een jaar voorbijgaan en deed niet wat de hemel had geëist'] })],
    [/^(?:Er gebeurt niets\.|Niks gebeurd!) In (.+?) (maken|zingen|halen|doen|vieren) ze (.+)$/, 'hemel', 2.6, m => ({ one: ['een dreigement uit de hemel', 'bleek', `leeg te zijn. In ${m[1]} ${{ maken: 'maakten', zingen: 'zongen', halen: 'haalden', doen: 'deden', vieren: 'vierden' }[m[2]]} ze ${m[3]}`] })],
    [/^De hemel houdt woord en geeft (.+) (een goede oogst|regen|genezing|de zon|vrede|bescherming|rust|wraak|goud|een kind)$/, 'hemel', 3.4, m => ({ one: ['de hemel', 'hield', `woord en gaf ${m[1]} ${m[2]}`] })],
    [/^De hemel beloofde (.+) (een goede oogst|regen|genezing|de zon|vrede|bescherming|rust|wraak|goud|een kind), maar er kwam niets$/, 'hemel', 3.6, m => ({ one: ['de hemel', 'beloofde', `${m[1]} ${m[2]}, maar er kwam niets`] })],
    [/^(.+) houdt woord en (bouwt|laat|geeft|deelt|legt) (.+)$/, 'hemel', 3, m => ({ one: [lc(m[1]), 'hield', `woord en ${{ bouwt: 'bouwde', laat: 'liet', geeft: 'gaf', deelt: 'deelde', legt: 'legde' }[m[2]]} ${m[3]}`] })],
    [/^Een stem uit de hemel verklapt het geheim van (.+?): (.+)$/, 'hemel', 5, m => ({ one: ['een stem uit de hemel', 'verklapte', `het geheim van ${m[1]}: ${m[2]}`] })],
    [/^(.+) verlaagt de belasting$/, 'hemel', 2.4, m => ({ one: [lc(m[1]), 'verlaagde', 'de belasting'] })],
    [{ exec: t => doelZin(t), test: t => !!doelZin(t) }, 'hemel', 8, m => ({ one: m })],          /* challenges tell their own news: js/49_doel.js */
    [/^(.+) knielt, en heel (.+) knielt mee$/, 'hemel', 3.6, m => ({ one: [lc(m[1]), 'knielde', `voor de hemel, en heel ${m[2]} knielde mee`] })],
    [/^De opstand in (.+) is neergeslagen(?:\. (.+) moet vluchten)?$/, 'neer', 4, m => ({ to: m[1], one: [`de opstand in ${m[1]}`, 'werd', `neergeslagen${m[2] ? `. ${m[2]} moest vluchten` : ''}`] })],
    [/^Staatsgreep in (.+)! (.+) omsingelt het raadhuis met soldaten$/, 'opstand', 6, m => ({ one: [m[2], 'omsingelde', `met soldaten het raadhuis van ${m[1]}`] })],
    [/^Priesters en gelovigen keren zich tegen de macht in (.+)$/, 'opstand', 5, m => ({ one: ['priesters en gelovigen', 'keerden', `zich tegen de macht in ${m[1]}`] })],
    [/^Revolutie in (.+)! (?:(.+): )?[Hh]et volk pikt het niet langer$/, 'opstand', 6, m => ({ to: m[1], one: ['in ' + m[1], 'pikte', `het volk het niet langer${m[2] ? ` (${m[2].charAt(0).toLowerCase() + m[2].slice(1)})` : ''}. De straten stroomden vol`] })],
    [/^Burgeroorlog in (.+)! (.+)\. (.+?) (?:gaat|gaan) verder als (.+)$/, 'opstand', 7, m => ({ one: ['in ' + m[1], 'brak', `een burgeroorlog uit. ${verl(m[2])}, en ${m[3].charAt(0).toLowerCase() + m[3].slice(1)} ${/dorpen/.test(m[3]) ? 'gingen' : 'ging'} verder als ${m[4]}`] })],
    [/^Opstand! (.+) scheidt zich af van (.+) onder leiding van (.+)$/, 'opstand', 5, m => ({ dorp: [m[1]], one: [m[1], 'kwam', `in opstand. Onder leiding van ${m[3]} ging het dorp zijn eigen weg, los van ${m[2]}`] })],
    [/^Opstand! (.+) scheiden zich af van (.+) onder leiding van (.+)$/, 'opstand', 5.5, m => ({ dorp: m[1].split(/, | en /), one: [m[1], 'kwamen', `samen in opstand. Onder leiding van ${m[3]} gingen ze hun eigen weg, los van ${m[2]}`] })],
    [/^Opstand! (.+) werpt het juk van (.+) af\. (.+) herrijst onder leiding van (.+)$/, 'opstand', 5, m => ({ dorp: [m[1]], one: [m[1], 'wierp', `het juk van ${m[2]} af. Onder leiding van ${m[4]} herrees ${m[3]}`] })],
    [/^(.+) komt in opstand en keert terug naar (.+)$/, 'opstand', 3.5, m => ({ dorp: [m[1]], one: [m[1], 'kwam', `in opstand en sloot zich weer aan bij ${m[2]}`] })],
    [/^(.+?) (mort over .+|is boos over een oneerlijk .+|wacht al jaren op .+|voelt zich vergeten door .+|ruziet met .+|vindt dat .+ weglokt)$/, 'wrok', 1, m => { const q = WROK.find(z => z[0].test(m[2])); if (!q) return {}; const c = q[0].exec(m[2])[1]; return { dorp: [m[1]], one: [m[1], ...q[1](c)], grond: p => q[2](c, p) }; }],
    [/^De kolonisten in (.+) willen geen heer boven zich: zij noemen hun land (.+)$/, 'vrijland', 4, m => ({ one: ['de kolonisten in ' + m[1], 'wilden', `geen heer boven zich. Ze noemden hun land ${m[2]}`] })],
    [/^(.+) sluit zich vrijwillig aan bij (.+)$/, 'samen', 4.2, m => ({ one: [m[1], 'sloot', `zich uit vrije wil aan bij ${m[2]}`] })],
    [/^De orks van (.+) eisen schatting van (.+)\. Daar betalen ze liever dan te vechten$/, 'roof', 2.4, m => ({ one: ['de orks van ' + m[1], 'eisten', `schatting van ${m[2]}. Daar betaalden ze liever dan te vechten`] })],
    [/^Hulp voor (.+): de bondgenoten zijn er$/, 'ontzet', 1.2, m => ({ one: ['bondgenoten', 'kwamen', `${m[1]} te hulp`] })],
    [/^Het ontzettingsleger bereikt (.+)$/, 'ontzet', 1.2, m => ({ one: ['een leger', 'kwam', `${m[1]} ontzetten`] })],
    [/^Uitgeput opent (.+) de poorten$/, 'poort', 1.2, m => ({ one: [m[1], 'opende', 'uitgeput de poorten'] })],
    [/^Onrust in (.+): (.+)$/, 'mor', 1.4, m => ({ one: ['in ' + m[1], 'begon', `het volk te morren: ${m[2]}`] })],
    [/^Overal in (.+) klinken opruiende woorden$/, 'hemel', 4, m => ({ one: ['overal in ' + m[1], 'klonken', 'opruiende woorden. Niemand kon zeggen wie ermee was begonnen'] })],
    [/^Een diepe rust daalt neer over (.+)$/, 'hemel', 3.5, m => ({ one: ['een diepe rust', 'daalde', `neer over ${m[1]}`] })],
    [/^(.+) krijgt een visioen van (.+) en sticht (.+)$/, 'geloof', 5.5, (m, e, t) => ({ one: t.v([[m[1], 'kreeg', `een visioen van ${m[2]}. Wie het verhaal hoorde, geloofde het, en zo ${MV.test(m[3]) ? 'ontstonden' : 'ontstond'} ${m[3]}`], [m[1], 'hoorde', `de stem van ${m[2]} en begon te vertellen. Dat was het begin van ${m[3]}`]]) })],
    [/^Na een teken uit de hemel sticht (.+?) (De|Het|Orde|Kerk|Pad)(.*)$/, 'geloof', 6, m => ({ one: [m[1], 'zag', `een teken aan de hemel en stichtte ${m[2]}${m[3]}`] })],
    [/^Na een teken uit de hemel sticht (.+)$/, 'geloof', 6, m => ({ one: ['een teken aan de hemel', 'was', `het begin van een nieuw geloof, gesticht door ${m[1]}`] })],
    [/^Een stem uit de hemel roept (.+) tot profeet van (.+)$/, 'hemel', 6, m => ({ one: ['een stem uit de hemel', 'riep', `${m[1]} tot profeet van ${m[2]}`] })],
    [/^Kerkscheuring: (.+) breekt met (.+) en begint (.+)$/, 'geloof', 4.5, m => ({ one: [m[1], 'brak', `met ${m[2]} en begon een eigen leer: ${m[3]}`] })],
    [/^De tempel neemt de macht over in (.+)\. (.+) regeert voortaan in naam van (.+)$/, 'omslag', 6, m => ({ one: ['de tempel', 'nam', `de macht over in ${m[1]}. ${m[2]} regeerde voortaan in naam van ${m[3]}`] })],
    [/^(.+) gaat over op (.+)$/, 'bekeer', 1.2, m => ({ kind: 'bekeer' + m[2], list: [m[1]], z: L => [m[2], MV.test(m[2]) ? 'kregen' : 'kreeg', `volgelingen in ${lijst(L)}`] })],
    [/^(.+) breekt met (.+) en maakt (.+) het geloof van (.+)$/, 'geloof', 3.6, m => ({ one: [lc(m[1]), 'brak', `met ${m[2]} en maakte ${m[3]} het geloof van heel ${m[4]}`] })],
    [/^(.+) maakt (.+) het geloof van (.+)$/, 'geloof', 2, m => ({ one: [lc(m[1]).replace(/ bekeert zich en$/, ''), 'maakte', `${m[2]} het geloof van heel ${m[3]}`] })],
    [/^Niemand gelooft nog in (.+)$/, 'geloof', 3.4, m => ({ one: ['de laatste gelovige van ' + m[1], 'stierf', 'of ging iets anders geloven. Een god zonder volk zwijgt'] })],
    [/^Onder het oog van de hemel sluiten (.+) en (.+) een verbond$/, 'hemel', 4, m => ({ one: [`${m[1]} en ${m[2]}`, 'sloten', 'onder het oog van de hemel een verbond'] })],
    [/^(.+) en (.+) sluiten een bondgenootschap$/, 'verbond', 3, (m, e, t) => ({ one: t.v([[`${m[1]} en ${m[2]}`, 'sloten', 'een bondgenootschap'], [`${m[1]} en ${m[2]}`, 'zwoeren', 'elkaar trouw']]) })],
    [/^(.+) sluit een verbond met (.+)$/, 'verbond', 3, m => ({ one: [lc(m[1]), 'sloot', `een verbond met ${m[2]}`] })],
    [/^(.+) stuurt gezanten naar (.+)$/, 'verbond', 1.6, m => ({ one: [lc(m[1]), 'stuurde', `gezanten met geschenken naar ${m[2]}`] })],
    [/^Het bondgenootschap tussen (.+) en (.+) is verbroken$/, 'breuk', 2.2, m => ({ one: [`het bondgenootschap tussen ${m[1]} en ${m[2]}`, 'brak', ''] })],
    [/^(.+) ontmoet (.+)$/, 'ontmoet', 1.8, (m, e, t) => ({ one: t.v([[`verkenners van ${m[1]}`, 'zagen', `in de verte rook. Het was ${m[2]}`], [`${m[1]} en ${m[2]}`, 'stonden', 'voor het eerst oog in oog']]) })],
    [/^Eerste handel tussen (.+) en (.+): (.+) voor (.+)$/, 'handel', 1.8, (m, e, t) => ({ w: t.first('handel') ? 5 : 1.4, one: [`${m[1]} en ${m[2]}`, 'ruilden', `voor het eerst ${m[3]} tegen ${m[4]}`] })],
    // courts and weddings (49_bruiloft.js)
    [/^Koninklijke bruiloft in (.+): (.+) trouwt met (.+)$/, 'trouw', 4.6, (m, e, t) => ({ one: t.v([[lc(m[2]), 'trouwde', `in ${m[1]} met ${m[3]}`], [`heel ${m[1]}`, 'danste', `toen ${lc(m[2])} trouwde met ${m[3]}`]]) })],
    [/^(.+) en (.+) waren vijanden\. De bruiloft van (.+) en (.+) maakt er vrienden van$/, 'hof', 3, m => ({ one: [`de bruiloft van ${m[3]} en ${m[4]}`, 'maakte', `vrienden van ${m[1]} en ${m[2]}, die vijanden waren`] })],
    [/^Nog in de kinderjaren beloofd: (.+) uit (.+) en (.+) uit (.+) trouwen als ze groot zijn$/, 'hof', 2.2, m => ({ one: [`${m[1]} uit ${m[2]} en ${m[3]} uit ${m[4]}`, 'werden', 'als kinderen aan elkaar beloofd'] })],
    [/^(.+) en (.+) zijn groot geworden\. De belofte van vroeger gaat door$/, 'hof', 1.5, m => ({ one: [`${m[1]} en ${m[2]}`, 'waren', 'groot geworden, en de oude belofte ging door'] })],
    [/^De dwergen van (.+) tellen het goud uit (.+) na en schudden hun hoofd\. Geen huwelijk tussen (.+) en (.+)$/, 'hof', 1.8, m => ({ one: [`de dwergen van ${m[1]}`, 'vonden', `het goud uit ${m[2]} te weinig. ${m[3]} en ${m[4]} trouwden niet`] })],
    [/^De elfen van (.+) kijken naar de sterren en zeggen nee\. Geen huwelijk tussen (.+) en (.+)$/, 'hof', 1.6, m => ({ one: [`de elfen van ${m[1]}`, 'keken', `naar de sterren en zeiden nee. ${m[2]} en ${m[3]} trouwden niet`] })],
    [/^Geen huwelijk: (.+) wijst (.+) uit (.+) af$/, 'hof', 1.6, m => ({ one: [m[1], 'wees', `${m[2]} uit ${m[3]} af. Aan het hof praatte men er nog lang over`] })],
    [/^De dwergen van (.+) willen (\d+) goud zien voor (.+) trouwt\. In (.+) laden ze de kar$/, 'hof', 1.6, m => ({ one: [`de dwergen van ${m[1]}`, 'vroegen', `${m[2]} goud voor de hand van ${m[3]}, en ${m[4]} betaalde`] })],
    [/^De sterren staan goed, zeggen de elfen van (.+): (.+) trouwt met (.+) uit (.+)$/, 'hof', 1.6, m => ({ one: [`de elfen van ${m[1]}`, 'lazen', `in de sterren dat ${m[2]} met ${m[3]} uit ${m[4]} moest trouwen`] })],
    [/^(.+) en (.+) tekenen een huwelijksverdrag: (.+) en (.+) gaan trouwen$/, 'hof', 1.8, m => ({ one: [`${m[1]} en ${m[2]}`, 'tekenden', `een huwelijksverdrag voor ${m[3]} en ${m[4]}`] })],
    [/^(.+) en (.+) vinden elkaar leuk\. Half (.+) loopt mee naar de bruiloft in (.+)$/, 'hof', 1.8, m => ({ one: [`half ${m[3]}`, 'liep', `mee naar ${m[4]}, omdat ${m[1]} en ${m[2]} elkaar leuk vonden`] })],
    [/^(.+) uit (.+) gaat naar (.+), om in de kring te vechten voor (.+)$/, 'hof', 1.5, m => ({ one: [`${lc(m[1])} uit ${m[2]}`, 'ging', `naar ${m[3]} om te vechten voor ${m[4]}`] })],
    [/^(.+) wint in de kring van (.+) en mag trouwen met (.+)$/, 'hof', 2.4, m => ({ one: [lc(m[1]), 'won', `het gevecht in de kring van ${m[2]}, en mocht trouwen met ${m[3]}`] })],
    [/^(.+) gaat neer in de kring van (.+)\. (.+) trouwt niet$/, 'hof', 2.2, m => ({ one: [lc(m[1]), 'ging', `neer in de kring van ${m[2]}, en ${m[3]} trouwde niet`] })],
    [/^(.+) haalt de bruiloft met (.+) niet\. De belofte vervalt$/, 'hof', 1.6, m => ({ one: [m[1], 'stierf', `nog voor de bruiloft met ${m[2]}`] })],
    [/^Geen bruiloft in (.+): (.+) is gestorven\. (.+) blijft alleen achter$/, 'hof', 2.4, m => ({ one: [m[2], 'stierf', `vlak voor de bruiloft in ${m[1]}. ${m[3]} bleef alleen achter`] })],
    [/^Geen bruiloft voor (.+) en (.+): (.+)\. (.+) en (.+) vergeten dat niet snel$/, 'hof', 2.4, m => ({ one: [`de belofte tussen ${m[1]} en ${m[2]}`, 'brak', `${/oorlog/.test(m[3]) ? 'door de oorlog' : /hoven/.test(m[3]) ? 'omdat de hoven niet meer met elkaar spraken' : /vreemden/.test(m[3]) ? 'omdat het hof geen vreemden meer wilde' : 'omdat een van de twee met een ander trouwde'}. ${m[4]} en ${m[5]} vergaten dat niet snel`] })],
    [/^(.+) van (.+) wil geen huwelijken met vreemden meer$/, 'hof', 1.6, m => ({ one: [`${lc(m[1])} van ${m[2]}`, 'wilde', 'geen huwelijken met vreemden meer'] })],
    [/^Getroffen door een liefdespijl: (.+) en (.+) willen met elkaar trouwen$/, 'hemel', 5, m => ({ one: [`${m[1]} en ${m[2]}`, 'werden', 'op slag verliefd, al hadden ze elkaar nog nooit gezien'] })],
    [/^Koninklijk huwelijk: (.+) en (.+) verbinden (.+) en (.+)$/, 'trouw', 4.5, m => ({ one: [`${m[1]} en ${m[2]}`, 'trouwden', `met elkaar. Zo werden ${m[3]} en ${m[4]} familie`] })],
    [/^(.+) trouwt met (.+) in (.+)$/, 'trouw', 1.6, m => ({ one: [lc(m[1]), 'trouwde', `met ${m[2]} in ${m[3]}`] })],
    [/^(.+) en (.+) zijn getrouwd in (.+)$/, 'trouw', 1.6, m => ({ one: [`${m[1]} en ${m[2]}`, 'trouwden', `in ${m[3]}`] })],
    [/^Getroffen door een liefdespijl: (.+) en (.+)$/, 'hemel', 5, m => ({ one: [`${m[1]} en ${m[2]}`, 'werden', 'op slag verliefd. Wie erbij stond, zwoer dat er iets door de lucht vloog'] })],
    [/^(.+) wordt een halfgod: (.+)$/, 'hemel', 6, m => ({ one: [m[1], 'werd', `meer dan een sterveling. Men sprak voortaan van ${m[2]}`] })],
    [/^Hongersnood in (.+)$/, 'honger', 2.8, m => ({ list: [m[1]], z: L => ['er', 'was', `hongersnood in ${lijst(L)}`] })],
    [/^De akkers van (.+) buigen door onder het graan$/, 'hemel', 3, m => ({ kind: 'oogst', list: [m[1]], z: L => ['de akkers van ' + lijst(L), 'bogen', 'door onder het graan. Zo\'n oogst had niemand ooit gezien'] })],
    [/^De oogst van (.+) verdort op het veld$/, 'hemel', 4, m => ({ kind: 'misoogst', list: [m[1]], z: L => ['de oogst van ' + lijst(L), 'verdorde', 'op het veld'] })],
    [/^Vruchtbare jaren breken aan voor (.+)$/, 'hemel', 3, m => ({ kind: 'vrucht', list: [m[1]], z: L => ['er', 'braken', `vruchtbare jaren aan voor ${lijst(L)}`] })],
    [/^Een hemels licht zegent (.+)$/, 'hemel', 3, m => ({ kind: 'licht', list: [m[1]], z: L => ['een hemels licht', 'scheen', `over ${lijst(L)}`] })],
    [/^De hemel fluistert geheimen in het oor van (.+)$/, 'hemel', 3.5, m => ({ one: ['de hemel', 'fluisterde', `geheimen in het oor van ${m[1]}`] })],
    [/^Het regent goud in (.+)$/, 'hemel', 5, m => ({ one: ['het', 'regende', `goud in ${m[1]}. Nog weken zocht men op handen en knieën tussen de stenen`] })],
    // the atomic bomb (45_wrath.js); in the world it is called the Second Sun
    [/^Een tweede zon gaat op boven (.+)\. Waar het dorp lag, gaapt een krater$/, 'ramp', 9, m => ({ one: ['er', 'ging', `een tweede zon op boven ${m[1]}. Waar het dorp had gelegen, gaapte een krater`] })],
    [/^Een tweede zon gaat op bij (.+)\. De muren vallen om als gras$/, 'ramp', 9, m => ({ one: ['er', 'ging', `een tweede zon op bij ${m[1]}. De muren vielen om als gras`] })],
    [/^Een tweede zon gaat op boven het water\. De golven koken$/, 'ramp', 8, () => ({ one: ['er', 'ging', 'een tweede zon op boven het water. De golven kookten'] })],
    [/^Een tweede zon gaat op boven het lege land en laat een krater achter$/, 'ramp', 8, () => ({ one: ['er', 'ging', 'een tweede zon op boven het lege land. Wat bleef, was een krater'] })],
    // several at once, and ordinary bombs (45_wrath.js)
    [/^(Drie|Zeven|Twaalf|Negentien|\d+) zonnen gaan tegelijk op boven (.+)\. Krater naast krater, en geen huis meer$/, 'ramp', 9.5, m => ({ one: ['er', 'gingen', `${m[1].toLowerCase()} zonnen tegelijk op boven ${m[2]}. Daarna was het krater naast krater, en geen huis meer`] })],
    [/^(Drie|Zeven|Twaalf|Negentien|\d+) zonnen gaan tegelijk op bij (.+)\. De nacht is even weg uit de wereld$/, 'ramp', 9.2, m => ({ one: ['er', 'gingen', `${m[1].toLowerCase()} zonnen tegelijk op bij ${m[2]}. De nacht was even weg uit de wereld`] })],
    [/^(Drie|Zeven|Twaalf|Negentien|\d+) zonnen gaan tegelijk op\. Wie het zag, praat er zijn leven lang over$/, 'ramp', 8.5, m => ({ one: ['er', 'gingen', `${m[1].toLowerCase()} zonnen tegelijk op. Wie het zag, praatte er zijn leven lang over`] })],
    [/^Het regent vuur op (.+)\. Iedereen rent een andere kant op$/, 'ramp', 5, m => ({ one: ['het', 'regende', `vuur op ${m[1]}. Iedereen rende een andere kant op`] })],
    [/^Een knal in (.+)\. Waar iets stond, is nu een kuil$/, 'ramp', 2.4, m => ({ one: ['er', 'klonk', `een knal in ${m[1]}. Waar iets had gestaan, was nu een kuil`] })],
    [/^Uit de hemel valt vuur, en het slaat gaten in het land$/, 'ramp', 2.4, () => ({ one: ['er', 'viel', 'vuur uit de hemel, en het sloeg gaten in het land'] })],
    [/^In (.+) (?:liggen (\d+) huizen in puin|staat alles nog overeind)\. (\d+) (?:mens is|mensen zijn) er niet meer$/, 'dodental', 3.4, m => ({ one: m[2] ? ['in ' + m[1], 'lagen', `${tel(+m[2])} huizen in puin. ${m[3] === '1' ? 'Eén mens was' : `${cap1(tel(+m[3]))} mensen waren`} er niet meer`] : ['in ' + m[1], 'stond', `alles nog overeind, maar ${m[3] === '1' ? 'één mens was' : `${tel(+m[3])} mensen waren`} er niet meer`] })],
    [/^In (.+) liggen (\d+) huizen in puin\. Er wordt al weer gehamerd$/, 'puin', 2, m => ({ one: ['in ' + m[1], 'lagen', `${tel(+m[2])} huizen in puin, maar er werd al weer gehamerd`] })],
    [/^Het zinkgat bij (.+) is dichtgegroeid\. Kinderen spelen er verstoppertje$/, 'zinkgroen', 1.8, m => ({ one: ['het zinkgat bij ' + m[1], 'groeide', 'dicht. Kinderen speelden er verstoppertje'] })],
    // the tsar bomb, the healing of the land and the silent day (45_wrath2.js, 45_awe.js)
    [/^(Boven (.+)|Aan de hemel) hangt iets groots aan een doek\. Heel langzaam komt het naar beneden$/, 'ramp', 7, m => ({ one: [m[2] ? 'boven ' + m[2] : 'aan de hemel', 'hing', 'iets groots aan een doek. Heel langzaam kwam het naar beneden'] })],
    [/^De hemel wordt wit van rand tot rand\. (.+) is er niet meer, en de grond waarop het stond ook niet$/, 'ramp', 10, m => ({ one: ['de hemel', 'werd', `wit van rand tot rand. ${m[1]} was er niet meer, en de grond waarop het had gestaan ook niet`] })],
    [/^De hemel wordt wit van rand tot rand\. Overal in de wereld blijven mensen staan en kijken$/, 'ramp', 9, () => ({ one: ['de hemel', 'werd', 'wit van rand tot rand. Overal in de wereld bleven mensen staan en keken'] })],
    [/^De Grote Zon nam (\d+) levens(?: in (.+?))?\. Wie nog leeft, trekt weg$/, 'dodental', 7, m => ({ one: ['de Grote Zon', 'nam', `${tel(+m[1])} levens${m[2] ? ' in ' + m[2] : ''}. Wie nog leefde, trok weg`] })],
    [/^Uit (.+) trekken (\d+) mensen (in een lange stoet|samen) naar (.+), met alles wat ze kunnen dragen$/, 'stoet', 2.6, m => ({ one: ['uit ' + m[1], 'trokken', `${tel(+m[2])} mensen ${m[3]} naar ${m[4]}, met alles wat ze konden dragen`] })],
    [/^Zwarte regen valt op (.+)\. Wie buiten staat, rent naar binnen$/, 'as', 2, m => ({ list: [m[1]], z: L => ['er', 'viel', `zwarte regen op ${lijst(L)}`] })],
    [/^Waar (.+) lag, ligt nu (.+)\. Zo noemen de mensen het, en ze zeggen het zacht$/, 'plaats', 4.6, m => ({ one: ['de plek waar ' + m[1] + ' had gelegen', 'kreeg', `een naam: ${m[2]}. De mensen zeiden het zacht`] })],
    [/^Reizigers geven de krater een naam: (.+)$/, 'plaats', 3.6, m => ({ one: ['reizigers', 'gaven', `de krater een naam: ${m[1]}`] })],
    [/^Aan de rand van (.+) groeit het eerste mos\. Kinderen mogen er nog niet komen$/, 'mos', 2.6, m => ({ one: ['aan de rand van ' + m[1], 'groeide', 'het eerste mos. Kinderen mochten er nog niet komen'] })],
    [/^(.+) is weer groen, tot in het midden\. Er zingen vogels in de bomen$/, 'genezen', 5.5, m => ({ one: [m[1].replace(/^(De|Het) /, q => q.toLowerCase()), 'werd', 'weer groen, tot in het midden. Er zongen vogels in de bomen'] })],
    [/^Rond het water van (.+) staat weer bos\. In de herfst komen er ganzen$/, 'genezen', 5, m => ({ one: ['er', 'stond', `weer bos rond het water van ${m[1]}. In de herfst kwamen er ganzen`] })],
    [/^Uit (.+) trekken mensen naar (.+)\. Ze willen er weer wonen$/, 'terug', 5, m => ({ one: ['uit ' + m[1], 'trokken', `mensen naar ${m[2]}. Ze wilden er weer wonen`] })],
    [/^Waar eens (.+) lag, staat nu (.+)$/, 'herrijzen', 5.5, m => ({ one: [m[2], 'verrees', `op de plek waar eens ${m[1]} had gelegen. Kinderen speelden er weer op straat`] })],
    [/^(.+) zag de (Tweede|Grote) Zon en bidt er sindsdien tot\. Zo beginnen de Kinderen van het Licht$/, 'geloof', 6, m => ({ one: [m[1], 'had', `de ${m[2]} Zon gezien en bad er sindsdien tot. Zo begonnen de Kinderen van het Licht`] })],
    [/^Niemand die nu leeft, heeft de (Tweede|Grote) Zon nog zelf gezien\. De stille dag blijft$/, 'stil', 3.4, m => ({ one: ['de laatste die de ' + m[1] + ' Zon had gezien', 'was', 'er niet meer. De stille dag bleef'] })],
    [/^Een jaar na de (Tweede|Grote) Zon is het stil in (.+)\. Voor elke naam brandt een lichtje$/, 'stil', 4.4, m => ({ one: ['het', 'was', `stil in ${m[2]}, een jaar na de ${m[1]} Zon. Voor elke naam brandde een lichtje`] })],
    [/^Stille dag in (.+): lichtjes voor (.+)$/, 'stil', 0.8, (m, e, t) => ({ w: t.first('stildag') ? 2 : 0.6, one: ['er', 'brandden', `lichtjes voor ${m[2].replace('niet meer is', 'niet meer was')}, zoals elk jaar op de stille dag`] })],
    [/^Jagers uit (.+) zien (een .+) zo groot als een schuur\. In het donker geeft het licht$/, 'vreemd', 2.6, m => ({ one: ['jagers uit ' + m[1], 'zagen', `${m[2]} zo groot als een schuur. In het donker gaf het licht`] })],
    [/^(.+) uit (.+) komt thuis met haar dat licht geeft\. Alle kinderen willen dat ook$/, 'vreemd', 2.4, m => ({ one: [`${m[1]} uit ${m[2]}`, 'kwam', 'thuis met haar dat licht gaf. Alle kinderen wilden dat ook'] })],
    [/^Mensen uit (.+) lopen met bloemen naar (.+)$/, 'stil', 1.2, m => ({ one: ['mensen uit ' + m[1], 'liepen', `met bloemen naar ${m[2]}`] })],
    [/^De golf tilt (.+) over de duinen en zet het schip neer in het land(?: bij (.+))?\. De bemanning klimt eruit, bleek maar heel$/, 'spoor', 4, m => ({ one: ['een golf', 'tilde', `${m[1]} over de duinen en zette het schip neer in het land${m[2] ? ' bij ' + m[2] : ''}. De bemanning klom eruit, bleek maar heel`] })],
    [/^De golf zet een oud schip neer midden in het land bij (.+)\. Niemand krijgt het nog naar zee$/, 'spoor', 3.4, m => ({ one: ['een golf', 'zette', `een oud schip neer midden in het land bij ${m[1]}. Niemand kreeg het nog naar zee`] })],
    [/^In (.+) staat nu een paal met een streep: tot hier kwam het water$/, 'spoor', 1.2, m => ({ one: ['in ' + m[1], 'kwam', 'een paal met een streep te staan: tot hier kwam het water'] })],
    [/^In het schip op het droge bij (.+) woont nu (.+)\. Elke avond brandt er licht$/, 'spoor', 1.6, m => ({ one: [m[2], 'ging', `wonen in het schip op het droge bij ${m[1]}. Elke avond brandde er licht`] })],
    [/^De scheur door het land heet nu (.+)\. Kinderen roepen erin en wachten op de echo$/, 'spoor', 2.6, m => ({ one: ['de scheur door het land', 'kreeg', `een naam: ${m[1]}. Kinderen riepen erin en wachtten op de echo`] })],
    [/^In (.+) zetten ze schuine balken in de huizen\. Bij de volgende schok buigen ze mee$/, 'spoor', 1.6, m => ({ one: ['in ' + m[1], 'zetten', 'ze schuine balken in de huizen, zodat die bij een schok mee konden buigen'] })],
    [/^Aan de voet van (.+) borrelt heet water op\. (.+) heeft nu een bad dat nooit koud wordt$/, 'spoor', 3.4, m => ({ one: ['aan de voet van ' + m[1], 'borrelde', `heet water op. ${m[2]} had vanaf toen een bad dat nooit koud werd`] })],
    [/^Aan de voet van (.+) borrelt heet water op\. De dieren hebben het al gevonden$/, 'spoor', 2, m => ({ one: ['aan de voet van ' + m[1], 'borrelde', 'heet water op. De dieren vonden het als eersten'] })],
    [/^De wind blaast de sprinkhanen het water in(?:\. (.+) haalt opgelucht adem)?$/, 'plaag', 2, m => ({ one: ['de wind', 'blies', `de sprinkhanen het water in${m[1] ? `, en ${m[1]} haalde opgelucht adem` : ''}`] })],
    [/^De wind draait en wakkert aan\. In (.+) klapperen alle luiken$/, 'weer', 0.8, m => ({ one: ['de wind', 'draaide', `en wakkerde aan. In ${m[1]} klapperden alle luiken`] })],
    [/^De wind valt ineens weg\. In (.+) kun je een blad horen vallen$/, 'weer', 0.7, m => ({ one: ['de wind', 'viel', `ineens weg. In ${m[1]} kon je een blad horen vallen`] })],
    [/^De Grote Brand van (.+): (\d+) gebouwen liggen in de as$/, 'brand', 6, m => ({ one: ['de Grote Brand van ' + m[1], 'legde', `${tel(+m[2])} gebouwen in de as`] })],
    [/^(.+) blust de brand\. (Eén gebouw is|(\d+) gebouwen zijn) verloren$/, 'brand', 1.2, m => ({ one: [m[1], 'bluste', `een brand, maar ${m[3] ? tel(+m[3]) + ' gebouwen gingen' : 'één gebouw ging'} verloren`] })],
    [/^(.+) blust een brand voordat er een dak instort$/, 'brand', 0.6, m => ({ one: [m[1], 'bluste', 'een brand voordat er een dak instortte'] })],
    [/^In (.+) gaan emmers water van hand tot hand naar het vuur$/, 'brand', 1.2, m => ({ one: ['in ' + m[1], 'gingen', 'emmers water van hand tot hand naar het vuur'] })],
    [/^In (.+) valt een kaars om, en (.+) vat vlam$/, 'brand', 0.8, m => ({ one: ['in ' + m[1], 'viel', `een kaars om, en ${m[2]} vatte vlam`] })],
    [/^Na de brand mag er in (.+) alleen nog in steen gebouwd worden$/, 'brand', 3.2, m => ({ one: ['in ' + m[1], 'mocht', 'na de brand alleen nog in steen gebouwd worden'] })],
    [/^Na de brand houdt (.+) de daken ver uit elkaar en staat er overal een ton met water$/, 'brand', 2.6, m => ({ one: [m[1], 'hield', 'na de brand de daken ver uit elkaar, en overal stond een ton met water'] })],
    [/^Zwarte as valt op (.+)\. Er is geen vogel meer te horen$/, 'as', 2.8, m => ({ one: ['er', 'viel', `zwarte as op ${m[1]}. Er was geen vogel meer te horen`] })],
    [/^Zwarte as daalt neer (waar .+ lag|op het lege land)\. Er is geen vogel meer te horen$/, 'as', 2.4, m => ({ one: ['er', 'daalde', `zwarte as neer ${m[1].replace(/ lag$/, ' had gelegen')}. Er was geen vogel meer te horen`] })],
    [/^De Tweede Zon nam (\d+) levens(?: in (.+?))?\. Wie nog leeft, trekt weg$/, 'dodental', 6, m => ({ one: ['de Tweede Zon', 'nam', `${tel(+m[1])} levens${m[2] ? ' in ' + m[2] : ''}. Wie nog leefde, trok weg`] })],
    [/^Waar was de hemel\? (\d+) mensen verliezen hun geloof(?:, (\d+) anderen bidden harder dan ooit)?$/, 'twijfel', 3.4, m => ({ one: [`${m[1]} mensen`, 'verloren', `hun geloof. Waar was de hemel geweest, vroegen ze${m[2] ? `. ${m[2]} anderen baden harder dan ooit` : ''}`] })],
    [/^Uit angst voor de hemel leggen (.+) en (.+) de wapens neer$/, 'einde', 5, m => ({ a: m[1], b: m[2], angst: 1, one: [`${m[1]} en ${m[2]}`, 'legden', 'uit angst voor de hemel de wapens neer'] })],
    [/^Aan de rand van de krater zet (.+) een steen met (\d+) na(?:am|men)$/, 'steen', 5, m => ({ one: [m[1], 'zette', `aan de rand van de krater een steen met ${tel(+m[2])} ${+m[2] === 1 ? 'naam' : 'namen'}`] })],
    [/^Rond de oude krater groeit weer gras\. De eerste vogels komen terug$/, 'genezen', 4, () => ({ one: ['rond de oude krater', 'groeide', 'weer gras. De eerste vogels kwamen terug'] })],
    [/^(\d+) mensen volgen nu (het kind )?(.+) en geloven in (.+)$/, 'geloof', 2.4, m => ({ one: [`${m[1]} mensen`, 'volgden', `${m[2] || ''}${m[3]} en geloofden in ${m[4]}`] })],
    [/^Er valt sneeuw op (.+), midden in de (.+)$/, 'hemel', 3, m => ({ one: ['er', 'viel', `sneeuw op ${m[1]}, midden in de ${m[2]}`] })],
    [/^Eindelijk regen in (.+)\. Kinderen dansen in de plassen$/, 'hemel', 2.8, m => ({ one: ['er', 'viel', `eindelijk regen in ${m[1]}. Kinderen dansten in de plassen`] })],
    [/^De zon verdwijnt aan een heldere hemel/, 'hemel', 6, () => ({ one: ['de zon', 'verdween', 'aan een heldere hemel. Overal vielen mensen op hun knieën'] })],
    [/^De hemel sluit zich: een lange droogte begint$/, 'ramp', 5, () => ({ one: ['de hemel', 'sloot', 'zich. Er viel geen druppel meer en de beken werden stil'] })],
    [/^Een vallende ster slaat een krater in het land$/, 'ramp', 6, () => ({ one: ['een ster', 'viel', 'uit de hemel en sloeg een krater in het land'] })],
    [/^Een aardbeving treft (.+)$/, 'ramp', 5, m => ({ one: ['de aarde', 'schudde', `onder ${m[1]}. Muren die generaties hadden gestaan, vielen om`] })],
    [/^Een aardbeving schudt het land$/, 'ramp', 4, () => ({ one: ['de aarde', 'beefde', ''] })],
    [/^Een wervelwind raast door (.+)$/, 'ramp', 4, m => ({ one: ['een wervelwind', 'raasde', `door ${m[1]} en nam mee wat los zat`] })],
    [/^Een wervelwind raast over het land$/, 'ramp', 2, () => ({ one: ['een wervelwind', 'raasde', 'over het land'] })],
    [/^Een vloedgolf rolt op (.+) af$/, 'ramp', 6, m => ({ one: ['de zee', 'kwam', `naar ${m[1]}, hoger dan de daken`] })],
    [/^Een vloedgolf rolt het land op$/, 'ramp', 4, () => ({ one: ['de zee', 'rolde', 'het land op'] })],
    [/^Een vreemde ziekte breekt uit(?: in (.+))?$/, 'ramp', 5, m => ({ one: ['een vreemde ziekte', 'brak', `uit${m[1] ? ' in ' + m[1] : ''}. Wie kon, bleef binnen`] })],
    [/^(.+) (?:van|in) (.+) is afgebrand$/, 'brand', 2, m => ({ one: [`${m[1].charAt(0).toLowerCase() + m[1].slice(1)} van ${m[2]}`, 'brandde', 'tot de grond toe af'] })],
    [/^Uit zee rijst een vulkaan op: (.+)$/, 'ramp', 7, m => ({ one: ['een berg van vuur', 'rees', `op uit zee. Ze noemden hem ${m[1]}`] })],
    [/^De berg barst open: (.+) is een vulkaan$/, 'ramp', 7, m => ({ one: ['een berg die altijd stil was geweest', 'barstte', `open. Sindsdien heet hij ${m[1]}`] })],
    [/^De aarde scheurt en een vulkaan rijst op: (.+)$/, 'ramp', 7, m => ({ one: ['de aarde', 'scheurde', `open. Waar het vlak was geweest, stond nu een vulkaan: ${m[1]}`] })],
    [/^(.+) wordt wakker en spuwt vuur$/, 'ramp', 6, m => ({ one: [m[1], 'werd', 'wakker en spuwde vuur'] })],
    [/^(.+) barst uit(?: boven (.+))?$/, 'ramp', 6, m => ({ one: [m[1], 'barstte', `uit${m[2] ? ` boven ${m[2]}` : ''}. Dagenlang bleef het donker`] })],
    [/^(.+) komt tot rust\. De as maakt de grond vruchtbaar$/, 'rust', 2.4, m => ({ one: [m[1], 'kwam', 'tot rust. Waar de as was gevallen, groeide het koren hoger dan ooit'] })],
    [/^De draak (.+) daalt neer uit de hemel$/, 'draak', 7, m => ({ one: ['de draak ' + m[1], 'daalde', 'neer uit de hemel'] })],
    [/^De draak (.+) is verslagen!$/, 'draak', 7, m => ({ one: ['de draak ' + m[1], 'werd', 'verslagen. Er wordt nog altijd over gezongen'] })],
    [/^De draak (.+) vliegt weg$/, 'draak', 3, m => ({ one: ['de draak ' + m[1], 'vloog', 'weg, niemand weet waarheen'] })],
    [/^(.+) is de nieuwe hoofdstad van (.+)$/, 'stadrijk', 2, m => ({ one: [m[1], 'werd', `de nieuwe hoofdstad van ${m[2]}`] })],
    [/^(.+) heeft nu een (.+)$/, 'bouw', 3, m => ({ one: ['in ' + m[1], 'kwam', `een ${m[2]} gereed`] })],
    [/^In (.+) begint de bouw van (.+)$/, 'bouw', 2, m => ({ one: ['in ' + m[1], 'begon', `de bouw van ${m[2]}`] })],
    [/^(.+) leidt (\d+) kolonisten uit (.+) naar nieuw land$/, 'trek', 1, m => ({ one: [m[1], 'leidde', `${tel(+m[2])} kolonisten uit ${m[3]} naar nieuw land`] })],
    [/^(.+) maakt (.+) de nieuwe hoofdstad van (.+)$/, 'stadrijk', 2.6, m => ({ one: [lc(m[1]), 'maakte', `${m[2]} tot de nieuwe hoofdstad van ${m[3]}`] })],
    [/^(.+) is een dorp geworden en heet voortaan (.+)$/, 'groei', 1.6, (m, e, t) => ({ w: t.first('groei') ? 4 : 1.6, one: [laag(m[1]), 'groeide', `uit tot een echt dorp en heette voortaan ${m[2]}`] })],
    [/^(.+) is geen dorp meer maar een stad: er wonen nu honderd (\S+)$/, 'grootstad', 5, m => ({ one: [m[1], 'werd', `te groot voor een dorp. Er woonden nu honderd ${m[2]}, en men sprak van een stad`] })],
    [/^(.+) telt nu (\d+) inwoners en is een (.+) geworden$/, 'grootstad', 5.5, m => ({ one: [m[1], 'groeide', `uit tot een ${m[3]} met ${m[2]} inwoners`] })],
    [/^(.+) is weer opgebouwd na (.+)$/, 'herstel', 2.4, m => ({ one: [m[1], 'was', `weer opgebouwd na ${m[2]}`] })],
    [/^De (.+) van (.+) is klaar$/, 'muur', 2.4, m => ({ one: [`de ${m[1]} van ${m[2]}`, 'kwam', 'klaar'] })],
    [/^(.+) is uit zijn (.+) gegroeid en legt een ruimere aan$/, 'muur', 1.6, m => ({ one: [m[1], 'groeide', `uit zijn ${m[2]} en legde een ruimere aan`] })],
    // world wonders (43_wonder.js)
    [/^(.+) begint aan de (Grote Vuurtoren|Moederboom|Berghal|Schedelarena|Sterrenkijker)\. Wie nu jong is, zal hem oud zien worden$/, 'wonder', 6, m => ({ one: [m[1], 'begon', `aan de ${m[2]}. Wie toen jong was, zou hem oud zien worden`] })],
    [/^De (Grote Vuurtoren|Moederboom|Berghal|Schedelarena|Sterrenkijker) van (.+) is halverwege$/, 'wonderhalf', 1.8, m => ({ one: [`de ${m[1]} van ${m[2]}`, 'was', 'halverwege'] })],
    [/^Na (\d+) jaar is de (Grote Vuurtoren|Moederboom|Berghal|Schedelarena|Sterrenkijker) van (.+) klaar\. .+$/, 'wonder', 9, m => ({ one: [`na ${m[1]} jaar`, 'kwam', `de ${m[2]} van ${m[3]} klaar. ${{ 'Grote Vuurtoren': 'Het licht was te zien tot aan de horizon', Moederboom: 'In de hoogste takken brandden lantaarns, en iedereen zong', Berghal: 'De gouden deuren gingen open, en het smidsvuur zou nooit meer doven', Schedelarena: 'De trommels waren drie dagen lang te horen', Sterrenkijker: 'De eerste nacht stond het hele dorp in de rij om door de koperen buis te kijken' }[m[2]]}`] })],
    [/^De (half gebouwde )?(Grote Vuurtoren|Moederboom|Berghal|Schedelarena|Sterrenkijker) van (.+) is (ingestort|afgebrand)(\. Het werk van een heel mensenleven ligt in puin)?$/, 'wonderweg', 8, m => ({ w: m[1] ? 4 : 8, one: [`de ${m[1] || ''}${m[2]} van ${m[3]}`, m[4] === 'afgebrand' ? 'brandde' : 'stortte', (m[4] === 'afgebrand' ? 'af' : 'in') + (m[5] ? '. Het werk van een heel mensenleven lag in puin' : '')] })],
    [/^(Schippers van ver|Verliefde paren van ver|Smeden van alle volken|Vechtersbazen uit alle windstreken|Dromers van alle volken) (zoeken|klimmen|reizen|komen|willen) (.+)$/, 'wondertocht', 0.9, m => ({ one: [lc(m[1]), { zoeken: 'zochten', klimmen: 'klommen', reizen: 'reisden', komen: 'kwamen', willen: 'wilden' }[m[2]], m[3]] })],
    [/^Het verbrande bos bij (.+) is weer groen\. De jonge bomen staan al manshoog$/, 'weergroen', 2, m => ({ one: ['het verbrande bos bij ' + m[1], 'werd', 'weer groen. De jonge bomen stonden al manshoog'] })],
    [/^Waar het bos brandde, staan weer jonge bomen$/, 'weergroen', 2, () => ({ one: ['waar het bos had gebrand,', 'stonden', 'weer jonge bomen'] })],
    // animals in the long times (40_animals.js)
    [/^Grote kuddes (.+) trekken naar het zuiden, weg van de sneeuw$/, 'trekkudde', 1.6, m => ({ one: ['grote kuddes ' + m[1], 'trokken', 'naar het zuiden, weg van de sneeuw'] })],
    [/^Wolven huilen rond (.+)\. Niemand gaat nog alleen het bos in$/, 'wolven', 1.6, m => ({ one: ['wolven', 'huilden', `rond ${m[1]}, en niemand ging nog alleen het bos in`] })],
    [/^De ooievaars zijn terug in (.+)\. Nu gelooft iedereen dat de winter voorbij is$/, 'lentebode', 2, m => ({ one: ['de ooievaars', 'keerden', `terug in ${m[1]}. Toen geloofde iedereen dat de winter voorbij was`] })],
    [/^De koorts heerst in (.+)$/, 'koorts', 2.2, m => ({ list: [m[1]], z: L => ['de koorts', 'heerste', `in ${lijst(L)}`] })],
    [/^Reizigers brengen de koorts van (.+) mee naar (.+)$/, 'koorts', 1.4, m => ({ list: [m[2]], z: L => ['de koorts', 'heerste', `in ${lijst(L)}`] })],
    [/^De koorts in (.+) is voorbij\. Er zijn (\d+) doden te betreuren$/, 'koortsweg', 2.8, m => ({ w: +m[2] > 9 ? 4.5 : 2.8, one: ['de koorts', 'trok', `weg uit ${m[1]}. Er waren ${tel(+m[2])} doden te betreuren`] })],
    [/^De koorts verlaat (.+) als bij toverslag$/, 'hemel', 4, m => ({ one: ['de koorts', 'verdween', `als bij toverslag uit ${m[1]}`] })],
    [/^Verkenner (.+) ontdekt (.+)$/, 'ontmoet', 1.8, m => ({ one: ['verkenner ' + m[1], 'ontdekte', m[2]] })],
    [/^(.+) stuurt karren vol (.+) naar het hongerige (.+)$/, 'hulpgoed', 2.4, m => ({ one: [m[1], 'stuurde', `karren vol ${m[2]} naar het hongerige ${m[3]}`] })],
    [/^Uit verre streken komt (.+) aan in (.+)$/, 'gast', 0.9, m => ({ one: ['uit verre streken', 'kwam', `${m[1]} aan in ${m[2]}`] })],
    [/^Een strenge winter houdt het land in zijn greep$/, 'winter', 0.6, (m, e, t) => ({ w: t.first('winter') ? 2.4 : 0.6, one: ['een strenge winter', 'hield', 'het land in zijn greep'] })],
    [/^Wekenlang valt er geen druppel\. De oogst verdort op het veld$/, 'droog', 0.6, (m, e, t) => ({ w: t.first('droog') ? 2.6 : 0.6, one: ['er', 'viel', 'wekenlang geen druppel, en de oogst verdorde op het veld'] })],
    [/^Sprinkhanen vreten de akkers van (.+) kaal$/, 'vraat', 0.6, (m, e, t) => ({ w: t.first('vraat') ? 2.4 : 0.6, list: [m[1]], z: L => ['sprinkhanen', 'vraten', `de akkers van ${lijst(L)} kaal`] })],
    [/^Een late vorst vernielt de bloesem van (.+)$/, 'vorst', 0.6, (m, e, t) => ({ w: t.first('vorst') ? 2.4 : 0.6, one: ['een late vorst', 'vernielde', `de bloesem van ${m[1]}`] })],
    [/^Een vreemde schimmel tast de zwammen van (.+) aan$/, 'schimmel', 0.6, (m, e, t) => ({ w: t.first('schimmel') ? 2.4 : 0.6, one: ['een vreemde schimmel', 'tastte', `de zwammen van ${m[1]} aan`] })],
    [/^Een veeziekte gaat rond in (.+)\. Er sterven (\d+) dieren$/, 'veepest', 0.6, (m, e, t) => ({ w: t.first('veepest') ? 2.6 : +m[2] > 12 ? 1.8 : 0.6, one: ['een veeziekte', 'ging', `rond in ${m[1]}. Er stierven ${tel(+m[2])} dieren`] })],
    [/^Het vee van (.+) is beroemd om zijn kracht$/, 'vee', 0.9, (m, e, t) => ({ w: t.first('vee') ? 2.8 : 0.9, one: t.turn('vee', [['het vee van ' + m[1], 'werd', 'beroemd. Van ver kwamen boeren kijken'], [m[1], 'fokte', 'zulk sterk vee dat iedereen er een kalf van wilde']]) })],
    [/^Nieuwe dieren trekken het land in/, 'dieren', 1.4, () => ({ one: ['nieuwe dieren', 'trokken', 'het land in: vossen, vogels, vissen en meer'] })],
    [/^In het hoge noorden bewegen blauwe lichten\. De ouden fluisteren over vorstgeesten$/, 'geest', 3, (m, e, t) => ({ w: t.first('geest') ? 6 : 3, one: ['in het hoge noorden', 'bewogen', 'blauwe lichten. De ouden fluisterden over vorstgeesten'] })],
    [/^Vorstgeesten dwalen rond (.+)\. Wie bij het vuur blijft, is veilig$/, 'geestrond', 1.8, m => ({ list: [m[1]], z: L => ['vorstgeesten', 'dwaalden', `rond ${lijst(L)}. Wie bij het vuur bleef, was veilig`] })],
    [/^De vorstgeesten smelten in het eerste licht(?:\. Ze namen (\d+) levens? mee)?$/, 'geestweg', 2.8, m => ({ one: ['de vorstgeesten', 'smolten', `in het eerste licht${m[1] ? `. Ze hadden ${tel(+m[1])} ${+m[1] === 1 ? 'leven' : 'levens'} meegenomen` : ''}`] })],
    [/^De dieren van het warme land trekken weg naar het zuiden\. Het is er te koud geworden$/, 'warmweg', 1.8, () => ({ one: ['de dieren van het warme land', 'trokken', 'weg naar het zuiden. Het was er te koud geworden'] })],
    [/^De dieren van het warme land zijn terug uit het zuiden$/, 'warmterug', 1.8, () => ({ one: ['de dieren van het warme land', 'keerden', 'terug uit het zuiden'] })],
    [/^Een zwijnenziekte gaat rond in (.+)$/, 'zwijnpest', 0.6, (m, e, t) => ({ w: t.first('zwijnpest') ? 2.4 : 0.6, one: ['een zwijnenziekte', 'ging', `rond in ${m[1]}`] })],
    [/^Slakken vreten de moestuinen van (.+) leeg$/, 'slakken', 0.6, (m, e, t) => ({ w: t.first('slakken') ? 2.4 : 0.6, one: ['slakken', 'vraten', `de moestuinen van ${m[1]} leeg`] })],
    [/^(.+) jaagt de plunderaars uit (.+) weg$/, 'roof', 1.6, m => ({ one: [m[1], 'joeg', `de plunderaars uit ${m[2]} weg`] })],
    [/^(.+) geeft het beleg van (.+) op$/, 'vlucht', 1.6, m => ({ a: m[1], to: m[2], one: [m[1], 'gaf', `het beleg van ${m[2]} op`] })],
    [/^Het regent sterren (boven .+|uit de hemel)$/, 'ramp', 7, m => ({ one: ['het', 'regende', `sterren ${m[1]}. Waar ze neerkwamen, bleef niets heel`] })],
    [/^Een vallende ster slaat in(?: bij (.+))?$/, 'ramp', 3, m => ({ one: ['een ster', 'viel', `uit de hemel${m[1] ? `, vlak bij ${m[1]}` : ''}`] })],
    [/^In (.+) smeden ze gereedschap van sterrenijzer uit de krater$/, 'sterijzer', 2.8, m => ({ one: ['de smeden van ' + m[1], 'haalden', 'ijzer uit de krater en maakten er gereedschap van dat nooit bot werd'] })],
    [/^Een regen van bliksems treft (.+)$/, 'ramp', 5, m => ({ one: ['een regen van bliksems', 'trof', m[1]] })],
    [/^Wervelwinden razen (door .+|over het land)$/, 'ramp', 5, m => ({ one: ['wervelwinden', 'raasden', `${m[1]} en namen mee wat los zat`] })],
    [/^Boven (.+) sluit de hemel zich: een lange droogte begint$/, 'ramp', 5, m => ({ one: ['boven ' + m[1], 'sloot', 'de hemel zich. Er viel geen druppel meer en de beken werden stil'] })],
    [/^(.+) legt een nieuw plein aan, naast de krater$/, 'herstel', 2.8, m => ({ one: [m[1], 'legde', 'een nieuw plein aan, naast de krater'] })],
    [/^In de nieuwe kloof bij (.+) ligt het erts zo voor het oprapen$/, 'kloof', 2.6, m => ({ one: ['in de nieuwe kloof bij ' + m[1], 'lag', 'het erts zo voor het oprapen'] })],
    [/^Bij (.+) bloeit een veld in de vorm van een (zon|hart)\. Niemand heeft het gezaaid$/, 'bloemveld', 2.8, m => ({ one: ['bij ' + m[1], 'bloeide', `een veld in de vorm van een ${m[2]}. Niemand had het gezaaid`] })],
    [/^Bij (.+) ontspringt een bron\. Wie ervan drinkt, wordt zelden nog ziek$/, 'bron', 3, m => ({ one: ['bij ' + m[1], 'ontsprong', 'een bron. Wie ervan dronk, werd zelden nog ziek'] })],
    [/^Uit zee rijst een eiland op\. Vissers noemen het (.+)$/, 'hemel', 7, m => ({ one: ['er', 'rees', `een eiland op uit zee. Vissers noemden het ${m[1]}`] })],
    [/^Op (.+) groeit gras\. De eerste vogels broeden er$/, 'eiland', 2.6, m => ({ one: ['op ' + m[1], 'groeide', 'gras, en de eerste vogels broedden er'] })],
    [/^Een staartster staat aan de hemel\. De hele wereld kijkt omhoog$/, 'hemel', 8, () => ({ one: ['er', 'stond', 'een staartster aan de hemel. De hele wereld keek omhoog'] })],
    [/^Onder de staartster leggen (.+) en (.+) de wapens neer$/, 'einde', 5, m => ({ a: m[1], b: m[2], one: [`${m[1]} en ${m[2]}`, 'legden', 'onder de staartster de wapens neer'] })],
    [/^(.+) ziet in de staartster een belofte en viert feest$/, 'teken', 2.6, m => ({ one: [lc(m[1]), 'zag', 'in de staartster een belofte en vierde feest'] })],
    [/^(.+) leest oorlog in de staartster en scherpt de zwaarden$/, 'teken', 2.7, m => ({ one: [lc(m[1]), 'las', 'oorlog in de staartster en scherpte de zwaarden'] })],
    [/^In (.+) is (.+) geboren, onder het licht van de staartster$/, 'sterkind', 3.4, m => ({ one: ['in ' + m[1], 'werd', `${m[2]} geboren, onder het licht van de staartster`] })],
    [/^(.+), geboren onder de staartster, is uitgegroeid tot een held(?: van (.+))?$/, 'sterkind', 5, m => ({ one: [m[1], 'groeide', `uit tot een held${m[2] ? ' van ' + m[2] : ''}. Een kind van de staartster, zeiden de mensen`] })],
    [/^In (.+) bedenkt (.+?) (een .+)$/, 'vondst', 2.6, m => ({ one: [m[2] + ' uit ' + m[1], 'bedacht', m[3]] })],
    [/^(.+) bouwt een school, vol nieuwe gedachten$/, 'vondst', 2.6, m => ({ one: [m[1], 'bouwde', 'een school, vol nieuwe gedachten'] })],
    [/^(.+) giet een beeld van het goud uit de hemel$/, 'goudbeeld', 2.8, m => ({ one: [m[1], 'goot', 'een beeld van het goud uit de hemel'] })],
    [/^(.+) legt een dijk aan\. Zo'n golf komt er niet nog eens over$/, 'dijk', 3, m => ({ one: [m[1], 'legde', "een dijk aan. Zo'n golf zou er niet nog eens over komen"] })],
    [/^(.+) plant een rij wilgen langs de kust, tegen de golven$/, 'dijk', 2.8, m => ({ one: [m[1], 'plantte', 'een rij wilgen langs de kust, tegen de golven'] })],
    [/^(?:Boven (.+) vallen de sprinkhanen bevroren uit de lucht\. Kinderen rapen ze op|De sprinkhanen vallen bevroren uit de lucht)$/, 'bevroren', 2.4, m => ({ one: ['de sprinkhanen', 'vielen', `bevroren uit de lucht${m[1] ? ` boven ${m[1]}, en kinderen raapten ze op` : ''}`] })],
    [/^Midden in de winter smelt bij (.+) de sneeuw\. Kinderen plukken de eerste bloemen$/, 'dooi', 2.8, m => ({ one: ['midden in de winter', 'smolt', `bij ${m[1]} de sneeuw. Kinderen plukten de eerste bloemen`] })],
    [/^De zon breekt door boven (.+)\. De daken druipen$/, 'hemel', 3, m => ({ one: ['de zon', 'brak', `door boven ${m[1]}, midden in de winter. De daken dropen`] })],
    [/^In de sneeuw bij (.+) staat opeens rijp graan\. Mensen huilen van geluk$/, 'hemel', 4.5, m => ({ one: ['in de sneeuw bij ' + m[1], 'stond', 'opeens rijp graan. Mensen huilden van geluk'] })],
    [/^De maan schuift opzij\. Een ring van vuur staat aan de hemel, en één dag is het licht$/, 'hemel', 8, () => ({ one: ['de maan', 'schoof', 'opzij in de Lange Nacht. Een ring van vuur stond aan de hemel, en één dag was het licht'] })],
    [/^Uit (.+) trekken mensen door de sneeuw naar de warmte van (.+)$/, 'trek', 2.8, m => ({ one: ['uit ' + m[1], 'trokken', `mensen door de sneeuw naar de warmte van ${m[2]}`] })],
    [/^Een reusachtige (rots|sneeuwbal) begint te rollen(?: bij (.+))?$/, 'ramp', 5, m => ({ one: ['een reusachtige ' + m[1], 'begon', `te rollen${m[2] ? ' bij ' + m[2] : ''}, en niemand kon hem stoppen`] })],
    [/^(?:Een lawine dendert naar beneden|Een regen van rotsen rolt van de helling)(?: bij (.+))?$/, 'ramp', 5.5, m => ({ one: ['de berg', 'liet', `los${m[1] ? ' boven ' + m[1] : ''}, en alles kwam naar beneden`] })],
    [/^De rots ligt stil(?:, midden in (.+)\. Er staan (\d+) huizen minder| bij (.+)\. Kinderen klimmen er al op)$/, 'rots', 2.6, m => ({ one: ['de rots', 'kwam', m[1] ? `tot stilstand midden in ${m[1]}. Er stonden ${tel(+m[2])} huizen minder` : `tot stilstand bij ${m[3]}. Kinderen klommen er al gauw op`] })],
    [/^Rond de grote rots zet (.+) een kring van stenen\. Niemand weet nog wie hem daar legde$/, 'steenkring', 3.4, m => ({ one: [m[1], 'zette', 'een kring van stenen rond de grote rots. Niemand wist nog wie hem daar had gelegd'] })],
    [/^(?:Bij (.+) ontspringt een beek\. Het water zoekt zelf zijn weg|Een beek ontspringt en zoekt zelf zijn weg)$/, 'hemel', 3.6, m => ({ one: [m[1] ? 'bij ' + m[1] : 'in het lege land', 'ontsprong', 'een beek, en het water zocht zelf zijn weg'] })],
    [/^De (.+) stroomt nu langs (.+)$/, 'beek', 2.8, m => ({ one: ['de ' + m[1], 'stroomde', `voortaan langs ${m[2]}`] })],
    [/^De (.+) heeft (de zee|een meer|een rivier) gevonden$/, 'beek', 2, m => ({ one: ['de ' + m[1], 'vond', m[2]] })],
    [/^(?:Heel (.+) zweeft een tel boven de daken|In (.+) zweven (\d+) mensen een tel boven de daken)$/, 'hemel', 4, m => ({ one: ['in ' + (m[1] || m[2]), 'zweefde', m[1] ? 'iedereen een tel boven de daken' : 'een handvol mensen een tel boven de daken'] })],
    [/^(.+) legt een nieuw plein aan, op het droge$/, 'herstel', 2.8, m => ({ one: [m[1], 'legde', 'een nieuw plein aan, op het droge'] })],
    [/^(.+) verdwijnt onder water$/, 'ramp', 7, m => ({ one: [m[1], 'verdween', 'onder water. Wie kon, vluchtte naar het droge'] })],
    [/^Een straal uit de hemel snijdt een brandende geul door (.+)$/, 'ramp', 7, m => ({ one: ['een straal van vuur', 'sneed', `uit de hemel een brandende geul door ${m[1]}`] })],
    [/^De verbrande geul bij (.+) is een beek geworden\. Er zwemmen al vissen in$/, 'geulbeek', 2.4, m => ({ one: ['de verbrande geul bij ' + m[1], 'werd', 'een beek. Al gauw zwommen er vissen in'] })],
    [/^(?:Boven (.+) opent zich een zwart gat\. Alles wat los zit, vliegt erheen|Een zwart gat opent zich boven het land)$/, 'ramp', 8, m => ({ one: ['er', 'opende', `zich een zwart gat boven ${m[1] || 'het land'}. Alles wat los zat, vloog erheen`] })],
    [/^Het zwarte gat klapt dicht\. (\d+) mens(?:en)? (?:is|zijn) spoorloos$/, 'spoorloos', 3, m => ({ one: ['het zwarte gat', 'klapte', `dicht. ${+m[1] === 1 ? 'Eén mens was' : cap1(tel(+m[1])) + ' mensen waren'} spoorloos`] })],
    [/^Rond de kuil van het zwarte gat groeit een kring van paddenstoelen(?:\. In (.+) durft niemand erin te stappen)?$/, 'kring', 2.4, m => ({ one: ['rond de kuil van het zwarte gat', 'groeide', `een kring van paddenstoelen${m[1] ? `. In ${m[1]} durfde niemand erin te stappen` : ''}`] })],
    [/^De grond (?:onder (.+) zakt weg|zakt weg en laat een diep gat achter)$/, 'ramp', 5, m => ({ one: ['de grond', 'zakte', m[1] ? `weg onder ${m[1]}` : 'weg en liet een diep gat achter'] })],
    [/^Het zinkgat nam (\d+) mens(?:en)? mee de diepte in$/, 'verzonken', 3, m => ({ one: ['het zinkgat', 'nam', `${tel(+m[1])} ${+m[1] === 1 ? 'mens' : 'mensen'} mee de diepte in`] })],
    [/^Het zinkgat bij (.+) is volgelopen\. Kinderen leren er zwemmen$/, 'zwemgat', 2.4, m => ({ one: ['het zinkgat bij ' + m[1], 'liep', 'vol water. Kinderen leerden er zwemmen'] })],
    [/^Een zwerm sprinkhanen (?:daalt neer op (.+)|verduistert de lucht)$/, 'ramp', 5, m => ({ one: ['een zwerm sprinkhanen', m[1] ? 'daalde' : 'verduisterde', m[1] ? `neer op ${m[1]}` : 'de lucht'] })],
    [/^De sprinkhanen trekken verder\. Van de akkers van (.+) is niets over$/, 'kaal', 2.6, m => ({ one: ['de sprinkhanen', 'trokken', `verder. Van de akkers van ${m[1]} was niets over`] })],
    [/^De eieren van de sprinkhanen komen uit(?: bij (.+))?\. Een jaar later zijn ze er weer$/, 'eieren', 2.4, m => ({ one: ['de eieren van de sprinkhanen', 'kwamen', `uit${m[1] ? ' bij ' + m[1] : ''}. Een jaar later waren ze er weer`] })],
    [/^Een muur van (zand|sneeuw) rolt (?:op (.+) af|over het land)$/, 'ramp', 5, m => ({ one: ['een muur van ' + m[1], 'rolde', m[2] ? `op ${m[2]} af` : 'over het land'] })],
    // how the peoples came through a long winter
    [/^Voor de (derde|vierde|zoveelste) keer leidt (\S+) (.+) door een lange kou\. Het volk noemt (.+) voortaan (.+)$/, 'winterheld', 3.2, m => ({ one: [m[2], 'leidde', `${m[3]} voor de ${m[1]} keer door een lange kou. Het volk noemde ${m[4]} voortaan ${m[5]}`] })],
    [/^(.+) komt bijna ongeschonden door (.+?)\. Het volk noemt (.+) voortaan (.+)$/, 'winterheld', 3.2, (m, e, t) => ({ one: t.turn('held', [[inZin(m[1]), 'kwam', `bijna ongeschonden door ${m[2]}. Het volk noemde ${m[3]} voortaan ${m[4]}`], [m[3], 'heette', `voortaan ${m[4]}, want in ${inZin(m[1])} stierf bijna niemand in ${m[2]}`], [inZin(m[1]), 'had', `goed gespaard en verloor bijna niemand. ${cap1(m[3])} werd ${m[4]} genoemd`], [m[3], 'deelde', `het graan eerlijk uit, en ${inZin(m[1])} haalde het einde van ${m[2]}. Sindsdien sprak men van ${m[4]}`]]) })],
    [/^(.+) trof (.+) zwaar: van de (\d+) bewoners stierven er (\d+)$/, 'winterleed', 3.4, m => ({ one: [inZin(m[1]), 'trof', `${m[2]} zwaar: van de ${m[3]} bewoners stierven er ${m[4]}`] })],
    [/^(?:De|Het) .+ is voorbij\. In .+ stier(?:f|ven) er .+$/, 'telling', 0, () => ({ in: 1 })],
    // prayers (49_pleas.js)
    [/^De hemel verhoort het gebed van (.+?)(?: uit (.+))?$/, 'verhoord', 0.9, (m, e, t) => ({ w: t.first('verhoord') ? 2.8 : 0.9, one: ['de hemel', 'verhoorde', `het gebed van ${m[1]}${m[2] ? ' uit ' + m[2] : ''}`] })],
    [/^(.+) brak een belofte aan de hemel en werd getroffen door de bliksem$/, 'woordbreuk', 2.6, m => ({ one: [m[1], 'brak', 'een belofte aan de hemel en werd getroffen door de bliksem'] })],
    [/^(.+) bad tot de hemel en kreeg de bliksem als antwoord$/, 'strafbed', 2.6, m => ({ one: [m[1], 'bad', 'tot de hemel en kreeg de bliksem als antwoord'] })],
    [/^(.+) houdt woord en eert de hemel in (.+)$/, 'woord', 1.8, m => ({ one: [m[1], 'hield', `woord en eerde de hemel in ${m[2]}`] })],
    [/^De zandstorm heeft een goudader blootgelegd bij (.+)$/, 'zandgoud', 2.6, m => ({ one: ['de zandstorm', 'legde', `een goudader bloot bij ${m[1]}`] })],
    [/^Op de vulkaangrond bij (.+) groeit alles twee keer zo hoog$/, 'zegenas', 2.2, m => ({ one: ['op de vulkaangrond bij ' + m[1], 'groeide', 'alles twee keer zo hoog'] })],
    [/^De vloed liet vette klei achter: de akkers van (.+) doen het beter dan ooit$/, 'zegenklei', 2.2, m => ({ one: ['de vloed', 'liet', `vette klei achter, en de akkers van ${m[1]} deden het beter dan ooit`] })],
    [/^Liefde hangt in de lucht: (\d+) nieuwe paren(?: in (.+))?$/, 'hemel', 4, m => ({ one: ['er', 'hing', `liefde in de lucht${m[2] ? ' van ' + m[2] : ''}. ${cap1(tel(+m[1]))} paren vonden elkaar`] })],
    [/^(.+) bouwt een heiligdom, uit dank voor (.+)$/, 'hemel', 3, m => ({ one: [m[1], 'bouwde', `een heiligdom, uit dank voor ${m[2]}`] })],
    [/^In (.+) staan de wiegen op een rij: (\d+) kinderen in korte tijd$/, 'wiegen', 2.6, m => ({ one: ['in ' + m[1], 'stonden', `de wiegen op een rij. ${cap1(tel(+m[2]))} kinderen kwamen er in korte tijd bij`] })],
    [new RegExp(`^(.+?) van ((?:${RIJKT}) .+?) (${Object.keys(BELEID).join('|')})$`), 'beleid', 0.9, m => ({ one: [`${lc(m[1])} van ${m[2]}`, ...split(BELEID[m[3]])] })],
    ...(typeof SEA_TELL === 'undefined' ? [] : SEA_TELL),      // the sea (37_sea.js)
    ...(typeof HANZE_TELL === 'undefined' ? [] : HANZE_TELL),      // trading cities and their league (45_hanze.js)
    ...(typeof SAMEN_TELL === 'undefined' ? [] : SAMEN_TELL),      // peoples living together (39_samen.js)
    [/^(.+) wordt (.+)$/, 'omslag', 3, m => ({ one: [m[1], 'werd', m[2]] })],      // very general, so it comes last
  ];
  /* how each people founds a village: (who, name, woman) => choices of [who, verb, rest] */
  const STICHT = [
    (p, n) => [[p, 'legde', `de eerste steen van ${n}`], [p, 'sloeg', `de eerste palen van ${n} in de grond`], [p, 'stichtte', `het dorp ${n}`]],
    (p, n) => [[p, 'vond', `een open plek in het woud en noemde die ${n}`], [p, 'liet', `tussen de oudste bomen ${n} ontstaan`]],
    (p, n) => [[p, 'stak', `het eerste smidsvuur van ${n} aan`], [p, 'hakte', `de poort van ${n} uit de rots`]],
    (p, n) => [[p, 'plantte', `een paal met schedels in de grond en noemde die plek ${n}`], [p, 'brulde', `dat deze grond voortaan ${n} heette. Niemand sprak dat tegen`]],
    (p, n, f) => [[p, 'groef', `het eerste hol van ${n}`], [p, 'zette', `${f ? 'haar' : 'zijn'} muts neer op een heuveltje: hier kwam ${n}`]],
  ];
  /* the few present-tense words that events can carry along */
  const verl = s => s.replace(/\bvindt de dood\b/, 'vond de dood').replace(/\bwordt verbannen\b/, 'werd verbannen').replace(/\bmoet voortaan zelf op het veld werken\b/, 'moest voortaan zelf op het veld werken').replace(/\broept de dorpen op tot opstand\b/, 'riep de dorpen op tot opstand').replace(/\berkent dat niet\b/, 'wilde dat niet erkennen');
  function dood(how, age) {
    const j = `${age} jaar oud`; if (/ouderdom/.test(how)) return age % 3 === 0 ? ['stierf', `na een lang leven van ${age} jaar`] : age % 3 === 1 ? ['sloot', `voorgoed de ogen, ${j}`] : ['stierf', `oud en moe, na ${age} jaar`];
    if (/kraambed/.test(how)) return ['stierf', `in het kraambed, pas ${j}`]; if (/honger/.test(how)) return ['stierf', `van de honger, ${j}. Van een kroon kun je niet eten`]; if (/bliksem/.test(how)) return ['werd', `door de bliksem getroffen, ${j}. Sommigen zagen er een teken in`];
    const [v, r] = split(how.trim()); return [v, r ? `${r}, ${j}` : `, ${j}`];
  }

  /* ---- recognising: every line of the annals becomes an event with a kind, a weight and a way to tell it ---- */
  function read(A) {
    const seen = new Set(), cnt = {}, out = [];
    for (const a of A) {
      const e = { t: a[0], y: Math.floor(a[0] / YEAR) + 1, text: kaal(a[2]), x: a[3], yy: a[4], imp: a[5], who: a[6] || 0, race: a[7] === undefined ? -1 : a[7], f: a[8] || 0, kind: 'rest', w: a[5] >= 3 ? 3 : 1, one: null, nr: out.length };
      const T = { first: k => { if (seen.has(k)) return false; seen.add(k); return true; }, v: c => c[(hash2(e.t, e.x * 3 + e.yy) * c.length) | 0], turn: (k, c) => { const n = cnt[k] = (cnt[k] || 0) + 1; return c[(n - 1) % c.length]; } };       /* turn: one after the other, so nothing is told twice in the same words */
      for (const [re, kind, w, fn] of R) { const m = re.exec(e.text); if (!m) continue; e.kind = kind; e.w = w; Object.assign(e, fn(m, e, T)); break; }
      if (e.kind === 'stad') e.w = seen.size < 60 && T.first('stad' + e.race) ? 5 : 2.4; out.push(e);
    }
    return out;
  }
  const hoelang = d => { const n = Math.round(d / YEAR); return n < 1 ? 'nog voor het jaar om was' : n === 1 ? 'na een jaar' : `na ${tel(n)} jaar`; };
  /* everything that belongs to one war becomes one story */
  function saga(e, E) {
    const has = q => q.a === e.a || q.a === e.b || q.b === e.a || q.b === e.b, both = q => (q.a === e.a && q.b === e.b) || (q.a === e.b && q.b === e.a); const end = E.find(q => q.t >= e.t && q !== e && ((q.kind === 'einde' && both(q)) || (q.kind === 'val' && (q.a === e.a || q.a === e.b)))); const t1 = end ? end.t : 1e15;
    const boven = end && end.kind === 'einde' && E.find(q => q !== end && q.kind === 'einde' && (q.sky || q.angst) && both(q) && Math.abs(q.t - end.t) < 3); if (boven) { boven.in = 1; end.sky = end.sky || boven.sky; end.angst = boven.angst; }      // the peace came from above: told once
    const mid = E.filter(q => q.t >= e.t && q.t <= t1 && q !== e && q !== end && !q.in && ((q.kind === 'hulp' && (q.b === e.a || q.b === e.b)) || (/^(aanval|verover|vlucht|slag|slagorde|slagteken)$/.test(q.kind) && has(q)) || q.kind === 'leger')); mid.forEach(q => { q.in = 1; }); if (end && end.kind === 'einde') end.in = 1;
    const s = [], why = REDEN[e.why] || e.why; s.push(`Het begon met ${why}.`); const hulp = mid.filter(q => q.kind === 'hulp'); if (hulp.length) s.push(`${lijst([...new Set(hulp.map(q => q.a))])} ${hulp.length > 1 ? 'kozen' : 'koos'} de kant van ${hulp[0].b}.`);
    const big = mid.filter(q => q.kind === 'leger').sort((p, q) => q.n - p.n)[0], won = [...new Map(mid.filter(q => q.kind === 'verover').map(q => [q.to, q])).values()], att = [...new Set(mid.filter(q => q.kind === 'aanval').map(q => q.to))].filter(n => !won.some(q => q.to === n)); if (big && big.n > 9) s.push(`Uit ${big.from} trokken ${big.n} krijgers op.`); const slag = mid.filter(q => q.kind === 'slag').sort((p, q) => q.n - p.n).slice(0, 3).sort((p, q) => p.t - q.t); slag.forEach((q, i) => { const g = mid.find(z => z.kind === 'slagteken' && z.t <= q.t && q.t - z.t < YEAR / 4); s.push(`${i ? 'Daarna won' : 'Toen won'} ${q.a} de ${q.slag}${q.n > 1 ? `, waar ${tel(q.n)} krijgers vielen` : ''}${g ? '. Wie erbij was, zwoer dat de hemel had meegevochten' : ''}.`); });
    const plek = new Set(mid.filter(q => q.kind === 'aanval').map(q => q.to)), bel = E.filter(q => q.kind === 'beleg' && !q.in && q.t >= e.t && q.t <= t1 + 1 && plek.has(q.to)); bel.forEach(q => { q.in = 1; }); bel.sort((p, q) => q.w - p.w).slice(0, 3).sort((p, q) => p.t - q.t).forEach(q => s.push(q.zin)); if (won.length) { const by = [...new Set(won.map(q => q.a))]; s.push(by.length === 1 ? `${lijst(won.map(q => q.to))} ${won.length > 1 ? 'vielen' : 'viel'} in handen van ${by[0]}.` : `${lijst(won.map(q => q.to))} wisselden van eigenaar.`); } const lot = E.filter(q => q.kind === 'lot' && !q.in && q.t >= e.t && q.t <= t1 + 1 && won.some(z => z.to === q.to)); lot.forEach(q => { q.in = 1; }); lot.sort((p, q) => q.w - p.w).slice(0, 2).sort((p, q) => p.t - q.t).forEach(q => s.push(q.zin)); if (att.length) s.push(att.length > 1 ? `Om ${lijst(att.slice(0, 3))} werd zwaar gevochten, zonder dat de muren braken.` : `Voor ${att[0]} werd zwaar gevochten, maar het hield stand.`);
    const now = !end && S.wars.some(w => { const a = S.rById.get(w.a), b = S.rById.get(w.b); return a && b && ((a.name === e.a && b.name === e.b) || (a.name === e.b && b.name === e.a)); }), lang = end ? hoelang(end.t - e.t) : '';
    if (end && end.sky) s.push(`Toen greep de hemel in: de wapens werden zwaar als lood, en ${lang} was het vrede.`); else if (end && end.angst) s.push(`Toen ging er een tweede zon op, en ${lang} legden beide kanten uit angst de wapens neer.`); else if (end && end.kind === 'val') s.push(`Het eindigde ${lang}, toen er van ${end.a} niets meer over was.`); else if (end) { const d = end.n ? `${end.n === 1 ? 'Er was één dode gevallen' : `Er waren ${tel(end.n)} doden gevallen`}` : 'Er was geen druppel bloed gevloeid'; s.push(end.win ? `${cap1(lang)} gaf ${end.b} zich gewonnen. ${d}.` : `${cap1(lang)} sloten ze vrede. ${d}, en ${end.cijns ? `${end.cijns} betaalde voortaan schatting` : 'niemand had gewonnen'}.`); } else if (now) s.push('De strijd is nog altijd niet beslist.');
    e.tail = s; e.w = 6 + won.length * 1.5 + slag.length * 0.6 + Math.min(1.6, bel.length * 0.5) + (end && end.n > 12 ? 1.5 : 0) + (end && end.sky ? 1 : 0); e.long = 1; e.one = [e.a, 'verklaarde', `de oorlog aan ${e.b}`]; return e;
  }

  const LEAD0 = ['Nog datzelfde jaar', 'Kort daarna', 'In dezelfde tijd', ''], SEIZ = ['Die lente', 'Die zomer', 'Die herfst', 'Die winter'], LEADL = { winter: ['Midden in de sneeuw', 'Kort daarna', 'Diezelfde winter', ''], nacht: ['Midden in het donker', 'Kort daarna', 'Nog altijd zonder zon', ''] };
  function when(e, prev, st) { // the words before a sentence; never the same twice in a row
    const d = e.y - prev.y; let c; if (!st.n) c = [`In het jaar ${e.y}`]; else if (d === 0) { const q = Math.floor((e.t % YEAR) / DAY), pq = Math.floor((prev.t % YEAR) / DAY), L = e.lt ? '' : tijdBij(e.t); c = LEADL[L] || (L === 'gewoon' && q !== pq ? [SEIZ[q], 'Kort daarna', SEIZ[q], ''] : LEAD0); } else if (d === 1) c = ['Een jaar later', 'Het jaar daarop', 'Het volgende jaar']; else if (d <= 6) c = [`${cap1(tel(d))} jaar later`, `In het jaar ${e.y}`, `Na ${tel(d)} jaar`]; else c = [`Pas in het jaar ${e.y}`, `${cap1(tel(d))} jaar later, in ${e.y},`];
    let i = (hash2(e.t, e.x + st.n) * c.length) | 0; if (c[i] === st.last && c.length > 1) i = (i + 1) % c.length; st.last = c[i]; st.n++; return c[i];
  }
  const zin = (lead, [s, v, r = '']) => { const rr = r ? (r.startsWith(',') ? r : ' ' + r) : ''; let z = lead ? `${lead} ${v} ${s}${rr}` : `${s} ${v}${rr}`; z = lid(z.replace(/^(.+?),? (\S+) er er /, '$1 $2 er ')); return cap1(z) + (/[.!?]$/.test(z) ? '' : '.'); };

  /* splits the years into chapters and tells the events of each chapter */
  const vertel = function () {
    const A0 = S.annals && S.annals.length ? S.annals : S.log.filter(l => l.imp >= 2).map(l => [l.t, l.k, l.text, l.x, l.y, l.imp]).sort((a, b) => a[0] - b[0]); if (!A0.length) return [];
    const now = yearNow(), E = read(A0), later = new Map(); for (const e of E) if (e.kind === 'oorlog') saga(e, E); for (const e of E) if (e.kind === 'kroon' && e.who) later.set(e.who, e);
    for (const e of E) if (e.kind === 'kind' && e.who && later.has(e.who)) { const l = later.get(e.who); if (l.t > e.t) { e.w = 2.2; e.one = [e.name, 'werd', `geboren, kind van ${e.pa}. Niemand kon weten dat dit kind ooit over ${l.r} zou regeren`]; } }
    for (const e of E) if (e.kind === 'dood' && e.r) { const q = E.find(z => z.kind === 'kroon' && !z.in && Math.abs(z.t - e.t) <= 2 && z.r === e.r && z.na); if (q) { q.in = 1; e.tail = [q.na(e.f)]; e.w = Math.max(e.w, q.w + 0.8); } }
    for (const e of E) if (e.kind === 'opstand' || e.kind === 'vrijland') for (const q of E) if (q.kind === 'rijk' && Math.abs(q.t - e.t) < 3) q.in = 1;     // a civil war already tells that a new realm was born
    for (const e of E) if (e.kind === 'opstand' && e.dorp) { const q = E.filter(z => z.kind === 'wrok' && z.grond && z.t <= e.t && e.t - z.t < YEAR * 25 && e.dorp.includes(z.dorp[0])).pop(); if (q) { q.in = 1; e.tail = [...(e.tail || []), q.grond(e.dorp.length > 1 ? q.dorp[0] : '')]; } }     // why they had had enough
    const popOp = t => { let b = null; for (const h of S.hist) { if (h.t <= t + 1) b = h; else break; } return b ? b.n : 0; }, popAt = y => popOp((y - 1) * YEAR);
    // the end of a long winter or night: how long it was and what it cost
    { let w = null, nacht = 0; for (const e of E) { if (e.kind !== 'lang') continue; if (KOUD[e.lt]) { if (!w) { w = e; nacht = 0; } if (e.lt === 'nacht') nacht = 1; continue; } if (!w) continue; const n = Math.max(1, Math.round((e.t - w.t) / YEAR)), p0 = popOp(w.t), p1 = popOp(e.t), d = p0 - p1, toen = w.lt === 'nacht' ? 'toen de zon verdween' : 'toen de eerste sneeuw viel', erg = d > 0 && d > p0 * 0.05; e.tail = [`De ${nacht ? 'kou' : 'winter'} had ${tel(n)} jaar geduurd.`]; if (p0 > 4) e.tail.push(erg ? (d === 1 ? `Er leefde één ziel minder dan ${toen}.` : `Er leefden ${tel(d)} zielen minder dan ${toen}.`) : p1 > p0 * 1.08 ? `Toch leefden er meer zielen dan ${toen}.` : 'De meesten hadden het gered.'); if (erg) e.w = Math.max(e.w, 3 + Math.min(4, d / p0 * 12)); w = null; } }
    const eras = E.filter(e => (e.kind === 'tijd' && e.w > 5) || KOUD[e.lt]).map(e => e.y), step = now > 600 ? 60 : now > 300 ? 45 : now > 120 ? 32 : 22, cuts = [1]; for (let y = 2, last = 1; y <= now; y++) if (y - last >= step || (y - last >= step * 0.6 && eras.includes(y))) { cuts.push(y); last = y; } if (cuts.length > 1 && now - cuts[cuts.length - 1] < step * 0.3) cuts.pop();
    const used = new Set(), out = [], kies = (a, s) => a[(hash2(s | 0, a.length * 7 + 3) * a.length) | 0];
    cuts.forEach((from, c) => {
      const lastC = c === cuts.length - 1, to = lastC ? now : cuts[c + 1] - 1, ev = E.filter(e => e.y >= from && e.y <= to); if (!ev.length && !lastC) return;
      const p0 = popAt(from), p1 = lastC ? S.people.length : popAt(to + 1), P = [], add = (s, e) => P.push({ s, x: e ? e.x : undefined, y: e ? e.yy : undefined, t: e ? e.t : 0 });
      const nu = tijdBij((from - 1) * YEAR + 1), T1 = titel(ev, c, p0, p1, E.filter(e => e.y <= to)).find(q => !used.has(q)) || `De jaren ${from} tot ${to}`; used.add(T1);
      if (c === 0) add(kies(['In het begin was er alleen water, steen en woud. Er was niemand om er een naam aan te geven.', 'Eerst waren er alleen de zee, de bergen en het geluid van de wind.', 'Voordat iemand de jaren telde, hoorde het land aan de dieren.'], S.seed)); else add(p0 ? kies([`Het was het jaar ${from}. Er leefden ${fmt(p0)} zielen in de wereld${p1 > p0 * 1.3 ? ', en dat werden er snel meer' : p1 < p0 * 0.85 ? ', maar niet voor lang' : ''}.`, `Wie in het jaar ${from} op een heuvel stond, zag ${nu === 'nacht' ? 'alleen de lichtjes' : nu === 'winter' ? 'witte velden en de rook' : 'de rook'} van ${p0 > 120 ? 'veel haarden' : 'een paar haarden'}. De wereld telde ${fmt(p0)} zielen.`, `Toen het jaar ${from} aanbrak, leefden er ${fmt(p0)} zielen${p1 > p0 * 1.3 ? '. Het zouden er snel meer worden' : ''}.`, nu === 'nacht' ? `${fmt(p0)} zielen stonden op in het donker, op de eerste dag van het jaar ${from}.` : nu === 'dag' ? `${fmt(p0)} zielen leefden er in het jaar ${from}, onder een zon die niet onderging.` : `${fmt(p0)} zielen zagen de zon opkomen op de eerste dag van het jaar ${from}.`], from) : `Het was het jaar ${from} en de wereld was leeg.`);
      // what is worth telling: the heaviest events, the rest is summed up
      let tell = ev.filter(e => !e.in && (e.one || e.list)).map(e => [e.w + hash2(e.t, e.x + 5) * 1.2, e]).filter(q => q[0] >= 1.9).sort((a, b) => b[0] - a[0]).slice(0, lastC ? 18 : 14).map(q => q[1]).sort((a, b) => a.t - b.t || a.nr - b.nr);
      // neighbours of the same kind become one sentence
      const G2 = []; for (const e of tell) { const g = e.list && G2.length ? G2.slice(-3).find(q => q.list && q.kind === e.kind && e.y - q.y <= (e.kind === 'stad' ? 4 : 3)) : null; if (g) { if (!g.list.includes(e.list[0])) g.list.push(e.list[0]); } else G2.push(e.list ? Object.assign({}, e, { list: e.list.slice() }) : e); }
      const st = { n: 0, last: '' }; let buf = [], len = 0, anchor = null, prev = { y: from, t: 0 }; const flush = () => { if (buf.length) add(buf.join(' '), anchor); buf = []; len = 0; anchor = null; };
      for (const e of G2) {
        const parts = e.list && (e.list.length > 1 || !e.one) ? e.z(e.list) : e.one, w0 = when(e, prev, st), lead = /(^|, )na /.test(parts[2] || '') ? w0.replace(/^Na (.+) jaar$/, (q, n) => `${cap1(n)} jaar later`) : w0, s = [zin(lead, parts), ...(e.tail || []).map(lid)].join(' '); if (e.long || (len && len + s.length > 430)) flush(); if (!anchor && (e.x || e.yy)) anchor = e; buf.push(s); len += s.length; prev = e; if (e.long || len > 330) flush();
      } flush();
      const k = ev.filter(e => e.kind === 'kind').length, tr = ev.filter(e => e.kind === 'trouw').length, h = ev.filter(e => e.kind === 'handel').length, more = []; if (k > 2) more.push(`${k > 12 ? fmt(k) : tel(k)} vorstenkinderen geboren`); if (tr > 1) more.push(`${tel(tr)} bruiloften gevierd waar men jaren later nog over sprak`);
      if (more.length) add(`Intussen ging het gewone leven door. Er werden ${more.join(' en ')}.${h > 2 ? ` Tussen ${tel(h)} paren van dorpen begon handel.` : ''}`);
      if (!lastC) add(p1 > p0 * 1.2 ? kies([`Toen deze jaren voorbij waren, telde de wereld ${fmt(p1)} zielen.`, `Zo groeiden de volkeren, tot er ${fmt(p1)} zielen leefden.`], from) : p1 < p0 * 0.85 ? `Aan het eind waren er nog ${fmt(p1)} zielen over.` : kies(['En de seizoenen draaiden verder.', 'De vuren bleven branden.', 'Wat er komen zou, wist nog niemand.'], from));
      else slot(add, now);
      out.push({ title: T1, from, to, text: P });
    });
    return out;
  };

  /* chapter titles, the most telling first */
  function titel(ev, c, p0, p1, alles) {
    const top = k => ev.filter(e => e.kind === k && !e.in).sort((a, b) => b.w - a.w)[0], n = k => ev.filter(e => e.kind === k).length, T = [], war = top('oorlog'), val = top('val'), ramp = ev.filter(e => e.kind === 'ramp'), om = top('omslag'), gel = ev.filter(e => e.kind === 'geloof' && e.w > 4);
    // the long times name a chapter when the sun stayed away, or when a winter was the first one or a hard one; a golden age needs a rich realm, a city and peace
    const koud = k => ev.find(e => e.lt === k), kil = koud('winter'), hard = kil && (kil.w > 5 || ev.some(e => e.kind === 'lang' && e.tail && e.w > 4)), gouden = !n('oorlog') && !n('honger') && p1 >= p0 && alles.some(e => e.kind === 'tijd' && /Gouden Eeuw/.test(e.text)) && alles.some(e => e.kind === 'grootstad');
    if (c === 0) T.push('De eerste vuren', 'Het begin'); if (koud('nacht')) T.push('De Lange Nacht', 'Toen de zon wegbleef', 'Het jaar zonder ochtend'); if (gouden) T.push('De gouden eeuw'); if (hard) T.push('De Lange Winter', 'De winter die bleef'); if (val) T.push(`De val van ${lidw(val.a)}`); if (n('oorlog') > 3) T.push('Jaren van zwaard en vuur', 'Bloed op de grens'); if (ramp.length > 1) T.push('De toorn van de hemel', 'Rampjaren', 'Toen de aarde beefde'); if (war && war.w > 7) T.push(`De oorlog tegen ${lidw(war.b)}`); if (om && om.w > 4) T.push('Het volk staat op', 'Een ander bewind'); if (n('honger') > 1) T.push('De magere jaren'); if (n('hemel') > 3) T.push('Tekens aan de hemel', 'De hand van de hemel'); if (gel.length > 1) T.push('De tijd van de profeten', 'Stemmen in de nacht'); if (war) T.push('Oorlog aan de horizon', 'De wapens uit de kast', `De twist met ${lidw(war.b)}`);
    const era = ev.find(e => e.kind === 'tijd' && e.w > 5); if (era) { const m = /betreedt de (Bronstijd|IJzertijd|Middeleeuwen|Gouden Eeuw)/.exec(era.text); if (m) T.push(m[1] === 'Bronstijd' ? 'Het geheim van het brons' : m[1] === 'IJzertijd' ? 'IJzer en vuur' : m[1] === 'Middeleeuwen' ? 'Torens en poorten' : 'De eerste rijkdom'); } if (kil) T.push('Jaren van sneeuw', 'Wat onder de sneeuw lag'); if (p1 > p0 * 1.35) T.push('De jaren van groei', 'Volle dorpen', 'Kinderen in alle straten'); if (!war) T.push('De lange vrede', 'Stille jaren', 'Een tijd van rust'); T.push('Kronen en karavanen', 'Het rad draait door', 'Tussen oorlog en handel', 'Zonen en dochters', 'Wegen door het woud', 'Wat de ouden vertelden'); return T;
  }
  /* the last page: how things stand now, with the oldest living soul as witness */
  function slot(add, now) {
    if (!S.people.length) { add(`Het is het jaar ${now}. Er leeft niemand meer die dit kan navertellen.`); return; }
    const old = S.people.filter(p => p.town).sort((a, b) => ageOf(b) / RACES[b.race].life - ageOf(a) / RACES[a.race].life)[0]; if (old && ageOf(old) > RACES[old.race].life * 0.62) { const t = S.tById.get(old.town), er = t && old.born < t.founded, hij = old.male ? 'Hij' : 'Zij'; add(`De oudste van nu is ${fullName(old)} uit ${t ? t.name : 'de wildernis'}, ${Math.floor(ageOf(old))} jaar oud. ${er ? `${hij} was er al toen het dorp nog niet bestond.` : old.kids.length > 2 ? `${hij} heeft ${tel(old.kids.length)} kinderen en vertelt graag over vroeger.` : `Wie iets over vroeger wil weten, gaat bij ${old.male ? 'hem' : 'haar'} langs.`}`, { x: old.x | 0, yy: old.y | 0, t: 0 }); }
    const r = S.realms.slice().sort((a, b) => (b.pop || 0) - (a.pop || 0))[0], k = r && S.pById.get(r.ruler), v = S.towns.length, lang = typeof ageNow === 'function' && ageNow() !== 'gewoon' ? AGES[ageNow()].kort : ''; add(`${lang ? `En nu is het jaar ${now} aangebroken, het ${nde(ageYear())} van ${lang}` : `En nu is het ${SEASON_NAMES[seasonNow()].toLowerCase()} in het jaar ${now}`}. Er leven ${fmt(S.people.length)} zielen${v ? ` in ${tel(v)} ${v === 1 ? 'dorp' : 'dorpen'}` : ', en nog geen enkel dorp'}.${r && S.realms.length > 1 ? ` Het machtigst is ${rN(r)}${k ? `, waar ${jobName(k)} ${k.name} regeert` : ''}.` : r && k ? ` ${cap1(jobName(k))} ${k.name} regeert over ${rN(r)}.` : ''}${S.wars.length ? ' Er woedt oorlog.' : ' Er is vrede, voor nu.'}`);
  }
  vertel.kent = text => R.some(q => q[0].test(kaal(text)));      // does the storyteller understand this line of news?
  return vertel;
})();

/* ---- then and now: every second year the map is remembered, so that the player can watch borders and towns come and go ----
   one row per village: [id, x, y, people, realm colour, race, 1 = capital, name, realm name (capitals only)] */
function snapMap() {
  const y = yearNow(); if (!S.maps) S.maps = []; const M = S.maps, L = M.length ? M[M.length - 1].y : -9; if (y < L + (y < 20 ? 1 : 2)) return;
  M.push({ y, n: S.people.length, w: S.wars.map(w => [w.a, w.b]), t: S.towns.map(t => { const r = S.rById.get(t.realm), c = r && r.cap === t.id ? 1 : 0; return [t.id, Math.round(t.x), Math.round(t.y), t.people.length, r ? r.color : -1, t.race, c, t.name, c ? r.name : '']; }) });
  if (M.length > 160) S.maps = M.filter((m, i) => i % 2 === 0 || i > M.length - 40);
}
{ const f = histPoint; histPoint = function () { f(); snapMap(); }; }
