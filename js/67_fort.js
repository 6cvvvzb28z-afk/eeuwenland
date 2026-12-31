'use strict';
/* Forts as you see them (43_fort.js). The wall, the gate and the bridge are drawn like those of a town. Here is what stands in the yard: tents and a pot on the fire while they build,
   later a well, straw for the horses, wood and barrels; and the beacon that burns on the keep when an army comes */
function fortThings(f) {
  if (f._th && f._th.st === f.st && f._th.b === f.hb) return f._th; const W = G.W, on = new Set(f.in), o = [], b = f.hb && S.bById.get(f.hb), g = vestGates(f.w)[0], used = new Set(); o.st = f.st; o.b = f.hb;
  const free = (x, y, m = 1) => { for (let v = -m; v <= 0; v++) for (let u = -m; u <= m; u++) { const i = (y + v) * W + x + u; if (!on.has(i) || used.has(i) || G.bld[i] || !on.has(i + W) || !on.has(i + 2 * W)) return false; } if (b && x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 4 && y <= b.y + b.h + 1) return false; if (g && (g[2] === 'h' ? Math.abs(x - g[0] - 0.5) < 1.6 : Math.abs(y - g[1] - 0.5) < 1.6 && Math.abs(x - f.x) < 9) && Math.abs(g[2] === 'h' ? y - g[1] : x - g[0]) < 5) return false; return true; };
  const L = f.in.slice().sort((p, q) => hash2(p, f.id) - hash2(q, f.id)), put = (n, m, sc = 1) => { for (const i of L) { const x = i % W, y = (i / W) | 0; if (!free(x, y, m)) continue; for (let v = -m; v <= 0; v++) for (let u = -m; u <= m; u++) used.add((y + v) * W + x + u); o.push([n, x + 0.5, y + 0.9, sc, hash2(i, 7) < 0.5 ? 1 : 0]); return true; } return false; };
  put('vuur', 0); if (f.st < 3) { for (let k = 0; k < Math.min(4, Math.ceil(f.men / 2)); k++) put('tent' + (k ? 0 : 1), 1, 0.8); put('cart_0', 0); put('crate_0', 0); put('barrel_0', 0); } else { put('b_well_0_0', 0); put('haystack_0', 0); put('woodpile_0', 0); put('barrel_0', 0); put('crate_0', 0); put('prop_' + f.r + '_2', 0); }
  return f._th = o;
}
function fortDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now) {
  if (!S.forts) return; const night = Lit.night, W = G.W; if (s > 3) for (const a of S.armies) if (a.ft && a.state === 'march' && !a.bat) campDraw({ id: a.id, realm: a.realm, n0: a.n0, state: 'siege', cx: a.ft.cx, cy: a.ft.cy, sg: a.ft }, B, F, X0, X1, Y0, Y1, s, now);
  for (const f of S.forts) {
    if (f.x < X0 - 12 || f.x > X1 + 12 || f.y < Y0 - 12 || f.y > Y1 + 14) continue; const R = S.rById.get(f.realm), c = R ? col(realmHex(R)) : 0xff5a5ac8;
    if (s > 2) drawWall({ race: f.r, realm: f.realm, pave: [] }, f.w, B, F, L, X0, X1, Y0, Y1, s, now, night); if (s > 4 && f.vs && f.vs.wet) gateBridge(f.vs, f.w.n * 2 > f.w.i.length, B, FL);
    // the beacon on the roof
    if (f.fire > S.time) { const b = f.hb && S.bById.get(f.hb), q = b && b.prog >= 1 && bSprite(b), z = q ? q.s[5] / 32 - 0.7 : 2, x = b ? b.x + 1 : f.x + 0.5, y = b ? b.y + 2 : f.y, k = sp2('fx_flame_', ((now * 10 + f.id) | 0) % 4 + ''); if (k) F.add(k, x, y, z, Math.max(1.1, 12 / s), 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 3); L.push(x, y - z, 7, 0, 1, 0.55, 0.2, 0.3); if (s > 4 && Math.random() < 0.09) part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, c: 0xff777777, x, y, z: z + 0.6, vz: 0.9, vx: 0.3, d: rr(2, 4), s: 0.7, s1: 2.2, a: 0.5 }); }
    if (s < 5) continue; const cold = Bf.w > 0.02;
    for (const [n, x, y, sc, fl] of fortThings(f)) {
      if (x < X0 - 1 || x > X1 + 1 || y < Y0 || y > Y1 + 2) continue; const bias = cold ? snowBias(((y | 0) * W) + (x | 0)) : BIAS0;
      if (n === 'vuur') { const q = Spr.b_fire_0_0, h = hourNow(), on = night > 0.1 || h > 16.5 || h < 8 || f.st < 3 && h > 11.5 && h < 13.5; if (q) B.add(q, x, y, 0, 0.8, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bias); if (on) { const k = sp2('fx_flame_', ((now * 9 + f.id) | 0) % 4 + ''); if (k) B.add(k, x, y - 0.12, 0, 0.8, 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 3); L.push(x, y - 0.4, 5, 0, 1, 0.6, 0.27, 0.08 + night * 0.34); } continue; }
      if (n.startsWith('tent')) { const q = Spr['k_tent_' + n[4]]; if (q) B.add(q, x, y, 0, sc, 0, 1, fl, 0, 255, 0xff5f8fc4, 0xff33475c, c, 0xffd6ecf6, 0, bias); if (night > 0.2) L.push(x, y - 0.4, 2, 0, 1, 0.7, 0.36, night * 0.12); continue; }
      const q = Spr[n]; if (q) B.add(q, x, y, 0, sc, 0, 0, fl, 0, 255, WHITE, 0, 0, 0, 0, bias);
    }
  }
}
/* the name on the map, with a little tower in the colour of the realm that holds it */
LABICON.burcht = 'polygon(0 0,22% 0,22% 20%,39% 20%,39% 0,61% 0,61% 20%,78% 20%,78% 0,100% 0,100% 42%,86% 42%,86% 100%,14% 100%,14% 42%,0 42%)';
function fortLabels(put, v, s) { if (!S.forts || s < 3 || s > 34) return; for (const f of S.forts) { const b = fortKeepB(f), R = S.rById.get(f.realm); if (b && b.prog >= 1) put('w' + b.id, b, 1, z => { const k = smooth(5, 10, z); return -9 * (1 - k) - z * 2.7 * k; }, f.n, 'tn', R ? realmHex(R) : '#8a8f99', 'burcht'); } }
{ const f = villageDraw; villageDraw = function (B, FL, F, L, X0, X1, Y0, Y1, s, now) { fortDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now); f(B, FL, F, L, X0, X1, Y0, Y1, s, now); }; }
