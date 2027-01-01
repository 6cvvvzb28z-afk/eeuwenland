'use strict';
/* The older powers: gum, lightning and fire, falling stars, earthquakes, volcanoes, floods, whirlwinds, illness, love, heroes, gold, the eclipse and the hand.
   Everything that breaks things uses the same few helpers: hurt() for the living, batter() for houses, fell() for trees, dig() for the ground. */

Object.assign(LANDTOOLS, { gum: 'Gum' });

/* ---- the eraser: takes away what is dead, burnt or fallen, leaves what lives ---- */
function godErase(cx, cy, r) {
  const n = RING.upto(r); let c = 0;
  for (let k = 0; k < n; k++) {
    if (Math.hypot(RING.dx[k], RING.dy[k]) > r + 0.3) continue; const x = (cx | 0) + RING.dx[k], y = (cy | 0) + RING.dy[k]; if (!inb(x, y)) continue; const i = y * G.W + x, f = G.feat[i];
    if (f === F.STUMP || f === F.RUIN || f === F.BURNT) { setFeat(i, 0, 0); c++; } if (G.scorch[i]) { G.scorch[i] = 0; G.dirtyB = true; c++; } if (G.terr[i] === T.ASH) { setTerr(i, baseTerr(i)); c++; }
    if (G.burn[i]) { const q = S.fires.findIndex(z => z.x === x && z.y === y); if (q >= 0) S.fires.splice(q, 1); G.burn[i] = 0; c++; }
  }
  if (c) fx('clear', cx, cy, r); return c;
}

/* ------------------------------------------------------------------ helpers of destruction */
Object.assign(CAUSE, { lava: 'kwam om in de lava', vloed: 'werd meegesleurd door de vloed' }); Object.assign(BLOWS, { onweer: 'het onweer', water: 'het water' });
/* the living: gone within r0, wounded between r0 and r1, less with the distance; a roof helps. Returns how many people died */
function hurt(x, y, r0, r1, dmg, why, o = {}) {
  const L = [], B = []; let n = 0; near(x, y, r1, false, (p, d) => { L.push([p, Math.sqrt(d)]); }); near(x, y, r1, true, (a, d) => { B.push([a, Math.sqrt(d)]); }); L.sort((a, b) => (a[0].job === 'vorst' ? 1 : 0) - (b[0].job === 'vorst' ? 1 : 0));      /* rulers last, so that no heir is crowned who is gone a moment later */
  for (const [p, d] of L) {
    if (p.dead || p.held === 1) continue; if (d < r0) { if (p.hero && !o.all) { p.hp = Math.max(1, p.hp * 0.3); p.inside = 0; life(p, 'krabbelde overeind uit de krater'); continue; } p.inside = 0; vanish(p, why); n++; continue; }
    p.hp -= dmg * (1 - (d - r0) / Math.max(0.1, r1 - r0)) * rrange(0.6, 1.3) * (p.inside ? 0.45 : 1) * (p.hero ? 0.35 : 1); if (p.hp <= 0) { die(p, why); n++; } else if (!p.inside && !o.still) runFrom(p, x, y, 8 + r1 * 0.5);
  }
  for (const [a, d] of B) { if (a.k === 'draak') { if (d < r0 + 2) { a.hp -= dmg * 4; if (a.hp <= 0) killAnimal(a); } } else if (d < r0) killAnimal(a, true); else { a.hp -= dmg * (1 - (d - r0) / Math.max(0.1, r1 - r0)); if (a.hp <= 0) killAnimal(a); else scare(a, x, y); } } return n;
}
/* houses between r0 and r1 lose strength: f(d) = how much; stone holds better than wood */
function batter(x, y, r0, r1, f, o = {}) {
  let n = 0; for (const b of (o.list || S.buildings.slice())) { if (o.list && !S.bById.has(b.id)) continue; const d = dist(b.x + b.w / 2, b.y + b.h / 2, x, y); if (d >= r1 || d < r0 || b.type === 'fire') continue;          /* o.list: only these buildings, for a wave that passes them one by one */ if (b.type === 'field') { if (f(d) > 40) { b.st = 0; b.gr = 0; b.vis = 1; } continue; }
    b.hp -= f(d) * (b.tier >= 2 || b.race === RACE_DWARF || b.type === 'tower' ? 0.72 : 1) * (o.brace && b.town && (S.tById.get(b.town) || o).brace > S.time ? 0.6 : 1);          /* o.brace: this town has learned to build houses that bend (45_traces.js) */ if (b.hp > 0) { b.vis = 1; if (o.fire && chance(o.fire)) ignite(b.y * G.W + b.x); continue; } n++;
    if (n < 90) fx('dust', b.x + b.w / 2, b.y + b.h / 2); for (const p of S.people.slice()) if (p.inside === b.id) { p.inside = 0; p.hp -= p.mhp * rrange(0.15, o.kill || 0.7) * (p.hero ? 0.3 : 1); if (p.hp <= 0) die(p, o.why || 'aardbeving'); } removeBuilding(b, true); if (o.fire && chance(o.fire)) ignite(b.y * G.W + b.x, true); } return n;
}
/* ships between r0 and r1 go down; whoever is on board goes down with them, or washes ashore */
function sinkShips(x, y, r0, r1, why) { let n = 0; for (const b of (S.boats || []).slice()) { const d = dist(b.x, b.y, x, y); if (d < r0 || d >= r1 || b.st === 'bouw') continue; n++; fx('plons', b.x, b.y, 1); for (const id of b.crew.slice()) { const p = S.pById.get(id); if (p && p.inside === b.id && !p.dead && !p.hero && chance(0.7)) vanish(p, why); } seaBook().gone++; dropBoat(b); } return n; }
/* trees between r0 and r1 fall or burn */
function fell(x, y, r0, r1, part, fire) { disc(x, y, r1, (i, X, Y, d) => { const f = G.feat[i]; if (!isTree(f)) return; const k = 1 - (d - r0) / Math.max(0.1, r1 - r0); if (rnd() > part * (0.3 + k)) return; if (rnd() < fire) { if (G.grow[i] > 70 && chance(0.75)) setFeat(i, F.BURNT, 0); else ignite(i, true); } else { setFeat(i, F.STUMP, 0); if (chance(0.12)) fx('leaf', X + 0.5, Y + 0.5); } }, r0); }

