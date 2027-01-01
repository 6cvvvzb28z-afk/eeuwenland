'use strict';
/* The sea (skipper Sietske): ships, the people on board, and what the card of a ship says. The pictures are in 69_ships.js.

   S.boats holds every ship: {id, k: kind (SHIPK), n: name, r: people, realm, home: village, x, y, dir, go: 1 = under way, dry: 1 = pulled up on the beach,
   hid: 1 = not to be seen or tapped (still being built), st: what she is doing (bouw ligt laadt vaart vist lost), crew: [ids on board], cap: the skipper,
   load, amt: cargo (a key of RES) and how much, to: the village she is bound for, back: 1 = homeward, made: when she was built, trips, got: all she ever brought in} */

/* n = what kind of ship it is, for the player */
const SHIPK = {
  visser: { n: 'vissersboot' }, koopman: { n: 'handelsschip' }, verkenner: { n: 'ontdekkingsschip' }, kolonist: { n: 'kolonistenschip' }, oorlog: { n: 'oorlogsschip' }, rover: { n: 'roversschip' },
};

/* ------------------------------------------------------------------ names: every people christens its ships in its own way
   a + b are joined to one word, x + y stand apart; de = with an article in front; own = names that need no making */
const SHIPNAME = [
  { a: 'Zilver Zee Storm Morgen Goud Noord Avond'.split(' '), b: 'zwaan meeuw ster leeuw valk roos arend'.split(' '), x: 'Goede Trouwe Witte Rode Blauwe Vliegende Stoute Gouden'.split(' '), y: 'Hoop Reiger Haan Zwaan Walvis Zeemeermin Dageraad Snoek Ster'.split(' '), de: 1,
    own: ['De Twee Gebroeders', 'De Drie Gezusters', 'De Volle Mand', 'De Haringkoning', 'De Natte Kous'] },
  { a: 'Maan Sterren Nevel Dauw Schemer Golf Avond Zilver Wind'.split(' '), b: 'zwaan lied veder wiek zang droom sluier schijn'.split(' '), x: [], y: [], de: 0, own: ['Lied van de Verte', 'Dochter van de Maan', 'Stille Vleugel'] },
  { a: [], b: [], x: 'IJzeren Koperen Dikke Stoere Grommende Gloeiende Zwarte Onzinkbare'.split(' '), y: 'Ketel Otter Bever Hamer Pul Baard Smidse Ton Eend'.split(' '), de: 1, own: ['Hamerslag', 'Rookpluim', 'De Drijvende Schoorsteen'] },
  { a: 'Bloed Botten Golf Storm Schedel Roet Haaien Zout Graten'.split(' '), b: 'bijter breker vreter tand klauw muil beuker schrik'.split(' '), x: [], y: [], de: 0, own: ['Moeders Bijl', 'Natte Dood', 'Zinkt Niet'] },
  { a: [], b: [], x: 'Dappere Vrolijke Natte Kleine Dobberende Zoute Gestreepte'.split(' '), y: 'Walnoot Dop Eikel Klomp Theepot Muts Radijs Kurk Badkuip'.split(' '), de: 1, own: ['Dobbertje', 'Plonsje', 'Het Natte Mutsje', 'Spetterpet'] },
];
function shipName(r, k) {
  const N = SHIPNAME[r], used = new Set(S.boats.map(b => b.n)), art = N.de ? 'De ' : ''; let s = '';
  for (let z = 0; z < 16; z++) {
    const q = rnd(); s = r === RACE_HUMAN && k === 'visser' && q < 0.6 ? (chance(0.6) ? 'De Vrouw ' + pick(NM.human.f) : 'De Jonge ' + pick(NM.human.m)) : q > 0.88 ? pick(N.own) : N.a.length && (!N.x.length || chance(0.5)) ? art + pick(N.a) + pick(N.b) : art + pick(N.x) + ' ' + pick(N.y);
    if (!used.has(s)) return s;
  }
  for (const x of ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']) if (!used.has(s + ' ' + x)) return s + ' ' + x; return s;
}

/* ------------------------------------------------------------------ words for the card */
/* what lies in the hold: [one, many, of what] */
const HOLD_FOOD = [['zak', 'zakken', 'graan'], ['mand', 'manden', 'fruit'], ['mand', 'manden', 'zwammen'], ['ton', 'tonnen', 'vlees'], ['mand', 'manden', 'groente']], HOLD_OF = { wood: ['stapel', 'stapels', 'hout'], stone: ['blok', 'blokken', 'steen'], iron: ['kist', 'kisten', 'erts'], gold: ['kist', 'kisten', 'goud'], tools: ['kist', 'kisten', 'gereedschap'], arms: ['kist', 'kisten', 'wapens'] };
const holdOf = b => b.load === 'food' ? b.k === 'visser' ? ['mand', 'manden', 'vis'] : HOLD_FOOD[b.r] : HOLD_OF[b.load] || (typeof waarIn === 'function' && waarIn(b)) || ['kist', 'kisten', 'spullen'];
const holdN = (b, n) => { const h = holdOf(b); n = Math.round(n); return `${fmt(n)} ${n === 1 ? h[0] : h[1]} ${h[2]}`; };
/* what the ship is doing now, in one line */
function boatLine(b) {
  const h = S.tById.get(b.home), o = S.tById.get(b.to), home = h ? h.name : 'huis', there = o ? o.name : 'een verre kust', what = b.load && b.amt >= 1 ? holdOf(b)[2] : '';
  switch (b.st) {
    case 'bouw': return 'Wordt nog gebouwd';
    case 'ligt': return b.dry ? 'Ligt op het strand tot het ijs breekt' : 'Ligt aan de steiger';
    case 'laadt': return what && b.k !== 'visser' ? `Laadt ${what} voor ${there}` : 'Maakt zich klaar om uit te varen';
    case 'vist': return 'De netten zijn uit';
    case 'lost': return what ? `Lost ${what} in ${b.back ? home : there}` : `Ligt voor anker bij ${b.back ? home : there}`;
  }
  if (b.k === 'visser') return b.back ? what ? `Vaart met ${what} naar ${home}` : `Vaart terug naar ${home}` : 'Vaart uit om te vissen';
  if (b.k === 'verkenner') return b.back ? `Keert terug naar ${home}` : 'Zoekt onbekend land'; if (b.k === 'kolonist') return `Brengt ${b.crew.length} mensen naar nieuw land`;
  if (b.k === 'oorlog') return b.back ? `Keert terug naar ${home}` : `Vaart ten strijde naar ${there}`; if (b.k === 'rover') return b.back ? 'Keert terug met de buit' : 'Is op zoek naar buit';
  return b.back ? what ? `Vaart met ${what} terug naar ${home}` : `Vaart leeg terug naar ${home}` : what ? `Vaart met ${what} naar ${there}` : `Vaart naar ${there}`;
}
const shipKind = b => b.k === 'oorlog' && typeof WARSHIP !== 'undefined' ? WARSHIP[b.r].n : SHIPK[b.k].n;
/* everything the interface needs for the card of a ship, in short Dutch */
function boatCard(b) {
  const t = S.tById.get(b.home), c = S.pById.get(b.cap), fish = b.k === 'visser', facts = []; if (c) facts.push([fish ? 'Schipper' : 'Kapitein', fullName(c)]);
  facts.push(['Gebouwd', `jaar ${yearOf(b.made)}`], ['Reizen', fmt(b.trips || 0)]); if (b.got >= 1) facts.push(fish ? ['Gevangen', `${fmt(b.got)} manden vis`] : ['Vervoerd', `${fmt(b.got)} ladingen`]);
  return { title: b.n, sub: `${shipKind(b)}${t ? ' uit ' + t.name : ''}`, line: boatLine(b), people: b.crew.filter(id => S.pById.has(id)), home: t ? t.id : 0, cargo: b.load && b.amt >= 1 ? holdN(b, b.amt) : 'geen lading', facts };
}

/* ------------------------------------------------------------------ the water: harbours and the ways between them
   Nobody ever searches a route while sailing. A harbour looks once over the water around it (seaFlood) and remembers from that the ways to the harbours within reach and to its
   fishing grounds, each as a handful of points. They stay good until the coast changes (SEAV); after that a way is looked at again when a ship wants to use it, and only a harbour
   that finds a way broken looks over the water once more. Nothing here grows with the size of the map: only with the number of harbours and ships. */
let SEAV = 1;
{ const f = buildRegions; buildRegions = function () { f(); SEAV++; }; }
/* the sea, or a lake that is large enough to sail on. A bridge belongs to the land, but ships pass under it: whether a ship can be somewhere is shipWater(i) (20_world.js), never the region */
const bigSea = i => G.region[i] < 0 && G.waterSize[-G.region[i]] > 260, openSea = i => G.region[i] < 0 && G.waterSize[-G.region[i]] > 2600;
/* nobody plans a voyage longer than this many tiles of open water, so no harbour looks further */
const SEAFAR = 340, seaRange = t => 170 + 90 * t.era;
const SF = { n: 0, d: null, B: [], t: -1e9, y0: 0, y1: -1, lim: 0, runs: 0 };
/* fills SF.d with how far the water is from tile i0, as far as `far` tiles of open sea: 5 a tile, 7 slanted, and more close to the shore, so that ships keep off the rocks.
   Water that was not reached is 65535. Only the rows that the last look touched are wiped, so a look costs what it sees and not what the map measures */
function seaFlood(i0, far = SEAFAR) {
  const g = G, W = g.W, H = g.H, N = g.N, r = g.terr, lim = Math.min(65000, Math.round(far * 5)); if (SF.n !== N) { SF.n = N; SF.d = new Uint16Array(N).fill(65535); SF.y1 = -1; }
  const d = SF.d, B = SF.B; if (SF.y1 >= SF.y0) d.fill(65535, SF.y0 * W, (SF.y1 + 1) * W); for (let k = 0; k < 16; k++) B[k] = []; SF.t = S.time; SF.runs++; SF.lim = lim; let y0 = (i0 / W) | 0, y1 = y0; SF.y0 = y0; SF.y1 = y0 - 1;
  if (!shipWater(i0)) return; const wet = j => r[j] <= T.LAKE && r[j] !== T.RIVER; d[i0] = 0; B[0].push(i0);
  for (let c = 0, idle = 0; idle < 16 && c <= lim; c++) {
    const L = B[c & 15]; if (!L.length) { idle++; continue; } idle = 0;
    for (let z = 0; z < L.length; z++) {
      const i = L[z]; if (d[i] !== c) continue; const y = (i / W) | 0, x = i - y * W; if (x < 2 || y < 2 || x > W - 3 || y > H - 3) continue; if (y < y0) y0 = y; else if (y > y1) y1 = y;      /* the edge of the world is left alone */
      const e = wet(i + 1), w = wet(i - 1), s = wet(i + W), n = wet(i - W), se = wet(i + W + 1), sw = wet(i + W - 1), ne = wet(i - W + 1), nw = wet(i - W - 1), q = c + (e && w && s && n && se && sw && ne && nw ? 0 : 6), a = q + 5, b = q + 7;
      if (e && a < d[i + 1]) { d[i + 1] = a; B[a & 15].push(i + 1); } if (w && a < d[i - 1]) { d[i - 1] = a; B[a & 15].push(i - 1); } if (s && a < d[i + W]) { d[i + W] = a; B[a & 15].push(i + W); } if (n && a < d[i - W]) { d[i - W] = a; B[a & 15].push(i - W); }
      if (se && e && s && b < d[i + W + 1]) { d[i + W + 1] = b; B[b & 15].push(i + W + 1); } if (sw && w && s && b < d[i + W - 1]) { d[i + W - 1] = b; B[b & 15].push(i + W - 1); } if (ne && e && n && b < d[i - W + 1]) { d[i - W + 1] = b; B[b & 15].push(i - W + 1); } if (nw && w && n && b < d[i - W - 1]) { d[i - W - 1] = b; B[b & 15].push(i - W - 1); }
    } L.length = 0;
  }
  SF.y0 = Math.max(0, y0 - 1); SF.y1 = Math.min(H - 1, y1 + 1);
}
/* the tiles from the place of the last look to tile j, or null when it is out of reach */
function seaTrace(j) {
  const d = SF.d, W = G.W; if (d[j] > SF.lim) return null; const T1 = [j]; let i = j;
  for (let g = 0; d[i] > 0 && g < 6000; g++) { let b = -1, bd = d[i]; for (let k = 0; k < 8; k++) { const q = i + DIR8[k][0] + DIR8[k][1] * W; if (d[q] < bd && (k < 4 || d[i + DIR8[k][0]] !== 65535 && d[i + DIR8[k][1] * W] !== 65535)) { bd = d[q]; b = q; } } if (b < 0) return null; T1.push(b); i = b; }
  return d[i] === 0 ? T1.reverse() : null;
}
/* is there water all along this line, and w tiles to both sides of it? */
function seaClear(x0, y0, x1, y1, w) {
  const W = G.W, t = G.terr, dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.ceil(l * 2)), nx = l ? -dy / l * w : 0, ny = l ? dx / l * w : 0;
  for (let k = 0; k <= n; k++) { const x = x0 + dx * k / n, y = y0 + dy * k / n; let q = t[(y | 0) * W + (x | 0)]; if (q > T.LAKE || q === T.RIVER) return false; if (!w) continue; q = t[((y + ny) | 0) * W + ((x + nx) | 0)]; if (q > T.LAKE || q === T.RIVER) return false; q = t[((y - ny) | 0) * W + ((x - nx) | 0)]; if (q > T.LAKE || q === T.RIVER) return false; } return true;
}
/* a row of tiles becomes a few points with open water between them: [x, y, x, y, ...] */
function seaPull(T1) {
  const W = G.W, n = T1.length, X = k => T1[k] % W + 0.5, Y = k => ((T1[k] / W) | 0) + 0.5, P = [X(0), Y(0)]; let a = 0;
  while (a < n - 1) { let b = Math.min(a + 1, n - 1); for (let k = a + 4; b < n - 1; k += 5) { const q = Math.min(k, n - 1); if (!seaClear(X(a), Y(a), X(q), Y(q), 0.9)) break; b = q; } P.push(X(b), Y(b)); a = b; } return P;
}
function wayLen(P) { let l = 0; for (let k = 2; k < P.length; k += 2) l += dist(P[k - 2], P[k - 1], P[k], P[k + 1]); return l; }
function wayBack(P) { const o = []; for (let k = P.length - 2; k >= 0; k -= 2) o.push(P[k], P[k + 1]); return o; }
const wayOk = P => { for (let k = 2; k < P.length; k += 2) if (!seaClear(P[k - 2], P[k - 1], P[k], P[k + 1], 0.3)) return false; return true; };

