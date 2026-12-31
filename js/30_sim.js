'use strict';
/* Simulation base: the state S, building types, peoples' ways, jobs, small shared helpers. */

let S = null;

/* ---- buildings ---- */
const BT = {
  fire:     { n: 'dorpsplein', w: 1, h: 1, cost: { wood: 2 }, work: 4, solid: 0 },
  house:    { n: 'huis', w: 2, h: 2, cost: {}, work: 0, solid: 1 },
  store:    { n: 'voorraadschuur', w: 2, h: 2, cost: { wood: 12 }, work: 16, solid: 1 },
  field:    { n: 'akker', w: 2, h: 2, cost: {}, work: 4, solid: 0 },
  fish:     { n: 'vissershut', w: 2, h: 2, cost: { wood: 10 }, work: 14, solid: 1 },
  mine:     { n: 'mijn', w: 2, h: 2, cost: { wood: 14 }, work: 26, solid: 1 },
  temple:   { n: 'tempel', w: 3, h: 3, cost: { wood: 24, stone: 24 }, work: 70, solid: 1 },
  hall:     { n: 'raadhuis', w: 3, h: 3, cost: { wood: 30, stone: 18 }, work: 60, solid: 1 },
  smith:    { n: 'smederij', w: 2, h: 2, cost: { wood: 12, stone: 10 }, work: 28, solid: 1 },
  market:   { n: 'markt', w: 3, h: 2, cost: { wood: 24 }, work: 30, solid: 1 },
  barracks: { n: 'kazerne', w: 3, h: 2, cost: { wood: 26, stone: 12 }, work: 44, solid: 1 },
  inn:      { n: 'herberg', w: 2, h: 2, cost: { wood: 18, stone: 6 }, work: 30, solid: 1 },
  school:   { n: 'school', w: 2, h: 2, cost: { wood: 18, stone: 12 }, work: 36, solid: 1 },
  stal:     { n: 'stal', w: 2, h: 2, cost: { wood: 18 }, work: 24, solid: 1 },
  mill:     { n: 'molen', w: 2, h: 2, cost: { wood: 24, stone: 14 }, work: 44, solid: 1 },
  tower:    { n: 'wachttoren', w: 1, h: 1, cost: { wood: 8, stone: 16 }, work: 28, solid: 1 },
  well:     { n: 'waterput', w: 1, h: 1, cost: { stone: 5 }, work: 10, solid: 1 },
  port:     { n: 'haven', w: 2, h: 2, cost: { wood: 28, stone: 8 }, work: 40, solid: 1 },
  statue:   { n: 'standbeeld', w: 1, h: 1, cost: { stone: 30 }, work: 50, solid: 1 },
  shrine:   { n: 'heiligdom', w: 1, h: 1, cost: { stone: 4 }, work: 10, solid: 1 },
};
/* 0 to 3 stand anywhere, 4 and 5 are town houses for the centre of a town of 90 or more people (see cityTier); q = how nice it is to live there */
const HOUSE = [
  { cap: 4, q: -1, cost: { wood: 5 }, work: 7, era: 0, n: ['tent', 'bladtent', 'steenhol', 'huidentent', 'paddenstoeltje'] },
  { cap: 6, q: 2, cost: { wood: 13 }, work: 18, era: 0, n: ['hut', 'boomhuisje', 'stenen hut', 'bottenhut', 'paddenstoelhuis'] },
  { cap: 8, q: 5, cost: { wood: 14, stone: 12 }, work: 36, era: 1, n: ['huis', 'boomhuis', 'dwergenhuis', 'langhuis', 'dubbele paddenstoel'] },
  { cap: 11, q: 8, cost: { wood: 20, stone: 28, gold: 2 }, work: 62, era: 3, n: ['herenhuis', 'kristalhuis', 'stenen hal', 'vesting', 'zwammenvilla'] },
  { cap: 10, q: 6, cost: { wood: 16, stone: 16 }, work: 44, era: 2, n: ['trapgevelhuis', 'woonboom', 'schoorsteenhal', 'ribbenhal', 'driehoedenhuis'] },
  { cap: 13, q: 9, cost: { wood: 22, stone: 30, gold: 2 }, work: 66, era: 3, n: ['hoekhuis', 'wentelhuis', 'koepelhuis', 'krijgerstoren', 'etagezwam'] },
];
/* a house in a row is narrow: one family */
const bedsIn = b => b.ry ? Math.min(b.tier > 2 ? 6 : 5, HOUSE[b.tier].cap) : HOUSE[b.tier].cap;
const RES = { food: 'voedsel', wood: 'hout', stone: 'steen', iron: 'erts', gold: 'goud', tools: 'gereedschap', arms: 'wapens' };
const ERAS = [{ n: 'Steentijd', k: 0 }, { n: 'Bronstijd', k: 60 }, { n: 'IJzertijd', k: 400 }, { n: 'Middeleeuwen', k: 2000 }, { n: 'Gouden Eeuw', k: 7500 }];
/* a hall and a temple can grow twice: hall, castle, seat of a great capital; temple, great temple, cathedral */
const HALLNAME = ['kasteel', 'paleis', 'bergvesting', 'fort', 'grote stronk'], HALLNAME2 = ['burcht', 'kroonpaleis', 'troonvesting', 'krijgsburcht', 'reuzenstronk'];
const bName = b => b.type === 'wonder' ? WONDER[b.race].n : b.type === 'fort' ? fortNm(b) : b.type === 'house' ? HOUSE[b.tier].n[b.race] : b.type === 'hall' && b.tier ? (b.tier > 1 ? HALLNAME2 : HALLNAME)[b.race] : b.type === 'temple' && b.tier ? b.tier > 1 ? 'kathedraal' : 'grote tempel' : b.kind ? CROP[b.kind].n : b.type === 'fire' && isSmall(S.tById.get(b.town)) ? 'kampvuur' : BT[b.type].n;
const HET = /^(.*huis|.*huisje|kasteel|fort|paleis|standbeeld|heiligdom|dorpsplein|kampvuur|paddenstoeltje|steenhol|zwammenterras|zwijnenhok)$/;
const deB = b => (HET.test(bName(b)) ? 'het ' : 'de ') + bName(b);
/* what a building costs differs a little per people: dwarves build in stone, elves in wood, kabouters small */
function costOf(type, tier, race) {
  const d = type === 'house' ? HOUSE[tier] : BT[type], c = Object.assign({}, d.cost); let w = d.work;
  if (type === 'house') { if (race === RACE_DWARF) { const x = c.wood; c.wood = Math.ceil(x * 0.4); c.stone = (c.stone || 0) + Math.ceil(x * 0.45); } else if (race === RACE_ELF && c.stone) { c.wood += Math.ceil(c.stone * 0.5); c.stone = Math.ceil(c.stone * 0.35); } else if (race === RACE_GNOME) { for (const k in c) if (k !== 'gold') c[k] = Math.ceil(c[k] * 0.75); w *= 0.8; } }
  else if (type === 'tower' && race === RACE_ORC) { c.wood = 14; delete c.stone; w = 18; }
  return { cost: c, work: w };
}

