'use strict';
/* Simulation base: the state S, building types, jobs, small shared helpers. */

let S = null;

/* ---- buildings ---- */
const BT = {
  fire:     { n: 'dorpsplein', w: 1, h: 1, cost: { wood: 2 }, work: 4, solid: 0 },
  house:    { n: 'huis', w: 2, h: 2, cost: {}, work: 0, solid: 1 },
  store:    { n: 'voorraadschuur', w: 2, h: 2, cost: { wood: 12 }, work: 16, solid: 1 },
  field:    { n: 'akker', w: 2, h: 2, cost: {}, work: 4, solid: 0 },
  fish:     { n: 'vissershut', w: 2, h: 2, cost: { wood: 10 }, work: 14, solid: 1 },
  mine:     { n: 'mijn', w: 2, h: 2, cost: { wood: 14 }, work: 26, solid: 1 },
  temple:   { n: 'tempel', w: 3, h: 3, cost: { wood: 20, stone: 14 }, work: 48, solid: 1 },
  hall:     { n: 'raadhuis', w: 3, h: 3, cost: { wood: 26, stone: 12 }, work: 46, solid: 1 },
  smith:    { n: 'smederij', w: 2, h: 2, cost: { wood: 12, stone: 10 }, work: 28, solid: 1 },
  market:   { n: 'markt', w: 3, h: 2, cost: { wood: 18 }, work: 24, solid: 1 },
  barracks: { n: 'kazerne', w: 3, h: 2, cost: { wood: 20, stone: 8 }, work: 34, solid: 1 },
  inn:      { n: 'herberg', w: 2, h: 2, cost: { wood: 18, stone: 4 }, work: 30, solid: 1 },
  school:   { n: 'school', w: 2, h: 2, cost: { wood: 16, stone: 8 }, work: 30, solid: 1 },
  mill:     { n: 'molen', w: 2, h: 2, cost: { wood: 20, stone: 10 }, work: 36, solid: 1 },
  tower:    { n: 'wachttoren', w: 1, h: 1, cost: { wood: 6, stone: 12 }, work: 24, solid: 1 },
  well:     { n: 'waterput', w: 1, h: 1, cost: { stone: 5 }, work: 10, solid: 1 },
  port:     { n: 'haven', w: 2, h: 2, cost: { wood: 24, stone: 6 }, work: 36, solid: 1 },
  statue:   { n: 'standbeeld', w: 1, h: 1, cost: { stone: 16 }, work: 26, solid: 1 },
  shrine:   { n: 'heiligdom', w: 1, h: 1, cost: { stone: 4 }, work: 10, solid: 1 },
};
const HOUSE = [
  { cap: 4, cost: { wood: 5 }, work: 7, era: 0, n: ['tent', 'bladtent', 'steenhol', 'huidentent', 'paddenstoeltje'] },
  { cap: 6, cost: { wood: 13 }, work: 18, era: 0, n: ['hut', 'boomhuisje', 'stenen hut', 'bottenhut', 'paddenstoelhuis'] },
  { cap: 8, cost: { wood: 12, stone: 10 }, work: 32, era: 1, n: ['huis', 'boomhuis', 'dwergenhuis', 'langhuis', 'dubbele paddenstoel'] },
  { cap: 11, cost: { wood: 18, stone: 24, gold: 1 }, work: 54, era: 3, n: ['herenhuis', 'kristalhuis', 'stenen hal', 'vesting', 'zwammenvilla'] },
];
const RES = { food: 'voedsel', wood: 'hout', stone: 'steen', iron: 'erts', gold: 'goud', tools: 'gereedschap', arms: 'wapens' };
const ERAS = [{ n: 'Steentijd', k: 0 }, { n: 'Bronstijd', k: 60 }, { n: 'IJzertijd', k: 220 }, { n: 'Middeleeuwen', k: 620 }, { n: 'Gouden Eeuw', k: 1500 }];
const bName = b => b.type === 'house' ? HOUSE[b.tier].n[b.race] : b.type === 'hall' && b.tier ? (b.race === RACE_ORC ? 'fort' : b.race === RACE_ELF ? 'paleis' : b.race === RACE_GNOME ? 'grote stronk' : 'kasteel') : b.type === 'temple' && b.tier ? 'kathedraal' : b.kind ? CROP[b.kind].n: BT[b.type].n;

