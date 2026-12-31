// node test/art_oorlog.js [out.png] [zoom] : the weapons of the armies, alone and in the hand of the people who use them, and the war machines beside a soldier
const L = require('./art_lib'), path = require('path'), [, , out = 'art_oorlog.png', zoom = 4] = process.argv, E = L.load(), at = E('buildAtlas()'), gr = E('buildGround()');
const T = ['t_kruisboog', 't_lans', 't_knots', 't_slinger', 't_vork', 't_korf', 't_trom', 't_schild'], H = [['p_0_m_k1', 't_kruisboog'], ['p_0_mb_a0', 't_lans'], ['p_3_m_k0', 't_knots'], ['p_0_f_k1', 't_slinger'], ['p_0_m_w1', 't_vork'], ['p_4_m_k1', 't_korf'], ['p_3_mb_a0', 't_trom'], ['p_2_m_a0', 't_schild'], ['p_0_m_a0', 't_sword'], ['p_0_m_a0', 't_spear']];
const K = ['k_katapult', 'k_bombarde', 'k_boomreus', 'k_trol', 'k_malle'].filter(k => at.R[k + '_0']), W = 330, H1 = 46, H2 = 50, H3 = K.length ? 64 : 0, im = L.image(W, H1 + H2 + H3 * 2);
for (let y = 0; y < im.h; y++) for (let x = 0; x < W; x++) { const l = y < H1 ? 6 : y < H1 + H2 ? 7 : 6, p = (l * gr.size * gr.size + (y % gr.size) * gr.size + x % gr.size) * 4, t = (y * W + x) * 4; for (let k = 0; k < 3; k++) im.d[t + k] = gr.px[p + k]; im.d[t + 3] = 255; }
const put = (n, x, y, k = 0) => { const s = L.cut(at, n, k); if (!s) return null; L.put(im, s, x - s.ax, y - s.ay); return s; };
T.filter(n => at.R[n]).forEach((n, i) => { const q = at.R[n]; put(n, 22 + i * 40 - (q[2] >> 1) + q[4], 40 - q[3] + q[5]); });
H.filter(([, t]) => at.R[t]).forEach(([p, t], i) => { const x = 20 + i * 32, y = H1 + 44, q = at.R[p], m = at.M[p]; put(p, x, y, i % 3); if (m && m.hand) put(t, x + m.hand[0] - q[4], y + m.hand[1] - q[5]); });
K.forEach((k, i) => { for (let f = 0; f < 2; f++) { put(k + '_' + f, 34 + i * 62, H1 + H2 + 58 + f * H3); } put('p_' + [0, 2, 1, 3, 4][i] + '_m_a0', 60 + i * 62, H1 + H2 + 60, 1); });
L.writePNG(path.join(L.ROOT, 'shots', out), +zoom > 1 ? L.zoom(im, +zoom) : im); console.log(out, im.w * zoom, im.h * zoom, T.map(n => n + ' ' + JSON.stringify(at.R[n])).join(' '));
