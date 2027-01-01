'use strict';
/* War at sea (skipper Sietske): warships, and armies that cross the water. How ships sail, moor and carry people is in 37_sea.js, the pictures are in 69_vloot.js.

   A realm with a harbour keeps a few warships (ship.k = 'oorlog') in its largest harbour, its war port. An army that cannot walk to the enemy goes there and boards them, and merchant ships come along when there
   is not enough room. Then the army has:
     army.sea = {st: kade = gathers on the quay | boord = goes on board | vaart = under way | aanloop = runs onto the beach and jumps ashore | land = ashore with the enemy | huis = on the way home,
       blok = lies before a harbour (38_blokkade.js),
       sh: [ids of the ships, the first one leads], ht: village of the harbour, w: [x, y, x, y, ...] the way over the water, len: how long it is, s: how far the leader has come, v: speed,
       lx, ly: the beach, path: from there over land to the village, op: {person id: ship id}, t: since when it is doing this}
     ship.vl = the army she sails for, ship.vs = how far she is along the way (-1 = still leaving her berth), ship.vy = how far beside it, ship.lx, ly = the piece of beach in front of her
   On land nothing is different: 36_realm.js, 35_battle.js and 35_siege.js do the fighting. At sea an army counts as one that is still gathering (state 'muster'), so nobody on land fights with it; when it has
   landed it gathers on the beach and marches. When it turns home (armyTurn) it goes back to the ships that wait on the beach. */

/* the warship of every people: n and many = its name, cap = room for fighters (more in every new age), good = what the player reads */
const WARSHIP = [
  { n: 'kasteelkogge', many: 'kasteelkoggen', cap: 12, good: 'schutters in hoge houten torens' },
  { n: 'zwanenschip', many: 'zwanenschepen', cap: 10, good: 'snel, en vol boogschutters' },
  { n: 'pantserboot', many: 'pantserboten', cap: 10, good: 'platen van ijzer, en een kanon' },
  { n: 'langschip', many: 'langschepen', cap: 14, good: 'ramt, en dan springt iedereen over' },
  { n: 'bijenboot', many: 'bijenboten', cap: 9, good: 'gooit bijenkorven' },
];
const roomOf = b => b.k === 'oorlog' ? WARSHIP[b.r].cap + 2 * (b.era || 0) : 7 + (b.era || 0), landNo = t => G.region[t.y * G.W + t.x], warRange = r => 240 + 70 * r.era;      /* warRange: so many tiles over the water an army dares to go */
/* lies idle, and could go at once */
const warReady = b => (b.k === 'oorlog' || b.k === 'koopman') && b.st === 'ligt' && !b.dry && !b.hid && !b.vl && !b.crew.length && !b.pier.length;

/* ------------------------------------------------------------------ building them */
/* the largest harbour of a realm, where its warships lie: {t: village, h: harbour} */
function warPort(R) { let o = null; for (const t of S.towns) { if (t.realm !== R.id || t.siege || t.people.length < 12) continue; const h = harbour(t); if (h && h.port && (!o || t.people.length > o.t.people.length)) o = { t, h }; } return o; }
/* peoples that can only be reached over the water: war = one of them is at war with R, foes = how many are no friends */
function overseas(R) { let war = 0, foes = 0; for (const o of S.realms) { if (o === R || o.mini || !o.alive) continue; const L = relIf(R.id, o.id); if (!L || !L.known || L.reach) continue; if (L.war) war = 1; else if (!L.ally) foes += L.v < -12 ? 1 : 0.4; } return { war, foes }; }
const FLEETLOVE = [1, 0.8, 0.85, 1.25, 0.6];
function wantWarships(R, sea) {
  if (R.mini || R.pop < 45 && !sea.war || !sea.foes && !sea.war && !R.era) return 0; let n = R.pop / 85 * FLEETLOVE[R.race] * (0.55 + R.aggro) * (0.55 + 0.2 * R.era) * (sea.foes ? 1 : 0.45) * (pol(R, 'leger') ? 1.5 : 1) + (sea.war ? 1.6 : 0); if (pol(R, 'rust')) n = Math.min(n, 1); return clamp(Math.round(n), sea.war ? 2 : 0, sea.war ? 6 : 4);
}
/* once a day, in the war port */
function warYard(t) {
  const R = realmOf2(t), h = R && !R.mini && harbour(t); if (!h || !h.port || !h.fl || t.siege || hardNow() || iceAt(h.i)) return; const P = warPort(R); if (!P || P.t !== t) return; let n = 0; for (const b of S.boats) if (b.realm === R.id && b.k === 'oorlog') { if (b.st === 'bouw') return; n++; }
  const sea = overseas(R); if (n >= wantWarships(R, sea) || t.wood < 44 + (t.wantW || 30) * (sea.war ? 0.1 : 0.5) || !chance(sea.war ? 0.8 : 0.25)) return; t.wood -= 44; const b = newBoat(t, 'oorlog', h); b.t = S.time + DAY * (sea.war ? 1.3 : 2.6);
}
{ const f = seaTown; seaTown = function (t) { f(t); if (S.tById.has(t.id)) warYard(t); }; }
function warLaunch(b, t) { const R = realmOf2(t); first('schip' + t.realm); if (R && first('oorlogsschip' + R.id)) addLog('schip', `${RN(R)} laat het eerste ${WARSHIP[b.r].n} te water: ${b.n}`, b.x, b.y, 2); else if (fresh('werf' + t.id, 4)) addLog('schip', `In ${t.name} loopt een ${WARSHIP[b.r].n} van stapel: ${b.n}`, b.x, b.y, 1); }

