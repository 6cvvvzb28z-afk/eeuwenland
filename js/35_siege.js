'use strict';
/* A siege, from the first tent to the end, and there are many ends: the town buys the enemy off, gives a hostage, lets itself be plundered, pays tribute or takes a new lord; somebody opens the gate at night;
   the hungry chase their own chief away; the defenders come out and fight; the wall falls and there is a storm; or the besiegers go home, because of the winter, sickness, hunger, danger at home or a sign from the sky.

   a.sg (on the army that lies before the town, 36_realm.js: state 'siege' and 'attack'):
     t0 begin, n turns, mood = courage of the town 0..100, work 0..1 how far the engine is, eng 'ram' (beats on the gate) | 'toren' (rolls up to the wall and lets its bridge down) | 'kata' (throws) | 'mijn' (digs) | 'ladder' | '' (no wall, nothing needed), mk = which machine of which people ('ram_3', 'toren_0', 'katapult', see MACHINE; '' = the simple things of the first ages),
     x, y where it stands now, x0, y0 where it started, gx, gy where it has to be, ex, ey the piece of wall or the gate it is after, gate = 1 when it is a gate, poort = 1 when that gate is broken, tx, ty, mv = where it is rolling to at this moment, sa = when the gates are shut,
     go = 1 when everybody has gathered at the foot of the tower and the horn has blown, ov = how many have gone over the wall in this storm,
     bz = tiles of the wall that will fall, hole = 1 when there is a gap, sick = how often sickness broke out in the camp, shot = time of the last stone, k2 = the second machine of a large army, a small copy of these fields (eng, mk, work, x .. bz, shot, hole), call = the other villages know, how = the way they got in: 'bres' | 'verraad' | 'toren' | 'ladder' | 'storm' | '', mt = last sign from the sky that was seen, back = storms that were beaten off, trick = how often the defenders played their own game at night
   t.spared = until then nobody attacks this town: it has paid.
   Every 2.4 hours there is a turn: siegeTurn. siegeInfo(town, or its id) tells the interface how it stands. */
