'use strict';
/* Battles at sea (skipper Sietske). Two fleets draw up in lines, arrows and stranger things fly over the water, ships ram and hook on to each other, burn, and go down slowly while the crew swims for its life.
   How an army gets on board and sails is in 37_vloot.js; the pictures are in 69_zeeslag.js.

   S.seabat: {id, x, y: the middle, mx, my: where the ships are now, h: half the distance between the lines, ph: 0 they draw up | 1 they shoot | 2 the fight | 3 one side flees, t: start of the phase, t0, war, tn: village, name,
     sd: [side, side], sh: things in the air [{k, i: the ship it came from, x, y, u, v, t0, t1}], lose}
     side = {r: realm, a: its army, d: 1 looks east or -1 looks west, sh: [ids of its ships], n0: ships, m0: men, w0: strength at the start, dead, wet: went into the water, sunk, taken, ran}
   ship.sb = the battle she is in, hp = what is left of her hull (hullMax at most), fire 0..1, hook = the ship she is fast to, over = how many of her men stand on the other deck, sink = since when she goes down
   person.trip = {k: 'zwem', x, y: the shore he swims to, b: a ship that may pick him up, n: name of the ship that sank}
   S.wrecks: {x, y, t, r: people, n: name of the ship, k: what kind of ship, v: of whom (as in a sentence), s: the battle or '', br: 1 = burnt, m: 1 = the mast sticks out}: what is left of a ship, seen for a few years
   S.seaOld: the last twenty battles: {id, name, t, x, y, won: 0 or 1 (which side), sides: [{r: realm, nm: its name as in a sentence, ships, sunk, taken, m0: men, dead}]}
   seaBattleInfo(id or battle) tells the interface how it goes, in the same shape as battleInfo in 35_battle.js. */

/* SEAFOLK: what a crew of this people is worth in a battle at sea, so that nobody always wins (found by letting them fight, test/zeeslag.js) */
/* hull = how much she can take, v = pace in a battle, keep = how far she likes to stay from the enemy (0 = she wants to board), shot = how well her archers shoot, cover = what part of the arrows hits somebody,
   ram = blow of the bow, gun = {k: what flies, cd: seconds between two shots, lo, hi: damage to the hull, far: reach} */
const SHIPWAR = [
  { hull: 104, v: 1, keep: 3.8, shot: 1.35, cover: 0.7, ram: 0 },
  { hull: 78, v: 1.32, keep: 5.8, shot: 1.3, cover: 1, ram: 0 },
  { hull: 122, v: 0.8, keep: 4.8, shot: 0.8, cover: 0.7, ram: 0, gun: { k: 'kogel', cd: 5.2, lo: 12, hi: 22, far: 9 } },
  { hull: 94, v: 1.28, keep: 0, shot: 0.9, cover: 0.95, ram: 38 },
  { hull: 86, v: 1.06, keep: 4.4, shot: 1.15, cover: 0.9, ram: 0, gun: { k: 'korf', cd: 4.3, lo: 0, hi: 2, far: 8.5 } },
], SEAFOLK = [1.38, 1.39, 0.64, 0.66, 1.7], MERCHANT = { hull: 62, v: 0.9, keep: 9, shot: 0.8, cover: 1, ram: 0 }, ROVERSHIP = { hull: 92, v: 1.25, keep: 0, shot: 0.9, cover: 0.9, ram: 0 };      /* pirates want to board */
const HULL_L = [0.95, 1, 0.95, 1.25, 0.8], sideBy = (b, e) => HULL_L[b.r] + HULL_L[e.r];      /* half the length of a ship on the screen; two ships that lie bow to bow are so far apart */
const eager = b => b.k === 'oorlog' && !SHIPWAR[b.r].keep;      /* does not wait for the arrows but rows straight at them */
const warOfShip = b => b.k === 'oorlog' ? SHIPWAR[b.r] : b.k === 'rover' ? ROVERSHIP : MERCHANT, hullMax = b => Math.round(warOfShip(b).hull * (1 + 0.1 * (b.era || 0))), hullNow = b => b.hp === undefined ? hullMax(b) : b.hp;
const seaBat = id => { const L = S.seabat; if (L) for (const b of L) if (b.id === id) return b; return null; };
/* the fighters who are still on their feet on this ship */
function deckMen(b) { const o = []; for (const id of b.crew) { const p = S.pById.get(id); if (p && !p.dead && (p.army || b.k === 'rover')) o.push(p); } return o; }
function shipMight(b) { const R = S.rById.get(b.realm); let m = b.k === 'oorlog' ? 2 : 0.5; for (const p of deckMen(b)) m += lineMight(p, R); return m * (0.45 + 0.55 * hullNow(b) / hullMax(b)); }
const sideShips = s => { const o = []; for (const id of s.sh) { const b = boatOf(id); if (b && b.sb && !b.sink) o.push(b); } return o; };
const sideMight = s => sideShips(s).reduce((v, b) => v + shipMight(b), 0);

/* ------------------------------------------------------------------ how it begins */
/* the most open piece of water near x, y */
function openWater(x, y) {
  let best = null, bv = -1; for (let j = -10; j <= 10; j += 2) for (let i = -12; i <= 12; i += 2) {
    const X = Math.round(clamp(x + i, 14, G.W - 15)), Y = Math.round(clamp(y + j, 10, G.H - 11)); let v = 0, n = 0; for (let q = -6; q <= 6; q += 2) for (let k = -9; k <= 9; k += 2) { n++; const t = (Y + q) * G.W + X + k; if (shipWater(t) && G.road[t] !== 3) v++; } v = v / n - (Math.abs(i) + Math.abs(j)) * 0.012; if (v > bv && seaClear(x, y, X + 0.5, Y + 0.5, 0)) { bv = v; best = { x: X + 0.5, y: Y + 0.5, v }; }
  } return best;
}
/* the battle itself: sd = the two sides, lists = their ships, which get their places in two rows. No row is straight: the two ships of a pair lie right opposite each other, but every next pair lies
   1 to 1.5 tiles more to one side, and the room between the pairs differs (hash2 on the number of the battle, so that it stays the same after loading) */
