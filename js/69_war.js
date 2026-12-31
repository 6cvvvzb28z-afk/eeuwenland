'use strict';
/* War on the map: a ring in the colour of his realm under every soldier, a banner above every army, the road it will take, a mark on its goal and a sign where blows fall. */
function warDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now) {
  if (!S.armies.length && !S.wars.length) return; const ring = Spr.fx_ring, dot = Spr.fx_dot, rc = new Map(), cOf = id => { let c = rc.get(id); if (c === undefined) { const r = S.rById.get(id); c = r ? col(realmHex(r)) : 0; rc.set(id, c); } return c; };
  if (ring) { const z = Math.max(0.42, 10 / s * 32 / 44); for (const p of S.people) { if (p.inside || p.x < X0 || p.x > X1 || p.y < Y0 || p.y > Y1) continue; const r = soldierOf(p); if (!r) continue; const c = cOf(r); if (c) FL.add(ring, p.x, p.y + 0.1, 0, z, 0, 2, 0, 0, p.foe ? 255 : 215, c, 0, 0, 0, 0, BIAS0); } }
  for (const a of S.armies) {
    const R = S.rById.get(a.realm), t = S.tById.get(a.tgt); if (!R) continue; const c = cOf(a.realm), c2 = col(mixHex(realmHex(R), '#ffffff', 0.72)), go = a.state === 'muster' || a.state === 'march';
    if (go && a.path && dot && s < 26) { const P = a.path, W = G.W; let k0 = 0, bd = 1e9; for (let k = 0; k < P.length; k += 3) { const d = dist2(P[k] % W, (P[k] / W) | 0, a.x, a.y); if (d < bd) { bd = d; k0 = k; } } const sc = 32 / s, ph = (now * 3 | 0) % 3; for (let k = k0 + 2; k < P.length; k += 2) { if ((k / 2 | 0) % 3 === ph) continue; const x = P[k] % W + 0.5, y = ((P[k] / W) | 0) + 0.5; if (x < X0 || x > X1 || y < Y0 || y > Y1) continue; FL.add(dot, x, y, 0, sc, 0, 3, 0, 0, 215, c, 0, 0, 0, 0, BIAS0); } }
    if (t && a.state !== 'home' && dot && t.x > X0 - 8 && t.x < X1 + 8 && t.y > Y0 - 8 && t.y < Y1 + 8) { const on = a.state === 'siege' || a.state === 'attack', n = 36, rad = 5.4, sc = 46 / s; for (let k = 0; k < n; k++) { if (!on && k % 3) continue; const g = k / n * 6.283 + now * (on ? 0.22 : 0.08); FL.add(dot, t.x + 0.5 + Math.cos(g) * rad, t.y + 0.6 + Math.sin(g) * rad * 0.82, 0, sc, 0, 3, 0, 0, on ? 240 : 170, c, 0, 0, 0, 0, BIAS0); } }       /* a turning ring of dots around the village an army is after */
    { const V = a._v || (a._v = { x: a.x, y: a.y, t: now }), z = clamp((now - V.t) * 4, 0, 1), far1 = dist2(V.x, V.y, a.x, a.y) > 90; V.t = now; V.x += (a.x - V.x) * (far1 ? 1 : z); V.y += (a.y - V.y) * (far1 ? 1 : z); }       /* the banner glides along with its army */
    if (a.x < X0 - 2 || a.x > X1 + 2 || a.y < Y0 - 2 || a.y > Y1 + 4) continue; const k = Spr['banner_' + (R.flag || 0)] || Spr['flag_' + (R.flag || 0) + '_0'], fs = Math.max(1.05, 42 / s); if (k) B.add(k, a._v.x, a._v.y, 0, fs, Math.sin(now * 1.7 + a.id) * 0.03, 1, 0, 0, 255, 0, 0, c, c2, 0, BIAS0 + 8);
    let f = 0; for (const id of a.ppl) { const p = S.pById.get(id); if (p && p.foe) f++; } if (f) { const b = Spr.bub_fight; if (b) F.add(b, a._v.x + fs * 0.5, a._v.y, 0.6 + fs * 0.8 + Math.abs(Math.sin(now * 5)) * 0.2, Math.max(1.1, 40 / s), 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); SHOW.battle = (SHOW.battle || 0) + f; }
  }
}
/* names of the armies, for labelsPick (65_scene.js): put(key, thing with x and y, tiles to the right, px below it, text, class, colour) */
function warLabels(put, v, s) { if (s > 30) return; for (const t of S.towns) { const a = t.siege && S.aById.get(t.siege), R = a && S.rById.get(a.realm); if (R) put('s' + t.id, t, 0.5, 34, 'belegerd door ' + rN(R), 'tn', realmHex(R)); }
  for (const a of S.armies) { const R = S.rById.get(a.realm), src = S.tById.get(a.src); if (R && a.n) put('a' + a.id, a._v || a, 0, armyUp, `${a.n} uit ${src ? src.name : R.name}`, 'tn', realmHex(R)); } }
