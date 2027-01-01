'use strict';
/* Trading cities and their league.
   Every town makes something of its own (cloth, silk, jewels, furs, toys, ...) out of what its craftsmen have in store (t.wares), and its neighbours make something else. So there is always a reason to go:
   ships and traders bring it to a town that has none of it yet and take home what they lack themselves. What came from far away is kept in t.lux = { number of the kind: amount } and is used up slowly;
   many kinds together (t.lx) make people content.
   t.hd = how much trade there was lately (halves in about six years). A town with much of it becomes a trading city (t.hstad = since when): more ships of its own, a second basin (step 4 in 43_haven.js),
   a lighthouse, and houses of foreign merchants (building 'kantoor', b.race = their people) in which people from over the sea really live: sailors who stayed behind.
   t.gast = { people: the town their merchants came from last }.
   S.bond = the league of trading towns: { n: name, t0, m: [town ids], ban: { realm: until }, at: town of the last feast, feest: its day, last: when somebody joined, hulp: { town: day } }. Its towns trade with
   each other whatever their kings do, bring bread over the sea to a member under siege, and shut their harbours to the realm that did it. The pictures are in 67_hanze.js. */
Object.assign(BT, { kantoor: { n: 'handelshuis', w: 2, h: 2, cost: { wood: 18, stone: 14 }, work: 36, solid: 1 }, waag: { n: 'waag', w: 3, h: 2, cost: { wood: 20, stone: 14 }, work: 34, solid: 1 } });
Object.assign(HARDB, { kantoor: 1.2, waag: 0.4 }); Object.assign(STAYS, { waag: 1, kantoor: 1 }); inRow.kantoor = 1; RES.wares = 'handelswaar';
/* what the craftsmen of a people make for others: [one, many, of what]. Which of the four a town makes hangs on the town */
const WAAR = [
  [['baal', 'balen', 'laken'], ['kist', 'kisten', 'glaswerk'], ['vat', 'vaten', 'bier'], ['mand', 'manden', 'kaas']],
  [['rol', 'rollen', 'zijde'], ['kruik', 'kruiken', 'elfenwijn'], ['kist', 'kisten', 'harpen'], ['pot', 'potten', 'honing']],
  [['kist', 'kisten', 'sieraden'], ['kist', 'kisten', 'klokken'], ['kist', 'kisten', 'messen'], ['zak', 'zakken', 'zout']],
  [['bundel', 'bundels', 'bont'], ['kist', 'kisten', 'trommels'], ['ton', 'tonnen', 'rookvlees'], ['bundel', 'bundels', 'laarzen']],
  [['kist', 'kisten', 'speelgoed'], ['pot', 'potten', 'jam'], ['doos', 'dozen', 'hoeden'], ['kist', 'kisten', 'zwammenthee']],
];
if (typeof EXO !== 'undefined') for (let k = 0; k < EXO.length; k += 4) WAAR.push(EXO.slice(k, k + 4));      /* ware 20 and up: what grows in colonies over the sea (38_ontdek.js); town.wx = the ware of a colony */
const waarOf = t => t.wx >= 20 ? t.wx : t.race * 4 + (hash2(t.id, 77) * 4 | 0), waarT = c => WAAR[(c / 4) | 0][c % 4];
/* what lies in the hold of ship b (for holdOf in 37_sea.js): b.lc = the kind, when it is not the ware of her own town */
function waarIn(b) { if (b.load !== 'wares') return null; const t = S.tById.get(b.home); return waarT(b.lc >= 0 ? b.lc : t ? waarOf(t) : b.r * 4); }
const luxHas = (t, c) => t.lux && t.lux[c] || 0, luxWant = t => 5 + t.people.length * 0.16;
function luxAdd(t, c, n) { if (!(n > 0)) return; if (c === waarOf(t)) t.wares = Math.min(20 + t.people.length, (t.wares || 0) + n); else (t.lux || (t.lux = {}))[c] = Math.min(luxWant(t) * 2, luxHas(t, c) + n); }
/* how gladly town o would have the ware of town t: 0 .. 0.6 */
function waarWens(t, o) { const c = waarOf(t); if ((t.wares || 0) < 14 || c === waarOf(o)) return 0; const w = luxWant(o), h = luxHas(o, c); return h > w * 0.8 ? 0 : (0.16 + 0.3 * (1 - h / w)) * (o.hstad ? 1.35 : 1); }