/* ---- harbours: HB village id -> {id, b: building (0 = the village has none), port: 1 = a real harbour, 0 = the jetty of a fisherman's hut, ok: ships can use her, i: tile of water at the quay,
   qx, qy: tile on land in front of it, ax, ay, len: the jetty, berths: [[x, y], ...], ways: Map village id -> {p: points, l: tiles, v}, spots: [{x, y, p, l}], fl: has looked over the water,
   v, day: when she was last looked at}. Not saved: worked out again after loading. */
const HB = new Map(); let _hbS = null, _fq = [];
function seaFresh() { HB.clear(); _hbS = S; _fq = []; _bm = null; if (!S.boats) S.boats = []; for (const b of S.boats) b.v = 0; }
const seaBook = () => S.sea || (S.sea = { trips: 0, fish: 0, deals: 0, gone: 0 });
/* the harbour of a village, or null. Asked many times a second, looked at once a day and whenever the coast has changed */
function harbour(t) { if (_hbS !== S) seaFresh(); const h = HB.get(t.id); if (h && h.v === SEAV && h.day === DN && (!h.b || S.bById.has(h.b))) return h.ok ? h : null; return harbourLook(t, h); }
/* a town with a real quay (t.hv, js/43_haven.js): the water along it, and the tile of the quay where this ship lies */
const quayWater = (t, b) => typeof kadeWater === 'function' ? kadeWater(t, b) : 0, shipSide = (h, b) => typeof kadeBij === 'function' && kadeBij(h, b.x, b.y) || [h.qx, h.qy];
function harbourLook(t, h) {
  const b = doneB(t, 'port') || doneB(t, 'fish'), W = G.W, i0 = b ? quayWater(t, b) || nearestTile(b.x + 0.5, b.y + 0.5, 5, openSea) : -1, i = !b || i0 >= 0 ? i0 : nearestTile(b.x + 0.5, b.y + 0.5, 5, bigSea);
  if (!h || h.b !== (b ? b.id : 0) || h.i !== i) { if (h && h.ways.size) for (const o of HB.values()) o.ways.delete(t.id); h = { id: t.id, b: b ? b.id : 0, port: b && b.type === 'port' ? 1 : 0, ok: false, v: 0, day: 0, i, qx: 0, qy: 0, ax: 0, ay: 0, len: 0, berths: null, bv: 0, ways: new Map(), spots: [], sv: SEAV, fl: 0 }; HB.set(t.id, h); }
  h.v = SEAV; h.day = DN; h.bv = 0; h.ok = false; if (i < 0) return null; { const ws = G.waterSize[-G.region[i]] || 0; if (h.ws && ws > h.ws * 1.02 + 40) h.fl = 0; h.ws = ws; }      /* the water has grown: two seas were joined, so there may be new ways */
  /* the jetty runs the way the village draws it (yardOf in 67_village.js) */
  const x = i % W, y = (i / W) | 0, dx = x - b.x - 0.5, dy = y - b.y - 0.5, reg = G.region[t.y * W + t.x]; h.ax = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0; h.ay = h.ax ? 0 : Math.sign(dy) || 1; h.len = 0; while (h.len < (h.port ? 3 : 2) && G.region[(y + h.ay * h.len) * W + x + h.ax * h.len] < 0) h.len++;
  { const open = (k, d) => { const q = (y + h.ay * k + (h.ax ? d : 0)) * W + x + h.ax * k + (h.ay ? d : 0); return shipWater(q) && G.road[q] !== 3; }; if (quayWater(t, b) || h.len < 2 || !(open(0, 1) || open(0, -1)) || !open(1, 1) || !open(1, -1)) h.len = 0; }      /* in a narrow inlet the village draws no jetty (67_village.js): then a rowing boat takes them */
  const q = nearestTile(x, y, 4, j => G.cost[j] > 0 && G.region[j] === reg && !G.bld[j] && G.terr[j] !== T.RIVER); if (q < 0) return null; h.qx = q % W; h.qy = (q / W) | 0; h.ok = true; askFlood(h); return h;
}
function askFlood(h) { if (!h.fl && !_fq.includes(h.id)) _fq.push(h.id); }
/* somebody has finished a canal or a harbour basin at (x, y): the harbours around look over the water again and find the new way */
function seaNews(x, y) { if (_hbS !== S) return; for (const h of HB.values()) if (h.ok && Math.abs(h.i % G.W - x) < SEAFAR && Math.abs(((h.i / G.W) | 0) - y) < SEAFAR) { h.fl = 0; askFlood(h); } }
/* where ships lie: beside the jetty and in the water in front of it, with so much room that no sail hides the next ship, and never round a corner: from the quay to every place there is open water */
function berthsOf(h) {
  const W = G.W, X = h.i % W, Y = (h.i / W) | 0, r = G.region, reg = r[h.i], o = [], n = RING.upto(13);
  for (let k = 0; k < n && o.length < 9; k++) { const x = X + RING.dx[k], y = Y + RING.dy[k]; if (x < 3 || y < 3 || x > W - 4 || y > G.H - 4) continue; const i = y * W + x; if (r[i] !== reg || r[i - 1] !== reg || r[i + 1] !== reg) continue; const a = (x - X) * h.ax + (y - Y) * h.ay, s = Math.abs((x - X) * h.ay + (y - Y) * h.ax); if (a > -1 && a < h.len + 0.4 && s < (h.ax ? 0.9 : 1.7)) continue; if (!o.some(q => Math.abs(q[0] - x - 0.5) < 2.9 && Math.abs(q[1] - y - 0.6) < (h.port ? 2.7 : 1.3)) && seaClear(X + 0.5, Y + 0.5, x + 0.5, y + 0.6, 0.3)) o.push([x + 0.5, y + 0.6]); }
  if (!o.length) o.push([X + 0.5, Y + 0.6]); return o;
}
const berths = h => { if (h.bv !== SEAV || !h.berths) { h.bv = SEAV; h.berths = berthsOf(h); } return h.berths; };
/* a free place for ship b; when it is busy she drops anchor beside the last one */
function berthFor(h, b) {
  const L = berths(h), X = h.i % G.W, Y = (h.i / G.W) | 0, C = []; for (const c of S.boats) if (c !== b && !c.dry && (Math.abs(c.x - X) < 18 && Math.abs(c.y - Y) < 18 || c.bx && Math.abs(c.bx - X) < 18 && Math.abs(c.by - Y) < 18)) C.push(c);
  const q = L.find(e => !C.some(c => Math.abs(c.x - e[0]) < 2 && Math.abs(c.y - e[1]) < 0.7 && !c.go || c.bx && Math.abs(c.bx - e[0]) < 0.1 && Math.abs(c.by - e[1]) < 0.1)) || L[b.id % L.length]; b.bx = q[0]; b.by = q[1]; return q;
}
/* the way from harbour h to the harbour of village id, or null. After the coast has changed it is looked at before it is used; a broken way makes the harbour look over the water again */
function wayTo(h, id) {
  const w = h.ways.get(id); if (!w) return null; if (w.v === SEAV) return w; if (wayOk(w.p)) { w.v = SEAV; return w; }
  h.ways.delete(id); const o = HB.get(id); if (o) o.ways.delete(h.id); h.fl = 0; askFlood(h); return null;
}
/* somebody in this realm is waiting for a ship: to look for new land, or to sail to a colony (38_ontdek.js, 38_kolonie.js) */
function wantsShip(t) { const R = S.rById.get(t.realm); return !!R && R.wantS === t.id; }
/* one harbour looks over the water: the ways to all others within reach (which learn the way back from it) and the places where it is good to fish */
function harbourFlood(h) {
  const big = bigWorld(); seaFlood(h.i, big ? GATE : SEAFAR); h.fl = 1; h.sv = SEAV; const W = G.W, X = h.i % W, Y = (h.i / W) | 0;
  for (const o of HB.values()) { if (o === h) continue; if (!S.tById.has(o.id)) { HB.delete(o.id); h.ways.delete(o.id); continue; } if (!o.ok) continue; const T1 = seaTrace(o.i); o.seen = T1 ? h.id : 0; if (!T1) { const w = h.ways.get(o.id); if (w && (w.far || big && wayOk(w.p))) continue; h.ways.delete(o.id); o.ways.delete(h.id); continue; } const p = seaPull(T1), l = Math.round(wayLen(p)); h.ways.set(o.id, { p, l, v: SEAV }); o.ways.set(h.id, { p: wayBack(p), l, v: SEAV }); }
  h.spots = []; for (let k = 0; k < 70 && h.spots.length < 9; k++) {
    const a = k * 2.4, r = 8 + k * 0.55, x = Math.round(X + Math.cos(a) * r), y = Math.round(Y + Math.sin(a) * r); if (x < 5 || y < 5 || x > W - 6 || y > G.H - 6) continue; const j = y * W + x; if (SF.d[j] > r * 9 + 40 || !seaClear(x - 1.5, y + 0.5, x + 2.5, y + 0.5, 1.4) || h.spots.some(s => dist2(s.x, s.y, x, y) < 40)) continue;
    const T1 = seaTrace(j); if (!T1) continue; const p = seaPull(T1); h.spots.push({ x: x + 0.5, y: y + 0.5, p, l: wayLen(p) });
  }
  if (big) { ozLook(); seaDoors(h); _ozq.push(h.id); }      /* the rest over the open sea (37_verzee.js) */
}

