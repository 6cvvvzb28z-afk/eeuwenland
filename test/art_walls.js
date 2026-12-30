// node test/art_walls.js <race> <out.png> [zoom] : a small walled town, to see that all wall pieces join
const A = require('./art_scene'), { L, add, ground, flush } = A; const [, , race = '0', out = 'art_walls.png', zoom = 2] = process.argv, r = race;
const im = L.image(14 * 32, 12 * 32); ground(im, (x, y) => (x > 192 && x < 256) || (y > 166 && y < 230) ? 16 : 8);
const T = (n, x, y, o) => add(n, x * 32 + 16, y * 32 + 32, o), x0 = 1, x1 = 12, y0 = 2, y1 = 9;
for (let x = x0 + 1; x < x1; x++) for (const y of [y0, y1]) if (x !== 6 && x !== 7) T(`wall_${r}_h`, x, y); for (let y = y0 + 1; y < y1; y++) for (const x of [x0, x1]) if (y !== 5 && y !== 6) T(`wall_${r}_v`, x, y);
for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) T(`wall_${r}_c`, x, y); for (const y of [y0, y1]) add(`gate_${r}_h`, 7 * 32, y * 32 + 32);
add(`gate_${r}_v_n`, x0 * 32 + 16, 5 * 32); add(`gate_${r}_v_s`, x0 * 32 + 16, 7 * 32); add(`gate_${r}_v_n`, x1 * 32 + 16, 5 * 32, { flip: 1 }); add(`gate_${r}_v_s`, x1 * 32 + 16, 7 * 32, { flip: 1 });
const P = (n, x, y, o) => add(n, x * 32, y * 32, o); P(`p_${r}_m_w1`, 6.6, 9.7); P(`p_${r}_f_w2`, 7.4, 11); P(`p_${r}_m_a0`, 6.5, 2.6); P(`p_${r}_f_a0`, 1.4, 5.7); P(`p_${r}_m_w0`, 2.6, 6.3); P(`p_${r}_m_w1`, 12.3, 5.6, { flip: 1 }); P(`p_${r}_f_a0`, 11, 6.4); P(`b_house_${r}_4`, 4, 6); P(`b_house_${r}_5`, 9.5, 5.6); P(`p_${r}_m_a0`, 3, 10.8); P(`b_house_${r}_4_b`, 4, 8.6); P(`b_house_${r}_2`, 9.6, 8.8);
flush(im); L.writePNG(require('path').join(L.ROOT, 'shots', out), +zoom > 1 ? L.zoom(im, +zoom) : im);
