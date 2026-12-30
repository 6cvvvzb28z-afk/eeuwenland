'use strict';
/* Animals: they graze, breed, flee, hunt and sleep. Wild ones keep away from villages. */

const SPEC = {
  schaap: { n: 'schaap', hp: 12, sp: 1.3, meat: 6, dmg: 0, pred: 0, max: 46, life: 9, herd: 1, night: 1, terr: [T.GRASS, T.MEADOW, T.HILL] },
  konijn: { n: 'konijn', hp: 4, sp: 2.4, meat: 2, dmg: 0, pred: 0, max: 52, life: 5, herd: 0, night: 1, terr: [T.GRASS, T.MEADOW, T.FOREST, T.SAVANNA, T.TUNDRA] },
  hert: { n: 'hert', hp: 20, sp: 2.5, meat: 8, dmg: 0, pred: 0, max: 56, life: 12, herd: 1, night: 1, terr: [T.FOREST, T.GRASS, T.MEADOW, T.TUNDRA] },
  zwijn: { n: 'wild zwijn', hp: 26, sp: 2.0, meat: 8, dmg: 4, pred: 0, max: 32, life: 11, herd: 1, night: 1, terr: [T.FOREST, T.JUNGLE, T.SWAMP, T.SAVANNA] },
  koe: { n: 'oerrund', hp: 34, sp: 1.2, meat: 12, dmg: 3, pred: 0, max: 30, life: 14, herd: 1, night: 1, terr: [T.GRASS, T.MEADOW, T.SAVANNA] },
  wolf: { n: 'wolf', hp: 24, sp: 2.75, meat: 3, dmg: 4.5, pred: 1, max: 15, life: 11, herd: 1, night: 0, terr: [T.FOREST, T.TUNDRA, T.SNOW, T.GRASS] },
  beer: { n: 'beer', hp: 60, sp: 2.1, meat: 12, dmg: 9, pred: 1, max: 9, life: 24, herd: 0, night: 1, terr: [T.FOREST, T.HILL, T.TUNDRA] },
  draak: { n: 'draak', hp: 900, sp: 4.2, meat: 0, dmg: 40, pred: 1, max: 0, life: 900, herd: 0, night: 0, terr: [] },
};
const SPECK = Object.keys(SPEC);
const ANAMES = { draak: ['Vurgath', 'Ashmoor', 'Skarn', 'Oude Zwavel', 'Rookmoeder', 'Gloeitand', 'Nachtwiek', 'Asvleugel'] };
function mkAnimal(k, x, y, age) { const s = SPEC[k], a = { id: S.nid++, k, x, y, hp: s.hp, born: S.time - (age === undefined ? rnd() * s.life * 0.6 : age) * YEAR, life: s.life * (0.75 + rnd() * 0.5), male: chance(0.5) ? 1 : 0, dir: chance(0.5) ? 1 : -1, ph: rnd() * 9, t: rnd() * 3, tx: -1, ty: 0, act: 0, foe: 0, foeA: 0, food: 60 + rnd() * 40, cd: 0, run: 0, day: dayNow(), v: rint(4), own: 0, name: k === 'draak' ? pick(ANAMES.draak) : '' }; S.animals.push(a); S.nById.set(a.id, a); return a; }
function killAnimal(a, quiet) { const i = S.animals.indexOf(a); if (i < 0) return; a.dead = 1; S.animals[i] = S.animals[S.animals.length - 1]; S.animals.pop(); S.nById.delete(a.id); if (!quiet) fx('slain', a.x, a.y); if (a.k === 'draak') addLog('draak', `De draak ${a.name} is verslagen!`, a.x, a.y, BIG(9)); }
function scare(a, x, y) { const s = SPEC[a.k]; if (a.k === 'draak') return; const g = Math.atan2(a.y - y, a.x - x) + rrange(-0.6, 0.6); a.tx = clamp(a.x + Math.cos(g) * 9, 1, G.W - 2); a.ty = clamp(a.y + Math.sin(g) * 9, 1, G.H - 2); a.run = 1; a.act = 1; a.t = 4; a.foe = a.foeA = 0; if (s.herd) near(a.x, a.y, 5, true, b => { if (b !== a && b.k === a.k && !b.run) { b.tx = clamp(b.x + Math.cos(g) * 8, 1, G.W - 2); b.ty = clamp(b.y + Math.sin(g) * 8, 1, G.H - 2); b.run = 1; b.act = 1; b.t = 4; } }); }
const walkable = (x, y) => x >= 1 && y >= 1 && x < G.W - 1 && y < G.H - 1 && G.cost[(y | 0) * G.W + (x | 0)] > 0;
/* straight steps; slides along obstacles */
function stepTo(a, tx, ty, d) {
  const dx = tx - a.x, dy = ty - a.y, l = Math.sqrt(dx * dx + dy * dy); if (dx > 0.03) a.dir = 1; else if (dx < -0.03) a.dir = -1; if (l <= d) { if (walkable(tx, ty)) { a.x = tx; a.y = ty; a.ph += l; } return true; }
  const nx = a.x + dx / l * d, ny = a.y + dy / l * d; if (walkable(nx, ny)) { a.x = nx; a.y = ny; } else if (walkable(nx, a.y) && Math.abs(dx) > 0.1) a.x = nx; else if (walkable(a.x, ny) && Math.abs(dy) > 0.1) a.y = ny; else return true; a.ph += d; return false;
}
/* land of a village where wild animals do not like to come */
const settled = (x, y) => G.own[(y | 0) * G.W + (x | 0)] > 0;
/* someone alone and far from a village is the only prey for a hungry wolf or a startled bear */
const easyPrey = q => !q.inside && !q.army && !q.held && q.job !== 'soldaat' && !settled(q.x, q.y);
function alone(q) { let n = 0; near(q.x, q.y, 5, false, z => { if (z !== q && isAdult(z)) { n++; return false; } }); return !n; }
function stepAnimal(a, dt) {
  if (a.held) return; const s = SPEC[a.k]; if (a.k === 'draak') return dragonStep(a, dt); if (a.day !== DN) { a.day = DN; if (animalDay(a, s)) return; }
  if (a.foe || a.foeA) return huntStep(a, s, dt);
  if (a.tx >= 0) { a.t -= dt; const c = G.cost[(a.y | 0) * G.W + (a.x | 0)]; if (stepTo(a, a.tx, a.ty, s.sp * (a.run ? 1.35 : 0.6) * SPD[c & 31] * dt) || a.t < 0) { a.tx = -1; a.run = 0; a.act = 0; a.t = 1 + rnd() * 4; } return; }
  a.t -= dt; if (a.t > 0) return;
  if (s.night && (HN < 5.5 || HN > 21) || (!s.night && HN > 10 && HN < 16 && chance(0.7))) { a.act = 2; a.t = 4 + rnd() * 6; return; }
  a.act = 0; if (a.own) return grazeHome(a);
  if (s.pred) {
    if (a.food < 45) {
      const p = nearest(a.x, a.y, 13, true, b => b !== a && !SPEC[b.k].pred && b.k !== 'draak' && !(b.own && a.food > 8)); if (p) { a.foeA = p.id; a.run = 1; a.t = 9; return; }
      if (a.food < 8 && SN === 3 && chance(0.06)) { const q = nearest(a.x, a.y, 8, false, easyPrey); if (q && alone(q)) { a.foe = q.id; a.run = 1; a.t = 9; return; } }
    }
    if (a.k === 'beer') { const q = nearest(a.x, a.y, 1.6, false, easyPrey); if (q && chance(0.03) && alone(q)) { a.foe = q.id; a.t = 4; return; } }
    const q = nearest(a.x, a.y, 5, false, z => !z.inside && isAdult(z)); if (q && chance(0.7)) return scare(a, q.x, q.y);        // people are best avoided
  } else { const w = nearest(a.x, a.y, 5.5, true, b => SPEC[b.k].pred); if (w) return scare(a, w.x, w.y); if (a.k !== 'schaap' && a.k !== 'koe') { const q = nearest(a.x, a.y, 2.2, false, () => true); if (q) return scare(a, q.x, q.y); } }
  if (chance(0.45)) { a.act = 3; a.food = Math.min(100, a.food + 6); a.t = 2 + rnd() * 4; return; }
  let x = a.x + rrange(-6, 6), y = a.y + rrange(-6, 6); const here = settled(a.x, a.y); if (here && s.pred) { const t = S.tById.get(G.own[(a.y | 0) * G.W + (a.x | 0)]); if (t) { const g = Math.atan2(a.y - t.y, a.x - t.x) + rrange(-0.5, 0.5); x = a.x + Math.cos(g) * 9; y = a.y + Math.sin(g) * 9; } }
  else if (s.herd && chance(0.5)) { const m = nearest(a.x, a.y, 16, true, b => b !== a && b.k === a.k && !b.own); if (m && dist2(m.x, m.y, a.x, a.y) > 9) { x = m.x + rrange(-2, 2); y = m.y + rrange(-2, 2); } }
  if (inb(x | 0, y | 0) && walkable(x, y)) { const tt = G.terr[(y | 0) * G.W + (x | 0)]; if (s.terr.includes(tt) || chance(0.25)) { if (!here && settled(x, y) && chance(s.pred ? 0.97 : 0.6)) { a.t = 1; return; } a.tx = x; a.ty = y; a.act = 1; a.t = 9; return; } } a.t = 0.6;
}
/* tame animals stay around the pasture of their village */
function grazeHome(a) {
  const t = S.tById.get(a.own); if (!t || !t.wei) { a.own = 0; return; } const wx = t.wei % G.W + 0.5, wy = ((t.wei / G.W) | 0) + 0.5; a.food = Math.min(100, a.food + 10); if (dist2(a.x, a.y, wx, wy) > 20 || chance(0.35)) { const x = wx + rrange(-3.4, 3.4), y = wy + rrange(-3, 3); if (walkable(x, y) && !G.bld[(y | 0) * G.W + (x | 0)]) { a.tx = x; a.ty = y; a.act = 1; a.t = 12; return; } } a.act = 3; a.t = 2.5 + rnd() * 5;
}
function huntStep(a, s, dt) {
  const q = a.foeA ? S.nById.get(a.foeA) : S.pById.get(a.foe); a.t -= dt; if (!q || q.dead || q.inside || a.t < 0 || (a.foe && q.held)) { a.foe = a.foeA = 0; a.run = 0; a.tx = -1; a.act = 0; a.t = 2 + rnd() * 3; a.food = Math.max(0, a.food - 3); return; } a.act = 1; const d = dist2(a.x, a.y, q.x, q.y);
  if (d > 0.9) { stepTo(a, q.x, q.y, s.sp * 1.4 * dt); if (a.foeA && q.tx < 0 && d < 30) scare(q, a.x, a.y); return; } a.cd -= dt; if (a.cd > 0) return; a.cd = 1; q.hp -= s.dmg * rrange(0.6, 1.3); fx('hit', q.x, q.y);
  if (a.foe) {
    if (!q.foe && !q.foeA && isAdult(q) && (q.brave > 0.4 || q.job === 'soldaat' || q.job === 'jacht')) { dropGoal(q); q.foeA = a.id; } else if (!q.foeA && q.g !== 'hide') { const t = q.town && S.tById.get(q.town); if (!q.trip && !q.army) dropGoal(q); if (t && !q.trip && !q.army) goHome(q, t, 'hide'); }
    near(q.x, q.y, 9, false, z => { if (z !== q && !z.foeA && !z.foe && !z.inside && isAdult(z) && !z.army && z.act !== A.SLEEP && (z.job === 'soldaat' || z.job === 'jacht' || z.brave > 0.5)) { dropGoal(z); z.foeA = a.id; } });       // others come to help
    if (q.hp <= 0) { die(q, 'dier'); addLog('poot', `${fullName(q)} werd gedood door een ${s.n}`, a.x, a.y, 1); a.food = 100; a.foe = 0; a.run = 0; } else if (chance(0.3)) { a.foe = 0; scare(a, q.x, q.y); }       // most animals let go after a bite or two
  } else if (q.hp <= 0) { killAnimal(q); a.food = Math.min(100, a.food + 30 + SPEC[q.k].meat * 6); a.foeA = 0; a.run = 0; a.act = 3; a.t = 4; }
}
function animalDay(a, s) {
  a.food -= s.pred ? 16 : 8; if ((S.time - a.born) / YEAR > a.life || (a.food <= 0 && s.pred && chance(0.4))) { killAnimal(a, true); return true; } if (a.food < 0) a.food = 0; if (a.hp < s.hp) a.hp = Math.min(s.hp, a.hp + s.hp * 0.3); const age = (S.time - a.born) / YEAR;
  if (a.own) { const t = S.tById.get(a.own); if (!t) { a.own = 0; return false; } const want = herdWant(t); if ((t.herd || 0) > want + 3 && chance(0.25)) { give(t, 'food', s.meat); t.herd--; killAnimal(a, true); return true; } if (!a.male && age > 0.7 && SN < 2 && (t.herd || 0) < want + 2 && chance(0.16)) { const c = mkAnimal(a.k, a.x, a.y, 0); c.own = a.own; t.herd++; } return false; }
  const n = S.acount ? S.acount[a.k] || 0 : 0, mx = s.max * G.N / 71680; if (!a.male && a.food > 35 && age > 0.7 && SN < 2 && n < mx && chance(0.42 * (1 - n / mx) * (s.pred ? 0.5 : 1.3))) { let c = 0; near(a.x, a.y, 9, true, b => { if (b.k === a.k) c++; }); if (c < 14) { const k = a.k === 'konijn' ? 2 : 1; for (let i = 0; i < k; i++) { mkAnimal(a.k, a.x, a.y, 0); S.acount[a.k]++; } } } return false;
}
function animalsDaily() { const c = S.acount = {}; for (const a of S.animals) if (!a.own) c[a.k] = (c[a.k] || 0) + 1; if (S.wild === false) return; for (const k of SPECK) { const s = SPEC[k]; if (!s.max || (c[k] || 0) >= s.max * 0.14 * G.N / 71680 || !chance(0.25)) continue; for (let z = 0; z < 30; z++) { const i = rint(G.N); if (s.terr.includes(G.terr[i]) && !G.own[i] && G.regionSize[Math.max(0, G.region[i])] > 400) { for (let m = 0; m < (s.herd ? 3 : 1); m++) mkAnimal(k, i % G.W + 0.5, ((i / G.W) | 0) + 0.5); break; } } } }
function seedAnimals() { for (const k of SPECK) { const s = SPEC[k], want = s.max * 0.62 * G.N / 71680; let n = 0; for (let z = 0; z < 4000 && n < want; z++) { const i = rint(G.N); if (!s.terr.includes(G.terr[i]) || G.regionSize[Math.max(0, G.region[i])] < 300) continue; const m = s.herd ? 2 + rint(4) : 1; for (let q = 0; q < m; q++) { const x = i % G.W + rrange(-1.5, 1.5), y = ((i / G.W) | 0) + rrange(-1.5, 1.5); if (inb(x | 0, y | 0) && walkable(x, y)) { mkAnimal(k, x, y); n++; } } } } }
/* soldiers and guards chase dangerous animals away from the village */
function spotBeast(p, r) { const w = nearest(p.x, p.y, r, true, a => SPEC[a.k].pred && a.k !== 'draak'); if (!w || !settled(w.x, w.y) && dist2(p.x, p.y, w.x, w.y) > 40) return false; p.foeA = w.id; p.act = A.FIGHT; return true; }

