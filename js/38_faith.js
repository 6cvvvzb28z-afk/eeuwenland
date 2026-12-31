'use strict';
/* Faiths: how they begin, what they teach, how they spread. */

/* ten = teaching: strijd -1 peace .. 1 war, open -1 strict .. 1 tolerant, natuur -1 use the earth .. 1 protect it, missie 0..1 zeal */
const TENETS = [
  { k: 'strijd', lo: 'Vrede', hi: 'Strijd', t: ['Wie doodt, doodt zichzelf', 'Zoek de vrede waar het kan', 'Verdedig wat heilig is', 'Strijd voor het geloof is heilig'] },
  { k: 'open', lo: 'Streng', hi: 'Verdraagzaam', t: ['Er is maar één waarheid', 'Wees op je hoede voor andere goden', 'Laat ieder in zijn waarde', 'Elk geloof is een weg naar het licht'] },
  { k: 'natuur', lo: 'Vooruitgang', hi: 'Natuur', t: ['De aarde is er om te gebruiken', 'Bouw, en laat iets na', 'Neem niet meer dan je nodig hebt', 'Elke boom is een gebed'] },
  { k: 'missie', lo: 'Ingetogen', hi: 'Bekerend', t: ['Bid in stilte', 'Wie zoekt, die vindt ons', 'Vertel het je buren', 'Breng het woord naar alle volken'] },
];
const tenetText = (f, T0) => { const v = T0.k === 'missie' ? f.ten.missie * 2 - 1 : f.ten[T0.k]; return T0.t[v < -0.45 ? 0 : v < 0 ? 1 : v < 0.45 ? 2 : 3]; };

