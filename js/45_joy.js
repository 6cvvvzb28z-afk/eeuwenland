'use strict';
/* What people do when something beautiful comes from the sky. They come outside, look up, cheer, kneel, dance hand in hand in a ring, fall into each other's arms,
   and then run to tell whoever did not see it. After gold rain they pick the coins off the ground, one by one.
   S.glee [{id, at, k, z: 0 come out, 1 react, 2 tell, r, n, c}], S.rings [{id, x, y, r, t0, until, ids, w}], S.coins [{id, x, y, t}]. p.gl = when this person last saw a wonder. */
Object.assign(DOING, {
  reidans: ['rent naar de kring', 'danst hand in hand in het rond'], juich: ['rent joelend rond', 'springt van plezier'], omhels: ['rent op {o} af', 'valt {o} in de armen'], vertel: ['rent om het aan {o} te vertellen', 'vertelt {o} wat er net gebeurde'],
  munt: ['rent achter een gouden munt aan', 'raapt een gouden munt op'], warmte: ['loopt naar een warme plek', 'warmt zich waar de sneeuw is gesmolten'], sneeuwpret: ['rent naar de sneeuw', 'gooit sneeuwballen'], boogvoet: ['rent naar het einde van de regenboog', 'zoekt de pot met goud'],
});
Object.assign(OWNTIME, { reidans: 1, juich: 1, omhels: 1, vertel: 1, munt: 1, warmte: 1, sneeuwpret: 1, boogvoet: 1 });          /* nobody looks at the clock now */
/* ring = how many dance in the ring; then the shares of the others: cheer, kneel, embrace, sit, talk; tell = who runs off to tell it; doe = the line in somebody's life */
const JOY = {
  licht: { ring: 14, w: [4, 4, 2, 0, 1], tell: 0.4, doe: 'danste in een warm licht uit de hemel' }, beter: { ring: 0, w: [3, 2, 6, 0, 1], tell: 0.5, doe: 'zag zieken zomaar opstaan' }, regen: { ring: 10, w: [6, 1, 1, 0, 2], tell: 0.15, doe: 'danste in de regen' },
  goud: { ring: 0, w: [5, 1, 1, 0, 2], tell: 0.45, doe: 'zag goud uit de lucht vallen' }, oogst: { ring: 14, w: [5, 3, 2, 0, 2], tell: 0.35, doe: 'danste om een akker die in één tel rijp werd' }, liefde: { ring: 12, w: [5, 0, 5, 0, 2], tell: 0.4, doe: 'danste om een verliefd stel' },
  wijs: { ring: 0, w: [1, 2, 0, 2, 7], tell: 0.5, doe: 'kreeg opeens een helder idee' }, zon: { ring: 0, w: [2, 0, 1, 6, 3], tell: 0.1, doe: '' }, ring: { ring: 16, w: [5, 5, 3, 0, 1], tell: 0.2, doe: 'danste onder de ring van vuur, midden in de Lange Nacht' }, held: { ring: 12, w: [6, 2, 0, 0, 3], tell: 0.6, doe: 'zag hoe een gewoon mens een halfgod werd' },
};
/* a round spot near (x, y) where people can dance */
function danceSpot(x, y, r) {
  const W = G.W, solid = i => { if (isWater(G.terr[i]) || G.burn[i] || !G.cost[i]) return 3; const b = G.bld[i] && S.bById.get(G.bld[i]); return b && b.type !== 'fire' ? BT[b.type].solid && b.w > 1 ? 3 : 1 : isTree(G.feat[i]) || G.feat[i] === F.ROCK ? 1 : 0; };
  let best = null, bs = 6.5; const n = RING.upto(9); for (let k = 0; k < n; k++) { const X = (x | 0) + RING.dx[k] + 0.5, Y = (y | 0) + RING.dy[k] + 0.5, d = Math.hypot(RING.dx[k], RING.dy[k]); if (d * 0.3 >= bs) break; if (!inb(X | 0, Y | 0)) continue; let s = d * 0.3; for (let q = 0; q < 12 && s < bs; q++) { const a = q * 0.5236; s += solid(clampY(Y + Math.sin(a) * r * 0.82) * W + clampX(X + Math.cos(a) * r)) + (q % 3 ? 0 : solid(clampY(Y + Math.sin(a) * r * 0.45) * W + clampX(X + Math.cos(a) * r * 0.5)) * 0.8); } if (s < bs) { bs = s; best = [X, Y]; } }
  return best;
}
/* L = who saw it, k = what (JOY), (x, y) = where; returns how many react */
function rejoice(L, k, x, y, max = 110) {
  const J = JOY[k] || JOY.licht, v = clamp(tempo(), 1, 8), ring = []; if (!S.glee) S.glee = []; let n = 0;
  L = shuffle(L.slice()); if (J.ring && x !== undefined) L.sort((a, b) => dist2(a.x, a.y, x, y) - dist2(b.x, b.y, x, y));          /* who stands nearest joins the ring */
  for (const p of L) { if (n >= max || S.glee.length > 460) break; if (p.dead || p.army || p.trek || p.foe || p.foeA || p.held || ageOf(p) < 1.2 || S.time - (p.gl || -999) < 5 * v || p.act === A.SLEEP && chance(0.35)) continue; p.gl = S.time; n++; const q = { id: p.id, at: S.time + (0.15 + rnd() * 1.4) * v, k, z: 0 }; if (ring.length < J.ring && !p.trip && ageOf(p) > RACES[p.race].adult * 0.45 && !(p.g && p.path && p.g === 'flee')) { q.r = ring.length; ring.push(q); } S.glee.push(q); }
  const r = clamp(ring.length * 0.15, 1.05, 2.4), c = ring.length > 3 && x !== undefined ? danceSpot(x, y, r) : null; if (c) { if (!S.rings) S.rings = []; const w = { id: S.nid++, x: c[0], y: c[1], r, t0: S.time, until: S.time + (19 + rnd() * 6) * v, ids: ring.map(q => q.id), w: chance(0.5) ? 1 : -1, k }; S.rings.push(w); if (S.rings.length > 24) S.rings.shift(); for (const q of ring) { q.c = w.id; q.n = ring.length; } } else for (const q of ring) delete q.r;
  return n;
}
const joyNear = (x, y, r, k, max) => { const L = []; near(x, y, r, false, p => { L.push(p); }); return rejoice(L, k, x, y, max); };
function gleeStep(q) {
  const p = S.pById.get(q.id); if (!p || p.dead || p.army || p.trek || p.foe || p.foeA || p.held) return; const v = clamp(tempo(), 1, 8), J = JOY[q.k] || JOY.licht, on = (z, s) => { q.z = z; q.at = S.time + s * v; S.glee.push(q); }, busy = p.trip || p.g === 'reidans' || p.g === 'munt';
  if (q.z === 0) { p.inside = 0; p.nap = null; if (!busy) { dropGoal(p); act(p, A.IDLE, 2.4 * v); } return on(1, 1 + rnd() * 0.9); }
  if (q.z === 1) {
    if (busy) { if (!p.path) act(p, A.DANCE, 2 * v); return on(2, 4); } const kid = !isAdult(p);
    if (q.r !== undefined) { const c = (S.rings || []).find(w => w.id === q.c), a = q.r / q.n * 6.283; if (c) { const X = c.x + Math.cos(a) * c.r, Y = c.y + Math.sin(a) * c.r * 0.82; dropGoal(p); if (dist2(p.x, p.y, X, Y) < 1.2) { p.g = 'reidans'; p.gi = c.id; GOALS.reidans.at(p); } else if (!go(p, clampX(X), clampY(Y), 'reidans', c.id, 0, 700)) act(p, A.DANCE, 5 * v); return on(2, (c.until - S.time) / v + rnd() * 2); } }
    if (kid) { hop(p); return on(2, 6 + rnd() * 5); } let r = rnd() * J.w.reduce((a, b) => a + b, 0), z = 0; while (z < 4 && (r -= J.w[z]) > 0) z++;
    if (z === 0) act(p, A.DANCE, (3 + rnd() * 4) * v); else if (z === 1) act(p, A.PRAY, (4 + rnd() * 5) * v); else if (z === 3) act(p, A.SIT, (7 + rnd() * 8) * v); else {
      const own = w => w.id !== p.id && !w.army && !w.trip && !w.held && !w.path && ageOf(w) > 2 && (z === 4 || w.id === p.spouse || w.ma === p.id || w.pa === p.id || p.ma === w.id || p.pa === w.id || p.bonds && p.bonds.some(b => b.id === w.id)), w = nearest(p.x, p.y, 9, false, own); if (w && go(p, w.x | 0, w.y | 0, z === 4 ? 'vertel' : 'omhels', w.id, 1, 300)) p.oth = w.id; else act(p, A.DANCE, 3 * v); } return on(2, 6 + rnd() * 6);
  }
  if (J.doe && chance(0.12)) life(p, J.doe); if (!chance(J.tell) || p.path || p.trip || p.act === A.SLEEP) return; const w = nearest(p.x, p.y, 32, false, w => w.id !== p.id && !w.army && !w.trip && !w.trek && !w.held && ageOf(w) > 3 && w.act !== A.SLEEP && S.time - (w.gl || -999) > DAY); if (!w) return; dropGoal(p); if (go(p, w.x | 0, w.y | 0, 'vertel', w.id, 1, 1000)) { p.oth = w.id; w.gl = S.time; }
}
/* children hop from one spot to the next */
function hop(p, n = 3) { const X = clampX(p.x + rrange(-3.4, 3.4)), Y = clampY(p.y + rrange(-2.6, 2.6)); p.hopN = n; if (!G.cost[Y * G.W + X] || G.bld[Y * G.W + X] || !go(p, X, Y, 'juich', 0, 0, 160)) act(p, A.PLAY, 2.5); }
const face = (p, q) => { p.oth = q.id; p.dir = q.x >= p.x ? 1 : -1; if (!q.path && !q.inside && !q.army && !q.trip && q.act !== A.SLEEP && q.act !== A.DANCE) { q.oth = p.id; q.dir = -p.dir; return true; } return false; };
Object.assign(GOALS, {
  juich: { at(p) { act(p, A.PLAY, 1.6 + rnd() * 1.4); }, end(p) { p.mood = Math.min(100, p.mood + 2); if ((p.hopN = (p.hopN || 1) - 1) > 0) hop(p, p.hopN); } },
  reidans: { at(p) { const c = (S.rings || []).find(w => w.id === p.gi); if (!c || S.time > c.until - 0.5) return giveUp(p); p.da = Math.atan2((p.y - c.y) / 0.82, p.x - c.x); act(p, A.DANCE, c.until - S.time); }, end(p) { p.mood = Math.min(100, p.mood + 8); } },
  omhels: { at(p) { const q = S.pById.get(p.gi); if (!q || q.dead) return giveUp(p); act(p, A.LOVE, 3); if (face(p, q)) act(q, A.LOVE, 3); fx('heart', (p.x + q.x) / 2, p.y); }, end(p) { const q = S.pById.get(p.gi); p.mood = Math.min(100, p.mood + 8); if (q) q.mood = Math.min(100, q.mood + 8); } },
  vertel: { at(p) { const q = S.pById.get(p.gi); if (!q || q.dead) return giveUp(p); act(p, A.TALK, 3 + rnd() * 3); if (face(p, q)) { act(q, A.TALK, 4); q.g = ''; } }, end(p) { const q = S.pById.get(p.gi); if (!q || q.dead) return; q.mood = Math.min(100, q.mood + 5); if (q.faith) q.dev = Math.min(100, q.dev + 6); if (!q.trip && !q.army && !q.path && q.act !== A.SLEEP && chance(0.4)) act(q, A.PRAY, 3); if (chance(0.25) && S.glee && S.glee.length < 300) S.glee.push({ id: q.id, at: S.time + 3 + rnd() * 4, k: 'licht', z: 2 }); } },
  munt: { at(p) { act(p, A.GATHER, 0.9); }, end(p) { const L = S.coins || [], k = L.findIndex(c => c.id === p.gi); if (k >= 0) { const c = L[k], t = p.town && S.tById.get(p.town); L.splice(k, 1); p.mood = Math.min(100, p.mood + 6); if (t) t.gold = Math.min(Math.max(t.cap, t.gold), t.gold + 0.4); fx('munt', c.x, c.y); if (chance(0.08)) life(p, 'raapte een gouden munt op die uit de lucht was gevallen'); } if (!nextCoin(p)) act(p, A.DANCE, 2 + rnd() * 2); } },
  boogvoet: { at(p) { act(p, A.PLAY, 4 + rnd() * 4); }, end(p) { p.mood = Math.min(100, p.mood + 6); if (chance(0.2)) life(p, 'zocht naar het einde van de regenboog, maar die was net verdwenen'); } },
});
/* the nearest coin that nobody is running for yet */
function nextCoin(p) { let b = null, bd = 260; for (const c of S.coins || []) { if (c.by && S.pById.has(c.by) && S.pById.get(c.by).gi === c.id) continue; const d = dist2(c.x, c.y, p.x, p.y); if (d < bd) { bd = d; b = c; } } if (!b || !go(p, b.x | 0, b.y | 0, 'munt', b.id, 0, 500)) return false; b.by = p.id; return true; }
function dropCoins(x, y, R) { if (!S.coins) S.coins = []; const n = Math.round(clamp(12 + R * R * 0.5, 12, 96)), v = clamp(tempo(), 1, 8); for (let k = 0; k < n * 3 && k < 300; k++) { if (S.coins.length > 150) S.coins.shift(); const a = rnd() * 6.283, d = Math.sqrt(rnd()) * Math.max(1.6, R * 0.95), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, i = clampY(Y) * G.W + clampX(X); if (G.bld[i] || isWater(G.terr[i]) || !G.cost[i]) continue; S.coins.push({ id: S.nid++, x: (i % G.W) + 0.2 + rnd() * 0.6, y: ((i / G.W) | 0) + 0.3 + rnd() * 0.6, t: S.time + (1.1 + rnd() * 1.6) * v }); if (S.coins.length >= n && k > n) break; }
  S.pending.push({ k: 'rapen', at: S.time + 1.9 * v, x, y, R }); }