function battleAt(f, name, tn, war, sd, lists) {
  const b = { id: S.nid++, x: f.x, y: f.y, h: 6.4, ph: 0, t: S.time, t0: S.time, war, tn, name, sd, sh: [], sc: 0, lose: -1 }; if (!S.seabat) S.seabat = []; S.seabat.push(b);
  lists.forEach((L, s) => { L.sort((p, q) => (q.k === 'oorlog') - (p.k === 'oorlog')); const n = L.filter(c => c.k === 'oorlog').length || L.length, Y = [0]; for (let k = 1; k < n; k++) Y.push(Y[k - 1] + 3.2 + hash2(b.id, 40 + k) * 1.1); let i = 0, m = 0; for (const c of L) { const back = c.k !== 'oorlog' && n !== L.length; c.sb = b.id; c.path = null; c.go = 1; c.hook = 0; c.over = 0; c.foe = 0; c.gt = 1.5 + rnd() * 3; c.cd = rnd(); if (c.hp === undefined) c.hp = hullMax(c); c.sx = back ? -b.sd[s].d * 4 : (i & 1 ? 0.5 : -0.5) * (1 + hash2(b.id, i) * 0.5); c.sy = back ? (m++ - (L.length - n - 1) / 2) * 3.2 : Y[i++] - Y[n - 1] / 2; c.st = 'vloot'; } b.sd[s].w0 = sideMight(b.sd[s]); }); const [P, Q] = lists; P.forEach((c, k) => { const e = Q[k]; if (e) { c.foe = e.id; e.foe = c.id; } }); return b;      /* everybody begins with the ship right in front of her */
}
/* a and e = two armies on the water. false = there is no room for it here */
function seaBattle(a, e) {
  if (a.sb || e.sb || S.time < Math.max(a.nosb || 0, e.nosb || 0)) return false; const A1 = fleetOf(a), B1 = fleetOf(e); if (!A1.length || !B1.length) return false; const f = openWater((A1[0].x + B1[0].x) / 2, (A1[0].y + B1[0].y) / 2); if (!f || f.v < 0.5) { a.nosb = e.nosb = S.time + 4; return false; }
  let t = null, bd = 6400; for (const q of S.towns) { const d = dist2(q.x, q.y, f.x, f.y) - q.people.length * 3; if (d < bd) { bd = d; t = q; } } const tn = t ? t.name : 'open zee', k = S.said['zeeslag ' + tn] = (S.said['zeeslag ' + tn] || 0) + 1, west = A1[0].x <= B1[0].x;
  const side = (q, L, d) => ({ r: q.realm, a: q.id, d, sh: L.map(b => b.id), n0: L.length, m0: q.ppl.length, w0: 0, dead: 0, wet: 0, sunk: 0, taken: 0, ran: 0, lk: (0.92 + rnd() * 0.16) * (S.rById.has(q.realm) ? SEAFOLK[S.rById.get(q.realm).race] : 1) });
  const b = battleAt(f, `${ORDE[k] || (k > 1 ? k + 'e ' : '')}Zeeslag ${t ? 'bij ' : 'op '}${tn}`, tn, a.war || e.war || a.bw || e.bw || 0, [side(a, A1, west ? 1 : -1), side(e, B1, west ? -1 : 1)], [A1, B1]);
  for (const q of [a, e]) { q.sb = b.id; q.sea.st = 'slag'; q.sea.t = S.time; } const R = b.sd.map(s => S.rById.get(s.r)); if (R[0] && R[1]) addLog('schip', `${t ? 'Bij ' + tn : 'Op open zee'} varen de vloten van ${rN(R[0])} en ${rN(R[1])} recht op elkaar af`, f.x, f.y, 2); return true;
}

