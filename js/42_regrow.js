'use strict';
/* Burnt land turns green again, step by step, so that you can watch it happen.
   A season after the fire the first flowers stand on the black ground. After about a year the bushes, the reed and the flowers that burnt are back where
   they stood, and young trees come up between the black trunks, a few at a time. In about ten years the forest is back. Nothing grows in the frost.
   The old rules (42_nature.js) stay as they are: what is left of the trunks falls after two to three years. This file only adds the first green.
   G.scorch (the soot) is the clock: 255 right after the fire; it fades by itself, and faster under rain and under plants.
   S.regrow = {tile: kind} remembers which bush, reed, toadstool or flower burnt, S.regrowN counts them. S.burnAt = the large fires, for the news. */
const PIONEER = 200;                 /* g.grow of a flower that came up after a fire: it lives two years and then makes room for what follows */
let _rgI = 0, _rgRest = 0;
const wetSide = i => { const g = G, W = g.W, x = i % W; return (x > 0 && isWater(g.terr[i - 1])) || (x < W - 1 && isWater(g.terr[i + 1])) || (i >= W && isWater(g.terr[i - W])) || (i < g.N - W && isWater(g.terr[i + W])); };
function regrowNote(i, f) { const m = S.regrow || (S.regrow = {}); if (m[i] === undefined) S.regrowN = (S.regrowN || 0) + 1; m[i] = f; }
function regrowDrop(i) { if (S.regrow && S.regrow[i] !== undefined) { delete S.regrow[i]; S.regrowN = Math.max(0, (S.regrowN || 1) - 1); } }
/* a large fire is remembered as one place, so the news can tell when it blooms and when the forest is back */
function burnNote(i) { const x = i % G.W, y = (i / G.W) | 0, L = S.burnAt || (S.burnAt = []); for (const c of L) if (S.time - c.t < DAY * 1.5 && dist2(c.x, c.y, x, y) < 400) { c.n++; c.x += (x - c.x) / c.n; c.y += (y - c.y) / c.n; c.t = S.time; return; } L.push({ x, y, n: 1, t: S.time, f: 0 }); if (L.length > 10) { let k = 0; for (let z = 1; z < L.length - 1; z++) if (L[z].n < L[k].n) k = z; L.splice(k, 1); } }
function regrowNews() {
  const L = S.burnAt; if (!L || !L.length || CN === 3) return;
  for (let k = L.length - 1; k >= 0; k--) {
    const c = L[k], age = (S.time - c.t) / DAY; if (c.n < 30) { if (age > 2) L.splice(k, 1); continue; } if (age < 1) continue;
    const X = Math.round(c.x), Y = Math.round(c.y); let fl = 0, tr = 0, bl = 0, n = 0; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { if (!inb(X + dx, Y + dy)) continue; const f = G.feat[(Y + dy) * G.W + X + dx]; n++; if (f === F.FLOWER) fl++; else if (f && f <= F.CACTUS) tr++; else if (f === F.BURNT || f === F.STUMP) bl++; }
    let t = null, bd = 2100; for (const o of S.towns) { const d = dist2(o.x, o.y, X, Y); if (d < bd) { bd = d; t = o; } }
    if (!c.f && fl + tr >= 6) { c.f = 1; if (fresh('nabrand', 1.5)) addLog('bloem', t ? `Op de zwarte grond bij ${t.name} bloeien de eerste bloemen` : 'Op de zwarte grond van het verbrande bos bloeien de eerste bloemen', X, Y, 1); }
    else if (age > 9 && tr > bl * 2 && tr >= n * 0.3) { L.splice(k, 1); if (fresh('nabrand2', 2)) addLog('bloem', t ? `Het verbrande bos bij ${t.name} is weer groen. De jonge bomen staan al manshoog` : 'Waar het bos brandde, staan weer jonge bomen', X, Y, 2); }
    else if (age > 60) L.splice(k, 1);
  }
}
/* every tile gets its turn once a day, in an order of its own */
function regrowTick(dt) {
  const g = G, N = g.N, NB = Math.ceil(N / 32), step = NB % 6007 ? 6007 : 6011, winter = CN === 3, deep = S.frost > 1 ? 235 : 180, wash = S.weather.rain > 0.3 ? 6 : 0, mem = S.regrowN > 0 ? S.regrow : null; _rgRest += N / DAY * dt; let n = Math.min(9000, _rgRest) >> 5; _rgRest = Math.min(9000, _rgRest - n * 32);
  if (S.burnAt && S.burnAt.length && !(S.time < S.burnTk && S.burnTk < S.time + DAY)) { S.burnTk = S.time + DAY * 0.5; regrowNews(); }
  while (n-- > 0) { _rgI = (_rgI + step) % NB; for (let i = _rgI * 32, last = Math.min(N, i + 32); i < last; i++) {
    const sc = g.scorch[i]; let f = g.feat[i]; const pio = f === F.FLOWER && g.grow[i] < 255, was = mem ? mem[i] : undefined;
    if (!sc && !pio && was === undefined) continue;                                                       /* nearly every tile stops here */
    const t = g.terr[i]; if (t <= T.LAKE || (winter && g.temp[i] < deep && !(g.heat && g.heat[i] > 50))) continue;        /* in the frost everything waits */
    if (g.bld[i] || g.road[i]) { if (was !== undefined) regrowDrop(i); continue; }
    const wood = t === T.FOREST || t === T.JUNGLE;
    if (pio) { const w = g.grow[i] - 12; if (w > 110) g.grow[i] = w; else if (wood && rnd() < 0.5) setFeat(i, wildTree(t, g.temp[i]), 8); else if (t === T.MEADOW) g.grow[i] = 255; else setFeat(i, rnd() < 0.06 ? F.BUSH : 0, 60); f = g.feat[i]; }
    if (was === F.BUSH && f === F.FLOWER) f = 0;                                                         /* a bush takes its old place back from a flower */
    if (!sc) { if (was !== undefined) { if (!f) setFeat(i, was, was === F.BUSH || was === F.MUSH ? 60 : 255); regrowDrop(i); } continue; }
    if (!f) {
      if (was !== undefined) { if (sc < (was === F.FLOWER ? 245 : was === F.REED ? 232 : 208) && rnd() < (was === F.FLOWER ? 0.3 : was === F.REED ? 0.22 : 0.16)) { setFeat(i, was, was === F.BUSH || was === F.MUSH ? 60 : 255); regrowDrop(i); } }
      else if (sc < 245) {
        const r = rnd();
        if (wood) { if (sc < 220 && r < 0.05) setFeat(i, wildTree(t, g.temp[i]), 8); else if (r < 0.12) setFeat(i, F.FLOWER, PIONEER); }
        else if (t === T.SWAMP) { if (r < 0.06) setFeat(i, F.REED, 255); else if (sc < 220 && r < 0.08) setFeat(i, F.WILLOW, 8); }
        else if (TERR[t].fert > 0.2) { if (r < (t === T.MEADOW ? 0.1 : 0.05)) setFeat(i, F.FLOWER, t === T.MEADOW ? 255 : PIONEER); else if (sc < 208 && r < 0.056) setFeat(i, F.BUSH, 60); else if (r < 0.1 && wetSide(i)) setFeat(i, F.REED, 255); }
      }
    } else if ((f === F.BURNT || f === F.STUMP) && sc < 232 && rnd() < (f === F.BURNT ? 0.09 : 0.07)) setFeat(i, wildTree(t, g.temp[i]), 8);       /* young trees between the black trunks, a few at a time */
    f = g.feat[i]; const less = wash + (f && (f <= F.CACTUS || f === F.BUSH || f === F.REED || f === F.FLOWER || f === F.MUSH) ? 10 : 0); if (less) { g.scorch[i] = Math.max(0, sc - less); g.dirtyB = true; }
  } }
}
{ const lit = ignite; ignite = function (i, force) { const ft = G.feat[i], gr = G.grow[i], ok = lit(i, force); if (ok && ft) { if (ft === F.BUSH || ft === F.REED || ft === F.MUSH || (ft === F.FLOWER && gr === 255)) { if ((S.regrowN || 0) < 6000) regrowNote(i, ft); } else if (ft <= F.CACTUS) burnNote(i); } return ok; };
  const wild = natureTick; natureTick = function (dt) { wild(dt); regrowTick(dt); }; }
