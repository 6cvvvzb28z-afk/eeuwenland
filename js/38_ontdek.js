'use strict';
/* Discovery (skipper Sietske). A people knows the land it lives on, and whatever its sailors have seen. Every few years a curious captain (a wanderer, a dreamer, somebody with ambition) takes a ship out to look for
   more. The ship sails from shore to shore, the crew goes on land for a few hours, gives the land a name, meets whoever lives there, and comes home with stories and a strange plant. Sometimes it never comes back.

   S.sea.lands: every land with a name: {id, i: a tile on it, n: name, r: the people that named it, by: realm, who: who found it, wid: that person's id, t: when, fx, fy, fl: where the flag was planted and whose it is, pl: what grows there (EXO)}
   realm.lands: the ids of the lands its people have heard of; realm.expS: when somebody will want to go again; realm.wantS: the village that is building a ship for it
   ship.k = 'verkenner' with ship.goal = {reg, t: village of a people nobody ever met, l: land}, ship.saw: the lands she has seen, ship.doom: when the sea takes her (0 = never); ship.st = 'land' while the crew is ashore.
   How far a people can look is seaReach; farther than FINE tiles it is done in large squares (37_verzee.js). */
const LANDMIN = 40, LANDBIG = 4000, LANDHUGE = 60000, FINE = 260;       /* tiles: smaller than LANDMIN is a rock, larger than LANDBIG is no island any more */
/* what grows in strange lands and not at home: [one, many, of what, where it grows, what people say of it]. Ware 20 and up of the trading towns (45_hanze.js) */
const EXO = [
  ['zak', 'zakken', 'cacao', T.JUNGLE, 'bonen waar je chocola van maakt'], ['kist', 'kisten', 'ananas', T.JUNGLE, 'een vrucht met een kroontje'], ['zak', 'zakken', 'koffie', T.SAVANNA, 'bonen waar je niet van kunt slapen'], ['baal', 'balen', 'katoen', T.SAVANNA, 'plukjes wolk die je kunt spinnen'],
  ['zak', 'zakken', 'peper', T.JUNGLE, 'korreltjes die branden op je tong'], ['doos', 'dozen', 'saffraan', T.DESERT, 'gele draadjes die duurder zijn dan goud'], ['mand', 'manden', 'dadels', T.DESERT, 'vruchten zo zoet als honing'], ['kist', 'kisten', 'thee', T.HILL, 'blaadjes voor in heet water'],
  ['zak', 'zakken', 'kaneel', T.SWAMP, 'schors die naar koekjes ruikt'], ['kist', 'kisten', 'aardappels', T.GRASS, 'knollen die onder de grond groeien'], ['mand', 'manden', 'tulpenbollen', T.MEADOW, 'bollen waar een bloem uit komt'], ['mand', 'manden', 'ijsbessen', T.TUNDRA, 'blauwe bessen die rijpen onder de sneeuw'],
];
const LANDNAME = [
  { a: 'Meeuwen Robben Schapen Walvis Storm Duinen Zwanen Klaver Zilver Avond Noorder Schelpen'.split(' '), b: 'oog waard eiland plaat'.split(' '), B: 'land kust'.split(' '), own: ['De Groene Bult', 'De Verre Hoek', 'Lang Gezocht', 'Eindelijk Land', 'Het Goede Zand'] },
  { a: 'Nevel Maan Sterren Zilver Schemer Parel Dauw Avond Fluister'.split(' '), b: 'strand eiland oever wende'.split(' '), B: 'kust verte'.split(' '), own: ['Eiland van de Stilte', 'Waar de Zon Slaapt', 'Het Zingende Zand', 'De Andere Oever'] },
  { a: 'Graniet Hamer Koper Kolen Zout IJzer Donder Mist'.split(' '), b: 'eiland klip rots rif'.split(' '), B: 'land kaap'.split(' '), own: ['Droge Voeten', 'Vaste Grond', 'De Natte Berg', 'Kaap Houvast'] },
  { a: 'Botten Schedel Haaien Tand Bloed Donder Klauw Roet'.split(' '), b: 'eiland rots klif punt'.split(' '), B: 'land kust'.split(' '), own: ['Van Ons', 'Niet Van Jou', 'Goed Vreten', 'De Dikke Rots'] },
  { a: 'Eikel Dopjes Mos Klaver Bessen Egel Wortel Kiezel'.split(' '), b: 'eilandje strandje bultje plekje'.split(' '), B: 'landje kustje'.split(' '), own: ['Droge Sokken', 'Het Groene Kruimeltje', 'Zandtaartje', 'De Drijvende Pannenkoek', 'Nergenshuizen'] },
];
const landZin = n => /^(De|Het) /.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n, landWord = size => size >= LANDHUGE ? 'werelddeel' : size >= LANDBIG ? 'land' : 'eiland', folk = r => RACES[r].many.toLowerCase();
/* c = who finds it, t = the village it is named after or that names it; both may be missing */
function landName(r, size, c, t) {
  const N = LANDNAME[r], big = size >= LANDBIG, used = new Set(seaLands().map(l => l.n)); let s = '';
  for (let z = 0; z < 30; z++) {
    const q = rnd(); s = c && r === RACE_HUMAN && !big && q < 0.28 ? 'Eiland van ' + c.name : t && r === RACE_HUMAN && big && q < 0.4 && !/^Nieuw/.test(t.name) ? 'Nieuw-' + t.name : q > 0.78 && !(big && /iland/.test(s)) ? pick(N.own) : pick(N.a) + pick(big ? N.B : N.b); if (big && /iland/.test(s)) continue;
    if (!used.has(s) && !S.names.has(s)) return s;
  } return s + ' ' + (used.size + 1);
}
/* the named lands. When the coast changes a land can sink; two that grew together keep both names */
let _slV = 0;
function seaLands() {
  const L = seaBook().lands || (S.sea.lands = []); if (_slV !== SEAV) { _slV = SEAV; for (let k = L.length - 1; k >= 0; k--) { const l = L[k]; if (G.region[l.i] > 0) continue; const j = nearestTile(l.i % G.W, (l.i / G.W) | 0, 14, q => G.region[q] > 0 && G.regionSize[G.region[q]] >= LANDMIN); if (j >= 0) l.i = j; else L.splice(k, 1); } } return L;
}
const landIs = reg => seaLands().find(l => G.region[l.i] === reg) || null, townReg = t => G.region[t.y * G.W + t.x], landsOf = R => R.lands || (R.lands = []), livesOn = (R, reg) => S.towns.some(t => t.realm === R.id && townReg(t) === reg);
/* the names of the lands a realm knows, for the interface */
const knownLands = R => seaLands().filter(l => landsOf(R).includes(l.id) || livesOn(R, G.region[l.i])).map(l => l.n);
function learnLand(R, l) { const K = landsOf(R); if (!l || K.includes(l.id)) return false; K.push(l.id); if (K.length > 30) K.shift(); return true; }
/* what grows around tile i that no other land has: a number in EXO */
function plantNear(i) { const X = i % G.W, Y = (i / G.W) | 0, n = {}, used = new Set(seaLands().map(l => l.pl)); for (let k = 0; k < 260; k++) { const x = X + rint(61) - 30, y = Y + rint(61) - 30; if (inb(x, y)) { const t = G.terr[y * G.W + x]; n[t] = (n[t] || 0) + 1; } } let b = 9, bv = -1; EXO.forEach((e, k) => { const v = (n[e[3]] || 0) * (used.has(k) ? 0.3 : 1) * (e[3] === T.GRASS || e[3] === T.MEADOW ? 0.45 : 1) + rnd(); if (v > bv) { bv = v; b = k; } }); return b; }
/* a new name on the map; i = a tile of it */
function nameLand(i, r, R, c, t) {
  const W = G.W, reg = G.region[i], size = G.regionSize[reg], l = { id: S.nid++, i, n: landName(r, size, c, t), r, by: R ? R.id : 0, who: c ? fullName(c) : '', wid: c ? c.id : 0, t: S.time, fx: 0, fy: 0, fl: null, pl: plantNear(i) }; let X = 0, Y = 0, n = 0; for (let q = 0; q < G.N; q += size > LANDHUGE ? 41 : size > LANDBIG ? 11 : 3) if (G.region[q] === reg) { X += q % W; Y += (q / W) | 0; n++; }
  if (n) { const j = nearestTile((X / n) | 0, (Y / n) | 0, 40, q => G.region[q] === reg); if (j >= 0) l.i = j; } seaLands().push(l); if (S.sea.lands.length > 60) S.sea.lands.shift(); return l;
}