/* ------------------------------------------------------------------ the fight */
/* a ship steers for a point; true = there. She keeps off the land */
function steer(b, x, y, v, dt) {
  const dx = x - b.x, dy = y - b.y, l = Math.sqrt(dx * dx + dy * dy), d = SHIPV[b.r] * v * dt; if (l <= Math.max(d, 0.08)) { if (seaClear(x, y, x, y, 0)) { b.x = x; b.y = y; } return true; } const ux = dx / l * d, uy = dy / l * d, ok = (X, Y) => seaClear(X - 0.9, Y, X + 0.9, Y, 0);
  if (ok(b.x + ux, b.y + uy)) { b.x += ux; b.y += uy; } else if (ok(b.x + ux, b.y)) b.x += ux; else if (ok(b.x, b.y + uy)) b.y += uy; else return true; b.go = 1; return false;
}
const inAir = (b, k, p, q, secs) => { if (b.sh.length < 30) b.sh.push({ k, i: p.id, x: r2n(p.x), y: r2n(p.y), u: r2n(q.x + rrange(-0.9, 0.9)), v: r2n(q.y), t0: S.time, t1: S.time + secs }); };
/* the blow of p on q, by the rules of the field (35_battle.js); k = how hard. Counts who falls */
function seaBlow(B, s, p, q, k) { if (p.dead || q.dead) return; q.bt = null; fieldBlow(p, q, k * B.sd[s].lk); if (q.dead) { const o = B.sd[1 - s], w = B.war && S.wars.find(w => w.id === B.war); o.dead++; S.killed++; if (w) { if (w.a === o.r) w.la++; else if (w.b === o.r) w.lb++; } const a = S.aById.get(B.sd[s].a); if (a) a.kills = (a.kills || 0) + 1; } }
/* one ship: where she goes, whom she shoots at */
function shipFight(B, s, b, dt) {
  if (!B.sd[s].sh.includes(b.id)) return;      /* she changed hands a moment ago */
  const S1 = B.sd[s], W1 = warOfShip(b), foes = sideShips(B.sd[1 - s]); let e = boatOf(b.foe); if (!e || !e.sb || e.sink || chance(0.05 * dt)) { e = null; let bd = 1e9; for (const c of foes) { const d = dist(b.x, b.y, c.x, c.y) + Math.abs(b.y - c.y) * 0.5 + (c.k === 'oorlog' ? 0 : W1.keep ? 5 : 1) + (c.hook && c.hook !== b.id ? 2.5 : 0) + (c.won ? 4 : 0); if (d < bd) { bd = d; e = c; } } b.foe = e ? e.id : 0; } if (!e) return;
  const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy); if (!b.hook) b.dir = dx > 0 ? 1 : -1; const men = deckMen(b), far1 = men.filter(p => { const U = unitOf(p); return U && U.rng > 3; });
  if (b.hook) { const h = boatOf(b.hook); if (!h || !h.sb || h.sink) { b.hook = 0; b.over = 0; } else if (b.id < h.id) return melee(B, s, b, h, dt); else return; }
  if (B.ph === 2) {
    const inX = x => clamp(x, B.x - 9, B.x + 9), inY = y => clamp(y, B.y - 7, B.y + 7);      /* nobody sails away from the battle by accident */
    const slow = b.bees > S.time ? 0.3 : 1;      /* nobody rows with bees in his collar */
    const foe = deckMen(e).length, board = !W1.keep || W1.keep < 4 && men.length > foe * 1.25 && men.length > 2; if ((b.k === 'oorlog' || b.k === 'rover') && board && !e.hook) { const near1 = sideBy(b, e); if (Math.abs(dx) < near1 + 0.35 && Math.abs(dy) < 1.2) { if (slow === 1) hookOn(B, s, b, e, W1); } else steer(b, e.x - Math.sign(dx || 1) * near1, e.y + 0.05, W1.v * (W1.ram ? 1.45 : 1.05) * slow, dt); }
    else if (d > W1.keep + 0.8) steer(b, e.x, e.y, W1.v * 0.75 * slow, dt); else if (d < W1.keep - 0.9) steer(b, inX(b.x - dx / d * 3), inY(b.y + (Math.abs(b.x - B.x) > 8 ? 3 : 1.4) * (dy > 0 ? -1 : 1)), W1.v * 0.8 * slow, dt);
  }
  if (S.weather.k === 'storm') return;       /* nobody can aim in a storm */
  b.cd -= dt; if (b.cd <= 0 && d < 8.5 && far1.length) { b.cd = 0.55 + rnd() * 0.5; const n = Math.min(3, 1 + (far1.length / 4 | 0)), T1 = deckMen(e), C = warOfShip(e).cover * (wetHere(b.x, b.y) ? 0.6 : 1) * (d > 6 ? 0.7 : 1); for (let k = 0; k < n; k++) { const p = pick(far1); fx('arrow', b.x + rrange(-0.8, 0.8), b.y - 0.35, e.x + rrange(-0.9, 0.9), e.y - 0.3); if ((b.era || 0) > 0 && chance(0.012 * W1.shot) && !wetHere(e.x, e.y)) { e.fire = Math.max(e.fire || 0, 0.22); fx('flame', e.x, e.y); } if (T1.length && chance(0.42 * C * W1.shot)) seaBlow(B, s, p, pick(T1), 0.7); } }
  const g = b.k === 'oorlog' && W1.gun; if (g && d < g.far && men.length) { b.gt -= dt; if (b.gt <= 0) { b.gt = g.cd * rrange(0.85, 1.2) / (1 + 0.08 * (b.era || 0)); const T1 = Math.max(0.35, d / 9); inAir(B, g.k, b, e, T1); fx(g.k === 'kogel' ? 'dust' : 'leaf', b.x + b.dir * 0.8, b.y - 0.4); B.sh[B.sh.length - 1].hit = chance(0.62 - d * 0.02) ? e.id : 0; B.sh[B.sh.length - 1].n = rrange(g.lo, g.hi); B.sh[B.sh.length - 1].s = s; } }
}
/* she runs into the other ship and throws her hooks */
function hookOn(B, s, b, e, W1) {
  if (W1.ram) { const n = W1.ram * rrange(0.75, 1.25) * (1 + 0.1 * (b.era || 0)); e.hp -= n; b.hp -= n * 0.18; fx('splash', (b.x + e.x) / 2, b.y); fx('dust', (b.x + e.x) / 2, b.y - 0.3); if (!B.ram) { B.ram = 1; addLog('schip', `${opZin(b.n)} boort zich in ${inZin(e.n)}`, e.x, e.y, 1); } }
  b.hook = e.id; e.hook = b.id; b.foe = e.id; e.foe = b.id; b.dir = e.x > b.x ? 1 : -1; b.over = e.over = 0;
}
/* two ships side by side: everybody hits whoever is in front of him, and the strongest jump over */
function melee(B, s, b, h, dt) {
  const A1 = deckMen(b), H1 = deckMen(h); if (!A1.length || !H1.length) { if (A1.length || H1.length) takeShip(B, A1.length ? s : 1 - s, A1.length ? b : h, A1.length ? h : b); else { b.hook = h.hook = 0; } return; } b.cd -= dt; if (b.cd > 0) return; b.cd = 0.5 + rnd() * 0.35;
  const k = Math.min(6, Math.max(2, (A1.length + H1.length) / 4 | 0)); for (let i = 0; i < k; i++) { const p = pick(A1), q = pick(H1); if (p.dead || q.dead) continue; fx('hit', (b.x + h.x) / 2 + rrange(-0.8, 0.8), (b.y + h.y) / 2 - 0.3); if (chance(0.6)) seaBlow(B, s, p, q, 0.36); if (!q.dead && chance(0.6)) seaBlow(B, 1 - s, q, p, 0.36); if (chance(0.09)) { if (chance(0.5)) overboard(p, b, B); else overboard(q, h, B); } }
  const x = shipMight(b), y = shipMight(h), n = A1.length, m = H1.length; b.over = x > y * 1.15 ? Math.min(4, Math.round((x / y - 1) * 4) + 1) : 0; h.over = y > x * 1.15 ? Math.min(4, Math.round((y / x - 1) * 4) + 1) : 0;
  if (m < 3 && y < x * 0.35 && chance(0.4)) takeShip(B, s, b, h); else if (n < 3 && x < y * 0.35 && chance(0.4)) takeShip(B, 1 - s, h, b);
}
/* nobody fights on: the ship changes hands, and whoever is left on her goes along as a prisoner */
function takeShip(B, s, b, h) {
  if (b.k === 'rover') return goDown(h); if (h.k === 'rover') h.k = 'koopman';      /* pirates have no men to spare for a second ship */
  const W1 = B.sd[s], L = B.sd[1 - s], R = S.rById.get(W1.r), p = S.pById.get(b.crew[0]), home = S.tById.get(b.home); L.taken++; b.hook = h.hook = 0; b.over = h.over = 0; const a = S.aById.get(L.a), z = S.aById.get(W1.a); L.sh = L.sh.filter(id => id !== h.id); W1.sh.push(h.id); if (a && a.sea) a.sea.sh = a.sea.sh.filter(id => id !== h.id);
  for (const id of h.crew) { const q = S.pById.get(id); if (!q) continue; if (q.army && a) leaveArmy(a, q); q.spare = S.time + DAY * 2; life(q, `werd gevangen genomen op ${inZin(h.n)}`); } h.realm = W1.r; if (home) h.home = home.id; h.vl = W1.a; h.won = 1; h.fire = 0; h.st = 'vloot'; _bm = null; if (z && z.sea) z.sea.sh.push(h.id); const M = deckMen(b); for (let k = 0; k < Math.min(2, M.length - 2); k++) { const q = M[M.length - 1 - k]; b.crew.splice(b.crew.indexOf(q.id), 1); voyage(q, h, 1); q.inside = h.id; h.crew.push(q.id); if (z && z.sea) z.sea.op[q.id] = h.id; }
  if (R) addLog('schip', `${RN(R)} verovert ${inZin(h.n)}`, h.x, h.y, 1, p ? p.id : 0); fx('done', h.x, h.y);
}
/* what flies comes down */
function landShots(B) {
  for (let i = B.sh.length - 1; i >= 0; i--) { const q = B.sh[i]; if (S.time < q.t1) continue; B.sh.splice(i, 1); const e = q.hit && boatOf(q.hit); if (!e || !e.sb || e.sink) { if (q.k === 'kogel') fx('splash', q.u, q.v); continue; }
    if (q.k === 'kogel') { e.hp -= q.n; fx('dust', e.x, e.y - 0.3); if (chance(0.14)) e.fire = Math.max(e.fire || 0, 0.25); if (chance(0.3)) { const L = deckMen(e); if (L.length) overboard(pick(L), e, B); } }
    else { e.cd = Math.max(e.cd || 0, 3.4); e.gt = Math.max(e.gt || 0, 4); e.bees = S.time + 4; let n = 0; for (const p of deckMen(e)) { p.hp = Math.max(1, p.hp - 1); if (n < 3 && chance(0.18)) { n++; overboard(p, e, B); } } if (n && !B.bees) { B.bees = 1; const R = S.rById.get(B.sd[1 - q.s].r); if (R) addLog('schip', `Een bijenkorf valt op het dek van ${inZin(e.n)}. De mannen van ${rN(R)} springen in zee`, e.x, e.y, 1); } } }
}
/* fire on board: a strong crew puts it out, a weak one jumps */
function shipBurn(b, dt) { if (!b.fire) return; const n = b.crew.length; b.fire = clamp(b.fire + dt * (0.055 - 0.011 * Math.min(9, n) - (wetHere(b.x, b.y) ? 0.05 : 0)), 0, 1); b.hp = hullNow(b) - dt * b.fire * 9; if (b.fire < 0.02) b.fire = 0; }
/* a hull with a hole in it: she takes in water, and nobody has time to bail */
function shipLeak(b, dt) { const u = hullNow(b) / hullMax(b); if (u < 0.55) b.hp -= dt * (0.6 + (0.55 - u) * 5); }
/* a wreck in the middle of a harbour is cleared away */
const nearQuay = (x, y) => _hbS === S && [...HB.values()].some(h => h && h.port && dist2(h.qx, h.qy, x, y) < 81);
/* she goes down: everybody jumps, and the ship sinks slowly away */
function goDown(b, why) {
  if (b.sink) return; const B = b.sb && seaBat(b.sb), s = B ? B.sd.findIndex(q => q.sh.includes(b.id)) : -1, h = boatOf(b.hook); if (h) { h.hook = 0; h.over = 0; } b.hook = 0; b.over = 0; b.hp = 0; b.sink = S.time; b.go = 0; b.path = null; b.st = 'zinkt'; b.t = S.time + 9; if (s >= 0) B.sd[s].sunk++; seaBook().gone++; fx('splash', b.x - 0.8, b.y); fx('splash', b.x + 0.8, b.y);
  for (const id of b.crew.concat(b.pier)) { const p = S.pById.get(id); if (p && p.trip && p.trip.boat === b.id) overboard(p, b, B, why); } b.crew.length = b.pier.length = 0; if (!S.wrecks) S.wrecks = []; { const R = S.rById.get(b.realm); S.wrecks.push({ x: r2n(b.x), y: r2n(b.y), t: S.time, r: b.r, n: b.n, k: shipKind(b), v: R ? rN(R) : '', s: B ? B.name : '', br: why === 'brand' ? 1 : 0, m: G.terr[(b.y | 0) * G.W + (b.x | 0)] === T.SHALLOW && !nearQuay(b.x, b.y) ? 1 : 0 }); } if (S.wrecks.length > 24) S.wrecks.shift();
}
function shipSink(b) { if (S.time > b.t) dropBoat(b); }

