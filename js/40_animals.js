'use strict';
/* Animals. Kept by boswachter Jelle.

   Every kind has a row in SPEC: where it lives, how it lives, what it eats and what eats it. An animal is a Beast in S.animals.
   - Speed: an animal costs nothing while it rests, grazes or sleeps. It only thinks when its time a.w has come, and while it walks it follows a
     straight line that was checked beforehand (a.tx >= 0). Only a hunt is followed step by step.
   - A herd, pack or flock has a leader: a.g = id of the leader, 0 = leader or loner. Young follow their mother (a.mom) until they are weaned.
   - The land is divided in cells of 8 x 8 tiles (FG) that hold how much there is to graze. Overgrazing, the long winter and the trek south come from there.
   - Every kind has a number K that the land can carry (faunaCaps). Fewer young when crowded, hunger, predators that follow their prey, and a few
     newcomers from beyond the edge of the map when a kind has become rare, keep every kind alive and none explodes.
   - Livestock has an owner (a.own = id of the village). The village looks after it once a day (stockDay) and gets food, cloth and wares (herdYield).
   For the others: SPEC[k].n / .many (names), beastName(a), beastDoing(a), herdYield(t), stockLine(t), breedWord(t), faunaK(), FAUNA_TOOLS. */

const SPEC = {}, SPECK = [], SPECL = [];
/* defaults of a kind. hp, sp = speed in tiles a second, m0 = meat for a hunter, dmg = bite, pred = people do not hunt it for meat,
   life / adult / wean in years, lit = young per litter, rate = chance a day that a female that can, does conceive, gest = days she carries, gap = years between litters, jm = chance a day that a young one dies,
   grp = size of a group, wake: 0 by day, 1 by night, 2 at any hour. diet: g grass, b leaves and bark, o everything, p prey, f fish, a carrion, i seeds and insects (never hungry)
   prey = kinds it hunts ('x*' = only the young), hab = how good each kind of land is, t0..t1 = warmth it likes (0 cold .. 255 hot), dens = animals per 1000 tiles of its land
   size 1 tiny .. 5 huge, burn / gain = condition lost and won a day, bite = what it grazes a day, sight, home = how far it roams from home, shy = how close people may come, alert = how far it sees a hunter
   fly, sea (lives in the water), amph (land and water), mood (hardly any logic), mig: 1 treks away from the snow, 2 flies off the map for the winter, snow = how much snow keeps it from its food, fur = how little the cold costs,
   dang = soldiers chase it away, tame = name when a village keeps it */
const KIND0 = { hp: 10, sp: 2, m0: 0, dmg: 0, pred: 0, life: 10, adult: 1, wean: 0, lit: [1, 1], rate: 0.4, gest: 1, gap: 0.8, jm: 0.012, grp: [1, 1], wake: 0, diet: 'g', prey: '', t0: 0, t1: 255, dens: 0, size: 2, burn: 9, gain: 22, bite: 1, sight: 11, home: 9, shy: 2.4, alert: 5.5,
  fly: 0, sea: 0, amph: 0, mood: 0, wade: 0, mig: 0, snow: 0.72, fur: 0, dang: 0, swim: 0, alt: 2.4, perch: 0, town: 0, feral: 0, warm: 0, ghost: 0, kort: '', tame: '', tmany: '', K: 0, K0: 0, K1: 0, scarce: 0, max: 0, night: 1, terr: [] };
function faunaKind(k, n, many, o) {
  const s = Object.assign({ k, n, many, i: SPECL.length }, KIND0, o), h = new Float32Array(20), ht = [];
  for (const q in o.hab || {}) { h[T[q]] = o.hab[q]; ht.push(T[q]); } s.hab = h; s.ht = ht; s.herd = s.grp[1] > 2 ? 1 : 0; if (s.t0 >= 140 && !s.sea) s.warm = 1;       /* of the warm south: does not stay where the snow lies */ if (!s.wean) s.wean = s.adult * 0.6; s.mv = s.m0 || [0, 1, 3, 7, 12, 30, 40][s.size];
  /* the meat a hunter gets now: none while the kind is rare, so hunters leave it alone and go for what is plentiful */
  Object.defineProperty(s, 'meat', { get() { return this.scarce ? 0 : this.m0; }, enumerable: true });
  SPEC[k] = s; SPECK.push(k); SPECL.push(s); return s;
}
/* ---- forest ---- */
faunaKind('hert', 'hert', 'herten', { hp: 20, sp: 2.5, m0: 8, life: 12, adult: 1.5, rate: 0.5, grp: [3, 7], diet: 'b', hab: { FOREST: 1, GRASS: 0.45, MEADOW: 0.55, TUNDRA: 0.2, HILL: 0.25 }, t0: 55, t1: 205, dens: 5, size: 3, mig: 1, snow: 0.5, tame: 'wit hert', tmany: 'witte herten' });
faunaKind('zwijn', 'wild zwijn', 'wilde zwijnen', { kort: 'zwijnen', hp: 26, sp: 2.0, m0: 8, dmg: 4, life: 11, lit: [2, 4], rate: 0.3, jm: 0.03, grp: [2, 6], wake: 1, diet: 'o', hab: { FOREST: 1, JUNGLE: 0.6, SWAMP: 0.7, SAVANNA: 0.3 }, t0: 80, dens: 3.2, size: 3, snow: 0.5, tame: 'zwijn', tmany: 'zwijnen' });
faunaKind('wolf', 'wolf', 'wolven', { hp: 24, sp: 2.75, m0: 3, dmg: 4.5, pred: 1, life: 11, adult: 1.5, lit: [2, 4], rate: 0.3, jm: 0.03, grp: [3, 6], wake: 1, diet: 'p', prey: 'hert rendier zwijn geit schaap konijn haas bever antilope varken kip paard* koe* mammoet*', hab: { FOREST: 1, TUNDRA: 0.8, SNOW: 0.4, GRASS: 0.35, HILL: 0.5 }, t1: 165, dens: 0.9, size: 3, home: 16, sight: 13, shy: 5, fur: 0.5, dang: 1, burn: 9.5, tame: 'tamme wolf', tmany: 'tamme wolven' });
faunaKind('beer', 'beer', 'beren', { hp: 60, sp: 2.1, m0: 12, dmg: 9, pred: 1, life: 24, adult: 3, lit: [1, 2], rate: 0.35, gap: 1.6, diet: 'o', prey: 'hert* schaap geit* zwijn* bever varken', hab: { FOREST: 1, HILL: 0.7, TUNDRA: 0.4 }, t0: 30, t1: 170, dens: 0.5, size: 4, home: 14, shy: 5, fur: 0.5, dang: 1, burn: 8 });
faunaKind('vos', 'vos', 'vossen', { hp: 9, sp: 2.6, dmg: 2, pred: 1, life: 7, adult: 0.8, lit: [2, 4], rate: 0.4, jm: 0.035, grp: [1, 2], wake: 1, diet: 'p', prey: 'konijn haas kip eekhoorn eend schaap*', hab: { FOREST: 0.9, GRASS: 0.8, MEADOW: 0.8, HILL: 0.5 }, t0: 65, t1: 200, dens: 1.5, size: 2, home: 12, shy: 4, burn: 8 });
faunaKind('eekhoorn', 'eekhoorn', 'eekhoorns', { hp: 2, sp: 2.2, life: 5, adult: 0.5, lit: [2, 3], rate: 0.5, jm: 0.03, grp: [1, 2], diet: 'i', hab: { FOREST: 1 }, t0: 50, t1: 190, dens: 4.5, size: 1, mood: 1, home: 5, shy: 2 });
faunaKind('uil', 'uil', 'uilen', { hp: 4, sp: 3.4, dmg: 2, pred: 1, life: 10, lit: [1, 2], rate: 0.3, wake: 1, diet: 'p', prey: 'konijn* eekhoorn haas* kip', hab: { FOREST: 1 }, t0: 50, t1: 200, dens: 1, size: 1, fly: 1, perch: 1, home: 14, alt: 1.8, burn: 7 });
/* ---- grass and meadow ---- */
faunaKind('konijn', 'konijn', 'konijnen', { hp: 4, sp: 2.4, m0: 2, life: 5, adult: 0.4, lit: [2, 4], rate: 0.6, gap: 0.3, jm: 0.035, grp: [3, 8], wake: 2, hab: { GRASS: 1, MEADOW: 1, FOREST: 0.3, SAVANNA: 0.35 }, t0: 70, t1: 220, dens: 8, size: 1, home: 5, bite: 0.25, snow: 0.6 });
faunaKind('koe', 'oerrund', 'oerrunderen', { hp: 40, sp: 1.7, m0: 12, dmg: 5, life: 14, adult: 2, rate: 0.4, grp: [4, 10], hab: { GRASS: 1, MEADOW: 1, SAVANNA: 0.4, FOREST: 0.2 }, t0: 70, t1: 205, dens: 2.4, size: 4, mig: 1, bite: 2.4, tame: 'koe', tmany: 'koeien' });
faunaKind('paard', 'wild paard', 'wilde paarden', { kort: 'paarden', hp: 30, sp: 3.0, m0: 9, dmg: 3, life: 16, adult: 2, rate: 0.4, grp: [4, 9], hab: { GRASS: 1, MEADOW: 0.9, SAVANNA: 0.6, TUNDRA: 0.25 }, t0: 60, t1: 215, dens: 2, size: 4, mig: 1, bite: 2, home: 12, tame: 'paard', tmany: 'paarden' });
faunaKind('haas', 'haas', 'hazen', { hp: 4, sp: 3.0, m0: 2, life: 5, adult: 0.5, lit: [2, 3], rate: 0.5, gap: 0.4, jm: 0.03, grp: [1, 2], wake: 1, hab: { GRASS: 1, MEADOW: 0.9, TUNDRA: 0.5, HILL: 0.4, SAVANNA: 0.3 }, t0: 25, t1: 200, dens: 3.5, size: 1, bite: 0.25, snow: 0.45, fur: 0.4 });
/* ---- tundra and snow ---- */
faunaKind('rendier', 'rendier', 'rendieren', { hp: 22, sp: 2.5, m0: 8, life: 12, adult: 1.5, rate: 0.5, grp: [6, 14], hab: { TUNDRA: 1, SNOW: 0.45, FOREST: 0.5 }, t1: 95, dens: 6, size: 3, mig: 1, snow: 0.3, fur: 0.8, home: 12 });
faunaKind('mammoet', 'mammoet', 'mammoeten', { hp: 160, sp: 1.5, dmg: 14, life: 40, adult: 5, rate: 0.35, gap: 2.5, jm: 0.004, grp: [3, 6], hab: { TUNDRA: 1, SNOW: 0.6 }, t1: 90, dens: 0.7, size: 5, mig: 1, snow: 0.3, fur: 0.9, bite: 6, home: 14, shy: 0 });
faunaKind('poolvos', 'poolvos', 'poolvossen', { hp: 7, sp: 2.6, dmg: 1.5, pred: 1, life: 6, adult: 0.8, lit: [3, 5], rate: 0.4, jm: 0.04, grp: [1, 2], wake: 2, diet: 'p', prey: 'haas eend', hab: { TUNDRA: 1, SNOW: 1 }, t1: 80, dens: 1.5, size: 2, fur: 0.9, home: 12, shy: 4, burn: 8 });
faunaKind('ijsbeer', 'ijsbeer', 'ijsberen', { hp: 70, sp: 2.2, dmg: 11, pred: 1, life: 22, adult: 3, lit: [1, 2], rate: 0.35, gap: 1.6, diet: 'p', prey: 'zeehond rendier* poolvos', hab: { SNOW: 1, TUNDRA: 0.5 }, t1: 70, dens: 0.4, size: 4, fur: 1, home: 18, sight: 13, shy: 5, dang: 1, burn: 8 });
faunaKind('sneeuwuil', 'sneeuwuil', 'sneeuwuilen', { hp: 4, sp: 3.4, dmg: 2, pred: 1, life: 10, lit: [1, 2], rate: 0.3, wake: 2, diet: 'p', prey: 'haas* poolvos*', hab: { TUNDRA: 1, SNOW: 0.8 }, t1: 85, dens: 0.7, size: 1, fly: 1, fur: 1, home: 16, alt: 1.8, burn: 7 });
/* ---- hills and mountains ---- */
faunaKind('geit', 'wilde geit', 'wilde geiten', { kort: 'geiten', hp: 14, sp: 2.2, m0: 5, dmg: 2, life: 10, lit: [1, 2], rate: 0.5, grp: [3, 8], diet: 'b', hab: { HILL: 1, MOUNTAIN: 0.9 }, dens: 5.5, size: 2, snow: 0.45, fur: 0.5, bite: 0.7, tame: 'geit', tmany: 'geiten' });
faunaKind('arend', 'arend', 'arenden', { hp: 8, sp: 4.2, dmg: 4, pred: 1, life: 18, adult: 2.5, rate: 0.25, gap: 1.5, grp: [1, 2], diet: 'p', prey: 'haas konijn eend geit* schaap* bever kip', hab: { HILL: 1, MOUNTAIN: 1, PEAK: 1 }, dens: 0.8, size: 2, fly: 1, fur: 0.6, home: 26, sight: 15, alt: 3.6, burn: 7 });
/* ---- savanna ---- */
faunaKind('antilope', 'antilope', 'antilopen', { hp: 14, sp: 3.2, m0: 6, life: 9, rate: 0.6, grp: [5, 12], hab: { SAVANNA: 1, GRASS: 0.5, DESERT: 0.12 }, t0: 150, dens: 7, size: 3, home: 11 });
faunaKind('zebra', 'zebra', 'zebra\'s', { hp: 28, sp: 3.0, m0: 9, dmg: 2, life: 14, adult: 2, rate: 0.45, grp: [4, 10], hab: { SAVANNA: 1, GRASS: 0.5 }, t0: 150, dens: 4, size: 4, bite: 1.8, home: 11 });
faunaKind('leeuw', 'leeuw', 'leeuwen', { hp: 46, sp: 2.9, dmg: 8, pred: 1, life: 14, adult: 2.5, lit: [1, 3], rate: 0.35, gap: 1.2, jm: 0.03, grp: [2, 5], wake: 1, diet: 'p', prey: 'antilope zebra zwijn geit kameel* olifant* koe paard varken schaap', hab: { SAVANNA: 1, GRASS: 0.4, DESERT: 0.15 }, t0: 150, dens: 0.55, size: 4, home: 16, sight: 13, shy: 4, dang: 1, burn: 9 });
faunaKind('olifant', 'olifant', 'olifanten', { hp: 180, sp: 1.6, dmg: 16, life: 50, adult: 6, rate: 0.35, gap: 2.5, jm: 0.004, grp: [3, 7], diet: 'b', hab: { SAVANNA: 1, JUNGLE: 0.5, GRASS: 0.3 }, t0: 150, dens: 0.6, size: 5, bite: 6, home: 14, shy: 0 });
faunaKind('gier', 'gier', 'gieren', { hp: 6, sp: 3.4, life: 16, adult: 2, rate: 0.25, gap: 1.5, grp: [2, 5], diet: 'a', hab: { SAVANNA: 1, DESERT: 0.8, HILL: 0.4 }, t0: 140, dens: 0.9, size: 2, fly: 1, perch: 1, home: 28, alt: 4, burn: 6 });
/* ---- desert ---- */
faunaKind('kameel', 'kameel', 'kamelen', { hp: 36, sp: 2.2, m0: 9, dmg: 3, life: 20, adult: 2.5, rate: 0.3, grp: [3, 7], diet: 'b', hab: { DESERT: 1, SAVANNA: 0.35 }, t0: 160, dens: 1.6, size: 4, bite: 0.5, burn: 5, gain: 16, home: 16 });
faunaKind('slang', 'slang', 'slangen', { hp: 3, sp: 1.0, dmg: 3, pred: 1, life: 9, lit: [2, 4], rate: 0.3, jm: 0.05, diet: 'i', hab: { DESERT: 1, SAVANNA: 0.6, JUNGLE: 0.6, SWAMP: 0.3 }, t0: 140, dens: 1.6, size: 1, mood: 1, home: 4, sight: 4, shy: 0, burn: 3 });
/* ---- jungle ---- */
faunaKind('aap', 'aap', 'apen', { hp: 8, sp: 2.4, dmg: 1, life: 14, adult: 2, rate: 0.4, grp: [4, 10], diet: 'b', hab: { JUNGLE: 1, FOREST: 0.25 }, t0: 160, dens: 6, size: 2, bite: 0.5, home: 8 });
faunaKind('tijger', 'tijger', 'tijgers', { hp: 50, sp: 3.0, dmg: 9, pred: 1, life: 14, adult: 2.5, lit: [1, 3], rate: 0.35, gap: 1.2, jm: 0.03, wake: 1, diet: 'p', prey: 'zwijn aap hert antilope geit koe* olifant* varken', hab: { JUNGLE: 1, SWAMP: 0.5, FOREST: 0.3 }, t0: 150, dens: 0.45, size: 4, home: 18, sight: 13, shy: 4, dang: 1, burn: 9 });
faunaKind('papegaai', 'papegaai', 'papegaaien', { hp: 2, sp: 3, life: 12, lit: [1, 2], rate: 0.35, grp: [3, 8], diet: 'i', hab: { JUNGLE: 1 }, t0: 160, dens: 3, size: 1, fly: 1, perch: 1, mood: 1, home: 12, alt: 1.6 });
/* ---- swamp, rivers and lakes ---- */
faunaKind('krokodil', 'krokodil', 'krokodillen', { hp: 55, sp: 1.3, dmg: 10, pred: 1, life: 30, adult: 4, lit: [1, 3], rate: 0.3, gap: 1.6, jm: 0.04, grp: [1, 3], diet: 'p', prey: 'antilope zebra zwijn hert aap geit eend zwaan bever kameel* varken', hab: { SWAMP: 0.7, RIVER: 1, LAKE: 0.5 }, t0: 150, dens: 2.2, size: 4, amph: 1, home: 5, sight: 3.6, shy: 0, burn: 3 });
faunaKind('reiger', 'reiger', 'reigers', { hp: 4, sp: 2.8, life: 12, adult: 1.5, lit: [1, 2], rate: 0.3, diet: 'f', hab: { SWAMP: 0.5, RIVER: 1, LAKE: 0.6 }, t0: 70, dens: 2.5, size: 2, fly: 1, wade: 1, home: 14, mig: 1, alt: 2 });
faunaKind('eend', 'eend', 'eenden', { hp: 3, sp: 3.2, m0: 1, life: 7, adult: 0.7, lit: [3, 5], rate: 0.45, jm: 0.05, grp: [3, 8], diet: 'i', hab: { LAKE: 1, RIVER: 1, SWAMP: 0.4 }, t0: 50, t1: 220, dens: 6, size: 1, fly: 1, swim: 1, mig: 1, home: 10, alt: 2 });
faunaKind('zwaan', 'zwaan', 'zwanen', { hp: 8, sp: 3, life: 16, adult: 2, lit: [2, 3], rate: 0.3, gap: 1.2, jm: 0.03, grp: [2, 2], diet: 'i', hab: { LAKE: 1, RIVER: 0.5 }, t0: 60, t1: 190, dens: 1.6, size: 2, fly: 1, swim: 1, mig: 1, home: 8, alt: 2 });
faunaKind('bever', 'bever', 'bevers', { hp: 12, sp: 1.4, m0: 2, life: 10, adult: 1.5, lit: [1, 3], rate: 0.3, grp: [2, 4], wake: 1, diet: 'b', hab: { RIVER: 1, LAKE: 0.6 }, t0: 40, t1: 180, dens: 2.2, size: 2, amph: 1, mood: 1, home: 5, fur: 0.6, snow: 0.3 });
/* ---- coast and sea ---- */
faunaKind('zeehond', 'zeehond', 'zeehonden', { hp: 16, sp: 1.6, m0: 5, life: 14, adult: 2, rate: 0.4, grp: [4, 10], diet: 'f', hab: { BEACH: 1, SHALLOW: 0.45 }, t1: 150, dens: 5, size: 3, amph: 1, fur: 1, home: 7, shy: 3 });
faunaKind('meeuw', 'meeuw', 'meeuwen', { hp: 3, sp: 3.4, life: 12, lit: [1, 2], rate: 0.35, jm: 0.03, grp: [4, 9], diet: 'f', hab: { BEACH: 1, SHALLOW: 0.6 }, dens: 5, size: 1, fly: 1, swim: 1, perch: 2, home: 18, fur: 0.6, alt: 2.6 });
faunaKind('vis', 'school vissen', 'scholen vissen', { kort: 'vissen', hp: 6, sp: 1.1, life: 6, rate: 0.5, wake: 2, diet: 'i', hab: { SHALLOW: 1, SEA: 0.35, LAKE: 0.8 }, dens: 3, size: 2, sea: 1, mood: 1, home: 7, shy: 0 });
faunaKind('walvis', 'walvis', 'walvissen', { hp: 300, sp: 1.6, life: 60, adult: 7, rate: 0.2, gap: 2.5, jm: 0.002, grp: [1, 2], wake: 2, diet: 'i', hab: { DEEP: 1, SEA: 0.5 }, dens: 0.1, size: 6, sea: 1, mood: 1, home: 40, shy: 0 });
faunaKind('haai', 'haai', 'haaien', { hp: 60, sp: 2.6, dmg: 12, pred: 1, life: 25, adult: 3, lit: [1, 2], rate: 0.25, gap: 1.6, wake: 2, diet: 'p', prey: 'zeehond', hab: { SEA: 1, DEEP: 0.6, SHALLOW: 0.5 }, t0: 70, dens: 0.16, size: 4, sea: 1, home: 30, sight: 10, shy: 0, burn: 5 });
/* ---- around people ---- */
faunaKind('ooievaar', 'ooievaar', 'ooievaars', { hp: 6, sp: 3, life: 18, adult: 2, lit: [1, 2], rate: 0.35, grp: [2, 2], diet: 'i', size: 2, fly: 1, wade: 1, perch: 2, mig: 2, town: 1, home: 13, alt: 2.8, shy: 1.6 });
faunaKind('kraai', 'kraai', 'kraaien', { hp: 3, sp: 3, life: 9, lit: [2, 3], rate: 0.4, jm: 0.03, grp: [3, 8], diet: 'a', hab: { FOREST: 0.4, GRASS: 0.6, MEADOW: 0.5, SAVANNA: 0.2 }, t0: 40, t1: 215, dens: 1.1, size: 1, fly: 1, perch: 3, home: 16, alt: 2.2, burn: 3 });
faunaKind('zwaluw', 'zwaluw', 'zwaluwen', { hp: 1, sp: 4.6, life: 5, adult: 0.5, lit: [2, 3], rate: 0.4, jm: 0.03, grp: [3, 7], diet: 'i', size: 1, fly: 1, perch: 2, mig: 2, town: 2, home: 7, alt: 1.5, shy: 1.2 });
/* ---- only with people ---- */
faunaKind('schaap', 'schaap', 'schapen', { hp: 12, sp: 1.3, m0: 6, life: 9, lit: [1, 2], grp: [3, 10], hab: { GRASS: 1, MEADOW: 1, HILL: 0.6 }, size: 3, feral: 1, tame: 'schaap', tmany: 'schapen' });
faunaKind('varken', 'varken', 'varkens', { hp: 22, sp: 1.4, m0: 9, life: 9, adult: 0.8, lit: [2, 4], grp: [2, 6], diet: 'o', hab: { FOREST: 1, GRASS: 0.5 }, size: 3, feral: 1, tame: 'varken', tmany: 'varkens' });
faunaKind('kip', 'kip', 'kippen', { hp: 2, sp: 1.6, m0: 1, life: 5, adult: 0.4, lit: [2, 4], grp: [3, 8], diet: 'i', hab: { GRASS: 1 }, size: 1, feral: 1, tame: 'kip', tmany: 'kippen' });
faunaKind('hond', 'hond', 'honden', { hp: 16, sp: 2.9, dmg: 4, life: 12, lit: [2, 3], diet: 'o', hab: { GRASS: 1 }, size: 2, feral: 1, tame: 'hond', tmany: 'honden' });
faunaKind('draak', 'draak', 'draken', { hp: 900, sp: 4.2, dmg: 40, pred: 1, life: 900, size: 6 });
/* only in the Long Night, see the end of this file */
faunaKind('vorstgeest', 'vorstgeest', 'vorstgeesten', { hp: 44, sp: 1.9, dmg: 11, pred: 1, life: 999, adult: 0.01, wake: 2, diet: 'i', size: 4, ghost: 1, dang: 1, shy: 0, sight: 10, home: 8 });
const DRAAK = SPEC.draak;
/* who eats whom: s.eats[i] = 1 any, 2 only the young of kind number i */
for (const s of SPECL) { s.eats = new Uint8Array(SPECL.length); for (const q of s.prey ? s.prey.split(' ') : []) { const y = q.endsWith('*'), o = SPEC[y ? q.slice(0, -1) : q]; if (o) s.eats[o.i] = y ? 2 : 1; } }
const ANAMES = { draak: ['Vurgath', 'Ashmoor', 'Skarn', 'Oude Zwavel', 'Rookmoeder', 'Gloeitand', 'Nachtwiek', 'Asvleugel'] };
/* the tools of a god: the animals that can be put on the world, per kind of land (for the interface) */
const FAUNA_TOOLS = [['bos', ['hert', 'zwijn', 'wolf', 'beer', 'vos', 'eekhoorn', 'uil']], ['gras', ['konijn', 'koe', 'paard', 'haas']], ['toendra', ['rendier', 'mammoet', 'poolvos', 'ijsbeer', 'sneeuwuil']], ['bergen', ['geit', 'arend']], ['savanne', ['antilope', 'zebra', 'leeuw', 'olifant', 'gier']],
  ['woestijn', ['kameel', 'slang']], ['oerwoud', ['aap', 'tijger', 'papegaai']], ['water', ['krokodil', 'reiger', 'eend', 'zwaan', 'bever']], ['zee', ['zeehond', 'meeuw', 'vis', 'walvis', 'haai']], ['dorp', ['ooievaar', 'kraai', 'zwaluw', 'schaap', 'varken', 'kip', 'hond']]];

