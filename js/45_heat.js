'use strict';
/* Warmth and cold on the spot. Whatever burns leaves warm ground: in a Long Winter the snow melts there, ice opens, flowers come up, and people and animals come to it.
   The other way round a snow cloud in summer makes the land white for a while.
   S.warms {x, y, r, p: strength 1..127, below 0 = cold, t0, until, k}; G.heat = the sum for every tile, -127 ice cold .. 127 warm. It is worked out again from S.warms, so it is not saved. */
const isCold = () => (S.frost || 0) > 0.6, deepCold = () => S.frost > 1;
let _heatAt = 0, _heatG = null, _heatQ = null, _heatE = null, _heatH = null, _heatB = null;
/* the winter as it feels on this tile: w = how deep the winter is everywhere */
function localWinter(i, w) { const h = G.heat ? G.heat[i] : 0; if (!h) return w; const q = h / 127; return q > 0 ? w * (1 - q) - 0.55 * q : Math.max(w, -q * 1.5); }
{ const f = iceAt; iceAt = function (i) { if (!G.heat || !G.heat[i]) return f(i); const w = localWinter(i, S.frost || 0); return G.temp[i] / 255 - w * 0.24 - Math.max(0, w - 1) * 2.6 < 0.03; }; }
/* make a place warm (p > 0) or cold (p < 0) for some days; places of the same kind that lie on top of each other grow together */
function warm(x, y, r, p, days, k) {
  if (!S.warms) S.warms = []; const L = S.warms, until = S.time + DAY * days, i = clampY(y) * G.W + clampX(x); if (p > 0 && (S.frost || 0) < 0.12 && G.temp[i] > 60 && G.terr[i] !== T.SNOW) return null;          /* in a warm land nothing melts */
  for (const w of L) if (w.k === k && (w.p > 0) === (p > 0) && dist(w.x, w.y, x, y) < r * 0.42 && Math.abs(w.r - r) < r * 0.5) { if (S.time >= w.until) { w.t0 = S.time; w.until = until; w.p = p; w.r = r; } w.until = Math.max(w.until, until); if (Math.abs(p) > Math.abs(w.p)) w.p = p; if (r > w.r) w.r = r; _heatAt = 0; return w; }
  const w = { x, y, r, p, t0: S.time, until, k }; L.push(w); if (L.length > 260) { let b = 0; for (let q = 1; q < L.length; q++) if (L[q].until < L[b].until) b = q; L.splice(b, 1); } _heatAt = 0; return w;
}
function heatLay() {
  const g = G, N = g.N, W = g.W, L = S.warms || []; if (_heatG !== g || !g.heat || g.heat.length !== N) { g.heat = new Int8Array(N); _heatQ = new Int8Array(N); _heatE = new Float32Array(N); _heatH = new Int16Array(N); _heatB = null; _heatG = g; } const E0 = _heatE, H = _heatH, keep = [];
  /* only the part of the map where something is warm or cold now, or was the last time, is worked out again */
  let x0 = W, y0 = g.H, x1 = -1, y1 = -1; for (const w of L) { if (S.time >= w.until) continue; keep.push(w); const R = w.r * 1.12 + 1.5; x0 = Math.min(x0, Math.floor(w.x - R)); y0 = Math.min(y0, Math.floor(w.y - R)); x1 = Math.max(x1, Math.ceil(w.x + R)); y1 = Math.max(y1, Math.ceil(w.y + R)); }
  S.warms = keep; const now = keep.length ? [Math.max(0, x0), Math.max(0, y0), Math.min(W - 1, x1), Math.min(g.H - 1, y1)] : null, old = _heatB; _heatB = now; if (now || old) {
    const ux0 = now && old ? Math.min(now[0], old[0]) : (now || old)[0], uy0 = now && old ? Math.min(now[1], old[1]) : (now || old)[1], ux1 = now && old ? Math.max(now[2], old[2]) : (now || old)[2], uy1 = now && old ? Math.max(now[3], old[3]) : (now || old)[3]; for (let y = uy0; y <= uy1; y++) H.fill(0, y * W + ux0, y * W + ux1 + 1);
    for (const w of keep) { const s = w.p * clamp((S.time - w.t0) / (2.2 * tempo()) + 0.12, 0, 1) * clamp((w.until - S.time) / Math.min(DAY * 0.7, (w.until - w.t0) * 0.5), 0, 1);          /* it fades out over the last part of a day, however often it was renewed */
      disc(w.x, w.y, w.r * 1.12, (i, x, y, d) => { let e = E0[i]; if (!e) e = E0[i] = 1 + (wave2(x + 7, y + 3, 4.2) - 0.5) * 0.42 + (wave2(x, y, 1.9) - 0.5) * 0.22; const q = d / w.r * e; if (q < 1) H[i] += s * clamp((1 - q) * 2 + (hash2(x, y) - 0.5) * 0.16, 0, 1); }); }          /* a ragged edge, as real thaw has */
    const h = g.heat, q = _heatQ; let ch = 0; for (let y = uy0; y <= uy1; y++) for (let i = y * W + ux0, e = y * W + ux1; i <= e; i++) { const v = H[i], c = v > 127 ? 127 : v < -127 ? -127 : v; if (h[i] !== c) { h[i] = c; ch = 1; } if (q[i] !== c >> 4 && (q[i] !== 0 || c > 15 || c < 0)) { q[i] = c >> 4; markChunk(i); if (g.terr[i] === T.RIVER) calcCost(i); } } if (ch) g.dirtyA = true; }
  const h = g.heat;
  for (const t of S.towns) { let m = 0; if (keep.length) { for (let k = 0; k < 44; k++) { const a = k * 2.4, d = Math.sqrt((k + 0.5) / 44) * Math.min(11, (t.rad || 8) * 0.8); m += h[clampY(t.y + Math.sin(a) * d) * g.W + clampX(t.x + Math.cos(a) * d)]; } m /= 44; } t.heat = m > 6 ? Math.round(m * 1.25) : 0; if (t.heat > 60 && t.cold) t.cold = 0; }
}
TICKS.push(() => { const L = S.warms; if (_heatG === G && _heatAt > 0 && S.time < _heatAt && _heatAt - S.time < DAY) return; if ((!L || !L.length) && _heatG === G && !G.heatOn) { _heatAt = S.time + 3; return; } heatLay(); G.heatOn = S.warms.length ? 1 : 0; _heatAt = S.time + 0.9 * clamp(tempo(), 1, 25); });
/* a burning wood melts the snow around it */
let _fireT = 0;
TICKS.push(dt => { _fireT -= dt; if (_fireT > 0) return; _fireT = 2 * clamp(tempo(), 1, 20); if (!isCold() || !S.fires.length) return; const on = new Set(); for (const f of S.fires) { const c = (f.x >> 2) + (f.y >> 2) * 512; if (on.has(c)) continue; on.add(c); if (on.size > 60) break; warm((f.x >> 2) * 4 + 2, (f.y >> 2) * 4 + 2, 4.6, 104, 0.9, 'brand'); } });

