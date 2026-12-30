'use strict';
/* People: who they are, how their day looks, and what they do from moment to moment. */

function mkPerson(race, male, x, y, age, o = {}) {
  const R = RACES[race];
  const p = {
    id: S.nid++, race, male: male ? 1 : 0, name: firstName(race, male), fam: o.fam || familyName(race), born: S.time - age * YEAR, life: R.life * (0.84 + rnd() * 0.38),
    x, y, ox: rrange(-0.27, 0.27), oy: rrange(-0.22, 0.22), dir: chance(0.5) ? 1 : -1, ph: rnd() * 9, town: 0, home: 0, inside: 0, faith: 0, dev: 0, job: 'nomad', spouse: 0, ma: 0, pa: 0, maN: '', paN: '', kids: [],
    hp: R.hp, mhp: R.hp, sat: 78, satT: S.time, mood: 60, cha: rnd(), brave: rnd(), skill: 0, tr: [], act: 0, t: rnd() * 1.5, g: '', gi: 0, path: null, pi: 0, tx: 0, ty: 0, tn: 0, tries: 0, ck: '', cn: 0, rs: -1,
    army: 0, trek: 0, foe: 0, foeA: 0, cd: 0, oth: 0, sk: rint(R.skins.length), ha: rint(R.hairs.length), hs: rint(4), sched: null, lei: '', hist: [], day: -1, ate: -1, prayed: -1, preg: 0, sick: 0, grief: 0, bonds: [], land: S.time, wait: S.time + rrange(1.5, 5),
    trip: null, prophet: 0, title: '', bless: 0, know: 0, kills: 0, near: 0,
  };
  const n = 2 + rint(2), keys = Object.keys(TRAITS);
  for (let k = 0; k < 20 && p.tr.length < n; k++) { const c = pick(keys); if (p.tr.includes(c) || TCLASH.some(q => (q[0] === c && p.tr.includes(q[1])) || (q[1] === c && p.tr.includes(q[0])))) continue; p.tr.push(c); }
  if (race === RACE_ELF && chance(0.4) && !p.tr.includes('groen')) p.tr.push('groen');
  if (has(p, 'charm')) p.cha = Math.min(1, p.cha + 0.35); if (has(p, 'dapper')) p.brave = Math.min(1, p.brave + 0.4); if (has(p, 'laf')) p.brave *= 0.3;
  if (has(p, 'sterk')) p.mhp = p.hp = R.hp * 1.3; if (has(p, 'teer')) p.mhp = p.hp = R.hp * 0.75;
  p.lei = has(p, 'kunst') ? 'muziek' : has(p, 'gulzig') ? 'herberg' : has(p, 'zwerf') || has(p, 'dromer') || has(p, 'groen') ? 'wandel' : pick(['plein', 'plein', 'herberg', 'wandel', 'gezin', 'bezoek']);
  if (age < R.adult) p.job = o.town ? 'kind' : 'nomad';
  S.people.push(p); S.pById.set(p.id, p); return p;
}
const fullName = p => p.name + ' ' + p.fam;
function jobName(p) { const m = p.male ? 0 : 1; if (p.job === 'vorst') { if (typeof govTitle === 'function') { const g = govTitle(p); if (g) return g; } return RULER[p.race][m]; } if (p.prophet && p.job !== 'priest') return JOBS.profeet[m]; return (JOBS[p.job] || JOBS[''])[m]; }

/* ------------------------------------------------------------------ the day: [hour, what] */
const BLOCKS = {
  slaap: ['Slapen', '#27407f'], eten: ['Eten', '#f08a2c'], werk: ['Werken', '#3f8f5a'], bid: ['Bidden', '#8a5bc0'], vrij: ['Vrije tijd', '#e8b92e'], gezin: ['Bij het gezin', '#d9799b'], spel: ['Spelen', '#4fb5d6'],
  leer: ['Leren', '#5f7fd0'], rust: ['Rusten', '#a89f8d'], wandel: ['Wandelen', '#8cbf52'], wacht: ['Wacht lopen', '#c94a3b'],
};
function makeSched(p) {
  const r = n => hash2(p.id, n * 77) - 0.5, c = r(1) * 1.5 + (has(p, 'vroeg') ? -1.3 : 0) + (has(p, 'laat') ? 1.5 : 0), R = RACES[p.race], f = ageOf(p) / R.adult, a = [], add = (h, k) => a.push([Math.round(clamp(h, 0, 23.8) * 10) / 10, k]);
  const wake = clamp(6.2 + c, 4.3, 9.2), bed = clamp(21.9 + c * 0.8 + r(2), 19.6, 23.7), devout = p.faith && (p.dev > 55 || has(p, 'vroom'));
  add(0, 'slaap');
  if (f < 0.4) { add(7.4 + r(3), 'eten'); add(8.1, 'spel'); add(12, 'eten'); add(12.8, 'slaap'); add(14.4 + r(4), 'spel'); add(17.9, 'eten'); add(18.6, 'gezin'); add(19.5 + r(5), 'slaap'); }
  else if (f < 1) { add(wake + 0.4, 'eten'); add(8.4, 'leer'); add(12 + r(3), 'eten'); add(12.9, 'spel'); add(18, 'eten'); add(18.8, 'gezin'); add(20.6 + r(5), 'slaap'); }
  else if (p.job === 'oud') { add(wake, 'eten'); add(wake + 0.8, 'rust'); add(12 + r(3), 'eten'); add(12.9, 'wandel'); add(15, devout ? 'bid' : 'rust'); add(16, 'rust'); add(18, 'eten'); add(18.8, 'vrij'); add(21 + r(5), 'slaap'); }
  else if (p.job === 'soldaat' && hash2(p.id, 5) < 0.34) { a.length = 0; add(0, 'wacht'); add(6.4 + r(3), 'eten'); add(7.1, 'slaap'); add(14.3 + r(4), 'eten'); add(15, 'vrij'); add(18.4, 'eten'); add(19.2, 'wacht'); }
  else if (p.job === 'priest') { add(5.4 + r(3), 'bid'); add(6.6, 'eten'); add(7.4, 'werk'); add(12, 'eten'); add(12.8, 'werk'); add(17.4, 'bid'); add(18.5, 'eten'); add(19.3, 'vrij'); add(22 + r(5), 'slaap'); }
  else if (p.job === 'waard') { add(8.4 + r(3), 'eten'); add(9.2, 'werk'); add(13, 'eten'); add(13.8, 'gezin'); add(16.4, 'werk'); add(23.6, 'slaap'); }
  else if (p.job === 'bard') { add(9 + r(3) * 2, 'eten'); add(10, 'wandel'); add(13, 'eten'); add(14, 'werk'); add(18.2, 'eten'); add(19, 'werk'); add(23.4, 'slaap'); }
  else {
    const hard = has(p, 'ijver') ? 0.9 : has(p, 'lui') ? -1.4 : 0;
    add(wake, 'eten'); let w = wake + 0.7; if (devout) { add(w, 'bid'); w += 0.8; } add(w + (has(p, 'lui') ? 0.8 : 0), 'werk');
    const noon = 12.1 + r(3) * 1.2; add(noon, 'eten'); add(noon + 0.6 + (has(p, 'gulzig') ? 0.6 : 0), 'werk');
    const stop = clamp(17.2 + c * 0.5 + r(4) + hard, noon + 2.5, 19.4); if (p.faith && !devout && hash2(p.id, 9) < 0.35) { add(stop, 'bid'); add(stop + 0.7, 'vrij'); } else add(stop, 'vrij');
    const din = Math.max(stop + 0.9, 18.4 + r(6)); add(din, 'eten'); add(din + 0.7, p.kids.length && hash2(p.id, 11) < 0.55 ? 'gezin' : 'vrij'); add(Math.max(bed, din + 1.6), 'slaap');
  }
  a.sort((m, n) => m[0] - n[0]); return a;
}
function schedIdx(p, h) { const a = p.sched; let i = 0; for (let k = 1; k < a.length; k++) if (a[k][0] <= h) i = k; else break; return i; }
/* seconds until the current block ends */
function blockLeft(p, h, i) { const a = p.sched; let j = i + 1, e = j < a.length ? a[j][0] : 24 + (a.length > 1 && a[0][1] === a[i][1] ? a[1][0] : 0); return Math.max(0.6, (e - h) * HOUR); }

