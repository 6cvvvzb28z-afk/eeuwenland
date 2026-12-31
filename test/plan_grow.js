// Grows one village of one people quickly to several sizes, so that its plan can be judged at every age.
// People are added by hand and buildings are finished at once; everything else (where, when, which streets) is the real game.
// node test/plan_grow.js <race 0-4> <land> <seed> <sizes 10,25,60,150,400> <tag> [WxH]     land: best kust rivier berg bos vlakte woestijn
const load = require('./load'), fs = require('fs'), path = require('path');
const KEUR = fs.readFileSync(path.join(__dirname, 'plan_check.js'), 'utf8');
const race = +(process.argv[2] || 0), land = process.argv[3] || 'best', seed = +(process.argv[4] || 5), sizes = (process.argv[5] || '10,25,60,150,400').split(',').map(Number), tag = process.argv[6] || `r${race}_${land}`, wh = (process.argv[7] || '224x320').split('x').map(Number);
const E = load('49'), dir = process.env.PLANDIR || '/tmp/plan'; fs.mkdirSync(dir, { recursive: true });
E(`newGame({W:${wh[0]},H:${wh[1]},seed:${seed}})`);
E(`globalThis.LAND = {
  best: () => 0,
  kust: (x, y) => { const d = nearestTile(x, y, 9, i => isSea(G.terr[i])); return d < 0 ? -99 : -Math.abs(dist(x, y, d % G.W, (d / G.W) | 0) - 6) * 8; },
  rivier: (x, y) => { const d = nearestTile(x, y, 8, i => G.terr[i] === T.RIVER && G.flow[i] > 70); return d < 0 ? -99 : -Math.abs(dist(x, y, d % G.W, (d / G.W) | 0) - 4.5) * 8; },
  berg: (x, y) => { const d = nearestTile(x, y, 10, i => G.terr[i] === T.MOUNTAIN); return d < 0 ? -99 : -Math.abs(dist(x, y, d % G.W, (d / G.W) | 0) - 6) * 6; },
  bos: (x, y) => countTiles(x, y, 12, i => isTree(G.feat[i])) * 0.5 - countTiles(x, y, 12, i => isWater(G.terr[i])),
  vlakte: (x, y) => countTiles(x, y, 16, i => G.terr[i] === T.GRASS || G.terr[i] === T.MEADOW) * 0.4 - countTiles(x, y, 16, i => isWater(G.terr[i])) * 2,
  woestijn: (x, y) => countTiles(x, y, 12, i => G.terr[i] === T.DESERT || G.terr[i] === T.SAVANNA) * 0.5 };
globalThis.placeT = (race, kind, n) => { let b = -1, bs = -1e9; for (let k = 0; k < 6000; k++) { const i = rint(G.N), x = i % G.W, y = (i / G.W) | 0; if (x < 24 || y < 24 || x > G.W - 25 || y > G.H - 25 || G.regionSize[Math.max(0, G.region[i])] < 3500) continue; const s0 = siteScore(race, x, y); if (s0 < 0) continue; const s = s0 * 0.4 + LAND[kind](x, y); if (s > bs) { bs = s; b = i; } }
  const x = b % G.W, y = (b / G.W) | 0, ps = []; for (let k = 0; k < n; k++) { const p = mkPerson(race, k % 2 ? 1 : 0, x + rnd() * 2, y + rnd() * 2, RACES[race].adult + 2 + rnd() * 8); ps.push(p); } return foundTown(ps[0], x, y, null); };
globalThis.addFolk = (t, n) => { while (t.people.length < n) { const a = mkPerson(t.race, 1, t.x + rrange(-2, 2), t.y + rrange(-2, 2), RACES[t.race].adult + 1 + rnd() * RACES[t.race].life * 0.35), b = mkPerson(t.race, 0, a.x, a.y, RACES[t.race].adult + 1 + rnd() * RACES[t.race].life * 0.35); joinTown(a, t, true); joinTown(b, t, true); a.spouse = b.id; b.spouse = a.id; } };
globalThis.finish = t => { if (t.pl && t.pl.todo) for (const i of t.pl.todo.splice(0)) if (!G.bld[i] && !G.road[i] && G.terr[i] !== T.RIVER && G.str[i] && !greenT(i, t)) { G.wear[i] = 215; setRoad(i, firstRoad(i, t)); } for (const b of t.blds.slice()) if (b.prog < 1) { b.prog = 1; b.need = {}; b.got = b.tot; built(b, t, t.people[0]); if (b.type === 'field') { b.st = 1; b.gr = hash2(b.id, 3); } } for (const w of (typeof wallsOf === 'function' ? wallsOf(t) : t.wall ? [t.wall] : [])) { let c = w === t.wall ? 999 : 14; for (const i of w.i.slice()) if (c > 0 && G.str[i] >= 6 && wallAt(i) && !wallAt(i)[2].d[wallAt(i)[1]]) { wallPiece(i); c--; } } for (const i of t.pave.splice(0)) if (!G.bld[i] && G.str[i] < 5) setRoad(i, G.terr[i] === T.RIVER ? 3 : typeof roadKind === 'function' ? roadKind(i, t) : 2); };
globalThis.stroll = (t, n) => { const D = t.blds.filter(b => b.prog >= 1); for (let k = 0; k < n; k++) { const a = pick(D), b = chance(0.4) ? D[0] : pick(D), p = doorOf(a), q = doorOf(b), w = findPath(p[0], p[1], q[0], q[1], 4000); if (w) for (const i of w) tread(i); } };`);
E(`if (HOUSE.length < 6) HOUSE.push({ cap: 9, cost: { wood: 20, stone: 30 }, work: 60, era: 2, n: ['stadshuis', 'stadshuis', 'stadshuis', 'stadshuis', 'stadshuis'] }, { cap: 12, cost: { wood: 30, stone: 40, gold: 2 }, work: 80, era: 2, n: ['hoekhuis', 'hoekhuis', 'hoekhuis', 'hoekhuis', 'hoekhuis'] })`);
const era = n => n < 20 ? 0 : n < 50 ? 1 : n < 120 ? 2 : n < 300 ? 3 : 4;
if (process.env.FROM) { const d = JSON.parse(fs.readFileSync(path.join(dir, process.env.FROM + '.json'), 'utf8')); E(`loadString(${JSON.stringify(d.str)}); globalThis.t = S.towns.slice().sort((a, b) => b.people.length - a.people.length)[0];`); } else E(`globalThis.t = placeT(${race}, '${land}', ${Math.min(8, sizes[0])})`); const rep = [];
for (const n of sizes) {
  const t0 = Date.now(); let pop = E('t.people.length'), day = 0, worst = 0; const step = Math.max(2, Math.round((n - pop) / 14));
  while (pop < n || day < 6) {
    pop = Math.min(n, pop + step); if (E('t.people.length') < pop) E(`addFolk(t, ${pop})`);
    E(`{ const r = S.rById.get(t.realm); if (r) { r.era = t.era = ${era(pop)}; r.mini = 0; } if (${process.env.GELOOF === '0' ? 0 : 1} && !t.faith && ${pop} > 14) newFaith(t.people[1]); if (t.faith) for (const p of t.people) p.faith = t.faith; if ('${process.env.SPEC || ''}' && ${pop} > 15) { t.spec = '${process.env.SPEC || ''}'; t.vee = t.spec === 'vee' ? 1 : 0; t.herd = t.vee ? 30 : 8; } }`);
    for (let q = 0; q < 4; q++) { const a = process.hrtime.bigint(); E(`S.time += DAY / 4; tickClock(); for (const k of ['food', 'wood', 'stone', 'iron', 'gold']) t[k] = 900; S.year = S.year || { k: 'gewoon', n: 0 }; t.nosite = null; ${q === 1 ? 'townDay(t); faithDay();' : 'planBuild(t);'}`); worst = Math.max(worst, Number(process.hrtime.bigint() - a) / 1e6); E('finish(t); for (let z = 0; z < 4 + t.people.length / 9; z++) { planBuild(t); finish(t); } S.log.length = 0;'); }
    E('stroll(t, 30 + t.people.length * 0.5); if (t.wall) t.wall.t -= YEAR * 2;'); day++; if (day > 60) break;
  }
  E(`S.time = (Math.floor(S.time / DAY / 4) * 4 + 1) * DAY + HOUR * 9.2; tickClock(); for (const p of S.people) { p.day = DN; p.satT = S.time; p.sat = 82; p.land = S.time; } for (const q of S.towns) { q.day = DN; q.plan = S.time + DAY; } for (const q of S.realms) q.day = DN; S.dday = DN; S.lastSeason = DN; for (let k = 0; k < HOUR * 1.8 / 0.25; k++) simStep(0.25); S.weather.k = 'helder'; S.weather.rain = S.weather.snow = S.weather.fog = 0; S.weather.until = S.time + DAY;`);
  fs.writeFileSync(path.join(dir, `${tag}_${n}.json`), JSON.stringify({ x: E('t.x'), y: E('t.y'), rad: E('t.rad'), n, race, land, str: E('saveString()') }));
  if (process.env.CHECK) console.log(String(n).padStart(4), E('t.name').padEnd(16), E(KEUR));
  const c = E(`(()=>{const o={};for(const b of t.blds)o[b.type]=(o[b.type]||0)+1;return JSON.stringify(o)})()`); rep.push(`${n}: ${E('t.name')} (${E('t.x')},${E('t.y')}) ${c} ${((Date.now() - t0) / 1000).toFixed(1)}s, zwaarste kwart dag ${worst.toFixed(1)} ms`);
}
if (!process.env.CHECK) console.log(rep.join('\n'));