/* ---- jobs, traits, actions ---- */
const JOBS = {
  '': ['nog geen beroep', 'nog geen beroep'], kind: ['jongen', 'meisje'], oud: ['oude wijze', 'oude wijze'], nomad: ['zwerver', 'zwerfster'],
  boer: ['boer', 'boerin'], hout: ['houthakker', 'houthakster'], bouw: ['bouwer', 'bouwster'], mijn: ['mijnwerker', 'mijnwerkster'], vis: ['visser', 'visster'], jacht: ['jager', 'jaagster'],
  zoek: ['verzamelaar', 'verzamelaarster'], smid: ['smid', 'smid'], handel: ['handelaar', 'handelaarster'], priest: ['priester', 'priesteres'], soldaat: ['soldaat', 'krijgsvrouw'], leider: ['dorpshoofd', 'dorpshoofd'],
  vorst: ['koning', 'koningin'], leraar: ['leraar', 'lerares'], genees: ['genezer', 'genezeres'], waard: ['waard', 'waardin'], bard: ['minstreel', 'minstreel'], profeet: ['profeet', 'profetes'],
};
const RULER = [['koning', 'koningin'], ['woudheer', 'woudvrouwe'], ['bergkoning', 'bergkoningin'], ['krijgsheer', 'krijgsvrouwe'], ['oudste', 'oudste']];
const TRAITS = {
  vroeg: 'ochtendmens', laat: 'nachtbraker', ijver: 'hardwerkend', lui: 'lui', dapper: 'dapper', laf: 'schuchter', vroom: 'vroom', twijfel: 'twijfelaar', vriend: 'hartelijk', drift: 'driftig', ambitie: 'ambitieus',
  wijs: 'wijs', sterk: 'sterk', teer: 'teer', kunst: 'kunstzinnig', gulzig: 'gulzig', dromer: 'dromerig', handig: 'handig', charm: 'charmant', zwerf: 'zwerflustig', vrede: 'vredelievend', wreed: 'meedogenloos', groen: 'natuurvriend', zuinig: 'zuinig',
};
const TCLASH = [['vroeg', 'laat'], ['ijver', 'lui'], ['dapper', 'laf'], ['vroom', 'twijfel'], ['sterk', 'teer'], ['vrede', 'wreed'], ['vrede', 'drift'], ['vriend', 'wreed'], ['gulzig', 'zuinig']];
const A = { IDLE: 0, WALK: 1, SLEEP: 2, EAT: 3, CHOP: 4, MINE: 5, BUILD: 6, FARM: 7, GATHER: 8, FISH: 9, HUNT: 10, LOAD: 11, TALK: 12, PRAY: 13, PREACH: 14, TRAIN: 15, FIGHT: 16, PLAY: 17, SIT: 18, TRADE: 19, SMITH: 20, RULE: 21, DANCE: 22, FLEE: 23, PLANT: 24, LEARN: 25, GUARD: 26, HEAL: 27, MUSIC: 28, MOURN: 29, DRINK: 30, SAIL: 31, HARVEST: 32, LOVE: 33 };