/* ------------------------------------------------------------------ in the water */
/* p falls or jumps into the sea and swims for the nearest shore, or for a ship of his own people that is closer */
function overboard(p, b, B, why) {
  if (!p || p.dead || !p.trip || p.held) return; let i = b.crew.indexOf(p.id); if (i >= 0) b.crew.splice(i, 1); i = b.pier.indexOf(p.id); if (i >= 0) b.pier.splice(i, 1); const x = b.x + rrange(-1.3, 1.3), y = b.y + rrange(-0.2, 0.9), ok = seaClear(x, y, x, y, 0); p.x = ok ? x : b.x; p.y = ok ? y : b.y; p.inside = 0; p.path = null; p.nap = null; p.foe = p.foeA = 0; p.bt = null; p.cn = 0;
  if (B) { const s = B.sd.find(q => q.sh.includes(b.id)); if (s) s.wet++; } const j = nearestTile(p.x, p.y, 60, q => G.cost[q] > 0 && G.cost[q] < 25 && G.region[q] > 0 && G.regionSize[G.region[q]] > 40); let c = null, cd = j >= 0 ? dist(p.x, p.y, j % G.W, (j / G.W) | 0) * 1.2 : 26; if (p.army) for (const z of S.boats) if (z !== b && z.vl === p.army && !z.sink && !z.hook) { const d = dist(p.x, p.y, z.x, z.y); if (d < cd && z.crew.length < roomOf(z) + 4) { cd = d; c = z; } }
  p.trip = { k: 'zwem', b: c ? c.id : 0, x: j >= 0 ? j % G.W + 0.5 : p.x, y: j >= 0 ? ((j / G.W) | 0) + 0.5 : p.y, n: b.n, t: S.time, why: why || 'verdronken', dry: j >= 0 ? 1 : 0 }; p.act = A.SWIM; p.g = 'zwem'; fx('splash', p.x, p.y);
}
A.SWIM = 35; DOING.zwem = ['zwemt voor zijn leven', 'zwemt voor zijn leven'];
/* one step of somebody who swims (seaman in 37_sea.js) */
function swimStep(p, dt) {
  const k = p.trip; if (p.held) return; p.inside = 0; p.act = A.SWIM; const c = k.b && boatOf(k.b); if (k.b && (!c || c.sink || c.vl !== p.army)) k.b = 0;
  if (c && k.b) { if (dist2(p.x, p.y, c.x, c.y) < 1.7) { k.b = 0; voyage(p, c, 1); c.crew.push(p.id); p.inside = c.id; fx('splash', p.x, p.y); life(p, `werd uit het water gehaald door ${inZin(c.n)}`); return; } }
  const X = c ? c.x : k.x, Y = c ? c.y : k.y, dx = X - p.x, dy = Y - p.y, l = Math.sqrt(dx * dx + dy * dy) || 1, v = (has(p, 'sterk') ? 1.35 : 1.1) * dt, i = (p.y | 0) * G.W + (p.x | 0); if (dx > 0.1) p.dir = 1; else if (dx < -0.1) p.dir = -1;
  if (G.region[i] > 0 && G.cost[i] > 0 || !c && l < 0.7 && k.dry) return swamAshore(p, k); p.x += dx / l * Math.min(v, l); p.y += dy / l * Math.min(v, l); p.ph += v; const T0 = S.time - k.t, cold = G.temp[i] < 70 || S.frost > 0.6 ? 0.03 : 0, tired = 0.006 + cold + Math.max(0, T0 - 12) * 0.0016 + (isOld(p) ? 0.01 : 0) + (S.weather.k === 'storm' ? 0.03 : 0); if (!p.hero && chance(tired * dt) || !k.dry && !c && T0 > 30) { const a = p.army && S.aById.get(p.army); if (a) a.ppl = a.ppl.filter(id => id !== p.id); fx('splash', p.x, p.y); die(p, k.why); }
}
/* Whoever stands in the water without a ship, because the ground under his feet was dug away or for whatever reason, does not stay there: he swims to the nearest shore and goes on with what he was doing. Looked at
   only when somebody wants a new task, so it costs next to nothing */
