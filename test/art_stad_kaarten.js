// the maps for test/art_haven.js with STAD=1 or 2: dense towns
const E = module.exports = {};
E.rij = () => { const I = [], R = (y, L) => { let x = 0.5; for (const n of L) { const w = +n.replace(/^[ahp]/, '')[0]; I.push([`rij_0_${n}`, x + w / 2, y]); x += w; } }; R(3.6, ['1_0', '1_1', '1_2', '1_3', '1_4', '1_5', '2_0', '2_1', '2_2', '2_3', 'p1']); R(7.6, ['3_0', '3_1', 'h2_0', '1_2', '1_4', 'h2_1', '1_1', '1_3']); R(11.6, ['a1_0', 'a1_1', 'a1_2', 'a2_0', 'a2_1', 'a1_1', 'a1_0', 'a2_0', 'a1_2', 'a1_1']); I.push(['p_0_m_a0', 4, 4.3], ['p_0_f_a0', 9, 4.2, { k: 1 }]); const w = 16; return { m: 0, map: ['.', '.', '.', '=', '.', '.', '.', '=', '.', '.', '.', '.', '.'].map(c => c.repeat(w)), items: I }; };

/* a piece of a human town seen from far enough away to see its shape: 55 x 26 tiles, for a picture of 1748 x 804 at zoom 1.
   Streets first (gently bent lines), then rows of houses along them, then everything behind the houses. */