/* what lies within reach of harbour h that realm R has never seen: [{j: tile of water off that coast, d: how far, reg, t: a village of a people nobody of R ever met}]. Looks once over the water */
function unknownShores(R, h, far) {
  const S1 = far > FINE || bigWorld() ? farShores(h.i, far) : null; seaFlood(h.i, Math.min(far, bigWorld() ? GATE : FINE)); const g = G, W = g.W, r = g.region, d = SF.d, lim = Math.min(65000, far * 5), n = g.regionSize.length, bj = new Int32Array(n).fill(-1), bd = new Float64Array(n).fill(1e9), o = [], ok = j => r[j] > 0 && g.regionSize[r[j]] >= LANDMIN && g.cost[j] > 0 && g.cost[j] < 20;
  for (let i = W * Math.max(3, SF.y0), e = W * Math.min(g.H - 3, SF.y1 + 1); i < e; i++) { const q = d[i]; if (q >= lim) continue; const x = i % W; if (x < 3 || x > W - 4) continue; for (let k = 0; k < 4; k++) { const j = i + DIR8[k][0] + DIR8[k][1] * W; if (ok(j) && q < bd[r[j]]) { bd[r[j]] = q; bj[r[j]] = i; } } }
  if (S1) for (const [q, o] of S1) if (bj[q] < 0) { bj[q] = o.j; bd[q] = o.d * 5; } const home = new Set(townsOf(R).map(townReg)); for (let q = 1; q < n; q++) { if (bj[q] < 0 || home.has(q)) continue; const l = landIs(q); if (l && landsOf(R).includes(l.id)) continue; o.push({ j: bj[q], d: bd[q] / 5, reg: q, t: 0 }); }
  for (const O of S.realms) { if (O === R || O.mini || !O.alive) continue; const L = relIf(R.id, O.id); if (L && L.known) continue; let b = null; for (const t of townsOf(O)) { const j = nearestTile(t.x, t.y, 13, q => d[q] < lim); if (j >= 0 && (!b || d[j] < b.d * 5)) b = { j, d: d[j] / 5, reg: townReg(t), t: t.id }; } if (b) o.push(b); } return o.filter(q => q.d <= far);
}
/* who wants to know what lies behind the horizon? */
const sailorOk = q => isAdult(q) && !isOld(q) && !q.army && !q.trip && !q.trek && !q.preg && !q.sick && !q.held && !q.foe && !q.foeA && !(q.cn > 0) && !(q.bn > 0) && q.act !== A.SLEEP && !q.prophet && !(KEEPS[q.job] && q.job !== 'soldaat') && q.job !== 'leraar';
function curious(t) {
  let b = null, bv = 0; for (const q of t.people) { if (!sailorOk(q) || !(has(q, 'zwerf') || has(q, 'dromer') || has(q, 'ambitie'))) continue; const v = (has(q, 'zwerf') ? 2 : 0) + (has(q, 'dromer') ? 1.3 : 0) + (has(q, 'ambitie') ? 1.3 : 0) + (has(q, 'dapper') ? 0.6 : 0) + (q.job === 'vis' || q.job === 'handel' ? 0.5 : 0) + (q.wish === 'reis' || q.wish === 'zee' ? 0.8 : 0) - q.kids.length * 0.25 + rnd(); if (v > bv) { bv = v; b = q; } } return b;
}
const seaReach = R => (95 + 75 * R.era) * (bigWorld() ? 1.45 : 1), WONDERLUST = [1, 0.8, 0.55, 0.9, 0.9];
/* the realm fits out an expedition, if there is a ship, a captain and something left to find */
function expedition(R) {
  R.expS = S.time + DAY; if (R.war || R.pop < 24 || pol(R, 'dicht')) { R.expS = S.time + YEAR; return; } let t = null, h = null, b = null, big = null;
  for (const q of townsOf(R)) { const g = harbour(q); if (!g || !g.port || !g.fl || q.siege || S.time < q.alarm || iceAt(g.i)) continue; if (!big || q.people.length > big.people.length) big = q; const s = S.boats.find(z => z.home === q.id && z.k === 'koopman' && z.st === 'ligt' && !z.dry && S.time > z.rest); if (s && (!b || q.people.length > t.people.length)) { t = q; h = g; b = s; } }
  if (!big) { R.expS = S.time + YEAR; return; } if (!b) { R.wantS = big.id; return; } if (R.wantS === t.id) R.wantS = 0; const c = curious(t); if (!c) { R.expS = S.time + YEAR * 0.75; return; }
  const O = unknownShores(R, h, seaReach(R)); { const K = landsOf(R).map(id => seaLands().find(l => l.id === id)).filter(l => l && l.fx && G.region[l.i] > 0); if (K.length && (bigWorld() || !O.length)) { const l = pick(K), j = nearestTile(l.fx, l.fy, 8, i => shipWater(i) && openSea(i)); if (j >= 0) for (const o of unknownShores(R, { i: j }, seaReach(R))) if (!O.some(q => q.reg === o.reg && q.t === o.t)) O.push(o); } }      /* and from an island they know they look on to the next */
  const next = YEAR * (3.5 + rnd() * 5) / WONDERLUST[R.race]; let q = null, s = 0; for (const o of O) s += o.w = 1 / (30 + o.d); let z = rnd() * s; for (const o of O) { z -= o.w; if (z <= 0) { q = o; break; } }
  if (!q) { R.expS = S.time + next; if (!chance(0.3)) return; const W = G.W; for (let k = 0; k < 40 && !q; k++) { const a = rnd() * 6.283, l = seaReach(R) * (0.4 + rnd() * 0.4), x = Math.round(h.i % W + Math.cos(a) * l), y = Math.round(((h.i / W) | 0) + Math.sin(a) * l); if (x > 5 && y > 5 && x < W - 6 && y < G.H - 6 && shipWater(y * W + x)) q = { j: y * W + x, d: l, reg: 0, t: 0 }; } if (!q) return; }       // nothing left to find within reach, but somebody goes to look all the same
  const w = farWay(h.i, q.j); if (!w) return; dropGoal(c); if (!go(c, h.qx, h.qy, 'sail', b.id, 0, 4000)) return; R.expS = S.time + next;
  b.k = 'verkenner'; b.goal = { reg: q.reg, t: q.t, l: 0 }; b.way = w.p; b.st = 'laadt'; b.t0 = S.time; b.t = S.time + HOUR * 5; b.cap = c.id; b.to = 0; b.load = ''; b.amt = 0; b.want = 1 + callCrew(b, t, h, c, 3);
}
/* a merchant again */
const asMerchant = b => { if (b.k === 'verkenner' || b.k === 'kolonist') b.k = 'koopman'; b.goal = null; b.doom = 0; };
function toUnknown(b, t, h) {
  if (!b.way || !wayOk(b.way)) return false; const l = wayLen(b.way), c = S.pById.get(b.cap), R = realmOf2(t); provisions(b, t, l / 280 * 2 + 2.5); course(b, b.way, null); b.saw = b.saw || [];
  const risk = clamp(0.11 - 0.02 * (b.era || 0) + l * 0.00025 - (has(c, 'wijs') ? 0.05 : 0) + (b.r === RACE_GNOME ? 0.03 : b.r === RACE_ELF ? -0.03 : 0), 0.03, 0.22); b.doom = chance(risk) ? S.time + l / SHIPV[b.r] * (0.35 + rnd() * 1.4) : 0;
  life(c, `voer uit met ${inZin(b.n)} om nieuw land te zoeken`); if (R && fresh('uitvaart' + R.id, 9)) addLog('schip', `${fullName(c)} uit ${t.name} vaart met ${inZin(b.n)} de open zee op, op zoek naar nieuw land`, b.x, b.y, 2, c.id); return true;
}
/* is there open sea all around? */
const farOut = b => nearestTile(b.x, b.y, 6, i => !(G.region[i] < 0)) < 0;
/* She never comes back. At home they stand on the jetty for days before they give up hope */
function lostAtSea(b) {
  const B = seaBook(), c = S.pById.get(b.cap), L = B.miss || (B.miss = []), C = b.crew.slice(); L.push({ at: S.time + DAY * (3 + rnd() * 3), n: b.n, t: b.home, c: c ? fullName(c) : '', k: C.length }); if (L.length > 12) L.shift(); B.gone++; B.lost = (B.lost || 0) + 1; b.crew.length = 0; fx('splash', b.x, b.y);
  for (const id of C) { const p = S.pById.get(id); if (p) { p.trip = null; p.inside = 0; die(p, 'zee'); } } dropBoat(b);
}
Object.assign(CAUSE, { zee: 'bleef op zee' });
function missing() {
  const L = S.sea && S.sea.miss; if (!L || !L.length) return; for (let k = L.length - 1; k >= 0; k--) { const m = L[k]; if (S.time < m.at) continue; L.splice(k, 1); const t = S.tById.get(m.t); if (!t) continue; for (const p of t.people) p.mood = Math.max(5, p.mood - 5); const n = m.k - 1;
    addLog('schip', `${opZin(m.n)} uit ${t.name} komt niet meer terug. De zee houdt ${m.c || 'de bemanning'}${m.c && n > 0 ? ` en ${n === 1 ? 'een matroos' : (TELW[n] || n) + ' matrozen'}` : ''}`, t.x, t.y, fresh('vermist', 12) ? BIG(3.6) : 2); }
}