const inDeep = p => { const i = (p.y | 0) * G.W + (p.x | 0); return G.region[i] < 0 && !p.inside && !p.trip && !p.held && !G.regionDirty && shipWater(i) && G.road[i] !== 3 && !iceAt(i); };
function swimOut(p) { const j = nearestTile(p.x, p.y, 70, q => G.cost[q] > 0 && G.cost[q] < 25 && G.region[q] > 0 && G.regionSize[G.region[q]] > 40); p.path = null; p.nap = null; p.foe = p.foeA = 0; p.bt = null; p.trip = { k: 'zwem', b: 0, x: j >= 0 ? j % G.W + 0.5 : p.x, y: j >= 0 ? ((j / G.W) | 0) + 0.5 : p.y, n: '', t: S.time, why: 'verdronken', dry: j >= 0 ? 1 : 0 }; p.act = A.SWIM; p.g = 'zwem'; fx('splash', p.x, p.y); }
{ const f = think; think = function (p) { if (inDeep(p)) swimOut(p); else f(p); }; }
function swamAshore(p, k) {
  if (!k.n) { if (shipWater((p.y | 0) * G.W + (p.x | 0))) { p.x = k.x; p.y = k.y; } const a = p.army; setFree(p); p.army = a; if (chance(0.3)) life(p, 'klom nat uit het water'); return; }      /* he only got his feet wet */
  const a = p.army && S.aById.get(p.army), t = p.town && S.tById.get(p.town); if (!shipWater((p.y | 0) * G.W + (p.x | 0))) { /* he stands on dry land already */ } else { p.x = k.x; p.y = k.y; } if (a) leaveArmy(a, p); p.army = 0; setFree(p); p.act = A.SIT; p.t = 3 + rnd() * 3; p.hp = Math.max(p.hp, p.mhp * 0.35); p.spare = S.time + DAY * 0.5; life(p, `spoelde aan na de ondergang van ${inZin(k.n)}`); if (t && landNo(t) !== G.region[(p.y | 0) * G.W + (p.x | 0)] && p.job !== 'vorst') leaveTown(p);
}