/* what you read in the person card, per goal: [while walking there, while doing it] */
const DOING = {
  chop: ['loopt naar een boom', 'hakt een boom om'], plant: ['gaat bomen planten', 'plant een jong boompje'], haul: ['brengt {c} naar de voorraad', 'legt {c} weg'], quarry: ['loopt naar de rotsen', 'hakt steen'], mineIn: ['loopt naar de mijn', 'werkt diep in de mijn'],
  build: ['loopt naar de bouwplaats', 'timmert aan {b}'], fetch: ['haalt bouwmateriaal', 'laadt bouwmateriaal'], bring: ['draagt materiaal naar de bouw', 'legt materiaal neer'], pave: ['gaat een weg aanleggen', 'legt een weg aan'],
  sow: ['loopt naar de akker', 'zaait de akker in'], tend: ['loopt naar de akker', 'wiedt onkruid'], reap: ['loopt naar de akker', 'oogst graan'], gather: ['gaat bessen zoeken', 'plukt bessen'], fish: ['loopt naar het water', 'staat te vissen'],
  hunt: ['sluipt achter wild aan', 'schiet op wild'], butcher: ['loopt naar de buit', 'neemt de buit mee'], eat: ['gaat eten', 'zit te eten'], sleep: ['gaat naar bed', 'slaapt'], plaza: ['loopt naar het plein', 'maakt een praatje op het plein'], talk: ['loopt naar een vriend', 'praat met {o}'],
  walk: ['maakt een wandeling', 'geniet van het uitzicht'], inn: ['loopt naar de herberg', 'drinkt iets in de herberg'], home: ['gaat naar huis', 'is thuis bij het gezin'], pray: ['gaat bidden', 'is aan het bidden'], service: ['loopt naar de tempel', 'leidt een dienst'], preach: ['trekt eropuit om te preken', 'verkondigt het geloof'],
  train: ['loopt naar het oefenveld', 'oefent met wapens'], patrol: ['loopt wacht', 'houdt de wacht'], play: ['rent achter vriendjes aan', 'speelt'], learn: ['loopt naar de les', 'zit in de les'], teach: ['loopt naar de school', 'geeft les'], rest: ['schuifelt naar het plein', 'zit te rusten'],
  trade: ['is met koopwaar op weg naar {o}', 'handelt op de markt van {o}'], tradeBack: ['keert terug van een handelsreis', 'laadt de koopwaar uit'], smithy: ['loopt naar de smederij', 'smeedt aan het vuur'], rule: ['loopt naar het raadhuis', 'bestuurt het rijk'], inspect: ['inspecteert het dorp', 'bekijkt de vorderingen'],
  dance: ['gaat naar het feest', 'danst op het plein'], flee: ['vlucht!', 'verstopt zich'], hide: ['rent naar huis om te schuilen', 'schuilt binnen'], found: ['zoekt een plek voor een nieuw dorp', 'sticht een nederzetting'], join: ['is op weg naar {o}', 'sluit zich aan bij het dorp'], wander: ['zwerft rond', 'kijkt om zich heen'],
  trek: ['trekt naar nieuw land', 'slaat het kamp op'], march: ['marcheert ten strijde', 'wacht op het bevel'], muster: ['verzamelt zich bij het leger', 'staat in het gelid'], heal: ['loopt naar een zieke', 'verzorgt {o}'], music: ['loopt naar het plein', 'speelt muziek'], mourn: ['loopt naar een graf', 'rouwt om {o}'],
  serve: ['loopt naar de herberg', 'tapt bier in de herberg'], forage: ['zoekt iets te eten', 'eet wat bessen'], douse: ['rent naar de brand', 'blust de brand'], sail: ['loopt naar de haven', 'vaart op zee'], date: ['heeft een afspraakje', 'is verliefd op {o}'],
};