/* ---- every people lives in its own way ---- */
/* what they grow. n = name, w = size in tiles, y = food per harvest, days = time to ripen at speed 1, gr = speed per season, win = speed in a Long Winter, py = harvests from one field in a year of the long times, hardy = how little weather matters, sow = must be sown again, stay = growth left after picking */
const CROP = {
  graan:     { n: 'akker',         many: 'akkers',           w: 2, y: 10,  days: 1.45, gr: [0.8, 1.1, 0.9, 0.02], win: 0, py: 2.2, hardy: 0,   sow: 1, stay: 0,    oogst: 'het graan' },
  boomgaard: { n: 'boomgaard',     many: 'boomgaarden',      w: 2, y: 9,   days: 2.2,  gr: [0.8, 0.9, 1.25, 0], win: 0.02, py: 2.6,   hardy: 0.4, sow: 0, stay: 0.1,  oogst: 'het fruit' },
  zwammen:   { n: 'zwammenterras', many: 'zwammenterrassen', w: 2, y: 5.5, days: 2.0,  gr: [1, 1, 1, 1], win: 0.5, py: 2.2,          hardy: 0.9, sow: 0, stay: 0.05, oogst: 'de zwammen' },
  zwijnen:   { n: 'zwijnenhok',    many: 'zwijnenhokken',    w: 2, y: 6,   days: 2.1,  gr: [1.1, 1.1, 1, 0.75], win: 0.3, py: 2.6,   hardy: 0.6, sow: 0, stay: 0.1,  oogst: 'de zwijnen' },
  moestuin:  { n: 'moestuin',      many: 'moestuinen',       w: 1, y: 2.5, days: 1.4,  gr: [1, 1, 1, 0.15], win: 0.06, py: 1.4,       hardy: 0.7, sow: 1, stay: 0,    oogst: 'de groente' },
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
  { crop: 'zwijnen', share: 0.5, gather: 0.6, hunt: 2.6, fish: 0.6, mine: 0.8, herd: [], fell: 1, style: 'ruig', gap: 1, pave: 2,
    need: { store: 4, fish: 18, mine: 24, well: 26, shrine: 16, hall: 20, temple: 40, smith: 18, inn: 34, market: 70, barracks: 22, school: 90, mill: 999, tower: 13, port: 60, statue: 48 },
    sold: 1.8, start: 1.1, raid: 1, grudge: 0.8, def: 1, ally: 0.7, tr: 0.7, deal: 'ruil',
    doe: { sow: ['loopt naar het zwijnenhok', 'drijft biggen het hok in'], tend: ['loopt naar het zwijnenhok', 'voert de zwijnen'], reap: ['loopt naar het zwijnenhok', 'slacht een zwijn'], gather: ['zoekt iets eetbaars', 'graaft wortels op'], hunt: ['gaat op jacht met de bende', 'gooit een speer naar het wild'], plaza: ['loopt naar het grote vuur', 'pocht bij het grote vuur'], music: ['loopt naar het grote vuur', 'slaat op de trommels'], dance: ['stampt naar het feest', 'danst wild rond het vuur'], story: ['gaat luisteren naar een sterk verhaal', 'luistert naar de sterke verhalen van {o}'] } },
  { crop: 'moestuin', share: 0.65, gather: 1.6, hunt: 0.3, fish: 0.8, mine: 0.3, herd: [], fell: 1, style: 'knus', gap: 1, pave: 2,
    need: { store: 3, fish: 16, mine: 50, well: 12, shrine: 14, hall: 22, temple: 36, smith: 48, inn: 17, market: 40, barracks: 999, school: 32, mill: 999, tower: 999, port: 60, statue: 64 },
    sold: 0.12, start: 0, raid: 0, grudge: 0.6, def: 0.8, ally: 1.4, tr: 1.5, deal: 'snoep',
    doe: { sow: ['trippelt naar de moestuin', 'zaait radijsjes'], tend: ['trippelt naar de moestuin', 'geeft de groente water'], reap: ['trippelt naar de moestuin', 'trekt wortels uit de grond'], gather: ['zoekt honing en bessen', 'verzamelt honing en bessen'], hide: ['kruipt weg in een holletje', 'houdt zich muisstil verstopt'], plaza: ['trippelt naar het pleintje', 'kletst honderduit op het pleintje'], inn: ['trippelt naar de herberg', 'drinkt bessensap in de herberg'] } },
];
/* the words for what someone does, per people: [on the way, busy] */
const doingOf = p => p.g === 'trek' && (S.kById.get(p.trek) || 0).vlucht ? DOING.vlucht : CULT[p.race].doe[p.g] || DOING[p.g];