/* ---------------------------------------------------------------- one animal */
/* act: 0 stands, 1 walks, 2 sleeps, 3 eats, 4 flies, 5 sits (a bird), 6 swims.   st: 0 nothing special, 1 on the winter trek, 3 inside the barn, 4 winter sleep, 5 circling high up, 6 leaving the world southward, 7 a spirit melting, 8 fading from sight */
const r2n = v => Math.round(v * 100) / 100;
class Beast {
  constructor(k, x, y) {
    const s = SPEC[k];
    this.id = 0; this.k = k; this.x = x; this.y = y; this.hp = s.hp; this.born = 0; this.life = s.life; this.male = 0; this.dir = 1; this.ph = 0; this.t = 0; this.tx = -1; this.ty = 0;
    this.act = 0; this.foe = 0; this.foeA = 0; this.food = 80; this.cd = 0; this.run = 0; this.day = 0; this.v = 0; this.own = 0; this.name = ''; this.held = 0; this.dead = 0;
    this.w = 0; this.vx = 0; this.vy = 0; this.t0 = 0; this.z = 0; this.zl = 0; this.g = 0; this.mom = 0; this.preg = 0; this.last = 0; this.hx = x; this.hy = y; this.sx = x; this.sy = y; this.st = 0; this.fail = 0; this._s = s; this.q = 0; this.ma = 0; this.pa = 0; this._p = null; this._pi = 0; this._i = 0; this._tp = null; this._ti = 0; this._d = 0; this.mee = 0;
  }
  /* what is written down when the world is saved: short, and nothing that the animal works out again by itself */
  toJSON() {
    if (this._s === DRAAK) { const o = {}; for (const q in this) if (q.charCodeAt(0) !== 95) o[q] = this[q]; return o; }
    const o = { id: this.id, k: this.k, x: r2n(this.x), y: r2n(this.y), hp: r2n(this.hp), born: r2n(this.born), life: r2n(this.life), male: this.male, food: Math.round(this.food), day: this.day, v: this.v, hx: Math.round(this.hx), hy: Math.round(this.hy) };
    if (this.dir < 0) o.dir = -1; if (this.own) { o.own = this.own; o.q = Math.round(this.q); if (this.ma) o.ma = this.ma; if (this.pa) o.pa = this.pa; } if (this.name) o.name = this.name; if (this.g) o.g = this.g; if (this.mom) o.mom = this.mom; if (this.preg) o.preg = r2n(this.preg); if (this.last > S.time) o.last = r2n(this.last);
    if (Math.abs(this.sx - this.hx) + Math.abs(this.sy - this.hy) > 1) { o.sx = Math.round(this.sx); o.sy = Math.round(this.sy); } if (this.st) o.st = this.st; if (this.mee) o.mee = this.mee; if (this.z && this.act !== 4) o.z = this.z; if (this.act === 2 || this.act === 5 || this.act === 6) o.act = this.act; return o;
  }
}
/* for every animal, in the order of S.animals, the moment something happens next (0 = every step: it walks, flies or hunts), side by side in one plain array.
   A sleeping or grazing animal is then not even looked at. Whoever changes another animal calls rouse(a). a._i is its place in the list */
let AWAKE = new Float64Array(4096);
const rouse = a => { if (S.animals[a._i] === a) AWAKE[a._i] = 0; };
function mkAnimal(k, x, y, age) {
  const s = SPEC[k], a = new Beast(k, x, y); a.id = S.nid++; a.born = S.time - (age === undefined ? rnd() * s.life * 0.6 : age) * YEAR; a.life = s.life * (0.75 + rnd() * 0.5); a.male = chance(0.5) ? 1 : 0; a.dir = chance(0.5) ? 1 : -1; a.food = 60 + rnd() * 40; a.day = dayNow(); a.v = rint(4); a.w = S.time + rnd() * 3;
  if (s === DRAAK) { a.name = pick(ANAMES.draak); a.w = 0; } else if (s.sea) a.act = 6;
  a._i = S.animals.length; if (a._i >= AWAKE.length) { const o = AWAKE; AWAKE = new Float64Array(o.length * 2); AWAKE.set(o); } AWAKE[a._i] = 0; S.animals.push(a); S.nById.set(a.id, a); gridAdd(a); if (S.acount) S.acount[k] = (S.acount[k] || 0) + 1; return a;
}
/* a birth goes straight into the neighbourhood grid and a death only leaves a gap in it, so neither makes the whole grid be built again */
function gridAdd(a) {
  const i = S.animals.length - 1; if (GR.t < 0 || GR.nn !== i || !GR.an || i >= GR.an.length) return; if (GR.hiT !== GR.t) { GR.hiT = GR.t; GR.hi = GR.nn; } if (i < GR.hi) return;       // this number was in use since the grid was made: let it be built again
  const c = GR.cell, k = clamp((a.y / c) | 0, 0, GR.h - 1) * GR.w + clamp((a.x / c) | 0, 0, GR.w - 1); GR.an[i] = GR.ah[k]; GR.ah[k] = i; GR.nn++; GR.hi = i + 1;
}
/* out of the list: the last one takes its place */
function takeOut(a) { const N = S.animals, i = N[a._i] === a ? a._i : N.indexOf(a), n = N.length - 1; if (i < 0) return false; a.dead = 1; if (i < n) { const b = N[i] = N[n]; b._i = i; AWAKE[i] = AWAKE[n]; } N.pop(); return true; }
function killAnimal(a, quiet, why) {
  if (!takeOut(a)) return; if (GR.nn === S.animals.length + 1) { if (GR.hiT !== GR.t) { GR.hiT = GR.t; GR.hi = GR.nn; } GR.nn--; } S.nById.delete(a.id); if (S.acount && !a.own && S.acount[a.k] > 0) S.acount[a.k]--;
  if (!quiet) fx('slain', a.x, a.y); if (a.k === 'draak') addLog('draak', `De draak ${a.name} is verslagen!`, a.x, a.y, BIG(9));
  const d = S.adead || (S.adead = {}); why = why || 'mens'; d[why] = (d[why] || 0) + 1;
}
/* a loaded world holds plain records: make them animals again */
function beastOf(o) { if (!SPEC[o.k]) return null; const a = new Beast(o.k, o.x, o.y); a.sx = a.sy = -1; for (const q in o) if (q.charCodeAt(0) !== 95) a[q] = o[q]; if (a.sx < 0) { a.sx = a.hx; a.sy = a.hy; } a.tx = -1; a.foe = a.foeA = 0; a.run = 0; a.held = 0; a.w = S.time + rnd() * 2; if (a.act === 1 || a.act === 4) a.act = 0; return a; }

/* ---------------------------------------------------------------- the land in cells of 8 x 8 tiles: what grows there, how warm it is, who lives there */
const FG = { g: null, s: null, w: 0, h: 0, n: 0, hist: null, temp: null, cap: null, now: null, crowd: null, pred: null, k: 0, own: 0, cap0: 0, turn: 0, round: 0, kd: 0, aw: {}, stud: new Map() };
const FORAGE = (() => { const f = new Float32Array(20); f[T.GRASS] = 3; f[T.MEADOW] = 3.4; f[T.FOREST] = 2.2; f[T.JUNGLE] = 2.6; f[T.SAVANNA] = 1.8; f[T.DESERT] = 0.3; f[T.SWAMP] = 1.6; f[T.TUNDRA] = 1.1; f[T.SNOW] = 0.3; f[T.HILL] = 1.1; f[T.MOUNTAIN] = 0.25; f[T.BEACH] = 0.2; f[T.ASH] = 0.5; return f; })();
function cellStat(c) {
  const g = G, W = g.W, x0 = (c % FG.w) * 8, y0 = ((c / FG.w) | 0) * 8, x1 = Math.min(W, x0 + 8), y1 = Math.min(g.H, y0 + 8), h = FG.hist, o = c * 20; let tp = 0, n = 0, cap = 0; for (let t = 0; t < 20; t++) h[o + t] = 0;
  for (let y = y0; y < y1; y++) for (let x = x0, i = y * W + x0; x < x1; x++, i++) { const t = g.terr[i]; h[o + t]++; tp += g.temp[i]; n++; if (!g.bld[i] && !g.road[i]) cap += FORAGE[t]; }
  FG.temp[c] = n ? tp / n : 0; if (cap > 250) cap = 250; if (FG.now[c] > cap) FG.now[c] = cap; FG.cap[c] = cap;
}
function cellAt(x, y) { let cx = x >> 3, cy = y >> 3; if (cx < 0) cx = 0; else if (cx >= FG.w) cx = FG.w - 1; if (cy < 0) cy = 0; else if (cy >= FG.h) cy = FG.h - 1; return cy * FG.w + cx; }
/* how deep the snow lies where it is this warm: 0 none .. 1 everything covered */
function snowOf(tp) { const v = ((0.2 + (S.frost || 0) * 0.36) * 255 - tp) / 64; return v < 0 ? 0 : v > 1 ? 1 : v; }
/* how well an animal of this kind can fill its belly in this cell: 0 nothing .. 1 plenty */
function availOf(c, s) { const k = FG.cap[c]; if (!k) return 0; let v = FG.now[c] / (k * 0.35 + 1); if (v > 1) v = 1; return v * (1 - snowOf(FG.temp[c]) * s.snow); }
/* how good this cell is for this kind: 0 not .. 1 all of it */
function suitCell(s, c) { const h = FG.hist, o = c * 20, ht = s.ht, hb = s.hab; let v = 0; for (let q = 0; q < ht.length; q++) v += h[o + ht[q]] * hb[ht[q]]; if (v <= 0) return 0; const tp = FG.temp[c]; if (tp < s.t0) v *= 1 - (s.t0 - tp) / 28; else if (tp > s.t1) v *= 1 - (tp - s.t1) / 28; return v > 0 ? v / 64 : 0; }
/* grass grows back, fast in spring. Under deep snow it withers, so the longer the winter lasts the less there is to eat. Every cell gets its turn once a day, a few in every step, so no step is heavier than another; one in sixteen is looked at again, because the land changes */
function cellsGrow(dt) {
  const n = FG.n, cap = FG.cap, now = FG.now, tp = FG.temp, sea = [1.2, 1, 0.6, 0.25][CN] * (S.drought > S.time ? 0.4 : 1); FG.turn += n / DAY * dt; let m = FG.turn | 0; if (m <= 0) return; FG.turn -= m; if (m > n) m = n; let c = FG.k;
  while (m-- > 0) { if (++c >= n) { c = 0; FG.round++; } if ((c + FG.round) % 16 === 0) cellStat(c); const k = cap[c]; if (!k) continue; const v = now[c], sn = snowOf(tp[c]); if (sn > 0.7) { now[c] = v * 0.955; continue; } if (v >= k) continue; const gr = (1 - sn) * sea * (0.02 * k + 0.3 * v * (1 - v / k)); now[c] = v + gr > k ? k : v + gr; }
  FG.k = c;
}
/* the most animals this world may hold, and what is left for the wild ones */
const faunaCap = () => Math.round(2400 * Math.pow(G.N / 573440, 0.62));
/* how many of every kind the land can carry. The land is measured for a few kinds a day (from, many), the sums are then made for all */
function faunaCaps(from, many) {
  const n = FG.n, N = SPECL.length; for (let q = 0; q < many; q++) { const s = SPECL[(from + q) % N]; let v = 0; if (s.dens) for (let c = 0; c < n; c++) v += suitCell(s, c); s.K1 = s.dens * v * 64 / 1000; }
  let st = 0, sw = 0, kr = 0, sum = 0; for (const t of S.towns) { const h = doneAll(t, 'house').length; if (t.race === RACE_HUMAN || t.race === RACE_GNOME) st += Math.min(3, (h / 7) | 0) * 2; if (t.race !== RACE_ORC && t.race !== RACE_DWARF) sw += Math.min(6, (h / 3) | 0); kr += Math.min(4, (t.people.length / 12) | 0); }
  for (const s of SPECL) s.K0 = s.K1; SPEC.ooievaar.K0 = st; SPEC.zwaluw.K0 = sw; SPEC.kraai.K0 += kr; for (const s of SPECL) sum += s.K0;
  const cap = faunaCap(), wild = Math.max(cap * 0.6, cap - FG.own), f = Math.min(1.25, wild / Math.max(1, sum)); FG.cap0 = cap;
  for (const s of SPECL) { s.K = s.K0 * f; const m = s.town ? 0 : s.sea ? 3 : s.herd ? s.grp[0] + 2 : 4; if (s.K0 >= 0.35 && s.K < m) s.K = m; if (s.K < 1) s.K = 0; if (s.feral) s.K = Math.max(8, cap * 0.02); }       // where a kind has its land there is at least one small group of it
}
function faunaK() { const o = {}; for (const s of SPECL) if (s.K) o[s.k] = Math.round(s.K); return o; }
/* count who lives where; also gathers the animals of every village */
function faunaCount() {
  const c = {}, cr = FG.crowd, pr = FG.pred, W = FG.w; for (const k of SPECK) c[k] = 0; cr.fill(0); pr.fill(0); let own = 0; const herds = new Map(), stud = FG.stud; stud.clear();
  for (const a of S.animals) { if (a.own) { own++; let h = herds.get(a.own); if (!h) herds.set(a.own, h = []); h.push(a); if (a.male && !a.mom && S.time - a.born > a._s.adult * YEAR) { const t = S.tById.get(a.own); if (t) { const b = t.realm + a.k, q = stud.get(b); if (!q || a.q > q.q) stud.set(b, a); } } continue; } c[a.k]++; const s = a._s; if (s.fly || s.sea) continue; const ce = cellAt(a.x, a.y); if (s.pred) pr[ce]++; else if (cr[ce] < 250) cr[ce] += s.size > 3 ? 2 : 1; }
  S.acount = c; FG.own = own; const aw = FG.aw = {}; for (const o of S.away || NOB) aw[o.k] = (aw[o.k] || 0) + 1;       /* those that are away for the winter still count */
  for (const s of SPECL) s.scarce = s.K >= 3 && c[s.k] + (aw[s.k] || 0) < s.K * 0.35 ? 1 : 0; return herds;
}
/* make sure the cells belong to this world and every animal is a Beast (after a new world or a loaded one) */
function faunaReady() {
  if (FG.g !== G) { const w = Math.ceil(G.W / 8), h = Math.ceil(G.H / 8), n = w * h; FG.g = G; FG.w = w; FG.h = h; FG.n = n; FG.hist = new Uint8Array(n * 20); FG.temp = new Float32Array(n); FG.cap = new Float32Array(n); FG.now = new Float32Array(n).fill(1e9); FG.crowd = new Uint8Array(n); FG.pred = new Uint8Array(n); FG.k = 0; FG.s = null; for (let c = 0; c < n; c++) { cellStat(c); FG.now[c] = FG.cap[c] * 0.8; } }
  if (FG.s !== S) {
    FG.s = S; const A = S.animals; let plain = false; for (let i = 0; i < A.length; i++) if (!(A[i] instanceof Beast)) { plain = true; break; }
    if (plain) { const B = []; S.nById.clear(); for (const o of A) { const a = o instanceof Beast ? o : beastOf(o); if (a) { B.push(a); S.nById.set(a.id, a); } } S.animals = B; }
    if (AWAKE.length < S.animals.length + 512) AWAKE = new Float64Array(S.animals.length * 2 + 1024); AWAKE.fill(0); S.animals.forEach((a, i) => { a._i = i; });
    if (!S.carc) S.carc = []; if (!S.away) S.away = []; FG.own = 0; for (const a of S.animals) if (a.own) FG.own++; FG.turn = 0; FG.round = 0; faunaCaps(0, SPECL.length); faunaCount();
  }
}

/* ---------------------------------------------------------------- moving */
const walkable = (x, y) => x >= 1 && y >= 1 && x < G.W - 1 && y < G.H - 1 && G.cost[(y | 0) * G.W + (x | 0)] > 0;
/* can an animal of this kind be on this tile? */
const beastOn = (s, j) => s.sea ? G.terr[j] <= T.LAKE && G.terr[j] !== T.RIVER : G.cost[j] > 0 || (s.amph === 1 && G.terr[j] <= T.LAKE);
/* straight steps; slides along obstacles (used while hunting and fighting) */
function stepTo(a, tx, ty, d) {
  const dx = tx - a.x, dy = ty - a.y, l = Math.sqrt(dx * dx + dy * dy); if (dx > 0.03) a.dir = 1; else if (dx < -0.03) a.dir = -1; if (l <= d) { if (walkable(tx, ty)) { a.x = tx; a.y = ty; a.ph += l; } return true; }
  const nx = a.x + dx / l * d, ny = a.y + dy / l * d; if (walkable(nx, ny)) { a.x = nx; a.y = ny; } else if (walkable(nx, a.y) && Math.abs(dx) > 0.1) a.x = nx; else if (walkable(a.x, ny) && Math.abs(dy) > 0.1) a.y = ny; else return true; a.ph += d; return false;
}
/* land of a village where wild animals do not like to come */
const settled = (x, y) => G.own[(y | 0) * G.W + (x | 0)] > 0;
/* a place where a land animal does not stop: the fire or fountain in the middle of a village, and open water for whoever does not live in it */
const noStop = (s, j) => (G.terr[j] === T.RIVER && !s.hab[T.RIVER] && !s.amph && !iceAt(j)) || (G.bld[j] > 0 && isHearth(j)), isHearth = j => { const b = S.bById.get(G.bld[j]); return !!b && b.type === 'fire'; };
/* start walking (or swimming) in a straight line towards x, y at f times the own speed. The line is checked now, so the steps themselves cost nothing;
   where the way is blocked the walk ends earlier. False when not even one step is possible. */
