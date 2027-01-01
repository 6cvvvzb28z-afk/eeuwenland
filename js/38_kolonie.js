'use strict';
/* Colonies over the sea (skipper Sietske). Families that have it hard at home and people who long for something new board a merchant ship, sail to a land their people have heard of (38_ontdek.js) and start a village
   there, at a good bay. They build and live the way they did at home. The village belongs to the realm it came from; the mother town sends ships with food, tools and new people in the first years, and gets back what
   does not grow at home.

   town.kol = {m: mother town, r: realm it came from, t0: since when, l: land (seaLands), pl: what grows there (EXO), j: tile of water off its beach, lx, ly: that beach, h: when help may come again, hn: how often it came,
     wil: 0..100, how much they want to decide for themselves (38_vrij.js)};  town.wx = 20 + pl = its ware (45_hanze.js)
   realm.kolS: when the realm thinks about a colony again
   ship.k = 'kolonist' with ship.goal = {k: trek (S.treks, as for settlers over land, with trek.kol), t: the colony when she brings help, zee: [the sailors who bring her home again]}; ship.st = 'land' while she unloads on the beach. */
const KOLPRE = ['Nieuw-', 'Ver-', 'Nieuw-', 'Groot-', 'Klein-'], colonies = R => S.towns.filter(t => t.kol && t.realm === R.id), fitSail = p => !p.army && !p.trip && !p.trek && !p.preg && !p.sick && !p.held && !p.foe && !p.foeA && !p.prophet;
let _kolName = ''; { const f = placeName; placeName = function (race, geo, used) { const n = _kolName; _kolName = ''; return n && !used.has(n) ? n : f(race, geo, used); }; }