const armyUp = z => -Math.max(1.5 * z, 46) * 1.25 - 6;

/* ---- what kind of soldier is this: helmet, weapon, shield, the animal below him and the way he fights, all from UNIT in 35_units.js ----
   HOW: slag = swings, stoot = spear up on the road and level in the fight, schiet = aims, werp = throws and has empty hands for a moment, zwaai = whirls a sling, trom = beats the drum */
const HELMOF = ['hat_helm', 'hat_elf', 'hat_dwerg', 'hat_ork', 'hat_pan'], HELMC = [0xff5880b0, 0xff58a4ec, 0xffb8b4b0, 0xffffffff, 0xff70dcff];       /* leather, bronze, iron, steel, gold */
const helmTint = p => HELMC[gearOf(p)];
function helmOf(p) { const U = unitOf(p), g = gearOf(p); if (U && U.helm && Spr[U.helm] && (U.helm === 'hat_miner' || g > 0)) return U.helm; const h = g ? HELMOF[p.race] : p.race === RACE_HUMAN ? 'hat_kap' : HELMOF[p.race]; return Spr[h] ? h : 'hat_helm'; }
const _ul = { tool: '', ride: 0, pose: '', rot: 0, dx: 0, dy: 0, sh: 0, hide: 0 };
function unitLook(p, act, B, now, s) {
  const U = UNIT[p.u], L = _ul; if (!U || p.held) return null; L.tool = Spr[U.tool] ? U.tool : U.r === 'schut' ? 't_bow' : U.r === 'zwaard' ? 't_axe' : 't_spear'; L.ride = L.rot = L.dx = L.dy = L.hide = 0; L.pose = ''; L.sh = U.sh || 0; const duty = p.army || p.foe || act === A.GUARD || act === A.TRAIN || p.g === 'patrol'; if (!duty || act === A.SLEEP || act === A.SIT || act === A.EAT) { if (!p.path || p.cn || p.bn) L.tool = ''; L.sh = 0; return L; }       /* off duty: no horse at the feast */
  const flip = p.dir < 0, k = flip ? -1 : 1, go = !!p.path || !!p.foe && p.cd <= 0, fight = !p.path && (act === A.FIGHT || act === A.TRAIN), ph = now * 1.25 + p.id * 0.37, b = ph - Math.floor(ph);
  if (U.mount) { const q = sp2('a_' + U.mount + '_', 'w' + (go ? (p.path ? p.ph * 2.4 | 0 : now * 7 | 0) & 3 : 0)); if (q) { B.add(q, p.x - k * 0.04, p.y + 0.01, 0, 0.96, 0, 0, flip, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 - 2); L.ride = RIDEUP[U.mount] || 0.45; L.pose = 's0'; } }
  switch (U.how) {
    case 'stoot': if (fight) { const t = b < 0.3 ? b / 0.3 : 1 - (b - 0.3) / 0.7; L.rot = 1.42; L.dx = -7 + t * 8; L.dy = -1; if (!U.mount) L.pose = t > 0.5 ? 'k1' : 'a0'; } else L.rot = p.path ? 0.1 + Math.sin(p.ph * 5) * 0.04 : 0; break;
    case 'schiet': L.rot = fight ? 0 : p.path ? 0.25 : 0; if (fight) { L.pose = 'k1'; L.dy = -5; } break;
    case 'werp': if (fight) { L.rot = b < 0.55 ? lerp(0.5, -0.9, b / 0.55) : 0; L.hide = b > 0.6 ? 1 : 0; L.pose = b < 0.55 ? 'k0' : 'k1'; } break;
    case 'zwaai': if (fight) { L.rot = b < 0.8 ? now * 17 : 1.3; L.pose = b < 0.8 ? 'k0' : 'k1'; } else L.rot = 2.6; break;
    case 'trom': if (p.act !== A.SLEEP) { const t = Math.floor(now * (fight ? 7 : 4) + p.id) & 1; L.pose = p.path ? '' : t ? 'k1' : 'a0'; L.dy = -3; L.dx = -2; } break;
    default: if (fight) { const t = b < 0.5 ? b * 2 : 2 - b * 2; L.rot = lerp(1.35, -0.75, t * t * (3 - 2 * t)); if (!U.mount) L.pose = b < 0.5 ? 'k0' : 'k1'; } else L.rot = p.path ? 0.12 + Math.sin(p.ph * 5) * 0.06 : 0;
  }
  return L;
}
const RIDEUP = { tampaard: 0.46, tamhert: 0.5, tamwolf: 0.3 };
