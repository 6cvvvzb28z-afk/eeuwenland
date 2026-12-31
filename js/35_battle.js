'use strict';
/* Battles in the open field. Two armies that meet draw up in lines, there is a moment of silence, arrows fly, the lines clash, a flank breaks, somebody runs, and the field keeps a name.

   S.battles: {id, x, y middle of the field, h half the distance between the lines, ph phase, t start of the phase, t0, war, tn village, name, sd [side, side], mt last sign from the sky that was seen, fall [[x, y, what, realm]]}
     phases: 0 draw up (late in the day they light fires and wait for the morning), 1 silence, 2 arrows, 3 the clash, 4 pursuit
     side: {A army ids, r realm that leads, d 1 looks east or -1 looks west, n0, g [centre, northern flank, southern flank] each {m courage 0..100, n men standing, n0, out broken}, dead, down, ran, lk the luck of the day 0.9..1.1}
   p.bt = {b battle, s side, g group, x, y his place, st 0 in the line | 1 runs | 2 down, mv 1 while he walks, w a rider on his way round the flank to wx, wy}: stepPerson hands him over to battleStep
   p.spare = until then nobody of the enemy touches him: beaten men on their way home
   S.fields: {x, y, t, name, n fallen, w winner's realm, a, l names of winner and loser, bits [[dx, dy, what, realm]]}: what is left of a battle, seen for years (69_war.js)
   battleInfo(id or battle) tells the interface how it goes. Who meets whom: seekBattle and sortie at the end; 36_realm.js calls them from armyTick. */
const battleOf = id => { const L = S.battles; if (L) for (const b of L) if (b.id === id) return b; return null; };
/* wet ground and wet bowstrings: the weather of the whole land, or a shower the god sends to this place */
const wetHere = (x, y) => S.weather.rain > 0.4 || !!(S.showers && S.showers.length) && inRain(x, y), snowHere = (x, y) => (S.weather.snow || 0) > 0.5 || snowAt((y | 0) * G.W + (x | 0)) > 0.05;
/* pace of a man in the field: horses sink into the mud, snow holds everybody back */
const fieldPace = (p, U) => (U ? U.spd : 1) * (U && U.r === 'rij' && wetHere(p.x, p.y) ? 0.55 : 1) * (snowHere(p.x, p.y) ? 0.8 : 1);

