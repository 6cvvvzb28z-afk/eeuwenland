'use strict';
/* Life around the houses: city walls, yards with fences and vegetables, washing lines, lanterns, benches, jetties.
   Nothing in this file changes the simulation. Everything follows from where the buildings and streets are, so a village always looks the same
   when you come back to it. What stands around a building is worked out once in a few seconds and then remembered. */

const Vil = { ws: [], t: 0, spr: null };
if (typeof LAMPS !== 'undefined') LAMPS.length = 0;   // the lanterns round the square are placed here now, for each people its own kind
/* the last number for the drawing list: how near it lies, and how much snow lies on its roof */
const snowBias = (i, d = 0) => (BIAS0 + d) | (Bf.w > 0.05 && i >= 0 && i < G.N ? roofSnow(i) << 8 : 0);
/* furniture in the way of a people, or else the ordinary kind */
const ofRace = (n, r, v) => v === undefined ? (Spr[n + '_' + r] ? n + '_' + r : n + '_0') : Spr[n + '_' + r + '_' + v] ? n + '_' + r + '_' + v : n + '_' + v;
/* the wall pieces of a people, or null when they have not been drawn */
function wallSprites(r) {
  if (Vil.spr !== Spr) { Vil.spr = Spr; Vil.ws = []; } if (Vil.ws[r] !== undefined) return Vil.ws[r]; const g = n => Spr[n] || null, a = 'wall_' + r + '_', b = 'gate_' + r + '_', q = { h: g(a + 'h'), v: g(a + 'v'), c: g(a + 'c'), cw: g(a + 'c_w'), H: g(b + 'h'), Hw: g(b + 'h_w'), n: g(b + 'v_n'), s: g(b + 'v_s'), nw: g(b + 'v_n_w'), sw: g(b + 'v_s_w'), V: g(b + 'v') };
  const M = SprM[a + 'c'] || {}, N = SprM[b + 'h'] || {}; q.cf = M.flag; q.Hf = N.flag; return Vil.ws[r] = q.h && q.v && q.c ? q : null;
}
function drawWall(t, w, B, F, L, X0, X1, Y0, Y1, s, now, night) {
  const q = wallSprites(w.r === undefined ? t.race : w.r); if (!q) return; const W = G.W, r = S.rById.get(t.realm), fl = s > 7 && r ? Spr['flag_' + (r.flag || 0) + '_' + ((now * 3 | 0) & 1)] : null, c1 = fl ? col(realmHex(r)) : 0, c2 = fl ? col(mixHex(realmHex(r), '#ffffff', 0.72)) : 0, a = clamp(night * 330, 0, 255) | 0;
  const flag = (sp, pt, x, y) => { if (fl && pt) B.add(fl, x + (pt[0] - sp[4]) / 32, y, (sp[5] - pt[1]) / 32, 1, 0, 1, 0, 0, 255, 0, 0, c1, c2, 0, BIAS0 + 2); };
  const glow = (sp, x, y, fp) => { if (sp && night > 0.06) F.add(sp, x, y, 0, 1, 0, 2, fp, 0, a, WHITE, 0, 0, 0, 0, BIAS0); };
  for (let z = 0; z < w.i.length; z++) {
    const i = w.i[z], x = i % W, y = (i / W) | 0; if (x < X0 - 2 || x > X1 + 1 || y < Y0 - 1 || y > Y1 + 2) continue; const bi = snowBias(i); if (!w.d[z]) { const pu = w.bres && w.bres[z] ? vestPics(w.r === undefined ? t.race : w.r).pu : null; if (pu && pu.length) B.add(pu[(hash2(i, 3) * pu.length) | 0], x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi); else if (s > 7 && t.pave.length && t.pave.includes(i)) { const g = Spr.site_1x1; if (g) Bf.flat.add(g, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); } continue; }
    switch (w.k[z]) {
      case 'h': B.add(q.h, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi); break;
      case 'v': B.add(q.v, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi); break;
      case 'c': B.add(q.c, x + 0.5, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi + 1); glow(q.cw, x + 0.5, y + 1, 0); if (q.cf && hash2(i, 5) < 0.4) flag(q.c, q.cf, x + 0.5, y + 1); break;
      case 'H': if (q.H) { B.add(q.H, x + 1, y + 1, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bi + 2); glow(q.Hw, x + 1, y + 1, 0); flag(q.H, q.Hf, x + 1, y + 1); if (night > 0.1 && s > 5) L.push(x + 1, y + 1.1, 3.2, 0, 1, 0.74, 0.40, night * 0.30); } break;
      case 'V': case 'W': { const f = w.k[z] === 'W'; if (q.n && q.s) { B.add(q.n, x + 0.5, y, 0, 1, 0, 0, f, 0, 255, WHITE, 0, 0, 0, 0, bi + 1); B.add(q.s, x + 0.5, y + 2, 0, 1, 0, 0, f, 0, 255, WHITE, 0, 0, 0, 0, bi + 1); glow(q.nw, x + 0.5, y, f); glow(q.sw, x + 0.5, y + 2, f); } else if (q.V) B.add(q.V, x + 0.5, y + 2, 0, 1, 0, 0, f, 0, 255, WHITE, 0, 0, 0, 0, bi); if (night > 0.1 && s > 5) L.push(x + 0.5, y + 1, 3, 0, 1, 0.74, 0.40, night * 0.28); break; }
    }
  }
}

/* ------------------------------------------------------------------ yards
   an item: [sprite, x, y, scale, flip, kind]   kind: 0 = ordinary, 1 = washing (not in rain or frost), 2 = lantern (gives light at night), 3 = lies flat on the ground, 4 = flowers (not where snow lies), 7 = a great fire (lights the whole yard), 6 = vegetable bed (under the snow in winter).
   A seventh part is the glow at night, an eighth the name of a picture for the winter */