/* ------------------------------------------------------------------ an army that goes by sea */
/* the point s tiles along a way */
function wayPoint(P, s) { if (s > 0) for (let k = 2; k < P.length; k += 2) { const l = dist(P[k - 2], P[k - 1], P[k], P[k + 1]); if (s <= l) { const u = l ? s / l : 0; return [P[k - 2] + (P[k] - P[k - 2]) * u, P[k - 1] + (P[k + 1] - P[k - 1]) * u]; } s -= l; } else return [P[0], P[1]]; return [P[P.length - 2], P[P.length - 1]]; }
/* the way as far as s, for who turns back halfway */
function wayCut(P, s) { const o = [P[0], P[1]]; for (let k = 2; k < P.length; k += 2) { const l = dist(P[k - 2], P[k - 1], P[k], P[k + 1]); if (s <= l) break; o.push(P[k], P[k + 1]); s -= l; } return o; }
/* Where can ships land near village t? Not under its walls, and with a way to it over land. Looks at what the last seaFlood saw: {i: water, lx, ly: the beach beside it, path} or null */
function landing(t) {
  const W = G.W, d = SF.d, reg = landNo(t), rg = campRing(t), R = Math.min(76, Math.ceil(rg) + 36), C = [];
  for (let y = Math.max(3, t.y - R); y <= Math.min(G.H - 4, t.y + R); y++) for (let x = Math.max(3, t.x - R); x <= Math.min(W - 4, t.x + R); x++) {
    const i = y * W + x; if (d[i] > SF.lim) continue; let l = -1; for (let k = 0; k < 4; k++) { const j = i + DIR8[k][0] + DIR8[k][1] * W; if (G.region[j] === reg && G.cost[j] > 0 && G.cost[j] < 9 && !G.bld[j] && !isTree(G.feat[j]) && G.terr[j] !== T.RIVER) { l = j; break; } } if (l < 0) continue;
    const e = dist(x, y, t.x, t.y) - rg - 3; C.push([(e < 0 ? -e * 4 : e) + d[i] * 0.05 + (G.own[l] && G.own[l] !== t.id ? 12 : 0) + (typeof quayT === 'function' && quayT(l) ? 15 : 0), i, l]);
  }
  C.sort((a, b) => a[0] - b[0]); const seen = []; for (const [, i, l] of C) {
    const x = l % W, y = (l / W) | 0; if (seen.some(q => dist2(q[0], q[1], x, y) < 60)) continue; if (seen.length > 5) break; seen.push([x, y]); let room = 0; for (let k = 0; k < RING.upto(4); k++) { const X = x + RING.dx[k], Y = y + RING.dy[k]; if (!inb(X, Y)) continue; const j = Y * W + X; if (G.region[j] === reg && G.cost[j] > 0 && G.cost[j] < 10 && !G.bld[j]) room++; } if (room < 12) continue;
    const path = findPath(x, y, t.x, t.y, 16000, 3); if (path && path.length > 2) return { i, lx: x, ly: y, path };
  } return null;
}
/* who goes along: the best of all villages on this side of the water, those who live near the harbour first */
function seaLevy(r, src, reg) { const W = G.W, M = new Set(); for (const t of townsOf(r)) if (!t.siege && landNo(t) === reg && dist2(t.x, t.y, src.x, src.y) < 24000) for (const p of levy(r, t, 56)) if (G.region[(p.y | 0) * W + (p.x | 0)] === reg) M.add(p); const v = p => rawMight(p, r) - dist(p.x, p.y, src.x, src.y) * 0.012; return [...M].map(p => [v(p), p]).sort((a, b) => b[0] - a[0]).map(q => q[1]); }
/* The same general as in raiseArmy (36_realm.js), but now he looks over the water: who can be reached by ship, is there room for enough men, and can they win? */
const SEAK = { leger: 1, ontzet: 1, hulp: 1 }; let seaWhy = '';      /* why he stayed at home the last time, for the tests */
function seaArmy(r, foe, w, o = {}) {
  const k = o.k || 'leger'; if (!SEAK[k] || !w || _hbS !== S || r.mini || hardNow() || !seaSafe() || S.time < (r.seaT || 0)) return null; r.seaT = S.time + DAY * 0.4; const no = why => { seaWhy = why; return null; };
  let src = null, h = null, cap = 0; for (const t of townsOf(r)) { if (t.siege || t.people.length < 8) continue; const g = harbour(t); if (!g || !g.port || iceAt(g.i)) continue; let c = 0; for (const b of fleet(t.id)) if (warReady(b)) c += roomOf(b); if (c > cap) { cap = c; src = t; h = g; } } if (!src || cap < 7) return no('geen schepen');
  const W = G.W, reg = landNo(src), far = warRange(r), help = k !== 'leger', C = (o.tgt ? [o.tgt] : townsOf(foe)).filter(t => t !== src && landNo(t) !== reg && (o.tgt || !((t.spared || 0) > S.time)) && dist2(t.x, t.y, h.qx, h.qy) < far * far).sort((a, b) => dist2(a.x, a.y, h.qx, h.qy) - dist2(b.x, b.y, h.qx, h.qy)).slice(0, 5); if (!C.length) return no('te ver');
  let men = seaLevy(r, src, reg).slice(0, Math.min(cap, Math.round(clamp(r.adults * (0.25 + r.aggro * 0.14 + (pol(r, 'leger') ? 0.06 : 0)), 7, 48)))); if (men.length < 7) return no('te weinig mannen: ' + men.length);
  const k0 = S.pById.get(r.ruler), hot = k0 && (has(k0, 'dapper') || has(k0, 'drift')), j = help ? 1 : 0.95 + rnd() * 0.7 + (k0 && has(k0, 'wijs') ? 0.2 : 0) - (hot ? 0.18 : 0), wgt = help ? lineMight : rawMight; let v = 0; for (const p of men) v += wgt(p, r);
  const L = C.map(t => { const e = help && t.siege && S.aById.get(t.siege), need = (help ? e ? armyLine(e) : 1 : homeMight(t) * (wallShare(t) > 0.5 ? 0.7 : 1) + (o.tgt ? 0 : friendsNear(t, foe) * 0.22)) * j; return [v / Math.max(1, need), t, need]; }).filter(q => q[0] >= (o.sky ? 0.15 : help ? 0.5 : hot ? 0.6 : 0.85)).sort((a, b) => Math.min(b[0], 1.6) - Math.min(a[0], 1.6)); if (!L.length) return no('te sterk: ' + v.toFixed(0));       /* he stays at home when he thinks he cannot win */
  seaFlood(h.i, far); let q = null, tgt = null, need = 0; for (const [, t, n] of L) { q = landing(t); if (q) { tgt = t; need = n; break; } } const T1 = q && seaTrace(q.i); if (!T1) return no('geen strand');
  { const lo = clamp(Math.round(r.adults * 0.24), 11, 44), nd = need * (help ? 1.3 : 1.45);      /* nobody can send more men after them, so he takes them along at once */ let m = 0, n = 0; while (n < men.length && (n < lo || m < nd)) m += wgt(men[n++], r); men = men.slice(0, n); }
  const sh = []; { let c = 0; for (const b of fleet(src.id).filter(warReady).sort((a, b) => (b.k === 'oorlog') - (a.k === 'oorlog') || roomOf(b) - roomOf(a))) { if (c >= men.length && (b.k !== 'oorlog' || sh.length > 1 + men.length / 12)) break; sh.push(b); c += roomOf(b); } }      /* every warship that is ready goes along, so that nobody sails alone */
  const a = mkArmy(r, foe, w, k, src, tgt, men, q.path.slice()), P = seaPull(T1); if (a.cx === src.x && a.cy === src.y) { a.cx = q.lx; a.cy = q.ly; } for (const z of S.animals) if (z.mee === a.id) z.mee = 0;       /* the wolves stay at home */
  a.mx = h.qx; a.my = h.qy; a.sea = { st: 'kade', sh: sh.map(b => b.id), ht: src.id, w: P.map(v => Math.round(v * 100) / 100), len: wayLen(P), s: 0, v: Math.min(...sh.map(b => SHIPV[b.r])) * 0.92, lx: q.lx, ly: q.ly, path: q.path, op: {}, t: S.time };
  for (const b of sh) { b.vl = a.id; b.st = 'vloot'; b.load = ''; b.amt = 0; b.want = 0; b.to = tgt.id; b.back = 0; b.vs = -1; b.vy = 0; b.cap = 0; }
  addLog('zwaard', k === 'hulp' ? `${RN(r)} brengt ${men.length} strijders naar de schepen, om ${tgt.name} te ontzetten` : k === 'ontzet' ? `${men.length} strijders uit ${src.name} gaan over zee om ${tgt.name} te redden` : `In ${src.name} verzamelen zich ${men.length} strijders bij de schepen. Ze gaan de zee over, naar ${tgt.name}`, src.x, src.y, 1); return a;
}
{ const f = raiseArmy; raiseArmy = function (r, foe, w, o = {}) { return f(r, foe, w, o) || seaArmy(r, foe, w, o); }; }

