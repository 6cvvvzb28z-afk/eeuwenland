'use strict';
/* War on the map: a ring in the colour of his realm under every soldier, a banner above every army, the road it will take, a mark on its goal and a sign where blows fall. */
function warDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now) {
  if (!S.armies.length && !S.wars.length) return; const ring = Spr.fx_ring, dot = Spr.fx_dot, rc = new Map(), cOf = id => { let c = rc.get(id); if (c === undefined) { const r = S.rById.get(id); c = r ? col(realmHex(r)) : 0; rc.set(id, c); } return c; };
  if (ring) { const z = Math.max(0.42, 10 / s * 32 / 44); for (const p of S.people) { if (p.inside || p.x < X0 || p.x > X1 || p.y < Y0 || p.y > Y1) continue; const r = soldierOf(p); if (!r) continue; const c = cOf(r); if (c) FL.add(ring, p.x, p.y + 0.1, 0, z, 0, 2, 0, 0, p.foe ? 255 : 215, c, 0, 0, 0, 0, BIAS0); } }
  for (const a of S.armies) {
    const R = S.rById.get(a.realm), t = S.tById.get(a.tgt); if (!R) continue; const c = cOf(a.realm), c2 = col(mixHex(realmHex(R), '#ffffff', 0.72)), go = a.state === 'muster' || a.state === 'march';
    if (go && a.path && dot && s < 26) { const P = a.path, W = G.W; let k0 = 0, bd = 1e9; for (let k = 0; k < P.length; k += 3) { const d = dist2(P[k] % W, (P[k] / W) | 0, a.x, a.y); if (d < bd) { bd = d; k0 = k; } } const sc = 32 / s, ph = (now * 3 | 0) % 3; for (let k = k0 + 2; k < P.length; k += 2) { if ((k / 2 | 0) % 3 === ph) continue; const x = P[k] % W + 0.5, y = ((P[k] / W) | 0) + 0.5; if (x < X0 || x > X1 || y < Y0 || y > Y1) continue; FL.add(dot, x, y, 0, sc, 0, 3, 0, 0, 215, c, 0, 0, 0, 0, BIAS0); } }
    if (t && a.state !== 'home' && dot && t.x > X0 - 8 && t.x < X1 + 8 && t.y > Y0 - 8 && t.y < Y1 + 8) { const on = a.state === 'siege' || a.state === 'attack', n = 36, rad = 5.4, sc = 46 / s; for (let k = 0; k < n; k++) { if (!on && k % 3) continue; const g = k / n * 6.283 + now * (on ? 0.22 : 0.08); FL.add(dot, t.x + 0.5 + Math.cos(g) * rad, t.y + 0.6 + Math.sin(g) * rad * 0.82, 0, sc, 0, 3, 0, 0, on ? 240 : 170, c, 0, 0, 0, 0, BIAS0); } }       /* a turning ring of dots around the village an army is after */
    if (a.x < X0 - 2 || a.x > X1 + 2 || a.y < Y0 - 2 || a.y > Y1 + 4) continue; const k = Spr['flag_' + (R.flag || 0) + '_' + (((now * 3 + a.id) | 0) & 1)], fs = Math.max(1.5, 46 / s); if (k) B.add(k, a.x, a.y, 0.5, fs, 0, 1, 0, 0, 255, 0, 0, c, c2, 0, BIAS0 + 8);
    let f = 0; for (const id of a.ppl) { const p = S.pById.get(id); if (p && p.foe) f++; } if (f) { const b = Spr.bub_fight; if (b) F.add(b, a.x + fs * 0.5, a.y, 0.6 + fs * 0.8 + Math.abs(Math.sin(now * 5)) * 0.2, Math.max(1.1, 40 / s), 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); SHOW.battle = (SHOW.battle || 0) + f; }
  }
}
/* names of the armies, for labelsPick (65_scene.js): put(key, thing with x and y, tiles to the right, px below it, text, class, colour) */
function warLabels(put, v, s) { if (s > 30) return; for (const t of S.towns) { const a = t.siege && S.aById.get(t.siege), R = a && S.rById.get(a.realm); if (R) put('s' + t.id, t, 0.5, 34, 'belegerd door ' + rN(R), 'tn', realmHex(R)); }
  for (const a of S.armies) { const R = S.rById.get(a.realm), src = S.tById.get(a.src); if (R && a.n) put('a' + a.id, a, 0, armyUp, `${a.n} uit ${src ? src.name : R.name}`, 'tn', realmHex(R)); } }
const armyUp = z => -Math.max(1.5 * z, 46) * 1.25 - 6;