/* ------------------------------------------------------------------ lightning and fire */
/* one bolt; divine = sent by the player: it leaves a small scorched pit */
function bolt(x, y, divine) {
  const X = clampX(x), Y = clampY(y), i = Y * G.W + X, wet = isWater(G.terr[i]); fx('bolt', x, y, divine ? 1 : 0); if (!wet) { ignite(i, true); for (let k = 0; k < 4; k++) { const j = i + DIR8[k][0] + DIR8[k][1] * G.W; if (chance(0.3)) ignite(j); } } else fx('splash', x, y);
  near(x, y, 1.5, false, (p, d) => { if (p.inside || p.held) return; p.hp -= (d < 0.8 ? 60 : 16) * (p.hero ? 0.4 : 1); if (p.hp <= 0) die(p, divine ? 'god' : 'bliksem'); else { if (d < 0.8) life(p, 'overleefde een blikseminslag'); if (!p.army) runFrom(p, x, y, 7); } }); near(x, y, 1.4, true, a => { a.hp -= a.k === 'draak' ? 160 : 60; if (a.hp <= 0) killAnimal(a); else scare(a, x, y); });
  const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type !== 'fire' && b.type !== 'field') { b.hp -= 45; b.vis = 1; if (b.hp <= 0) burnDown(b); else ignite(i); } else if (divine && !b && !wet && !G.road[i]) { const rock = G.terr[i] >= T.HILL && G.terr[i] <= T.PEAK; dig(X + 0.5, Y + 0.5, rock ? 1.9 : 1.1, rock ? 34 : 15, { rim: rock ? 0.08 : 0.2, flow: 3 }); if (rock) fx('burst', X + 0.5, Y + 0.5, 1.5); } if (divine && isCold()) warm(X + 0.5, Y + 0.5, 2.8, 118, 0.7, 'flits');
}
function strike(x, y, divine) { bolt(x + 0.5, y + 0.5, divine); if (divine) witness('bliksem', x, y, 9, false); }
EVENT.flits = q => bolt(q.x, q.y, true);
POWER.bliksem = (x, y, R, t) => {
  if (R < 1) { const p = tapPerson(x, y), b = p ? null : tapHouse(x, y, 0.4, q => BT[q.type].solid); if (p) { x = p.x; y = p.y; } else if (b) { x = b.x + b.w / 2; y = b.y + b.h - 0.6; } bolt(x, y, true); } else { const n = byReach(R, [1, 4, 10, 24, 52]), v = tempo(); bolt(x, y, true); for (let k = 1; k < n; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R; S.pending.push({ k: 'flits', at: S.time + k * v * (2.2 + n * 0.05) / n + rnd() * 0.1 * v, x: clamp(x + Math.cos(a) * d, 1, G.W - 2), y: clamp(y + Math.sin(a) * d, 1, G.H - 2) }); } }
  S.blow = { k: 'onweer', t: S.time }; witness('bliksem', x, y, 7 + R, false); if (t && (R > 5 || chance(0.5))) addLog('vuur', R > 5 ? `Een regen van bliksems treft ${t.name}` : `De bliksem slaat in bij ${t.name}`, x, y, R > 5 ? 2 : 1); return 1;
};
POWER.vuur = (x, y, R, t, i) => {
  const lit = (j, f) => { if (!f) return ignite(j); if (G.burn[j] || isWater(G.terr[j])) return false; if (ignite(j)) return true; G.burn[j] = 1; S.fires.push({ x: j % G.W, y: (j / G.W) | 0, t: 4 + rnd() * 4, n: 0 }); G.dirtyB = true; return true; };
  let n = lit(i, true) ? 1 : 0; if (R >= 1) { const m = byReach(R, [1, 6, 18, 44, 100]); for (let k = 0; k < m * 5 && n < m; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R, X = Math.floor(x + Math.cos(a) * d), Y = Math.floor(y + Math.sin(a) * d); if (inb(X, Y) && (lit(Y * G.W + X) || (k > m * 3 && lit(Y * G.W + X, true)))) n++; } }
  if (n) { S.blow = { k: 'brand', t: S.time }; fx('ignite', x, y, Math.max(1, R)); panic(x, y, 0, R + 3, 9, 50); if (t) witness('vuur', x, y, 6 + R, false); warm(x, y, Math.max(2.6, R * 1.3 + 1.6), 124, 1.8 + R * 0.05, 'vuur'); thaw(x, y, Math.max(2, R * 1.1), 11); } return n;
};

/* ------------------------------------------------------------------ falling stars: one with a crater, or with a large reach a whole shower */
POWER.meteoor = (x, y, R) => {
  const v = tempo(), put = (X, Y, r, wait) => S.pending.push({ k: 'meteoor', x: clamp(X, 2, G.W - 3), y: clamp(Y, 2, G.H - 3), r, t0: S.time + wait * v, at: S.time + (wait + 1.4) * v, w: wait });
  if (R < 14) { put(x, y, byReach(R, [2, 3.6, 5.2]), 0); return 1; } const n = R < 28 ? 14 : 32; put(x, y, 4.4, 0); for (let k = 1; k < n; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R; put(x + Math.cos(a) * d, y + Math.sin(a) * d, k % 6 === 0 ? 3 + rnd() * 1.4 : 1.2 + rnd() * 1.3, 0.3 + rnd() * (R < 28 ? 4 : 7)); }
  S.said.sterren = S.time; const t = townsIn(x, y, R)[0]; addLog('ster', t ? `Het regent sterren boven ${t.name}` : 'Het regent sterren uit de hemel', x, y, BIG(9)); return n;
};
TICKS.push(() => { for (const q of S.pending) if (q.k === 'meteoor' && !q.s && S.time > q.t0) { q.s = 1; if (!q.w || q.r > 2.8) fx('gier', q.x, q.y); } });
EVENT.meteoor = q => {
  const { x, y } = q, r = q.r || 5, i = clampY(y) * G.W + clampX(x), t = S.tById.get(G.own[i]), wet = isWater(G.terr[i]); S.blow = { k: 'meteoor', t: S.time }; fx('boom', x, y, r, wet ? 1 : 0);
  if (!(S.said.sterren && S.time - S.said.sterren < 14 * tempo())) addLog('vuur', r > 3 ? 'Een vallende ster slaat een krater in het land' : t ? `Een vallende ster slaat in bij ${t.name}` : 'Een vallende ster slaat in', x, y, r > 3 ? BIG(9) : 2);
  hurt(x, y, r * 0.9, r * 2, 46, 'meteoor'); sinkShips(x, y, 0, r * 1.3, 'meteoor'); batter(x, y, 0, r * 2.2, d => d < r ? 400 : 110 * (1 - (d - r) / (r * 1.2)), { why: 'meteoor', fire: 0.3 }); fell(x, y, r * 0.8, r * 2.2, 0.8, 0.55); for (const s of S.towns.slice()) if (dist(s.x + 0.5, s.y + 0.5, x, y) < r + 0.6 && !moveHeart(s, x, y, r)) lostTown(s, x, y); dig(x, y, r, Math.min(80, 14 * r), { flow: 5, hot: 1 });
  if (!wet) for (let k = 0; k < r * 3; k++) { const a = rnd() * 6.283, d = rnd() * r * 1.5, j = clampY(y + Math.sin(a) * d) * G.W + clampX(x + Math.cos(a) * d); if (G.bld[j] || isWater(G.terr[j]) || G.feat[j]) continue; if (d < r * 0.6 && chance(0.35)) setFeat(j, F.IRON, 255); else if (chance(0.5)) ignite(j, true); }
  warm(x, y, r * 2.2, 127, 2.2, 'ster'); if (r > 3) thaw(x, y, r * 1.9, 14);
  if (r > 3) { startle(x, y, r * 7, DAY * 0.1); witness('ster', x, y, 8 + r * 2, false); if (!wet) later('sterrenijzer', 3 + rnd() * 2, x, y, {}); }
};
/* the smiths find iron from heaven in the crater */
LATER.sterrenijzer = q => { let t = null, bd = 900; for (const s of S.towns) { const d = dist2(s.x, s.y, q.x, q.y); if (d < bd && s.people.length > 7 && G.region[s.y * G.W + s.x] > 0) { bd = d; t = s; } } if (!t) return; give(t, 'iron', 14); give(t, 'tools', 5); const p = t.people.find(z => z.job === 'smid') || t.people.find(z => z.job === 'mijn') || t.people.find(isAdult); if (p) life(p, 'smeedde gereedschap van een gevallen ster'); addLog('ster', `In ${t.name} smeden ze gereedschap van sterrenijzer uit de krater`, q.x, q.y, 2, p ? p.id : 0); };
/* the square of a village is hit, but enough houses still stand: the villagers lay out a new square beside the hole, and the village lives on */
function moveHeart(t, x, y, r, why) {
  const f = t.blds.find(b => b.type === 'fire'), out = b => dist(b.x + b.w / 2, b.y + b.h / 2, x, y) > r * 1.25, hs = t.blds.filter(b => b.type === 'house' && b.prog >= 1), ok = hs.filter(out).length; if (!f || ok < 2 || ok < hs.length * 0.3 || t.people.length < 5) return false; const W = G.W, reg = G.region[t.y * W + t.x];
  const free = (X, Y) => { let lo = 999, hi = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!inb(X + u, Y + v)) return false; const j = (Y + v) * W + X + u, b = G.bld[j] && S.bById.get(G.bld[j]); if (b && b.type !== 'field' || !TERR[G.terr[j]].build || G.pit && G.pit[j] || G.region[j] !== reg) return false; lo = Math.min(lo, G.elev[j]); hi = Math.max(hi, G.elev[j]); } return hi - lo < 16; };
  const i = nearestTile(t.x, t.y, Math.min(30, r * 1.4 + 16), (j, X, Y) => dist(X + 0.5, Y + 0.5, x, y) > r * 1.5 + 2 && free(X, Y)); if (i < 0) return false; const X = i % W, Y = (i / W) | 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const j = (Y + v) * W + X + u, b = G.bld[j] && S.bById.get(G.bld[j]); if (b) removeBuilding(b, false); if (G.feat[j]) setFeat(j, 0, 0); }
  const o = f.y * W + f.x; if (G.bld[o] === f.id) G.bld[o] = 0; calcCost(o); f.x = X; f.y = Y; G.bld[i] = f.id; calcCost(i); t.x = X; t.y = Y; t._i = null; if (typeof planTown === 'function') planTown(t); addLog('dorp', `${t.name} legt een nieuw plein aan, ${why === 'water' ? 'op het droge' : 'naast de krater'}`, X, Y, 2); return true;
}
/* the heart of a village is gone: whoever is left becomes a refugee */
function lostTown(t, x, y) { const L = t.people.slice(), R = realmOf2(t); for (const p of L) { if (p.army) continue; leaveTown(p); if (p.trip) p.trip = null; p.wait = S.time + 4 + rnd() * 5; p.mood = Math.max(5, p.mood - 30); if (L.length < 60 || chance(0.25)) life(p, `moest vluchten toen ${t.name} verdween`); runFrom(p, x, y, 13); } S.lost = S.lost || []; S.lost.push({ n: t.name, x: t.x, y: t.y, t: S.time, race: t.race }); if (S.lost.length > 40) S.lost.shift(); dropTown(t); return R; }