/* ---- people against people, people against beasts ---- */
function fightStep(p, dt) {
  const an = p.foeA ? S.nById.get(p.foeA) : null, q = p.foeA ? an : S.pById.get(p.foe); p.act = A.FIGHT; const far = p.army ? 200 : 170;
  if (!q || q.dead || q.inside || q.held || dist2(p.x, p.y, q.x, q.y) > far || (!p.foeA && !hostile(p, q) && !(q.foe === p.id))) { p.foe = p.foeA = 0; p.path = null; p.g = ''; p.t = 0.15 + rnd() * 0.3; p.act = A.IDLE; return; }
  // the badly wounded give up and get away
  if (p.hp < p.mhp * 0.26 && !p.fled && p.brave < 0.93 && !p.hero) { p.fled = S.time; p.foe = p.foeA = 0; const g = Math.atan2(p.y - q.y, p.x - q.x) + rrange(-0.6, 0.6), x = clampX(p.x + Math.cos(g) * 10), y = clampY(p.y + Math.sin(g) * 10); if (q.foe === p.id && chance(0.75)) q.foe = 0; if (G.cost[y * G.W + x] && go(p, x, y, 'flee', 0, 1, 500)) return; p.t = 1; p.act = A.IDLE; return; } if (p.fled && S.time - p.fled > DAY * 0.5) p.fled = 0;
  const e = eraOf(p), bow = (p.race === RACE_ELF || hash2(p.id, 77) < 0.25) && (e > 0 || p.race === RACE_ELF) || p.job === 'jacht' && !!p.foeA, reach = bow ? 4.6 : 0.95, d = Math.sqrt(dist2(p.x, p.y, q.x, q.y)); p.inside = 0;
  if (d > reach) { if (p.path) { if (moveP(p, dt)) return; p.path = null; } const f = SPD[G.cost[(p.y | 0) * G.W + (p.x | 0)] & 31]; const ox = p.x, oy = p.y; stepTo(p, q.x, q.y, 2.9 * RACES[p.race].speed * f * dt); if (Math.abs(p.x - ox) + Math.abs(p.y - oy) < 0.02 * dt) { const w = findPath(p.x, p.y, q.x, q.y, 500, 1); if (w && w.length) { p.path = w; p.pi = 0; p.tx = q.x | 0; p.ty = q.y | 0; p.tn = 3; p.tries = 9; } else { p.foe = p.foeA = 0; p.t = 0.5; } } return; }
  p.dir = q.x >= p.x ? 1 : -1; p.cd -= dt; if (p.cd > 0) return; p.cd = (bow ? 1.15 : 0.8) + rnd() * 0.35; const R = RACES[p.race]; if (bow) fx('arrow', p.x, p.y, q.x, q.y); else fx('hit', (p.x + q.x) / 2, (p.y + q.y) / 2); if (chance(bow ? 0.4 : 0.2)) return;
  let dm = R.str * (0.6 + p.skill * 0.7) * (1 + 0.16 * e + (p.armed ? 0.3 : 0)) * rrange(0.35, 0.75) * (has(p, 'sterk') ? 1.2 : 1) * (p.bless > S.time ? 1.6 : 1) * (p.job === 'soldaat' ? 1.15 : 1); if (p.foeA) dm *= p.job === 'jacht' || p.job === 'soldaat' ? 1.9 : 1.3; else dm *= (1 - 0.08 * eraOf(q) - (q.bless > S.time ? 0.35 : 0)) * homeEdge(p); q.hp -= dm; p.skill = Math.min(1, p.skill + 0.006);
  if (p.foeA) { if (!q.foe && q.k !== 'draak') { if (q.hp > SPEC[q.k].hp * 0.5 && chance(0.5)) { q.foe = p.id; q.foeA = 0; q.t = 6; } else if (q.hp > 0) scare(q, p.x, p.y); } if (q.hp <= 0) { killAnimal(q); p.foeA = 0; p.kills++; if (q.k === 'draak') { life(p, `versloeg de draak ${q.name}`); p.title = 'drakendoder'; granted(p, 'held', 'werd een held'); } else if (SPEC[q.k].pred) { life(p, `versloeg een ${SPEC[q.k].n}`); if (q.k === 'beer') granted(p, 'held', 'werd een held'); } const t = p.town && S.tById.get(p.town); if (t) give(t, 'food', SPEC[q.k].meat); } }
  else { if (!q.foe && !q.foeA) { q.foe = p.id; q.path = null; q.g = ''; } if (q.hp <= 0) { const a = p.army && S.aById.get(p.army); if (a) a.kills++; const L = relIf(sideOf(p), sideOf(q)), w = L && L.war && S.wars.find(z => z.id === L.war); if (w) { if (w.a === sideOf(q)) w.la++; else w.lb++; } S.killed++; die(q, 'strijd', p); p.foe = 0; } }
}
/* people defend their own village harder, dwarves most of all */
function homeEdge(p) { if (p.army) return 1; const t = p.town && S.tById.get(p.town); return t && dist2(p.x, p.y, t.x, t.y) < 400 ? CULT[p.race].def * (doneB(t, 'tower') ? 1.12 : 1) * 1.05 : 1; }
const eraOf = p => { const t = p.town && S.tById.get(p.town); return t ? t.era : 0; };

