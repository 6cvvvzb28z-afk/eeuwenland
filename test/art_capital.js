// node test/art_capital.js <out.png> [zoom] [night] : the great temple and castle of every people beside a normal house and people
const A = require('./art_scene'), { L, at, add, ground, flush, S } = A; const [, , out = 'art_capital.png', zoom = 1, night] = process.argv;
const RH = 216, im = L.image(14 * 32, 5 * RH); ground(im, (x, y) => (y % RH) > 196 ? 16 : 8); const lit = [];
for (let r = 0; r < 5; r++) { const y = r * RH + 200; for (const [n, x] of [[`b_temple_${r}_2`, 84], [`b_hall_${r}_2`, 240], [`b_house_${r}_4`, 366], [`b_house_${r}_1`, 420]]) { add(n, x, y - 4); if (night) lit.push([n + '_w', x, y - 4]); } for (let i = 0; i < 6; i++) add(`p_${r}_${i & 1 ? 'f' : 'm'}_w${i & 3}`, 26 + i * 74, y + 8 + i % 3 * 2, { k: i % 3 }); }
flush(im); if (night) { for (let i = 0; i < im.d.length; i += 4) { im.d[i] *= 0.34; im.d[i + 1] *= 0.38; im.d[i + 2] *= 0.62; } for (const [n, x, y] of lit) if (at.R[n]) { const s = S(n); L.put(im, s, x - s.ax, y - s.ay); } }
L.writePNG(require('path').join(L.ROOT, 'shots', out), +zoom > 1 ? L.zoom(im, +zoom) : im);