/* ---- jobs, traits, actions ---- */
const JOBS = {
  '': ['nog geen beroep', 'nog geen beroep'], kind: ['jongen', 'meisje'], oud: ['oude wijze', 'oude wijze'], nomad: ['zwerver', 'zwerfster'],
  boer: ['boer', 'boerin'], hout: ['houthakker', 'houthakster'], bouw: ['bouwer', 'bouwster'], mijn: ['mijnwerker', 'mijnwerkster'], vis: ['visser', 'visster'], jacht: ['jager', 'jaagster'],
  zoek: ['verzamelaar', 'verzamelaarster'], smid: ['smid', 'smid'], handel: ['handelaar', 'handelaarster'], priest: ['priester', 'priesteres'], soldaat: ['soldaat', 'krijgsvrouw'], leider: ['dorpshoofd', 'dorpshoofd'],
  vorst: ['koning', 'koningin'], leraar: ['leraar', 'lerares'], genees: ['genezer', 'genezeres'], waard: ['waard', 'waardin'], bard: ['minstreel', 'minstreel'], profeet: ['profeet', 'profetes'], herder: ['herder', 'herderin'],
  ambacht: ['ambachtsman', 'ambachtsvrouw'],
};
/* the crafts of a town: [he, she, what they are doing, pose] */
const CRAFT = [
  [['bakker', 'bakster', 'bakt brood', 'LOAD'], ['wever', 'weefster', 'weeft een lap stof', 'SIT'], ['pottenbakker', 'pottenbakster', 'draait een pot', 'FARM'], ['schoenmaker', 'schoenmaakster', 'maakt een paar laarzen', 'BUILD'], ['timmerman', 'timmervrouw', 'timmert een kast', 'BUILD'], ['kuiper', 'kuipster', 'maakt een ton', 'BUILD'], ['brouwer', 'brouwster', 'roert in de brouwketel', 'FARM'], ['kleermaker', 'kleermaakster', 'naait een mantel', 'SIT']],
  [['boogmaker', 'boogmaakster', 'buigt een nieuwe boog', 'SIT'], ['wever', 'weefster', 'weeft maanzijde', 'SIT'], ['zilversmid', 'zilversmid', 'smeedt een zilveren blad', 'SMITH'], ['harpenbouwer', 'harpenbouwster', 'spant de snaren van een harp', 'SIT'], ['houtsnijder', 'houtsnijdster', 'snijdt krullen in het hout', 'BUILD'], ['kruidenmenger', 'kruidenmengster', 'mengt kruiden', 'GATHER']],
  [['steenhouwer', 'steenhouwster', 'houwt een steen vierkant', 'MINE'], ['edelsmid', 'edelsmid', 'slijpt een edelsteen', 'SMITH'], ['bierbrouwer', 'bierbrouwster', 'proeft het nieuwe bier', 'DRINK'], ['harnasmaker', 'harnasmaakster', 'klinkt een harnas dicht', 'SMITH'], ['runensnijder', 'runensnijdster', 'kerft runen in een steen', 'MINE'], ['lampenmaker', 'lampenmaakster', 'giet lampolie in', 'SIT']],
  [['leerlooier', 'leerlooister', 'looit een huid', 'FARM'], ['bottensnijder', 'bottensnijdster', 'snijdt een amulet uit bot', 'SIT'], ['trommelmaker', 'trommelmaakster', 'spant een trommel', 'BUILD'], ['speermaker', 'speermaakster', 'slijpt speerpunten', 'SMITH'], ['worstmaker', 'worstmaakster', 'draait worst', 'LOAD'], ['tentmaker', 'tentmaakster', 'naait huiden aan elkaar', 'SIT']],
  [['kaasmaker', 'kaasmaakster', 'keert de kazen', 'LOAD'], ['klompenmaker', 'klompenmaakster', 'holt een klompje uit', 'BUILD'], ['jamkoker', 'jamkookster', 'roert in de jampan', 'FARM'], ['mutsenmaker', 'mutsenmaakster', 'naait een puntmuts', 'SIT'], ['speelgoedmaker', 'speelgoedmaakster', 'snijdt een houten eendje', 'SIT'], ['bellenmaker', 'bellenmaakster', 'stemt een belletje', 'SMITH']],
];
/* what a village around a city is good at. what = what is on its carts */
const SPECS = { graan: { n: 'boerendorp', what: 'graan' }, vee: { n: 'veedorp', what: 'vlees en kaas' }, hout: { n: 'houthakkersdorp', what: 'hout' }, vis: { n: 'vissersdorp', what: 'verse vis' }, mijn: { n: 'mijnwerkersdorp', what: 'steen en erts' }, kruid: { n: 'kruidendorp', what: 'noten en kruiden' } };
/* the work of a herder, by the kind of animal: [text, pose] */
const HERDJOB = { koe: [['melkt een koe', 'GATHER'], ['brengt hooi naar de koeien', 'LOAD']], schaap: [['scheert een schaap', 'BUILD'], ['zoekt een verdwaald lammetje', 'GUARD']], geit: [['melkt een geit', 'GATHER'], ['maakt geitenkaas', 'FARM']], varken: [['voert de varkens', 'FARM']], zwijn: [['voert de zwijnen', 'FARM'], ['schrobt een zwijn', 'GATHER']], kip: [['raapt eieren', 'GATHER']], paard: [['borstelt een paard', 'GATHER']], hert: [['lokt een wit hert met een appel', 'GATHER']], konijn: [['geeft de konijnen wortels', 'FARM']], zwaan: [['voert de zwanen', 'FARM']] };
function herdJobOf(p) { const t = S.tById.get(p.town), st = t && t.stock; if (!st) return ['verzorgt de dieren', 'GATHER']; const a = []; for (const k in st) if (st[k] > 0 && HERDJOB[k]) for (const q of HERDJOB[k]) a.push(q); return a.length ? a[(hash2(p.id, DN * 5 + (HN / 3 | 0)) * a.length) | 0] : ['timmert aan een voerbak', 'BUILD']; }
/* small jobs around the house: [what it says in the card, pose, what it yields] */
const CHORE = [
  [['hakt brandhout voor thuis', 'CHOP', 'wood'], ['repareert het dak', 'BUILD', ''], ['veegt de stoep', 'FARM', ''], ['voert de kippen', 'GATHER', 'food'], ['zet een hek recht', 'BUILD', ''], ['hangt de was op', 'LOAD', '']],
  [['bindt takken op langs het pad', 'PLANT', ''], ['hangt lampjes in de bomen', 'LOAD', ''], ['geeft de klimrozen water', 'FARM', ''], ['droogt kruiden voor de winter', 'GATHER', 'food'], ['verzorgt een gewond vogeltje', 'SIT', '']],
  [['veegt gruis van de drempel', 'FARM', ''], ['slijpt een houweel', 'SMITH', ''], ['metselt een muurtje', 'BUILD', ''], ['kamt de baard en poetst de helm', 'SIT', ''], ['stapelt kolen bij de deur', 'LOAD', 'wood']],
  [['spant een huid te drogen', 'BUILD', ''], ['hakt botten fijn voor de soep', 'CHOP', 'food'], ['slijpt een bijl', 'SMITH', ''], ['stampt de modder glad', 'DANCE', ''], ['sleept brandhout naar huis', 'LOAD', 'wood']],
  [['boent de voordeur', 'GATHER', ''], ['verft een paddenstoelstip bij', 'BUILD', ''], ['wiedt het stoepje', 'FARM', ''], ['hangt sokken aan de lijn', 'LOAD', ''], ['kookt een pan bessenmoes', 'FARM', 'food']],
];
const choreOf = p => { const a = CHORE[p.race]; return a[(hash2(p.id, DN * 3 + (HN > 12 ? 1 : 0)) * a.length) | 0]; };
const craftOf = p => { const a = CRAFT[p.race]; return a[(hash2(p.id, 71) * a.length) | 0]; };
const RULER = [['koning', 'koningin'], ['woudheer', 'woudvrouwe'], ['bergkoning', 'bergkoningin'], ['krijgsheer', 'krijgsvrouwe'], ['kabouterkoning', 'kabouterkoningin']];
/* titles grow with the realm: tribe, kingdom, empire */
const RULER3 = [
  [['stamhoofd', 'stamhoofd'], RULER[0], ['keizer', 'keizerin']], [['woudoudste', 'woudoudste'], RULER[1], ['hoge woudheer', 'hoge woudvrouwe']], [['klanhoofd', 'klanhoofd'], RULER[2], ['hoge koning', 'hoge koningin']],
  [['hoofdman', 'hoofdvrouw'], RULER[3], ['opperkrijgsheer', 'opperkrijgsvrouwe']], [['oudste', 'oudste'], RULER[4], ['hoge kabouterkoning', 'hoge kabouterkoningin']],
];
/* trades that go by another name among some peoples */
const JOBALT = {
  boer: [0, ['boomgaardenier', 'boomgaardenierster'], ['zwammenkweker', 'zwammenkweekster'], ['zwijnenhoeder', 'zwijnenhoedster'], ['tuinkabouter', 'tuinkabouter']], hout: [0, ['houtsprokkelaar', 'houtsprokkelaarster'], 0, 0, 0],
  soldaat: [0, ['boogschutter', 'boogschutter'], ['hamerwacht', 'hamerwacht'], ['krijger', 'krijgster'], ['kabouterwacht', 'kabouterwacht']], priest: [0, ['woudzanger', 'woudzangeres'], ['runenpriester', 'runenpriesteres'], ['sjamaan', 'sjamaan'], 0],
  bard: [0, ['harpspeler', 'harpspeelster'], 0, ['trommelaar', 'trommelaarster'], ['fluitspeler', 'fluitspeelster']], zoek: [0, ['kruidenzoeker', 'kruidenzoekster'], 0, 0, ['honingzoeker', 'honingzoekster']],
};
const TRAITS = {
  vroeg: 'ochtendmens', laat: 'nachtbraker', ijver: 'hardwerkend', lui: 'lui', dapper: 'dapper', laf: 'schuchter', vroom: 'vroom', twijfel: 'twijfelaar', vriend: 'hartelijk', drift: 'driftig', ambitie: 'ambitieus',
  wijs: 'wijs', sterk: 'sterk', teer: 'teer', kunst: 'kunstzinnig', gulzig: 'gulzig', dromer: 'dromerig', handig: 'handig', charm: 'charmant', zwerf: 'zwerflustig', vrede: 'vredelievend', wreed: 'meedogenloos', groen: 'natuurvriend', zuinig: 'zuinig',
};
const TCLASH = [['vroeg', 'laat'], ['ijver', 'lui'], ['dapper', 'laf'], ['vroom', 'twijfel'], ['sterk', 'teer'], ['vrede', 'wreed'], ['vrede', 'drift'], ['vriend', 'wreed'], ['gulzig', 'zuinig']];
const A = { IDLE: 0, WALK: 1, SLEEP: 2, EAT: 3, CHOP: 4, MINE: 5, BUILD: 6, FARM: 7, GATHER: 8, FISH: 9, HUNT: 10, LOAD: 11, TALK: 12, PRAY: 13, PREACH: 14, TRAIN: 15, FIGHT: 16, PLAY: 17, SIT: 18, TRADE: 19, SMITH: 20, RULE: 21, DANCE: 22, FLEE: 23, PLANT: 24, LEARN: 25, GUARD: 26, HEAL: 27, MUSIC: 28, MOURN: 29, DRINK: 30, SAIL: 31, HARVEST: 32, LOVE: 33 };