function walkTo(a, s, x, y, f) {
  const g = G, W = g.W, dx = x - a.x, dy = y - a.y, d = Math.sqrt(dx * dx + dy * dy); if (!(d > 0.08)) return false; const n = Math.ceil(d * 1.2), ux = dx / n, uy = dy / n, sea = s.sea, am = s.amph; let ok = 0;
  for (let k = 1; k <= n; k++) { const X = a.x + ux * k, Y = a.y + uy * k; if (X < 1 || Y < 1 || X >= W - 1 || Y >= g.H - 1) break; const j = (Y | 0) * W + (X | 0), t = g.terr[j]; if (sea ? t > T.LAKE || t === T.RIVER : g.cost[j] === 0 && !(am && t <= T.LAKE)) break; ok = k; }
  if (!ok) return false;
  if (!sea) { const at = k => ((a.y + uy * k) | 0) * W + ((a.x + ux * k) | 0); if (noStop(s, at(ok))) { let e = ok; while (e > 0 && noStop(s, at(e))) e--; if (!e) for (let k = ok + 1; k < ok + 10; k++) { const X = a.x + ux * k, Y = a.y + uy * k; if (X < 1 || Y < 1 || X >= W - 1 || Y >= g.H - 1 || !g.cost[at(k)]) break; if (!noStop(s, at(k))) { e = k; break; } } if (e) ok = e; } }       // stop before the water or the fire, or on the other side of it
  const q = ok / n, c = g.cost[(a.y | 0) * W + (a.x | 0)], v = s.sp * f * (sea ? 1 : c ? SPD[c & 31] : am ? 1.5 : 0.6), T1 = d * q / v;
  a.tx = a.x + dx * q; a.ty = a.y + dy * q; a.vx = dx * q / T1; a.vy = dy * q / T1; a.t0 = S.time; a.w = S.time + T1; if (dx > 0.03) a.dir = 1; else if (dx < -0.03) a.dir = -1; a.act = 1; return true;
}
/* is the straight line free for an animal that walks on land? */
function freeLine(x0, y0, x1, y1) { const W = G.W, dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.sqrt(dx * dx + dy * dy) * 1.6) || 1; for (let k = 1; k <= n; k++) if (!G.cost[((y0 + dy * k / n) | 0) * W + ((x0 + dx * k / n) | 0)]) return false; return true; }
/* a path of tiles made shorter: only the bends are kept, at most six steps apart */
function bends(x, y, p) { const W = G.W, L = []; let k = -1; while (k < p.length - 1) { let b = k + 1; for (let j = Math.min(p.length - 1, k + 6); j > k + 1; j--) if (freeLine(x, y, p[j] % W + 0.5, ((p[j] / W) | 0) + 0.5)) { b = j; break; } k = b; L.push(p[k]); x = p[k] % W + 0.5; y = ((p[k] / W) | 0) + 0.5; } return L; }
/* follow the path around houses and rocks that was found for this animal; false when there is none */
function leadOn(a, s) { const p = a._p; if (!p) return false; const j = p[a._pi++]; if (a._pi >= p.length) a._p = null; if (walkTo(a, s, j % G.W + 0.5 + rrange(-0.12, 0.12), ((j / G.W) | 0) + 0.5 + rrange(-0.12, 0.12), 1)) return true; a._p = null; return false; }
/* a walk to somewhere within r of cx, cy, on land that suits the kind and away from villages */
function roam(a, s, cx, cy, r, f) {
  const g = G, W = g.W;
  for (let k = 0; k < 3; k++) { const x = cx + (rnd() * 2 - 1) * r, y = cy + (rnd() * 2 - 1) * r; if (x < 1.5 || y < 1.5 || x > W - 2.5 || y > g.H - 2.5) continue; const j = (y | 0) * W + (x | 0), t = g.terr[j]; if (!s.hab[t] && (t === T.RIVER || s.amph || rnd() > 0.2)) continue; if (g.own[j] && !a.own && rnd() < (s.pred && a.food < 25 ? 0.3 : 0.88)) continue; if (walkTo(a, s, x, y, f || 0.6)) return true; }
  return false;
}
/* run away in about this direction */
function fleeTo(a, s, ang, d) { for (const q of [0, 0.8, -0.8, 1.7, -1.7]) if (walkTo(a, s, a.x + Math.cos(ang + q) * d, a.y + Math.sin(ang + q) * d, 1.35)) return true; return false; }
/* a bird takes wing towards x, y; high = stay up there */
function flyTo(a, s, x, y, f, high) {
  x = clamp(x, 1.2, G.W - 2.2); y = clamp(y, 1.2, G.H - 2.2); const dx = x - a.x, dy = y - a.y, d = Math.sqrt(dx * dx + dy * dy); if (!(d > 0.2)) return false; const T1 = d / (s.sp * f);
  a.tx = x; a.ty = y; a.vx = dx / T1; a.vy = dy / T1; a.t0 = S.time; a.w = S.time + T1; a.dir = dx >= 0 ? 1 : -1; a.act = 4; a.zl = high ? s.alt : perchZ(s, (y | 0) * G.W + (x | 0)); return true;
}
/* how high a bird of this kind sits on this tile: in a tree, on a roof, or on the ground or the water */
function perchZ(s, j) { const g = G; if (g.terr[j] <= T.LAKE) return 0; if ((s.perch & 1) && isTree(g.feat[j]) && g.grow[j] > 120) return 1.15; if ((s.perch & 2) && g.bld[j]) { const b = S.bById.get(g.bld[j]); if (b && b.prog >= 1 && BT[b.type].solid) return b.type === 'house' ? 1.1 + 0.12 * b.tier : 1.5; } return 0; }
/* how high a bird is right now (for the painter, and for whoever wants to shoot it) */
function birdZ(a) { if (a.act !== 4) return a.z; const up = a.z + (S.time - a.t0) * 1.5, dn = a.zl + (a.w - S.time) * 1.3; let z = a._s.alt; if (a.foeA) return Math.max(0.3, Math.min(z, up)); if (up < z) z = up; if (dn < z) z = dn; return z > 0 ? z : 0; }
/* something frightening at x, y: run, swim or fly away from it; the herd goes along */
function scare(a, x, y) {
  const s = a._s; if (!s || s === DRAAK || a.dead || a.held) return; rouse(a); const g = Math.atan2(a.y - y, a.x - x) + rrange(-0.6, 0.6); a.foe = a.foeA = 0; a.st = a.st === 3 || a.st === 4 ? 0 : a.st;
  if (s.fly) { if (flyTo(a, s, a.x + Math.cos(g) * 10, a.y + Math.sin(g) * 10, 1.25, a.z >= s.alt)) a.run = 1; return; }
  if (fleeTo(a, s, g, 9)) a.run = 1; else { a.tx = -1; a.w = S.time + 1; }
  if (s.herd && !a.own) near(a.x, a.y, 5, true, b => { if (b !== a && b._s === s && !b.run && !b.dead && !b.held && !b.own) { b.foe = b.foeA = 0; rouse(b); if (fleeTo(b, s, g + rrange(-0.3, 0.3), 8)) b.run = 1; } });
}
/* ---------------------------------------------------------------- one step of one animal */
function animalsStep(dt) {
  if (dt !== _dt0) { _dt0 = dt; _rest = 1 + clamp((dt - 0.1) / 0.4, 0, 1) * 1.3; } if (FG.s !== S || FG.g !== G) faunaReady(); _dark = DARK > 0.8 && ageNow() === 'nacht'; cellsGrow(dt); const N = S.animals, now = S.time;
  for (let i = N.length - 1; i >= 0; i--) { if (AWAKE[i] > now) continue; const a = N[i]; if (!a) continue; stepAnimal(a, dt); if (N[i] === a) AWAKE[i] = a.tx >= 0 || a.held ? 0 : a.w; }
}
function stepAnimal(a, dt) {
  if (a.held) { a.w = 0; a.tx = -1; return; }
  if (a.tx >= 0) { if (a._s === DRAAK) return dragonStep(a, dt); if (a.foeA || a.foe) return chaseStep(a, dt); if (S.time < a.w) { a.x += a.vx * dt; a.y += a.vy * dt; return; } a.x = a.tx; a.y = a.ty; a.tx = -1; }
  else if (a.w > S.time) return;
  const s = a._s; if (!s) { faunaReady(); return; } if (s === DRAAK) return dragonStep(a, dt);
  beastThink(a, s);
}
/* somebody outside within r of this place, or null. Leaves in _quiet whether there is nobody at all in this neighbourhood */
let _quiet = false, _rest = 1, _dt0 = 0;
function personNear(x, y, r, adult) {
  gridFresh(); const c = GR.cell, w = GR.w, P = S.people, x0 = Math.max(0, ((x - r) / c) | 0), x1 = Math.min(w - 1, ((x + r) / c) | 0), y0 = Math.max(0, ((y - r) / c) | 0), y1 = Math.min(GR.h - 1, ((y + r) / c) | 0), r2 = r * r; _quiet = true;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) for (let i = GR.head[Y * w + X]; i >= 0; i = GR.next[i]) { _quiet = false; const p = P[i]; if (!p || p.inside || p.held) continue; const dx = x - p.x, dy = y - p.y; if (dx * dx + dy * dy <= r2 && (!adult || isAdult(p))) return p; }
  return null;
}
/* how long an animal goes on with what it does before it looks up again: longer where nobody is near, and when time runs fast */
const lull = (a, b) => (a + rnd() * b) * _rest * (_quiet ? 1.7 : 1);
const outsideP = p => !p.inside && !p.held, outsideAdult = p => !p.inside && !p.held && isAdult(p);
/* someone alone and far from a village is the only prey for a starving wolf or a startled bear */
const easyPrey = q => !q.inside && !q.army && !q.held && q.job !== 'soldaat' && !settled(q.x, q.y);
function alone(q) { let n = 0; near(q.x, q.y, 5, false, z => { if (z !== q && isAdult(z)) { n++; return false; } }); return !n; }
/* the hour at which this kind sleeps, and how long until it wakes */
let _dark = false;       // is this the Long Night?
const sleepy = s => s.wake === 0 ? HN < (_dark ? 7 : 5.2) || HN > (_dark ? 18.5 : 21.3) : s.wake === 1 && HN > 8.6 && HN < 17.6;
const wakeIn = s => (s.wake === 0 ? (HN > 12 ? 29.4 - HN : 5.4 - HN) + (_dark ? 1.8 : 0) : 18 - HN) * HOUR;
function beastThink(a, s) {
  if (a.st === 8) return beastGone(a);
  if (a.day !== DN) { a.day = DN; if (beastDay(a, s) || (a.tx >= 0 && a.w > S.time)) return; }
  a.run = 0; if (s.fly) return birdThink(a, s);
  const g = G, W = g.W; let x = a.x | 0, y = a.y | 0; if (x < 1 || y < 1 || x >= W - 1 || y >= g.H - 1) { a.x = clamp(a.x, 1.5, W - 2.5); a.y = clamp(a.y, 1.5, g.H - 2.5); x = a.x | 0; y = a.y | 0; }
  const i = y * W + x;
  if (!beastOn(s, i)) { const j = nearestTile(a.x, a.y, 6, q => beastOn(s, q)); if (j < 0) return killAnimal(a, true, s.sea ? 'droog' : 'verdronken'); a.x = j % W + 0.5; a.y = ((j / W) | 0) + 0.5; a.w = S.time + 0.5; a.act = s.sea ? 6 : 0; return; }      // the ground under it has become water, rock or a house (or the water has gone)
  if (s.ghost) return ghostThink(a, s, i);
  if (g.burn[i]) { if (fleeTo(a, s, rnd() * 6.283, 7)) { a.run = 1; a.st = 0; return; } }
  if (!s.sea && a.st !== 3 && noStop(s, i)) { const j = nearestTile(a.x, a.y, 7, q => g.cost[q] > 0 && !noStop(s, q)); if (j >= 0 && walkTo(a, s, j % W + 0.5, ((j / W) | 0) + 0.5, 0.8)) return; }       // out of the river, away from the fire
  if (s.sea) return seaThink(a, s);
  if (a.own) return tameThink(a, s);
  if (a.mom) return youngThink(a, s);
  if (a._p && !a.g && leadOn(a, s)) return;       // on the march, along a real path
  if (a.st === 4) { if (CN === 3 && snowOf(g.temp[i]) > 0.3) { a.act = 2; a.w = S.time + DAY * (0.5 + rnd() * 0.5); return; } a.st = 0; }
  if (sleepy(s)) { a.act = 2; a.w = S.time + wakeIn(s) + rnd() * 5; return; }
  if (s.mood) return moodThink(a, s);
  if (s.pred) return predThink(a, s, i);
  grazerThink(a, s);
}
/* the leader is gone: join another group of the same kind nearby, or lead the ones around */
function regroup(a, s) {
  const b = nearest(a.x, a.y, 14, true, q => q !== a && q._s === s && !q.own === !a.own && !q.dead && !q.mom); a.g = 0; if (!b) return;
  const L = b.g ? S.nById.get(b.g) : b; if (L && L !== a && L._s === s && !L.dead && !L.g) { a.g = L.id; return; } b.g = a.id; a.hx = a.x; a.hy = a.y;
}
function grazerThink(a, s) {
  const now = S.time; const q0 = personNear(a.x, a.y, s.shy || 2, 0); if (q0 && s.shy) return scare(a, q0.x, q0.y);
  if (a.g) {
    const L = S.nById.get(a.g); if (!L || L._s !== s || L.own || L === a) { regroup(a, s); a.w = now + 0.5 + rnd(); return; } if (L.g) a.g = L.g;
    const dx = L.x - a.x, dy = L.y - a.y, d2 = dx * dx + dy * dy, sp = s.home * 0.45;
    if (L.run && L.tx >= 0 && d2 < 500) { if (walkTo(a, s, L.tx + rrange(-2, 2), L.ty + rrange(-2, 2), 1.35)) { a.run = 1; return; } }
    if (d2 > sp * sp) { const k = sp * 0.6; if (walkTo(a, s, (L.tx >= 0 ? L.tx : L.x) + rrange(-k, k), (L.tx >= 0 ? L.ty : L.y) + rrange(-k, k), d2 > 200 ? 1.1 : 0.65)) return; if (d2 > 1600) { a.g = 0; a.hx = a.x; a.hy = a.y; } }
    else if (L.act === 2) { a.act = 2; a.w = now + 6 + rnd() * 9; return; }
    if (rnd() < 0.3 && roam(a, s, a.x, a.y, 2.5)) return;
    a.act = 3; a.w = now + lull(4, 7); return;
  }
  if (homeward(a, s)) return;
  if ((availOf(cellAt(a.x, a.y), s) < 0.5 || rnd() < 0.25) && roam(a, s, a.hx, a.hy, s.home)) return;
  a.act = 3; a.w = now + lull(5, 8);
}
/* too far from home (the home moves with the seasons): walk a stretch towards it. True when on the way */
function homeward(a, s) {
  const dx = a.hx - a.x, dy = a.hy - a.y, d2 = dx * dx + dy * dy; if (d2 <= s.home * s.home) { a.fail = 0; return false; }
  const d = Math.sqrt(d2), st = Math.min(d, 7 + rnd() * 5), an = Math.atan2(dy, dx), f = d > 24 ? 0.85 : 0.6;
  for (const q of [rrange(-0.4, 0.4), 1.1, -1.1, 2, -2]) if (walkTo(a, s, a.x + Math.cos(an + q) * st, a.y + Math.sin(an + q) * st, f)) { if (q > 1 || q < -1) a.fail++; else if (a.fail > 0) a.fail--; if (a.fail > 7) { a.hx = a.x; a.hy = a.y; a.fail = 0; } return true; }
  a.hx = a.x; a.hy = a.y; return false;
}
/* small animals that just live their life: a squirrel, a snake, a beaver */
function moodThink(a, s) {
  const q = personNear(a.x, a.y, s.shy || 2, 0); if (q && s.shy) return scare(a, q.x, q.y);
  if (CN === 3 && s.k === 'eekhoorn' && rnd() < 0.8 && snowOf(FG.temp[cellAt(a.x, a.y)]) > 0.5) { a.act = 2; a.w = S.time + DAY * (0.2 + rnd() * 0.4); return; }       // the squirrel sleeps through most of the winter
  if (rnd() < 0.45 && roam(a, s, a.hx, a.hy, s.home, 0.7)) return; a.act = rnd() < 0.5 ? 3 : 0; a.w = S.time + lull(6, 10);
}
/* the young stay with their mother */
function youngThink(a, s) {
  const M = S.nById.get(a.mom), now = S.time; if (!M || M.dead) { a.mom = 0; a.w = now + 1; return; } const dx = M.x - a.x, dy = M.y - a.y, d2 = dx * dx + dy * dy;
  if (s.fly) { if (M.act === 4 && M.tx >= 0) { if (flyTo(a, s, M.tx + rrange(-0.8, 0.8), M.ty + rrange(-0.8, 0.8), 0.98, M.zl >= s.alt)) return; } else if (d2 > 6) { if (flyTo(a, s, M.x + rrange(-0.8, 0.8), M.y + rrange(-0.8, 0.8), 1)) return; } if (a.act === 4) a.act = 5; a.z = M.z; a.act = M.act === 4 ? 5 : M.act; a.w = now + (2 + rnd() * 3) * _rest; return; }
  if (M.tx >= 0 && !M.foeA && !M.foe) { if (walkTo(a, s, M.tx + rrange(-0.8, 0.8), M.ty + rrange(-0.8, 0.8), M.run ? 1.3 : d2 > 16 ? 1 : 0.7)) { a.run = M.run; return; } }
  if (d2 > 4) { if (walkTo(a, s, M.x + rrange(-0.9, 0.9), M.y + rrange(-0.9, 0.9), d2 > 60 ? 1.2 : 0.75)) return; if (d2 > 400) { a.x = M.x; a.y = M.y; } }
  a.st = M.st === 3 ? 3 : 0; a.act = M.act === 2 ? 2 : rnd() < 0.5 ? 3 : 0; a.w = M.act === 2 && M.w > now ? M.w + rnd() * 2 : now + (2.5 + rnd() * 3.5) * _rest;
}
/* whatever lives in the water */
function seaThink(a, s) {
  a.act = 6; if (S.boats) for (const b of S.boats) if (!b.dry && !b.hid && Math.abs(b.x - a.x) < 5 && Math.abs(b.y - a.y) < 4) { if (fleeTo(a, s, Math.atan2(a.y - b.y, a.x - b.x) + rrange(-0.4, 0.4), 7)) return; break; }       // out of the way of a ship if (s.diet === 'p' && a.food < 60) { const p = findPrey(a, s); if (p) return startHunt(a, s, p); if (a.food < 45) a.food += 6; }
  if (homeward(a, s)) return; if (rnd() < 0.7 && roam(a, s, a.hx, a.hy, s.home, 0.55)) return; a.w = S.time + (7 + rnd() * 10) * _rest;
}