/* ------------------------------------------------------------------ ships and the people on board
   On board somebody has p.trip = {k: 'zee', boat, on: 0 walks over the jetty to the ship, 1 on board, 2 walks ashore, w: points on the jetty}, and p.inside = the ship: so nobody else in the
   simulation can call, marry off, send away or attack a sailor. The ship itself is the boss over its crew: whatever happens to these fields, crewCare puts them right. */
let _bm = null, _bh = null, _bn = -1; const NOBOATS = [];
function boatIndex() { _bm = new Map(); _bh = new Map(); _bn = S.boats.length; for (const b of S.boats) { _bm.set(b.id, b); const a = _bh.get(b.home); if (a) a.push(b); else _bh.set(b.home, [b]); } }
function boatOf(id) { if (_hbS !== S) seaFresh(); if (!_bm || _bn !== S.boats.length) boatIndex(); return _bm.get(id) || null; }
/* the ships of one village */
function fleet(id) { if (_hbS !== S) seaFresh(); if (!_bm || _bn !== S.boats.length) boatIndex(); return _bh.get(id) || NOBOATS; }
function newBoat(t, k, h) {
  const b = { id: S.nid++, k, n: shipName(t.race, k), r: t.race, realm: t.realm, home: t.id, x: 0, y: 0, dir: chance(0.5) ? 1 : -1, go: 0, dry: 0, hid: 1, st: 'bouw', t: 0, t0: 0, rest: 0, crew: [], pier: [], want: 0, cap: 0, load: '', amt: 0, to: 0, back: 0, bx: 0, by: 0, path: null, pi: 0, way: null, era: t.era, q: 1, ret: 0, day: 0, made: S.time, end: 0, trips: 0, got: 0, care: 0, v: SEAV };
  const e = berthFor(h, b); b.x = e[0]; b.y = e[1]; b.end = S.time + YEAR * (18 + rnd() * 16); S.boats.push(b); _bm = null; return b;
}
/* the ship is gone; whoever was on board is put on land first */
function dropBoat(b) { b.gone = 1; for (const id of b.crew.concat(b.pier)) { const p = S.pById.get(id); if (p && p.trip && p.trip.boat === b.id) washAshore(p); } const i = S.boats.indexOf(b); if (i >= 0) S.boats.splice(i, 1); _bm = null; }
/* from the water to the nearest dry land, free to go */
function washAshore(p) { const j = nearestTile(p.x, p.y, 30, q => G.cost[q] > 0 && G.cost[q] < 20 && G.region[q] > 0 && G.regionSize[G.region[q]] > 60); if (j >= 0) { p.x = j % G.W + 0.5; p.y = ((j / G.W) | 0) + 0.5; } setFree(p); }
function setFree(p) { p.trip = null; p.path = null; p.nap = null; p.g = ''; p.inside = 0; p.pack = 0; p.fails = 0; act(p, A.IDLE, 0.1 + rnd() * 0.4); if (p.town && !S.tById.has(p.town)) { p.town = 0; p.home = 0; p.job = 'nomad'; p.sched = null; } }
const voyage = (p, b, on) => { p.trip = { k: 'zee', boat: b.id, on, from: b.home, to: b.to || b.home, back: 0, n: 1, until: S.time + DAY * 60, w: null }; };
/* the point on the jetty closest to a ship */
const plank = (h, x, y) => { const k = typeof kadeBij === 'function' && kadeBij(h, x, y); if (k) return [k[0] + 0.5, k[1] + 0.5]; if (!h.len) return [h.qx + 0.5, h.qy + 0.5]; const X = h.i % G.W + 0.5, Y = ((h.i / G.W) | 0) + 0.5, a = clamp((x - X) * h.ax + (y - Y) * h.ay, 0, Math.max(0, h.len - 1)); return [X + h.ax * a, Y + h.ay * a]; };
/* somebody who came to the quay goes on board, and the other way round */
function climb(p, b, h) { dropGoal(p); p.nap = null; p.oth = 0; p.inside = 0; voyage(p, b, 0); const q = plank(h, b.x, b.y); p.trip.w = q.concat(b.x, b.y); p.trip.row = dist2(q[0], q[1], b.x, b.y) > 2.6 ? 1 : 0; p.g = 'zeeop'; b.pier.push(p.id); }
function goAshore(p, b, h) { const i = b.crew.indexOf(p.id); if (i >= 0) b.crew.splice(i, 1); if (!h) { washAshore(p); return; } voyage(p, b, 2); p.x = b.x; p.y = b.y; const q = plank(h, b.x, b.y); p.trip.w = q.concat(shipSide(h, b).map(v => v + 0.5)); p.trip.row = dist2(q[0], q[1], b.x, b.y) > 2.6 ? 1 : 0; p.inside = p.trip.row ? b.id : 0; p.g = 'zeeaf'; if (!b.pier.includes(p.id)) b.pier.push(p.id); }
const PLANKS = [0];       /* p.path of somebody on the jetty: not a way, only so that the legs move */
/* the hand of the god takes somebody off a ship: from now on he belongs to neither the ship nor the army that sails with her */
function liftedOff(p, b) {
  p.trip = null; p.inside = 0; if (!b) return; for (const L of [b.crew, b.pier]) { const i = L.indexOf(p.id); if (i >= 0) L.splice(i, 1); } if (b.cap === p.id) b.cap = b.crew[0] || 0; const a = p.army && p.army === b.vl && S.aById.get(p.army); if (a && typeof leaveArmy === 'function') leaveArmy(a, p);
}
function seaman(p, dt) {
  const k = p.trip, b = boatOf(k.boat); if (p.held) return liftedOff(p, b); if (!b) return washAshore(p); if (k.on === 1) { if (!b.crew.includes(p.id)) b.crew.push(p.id); return; }
  if (S.time - p.satT > 7 && !needs(p)) return; const w = k.w || []; let d = 2.7 * RACES[p.race].speed * dt; p.inside = k.row && w.length === (k.on === 2 ? 4 : 2) ? b.id : 0; p.path = PLANKS; p.pi = 0; p.act = A.WALK;
  while (d > 0 && w.length) { const dx = w[0] - p.x, dy = w[1] - p.y, l = Math.sqrt(dx * dx + dy * dy); if (dx > 0.05) p.dir = 1; else if (dx < -0.05) p.dir = -1; if (l <= d) { p.x = w[0]; p.y = w[1]; p.ph += l; d -= l; w.splice(0, 2); } else { p.x += dx / l * d; p.y += dy / l * d; p.ph += d; d = 0; } }
  if (w.length) return; const i = b.pier.indexOf(p.id); if (i >= 0) b.pier.splice(i, 1); if (k.on === 2) return setFree(p); k.on = 1; k.w = null; p.path = null; b.crew.push(p.id); p.inside = b.id; if (!p.hist.some(q => /^voer voor het eerst uit/.test(q.text))) life(p, `voer voor het eerst uit, op ${inZin(b.n)}`); granted(p, 'zee', `zag vanaf ${inZin(b.n)} de open zee`);
}
{ const f = stepPerson; stepPerson = function (p, dt) { if (p.trip && p.trip.boat) seaman(p, dt); else if (p.trip && p.trip.k === 'zwem') swimStep(p, dt); else f(p, dt); }; }
/* what the people on board say they are doing */
Object.assign(DOING, { sail: ['loopt naar de haven', 'gaat aan boord'], zeeop: ['gaat aan boord', 'gaat aan boord'], zeeaf: ['gaat van boord', 'gaat van boord'], zeeuit: ['loopt over de steiger', 'vaart uit om te vissen'], zeevis: ['loopt over de steiger', 'vist op open zee'], zeereis: ['loopt over de steiger', 'vaart naar {o}'], zeehuis: ['loopt over de steiger', 'vaart terug naar huis'], zeelaad: ['loopt over de steiger', 'maakt het schip klaar'], zeelos: ['loopt over de steiger', 'laadt het schip uit'], zeestrijd: ['klimt aan boord', 'vaart ten strijde'] });
const seaDoing = b => b.vl ? 'zeestrijd' : b.st === 'land' ? 'zeeland' : b.st === 'vist' ? 'zeevis' : b.st === 'lost' ? 'zeelos' : b.st === 'laadt' ? 'zeelaad' : b.back ? 'zeehuis' : b.k === 'visser' ? 'zeeuit' : b.k === 'verkenner' || b.k === 'kolonist' && !b.back ? b.k === 'verkenner' ? 'zeezoek' : 'zeekol' : 'zeereis';
/* now and then the ship looks after its people: food, illness, a new day; and puts right whatever others changed */
function crewCare(b) {
  for (const id of b.pier.slice()) { const p = S.pById.get(id); if (!p || !p.trip || p.trip.boat !== b.id) b.pier.splice(b.pier.indexOf(id), 1); }
  const g = seaDoing(b); for (const id of b.crew.slice()) {
    const p = S.pById.get(id), out = () => { const i = b.crew.indexOf(id); if (i >= 0) b.crew.splice(i, 1); }; if (!p || p.dead) { out(); continue; } if (p.held) { liftedOff(p, b); continue; } if (!p.trip || p.trip.boat !== b.id) voyage(p, b, 1); p.trip.on = 1; p.trip.to = b.to || b.home; p.trip.until = S.time + DAY * 60;
    if (p.sat < 45 && b.k === 'visser' && b.amt >= 1) { b.amt -= 0.34; p.sat = Math.min(100, p.sat + 40); } if (p.army || b.vl || b.k === 'rover') p.sat = Math.max(p.sat, 40); if (!needs(p)) { out(); continue; } if (p.day !== DN) { p.day = DN; dailyPerson(p); if (p.dead) { out(); continue; } } p.inside = b.id; p.path = null; p.nap = null; p.g = g; p.act = b.st === 'vist' ? A.FISH : A.SAIL; p.t = 9;
  }
}
/* bread for the journey, out of the stock of the village */
function provisions(b, t, days) { for (const id of b.crew) { const p = S.pById.get(id); if (!p) continue; const n = Math.min(1 + Math.ceil(days * 2), Math.floor(t.food / 0.34)); t.food -= n * 0.34; p.pack = Math.max(p.pack || 0, n); } }

