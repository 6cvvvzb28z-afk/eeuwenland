'use strict';
/* Blockade (skipper Sietske). In a war a realm can send a few warships to lie before a harbour of the enemy. As long as they lie there village.block is the time of now (seaShut in 37_sea.js, and the league of
   trading towns in 45_hanze.js looks at it too): nobody sails out to fish or to trade, ships of the enemy that come home are taken, others are sent away, and a besieged town gets no bread over the sea.

   The fleet is an army like in 37_vloot.js, with army.k = 'blok' and army.bw = the war (army.war stays 0, so that it does not stand in the way of a real army of the same realm).
     army.sea.st = 'blok' while it lies there, .sinds = since when; ship.lx, ly = the place of every ship in the row, ship.prooi = the ship she goes after
   It ends with the war, with the winter, when the town changes hands, after about a week (longer when the town is besieged too), or when the enemy beats it at sea (seaDefence in 37_zeeslag.js). */

/* once a day for both sides of a war: is there a harbour that is worth closing? */
function wantBlock(w, r, foe) {
  if (!r || !foe || r.mini || foe.mini || r.adults < 16 || hardNow() || !seaSafe() || S.time < (r.blokT || 0) || S.armies.some(a => a.realm === r.id && a.k === 'blok')) return null; r.blokT = S.time + DAY * 0.7;
  const P = warPort(r), sh = P ? fleet(P.t.id).filter(b => b.k === 'oorlog' && warReady(b)) : []; if (!sh.length) return null; let t = null, bs = 0, held = 0;
  for (const o of townsOf(foe)) { const h = harbour(o), a = o.siege && S.aById.get(o.siege), mine = a && a.realm === r.id ? 1 : 0, v = mine * 9 + o.people.length / 60 + (bondOf(o) ? 0.6 : 0); if (h && h.port && v > bs) { bs = v; t = o; held = mine; } } if (!t) return null;
  if (held) { if (!chance(0.8)) return null; } else { if (S.time - w.start < DAY * 1.2 || sh.length < 2 || !chance(0.14 + r.aggro * 0.12)) return null; let n = 0; for (const b of S.boats) if (b.realm === foe.id && b.k === 'oorlog' && b.st !== 'bouw') n++; if (n >= sh.length) return null; }
  return sendBlock(r, foe, w, P, t, sh);
}
{ const f = warDay; warDay = function (w) { f(w); if (S.wars.includes(w)) for (const [x, y] of [[w.a, w.b], [w.b, w.a]]) wantBlock(w, S.rById.get(x), S.rById.get(y)); }; }
function sendBlock(r, foe, w, P, t, sh) {
  const h = P.h, g = harbour(t), men = seaLevy(r, P.t, landNo(P.t)).filter(p => dist2(p.x, p.y, h.qx, h.qy) < 1600).slice(0, Math.min(28, sh.length * 6)); if (men.length < 5 || !g) return null; if (men.length < sh.length * 3) sh = sh.slice(0, Math.floor(men.length / 3));
  seaFlood(h.i, warRange(r) * 1.5); const T1 = seaTrace(g.i); if (!T1) return null; const P1 = seaPull(T1), all = wayLen(P1); let s1 = 0, bv = -1e9;
  /* not too close to the quay, and where the water is wide */
  for (let s = Math.max(5, all - 16); s <= all - 6; s += 1.5) { const [x, y] = wayPoint(P1, s); let v = 0; for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (inb(x + i | 0, y + j | 0) && shipWater((y + j | 0) * G.W + (x + i | 0))) v++; v -= Math.abs(all - 10 - s) * 0.6; if (v > bv) { bv = v; s1 = s; } } if (!s1) return null;
  const a = mkArmy(r, foe, null, 'blok', P.t, t, men, [h.qy * G.W + h.qx]); a.bw = w.id; a.mx = a.cx = h.qx; a.my = a.cy = h.qy; manFleet(a, sh, P.t, wayCut(P1, s1).concat(wayPoint(P1, s1)));
  addLog('zwaard', `In ${P.t.name} gaan ${men.length} strijders aan boord. Ze moeten de haven van ${t.name} afsluiten`, P.t.x, P.t.y, 1); return a;
}
/* they have arrived: every ship gets a place in a row across the way into the harbour */
function lieUp(a, F1) {
  const q = a.sea, n = q.w.length, X = q.w[n - 2], Y = q.w[n - 1], [x0, y0] = wayPoint(q.w, Math.max(0, q.len - 4)), l = dist(x0, y0, X, Y) || 1, nx = -(Y - y0) / l, ny = (X - x0) / l, t = S.tById.get(a.tgt), R = S.rById.get(a.realm); q.st = 'blok'; q.t = S.time; q.weer = S.time + DAY * 0.3;
  F1.forEach((b, k) => { let u = (k - (F1.length - 1) / 2) * 3.9; while (Math.abs(u) > 0.3 && !seaClear(X, Y, X + nx * u, Y + ny * u, 0.8)) u *= 0.7; b.lx = r2n(X + nx * u); b.ly = r2n(Y + ny * u); b.vs = 0; b.prooi = 0; });
  if (q.sinds) return; q.sinds = S.time; if (t && R) addLog('schip', `De vloot van ${rN(R)} sluit de haven van ${t.name} af`, X, Y, first('blokkade') ? BIG(4) : 2.6, a.led);
}
/* a few times a second, as long as they lie there */
function blockTick(a, dt) {
  a._dt = (a._dt || 0) + dt; if (a._dt < 0.25) return; a._dt = 0; const q = a.sea, P = menOf(a), F1 = fleetOf(a), t = S.tById.get(a.tgt), R = S.rById.get(a.realm), h = t && harbour(t); if (P.length !== a.ppl.length) a.ppl = P.map(p => p.id); q.sh = F1.map(b => b.id); a.n = P.length; if (!F1.length) return disband(a); a.x = F1[0].x; a.y = F1[0].y;
  const k = t && t.siege && S.aById.get(t.siege), held = k && k.realm === a.realm; if (!R || !h || !h.port || !S.wars.some(z => z.id === a.bw) || !atWar(a.realm, t.realm) || hardNow() || iceAt(h.i) || P.length < F1.length * 2 || S.time - q.sinds > DAY * (held ? 15 : 8)) return blockEnds(a, t, R); if (q.v1 !== SEAV) { q.v1 = SEAV; if (!wayOk(q.w)) return blockEnds(a, t, R); }
  t.block = S.time; if (S.time > q.weer) { q.weer = S.time + DAY * 0.8; seaDefence(a); if (q.st !== 'blok') return; }      /* every day they may try to break out */
  for (const c of S.boats) {
    if (c.vl || c.sink || c.hid || c.dry || c.k !== 'koopman' && c.k !== 'visser' || c.st !== 'vaart' && c.st !== 'vist' && c.st !== 'zoekt') continue; const d = dist2(c.x, c.y, a.x, a.y); if (d > 330) continue;
    if (atWar(c.realm, a.realm)) { if (F1.some(b => b.prooi === c.id)) continue; let b = null, bd = 1e9; for (const f of F1) if (!f.prooi) { const e = dist2(f.x, f.y, c.x, c.y); if (e < bd) { bd = e; b = f; } } if (b) b.prooi = c.id; }
    else if (c.k === 'koopman' && c.to === t.id && !c.back && c.st === 'vaart' && d < 170) { sailHome(c); addLog('schip', `${opZin(c.n)} mag de haven van ${t.name} niet in`, c.x, c.y, 1); }
  }
}
function blockEnds(a, t, R) { if (t && R && seaShut(t)) { t.block = S.time - DAY * 0.8; if (S.rById.has(t.realm) && t.realm !== a.realm) addLog('schip', `De vloot van ${rN(R)} vaart weg. De haven van ${t.name} is weer open`, a.x, a.y, 1.6); } for (const b of fleetOf(a)) b.prooi = 0; homeFleet(a); }
/* a ship of the enemy ran into them: the crew swims ashore. Two men sail the ship home, and a fishing boat goes down */
function takePrize(a, b, c) {
  const R = S.rById.get(a.realm), src = S.tById.get(a.sea.ht), n = Math.floor(c.amt || 0), M = b.crew.map(id => S.pById.get(id)).filter(p => p && p.army === a.id && p.id !== a.led); fx('hit', c.x, c.y - 0.3);
  if (R) addLog('schip', `De vloot van ${rN(R)} neemt ${inZin(c.n)}${c.k !== 'visser' && n > 4 && RES[c.load] ? `, met ${n} ${RES[c.load].toLowerCase()}` : ''}`, c.x, c.y, c.k === 'visser' ? 1 : 1.6); if (c.k === 'visser' || !src || M.length < 4) { c.fire = 0.6; return goDown(c, 'verdronken'); }
  for (const id of c.crew.concat(c.pier)) { const p = S.pById.get(id); if (p) overboard(p, c); } c.crew.length = c.pier.length = 0; c.realm = a.realm; c.home = src.id; c.to = src.id; c.way = null; c.path = null; c.won = 1; _bm = null; for (const p of M.slice(0, 2)) { b.crew.splice(b.crew.indexOf(p.id), 1); leaveArmy(a, p); voyage(p, c, 1); p.inside = c.id; c.crew.push(p.id); } c.cap = c.crew[0]; sailHome(c);
}
/* up and down before the harbour, and after whoever comes near */
function onGuard(a, b, dt) {
  const c = b.prooi ? boatOf(b.prooi) : null; if (b.prooi && (!c || c.sink || c.vl || c.dry || c.st === 'ligt' || !atWar(c.realm, b.realm) || dist2(c.x, c.y, b.lx, b.ly) > 420)) b.prooi = 0;
  if (b.prooi) { if (Math.abs(c.x - b.x) < 2.1 && Math.abs(c.y - b.y) < 1.4) { b.prooi = 0; takePrize(a, b, c); return; } b.dir = c.x > b.x ? 1 : -1; if (steer(b, c.x - b.dir * 1.3, c.y, 1.6, dt) && Math.abs(c.x - b.x) > 2.1) b.prooi = 0; return; }
  const u = S.time * 0.07 + b.id, far = dist2(b.x, b.y, b.lx, b.ly) > 9; if (!far) b.dir = Math.cos(u) > 0 ? 1 : -1; else b.dir = b.lx > b.x ? 1 : -1; if (steer(b, b.lx + Math.sin(u) * 1.5, b.ly, far ? 1 : 0.25, dt)) b.go = 0;
}

