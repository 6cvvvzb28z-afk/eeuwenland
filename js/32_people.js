'use strict';
/* People: who they are, how their day looks, and what they do from moment to moment. */

/* every person has the same fields in the same order: that keeps the busy loops fast */
const blankPerson = () => ({
  id: 0, race: 0, male: 0, name: '', fam: '', born: 0, life: 0, x: 0, y: 0, ox: 0, oy: 0, dir: 1, ph: 0, town: 0, home: 0, inside: 0, faith: 0, dev: 0, job: '', spouse: 0, ma: 0, pa: 0, maN: '', paN: '', gp: null, kids: null, hp: 1, mhp: 1, sat: 78, satT: 0, mood: 60, luck: 0, cha: 0, brave: 0, skill: 0, tr: null,
  act: 0, t: 0, g: '', gi: 0, path: null, pi: 0, tx: 0, ty: 0, tn: 0, tries: 0, ck: '', cn: 0, bn: 0, rs: -1, army: 0, trek: 0, foe: 0, foeA: 0, cd: 0, oth: 0, sk: 0, ha: 0, hs: 0, sched: null, lei: '', hist: null, day: -1, ate: -1, prayed: -1, preg: 0, sick: 0, imm: 0, grief: 0, bonds: null, land: 0, wait: 0,
  trip: null, pack: 0, love: 0, dates: 0, loveT: 0, wish: '', wishT: 0, prophet: 0, title: '', bless: 0, know: 0, kills: 0, near: 0, fails: 0, nap: null, blk: -1, wint: 0, ln: 0, hu: 0, bas: 0, held: 0, rival: null, armed: 0, loot: 0, fled: 0, hero: 0, dead: 0, u: '', bt: null, spare: 0, dig: 0, earth: 0, kw: 0, sj: '', post: 0, postT: 0,
});
function mkPerson(race, male, x, y, age, o = {}) {
  const R = RACES[race];
  const p = Object.assign(blankPerson(), {
    id: S.nid++, race, male: male ? 1 : 0, name: firstName(race, male), fam: o.fam || familyName(race), born: S.time - age * YEAR, life: R.life * (0.84 + rnd() * 0.38),
    x, y, ox: rrange(-0.27, 0.27), oy: rrange(-0.22, 0.22), dir: chance(0.5) ? 1 : -1, ph: rnd() * 9, town: 0, home: 0, inside: 0, faith: 0, dev: 0, job: 'nomad', spouse: 0, ma: 0, pa: 0, maN: '', paN: '', gp: [], kids: [],
    hp: R.hp, mhp: R.hp, sat: 78, satT: S.time, mood: 60, luck: 0, cha: rnd(), brave: rnd(), skill: 0, tr: [], act: 0, t: rnd() * 1.5, g: '', gi: 0, path: null, pi: 0, tx: 0, ty: 0, tn: 0, tries: 0, ck: '', cn: 0, bn: 0, rs: -1,
    army: 0, trek: 0, foe: 0, foeA: 0, cd: 0, oth: 0, sk: rint(R.skins.length), ha: rint(R.hairs.length), hs: rint(4), sched: null, lei: '', hist: [], day: -1, ate: -1, prayed: -1, preg: 0, sick: 0, imm: 0, grief: 0, bonds: [], land: S.time, wait: S.time + rrange(1.5, 5),
  });
  const n = 2 + rint(2), keys = Object.keys(TRAITS);
  for (let k = 0; k < 20 && p.tr.length < n; k++) { const c = pick(keys); if (p.tr.includes(c) || TCLASH.some(q => (q[0] === c && p.tr.includes(q[1])) || (q[1] === c && p.tr.includes(q[0])))) continue; p.tr.push(c); }
  if (race === RACE_ELF && chance(0.4) && !p.tr.includes('groen')) p.tr.push('groen');
  if (has(p, 'charm')) p.cha = Math.min(1, p.cha + 0.35); if (has(p, 'dapper')) p.brave = Math.min(1, p.brave + 0.4); if (has(p, 'laf')) p.brave *= 0.3;
  if (has(p, 'sterk')) p.mhp = p.hp = R.hp * 1.3; if (has(p, 'teer')) p.mhp = p.hp = R.hp * 0.75;
  p.lei = has(p, 'kunst') ? 'muziek' : has(p, 'gulzig') ? 'herberg' : has(p, 'zwerf') || has(p, 'dromer') || has(p, 'groen') ? 'wandel' : pick(['plein', 'plein', 'herberg', 'wandel', 'gezin', 'bezoek']);
  if (age < R.adult) p.job = o.town ? 'kind' : 'nomad'; else setWish(p);
  S.people.push(p); S.pById.set(p.id, p); return p;
}
const fullName = p => p.name + ' ' + p.fam;
function jobName(p) {
  const m = p.male ? 0 : 1; if (p.job === 'vorst') { if (typeof govTitle === 'function') { const g = govTitle(p); if (g) return g; } return RULER[p.race][m]; } if (p.prophet) return JOBS.profeet[m];
  if (p.job === 'oud' && p.kids.length) return ['opa', 'oma'][m]; const t = p.town && S.tById.get(p.town); if (t && t.people.length < 7 && isAdult(p)) { if (t.people.length === 1) return ['kluizenaar', 'kluizenares'][m]; if (p.job === 'leider') return 'hoofd van de hoeve'; }
  if (p.u && (p.army || p.job === 'soldaat') && UNIT[p.u]) return UNIT[p.u].n[m]; if (p.job === 'ambacht') return craftOf(p)[m]; const a = JOBALT[p.job]; return ((a && a[p.race]) || JOBS[p.job] || JOBS[''])[m];
}
/* how good someone is at the job */
const skillName = p => p.job === 'kind' || p.job === 'oud' || p.job === '' || p.job === 'nomad' ? '' : p.skill < 0.2 ? 'leerling' : p.skill < 0.75 ? 'ervaren' : 'meester';

/* what someone is doing right now, as a Dutch sentence without a subject: 'hakt een boom om' */
const ACTING = ['kijkt even om zich heen', 'is onderweg', 'slaapt', 'eet', 'hakt hout', 'hakt steen', 'bouwt', 'werkt op het land', 'plukt bessen', 'vist', 'jaagt', 'laadt spullen in', 'maakt een praatje', 'bidt', 'preekt', 'oefent met wapens', 'vecht', 'speelt', 'zit rustig', 'handelt', 'smeedt', 'bestuurt', 'danst', 'verstopt zich', 'plant een boompje', 'leert', 'houdt de wacht', 'verzorgt een zieke', 'maakt muziek', 'rouwt', 'drinkt iets', 'vaart', 'oogst', 'is verliefd', 'protesteert'];
function doingText(p) {
  if (p.foeA) { const a = S.nById.get(p.foeA); return a ? `vecht met een ${SPEC[a.k].n}` : 'vecht'; } if (p.foe) { const q = S.pById.get(p.foe); return q ? `vecht met ${q.name}` : 'vecht'; }
  if (p.job === 'kind' && ageOf(p) < RACES[p.race].adult * 0.1) return p.act === A.SLEEP ? 'slaapt in de wieg' : 'ligt in de wieg'; const d = doingOf(p); if (!d) return ACTING[p.act] || ACTING[0];
  const b = S.bById.get(p.gi), k = p.trip, to = S.tById.get(k ? k.to : p.gi), q = p.oth && S.pById.get(p.oth); if (p.g === 'craft' && !p.path) return craftOf(p)[2]; if (p.g === 'chores' && !p.path) return choreOf(p)[0]; if (p.g === 'tend2' && !p.path) return herdJobOf(p)[0]; if (p.act === A.SIT && !p.path && (p.g === 'plaza' || p.g === 'talk' || p.g === 'visit')) return p.g === 'plaza' ? 'zit op het plein en kijkt naar de mensen' : 'zit even uit te rusten'; if (p.g === 'fish' && !p.path && S.frost > 1 && iceAt(p.gi)) return 'vist bij een wak in het ijs'; if (p.g === 'story' && !p.path && (ageNow() === 'schemer' || ageNow() === 'dag' && ageYear() > 3)) return 'luistert naar verhalen over de Lange Winter'; if (k && k.cart && k.back && p.g === 'tradeBack' && p.path) return k.n2 ? `rijdt met ${RES[k.good2]} terug naar huis` : k.cloth ? 'rijdt met nieuwe stoffen terug naar huis' : 'rijdt met de lege kar naar huis';
  return (p.path ? d[0] : d[1]).replace('{c}', RES[p.ck] || (k && (k.what || RES[k.good])) || 'spullen').replace('{b}', b ? deB(b) : 'een gebouw').replace('{o}', q && !(k && k.k !== 'court') ? q.name : to ? to.name : 'iemand');
}

/* ---- what someone dreams of; when it comes true it is written down in the life story ---- */
const WISHES = {
  zee: 'wil ooit de zee zien', reis: 'wil verre dorpen bezoeken', huis: 'droomt van een groot huis', gezin: 'wil een groot gezin', vak: 'wil meester worden in het vak', held: 'droomt van heldendaden', liefde: 'hoopt de ware liefde te vinden',
  hoofd: 'wil ooit de baas van het dorp worden', geloof: 'wil op bedevaart naar de heilige plaats', rust: 'wil gewoon een rustig leven', oud: 'wil heel oud worden', kennis: 'wil alles leren wat er te leren valt',
};
function setWish(p) {
  const w = [], add = (k, n) => { while (n-- > 0) w.push(k); }; add('zee', has(p, 'dromer') ? 4 : 2); add('reis', has(p, 'zwerf') ? 7 : 1); add('huis', has(p, 'ambitie') ? 3 : 2); add('gezin', has(p, 'vriend') ? 4 : 2); add('vak', has(p, 'handig') || has(p, 'ijver') ? 5 : 2); add('held', has(p, 'dapper') ? 5 : 0); add('liefde', p.spouse ? 0 : has(p, 'charm') ? 1 : 2);
  add('hoofd', has(p, 'ambitie') ? 5 : 0); add('geloof', p.faith ? (has(p, 'vroom') ? 7 : 1) : 0); add('rust', has(p, 'lui') || has(p, 'vrede') ? 5 : 1); add('oud', has(p, 'teer') ? 3 : 1); add('kennis', has(p, 'wijs') ? 6 : 0); p.wish = pick(w); p.wishT = 0;
}
const wishText = p => !p.wish ? '' : p.wishT ? 'zag een droom uitkomen' : WISHES[p.wish];
function granted(p, k, text) { if (p.wish !== k || p.wishT) return false; p.wishT = S.time; p.mood = Math.min(100, p.mood + 16); life(p, text); return true; }

/* ------------------------------------------------------------------ the day: [hour, what] */
const BLOCKS = {
  slaap: ['Slapen', '#27407f'], eten: ['Eten', '#f08a2c'], werk: ['Werken', '#3f8f5a'], bid: ['Bidden', '#8a5bc0'], vrij: ['Vrije tijd', '#e8b92e'], gezin: ['Bij het gezin', '#d9799b'], spel: ['Spelen', '#4fb5d6'],
  leer: ['Leren', '#5f7fd0'], rust: ['Rusten', '#a89f8d'], wandel: ['Wandelen', '#8cbf52'], wacht: ['Wacht lopen', '#c94a3b'],
};
const JOBHOUR = { vis: -1.1, boer: -0.4, herder: -0.5, handel: 0.3, smid: 0.3 };      // fishers and farmers rise early
function makeSched(p) {
  const r = n => hash2(p.id, n * 77) - 0.5, c = r(1) * 1.5 + (has(p, 'vroeg') ? -1.2 : 0) + (has(p, 'laat') ? 1.3 : 0) + (JOBHOUR[p.job] || 0), R = RACES[p.race], f = ageOf(p) / R.adult, a = [], add = (h, k) => a.push([Math.round(clamp(h, 0, 23.8) * 10) / 10, k]);
  const wake = clamp(6.2 + c, 4.3, 9), bed = clamp(21.7 + c * 0.7 + r(2), 20, 23.4), devout = p.faith && (p.dev > 55 || has(p, 'vroom'));
  add(0, 'slaap');
  if (f < 0.4) { add(7.4 + r(3), 'eten'); add(8.1, 'spel'); add(12, 'eten'); add(12.8, 'slaap'); add(14.4 + r(4), 'spel'); add(17.9, 'eten'); add(18.6, 'gezin'); add(19.5 + r(5), 'slaap'); }
  else if (f < 1) { add(clamp(wake + 0.4, 5.6, 7.9), 'eten'); add(8.4, 'leer'); add(12 + r(3), 'eten'); add(12.9, 'spel'); add(18, 'eten'); add(18.8, 'gezin'); add(20.6 + r(5), 'slaap'); }
  else if (p.job === 'oud') { add(wake, 'eten'); add(wake + 0.8, 'rust'); add(12 + r(3), 'eten'); add(12.9, 'wandel'); add(15, devout ? 'bid' : 'rust'); add(16, 'rust'); add(18, 'eten'); add(18.8, 'vrij'); add(21 + r(5), 'slaap'); }
  else if (p.job === 'soldaat' && hash2(p.id, 5) < 0.34) { a.length = 0; add(0, 'wacht'); add(6.4 + r(3), 'eten'); add(7.1, 'slaap'); add(14.3 + r(4), 'eten'); add(15, 'vrij'); add(18.4, 'eten'); add(19.2, 'wacht'); }
  else if (p.job === 'priest') { add(5.4 + r(3), 'bid'); add(6.6, 'eten'); add(7.4, 'werk'); add(12, 'eten'); add(12.8, 'werk'); add(17.4, 'bid'); add(18.5, 'eten'); add(19.3, 'vrij'); add(22 + r(5), 'slaap'); }
  else if (p.job === 'waard') { add(8.4 + r(3), 'eten'); add(9.2, 'werk'); add(13, 'eten'); add(13.8, 'gezin'); add(16.4, 'werk'); add(23.5, 'slaap'); }
  else if (p.job === 'bard') { add(9 + r(3) * 2, 'eten'); add(10, 'wandel'); add(13, 'eten'); add(14, 'werk'); add(18.2, 'eten'); add(19, 'werk'); add(23.2, 'slaap'); }
  else {
    const hard = has(p, 'ijver') ? 0.9 : has(p, 'lui') ? -1.4 : 0;
    add(wake, 'eten'); let w = wake + 0.7; if (devout) { add(w, 'bid'); w += 0.8; } add(w + (has(p, 'lui') ? 0.8 : 0), 'werk');
    const noon = 12.1 + r(3) * 1.2; add(noon, 'eten'); add(noon + 0.6 + (has(p, 'gulzig') ? 0.6 : 0), 'werk');
    const stop = clamp(17.2 + c * 0.5 + r(4) + hard, noon + 2.5, 19.4); if (p.faith && !devout && hash2(p.id, 9) < 0.35) { add(stop, 'bid'); add(stop + 0.7, 'vrij'); } else add(stop, 'vrij');
    const din = Math.max(stop + 0.9, 18.4 + r(6)); add(din, 'eten'); add(din + 0.7, p.kids.length && hash2(p.id, 11) < 0.55 ? 'gezin' : 'vrij'); add(Math.max(bed, din + 1.6), 'slaap');
  }
  a.sort((m, n) => m[0] - n[0]); return a;
}
function schedIdx(p, h) { const a = p.sched; let i = 0; for (let k = 1; k < a.length; k++) if (a[k][0] <= h) i = k; else break; return i; }
/* seconds until the current block ends */
function blockLeft(p, h, i) { const a = p.sched; let j = i + 1, e = j < a.length ? a[j][0] : 24 + (a.length > 1 && a[0][1] === a[i][1] ? a[1][0] : 0); return Math.max(0.6, (e - h) * HOUR); }

