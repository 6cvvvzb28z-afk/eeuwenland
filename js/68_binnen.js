'use strict';
/* Looking into houses. The front and the roof go up like the lid of a doll's house and you see the rooms, with the people who are really there: asleep, at the stove, telling a story, having words
   (houseLife in 47_thuis.js says who does what). Works on the map itself, in the same place and on the same scale.

   App.binnen(id)   open this one building, or close it when it is open     App.daken(on)   every roof in sight open or closed again
   b._open          how far a building is open, 0..1 (a helper of the renderer, never saved)
   Pictures (56_binnen.js): the name of the building's own picture + '_in', drawn on the same anchor. Points in SprM of that picture, y = the floor under the feet:
   bed zit werk sta bid vee berg [[x, y, side]], haard kook wieg deur trap tap podium altaar troon juf aambeeld [x, y], licht [[x, y]] */
const Binnen = { on: typeof BINNENART !== 'undefined', all: false, one: 0, K: 0.62, min: 11, f: 0 };      // on: the pictures of the rooms are in this version (js/56_binnen.js)
const inPic = q => { if (q.i === undefined) { let n = ''; for (const k in Spr) if (Spr[k] === q.s) { n = k; break; } q.i = Spr[n + '_in'] || null; q.im = q.i ? SprM[n + '_in'] || {} : null; } return q.i; };
App.canOpen = b => { const q = Binnen.on && b && b.prog >= 1 && !b.fire && bSprite(b); return !!(q && inPic(q)); };
App.binnen = function (id) { Binnen.one = Binnen.one === id ? 0 : id; const b = Binnen.one && S.bById.get(id); if (b) { App.follow(0); View.fly(b.x + b.w / 2 - 0.5, b.y + b.h / 2 - 0.5, clamp(View.s, 30, View.max)); } return !!Binnen.one; };
App.daken = function (on) { Binnen.all = on === undefined ? !Binnen.all : !!on; if (Binnen.all && View.s < 15) View.fly(View.x, View.y, 20); return Binnen.all; };

/* what somebody does -> where he stands, and which pose fits. The first kind of place that the room has is taken */
const INWHERE = { slaap: ['bed', 'mat'], ziek: ['bed', 'mat'], preek: ['altaar', 'juf', 'sta'], wieg: ['wieg', 'bed'], eet: ['zit', 'sta'], drink: ['zit', 'sta'], tel: ['zit'], lees: ['zit'], hoor: ['zit', 'sta'], vuur: ['zit'], kook: ['kook', 'haard'], werk: ['werk', 'zit'], praat: ['zit', 'sta'], ruzie: ['sta'], stil: ['sta'], speel: ['sta'], bid: ['bid', 'sta'], muziek: ['podium', 'sta'], schuil: ['sta'], tap: ['tap', 'kook', 'sta'], juf: ['juf', 'sta'], leer: ['zit', 'sta'], troon: ['troon', 'sta'], raad: ['zit', 'sta'], smeed: ['aambeeld', 'werk'], wacht: ['sta', 'zit'], sta: ['sta'] };
const INPOSE = { preek: A.PREACH, slaap: A.SLEEP, ziek: A.SLEEP, wieg: A.SLEEP, eet: A.EAT, drink: A.DRINK, tel: A.SIT, lees: A.SIT, hoor: A.SIT, vuur: A.SIT, kook: A.LOAD, werk: A.GATHER, praat: A.SIT, ruzie: A.TRADE, stil: A.IDLE, speel: A.PLAY, bid: A.PRAY, muziek: A.MUSIC, schuil: A.IDLE, tap: A.TRADE, juf: A.TALK, leer: A.SIT, troon: A.SIT, raad: A.SIT, smeed: A.SMITH, wacht: A.SIT, sta: A.IDLE };
const inSpots = (M, k) => { const q = M[k]; return !q || !q.length ? null : typeof q[0] === 'number' ? [q] : q; };