/* ---------------------------------------------------------------- hunting and carrion */
/* what is left of a kill or of a fight: {x, y, m = meat left, t, big}. Vultures, crows, foxes and bears come for it */
function carrion(x, y, m, big) { const C = S.carc || (S.carc = []); C.push({ x: r2n(x), y: r2n(y), m: Math.round(m), t: S.time, big: big ? 1 : 0 }); if (C.length > 70) C.shift(); }
function carcNear(x, y, r) { const C = S.carc; let b = null, bd = r * r; for (let i = 0; i < C.length; i++) { const c = C[i]; if (c.m <= 0) continue; const d = (c.x - x) * (c.x - x) + (c.y - y) * (c.y - y); if (d < bd) { bd = d; b = c; } } return b; }
/* go to a carcass and eat */
function toCarc(a, s, c) {
  const d2 = dist2(a.x, a.y, c.x, c.y); if (d2 < 2.4 && !(s.fly && a.z > 0.5)) { const b = Math.min(c.m, 30); c.m -= b * Math.min(1, s.size / 3); a.food = Math.min(100, a.food + b); a.act = 3; a.w = S.time + 4 + rnd() * 4; return; }
  if (s.fly) { if (!flyTo(a, s, c.x + rrange(-1, 1), c.y + rrange(-1, 1), 1)) a.w = S.time + 2; return; }
  if (!walkTo(a, s, c.x + rrange(-0.8, 0.8), c.y + rrange(-0.8, 0.8), 0.9)) { a.act = 0; a.w = S.time + 3; }
}
/* a dog or a grown person close by keeps a hunter away from the herd */
const guarded = p => !!nearest(p.x, p.y, 7, true, b => b.k === 'hond' && b.own > 0 && !b.dead && !b.mom) || !!nearest(p.x, p.y, 4.5, false, outsideAdult);
/* the nearest animal this hunter can take: the right kind, young enough, and where it can get at it. Livestock only when it is starving, in deep winter or in the Long Night */
function findPrey(a, s) {
  const E = s.eats, now = S.time, W = G.W, bold = a.food < 24 || (S.frost || 0) > 0.85 || _dark;
  const p = nearest(a.x, a.y, s.sight, true, b => {
    const o = b._s, e = o ? E[o.i] : 0; if (!e || b.dead || b.held || b.st === 3) return false; if (e === 2 && now - b.born > o.adult * YEAR * 0.6) return false; if (b.own && !bold) return false; if (o.fly && (b.act === 4 || b.z > 0.5)) return false;
    const wet = G.terr[(b.y | 0) * W + (b.x | 0)] <= T.LAKE; if (s.sea) return wet; return !wet || s.amph === 1 || s.fly === 1; });
  if (p && p.own && guarded(p)) { a.fail++; scare(a, p.x, p.y); return null; }
  return p;
}
function startChase(a, q, person, secs) { if (person) { a.foe = q.id; a.foeA = 0; } else { a.foeA = q.id; a.foe = 0; } a.tx = a.x; a.ty = a.y; a.t0 = S.time; a.w = S.time + secs; a.run = 1; a.cd = 0; a.st = 0; a.act = a._s.fly ? 4 : 1; rouse(a); }
/* the leader picks the prey, the pack goes for the same one */
function startHunt(a, s, p) { startChase(a, p, 0, s.fly ? 8 : s.sea || s.amph ? 7 : 12 + rnd() * 5); if (s.herd && !a.g) near(a.x, a.y, 9, true, b => { if (b.g === a.id && !b.foeA && !b.foe && !b.mom && !b.held && b.act !== 2) startChase(b, p, 0, 14); }); }
function chaseEnd(a, s, pause) { if (a.foe || a.foeA) a.fail++; a.foe = a.foeA = 0; a.tx = -1; a.run = 0; a.z = 0; a.zl = 0; a.act = s.fly ? 5 : s.sea ? 6 : 0; a.w = S.time + pause * (0.6 + rnd() * 0.8); }
/* a wolf may take a person only now and then: one who walks alone, far from a village, and only when the wolf is starving or the Long Night makes it bold */
function mayMaul(a, s, q) {
  if (S.time < (S.maulT || 0) || !easyPrey(q) || q.trek) return false; const night = _dark; if (!(a.food < 10 || (night && a.food < 45))) return false; if (!chance(night ? 0.2 : 0.08) || !alone(q)) return false;
  S.maulT = S.time + YEAR * clamp(260 / Math.max(60, S.people.length), 0.25, 4) * (night ? 0.5 : 1); return true;
}
/* somebody has been bitten: fight or run home, and others come to help */
function bitten(a, q) {
  if (!q.foe && !q.foeA && isAdult(q) && (q.brave > 0.4 || q.job === 'soldaat' || q.job === 'jacht')) { dropGoal(q); q.foeA = a.id; } else if (!q.foeA && q.g !== 'hide') { const t = q.town && S.tById.get(q.town); if (!q.trip && !q.army) dropGoal(q); if (t && !q.trip && !q.army) goHome(q, t, 'hide'); }
  near(q.x, q.y, 9, false, z => { if (z !== q && !z.foeA && !z.foe && !z.inside && isAdult(z) && !z.army && z.act !== A.SLEEP && (z.job === 'soldaat' || z.job === 'jacht' || z.brave > 0.5)) { dropGoal(z); z.foeA = a.id; } });       // others come to help
}
/* a hunt, followed step by step */
function chaseStep(a, dt) {
  const s = a._s, q = a.foeA ? S.nById.get(a.foeA) : S.pById.get(a.foe); if (!q || q.dead || q.inside || S.time > a.w || q.held || q.st === 3) return chaseEnd(a, s, 3);
  if (s.ghost && inLight(a.x, a.y, -0.5)) return chaseEnd(a, s, 0.5);       // no further than the edge of the light
  const dx = q.x - a.x, dy = q.y - a.y, d = dx * dx + dy * dy;
  if (d > 0.8) {
    const v = s.sp * 1.45 * dt;
    if (s.fly) { const k = Math.min(1, v * 1.15 / Math.sqrt(d)); a.x += dx * k; a.y += dy * k; a.dir = dx >= 0 ? 1 : -1; }
    else if (s.sea || s.amph) { const l = Math.sqrt(d), u = Math.min(v, l), nx = a.x + dx / l * u, ny = a.y + dy / l * u; if (!beastOn(s, (ny | 0) * G.W + (nx | 0))) return chaseEnd(a, s, 2); a.x = nx; a.y = ny; a.dir = dx >= 0 ? 1 : -1; }
    else stepTo(a, q.x, q.y, v * SPD[G.cost[(a.y | 0) * G.W + (a.x | 0)] & 31]);
    if (a.foeA && !q.run && d < (q.act === 2 ? 5 : q._s.alert * q._s.alert)) scare(q, a.x, a.y);       // the prey has seen it coming
    return;
  }
  a.cd -= dt; if (a.cd > 0) return; if (s.ghost) return ghostTouch(a, s, q); a.cd = 1; q.hp -= s.dmg * rrange(0.6, 1.3); fx('hit', q.x, q.y);
  if (a.foe) {
    bitten(a, q);
    if (q.hp <= 0) { die(q, 'dier'); addLog('poot', `${fullName(q)} werd gedood door een ${s.n}`, a.x, a.y, 1); a.food = 100; chaseEnd(a, s, 6); a.fail = 0; } else if (chance(0.3)) { chaseEnd(a, s, 1); scare(a, q.x, q.y); }       // most animals let go after a bite or two
    return;
  }
  const o = q._s;
  if (q.hp <= 0) {
    const m = o.mv * 10; killAnimal(q, false, 'roof'); let left = m > 25 ? m - 25 : 0; a.food = Math.min(100, a.food + 30 + Math.min(40, m * 0.5));
    if (s.herd && left > 0) { const L = a.g || a.id, F = []; near(q.x, q.y, 18, true, b => { if (b !== a && b._s === s && !b.dead && (b.g === L || b.id === L)) F.push(b); }); if (F.length) { const per = Math.min(60, (left + 25) / F.length); left *= 0.4; for (const b of F) b.food = Math.min(100, b.food + per); } }       // the pack eats together
    if (left > 8 && !s.sea) carrion(q.x, q.y, left, o.size >= 3); chaseEnd(a, s, 5); a.fail = 0; a.act = 3; if (s.fly) a.act = 5; return; }
  if (o.dmg > 0 && o.size >= s.size && chance(0.35)) { a.hp -= o.dmg * rrange(0.5, 1); if (a.hp < s.hp * 0.45) { chaseEnd(a, s, 5); return scare(a, q.x, q.y); } }       // big prey fights back
  if (!q.run) scare(q, a.x, a.y);
}
function predThink(a, s, i) {
  const now = S.time;
  { const q = personNear(a.x, a.y, s.shy || 3, 1); if (q && s.shy) { if (s.dang && mayMaul(a, s, q)) return startChase(a, q, 1, 9); if (rnd() < 0.75) return scare(a, q.x, q.y); } }       // people: out of their way, mostly
  const hungry = a.food < (s.diet === 'o' ? 34 : 64);
  if (a.g) {
    const L = S.nById.get(a.g); if (!L || L._s !== s || L.own || L === a) { regroup(a, s); a.w = now + 1; return; } if (L.g) a.g = L.g;
    if (L.foeA) { const p = S.nById.get(L.foeA); if (p && dist2(a.x, a.y, p.x, p.y) < 700) return startChase(a, p, 0, 13); }
    if (hungry) { const c = carcNear(a.x, a.y, 12); if (c) return toCarc(a, s, c); if (a.food < 42 && rnd() < 0.4) { const p = findPrey(a, s); if (p) return startHunt(a, s, p); if (a.tx >= 0) return; } }
    const d2 = dist2(a.x, a.y, L.x, L.y), on = L.tx >= 0 && !L.foeA && !L.foe; if (d2 > 30) { if (walkTo(a, s, (on ? L.tx : L.x) + rrange(-2.5, 2.5), (on ? L.ty : L.y) + rrange(-2.5, 2.5), d2 > 220 ? 1.1 : 0.7)) return; if (d2 > 2500) { a.g = 0; a.hx = a.x; a.hy = a.y; } }
    a.act = L.act === 2 ? 2 : 0; a.w = now + (hungry ? 4 + rnd() * 5 : lull(4, 7)); return;
  }
  if (hungry) {
    const c = carcNear(a.x, a.y, 14); if (c) return toCarc(a, s, c);
    const p = findPrey(a, s); if (p) return startHunt(a, s, p); if (a.tx >= 0) return;
    if (a.food < 42 && rnd() < 0.5) { a.food += 5; a.act = 3; a.w = now + 4 + rnd() * 5; return; }       // mice, eggs and beetles keep it going, but never fat
  } else if (rnd() < 0.55) { a.act = a.food > 80 ? 2 : 0; a.w = now + lull(8, 14); return; }
  if (homeward(a, s)) return;
  if (roam(a, s, a.hx, a.hy, s.home, hungry ? 0.75 : 0.6)) return; a.act = 0; a.w = now + 3 + rnd() * 4;
}

/* ---------------------------------------------------------------- birds */
let _bsx = 0, _bsy = 0;
/* a place within r of cx, cy where a bird of this kind can come down; the place is left in _bsx, _bsy */
function birdSpot(s, cx, cy, r) {
  const g = G, W = g.W;
  for (let k = 0; k < 7; k++) {
    const x = cx + (rnd() * 2 - 1) * r, y = cy + (rnd() * 2 - 1) * r; if (x < 2 || y < 2 || x > W - 3 || y > g.H - 3) continue; const j = (y | 0) * W + (x | 0), t = g.terr[j];
    if (t <= T.LAKE) { if (s.swim ? iceAt(j) || (!s.hab[t] && k < 5) : !(s.wade && t === T.RIVER)) continue; }
    else { if (t === T.LAVA || (s.swim && k < 5)) continue; if (s.wade && k < 5 && t !== T.SWAMP && !(g.terr[j + 1] <= T.LAKE || g.terr[j - 1] <= T.LAKE || g.terr[j + W] <= T.LAKE || g.terr[j - W] <= T.LAKE)) continue; if (s.perch && k < 4 && !(((s.perch & 1) && isTree(g.feat[j]) && g.grow[j] > 120) || ((s.perch & 2) && g.bld[j]))) continue; if (!(s.perch & 2) && g.bld[j]) continue; }
    _bsx = x; _bsy = y; return true;
  }
  return false;
}
function birdThink(a, s) {
  const now = S.time, g = G, W = g.W; if (a.act === 4) { a.z = a.zl; a.act = a.z >= s.alt ? 4 : 5; }       // arrived: landed, or still high up
  if (!(a.x >= 1 && a.y >= 1 && a.x < W - 1 && a.y < g.H - 1)) { a.x = clamp(a.x || 2, 1.5, W - 2.5); a.y = clamp(a.y || 2, 1.5, g.H - 2.5); }
  const i = (a.y | 0) * W + (a.x | 0), up = a.z >= s.alt; if (!up && g.terr[i] <= T.LAKE) { if (s.swim && !iceAt(i)) a.act = 6; else if (!(s.wade && g.terr[i] === T.RIVER)) { if (birdSpot(s, a.x, a.y, 6) && flyTo(a, s, _bsx, _bsy, 1)) return; } }
  if (a.st === 6) { if (a.y > G.H - 5) { birdGone(a); return; } a.st = 0; }
  if (a.mom) return youngThink(a, s);
  if (a.g) {
    const L = S.nById.get(a.g); if (!L || L._s !== s || L === a) { regroup(a, s); a.w = now + 1; return; } if (L.g) a.g = L.g;
    if (L.act === 4 && L.tx >= 0) { const hi = L.zl >= s.alt; const o = s.town === 1 ? 0.3 : 1.6; if (flyTo(a, s, L.tx + rrange(-o, o), L.ty + rrange(-o, o) * 0.8, rrange(0.92, 1.04), hi)) return; }
    const d2 = dist2(a.x, a.y, L.x, L.y); if (d2 > 9 || up) { if (flyTo(a, s, L.x + rrange(-1.5, 1.5), L.y + rrange(-1.2, 1.2), 1, L.z >= s.alt && L.act === 4)) return; }
    _quiet = false; a.act = L.act === 2 ? 2 : a.act === 6 ? 6 : rnd() < 0.3 ? 3 : 5; a.w = L.act === 2 && L.w > now ? L.w + rnd() * 2 : now + lull(4, 6); return;
  }
  if (sleepy(s)) { if (s.town === 1 && dist2(a.x, a.y, a.hx, a.hy) > 1.3 && flyTo(a, s, a.hx, a.hy, 1)) return; if (up || (!a.z && !s.swim && s.perch)) { if (birdSpot(s, a.hx, a.hy, 5) && flyTo(a, s, _bsx, _bsy, 1)) return; } a.act = 2; a.w = now + wakeIn(s) + rnd() * 5; return; }       // to roost
  _quiet = false; if (!up && s.shy && !a.own) { const q = personNear(a.x, a.y, s.shy, 0); if (q) return scare(a, q.x, q.y); }
  if (s.mig === 2 && birdLeaves(a, s)) return;
  if (s.diet === 'a') {       // crows and vultures: where something died
    if (a.food < 75) { const c = carcNear(a.x, a.y, s.alt > 3 ? 70 : 32); if (c) return toCarc(a, s, c); if (a.food < 35) a.food += 8; }
  } else if (s.diet === 'p') {       // owl and eagle
    if (a.food < 64) { const p = findPrey(a, s); if (p) return startHunt(a, s, p); if (a.food < 42 && rnd() < 0.5) a.food += 6; }
  } else if (s.k === 'meeuw') {       // gulls go where the fishers are
    if (rnd() < 0.6) { const b = S.boats && S.boats.length ? S.boats.reduce((m, o) => o.k === 'visser' && dist2(o.x, o.y, a.x, a.y) < (m ? dist2(m.x, m.y, a.x, a.y) : 900) ? o : m, null) : null, f = b || nearest(a.x, a.y, 14, false, p => p.act === A.FISH && !p.inside); if (f && flyTo(a, s, f.x + rrange(-2, 2), f.y + rrange(-1.5, 1.5), 1, !!b || rnd() < 0.5)) return; }
  }
  const r = s.home, soar = s.alt > 3, d2 = dist2(a.x, a.y, a.hx, a.hy);
  if (s.town === 1) { if (d2 > 1.3 && !up && rnd() < 0.3 && flyTo(a, s, a.hx, a.hy, 1)) return; } else if (s.town === 2) { if (rnd() < 0.8 && flyTo(a, s, a.hx + rrange(-r, r), a.hy + rrange(-r, r) * 0.8, 1, true)) return; }
  if (d2 > r * r * 2.2) { if (flyTo(a, s, a.hx + rrange(-3, 3), a.hy + rrange(-3, 3), 1, soar)) return; }
  if (up) { if (soar && rnd() < 0.8) { const an = Math.atan2(a.y - a.hy, a.x - a.hx) + rrange(0.7, 1.3), rr1 = r * rrange(0.35, 0.8); if (flyTo(a, s, a.hx + Math.cos(an) * rr1, a.hy + Math.sin(an) * rr1, 0.8, true)) return; } if (birdSpot(s, a.hx, a.hy, r) && flyTo(a, s, _bsx, _bsy, 1)) return; }
  else if (rnd() < (soar ? 0.5 : s.wade ? 0.16 : 0.3)) { if (soar) { if (flyTo(a, s, a.x + rrange(-5, 5), a.y + rrange(-5, 5), 0.8, true)) return; } else if (birdSpot(s, a.hx, a.hy, r) && flyTo(a, s, _bsx, _bsy, 1)) return; }
  else if (a.act === 6 && rnd() < 0.5) { const x = a.x + rrange(-2.5, 2.5), y = a.y + rrange(-2, 2), j = (y | 0) * W + (x | 0); if (x > 2 && y > 2 && x < W - 3 && y < g.H - 3 && g.terr[j] <= T.LAKE && !iceAt(j)) { const d = Math.hypot(x - a.x, y - a.y) || 1, T1 = d / 0.5; a.tx = x; a.ty = y; a.vx = (x - a.x) / T1; a.vy = (y - a.y) / T1; a.t0 = now; a.w = now + T1; a.dir = x >= a.x ? 1 : -1; a.zl = 0; return; } }       // paddling about
  if (a.act !== 6) a.act = rnd() < 0.35 ? 3 : 5; a.w = now + lull(s.wade ? 9 : 6, 9);
}
/* storks and swallows leave before the winter: they fly over the southern edge of the map and are kept in S.away until spring */
function birdLeaves(a, s) {
  if (CN < 2 || !chance(CN === 3 ? 0.6 : 0.12)) return false; if (a.g) { const L = S.nById.get(a.g); if (L && L._s === s && L.st !== 6) return false; }
  a.st = 6; if (!flyTo(a, s, a.x + rrange(-14, 14), G.H - 2.3, 1, true)) return birdGone(a); near(a.x, a.y, 14, true, b => { if (b.g === a.id && !b.held && b.st !== 6) { b.st = 6; flyTo(b, s, a.tx + (b.x - a.x), G.H - 2.3, 1, true); rouse(b); } }); return true;
}
function birdGone(a) { const w = a._s.warm; S.away.push({ k: a.k, hx: Math.round(w ? a.sx : a.hx), hy: Math.round(w ? a.sy : a.hy), age: r2n((S.time - a.born) / YEAR), life: r2n(a.life), male: a.male, g: a.g, id: a.id, x: Math.round(a.x) }); killAnimal(a, true, 'trek'); return true; }
function birdsReturn() {
  const A = S.away; if (!A || !A.length) return; const spring = CN <= 1, ids = new Map(), keep = []; let back = null, stork = null;
  for (const o of A) {
    const s = SPEC[o.k]; if (!s) continue; if (s.warm ? snowXY(o.hx, o.hy) > SNOW_OFF : !spring) { keep.push(o); continue; }       // its own land is still white, or it is not spring yet
    if (!s.warm && o.age + 0.5 > o.life) continue; let a;
    if (o.land) { a = mkAnimal(o.k, o.x + 0.5 + rrange(-1.2, 1.2), o.y + 0.5 + rrange(-1.2, 1.2), o.age); if (!beastOn(s, clampY(a.y) * G.W + clampX(a.x))) { a.x = o.x + 0.5; a.y = o.y + 0.5; } a.hx = a.x; a.hy = a.y; a.sx = o.hx; a.sy = o.hy; if (!o.g) a.st = 1; }       // on foot: back where it left, and from there home
    else { a = mkAnimal(o.k, clamp(o.x + rrange(-3, 3), 2, G.W - 3), G.H - 2.5, o.age + (s.warm ? 0 : 0.5)); a.hx = a.sx = o.hx; a.hy = a.sy = o.hy; a.z = s.alt; a.act = 4; flyTo(a, s, o.hx + rrange(-1, 1), o.hy + rrange(-1, 1), 1); }
    a.life = o.life; a.male = o.male; ids.set(o.id, a.id); a.g = o.g; if (s.warm) back = back || a; else if (o.k === 'ooievaar') stork = stork || o;
  }
  S.away = keep; if (!ids.size) return;
  for (const a of S.animals) if ((a._s.mig === 2 || a._s.warm) && a.g && ids.has(a.g)) a.g = ids.get(a.g);
  if (back && S.age && S.inN !== S.age.n && S.towns.length) { S.inN = S.age.n; addLog('poot', 'De dieren van het warme land zijn terug uit het zuiden', back.x, back.y, 2); }
  if (S.age && S.age.k === 'dageraad' && S.backN !== S.age.n) { const o = stork, t = o && S.towns.find(q => dist2(q.x, q.y, o.hx, o.hy) < 900); if (t) { S.backN = S.age.n; addLog('poot', `De ooievaars zijn terug in ${t.name}. Nu gelooft iedereen dat de winter voorbij is`, t.x, t.y, 2); } }
}

