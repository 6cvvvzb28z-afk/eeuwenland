'use strict';
/* Animals on screen (boswachter Jelle): which picture belongs to which animal, birds in the air with their shadow, fish under water, nests on roofs,
   what a hunter leaves behind, the coop of a village, the horse before the cart.
   faunaOne draws one animal and is called from the animal loop of the scene; faunaDraw draws everything around them. Only Math.random here, never rnd. */

/* ---- which picture. This is the one place where a missing picture is replaced by one of about the same size ---- */
const FA_BACK = ['konijn', 'konijn', 'schaap', 'hert', 'koe', 'beer', 'beer'], FA_YOUNG = { lam: 1, kalf: 1, kuiken: 1, veulen: 1, big: 1, frisling: 1, geitje: 1, hertkalf: 1, witkalf: 1 };
/* coats: a colour that is laid over the picture (0xAABBGGRR) */
const FA_TINT = [0xffffffff, 0xffb4d0ee, 0xff90b2e0, 0xffa8acb6], FA_SOFT = [0xffffffff, 0xffdce6f6, 0xffc4d4ea, 0xffd0d2d8], FA_WILD = [0xffffffff, 0xffeef4ff, 0xffdfe8f6, 0xffe9e9ec], FA_TAM = { koe: FA_TINT, schaap: FA_TINT, geit: FA_TINT, paard: FA_TINT, kip: FA_TINT, konijn: FA_TINT, varken: FA_SOFT, hond: FA_SOFT, zwijn: FA_SOFT };
const _fa = new Map();
/* the picture of look kd (kind k) in frame f: its own, else that of the plain kind, else its standing frame, else an animal of the same size */
function faPic(kd, k, f) {
  let m = _fa.get(kd); if (!m) _fa.set(kd, m = {}); let q = m[f]; if (q !== undefined) return q; const s = SPEC[k], fly = f.charCodeAt(0) === 102;
  q = Spr['a_' + kd + '_' + f] || Spr['a_' + k + '_' + f] || (fly ? Spr['a_' + k + '_fly_0'] || Spr['bird_' + (f.endsWith('1') ? 1 : 0)] : null) || (f === 'sit' || f === 'swim' ? Spr['a_' + k + '_sit'] || Spr['a_' + k + '_w0'] : null) || Spr['a_' + kd + '_w0'] || Spr['a_' + k + '_w0'];
  if (!q && s) { const b = s.fly ? '' : FA_BACK[s.size]; q = (b && (Spr['a_' + b + '_' + f] || Spr['a_' + b + '_w0'])) || Spr.bird_0 || null; }
  return m[f] = q || null;
}
/* the look of this animal: the tame cow is spotted, the ram has horns, the young have their own picture where the painter made one */
function faKind(a, s, age) {
  const k = a.k, yg = age < s.adult * 0.6;
  if (a.own) { switch (k) { case 'koe': return yg ? 'kalf' : 'tamkoe'; case 'paard': return yg ? 'veulen' : 'tampaard'; case 'schaap': return yg ? 'lam' : CN === 1 ? 'kaalschaap' : 'schaap'; case 'kip': return yg ? 'kuiken' : a.male ? 'haan' : 'kip'; case 'hert': return yg ? 'witkalf' : a.male ? 'tamhert' : 'tamhinde'; case 'geit': return yg ? 'geitje' : 'tamgeit'; case 'wolf': return 'tamwolf'; case 'zwijn': return yg ? 'frisling' : 'tamzwijn'; case 'varken': return yg ? 'big' : 'varken'; } return k; }
  switch (k) { case 'hert': return yg ? 'hertkalf' : a.male ? 'hert' : 'hinde'; case 'zwijn': return yg ? 'frisling' : k; case 'geit': return yg ? 'geitje' : k; case 'varken': return yg ? 'big' : k; case 'leeuw': return a.male && !yg ? 'leeuw' : 'leeuwin'; case 'schaap': return yg ? 'lam' : 'schaap'; case 'kip': return yg ? 'kuiken' : a.male ? 'haan' : 'kip'; } return k;
}
/* for others: the picture of an animal in a frame ('w0' stands, 'g0' eats, 'z0' sleeps), and the name of its portrait */
function faunaSpr(a, f) { const s = SPEC[a.k]; return s ? faPic(faKind(a, s, (S.time - a.born) / YEAR), a.k, f) : null; }
function beastPic(a) { const s = SPEC[a.k]; if (!s) return 'a_schaap_w0'; if (a.k === 'draak') return 'draak_1'; const kd = faKind(a, s, (S.time - a.born) / YEAR), f = s.fly ? 'sit' : 'w0'; return Spr['a_' + kd + '_' + f] ? 'a_' + kd + '_' + f : Spr['a_' + a.k + '_' + f] ? 'a_' + a.k + '_' + f : 'a_' + a.k + '_w0'; }
/* a picture of any animal in the blue of the interface, made from its own drawing: four tones by how light each pixel is, measured within the animal itself */
const _bu = new Map(), BU_FRAME = { walvis: 'w1', zwaluw: 'fly_0', arend: 'fly_0', gier: 'fly_0', meeuw: 'fly_0', koe: 'w0' };
function beastURL(k, pal) {
  const s = SPEC[k], at = GL.atlas; if (!s || !at || !at.px) return ''; const P = typeof pal === 'string' ? ICON_PAL[pal] || ICON_PAL.blauw : pal || ICON_PAL.blauw, key = k + P['#'] + P['+']; let u = _bu.get(key); if (u) return u;
  const q = k === 'draak' ? at.R.draak_1 : at.R['a_' + k + '_' + (BU_FRAME[k] || (s.fly ? 'sit' : 'w0'))] || at.R['a_' + k + '_w0']; if (!q) return ''; const [x0, y0, w, h] = q, n = Math.max(w, h) + 2, c = document.createElement('canvas'); c.width = c.height = Math.max(n, 22); const g = c.getContext('2d'), ox = (c.width - w) >> 1, oy = c.height - h - 1, L = [], V = new Float32Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * at.W + x0 + x) * 4; if (at.px[i + 3] < 110) continue; const l = at.px[i] * 0.3 + at.px[i + 1] * 0.59 + at.px[i + 2] * 0.11; V[y * w + x] = l; L.push(l); }
  L.sort((a, b) => a - b); const lo = L[(L.length * 0.04) | 0] || 0, hi = Math.max(lo + 30, L[(L.length * 0.97) | 0] || 255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const l = V[y * w + x]; if (l < 0) continue; const t = (l - lo) / (hi - lo); g.fillStyle = P[t < 0.24 ? '#' : t < 0.56 ? '+' : t < 0.86 ? '-' : 'w']; g.fillRect(ox + x, oy + y, 1, 1); }
  u = c.toDataURL(); _bu.set(key, u); return u;
}
const faAtNest = a => a.k === 'ooievaar' && a.act !== 4 && a.z > 0.5 && dist2(a.x, a.y, a.hx, a.hy) < 0.7;

