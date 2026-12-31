'use strict';
/* What people do when something terrible comes from the sky. Before the blow they look up, point and run, the bells ring and the animals are off first. The blow throws whoever is near to the ground;
   far away they stand still and stare at the cloud. Afterwards they look for their family, put out fires, help the wounded to their feet, mourn at the edge of the crater, and leave in groups.
   S.awe [{id, at, k: what comes next (op, wijs, ren, staar, sta), x, y: where it happens, d: how far the danger reaches, b: 1 an ordinary bomb, 2 the atomic bomb, 3 the tsar bomb}] */
A.VAL = 41; A.WIJS = 42;
Object.assign(DOING, { kijkop: ['blijft stokstijf staan', 'kijkt met open mond naar de lucht'], omver: ['ligt op de grond', 'is omver geblazen en krabbelt overeind'], zoekt: ['zoekt tussen het puin naar familie', 'staat aan de rand van de krater en roept een naam'], draag: ['rent naar {o} toe', 'helpt {o} overeind'], steun: ['ondersteunt {o} op weg naar het dorp', 'zorgt voor {o}'] });
Object.assign(OWNTIME, { kijkop: 1, omver: 1, zoekt: 1, draag: 1, steun: 1 });
/* free to react: not in a battle, not at sea, not in the hand of the god */
const aweFree = p => !p.dead && !p.held && !p.foe && !p.foeA && !p.bt && !p.trek && ageOf(p) > 1.5 && !(p.inside && !S.bById.has(p.inside));
function awe(p, k, wait, q) { if (!S.awe) S.awe = []; if (S.awe.length < 900) S.awe.push({ id: p.id, at: S.time + wait, k, x: q.x, y: q.y, d: q.d, b: q.b }); }
/* something is falling: q {x, y, d: how far the danger reaches, see: how far it is seen, b, secs: until it lands, max: how many people react at most} */
function aweBefore(q) {
  const L = [], v = tempo(); near(q.x, q.y, q.see, false, (p, d) => { if (aweFree(p)) L.push([d, p]); }); L.sort((a, b) => a[0] - b[0]);
  for (const [d2, p] of L.slice(0, q.max)) { const d = Math.sqrt(d2); if (p.act === A.SLEEP && chance(d > q.d ? 0.7 : 0.25)) continue; awe(p, 'op', (0.1 + rnd() * Math.min(2.2, q.secs * 0.4) + d * 0.004) * v, q); }
  for (const t of S.towns) { const d = dist(t.x, t.y, q.x, q.y); if (d > q.see || t.people.length < 5) continue; if (d < q.d * 2) t.alarm = Math.max(t.alarm, S.time + (q.secs + 5) * v); if (t.people.length > 9 && d < q.d * 2.4) fx('klok', t.x + 0.5, t.y + 0.5); }
  near(q.x, q.y, q.d * 1.2, true, a => { if (a.k !== 'draak' && !a.held && chance(0.75)) scare(a, q.x, q.y); });
}
function aweStep(q) {
  const p = S.pById.get(q.id); if (!p || !aweFree(p) || p.trip || p.army) return; const v = tempo(), look = secs => { dropGoal(p); if (p.inside) p.inside = 0; p.nap = null; p.dir = q.x >= p.x ? 1 : -1; p.g = 'kijkop'; act(p, A.IDLE, secs * v); }, d = dist(p.x, p.y, q.x, q.y);
  if (q.k === 'op') { look(1.6); return awe(p, chance(0.4) ? 'wijs' : d < q.d ? 'ren' : 'staar', (0.4 + rnd() * 0.8) * v, q); }
  if (q.k === 'wijs') { look(1.2); p.act = A.WIJS; return awe(p, d < q.d ? 'ren' : 'staar', (0.7 + rnd() * 0.5) * v, q); }
  if (q.k === 'staar') { look(4 + rnd() * 6); if (chance(0.25) && isAdult(p)) p.act = A.PRAY; return; }
  /* ren, sta: a child runs to its mother or father when they are near, everybody else away from it */
  const ma = !isAdult(p) && ageOf(p) > 2 && (S.pById.get(p.ma) || S.pById.get(p.pa)); if (ma && !ma.dead && !ma.inside && dist2(ma.x, ma.y, p.x, p.y) < 150 && chance(0.5)) { dropGoal(p); if (go(p, ma.x | 0, ma.y | 0, 'omhels', ma.id, 1, 300)) { p.oth = ma.id; return; } } if (!runFrom(p, q.x, q.y, clamp(q.d * 0.45, 9, 26))) look(2);
}
/* the shock wave passes somebody who survives it; z = how strong it still is, 0..1. Returns true when this person was reached by it */
function aweHit(p, z, q) {
  if (!aweFree(p) || p.army || p.trip) return false; const v = tempo(); if (z < 0.05) { awe(p, 'staar', rnd() * v, q); return true; } p.inside = 0; dropGoal(p); p.nap = null; p.g = 'omver'; const s = (1.2 + rnd() * 2.4 + z * 2) * v; act(p, A.VAL, s); awe(p, 'sta', s * 0.9, q); return true;
}
/* some hours later: family first, then the fires and the wounded, and some stand at the edge and call a name */
LATER.naklap = q => {
  const f = falloutOf(q); if (!f) return; const L = [], W = [], R = f.r + 22, fires = S.fires.filter(g => dist2(g.x, g.y, f.x, f.y) < R * R); near(f.x, f.y, R, false, p => { if (!aweFree(p) || p.army || p.trip || ageOf(p) < 4) return; if (p.hp < p.mhp * 0.55) W.push(p); else L.push(p); }); let n = 0, z = 0, w = 0;
  for (const p of shuffle(L)) {
    if (n > 130) break; const here = o => o && !o.dead && !o.inside && !o.army && !o.trip && dist2(o.x, o.y, p.x, p.y) < 900, s = p.spouse && S.pById.get(p.spouse), who = here(s) ? s : p.kids.map(k => S.pById.get(k.id)).find(here); p.nap = null;
    if (isAdult(p) && w < W.length && w < 26 && chance(0.5)) { const o = W[w++]; dropGoal(p); if (go(p, o.x | 0, o.y | 0, 'draag', o.id, 1, 900)) { p.oth = o.id; n++; continue; } }
    if (who && chance(0.5)) { dropGoal(p); if (go(p, who.x | 0, who.y | 0, 'omhels', who.id, 1, 700)) { p.oth = who.id; n++; continue; } }
    if (fires.length && isAdult(p) && chance(0.4)) { let b = null, bd = 700; for (const g of fires) { const d = dist2(g.x, g.y, p.x, p.y); if (d < bd) { bd = d; b = g; } } if (b) { dropGoal(p); if (go(p, b.x, b.y, 'douse', b.y * G.W + b.x, 2, 700)) { n++; continue; } } }
    if (p.grief > 0 && z < 40 || z < 8) { const a = Math.atan2(p.y - f.y, p.x - f.x) + rrange(-0.4, 0.4), r = f.c * 1.12 + 1 + rnd() * 2, i = nearestTile(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 6, j => G.cost[j] > 0 && !isWater(G.terr[j])); if (i >= 0) { dropGoal(p); if (go(p, i % G.W, (i / G.W) | 0, 'zoekt', f.id, 1, 1800)) { n++; z++; } } }
  }
};
/* a whole group leaves together for a village that is still whole */
LATER.uittocht = q => {
  const f = falloutOf(q); if (!f) return; let k = 0; for (const t of S.towns.slice()) {
    if (k > 3 || dist2(t.x, t.y, f.x, f.y) > f.r * f.r || t.people.length < 8 || t.siege) continue; const o = refuge(t, f); if (!o) continue; const out = new Set(); for (const p of shuffle(t.people.slice())) { if (out.size > clamp(t.people.length * 0.28, 4, 28)) break; if (!isAdult(p) || p.army || p.trip || p.job === 'vorst' || p.job === 'leider' || p.held) continue; for (const m of famOf(p, t)) out.add(m); }
    if (out.size < 4) continue; k++; for (const p of out) moveTo(p, t, o, isAdult(p) ? `trok met een hele stoet mee naar ${o.name}, weg van de as` : ''); addLog('vlag', `Uit ${t.name} trekken ${out.size} mensen ${out.size > 11 ? 'in een lange stoet' : 'samen'} naar ${o.name}, met alles wat ze kunnen dragen`, t.x, t.y, 2);
  }
};
/* the nearest village outside the sick land that would take them in */
function refuge(t, f) { return S.towns.filter(q => q !== t && dist2(q.x, q.y, f.x, f.y) > f.r * f.r && !q.siege && (q.race === t.race || affinity(q.race, t.race) > 5) && mayVisit(t, q) && G.region[q.y * G.W + q.x] === G.region[t.y * G.W + t.x]).sort((a, b) => dist2(a.x, a.y, t.x, t.y) - dist2(b.x, b.y, t.x, t.y))[0] || null; }
Object.assign(GOALS, {
  kijkop: { at(p) { act(p, A.IDLE, 1); }, end() { /* and life goes on */ } }, omver: { at(p) { act(p, A.VAL, 1); }, end(p) { p.mood = Math.max(5, p.mood - 4); } },
  zoekt: { at(p) { act(p, A.MOURN, 6 + rnd() * 6); }, end(p) { p.grief = Math.max(0, p.grief - DAY * 0.2); if (chance(0.25)) { const f = (S.fallout || []).find(q => q.id === p.gi); life(p, f && f.gone ? `riep dagenlang namen aan de rand van de krater van ${f.gone}` : 'zocht dagenlang tussen het puin'); } } },
  draag: { at(p) { const o = S.pById.get(p.gi); if (!o || o.dead) return giveUp(p); p.oth = o.id; act(p, A.HEAL, 3.5); if (aweFree(o) && !o.army && !o.trip) { dropGoal(o); o.g = 'omver'; act(o, A.VAL, 4); } }, end(p) { const o = S.pById.get(p.gi), t = p.town && S.tById.get(p.town); if (!o || o.dead) return; o.hp = Math.min(o.mhp, o.hp + o.mhp * 0.4); o.mood = Math.min(100, o.mood + 8); if (chance(0.4)) life(o, `werd na de klap overeind geholpen door ${p.name}`); if (!t || p.path) return; const X = clampX(t.x + rint(5) - 2), Y = clampY(t.y + 1 + rint(3)); if (go(p, X, Y, 'steun', o.id, 2, 1500)) { p.oth = o.id; if (aweFree(o) && !o.army && !o.trip) { dropGoal(o); if (go(o, X, Y, 'steun', p.id, 2, 1500)) o.oth = p.id; } } } },
  steun: { at(p) { act(p, A.SIT, 5 + rnd() * 4); }, end(p) { p.mood = Math.min(100, p.mood + 3); } },
});
TICKS.push(() => { const L = S.awe; if (!L || !L.length) return; const now = []; S.awe = L.filter(q => { if (S.time < q.at) return true; now.push(q); return false; }); for (const q of now) aweStep(q); });
/* the rulers of the world dread the god who can do this */
function dread(x, y, r, n) { for (const o of S.realms) { if (o.alive === false || o.mini) continue; const c = S.tById.get(o.cap) || townsOf(o)[0]; if (!c) continue; const d = dist(c.x, c.y, x, y); if (d < r) o.fear = clamp((o.fear || 0) + n * (1 - 0.6 * d / r), 0, 100); } }