/* does it freeze? */
const frosty = () => (S.frost || 0) > 0.25 || CN === 3;
/* a tile where something may stand: grass of the village, no path, no bush */
function yardFree(i, id) { const f = G.feat[i]; return !G.bld[i] && !G.str[i] && !G.road[i] && G.wear[i] < 90 && G.own[i] === id && (!f || f === F.FLOWER) && G.cost[i] > 0 && !isWater(G.terr[i]) && !bankT(i); }
const RACEYARD = [
  { fence: 0.62, garden: 0.85, wash: 0.42, wood: 0.4 }, { fence: 0, garden: 0, wash: 0, wood: 0 }, { fence: 0, garden: 0.12, wash: 0, wood: 0.4 }, { fence: 0, garden: 0, wash: 0, wood: 0.55 }, { fence: 0, garden: 0, wash: 0.4, wood: 0.25 },
];
/* a jetty from water tile (x, y) in the direction (ax, ay): only on open water (two tiles behind each other, and water on both sides of the second), never in a river. Gives its length in tiles, 0 = there is none */
function jetty(put, x, y, ax, ay, len) {
  let n = 0; while (n < 8 && inb(x + ax * n, y + ay * n) && isWater(G.terr[(y + ay * n) * G.W + x + ax * n]) && G.road[(y + ay * n) * G.W + x + ax * n] !== 3) n++; const wet = (k, d) => { const X = x + ax * k + (ay ? d : 0), Y = y + ay * k + (ax ? d : 0); return inb(X, Y) && isWater(G.terr[Y * G.W + X]) && G.road[Y * G.W + X] !== 3; }; if (G.terr[y * G.W + x] === T.RIVER || n < 2 || !(wet(0, 1) || wet(0, -1)) || !wet(1, 1) || !wet(1, -1)) return 0; const m = Math.min(len, n < 8 ? n - 1 : 9), D = ax > 0 ? 'o' : ax < 0 ? 'w' : ay > 0 ? 'z' : 'n'; if (Spr['pier_0_' + D + '_1']) { const c = Math.max(2, Math.round(m)); put('pier_0_' + D + '_0', x - ax + 0.5, y - ay + 1, 1, 0, 3); for (let k = 0; k < c; k++) put('pier_0_' + D + (k === c - 1 ? '_2' : '_1'), x + ax * k + 0.5, y + ay * k + 1, 1, 0, 3); return c; }      // begins on dry land
  const st = ay ? 0.6 : 0.98; for (let k = 0; k * st < m; k++) put('pier_0', x + ax * k * st + 0.5, y + ay * k * st + 0.62 - (ay > 0 ? 0.3 : 0), 1, 0, 3); return m;
}
const TIMBER = RACEYARD.map(r => Object.assign({}, r, { wood: 1 }));      // woodcutters have logs against every wall
function yardOf(b, t) {
  const o = [], W = G.W, h = k => hash2(b.id * 7 + k * 13, 91 + k), sp = n => Spr[n] || null, put = (n, x, y, sc, fl, kind) => { const q = sp(n); if (q) o.push([q, x, y, sc || 1, fl || 0, kind || 0]); }, id = b.town, at = (x, y) => y * W + x, free = (x, y) => yardFree(at(x, y), id), R = t.spec === 'hout' ? TIMBER[b.race] : RACEYARD[b.race], era = t.era || 0;
  if (b.type === 'house') {
    if (b.tier > 3) { if (h(1) < 0.55) put(ofRace('tub', b.race, h(2) < 0.5 ? 0 : 1), b.x + (h(3) < 0.5 ? 0.1 : 1.9), b.y + 2.16, 1, 0, 4); return o; } const door = b.x + (b.w >> 1), L = free(b.x - 1, b.y + 1), Rr = free(b.x + b.w, b.y + 1), left = L && Rr ? h(1) < 0.5 : L, side = L || Rr, sx = left ? b.x - 1 : b.x + b.w, used = {};
    if (side) {
      const up = free(sx, b.y); if (R.garden && h(2) < R.garden && b.tier) { put('garden_' + (h(3) * 3 | 0), sx + 0.5, b.y + 1.93, 0.94, 0, 6); used.g = 1; if (up && h(4) < 0.6) put('garden_' + (h(5) * 3 | 0), sx + 0.5, b.y + 0.95, 0.94, 0, 6); else if (up && h(6) < R.wash) put('laundry_0', sx + 0.5, b.y + 0.95, 0.9, 0, 1); }
      else if (h(6) < R.wash) put('laundry_0', sx + 0.5, b.y + 1.6, 0.92, h(7) < 0.5, 1); else if (h(8) < R.wood) put('woodpile_0', sx + (left ? 0.62 : 0.38), b.y + 1.86, 0.9, left);
      // a fence around it, open towards the house
      if (b.tier && h(9) < R.fence && used.g !== undefined || b.race === RACE_GNOME && b.tier && h(9) < R.fence) { const y0 = up ? b.y : b.y + 1, y1 = b.y + 2, ex = left ? sx : sx + 1; for (let y = y0; y < y1; y++) put('fence_v', ex + (left ? 0.03 : -0.03), y + 1, 1); put('fence_h', sx + 0.5, y1 + 0.02, 1); put('fence_h', sx + 0.5, y0 + 0.04, 1); }
    }
    const os = left ? b.x + b.w : b.x - 1; if ((left ? Rr : L) && h(10) < R.wood * 0.7) put('woodpile_0', os + (left ? 0.36 : 0.64), b.y + 1.88, 0.88, !left);
    // a front garden with a low fence when there is grass between the door and the street
    if (R.fence && b.tier && h(11) < R.fence) { let c = 0; for (let x = b.x - 1; x <= b.x + b.w; x++) if (x !== door && free(x, b.y + 2) && G.str[at(x, b.y + 3)] >= 2 && G.str[at(x, b.y + 3)] < 5) { put('fence_h', x + 0.5, b.y + 2.95, 1); c++; if (h(20 + x - b.x) < 0.4) put(h(30 + x - b.x) < 0.5 ? 'flower_' + (h(31 + x - b.x) * 4 | 0) : 'bush_0_0', x + 0.5, b.y + 2.6, 0.72, 0, 4); } }
    return o;
  }
  if (b.type === 'field') {
    // hay on the stubble after the harvest of the humans, at the edge of the field
    if ((b.race === RACE_HUMAN || t.spec === 'graan') && b.st !== 1 && b.prog >= 1 && (dayNow() % 4 === 2 || dayNow() % 4 === 3) && h(1) < 0.55) { put('haystack_0', b.x + 0.5 + h(2), b.y + 1.0 + h(3) * 0.8, 0.95, h(4) < 0.5); if (h(5) < 0.4) put('haystack_0', b.x + 0.6 + h(6) * 0.8, b.y + 0.75, 0.85); } return o;
  }
  const near2 = (list, n) => { const c = [[b.x - 1, b.y + b.h - 1], [b.x + b.w, b.y + b.h - 1], [b.x - 1, b.y + b.h], [b.x + b.w, b.y + b.h], [b.x + b.w, b.y + b.h - 2], [b.x - 1, b.y + b.h - 2]]; let k = 0; for (let z = 0; z < c.length && k < n; z++) { const [x, y] = c[(z + (h(40) * 6 | 0)) % 6]; if (!free(x, y)) continue; const e = list[(h(41 + z) * list.length) | 0]; put(e, x + (x < b.x ? 0.66 : 0.34), y + 0.86, 1, h(50 + z) < 0.5); if (h(60 + z) < 0.45) put(list[(h(70 + z) * list.length) | 0], x + (x < b.x ? 0.30 : 0.70), y + 0.62, 0.95, h(51 + z) < 0.5); k++; } };
  if (b.type === 'inn') { near2(['barrel_0', 'barrel_0', 'crate_0'], 2); if (free(b.x, b.y + b.h)) put(ofRace('bench', b.race), b.x + 0.4, b.y + b.h + 0.4, 1); }
  else if (b.type === 'store') near2(b.race === RACE_HUMAN ? ['barrel_0', 'crate_0', 'haystack_0'] : ['barrel_0', 'crate_0'], 2); else if (b.type === 'market') near2(['crate_0', 'barrel_0', 'crate_0'], 3); else if (b.type === 'mill') near2(['haystack_0', 'crate_0'], 2); else if (b.type === 'smith') near2(['woodpile_0', 'barrel_0'], 2);
  else if (b.type === 'port' && t.hv && t.hv.st > 1) return o;
  else if (b.type === 'port' || b.type === 'fish') {
    near2(['barrel_0', 'crate_0'], b.type === 'port' ? 3 : 1); const i = b.type === 'port' && t.portAt > 0 ? t.portAt : nearestTile(b.x + 0.5, b.y + 0.5, 4, j => isWater(G.terr[j]) && G.road[j] !== 3); if (i >= 0) { const x = i % W, y = (i / W) | 0, dx = x - b.x - 0.5, dy = y - b.y - 0.5, ax = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0, ay = ax ? 0 : Math.sign(dy) || 1; if (!jetty(put, x, y, ax, ay, b.type === 'port' ? 3.6 : 1.9)) { const j = nearestTile(b.x + 0.5, b.y + 0.5, 4, q => free(q % W, (q / W) | 0) && (isWater(G.terr[q + 1]) || isWater(G.terr[q - 1]) || isWater(G.terr[q + W]) || isWater(G.terr[q - W]))); if (j >= 0) put(h(80) < 0.5 ? 'visnet_0' : 'planken_0', j % W + 0.5, ((j / W) | 0) + 0.8); }
      // rowing boats on the sand, nets and baskets along the water on both sides of the jetty
      if (Spr.roeiboot_1) { const sea = q => isWater(G.terr[q]) && G.terr[q] !== T.RIVER, L = []; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const X = x + u, Y = y + v, q = Y * W + X; if (!inb(X, Y) || !free(X, Y) || G.str[q] || isTree(G.feat[q]) || !(sea(q + 1) || sea(q - 1) || sea(q + W) || sea(q - W)) || Math.abs(ax ? v : u) < 1) continue; L.push([Math.abs(u) + Math.abs(v) + hash2(X, Y) * 1.5, X, Y]); } L.sort((a, b) => a[0] - b[0]); const Z = ['roeiboot_1', 'visnet_0', 'roeiboot_0', 'vismand_0', 'fuik_0', 'roeiboot_1'], used = []; let k = 0; for (const [, X, Y] of L) { if (k >= (b.type === 'port' ? 5 : 3)) break; if (used.some(q => Math.abs(q[0] - X) < 2 && Math.abs(q[1] - Y) < 1)) continue; used.push([X, Y]); put(Z[k++], X + 0.35 + hash2(X, Y * 3) * 0.3, Y + 0.72, 1, hash2(X * 3, Y) < 0.5); } } }
  } return o;
}

