'use strict';
/* Ships on screen (skipper Sietske). Everything in S.boats (js/37_sea.js) is drawn here; shipsDraw is called once per frame by the scene (65_scene.js).
   Only Math.random here, never rnd.

   A ship is a stack of pictures at one place, all with the anchor in the middle of the waterline and the bow to the right (drawn by Saskia, 52_beings.js).
   r = the people: 0 human cog, 1 elven ship with a swan's neck, 2 dwarven paddle ship, 3 orc longship, 4 walnut shell of the gnomes; f = frame 0 or 1. From back to front:
     schip_<r>_a          mast and inside of the far side; M.crew = places for feet, M.load = the same a little higher for goods, M.chim = the chimney of the dwarves
     schip_<r>_z<f>       the sail, mode 1, in the two colours of the realm; not on the beach
     (people or goods)    the real people on board
     schip_<r>_<f>        near side; wheel and oars move while she sails. _w = her lamps
     schip_<r>_golf_<f>   foam, only while she sails; it does not roll along
   A warship (k 'oorlog') is built up in the same way from oorlog_<r>_..., with M.wapen = where her gun or her castle stands and M.vlag = where the banner goes, and oorlog_<r>_schild = shields along the side in the colours of the realm (56_vloot.js);
   without those pictures she looks like a trader.
   Should a picture be missing, boat_trade_<f> takes its place with a flag of the realm in the top. Fishing boats are boat_fish_<f> until every people has its own.

   Read of a boat: id, k ('visser' = fishing boat), r, realm, x, y, dir (-1 = to the left), go (1 = under way), dry (1 = pulled up on the beach),
   st ('vist' = the lines are out), crew [ids of people], load (what she carries, a key of RES), hid (1 = not to be seen or tapped). */

const _shipPic = new Map(), _shipCol = new Map();
/* the two older pictures: where people stand and where the top of the mast is, in pixels to the right of and above the anchor */
const SHIP_OLD = { fish: { crew: [[10, -3], [-12, -3]], top: [3, 24], flag: 0.5 }, trade: { crew: [[12, -3], [-11, -3], [0, -3]], top: [0, 50], flag: 0.85 } };

/* the pictures of the ship of one people, or null while the painter has not made her; points are turned into pixels to the right of and above the anchor */
function shipPics(r, k) {
  const war = k === 'oorlog' && Spr['oorlog_' + r + '_a'] ? 1 : 0, key = r + war * 10, c = _shipPic.get(key); if (c && c.at === Spr) return c.p;
  const n = (war ? 'oorlog_' : 'schip_') + r + '_', two = k => [Spr[n + k + '0'] || null, Spr[n + k + '1'] || Spr[n + k + '0'] || null], a = Spr[n + 'a'], h = two(''), M = SprM[n + 'a'] || {}; let p = null;
  if (a && h[0]) { const at = q => q ? [q[0] - a[4], a[5] - q[1]] : null; p = { a, h, z: two('z'), g: two('golf_'), w: [Spr[n + '0_w'] || null, Spr[n + '1_w'] || Spr[n + '0_w'] || null], crew: (M.crew || []).map(at), hold: (M.load || M.crew || []).map(at), chim: at(M.chim), sh: Spr[n + 'schild'] || null, vlag: at(M.vlag), wapen: at(M.wapen) }; }
  _shipPic.set(key, { at: Spr, p }); return p;
}
/* main and second colour of a realm, the way flags get them */
function shipColour(id) { const R = S.rById.get(id) || null, k = R ? R.color : -1; let c = _shipCol.get(k); if (!c) { const h = realmHex(R); _shipCol.set(k, c = [col(h), col(mixHex(h, '#ffffff', 0.72))]); } return c; }
/* seen from far away a ship is drawn larger than she is, so that the sails can be seen from the whole map */
const shipSize = (s, fish) => fish ? clamp(8.5 / s, 1, 3.2) : clamp(8 / s, 1, 5.2);

