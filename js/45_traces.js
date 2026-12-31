'use strict';
/* What stays behind after a flood, a quake and a volcano: small things, but for good. A ship that the wave put down in the meadows, a post that shows how high the water came,
   a canyon with a name and an echo, houses that learned to bend, and a bath at the foot of the volcano that never gets cold.
   S.marks [{id, k: schip | paal | kloof | bad, x, y, t: since when, n: name}]; schip: r = whose ship, realm, v = kind of ship, dir, st 1 = somebody lives in it; bad: v = id of the volcano; t.brace = until when the houses of a town bend with a quake.
   The pictures are in 69_scars.js */
const KLOOFN = ['de Lange Scheur', 'de Reuzenstap', 'de Bittere Kloof', 'de Fluisterkloof', 'de Zwarte Spleet', 'de Drakenbeet', 'de Gebroken Aarde', 'de Donderkloof'];
function markAdd(m) { if (!S.marks) S.marks = []; m.id = S.nid++; m.t = S.time; m.x = Math.round(m.x * 100) / 100; m.y = Math.round(m.y * 100) / 100; S.marks.push(m); const L = S.marks.filter(q => q.k === m.k); if (L.length > 7) S.marks.splice(S.marks.indexOf(L[0]), 1); return m; }
const markTile = m => clampY(m.y) * G.W + clampX(m.x), markTown = (x, y, r, n = 7) => { let t = null, bd = r * r; for (const q of S.towns) { const d = dist2(q.x, q.y, x, y); if (d < bd && q.people.length >= n) { bd = d; t = q; } } return t; };

/* ---- the flood: where the ship and the post will stand is chosen from the tiles that the water reaches */
{ const f = POWER.vloed; POWER.vloed = (x, y, R, t) => {
  const n = f(x, y, R, t), q = n > 0 && S.floods && S.floods[S.floods.length - 1]; if (!q || !q.q || R < 3) return n; const W = G.W, free = (i, r) => { let c = 0; disc(i % W + 0.5, ((i / W) | 0) + 0.5, r, j => { if (G.bld[j] || G.road[j] || isWater(G.terr[j]) || G.str && G.str[j] || G.terr[j] >= T.HILL && G.terr[j] <= T.PEAK || G.pit && G.pit[j]) c++; }); return !c; }; let ship = -1, bs = -1e9, post = -1, pt = 0, far = 0;
  for (let k = 0; k < q.q.length; k += 2) { const i = q.q[k], a = q.q[k + 1], X = i % W, Y = (i / W) | 0; if (isWater(G.terr[i]) || G.bld[i] || G.road[i]) continue; const own = S.tById.get(G.own[i]);
    if (R > 10 && k % 6 === 0 && a > q.D * 0.45) { const s = hash2(i, 5) * 9 - (own ? Math.abs(dist(own.x, own.y, X, Y) - 13) * 0.7 : 9) - tooNearShip(X, Y); if (s > bs && free(i, 2.6)) { bs = s; ship = i; } }
    if (own && a > far && own.people.length > 11 && dist2(own.x, own.y, X, Y) < 170 && !G.feat[i] && [1, -1, W, -W].some(d => G.road[i + d] || G.str && G.str[i + d] === 4)) { far = a; post = i; pt = own.id; } }
  if (ship >= 0 || post >= 0) later('hoogwater', (q.D * 1.7 + 9) / DAY, q.x, q.y, { ship, post, town: pt, w: R }); return n; }; }
