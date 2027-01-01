'use strict';
/* The tsar bomb, what fall-out does to people, animals and plants, and how in the end everything turns green again and gets a meaning.
   S.scars [{id: of its fall-out, x, y, c: radius of all craters together, q: radius of one crater, t0, t1: from then on it heals from the edge inward, t2: all green, big, gone: the village that was here, n: the name people gave it, st: 0 bare, 1 healing, 9 healed, d0: the day, stone: tile of the stone}]
   S.drift [{x, y, r, vx, vy, o, v, t0, until, n, m}] black clouds that travel with the wind, with black rain under them; where they pass they leave spots of fall-out behind
   S.mad [{x, y, k: zwam | krom | bol, v, s, t, until}] what grows in the sick land: giant toadstools, crooked and purple plants
   S.vigil [{x, y, until, ids}] the lights of the silent day; a.mut = colour of a changed animal, a.big = how much larger it is; p.glow = until when somebody's hair gives light */
Object.assign(CAUSE, { tsaar: 'verdween in het licht van de Grote Zon' }); Object.assign(BLOWS, { tsaar: 'de Grote Zon' });
const TSAR = { r: 29, fall: 8 }, SUNNAME = f => f && f.big ? 'de Grote Zon' : 'de Tweede Zon';

/* ------------------------------------------------------------------ the tsar bomb: ten times the land of the atomic bomb. It hangs under a cloth, so everybody sees it coming */
Object.assign(POWER_INFO, { tsaar: { n: 'Tsarbomba', uitleg: 'Tien keer de atoombom. Een hele stad in één klap weg.', reach: false, nee: ['Tik nog een keer op dezelfde plek. Dit is tien keer de atoombom.'] } }); POWER_RING.tsaar = () => TSAR.r;
POWER.tsaar = (x, y) => {
  const v = tempo(); if (!S.bombs) S.bombs = []; S.bombs.push({ k: 'tsaar', x, y, r: TSAR.r, t0: S.time, at: S.time + TSAR.fall * v, z: S.nid++, n: 1, cx: x, cy: y, R: TSAR.r }); const t = townsIn(x, y, 14)[0];
  addLog('ster', t ? `Boven ${t.name} hangt iets groots aan een doek. Heel langzaam komt het naar beneden` : 'Aan de hemel hangt iets groots aan een doek. Heel langzaam komt het naar beneden', x, y, BIG(9)); return 1;
};
/* the largest powers ask once more: the first tap only shows how far they reach */
const Sure = { k: '', x: 0, y: 0, t: -1e9 }, ASKS = { tsaar: 16 };
{ const f = godAct; godAct = function (k, x, y, R) {
  if (ASKS[k] && FXON && typeof App !== 'undefined' && App.started && !App.busy) { const now = performance.now(); if (Sure.k !== k || now - Sure.t > 9000 || dist(x, y, Sure.x, Sure.y) > ASKS[k]) { Sure.k = k; Sure.x = x; Sure.y = y; Sure.t = now; fx('mark', x, y); if (App.showReach) App.showReach(x, y, 8000); return -1; } Sure.k = ''; x = Sure.x; y = Sure.y; }
  return f(k, x, y, R); }; }

