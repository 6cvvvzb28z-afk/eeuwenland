'use strict';
/* Growth, weather, fire and the turning of the seasons. */

/* rivers that are frozen thick enough carry people, wolves and armies. It changes only twice in a long winter, so the roads are worked out again only then */
let _ice = 0;
{ const f = calcCost; calcCost = function (i) { f(i); if (G.bld[i] && G.cost[i] && S && hearth(i)) G.cost[i] = 14; if (S && S.frost > 1 && G.terr[i] === T.RIVER && G.road[i] !== 3 && iceAt(i)) G.cost[i] = 6; }; }
function freezeUp() { const l = S.frost > 1.3 ? 2 : S.frost > 1.04 ? 1 : 0; if (l === _ice) return; _ice = l; for (let i = 0; i < G.N; i++) if (G.terr[i] === T.RIVER) calcCost(i); RT.clear(); RTV++; WADE.clear(); }
/* every tile gets its turn once a day, in a jumping order so nothing changes in stripes */
let _natI = 0, _natRest = 0;
function natureTick(dt) {
  freezeUp();
  const g = G, N = g.N, winter = CN === 3, hard = hardNow(), deep = S.frost > 1 ? 235 : 180, rain = S.weather.rain, NB = Math.ceil(N / 32), step = NB % 7919 ? 7919 : 7907; _natRest += N / DAY * dt; let n = Math.min(9000, _natRest) >> 5; _natRest = Math.min(9000, _natRest - n * 32);
  /* every tile has its turn once a day, in strips of 32 beside each other: reading single tiles all over a map of two million costs three times as much */
  while (n-- > 0) { _natI = (_natI + step) % NB; for (let i = _natI * 32, last = Math.min(N, i + 32); i < last; i++) {
    const t = g.terr[i]; if (t <= T.LAKE) { if (g.wear[i] && g.road[i] !== 3) g.wear[i] = Math.max(0, g.wear[i] - 2); continue; } const f = g.feat[i], cold = winter && g.temp[i] < deep && !(g.heat && g.heat[i] > 50);
    if (f) {
      if (f <= F.WILLOW) {
        const w = g.grow[i]; if (w < 255 && !cold) { const nw = Math.min(255, w + 9); g.grow[i] = nw; if ((w < 60) !== (nw < 60) || (w < 130) !== (nw < 130) || (w < 90) !== (nw < 90)) { calcCost(i); markChunk(i); } }
        if (w > 190 && !cold && rnd() < 0.05) { const x = i % g.W + rint(5) - 2, y = ((i / g.W) | 0) + rint(5) - 2; if (inb(x, y)) { const j = y * g.W + x; if (!g.feat[j] && !g.bld[j] && !g.road[j] && g.wear[j] < 40 && TERR[g.terr[j]].fert > 0.04 && !(g.own[j] && rnd() < 0.8)) { const ft = g.terr[j]; if (ft === T.FOREST || ft === T.JUNGLE || rnd() < 0.1) { let c = 0; for (let z = 0; z < 8; z++) { const q = j + DIR8[z][0] + DIR8[z][1] * g.W; if (q >= 0 && q < N && isTree(g.feat[q])) c++; } if (c < 7) setFeat(j, f, 8); } } } }
      } else if (f === F.STUMP) { if (!cold) { const w = g.grow[i] + 14; if (w > 200) { if (rnd() < 0.6) setFeat(i, wildTree(t, g.temp[i]), 12); else setFeat(i, 0, 0); } else g.grow[i] = w; } }
      else if (f === F.BURNT) { const w = g.grow[i] + 26; if (w > 250) { if (rnd() < 0.6) setFeat(i, wildTree(t, g.temp[i]), 10); else setFeat(i, rnd() < 0.3 ? F.FLOWER : 0, rnd() < 0.3 ? 255 : 0); } else g.grow[i] = w; }        // falls after two to three years, a young tree or grass takes its place
      else if (f === F.BUSH || f === F.MUSH) { const w = g.grow[i]; if (cold && w > 90 && (f === F.BUSH || hard)) { g.grow[i] = w - 34; if (w >= 150 && w < 184) markChunk(i); } else if (w < 255 && !(cold && f === F.BUSH)) { g.grow[i] = Math.min(255, w + (cold ? 4 : S.drought > S.time ? 5 : 12) + rain * 6); if (w < 150 && g.grow[i] >= 150) markChunk(i); } }
      else if (f === F.RUIN && rnd() < 0.02) setFeat(i, 0, 0); else if (f === F.GRAVE && !S.graves.has(i)) setFeat(i, 0, 0);
    } else if (!g.bld[i] && !g.road[i] && g.wear[i] < 20 && !cold) {
      const r = rnd(); if (t === T.FOREST && r < 0.006) setFeat(i, wildTree(t, g.temp[i]), 8); else if (r < 0.0022 && TERR[t].fert > 0.2) setFeat(i, t === T.FOREST && rnd() < 0.4 ? F.MUSH : F.BUSH, 60); else if (t === T.MEADOW && r < 0.03) setFeat(i, F.FLOWER, 255); else if (t === T.ASH && r < 0.1 && !(typeof scarHold === 'function' && scarHold(i))) setTerr(i, T.GRASS);
    }
    const w = g.wear[i]; if (w && g.road[i] < 2) { const nw = Math.max(0, w - 3); g.wear[i] = nw; if (g.road[i] === 1 && nw < 90) setRoad(i, 0); if ((w >> 4) !== (nw >> 4)) g.dirtyB = true; }
    if (g.scorch[i]) { g.scorch[i] = Math.max(0, g.scorch[i] - 14); g.dirtyB = true; }
  } }
}
/* crops ripen; called now and then with the time that has passed. Every people grows something else, see CROP */
function fieldsTick(dt) {
  const rain = S.weather.rain, dry = S.drought > S.time, hard = hardNow();
  for (const b of S.buildings) {
    if (b.type !== 'field' || b.prog < 1 || !b.st) continue; const C = CROP[b.kind] || CROP.graan, t = S.tById.get(b.town); if (!t) continue; const warm = warmth(t) > 185;
    if (b.st === 2) { if (S.time - (b.ripe || S.time) > DAY * (C.sow ? 1.25 : 3)) { b.st = C.sow ? 0 : 1; b.gr = 0; b.vis = 1; if (t.ripe > 0) t.ripe--; } continue; }        // nobody came: it rots away
    if (b.kind === 'graan' && CN === 3 && !warm) { if (HN > 12) { b.st = 0; b.gr = 0; b.vis = 1; } continue; }        // unripe grain does not survive the frost
    let v = warm && b.kind === 'graan' ? 0.78 : hard && !warm ? C.win * (S.frost > 1.3 ? 0.65 : 1) : C.gr[CN]; if (C.hardy < 0.9) v *= 0.55 + (b.fert || 0.6) * 0.7; v *= (1 + rain * 0.35 * (1 - C.hardy)) * (dry ? lerp(0.32, 1, C.hardy) : 1) * (t.fert > S.time ? 1.6 : 1) * (S.year.k === 'goed' ? 1.12 : S.year.k === 'streng' ? 0.94 : 1); if (t.crop && t.crop.until > S.time) v *= t.crop.v > 0 ? 1.4 : 0.55;
    const w = b.gr; b.gr = Math.min(1, b.gr + dt / (DAY * C.days) * v); if (b.gr >= 1) { b.st = 2; b.ripe = S.time; t.ripe = (t.ripe || 0) + 1; } if ((w * 4 | 0) !== (b.gr * 4 | 0)) b.vis = 1;
  }
}