/* ------------------------------------------------------------------ where to, and who goes */
/* a good bay in land l for a people: {x, y, site: the village, j: water where ships drop anchor, lx, ly: the beach there} or null */
function goodBay(l, race) {
  const W = G.W, reg = G.region[l.i], big = G.regionSize[reg] > LANDBIG, cx = big && l.fx ? l.fx : l.i % W, cy = big && l.fx ? l.fy : (l.i / W) | 0, far = big ? 74 : Math.min(74, 10 + Math.sqrt(G.regionSize[reg])); let b = null, bv = 12;
  for (let k = 0; k < 320; k++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * far, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d), i = y * W + x; if (!inb(x, y) || G.region[i] !== reg || G.own[i] || !bySea(x, y) || S.towns.some(t => dist2(t.x, t.y, x, y) < 1000)) continue; const s = siteScore(race, x, y) - d * 0.1; if (s <= bv) continue;
    let lx = 0, ly = 0; const j = nearestTile(x, y, 11, q => { if (!shipWater(q) || !openSea(q)) return false; for (let z = 0; z < 4; z++) { const e = q + DIR8[z][0] + DIR8[z][1] * W; if (G.region[e] === reg && G.cost[e] > 0 && G.cost[e] < 10 && G.terr[e] !== T.RIVER) { lx = e % W; ly = (e / W) | 0; return true; } } return false; }); if (j < 0 || dist2(j % W, (j / W) | 0, x, y) < 9) continue; bv = s; b = { x, y, site: i, j, lx, ly };
  } return b;
}
function sendColony(R) {
  R.kolS = S.time + YEAR * 0.4; if (R.war || R.pop < 56 || pol(R, 'dicht') || hardNow() || CN > 1 || !seaSafe()) return null; const K = colonies(R), home = S.tById.get(R.cap); if (!home || K.length >= Math.min(1 + R.era, Math.ceil(R.pop / 80)) || K.some(t => S.time - t.founded < YEAR * 5 || t.people.length < 14)) return null; const L = seaLands().filter(l => landsOf(R).includes(l.id) && G.region[l.i] > 0 && G.region[l.i] !== townReg(home) && G.regionSize[G.region[l.i]] > 300); if (!L.length) return null;
  let t = null, h = null, v = 0; for (const q of townsOf(R)) { if (q.siege || q.people.length < (q.kol ? 70 : 34) || S.time < q.alarm || seaShut(q)) continue; const g = harbour(q); if (!g || !g.port || !g.fl || iceAt(g.i)) continue; const s = q.people.length / Math.max(10, q.beds) + (q.food < q.eat * 2 ? 0.4 : 0) + q.people.length / 200; if (s > v) { v = s; t = q; h = g; } } if (!t) return null;
  const sh = fleet(t.id).filter(b => b.k === 'koopman' && warReady(b) && S.time > b.rest).slice(0, 2); if (!sh.length) { R.wantS = t.id; R.kolS = S.time + DAY * 1.5; return null; } if (!chance(0.6 * WONDERLUST[t.race])) return null;
  const W = G.W, hx = h.i % W, hy = (h.i / W) | 0, D = l => dist(l.fx || l.i % W, l.fy || (l.i / W) | 0, hx, hy); L.sort((a, b) => D(a) - Math.min(90, Math.sqrt(G.regionSize[G.region[a.i]])) - D(b) + Math.min(90, Math.sqrt(G.regionSize[G.region[b.i]])));
  for (const l of L.slice(0, 4)) { const q = goodBay(l, t.race), w = q && farWay(h.i, q.j); if (w) return shipColony(R, t, h, sh, l, q, w); } return null;
}
/* the families go to the quay. They only leave the village when the ship sails (toColony) */
function shipColony(R, t, h, sh, l, q, w) {
  const stay = { vorst: 1, leider: 1, priest: 1 }, wish = p => (60 - p.mood) * 0.03 + (p.home ? 0 : 0.8) + (has(p, 'zwerf') ? 0.7 : 0) + (has(p, 'dromer') ? 0.7 : 0) + (has(p, 'ambitie') ? 0.5 : 0) + rnd() * 0.9, max = Math.min(sh.length * 11, 20, Math.round(t.people.length * 0.3)), grp = [], fams = [];
  const add = F1 => { F1 = F1.filter(p => !grp.includes(p)); if (!F1.length || F1.some(p => !fitSail(p) || stay[p.job]) || grp.length + F1.length > max) return; grp.push(...F1); fams.push(F1); };
  for (const [, p] of t.people.filter(p => p.male && isAdult(p) && !isOld(p) && p.spouse && ageOf(p) < RACES[p.race].life * 0.5).map(p => [wish(p), p]).sort((a, b) => b[0] - a[0])) { if (grp.length > max - 4) break; const s = S.pById.get(p.spouse); if (s && s.town === t.id) add(famOf(p, t)); }
  for (const [, p] of t.people.filter(p => isAdult(p) && !isOld(p) && !p.spouse).map(p => [wish(p), p]).sort((a, b) => b[0] - a[0])) { if (grp.length >= max) break; add([p]); } const A1 = grp.filter(isAdult); if (A1.length < 7 || grp.length < 10) return null; if (grp.length < 13) sh = sh.slice(0, 1);
  const lead = A1.reduce((a, b) => b.cha + b.brave * 0.4 > a.cha + a.brave * 0.4 ? b : a), crew = sailors(t, h, null).map(c => c[1]).filter(p => !grp.includes(p)); if (crew.length < sh.length) return null;
  const k = { id: S.nid++, realm: R.id, site: q.site, x: q.x, y: q.y, lead: lead.id, town: 0, until: S.time + YEAR * 2, from: t.id, food: 0, wood: 0, tools: 0, n: 0, kol: { m: t.id, r: R.id, l: l.id, pl: l.pl, j: q.j, lx: q.lx, ly: q.ly } }; S.treks.push(k); S.kById.set(k.id, k);
  sh.forEach((b, z) => { const Z = crew.splice(0, 2), P = []; for (let i = 0; i < fams.length; i++) if (i % sh.length === z) P.push(...fams[i]); b.k = 'kolonist'; b.goal = { k: k.id, t: 0, zee: Z.map(p => p.id) }; b.way = w.p.slice(); b.lx = q.lx; b.ly = q.ly; loadUp(b, h, Z.concat(P), Z[0]); });
  addLog('schip', `${fullName(lead)} wil met ${grp.length - 1} anderen uit ${t.name} naar ${landZin(l.n)}. Op de kade staan kisten, ketels en kippen`, t.x, t.y, 1.6, lead.id); R.kolS = S.time + YEAR * 3; return k;
}
function loadUp(b, h, P, cap) { b.st = 'laadt'; b.t0 = S.time; b.t = S.time + HOUR * 8; b.cap = cap ? cap.id : 0; b.to = 0; b.load = ''; b.amt = 0; b.back = 0; b.want = 0; for (const p of P) { dropGoal(p); if (go(p, ...shipSide(h, b), 'sail', b.id, 0, 4000)) b.want++; } }
/* everybody is on board, or it is getting late. Called by setSail (37_sea.js); false = the journey is off */
function toColony(b, t, h) {
  const g = b.goal || {}, k = g.k && S.kById.get(g.k), c = g.t && S.tById.get(g.t), P = b.crew.map(id => S.pById.get(id)).filter(Boolean), M = P.filter(p => !g.zee.includes(p.id)), W1 = b.way; if (!W1 || !wayOk(W1) || !(k && !k.town || c) || k && M.filter(isAdult).length < 3 || P.length === M.length) return false; const l = wayLen(W1);
  if (k) { const n = M.length, f = Math.min(t.food * 0.3, n * 6), w = Math.min(t.wood * 0.25, 16), e = Math.min(t.tools * 0.3, 4); t.food -= f; t.wood -= w; t.tools -= e; k.food += f; k.wood += w; k.tools += e; k.n += n; }
  else { const n = Math.floor(Math.min(holdMax(b), Math.max(0, spare(t, 'food')) * 0.5)), e = Math.min(t.tools * 0.25, 5); t.food -= n; t.tools -= e; b.load = 'food'; b.amt = n; b.tools = e; }
  provisions(b, t, l / 280 * 2 + 1.5); for (const p of M) { leaveTown(p); p.love = 0; p.trek = k ? k.id : 0; life(p, k ? `voer weg uit ${t.name}, op zoek naar een nieuw leven` : `voer weg uit ${t.name}, naar ${c.name} aan de andere kant van de zee`); } course(b, W1, null);
  const L = k && seaLands().find(q => q.id === k.kol.l); if (k && fresh('kolvaart' + k.id, 99)) addLog('schip', `${M.length} mensen uit ${t.name} varen met ${inZin(b.n)} weg${L ? ' naar ' + landZin(L.n) : ''}. Aan de kade wordt lang gezwaaid`, b.x, b.y, 2.2, k.lead); return true;
}