/* ------------------------------------------------------------------ a deal
   Somebody of town a has brought n of its ware to town b. He takes home what a has least of: the ware of b, in a trading city also what came there from elsewhere; else an ordinary good or a little gold.
   Gives back [load, number of the kind or -1, amount] */
function waarDeal(p, a, b, n, max) {
  const L = a.realm !== b.realm ? rel(a.realm, b.realm) : null, A1 = S.rById.get(a.realm), B1 = S.rById.get(b.realm); luxAdd(b, waarOf(a), n); a.trades++; b.trades++; S.trades = (S.trades || 0) + 1; learnBy(p, 0.04); fx('coin', p.x, p.y); carryFever(a, b); guests(a, b);
  if (L && A1 && B1) { L.trade = Math.min(14, L.trade + 1.1 * (gov(A1, 'trade') + gov(B1, 'trade')) / 2 * (pol(A1, 'handel') || pol(B1, 'handel') ? 1.5 : 1)); L.trades++; if (L.trades === 1) addLog('munt', `Eerste handel tussen ${rN(A1)} en ${rN(B1)}: ${waarT(waarOf(a))[2]} uit ${a.name}`, b.x, b.y, 2, p.id); const m = Math.max(A1.know, B1.know); A1.know += (m - A1.know) * 0.012; B1.know += (m - B1.know) * 0.012; }
  if (p.faith) near(p.x, p.y, 4, false, q => { if (q.town === b.id) sway(q, p.faith, 0.04); }); const q = nearest(p.x, p.y, 4, false, z => z.town === b.id && !z.inside); if (q) bond(p, q, 1); if (b.hstad) b.gold = Math.min(b.cap, b.gold + 1);
  let k = -1, bs = 0.05; const own = waarOf(b), look = (c, have) => { const v = (1 - luxHas(a, c) / luxWant(a)) * Math.min(1, have / 12); if (have > 2 && v > bs) { bs = v; k = c; } }; look(own, (b.wares || 0) - 6); if (b.hstad) for (const c in b.lux) if (+c !== waarOf(a)) look(+c, b.lux[c] - 3);
  if (k >= 0) { const have = k === own ? b.wares - 6 : b.lux[k] - 3, m = Math.floor(Math.min(max, have * 0.5)); if (m > 1) { if (k === own) b.wares -= m; else b.lux[k] -= m; return ['wares', k, m]; } }
  const r = plainCargo(b, a); if (r) { const m = Math.floor(Math.min(max, spare(b, r[0]) * 0.35)); if (m > 3) { b[r[0]] -= m; return [r[0], -1, m]; } } const g = Math.min(3, Math.floor(b.gold * 0.15)); if (g > 0) { b.gold -= g; return ['gold', -1, g]; } return ['', -1, 0];
}
/* merchants of a strange people have been seen in a trading city: from now on they may have a house there */
function guests(a, b) { if (a.race === b.race) return; if (b.hstad) (b.gast || (b.gast = {}))[a.race] = a.id; if (a.hstad) (a.gast || (a.gast = {}))[b.race] = b.id; }