/* ---- every people lives in its own way ---- */
/* what they grow. n = name, w = size in tiles, y = food per harvest, days = time to ripen at speed 1, gr = speed per season, hardy = how little weather matters, sow = must be sown again, stay = growth left after picking */
const CROP = {
  graan:     { n: 'akker',         many: 'akkers',           w: 2, y: 10,  days: 1.45, gr: [0.8, 1.1, 0.9, 0.02], hardy: 0,   sow: 1, stay: 0,    oogst: 'het graan' },
  boomgaard: { n: 'boomgaard',     many: 'boomgaarden',      w: 2, y: 9,   days: 2.2,  gr: [0.8, 0.9, 1.25, 0],   hardy: 0.4, sow: 0, stay: 0.1,  oogst: 'het fruit' },
  zwammen:   { n: 'zwammenterras', many: 'zwammenterrassen', w: 2, y: 5.5, days: 2.0,  gr: [1, 1, 1, 1],          hardy: 0.9, sow: 0, stay: 0.05, oogst: 'de zwammen' },
  zwijnen:   { n: 'zwijnenhok',    many: 'zwijnenhokken',    w: 2, y: 6,   days: 2.1,  gr: [1.1, 1.1, 1, 0.75],   hardy: 0.6, sow: 0, stay: 0.1,  oogst: 'de zwijnen' },
  moestuin:  { n: 'moestuin',      many: 'moestuinen',       w: 1, y: 2.5, days: 1.4,  gr: [1, 1, 1, 0.15],       hardy: 0.7, sow: 1, stay: 0,    oogst: 'de groente' },
};
/* share = part of the food that comes from the own crop; gather/hunt/fish = taste for it; need = from how many inhabitants a building is wanted (999 = never)
   style of the village; gap = open tiles between buildings; pave = era in which streets are cobbled; fell = may cut living trees
   war: start = eagerness to begin one, raid = small raids for loot, grudge = how slowly wrongs are forgotten, def = strength at home, ally = eagerness to make friends; tr = number of traders, deal = way of trading
   doe = own words for what they are doing */