/* ---- good and bad years ---- */
const YEARS = { gewoon: 'een gewoon jaar', goed: 'een vruchtbaar jaar', droog: 'een droog jaar', nat: 'een nat jaar', streng: 'een jaar met een strenge winter' };
function newYear() {
  const n = yearNow(), r = rnd(), k = n < 4 ? 'gewoon' : r < 0.52 ? 'gewoon' : r < 0.70 ? 'goed' : r < 0.80 ? 'droog' : r < 0.90 ? 'nat' : 'streng'; S.year = { k, n }; if (!S.towns.length) return;
  if (k === 'droog') { S.year.dry = 1; if (fresh('jaardroog', 14)) addLog('zon', 'De lente is warm en droog. Boeren kijken bezorgd naar de lucht', 0, 0, 1); }
  // now and then something befalls the crops of a single village
  for (const t of S.towns) { if (t.crop || t.people.length < 10 || n < 5) continue; const q = rnd(); if (q < 0.016) { const w = CULT[t.race].crop; t.crop = { v: -1, until: S.time + DAY * 3.4 }; addLog('honger', { graan: `Sprinkhanen vreten de akkers van ${t.name} kaal`, boomgaard: `Een late vorst vernielt de bloesem van ${t.name}`, zwammen: `Een vreemde schimmel tast de zwammen van ${t.name} aan`, zwijnen: `Een zwijnenziekte gaat rond in ${t.name}`, moestuin: `Slakken vreten de moestuinen van ${t.name} leeg` }[w], t.x, t.y, 2); } else if (q < 0.036) { t.crop = { v: 1, until: S.time + DAY * 3.4 }; if (fresh('rijk' + t.id, 12)) addLog('aar', `Een uitzonderlijk goed jaar voor ${t.name}`, t.x, t.y, 1); } }
}
function seasonTurn() {
  if (SN === 0) newYear(); if (S.year.k === 'droog' && SN === 1 && CN === 1 && !(S.drought > S.time)) { S.drought = S.time + DAY * 1.6; if (S.towns.length && fresh('droogte', 9)) addLog('zon', 'Wekenlang valt er geen druppel. De oogst verdort op het veld', 0, 0, fresh('droogte2', 30) ? 2 : 1); }
  if (S.year.k === 'streng' && SN === 3 && !longNow() && S.towns.length && fresh('streng', 11)) addLog('sneeuw', 'Een strenge winter houdt het land in zijn greep', 0, 0, fresh('streng2', 35) ? 2 : 1);
}