/* ---- on board ---- */
/* somebody has reached the quay, or the piece of beach where his ship lies */
GOALS.inschip = { at(p) { const b = boatOf(p.gi), h = b && homePort(b); if (!b || !b.vl || p.army && p.army !== b.vl || !h || b.st !== 'vloot') return giveUp(p); climb(p, b, h); } };
GOALS.terugboord = { at(p) { const b = boatOf(p.gi); if (!b || b.vl !== p.army || b.st !== 'strand') return giveUp(p); dropGoal(p); p.nap = null; voyage(p, b, 0); p.trip.w = [b.x, b.y]; p.g = 'zeeop'; b.pier.push(p.id); } };
Object.assign(DOING, { inschip: ['loopt naar de schepen', 'gaat aan boord'], terugboord: ['loopt terug naar de schepen', 'gaat aan boord'], zeespring: ['springt aan land', 'springt aan land'] });
const fleetOf = a => a.sea.sh.map(boatOf).filter(Boolean);
/* from the ship onto the beach */
function jumpOff(p, b) { const i = b.crew.indexOf(p.id); if (i >= 0) b.crew.splice(i, 1); voyage(p, b, 2); p.inside = 0; p.x = b.x + rrange(-0.8, 0.8); p.y = b.y; const x = b.lx + 0.5 + rrange(-0.35, 0.35), y = b.ly + 0.5 + rrange(-0.3, 0.3), w = p.trip.w = [x, y]; for (let z = 0; z < 8; z++) { const X = x + rrange(-3.4, 3.4), Y = y + rrange(-2.6, 2.6); if (dist2(X, Y, x, y) > 1.5 && walkable(X, Y) && wayFree(x, y, X, Y)) { w.push(X, Y); break; } } p.g = 'zeespring'; b.pier.push(p.id); }
/* one man leaves the army and stays where he is */
function leaveArmy(a, p) { a.ppl = a.ppl.filter(id => id !== p.id); p.army = 0; p.armed = 0; p.sched = null; p.foe = p.foeA = 0; }
/* these ships sail with army a from the harbour of village t, along this way */
function manFleet(a, sh, t, w, o) {
  a.sea = Object.assign({ st: 'kade', sh: sh.map(b => b.id), ht: t.id, w: w.map(v => Math.round(v * 100) / 100), len: wayLen(w), s: 0, v: Math.min(...sh.map(b => SHIPV[b.r])) * 0.92, lx: 0, ly: 0, path: [], op: {}, t: S.time }, o);
  for (const b of sh) { b.vl = a.id; b.st = 'vloot'; b.load = ''; b.amt = 0; b.want = 0; b.to = a.tgt; b.back = 0; b.vs = -1; b.vy = 0; b.cap = 0; } for (const z of S.animals) if (z.mee === a.id) z.mee = 0;
}
/* a ship that no longer sails with an army goes home by herself */
function shipFree(b, way) { b.vl = 0; b.vs = 0; b.vy = 0; if (b.st === 'vloot' && !(way && way.length > 2)) { const h = homePort(b); if (h && b.bx) { b.path = null; b.go = 0; b.back = 1; b.st = 'lost'; b.t = S.time + 1; return; } } b.go = 0; b.path = null; b.way = way || null; sailHome(b); }