/* what you read in the person card, per goal: [while walking there, while doing it] */
const DOING = {
  chop: ['loopt naar een boom', 'hakt een boom om'], plant: ['gaat bomen planten', 'plant een jong boompje'], haul: ['brengt {c} naar de voorraad', 'legt {c} weg'], quarry: ['loopt naar de rotsen', 'hakt steen'], mineIn: ['loopt naar de mijn', 'werkt diep in de mijn'],
  twigs: ['zoekt dood hout', 'sprokkelt dood hout'], clear: ['gaat puinruimen', 'ruimt puin'], clearTree: ['gaat dode bomen weghalen', 'haalt een dode boom weg'],
  build: ['loopt naar de bouwplaats', 'timmert aan {b}'], fetch: ['haalt bouwmateriaal', 'laadt bouwmateriaal'], bring: ['draagt materiaal naar de bouw', 'legt materiaal neer'], pave: ['gaat een weg aanleggen', 'legt een weg aan'],
  sow: ['loopt naar de akker', 'zaait de akker in'], tend: ['loopt naar de akker', 'wiedt onkruid'], reap: ['loopt naar de akker', 'oogst graan'], gather: ['gaat bessen zoeken', 'plukt bessen'], fish: ['loopt naar het water', 'staat te vissen'],
  hunt: ['sluipt achter wild aan', 'schiet op wild'], butcher: ['loopt naar de buit', 'neemt de buit mee'], eat: ['gaat eten', 'zit te eten'], sleep: ['gaat naar bed', 'slaapt'], plaza: ['loopt naar het plein', 'maakt een praatje op het plein'], talk: ['loopt naar een vriend', 'praat met {o}'],
  walk: ['maakt een wandeling', 'geniet van het uitzicht'], inn: ['loopt naar de herberg', 'drinkt iets in de herberg'], home: ['gaat naar huis', 'is thuis bij het gezin'], pray: ['gaat bidden', 'is aan het bidden'], service: ['loopt naar de tempel', 'leidt een dienst'], preach: ['trekt eropuit om te preken', 'verkondigt het geloof'],
  train: ['loopt naar het oefenveld', 'oefent met wapens'], patrol: ['loopt wacht', 'houdt de wacht'], play: ['rent achter vriendjes aan', 'speelt'], learn: ['loopt naar de les', 'zit in de les'], teach: ['loopt naar de school', 'geeft les'], rest: ['schuifelt naar het plein', 'zit te rusten'],
  trade: ['is met koopwaar op weg naar {o}', 'handelt op de markt van {o}'], tradeBack: ['keert terug naar huis', 'pakt de reiszak uit'], smithy: ['loopt naar de smederij', 'smeedt aan het vuur'], rule: ['loopt naar het raadhuis', 'bestuurt het rijk'], inspect: ['inspecteert het dorp', 'bekijkt de vorderingen'],
  dance: ['gaat naar het feest', 'danst op het plein'], flee: ['vlucht!', 'verstopt zich'], hide: ['rent naar huis om te schuilen', 'schuilt binnen'], found: ['zoekt een plek voor een nieuw dorp', 'sticht een nederzetting'], join: ['is op weg naar {o}', 'sluit zich aan bij het dorp'], wander: ['kijkt rond in het nieuwe land', 'overlegt waar het goed wonen is'], follow: ['volgt {o} naar een goede plek', 'wacht op de anderen'],
  trek: ['trekt naar nieuw land', 'slaat het kamp op'], vlucht: ['vlucht voor de oorlog', 'rust uit langs de weg'], march: ['marcheert ten strijde', 'wacht op het bevel'], muster: ['verzamelt zich bij het leger', 'staat in het gelid'], heal: ['loopt naar een zieke', 'verzorgt {o}'], music: ['loopt naar het plein', 'speelt muziek'], mourn: ['loopt naar een graf', 'rouwt bij een graf'],
  serve: ['loopt naar de herberg', 'tapt bier in de herberg'], forage: ['zoekt iets te eten', 'eet wat bessen'], douse: ['rent naar de brand', 'blust de brand'], sail: ['loopt naar de haven', 'vaart op zee'], date: ['heeft een afspraakje met {o}', 'is verliefd op {o}'],
  mission: ['trekt als zendeling naar {o}', 'verkondigt het geloof in {o}'], court: ['reist naar {o} voor de liefde', 'zoekt een geliefde in {o}'], visit: ['gaat op bezoek in {o}', 'is op bezoek in {o}'], pilgrim: ['is op bedevaart naar {o}', 'bidt op de heilige grond van {o}'], move: ['verhuist naar {o}', 'komt aan in {o}'],
  explore: ['verkent het onbekende', 'tekent een kaart van het land'], seaside: ['is op weg naar de zee', 'staart over de zee'], help: ['helpt een handje mee', 'helpt mee met het werk'], herd: ['loopt naar de kudde', 'hoedt de dieren'], tend2: ['loopt naar de stal', 'verzorgt de dieren'], tame: ['lokt een wild dier mee', 'temt een wild dier'], story: ['gaat luisteren naar een verhaal', 'luistert naar de verhalen van {o}'],
  supply: ['rijdt een kar vol {c} naar {o}', 'laadt de kar uit in {o}'], aid: ['brengt een kar vol {c} naar {o}, waar het nodig is', 'deelt {c} uit in {o}'], craft: ['loopt naar de werkplaats', 'werkt aan een bestelling'], chores: ['gaat thuis een klusje doen', 'doet een klusje bij huis'],
  besiege: ['omsingelt het dorp', 'belegert het dorp'], plunder: ['gaat op plundertocht', 'plundert de voorraden'], camp: ['loopt naar het kamp', 'rust uit bij het kampvuur'], swim: ['loopt naar het water', 'spettert in het water'], envoy: ['brengt een boodschap naar {o}', 'spreekt met de leiders van {o}'], homeward: ['keert terug van de strijd', 'komt thuis van de strijd'],
};