/* ---- hooks: what is different while a fleet lies before a harbour ---- */
{ const f = fleetTick; fleetTick = function (a, dt) { if (a.sea.st === 'blok') blockTick(a, dt); else f(a, dt); }; }
{ const f = fleetShip; fleetShip = function (b, dt) { f(b, dt); const a = b.vl && !b.gone && !b.sink && !b.sb && S.aById.get(b.vl); if (a && a.sea && a.sea.st === 'blok') onGuard(a, b, dt); }; }
{ const f = fleetTurn; fleetTurn = function (a) { if (a.sea.st === 'blok') return blockEnds(a, S.tById.get(a.tgt), S.rById.get(a.realm)); f(a); }; }
{ const f = fleetDoing; fleetDoing = function (a) { if (a.k === 'blok') { const t = S.tById.get(a.tgt), nm = t ? t.name : 'de vijand'; if (a.sea.st === 'blok') return `sluit de haven van ${nm} af`; if (a.sea.st === 'vaart') return `vaart naar de haven van ${nm}`; } return f(a); }; }
ARMY_KIND.blok = 'Blokkade';
/* siegeInfo().sea = '' | 'open' | 'dicht', and .seaLine says it in one sentence: does bread come over the sea? */
{ const f = siegeInfo; siegeInfo = function (q) { const o = f(q), t = o && S.tById.get(o.townId), h = t && harbour(t); if (!o) return o; o.sea = !h || !h.port ? '' : seaShut(t) ? 'dicht' : 'open'; o.seaLine = o.sea === 'dicht' ? 'De haven is afgesloten' : o.sea ? 'Over zee kan nog brood komen' : ''; return o; }; }
SEA_TELL.push(
  [/^De vloot van (.+) sluit de haven van (.+) af$/, 'blokkade', 2.8, m => ({ one: [`de vloot van ${m[1]}`, 'sloot', `de haven van ${m[2]} af. Niemand kon er nog in of uit`] })],
  [/^De vloot van (.+) vaart weg\. De haven van (.+) is weer open$/, 'blokkade', 1.6, m => ({ one: [`de vloot van ${m[1]}`, 'voer', `weg, en de haven van ${m[2]} ging weer open`] })],
  [/^(.+) uit (.+) brengt brood naar het belegerde (.+)\. Op de kade wordt gejuicht$/, 'broodschip', 2.3, m => ({ one: [`${m[1]} uit ${m[2]}`, 'bracht', `brood naar het belegerde ${m[3]}`] })],
  [/^De vloot van (.+) neemt (.+?)(?:, met (\d+) (\S+))?$/, 'prijs', 1.4, m => ({ one: [`de vloot van ${m[1]}`, 'nam', `${m[2]}${m[3] ? ` met ${m[3]} ${m[4]} aan boord` : ''}`] })],
);