/* ---- on a strange coast ---- */
/* firm ground all along this line? */
function dryLine(x0, y0, x1, y1) { const W = G.W, n = Math.max(1, Math.ceil(dist(x0, y0, x1, y1) * 2)), reg = G.region[(y0 | 0) * W + (x0 | 0)]; for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; if (!inb(x | 0, y | 0)) return false; const i = (y | 0) * W + (x | 0); if (G.region[i] !== reg || !(G.cost[i] > 0) || G.cost[i] >= 20 || G.bld[i] || isTree(G.feat[i])) return false; } return true; }
/* a walk from the beach, a few places long, and back again; -1, n = stand still and look around for n seconds */
function stroll(j) {
  const P = [[j % G.W + 0.5, ((j / G.W) | 0) + 0.5]], w = []; for (let z = 0; z < 24 && P.length < 4; z++) { const [x, y] = P[P.length - 1], X = x + rrange(-6, 6), Y = y + rrange(-5, 5); if (dist2(x, y, X, Y) > 6 && dryLine(x, y, X, Y)) P.push([X, Y]); }
  for (const q of P) w.push(q[0], q[1], -1, 1.5 + rnd() * 4); for (let k = P.length - 2; k >= 0; k--) w.push(P[k][0], P[k][1]); return w;
}
/* ashore, and later on board again: the same as boarding at home, only with a longer way */
function explore(b, id, j) { const p = S.pById.get(id), i = b.crew.indexOf(id); if (!p || i < 0) return; b.crew.splice(i, 1); b.pier.push(id); p.trip.on = 0; p.trip.w = stroll(j).concat(b.x, b.y); p.inside = 0; p.nap = null; p.g = 'zeeland'; p.x = b.x; p.y = b.y; }
function landfall(b) {
  b.st = 'land'; b.go = 0; b.path = null; b.t = S.time + HOUR * (4 + rnd() * 3); const W = G.W, B = seaBook(), R = S.rById.get(b.realm), t = homeTown(b), c = S.pById.get(b.cap) || S.pById.get(b.crew[0]), g = b.goal || (b.goal = { reg: 0, t: 0, l: 0 }); if (c) b.cap = c.id;
  const j = nearestTile(b.x, b.y, 5, q => G.region[q] > 0 && G.regionSize[G.region[q]] >= LANDMIN && G.cost[q] > 0 && G.cost[q] < 20 && !G.bld[q] && !isTree(G.feat[q])); if (!R || !c) return;
  if (j < 0) { life(c, 'voer tot waar niets meer was dan water'); return; } const reg = G.region[j], X = j % W, Y = (j / W) | 0, own = livesOn(R, reg); let l = landIs(reg), fresh1 = false;
  /* the people who live here, those closest to the beach first */
  let T1 = null, td = 80 * 80, any = null; for (const q of S.towns) { if (townReg(q) !== reg || q.realm === R.id) continue; const O = realmOf2(q); if (!O) continue; any = any || q; const d = dist2(q.x, q.y, X, Y), L = relIf(R.id, O.id); if (d < td && !O.mini && !(L && L.known)) { td = d; T1 = q; } }
  if (!l && !own) { const N = any || null, size = G.regionSize[reg]; l = N ? nameLand(N.y * W + N.x, N.race, realmOf2(N), null, N) : nameLand(j, b.r, R, c, t); fresh1 = true; B.found = (B.found || 0) + 1; l.fx = X; l.fy = Y; l.fl = { c: R.color, f: R.flag || 0 }; if (N) { l.who = fullName(c); l.wid = c.id; }
    const who = `${fullName(c)}${t ? ' uit ' + t.name : ''}`; addLog('schip', N ? `${who} ontdekt een ${landWord(size)} waar al ${folk(N.race)} wonen. Zij noemen het ${l.n}` : `${who} ontdekt een onbekend ${landWord(size)} en noemt het ${l.n}`, X, Y, first('ontdekking') ? BIG(8) : size >= LANDHUGE ? BIG(9) : N ? BIG(5) : size >= LANDBIG ? BIG(4.4) : size > 500 ? 3 : 2, c.id); life(c, N ? `ontdekte ${landZin(l.n)}, het land van de ${folk(N.race)}` : `ontdekte ${landZin(l.n)}`); fx('idea', X + 0.5, Y); }
  else if (l && !own && !landsOf(R).includes(l.id)) { life(c, `bereikte ${landZin(l.n)}`); if (fresh('land' + l.id + '_' + R.id, 1e6)) addLog('schip', `${fullName(c)}${t ? ' uit ' + t.name : ''} bereikt ${landZin(l.n)}`, X, Y, 1, c.id); }
  if (l) { g.l = l.id; if (!b.saw.includes(l.id)) b.saw.push(l.id); if (b.saw.length > 8) b.saw.shift(); } R.know += fresh1 ? 3 : 1; granted(c, 'reis', `zag eindelijk een ander land${l ? ': ' + l.n : ''}`);
  /* most of them go ashore; somebody stays with the ship */
  const C = b.crew.slice(), out = C.length > 1 ? C.slice(0, Math.min(4, C.length - 1)) : C; if (!out.includes(b.cap)) out[0] = b.cap; for (const id of out) explore(b, id, j); if (T1) firstMeeting(b, c, R, realmOf2(T1), T1);
}
/* Two peoples see each other for the first time. What comes of it depends on both: how their kinds get along, who the captain is, and how fierce the others are */
function firstMeeting(b, c, R, O, T1) {
  const L = rel(R.id, O.id), B = seaBook(), h = q => has(c, q) ? 1 : 0, k2 = S.pById.get(O.ruler), o = q => k2 && has(k2, q) ? 1 : 0; let v = affinity(R.race, O.race) + 12 * h('charm') + 7 * h('vriend') + 6 * h('vrede') - 16 * h('wreed') - 9 * h('drift') + 8 * o('charm') + 6 * o('vriend') + 8 * o('vrede') - 14 * o('wreed') - 8 * o('drift') - O.aggro * 22 - R.aggro * 9 + (rnd() * 30 - 9);
  L.known = 1; L.since = S.time; L.v = clamp(v * 0.7, -42, 42); B.met = (B.met || 0) + 1; const imp = first('ontmoeting') ? BIG(6) : 2; R.know += 2; O.know += 2; learnLand(O, landIs(townReg(homeTown(b) || T1)));
  if (v > 8) { addMod(R.id, O.id, 'gastvrij onthaal', 13); const m = cargoFor(T1, homeTown(b) || T1), k = m ? m[0] : 'food', n = Math.min(10, Math.floor(T1[k] * 0.12)); if (n > 1) { T1[k] -= n; b.load = k; b.amt = n; } for (const id of b.pier) { const p = S.pById.get(id); if (p) { p.mood = Math.min(100, p.mood + 10); p.sat = 100; } } b.t += HOUR * 3; life(c, `at en danste op het strand met de ${folk(O.race)} van ${T1.name}`); addLog('hand', `${RN(R)} en ${rN(O)} ontmoeten elkaar voor het eerst. Bij ${T1.name} wordt samen gegeten en gelachen`, T1.x, T1.y, imp, c.id); }
  else if (v > -20) { life(c, `stond als eerste tegenover de ${folk(O.race)} van ${T1.name}`); addLog('hand', `${RN(R)} en ${rN(O)} ontmoeten elkaar voor het eerst. Niemand verstaat de ander, en iedereen kijkt een beetje raar`, T1.x, T1.y, imp, c.id); }
  else {
    addMod(R.id, O.id, 'bloed op het strand', -17, 0.985); b.t = S.time + 2; B.fought = (B.fought || 0) + 1; let dead = 0; for (const id of b.pier.slice()) { const p = S.pById.get(id); if (!p) continue; p.trip.w = [b.x, b.y]; if (!chance(0.5)) continue; p.hp -= 6 + rnd() * 16; fx('hit', p.x, p.y); if (p.hp <= 0 || chance(0.12)) { dead++; const i = b.pier.indexOf(id); if (i >= 0) b.pier.splice(i, 1); p.trip = null; p.inside = 0; die(p, 'strijd'); } }
    if (S.pById.has(c.id)) life(c, `vluchtte voor de ${folk(O.race)} van ${T1.name}`); addLog('zwaard', `De eerste ontmoeting tussen ${rN(R)} en ${rN(O)} loopt uit op een gevecht op het strand van ${T1.name}${dead ? `. ${dead === 1 ? 'Een zeeman blijft' : cap1(TELW[dead] || '' + dead) + ' zeelui blijven'} dood achter` : ''}`, T1.x, T1.y, imp, S.pById.has(c.id) ? c.id : 0);
  }
}
/* time to go: whoever is still looking around is called back */
function weigh(b) {
  if (b.pier.length) { if (S.time > b.t + 25) for (const id of b.pier.slice()) { const p = S.pById.get(id); if (!p) { b.pier.splice(b.pier.indexOf(id), 1); continue; } if (p.held || !p.trip || p.trip.boat !== b.id) { b.pier.splice(b.pier.indexOf(id), 1); continue; } if (p.trip.w && p.trip.w.length > 2) p.trip.w = [b.x, b.y]; else if (S.time > b.t + 60) { b.pier.splice(b.pier.indexOf(id), 1); p.trip.on = 1; b.crew.push(id); } } return; }
  if (!b.crew.length) return ghost(b); if (!seaSafe() && S.time < b.t + DAY) return; if (!S.pById.has(b.cap)) b.cap = b.crew[0]; sailHome(b);
}
/* back home: now everybody hears about it */
function homeAgain(b, t) {
  const R = realmOf2(t), g = b.goal || {}, l = g.l ? seaLands().find(q => q.id === g.l) : null, c = S.pById.get(b.cap); if (R) { R.know += 3 + R.era * 3; if (l && learnLand(R, l)) { for (const id of b.crew) { const p = S.pById.get(id); if (p && p !== c) life(p, `zag ${landZin(l.n)} met eigen ogen`); } for (const p of t.people) p.mood = Math.min(100, p.mood + 3); addLog('schip', `${opZin(b.n)} is terug in ${t.name}. De bemanning vertelt over ${landZin(l.n)}`, b.x, b.y, 2, c ? c.id : 0); const e = EXO[l.pl]; if (e) { if (typeof luxAdd === 'function') luxAdd(t, 20 + l.pl, 7); if (fresh('plant' + l.pl + '_' + R.id, 1e6)) addLog('plant', `Op de kade van ${t.name} ruikt iedereen aan ${e[2]}: ${e[4]}`, b.x, b.y, 2, c ? c.id : 0); } }
    else if (!l && fresh('leegterug' + R.id, 12)) addLog('schip', `${opZin(b.n)} is terug in ${t.name}. Ze zagen alleen water`, b.x, b.y, 1, c ? c.id : 0); } if (c) c.mood = Math.min(100, c.mood + 12); asMerchant(b);
}
/* captains who meet in a harbour tell each other where they have been */
function swapTales(A1, B1) { if (!A1 || !B1 || A1 === B1 || !chance(0.3)) return; for (const [x, y] of [[A1, B1], [B1, A1]]) { const n = landsOf(x).filter(id => !landsOf(y).includes(id)); if (n.length) learnLand(y, seaLands().find(l => l.id === pick(n))); } }
/* now and then, in the morning: does any realm want to go? And does the god's own island have its name yet? */
function seaMinds() {
  missing(); if (HN < 7 || HN > 11.5 || !seaSafe() || CN > 2 || hardNow()) return; for (const R of S.realms) { if (R.mini || !R.alive) continue; if (R.expS === undefined) R.expS = Math.max(S.time, R.founded) + YEAR * (3 + (R.id * 7 % 10) * 0.6) / WONDERLUST[R.race]; if (S.time > R.expS) { expedition(R); break; } }
}