const tooNearShip = (x, y) => (S.marks || []).some(m => m.k === 'schip' && dist2(m.x, m.y, x, y) < 900) ? 40 : 0;
LATER.hoogwater = q => {
  const W = G.W, dry = i => i >= 0 && !G.bld[i] && !isWater(G.terr[i]) && !(G.pit && G.pit[i]);
  if (dry(q.ship)) {
    const x = q.ship % W + 0.5, y = ((q.ship / W) | 0) + 0.5, t = markTown(x, y, 40, 5); let b = null, bd = (q.w + 26) ** 2; for (const s of S.boats || []) { const d = dist2(s.x, s.y, q.x, q.y); if (d < bd && !s.hid && s.st !== 'bouw' && s.k !== 'visser') { bd = d; b = s; } }
    disc(x, y, 1.6, i => { if (G.feat[i] && G.feat[i] !== F.GRAVE) setFeat(i, 0, 0); }); const m = markAdd({ k: 'schip', x, y, r: b ? b.r : t ? t.race : 0, realm: b ? b.realm : t ? t.realm : 0, v: b ? b.k : 'koopman', n: b ? b.n : '', dir: chance(0.5) ? 1 : -1 });
    if (b) { const n = b.n; for (const id of b.crew) { const p = S.pById.get(id); if (p) { p.x = x + rrange(-1.5, 1.5); p.y = y + 1.4; if (chance(0.7)) life(p, `werd met schip en al het land in gespoeld`); } } dropBoat(b); addLog('golf', `De golf tilt ${n.replace(/^De /, 'de ')} over de duinen en zet het schip neer in het land${t ? ' bij ' + t.name : ''}. De bemanning klimt eruit, bleek maar heel`, x, y, BIG(4)); }
    else { m.n = shipName(m.r, 'koopman'); if (t) addLog('golf', `De golf zet een oud schip neer midden in het land bij ${t.name}. Niemand krijgt het nog naar zee`, x, y, BIG(4)); } later('scheepshuis', YEAR / DAY * (3 + rnd() * 4), x, y, { id: m.id });
  }
  const t = S.tById.get(q.town); if (dry(q.post) && !G.road[q.post] && t && !(S.marks || []).some(m => m.k === 'paal' && dist2(m.x, m.y, t.x, t.y) < 400)) { markAdd({ k: 'paal', x: q.post % W + 0.5, y: ((q.post / W) | 0) + 0.7, n: '' }); addLog('golf', `In ${t.name} staat nu een paal met een streep: tot hier kwam het water`, q.post % W, (q.post / W) | 0, 2); }
};
LATER.scheepshuis = q => { const m = (S.marks || []).find(z => z.id === q.id); if (!m || m.st) return; const t = markTown(m.x, m.y, 40); if (!t) return; m.st = 1; const o = t.people.find(p => p.job === 'vis' && ageOf(p) > 30) || t.people.find(p => p.job === 'oud'); if (o) life(o, 'ging wonen in het schip op het droge'); addLog('huis', `In het schip op het droge bij ${t.name} woont nu ${o ? o.name : 'een oude visser'}. Elke avond brandt er licht`, m.x, m.y, 2, o ? o.id : 0); };

/* ---- the quake: a canyon gets a name, and carpenters learn */
{ const f = POWER.beving; POWER.beving = (x, y, R, t) => { const n = f(x, y, R, t), r = POWER_RING.beving(R); if (R > 10) later('kloofnaam', 2 + rnd(), x, y, { r }); if (R > 0) later('schoor', 2.5 + rnd(), x, y, { r }); return n; }; }
LATER.kloofnaam = q => { let n = 0, sx = 0, sy = 0; disc(q.x + 0.5, q.y + 0.5, q.r, (i, x, y) => { if (G.pit[i] === 1) { n++; if (hash2(x, y) < 0.2 || !sx) { sx = x; sy = y; } } }); if (n < 25 || (S.marks || []).some(m => m.k === 'kloof' && dist2(m.x, m.y, q.x, q.y) < 400)) return; const used = new Set((S.marks || []).map(m => m.n)), a = KLOOFN.filter(z => !used.has(z)); if (!a.length) return; const m = markAdd({ k: 'kloof', x: sx + 0.5, y: sy + 0.5, n: pick(a) }); addLog('land', `De scheur door het land heet nu ${m.n}. Kinderen roepen erin en wachten op de echo`, m.x, m.y, 2.4); };
LATER.schoor = q => { for (const t of S.towns) { if (t.people.length < 7 || t.brace > S.time || dist2(t.x, t.y, q.x, q.y) > q.r * q.r) continue; t.brace = S.time + YEAR * 30; if (fresh('schoor', 6)) addLog('hand', `In ${t.name} zetten ze schuine balken in de huizen. Bij de volgende schok buigen ze mee`, t.x, t.y, 2); } };