/* ------------------------------------------------------------------ going places */
function act(p, code, secs) { p.act = code; p.t = secs; }
function go(p, x, y, g, gi = 0, near = 0, limit = 1400) {
  if (p.rs >= 0 && g !== p.g) { /* keep reservation: caller set it for this goal */ }
  const path = findPath(p.x, p.y, x, y, limit, near); if (!path) return false;
  p.path = path; p.pi = 0; p.g = g; p.gi = gi; p.tx = x; p.ty = y; p.tn = near; p.tries = 0; p.act = A.WALK; p.inside = 0; return true;
}
function goB(p, b, g, gi) { const d = doorOf(b); return go(p, d[0], d[1], g, gi === undefined ? b.id : gi); }
const SPD = new Float32Array(32); for (let c = 0; c < 32; c++) SPD[c] = c === 0 ? 0.6 : clamp(Math.pow(4 / c, 0.55), 0.4, 1.5);
function moveP(p, dt) {
  const W = G.W, R = RACES[p.race], ti = (p.y | 0) * W + (p.x | 0), f = (S.time - p.born) / (R.adult * YEAR);
  let v = 2.55 * R.speed * SPD[G.cost[ti] & 31] * (f < 1 ? 0.62 + 0.38 * f : p.job === 'oud' ? 0.7 : 1); if (p.g === 'flee' || p.g === 'hide' || p.g === 'douse' || p.g === 'play') v *= 1.4; if (p.cn > 0) v *= 0.88; if (p.sick) v *= 0.7;
  let d = v * dt; const path = p.path;
  while (d > 0 && p.pi < path.length) {
    const i = path[p.pi]; if (G.cost[i] === 0 && p.pi < path.length - 1) { return repath(p); }
    const tx = (i % W) + 0.5 + p.ox, ty = ((i / W) | 0) + 0.5 + p.oy, dx = tx - p.x, dy = ty - p.y, l = Math.sqrt(dx * dx + dy * dy); if (dx > 0.05) p.dir = 1; else if (dx < -0.05) p.dir = -1;
    if (l <= d) { p.x = tx; p.y = ty; d -= l; p.pi++; p.ph += l; tread(i); } else { p.x += dx / l * d; p.y += dy / l * d; p.ph += d; d = 0; }
  }
  if (p.pi < path.length) return true;
  if (p.tries < 8 && dist2(p.x, p.y, p.tx + 0.5, p.ty + 0.5) > (p.tn + 1.6) * (p.tn + 1.6)) return repath(p);   // long trips are walked in stretches
  return false;
}
function repath(p) { p.tries++; const q = p.tries < 8 ? findPath(p.x, p.y, p.tx, p.ty, 3000, p.tn) : null; if (q && q.length) { p.path = q; p.pi = 0; return true; } p.path = null; p.g = ''; p.t = 0.4; p.act = A.IDLE; return true; }
/* feet wear a track into the grass; busy tracks become paths */
function tread(i) {
  const w = G.wear[i]; if (G.road[i] >= 2 || G.bld[i]) return;
  if (w < 250 && rnd() < 0.55) { G.wear[i] = w + 3; if ((w & 15) > 12) G.dirtyB = true; if (w > 150 && G.road[i] === 0 && G.terr[i] !== T.RIVER && !(isTree(G.feat[i]) && G.grow[i] > 120)) setRoad(i, 1); }
}

/* ------------------------------------------------------------------ body */
function needs(p) {
  const e = S.time - p.satT; if (e <= 0) return true; p.satT = S.time; const size = isAdult(p) ? 1 : 0.6;
  p.sat -= e / DAY * 92 * (p.town || p.army ? 1 : 0.55) * (p.army ? 0.4 : 1); const t = e / DAY;
  if (p.sat <= 0) { p.sat = 0; p.hp -= t * p.mhp * 0.55; if (p.hp <= 0) { die(p, 'honger'); return false; } } else if (p.sat > 25 && !p.sick && p.hp < p.mhp) p.hp = Math.min(p.mhp, p.hp + t * p.mhp * 0.5);
  if (p.sick) { p.sick -= t; p.hp -= t * p.mhp * (has(p, 'teer') ? 0.42 : 0.28) * (isOld(p) ? 1.6 : ageOf(p) < 4 ? 1.3 : 1); if (p.hp <= 0) { die(p, 'ziekte'); return false; } if (p.sick <= 0) p.sick = 0; }
  return size > 0;
}
function eatMeal(p, t) { const big = p.sat < 30 ? 1.8 : 1, n = (isAdult(p) ? 0.34 : 0.2) * (has(p, 'gulzig') ? 1.25 : has(p, 'zuinig') ? 0.85 : 1) * big; if (t.food >= n) { t.food -= n; p.sat = Math.min(100, p.sat + 36 * big); } else { p.sat = Math.min(100, p.sat + 36 * big * (t.food / n)); t.food = 0; } }

function stepPerson(p, dt) {
  if (p.foe || p.foeA) { fightStep(p, dt); return; }
  if (p.path) { if (moveP(p, dt)) return; p.path = null; const g = GOALS[p.g]; if (g) { p.t = 0.5; p.act = A.IDLE; g.at(p); } else p.g = ''; return; }
  p.t -= dt; if (p.t > 0) return;
  if (p.g) { const g = GOALS[p.g]; p.g = ''; if (g && g.end) g.end(p); if (p.path || p.g || p.dead) return; }
  if (!needs(p)) return;
  if (p.day !== dayNow()) { p.day = dayNow(); dailyPerson(p); if (p.dead) return; }
  if (p.rs >= 0) { if (G.resv[p.rs] === p.id) G.resv[p.rs] = 0; p.rs = -1; }
  p.oth = 0; think(p); if (!p.path && p.t <= 0) { p.t = 0.8 + rnd(); p.act = A.IDLE; }
}