E.stad = () => {
  const W = 55, H = 26, I = [], F = [], rng = (() => { let a = 7; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; })(), pick = L => L[(rng() * L.length) | 0], put = (n, x, y, q) => I.push([n, x, y, q || {}]);
  /* the wall: only steps there are pieces for */
  const P = [[37, -6], [37, 9], [36, 11], [35, 13], [34, 14], [33, 15], [32, 16], [30, 17], [28, 18], [26, 19], [24, 20], [22, 21], [13, 21], [11, 20], [9, 19], [7, 18], [5, 17], [4, 16], [3, 15], [2, 14], [1, 12], [0, 10], [-1, 8], [-1, -6]];
  const inside = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  const seg = (x, y, a, b, c, d) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); }, line = (x, y, L) => { let m = 1e9; for (let i = 0; i + 1 < L.length; i++) m = Math.min(m, seg(x, y, ...L[i], ...L[i + 1])); return m; }, dist = (x, y) => line(x, y, P);
  /* the streets */
  const s1 = x => 4.5 + 0.75 * Math.sin((x - 5) / 5.6), s2 = x => 12.1 + 0.6 * Math.sin((x + 5) / 6), s3 = x => 18.5, S = f => { const L = []; for (let x = -2; x <= 38; x += 2) L.push([x, f(x)]); return L; };
  const main = [[17.5, 27], [17.5, 21], [17.6, 18.5], [17.2, 15]], roads = [[S(s1).map(([x, y]) => [x, y]), 0.75], [S(s2), 0.75], [main, 0.95], [[[11.2, -3], [11.4, 4.5], [11.3, 8], [11.5, 12]], 0.55], [[[24.5, 4.6], [24.5, 8], [24.6, 12.2]], 0.55], [[[25.6, -3], [25, 4.6]], 0.55]];
  const outer = [[[37, 5.1], [41, 5.1], [46, 6.2], [51, 5.8], [57, 7]]], map = [];
  for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const X = x + 0.5, Y = y + 0.5, d = dist(X, Y); if (inside(X, Y)) r += roads.some(([L, w]) => line(X, Y, L) < w) || (X > 12.6 && X < 23.6 && Y > 11 && Y < 15.6) ? '=' : '-'; else r += d > 1.4 && d < 3.7 ? '~' : line(X, Y, outer[0]) < 0.7 || line(X, Y, main) < 0.9 ? 'o' : '.'; } map.push(r); }
  const green = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.round(y0)); y < Math.round(y1); y++) for (let x = Math.max(0, Math.round(x0)); x < Math.round(x1); x++) if (map[y] && map[y][x] === '-') map[y] = map[y].slice(0, x) + '.' + map[y].slice(x + 1); };
  /* a row: list of pieces from x0, along y = f(x) + dy */
  const row = (x0, f, dy, L) => { let x = x0; for (const n of L) { const w = +n.replace(/^[ahpz]/, '')[0] || 2; put('rij_0_' + n, x + w / 2, f(x + w / 2) + dy); x += w; } return x; };
  const FR = -0.55, BK = 3.15;      // fronts stand just north of the street, backs begin south of it
  /* the row at the top of the picture, seen from behind */
  row(-1.2, () => 0.75, 0, ['a2_0', 'a1_1', 'a2_1', 'a1_0', 'a1_2', 'a2_0', 'a1_1', 'a2_1']); row(12, () => 0.75, 0, ['a1_2', 'a2_1', 'a1_0', 'a2_0', 'a1_1', 'a2_1', 'a1_2', 'a2_0', 'a1_1']); row(26.2, () => 0.75, 0, ['a1_0', 'a2_1', 'a1_1', 'a2_0', 'a1_2', 'a2_1', 'a1_1']);
  /* fronts on the north side of the first street */
  row(-0.2, s1, FR, ['2_0', '1_1', '1_3', '3_0', '1_4', '1_5', 'h2_0']); row(12, s1, FR, ['h2_1', '1_1', '2_2', '1_0', '1_3', '2_3', '1_5', 'h2_0']); row(25.8, s1, FR, ['1_4', '3_1', '1_0', '2_1', '1_1', '2_0']);
  /* backs on its south side; the ends of the blocks are closed by houses along the side streets */
  row(-0.2, s1, BK, ['a1_2', 'a2_0', 'a1_1', 'a2_1', 'a1_0', 'a1_1', 'a1_2']); row(14, s1, BK, ['a2_0', 'a1_1', 'a2_1', 'a1_0', 'a1_2', 'a1_1']); row(27.2, s1, BK, ['a1_1', 'a2_1', 'a1_0', 'a2_0', 'a1_2', 'a1_0', 'a1_1']);
  for (const [n, x, f] of [['zo_0', 9.8, s1], ['zw_1', 13, s1], ['zo_2', 22.8, s1], ['zw_3', 26.2, s1]]) put('rij_0_' + n, x, f(x) + BK); for (const [n, x, y] of [['zo_3', 9.8, 9.75], ['zw_2', 13, 9.7], ['zo_1', 22.8, 9.75], ['zw_0', 26.2, 9.8]]) put('rij_0_' + n, x, y);
  /* fronts on the north side of the second street, with the church and the town hall on the market */
  row(0.8, s2, FR, ['1_5', '2_1', 'p1', '1_2', '2_2', '1_0', 'h2_0']); row(12, () => 11.7, 0, ['h2_1']); put('b_temple_0_2', 16.6, 11.6); row(19.2, () => 11.7, 0, ['3_1', '1_3']); row(25.2, s2, FR, ['h2_1', '1_1', '2_3', '1_5', '2_0', '1_1', '1_4']);
  /* backs on its south side, left and right of the market */
  row(4.1, s2, BK, ['a1_1', 'a2_0', 'a1_2', 'a2_1', 'a1_0', 'a1_1']); row(24, s2, BK, ['a1_2', 'a1_1', 'a2_0', 'a1_0', 'a1_2', 'a1_1']);
  row(7.8, s3, FR, ['1_4', '2_3', '1_0', '2_1', '1_1', 'h2_0']); row(18.7, s3, FR, ['h2_1', '1_3', '1_4', '2_0', '1_5']);
  /* the market */
  put('marktkruis_0', 18.2, 14.1); put('marktlinde_1', 21.8, 13.9); [['kraam_0_0', 14.2, 13.2], ['kraam_0_3', 15.8, 13.5], ['kraam_0_1', 13.6, 14.8], ['kraam_0_2', 15.6, 15.1], ['kraam_0_4', 20, 13.1], ['kraam_0_3', 20.6, 15.2], ['cart_2', 22.4, 15.1], ['barrel_0', 19.2, 15.3], ['crate_0', 19.6, 15.4], ['hof_put', 13, 13.5]].forEach(a => put(...a));
  /* the yards: gardens, fruit trees, washing, sheds */
  const yard = (x0, x1, y0, y1, L) => { green(x0, y0, x1, y1); L.forEach(([n, x, y, q]) => n.startsWith('tuin') || n.startsWith('a_') ? put(n, x, y, q) : put(n, x, y, q)); };
  yard(0, 9, 7.7, 9.3, [['hof_boom_0_1', 1, 8.9], ['tuin_0_1', 2.3, 8.9], ['tuin_1_0', 3.4, 8.9], ['hof_gemak', 4.4, 8.4], ['hof_was_1', 5.6, 8.8], ['hof_boom_2_0', 7.2, 8.9], ['hof_schuur_1', 8.2, 8.7]]);
  yard(14, 22, 7.6, 10.4, [['hof_boom_1_1', 14.6, 9.1], ['hof_boom_3_1', 19.6, 9.2], ['tuin_2_1', 20.6, 9.1], ['hof_mest', 21.4, 8.7], ['grave_0', 19, 10.1], ['grave_1', 18.9, 9.2]]);
  yard(28, 36, 7.8, 9.4, [['hof_schuur_0', 28.6, 8.7], ['hof_boom_0_0', 29.8, 9.1], ['tuin_1_1', 30.8, 9.1], ['tuin_0_1', 31.9, 9.1], ['hof_was_1', 33.2, 8.7], ['a_kip_w0', 34.2, 9], ['a_kip_g0', 34.6, 9.15], ['hof_boom_2_1', 35.2, 9.1]]);
  yard(4, 12, 15.1, 15.9, [['woodpile_0', 4.6, 15.8], ['hof_boom_3_1', 5.8, 15.9], ['hof_gemak', 7.2, 15.8], ['laundry_0', 8.6, 15.7], ['hof_boom_0_1', 10, 15.9]]); yard(24, 31, 15.1, 16.2, [['hof_boom_1_1', 24.8, 16.1], ['hof_schuur_0', 26, 16], ['tuin_0_0', 27.4, 16.2], ['hof_boom_2_1', 28.6, 16.2], ['hof_put', 25.4, 17.6]]);
  /* small things inside the wall */
  [['hof_boom_0_1', 36.2, 2.4], ['woodpile_0', 35.9, 6.7], ['hof_boom_3_1', 35.8, 11.6], ['hof_schuur_1', 34.2, 13], ['hof_boom_1_1', 31.6, 15.8], ['hof_schuur_0', 27, 18.2], ['hof_boom_2_1', 13.6, 19.9], ['hof_mest', 11.6, 19.7], ['cart_0', 15, 19.8], ['hof_boom_0_1', 20.6, 20], ['barrel_0', 19.6, 19.8], ['hof_boom_3_1', 1.4, 11.9]].forEach(a => put(...a));
  /* the wall itself; towers on the bends, gates in the south and the east */
  const dirs = { '2,1': 'a', '1,1': 'c', '1,2': 'e', '2,-1': 'b', '1,-1': 'd', '1,-2': 'f' };
  for (let i = 0; i + 1 < P.length; i++) { let [x, y] = P[i], [X, Y] = P[i + 1]; if (x === X) { for (let k = Math.min(y, Y); k < Math.max(y, Y); k++) if (!(x === 37 && (k === 4 || k === 5))) put('wall_0_v', x + (x > 9 ? 0 : 0), k + 1); continue; } if (y === Y) { for (let k = Math.min(x, X); k < Math.max(x, X); k++) if (k !== 17 && k !== 18) put('wall_0_h', k + 0.5, y + 0.31); continue; } if (X < x) [x, y, X, Y] = [X, Y, x, y]; const k = dirs[(X - x) + ',' + (Y - y)]; if (k) put('muur_0_' + k, x, y); else console.log('geen stuk voor', X - x, Y - y); }
  for (const [x, y, n] of [[37, 0], [37, 9], [35, 13], [32, 16], [28, 18], [22, 21], [13, 21], [9, 19], [5, 17], [2, 14], [0, 10]]) put(n || 'wall_0_c', x, y + 0.32); put('gate_0_h', 18, 21.32); put('poort_0_v_n', 37, 4.05); put('poort_0_v_s', 37, 6.1);
  /* bridges */
  F.push(['stadsbrug_v_1', 18, 23.6], ['stadsbrug_v_2', 18, 24.6]); put('ophaal_z', 18, 22.7); F.push(['ophaal_o', 38.5, 6.4], ['stadsbrug_h_1', 39.5, 6.35], ['stadsbrug_h_2', 40.5, 6.35]); put('stadsbrug_h_1_f', 39.5, 6.36); put('stadsbrug_h_2_f', 40.5, 6.36);
  /* outside: houses along the road, gardens, hedges, fields, a mill */
  [['b_inn_0_0', 43.4, 5.2], ['b_house_0_1', 46.2, 5.4], ['b_house_0_2_b', 49, 4.9], ['b_house_0_1_c', 51.6, 5], ['b_house_0_1_b', 54.2, 5.6], ['b_house_0_2', 44.4, 9.2], ['b_house_0_1_b', 47.4, 9.4], ['b_smith_0_0', 50.6, 9.2], ['b_house_0_1', 53.6, 9.8]].forEach(a => put(...a)); [['tuin_0_1', 44.8, 5], ['tuin_1_1', 47.6, 4.9], ['hof_boom_0_1', 47.6, 3.9], ['tuin_2_1', 50.3, 4.8], ['hof_boom_2_1', 45, 3.8], ['hof_was_1', 52.9, 4.7], ['tuin_0_1', 45.9, 9.2], ['tuin_1_0', 45.9, 10.2], ['hof_schuur_0', 48.9, 9], ['hof_boom_1_1', 52.1, 9.6], ['haystack_0', 54.4, 2.6]].forEach(a => put(...a));
  for (let x = 43; x < 47; x++) put('heg_h', x + 0.5, 10.9); F.push(['field_0_4', 49, 3], ['field_0_2', 51, 3], ['field_0_3', 44, 2.9], ['field_0_1', 46, 2.9], ['field_0_4', 52, 14.4], ['field_0_3', 54, 14.4], ['field_0_2', 52, 16.4], ['field_0_1', 54, 16.4], ['field_0_4', 40.6, 19.6], ['field_0_2', 42.6, 19.6]);
  put('b_mill_0_0', 47.6, 15); put('hooiberg_0', 45.2, 14.6); [['a_tamkoe_g0', 41.8, 13], ['a_tamkoe_w0', 43.6, 13.7], ['a_schaap_w0', 47, 19.4], ['a_schaap_g0', 48.4, 20], ['a_schaap_w1', 49, 19.2], ['a_paard_w0', 47.8, 6.7], ['cart_3', 45.4, 6.6]].forEach(a => put(...a)); for (let x = 41; x < 46; x++) put('fence_h', x + 0.5, 15.2); for (let x = 41; x < 46; x++) put('fence_h', x + 0.5, 11.7);
  [['b_house_0_1_b', 21.2, 25.6], ['b_house_0_2', 14.6, 25.9], ['tuin_0_1', 23, 25.6], ['hof_boom_0_1', 24.2, 25.8], ['b_house_0_1', 26.2, 25.8], ['tuin_1_1', 12.6, 25.8], ['b_house_0_1', 10.6, 25.9]].forEach(a => put(...a));
  for (const [n, x, y] of [['tree_eik_0_1', 53, 20.4], ['tree_berk_1_1', 50.9, 21.4], ['tree_eik_2_1', 54.4, 22.8], ['tree_berk_0_1', 36, 23.4], ['tree_eik_1_1', 33.2, 24.9], ['bush_0_0', 31.6, 23.6], ['bush_1_0', 39.6, 24.2], ['tree_eik_0_1', 44.2, 23.6], ['bush_0_0', 46.4, 22.6], ['tree_wilg_0_1', 42.2, 9.7], ['tree_wilg_1_1', 37.6, 18.4], ['tree_eik_1_1', 2, 22.4], ['tree_berk_2_1', 4.4, 24], ['bush_0_0', 1, 19.6], ['bush_1_0', 6.8, 24.8]]) put(n, x, y);
  /* people: on the market, in the streets, through the gates */
  const kind = () => pick(['m', 'f', 'm', 'f', 'mb', 'fb']) + '_' + pick(['a0', 'a0', 'w0', 'w2', 'w1', 'w3']), man = (x, y) => put('p_0_' + kind(), x, y, { k: (rng() * 5) | 0, f: rng() < 0.5 });
  for (let i = 0; i < 26; i++) man(12.8 + rng() * 10.6, 12 + rng() * 3.5); for (let i = 0; i < 26; i++) { const x = rng() * 36; man(x, s1(x) + (rng() - 0.35) * 0.9); } for (let i = 0; i < 20; i++) { const x = rng() * 36; man(x, s2(x) + (rng() - 0.35) * 0.9); } for (let i = 0; i < 12; i++) man(17 + rng() * 1.6, 15.5 + rng() * 9); for (let i = 0; i < 9; i++) man(38 + rng() * 15, 5.3 + rng() * 0.9); for (let i = 0; i < 8; i++) man(6 + rng() * 20, 18.6 + rng() * 0.8);
  return { m: 0, map, items: I, flat: F };
};