/* everybody who is indoors, by building; looked up again after a third of a second */
const _inW = { t: -9, s: null, m: new Map() }, NOBODY = []; function inWho(now) { const q = _inW; if (q.s === S && now >= q.t && now - q.t < 0.33) return q.m; q.t = now; q.s = S; q.m.clear(); for (const p of S.people) { let id = p.inside; if (!id && p.gi && !p.path && INGOAL[p.g]) { const b = S.bById.get(p.gi); if (b && b.type === INGOAL[p.g] && b._open > 0.3) id = b.id; } if (!id) continue; const L = q.m.get(id); if (L) L.push(p); else q.m.set(id, [p]); } return q.m; }
/* in the simulation these people stand at the door; when the front is off they are seen inside, and not outside as well (p._bin, looked at in 65_scene.js) */
const INGOAL = { pray: 'temple', service: 'temple', preach: 'temple', smithy: 'smith' };
/* the people of an open house, each at his own place. Whoever goes somewhere else walks there, over the ladder when it is on another floor */
function inPeople(b, q, x, y, big, now, dt) {
  const M = q.im, T = b._in || (b._in = { L: [], t: -9, at: new Map() }); if (now - T.t > 0.4 || now < T.t) { T.t = now; T.L = houseLife(b, inWho(now).get(b.id) || NOBODY); const here = new Set(T.L.map(z => z.p.id)); for (const id of T.at.keys()) if (!here.has(id)) T.at.delete(id); }
  const px = pt => x + (pt[0] - q.i[4]) * big / 32, pz = pt => (q.i[5] - pt[1]) * big / 32, used = new Set(), door = (inSpots(M, 'deur') || [[q.i[4], q.i[5] - 1]])[0], ladders = inSpots(M, 'trap'), trapOf = X => !ladders ? null : ladders.reduce((u, v) => Math.abs(px(v) - X) < Math.abs(px(u) - X) ? v : u), out = [];
  /* who keeps doing the same keeps his place; then the others choose */
  for (const z of T.L) { const a = T.at.get(z.p.id); if (a && a.k === z.k && a.spot) used.add(a.spot); } for (const z of T.L) { let a = T.at.get(z.p.id); if (a && a.k === z.k && a.spot) continue; let spot = null; for (const w of INWHERE[z.k] || INWHERE.sta) { const S0 = inSpots(M, w); if (!S0) continue; spot = S0.find(s => !used.has(s)); if (spot) break; } if (!spot) { const S0 = inSpots(M, 'sta') || inSpots(M, 'zit') || [[door[0], door[1]]]; spot = S0.find(s => !used.has(s)) || S0[z.p.id % S0.length]; } used.add(spot); const mat = M.mat && M.mat.includes(spot); if (!a) { a = { x: px(door), z: pz(door), o: Object.create(z.p) }; if (T.fresh !== 0) { a.x = px(spot); a.z = pz(spot); } T.at.set(z.p.id, a); } a.k = z.k; a.spot = spot; a.mat = mat; } T.fresh = 0;
  for (const z of T.L) {
    if (!z.p.inside) z.p._bin = Binnen.f; const a = T.at.get(z.p.id), o = a.o, tx = px(a.spot), tz = pz(a.spot), v = dt * (App.paused ? 0 : 1.15) * Math.min(3, App.speed || 1); let go = false; if (Math.abs(tz - a.z) > 0.12) { const lad = trapOf(a.x), lx = lad ? px(lad) : tx, d = lx - a.x; go = true; if (Math.abs(d) > 0.06) { a.x += Math.sign(d) * Math.min(v, Math.abs(d)); o.dir = d > 0 ? 1 : -1; } else a.z += Math.sign(tz - a.z) * Math.min(v, Math.abs(tz - a.z)); } else { a.z = tz; const d = tx - a.x; if (Math.abs(d) > 0.05) { go = true; a.x += Math.sign(d) * Math.min(v, Math.abs(d)); o.dir = d > 0 ? 1 : -1; } else a.x = tx; }
    const face = z.q && T.at.get(z.q.id); if (!go) o.dir = face && Math.abs(face.x - a.x) > 0.05 ? (face.x > a.x ? 1 : -1) : a.spot[2] ? (a.spot[2] < 0 ? -1 : 1) : hash2(z.p.id, 3) < 0.5 ? 1 : -1;
    o.x = a.x; o.y = y + 0.01; o._z = a.z; o._k = Binnen.K * big; o.act = go ? A.WALK : INPOSE[z.k] === undefined ? A.IDLE : INPOSE[z.k]; o.path = go ? [0] : null; o.ph = now * 1.9 + z.p.id; o.inside = 0; o.held = 0; o.g = ''; o.cn = 0; o.bn = 0; o.trip = null; o._hat = z.k === 'troon' ? 1 : 0; o._mat = a.mat && !go ? 1 : 0; o._say = z.k === 'ruzie' ? 'fight' : z.k === 'stil' ? 'sad' : z.k === 'hoor' ? '' : undefined; out.push(o);
  } return out;
}
const _inShown = [];            // whoever was drawn in an open house this frame: for taps on the map
/* called for every building that is in sight, just after its own picture */
function binnenDraw(b, q, x, y, big, B, F, L, now, dt, night, s) {
  const want = s >= Binnen.min && !b.fire && (Binnen.all || Binnen.one === b.id) && inPic(q) ? 1 : 0; let k = b._open || 0; if (!want && !k) return; k = clamp(k + (want ? dt * 2.6 : -dt * 3.4), 0, 1); b._open = k; if (!k) { b._in = undefined; return; } if (!q.i) return;
  const M = q.im, haard = inSpots(M, 'haard'), at = pt => [x + (pt[0] - q.i[4]) * big / 32, (q.i[5] - pt[1]) * big / 32], e = k * k * (3 - 2 * k), a = Math.min(255, e * 400) | 0; B.add(q.i, x, y - 0.03, 0, big, 0, 0, 0, 0, a, WHITE, 0, 0, 0, 0, BIAS0 + 1);
  if (k < 1) B.add(q.s, x, y - 0.02, e * 1.1, big, 0, 0, 0, 0, (1 - e) * 255 | 0, WHITE, 0, 0, 0, 0, BIAS0 + 5);      /* the front goes up and fades */
  if (k < 0.4) return; const lamp = 0.35 + night * 0.65; if (Bf.lights.length < 1400) L.push(x, y - 0.5, 1.3 + b.w * 0.55, 0, 1, 0.80, 0.56, night * 0.26 * e);
  if (haard && (night > 0.1 || Bf.w > 0.3 || (b._in && b._in.L.some(z => z.k === 'kook' || z.k === 'vuur')))) { const [hx, hz] = at(haard[0]), f = Spr['fx_flame_' + ((now * 9 + b.id) & 3)]; if (f) B.add(f, hx, y + 0.005, hz, big * 0.42, 0, 2, 0, 0, a, WHITE, 0, 0, 0, 0, BIAS0); if (Bf.lights.length < 1400) L.push(hx, y - hz * 0.8, 1.7, 0, 1, 0.58, 0.24, lamp * 0.32 * (0.9 + 0.1 * Math.sin(now * 9 + b.id))); }
  if (M.licht && night > 0.08 && Spr.fx_glow) for (const pt of M.licht) { const [lx, lz] = at(pt); F.add(Spr.fx_glow, lx, y, lz, big * 0.16, 0, 2, 0, 0, 190 * e | 0, rgbA(255, 214, 130), 0, 0, 0, 0, BIAS0 + 9); }
  /* what fills the building: sacks in the shed as far as there is food, the animals of the village in the stable, the bars of the cell */
  const lay = (pt, n, d, z = 1, flip = 0) => { const g = Spr[n]; if (!g) return; const [X, Z] = at(pt); B.add(g, X, y + d, Z, big * z, 0, 0, flip, 0, a, WHITE, 0, 0, 0, 0, BIAS0); };
  if (M.berg) { const t = S.tById.get(b.town), n = t ? clamp(Math.ceil(t.food / Math.max(1, t.cap * 1.6) * 3.2), 0, 3) : 0; for (const pt of inSpots(M, 'berg')) lay(pt, 'voorraad_' + b.race + '_' + n, 0.004); }
  if (M.vee) { const t = S.tById.get(b.town), L = []; if (t && t.stock) for (const k in t.stock) for (let i = 0; i < Math.min(4, t.stock[k]); i++) if (Spr['a_' + k + '_w1']) L.push(k); inSpots(M, 'vee').forEach((pt, i) => { if (L.length) lay(pt, 'a_' + L[(i * 3 + b.id) % L.length] + '_w1', 0.006, Binnen.K, pt[2] < 0); }); }
  const P = inPeople(b, q, x, y, big, now, dt); P.sort((u, v) => (v.act === A.SLEEP) - (u.act === A.SLEEP) || v._z - u._z); for (const o of P) { if (o._mat && Spr['slaapmat_' + o.race]) B.add(Spr['slaapmat_' + o.race], o.x, y + 0.006, o._z, big, 0, 0, o.dir < 0, 0, a, WHITE, 0, 0, 0, 0, BIAS0); personSprites(o, B, F, now, s); _inShown.push(o); }
  if (M.cel) for (const pt of inSpots(M, 'cel')) lay(pt, 'tralies', 0.05);
}
/* somebody in an open house under the finger, or 0 */
function inTap(x, y, s) { let b = 0, bd = Math.max(0.34, 15 / s); for (const o of _inShown) { const d = Math.hypot(o.x - x, (o.y - o._z - 0.28 - y) * 0.9); if (d < bd) { bd = d; b = o.id; } } return b; }
