'use strict';
/* Growth, weather, fire and the turning of the seasons. */

function natureTick(dt) {
  const g = G, N = g.N, winter = seasonNow() === 3, n = Math.min(6000, Math.max(1, (N / DAY * dt) | 0)), rain = S.weather.rain;
  for (let k = 0; k < n; k++) {
    const i = rint(N), t = g.terr[i]; if (isWater(t)) { if (g.wear[i] && g.road[i] !== 3) g.wear[i] = Math.max(0, g.wear[i] - 2); continue; } const f = g.feat[i], cold = winter && g.temp[i] < 180;
    if (f) {
      if (isTree(f)) {
        const w = g.grow[i]; if (w < 255 && !cold) { const nw = Math.min(255, w + 9); g.grow[i] = nw; if ((w < 60) !== (nw < 60) || (w < 130) !== (nw < 130) || (w < 90) !== (nw < 90)) { calcCost(i); markChunk(i); } }
        if (w > 190 && !cold && rnd() < 0.05) { const x = i % g.W + rint(5) - 2, y = ((i / g.W) | 0) + rint(5) - 2; if (inb(x, y)) { const j = y * g.W + x; if (!g.feat[j] && !g.bld[j] && !g.road[j] && g.wear[j] < 40 && TERR[g.terr[j]].fert > 0.04 && !(g.own[j] && rnd() < 0.8)) { const ft = g.terr[j]; if (ft === T.FOREST || ft === T.JUNGLE || rnd() < 0.1) { let c = 0; for (let z = 0; z < 8; z++) { const q = j + DIR8[z][0] + DIR8[z][1] * g.W; if (q >= 0 && q < N && isTree(g.feat[q])) c++; } if (c < 7) setFeat(j, f, 8); } } } }
      } else if (f === F.STUMP) { if (!cold) { const w = g.grow[i] + 14; if (w > 200) { if (rnd() < 0.6) setFeat(i, wildTree(t, g.temp[i]), 12); else setFeat(i, 0, 0); } else g.grow[i] = w; } }
      else if (f === F.BUSH || f === F.MUSH) { const w = g.grow[i]; if (w < 255 && !(cold && f === F.BUSH)) { g.grow[i] = Math.min(255, w + 55 + rain * 20); if (w < 150 && g.grow[i] >= 150) markChunk(i); } }
      else if (f === F.RUIN && rnd() < 0.02) setFeat(i, 0, 0); else if (f === F.GRAVE && !S.graves.has(i)) setFeat(i, 0, 0);
    } else if (!g.bld[i] && !g.road[i] && g.wear[i] < 20 && !cold) {
      const r = rnd(); if (t === T.FOREST && r < 0.006) setFeat(i, wildTree(t, g.temp[i]), 8); else if (r < 0.0022 && TERR[t].fert > 0.2) setFeat(i, t === T.FOREST && rnd() < 0.4 ? F.MUSH : F.BUSH, 60); else if (t === T.MEADOW && r < 0.03) setFeat(i, F.FLOWER, 255); else if (t === T.ASH && r < 0.1) setTerr(i, T.GRASS);
    }
    const w = g.wear[i]; if (w && g.road[i] < 2) { const nw = Math.max(0, w - 3); g.wear[i] = nw; if (g.road[i] === 1 && nw < 90) setRoad(i, 0); if ((w >> 4) !== (nw >> 4)) g.dirtyB = true; }
    if (g.scorch[i]) { g.scorch[i] = Math.max(0, g.scorch[i] - 14); g.dirtyB = true; }
  }
}
/* fields ripen; called now and then with the time that has passed */
function fieldsTick(dt) {
  const s = seasonNow(), rain = S.weather.rain;
  for (const b of S.buildings) {
    if (b.type !== 'field' || b.st !== 1 || b.prog < 1) continue; const t = S.tById.get(b.town), warm = t && t.temp > 185; let v = s === 3 && !warm ? 0.02 : s === 0 ? 0.8 : s === 1 ? 1.1 : 0.9; v *= (0.55 + (b.fert || 0.6) * 0.7) * (1 + rain * 0.35) * (S.drought > S.time ? 0.35 : 1) * (t && t.fert > S.time ? 1.8 : 1); const w = b.gr; b.gr = Math.min(1, b.gr + dt / (DAY * 1.45) * v); if (b.gr >= 1) b.st = 2; if ((w * 4 | 0) !== (b.gr * 4 | 0)) b.vis = 1;
  }
}