/* ------------------------------------------------------------------ the whole battle, every step */
function seaBatTick(B, dt) {
  const T0 = S.time - B.t, next = ph => { B.ph = ph; B.t = S.time; }; landShots(B); for (const s of [0, 1]) for (const b of sideShips(B.sd[s])) { shipBurn(b, dt); shipLeak(b, dt); if (b.hp <= 0) goDown(b); }
  const L = B.sd.map(sideShips); if (!L[0].length || !L[1].length) { if (B.ph < 3) { B.lose = L[0].length ? 1 : L[1].length ? 0 : B.sd[0].sunk > B.sd[1].sunk ? 0 : 1; next(3); } }
  if (B.ph === 0) { let ok = 0, n = 0; for (const s of [0, 1]) for (const b of L[s]) { n++; b.dir = B.sd[s].d; if (steer(b, B.x - B.sd[s].d * B.h + b.sx, B.y + b.sy, 1.1, dt)) { ok++; b.go = 0; } b.dir = B.sd[s].d; } if (ok >= n || T0 > 11) next(1); return; }
  if (B.ph === 1) { if (B.h > 4.9) B.h -= dt * 0.22; for (const s of [0, 1]) for (const b of L[s]) { steer(b, B.x - B.sd[s].d * B.h + b.sx, B.y + b.sy, 0.5, dt); shipFight(B, s, b, dt); } if (T0 > (L[0].some(eager) || L[1].some(eager) ? 2 : 7)) next(2); return; }
  if (B.ph === 2) {
    for (const s of [0, 1]) for (const b of L[s]) shipFight(B, s, b, dt); for (const s of [0, 1]) for (const b of L[s]) if (!b.hook) for (const c of L[s]) if (c !== b) { const dx = b.x - c.x, dy = b.y - c.y; if (Math.abs(dx) < 2.6 && Math.abs(dy) < 2.9) steer(b, b.x + dx * 0.3, b.y + (dy || (b.id < c.id ? -0.5 : 0.5)), 0.5, dt); }
    B.sc -= dt; if (B.sc > 0) return; B.sc = 1; { let x = 0, y = 0, n = 0; for (const s of [0, 1]) for (const b of L[s]) { x += b.x; y += b.y; n++; } if (n) { B.mx = r2n(x / n); B.my = r2n(y / n); } } const m = B.sd.map(s => sideMight(s) / Math.max(0.1, s.w0) * (s.m0 + s.n0 * 3)), lose = [0, 1].map(s => { const R = S.rById.get(B.sd[s].r), q = m[s] / Math.max(0.1, m[1 - s]); return q < (R && R.race === RACE_ORC ? 0.18 : 0.27) || q < 0.6 && m[s] < (B.sd[s].m0 + B.sd[s].n0 * 3) * 0.33; }); if (lose[0] || lose[1] || T0 > 75) { B.lose = lose[0] && lose[1] || !lose[0] && !lose[1] ? m[0] < m[1] ? 0 : 1 : lose[0] ? 0 : 1; next(3); for (const b of L[B.lose]) { const h = b.hook && boatOf(b.hook); if (h && deckMen(h).length > 1 && chance(0.55)) takeShip(B, 1 - B.lose, h, b); } for (const s of [0, 1]) for (const b of L[s]) { b.hook = 0; b.over = 0; } }      /* whoever is held fast does not get away so easily */
    return;
  }
  /* the losers run before the wind; the winners shoot once more and let them go */
  const S1 = B.sd[B.lose]; for (const b of L[B.lose]) steer(b, b.x - S1.d * 6, b.y + (b.y < B.y ? -1 : 1) * 1.5, 1.15 * warOfShip(b).v, dt); if (T0 < 2.5) for (const b of L[1 - B.lose]) shipFight(B, 1 - B.lose, b, dt); if (T0 > 4.5) endSeaBattle(B);
}
/* who won, what it cost, and where everybody goes from here */
function endSeaBattle(B) {
  if (B.rover && typeof endRover === 'function') return endRover(B); S.seabat = S.seabat.filter(q => q !== B); const w = B.war && S.wars.find(q => q.id === B.war), R = B.sd.map(q => S.rById.get(q.r)), A1 = B.sd.map(q => S.aById.get(q.a)), won = 1 - B.lose; for (const id of B.sd[0].sh.concat(B.sd[1].sh)) { const b = boatOf(id); if (b) { b.sb = 0; b.hook = b.over = 0; b.foe = 0; } } for (const a of A1) if (a) a.sb = 0;
  for (const s of [0, 1]) { const a = A1[s]; if (!a || !a.sea) continue; spreadCrew(a); const q = a.sea, F1 = fleetOf(a).filter(b => !b.sink); q.sh = F1.map(b => b.id); B.sd[s].ran = s === B.lose ? F1.length : 0; a.mor = clamp((a.mor === undefined ? 60 : a.mor) + (s === won ? 12 : -25), 0, 100); for (const p of menOf(a)) if (p.id === a.led || chance(0.3)) life(p, p.id === a.led && s === won ? `won de ${B.name}` : `vocht in de ${B.name}`);
    if (s === won && a.k !== 'vloot' && F1.length && a.ppl.length >= Math.max(5, a.n0 * 0.5)) { q.st = 'vaart'; q.t = S.time; q.v1 = SEAV; for (const b of F1) { b.st = 'vloot'; b.vs = -3; b.vy = 0; b.go = 1; } } else homeFleet(a); }
  const W1 = R[won], L1 = R[B.lose], x = B.sd[B.lose], y = B.sd[won], sunk = x.sunk + y.sunk, dead = x.dead + y.dead; if (!W1 || !L1) return; warPoint(w, W1.id, 1); addMod(W1.id, L1.id, 'verloren zeeslag', -6, 0.985); W1.lastWin = S.time;
  { const O = S.seaOld || (S.seaOld = []); O.push({ id: B.id, name: B.name, t: S.time, x: r2n(B.mx || B.x), y: r2n(B.my || B.y), won, sides: B.sd.map((q, k) => ({ r: q.r, nm: rN(R[k]), ships: q.n0, sunk: q.sunk, taken: q.taken, m0: q.m0, dead: q.dead })) }); if (O.length > 20) O.shift(); }
  const T1 = n => n === 1 ? 'één' : TELW[n] || '' + n, what = [sunk ? `${T1(sunk)} ${sunk === 1 ? 'schip zinkt' : 'schepen zinken'}` : '', x.taken ? `${T1(x.taken)} ${x.taken === 1 ? 'schip wordt' : 'schepen worden'} veroverd` : '', dead ? `${T1(dead)} ${dead === 1 ? 'strijder valt' : 'strijders vallen'}` : ''].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' en $1');
  addLog('schip', `De ${B.name}: ${rN(W1)} verslaat ${rN(L1)}. ${what ? cap1(what).replace(/^É/, 'E') : 'Iedereen vaart weer naar huis'}`, B.x, B.y, BIG(3 + Math.min(3, (sunk + x.taken) * 0.5 + dead / 12))); const h = S.tById.get(W1.cap); if (h) h.feast = Math.max(h.feast, DN + 1);
}
/* ships that were won have nobody on board yet: some men go over from the fullest ship. A ship for which there is nobody is left behind and sinks */
function spreadCrew(a) {
  const F1 = fleetOf(a).filter(b => !b.sink); for (const b of F1) while (b.crew.length < 2) { let c = null; for (const q of F1) if (q.crew.length > 3 && (!c || q.crew.length > c.crew.length)) c = q; const id = c && c.crew[c.crew.length - 1], p = id && S.pById.get(id); if (!p) break; c.crew.pop(); voyage(p, b, 1); p.inside = b.id; p.x = b.x; p.y = b.y; b.crew.push(id); if (a.sea) a.sea.op[id] = b.id; }
  for (const b of F1) if (!b.crew.length) goDown(b);
}
/* a fleet that has nothing left to do sails home, every ship along the way she came */
function homeFleet(a) { const q = a.sea, W1 = q.w && q.w.length > 2 ? wayCut(q.w, q.s) : null; for (const b of fleetOf(a)) if (!b.sink) { b.go = 1; b.vl = 0; b.vs = b.vy = 0; b.path = null; b.way = W1; sailHome(b); } q.st = 'huis'; a.state = 'home'; a.t1 = S.time; if (!a.ppl.length) disband(a); }

