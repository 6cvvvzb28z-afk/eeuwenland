// node test/art_square.js <out.png> [zoom] : a square in the capital of every people, everything together
const A = require('./art_scene'), { L, add, ground, flush, n2 } = A; const [, , out = 'art_square.png', zoom = 2] = process.argv;
const RH = 320, im = L.image(17 * 32, 5 * RH);
/* own cobbles, because the game paints its roads in the shader */
ground(im, (x, y) => (y % RH) > 150 && (y % RH) < 292 ? 12 : 8); const PAL = [['#8d8478', '#a39a8a', '#6f675f'], ['#a9b08a', '#bcc29c', '#8a9470'], ['#7f8796', '#98a1ad', '#646b7a'], ['#7a5c44', '#8d6c50', '#614735'], ['#a58a66', '#bba07a', '#866d4e']], hx = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16));
for (let y = 0; y < im.h; y++) { const v = y % RH, r = Math.floor(y / RH); if (v < 151 || v > 291) continue; for (let x = 0; x < im.w; x++) { const row = Math.floor(v / 6), X = x + (row & 1 ? 4 : 0), c = Math.floor(X / 8), e = X % 8 === 7 || v % 6 === 5, h = n2(c * 3 + 1, row * 7 + r), q = hx(PAL[r][e ? 2 : h > 0.7 ? 1 : 0]), t = (y * im.w + x) * 4; for (let k = 0; k < 3; k++) im.d[t + k] = q[k] + (e ? 0 : (h - 0.5) * 8); } }
for (let r = 0; r < 5; r++) {
  const b = r * RH, H = [66, 84, 72, 82, 78][r]; add(`b_temple_${r}_2`, 84, b + 168); let x = 84 + 68 + H / 2 + 4; for (const n of [`b_house_${r}_4`, `b_house_${r}_5`, `b_house_${r}_4_b`, `b_house_${r}_5_b`, `b_house_${r}_4`]) { if (x < im.w + 30) add(n, x, b + 160); x += H; }
  add('square_' + r, 300, b + 250); for (const [n, X, Y] of [[`stall_${r}_0`, 200, 216], [`stall_${r}_1`, 240, 212], [`stall_${r}_1`, 392, 212], [`stall_${r}_0`, 432, 216], [`citylamp_${r}`, 176, 190], [`citylamp_${r}`, 500, 190], [`citylamp_${r}`, 230, 276], [`citylamp_${r}`, 372, 276], ['tub_0', 270, 268], ['tub_1', 332, 268], ['tub_2', 350, 180], ['tub_2', 476, 180], ['signpost_0', 520, 268], ['bench_0', 205, 262], ['bench_0', 404, 262], ['milestone_0', 24, 282]]) add(n, X, b + Y);
  for (let i = 0; i < 16; i++) { const f = i & 1 ? 'f' : 'm', k = i % 3; add(`p_${r}_${f}${i % 4 > 1 ? 'b' : ''}_${['w1', 'w2', 'a0', 'w3', 'd0', 'w0'][i % 6]}`, 30 + (i * 137) % 500, b + 186 + (i * 53) % 96, { k, flip: n2(i, r) < 0.5 }); } for (let i = 0; i < 4; i++) add(`c_${r}_w${i}`, 260 + i * 34, b + 284 - i % 2 * 8, { k: i % 3 });
}
flush(im); L.writePNG(require('path').join(L.ROOT, 'shots', out), +zoom > 1 ? L.zoom(im, +zoom) : im);