function newFaith(p, o = {}) {
  const sym = o.sym === undefined ? pickSymbol(p) : o.sym, D = SYMBOLS[sym], used = new Set(S.faiths.map(f => f.name)); let name = o.name; if (!name) { const c = D.n.filter(n => !used.has(n)); name = c.length ? pick(c) : pick(D.n) + ' van ' + p.name; } const used2 = new Set(S.faiths.map(f => f.color)); let color = o.color || D.color; if (used2.has(color)) color = REALM_COLORS[(S.faiths.length * 5 + 3) % REALM_COLORS.length];
  const R = RACES[p.race], f = { id: S.nid++, name, sym, god: o.god || pick(D.god), color, race: p.race, by: fullName(p), byId: p.id, from: S.time, town: p.town, ten: Object.assign({ strijd: clamp((R.aggro - 0.45) * 1.1 + gauss() * 0.45 + (D.k === 'zwaard' ? 0.6 : 0), -1, 1), open: clamp(gauss() * 0.65 + 0.05, -1, 1), natuur: clamp(D.nat + gauss() * 0.25 + (p.race === RACE_ELF ? 0.3 : 0), -1, 1), missie: clamp(0.35 + rnd() * 0.6, 0, 1) }, o.ten || {}), n: 1, peak: 1, divine: o.divine ? 1 : 0, hist: [] };
  S.faiths.push(f); S.fById.set(f.id, f); p.faith = f.id; p.dev = 100; p.prophet = f.id; p.cha = Math.max(p.cha, 0.75); if (p.job !== 'vorst') p.job = 'priest'; p.sched = null; life(p, `stichtte ${rN(f)}`); return f;
}
function pickSymbol(p) {
  const x = p.x | 0, y = p.y | 0, w = SYMBOLS.map(() => 0.6), k = s => SYMBOLS.findIndex(q => q.k === s), c = f => countTiles(x, y, 10, f);
  if (c(i => isSea(G.terr[i])) > 20) w[k('zee')] += 3; if (c(i => G.terr[i] >= T.HILL && G.terr[i] <= T.PEAK) > 25) w[k('berg')] += 2.5; if (c(i => isTree(G.feat[i])) > 70) w[k('boom')] += 2.5; if (c(i => G.terr[i] === T.MEADOW || (G.bld[i] && S.bById.get(G.bld[i]) && S.bById.get(G.bld[i]).type === 'field')) > 16) w[k('aar')] += 2; if (G.temp[y * G.W + x] > 175) w[k('zon')] += 2; if (G.temp[y * G.W + x] < 80) w[k('maan')] += 1.4;
  if (p.race === RACE_ORC) { w[k('zwaard')] += 2; w[k('vlam')] += 1.4; w[k('schedel')] += 1.4; w[k('donder')] += 1; } if (p.race === RACE_ELF) { w[k('ster')] += 1.8; w[k('maan')] += 1.2; w[k('boom')] += 1; } if (p.race === RACE_DWARF) { w[k('berg')] += 2; w[k('vlam')] += 1; } if (p.race === RACE_GNOME) { w[k('aar')] += 1.5; w[k('boom')] += 1; }
  if (S.miracle && S.time - S.miracle.t < DAY * 6) { w[k('oog')] += 3; if (S.miracle.k === 'bliksem') w[k('donder')] += 5; if (S.miracle.k === 'vuur') w[k('vlam')] += 4; if (S.miracle.k === 'regen') w[k('aar')] += 3; if (S.miracle.k === 'zegen') w[k('zon')] += 3; }
  for (const f of S.faiths) w[f.sym] *= 0.25; let s = 0; for (const v of w) s += v; let r = rnd() * s; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return 0;
}
/* try to win someone over: easy when they believe in nothing, a rare event when they already have a faith */
function sway(q, fid, power) {
  if (!fid || q.dead || q.prophet) return false; const f = S.fById.get(fid); if (!f) return false; if (q.faith === fid) { q.dev = Math.min(100, q.dev + 1); return false; } if (ageOf(q) < 4) return false;
  const cur = q.faith && S.fById.get(q.faith), hold = cur ? 0.86 + q.dev * 0.0014 + Math.max(0, -cur.ten.open) * 0.02 : 0; let c = power * (S.frost > 1.3 ? 1.5 : 1) * (0.55 + f.ten.missie * 0.8) * (1 - clamp(hold, 0, 0.99)); if (has(q, 'twijfel')) c *= 0.4; if (has(q, 'vroom')) c *= cur ? 0.6 : 1.6; if (cur && q.job === 'vorst') c *= 0.25; if (!chance(c)) return false;
  q.faith = fid; q.dev = 25 + rnd() * 20; q.sched = null; life(q, cur ? `ruilde ${rN(cur)} in voor ${rN(f)}` : `ging geloven in ${f.god}`); fx('holy', q.x, q.y, fid); return true;
}
function townFaith(t) {
  const c = {}; let b = 0, bn = 0; for (const p of t.people) if (p.faith) { c[p.faith] = (c[p.faith] || 0) + 1; if (c[p.faith] > bn) { bn = c[p.faith]; b = p.faith; } } const was = t.faith, pop = Math.max(1, t.people.length); if (was && b !== was && (c[was] || 0) > bn * 0.8) { b = was; bn = c[was]; } t.faith = b; t.fshare = bn / pop; const f = b && S.fById.get(b), R = realmOf2(t); t.green = f ? f.ten.natuur * t.fshare : 0; t.fcount = c;
  if (b && b !== was) { for (const q of t.blds) if (q.type === 'temple' || q.type === 'shrine') q.faith = b; if (was && t.fshare > 0.5 && f && !(t.turned > S.time)) { t.turned = S.time + YEAR * 20; addLog('geloof', `${t.name} gaat over op ${rN(f)}`, t.x, t.y, 2); } }
  // whoever believes nothing follows the neighbours; who believes something else only slowly gives in
  const free = pol(R, 'vrij'), forced = pol(R, 'dwang') && R.faith; if (f) { const pull = (0.05 + (doneB(t, 'temple') ? 0.05 : 0) + (doneB(t, 'shrine') ? 0.02 : 0)) * t.fshare; for (const p of t.people) if (p.faith !== b && chance(0.5)) sway(p, b, p.faith ? pull * (free ? 0.3 : 1.2) : pull * 1.6); }
  if (R && R.faith && R.faith !== b) for (const p of t.people) if (p.faith !== R.faith && chance(forced ? 0.5 : 0.1)) sway(p, R.faith, forced ? 0.9 : p.faith ? 0.03 : 0.09);
}
function townProphet(t, R) {
  if (t.people.length < 12 || t.fshare > 0.25 || S.faiths.length > 5) { schism(t); return; } if (S.time - t.founded < YEAR * 4 || S.time - (S.lastVision || -1e9) < YEAR * 5) return; const calm = (S.faiths.length < 2 ? 0.03 : S.faiths.length < 4 ? 0.011 : 0.004) * (S.frost > 1.3 ? 4 : 1); if (!chance(calm * (t.hunger || t.sickN > 3 ? 2 : 1))) return; const v = p => p.cha + (has(p, 'vroom') ? 0.4 : 0) + (has(p, 'dromer') ? 0.3 : 0) - (has(p, 'twijfel') ? 1 : 0);
  let b = null; for (const p of t.people) if (isAdult(p) && !p.army && !p.trip && !p.prophet && p.job !== 'vorst' && (!b || v(p) > v(b))) b = p; if (!b) return; S.lastVision = S.time;
  const f = newFaith(b); addLog('geloof', `${fullName(b)} uit ${t.name} krijgt een visioen van ${f.god} en sticht ${rN(f)}`, b.x, b.y, BIG(3.6), b.id); for (const id of [b.spouse, ...b.kids.map(k => k.id)]) { const q = id && S.pById.get(id); if (q && !q.prophet) { q.faith = f.id; q.dev = 60; q.sched = null; } }
}
/* a large strict faith splits perhaps once in a century */
function schism(t) {
  const f = t.faith && S.fById.get(t.faith); if (!f || f.n < 90 || S.faiths.length > 4 || S.time - f.from < YEAR * 40 || S.time - (S.lastSchism || -1e9) < YEAR * 45 || !chance(0.0012 * (1.2 - f.ten.open))) return; const c = t.people.filter(p => p.faith === f.id && isAdult(p) && !isOld(p) && !p.army && !p.trip && !p.prophet && p.job !== 'vorst').sort((a, b) => b.cha - a.cha)[0]; if (!c) return; S.lastSchism = S.time;
  const base = f.name.replace(/^Hervormde\s+/, '').replace(/^(De|Het|Orde van)\s+/, ''), g = newFaith(c, { sym: f.sym, name: 'Hervormde ' + base, god: f.god, ten: { strijd: clamp(f.ten.strijd + gauss() * 0.6, -1, 1), open: clamp(f.ten.open + 0.3 + gauss() * 0.4, -1, 1), natuur: clamp(f.ten.natuur + gauss() * 0.5, -1, 1), missie: clamp(f.ten.missie + 0.15, 0, 1) } }); if (S.faiths.some(q => q !== g && q.name === g.name)) g.name = 'Volgelingen van ' + c.name; addLog('geloof', `Kerkscheuring: ${fullName(c)} breekt met ${rN(f)} en begint ${rN(g)}`, c.x, c.y, BIG(3.4), c.id); for (const p of t.people) if (p.faith === f.id && !p.prophet && chance(0.4)) { p.faith = g.id; p.dev = Math.max(p.dev, 50); p.sched = null; }
}
function faithDay() { const c = {}; for (const p of S.people) if (p.faith) c[p.faith] = (c[p.faith] || 0) + 1; for (const f of S.faiths.slice()) { f.n = c[f.id] || 0; f.peak = Math.max(f.peak, f.n); if (!f.n && S.time - f.from > DAY) { S.faiths.splice(S.faiths.indexOf(f), 1); S.fById.delete(f.id); for (const t of S.towns) if (t.faith === f.id) t.faith = 0; for (const r of S.realms) if (r.faith === f.id) r.faith = 0; for (const b of S.buildings) if (b.faith === f.id) b.faith = 0; if (f.peak > 6) addLog('ruine', `Niemand gelooft nog in ${rN(f)}`, 0, 0, 2); } } }