/* the fleet, a few times a second; called instead of armyTick as long as the army is at sea */
function fleetTick(a, dt) {
  a._dt = (a._dt || 0) + dt; if (a._dt < 0.2) return; dt = a._dt; a._dt = 0; const q = a.sea, P = menOf(a).filter(p => p.army === a.id), F1 = fleetOf(a), h = S.tById.has(q.ht) ? harbour(S.tById.get(q.ht)) : null; if (P.length !== a.ppl.length) a.ppl = P.map(p => p.id); q.sh = F1.map(b => b.id); a.n = P.length;
  if (!P.length || !S.rById.has(a.realm)) return disband(a); const t = S.tById.get(a.tgt), w = a.war && S.wars.find(z => z.id === a.war); armyHeart(a, P, dt); if (q.st !== 'aanloop' && (a.war && !w || !t || !F1.length)) return armyTurn(a);
  if (q.st === 'kade' || q.st === 'boord') {
    let x = 0, y = 0, close = 0; for (const p of P) { x += p.x; y += p.y; if (dist2(p.x, p.y, a.mx, a.my) < 64) close++; } a.x = x / P.length; a.y = y / P.length; if (!h || iceAt(h.i)) return armyTurn(a); const T0 = S.time - q.t;
    if (q.st === 'kade') { if (q.haast ? !(close >= P.length * 0.6 && T0 > 2) && T0 < 8 : !(close >= P.length * 0.8 && T0 > 3) && T0 < DAY * 1.1 || HN < 5 || HN > 20) return; const S1 = sailors(S.tById.get(q.ht), h, null); for (const b of F1) { const c = S1.shift(), p = c && c[1]; if (!p) break; b.cap = p.id; dropGoal(p); go(p, ...shipSide(h, b), 'inschip', b.id, 0, 4000); } const N = F1.map(() => 0), full = P.length / F1.reduce((s, b) => s + roomOf(b), 0); let k = 0; for (const p of P) { while (k < F1.length - 1 && N[k] >= Math.max(1, Math.ceil(roomOf(F1[k]) * full))) k++; { q.op[p.id] = F1[k].id; N[k]++; } if (!p.foe) { p.path = null; p.nap = null; p.g = ''; p.t = rnd() * 0.9; } } q.st = 'boord'; q.t = S.time; return; }
    const on = P.filter(p => p.trip && p.trip.boat && p.trip.on === 1).length; if (on < P.length && T0 < (q.haast ? on > P.length * 0.7 ? 3 : 11 : DAY * 0.5)) return; if (on < (q.haast ? 4 : 6)) return armyTurn(a); if (!seaSafe() && T0 < DAY * 1.5) return; for (const p of P) if (!(p.trip && p.trip.boat)) { leaveArmy(a, p); p.path = null; p.g = ''; }
    if (q.haast && !q.rover && !huntWay(a)) return armyTurn(a); a.n0 = a.ppl.length; q.st = 'vaart'; q.t = S.time; q.s = 0; q.v1 = SEAV; for (const b of F1) { b.go = 1; b.bx = b.by = 0; b.trips++; b.vs = -1; b.uit = b.via ? wayBack(b.via) : null; b.via = null; for (const id of b.crew) { const p = S.pById.get(id); if (p) p.pack = Math.max(p.pack || 0, p.army ? 3 : 26); } } seaBook().trips += F1.length; const R = S.rById.get(a.realm), s = S.tById.get(q.ht), one = F1.length === 1;
    if (!q.haast) addLog('schip', `${one ? 'Een schip' : `Een vloot van ${TELW[F1.length] || F1.length} schepen`} uit ${s ? s.name : R.name} vaart uit naar ${t.name}, met ${a.ppl.length} strijders aan boord`, F1[0].x, F1[0].y, 2, a.led); return;
  }
  if (!F1.length) return disband(a); a.x = F1[0].x; a.y = F1[0].y;
  if (q.st === 'vaart') { if (q.v1 !== SEAV) { q.v1 = SEAV; if (!wayOk(q.w)) return armyTurn(a); } if (q.s >= q.len && !q.haast) (a.k === 'blok' ? lieUp : beachRun)(a, F1); return; }
  // on the beach: one after the other they jump off
  let busy = 0; for (const b of F1) { if (b.st !== 'strand') { busy++; continue; } if (b.pier.length) busy++; const id = b.crew.find(id => { const p = S.pById.get(id); return p && p.army === a.id; }); if (!id) continue; busy++; if (S.time < (b.jt || 0)) continue; b.jt = S.time + 0.28 + rnd() * 0.2; jumpOff(S.pById.get(id), b); if (chance(0.5)) fx('splash', b.x, b.y); }
  if (busy && S.time - q.t < DAY * 0.7) return; const R = S.rById.get(a.realm); q.st = 'land'; a.state = 'muster'; a.ask = 1; a.t0 = S.time; a.mx = q.lx; a.my = q.ly; a.path = q.path.slice(); a.x = q.lx; a.y = q.ly;
  addLog('zwaard', first('landing') ? `Voor het eerst steekt een leger de zee over: ${rN(R)} landt bij ${t ? t.name : 'de vijand'}` : `De vloot van ${rN(R)} landt bij ${t ? t.name : 'de vijand'}`, q.lx, q.ly, S.time - (S.said['1elanding'] || 0) < 1 ? BIG(5.2) : 2, a.led); if (!t || a.war && !w) armyTurn(a);
}
/* every ship gets a piece of the beach of her own */
function beachRun(a, F1) {
  const q = a.sea, W = G.W, n = q.w.length, X = q.w[n - 2], Y = q.w[n - 1], reg = G.region[q.ly * W + q.lx], O = []; q.st = 'aanloop'; q.t = S.time;
  for (let k = 0; k < RING.upto(20) && O.length < F1.length; k++) { const x = (X | 0) + RING.dx[k], y = (Y | 0) + RING.dy[k]; if (x < 3 || y < 3 || x > W - 4 || y > G.H - 4 || !shipWater(y * W + x) || O.some(o => Math.abs(o[0] - x) < 3.5 && Math.abs(o[1] - y) < 3)) continue; let l = null; for (let d = 0; d < 4; d++) { const u = x + DIR8[d][0], v = y + DIR8[d][1], j = v * W + u; if (G.region[j] === reg && G.cost[j] > 0 && G.cost[j] < 12 && !G.bld[j]) { l = [u, v]; break; } } if (l && seaClear(X, Y, x + 0.5, y + 0.5, 0.1)) O.push([x, y, l[0], l[1]]); }
  F1.forEach((b, k) => { const o = O[k] || [X | 0, Y | 0, q.lx, q.ly]; b.lx = o[2]; b.ly = o[3]; const e = [o[0] + 0.5 + (o[2] - o[0]) * 0.36, o[1] + 0.5 + (o[3] - o[1]) * 0.3]; if (!seaClear(b.x, b.y, X, Y, 0.3) || !course(b, [X, Y], e)) { b.path = null; b.uit = [X, Y, e[0], e[1]]; b.go = 1; } b.st = 'vloot'; });      /* no straight way: she feels her way along the shore */
}
/* one ship of a fleet, every step (instead of the rest of boatStep) */
function fleetShip(b, dt) {
  const a = S.aById.get(b.vl), q = a && a.sea; if (!q || !q.sh.includes(b.id)) return shipFree(b, null); if (b.v !== SEAV) { b.v = SEAV; const i = (b.y | 0) * G.W + (b.x | 0); if (!shipWater(i)) { const j = nearestTile(b.x, b.y, 30, bigSea); if (j < 0) return aground(b); b.x = j % G.W + 0.5; b.y = ((j / G.W) | 0) + 0.5; } }
  if (q.st === 'vaart' && b.st === 'vloot') { const k = q.sh.indexOf(b.id); if (!k) q.s += q.v * (S.weather.k === 'storm' ? 0.75 : 1) * dt; inLine(b, q, k, dt); } else if (q.st === 'aanloop' && b.st === 'vloot' && (b.path ? boatMove(b, dt) : !b.uit || !b.uit.length || glide(b, b.uit[0], b.uit[1], SHIPV[b.r] * dt) && b.uit.splice(0, 2) && !b.uit.length)) { b.path = null; b.uit = null; b.go = 0; b.st = 'strand'; if (b.lx + 0.5 !== b.x) b.dir = b.lx + 0.5 > b.x ? 1 : -1; fx('splash', b.x, b.y); }
  crewAlong(b);
}
{ const f = boatStep; boatStep = function (b, dt) { if (b.vl) fleetShip(b, dt); else f(b, dt); }; }
/* straight to a point and d further, but never over land; true = she is there. Who is stuck behind a corner is put there after a while */
function glide(b, X, Y, d) {
  const dx = X - b.x, dy = Y - b.y, l = Math.sqrt(dx * dx + dy * dy), ok = (x, y) => shipWater((y | 0) * G.W + (x | 0)); if (Math.abs(dx) > 0.2 * l) b.dir = dx > 0 ? 1 : -1; if (l <= d) { b.x = X; b.y = Y; b.vast = 0; return true; } const ux = dx / l * d, uy = dy / l * d;
  if (ok(b.x + ux, b.y + uy) || !ok(b.x, b.y)) { b.x += ux; b.y += uy; } else if (Math.abs(ux) > d * 0.15 && ok(b.x + ux, b.y)) b.x += ux; else if (Math.abs(uy) > d * 0.15 && ok(b.x, b.y + uy)) b.y += uy; else if ((b.vast = (b.vast || 0) + 1) > 30) { b.x = X; b.y = Y; b.vast = 0; return true; } return false;
}
/* a fleet sails like geese: the leader on the way, the others behind and beside, as far as the water is wide enough */
function inLine(b, q, k, dt) {
  const P = q.w, v = q.v * dt, want = q.s - k * 2.7; if (b.vs < 0) {
    if (b.uit && b.uit.length) { if (glide(b, b.uit[0], b.uit[1], v * 1.3)) b.uit.splice(0, 2); return; }      /* first around the corner of the quay */
    const s0 = b.vs === -3 ? Math.max(0, want) : 0, [X, Y] = wayPoint(P, s0); if (!s0 && want < -dist(b.x, b.y, X, Y)) return; if (glide(b, X, Y, v * 1.3)) b.vs = s0; return;
  }
  b.vs = Math.max(b.vs, Math.min(want, b.vs + v * 1.5)); const [x, y] = wayPoint(P, b.vs), [x1, y1] = wayPoint(P, Math.max(0, b.vs - 1.4)), [x2, y2] = wayPoint(P, Math.min(q.len, b.vs + 1.4)), dx = x2 - x1, dy = y2 - y1, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l, ny = dx / l, side = k ? (k & 1 ? 1 : -1) * (1.15 + 0.6 * k) : 0, clear = z => seaClear(x + nx * z - 1, y + ny * z, x + nx * z + 1, y + ny * z, 0.7);
  const go1 = !side ? 0 : clear(side) ? side : clear(side / 2) ? side / 2 : 0; b.vy += clamp(go1 - b.vy, -1.1 * dt, 1.1 * dt); if (b.vy && !seaClear(x, y, x + nx * b.vy, y + ny * b.vy, 0.2)) b.vy = 0; b.x = x + nx * b.vy; b.y = y + ny * b.vy; if (Math.abs(dx) > 0.25 * l) b.dir = dx > 0 ? 1 : -1;
}

