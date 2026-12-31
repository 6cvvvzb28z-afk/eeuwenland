'use strict';
/* The pictures of the great powers (bomb, cloud, beam, hole, bugs, snowball ...), added to the sheet of the artist. How they are shown: js/68_blasts.js. */

const rgbA = (r, g, b) => ((255 << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0)) >>> 0;
/* colour of something that glows: 1 = white hot, 0.5 = orange, 0 = cold smoke */
const HEAT = [[0, 160, 153, 156], [0.10, 146, 128, 126], [0.22, 178, 104, 76], [0.40, 232, 106, 46], [0.60, 255, 160, 60], [0.80, 255, 218, 118], [1, 255, 252, 232]];
function heatRgb(h, o) { h = h < 0 ? 0 : h > 1 ? 1 : h; let k = 0; while (k < HEAT.length - 2 && HEAT[k + 1][0] < h) k++; const a = HEAT[k], b = HEAT[k + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), d = o === undefined ? 1 : o; return rgbA((a[1] + (b[1] - a[1]) * t) * d, (a[2] + (b[2] - a[2]) * t) * d, (a[3] + (b[3] - a[3]) * t) * d); }

/* ------------------------------------------------------------------ own sprites, added to the picture sheet of the artist */
{
  const f = artBeings; artBeings = add => [...f(add), () => artBlasts(add)];
}
ART_BUB.wow = ['.....ee.....', '....ePPe....', '....ePee....', '....eeee....', '....eeeE....', '.....eE.....', '.....eE.....', '............', '.....ee.....', '.....eE.....'];          /* looking up, mouth open */
function artBlasts(add) {
  // the boulder and the snowball: evenly lit, because they turn; light and shadow are laid over them while drawing. Moss and a cap of snow for when they lie still
  { const cell = (x, y, z) => { let a = 9, b = 9, id = 0; const X = Math.floor(x / z), Y = Math.floor(y / z); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const px = (X + i + 0.15 + hash2(X + i, Y + j) * 0.7) * z, py = (Y + j + 0.15 + hash2(X + i + 40, Y + j + 9) * 0.7) * z, d = Math.hypot(px - x, py - y) / z; if (d < a) { b = a; a = d; id = hash2(X + i + 7, Y + j + 3); } else if (d < b) b = d; } return [b - a, id]; };
    for (const [n, P, crack] of [['bl_rots', artRamp('#47434a #625d62 #7d7775 #98918b #b3aba0'), 1], ['bl_sneeuw', artRamp('#b9cbe0 #d2dff0 #e6eef8 #f6faff #ffffff'), 0]]) { const c = new PxCanvas(66, 64); c.ell(33, 32, 29 + 0, 28, (x, y, u, v) => { const [e, id] = cell(x + 3, y + 5, 15), r = Math.hypot(u, v), k = 1.2 + id * 2.1 + (hash2(x, y) - 0.5) * 0.9 - (r > 0.86 ? 1.1 : 0); return crack && e < 0.10 ? P[0] : crack && e < 0.17 ? P[1] : P[clamp(Math.round(k), 0, 4)]; }); c.outline(0.62, 0.5); add(n, c, 33, 32); }
    { const c = new PxCanvas(66, 64), M = artRamp('#2f6a34 #4a8a3e #6ea84c #97c662'); c.ell(33, 32, 28, 27, (x, y, u, v) => { const n = hash2(x >> 2, y >> 2) * 0.5 + hash2(x >> 1, y >> 1) * 0.3; return v + u * 0.25 + n < 0.16 ? M[clamp(Math.floor((n + 0.1) * 5), 0, 3)] : 0; }); add('bl_mos', c, 33, 32); }
    { const c = new PxCanvas(66, 64); c.ell(33, 32, 29, 28, (x, y, u, v) => v < -0.18 - Math.abs(u) * 0.12 + (hash2(x >> 2, 3) - 0.5) * 0.22 ? pxHex(v < -0.55 ? '#ffffff' : '#e4edf8') : 0); add('bl_kap', c, 33, 32); } }
  // tulips: three reds for the heart, three yellows for the sun
  [['#e2304c', '#ff7088', '#a01c38'], ['#f2648a', '#ffa6bc', '#b83c62'], ['#ffb3c4', '#fff0f2', '#d8788e'], ['#ffd02e', '#fff2a0', '#d89416'], ['#ff9426', '#ffc870', '#c85a18'], ['#fff1a6', '#ffffff', '#d8bc58']].forEach(([H, h, d], i) => { const c = new PxCanvas(9, 13); c.map(i % 2 ? ['..h.h.h..', '..hHhHd..', '..HHHHd..', '..HHHdd..', '...HHd...', '....g....', '....g.l..', '..l.gl...', '..llg....', '...lg....'] : ['...h.h...', '..hHhHh..', '..HHHHd..', '..HHHHd..', '...HHd...', '....g....', '..l.g....', '..lggl...', '...lgl...', '....g....'], { H: pxHex(H), h: pxHex(h), d: pxHex(d), g: pxHex('#3f8a3a'), l: pxHex('#5cb04a') }, 0, 2); add('bl_tulp_' + i, c, 4, 11); });
  // big billowing puffs: light grey, so that any colour can be laid over them
  const R = artRamp('#5f5a66 #857f89 #aaa5ac #cbc7ca #e6e3e2 #fbfaf6'), B = [[[36, 40, 21], [21, 34, 15], [51, 35, 16], [36, 22, 17], [28, 48, 14], [47, 49, 13]], [[34, 36, 22], [17, 42, 13], [54, 41, 14], [43, 21, 15], [25, 22, 14], [38, 51, 12]], [[40, 38, 21], [22, 40, 16], [55, 32, 13], [33, 22, 16], [50, 50, 12], [20, 26, 11]]];
  for (let v = 0; v < 3; v++) { const c = new PxCanvas(72, 66); artFoliage(c, B[v].map(b => [b[0], b[1], b[2], b[2] * 0.92, 0]), R, { field: artField(5.2, 4.6, 0.45, 101 + v), seed: v * 5 + 2, base: 2.6, kb: 2.5, kw: 0.7, kr: 0.8, rag: 0.16, hole: 0 }); add('bl_puff_' + v, c, 36, 36); }
  { const c = new PxCanvas(24, 46), S1 = artRamp('#20242c #3a414b #59626d #7f8993 #a9b2b8 #d6dcdc'); // the bomb, nose down
    c.ell(12, 27, 7, 15, (x, y, u) => S1[clamp(Math.round(3.1 - u * 2.3 - (y > 36 ? 0.8 : 0)), 0, 5)]); c.rect(5, 20, 14, 2, pxHex('#d8433b')); c.rect(6, 20, 4, 2, pxHex('#f0785a')); c.poly([[12, 14], [4, 2], [4, 11], [9, 17]], S1[2]); c.poly([[12, 14], [20, 2], [20, 11], [15, 17]], S1[1]); c.rect(11, 1, 2, 14, S1[4]); c.rect(4, 2, 16, 2, S1[3]); c.outline(0.7, 0.5); add('bl_bomb', c, 12, 43); }
  { const c = new PxCanvas(64, 64); c.ell(32, 32, 31, 31, (x, y, u, v) => { const q = Math.sqrt(u * u + v * v); return q < 0.80 ? pxHex('#07050d') : q < 0.87 ? pxHex('#2a1440') : q < 0.94 ? pxHex(u + v < 0 ? '#ffe9c0' : '#ffb56a') : pxAlpha(pxHex('#b86bff'), 110); }); add('bl_void', c, 32, 32); }
  { const c = new PxCanvas(20, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 20; x++) { const u = Math.abs(x + 0.5 - 10) / 10, w = (hash2(x, y >> 2) - 0.5) * 0.10; c.set(x, y, u + w < 0.26 ? 0xffffffff : u + w < 0.44 ? pxHex('#fff0b8') : u + w < 0.66 ? pxAlpha(pxHex('#ffb347'), 190) : pxAlpha(pxHex('#ff7a3a'), 84)); } add('bl_beam', c, 10, 63); }
  for (let v = 0; v < 2; v++) { const c = new PxCanvas(9, 7); c.map(v ? ['...y.....', '..yyy....', '.bBBBBb..', 'bBKBBBBbb', '..b..b...'] : ['.........', '..yyyy...', '.bBBBBb..', 'bBKBBBBbb', '.b..b....'], { b: pxHex('#4d5a22'), B: pxHex('#8a9a35'), y: pxHex('#d9d08a'), K: pxHex('#20160e') }, 0, 1); add('bl_bug_' + v, c, 4, 3); }
}