/* ------------------------------------------------------------------ black clouds that travel with the wind */
function driftAdd(x, y, r, n) {
  if (!S.drift) S.drift = []; const a = windAt(); for (let k = 0; k < n; k++) { const b = a + (k - (n - 1) / 2) * 0.42 + rrange(-0.12, 0.12), v = 0.2 + rnd() * 0.14, at = S.time + 22 + rnd() * 16; S.drift.push({ x: x + Math.cos(b) * r * 0.9, y: y + Math.sin(b) * r * 0.9, r: 8 + rnd() * 5, vx: Math.cos(b) * v, vy: Math.sin(b) * v, o: b - a, v, t0: at, until: at + DAY * (3.5 + rnd() * 2.5), n: 0, m: DAY * 0.3 }); }
}
function driftStep(w, dt) {
  if (S.time < w.t0) return;                                     /* first the great cloud must have gone up */
  { const a = windAt() + (w.o || 0), v = (w.v || 0.27) * (0.3 + 1.6 * windNow()), u = Math.min(1, dt * 0.6); w.vx += (Math.cos(a) * v - w.vx) * u; w.vy += (Math.sin(a) * v - w.vy) * u; }          /* they turn with the wind (45_wind.js); o = how far this one keeps aside of the others */
  w.x += w.vx * dt; w.y += w.vy * dt; if (S.time > w.until || w.x < -w.r || w.y < -w.r || w.x > G.W + w.r || w.y > G.H + w.r) { w.end = 1; return; } w.n -= dt; w.m -= dt; if (w.n > 0) return; w.n = 1; const r2 = w.r * w.r;
  for (let k = Math.ceil(r2 * 0.05); k > 0; k--) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * w.r, X = (w.x + Math.cos(a) * d) | 0, Y = (w.y + Math.sin(a) * d) | 0; if (!inb(X, Y)) continue; const i = Y * G.W + X; if (isWater(G.terr[i])) continue; G.scorch[i] = Math.min(210, G.scorch[i] + 70); G.dirtyB = true; if (G.feat[i] === F.FLOWER) setFeat(i, 0, 0); }
  near(w.x, w.y, w.r, false, p => { if (p.inside || p.held) return; p.mood = Math.max(5, p.mood - 1.5); if (!p.sick && !(p.bless > S.time) && chance(0.012)) { p.sick = 1.2 + rnd() * 1.6; if (chance(0.4)) life(p, 'stond in de zwarte regen'); } });
  if (w.m <= 0) { w.m = DAY * (0.4 + rnd() * 0.2); if (inb(w.x | 0, w.y | 0) && !isWater(G.terr[(w.y | 0) * G.W + (w.x | 0)])) falloutSpot(w.x, w.y, w.r * 0.85); const t = S.towns.find(q => dist2(q.x, q.y, w.x, w.y) < r2 * 1.4 && q.people.length > 4); if (t && fresh('zwartregen' + t.id, 3)) addLog('regen', `Zwarte regen valt op ${t.name}. Wie buiten staat, rent naar binnen`, t.x, t.y, 2); }
}
/* a loose spot of fall-out, without a crater */
function falloutSpot(x, y, r) { if (!S.fallout) S.fallout = []; S.fallout.push({ id: S.nid++, x, y, r, c: 0, q: 0.1, spot: 1, t0: S.time, until: S.time + YEAR * (2.5 + rnd() * 5), dead: 0, names: [], gone: '', hit: 0, realms: [], wet: 0 }); falloutTrim(); }
/* the list stays short: the oldest loose spots go first */
function falloutTrim() { const L = S.fallout; while (L.length > 56) { const k = L.findIndex(f => f.spot); L.splice(k < 0 ? 0 : k, 1); } }

