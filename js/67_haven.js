'use strict';
/* What stands and lies in a harbour (t.hv, made in 43_haven.js; the ground itself is drawn by the shader, the pictures are in 53_harbour.js): the edges of the quays, jetties, cranes,
   bollards, lamps, cargo, nets, and the building pit with its planks and heaps as long as the work goes on. Nothing here changes the world. */
const HVPIC = new Map(); let _hvSpr = null;
/* the picture of a building that belongs on a quay; until the painter has made it something that looks like it */
function quayPic(b) {
  if (b.type !== 'pakhuis' && b.type !== 'vismarkt' && b.type !== 'helling' && b.type !== 'kantoor' && b.type !== 'waag') return null; if (_hvSpr !== Spr) { _hvSpr = Spr; HVPIC.clear(); } const st = b.type === 'helling' ? hullStep(b) : 0, k = b.type + b.race + '_' + b.w + '_' + (b.v & 1) + st; let q = HVPIC.get(k); if (q !== undefined) return q; const r = b.race;
  const L = b.type === 'pakhuis' ? [`pakhuis_${r}_${b.w}_${b.v & 1}`, `pakhuis_${r}_${b.w}_0`, `pakhuis_0_${b.w}_${b.v & 1}`, b.w === 3 ? `b_barracks_${r}_0` : `b_house_${r}_4`, 'b_house_0_4'] : b.type === 'kantoor' ? ['kantoor_' + r, `pakhuis_${r}_2_1`, `b_house_${r}_4`] : b.type === 'waag' ? ['waag_' + r, 'waag_0', 'vismarkt_' + r, 'vismarkt_0'] : b.type === 'vismarkt' ? ['vismarkt_' + r, 'vismarkt_0', `b_market_${r}_0`] : [`helling_${r}_${st}`, `helling_0_${st}`, `b_stal_${r}_0`];
  const n = L.find(n => Spr[n]); q = n ? { s: Spr[n], w: Spr[n + '_w'] || null, m: SprM[n] || {} } : null; HVPIC.set(k, q); return q;
}
/* the ship on the slipway grows and is launched, again and again */
const hullStep = b => ((S.time / (DAY * 5) + b.id * 0.37) | 0) % 4;
{ const f = bSprite; bSprite = function (b) { return quayPic(b) || f(b); }; }
/* tiles of jetties: the ordinary bridges are not drawn there (64_draw.js) */
let _prs = null; function pierAt(i) { if (!_prs || _prs.s !== S || _prs.n !== (G.roadN || 0)) { _prs = new Set(); _prs.s = S; _prs.n = G.roadN || 0; for (const t of S.towns) for (const h of havens(t)) for (const L of [h.pier, h.old && h.old.pier]) for (const j of L || []) _prs.add(j); } return _prs.has(i); }
const kadIs = i => G.kad ? G.kad[i] : 0, pitIs = i => { const k = kadIs(i); return k === 6 || k === 7; };
/* one set of edge pieces for everything that borders on water or on a pit: floor first, then n w o z, then the corners */
function edgePieces(put, m, x, y, wet, h) {
  const P = 'kade_' + m + '_', n = wet(x, y - 1), o = wet(x + 1, y), z = wet(x, y + 1), w = wet(x - 1, y);
  if (n) put(P + 'n_' + (h % 5 ? 0 : 1), x, y); if (w) put(P + 'w_' + (h % 5 ? 0 : 1), x, y); if (o) put(P + 'o_' + (h % 5 ? 0 : 1), x, y); if (z) put(P + 'z_' + (h % 7 === 0 ? 2 : h % 3 === 0 ? 1 : 0), x, y);
  if (z && w) put(P + 'zw', x, y); if (z && o) put(P + 'zo', x, y); if (n && w) put(P + 'nw', x, y); if (n && o) put(P + 'no', x, y);
  if (!z && !w && wet(x - 1, y + 1)) put(P + 'izw', x, y); if (!z && !o && wet(x + 1, y + 1)) put(P + 'izo', x, y); if (!n && !w && wet(x - 1, y - 1)) put(P + 'inw', x, y); if (!n && !o && wet(x + 1, y - 1)) put(P + 'ino', x, y);
}
function havenFlat(t, hv) {
  const a = [], b = [], W = G.W, [x0, y0, x1, y1] = hv.r, put = (n, x, y) => { const s = Spr[n]; if (s) b.push([s, x + 0.5, y + 1]); }, wet = (x, y) => { const i = y * W + x; return isWater(G.terr[i]) && !kadIs(i); }, pit = (x, y) => pitIs(y * W + x), mat = { 1: t.race === RACE_DWARF ? '0' : RK[t.race], 2: 'h', 5: '2' };
  for (let y = Math.max(1, y0 - 3); y <= y1 + 7 && y < G.H - 1; y++) for (let x = Math.max(1, x0 - 7); x <= x1 + 7 && x < W - 1; x++) {
    const i = y * W + x, k = kadIs(i), h = (hash2(x * 3 + 1, y * 7 + 2) * 97) | 0; if (k === 6 || k === 7) { const s = Spr['put_vloer_' + (h % 9 === 0 ? 1 : (x + (h % 3)) % 6 === 0 ? 3 : y % 5 === 0 ? 2 : 0)]; if (s) a.push([s, x + 0.5, y + 1]); edgePieces(put, 'h', x, y, wet, h); continue; }      // a wall of planks keeps the sea out of the pit
    const m = mat[k] && (Spr['kade_' + mat[k] + '_vloer_0'] ? mat[k] : k === 1 ? '0' : mat[k]); if (m) { const s = Spr['kade_' + m + '_vloer_' + (h % 11 < 6 ? 0 : h % 11 < 9 ? 1 : 2)]; if (s) a.push([s, x + 0.5, y + 1]); edgePieces(put, m, x, y, wet, h); }
    if (!isWater(G.terr[i])) edgePieces(put, 'p', x, y, pit, h);
    if (m) for (const [d, dx, dy] of [['n', 0, -1], ['o', 1, 0], ['z', 0, 1], ['w', -1, 0]]) { const j = (y + dy) * W + x + dx; if (!kadIs(j) && !isWater(G.terr[j]) && !G.road[j] && !G.bld[j]) put('kade_zoom_' + d, x, y); }
  }
  // jetties: the first piece on the quay, then the water, then the head with its mooring posts
  if (hv.pier && hv.pier.length && hv.st > 1) { const d = 'nozw'[hv.dir], [ox, oy] = WAYOUT[hv.dir], P = new Set(hv.pier); for (const i of hv.pier) { if (G.road[i] !== 3) continue; const x = i % W, y = (i / W) | 0, first = !P.has((y - oy) * W + x - ox), end = !P.has((y + oy) * W + x + ox); if (first) put('pier_0_' + d + '_0', x - ox, y - oy); put('pier_0_' + d + (end ? '_2' : '_1'), x, y); } }
  return a.concat(b);
}
/* the loose things: [picture, x, y, flip, kind (0 ordinary, 2 lamp), glow, number of frames] */
function havenThings(t, hv) {
  const o = [], W = G.W, r = RK[t.race], [X, Y, X1, Y1] = hv.b, rnd1 = (x, y, k) => hash2(x * 5 + k * 31, y * 3 + k * 17), put = (L, x, y, fl, kind, fr) => { for (const n of [].concat(L)) { const s = Spr[n]; if (s) { o.push([s, x, y, fl || 0, kind || 0, Spr[n + '_w'] || null, fr || null]); return true; } } return false; };
  const wet = (x, y) => { const i = y * W + x; return isWater(G.terr[i]) && !kadIs(i); }, taken = new Set(), key = (x, y) => y * W + x, free = (x, y) => quayT(key(x, y)) && !G.bld[key(x, y)] && !taken.has(key(x, y)) && !doorAt(key(x, y));
  if (hv.st > 1 && !hv.w) for (const [x, y, fl, big] of hv.kr || []) { const L = big ? 'kraan_groot_' : 'kraan_klein_', nm = Spr[L + r + '_0'] ? L + r + '_' : L + '0_'; if (!Spr[nm + '0'] || !quayT(key(x, y))) continue; taken.add(key(x, y)); if (big) taken.add(key(x + 1, y)); o.push([Spr[nm + '0'], x + (big ? 1 : 0.5), y + 0.92, fl, 4, null, [Spr[nm + '0'], Spr[nm + '1'] || Spr[nm + '0'], Spr[nm + '2'] || Spr[nm + '0']]]); }
  const site = !!hv.w; const lamp = ['kadelamp_' + r, 'kadelamp_0', 'citylamp_' + r, 'lamp_0'], load = k => ['lading_' + k, k % 2 ? 'barrel_0' : 'crate_0']; let nl = 0;
  for (let y = hv.r[1]; y <= hv.r[3]; y++) for (let x = hv.r[0]; x <= hv.r[2]; x++) {
    if (!quayT(key(x, y)) || hv.pier.includes(key(x, y))) continue; const n = wet(x, y - 1), e = wet(x + 1, y), z = wet(x, y + 1), w = wet(x - 1, y), edge = n || e || z || w, h = rnd1(x, y, 1);
    if (edge) {
      // bollards along the water, a lamp now and then, rope and anchors between them
      const bx = x + 0.5 + (e ? 0.33 : w ? -0.33 : 0), by = y + 0.62 + (z ? 0.25 : n ? -0.38 : 0); if (free(x, y) && (x + y) % 2 === 0) put(['bolder_' + r, 'bolder_0'], bx, by);
      const corner = (n || z) && (e || w); if (free(x, y) && (corner && hv.gap && Math.abs(x - hv.gap[0]) + Math.abs(y - hv.gap[1]) < 5 || (x * 2 + y * 3) % 11 === 0) && nl < 12 && !site) { put(lamp, x + 0.5 - (e ? 0.05 : w ? -0.05 : 0), y + 0.78, 0, 2); taken.add(key(x, y)); nl++; } else if (free(x, y) && h > 0.90 && !site) put(h > 0.95 ? 'touwrol_0' : 'anker_0', x + 0.45, y + 0.7);
    } else if (free(x, y)) {
      // cargo on the land side of the quay, with room to walk between
      const side = x <= hv.r[0] + 1 || x >= hv.r[2] - 1; if (t.hstad && !site && h < 0.17 && free(x + 1, y) && !wet(x + 2, y) && !wet(x + 1, y + 1)) { taken.add(key(x, y)); taken.add(key(x + 1, y)); put('waar_' + ((rnd1(x, y, 2) * 4) | 0), x + 1, y + 0.86, rnd1(x, y, 4) < 0.5); continue; } if (h < (side ? 0.55 : 0.6)) { taken.add(key(x, y)); const k = (rnd1(x, y, 2) * 6) | 0; if (site) { if (h < 0.3) put(['lading_5', 'grondhoop_0', 'lading_0', 'kruiwagen_2', 'lading_5', 'touwrol_0'][k], x + 0.5, y + 0.75, rnd1(x, y, 4) < 0.5); continue; } put(load(k), x + 0.3 + rnd1(x, y, 3) * 0.4, y + 0.72, rnd1(x, y, 4) < 0.5); if (rnd1(x, y, 5) < 0.45) put(rnd1(x, y, 6) < 0.5 ? 'barrel_0' : 'crate_0', x + 0.15 + rnd1(x, y, 7) * 0.7, y + 0.95); } else if (h > 0.90 && !site) put(['vismand_0', 'barrel_0'], x + 0.5, y + 0.75);
    }
  }
  // rowing boats at the ladders, where no ship lies
  if (hv.st > 2 && !site) for (const [x, y, fl] of [[X1 + 0.15, Y + (Y1 - Y) * 0.62 + 0.9, 1], [X + 0.85, Y + (Y1 - Y) * 0.5 + 0.7, 0], [X1 + 0.1, Y + (Y1 - Y) * 0.62 + 1.75, 0]]) if (wet(x | 0, y | 0) && !(hv.gap && Math.abs(x - hv.gap[0]) < 2.4 && Math.abs(y - hv.gap[1]) < 2.4) && !hv.lig.some(q => Math.abs(q[0] - x) < 2.2 && Math.abs(q[1] - y) < 0.8)) put('roeiboot_1', x, y, fl);
  // on the mole towards the sea: nets to dry, a boat upside down
  if (hv.gap && hv.st > 2) { const L = []; for (let y = hv.r[1]; y <= hv.r[3]; y++) for (let x = hv.r[0]; x <= hv.r[2]; x++) if (free(x, y) && (hv.dir === 2 ? y > Y1 : hv.dir === 0 ? y < Y : hv.dir === 1 ? x > X1 : x < X) && !wet(x + 1, y) && !wet(x - 1, y)) L.push([x, y]); L.sort((a, b) => hash2(a[0], a[1]) - hash2(b[0], b[1])); const Z = ['visnet_0', 'roeiboot_0', 'droogrek_0', 'fuik_0', 'roeiboot_1']; for (let k = 0; k < Z.length && k < L.length; k++) { const [x, y] = L[k]; if (o.some(q => Math.abs(q[1] - x - 0.5) < 1.6 && Math.abs(q[2] - y - 0.7) < 0.8)) continue; put(Z[k], x + 0.5, y + 0.7); } }
  if (hv.dam && !hv.w && kadIs(key(hv.dam[0], hv.dam[1])) === KD.dam) put(t.people.length >= 160 || hv.vt ? ['vuurtoren_' + r, 'vuurtoren_0', 'damlicht_0'] : ['damlicht_' + r, 'damlicht_0', 'citylamp_' + r], hv.dam[0] + 0.5, hv.dam[1] + 0.8, 0, 3);
  // the banner of the league beside the harbour master's door and the weigh house (45_hanze.js)
  if (!hv.w && typeof bondOf === 'function' && bondOf(t)) { const b = t.blds.find(b => b.kade && b.prog >= 1 && b.type === (hv === t.hv ? 'port' : 'waag')); if (b) for (const dx of [-0.22, b.w + 0.22]) put('bondvlag_0', b.x + dx, b.y + b.h + 0.2, dx > 0, 0, Spr.bondvlag_1 ? [Spr.bondvlag_0, Spr.bondvlag_1] : null); }
  // while the work goes on: ladders and a pump in the pit, heaps of earth beside it
  const wk = hv.w && workById(hv.w); if (wk) { let np = 0, nh = 0; for (let z = 0; z < wk.c.length; z++) { const i = wk.c[z], x = i % W, y = (i / W) | 0; if (!pitIs(i)) continue; if (np < 1 && kadIs(i) === 7 && !pitIs(i + 1)) { put('pomp_0', x + 0.5, y + 0.9, 0, 0, Spr.pomp_1 ? [Spr.pomp_0, Spr.pomp_1] : null); np++; } if (!pitIs(i - W) && rnd1(x, y, 8) < 0.16) put('put_ladder', x + 0.5, y + 0.55); if (rnd1(x, y, 9) < 0.10) put(['grondhoop_0'], x + 0.5, y + 0.8); if (rnd1(x, y, 10) < 0.05) put('kruiwagen_0', x + 0.5, y + 0.8); }
    // what is still to come is marked out with stakes and rope
    { const todo = new Set(); for (let z = 0; z < wk.c.length; z++) if (!wk.cs[z] && wk.ck[z] === 0 && !isWater(G.terr[wk.c[z]]) && !pitIs(wk.c[z])) todo.add(wk.c[z]); for (const i of todo) { const x = i % W, y = (i / W) | 0; if (!todo.has(i - W)) put('uitzet_h', x + 0.5, y + 0.1); if (!todo.has(i + W)) put('uitzet_h', x + 0.5, y + 1); if (!todo.has(i - 1)) put('uitzet_v', x, y + 1); if (!todo.has(i + 1)) put('uitzet_v', x + 1, y + 1); } }
    for (const i of wk.f) { const x = i % W, y = (i / W) | 0; if (nh < 9 && !isWater(G.terr[i]) && !G.bld[i] && !kadIs(i) && rnd1(x, y, 11) < 0.12) { put(rnd1(x, y, 12) < 0.4 ? 'grondhoop_1' : 'grondhoop_0', x + 0.5, y + 0.85); nh++; } } }
  return o;
}
function havenDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now) {
  if (s < 5) return; const night = Lit.night; for (const t of S.towns) for (const hv of havens(t)) {
    if (!hv.r || hv.r[2] + 9 < X0 || hv.r[0] - 9 > X1 || hv.r[3] + 9 < Y0 || hv.r[1] - 5 > Y1) continue; const k = (G.kadN || 0) + ':' + (G.roadN || 0) + ':' + t.blds.length + ':' + hv.st + (typeof bondOf === 'function' && bondOf(t) ? 'b' : '') + (t.hstad ? 's' : ''); if (hv._k !== k || !hv._f || hv._s !== Spr) { hv._k = k; hv._s = Spr; hv._f = havenFlat(t, hv); hv._o = havenThings(t, hv); }
    const busy = S.boats && S.boats.some(b => (b.st === 'laadt' || b.st === 'lost') && b.x > hv.b[0] - 2 && b.x < hv.b[2] + 3 && b.y > hv.b[1] - 2 && b.y < hv.b[3] + 3), winter = Bf.w > 0.02;
    for (const e of hv._f) { const x = e[1], y = e[2]; if (x < X0 - 1 || x > X1 + 1 || y < Y0 - 1 || y > Y1 + 2) continue; FL.add(e[0], x, y, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, winter ? snowBias(((y - 0.5) | 0) * G.W + (x | 0)) : BIAS0); }
    if (s > 8) for (const e of hv._o) { const x = e[1], y = e[2]; if (x < X0 - 2 || x > X1 + 2 || y < Y0 - 1 || y > Y1 + 4) continue; const fr = e[6], q = fr ? fr[e[4] === 4 ? (busy ? [0, 1, 2, 1][(now * 0.8 + x) & 3] : 0) : ((now * 1.6) | 0) % fr.length] : e[0]; B.add(q, x, y, 0, 1, 0, 0, e[3], 0, 255, WHITE, 0, 0, 0, 0, winter ? snowBias(((y - 0.4) | 0) * G.W + (x | 0)) : BIAS0); if ((e[4] === 2 || e[4] === 3) && night > 0.1) { if (e[5]) F.add(e[5], x, y, 0, 1, 0, 2, 0, 0, clamp(night * 330, 0, 255) | 0, WHITE, 0, 0, 0, 0, BIAS0); if (L.length < 1500) { if (e[4] === 3) L.push(x, y - 2.4, 8, 0, 1, 0.86, 0.55, night * 0.42); else L.push(x, y - 0.8, 4.2, 0, 1, 0.76, 0.42, night * 0.5); } } }
  }
}
