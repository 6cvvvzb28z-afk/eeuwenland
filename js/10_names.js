'use strict';
/* Names for people, places, realms and faiths. Everything is made up from word parts. */

const RACE_HUMAN = 0, RACE_ELF = 1, RACE_DWARF = 2, RACE_ORC = 3, RACE_GNOME = 4;

/* Everything that differs between the peoples sits in this table. */
const RACES = [
  { key: 'mens', one: 'mens', many: 'Mensen', adj: 'menselijke', life: 72, adult: 15, fert: 1.0, speed: 1.0, str: 10, hp: 30, aggro: 0.45, grow: 1.0,
    skins: ['#f1c9a3', '#e6b48a', '#c98f62', '#a06a42', '#7a4b2c'], hairs: ['#3a2a1e', '#6b4526', '#a9722f', '#d9b25a', '#8c3b1f', '#1f1a18'], likes: 'gras' },
  { key: 'elf', one: 'elf', many: 'Elfen', adj: 'elfen-', life: 210, adult: 24, fert: 0.62, speed: 1.12, str: 11, hp: 28, aggro: 0.25, grow: 0.8,
    skins: ['#f6dcc4', '#eccfae', '#d9b48f'], hairs: ['#f0e2a0', '#e9e4da', '#c9d9a0', '#b98a4a', '#8fb9b0'], likes: 'bos' },
  { key: 'dwerg', one: 'dwerg', many: 'Dwergen', adj: 'dwergen-', life: 130, adult: 20, fert: 0.78, speed: 0.88, str: 14, hp: 42, aggro: 0.4, grow: 0.9,
    skins: ['#eebd94', '#dba377', '#c4875c'], hairs: ['#b5451c', '#d98a2b', '#5a3a22', '#8a8480', '#2b2320'], likes: 'berg' },
  { key: 'ork', one: 'ork', many: 'Orks', adj: 'orkse', life: 48, adult: 11, fert: 1.35, speed: 1.02, str: 15, hp: 38, aggro: 0.85, grow: 1.1,
    skins: ['#7fa043', '#688f3a', '#5b7d3c', '#8f9f4c'], hairs: ['#1c1a17', '#2f2620', '#4a2418'], likes: 'dor' },
  { key: 'kabouter', one: 'kabouter', many: 'Kabouters', adj: 'kabouter-', life: 160, adult: 20, fert: 0.95, speed: 0.92, str: 6, hp: 20, aggro: 0.1, grow: 0.95,
    skins: ['#f5cda9', '#e8b78d', '#d39a70'], hairs: ['#f4f1ea', '#dcd6c8', '#c98a3c', '#a4502a'], likes: 'bos' },
];

