// node test/art_scene.js <scene> <out.png> [zoom] : small composed scenes to judge the art together
const L = require('./art_lib'), path = require('path');
const [, , scene = 'forest', out = 'art_scene.png', zoom = 2, season = 1] = process.argv;
const E = L.load(), at = E('buildAtlas()'), gr = E('buildGround()'); const cache = new Map();
const S = (n, k = 0) => { const q = n + '#' + k; if (!cache.has(q)) cache.set(q, L.cut(at, n, k)); const s = cache.get(q); if (!s) throw new Error('no sprite ' + n); return s; };
let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function ground(im, f) { for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const l = f(x, y), Z = gr.size, p = (l * Z * Z + (y % Z) * Z + x % Z) * 4, t = (y * im.w + x) * 4; im.d[t] = gr.px[p]; im.d[t + 1] = gr.px[p + 1]; im.d[t + 2] = gr.px[p + 2]; } }
const items = []; const add = (n, x, y, o = {}) => items.push({ n, x, y, ...o });
function flush(im) { items.sort((a, b) => a.y - b.y); for (const i of items) { let s = S(i.n, i.k || 0); if (i.flip) s = L.flip(s); L.put(im, s, i.x - s.ax, i.y - s.ay - (i.up || 0), 1, i.alpha || 1); } items.length = 0; }
const n2 = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const scenes = {
  forest() { const im = L.image(640, 420); const K = [['eik', 'berk', 'eik'], ['den', 'den', 'berk'], ['woudreus', 'palm', 'woudreus'], ['wilg', 'wilg', 'wilg'], ['acacia', 'acacia', 'acacia']]; ground(im, (x, y) => [8, 8, 9, 12, 10][Math.min(4, x / 128 | 0)]);
    for (let y = 1; y < 15; y++) for (let x = 0; x < 20; x++) { const c = Math.min(4, x / 4 | 0); if (y > 9 && n2(x, y) < 0.55 || (c === 4 && n2(x, y) < 0.5)) continue; const k = K[c][n2(x + 9, y) * 3 | 0]; add(`tree_${k}_${n2(x, y + 5) * 3 | 0}_${season}`, x * 32 + 16 + (n2(x, y) - 0.5) * 14, y * 32 + (n2(y, x) - 0.5) * 12, { flip: n2(x + 3, y + 3) < 0.4 }); } flush(im); return im; },
};
module.exports = { scenes, add, flush, ground, S, L, E, at, gr, r, n2, season };
if (require.main === module) { require('fs').existsSync(path.join(__dirname, 'art_scenes2.js')) && require('./art_scenes2.js')(module.exports); const im = scenes[scene](); L.writePNG(path.join(L.ROOT, 'shots', out), +zoom > 1 ? L.zoom(im, +zoom) : im); }