/* ---- home again ---- */
{ const f = armyTurn; armyTurn = function (a, why) { if (a.sea && a.sea.st !== 'huis') { if (a.state !== 'home') fleetTurn(a); } else f(a, why); }; }
function fleetTurn(a) {
  const q = a.sea, F1 = fleetOf(a); if (q.st === 'aanloop') return;       /* first ashore, then they hear it */
  if (q.st === 'kade' || q.st === 'boord') { for (const b of F1) shipFree(b, null); for (const p of menOf(a)) if (!(p.trip && p.trip.boat)) { p.path = null; p.g = ''; } a.sea = null; return disband(a); }
  if (q.st === 'vaart') { const R = S.rById.get(a.realm); if (R) addLog('schip', `De vloot van ${rN(R)} keert om`, a.x, a.y, 1); const W1 = wayCut(q.w, q.s); for (const b of F1) shipFree(b, b.vs < 0 ? null : W1); q.st = 'huis'; a.state = 'home'; a.t1 = S.time; return; }
  leaveBattle(a); liftSiege(a); a.state = 'home'; a.t1 = S.time; q.t = S.time; if (!F1.length) return stranded(a); for (const id of a.ppl) { const p = S.pById.get(id); if (!p || p.army !== a.id || p.trip) continue; p.foe = p.foeA = 0; p.nap = null; p.inside = 0; p.path = null; p.g = ''; p.t = rnd(); }
}
/* back on the beach: when everybody is on board, or when it takes too long, they leave */
function homeTick(a, dt) {
  a._dt = (a._dt || 0) + dt; if (a._dt < 0.3) return; a._dt = 0; const q = a.sea, P = menOf(a).filter(p => p.army === a.id), F1 = fleetOf(a); if (P.length !== a.ppl.length) a.ppl = P.map(p => p.id); q.sh = F1.map(b => b.id); a.n = P.length; if (!P.length && !F1.length || !S.rById.has(a.realm)) return disband(a); if (!F1.length) return stranded(a);
  let x = 0, y = 0, on = 0; for (const p of P) { x += p.x; y += p.y; if (p.trip && p.trip.boat && p.trip.on === 1) on++; } if (P.length) { a.x = x / P.length; a.y = y / P.length; } const T0 = S.time - a.t1; if (on < P.length && (T0 < DAY * 1.2 || T0 < DAY * 2.5 && P.some(p => p.g === 'terugboord' && p.path)) || (!seaSafe() || F1.some(b => b.st !== 'strand')) && T0 < DAY * 4) return;
  for (const p of P) if (!(p.trip && p.trip.boat)) { leaveArmy(a, p); p.path = null; p.g = ''; life(p, 'bleef achter op een vreemde kust'); } for (const b of F1) { b.back = 1; b.trips++; shipFree(b, q.w.slice()); } q.st = 'huis'; a.t1 = S.time; if (!a.ppl.length) disband(a);
}
/* the ships are gone: whoever is left has to make a life here */
function stranded(a) { const R = S.rById.get(a.realm), P = menOf(a); if (P.length > 2 && R) addLog('zwaard', `De schepen zijn weg. ${cap1(TELW[P.length] || '' + P.length)} strijders van ${rN(R)} kunnen niet meer naar huis`, a.x, a.y, 2); for (const p of P) { life(p, 'bleef achter op een vreemde kust'); if (p.job !== 'vorst') leaveTown(p); } disband(a); }
{ const f = armyTick; armyTick = function (a, dt) { const q = a.sea; if (!q || q.st === 'huis') return f(a, dt); if (q.st !== 'land') return fleetTick(a, dt); if (a.state === 'home') return homeTick(a, dt); f(a, dt); }; }
{ const f = armyThink; armyThink = function (p) {
  const a = S.aById.get(p.army), q = a && a.sea; if (q && q.st === 'kade' && !p.foe && dist2(p.x, p.y, a.mx, a.my) > 1200) { const t = S.tById.get(p.town), s = S.tById.get(q.ht), w = t && s && t !== s && routeOf(t, s), l = w && w.length && findPath(p.x, p.y, t.x, t.y, 1400, 3); if (l) { p.path = l.concat(w); p.pi = 0; p.g = 'muster'; p.gi = 0; p.tx = s.x; p.ty = s.y; p.tn = 3; p.tries = 0; p.act = A.WALK; p.inside = 0; return; } }      /* from another village: along the road */
  if (!q || q.st === 'huis' || q.st === 'kade' || q.st === 'land' && a.state !== 'home') return f(p); p.sat = Math.max(p.sat, 30); const h = q.st === 'boord' && S.tById.has(q.ht) ? harbour(S.tById.get(q.ht)) : null, F1 = fleetOf(a); let b = boatOf(q.op[p.id] || 0);
  if (q.st === 'boord') { if (b && h && go(p, ...shipSide(h, b), 'inschip', b.id, 0, 4000)) return; p.g = 'muster'; act(p, A.GUARD, 1 + rnd()); return; }
  if (q.st === 'land') { if (!b || b.vl !== a.id || b.crew.length > roomOf(b) + 3) { b = null; for (const c of F1) if (!b || c.crew.length - roomOf(c) < b.crew.length - roomOf(b)) b = c; if (b) q.op[p.id] = b.id; } if (b && b.st === 'strand') { if (dist2(p.x, p.y, b.lx + 0.5, b.ly + 0.5) < 3) { p.gi = b.id; GOALS.terugboord.at(p); return; } if (go(p, b.lx, b.ly, 'terugboord', b.id, 1, 9000)) return; } }
  p.g = 'march'; act(p, A.GUARD, 1 + rnd());
}; }

