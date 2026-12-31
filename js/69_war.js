'use strict';
/* War on the map: a ring in the colour of his realm under every soldier, a banner above every army, the road it will take, a mark on its goal and a sign where blows fall. Battles (35_battle.js): lines, runaways, the wounded, and the field that stays behind. */
function warDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now) {
  if (S.fields && S.fields.length) fieldsDraw(B, FL, X0, X1, Y0, Y1, s); if (s > 4) for (const t of S.towns) if (t.shut) doorsDraw(t, B, X0, X1, Y0, Y1); if (!S.armies.length && !S.wars.length) return; const ring = Spr.fx_ring, dot = Spr.fx_dot, rc = new Map(), cOf = id => { let c = rc.get(id); if (c === undefined) { const r = S.rById.get(id); c = r ? col(realmHex(r)) : 0; rc.set(id, c); } return c; }, glow = c => { const m = Math.max(c & 255, c >> 8 & 255, c >> 16 & 255); if (m > 175 || !c) return c; const k = 175 / Math.max(40, m); return (0xff000000 | Math.min(255, (c >> 16 & 255) * k) << 16 | Math.min(255, (c >> 8 & 255) * k) << 8 | Math.min(255, (c & 255) * k)) >>> 0; };       /* dark colours would not be seen on the grass */
  if (ring) { const z = Math.max(0.42, 10 / s * 32 / 44); for (const p of S.people) { if (p.inside || p.g === 'over' || p.x < X0 || p.x > X1 || p.y < Y0 || p.y > Y1) continue; const r = soldierOf(p); if (!r) continue; const c = glow(cOf(r)); if (c) FL.add(ring, p.x, p.y + 0.1, 0, z, 0, 2, 0, 0, p.bt && p.bt.st ? 90 : p.foe ? 255 : 215, c, 0, 0, 0, 0, BIAS0); } }       /* whoever runs or lies down loses his glow */
  if (S.battles) for (const b of S.battles) battleDraw(b, B, FL, F, X0, X1, Y0, Y1, s, now); if (s > 5) for (const a of S.armies) if (a.sg && (a.state === 'siege' || a.state === 'attack' || a.state === 'battle')) campDraw(a, B, F, X0, X1, Y0, Y1, s, now);
  for (const a of S.armies) {
    const R = S.rById.get(a.realm), t = S.tById.get(a.tgt); if (!R) continue; const c = cOf(a.realm), c2 = col(mixHex(realmHex(R), '#ffffff', 0.72)), go = a.state === 'muster' || a.state === 'march';
    if (go && a.path && dot && s < 26) { const P = a.path, W = G.W; let k0 = 0, bd = 1e9; for (let k = 0; k < P.length; k += 3) { const d = dist2(P[k] % W, (P[k] / W) | 0, a.x, a.y); if (d < bd) { bd = d; k0 = k; } } const sc = 32 / s, ph = (now * 3 | 0) % 3; for (let k = k0 + 2; k < P.length; k += 2) { if ((k / 2 | 0) % 3 === ph) continue; const x = P[k] % W + 0.5, y = ((P[k] / W) | 0) + 0.5; if (x < X0 || x > X1 || y < Y0 || y > Y1) continue; FL.add(dot, x, y, 0, sc, 0, 3, 0, 0, 215, c, 0, 0, 0, 0, BIAS0); } }
    if (t && a.state !== 'home' && a.state !== 'battle' && a.k !== 'veld' && dot && t.x > X0 - 8 && t.x < X1 + 8 && t.y > Y0 - 8 && t.y < Y1 + 8) { const on = a.state === 'siege' || a.state === 'attack', n = 36, rad = 5.4, sc = 46 / s; for (let k = 0; k < n; k++) { if (!on && k % 3) continue; const g = k / n * 6.283 + now * (on ? 0.22 : 0.08); FL.add(dot, t.x + 0.5 + Math.cos(g) * rad, t.y + 0.6 + Math.sin(g) * rad * 0.82, 0, sc, 0, 3, 0, 0, on ? 240 : 170, c, 0, 0, 0, 0, BIAS0); } }       /* a turning ring of dots around the village an army is after */
    const ld = a.bat && a.led && S.pById.get(a.led), hold1 = ld && ld.bt && !ld.bt.st; if (a.bat) { a._bx = hold1 ? ld.x : a.x; a._by = hold1 ? ld.y - 0.05 : a.y; }       /* in a battle the banner stands beside the leader */
    { const camp = !a.bat && a.sg && a.state === 'siege', ax = a.bat ? a._bx : camp ? a.cx + 0.5 : a.x, ay = a.bat ? a._by : camp ? a.cy - 1.1 : a.y, V = a._v || (a._v = { x: ax, y: ay, t: now }), z = clamp((now - V.t) * 4, 0, 1), far1 = dist2(V.x, V.y, ax, ay) > 90; V.t = now; V.x += (ax - V.x) * (far1 ? 1 : z); V.y += (ay - V.y) * (far1 ? 1 : z); }       /* the banner glides along with its army */
    if (a.x < X0 - 2 || a.x > X1 + 2 || a.y < Y0 - 2 || a.y > Y1 + 4 || typeof onWater === 'function' && onWater(a)) continue; const k = Spr['banner_' + (R.flag || 0)] || Spr['flag_' + (R.flag || 0) + '_0'], fs = Math.max(1.05, 42 / s); if (k) B.add(k, a._v.x, a._v.y, 0, fs, Math.sin(now * 1.7 + a.id) * 0.03, 1, 0, 0, 255, 0, 0, c, c2, 0, BIAS0 + 8);
    let f = 0; for (const id of a.ppl) { const p = S.pById.get(id); if (p && p.foe) f++; } if (f && a.bat) SHOW.battle = (SHOW.battle || 0) + f; else if (f) { const b = Spr.bub_fight; if (b) F.add(b, a._v.x + fs * 0.5, a._v.y, 0.6 + fs * 0.8 + Math.abs(Math.sin(now * 5)) * 0.2, Math.max(1.1, 40 / s), 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); SHOW.battle = (SHOW.battle || 0) + f; }
  }
}
/* while the gates are shut you see the doors, each people its own; they stand behind the arch of the gate */
function doorsDraw(t, B, X0, X1, Y0, Y1) {
  const W = G.W; for (const w of wallsOf(t)) { const r = w.r === undefined ? t.race : w.r, a = Spr['k_dicht_' + r], b = Spr['k_dichtv_' + r]; for (let z = 0; z < w.i.length; z++) {
    const k = w.k[z]; if (!w.d[z] || k !== 'H' && k !== 'V' && k !== 'W') continue; const x = w.i[z] % W, y = (w.i[z] / W) | 0; if (x < X0 - 3 || x > X1 + 3 || y < Y0 - 3 || y > Y1 + 4) continue;
    if (k === 'H') { if (a) B.add(a, x + 1, y + 0.96, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); } else if (b) B.add(b, x + 0.5, y + 1.94, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); } }
}
/* the camp before a town (35_siege.js): tents around a fire, and the engine on its way to the wall */
function campDraw(a, B, F, X0, X1, Y0, Y1, s, now) {
  const sg = a.sg, R = S.rById.get(a.realm), c = R ? col(realmHex(R)) : WHITE, cx = a.cx, cy = a.cy, seen = (x, y) => x > X0 - 3 && x < X1 + 3 && y > Y0 - 2 && y < Y1 + 4; if (seen(cx, cy) || seen(cx + 4, cy + 3) || seen(cx - 4, cy - 3)) {
    for (const [x, y, k, flip, z] of campTents(a)) { const q = Spr['k_tent_' + k]; if (q) B.add(q, x, y, 0, z, 0, 1, flip, 0, 255, 0xff5f8fc4, 0xff33475c, c, 0xffd6ecf6, 0, BIAS0); }
    const fl = Spr['fx_flame_' + ((now * 9 + a.id | 0) & 3)]; if (fl && walkable(cx + 0.5, cy + 0.5)) { F.add(fl, cx + 0.5, cy + 0.6, 0.05, Math.max(0.8, 20 / s), 0, 2, 0, 0, 255, 0xff9fdcff, 0, 0, 0, 0, BIAS0); if (Bf.lights.length < 1500) Bf.lights.push(cx + 0.5, cy + 0.2, 4.4, 0, 1, 0.66, 0.3, 0.16 + Lit.night * 0.75 + 0.05 * Math.sin(now * 10 + a.id)); } }
  if (sg.eng && seen(sg.x, sg.y)) engineDraw(a, sg, B, F, s, now); if (sg.k2 && seen(sg.k2.x, sg.k2.y)) engineDraw(a, sg.k2, B, F, s, now);
}
/* the machine before the wall (pictures k_ram_, k_toren_ and k_blijde_ of every people in 54_city.js; k_ram_0 and k_ram_1, k_ladder and k_gang are the simple things of the first ages). It rises in the camp, rolls to the wall and does its work:
   a ram strikes, a thrower jumps at every shot, a tower lets its bridge down when the storm begins. _0 at rest, _1 at work, _2 on the move; the tree giant and the troll walk with _2 and _3 */
