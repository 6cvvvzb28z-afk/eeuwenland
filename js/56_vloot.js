'use strict';
/* Eeuwenland – art part 8: warships. The same layers as the trading ships of js/52_beings.js, about a fifth larger; bow to the right, anchor = middle of the hull on the waterline.
     oorlog_<r>_a         far side, mast, all that stands behind the crew. M.crew = three places for feet from stern to bow (the deck between them is free, the near rail low), M.load the same a little higher,
                          M.chim = chimney, M.wapen = where a shot leaves, M.vlag = where a banner can stand
     oorlog_<r>_z<f>      the sail in the two colours of the realm (mode 1)
     oorlog_<r>_<f>       near side; oars, wheel and bees move. _w = lamps and fires
     oorlog_<r>_schild    shields along the near side in the colours of the realm (mode 1), goes over oorlog_<r>_<f>
     oorlog_<r>_golf_<f>  foam, only while she sails
     wrak_<r>_<k>         what lies in shallow water afterwards, leaning, stern and mast above the water: 0 the first years, 1 much later
     wrakhout_0..2        planks, a cask, a piece of sail, flat on the water;  t_kogel, t_bijenkorf fly through the air */
const VL_X = 74, VL_G = 116, vlCv = () => new PxCanvas(156, 138);
/* near side of a hull. o.s(x) = height of the rail above the water, a..b its ends, wa..wb the ends on the water, n planks that follow the rail and run together at both ends */
function vlRomp(cv, o) {
  const X = VL_X, g = VL_G, n = o.n || 5; for (let x = o.a; x <= o.b; x++) { const t = Math.round(g - o.s(x)), H = g - t + 0.5, ph = H / n; for (let y = t; y <= g; y++) {
    const j = y - t, v = j / H, L = o.a + (o.wa - o.a) * Math.pow(v, o.pa || 1), Q = o.b + (o.wb - o.b) * Math.pow(v, o.pb || 1); if (x < L - 0.5 || x > Q + 0.5) continue; const i = Math.min(n - 1, Math.floor(j / ph)), f = j - i * ph, u = (x - o.a) / (o.b - o.a), k = (x + 90 + i * 13) % 31;
    let T = (o.tone || 3.4) - v * 1.0 - (u - 0.4) * 0.9 + (o.skin ? o.skin(x, j, i, f, ph) : (hash2(i * 3 + ((x + 90 + i * 13) / 31 | 0), o.sd || 5) - 0.5) * 0.8 + (f < 1 ? 0.7 : f >= ph - 1 ? -1.6 : 0) - (k === 0 && f < ph - 1 ? 0.9 : 0) + ((k === 2 || k === 29) && f >= 1 && f < 2 ? 1.4 : 0)) - (x > Q - 1.5 ? 0.8 : 0) + (x < L + 1.5 ? 0.4 : 0); if (y > g - 2) T -= 1;
    cv.set(X + x, y, (o.band && o.band[i] || o.R)[clamp(Math.round(T), 0, 5)]); } }
  for (let x = o.a - 1; x <= o.b + 1; x++) { const t = Math.round(g - o.s(clamp(x, o.a, o.b))), R = o.rim || o.R; cv.set(X + x, t - 1, R[5]); cv.set(X + x, t, R[4]); cv.set(X + x, t + 1, R[2]); }
}
/* the inside of the far side, seen over the near one, with its ribs and the deck */
function vlBinnen(cv, o, d0 = 10) { const X = VL_X, g = VL_G, m = (o.a + o.b) / 2, w = (o.b - o.a) / 2; for (let x = o.a + 1; x < o.b; x++) { const t = Math.round(g - o.s(x)), d = Math.round(d0 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs((x - m) / w), 3)))); for (let y = t - d; y < t + 4; y++) { const j = y - t + d, R = j < 2 ? o.rim || o.R : o.R; cv.set(X + x, y, R[j === 0 ? 5 : j === 1 ? 3 : clamp(Math.round(1.9 - (j > d - 2 ? 0.9 : 0) + ((x + 90) % 8 === 0 ? 1.3 : (x + 90) % 8 === 1 ? 0.4 : 0) - (j === 2 ? 0.9 : 0)), 0, 5)]); } } }
/* a sail in material codes: edge(v) = [left, right], two(u, v, i, j) = in the second colour?, o.hole, o.mat as in artSail */
function vlZeil(cv, y0, h, edge, two, f, o = {}) {
  for (let j = 0; j < h; j++) { const [a, b] = edge(j / (h - 1), j); for (let i = Math.round(a); i <= Math.round(b); i++) { const u = (i - a) / (b - a || 1), v = j / (h - 1); if (o.hole && o.hole(u, v, i, j)) continue; let sh = 134 + Math.sin(u * Math.PI * 0.95 + 0.25) * 22 - u * 34 + Math.sin(u * 13 + v * 2 + f * 2.2) * (o.fold === undefined ? 8 : o.fold) - (j < 2 ? 20 : 0) - (j > h - 3 ? 22 : 0) + Math.sin(v * Math.PI) * 10; if (o.seam && j % o.seam === o.seam - 1) sh -= 14; const m = o.mat && o.mat(u, v, i, j) || (two(u, v, i, j) ? 4 : 3); cv.set(VL_X + i, y0 + j, pxRGB(clamp(Math.round(m === 4 ? sh * 0.94 : sh), 60, 190), m * 16, 0)); } }
}
/* a round shield, 9 wide: R1 field, R2 second field and boss; v 0 halves, 1 quarters, 2 a ring */
const VL_SCHILD = ['...###...', '.##...##.', '.#.....#.', '#.......#', '#.......#', '#.......#', '.#.....#.', '.##...##.', '...###...'];
function vlSchild(cv, x, y, R1, R2, v = 0, I = ARB.iron) { cv.ell(x, y, 4.6, 4.6, (X, Y, a, b) => { const e = Math.hypot(a, b), l = -(a + b); if (e > 0.78) return I[clamp(Math.round(3.4 + l * 1.4), 1, 5)]; if (e < 0.3) return I[clamp(Math.round(4 + l * 2.6), 2, 5)]; const two = v === 0 ? a > 0 : v === 1 ? a * b > 0 : e > 0.56; return (two ? R2 : R1)[clamp(Math.round(3.2 + l * 0.9), 1, 5)]; }); }
/* the same in material codes: 3 main, 4 second colour, 6 metal */
function vlSchildM(cv, x, y, v = 0) { cv.ell(x, y, 4.6, 4.6, (X, Y, a, b) => { const e = Math.hypot(a, b), l = -(a + b), s = (q, m) => pxRGB(clamp(Math.round(q), 50, 200), m * 16, 0); if (e > 0.78) return s(118 + l * 44, 6); if (e < 0.3) return s(140 + l * 60, 6); const two = v === 0 ? a > 0 : v === 1 ? a * b > 0 : e > 0.56; return s(124 + l * 26, two ? 4 : 3); }); }
/* foam round a hull that lies on the water from a to b, with a bow wave h high; p = how far the ram sticks out */
function vlGolf(a, b, f, h = 6, p = 0, sd = 0) {
  const cv = new PxCanvas(156, 30), X = VL_X, g = 13, F = q => pxAlpha(pxHex('#f2fbff'), q), B = q => pxAlpha(pxHex('#bfe3ee'), q); for (let x = a - 7; x <= b + 2; x++) { const y = g + Math.round(Math.sin(x * 0.5 + f * 2.4) * 1.1), q = hash2(x + 80, f + sd * 3); if (q < 0.86) cv.set(X + x, y, F(235)); if (q < 0.56) cv.set(X + x, y + 1, B(195)); if (q > 0.5) cv.set(X + x, y + 2, B(120)); if (q > 0.8) cv.set(X + x, y + 3, B(80)); }
  for (let i = 0; i < 13; i++) { const t = i / 12, x = X + b + 1 + Math.round(t * (8 + p)), y = g + 1 - Math.round(Math.sin(Math.pow(t, 0.8) * Math.PI) * (h + f)); cv.set(x, y, F(245)); cv.set(x, y + 1, F(215)); cv.set(x, y + 2, B(170)); if (i & 1) cv.set(x, y + 3, B(120)); } for (const [x, y] of [[p + 9, -3 - f], [p + 6, -h - 1 + f], [p + 11, -1 + f], [p + 3, -h - 3 - f], [p + 12, -5 + f * 2]]) cv.set(X + b + x, g + y, F(215));
  for (const [x, y, n] of [[-9, 0, 9], [-14, 2, 12], [-9, 4, 8], [-20, 3 - f, 7], [-26, 1 + f, 5]]) for (let i = 0; i < n; i++) if (hash2(i + x + 40, f + 5 + sd) < 0.8) cv.set(X + a + x - i + (f ? 2 : 0), g + y, B(205 - i * 11)); return [cv, X, g];
}
const vlTouw = (cv, x0, y0, x1, y1, c = ARB.hide[2]) => cv.line(VL_X + x0, VL_G + y0, VL_X + x1, VL_G + y1, c);
/* rope ladders to the mast, from both sides */
const vlWant = (cv, x, y, w, yb, c) => { for (const s of [-1, 1]) { vlTouw(cv, x, y, x + s * w, yb, c); vlTouw(cv, x, y, x + s * (w - 5), yb, c); for (let k = 1; k < 7; k++) { const t = 0.42 + k * 0.085; vlTouw(cv, x + s * w * t, y + (yb - y) * t, x + s * (w - 5) * t, y + (yb - y) * t, c); } } };
/* a picture of rows with '#' as a test for a sail: i0, j0 its upper left corner */
const vlTeken = (rows, i0, j0) => (u, v, i, j) => { const r = rows[j - j0]; return !!r && r[i - i0] === '#'; };
/* ------------------------------------------------------------------ orcs: a longship with the skull of a dragon on the bow, a ram under it, shields and nine oars on a side */
const VL_DRAAK = ['......555...................', '....55555555................', '...5555555555555............', '..555544444455555555........', '.55544333344445555555555....', '.5544000034444455555555555..', '55440000000344444455555555..', '5444000o00034444444444400555', '544400oyo0034444444444400445', '.44400ooo0034433334444444444', '.34443000344433222333333444.', '..3344444433325.52.5.533333.', '...23333332...5..5.5..5.5.5.', '.....22222.....5......5.....'];
const VL_SCHEDEL = ['#.....................#', '##...................##', '##...................##', '.##.................##.', '.###..#########....###.', '..#################### ', '...##################..', '....###############....', '....####..###..####....', '....###....#....###....', '....###....#....###....', '....####..###..####....', '.....######.######.....', '......####...####......', '.......#########.......', '.......#.#.#.#.#.......', '.......#.#.#.#.#.......', '........#.#.#.#........'];
const VL_ORK = { a: -44, b: 42, wa: -33, wb: 32, pa: 0.7, pb: 0.7, s: x => 13 + (x < 0 ? 14 * Math.pow(-x / 44, 3) : 16 * Math.pow(x / 42, 3)), R: ARB.dark, rim: ARB.timber, tone: 3.7, sd: 9, n: 5, band: { 0: ARB.rust } };
const vlOrkRiem = f => { const L = [], w = f ? 6 : -8; for (let k = 0; k < 9; k++) L.push([-31 + k * 7.4, w]); return L; };
function vlOrk(part, f = 0) {
  const cv = vlCv(), X = VL_X, g = VL_G, h = VL_ORK, T = ARB.timber, D = ARB.dark, bo = ARB.bone, I = ARB.iron, M = {};
  if (part === 'a') {
    vlBinnen(cv, h, 10);
    /* the tail: vertebrae on the stern post, each with its spine */
    const st = [[X - 41, g - 23], [X - 50, g - 34], [X - 53, g - 47], [X - 47, g - 57], [X - 39, g - 56]]; artLimb(cv, st, 6, 2.6, T, { hi: 4, lo: 1 }); const C = artLimb(new PxCanvas(4, 4), st, 5, 2, bo, { ret: 1 }); for (let k = 3; k < C.length; k += 8) { const [x, y] = C[k], q = C[Math.min(C.length - 1, k + 2)], p = C[Math.max(0, k - 2)], a = Math.atan2(q[1] - p[1], q[0] - p[0]) - 1.57, t = 1 - k / C.length; artLimb(cv, [[x, y], [x + Math.cos(a) * (4 + t * 4), y + Math.sin(a) * (4 + t * 4)]], 2.4, 1, bo, { hi: 5, lo: 3, thin: 5 }); cv.ell(x, y, 2.6, 2.4, (U, V, u, v) => bo[clamp(Math.round(3.8 - u * 1.2 - v * 1.3), 1, 5)]); }
    /* mast with a rib of a whale for a yard, and what is left of the last admiral on top */
    for (let y = g - 84; y < g - 10; y++) for (let i = 0; i < 4; i++) cv.set(X - 4 + i, y, T[[5, 4, 3, 1][i]]); for (const y of [-64, -40, -22]) cv.rect(X - 5, g + y, 6, 2, ARB.hide[3]);
    artLimb(cv, [[X - 34, g - 65], [X - 18, g - 70], [X + 12, g - 70], [X + 29, g - 64]], 4, 3, bo, { hi: 5, lo: 2, thin: 4 }); for (const a of [-20, -8, 6, 18]) cv.rect(X + a, g - 71, 2, 5, ARB.hide[2]); vlWant(cv, -3, -76, 21, -20); vlTouw(cv, -3, -80, -33, -64); vlTouw(cv, -3, -80, 28, -64); vlTouw(cv, -3, -82, 40, -40);
    artSkull(cv, X - 2, g - 90, 4); artSpike(cv, X - 3, g - 90, 6, I);
    /* the drum that gives the time */
    for (const a of [-38, -29]) cv.rect(X + a, g - 26, 2, 12, T[2]); cv.ell(X - 33, g - 35, 6.8, 2.8, (U, V, u, v) => ARB.hide2[u * u + v * v > 0.7 ? 3 : 5]); for (let j = 0; j < 9; j++) for (let i = -6; i <= 6; i++) { const y = g - 35 + j + Math.round(Math.sqrt(Math.max(0, 1 - i * i / 41)) * 2.4); const zz = Math.abs(((i + 24) % 6) - 3), R = j < 2 || j > 7 ? bo : j - 3 === zz ? bo : ARB.rust; cv.set(X - 33 + i, y, R[clamp(Math.round(3.9 - (i + 6) / 12 * 2 - (j === 1 || j === 8 ? 1 : 0)), 1, 5)]); }
    M.crew = [[X - 20, g - 10], [X, g - 9], [X + 20, g - 10]]; M.vlag = [X - 43, g - 24]; cv.outline(0.66, 0.5); return [cv, X, g, M];
  }
  if (part === 'z') {
    const em = vlTeken(VL_SCHEDEL, -14, 7);
    vlZeil(cv, g - 68, 44, v => { const b = Math.sin(v * Math.PI * 0.85) * (5 + f * 1.6); return [-30 + b * 0.5 + (hash2(Math.floor(v * 11), 3) < 0.3 ? 2 : 0), 25 + b - (hash2(Math.floor(v * 13), 4) < 0.35 ? 2 : 0)]; }, em, f, { fold: 9, hole: (u, v, i, j) => j > 43 - (hash2((i + 60) >> 1, 7) * 9 | 0) - ((i + 60) % 11 < 2 ? 4 : 0) || Math.pow((u - 0.1) * 1.5, 2) + Math.pow(v - 0.62, 2) < 0.003 || Math.pow((u - 0.9) * 1.4, 2) + Math.pow(v - 0.22, 2) < 0.0024, mat: (u, v, i, j) => !em(u, v, i, j) && (u > 0.03 && u < 0.17 && v > 0.1 && v < 0.27 || u > 0.8 && u < 0.95 && v > 0.52 && v < 0.7) ? 5 : 0 });
    artPennant(cv, X + 1, g - 84, f, 15); artMOutline(cv); return [cv, X, g, null];
  }
  if (part === 'schild') { for (let k = 0; k < 9; k += 2) { const x = -32 + k * 8; vlSchildM(cv, X + x, Math.round(g - h.s(x)) + 1.5, (k >> 1) % 3); } artMOutline(cv); return [cv, X, g, null]; }
  /* the ram: iron over a tree trunk */
  cv.poly([[X + 31, g - 9], [X + 46, g - 5], [X + 61, g + 0.5], [X + 46, g + 3], [X + 31, g + 3]], (x, y) => { const v = (y - g + 7) / 10; return I[clamp(Math.round(3.9 - v * 3.2 - ((x - X) % 8 === 0 ? 1.6 : (x - X) % 8 === 1 ? -1 : 0)), 0, 5)]; });
  vlRomp(cv, h); for (const [x0, w] of [[30, 4], [37, 3]]) for (let y = g - 12; y < g + 4; y++) for (let q = 0; q < w; q++) { const x = X + x0 + q - Math.round((y - g + 4) * 0.12); if (y < g - 9 + (x0 - 30) * 0.5) continue; cv.set(x, y, (y & 3) === 1 && q === 1 ? I[5] : ARB.rust[clamp(4 - q - (y > g - 2 ? 2 : 0), 0, 5)]); } for (const [a, b] of [[44, -6], [51, -4]]) artLimb(cv, [[X + a, g + b + 2], [X + a - 5, g + b - 4]], 2.6, 1, I, { hi: 5, lo: 2, thin: 4 });
  /* oars, back in one picture and forward in the other */
  for (const [x, w] of vlOrkRiem(f)) { cv.set(X + Math.round(x), g - 6, ART_GAP); cv.line(X + x, g - 5, X + x + w, g + 8, T[5]); cv.line(X + x + 1, g - 5, X + x + w + 1, g + 8, T[2]); cv.rect(Math.round(X + x + w) - 1, g + 7, 4, 5, ARB.oak[3]); cv.rect(Math.round(X + x + w) - 1, g + 7, 1, 5, ARB.oak[5]); for (const q of [-3, 4]) cv.set(Math.round(X + x + w) + q, g + 11, pxAlpha(pxHex('#e6f6fa'), 200)); }
  for (let k = 0; k < 9; k++) { const x = -32 + k * 8, R = [ARB.rust, ARB.hide, D, bo][(k * 3) % 4]; vlSchild(cv, X + x, Math.round(g - h.s(x)) + 1.5, R, [bo, D, ARB.rust, D][(k * 3) % 4], k % 3); }
  /* the bow post and the skull, horns swept back, embers behind its teeth */
  artLimb(cv, [[X + 33, g - 10], [X + 42, g - 21], [X + 44, g - 34], [X + 41, g - 47]], 7.4, 5, T, { hi: 4, lo: 1 }); for (let k = 0; k < 4; k++) cv.rect(X + 40, g - 38 + k * 5, 7, 2, k & 1 ? ARB.hide[4] : ARB.rust[3]);
  artLimb(cv, [[X + 44, g - 53], [X + 36, g - 60], [X + 27, g - 60], [X + 22, g - 67]], 3.6, 1, bo, { hi: 4, lo: 1, thin: 3 }); cv.map(VL_DRAAK, { 0: pxHex('#2a1826'), 2: bo[1], 3: bo[2], 4: bo[3], 5: bo[4], o: pxHex('#f2812c'), y: ART_LAMP }, X + 36, g - 58);
  artLimb(cv, [[X + 42, g - 46], [X + 47, g - 40], [X + 54, g - 37], [X + 62, g - 38]], 4.4, 2.4, bo, { hi: 4, lo: 1, thin: 4 }); for (const [a, b] of [[51, -40], [54, -40], [57, -41], [60, -41]]) { cv.set(X + a, g + b, bo[5]); cv.set(X + a, g + b + 1, bo[4]); } for (const [a, b, c] of [[49, -44, 'o'], [51, -43, 'y'], [52, -44, 'o'], [53, -43, 'o'], [50, -42, 'o'], [55, -43, 'o'], [48, -43, 'o']]) cv.set(X + a, g + b, c === 'y' ? ART_LAMP : pxHex('#f2812c'));
  artLimb(cv, [[X + 41, g - 53], [X + 33, g - 54], [X + 26, g - 51], [X + 19, g - 56]], 4.4, 1.2, bo, { hi: 5, lo: 2, thin: 5 }); artRag(cv, X + 37, g - 34, 9, 12, 21); for (const [a, b, q] of [[45, -56, 6], [49, -55, 5], [53, -53, 4]]) artSpike(cv, X + a, g + b, q, bo);
  artTorch(cv, X - 45, g - 26, 9); cv.outline(0.66, 0.5); return [cv, X, g, null];
}
const VL_KLAAR = { 3: vlOrk };
const VL_GOLF = { 3: [-33, 33, 7, 18] };
function artVloot(add) {
  for (const r in VL_KLAAR) { const F = VL_KLAAR[r], n = 'oorlog_' + r + '_'; { const [c, x, y, m] = F('a'); m.load = m.crew.map(q => [q[0], q[1] - 5]); add(n + 'a', c, x, y, m); } for (const f of [0, 1]) { add(n + 'z' + f, ...F('z', f)); const [c, x, y] = F('n', f); add(n + f, c, x, y, null, artVlamLicht(c)); const q = VL_GOLF[r]; add(n + 'golf_' + f, ...vlGolf(q[0], q[1], f, q[2], q[3], +r)); } add(n + 'schild', ...F('schild')); }
}
{ const f = artBeings; artBeings = function (add) { return [...f(add), () => artVloot(add)]; }; }