/* ---- one animal ---- */
function faunaOne(a, B, FL, F, s, now, asc) {
  const k = a._s || SPEC[a.k]; if (!k || a.st === 3) return; const age = (S.time - a.born) / YEAR, kd = faKind(a, k, age), flip = a.dir < 0, x = a.x, y = a.y; let sc = asc; if (!FA_YOUNG[kd] && age < k.adult) sc *= 0.5 + 0.5 * age / k.adult;
  if (k.ghost) {       // a frost spirit floats a little above the snow, glows by itself and lights up the ground around it; when it melts it fades away
    const gone = a.st === 7, f = gone ? 'z0' : a.act === 3 ? 'g0' : 'w' + ((now * (a.tx >= 0 ? 4 : 1.7) + a.id) & 3), q = Spr['a_vorstgeest_' + f], w = Spr['a_vorstgeest_' + f + '_w'], al = gone ? clamp((a.w - S.time) / 2.2, 0, 1) * 235 | 0 : 235, z = gone ? 0 : 0.08 + Math.sin(now * 1.6 + a.id) * 0.06; if (!q) return;
    B.add(q, x, y, z, asc, 0, 0, flip, 0, al, WHITE, 0, 0, 0, 0, BIAS0); if (w) F.add(w, x, y, z, asc, 0, 2, flip, 0, al, WHITE, 0, 0, 0, 0, BIAS0); if (Bf.lights.length < 1500) Bf.lights.push(x, y - 0.75, a.foe ? 3 : 2.3, 0, 0.36, 0.78, 1, (a.foe ? 0.19 : 0.115) * al / 235);
    if (s > 12 && !App.paused && Math.random() < (a.foe ? 0.3 : 0.09)) part({ n: 'fx_flake', m: 0, x: x + rr(-0.7, 0.7), y: y + rr(-0.1, 0.1), z: rr(0.1, 1.4), vx: rr(-0.3, 0.3), vz: rr(-0.25, 0.1), d: rr(0.8, 1.8), s: rr(0.5, 0.9), a: 0.8 }); return;
  }
  if (k.sea) {       // in the water: no shadow, and nothing to see under the ice
    const i = (y | 0) * G.W + (x | 0); if (typeof iceAt === 'function' && i >= 0 && i < G.N && iceAt(i)) return; let f;
    if (a.k === 'walvis') { const p = (now * 0.11 + a.id * 0.37) % 1; if (p > 0.62) return; f = p < 0.3 ? 'w0' : p < 0.4 ? 'w1' : p < 0.52 ? 'w2' : 'w3'; } else f = 'w' + ((now * (a.k === 'vis' ? 2.2 : 3) + a.id) & 3);
    const q = faPic(kd, a.k, f); if (q) FL.add(q, x, y + 0.2, 0, sc, 0, 0, flip, 0, a.k === 'vis' ? 200 : 240, WHITE, 0, 0, 0, 0, BIAS0); return;
  }
  if (k.fly) {
    if (a.act === 4) {       // on the wing: at its height, the shadow on the ground below
      let z = birdZ(a), wob = 0; const soar = k.alt > 2.5 && z >= k.alt * 0.9 && !a.foeA, ph = now * (k.size >= 2 ? 5 : 9) + a.id * 1.7, q = faPic(kd, a.k, 'fly_' + (soar && ph % 9 > 2.4 ? 0 : (ph | 0) & 3)); if (!q) return;
      if (k.town === 2) { wob = Math.sin(now * 4.3 + a.id) * 0.5; z += Math.sin(now * 3.1 + a.id * 2) * 0.25; }       // swallows dart about
      const sh = Spr.shadow_0; if (sh && s > 5) FL.add(sh, x + wob, y + 0.06, 0, Math.max(0.5, q[2] / 18) * sc, 0, 0, 0, 0, clamp(150 - z * 24, 46, 150) | 0, WHITE, 0, 0, 0, 0, BIAS0);
      F.add(q, x + wob, y, z, sc * (s < 9 ? 1.25 : 1), 0, 0, flip, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); return;
    }
    if (faAtNest(a)) return;       // drawn with its nest
    const up = a.z > 0.5, q = faPic(kd, a.k, a.act === 6 ? 'swim' : a.act === 2 ? 'z0' : a.act === 3 && !up ? 'g0' : 'sit'); if (!q) return;
    if (up) F.add(q, x, y, a.z, sc, 0, 0, flip, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); else B.add(q, x, y + (a.act === 6 ? Math.sin(now * 1.8 + a.id) * 0.03 : 0), 0, sc, 0, 0, flip, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); return;
  }
  let f = a.tx >= 0 ? 'w' + ((now * k.sp * (a.run ? 3.6 : 2.3) + a.id) & 3) : a.act === 2 ? 'z0' : a.act === 3 ? 'g0' : 'w0';
  if (k.amph && G.terr[(y | 0) * G.W + (x | 0)] <= T.LAKE) f = 'z0';       // floating
  const tint = a.own ? FA_TAM[a.k] ? FA_TAM[a.k][a.v & 3] : WHITE : FA_WILD[a.v & 3]; if (a.own) sc *= 0.87 + (a.q || 30) * 0.0027;       // well bred cattle is bigger, and its coat runs in the family
  const q = faPic(kd, a.k, f); if (!q) return; B.add(q, x, y, 0, sc, 0, 0, flip, 0, a.st === 8 ? clamp((a.w - S.time) / 1.5, 0, 1) * 255 | 0 : 255, tint, 0, 0, 0, 0, BIAS0);
  if (a.act === 2 && s > 20 && k.size > 2 && ((now * 0.5 + a.id) % 6) < 1.3) { const z = Spr.fx_zzz; if (z) F.add(z, x + 0.3, y, q[3] / 32 + 0.15 + ((now * 0.5 + a.id) % 6) * 0.15, 0.7, 0, 2, 0, 0, 190, WHITE, 0, 0, 0, 0, BIAS0); }
}