const WALKER = { ram_1: 1, ram_3: 1 }, STONEC = [WHITE, 0xffffe6b4, 0xff6a5f5a, 0xffa8dcf4, WHITE];
function engineDraw(a, sg, B, F, s, now) {
  const siege = a.state === 'siege', day = HN > 5 && HN < 21, m = engMade(sg), build = sg.work < m, roll = siege && !!sg.mv, step = (now * 2.4 | 0) & 1, flip = sg.ex < sg.x ? 1 : 0, k = flip ? -1 : 1, left = sg.shot ? sg.shot - S.time : 0, mine = sg.mk && Spr['k_' + sg.mk + '_0'];
  const on = siege && day && !roll && !build && sg.work < 1, ph = now * 0.8 % 1, hit = sg.eng === 'ram' && on && ph < 0.35; let f = 0, x = sg.x + 0.5, clip = 0;
  if (mine) { f = roll ? WALKER[sg.mk] ? 2 + step : step * 2 : hit || sg.eng === 'kata' && left > 0.35 || sg.eng === 'toren' && a.state === 'attack' && sg.how === 'toren' ? 1 : 0; if (build) clip = clamp(sg.work / m * 250, 16, 250) | 0; }
  const kata = sg.eng === 'kata' && Spr.k_katapult_0, n = mine ? 'k_' + sg.mk + '_' + f : sg.eng === 'mijn' ? 'k_gang' : sg.eng === 'ladder' ? 'k_ladder' : kata ? left > 0.5 ? 'k_katapult_1' : roll && step ? 'k_katapult_2' : 'k_katapult_0' : hit ? 'k_ram_1' : 'k_ram_0', q = Spr[n]; if (!q || sg.eng === 'mijn' && sg.work < 0.12) return;
  const kick = sg.eng === 'kata' && left > 0.9 ? (left - 0.9) / 0.3 : 0, y = sg.y + 0.6, high = sg.eng === 'toren' && mine && dist2(sg.x, sg.y, sg.gx, sg.gy) < 1 ? sg.ey + 2.1 - y : 0; x -= k * 0.17 * kick; B.add(q, x, y + high, high,       /* high: its bridge lies over the wall, not behind it */
     sg.eng === 'mijn' ? 0.6 + Math.min(0.4, sg.work) : mine ? 1 : 0.95, -k * 0.035 * kick, 0, flip, 0, 255, WHITE, 0, 0, 0, clip, BIAS0);
  const M = SprM[n], P = M && M.los, lx = P ? (P[0] - q[4]) / 32 * k : 0, lz = P ? (q[5] - P[1]) / 32 : 2.3;
  if (hit && P && ph < 0.06 && !App.paused && s > 9) part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, c: 0xffb8c8d8, x: x + lx, y: y + 0.05, z: lz, vx: k * rr(-0.6, 0.1), vz: rr(0.1, 0.6), d: rr(0.5, 0.9), s: 0.25, s1: rr(0.6, 1), a: 0.4 });
  if (build && !App.paused && s > 9 && day && Math.random() < 0.05) part({ n: 'fx_smoke_0', m: 0, c: 0xffb8c8d8, x: x + rr(-1, 1), y: y + 0.05, z: rr(0, 1.2), vx: rr(-0.2, 0.2), vz: 0.2, d: 1, s: 0.2, s1: 0.6, a: 0.35 });
  if (sg.eng !== 'kata' || left <= 0 || sg.mk === 'blijde_4') return; const u = 1 - left / 1.2, race = mine && sg.mk[7] ? +sg.mk[7] : 0, st = Spr.rock_0;
  if (race === RACE_DWARF && u < 0.16) { if (Bf.lights.length < 1500) Bf.lights.push(x + lx, y - 0.4, 5, 0, 1, 0.72, 0.36, 1.1 * (1 - u / 0.16)); if (!App.paused && s > 6) for (let z = 0; z < 2; z++) part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, c: WHITE, x: x + lx, y: y + 0.02, z: lz, vx: k * rr(0.4, 2), vz: rr(0, 0.5), d: rr(0.8, 1.6), s: 0.3, s1: rr(1, 1.8), a: 0.5 }); }
  if (st && u > 0.06) { const v = (u - 0.06) / 0.94, X = lerp(x + lx, sg.ex + 0.5, v), Y = lerp(y, sg.ey + 0.6, v), Z = lz * (1 - v) + (race === RACE_DWARF ? 2.5 : 9) * v * (1 - v) + 0.7 * v; B.add(st, X, Y, Z, race === RACE_DWARF ? 0.26 : 0.36, now * 9, 0, 0, 0, 255, STONEC[race], 0, 0, 0, 0, BIAS0); if (race === RACE_ORC) { const fl = Spr['fx_flame_' + ((now * 12 | 0) & 3)]; if (fl) F.add(fl, X, Y, Z - 0.05, 0.75, 0, 2, 0, 0, 255, 0xff9fdcff, 0, 0, 0, 0, BIAS0); if (Bf.lights.length < 1500) Bf.lights.push(X, Y - Z * 0.5, 3, 0, 1, 0.6, 0.25, 0.5); } }
}
/* a battle that is going on: weapons in the grass, dust or mud where the lines meet, swords above it all */
const FALLEN = ['v_speer', 't_shield', 'v_zwaard', 'v_pijl'];
function battleDraw(b, B, FL, F, X0, X1, Y0, Y1, s, now) {
  if (b.x < X0 - 12 || b.x > X1 + 12 || b.y < Y0 - 9 || b.y > Y1 + 9) return; if (b.ph === 0 && (HN > 17.5 || HN < 4.8) && S.time - b.t > 5) campFires(b, F, s, now); if (s > 8) for (const q of b.fall) bitDraw(b.x, b.y, q, B, FL, 255); if (b.ph < 3) return;
  const sg = Spr.bub_fight; if (sg && b.ph === 3) F.add(sg, b.x, b.y, 4.6 + Math.abs(Math.sin(now * 5)) * 0.25, Math.max(1.2, 46 / s), 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0);
  if (b.ph === 3 && s > 9 && !App.paused && Math.random() < 0.3) { const wet = wetHere(b.x, b.y), snow = snowHere(b.x, b.y), x = b.x + rr(-3.2, 3.2), y = b.y + rr(-4.2, 4.2); if (wet && !snow) part({ n: 'fx_drop', m: 0, x, y, vx: rr(-0.9, 0.9), vz: rr(0.8, 2), g: 6, d: rr(0.3, 0.5), s: 0.7, c: 0xff4a6a86 }); else part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, c: snow ? WHITE : 0xff8db4cc, x, y, z: 0.1, vx: rr(-0.3, 0.3), vz: rr(0.15, 0.5), d: rr(0.9, 1.6), s: 0.5, s1: rr(1.1, 1.8), a: 0.3 }); }
}
/* they wait for the morning: three fires behind each line */
function campFires(b, F, s, now) { for (const q of b.sd) for (let k = -1; k <= 1; k++) { const x = b.x - q.d * (b.h + 4.6 + (k ? 0 : 1.2)), y = b.y + k * 3.1, fl = Spr['fx_flame_' + ((now * 9 + k + 2 | 0) & 3)]; if (!walkable(x, y)) continue; if (fl) F.add(fl, x, y, 0.05, Math.max(0.8, 20 / s), 0, 2, 0, 0, 255, 0xff9fdcff, 0, 0, 0, 0, BIAS0); if (Bf.lights.length < 1500) Bf.lights.push(x, y - 0.3, 4.2, 0, 1, 0.66, 0.3, 0.2 + Lit.night * 0.75 + 0.05 * Math.sin(now * 10 + k)); } }
function bitDraw(x0, y0, [dx, dy, k, r], B, FL, al) {
  const x = x0 + dx, y = y0 + dy, i = (y | 0) * G.W + (x | 0); if (G.bld[i] || G.road[i] > 1 || !G.cost[i]) return; const h = hash2(dx * 100 | 0, dy * 100 | 0), q = Spr[FALLEN[k]]; if (!q) return; if (k !== 1) { B.add(q, x, y, 0, 0.95, (h - 0.5) * 0.5, 0, h < 0.5, 0, al, WHITE, 0, 0, 0, 0, BIAS0); return; }
  const R = S.rById.get(r), c = R ? col(realmHex(R)) : 0xff8a7f78, v = h < 0.3 && Spr.v_vaan; if (v) B.add(v, x, y, 0, 1.15, (h - 0.15) * 0.8, 1, 0, 0, al, 0xff5f8fc4, 0xff33475c, c, 0xffd6ecf6, 0, BIAS0); else FL.add(q, x, y, 0, 0.95, h * 6.28, 1, 0, 0, al, c, 0xffd6ecf6, c, 0xffd6ecf6, 0, BIAS0);
}
/* what stays: people take the weapons away one by one, the mound is still there when everybody who saw it is old. Flowers grow on it after a year */
function fieldsDraw(B, FL, X0, X1, Y0, Y1, s) {
  if (s < 5) return; for (const f of S.fields) {
    if (f.x < X0 - 9 || f.x > X1 + 9 || f.y < Y0 - 7 || f.y > Y1 + 8) continue; const y = (S.time - f.t) / YEAR, n = Math.ceil(f.bits.length * clamp(1.15 - y / 14, 0, 1)); if (s > 8) for (let k = 0; k < n; k++) { const q = f.bits[k]; if (f.n > 2 && Math.abs(q[0]) < 1.5 && q[1] > -1 && q[1] < 0.8) continue; bitDraw(f.x, f.y, q, B, FL, 255); }
    if (f.n < 3) continue; const i = (f.y | 0) * G.W + (f.x | 0); if (G.bld[i] || !G.cost[i]) continue; const big = f.n > 8 ? 1 : 0, sn = snowAt(i) > 0.22, m = Spr['v_heuvel_' + big + (sn ? '_s' : '')], up = clamp(y / 0.2, 0.35, 1); if (!m) continue; B.add(m, f.x, f.y, 0, (0.92 + Math.min(0.3, f.n / 50)) * up, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0);
    if (y > 1 && !sn && CN < 2) for (let k = 0; k < 5; k++) { const w = Spr['flower_' + ((k + big) & 3)]; if (w) B.add(w, f.x + (hash2(k, f.n) - 0.5) * (big ? 2.3 : 1.6), f.y + 0.05 + hash2(k, 7) * 0.2, 0.08 + hash2(k, 9) * 0.3, 0.6, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 6); }
  }
}
/* names of the armies, for labelsPick (65_scene.js): put(key, thing with x and y, tiles to the right, px below it, text, class, colour) */
function warLabels(put, v, s) { if (s > 30) return; for (const t of S.towns) { const a = t.siege && S.aById.get(t.siege), R = a && S.rById.get(a.realm); if (R) { const q = siegeInfo(t); put('s' + t.id, t, 0.5, 34, q && (S.time / 9 | 0) & 1 ? q.line : 'belegerd door ' + rN(R), 'tn', realmHex(R)); } }
  for (const a of S.armies) { const R = S.rById.get(a.realm), src = S.tById.get(a.src); if (R && a.n) put('a' + a.id, a._v || a, 0, armyUp, `${a.bat ? standing(a) : a.n} uit ${src ? src.name : R.name}`, 'tn', realmHex(R)); }
  for (const t of S.towns) if (t.brand) put('s' + t.id, t, 0.5, 34, t.name + ' brandt', 'tn cap', '#c0392b'); if (S.burnt && s > 6.5) for (const q of S.burnt) if (!q.her && S.time - q.t > DAY * 2 && S.time - q.t < YEAR * 60) put('q' + q.id, q, 0, [22, 38], 'resten van ' + q.n, 'tn', '#8a7a68'); for (const q of refugees()) put('r' + q.id, q, 0, z => -1.5 * z - 14, `${q.n} vluchtelingen uit ${q.v}`, 'tn', '#8a7a68');
  if (S.battles) for (const b of S.battles) put('v' + b.id, b, 0, [z => -7.2 * z, z => 6.6 * z, z => -5 * z], b.name, 'tn cap', '#c0392b'); if (S.fields && s > 6.5) for (const f of S.fields) if (S.time - f.t < YEAR * 40 && f.n > 2) put('v' + Math.round(f.t), f, 0, [22, 38], f.name, 'tn', '#8a7a68'); }