/* ------------------------------------------------------------------ who comes to the warmth */
GOALS.warmte = { at(p) { act(p, chance(0.6) ? A.SIT : A.TALK, 5 + rnd() * 8); }, end(p) { p.mood = Math.min(100, p.mood + 7); if (p.sick && chance(0.3)) p.sick = 0; if (chance(0.12)) life(p, 'warmde de handen op een plek waar midden in de winter geen sneeuw lag'); } };
function warmUp(x, y, r, n) {
  const L = []; near(x, y, r + 24, false, p => { if (!p.army && !p.trip && !p.trek && !p.foe && !p.held && !p.sick && ageOf(p) > 2 && p.act !== A.SLEEP) L.push(p); }); let c = 0;
  for (const p of shuffle(L)) { if (c >= n) break; const a = rnd() * 6.283, d = r * (0.45 + rnd() * 0.45), X = clampX(x + Math.cos(a) * d), Y = clampY(y + Math.sin(a) * d), i = Y * G.W + X; if (!G.cost[i] || G.burn[i] || isWater(G.terr[i])) continue; dropGoal(p); p.inside = 0; if (go(p, X, Y, 'warmte', 0, 1, 1400)) c++; } return c;
}
/* the thaw on one spot in the middle of the winter: people come, and the first flowers open */
function thaw(x, y, r, secs = 7) { if (!isCold()) return; S.pending.push({ k: 'opwarmen', at: S.time + secs * tempo(), x, y, r }); later('dooi', 0.4, x, y, { r }); }
EVENT.opwarmen = q => { warmUp(q.x, q.y, q.r, Math.round(6 + q.r * 1.6)); };
LATER.dooi = q => {
  if (!isCold()) return; let n = 0; disc(q.x + 0.5, q.y + 0.5, q.r, i => { if (G.heat && G.heat[i] > 60 && !G.feat[i] && !G.bld[i] && !G.road[i] && !isWater(G.terr[i]) && TERR[G.terr[i]].fert > 0.1 && G.terr[i] !== T.HILL && chance(0.14)) { setFeat(i, F.FLOWER, 255); n++; } });
  warmUp(q.x, q.y, q.r, 10); const t = townsIn(q.x, q.y, Math.max(3, q.r + 5))[0]; if (t && n > 2 && fresh('dooi' + t.id, 3)) addLog('bloem', `Midden in de winter smelt bij ${t.name} de sneeuw. Kinderen plukken de eerste bloemen`, q.x, q.y, 2);
};
/* a volcano is a stove: in a Long Winter the villages that suffer most send people to it */
DAILY.push(() => {
  for (const v of S.volcs || []) if (v.warm > S.time) warm(v.x + 0.5, v.y + 0.5, 7 + 15 * (v.k || 1), 127, 2.2, 'berg' + v.id);          /* longer than a day and its fading, so the mountain never cools between two renewals */
  if (!deepCold() || !S.win || S.time - S.win.t < DAY * 1.5) return; for (const v of S.volcs || []) { if (!(v.warm > S.time) || v.t > 0 || v.went === S.win.n && (v.wentN || 0) > 1) continue; if (seekWarmth(v)) { v.wentN = v.went === S.win.n ? (v.wentN || 0) + 1 : 1; v.went = S.win.n; } }
});
function seekWarmth(v) {
  const need = S.towns.filter(t => t.people.length > 13 && !t.siege && !(t.heat > 40) && dist(t.x, t.y, v.x, v.y) < 78 && (t.cold || t.ration < 0.9 || (t.winD || 0) > 2)).sort((a, b) => (b.winD || 0) / b.people.length - (a.winD || 0) / a.people.length)[0]; if (!need) return false; const R = realmOf2(need), reg = G.region[need.y * G.W + need.x], r1 = 7 + 15 * (v.k || 1); let site = -1, bs = -1e9; if (!R) return false;
  disc(v.x + 0.5, v.y + 0.5, r1 * 0.9, (i, x, y, d) => { if (x < 6 || y < 6 || x > G.W - 7 || y > G.H - 7 || (x + y) & 1 || G.region[i] !== reg || G.own[i] || G.bld[i] || !TERR[G.terr[i]].build || G.terr[i] === T.LAVA || G.pit && G.pit[i]) return; for (const t of S.towns) if (dist2(t.x, t.y, x, y) < 150) return; const s = siteScore(need.race, x, y) - Math.abs(d - r1 * 0.62) * 0.8; if (s > bs) { bs = s; site = i; } }, 5 + 3 * (v.k || 1)); if (site < 0) return false;
  const f = findTownSite; let ok = false; try { findTownSite = () => site; ok = sendSettlers(R, need); } finally { findTownSite = f; } if (ok) addLog('vuur', `Uit ${need.name} trekken mensen door de sneeuw naar de warmte van ${v.name}`, need.x, need.y, 2); return ok;
}