/* ---------------------------------------------------------------- once a day for every animal: hunger, age, young */
/* how much the season favours getting young: spring best, hardly any in winter; where no snow lies the winter matters little */
function seasonF(tp, small) { let f = [1.3, 1, 0.5, small ? 0.2 : 0.07][CN]; if (CN >= 2) { const w = 0.7 * (1 - snowOf(tp) * 1.6); if (w > f) f = w; } return f; }
function beastDay(a, s) {
  if (s.ghost) return false; const now = S.time, age = (now - a.born) / YEAR;
  if (age > a.life) { if (s.size >= 3 && !s.sea && !a.own) carrion(a.x, a.y, s.mv * 5, 1); killAnimal(a, true, 'oud'); return true; }
  if (a.hp < s.hp) a.hp = Math.min(s.hp, a.hp + s.hp * 0.3); if (a.own) { if (a.mom && age > s.wean) a.mom = 0; return false; }       // the village looks after its own animals
  const n = (S.acount[a.k] || 0) + (FG.aw[a.k] || 0), K = s.K || 0.5, d = s.diet, young = age < s.adult * 0.5, c = cellAt(a.x, a.y), tp = FG.temp[c];
  if (young && !s.town && n > K * 0.3 && chance(s.jm)) { killAnimal(a, true, 'jong'); return true; }       // not every young one makes it
  if (d === 'g' || d === 'b' || d === 'o') {
    const av = availOf(c, s), eat = s.bite * 3 * av * (young ? 0.5 : 1); FG.now[c] = FG.now[c] > eat ? FG.now[c] - eat : 0;
    a.food += a.st === 4 ? -0.8 : s.gain * av - s.burn * (1 + snowOf(tp) * (1 - s.fur) * 0.6);
  } else if (d === 'p') a.food -= s.burn * (1 + snowOf(tp) * (1 - s.fur) * 0.3); else if (d === 'a') a.food = Math.max(30, a.food - s.burn); else a.food = 80;       // crows and vultures always find a beetle, but only carrion makes them breed
  if (a.food > 100) a.food = 100; else if (a.food <= 0) { a.food = 0; if (chance(n < K * 0.3 ? 0.03 : 0.2)) { if (s.size >= 3 && !s.sea) carrion(a.x, a.y, s.mv * 4, 1); killAnimal(a, true, 'honger'); return true; } }
  if (n > K * 1.2 && !s.feral && chance(Math.min(0.4, (n / K - 1.2) * 0.5))) { killAnimal(a, true, 'ziekte'); return true; }       // far too many: sickness goes round
  if (a.mom) { if (age > s.wean) { a.mom = 0; if (!s.herd) { a.g = 0; disperse(a, s, 14, 44); } } return false; }
  if (!a.male && age >= s.adult) {
    if (a.preg) { if (now >= a.preg) litter(a, s); }
    else if (now > a.last && a.food > 32 && n < K && chance(s.rate * seasonF(tp, s.size < 2) * Math.min(1, (1 - n / K) * 1.7) * clamp((a.food - 25) / 40, 0.1, 1)) && roomFor(a, s)) a.preg = now + s.gest * DAY * rrange(0.8, 1.2);
  }
  if (s.k === 'beer' && CN === 3 && a.st !== 4 && snowOf(tp) > 0.35) a.st = 4;       // the bear looks for a den and sleeps until the snow has gone
  if (!a.g && !s.mood) leadDay(a, s); else if (s.warm) { if (!a.g) warmDay(a, s); else if (a.st === 1) a.st = 0; }       // a snake or a parrot has no other daily rule, and only a leader is on the march
  return false;
}
/* is there room for more of this kind around here? */
function roomFor(a, s) { if (s.town || s.feral) return true; const lim = s.grp[1] * 1.4 + s.dens * 1.1 + 1; let n = 0; near(a.x, a.y, 20, true, b => { if (b._s === s && !b.own) n++; }); return n < lim || chance(lim / n * 0.4); }
function litter(a, s) {
  let m = s.lit[0] + rint(s.lit[1] - s.lit[0] + 1); if (a.food < 60 && m > 1) m--; const L = a.g || a.id;
  for (let k = 0; k < m; k++) { const c = mkAnimal(a.k, a.x, a.y, 0); c.mom = a.id; c.g = s.herd ? L : 0; c.hx = a.hx; c.hy = a.hy; c.sx = a.sx; c.sy = a.sy; c.food = 75; c.z = a.act === 4 ? a.zl : a.z; c.act = s.fly ? 5 : 0; c.own = a.own; c.w = S.time + 1 + rnd(); }
  a.preg = 0; a.last = S.time + s.gap * YEAR;
}
/* a young animal, or a herd that has split off, looks for land of its own: good for its kind, with food, and not crowded */
function disperse(a, s, r0, r1) {
  let bx = -1, by = 0, bs = 0.04; const pr = s.pred, reg = s.fly || s.sea ? 0 : G.region[(a.y | 0) * G.W + (a.x | 0)];
  for (let k = 0; k < 7; k++) { const an = rnd() * 6.283, d = r0 + rnd() * (r1 - r0), x = a.x + Math.cos(an) * d, y = a.y + Math.sin(an) * d; if (x < 3 || y < 3 || x > G.W - 4 || y > G.H - 4) continue; const j = (y | 0) * G.W + (x | 0); if (!s.hab[G.terr[j]] || (reg && G.region[j] !== reg) || G.own[j]) continue; const c = cellAt(x, y), v = suitCell(s, c) * (0.4 + availOf(c, s)) / (1 + (pr ? FG.pred[c] * 1.5 : FG.crowd[c] * 0.12)); if (v > bs) { bs = v; bx = x; by = y; } }
  if (bx < 0) return false; a.hx = a.sx = bx; a.hy = a.sy = by; return true;
}
/* how good a cell is as a home right now */
function homeScore(s, c) { const v = suitCell(s, c); if (!v) return 0; return s.pred ? v * (0.5 + Math.min(8, FG.crowd[c]) * 0.3) / (1 + FG.pred[c] * 0.4) : v * (0.3 + availOf(c, s)) / (1 + FG.crowd[c] * 0.06); }
const TREK = [[0, 12], [-8, 10], [8, 10], [-12, 3], [12, 3]], NEAR4 = [[8, 0], [-8, 0], [0, 8], [0, -8]];
/* the leader of a herd, or an animal on its own, once a day: split a herd that is too big, look for company, and move the home with the seasons */
function leadDay(a, s) {
  const W = G.W;
  if (s.herd && !s.town) {
    const F = []; near(a.x, a.y, 10, true, b => { if (b.g === a.id && !b.mom && !b.dead) F.push(b); });
    if (F.length + 1 > s.grp[1] * 1.3) { const L = F[rint(F.length)]; L.g = 0; L.hx = a.hx; L.hy = a.hy; L.sx = a.sx; L.sy = a.sy; for (let k = 0; k < F.length; k += 2) if (F[k] !== L) F[k].g = L.id; if (a.st !== 1) disperse(L, s, 18, 55); }       // half of them go their own way
    else if (!F.length && chance(0.5)) { const b = nearest(a.x, a.y, 24, true, q => q !== a && q._s === s && !q.own && !q.dead && !q.mom && q.g !== a.id); if (b) { const L = b.g ? S.nById.get(b.g) : b; if (L && L !== a && !L.g && L._s === s) { a.g = L.id; return; } } }
  }
  if (s.sea) { if (chance(0.3)) { const x = a.hx + rrange(-14, 14), y = a.hy + rrange(-14, 14); if (x > 3 && y > 3 && x < W - 4 && y < G.H - 4 && s.hab[G.terr[(y | 0) * W + (x | 0)]]) { a.hx = x; a.hy = y; } } return; }
  if (s.town) { if (s.town === 1 && !G.bld[(a.hy | 0) * W + (a.hx | 0)]) nestAgain(a); return; }
  if (G.own[clampY(a.hy) * W + clampX(a.hx)] && a.st !== 1 && !s.fly && disperse(a, s, 12, 34)) return;       // people have come to live here
  if (s.warm && warmDay(a, s)) return;       // the warm kinds and the snow
  const hc = cellAt(a.hx, a.hy), deep = snowOf(FG.temp[hc]), long = (S.frost || 0) > 0.95, far = Math.abs(a.sx - a.hx) + Math.abs(a.sy - a.hy) > 3;
  if (s.mig === 1 && deep > (s.fur > 0.7 ? 0.8 : 0.5)) return s.fly ? birdTrek(a, s) : trekSouth(a, s, hc, deep);       // snowed in
  if (long && s.fur > 0.7 && s.pred && chance(0.35)) return trekSouth(a, s, hc, deep);       // the hunters of the north come down behind the herds
  if (far && snowOf(FG.temp[cellAt(a.sx, a.sy)]) < 0.3) { const dx = a.sx - a.hx, dy = a.sy - a.hy, d = Math.hypot(dx, dy); if (s.fly) { a.hx = a.sx; a.hy = a.sy; a.st = 0; trekFlight(a, s, a.hx, a.hy); } else if (d <= 13) { a.hx = a.sx; a.hy = a.sy; if (a.st === 1) a.st = 0; } else { a.hx += dx / d * 12; a.hy += dy / d * 12; } return; }       // the snow has gone: back to the summer land
  if (s.dang && a.food < 40 && long && S.towns.length) {       // deep winter and an empty belly: wolves and bears come to the villages
    let t = null, bd = 3600; for (const q of S.towns) { const d = dist2(q.x, q.y, a.hx, a.hy); if (d < bd) { bd = d; t = q; } }
    if (t) { const d = Math.sqrt(bd), r = (t.rad || 9) + 6; if (d > r + 3) { const st = Math.min(10, d - r); a.hx += (t.x - a.hx) / d * st; a.hy += (t.y - a.hy) / d * st; } if (d < r + 12 && s.k === 'wolf' && fresh('huilen' + t.id, 9)) addLog('poot', `Wolven huilen rond ${t.name}. Niemand gaat nog alleen het bos in`, t.x, t.y, 2); return; }
  }
  if (s.pred && a.food < 48 && chance(0.6)) {       // follow the prey
    let bx = 0, by = 0, bs = preyAt(hc) + 1.5; for (let k = 0; k < 6; k++) { const an = rnd() * 6.283, d = 10 + rnd() * 18, x = a.hx + Math.cos(an) * d, y = a.hy + Math.sin(an) * d; if (x < 4 || y < 4 || x > W - 5 || y > G.H - 5) continue; const q = (y | 0) * W + (x | 0); if (!s.fly && !(G.cost[q] > 0) || G.own[q] || !s.hab[G.terr[q]]) continue; const c = cellAt(x, y), v = preyAt(c); if (v > bs) { bs = v; bx = x; by = y; } } if (bx) { const d = Math.hypot(bx - a.hx, by - a.hy), st = Math.min(d, 13); a.hx += (bx - a.hx) / d * st; a.hy += (by - a.hy) / d * st; if (!long) { a.sx = a.hx; a.sy = a.hy; } return; }
  }
  if (far || !chance(0.3)) return;
  let bs = homeScore(s, hc) * 1.25, bx = 0, by = 0; for (const [ox, oy] of NEAR4) { const x = a.hx + ox, y = a.hy + oy; if (x < 4 || y < 4 || x > W - 5 || y > G.H - 5) continue; const v = homeScore(s, cellAt(x, y)); if (v > bs && (s.fly || G.cost[(y | 0) * W + (x | 0)] > 0)) { bs = v; bx = ox; by = oy; } }
  if (bx || by) { a.hx += bx; a.hy += by; a.sx = a.hx; a.sy = a.hy; }
}
/* how much there is to hunt in this cell and the ones around it, shared with the hunters that are there already */
function preyAt(c) { const C = FG.crowd, w = FG.w, n = FG.n; let v = C[c] * 2, p = FG.pred[c]; if (c > w && c < n - w - 1) v += C[c - 1] + C[c + 1] + C[c - w] + C[c + w]; return v / (1 + p * 0.5); }
/* ---------------------------------------------------------------- the warm lands and the snow
   Animals of the warm south (s.warm: zebra, antelope, elephant, lion, monkey ...) do not stay where the snow lies. Snow here is the snow the player sees: snowAt (js/31_ages.js), the same line as the picture.
   When their land turns white the herd goes to the nearest green land of its own region where it can live, along a real path, a day's march at a time (a._tp the way, a._ti how far along it).
   When there is none (a cold world, the Long Night) it goes south and on out of the world, and is kept in S.away like the storks. When its own land (a.sx, a.sy) is green again it comes back. */
const SNOW_OFF = -0.02, SNOW_ON = 0.04, snowXY = (x, y) => snowAt(clampY(y) * G.W + clampX(x)), cellMid = c => Math.min(G.H - 2, ((c / FG.w) | 0) * 8 + 4) * G.W + Math.min(G.W - 2, c % FG.w * 8 + 4);
function warmDay(a, s) {
  const far = dist2(a.hx, a.hy, a.sx, a.sy) > 9;
  if (a.st === 6) {       // on its way out of the world
    if (snowXY(a.sx, a.sy) < SNOW_OFF) { a.st = 1; a._tp = null; return warmBack(a, s); }       // the snow has gone already
    if (s.fly) return true; if (++a._d >= 2 || !a._tp || a._ti >= a._tp.length - 1) { herdFades(a); return true; } marchOn(a, s); return true;
  }
  if (a._tp) { if (a._ti < a._tp.length - 1) { marchOn(a, s); return true; } a._tp = null; }
  if (snowXY(a.hx, a.hy) <= SNOW_ON) { if (!far) { if (a.st === 1) a.st = 0; return false; } return snowXY(a.sx, a.sy) < SNOW_OFF ? warmBack(a, s) : true; }       // a guest in green land waits there until its own land is green again
  if (s.amph || s.k === 'slang') { herdFades(a); return true; }       // a crocodile or a snake creeps away where it is
  const j = greenLand(a, s);
  if (j >= 0) { if (s.fly) { a.hx = j % G.W + 0.5; a.hy = ((j / G.W) | 0) + 0.5; a.st = 1; trekFlight(a, s, a.hx, a.hy); return true; } if (marchTo(a, j)) { a.st = 1; marchOn(a, s); herdNews(a, s); return true; } }
  return warmOut(a, s);
}
/* the cells without snow, looked up at most twice a day for all herds together (none at all in the Long Night) */
function greenCells() { const now = S.time, f = S.frost || 0, L = FG.green; if (L && L.s === S && now - L.t < DAY * 0.5 && now >= L.t && Math.abs(f - L.f) < 0.03) return L; const o = []; for (let c = 0; c < FG.n; c++) if (FG.cap[c] >= 20 && snowAt(cellMid(c)) <= SNOW_OFF) o.push(c); o.t = now; o.f = f; o.s = S; return FG.green = o; }
/* the nearest land without snow in this region where the kind can live: a tile, or -1 when it is further than a herd can walk before it is too late */
const FAR_MARCH = 150;
function greenLand(a, s) {
  const W = G.W, reg = s.fly ? 0 : G.region[clampY(a.y) * W + clampX(a.x)]; let b = -1, bs = 1e9;
  for (const c of greenCells()) { const j = cellMid(c), far = Math.abs(j % W - a.hx) + Math.abs(((j / W) | 0) - a.hy); if (far > FAR_MARCH || G.own[j] || (!s.fly && (!G.cost[j] || G.cost[j] > 14 || G.region[j] !== reg))) continue; const v = suitCell(s, c); if (v < 0.02) continue; const d = far + FG.crowd[c] * 1.5 - Math.min(16, v * 12); if (d < bs) { bs = d; b = j; } }
  return b;
}
function marchTo(a, j, most) { const W = G.W, p = findPath(a.x, a.y, j % W, (j / W) | 0, most || 8000, 2); if (!p || p.length < 2) return false; a._tp = p; a._ti = 0; return true; }
/* the next day's march: the home moves on along the way, and the leader walks there over the path */
function marchOn(a, s) {
  const W = G.W, p = a._tp; let e = Math.min(p.length - 1, a._ti + 26); while (e < p.length - 1 && noStop(s, p[e])) e++;
  const seg = p.slice(a._ti + 1, e + 1), j = p[e]; a._ti = e; a.hx = j % W + 0.5; a.hy = ((j / W) | 0) + 0.5; if (!seg.length) return;
  a._p = bends(a.x, a.y, seg); a._pi = 0; a.tx = -1; a.w = S.time + 0.3 + rnd(); rouse(a);
}
function warmBack(a, s) {
  if (s.fly) { a.hx = a.sx; a.hy = a.sy; a.st = 0; trekFlight(a, s, a.hx, a.hy); return true; }
  if (marchTo(a, clampY(a.sy) * G.W + clampX(a.sx))) { a.st = 1; marchOn(a, s); return true; }
  a.sx = a.hx; a.sy = a.hy; a.st = 0; return false;       // no way back: this is home now
}
/* no green land to go to: south, and on out of the world */
function warmOut(a, s) {
  const W = G.W; a.st = 6; a._d = 0; a._tp = null;
  if (s.fly) { if (!flyTo(a, s, a.x + rrange(-14, 14), G.H - 2.3, 1, true)) { birdGone(a); return true; } near(a.x, a.y, 14, true, b => { if (b.g === a.id && !b.held && b.st !== 6) { b.st = 6; b.sx = a.sx; b.sy = a.sy; flyTo(b, s, a.tx + (b.x - a.x), G.H - 2.3, 1, true); rouse(b); } }); }
  else { const reg = G.region[clampY(a.y) * W + clampX(a.x)]; let b = -1, bs = a.y + 6; const cy = (a.y / 8) | 0, cx = (a.x / 8) | 0; for (let r = cy; r <= Math.min(FG.h - 1, cy + 6); r++) for (let q = Math.max(0, cx - 4); q <= Math.min(FG.w - 1, cx + 4); q++) { const j = cellMid(r * FG.w + q), x = j % W, y = (j / W) | 0; if (!G.cost[j] || G.cost[j] > 14 || G.region[j] !== reg) continue; const v = y - Math.abs(x - a.x) * 0.4; if (v > bs) { bs = v; b = j; } } if (b >= 0 && marchTo(a, b, 2600)) marchOn(a, s); }       // only the two days' march that will be seen
  if (S.age && S.outN !== S.age.n && S.towns.length && (S.frost || 0) > 1.05) { S.outN = S.age.n; addLog('poot', 'De dieren van het warme land trekken weg naar het zuiden. Het is er te koud geworden', a.x, a.y, 2); }
  return true;
}
/* the herd goes from sight: the leader, those that follow it and their young, a few seconds one after the other */
function herdFades(L) {
  const now = S.time, go = b => { b.st = 8; b.sx = L.sx; b.sy = L.sy; b.tx = -1; b._p = null; b.act = 0; b.foe = b.foeA = 0; b.run = 0; b.w = now + 1.5 + rnd() * 2.5; rouse(b); }; go(L);
  for (const b of S.animals) { if (b === L || b.dead || b.own || b.held || b._s !== L._s || b.st === 8) continue; const m = b.mom ? S.nById.get(b.mom) : null; if (b.g === L.id || (m && (m === L || m.g === L.id))) go(b); }
}
function beastGone(a) { S.away.push({ k: a.k, hx: Math.round(a.sx), hy: Math.round(a.sy), age: r2n((S.time - a.born) / YEAR), life: r2n(a.life), male: a.male, g: a.g, id: a.id, x: Math.round(a.x - 0.5), y: Math.round(a.y - 0.5), land: a._s.fly ? 0 : 1 }); killAnimal(a, true, 'trek'); }
function herdNews(a, s) { if (s.herd && !s.pred && s.size >= 3 && S.age && S.trekN !== S.age.n && (S.frost || 0) > 0.95 && S.towns.length) { S.trekN = S.age.n; addLog('poot', `Grote kuddes ${s.many} trekken naar het zuiden, weg van de sneeuw`, a.x, a.y, 2); } }
/* a day's march out of the deep snow: south where the land allows it, else sideways, to where the snow is thinner and something grows. The herd remembers its summer land (a.sx, a.sy) and goes back */
function trekSouth(a, s, hc, deep) {
  const W = G.W, reg = G.region[(a.y | 0) * W + (a.x | 0)], worth = (q, oy) => (1 - snowOf(FG.temp[q])) * 1.2 + FG.now[q] / 300 - FG.crowd[q] * 0.012 + (oy > 9 ? 0.06 : 0); let bx = -1, by = 0, bs = worth(hc, 0) + 0.02;
  for (const [ox, oy] of TREK) { const x = a.hx + ox, y = a.hy + oy; if (x < 4 || y < 4 || x > W - 5 || y > G.H - 5) continue; const j = (y | 0) * W + (x | 0); if (!G.cost[j] || G.cost[j] > 14 || G.own[j] || (reg > 0 && G.region[j] !== reg)) continue; const q = cellAt(x, y); if (s.pred && snowOf(FG.temp[q]) < 0.45) continue; const v = worth(q, oy); if (v > bs) { bs = v; bx = x; by = y; } }
  if (bx < 0) return; a.hx = bx; a.hy = by; if (a.st !== 4) a.st = 1;
  herdNews(a, s);
}
/* water birds look for open water further south, and the whole flock goes at once, in a V */
function birdTrek(a, s) {
  const W = G.W; for (let k = 0; k < 24; k++) { const x = a.hx + rrange(-40, 40), y = a.hy + 8 + rnd() * Math.max(70, G.H * 0.55); if (x < 4 || y < 4 || x > W - 5 || y > G.H - 5) continue; const j = (y | 0) * W + (x | 0), c = cellAt(x, y); if (!s.hab[G.terr[j]] || snowOf(FG.temp[c]) > 0.4 || iceAt(j) || suitCell(s, c) < 0.02) continue; a.hx = x; a.hy = y; a.st = 1; return trekFlight(a, s, x, y); }
}
function trekFlight(a, s, x, y) {
  const F = [a]; near(a.x, a.y, 12, true, b => { if (b.g === a.id && !b.held && !b.dead) F.push(b); }); const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  F.forEach((b, i) => { const r = (i + 1) >> 1, side = i & 1 ? 1 : -1, ox = -ux * r * 0.95 - uy * side * r * 0.75, oy = -uy * r * 0.95 + ux * side * r * 0.75; b.hx = a.hx; b.hy = a.hy; if (i && dist2(b.x, b.y, a.x + ox, a.y + oy) < 30) { b.x = a.x + ox; b.y = a.y + oy; } b.z = Math.max(b.z, 0); if (flyTo(b, s, x + ox, y + oy, 1)) { b.w = S.time + d / s.sp; b.vx = (b.tx - b.x) / (b.w - S.time); b.vy = (b.ty - b.y) / (b.w - S.time); } rouse(b); });
}
/* the roof with the nest is gone: another roof in the village, or else it stays where it was */
function nestAgain(a) { let t = null, bd = 900; for (const q of S.towns) { const d = dist2(q.x, q.y, a.hx, a.hy); if (d < bd) { bd = d; t = q; } } const hs = t ? doneAll(t, 'house') : NOB; if (hs.length) { const b = hs[rint(hs.length)]; a.hx = a.sx = b.x + b.w / 2; a.hy = a.sy = b.y + 0.6; } }