E.los = () => { const I = [], W = 30, map = Array.from({ length: 20 }, (_, y) => (y % 5 < 2 ? '-' : y > 16 ? '~' : '.').repeat(W)); let x = 1;
  ['rij_0_zo_0', 'rij_0_zo_1', 'rij_0_zo_2', 'rij_0_zo_3', 'rij_0_zw_0', 'rij_0_zw_1', 'rij_0_zw_2', 'rij_0_zw_3'].forEach((n, i) => { I.push([n, 2 + i * 3.4, 3.4], [n, 2 + i * 3.4, 5.4]); });
  ['hof_put', 'hof_was_0', 'hof_was_1', 'hof_schuur_0', 'hof_schuur_1', 'hof_gemak', 'hof_prieel', 'hof_mest'].forEach((n, i) => I.push([n, 1.6 + i * 2.1, 7.6])); for (let v = 0; v < 4; v++) for (let s = 0; s < 5; s++) I.push([`hof_boom_${v}_${s}`, 18.2 + s * 1.4 + (v & 1) * 6, 7.4 + (v >> 1) * 1.6]);
  for (let k = 0; k < 5; k++) I.push(['kraam_0_' + k, 1.4 + k * 1.9, 10.2]); I.push(['marktkruis_0', 11.6, 10.6]); for (let s = 0; s < 5; s++) I.push(['marktlinde_' + s, 14 + s * 2.4, 12.4]);
  for (let i = 0; i < 4; i++) I.push(['muurtje_' + (i === 2 ? 'p' : 'h'), 1.5 + i, 12.6]); I.push(['muurtje_v', 1.1, 13.6], ['muurtje_v', 1.1, 14.6], ['muurtje_v', 4.9, 13.6], ['muurtje_v', 4.9, 14.6]); for (let i = 0; i < 4; i++) I.push(['heg_h', 6.5 + i, 12.6]); I.push(['heg_v', 6.1, 13.6], ['heg_v', 6.1, 14.6], ['heg_c', 9.9, 14]);
  I.push(['poort_0_v_n', 12, 14.4], ['poort_0_v_s', 12, 16.4], ['toren_0', 15, 16], ['toren_2', 17, 16], ['stadsbrug_v_0', 20, 15.6], ['stadsbrug_v_1', 20, 16.6], ['stadsbrug_v_2', 20, 17.6], ['stadsbrug_h_0', 23, 17], ['stadsbrug_h_1', 24, 17], ['stadsbrug_h_2', 25, 17], ['stadsbrug_h_0_f', 23, 17], ['stadsbrug_h_1_f', 24, 17], ['stadsbrug_h_2_f', 25, 17], ['ophaal_z', 28, 15.4], ['ophaal_o', 27.5, 19], ['ophaal_w', 29, 19]);
  return { m: 0, map, items: I }; };