function shipOne(b, B, F, L, s, now, dt) {
  const fish = b.k === 'visser', q = fish ? null : shipPics(b.r, b.k), go = !!b.go && !b.dry, flip = b.dir < 0, k = flip ? -1 : 1;
  const f = go ? ((now * 2.5 + b.id * 0.7) | 0) & 1 : 0, fz = b.dry ? 0 : ((now * 1.25 + b.id * 0.37) | 0) & 1;       /* oars and wheel go faster than sail and foam */
  const O = fish ? SHIP_OLD.fish : SHIP_OLD.trade, old = q ? null : Spr[(fish ? 'boat_fish_' : 'boat_trade_') + fz]; if (!q && !old) return;
  const sc = shipSize(s, fish) * (q || fish ? 1 : 1.16) * (b.lijn || b.volg ? 1.18 + clamp((4 - s) / 4, 0, 1) * 0.9 : 1), x = b.x, y = b.y + (b.dry ? 0 : Math.sin(now * 1.6 + b.id) * 0.04), deep = b.sink ? clamp((S.time - b.sink) / 9, 0, 1) : 0, rot = b.dry ? 0.08 * k : Math.sin(now * 1.1 + b.id) * (S.weather.k === 'storm' ? 0.08 : 0.03) + (deep ? deep * 0.55 * k : b.hp < 60 ? (60 - b.hp) * 0.0014 * k : 0);      /* deep = how far she has gone down, 0..1 */
  const i = clamp(b.y | 0, 0, G.H - 1) * G.W + clamp(b.x | 0, 0, G.W - 1), snow = Bf.w > 0.05 ? roofSnow(i) << 8 : 0, c = shipColour(b.realm), px = pt => x + pt[0] * sc / 32 * k, pz = pt => pt[1] * sc / 32;
  const lay = (p, n, m, r) => { if (p) B.add(p, x, y, -deep * 2.1 * sc, sc, r, deep ? m | 16 : m, flip, 0, 255, m ? 0 : WHITE, 0, m ? c[0] : 0, m ? c[1] : 0, deep ? clamp((p[3] - p[5] + deep * 67) / p[3] * 255, 1, 255) | 0 : 0, BIAS0 + n | snow); };
  if (q) { lay(q.a, 0, 0, rot); if (!b.dry) lay(q.z[fz], 1, 1, rot); }
  /* the real people on board, and what lies on deck */
  if (deep) { /* everybody has jumped */ } else if (s > 6.5 && q && (b.k === 'oorlog' || b.vl || b.k === 'kolonist') && typeof deckCrew === 'function') deckCrew(b, q, B, F, s, now, sc, x, y, k, c);
  else if (s > 6.5) {
    const P = q ? q.crew : O.crew, D = q ? q.hold : O.crew, n0 = q ? 2 : -1, it = b.load ? Spr['i_' + b.load] || Spr.crate_0 : null, room = P.length - (it && P.length > 1 ? 1 : 0); let n = 0;
    for (const id of b.crew || []) {
      if (n >= room) break; const p = S.pById.get(id); if (!p) continue; const pt = P[n++], kid = !isAdult(p), row = b.r === RACE_ORC && go && !fish, pose = kid ? 'a0' : row ? (f ? 'k1' : 's0') : b.st === 'vist' ? 's0' : 'a0';
      const nm = kid ? 'c_' + RK[p.race] + '_' : 'p_' + RK[p.race] + (p.male ? '_m' : '_f') + (p.id & 1 ? 'b_' : '_'), z = sp2(nm, pose), C = lookOf(p), ps = sc * (kid ? 0.8 : 0.94 + hash2(p.id, 31) * 0.12); if (!z) continue;
      B.add(z, px(pt), y, pz(pt), ps, 0, 1, flip, 0, 255, C.a, C.b, C.c, C.d, 0, BIAS0 + n0);
      if (b.st === 'vist' && !kid && s > 10) { const M = SprM[nm + pose], rod = Spr.t_rod; if (M && M.hand && rod) B.add(rod, px(pt) + (M.hand[0] - z[4]) * ps / 32 * k, y, pz(pt) + (z[5] - M.hand[1]) * ps / 32, ps, (0.95 + Math.sin(now * 1.4 + p.id) * 0.05) * k, 0, flip, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + n0 + 1); }
    }
    if (it && D.length) { const pt = D[D.length - 1]; B.add(it, px(pt), y, pz(pt), sc, 0, 0, flip, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + n0); }
  }
  if (q) { lay(q.h[f], 4, 0, rot); if (q.sh) lay(q.sh, 5, 1, rot); if (go) lay(q.g[fz], 6, 0, 0); }
  else { lay(old, 0, 0, rot); const R = S.rById.get(b.realm), fl = Spr['flag_' + ((R && R.flag) || 0) + '_' + (((now * 3 + b.id) | 0) & 1)]; if (fl) B.add(fl, px(O.top), y, pz(O.top), sc * O.flag, 0, 1, flip, 0, 255, 0, 0, c[0], c[1], 0, BIAS0 + 2); }
  /* smoke from the chimney (a thick plume in the cold), spray at the bow, and her lamps in the dark */
  if (q && q.chim && go && s > 7 && Math.random() < dt * 1.6) { const v = (Math.random() * 3) | 0; part({ n: (Bf.w > 0.6 && Spr['fx_plume_' + v] ? 'fx_plume_' : 'fx_smoke_') + v, m: 0, x: px(q.chim), y, z: pz(q.chim), vz: 0.42, vx: -0.25 * k, d: rr(1.6, 3), s: 0.35, s1: 1, a: 0.5 }); }
  if (go && s > 9 && Math.random() < dt * 5) part({ n: 'fx_drop', m: 0, x: x + k * rr(0.7, 1), y: y + rr(-0.05, 0.1), z: 0.05, vx: -k * rr(0.1, 0.5), vz: rr(0.4, 1), g: 5, d: rr(0.25, 0.5), s: 0.5 });
  if (Lit.night > 0.1 && !b.dry && b.crew && b.crew.length) {
    const w = q && q.w[f]; if (w) F.add(w, x, y, 0, sc, rot, 2, flip, 0, clamp(Lit.night * 330, 0, 255) | 0, WHITE, 0, 0, 0, 0, BIAS0);
    if (L.length < 1500) L.push(x + (w ? w[2] / 2 - w[4] : 14) * sc / 32 * k, y - (w ? w[5] - w[3] / 2 : 18) * sc / 32 * 0.7, 2.8 * Math.min(2, sc), 0, 1, 0.68, 0.32, Lit.night * 0.24);
  }
}
function shipsDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt) {
  const A1 = S.boats; SHOW.ships = 0; if (!A1) return;
  for (const b of A1) { if (b.hid || b.x < X0 - 3 || b.x > X1 + 3 || b.y < Y0 - 1 || b.y > Y1 + 4 || (s < 2 && b.k === 'visser')) continue; SHOW.ships++; shipOne(b, B, F, L, s, now, dt); } if (typeof fleetDraw === 'function') fleetDraw(B, FL, F, X0, X1, Y0, Y1, s, now, dt); if (typeof seaDraw === 'function') seaDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt);
}