/* ---- under way ---- */
const SHIPV = [4.3, 4.8, 3.9, 4.7, 3.7];       /* tiles a second */
/* set course along the points P, and end at the berth e. A berth in a second basin has e[2]: the points that lead to it from the water at the quay (b.via = those of the berth where she lies). False when the last stretch to the berth is not open water: then she first looks around */
function course(b, P, e) {
  const Q = b.via ? wayBack(b.via).concat(P) : P.slice(), via = e && e[2] || null; if (via) Q.push(...via); b.via = via; let a = 0; while (a + 2 < Q.length && seaClear(b.x, b.y, Q[a + 2], Q[a + 3], 0.6)) a += 2; Q.splice(0, a);
  if (e) { while (Q.length > 2 && seaClear(Q[Q.length - 4], Q[Q.length - 3], e[0], e[1], 0.6)) Q.length -= 2; if (Q.length === 2 && seaClear(b.x, b.y, e[0], e[1], 0.4)) Q.length = 0; else if (Q.length && !seaClear(Q[Q.length - 2], Q[Q.length - 1], e[0], e[1], 0.2)) { b.st = 'zoekt'; b.go = 0; b.path = null; return false; } Q.push(e[0], e[1]); }
  for (let k = 0; k < Q.length; k++) Q[k] = Math.round(Q[k] * 100) / 100; b.path = Q; b.pi = 0; b.st = 'vaart'; b.go = 1; return true;
}
/* true when she has arrived */
function boatMove(b, dt) {
  const P = b.path, n = P ? P.length : 0; if (!n) return true; const ex = P[n - 2], ey = P[n - 1], near1 = Math.min(1, 0.4 + 0.22 * dist(b.x, b.y, ex, ey)); let d = SHIPV[b.r] * (b.k === 'visser' ? 0.86 : 1) * (S.weather.k === 'storm' ? 0.75 : 1) * near1 * dt;
  while (d > 0 && b.pi < n) { const dx = P[b.pi] - b.x, dy = P[b.pi + 1] - b.y, l = Math.sqrt(dx * dx + dy * dy); if (Math.abs(dx) > 0.2 * l && Math.abs(dx) > 0.05) b.dir = dx > 0 ? 1 : -1; if (l <= d) { b.x = P[b.pi]; b.y = P[b.pi + 1]; d -= l; b.pi += 2; } else { b.x += dx / l * d; b.y += dy / l * d; d = 0; } } return b.pi >= n;
}
const homeTown = b => S.tById.get(b.home) || null, homePort = b => { const t = homeTown(b); return t ? harbour(t) : null; };
/* back to the own harbour along the way she came */
function sailHome(b) { b.back = 1; const h = homePort(b); if (h && b.way) { const P = wayBack(b.way); if (wayOk(P) && (b.via || seaClear(b.x, b.y, P[0], P[1], 0.3))) return course(b, P, berthFor(h, b)); } b.st = 'zoekt'; b.go = 0; }
/* the known way is blocked or her harbour is gone: look over the water from here. First where she was going, then home, then any harbour that lets her in, and else the nearest beach */
function lookAround(b) {
  if (S.time - SF.t < 0.9 && S.time >= SF.t) return; const W = G.W, i = (b.y | 0) * W + (b.x | 0); if (!shipWater(i)) return aground(b); seaFlood(i, SEAFAR * 1.5);
  const go1 = (h, back) => { let T1 = h && h.ok && seaTrace(h.i); if (h && h.ok && !T1) { const w = farWay(i, h.i); if (!w) { seaFlood(i, SEAFAR * 1.5); return false; } b.way = null; b.back = back; course(b, w.p, berthFor(h, b)); return true; } if (!T1) return false; b.way = null; b.back = back; course(b, seaPull(T1), berthFor(h, b)); return true; }, to = !b.back && b.k !== 'visser' && S.tById.get(b.to), h0 = homePort(b);
  if (to && go1(harbour(to), 0)) return; if (h0 && go1(h0, 1)) return; let m = null, md = SF.lim + 1; for (const t of S.towns) { if (t.siege || t.realm !== b.realm && atWar(t.realm, b.realm)) continue; const h = harbour(t); if (h && SF.d[h.i] < md) { md = SF.d[h.i]; m = t; } } if (m && go1(HB.get(m.id), 1)) { if (!homeTown(b)) { b.home = m.id; _bm = null; } b.to = m.id; b.alt = m.id; return; }
  let j = -1, jd = 65534; for (let q = Math.max(W, SF.y0 * W), q1 = Math.min(G.N - W, (SF.y1 + 1) * W); q < q1; q++) if (SF.d[q] < jd && (G.cost[q + 1] || G.cost[q - 1] || G.cost[q + W] || G.cost[q - W])) { jd = SF.d[q]; j = q; } if (j < 0) return aground(b); const T1 = seaTrace(j); if (!T1) return aground(b); b.back = 1; b.way = null; b.alt = -1; course(b, seaPull(T1), null);
}
/* no water left under the keel: the crew steps off and the ship stays behind as firewood */
function aground(b) { seaBook().gone++; dropBoat(b); }
/* the coast has changed: is she still afloat, and is her way still open? */
function coastCheck(b) {
  b.v = SEAV; if (b.dry || b.st === 'bouw') return; const W = G.W, i = (b.y | 0) * W + (b.x | 0); if (!shipWater(i)) { const j = nearestTile(b.x, b.y, 30, bigSea); if (j < 0) return aground(b); b.x = j % W + 0.5; b.y = ((j / W) | 0) + 0.5; if (!b.go) b.bx = b.by = 0; }
  if (b.st === 'vaart' && b.path) { let x = b.x, y = b.y, ok = true; for (let k = b.pi; k < b.path.length && ok; k += 2) { ok = seaClear(x, y, b.path[k], b.path[k + 1], 0.3); x = b.path[k]; y = b.path[k + 1]; } if (!ok) { b.st = 'zoekt'; b.go = 0; } }
}