EVENT.rapen = q => { const L = []; near(q.x, q.y, q.R + 9, false, p => { if (!p.army && !p.trip && !p.trek && !p.foe && !p.held && ageOf(p) > 2.5 && (p.act !== A.SLEEP || chance(0.5))) L.push(p); }); let n = 0; for (const p of shuffle(L)) { if (n > 54) break; p.gl = S.time; dropGoal(p); p.inside = 0; if (nextCoin(p)) n++; else if (chance(0.4)) act(p, A.DANCE, 3); } };
TICKS.push(dt => {
  const L = S.glee; if (L && L.length) for (let k = L.length - 1; k >= 0; k--) { const q = L[k]; if (S.time < q.at) continue; L.splice(k, 1); gleeStep(q); }
  const C = S.coins; if (C && C.length && S.time - C[0].t > DAY * 1.2) C.shift(); const Q = S.rings; if (!Q || !Q.length) return; const v = clamp(tempo(), 1, 8);
  for (let k = Q.length - 1; k >= 0; k--) { const c = Q[k]; if (S.time > c.until) { Q.splice(k, 1); continue; } c.ph = (c.ph || 0) + dt * c.w * 1.35 / c.r / v; const D = []; for (const id of c.ids) { const p = S.pById.get(id); if (p && !p.dead && p.g === 'reidans' && !p.path && p.gi === c.id && p.act === A.DANCE) D.push(p); }
    for (let i = 0; i < D.length; i++) { const p = D[i], a = c.ph + i / D.length * 6.283, X = c.x + Math.cos(a) * c.r, Y = c.y + Math.sin(a) * c.r * 0.82, u = 1 - Math.exp(-dt * 3.2 / v), x1 = p.x + (X - p.x) * u, y1 = p.y + (Y - p.y) * u; p.da = a; if (!walkable(x1, y1)) continue; if (Math.abs(x1 - p.x) > 1e-4) p.dir = x1 > p.x ? 1 : -1; p.x = x1; p.y = y1; } }
});