/* ---- over the sea */
const plainCargo = cargoFor;
cargoFor = function (t, o) { if (o.siege) return inBond(t, o) && spare(t, 'food') > 12 ? ['food', 0.9] : plainCargo(t, o); const r = plainCargo(t, o), v = waarWens(t, o); return v && (!r || v > r[1]) ? ['wares', v] : r; };
{ const f = tradeAtQuay; tradeAtQuay = function (b, t, o) {
  const c = S.pById.get(b.cap) || S.pById.get(b.crew[0]); if (!c) return; const own = b.load === 'wares' && !(b.lc >= 0);
  if (o.siege) { if (inBond(t, o) && b.load === 'food') { give(o, 'food', b.amt); b.load = ''; b.amt = 0; b.got++; seaBook().deals++; const B = S.bond; if (!(B.hulp[o.id] > DN - 12)) { B.hulp[o.id] = DN; addLog('schip', `${opZin(b.n)} uit ${t.name} breekt door naar ${o.name} met een ruim vol brood`, b.x, b.y, 2, c.id); life(c, `bracht brood naar het belegerde ${o.name}`); } } else f(b, t, o); return; }
  if (!own) { f(b, t, o); if (b.load === 'wares') b.lc = waarOf(o); guests(t, o); }
  else { seaBook().deals++; b.got++; if (!seaOpen(t, o)) return; const r = waarDeal(c, t, o, b.amt, holdMax(b)); b.load = r[0]; b.lc = r[1]; b.amt = r[2]; granted(c, 'reis', `zag eindelijk een ander dorp: ${o.name}`); if (chance(0.12)) life(c, `voer met ${inZin(b.n)} naar ${o.name}`); }
  stayBehind(b, t, o);
}; }
{ const f = unloaded; unloaded = function (b) { if (b.back) { if (b.load === 'wares') { const t = S.tById.get(b.alt) || homeTown(b); if (t) luxAdd(t, b.lc >= 0 ? b.lc : waarOf(t), b.amt); b.load = ''; b.amt = 0; } b.lc = -1; } f(b); }; }
/* ---- over land */
function waarTocht(p, t) {
  if (!t.partners.length || (t.wares || 0) < 14 || HN > 15.5 || hardNow() && chance(0.65)) return false; let o = null, bs = 0.12;
  for (const q of t.partners) { if (q.sea) continue; const z = S.tById.get(q.id), v = z && !z.siege ? waarWens(t, z) - q.d * 0.0015 + rnd() * 0.1 : 0; if (v > bs) { bs = v; o = z; } }
  if (!o) return false; const n = Math.floor(Math.min(14, (t.wares - 4) * 0.4)); t.wares -= n; if (startTrip(p, 'trade', o, { good: 'wares', n: 1, amt: n })) return true; t.wares += n; return false;
}
{ const f = wTrade; wTrade = function (p, t) { return t.hv || chance(0.4) ? f(p, t) || waarTocht(p, t) : waarTocht(p, t) || f(p, t); }; }
{ const f = tradeArrive; tradeArrive = function (p) { const k = p.trip, a = S.tById.get(k.from), b = S.tById.get(k.to); if (k.good !== 'wares') { f(p); if (a && b) guests(a, b); return; } k.back = 1; if (!a || !b) return; const r = waarDeal(p, a, b, k.amt || 1, 14); k.good2 = r[0]; k.lc = r[1]; k.n2 = r[2]; }; }
{ const f = tripDone; tripDone = function (p) { const k = p.trip, a = k && S.tById.get(k.from); if (a && k.good2 === 'wares') { luxAdd(a, k.lc, k.n2); k.n2 = 0; } f(p); }; }