/* ---- what a ship does from moment to moment ---- */
function boatStep(b, dt) {
  if (b.v !== SEAV) { coastCheck(b); if (!S.boats.includes(b)) return; }
  switch (b.st) {
    case 'bouw': if (S.time >= b.t) launch(b); return;
    case 'ligt': if (S.time >= b.t) { b.t = S.time + 3; moored(b); } if (!b.crew.length) return; break;
    case 'laadt': boarding(b); break;
    case 'zoekt': lookAround(b); break;
    case 'vaart': if (boatMove(b, dt)) arrived(b); break;
    case 'vist': fishing(b, dt); break;
    case 'lost': if (S.time >= b.t) unloaded(b); break;
  }
  crewAlong(b);
}
/* the people on board move along with the ship, and she looks after them */
function crewAlong(b) {
  if (b.gone) return; for (const id of b.crew) { const p = S.pById.get(id); if (p && !p.held) { if (!p.trip || p.trip.boat !== b.id) voyage(p, b, 1);      /* married, crowned or sent to another village while at sea: he sails on all the same */ p.x = b.x; p.y = b.y; p.inside = b.id; } } if (S.time >= b.care) { b.care = S.time + 2.4; crewCare(b); if (!b.crew.length && !b.pier.length && (b.st === 'vaart' || b.st === 'vist' || b.st === 'zoekt')) ghost(b); }
}
/* everybody on board has died: the ship is found empty */
function ghost(b) { const t = homeTown(b); addLog('schip', `${opZin(b.n)}${t ? ' uit ' + t.name : ''} drijft leeg op zee. Van de bemanning is geen spoor`, b.x, b.y, 2); seaBook().gone++; dropBoat(b); }
/* ready to be used: she lies at the jetty for the first time */
function launch(b) {
  const t = homeTown(b), h = t && harbour(t); if (!h) return dropBoat(b); b.hid = 0; b.st = 'ligt'; b.t = S.time + 2; b.made = S.time; const e = berthFor(h, b); b.x = e[0]; b.y = e[1]; b.via = e[2] || null; const w = t.people.filter(p => isAdult(p) && !p.trip && !p.army && (p.job === 'bouw' || p.job === 'vis' || p.job === 'hout'))[0]; if (w) life(w, `bouwde mee aan ${b.k === 'visser' ? 'een vissersboot' : 'een schip'}: ${inZin(b.n)}`); fx('splash', b.x, b.y);
  if (b.k === 'oorlog' && typeof warLaunch === 'function') return warLaunch(b, t); if (b.k === 'visser') { if (first('boot' + t.id)) addLog('schip', `${t.name} heeft een vissersboot. Ze heet ${b.n}`, b.x, b.y, 1); } else if (first('schip' + t.realm)) { const R = realmOf2(t); addLog('schip', `${R && !R.mini ? RN(R) : t.name} heeft een eigen schip. Het heet ${b.n}`, b.x, b.y, 2); }
}
/* does anybody put to sea now? Not in a storm, and never in the Long Night */
const seaSafe = () => S.weather.k !== 'storm' && ageNow() !== 'nacht';
/* a place on the beach for a ship: firm ground, no house, road or tree in her way, not at the foot of the jetty, and not against another ship */
function beachFor(h, b) {
  const W = G.W, free = i => G.cost[i] > 0 && G.cost[i] < 8 && !G.bld[i] && !G.road[i] && !G.str[i] && !isTree(G.feat[i]) && G.terr[i] !== T.RIVER, alone = (x, y) => !S.boats.some(c => c !== b && c.dry && Math.abs(c.x - x - 0.5) < 2.8 && Math.abs(c.y - y - 0.8) < 1.5), shore = (x, y) => nearestTile(x, y, 2, shipWater) >= 0;
  const j = nearestTile(h.qx, h.qy, 12, (i, x, y) => free(i) && free(i - 1) && free(i + 1) && free(i - W) && !G.bld[i - W - 1] && !G.bld[i - W + 1] && !G.bld[i - 2 * W] && (Math.abs(x - h.qx) > 2 || Math.abs(y - h.qy) > 2) && alone(x, y) && shore(x, y)); return j >= 0 ? j : nearestTile(h.qx, h.qy, 14, (i, x, y) => free(i) && alone(x, y) && shore(x, y));
}
/* lying at the jetty: when the water freezes she is pulled up on the beach, when the ice breaks she goes back; an old ship is broken up */
function moored(b) {
  const h = homePort(b); if (!homeTown(b)) return dropBoat(b); if (!h) { if (S.time > b.made + DAY) dropBoat(b); return; } if (S.time > b.end && !b.crew.length && !b.pier.length) { const t = homeTown(b); give(t, 'wood', b.k === 'visser' ? 3 : 9); return dropBoat(b); }
  const ice = iceAt(h.i); if (ice && !b.dry) { const j = beachFor(h, b); if (j >= 0) { b.dry = 1; b.x = j % G.W + 0.5; b.y = ((j / G.W) | 0) + 0.8; b.bx = b.by = 0; } }
  else if (!ice && (b.dry || !b.bx || !berths(h).some(q => Math.abs(q[0] - b.x) < 0.1 && Math.abs(q[1] - b.y) < 0.1))) { b.dry = 0; const e = berthFor(h, b); b.x = e[0]; b.y = e[1]; b.via = e[2] || null; }
}
/* the crew comes on board; she leaves when everybody is there, or without whoever is too late */
function boarding(b) {
  const n = b.crew.length, w = b.pier.length, h = homePort(b), t = homeTown(b); if (!h || !t) return dropBoat(b); const late = S.time > b.t, off = !seaSafe() || t.siege || S.time < t.alarm;
  if (!off && !late && (w || n < b.want || b.k === 'visser' && n < 2 && S.time < b.t0 + HOUR * 1.6)) return; if (w) { for (const id of b.pier.slice()) { const p = S.pById.get(id); if (p && p.trip && p.trip.on === 0) { const wet = p.trip.w && p.trip.w.length <= 2; p.trip.on = 2; const e = shipSide(h, b).map(v => v + 0.5); p.trip.w = wet ? plank(h, b.x, b.y).concat(e) : e; p.g = 'zeeaf'; } } }
  if (!off && n && setSail(b, t, h)) return; for (const id of b.crew.slice()) { const p = S.pById.get(id); if (p) goAshore(p, b, h); } b.crew.length = 0; b.st = 'ligt'; b.want = 0; b.load = ''; b.amt = 0; b.to = 0; b.rest = S.time + HOUR * 3; b.t = S.time + 1; asMerchant(b);
}
function setSail(b, t, h) {
  if (!b.via && !seaClear(b.x, b.y, h.i % G.W + 0.5, ((h.i / G.W) | 0) + 0.5, 0.2)) { b.bx = b.by = 0; return false; } /* the coast changed while she was loading: first another berth */ if (!S.pById.has(b.cap) || !b.crew.includes(b.cap)) b.cap = b.crew[0]; b.back = 0; b.alt = 0; let ok = false; if (b.k === 'visser') ok = toGrounds(b, t, h); else if (b.k === 'koopman') ok = toMarket(b, t, h); else if (b.k === 'verkenner') ok = toUnknown(b, t, h); else if (b.k === 'kolonist') ok = toColony(b, t, h); if (!ok) return false; b.trips++; b.want = 0; b.bx = b.by = 0; seaBook().trips++; crewCare(b); return true;
}
function arrived(b) {
  b.go = 0; b.path = null; if (b.alt === -1) return aground(b); if (b.k === 'visser' && !b.back) { b.st = 'vist'; return; } if (b.k === 'verkenner' && !b.back) return landfall(b); if (b.k === 'kolonist' && !b.back) return comeAshore(b); b.st = 'lost'; b.t = S.time + (b.k === 'visser' ? 1.2 : 6 + rnd() * 3); if (!b.back && b.k === 'koopman') { const o = S.tById.get(b.to), t = homeTown(b); if (o && t) tradeAtQuay(b, t, o); }
}
/* the hold is empty: ashore at home, or back again from a strange harbour */
function unloaded(b) {
  if (!b.back) return sailHome(b); const t = S.tById.get(b.alt) || homeTown(b), h = t && harbour(t); if (!t || !h) return aground(b);
  if (b.k === 'verkenner') homeAgain(b, homeTown(b) || t); else if (b.k === 'kolonist') asMerchant(b); let n = b.amt; const carry = b.crew.slice(); for (const id of carry) { const p = S.pById.get(id); if (!p) continue; if (n >= 1 && b.load) { const c = Math.min(9, Math.ceil(n / Math.max(1, carry.length))); p.ck = b.load; p.cn = Math.min(c, n); n -= p.cn; } learnBy(p, 0.006); p.mood = Math.min(100, p.mood + (has(p, 'zwerf') || has(p, 'dromer') ? 3 : 1)); goAshore(p, b, h); } if (n > 0 && b.load) give(t, b.load, n);
  if (b.k === 'visser') { b.got += Math.round(b.amt); seaBook().fish += b.amt; } b.crew.length = 0; b.load = ''; b.amt = 0; b.to = 0; b.back = 0; b.way = null; b.alt = 0; b.st = 'ligt'; b.t = S.time + 2; b.rest = S.time + HOUR * (b.k === 'visser' ? 6 : 6 + rnd() * 11); if (b.home !== t.id && !homeTown(b)) { b.home = t.id; _bm = null; }
}