/* ------------------------------------------------------------------ the powers in the long times */
/* sun in winter: no heat wave, but one place where the clouds open and the roofs drip */
{ const f = POWER.zon; POWER.zon = (x, y, R, t) => { if (S.sky < -0.7) return -1; const n = f(x, y, R, t); if (!isCold()) return n; warm(x, y, 14, 116, 2.4, 'zon'); fx('sunspot', x, y, 11); thaw(x, y, 10, 4); const q = townsIn(x, y, 12)[0]; if (q && fresh('winterzon' + q.id, 4)) addLog('zon', `De zon breekt door boven ${q.name}. De daken druipen`, x, y, 2); return n; }; POWER_INFO.zon.nee = ['De zon slaapt. Alleen de maan kan hem wekken.']; }
/* snow outside the winter: the land turns white, water freezes, and next day everything drips */
{ const f = POWER.sneeuw; POWER.sneeuw = (x, y, R, t) => { const n = f(x, y, R, t); if ((S.frost || 0) < 0.9) { const r = POWER_RING.sneeuw(R); warm(x, y, r * 1.12 + 0.8, -127, 1.25, 'sneeuw'); later('sneeuwpret', 0.12, x, y, { r }); } return n; }; }
GOALS.sneeuwpret = { at(p) { act(p, A.PLAY, 6 + rnd() * 6); }, end(p) { p.mood = Math.min(100, p.mood + 8); if (chance(0.15)) life(p, isAdult(p) ? 'gooide sneeuwballen, midden in de zomer' : 'zag voor het eerst sneeuw in de zomer'); } };
LATER.sneeuwpret = q => { let c = 0; near(q.x, q.y, q.r + 8, false, p => { if (c > 26 || p.inside && !chance(0.7) || p.army || p.trip || p.trek || p.foe || p.held || p.act === A.SLEEP || ageOf(p) < 2 || isAdult(p) && chance(0.6)) return; const a = rnd() * 6.283, d = Math.sqrt(rnd()) * q.r * 0.8; dropGoal(p); p.inside = 0; if (go(p, clampX(q.x + Math.cos(a) * d), clampY(q.y + Math.sin(a) * d), 'sneeuwpret', 0, 1, 700)) c++; }); };
POWER_INFO.regen.koud = POWER_INFO.storm.koud = 'Het is te koud voor regen. Het sneeuwt.';
/* nothing grows in the deep winter, so nothing can wither */
{ const f = POWER.droogte; POWER.droogte = (x, y, R, t) => deepCold() ? -1 : f(x, y, R, t); POWER_INFO.droogte.nee = ['Er groeit nu niets dat kan verdorren.']; }
/* ripe grain in the snow is a miracle */
{ const f = POWER.oogst; POWER.oogst = (x, y, R, t) => { const n = f(x, y, R, t); if (n > 0 && deepCold()) { for (const b of fieldsIn(x, y, R).slice(0, 60)) warm(b.x + b.w / 2, b.y + b.h / 2, 2.6, 118, 1.6, 'akker'); const q = townsIn(x, y, R)[0]; if (q && fresh('winteroogst' + q.id, 2)) addLog('aar', `In de sneeuw bij ${q.name} staat opeens rijp graan. Mensen huilen van geluk`, x, y, BIG(4)); } return n; }; }

