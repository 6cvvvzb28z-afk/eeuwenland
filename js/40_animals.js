'use strict';
/* Animals: they graze, breed, flee, hunt and sleep. */

const SPEC = {
  schaap: { n: 'schaap', hp: 12, sp: 1.3, meat: 6, dmg: 0, pred: 0, max: 46, life: 9, herd: 1, night: 1, terr: [T.GRASS, T.MEADOW, T.HILL] },
  konijn: { n: 'konijn', hp: 4, sp: 2.4, meat: 2, dmg: 0, pred: 0, max: 52, life: 5, herd: 0, night: 1, terr: [T.GRASS, T.MEADOW, T.FOREST, T.SAVANNA, T.TUNDRA] },
  hert: { n: 'hert', hp: 20, sp: 2.5, meat: 8, dmg: 0, pred: 0, max: 56, life: 12, herd: 1, night: 1, terr: [T.FOREST, T.GRASS, T.MEADOW, T.TUNDRA] },
  zwijn: { n: 'wild zwijn', hp: 26, sp: 2.0, meat: 8, dmg: 4, pred: 0, max: 32, life: 11, herd: 1, night: 1, terr: [T.FOREST, T.JUNGLE, T.SWAMP, T.SAVANNA] },
  koe: { n: 'oerrund', hp: 34, sp: 1.2, meat: 12, dmg: 3, pred: 0, max: 30, life: 14, herd: 1, night: 1, terr: [T.GRASS, T.MEADOW, T.SAVANNA] },
  wolf: { n: 'wolf', hp: 26, sp: 2.75, meat: 3, dmg: 6, pred: 1, max: 15, life: 11, herd: 1, night: 0, terr: [T.FOREST, T.TUNDRA, T.SNOW, T.GRASS] },
  beer: { n: 'beer', hp: 64, sp: 2.1, meat: 12, dmg: 12, pred: 1, max: 9, life: 24, herd: 0, night: 1, terr: [T.FOREST, T.HILL, T.TUNDRA] },
  draak: { n: 'draak', hp: 900, sp: 4.2, meat: 0, dmg: 40, pred: 1, max: 0, life: 900, herd: 0, night: 0, terr: [] },
};
const SPECK = Object.keys(SPEC);
const ANAMES = { draak: ['Vurgath', 'Ashmoor', 'Skarn', 'Oude Zwavel', 'Rookmoeder', 'Gloeitand', 'Nachtwiek', 'Asvleugel'] };
function mkAnimal(k, x, y, age) { const s = SPEC[k], a = { id: S.nid++, k, x, y, hp: s.hp, born: S.time - (age === undefined ? rnd() * s.life * 0.6 : age) * YEAR, life: s.life * (0.75 + rnd() * 0.5), male: chance(0.5) ? 1 : 0, dir: chance(0.5) ? 1 : -1, ph: rnd() * 9, t: rnd() * 3, tx: -1, ty: 0, act: 0, foe: 0, foeA: 0, food: 60 + rnd() * 40, cd: 0, run: 0, day: dayNow(), v: rint(4), name: k === 'draak' ? pick(ANAMES.draak) : '' }; S.animals.push(a); return a; }
function killAnimal(a, quiet) { const i = S.animals.indexOf(a); if (i < 0) return; a.dead = 1; S.animals[i] = S.animals[S.animals.length - 1]; S.animals.pop(); if (!quiet) fx('slain', a.x, a.y); if (a.k === 'draak') addLog('draak', `De draak ${a.name} is verslagen!`, a.x, a.y, 3); }
function scare(a, x, y) { const s = SPEC[a.k]; if (a.k === 'draak') return; const g = Math.atan2(a.y - y, a.x - x) + rrange(-0.6, 0.6); a.tx = clamp(a.x + Math.cos(g) * 9, 1, G.W - 2); a.ty = clamp(a.y + Math.sin(g) * 9, 1, G.H - 2); a.run = 1; a.act = 1; a.t = 4; if (s.herd) near(a.x, a.y, 5, true, b => { if (b !== a && b.k === a.k && !b.run) { b.tx = clamp(b.x + Math.cos(g) * 8, 1, G.W - 2); b.ty = clamp(b.y + Math.sin(g) * 8, 1, G.H - 2); b.run = 1; b.act = 1; b.t = 4; } }); }
const walkable = (x, y) => x >= 1 && y >= 1 && x < G.W - 1 && y < G.H - 1 && G.cost[(y | 0) * G.W + (x | 0)] > 0;
/* straight steps; slides along obstacles */
function stepTo(a, tx, ty, d) {
  const dx = tx - a.x, dy = ty - a.y, l = Math.sqrt(dx * dx + dy * dy); if (dx > 0.03) a.dir = 1; else if (dx < -0.03) a.dir = -1; if (l <= d) { if (walkable(tx, ty)) { a.x = tx; a.y = ty; a.ph += l; } return true; }
  const nx = a.x + dx / l * d, ny = a.y + dy / l * d; if (walkable(nx, ny)) { a.x = nx; a.y = ny; } else if (walkable(nx, a.y) && Math.abs(dx) > 0.1) a.x = nx; else if (walkable(a.x, ny) && Math.abs(dy) > 0.1) a.y = ny; else return true; a.ph += d; return false;
}
function stepAnimal(a, dt) {
  const s = SPEC[a.k]; if (a.k === 'draak') return dragonStep(a, dt); if (a.day !== dayNow()) { a.day = dayNow(); if (animalDay(a, s)) return; }
  if (a.foe || a.foeA) return huntStep(a, s, dt);
  if (a.tx >= 0) { a.t -= dt; const c = G.cost[(a.y | 0) * G.W + (a.x | 0)]; if (stepTo(a, a.tx, a.ty, s.sp * (a.run ? 1.35 : 0.6) * SPD[c & 31] * dt) || a.t < 0) { a.tx = -1; a.run = 0; a.act = 0; a.t = 1 + rnd() * 4; } return; }
  a.t -= dt; if (a.t > 0) return; const h = hourNow();
  if (s.night && (h < 5.5 || h > 21) || (!s.night && h > 10 && h < 16 && chance(0.7))) { a.act = 2; a.t = 4 + rnd() * 6; return; }
  a.act = 0;
  if (s.pred) {
    if (a.food < 45) { const p = nearest(a.x, a.y, 13, true, b => b !== a && !SPEC[b.k].pred && b.k !== 'draak'); if (p) { a.foeA = p.id; a.run = 1; a.t = 9; return; } if (a.food < 14) { const q = nearest(a.x, a.y, 9, false, b => !b.inside && !b.army && (b.job !== 'soldaat') && !(b.town && S.tById.get(b.town) && dist2(b.x, b.y, S.tById.get(b.town).x, S.tById.get(b.town).y) < 90)); if (q && chance(0.12)) { a.foe = q.id; a.run = 1; a.t = 9; return; } } }
  } else { const w = nearest(a.x, a.y, 5.5, true, b => SPEC[b.k].pred); if (w) return scare(a, w.x, w.y); if (a.k !== 'schaap' && a.k !== 'koe') { const q = nearest(a.x, a.y, 2.2, false, () => true); if (q) return scare(a, q.x, q.y); } }
  if (chance(0.45)) { a.act = 3; a.food = Math.min(100, a.food + 6); a.t = 2 + rnd() * 4; return; }
  let x = a.x + rrange(-6, 6), y = a.y + rrange(-6, 6); if (s.herd && chance(0.5)) { const m = nearest(a.x, a.y, 16, true, b => b !== a && b.k === a.k); if (m && dist2(m.x, m.y, a.x, a.y) > 9) { x = m.x + rrange(-2, 2); y = m.y + rrange(-2, 2); } } if (inb(x | 0, y | 0) && walkable(x, y)) { const tt = G.terr[(y | 0) * G.W + (x | 0)]; if (s.terr.includes(tt) || chance(0.25)) { if (G.own[(y | 0) * G.W + (x | 0)] && s.pred && chance(0.75)) { a.t = 1; return; } a.tx = x; a.ty = y; a.act = 1; a.t = 9; return; } } a.t = 0.6;
}
function huntStep(a, s, dt) {
  const q = a.foeA ? S.animals.find(b => b.id === a.foeA) : S.pById.get(a.foe); a.t -= dt; if (!q || q.dead || q.inside || a.t < 0) { a.foe = a.foeA = 0; a.run = 0; a.tx = -1; a.act = 0; a.t = 2 + rnd() * 3; a.food = Math.max(0, a.food - 3); return; } a.act = 1; const d = dist2(a.x, a.y, q.x, q.y);
  if (d > 0.9) { stepTo(a, q.x, q.y, s.sp * 1.4 * dt); if (a.foeA && q.tx < 0 && d < 30) scare(q, a.x, a.y); return; } a.cd -= dt; if (a.cd > 0) return; a.cd = 0.8; q.hp -= s.dmg * rrange(0.6, 1.3); fx('hit', q.x, q.y);
  if (a.foe) { if (!q.foe && !q.foeA && (q.brave > 0.45 || q.job === 'soldaat' || q.job === 'jacht')) { q.foeA = a.id; q.path = null; q.g = ''; } else if (!q.foeA && q.g !== 'flee') { const t = q.town && S.tById.get(q.town); q.path = null; q.g = ''; if (t) goHome(q, t, 'hide'); } if (q.hp <= 0) { die(q, 'dier'); addLog('poot', `${fullName(q)} werd gedood door een ${s.n}`, a.x, a.y, 1); a.food = 100; a.foe = 0; a.run = 0; } } else if (q.hp <= 0) { killAnimal(q); a.food = Math.min(100, a.food + 30 + SPEC[q.k].meat * 6); a.foeA = 0; a.run = 0; a.act = 3; a.t = 4; }
}
function animalDay(a, s) {
  a.food -= s.pred ? 16 : 8; if ((S.time - a.born) / YEAR > a.life || (a.food <= 0 && s.pred && chance(0.4))) { killAnimal(a, true); return true; } if (a.food < 0) a.food = 0; if (a.hp < s.hp) a.hp = Math.min(s.hp, a.hp + s.hp * 0.3);
  const n = S.acount ? S.acount[a.k] || 0 : 0, mx = s.max * G.N / 71680; if (!a.male && a.food > 35 && (S.time - a.born) / YEAR > 0.7 && seasonNow() < 2 && n < mx && chance(0.42 * (1 - n / mx) * (s.pred ? 0.5 : 1.3))) { let c = 0; near(a.x, a.y, 9, true, b => { if (b.k === a.k) c++; }); if (c < 14) { const k = a.k === 'konijn' ? 2 : 1; for (let i = 0; i < k; i++) { mkAnimal(a.k, a.x, a.y, 0); S.acount[a.k]++; } } } return false;
}
function animalsDaily() { const c = S.acount = {}; for (const a of S.animals) c[a.k] = (c[a.k] || 0) + 1; if (S.wild === false) return; for (const k of SPECK) { const s = SPEC[k]; if (!s.max || (c[k] || 0) >= s.max * 0.14 * G.N / 71680 || !chance(0.25)) continue; for (let z = 0; z < 30; z++) { const i = rint(G.N); if (s.terr.includes(G.terr[i]) && !G.own[i] && G.regionSize[Math.max(0, G.region[i])] > 400) { for (let m = 0; m < (s.herd ? 3 : 1); m++) mkAnimal(k, i % G.W + 0.5, ((i / G.W) | 0) + 0.5); break; } } } }
function seedAnimals() { for (const k of SPECK) { const s = SPEC[k], want = s.max * 0.62 * G.N / 71680; let n = 0; for (let z = 0; z < 4000 && n < want; z++) { const i = rint(G.N); if (!s.terr.includes(G.terr[i]) || G.regionSize[Math.max(0, G.region[i])] < 300) continue; const m = s.herd ? 2 + rint(4) : 1; for (let q = 0; q < m; q++) { const x = i % G.W + rrange(-1.5, 1.5), y = ((i / G.W) | 0) + rrange(-1.5, 1.5); if (inb(x | 0, y | 0) && walkable(x, y)) { mkAnimal(k, x, y); n++; } } } } }