/* ------------------------------------------------------------------ strange nature in the sick land */
const MADK = ['zwam', 'zwam', 'zwam', 'krom', 'krom', 'bol', 'bol'];
function madGrow(f) {
  const s = falloutPower(f); if (s < 0.12) return; if (!S.mad) S.mad = []; const mine = S.mad.filter(m => dist2(m.x, m.y, f.x, f.y) < f.r * f.r), want = Math.min(f.big ? 150 : 48, Math.round(f.r * f.r * (f.big ? 0.05 : 0.034) * Math.sqrt(s))), hot = f.spot ? f.r : f.c * 1.35; let n = Math.min(f.big ? 14 : 6, want - mine.length);
  for (let z = 0; z < 90 && n > 0 && S.mad.length < 420; z++) {
    const o = mine.length && chance(0.62) ? pick(mine) : null, a = rnd() * 6.283, d = o ? 1.2 + rnd() * 2.4 : Math.sqrt(rnd()) * (chance(0.7) ? hot : f.r * 0.95), X = Math.floor((o ? o.x : f.x) + Math.cos(a) * d), Y = Math.floor((o ? o.y : f.y) + Math.sin(a) * d); if (!inb(X, Y)) continue; const i = Y * G.W + X, t = G.terr[i];          /* they like company */
    if (isWater(t) || t === T.LAVA || t >= T.MOUNTAIN && t <= T.PEAK || G.bld[i] || G.road[i] || G.str && G.str[i] || S.mad.some(m => dist2(m.x, m.y, X + 0.5, Y + 0.5) < 1.2)) continue; if (isTree(G.feat[i])) setFeat(i, 0, 0);
    const big = o ? 0.45 + rnd() * 0.5 : 0.95 + rnd() * (f.big ? 0.8 : 0.5), m = { x: Math.round((X + 0.2 + rnd() * 0.6) * 10) / 10, y: Math.round((Y + 0.4 + rnd() * 0.5) * 10) / 10, k: o && chance(0.7) ? o.k : pick(MADK), v: o && chance(0.7) ? o.v : rint(3), s: Math.round(big * 100) / 100, t: Math.round(S.time), until: Math.round(S.time + (f.until - S.time) * (0.75 + rnd() * 0.3)) }; S.mad.push(m); mine.push(m); n--;
  }
}
/* the animals that stay: some die, others get a strange colour, or grow twice as large */
function madBeast(a) { if (a.k === 'draak' || a.mut) return; a.mut = 1 + rint(4); a.big = chance(0.6) ? 1.4 + rnd() * 0.8 : 1; if (a.mhp) { a.mhp *= a.big; a.hp *= a.big; }
  const s = SPEC[a.k]; if (a.big < 1.5 || a.own || s.sea) return; let t = null, bd = 14400; for (const q of S.towns) { const d = dist2(q.x, q.y, a.x, a.y); if (d < bd && q.people.length > 6) { bd = d; t = q; } } if (t && fresh('reuzendier', 20)) addLog('poot', `Jagers uit ${t.name} zien een ${s.n} zo groot als een schuur. In het donker geeft het licht`, a.x, a.y, BIG(3));
}
{ const f = Beast.prototype.toJSON; Beast.prototype.toJSON = function () { const o = f.call(this); if (this.mut) { o.mut = this.mut; if (this.big > 1) o.big = r2n(this.big); } return o; }; }          /* and it is written down with them */