/* In the Long Night there is no sun to darken. There the moon moves aside instead: a ring of fire stands in the sky, and for one day it is light. S.ring {t0, until} */
function ringOfFire(x, y) {
  if (S.ring && S.time < S.ring.until) return -1; S.ring = { t0: S.time, until: S.time + clamp(26 * tempo(), DAY * 1.05, DAY * 4) }; fx('ring', x, y); addLog('zon', 'De maan schuift opzij. Een ring van vuur staat aan de hemel, en één dag is het licht', x, y, BIG(9));
  for (const t of S.towns) warm(t.x + 0.5, t.y + 0.5, Math.min(17, (t.rad || 9) + 5), 112, 1.5, 'ring' + t.id); for (const p of S.people) { p.mood = Math.min(100, p.mood + 18); if (p.faith) p.dev = Math.min(100, p.dev + 20); } for (const t of S.towns) rejoice(t.people, 'ring', t.x + 0.5, t.y + 0.5, 30); for (const a of S.animals) if (a.k === 'wolf' && !a.own) scare(a, a.hx === undefined ? x : a.hx, a.hy === undefined ? y : a.hy); return 1;
}
TICKS.push(() => { const r = S.ring; if (!r) return; if (S.time >= r.until) { S.ring = null; return; } if (DARK > 0.12) DARK = 0.12; });
