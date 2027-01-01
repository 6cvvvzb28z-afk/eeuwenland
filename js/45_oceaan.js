'use strict';
/* Fixed lines over the ocean (skipper Sietske). Two harbours far apart that want each other's goods, a colony and its mother town or two peoples that have found each other, agree on ships that sail up and down between
   them for years. Such ships are larger, sail together, and in a war a warship goes along: a convoy.

   S.lijn = [{id, a, b: towns, n: name, t0: since when, k: crossings, last: when somebody last arrived, l: tiles}]
   ship.lijn = the line she sails (her home is one of the two towns); ship.volg = the ship she protects
   Everything else is ordinary trade (37_sea.js, 45_hanze.js): only the choice of the market is made for her. The pictures are in 69_oceaan.js. */
const lineOf = id => S.lijn && S.lijn.find(q => q.id === id) || null, oceanMin = () => bigWorld() ? 240 : 110, lineMax = () => bigWorld() ? 10 : 3, linesOf = t => S.lijn ? S.lijn.filter(q => q.a === t.id || q.b === t.id) : [];
const VAART = ['Cacaovaart', 'Ananasvaart', 'Koffievaart', 'Katoenvaart', 'Pepervaart', 'Saffraanvaart', 'Dadelvaart', 'Theevaart', 'Kaneelvaart', 'Aardappelvaart', 'Tulpenvaart', 'IJsvaart'], VAART2 = ['Grote Oversteek', 'Lange Vaart', 'Blauwe Weg', 'Zilveren Route', 'Zeven Golven', 'Verre Vaart', 'Oceaanvaart'];
/* may ships sail between these two? */
const lineOk = (a, b) => { if (a.realm === b.realm) return true; const L = relIf(a.realm, b.realm); return !!L && !!L.known && !L.war && L.v > -20 && !pol(realmOf2(a), 'dicht') && !pol(realmOf2(b), 'dicht'); }, kinTowns = (a, b) => !!(a.kol && a.kol.m === b.id || b.kol && b.kol.m === a.id);