/* ---------------------------------------------------------------- once a day for the whole world */
const FAUNA_V = 2;
function animalsDaily() {
  faunaReady(); const herds = faunaCount(); if (S.fauna !== FAUNA_V) faunaUpgrade(); if (S.fday === DN) return; S.fday = DN; faunaCaps(FG.kd, 4); FG.kd = (FG.kd + 4) % SPECL.length;
  const C = S.carc, keep = DAY * (1.5 + ((S.frost || 0) > 0.8 ? 2 : 0)); for (let i = C.length - 1; i >= 0; i--) if (C[i].m <= 0 || S.time - C[i].t > keep) C.splice(i, 1);
  if (S.wild !== false) { for (const s of SPECL) { const n = (S.acount[s.k] || 0) + (FG.aw[s.k] || 0); if (s.town || s.feral || s.K < 2 || n >= s.K * 0.22 || !chance(0.35)) continue; placeGroup(s, Math.max(2, Math.ceil(s.K * 0.3 - n))); } villageBirds(); }       // a kind that has become rare gets company from beyond the edge of the map
  birdsReturn(); ghostsDaily();
  stockLimit(); for (const t of S.towns) stockDay(t, herds.get(t.id) || NOB);
}
/* a group of this kind somewhere on land that suits it; returns how many came */
function placeGroup(s, max) {
  const n = FG.n, W = G.W; let c = -1; for (let z = 0; z < 90; z++) { const q = rint(n), v = suitCell(s, q); if (v > 0 && rnd() < v * 3 + 0.03 && !(s.warm && snowAt(cellMid(q)) > SNOW_OFF)) { c = q; break; } } if (c < 0) return 0;
  const x0 = (c % FG.w) * 8, y0 = ((c / FG.w) | 0) * 8; let j = -1;
  for (let z = 0; z < 20 && j < 0; z++) { const x = x0 + rint(8), y = y0 + rint(8); if (x < 2 || y < 2 || x > W - 3 || y > G.H - 3) continue; const q = y * W + x; if (!s.hab[G.terr[q]] || G.own[q]) continue; if (s.fly || beastOn(s, q)) j = q; }
  if (j < 0) return 0; const m = Math.max(1, Math.min(max, s.grp[0] + rint(s.grp[1] - s.grp[0] + 1))), X = j % W + 0.5, Y = ((j / W) | 0) + 0.5; let L = null;
  for (let k = 0; k < m; k++) {
    let x = X, y = Y; if (k) { x += rrange(-1.6, 1.6); y += rrange(-1.6, 1.6); const q = (y | 0) * W + (x | 0); if (s.fly ? (G.terr[q] <= T.LAKE) !== (G.terr[j] <= T.LAKE) : !beastOn(s, q)) { x = X; y = Y; } }
    const a = mkAnimal(s.k, x, y, k ? undefined : s.adult + rnd() * s.life * 0.4); a.hx = a.sx = X; a.hy = a.sy = Y; if (L) a.g = L.id; else L = a; if (s.fly) { const q = (y | 0) * W + (x | 0); a.z = perchZ(s, q); a.act = G.terr[q] <= T.LAKE ? 6 : 5; }
  }
  return m;
}
/* a new world: every kind where it belongs */
function seedAnimals() { const keep = _rs; seedRnd((G.seed * 7919 + 13) | 0); faunaReady(); S.fauna = FAUNA_V; for (const s of SPECL) seedKind(s, 0.72); faunaCount(); _rs = keep; }       // with its own string of chances, so the rest of a new world does not depend on how many animals it got
function seedKind(s, share) { if (s.town || s.feral || s.K < 1) return; let n = S.acount[s.k] || 0; const want = Math.round(s.K * share); for (let z = 0; z < 300 && n < want; z++) n += placeGroup(s, want - n); }
/* a world from before there were so many kinds: the new ones arrive, once */
function faunaUpgrade() { S.fauna = FAUNA_V; let n = 0; for (const s of SPECL) if (!(S.acount[s.k] > 0)) { const b = S.animals.length; seedKind(s, 0.6); n += S.animals.length - b; } if (n > 20 && S.towns.length) addLog('poot', 'Nieuwe dieren trekken het land in: vossen, vogels, vissen en meer', 0, 0, 2); faunaCount(); }
/* storks, swallows and crows come to the villages */
function villageBirds() {
  if (CN > 1 || !S.towns.length) return; const aw = k => { let n = 0; for (const o of S.away) if (o.k === k) n++; return n; }, t = S.towns[rint(S.towns.length)], hs = doneAll(t, 'house'), W = G.W, ey = G.H - 3; if (!hs.length) return;
  const near1 = (k, r) => { let n = 0; near(t.x, t.y, r, true, a => { if (a.k === k) n++; }); for (const o of S.away) if (o.k === k && dist2(o.hx, o.hy, t.x, t.y) < r * r) n++; return n; };
  let s = SPEC.ooievaar;
  if ((t.race === RACE_HUMAN || t.race === RACE_GNOME) && hs.length >= 7 && S.acount.ooievaar + aw('ooievaar') < s.K && near1('ooievaar', 16) < Math.min(3, (hs.length / 7) | 0) * 2 && chance(0.5)) {
    const b = hs[rint(hs.length)], hx = b.x + b.w / 2, hy = b.y + 0.6; let L = null; for (let k = 0; k < 2; k++) { const a = mkAnimal('ooievaar', clamp(t.x + rrange(-6, 6), 2, W - 3), ey, s.adult + rnd() * 6); a.male = k; a.hx = a.sx = hx; a.hy = a.sy = hy; a.z = s.alt; a.act = 4; if (L) a.g = L.id; else L = a; flyTo(a, s, hx + k * 0.3, hy, 1); }
    if (fresh('ooievaar' + t.id, 40)) addLog('poot', `Ooievaars bouwen een nest op een dak in ${t.name}`, t.x, t.y, 1);
  }
  s = SPEC.zwaluw;
  if (t.race !== RACE_ORC && t.race !== RACE_DWARF && hs.length >= 3 && S.acount.zwaluw + aw('zwaluw') < s.K && near1('zwaluw', 12) < Math.min(6, (hs.length / 3) | 0) && chance(0.5)) { let L = null; for (let k = 0; k < 3; k++) { const a = mkAnimal('zwaluw', clamp(t.x + rrange(-6, 6), 2, W - 3), ey, 0.5 + rnd() * 2); a.hx = a.sx = t.x + 0.5; a.hy = a.sy = t.y + 0.5; a.z = s.alt; a.act = 4; if (L) a.g = L.id; else L = a; flyTo(a, s, t.x + rrange(-3, 3), t.y + rrange(-3, 3), 1, true); } }
  s = SPEC.kraai;
  if (t.people.length >= 12 && S.acount.kraai < s.K && near1('kraai', 18) < 3 && chance(0.3)) { let L = null; for (let k = 0; k < 4; k++) { const x = clamp(t.x + rrange(-9, 9), 2, W - 3), y = clamp(t.y + rrange(-9, 9), 2, G.H - 3), a = mkAnimal('kraai', x, y); a.hx = a.sx = t.x + 0.5; a.hy = a.sy = t.y + 0.5; a.z = s.alt; a.act = 4; if (L) a.g = L.id; else L = a; flyTo(a, s, x + rrange(-2, 2), y + rrange(-2, 2), 1); } }
}
/* ---------------------------------------------------------------- livestock: animals with an owner */
/* what every people keeps, in parts of a herd */
const STOCK = [{ koe: 3, schaap: 4, varken: 2, kip: 4, paard: 1, hond: 1 }, { hert: 3, zwaan: 1 }, { geit: 5 }, { zwijn: 4, wolf: 1 }, { kip: 4, konijn: 3 }];
/* kinds that stay close to the houses or in the farmyard instead of going to the pasture; kinds that are never slaughtered */
const YARD = { kip: 1, varken: 1, konijn: 1, wolf: 1, zwijn: 1 }, NOMEAT = { hond: 1, paard: 1, wolf: 1, hert: 1, zwaan: 1 };
/* what one grown animal gives a day in the open season: [food, cloth, wares]; milk and eggs come from the females */
const GIVES = { koe: [0.5, 0, 0], geit: [0.3, 0.03, 0], schaap: [0.08, 0.1, 0], kip: [0.1, 0, 0], hert: [0, 0, 0.03], konijn: [0, 0, 0.02] };
/* young per birth for the kinds people keep */
const TLIT = { koe: 1, paard: 1, hert: 1, geit: 1, schaap: 1, varken: 3, zwijn: 3, kip: 3, konijn: 3, hond: 2, wolf: 2, zwaan: 2 };
/* a village of people has cattle or sheep, whatever suits its land; only a livestock village keeps both */
const STOCKKOE = { koe: 7, varken: 2, kip: 3, paard: 1, hond: 1 }, STOCKSCHAAP = { schaap: 7, varken: 2, kip: 3, paard: 1, hond: 1 }, STOCKVEE = { koe: 5, schaap: 6, varken: 2, kip: 2, paard: 1, hond: 1 };
const stockKinds = t => t.race !== RACE_HUMAN ? STOCK[t.race] : t.vee ? STOCKVEE : hash2(t.id, 7) < (t.temp < 95 || t.geo && t.geo.hill ? 0.25 : 0.6) ? STOCKKOE : STOCKSCHAAP;
/* how many animals a village wants: a livestock village (t.vee) far more than another, and less where the pasture is eaten bare (t.wf) */
function stockWant(t) { const pop = t.people.length; if (pop < 8) return 0; return Math.round((t.vee ? clamp(pop * 0.7, 9, 46) : clamp(pop * 0.28, 3, 20)) * (FG.stockF || 1) * (t.wf || 1)); }
function stockWantOf(t, k) { const K = stockKinds(t); if (!K[k]) return 0; let sum = 0; for (const q in K) sum += K[q]; const n = stockWant(t) * K[k] / sum; return n < 0.4 ? 0 : Math.max(k === 'hond' || k === 'paard' || k === 'wolf' || k === 'zwaan' ? 1 : 2, Math.round(n)); }
/* how many herders the animals need */
const herdersWant = t => { let n = 0; if (t.stock) for (const k in t.stock) if (k !== 'hond' && k !== 'wolf' && k !== 'zwaan') n += t.stock[k] * (k === 'kip' || k === 'konijn' ? 0.4 : 1); return n >= 2 ? 1 + ((n / 13) | 0) : 0; };

/* the farmyards of a village that are ready to use; remembered until something is built or lost */
function farmsOf(t) { if (!t._i) bIdx(t); const c = t._fa; if (c && c.i === t._i) return c.L; const L = []; for (const f of (t.pl && t.pl.farm) || NOB) { const b = S.bById.get(f.b); if (b && b.prog >= 1) L.push(f); } t._fa = { i: t._i, L }; return L; }
const inPen = (f, x, y) => x > f.pen.x + 0.3 && x < f.pen.x + f.pen.w - 0.3 && y > f.pen.y + 0.35 && y < f.pen.y + f.pen.h - 0.05;
/* the way from the gate of a farm to the pasture, as a row of tiles */
function herdWay(t, f) {
  const w = t.wei, c = f._w; if (!w) return NOB; if (c && c.to === w && DN - c.d < 8 && DN >= c.d) return c.L;
  const W = G.W, p = findPath(f.out % W, (f.out / W) | 0, w % W, (w / W) | 0, 2600, 1), L = p && p.length ? bends(f.out % W + 0.5, ((f.out / W) | 0) + 0.5, p) : []; f._w = { to: w, d: DN, L }; return L;
}
/* where the animals graze by day, for a village without a farm the town planner knows */
function pastureOf(t) {
  const i = t.wei; if (i && !G.bld[i] && G.cost[i]) return i; if (t.weiT > S.time) return 0; t.weiT = S.time + DAY * 2; const m = typeof meadow === 'function' ? meadow(t) : 0; if (m) return t.wei = m;
  const n = RING.upto(15), W = G.W, reg = G.region[t.y * W + t.x]; let b = 0, bs = 0;
  for (let k = RING.upto(6); k < n; k += 2) { const x = t.x + RING.dx[k], y = t.y + RING.dy[k]; if (x < 4 || y < 4 || x > W - 5 || y > G.H - 5) continue; const j = y * W + x; if (G.region[j] !== reg || G.bld[j] || G.str[j] || G.road[j] || G.cost[j] > 8) continue; let c = 0; for (let z = 0; z < 8; z++) { const q = j + DIR8[z][0] * 2 + DIR8[z][1] * 2 * W; if (!G.bld[q] && G.cost[q] && G.cost[q] < 9) c++; } const v = c + FORAGE[G.terr[j]] + hash2(j, t.id); if (c > 5 && v > bs) { bs = v; b = j; } }
  return t.wei = b;
}
/* where the herder finds the barn: at the gate of the farm, or at its door when the snow lies; without a farm where the animals lie at night */
function penOf(t) { const F = farmsOf(t); if (F.length) { const f = F[DN % F.length]; return snowOf(t.temp) > 0.55 ? f.door : f.out; } return nightSpot(t); }
/* where the animals lie at night as long as there is no barn: together at the village side of the pasture */
function nightSpot(t) {
  const i = t.pen; if (i && !G.bld[i] && G.cost[i]) return i; const w = pastureOf(t); if (!w) return t.pen = 0;
  const W = G.W, wx = w % W, wy = (w / W) | 0, d = Math.hypot(t.x - wx, t.y - wy) || 1; for (const k of [3, 2, 4, 1]) { const x = Math.round(wx + (t.x - wx) / d * k), y = Math.round(wy + (t.y - wy) / d * k), j = y * W + x; if (inb(x, y) && !G.bld[j] && G.cost[j] && G.cost[j] < 9) return t.pen = j; } return t.pen = w;
}
/* a dog keeps wolves, foxes and bears away from the herd */
function dogGuard(a, s) {
  const b = nearest(a.x, a.y, 9, true, q => q._s.pred === 1 && q._s.size >= 2 && !q._s.ghost && !q.own && !q._s.fly && !q._s.sea && !q.dead); if (!b) return false;
  const d2 = dist2(a.x, a.y, b.x, b.y); if (d2 < 14) { scare(b, a.x, a.y); a.act = 0; a.w = S.time + 2; return true; } if (walkTo(a, s, b.x, b.y, 1.3)) { a.run = 1; return true; } return false;
}
/* one stretch along the way between farm and pasture; to = 1 towards the pasture, -1 towards the farm. False when it is there */
function onWay(a, s, t, f, to) {
  const W = G.W, L = herdWay(t, f), n = L.length, X = j => j < 0 ? f.out % W + 0.5 : j >= n ? t.wei % W + 0.5 : L[j] % W + 0.5, Y = j => j < 0 ? ((f.out / W) | 0) + 0.6 : j >= n ? ((t.wei / W) | 0) + 0.5 : ((L[j] / W) | 0) + 0.5;
  let k = -1, bd = 1e9; for (let j = -1; j <= n; j++) { const d = dist2(a.x, a.y, X(j), Y(j)); if (d < bd) { bd = d; k = j; } } if (bd < 3.4) k += to; if (k < -1 || k > n) return false;
  return walkTo(a, s, X(k) + rrange(-0.45, 0.45), Y(k) + rrange(-0.35, 0.35), 1.05);
}
function tameThink(a, s) {
  if (a.mee && wolfAtWar(a, s)) return; const t = S.tById.get(a.own), now = S.time; if (!t) { a.own = 0; a.g = 0; a.st = 0; a.hx = a.sx = a.x; a.hy = a.sy = a.y; a.w = now + 1; return; }       // the village is gone: it runs wild
  if (a.mom) return youngThink(a, s); a.g = 0; if (s.k === 'hond' && dogGuard(a, s)) return; if (a._p && a.st !== 3 && leadOn(a, s)) return;
  const W = G.W, h = HN + (a.id % 7) * 0.12 - 0.36, night = h < 5.9 || h > 20.1, dusk = h > 17.9, cold = snowOf(t.temp) > 0.55, elf = t.race === RACE_ELF, yard = YARD[a.k] === 1 || (elf && a.id % 3 === 0 && !night && !dusk), F = elf || a.k === 'wolf' || (a.k === 'kip' && t.race === RACE_HUMAN) ? NOB : farmsOf(t), gz = F.length && !yard && !((a.k === 'schaap' || a.k === 'geit') && hash2(a.id, 9) < 0.25) && typeof grazeOf === 'function' ? grazeOf(a, t) : null, home = night || dusk || cold;
  let f = null; if (gz) for (const q of F) if (inPen(q, gz[0], gz[1])) f = q; const stay = !!f; if (!f && F.length) f = F[a.id % F.length];       // stay: this one grazes inside the fence all day, the others go out to the pasture
  if (f && (home || yard || stay)) {       // to the farm
    const ox = f.out % W + 0.5, oy = ((f.out / W) | 0) + 0.6, ins = inPen(f, a.x, a.y);
    if (cold) {       // snow: into the barn, day and night
      const dx = f.door % W + 0.5, dy = ((f.door / W) | 0) + 0.3; if (a.st === 3 || dist2(a.x, a.y, dx, dy) < 1.1) { a.x = dx; a.y = dy; a.st = 3; a.act = 2; a.w = now + DAY * (0.2 + rnd() * 0.2); return; }
      a.st = 0; if (ins ? walkTo(a, s, ox, oy, 0.8) : dist2(a.x, a.y, dx, dy) < 40 ? walkTo(a, s, dx, dy, 0.9) : onWay(a, s, t, f, -1)) return lost(a, t, dx, dy);
      a.st = 3; a.x = dx; a.y = dy; a.w = now + 5; return;
    }
    if (a.st === 3) a.st = 0;
    if (!ins) { if (dist2(a.x, a.y, ox, oy) < 2.6) { if (walkTo(a, s, f.gate % W + 0.5 + rrange(-0.4, 0.4), ((f.gate / W) | 0) - rnd() * (f.pen.h - 1.6), 0.7)) return lost(a, t, ox, oy); } else if (onWay(a, s, t, f, -1)) return lost(a, t, ox, oy); else if (walkTo(a, s, ox, oy, 0.9)) return lost(a, t, ox, oy); a.fail++; a.w = now + 2; return lost(a, t, ox, oy); }
    a.fail = 0; if (night) { a.act = 2; a.w = now + (h > 12 ? 30 - h : 6 - h) * HOUR + rnd() * 3; return; }
    if (rnd() < 0.4 && walkTo(a, s, f.pen.x + 0.6 + rnd() * (f.pen.w - 1.2), f.pen.y + 0.7 + rnd() * (f.pen.h - 1.1), 0.45)) return; a.act = rnd() < 0.7 ? 3 : 0; a.w = now + 5 + rnd() * 9; return;
  }
  const w = yard ? 0 : pastureOf(t); a.st = 0;
  if (f && w) {       // out through the gate and along the track to the pasture
    if (inPen(f, a.x, a.y)) { const gx = f.gate % W + 0.5, gy = ((f.gate / W) | 0) + 0.5; if (dist2(a.x, a.y, gx, gy) < 2 ? walkTo(a, s, f.out % W + 0.5, ((f.out / W) | 0) + 0.7, 0.8) : walkTo(a, s, gx, gy, 0.7)) return; }
    else if (dist2(a.x, a.y, w % W + 0.5, ((w / W) | 0) + 0.5) > 14 && onWay(a, s, t, f, 1)) return lost(a, t, w % W + 0.5, ((w / W) | 0) + 0.5);
  }
  let sx, sy, r; if (home && !yard) { const p = nightSpot(t); if (p) { sx = p % W + 0.5; sy = ((p / W) | 0) + 0.5; r = 1.4; } }
  if (sx === undefined) { if (yard || !w) { sx = t.x + 0.5 + (hash2(a.id, 3) - 0.5) * (home ? 5 : 9); sy = t.y + 1.2 + (hash2(a.id, 4) - 0.5) * (home ? 4 : 8); r = home ? 1.6 : 3; } else { sx = w % W + 0.5; sy = ((w / W) | 0) + 0.5; r = 3.6; } }
  const d2 = dist2(a.x, a.y, sx, sy);
  if (d2 > r * r) { if (walkTo(a, s, sx + rrange(-r, r) * 0.6, sy + rrange(-r, r) * 0.6, d2 > 60 ? 1 : 0.65)) return lost(a, t, sx, sy); a.fail++; a.act = 0; a.w = now + 2; return lost(a, t, sx, sy); }
  a.fail = 0; if (night) { a.act = 2; a.w = now + (h > 12 ? 30 - h : 6 - h) * HOUR + rnd() * 3; return; }
  if (rnd() < 0.3 && roam(a, s, sx, sy, r, 0.5)) return; a.act = rnd() < 0.75 ? 3 : 0; a.w = now + 5 + rnd() * 9;
}
/* an animal that keeps getting stuck, or that is far too far away, is fetched by its owner */
function lost(a, t, x, y) {
  if (a.fail > 1 && !a._p && a.fail < 9) { const p = findPath(a.x, a.y, x, y, 2200, 1); if (p && p.length > 1) { a._p = bends(a.x, a.y, p); a._pi = 0; a.fail = Math.max(3, a.fail + 1); a.tx = -1; if (leadOn(a, a._s)) return; } }
  if (a.tx >= 0) { const d = dist2(a.x, a.y, x, y); if (dist2(a.tx, a.ty, x, y) > d * 0.98) a.fail++; else if (a.fail > 0) a.fail--; } if (a.fail > 9 || dist2(a.x, a.y, t.x, t.y) > 3600) { const j = (y | 0) * G.W + (x | 0); if (G.cost[j] && !noStop(a._s, j)) { a.x = x; a.y = y; a.tx = -1; a.act = 0; a.w = S.time + 1; } a.fail = 0; a._p = null; }
}

/* the herd grazes the land around the pasture (3 x 3 cells) and takes most where most grows. Returns how full they got, 0 .. 1 */
function grazed(w, need) {
  const x = w % G.W, y = (w / G.W) | 0, C = []; let now = 0, cap = 0; for (let dy = -8; dy <= 8; dy += 8) for (let dx = -8; dx <= 8; dx += 8) { if (x + dx < 0 || y + dy < 0 || x + dx >= G.W || y + dy >= G.H) continue; const c = cellAt(x + dx, y + dy); C.push(c); now += FG.now[c]; cap += FG.cap[c]; }
  if (now <= 0) return 0; let v = now / (cap * 0.3 + 1); if (v > 1) v = 1; const eat = Math.min(now * 0.6, need * v); for (const c of C) FG.now[c] -= eat * FG.now[c] / now; return need > 0 && eat < need * v ? v * eat / (need * v) : v;
}
/* ---- breeding. Every tame animal has a quality q (0 poor .. 100 splendid) and a coat a.v that it gets from its parents. A good herder has an eye for it: chooses the best
   father, leaves out the poorest mothers and slaughters the poorest first, so a herd gets better over the generations. t.breed is the average of the herd ---- */