/* ------------------------------------------------------------------ going places */
function act(p, code, secs) { p.act = code; p.t = secs; }
const clampX = x => clamp(x | 0, 1, G.W - 2), clampY = y => clamp(y | 0, 1, G.H - 2);
/* nobody stops in the middle of a stream: a goal in the water moves to the bank */
function dryNear(x, y) { for (let k = 0; k < 8; k++) { const X = x + DIR8[k][0], Y = y + DIR8[k][1]; if (!inb(X, Y)) continue; const i = Y * G.W + X; if (G.cost[i] && G.terr[i] !== T.RIVER && !(G.bld[i] && BT[S.bById.get(G.bld[i]).type].solid)) return i; } return -1; }
/* the middle of a village is a fire, later a fountain: people stand around it, never in it */
const hearth = i => { const b = G.bld[i] && S.bById.get(G.bld[i]); return !!b && b.type === 'fire'; };
function asideOf(p, x, y) { let o = -1, bd = 1e9; for (const [dx, dy] of DIR8) { const X = x + dx, Y = y + dy, i = Y * G.W + X; if (!inb(X, Y) || !G.cost[i] || G.bld[i] || G.terr[i] === T.RIVER) continue; const d = dist2(p.x, p.y, X + 0.5, Y + 0.5) + rnd() * 5; if (d < bd) { bd = d; o = i; } } return o; }
function go(p, x, y, g, gi = 0, near = 0, limit = 1400) {
  if (near < 1 && hearth(y * G.W + x)) { const j = asideOf(p, x, y); if (j >= 0) { x = j % G.W; y = (j / G.W) | 0; } }
  if (G.terr[y * G.W + x] === T.RIVER && g !== 'pave') { const j = dryNear(x, y); if (j >= 0) { x = j % G.W; y = (j / G.W) | 0; } }
  const path = findPath(p.x, p.y, x, y, limit, near); if (!path) { p.fails++; return false; }
  p.path = path; p.pi = 0; p.g = g; p.gi = gi; p.tx = x; p.ty = y; p.tn = near; p.tries = 0; p.act = A.WALK; p.inside = 0; p.fails = 0; return true;
}
function goB(p, b, g, gi) { const d = doorOf(b); return go(p, d[0], d[1], g, gi === undefined ? b.id : gi); }
function goB2(p, b, g, gi) { const d = doorOf(b); return go(p, d[0], d[1], g, gi === undefined ? b.id : gi, 1); }
/* how often people waded through each river tile lately; villages lay their bridges there (footbridge) */
const WADE = new Map();
const SPD = new Float32Array(32); for (let c = 0; c < 32; c++) SPD[c] = c === 0 ? 0.6 : clamp(Math.pow(4 / c, 0.55), 0.4, 1.5);
const HASTE = { flee: 1.4, hide: 1.4, douse: 1.4, play: 1.35 };
function moveP(p, dt) {
  const W = G.W, R = RACES[p.race], ti = (p.y | 0) * W + (p.x | 0), f = (S.time - p.born) / (R.adult * YEAR);
  let v = 3.3 * R.speed * SPD[G.cost[ti] & 31] * (f < 1 ? 0.62 + 0.38 * f : p.job === 'oud' ? 0.7 : 1) * (HASTE[p.g] || 1); if (p.cn > 0) v *= 0.88; if (p.sick) v *= 0.7; if (p.army) { const a = S.aById.get(p.army); if (a) v *= armyPace(a); }
  let d = v * dt; const path = p.path;
  while (d > 0 && p.pi < path.length) {
    const i = path[p.pi]; if (p.pi === path.length - 1) { if (p.pi && G.bld[i] && hearth(i)) { p.pi++; break; } } else if (G.cost[i] === 0) return repath(p);      // a road to the heart of a village ends beside the fire
    const iy = (i / W) | 0, tx = i - iy * W + 0.5 + p.ox, ty = iy + 0.5 + p.oy, dx = tx - p.x, dy = ty - p.y, l = Math.sqrt(dx * dx + dy * dy); if (dx > 0.05) p.dir = 1; else if (dx < -0.05) p.dir = -1;
    if (l <= d) { p.x = tx; p.y = ty; d -= l; p.pi++; p.ph += l; tread(i); if (G.cost[i] > 25 && G.terr[i] === T.RIVER && G.road[i] !== 3) WADE.set(i, (WADE.get(i) || 0) + 1); } else { p.x += dx / l * d; p.y += dy / l * d; p.ph += d; d = 0; }
  }
  if (p.pi < path.length) return true;
  if (p.tries < 8 && dist2(p.x, p.y, p.tx + 0.5, p.ty + 0.5) > (p.tn + 1.6) * (p.tn + 1.6)) return repath(p);   // long trips are walked in stretches
  return false;
}
function repath(p) { p.tries++; const q = p.tries < 8 ? findPath(p.x, p.y, p.tx, p.ty, 3000, p.tn) : null; if (q && q.length) { p.path = q; p.pi = 0; return true; } p.path = null; p.g = ''; p.t = 0.4; p.act = A.IDLE; return true; }
/* feet wear a track into the grass; busy tracks become paths */
function tread(i) {
  const w = G.wear[i]; if (w >= 250 || G.road[i] >= 2 || G.bld[i]) return;
  if (rnd() < 0.55) { G.wear[i] = w + 3; if ((w & 15) > 12) G.dirtyB = true; if (w > 150 && G.road[i] === 0 && G.terr[i] !== T.RIVER && !(isTree(G.feat[i]) && G.grow[i] > 120)) setRoad(i, 1); }
}
/* the road between two villages is worked out once and shared for a while: travellers follow each other and a real road wears in */
const RT = new Map(); let RTV = 0;
function routeOf(a, b) {
  const k = a.id * 4194304 + b.id, r = RT.get(k), ai = a.y * G.W + a.x, bi = b.y * G.W + b.x; if (r && r.v === RTV && S.time < r.until) return r.path; const q = RT.get(b.id * 4194304 + a.id); let path = null;
  if (q && q.v === RTV && S.time < q.until) { if (q.path) { path = q.path.slice(0, -1).reverse(); path.push(bi); } }
  else if (G.region[ai] === G.region[bi]) { path = findPath(a.x, a.y, b.x, b.y, 30000); if (path && (!path.length || path[path.length - 1] !== bi)) path = null; }
  if (RT.size > 900) RT.clear(); RT.set(k, { path, until: S.time + DAY * (path ? 5 + rnd() * 5 : 16), v: RTV }); return path;
}

/* ------------------------------------------------------------------ body */
function needs(p) {
  const e = S.time - p.satT; if (e <= 0) return true; p.satT = S.time; const t = e / DAY;
  p.sat -= t * (p.town || p.army ? 92 : 50) * (p.army || p.trek ? 0.55 : 1); if (p.sat < 40 && p.pack > 0) { p.pack--; p.sat += 40; }     // bread from the bag
  if (p.sat <= 0) { p.sat = 0; p.hp -= t * p.mhp * 0.5; if (p.hp <= 0) { die(p, 'honger'); return false; } } else if (p.sat > 22 && !p.sick && p.hp < p.mhp) p.hp = Math.min(p.mhp, p.hp + t * p.mhp * 0.6);
  if (p.sick) { p.sick -= t; p.hp -= t * p.mhp * (has(p, 'teer') ? 0.36 : 0.24) * (isOld(p) ? 1.6 : ageOf(p) < 4 ? 1.25 : 1); if (p.hp <= 0) { die(p, 'ziekte'); return false; } if (p.sick <= 0) { p.sick = 0; p.imm = S.time + YEAR * 3; } }
  if (p.path && (p.trip || p.trek) && (HN > 21.4 || HN < 4.6) && p.path.length - p.pi > 9) nap(p, ((HN > 12 ? 29.4 - HN : 5.4 - HN) + rnd() * 0.8) * HOUR);      // travellers sleep beside the road
  return true;
}
/* lie down beside the road and walk on later */
function nap(p, secs) { p.nap = { path: p.path.slice(p.pi), g: p.g, gi: p.gi }; p.path = null; p.g = 'nap'; act(p, A.SLEEP, secs); }
DOING.nap = ['slaapt langs de weg', 'slaapt langs de weg'];
/* when the barn is empty there is not enough for everybody: the children and the strong eat first, so a village shrinks to what the land can feed but does not vanish */
const feedRank = p => hash2(p.id, 77) * 0.68 + (isOld(p) ? 0.32 : isAdult(p) ? 0.12 : 0);
function eatMeal(p, t) { const late = t.feed < 1 && feedRank(p) > t.feed ? 0.3 : 1, big = p.sat < 30 ? 1.8 : 1, n = (isAdult(p) ? 0.34 : 0.2) * (has(p, 'gulzig') ? 1.25 : has(p, 'zuinig') ? 0.85 : 1) * (t.ration || 1) * big * late, fill = 36 * big * late * (t.ration < 0.7 ? isOld(p) ? 0.72 : isAdult(p) ? 0.84 : 1 : 1); if (t.food >= n) { t.food -= n; p.sat = Math.min(100, p.sat + fill); } else { p.sat = Math.min(100, p.sat + fill * (t.food / n)); t.food = 0; } }

function stepPerson(p, dt) {
  if (p.held) return; if (S.time - p.satT > 7 && !needs(p)) return;
  if (p.bt) return battleStep(p, dt);       /* he stands in a battle (35_battle.js) */
  if (p.foe || p.foeA) { fightStep(p, dt); return; }
  if (p.path) { if (moveP(p, dt)) return; p.path = null; const g = GOALS[p.g]; if (!g) { p.g = ''; return; }
    { const i = (p.y | 0) * G.W + (p.x | 0); if (G.bld[i] && !p.inside && hearth(i)) { const j = asideOf(p, p.x | 0, p.y | 0); if (j >= 0) { p.path = [j]; p.pi = 0; p.tries = 9; return; } } if (G.cost[i] > 25 && G.terr[i] === T.RIVER && p.g !== 'pave' && p.g !== 'nap') { const j = dryNear(p.x | 0, p.y | 0); if (j >= 0) { p.path = [j]; p.pi = 0; p.tries = 9; return; } } }     // one more step to the bank
    if (LAZY[p.g] && p.sched && !p.trip && schedIdx(p, HN) !== p.blk) { p.g = ''; p.t = 0; return; } p.t = 0.5; p.act = A.IDLE; if (g.at) { g.at(p); onClock(p); } return; }
  p.t -= dt; if (p.t > 0) return;
  if (p.g) { const g = GOALS[p.g]; p.g = ''; if (g && g.end) g.end(p); if (p.path || p.g || p.dead || p.t > 0) return; }
  if (!needs(p)) return;
  if (p.day !== DN) { p.day = DN; dailyPerson(p); if (p.dead) return; }
  if (p.rs >= 0) { if (G.resv[p.rs] === p.id) G.resv[p.rs] = 0; p.rs = -1; }
  { const i = (p.y | 0) * G.W + (p.x | 0); if (G.bld[i] && !p.inside && !p.held && hearth(i)) { const j = asideOf(p, p.x | 0, p.y | 0); if (j >= 0) { p.path = [j]; p.pi = 0; p.tries = 9; p.g = 'aside'; p.gi = 0; p.act = A.WALK; return; } } }
  if (p.oth) partBye(p); think(p); if (!p.path) onClock(p); if (!p.path && p.t <= 0) { p.t = 0.8 + rnd(); if (!p.g) p.act = A.IDLE; }
}

/* nobody forgets the time: when the next part of the day has begun on the way, people think again instead of starting (LAZY), and what someone does ends when the next part begins.
   Real work may be finished, but not for longer than twenty minutes */
const LAZY = { plaza: 1, talk: 1, walk: 1, swim: 1, inn: 1, home: 1, rest: 1, music: 1, dance: 1, play: 1, story: 1, date: 1, help: 1, learn: 1, craft: 1, train: 1, patrol: 1, inspect: 1, rule: 1, teach: 1, serve: 1, smithy: 1, herd: 1, pray: 1, tend: 1, plant: 1, warm: 1 };
const FINISH = { chop: 1, twigs: 1, plant: 1, clear: 1, clearTree: 1, quarry: 1, mineIn: 1, build: 1, pave: 1, sow: 1, tend: 1, reap: 1, gather: 1, fish: 1, heal: 1, tame: 1 }, OWNTIME = { sleep: 1, eat: 1, haul: 1, nap: 1, hunt: 1, butcher: 1, fetch: 1, bring: 1, douse: 1, hide: 1, flee: 1 };
const feastEnd = p => (S.time - p.born < RACES[p.race].adult * YEAR ? 20.2 : 21.5) + hash2(p.id, 31) * 0.8 + (has(p, 'laat') ? 0.9 : has(p, 'vroeg') ? -0.6 : 0);
function onClock(p) {
  if (p.t < 0.7 || !p.sched || p.trip || p.army || p.trek || OWNTIME[p.g] || p.foe) return; const i = schedIdx(p, HN), t = S.tById.get(p.town); let l = p.sched[i][1] === 'slaap' ? 0.6 : blockLeft(p, HN, i); if ((p.g === 'dance' || p.g === 'music') && t && t.feast === DN && HN > 17) l = (feastEnd(p) - HN) * HOUR;
  if (FINISH[p.g]) l += 1; if (p.t > l) p.t = Math.max(0.5, l);
}
/* seconds of working time that are left before the next meal or the evening */
function workLeft(p) { if (!p.sched) return 0; const i = schedIdx(p, HN); return p.sched[i][1] === 'werk' ? blockLeft(p, HN, i) : 0; }

/* ------------------------------------------------------------------ deciding */
const NOHARVEST = { boer: 1, vorst: 1, soldaat: 1, waard: 1, genees: 1, priest: 1, leraar: 1 }, KEEPS = { soldaat: 1, waard: 1, genees: 1, priest: 1, vorst: 1, leider: 1, bard: 1, herder: 1 };
function think(p) {
  if (p.army) return armyThink(p); if (p.trek) return trekThink(p); if (p.trip) return tripThink(p);
  const t = p.town ? S.tById.get(p.town) : null; if (!t) { p.town = 0; return thinkNomad(p); }
  if (p.fails > 14) { p.fails = 0; if (unstick(p, t)) return; }
  if (p.cn > 0 && haul(p, t)) return;
  if (!p.sched) p.sched = makeSched(p); const h = HN, bi = schedIdx(p, h), f = ageOf(p) / RACES[p.race].adult; let k = p.sched[bi][1]; p.blk = bi;
  if (S.time < t.alarm && thinkAlarm(p, t, k)) return;
  if (f < 0.1) return thinkBaby(p, t, k);
  if (t.feast === DN && h > 17.4 && h < feastEnd(p) && k !== 'wacht' && k !== 'eten' && f > 0.25 && !p.sick) k = 'feest';
  // meals: at their hour, or as soon as there is time when one was missed
  if (p.sat < 90) { let mb = -1; for (let j = bi; j >= 0; j--) if (p.sched[j][1] === 'eten') { mb = j; break; } const key = DN * 16 + mb; if ((mb >= 0 && p.ate < key && (k !== 'slaap' || p.sat < 30)) || p.sat < 18) { if (t.food > 0.2) { p.ate = Math.max(p.ate, key); return goEat(p, t); } if (p.sat < 45 && forage(p)) return; } }
  if (p.ln && typeof lineScene === 'function' && lineScene(p, t)) return;
  if (k === 'eten') { k = p.sched[(bi + 1) % p.sched.length][1]; if (k === 'slaap' || k === 'eten') k = 'vrij'; }
  if (S.fires.length && f >= 1 && k !== 'slaap' && douse(p, t)) return;
  if (p.sick > 0.4 && goHome(p, t, 'sleep')) return;
  if (p.grief > S.time && k !== 'slaap' && chance(0.3) && goMourn(p, t)) return;
  switch (k) {
    case 'slaap': return goSleep(p, t);
    case 'werk':
      if (S.frost > 0.9 && HN > 7 && chance(OUTDOOR[p.job] ? 0.26 : 0.1) && goWarm(p, t)) return;
      if (S.frost > 1.3 && OUTDOOR[p.job] && chance(0.3) && (goHome(p, t, 'home') || goPlaza(p, t, 'rest'))) return;
      if (S.weather.rain > 0.85 && chance(0.4) && goHome(p, t, 'home')) return; if (t.mess > 0 && !KEEPS[p.job] && chance(t.mess > 6 ? 0.55 : 0.12) && wClear(p, t)) return;
      if (t.ripe > 2 && !NOHARVEST[p.job] && chance(0.7) && wReap(p, t)) return; if (t.ease > 0 && hash2(p.id * 3 + bi, DN) < t.ease * (has(p, 'ijver') ? 0.5 : has(p, 'lui') ? 1.6 : 1) && !KEEPS[p.job]) return dayOff(p, t); if (work(p, t)) return; break;
    case 'bid': if (p.faith && p.prayed !== DN * 16 + bi) { p.prayed = DN * 16 + bi; if (goPray(p, t)) return; } break;
    case 'vrij': if (S.frost > 1.3 && chance(p.faith ? 0.35 : 0.1) && goPray(p, t) || S.frost > 0.9 && chance(0.55) && goWarm(p, t)) return; break;
    case 'gezin': if (p.love && chance(0.7) && goDate(p, t)) return; if (goHome(p, t, 'home')) return; break;
    case 'spel': if (f > 0.5 && t.hands > 0.05 && h > 7 && h < 18 && chance(t.hands) && wHands(p, t)) return; if (S.frost > 0.9 && chance(0.22) && goWarm(p, t)) return; if (f > 0.5 && chance(0.18) && goHelp(p, t)) return; return goPlay(p, t);
    case 'leer': { if (f > 0.5 && t.hands > 0.05 && chance(t.hands) && wHands(p, t)) return; const s = doneB(t, 'school'); if (s && goB(p, s, 'learn')) return; if (chance(0.5) ? goHelp(p, t) || goStory(p, t) : goStory(p, t) || goHelp(p, t)) return; return goPlay(p, t); }
    case 'rust': if (S.frost > 0.9 && chance(0.6) && goWarm(p, t)) return; if (chance(dist2(p.x, p.y, t.x, t.y) > 64 ? 0.85 : 0.5) && goBench(p, t) || goPlaza(p, t, 'rest')) return; break; case 'wandel': if (S.frost > 0.9 && chance(0.6) && goWarm(p, t)) return; if (p.job === 'oud' ? chance(0.4) && goWalk(p, t, 5) || goBench(p, t) : goWalk(p, t)) return; break;
    case 'wacht': if (patrol(p, t)) return; break; case 'feest': if (goPlaza(p, t, has(p, 'kunst') && chance(0.5) ? 'music' : 'dance')) return; break;
  }
  leisure(p, t);
}

function goHome(p, t, g) { const b = p.home && S.bById.get(p.home); if (b) { if (p.inside === b.id) { p.g = g; p.gi = b.id; GOALS[g].at(p); return true; } return goB(p, b, g) || goB2(p, b, g); } return go(p, clampX(t.x + rint(7) - 3), clampY(t.y + 1 + rint(4)), g, 0, 1); }
function goSleep(p, t) { if (!goHome(p, t, 'sleep')) { p.g = 'sleep'; p.gi = 0; act(p, A.SLEEP, 6); } }
const OUTDOOR = { boer: 1, hout: 1, bouw: 1, mijn: 1, zoek: 1, vis: 1, jacht: 1, herder: 1 };
/* eat at home, on the square, or on the spot when the way is blocked */
function goEat(p, t) {
  const b = p.home && S.bById.get(p.home); if (HN > 10.8 && HN < 14.8 && OUTDOOR[p.job] && !p.inside && dist2(p.x, p.y, b ? b.x : t.x, b ? b.y : t.y) > 20 && !(S.weather.rain > 0.5) && CN < 3) { p.g = 'eat'; p.gi = 0; act(p, A.EAT, 1.8 + rnd() * 0.6); return; }      // bread from the bag, at the edge of the field
  if (b && dist2(p.x, p.y, b.x, b.y) < 300 && goHome(p, t, 'eat')) return; if (!b && dist2(p.x, p.y, t.x, t.y) < 200 && go(p, clampX(t.x + rint(5) - 2), clampY(t.y + rint(5) - 2), 'eat', 0, 1)) return; if (dist2(p.x, p.y, t.x, t.y) > 900 && go(p, t.x, t.y, 'eat', 0, 3, 5000)) return; p.g = 'eat'; p.gi = 0; act(p, A.EAT, 3); }