/* ------------------------------------------------------------------ earthquake: houses fall, the ground tears open, mountain tops come down, and later there is an aftershock */
POWER.beving = (x, y, R, t) => {
  const r = POWER_RING.beving(R); S.blow = { k: 'aardbeving', t: S.time }; fx('quake', x, y, r); addLog('vuur', t ? `Een aardbeving treft ${t.name}` : 'Een aardbeving schudt het land', x, y, R > 0 ? BIG(9) : 2); tremor(x, y, r, 1); const n = byReach(R, [0, 1, 2, 4, 6]); if (R > 10) { const a = rrange(-0.5, 0.5), L = r * (0.95 + rnd() * 0.2); S.pending.push({ k: 'kloof', at: S.time + 0.5 * tempo(), x: x - Math.cos(a) * L, y: y - Math.sin(a) * L * 0.8, a, z: 0, n: Math.round(2 * L / 3.2), w: R > 20 ? 2.3 : 1.7 }); later('kloofgoud', 3 + rnd() * 3, x, y, { r: L }); }
  for (let k = 0; k < n; k++) { const a = rnd() * 6.283, d = k ? r * (0.2 + rnd() * 0.5) : 0; S.pending.push({ k: 'scheur', at: S.time + (0.3 + k * 0.45) * tempo(), x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, a: rnd() * 6.283, n: 3 + rint(3) + (r > 20 ? 2 : 0), w: 0.42 + rnd() * 0.3 }); }
  let m = byReach(R, [0, 1, 2, 4, 8]); for (let k = 0; k < 60 && m > 0; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r, X = clampX(x + Math.cos(a) * d), Y = clampY(y + Math.sin(a) * d), z = G.terr[Y * G.W + X]; if (z !== T.PEAK && z !== T.MOUNTAIN) continue; m--; S.pending.push({ k: 'bergval', at: S.time + (0.6 + rnd() * 2) * tempo(), x: X, y: Y }); }
  if (R > 0) later('naschok', 0.3 + rnd() * 0.5, x, y, { r: r * 0.7 }); witness('beving', x, y, r, false); return 1;
};
function tremor(x, y, r, k) { batter(x, y, 0, r, d => (1 - d / (r * 1.06)) * rrange(25, 135) * k, { kill: 0.6, brace: 1 }); disc(x, y, r, i => { if (chance(0.035 * k) && !isWater(G.terr[i])) G.scorch[i] = Math.max(G.scorch[i], 150); }); G.dirtyB = true; panic(x, y, 0, r, 8, 60); near(x, y, r, true, a => { if (a.k !== 'draak') scare(a, x, y); }); }
/* a crack runs over the land in short bends; it stops at the water, except now and then, when a river pours into it */
EVENT.scheur = q => { let { x, y, a } = q; const wild = chance(0.1); if (!wild && nearestTile(x, y, 2.6, i => isWater(G.terr[i])) >= 0) return; for (let k = 0; k < q.n; k++) { const l = 2.2 + rnd() * 2.4, X = clamp(x + Math.cos(a) * l, 2, G.W - 3), Y = clamp(y + Math.sin(a) * l, 2, G.H - 3); if (!wild && nearestTile(X, Y, 2.6, i => isWater(G.terr[i])) >= 0) break; tear(x, y, X, Y, q.w * (1 - k / (q.n + 2)), 40 - k * 4); x = X; y = Y; a += rrange(-0.8, 0.8); } };
/* the ground splits along one line: what stands on it falls, but a village square is spared */
function tear(x0, y0, x1, y1, w, depth, o) {
  for (const b of S.buildings.slice()) { if (b.type === 'fire' || segDist(b.x + b.w / 2, b.y + b.h / 2, x0, y0, x1, y1) > w * 0.85 + b.w * 0.35) continue; fx('dust', b.x + b.w / 2, b.y + b.h / 2); for (const p of S.people) if (p.inside === b.id) { p.inside = 0; p.hp = Math.max(1, p.hp * 0.55); } removeBuilding(b, b.type !== 'field'); }
  hurtLine(x0, y0, x1, y1, w + 0.3, 30, 'aardbeving'); crack(x0, y0, x1, y1, w, depth, Object.assign({ keep: 1, flow: 4 }, o)); fx('dust', x1, y1);
}
const nearHeart = (x0, y0, x1, y1, d) => S.towns.some(t => segDist(t.x + 0.5, t.y + 0.5, x0, y0, x1, y1) < d);
/* a canyon runs across the land, piece by piece; its floor stays dry, so that people can walk through it later (a river that touches it does run in) */
EVENT.kloof = q => {
  const l = 3.2, u = q.z / q.n, w = q.w * (0.45 + 0.55 * Math.sin(Math.PI * clamp(u, 0.04, 0.96))); let X = 0, Y = 0; for (let k = 0; k < 7; k++) { const a = q.a + rrange(-0.55, 0.55) + (k > 2 ? (k & 1 ? 1 : -1) * k * 0.22 : 0); X = q.x + Math.cos(a) * l; Y = q.y + Math.sin(a) * l; if (!nearHeart(q.x, q.y, X, Y, w + 2.4)) break; if (k === 6) { X = q.x + Math.cos(q.a) * l; Y = q.y + Math.sin(q.a) * l; } }
  if (inb(X | 0, Y | 0) && inb(q.x | 0, q.y | 0) && !nearHeart(q.x, q.y, X, Y, w + 1.2)) tear(q.x, q.y, X, Y, w, 30 + 26 * Math.sin(Math.PI * clamp(u, 0.1, 0.9)), { pit: 0 }); fx('kloof', X, Y, w); if (q.z + 1 < q.n) S.pending.push({ k: 'kloof', at: S.time + 0.17 * tempo(), x: X, y: Y, a: q.a, z: q.z + 1, n: q.n, w: q.w });
};
/* what lay deep is now at the surface */
LATER.kloofgoud = q => { let n = 0; disc(q.x + 0.5, q.y + 0.5, q.r, i => { if (!G.pit[i] || isWater(G.terr[i])) return; if (G.terr[i] === T.ASH) setTerr(i, baseTerr(i)); if (G.feat[i] || G.road[i] || G.bld[i]) return; const v = hash2(i, 77); if (v < 0.035) { setFeat(i, v < 0.012 ? F.GOLD : F.IRON, 255); n++; } else if (v > 0.8 && G.terr[i] < T.HILL) setFeat(i, v > 0.93 ? F.FLOWER : F.BUSH, 255); }); const t = townsIn(q.x, q.y, q.r + 10)[0]; if (n && t) addLog('erts', `In de nieuwe kloof bij ${t.name} ligt het erts zo voor het oprapen`, q.x, q.y, 2); };
function hurtLine(x0, y0, x1, y1, w, dmg, why) { const n = Math.max(1, Math.ceil(dist(x0, y0, x1, y1) / Math.max(0.5, w))), hit = new Set(); for (let k = 0; k <= n; k++) near(lerp(x0, x1, k / n), lerp(y0, y1, k / n), w + 0.25, false, p => { if (p.inside || p.held || hit.has(p)) return; hit.add(p); }); let c = 0; for (const p of hit) { p.hp -= dmg * (p.hero ? 0.3 : 1); if (p.hp <= 0) { die(p, why); c++; } } return c; }
EVENT.bergval = q => { fx('crumble', q.x + 0.5, q.y + 0.5, 2.6); dig(q.x + 0.5, q.y + 0.5, 2.4 + rnd(), 34, { rim: 0, flow: 4 }); for (let k = 0; k < 7; k++) { const j = clampY(q.y + rint(9) - 4) * G.W + clampX(q.x + rint(9) - 4); if (!G.feat[j] && !G.bld[j] && !G.road[j] && !isWater(G.terr[j]) && G.terr[j] !== T.PEAK) setFeat(j, F.ROCK, 255); } };
LATER.naschok = q => { S.blow = { k: 'aardbeving', t: S.time }; fx('quake', q.x, q.y, q.r); tremor(q.x, q.y, q.r, 0.4); const t = S.tById.get(G.own[q.y * G.W + q.x]); if (t) addLog('vuur', `Een naschok jaagt iedereen in ${t.name} de straat op`, q.x, q.y, 1); };