/* ---- priests ---- */
function wPriest(p, t) {
  const f = S.fById.get(p.faith); if (!f) { p.prophet = 0; setJob(p, 'zoek'); return wGather(p, t); } const b = doneB(t, 'temple') || doneB(t, 'shrine'), r = rnd();
  if (HN < 12 && (p.prophet || f.ten.missie > 0.45) && r < (p.prophet ? 0.08 : 0.018) * (0.4 + f.ten.missie) && t.fshare > 0.5 && t.people.length > 13 && !t.siege) { const c = S.towns.filter(o => o !== t && !o.siege && o.people.length > 4 && ((o.fcount && o.fcount[f.id]) || 0) / o.people.length < 0.4 && (!o.faith || chance(0.35)) && dist2(o.x, o.y, t.x, t.y) < 5600 && G.region[o.y * G.W + o.x] === G.region[t.y * G.W + t.x] && mayVisit(t, o)); if (c.length && startTrip(p, 'mission', pick(c), { n: 5 + rint(4) })) return true; }
  if (b && r < 0.5) { const d = doorOf(b); return go(p, d[0], d[1], 'service', b.id, 0) || goB2(p, b, 'service'); } return goPlaza(p, t, r < 0.85 ? 'preach' : 'plaza');
}
function missionStep(p) { const k = p.trip, b = S.tById.get(k.to); near(p.x, p.y, 5.5, false, q => { if (q.id !== p.id && q.faith !== p.faith) { if (sway(q, p.faith, (p.prophet ? 0.7 : 0.3) * (0.5 + p.cha))) p.skill = Math.min(1, p.skill + 0.02); } }); if (--k.n <= 0) { k.back = 1; if (b) { life(p, `verkondigde het geloof in ${b.name}`); if (fresh('zending' + b.id, 12)) { const f = S.fById.get(p.faith); if (f) addLog('geloof', `Zendeling ${p.name} brengt ${rN(f)} naar ${b.name}`, b.x, b.y, 1, p.id); } } } }