/* ------------------------------------------------------------------ a trading city */
const moreShips = t => (t.hstad ? 2 : 0) + (bondOf(t) ? 1 : 0);
/* may this town be one? At a real harbour, or where many roads meet; and not next to another */
function handelFit(t) {
  const pop = t.people.length; if (pop < 80 || (t.era || 0) < 1 || t.siege || t.hunger > 1) return false; const sea = t.hv && t.hv.st > 1; if (t.hd < (sea ? 24 : 40) || !sea && t.partners.length < 4 || S.time - (S.hstadT || -1e9) < YEAR * 3) return false;
  let n = 0; for (const o of S.towns) if (o.hstad) { n++; if (dist2(o.x, o.y, t.x, t.y) < 2000) return false; } return n < 1 + S.towns.length / 6;
}
function handelDay(t) {
  if (S.bondD !== DN) { S.bondD = DN; bondDay(); } const pop = t.people.length, tr = t.trades || 0; t.hd = (t.hd || 0) * 0.9715 + (t.tr0 === undefined ? 0 : tr - t.tr0); t.tr0 = tr;
  if (t.lux) { let v = 0; const use = 0.3 + pop * 0.02; for (const c in t.lux) { t.lux[c] -= use; if (t.lux[c] <= 0) delete t.lux[c]; else if (t.lux[c] > 1) v++; } t.lx = v; if (v) { const m = Math.min(1.4, v * 0.22); for (const p of t.people) p.mood = Math.min(100, p.mood + m); t.loyal = Math.min(100, t.loyal + Math.min(0.3, v * 0.04)); } }
  if ((t.day + t.id) % 4 !== 1) return;
  if (!t.hstad) { if (!handelFit(t)) return; t.hstad = S.hstadT = S.time; t.gast = {}; if (t.hv && t.hv.st > 2) t.hv.vt = 1; t.feast = Math.max(t.feast || 0, DN); addLog('munt', t.hv ? `${t.name} is een handelsstad geworden. Schepen uit alle streken leggen er aan` : `${t.name} is een handelsstad geworden. Alle wegen komen er samen op de markt`, t.x, t.y, BIG(4)); return; }
  if (t.hv && t.hv.st > 2) t.hv.vt = 1; if (pop < 45 || t.hd < 3) { if ((t.hoff = (t.hoff || 0) + 1) > 10) { t.hstad = 0; t.hoff = 0; addLog('munt', `Het wordt stil op de markt van ${t.name}. De kooplieden gaan voortaan ergens anders heen`, t.x, t.y, 2); } return; } t.hoff = 0;
  if (t.siege || t.hunger > 1 || hardNow() || t.wood < 40 || t.stone < 40) return;
  if (t.hv && t.hv.st > 2 && !t.hv2 && !t.hv.w && pop >= 120 && S.time - t.hstad > YEAR * 2 && !(t.hv2no > S.time) && !worksOf(t).length && !(t.hv.bl && t.hv.bl.length)) { if (!havenStart(t, 4)) t.hv2no = S.time + YEAR * 8; return; }
  if (!t.blds.some(b => b.type === 'kantoor' && b.prog < 1) && !(t.hv2 && (t.hv2.st < 3 || t.hv2.bl.some(q => q[0] === 'kantoor')))) { const r = guestRace(t); if (r >= 0) { const b = startB(t, 'kantoor'); if (b) kantoorOf(t, b, r); } }
}
{ const f = townDay; townDay = function (t) { f(t); if (S.tById.get(t.id) === t && t.people.length) handelDay(t); }; }
/* a people whose merchants come here and that has no house here yet, or -1. At most four houses */
function guestRace(t) { const K = t.blds.filter(b => b.type === 'kantoor'); if (K.length > 3 || !t.gast) return -1; const L = Object.keys(t.gast).map(Number).filter(r => r !== t.race && S.tById.has(t.gast[r]) && !K.some(b => b.race === r)); return L.length ? L[(hash2(t.id, DN) * L.length) | 0] : -1; }
function kantoorOf(t, b, r) { b.race = r; b.van = t.gast[r]; const o = S.tById.get(b.van); addLog('huis', `Kooplieden uit ${o ? o.name : 'den vreemde'} bouwen een eigen handelshuis in ${t.name}`, b.x + 1, b.y + 1, 2); }
/* the row of houses on the second quay: no second harbour master, but merchants and the weigh house */
function quayRow2(t, L) { let n = 0; return L.map(q => q[0] === 'port' ? ['kantoor', q[1], q[2], q[3]] : q[0] === 'vismarkt' ? ['waag', q[1], q[2], q[3]] : q[0] === 'pakhuis' && q[3] === 2 && n++ < 2 ? ['kantoor', q[1], q[2], q[3]] : q); }
{ const f = quayBuild; quayBuild = function (t, q) { const k = q[0] === 'kantoor' ? guestRace(t) : -1; if (q[0] === 'kantoor' && k < 0) { const was = q; q = ['pakhuis', q[1], q[2], q[3]]; for (const h of havens(t)) for (const z of h.bq || []) if (z[0] === was[0] && z[1] === was[1] && z[2] === was[2]) z[0] = 'pakhuis'; } const b = f(t, q); if (b && k >= 0 && b.type === 'kantoor' && !b.van) kantoorOf(t, b, k); return b; }; }
/* the houses of the merchants are for their own people, up to six in each; the rest of the town is looked after as always */
const kantoorVol = b => b.res.length >= 6;
{ const f = assignHomes; assignHomes = function (t) {
  if (t.hstad || t.gast) for (const b of t.blds) if (b.type === 'kantoor' && b.prog >= 1) { b.res = (b.res || []).filter(id => { const p = S.pById.get(id); return p && p.town === t.id && p.home === b.id; }); for (const p of t.people) if (p.race === b.race && p.home !== b.id && !kantoorVol(b)) moveIn(p, b); }
  f(t);
}; }
function moveIn(p, b) { const o = p.home && S.bById.get(p.home); if (o && o.res) { const k = o.res.indexOf(p.id); if (k >= 0) o.res.splice(k, 1); } p.home = b.id; b.res.push(p.id); }
{ const f = planJobs; planJobs = function (t) { f(t); if (t.gast) for (const p of t.people) if (p.race !== t.race && p.home && isAdult(p) && !p.army && p.job !== 'vorst' && p.job !== 'leider' && p.job !== 'oud' && !p.prophet) { const b = S.bById.get(p.home); if (b && b.type === 'kantoor') p.job = 'handel'; } }; }
/* a sailor without a family of his own falls in love with the city, or with the business, and does not sail home */
function stayBehind(b, t, o) {
  if (!o.hstad || t.race === o.race || b.crew.length < 2 || o.siege || !chance(0.3)) return; const K = o.blds.find(q => q.type === 'kantoor' && q.race === t.race && q.prog >= 1 && !kantoorVol(q)), h = K && harbour(o); if (!h || t.people.length < 20) return;
  const p = b.crew.map(id => S.pById.get(id)).find(p => p && p.id !== b.cap && p.race === t.race && isAdult(p) && !isOld(p) && !p.spouse && !p.kids.length && !p.prophet); if (!p) return;
  b.crew.splice(b.crew.indexOf(p.id), 1); const s = shipSide(h, b); p.x = s[0] + 0.5; p.y = s[1] + 0.5; setFree(p); joinTown(p, o, true); moveIn(p, K); p.job = 'handel'; life(p, `bleef in ${o.name} wonen, in het handelshuis van ${WAARVOLK[t.race]}`);
  if (first('gast' + K.id)) addLog('huis', `${p.name} uit ${t.name} vaart niet meer naar huis, maar blijft als koopman in ${o.name}`, K.x + 1, K.y + 2, 1, p.id);
}
const WAARVOLK = ['de mensen', 'de elfen', 'de dwergen', 'de orks', 'de kabouters'];