/* ------------------------------------------------------------------ whirlwinds: {x, y, a, t, n, r} */
POWER.wind = (x, y, R, t) => { const r = byReach(R, [0.6, 1, 1.4, 1.4, 1.8]), n = byReach(R, [1, 1, 1, 3, 6]); S.blow = { k: 'storm', t: S.time }; for (let k = 0; k < n; k++) { const a = rnd() * 6.283, d = k ? Math.sqrt(rnd()) * R * 0.7 : 0; S.twisters.push({ x: clamp(x + Math.cos(a) * d, 2, G.W - 3), y: clamp(y + Math.sin(a) * d, 2, G.H - 3), a: rnd() * 6.283, t: 12 + r * 3 + rnd() * 3, n: 0, r }); } fx('wind', x, y); if (R > 0 || t) addLog('vuur', t ? `${n > 1 ? 'Wervelwinden razen' : 'Een wervelwind raast'} door ${t.name}` : `${n > 1 ? 'Wervelwinden razen' : 'Een wervelwind raast'} over het land`, x, y, 2); panic(x, y, 0, R + 5, 10, 50); return n; };
TICKS.push(dt => {
  for (let k = S.twisters.length - 1; k >= 0; k--) {
    const w = S.twisters[k], r = w.r || 1; w.t -= dt; if (w.t <= 0) { S.twisters.splice(k, 1); continue; } w.a += rrange(-1, 1) * dt * 2.4; w.x = clamp(w.x + Math.cos(w.a) * 2.2 * dt, 2, G.W - 3); w.y = clamp(w.y + Math.sin(w.a) * 2.2 * dt, 2, G.H - 3); windMove(w, 0.9, dt); w.n -= dt; if (w.n > 0) continue; w.n = 0.25;
    disc(w.x, w.y, 1.5 * r, j => { if (isTree(G.feat[j]) && chance(0.4)) { setFeat(j, F.STUMP, 0); fx('leaf', j % G.W, (j / G.W) | 0); } else if (G.feat[j] === F.FLOWER || G.feat[j] === F.BUSH) { if (chance(0.2)) setFeat(j, 0, 0); } if (G.burn[j] && chance(0.3)) { const z = j + DIR8[rint(8)][0] * 2 + DIR8[rint(8)][1] * 2 * G.W; if (z > 0 && z < G.N) ignite(z); } const b = G.bld[j] && S.bById.get(G.bld[j]); if (!b || b.type === 'fire') return; if (b.type === 'field') { if (b.st) { b.st = 0; b.gr = 0; b.vis = 1; } return; } b.hp -= 5 * r * (b.tier >= 2 ? 0.6 : 1); b.vis = 1; if (b.hp <= 0) removeBuilding(b, true); });
    const L = []; near(w.x, w.y, 1.6 * r, false, p => { if (!p.inside && !p.held) L.push(p); }); for (const p of L) { p.hp -= 5 * (p.hero ? 0.2 : 1); if (p.hp <= 0) { die(p, 'storm'); continue; } const a = rnd() * 6.283, X = p.x + Math.cos(a) * 3, Y = p.y + Math.sin(a) * 3; if (walkable(X, Y)) { p.x = X; p.y = Y; if (!p.trip && !p.army) dropGoal(p); else p.path = null; p.t = 1; } } near(w.x, w.y, 4, true, a => { if (a.k !== 'draak') scare(a, w.x, w.y); });
  }
});

/* ------------------------------------------------------------------ illness */
POWER.plaag = (x, y, R, t) => {
  const r = Math.max(1.2, R), L = touched(x, y, R, p => !p.sick && !p.hero); for (const p of L) { p.sick = 2.4 + rnd() * 2; p.imm = 0; p.mood = Math.max(5, p.mood - 8); } fx('plague', x, y, r); if (!L.length) return 0; S.plague = S.time + DAY * 6;
  for (const q of townsIn(x, y, R)) { const n = L.filter(p => p.town === q.id).length; if (n > 2 && n > q.people.length * 0.2) { q.feverT = 0; startFever(q, null); } } if (L.length > 2) { addLog('schedel', `Een vreemde ziekte breekt uit${t ? ' in ' + t.name : ''}`, x, y, BIG(9)); witness('plaag', x, y, r + 2, false); } else for (const p of L) life(p, 'werd plotseling doodziek'); return L.length;
};