function lineDay() {
  const L = S.lijn || (S.lijn = []); for (const q of L.slice()) { const a = S.tById.get(q.a), b = S.tById.get(q.b); if (a && b && a.people.length > 7 && b.people.length > 7 && lineOk(a, b)) continue; L.splice(L.indexOf(q), 1); for (const c of S.boats) if (c.lijn === q.id) c.lijn = 0; if (a && b) addLog('schip', `Op ${q.n} vaart geen schip meer`, a.x, a.y, 1.6); }
  for (const q of L) lineShips(q); if (L.length < lineMax() && !hardNow() && CN < 3) newLine(L);
}
/* which two harbours would gain most from it? One pair a day is worked out */
function newLine(L) {
  const P = []; for (const t of S.towns) { const h = harbour(t); if (h && h.port && h.fl && !t.siege && !seaShut(t) && (t.kol || t.people.length > 33) && t.people.length > 13 && linesOf(t).length < 2) P.push([t, h]); } P.sort((a, b) => b[0].people.length - a[0].people.length); if (P.length > 16) P.length = 16; let o = null, ov = 0;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const [a, h] = P[i], [b, g] = P[j], kin = kinTowns(a, b); if (!kin && (a.people.length < 34 || b.people.length < 34) || !lineOk(a, b) || L.some(q => q.a === a.id && q.b === b.id || q.a === b.id && q.b === a.id) || (S.said['lijn' + Math.min(a.id, b.id) + '_' + Math.max(a.id, b.id)] || -1e9) > S.time - YEAR * 5) continue;
    const w = h.ways.get(b.id), d = w ? w.l : dist(a.x, a.y, b.x, b.y), e = Math.max(a.era, b.era); if (w && w.l < oceanMin() || !w && d < oceanMin() * 0.6 || d > (bigWorld() ? 420 : 200) + 420 * e + (kin ? 400 : 0)) continue; const v = a.people.length + b.people.length + (kin ? 70 : 0) + (a.race !== b.race ? 25 : 0) + (a.wx || b.wx ? 20 : 0) + Math.min(60, d * 0.1) + rnd() * 30; if (v > ov) { ov = v; o = [a, b, h, g]; }
  }
  if (!o) return null; const [a, b, h, g] = o, w = farLink(h, g); if (!w || w.l < oceanMin()) { S.said['lijn' + Math.min(a.id, b.id) + '_' + Math.max(a.id, b.id)] = S.time; return null; }
  const wx = (b.wx || a.wx || 0) - 20, used = new Set(L.map(q => q.n)), N = (wx >= 0 ? ['de ' + VAART[wx]] : []).concat(shuffle(VAART2.slice()).map(n => 'de ' + n)).find(n => !used.has(n)) || `de vaart op ${b.name}`, q = { id: S.nid++, a: a.id, b: b.id, n: N, t0: S.time, k: 0, last: 0, l: w.l }; L.push(q); lineShips(q);
  addLog('schip', `Tussen ${a.name} en ${b.name} varen voortaan vaste schepen over ${w.l > 400 ? 'de oceaan' : 'zee'}. Zeelui noemen het ${q.n}`, a.x, a.y, first('lijn') ? BIG(4.6) : 2.6); return q;
}
/* ships of both towns that are free join the line; a busy line gets more of them */
function lineShips(q) {
  const want = clamp(1 + (q.k / 4 | 0), 1, 3); for (const id of [q.a, q.b]) { const t = S.tById.get(id), F1 = t ? fleet(id).filter(b => b.k === 'koopman' && b.st !== 'bouw') : []; let n = 0; for (const b of F1) if (b.lijn === q.id) n++; if (n >= want) continue; const b = F1.find(b => !b.lijn && b.st === 'ligt' && !b.dry); if (b) { b.lijn = q.id; continue; } const R = S.rById.get(t ? t.realm : 0); if (!n && R && !R.wantS && id === q.a) R.wantS = id; }
}
/* where a ship of a line goes is no question; what she takes along is */
{ const f = bestMarket; bestMarket = function (t, h, b) {
  const q = b.lijn && lineOf(b.lijn); if (!q) return f(t, h, b); const o = S.tById.get(q.a === t.id ? q.b : q.a), g = o && harbour(o), w = g && (h.ways.get(o.id) || farLink(h, g)); if (!w || !seaOpen(t, o)) return null; const c = cargoFor(t, o); if (c) return { o, k: c[0] }; let k = '', v = 8; for (const z of ['wares', 'food', 'tools', 'iron', 'stone', 'wood']) { const s = z === 'wares' ? (t.wares || 0) * 2 : spare(t, z) * (PRICE[z] || 1) * 0.5; if (s > v) { v = s; k = z; } } return k ? { o, k } : null;
}; }
/* she goes out: the other ships of the line that lie ready come along, and in a war a warship */
{ const f = seaTrade; let busy = 0; seaTrade = function (p, t) {
  const B = busy ? null : fleet(t.id).filter(b => b.lijn && b.st === 'ligt'); if (!f(p, t)) return false; if (busy || !B.length) return true; const b = B.find(b => b.st === 'laadt'), h = b && harbour(t); if (!b || !h) return true;
  busy = 1; for (const c of B) if (c !== b && c.lijn === b.lijn && c.st === 'ligt' && !c.dry && S.time > c.rest - DAY * 0.5) { c.rest = 0; const e = sailors(t, h, p).find(q => q[1].job !== 'soldaat'); if (e) { dropGoal(e[1]); f(e[1], t); } } busy = 0; const R = S.rById.get(t.realm); if (R && (R.war || S.rovers && S.rovers.L.length)) { escort(b, t, h); const d = B.filter(c => c !== b && c.st === 'laadt').pop(); if (d) escort(d, t, h); } return true;
}; }
/* they wait for each other on the quay and then leave one after the other */
{ const f = boarding; boarding = function (b) {
  const q = b.lijn && lineOf(b.lijn), ready = c => c.crew.length >= Math.max(1, c.want) && !c.pier.length; if (!q) return f(b); if ((ready(b) || S.time > b.t) && S.time - (q.uit || -99) < 2.3 && S.time < b.t + 20) return; if (ready(b) && S.time < b.t) for (const c of fleet(b.home)) if (c !== b && c.st === 'laadt' && S.time < c.t && (c.lijn === b.lijn || c.volg) && !ready(c)) return; f(b); if (b.st === 'vaart') q.uit = S.time;
}; }
function escort(b, t, h) { const c = fleet(t.id).find(c => c.k === 'oorlog' && warReady(c)); if (!c) return false; const P = sailors(t, h, null).map(q => q[1]).sort((x, y) => (y.job === 'soldaat') - (x.job === 'soldaat')).slice(0, 5); if (P.length < 3) return false; c.volg = b.id; c.goal = null; loadUp(c, h, P, P[0]); b.t = Math.max(b.t, c.t - HOUR); return true; }
const BESIDE = [[2.7, 1.7], [2.7, -1.6], [3.4, 0], [0, 2.3], [-2.7, 1.7]];
/* the warship stays behind her and a little to the side, waits off the quay while she unloads, and comes home with her */
function escortStep(c, dt) {
  const b = boatOf(c.volg), t = homeTown(c), h = homePort(c); if (c.v !== SEAV) coastCheck(c); if (c.gone) return;
  if (c.st === 'laadt') { if (b && b.st === 'laadt') return crewAlong(c); const near1 = b && b.st === 'vaart' && dist2(b.x, b.y, c.x, c.y) < 1200; if (near1 && c.crew.length > 1 && (!c.pier.length || c.crew.length >= c.want)) { c.st = 'escorte'; c.go = 1; c.trips++; c.bx = c.by = 0; c.uit = c.via ? wayBack(c.via).concat([h ? h.i % G.W + 0.5 : c.x, h ? ((h.i / G.W) | 0) + 0.5 : c.y]) : null; c.via = null; provisions(c, t, 8); return crewAlong(c); } if (near1) return crewAlong(c); c.volg = 0; c.t = 0; c.goal = null; return; }
  if (!b || b.sink || b.home === c.home && b.back && (b.st === 'lost' || b.st === 'ligt')) { c.volg = 0; c.way = null; c.uit = null; sailHome(c); return; }
  const d = SHIPV[c.r] * 1.18 * dt; if (c.uit && c.uit.length) { if (glide(c, c.uit[0], c.uit[1], d)) c.uit.splice(0, 2); return crewAlong(c); }
  let X = b.x, Y = b.y; for (const [u, v] of BESIDE) { const x = b.x - b.dir * u, y = b.y + v; if (seaClear(x - 1, y, x + 1, y, 0.3)) { X = x; Y = y; break; } } const l = dist(c.x, c.y, X, Y);      /* where there is room beside her */ if (l > 40) { c.volg = 0; c.way = null; sailHome(c); return; } if (b.st === 'vaart' || l > 4) { c.go = 1; glide(c, X, Y, Math.min(d, l)); if (b.go) c.dir = b.dir; } else c.go = 0; crewAlong(c);
}
{ const f = boatStep; boatStep = function (b, dt) { if (b.volg && !b.vl && !b.sink && !b.sb) { escortStep(b, dt); if (b.volg || b.gone) return; if (b.st !== 'laadt') return; } f(b, dt); }; }
/* every crossing counts, and the first one is a story */
{ const f = tradeAtQuay; tradeAtQuay = function (b, t, o) { f(b, t, o); const q = b.lijn && lineOf(b.lijn); if (!q) return; q.k++; q.last = S.time; const c = S.pById.get(b.cap), n = Math.round((S.time - b.t0) / DAY * 10) / 10; if (c) life(c, `voer op ${q.n}, van ${t.name} naar ${o.name}`); if (q.k === 1 || q.k === 25 || q.k === 100) addLog('schip', q.k === 1 ? `${opZin(b.n)} uit ${t.name} komt na ${n < 1.5 ? 'een dag' : `${Math.round(n)} dagen`} varen aan in ${o.name}. De hele stad loopt uit` : `Voor de ${q.k}e keer steekt een schip over op ${q.n}`, o.x, o.y, q.k === 1 ? q.l > 400 ? BIG(4) : 2.4 : 2, c ? c.id : 0); }; }
let _lijnD = -1; { const f = seaTick; seaTick = function (dt) { f(dt); if (DN === _lijnD || HN < 4.6) return; _lijnD = DN; lineDay(); }; }
{ const f = boatLine; boatLine = function (b) { const q = b.lijn && lineOf(b.lijn); if (b.volg) { const c = boatOf(b.volg); return c ? `Beschermt ${inZin(c.n)}` : f(b); } const s = f(b); return q && b.st === 'vaart' ? `${s}, op ${q.n}` : s; }; }
/* for the interface: the lines of a town, or of the whole world: [{id, name, from, fromId, to, toId, tiles, crossings, since, ships: [ids]}] */
function lineInfo(t) { return (S.lijn || []).filter(q => !t || q.a === t.id || q.b === t.id).map(q => { const a = S.tById.get(q.a), b = S.tById.get(q.b); return { id: q.id, name: q.n, from: a ? a.name : '', fromId: q.a, to: b ? b.name : '', toId: q.b, tiles: q.l, crossings: q.k, since: q.t0, ships: S.boats.filter(c => c.lijn === q.id).map(c => c.id) }; }); }
SEA_TELL.push(
  [/^Tussen (.+) en (.+) varen voortaan vaste schepen over (de oceaan|zee)\. Zeelui noemen het (.+)$/, 'lijn', 4, m => ({ one: [`tussen ${m[1]} en ${m[2]}`, 'voeren', `voortaan vaste schepen over ${m[3]}. Zeelui noemden het ${m[4]}`] })],
  [/^(.+) uit (.+) komt na (.+) varen aan in (.+)\. De hele stad loopt uit$/, 'lijn', 3.4, m => ({ one: [`${inZin(m[1])} uit ${m[2]}`, 'kwam', `na ${m[3]} varen aan in ${m[4]}. De hele stad liep uit`] })],
);