/* ------------------------------------------------------------------ deciding */
function think(p) {
  if (p.army) return armyThink(p); if (p.trek) return trekThink(p); if (p.trip) return tripThink(p);
  const t = p.town ? S.tById.get(p.town) : null; if (!t) { p.town = 0; return thinkNomad(p); }
  if (p.cn > 0 && haul(p, t)) return;
  if (S.time < t.alarm && thinkAlarm(p, t)) return;
  const h = hourNow(); if (!p.sched) p.sched = makeSched(p); const bi = schedIdx(p, h); let k = p.sched[bi][1];
  if (t.feast === dayNow() && h > 17.6 && h < 23.2 && k !== 'wacht' && ageOf(p) > 3) k = 'feest';
  if (p.sat < 14 && k !== 'slaap' && k !== 'eten') { if (t.food > 0.5) { p.ate = -1; k = 'eten'; } else if (forage(p)) return; }
  // a meal that was missed because of work is eaten as soon as there is time
  if (k !== 'slaap' || p.sat < 25) { let mb = -1; for (let j = bi; j >= 0; j--) if (p.sched[j][1] === 'eten') { mb = j; break; } if (k === 'eten' && mb < 0) mb = bi; const key = dayNow() * 16 + mb; if (mb >= 0 && p.ate < key) { p.ate = key; if (goEat(p, t)) return; } }
  if (k === 'eten') { k = p.sched[(bi + 1) % p.sched.length][1]; if (k === 'slaap' || k === 'eten') k = 'vrij'; }
  if (S.fires.length && k !== 'slaap' && isAdult(p) && douse(p, t)) return;
  if (p.grief > S.time && chance(0.4) && k !== 'slaap' && goMourn(p, t)) return;
  switch (k) {
    case 'slaap': return goSleep(p, t, h, bi);
    case 'werk': if (work(p, t)) return; break;
    case 'bid': if (p.faith && p.prayed !== dayNow() * 16 + bi) { p.prayed = dayNow() * 16 + bi; if (goPray(p, t)) return; } break;
    case 'gezin': if (goHome(p, t, 'home')) return; break;
    case 'spel': return goPlay(p, t); case 'leer': { const s = doneB(t, 'school'); if (s && goB(p, s, 'learn')) return; return goPlay(p, t); }
    case 'rust': if (goPlaza(p, t, 'rest')) return; break; case 'wandel': if (goWalk(p, t)) return; break;
    case 'wacht': if (patrol(p, t)) return; break; case 'feest': if (goPlaza(p, t, 'dance')) return; break;
  }
  leisure(p, t);
}
function goHome(p, t, g) { const b = p.home && S.bById.get(p.home); if (b) return goB(p, b, g); return go(p, clamp(t.x + rint(5) - 2, 0, G.W - 1), clamp(t.y + 1 + rint(3), 0, G.H - 1), g, 0, 1); }
function goSleep(p, t) { if (!goHome(p, t, 'sleep')) act(p, A.SLEEP, 4); }
function goEat(p, t) { const b = p.home && S.bById.get(p.home); if (b && dist2(p.x, p.y, b.x, b.y) < 260) return goB(p, b, 'eat'); if (dist2(p.x, p.y, t.x, t.y) < 120) return go(p, t.x + rint(5) - 2, t.y + rint(5) - 2, 'eat', 0, 1); p.g = 'eat'; act(p, A.EAT, 1.6); return true; }
function goPlaza(p, t, g) { const a = rnd() * 6.283, r = 1.3 + rnd() * 2.4; return go(p, clamp(Math.round(t.x + Math.cos(a) * r), 0, G.W - 1), clamp(Math.round(t.y + Math.sin(a) * r), 0, G.H - 1), g, 0, 1); }
function goWalk(p, t) { for (let k = 0; k < 4; k++) { const a = rnd() * 6.283, r = 5 + rnd() * 9, x = Math.round(t.x + Math.cos(a) * r), y = Math.round(t.y + Math.sin(a) * r); if (inb(x, y) && G.cost[y * G.W + x] && G.cost[y * G.W + x] < 9 && G.region[y * G.W + x] === G.region[(p.y | 0) * G.W + (p.x | 0)]) return go(p, x, y, 'walk'); } return false; }
function goPlay(p, t) { const b = p.home && S.bById.get(p.home), cx = b && ageOf(p) < RACES[p.race].adult * 0.4 ? b.x : t.x, cy = b && ageOf(p) < RACES[p.race].adult * 0.4 ? b.y + 2 : t.y; const x = clamp(cx + rint(9) - 4, 0, G.W - 1), y = clamp(cy + rint(9) - 4, 0, G.H - 1); if (G.cost[y * G.W + x] && go(p, x, y, 'play')) return; act(p, A.PLAY, 1.2 + rnd()); }
function goPray(p, t) { const b = doneB(t, 'temple') || doneB(t, 'shrine'); if (b) { const d = doorOf(b); return go(p, clamp(d[0] + rint(5) - 2, 0, G.W - 1), clamp(d[1] + rint(2), 0, G.H - 1), 'pray', b.id, 1); } return goPlaza(p, t, 'pray'); }
function goMourn(p, t) { if (!t.cem) return false; const i = t.cem, x = i % G.W, y = (i / G.W) | 0; if (dist2(p.x, p.y, x, y) > 900) return false; return go(p, clamp(x + rint(3) - 1, 0, G.W - 1), clamp(y + rint(3) - 1, 0, G.H - 1), 'mourn', 0, 1); }
function leisure(p, t) {
  const r = rnd(); let l = r < 0.6 ? p.lei : pick(['plein', 'plein', 'wandel', 'gezin', 'bezoek', 'herberg']);
  if (S.weather.rain > 0.4 && l !== 'herberg' && chance(0.6)) l = 'gezin';
  if (!p.spouse && isAdult(p) && !isOld(p) && chance(0.5)) l = 'plein';
  if (l === 'herberg') { const b = doneB(t, 'inn'); if (b && goB(p, b, 'inn')) return; l = 'plein'; }
  if (l === 'muziek') { if (goPlaza(p, t, 'music')) return; }
  if (l === 'wandel' && goWalk(p, t)) return; if (l === 'gezin' && goHome(p, t, 'home')) return;
  if (l === 'bezoek' && p.bonds.length) { const q = S.pById.get(pick(p.bonds).id); if (q && q.town === p.town && !q.army && !q.trip && dist2(p.x, p.y, q.x, q.y) < 500 && go(p, q.x | 0, q.y | 0, 'talk', q.id, 1)) return; }
  if (goPlaza(p, t, 'plaza')) return; act(p, A.IDLE, 1.5 + rnd() * 2);
}
function thinkAlarm(p, t) {
  const fighter = p.job === 'soldaat' || (isAdult(p) && !isOld(p) && p.brave > 0.72 - (p.race === RACE_ORC ? 0.3 : 0));
  if (fighter) { const e = nearest(p.x, p.y, 16, false, q => hostile(p, q)); if (e) { p.foe = e.id; return true; } if (go(p, clamp(t.x + rint(7) - 3, 0, G.W - 1), clamp(t.y + rint(7) - 3, 0, G.H - 1), 'patrol', 0, 1)) return true; }
  const e = nearest(p.x, p.y, 9, false, q => hostile(p, q)); if (e && chance(0.5)) { const a = Math.atan2(p.y - e.y, p.x - e.x) + rrange(-0.5, 0.5), x = clamp((p.x + Math.cos(a) * 9) | 0, 1, G.W - 2), y = clamp((p.y + Math.sin(a) * 9) | 0, 1, G.H - 2); if (G.cost[y * G.W + x] && go(p, x, y, 'flee')) return true; }
  return goHome(p, t, 'hide');
}

/* ------------------------------------------------------------------ newcomers without a village */
function thinkNomad(p) {
  if (p.job !== 'nomad') { p.job = 'nomad'; p.sched = null; }
  if (p.sat < 40 && forage(p)) return;
  if (S.time < p.wait || !isAdult(p)) {
    if (!isAdult(p)) { const q = nearest(p.x, p.y, 20, false, z => z.id !== p.id && !z.town && isAdult(z)) || nearest(p.x, p.y, 24, false, z => z.town); if (q && q.town) { joinTown(p, S.tById.get(q.town)); return; } if (q && go(p, q.x | 0, q.y | 0, 'wander', 0, 2)) return; }
    const x = clamp((p.x + rint(9) - 4) | 0, 0, G.W - 1), y = clamp((p.y + rint(9) - 4) | 0, 0, G.H - 1); if (G.cost[y * G.W + x] && go(p, x, y, 'wander')) return; act(p, A.IDLE, 1 + rnd()); return;
  }
  const reg = G.region[(p.y | 0) * G.W + (p.x | 0)]; let best = null, bd = 1e9;
  for (const t of S.towns) { if (G.region[t.y * G.W + t.x] !== reg) continue; const d = dist(p.x, p.y, t.x, t.y), own = t.race === p.race; if (own ? d < 46 : (S.time - p.land > DAY * 2.5 && d < 60 && affinity(p.race, t.race) > -8)) { if (d < bd) { bd = d; best = t; } } }
  if (best) { if (go(p, best.x, best.y, 'join', best.id, 2, 6000)) return; }
  let lead = p, n = 0; near(p.x, p.y, 18, false, q => { if (!q.town && !q.army && q.race === p.race && isAdult(q)) { n++; if (q.cha > lead.cha) lead = q; } });
  if (lead !== p) { if (go(p, lead.x | 0, lead.y | 0, 'wander', 0, 2)) return; act(p, A.IDLE, 2); return; }
  const site = findTownSite(p.race, p.x, p.y, 17, null, 20);
  if (site >= 0 && go(p, site % G.W, (site / G.W) | 0, 'found', site)) return;
  const a = rnd() * 6.283, x = clamp((p.x + Math.cos(a) * 14) | 0, 1, G.W - 2), y = clamp((p.y + Math.sin(a) * 14) | 0, 1, G.H - 2); if (G.cost[y * G.W + x] && go(p, x, y, 'wander')) return; act(p, A.IDLE, 2);
}
function forage(p) {
  const i = nearestTile(p.x, p.y, 14, j => (G.feat[j] === F.BUSH || G.feat[j] === F.MUSH) && G.grow[j] > 150 && !G.resv[j]); if (i < 0) { if (!p.town) p.sat = Math.max(p.sat, 30); return false; }
  G.resv[i] = p.id; p.rs = i; return go(p, i % G.W, (i / G.W) | 0, 'forage', i, 1);
}
function douse(p, t) { const f = S.fires.find(q => dist2(q.x, q.y, p.x, p.y) < 150); if (!f || chance(0.3)) return false; return go(p, f.x, f.y, 'douse', f.y * G.W + f.x, 1.6); }