/* t.spots: places where people like to stand and talk, made once a day */
function goPlaza(p, t, g) {
  const s = t.spots && g !== 'dance' && g !== 'pray' && t.spots.length > 1 ? t.spots[(hash2(p.id, DN * 7 + (HN | 0)) * t.spots.length) | 0] : null, a = rnd() * 6.283, n = t.people.length, r = s && s[2] ? 0.6 + rnd() * 1.8 : 1.3 + rnd() * (1.5 + Math.sqrt(n) * 0.22), cx = s ? s[0] : t.x, cy = s ? s[1] : t.y;
  return go(p, clampX(Math.round(cx + Math.cos(a) * r)), clampY(Math.round(cy + Math.sin(a) * r)), g, 0, 1) || go(p, t.x, t.y, g, 0, 2);
}
/* in the deep of winter people warm themselves at the fire, by day too, and in turns: t._ring remembers until when each of the places around it is taken */
const RINGS = []; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) if ((x || y) && x * x + y * y < 7) RINGS.push([x, y]);
function goWarm(p, t) {
  if (S.frost < 0.9 || p.inside && p.job === 'waard' || dist2(p.x, p.y, t.x, t.y) > 1800) return false; const r = t._ring || (t._ring = RINGS.map(() => 0)), n = RINGS.length, k0 = rint(n);
  for (let z = 0; z < 8; z++) { const k = (k0 + z * 7) % n, x = t.x + RINGS[k][0], y = t.y + RINGS[k][1], i = y * G.W + x; if (r[k] > S.time || !inb(x, y) || !G.cost[i] || G.cost[i] > 8 || G.bld[i]) continue; if (!go(p, x, y, 'warm', k + 1)) return false; r[k] = S.time + p.path.length / 2.6 + 9; return true; } return false;
}
DOING.warm = ['loopt naar het vuur', 'warmt de handen bij het vuur'];
/* on the bench in front of the own house */
function goBench(p, t) { const b = p.home && S.bById.get(p.home); if (!b) return false; const d = doorOf(b); return go(p, clampX(d[0] + (p.id & 1 ? 1 : -1)), d[1], 'rest', b.id, 1); }
/* a stroll to a pretty place: water, flowers, old trees or a hill */
function goWalk(p, t, far = 14) { let bi = -1, bs = -1; const reg = G.region[t.y * G.W + t.x]; for (let k = 0; k < 6; k++) { const a = rnd() * 6.283, r = far * (0.36 + rnd() * 0.64), x = clampX((far < 9 ? p.x : t.x) + Math.cos(a) * r), y = clampY((far < 9 ? p.y : t.y) + Math.sin(a) * r), i = y * G.W + x, c = G.cost[i]; if (!c || c > 8 || G.region[i] !== reg || G.bld[i]) continue; const f = G.feat[i]; let s = rnd() * 2 + (f === F.FLOWER ? 3 : f === F.MUSH || f === F.BUSH ? 0.7 : 0) + (G.terr[i] === T.HILL ? 1.5 : 0); for (let z = 0; z < 4; z++) { const q = G.terr[i + (z < 2 ? (z ? 1 : -1) : (z > 2 ? G.W : -G.W))]; if (q <= T.LAKE) { s += 2.5; break; } } if (s > bs) { bs = s; bi = i; } } return bi >= 0 && go(p, bi % G.W, (bi / G.W) | 0, 'walk'); }
function goPlay(p, t) {
  const b = p.home && S.bById.get(p.home), small = b && ageOf(p) < RACES[p.race].adult * 0.4, cx = small ? b.x : t.x, cy = small ? b.y + 2 : t.y; if (dist2(p.x, p.y, cx, cy) > 60) { if (go(p, clampX(cx + rint(5) - 2), clampY(cy + rint(5) - 2), 'play', 0, 1)) return; }
  else for (let k = 0; k < 3; k++) { const x = clampX(p.x + rint(7) - 3), y = clampY(p.y + rint(7) - 3), c = G.cost[y * G.W + x]; if (dist2(x, y, cx, cy) < 50 && c && c < 8 && go(p, x, y, 'play', 0, 0, 160)) return; } p.g = 'play'; act(p, A.PLAY, 2 + rnd() * 2);
}
function goPray(p, t) { const b = doneB(t, 'temple') || doneB(t, 'shrine'), h = p.home && S.bById.get(p.home); if (b && h && p.job !== 'priest' && dist2(p.x, p.y, b.x, b.y) > 120 && dist2(p.x, p.y, h.x, h.y) < 60 && chance(0.6)) { const d = doorOf(h); return go(p, d[0], d[1], 'pray', h.id, 1); } if (b) { const d = doorOf(b); return go(p, clampX(d[0] + rint(5) - 2), clampY(d[1] + rint(3)), 'pray', b.id, 1); } return goPlaza(p, t, 'pray'); }
function goMourn(p, t) { if (!t.cem) return false; const i = t.cem, x = i % G.W, y = (i / G.W) | 0; if (dist2(p.x, p.y, x, y) > 900) return false; return go(p, clampX(x + rint(3) - 1), clampY(y + rint(3) - 1), 'mourn', 0, 1); }
/* children lend a hand where a parent is working, or listen to an old storyteller */
const HELPACT = { [A.FARM]: 1, [A.HARVEST]: 1, [A.GATHER]: 1, [A.FISH]: 1, [A.PLANT]: 1, [A.BUILD]: 1 };
function goHelp(p, t) { for (const id of [p.ma, p.pa]) { const q = id && S.pById.get(id); if (q && q.town === p.town && !q.inside && !q.army && !q.trip && !q.path && HELPACT[q.act] && dist2(q.x, q.y, p.x, p.y) < 320) return go(p, q.x | 0, q.y | 0, 'help', q.act, 1); } return false; }
/* older children work along when there are few grown-ups to feed everybody */
function wHands(p, t) { return t.ripe > 0 && wReap(p, t) || CN !== 3 && wFarm(p, t) || CN !== 3 && wGather(p, t); }
function goStory(p, t) { const e = nearest(t.x, t.y, 9, false, q => q.job === 'oud' && !q.inside && !q.path && q.town === t.id && (q.act === A.SIT || q.act === A.TALK)); return !!e && go(p, clampX(e.x + rint(3) - 1), clampY(e.y + rint(3) - 1), 'story', e.id, 1); }

function leisure(p, t) {
  if (p.love && isAdult(p) && chance(0.75) && goDate(p, t)) return; const wet = S.weather.rain > 0.4 || (S.weather.snow || 0) > 0.6, evening = HN > 17;
  let l = rnd() < 0.55 ? p.lei : pick(['plein', 'plein', 'wandel', 'gezin', 'bezoek', 'herberg']); if (wet && l !== 'herberg' && chance(0.65)) l = 'gezin'; if (!p.spouse && !p.love && isAdult(p) && !isOld(p) && !wet && chance(0.4)) l = 'plein'; if (l === 'wandel' && (HN > 21 || HN < 5.5)) l = 'gezin';
  if (l === 'herberg') { const b = doneB(t, 'inn'); if (b && evening && goB(p, b, 'inn')) return; l = 'plein'; }
  if (l === 'muziek' && goPlaza(p, t, 'music')) return;
  if (l === 'wandel' && CN === 1 && S.frost < 0.2 && HN > 9 && DARK < 0.3 && t.shore.length && S.weather.k === 'helder' && chance(0.3)) { const s = pick(t.shore); if (dist2(s[0] % G.W, (s[0] / G.W) | 0, p.x, p.y) < 200 && go(p, s[0] % G.W, (s[0] / G.W) | 0, 'swim', s[1])) return; }
  if (l === 'wandel' && goWalk(p, t)) return; if (l === 'gezin' && goHome(p, t, 'home')) return;
  if (l === 'bezoek' && p.bonds.length) { const q = S.pById.get(pick(p.bonds).id); if (q && q.town === p.town && !q.army && !q.trip && !q.inside && dist2(p.x, p.y, q.x, q.y) < 500 && go(p, q.x | 0, q.y | 0, 'talk', q.id, 1)) return; }
  if (goPlaza(p, t, 'plaza')) return; p.g = 'rest'; p.gi = 0; act(p, A.SIT, 3 + rnd() * 3);
}
/* a free day when the village is doing well: visit family, make a trip, enjoy life */
function dayOff(p, t) { if (!p.preg && HN < 13 && !p.sick && !t.siege && chance(has(p, 'zwerf') ? 0.35 : 0.14) && makeOuting(p, t)) return; leisure(p, t); }
/* may someone from village a go to village b? closed borders and war say no */
const mayVisit = (a, b) => a.realm === b.realm || !(atWar(a.realm, b.realm) || pol(S.rById.get(a.realm), 'dicht') || pol(S.rById.get(b.realm), 'dicht'));
function makeOuting(p, t) {
  if (p.wish === 'zee' && !p.wishT && !t.geo.coast) { if (seaTrip(p, t)) return true; }
  if (p.faith && (p.wish === 'geloof' && !p.wishT || (p.dev > 70 && chance(0.25)))) { const f = S.fById.get(p.faith), o = f && f.town !== t.id && S.tById.get(f.town); if (o && dist2(o.x, o.y, t.x, t.y) < 8100 && mayVisit(t, o) && startTrip(p, 'pilgrim', o)) return true; }
  const fam = [p.ma, p.pa].concat(p.kids.map(k => k.id)); for (const id of fam) { const q = id && S.pById.get(id), o = q && q.town && q.town !== t.id && S.tById.get(q.town); if (o && dist2(o.x, o.y, t.x, t.y) < 6400 && mayVisit(t, o) && chance(0.6)) return startTrip(p, 'visit', o, { n: 3 }); }
  if (t.partners.length && (p.wish === 'reis' || chance(0.5))) { const o = S.tById.get(pick(t.partners).id); if (o && mayVisit(t, o)) return startTrip(p, 'visit', o, { n: 2 }); } return false;
}
function seaTrip(p, t) { let bi = -1, bd = 1e9; const reg = G.region[t.y * G.W + t.x]; for (let k = 0; k < 90; k++) { const a = rnd() * 6.283, r = 8 + rnd() * 62, x = Math.round(t.x + Math.cos(a) * r), y = Math.round(t.y + Math.sin(a) * r); if (x < 2 || y < 2 || x > G.W - 3 || y > G.H - 3) continue; const i = y * G.W + x; if (G.terr[i] === T.BEACH && G.region[i] === reg && r < bd) { bd = r; bi = i; } } return bi >= 0 && startTrip(p, 'seaside', t, { x: bi % G.W, y: (bi / G.W) | 0 }); }

/* the first year a baby stays in the cradle */
function thinkBaby(p, t, k) { const b = p.home && S.bById.get(p.home); if (p.sat < 60 && t.food > 0.1) { t.food = Math.max(0, t.food - 0.12); p.sat = Math.min(100, p.sat + 40); } const m = S.pById.get(p.ma); if (b) { p.inside = b.id; const d = doorOf(b); p.x = d[0] + 0.5; p.y = d[1] + 0.5; } else if (m && m.town === p.town && !m.inside && !m.trip && !m.army) { p.x = m.x; p.y = m.y; } p.g = ''; act(p, k === 'slaap' ? A.SLEEP : A.SIT, 6 + rnd() * 5); }

/* the enemy is near: fighters come out, the others hide and still eat and sleep */
function fighterNow(p, t) { return (p.job === 'soldaat' || p.job === 'vorst' || p.brave > (t.siege ? 0.52 : 0.68) - [0, 0.05, 0.14, 0.25, -0.24][p.race]) && isAdult(p) && !isOld(p) && !p.sick && !p.preg && p.hp > p.mhp * 0.4; }
function thinkAlarm(p, t, k) {
  if (p.sat < 40 && t.food > 0.3) { goEat(p, t); return true; }
  if (fighterNow(p, t)) { if (!p.u) callUp(p, t); const e = nearest(p.x, p.y, 12, false, q => hostile(p, q)); if (e) { p.foe = e.id; return true; } const a = t.siege && S.aById.get(t.siege), ang = a ? Math.atan2(a.y - t.y, a.x - t.x) + rrange(-0.7, 0.7) : rnd() * 6.283, r = 2 + rnd() * 4; return go(p, clampX(t.x + Math.cos(ang) * r), clampY(t.y + Math.sin(ang) * r), 'patrol', 0, 1); }
  const e = !p.inside && nearest(p.x, p.y, 8, false, q => hostile(p, q)); if (e && chance(0.4)) { const a = Math.atan2(p.y - e.y, p.x - e.x) + rrange(-0.5, 0.5), x = clampX(p.x + Math.cos(a) * 9), y = clampY(p.y + Math.sin(a) * 9); if (G.cost[y * G.W + x] && go(p, x, y, 'flee')) return true; }
  if (k === 'slaap') return false; return goHome(p, t, 'hide');
}
/* wakes the fighters and calls workers back from the fields */
function raiseAlarm(t, secs) { const on = S.time < t.alarm; t.alarm = Math.max(t.alarm, S.time + secs); if (on) return; for (const p of t.people) { if (p.army || p.trip || p.trek || p.foe || p.foeA || p.dead || p.held) continue; if (p.act === A.SLEEP && !fighterNow(p, t)) continue; dropGoal(p); p.t = rnd() * 0.8; } }
/* stop whatever someone was doing and give back what was reserved or carried for a building */
function dropGoal(p) { if (p.bn && p.g === 'bring') { const b = S.bById.get(p.gi); if (b && p.ck) b.need[p.ck] = (b.need[p.ck] || 0) + p.bn; } p.bn = 0; if (p.cn === 0) p.ck = ''; p.path = null; p.g = ''; p.act = A.IDLE; if (p.rs >= 0) { if (G.resv[p.rs] === p.id) G.resv[p.rs] = 0; p.rs = -1; } }
/* someone who cannot get anywhere (new water, walls of houses) is put on the nearest open tile, or starts anew elsewhere */
function unstick(p, t) { const reg = G.region[t.y * G.W + t.x]; if (G.region[(p.y | 0) * G.W + (p.x | 0)] !== reg) { const i = nearestTile(p.x, p.y, 4, j => G.cost[j] > 0 && G.region[j] === reg); if (i < 0) { leaveTown(p); p.path = null; p.g = ''; return true; } p.x = i % G.W + 0.5; p.y = ((i / G.W) | 0) + 0.5; return false; } const i = nearestTile(p.x, p.y, 5, j => G.cost[j] > 0 && G.cost[j] < 9 && !G.bld[j] && !!findPath(j % G.W, (j / G.W) | 0, t.x, t.y, 900, 2)); if (i >= 0) { p.x = i % G.W + 0.5; p.y = ((i / G.W) | 0) + 0.5; } return false; }

/* ------------------------------------------------------------------ love */
/* free time, awake and with empty hands: somebody you can ask to come along */
const TIMEOFF = { vrij: 1, gezin: 1, wandel: 1 };
const atLeisure = q => !q.army && !q.trip && !q.trek && !q.foe && !q.foeA && !q.held && !q.sick && !q.cn && !q.bn && q.act !== A.SLEEP && q.act !== A.EAT && !!q.sched && !!TIMEOFF[q.sched[schedIdx(q, HN)][1]];
/* two lovers go for a walk together: he fetches her or she fetches him, and they leave at the same moment */
function goDate(p, t) {
  const q = S.pById.get(p.love); if (!q || q.spouse || p.spouse || q.love !== p.id) { p.love = 0; p.dates = 0; return false; } if (p.ln && typeof lineHolds === 'function' && lineHolds(p, q)) return false;
  if (q.town !== p.town || !atLeisure(q) || HN > 21.5 || HN < 5 || dist2(p.x, p.y, q.x, q.y) > 900) return false; const i = t.nice && t.nice.length ? t.nice[(hash2(Math.min(p.id, q.id), Math.max(p.id, q.id) + DN) * t.nice.length) | 0] : 0;
  const x = i && !G.bld[i] ? i % G.W : t.x, y = i && !G.bld[i] ? (i / G.W) | 0 : t.y + 1; if (!go(p, x, y, 'date', q.id, 1)) return false; dropGoal(q); if (!go(q, x, y, 'date', p.id, 1)) { p.path = null; p.g = ''; return false; } p.oth = q.id; q.oth = p.id; q.blk = schedIdx(q, HN); p.near = q.near = 0; return true;
}
/* brothers, sisters, parents, uncles and aunts are family; cousins only marry when there is nobody else */
const kin = (p, q) => !!((p.ma && (p.ma === q.ma || p.ma === q.id)) || (p.pa && (p.pa === q.pa || p.pa === q.id)) || q.ma === p.id || q.pa === p.id || (p.gp && ((q.ma && p.gp.includes(q.ma)) || (q.pa && p.gp.includes(q.pa)) || p.gp.includes(q.id))) || (q.gp && ((p.ma && q.gp.includes(p.ma)) || (p.pa && q.gp.includes(p.pa)) || q.gp.includes(p.id))));
const cousins = (p, q) => !!(p.gp && q.gp && p.gp.some(g => q.gp.includes(g)));
const fancies = p => hash2(p.id, 404) < 0.05 ? p.male : 1 - p.male;
const isFree = p => !p.spouse && !p.love && isAdult(p) && !p.army && !p.trek && !p.trip && p.grief < S.time && ageOf(p) < RACES[p.race].life * 0.6 && !(p.ln && typeof lineKeeps === 'function' && lineKeeps(p)) && !(p.hu && typeof royalKept === 'function' && royalKept(p));
/* how well two single people fit; -1 = never */
function fitScore(p, q) {
  if (p.id === q.id || fancies(p) !== q.male || fancies(q) !== p.male || kin(p, q)) return -1; const gap = Math.abs(p.born - q.born) / YEAR / RACES[p.race].adult; if (gap > 1.1) return -1;
  let s = 3.6 - gap * 1.5 + hash2(Math.min(p.id, q.id), Math.max(p.id, q.id)) * 1.6; if (p.race !== q.race) s -= 3.4; if (cousins(p, q)) s -= 2.2; if (p.faith && q.faith && p.faith !== q.faith) s -= 0.6; const b = p.bonds.find(z => z.id === q.id); if (b) s += Math.min(2, b.n * 0.3); return Math.max(0.01, s);
}
function fallInLove(p, q) { p.love = q.id; q.love = p.id; p.dates = q.dates = 0; p.loveT = q.loveT = S.time; p.sched = q.sched = null; }
function marry(p, q) {
  for (const z of [p, q]) if (z.love && z.love !== p.id && z.love !== q.id) { const l = S.pById.get(z.love); if (l && l.love === z.id) { l.love = 0; l.grief = S.time + DAY; } }
  p.spouse = q.id; q.spouse = p.id; p.love = q.love = 0; p.sched = q.sched = null; life(p, 'trouwde met ' + fullName(q)); life(q, 'trouwde met ' + fullName(p)); granted(p, 'liefde', 'vond de ware liefde'); granted(q, 'liefde', 'vond de ware liefde'); p.mood = Math.min(100, p.mood + 18); q.mood = Math.min(100, q.mood + 18); fx('love', (p.x + q.x) / 2, Math.min(p.y, q.y));
  const t = S.tById.get(p.town); if (t) { t.wed++; if (p.job === 'vorst' || q.job === 'vorst') { const v = p.job === 'vorst' ? p : q, o = v === p ? q : p; t.feast = Math.max(t.feast, DN + (HN > 16 ? 1 : 0)); addLog('hart', `${cap1(jobName(v))} ${v.name} trouwt met ${fullName(o)} in ${t.name}`, p.x, p.y, 2, v.id); } }
  if (t && t.people.length < 46 && first('bruiloft' + t.id)) small('hart', `Bruiloft in ${t.name}: ${p.name} en ${q.name} trouwen, en iedereen danst`, p, 1); if (p.town && q.town && p.town !== q.town) settleTogether(p, q); if (p.ln && typeof lineWed === 'function') lineWed(p, q);
}
/* a couple from two villages lives where there is most room */
function settleTogether(p, q) {
  const a = S.tById.get(p.town), b = S.tById.get(q.town); if (!a || !b) return; const v = (t, x) => (t.beds - t.people.length > 0 ? 3 : 0) + Math.min(6, t.food / Math.max(1, t.eat)) + (t.people.length < 22 ? 5 : t.people.length < comfort(t) * 0.9 ? 3 : 0) + (x.job === 'vorst' || x.job === 'leider' || x.job === 'priest' ? 30 : 0) + rnd() * 3 + (t.siege ? -9 : 0);
  const [s, m, to] = v(a, p) >= v(b, q) ? [p, q, a] : [q, p, b], from = S.tById.get(m.town); m.trip = null; if (s.trip) { s.trip.back = 1; s.trip.until = S.time + DAY * 3; } moveTo(m, from, to, `verhuisde voor de liefde naar ${to.name}`);
  for (const c of m.kids) { const k = S.pById.get(c.id); if (k && !isAdult(k) && k.town === from.id) moveTo(k, from, to, ''); }
}
/* someone goes to live in another village: on foot when it is far away */
function moveTo(p, from, to, text) { if (text) life(p, text); if (dist2(p.x, p.y, to.x, to.y) < 500 || p.army || !startTrip(p, 'move', to)) joinTown(p, to, true); }