/* ------------------------------------------------------------------ fishing: out in the morning, home before supper */
function toBoat(p, t) {
  if (HN < 4 || HN > 10.6 || !seaSafe() || p.preg || p.sick || t.siege || seaShut(t) || S.time < t.alarm) return false; const h = harbour(t); if (!h || !h.spots.length) return false;
  let b = null; for (const q of fleet(t.id)) if (q.k === 'visser' && !q.dry && (q.st === 'ligt' && S.time > q.rest || q.st === 'laadt') && (q.st === 'ligt' ? 0 : q.want) < 2 && (!b || q.want > b.want)) b = q; if (!b || !go(p, ...shipSide(h, b), 'sail', b.id, 0, 3000)) return false;
  if (b.st === 'ligt') { b.st = 'laadt'; b.t0 = S.time; b.t = S.time + HOUR * 3.2; b.want = 0; } b.want++; return true;
}
GOALS.sail = { at(p) { const b = boatOf(p.gi), h = b && homePort(b); if (!h || b.st !== 'laadt' || b.crew.length + b.pier.length >= Math.max(b.want, 2)) return giveUp(p); climb(p, b, h); } };
{ const f = wFish; wFish = function (p, t) { return p.job === 'vis' && toBoat(p, t) || f(p, t); }; }
function toGrounds(b, t, h) {
  if (h.sv !== SEAV) { h.sv = SEAV; const n = h.spots.length; h.spots = h.spots.filter(q => wayOk(q.p)); if (h.spots.length < Math.min(3, n)) { h.fl = 0; askFlood(h); } }
  let s = null, bv = -1e9, sch = 0; for (const q of h.spots) { const f = nearest(q.x, q.y, 7, true, a => a.k === 'vis') ? 1 : 0, v = rnd() * 1.2 - q.l * 0.012 + f * 0.9; if (v > bv) { bv = v; s = q; sch = f; } } if (!s) return false;
  b.load = 'food'; b.amt = 0; b.q = 0.85 + rnd() * 0.3 + sch * 0.2; b.ret = 14.8 + rnd() * 1.4; b.day = DN; b.way = s.p.slice(); provisions(b, t, 0.5); const x = s.x + rrange(-0.8, 0.8), y = s.y + rrange(-0.8, 0.8); course(b, s.p, seaClear(s.x, s.y, x, y, 0.4) ? [x, y] : [s.x, s.y]); return true;
}
function fishing(b, dt) {
  let v = 0; for (const id of b.crew) { const p = S.pById.get(id); if (p) v += 0.85 + p.skill * 0.35; } b.amt += dt * v * 0.4 * b.q * (S.frost > 1 ? 0.7 : 1); const u = S.time * 0.35 + b.id; b.x += Math.cos(u) * 0.05 * dt; b.y += Math.sin(u) * 0.04 * dt; if (HN >= b.ret || DN !== b.day || b.amt > 30 || !seaSafe()) sailHome(b);
}

