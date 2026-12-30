// node test/art_street.js <out.png> [zoom] : a street with the city houses of every people
const A = require('./art_scene'), { L, add, ground, flush } = A; const [, , out = 'art_street.png', zoom = 2] = process.argv;
const RH = 150, im = L.image(22 * 32, 5 * RH); ground(im, (x, y) => { const v = y % RH; return v > 118 ? 16 : [8, 8, 8, 10, 8][Math.min(4, y / RH | 0)]; });
for (let r = 0; r < 5; r++) {
  const y = r * RH + 118; const H = [`b_house_${r}_4`, `b_house_${r}_4_b`, `b_house_${r}_5`, `b_house_${r}_4`, `b_house_${r}_5_b`, `b_house_${r}_3`, `b_house_${r}_4_b`, `b_house_${r}_2`], g = [0, 2.6, 0.2, 2, 2][r]; let x = 40;
  H.forEach((n, i) => { const w = [66, 88, 70, 84, 78][r]; if (x < 21 * 32) add(n, x, y - 2); x += w; }); for (let i = 0; i < 7; i++) add(`p_${r}_${i & 1 ? 'f' : 'm'}${i % 3 === 2 ? 'b' : ''}_${['w1', 'a0', 'w2', 'k0', 'w3', 's0', 'w0'][i]}`, 40 + i * 98 + (i * 37 % 29), y + 14 + (i * 13) % 14, { k: i % 3, flip: i % 2 });
}
flush(im); L.writePNG(require('path').join(L.ROOT, 'shots', out), +zoom > 1 ? L.zoom(im, +zoom) : im);