/* ---- people against people, people against beasts ---- */
function fightStep(p, dt) {
  const an = p.foeA ? S.animals.find(b => b.id === p.foeA) : null, q = p.foeA ? an : S.pById.get(p.foe); p.act = A.FIGHT; const far = p.army ? 200 : 170;
  if (!q || q.dead || q.inside || dist2(p.x, p.y, q.x, q.y) > far || (!p.foeA && !hostile(p, q) && !(q.foe === p.id))) { p.foe = p.foeA = 0; p.path = null; p.g = ''; p.t = 0.15 + rnd() * 0.3; p.act = A.IDLE; return; }
  const e = eraOf(p), bow = (p.race === RACE_ELF || hash2(p.id, 77) < 0.25) && (e > 0 || p.race === RACE_ELF), reach = bow ? 4.6 : 0.95, d = Math.sqrt(dist2(p.x, p.y, q.x, q.y)); p.inside = 0;
  if (d > reach) { if (p.path) { if (moveP(p, dt)) return; p.path = null; } const f = SPD[G.cost[(p.y | 0) * G.W + (p.x | 0)] & 31]; const ox = p.x, oy = p.y; stepTo(p, q.x, q.y, 2.9 * RACES[p.race].speed * f * dt); if (Math.abs(p.x - ox) + Math.abs(p.y - oy) < 0.02 * dt) { const w = findPath(p.x, p.y, q.x, q.y, 500, 1); if (w && w.length) { p.path = w; p.pi = 0; p.tx = q.x | 0; p.ty = q.y | 0; p.tn = 3; p.tries = 9; } else { p.foe = p.foeA = 0; p.t = 0.5; } } return; }
  p.dir = q.x >= p.x ? 1 : -1; p.cd -= dt; if (p.cd > 0) return; p.cd = (bow ? 1.15 : 0.8) + rnd() * 0.35; const R = RACES[p.race]; if (bow) fx('arrow', p.x, p.y, q.x, q.y); else fx('hit', (p.x + q.x) / 2, (p.y + q.y) / 2); if (chance(bow ? 0.4 : 0.2)) return;
  let dm = R.str * (0.6 + p.skill * 0.7) * (1 + 0.16 * e + (p.armed ? 0.3 : 0)) * rrange(0.35, 0.75) * (has(p, 'sterk') ? 1.2 : 1) * (p.bless > S.time ? 1.6 : 1) * (p.job === 'soldaat' ? 1.15 : 1); if (!p.foeA) dm *= 1 - 0.08 * eraOf(q) - (q.bless > S.time ? 0.35 : 0); q.hp -= dm; p.skill = Math.min(1, p.skill + 0.006);
  if (p.foeA) { if (!q.foe && q.k !== 'draak') { q.foe = p.id; q.foeA = 0; q.t = 8; } if (q.hp <= 0) { killAnimal(q); p.foeA = 0; p.kills++; if (q.k === 'draak') { life(p, `versloeg de draak ${q.name}`); p.title = 'drakendoder'; } else life(p, `versloeg een ${SPEC[q.k].n}`); const t = p.town && S.tById.get(p.town); if (t) give(t, 'food', SPEC[q.k].meat); } }
  else { if (!q.foe && !q.foeA) { q.foe = p.id; q.path = null; q.g = ''; } if (q.hp <= 0) { const a = p.army && S.armies.find(z => z.id === p.army); if (a) a.kills++; const L = relIf(sideOf(p), sideOf(q)), w = L && L.war && S.wars.find(z => z.id === L.war); if (w) { if (w.a === sideOf(q)) w.la++; else w.lb++; } S.killed++; die(q, 'strijd', p); p.foe = 0; } }
}
const eraOf = p => { const t = p.town && S.tById.get(p.town); return t ? t.era : 0; };