/* ------------------------------------------------------------------ carrying home */
function storeOf(p, t) { let b = null, bd = 1e9; for (const q of t.blds) if (q.prog >= 1 && (q.type === 'store' || q.type === 'fire')) { const d = dist2(p.x, p.y, q.x, q.y) + (q.type === 'fire' ? 30 : 0); if (d < bd) { bd = d; b = q; } } return b; }
function haul(p, t) { const b = storeOf(p, t); if (!b) { p.cn = 0; return false; } if (goB(p, b, 'haul')) return true; p.cn = 0; return false; }
function give(t, k, n) { const c = t.cap * (k === 'food' ? 1.6 : 1); t[k] = Math.min(Math.max(c, t[k]), t[k] + n); t.made[k] = (t.made[k] || 0) + n; }
const bonus = (p, t) => (1 + 0.12 * t.era + (t.tools > t.people.length * 0.3 ? 0.18 : 0)) * (has(p, 'ijver') ? 1.2 : has(p, 'lui') ? 0.8 : 1) * (has(p, 'handig') ? 1.1 : 1);

/* ------------------------------------------------------------------ what happens on arrival and when a job is finished */
const faceTile = (p, i) => { const x = i % G.W + 0.5; p.dir = x >= p.x ? 1 : -1; };
const GOALS = {
  chop: { at(p) { const i = p.gi; if (!isTree(G.feat[i])) { p.g = ''; return; } faceTile(p, i); act(p, A.CHOP, 4.6 / bonus(p, S.tById.get(p.town) || DUMMY)); },
    end(p) { const i = p.gi; if (!isTree(G.feat[i])) return; const t = S.tById.get(p.town), n = 3 + Math.round(G.grow[i] / 85); if (p.race === RACE_ELF && G.grow[i] > 170) { G.grow[i] = 118; } else { fx('fall', i % G.W + 0.5, ((i / G.W) | 0) + 1, G.feat[i]); setFeat(i, F.STUMP, 0); } p.ck = 'wood'; p.cn = n; if (t) t.cut++; } },
  plant: { at(p) { act(p, A.PLANT, 2.4); }, end(p) { const i = p.gi; if (!G.feat[i] && !G.bld[i] && !G.road[i] && TERR[G.terr[i]].fert > 0.1) setFeat(i, wildTree(G.terr[i], G.temp[i]), 10); } },
  haul: { at(p) { act(p, A.LOAD, 0.6); }, end(p) { const t = S.tById.get(p.town); if (t && p.cn) give(t, p.ck, p.cn); p.cn = 0; p.ck = ''; } },
  quarry: { at(p) { faceTile(p, p.gi); act(p, A.MINE, 5 / bonus(p, S.tById.get(p.town) || DUMMY)); },
    end(p) { const i = p.gi, f = G.feat[i]; p.ck = 'stone'; p.cn = 4; if (f === F.IRON) { p.ck = 'iron'; p.cn = 3; } else if (f === F.GOLD) { p.ck = 'gold'; p.cn = 2; } if (f >= F.ROCK && f <= F.GOLD) { const n = G.grow[i] - (f === F.ROCK ? 42 : 20); if (n <= 0) setFeat(i, 0, 0); else G.grow[i] = n; } fx('dust', i % G.W + 0.5, ((i / G.W) | 0) + 0.8); } },
  mineIn: { at(p) { p.inside = p.gi; act(p, A.MINE, 7 / bonus(p, S.tById.get(p.town) || DUMMY)); }, end(p) { p.inside = 0; const t = S.tById.get(p.town), r = rnd(); const w = t && t.iron < 25 ? 0.38 : 0.2; p.ck = r < w ? 'iron' : r < w + 0.07 ? 'gold' : 'stone'; p.cn = p.ck === 'stone' ? 6 : p.ck === 'iron' ? 4 : 2; if (p.race === RACE_DWARF) p.cn += 1; } },
  fetch: { at(p) { act(p, A.LOAD, 0.5); }, end(p) { const b = S.bById.get(p.gi), t = S.tById.get(p.town); if (!b || !t || b.prog >= 1) return; for (const k in b.need) { const n = Math.min(6, b.need[k], Math.floor(t[k])); if (n > 0) { t[k] -= n; b.need[k] -= n; p.ck = k; p.cn = 0; p.bn = n; if (!goB2(p, b, 'bring')) { t[k] += n; b.need[k] += n; p.bn = 0; } return; } } } },
  bring: { at(p) { act(p, A.LOAD, 0.5); }, end(p) { const b = S.bById.get(p.gi); if (b) b.got += p.bn || 0; p.bn = 0; p.ck = ''; } },
  build: { at(p) { const b = S.bById.get(p.gi); if (!b || (b.prog >= 1 && b.hp >= 100)) { p.g = ''; return; } p.dir = b.x + b.w / 2 >= p.x ? 1 : -1; act(p, A.BUILD, 2.6); }, end(p) { hammer(p); } },
  pave: { at(p) { act(p, A.BUILD, 1.3); }, end(p) { const t = S.tById.get(p.town), i = p.gi; if (!t) return; if (G.terr[i] === T.RIVER) { if (t.wood >= 3) { t.wood -= 3; setRoad(i, 3); } } else if (t.stone >= 1 && !G.bld[i]) { t.stone -= 0.5; setRoad(i, 2); } } },
  sow: { at(p) { act(p, A.FARM, 2.4); }, end(p) { const b = S.bById.get(p.gi); if (b && b.st === 0) { b.st = 1; b.gr = 0; } } },
  tend: { at(p) { act(p, A.FARM, 2.6); }, end(p) { const b = S.bById.get(p.gi); if (b && b.st === 1) b.gr = Math.min(1, b.gr + 0.06); } },
  reap: { at(p) { act(p, A.HARVEST, 2.8); }, end(p) { const b = S.bById.get(p.gi), t = S.tById.get(p.town); if (b && b.st === 2 && t) { b.st = 0; b.gr = 0; p.ck = 'food'; p.cn = Math.round(7 * (0.55 + b.fert * 0.55) * (1 + 0.14 * t.era) * (doneB(t, 'mill') ? 1.25 : 1)); } } },
  gather: { at(p) { faceTile(p, p.gi); act(p, A.GATHER, 3.2); }, end(p) { const i = p.gi; if ((G.feat[i] === F.BUSH || G.feat[i] === F.MUSH) && G.grow[i] > 120) { G.grow[i] = 30; markChunk(i); p.ck = 'food'; p.cn = G.feat[i] === F.MUSH ? 5 : 4; } } },
  forage: { at(p) { faceTile(p, p.gi); act(p, A.GATHER, 2.2); }, end(p) { const i = p.gi; if ((G.feat[i] === F.BUSH || G.feat[i] === F.MUSH) && G.grow[i] > 120) { G.grow[i] = 30; markChunk(i); p.sat = Math.min(100, p.sat + 60); } } },
  fish: { at(p) { faceTile(p, p.gi); act(p, A.FISH, 6.5); }, end(p) { p.ck = 'food'; p.cn = 2 + rint(4); fx('splash', p.gi % G.W + 0.5, ((p.gi / G.W) | 0) + 0.5); } },
  hunt: { at(p) { const a = S.animals.find(q => q.id === p.gi); if (!a) { p.g = ''; return; } if (dist2(p.x, p.y, a.x, a.y) > 30) { if (p.near++ < 3 && go(p, a.x | 0, a.y | 0, 'hunt', a.id, 4)) return; p.g = ''; return; } p.dir = a.x >= p.x ? 1 : -1; act(p, A.HUNT, 0.9); },
    end(p) { const a = S.animals.find(q => q.id === p.gi); if (!a) return; fx('arrow', p.x, p.y, a.x, a.y); if (chance(0.72)) { const n = SPEC[a.k].meat; killAnimal(a); if (go(p, a.x | 0, a.y | 0, 'butcher', n, 1)) return; } else scare(a, p.x, p.y); } },
  butcher: { at(p) { act(p, A.LOAD, 1.2); }, end(p) { p.ck = 'food'; p.cn = p.gi; } },
  eat: { at(p) { const b = p.gi && S.bById.get(p.gi); if (b && b.type === 'house') p.inside = b.id; act(p, A.EAT, 1.3 + rnd() * 0.6); }, end(p) { const t = S.tById.get(p.town); if (t) eatMeal(p, t); } },
  sleep: { at(p) { const b = p.gi && S.bById.get(p.gi); if (b && b.type === 'house') p.inside = b.id; const h = hourNow(); if (!p.sched) p.sched = makeSched(p); const i = schedIdx(p, h); act(p, A.SLEEP, p.sched[i][1] === 'slaap' ? blockLeft(p, h, i) : 3); }, end(p) { if (!p.inside && !p.home) p.mood = Math.max(5, p.mood - 2); } },
  home: { at(p) { const b = p.gi && S.bById.get(p.gi); if (b) p.inside = b.id; act(p, A.SIT, 4 + rnd() * 4); }, end(p) { p.mood = Math.min(100, p.mood + 0.7); } },
  hide: { at(p) { const b = p.gi && S.bById.get(p.gi); if (b) p.inside = b.id; act(p, A.IDLE, 5 + rnd() * 3); } },
  flee: { at(p) { act(p, A.IDLE, 2); } },
  plaza: { at(p) { meet(p); }, end(p) { chat(p); } },
  talk: { at(p) { const q = S.pById.get(p.gi); if (q && dist2(p.x, p.y, q.x, q.y) < 9 && !q.inside && q.act !== A.SLEEP) { p.oth = q.id; p.dir = q.x >= p.x ? 1 : -1; act(p, A.TALK, 3 + rnd() * 2); if (!q.path && !q.foe && q.act !== A.FIGHT) { q.dir = -p.dir; } } else meet(p); }, end(p) { chat(p); } },
  walk: { at(p) { act(p, A.SIT, 2.5 + rnd() * 3); }, end(p) { p.mood = Math.min(100, p.mood + (has(p, 'groen') ? 2 : 0.8)); } },
  inn: { at(p) { p.inside = p.gi; act(p, A.DRINK, 5 + rnd() * 4); }, end(p) { p.inside = 0; p.mood = Math.min(100, p.mood + 1.8); const t = S.tById.get(p.town), q = t && t.people.find(z => z.act === A.DRINK && z.gi === p.gi && z.id !== p.id); if (q) social(p, q, 1); } },
  serve: { at(p) { p.inside = p.gi; act(p, A.TRADE, 8); }, end(p) { p.inside = 0; } },
  pray: { at(p) { act(p, A.PRAY, 3.4); }, end(p) { p.dev = Math.min(100, p.dev + (has(p, 'vroom') ? 5 : 3)); p.mood = Math.min(100, p.mood + 1.5); } },
  service: { at(p) { act(p, A.PREACH, 5); fx('holy', p.x, p.y, p.faith); }, end(p) { near(p.x, p.y, 6, false, q => { if (q.id !== p.id) { if (q.faith === p.faith) q.dev = Math.min(100, q.dev + 4); else sway(q, p.faith, 0.12 + p.cha * 0.15); } }); } },
  preach: { at(p) { act(p, A.PREACH, 4.5); }, end(p) { near(p.x, p.y, 5, false, q => { if (q.id !== p.id && q.faith !== p.faith) sway(q, p.faith, (p.prophet ? 0.5 : 0.16) * (0.5 + p.cha)); else if (q.id !== p.id) q.dev = Math.min(100, q.dev + (p.prophet ? 6 : 2)); }); } },
  train: { at(p) { act(p, A.TRAIN, 4 + rnd() * 2); }, end(p) { p.skill = Math.min(1, p.skill + 0.025); } },
  patrol: { at(p) { act(p, A.GUARD, 2.5 + rnd() * 3); }, end(p) { const w = nearest(p.x, p.y, 8, true, a => SPEC[a.k].pred); if (w) p.foeA = w.id; } },
  play: { at(p) { act(p, A.PLAY, 0.6 + rnd() * 1.8); }, end(p) { p.mood = Math.min(100, p.mood + 0.6); } },
  learn: { at(p) { p.inside = p.gi; act(p, A.LEARN, 6); }, end(p) { p.inside = 0; p.know += 1; const r = realmOf(p); if (r) r.know += 0.03; } },
  teach: { at(p) { p.inside = p.gi; act(p, A.LEARN, 8); }, end(p) { p.inside = 0; const r = realmOf(p); if (r) r.know += 0.12; } },
  rest: { at(p) { if (chance(0.5)) meet(p); else act(p, A.SIT, 5 + rnd() * 4); }, end(p) { chat(p); } },
  smithy: { at(p) { act(p, A.SMITH, 6); }, end(p) { const t = S.tById.get(p.town); if (!t || t.iron < 1) return; t.iron -= 1; if (t.tools < t.people.length * 0.5 || !needArms(t)) t.tools += 2; else t.arms += 1; } },
  rule: { at(p) { p.inside = p.gi; act(p, A.RULE, 8); }, end(p) { p.inside = 0; const r = realmOf(p); if (r) r.know += 0.05; } },
  inspect: { at(p) { act(p, A.GUARD, 3); }, end(p) { near(p.x, p.y, 4, false, q => { if (q.town === p.town) q.mood = Math.min(100, q.mood + 0.6 * p.cha); }); } },
  dance: { at(p) { act(p, A.DANCE, 4 + rnd() * 4); }, end(p) { p.mood = Math.min(100, p.mood + 2.5); if (chance(0.5)) { meetNow(p); chat(p); } } },
  music: { at(p) { act(p, A.MUSIC, 6 + rnd() * 3); }, end(p) { near(p.x, p.y, 5, false, q => { q.mood = Math.min(100, q.mood + 1); }); } },
  mourn: { at(p) { act(p, A.MOURN, 4); }, end(p) { p.grief -= DAY * 0.3; } },
  heal: { at(p) { const q = S.pById.get(p.gi); if (!q) { p.g = ''; return; } p.oth = q.id; act(p, A.HEAL, 3.5); }, end(p) { const q = S.pById.get(p.gi); if (q) { q.sick = Math.max(0, q.sick - 1); q.hp = Math.min(q.mhp, q.hp + q.mhp * 0.35); fx('heart', q.x, q.y); } } },
  douse: { at(p) { act(p, A.LOAD, 0.9); }, end(p) { const i = p.gi; for (const f of S.fires) if (dist2(f.x, f.y, i % G.W, (i / G.W) | 0) < 3.2) f.t -= 5; fx('splash', i % G.W + 0.5, ((i / G.W) | 0) + 0.5); } },
  wander: { at(p) { act(p, A.IDLE, 0.8 + rnd() * 2); } },
  join: { at(p) { act(p, A.TALK, 1); }, end(p) { const t = S.tById.get(p.gi); if (t) joinTown(p, t); } },
  found: { at(p) { act(p, A.BUILD, 2.5); }, end(p) { const i = p.gi, x = i % G.W, y = (i / G.W) | 0; if (S.towns.some(t => dist2(t.x, t.y, x, y) < 260)) return; foundTown(p, x, y, null); } },
  trek: { at(p) { act(p, A.IDLE, 1.5); }, end(p) { trekArrive(p); } },
  march: { at(p) { act(p, A.GUARD, 1); } }, muster: { at(p) { act(p, A.GUARD, 2); } },
  trade: { at(p) { act(p, A.TRADE, 4); }, end(p) { tradeArrive(p); } },
  tradeBack: { at(p) { act(p, A.LOAD, 1); }, end(p) { tradeHome(p); } },
  mission: { at(p) { act(p, A.PREACH, 5); }, end(p) { missionStep(p); } },
};
const DUMMY = { era: 0, tools: 0, people: [] };
function goB2(p, b, g) { const d = doorOf(b); return go(p, d[0], d[1], g, b.id, 1); }

