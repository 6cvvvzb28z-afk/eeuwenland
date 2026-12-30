'use strict';
/* Realms: rulers, relations between peoples, trade, alliances, war and revolt. */

const realmOf2 = t => t && t.realm ? S.rById.get(t.realm) || null : null;
const realmOf = p => { const t = p.town && S.tById.get(p.town); if (t) return realmOf2(t); if (p.army) { const a = S.armies.find(q => q.id === p.army); return a ? S.rById.get(a.realm) || null : null; } return null; };
const townsOf = r => S.towns.filter(t => t.realm === r.id);
function realmPop(r) { let n = 0; for (const t of S.towns) if (t.realm === r.id) n += t.people.length; return n; }

/* how peoples feel about each other before anything has happened */
const AFF = [[18, 4, 6, -20, 10], [4, 18, -10, -32, 16], [6, -10, 18, -26, 6], [-20, -32, -26, 14, -16], [10, 16, 6, -16, 22]];
const affinity = (a, b) => AFF[a][b];

function nextColor() { const used = new Set(S.realms.map(r => r.color)); for (let k = 0; k < REALM_COLORS.length; k++) { const c = (S.colorN * 7 + k * 5) % REALM_COLORS.length; if (!used.has(c)) { S.colorN++; return c; } } return rint(REALM_COLORS.length); }
function newRealm(race, t, p, name) {
  const r = { id: S.nid++, name: name || realmName(race, t.name, p ? p.fam : ''), race, color: nextColor(), cap: t.id, ruler: 0, dyn: p ? p.fam : '', founded: S.time, era: t.era || 0, know: ERAS[t.era || 0].k, faith: 0, aggro: clamp(RACES[race].aggro * 0.65 + rnd() * 0.42, 0.03, 1), war: 0, alive: 1, flag: rint(6), day: dayNow(), pop: 0, peak: 0, settle: S.time + DAY * 5, lastWar: -1e9, rulers: 0, policy: {} };
  while (S.realms.some(q => q.name === r.name)) r.name = realmName(race, t.name + '', p ? p.fam : 'X') + (chance(0.3) ? ' II' : '');
  S.realms.push(r); S.rById.set(r.id, r); t.realm = r.id; t.orig = t.orig || r.id; if (p) crown(r, p); if (typeof govInit === 'function') govInit(r); addLog('kroon', `${r.name} is ontstaan`, t.x, t.y, 3); G.dirtyC = true; return r;
}
function crown(r, p) { r.ruler = p.id; r.rulers++; p.job = 'vorst'; p.sched = null; p.army = 0; p.trip = null; const t = S.tById.get(p.town); if (t) t.leader = p.id; life(p, `werd ${jobName(p)} van ${r.name}`); r.aggro = clamp(r.aggro * 0.5 + 0.5 * (RACES[r.race].aggro * 0.6 + (has(p, 'drift') ? 0.3 : 0) + (has(p, 'wreed') ? 0.35 : 0) + (has(p, 'ambitie') ? 0.2 : 0) - (has(p, 'vrede') ? 0.35 : 0) - (has(p, 'wijs') ? 0.1 : 0) + rnd() * 0.3), 0.02, 1); }
function succession(r, old) {
  if (typeof govSuccession === 'function' && govSuccession(r, old)) return;
  if (!r.alive) return; const inR = p => { const t = p && p.town && S.tById.get(p.town); return t && t.realm === r.id && !p.prophet; }; let c = null, how = '';
  if (old) { const ks = old.kids.map(k => S.pById.get(k.id)).filter(q => q && inR(q) && isAdult(q)).sort((a, b) => a.born - b.born); if (ks.length) { c = ks[0]; how = c.male ? 'zoon' : 'dochter'; } else { const s = S.people.find(q => q.fam === old.fam && inR(q) && isAdult(q) && !isOld(q)); if (s) { c = s; how = 'verwant'; } } }
  if (!c) { for (const t of townsOf(r)) for (const p of t.people) if (isAdult(p) && !p.prophet && !p.trip && !p.army) { const v = p.cha + (t.id === r.cap ? 0.3 : 0) + (has(p, 'ambitie') ? 0.3 : 0); if (!c || v > c.v0) { c = p; c.v0 = v; } } how = 'gekozen'; }
  if (!c) return; if (how === 'gekozen') { r.dyn = c.fam; } const cap = S.tById.get(r.cap); if (cap && c.town !== cap.id) joinTown(c, cap, true);
  crown(r, c); if (old) addLog('kroon', how === 'gekozen' ? `${fullName(c)} is gekozen tot ${jobName(c)} van ${r.name}` : `${fullName(c)}, ${how} van ${old.name}, is de nieuwe ${jobName(c)} van ${r.name}`, c.x, c.y, 2, c.id);
}