/* ------------------------------------------------------------------ along the streets: lanterns and benches */
/* a village that looks like a town: lamps of iron and stone, a fountain, stalls */
const cityLook = t => (t.era || 0) >= 2 && t.people.length >= 80;
function lampOf(t) { const e = t.era || 0, r = t.race, c = cityLook(t) && Spr['citylamp_' + r]; if (c) return 'citylamp_' + r; if (!e) return ''; if (r === RACE_ORC || r === RACE_GNOME) return Spr['citylamp_' + r] ? 'citylamp_' + r : ''; return r === RACE_ELF || e === 1 ? 'lamp_1' : 'lamp_0'; }
function streetItems(t) {
  const o = [], P = t.pl, W = G.W; if (!P || !P.str) return o; const lamp = lampOf(t), q = lamp && Spr[lamp], qw = lamp && Spr[lamp + '_w'] || null, bench = Spr[ofRace('bench', t.race)], taken = [], far = (x, y, d) => taken.every(p => Math.abs(p[0] - x) + Math.abs(p[1] - y) >= d), rb = P.rb || 6, big = cityLook(t), R = t.race, era = t.era || 0, pop = t.people.length;
  const put = (n, x, y, sc, fl, kind, w) => { const s = Spr[n]; if (s) o.push([s, x, y, sc || 1, fl || 0, kind || 0, w ? Spr[n + '_w'] || null : null]); return !!s; }, fire = t.blds.find(b => b.type === 'fire');
  // the heart of a town: a fountain (or the statue, tree or totem of this people) instead of the camp fire
  if (fire) { const mon = big && put('square_' + R, t.x + 0.5, t.y + 1.2, 1, 0, 2, 1); if (mon) o[o.length - 1][7] = 'fountain_ijs_' + R; fire._mon = mon ? 1 : 0; if (mon) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) taken.push([t.x + x, t.y + y]); }
  // market stalls, lamps, benches and small trees round the square
  const sq = [], sx = STY[R].sq[0], sy = STY[R].sq[1]; for (let y = -Math.ceil(sy); y <= Math.ceil(sy); y++) for (let x = -Math.ceil(sx); x <= Math.ceil(sx); x++) { const i = (t.y + y) * W + t.x + x; if (G.str[i] === 4 && !G.bld[i]) sq.push([x, y, i]); }
  const edge = e => { let n = 0; for (let k = 0; k < 4; k++) { const s = G.str[e[2] + DIR8[k][0] + DIR8[k][1] * W]; if (s === 2 || s === 3 || s === 1) return 0; if (s === 4) n++; } return n < 4 ? 1 : 0; };
  if (big || pop >= 40 && t.blds.some(b => b.type === 'market' && b.prog >= 1)) { let n = big ? Math.min(6, 2 + (pop / 90 | 0)) : 2; for (const e of sq.slice().sort((a, b) => hash2(a[2], 3) - hash2(b[2], 3))) { if (n <= 0) break; if (Math.abs(e[0]) < 2 || Math.abs(e[1]) > 1 || !far(t.x + e[0], t.y + e[1], 2) || doorAt(e[2])) continue; if (put('stall_' + R + '_' + (hash2(e[2], 7) < 0.5 ? 0 : 1), t.x + e[0] + 0.5, t.y + e[1] + 0.85, 1, 0, 2, 1)) { taken.push([t.x + e[0], t.y + e[1]]); n--; } } }
  let nl = 0; if (q) for (const e of sq) { if (!edge(e) || nl > 5 || Math.abs(e[0]) < 2 || doorAt(e[2]) || !far(t.x + e[0], t.y + e[1], 3)) continue; taken.push([t.x + e[0], t.y + e[1]]); o.push([q, t.x + e[0] + 0.5, t.y + e[1] + 0.8, 1, 0, 2, qw]); nl++; }
  if (era > 0) for (const e of sq) { if (!edge(e) || doorAt(e[2]) || !far(t.x + e[0], t.y + e[1], 2) || hash2(e[2], 9) > 0.4) continue; taken.push([t.x + e[0], t.y + e[1]]); if (big && hash2(e[2], 11) < 0.5) put(ofRace('tub', R, 2), t.x + e[0] + 0.5, t.y + e[1] + 0.8, 1, 0, 4); else put(ofRace('bench', R), t.x + e[0] + 0.5, t.y + e[1] + 0.7); }
  // the small squares of the later quarters
  if (big) for (const s of shapeOf(t)) if (s.sq && P.done['q' + s.k] === 1) { const e = s.pts[s.pts.length - 1], X = Math.round(e[0]), Y = Math.round(e[1]); for (const [dx, dy, n] of [[-1, -1, ofRace('tub', R, 2)], [1, -1, ofRace('tub', R, 2)], [1, 1, 'stall_' + R + '_0']]) { const i = (Y + dy) * W + X + dx; if (G.str[i] === 4 && !G.bld[i] && !doorAt(i) && far(X + dx, Y + dy, 2)) { taken.push([X + dx, Y + dy]); put(n, X + dx + 0.5, Y + dy + 0.8, 1, 0, n[0] === 's' ? 2 : 4, n[0] === 's'); } } }
  // the avenue to a world wonder: little trees in tubs on both sides, two at the corners of the forecourt
  if (P.won) { const v = P.won; for (const x of [v.X, v.X + v.w - 1]) { const i = (v.Y + 1) * W + x; if (!G.bld[i]) { taken.push([x, v.Y + 1]); put(ofRace('tub', R, 2), x + 0.5, v.Y + 1.8, 1.15, 0, 4); } } if (q) for (const x of [v.X + 1, v.X + v.w - 2]) { taken.push([x, v.Y + 2]); o.push([q, x + 0.5, v.Y + 2.8, 1, 0, 2, qw]); } }
  if (P.ave) P.ave.forEach((i, k) => { if (k % 3 !== 1) return; const x = i % W, y = (i / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const j = i + a + b * W; if (!yardFree(j, t.id) || !far(x + a, y + b, 2) || doorAt(j)) continue; taken.push([x + a, y + b]); put(ofRace('tub', R, 2), x + a + 0.5 - a * 0.2, y + b + 0.8, 1, 0, 4); } });
  // the graveyard: a low wall with a gate in richer places, a wooden fence elsewhere, nothing for elves and orcs
  if (R !== RACE_ORC && R !== RACE_ELF) for (const y1 of [...(P.oy || []), ...(P.gy ? [P.gy] : [])]) { let n = 0, shut = 1; for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) { const i = (y1.y + y) * W + y1.x + x; if (G.feat[i] === F.GRAVE) n++; if (G.bld[i] || G.str[i] > 1) shut = 0; }      // a graveyard that was built over long ago keeps its stones, not its wall
    if (n > 2 && shut) { const ok = (x, y) => { const j = y * W + x; return !G.bld[j] && !G.road[j] && !isWater(G.terr[j]); }, X0 = y1.x - 1, X1 = y1.x + 7, Y0 = y1.y - 1, Y1 = y1.y + 4, gx = y1.x + 3, stone = era >= 2 && pop >= 40 && R !== RACE_GNOME && Spr.yard_h && Spr.yard_v && Spr.yard_gate;
      if (stone) { for (let x = X0 + 1; x < X1; x++) { if (ok(x, Y0)) put('yard_h', x + 0.5, Y0 + 1); if (x !== gx && ok(x, Y1)) put('yard_h', x + 0.5, Y1 + 1); } put('yard_gate', gx + 0.5, Y1 + 1, 1, 0, 2, 1); for (let y = Y0 + 1; y < Y1; y++) { if (ok(X0, y)) put('yard_v', X0 + 0.5, y + 1); if (ok(X1, y)) put('yard_v', X1 + 0.5, y + 1); } for (const [x, y, c] of [[X0, Y0, 'yard_c_l'], [X1, Y0, 'yard_c_r'], [X0, Y1, 'yard_c_l'], [X1, Y1, 'yard_c_r']]) if (ok(x, y)) put(c, x + 0.5, y + 1); }
      else { for (let x = 0; x < 7; x++) { if (ok(y1.x + x, Y0)) put('fence_h', y1.x + x + 0.5, y1.y - 0.05); if (x !== 3 && ok(y1.x + x, Y1)) put('fence_h', y1.x + x + 0.5, Y1 + 0.06); } for (let y = 0; y < 4; y++) { if (ok(X0, y1.y + y)) put('fence_v', y1.x - 0.02, y1.y + y + 1); if (ok(X1, y1.y + y)) put('fence_v', y1.x + 7.02, y1.y + y + 1); } } } }
  for (const i of P.str) {
    const k = G.str[i]; if (k < 2 || k > 4 || !G.road[i] && k !== 4) continue; const x = i % W, y = (i / W) | 0, dd = heartD(t, x, y); if (dd > rb + 1.5) continue; const hh = hash2(x * 3 + 1, y * 7 + 5);
    // lanterns stand beside the street, on the grass, not in front of a door
    for (const [a, b] of [[1, 0], [-1, 0], [0, -1]]) { const j = i + a + b * W; if (!yardFree(j, t.id) || !freeT(i) || (b && !freeT(j - W) && G.bld[j - W] && doorAt(j))) continue; const X = x + a, Y = y + b; if (q && k < 4 && (k === 3 || era > 1) && far(X, Y, k === 3 ? 5 : 7) && hh < (k === 3 ? 0.5 : 0.28)) { taken.push([X, Y]); o.push([q, X + (a ? 0.5 - a * 0.34 : 0.5), Y + (b ? 0.9 : 0.7), 1, 0, 2, qw]); break; } if (bench && b === -1 && k === 3 && hh > 0.86 && far(X, Y, 3)) { taken.push([X, Y]); o.push([bench, X + 0.5, Y + 0.8, 1, 0, 0]); break; } }
  } return o;
}
/* the farmyards: a fence with a gate around the meadow, a trough, a hay barn, and what a farmer of this people has standing about */
const YARDS = [['melkbus_0', 'ploeg_0', 'hok_kip'], ['bijenkorf_0', 'melkbus_0', 'bijenkorf_0'], ['melkbus_0', 'barrel_0', 'crate_0'], ['woodpile_0', 'barrel_0', 'woodpile_0'], ['hok_konijn', 'melkbus_0', 'bijenkorf_0']];
function farmItems(t) {
  const o = [], P = t.pl; if (!P || !P.farm) return o; const put = (n, x, y, sc, fl) => { const s = Spr[n]; if (s) o.push([s, x, y, sc || 1, fl || 0, 0, null]); };
  for (const f of P.farm) {
    const b = S.bById.get(f.b); if (!b || b.prog < 1 && !b.up) continue; const p = f.pen, x0 = p.x, x1 = p.x + p.w, y0 = p.y, y1 = p.y + p.h, gx = f.out % G.W, h = k => hash2(f.x * 7 + k, f.y * 3 + k);
    for (let x = x0; x < x1; x++) { put('fence_h', x + 0.5, y0 + 0.08); if (x !== gx) put('fence_h', x + 0.5, y1 - 0.04); } put('fence_gate', gx + 0.5, y1 - 0.02); for (let y = y0; y < y1; y++) { put('fence_v', x0 + 0.04, y + 1.02); put('fence_v', x1 - 0.04, y + 1.02); } for (const [x, y] of [[x0 + 0.04, y0 + 0.1], [x1 - 0.04, y0 + 0.1], [x0 + 0.04, y1], [x1 - 0.04, y1]]) put('fence_c', x, y);
    put('drinkbak_0', x0 + p.w * (h(1) < 0.5 ? 0.35 : 0.65), y0 + 0.95); put('hooiberg_0', f.x + 1, f.y - 0.2); if (f.big) put('hooiberg_0', f.x + 1.1, f.y - 1.75);
    const L = YARDS[t.race], c = f.left ? f.x + 2.5 : f.x - 0.5; put(L[0], c, f.y + 1.86); put(L[1], c + 0.1, f.y + 0.9, 1, h(2) < 0.5); if (h(3) < 0.75) put(L[2], c - 0.05, f.y - 0.35, 1, h(4) < 0.5);
  } return o;
}
/* the gardens of the kabouters: a low fence with an opening */
function gardenItems(t) {
  const o = [], B = t.pl && t.pl.gb; if (!B || t.race !== RACE_GNOME) return o; const W = G.W, put = (n, x, y) => { const s = Spr[n]; if (s) o.push([s, x, y, 1, 0, 0, null]); }, solid = i => { const b = G.bld[i] && S.bById.get(G.bld[i]); return !!b && BT[b.type].solid; }, ok = i => !solid(i) && G.str[i] !== 5;
  for (const [X, Y, w, h] of B) {
    let n = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = G.bld[(Y + y) * W + X + x] && S.bById.get(G.bld[(Y + y) * W + X + x]); if (b && b.type === 'field') n++; } if (n < 2 || n < w * h * 0.6) continue; const gx = hash2(X, Y) * w | 0;
    for (let x = 0; x < w; x++) { if (ok((Y - 1) * W + X + x)) put('fence_h', X + x + 0.5, Y + 0.05); if (x !== gx && ok((Y + h) * W + X + x)) put('fence_h', X + x + 0.5, Y + h + 0.1); } for (let y = 0; y < h; y++) { if (ok((Y + y) * W + X - 1)) put('fence_v', X - 0.02, Y + y + 1.05); if (ok((Y + y) * W + X + w)) put('fence_v', X + w + 0.02, Y + y + 1.05); }
  } return o;
}
/* What settlers bring with them stands around their fire: [picture, x, y from the fire, flip, 1 = only in the first three years]. When the hamlet has become a village it is tidied up */
const CAMP = [
  [['bench_0', -1.35, 0.75], ['bench_0', 1.4, 0.8], ['stump_0', 0.15, 1.75], ['cart_2', 2.75, -0.75, 1, 1], ['crate_0', 3.3, 0.1, 0, 1], ['barrel_0', 2.55, 0.25, 0, 1], ['prop_0_3', -2.7, -0.55], ['woodpile_0', -3.2, 0.2], ['laundry_0', -2.3, 2.1], ['prop_0_2', 1.9, 1.9]],
  [['bench_1', -1.5, 0.8], ['bench_1', 1.55, 0.85], ['prop_1_1', -2.6, -0.35], ['prop_1_0', 2.7, -0.5], ['prop_1_0', -3.2, 1.9, 1], ['prop_1_2', 0.3, 2.1], ['prop_0_2', 2.4, 1.6, 0, 1], ['prop_0_2', 2.95, 1.85, 1, 1], ['bijenkorf_0', 3.4, 0.6]],
  [['bench_2', -1.4, 0.8], ['bench_2', 1.45, 0.85], ['prop_2_0', 2.6, -0.4], ['prop_2_1', -2.5, -0.3], ['barrel_0', 3.1, 0.7], ['barrel_0', 3.4, 0.95], ['barrel_0', 3.0, 1.1], ['mijnkar_0', -3.2, 1.2, 1], ['crate_0', -2.2, 1.8, 0, 1], ['prop_0_3', 0.4, 1.9]],
  [['bench_3', -1.5, 0.85], ['bench_3', 1.55, 0.9], ['prop_3_1', 1.7, -0.5], ['prop_3_3', -2.7, -0.4], ['woodpile_0', 2.9, 0.3], ['prop_3_2', -3.6, 1.4], ['prop_3_2', 3.7, 1.4], ['stump_1', -0.2, 2.0], ['crate_0', 2.7, 2.0, 0, 1]],
  [['bench_4', -1.4, 0.75], ['bench_4', 1.45, 0.85], ['prop_4_3', 0.1, 1.7], ['prop_4_0', 2.4, -0.3], ['prop_4_1', 2.9, 0.4], ['bijenkorf_0', -2.7, -0.2], ['crate_0', -2.5, 1.4, 0, 1], ['prop_0_2', -3.1, 1.6, 0, 1], ['woodpile_0', 2.9, 1.7]],
];
function campItems(t) {
  const o = [], P = t.pl, pop = t.people.length; if (!P || (t.era || 0) > 0 || pop > 24) return o; const W = G.W, young = S.time - t.founded < YEAR * 3 && !P.grown; CAMP[t.race].forEach(([n, x, y, f, first], k) => {
    if (first && !young || P.grown && k > 5) return; const s = Spr[n], X = t.x + 0.5 + x, Y = t.y + 0.5 + y, i = Math.floor(Y - 0.3) * W + Math.floor(X); if (!s || !G.cost[i] || G.bld[i] || isWater(G.terr[i]) || isTree(G.feat[i]) || G.road[i] === 5 || G.str[i] > 0 && G.str[i] < 4 && G.road[i] || doorAt(i)) return; o.push([s, X, Y, 1, f || 0, n === 'laundry_0' ? 1 : n === 'prop_0_2' ? 4 : 0, null]); });
  return o;
}
/* The working yard of a village with a trade (t.pl.work, made in 43_plan.js). It is laid out in four steps. When a drawing of the painter does not exist yet,
   something is put together from things that are there. Positions are in tiles from the top left corner of the yard */