const CULT = [
  { crop: 'graan', share: 0.8, gather: 1, hunt: 1, fish: 1.3, mine: 1, herd: ['koe', 'schaap'], fell: 1, style: 'straten', gap: 1, pave: 1,
    need: { store: 3, fish: 9, mine: 16, well: 14, shrine: 12, hall: 20, temple: 30, smith: 22, inn: 30, market: 32, barracks: 44, school: 46, mill: 30, tower: 44, port: 28, statue: 60 },
    sold: 1, start: 1, raid: 0.12, grudge: 1, def: 1, ally: 1.3, tr: 1.3, deal: 'markt', doe: {} },
  { crop: 'boomgaard', share: 0.45, gather: 2.6, hunt: 0.7, fish: 0.7, mine: 0.25, herd: [], fell: 0, style: 'los', gap: 2, pave: 3,
    need: { store: 3, fish: 16, mine: 60, well: 14, shrine: 10, hall: 22, temple: 24, smith: 40, inn: 44, market: 60, barracks: 60, school: 30, mill: 999, tower: 54, port: 36, statue: 56 },
    sold: 0.9, start: 0.45, raid: 0.5, grudge: 1.4, def: 1.15, ally: 1.1, tr: 0.8, deal: 'gift',
    doe: { chop: ['zoekt dood hout', 'sprokkelt dood hout'], sow: ['loopt naar de boomgaard', 'plant jonge fruitbomen'], tend: ['loopt naar de boomgaard', 'verzorgt de fruitbomen'], reap: ['loopt naar de boomgaard', 'plukt rijp fruit'], gather: ['zoekt noten en kruiden', 'plukt noten en kruiden'], music: ['loopt naar de open plek', 'speelt op de harp'], plaza: ['loopt naar de open plek', 'praat zachtjes onder de bomen'], patrol: ['sluipt door het bos op wacht', 'waakt over het woud'] } },
  { crop: 'zwammen', share: 0.7, gather: 0.7, hunt: 0.7, fish: 0.3, mine: 2.2, herd: [], fell: 1, style: 'dicht', gap: 1, pave: 0,
    need: { store: 3, fish: 40, mine: 7, well: 22, shrine: 18, hall: 18, temple: 34, smith: 12, inn: 24, market: 46, barracks: 40, school: 50, mill: 999, tower: 36, port: 60, statue: 44 },
    sold: 1.1, start: 0.35, raid: 0, grudge: 3, def: 1.35, ally: 0.9, tr: 1, deal: 'ding',
    doe: { sow: ['loopt naar de zwammenterrassen', 'zet jonge zwammen uit'], tend: ['loopt naar de zwammenterrassen', 'verzorgt de zwammen'], reap: ['loopt naar de zwammenterrassen', 'snijdt zwammen'], gather: ['zoekt paddenstoelen', 'plukt paddenstoelen'], music: ['loopt naar het plein', 'zingt een oud mijnlied'], inn: ['loopt naar de herberg', 'heft een pul donker bier'] } },
  { crop: 'zwijnen', share: 0.4, gather: 0.6, hunt: 2.6, fish: 0.6, mine: 0.8, herd: [], fell: 1, style: 'ruig', gap: 1, pave: 2,
    need: { store: 4, fish: 18, mine: 24, well: 26, shrine: 16, hall: 20, temple: 40, smith: 18, inn: 34, market: 70, barracks: 22, school: 90, mill: 999, tower: 13, port: 60, statue: 48 },
    sold: 1.8, start: 1.1, raid: 1, grudge: 0.8, def: 1, ally: 0.7, tr: 0.7, deal: 'ruil',
    doe: { sow: ['loopt naar het zwijnenhok', 'drijft biggen het hok in'], tend: ['loopt naar het zwijnenhok', 'voert de zwijnen'], reap: ['loopt naar het zwijnenhok', 'slacht een zwijn'], gather: ['zoekt iets eetbaars', 'graaft wortels op'], hunt: ['gaat op jacht met de bende', 'gooit een speer naar het wild'], plaza: ['loopt naar het grote vuur', 'pocht bij het grote vuur'], music: ['loopt naar het grote vuur', 'slaat op de trommels'], dance: ['stampt naar het feest', 'danst wild rond het vuur'], story: ['gaat luisteren naar een sterk verhaal', 'luistert naar de sterke verhalen van {o}'] } },
  { crop: 'moestuin', share: 0.65, gather: 1.6, hunt: 0.3, fish: 0.8, mine: 0.3, herd: [], fell: 1, style: 'knus', gap: 1, pave: 2,
    need: { store: 3, fish: 16, mine: 50, well: 12, shrine: 14, hall: 22, temple: 36, smith: 48, inn: 17, market: 40, barracks: 999, school: 32, mill: 999, tower: 999, port: 60, statue: 64 },
    sold: 0.12, start: 0, raid: 0, grudge: 0.6, def: 0.8, ally: 1.4, tr: 1.5, deal: 'snoep',
    doe: { sow: ['trippelt naar de moestuin', 'zaait radijsjes'], tend: ['trippelt naar de moestuin', 'geeft de groente water'], reap: ['trippelt naar de moestuin', 'trekt wortels uit de grond'], gather: ['zoekt honing en bessen', 'verzamelt honing en bessen'], hide: ['kruipt weg in een holletje', 'houdt zich muisstil verstopt'], plaza: ['trippelt naar het pleintje', 'kletst honderduit op het pleintje'], inn: ['trippelt naar de herberg', 'drinkt bessensap in de herberg'] } },
];
/* the words for what someone does, per people: [on the way, busy] */
const doingOf = p => CULT[p.race].doe[p.g] || DOING[p.g];
/* a ruler's policy: r.policy[key] is the time until which it lasts */
const pol = (r, k) => !!(r && r.policy && r.policy[k] > S.time);
/* what the form of government does to a realm (js/39_gov.js); 1 = nothing special */
const gov = (r, k) => typeof govMul === 'function' && r ? govMul(r, k) : 1;

/* ---- clock ---- */
const hourNow = () => (S.time % DAY) / HOUR;
const dayNow = () => Math.floor(S.time / DAY);
const seasonNow = () => dayNow() % 4;
const yearNow = () => Math.floor(S.time / YEAR) + 1;
const yearOf = t => Math.floor(t / YEAR) + 1;
const ageOf = p => (S.time - p.born) / YEAR;
const isAdult = p => S.time - p.born >= RACES[p.race].adult * YEAR;
const isOld = p => S.time - p.born > RACES[p.race].life * 0.82 * YEAR;
const has = (p, k) => p.tr.includes(k);

