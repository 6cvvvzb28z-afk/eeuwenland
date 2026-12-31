// the list of sprites the game was promised, used by art_check.js to see that none is missing
const pxHexX = 0;
function artNames() {
  const o = [], n = (s, w, h, col, ax, ay, meta) => o.push([s, w, h, col, ax === undefined ? w >> 1 : ax, ay === undefined ? h - 1 : ay, meta]);
  const cols = { eik: '#3f7a36', berk: '#7fae4a', den: '#2c5a3f', palm: '#4f9a45', woudreus: '#2f6a34', acacia: '#7f8f3c', wilg: '#6a8a45', cactus: '#4f8a4a' };
  for (const k in cols) for (let v = 0; v < 3; v++) for (let s = 0; s < 4; s++) n(`tree_${k}_${v}_${s}`, k === 'cactus' ? 22 : 44, k === 'cactus' ? 34 : 60, s === 2 && k !== 'den' ? '#c9702c' : s === 3 ? '#a9a3a8' : cols[k]);
  for (let s = 0; s < 4; s++) { n(`sapling_loof_${s}`, 14, 18, '#5c9a3f'); n(`sapling_naald_${s}`, 14, 18, '#2c5a3f'); }
  for (let i = 0; i < 2; i++) { n('stump_' + i, 16, 12, '#8d613b'); n('mush_' + i, 22, 24, i ? '#8d613b' : '#c8372f'); n('iron_' + i, 28, 22, '#9a5a42'); n('gold_' + i, 28, 22, '#d9b23c'); n('reed_' + i, 20, 24, '#7a8f4a'); n('reed_' + (i + 2), 20, 24, '#a48c5c'); for (let j = 0; j < 2; j++) n(`bush_${i}_${j}`, 26, 22, j ? '#9aa89a' : '#4a7a3a'); }
  for (let i = 0; i < 3; i++) { n('rock_' + i, 26, 20, '#8a8480'); n('grave_' + i, 14, 18, '#8a8f98'); n('ruin_' + i, 30, 24, '#7d736d'); }
  for (let i = 0; i < 4; i++) n('flower_' + i, 20, 14, ['#e86a8a', '#f2d06a', '#8a7ae0', '#f4f1ea'][i]);
  const ms = [[46, 32], [96, 78], [156, 132]]; for (let z = 0; z < 3; z++) for (let v = 0; v < 3; v++) for (let c = 0; c < 3; c++) n(`mount_${z}_${v}_${c}`, ms[z][0], ms[z][1], ['#837b73', '#dfe6ec', '#c98f5a'][c], ms[z][0] >> 1, ms[z][1] - 4);
  const rc = ['#a84632', '#7fae6a', '#6c8096', '#7a4a34', '#d8433b'], hh = [42, 54, 70, 86], bl = (s, w, h, c, m) => { n(s, w, h, c, w >> 1, h - 1, m); n(s + '_w', w, h, '', w >> 1, h - 1); };
  for (let r = 0; r < 5; r++) {
    for (let t = 0; t < 4; t++) { bl(`b_house_${r}_${t}`, 48 + t * 4, hh[t], rc[r], t ? { chim: [40, 4] } : {}); if (t === 1 || t === 2) bl(`b_house_${r}_${t}_b`, 48 + t * 4, hh[t], rc[r], { chim: [12, 4] }); }
    for (const [k, w, h] of [['store', 58, 58], ['fish', 58, 52], ['mine', 58, 50], ['smith', 58, 54], ['market', 90, 54], ['barracks', 90, 62], ['inn', 58, 66], ['school', 58, 62], ['mill', 48, 76], ['tower', 28, 78], ['port', 60, 62]]) bl(`b_${k}_${r}_0`, w, h, rc[r], { flag: [w >> 1, 2], hub: [w >> 1, 26], chim: [w - 12, 4] });
    bl(`b_temple_${r}_0`, 88, 90, rc[r], { flag: [44, 2] }); bl(`b_temple_${r}_1`, 92, 126, rc[r], { flag: [46, 2] }); bl(`b_hall_${r}_0`, 90, 88, rc[r], { flag: [45, 2], chim: [70, 10] }); bl(`b_hall_${r}_1`, 104, 124, rc[r], { flag: [52, 2] });
  }
  n('b_fire_0_0', 26, 16, '#7d736d'); n('b_well_0_0', 26, 32, '#8a8480'); n('b_statue_0_0', 22, 42, '#b0aca4'); n('b_shrine_0_0', 24, 34, '#b0aca4');
  for (let i = 0; i < 4; i++) n('mill_blades_' + i, 58, 58, '#efe2c0', 29, 29);
  for (const [k, w, h] of [['1x1', 32, 60], ['2x2', 64, 72], ['3x2', 96, 72], ['3x3', 96, 100]]) { n('scaffold_' + k, w, h, '#b08350'); n('site_' + k, w, k[2] * 32, '#9a7a54'); }
  for (let i = 0; i < 6; i++) n('field_' + i, 64, 64, ['#7a5230', '#7f6a34', '#6f9a3f', '#5a9a3a', '#dfb045', '#e6edf0'][i]);
  const sz = [[15, 26], [14, 29], [17, 21], [19, 28], [13, 21]], poses = ['a0', 'w0', 'w1', 'w2', 'w3', 'k0', 'k1', 's0', 'z0', 'd0', 'r0'];
  for (let r = 0; r < 5; r++) {
    for (const g of 'mf') for (const p of poses) { const [w, h] = p === 'z0' ? [sz[r][1], 10] : sz[r]; n(`p_${r}_${g}_${p}`, w, h, 'mat', w >> 1, h - 1, { head: [w >> 1, 0], hand: [w - 2, h >> 1] }); }
    for (const p of ['a0', 'w0', 'w1', 'w2', 'w3', 'z0', 'd0', 's0']) { let [w, h] = sz[r]; w = Math.round(w * 0.7); h = Math.round(h * 0.62); if (p === 'z0') [w, h] = [h, 7]; n(`c_${r}_${p}`, w, h, 'mat', w >> 1, h - 1, { head: [w >> 1, 0], hand: [w - 2, h >> 1] }); }
  }
  for (const [k, w, h, c] of [['crown', 11, 6, '#f2c23a'], ['helm', 11, 8, '#9aa6b2'], ['hood', 12, 10, '#6b5a7a'], ['straw', 15, 6, '#dfc069'], ['miner', 11, 6, '#c98147'], ['wreath', 11, 5, '#6fae4a']]) n('hat_' + k, w, h, c);
  for (const k of 'axe pick hammer hoe sickle sword spear bow rod staff lute book cane mug'.split(' ')) n('t_' + k, 8, 18, '#9a7a54', 4, 13); n('t_shield', 10, 12, 'mat', 5, 6);
  for (const k of 'wood stone food fish meat iron gold tools'.split(' ')) n('i_' + k, 12, 10, '#b08350');
  for (let i = 0; i < 4; i++) n('donkey_' + i, 34, 28, '#8a7f78'); for (let i = 0; i < 2; i++) { n('boat_fish_' + i, 36, 22, '#8d613b'); n('boat_trade_' + i, 44, 52, '#8d613b'); }
  for (const [k, w, h, c] of [['schaap', 24, 18, '#f0ead8'], ['konijn', 12, 11, '#a98a6a'], ['hert', 32, 34, '#a9713f'], ['hinde', 28, 26, '#b07f4c'], ['zwijn', 26, 18, '#5e4a42'], ['koe', 38, 28, '#8a5230'], ['wolf', 30, 20, '#7f8590'], ['beer', 38, 28, '#5e4030']]) for (const p of ['w0', 'w1', 'w2', 'w3', 'g0', 'z0']) n(`a_${k}_${p}`, w, p === 'z0' ? h * 0.6 | 0 : h, c);
  for (let i = 0; i < 4; i++) { n('draak_' + i, 170, 120, '#8f2f2f', 85, 60); n('fx_flame_' + i, 16, 26, '#f28a2c'); n('fx_twister_' + i, 70, 110, '#8a8f98'); }
  for (let i = 0; i < 3; i++) { n('fx_smoke_' + i, 16, 16, '#c9c9cf', 8, 8); n('fx_bolt_' + i, 60, 260, '#fff6c9'); n('fx_cloud_' + i, 150, 70, '#e9eef4', 75, 35); n('shadow_' + i, [16, 32, 64][i], [7, 13, 24][i], '#2b2145', [8, 16, 32][i], [3, 6, 12][i]); }
  n('fx_dot', 4, 4, '#ffffff', 2, 2); for (const [k, c] of [['spark', '#ffe28a'], ['heart', '#e8486a'], ['note', '#3a3f9f'], ['zzz', '#e9eef4'], ['coin', '#f2c23a'], ['star', '#ffe28a'], ['skull', '#ece8dc'], ['drop', '#5ab0e0'], ['leaf', '#6fae4a'], ['flake', '#ffffff'], ['arrow', '#f4f1ea']]) n('fx_' + k, 11, 11, c, 5, 5);
  n('fx_glow', 128, 128, '#ffffff', 64, 64); n('fx_ring', 44, 24, '#ffffff', 22, 12); n('fx_meteor', 60, 60, '#f28a2c', 14, 46);
  for (let i = 0; i < 2; i++) { n('bird_' + i, 11, 7, '#f4f1ea', 5, 3); n('bfly_' + i, 7, 6, '#f2a516', 3, 3); }
  for (const k of 'talk food sleep pray love fight build wood coin music sad idea sick crown'.split(' ')) n('bub_' + k, 18, 18, '#fbf3dc');
  for (let p = 0; p < 6; p++) { for (let f = 0; f < 2; f++) n(`flag_${p}_${f}`, 20, 30, 'mat', 1, 29); n('banner_' + p, 24, 44, 'mat'); }
  /* later wishes: houses for a city */
  for (let r = 0; r < 5; r++) for (const t of [4, 5]) { bl(`b_house_${r}_${t}`, 60, 100, rc[r]); bl(`b_house_${r}_${t}_b`, 60, 100, rc[r]); }
  /* city walls */
  for (let r = 0; r < 5; r++) { n(`wall_${r}_h`, 34, 50, rc[r]); n(`wall_${r}_v`, 22, 66, rc[r]); bl(`wall_${r}_c`, 36, 80, rc[r]); bl(`gate_${r}_h`, 88, 84, rc[r]); for (const p of ['', '_n', '_s']) bl(`gate_${r}_v${p}`, 40, 60, rc[r]); }
  /* the capital: cathedral and castle, 4 x 3 tiles */
  for (let r = 0; r < 5; r++) { bl(`b_temple_${r}_2`, 140, 180, rc[r], { flag: [70, 2] }); bl(`b_hall_${r}_2`, 140, 180, rc[r], { flag: [70, 2] }); bl(`temple_big_${r}`, 140, 180, rc[r]); bl(`castle_${r}`, 140, 180, rc[r]); }
  /* street furniture */
  n('signpost_0', 26, 32, '#a67851'); n('milestone_0', 12, 14, '#8a8480'); for (let v = 0; v < 3; v++) n('tub_' + v, 14, 14, '#5c9a3f');
  for (let r = 0; r < 5; r++) { for (let v = 0; v < 2; v++) bl(`stall_${r}_${v}`, 36, 36, rc[r]); bl('square_' + r, 60, 60, rc[r]); bl('citylamp_' + r, 20, 40, '#9aa6b2'); }
  n('yard_h', 34, 26, '#8a8480'); n('yard_v', 12, 50, '#8a8480'); for (const q of ['', '_l', '_r']) n('yard_c' + q, 14, 32, '#8a8480'); bl('yard_gate', 46, 44, '#8a8480');
  /* more animals. land: six poses; birds: on the wing, sitting, swimming */
  const land = 'vos poolvos paard tampaard zebra veulen geit tamgeit rendier ijsbeer antilope aap krokodil leeuw leeuwin tijger kameel tamkoe kalf varken hond kaalschaap lam mammoet olifant zeehond kip haan kuiken eekhoorn bever haas slang tamhert tamhinde tamwolf tamzwijn vis haai walvis'.split(' '), birds = 'eend ooievaar zwaan reiger meeuw kraai uil sneeuwuil arend gier papegaai zwaluw'.split(' ');
  for (const k of land) for (const p of ['w0', 'w1', 'w2', 'w3', 'g0', 'z0']) n(`a_${k}_${p}`, 30, 24, '#a67851');
  for (const k of birds) { for (let f = 0; f < 4; f++) n(`a_${k}_fly_${f}`, 24, 20, '#e9eef4', 12, 10); for (const p of ['sit', 'w0', 'w1', 'w2', 'w3', 'g0', 'z0']) n(`a_${k}_${p}`, 12, 12, '#e9eef4'); }
  for (const k of ['eend', 'zwaan', 'meeuw']) n(`a_${k}_swim`, 12, 10, '#e9eef4'); n('nest_ooievaar', 22, 26, '#836248'); n('nest_ooievaar_leeg', 22, 10, '#836248'); n('carcass_0', 12, 6, '#d8433b'); n('carcass_1', 22, 8, '#d8433b'); for (let i = 0; i < 4; i++) n('cart_' + i, 44, 26, '#a67851');
  for (let r = 0; r < 5; r++) bl(`b_stal_${r}_0`, 72, 62, rc[r]); for (const k of ['fence_c', 'fence_gate', 'hok_kip', 'hok_konijn', 'bijenkorf_0', 'drinkbak_0', 'melkbus_0', 'ploeg_0', 'hooiberg_0']) n(k, 24, 24, '#a67851'); for (let v = 0; v < 3; v++) n('fx_rain_' + v, 8, 20, '#e2f1fb', 2, 19); for (let v = 0; v < 4; v++) n('fx_snow_' + v, 7, 7, '#ffffff', 3, 3);
  /* the long winter and the long night */
  for (let v = 0; v < 3; v++) { n('ice_floe_' + v, 28, 16, '#e3f2fa'); n('fx_plume_' + v, 16, 30, '#ebf0f4'); } n('ice_crack_0', 30, 12, '#3f6f9a', 15, 6); n('ice_crack_1', 30, 12, '#3f6f9a', 15, 6); n('ice_hole_0', 22, 12, '#122c48');
  n('ice_hole_1', 40, 28, '#122c48'); n('ice_stool_0', 12, 8, '#8a5a34'); n('t_torch', 6, 14, '#8a5a34', 1, 11);
  for (const [k, w, h] of [['puinberg_0', 92, 56], ['puinberg_1', 60, 38], ['stapel_0', 66, 38], ['stapel_1', 70, 36], ['droogrek_0', 52, 33], ['zaagkuil_0', 66, 52], ['planken_0', 34, 22], ['visnet_0', 48, 32], ['sloep_0', 46, 24], ['sloep_1', 46, 22], ['mijnkar_0', 30, 26], ['kruidrek_0', 44, 33], ['dorsvloer_0', 128, 90]]) n(k, w, h, '#a67851');
  for (const m of [0, 1]) for (const p of [0, 1, 2]) { n(`brug_${m}_h_${p}`, 34, 44, '#a67851'); n(`brug_${m}_h_${p}_f`, 34, 14, '#a67851'); n(`brug_${m}_v_${p}`, 34, 34, '#a67851'); }
  for (let r = 0; r < 5; r++) { n(`b_house_${r}_1_c`, 62, 56, '#a67851'); n(`b_house_${r}_1_c_w`, 40, 20, '#ffd877'); }
  for (let r = 0; r < 5; r++) { n(`schip_${r}_a`, 60, 60, '#a67851'); for (const f of [0, 1]) { n(`schip_${r}_${f}`, 70, 34, '#a67851'); n(`schip_${r}_${f}_w`, 6, 6, '#ffd877'); n(`schip_${r}_z${f}`, 44, 40, '#803000'); n(`schip_${r}_golf_${f}`, 70, 10, '#f2fbff'); } }
  for (const k of ['leeg_0', 'sneeuw_0', '0_0', '0_1', '1_0', '1_1', '2_0', '2_1']) n('tuin_' + k, 30, 31, '#a67851'); for (let r = 0; r < 5; r++) { n(`boot_${r}_a`, 34, 26, '#a67851'); for (const f of [0, 1]) n(`boot_${r}_${f}`, 40, 16, '#a67851'); }
  for (const k of ['palm', 'woudreus', 'acacia', 'cactus']) for (let v = 0; v < 3; v++) n(`tree_${k}_${v}_4`, k === 'cactus' ? 22 : 44, k === 'cactus' ? 34 : 60, '#7d7256');
  for (let k = 0; k < 3; k++) n('steiger_' + k, 64, 40, '#a67851'); for (const r of [0, 1, 2, 3, 4]) { n(`w_${r}_0`, 200, 224, '#e8dfd1'); n(`w_${r}_0_w`, 180, 200, '#ffd877'); }
  n('prop_winter_0', 30, 19, '#e6f0f8'); n('prop_winter_1', 30, 19, '#e6f0f8'); n('fountain_ijs_0', 62, 60, '#e3f2fa');
  n('voerbak_0', 20, 10, '#e3c17a'); n('t_staf', 7, 23, '#a67851', 3, 14); for (const k of ['geitje', 'hertkalf', 'witkalf', 'big', 'frisling']) for (const p of ['w0', 'w1', 'w2', 'w3', 'g0', 'z0']) n('a_' + k + '_' + p, 18, 16, '#dc9a9e');
  for (let r = 1; r < 5; r++) { n('bench_' + r, 18, 10, '#a67851'); n('signpost_' + r, 26, 34, '#a67851'); for (let v = 0; v < 3; v++) n('tub_' + r + '_' + v, 13, v > 1 ? 30 : 13, '#7ab14f'); }
  for (const p of ['w0', 'w1', 'w2', 'w3', 'g0', 'z0']) { n('a_vorstgeest_' + p, 40, 42, '#5c9bc9'); n('a_vorstgeest_' + p + '_w', 40, 42, '#7fe9ff'); }
  return o;
}
module.exports = artNames;