/* ---- the dragon ---- */
function dragonStep(a, dt) {
  a.act = 1; a.t -= dt; a.ph += dt * 5; if (a.until && S.time > a.until) { a.leave = 1; a.tx = a.x < G.W / 2 ? -20 : G.W + 20; a.ty = a.y; }
  if (!a.leave && (a.tx < 0 || a.t < 0)) { const c = S.towns.filter(t => dist2(t.x, t.y, a.x, a.y) < 8000); const t = c.length && chance(0.7) ? pick(c) : null; const x = t ? t.x + rrange(-8, 8) : a.x + rrange(-25, 25), y = t ? t.y + rrange(-8, 8) : a.y + rrange(-25, 25); a.tx = clamp(x, 2, G.W - 3); a.ty = clamp(y, 2, G.H - 3); a.t = 7; if (t) { t.alarm = S.time + DAY * 0.2; a.burnT = 2.5; } }
  const dx = a.tx - a.x, dy = a.ty - a.y, l = Math.hypot(dx, dy) || 1, d = SPEC.draak.sp * dt; a.dir = dx > 0 ? 1 : -1; if (l < d) { a.t = -1; if (a.leave) { killAnimal2(a); return; } } else { a.x += dx / l * d; a.y += dy / l * d; }
  if (a.burnT > 0) { a.burnT -= dt; a.fireT = (a.fireT || 0) - dt; if (a.fireT < 0) { a.fireT = 0.28; const x = clamp((a.x + a.dir * 2 + rrange(-1.5, 1.5)) | 0, 0, G.W - 1), y = clamp((a.y + 1 + rrange(-1, 1.5)) | 0, 0, G.H - 1); ignite(y * G.W + x, true); fx('flame', a.x + a.dir * 1.6, a.y - 1.2, x, y); near(x, y, 1.6, false, p => { if (!p.inside) { p.hp -= 14; if (p.hp <= 0) die(p, 'draak'); } }); } } else if (chance(dt * 0.35) && S.towns.some(t => dist2(t.x, t.y, a.x, a.y) < 140)) a.burnT = 1.6;
  a.sc = (a.sc || 0) - dt; if (a.sc < 0) { a.sc = 1.2; near(a.x, a.y, 9, false, p => { if ((p.job === 'soldaat' || p.army || p.brave > 0.92) && isAdult(p) && !p.foeA && !p.foe && !p.inside) { p.foeA = a.id; p.path = null; p.g = ''; } }); }
}
function killAnimal2(a) { const i = S.animals.indexOf(a); if (i >= 0) { S.animals[i] = S.animals[S.animals.length - 1]; S.animals.pop(); } a.dead = 1; addLog('draak', `De draak ${a.name} vliegt weg`, clamp(a.x, 0, G.W - 1), a.y, 2); }