/* ------------------------------------------------------------------ journeys: trade, visits, missions, moving house */
/* p.trip = {k: kind, to, from, back, until, n, x, y}; the traveller stays a member of the own village until a move is complete */
function startTrip(p, k, to, o) {
  const a = S.tById.get(p.town); if (!a || !to || a.noway[to.id] > S.time) return false; const trip = Object.assign({ k, to: to.id, from: a.id, back: 0, n: 1, until: 0 }, o); let path, d;
  if (trip.x !== undefined) { path = findPath(p.x, p.y, trip.x, trip.y, k === 'explore' ? 60000 : 12000, 1); d = dist(a.x, a.y, trip.x, trip.y); } else { const r = routeOf(a, to); if (!r) { a.noway[to.id] = S.time + DAY * 12; return false; } const l = findPath(p.x, p.y, a.x, a.y, 2400, 2); if (!l) return false; path = l.concat(r); d = r.length; }
  if (!path || !path.length) return false; trip.until = S.time + DAY * (2.2 + d / 26 + trip.n * 0.4); p.trip = trip; p.path = path; p.pi = 0; p.g = k; p.gi = to.id; p.tx = trip.x === undefined ? to.x : trip.x; p.ty = trip.x === undefined ? to.y : trip.y; p.tn = 2; p.tries = 0; p.act = A.WALK; p.inside = 0; p.oth = 0; p.fails = 0;
  const n = Math.min(2 + (d / 22 | 0), Math.floor(a.food / 0.34)); a.food -= n * 0.34; p.pack = n; return true;
}
function tripThink(p) {
  const k = p.trip, a = S.tById.get(k.from), b = S.tById.get(k.to); if (!a || p.town !== a.id || S.time > k.until + DAY * 5) { p.trip = null; p.pack = 0; return; }
  if (!k.back && (S.time > k.until || !b || (b.realm !== a.realm && k.k !== 'envoy' && atWar(b.realm, a.realm)))) k.back = 1; const o = k.back ? a : b, X = k.back || k.x === undefined ? o.x : k.x, Y = k.back || k.x === undefined ? o.y : k.y, d = dist2(p.x, p.y, X, Y);
  if (p.sat < 35 && d < 200 && o.food > 1) { o.food -= 0.34; p.sat += 40; act(p, A.EAT, 3); return; }     // guests share the meal
  if (HN > 21.6 || HN < 5) { const inn = d < 260 && !k.back && doneB(o, 'inn'); if (inn && !p.inside && goB(p, inn, 'sleep')) return; p.g = 'sleep'; p.gi = 0; act(p, A.SLEEP, ((HN > 12 ? 29.4 - HN : 5.4 - HN) + rnd()) * HOUR); return; }
  if (d > 60 || !k.back) {
    if (k.back && d > 200 && b && k.x === undefined && dist2(p.x, p.y, b.x, b.y) < 170) { const r = routeOf(b, a), l = r && r.length && findPath(p.x, p.y, b.x, b.y, 900, 2); if (l) { p.path = l.concat(r); p.pi = 0; p.g = 'tradeBack'; p.gi = a.id; p.tx = a.x; p.ty = a.y; p.tn = 2; p.tries = 0; p.act = A.WALK; p.inside = 0; p.fails = 0; return; } }      // home along the same road
    if (k.k === 'court' && !k.back) { const q = S.pById.get(k.who); if (q && !q.inside && q.town === b.id && dist2(q.x, q.y, b.x, b.y) < 400 && go(p, q.x | 0, q.y | 0, 'court', b.id, 1)) return; }
    const sx = k.stay && !k.back ? rint(7) - 3 : 0, sy = k.stay && !k.back ? rint(7) - 3 : 0; if (go(p, clampX(X + sx), clampY(Y + sy), k.back ? 'tradeBack' : k.k, o.id, k.stay && !k.back ? 1 : 2, 9000)) return; if (k.back) { p.trip = null; p.pack = 0; return; } k.back = 1; act(p, A.IDLE, 1); return;
  }
  tripDone(p);
}
function tripDone(p) {
  const k = p.trip; p.trip = null; p.pack = 0; const a = k && S.tById.get(k.from), b = k && S.tById.get(k.to); if (!a) return; if (k.n2) give(a, k.good2, k.n2); if (k.cloth) a.cloth = S.time + YEAR * 2;
  if (k.k === 'trade' && b && chance(0.12)) life(p, `maakte een handelsreis naar ${b.name}`); if (k.k === 'visit' && b && k.stay && chance(0.3)) life(p, `bezocht ${b.name}`);
}
/* one round at the destination is finished */
function tripStep(p) {
  const k = p.trip; if (!k || k.back) return; k.stay = 1; const a = S.tById.get(k.from), b = S.tById.get(k.to); if (!a || !b) { k.back = 1; return; }
  switch (k.k) {
    case 'trade': return tradeArrive(p); case 'supply': case 'aid': return cartArrive(p, k, a, b); case 'mission': return missionStep(p); case 'envoy': k.back = 1; return envoyArrive(p, k, a, b);
    case 'visit': chat(p); granted(p, 'reis', `zag eindelijk een ander dorp: ${b.name}`); { const L = b.realm !== a.realm && relIf(a.realm, b.realm); if (L) L.v = Math.min(100, L.v + 0.3); } break;
    case 'pilgrim': { const f = S.fById.get(p.faith); p.dev = Math.min(100, p.dev + 30); if (!granted(p, 'geloof', `maakte een bedevaart naar ${b.name}`) && chance(0.5)) life(p, `maakte een bedevaart naar ${b.name}`); if (f) f.pil = (f.pil || 0) + 1; break; }
    case 'seaside': if (!granted(p, 'zee', 'zag voor het eerst de zee')) life(p, 'zag de zee'); break;
    case 'explore': exploreStep(p, k, a); break;
    case 'court': { const q = S.pById.get(k.who); if (!q || q.spouse || q.love !== p.id) { k.back = 1; p.love = 0; return; } if (dist2(p.x, p.y, q.x, q.y) < 30 && !q.inside) { p.dates++; q.dates++; p.oth = q.id; fx('heart', p.x, p.y); } else k.wait = (k.wait || 0) + 1; if (p.dates > 1 || k.wait > 5) marry(p, q); return; }
    case 'move': p.trip = null; p.pack = 0; joinTown(p, b); return;
  }
  if (--k.n <= 0) k.back = 1;
}

/* ------------------------------------------------------------------ newcomers without a village */
/* someone in the water or on a bare peak climbs ashore */
function ashore(p) { const i = (p.y | 0) * G.W + (p.x | 0); if (G.cost[i]) return; const j = nearestTile(p.x, p.y, 28, q => G.cost[q] > 0 && G.cost[q] < 20 && G.region[q] > 0 && G.regionSize[G.region[q]] > 300); if (j >= 0) { p.x = j % G.W + 0.5; p.y = ((j / G.W) | 0) + 0.5; p.path = null; } }
function thinkNomad(p) {
  ashore(p);
  if (p.job !== 'nomad') { p.job = 'nomad'; p.sched = null; } const day = HN > 5.5 && HN < 21.5, lone = S.time - p.land;
  if (p.sat < 45 && forage(p)) return; if (!day && lone > DAY * 0.4) { act(p, A.SLEEP, 4 + rnd() * 4); return; }
  if (S.time < p.wait || !isAdult(p)) {
    if (!isAdult(p)) { const q = nearest(p.x, p.y, 20, false, z => z.id !== p.id && !z.town && isAdult(z)) || nearest(p.x, p.y, 26, false, z => z.town); if (q && q.town) { joinTown(p, S.tById.get(q.town)); return; } if (q && dist2(p.x, p.y, q.x, q.y) > 4 && go(p, q.x | 0, q.y | 0, 'follow', 0, 1)) { p.oth = q.id; return; } if (q) { p.g = 'play'; act(p, A.PLAY, 2 + rnd() * 2); return; } }
    const x = clampX(p.x + rint(7) - 3), y = clampY(p.y + rint(7) - 3); if (chance(0.6) && G.cost[y * G.W + x] && go(p, x, y, 'wander')) return; p.g = 'wander'; meet(p); return;
  }
  // the most charming adult within sight leads the way
  let lead = p, n = 0; near(p.x, p.y, 20, false, q => { if (!q.town && !q.army && !q.trek && q.race === p.race && isAdult(q)) { n++; if (q.cha > lead.cha || (q.cha === lead.cha && q.id < lead.id)) lead = q; } });
  const reg = G.region[(p.y | 0) * G.W + (p.x | 0)]; let best = null, bd = 1e9;
  for (const t of S.towns) { if (G.region[t.y * G.W + t.x] !== reg || t.siege) continue; const d = dist(p.x, p.y, t.x, t.y), own = t.race === p.race, full = t.people.length > (t.founded > S.time - DAY ? 36 : isHeart(t) ? 400 : 70); if (own ? full || d > (n > 4 ? 16 : 40) + lone / DAY * 6 : lone < DAY * 2.5 || d > 60 || (typeof welkom === 'function' ? !welkom(t, p.race, 1) : affinity(p.race, t.race) < -8)) continue; const s = d + (own ? 0 : 25) + (isSmall(t) ? -8 : 0); if (s < bd) { bd = s; best = t; } }
  if (best && go(p, best.x, best.y, 'join', best.id, 2, 6000)) return;
  if (lead !== p) {
    if (lead.g === 'found') { if (dist2(p.x, p.y, lead.tx, lead.ty) > 14 && go(p, clampX(lead.tx + rint(5) - 2), clampY(lead.ty + rint(5) - 2), 'follow', 0, 1, 3000)) { p.oth = lead.id; return; } }
    else if (dist2(p.x, p.y, lead.x, lead.y) > 8 && go(p, clampX(lead.x + rint(3) - 1), clampY(lead.y + rint(3) - 1), 'follow', 0, 1)) { p.oth = lead.id; return; } p.g = 'wander'; meet(p); return;
  }
  const site = findTownSite(p.race, p.x, p.y, S.towns.some(t => t.race === p.race && dist2(t.x, t.y, p.x, p.y) < 700) ? 30 : 17, null, 20);
  if (site >= 0 && go(p, site % G.W, (site / G.W) | 0, 'found', site, 0, 6000)) return;
  const a = rnd() * 6.283, x = clampX(p.x + Math.cos(a) * 14), y = clampY(p.y + Math.sin(a) * 14); if (G.cost[y * G.W + x] && go(p, x, y, 'wander')) return; act(p, A.IDLE, 2);
}
const berry = j => (G.feat[j] === F.BUSH || G.feat[j] === F.MUSH) && G.grow[j] > 150 && !G.resv[j];
function forage(p) {
  const reg = G.region[(p.y | 0) * G.W + (p.x | 0)], i = nearestTile(p.x, p.y, 14, j => berry(j) && G.region[j] === reg); if (i < 0) { if (!p.town) p.sat = Math.max(p.sat, 26); return false; }
  G.resv[i] = p.id; p.rs = i; if (go(p, i % G.W, (i / G.W) | 0, 'forage', i, 1)) return true; G.resv[i] = 0; p.rs = -1; return false;
}
function douse(p, t) { let b = null, bd = 150; for (const q of S.fires) { const d = dist2(q.x, q.y, p.x, p.y); if (d < bd && (G.own[q.y * G.W + q.x] === t.id || d < 30)) { bd = d; b = q; } } if (!b || chance(0.25)) return false; return go(p, b.x, b.y, 'douse', b.y * G.W + b.x, 1.6); }

/* ------------------------------------------------------------------ carrying home */
function storeOf(p, t) { let b = null, bd = 1e9; for (const q of doneAll(t, 'store')) { const d = dist2(p.x, p.y, q.x, q.y); if (d < bd) { bd = d; b = q; } } return b || doneB(t, 'fire') || null; }
function haul(p, t) { const b = storeOf(p, t); if (b && (goB(p, b, 'haul') || goB2(p, b, 'haul'))) return true; give(t, p.ck, p.cn); p.cn = 0; p.ck = ''; return false; }
const maxOf = (t, k) => k === 'food' ? Math.min(t.cap * 1.4, Math.max(45, t.eat * storeDays(t) * 1.1)) : t.cap * (k === 'gold' || k === 'arms' ? 0.5 : 1);
function give(t, k, n) { if (!k || !(n > 0)) return; const c = maxOf(t, k); t[k] = Math.min(Math.max(c, t[k]), t[k] + n); t.made[k] = (t.made[k] || 0) + n; }
const bonus = (p, t) => (t.sam && typeof samenKracht === 'function' ? samenKracht(p) : 1) * (1 + 0.1 * t.era + (t.tools > t.people.length * 0.3 ? 0.18 : 0) + p.skill * 0.15) * (has(p, 'ijver') ? 1.2 : has(p, 'lui') ? 0.8 : 1) * (has(p, 'handig') ? 1.1 : 1);
function learnBy(p, n) { if (p.skill < 1) { p.skill = Math.min(1, p.skill + n); if (p.skill > 0.75 && p.wish === 'vak' && !p.wishT) granted(p, 'vak', `werd meester in het vak van ${jobName(p)}`); } }
const DUMMY = { era: 0, tools: 0, people: [] };
const townB = p => S.tById.get(p.town) || DUMMY;