const NM = {
  human: {
    m: 'Willem Floris Diederik Gerrit Arnout Boudewijn Dirk Evert Gijs Hendrik Jacob Klaas Lambert Maarten Olivier Pieter Reinier Rutger Simon Steven Tobias Wouter Barend Cornelis Egbert Frederik Govert Hugo Jorden Koenraad Lubbert Mattheus Otto Roelof Sander Thijs Wessel Ysbrand Zeger Adriaan Bastiaan Casper Joost Harmen'.split(' '),
    f: 'Aleida Machteld Geertruid Beatrijs Catelijne Dieuwertje Elisabeth Femke Griet Hadewych Ida Johanna Kunigonde Lijsbeth Margriet Neeltje Oda Petronella Roelofje Sophia Trijn Ursula Verena Willemijn Yda Agnes Baukje Clara Doortje Emma Fenna Hilde Jacoba Katrijn Liesbeth Mechteld Nienke Reinhilde Saskia Tanneke Wendela Annelies Marijke Sietske'.split(' '),
    l: 'Bakker,Brouwer,Kuiper,Molenaar,Smit,Visser,De Boer,Van der Weide,Van Rietveld,Schipper,Timmerman,De Wolf,Van Loon,Kramer,Wever,Hazelaar,Van den Berg,Van der Heide,Schaap,De Haan,Vermeer,Kwakman,Zeeman,Houtman,Steen,Koster,Van Dam,Winter,Zomer,Pauw,Veenstra,Ploeg,Hoogland,Van der Linde,Roos,Valk,Bos,De Ruiter,Korenaar,Dijkman'.split(',')
  },
  elf: {
    a: 'Ae Sy Li Ela Mi Thae Fae Lu Ny Ce Ili Oro Va Sae Ria Yl Ele Cae Ani Isha'.split(' '), b: 'la ri no li sa the lo mi ra ve na dri shi'.split(' '),
    m: 'rion lin thas dor ndil vyn ros mir lan ren'.split(' '), f: 'wen riel ssa lia nna thea ris lue vaine ra'.split(' '),
    l1: 'Maan Zilver Sterren Nevel Dauw Loof Schemer Wind Licht Blad Regen Wilgen'.split(' '), l2: 'blad glans loof lied dauw schijn veder lover gloed zang bries kruin'.split(' ')
  },
  dwarf: {
    a: 'Bor Dur Gra Hul Kar Mor Nor Rag Skal Tor Ulf Brok Grun Hal Dag Stor'.split(' '), m: 'rik dan grim gar nar mund bur din kar rok'.split(' '), f: 'hild da run ga dis lin ra nja tta gerd'.split(' '),
    l1: 'IJzer Steen Hamer Vuur Goud Donder Koper Kolen Berg Zilver Grot Aambeeld'.split(' '), l2: 'baard vuist slag hart hand schild voet rug helm houwer neus buik'.split(' ')
  },
  orc: {
    a: 'Gr Uz Kr Zog Mug Ghor Sna Bru Ag Dur Yaz Rok Ur Vr Thra'.split(' '), m: 'ak ug osh nak gul zar om ok rag bash'.split(' '), f: 'a uga ha sha ella mog ira za agga usha'.split(' '),
    l1: 'Botten Schedel Bloed As Klauw Modder Tand Donder Roet Wolfs Bijl Gal'.split(' '), l2: 'breker splijter tand bijter vuist stamper oog vreter klauw brul muil slachter'.split(' ')
  },
  gnome: {
    a: 'Pim Dop Kwe Snor Wip Fie Hup Tim Bol Mik Puk Knis Rit Tib Wob Flip Noe Sjo'.split(' '), m: 'pel bert mel tje kel bo ko rik sel mus'.split(' '), f: 'pie na lien ke sje mina trui bel tje wina'.split(' '),
    l1: 'Mos Eikel Padden Hazel Varen Klaver Bessen Dennen Kever Slakken Wortel Beuken'.split(' '), l2: 'voet stoel noot dop blad hoed muts staart steel huis neus buikje'.split(' ')
  }
};
const RKEY = ['human', 'elf', 'dwarf', 'orc', 'gnome'];

function firstName(race, male) {
  const n = NM[RKEY[race]];
  if (race === RACE_HUMAN) return pick(male ? n.m : n.f);
  let s = pick(n.a); if (race === RACE_ELF && chance(0.45)) s += pick(n.b);
  s += pick(male ? n.m : n.f);
  return cap1(s.replace(/([aeiou])\1\1/g, '$1$1'));
}
function familyName(race) {
  const n = NM[RKEY[race]];
  if (race === RACE_HUMAN) return pick(n.l);
  const a = pick(n.l1); let b = pick(n.l2), g = 0;
  while (a.toLowerCase().startsWith(b.slice(0, 4)) && g++ < 5) b = pick(n.l2);
  return a + b;
}

