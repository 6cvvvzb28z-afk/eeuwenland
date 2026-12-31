'use strict';
/* World wonders. Every people can build one, and only one of each stands in a world: the city that begins first gets it. The work takes twenty to forty years,
   so whoever lays the first stone is old, or gone, when it is finished. Every half year the builders get the next part to do; in a Long Winter, in war or without
   stone the work rests. S.wonders[race] = {race, town, b, t0, done, by, given, half, lost}; the building has type 'wonder', 6 x 4 tiles.
   wonderInfo(b) tells the card what to say. If a god or an army destroys it, the city may begin again, twenty-five years later. */
const WONDER = [
  { n: 'Grote Vuurtoren', need: { stone: 250, wood: 90 }, years: 26, at: 'kust', done: 'Het licht is te zien tot aan de horizon', yearly: 'Schippers van ver zoeken het licht van' },
  { n: 'Moederboom', need: { wood: 210, stone: 50 }, years: 38, at: 'bos', done: 'In de hoogste takken branden lantaarns, en iedereen zingt', yearly: 'Verliefde paren van ver klimmen in' },
  { n: 'Berghal', need: { stone: 360, wood: 40 }, years: 34, at: 'berg', done: 'De gouden deuren gaan open, en het smidsvuur zal nooit meer doven', yearly: 'Smeden van alle volken reizen naar' },
  { n: 'Schedelarena', need: { wood: 150, stone: 130 }, years: 20, at: 'vlakte', done: 'De trommels zijn drie dagen lang te horen', yearly: 'Vechtersbazen uit alle windstreken komen naar' },
  { n: 'Sterrenkijker', need: { wood: 140, stone: 110 }, years: 30, at: 'heuvel', done: 'De eerste nacht staat het hele dorp in de rij om door de koperen buis te kijken', yearly: 'Dromers van alle volken willen eens kijken door' },
];
BT.wonder = { n: 'wereldwonder', w: 6, h: 4, cost: { stone: 1 }, work: 1100, solid: 1 };
const wonderOf = b => S.wonders && S.wonders[b.race];
/* where it comes: close to the city, on a spot that suits it. Fields make way, houses, streets and graves do not */
function wonderSite(t) {
  const D = WONDER[t.race], g = G, W = g.W, reg = g.region[t.y * W + t.x], n = RING.upto(RING.R - 1); let best = -1, bs = -1e9;
  for (let k = 40; k < n; k += 2) {
    const X = t.x + RING.dx[k] - 3, Y = t.y + RING.dy[k] - 2; if (X < 3 || Y < 4 || X > W - 10 || Y > g.H - 8) continue; let bad = 0, wall = 0, fields = 0, trees = 0, high = 0, low = 1e9, wet = 0, rock = 0;
    for (let y = -1; y < 6 && !bad; y++) for (let x = -1; x < 7; x++) { const i = (Y + y) * W + X + x, inn = y >= 0 && y < 4 && x >= 0 && x < 6, z = g.bld[i], B = z && S.bById.get(z), tt = g.terr[i]; if (inn) { if (!TERR[tt].build || g.region[i] !== reg || g.pit[i] || g.str[i] > 1 || g.road[i] === 3 || (g.own[i] && g.own[i] !== t.id) || S.graves.has(i) || (B && B.type !== 'field')) { bad = 1; break; } if (B) fields++; if (isTree(g.feat[i])) trees++; high = Math.max(high, g.elev[i]); low = Math.min(low, g.elev[i]); } else if (B && B.type !== 'field' && y > 3) { bad = 1; break; } else if (y > 3 && g.str[i] >= 5) wall++; }
    if (bad || high - low > 26) continue; for (let r = 4; r < 10; r += 2) for (let q = 0; q < 8; q++) { const x = X + 3 + DIR8[q][0] * r, y = Y + 2 + DIR8[q][1] * r; if (!inb(x, y)) continue; const tt = g.terr[y * W + x]; if (tt === T.SHALLOW || tt === T.SEA) wet++; if (tt === T.HILL || tt === T.MOUNTAIN || tt === T.PEAK) rock++; if (isTree(g.feat[y * W + x])) trees += 0.5; }
    const d = Math.sqrt(RING.dx[k] * RING.dx[k] + RING.dy[k] * RING.dy[k]), s = -d * 0.5 - wall * 0.8 - fields * 0.8 - (high - low) * 0.12 + (D.at === 'kust' ? Math.min(6, wet) * 3 : D.at === 'bos' ? Math.min(10, trees) * 1.2 : D.at === 'berg' ? Math.min(6, rock) * 2.6 : D.at === 'heuvel' ? (high - 120) * 0.12 : -trees * 0.3); if (s > bs) { bs = s; best = Y * W + X; }
  } return best;
}
function wonderStart(t) {
  const D = WONDER[t.race], W = G.W, at = wonderSite(t); if (at < 0) return false; const X = at % W, Y = (at / W) | 0, R = realmOf2(t), r = R && S.pById.get(R.ruler), b = addBuilding('wonder', X, Y, t); let sum = 0; for (const k in D.need) sum += D.need[k];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const i = (Y + y) * W + X + x; if (G.str[i] === 1) G.str[i] = 0; } for (let y = 3; y < 7; y++) for (let x = -1; x < 7; x++) { const i = (Y + y) * W + X + x; if (inb(X + x, Y + y) && isTree(G.feat[i])) setFeat(i, 0, 0); }       /* the front stays open, so everybody can see it */ if (t.pl && t.pl.str) { t.pl.str = t.pl.str.filter(i => G.str[i]); t.pl._s = null; }
  b.need = {}; b.tot = sum; b.got = 0; b.work = 1100; (S.wonders || (S.wonders = {}))[t.race] = { race: t.race, town: t.id, tn: t.name, b: b.id, t0: S.time, done: 0, by: r ? titleN(r, R) : '', given: 0, half: 0, lost: 0 }; if (r) life(r, `gaf opdracht voor de ${D.n}`);
  if (t.pl && t.pl.v === 2) { if (typeof wonderCourt === 'function') wonderCourt(t, b); else { const d = (Y + 4) * W + X + 3; if (!(G.str[d] >= 1 && G.str[d] < 5)) { keepLots(t); const w = footWay(t, X, Y, 6, 4); if (w) stampWay(t, w, 2, 1); } } }       /* a forecourt that stays free and an avenue to the square (43_plan.js) */
  wonderShare(t, b, S.wonders[t.race]); addLog('ster', `${t.name} begint aan de ${D.n}. Wie nu jong is, zal hem oud zien worden`, X + 3, Y + 3, BIG(6), r ? r.id : 0); return true;
}
/* the next half year of work */
function wonderShare(t, b, q) { const D = WONDER[b.race], parts = D.years * 2; if (q.given >= parts) return; q.given++; for (const k in D.need) { const n = Math.round(D.need[k] * q.given / parts) - Math.round(D.need[k] * (q.given - 1) / parts); if (n > 0) b.need[k] = (b.need[k] || 0) + n; } b.idle = 0; }
function wonderDay(t) {
  if (!S.wonders) S.wonders = {}; const q = S.wonders[t.race], D = WONDER[t.race];
  if (q && q.town === t.id && !q.lost) {
    const b = S.bById.get(q.b); if (!b) { wonderLost(null, t); return; }
    if (q.done) { if (t.day % 4 === 1) { for (const p of t.people) p.mood = Math.min(100, p.mood + 3); if (fresh('wonder' + t.race, 14)) addLog('ster', `${D.yearly} de ${D.n} van ${t.name}`, b.x + 3, b.y + 3, 1); } return; }
    let left = 0; for (const k in b.need) left += b.need[k]; const busy = left > 0 || b.got / b.tot > b.prog + 0.012; b.idle = busy ? 0 : 1;
    if (!busy && t.day % 2 === 0 && !hardNow() && !t.siege && !t.hunger && t.stone > 24 && t.wood > 24) wonderShare(t, b, q); if (!q.half && b.prog >= 0.5) { q.half = S.time; addLog('ster', `De ${D.n} van ${t.name} is halverwege`, b.x + 3, b.y + 3, 2); } return;
  }
  if (q && !(q.lost && S.time - q.lost > YEAR * 25)) return; if ((t.day + t.id) % 5) return; const R = realmOf2(t);
  if (!R || R.mini || R.cap !== t.id || t.people.length < 140 || t.era < 2 || t.siege || t.hunger || hardNow() || S.wars.some(w => w.a === R.id || w.b === R.id) || (t.nowo || 0) > S.time || t.stone < 50 || t.wood < 40 || !chance(0.16)) return; if (!wonderStart(t)) t.nowo = S.time + YEAR * 8;
}
function wonderDone(b, t, p) {
  const q = wonderOf(b), D = WONDER[b.race], R = realmOf2(t), y = q ? Math.max(1, Math.round((S.time - q.t0) / YEAR)) : 1; b.up = 0; b.done = S.time; b.idle = 0; b.need = {}; t._i = null; if (q) q.done = S.time;
  addLog('ster', `Na ${y} jaar is de ${D.n} van ${t.name} klaar. ${D.done}`, b.x + 3, b.y + 3, BIG(10), p ? p.id : 0); if (p) life(p, `legde de laatste steen van de ${D.n}`); const r = R && S.pById.get(R.ruler); if (r) life(r, `opende de ${D.n}`);
  for (const o of S.towns) if (o.realm === t.realm) { o.feast = dayNow(); for (const z of o.people) z.mood = Math.min(100, z.mood + (o === t ? 25 : 10)); } if (R) R.know *= 1.04; fx('done', b.x + 3, b.y); fx('bless', b.x + 3, b.y + 3, 6);
}
function wonderLost(b, t) { const race = b ? b.race : t.race, q = S.wonders && S.wonders[race]; if (!q || q.lost) return; const D = WONDER[race], was = q.done; q.lost = S.time; for (const z of t ? t.people : []) z.mood = Math.max(5, z.mood - 22); addLog('ruine', was ? `De ${D.n} van ${q.tn} is ${b && b.burnt && G.burn[(b.y + 2) * G.W + b.x + 3] ? 'afgebrand' : 'ingestort'}. Het werk van een heel mensenleven ligt in puin` : `De half gebouwde ${D.n} van ${q.tn} is ingestort`, b ? b.x + 3 : t.x, b ? b.y + 3 : t.y, was ? BIG(9) : BIG(4)); }
/* for the card of the building: {name, since, years, part (0..1), by, done, idle} */
function wonderInfo(b) { const q = wonderOf(b) || {}, D = WONDER[b.race]; return { name: D.n, since: q.t0 ? yearOf(q.t0) : 0, years: Math.max(0, Math.floor(((q.done || S.time) - (q.t0 || S.time)) / YEAR)), part: q.done ? 1 : b.prog, by: q.by || '', done: q.done ? yearOf(q.done) : 0, idle: !!b.idle && hardNow() }; }
const titleN = (p, R) => (R && typeof govTitle === 'function' && p.job === 'vorst' ? cap1(jobName(p)) + ' ' : '') + p.name;
{ const fall = burnDown; burnDown = function (b) { if (b.type !== 'wonder') return fall(b); b.burnt = 1; for (const p of S.people.slice()) if (p.inside === b.id) p.inside = 0; removeBuilding(b, true); for (let k = 0; k < 5; k++) fx('dust', b.x + 1 + k, b.y + 1 + k % 3); }; }
{ const day = townDay; townDay = function (t) { day(t); if (t.people.length && S.tById.get(t.id) === t) wonderDay(t); }; const ready = built; built = function (b, t, p) { return b.type === 'wonder' ? wonderDone(b, t, p) : ready(b, t, p); }; const sad = mourned; mourned = function (t, b) { return b.type === 'wonder' ? wonderLost(b, t) : sad(t, b); }; }