/* ------------------------------------------------------------------ relations: one record per pair */
const relKey = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a;
function rel(a, b) { const k = relKey(a, b); let r = S.rels.get(k); if (!r) { r = { a: Math.min(a, b), b: Math.max(a, b), v: 0, known: 0, war: 0, ally: 0, truce: 0, trade: 0, trades: 0, mods: [], since: S.time }; S.rels.set(k, r); } return r; }
const relIf = (a, b) => S.rels.get(relKey(a, b));
function addMod(a, b, n, v, d = 0.965) { const r = rel(a, b), m = r.mods.find(q => q.n === n); if (m) { m.v = clamp(m.v + v, -80, 80); m.d = d; } else { r.mods.push({ n, v, d }); if (r.mods.length > 9) { r.mods.sort((p, q) => Math.abs(q.v) - Math.abs(p.v)); r.mods.length = 9; } } return r; }
/* why two realms like or dislike each other; used by the simulation and shown to the player */
function relReasons(A1, B1) {
  const r = rel(A1.id, B1.id), o = [], add = (n, v) => { v = Math.round(v); if (v) o.push({ n, v }); };
  const af = affinity(A1.race, B1.race); add(A1.race === B1.race ? 'zelfde volk' : af > 0 ? 'volken liggen elkaar' : 'oude afkeer tussen volken', af);
  const fa = S.fById.get(A1.faith), fb = S.fById.get(B1.faith); if (fa && fb) { if (fa === fb) add('zelfde geloof', 18); else add('ander geloof', -(5 + Math.max(0, -fa.ten.open) * 11 + Math.max(0, -fb.ten.open) * 11 + Math.max(0, fa.ten.strijd + fb.ten.strijd) * 5) + Math.max(0, fa.ten.open + fb.ten.open) * 5); }
  if (r.border) add('grensgeschillen', -r.border * (5 + 9 * (A1.aggro + B1.aggro)));
  if (r.trade > 0.5) add('handel', Math.min(26, r.trade * 2.2));
  if (r.ally) add('bondgenoten', 16); if (r.foe) add('gezamenlijke vijand', 14);
  const pa = A1.pop, pb = B1.pop; if (Math.max(pa, pb) > 2.4 * Math.min(pa, pb) + 20) add(`angst voor de macht van ${pa > pb ? A1.name : B1.name}`, -8);
  const ra = S.pById.get(A1.ruler), rb = S.pById.get(B1.ruler); if (ra && rb) { const h = hash2(ra.id * 7 + rb.id * 7, 3) * 20 - 9 + (has(ra, 'charm') ? 4 : 0) + (has(rb, 'charm') ? 4 : 0) + (has(ra, 'wreed') ? -6 : 0) + (has(rb, 'wreed') ? -6 : 0); if (Math.abs(h) > 3) add(h > 0 ? 'vorsten kunnen het goed vinden' : 'vorsten mogen elkaar niet', h); }
  for (const m of r.mods) add(m.n, m.v); return o;
}
const relState = r => r.war ? 'oorlog' : r.ally ? 'bondgenoten' : r.v < -45 ? 'vijandig' : r.v < -15 ? 'gespannen' : r.v < 15 ? 'neutraal' : r.v < 45 ? 'vriendelijk' : 'hecht';