/* ---- clock ---- */
const hourNow = () => (S.time % DAY) / HOUR;
const dayNow = () => Math.floor(S.time / DAY);
const seasonNow = () => dayNow() % 4;
const yearNow = () => Math.floor(S.time / YEAR) + 1;
const yearOf = t => Math.floor(t / YEAR) + 1;
let DN = 0, HN = 0, SN = 0;                    // day number, hour and season of this step, for the busy loops
function tickClock() { DN = dayNow(); HN = hourNow(); SN = DN % 4; }
const ageOf = p => (S.time - p.born) / YEAR;
const isAdult = p => S.time - p.born >= RACES[p.race].adult * YEAR;
const isOld = p => S.time - p.born > RACES[p.race].life * 0.82 * YEAR;
const has = (p, k) => p.tr.includes(k);
/* a ruler's policy: r.policy[key] is the time until which it lasts */
const pol = (r, k) => !!(r && r.policy && r.policy[k] > S.time);
/* ---- the long times (js/31_ages.js) as people live through them ---- */
const longNow = () => ageNow() !== 'gewoon';
/* a winter that lasts for years, not the ordinary midwinter */
const hardNow = () => CN === 3 && longNow();
/* how warm a village is at this moment, on the scale of G.temp; from 185 on winter hardly matters */
const warmth = t => t.temp - (S.frost > 1 ? 40 + (S.frost - 1) * 110 : 0) + (CN === 3 ? t.heat || 0 : 0);      // t.heat: snow that a god has melted, see 45_heat.js
/* the old ones say that a Long Winter takes three years: how many days that leaves */
const winterLeft = () => Math.max(3, 12 - (S.time - (S.win ? S.win.t : S.age.t0)) / DAY);
/* how many days of food and firewood a village wants to have: in ordinary times a year and a half; in the Long Day more every year, because everybody knows what will come. Dwarves are careful, orks fetch it elsewhere */
const WARY = [1, 0.95, 1.25, 0.8, 1.2];
function storeDays(t) { const k = ageNow(), y = (S.time - S.age.t0) / YEAR, w = t.wary || WARY[t.race]; return k === 'gewoon' ? 5.4 + w * 0.6 : k === 'dageraad' ? 5 : k === 'dag' ? 3.5 + (1.5 + Math.min(9, 1.8 * y)) * w : k === 'schemer' ? 4 + 11 * w : 20; }
/* how careful a village is with its stock depends on who leads it, and on the ruler */
function prudence(t) {
  const R = S.rById.get(t.realm); let v = WARY[t.race]; for (const id of [t.leader, R ? R.ruler : 0]) { const q = id && S.pById.get(id); if (q) v *= (has(q, 'zuinig') ? 1.2 : 1) * (has(q, 'wijs') ? 1.14 : 1) * (has(q, 'ijver') ? 1.07 : 1) * (has(q, 'gulzig') ? 0.8 : 1) * (has(q, 'lui') ? 0.82 : 1) * (has(q, 'dromer') ? 0.88 : 1); }
  return clamp(v * (pol(R, 'graan') ? 1.25 : pol(R, 'feest') ? 0.85 : 1), 0.45, 1.8);
}
function woodDays() { const k = ageNow(), y = (S.time - S.age.t0) / YEAR; return k === 'gewoon' ? (SN === 2 ? 3 : 1.4) : k === 'dageraad' ? 1 : k === 'dag' ? 1.5 + Math.min(6, 1.2 * y) : k === 'schemer' ? 10 : winterLeft() * 0.85; }
/* what the form of government does to a realm (js/39_gov.js); 1 = nothing special */
const gov = (r, k) => typeof govMul === 'function' && r ? govMul(r, k) : 1;