function calfOf(t, m, L, eye, fed) {
  let f = null, n = 0; const now = S.time; for (const a of L) { if (a.dead || !a.male || a.mom || (now - a.born) / YEAR < a._s.adult) continue; n++; if (!f || (eye ? a.q > f.q : rnd() < 1 / n)) f = a; } if (f && eye && !chance(eye)) { const M = L.filter(a => !a.dead && a.male && !a.mom && (now - a.born) / YEAR >= a._s.adult); f = M[rint(M.length)]; }
  if (eye && chance(eye * 0.6)) { const q = FG.stud.get(t.realm + m.k); if (q && !q.dead && (!f || q.q > f.q + 2)) f = q; }       // the best bull, ram or boar of the whole country is borrowed
  const b = mkAnimal(m.k, m.x, m.y, 0); S.acount[m.k]--; b.own = t.id; b.mom = b.ma = m.id; b.pa = f ? f.id : 0; b.food = 80; b.st = m.st;
  const mean = (m.q + (f ? f.q : m.q)) / 2; b.q = clamp(mean + gauss() * 7 + 0.3 - (fed < 0.6 ? 4 : 0) - (mean > 60 ? (mean - 60) * 0.08 : 0), 2, 100); b.v = chance(0.05) ? rint(4) : f && chance(0.5) ? f.v : m.v; return b;
}
/* ---- the herd of a village, once a day: feeding, what it gives, young in spring, slaughter before the winter, the first animals ---- */
function stockDay(t, A) {
  const K = stockKinds(t), st = {}, by = {}, y = t.sy || (t.sy = { food: 0, cloth: 0, wares: 0 }), pop = t.people.length, now = S.time; let sq = 0; for (const k in K) st[k] = 0;
  for (const a of A) { st[a.k] = (st[a.k] || 0) + 1; (by[a.k] || (by[a.k] = [])).push(a); if (!a.q) a.q = (t.breed || 28) * 0.8 + rnd() * 14; sq += a.q; } t.stock = st; if (A.length) t.breed = sq / A.length; else if (t.breed === undefined) t.breed = 28;
  const want = stockWant(t); if (!want && !A.length) return;
  const w = pastureOf(t), snow = snowOf(t.temp), open = 1 - snow * 0.6;
  // feeding: the pasture in the open season, hay and grain from the store when the snow lies
  let fed = 1; if (A.length) { if (w) { let need = 0; for (const a of A) if (!YARD[a.k]) need += a._s.bite * 1.5; fed = grazed(w, need) * (1 - snow * 0.85); if (CN < 2 && snow < 0.2) t.wf = clamp((t.wf || 1) + (fed < 0.5 ? -0.06 : 0.02), 0.35, 1); } if (fed < 0.6) { const cost = A.length * 0.05 * (1 - fed); if (t.food > t.eat * 1.2 + cost) { t.food -= cost; fed = 0.75; } } }
  let herder = null; for (const p of t.people) if (p.job === 'herder' && (!herder || p.skill > herder.skill)) herder = p; const eye = herder ? 0.35 + herder.skill * 0.6 : 0;
  // now and then a sickness goes through the herd; the strong ones get through it more often
  if (A.length > 5 && chance(0.0016 * (t.vee ? 1.4 : 1))) { let n = 0; for (const a of A) if (!a.dead && chance(0.62 - a.q * 0.004)) { killAnimal(a, true, 'veeziekte'); st[a.k]--; n++; } if (n > 2) addLog('schedel', `Een veeziekte gaat rond in ${t.name}. Er sterven ${n} dieren`, t.x, t.y, 2); }
  let born = 0; for (const a of A) {
    if (a.dead) continue; const s = a._s, age = (now - a.born) / YEAR; a.food = clamp(a.food + (fed - 0.45) * 40, 0, 100); if (a.food <= 0 && chance(0.25)) { killAnimal(a, true, 'honger'); st[a.k]--; continue; }
    if (age < s.adult || a.mom) continue; const g = GIVES[a.k], q = 0.65 + a.q * 0.009; if (g) { if (!a.male) y.food += g[0] * q * open * fed; y.cloth += g[1] * q * (CN < 2 ? 1 : 0.2); y.wares += g[2] * q; }
  }
  if (t.race === RACE_GNOME && pop >= 8 && CN < 2) y.food += 0.12 * Math.min(6, Math.round(pop / 8));       // the beehives of the kabouters
  const hunger = t.food < t.eat * 1.1 && pop > 2, autumn = CN === 2, most = hunger ? 1 + Math.ceil(pop / 14) : 1 + Math.ceil(A.length / 9); let cut = 0;
  for (const k in by) {
    const L = by[k], s = SPEC[k], wk = stockWantOf(t, k); if (st[k] <= 0) continue; const few = st[k] < wk * 0.6;
    // young: in spring and summer, when there is room and the animals are fed; a small herd grows faster
    if (!hunger && st[k] < wk * 1.1 + 1 && fed > 0.5 && chance(seasonF(t.temp, s.size < 2) * (few ? 0.8 : 0.55))) {
      let mq = 0; for (const a of L) mq += a.q; mq /= L.length; const M = L.filter(a => !a.dead && !a.male && !a.mom && a.last <= now && (now - a.born) / YEAR >= s.adult);
      for (const a of M) { if (st[k] >= wk + 1 || !chance(few ? 0.7 : 0.5) || (!few && a.q < mq - 3 && chance(eye))) continue; const m = Math.min(TLIT[k] || 1, Math.ceil(wk + 1 - st[k])); for (let z = 0; z < m; z++) { const b = calfOf(t, a, L, eye, fed); st[k]++; born++; if (b.q > 88 && s.size > 2 && fresh('prijsdier' + t.id, 40)) { addLog('poot', `In ${t.name} is een prachtig ${JONG[k] || 'jong'} geboren, het mooiste van de streek`, t.x, t.y, 1); if (herder) life(herder, `fokte een ${JONG[k] || 'dier'} waar iedereen over praatte`); } } a.last = now + s.gap * (few ? 0.6 : 1) * YEAR; }
    }
    // slaughter: the old ones, what is too many, in autumn down to what can be fed, and in a famine nearly all. The herder keeps the best
    if (NOMEAT[k] || cut >= most) continue; const keep = hunger ? (t.food < t.eat * 0.4 ? 0 : 2) : autumn ? Math.max(3, wk * 0.75) : wk * 1.15 + 1; L.sort((p, r) => eye > 0.5 ? p.q - r.q : p.born - r.born); let males = 0; for (const a of L) if (!a.dead && a.male && !a.mom) males++;
    for (const a of L) { if (a.dead || cut >= most) continue; const age = (now - a.born) / YEAR, old = age > a.life * 0.85; if (!(old || (st[k] > keep && age >= s.adult && ((a.male && males > 1) || hunger || st[k] > keep + 2)))) continue; if (a.mom || L.some(b => b.mom === a.id && !b.dead)) continue; killAnimal(a, true, 'slacht'); if (a.male) males--; st[k]--; cut++; y.food += s.m0 * (0.75 + a.q * 0.006); y.wares += s.size * 0.25; }
  }
  if (t.breed >= 72 && !t.prijs && A.length > 5) { t.prijs = 1; if (fresh('prijsvee' + t.id, 60)) { addLog('poot', `Het vee van ${t.name} is beroemd om zijn kracht`, t.x, t.y, 2); if (herder) life(herder, 'fokte het mooiste vee van de streek'); } } else if (t.breed < 60) t.prijs = 0;
  t.bornD = born ? DN : t.bornD; y.food = Math.min(y.food, 90); y.cloth = Math.min(y.cloth, 20); y.wares = Math.min(y.wares, 20);
  if (want && CN < 3 && chance(t.vee ? 0.7 : 0.5)) firstBeasts(t, K, st);
}
const JONG = { koe: 'kalf', paard: 'veulen', schaap: 'lam', geit: 'geitje', varken: 'biggetje', zwijn: 'frisling', hert: 'wit kalfje' };
/* the first animals of a kind: caught in the wild, bought from a neighbour with better cattle, or brought by traders from far away */
function firstBeasts(t, K, st) {
  const now = S.time;
  for (const k in K) {
    const wk = stockWantOf(t, k); if (!wk || st[k] >= Math.min(2, wk)) continue; const s = SPEC[k]; if (k === 'zwaan' && !swanWater(t)) continue;
    let o = null, bd = 6400; for (const z of S.towns) { if (z === t || z.race !== t.race && !(z.stock && z.stock[k])) continue; if (z.stock && z.stock[k] >= 4 && !z.siege) { const L = z.realm !== t.realm && relIf(z.realm, t.realm); if (L && L.war) continue; const d = dist2(z.x, z.y, t.x, t.y); if (d < bd) { bd = d; o = z; } } }
    if (o) { let n = 0; for (const a of S.animals) if (a.own === o.id && a.k === k && !a.mom && n < 2 && (n ? a.male !== n - 1 : true)) { a.own = t.id; a.tx = -1; a.st = 0; a.w = now; rouse(a); n++; } if (n) { st[k] += n; return; } }
    if (s.K > 0 && !s.feral && !s.scarce) { const b = nearest(t.x, t.y, 34, true, q => q.k === k && !q.own && !q.dead && !q.held && !q.mom && (now - q.born) / YEAR < q.life * 0.6); if (b) { b.own = t.id; b.g = 0; b.st = 0; b.q = 18 + rnd() * 18; b.tx = -1; b.w = now; rouse(b); st[k]++; if (k === 'zwaan') swanHome(b, t); return; } }
    if (!chance(s.feral ? 0.5 : 0.14)) continue;       // from far away: kinds that do not live in the wild, and now and then one that does not live around here
    const nn = wk > 2 ? 3 : 2; for (let z = 0; z < nn; z++) { const a = mkAnimal(k, t.x + 0.5 + rrange(-2, 2), t.y + 2 + rnd() * 2, s.adult + rnd() * 2); a.male = z === 1 ? 1 : 0; a.q = 24 + rnd() * 18; a.own = t.id; S.acount[k]--; if (k === 'zwaan') swanHome(a, t); } st[k] += nn;
    const R = S.rById.get(t.realm); if (R && !R.mini && fresh('vee' + k + t.realm, 80)) addLog('poot', `Handelaars brengen de eerste ${s.tmany || s.many} naar ${t.name}`, t.x, t.y, 1); return;
  }
}
/* the swans of the elves live on the water nearest to the village */
const swanWater = t => { const j = nearestTile(t.x, t.y, 22, i => G.terr[i] === T.LAKE || G.terr[i] === T.RIVER || G.terr[i] === T.SHALLOW); return j < 0 ? 0 : j; };
function swanHome(a, t) { const j = swanWater(t); if (j) { a.hx = a.sx = j % G.W + 0.5; a.hy = a.sy = ((j / G.W) | 0) + 0.5; a.x = a.hx; a.y = a.hy; a.act = 6; a.z = 0; a.g = 0; } }

/* all villages together may not keep more animals than the world can hold */
function stockLimit() { let sum = 0; FG.stockF = 1; for (const t of S.towns) sum += stockWant(t); FG.stockF = Math.min(1, (FG.cap0 || 1e9) * 0.42 / Math.max(1, sum)); }
/* what a village gets from its animals since the last time this was asked: {food, cloth, wares}. The village calls this once a day. t.stock = {koe: n, ...} holds how many it has of each */
function herdYield(t) { const y = t.sy || { food: 0, cloth: 0, wares: 0 }; t.sy = { food: 0, cloth: 0, wares: 0 }; return y; }
/* how good the herd is, in words; and the whole herd in one line for the card of the village */
const breedWord = t => !t.stock || !Object.values(t.stock).some(n => n > 0) ? '' : (t.breed || 28) < 34 ? 'mager vee' : t.breed < 66 ? 'goed vee' : 'prijsvee';
function stockLine(t) { if (!t.stock) return ''; const a = []; for (const k in t.stock) { const n = t.stock[k]; if (n > 0) a.push(n + ' ' + (n === 1 ? SPEC[k].tame || SPEC[k].n : SPEC[k].tmany || SPEC[k].many)); } return a.length ? lijst(a) + ' (' + breedWord(t) + ')' : ''; }
/* names and words for cards. Tame animals of the larger kinds have a name of their own, made from their number, so it does not have to be kept */
const BNAME = {
  koe: ['Klara', 'Bertha', 'Roosje', 'Greta', 'Mina', 'Doortje', 'Trijntje', 'Bles', 'Sientje', 'Wilhelmien', 'Aaltje', 'Marie'], koeM: ['Herman', 'Bruno', 'Karel', 'Goliath', 'Barend', 'Dirk', 'Simson', 'Hendrik'], paard: ['Bles', 'Luna', 'Ster', 'Vlinder', 'Bliksem', 'Donder', 'Nora', 'Pegasus', 'Bruintje', 'Flits', 'Sterre', 'Vos'], schaap: ['Wolletje', 'Pluis', 'Krul', 'Dotje', 'Sneeuw', 'Lammie', 'Bella', 'Witje', 'Molly', 'Vachtje'],
  geit: ['Sik', 'Hoppel', 'Mekkie', 'Keetje', 'Klim', 'Bokje', 'Steentje', 'Gerda', 'Rots', 'Bernadet'], varken: ['Knor', 'Spekkie', 'Truus', 'Rozijn', 'Modder', 'Krulstaart', 'Babs', 'Snuit'], zwijn: ['Tandje', 'Modderkop', 'Grom', 'Borstel', 'Stamper', 'Bruut', 'Slagtand', 'Vuilbek'], hond: ['Bello', 'Max', 'Tasha', 'Bruno', 'Loebas', 'Moor', 'Fikkie', 'Wolf', 'Donna', 'Sam'], hert: ['Maanlicht', 'Nevel', 'Zilver', 'Dauw', 'Sterre', 'Winterlicht', 'Elan', 'Lelie'], wolf: ['Schaduw', 'Bijter', 'Huiler', 'Nacht', 'Klauw', 'Bloedtand'], zwaan: ['Odette', 'Zilvervleugel', 'Parel', 'Sneeuwwit'],
}, HETDIER = { paard: 1, schaap: 1, varken: 1, konijn: 1, hert: 1, zwijn: 1 };
const ownName = (k, id, male) => { const L = male && BNAME[k + 'M'] || BNAME[k]; return L ? L[(hash2(id, 91) * L.length) | 0] : ''; };
const beastName = a => { const s = SPEC[a.k]; if (a.name) return a.name; if (!a.own) return s.n; const n = ownName(a.k, a.id, a.male), g = s.tame || s.n; return n ? `${n} ${HETDIER[a.k] ? 'het' : 'de'} ${a.k === 'hert' ? 'witte hert' : a.k === 'wolf' ? 'wolf' : g}` : g; };
function beastDoing(a) {
  const s = SPEC[a.k]; if (a.dead) return 'Leeft niet meer'; if (a.k === 'draak') return a.burnT > 0 ? 'Spuwt vuur' : 'Cirkelt boven het land'; if (a.foe) { const q = S.pById.get(a.foe); return 'Valt ' + (q ? q.name : 'iemand') + ' aan'; } if (a.foeA) { const q = S.nById.get(a.foeA); return 'Zit achter een ' + (q ? SPEC[q.k].n : 'prooi') + ' aan'; }
  if (s.ghost) return a.st === 7 ? 'Smelt weg' : a.act === 3 ? 'Buigt zich over zijn buit' : a.tx >= 0 ? 'Zweeft door het donker' : 'Staat stil en kijkt naar de lichten'; if (a.st === 4) return 'Houdt een winterslaap'; if (a.st === 6) return s.fly ? 'Vliegt weg naar het zuiden' : 'Trekt weg naar het zuiden'; if (a.st === 8) return s.amph || s.k === 'slang' ? 'Kruipt weg voor de kou' : 'Verdwijnt in de verte'; if (a.st === 1 && a.act === 4) return 'Trekt weg van de sneeuw'; if (a.act === 2) return a.st === 3 ? 'Slaapt in de stal' : 'Slaapt'; if (a.act === 4) return a.run ? 'Vliegt geschrokken op' : a.z >= s.alt && a.zl >= s.alt ? 'Cirkelt hoog in de lucht' : 'Vliegt'; if (a.act === 5) return a.z > 0.5 ? 'Zit hoog en kijkt rond' : 'Zit op de grond'; if (a.act === 6 || s.sea) return 'Zwemt';
  if (a.act === 3) return s.pred && s.diet !== 'o' ? 'Eet' : s.diet === 'i' ? 'Zoekt iets eetbaars' : 'Graast'; if (a.run) return 'Rent voor zijn leven'; if (a.st === 1) return s.warm && snowXY(a.sx, a.sy) < SNOW_OFF ? 'Is op weg terug naar huis' : 'Trekt weg van de sneeuw'; if (a.mom) return 'Blijft dicht bij de moeder'; return a.act === 1 ? (a.own ? 'Loopt met de kudde mee' : 'Loopt rond') : 'Staat stil';
}
/* one plain sentence about every kind, for its card */
const BNOTE = {
  hert: 'Schuw, vlucht voor alles wat beweegt.', zwijn: 'Wroet in het bos en bijt van zich af.', wolf: 'Jaagt in een roedel, vooral ’s nachts.', beer: 'Sterk, en liever met rust gelaten. Slaapt de winter door.', vos: 'Slim en stil. Eet konijnen, en soms een kip.', eekhoorn: 'Verstopt noten en vergeet de helft.', uil: 'Slaapt overdag en jaagt als het donker is.',
  konijn: 'Snel, en altijd met velen.', koe: 'Een zwaar rund, wild en koppig.', paard: 'Galoppeert met de kudde over de vlakte.', haas: 'Sneller dan bijna alles wat hem wil eten.', rendier: 'Trekt met de kudde weg als de sneeuw te diep wordt.', mammoet: 'Zo groot dat zelfs wolven een omweg maken.', poolvos: 'Bijna niet te zien in de sneeuw.', ijsbeer: 'Wacht bij het water op een zeehond.', sneeuwuil: 'Zweeft zonder geluid over de toendra.',
  geit: 'Klimt waar niemand hem kan volgen.', arend: 'Cirkelt hoog boven de bergen en ziet een haas van ver.', antilope: 'Springt weg zodra het gras ritselt.', zebra: 'Geen twee hebben dezelfde strepen.', leeuw: 'Slaapt bijna de hele dag en jaagt samen.', olifant: 'Leeft in een familie en vergeet nooit iets.', gier: 'Komt als er iets gestorven is.', kameel: 'Kan heel lang zonder water.', slang: 'Ligt stil in de zon.',
  aap: 'Altijd met de hele familie, en altijd druk.', tijger: 'Jaagt alleen en laat zich zelden zien.', papegaai: 'Kleurig en luidruchtig.', krokodil: 'Ligt doodstil in het water te wachten.', reiger: 'Staat uren stil tot er een vis komt.', eend: 'Dobbert rond met een rij kuikens erachteraan.', zwaan: 'Blijft een leven lang bij dezelfde partner.', bever: 'Knaagt en bouwt, het liefst ’s nachts.',
  zeehond: 'Log op het strand, snel in het water.', meeuw: 'Volgt vissers in de hoop op een hapje.', vis: 'Een hele school die als één dier beweegt.', walvis: 'Komt af en toe boven om te ademen.', haai: 'Zwemt altijd door en jaagt op zeehonden.', ooievaar: 'Komt elke lente terug naar hetzelfde nest.', kraai: 'Slim, en nooit ver van de mensen.', zwaluw: 'Vertrekt voor de winter en komt in de lente terug.',
  schaap: 'Geeft wol en melk, en loopt achter de rest aan.', varken: 'Eet alles wat overblijft.', kip: 'Scharrelt rond het huis en legt eieren.', hond: 'Past op de kudde en jaagt wolven weg.', draak: 'Spuwt vuur en vreest niemand.', vorstgeest: 'Komt uit het hoge noorden als de zon wegblijft. Zoekt wie alleen in het donker loopt, en is bang voor vuur en licht.',
}, BNOTE_TAM = { koe: 'Geeft elke dag melk.', paard: 'Trekt de kar en is trots op de wagen.', geit: 'Geeft melk en klimt overal op.', konijn: 'Woont veilig in een hok bij de kabouters.', hert: 'Blijft uit vrije wil bij de elfen.', zwijn: 'Gefokt door de orks: groot, sterk en slechtgehumeurd.', wolf: 'Getemd door de orks en trouw aan de stam.', zwaan: 'Hoort bij het dorp van de elfen.' };
function beastNote(a) {
  const t = a.own && S.tById.get(a.own); if (!t) return BNOTE[a.k] || ''; const q = a.q, w = q < 28 ? 'Een mager dier.' : q < 50 ? 'Een gewoon dier.' : q < 70 ? 'Een mooi, sterk dier.' : q < 88 ? 'Prijsvee: groot en sterk.' : 'Het mooiste dier van de streek.', ma = a.ma && ownName(a.k, a.ma, 0), pa = a.pa && ownName(a.k, a.pa, 1);
  return `${BNOTE_TAM[a.k] || BNOTE[a.k]} ${w} ${ma ? `${a.male ? 'Zoon' : 'Dochter'} van ${ma}${pa ? ' en ' + pa : ''}. ` : ''}Hoort bij ${t.name}.`;
}
/* is this an animal that has nothing to fear from water: it swims or flies */
const beastFloats = a => !!a._s && (a._s.sea || a._s.fly || a._s.amph) > 0;
/* a god puts animals on the world: a group with a leader where the kind can live, livestock for the nearest village */
function faunaPlace(k, x, y, n) {
  const s = SPEC[k]; if (!s) return 0; faunaReady(); if (s === DRAAK) { const a = mkAnimal(k, x, y, s.life * 0.15); a.day = dayNow(); a.until = S.time + DAY * 1.6; fx('spawn', x, y); addLog('draak', `De draak ${a.name} daalt neer uit de hemel`, x, y, BIG(9)); return 1; }
  const W = G.W; let m = 0, L = null, t = null; if (!s.dens && !s.town) { let bd = 900; for (const q of S.towns) { const d = dist2(q.x, q.y, x, y); if (d < bd) { bd = d; t = q; } } }
  for (let z = 0; z < n * 12 && m < n; z++) {
    const X = x + rrange(-1.6, 1.6), Y = y + rrange(-1.6, 1.6); if (X < 1.5 || Y < 1.5 || X > W - 2.5 || Y > G.H - 2.5) continue; const j = (Y | 0) * W + (X | 0); if (!s.fly && !beastOn(s, j)) continue; if (s.fly && !s.swim && G.terr[j] <= T.LAKE && z < n * 8) continue;
    const a = mkAnimal(k, X, Y, m ? s.adult * (0.4 + rnd() * 2) : s.adult * 1.5); a.day = dayNow(); a.life = Math.max(a.life, s.adult * 4); a.hx = a.sx = x; a.hy = a.sy = y; if (t) { a.own = t.id; S.acount[k]--; } else if (s.herd || s.fly) { if (L) a.g = L.id; else L = a; } if (s.fly) { a.z = perchZ(s, j); a.act = G.terr[j] <= T.LAKE ? 6 : 5; } m++; fx('spawn', X, Y);
  }
  return m;
}