/* the groups that are on the run, seen a few times in a second: [{id, x, y, n, v village they left}] */
const Refu = { t: -9, S: null, L: [] };
function refugees() {
  if (Refu.S === S && Math.abs(S.time - Refu.t) < 0.3) return Refu.L; Refu.S = S; Refu.t = S.time; const M = new Map(); for (const k of S.treks) if (k.vlucht) M.set(k.id, { id: k.id, x: 0, y: 0, n: 0, v: k.vlucht }); if (!M.size) return Refu.L = [];
  for (const p of S.people) { const q = p.trek && M.get(p.trek); if (q) { q.x += p.x; q.y += p.y; q.n++; } } Refu.L = [...M.values()].filter(q => q.n > 3); for (const q of Refu.L) { q.x /= q.n; q.y /= q.n; } return Refu.L;
}
const standing = a => { let n = 0; for (const id of a.ppl) { const p = S.pById.get(id); if (p && !(p.bt && p.bt.st)) n++; } return n; };
const armyUp = z => -Math.max(1.5 * z, 46) * 1.25 - 6;

/* ---- what kind of soldier is this: helmet, weapon, shield, the animal below him and the way he fights, all from UNIT in 35_units.js ----
   HOW: slag = swings, stoot = spear up on the road and level in the fight, schiet = aims, werp = throws and has empty hands for a moment, zwaai = whirls a sling, trom = beats the drum */