/* ------------------------------------------------------------------ the second harbour, seen from a ship
   t.hv2.via = the points from the water at the first quay to the middle of the second basin; looked up again whenever the coast has changed (this floods the water, so never inside another search) */
function hv2Way(t) {
  const q = t.hv2, h = q && q.st > 2 && harbour(t); if (!h || q.viaV === SEAV || SF.t > S.time - 0.5 && SF.t <= S.time) return; const [X, Y, X1, Y1] = q.b, c = ((Y + Y1) >> 1) * G.W + ((X + X1) >> 1); q.viaV = SEAV; q.via = null; if (!shipWater(c)) return;
  seaFlood(h.i, 120); const T1 = seaTrace(c); if (T1) q.via = seaPull(T1); h.bv = 0;
}
/* places for ships that need more than one straight line from the quay: the second basin first, then the roads outside the breakwater */
function ligFar(t, h) {
  const o = [], q = t.hv2, W = G.W, hv = t.hv; if (q && q.st > 2 && q.via && q.viaV === SEAV) { const cx = q.via[q.via.length - 2], cy = q.via[q.via.length - 1]; for (const e of q.lig.concat(ligMid(q))) if (shipWater((e[1] | 0) * W + (e[0] | 0)) && seaClear(cx, cy, e[0], e[1], 0)) o.push([e[0], e[1], q.via]); }
  if (!t.hstad || !hv.gap) return o; const [ox, oy] = WAYOUT[hv.dir], gx = hv.gap[0] + 0.5 + ox * 3, gy = hv.gap[1] + 0.5 + oy * 3, x0 = h.i % W + 0.5, y0 = ((h.i / W) | 0) + 0.5, mx = hv.gap[0] + 0.5 - ox * 1.6, my = hv.gap[1] + 0.5 - oy * 1.6; if (!seaClear(x0, y0, mx, my, 0) || !seaClear(mx, my, gx, gy, 0)) return o; const via = [mx, my, gx, gy], n = RING.upto(13); let m = 0;
  for (let k = RING.upto(5); k < n && m < 5; k++) { const x = (gx | 0) + RING.dx[k], y = (gy | 0) + RING.dy[k], a = (x - gx) * ox + (y - gy) * oy, s = Math.abs((x - gx) * oy) + Math.abs((y - gy) * ox); if (a < 3 || s < 2.6 || !inb(x - 3, y - 3) || !inb(x + 3, y + 3) || !seaClear(x - 1.6, y + 0.5, x + 2.6, y + 0.5, 1) || !seaClear(gx, gy, x + 0.5, y + 0.6, 0.4) || o.some(e => Math.abs(e[0] - x - 0.5) < 4 && Math.abs(e[1] - y - 0.6) < 2.8)) continue; o.push([x + 0.5, y + 0.6, via]); m++; }
  return o;
}

