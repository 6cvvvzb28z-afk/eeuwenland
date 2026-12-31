'use strict';
/* What stays of the good powers, long after the light has gone: a bed of flowers in the shape of a sun or a heart, a spring that heals, a school after a flash
   of insight, a statue of gold, a rainbow after the rain. And two wonders: an island that rises from the sea, and a comet the whole world talks about.
   State in S: S.beds [{x, y, r, v: shape, t}], S.springs [{x, y, t}], S.bows [{x, y, r, t0, until}], S.comet {t0, until}. The pictures are in 68_blasts.js. */

/* the best open spot near a place where a circle of r tiles is as good as free: [x, y], or null */
function openSpot(x, y, r, far, min = 0.72) {
  const W = G.W, ok = i => !G.bld[i] && !G.road[i] && !isWater(G.terr[i]) && G.terr[i] < T.HILL && !(G.pit && G.pit[i]) && G.feat[i] !== F.GRAVE && !(G.str && G.str[i]); let b = null, bs = -1e9; const n = RING.upto(Math.min(30, far));
  for (let k = 0; k < n; k += k < 40 ? 1 : 3) { const X = (x | 0) + RING.dx[k], Y = (y | 0) + RING.dy[k]; if (X < r + 2 || Y < r + 2 || X > W - r - 3 || Y > G.H - r - 3 || !ok(Y * W + X)) continue; let a = 0, m = 0, tr = 0; disc(X + 0.5, Y + 0.5, r, i => { m++; if (ok(i)) { a++; if (isTree(G.feat[i])) tr++; } }); const q = a / Math.max(1, m); if (q < min) continue; const s = q * 10 - tr / m * 5 - Math.hypot(RING.dx[k], RING.dy[k]) * 0.16; if (s > bs) { bs = s; b = [X, Y]; } } return b;
}
/* u and v run from -1 to 1 over the bed; true = a flower stands there */
const BEDS = {
  zon: (u, v) => { const r = Math.hypot(u, v); return r < 0.36 || (r > 0.52 && r < 1 && Math.cos(Math.atan2(v, u) * 8) > 0.35); },
  hart: (u, v) => { const x = u * 1.22, y = 0.16 - v * 1.2, q = x * x + y * y - 1; return q * q * q - x * x * y * y * y <= 0; },
};
LATER.bloemen = q => {
  const s = openSpot(q.x, q.y, q.r, 16, 0.6); if (!s) return LATER.bloei({ x: q.x, y: q.y, r: q.r }); const [cx, cy] = s; let n = 0;
  disc(cx + 0.5, cy + 0.5, q.r * 1.05, (i, X, Y) => { if (G.bld[i] || G.road[i] || isWater(G.terr[i]) || G.terr[i] >= T.HILL || G.feat[i] === F.GRAVE) return; const on = BEDS[q.vorm]((X - cx) / q.r, (Y - cy) / q.r); if (G.feat[i] && G.feat[i] < F.IRON) setFeat(i, 0, 0); if (!on) return; if (G.terr[i] === T.FOREST) setTerr(i, T.GRASS); G.wear[i] = 0; n++; }); G.dirtyB = true; if (!S.beds) S.beds = []; S.beds.push({ x: cx + 0.5, y: cy + 0.5, r: q.r, v: q.vorm, t: S.time }); if (S.beds.length > 20) S.beds.shift(); fx('ripe', cx + 0.5, cy + 0.5, 1);
  const t = townsIn(cx, cy, 12)[0]; if (n > 9 && t && fresh('bloemen' + t.id, 6)) addLog(q.vorm === 'hart' ? 'hart' : 'bloem', `Bij ${t.name} bloeit een veld in de vorm van een ${q.vorm}. Niemand heeft het gezaaid`, cx, cy, 2);
};
/* a spring wells up where the sick were healed */
LATER.bron = q => {
  const s = openSpot(q.x, q.y, 2, 14, 0.8); if (!s) return; if ((S.springs || []).some(b => dist2(b.x, b.y, s[0], s[1]) < 200)) return; const [cx, cy] = s, t = townsIn(cx, cy, 14)[0]; if (!S.springs) S.springs = [];
  disc(cx + 0.5, cy + 0.5, 1.45, (i, X, Y, d) => { if (G.feat[i]) setFeat(i, 0, 0); if (d < 1.1) { G.elev[i] = Math.max(98, G.elev[i] - 2); setTerr(i, T.LAKE); landShoo(i); } }); disc(cx + 0.5, cy + 0.5, 3.1, i => { if (!isWater(G.terr[i]) && !G.feat[i] && !G.bld[i] && !G.road[i] && G.terr[i] < T.HILL && chance(0.55)) setFeat(i, chance(0.35) ? F.REED : F.FLOWER, 255); }, 1.45); G.dirtyE = true;
  S.springs.push({ x: cx + 0.5, y: cy + 0.5, t: S.time }); if (S.springs.length > 24) S.springs.shift(); fx('splash', cx + 0.5, cy + 0.5); if (t) addLog('zegen', `Bij ${t.name} ontspringt een bron. Wie ervan drinkt, wordt zelden nog ziek`, cx, cy, 2);
};
DAILY.push(() => { const L = S.springs; if (!L || !L.length) return; for (let k = L.length - 1; k >= 0; k--) { const b = L[k]; if (!isWater(G.terr[(b.y | 0) * G.W + (b.x | 0)])) { L.splice(k, 1); continue; } near(b.x, b.y, 15, false, p => { if (p.sick && chance(0.6)) { p.sick = 0; p.hp = Math.max(p.hp, p.mhp * 0.7); life(p, 'dronk uit de bron en werd beter'); } p.imm = Math.max(p.imm, S.time + DAY * 2); p.mood = Math.min(100, p.mood + 1); }); } });
/* a flash of insight becomes a school, or a clever invention */
const INVENT = ['een ploeg die half zo zwaar trekt', 'een molen die ook bij weinig wind draait', 'een kalender die de winter voorspelt', 'een bril van geslepen steen', 'een kraan die drie mannen vervangt', 'een kompas van zeilsteen', 'een put met een emmer aan een wiel', 'een klok die op water loopt', 'een oven die niet rookt', 'een kar met een rem'];
LATER.inval = q => {
  const t = S.tById.get(q.id); if (!t || t.people.length < 5) return; if (t.people.length > 13 && !t.blds.some(b => b.type === 'school') && BT.school && startB(t, 'school')) { addLog('boek', `${t.name} bouwt een school, vol nieuwe gedachten`, t.x, t.y, 2); return; }
  const p = t.people.filter(z => isAdult(z) && !z.army).sort((a, b) => b.know - a.know)[0]; if (!p) return; const v = pick(INVENT); give(t, 'tools', 6); t.fert = Math.max(t.fert, S.time + DAY * 4); p.know += 12; p.mood = Math.min(100, p.mood + 15); life(p, `bedacht ${v}`); fx('idea', p.x, p.y); addLog('boek', `In ${t.name} bedenkt ${fullName(p)} ${v}`, p.x, p.y, 2, p.id);
};
/* the gold from heaven becomes a statue on the square */
LATER.goudbeeld = q => { const t = S.tById.get(q.id); if (!t || t.people.length < 7 || !BT.statue || t.blds.filter(b => b.type === 'statue').length > 1) return; const i = nearestTile(t.x, t.y, 9, (j, X, Y) => dist2(X, Y, t.x, t.y) > 3 && !G.bld[j] && TERR[G.terr[j]].build && G.cost[j] > 0 && G.road[j] !== 3 && !(G.str && G.str[j] > 1 && G.str[j] !== 4)); if (i < 0) return; if (G.feat[i]) setFeat(i, 0, 0); addBuilding('statue', i % G.W, (i / G.W) | 0, t, { done: true }); addLog('beeld', `${t.name} giet een beeld van het goud uit de hemel`, i % G.W, (i / G.W) | 0, 2); };
/* so much bread: a new barn */
{ const f = LATER.overvloed; LATER.overvloed = q => { f(q); const t = S.tById.get(q.id); if (t && t.people.length > 8 && t.food > t.eat * 4 && t.blds.filter(b => b.type === 'store').length < 1 + t.people.length / 30) startB(t, 'store'); }; }