/* ------------------------------------------------------------------ trade between harbours: what one has too much of and the other lacks */
const HOLDS = [44, 32, 48, 36, 24], holdMax = b => Math.round(HOLDS[b.r] * (1 + 0.2 * (b.era || 0)) * (b.lijn ? 1.6 : 1));
/* a fleet of the enemy lies before the harbour (38_blokkade.js), or did so until a moment ago: nobody goes out */
const seaShut = t => S.time - (t.block || -1e9) < DAY;
/* may ships of village t call at village o? When it is besieged, only its own realm and its allies come, with bread */
function seaOpen(t, o) { if (seaShut(o) || o.people.length < 4) return false; if (o.realm === t.realm) return true; const A1 = realmOf2(t), B1 = realmOf2(o), L = A1 && B1 && relIf(t.realm, o.realm); if (o.siege && !(L && L.ally)) return false; return !!L && !!L.known && !L.war && !(L.raid > S.time) && !pol(A1, 'dicht') && !pol(B1, 'dicht') && L.v >= -36; }
/* what the village can miss of a good */
const spare = (t, k) => k === 'food' ? t.food - t.eat * (hardNow() ? winterLeft() : 2.6) : t[k] - (k === 'wood' ? (t.wantW || 30) * 0.8 : 7);
function cargoFor(t, o) {
  if (t.siege) return null; if (o.siege) return spare(t, 'food') < 9 ? null : ['food', 1.3];
  const ding = CULT[t.race].deal === 'ding', od = o.food / Math.max(1, o.eat); let k0 = '', bv = 0.06;
  for (const k in PRICE) { if (k === 'gold' || spare(t, k) < 9) continue; const v = (t[k] / t.cap - o[k] / o.cap) * (ding && (k === 'tools' || k === 'iron' || k === 'stone') ? 1.6 : 1) + (k === 'food' && od < 1.4 ? 0.5 : 0); if (v > bv) { bv = v; k0 = k; } } return k0 ? [k0, bv] : null;
}
/* the best market for the ship of village t today: {o, k} or null */
function bestMarket(t, h, b) {
  let r = null, bs = 0.05; const far = seaRange(t); for (const [id, w] of h.ways) { const o = S.tById.get(id); if (!o || o === t || w.l > far && !w.far && !(t.kol && t.kol.m === id || o.kol && o.kol.m === t.id) || !seaOpen(t, o)) continue; const c = cargoFor(t, o); if (!c) continue; const land = t.partners.find(q => q.id === id && !q.sea), L = o.realm !== t.realm && relIf(t.realm, o.realm), s = c[1] - w.l * 0.0008 - (land && land.d < 45 ? 0.2 : 0) + (L && !L.trades ? 0.15 : 0) + rnd() * 0.12; if (s > bs) { bs = s; r = { o, k: c[0] }; } } return r;
}
/* a trader who finds the ship ready takes command, and calls two others on board */
function seaTrade(p, t) {
  if (HN < 4.4 || HN > 13 || !seaSafe() || p.preg || p.sick || t.siege || seaShut(t) || S.time < t.alarm) return false; const b = fleet(t.id).find(q => q.k === 'koopman' && q.st === 'ligt' && !q.dry && S.time > q.rest); if (!b) return false; const h = harbour(t); if (!h || !h.fl) return false;
  const m = bestMarket(t, h, b); if (!m) { b.rest = S.time + HOUR * 8; return false; } if (!go(p, ...shipSide(h, b), 'sail', b.id, 0, 4000)) return false; b.st = 'laadt'; b.t0 = S.time; b.t = S.time + HOUR * 5; b.cap = p.id; b.to = m.o.id; b.load = m.k; b.amt = 0; b.want = 1 + callCrew(b, t, h, p, 2); return true;
}
/* sailors: rather fishers and traders, and whoever longs for the sea; never both parents of a family */
function sailors(t, h, cap) {
  const c = []; for (const q of t.people) { if (q === cap || !isAdult(q) || isOld(q) || q.army || q.trip || q.trek || q.preg || q.sick || q.held || q.foe || q.foeA || q.cn > 0 || q.bn > 0 || q.act === A.SLEEP || q.prophet || KEEPS[q.job] && q.job !== 'soldaat' || q.job === 'leraar' || q.job === 'ambacht' && chance(0.5)) continue; const s = q.spouse && S.pById.get(q.spouse); if (s && (s === cap || s.trip || s.army) && q.kids.length) continue; c.push([(q.job === 'vis' || q.job === 'handel' ? 1.6 : 0) + (has(q, 'zwerf') ? 1.6 : 0) + (has(q, 'dromer') ? 0.9 : 0) + (q.wish === 'reis' || q.wish === 'zee' ? 0.8 : 0) - Math.min(1.5, q.kids.length * 0.3) - dist(q.x, q.y, h.qx, h.qy) * 0.03 + rnd() * 1.4, q]); }
  return c.sort((x, y) => y[0] - x[0]);
}
function callCrew(b, t, h, cap, n) { let m = 0; for (const [, q] of sailors(t, h, cap)) { if (m >= n) break; dropGoal(q); if (go(q, ...shipSide(h, b), 'sail', b.id, 0, 4000)) m++; } return m; }
{ const f = wTrade; wTrade = function (p, t) { if (seaTrade(p, t)) return true; return t.partners.length && t.partners.every(q => q.sea) ? false : f(p, t); }; }
/* villages that can only be reached over the water count as partners too, so that an island village has traders */
{ const f = findPartners; findPartners = function (t) { f(t); if (_hbS !== S || t.partners.length > 5) return; const h = HB.get(t.id); if (!h || !h.port || !h.ok) return; const far = seaRange(t); for (const [id, w] of h.ways) { if (t.partners.length > 6) break; if (w.l > far) continue; const o = S.tById.get(id); if (o && !t.partners.some(q => q.id === id) && seaOpen(t, o)) t.partners.push({ id, d: w.l, sea: 1 }); } }; }
function toMarket(b, t, h) {
  const o = S.tById.get(b.to), e = o && harbour(o), w = e && wayTo(h, o.id); if (!w || !seaOpen(t, o)) return false; const n = Math.floor(Math.min(holdMax(b), spare(t, b.load) * 0.6)); if (n < 5) return false; t[b.load] -= n; b.amt = n; b.way = w.p.slice(); provisions(b, t, w.l / 300 * 2 + 0.6); course(b, w.p, berthFor(e, b));
  if (first('eersteschip')) addLog('schip', `Het eerste schip van de wereld vaart uit: ${b.n} uit ${t.name}`, b.x, b.y, BIG(6), b.cap); return true;
}
/* the captain does business on the quay, by the same rules as over land (tradeArrive); between villages of one realm it is only a matter of dividing */
function tradeAtQuay(b, t, o) {
  const c = S.pById.get(b.cap) || S.pById.get(b.crew[0]); if (!c) return; seaBook().deals++; b.got++; if (!seaOpen(t, o)) return;
  if (o.siege && b.load === 'food') { const a = S.aById.get(o.siege); if (a && a.sg) a.sg.mood = Math.min(100, a.sg.mood + 7); if (fresh('broodzee' + o.id, 2)) addLog('schip', `${opZin(b.n)} uit ${t.name} brengt brood naar het belegerde ${o.name}. Op de kade wordt gejuicht`, o.x, o.y, 2, c.id); give(o, 'food', b.amt); b.load = ''; b.amt = 0; if (t.realm !== o.realm) addMod(t.realm, o.realm, 'brood in de nood', 10, 0.985); return; }
  if (t.realm === o.realm) { give(o, b.load, b.amt); t.trades++; o.trades++; carryFever(t, o); const m = cargoFor(o, t); b.load = ''; b.amt = 0; if (m) { const n = Math.floor(Math.min(holdMax(b), spare(o, m[0]) * 0.4)); if (n > 3) { o[m[0]] -= n; b.load = m[0]; b.amt = n; } } fx('coin', b.x, b.y); }
  else { const keep = c.trip, k = { k: 'trade', from: t.id, to: o.id, good: b.load, amt: b.amt, n: 1, back: 0 }; c.trip = k; tradeArrive(c); if (c.trip === k) c.trip = keep; b.load = k.good2 || ''; b.amt = k.n2 || 0; }
  granted(c, 'reis', `zag eindelijk een ander dorp: ${o.name}`); if (chance(0.15)) life(c, `voer met ${inZin(b.n)} naar ${o.name}`);
}