function hammer(p) {
  const b = S.bById.get(p.gi), t = S.tById.get(p.town); if (!b || !t) return;
  if (b.prog >= 1) { b.hp = Math.min(100, b.hp + 14); return; }
  const max = b.tot ? b.got / b.tot : 1; b.prog = Math.min(max, b.prog + 2.6 * bonus(p, t) / b.work); fx('chip', b.x + b.w / 2, b.y + b.h * 0.8);
  if (b.prog >= 0.999) { b.prog = 1; b.hp = 100; built(b, t, p); }
}

/* ------------------------------------------------------------------ work by profession */
function work(p, t) {
  switch (p.job) {
    case 'hout': return wChop(p, t); case 'boer': return wFarm(p, t); case 'bouw': return wBuild(p, t) || wChop(p, t); case 'mijn': return wMine(p, t); case 'zoek': return wGather(p, t) || wFish(p, t) || wChop(p, t);
    case 'vis': return wFish(p, t) || wGather(p, t); case 'jacht': return wHunt(p, t) || wGather(p, t); case 'smid': { const b = doneB(t, 'smith'); if (b && t.iron >= 1) return goB(p, b, 'smithy'); return wMine(p, t); }
    case 'handel': return wTrade(p, t) || wGather(p, t); case 'priest': return wPriest(p, t); case 'soldaat': return wSoldier(p, t);
    case 'vorst': case 'leider': { const b = doneB(t, 'hall'); const r = rnd(); if (b && r < 0.45) return goB(p, b, 'rule'); if (r < 0.8 && t.blds.length > 1) { const q = pick(t.blds); return goB2(p, q, 'inspect'); } if (t.people.length < 14) return wBuild(p, t) || wChop(p, t) || wGather(p, t); return goPlaza(p, t, 'plaza'); }
    case 'leraar': { const b = doneB(t, 'school'); return b ? goB(p, b, 'teach') : wGather(p, t); }
    case 'genees': { const q = t.people.find(z => z.sick > 0 || z.hp < z.mhp * 0.6); if (q && !q.army && !q.trip) return go(p, q.x | 0, q.y | 0, 'heal', q.id, 1); return wGather(p, t); }
    case 'waard': { const b = doneB(t, 'inn'); return b ? goB(p, b, 'serve') : wGather(p, t); }
    case 'bard': return goPlaza(p, t, 'music');
    default: return wGather(p, t) || wChop(p, t);
  }
}
function wChop(p, t) {
  if (t.wood >= t.cap * 0.96) return t.people.length > 8 && chance(0.5) ? wPlant(p, t) : wGather(p, t);
  if ((p.race === RACE_ELF || t.green > 0.4 || has(p, 'groen')) && t.cut > 2 && chance(0.4)) { if (wPlant(p, t)) return true; }
  const reg = G.region[t.y * G.W + t.x], i = nearestTile(p.x, p.y, 17, j => isTree(G.feat[j]) && G.grow[j] > 145 && !G.resv[j] && G.region[j] === reg && dist2(j % G.W, (j / G.W) | 0, t.x, t.y) < 800);
  if (i < 0) { if (dist2(p.x, p.y, t.x, t.y) > 60) return go(p, t.x + rint(5) - 2, t.y + 2, 'walk', 0, 1); return wPlant(p, t); }
  G.resv[i] = p.id; p.rs = i; if (go(p, i % G.W, (i / G.W) | 0, 'chop', i, 1)) return true; G.resv[i] = 0; p.rs = -1; return false;
}
function wPlant(p, t) { const i = nearestTile(t.x + rint(17) - 8, t.y + rint(17) - 8, 6, j => !G.feat[j] && !G.bld[j] && !G.road[j] && G.wear[j] < 60 && TERR[G.terr[j]].fert > 0.2 && dist2(j % G.W, (j / G.W) | 0, t.x, t.y) > 36); if (i < 0) return false; t.cut = Math.max(0, t.cut - 1); return go(p, i % G.W, (i / G.W) | 0, 'plant', i); }
function wFarm(p, t) {
  const cold = seasonNow() === 3 && t.temp < 185; let best = null, bs = 1e9, g = '';
  for (const b of t.blds) {
    if (b.type !== 'field' || b.prog < 1 || b.busy > S.time) continue; let s = dist(p.x, p.y, b.x, b.y), k;
    if (b.st === 2) { k = 'reap'; s -= 40; } else if (b.st === 0) { if (cold) continue; k = 'sow'; s -= 20; } else { if (b.gr > 0.85) continue; k = 'tend'; } if (s < bs) { bs = s; best = b; g = k; }
  }
  if (!best) return wBuild(p, t) || (t.wood < t.cap * 0.5 && wChop(p, t)) || wGather(p, t);
  if (go(p, best.x + rint(2), best.y + rint(2), g, best.id)) { best.busy = S.time + 14; return true; } best.busy = S.time + DAY; return false;
}
function wGather(p, t) { const i = nearestTile(p.x, p.y, 16, j => (G.feat[j] === F.BUSH || G.feat[j] === F.MUSH) && G.grow[j] > 170 && !G.resv[j] && dist2(j % G.W, (j / G.W) | 0, t.x, t.y) < 700); if (i < 0) return false; G.resv[i] = p.id; p.rs = i; return go(p, i % G.W, (i / G.W) | 0, 'gather', i, 1); }
function wFish(p, t) { if (!t.shore.length) return false; const s = pick(t.shore); return go(p, s[0] % G.W, (s[0] / G.W) | 0, 'fish', s[1], 0, 2200); }
function wHunt(p, t) { const a = nearest(p.x, p.y, 24, true, q => SPEC[q.k].meat && !SPEC[q.k].pred && !q.own) || nearest(p.x, p.y, 12, true, q => q.k === 'wolf'); if (!a) return false; if (SPEC[a.k].pred) { p.foeA = a.id; return true; } p.near = 0; return go(p, a.x | 0, a.y | 0, 'hunt', a.id, 4); }
function wMine(p, t) {
  if (t.stone >= t.cap * 0.95 && t.iron >= t.cap * 0.5) return wBuild(p, t) || wChop(p, t);
  const b = doneB(t, 'mine'); if (b && chance(0.85)) return goB(p, b, 'mineIn');
  const reg = G.region[t.y * G.W + t.x], wantI = t.era >= 1 && t.iron < 20;
  let i = nearestTile(p.x, p.y, 20, j => { const f = G.feat[j]; return ((f === F.ROCK) || (wantI && f === F.IRON) || f === F.GOLD) && !G.resv[j] && G.region[j] === reg && dist2(j % G.W, (j / G.W) | 0, t.x, t.y) < 720; });
  if (i < 0) i = nearestTile(p.x, p.y, 22, j => G.terr[j] === T.MOUNTAIN && !G.resv[j] && G.region[j] === reg && dist2(j % G.W, (j / G.W) | 0, t.x, t.y) < 800);
  if (i < 0) return wBuild(p, t) || wChop(p, t); G.resv[i] = p.id; p.rs = i; return go(p, i % G.W, (i / G.W) | 0, 'quarry', i, 1, 2200);
}
function wBuild(p, t) {
  let best = null, bs = 1e9;
  for (const b of t.blds) { if (b.prog >= 1) { if (b.hp < 80 && b.hp > 0) { const s = dist(p.x, p.y, b.x, b.y) + 20; if (s < bs) { bs = s; best = b; } } continue; } if (b.crew > S.time && b.crewN >= 3) continue; const s = dist(p.x, p.y, b.x, b.y) + (b.type === 'fire' ? -60 : b.type === 'field' ? 8 : 0); if (s < bs) { bs = s; best = b; } }
  if (best) {
    const b = best; if (b.crew < S.time) b.crewN = 0; b.crew = S.time + 8; b.crewN = (b.crewN || 0) + 1;
    if (b.prog >= 1) return goB2(p, b, 'build');
    const can = b.tot ? b.got / b.tot : 1; if (can > b.prog + 0.01) return goB2(p, b, 'build');
    for (const k in b.need) if (b.need[k] > 0 && t[k] >= 1) { const s = storeOf(p, t); return s ? goB(p, s, 'fetch', b.id) : false; }
    if (b.need.stone > 0 && t.stone < 1 && chance(0.6)) return wMine2(p, t); if (b.need.wood > 0 && t.wood < 1) return wChop(p, t);
  }
  if (t.pave.length && (t.stone > 12 || G.terr[t.pave[0]] === T.RIVER)) { const i = t.pave.shift(); return go(p, i % G.W, (i / G.W) | 0, 'pave', i, 1); }
  return false;
}
function wMine2(p, t) { const reg = G.region[t.y * G.W + t.x], i = nearestTile(p.x, p.y, 24, j => (G.feat[j] === F.ROCK || G.terr[j] === T.MOUNTAIN) && !G.resv[j] && G.region[j] === reg); if (i < 0) return false; G.resv[i] = p.id; p.rs = i; return go(p, i % G.W, (i / G.W) | 0, 'quarry', i, 1, 2200); }
function wSoldier(p, t) { const b = doneB(t, 'barracks'); if (b && chance(0.55)) return goB2(p, b, 'train'); return patrol(p, t); }
function patrol(p, t) { const w = nearest(p.x, p.y, 10, true, a => SPEC[a.k].pred); if (w) { p.foeA = w.id; return true; } const tw = doneB(t, 'tower'); if (tw && chance(0.35)) return goB2(p, tw, 'patrol'); const a = rnd() * 6.283, r = t.rad * (0.55 + rnd() * 0.4), x = clamp(Math.round(t.x + Math.cos(a) * r), 0, G.W - 1), y = clamp(Math.round(t.y + Math.sin(a) * r), 0, G.H - 1); if (!G.cost[y * G.W + x] || G.region[y * G.W + x] !== G.region[t.y * G.W + t.x]) return go(p, clamp(t.x + rint(9) - 4, 0, G.W - 1), clamp(t.y + rint(9) - 4, 0, G.H - 1), 'patrol', 0, 1); return go(p, x, y, 'patrol', 0, 1); }

