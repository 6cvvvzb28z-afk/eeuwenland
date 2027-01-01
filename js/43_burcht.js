'use strict';
/* War at a fort (43_fort.js). Nothing in 35_* or 36_* had to change for it: armyTick, armyThink and armyTell are wrapped here.
   The garrison sees an army from far away, lights the beacon on the keep, and the village that is meant hears it earlier. An army on the march that comes within reach has three ways:
   round it, under arrows; lie before it until the garrison gives up or slips away in the night; or storm it. A fort that is taken stays in use: the new lord puts men of his own in it.

   a.ft = { id: the fort, t0, n: turns, mood: courage of the garrison 0..100, cx, cy: the camp, back: storms that were beaten off, sh: time to the next arrow,
     and as in a siege of a town (a.sg, 35_siege.js): eng, x, y, ex, ey, work, shot }: this army lies before a fort;  a.fp = numbers of the forts it has done with, a.fe = of the forts that have seen it
   f.siege = the army that lies before it */
const fortFoe = (f, r) => f.realm !== r && atWar(f.realm, r), fortUp = f => f.st > 1 && f.t1 > 0 && !!fortKeepB(f);
/* strength of the people inside: a wall is worth a lot, a hill and a moat a little more */
const fortMight = (f, M) => { const R = S.rById.get(f.realm), e = R ? R.era : 1; let v = 0; for (const p of M) v += mightOf(p, R, e) * 1.25; return v * (2.4 + f.sz * 0.7) * (0.45 + 0.55 * f.w.n / Math.max(1, f.w.i.length)); };
const fortTold = f => `de burcht ${f.n}`;

/* ---- the lookout on the keep, once a second */
let _fsT = 0; function fortsWatch(dt) {
  _fsT -= dt; if (_fsT > 0 || !S.forts || !S.forts.length) return; _fsT = 1;
  for (const f of S.forts) {
    if (f.siege && !(S.aById.get(f.siege) || {}).ft) f.siege = 0; if (!fortUp(f)) continue; let men = null;
    for (const a of S.armies) {
      if (a.state === 'home' || a.state === 'muster' || !fortFoe(f, a.realm) && !(raider(a) && a.foe === f.realm)) continue; const d = dist2(a.x, a.y, f.x, f.y); if (d > 900) continue; men = men || fortMen(f).filter(p => dist2(p.x, p.y, f.x, f.y) < 330); if (!men.length) break; if (raider(a)) { if (d < 230 && a.fr !== f.id) fortChase(a, f, men); continue; }
      f.fire = S.time + DAY * 0.25; if (a.fe && a.fe.includes(f.id)) continue; (a.fe || (a.fe = [])).push(f.id); if (a.k !== 'leger') continue; const R = S.rById.get(a.realm), t = S.tById.get(a.tgt), w = a.war && S.wars.find(q => q.id === a.war); if (fresh('baak' + f.id, 0.7)) addLog('vuur', `De baak op ${fortTold(f)} brandt: een leger van ${R ? rN(R) : 'de vijand'} is in zicht`, f.x, f.y, 2);
      if (t && w && a.k === 'leger' && !a.so && (t.realm === f.realm)) { a.so = 1; sortie(a, w, t); }       /* the village gets the news in time to march out */
    } }
}
/* a band of robbers comes past */
function fortChase(a, f, men) {
  a.fr = f.id; const R = S.rById.get(a.realm); if (men.length < 3 || HN > 21 || HN < 5 || !chance(0.3 + men.length * 0.07)) return; f.fire = S.time + DAY * 0.2; let n = 0; for (const p of menOf(a)) if (chance(0.3)) { p.hp = Math.max(p.mhp * 0.2, p.hp - 8 - rnd() * 8); n++; } for (let k = 0; k < 4; k++) fx('arrow', f.x + rrange(-3, 3), f.y - 3, a.x + rrange(-1.5, 1.5), a.y + rrange(-1, 1));
  addLog('zwaard', `De wacht van ${fortTold(f)} jaagt een bende${R ? ' uit ' + R.name : ''} weg`, f.x, f.y, 2); f.hist.push([S.time, 'joeg een roversbende weg']); for (const p of men) learnBy(p, 0.05); armyTurn(a);
}