/* ------------------------------------------------------------------ once a day for every realm */
function realmDay(r) {
  r.day = dayNow(); const ts = townsOf(r); if (!ts.length) return checkRealm(r);
  r.pop = 0; r.adults = 0; r.sold = 0; for (const t of ts) for (const p of t.people) { r.pop++; if (isAdult(p) && !isOld(p)) { r.adults++; if (p.job === 'soldaat') r.sold++; } } r.peak = Math.max(r.peak, r.pop); r.arms = 0; for (const t of ts) r.arms += t.arms;
  if (!r.ruler || !S.pById.has(r.ruler)) { r.ruler = 0; succession(r, null); } if (!S.tById.has(r.cap) || S.tById.get(r.cap).realm !== r.id) { const b = ts.slice().sort((a, c) => c.people.length - a.people.length)[0]; r.cap = b.id; addLog('kroon', `${b.name} is de nieuwe hoofdstad van ${r.name}`, b.x, b.y, 2); }
  // knowledge and eras
  let sch = 0; for (const t of ts) { if (doneB(t, 'school')) sch++; } r.know += (Math.sqrt(r.adults) * 0.09 * (1 + sch * 0.12) + (ts.length > 1 ? 0.1 : 0)) * gov(r, 'know');
  if (r.era < ERAS.length - 1 && r.know >= ERAS[r.era + 1].k) { r.era++; for (const t of ts) t.era = r.era; const c = S.tById.get(r.cap); addLog('boek', `${r.name} betreedt de ${ERAS[r.era].n}`, c.x, c.y, 3); }
  const k = S.pById.get(r.ruler); if (k && k.faith && k.dev > 25 && k.faith !== r.faith) { const f = S.fById.get(k.faith); if (f) { r.faith = k.faith; addLog('geloof', `${cap1(jobName(k))} ${k.name} maakt ${f.name} het geloof van ${r.name}`, k.x, k.y, 2, k.id); } }
  if (r.faith && !S.fById.has(r.faith)) r.faith = 0;
  for (const o of S.realms) { if (o === r || !o.alive || o.id < r.id) continue; pairDay(r, o, ts); }
  r.war = 0; for (const w of S.wars) if (w.a === r.id || w.b === r.id) r.war++;
  // spread out when the villages get crowded
  if (S.time > r.settle && !r.war && S.people.length < S.cap * 0.92) { const c = ts.filter(t => t.people.length > 22 + ts.length * 2.5 && t.food > t.eat * 2 && t.day - Math.floor(t.founded / DAY) > 14).sort((a, b) => b.people.length - a.people.length)[0]; if (c && chance(0.3 * RACES[r.race].grow)) { r.settle = S.time + DAY * (sendSettlers(r, c) ? 7 + ts.length * 1.5 : 4) / gov(r, 'expand'); } }
  if (typeof govDay === 'function') govDay(r);
}
function pairDay(r, o, ts) {
  const L = rel(r.id, o.id), os = townsOf(o); if (!os.length) return; let md = 1e9, A1 = null, B1 = null; for (const a of ts) for (const b of os) { const d = dist2(a.x, a.y, b.x, b.y); if (d < md) { md = d; A1 = a; B1 = b; } } md = Math.sqrt(md); L.dist = md; L.reach = G.region[A1.y * G.W + A1.x] === G.region[B1.y * G.W + B1.x];
  if (!L.known) { if (md < 40 + r.era * 9 && (L.reach || md < 26)) { L.known = 1; L.since = S.time; const v = relReasons(r, o).reduce((s, q) => s + q.v, 0); L.v = clamp(v * 0.5, -40, 40); addLog('hand', `${r.name} ontmoet ${o.name}`, B1.x, B1.y, 2); } else return; }
  L.border = clamp((A1.rad + B1.rad + 7 - md) / 14, 0, 1); L.trade *= 0.965; for (const m of L.mods) m.v *= m.d; L.mods = L.mods.filter(m => Math.abs(m.v) > 1);
  L.foe = S.wars.some(w => { const ea = w.a === r.id ? w.b : w.b === r.id ? w.a : 0; return ea && ea !== o.id && S.wars.some(z => (z.a === o.id && z.b === ea) || (z.b === o.id && z.a === ea)); }) ? 1 : 0;
  const goal = clamp(relReasons(r, o).reduce((s, q) => s + q.v, 0), -100, 100); L.v = clamp(L.v + (goal - L.v) * 0.14, -100, 100);
  const R1 = S.pById.get(r.ruler), R2 = S.pById.get(o.ruler), kn = p => p ? `${jobName(p)} ${p.name}` : '?';
  if (L.war) { const w = S.wars.find(z => z.id === L.war); if (!w) L.war = 0; else warDay(w); return; }
  // small events keep things moving
  if (chance(0.03)) { if (L.v > 0 && chance(0.6)) { addMod(r.id, o.id, 'geschenken', 9); addLog('hand', `${r.name} stuurt geschenken naar ${o.name}`, A1.x, A1.y, 1); } else if (L.v < 5) { const n = pick(['belediging aan het hof', 'grensincident', 'gestolen vee', 'gebroken belofte']); addMod(r.id, o.id, n, -9); addLog('ruzie', `${cap1(n)}: ruzie tussen ${r.name} en ${o.name}`, B1.x, B1.y, 1); } }
  if (L.v > 34 && R1 && R2 && chance(0.02) && r.race === o.race) { const c1 = R1.kids.map(q => S.pById.get(q.id)).find(q => q && isAdult(q) && !q.spouse), c2 = R2.kids.map(q => S.pById.get(q.id)).find(q => q && isAdult(q) && !q.spouse && c1 && q.male !== c1.male); if (c1 && c2) { marry(c1, c2); addMod(r.id, o.id, 'koninklijk huwelijk', 28, 0.99); addLog('hart', `Koninklijk huwelijk: ${fullName(c1)} en ${fullName(c2)} verbinden ${r.name} en ${o.name}`, c1.x, c1.y, 3); const t = S.tById.get(R1.town); if (c2.town !== c1.town && t && !c2.army) joinTown(c2, t, true); } }
  if (!L.ally && L.v > 48 && chance(0.07)) { L.ally = 1; addLog('hand', `${r.name} en ${o.name} sluiten een bondgenootschap`, A1.x, A1.y, 3); } if (L.ally && L.v < 18 && chance(0.2)) { L.ally = 0; addLog('ruzie', `Het bondgenootschap tussen ${r.name} en ${o.name} is verbroken`, A1.x, A1.y, 2); }
  // war?
  if (L.v < -34 && !L.ally && S.time > L.truce && L.reach && md < 95) for (const [x, y] of chance(0.5) ? [[r, o], [o, r]] : [[o, r], [r, o]]) {
    if (x.adults < 9 || x.war > 1 || S.time - x.lastWar < DAY * 6) continue; const f = S.fById.get(x.faith), str = power(x) / Math.max(4, power(y)); if (str < 0.75 - x.aggro * 0.25) continue;
    const pr = 0.055 * x.aggro * (-L.v / 45) * clamp(str, 0.4, 2) * (1 + (f ? f.ten.strijd * 0.7 : 0)) * gov(x, 'war'); if (chance(pr)) { const why = relReasons(r, o).sort((a, b) => a.v - b.v)[0]; declareWar(x, y, why ? why.n : 'machtshonger'); break; }
  }
}
const power = r => (r.sold || 0) * (1 + r.era * 0.2) * 1.5 + (r.adults || 0) * 0.4 * RACES[r.race].str / 10 + (r.arms || 0) * 0.3;
function checkRealm(r) {
  if (!r.alive || S.towns.some(t => t.realm === r.id) || S.treks.some(k => k.realm === r.id && S.time < k.until)) return; r.alive = 0; r.ended = S.time; const k = S.pById.get(r.ruler); if (k) { k.job = k.town ? '' : 'nomad'; k.sched = null; life(k, `verloor de kroon van ${r.name}`); }
  for (const w of S.wars.slice()) if (w.a === r.id || w.b === r.id) endWar(w, 0); for (const a of S.armies.slice()) if (a.realm === r.id) disband(a);
  addLog('ruine', `${r.name} is niet meer (${Math.max(1, Math.round((S.time - r.founded) / YEAR))} jaar oud geworden)`, k ? k.x : 0, k ? k.y : 0, 3); const i = S.realms.indexOf(r); if (i >= 0) S.realms.splice(i, 1); S.rById.delete(r.id); S.fallen = (S.fallen || 0) + 1; for (const [key, L] of S.rels) if (L.a === r.id || L.b === r.id) S.rels.delete(key); G.dirtyC = true;
}