/* ------------------------------------------------------------------ volcanoes */
/* S.volcs: {x, y, t: seconds of eruption left, r: reach, n, name, k: size}; sleeping ones stay on the map */
function volcAt(x, y, r) { return (S.volcs || []).find(v => dist2(v.x, v.y, x, y) < r * r); }
const VOLCN = ['Vuurberg', 'De Oude Smid', 'Rookhoorn', 'Gloeikop', 'Donderketel', 'Asvader', 'De Rode Reus', 'Brandkruin'];
POWER.vulkaan = (x, y, R) => godVolcano(x | 0, y | 0, byReach(R, [3.4, 4.6, 6, 8, 11]));
function godVolcano(x, y, size = 4.6) {
  if (!S.volcs) S.volcs = []; let v = volcAt(x, y, Math.max(7, size)); const i = y * G.W + x, t = G.terr[i], own = S.tById.get(G.own[i]);
  if (!v) {
    const onRock = t === T.MOUNTAIN || t === T.PEAK || t === T.HILL, sea = isWater(t); v = { id: S.nid++, x, y, t: 0, k: size / 4.6, name: pick(VOLCN) }; let g = 0; while (S.volcs.some(q => q.name === v.name) && g++ < 9) v.name = g < 5 ? pick(VOLCN) : v.name + ' II'; S.volcs.push(v); const R = onRock ? size * 0.7 : size;
    // the ground swells into a cone in four jolts; from the sea rises a new island
    hurt(x + 0.5, y + 0.5, R * 0.6, R * 1.5, 24, 'lava'); batter(x + 0.5, y + 0.5, 0, R + 1, () => 400, { why: 'lava' }); if (typeof landRaise === 'function') for (let z = 0; z < 4; z++) S.pending.push({ k: 'rijs', at: S.time + z * 0.8 * tempo(), x, y, r: R * (1.5 - z * 0.12), h: (onRock ? 60 : 135) / 4, z }); else cone(x, y, R);
    G.dirtyE = true; addLog('vuur', sea ? `Uit zee rijst een vulkaan op: ${v.name}` : onRock ? `De berg barst open: ${v.name} is een vulkaan` : `De aarde scheurt en een vulkaan rijst op: ${v.name}`, x, y, 3);
  } else addLog('vuur', `${v.name} barst uit${own ? ' boven ' + own.name : ''}`, v.x, v.y, 3);
  v.warm = S.time + YEAR * 7; warm(v.x + 0.5, v.y + 0.5, 7 + 15 * (v.k || 1), 127, 2.2, 'berg' + v.id); erupt(v, 26 + rnd() * 10, 4); near(v.x, v.y, 34, false, p => { if (!p.inside && !p.army) p.mood = Math.max(5, p.mood - 15); }); startle(v.x, v.y, 27, 14, 4); panic(v.x + 0.5, v.y + 0.5, 0, size + 9, 14, 80); witness('vuur', v.x, v.y, 18, false); for (const q of S.towns) if (dist2(q.x, q.y, v.x, v.y) < 900) later('asgrond', 5 + rnd() * 2, q.x, q.y, { id: q.id }); return 1;
}
function erupt(v, secs, n) { v.t = secs; v.r = (6 + rnd() * 3) * (0.7 + 0.3 * (v.k || 1)); v.n = 0; v.flow = []; v.last = S.time; const a0 = rnd() * 6.283; for (let k = 0; k < n; k++) v.flow.push({ x: v.x + 0.5, y: v.y + 0.5, a: a0 + k * 6.283 / n + rrange(-0.8, 0.8), n: Math.round((6 + rint(13)) * (0.6 + 0.4 * (v.k || 1))) }); fx('volcano', v.x + 0.5, v.y + 0.5, v.id); }
function cone(x, y, R) { const n = RING.upto(Math.min(29, R + 2.5)); for (let k = 0; k < n; k++) { const X = x + RING.dx[k], Y = y + RING.dy[k], d = Math.hypot(RING.dx[k], RING.dy[k]) + (hash2(X, Y) - 0.5) * 1.3; if (X < 1 || Y < 1 || X >= G.W - 1 || Y >= G.H - 1) continue; const j = Y * G.W + X; if (d < R) { if (G.bld[j]) continue; if (G.feat[j]) setFeat(j, 0, 0); setTerr(j, d < R * 0.5 ? T.PEAK : T.MOUNTAIN); G.elev[j] = Math.max(G.elev[j], 236 - d * 9); } else if (d < R + 2 && isWater(G.terr[j])) { setTerr(j, d < R + 1 ? T.ASH : T.BEACH); G.elev[j] = 112; } } }
EVENT.rijs = q => { for (const t of S.towns.slice()) { const d = dist(t.x + 0.5, t.y + 0.5, q.x + 0.5, q.y + 0.5); if (d < q.r && G.elev[t.y * G.W + t.x] + q.h * Math.pow(1 - d * d / (q.r * q.r), 1.3) >= landBands()[1] - 2 && !moveHeart(t, q.x + 0.5, q.y + 0.5, q.r)) lostTown(t, q.x + 0.5, q.y + 0.5); } heap(q.x + 0.5, q.y + 0.5, q.r, q.h, { rock: 1 }); fx('rumble', q.x + 0.5, q.y + 0.5, q.r); if (q.z === 3) { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (q.y + b) * G.W + q.x + a; if (G.terr[j] !== T.PEAK && !isWater(G.terr[j])) { if (G.feat[j]) setFeat(j, 0, 0); setTerr(j, T.PEAK); } } } };
/* volcanic soil is the best soil there is */
LATER.asgrond = q => { const t = S.tById.get(q.id); if (!t) return; t.fert = Math.max(t.fert, S.time + DAY * 8); if (fresh('asgrond' + t.id, 20)) addLog('aar', `Op de vulkaangrond bij ${t.name} groeit alles twee keer zo hoog`, t.x, t.y, 2); };
function lavaAt(i) { if (G.terr[i] === T.LAVA) return; const b = G.bld[i] && S.bById.get(G.bld[i]); if (b) { if (b.type === 'fire') return; burnDown(b); } const x = i % G.W + 0.5, y = ((i / G.W) | 0) + 0.5; near(x, y, 0.75, false, p => { p.hp -= 60; if (p.hp <= 0) die(p, 'lava'); }); near(x, y, 0.75, true, a => { if (a.k !== 'draak') killAnimal(a); }); if (G.feat[i]) setFeat(i, 0, 0); G.wear[i] = 0; G.road[i] = 0; const w = isWater(G.terr[i]); setTerr(i, w ? T.ASH : T.LAVA); if (w) { G.elev[i] = 108; G.dirtyE = true; fx('steam', x, y); } else { S.lava.push({ i, t: S.time + 10 + rnd() * 26 }); } }
function volcTick(dt) {
  if (!S.lava) S.lava = [];
  for (let k = S.lava.length - 1; k >= 0; k--) { const q = S.lava[k]; if (S.time > q.t) { S.lava.splice(k, 1); if (G.terr[q.i] === T.LAVA) { setTerr(q.i, T.ASH); G.scorch[q.i] = 160; G.dirtyB = true; } } else if (rnd() < dt * 0.35) { const d = DIR8[rint(8)], j = q.i + d[0] + d[1] * G.W; if (j > 0 && j < G.N && burnable(j)) ignite(j); } }
  if (!S.volcs || !S.volcs.length) return;
  for (const v of S.volcs) {
    if (v.t <= 0) { if (rnd() < dt / (YEAR * 90)) { erupt(v, 14 + rnd() * 10, 1); addLog('vuur', `${v.name} wordt wakker en spuwt vuur`, v.x, v.y, 3); } continue; }
    v.t -= dt; v.n -= dt; if (v.n > 0) continue; v.n = 0.55; const big = v.k || 1;
    for (const q of v.flow) { if (q.n <= 0) continue; q.n--; // lava looks for the way down
      let best = -1, bs = 1e9; for (let z = 0; z < 8; z++) { const X = (q.x | 0) + DIR8[z][0], Y = (q.y | 0) + DIR8[z][1]; if (X < 1 || Y < 1 || X >= G.W - 1 || Y >= G.H - 1) continue; const j = Y * G.W + X; if (G.terr[j] === T.LAVA) continue; const s = G.elev[j] - 10 * (Math.cos(q.a) * DIR8[z][0] + Math.sin(q.a) * DIR8[z][1]) + rnd() * 9; if (s < bs) { bs = s; best = j; } } if (best < 0) { q.n = 0; continue; } const sea = isWater(G.terr[best]); q.x = best % G.W + 0.5; q.y = ((best / G.W) | 0) + 0.5; lavaAt(best); if (rnd() < (sea ? 0.8 : 0.3 * big)) lavaAt(best + (rnd() < 0.5 ? 1 : -1)); if ((sea || big > 1.4) && rnd() < 0.5) lavaAt(best + (rnd() < 0.5 ? G.W : -G.W)); if (sea) q.n -= 3; }
    if (rnd() < 0.5 * big) { const a = rnd() * 6.283, r = 3 * big + rnd() * (v.r + 5), X = clamp(Math.round(v.x + Math.cos(a) * r), 1, G.W - 2), Y = clamp(Math.round(v.y + Math.sin(a) * r), 1, G.H - 2); fx('lavaball', v.x + 0.5, v.y - 1, X + 0.5, Y + 0.5); S.pending.push({ at: S.time + 1.1, k: 'bom', x: X, y: Y }); }
    for (let z = 0; z < 7 * big; z++) { const w = Math.round(13 * big), X = v.x + rint(w * 2 + 1) - w, Y = v.y + rint(w * 2 + 1) - w; if (inb(X, Y)) { const j = Y * G.W + X; if (!isWater(G.terr[j])) { G.scorch[j] = Math.min(255, G.scorch[j] + 40); G.dirtyB = true; } } } if (v.t <= 0) addLog('vuur', `${v.name} komt tot rust. De as maakt de grond vruchtbaar`, v.x, v.y, 2);
  }
}
TICKS.push(volcTick);
EVENT.bom = q => { const i = q.y * G.W + q.x; fx('boomje', q.x + 0.5, q.y + 0.5); ignite(i, true); near(q.x + 0.5, q.y + 0.5, 1.3, false, p => { if (p.inside) return; p.hp -= 24; if (p.hp <= 0) die(p, 'lava'); }); const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type !== 'fire' && b.type !== 'field') { b.hp -= 35; if (b.hp <= 0) burnDown(b); } };
EVENT.opstand = q => risingEnds(q.r);