/* the most open piece of land near x, y: {x, y, v = part of it that is free} */
function battleSite(x, y, far = 18) {
  const W = G.W, r0 = G.region[clampY(y) * W + clampX(x)]; let best = null, bv = -1; if (W < 40 || G.H < 32) return null;
  const st = far > 8 ? 3 : 2; for (let j = -far; j <= far; j += st) for (let i = -far; i <= far; i += st) {
    const X = clamp(Math.round(x + i), 14, W - 15), Y = clamp(Math.round(y + j), 10, G.H - 11); if (G.region[Y * W + X] !== r0) continue; let v = 0, n = 0;
    for (let q = -6; q <= 6; q += 2) for (let k = -10; k <= 10; k += 2) { const c = (Y + q) * W + X + k; n++; if (G.bld[c]) v -= 1.2; else if (G.feat[c] === F.GRAVE || penAt(c)) v -= 0.5; else if (G.cost[c] && G.cost[c] <= 10) v += isTree(G.feat[c]) ? 0.2 : G.str[c] ? 0.5 : G.cost[c] > 7 || G.own[c] ? 0.8 : 1; }       /* not between the houses, the graves or the cows */ v = v / n - (Math.abs(i) + Math.abs(j)) * 0.007; if (v > bv) { bv = v; best = { x: X, y: Y, v }; }
  } return best;
}
/* do these two meet in the field? Everybody near who is on the side of one of them joins in. true = something happened */
function startBattle(a, e) {
  if (a.bat || e.bat || S.time < Math.max(a.nob || 0, e.nob || 0)) return false; const mates = (m, foe) => S.armies.filter(q => q !== m && !q.bat && q.state !== 'home' && q.state !== 'muster' && !raider(q) && dist2(q.x, q.y, m.x, m.y) < 700 && atWar(q.realm, foe.realm) && !atWar(q.realm, m.realm)), A1 = [a].concat(mates(a, e)), B1 = [e].concat(mates(e, a).filter(q => !A1.includes(q)));
  const men = L => L.reduce((s, q) => s + q.ppl.length, 0), ma = A1.reduce((s, q) => s + armyLine(q), 0), mb = B1.reduce((s, q) => s + armyLine(q), 0); if (men(A1) < 5 || men(B1) < 5) return false;
  if (Math.min(ma, mb) < Math.max(ma, mb) * 0.36) { const L = ma < mb ? A1 : B1, R = S.rById.get(L[0].realm); if (R) addLog('zwaard', `${RN(R)} durft de slag niet aan en trekt zich terug`, L[0].x, L[0].y, 1); for (const q of L) armyTurn(q); return true; }
  const f = battleSite((a.x + e.x) / 2, (a.y + e.y) / 2); if (!f || f.v < 0.36) { a.nob = e.nob = S.time + 6; return false; }
  let t = null, bd = 2500; for (const q of S.towns) { const d = dist2(q.x, q.y, f.x, f.y) - q.people.length * 2; if (d < bd) { bd = d; t = q; } } const tn = t ? t.name : 'de open vlakte', k = S.said['slag ' + tn] = (S.said['slag ' + tn] || 0) + 1, west = a.x <= e.x;
  const side = (L, d) => ({ A: L.map(q => q.id), r: L[0].realm, d, n0: 0, g: [], dead: 0, down: 0, ran: 0, lk: 0.9 + rnd() * 0.2 }), b = { id: S.nid++, x: f.x + 0.5, y: f.y + 0.5, h: 3.6, ph: 0, t: S.time, t0: S.time, war: a.war || e.war, tn, name: `${ORDE[k] || (k > 1 ? k + 'e ' : '')}Slag ${t ? 'bij' : 'op'} ${tn}`, sd: [side(A1, west ? 1 : -1), side(B1, west ? -1 : 1)], mt: S.time, fall: [], sc: 0, k: 0 };
  if (!S.battles) S.battles = []; S.battles.push(b); for (const q of A1.concat(B1)) { q.bs = q.state; q.state = 'battle'; q.bat = b.id; } for (const s of [0, 1]) lineUp(b, s);
  const R1 = S.rById.get(b.sd[0].r), R2 = S.rById.get(b.sd[1].r); if (R1 && R2) addLog('zwaard', `${t ? 'Bij ' + tn : 'Op de open vlakte'} staan de legers van ${rN(R1)} en ${rN(R2)} tegenover elkaar`, f.x, f.y, 2); return true;
}
const sideArmies = (b, s) => { const o = []; for (const id of b.sd[s].A) { const a = S.aById.get(id); if (a && a.bat === b.id) o.push(a); } return o; };
/* can somebody walk there in a straight line? */
function wayFree(x, y, X, Y) { const n = Math.ceil(dist(x, y, X, Y) * 2); for (let k = 1; k < n; k++) { const i = ((y + (Y - y) * k / n) | 0) * G.W + ((x + (X - x) * k / n) | 0); if (!G.cost[i] || G.cost[i] > 25 || G.bld[i]) return false; } return true; }
function goRound(p, x, y) { const w = findPath(p.x, p.y, x, y, 3000, 1); if (!w || !w.length) return false; p.path = w; p.pi = 0; p.tx = x | 0; p.ty = y | 0; p.tn = 1; p.tries = 0; return true; }
/* everybody gets his place: swords in the middle, spears beside them, shooters behind, riders on the flanks, the drum in front and the leader with the banner in the middle */
function lineUp(b, s) {
  const q = b.sd[s], d = q.d, foot = [], shot = [], ride = [], back = [], L = sideArmies(b, s), lead = L[0] && L[0].led; let mor = 0, n = 0;
  for (const a of L) for (const p of menOf(a)) { if (dist2(p.x, p.y, b.x, b.y) > 2000 || p.held) continue; const U = unitOf(p), r = U ? U.r : 'zwaard'; p.foe = p.foeA = 0; p.path = null; p.nap = null; p.inside = 0; p.fled = 0; p.g = 'march'; p.cn = 0; (p.id === lead || U && U.moed ? back : r === 'schut' || r === 'steun' ? shot : r === 'rij' ? ride : foot).push(p); mor += a.mor === undefined ? 55 : a.mor; n++; }
  mor = n ? mor / n : 50; if (!foot.length) foot.push(...shot.splice(0, Math.ceil(shot.length / 2))); const rows = clamp(Math.ceil(foot.length / 2.2), Math.min(foot.length, 5), 9), cols = Math.max(1, Math.ceil(foot.length / rows)), H = rows * 0.88, x0 = b.x - d * b.h, th = ride.length ? H * 0.42 : H * 0.27;
  const put = (p, off, yo) => {
    let x = x0 - d * off, y = b.y + yo + (hash2(p.id, 5) - 0.5) * 0.14; if (!walkable(x, y)) for (const [i, j] of DIR8) if (walkable(x + i, y + j)) { x += i; y += j; break; } p.bt = { b: b.id, s, g: yo < -th ? 1 : yo > th ? 2 : 0, x: x + (hash2(p.id, 6) - 0.5) * 0.14, y, st: 0, mv: 1, w: 0, wx: 0, wy: 0 };
    if (!wayFree(p.x, p.y, x, y)) goRound(p, x, y);
  };
  foot.sort((x, y) => (unitOf(x) && unitOf(x).r === 'speer' ? 1 : 0) - (unitOf(y) && unitOf(y).r === 'speer' ? 1 : 0)); const order = []; for (let k = 0; k < rows; k++) order.push((k & 1 ? 1 : -1) * ((k + 1) >> 1) + (rows & 1 ? 0 : 0.5)); foot.forEach((p, i) => put(p, (i % cols) * 1.05, order[Math.min(rows - 1, (i / cols) | 0)] * 0.88));
  const deep = cols * 1.05 + 0.5, sr = Math.min(8, Math.max(1, Math.ceil(shot.length / Math.ceil(shot.length / 8)))); shot.forEach((p, i) => put(p, deep + 1.3 + ((i / sr) | 0) * 1.05, ((i % sr) - (sr - 1) / 2) * 1.02)); ride.forEach((p, i) => { const up = i & 1 ? 1 : -1, k = i >> 1; put(p, 0.3 + (k % 3) * 1.5, up * (H / 2 + 1.7 + ((k / 3) | 0) * 1.3)); });
  const drums = back.filter(p => p.id !== lead); for (const p of back) if (p.id === lead) put(p, deep + 0.2, 0); else put(p, -1.1, (drums.indexOf(p) - (drums.length - 1) / 2) * 1.5);
  q.n0 = n; q.g = [0, 1, 2].map(() => ({ m: mor, n: 0, n0: 0, out: 0 })); for (const a of L) for (const p of menOf(a)) if (p.bt && p.bt.b === b.id) q.g[p.bt.g].n0++; for (const g of q.g) g.n = g.n0;
}
/* strength of a man, or of a whole army, in a battle on open ground: there a small people in a line is worth as much as a big one. For generals who want to know how many they need */
const LINEFOLK = [0.9, 0.9, 0.88, 0.82, 1.7], lineMight = (p, r) => rawMight(p, r) * LINEFOLK[p.race]; function armyLine(a) { const R = S.rById.get(a.realm); let m = 0; if (R) for (const p of menOf(a)) m += mightOf(p, R, R.era) * LINEFOLK[p.race]; return m; }
/* what a people is worth in line on open ground, next to what it is worth in its own woods or streets: in the stone age, the bronze age and after that. Found by letting them fight (equal numbers, every people against every other) */
const FIELDFOLK = [[0.98, 0.805, 1.09, 1.1, 1.16], [1, 0.955, 1.095, 1, 1.11], [0.955, 0.98, 0.98, 0.95, 1.2]], foldOf = p => FIELDFOLK[Math.min(2, eraOf(p))][p.race];
/* the blow of p on q: the same reckoning as in fightStep, a little milder, so that it lasts long enough to look at */
function fieldBlow(p, q, k) {
  const R = RACES[p.race], sun = HN > 5 && HN < 8.6 ? 1 : HN > 17 && HN < 20.4 ? -1 : 0, U = unitOf(p); let dm = R.str * (0.6 + p.skill * 0.7) * (1 + 0.16 * eraOf(p) + (p.armed ? 0.3 : 0)) * rrange(0.35, 0.75) * (has(p, 'sterk') ? 1.2 : 1) * (p.bless > S.time ? 1.6 : 1) * (p.job === 'soldaat' ? 1.15 : 1) * unitEdge(p, q) * (1 - 0.08 * eraOf(q) - (q.bless > S.time ? 0.35 : 0)) * (p.hero ? 2 : 1) * foldOf(p) / foldOf(q) * k;
  if (U && U.rng > 3 && sun && DARK < 0.3 && S.weather.cloud < 0.5 && p.dir === sun) dm *= 0.8;       /* the low sun in the eyes of an archer */
  q.hp -= dm; p.skill = Math.min(1, p.skill + 0.004); if (p.u) unitHit(p, q); if (q.hp <= 0) strikeDown(q, p);
}
/* somebody goes down: he is dead, or he can fight no more */
function strikeDown(q, by) {
  const z = q.bt, b = z && battleOf(z.b), s = b && b.sd[z.s]; if (!s) return die(q, 'strijd', by); if (b.fall.length < 44) { const U = unitOf(q); b.fall.push([r2n(q.x - b.x), r2n(q.y - b.y), U && U.sh ? 1 : U && (U.r === 'speer' || U.r === 'rij') ? 0 : U && U.r === 'zwaard' ? 2 : 3, s.r]); }
  const a = by && by.army && S.aById.get(by.army); if (a) a.kills++; if (by) by.foe = 0; if (q.hero || !chance(by && by.race === RACE_ORC ? 0.5 : by && by.race === RACE_ELF ? 0.34 : 0.4)) { q.hp = q.mhp * 0.14; z.st = 2; z.mv = 0; q.foe = 0; q.path = null; s.down++; return; }
  const L = relIf(b.sd[0].r, b.sd[1].r), w = L && L.war && S.wars.find(w => w.id === L.war); if (w) { if (w.a === s.r) w.la++; else if (w.b === s.r) w.lb++; } s.dead++; S.killed++; if (S.carc && chance(0.25)) carrion(q.x, q.y, 14, 2); die(q, 'strijd', by);
}
/* one man, every step */
function battleStep(p, dt) {
  const q = p.bt, b = battleOf(q.b), a = p.army && S.aById.get(p.army); if (!b || !a || a.bat !== b.id || !(dist2(p.x, p.y, b.x, b.y) < 3600)) { p.bt = null; p.foe = 0; p.path = null; p.t = 0.2 + rnd(); return; }
  if (p.foeA) { q.mv = 0; fightStep(p, dt); return; } if (q.st === 2) { p.act = A.IDLE; p.foe = 0; return; } const s = b.sd[q.s];
  if (p.path) { if (b.ph < 3 && !q.st) { q.mv = 1; p.act = A.WALK; if (moveP(p, dt)) return; } p.path = null; }
  const U = unitOf(p), v = 2.7 * RACES[p.race].speed * SPD[G.cost[(p.y | 0) * G.W + (p.x | 0)] & 31] * fieldPace(p, U) * dt, step = (x, y, f) => { q.mv = 1; p.act = A.WALK; return stepTo(p, x, y, v * f); };
  if (q.st === 1) { if (step(p.x - s.d * 9, p.y + (p.y - b.y) * 0.4, 1.2)) step(p.x, p.y + (p.y < b.y ? -5 : 5), 1.2); if (Math.abs(p.x - b.x) > 17 || Math.abs(p.y - b.y) > 14) { p.bt = null; p.fled = S.time; p.foe = 0; p.act = A.IDLE; p.t = 1; } return; }
  if (b.ph < 3) {
    const d2 = dist2(p.x, p.y, q.x, q.y); if (d2 > 0.05) { if (!step(q.x, q.y, d2 > 60 ? 1.25 : 1)) return; if (dist2(p.x, p.y, q.x, q.y) > 0.4) { if (goRound(p, q.x, q.y)) return; q.x = p.x; q.y = p.y; } } q.mv = 0;       /* a house in the way: round it, or else he stands where he is */ p.dir = s.d; p.act = b.ph === 0 && (HN > 17.5 || HN < 4.8) && S.time - b.t > 5 ? HN > 21 && hash2(p.id, b.id) > 0.3 || HN < 4 && hash2(p.id, b.id) > 0.3 ? A.SLEEP : A.SIT : A.GUARD;
    if (b.ph === 2 && U && U.rng > 3) { p.act = A.FIGHT; p.cd -= dt; if (p.cd > 0) return; p.cd = 1.2 + rnd() * 0.8; const e = p.foe && S.pById.get(p.foe); if (!e || !e.bt || e.bt.st) { p.foe = 0; return; } fx('arrow', p.x, p.y, e.x + rrange(-0.4, 0.4), e.y + rrange(-0.3, 0.3)); if (chance(0.34)) fieldBlow(p, e, 0.5 * s.lk); } return;
  }
  if (q.w) { if (step(q.wx, q.wy, 1.15) || dist2(p.x, p.y, q.wx, q.wy) < 1.4) q.w = 0; else if (chance(dt * 1.6)) fx('dust', p.x, p.y); return; }
  const e = p.foe && S.pById.get(p.foe); if (!e || e.dead || !e.bt || e.bt.b !== b.id || e.bt.st === 2) { p.foe = 0; q.mv = 0; p.act = b.ph === 4 && !b.hunt && hash2(p.id, 9) < 0.7 ? 34 : A.GUARD; if (b.ph === 3) { if (Math.abs(p.x - b.x) > 1.5 && (p.x - b.x) * s.d < 0) step(p.x + s.d, p.y, U && U.rng > 3 ? 0.35 : 0.7); } return; }
  const r = U && U.rng > 3 ? U.rng + 1 : reachOf(p, 0), dx = e.x - p.x, dy = e.y - p.y, d = Math.sqrt(dx * dx + dy * dy); p.dir = dx >= 0 ? 1 : -1;
  if (d > r) { const k = Math.max(0.4, r * 0.75); step(e.x - dx / d * k, e.y - dy / d * k + (hash2(p.id, 8) - 0.5) * 0.7, e.bt.st === 1 ? 1.25 : 1.15) && d > r + 0.7 && (p.foe = 0); p.act = A.FIGHT; return; }
  q.mv = 0; p.act = A.FIGHT; p.cd -= dt; if (p.cd > 0) return; const far1 = U && U.rng > 3 && d > 1.6; p.cd = (far1 ? 1.2 : 0.85) + rnd() * 0.4; if (far1) fx('arrow', p.x, p.y, e.x, e.y); else fx('hit', (p.x + e.x) / 2, (p.y + e.y) / 2); if (chance(far1 ? 0.45 : 0.24)) return; if (!e.foe && !e.bt.st && !e.bt.w) e.foe = p.id; fieldBlow(p, e, (e.bt.st === 1 ? 0.55 : far1 ? 0.22 : U && U.rng > 3 ? 0.19 : 0.25) * s.lk);
}
/* the whole field, five times a second; called by armyTick for the first army that is still there */
const battleLead = b => { for (const s of [0, 1]) for (const id of b.sd[s].A) { const a = S.aById.get(id); if (a && a.bat === b.id) return id; } return 0; };
function battleTick(b, dt) {
  b.k = b.k ? 0 : 1; const M = [[], []], T0 = S.time - b.t, two = b.k ? [0, 1] : [1, 0]; for (const s of two) {       /* the sides take turns in going first */
    const L = sideArmies(b, s); if (!L.length) return endBattle(b, b.ph > 1 && atWar(b.sd[0].r, b.sd[1].r) ? s : -1); const c = [0, 0, 0]; for (const a of L) for (const p of menOf(a)) { if (!p.bt || p.bt.b !== b.id) continue; if (!p.bt.st) { M[s].push(p); c[p.bt.g]++; } }
    const S1 = b.sd[s], E1 = b.sd[1 - s]; S1.g.forEach((g, k) => { const lost = g.n - c[k]; if (lost > 0 && b.ph > 1) { g.m -= lost / Math.max(5, g.n0) * 70; for (const h of S1.g) if (h !== g) h.m -= lost / S1.n0 * 36; for (const h of E1.g) h.m = Math.min(100, h.m + lost / Math.max(6, E1.n0) * 30); } g.n = c[k]; });
  }
  signs(b, M); const n = [M[0].length, M[1].length], next = ph => { b.ph = ph; b.t = S.time; };
  if (b.ph === 0) { let ok = 0; for (const s of [0, 1]) for (const p of M[s]) if (dist2(p.x, p.y, p.bt.x, p.bt.y) < 0.8) ok++; const late = HN > 16.8 || HN < 5; if (!late && (ok >= (n[0] + n[1]) * 0.84 && T0 > 5 || T0 > 19) || T0 > DAY * 0.6) next(1); return; }
  if (b.ph === 1) { if (T0 > 3.4) { next(2); b.sc = 0; fx('war', b.x, b.y); } return; }       /* a horn breaks the silence */
  b.sc -= dt; if (b.sc <= 0) { b.sc = 0.6; aim(b, M); } if (b.ph > 2) keepApart(M[0].concat(M[1]));
  if (b.ph === 2) { const s = [0, 1].map(k => M[k].filter(p => unitOf(p) && unitOf(p).rng > 3).length); if (T0 > (s[0] + s[1] > 3 ? wetHere(b.x, b.y) ? 3.5 : 7.5 : 0.8)) { next(3); b.sc = 0; lineClash(b, M); } return; }
  if (b.ph === 3) {
    for (const s of [0, 1]) for (let k = 0; k < 3 && M[s].length; k++) { const p = M[s][rint(M[s].length)], i = (p.y | 0) * G.W + (p.x | 0); if (!G.bld[i] && !G.road[i] && !isWater(G.terr[i]) && !G.str[i] && G.wear[i] < 140) G.wear[i] = Math.min(140, G.wear[i] + (wetHere(p.x, p.y) ? 60 : 34)); } if (S.time > (b.dt || 0)) { b.dt = S.time + 2; G.dirtyB = true; }       /* so many feet tread the grass away; it takes years to grow back */
    for (const s of two) {
      const S1 = b.sd[s], r = n[s] / Math.max(1, n[1 - s]), L = sideArmies(b, s); let drum = 0, fl = 0; for (const p of M[s]) { const U = unitOf(p); if (U && U.moed) drum = 1; } for (const p of M[1 - s]) if (!p.bt.w && unitOf(p) && unitOf(p).r === 'rij' && (p.x - b.x) * S1.d < -b.h - 1) fl++;       /* fl = riders behind the lines */
      if (L[0] && L[0].led && !S1.nl) { const k = S.pById.get(L[0].led); if (!k || !k.bt || k.bt.st) { S1.nl = 1; for (const g of S1.g) g.m -= 13; } }
      S1.g.forEach((g, k) => {
        if (g.out || !g.n0) return; g.m += (drum * 0.5 - (r < 0.85 ? (0.85 - r) * 7 : 0) - fl * (k ? 0.15 : 0.4) - (T0 > 20 ? 0.9 + (T0 - 20) * 0.08 : 0)) * dt; if (g.n && g.m >= 13 && g.n >= g.n0 * 0.28) return; g.out = 1;
        for (const h of S1.g) if (h !== g) h.m -= 17; for (const h of b.sd[1 - s].g) h.m = Math.min(100, h.m + 9); const R = S.rById.get(S1.r); if (R && k) addLog('zwaard', `De ${k === 1 ? 'noordelijke' : 'zuidelijke'} flank van ${rN(R)} breekt`, b.x, b.y, 1); for (const p of M[s]) if (p.bt.g === k && !p.hero) runOff(p, S1);
      });
      for (const p of M[s]) { if (p.bt.st || p.hero) continue; const fear = 36 - S1.g[p.bt.g].m + (p.hp < p.mhp * 0.35 ? 26 : 0) - p.brave * 20 + (has(p, 'laf') ? 14 : 0); if (fear > 0 && chance(fear * 0.011 * dt)) runOff(p, S1); }
    }
    const gone = [0, 1].map(s => { const q = b.sd[s], left = M[s].filter(p => !p.bt.st).length; return q.g[0].out || (q.g[1].out || !q.g[1].n0) && (q.g[2].out || !q.g[2].n0) && q.g[1].n0 + q.g[2].n0 > 0 || left < q.n0 * 0.28; }); if (gone[0] || gone[1]) rout(b, M, gone[0] && gone[1] ? n[0] < n[1] || n[0] === n[1] && b.k ? 0 : 1 : gone[0] ? 0 : 1); return;
  }
  if (T0 > (b.hunt ? 7.5 : 4.5)) endBattle(b, b.lose);
}
/* nobody stands inside somebody else: whoever is too close gives way a little */
function keepApart(L) {
  for (let i = 0; i < L.length; i++) { const p = L[i]; for (let j = i + 1; j < L.length; j++) { const q = L[j], dx = q.x - p.x, dy = q.y - p.y; if (dx > 0.7 || dx < -0.7 || dy > 0.6 || dy < -0.6) continue; const d = Math.sqrt(dx * dx + dy * dy * 1.4), u = d < 0.05 ? 0.7 : dx / d, v = d < 0.05 ? (p.id & 1 ? 0.7 : -0.7) : dy / d, k = (0.7 - d) * 0.3; if (k <= 0) continue; if (walkable(p.x - u * k, p.y - v * k)) { p.x -= u * k; p.y -= v * k; } if (walkable(q.x + u * k, q.y + v * k)) { q.x += u * k; q.y += v * k; } } }
}
/* one side runs. The winner goes after them, or he halts: that depends on who leads */
function rout(b, M, lose) {
  b.lose = lose; b.ph = 4; b.t = S.time; b.sc = 0; const W = b.sd[1 - lose], a = sideArmies(b, 1 - lose)[0], k = a && a.led && S.pById.get(a.led), R = S.rById.get(W.r); b.hunt = chance(clamp((R ? R.aggro : 0.4) + (k && (has(k, 'wreed') || has(k, 'drift')) ? 0.35 : 0) - (k && (has(k, 'vrede') || has(k, 'wijs')) ? 0.3 : 0), 0.08, 0.9)) ? 1 : 0;
  for (const p of M[lose]) runOff(p, b.sd[lose]); if (!b.hunt) for (const p of M[1 - lose]) p.foe = 0;
}
function runOff(p, s) { if (p.bt.st) return; p.bt.st = 1; p.bt.w = 0; p.foe = 0; s.ran++; }
/* who goes for whom: a man takes the nearest who is not already busy with others; riders look for shooters, shooters for whoever is in reach */
function aim(b, M) {
  if (b.ph === 4 && !b.hunt) return; for (const s of [0, 1]) {
    if (b.ph === 4 && s === b.lose) continue; const T1 = b.ph === 4 ? sideArmies(b, 1 - s).flatMap(menOf).filter(p => p.bt && p.bt.st === 1) : M[1 - s], busy = new Map(); for (const p of M[s]) if (p.foe) busy.set(p.foe, (busy.get(p.foe) || 0) + 1);
    for (const p of M[s]) {
      if (p.bt.st || p.bt.w || p.foeA) continue; const U = unitOf(p), r = U ? U.r : 'zwaard', far1 = U && U.rng > 3; if (b.ph === 2) { if (!far1) continue; } else if (p.foe && chance(0.75)) { const e = S.pById.get(p.foe); if (e && e.bt && (b.ph === 4 ? e.bt.st === 1 : !e.bt.st)) continue; }
      let bk = null, bv = 1e9; for (const e of T1) { if (e.dead) continue; const V = unitOf(e), d = dist2(p.x, p.y, e.x, e.y); let v = d + (busy.get(e.id) || 0) * 5; if (r === 'rij' && V && V.r === 'schut') v *= 0.35; else if (r === 'rij' && V && V.r === 'speer') v = v * 1.8 + 6; else if (r === 'speer' && V && V.r === 'rij') v *= 0.6; if (b.ph === 2) v += hash2(p.id + e.id, S.time | 0) * 60; if (v < bv) { bv = v; bk = e; } }
      if (bk && (!far1 || b.ph === 2 || bv < 90) && p.foe !== bk.id) { p.foe = bk.id; busy.set(bk.id, (busy.get(bk.id) || 0) + 1); }
    }
  }
}
/* the lines run at each other, the riders swing out round the flanks */
function lineClash(b, M) { for (const s of [0, 1]) for (const p of M[s]) { const U = unitOf(p), q = p.bt; p.cd = rnd() * 0.5; if (U && U.r === 'rij' && q.g) { q.w = 1; q.wx = clamp(b.x + b.sd[s].d * (b.h + 1 + rnd() * 2), 2, G.W - 3); q.wy = clamp(q.y + (q.g === 1 ? -1 : 1) * (1.6 + rnd()), 2, G.H - 3); if (!walkable(q.wx, q.wy)) q.w = 0; } } }
/* lightning, fire or a blessing from the sky: the men look up, and it changes what they dare. Rain works by itself: see wetHere */
function signs(b, M) {
  const m = S.miracle; if (!m || m.t <= b.mt) return; b.mt = m.t; if (dist2(m.x, m.y, b.x, b.y) > 400 || m.k === 'regen') return; let bs = 0, bd = 1e9; for (const s of [0, 1]) for (const p of M[s]) { const d = dist2(p.x, p.y, m.x, m.y); if (d < bd) { bd = d; bs = s; } } const R = S.rById.get(b.sd[bs].r), good = m.g; if (!R) return;
  for (const g of b.sd[bs].g) g.m = clamp(g.m + (good ? 26 : -20), 4, 100); for (const g of b.sd[1 - bs].g) g.m = clamp(g.m + (good ? -9 : 9), 4, 100);
  if (!b.sign) { b.sign = 1; addLog('zwaard', good ? `Midden in de ${b.name} valt er licht uit de hemel op de krijgers van ${rN(R)}` : `Midden in de ${b.name} treft de hemel de krijgers van ${rN(R)}`, b.x, b.y, 2); }
}
/* what becomes of those who lie down when the enemy wins: every people has its own way with prisoners */
const CAPTIVE = [(n, L) => `${n} gevangenen mogen naar huis als ${rN(L)} losgeld betaalt`, n => `De elfen laten ${n} gevangenen gaan, zonder wapens`, (n, L) => `${n} gevangenen mogen naar huis als ${rN(L)} losgeld betaalt`, n => `De orks nemen ${n} gevangenen mee naar huis om te werken`, n => `De kabouters geven ${n} gevangenen soep en sturen ze naar huis`];
/* the end: lose = the side that ran (0 or 1), -1 = it stopped without a winner */
function endBattle(b, lose) {
  S.battles = S.battles.filter(q => q !== b); if (lose < 0) S.said['slag ' + b.tn]--; const w = b.war && S.wars.find(q => q.id === b.war), dead = b.sd[0].dead + b.sd[1].dead, R = b.sd.map(q => S.rById.get(q.r)), won = lose < 0 ? -1 : 1 - lose, W = won < 0 ? null : R[won], Lo = won < 0 ? null : R[lose], hold = [], first = won < 0 ? null : sideArmies(b, won)[0], home = W && (S.tById.get((first || {}).src) || S.tById.get(W.cap));
  for (const s of [0, 1]) for (const a of sideArmies(b, s)) {
    a.bat = 0; for (const p of menOf(a)) {
      const q = p.bt, down = q && q.b === b.id && q.st === 2; if (q) { p.bt = null; p.foe = 0; p.path = null; p.g = ''; p.act = A.IDLE; p.t = 0.3 + rnd() * 1.2; } if (s === lose) p.spare = S.time + DAY * 0.8;
      if (down && s === lose) { hold.push(p); p.army = 0; p.armed = 0; p.sched = null; } else { if (down) p.hp = Math.max(p.hp, p.mhp * 0.34); if (q && lose >= 0 && (p.id === a.led || p.job === 'soldaat' && chance(0.6) || chance(0.25))) life(p, p.id === a.led && s === won ? `won de ${b.name}` : `vocht in de ${b.name}`); }
    }
    a.ppl = a.ppl.filter(id => { const p = S.pById.get(id); return p && p.army === a.id; }); if (!a.ppl.length) { disband(a); continue; } if (lose < 0) { a.state = a.bs || 'march'; continue; } a.x = a.y = 0; for (const p of menOf(a)) { a.x += p.x / a.ppl.length; a.y += p.y / a.ppl.length; }
    if (s === lose) { a.mor = Math.min(a.mor === undefined ? 40 : a.mor, 14); a.state = 'march'; armyTurn(a); continue; } a.mor = clamp((a.mor === undefined ? 60 : a.mor) + 10, 0, 100); a.nb = a.ppl.length; const t = S.tById.get(a.tgt);
    if ((a.k === 'leger' || a.k === 'mee') && t && atWar(a.realm, t.realm) && a.ppl.length >= a.n0 * 0.45) { a.state = a.bs === 'siege' && t.siege === a.id ? 'siege' : 'march'; } else { a.state = 'march'; armyTurn(a); }
  }
  if (!W || !Lo) return; warPoint(w, W.id, 1); addMod(W.id, Lo.id, 'verslagen leger', -6, 0.985); W.lastWin = S.time;
  if (hold.length) {
    const cl = S.tById.get(Lo.cap); if ((W.race === RACE_HUMAN || W.race === RACE_DWARF) && cl && home) { const g = Math.min(Math.floor(cl.gold), Math.ceil(hold.length * 0.7)); if (g > 0) { cl.gold -= g; home.gold += g; } }
    for (const p of hold) { p.hp = Math.max(p.hp, p.mhp * 0.3); if (W.race === RACE_ORC && home && home.people.length < 260 && !p.spouse && p.job !== 'vorst') { joinTown(p, home, true); life(p, `werd gevangen genomen in de ${b.name} en bleef in ${home.name}`); } else life(p, `werd gevangen genomen in de ${b.name} en kwam weer vrij`); }
    if (hold.length > 1) addLog('zwaard', CAPTIVE[W.race](hold.length, Lo), b.x, b.y, 1);
  }
  addLog('zwaard', `De ${b.name}: ${rN(W)} verslaat ${rN(Lo)}. ${dead ? dead === 1 ? 'Eén krijger keert niet terug' : `${dead} krijgers keren niet terug` : 'Er valt geen enkele dode'}`, b.x, b.y, BIG(2.6 + Math.min(3, dead / 9) + (b.sd[0].n0 + b.sd[1].n0) / 60)); if (home) home.feast = Math.max(home.feast, DN + 1);
  if (!S.fields) S.fields = []; S.fields.push({ x: r2n(b.x), y: r2n(b.y), t: S.time, name: b.name, n: dead, w: W.id, a: W.name, l: Lo.name, bits: b.fall }); while (S.fields.length > 36 || S.time - S.fields[0].t > YEAR * 60) S.fields.shift();
}
/* an army that turns home, or that is no more, leaves the field */
function leaveBattle(a) { if (!a.bat) return; a.bat = 0; for (const p of menOf(a)) if (p.bt) { p.bt = null; p.foe = 0; p.path = null; p.t = rnd(); } }