/* ------------------------------------------------------------------ peoples on two islands: how they hear of each other, and how it comes to war */
/* sailors of one people have seen the coast of the other */
function seaMeet(r, o, L) {
  if (_hbS !== S || !chance(0.09) || hardNow()) return; for (const [x, y] of chance(0.5) ? [[r, o], [o, r]] : [[o, r], [r, o]]) {
    if (L.dist > 110 + 45 * x.era) continue; const P = warPort(x); if (!P || !P.h.fl || !fleet(P.t.id).some(b => b.trips > 2)) continue; const wn = G.region[P.h.i], t = townsOf(y).filter(t => dist2(t.x, t.y, P.t.x, P.t.y) < 60000).sort((a, b) => dist2(a.x, a.y, P.t.x, P.t.y) - dist2(b.x, b.y, P.t.x, P.t.y)).find(t => nearestTile(t.x, t.y, 16, i => G.region[i] === wn) >= 0); if (!t) continue;
    L.known = 1; L.since = S.time; L.v = clamp(relReasons(r, o).reduce((s, q) => s + q.v, 0) * 0.5, -40, 40); addLog('schip', `Zeelieden uit ${P.t.name} zien rook aan de overkant van het water. Daar ligt ${t.name}, van ${rN(y)}`, t.x, t.y, first('overkant') ? BIG(4.5) : 2); return;
  }
}
/* the same quarrels as over land (pairDay in 36_realm.js), when one of them has ships to do something about it */
function seaQuarrel(r, o, L) {
  if (!(L.v < -30) || L.ally || L.trib || S.time < L.truce || CN > 2 || S.wars.length >= 1 + S.realms.length / 5) return; for (const [x, y] of chance(0.5) ? [[r, o], [o, r]] : [[o, r], [r, o]]) {
    if (x.adults < 14 || x.war || S.time - x.lastWar < YEAR * 9 || pol(x, 'rust') || L.dist > warRange(x) * 0.7) continue; const P = warPort(x); if (!P || !fleet(P.t.id).some(b => b.k === 'oorlog' && b.st !== 'bouw')) continue; const f = S.fById.get(x.faith), str = power(x) / Math.max(4, power(y)); if (str < 0.9 - x.aggro * 0.25) continue;
    const shame = y.race === RACE_GNOME && x.race !== RACE_ORC ? 0.12 : 1, pr = 0.034 * CULT[x.race].start * (0.35 + x.aggro) * (-L.v / 45) * clamp(str, 0.4, 1.8) * (1 + (f ? f.ten.strijd * 0.6 : 0)) * gov(x, 'war') * shame; if (!chance(pr)) continue; seaFlood(P.h.i, warRange(x)); if (!townsOf(y).slice(0, 5).some(t => landNo(t) !== landNo(P.t) && landing(t))) continue; const why = relReasons(r, o).sort((a, b) => a.v - b.v)[0]; declareWar(x, y, why ? why.n : 'machtshonger'); return;       /* nobody begins a war he cannot get to */
  }
}
{ const f = pairDay; pairDay = function (r, o, ts) { f(r, o, ts); const L = relIf(r.id, o.id); if (!L || L.reach || L.war || !r.alive || !o.alive) return; if (!L.known) seaMeet(r, o, L); else seaQuarrel(r, o, L); }; }

