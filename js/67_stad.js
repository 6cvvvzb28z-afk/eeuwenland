'use strict';
/* How a city looks (the plan itself: js/43_stad.js, the pictures: js/54_city.js): the houses in their rows, the gardens and yards behind them, the market.
   What stands in the yards follows from the place alone, so it is the same at every look and is not saved. */

/* pictures per kind of lot; two neighbours never get the same one, because the list is walked through along the row */
const RIJ = { v: ['2_0', 'd_0', '2_1', 'd_3', '2_3', 'd_1', 'd_4', '2_0', 'd_5', '2_3', 'd_2'], rijk: ['2_2', 'd_6', '2_1', 'd_2', 'd_7', '2_2', 'd_4'], a: ['a2_0', 'ad_0', 'a2_1', 'ad_1', 'ad_2'], w: ['zw_0', 'zw_2', 'zw_1', 'zw_3'], o: ['zo_1', 'zo_3', 'zo_0', 'zo_2'], l: ['h2_1'], r: ['h2_0'] };
const _rij = new Map();
function rijPic(r, n) { const k = r * 1000 + n; let q = _rij.get(k); if (q !== undefined) return q; const nm = 'rij_' + r + '_' + n; q = Spr[nm] ? { s: Spr[nm], w: Spr[nm + '_w'] || null, m: SprM[nm] || {} } : null; _rij.set(k, q); return q; }
function rijName(b) {
  const h = hash2(b.x, b.y), row = hash2((b.y / 3) | 0, (b.x / 24) | 0) * 11 | 0; let L = RIJ[b.ry]; if ((b.ry === 'l' || b.ry === 'r') && h < 0.4) L = RIJ.v; if (L === RIJ.v && b.tier > 2) L = RIJ.rijk; const k = ((b.x >> 1) + row) % L.length; return L[k];
}
{ const f = bSprite; bSprite = function (b) { if (!b.ry || b.type !== 'house') return f(b); const n = rijName(b); let q = rijPic(b.race, n); if (!q && n[0] === 'd') q = rijPic(b.race, '2_' + (b.x >> 1) % 4); if (!q && n[1] === 'd') q = rijPic(b.race, 'a2_' + (b.x >> 1) % 2); return q || f(b); }; }
{ const f = yardOf; yardOf = function (b, t) { return b.ry ? [] : f(b, t); }; }