/* ------------------------------------------------------------------ how the storyteller tells the news of the sea (js/48_story.js puts these lines with its own):
   [pattern of the news, kind, weight, (match) => {one: [who, verb, rest]}] */
const SEA_TELL = [
  [/^Het eerste schip van de wereld vaart uit: (.+) uit (.+)$/, 'zeil', 5.5, m => ({ one: ['het eerste schip van de wereld', 'voer', `uit vanuit ${m[2]}. Het heette ${m[1]}`] })],
  [/^(.+) heeft een eigen schip\. Het heet (.+)$/, 'zeil', 1.7, m => ({ one: [m[1], 'bouwde', `een eigen schip en doopte het ${m[2]}`] })],
  [/^(.+?)(?: uit (.+))? drijft leeg op zee\. Van de bemanning is geen spoor$/, 'spookschip', 2.6, m => ({ one: [`het schip ${m[1]}${m[2] ? ' uit ' + m[2] : ''}`, 'dreef', 'leeg op zee. Van de bemanning was geen spoor'] })],
];

/* ------------------------------------------------------------------ once a day: a village by the sea builds and repairs its ships */
const FLEET = { visser: { wood: 9, days: 0.8 }, koopman: { wood: 34, days: 2.2 } };
/* how many inhabitants a village needs before it lays out a real harbour */
[20, 24, 32, 28, 26].forEach((n, i) => { CULT[i].need.port = n; });
function seaTown(t) {
  const pop = t.people.length; if (!pop || !S.tById.has(t.id)) return; if (!t.geo.sea) { t.geo.sea = 1; t.geo.coast = nearestTile(t.x, t.y, 15, openSea) >= 0; }
  const h = harbour(t); if (h && h.port) t.dry0 = 0; else { const d = doneB(t, 'port'); if (d && !quayWater(t, d) && !(nearestTile(d.x + 0.5, d.y + 0.5, 5, bigSea) >= 0)) { t.dry0 = (t.dry0 || 0) + 1; if (t.dry0 > 5) { t.dry0 = 0; removeBuilding(d, false, true); } } }       /* the water has gone: a new harbour can come elsewhere */
  let nf = 0, nt = 0, busy = 0; for (const b of fleet(t.id)) { b.realm = t.realm; b.era = t.era; if (b.k === 'visser') nf++; else if (b.k === 'koopman') nt++; if (b.st === 'bouw') busy = 1; } if (!h) return; askFlood(h); if (busy || t.siege || !h.fl || hardNow() || iceAt(h.i)) return;
  let fishers = 0; for (const p of t.people) if (p.job === 'vis') fishers++; const like = CULT[t.race].fish, wf = h.spots.length ? Math.min(Math.ceil(fishers / 2), (pop >= 9 ? 1 : 0) + (pop >= 40 / like ? 1 : 0) + (pop >= 90 / like ? 1 : 0) + (t.spec === 'vis' ? 1 : 0)) : 0, wt = h.port && pop >= 16 && [...h.ways].some(([id, w]) => { const o = S.tById.get(id); return o && w.l < seaRange(t) && seaOpen(t, o); }) ? 1 + (pop >= 80 ? 1 : 0) + (pop >= 200 ? 1 : 0) + (pol(realmOf2(t), 'handel') ? 1 : 0) + (typeof moreShips === 'function' ? moreShips(t) : 0) : 0;
  const k = nf < wf && !(wantsShip(t) && !nt) ? 'visser' : nt < wt || wantsShip(t) && nt < 1 ? 'koopman' : '', c = k && FLEET[k]; if (!c || t.wood < c.wood + (t.wantW || 30) * 0.45 || !chance(0.4)) return; t.wood -= c.wood; const b = newBoat(t, k, h); b.t = S.time + DAY * c.days;
}
{ const f = townDay; townDay = function (t) { f(t); if (S.tById.has(t.id)) seaTown(t); }; }
/* how many fishers it takes to man the boats; the village council counts on it (planJobs in 34_town.js) */
function seaCrew(t) { if (_hbS !== S || !S.boats.length || hardNow()) return 0; let n = 0; for (const b of fleet(t.id)) if (b.k === 'visser' && !b.dry && b.st !== 'bouw') n += 2; return Math.min(n, t.people.length * 0.12 + 1); }
/* The sea draws people: a place by the open sea is worth something to every people, and to a realm that has no village by the sea yet it is worth a great deal */
const SEALOVE = [16, 10, 4, 8, 8]; let _toSea = 0;
const bySea = (x, y) => nearestTile(x, y, 9, openSea) >= 0;
{ const f = siteScore; siteScore = function (race, x, y) { const s = f(race, x, y); return s > 0 && bySea(x, y) ? s + SEALOVE[race] + _toSea : s; }; }
{ const f = findTownSite; findTownSite = function (race, x, y, r, realm, minGap) { _toSea = realm && !realm.mini && chance(0.75) && !townsOf(realm).some(t => t.geo.coast) ? 30 : 0; try { return f(race, x, y, r, realm, minGap); } finally { _toSea = 0; } }; }

/* ------------------------------------------------------------------ every step, from tickClock */
let _seaAt = -1;
function seaTick(dt) {
  if (_hbS !== S) seaFresh(); if (_fq.length && S.time - SF.t > 2.2) { const t = S.tById.get(_fq.shift()), h = t && harbour(t); if (h && !h.fl) harbourFlood(h); }
  for (let i = S.boats.length - 1; i >= 0; i--) { const b = S.boats[i]; if (b) boatStep(b, dt); }
}
{ const f = tickClock; tickClock = function () { f(); const dt = S.time - _seaAt; _seaAt = S.time; if (dt > 0 && dt <= 2) seaTick(dt); }; }