/* ------------------------------------------------------------------ for the interface */
/* what a fleet is doing, in a few words; armyInfo().doing (35_war.js) and the card of a ship use it. armyInfo().fleet = [{id, n: name, kind, men}] */
function fleetDoing(a) { const t = S.tById.get(a.tgt), nm = t ? t.name : 'de overkant'; switch (a.sea.st) { case 'kade': return 'verzamelt zich bij de schepen'; case 'boord': return 'gaat aan boord'; case 'vaart': return `vaart over zee naar ${nm}`; case 'aanloop': return `gaat aan land bij ${nm}`; case 'huis': return 'vaart naar huis'; } return a.state === 'home' ? 'gaat terug naar de schepen' : ''; }
{ const f = armyTell; armyTell = function (a) { const o = f(a), q = a.sea; if (!q) return o; const d = fleetDoing(a); if (d) o.doing = d; o.fleet = fleetOf(a).map(b => ({ id: b.id, n: b.n, kind: shipKind(b), men: b.crew.length })); return o; }; }
{ const f = boatLine; boatLine = function (b) { const a = b.vl && S.aById.get(b.vl); if (a && a.sea) { if (b.st === 'strand') return 'Ligt op het strand en wacht op de strijders'; return cap1(fleetDoing(a)); } if (b.k === 'oorlog' && b.st === 'ligt' && !b.dry) return 'Ligt in de haven en houdt de wacht'; return f(b); }; }
{ const f = boatCard; boatCard = function (b) { const o = f(b); if (b.k !== 'oorlog' && !b.vl) return o; let n = 0; for (const id of b.crew) { const p = S.pById.get(id); if (p && p.army) n++; } if (b.k === 'oorlog') o.facts = o.facts.filter(q => q[0] !== 'Vervoerd').concat([['Goed in', WARSHIP[b.r].good]]); o.facts.push(['Strijders aan boord', `${n} van ${roomOf(b)}`]); if (n) o.cargo = `${n} ${n === 1 ? 'strijder' : 'strijders'}`; return o; }; }