function workItems(t) {
  const o = [], w = t.pl && t.pl.work; if (!w || !w.n) return o; const X = w.X, Y = w.Y, W = G.W, h = k => hash2(X * 13 + k * 7, Y * 5 + k), has = n => !!Spr[n], put = (n, x, y, sc, fl, kind) => { const s = Spr[n]; if (s) o.push([s, X + x, Y + y, sc || 1, fl || 0, kind || 0, null]); }, step = (k, f) => { if (w.n >= k) f(); };
  const pile = (x, y, v) => { if (has('stapel_' + v)) return put('stapel_' + v, x, y, 1, h(v + x) < 0.5); for (const [a, b] of [[0, -0.5], [-0.4, -0.25], [0.4, -0.25], [-0.8, 0], [0, 0], [0.8, 0]]) put('woodpile_0', x + a, y + b, 1.05); };
  const rack = (x, y) => { if (has('droogrek_0')) return put('droogrek_0', x, y); put('fence_h', x - 0.35, y); put('fence_h', x + 0.35, y); for (let k = 0; k < 4; k++) put('i_fish', x - 0.6 + k * 0.4, y - 0.1, 1); };
  const heap = (x, y, v) => { if (has('puinberg_' + v)) return put('puinberg_' + v, x, y, 1, h(v) < 0.5); const L = v ? [[-0.5, 0], [0.4, 0.05], [0, -0.35]] : [[-0.3, -0.95], [0.5, -0.9], [-0.9, -0.5], [0.05, -0.5], [0.95, -0.45], [-1.3, 0], [-0.4, 0.05], [0.5, 0], [1.35, 0.05]]; L.forEach(([a, b], k) => put(k % 5 === 3 ? 'iron_0' : 'rock_' + (h(k + v * 9) * 3 | 0), x + a, y + b, 0.95)); };
  if (w.k === 'hout') {
    step(1, () => { pile(1.3, 1.3, 0); for (const [x, y, v] of [[0.4, 2.5, 0], [7.6, 2.4, 1], [0.8, 4.7, 1], [7.4, 4.6, 0], [3.9, 4.75, 1]]) put('stump_' + v, x, y, 0.9); }); step(2, () => pile(3.7, 1.2, 1)); step(3, () => { if (has('zaagkuil_0')) put('zaagkuil_0', 2.4, 3.6); else { put('woodpile_0', 1.9, 3.4, 1.2); put('woodpile_0', 2.7, 3.5, 1.2, 1); } });
    step(4, () => { pile(6.1, 1.35, 0); for (const [x, y] of [[5.2, 3.2], [6.5, 3.45], [5.8, 4.2]]) put(has('planken_0') ? 'planken_0' : 'crate_0', x, y); });
  } else if (w.k === 'vis') {
    const L = ['r', has('sloep_0') ? 'sloep_0' : 'barrel_0', 'r', has('visnet_0') ? 'visnet_0' : 'laundry_0', has('sloep_1') ? 'sloep_1' : 'crate_0', 'r'], wide = w.w >= w.h; for (let k = 0; k < 6 && k < w.n * 1.6; k++) { const x = wide ? 0.9 + k * 1.3 : k % 2 ? 2.2 : 0.95, y = wide ? (k % 2 ? 2.75 : 1.4) : 1.15 + k * 1.05; if (x > w.w - 0.4 || y > w.h || isWater(G.terr[(Y + Math.max(0, Math.ceil(y) - 1)) * W + X + (x | 0)])) continue; if (L[k] === 'r') rack(x, y); else put(L[k], x, y); }
    // a long jetty with a boat beside it
    const v = [[0, -1], [0, 1], [-1, 0], [1, 0]][w.sea || 0]; let x = X + (v[0] < 0 ? 0 : v[0] > 0 ? w.w - 1 : w.w >> 1), y = Y + (v[1] < 0 ? 0 : v[1] > 0 ? w.h - 1 : 1), c = 0; while (c++ < 5 && inb(x, y) && !isWater(G.terr[y * W + x])) { x += v[0]; y += v[1]; }
    if (w.n > 1 && c < 6 && inb(x, y)) { const m = jetty((q, a, b, sc, fl, k) => put(q, a - X, b - Y, sc, fl, k), x, y, v[0], v[1], 5.6); if (m > 3 && w.n > 2) { const a = x + v[0] * m * 0.75 + (v[1] ? 1.1 : 0), b = y + v[1] * m * 0.75 + (v[0] ? 1.5 : 0.6), j = Math.round(b - 0.4) * W + Math.round(a); if (isWater(G.terr[j]) && !frosty()) put('boat_fish_0', a + 0.5 - X, b + 0.3 - Y); } }
  } else if (w.k === 'mijn') {
    step(1, () => heap(5.3, 1.7, 1)); step(2, () => heap(2.2, 2.6, 0)); step(3, () => { put(has('mijnkar_0') ? 'mijnkar_0' : 'crate_0', 1.2, 4.3); put('iron_0', 5.2, 3.8, 0.6); put('gold_0', 6, 4.1, 0.55); }); step(4, () => { put(has('mijnkar_0') ? 'mijnkar_0' : 'crate_0', 3.7, 4.5, 1, 1); if (has('puinberg_1')) put('puinberg_1', 6, 2.9, 0.8, 1); put('barrel_0', 0.5, 3.6); });
  } else if (w.k === 'kruid') {
    step(1, () => { for (let x = 0; x < w.w; x++) { put('fence_h', x + 0.5, 0.1); if (x !== 3) put('fence_h', x + 0.5, w.h); } put('fence_gate', 3.5, w.h); for (let y = 0; y < w.h; y++) { put('fence_v', 0.04, y + 1); put('fence_v', w.w - 0.04, y + 1); } });
    const B = []; for (const y of [2.05, 3.05, 4.05]) for (const x of [1.1, 2.3, 4.7, 5.9]) B.push([x, y]); B.forEach(([x, y], k) => { if (k < w.n * 3) put('garden_' + (h(k) * 3 | 0), x, y, 1.05, 0, 6); }); step(3, () => { for (const x of [0.8, 1.8, 2.8, 3.8]) put('bijenkorf_0', x, 0.95); }); step(4, () => put(has('kruidrek_0') ? 'kruidrek_0' : 'bijenkorf_0', 5.6, 1));
  } else if (w.k === 'graan') {
    put('dorsvloer_0', 3, 2.6, 1, 0, 3); const H = [[0.6, 1.3], [1.6, 0.9], [4.5, 0.95], [5.4, 1.5], [0.5, 3.8], [5.6, 3.7], [1.4, 4.7], [4.7, 4.7]], m = [3, 5, 8, 6][CN]; H.forEach(([x, y], k) => { if (k < m && k < w.n * 2) put('haystack_0', x, y, 1.2, h(k) < 0.5); }); step(4, () => { put('cart_0', 3.1, 4.55); put('crate_0', 2.1, 1.5); });
  } return o;
}
/* is this the tile in front of a door? */
function doorAt(j) { const u = j - G.W, b = G.bld[u] && S.bById.get(G.bld[u]); return !!b && BT[b.type].solid && u % G.W === b.x + (b.w >> 1); }