/* ---- weather ---- */
const WEATHER = { helder: 'Helder', bewolkt: 'Bewolkt', regen: 'Regen', storm: 'Onweer', sneeuw: 'Sneeuw', mist: 'Mist' };
function weatherTick(dt) {
  const w = S.weather; if ((w.k === 'sneeuw' ? CN !== 3 : CN === 3 && (w.k === 'regen' || w.k === 'storm')) && w.until > S.time + 2) w.until = S.time + 2; /* a new season does not wait for the old weather */ if (S.time > w.until) { const s = CN, r = rnd(), dry = S.drought > S.time, wet = S.year.k === 'nat'; let k = s === 3 ? (r < (S.year.k === 'streng' ? 0.62 : 0.4) ? 'sneeuw' : r < 0.7 ? 'bewolkt' : r < 0.76 ? 'mist' : 'helder') : s === 1 ? (r < 0.62 ? 'helder' : r < 0.76 ? 'bewolkt' : r < 0.9 ? 'regen' : 'storm') : r < 0.42 ? 'helder' : r < 0.62 ? 'bewolkt' : r < 0.87 ? 'regen' : r < 0.93 ? 'storm' : 'mist'; if (dry && (k === 'regen' || k === 'storm')) k = chance(0.8) ? 'helder' : k; if (wet && k === 'helder' && chance(0.4)) k = 'regen'; w.k = k; w.until = S.time + DAY * (k === 'storm' ? 0.12 + rnd() * 0.15 : k === 'mist' ? 0.2 : 0.2 + rnd() * 0.7); }
  const goal = w.k === 'regen' ? 0.7 : w.k === 'storm' ? 1 : 0; w.rain += clamp(goal - w.rain, -dt * 0.25, dt * 0.25); const sn = w.k === 'sneeuw' ? 1 : 0; w.snow = (w.snow || 0) + clamp(sn - (w.snow || 0), -dt * 0.2, dt * 0.2); const cl = w.k === 'helder' ? 0.15 : w.k === 'mist' ? 0.5 : 1; w.cloud = w.cloud === undefined ? cl : w.cloud + clamp(cl - w.cloud, -dt * 0.2, dt * 0.2); w.fog = (w.fog || 0) + clamp((w.k === 'mist' ? 1 : 0) - (w.fog || 0), -dt * 0.15, dt * 0.15);
  if (w.k === 'storm' && rnd() < dt * 0.06) { const i = rint(G.N); if (!isWater(G.terr[i])) strike(i % G.W, (i / G.W) | 0, false); }
}