/* ------------------------------------------------------------------ meeting, friendship, love */
function meetNow(p) { const q = nearest(p.x, p.y, 3, false, z => z.id !== p.id && !z.inside && !z.path && (z.act === A.SIT || z.act === A.TALK || z.act === A.IDLE || z.act === A.DANCE) && !z.army); if (q) p.oth = q.id; return q; }
function meet(p) { const q = meetNow(p); if (q) { p.dir = q.x >= p.x ? 1 : -1; if (q.act !== A.DANCE) { q.dir = -p.dir; if (q.act === A.SIT) { q.act = A.TALK; q.oth = p.id; } } act(p, A.TALK, 2.4 + rnd() * 2.4); } else act(p, A.SIT, 2.5 + rnd() * 2.5); }
function chat(p) { const q = p.oth && S.pById.get(p.oth); if (q) social(p, q, 1); p.oth = 0; }
function bond(p, q, n) { let b = p.bonds.find(z => z.id === q.id); if (!b) { b = { id: q.id, n: 0, name: q.name }; p.bonds.push(b); if (p.bonds.length > 6) { p.bonds.sort((a, c) => c.n - a.n); p.bonds.length = 6; } } b.n += n; return b.n; }
const kin = (p, q) => p.ma && (p.ma === q.ma || p.ma === q.id) || p.pa && (p.pa === q.pa || p.pa === q.id) || q.ma === p.id || q.pa === p.id || (p.fam === q.fam && p.town === q.town && p.race !== RACE_HUMAN);
function social(p, q, n) {
  const k = n * (has(p, 'vriend') ? 1.5 : 1) * (has(q, 'drift') || has(q, 'wreed') ? 0.7 : 1), a = bond(p, q, k); bond(q, p, k); p.mood = Math.min(100, p.mood + 0.8); q.mood = Math.min(100, q.mood + 0.5);
  if (p.faith && p.faith !== q.faith && chance(0.25)) sway(q, p.faith, 0.05 + p.dev * 0.0012);
  if (!p.spouse && !q.spouse && isAdult(p) && isAdult(q) && !isOld(p) && !isOld(q) && a >= 2 && !kin(p, q)) {
    const likes = z => hash2(z.id, 404) < 0.05 ? z.male : 1 - z.male; if (likes(p) !== q.male || likes(q) !== p.male) return; const R = RACES[p.race], gap = Math.abs(p.born - q.born) / YEAR / R.adult;
    if (gap < 0.9 && chance(p.race === q.race ? 0.5 : 0.06)) marry(p, q);
  }
}
function marry(p, q) {
  p.spouse = q.id; q.spouse = p.id; p.sched = q.sched = null; life(p, 'trouwde met ' + fullName(q)); life(q, 'trouwde met ' + fullName(p)); p.mood = Math.min(100, p.mood + 18); q.mood = Math.min(100, q.mood + 18); fx('love', (p.x + q.x) / 2, Math.min(p.y, q.y));
  const t = S.tById.get(p.town); if (t) { t.wed++; if (p.job === 'vorst' || q.job === 'vorst') addLog('hart', `${fullName(p)} en ${fullName(q)} zijn getrouwd in ${t.name}`, p.x, p.y, 2, p.id); }
}