/* ------------------------------------------------------------------ what happens on arrival and when a job is finished */
const faceTile = (p, i) => { const x = i % G.W + 0.5; p.dir = x >= p.x ? 1 : -1; };
const insideOf = p => { const b = p.gi && S.bById.get(p.gi); if (b && BT[b.type].solid) p.inside = b.id; return b; };
const giveUp = p => { p.g = ''; p.t = 0.2; };
const GOALS = {
  chop: { at(p) { const i = p.gi; if (!isTree(G.feat[i])) return giveUp(p); faceTile(p, i); act(p, A.CHOP, 7.5 / bonus(p, townB(p))); },
    end(p) { const i = p.gi; if (!isTree(G.feat[i])) return; const t = S.tById.get(p.town), n = 4 + Math.round(G.grow[i] / 60); fx('fall', i % G.W + 0.5, ((i / G.W) | 0) + 1, G.feat[i]); setFeat(i, F.STUMP, 0); p.ck = 'wood'; p.cn += n; learnBy(p, 0.004); if (t) { t.cut++; felled(i, t); if (p.cn < 14 && workLeft(p) > 5 && wMore(p, t, j => isTree(G.feat[j]) && G.grow[j] > 145, 'chop')) return; } } },
  twigs: { at(p) { faceTile(p, p.gi); act(p, A.GATHER, 5.5); }, end(p) { const t = S.tById.get(p.town); p.ck = 'wood'; p.cn += 4; learnBy(p, 0.003); if (t && p.cn < 12 && workLeft(p) > 4 && wMore(p, t, j => isTree(G.feat[j]) && G.grow[j] > 130 || G.feat[j] === F.STUMP, 'twigs')) return; } },
  plant: { at(p) { act(p, A.PLANT, 4); }, end(p) { const i = p.gi; if (!G.feat[i] && !G.bld[i] && !G.road[i] && TERR[G.terr[i]].fert > 0.1) setFeat(i, wildTree(G.terr[i], G.temp[i]), 10); } },
  clear: { at(p) { faceTile(p, p.gi); act(p, A.MINE, 3.6); fx('dust', p.gi % G.W + 0.5, ((p.gi / G.W) | 0) + 0.8); }, end(p) { cleared(p, 'stone'); } }, clearTree: { at(p) { faceTile(p, p.gi); act(p, A.CHOP, 3.6); }, end(p) { cleared(p, 'wood'); } },
  haul: { at(p) { act(p, A.LOAD, 0.7); }, end(p) { const t = S.tById.get(p.town); if (t && p.cn) give(t, p.ck, p.cn); p.cn = 0; p.ck = ''; } },
  quarry: { at(p) { faceTile(p, p.gi); act(p, A.MINE, 8 / bonus(p, townB(p))); },
    end(p) { const i = p.gi, f = G.feat[i]; p.ck = 'stone'; p.cn = 6; if (f === F.IRON) { p.ck = 'iron'; p.cn = 4; } else if (f === F.GOLD) { p.ck = 'gold'; p.cn = 2; } if (f >= F.ROCK && f <= F.GOLD) { const n = G.grow[i] - (f === F.ROCK ? 42 : 20); if (n <= 0) setFeat(i, 0, 0); else G.grow[i] = n; } learnBy(p, 0.004); fx('dust', i % G.W + 0.5, ((i / G.W) | 0) + 0.8); } },
  mineIn: { at(p) { p.inside = p.gi; act(p, A.MINE, 13 / bonus(p, townB(p))); }, end(p) { p.inside = 0; const t = S.tById.get(p.town), r = rnd(), w = t && (t.era >= 1 || p.race === RACE_DWARF) ? (t.iron < 25 ? 0.42 : 0.2) : 0; p.ck = r < w ? 'iron' : r < w + 0.06 ? 'gold' : 'stone'; p.cn = p.ck === 'stone' ? 9 : p.ck === 'iron' ? 6 : 2; if (p.race === RACE_DWARF) p.cn += 1; learnBy(p, 0.004); } },
  fetch: { at(p) { act(p, A.LOAD, 0.8); }, end(p) { const b = S.bById.get(p.gi), t = S.tById.get(p.town); if (!b || !t || b.prog >= 1) return; for (const k in b.need) { const n = Math.min(16, b.need[k], Math.floor(t[k])); if (n > 0) { t[k] -= n; b.need[k] -= n; p.ck = k; p.cn = 0; p.bn = n; if (!goB2(p, b, 'bring')) { t[k] += n; b.need[k] += n; p.bn = 0; p.ck = ''; } return; } } } },
  bring: { at(p) { act(p, A.LOAD, 0.7); }, end(p) { const b = S.bById.get(p.gi), n = p.bn || 0; p.bn = 0; p.ck = ''; if (b) { b.got += n; if (b.prog < 1 && b.tot) { p.g = 'build'; p.gi = b.id; GOALS.build.at(p); } } } },
  build: { at(p) { const b = S.bById.get(p.gi); if (!b || (b.prog >= 1 && b.hp >= 100)) return giveUp(p); p.dir = b.x + b.w / 2 >= p.x ? 1 : -1; act(p, A.BUILD, 4.4); }, end(p) { hammer(p); } },
  pave: { at(p) { act(p, A.BUILD, 1.8); }, end(p) { const t = S.tById.get(p.town), i = p.gi; if (!t) return; if (G.terr[i] === T.RIVER) { if (t.wood >= 3) { t.wood -= 3; setRoad(i, 3); } } else if (t.stone >= 1 && !G.bld[i] && !isWater(G.terr[i])) { const k = typeof roadKind === 'function' ? roadKind(i, t) : 2; t.stone -= k === 2 ? 0.8 : 0.4; setRoad(i, k); } if (t.pave.length && chance(0.85)) { const j = t.pave[0]; if (dist2(j % G.W, (j / G.W) | 0, p.x, p.y) < 14 && (t.stone > 6 || G.terr[j] === T.RIVER)) { t.pave.shift(); if (go(p, j % G.W, (j / G.W) | 0, 'pave', j, 1)) return; } } } },
  sow: { at(p) { act(p, A.FARM, 6); }, end(p) { const b = S.bById.get(p.gi), t = S.tById.get(p.town); if (b && b.st === 0) { b.st = 1; b.gr = 0; b.vis = 1; } learnBy(p, 0.004); if (t && workLeft(p) > 1.5) wFarm(p, t, 8); } },
  tend: { at(p) { act(p, A.FARM, 6.5); }, end(p) { const b = S.bById.get(p.gi), t = S.tById.get(p.town); if (b && b.st === 1) b.gr = Math.min(1, b.gr + 0.06); learnBy(p, 0.003); if (t && workLeft(p) > 2) wFarm(p, t, 8); } },
  reap: { at(p) { act(p, A.HARVEST, 5); }, end(p) { const b = S.bById.get(p.gi), t = S.tById.get(p.town); if (b && b.st === 2 && t) { const C = CROP[b.kind] || CROP.graan; b.st = C.sow ? 0 : 1; b.gr = C.stay; b.vis = 1; if (t.ripe > 0) t.ripe--; { const h = harvestOf(b, t); p.ck = 'food'; p.cn += h; t.harv = (t.harv || 0) + h; if (t.people.length < 46 && first('oogst' + t.id)) small('aar', `De eerste oogst van ${t.name} is binnen`, p, 1); } learnBy(p, 0.004); if (p.cn < 20 && (workLeft(p) > 1.5 || p.cn < 6 && HN < 18) && wReap(p, t, 7)) return; } } },
  gather: { at(p) { faceTile(p, p.gi); act(p, A.GATHER, 6); }, end(p) { const i = p.gi; if ((G.feat[i] === F.BUSH || G.feat[i] === F.MUSH) && G.grow[i] > 120) { G.grow[i] = 20; markChunk(i); p.ck = 'food'; p.cn += (G.feat[i] === F.MUSH ? 3 : 2) + (CULT[p.race].gather > 1.5 ? 1 : 0); learnBy(p, 0.003); const t = S.tById.get(p.town); if (t && p.cn < 8 && (workLeft(p) > 2 || p.cn < 4 && HN < 17) && wGather(p, t, 6)) return; } } },
  forage: { at(p) { faceTile(p, p.gi); act(p, A.GATHER, 3); }, end(p) { const i = p.gi; if ((G.feat[i] === F.BUSH || G.feat[i] === F.MUSH) && G.grow[i] > 120) { G.grow[i] = 20; markChunk(i); p.sat = Math.min(100, p.sat + 60); } } },
  fish: { at(p) { faceTile(p, p.gi); act(p, A.FISH, 8); }, end(p) { p.ck = 'food'; { const t = S.tById.get(p.town), q = t && t.fsh !== undefined ? t.fsh : 1; p.cn += Math.floor((3 + rnd() * 3 + (p.skill > 0.5 ? 1 : 0)) * (S.frost > 1 && iceAt(p.gi) ? 0.65 : 1) * (0.16 + 0.84 * q) + rnd()); if (t) t.fsh = Math.max(0, q - 0.17 / Math.max(4, t.shore.length)); } learnBy(p, 0.004); { const t = S.tById.get(p.town); if (t && t.people.length < 30 && first('vis' + t.id)) small('vis', `${p.name} vangt de eerste vis van ${t.name}`, p); } fx('splash', p.gi % G.W + 0.5, ((p.gi / G.W) | 0) + 0.5); if (p.cn < 8 && workLeft(p) > 5) { p.g = 'fish'; act(p, A.FISH, 8); onClock(p); } } },
  hunt: { at(p) { const a = S.nById.get(p.gi); if (!a) return giveUp(p); if (dist2(p.x, p.y, a.x, a.y) > 30) { if (p.near++ < 3 && go(p, clampX(a.x), clampY(a.y), 'hunt', a.id, 4)) return; return giveUp(p); } p.dir = a.x >= p.x ? 1 : -1; act(p, A.HUNT, 1.4); },
    end(p) { const a = S.nById.get(p.gi); if (!a) return; fx('arrow', p.x, p.y, a.x, a.y); if (chance(0.66 + p.skill * 0.25)) { const n = SPEC[a.k].meat; learnBy(p, 0.008); if (fresh('jacht1', 6)) small('hert', `${p.name} komt thuis van de jacht met een ${SPEC[a.k].n}`, p); killAnimal(a); if (go(p, clampX(a.x), clampY(a.y), 'butcher', n, 1)) return; } else scare(a, p.x, p.y); } },
  butcher: { at(p) { act(p, A.LOAD, 2.4); }, end(p) { p.ck = 'food'; p.cn = p.gi; } },
  herd: { at(p) { act(p, A.GUARD, 6 + rnd() * 4); }, end(p) { learnBy(p, 0.004); } }, tend2: { at(p) { act(p, A[herdJobOf(p)[1]] || A.GATHER, 5 + rnd() * 3); }, end(p) { learnBy(p, 0.006); } },
  tame: { at(p) { const a = S.nById.get(p.gi), t = S.tById.get(p.town); if (!a || !t || a.own) return giveUp(p); if (dist2(p.x, p.y, a.x, a.y) > 12) { if (p.near++ < 4 && go(p, clampX(a.x), clampY(a.y), 'tame', a.id, 1.5)) return; return giveUp(p); } a.t = 5; a.tx = -1; a.act = 0; act(p, A.GATHER, 4); }, end(p) { const a = S.nById.get(p.gi), t = S.tById.get(p.town); if (a && t && !a.own) { a.own = t.id; t.herd = (t.herd || 0) + 1; learnBy(p, 0.02); if (chance(0.25)) life(p, `temde een wild ${a.k === 'koe' ? 'rund' : 'schaap'}`); } } },
  eat: { at(p) { insideOf(p); act(p, A.EAT, 2 + rnd()); }, end(p) { const t = S.tById.get(p.town); if (t) eatMeal(p, t); } },
  sleep: { at(p) { insideOf(p); if (!p.sched) p.sched = makeSched(p); const h = hourNow(), i = schedIdx(p, h); act(p, A.SLEEP, p.trip ? Math.max(3, (h > 12 ? 29.6 - h : 5.6 - h) * HOUR) : p.sched[i][1] === 'slaap' ? blockLeft(p, h, i) : 6); }, end(p) { if (p.trip) p.inside = 0; } },
  nap: { end(p) { const n = p.nap; p.nap = null; if (n && n.path.length && (p.trip || p.trek || p.army)) { p.path = n.path; p.pi = 0; p.g = n.g; p.gi = n.gi; p.act = A.WALK; } } },
  home: { at(p) { insideOf(p); act(p, A.SIT, 5 + rnd() * 4); }, end(p) { p.mood = Math.min(100, p.mood + 0.5); } },
  hide: { at(p) { insideOf(p); act(p, A.IDLE, 5 + rnd() * 3); } },
  flee: { at(p) { act(p, A.IDLE, 2); } },
  plaza: { at(p) { meet(p); }, end(p) { chat(p); } },
  talk: { at(p) { const q = S.pById.get(p.gi); if (q && dist2(p.x, p.y, q.x, q.y) < 6.5 && chatty(q)) talkTo(p, q, 5 + rnd() * 3); else meet(p); }, end(p) { chat(p); } },
  walk: { at(p) { act(p, A.SIT, 4 + rnd() * 4); }, end(p) { p.mood = Math.min(100, p.mood + (has(p, 'groen') ? 1.5 : 0.6)); } },
  swim: { at(p) { faceTile(p, p.gi); act(p, A.PLAY, 5 + rnd() * 4); fx('splash', p.gi % G.W + 0.5, ((p.gi / G.W) | 0) + 0.5); }, end(p) { p.mood = Math.min(100, p.mood + 1.5); } },
  inn: { at(p) { p.inside = p.gi; act(p, A.DRINK, 7 + rnd() * 5); }, end(p) { p.inside = 0; p.mood = Math.min(100, p.mood + 1.5); const t = S.tById.get(p.town), q = t && t.people.find(z => z.act === A.DRINK && z.gi === p.gi && z.id !== p.id); if (q) social(p, q, 1); } },
  serve: { at(p) { p.inside = p.gi; act(p, A.TRADE, 14); }, end(p) { p.inside = 0; } },
  pray: { at(p) { act(p, A.PRAY, 5); }, end(p) { p.dev = Math.min(100, p.dev + (has(p, 'vroom') ? 5 : 3)); p.mood = Math.min(100, p.mood + 1); } },
  service: { at(p) { act(p, A.PREACH, 8); fx('holy', p.x, p.y, p.faith); }, end(p) { near(p.x, p.y, 6, false, q => { if (q.id !== p.id) { if (q.faith === p.faith) q.dev = Math.min(100, q.dev + 4); else sway(q, p.faith, 0.12 + p.cha * 0.15); } }); } },
  preach: { at(p) { act(p, A.PREACH, 7); }, end(p) { near(p.x, p.y, 5, false, q => { if (q.id !== p.id && q.faith !== p.faith) sway(q, p.faith, (p.prophet ? 0.5 : 0.16) * (0.5 + p.cha)); else if (q.id !== p.id) q.dev = Math.min(100, q.dev + (p.prophet ? 6 : 2)); }); } },
  train: { at(p) { act(p, A.TRAIN, 7 + rnd() * 3); }, end(p) { p.skill = Math.min(1, p.skill + 0.025); } },
  patrol: { at(p) { act(p, A.GUARD, 4 + rnd() * 4); }, end(p) { spotBeast(p, 7); } },
  play: { at(p) { act(p, A.PLAY, 1.6 + rnd() * 2.4); }, end(p) { p.mood = Math.min(100, p.mood + 0.4); } },
  help: { at(p) { act(p, p.gi, 4 + rnd() * 2); }, end(p) { const t = S.tById.get(p.town); if (t && p.gi !== A.BUILD) give(t, 'food', 0.4); p.know += 0.4; } },
  story: { at(p) { p.oth = p.gi; act(p, A.SIT, 6 + rnd() * 3); }, end(p) { p.know += 0.5; p.mood = Math.min(100, p.mood + 0.6); } },
  learn: { at(p) { p.inside = p.gi; act(p, A.LEARN, 10); }, end(p) { p.inside = 0; p.know += 1.2; const r = realmOf(p); if (r) r.know += 0.03; } },
  teach: { at(p) { p.inside = p.gi; act(p, A.LEARN, 12); }, end(p) { p.inside = 0; learnBy(p, 0.004); const r = realmOf(p); if (r) r.know += 0.15; } },
  rest: { at(p) { if (chance(0.4)) meet(p); else act(p, A.SIT, 7 + rnd() * 6); }, end(p) { chat(p); } },
  smithy: { at(p) { act(p, A.SMITH, 10); }, end(p) { const t = S.tById.get(p.town); if (!t || t.iron < 1) return; t.iron -= 1; learnBy(p, 0.006); const n = 2 + (p.skill > 0.5 ? 1 : 0); if (t.tools < t.people.length * 0.5 || !needArms(t)) give(t, 'tools', n); else give(t, 'arms', n - 1); } },
  rule: { at(p) { p.inside = p.gi; act(p, A.RULE, 12); }, end(p) { p.inside = 0; const r = realmOf(p); if (r) r.know += 0.06; } },
  inspect: { at(p) { act(p, A.GUARD, 4.5); }, end(p) { near(p.x, p.y, 4, false, q => { if (q.town === p.town) q.mood = Math.min(100, q.mood + 0.6 * p.cha); }); } },
  aside: { at(p) { p.g = ''; p.t = 0; } },
  warm: { at(p) { const t = S.tById.get(p.town), a = rnd(); if (t) p.dir = t.x + 0.5 >= p.x ? 1 : -1; act(p, p.job === 'oud' || a < 0.45 ? A.SIT : a < 0.65 ? A.TALK : A.IDLE, 5 + rnd() * 4); }, end(p) { const t = S.tById.get(p.town); if (t && t._ring && p.gi) t._ring[p.gi - 1] = 0; p.mood = Math.min(100, p.mood + 1.5); if (chance(0.3)) { meetNow(p); chat(p); } } },
  dance: { at(p) { act(p, A.DANCE, 6 + rnd() * 5); }, end(p) { p.mood = Math.min(100, p.mood + 2); if (chance(0.5)) { meetNow(p); chat(p); } } },
  music: { at(p) { act(p, A.MUSIC, 8 + rnd() * 5); }, end(p) { learnBy(p, 0.004); near(p.x, p.y, 5, false, q => { q.mood = Math.min(100, q.mood + 0.8); }); } },
  mourn: { at(p) { act(p, A.MOURN, 6); }, end(p) { p.grief -= DAY * 0.3; } },
  heal: { at(p) { const q = S.pById.get(p.gi); if (!q) return giveUp(p); p.oth = q.id; act(p, A.HEAL, 5); }, end(p) { const q = S.pById.get(p.gi); if (q) { q.sick = Math.max(0, q.sick - 1 - p.skill * 0.5); q.hp = Math.min(q.mhp, q.hp + q.mhp * 0.35); learnBy(p, 0.01); fx('heart', q.x, q.y); } } },
  douse: { at(p) { act(p, A.LOAD, 0.9); }, end(p) { const i = p.gi; for (const f of S.fires) if (dist2(f.x, f.y, i % G.W, (i / G.W) | 0) < 3.2) f.t -= 5; fx('splash', i % G.W + 0.5, ((i / G.W) | 0) + 0.5); } },
  date: { at(p) { const q = S.pById.get(p.gi); if (!q) return giveUp(p); p.oth = q.id; p.dir = q.x >= p.x ? 1 : -1; if (dist2(p.x, p.y, q.x, q.y) < 9 && !q.path) { act(p, A.LOVE, 6 + rnd() * 2); if (q.g === 'date') { q.act = A.LOVE; q.t = Math.max(q.t, p.t - 1); } } else act(p, A.SIT, 1.2); },
    end(p) { const q = S.pById.get(p.gi); if (!q || q.love !== p.id || p.spouse || q.spouse) return; if (dist2(p.x, p.y, q.x, q.y) > 9 || q.path) { if (q.g === 'date' && p.near++ < 3) { p.g = 'date'; p.gi = q.id; GOALS.date.at(p); } return; } p.dates++; bond(p, q, 1); p.mood = Math.min(100, p.mood + 2); fx('heart', p.x, p.y); if (p.dates + q.dates > 3) marry(p, q); } },
  wander: { at(p) { act(p, A.IDLE, 1 + rnd() * 2); }, end(p) { p.oth = 0; } }, follow: { at(p) { act(p, A.IDLE, 1 + rnd() * 1.5); } },
  join: { at(p) { act(p, A.TALK, 1.5); }, end(p) { const t = S.tById.get(p.gi); if (t) joinTown(p, t); } },
  found: { at(p) { act(p, A.BUILD, 3); }, end(p) { const i = p.gi, x = i % G.W, y = (i / G.W) | 0; if (p.town || S.towns.some(t => dist2(t.x, t.y, x, y) < 260)) return; foundTown(p, x, y, null); } },
  trek: { at(p) { act(p, A.IDLE, 1.5); }, end(p) { trekArrive(p); } },
  march: { at(p) { act(p, A.GUARD, 1); } }, muster: { at(p) { act(p, A.GUARD, 2.5); } }, besiege: { at(p) { act(p, A.GUARD, 4 + rnd() * 4); } }, camp: { at(p) { act(p, HN > 21 || HN < 5 ? A.SLEEP : A.SIT, 6 + rnd() * 4); } }, plunder: { at(p) { act(p, A.LOAD, 2); }, end(p) { plunderStep(p); } }, homeward: { at(p) { act(p, A.IDLE, 0.6); }, end(p) { armyHome(p); } },
  trade: { at(p) { act(p, A.TRADE, 7); }, end(p) { tripStep(p); } }, supply: { at(p) { act(p, A.LOAD, 5); }, end(p) { tripStep(p); } }, aid: { at(p) { act(p, A.LOAD, 6); }, end(p) { tripStep(p); } },
  chores: { at(p) { act(p, A[choreOf(p)[1]] || A.BUILD, 6 + rnd() * 4); }, end(p) { const t = S.tById.get(p.town), k = choreOf(p)[2], b = S.bById.get(p.gi); if (t && k) give(t, k, 1); if (b && b.hp < 100) b.hp = Math.min(100, b.hp + 8); } },
  craft: { at(p) { act(p, A[craftOf(p)[3]] || A.BUILD, 8 + rnd() * 4); }, end(p) { const t = S.tById.get(p.town); learnBy(p, 0.004); if (t) t.wares = Math.min(20 + t.people.length, (t.wares || 0) + 1 + p.skill); } }, tradeBack: { at(p) { act(p, A.LOAD, 1.4); }, end(p) { tripDone(p); } }, mission: { at(p) { act(p, A.PREACH, 8); }, end(p) { tripStep(p); } }, envoy: { at(p) { act(p, A.TALK, 7); }, end(p) { tripStep(p); } },
  visit: { at(p) { meet(p); p.t += 3; }, end(p) { tripStep(p); } }, court: { at(p) { act(p, A.TALK, 5); }, end(p) { tripStep(p); } }, pilgrim: { at(p) { act(p, A.PRAY, 9); }, end(p) { tripStep(p); } }, move: { at(p) { act(p, A.LOAD, 1); }, end(p) { tripStep(p); } },
  explore: { at(p) { act(p, A.SIT, 6); }, end(p) { tripStep(p); } }, seaside: { at(p) { act(p, A.SIT, 14); }, end(p) { tripStep(p); } },
};
/* rubble or a dead tree is gone; what is still useful goes into the store */
function cleared(p, k) { const i = p.gi, f = G.feat[i]; if (f === F.RUIN || f === F.BURNT || f === F.STUMP) { setFeat(i, 0, 0); p.ck = k; p.cn = f === F.STUMP ? 1 : 2; const t = S.tById.get(p.town); if (t && t.mess > 0) t.mess--; } if (G.scorch[i]) { G.scorch[i] = 0; G.dirtyB = true; } }

