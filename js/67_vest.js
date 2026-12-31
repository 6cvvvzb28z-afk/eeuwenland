'use strict';
/* The round wall (w.v = 2, 43_vest.js) and the bridges over the wide moat. Straight pieces, towers and gates are the ones of 67_village.js; slanting pieces run from node to node.
   The bank of earth and the water are drawn by the ground shader. */
const VPIC = {}; let _vpSpr = null;
function vestPics(r) { if (_vpSpr !== Spr) { _vpSpr = Spr; for (const k in VPIC) delete VPIC[k]; } if (VPIC[r]) return VPIC[r]; const q = { t: Spr['toren_' + r] || null, tw: Spr['toren_' + r + '_w'] || null, pn: Spr[`poort_${r}_v_n`] || null, ps: Spr[`poort_${r}_v_s`] || null, pnw: Spr[`poort_${r}_v_n_w`] || null, psw: Spr[`poort_${r}_v_s_w`] || null }; for (const l of 'abcdef') { q[l] = Spr[`muur_${r}_${l}`] || null; q['x' + l] = Spr[`muurbres_${r}_${l}`] || null; } q.pu = [Spr[`muurpuin_${r}_0`], Spr[`muurpuin_${r}_1`]].filter(Boolean); return VPIC[r] = q; }
function drawVest(t, w, B, F, L, X0, X1, Y0, Y1, s, now, night) {
  const r = w.r === undefined ? t.race : w.r, q = wallSprites(r), p = vestPics(r); if (!q) return; const W = G.W, n = w.i.length, rl = S.rById.get(t.realm), fl = s > 7 && rl ? Spr['flag_' + (rl.flag || 0) + '_' + ((now * 3 | 0) & 1)] : null, c1 = fl ? col(realmHex(rl)) : 0, c2 = fl ? col(mixHex(realmHex(rl), '#ffffff', 0.72)) : 0, a = clamp(night * 330, 0, 255) | 0;
  const flag = (sp, pt, x, y) => { if (fl && pt) B.add(fl, x + (pt[0] - sp[4]) / 32, y, (sp[5] - pt[1]) / 32, 1, 0, 1, 0, 0, 255, 0, 0, c1, c2, 0, BIAS0 + 2); }, glow = (sp, x, y, fp) => { if (sp && night > 0.06) F.add(sp, x, y, 0, 1, 0, 2, fp, 0, a, WHITE, 0, 0, 0, 0, BIAS0); };
  const hit = w.bres || null, there = z => w.d[z] || hit && hit[z];      // hit: pieces that were knocked down in a siege and not laid again yet
  for (let z = 0; z < n; z++) {
    const i = w.i[z], x = i % W, y = (i / W) | 0, k = w.k[z]; if (x < X0 - 4 || x > X1 + 3 || y < Y0 - 3 || y > Y1 + 4) continue; const bi = snowBias(i);
    // the slanting piece from this node to the next one
    if (k !== 'x' && there(z)) { const m = w.k[(z + 1) % n] === 'x' ? 2 : 1, e = (z + m) % n; if (there(e) && (m === 1 || there((z + 1) % n))) { const gap = hit && (hit[z] || hit[e] || m > 1 && hit[(z + 1) % n]); const X = w.i[e] % W, Y = (w.i[e] / W) | 0, west = x <= X, dx = Math.abs(X - x), dy = west ? Y - y : y - Y, l = dx + Math.abs(dy) > 1 && VLET[dx + ',' + dy]; if (l && l !== 'h' && l !== 'v') { const wx = west ? x : X, wy = west ? y : Y, low = Math.max(y, Y); if (gap ? p['x' + l] : p[l]) B.add(gap ? p['x' + l] : p[l], wx + 0.5, low + 0.69, low - wy, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi); else if (!gap) for (let u = 1; u < 3; u++) B.add(q.c, lerp(x, X, u / 3) + 0.5, lerp(y, Y, u / 3) + 1, 0, 0.94, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi); } } }
    if (!w.d[z]) { if (hit && hit[z] && k !== 'x' && p.pu.length) B.add(p.pu[(hash2(i, 3) * p.pu.length) | 0], x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi); else if (s > 7 && t.pave.length && t.pave.includes(i)) { const g = Spr.site_1x1; if (g) Bf.flat.add(g, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); } continue; }
    switch (k) {
      case 'h': B.add(q.h, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi); break;
      case 'v': B.add(q.v, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi); break;
      case 'c': { const sq = p.t && hash2(i, 9) < 0.18; B.add(sq ? p.t : q.c, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi + 1); glow(sq ? p.tw : q.cw, x + 0.5, y + 1, 0); if (!sq && q.cf && hash2(i, 5) < 0.28) flag(q.c, q.cf, x + 0.5, y + 1); break; }
      case 'H': if (q.H) { B.add(q.H, x + 1, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi + 2); glow(q.Hw, x + 1, y + 1, 0); flag(q.H, q.Hf, x + 1, y + 1); if (night > 0.1 && s > 5) L.push(x + 1, y + 1.1, 3.2, 0, 1, 0.74, 0.40, night * 0.30); } break;
      case 'V': case 'W': { const f = k === 'W', nn = p.pn || q.n, ss = p.ps || q.s; if (nn && ss) { B.add(nn, x + 0.5, y, 0, 1, 0, 0, p.pn ? !f : f, 0, 255, WHITE, 0, 0, 0, 0, bi + 1); B.add(ss, x + 0.5, y + 2, 0, 1, 0, 0, p.pn ? !f : f, 0, 255, WHITE, 0, 0, 0, 0, bi + 1); glow(p.pn ? p.pnw : q.nw, x + 0.5, y, p.pn ? !f : f); glow(p.pn ? p.psw : q.sw, x + 0.5, y + 2, p.pn ? !f : f); } else if (q.V) B.add(q.V, x + 0.5, y + 2, 0, 1, 0, 0, f, 0, 255, WHITE, 0, 0, 0, 0, bi); if (night > 0.1 && s > 5) L.push(x + 0.5, y + 1, 3, 0, 1, 0.74, 0.40, night * 0.28); break; }
    }
  }
}
{ const f = drawWall; drawWall = function (t, w, ...r) { return w.v === 2 ? drawVest(t, w, ...r) : f(t, w, ...r); }; }
/* the bridges in front of the gates: the leaf of a drawbridge first when there is a stone gate, then stone, and an end on the far bank */
let _vbr = null; function vestBridges() { if (_vbr && _vbr.s === S && _vbr.n === (G.roadN || 0)) return _vbr; _vbr = new Set(); _vbr.s = S; _vbr.n = G.roadN || 0; for (const t of S.towns) for (const v of vestsOf(t)) if (v.wet) for (const i of v.br) _vbr.add(i); for (const f of S.forts || []) if (f.vs && f.vs.wet) for (const i of f.vs.br) _vbr.add(i); return _vbr; }
{ const f = pierAt; pierAt = function (i) { return f(i) || vestBridges().has(i); }; }
function bridgeDraw(B, FL, X0, X1, Y0, Y1, s) {
  for (const t of S.towns) { if (!t.vs && !t.wall2 || t.x < X0 - 60 || t.x > X1 + 60 || t.y < Y0 - 55 || t.y > Y1 + 55) continue; for (const v of vestsOf(t)) { if (!v.wet) continue; const w = v === t.vs ? t.wall : wallsOf(t).find(q => q.vs === v); gateBridge(v, w && w.n * 2 > w.i.length, B, FL, t.shut); } }
}
function gateBridge(v, stone, B, FL, up) {
  const W = G.W, on = v._on && v._on.n === v.br.length ? v._on : v._on = Object.assign(new Set(v.br), { n: v.br.length });
  for (const [x, y, o, e] of v.gt) { const put = (Q, n, X, Y, z) => { const g = Spr[n]; if (g) Q.add(g, X, Y, z || 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, Bf.w > 0.02 ? snowBias(clamp(Y | 0, 0, G.H - 1) * W + (X | 0)) : BIAS0); };
      for (let k = 1, first = 1; k <= v.wd + 5; k++) { const X = o === 'h' ? x : x + e * k, Y = o === 'h' ? y + e * k : y, i = Y * W + X, i2 = i + (o === 'h' ? 1 : W); if (!(on.has(i) && G.road[i] === 3) && !(on.has(i2) && G.road[i2] === 3)) { if (first) continue; if (o === 'h') put(FL, e > 0 ? 'stadsbrug_v_2' : 'stadsbrug_v_0', X + 1, Y + 1); else { put(FL, e > 0 ? 'stadsbrug_h_2' : 'stadsbrug_h_0', X + 0.5, Y + 2); put(B, e > 0 ? 'stadsbrug_h_2_f' : 'stadsbrug_h_0_f', X + 0.5, Y + 2); } break; }
        if (first && stone && Spr['ophaal_' + (o === 'h' ? (e > 0 ? 'z' : 'n') : e > 0 ? 'o' : 'w')]) { if (up) { /* pulled up: an enemy lies before the wall */ } else if (o === 'h') put(e > 0 ? B : FL, e > 0 ? 'ophaal_z' : 'ophaal_n', X + 1, Y + 1); else put(FL, e > 0 ? 'ophaal_o' : 'ophaal_w', X + 0.5, Y + 2); } else if (o === 'h') put(FL, 'stadsbrug_v_1', X + 1, Y + 1); else { put(FL, 'stadsbrug_h_1', X + 0.5, Y + 2); put(B, 'stadsbrug_h_1_f', X + 0.5, Y + 2); } first = 0; } }
}
{ const f = villageDraw; villageDraw = function (B, FL, F, L, X0, X1, Y0, Y1, s, now) { if (s > 4) bridgeDraw(B, FL, X0, X1, Y0, Y1, s); f(B, FL, F, L, X0, X1, Y0, Y1, s, now); }; }