/* how the storyteller tells it (js/48_story.js), together with the news of the sea in 37_sea.js */
SEA_TELL.push(
  [/^Voor het eerst steekt een leger de zee over: (.+) landt bij (.+)$/, 'landing', 5.2, m => ({ one: ['voor het eerst', 'stak', `een leger de zee over: ${m[1]} landde bij ${m[2]}`] })],
  [/^De vloot van (.+) landt bij (.+)$/, 'landing', 2.8, m => ({ one: [`de vloot van ${m[1]}`, 'landde', `bij ${m[2]}`] })],
  [/^Een (?:vloot van (\S+) schepen|schip) uit (.+) vaart uit naar (.+), met (\d+) strijders aan boord$/, 'vloot', 2.2, m => ({ one: [m[1] ? `een vloot van ${m[1]} schepen` : 'een schip', 'voer', `uit ${m[2]} naar ${m[3]}, met ${m[4]} strijders aan boord`] })],
  [/^Zeelieden uit (.+) zien rook aan de overkant van het water\. Daar ligt (.+), van (.+)$/, 'overkant', 4.2, m => ({ one: [`zeelieden uit ${m[1]}`, 'zagen', `rook aan de overkant van het water. Daar lag ${m[2]}, van ${m[3]}`] })],
  [/^(.+) laat het eerste (\S+) te water: (.+)$/, 'oorlogsschip', 1.9, m => ({ one: [m[1], 'liet', `het eerste ${m[2]} te water. Het heette ${m[3]}`] })],
  [/^De schepen zijn weg\. (.+) strijders van (.+) kunnen niet meer naar huis$/, 'gestrand', 2.6, m => ({ one: [`${m[1].toLowerCase()} strijders van ${m[2]}`, 'konden', 'niet meer naar huis, want hun schepen waren weg'] })],
);