function hammer(p) {
  const b = S.bById.get(p.gi), t = S.tById.get(p.town); if (!b || !t) return; learnBy(p, 0.004);
  if (b.prog >= 1) { if (b.hp < 100) { b.hp = Math.min(100, b.hp + 22); if (t.wood > 2) t.wood -= 0.5; } return; }
  const max = b.tot ? Math.min(1, b.got / b.tot) : 1; b.prog = Math.min(max, b.prog + 4.4 * bonus(p, t) / b.work); fx('chip', b.x + b.w / 2, b.y + b.h * 0.8);
  if (b.prog >= 0.985) { b.prog = 1; b.hp = 100; built(b, t, p); } else if (b.prog < max - 0.01 && (workLeft(p) > 0.8 || t.people.length < 9 && HN < 19) && S.time > t.alarm) { p.g = 'build'; p.gi = b.id; act(p, A.BUILD, 4.4); onClock(p); }
}

/* ------------------------------------------------------------------ work by profession */
function work(p, t) {
  if (t.cart && HN < 14.5 && (p.job === 'handel' || CARTER[p.job] && HN > 8.6 && !(p.job === 'boer' && t.ripe > 2)) && !p.preg && wCart(p, t)) return true;
  switch (p.job) {
    case 'hout': return wChop(p, t); case 'boer': return wFarm(p, t); case 'bouw': return wBuild(p, t) || (t.mess > 0 && wClear(p, t)) || wStock(p, t); case 'mijn': return wMine(p, t); case 'zoek': return wGather(p, t) || wFish(p, t) || wStock(p, t);
    case 'vis': return wFish(p, t) || wGather(p, t) || wStock(p, t); case 'jacht': return wHunt(p, t) || wGather(p, t) || wStock(p, t); case 'herder': return wHerd(p, t) || wGather(p, t) || wStock(p, t); case 'smid': { const b = doneB(t, 'smith'); if (b && t.iron >= 1 && t.tools < t.cap * 0.9 && goB(p, b, 'smithy')) return true; return wMine(p, t); }
    case 'handel': return wTrade(p, t) || wStock(p, t); case 'priest': return wPriest(p, t); case 'soldaat': return wSoldier(p, t);
    case 'vorst': case 'leider': { const b = doneB(t, 'hall'), r = rnd(); if (b && r < 0.5) return goB(p, b, 'rule'); if (t.people.length < 16 && r < 0.8) return wBuild(p, t) || wFarm(p, t); if (r < 0.85 && t.blds.length > 1) { const q = pick(t.blds); return goB2(p, q, 'inspect'); } return goPlaza(p, t, 'plaza'); }
    case 'leraar': { const b = doneB(t, 'school'); return b ? goB(p, b, 'teach') : wStock(p, t); }
    case 'genees': { let q = null, v = 1e9; for (const z of t.people) if ((z.sick > 0 || z.hp < z.mhp * 0.6) && z.id !== p.id && !z.army && !z.trip) { const d = dist2(z.x, z.y, p.x, p.y) + (hash2(z.id, p.id) * 60); if (d < v) { v = d; q = z; } } if (q && go(p, q.x | 0, q.y | 0, 'heal', q.id, 1)) return true; return chance(0.35) && wGather(p, t) || wChores(p, t) || wStock(p, t); }
    case 'waard': { const b = doneB(t, 'inn'); return b ? goB(p, b, 'serve') : wStock(p, t); }
    case 'bard': return goPlaza(p, t, 'music'); case 'ambacht': return wCraft(p, t);
    default: return wStock(p, t);
  }
}
const CARTER = { boer: 1, hout: 1, zoek: 1, bouw: 1, mijn: 1, ambacht: 1, vis: 1, jacht: 1 };
/* the loaded cart leaves for the city or for a hungry neighbour */
function wCart(p, t) { const c = t.cart, o = S.tById.get(c.to); t.cart = null; if (!o || o.siege || t[c.k] < c.n) return false; t[c.k] -= c.n; if (startTrip(p, c.aid ? 'aid' : 'supply', o, { good: c.k, amt: c.n, n: 1, cart: 1, what: c.k === 'food' && t.spec && SPECS[t.spec] && t.spec !== 'hout' && t.spec !== 'mijn' ? SPECS[t.spec].what : '' })) { p.oth = 0; return true; } t[c.k] += c.n; return false; }
/* bakers, weavers and potters work near their own door or on the market */
function wCraft(p, t) { const m = doneB(t, 'market'), b = m && hash2(p.id, DN) < 0.3 ? m : p.home && S.bById.get(p.home); if (!b) return wStock(p, t); const d = doorOf(b); return go(p, clampX(d[0] + rint(3) - 1), clampY(d[1] + rint(2)), 'craft', b.id, 1) || goB(p, b, 'craft'); }
/* small jobs near the own front door, for when nothing is urgent */
function wChores(p, t) { const b = p.home && S.bById.get(p.home); if (!b || CN === 3 && S.weather.snow > 0.7) return false; const d = doorOf(b); return go(p, clampX(d[0] + rint(3) - 1), clampY(d[1] + rint(2)), 'chores', b.id, 1); }
/* help with whatever the village has least of */
function wStock(p, t) { const w = t.wood / Math.max(12, t.wantW || 30), f = t.food / Math.max(1, t.eat * 4); if (f < 0.6 && (wGather(p, t) || wFish(p, t) || wHunt(p, t))) return true; if (w < 1 && wChop(p, t)) return true; if (wBuild(p, t)) return true; if (chance(0.55) && wChores(p, t)) return true; return (t.wood < t.cap * 0.8 && wChop(p, t)) || (t.food < t.eat * storeDays(t) * 0.6 && wGather(p, t)) || wChores(p, t) || wPlant(p, t); }
/* the next tree close by, before walking all the way back */
function wMore(p, t, test, g) { const W = G.W, reg = G.region[t.y * W + t.x], i = nearestTile(p.x, p.y, 6, j => test(j) && !G.resv[j] && G.region[j] === reg); if (i < 0) return false; if (p.rs >= 0 && G.resv[p.rs] === p.id) G.resv[p.rs] = 0; G.resv[i] = p.id; p.rs = i; if (go(p, i % W, (i / W) | 0, g, i, 1, 300)) return true; G.resv[i] = 0; p.rs = -1; return false; }
/* elves, and everybody while the ruler protects the woods, only collect dead wood */
const mayFell = t => CULT[t.race].fell && !pol(S.rById.get(t.realm), 'bomen');
function wChop(p, t) {
  if (t.wood >= t.cap * 0.96) return t.people.length > 8 && chance(0.5) && wPlant(p, t); const W = G.W, reg = G.region[t.y * W + t.x];
  if (!mayFell(t)) { if (chance(0.25) && wPlant(p, t)) return true; const i = nearestTile(p.x, p.y, 17, j => (isTree(G.feat[j]) && G.grow[j] > 130 || G.feat[j] === F.BURNT || G.feat[j] === F.STUMP) && !G.resv[j] && G.region[j] === reg && dist2(j % W, (j / W) | 0, t.x, t.y) < 800); if (i < 0) return wPlant(p, t); G.resv[i] = p.id; p.rs = i; const g = G.feat[i] === F.BURNT ? 'clearTree' : 'twigs'; if (go(p, i % W, (i / W) | 0, g, i, 1)) return true; G.resv[i] = 0; p.rs = -1; return false; }
  if ((t.green > 0.4 || has(p, 'groen')) && t.cut > 2 && chance(0.35)) { if (wPlant(p, t)) return true; }
  const i = nearestTile(p.x, p.y, 17, j => isTree(G.feat[j]) && G.grow[j] > 145 && !G.resv[j] && G.region[j] === reg && dist2(j % W, (j / W) | 0, t.x, t.y) < 800);
  if (i < 0) { if (dist2(p.x, p.y, t.x, t.y) > 60) return go(p, clampX(t.x + rint(5) - 2), clampY(t.y + 2), 'walk', 0, 1); return wPlant(p, t); }
  G.resv[i] = p.id; p.rs = i; if (go(p, i % W, (i / W) | 0, 'chop', i, 1)) return true; G.resv[i] = 0; p.rs = -1; return false;
}
function wPlant(p, t) { if (CN === 3 || S.frost > 0.4) return false; const elf = t.race === RACE_ELF, i = nearestTile(t.x + rint(17) - 8, t.y + rint(17) - 8, 6, j => !G.feat[j] && !G.bld[j] && !G.road[j] && !G.resv[j] && G.wear[j] < 60 && TERR[G.terr[j]].fert > 0.2 && dist2(j % G.W, (j / G.W) | 0, t.x, t.y) > (elf ? 14 : 60)); if (i < 0) return false; t.cut = Math.max(0, t.cut - 1); return go(p, i % G.W, (i / G.W) | 0, 'plant', i); }
/* clear away rubble and burnt trees in and around the village */
function wClear(p, t) {
  const W = G.W, reg = G.region[t.y * W + t.x], R = (t.rad + 3) * (t.rad + 3), i = nearestTile(p.x, p.y, 20, j => { const f = G.feat[j]; if (f !== F.RUIN && f !== F.BURNT && f !== F.STUMP || G.resv[j] || G.region[j] !== reg) return false; const d = dist2(j % W, (j / W) | 0, t.x, t.y); return d < (f === F.STUMP ? 50 : R); });
  if (i < 0) { if (dist2(p.x, p.y, t.x, t.y) < 30) t.mess = 0; return false; } G.resv[i] = p.id; p.rs = i; if (go(p, i % W, (i / W) | 0, G.feat[i] === F.RUIN ? 'clear' : 'clearTree', i, 1)) return true; G.resv[i] = 0; p.rs = -1; return false;
}
/* the farming year of the crop: most peoples sow in spring and reap in autumn, dwarves and orks go on all year */
function wFarm(p, t, reach = 0) {
  const warm = warmth(t) >= 185, late = CN === 2 && longNow(); let best = null, bs = 1e9, g = '';
  for (const b of t.blds) {
    if (b.type !== 'field' || b.prog < 1 || b.busy > S.time) continue; let s = dist(p.x, p.y, b.x, b.y), k; if (reach && s > reach) continue; const C = CROP[b.kind] || CROP.graan;
    if (b.st === 2) { k = 'reap'; s -= 40; } else if (b.st === 0) { if (C.sow && !warm && !late && (b.kind === 'graan' ? CN > 1 : CN === 3)) continue; k = 'sow'; s -= 20; } else { if (b.gr > 0.85 || b.tended === DN || (CN === 3 && (hardNow() ? C.win : C.gr[3]) < 0.12)) continue; k = 'tend'; } if (s < bs) { bs = s; best = b; g = k; }
  }
  if (!best) return reach ? false : wBuild(p, t) || wStock(p, t);
  if (go(p, best.x + rint(best.w), best.y + rint(best.h), g, best.id)) { best.busy = S.time + 14; if (g === 'tend') best.tended = DN; return true; } best.busy = S.time + DAY; return false;
}
/* in harvest time everybody helps */
function wReap(p, t, reach = 0) { let best = null, bs = reach || 1e9; for (const b of t.blds) { if (b.type !== 'field' || b.st !== 2 || b.busy > S.time) continue; const s = dist(p.x, p.y, b.x, b.y); if (s < bs) { bs = s; best = b; } } if (!best || !go(p, best.x + rint(best.w), best.y + rint(best.h), 'reap', best.id)) return false; best.busy = S.time + 12; return true; }
/* food from one ripe field */
function harvestOf(b, t) { const C = CROP[b.kind] || CROP.graan, soil = b.kind === 'zwammen' || b.kind === 'zwijnen' ? 1 : 0.55 + (b.fert || 0.6) * 0.6; let n = C.y * soil * (1 + 0.2 * t.era) * (b.kind === 'graan' && doneB(t, 'mill') ? 1.25 : 1); if (t.crop && t.crop.until > S.time) n *= t.crop.v > 0 ? 1.9 : 0.25; return Math.max(1, Math.round(n)); }
function wGather(p, t, r = 16) { const W = G.W, reg = G.region[t.y * W + t.x], i = nearestTile(p.x, p.y, r, j => (G.feat[j] === F.BUSH || G.feat[j] === F.MUSH) && G.grow[j] > 170 && !G.resv[j] && G.region[j] === reg && dist2(j % W, (j / W) | 0, t.x, t.y) < 700); if (i < 0) return false; if (p.rs >= 0 && G.resv[p.rs] === p.id) G.resv[p.rs] = 0; G.resv[i] = p.id; p.rs = i; return go(p, i % W, (i / W) | 0, 'gather', i, 1); }
function wFish(p, t) { if (!t.shore.length) return false; const s = pick(t.shore); return go(p, s[0] % G.W, (s[0] / G.W) | 0, 'fish', s[1], 0, 2200); }
/* orks hunt together: everyone goes for the same prey */
function wHunt(p, t) {
  const reg = G.region[t.y * G.W + t.x]; let a = null; if (t.race === RACE_ORC && t.prey && t.prey.until > S.time) a = S.nById.get(t.prey.id) || null;
  if (!a || dist2(a.x, a.y, p.x, p.y) > 900) a = nearest(p.x, p.y, 24, true, q => SPEC[q.k].meat && !SPEC[q.k].pred && !q.own && G.region[(q.y | 0) * G.W + (q.x | 0)] === reg); if (!a) return false; if (t.race === RACE_ORC) t.prey = { id: a.id, until: S.time + 12 }; p.near = 0; return go(p, clampX(a.x), clampY(a.y), 'hunt', a.id, 4);
}
/* a herder: with the animals in the pasture by day, at the barn in the early morning, before supper and when the snow lies. How good the herd becomes depends on the herder (js/40_animals.js) */
const herdWant = t => typeof herdersWant === 'function' ? herdersWant(t) : 0;
function wHerd(p, t) {
  const W = G.W, w = t.wei, barn = typeof penOf === 'function' ? penOf(t) : 0, home = HN < 8.2 || HN > 16 || CN === 3 || !w || chance(0.35), i = home && barn ? barn : w || barn; if (!i) return false; const x = i % W, y = (i / W) | 0;
  return i === w ? go(p, clampX(x + rint(5) - 2), clampY(y + rint(5) - 2), 'herd', 0, 1) : go(p, clampX(x + rint(3) - 1), clampY(y + rint(2)), 'tend2', 0, 1);
}
function wMine(p, t) {
  if (t.stone >= t.cap * 0.95 && t.iron >= t.cap * 0.4) return wBuild(p, t) || wStock(p, t);
  const b = doneB(t, 'mine'); if (b && chance(0.85) && goB(p, b, 'mineIn')) return true;
  const W = G.W, reg = G.region[t.y * W + t.x], wantI = (t.era >= 1 || t.race === RACE_DWARF) && t.iron < 20;
  let i = nearestTile(p.x, p.y, 20, j => { const f = G.feat[j]; return ((f === F.ROCK) || (wantI && f === F.IRON) || f === F.GOLD) && !G.resv[j] && G.region[j] === reg && dist2(j % W, (j / W) | 0, t.x, t.y) < 720; });
  if (i < 0) i = nearestTile(p.x, p.y, 22, j => G.terr[j] === T.MOUNTAIN && !G.resv[j] && G.region[j] === reg && dist2(j % W, (j / W) | 0, t.x, t.y) < 800);
  if (i < 0) return wBuild(p, t) || wStock(p, t); G.resv[i] = p.id; p.rs = i; return go(p, i % W, (i / W) | 0, 'quarry', i, 1, 2200);
}
function wBuild(p, t) {
  let best = null, bs = 1e9;
  for (const b of t.blds) { if (b.idle) continue; if (b.prog >= 1) { if (b.hp < 70 && b.hp > 0 && b.type !== 'field') { const s = dist(p.x, p.y, b.x, b.y) + 20; if (s < bs) { bs = s; best = b; } } continue; } if (b.crew > S.time && b.crewN >= 3 + (b.work > 60 ? 2 : 0)) continue; const s = dist(p.x, p.y, b.x, b.y) + (b.type === 'fire' ? -60 : b.type === 'field' ? 8 : 0) - b.prog * 10; if (s < bs) { bs = s; best = b; } }
  if (best) {
    const b = best; if (b.crew < S.time) b.crewN = 0; b.crew = S.time + 8; b.crewN = (b.crewN || 0) + 1;
    if (b.prog >= 1) return goB2(p, b, 'build');
    const can = b.tot ? b.got / b.tot : 1; if (can > b.prog + 0.01) return goB2(p, b, 'build');
    for (const k in b.need) if (b.need[k] > 0 && t[k] >= 1) { const s = storeOf(p, t); return !!s && (goB(p, s, 'fetch', b.id) || goB2(p, s, 'fetch', b.id)); }
    if (b.need.stone > 0 && t.stone < 1 && chance(0.6) && wMine2(p, t)) return true; if (b.need.wood > 0 && t.wood < 1 && wChop(p, t)) return true;
  }
  if (t.pave.length && (t.stone > 12 || G.terr[t.pave[0]] === T.RIVER)) { const i = t.pave.shift(); return go(p, i % G.W, (i / G.W) | 0, 'pave', i, 1, 3000); }
  return false;
}
function wMine2(p, t) { const W = G.W, reg = G.region[t.y * W + t.x], i = nearestTile(p.x, p.y, 24, j => (G.feat[j] === F.ROCK || G.terr[j] === T.MOUNTAIN) && !G.resv[j] && G.region[j] === reg); if (i < 0) return false; G.resv[i] = p.id; p.rs = i; return go(p, i % W, (i / W) | 0, 'quarry', i, 1, 2200); }
function wSoldier(p, t) { const b = doneB(t, 'barracks'), r = rnd(); if (spotBeast(p, 14)) return true; if (b && r < 0.5) return goB2(p, b, 'train'); if (r < 0.7 && !b) return goPlaza(p, t, 'train'); if (r < 0.8 && t.blds.some(q => q.prog < 1) && wBuild(p, t)) return true; return patrol(p, t); }
function patrol(p, t) { const tw = doneAll(t, 'tower'); if (tw.length && chance(0.35)) return goB2(p, pick(tw), 'patrol'); const a = rnd() * 6.283, r = t.rad * (0.5 + rnd() * 0.4), x = clampX(Math.round(t.x + Math.cos(a) * r)), y = clampY(Math.round(t.y + Math.sin(a) * r)), i = y * G.W + x; if (!G.cost[i] || G.cost[i] > 9 || G.region[i] !== G.region[t.y * G.W + t.x]) return go(p, clampX(t.x + rint(9) - 4), clampY(t.y + rint(9) - 4), 'patrol', 0, 1); return go(p, x, y, 'patrol', 0, 1); }