/* ------------------------------------------------------------------ war */
function declareWar(a, b, why) {
  const L = rel(a.id, b.id); if (L.war || a === b) return null; const w = { id: S.nid++, a: a.id, b: b.id, start: S.time, why, la: 0, lb: 0, ta: 0, tb: 0, next: S.time + DAY * 0.3 }; L.known = 1; L.war = w.id; L.ally = 0; L.trade *= 0.3; S.wars.push(w); a.war++; b.war++; a.lastWar = b.lastWar = S.time; addMod(a.id, b.id, 'oorlog', -30, 0.985);
  const c = S.tById.get(b.cap) || { x: 0, y: 0 }; addLog('zwaard', `${a.name} verklaart de oorlog aan ${b.name}. Reden: ${why}`, c.x, c.y, 3);
  for (const o of S.realms) { if (o === a || o === b || !o.alive) continue; const la = relIf(o.id, a.id), lb = relIf(o.id, b.id); if (lb && lb.ally && !(la && (la.ally || la.war)) && chance(0.5) && o.adults > 8) { addLog('zwaard', `${o.name} schiet bondgenoot ${b.name} te hulp`, c.x, c.y, 2); const w2 = declareWar2(o, a, 'trouw aan een bondgenoot'); if (w2) w2.aid = 1; } }
  return w;
}
function declareWar2(a, b, why) { const L = rel(a.id, b.id); if (L.war) return null; const w = { id: S.nid++, a: a.id, b: b.id, start: S.time, why, la: 0, lb: 0, ta: 0, tb: 0, next: S.time + DAY * 0.5 }; L.known = 1; L.war = w.id; L.ally = 0; S.wars.push(w); a.war++; b.war++; a.lastWar = b.lastWar = S.time; addMod(a.id, b.id, 'oorlog', -18, 0.985); return w; }
function warDay(w) {
  const a = S.rById.get(w.a), b = S.rById.get(w.b); if (!a || !b) return endWar(w, 0); const days = (S.time - w.start) / DAY;
  for (const [x, y] of [[a, b], [b, a]]) { if (S.armies.some(q => q.realm === x.id && q.foe === y.id) || S.time - (w.lastCap || -1e9) < DAY * 5) continue; const eager = x === a ? 0.6 : 0.35 + x.aggro * 0.3; if (days < 0.3 || !chance(eager)) continue; if (power(x) > power(y) * 0.5) raiseArmy(x, y, w); }
  const tired = days * 0.035 + (w.la + w.lb) / Math.max(12, a.adults + b.adults) * 1.6 + (w.ta + w.tb) * 0.4 - (a.aggro + b.aggro) * 0.12; if (days > 2.5 && chance(clamp(tired - 0.18, 0, 0.55))) endWar(w, 1);
}
function endWar(w, tell) {
  const i = S.wars.indexOf(w); if (i >= 0) S.wars.splice(i, 1); const L = relIf(w.a, w.b); if (L) { L.war = 0; L.truce = S.time + YEAR * (4 + rnd() * 7); addMod(w.a, w.b, 'oude oorlogswonden', -22, 0.975); L.mods = L.mods.filter(m => m.n !== 'oorlog'); }
  const a = S.rById.get(w.a), b = S.rById.get(w.b); if (a) a.war = Math.max(0, a.war - 1); if (b) b.war = Math.max(0, b.war - 1); for (const q of S.armies.slice()) if ((q.realm === w.a && q.foe === w.b) || (q.realm === w.b && q.foe === w.a)) disband(q);
  if (tell && a && b) { const c = S.tById.get(b.cap) || { x: 0, y: 0 }; const win = w.ta > w.tb ? a : w.tb > w.ta ? b : null; if (win) { const lo = win === a ? b : a, tl = S.tById.get(lo.cap), tw = S.tById.get(win.cap); if (tl && tw) { const g = Math.floor(tl.gold * 0.5); tl.gold -= g; tw.gold += g; } } addLog('duif', win ? `Vrede: ${win.name} wint de oorlog van ${win === a ? b.name : a.name} (${w.la + w.lb} gevallenen)` : `${a.name} en ${b.name} sluiten vrede (${w.la + w.lb} gevallenen)`, c.x, c.y, 3); }
}
function raiseArmy(r, foe, w) {
  const cap = S.tById.get(r.cap); if (!cap) return; let tgt = null, bd = 1e9, src = null; for (const t of townsOf(foe)) for (const s of townsOf(r)) { if (G.region[t.y * G.W + t.x] !== G.region[s.y * G.W + s.x]) continue; const d = dist2(t.x, t.y, s.x, s.y) - s.people.length * 6 + (t.id === foe.cap ? 200 : 0); if (d < bd) { bd = d; tgt = t; src = s; } } if (!tgt) return;
  const c = []; for (const t of townsOf(r)) { if (t !== src && dist2(t.x, t.y, src.x, src.y) > 3600) continue; for (const p of t.people) { if (!isAdult(p) || isOld(p) || p.army || p.trip || p.preg || p.sick || p.prophet || p.job === 'priest' || p.job === 'leider' || p.job === 'genees') continue; if (p.job === 'vorst' && !(p.brave > 0.6 || has(p, 'ambitie'))) continue; const v = (p.job === 'soldaat' ? 4 : 0) + p.brave + p.skill + (has(p, 'sterk') ? 0.6 : 0) - (has(p, 'vrede') ? 1.5 : 0) + (p.male ? 0.25 : 0) + (p.job === 'vorst' ? 3 : 0); if (v > 0.5) c.push([v, p]); } }
  c.sort((a, b) => b[0] - a[0]); const n = Math.min(c.length, Math.round(clamp(r.adults * (0.2 + r.aggro * 0.16), 5, 70))); if (n < 5) return; const path = findPath(src.x, src.y, tgt.x, tgt.y, 26000, 8); if (!path || path.length < 2) { const L = rel(r.id, foe.id); L.reach = false; return; }
  const last = path[path.length - 1]; if (dist2(last % G.W, (last / G.W) | 0, tgt.x, tgt.y) > 200) return;
  const a = { id: S.nid++, realm: r.id, foe: foe.id, war: w.id, tgt: tgt.id, src: src.id, mx: src.x, my: src.y, state: 'muster', t0: S.time, n0: n, ppl: [], path, x: src.x, y: src.y, cap: 0, kills: 0 }; let arm = 0; for (const t of townsOf(r)) arm += t.arms; S.armies.push(a);
  for (let i = 0; i < n; i++) { const p = c[i][1]; p.army = a.id; p.foe = p.foeA = 0; p.path = null; p.g = ''; p.t = rnd(); p.cn = 0; p.armed = arm-- > 0 ? 1 : 0; a.ppl.push(p.id); if (p.rs >= 0) { if (G.resv[p.rs] === p.id) G.resv[p.rs] = 0; p.rs = -1; } p.inside = 0; }
  addLog('zwaard', `Een leger van ${n} uit ${src.name} trekt op tegen ${tgt.name}`, src.x, src.y, 2);
}
function disband(a) { const i = S.armies.indexOf(a); if (i >= 0) S.armies.splice(i, 1); for (const id of a.ppl) { const p = S.pById.get(id); if (p && p.army === a.id) { p.army = 0; p.foe = p.foeA = 0; p.path = null; p.g = ''; p.t = 0.3 + rnd(); if (!p.town || !S.tById.has(p.town)) { p.town = 0; p.job = 'nomad'; } else life(p, 'keerde terug van de oorlog'); p.sched = null; } } }
const atWar = (a, b) => { const L = a && b && relIf(a, b); return !!(L && L.war); };
function sideOf(p) { if (p.army) { const a = S.armies.find(q => q.id === p.army); return a ? a.realm : 0; } const t = p.town && S.tById.get(p.town); return t ? t.realm : 0; }
/* soldiers only fight people who fight: villagers run and hide */
function hostile(p, q) { if (q.dead || q.inside || !(q.army || q.job === 'soldaat' || q.foe)) return false; if (!isAdult(q)) return false; const a = sideOf(p), b = sideOf(q); return a !== b && atWar(a, b); }
function armyThink(p) {
  const a = S.armies.find(q => q.id === p.army); if (!a) { p.army = 0; return; } p.sat = Math.max(p.sat, 30);
  if (a.state !== 'home') { const e = nearest(p.x, p.y, a.state === 'attack' ? 10 : 6, false, q => hostile(p, q)); if (e) { p.foe = e.id; return; } }
  if (a.state === 'muster') { if (dist2(p.x, p.y, a.mx, a.my) > 20) { if (go(p, clamp(a.mx + rint(5) - 2, 0, G.W - 1), clamp(a.my + rint(5) - 2, 0, G.H - 1), 'muster', 0, 1, 5000)) return; } p.g = 'muster'; act(p, A.GUARD, 1 + rnd()); return; }
  if (a.state === 'march') { const t = S.tById.get(a.tgt); if (t && go(p, t.x, t.y, 'march', 0, 7, 9000)) return; p.g = 'march'; act(p, A.GUARD, 1); return; }
  if (a.state === 'attack') { const t = S.tById.get(a.tgt); if (t) { if (dist2(p.x, p.y, t.x, t.y) > 30) { if (go(p, clamp(t.x + rint(7) - 3, 0, G.W - 1), clamp(t.y + rint(7) - 3, 0, G.H - 1), 'march', 0, 1, 4000)) return; } } p.g = 'march'; act(p, A.GUARD, 0.7 + rnd()); return; }
  p.army = 0;
}
function armyTick(a, dt) {
  const t = S.tById.get(a.tgt), R = S.rById.get(a.realm); let n = 0, sx = 0, sy = 0, close = 0; a.ppl = a.ppl.filter(id => { const p = S.pById.get(id); return p && p.army === a.id; }); for (const id of a.ppl) { const p = S.pById.get(id); n++; sx += p.x; sy += p.y; if (dist2(p.x, p.y, a.mx, a.my) < 40) close++; }
  if (!n || !R) return disband(a); a.x = sx / n; a.y = sy / n; const w = S.wars.find(q => q.id === a.war); if (!w || S.time - a.t0 > DAY * 7) return disband(a);
  if (n < Math.max(2, a.n0 * 0.3)) { addLog('zwaard', `Het leger van ${R.name} slaat op de vlucht`, a.x, a.y, 2); addMod(a.realm, a.foe, 'verslagen leger', -5); return disband(a); }
  if (a.state === 'muster') { if (close >= n * 0.75 || S.time - a.t0 > DAY * 0.7) { a.state = 'march'; for (const id of a.ppl) { const p = S.pById.get(id); if (p.foe) continue; const q = findPath(p.x, p.y, a.mx, a.my, 3000, 3); if (!q) continue; p.path = q.concat(a.path); p.pi = 0; p.g = 'march'; p.act = A.WALK; p.inside = 0; const e = a.path[a.path.length - 1]; p.tx = e % G.W; p.ty = (e / G.W) | 0; p.tn = 6; p.tries = 0; } } return; }
  if (!t || t.realm !== a.foe) { // target gone or already taken: next one, or home
    const nx = S.towns.filter(q => q.realm === a.foe && G.region[q.y * G.W + q.x] === G.region[(a.y | 0) * G.W + (a.x | 0)]).sort((p, q) => dist2(p.x, p.y, a.x, a.y) - dist2(q.x, q.y, a.x, a.y))[0]; if (nx && n > a.n0 * 0.6 && n > 6 && !a.second) { a.second = 1; a.tgt = nx.id; a.state = 'march'; a.cap = 0; for (const id of a.ppl) { const p = S.pById.get(id); if (!p.foe) { p.path = null; p.g = ''; p.t = rnd(); } } return; } return disband(a);
  }
  // marching soldiers look around for the enemy
  a.scan = (a.scan || 0) - dt; if (a.scan <= 0) { a.scan = 0.7; for (const id of a.ppl) { const p = S.pById.get(id); if (!p.foe && p.path && a.state !== 'muster') { const e = nearest(p.x, p.y, 6, false, q => hostile(p, q)); if (e) { p.foe = e.id; p.path = null; p.g = ''; } } } }
  let at = 0; for (const id of a.ppl) { const p = S.pById.get(id); if (dist2(p.x, p.y, t.x, t.y) < 170) at++; }
  if (a.state === 'march' && at >= Math.max(2, n * 0.4)) { a.state = 'attack'; addLog('zwaard', `${R.name} valt ${t.name} aan`, t.x, t.y, 3); for (const id of a.ppl) { const p = S.pById.get(id); if (!p.foe) { p.path = null; p.g = ''; p.t = rnd() * 0.5; } } }
  if (at > 0) { t.alarm = S.time + DAY * 0.12; if (a.state === 'attack') { let def = 0; near(t.x, t.y, 11, false, q => { if (q.town === t.id && !q.inside && (q.job === 'soldaat' || q.foe || q.army) && isAdult(q)) def++; }); near(t.x, t.y, 11, false, q => { if (q.army && q.army !== a.id && sideOf(q) === t.realm) def++; }); if (!def && at >= 2) { a.cap += dt; if (a.cap > 24) capture(t, R, a, w); } else a.cap = Math.max(0, a.cap - dt * 0.5); if (R.race === RACE_ORC || R.aggro > 0.75) { if (chance(0.03 * dt)) { const b = pick(t.blds); if (b && b.type !== 'fire' && b.prog >= 1) ignite((b.y + (b.h >> 1)) * G.W + b.x + (b.w >> 1)); } } } }
}
function capture(t, R, a, w) {
  const old = S.rById.get(t.realm); t.realm = R.id; t.captured = S.time + DAY * 8; t.loyal = 24 + (R.race === t.race ? 12 : 0) + (R.faith && R.faith === t.faith ? 10 : 0); t.alarm = 0; if (w) { if (w.a === R.id) w.ta++; else w.tb++; }
  addLog('vlag', `${R.name} verovert ${t.name}${old ? ' op ' + old.name : ''}`, t.x, t.y, 3); fx('done', t.x, t.y); const src = a && S.tById.get(a.src); if (src) { for (const k of ['food', 'gold', 'iron']) { const g = Math.floor(t[k] * 0.35); t[k] -= g; give(src, k, g); } }
  for (const p of t.people.slice()) { if (p.army) { continue; } if (p.job === 'vorst') { life(p, `werd van de troon gestoten door ${R.name}`); if (old && old.ruler === p.id) old.ruler = 0; p.job = ''; p.sched = null; } else life(p, `leefde voortaan onder ${R.name}`); if (isAdult(p) && !isOld(p) && old && S.towns.some(q => q.realm === old.id) && chance(R.race === t.race ? 0.12 : 0.3)) { const s = S.towns.filter(q => q.realm === old.id && G.region[q.y * G.W + q.x] === G.region[t.y * G.W + t.x])[0]; if (s) { leaveTown(p); p.wait = 0; life(p, `vluchtte uit ${t.name}`); } } }
  t.leader = 0; G.dirtyC = true; if (old) { if (old.cap === t.id) { const b = townsOf(old).sort((x, y) => y.people.length - x.people.length)[0]; if (b) { old.cap = b.id; if (!old.ruler) succession(old, null); } } checkRealm(old); } if (a) { a.state = 'march'; a.cap = 0; a.second = 1; } if (w) w.lastCap = S.time;
}