/* ------------------------------------------------------------------ on the other shore */
/* she drops anchor off the beach (arrived in 37_sea.js) */
function comeAshore(b) {
  const g = b.goal || (b.goal = { k: 0, t: 0, zee: b.crew.slice(0, 2) }), k = g.k && S.kById.get(g.k), c = g.t && S.tById.get(g.t), W = G.W; b.st = 'land'; b.go = 0; b.path = null; b.t = S.time + HOUR * 7;
  const j = nearestTile(b.x, b.y, 7, q => G.region[q] > 0 && G.cost[q] > 0 && G.cost[q] < 12 && G.terr[q] !== T.RIVER && !G.bld[q]); if (j >= 0) { b.lx = j % W; b.ly = (j / W) | 0; b.dir = b.lx + 0.5 > b.x ? 1 : -1; }
  if (k && !k.town) { k.until = S.time + DAY * 6; if (S.towns.some(t => dist2(t.x, t.y, k.x, k.y) < 300) || G.bld[k.site]) { const s = findTownSite(b.r, b.lx, b.ly, 44, null, 22); if (s >= 0) { k.site = s; k.x = s % W; k.y = (s / W) | 0; } } }
  if (c) { if (b.amt) give(c, 'food', b.amt); c.tools += b.tools || 0; const n = b.crew.length - g.zee.filter(id => b.crew.includes(id)).length, m = homeTown(b); c.kol && c.kol.hn++; for (const p of c.people) p.mood = Math.min(100, p.mood + 7); addLog('schip', `${opZin(b.n)} uit ${m ? m.name : 'de oude wereld'} brengt ${b.amt > 4 ? 'voedsel' : 'nieuws'}${b.tools > 0.5 ? ', gereedschap' : ''}${n ? ` en ${n === 1 ? 'een nieuwe bewoner' : `${TELW[n] || n} nieuwe bewoners`}` : ''} naar ${c.name}`, b.x, b.y, 2); b.load = ''; b.amt = 0; b.tools = 0; }
}
function ashoreStep(b) {
  const g = b.goal, id = b.crew.find(id => !g.zee.includes(id)); if (id) { if (S.time < (b.jt || 0)) return; b.jt = S.time + 0.5 + rnd() * 0.5; const p = S.pById.get(id), c = g.t && S.tById.get(g.t); if (!p) { b.crew.splice(b.crew.indexOf(id), 1); return; } if (c) joinTown(p, c, true); jumpOff(p, b); if (chance(0.4)) fx('splash', b.x, b.y); return; }
  if (b.pier.length && S.time < b.t + DAY || S.time < b.t || !seaSafe() && S.time < b.t + DAY * 2) return; if (!b.crew.length) return dropBoat(b); const c = g.t && S.tById.get(g.t) || g.k && S.kById.has(g.k) && S.tById.get(S.kById.get(g.k).town); if (c && c.kol && c.wares >= 5) { const n = Math.floor(Math.min(holdMax(b), c.wares * 0.6)); c.wares -= n; b.load = 'wares'; b.lc = c.wx; b.amt = n; } if (!b.crew.includes(b.cap)) b.cap = b.crew[0]; sailHome(b);
}
/* the village stands: it gets its name, its harbour first of all, and whatever they brought */
function colonyBorn(t, k, p) {
  const q = k.kol, m = S.tById.get(q.m), l = seaLands().find(l => l.id === q.l), R = S.rById.get(k.realm); t.kol = { m: q.m, r: q.r, t0: S.time, l: q.l, pl: q.pl, j: q.j, lx: q.lx, ly: q.ly, h: S.time + YEAR * 0.6, hn: 0, wil: 6 }; t.tools += k.tools || 0; if (EXO[q.pl]) t.wx = 20 + q.pl; if (R) learnLand(R, l);
  addLog('vlag', `${t.name} is een kolonie van ${m ? m.name : 'een ver land'}${l ? `, aan de kust van ${landZin(l.n)}` : ''}`, t.x, t.y, first('kolonie') ? BIG(7) : BIG(3.4), p.id); for (const z of t.people) life(z, `bouwde mee aan ${t.name}, aan de andere kant van de zee`); t.plan = Math.min(t.plan, S.time + 1);
}
{ const f = trekArrive; trekArrive = function (p) { const k = S.kById.get(p.trek), kol = k && k.kol && !k.town; if (kol) { const m = S.tById.get(k.kol.m), n = m ? m.name.replace(/^(Nieuw|Ver|Groot|Klein)-/, '') : ''; _kolName = n ? KOLPRE[p.race] + n : ''; } f(p); _kolName = ''; if (kol && k.town) colonyBorn(S.tById.get(k.town), k, p); }; }
{ const f = ownLand; ownLand = function (p, k, R) { return k.kol ? false : f(p, k, R); }; }
/* a harbour comes before almost everything else */
{ const f = planBuild; planBuild = function (t) { if (t.kol && !t.siege && t.people.length > 7 && t.geo.coast && !cntB(t, 'port') && !(t.nosite && t.nosite.port > S.time) && cntB(t, 'house') > 1 && startB(t, 'port')) { t.plan = S.time + DAY / 4; return; } f(t); }; }