/* ------------------------------------------------------------------ the scar: a name, a stone, a silent day, and slowly grass, flowers and trees */
const SCARN = ['de Glazen Vallei', 'de Stille Kom', 'het Dal zonder Vogels', 'het Oog van de Nacht', 'de Zwarte Schaal', 'het Verboden Dal', 'de Asvlakte', 'de Schaduwkom', 'het Dal van de Tweede Zon'];
function scarAdd(f) {
  if (!S.scars) S.scars = []; const s = { id: f.id, x: f.x, y: f.y, c: f.c, q: f.q || f.c, t0: f.t0, t1: f.t0 + YEAR * (f.big ? 8.5 + rnd() * 1.5 : 3 + rnd()), t2: f.t0 + YEAR * (f.big ? 22 + rnd() * 3 : 12 + rnd() * 3), big: f.big ? 1 : 0, gone: f.gone, race: f.race === undefined ? -1 : f.race, n: '', st: 0, d0: Math.floor(f.t0 / DAY) }; S.scars.push(s); if (S.scars.length > 24) S.scars.shift();
  later('plaatsnaam', 2 + rnd() * 2, f.x, f.y, { id: f.id }); if (chance(f.big ? 0.6 : 0.16)) later('lichtgeloof', YEAR / DAY * (1.2 + rnd() * 2.5), f.x, f.y, { id: f.id }); return s;
}
const scarOf = id => (S.scars || []).find(s => s.id === id), scarName = s => s.n || 'de oude krater';
/* how far from the middle the ground is still bare */
const scarBare = s => { const R = s.c + s.q * 0.28; return S.time < s.t1 ? R : R * clamp(1 - (S.time - s.t1) / (s.t2 - s.t1), 0, 1); };
/* ash that must wait for the healing: no grass comes up in the middle before its time (js/42_nature.js asks this) */
const scarHold = i => { for (const s of S.scars || []) if (s.st !== 9 && S.time < s.t2) { const d = dist(i % G.W + 0.5, ((i / G.W) | 0) + 0.5, s.x, s.y); if (d < s.c + 1 && d < scarBare(s)) return true; } return false; };
LATER.plaatsnaam = q => { const s = scarOf(q.id); if (!s || s.n) return; const used = new Set((S.scars || []).map(z => z.n)); s.n = s.gone && !(s.big && !used.has(SCARN[0]) && chance(0.4)) ? pick([`het Gat van ${s.gone}`, `de Leegte van ${s.gone}`, `het Gat van ${s.gone}`]) : SCARN.find(n => !used.has(n)) || `het Gat van ${yearNow()}`; addLog('land', s.gone ? `Waar ${s.gone} lag, ligt nu ${s.n}. Zo noemen de mensen het, en ze zeggen het zacht` : `Reizigers geven de krater een naam: ${s.n}`, s.x, s.y, BIG(4)); };
/* every day a few tiles: from the edge to the middle moss and grass, then flowers and bushes, and in patches real wood */
DAILY.push(() => {
  if (!S.scars && S.fallout) for (const f of S.fallout) if (!f.spot && f.c > 4) scarAdd(f);          /* a world from before this */
  for (const s of S.scars || []) {
    if (s.st === 9 || S.time < s.t1) continue; const R = s.c + s.q * 1.25, bare = scarBare(s); if (!s.st) { s.st = 1; addLog('bloem', `Aan de rand van ${scarName(s)} groeit het eerste mos. Kinderen mogen er nog niet komen`, s.x, s.y, 2); }
    disc(s.x, s.y, R, (i, X, Y, d) => {
      const t = G.terr[i]; if (isWater(t) || G.bld[i] || G.road[i] || t === T.LAVA || d + (hash2(X, Y) - 0.5) * s.q * 0.6 < bare) return; if (G.scorch[i]) { G.scorch[i] = Math.max(0, G.scorch[i] - 45); G.dirtyB = true; }
      if (t === T.ASH) { if (chance(0.4)) setTerr(i, baseTerr(i)); return; } if (t >= T.HILL && t <= T.PEAK || G.feat[i]) return; const w = hash2(X >> 2, Y >> 2) * 0.55 + hash2((X + 1) >> 1, (Y + 1) >> 1) * 0.45, wet = TERR[t].fert > 0.2;
      if (w > 0.33 && wet) { if (t !== T.FOREST && t !== T.JUNGLE && chance(0.14)) setTerr(i, G.temp[i] > 190 ? T.JUNGLE : T.FOREST); if (chance(0.10)) setFeat(i, wildTree(G.terr[i], G.temp[i]), 16); } else if (chance(0.025)) setFeat(i, chance(0.6) ? F.FLOWER : F.BUSH, chance(0.6) ? 255 : 120);
    }); if (S.time > s.t2) scarDone(s);
  }
  /* ground that was dug up long ago is ordinary ground again: people may build and sow there. The hollow itself stays in the height of the land */
  if (S.pits && S.pits.length) S.pits = S.pits.filter(p => { if (p.src || p.w > p.f + 0.5 || p.flow > S.time || S.time - p.t < YEAR * 12 || (S.scars || []).some(s => s.st !== 9 && dist(p.x, p.y, s.x, s.y) < s.c + p.r)) return true; pitClose(p.x, p.y, p.r); return false; });
});
function pitClose(x, y, r) { let n = 0; disc(x, y, r + 1, i => { if (G.pit[i] !== 1 || isWater(G.terr[i])) return; G.pit[i] = 0; if (G.terr[i] === T.ASH) setTerr(i, baseTerr(i)); else calcCost(i); n++; }); return n; }
function scarDone(s) {
  s.st = 9; let wet = 0; disc(s.x, s.y, s.c + 1, i => { if (isWater(G.terr[i])) wet++; }); pitClose(s.x, s.y, s.c + 1); S.pits = (S.pits || []).filter(p => p.src || dist(p.x, p.y, s.x, s.y) > s.c + 1); S.mad = (S.mad || []).filter(m => dist2(m.x, m.y, s.x, s.y) > s.c * s.c * 2);
  addLog('zegen', wet > s.c * s.c * 0.8 ? `Rond het water van ${scarName(s)} staat weer bos. In de herfst komen er ganzen` : `${cap1(scarName(s))} is weer groen, tot in het midden. Er zingen vogels in de bomen`, s.x, s.y, BIG(6)); LATER.bloei({ x: s.x | 0, y: s.y | 0, r: Math.min(30, s.c) }); if (wet < s.c * s.c) later('nieuwdorp', 2 + rnd() * 5, s.x, s.y, { id: s.id, z: 0 });
}
/* somebody dares: a new village in the hollow, and it gets the old name back */
LATER.nieuwdorp = q => {
  const s = scarOf(q.id); if (!s || q.z > 9) return; const again = () => later('nieuwdorp', 4 + rnd() * 5, q.x, q.y, { id: q.id, z: q.z + 1 }), L = S.towns.filter(t => t.people.length > 24 && !t.siege && dist2(t.x, t.y, s.x, s.y) < 16900).sort((a, b) => (b.race === s.race ? 1 : 0) - (a.race === s.race ? 1 : 0) || dist2(a.x, a.y, s.x, s.y) - dist2(b.x, b.y, s.x, s.y));
  if (S.towns.some(t => dist2(t.x, t.y, s.x, s.y) < s.c * s.c * 0.7)) return; for (const t of L.slice(0, 5)) {
    const R = realmOf2(t); if (!R) continue; let b = -1, bs = -1e9; for (let k = 0; k < 160; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * s.c * 0.75, X = Math.round(s.x + Math.cos(a) * d), Y = Math.round(s.y + Math.sin(a) * d); if (!inb(X, Y) || G.region[Y * G.W + X] !== G.region[t.y * G.W + t.x]) continue; const v = siteScore(t.race, X, Y) - d * 0.8; if (v > bs) { bs = v; b = Y * G.W + X; } } if (b < 0 || bs < -20) continue;
    const f = findTownSite; let ok = false; findTownSite = () => b; try { ok = sendSettlers(R, t); } finally { findTownSite = f; } if (!ok) continue;
    if (s.gone) { if (!S.razed) S.razed = []; S.razed.push({ name: s.gone, laat: 1, race: t.race, x: b % G.W, y: (b / G.W) | 0, t: S.time, era: t.era, know: R.know, faith: R.faith }); } addLog('vlag', `Uit ${t.name} trekken mensen naar ${scarName(s)}. Ze willen er weer wonen`, s.x, s.y, BIG(5)); return;
  } again();
};
/* there are always some who saw the light and could not forget it */
LATER.lichtgeloof = q => {
  const s = scarOf(q.id); if (!s || S.faiths.length > 11 || S.faiths.some(f => f.name === 'de Kinderen van het Licht')) return; let b = null; near(s.x, s.y, s.c + s.q * 9, false, p => { if (isAdult(p) && !p.prophet && !p.army && !p.trip && p.town && p.job !== 'vorst' && p.born < s.t0 && (!b || p.cha > b.cha)) b = p; }); if (!b) return;
  const f = newFaith(b, { name: 'de Kinderen van het Licht', god: 'het Grote Licht', color: '#ffe9a0' }); near(b.x, b.y, 9, false, p => { if (p !== b && !p.prophet && ageOf(p) > 5 && chance(0.4)) { p.faith = f.id; p.dev = 60; p.sched = null; } }); gather(b, 10); addLog('geloof', `${fullName(b)} zag ${SUNNAME(s)} en bidt er sindsdien tot. Zo beginnen de Kinderen van het Licht`, b.x, b.y, BIG(6), b.id);
};