const PLACE = [
  { p: 'Eiken Wolfs Rood Zand Klaver Linden Haver Berken Schapen Raven Vossen Hazel Ooster Wester Noorder Zuider Oude Nieuwe Hoog Laag Ganzen Kraaien Elzen Koren Distel Merel Otter Zwanen Hooi Bremer'.split(' '),
    river: 'dam brug drecht voorde sluis'.split(' '), coast: 'haven zijl duin oog hoek'.split(' '), hill: 'berg heuvel bult horst'.split(' '), wood: 'woude bos hout rode'.split(' '), wet: 'broek veen lisse'.split(' '), any: 'dorp veld stede burg wijk kerk loo weide gouw'.split(' ') },
  { p: 'Zilver Maan Sterren Nevel Dauw Loof Schemer Wind Blad Licht Lente Avond Droom Regen'.split(' '), any: 'zang tuin hof lommer poort kruin bron glans dal wende wiek schaduw luister'.split(' ') },
  { p: 'IJzer Hamer Graniet Diep Kool Aambeeld Goud Donder Rots Erts Zwart Fakkel Koper Kristal'.split(' '), any: 'hal poort schacht heim kluis grot kroon wacht klif gewelf smidse gang'.split(' ') },
  { p: 'Bot Schedel Bloed As Modder Slacht Tand Klauw Roet Gal Vlees Horen Schroei'.split(' '), any: 'kuil kamp hoop rots gat vuur brug piek hok krocht oord vlakte'.split(' ') },
  { p: 'Mos Eikel Bosbes Dopjes Klaver Varen Egel Kever Bessen Wortel Hazel Dauw Honing Zwam'.split(' '), any: 'hoekje hoeve nest tuintje kuiltje dorpje laantje stronk holletje heuveltje steeltje plekje'.split(' ') },
];
/* geo: {river, coast, hill, wood, wet} booleans */
function placeName(race, geo, used) {
  const P = PLACE[race];
  for (let k = 0; k < 40; k++) {
    let pool = P.any;
    if (race === RACE_HUMAN) {
      const o = [P.any]; if (geo.river) o.push(P.river, P.river); if (geo.coast) o.push(P.coast, P.coast); if (geo.hill) o.push(P.hill); if (geo.wood) o.push(P.wood); if (geo.wet) o.push(P.wet, P.wet);
      pool = pick(o);
    }
    const a = pick(P.p), b = pick(pool); let s = a + b;
    if (a.slice(-1) === b[0] && a.length > 5) continue;
    if (!used || !used.has(s)) return s;
  }
  return pick(P.p) + pick(P.any) + ' ' + (2 + rint(8));
}
function placeRoot(name) { return name.replace(/(dam|brug|drecht|voorde|sluis|haven|zijl|duin|oog|hoek|berg|heuvel|bult|horst|woude|bos|hout|rode|broek|veen|lisse|dorp|veld|stede|burg|wijk|kerk|loo|weide|gouw)$/, ''); }
function realmName(race, capital, founder) {
  if (race === RACE_HUMAN) { const r = placeRoot(capital); return pick(['Koninkrijk ' + r + 'land', 'Hertogdom ' + r + 'mark', 'Graafschap ' + capital, 'Rijk van ' + capital, r + 'land', 'Koninkrijk ' + capital]); }
  if (race === RACE_ELF) return pick(['Hof van ' + capital, 'Het ' + pick(NM.elf.l1) + 'woud', 'Kring van ' + capital]);
  if (race === RACE_DWARF) return pick(['Klan ' + founder, 'Bergrijk ' + capital, 'De Hallen van ' + capital]);
  if (race === RACE_ORC) return pick(['De ' + pick(NM.orc.l1) + 'horde', 'Horde ' + founder, 'Stam van ' + capital]);
  return pick(['Het ' + pick(PLACE[4].p) + 'volkje', 'Gemeenschap ' + capital, 'De ' + pick(PLACE[4].p) + 'kring']);
}