/* ---- an army on the march meets a fort */
function fortMeet(a) {
  if (a.k === 'mee' || raider(a) || (a.fm || 0) > S.time) return; a.fm = S.time + 0.8; const L = a.fp || []; for (const f of S.forts) {
    if (!fortUp(f) || L.includes(f.id) || !fortFoe(f, a.realm)) continue; const r = 18 + f.sz; if (dist2(a.x, a.y, f.x, f.y) > r * r && dist2(a.x, a.y, f.at % G.W, (f.at / G.W) | 0) > 100) continue; const other = f.siege && f.siege !== a.id && S.aById.get(f.siege); if (other && other.ft) { (a.fp = L).push(f.id); continue; }
    const P = menOf(a), M = fortMen(f).filter(p => dist2(p.x, p.y, f.x, f.y) < 330), R = S.rById.get(a.realm), q = P.reduce((s, p) => s + mightOf(p, R, R.era), 0) / Math.max(0.4, fortMight(f, M)), k = a.led && S.pById.get(a.led), hot = k && has(k, 'drift') ? 1 : 0, help = a.k === 'ontzet' || a.k === 'hulp' || a.k === 'veld';
    if (!M.length) { fortTaken(a, f, P, 'leeg'); return; } if (q < 0.7 || help || hot && chance(0.5) || a.mor < 30) { fortPass(a, f, P, M, help ? '' : q < 0.7 ? 'De muren zijn te sterk' : 'Ze hebben haast'); return; } fortSiege(a, f, P, q); return; }
}
/* past it, with shields up */
function fortPass(a, f, P, M, why) {
  (a.fp || (a.fp = [])).push(f.id); let n = 0; const day = HN > 5 && HN < 21, max = Math.min(P.length, 1 + M.length + f.sz * 2); for (const p of P) if (n < max && chance(day ? 0.3 : 0.12)) { n++; p.hp -= 9 + rnd() * 12; if (p.hp <= 0) fortFell(a, f, p); } for (let k = 0; k < 6; k++) fx('arrow', f.x + rrange(-4, 4), f.y - 1 + rrange(-3, 3), a.x + rrange(-2, 2), a.y + rrange(-1.5, 1.5)); a.mor = Math.max(0, (a.mor || 50) - 4 - n); a.food = (a.food || 0) * 0.92;
  const R = S.rById.get(a.realm); addLog('zwaard', `Het leger van ${R ? rN(R) : 'de vijand'} trekt om ${fortTold(f)} heen${n ? `. ${n} ${n === 1 ? 'soldaat wordt' : 'soldaten worden'} geraakt door pijlen` : ''}${why ? '. ' + why : ''}`, f.x, f.y, 2); f.hist.push([S.time, `een leger van ${R ? R.name : 'de vijand'} trok eromheen`]);
}
function fortFell(a, f, p) { const w = S.wars.find(z => z.id === a.war); if (w) { if (w.a === sideOf(p)) w.la++; else w.lb++; } S.killed++; die(p, 'strijd'); }
/* they make their camp, just out of reach of the bows */
function fortSiege(a, f, P, q) {
  const W = G.W, [w0, h0, wd] = FORTSIZE[f.sz], R = S.rById.get(a.realm), g0 = Math.atan2(a.y - f.y, a.x - f.x), reg = G.region[f.at], ya = yards(); let bi = -1, bs = -1e9; for (let k = -10; k <= 10; k++) for (const d of [w0 / 2 + wd + 5, w0 / 2 + wd + 6.5, w0 / 2 + wd + 8]) {
    const x = Math.round(f.x + Math.cos(g0 + k * 0.13) * d), y = Math.round(f.y - 1 + Math.sin(g0 + k * 0.13) * d * 0.92); if (x < 6 || y < 6 || x > W - 7 || y > G.H - 7 || G.region[y * W + x] !== reg) continue; let v = -Math.abs(k) * 0.9 - d * 0.5; for (let e = -2; e <= 2; e++) for (let u = -3; u <= 3; u++) { const i = (y + e) * W + x + u; v += !G.cost[i] || G.bld[i] || isWater(G.terr[i]) || ya.has(i) ? -1.6 : isTree(G.feat[i]) ? -0.15 : 0.1; } if (v > bs) { bs = v; bi = y * W + x; } }
  if (bi < 0) { fortPass(a, f, P, fortMen(f), 'Er is geen plek voor een kamp'); return; } const cx = bi % W, cy = (bi / W) | 0; for (let e = -2; e <= 3; e++) for (let u = -4; u <= 4; u++) { const i = (cy + e) * W + cx + u; if (isTree(G.feat[i]) && e * e * 1.7 + u * u < 18) { setFeat(i, F.STUMP, 0); calcCost(i); } }
  const [gx, gy, o, s] = f.vs.gt[0], eng = R.race === RACE_ELF ? 'ladder' : R.race === RACE_GNOME ? 'mijn' : R.race === RACE_HUMAN && R.era >= 2 ? 'kata' : 'ram', far = wd + 2.6, T1 = { ex: gx, ey: gy, gx: o === 'h' ? gx + 0.5 : gx + s * far, gy: o === 'h' ? gy + s * far : gy + 0.5 };
  if (eng === 'kata' || eng === 'mijn') { let bz = -1, bd = 1e9; f.w.i.forEach((i, z) => { if (!f.w.d[z] || !'hvnx'.includes(f.w.k[z]) || 'HGVWg'.includes(f.w.k[z - 1] || 'H') || 'HGVWg'.includes(f.w.k[z + 1] || 'H')) return; const d = dist2(i % W, (i / W) | 0, cx, cy); if (d < bd) { bd = d; bz = z; } }); if (bz >= 0) { const i = f.w.i[bz]; T1.ex = i % W; T1.ey = (i / W) | 0; const l = Math.max(1, dist(T1.ex, T1.ey, cx, cy)), r = eng === 'kata' ? Math.max(wd + 3.6, l * 0.62) : l * 0.8; T1.gx = T1.ex + (cx - T1.ex) / l * r; T1.gy = T1.ey + (cy - T1.ey) / l * r; } }
  a.ft = { id: f.id, t0: S.time, n: 0, mood: clamp(66 + (STUBBORN[f.r] || 0) + f.sz * 5 - (q - 1) * 5 + rrange(-12, 12), 30, 96), cx, cy, back: 0, sh: 2, eng, x: cx, y: cy, x0: cx, y0: cy, gx: T1.gx, gy: T1.gy, ex: T1.ex, ey: T1.ey, work: 0, shot: 0, q }; a.fnx = S.time + DAY * 0.1; a.hold = S.time + DAY * 3; f.siege = a.id; for (const p of P) if (!p.foe) { p.path = null; p.nap = null; p.g = ''; p.t = rnd() * 0.8; }
  for (const p of fortMen(f)) if (!p.path || p.g !== 'naarburcht') { p.inside = 0; p.path = null; p.g = ''; p.t = rnd() * 0.5; } addLog('zwaard', `${RN(R)} slaat het beleg voor ${fortTold(f)} ${FORTAT[f.k]}`, f.x, f.y, 2);
}
/* on towards the village they came for */
function fortOn(a, P, cheer) {
  const f = a.ft && fortAt(a.ft.id); if (f && f.siege === a.id) f.siege = 0; if (a.ft) (a.fp || (a.fp = [])).push(a.ft.id); a.ft = null; a.hold = 0; if (cheer) a.mor = clamp((a.mor || 50) + cheer, 0, 100); if (!S.aById.has(a.id) || a.state !== 'march') return; const way = findPath(a.x, a.y, a.cx, a.cy, 30000, 3); if (!way || !way.length) return armyTurn(a);
  for (const p of P) { if (p.dead || p.army !== a.id) continue; p.foe = p.foeA = 0; p.nap = null; p.inside = 0; const l = dist2(p.x, p.y, a.x, a.y) < 900 ? findPath(p.x, p.y, a.x, a.y, 1500, 2) : null; if (!l) { p.path = null; p.g = ''; p.t = rnd(); continue; } p.path = l.concat(way); p.pi = 0; p.g = 'march'; p.gi = 0; p.tx = a.cx; p.ty = a.cy; p.tn = 6; p.tries = 0; p.act = A.WALK; }
}
/* the fort has a new lord. Some of the men stay behind in it, the tired and the wounded first */
function fortTake(f, realm, town) { f.realm = realm; fortTown(f, town); f.realm = town.realm; f.siege = 0; f.fire = 0; f.t1 = f.t1 || S.time; f._ws = f._sp = null; G.dirtyB = true; }
function fortTaken(a, f, P, how) {
  const R = S.rById.get(a.realm), D = S.rById.get(f.realm), w = S.wars.find(z => z.id === a.war), t = S.tById.get(a.src) || townsOf(R)[0], M = fortMen(f); if (!R || !t) return fortOn(a, P); const L = D ? relIf(R.id, D.id) : null, burn = how === 'storm' && (R.race === RACE_ORC ? 0.34 : 0.08) + (L && L.v < 12 ? 0.18 : 0);
  let dead = 0, gone = 0; for (const p of M) { if (dist2(p.x, p.y, f.x, f.y) > 330) { fortLeave(p, 'stil'); continue; } if (how === 'storm' && chance(0.5)) { dead++; fortFell(a, f, p); continue; } gone++; fortLeave(p, 'stil'); life(p, how === 'storm' ? `vocht tot het laatst op de burcht ${f.n} en ontkwam` : how === 'nacht' ? `sloop 's nachts weg uit de burcht ${f.n}` : `gaf de burcht ${f.n} over`); }
  const nm = rN(R), X = { leeg: `Er is niemand meer op ${fortTold(f)}. ${RN(R)} trekt erin`, over: `De bezetting van ${fortTold(f)} geeft zich over en mag naar huis. ${RN(R)} hijst zijn vlag`, nacht: `'s Nachts is de bezetting van ${fortTold(f)} weggeslopen. ${RN(R)} vindt de poort open`, storm: `${RN(R)} bestormt ${fortTold(f)} en neemt haar in${dead ? `. ${dead} ${dead === 1 ? 'verdediger valt' : 'verdedigers vallen'}` : ''}` }[how];
  addLog('vlag', X, f.x, f.y, 2); f.hist.push([S.time, how === 'storm' ? `bestormd door ${R.name}` : how === 'over' ? `overgegeven aan ${R.name}` : `in handen van ${R.name}`]); warPoint(w, a.realm, 1); addMod(a.realm, f.realm, 'verloren burcht', -5); R.lastWin = S.time;
  if (how === 'storm') { const b = fortKeepB(f); if (b) b.tier = 1; if (burn && chance(burn)) { if (b) ignite((b.y + 1) * G.W + b.x); f.hist.push([S.time, 'in brand gestoken']); fortGone(f, 1); return fortOn(a, P, 12); } }
  fortTake(f, R.id, t); const stay = P.filter(p => !p.dead && p.army === a.id && p.town === t.id && p.id !== a.led).sort((p, q) => p.hp / p.mhp - q.hp / q.mhp).slice(0, Math.min(2 + f.sz, Math.floor(P.length * 0.2))); for (const p of stay) { p.army = 0; p.armed = 0; p.foe = p.foeA = 0; p.path = null; p.nap = null; p.g = ''; p.t = rnd(); p.sched = null; p.post = f.id; p.postT = S.time + YEAR * (1 + rnd()); life(p, `bleef achter op de burcht ${f.n}`); }
  if (stay.length) { const on = new Set(stay.map(p => p.id)); a.ppl = a.ppl.filter(id => !on.has(id)); a.n0 = Math.max(4, a.n0 - stay.length); if (a.nb) a.nb = Math.max(4, a.nb - stay.length); } fortOn(a, P.filter(p => p.army === a.id), 12);
}
/* ---- while they lie before it: five times a second, like armyTick */
function fortTick(a, dt) {
  a._dt = (a._dt || 0) + dt; if (a._dt < 0.2) return; dt = a._dt; a._dt = 0; const g = a.ft, f = fortAt(g.id), R = S.rById.get(a.realm), P = menOf(a).filter(p => p.army === a.id), n = P.length; if (!n || !R) { if (f) f.siege = 0; return disband(a); } let sx = 0, sy = 0; for (const p of P) { sx += p.x; sy += p.y; } a.x = sx / n; a.y = sy / n; a.n = n; if (a.ppl.length !== n) a.ppl = P.map(p => p.id);
  const w = a.war && S.wars.find(q => q.id === a.war), t = S.tById.get(a.tgt); if (!w || !t || S.time - a.t0 > DAY * 11) { if (f) f.siege = 0; a.ft = null; a.hold = 0; return armyTurn(a); } if (!f || !fortFoe(f, a.realm)) return fortOn(a, P); f.siege = a.id; f.fire = S.time + DAY * 0.1; armyHeart(a, P, dt); if (a.state !== 'march' || !a.ft) return;
  if (n < (a.nb || a.n0) * breakAt(a, false)) { f.siege = 0; a.ft = null; a.hold = 0; addLog('zwaard', `${cap1(fortTold(f))} houdt stand: het leger van ${rN(R)} slaat op de vlucht`, f.x, f.y, 2); f.hist.push([S.time, `sloeg een beleg van ${R.name} af`]); warPoint(w, a.foe, 1); a.mor = Math.min(a.mor, 18); return armyTurn(a); }
  const M = fortMen(f).filter(p => dist2(p.x, p.y, f.x, f.y) < 330), day = HN > 5 && HN < 21; g.sh -= dt; if (g.sh <= 0 && day) { g.sh = 0.8 + rnd() * 1.6; fortArrow(a, f, P, M); } if (g.shot && S.time >= g.shot) { g.shot = 0; fx('dust', g.ex + 0.5, g.ey + 0.9); fx('chip', g.ex + 0.5, g.ey + 0.7); }
  if (g.work < 1) { const u = clamp(g.work * 1.6, 0, 1), x = g.x0 + (g.gx - g.x0) * u, y = g.y0 + (g.gy - g.y0) * u; if (u === 1 || dryAt(x, y)) { g.x = x; g.y = y; } } if (S.time < a.fnx) return; a.fnx = S.time + DAY * 0.1; g.n++; if (!M.length) return fortTaken(a, f, P, 'leeg'); fortTurn(a, f, P, M, R, w, day);
}
/* over the wall and back */
function fortArrow(a, f, P, M) {
  const up = M.filter(p => !p.path && !p.inside && p.act === A.GUARD), far = P.filter(p => !p.path && dist2(p.x, p.y, f.x, f.y) < 260), shoot = (p, L, hit) => { let q = null, bd = 260; for (const z of L) { const d = dist2(p.x, p.y, z.x, z.y) + rnd() * 30; if (d < bd && !z.inside) { bd = d; q = z; } } if (!q) return; p.dir = q.x >= p.x ? 1 : -1; fx('arrow', p.x, p.y - 0.5, q.x + rrange(-0.5, 0.5), q.y + rrange(-0.4, 0.4)); if (!chance(hit * (wetHere(p.x, p.y) ? 0.6 : 1))) return; q.hp -= 9 + rnd() * 9; if (q.hp <= 0) fortFell(a, f, q); };
  if (up.length) shoot(pick(up), P, 0.2); if (up.length > 2 && chance(0.6)) shoot(pick(up), P, 0.2); if (far.length && up.length) shoot(pick(far), up, 0.07);
}
/* one turn of 2.4 hours */
function fortTurn(a, f, P, M, R, w, day) {
  const g = a.ft, d = (S.time - g.t0) / DAY, wet = wetHere(a.x, a.y), me = P.reduce((s, p) => s + mightOf(p, R, R.era), 0), q = g.q = me / Math.max(0.4, fortMight(f, M)), brave = M.some(p => has(p, 'dapper')) ? 8 : 0, want = 60 + (STUBBORN[f.r] || 0) + f.sz * 6 + brave - clamp(q - 1, -0.5, 3.5) * 9 - d * 20 - (g.work >= 1 ? 9 : 0) + g.back * 8; g.mood = clamp(g.mood + (want - g.mood) * 0.2 + rrange(-4, 4), 0, 100);
  if (day) { const old = g.work; g.work = Math.min(1, g.work + 0.1 / (0.5 + f.sz * 0.22) * clamp(P.length / 18, 0.5, 1.7) * (wet ? 0.7 : 1)); if (g.eng === 'kata' && g.work > 0.55) g.shot = S.time + 1.2; if (old < 1 && g.work >= 1) { if (g.eng === 'kata' || g.eng === 'mijn') { let m = 0; const W = G.W; for (const i of f.w.i.slice().sort((x, y) => dist2(x % W, (x / W) | 0, g.ex, g.ey) - dist2(y % W, (y / W) | 0, g.ex, g.ey)).slice(0, 3)) if (wallBreach(i)) m++; if (m) addLog('zwaard', `Er zit een gat in de muur van ${fortTold(f)}`, g.ex, g.ey, 1); } g.mood -= 8; } }
  if (!day) { if (d > 0.35 && g.mood < 36 && chance(0.12 + (36 - g.mood) * 0.01)) return fortTaken(a, f, P, 'nacht'); return; } if (d > 0.35 && g.mood < 42 && chance(0.05 + (42 - g.mood) * 0.014)) return fortTaken(a, f, P, 'over');
  if (g.work >= 1 && q > 0.8 && chance(0.34)) {
    if (chance(clamp(0.4 + (q - 1) * 0.2 - g.mood * 0.002, 0.14, 0.9))) { let n = 0; for (const p of P) if (n < 6 && chance(0.12)) { n++; p.hp -= 12 + rnd() * 16; if (p.hp <= 0) fortFell(a, f, p); } return fortTaken(a, f, P.filter(p => !p.dead), 'storm'); }
    g.back++; g.work = 0.5; g.mood = Math.min(100, g.mood + 15); a.mor = Math.max(0, a.mor - 9); let n = 0; for (const p of P) if (n < 7 && chance(0.18)) { n++; p.hp -= 10 + rnd() * 16; if (p.hp <= 0) fortFell(a, f, p); } addLog('zwaard', `${cap1(fortTold(f))} slaat een bestorming af`, f.x, f.y, 2); f.hist.push([S.time, `sloeg een bestorming door ${R.name} af`]); return; }
  if (g.back > 1 || d > 1.9 || a.mor < 24) { f.hist.push([S.time, `hield stand tegen ${R.name}`]); addLog('zwaard', `${RN(R)} krijgt ${fortTold(f)} niet klein en trekt verder`, f.x, f.y, 2); a.mor = Math.max(0, a.mor - 6); warPoint(w, a.foe, 0.5); return fortOn(a, P); }
}
/* what every soldier does before a fort */
Object.assign(DOING, { omsingel: ['omsingelt de burcht', 'belegert de burcht'] }); GOALS.omsingel = { at(p) { act(p, A.GUARD, 4 + rnd() * 4); } };
function fortCamp(p, a, g) {
  p.sat = Math.max(p.sat, 30); const f = fortAt(g.id), night = HN > 21.3 || HN < 4.8, r = rnd(), camp = () => { if (dist2(p.x, p.y, g.cx, g.cy) > 14 && go(p, clampX(g.cx + rint(7) - 3), clampY(g.cy + rint(5) - 2), 'camp', 0, 1, 3000)) return; p.g = 'camp'; GOALS.camp.at(p); };
  if (!f || night && hash2(p.id, DN) > 0.2 || p.hp < p.mhp * 0.35 || r > 0.78) return camp(); if (g.work < 1 && r > 0.58 && go(p, clampX(g.x + rrange(-1.6, 1.6)), clampY(g.y + rrange(-0.8, 1.4)), 'beuk', 0, 1, 2500)) return;
  const [w0, , wd] = FORTSIZE[f.sz], l = Math.max(1, dist(g.cx, g.cy, f.x, f.y)), u = Math.atan2(g.cy - f.y, g.cx - f.x) + rrange(-0.95, 0.95), X = q => clampX(f.x + Math.cos(u) * q), Y = q => clampY(f.y - 1 + Math.sin(u) * q * 0.94); let d = w0 / 2 + wd + 2.4 + rnd() * 2.4; for (let k = 0; k < 9 && (isWater(G.terr[Y(d) * G.W + X(d)]) || dist(X(d), Y(d), f.x, f.y - 1) < w0 / 2 + wd + 1); k++) d += 0.7; if (l && go(p, X(d), Y(d), 'omsingel', 0, 0, 2500)) return; camp();
}
{ const f = armyTick; armyTick = function (a, dt) { if (a === S.armies[0]) fortsWatch(dt); if (a.ft) { if (a.state === 'march' && !a.bat) return fortTick(a, dt); if (a.state !== 'battle' && !a.bat) { const q = fortAt(a.ft.id); if (q && q.siege === a.id) q.siege = 0; a.ft = null; a.hold = 0; } } f(a, dt); if (S.forts && S.forts.length && a.state === 'march' && !a.bat && !a.ft && S.aById.has(a.id)) fortMeet(a); }; }
{ const f = armyThink; armyThink = function (p) { const a = S.aById.get(p.army); if (a && a.ft && a.state === 'march' && !a.bat) return fortCamp(p, a, a.ft); f(p); }; }
{ const f = armyTell; armyTell = function (a) { const o = f(a), q = a.ft && fortAt(a.ft.id); if (q) { o.doing = `belegert de burcht ${q.n}`; o.fort = q.id; } return o; }; }
{ const f = faithDay; faithDay = function () { f(); if (S.forts) for (const q of S.forts) if (q.hist.length > 14) q.hist.splice(1, q.hist.length - 14); }; }