/* how long a people holds out before the white flag goes up */
const STUBBORN = [0, 11, 8, 3, 16];
const SIEGETURN = DAY * 0.1, siegeOf = t => { const a = t && t.siege && S.aById.get(t.siege); return a && a.sg ? a : null; };
const foodLeft = t => t.food / Math.max(1, t.eat);
/* the ring of tents lies outside the walls, and outside the last houses */
const campRing = t => clamp(siegeRing(t) + 1, 11, 80);
/* whoever is outside the wall runs home, or stays in the house he has there */
function callIn(t) { for (const p of t.people) if (!p.inside && !p.army && !p.trip && !p.trek && !p.foe && !p.foeA && !p.held && p.g !== 'hide' && inWall(t, p.x | 0, p.y | 0) === 0 && dist2(p.x, p.y, t.x, t.y) < 2500) { dropGoal(p); goHome(p, t, 'hide'); } }
function siegeStart(a, t, R) {
  const D = S.rById.get(t.realm), k = D && S.pById.get(D.ruler), share = wallShare(t), sg = a.sg = { t0: S.time, n: 0, mood: clamp(50 + STUBBORN[t.race] + share * 16 + (k && k.town === t.id ? 6 + (has(k, 'dapper') ? 8 : 0) - (has(k, 'laf') ? 14 : 0) : 0) + Math.min(8, foodLeft(t) * 2) + rrange(-9, 9), 20, 92), work: 0, eng: '', x: a.x, y: a.y, x0: a.x, y0: a.y, ex: 0, ey: 0, bz: [], hole: 0, sick: 0, shot: 0, how: '', mt: S.time, back: 0, sh: 0, trick: 0 };
  pitchCamp(a, t); sg.x = sg.x0 = a.cx; sg.y = sg.y0 = a.cy; if (share > 0.45) { engineFor(a, t, R, sg); callIn(t); sg.sa = S.time + 5; } return sg;
}
/* a good place for the tents: open ground on the side they came from. What still stands there is cut down for the fires and the engines; it grows back later */
function pitchCamp(a, t) {
  const W = G.W, rg = campRing(t), reg = G.region[t.y * W + t.x], g0 = Math.atan2(a.y - t.y, a.x - t.x), yd = yards(); let bi = -1, bs = -1e9; for (let k = -9; k <= 9; k++) for (const d of [rg, rg + 2.5, rg + 5, rg + 8]) {
    const x = Math.round(t.x + Math.cos(g0 + k * 0.12) * d), y = Math.round(t.y + Math.sin(g0 + k * 0.12) * d); if (x < 6 || y < 6 || x > W - 7 || y > G.H - 7 || G.region[y * W + x] !== reg) continue; let v = -Math.abs(k) * 1.1 - (d - rg) * 0.8; for (let q = -3; q <= 3; q++) for (let p = -4; p <= 4; p++) { const i = (y + q) * W + x + p; v += !G.cost[i] || G.bld[i] || G.terr[i] === T.RIVER || yd.has(i) || G.feat[i] === F.GRAVE ? -1.4 : G.str[i] || G.road[i] > 1 ? -0.3 : isTree(G.feat[i]) ? -0.25 : G.cost[i] > 9 || penAt(i) ? -0.4 : 0.6; } if (v > bs) { bs = v; bi = y * W + x; }
  }
  if (bi < 0) return; _camp.delete(a.id); a.cx = bi % W; a.cy = (bi / W) | 0; clearSpot(a.cx, a.cy, 5.2);
}
/* an engine needs ground under its wheels */
const dryAt = (x, y) => { const i = clampY(y) * G.W + clampX(x); return G.cost[i] > 0 && !isWater(G.terr[i]) && !G.bld[i]; };
/* on its way it may roll over a field, but not through a house */
const rollAt = (x, y) => { const i = clampY(y) * G.W + clampX(x), b = G.bld[i] && S.bById.get(G.bld[i]); return !isWater(G.terr[i]) && (b ? b.type === 'field' : G.cost[i] > 0) || G.road[i] === 3; };
/* while an enemy lies before the wall the gates are shut: nobody goes in or out. They open for a sortie or a traitor, when the first men have come over the wall, or because a ram breaks them, and when it is all over (gateWatch) */
let _shutN = 0; const gateKeep = (t, on) => { if (t.wall && !!t.shut !== !!on) { gatesShut(t, on ? 1 : 0); _shutN += on ? 1 : -1; } };
/* nobody looks for a way that is not there */
{ const f = go; go = function (p, x, y, g, gi, near, limit) { if (_shutN > 0 && p.town && !p.army) { const t = S.tById.get(p.town); if (t && t.shut && inWall(t, p.x | 0, p.y | 0) > 0 !== inWall(t, x | 0, y | 0) > 0) { p.fails++; return false; } } return f(p, x, y, g, gi, near, limit); }; }
/* where the tents stand: [x, y, kind, turned, size], worked out once for every camp */
const _camp = new Map(); function campTents(a) {
  let L = _camp.get(a.id); if (L && L.k === a.cx * 1000 + a.cy) return L; const n = clamp(Math.ceil((a.n0 || 10) / 5), 2, 8), W = G.W, yd = yards(); L = []; L.k = a.cx * 1000 + a.cy; const ok = (x, y) => { const i = (y | 0) * W + (x | 0); return walkable(x, y) && !G.bld[i] && !G.str[i] && !isTree(G.feat[i]) && !isWater(G.terr[i]) && !yd.has(i) && G.feat[i] !== F.GRAVE; };
  for (let k = 0; k < 26 && L.length < n; k++) { const g = k * 2.4 + hash2(a.id, 3) * 6, d = 2.7 + k * 0.13 + hash2(a.id, k) * 0.9, x = a.cx + 0.5 + Math.cos(g) * d, y = a.cy + 0.5 + Math.sin(g) * d * 0.72; if (ok(x, y) && ok(x - 0.6, y) && ok(x + 0.6, y) && !L.some(q => Math.abs(q[0] - x) < 1.5 && Math.abs(q[1] - y) < 0.9)) L.push([x, y, L.length ? L.length & 1 : 0, hash2(a.id, k + 9) < 0.5 ? 1 : 0, L.length ? 0.86 : 1.08]); }
  if (_camp.size > 40) _camp.clear(); _camp.set(a.id, L); return L;
}
/* every people has its own ways through a wall, and no two sieges are the same: [machine, how likely]. In the first ages there are only a tree trunk, ladders and spades */
const ENGINES = [[['ram', 3], ['toren', 2.6], ['kata', 3]], [['ladder', 1.2], ['ram', 3], ['toren', 2.6], ['kata', 2.6]], [['mijn', 1.4], ['ram', 3], ['toren', 2.6], ['kata', 3]], [['ram', 3.4], ['toren', 2.6], ['kata', 2.6]], [['mijn', 1.2], ['ram', 3], ['toren', 2.6], ['kata', 2.6]]];
const MACHINE = { ram_0: 'een stormram', ram_1: 'een boomreus', ram_2: 'een boorwagen', ram_3: 'een trol met een boomstam', ram_4: 'een stormslak', toren_0: 'een belegeringstoren', toren_1: 'een wandelende toren', toren_2: 'een stoomtoren', toren_3: 'een bottentoren', toren_4: 'een toren van servies', katapult: 'een katapult', blijde_0: 'een blijde', blijde_1: 'een levende slinger', blijde_2: 'een bombarde', blijde_3: 'een beenderslinger', blijde_4: 'een malle machine' };
const ENGNAME = { ram: 'een stormram', kata: 'een katapult', mijn: 'een gang onder de muur', ladder: 'ladders', toren: 'een belegeringstoren' }, engName = sg => MACHINE[sg.mk] || ENGNAME[sg.eng] || '';
/* the first part of the work is building the machine in the camp, then it is brought to the wall */
const engMade = sg => sg.mk ? sg.eng === 'toren' ? 0.42 : 0.28 : 0, engWay = sg => { const m = engMade(sg); return m ? clamp((sg.work - m) / (sg.eng === 'toren' ? 0.54 : 0.34), 0, 1) : clamp(sg.work * 1.6, 0, 1); };
function engineFor(a, t, R, sg) {
  const own = mixOf(menOf(a)).u, L = R.era >= 2 ? ENGINES[R.race] : R.race === RACE_ELF ? [['ladder', 3], ['ram', 1]] : R.race === RACE_GNOME || R.race === RACE_DWARF && own.d_mijn ? [['mijn', 3], ['ram', 1.5]] : [['ram', 3], ['ladder', 1]];
  for (const [k] of L.map(q => [q[0], q[1] * (q[0] === 'mijn' && own.d_mijn ? 3 : 1) * (0.2 + rnd())]).sort((p, q) => q[1] - p[1])) if (aimEngine(a, t, R, sg, k)) { if (R.era >= 2 && (k === 'toren' || k === 'ram') && menOf(a).length >= 22) { const g = { eng: '', mk: '', work: 0, shot: 0, hole: 0, bz: [] }; if (aimEngine(a, t, R, g, 'kata', sg)) sg.k2 = g; } return; }       /* a large army brings something that throws as well */
  if (!aimEngine(a, t, R, sg, 'ladder')) sg.eng = sg.mk = '';
}
/* the trees go down where people camp or put a machine: they need the wood. It grows back later */
function clearSpot(x, y, r) { for (let q = -r - 1 | 0; q <= r + 1; q++) for (let p = -r - 1 | 0; p <= r + 1; p++) { const i = clampY(y + q) * G.W + clampX(x + p); if (isTree(G.feat[i]) && q * q * 1.7 + p * p < r * r) { setFeat(i, F.STUMP, 0); calcCost(i); } } }
/* which piece of the outer wall, or which gate, and where does the machine stand? false = this one is no good here. Before a moat they stay on the bank; a ram may stand on the bridge. no = the other machine: close to it, but not on the same spot, so that there is one place where it all happens */
function aimEngine(a, t, R, sg, k, no) {
  const W = G.W, wl = wallsOf(t), w = wl[wl.length - 1], dry = (x, y) => dryAt(x, y) || G.road[clampY(y) * W + clampX(x)] === 3, at = (ex, ey, gx, gy, bz) => { sg.eng = k; sg.mk = R.era < 2 ? '' : k === 'kata' ? R.race === RACE_HUMAN && R.era < 3 ? 'katapult' : 'blijde_' + R.race : k === 'ram' || k === 'toren' ? k + '_' + R.race : ''; sg.ex = ex; sg.ey = ey; sg.gx = gx; sg.gy = gy; sg.bz = bz; sg.x0 = sg.x = a.cx; sg.y0 = sg.y = a.cy; sg.gate = bz.length ? 0 : 1; if (sg.mk) clearSpot(gx, gy, 2.6); return true; };
  /* these pictures strike to the side: a gate or a wall on the east or the west is best */
  if (k === 'ram') { let b = null, bd = 60; for (const g of gatesOf(t)) { if (!g.built || g.wall !== wl.length - 1) continue; const x = g.a % W, y = (g.a / W) | 0, flat = g.b === g.a + 1, s = flat ? a.cx < x ? -1 : 1 : g.front > g.a ? 1 : -1, gx = flat ? x + 0.5 + s * 1.9 : x + s * 2, gy = flat ? y + (g.front > g.a ? 1.3 : -0.9) : y + 0.5, d = dist(g.out % W, (g.out / W) | 0, a.cx, a.cy) + (flat ? 7 : 0); if (d < bd && dry(gx, gy)) { bd = d; b = [flat ? x + s * 0.4 : x, y, gx, gy]; } } if (b) return at(Math.round(b[0]), b[1], b[2], b[3], []); }
  const side = k === 'toren' ? 1.8 : k === 'kata' && R.race === RACE_GNOME && R.era >= 2 ? 3.6 : 0, out = (x, y) => inWall(t, x + 1, y) === 0 ? 1 : inWall(t, x - 1, y) === 0 ? -1 : 0;       /* a tower, and the boxing glove of the gnomes, stand right beside the wall */
  let bz = -1, bd = 1e9, near1 = 1e9; for (let z = 1; z + 1 < w.i.length; z++) {
    if (!w.d[z] || 'cHGVWg'.includes(w.k[z]) || 'HGVWg'.includes(w.k[z - 1]) || 'HGVWg'.includes(w.k[z + 1])) continue; const i = w.i[z], x = i % W, y = (i / W) | 0; const e = no ? dist(x, y, no.ex, no.ey) : 0; if (no && e < 5.1) continue; let d = (no ? e + dist(x, y, a.cx, a.cy) * 0.25 : dist(x, y, a.cx, a.cy)) + (w.k[z - 1] === w.k[z] && w.k[z + 1] === w.k[z] ? 0 : 2.5); near1 = Math.min(near1, d);
    if (side) { if (Math.abs(w.i[z - 1] - i) !== W || Math.abs(w.i[z + 1] - i) !== W) continue; const s = out(x, y); if (!s || !dryAt(x + s * Math.round(side), y) || !dryAt(x + s, y) || !G.cost[i - s]) continue; } if (d < bd) { bd = d; bz = z; }
  }
  if (bz < 0 || side && bd > near1 * 1.7 + 9) return false; const i = w.i[bz], x = i % W, y = (i / W) | 0, bits = [i, w.i[bz - 1], w.i[bz + 1]]; if (side) { const s = out(x, y); return at(x, y, x + s * side, y + 0.2, bits); }
  if (k === 'kata') { const sx = a.cx < x ? -1 : 1, sy = a.cy < y ? -1 : 1; for (const [p, q] of [[sx * 6.6, sy * 3.4], [sx * 7.2, 0], [-sx * 6.6, sy * 3.4], [sx * 5, sy * 5.4]]) if (inWall(t, Math.round(x + p), Math.round(y + q)) === 0 && dryAt(x + p, y + q) && dryAt(x + p + 1, y + q) && dryAt(x + p - 1, y + q)) return at(x, y, x + p, y + q, bits); }
  const l = Math.max(1, dist(x, y, a.cx, a.cy)), ux = (a.cx - x) / l, uy = (a.cy - y) / l; let far = Math.min(l, k === 'kata' ? 7.5 : 1.6); while (far < l && !dryAt(x + ux * far, y + uy * far)) far += 0.5; return at(x, y, x + ux * far, y + uy * far, bits);
}
/* up through the tower or by the ladder, along the bridge, and down on the other side. Only for whoever is still outside */
const climbs = a => { const q = a.sg; return a.state === 'attack' && q && (q.how === 'toren' || q.how === 'ladder') && q.how === q.eng; };
/* when there is a gap as well, part of them runs straight at it while the others climb: the town cannot be everywhere at once */
const gapMan = (p, q) => q.hole && !q.poort && hash2(p.id, 17) < 0.45;
/* is this place on the side of the town, seen from the piece of wall they climb? There may be rocks or water behind it, and those do not count for inWall */
const beyond = (q, x, y) => dist2(x, y, q.ex + 0.5, q.ey + 0.5) < 90 && (x - q.ex - 0.5) * (q.gx - q.ex) + (y - q.ey - 0.5) * (q.gy - q.ey) < 0, within1 = (a, t, x, y) => inWall(t, x | 0, y | 0) > 0 || climbs(a) && beyond(a.sg, x, y);
/* they do not come one by one: first they gather at the foot, then somebody blows the horn */
function waveOf(a, P, t) {
  const q = a.sg; if (q.go) { for (const p of P) { if (!p.foe || gapMan(p, q) || dist2(p.x, p.y, q.gx + 0.5, q.gy + 0.5) > 30 || within1(a, t, p.x, p.y)) continue; const e = S.pById.get(p.foe); if (!e || within1(a, t, e.x, e.y)) { p.foe = 0; p.path = null; p.g = ''; p.t = 0; } } return; }       /* never mind who shouts from behind the wall: the shortest way to him is up */
  let n = 0, m = 0; for (const p of P) if (!gapMan(p, q)) { m++; if (dist2(p.x, p.y, q.gx + 0.5, q.gy + 0.5) < 60) n++; } if (n >= m * 0.6 || S.time - a.t1 > (m < P.length ? 12 : 22)) { q.go = 1; fx('war', q.gx, q.gy); for (const p of P) if (!p.foe && !p.path) p.t = rnd() * 0.4; }
}
function overWall(p, q, t) {
  if (gapMan(p, q)) return false; if (!q.go) { if (dist2(p.x, p.y, q.gx + 0.5, q.gy + 0.5) > 22) return go(p, clampX(Math.round(q.gx) + rint(5) - 2), clampY(Math.round(q.gy) + rint(4) - 1), 'march', 0, 2, 5000); p.g = 'march'; act(p, A.GUARD, 0.3 + rnd() * 0.5); return true; }
  if (dist2(p.x, p.y, q.gx + 0.5, q.gy + 0.5) > 6) return go(p, clampX(Math.round(q.gx)), clampY(Math.round(q.gy)), 'march', 0, 1, 4000); if (!chance(0.6)) { p.g = 'march'; act(p, A.GUARD, 0.2 + rnd() * 0.5); return true; }
  q.ov = (q.ov || 0) + 1; if (q.ov === 7) gateKeep(t, 0);       /* the first men on the other side open the gate for the rest */
  if (q.eng === 'toren') { p.x = q.gx + 0.5; p.y = q.ey + 1.95; } p.path = [q.ey * G.W + q.ex]; p.pi = 0; p.g = 'over'; p.gi = 0; p.tx = q.ex; p.ty = q.ey; p.tn = 0; p.tries = 9; p.act = A.WALK; return true;
}
HASTE.over = 0.5; GOALS.over = { at(p) { act(p, A.GUARD, 0.15); } }; DOING.over = ['klimt over de muur', 'staat op de muur'];
/* once in a second: no gate stays shut when nobody lies before it */
let _gw = 0; function gateWatch(dt) { _gw -= dt; if (_gw > 0) return; _gw = 1; let n = 0; for (const t of S.towns) if (t.shut) { if (t.siege && S.aById.has(t.siege)) n++; else gatesShut(t, 0); } _shutN = n; }
/* the wall gives way. Everybody has to look for his road anew, because there is a new one */
function makeHole(t, sg, n) { let m = 0; for (const i of sg.bz.slice(0, n)) if (wallBreach(i)) m++; if (m && typeof RT !== 'undefined') { RT.clear(); RTV++; } if (m) sg.hole = 1; return m; }
const ENGDAYS = { ram: 0.8, kata: 1, mijn: 1.05, ladder: 0.5, toren: 1.1 }, HOLE = { ram: (t, sg) => sg.gate ? `${cap1(engName(sg))} beukt de poort van ${t.name} open` : `${cap1(engName(sg))} beukt een gat in de muur van ${t.name}`, kata: (t, sg) => `${cap1(engName(sg))} schiet een gat in de muur van ${t.name}`, mijn: t => `Onder de muur van ${t.name} is gegraven: een stuk stort in` };