/* ------------------------------------------------------------------ flood: the sea comes ashore and follows the land, up the rivers and valleys, around the hills; then it goes back and leaves mud
   S.floods {x, y: the shore, T: clock, a: how far the front is, q: [tile, distance, ...] in the order in which the water gets there, sea: the same for the sea in front of the coast, k, z: front and retreat in q, D: how far it goes, l: when it turns} */
function tideMap(sx, sy, w, D, H) {
  const W = G.W, m = Math.ceil(w + D + 4), x0 = Math.max(1, sx - m), x1 = Math.min(W - 2, sx + m), y0 = Math.max(1, sy - m), y1 = Math.min(G.H - 2, sy + m), bw = x1 - x0 + 1, A = new Float32Array(bw * (y1 - y0 + 1)).fill(1e9), seen = new Uint8Array(A.length), B = [], q = [], sea = [], big = i => G.region[i] < 0 && G.waterSize[-G.region[i]] > 120, at = i => { const x = i % W, y = (i / W) | 0; return x < x0 || x > x1 || y < y0 || y > y1 ? -1 : (y - y0) * bw + x - x0; };
  const put = (i, a) => { const k = at(i); if (k < 0 || a >= A[k]) return; A[k] = a; const b = Math.floor(a * 4); (B[b] = B[b] || []).push(i, a); };
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = dist(x, y, sx, sy); if (d > w + 0.6) continue; const i = y * W + x; if (!big(i)) continue; for (const n of [1, -1, W, -W]) if (!big(i + n)) put(i + n, d * 0.32); }
  for (let b = 0; b < B.length; b++) { const L = B[b]; if (L) for (let z = 0; z < L.length; z += 2) { const i = L[z], a = L[z + 1], k = at(i); if (seen[k] || a > A[k] + 1e-6) continue; seen[k] = 1; const e0 = G.elev[i]; if (e0 > H - a * 0.25 && !isWater(G.terr[i])) continue; q.push(i, Math.round(a * 100) / 100); for (let n = 0; n < 8; n++) { const j = i + DIR8[n][0] + DIR8[n][1] * W; if (big(j)) continue; const c = (n < 4 ? 1 : 1.414) * (isWater(G.terr[j]) ? 0.6 : 1 + Math.max(0, G.elev[j] - e0) * 0.15 + (isTree(G.feat[j]) ? 0.25 : 0)) * (0.88 + hash2(j, 7) * 0.26); if (a + c <= D) put(j, a + c); } } }
  // the wave is already seen at sea
  { const on = new Set(), Q = []; for (let k = 0; k < q.length; k += 2) if (q[k + 1] < w * 0.32 + 0.4) for (const n of [1, -1, W, -W]) if (big(q[k] + n) && !on.has(q[k] + n)) { on.add(q[k] + n); Q.push(q[k] + n, -0.6); } for (let z = 0; z < Q.length && z < 5000; z += 2) { sea.push(Q[z], Q[z + 1]); if (Q[z + 1] < -9) continue; for (let n = 0; n < 4; n++) { const j = Q[z] + DIR8[n][0] + DIR8[n][1] * W; if (at(j) < 0 || on.has(j) || !big(j)) continue; on.add(j); Q.push(j, Q[z + 1] - 1); } } } return { q, sea };
}
const TIDE_H = [114, 120, 127, 137, 150];
POWER.vloed = (x, y, R, t) => {
  const s = nearestTile(x, y, 30, i => G.region[i] < 0 && G.waterSize[-G.region[i]] > 120); if (s < 0) return 0; const sx = s % G.W, sy = (s / G.W) | 0, w = byReach(R, [4, 6, 9, 15, 24]), D = Math.min(34 + w * 0.7, dist(sx, sy, x, y) + 6 + w * 0.8), f = tideMap(sx, sy, w, D, byReach(R, TIDE_H)); let far = 0; for (let k = 1; k < f.q.length; k += 2) far = Math.max(far, f.q[k]);
  if (!S.floods) S.floods = []; S.floods.push(Object.assign(f, { x: sx + 0.5, y: sy + 0.5, T: 0, a: -9, k: 0, z: f.q.length, D: Math.max(3, far), v: 8 + w * 0.25, n: 0, up: 0, hit: {} })); addLog('golf', t ? `Een vloedgolf rolt op ${t.name} af` : 'Een vloedgolf rolt het land op', x, y, R > 5 ? 3 : 2); fx('wave', sx, sy);
  startle(x, y, w + 14, 9, 6); panic(sx, sy, 0, w + 12, 16, 90); for (const q of townsIn(x, y, Math.max(7, R))) later('slib', 4 + rnd(), q.x, q.y, { id: q.id }); const d = S.towns.filter(q => dist(q.x, q.y, sx, sy) < w + 22 && q.people.length > 7).sort((a, b) => dist2(a.x, a.y, sx, sy) - dist2(b.x, b.y, sx, sy))[0]; if (d && R > 2) later('dijk', 2 + rnd() * 2, sx, sy, { id: d.id, w: Math.min(16, w) }); return 1;
};
LATER.slib = q => { const t = S.tById.get(q.id); if (!t) return; t.fert = Math.max(t.fert, S.time + DAY * 5); if (fresh('slib' + t.id, 20)) addLog('aar', `De vloed liet vette klei achter: de akkers van ${t.name} doen het beter dan ooit`, t.x, t.y, 2); };
/* once bitten: the village lays a dike along the shore. It is real high ground, so a small flood no longer gets across */
LATER.dijk = q => {
  const t = S.tById.get(q.id); if (!t || t.people.length < 7 || !fresh('dijk' + t.id, 60)) return; const f = tideMap(q.x, q.y, q.w, 5, 160).q, elf = t.race === RACE_ELF, W = G.W; let n = 0; for (let k = 0; k < f.length; k += 2) { const i = f[k], a = f[k + 1], y = (i / W) | 0, x = i % W; let d = 9; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (inb(x + u, y + v)) { const z = Math.hypot(u, v), j = i + u + v * W; if (z < d && isWater(G.terr[j])) d = z; } if (d < 1.9 || d > 3.7 || isWater(G.terr[i]) || G.bld[i] || G.terr[i] >= T.HILL && G.terr[i] <= T.PEAK || G.pit && G.pit[i]) continue; if (elf) { if (!G.road[i] && !G.feat[i] && chance(0.55)) { setFeat(i, F.WILLOW, 120); n++; } continue; } const top = d > 2.3 && d < 3.3; G.elev[i] = Math.max(G.elev[i], top ? 128 : 116); if (G.feat[i] && G.feat[i] !== F.GRAVE) setFeat(i, 0, 0); if (G.terr[i] !== T.GRASS) setTerr(i, T.GRASS); if (top && !G.road[i] && d < 2.9) setRoad(i, 5); markChunk(i); n++; }
  G.dirtyE = G.dirtyB = true; if (n < 6) return; addLog(elf ? 'boom' : 'bouw', elf ? `${t.name} plant een rij wilgen langs de kust, tegen de golven` : `${t.name} legt een dijk aan. Zo'n golf komt er niet nog eens over`, q.x, q.y, 2); let c = 0; for (const p of t.people) if (isAdult(p) && !p.army && !p.trip && !p.inside && c < 10 && go(p, clampX(q.x + rint(7) - 3), clampY(q.y + rint(7) - 3), 'build', 0, 2, 3000)) c++;
};
/* the water reaches one tile; s = how hard it still hits */
function tideHit(f, i, a) {
  const X = i % G.W, Y = (i / G.W) | 0, s = clamp(1.12 - a / f.D, 0.15, 1); if (chance(0.10)) fx('splash', X + 0.5, Y + 0.5); if (isWater(G.terr[i])) return; if (G.burn[i]) { const z = S.fires.findIndex(p => p.x === X && p.y === Y); if (z >= 0) S.fires.splice(z, 1); G.burn[i] = 0; } G.scorch[i] = 0; G.dirtyB = true; if (G.terr[i] === T.ASH && chance(0.6)) setTerr(i, baseTerr(i)); const f1 = G.feat[i]; if (f1 && f1 !== F.IRON && f1 !== F.GOLD && f1 !== F.ROCK && f1 !== F.GRAVE && chance(isTree(f1) ? 0.24 * s : 0.7)) setFeat(i, isTree(f1) ? F.STUMP : 0, 0);
  const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.fire > 0) b.fire = 0; if (b && !f.hit[b.id]) { f.hit[b.id] = 1; if (b.type === 'field') { b.st = 0; b.gr = 0; b.vis = 1; } else if (b.type !== 'fire') { b.hp -= rrange(40, 130) * s * (b.tier >= 2 || b.race === RACE_DWARF ? 0.6 : 1); b.vis = 1; if (b.hp <= 0) { fx('dust', X + 0.5, Y + 0.5); removeBuilding(b, true); } } }
  near(X + 0.5, Y + 0.5, 0.8, false, p => { if (p.inside || p.held || f.hit['p' + p.id]) return; f.hit['p' + p.id] = 1; p.hp -= rrange(8, 40) * s * (p.hero ? 0.2 : 1); if (p.hp <= 0) return die(p, 'vloed'); const g = Math.atan2(p.y - f.y, p.x - f.x), x2 = p.x + Math.cos(g) * 1.8 * s, y2 = p.y + Math.sin(g) * 1.8 * s; if (walkable(x2, y2)) { p.x = x2; p.y = y2; } if (!p.army) runFrom(p, f.x, f.y, 14); else p.path = null; }); near(X + 0.5, Y + 0.5, 0.8, true, q => { if (q.k === 'draak' || beastFloats(q)) return; if (chance(0.3 * s)) killAnimal(q, true); else scare(q, f.x, f.y); });
}
/* a pit that lay under the wave keeps water for some years */
function tidePits(f) { const on = new Set(); for (let k = 0; k < f.q.length; k += 2) on.add(f.q[k]); for (const p of S.pits || []) { if (p.src || dist2(p.x, p.y, f.x, f.y) > (f.D + 30) * (f.D + 30)) continue; let n = 0; disc(p.x, p.y, p.r + 1.4, i => { if (on.has(i)) n++; }); if (n > p.r) landWet(p.x, p.y, 0.1, 34); } }
/* and leaves it again: mud and driftwood */
function tideDry(i) { if (isWater(G.terr[i]) || G.bld[i]) return; if (!G.road[i]) { G.wear[i] = Math.max(G.wear[i], 120 + rint(90)); G.dirtyB = true; if (!G.feat[i] && chance(0.012)) setFeat(i, F.STUMP, 0); else if (!G.feat[i] && chance(0.006) && G.terr[i] !== T.BEACH) setFeat(i, F.REED, 255); } }
function floodTick(dt) {
  const L = S.floods; if (!L || !L.length) return; for (const f of L) {
    if (!f.q) { f.end = 1; continue; } f.T += dt; const T1 = f.T - 3, q = f.q, k0 = f.k, z0 = f.z; f.a = T1 < 0 ? T1 * 3 : Math.min(f.D * 1.04, T1 / FLOWT); while (f.k < q.length && q[f.k + 1] <= f.a) { tideHit(f, q[f.k], q[f.k + 1]); f.k += 2; } if (!f.l && f.k >= q.length) { f.l = f.T + 3.5; tidePits(f); }
    if (f.l && f.T > f.l) { const lev = f.D - (f.T - f.l) / FLOWT; f.lev = lev; while (f.z > 0 && q[f.z - 1] > lev) { f.z -= 2; tideDry(q[f.z]); } if (f.z <= 0) f.end = 1; } f.up += dt; if ((k0 !== f.k || z0 !== f.z) && f.up > 0.2 * paceNow()) { f.up = 0; G.dirtyA = true; }
    f.n -= dt; if (f.n <= 0) { f.n = 0.8; const wet = new Set(); for (let k = 0; k < Math.min(f.k, f.z); k += 2) wet.add(q[k]); near(f.x, f.y, f.D + 26, false, p => { if (p.inside || p.held || p.path || !wet.has((p.y | 0) * G.W + (p.x | 0))) return; p.hp -= 3; if (p.hp <= 0) die(p, 'vloed'); else runFrom(p, f.x, f.y, 12); }); }
  } if (L.some(f => f.end)) { S.floods = L.filter(f => !f.end); G.dirtyA = true; }
}
TICKS.push(floodTick);