const HELMOF = ['hat_helm', 'hat_elf', 'hat_dwerg', 'hat_ork', 'hat_pan'], HELMC = [0xff5880b0, 0xff58a4ec, 0xffb8b4b0, 0xffffffff, 0xff70dcff];       /* leather, bronze, iron, steel, gold */
const helmTint = p => HELMC[gearOf(p)];
function helmOf(p) { const U = unitOf(p), g = gearOf(p); if (U && U.helm && Spr[U.helm] && (U.helm === 'hat_miner' || g > 0)) return U.helm; const h = g ? HELMOF[p.race] : p.race === RACE_HUMAN ? 'hat_kap' : HELMOF[p.race]; return Spr[h] ? h : 'hat_helm'; }
const _ul = { tool: '', ride: 0, pose: '', rot: 0, dx: 0, dy: 0, sh: 0, hide: 0 };
function unitLook(p, act, B, now, s) {
  const U = UNIT[p.u], L = _ul; if (!U || p.held) return null; L.tool = Spr[U.tool] ? U.tool : U.r === 'schut' ? 't_bow' : U.r === 'zwaard' ? 't_axe' : 't_spear'; L.ride = L.rot = L.dx = L.dy = L.hide = 0; L.pose = ''; L.sh = U.sh || 0; if (p.g === 'over' && p.army) { const A1 = S.aById.get(p.army), q = A1 && A1.sg; L.ride = !q ? 0 : q.eng === 'toren' ? 1.4 + Math.max(0, p.y - q.ey - 0.8) : !p.path ? 1.4 : 1.4 * clamp(1.5 - dist(p.x, p.y, q.ex + 0.5, q.ey + 0.5), 0, 1); }       /* over the bridge of a tower, or up a ladder */ if (p.bt && p.bt.st === 2) { L.tool = ''; L.sh = 0; L.pose = hash2(p.id, 3) < 0.6 ? 'z0' : 'r0'; return L; } const duty = p.army || p.foe || act === A.GUARD || act === A.TRAIN || p.g === 'patrol'; if (!duty || act === A.SLEEP || act === A.SIT || act === A.EAT) { if (!p.path || p.cn || p.bn) L.tool = ''; L.sh = 0; return L; }       /* off duty: no horse at the feast */
  const bt = p.bt, mv = !!p.path || !!(bt && bt.mv), flip = p.dir < 0, k = flip ? -1 : 1, go = mv || !bt && !!p.foe && p.cd <= 0, fight = !mv && (act === A.FIGHT || act === A.TRAIN), ph = now * 1.25 + p.id * 0.37, b = ph - Math.floor(ph), rush = bt && mv && p.foe; if (bt && !p.path && mv && !U.mount) L.pose = 'w' + ((p.ph * 3.4 | 0) & 3); if (bt && bt.st === 1) { L.sh = 0; if (hash2(p.id, 12) < 0.5) L.tool = ''; }       /* half of the runaways have thrown everything away */
  if (U.mount) { const q = sp2('a_' + U.mount + '_', 'w' + (go ? (mv ? p.ph * 2.4 | 0 : now * 7 | 0) & 3 : 0)); if (q) { B.add(q, p.x - k * 0.04, p.y + 0.01, 0, 0.96, 0, 0, flip, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 - 2); L.ride = RIDEUP[U.mount] || 0.45; L.pose = 's0'; } }
  switch (U.how) {
    case 'stoot': if (fight) { const t = b < 0.3 ? b / 0.3 : 1 - (b - 0.3) / 0.7; L.rot = 1.42; L.dx = -7 + t * 8; L.dy = -1; if (!U.mount) L.pose = t > 0.5 ? 'k1' : 'a0'; } else L.rot = rush ? 1.2 + Math.sin(p.ph * 5) * 0.05 : mv ? 0.1 + Math.sin(p.ph * 5) * 0.04 : 0; break;
    case 'schiet': L.rot = fight ? 0 : mv ? 0.25 : 0; if (fight) { L.pose = 'k1'; L.dy = -5; } break;
    case 'werp': if (fight) { L.rot = b < 0.55 ? lerp(0.5, -0.9, b / 0.55) : 0; L.hide = b > 0.6 ? 1 : 0; L.pose = b < 0.55 ? 'k0' : 'k1'; } break;
    case 'zwaai': if (fight) { L.rot = b < 0.8 ? now * 17 : 1.3; L.pose = b < 0.8 ? 'k0' : 'k1'; } else L.rot = 2.6; break;
    case 'trom': if (p.act !== A.SLEEP) { const t = Math.floor(now * (fight ? 7 : 4) + p.id) & 1; if (!mv) L.pose = t ? 'k1' : 'a0'; L.dy = -3; L.dx = -2; } break;
    default: if (fight) { const t = b < 0.5 ? b * 2 : 2 - b * 2; L.rot = lerp(1.35, -0.75, t * t * (3 - 2 * t)); if (!U.mount) L.pose = b < 0.5 ? 'k0' : 'k1'; } else L.rot = rush ? -0.45 + Math.sin(p.ph * 5) * 0.12 : mv ? 0.12 + Math.sin(p.ph * 5) * 0.06 : 0;
  }
  return L;
}
const RIDEUP = { tampaard: 0.46, tamhert: 0.5, tamwolf: 0.3 };