function newState(seed) {
  return {
    v: 1, seed, time: HOUR * 6.4, nid: 1, people: [], animals: [], buildings: [], towns: [], realms: [], faiths: [], wars: [], armies: [], treks: [], boats: [], fires: [],
    pById: new Map(), bById: new Map(), tById: new Map(), rById: new Map(), fById: new Map(), rels: new Map(), graves: new Map(),
    log: [], hist: [], names: new Set(), weather: { k: 'helder', until: DAY * 1.2, rain: 0, wind: 0.3 }, dead: 0, born: 0, killed: 0, why: {}, nextHist: 0, gods: 0, colorN: rint(REALM_COLORS.length),
  };
}

/* visual events for the renderer; ignored when nobody is drawing */
const FXQ = []; let FXON = false;
function fx(k, x, y, a, b) { if (FXON && FXQ.length < 400) FXQ.push([k, x, y, a, b]); }

/* ---- chronicle ---- */
/* imp: 1 = small, 2 = normal, 3 = big news */
function addLog(k, text, x, y, imp = 2, who = 0) {
  S.log.push({ t: S.time, k, text, x: x | 0, y: y | 0, imp, who });
  if (S.log.length > 700) { const i = S.log.findIndex(l => l.imp < 2); S.log.splice(i >= 0 && i < 500 ? i : 0, 1); }
  if (typeof onLog === 'function') onLog(S.log[S.log.length - 1]);
}
function life(p, text) { p.hist.push({ t: S.time, text }); if (p.hist.length > 14) p.hist.splice(1, 1); }

/* ---- neighbourhood grid for people and animals ---- */
const GR = { cell: 6, w: 0, h: 0, head: null, next: null, ah: null, an: null, t: -1 };
function buildGrid() {
  const c = GR.cell, w = Math.ceil(G.W / c), h = Math.ceil(G.H / c);
  if (GR.w !== w || GR.h !== h || !GR.head) { GR.w = w; GR.h = h; GR.head = new Int32Array(w * h); GR.ah = new Int32Array(w * h); }
  const P = S.people, N = S.animals; if (!GR.next || GR.next.length < P.length) GR.next = new Int32Array(P.length + 512); if (!GR.an || GR.an.length < N.length) GR.an = new Int32Array(N.length + 256);
  GR.head.fill(-1); GR.ah.fill(-1);
  for (let i = 0; i < P.length; i++) { const p = P[i], k = ((p.y / c) | 0) * w + ((p.x / c) | 0); GR.next[i] = GR.head[k]; GR.head[k] = i; }
  for (let i = 0; i < N.length; i++) { const p = N[i], k = ((p.y / c) | 0) * w + ((p.x / c) | 0); GR.an[i] = GR.ah[k]; GR.ah[k] = i; }
  GR.t = S.time; GR.pn = P.length; GR.nn = N.length;
}
function near(x, y, r, animals, fn) {
  if (GR.t < 0 || S.time - GR.t > 0.5 || GR.pn !== S.people.length || GR.nn !== S.animals.length) buildGrid();
  const c = GR.cell, x0 = Math.max(0, ((x - r) / c) | 0), x1 = Math.min(GR.w - 1, ((x + r) / c) | 0), y0 = Math.max(0, ((y - r) / c) | 0), y1 = Math.min(GR.h - 1, ((y + r) / c) | 0), r2 = r * r;
  const L = animals ? S.animals : S.people, hd = animals ? GR.ah : GR.head, nx = animals ? GR.an : GR.next;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) for (let i = hd[Y * GR.w + X]; i >= 0; i = nx[i]) { const p = L[i]; if (!p) continue; const d = dist2(x, y, p.x, p.y); if (d <= r2) { if (fn(p, d) === false) return; } }
}
function nearest(x, y, r, animals, test) { let b = null, bd = 1e9; near(x, y, r, animals, (p, d) => { if (d < bd && test(p)) { bd = d; b = p; } }); return b; }