function newState(seed) {
  return {
    v: 1, seed, time: HOUR * 6.4, nid: 1, people: [], animals: [], buildings: [], towns: [], realms: [], faiths: [], wars: [], armies: [], treks: [], boats: [], fires: [],
    pById: new Map(), bById: new Map(), tById: new Map(), rById: new Map(), fById: new Map(), aById: new Map(), kById: new Map(), nById: new Map(), rels: new Map(), graves: new Map(),
    log: [], hist: [], names: new Set(), weather: { k: 'helder', until: DAY * 1.2, rain: 0, wind: 0.3 }, dead: 0, born: 0, killed: 0, why: {}, nextHist: 0, gods: 0, colorN: rint(REALM_COLORS.length),
    heat: 0, heatT: 0, said: {}, oldRealms: [], oldWars: [], inv: {}, year: { k: 'gewoon', n: 0 }, trades: 0, fallen: 0,
  };
}
/* lookups by number; they are not saved but made again after loading */
const LOOKUPS = { pById: 'people', bById: 'buildings', tById: 'towns', rById: 'realms', fById: 'faiths', aById: 'armies', kById: 'treks', nById: 'animals' };

/* visual events for the renderer; ignored when nobody is drawing */
const FXQ = []; let FXON = false;
function fx(k, x, y, a, b) { if (FXON && FXQ.length < 400) FXQ.push([k, x, y, a, b]); }

/* ---- names inside a sentence: 'het Koninkrijk Eikenland', 'de Bottenhorde', 'Eikenland' ---- */
const HETNAAM = /^(Koninkrijk|Keizerrijk|Hertogdom|Graafschap|Rijk|Hof|Hoge Hof|Hoge Bergrijk|Bergrijk|Krijgsrijk|Woudrijk|Kabouterrijk|Volk|Heilig Rijk|Wortelgeloof|Asgeloof|Hamergebed|IJzeren|Holletje|Hervormde (Gouden|Zilveren|Diepe|Stenen|Heilige|Alziend|Verre|Wortelgeloof|Asgeloof|Hamergebed|IJzeren))/;
const DENAAM = /^(Kring|Klan|Grootklan|Horde|Stam|Bende|Gemeenschap|Orde|Zonnekring|Kinderen|Zusters|Storm|Broeder|Dienaren|Getijdenleer|Bergleer|Getuigen|Cultus|Beenderkring|Zaaiers|Sterrenkijkers|Hemelwacht|Zwaardbroeders|Volgelingen|Hervormde|Groeve|Hoeve|Kluis|Lommer|Republiek|Vrije Staat|Gildenstaat|Legerstaat|Dorpenbond|Raad van)/;
const inZin = n => /^(De|Het) /.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : HETNAAM.test(n) ? 'het ' + n : DENAAM.test(n) ? 'de ' + n : n;
const opZin = n => cap1(inZin(n));
const rN = r => inZin(r.name), RN = r => opZin(r.name);      // realm or faith in the middle / at the start of a sentence
const lijst = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1];