/* ------------------------------------------------------------------ unrest and independence */
function loyalty(t, R) {
  if (!R) return; const c = S.tById.get(R.cap), far = c ? dist(c.x, c.y, t.x, t.y) : 30; let m = 0; for (const p of t.people) m += p.mood; m /= Math.max(1, t.people.length); const k = S.pById.get(R.ruler);
  const goal = t.id === R.cap ? 88 : (46 + (m - 50) * 0.5 + (R.race === t.race ? 14 : -10) + (R.faith && t.faith ? (R.faith === t.faith ? 10 : -9) : 0) - far * 0.34 - townsOf(R).length * 1.1 + (k ? k.cha * 14 - 5 : -8) + (R.war ? 4 : 0) + Math.min(10, (S.time - t.founded) / YEAR * -0.08) + (doneB(t, 'tower') ? 3 : 0) - (t.captured > S.time ? 12 : 0)) + gov(R, 'loyal');     // points, not a factor
  t.loyal = clamp(t.loyal + (goal - t.loyal) * 0.1, 0, 100); if (t.id === R.cap || t.loyal > 23 || t.people.length < 12 || R.war > 1 || !chance(0.12)) return; revolt(t, R);
}
function revolt(t, R) {
  const o = t.orig && t.orig !== R.id && S.rById.get(t.orig); if (o && o.alive) { t.realm = o.id; t.loyal = 65; addLog('vlag', `${t.name} komt in opstand en keert terug naar ${o.name}`, t.x, t.y, 3); addMod(o.id, R.id, 'opstand', -18); G.dirtyC = true; checkRealm(R); return; }
  let c = null; for (const p of t.people) if (isAdult(p) && !p.army && !p.trip && !p.prophet && (!c || p.cha + p.brave > c.cha + c.brave)) c = p; if (!c) return; const r = newRealm(t.race, t, c); r.era = R.era; r.know = R.know * 0.9; r.faith = c.faith || 0; t.loyal = 82; t.orig = r.id; t.captured = 0; const L = addMod(r.id, R.id, 'afscheiding', -34); L.known = 1; L.v = -30;
  addLog('vlag', `Opstand! ${t.name} scheidt zich af van ${R.name} onder leiding van ${fullName(c)}`, t.x, t.y, 3, c.id); if (chance(R.aggro * 0.8)) declareWar(R, r, 'de opstand neerslaan');
}