/* ------------------------------------------------------------------ once a day for everyone */
function dailyPerson(p) {
  const R = RACES[p.race], age = ageOf(p), t = p.town ? S.tById.get(p.town) : null;
  if (age > p.life) return die(p, 'ouderdom');
  if (t && p.job === 'kind' && age >= R.adult) { p.job = ''; p.sched = null; life(p, `werd volwassen in ${t.name}`); }
  if (t && p.job === 'nomad') { p.job = age < R.adult ? 'kind' : ''; p.sched = null; }
  if (t && isOld(p) && !['oud', 'vorst', 'priest', 'leider'].includes(p.job)) { p.job = 'oud'; p.sched = null; life(p, 'legde het werk neer'); }
  if (hash2(p.id, dayNow()) < 0.15) p.sched = null;     // habits shift a little now and then
  if (!t) return;
  // mood follows circumstances
  const b = p.home && S.bById.get(p.home); let m = 46 + (p.sat > 50 ? 12 : p.sat > 20 ? 0 : -22) + (b ? 3 + b.tier * 4 : -12) + (p.spouse ? 6 : 0) + Math.min(8, p.kids.length * 2) + Math.min(9, p.bonds.length * 1.6) + p.dev * 0.06 + (t.feast >= dayNow() - 1 ? 6 : 0) + (p.grief > S.time ? -18 : 0) + (S.time < t.alarm ? -14 : 0) + (p.sick ? -14 : 0) + (p.bless > S.time ? 22 : 0) + (t.captured > S.time ? -12 : 0);
  if (has(p, 'vriend')) m += 4; if (has(p, 'drift')) m -= 5; p.mood = clamp(lerp(p.mood, m, 0.4), 2, 100);
  if (p.faith) p.dev = clamp(p.dev + (has(p, 'vroom') ? 1.5 : has(p, 'twijfel') ? -2 : -0.5) + (p.bless > S.time ? 3 : 0), 0, 100); if (p.faith && p.dev <= 0 && chance(0.3)) { p.faith = 0; }
  // illness
  if (!p.sick && chance(0.0016 * (t.people.length > 40 ? 1.6 : t.people.length < 16 ? 0.5 : 1) * (doneB(t, 'well') ? 0.55 : 1) * (has(p, 'teer') ? 2.4 : 1) * (seasonNow() === 3 ? 1.7 : 1))) p.sick = 1 + rnd() * 2.5;
  if (S.plague && p.sick > 0) near(p.x, p.y, 3, false, q => { if (!q.sick && chance(0.1)) q.sick = 2 + rnd() * 2; });
  // children
  if (p.preg) { if (S.time >= p.preg) birth(p, t); }
  else if (!p.male && p.spouse && age >= R.adult + 1 && age < R.life * 0.56) {
    const h = S.pById.get(p.spouse); if (h && h.male && h.race === p.race || (h && h.male && chance(0.4))) {
      const win = R.life * 0.56 - R.adult, food = t.food / Math.max(1, t.eat); let q = 6.4 * R.fert / (win * 4); q *= food > 5 ? 1.25 : food > 2 ? 1 : food > 0.8 ? 0.45 : 0; q *= t.people.length < 26 ? 1.9 : t.people.length < 60 ? 1.15 : 0.92; if (t.beds < t.people.length) q *= 0.55; q *= p.mood > 55 ? 1.1 : p.mood > 35 ? 0.9 : 0.5; q *= clamp((S.cap - S.people.length) / (S.cap * 0.22), 0, 1); if (has(p, 'teer')) q *= 0.7; if (p.kids.length > 7) q *= 0.3; if (t.fert > S.time) q *= 3;
      if (chance(q)) p.preg = S.time + DAY * (2.2 + rnd() * 0.8);
    }
  }
}
function birth(p, t) {
  p.preg = 0; const h = S.pById.get(p.spouse), race = h && h.race !== p.race && chance(0.5) ? h.race : p.race, c = mkPerson(race, chance(0.505), p.x, p.y, 0, { town: 1, fam: h ? h.fam : p.fam });
  c.town = 0; joinTown(c, t, true); c.home = p.home; const b = p.home && S.bById.get(p.home); if (b) b.res.push(c.id); c.ma = p.id; c.maN = fullName(p); if (h) { c.pa = h.id; c.paN = fullName(h); h.kids.push({ id: c.id, n: c.name }); } p.kids.push({ id: c.id, n: c.name }); c.sk = chance(0.5) || !h ? p.sk % RACES[race].skins.length : h.sk % RACES[race].skins.length; c.ha = chance(0.5) || !h ? p.ha % RACES[race].hairs.length : h.ha % RACES[race].hairs.length;
  c.faith = p.faith || (h ? h.faith : 0); c.dev = c.faith ? 30 : 0; if (chance(0.4) && p.tr.length) { const k = pick(p.tr); if (!c.tr.includes(k) && !TCLASH.some(q => (q[0] === k && c.tr.includes(q[1])) || (q[1] === k && c.tr.includes(q[0])))) c.tr.push(k); }
  life(c, `geboren in ${t.name}`); life(p, `kreeg een ${c.male ? 'zoon' : 'dochter'}, ${c.name}`); if (h) life(h, `kreeg een ${c.male ? 'zoon' : 'dochter'}, ${c.name}`); S.born++; t.births++; p.sched = null; fx('heart', p.x, p.y);
  if (p.job === 'vorst' || (h && h.job === 'vorst')) { const r = realmOf(p); if (r) addLog('kroon', `${c.name} is geboren, kind van ${p.job === 'vorst' ? jobName(p) + ' ' + p.name : jobName(h) + ' ' + h.name}`, p.x, p.y, 2, c.id); }
  if (chance(t.people.length < 16 ? 0.006 : 0.016)) { p.hp = 0; die(p, 'het kraambed'); }
}