/* ---- hooks ---- */
{ const f = boatStep; boatStep = function (b, dt) { if (b.k === 'verkenner' && !b.sink && !b.hid) { if (b.st === 'vaart' && b.doom && S.time > b.doom && farOut(b)) return lostAtSea(b); if (b.st === 'land') { if (b.v !== SEAV) coastCheck(b); if (b.gone) return; if (S.time >= b.t) weigh(b); if (!b.gone) crewAlong(b); return; } } f(b, dt); }; }
let _seaM = -1e9; { const f = seaTick; seaTick = function (dt) { f(dt); if (S.time > _seaM || S.time < _seaM - 9) { _seaM = S.time + 3; seaMinds(); } }; }
Object.assign(DOING, { zeezoek: ['loopt over de steiger', 'zoekt onbekend land'], zeekol: ['loopt over de steiger', 'vaart naar een nieuw thuis'], zeeland: ['verkent een vreemde kust', 'kijkt rond op een vreemde kust'] });
{ const f = boatLine; boatLine = function (b) { if (b.st === 'land') { const l = b.goal && b.goal.l && seaLands().find(q => q.id === b.goal.l); return l ? `Verkent ${landZin(l.n)}` : 'Verkent een vreemde kust'; } return f(b); }; }
SEA_TELL.push(
  [/^(.+) ontdekt een onbekend (eiland|land|werelddeel) en noemt het (.+)$/, 'ontdekking', 4.6, m => ({ one: [m[1], 'ontdekte', `een onbekend ${m[2]} en noemde het ${landZin(m[3])}`] })],
  [/^(.+) ontdekt een (eiland|land|werelddeel) waar al (.+) wonen\. Zij noemen het (.+)$/, 'ontdekking', 5, m => ({ one: [m[1], 'ontdekte', `een ${m[2]} waar al ${m[3]} woonden. Zij noemden het ${landZin(m[4])}`] })],
  [/^(.+) vaart met (.+) de open zee op, op zoek naar nieuw land$/, 'uitvaart', 2.2, m => ({ one: [m[1], 'voer', `met ${m[2]} de open zee op, op zoek naar nieuw land`] })],
  [/^(.+) uit (.+) komt niet meer terug\. De zee houdt (.+)$/, 'vermist', 3.4, m => ({ one: [`${inZin(m[1])} uit ${m[2]}`, 'kwam', `nooit meer terug. De zee hield ${m[3]}`] })],
  [/^(.+) is terug in (.+)\. De bemanning vertelt over (.+)$/, 'terug', 2, m => ({ one: [inZin(m[1]), 'kwam', `terug in ${m[2]}, met verhalen over ${m[3]}`] })],
  [/^(.+) en (.+) ontmoeten elkaar voor het eerst\. Bij (.+) wordt samen gegeten en gelachen$/, 'ontmoeting', 4.4, m => ({ one: [`${m[1]} en ${m[2]}`, 'ontmoetten', `elkaar voor het eerst. Bij ${m[3]} werd samen gegeten en gelachen`] })],
  [/^(.+) en (.+) ontmoeten elkaar voor het eerst\. Niemand verstaat de ander, en iedereen kijkt een beetje raar$/, 'ontmoeting', 4, m => ({ one: [`${m[1]} en ${m[2]}`, 'ontmoetten', 'elkaar voor het eerst. Niemand verstond de ander'] })],
  [/^De eerste ontmoeting tussen (.+) en (.+) loopt uit op een gevecht op het strand van (.+?)(?:\. (.+))?$/, 'ontmoeting', 4.6, m => ({ one: [`de eerste ontmoeting tussen ${m[1]} en ${m[2]}`, 'liep', `uit op een gevecht op het strand van ${m[3]}`] })],
);