/* ------------------------------------------------------------------ people */
function nearestPerson(x, y, r = 2.6) { return nearest(x, y, r, false, p => !p.inside); }
/* one arrow: the person under the finger and whoever fits best nearby */
function godLove(x, y) {
  const p = tapPerson(x, y, 1.5); if (!p) return 0; if (!isAdult(p)) return -1; const ok = q => q.id !== p.id && isAdult(q) && !kin(p, q) && q.id !== p.spouse && !q.army; let q = nearest(p.x, p.y, 14, false, z => ok(z) && !z.spouse && z.male !== p.male && Math.abs(z.born - p.born) < YEAR * RACES[p.race].adult * 1.4) || nearest(p.x, p.y, 14, false, z => ok(z) && !z.spouse && z.male !== p.male) || nearest(p.x, p.y, 14, false, z => ok(z) && !z.spouse); if (!q) return -2;
  if (p.spouse) { const s = S.pById.get(p.spouse); if (s) { s.spouse = 0; s.mood = Math.max(5, s.mood - 35); s.grief = S.time + DAY; s.sched = null; life(s, `werd verlaten door ${p.name}`); } p.spouse = 0; life(p, 'verloor plots het hart aan een ander'); } marry(p, q); fx('love', p.x, p.y); fx('love', q.x, q.y); addLog('hart', `Getroffen door een liefdespijl: ${fullName(p)} en ${fullName(q)}`, p.x, p.y, 2, p.id); if (!p.path) { p.dir = q.x >= p.x ? 1 : -1; p.act = A.LOVE; p.t = 3; } later('kindje', 2 + rnd() * 2, p.x, p.y, { a: p.id, b: q.id }); return 1;
}
/* with a circle: everyone who is alone finds someone, the best matches first */
POWER.pijl = (x, y, R, t) => {
  if (R < 1) return godLove(x, y); fx('cupid', x, y, R); later('bloemen', 1 + rnd(), x, y, { r: clamp(R * 0.5, 4, 6.5), vorm: 'hart' }); const L = shuffle(touched(x, y, R, p => isAdult(p) && !p.spouse && !p.army && !p.trek && !p.prophet && ageOf(p) < RACES[p.race].life * 0.72)).slice(0, 260), C = []; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const v = fitScore(L[a], L[b]); if (v > 0) C.push([v, L[a], L[b]]); }
  C.sort((a, b) => b[0] - a[0]); let n = 0, one = null; for (const [, p, q] of C) { if (p.spouse || q.spouse || p.dead || q.dead) continue; p.love = q.love = 0; marry(p, q); fx('love', p.x, p.y); fx('love', q.x, q.y); if (!p.path && !p.inside) { p.act = A.LOVE; p.t = 3; } if (n < 24) later('kindje', 2 + rnd() * 3, p.x, p.y, { a: p.id, b: q.id }); one = one || [p, q]; n++; }
  if (n === 1) addLog('hart', `Getroffen door een liefdespijl: ${fullName(one[0])} en ${fullName(one[1])}`, x, y, 2, one[0].id); else if (n) addLog('hart', `Liefde hangt in de lucht: ${n} nieuwe paren${t ? ' in ' + t.name : ''}`, x, y, BIG(4)); if (n > 3 && t) { t.feast = Math.max(t.feast, DN + (HN > 18 ? 1 : 0)); } if (one) { for (const z of one) z.gl = S.time; joyNear(one[0].x, one[0].y, 12, 'liefde', 34); } return n || (touched(x, y, R).length ? -2 : 0);
};
LATER.kindje = q => { const a = S.pById.get(q.a), b = S.pById.get(q.b), w = a && b && (a.male ? b : a); if (!w || w.male || w.preg || !w.town || w.trip || w.army || a.spouse !== b.id || ageOf(w) > RACES[w.race].life * 0.56 || S.people.length > S.cap) return; if (chance(0.8)) { w.preg = S.time + DAY * (1.8 + rnd()); life(w, 'verwacht een kind van de grote liefde'); } };
function godHero(x, y, r = 2, who) { const p = who || tapPerson(x, y, r); if (!p) return 0; if (!isAdult(p)) return -1; p.hero = 1; p.bless = S.time + YEAR * 400; p.mhp = Math.max(p.mhp, 160); p.hp = p.mhp; p.skill = 1; p.brave = 1; p.sick = 0; p.life = Math.max(p.life, ageOf(p) + RACES[p.race].life * 0.9); p.title = p.title || pick(['de Gezegende', 'Hemelkind', 'de Onoverwinnelijke', 'de Lichtdrager', 'met de Gouden Hand']); fx('hero', p.x, p.y, 3); life(p, 'werd door de hemel tot halfgod verheven'); addLog('ster', `${fullName(p)} wordt een halfgod: ${p.title}`, p.x, p.y, 3, p.id); witness('zegen', p.x, p.y, 8, true); p.gl = S.time; joyNear(p.x, p.y, 12, 'held', 40); return 1; }
POWER.held = (x, y, R) => godHero(x, y, Math.max(1.4, Math.min(3, R)));
/* gold falls from the sky: joy now, envious neighbours later */
POWER.goudregen = (x, y, R, t) => {
  const L = touched(x, y, R), r = Math.max(1.2, R), by = new Map(); if (!L.length && !(R > 0 && t)) return 0; fx('gold', x, y, r); for (const p of L) { p.mood = Math.min(100, p.mood + 18); if (L.length < 9) life(p, 'raapte goud op dat uit de lucht viel'); if (p.town) by.set(p.town, (by.get(p.town) || 0) + 1); if (!p.inside && !p.path && !p.army && !p.foe && !p.trip) { p.act = A.GATHER; p.t = 2 + rnd() * 3; p.g = ''; } } if (!by.size && t) by.set(t.id, 4);
  for (const [id, n] of by) { const q = S.tById.get(id); if (!q) continue; q.gold = Math.min(Math.max(q.cap, q.gold), q.gold + Math.round(clamp(2 + n * 0.6, 3, 40))); if (n > 2) { addLog('munt', `Het regent goud in ${q.name}`, q.x, q.y, 2); later('afgunst', 3 + rnd() * 3, q.x, q.y, { id }); if (n > 4) later('goudbeeld', 2 + rnd() * 1.6, q.x, q.y, { id }); } } dropCoins(x, y, R); rejoice(L, 'goud', x, y, 26); if (L.length > 2) witness('zegen', x, y, r + 2, true); return Math.max(1, L.length);
};
LATER.afgunst = q => { const t = S.tById.get(q.id), r = t && realmOf2(t); if (!r || r.mini) return; for (const o of S.realms) { const L = o !== r && !o.mini && relIf(o.id, r.id); if (!L || !L.known || L.ally || (L.dist || 99) > 80) continue; addMod(o.id, r.id, 'afgunst om het goud', -9 - 8 * o.aggro, 0.98); if (o.aggro > 0.4) o.raidT = Math.min(o.raidT, S.time + DAY * 2); if (fresh('afgunst' + r.id, 15)) addLog('ruzie', `${RN(o)} kijkt met jaloerse ogen naar het goud van ${t.name}`, t.x, t.y, 2); } };
function godEclipse(x, y) { S.eclipse = S.time + 12; S.eclipse0 = S.time; let n = 0; for (const p of S.people) { if (p.inside || ageOf(p) < 5) continue; if (p.faith) p.dev = Math.min(100, p.dev + 18); else n++; p.mood = Math.max(5, p.mood - 6); if (!p.path && !p.army && !p.foe && chance(0.5)) { p.act = A.PRAY; p.t = 3 + rnd() * 4; p.g = 'pray'; } } fx('eclipse', x, y); addLog('zon', 'De zon verdwijnt aan een heldere hemel. Overal vallen mensen op hun knieën', x, y, 3); witness('ster', x, y, 30, true); return 1; }
POWER.eclips = (x, y) => ageNow() === 'nacht' ? ringOfFire(x, y) : godEclipse(x | 0, y | 0);
/* the hand: lift someone up and put them down somewhere else */
function handPick(x, y) { const p = nearestPerson(x, y, 1.6), a = p ? null : nearest(x, y, 1.6, true, q => q.k !== 'draak'); const o = p || a; if (!o) return null; if (p) { p.path = null; p.g = ''; p.foe = p.foeA = 0; p.act = A.PLAY; p.t = 999; } else { a.tx = -1; a.foe = a.foeA = 0; a.act = 0; a.t = 999; } o.held = 1; fx('pick', o.x, o.y); return { o, person: !!p }; }
function handMove(h, x, y) { h.o.x = clamp(x, 0.6, G.W - 0.6); h.o.y = clamp(y, 0.6, G.H - 0.6); }
function handDrop(h) {
  const o = h.o; o.held = 0; o.t = 0.8; o.act = 0; if (o.dead) return; if (o._s) { o.w = S.time + 0.6; rouse(o); } const i = (o.y | 0) * G.W + (o.x | 0), t = G.terr[i]; fx('drop', o.x, o.y);
  if (t === T.LAVA) { if (h.person) { o.hp = 0; die(o, 'lava'); } else killAnimal(o); return; } if (!G.cost[i] && !(o._s && (o._s.fly || beastOn(o._s, i)))) { const j = nearestTile(o.x, o.y, isWater(t) ? 4 : 6, q => G.cost[q] > 0); if (j < 0) { fx('splash', o.x, o.y); if (h.person) { o.hp = 0; die(o, 'verdronken'); } else killAnimal(o, true); return; } if (isWater(t)) fx('splash', o.x, o.y); o.x = j % G.W + 0.5; o.y = ((j / G.W) | 0) + 0.5; }
  if (h.person) { o.trip = null; o.path = null; o.g = ''; o.rs = -1; const tn = o.town && S.tById.get(o.town); if (!o.lifted) { o.lifted = 1; life(o, 'werd opgetild door een onzichtbare hand'); if (!o.faith && chance(0.5)) { const f = S.faiths.find(q => SYMBOLS[q.sym].k === 'oog'); if (f) { o.faith = f.id; o.dev = 70; } } else o.dev = Math.min(100, o.dev + 25); } if (tn && dist2(o.x, o.y, tn.x, tn.y) > 2500) { const nt = S.towns.filter(q => dist2(q.x, q.y, o.x, o.y) < 260)[0]; if (o.job !== 'vorst') { leaveTown(o); o.wait = S.time + 1.5; if (nt) joinTown(o, nt); } } }
}

const _godLand0 = godLand;
godLand = function (tool, cx, cy, r) { return tool === 'gum' ? godErase(cx, cy, r) : tool === 'laser' ? godAct('laser', cx, cy, typeof App !== 'undefined' ? App.REACH[App.reach].r : r) : _godLand0(tool, cx, cy, r); };
