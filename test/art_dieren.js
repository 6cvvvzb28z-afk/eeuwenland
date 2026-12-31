// node test/art_dieren.js [out.png] [zoom] : all animals per region on their own ground, with a human for scale. Missing ones are skipped.
const A = require('./art_scene'), { L, at, gr, S } = A; const [, , out = 'art_dieren.png', zoom = 3] = process.argv;
const B = k => [`a_${k}_sit`, `a_${k}_fly_0`, `a_${k}_fly_1`], Wb = k => [`a_${k}_swim`, `a_${k}_fly_0`, `a_${k}_fly_3`], q = (k, ...p) => (p.length ? p : ['w0']).map(f => `a_${k}_${f}`);
const REG = [
  ['bos', 8, [...q('hert'), ...q('hinde', 'g0'), ...q('hertkalf'), ...q('zwijn'), ...q('frisling'), ...q('wolf', 'w1'), ...q('beer'), ...q('vos', 'w0', 'z0'), ...q('eekhoorn', 'w0', 'g0'), ...B('uil')]],
  ['grasland', 6, [...q('paard', 'w0', 'g0'), ...q('koe'), ...q('schaap'), ...q('haas', 'w0', 'w1'), ...q('konijn')]],
  ['toendra en sneeuw', 13, [...q('mammoet', 'w0'), ...q('rendier', 'w0', 'g0'), ...q('poolvos')], 14, [...q('ijsbeer', 'w0'), ...B('sneeuwuil')]],
  ['bergen', 15, [...q('geit', 'w0', 'g0'), ...B('arend')]],
  ['savanne', 10, [...q('olifant'), ...q('leeuw'), ...q('leeuwin', 'z0'), ...q('zebra'), ...q('antilope', 'w0', 'g0'), ...B('gier')]],
  ['woestijn', 11, [...q('kameel', 'w0', 'z0'), ...q('slang', 'w0', 'w1', 'z0')]],
  ['oerwoud', 9, [...q('tijger', 'w0', 'z0'), ...q('aap', 'w0', 'g0'), ...B('papegaai')]],
  ['moeras, rivier en meer', 12, [...q('krokodil', 'w0'), ...B('reiger'), ...q('bever', 'w0', 'g0'), 'a_eend_sit'], 4, [...Wb('eend'), ...Wb('zwaan')]],
  ['kust en zee', 5, [...q('zeehond', 'w0', 'z0'), ...B('meeuw')], 1, ['a_meeuw_swim', ...q('vis', 'w0'), ...q('haai', 'w0'), ...q('walvis', 'w1', 'w3')]],
  ['bij de mensen', 7, ['nest_ooievaar', ...B('ooievaar'), ...B('kraai'), ...B('zwaluw'), ...q('hond', 'w0', 'z0')]],
  ['vee', 6, [...q('tamkoe', 'w0', 'g0'), ...q('kalf'), ...q('tampaard'), ...q('veulen'), 'cart_2', ...q('schaap'), ...q('kaalschaap', 'z0'), ...q('lam'), ...q('varken', 'w0', 'g0'), ...q('big'), ...q('tamgeit'), ...q('geitje'), ...q('kip', 'w0', 'g0'), ...q('haan'), ...q('kuiken')]],
  ['vee van orks, elfen en kabouters', 6, [...q('tamwolf'), ...q('tamzwijn'), ...q('tamhert', 'w0', 'z0'), ...q('witkalf'), 'a_zwaan_sit', ...q('konijn', 'g0'), 'bijenkorf_0', 'hok_konijn', 'hok_kip']],
  ['de boerderij', 7, ['b_stal_0_0', 'b_stal_2_0', 'b_stal_3_0', 'b_stal_4_0', 'b_stal_1_0', 'hooiberg_0', 'drinkbak_0', 'melkbus_0', 'ploeg_0', 'fence_gate', 'fence_c']],
];
const W = 660, rows = []; let H = 0;
for (const [name, l0, a, l1, b] of REG) { const parts = [[l0, a], [l1, b || []]].map(([l, n]) => [l, n.filter(k => at.R[k]).map(k => S(k))]); const all = parts[0][1].concat(parts[1][1]); if (!all.length) continue; const h = Math.max(46, ...all.map(s => s.h + 14)); rows.push({ name, parts, h, y: H }); H += h; }
const im = L.image(W, H), Z = gr.size;
for (const r of rows) { let x = 40; const fit = n => n.reduce((a, s) => a + s.w + 8, 0), w0 = fit(r.parts[0][1]), w1 = fit(r.parts[1][1]), split = w1 ? Math.max(40 + w0 + 6, W - w1 - 16) : W;
  for (let y = r.y; y < r.y + r.h; y++) for (let X = 0; X < W; X++) { const l = X < split + Math.round(Math.sin(y * 0.4) * 2) ? r.parts[0][0] : r.parts[1][0], p = (l * Z * Z + (y % Z) * Z + X % Z) * 4, t = (y * W + X) * 4; im.d[t] = gr.px[p]; im.d[t + 1] = gr.px[p + 1]; im.d[t + 2] = gr.px[p + 2]; }
  const man = S('p_0_m_a0'), yb = r.y + r.h - 6; L.put(im, man, 14 - man.ax, yb - man.ay);
  r.parts.forEach(([l, list], pi) => { if (pi) x = split + 10; for (const s of list) { if (x + s.w > W - 2) break; const fly = s.ay < s.h - 3 && s.h > 12 && false; L.put(im, s, x, yb - s.h + (s.h - 1 - s.ay > 6 ? 0 : s.h - 1 - s.ay) - (s.h - 1 - s.ay > 6 ? 8 : 0)); x += s.w + 8; } }); }
const big = L.zoom(im, +zoom); for (const r of rows) { const t = r.name, x = 8, y = r.y * zoom + 6; for (let j = -2; j < 17; j++) for (let i = -3; i < t.length * 12 + 3; i++) { const p = ((y + j) * big.w + x + i) * 4; big.d[p] = big.d[p] * 0.35 + 250 * 0.65; big.d[p + 1] = big.d[p + 1] * 0.35 + 244 * 0.65; big.d[p + 2] = big.d[p + 2] * 0.35 + 226 * 0.65; } L.text(big, t, x, y, [40, 30, 50], 3); }
L.writePNG(require('path').join(L.ROOT, 'shots', out), big); console.log(rows.length, 'regions', big.w + 'x' + big.h);