/* ------------------------------------------------------------------ a rainbow, when the sun comes back after rain */
function rainbow(x, y, r) { if (DARK > 0.3 || (S.frost || 0) > 0.6) return; if (!S.bows) S.bows = []; S.bows.push({ x, y, r, t0: S.time, until: S.time + 16 * clamp(tempo(), 1, 12) }); if (S.bows.length > 5) S.bows.shift(); near(x, y, r + 6, false, p => { p.mood = Math.min(100, p.mood + 7); if (!p.inside && !p.path && !p.army && !p.foe && chance(0.35)) { p.act = A.IDLE; p.t = 3 + rnd() * 3; p.g = ''; } }); const t = townsIn(x, y, r)[0]; if (t && fresh('regenboog' + t.id, 8)) addLog('zon', `Een regenboog staat boven ${t.name}`, x, y, 1); }
let _wet = 0;
TICKS.push(dt => { const w = S.weather.rain, L = S.bows; if (w > 0.35) _wet = Math.min(20, _wet + dt); else if (w < 0.08 && _wet > 0) { if (_wet > 8 && S.towns.length && chance(0.5)) { const t = S.towns[rint(S.towns.length)]; rainbow(clampX(t.x + rint(13) - 6), clampY(t.y + rint(9) - 4), 9 + rnd() * 5); } _wet = 0; } if (L && L.length && S.time > L[0].until) L.shift(); });