/* ------------------------------------------------------------------ who goes to meet whom */
/* The sails of an enemy are seen from the harbour. Do they dare? Then whoever is near runs for the ships. army.k = 'vloot', sea.jaag = the army it hunts */
function seaDefence(a) {
  const q = a.sea, F1 = S.rById.get(a.foe), R = S.rById.get(a.realm); if (!F1 || !R || F1.mini || !atWar(R.id, F1.id)) return; const P = warPort(F1); if (!P) return; const L = fleetOf(a)[0]; if (!L || dist2(L.x, L.y, P.h.qx, P.h.qy) > 36000) return; q.seen = 1; if (hardNow() || !seaSafe() || iceAt(P.h.i) || S.armies.some(z => z.realm === F1.id && z.sea)) return;
  const sh = fleet(P.t.id).filter(b => warReady(b) && b.k === 'oorlog').sort((x, y) => roomOf(y) - roomOf(x)); if (!sh.length) return; const reg = landNo(P.t), cap = sh.reduce((s, b) => s + roomOf(b), 0), men = seaLevy(F1, P.t, reg).filter(p => dist2(p.x, p.y, P.h.qx, P.h.qy) < 1100).slice(0, Math.min(cap, 40)); if (men.length < 5) return;
  let me = 0; for (const p of men) me += lineMight(p, F1); const them = fleetOf(a).reduce((s, b) => s + shipMight(b), 0), k = S.pById.get(F1.ruler), hot = k && (has(k, 'dapper') || has(k, 'drift')) ? 0.15 : 0; if (me + sh.length * 2 < them * (0.56 - F1.aggro * 0.2 - hot)) { if (fresh('durftniet' + F1.id, 2)) addLog('schip', `${RN(F1)} ziet de zeilen van ${rN(R)} en durft de haven niet uit`, P.t.x, P.t.y, 1); return; }
  const w = S.wars.find(w => w.id === (a.war || a.bw)) || null; let n = 0, c = 0; while (n < sh.length && c < men.length) c += roomOf(sh[n++]); const e = mkArmy(F1, R, w, 'vloot', P.t, P.t, men, [P.h.qy * G.W + P.h.qx]); for (const z of S.animals) if (z.mee === e.id) z.mee = 0; e.mx = P.h.qx; e.my = P.h.qy; e.cx = P.h.qx; e.cy = P.h.qy;
  e.sea = { st: 'kade', sh: sh.slice(0, Math.max(n, Math.min(sh.length, q.sh.length))).map(b => b.id), ht: P.t.id, w: [P.h.i % G.W + 0.5, ((P.h.i / G.W) | 0) + 0.5], len: 0, s: 0, v: Math.min(...sh.map(b => SHIPV[b.r])), lx: P.h.qx, ly: P.h.qy, path: [], op: {}, t: S.time, jaag: a.id, haast: 1 }; for (const id of e.sea.sh) { const b = boatOf(id); b.vl = e.id; b.st = 'vloot'; b.load = ''; b.amt = 0; b.want = 0; b.to = P.t.id; b.back = 0; b.vs = -1; b.vy = 0; b.cap = 0; }
  raiseAlarm(P.t, 4); addLog('schip', `Zeilen aan de horizon! In ${P.t.name} rennen ${men.length} strijders naar de schepen`, P.t.x, P.t.y, 2);
}
/* where can we catch them? The first point of their way that we reach before they do, or else the beach where they land */
function huntWay(a) {
  const q = a.sea, e = S.aById.get(q.jaag), z = e && e.sea, h = harbour(S.tById.get(q.ht)); if (!z || !h || z.st === 'huis' || z.st === 'kade' || z.st === 'boord') return false; seaFlood(h.i, 190); const W = G.W; let j = -1; if (z.st === 'vaart' || z.st === 'slag') for (let s = z.s + 6; s < z.len; s += 7) { const [x, y] = wayPoint(z.w, s), i = (y | 0) * W + (x | 0); if (SF.d[i] <= SF.lim && SF.d[i] / 5 / q.v < (s - z.s) / z.v + 1.5) { j = i; break; } }
  if (j < 0) { const n = z.w.length, i = (z.w[n - 1] | 0) * W + (z.w[n - 2] | 0); if (SF.d[i] > SF.lim) return false; j = i; } const T1 = seaTrace(j); if (!T1) return false; const P = seaPull(T1); q.w = P.map(v => Math.round(v * 100) / 100); q.len = wayLen(P); q.s = 0; return true;
}
/* ships that lie on a strange beach while their army is away: whoever finds them sets them on fire */
function burnBeach(a, e) { let n = 0; for (const b of fleetOf(e)) if (b.st === 'strand' && !b.sink) { b.fire = 0.6; b.hp = Math.min(hullNow(b), hullMax(b) * 0.5); n++; for (const id of b.crew.slice()) { const p = S.pById.get(id); if (p) { p.x = b.x; p.y = b.y; const i = b.crew.indexOf(id); b.crew.splice(i, 1); voyage(p, b, 2); p.inside = 0; p.trip.w = [b.lx + 0.5, b.ly + 0.5]; b.pier.push(id); } } } const R = S.rById.get(a.realm), E1 = S.rById.get(e.realm); if (n && R && E1) addLog('schip', `De vloot van ${rN(R)} steekt de schepen van ${rN(E1)} op het strand in brand`, a.x, a.y, BIG(3.2)); return n; }