/* ---- weather ---- */
const WEATHER = { helder: 'Helder', bewolkt: 'Bewolkt', regen: 'Regen', storm: 'Onweer', sneeuw: 'Sneeuw', mist: 'Mist' };
function weatherTick(dt) {
  const w = S.weather; if (S.time > w.until) { const s = seasonNow(), r = rnd(); const k = s === 3 ? (r < 0.4 ? 'sneeuw' : r < 0.6 ? 'bewolkt' : r < 0.68 ? 'mist' : 'helder') : s === 1 ? (r < 0.62 ? 'helder' : r < 0.76 ? 'bewolkt' : r < 0.9 ? 'regen' : 'storm') : r < 0.42 ? 'helder' : r < 0.62 ? 'bewolkt' : r < 0.87 ? 'regen' : r < 0.93 ? 'storm' : 'mist'; w.k = k; w.until = S.time + DAY * (k === 'storm' ? 0.12 + rnd() * 0.15 : k === 'mist' ? 0.2 : 0.2 + rnd() * 0.7); }
  const goal = w.k === 'regen' ? 0.7 : w.k === 'storm' ? 1 : 0; w.rain += clamp(goal - w.rain, -dt * 0.25, dt * 0.25); const sn = w.k === 'sneeuw' ? 1 : 0; w.snow = (w.snow || 0) + clamp(sn - (w.snow || 0), -dt * 0.2, dt * 0.2); const cl = w.k === 'helder' ? 0.15 : w.k === 'mist' ? 0.5 : 1; w.cloud = w.cloud === undefined ? cl : w.cloud + clamp(cl - w.cloud, -dt * 0.2, dt * 0.2); w.fog = (w.fog || 0) + clamp((w.k === 'mist' ? 1 : 0) - (w.fog || 0), -dt * 0.15, dt * 0.15);
  if (w.k === 'storm' && rnd() < dt * 0.06) { const i = rint(G.N); if (!isWater(G.terr[i])) strike(i % G.W, (i / G.W) | 0, false); }
}

/* ---- fire ---- */
function burnable(i) { const f = G.feat[i]; if (isTree(f) && G.grow[i] > 40) return 1; if (f === F.BUSH || f === F.REED) return 0.7; const b = G.bld[i] && S.bById.get(G.bld[i]); if (b) { if (b.type === 'fire' || b.type === 'well' || b.type === 'statue' || b.type === 'mine') return 0; if (b.type === 'field') return b.st ? 0.7 : 0; return b.race === RACE_DWARF || b.tier >= 2 || b.type === 'tower' ? 0.25 : 0.8; } return 0; }
function ignite(i, force) { if (G.burn[i] || isWater(G.terr[i]) || G.terr[i] === T.PEAK) return false; const q = burnable(i); if (!q && !force) return false; G.burn[i] = 1; S.fires.push({ x: i % G.W, y: (i / G.W) | 0, t: q ? 5 + rnd() * 6 : 1.6, n: 0 }); G.dirtyB = true; return true; }
function fireTick(dt) {
  if (!S.fires.length) return; const wet = S.weather.rain + (S.weather.snow || 0) * 0.5, dry = seasonNow() === 1 ? 1.4 : seasonNow() === 3 ? 0.4 : 1;
  for (let k = S.fires.length - 1; k >= 0; k--) {
    const f = S.fires[k], i = f.y * G.W + f.x; f.t -= dt * (1 + wet * 2.2); f.n -= dt;
    if (f.n <= 0) { f.n = 0.5; if (S.fires.length < 420) for (let z = 0; z < 8; z++) { const x = f.x + DIR8[z][0], y = f.y + DIR8[z][1]; if (!inb(x, y)) continue; const j = y * G.W + x; if (!G.burn[j] && rnd() < 0.042 * burnable(j) * dry * Math.max(0.05, 1 - wet * 1.1)) ignite(j); } near(f.x + 0.5, f.y + 0.5, 0.95, false, p => { if (!p.inside && p.g !== 'douse') { p.hp -= 3; if (p.hp <= 0) die(p, 'brand'); else if (p.g !== 'flee' && !p.foe && !p.army) { p.path = null; p.g = ''; p.t = 0; const a = rnd() * 6.28, x = clamp((p.x + Math.cos(a) * 6) | 0, 1, G.W - 2), y = clamp((p.y + Math.sin(a) * 6) | 0, 1, G.H - 2); if (G.cost[y * G.W + x]) go(p, x, y, 'flee'); } } }); const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type !== 'field') { b.hp -= 4.2 / Math.max(1, b.w * b.h * 0.5) * (b.tier >= 2 || b.race === RACE_DWARF ? 0.5 : 1); if (b.hp <= 0) { burnDown(b); } } }
    if (f.t <= 0) { S.fires.splice(k, 1); G.burn[i] = 0; G.scorch[i] = 255; G.dirtyB = true; const ft = G.feat[i]; if (isTree(ft) || ft === F.BUSH || ft === F.REED || ft === F.FLOWER) setFeat(i, isTree(ft) && rnd() < 0.5 ? F.STUMP : 0, 0); const b = G.bld[i] && S.bById.get(G.bld[i]); if (b && b.type === 'field') { b.st = 0; b.gr = 0; } }
  }
}
function burnDown(b) { const t = S.tById.get(b.town); for (const p of S.people) if (p.inside === b.id) { p.inside = 0; if (chance(0.18)) { p.hp = 0; die(p, 'brand'); } } if (t && b.type !== 'house') addLog('vuur', `${cap1(bName(b))} van ${t.name} is afgebrand`, b.x, b.y, 2); else if (t && chance(0.3)) addLog('vuur', `Brand in ${t.name}`, b.x, b.y, 1); removeBuilding(b, true); fx('dust', b.x + b.w / 2, b.y + b.h / 2); }