/* ------------------------------------------------------------------ the mother town does not forget them */
function kolDay(t) {
  const q = t.kol, m = S.tById.get(q.m), R = S.rById.get(t.realm); if (!m || !R || m.realm !== t.realm) return; const h = harbour(m), g = harbour(t); if (h && g && !h.ways.get(t.id) && !(q.nl > DN)) { if (!farLink(h, g)) q.nl = DN + 6; }
  if (S.time < q.h || S.time - q.t0 > YEAR * 14 || t.people.length > 50 || hardNow() || CN === 3 || !seaSafe() || t.siege || R.war && chance(0.7)) return; q.h = S.time + DAY * 1.5; if (!h || !h.port || m.siege || seaShut(m) || iceAt(h.i)) return;
  const b = fleet(m.id).find(b => b.k === 'koopman' && warReady(b) && S.time > b.rest); if (!b) { if (!fleet(m.id).some(b => b.k === 'koopman')) R.wantS = m.id; return; } if (spare(m, 'food') < 16) return; if (!(G.region[q.j] < 0) || !shipWater(q.j)) { const j = nearestTile(t.x, t.y, 14, i => openSea(i) && shipWater(i)); if (j < 0) return; q.j = j; } const w = farWay(h.i, q.j); if (!w) return;
  const Z = sailors(m, h, null).slice(0, 2).map(c => c[1]); if (!Z.length) return; const N = t.people.length < 30 ? m.people.filter(p => isAdult(p) && !isOld(p) && !p.spouse && fitSail(p) && !KEEPS[p.job] && p.job !== 'leraar' && !Z.includes(p)).sort((a, b) => a.mood - b.mood).slice(0, (t.people.length < 14 ? 4 : 2) + rint(3)) : []; q.h = S.time + YEAR * (q.hn < 3 ? 0.9 : 1.6); b.k = 'kolonist'; b.goal = { k: 0, t: t.id, zee: Z.map(p => p.id) }; b.way = w.p; b.lx = q.lx; b.ly = q.ly; loadUp(b, h, Z.concat(N), Z[0]);
}
/* Far from the capital a village is not loyal for long (loyalty in 36_realm.js), but a colony looks at it in another way: how much it wants to be free is town.kol.wil */
{ const f = loyalty; loyalty = function (t, R) { if (t.kol && t.realm === t.kol.r && t.id !== R.cap) t.loyal = clamp(t.loyal + (84 - (t.kol.wil || 0) * 0.5 - t.loyal) * 0.08, 0, 100); else f(t, R); }; }
/* and the court never moves to a colony, however large it grows */
{ const f = seatOf; seatOf = function (r, ts) { return f(r, ts.filter(t => !t.kol || t.kol.vrij || t.id === r.cap)); }; }
let _kolD = -1; { const f = seaTick; seaTick = function (dt) { f(dt); if (DN === _kolD || HN < 5.5 || HN > 9) return; _kolD = DN; for (const t of S.towns.slice()) if (t.kol) kolDay(t); for (const R of S.realms) { if (R.mini || !R.alive) continue; if (R.kolS === undefined) R.kolS = S.time + YEAR * (1 + (R.id * 7 % 10) * 0.3); if (S.time > R.kolS && sendColony(R)) break; } }; }
{ const f = boatStep; boatStep = function (b, dt) { if (b.k === 'kolonist' && b.st === 'land' && !b.sink) { if (b.v !== SEAV) coastCheck(b); if (b.gone) return; ashoreStep(b); if (!b.gone) crewAlong(b); return; } f(b, dt); }; }
{ const f = boatLine; boatLine = function (b) { if (b.k !== 'kolonist') return f(b); const g = b.goal || {}, c = g.t && S.tById.get(g.t); if (b.st === 'laadt') return c ? `Laadt eten en gereedschap voor ${c.name}` : 'De families komen aan boord'; if (b.st === 'land') return c ? `Ligt voor de kust van ${c.name}` : 'De families gaan aan land'; if (b.back) return 'Vaart terug naar huis'; return c ? `Brengt hulp naar ${c.name}` : f(b); }; }
/* for the interface: null when the town is no colony, else {mother, motherId, since, land, plant, help: how often ships came, line} */
function colonyInfo(q) { const t = q && typeof q === 'object' ? q : S.tById.get(q), k = t && t.kol; if (!k) return null; const m = S.tById.get(k.m), l = seaLands().find(l => l.id === k.l), e = EXO[k.pl]; return { mother: m ? m.name : '', motherId: m ? m.id : 0, since: k.t0, land: l ? l.n : '', plant: e ? e[2] : '', help: k.hn, line: `Kolonie van ${m ? m.name : 'een ver land'}${e ? `. Hier ${/s$|en$/.test(e[2]) && e[2] !== 'ananas' ? 'groeien' : 'groeit'} ${e[2]}` : ''}` }; }
SEA_TELL.push(
  [/^(.+) is een kolonie van (.+?)(?:, aan de kust van (.+))?$/, 'kolonie', 4.4, m => ({ one: [`kolonisten uit ${m[2]}`, 'stichtten', `${m[1]}${m[3] ? ` aan de kust van ${m[3]}` : ' aan de andere kant van de zee'}`] })],
  [/^(\d+) mensen uit (.+) varen met (.+?) weg(?: naar (.+))?\. Aan de kade wordt lang gezwaaid$/, 'kolvaart', 2.4, m => ({ one: [`${m[1]} mensen uit ${m[2]}`, 'voeren', `met ${m[3]} weg${m[4] ? ' naar ' + m[4] : ''}`] })],
  [/^(.+) uit (.+) brengt (.+) naar (.+)$/, 'kolhulp', 1.8, m => ({ one: [`${inZin(m[1])} uit ${m[2]}`, 'bracht', `${m[3]} naar ${m[4]}`] })],
);