/* ---- chronicle ---- */
/* imp: 1 = small, 2 = normal, 3 = big news. Big news has a budget: right after a few big events only heavier ones stay big, so a young
   world tells about its first villages and a grown world only about what matters. BIG(w) gives the weight: 2 light .. 9 always. */
const BIG = w => 3 + w / 100;
function addLog(k, text, x, y, imp = 2, who = 0) {
  if (imp >= 3) { const w = imp > 3 ? (imp - 3) * 100 : 3.5; imp = 3; S.heat *= Math.pow(0.5, (S.time - S.heatT) / (YEAR * 4)); S.heatT = S.time; if (w >= 8.9) S.heat += 0.5; else if (w > S.heat) S.heat += 1.7; else imp = 2; }
  S.log.push({ t: S.time, k, text, x: x | 0, y: y | 0, imp, who });
  if (S.log.length > 900) { let i = S.log.findIndex(l => l.imp < 2); if (i < 0 || i > 700) i = S.log.findIndex(l => l.imp < 3); S.log.splice(i >= 0 && i < 760 ? i : 0, 1); }
  if (typeof onLog === 'function') onLog(S.log[S.log.length - 1]);
}
/* true when this kind of news was not told in the last so many years */
function fresh(key, years) { const l = S.said[key]; if (l !== undefined && S.time - l < years * YEAR) return false; S.said[key] = S.time; return true; }
function life(p, text) { p.hist.push({ t: S.time, text }); if (p.hist.length > 14) p.hist.splice(1, 1); }

/* ---- neighbourhood grid for people and animals ---- */
const GR = { cell: 6, w: 0, h: 0, head: null, next: null, ah: null, an: null, t: -1 };
function buildGrid() {
  const c = GR.cell, w = Math.ceil(G.W / c), h = Math.ceil(G.H / c);
  if (GR.w !== w || GR.h !== h || !GR.head) { GR.w = w; GR.h = h; GR.head = new Int32Array(w * h); GR.ah = new Int32Array(w * h); }
  const P = S.people, N = S.animals; if (!GR.next || GR.next.length < P.length) GR.next = new Int32Array(P.length + 512); if (!GR.an || GR.an.length < N.length) GR.an = new Int32Array(N.length + 256);
  GR.head.fill(-1); GR.ah.fill(-1);
  for (let i = 0; i < P.length; i++) { const p = P[i], k = ((p.y / c) | 0) * w + ((p.x / c) | 0); GR.next[i] = GR.head[k]; GR.head[k] = i; }
  for (let i = 0; i < N.length; i++) { const p = N[i], k = clamp((p.y / c) | 0, 0, h - 1) * w + clamp((p.x / c) | 0, 0, w - 1); GR.an[i] = GR.ah[k]; GR.ah[k] = i; }
  GR.t = GR.hiT = S.time; GR.pn = P.length; GR.nn = GR.hi = N.length;      // hi: up to here every number is in a list (gridAdd, 40_animals.js); an old hi after a second build in the same moment put an animal in twice, and then the search never ended
}
function gridFresh() { if (GR.t < 0 || S.time - GR.t > 0.5 || S.time < GR.t || GR.pn !== S.people.length || GR.nn !== S.animals.length) buildGrid(); }
function near(x, y, r, animals, fn) {
  gridFresh();
  const c = GR.cell, x0 = Math.max(0, ((x - r) / c) | 0), x1 = Math.min(GR.w - 1, ((x + r) / c) | 0), y0 = Math.max(0, ((y - r) / c) | 0), y1 = Math.min(GR.h - 1, ((y + r) / c) | 0), r2 = r * r;
  const L = animals ? S.animals : S.people, hd = animals ? GR.ah : GR.head, nx = animals ? GR.an : GR.next;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) for (let i = hd[Y * GR.w + X]; i >= 0; i = nx[i]) { const p = L[i]; if (!p) continue; const dx = x - p.x, dy = y - p.y, d = dx * dx + dy * dy; if (d <= r2 && fn(p, d) === false) return; }
}
function nearest(x, y, r, animals, test) {
  gridFresh();
  const c = GR.cell, x0 = Math.max(0, ((x - r) / c) | 0), x1 = Math.min(GR.w - 1, ((x + r) / c) | 0), y0 = Math.max(0, ((y - r) / c) | 0), y1 = Math.min(GR.h - 1, ((y + r) / c) | 0);
  const L = animals ? S.animals : S.people, hd = animals ? GR.ah : GR.head, nx = animals ? GR.an : GR.next; let b = null, bd = r * r + 1e-6;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) for (let i = hd[Y * GR.w + X]; i >= 0; i = nx[i]) { const p = L[i]; if (!p) continue; const dx = x - p.x, dy = y - p.y, d = dx * dx + dy * dy; if (d < bd && test(p)) { bd = d; b = p; } }
  return b;
}