/* signposts where roads part and where a road leaves the village, milestones along gravel and stone */
function roadItems() {
  const o = [], W = G.W, ms = Spr.milestone_0, post = t => Spr[ofRace('signpost', t ? t.race : 0)]; if (!S.ways || !Spr.signpost_0) return o; const next = new Map(), spots = [], add = (i, j) => { let a = next.get(i); if (!a) next.set(i, a = new Set()); a.add(j); };
  for (const w of S.ways) for (let k = 1; k < w.p.length; k++) { add(w.p[k - 1], w.p[k]); add(w.p[k], w.p[k - 1]); }
  const place = (i, s, d, sc) => { const x = i % W, y = (i / W) | 0; if (!G.road[i] || spots.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - y) < d)) return false; for (const [a, b] of [[1, -1], [-1, -1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]]) { const j = i + a + b * W; if (G.road[j] || G.str[j] || G.bld[j] || isWater(G.terr[j]) || isTree(G.feat[j]) || !G.cost[j]) continue; spots.push([x, y]); o.push([s, x + a + 0.5 - a * 0.2, y + b + 0.75, sc, hash2(i, 5) < 0.5, 0, null]); return true; } return false; };
  for (const [i, a] of next) if (a.size > 2) { const x = i % W, y = (i / W) | 0; let a1 = null, ad = 1e9; for (const t of S.towns) { const d = dist2(t.x, t.y, x, y); if (d < ad) { ad = d; a1 = t; } } if (ad < 100) continue; place(i, post(a1), 7, 1); }
  for (const w of S.ways) for (const [t, d] of [[S.tById.get(w.a), 1], [S.tById.get(w.b), -1]]) { if (!t || !t.pl) continue; for (let k = d > 0 ? 0 : w.p.length - 1, n = 0; n < w.p.length; k += d, n++) if (heartD(t, w.p[k] % W, (w.p[k] / W) | 0) > (t.pl.rb || 6) + 3) { place(w.p[k], post(t), 12, 1); break; } }
  if (ms) for (const w of S.ways) if (w.lv) for (let k = 14; k < w.p.length - 12; k += 15) place(w.p[k], ms, 9, 1);
  return o;
}
function villageDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now) {
  if (typeof havenDraw === 'function') havenDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now);
  const night = Lit.night; if (s > 2) for (const t of S.towns) if (t.wall && t.x > X0 - 48 && t.x < X1 + 48 && t.y > Y0 - 42 && t.y < Y1 + 42) for (const w of wallsOf(t)) drawWall(t, w, B, F, L, X0, X1, Y0, Y1, s, now, night);
  if (s < 9) return; const wet = S.weather.rain > 0.15 || (S.weather.snow || 0) > 0.15, tick = now * 0.4 | 0, age = tick > Vil.t || tick < Vil.t - 3 ? (Vil.t = tick, 1) : 0; let fresh2 = 40;
  const cold = frosty(), W = G.W, winter = Bf.w > 0.02, draw = e => {
    const k = e[5], x = e[1], y = e[2]; if (x < X0 || x > X1 || y < Y0 || y > Y1 + 1) return; let q = e[0], sc = e[3], bias = BIAS0, glow = e[6]; if (k === 1 && wet) return;
    if (winter) { const i = ((y - 0.4) | 0) * W + (x | 0); if (i >= 0 && i < G.N && coldAt(i, Bf.w) > 0.03) { if (k === 1 || k === 4) return; if (k === 6) { q = Spr['prop_winter_' + (hash2(i, 41) < 0.5 ? 0 : 1)] || Spr.tuin_sneeuw_0; if (!q) return; } else if (e[7] && Spr[e[7]]) { q = Spr[e[7]]; glow = Spr[e[7] + '_w'] || glow; } } bias = snowBias(i); }
    (k === 3 ? FL : B).add(q, x, y, 0, sc, 0, 0, e[4], 0, 255, WHITE, 0, 0, 0, 0, bias); if (k === 7 && night > 0.05 && L.length < 1500) L.push(x, y - 0.8, 7.4 + Math.sin(now * 5.1 + x) * 0.35 + Math.sin(now * 12.7 + y) * 0.2, 0, 1, 0.58, 0.24, night * (0.5 + 0.06 * Math.sin(now * 8.3 + x * 3))); if ((k === 2 || k === 7) && night > 0.1) { if (glow) F.add(glow, x, y, 0, e[3], 0, 2, 0, 0, clamp(night * 330, 0, 255) | 0, WHITE, 0, 0, 0, 0, BIAS0); if (k === 2 && L.length < 1500) L.push(x, y - 0.6, 3.1, 0, 1, 0.76, 0.42, night * 0.27); } };
  for (const b of S.buildings) { if (b.x < X0 - 4 || b.x > X1 + 1 || b.y < Y0 - 3 || b.y > Y1 + 1 || b.type === 'fire') continue; if (b.prog < 1) { if (b.w === 4 && b.up && Spr.scaffold_3x3) B.add(Spr.scaffold_3x3, b.x + 2, b.y + 3, 0, 1.36, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 2); continue; }
    const t = S.tById.get(b.town); if (!t) continue; if (!b._yd || (b._yt || 0) + 3 < tick && fresh2 > 0) { b._yd = yardOf(b, t); b._yt = tick + (b.id & 1); fresh2--; } for (const e of b._yd) draw(e);
    // in the cold every chimney smokes, also when nobody is up
    if (cold && b.type === 'house' && b.res && b.res.length) { const u = now * 0.05 + hash2(b.id, 17) * 40, on = Math.min(1, (0.5 - Math.abs(u % 1 - 0.5)) * 5), q = hash2(b.id, u | 0) < 0.85 && bSprite(b), c = q && q.m && q.m.chim, p = c && Spr['fx_plume_' + ((now * 2.2 + b.id) | 0) % 3]; if (p) B.add(p, b.x + b.w / 2 + (c[0] - q.s[4]) / 32, b.y + b.h, (q.s[5] - c[1]) / 32, 1 + 0.4 * on, 0, 0, 0, 14, (245 * on) | 0, 0xff94867a, 0, 0, 0, 0, BIAS0 + 3); } }      // a little grey, or it cannot be seen against the snow
  if (!Vil.road || Vil.roadT + 25 < tick || Vil.roadT > tick + 5 || Vil.roadS !== S) { Vil.road = roadItems(); Vil.roadT = tick; Vil.roadS = S; } for (const e of Vil.road) draw(e);
  for (const t of S.towns) { if (t.x < X0 - 28 || t.x > X1 + 28 || t.y < Y0 - 26 || t.y > Y1 + 26) continue; if (!t._sd || (t._st || 0) + 5 < tick) { t._sd = streetItems(t).concat(farmItems(t), workItems(t), gardenItems(t), campItems(t)); t._st = tick; } for (const e of t._sd) draw(e); }
}