GOALS.beuk = { at(p) { act(p, A.BUILD, 3 + rnd() * 3); } }; DOING.beuk = ['loopt naar de muur', 'werkt aan de belegering'];
/* a machine rolls, slowly, and its stones come down. g = a.sg itself, or a.sg.k2: the second machine of a large army */
function machineMove(g, dt) {
  if (g.shot && S.time >= g.shot) { g.shot = 0; fx('dust', g.ex + 0.5, g.ey + 0.9); fx('chip', g.ex + 0.5, g.ey + 0.7); } if (!g.eng || g.gx === undefined) return;
  const u = engWay(g), x = g.x0 + (g.gx - g.x0) * u, y = g.y0 + (g.gy - g.y0) * u; if (u >= 1 || rollAt(x, y)) { g.tx = x; g.ty = y; } else { const j = nearestTile(x, y, 3.5, i => rollAt(i % G.W, (i / G.W) | 0)); if (j >= 0) { g.tx = j % G.W; g.ty = (j / G.W) | 0; } } if (g.tx === undefined) return;
  const l = dist(g.x, g.y, g.tx, g.ty), v = l < 0.03 ? 1 : Math.min(1, Math.max(0.55, dist(g.x0, g.y0, g.gx, g.gy) / (g.eng === 'toren' ? 32 : 15)) * dt / l); g.mv = l > 0.03 ? 1 : 0; g.x += (g.tx - g.x) * v; g.y += (g.ty - g.y) * v;
}
/* one turn of work on a machine: building, waiting until it has arrived, and then the wall or the gate */
function machineWork(P, t, sg, g, rate) {
  if (!g.eng || g.work >= 1) return; const old = g.work, lim = !g.mv ? 1 : g.eng === 'toren' ? 0.97 : 0.63; g.work = Math.max(old, Math.min(lim, old + 0.1 / ENGDAYS[g.eng] * clamp(P.length / 22, 0.45, 1.5) * rate));
  if (g.eng === 'kata') { if (g.work > 0.62) g.shot = S.time + 1.2; for (const z of [0.7, 0.86]) if (old < z && g.work >= z) makeHole(t, g, z > 0.8 ? 2 : 1); }
  if (g.work >= 1) {
    if (g.eng === 'ladder') addLog('zwaard', `De ladders voor de muur van ${t.name} staan klaar`, g.ex, g.ey, 1); else if (g.eng === 'toren') { addLog('zwaard', `${cap1(engName(g))} staat tegen de muur van ${t.name}`, g.ex, g.ey, 2); sg.mood = Math.max(0, sg.mood - 8); }
    else { if (g.gate) { g.hole = sg.poort = 1; gateKeep(t, 0); for (let q = 0; q < 3; q++) fx(q ? 'chip' : 'dust', g.ex + 0.5, g.ey + 0.9); } else makeHole(t, g, 3); addLog('zwaard', HOLE[g.eng](t, g), g.ex, g.ey, 2); sg.mood = Math.max(0, sg.mood - 9); }
  } if (g.hole) sg.hole = 1;
}
/* ---- called five times a second while the army lies before the town. true = the siege is over or became something else ---- */
function siegeTick(a, P, t, R, w, dt) {
  if (t.siege !== a.id) t.siege = a.id; const sg = a.sg || siegeStart(a, t, R); if (sg.sa && S.time > sg.sa) { sg.sa = 0; if (wallShare(t) > 0.45) gateKeep(t, 1); } if (skySign(a, t, R, w, sg)) return true; arrowsFly(a, P, t, sg, dt); machineMove(sg, dt); if (sg.k2) machineMove(sg.k2, dt);
  if (S.time < a.next) return false; a.next = S.time + SIEGETURN; sg.n++; return siegeTurn(a, P, t, R, w, sg);
}
/* one turn of 2.4 hours: the courage of the town, the troubles in the camp, the engine, and then perhaps something happens */
function siegeTurn(a, P, t, R, w, sg) {
  const D = S.rById.get(t.realm), [me, them] = balance(a, P, t, R), q = me / Math.max(0.5, them), d = (S.time - sg.t0) / DAY, night = HN > 21.4 || HN < 4.4, wet = wetHere(a.x, a.y), fd = foodLeft(t), k = D && S.pById.get(D.ruler), here = k && k.town === t.id && !k.army ? k : null, lead = here || t.leader && S.pById.get(t.leader), help = S.armies.some(z => z !== a && z.tgt === t.id && z.state !== 'home' && (z.k === 'ontzet' || z.k === 'hulp' || z.k === 'veld'));
  t.food = Math.max(0, t.food - t.eat * 0.12); const share = wallShare(t); if (share > 0.45 && !sg.poort) gateKeep(t, !S.armies.some(z => z.k === 'uitval' && z.src === t.id)); if (share > 0.45) callIn(t);       /* what lies outside the wall is for the enemy */
  const want = 46 + STUBBORN[t.race] + share * 20 + (lead ? (has(lead, 'dapper') ? 10 : 0) + (has(lead, 'wijs') ? 5 : 0) - (has(lead, 'laf') ? 14 : 0) + lead.cha * 8 : -8) + (fd > 3 ? 8 : fd > 1 ? 0 : fd > 0.3 ? -18 : -34) - clamp(q - 1, -0.8, 3) * 9 + (help ? 18 : 0) - d * 6 - sg.hole * 10 + sg.back * 8; sg.mood = clamp(sg.mood + (want - sg.mood) * 0.14 + rrange(-2.5, 2.5), 0, 100); guardWall(a, t, sg, night);
  if (d > 0.22 && !sg.call) { sg.call = 1; if (!help && D && !D.mini && townsOf(D).length > 1 && chance(0.75)) raiseArmy(D, R, w, { k: 'ontzet', tgt: t }); }       /* a rider got away and brings the news to the other villages */
  /* the camp: rain and cold bring fever, and nobody likes to wait */
  if (d > 0.7 && chance(0.02 + (wet ? 0.07 : 0) + (CN === 3 ? 0.04 : 0) + P.length * 0.0006 + sg.sick * 0.05)) { let n = 0; for (const p of P) if (n < 7 && !p.sick && !(p.imm > S.time) && !p.foe && chance(0.22)) { p.sick = 1.6 + rnd() * 1.6; n++; } if (n > 1) { sg.sick++; a.mor = Math.max(0, a.mor - 5 - n * 1.6); if (sg.sick === 1) addLog('schedel', `In het kamp voor ${t.name} breekt ziekte uit`, a.x, a.y, 2); } }
  const why = a.food <= 0 && a.mor < 40 ? 'Het eten is op' : S.towns.some(z => z.realm === R.id && z.siege && z !== t) && chance(0.2) ? 'Thuis is er gevaar' : CN === 3 && (R.era < 3 || hardNow()) && d > 0.8 && chance(0.25) ? 'De winter is te koud' : sg.sick > 1 && a.mor < 46 && chance(0.4) ? 'De helft van het kamp is ziek' : a.mor < 24 && chance(0.5) || d > 2.4 && q < 1 && chance(0.25) || d > 4 ? 'De soldaten willen naar huis' : ''; if (why && d > 0.3) return liftCamp(a, t, R, w, why);
  if (!night) { const f = (1 + (mixOf(P).u.d_mijn || 0) * 0.12) * (wet ? 0.7 : 1); machineWork(P, t, sg, sg, f); if (sg.k2) machineWork(P, t, sg, sg.k2, f * 0.8); }
  if (night && sg.trick < 2 && d > 0.15 && chance(t.race === RACE_GNOME ? 0.34 : 0.2)) homeTrick(a, P, t, sg);
  if (night) return d > 0.3 && atGate(a, P, t, R, w, sg, share);
  if (fd < 0.12 && d > 0.9 && chance(0.35)) { addLog('vlag', `Uitgeput opent ${t.name} de poorten`, t.x, t.y, 2); capture(t, R, a, w, 'honger'); return true; }
  if (d > 0.6 && sg.mood < 36 && fd < 2.2 && lead && !has(lead, 'laf') && chance((has(lead, 'wreed') || has(lead, 'dapper') || lead.mood < 30 ? 0.3 : 0.14) + (fd < 0.8 ? 0.12 : 0))) return hungerRevolt(a, t, R, w, lead, D);
  if (d > 0.9 && (sg.mood < 46 && chance((46 - sg.mood) * 0.014 + (fd < 0.4 ? 0.14 : 0)) || q > 3 && chance(0.25)) && !help) return yieldTown(a, t, R, w, D);
  if (d > 0.35 && !S.armies.some(z => z.realm === t.realm && z.tgt === t.id && z.state !== 'home') && sg.mood > 50 && (q < 0.75 || fd < 0.8 || lead && has(lead, 'dapper')) && chance(0.2) && breakOut(a, t, R, w, D)) return false;
  const open = !sg.eng || sg.hole || sg.work >= 1; const rk = S.pById.get(R.ruler), hot = rk && (has(rk, 'drift') || has(rk, 'dapper')) ? 1 : 0; if (open && (q > 1.3 && d > 0.95 - hot * 0.45 && chance(0.16 + hot * 0.14 + sg.hole * 0.2) || q > 0.85 && d > 1.6 && chance(0.12 + R.aggro * 0.2)) || !open && q > 2.6 && d > 0.8 && chance(0.1)) return stormTown(a, P, t, R, sg, sg.eng === 'toren' && sg.work >= 1 ? 'toren' : sg.hole ? 'bres' : sg.eng === 'ladder' && sg.work >= 1 ? 'ladder' : 'storm'); return false;
}
function stormTown(a, P, t, R, sg, how) { if (how === 'verraad' || how === 'storm' || sg.poort) gateKeep(t, 0); a.state = 'attack'; sg.ov = sg.mv = sg.go = 0; if (sg.eng && sg.work >= 1 && sg.gx !== undefined) { sg.x = sg.gx; sg.y = sg.gy; } a.cap = 0; a.t1 = S.time; sg.how = how; if (how === 'toren') addLog('zwaard', `Over de brug van ${engName(sg)} springen ${manyOf(R.race)} op de muur van ${t.name}`, sg.ex, sg.ey, 2); else if (how !== 'verraad') addLog('zwaard', how === 'bres' && sg.eng ? sg.poort ? `${RN(R)} stormt door de poort van ${t.name}` : `${RN(R)} stormt door de bres in de muur van ${t.name}` : `${RN(R)} bestormt ${t.name}`, t.x, t.y, 1); raiseAlarm(t, how === 'verraad' ? 3 : 8); for (const p of P) if (!p.foe) { p.nap = null; p.path = null; p.g = ''; p.t = rnd() * 0.5; } return true; }
/* the storm failed: back to the tents */
function stormBack(a, t) { a.state = 'siege'; a.t1 = S.time; a.next = S.time + DAY * 0.15; a.cap = 0; const sg = a.sg; if (sg) { sg.back++; sg.how = ''; sg.mood = Math.min(100, sg.mood + 14); } a.mor = Math.max(0, a.mor - 12); addLog('zwaard', `${t.name} slaat de bestorming af`, t.x, t.y, 2); }
function liftCamp(a, t, R, w, why) { addLog('zwaard', `${RN(R)} breekt het beleg van ${t.name} op. ${why}`, t.x, t.y, 2); addMod(a.realm, a.foe, 'mislukt beleg', -4); warPoint(w, a.foe, 1); a.mor = Math.min(a.mor, 40); t.feast = Math.max(t.feast, DN + 1); armyTurn(a); return true; }