/* ---- faiths ---- */
const SYMBOLS = [
  { k: 'zon', name: 'zon', color: '#f2b134', n: ['Orde van de Zon', 'Het Gouden Licht', 'Zonnekring', 'Kinderen van de Dageraad'], god: ['Soluna', 'Heliod', 'Aurimar', 'Dagheer'], nat: 0.1 },
  { k: 'maan', name: 'maan', color: '#b9c6ee', n: ['Zusters van de Maan', 'Het Zilveren Pad', 'Vrouwe Maan', 'De Nachtwake'], god: ['Lunara', 'Selwen', 'Nachtmoeder', 'Manelis'], nat: 0.2 },
  { k: 'boom', name: 'boom', color: '#5fae4b', n: ['Kinderen van het Woud', 'De Groene Eed', 'Wortelgeloof', 'De Oude Eik'], god: ['Silvara', 'Moeder Woud', 'Eikenvader', 'Groenmantel'], nat: 0.9 },
  { k: 'donder', name: 'bliksem', color: '#f4e04d', n: ['De Donderkerk', 'Stormroepers', 'Het Hamergebed', 'Broeders van de Bliksem'], god: ['Donderik', 'Stormvader', 'Brulgar', 'Wolkenvorst'], nat: -0.1 },
  { k: 'zee', name: 'golf', color: '#3fa7c9', n: ['Dienaren van de Zee', 'Het Diepe Lied', 'Getijdenleer', 'De Zoute Zegen'], god: ['Marelle', 'Diepvader', 'Golfmoeder', 'Nerida'], nat: 0.4 },
  { k: 'berg', name: 'berg', color: '#a79a8b', n: ['Het Stenen Verbond', 'De Eeuwige Rots', 'Bergleer', 'De Stille Top'], god: ['Granok', 'Bergvader', 'Dormuk', 'Oude Steen'], nat: -0.2 },
  { k: 'vlam', name: 'vlam', color: '#ee6a2c', n: ['De Vlammenbroeders', 'Het Heilige Vuur', 'Asgeloof', 'De Brandende Weg'], god: ['Ignara', 'Vuurheer', 'Pyrrha', 'Gloedmoeder'], nat: -0.6 },
  { k: 'oog', name: 'oog', color: '#c06fd0', n: ['Het Alziend Oog', 'De Hogere Hand', 'Getuigen van Boven', 'De Wakende Blik'], god: ['Hij die Kijkt', 'De Hemelhand', 'Het Oog', 'De Schepper'], nat: 0.0 },
  { k: 'schedel', name: 'schedel', color: '#cfc7b8', n: ['De Stille Poort', 'Cultus van de Laatste Adem', 'De Bleke Koning', 'Beenderkring'], god: ['Morvael', 'De Bleke', 'Poortwachter', 'Stille Heer'], nat: -0.4 },
  { k: 'aar', name: 'korenaar', color: '#dfa94a', n: ['De Oogstkring', 'Broederschap van het Brood', 'De Goede Aarde', 'Zaaiers van Hoop'], god: ['Cerelia', 'Moeder Oogst', 'Graanvader', 'Demera'], nat: 0.6 },
  { k: 'ster', name: 'ster', color: '#8fd3e8', n: ['Sterrenkijkers', 'De Zeven Lichten', 'Hemelwacht', 'Het Verre Licht'], god: ['Astraia', 'Sterrenvrouwe', 'Orione', 'Hemelwever'], nat: 0.1 },
  { k: 'zwaard', name: 'zwaard', color: '#d8433b', n: ['De Rode Eed', 'IJzeren Geloof', 'Zwaardbroeders', 'De Laatste Slag'], god: ['Markrag', 'Krijgsheer', 'Bellona', 'Bloedvader'], nat: -0.5 },
];

const REALM_COLORS = ['#d8433b', '#2f6fd6', '#f2a516', '#7d4bc4', '#1f9e8a', '#e2689f', '#7a5230', '#5a9e2f', '#17a7d8', '#b8297a', '#c9c13a', '#4a5a78', '#ef7d32', '#6b7f2a', '#9a86e8', '#2c4f3a', '#e8a0a0', '#8f1f2f', '#56c1a7', '#a0a7b5', '#3a3f9f', '#c77f3a', '#8ac44a', '#5f2d6f'];