/* ------------------------------------------------------------------ meeting, friendship */
/* somebody close by who has time for a chat */
const chatty = z => !z.inside && !z.path && !z.army && !z.held && !z.foe && (z.act === A.SIT || z.act === A.TALK || z.act === A.IDLE || z.act === A.DANCE);
function meetNow(p) { const q = nearest(p.x, p.y, 2.4, false, z => z.id !== p.id && chatty(z) && !(z.act === A.TALK && z.oth && z.oth !== p.id && z.t > 1)); if (q) p.oth = q.id; return q; }
/* both stop, look at each other and are done at the same moment */
function talkTo(p, q, secs) { p.oth = q.id; p.dir = q.x >= p.x ? 1 : -1; act(p, A.TALK, secs); onClock(p); if (q.act === A.DANCE) return; q.oth = p.id; q.dir = -p.dir; q.act = A.TALK; if (q.sched) { const l = blockLeft(q, HN, schedIdx(q, HN)); if (l < p.t) p.t = Math.max(0.6, l); } q.t = p.t + 0.05; }
function meet(p) { const q = meetNow(p); if (q) talkTo(p, q, 4 + rnd() * 3.5); else act(p, A.SIT, 3.5 + rnd() * 3); }
/* who walks away ends the talk */
function partBye(p) { const o = S.pById.get(p.oth); if (o && o.oth === p.id && o.act === A.TALK && !o.path && o.t > 0.3) o.t = 0.3; p.oth = 0; }
function chat(p) { const q = p.oth && S.pById.get(p.oth); if (q) social(p, q, 1); p.oth = 0; }
function bond(p, q, n) { let b = p.bonds.find(z => z.id === q.id); if (!b) { b = { id: q.id, n: 0, name: q.name }; p.bonds.push(b); if (p.bonds.length > 6) { p.bonds.sort((a, c) => c.n - a.n); p.bonds.length = 6; } } b.n += n; return b.n; }
function social(p, q, n) {
  if ((has(p, 'drift') || has(p, 'wreed')) && chance(0.07) || (has(q, 'drift') && has(p, 'drift') && chance(0.1))) { p.mood = Math.max(5, p.mood - 5); q.mood = Math.max(5, q.mood - 5); const b = p.bonds.find(z => z.id === q.id); if (b) b.n = Math.max(0, b.n - 3); if (!p.rival && chance(0.25)) { p.rival = { id: q.id, name: q.name }; const o = pick(QUARREL); life(p, `kreeg ruzie met ${q.name} over ${o}`); if (fresh('kibbel', 2)) small('ruzie', `${p.name} en ${q.name} hebben ruzie over ${o}`, p); } return; }
  const k = n * (has(p, 'vriend') ? 1.5 : 1) * (has(q, 'drift') || has(q, 'wreed') ? 0.7 : 1); bond(p, q, k); bond(q, p, k); p.mood = Math.min(100, p.mood + 0.6); q.mood = Math.min(100, q.mood + 0.4);
  if (p.faith && p.faith !== q.faith && chance(0.25)) sway(q, p.faith, 0.05 + p.dev * 0.0012);
}

/* ------------------------------------------------------------------ once a day for everyone */
const MOODS = [3, 4, 0, -4];
const airMood = () => !longNow() ? MOODS[SN] : CN === 3 ? (S.frost > 1.3 ? -12 : -6) - Math.min(4, ageYear()) : CN === 0 ? 8 : CN === 1 ? 4 : 0;
function moodGoal(p, t) {
  const b = p.home && S.bById.get(p.home), d = t.food / Math.max(1, t.eat);
  let m = 34 + (d > 4 ? 8 : d > 2 ? 5 : d > 1 ? 0 : d > 0.3 ? -9 : -18) + (p.sat < 20 ? -12 : 0) + (b ? HOUSE[b.tier].q - (b.res.length > bedsIn(b) ? 4 : 0) : -12) + (p.spouse ? 5 : 0) + Math.min(6, p.kids.length * 1.5) + Math.min(7, p.bonds.length * 1.3) + p.dev * 0.05 + (t.fun || 0) + airMood() - (t.ration < 0.7 ? 9 : t.ration < 0.9 ? 4 : 0) + p.luck;
  m += (t.feast >= DN - 1 ? 9 : 0) - (p.grief > S.time ? 20 : 0) - (S.time < t.alarm ? 10 : 0) - (t.siege ? 8 : 0) - (p.sick ? 15 : 0) + (p.bless > S.time ? 22 : 0) - (t.captured > S.time ? 10 : 0) - (t.cold ? 9 : 0) + (p.job === 'kind' ? 8 : 0) + (p.wishT ? 4 : 0) + (has(p, 'vriend') ? 4 : 0) - (has(p, 'drift') ? 5 : 0);
  if (p.faith && t.faith && p.faith !== t.faith) m += t.minor || 0; return m;
}
/* A long winter takes the old first, then the sick, the smallest and whoever has no roof. How many depends on how the village has prepared: t.hs = hardship, 0 = food, wood and houses for everybody, 1.5 = small portions,
   3 = small portions and a cold hearth. A healthy grown-up in a warm house with food on the table does not die of the cold */
function winterTakes(p, t, age) {
  const h = p.home && S.bById.get(p.home), H = (t.hs || 0) + (h ? HOUSE[h.tier].q < 0 ? 0.5 : HOUSE[h.tier].q < 3 ? 0.2 : 0 : 0.8), old = isOld(p), kid = !isAdult(p), weak = has(p, 'teer');
  let c = old ? 0.011 + 0.03 * H : age < 2 ? 0.003 + 0.013 * H : kid ? 0.0018 * Math.max(0, H - 0.3) : 0.0034 * Math.max(0, H - 0.6); if (weak && !old) c += 0.0015 + 0.008 * H; if (p.sick) c += 0.02 + 0.03 * H; if (!h) c += 0.014;
  if (!old) c *= 1 - 0.75 * fewOf(p.race); if (p.job === 'vorst') c *= 0.06; else if (p.job === 'leider') c *= 0.35;      // the first families share one blanket, and the ruler has the warmest house of the country
  if (!chance(c * (warmth(t) > 120 ? 0.5 : 1) * clamp(S.people.length / 250, 0.75, 1.3))) return false;
  const u = p.male ? 'zijn' : 'haar'; life(p, !h ? 'had geen dak boven het hoofd toen de winter kwam' : t.cold ? 'zat zonder brandhout in de ergste kou' : p.sick ? 'werd ziek toen de sneeuw het hoogst lag' : old ? H > 1.2 ? `gaf ${u} eten aan de kinderen` : 'was te oud voor nog een winter' : age < 2 ? 'was te klein voor zoveel kou' : H > 1.2 ? 'at te weinig om de winter door te komen' : `was altijd al teer, en deze winter was te lang`); die(p, 'kou'); return true;
}
function dailyPerson(p) {
  const R = RACES[p.race], age = ageOf(p), t = p.town ? S.tById.get(p.town) : null;
  if (age > p.life) return die(p, 'ouderdom');
  if (t && p.job === 'kind' && age >= R.adult) { p.job = ''; p.sched = null; setWish(p); life(p, `werd volwassen in ${t.name}`); if (p.faith !== t.faith && t.faith && chance(0.4)) sway(p, t.faith, 0.5); }
  if (t && p.job === 'nomad') { p.job = age < R.adult ? 'kind' : ''; p.sched = null; }
  if (t && isOld(p) && !['oud', 'vorst', 'priest', 'leider'].includes(p.job)) { p.job = 'oud'; p.sched = null; life(p, 'legde het werk neer'); }
  if (hash2(p.id, DN) < 0.15) p.sched = null;     // habits shift a little now and then
  if (p.wish === 'oud' && !p.wishT && age > R.life) granted(p, 'oud', 'werd ouder dan bijna iedereen');
  if (!t) return;
  p.luck = p.luck * 0.8 + gauss() * 4.5; p.mood = clamp(lerp(p.mood, moodGoal(p, t), 0.35), 2, 100);
  if (p.faith) { p.dev = clamp(p.dev + (has(p, 'vroom') ? 1.5 : has(p, 'twijfel') ? -2 : -0.5) + (p.bless > S.time ? 3 : 0), 0, 100); if (p.dev <= 0 && !p.prophet && chance(0.15)) { p.faith = 0; p.sched = null; life(p, 'verloor het geloof'); } }
  // illness: now and then on its own, often when a fever goes round
  if (!p.sick && S.time > p.imm) { const weak = has(p, 'teer') ? 2.2 : 1, well = doneB(t, 'well') ? 0.6 : 1; if (chance((0.0013 * (t.people.length < 16 ? 0.5 : 1) * (1 - 0.6 * fewOf(p.race)) * (CN === 3 ? hardNow() ? 1.2 + 2.6 * (t.hs || 0) : 1.6 : 1) * (t.cold ? 1.6 : 1) + (t.fever > S.time ? 0.055 : 0)) * weak * well)) p.sick = 1.2 + rnd() * 2.4; }
  if (S.plague && p.sick > 0) near(p.x, p.y, 3, false, q => { if (!q.sick && q.imm < S.time && chance(0.12)) q.sick = 2 + rnd() * 2; });
  if (hardNow() && winterTakes(p, t, age)) return;
  // love that takes too long finds a way
  if (p.love) { const q = S.pById.get(p.love); if (!q || q.love !== p.id || q.spouse) p.love = 0; else if (p.ln && typeof lineHolds === 'function' && lineHolds(p, q)) p.loveT = S.time; else if (S.time - p.loveT > DAY * 5 && !p.trip && !q.trip && !p.army && !q.army && p.town === q.town && p.id < q.id) marry(p, q); else if (S.time - p.loveT > DAY * 14) { p.love = 0; q.love = 0; } }
  if (p.wish && !p.wishT) { if (p.wish === 'gezin' && p.kids.length > 4) granted(p, 'gezin', 'kreeg het grote gezin waar het hart naar uitging'); else if (p.wish === 'huis') { const b = p.home && S.bById.get(p.home); if (b && b.tier > 1) granted(p, 'huis', `ging wonen in een ${bName(b)}`); } else if (p.wish === 'kennis' && p.know + (age - R.adult) * 0.6 > 40) granted(p, 'kennis', 'wist alles wat er te weten viel'); }
  // children
  if (p.preg) { if (S.time >= p.preg && !p.trip) birth(p, t); } else if (!p.male && p.spouse && age >= R.adult + 1 && age < R.life * 0.56) tryChild(p, t, R, age);
}
/* how small a people still is: 1 = a handful, 0 = safe (from about 45 souls on) */
const fewOf = race => clamp((45 - (S.rcount ? S.rcount[race] : 45)) / 15, 0, 1);
function tryChild(p, t, R, age) {
  const h = S.pById.get(p.spouse); if (!h || !h.male || h.army || h.trip || p.trip || p.sick || (h.race !== p.race && chance(0.5))) return;
  const win = R.life * 0.56 - R.adult, food = t.food / Math.max(1, t.eat), rc = S.rcount ? S.rcount[p.race] : 20; let q = 5.4 * R.fert / (win * 4) * (age - R.adult < win * 0.5 ? 1.3 : 0.7);
  // a small people multiplies fast, a large one slowly; a full world comes to rest
  q *= (rc < 30 ? 1.9 : rc < 60 ? 1.5 : rc < 120 ? 1.15 : rc < 300 ? 0.95 : 0.86) * clamp((1.1 - S.people.length / S.cap) / 0.3, 0, 1); q *= food > 4 ? 1.15 : food > 2 ? 1 : food > 0.8 ? 0.55 : 0.1; if (t.beds < t.people.length) q *= 0.6; q *= p.mood > 62 ? 1.1 : p.mood > 40 ? 0.95 : 0.6; if (has(p, 'teer')) q *= 0.7; if (p.kids.length > 6) q *= 0.35; if (t.siege) q *= 0.2; if (t.fert > S.time) q *= 2.2; if (t.ration < 0.7) q *= 0.4; else if (t.ration < 0.9) q *= 0.75; if (longNow()) q *= CN === 3 ? 0.13 : CN === 0 ? 2.6 : 1.6;
  // the first families of a people have a child almost every year, as long as there is something to eat
  const few = fewOf(p.race); if (few > 0 && !t.siege) q = lerp(q, 0.62 * Math.sqrt(R.fert) * (food > 1.4 ? 1 : food > 0.5 ? 0.6 : 0.12) * (t.ration < 0.7 ? 0.5 : 1) * (hardNow() ? 0.5 : 1) * (p.kids.length > 9 ? 0.3 : 1), few);
  if (t.mouths > 3) q *= clamp(1.9 - t.mouths * 0.28, 0.08, 1);        /* and nobody wants more children than there are hands to feed them */
  if (chance(q)) p.preg = S.time + DAY * (2.2 + rnd() * 0.8);
}
function birth(p, t) {
  p.preg = 0; const h = S.pById.get(p.spouse), few = fewOf(p.race), n = chance(0.015 + 0.09 * few) ? 2 : 1, twin = [];
  for (let z = 0; z < n; z++) {
    const race = h && h.race !== p.race && chance(0.5) ? h.race : p.race, c = mkPerson(race, chance(0.505), p.x, p.y, 0, { town: 1, fam: h ? h.fam : p.fam });
    twin.push(c); c.town = 0; joinTown(c, t, true); c.home = p.home; const b = p.home && S.bById.get(p.home); if (b) b.res.push(c.id); c.ma = p.id; c.maN = fullName(p); if (h) { c.pa = h.id; c.paN = fullName(h); h.kids.push({ id: c.id, n: c.name }); } c.gp = [p.ma, p.pa, h ? h.ma : 0, h ? h.pa : 0].filter(Boolean); p.kids.push({ id: c.id, n: c.name });
    c.sk = chance(0.5) || !h ? p.sk % RACES[race].skins.length : h.sk % RACES[race].skins.length; c.ha = chance(0.5) || !h ? p.ha % RACES[race].hairs.length : h.ha % RACES[race].hairs.length; c.faith = p.faith && (!h || !h.faith || p.dev >= h.dev) ? p.faith : h ? h.faith : p.faith; c.dev = c.faith ? 35 : 0;
    if (chance(0.4) && p.tr.length) { const k = pick(p.tr); if (!c.tr.includes(k) && !TCLASH.some(q => (q[0] === k && c.tr.includes(q[1])) || (q[1] === k && c.tr.includes(q[0])))) c.tr.push(k); }
    const w = c.male ? 'zoon' : 'dochter'; life(c, `geboren in ${t.name}`); life(p, `kreeg een ${w}, ${c.name}`); if (h) life(h, `kreeg een ${w}, ${c.name}`); S.born++; t.births++; if (S.rcount) S.rcount[race]++;
    if (typeof lineBaby === 'function') lineBaby(c, p, h, t);
    if (t.people.length < 46 && first('kind' + t.id)) small('hart', `Het eerste kind van ${t.name} is geboren: ${c.name}, ${w} van ${p.name}${h ? ' en ' + h.name : ''}`, p, 1);
    if (p.job === 'vorst' || (h && h.job === 'vorst')) { const r = realmOf(p), v = p.job === 'vorst' ? p : h; if (r && !r.mini) addLog('kroon', `${c.name} is geboren, kind van ${jobName(v)} ${v.name} van ${rN(r)}`, p.x, p.y, 1, c.id); }
  }
  if (n > 1 && twin.length > 1) { life(twin[0], `heeft een ${twin[1].male ? 'tweelingbroer' : 'tweelingzus'}, ${twin[1].name}`); life(twin[1], `heeft een ${twin[0].male ? 'tweelingbroer' : 'tweelingzus'}, ${twin[0].name}`); if (S.people.length < 260 && fresh('tweeling' + t.id, 6)) small('hart', `Tweeling in ${t.name}: ${twin[0].name} en ${twin[1].name}. ${h ? h.name + ' moet er even bij gaan zitten' : 'Twee tegelijk'}`, p, 1); }
  p.sched = null; fx('heart', p.x, p.y); if (chance(few > 0.3 ? 0.0012 : t.people.length < 16 ? 0.004 : doneB(t, 'temple') || t.era > 1 ? 0.008 : 0.013)) { p.hp = 0; die(p, 'het kraambed'); }
}