/* ---- buildings ---- */
/* whoever stands where a house will come steps aside */
function stepAside(b) { const dx = b.x + (b.w >> 1) + 0.5, dy = b.y + b.h + 0.5, f = q => { if (!q.inside && q.x > b.x - 0.1 && q.x < b.x + b.w + 0.1 && q.y > b.y - 0.1 && q.y < b.y + b.h + 0.1) { q.x = dx; q.y = dy; if (q.path) { if (q.tx !== undefined && q.g) { q.path = q.path.slice(q.pi).length ? findPath(dx, dy, q.tx, q.ty, 1400, q.tn) : null; q.pi = 0; } } } }; near(b.x + b.w / 2, b.y + b.h / 2, b.w + 1, false, f); near(b.x + b.w / 2, b.y + b.h / 2, b.w + 1, true, a => { if (a.x > b.x - 0.1 && a.x < b.x + b.w + 0.1 && a.y > b.y - 0.1 && a.y < b.y + b.h + 0.1) { a.x = dx; a.y = dy; a.tx = -1; } }); }
const blankB = () => ({ id: 0, type: '', tier: 0, x: 0, y: 0, w: 1, h: 1, town: 0, race: 0, prog: 0, need: null, tot: 0, got: 0, work: 0, hp: 100, fire: 0, res: null, v: 0, built: 0, st: 0, gr: 0, busy: 0, up: 0, faith: 0, crew: 0, crewN: 0, done: 0, re: 0, way: null, kind: '', fert: 0, vis: 0, tended: -1, ripe: 0, ry: '', vv: 0 });
function addBuilding(type, x, y, town, o = {}) {
  const d = BT[type], race = town ? town.race : o.race || 0, kind = type === 'field' ? o.kind || CULT[race].crop : '', sz = kind ? CROP[kind].w : 0;
  for (let yy = 0; yy < (sz || d.h); yy++) for (let xx = 0; xx < (sz || d.w); xx++) { const z = G.bld[(y + yy) * G.W + x + xx], B = z && S.bById.get(z); if (B && B.type === 'field') removeBuilding(B, false, true); }      // a field makes way
  const b = Object.assign(blankB(), { id: S.nid++, type, tier: o.tier || 0, x, y, w: sz || d.w, h: sz || d.h, town: town ? town.id : 0, race, prog: o.done ? 1 : 0, need: {}, tot: 0, got: 0, work: 0, hp: 100, fire: 0, res: [], v: rint(1000), built: S.time, st: 0, gr: 0, busy: 0, up: 0, faith: o.faith || 0, crew: 0 });
  if (kind) b.kind = kind; setCost(b, costOf(type, b.tier, race)); if (o.done) { b.need = {}; b.got = b.tot; }
  S.buildings.push(b); S.bById.set(b.id, b); if (town) { town.blds.push(b); town._i = null; } if (d.solid) stepAside(b);
  for (let yy = 0; yy < b.h; yy++) for (let xx = 0; xx < b.w; xx++) { const i = (y + yy) * G.W + x + xx; G.bld[i] = b.id; if (G.feat[i]) { G.feat[i] = 0; G.grow[i] = 0; markChunk(i); } G.wear[i] = 0; if (G.road[i] !== 3) G.road[i] = 0; calcCost(i); }
  G.dirtyB = true; return b;
}
function setCost(b, d) { b.need = {}; b.tot = 0; b.got = 0; b.work = d.work; for (const k in d.cost) { b.need[k] = d.cost[k]; b.tot += d.cost[k]; } }
/* ruin: leaves rubble; the people rebuild it on the same spot, unless they gave the building up themselves (gone) */
function removeBuilding(b, ruin, gone) {
  const i = S.buildings.indexOf(b); if (i >= 0) S.buildings.splice(i, 1); S.bById.delete(b.id);
  const t = S.tById.get(b.town); if (t) { const k = t.blds.indexOf(b); if (k >= 0) t.blds.splice(k, 1); t._i = null; if (ruin && !gone) mourned(t, b); }
  for (const id of b.res) { const p = S.pById.get(id); if (p && p.home === b.id) p.home = 0; }
  for (let yy = 0; yy < b.h; yy++) for (let xx = 0; xx < b.w; xx++) { const j = (b.y + yy) * G.W + b.x + xx; if (G.bld[j] === b.id) G.bld[j] = 0; calcCost(j); if (ruin && b.type !== 'field') { G.scorch[j] = 200; if (chance(gone ? 0.3 : 0.6)) setFeat(j, F.RUIN, 255); } }
  for (const p of S.people) if (p.inside === b.id) p.inside = 0;
  G.dirtyB = true;
}
/* the tile in front of the door */
const DOORRY = { a: [1, -1], n: [1, -1], w: [-1, 1], o: [2, 1] };      /* houses in a row that do not look to the south (43_stad.js) */
const doorX = b => b.x + (b.ry && DOORRY[b.ry] ? DOORRY[b.ry][0] : b.w >> 1), doorY = b => b.y + (b.ry && DOORRY[b.ry] ? DOORRY[b.ry][1] : b.h);
const DOORS = [[-1, 9], [9, 9], [0, 9], [-1, 8], [9, 8], [-1, 0], [9, 0], [0, -1], [1, -1], [-1, -1], [9, -1], [1, 9], [2, 9], [2, -1]];   // 9 = just outside, 8 = last row
function doorOf(b) {
  const x = doorX(b), y = doorY(b); if (!BT[b.type].solid) return [b.x + (b.w >> 1), b.y + (b.h >> 1)]; if (inb(x, y) && G.cost[y * G.W + x]) return [x, y];
  for (const q of DOORS) { const X = b.x + (q[0] === 9 ? b.w : q[0]), Y = b.y + (q[1] === 9 ? b.h : q[1] === 8 ? b.h - 1 : q[1]); if (inb(X, Y) && G.cost[Y * G.W + X]) return [X, Y]; } return [x, y];
}
/* finished buildings per type, remembered per village (names with _ are not saved) */
function bIdx(t) { const m = {}; for (const b of t.blds) if (b.prog >= 1) { if (m[b.type]) m[b.type].push(b); else m[b.type] = [b]; } return t._i = m; }
const NOB = [];
const doneB = (t, type) => { const a = (t._i || bIdx(t))[type]; return a ? a[0] : undefined; };
const doneAll = (t, type) => (t._i || bIdx(t))[type] || NOB;
const allB = (t, type) => t.blds.filter(b => b.type === type);
const cntB = (t, type) => { let c = 0; for (const b of t.blds) if (b.type === type) c++; return c; };
/* a settlement of a few people is a homestead, not yet a village */
const isSmall = t => !t || t.people.length < 7;