/* ---- buildings ---- */
function addBuilding(type, x, y, town, o = {}) {
  const d = BT[type], b = { id: S.nid++, type, tier: o.tier || 0, x, y, w: d.w, h: d.h, town: town ? town.id : 0, race: town ? town.race : o.race || 0, prog: o.done ? 1 : 0, need: {}, tot: 0, got: 0, work: 0, hp: 100, fire: 0, res: [], v: rint(1000), built: S.time, st: 0, gr: 0, busy: 0, up: 0, faith: o.faith || 0, crew: 0 };
  setCost(b, type === 'house' ? HOUSE[b.tier] : d); if (o.done) { b.need = {}; b.got = b.tot; }
  if (type === 'field') b.kind = CULT[b.race].crop; S.buildings.push(b); S.bById.set(b.id, b); if (town) town.blds.push(b);
  for (let yy = 0; yy < b.h; yy++) for (let xx = 0; xx < b.w; xx++) { const i = (y + yy) * G.W + x + xx; G.bld[i] = b.id; if (G.feat[i]) { G.feat[i] = 0; G.grow[i] = 0; markChunk(i); } G.wear[i] = 0; if (G.road[i] !== 3) G.road[i] = 0; calcCost(i); }
  G.dirtyB = true; return b;
}
function setCost(b, d) { b.need = {}; b.tot = 0; b.got = 0; b.work = d.work; for (const k in d.cost) { b.need[k] = d.cost[k]; b.tot += d.cost[k]; } }
function removeBuilding(b, ruin) {
  const i = S.buildings.indexOf(b); if (i >= 0) S.buildings.splice(i, 1); S.bById.delete(b.id);
  const t = S.tById.get(b.town); if (t) { const k = t.blds.indexOf(b); if (k >= 0) t.blds.splice(k, 1); }
  for (const id of b.res) { const p = S.pById.get(id); if (p) { p.home = 0; if (p.inside === b.id) p.inside = 0; } }
  for (let yy = 0; yy < b.h; yy++) for (let xx = 0; xx < b.w; xx++) { const j = (b.y + yy) * G.W + b.x + xx; if (G.bld[j] === b.id) G.bld[j] = 0; calcCost(j); if (ruin && b.type !== 'field') { G.scorch[j] = 200; if (chance(0.3)) setFeat(j, F.RUIN, 255); } }
  for (const p of S.people) if (p.inside === b.id) p.inside = 0;
  G.dirtyB = true;
}
/* the tile in front of the door */
const doorX = b => b.x + (b.w >> 1), doorY = b => b.y + b.h;
function doorOf(b) { let x = doorX(b), y = doorY(b); if (!BT[b.type].solid) return [b.x + (b.w >> 1), b.y + (b.h >> 1)]; if (inb(x, y) && G.cost[y * G.W + x]) return [x, y]; for (let q = 0; q < 14; q++) { const a = [[-1, b.h], [b.w, b.h], [0, b.h], [-1, b.h - 1], [b.w, b.h - 1], [-1, 0], [b.w, 0], [0, -1], [1, -1], [-1, -1], [b.w, -1], [1, b.h], [2, b.h], [2, -1]][q]; const X = b.x + a[0], Y = b.y + a[1]; if (inb(X, Y) && G.cost[Y * G.W + X]) return [X, Y]; } return [x, y]; }
const doneB = (t, type) => t.blds.find(b => b.type === type && b.prog >= 1);
const allB = (t, type) => t.blds.filter(b => b.type === type);
const cntB = (t, type) => { let c = 0; for (const b of t.blds) if (b.type === type) c++; return c; };