/* ------------------------------------------------------------------ the league */
const BONDN = ['het Verbond van de Witte Zeilen', 'de Bond van de Zeven Kranen', 'de Zilveren Vaart', 'het Verbond van Zout en Zilver', 'de Bond van de Lange Kade', 'het Verbond van de Blauwe Kogge', 'de Gouden Haring'];
const bondOf = t => S.bond && S.bond.m.includes(t.id) ? S.bond : null, inBond = (a, b) => !!S.bond && a !== b && S.bond.m.includes(a.id) && S.bond.m.includes(b.id);
{ const f = seaOpen; seaOpen = function (t, o) { const B = S.bond; if (B) { if (inBond(t, o)) return o.people.length > 3 && !(o.siege && S.time - (o.block || -1e9) < DAY); if (B.ban[o.realm] > S.time && B.m.includes(t.id) || B.ban[t.realm] > S.time && B.m.includes(o.id)) return false; } return f(t, o); }; }
/* the way over the water between two towns in tiles, or 0 */
const seaWay = (a, b) => { const h = harbour(a), w = h && harbour(b) && h.ways.get(b.id); return w ? w.l : 0; };
const bondTowns = () => S.bond ? S.bond.m.map(id => S.tById.get(id)).filter(Boolean) : [];
function bondDay() {
  const B = S.bond, yr = DN % 4;
  if (!B) {
    if (yr !== 1 || !chance(0.4)) return; const C = S.towns.filter(t => !t.siege && (t.hstad || t.hd > 9 && t.people.length > 50) && harbour(t)); let P = null, bs = 0;
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const a = C[i], b = C[j]; if (!a.hstad && !b.hstad || !seaWay(a, b) || !seaOpen(a, b)) continue; const v = a.hd + b.hd + (a.realm !== b.realm ? 30 : 0) + (a.race !== b.race ? 10 : 0); if (v > bs) { bs = v; P = a.hd > b.hd ? [a, b] : [b, a]; } }
    if (!P || bs < 40) return; S.bond = { n: pick(BONDN), t0: S.time, m: P.map(t => t.id), ban: {}, at: P[0].id, feest: DN, last: S.time, hulp: {} }; for (const t of P) t.feast = DN;
    addLog('schip', `${P[0].name} en ${P[1].name} sluiten ${S.bond.n}. Hun schepen helpen elkaar, wat hun vorsten ook doen`, P[0].x, P[0].y, BIG(5)); return;
  }
  for (const id of B.m.slice()) { const t = S.tById.get(id); if (t && t.people.length > 11) continue; B.m.splice(B.m.indexOf(id), 1); if (t) addLog('schip', `${t.name} is te klein geworden en verlaat ${B.n}`, t.x, t.y, 1); }
  const M = bondTowns(); if (M.length < 2) { addLog('schip', `${opZin(B.n)} valt uiteen`, M[0] ? M[0].x : G.W / 2, M[0] ? M[0].y : G.H / 2, 3); S.bond = null; return; }
  for (const t of M) { const a = t.siege && S.aById.get(t.siege); if (!a || B.ban[a.realm] > S.time || M.some(q => q.realm === a.realm)) continue; const R = S.rById.get(a.realm); if (!R) continue; B.ban[a.realm] = S.time + YEAR * 6; for (const q of M) if (q.realm !== a.realm) addMod(q.realm, a.realm, 'beleg van een bondsstad', -7); addLog('schip', `${rN(R)} belegert ${t.name}. ${opZin(B.n)} sluit al zijn havens voor dat rijk`, t.x, t.y, BIG(3)); }
  if (yr !== 2) return;
  const seen = {}; for (const a of M) for (const b of M) if (a.realm < b.realm && !seen[a.realm + '_' + b.realm]) { seen[a.realm + '_' + b.realm] = 1; addMod(a.realm, b.realm, 'samen in het verbond', 3); }
  if (M.length < 9 && chance(0.45)) { let o = null, bs = 4; for (const t of S.towns) { if (B.m.includes(t.id) || t.siege || t.people.length < 28 || B.ban[t.realm] > S.time || !harbour(t)) continue; let l = 0; for (const q of M) { const w = seaWay(t, q); if (w && seaOpen(t, q)) l = l ? Math.min(l, w) : w; } if (!l || l > 300) continue; const v = (t.hd || 0) - l * 0.02 + (t.hstad ? 12 : 0); if (v > bs) { bs = v; o = t; } } if (o) { B.m.push(o.id); B.last = S.time; o.feast = DN; addLog('schip', `${o.name} sluit zich aan bij ${B.n}. ${cap1(TELW[B.m.length] || String(B.m.length))} steden varen nu onder één vlag`, o.x, o.y, 2); } }
  if (DN - B.feest >= 20) { const t = M.filter(t => !t.siege && t.id !== B.at).sort((a, b) => b.hd - a.hd)[(rnd() * rnd() * (M.length - 1)) | 0] || M[0]; B.feest = DN; B.at = t.id; t.feast = DN; t.food = Math.min(t.cap * 1.6, t.food + t.eat); addLog('schip', `De steden van ${B.n} komen bijeen in ${t.name}. Op de kade wordt gedanst`, t.x, t.y, 2); }
}
/* no merchant ship lies idle because the traders are out on the road: every hour of the morning the harbour master looks for a captain for a ship that is ready */
function seekCaptain(t) {
  if (t.siege || S.time < t.alarm || t.people.length < 20) return; const b = fleet(t.id).find(b => b.k === 'koopman' && b.st === 'ligt' && !b.dry && S.time > b.rest); if (!b || !chance(0.5)) return; let c = null, v = 0;
  for (const p of t.people) { if (!isAdult(p) || isOld(p) || p.army || p.trip || p.trek || p.preg || p.sick || p.held || p.foe || p.foeA || p.cn > 0 || p.bn > 0 || p.act === A.SLEEP || p.prophet || p.inside && p.g !== '' || KEEPS[p.job] || p.job === 'vorst' || p.job === 'leider' || p.job === 'leraar') continue; const q = (p.job === 'handel' ? 2 : p.job === 'vis' ? 1 : p.job === 'ambacht' ? 0.6 : 0.2) + p.skill + (has(p, 'zwerf') ? 0.6 : 0) + rnd() * 0.5 - p.kids.length * 0.1; if (q > v) { v = q; c = p; } }
  if (c) { dropGoal(c); seaTrade(c, t); }
}
/* the way to the second basin is looked up between two days of the harbours, one city at a time */
{ const f = tickClock; let at = 0, hr = -1; tickClock = function () { f(); const u = HN | 0; if (u !== hr) { hr = u; if (u > 5 && u < 12 && seaSafe()) for (const t of S.towns) if (t.id % 3 === u % 3) seekCaptain(t); } if (S.time - at > 3.1 || S.time < at) { at = S.time; for (const t of S.towns) if (t.hv2 && t.hv2.st > 2 && t.hv2.viaV !== SEAV) { hv2Way(t); break; } } }; }
/* for the card of a town: what it makes, what it has from far away, whose merchants live there, the league */
function handelInfo(t) {
  const far = Object.keys(t.lux || {}).filter(c => t.lux[c] > 1).sort((a, b) => t.lux[b] - t.lux[a]).map(c => waarT(+c)[2]), B = bondOf(t); let own = 0, guest = 0; for (const b of S.boats || []) { if (b.k !== 'koopman' || b.st === 'bouw') continue; if (b.home === t.id) own++; else if (b.to === t.id && !b.back && (b.st === 'lost' || b.st === 'ligt')) guest++; }
  return { stad: t.hstad ? yearOf(t.hstad) : 0, maakt: waarT(waarOf(t))[2], ver: far, schepen: own, gast: guest, huizen: t.blds.filter(b => b.type === 'kantoor' && b.prog >= 1).map(b => ({ id: b.id, race: b.race, n: b.res.length, van: S.tById.get(b.van) ? S.tById.get(b.van).name : '' })), bond: B ? { n: B.n, sinds: yearOf(B.t0), leden: B.m.filter(id => S.tById.has(id)) } : null };
}
/* how the storyteller tells it (js/48_story.js puts these lines with its own) */
const HANZE_TELL = [
  [/^Eerste handel tussen (.+) en (.+): (\S+) uit (.+)$/, 'handel', 1.3, m => ({ one: [`${inZin(m[1])} en ${inZin(m[2])}`, 'dreven', `voor het eerst handel, met ${m[3]} uit ${m[4]}`] })],
  [/^(.+) is een handelsstad geworden\. Schepen uit alle streken leggen er aan$/, 'handelsstad', 3.6, m => ({ one: [m[1], 'groeide', 'uit tot een handelsstad. Schepen uit alle streken legden er aan'] })],
  [/^(.+) is een handelsstad geworden\. Alle wegen komen er samen op de markt$/, 'handelsstad', 3.4, m => ({ one: [m[1], 'groeide', 'uit tot een handelsstad, waar alle wegen samenkwamen op de markt'] })],
  [/^Het wordt stil op de markt van (.+)\. De kooplieden gaan voortaan ergens anders heen$/, 'marktstil', 2, m => ({ one: ['de kooplieden', 'lieten', `${m[1]} links liggen, en het werd stil op de markt`] })],
  [/^De haven van (.+) ligt vol schepen\. Er komt een tweede kom naast$/, 'haven2', 1.4, m => ({ one: [m[1], 'groef', 'een tweede haven, want de eerste lag vol schepen'] })],
  [/^De tweede haven van (.+) is open\. Er is weer plaats voor schepen uit alle streken$/, 'haven2', 2.6, m => ({ one: [m[1], 'opende', 'een tweede haven'] })],
  [/^Kooplieden uit (.+) bouwen een eigen handelshuis in (.+)$/, 'kantoor', 1.8, m => ({ one: [`kooplieden uit ${m[1]}`, 'bouwden', `een eigen handelshuis in ${m[2]}`] })],
  [/^(.+) uit (.+) vaart niet meer naar huis, maar blijft als koopman in (.+)$/, 'kantoor', 1.2, m => ({ one: [`${m[1]} uit ${m[2]}`, 'bleef', `als koopman in ${m[3]} en voer nooit meer naar huis`] })],
  [/^(.+) en (.+) sluiten (.+)\. Hun schepen helpen elkaar, wat hun vorsten ook doen$/, 'verbond', 4.8, m => ({ one: [`${m[1]} en ${m[2]}`, 'sloten', `${m[3]}. Hun schepen hielpen elkaar, wat hun vorsten ook deden`] })],
  [/^(.+) sluit zich aan bij (.+)\. (.+) steden varen nu onder één vlag$/, 'verbond', 1.8, m => ({ one: [m[1], 'sloot', `zich aan bij ${m[2]}`] })],
  [/^(.+) belegert (.+)\. (.+) sluit al zijn havens voor dat rijk$/, 'boycot', 3, m => ({ one: [m[3][0].toLowerCase() + m[3].slice(1), 'sloot', `al zijn havens voor ${inZin(m[1])}, dat ${m[2]} belegerde`] })],
  [/^(.+) uit (.+) breekt door naar (.+) met een ruim vol brood$/, 'broodschip', 2.4, m => ({ one: [`het schip ${m[1]} uit ${m[2]}`, 'brak', `door naar het belegerde ${m[3]} met een ruim vol brood`] })],
  [/^De steden van (.+) komen bijeen in (.+)\. Op de kade wordt gedanst$/, 'bondsdag', 1.2, m => ({ one: [`de steden van ${m[1]}`, 'kwamen', `bijeen in ${m[2]}, en op de kade werd gedanst`] })],
  [/^(.+) is te klein geworden en verlaat ((?:het|de) .+)$/, 'verbond', 0.8, m => ({ one: [m[1], 'verliet', m[2]] })],
  [/^((?:Het|De) (?:Verbond|Bond|Zilveren|Gouden).*) valt uiteen$/, 'verbond', 2.6, m => ({ one: [m[1][0].toLowerCase() + m[1].slice(1), 'viel', 'uiteen'] })],
];