/* ---- hooks into 37_vloot.js: what a fleet does while it sails, hunts and fights ---- */
{ const f = fleetTick; fleetTick = function (a, dt) {
  const q = a.sea; if (q.st === 'slag') { const P = menOf(a); if (P.length !== a.ppl.length) a.ppl = P.map(p => p.id); const F1 = fleetOf(a); if (F1.length) { a.x = F1[0].x; a.y = F1[0].y; } a.n = P.length; if (!seaBat(a.sb)) { a.sb = 0; homeFleet(a); } return; }
  f(a, dt); if (!a.sea || a.sea !== q || !S.aById.has(a.id) || q.st !== 'vaart' || S.time < (q.kijk || 0)) return; q.kijk = S.time + 0.8; const L = fleetOf(a)[0]; if (!L) return;
  for (const e of S.armies) if (e !== a && e.sea && (e.sea.st === 'vaart' || e.sea.st === 'aanloop' || e.sea.st === 'blok') && atWar(a.realm, e.realm)) { const c = fleetOf(e)[0]; if (c && dist2(L.x, L.y, c.x, c.y) < 190 && seaBattle(a, e)) return; }
  if (q.jaag) { const e = S.aById.get(q.jaag), z = e && e.sea; if (!z || z.st === 'huis' || !atWar(a.realm, e.realm)) return homeFleet(a); if (z.st === 'land' && fleetOf(e).some(b => dist2(b.x, b.y, L.x, L.y) < 120)) { burnBeach(a, e); return homeFleet(a); } if (q.s >= q.len - 1 || S.time > (q.weer || 0) && z.st === 'vaart') { q.weer = S.time + 9; if (q.s >= q.len - 1 && (S.time - q.t > DAY * 1.5 || !hunt2(a, e))) homeFleet(a); } return; }
  if (!q.seen) seaDefence(a);
}; }
/* the hunt goes on from here: straight at them, as far as the water is open */
function hunt2(a, e) { const L = fleetOf(a)[0], z = e.sea, c = fleetOf(e)[0]; if (!L || !c) return false; const i = (L.y | 0) * G.W + (L.x | 0); if (!shipWater(i) || S.time - SF.t < 1) return shipWater(i); seaFlood(i, 90); const T1 = seaTrace((c.y | 0) * G.W + (c.x | 0)); if (!T1) return false; const P = seaPull(T1), q = a.sea; q.w = P.map(v => Math.round(v * 100) / 100); q.len = wayLen(P); q.s = 0; for (const b of fleetOf(a)) b.vs = -1; return z.st === 'vaart' || z.st === 'land' || z.st === 'aanloop' || z.st === 'blok'; }
{ const f = fleetShip; fleetShip = function (b, dt) { if (b.sink) return shipSink(b); if (b.fire && !b.sb) { shipBurn(b, dt); if (b.hp <= 0) return goDown(b, 'brand'); } if (b.sb) { if (!seaBat(b.sb)) b.sb = 0; if (b.v !== SEAV) b.v = SEAV; return crewAlong(b); } f(b, dt); }; }
/* a ship that burns or sinks without a battle, and a hull that is mended in the harbour */
{ const f = boatStep; boatStep = function (b, dt) { if (b.sink) return shipSink(b); if (b.fire && !b.vl) { shipBurn(b, dt); if (b.hp <= 0) return goDown(b, 'brand'); } if (b.hp !== undefined && b.st === 'ligt' && !b.fire) { b.hp += dt * 0.35; if (b.hp >= hullMax(b)) b.hp = undefined; } f(b, dt); }; }
{ const f = seaTick; seaTick = function (dt) { if (S.seabat) for (const B of S.seabat.slice()) seaBatTick(B, dt); f(dt); }; }
/* a war that ends in the middle of a battle: they stop, and everybody sails home */
{ const f = endWar; endWar = function (w, tell) { if (S.seabat) for (const B of S.seabat.slice()) if (B.war === w.id) { S.seabat = S.seabat.filter(q => q !== B); for (const s of B.sd) { for (const id of s.sh) { const b = boatOf(id); if (b) { b.sb = 0; b.hook = b.over = 0; } } const a = S.aById.get(s.a); if (a) { a.sb = 0; homeFleet(a); } } } return f(w, tell); }; }

/* ------------------------------------------------------------------ for the interface
   {id, name, sea: 1, x, y, phase, ph, sides: [{realm, realmId, kind: 'langschepen', ships, ships0, sunk, taken, ran, n: men now, n0, dead, wet, morale 0..100, hull 0..100}], weather: [lines]} */
const SEAPHASE = ['varen op elkaar af', 'beschieten elkaar', 'vechten schip tegen schip', 'de verliezers vluchten'];
function seaBattleInfo(q) {
  const B = q && typeof q === 'object' ? q : seaBat(q); if (!B) return null; const W1 = []; if (S.weather.k === 'storm') W1.push('Het stormt: niemand kan richten'); else if (wetHere(B.x, B.y)) W1.push('De regen maakt de bogen slap');
  return { id: B.id, name: B.name, sea: 1, x: B.mx || B.x, y: B.my || B.y, ph: B.ph, phase: SEAPHASE[B.ph], weather: W1, sides: B.sd.map((s, k) => { const R = S.rById.get(s.r), L = sideShips(s); let n = 0, h = 0, c = 0; for (const b of L) { n += deckMen(b).length; h += hullNow(b); c += hullMax(b); } return { realm: R ? R.name : B.rover ? 'Zeerovers' : '', realmId: s.r, kind: R ? WARSHIP[R.race].many : 'schepen', ships: L.length, ships0: s.n0, sunk: s.sunk, taken: s.taken, ran: s.ran, n, n0: s.m0, dead: s.dead, wet: s.wet, morale: B.lose === k ? 0 : Math.round(clamp(sideMight(s) / Math.max(1, s.w0), 0, 1) * 100), hull: c ? Math.round(h / c * 100) : 0 }; }) };
}
{ const f = fleetDoing; fleetDoing = function (a) { const q = a.sea; if (q.st === 'slag') { const B = seaBat(a.sb); return B ? `vecht in de ${B.name}` : 'vecht op zee'; } if (q.jaag && q.st === 'vaart') { const e = S.aById.get(q.jaag), R = e && S.rById.get(e.realm); return R ? `jaagt op de vloot van ${rN(R)}` : 'vaart naar huis'; } return f(a); }; }
{ const f = armyTell; armyTell = function (a) { const o = f(a); if (a.sb && seaBat(a.sb)) o.seaBattle = seaBattleInfo(a.sb); return o; }; }
ARMY_KIND.vloot = 'Oorlogsvloot';
SEA_TELL.push(
  [/^De (.*Zeeslag (?:bij|op) .+?): (.+) verslaat (.+?)\. (.+)$/, 'zeeslag', 4.2, m => ({ one: [`in de ${m[1]}`, 'versloeg', `${m[2]} ${m[3]}. ${m[4].replace('zinkt', 'zonk').replace('zinken', 'zonken').replace('wordt veroverd', 'werd veroverd').replace('worden veroverd', 'werden veroverd').replace('valt', 'viel').replace('vallen', 'vielen').replace('vaart weer', 'voer weer')}`] })],
  [/^De vloot van (.+) steekt de schepen van (.+) op het strand in brand$/, 'brandschip', 3.2, m => ({ one: [`de vloot van ${m[1]}`, 'stak', `de schepen van ${m[2]} op het strand in brand`] })],
);
