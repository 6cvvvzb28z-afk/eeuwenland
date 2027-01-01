'use strict';
/* War at sea on the screen (skipper Sietske): fighters on deck, shields and a banner on every warship, and the way a fleet will take. The ships are drawn by 69_ships.js, everything that happens is in 37_vloot.js.
   Only Math.random here, never rnd. */

/* is this army on the water at the moment? Then its ships carry the banner, and 69_war.js draws none */
const ASHORE = { kade: 1, boord: 1, land: 1 }, onWater = a => !!a.sea && !ASHORE[a.sea.st] && (a.sea.st !== 'huis' || !!(S.pById.get(a.ppl[0]) || {}).inside);

/* people on a deck look the way they look on land (personSprites in 65_scene.js), only a little higher: this stands between them and the batch */
const _deck = { B: null, z: 0, n: 0, add(s, x, y, z, sc, rot, mode, flip, sway, alpha, c0, c1, c2, c3, clip, bias) { this.B.add(s, x, y, z + this.z, sc, rot, mode, flip, sway, alpha, c0, c1, c2, c3, clip, (bias || BIAS0) + this.n); } };
const _noBub = { add() { } };      /* in a battle nobody has a balloon above his head: everybody can see that they fight */
const DECKROW = [0, 3.4];      /* the back row stands this many pixels higher */
/* does everybody on this ship have his weapon in his hands? */
const fightNow = b => { const B = typeof seaBat === 'function' && seaBat(b.sb); return !!B && (B.ph === 1 || B.ph === 2); };
/* q = the pictures of the ship with her places (shipPics), x, y = where she lies, k = -1 when she looks to the left, c = the colours of her realm */
function deckCrew(b, q, B, F, s, now, sc, x, y, k, c) {
  const P = q.crew, a = P[0], z = P[P.length - 1], full = s > 9 ? 9 : 5, hz = u => u < 0.5 ? lerp(a[1], P[1][1], u * 2) : lerp(P[1][1], z[1], u * 2 - 1), L = [], h = b.hook ? boatOf(b.hook) : null; let gone = h && b.over || 0; for (let i = b.crew.length - 1; i >= 0 && L.length < full; i--) { const p = S.pById.get(b.crew[i]); if (!p) continue; if (gone && p.army) { gone--; continue; } L.push(p); }
  if (h && h.over) { let n = h.over; for (let i = h.crew.length - 1; i >= 0 && n > 0; i--) { const p = S.pById.get(h.crew[i]); if (p && p.army) { n--; L.push(p); } } }      /* the strongest have jumped over to the other deck */
  for (let row = 1; row >= 0; row--) for (let i = 0; i < L.length; i++) {
    if ((i & 1) !== row && L.length > 3 || L.length <= 3 && row) continue; const p = L[i], u = (i + 0.5) / L.length, px = lerp(a[0] - 4, z[0] + 5, u), pz = hz(u) + (L.length > 3 ? DECKROW[row] : 0), X = x + px * sc / 32 * k, Z = pz * sc / 32;
    if (s < 9) { const sp = sp2('p_' + RK[p.race] + (p.male ? '_m' : '_f') + (p.id & 1 ? 'b_' : '_'), 'a0'), C = lookOf(p); if (sp) B.add(sp, X, y, Z, sc * 0.96, 0, 1, k < 0, 0, 255, C.a, C.b, C.c, C.d, 0, BIAS0 + 2); continue; }
    const d = Object.create(p), U = p.army ? unitOf(p) : null; d.x = X; d.y = y - 0.02; d.dir = h && !b.crew.includes(p.id) ? h.dir : b.dir; d.path = null; d.trip = null; d.held = 0; d.g = ''; d.cn = d.bn = 0; d.act = p.army ? b.sb && fightNow(b) ? A.FIGHT : A.GUARD : A.SAIL; d.foe = 0; d.bt = null; if (!p.army || U && U.mount) d.u = ''; _deck.B = B; _deck.z = Z; _deck.n = 2 - row; personSprites(d, _deck, b.sb ? _noBub : F, now, s);
  }
  if (b.k !== 'oorlog' || s < 5) return;
  /* what makes her a warship: shields along the side and a banner at the stern */
  const sh = Spr.t_shield; if (sh && s > 8 && b.r !== RACE_ORC && !q.sh) for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4; B.add(sh, x + lerp(a[0] - 3, z[0] + 3, u) * sc / 32 * k, y, (hz(u) - 5.5) * sc / 32, sc * 0.92, 0, 1, 0, 0, 255, c[0], c[1], c[0], c[1], 0, BIAS0 + 6); }
  const R = S.rById.get(b.realm), v = Spr['banner_' + ((R && R.flag) || 0)]; const vp = q.vlag || [a[0] - 9, a[1] - 1]; if (v && !b.dry) B.add(v, x + vp[0] * sc / 32 * k, y, vp[1] * sc / 32, sc * 0.86, Math.sin(now * 1.7 + b.id) * 0.04, 1, k < 0, 0, 255, 0, 0, c[0], c[1], 0, BIAS0 + 3);
}

/* the way over the water, as a row of dots that walks towards the enemy */
function fleetDraw(B, FL, F, X0, X1, Y0, Y1, s, now) {
  const dot = Spr.fx_dot; if (!dot || s > 26) return; for (const a of S.armies) {
    const q = a.sea; if (!q || q.st !== 'vaart' && q.st !== 'boord' && q.st !== 'kade') continue; const c = shipColour(a.realm)[0], sc = 32 / s, st = clamp(26 / s, 1.4, 6), ph = (now * 1.2) % 1;
    for (let d = q.s + 2 + ph * st; d < q.len; d += st) { const [x, y] = wayPoint(q.w, d); if (x < X0 || x > X1 || y < Y0 || y > Y1) continue; FL.add(dot, x, y, 0, sc, 0, 3, 0, 0, 190, c, 0, 0, 0, 0, BIAS0); }
  }
}