/* ------------------------------------------------------------------ the silent day: every year in the evening the villages around light candles, and the old tell the children */
Object.assign(DOING, { stil: ['loopt met een lichtje naar het plein', 'staat stil met een lichtje in de hand'], vertelt: ['zoekt een plek om te vertellen', 'vertelt de kinderen over de dag met twee zonnen'], bedevaart: ['is op weg naar de krater', 'legt een bloem aan de rand van de krater'] }); Object.assign(OWNTIME, { stil: 1, vertelt: 1, bedevaart: 1 });
Object.assign(GOALS, {
  stil: { at(p) { act(p, A.MOURN, 13 + rnd() * 8); }, end(p) { p.grief = Math.max(0, p.grief - DAY * 0.3); p.mood = Math.min(100, p.mood + 3); } },
  vertelt: { at(p) { act(p, A.TALK, 15); gather(p, 7, 10); }, end(p) { const s = scarOf(p.gi); near(p.x, p.y, 4, false, q => { if (q !== p && !isAdult(q) && ageOf(q) > 3 && chance(0.6)) life(q, `hoorde van ${p.name} over ${s && s.gone ? 'de dag dat ' + s.gone + ' verdween' : 'de dag met twee zonnen'}`); }); } },
  bedevaart: { at(p) { act(p, A.PRAY, 9 + rnd() * 5); const j = (p.y | 0) * G.W + (p.x | 0); if (!G.feat[j] && !G.bld[j] && !G.road[j] && !isWater(G.terr[j]) && G.terr[j] !== T.LAVA) setFeat(j, F.FLOWER, 255); }, end(p) { p.mood = Math.min(100, p.mood + 6); p.grief = 0; const s = scarOf(p.gi); if (chance(0.5)) life(p, `legde een bloem aan de rand van ${s ? scarName(s) : 'de krater'}`); } },
});
DAILY.push(() => {
  for (const s of S.scars || []) {
    const n = Math.round((DN - s.d0) / 4); if (DN <= s.d0 || (DN - s.d0) % 4 || n > 80) { /* not this day */ } else later('stiledag', Math.max(0.01, (18.4 - HN) / 24), s.x, s.y, { id: s.id, n });
    if (n > 2 && s.st < 9 && n % 3 === 1 && (DN - s.d0) % 4 === 2) later('bedevaart', 0.3, s.x, s.y, { id: s.id });
    /* the last one who saw it */
    if (!s.oud && n > 24) { let m = 0, l = null; for (const p of S.people) if (p.born < s.t0 - YEAR * 4) { m++; l = p; if (m > 1) break; } if (m === 1 && !s.last) s.last = l.id; else if (!m) { s.oud = 1; addLog('ziel', `Niemand die nu leeft, heeft ${SUNNAME(s)} nog zelf gezien. De stille dag blijft`, s.x, s.y, 2); } }
  }
});
LATER.stiledag = q => {
  const s = scarOf(q.id); if (!s) return; const L = S.towns.filter(t => t.people.length > 5 && !t.siege && dist2(t.x, t.y, s.x, s.y) < (s.c + (s.big ? 120 : 60)) ** 2).sort((a, b) => dist2(a.x, a.y, s.x, s.y) - dist2(b.x, b.y, s.x, s.y)).slice(0, 5), told = []; if (!L.length) return; if (!S.vigil) S.vigil = [];
  for (const t of L) { const C = shuffle(t.people.filter(p => aweFree(p) && !p.army && !p.trip && ageOf(p) > 3 && p.act !== A.SLEEP)), w = { x: t.x + 0.5, y: t.y + 0.5, t0: S.time, until: S.time + DAY * 0.45, ids: [] }; for (const p of C) { if (w.ids.length >= 22) break; const a = rnd() * 6.283, d = 1.6 + rnd() * 2.6; dropGoal(p); if (go(p, clampX(t.x + Math.cos(a) * d), clampY(t.y + Math.sin(a) * d), 'stil', s.id, 1, 900)) w.ids.push(p.id); } if (w.ids.length < 3) continue; S.vigil.push(w); told.push(t.name); const o = C.find(p => p.job === 'oud' && !w.ids.includes(p.id)) || C.find(p => p.job === 'oud'); if (o) { dropGoal(o); o.g = 'vertelt'; o.gi = s.id; GOALS.vertelt.at(o); } }
  if (!told.length) return; if (q.n === 1) addLog('ziel', `Een jaar na ${SUNNAME(s)} is het stil in ${lijst(told.slice(0, 3))}. Voor elke naam brandt een lichtje`, s.x, s.y, BIG(4)); else if (fresh('stil' + s.id, 9)) addLog('ziel', `Stille dag in ${lijst(told.slice(0, 3))}: lichtjes voor ${s.gone || 'wie er niet meer is'}`, s.x, s.y, 1);
};
/* now and then a group walks to the edge with flowers */
LATER.bedevaart = q => { const s = scarOf(q.id); if (!s) return; const t = S.towns.filter(t => t.people.length > 9 && !t.siege && dist2(t.x, t.y, s.x, s.y) < (s.c + 60) ** 2).sort((a, b) => dist2(a.x, a.y, s.x, s.y) - dist2(b.x, b.y, s.x, s.y))[0]; if (!t) return; const a = Math.atan2(t.y - s.y, t.x - s.x), r = s.c * 1.1 + 1.5; let n = 0; for (const p of shuffle(t.people.slice())) { if (n > 7) break; if (!aweFree(p) || p.army || p.trip || p.sick || ageOf(p) < 8 || p.act === A.SLEEP) continue; const b = a + rrange(-0.25, 0.25), i = nearestTile(s.x + Math.cos(b) * r, s.y + Math.sin(b) * r, 6, j => G.cost[j] > 0 && !isWater(G.terr[j])); if (i < 0) return; dropGoal(p); p.inside = 0; if (go(p, i % G.W, (i / G.W) | 0, 'bedevaart', s.id, 1, 6000)) n++; } if (n > 3 && fresh('bedevaart' + s.id, 12)) addLog('geloof', `Mensen uit ${t.name} lopen met bloemen naar ${scarName(s)}`, s.x, s.y, 1); };

TICKS.push(dt => {
  const D = S.drift; if (D && D.length) { for (const w of D) driftStep(w, dt); if (D.some(w => w.end)) S.drift = D.filter(w => !w.end); } if (S.vigil && S.vigil.length && S.time > S.vigil[0].until) S.vigil.shift();
});
/* once a day: what is over goes away, and the punishments of the audience know the new blows */
DAILY.push(() => { if (S.mad && S.mad.length) S.mad = S.mad.filter(m => { const i = clampY(m.y) * G.W + clampX(m.x); return S.time < m.until && !G.bld[i] && !G.road[i] && !isWater(G.terr[i]); }); if (typeof PUNBY === 'object' && !PUNBY.tsaar) { PUNBY.tsaar = PUNBY.kernbom; PUNBY.bommen = PUNBY.vuur || PUNBY.meteoor || PUNBY.kernbom; } if (typeof DEED_BAD === 'object' && !DEED_BAD.includes('tsaar')) DEED_BAD.push('tsaar', 'bommen'); });