/* ---- fire ---- */
function burnable(i) { const f = G.feat[i]; if (isTree(f) && G.grow[i] > 40) return 1; if (f === F.BUSH || f === F.REED) return 0.7; const b = G.bld[i] && S.bById.get(G.bld[i]); if (b) { if (b.type === 'fire' || b.type === 'well' || b.type === 'statue' || b.type === 'mine') return 0; if (b.type === 'field') return b.st && b.kind !== 'zwammen' && b.kind !== 'zwijnen' ? 0.7 : 0; return b.race === RACE_DWARF || b.tier >= 2 || b.type === 'tower' ? 0.25 : 0.8; } return 0; }
function ignite(i, force) { if (G.burn[i] || isWater(G.terr[i]) || G.terr[i] === T.PEAK) return false; const q = burnable(i); if (!q && !force) return false; G.burn[i] = 1; S.fires.push({ x: i % G.W, y: (i / G.W) | 0, t: q ? 5 + rnd() * 6 : 1.6, n: 0 }); G.dirtyB = true; return true; }
function fireTick(dt) {
  if (!S.fires.length) return; const wet = S.weather.rain + (S.weather.snow || 0) * 0.5, dry = (CN === 1 ? 1.4 : CN === 3 ? 0.4 : 1) * (S.drought > S.time ? 1.3 : 1);
  for (let k = S.fires.length - 1; k >= 0; k--) {
    const f = S.fires[k]; if (!f) continue; const i = f.y * G.W + f.x; f.t -= dt * (1 + wet * 2.2); f.n -= dt;
    if (f.n <= 0) { f.n = 0.5; if (S.fires.length < 420) for (let z = 0; z < 8; z++) { const x = f.x + DIR8[z][0], y = f.y + DIR8[z][1]; if (!inb(x, y)) continue; const j = y * G.W + x; if (!G.burn[j] && rnd() < 0.042 * burnable(j) * WIND8[z] * dry * Math.max(0.05, 1 - wet * 1.1)) ignite(j); } near(f.x + 0.5, f.y + 0.5, 0.95, false, p => { if (!p.inside && !p.held && p.g !== 'douse' && p.g !== 'blus' && p.g !== 'keten' && p.g !== 'emmer') { p.hp -= G.bld[i] ? 0.4 : 3; if (p.hp <= 0) die(p, 'brand'); else if (p.g !== 'flee' && !p.foe && !p.army && !p.trip && !p.trek) { dropGoal(p); p.t = 0; const a = rnd() * 6.28, x = clampX(p.x + Math.cos(a) * 6), y = clampY(p.y + Math.sin(a) * 6); if (G.cost[y * G.W + x]) go(p, x, y, 'flee'); } } }); const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type !== 'field' && !(b.fire > 0)) { b.hp -= 4.2 / Math.max(1, b.w * b.h * 0.5) * (b.tier >= 2 || b.race === RACE_DWARF ? 0.5 : 1); if (b.hp <= 0) burnDown(b); } }
    if (f.t <= 0) { const at = S.fires.indexOf(f); if (at >= 0) S.fires.splice(at, 1); G.burn[i] = 0; G.scorch[i] = 255; G.dirtyB = true; const ft = G.feat[i]; if (isTree(ft)) { setFeat(i, G.grow[i] > 70 && rnd() < 0.78 ? F.BURNT : F.STUMP, 0); nearTown(i, t => { t.mess = (t.mess || 0) + 1; }); } else if (ft === F.BUSH || ft === F.REED || ft === F.FLOWER) setFeat(i, 0, 0); const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type === 'field') { b.st = 0; b.gr = 0; } }
  }
}
function nearTown(i, fn) { const t = G.own[i] && S.tById.get(G.own[i]); if (t) fn(t); }
function burnDown(b) { const t = S.tById.get(b.town); b.burnt = 1; for (const p of S.people.slice()) if (p.inside === b.id) { p.inside = 0; if (chance(0.18)) { p.hp = 0; die(p, 'brand'); } } if (t && b.type !== 'house') addLog('vuur', `${opZinB(b)} van ${t.name} is afgebrand`, b.x, b.y, 2); else if (t && fresh('brand' + t.id, 3)) addLog('vuur', `Brand in ${t.name}`, b.x, b.y, 1); removeBuilding(b, true); fx('dust', b.x + b.w / 2, b.y + b.h / 2); }
const opZinB = b => cap1(deB(b));