/* ---- the volcano: a warm bath at its foot, on the side of the nearest village */
{ const f = godVolcano; godVolcano = function (x, y, size) { const n = f(x, y, size), v = volcAt(x, y, 14); if (v) later('warmbad', YEAR / DAY * (0.6 + rnd() * 0.7), v.x, v.y, { id: v.id, z: 0 }); return n; }; }
/* a quiet place between the mountain and the village: no house, road, pen or water within three tiles, and fairly level */
function bathSpot(v, t, a, d) {
  let b = null, bs = -1e9; for (let k = 0; k < 90; k++) { const g = a + rrange(-1, 1) * (k < 45 ? 0.7 : 2.4), r = d + rnd() * 14, x = Math.round(v.x + Math.cos(g) * r), y = Math.round(v.y + Math.sin(g) * r); if (x < 8 || y < 8 || x > G.W - 9 || y > G.H - 9) continue; let bad = 0, lo = 255, hi = 0; disc(x + 0.5, y + 0.5, 3.6, i => { if (G.bld[i] || G.road[i] || G.str && G.str[i] || isWater(G.terr[i]) || G.terr[i] >= T.MOUNTAIN && G.terr[i] <= T.PEAK || G.terr[i] === T.LAVA || G.pit && G.pit[i] || G.feat[i] === F.GRAVE || penAt(i)) bad = 1; if (G.elev[i] < lo) lo = G.elev[i]; if (G.elev[i] > hi) hi = G.elev[i]; }); if (bad) continue; const s = -(hi - lo) * 0.4 - (t ? Math.abs(dist(t.x, t.y, x, y) - 12) : 0) - (r - d) * 0.3; if (s > bs) { bs = s; b = [x, y]; } } return b;
}
LATER.warmbad = q => {
  const v = (S.volcs || []).find(z => z.id === q.id); if (!v || (S.marks || []).some(m => m.k === 'bad' && dist2(m.x, m.y, v.x, v.y) < 1600)) return; if (v.t > 0) { if (q.z < 9) later('warmbad', 1, q.x, q.y, { id: q.id, z: q.z + 1 }); return; }
  const t = markTown(v.x, v.y, 60, 5), a = t ? Math.atan2(t.y - v.y, t.x - v.x) : rnd() * 6.283, s = bathSpot(v, t, a, 7 + 7 * (v.k || 1)); if (!s) return; const [cx, cy] = s;
  disc(cx + 0.5, cy + 0.5, 3.1, (i, X, Y, d3) => { const d2 = d3 + (hash2(X * 3, Y * 5) - 0.5) * 0.9; if (G.feat[i]) setFeat(i, 0, 0); if (d2 < 1.95) { G.elev[i] = Math.max(98, G.elev[i] - 2); setTerr(i, T.LAKE); landShoo(i); } else if (d2 < 2.9 && hash2(X, Y) < 0.55 && !G.bld[i] && !G.road[i]) setFeat(i, F.ROCK, 255); }); G.dirtyE = true; markAdd({ k: 'bad', x: cx + 0.5, y: cy + 0.5, v: v.id, n: '' }); fx('steam', cx + 0.5, cy + 0.5);
  addLog('zegen', t ? `Aan de voet van ${v.name} borrelt heet water op. ${t.name} heeft nu een bad dat nooit koud wordt` : `Aan de voet van ${v.name} borrelt heet water op. De dieren hebben het al gevonden`, cx, cy, BIG(4));
};

/* ---- every day some people go there, and what is built over or blown away is gone */
Object.assign(DOING, { echo: ['loopt naar de rand van de kloof', 'roept in de kloof en luistert'], speelschip: ['rent naar het oude schip', 'is kapitein van het schip op het droge'], baden: ['is op weg naar het warme bad', 'zit met de voeten in het warme water'] }); Object.assign(OWNTIME, { echo: 1, speelschip: 1, baden: 1 });
Object.assign(GOALS, {
  echo: { at(p) { act(p, A.TALK, 5 + rnd() * 3); }, end(p) { p.mood = Math.min(100, p.mood + 6); if (chance(0.12)) life(p, 'riep in de kloof en hoorde een stem terug'); } },
  speelschip: { at(p) { act(p, A.PLAY, 8 + rnd() * 8); }, end(p) { p.mood = Math.min(100, p.mood + 9); if (chance(0.1)) life(p, 'was een middag lang kapitein van het schip op het droge'); } },
  baden: { at(p) { act(p, A.SIT, 9 + rnd() * 9); }, end(p) { p.mood = Math.min(100, p.mood + 10); if (p.sick && chance(0.5)) p.sick = 0; if (chance(0.06)) life(p, 'zat tot de schemering in het warme bad'); } },
});
const MARKGO = { schip: ['speelschip', 4, 26], kloof: ['echo', 3, 30], bad: ['baden', 6, 34] };
DAILY.push(() => {
  const L = S.marks; if (!L || !L.length) return; S.marks = L.filter(m => { if (m.k === 'kloof') return true; const i = markTile(m); return !G.bld[i] && !(G.pit && G.pit[i] === 1) && isWater(G.terr[i]) === (m.k === 'bad'); });
  for (const m of S.marks) { if (m.k === 'bad') warm(m.x, m.y, 4.6, 127, 2.2, 'bad' + m.id); if (MARKGO[m.k]) later('uitje', (0.42 + rnd() * 0.25), m.x, m.y, { id: m.id }); }
});
LATER.uitje = q => {
  const m = (S.marks || []).find(z => z.id === q.id); if (!m) return; const [g, n0, r] = MARKGO[m.k], t = markTown(m.x, m.y, r); if (!t || t.siege) return; let n = 0, z = 0; const W = G.W;
  for (const p of shuffle(t.people.slice())) { if (n >= n0 || z++ > 60) break; if (!aweFree(p) || p.army || p.trip || p.foe || p.act === A.SLEEP || p.job === 'vorst' || ageOf(p) < 4 || (m.k !== 'bad') === isAdult(p)) continue; const a = rnd() * 6.283, d = m.k === 'bad' ? 2.3 : 1.9, i = nearestTile(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d * 0.8, 4, j => G.cost[j] > 0 && !isWater(G.terr[j]) && !(m.k === 'kloof' && G.pit[j])); if (i < 0) continue; dropGoal(p); p.inside = 0; if (go(p, i % W, (i / W) | 0, g, m.id, 1, 2600)) n++; }
};