/* ------------------------------------------------------------------ the end */
const CAUSE = { ouderdom: 'stierf van ouderdom', honger: 'stierf van de honger', ziekte: 'bezweek aan ziekte', strijd: 'sneuvelde in de strijd', dier: 'werd gedood door een wild dier', brand: 'kwam om in de vlammen', bliksem: 'werd door de bliksem getroffen', meteoor: 'verdween onder een vallende ster', 'het kraambed': 'stierf in het kraambed', aardbeving: 'kwam om bij een aardbeving', verdronken: 'verdronk', draak: 'werd verzwolgen door drakenvuur', god: 'werd door de hemel weggenomen', storm: 'werd meegesleurd door de wervelwind' };
function die(p, why, by) {
  if (p.dead) return; p.dead = 1; p.why = why; p.died = S.time; const i = S.people.indexOf(p); if (i >= 0) { S.people[i] = S.people[S.people.length - 1]; S.people.pop(); } S.pById.delete(p.id); S.dead++; S.why[why] = (S.why[why] || 0) + 1;
  if (p.rs >= 0 && G.resv[p.rs] === p.id) G.resv[p.rs] = 0; const t = p.town ? S.tById.get(p.town) : null, age = ageOf(p); fx(why === 'strijd' ? 'slain' : 'soul', p.x, p.y);
  if (t) { const k = t.people.indexOf(p); if (k >= 0) t.people.splice(k, 1); t.deaths++; bury(p, t); if (p.id === t.leader) t.leader = 0; }
  const b = p.home && S.bById.get(p.home); if (b) { const k = b.res.indexOf(p.id); if (k >= 0) b.res.splice(k, 1); }
  const s = p.spouse && S.pById.get(p.spouse); if (s) { s.spouse = 0; s.grief = S.time + DAY * 1.5; s.sched = null; life(s, `verloor ${p.name}`); }
  for (const c of p.kids) { const q = S.pById.get(c.id); if (q) q.grief = S.time + DAY; } for (const id of [p.ma, p.pa]) { const q = id && S.pById.get(id); if (q) { q.grief = S.time + DAY * 1.5; if (age < 20) life(q, `verloor ${p.male ? 'zoon' : 'dochter'} ${p.name}`); } }
  const r = t ? S.rById.get(t.realm) : null;
  if (p.prophet) addLog('ziel', `Profeet ${fullName(p)} ${CAUSE[why] || 'stierf'} op ${Math.floor(age)}-jarige leeftijd`, p.x, p.y, 3);
  if (r && r.ruler === p.id) { addLog('ziel', `${cap1(jobName(p))} ${fullName(p)} van ${r.name} ${CAUSE[why] || 'stierf'} (${Math.floor(age)} jaar)`, p.x, p.y, 3); r.ruler = 0; succession(r, p); }
  if (typeof onDeath === 'function') onDeath(p);
  if (by) { by.kills = (by.kills || 0) + 1; if (by.kills === 5) life(by, 'werd bekend als held van het slagveld'); }
}
function bury(p, t) {
  if (!t.cem) { const i = nearestTile(t.x + (hash2(t.id, 3) < 0.5 ? -9 : 9), t.y + 6, 9, (j) => !G.bld[j] && !G.feat[j] && !G.road[j] && G.cost[j] && G.cost[j] < 8 && dist2(j % G.W, (j / G.W) | 0, t.x, t.y) > 40); if (i < 0) return; t.cem = i; }
  const i = nearestTile(t.cem % G.W, (t.cem / G.W) | 0, 7, (j, X, Y) => !G.bld[j] && G.feat[j] !== F.GRAVE && !isTree(G.feat[j]) && !G.road[j] && G.cost[j] && ((X + Y * 2) % 2 === 0)); if (i < 0) return;
  setFeat(i, F.GRAVE, 255); S.graves.set(i, { n: fullName(p), a: Math.floor(ageOf(p)), y: yearNow(), c: CAUSE[p.why] || 'stierf', r: p.race, j: jobName(p), town: t.name, day: dayNow() });
  if (S.graves.size > 420) { const k = S.graves.keys().next().value; S.graves.delete(k); if (G.feat[k] === F.GRAVE) setFeat(k, 0, 0); }
}