/* ------------------------------------------------------------------ the end */
const CAUSE = { ouderdom: 'stierf van ouderdom', kou: 'bezweek in de Lange Winter', honger: 'stierf van de honger', ziekte: 'bezweek aan ziekte', strijd: 'sneuvelde in de strijd', dier: 'werd gedood door een wild dier', brand: 'kwam om in de vlammen', bliksem: 'werd door de bliksem getroffen', meteoor: 'verdween onder een vallende ster', 'het kraambed': 'stierf in het kraambed', aardbeving: 'kwam om bij een aardbeving', verdronken: 'verdronk', draak: 'werd verzwolgen door drakenvuur', god: 'werd door de hemel weggenomen', storm: 'werd meegesleurd door de wervelwind' };
function die(p, why, by) {
  if (p.dead) return; p.dead = 1; p.why = why; p.died = S.time; const i = S.people.indexOf(p); if (i >= 0) { S.people[i] = S.people[S.people.length - 1]; S.people.pop(); } S.pById.delete(p.id); S.dead++; S.why[why] = (S.why[why] || 0) + 1;
  if (p.rs >= 0 && G.resv[p.rs] === p.id) G.resv[p.rs] = 0; const t = p.town ? S.tById.get(p.town) : null, age = ageOf(p), title = jobName(p), r = t ? S.rById.get(t.realm) : null; fx(why === 'strijd' ? 'slain' : 'soul', p.x, p.y);
  if (t) { const k = t.people.indexOf(p); if (k >= 0) t.people.splice(k, 1); t.deaths++; if (S.win && hardNow()) { t.winD = (t.winD || 0) + 1; S.win.dead++; } bury(p, t); if (p.id === t.leader) t.leader = 0; if (why === 'ziekte' && t.fever > S.time) t.fdead = (t.fdead || 0) + 1; }
  const b = p.home && S.bById.get(p.home); if (b) { const k = b.res.indexOf(p.id); if (k >= 0) b.res.splice(k, 1); }
  const s = p.spouse && S.pById.get(p.spouse); if (s) { s.spouse = 0; s.grief = S.time + DAY * 2.5; s.sched = null; life(s, `verloor ${p.name}`); } const l = p.love && S.pById.get(p.love); if (l) { l.love = 0; l.grief = S.time + DAY * 2; }
  for (const c of p.kids) { const q = S.pById.get(c.id); if (q) q.grief = S.time + DAY; } for (const id of [p.ma, p.pa]) { const q = id && S.pById.get(id); if (q) { q.grief = S.time + DAY * 1.5; if (age < 20) life(q, `verloor ${p.male ? 'zoon' : 'dochter'} ${p.name}`); } }
  if (p.prophet) { const f = S.fById.get(p.prophet); addLog('ziel', `Profeet ${fullName(p)}${f ? ' van ' + rN(f) : ''} ${CAUSE[why] || 'stierf'} (${Math.floor(age)} jaar)`, p.x, p.y, f && f.byId === p.id && f.n > 30 ? BIG(2.6) : 2); }
  if (r && r.ruler === p.id) { const y = Math.floor((S.time - (r.since || S.time)) / YEAR); if (!r.mini) addLog('ziel', `${cap1(title)} ${fullName(p)}${p.title ? ', bijgenaamd ' + p.title + ',' : ''} van ${rN(r)} ${CAUSE[why] || 'stierf'}${y > 2 ? ` na ${y} jaar aan de macht` : ''}`, p.x, p.y, y > 24 || why === 'strijd' || r.pop > 150 ? BIG(1.6 + y / 25 + r.pop / 250) : 2); r.ruler = 0; succession(r, p); }
  if (typeof onDeath === 'function') onDeath(p);
  if (by) { by.kills = (by.kills || 0) + 1; if (by.kills === 5) { life(by, 'werd bekend als held van het slagveld'); granted(by, 'held', 'werd een held'); } }
}
function bury(p, t) {
  if (!t.cem || isWater(G.terr[t.cem])) { const reg = G.region[t.y * G.W + t.x], i = nearestTile(t.x + (hash2(t.id, 3) < 0.5 ? -9 : 9), t.y + 6, 9, j => !G.bld[j] && !G.feat[j] && !G.road[j] && G.cost[j] && G.cost[j] < 8 && G.region[j] === reg && dist2(j % G.W, (j / G.W) | 0, t.x, t.y) > 40); if (i < 0) return; t.cem = i; }
  const i = nearestTile(t.cem % G.W, (t.cem / G.W) | 0, 7, (j, X, Y) => !G.bld[j] && G.feat[j] !== F.GRAVE && !isTree(G.feat[j]) && !G.road[j] && G.cost[j] && ((X + Y * 2) % 2 === 0)); if (i < 0) return;
  setFeat(i, F.GRAVE, 255); S.graves.set(i, { n: fullName(p), a: Math.floor(ageOf(p)), y: yearNow(), c: CAUSE[p.why] || 'stierf', r: p.race, j: jobName(p), town: t.name, day: dayNow() });
  if (S.graves.size > 420) { const k = S.graves.keys().next().value; S.graves.delete(k); if (G.feat[k] === F.GRAVE) setFeat(k, 0, 0); }
}

/* ------------------------------------------------------------------ small news: what people talk about while the world is still young */
const first = k => fresh('1e' + k, 1e7);
/* one of these at a time; sure = tell it anyway */
function small(k, text, p, sure) { if (!sure && (S.people.length > 70 || S.time < (S.tellT || 0))) return false; S.tellT = S.time + DAY * (0.22 + rnd() * 0.3); addLog(k, text, p.x, p.y, 2, p.id); return true; }
const QUARREL = ['een geleende bijl', 'wie er mag koken', 'de beste slaapplek', 'een omgevallen pan soep', 'wie het hardst werkt', 'een gebroken belofte', 'de laatste plek bij het vuur', 'een grap die niet leuk was'];
/* P = the person, Q = a friend, K = a child, T = the village, ZIJN = his or her, HIJ = he or she. A word and a | in front: only when that is so (TALEWHEN) */
const TALES = [
  ['P heeft de soep laten aanbranden. Niemand durft het te zeggen', 'ster|P heeft vannacht een vallende ster gezien en deed een wens', 'P snijdt een houten paardje voor K', 'P en Q zijn onafscheidelijk geworden', 'water|P valt in het water en lacht er zelf het hardst om', 'warm|K is de hele middag zoek en ligt te slapen onder een struik', 'warm|De kinderen van T bouwen samen een hut', 'P leert Q een liedje van vroeger', 'ster|P kan niet slapen van de uilen', 'bloei|P vindt een plek waar het altijd naar honing ruikt', 'Q wint van P met armworstelen', 'P vertelt bij het vuur een verhaal waar niemand het einde van gelooft',
    'sneeuw|De kinderen van T hebben een sneeuwman gemaakt. Hij draagt de muts van P', 'sneeuw|P glijdt uit op het ijs en neemt Q mee', 'sneeuw|P heeft vannacht de sneeuw voor de deur van Q weggeschept. Q weet niet wie het was', 'sneeuw|Een sneeuwbal van K raakt P precies op de neus', 'sneeuw|P deelt de laatste warme deken met Q',
    'donker|P heeft een lantaarn gemaakt voor K, die bang is in het donker', 'donker|P weet niet meer of het ochtend of avond is, en ontbijt voor de derde keer', 'donker|K is vergeten hoe de zon eruitziet. P tekent hem met een stok in de sneeuw', 'gras|K heeft nog nooit gras gezien en durft er niet op te lopen', 'zon|P zit de hele ochtend met gesloten ogen in de eerste zon', 'zon|P hangt alle dekens van T buiten. Het ruikt naar lente',
    'lang|P heeft een doek voor het raam gehangen. De zon wil maar niet slapen', 'lang|De kinderen van T willen niet naar bed. Het is nog licht, zeggen ze', 'herfst|K springt in een hoop bladeren. Daar lag P net te slapen', 'herfst|P telt de zakken graan in de schuur. Dan nog een keer', 'brood|Heel T ruikt naar vers brood. Dat komt door P', 'brood|P heeft een brood gebakken, zo hard als een steen. Q slijpt er een mes op',
    'kip|De haan van T kraait midden in de nacht. P zoekt de soeppan', 'koe|Een koe is het huis van P binnengelopen en wil er niet meer uit', 'geit|Een geit heeft de hoed van Q opgegeten', 'schaap|K heeft elk schaap van T een naam gegeven', 'water|P heeft de grootste vis ooit gevangen. Niemand was erbij', 'bloei|Er zit al een uur een vlinder op de neus van P, en P durft niet te bewegen', 'bloei|K brengt P een bos bloemen met een bij erin'],
  ['P heeft een lied gemaakt over de eerste avond in T', 'P praat zachtjes met een oude boom', 'bloei|P vlecht bloemen in het haar van Q', 'warm|Een hert laat zich aaien door K', 'ster|P heeft de hele nacht naar de sterren gekeken', 'water|P en Q lopen hand in hand langs het water', 'bloei|P vindt een vogeltje met een gebroken vleugel en neemt het mee', 'K heeft een naam bedacht voor elke boom',
    'sneeuw|P zingt zacht voor de bomen, zodat ze de winter doorkomen', 'sneeuw|P volgt een spoor van kleine pootjes in de sneeuw, en vindt een slapende vos', 'donker|P geeft elke ster een naam. Er zijn er nog veel over', 'zon|Bij de eerste zon dansen P en Q zonder muziek', 'lang|P ligt al drie dagen in het gras te luisteren hoe het groeit', 'herfst|P vangt een vallend blad en bewaart het in een boek', 'brood|P bakt brood met honing en rozenblaadjes. Er is niets van over'],
  ['donker|P vindt een steen die glinstert in het donker en laat hem aan iedereen zien', 'P en Q wedden wie het meeste bier drinkt. Q verliest', 'P is ZIJN hamer kwijt. HIJ zit erop', 'P bromt dat het vroeger beter was. Vroeger was vorige week', 'P kamt ZIJN haar voor het eerst in een maand', 'K vindt een holte in de rots en noemt het een paleis', 'P zingt zo hard dat er stenen naar beneden komen',
    'sneeuw|P zegt dat het diep in de berg altijd even warm is, en wint een weddenschap van Q', 'sneeuw|P heeft het bier laten bevriezen. Q hakt er een stuk af', 'donker|P vindt het eindelijk eens lekker donker', 'lang|P loopt met dichtgeknepen ogen rond. Al dat licht is nergens goed voor', 'zon|P kijkt naar de eerste zon en zegt: het kan slechter', 'brood|P heeft brood gebakken met steengruis erin. Q kauwt nog steeds'],
  ['P en Q houden een wedstrijd boeren laten. P wint', 'P heeft Q een blauw oog geslagen. Ze zijn nu vrienden', 'warm|P slaapt in een modderpoel en noemt het een bad', 'K heeft een zwijn gebeten. Het zwijn is geschrokken', 'P heeft een trommel gemaakt en houdt iedereen wakker', 'ster|P schreeuwt tegen de maan. De maan zegt niets terug', 'Q eet voor de grap een laars op',
    'sneeuw|P eet sneeuw en zegt dat het naar niets smaakt. Dan neemt P nog een hap', 'sneeuw|P rolt K door de sneeuw tot het een bal is', 'donker|P schreeuwt in het donker om te horen wie er terugschreeuwt. Het is Q', 'zon|P gromt tegen de zon, omdat die zo lang weg was', 'lang|P gooit een steen naar de zon. Mis', 'herfst|P danst met een pompoen op het hoofd', 'brood|P proeft voor het eerst brood en vraagt waar het vlees zit'],
  ['P is ZIJN muts kwijt. Hij staat op ZIJN hoofd', 'P heeft een taart gebakken van dennenappels. Q neemt beleefd een tweede stuk', 'bloei|P en Q hebben een wedstrijd slakken gehouden', 'warm|K heeft een kikker onder de deken van P gelegd', 'P heeft een bel aan elke deur gehangen', 'ster|P telt de sterren en is bij driehonderd in slaap gevallen', 'warm|P nodigt een egel uit voor het eten',
    'sneeuw|P heeft een tunnel door de sneeuw gegraven, recht naar de keuken van Q', 'sneeuw|De muts van P is bevroren en staat nu vanzelf overeind', 'donker|P heeft honderd lichtjes in de boom van T gehangen', 'donker|P leest K voor uit een boek met plaatjes van de zon', 'zon|P heeft een feestje gemaakt voor de zon. De zon kwam op tijd', 'lang|P heeft een parasol gemaakt van een paddenstoel', 'brood|P bakt een taart zo hoog dat Q op een ladder moet staan'],
];
const TALEWHEN = {
  ster: () => (S.sky || 0) < 0.6 && S.weather.rain < 0.3, warm: () => CN !== 3 && S.frost < 0.3, water: t => CN !== 3 && S.frost < 0.3 && t.shore.length > 3, bloei: () => CN < 2 && S.frost < 0.1, herfst: () => CN === 2, sneeuw: () => CN === 3 && S.frost > 0.8, donker: () => ageNow() === 'nacht', lang: () => ageNow() === 'dag' && ageYear() > 0.6,
  zon: () => ageNow() === 'dageraad' && ageYear() < 0.8 && !!S.winters && S.winters.length > 0, gras: (t, k) => TALEWHEN.zon() && !!k && !!S.win && k.born > S.win.t, brood: t => t.food > t.eat * 2 && cntB(t, 'field') > 1, kip: t => !!t.stock && t.stock.kip > 1, koe: t => !!t.stock && t.stock.koe > 0, geit: t => !!t.stock && t.stock.geit > 0, schaap: t => !!t.stock && t.stock.schaap > 1,
};
/* now and then on an ordinary day; often in a small world, seldom in a large one, and always about somebody the player follows */
function tale() {
  const N = S.people.length; if (N < 2 || HN < 7 || HN > 21.5) return; const F = S.favs && S.time > (S.favT || 0) ? S.favs.filter(f => !f.died).map(f => S.pById.get(f.id)).filter(p => p && p.town && !p.army && !p.trip && !p.sick) : [], big = N > 60, fav = F.length ? pick(F) : null; if (!fav && S.time < ((big ? S.taleT : S.tellT) || 0)) return;
  let p = fav || S.people[rint(N)], k = null; const t = p.town && S.tById.get(p.town); if (!t || t.siege || S.time < t.alarm) return; if (!isAdult(p)) { if (!fav || ageOf(p) < RACES[p.race].adult * 0.2) return; k = p; p = nearest(k.x, k.y, 30, false, z => z.town === t.id && isAdult(z) && !z.army && !z.trip); if (!p) return; }
  if (p.army || p.trip || p.sick || p.grief > S.time) return; const L = TALES[p.race], n = p.race && chance(0.4) ? rint(L.length) : -1, M = n < 0 ? TALES[0] : L, i = n < 0 ? rint(M.length) : n; if (n < 0 && p.race && i < 12 && !chance(0.4)) return; const key = 'tl' + (n < 0 ? 0 : p.race) + '_' + i, m = /^(?:([a-z]+)\|)?(.*)$/.exec(M[i]); let s = m[2];
  const q = nearest(p.x, p.y, 30, false, z => z !== p && z.town === t.id && isAdult(z) && !z.army && !z.trip); if (!k) k = nearest(t.x, t.y, 40, false, z => z.town === t.id && !isAdult(z) && (m[1] === 'gras' ? S.win && z.born > S.win.t && ageOf(z) > 0.8 : ageOf(z) > RACES[z.race].adult * 0.2)); else if (!/\bK\b/.test(s)) return;
  if (/\bQ\b/.test(s) && !q || /\bK\b/.test(s) && !k || /^De kinderen/.test(s) && t.people.filter(z => !isAdult(z)).length < 3 || m[1] && !TALEWHEN[m[1]](t, k) || !fresh(key, big ? 40 : 25)) return;
  s = s.replace(/\bP\b/g, p.name).replace(/\bQ\b/g, q ? q.name : '').replace(/\bK\b/g, k ? k.name : '').replace(/\bT\b/g, t.name).replace(/ZIJN/g, p.male ? 'zijn' : 'haar').replace(/HIJ/g, p.male ? 'Hij' : 'Zij'); const told = 'werd besproken bij het vuur: ' + (/^(De|Een|Er|Heel|Bij) /.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
  if (big && fav) addLog('boekrol', s, fav.x, fav.y, 1, fav.id); else if (!small('boekrol', s, p, 1)) return; if (fav) S.favT = S.time + DAY * (2.5 + rnd() * 4); if (big && !fav) S.taleT = S.time + DAY * (4 + rnd() * 7); life(fav || p, told);
}