/* ---- everything around the animals ---- */
const FaN = { t: -9, s: null, nests: [] };
/* storks' nests: one for every pair, also while the storks are away for the winter */
function faNests(now) {
  if (FaN.s === S && Math.abs(now - FaN.t) < 1.5) return FaN.nests; FaN.s = S; FaN.t = now; const N = FaN.nests = [], by = new Map();
  for (const a of S.animals) if (a.k === 'ooievaar') { const id = a.g || a.id; let n = by.get(id); if (!n) { by.set(id, n = { x: a.hx, y: a.hy, b: [] }); N.push(n); } n.b.push(a); }
  for (const o of S.away || []) if (o.k === 'ooievaar' && !o.g) N.push({ x: o.hx, y: o.hy, b: [] });
  return N;
}
/* a free spot near the middle of a village for a coop, a hutch or the beehives */
function faSpots(t) {
  if (t._fs && t._fs.d === DN) return t._fs.a; const a = [], W = G.W, n = RING.upto(7);
  for (let k = RING.upto(2); k < n && a.length < 3; k++) { const x = t.x + RING.dx[k], y = t.y + RING.dy[k]; if (x < 2 || y < 2 || x > W - 3 || y > G.H - 3) continue; const j = y * W + x; if (hash2(j, t.id) > 0.16 || G.bld[j] || G.str[j] || G.road[j] || !G.cost[j] || G.cost[j] > 6 || G.bld[j + W] || G.bld[j - 1] || G.bld[j + 1] || G.road[j + W] || G.str[j + W] || j === t.pen || a.some(q => Math.abs(q % W - x) + Math.abs(((q / W) | 0) - y) < 3)) continue; a.push(j); }
  t._fs = { d: DN, a }; return a;
}
function faunaDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt) {
  if (S && s < 8 && S.acount && S.acount.vorstgeest > 0) { const q = Spr.fx_glow, k = clamp(7 / s, 0.8, 4.5), al = clamp((8 - s) * 90, 0, 200) | 0; if (q) for (const a of S.animals) if (a._s && a._s.ghost && a.x > X0 && a.x < X1 && a.y > Y0 && a.y < Y1) F.add(q, a.x, a.y - 0.5, 0, k * (0.9 + 0.1 * Math.sin(now * 2 + a.id)), 0, 2, 0, 0, a.st === 7 ? al >> 2 : al, 0xffffd98c, 0, 0, 0, 0, BIAS0); }       // from high up they are blue lights in the dark
  if (!S || s < 3.2) return; const W = G.W, add = (q, x, y, z, al, bias, flip) => { if (q) B.add(q, x, y, z || 0, 1, 0, 0, !!flip, 0, al || 255, WHITE, 0, 0, 0, 0, BIAS0 + (bias || 0)); };
  // what a hunter left
  if (S.carc && s > 5) for (const c of S.carc) { if (c.big === 2 || c.m <= 0 || c.x < X0 || c.x > X1 || c.y < Y0 || c.y > Y1) continue; add(Spr['carcass_' + (c.big ? 1 : 0)] || Spr.i_meat, c.x, c.y + 0.1); }
  // nests on the roofs
  if (s > 5) for (const n of faNests(now)) {
    if (n.x < X0 - 2 || n.x > X1 + 2 || n.y < Y0 - 3 || n.y > Y1 + 3) continue; const i = (n.y | 0) * W + (n.x | 0), b = G.bld[i] ? S.bById.get(G.bld[i]) : null, at = n.b.filter(faAtNest); let x = n.x, y = n.y, z = 0, bias = 0;
    if (b && b.prog >= 1) { const q = bSprite(b); if (!q) continue; const big = s < 6 ? lerp(1.75, 1, clamp((s - 1.6) / 4.4, 0, 1)) : 1, c = q.m && q.m.chim; x = b.x + b.w / 2 + (c ? (c[0] - q.s[4]) * big / 32 : 0); y = b.y + b.h - 0.04; z = (c ? (q.s[5] - c[1]) : q.s[3] * 0.8) * big / 32; bias = 5; }
    add(at.length ? Spr.nest_ooievaar || Spr.nest_ooievaar_leeg : Spr.nest_ooievaar_leeg, x, y, z, 255, bias); if (at.length > 1) add(faPic('ooievaar', 'ooievaar', 'sit'), x + 0.32, y, z + 0.08, 255, bias + 1, true); if (at.length && !Spr.nest_ooievaar) add(faPic('ooievaar', 'ooievaar', 'sit'), x, y, z + 0.08, 255, bias + 1);
  }
  // the coop, the hutch and the beehives of every village that keeps animals (barns and pens are drawn by the village, 67_village.js)
  if (s > 4.5) for (const t of S.towns) {
    if (!t.stock || t.x < X0 - 18 || t.x > X1 + 18 || t.y < Y0 - 18 || t.y > Y1 + 18) continue; const st = t.stock; let any = 0; for (const k in st) any += st[k]; if (!any) continue;
    if (s > 7) { const sp = faSpots(t); let n = 0; if (st.kip > 0 && sp[n] !== undefined && !farmsOf(t).length) { const j = sp[n++]; add(Spr.hok_kip, j % W + 0.5, ((j / W) | 0) + 0.9); } if (st.konijn > 0 && sp[n] !== undefined && !farmsOf(t).length) { const j = sp[n++]; add(Spr.hok_konijn, j % W + 0.5, ((j / W) | 0) + 0.9); } if (t.race === RACE_GNOME && t.people.length >= 8 && sp[n] !== undefined && !doneB(t, 'bijenkorf')) { const j = sp[n++]; add(Spr.bijenkorf_0, j % W + 0.5, ((j / W) | 0) + 0.9); if (CN < 2 && Lit.night < 0.3 && s > 16 && Math.random() < dt * 3) part({ n: 'fx_dot', m: 3, x: j % W + 0.5 + rr(-0.4, 0.4), y: ((j / W) | 0) + 0.7, z: rr(0.2, 0.7), vx: rr(-0.5, 0.5), vy: rr(-0.2, 0.2), vz: rr(-0.1, 0.2), d: rr(0.8, 1.6), s: 0.3, c: 0xff30c8f0 }); } }
  }
  // a horse before the cart of whoever drives one, when the village has horses
  if (s > 7) for (const p of S.people) {
    const k = p.trip; if (!k || !k.cart || p.inside || p.x < X0 || p.x > X1 || p.y < Y0 || p.y > Y1) continue; const t = S.tById.get(p.town); if (!t || !t.stock || !(t.stock.paard > 0)) continue;
    const d = p.dir < 0 ? -1 : 1, mv = !!p.path, h = faPic('tampaard', 'paard', mv ? 'w' + ((p.ph * 3 | 0) & 3) : 'w0'), c = Spr['cart_' + ((k.back && !k.n2 ? 0 : 2) + (mv ? (p.ph * 2 | 0) & 1 : 0))];
    add(h, p.x + d * 1.15, p.y - 0.05, 0, 255, 0, d < 0); if (c) add(c, p.x + d * 1.15 - d * 1.25, p.y - 0.05, 0, 255, -1, d < 0);
  }
}
