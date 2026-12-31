// The strict town planner: looks for things that are not believable in the village t (used by plan_grow.js with CHECK=1). Returns a list of complaints with numbers.
(() => {
  const g = G, W = g.W, o = {}, say = (k, x, y) => { const e = o[k] || (o[k] = [0, []]); e[0]++; if (e[1].length < 4) e[1].push('(' + (x - t.x) + ',' + (y - t.y) + ')'); }, solid = j => { const b = g.bld[j], B = b && S.bById.get(b); return !!B && BT[B.type].solid; }, isS = j => g.str[j] >= 2 && g.str[j] <= 4 || g.str[j] === 6;
  // who can be reached on foot from the square?
  const seen = new Set([t.y * W + t.x]), st = [t.y * W + t.x]; while (st.length) { const i = st.pop(), x = i % W, y = (i / W) | 0; for (let k = 0; k < 4; k++) { const X = x + DIR8[k][0], Y = y + DIR8[k][1], j = Y * W + X; if (Math.abs(X - t.x) > 44 || Math.abs(Y - t.y) > 44 || !inb(X, Y) || seen.has(j) || !g.cost[j]) continue; seen.add(j); st.push(j); } }
  const rb = townSize(t), hs = t.blds.filter(b => b.type === 'house').length;
  for (const b of t.blds) {
    if (b.type === 'fire') continue; if (b.type === 'field') { if (hs > 9 && t.race !== 4 && heartD(t, b.x + 0.5, b.y + 0.5) < rb * 0.62) say('akker in het centrum', b.x, b.y); continue; }
    const d = doorY(b) * W + doorX(b), zuid = !b.ry || doorY(b) === b.y + b.h; if (!g.cost[d]) { say('deur geblokkeerd', b.x, b.y); continue; } if (!seen.has(d)) say('onbereikbaar vanaf het plein', b.x, b.y);
    if (b.h > 1 && zuid && g.str[d] < 2 && solid(d + W)) say('deur kijkt tegen een muur', b.x, b.y); if (b.h > 1 && !g.str[d] && !g.road[d]) { let c = 0; for (let k = 0; k < 8; k++) if (g.str[d + DIR8[k][0] + DIR8[k][1] * W]) c = 1; if (!c) say('geen pad naar de deur', b.x, b.y); }
    if (b.type === 'mine' || b.type === 'port') { let c = 0; for (let k = 0; k < 8; k++) if (isS(d + DIR8[k][0] + DIR8[k][1] * W) || isS(d)) c = 1; if (!c) say(b.type === 'mine' ? 'mijn zonder weg' : 'haven zonder weg', b.x, b.y); }
    for (const q of S.towns) if (q !== t) for (const z of q.blds) if (BT[z.type].solid && dist2(z.x, z.y, b.x, b.y) < 49) { say('tegen een ander dorp aan', b.x, b.y); break; }
  }
  // streets: loose ends, blobs, parallel pieces
  for (const i of t.pl.str) {
    const x = i % W, y = (i / W) | 0, k = g.str[i]; if (k !== 2 && k !== 3) continue; const gate = t.wall && t.wall.i.some((j, z) => 'HGVWg'.includes(t.wall.k[z]) && dist2(j % W, (j / W) | 0, x, y) < 100); let n = 0; for (let z = 0; z < 8; z++) if (isS(i + DIR8[z][0] + DIR8[z][1] * W) || g.str[i + DIR8[z][0] + DIR8[z][1] * W] === 1) n++;
    if (n <= 1 && k === 2 && !gate) { let near1 = 0; for (let v = -3; v <= 2; v++) for (let u = -3; u <= 3; u++) { const j = i + u + v * W; if (solid(j) || isWater(g.terr[j]) || g.terr[j] >= T.HILL) near1 = 1; } if (!near1 && !(S.ways || []).some(w => w.p.includes(i))) say('straat naar nergens', x, y); }
    if (isS(i + 1) && isS(i + W) && isS(i + W + 1) && g.str[i + 1] < 4 && g.str[i + W] < 4 && g.str[i + W + 1] < 4) say('dubbele straat', x, y);
    if (g.bld[i]) say('huis op straat', x, y);
  }
  // bridges: with a road at both ends, and not next to each other
  for (const i of t.pl.str) { if (g.road[i] !== 3) continue; const x = i % W, y = (i / W) | 0, d = bridgeDir(i) === 1 ? 1 : bridgeDir(i) === W ? W : g.road[i - 1] === 3 || g.road[i + 1] === 3 || g.str[i - 1] || g.str[i + 1] ? 1 : W, s = d === 1 ? W : 1; for (const e of [-1, 1]) { let j = i + d * e, c = 0; while (g.terr[j] === T.RIVER && c++ < 5) j += d * e; if (!g.str[j] && !g.road[j]) say('brug zonder weg', x, y); } for (const q of [2, 3]) if (g.road[i + s * q] === 3 && g.terr[i + s] === T.RIVER) say('bruggen naast elkaar', x, y); }
  const w = t.wall; if (w) { const ga = [...w.k].filter(c => 'HVW'.includes(c)).length; if (ga < 1) say('muur zonder poort', t.x, t.y); }
  const txt = Object.entries(o).map(([k, e]) => k + ' ' + e[0] + ' ' + e[1].join('')); return (txt.length ? txt.join(' | ') : 'niets aan te merken') + ' [' + hs + ' huizen, straal ' + rb.toFixed(1) + ', ' + t.pl.str.length + ' straatvakken' + (w ? ', muur ' + w.i.length : '') + ']';
})()