/* ---- the dragon ---- */
function dragonStep(a, dt) {
  a.act = 1; a.t -= dt; a.ph += dt * 5; if (a.until && S.time > a.until) { a.leave = 1; a.tx = a.x < G.W / 2 ? -20 : G.W + 20; a.ty = a.y; }
  if (!a.leave && (a.tx < 0 || a.t < 0)) { const c = S.towns.filter(t => dist2(t.x, t.y, a.x, a.y) < 8000); const t = c.length && chance(0.7) ? pick(c) : null; const x = t ? t.x + rrange(-8, 8) : a.x + rrange(-25, 25), y = t ? t.y + rrange(-8, 8) : a.y + rrange(-25, 25); a.tx = clamp(x, 2, G.W - 3); a.ty = clamp(y, 2, G.H - 3); a.t = 7; if (t) { raiseAlarm(t, DAY * 0.2); a.burnT = 2.5; } }
  const dx = a.tx - a.x, dy = a.ty - a.y, l = Math.hypot(dx, dy) || 1, d = SPEC.draak.sp * dt; a.dir = dx > 0 ? 1 : -1; if (l < d) { a.t = -1; if (a.leave) { killAnimal2(a); return; } } else { a.x += dx / l * d; a.y += dy / l * d; }
  if (a.burnT > 0) { a.burnT -= dt; a.fireT = (a.fireT || 0) - dt; if (a.fireT < 0) { a.fireT = 0.28; const x = clampX(a.x + a.dir * 2 + rrange(-1.5, 1.5)), y = clampY(a.y + 1 + rrange(-1, 1.5)); ignite(y * G.W + x, true); fx('flame', a.x + a.dir * 1.6, a.y - 1.2, x, y); near(x, y, 1.6, false, p => { if (!p.inside && !p.held) { p.hp -= 14; if (p.hp <= 0) die(p, 'draak'); } }); } } else if (chance(dt * 0.35) && S.towns.some(t => dist2(t.x, t.y, a.x, a.y) < 140)) a.burnT = 1.6;
  a.sc = (a.sc || 0) - dt; if (a.sc < 0) { a.sc = 1.2; near(a.x, a.y, 9, false, p => { if ((p.job === 'soldaat' || p.army || p.hero || p.brave > 0.92) && isAdult(p) && !p.foeA && !p.foe && !p.inside && !p.trip) { dropGoal(p); p.foeA = a.id; } }); }
}
function killAnimal2(a) { const i = S.animals.indexOf(a); if (i >= 0) { S.animals[i] = S.animals[S.animals.length - 1]; S.animals.pop(); } S.nById.delete(a.id); a.dead = 1; addLog('draak', `De draak ${a.name} vliegt weg`, clamp(a.x, 0, G.W - 1), a.y, 2); }