/* ---- who meets whom ---- */
/* an army on campaign looks for an enemy army near: then there will be a battle */
function seekBattle(a) { if (raider(a)) return false; for (const e of S.armies) { if (e === a || e.bat || raider(e) || e.state === 'home' || e.state === 'muster' || !atWar(a.realm, e.realm)) continue; if (dist2(a.x, a.y, e.x, e.y) < (e.state === 'attack' || a.state === 'attack' ? 90 : 230) && startBattle(a, e)) return true; } return false; }
/* the enemy is coming: do they wait behind the wall, or march out to meet him on open ground? */
function sortie(a, w, t) {
  const D = S.rById.get(t.realm), E1 = S.rById.get(a.realm); if (!D || !E1 || D.mini || S.armies.some(q => q.realm === D.id && q.war === w.id && q.state !== 'home')) return; const k = S.pById.get(D.ruler), hot = k && (has(k, 'dapper') || has(k, 'drift')); if (!chance(clamp(0.86 - wallShare(t) * 0.28 + (hot ? 0.16 : 0) - (k && has(k, 'laf') ? 0.3 : 0) - (D.race === RACE_GNOME ? 0.22 : 0) - Math.max(0, warScore(w, a.realm) - warScore(w, D.id)) * 0.09, 0.08, 0.96))) return;
  const ma = S.armies.reduce((s, q) => s + (q.mid === a.id ? armyLine(q) : 0), armyLine(a)), em = ma * (hot ? 1 : 1.12 + rnd() * 0.3), reg = G.region[t.y * G.W + t.x], C = townsOf(D).filter(s => !s.siege && s.people.length > 11 && G.region[s.y * G.W + s.x] === reg && dist2(s.x, s.y, t.x, t.y) < 7000).sort((x, y) => dist2(x.x, x.y, t.x, t.y) - dist2(y.x, y.y, t.x, t.y));
  for (const s of C.slice(0, 3)) {       /* the village itself, or else a stronger one near by */
    const L = levy(D, s, 60).filter(p => dist2(p.x, p.y, s.x, s.y) < 400).slice(0, 44); let m = 0, n = 0; while (n < L.length && m < em) m += lineMight(L[n++], D); if (n < 8 || m < ma * (hot ? 0.5 : 0.68)) continue; let f = null, path = null;
    if (s === t) { const P = a.path || []; for (let i = P.length - 1; i >= 0; i -= 2) { const x = P[i] % G.W, y = (P[i] / G.W) | 0, d = dist(x, y, t.x, t.y); if (d < Math.max(13, siegeRing(t))) continue; if (d > 27 || dist2(x, y, a.x, a.y) < 160) break; const q = battleSite(x, y, 4); if (q && (!f || q.v > f.v)) f = q; } if (!f || f.v < 0.4) continue; path = findPath(t.x, t.y, f.x, f.y, 9000, 1); }
    else { path = routeOf(s, t); if (path) for (let i = path.length - 1; i > 2; i--) { const x = path[i] % G.W, y = (path[i] / G.W) | 0; if (dist2(x, y, t.x, t.y) > 80) { f = { x, y }; path = path.slice(0, i + 1); break; } } if (!f) continue; }
    if (!path || path.length < 3) continue; const q = mkArmy(D, E1, w, 'veld', s, t, L.slice(0, n), path); q.cx = f.x; q.cy = f.y; q.vs = a.id; addLog('zwaard', `${n} strijders uit ${s.name} gaan de vijand tegemoet`, s.x, s.y, 1); return;
  }
}
/* an army sets out: friends who are in the same war come along. They gather with it on the road */
function askFriends(a) {
  let n = 0; for (const q of S.realms) { if (n > 2 || q.id === a.realm || !q.alive || q.mini || atWar(q.id, a.realm) || S.armies.some(z => z.realm === q.id)) continue; const L = relIf(q.id, a.foe), w = L && L.war && S.wars.find(z => z.id === L.war), t = S.tById.get(a.tgt); if (w && w.aid && t && chance(0.65) && raiseArmy(q, S.rById.get(a.foe), w, { k: 'mee', tgt: t, mid: a.id })) n++; } if (n) a.hold = S.time + DAY * 0.9;
}
/* for the interface: {id, name, phase, sides: [{realm, realmId, n0, n, dead, down, ran, morale, flanks: [{name, n, morale, broken}]}], weather: ['De regen maakt de bogen slap'], x, y} */
const BPHASE = ['stellen zich op', 'het is stil', 'de pijlen vliegen', 'de slag is begonnen', 'de verliezers vluchten'];
function battleInfo(q) {
  const b = q && typeof q === 'object' ? q : battleOf(q); if (!b) return null; const wx = []; if (wetHere(b.x, b.y)) wx.push('De regen maakt de bogen slap', 'De paarden zakken weg in de modder'); if (snowHere(b.x, b.y)) wx.push('De sneeuw houdt iedereen tegen'); if (S.weather.fog > 0.4) wx.push('In de mist raken schutters bijna niets');
  return { id: b.id, name: b.name, x: b.x, y: b.y, phase: b.ph, phaseName: BPHASE[b.ph], weather: wx, sides: b.sd.map(s => { const R = S.rById.get(s.r); let n = 0, m = 0; for (const g of s.g) { n += g.n; m += g.m * g.n; } return { realm: R ? R.name : '', realmId: s.r, n0: s.n0, n, dead: s.dead, down: s.down, ran: s.ran, morale: Math.round(n ? clamp(m / n, 0, 100) : 0), flanks: s.g.map((g, i) => ({ name: ['het midden', 'de noordelijke flank', 'de zuidelijke flank'][i], n: g.n, morale: Math.round(clamp(g.m, 0, 100)), broken: !!g.out })) }; }) };
}
