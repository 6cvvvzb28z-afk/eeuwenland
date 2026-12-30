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
const bName = b => b.type === 'house' ? HOUSE[b.tier].n[b.race] : b.type === 'hall' && b.tier ? (b.race === RACE_ORC ? 'fort' : b.race === RACE_ELF ? 'paleis' : b.race === RACE_GNOME ? 'grote stronk' : 'kasteel') : b.type === 'temple' && b.tier ? 'kathedraal' : BT[b.type].n;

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
  S.buildings.push(b); S.bById.set(b.id, b); if (town) town.blds.push(b);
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