/* ---- what can happen inside ---- */
/* every people has its own way to make the nights long for whoever lies before the town */
const TRICK = [t => `In ${t.name} brandt de hele nacht licht en zingen ze op de muur`, t => `Uit het donker rond ${t.name} komen pijlen, en niemand ziet een elf`, t => `Dwergen halen 's nachts eten naar ${t.name} door een oude mijngang`, t => `Op de muur van ${t.name} slaan orks de hele nacht op hun trommels`, t => `Kabouters sluipen 's nachts het kamp voor ${t.name} in en stelen de soep`];
function homeTrick(a, P, t, sg) {
  sg.trick++; if (sg.trick === 1) addLog('zwaard', TRICK[t.race](t), t.x, t.y, 2); const less = n => { a.mor = Math.max(0, a.mor - n); }; if (t.race === RACE_HUMAN) sg.mood = Math.min(100, sg.mood + 14); else if (t.race === RACE_ELF) { less(10); let n = 0; for (const p of P) if (n < 4 && chance(0.2)) { n++; p.hp = Math.max(p.mhp * 0.2, p.hp - p.mhp * 0.35); fx('arrow', p.x + rrange(-6, 6), p.y - 4, p.x, p.y); } }
  else if (t.race === RACE_DWARF) { t.food += t.eat * 0.8; sg.mood = Math.min(100, sg.mood + 7); } else if (t.race === RACE_ORC) { less(9); sg.mood = Math.min(100, sg.mood + 6); } else { a.food *= 0.25; less(17); sg.mood = Math.min(100, sg.mood + 9); }
}
/* at night somebody walks to the gate: out of ambition, hunger, or because the enemy is his own people or faith */
function atGate(a, P, t, R, w, sg, share) {
  if (!chance(0.07 + Math.max(0, 52 - sg.mood) * 0.005)) return false; let b = null, bv = 1.5; for (const p of t.people) { if (!isAdult(p) || p.army || p.trip || p.job === 'vorst' || p.id === t.leader || p.prophet || p.held) continue; const v = (p.race === R.race && t.race !== R.race ? 2.2 : 0) + (p.faith && p.faith === R.faith && t.faith !== R.faith ? 1.6 : 0) + (p.mood < 30 ? 1.3 : p.mood < 45 ? 0.5 : 0) + (has(p, 'ambitie') ? 1.1 : 0) + (has(p, 'laf') ? 0.6 : 0) - p.brave * 0.6 + rnd() * 0.7; if (v > bv) { bv = v; b = p; } } if (!b) return false;
  if (chance(0.3)) { addLog('zwaard', `De wacht van ${t.name} betrapt ${fullName(b)} 's nachts met een boodschap voor de vijand`, b.x, b.y, 2, b.id); life(b, `wilde ${t.name} verraden aan de vijand en werd verbannen`); leaveTown(b); sg.mood = Math.min(100, sg.mood + 9); return false; }
  addLog('zwaard', share > 0.4 ? `Verraad: ${fullName(b)} opent 's nachts de poort van ${t.name} voor de vijand` : `Verraad: ${fullName(b)} wijst de vijand 's nachts een sluipweg ${t.name} in`, b.x, b.y, 2, b.id); life(b, share > 0.4 ? `opende 's nachts de poort van ${t.name} voor de vijand` : `wees de vijand 's nachts een sluipweg ${t.name} in`); if (!b.title) b.title = 'de verrader'; b.dev = 0; return stormTown(a, P, t, R, sg, 'verraad');
}
/* the people are hungry and their chief will not give in */
function hungerRevolt(a, t, R, w, k, D) {
  const cap = D && D.cap === t.id && D.ruler === k.id, who = `${jobName(k)} ${k.name}`; if (cap && chance(0.45)) {
    let b = null; for (const p of t.people) if (isAdult(p) && p !== k && !p.army && !p.trip && !p.prophet && !isOld(p) && (!b || p.cha + p.brave > b.cha + b.brave)) b = p; if (b) { life(k, `werd van de troon gejaagd door het hongerige ${t.name}`); life(b, `leidde de opstand in het belegerde ${t.name} en sloot vrede`); crownNew(D, b); const L = rel(R.id, D.id); L.trib = { to: R.id, from: D.id, until: S.time + YEAR * (6 + rnd() * 8) }; addLog('kroon', `Opstand in het belegerde ${t.name}: ${fullName(b)} jaagt ${who} van de troon en sluit vrede`, t.x, t.y, BIG(4)); warPoint(w, R.id, 2); t.siege = 0; armyTurn(a); if (w) endWar(w, 0); return true; } }
  addLog('vlag', `Opstand in het belegerde ${t.name}: de mensen jagen ${who} weg en openen de poort`, t.x, t.y, BIG(3.2)); life(k, `werd weggejaagd uit het hongerige ${t.name}`); if (k.job !== 'vorst') { t.leader = 0; k.job = ''; k.sched = null; } capture(t, R, a, w, 'opstand'); return true;
}
/* who could go along as a hostage: a child of the ruler or of the chief */
function hostageOf(t, D) { let b = null; const ks = [D && D.ruler, t.leader].filter(Boolean); for (const p of t.people) if ((ks.includes(p.pa) || ks.includes(p.ma)) && !p.spouse && !p.army && !p.trip && !p.held && p.job !== 'vorst' && ageOf(p) > 5 && ageOf(p) < 30 && (!b || ageOf(p) < ageOf(b))) b = p; return b; }
/* a white flag. What the besieger asks depends on who he is */
function yieldTown(a, t, R, w, D) {
  const k = S.pById.get(R.ruler), last = !D || townsOf(D).length === 1, cap = D && D.cap === t.id, kid = hostageOf(t, D), home = S.tById.get(R.cap), O = [['buit', 0.4 + (k && has(k, 'wreed') ? 2 : 0) + (R.race === RACE_ORC ? 1.8 : 0)]];
  if (t.gold > 4) O.push(['goud', 1.3 + (R.race === RACE_DWARF ? 1.8 : R.race === RACE_HUMAN ? 0.8 : 0) + Math.min(1.4, t.gold / 30)]); if (kid && home) O.push(['kind', 1.4 + (k && (has(k, 'wijs') || has(k, 'vrede')) ? 1.8 : 0) + (R.race === RACE_ELF ? 1.6 : 0)]); if ((cap || last) && D && w && !w.of) O.push(['cijns', last ? 3 : 1.2]);
  if (!last || !w || w.of) O.push(['heer', 2.2 + (k && has(k, 'ambitie') ? 1.6 : 0) + R.aggro * 1.4]); let z = rnd() * O.reduce((s, q) => s + q[1], 0), x = O[0][0]; for (const q of O) { z -= q[1]; if (z <= 0) { x = q[0]; break; } }
  if (x === 'heer') { addLog('vlag', `${t.name} hijst de witte vlag en krijgt een nieuwe heer`, t.x, t.y, 2); capture(t, R, a, w, 'overgave'); return true; }
  if (x === 'cijns') { const L = rel(R.id, D.id); L.trib = { to: R.id, from: D.id, until: S.time + YEAR * (10 + rnd() * 12) }; warPoint(w, R.id, 3); t.siege = 0; armyTurn(a); endWar(w, 0); addLog('vlag', `${RN(D)} onderwerpt zich aan ${rN(R)} en betaalt voortaan schatting`, t.x, t.y, BIG(4)); return true; }
  const take = (n, f) => { const g = Math.floor(t[n] * f); t[n] -= g; a.loot[n] = (a.loot[n] || 0) + g; return g; };
  if (x === 'goud') { const g = take('gold', 0.65); addLog('vlag', `${t.name} koopt de vijand af met ${g} goud`, t.x, t.y, 2); }
  else if (x === 'kind') { life(kid, `ging als gijzelaar naar ${home.name}, zodat ${t.name} vrij bleef`); addLog('vlag', `${t.name} geeft ${kid.name} als gijzelaar mee naar ${home.name}. Het beleg is voorbij`, t.x, t.y, 2, kid.id); joinTown(kid, home, true); addMod(R.id, t.realm, 'gijzelaar', 14, 0.985); }
  else { for (const n of ['food', 'gold', 'iron', 'tools', 'wood']) take(n, 0.5); addMod(R.id, t.realm, 'plundering', -12, 0.98); addLog('vlag', `${t.name} doet de schuren open. De vijand neemt mee wat hij dragen kan en trekt weg`, t.x, t.y, 2); }
  t.spared = S.time + DAY * 10; t.siege = 0; warPoint(w, R.id, 2); a.mor = Math.min(100, a.mor + 10); armyTurn(a); return true;
}
/* the gates open and the defenders come out: a battle under their own wall */
function breakOut(a, t, R, w, D) {
  const L = t.people.filter(p => fighterNow(p, t) && !p.army && !p.trip && !p.held && !p.foe && p.job !== 'priest' && dist2(p.x, p.y, t.x, t.y) < 900).sort((x, y) => (y.job === 'soldaat') - (x.job === 'soldaat') || y.brave - x.brave).slice(0, 40); let m = 0; for (const p of L) m += lineMight(p, D); if (L.length < 7 || !D || m < armyLine(a) * 0.45) return false;
  { const nd = armyLine(a) * (0.9 + rnd() * 0.4); let v = 0, k = 0; while (k < L.length && (k < 10 || v < nd)) v += lineMight(L[k++], D); L.length = k; } gateKeep(t, 0); const path = findPath(t.x, t.y, a.x, a.y, 9000, 3); if (!path || path.length < 3) return false; mkArmy(D, R, w, 'uitval', t, t, L, path); addLog('zwaard', `De poort van ${t.name} gaat open: ${L.length} verdedigers doen een uitval`, t.x, t.y, 2); return true;
}
/* those who can fight stand behind the wall on the side of the enemy */
function guardWall(a, t, sg, night) {
  let n = night ? 3 : 4 + Math.min(9, t.people.length >> 4); const W = G.W, posts = wallShare(t) > 0.45 ? wallPosts(t, 40).sort((i, j) => dist2(i % W, (i / W) | 0, a.x, a.y) - dist2(j % W, (j / W) | 0, a.x, a.y)).slice(0, n) : []; if (!posts.length) { const g = Math.atan2(a.y - t.y, a.x - t.x), r = Math.min(campRing(t) - 6, Math.max(6, t.rad || 8)); for (let k = 0; k < n; k++) posts.push(clampY(t.y + Math.sin(g + (k - n / 2) * 0.13) * r) * W + clampX(t.x + Math.cos(g + (k - n / 2) * 0.13) * r)); }
  sg.post = sg.post ? sg.post.filter(id => { const p = S.pById.get(id); return p && !p.army && !p.foe && p.town === t.id && p.g === 'patrol'; }) : []; for (const p of t.people) { if (n <= sg.post.length) break; if (p.army || p.foe || p.foeA || p.trip || p.held || p.inside || p.act === A.SLEEP || sg.post.includes(p.id) || !fighterNow(p, t)) continue; const i = posts[sg.post.length % posts.length]; if (!p.u) callUp(p, t); dropGoal(p); if (go(p, i % W, (i / W) | 0, 'patrol', 0, 1, 2500)) sg.post.push(p.id); }
}
/* over the wall and back: arrows all day, a wound now and then */
function arrowsFly(a, P, t, sg, dt) {
  sg.sh -= dt; if (sg.sh > 0 || HN > 21 || HN < 5) return; sg.sh = 0.8 + rnd() * 1.6; const D = (sg.post || []).map(id => S.pById.get(id)).filter(p => p && !p.path && !p.inside && p.act === A.GUARD), B1 = P.filter(p => !p.foe && !p.path && unitOf(p) && unitOf(p).rng > 3), near1 = (p, L) => { let b = null, bd = 230; for (const q of L) { const d = dist2(p.x, p.y, q.x, q.y); if (d < bd && !q.inside) { bd = d; b = q; } } return b; }, shoot = (p, q) => { p.dir = q.x >= p.x ? 1 : -1; fx('arrow', p.x, p.y, q.x + rrange(-0.5, 0.5), q.y + rrange(-0.4, 0.4)); if (!chance(wetHere(p.x, p.y) ? 0.1 : 0.17)) return; q.hp -= 9 + rnd() * 9; if (q.hp <= 0) { const w = S.wars.find(z => z.id === a.war); if (w) { if (w.a === sideOf(q)) w.la++; else w.lb++; } S.killed++; die(q, 'strijd', p); } };
  if (D.length) { const p = pick(D), q = near1(p, P); if (q && (unitOf(p) && unitOf(p).rng > 3 || chance(0.4))) shoot(p, q); } if (B1.length && D.length) { const p = pick(B1), q = near1(p, D); if (q) shoot(p, q); }
}
/* the sky takes part: a light above the town or above the camp, or a bolt that hits a wall. true = the siege is over */
function skySign(a, t, R, w, sg) {
  const m = S.miracle; if (!m || m.t <= sg.mt) return false; sg.mt = m.t; const dt1 = dist(m.x, m.y, t.x, t.y), dc = dist(m.x, m.y, a.x, a.y); if (m.k === 'regen' || Math.min(dt1, dc) > campRing(t) + 3) return false; const camp = dc < dt1 && dc < 9, good = m.g;
  if (camp) { a.mor = clamp(a.mor + (good ? 24 : -30), 0, 100); if (!good && (a.mor < 34 || chance(0.35))) return liftCamp(a, t, R, w, 'Ze zagen een teken aan de hemel'); addLog('zwaard', good ? `Licht uit de hemel valt op het kamp voor ${t.name}` : `De hemel treft het kamp voor ${t.name}`, a.x, a.y, 2); return false; }
  if (m.k !== 'zegen' && !good) { const W = G.W; let bi = -1, bd = 7; for (const q of wallsOf(t)) q.i.forEach((i, z) => { if (!q.d[z] || 'HGVWg'.includes(q.k[z])) return; const d = dist2(i % W + 0.5, ((i / W) | 0) + 0.5, m.x, m.y); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) { const v = wallAt(bi), w1 = v[2], z = v[1]; sg.bz = [bi, w1.i[z - 1], w1.i[z + 1]].filter(i => i !== undefined); sg.ex = bi % W; sg.ey = (bi / W) | 0; if (makeHole(t, sg, 3)) { sg.mood = Math.max(0, sg.mood - 18); addLog('zwaard', `De hemel slaat een gat in de muur van ${t.name}`, sg.ex, sg.ey, 2); return false; } } }
  sg.mood = clamp(sg.mood + (good ? 28 : -24), 0, 100); addLog('zwaard', good ? `Licht uit de hemel valt op het belegerde ${t.name}. De mensen vatten moed` : `De hemel treft het belegerde ${t.name}`, t.x, t.y, 2); return false;
}

/* ---- for the interface: null when there is no siege, else {town, townId, by, byId, days, mood, moodName, food (days), foodName, wall 0..1, hole, engine, engineName, work 0..1, camp (men), sick (men), campMood, line = one short sentence that says how it stands} ---- */
function siegeInfo(q) {
  const t = q && typeof q === 'object' ? q : S.tById.get(q), a = siegeOf(t); if (!a) return null; const sg = a.sg, R = S.rById.get(a.realm), P = menOf(a), sick = P.filter(p => p.sick).length, fd = foodLeft(t), m = Math.round(sg.mood);
  const line = a.state === 'attack' ? sg.how === 'verraad' ? 'de poort is open' : sg.how === 'bres' ? sg.poort ? 'ze komen door de poort' : 'ze komen door de bres' : sg.how === 'toren' ? 'ze komen over de muur' : 'de bestorming is begonnen' : fd < 0.4 ? 'er is honger in de stad' : m < 28 ? 'de stad wil opgeven' : sg.hole ? sg.poort ? 'de poort is stuk' : 'er is een gat in de muur' : sick > P.length * 0.25 ? 'het kamp is ziek' : a.mor < 34 ? 'het leger wil naar huis' : sg.eng === 'toren' && sg.work > 0.45 ? sg.work < 1 ? 'de toren rolt naar de muur' : 'de toren staat klaar' : sg.eng === 'ram' && sg.gate && sg.work > 0.6 ? 'de poort kraakt' : sg.eng && sg.work > 0.6 ? 'de muur wankelt' : m > 62 ? 'de stad houdt moed' : 'niemand komt erin of eruit';
  return { town: t.name, townId: t.id, by: R ? R.name : '', byId: a.realm, days: Math.floor((S.time - sg.t0) / DAY * 10) / 10, mood: m, moodName: m > 70 ? 'niemand denkt aan opgeven' : m > 48 ? 'houdt vol' : m > 28 ? 'wankelt' : 'wil opgeven', food: Math.round(fd * 10) / 10, foodName: foodName(fd), wall: wallShare(t), hole: sg.hole, engine: sg.eng, engineName: engName(sg) + (sg.k2 ? ' en ' + engName(sg.k2) : ''), work: Math.round(sg.work * 100) / 100, camp: P.length, sick, campMood: Math.round(a.mor), line };
}