/* ------------------------------------------------------------------ trade between villages */
function findPartners(t) {
  t.partners = []; for (const o of S.towns) { if (o === t || o.people.length < 5) continue; const d = dist(t.x, t.y, o.x, o.y); if (d > 70 + t.era * 10 || G.region[t.y * G.W + t.x] !== G.region[o.y * G.W + o.x]) continue; if (t.noway[o.id] > S.time) continue; if (o.realm !== t.realm) { const L = relIf(t.realm, o.realm); if (!L || !L.known || L.war || L.v < -38) continue; } t.partners.push({ id: o.id, d }); }
  t.partners.sort((a, b) => a.d - b.d); if (t.partners.length > 7) t.partners.length = 7;
}
const PRICE = { food: 1, wood: 1, stone: 1.4, iron: 3, gold: 7, tools: 4 };
function wTrade(p, t) {
  if (!t.partners.length) return false; const q = t.partners[Math.min(t.partners.length - 1, (rnd() * rnd() * t.partners.length * 1.3) | 0)], o = S.tById.get(q.id); if (!o) return false; let bk = '', bs = 0.1; for (const k in PRICE) { if (k === 'gold') continue; const a = t[k] / t.cap, b = o[k] / o.cap; if (t[k] >= 6 && a - b > bs) { bs = a - b; bk = k; } } if (!bk) { if (t.gold >= 3 && o.food > o.eat * 6 && t.food < t.eat * 4) bk = 'gold'; else return false; }
  const n = Math.max(2, Math.floor(Math.min(bk === 'gold' ? 3 : 18, t[bk] * 0.3))); t[bk] -= n; p.trip = { k: 'trade', to: o.id, from: t.id, good: bk, n, back: 0, until: S.time + DAY * 4 }; p.sat = Math.max(p.sat, 80); p.oth = 0; const c = doneB(o, 'market') || o.blds[0]; if (!c || !go(p, doorOf(c)[0], doorOf(c)[1], 'trade', o.id, 2, 9000)) { t[bk] += n; p.trip = null; t.noway[o.id] = S.time + DAY * 12; return false; } p.oth = 0; return true;
}
function tripThink(p) {
  const k = p.trip; p.sat = Math.max(p.sat, 35); if (!k || S.time > k.until) { p.trip = null; p.cn = 0; return; }
  if (k.k === 'mission') return missionThink(p); const home = S.tById.get(k.from), to = S.tById.get(k.to); if (!home) { p.trip = null; return; }
  if (k.back || !to || (to.realm !== home.realm && atWar(to.realm, home.realm))) { k.back = 1; if (go(p, home.x, home.y, 'tradeBack', home.id, 2, 9000)) return; p.trip = null; return; } if (!go(p, to.x, to.y, 'trade', to.id, 2, 9000)) { k.back = 1; act(p, A.IDLE, 1); }
}
function tradeArrive(p) {
  const k = p.trip; if (!k) return; const a = S.tById.get(k.from), b = S.tById.get(k.to); if (!a || !b) { k.back = 1; return; } if (k.back) return; k.back = 1; give(b, k.good, k.n); const val = k.n * PRICE[k.good]; let bk = '', bs = -9; for (const g in PRICE) { if (g === k.good) continue; const s = b[g] / b.cap - a[g] / a.cap + (g === 'gold' ? 0.05 : 0); if (b[g] >= 2 && s > bs) { bs = s; bk = g; } } k.good2 = bk; k.n2 = bk ? Math.max(1, Math.floor(Math.min(b[bk] * 0.3, val / PRICE[bk]))) : 0; if (bk) b[bk] -= k.n2;
  a.trades++; b.trades++; S.trades = (S.trades || 0) + 1; p.skill = Math.min(1, p.skill + 0.05); fx('coin', p.x, p.y); if (a.realm !== b.realm) { const L = rel(a.realm, b.realm); L.trade = Math.min(14, L.trade + 1.1 * (gov(S.rById.get(a.realm), 'trade') + gov(S.rById.get(b.realm), 'trade')) / 2); L.trades++; if (L.trades === 1) { const A1 = S.rById.get(a.realm), B1 = S.rById.get(b.realm); if (A1 && B1) addLog('munt', `Eerste handel tussen ${A1.name} en ${B1.name}: ${RES[k.good]} voor ${bk ? RES[bk] : 'beloften'}`, b.x, b.y, 2, p.id); } const A1 = S.rById.get(a.realm), B1 = S.rById.get(b.realm); if (A1 && B1) { const m = Math.max(A1.know, B1.know); A1.know += (m - A1.know) * 0.012; B1.know += (m - B1.know) * 0.012; } }
  if (p.faith) near(p.x, p.y, 4, false, q => { if (q.town === b.id) sway(q, p.faith, 0.04); }); else if (b.faith && chance(0.12)) sway(p, b.faith, 0.5); const q = nearest(p.x, p.y, 4, false, z => z.town === b.id && !z.inside); if (q) bond(p, q, 1);
  if (!go(p, a.x, a.y, 'tradeBack', a.id, 2, 9000)) act(p, A.IDLE, 1);
}
function tradeHome(p) { const k = p.trip; p.trip = null; const a = k && S.tById.get(k.from); if (!a) return; if (k.n2) give(a, k.good2, k.n2); if (!k.n2 && !k.good2) { /* came back empty handed */ } if (p.town === a.id && chance(0.12)) life(p, `maakte een handelsreis${S.tById.get(k.to) ? ' naar ' + S.tById.get(k.to).name : ''}`); }
const needArms = t => { const R = realmOf2(t); return R && (R.war || R.sold > R.arms) && t.arms < 30; };
