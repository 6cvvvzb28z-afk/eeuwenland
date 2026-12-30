// node test/art_people.js <race digits> <out> <scale> [k] : all poses of people in rows
const L = require('./art_lib'), path = require('path'); const E = L.load(), at = E('buildAtlas()'); const [, , races = '0', out = 'art_people.png', sc = 6, kk = -1] = process.argv;
const poses = ['a0', 'w0', 'w1', 'w2', 'w3', 'k0', 'k1', 's0', 'r0', 'd0', 'z0'], rows = []; for (const r of races) { rows.push([`p_${r}_m`, poses], [`p_${r}_f`, poses]); if (at.R[`c_${r}_a0`]) rows.push([`c_${r}`, ['a0', 'w0', 'w1', 'w2', 'w3', 's0', 'd0', 'z0']]); }
const S = +sc, cw = 26, ch = 36, im = L.image(cw * 11 * S + 60, rows.length * ch * S + 10, '#6da644');
rows.forEach(([n, ps], y) => { L.text(im, n, 4, y * ch * S + 6, [20, 30, 20], 2); let x = 0; for (const p of ps) { const s = L.cut(at, `${n}_${p}`, kk >= 0 ? +kk : y % 3); const w = p === 'z0' ? cw * 1.2 : cw; L.put(im, s, Math.round((x + w / 2 - s.ax) * S) + 20, Math.round((y * ch + 32 - s.ay) * S), S); L.put(im, s, Math.round((x + w - 5) * S) - 10, Math.round((y * ch + 8) * S - 20), 1); x += w; } });
L.writePNG(path.join(L.ROOT, 'shots', out), im);