/* ------------------------------------------------------------------ yards and gardens */
/* items: [picture, x, y, scale, flip, kind, light, picture in winter]; the kinds are those of villageDraw: 1 = taken inside in the rain, 6 = a bed */
function cityItems(t) {
  const C = cityOf(t), g = G, W = g.W, R = t.race === RACE_DWARF ? 2 : 0, o = [], snow = Bf.w > 0.02, ss = snow ? 3 : CN === 3 ? 4 : CN === 1 ? 1 : CN === 2 ? 2 : 0, put = (n, x, y, sc, fl, k, w) => { const s = Spr[n]; if (s) o.push([s, x, y, sc || 1, fl || 0, k || 0, null, w]); return !!s; };
  for (const b of C.open) {
    const free = new Set(); for (const i of b.green) if (g.str[i] === 8) free.add(i); if (!free.size) continue; const L0 = [...free].sort((a, b) => a - b), has = (i, w, h) => { for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (!free.has(i + v * W + u)) return false; return true; }, use = (i, w, h) => { for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) free.delete(i + v * W + u); };
    for (const i of L0) {
      if (!free.has(i)) continue; const x = i % W, y = (i / W) | 0, h = hash2(x * 3 + 1, y * 5 + 2), h2 = hash2(x + 9, y * 3 + 77), two = has(i, 2, 1), Y = y + 0.98 + h2 * 0.3; if (h2 > 0.9) { free.delete(i); put(h < 0.5 ? 'bush_0_0' : 'flower_' + (h * 8 | 0) % 4, x + 0.5, Y, 0.75, 0, 4); continue; }
      if (R) {
        if (h < 0.10) put('hof_2_put', x + 0.5, Y, 1); else if (h < 0.24 && two) { put('hof_2_oven', x + 0.9, Y, 1); use(i, 2, 1); } else if (h < 0.38 && two) { put('hof_2_schuur', x + 0.9, Y, 1); use(i, 2, 1); } else if (h < 0.50 && two) { put('hof_2_tafel', x + 1, Y, 1); use(i, 2, 1); } else if (h < 0.64) put('hof_2_erts', x + 0.5, Y, 1); else if (h < 0.80) put('hof_2_bak', x + 0.5, Y, 1); else put('hof_boom_4_' + ss, x + 0.5, Y, 1); use(i, 1, 1); continue;
      }
      if (h < 0.30 && two) { const hy = has(i, 2, 2) ? 2 : 1; for (let v = 0; v < hy; v++) for (let u = 0; u < 2; u++) put('garden_' + ((hash2(x + u, y + v) * 3) | 0), x + u + 0.5, y + v + 0.97, 0.94, 0, 6); use(i, 2, hy); }
      else if (h < 0.52) { put('hof_boom_' + (h2 * 4.4 | 0) % 4 + '_' + ss, x + 0.5, Y, 1); use(i, 1, 1); }
      else if (h < 0.63 && two) { put('hof_was_0', x + 1, Y, 1, 0, 1); use(i, 2, 1); }
      else if (h < 0.73) { put('hof_schuur_' + (h2 < 0.45 ? 0 : 1), x + 0.5, Y, 1); use(i, 1, 1); }
      else if (h < 0.79) { put('hof_gemak', x + 0.4, Y, 1); use(i, 1, 1); }
      else if (h < 0.86 && two) { put('hof_prieel', x + 0.8, Y, 1); use(i, 2, 1); }
      else if (h < 0.92 && two) { put('hof_mest', x + 0.5, Y, 1); put('a_kip_' + (h2 < 0.45 ? 'g0' : 'w0'), x + 1.4, Y + 0.05, 0.9, h2 < 0.4); use(i, 2, 1); }
      else if (h < 0.96) { put('hof_put', x + 0.5, Y, 1); use(i, 1, 1); } else { put('hof_was_1', x + 0.5, Y, 1, 0, 1); use(i, 1, 1); }
    }
  }
  /* the market: a cross on steps, a lime tree with a bench around it, stalls when it is day */
  const L = C.L, y0 = L.y0, q = C.q, cx = t.x, free = (x, y) => { const i = (y | 0) * W + (x | 0); return g.str[i] === 4 && !g.bld[i]; }, spot = (n, x, y, k) => { if (free(x, y - 0.4)) put(n, x, y, 1, 0, k); }; const side = L.h(5) < 0.5 ? -1 : 1;
  spot(R ? 'marktkruis_2' : 'marktkruis_0', cx + side * (q - 0.5), y0 + 4.2); if (!R) spot('marktlinde_' + ss, cx - side * (q - 1) + 0.5, y0 + 3.4);
  const hr = hourNow(), day = hr > 7 && hr < 18.5 && !(S.weather.rain > 0.15); if (day && !t.siege) { const n = Math.min(q > 4 ? 6 : 4, 1 + (t.people.length / 45 | 0)); for (let k = 0; k < n; k++) { const a = [[-q + 0.6, 2.9], [q - 0.4, 2.6], [-q + 2.2, 4.9], [q - 1.9, 4.8], [-2.4, 5.2], [2.6, 5.1]][k]; const x = cx + a[0] + 0.3, y = y0 + a[1]; if (o.some(e => Math.abs(e[1] - x) < 1.5 && Math.abs(e[2] - y) < 0.9)) continue; spot('kraam_0_' + (k + t.id) % 5, x, y, 1); } }
  return o;
}
{ const f = streetItems; streetItems = function (t) { const o = f(t); return cityOn(t) && t.pl.c.o.length ? o.concat(cityItems(t)) : o; }; }

/* the streets of a city are paved from house to house */
{ const f = roadWide; roadWide = function (i) { return G.road[i] !== 5 && G.road[i] !== 3 && cityPaved(i) ? 3 : f(i); }; }