/* soldiers and guards chase dangerous animals away from the village */
function spotBeast(p, r) { const w = nearest(p.x, p.y, r, true, a => a._s.dang === 1 && !a.own && !a.dead); if (!w || !settled(w.x, w.y) && dist2(p.x, p.y, w.x, w.y) > 40) return false; p.foeA = w.id; p.act = A.FIGHT; return true; }

/* ---- people against people, people against beasts ---- */
function fightStep(p, dt) {
  const an = p.foeA ? S.nById.get(p.foeA) : null, q = p.foeA ? an : S.pById.get(p.foe); p.act = A.FIGHT; const far = p.army ? 200 : 170;
  if (!q || q.dead || q.inside || q.held || dist2(p.x, p.y, q.x, q.y) > far || (!p.foeA && !hostile(p, q) && !(q.foe === p.id))) { p.foe = p.foeA = 0; p.path = null; p.g = ''; p.t = 0.15 + rnd() * 0.3; p.act = A.IDLE; return; }
  // the badly wounded give up and get away
  if (p.hp < p.mhp * 0.26 && !p.fled && p.brave < 0.93 && !p.hero) { p.fled = S.time; p.foe = p.foeA = 0; const g = Math.atan2(p.y - q.y, p.x - q.x) + rrange(-0.6, 0.6), x = clampX(p.x + Math.cos(g) * 10), y = clampY(p.y + Math.sin(g) * 10); if (q.foe === p.id && chance(0.75)) { if (q._s) chaseEnd(q, q._s, 2); else q.foe = 0; } if (G.cost[y * G.W + x] && go(p, x, y, 'flee', 0, 1, 500)) return; p.t = 1; p.act = A.IDLE; return; } if (p.fled && S.time - p.fled > DAY * 0.5) p.fled = 0;
  const e = eraOf(p), bow = (p.race === RACE_ELF || hash2(p.id, 77) < 0.25) && (e > 0 || p.race === RACE_ELF) || p.job === 'jacht' && !!p.foeA, reach = p.foeA ? bow ? 4.6 : 0.95 : reachOf(p, bow), far1 = reach > 3, d = Math.sqrt(dist2(p.x, p.y, q.x, q.y)); p.inside = 0;
  if (d > reach) { if (p.path) { if (moveP(p, dt)) return; p.path = null; } const f = SPD[G.cost[(p.y | 0) * G.W + (p.x | 0)] & 31]; const ox = p.x, oy = p.y; stepTo(p, q.x, q.y, 2.9 * RACES[p.race].speed * f * dt * (p.u && !p.foeA ? fieldPace(p, UNIT[p.u]) : 1)); if (Math.abs(p.x - ox) + Math.abs(p.y - oy) < 0.02 * dt) { const w = findPath(p.x, p.y, q.x, q.y, 500, 1); if (w && w.length) { p.path = w; p.pi = 0; p.tx = q.x | 0; p.ty = q.y | 0; p.tn = 3; p.tries = 9; } else { p.foe = p.foeA = 0; p.t = 0.5; } } return; }
  p.dir = q.x >= p.x ? 1 : -1; p.cd -= dt; if (p.cd > 0) return; p.cd = (far1 ? 1.15 : 0.8) + rnd() * 0.35; const R = RACES[p.race]; if (far1) fx('arrow', p.x, p.y, q.x, q.y); else fx('hit', (p.x + q.x) / 2, (p.y + q.y) / 2); if (chance(far1 ? 0.4 : 0.2)) return;
  let dm = R.str * (0.6 + p.skill * 0.7) * (1 + 0.16 * e + (p.armed ? 0.3 : 0)) * rrange(0.35, 0.75) * (has(p, 'sterk') ? 1.2 : 1) * (p.bless > S.time ? 1.6 : 1) * (p.job === 'soldaat' ? 1.15 : 1); if (p.foeA) dm *= p.job === 'jacht' || p.job === 'soldaat' ? 1.9 : 1.3; else dm *= unitEdge(p, q) * (1 - 0.08 * eraOf(q) - (q.bless > S.time ? 0.35 : 0)) * homeEdge(p); q.hp -= dm; p.skill = Math.min(1, p.skill + 0.006);
  if (p.foeA) { beastHit(q, p); if (q.hp <= 0) beastDown(q, p); }
  else { if (p.u) unitHit(p, q); if (!q.foe && !q.foeA) { q.foe = p.id; q.path = null; q.g = ''; } if (q.hp <= 0) { const a = p.army && S.aById.get(p.army); if (a) a.kills++; const L = relIf(sideOf(p), sideOf(q)), w = L && L.war && S.wars.find(z => z.id === L.war); if (w) { if (w.a === sideOf(q)) w.la++; else w.lb++; } S.killed++; if (S.carc && chance(0.4)) carrion(q.x, q.y, 14, 2); die(q, 'strijd', p); p.foe = 0; } }
}
/* ---- the two hooks between the fighting and the animals: whoever rewrites the fighting only has to call these ---- */
/* a person has hit animal q: it fights back, or it runs */
function beastHit(q, p) { const o = q._s; if (!q.foe && q.k !== 'draak') { if (o.dmg > 0 && !o.fly && !o.sea && q.hp > o.hp * 0.5 && chance(0.5)) startChase(q, p, 1, 6); else if (q.hp > 0) scare(q, p.x, p.y); } }
/* a person has brought animal q down (q.hp <= 0) */
function beastDown(q, p) {
  const o = q._s; p.foeA = 0;
  if (o.ghost) return ghostDown(q, p);
  killAnimal(q); p.kills++; if (q.k === 'draak') { life(p, `versloeg de draak ${q.name}`); p.title = 'drakendoder'; granted(p, 'held', 'werd een held'); } else if (o.dang) { life(p, `versloeg een ${o.n}`); if (o.size >= 4) granted(p, 'held', 'werd een held'); } const t = p.town && S.tById.get(p.town); if (t) give(t, 'food', o.m0);
}
/* people defend their own village harder, dwarves most of all */
function homeEdge(p) { if (p.army) return 1; const t = p.town && S.tById.get(p.town); return t && dist2(p.x, p.y, t.x, t.y) < 400 ? CULT[p.race].def * (doneB(t, 'tower') ? 1.12 : 1) * 1.05 : 1; }
const eraOf = p => { const t = p.town && S.tById.get(p.town); return t ? t.era : 0; };

/* ---- the dragon ---- */
function dragonStep(a, dt) {
  a.act = 1; a.t -= dt; a.ph += dt * 5; if (a.until && S.time > a.until) { a.leave = 1; a.tx = a.x < G.W / 2 ? -20 : G.W + 20; a.ty = a.y; }
  if (!a.leave && (a.tx < 0 || a.t < 0)) { const c = S.towns.filter(t => dist2(t.x, t.y, a.x, a.y) < 8000); const t = c.length && chance(0.7) ? pick(c) : null; const x = t ? t.x + rrange(-8, 8) : a.x + rrange(-25, 25), y = t ? t.y + rrange(-8, 8) : a.y + rrange(-25, 25); a.tx = clamp(x, 2, G.W - 3); a.ty = clamp(y, 2, G.H - 3); a.t = 7; if (t) { raiseAlarm(t, DAY * 0.2); a.burnT = 2.5; } }
  const dx = a.tx - a.x, dy = a.ty - a.y, l = Math.hypot(dx, dy) || 1, d = SPEC.draak.sp * dt; a.dir = dx > 0 ? 1 : -1; if (l < d) { a.t = -1; if (a.leave) { killAnimal2(a); return; } } else { a.x += dx / l * d; a.y += dy / l * d; }
  if (a.burnT > 0) { a.burnT -= dt; a.fireT = (a.fireT || 0) - dt; if (a.fireT < 0) { a.fireT = 0.28; const x = clampX(a.x + a.dir * 2 + rrange(-1.5, 1.5)), y = clampY(a.y + 1 + rrange(-1, 1.5)); ignite(y * G.W + x, true); fx('flame', a.x + a.dir * 1.6, a.y - 1.2, x, y); near(x, y, 1.6, false, p => { if (!p.inside && !p.held) { p.hp -= 14; if (p.hp <= 0) die(p, 'draak'); } }); } } else if (chance(dt * 0.35) && S.towns.some(t => dist2(t.x, t.y, a.x, a.y) < 140)) a.burnT = 1.6;
  a.sc = (a.sc || 0) - dt; if (a.sc < 0) { a.sc = 1.2; near(a.x, a.y, 9, false, p => { if ((p.job === 'soldaat' || p.army || p.hero || p.brave > 0.92) && isAdult(p) && !p.foeA && !p.foe && !p.inside && !p.trip) { dropGoal(p); p.foeA = a.id; } }); near(a.x, a.y, 12, true, b => { if (b !== a && !b.run && b.act !== 4 && chance(0.4)) scare(b, a.x, a.y); }); }
}
function killAnimal2(a) { takeOut(a); S.nById.delete(a.id); a.dead = 1; addLog('draak', `De draak ${a.name} vliegt weg`, clamp(a.x, 0, G.W - 1), a.y, 2); }

/* ---------------------------------------------------------------- the frost spirits of the Long Night
   When the sun has stayed away for a while they come down from the far north in small groups and circle the villages, just outside the light. The rules, so that they frighten and are never unfair:
   - they take animals, and only grown people who are alone in the dark: never within the light of a village, by a fire, on warm ground, or in company of three or more;
   - the toll is small: about one in a hundred people a year, from one village a few at most, and none from a hamlet of six or fewer. Whoever meets one after that gets away with a fright;
   - a closed city wall keeps them out;
   - fire and warm ground melt them, soldiers and heroes can beat them, and when the sun returns they all melt.
   S.ghost = {n: which night this is, y: the year the toll is counted in, kills, all, end} */
CAUSE.vorstgeest = 'verdween in het donker met een vorstgeest';
const ghostMax = () => Math.round(clamp(14 * Math.pow(G.N / 71680, 0.7), 8, 60));
/* how far the light of a village reaches */
const lightR = t => (t.rad || 8) * 0.85 + 1.5;
/* behind the wall of a city nobody has to be afraid, however far the light of the fires reaches: as long as the wall is closed, or nearly */
const safeWall = (t, x, y) => !!t.wall && wallShare(t) > 0.7 && inWall(t, clampX(x), clampY(y)) > 0;
function inLight(x, y, more) { const o = G.own[clampY(y) * G.W + clampX(x)], t = o && S.tById.get(o); return t && (dist2(x, y, t.x, t.y) < (lightR(t) + more) * (lightR(t) + more) || safeWall(t, x, y)) ? t : null; }
/* the circle the spirits walk: outside the light, and outside the walls */
function ghostRing(t) { let r = lightR(t); if (t.wall && wallShare(t) > 0.7) for (const w of wallsOf(t)) for (const i of w.i) { const d = dist(i % G.W + 0.5, ((i / G.W) | 0) + 0.5, t.x, t.y); if (d > r) r = d; } return r + 4.5; }
function fireNear(x, y, r) { for (const f of S.fires) if (Math.abs(f.x + 0.5 - x) < r && Math.abs(f.y + 0.5 - y) < r) return f; return null; }
const heatOn = (x, y) => G.heat ? G.heat[clampY(y) * G.W + clampX(x)] : 0;
/* may a spirit still take somebody from this village? */
function ghostToll(t) {
  const g = S.ghost; if (!g) return false; if (g.y !== yearNow()) { g.y = yearNow(); g.kills = 0; } if (g.kills >= Math.max(1, Math.ceil(S.people.length * 0.012))) return false; if (!t) return true;
  if (t.people.length < 7) return false; if (t.gn2 !== g.n) { t.gn2 = g.n; t.gk = 0; } return t.gk < Math.max(1, Math.round(t.people.length * 0.03));
}
/* alone in the dark */
function ghostPrey(q) { if (q.inside || q.held || q.army || q.hero || !isAdult(q) || inLight(q.x, q.y, 0) || heatOn(q.x, q.y) > 12 || fireNear(q.x, q.y, 5)) return false; let n = 0; near(q.x, q.y, 4, false, z => { if (z !== q && !z.inside) n++; }); return n < 2; }
function melt(a, secs) { a.st = 7; a.act = 2; a.tx = -1; a.foe = a.foeA = 0; a.run = 0; a.w = S.time + secs * (0.7 + rnd() * 0.6); rouse(a); }
function ghostThink(a, s, i) {
  const now = S.time; if (a.st === 7) return killAnimal(a, true, 'smelt'); a.run = 0;
  if (ageNow() !== 'nacht' && DARK < 0.8) { const g = S.ghost; if (g && !g.end) { g.end = 1; addLog('zon', g.all ? `De vorstgeesten smelten in het eerste licht. Ze namen ${g.all} ${g.all === 1 ? 'leven' : 'levens'} mee` : 'De vorstgeesten smelten in het eerste licht', a.x, a.y, 2); } return melt(a, 3); }
  const h = heatOn(a.x, a.y), f = fireNear(a.x, a.y, 6); if (h > 15 || f) { a.hp -= f ? 16 : 6 + h * 0.2; if (a.hp <= 0) return melt(a, 2.4); if (fleeTo(a, s, f ? Math.atan2(a.y - f.y, a.x - f.x) : rnd() * 6.283, 8)) return; }
  if (a.hp < s.hp) a.hp = Math.min(s.hp, a.hp + 1.5); const t = inLight(a.x, a.y, 1.5); if (t && fleeTo(a, s, Math.atan2(a.y - t.y, a.x - t.x) + rrange(-0.3, 0.3), 6)) return;       // out of the light
  if (chance(0.3)) near(a.x, a.y, 9, false, p => { if ((p.job === 'soldaat' || p.hero) && isAdult(p) && !p.foeA && !p.foe && !p.inside && !p.trip && !p.army && p.act !== A.SLEEP) { dropGoal(p); p.foeA = a.id; } });
  if (a.food < now) {       // for a spirit a.food is the time from which it hunts again
    const q = nearest(a.x, a.y, s.sight, false, ghostPrey); if (q) return startChase(a, q, 1, 8);
    if (chance(0.5)) { const b = nearest(a.x, a.y, 8, true, o => !o.dead && !o.held && o.st !== 3 && o.st !== 4 && !o._s.fly && !o._s.sea && !o._s.ghost && o._s !== DRAAK && !inLight(o.x, o.y, 0)); if (b) return startChase(a, b, 0, 7); }
  }
  if (a.g) {
    const L = S.nById.get(a.g); if (!L || L._s !== s || L.st === 7) { a.g = 0; a.hx = a.x; a.hy = a.y; a.ma = 0; a.w = now + 1; return; } const q = L.foe && S.pById.get(L.foe); if (q && dist2(a.x, a.y, q.x, q.y) < 160) return startChase(a, q, 1, 7);
    const on = L.tx >= 0 && !L.foe && !L.foeA, d2 = dist2(a.x, a.y, L.x, L.y); if ((on || d2 > 9) && walkTo(a, s, (on ? L.tx : L.x) + rrange(-2.2, 2.2), (on ? L.ty : L.y) + rrange(-1.8, 1.8), d2 > 80 ? 1.15 : 0.85)) return; a.act = 0; a.w = now + 1.5 + rnd() * 2.5; return;
  }
  ghostRoam(a, s);
}
/* the leader goes to a village and circles it at the edge of the light; without villages it follows the herds */
function ghostRoam(a, s) {
  const now = S.time, W = G.W; let t = a.ma ? S.tById.get(a.ma) : null;
  if (!t || chance(0.004)) { t = null; const reg = G.region[clampY(a.y) * W + clampX(a.x)], L = S.towns.filter(q => G.region[q.y * W + q.x] === reg).sort((p, q) => dist2(p.x, p.y, a.x, a.y) - dist2(q.x, q.y, a.x, a.y)); if (L.length) { t = L[rint(Math.min(3, L.length))]; a.ma = t.id; } else a.ma = 0; }
  if (!t) { if (homeward(a, s)) return; if (chance(0.3)) disperse(a, SPEC.rendier, 10, 40); if (roam(a, s, a.x, a.y, 9, 0.7)) return; a.act = 0; a.w = now + 3; return; }
  const R = ghostRing(t), dx = a.x - t.x, dy = a.y - t.y, d = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx);
  if (d > R + 12) { a.hx = t.x + Math.cos(an) * R; a.hy = t.y + Math.sin(an) * R; if (homeward(a, s)) return; }
  else {
    if (ageNow() === 'nacht' && t.gn !== S.age.n) { t.gn = S.age.n; addLog('ster', `Vorstgeesten dwalen rond ${t.name}. Wie bij het vuur blijft, is veilig`, t.x, t.y, 2); raiseAlarm(t, DAY * 0.1); }
    if (chance(0.35)) { a.act = 0; a.dir = dx < 0 ? 1 : -1; a.w = now + 2 + rnd() * 3; return; }       // stands still and looks at the lights
    for (const q of [0.45, 0.9, -0.45, 1.5, -0.9, 2.2]) { const g = an + q * (a.id & 1 ? 1 : -1), r = R + rnd() * 3; if (walkTo(a, s, t.x + Math.cos(g) * r, t.y + Math.sin(g) * r, 0.7)) return; }
  }
  if (roam(a, s, a.x, a.y, 5, 0.7)) return; a.act = 0; a.w = now + 2 + rnd() * 2;
}
/* one that is caught */
function ghostTouch(a, s, q) {
  a.cd = 1.1; const now = S.time;
  if (a.foeA) { q.hp -= rrange(12, 24); if (q.hp <= 0) { killAnimal(q, true, 'vorstgeest'); if (q._s.mv > 2) carrion(q.x, q.y, q._s.mv * 8, q._s.size >= 3); a.food = now + DAY * (1.2 + rnd()); chaseEnd(a, s, 4); a.act = 3; } else scare(q, a.x, a.y); return; }
  if (!ghostPrey(q) && !q.foeA) { chaseEnd(a, s, 2); return; } const t = q.town && S.tById.get(q.town), dm = rrange(8, 14);
  if (q.hp - dm <= 0 && !ghostToll(t)) { q.hp = Math.max(3, q.hp * 0.5); if (chance(0.7)) life(q, 'ontsnapte maar net aan een vorstgeest'); a.food = now + DAY * 0.6; chaseEnd(a, s, 3); bitten(a, q); return; }
  q.hp -= dm; if (q.hp > 0) return bitten(a, q);
  const g = S.ghost; g.kills++; g.all++; if (t) t.gk++; addLog('schedel', `${fullName(q)} liep alleen door het donker en kwam een vorstgeest tegen`, q.x, q.y, 1); die(q, 'vorstgeest'); a.food = now + DAY * (1.5 + rnd()); chaseEnd(a, s, 5); a.act = 3;
}
/* a soldier or a hero has beaten a spirit: it melts away, and people will talk about it */
function ghostDown(q, p) { if (q.st === 7) return; melt(q, 2.4); p.kills++; life(p, 'versloeg een vorstgeest'); if (chance(0.5)) granted(p, 'held', 'werd een held'); if (fresh('geestneer', 1)) addLog('zwaard', `${fullName(p)} versloeg een vorstgeest. Hij smolt weg in de sneeuw`, p.x, p.y, 1); }
/* once a day: new ones come from the north while the night lasts */
function ghostsDaily() {
  if (ageNow() !== 'nacht' || !S.age) return; const N1 = S.age; if (!S.ghost || S.ghost.n !== N1.n) S.ghost = { n: N1.n, y: yearNow(), kills: 0, all: 0, end: 0, seen: 0 };
  if (S.time - N1.t0 < DAY * 1.3 || S.time > N1.until - DAY * 0.8) return; const max = ghostMax(); let n = S.acount.vorstgeest || 0, m = 1 + Math.round(G.N / 120000);
  while (m-- > 0 && n < max) n += ghostGroup(Math.min(max - n, 2 + rint(3)));
  if (!S.ghost.seen && n) { S.ghost.seen = 1; if (S.towns.length) { const a = S.animals[S.animals.length - 1]; addLog('ster', 'In het hoge noorden bewegen blauwe lichten. De ouden fluisteren over vorstgeesten', a.x, a.y, BIG(6)); } }
}
function ghostGroup(m) {
  const W = G.W, H = G.H;
  for (let z = 0; z < 240; z++) {
    const x = 3 + rint(W - 6), y = 3 + rint(H * (z < 120 ? 0.1 : 0.28)), j = y * W + x; if (!G.cost[j] || G.terr[j] <= T.LAKE || G.own[j] || G.regionSize[Math.max(0, G.region[j])] < 300 || S.towns.some(t => dist2(t.x, t.y, x, y) < 480)) continue; let L = null;
    for (let k = 0; k < m; k++) { const a = mkAnimal('vorstgeest', x + 0.5 + (k ? rrange(-1.5, 1.5) : 0), y + 0.5 + (k ? rrange(-1.2, 1.2) : 0), 0); if (!beastOn(a._s, clampY(a.y) * W + clampX(a.x))) { a.x = x + 0.5; a.y = y + 0.5; } a.life = 999; a.food = 0; a.v = 0; a.hx = a.sx = a.x; a.hy = a.sy = a.y; if (L) a.g = L.id; else L = a; } return m;
  }
  return 0;
}
