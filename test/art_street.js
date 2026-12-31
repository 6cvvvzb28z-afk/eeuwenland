// node test/art_street.js <out.png> [zoom] : a street with the city houses of every people, with their own benches, tubs, lamps and signposts
const A = require('./art_scene'), { L, add, ground, flush } = A; const [, , out = 'art_street.png', zoom = 2] = process.argv;
const RH = 164, im = L.image(20 * 32, 5 * RH); ground(im, (x, y) => { const v = y % RH, r = Math.min(4, y / RH | 0); return v > 118 && v < 150 ? 16 : [7, 8, 15, 10, 6][r]; });
for (let r = 0; r < 5; r++) {
  const y = r * RH + 116, tub = v => r ? `tub_${r}_${v}` : 'tub_' + v, H = [`b_house_${r}_4`, `b_house_${r}_4_b`, `b_house_${r}_5`, `b_house_${r}_5_b`]; let x = 74; const w = [96, 128, 104, 128, 108][r], xs = H.map((n, i) => x + i * w);
  H.forEach((n, i) => add(n, xs[i], y - 2)); xs.forEach((q, i) => add(tub(i & 1), q - 24, y + 4)); add(tub(1), xs[3] + 26, y + 4);
  add('signpost_' + r, 26, y + 20); add('citylamp_' + r, xs[1] + w / 2 + 2, y + 8); add('bench_' + r, xs[0] + w / 2 + 8, y + 8); add(tub(2), xs[3] + 62, y + 10); add('bench_' + r, xs[2] + w / 2 + 6, y + 8);
  for (let i = 0; i < 6; i++) add(`p_${r}_${i & 1 ? 'f' : 'm'}${i % 3 === 2 ? 'b' : ''}_${['w1', 'a0', 'w2', 'w3', 's0', 'w0'][i]}`, 70 + i * 88 + (i * 37 % 29), y + 20 + (i * 13) % 12, { k: i % 3, flip: i % 2 });
}
flush(im); L.writePNG(require('path').join(L.ROOT, 'shots', out), +zoom > 1 ? L.zoom(im, +zoom) : im);
