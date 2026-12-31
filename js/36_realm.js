'use strict';
/* Realms: rulers, relations between peoples, trade, tribute, alliances, war and revolt. */

const realmOf2 = t => t && t.realm ? S.rById.get(t.realm) || null : null;
const realmOf = p => { const t = p.town && S.tById.get(p.town); if (t) return realmOf2(t); const a = p.army && S.aById.get(p.army); return a ? S.rById.get(a.realm) || null : null; };
const townsOf = r => S.towns.filter(t => t.realm === r.id);
function realmPop(r) { let n = 0; for (const t of S.towns) if (t.realm === r.id) n += t.people.length; return n; }

/* how peoples feel about each other before anything has happened */
const AFF = [[18, 4, 6, -20, 10], [4, 18, -10, -32, 16], [6, -10, 18, -26, 6], [-20, -32, -26, 14, -16], [10, 16, 6, -16, 22]];
const affinity = (a, b) => AFF[a][b];

function nextColor() { const used = new Set(S.realms.map(r => r.color)); for (let k = 0; k < REALM_COLORS.length; k++) { const c = (S.colorN * 7 + k * 5) % REALM_COLORS.length; if (!used.has(c)) { S.colorN++; return c; } } return rint(REALM_COLORS.length); }
/* mini = 1: a hermit or one family; no crown, no politics */
function newRealm(race, t, p, name, mini) {
  const r = { id: S.nid++, name: name || realmName(race, t.name, p ? p.fam : ''), race, color: nextColor(), cap: t.id, ruler: 0, dyn: p ? p.fam : '', founded: S.time, since: S.time, era: t.era || 0, know: ERAS[t.era || 0].k, faith: 0, faithT: -1e9, aggro: clamp(RACES[race].aggro * 0.65 + rnd() * 0.42, 0.03, 1), war: 0, alive: 1, flag: rint(6), day: dayNow(), pop: 0, peak: 0, adults: 0, sold: 0, arms: 0, settle: S.time + DAY * 8, lastWar: -1e9, raidT: S.time + YEAR * (6 + rnd() * 9), rulers: 0, policy: {}, polT: S.time + YEAR * (6 + rnd() * 8), mini: mini ? 1 : 0 };
  let g = 0; while (S.realms.some(q => q.name === r.name)) { r.name = realmName(race, t.name, p ? p.fam : 'X') + (g++ > 3 ? ' ' + ['II', 'III', 'IV', 'V', 'VI', 'VII'][(g - 4) % 6] : ''); if (g > 12) break; }
  S.realms.push(r); S.rById.set(r.id, r); t.realm = r.id; t.orig = t.orig || r.id; r.pop = t.people.length;
  if (mini) { if (p) { r.ruler = p.id; t.leader = p.id; p.job = 'leider'; p.sched = null; } } else if (p) crown(r, p); if (typeof govInit === 'function') govInit(r); if (!mini) addLog('kroon', `${RN(r)} is ontstaan`, t.x, t.y, 2); G.dirtyC = true; return r;
}
function crown(r, p) { r.ruler = p.id; r.rulers++; r.since = S.time; p.job = 'vorst'; p.sched = null; p.army = 0; p.trip = null; p.path = null; p.g = ''; const t = S.tById.get(p.town); if (t) t.leader = p.id; life(p, `werd ${jobName(p)} van ${rN(r)}`); granted(p, 'hoofd', 'kreeg de leiding, zoals altijd gedroomd'); r.aggro = clamp(r.aggro * 0.5 + 0.5 * (RACES[r.race].aggro * 0.6 + (has(p, 'drift') ? 0.3 : 0) + (has(p, 'wreed') ? 0.35 : 0) + (has(p, 'ambitie') ? 0.2 : 0) - (has(p, 'vrede') ? 0.35 : 0) - (has(p, 'wijs') ? 0.1 : 0) + rnd() * 0.3), 0.02, 1); }
function succession(r, old) {
  if (r.mini) { const t = S.tById.get(r.cap), k = t && t.people.filter(p => isAdult(p) && p !== old).sort((a, b) => a.born - b.born)[0]; r.ruler = k ? k.id : 0; if (k) { t.leader = k.id; k.job = 'leider'; k.sched = null; } return; }
  if (typeof govSuccession === 'function' && r.alive && govSuccession(r, old)) return;
  if (!r.alive) return; const inR = p => { const t = p && p !== old && p.town && S.tById.get(p.town); return t && t.realm === r.id && !p.prophet; }; let c = null, how = '';
  if (old) { const ks = old.kids.map(k => S.pById.get(k.id)).filter(q => q && inR(q) && isAdult(q)).sort((a, b) => a.born - b.born); if (ks.length) { c = ks[0]; how = c.male ? 'zoon' : 'dochter'; } else { const s = S.people.find(q => q.fam === old.fam && inR(q) && isAdult(q) && !isOld(q)); if (s) { c = s; how = 'verwant'; } } }
  if (!c) { let bv = -9; for (const t of townsOf(r)) for (const p of t.people) if (isAdult(p) && inR(p) && !p.trip && !p.army) { const v = p.cha + (t.id === r.cap ? 0.3 : 0) + (has(p, 'ambitie') ? 0.3 : 0) - (isOld(p) ? 0.5 : 0); if (v > bv) { bv = v; c = p; } } how = 'gekozen'; }
  if (!c) return; if (how === 'gekozen') r.dyn = c.fam; const cap = S.tById.get(r.cap); if (cap && c.town !== cap.id) joinTown(c, cap, true);
  crown(r, c); if (old) addLog('kroon', how === 'gekozen' ? `${fullName(c)} is gekozen tot ${jobName(c)} van ${rN(r)}` : `${fullName(c)}, ${how} van ${old.name}, is de nieuwe ${jobName(c)} van ${rN(r)}`, c.x, c.y, 2, c.id);
}

/* ------------------------------------------------------------------ relations: one record per pair */
const relKey = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a;
function rel(a, b) { const k = relKey(a, b); let r = S.rels.get(k); if (!r) { r = { a: Math.min(a, b), b: Math.max(a, b), v: 0, known: 0, war: 0, ally: 0, truce: 0, trade: 0, trades: 0, mods: [], since: S.time, raid: 0, trib: null }; S.rels.set(k, r); } return r; }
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
  const pa = A1.pop, pb = B1.pop; if (Math.max(pa, pb) > 2.4 * Math.min(pa, pb) + 20) add(`angst voor de macht van ${rN(pa > pb ? A1 : B1)}`, -Math.min(20, 6 + Math.max(pa, pb) / 40));
  const ra = S.pById.get(A1.ruler), rb = S.pById.get(B1.ruler); if (ra && rb) { const h = (hash2(ra.id * 7 + rb.id * 7, 3) * 20 - 9) * (A1.race === B1.race ? 1.7 : 1) + (has(ra, 'charm') ? 4 : 0) + (has(rb, 'charm') ? 4 : 0) + (has(ra, 'wreed') ? -6 : 0) + (has(rb, 'wreed') ? -6 : 0); if (Math.abs(h) > 3) add(h > 0 ? 'leiders kunnen het goed vinden' : 'leiders mogen elkaar niet', h); }
  if (r.tide) add(r.tide > 0 ? 'oude vriendschap' : 'oud zeer', r.tide); if (r.trib) add('schatplicht', -9); if (pol(A1, 'handel') || pol(B1, 'handel')) add('open grenzen', 6); if (pol(A1, 'dicht') || pol(B1, 'dicht')) add('gesloten grenzen', -6);
  for (const m of r.mods) add(m.n, m.v); return o;
}
const relState = r => r.war ? 'oorlog' : r.ally ? 'bondgenoten' : r.v < -45 ? 'vijandig' : r.v < -15 ? 'gespannen' : r.v < 15 ? 'neutraal' : r.v < 45 ? 'vriendelijk' : 'hecht';

/* ------------------------------------------------------------------ once a day for every realm */
function realmDay(r) {
  r.day = dayNow(); const ts = townsOf(r); if (!ts.length) return checkRealm(r);
  r.pop = 0; r.adults = 0; r.sold = 0; r.arms = 0; for (const t of ts) { r.arms += t.arms; for (const p of t.people) { r.pop++; if (isAdult(p) && !isOld(p)) { r.adults++; if (p.job === 'soldaat') r.sold++; } } } r.peak = Math.max(r.peak, r.pop);
  if (!r.ruler || !S.pById.has(r.ruler)) { r.ruler = 0; succession(r, null); } if (!S.tById.has(r.cap) || S.tById.get(r.cap).realm !== r.id) { const b = ts.slice().sort((a, c) => c.people.length - a.people.length)[0]; r.cap = b.id; if (!r.mini) addLog('kroon', `${b.name} is de nieuwe hoofdstad van ${rN(r)}`, b.x, b.y, 2); }
  r.tn = ts.length; if (r.mini) return; if (joinIn(r, ts)) return; const cap = seatOf(r, ts); { let e = 0; for (const t of ts) if (t !== cap) e += t.eat; r.load = e ? clamp(cap.eat * 0.55 / e, 0, 0.8) : 0; }      // load: how much extra the villages grow for the city
  // knowledge and eras
  let sch = 0; for (const t of ts) if (doneB(t, 'school')) sch++; r.know += (Math.pow(r.adults, 0.42) * 0.11 * (1 + sch * 0.12) + (ts.length > 1 ? 0.1 : 0)) * gov(r, 'know') * (pol(r, 'school') ? 1.7 : 1);
  if (r.era < ERAS.length - 1 && r.know >= ERAS[r.era + 1].k) { r.era++; for (const t of ts) t.era = r.era; const first = !S.inv['e' + r.era]; if (first) S.inv['e' + r.era] = { t: S.time, r: r.name }; addLog('boek', first ? `${RN(r)} betreedt de ${ERAS[r.era].n}, als eerste van alle volken` : `${RN(r)} betreedt de ${ERAS[r.era].n}`, cap.x, cap.y, first ? BIG(6) : 2); }
  courtFaith(r, cap); if (r.faith && !S.fById.has(r.faith)) r.faith = 0;
  for (const o of S.realms) { if (o === r || !o.alive || o.id < r.id || o.mini) continue; pairDay(r, o, ts); }
  r.war = 0; for (const w of S.wars) if (w.a === r.id || w.b === r.id) r.war++;
  if (pol(r, 'belasting')) { let g = 0; for (const t of ts) { const q = t.people.length * 0.03; t.loyal = Math.max(0, t.loyal - 0.5); g += q; } cap.gold = Math.min(maxOf(cap, 'gold') * 1.5, cap.gold + g); }
  rulerMind(r, ts, cap); if ((r.day + r.id) % 14 === 0) specialise(r, ts); if (r.pop > 30 && CN < 3 && !r.war && S.time > (r.expT || r.founded + YEAR * (9 + r.id % 11))) { r.expT = S.time + YEAR * (4 + rnd() * 6); sendExplorer(r, cap); }
  // spread out when the villages get crowded; when the ruler is unloved a group may go its own way
  if (S.time > r.settle && !r.war && CN < 2 && S.people.length < S.cap * 0.93) { const eager = pol(r, 'kolonie') ? 0.75 : 1, full = r.pop > (ts.length === 1 ? 40 : ts.length === 2 ? 84 : ts.length * (46 + ts.length * 5) + 14) * eager, c = full && ts.filter(t => t.people.length > (ts.length < 3 ? 30 : 34) && t.food > t.eat * 1.5 && !t.siege && !(t.fever > S.time) && S.time - t.founded > YEAR * 4).sort((a, b) => b.people.length / (b === cap ? 2 : 1) - a.people.length / (a === cap ? 2 : 1))[0]; if (c && chance(0.2 * RACES[r.race].grow * gov(r, 'expand') / eager)) r.settle = S.time + DAY * (sendSettlers(r, c) ? (8 + ts.length * 2) * eager : 5); }
  if (typeof govDay === 'function') govDay(r); drillDay(r);
}
/* the ruler lives in the capital; when another town has become far larger the court moves there */
function seatOf(r, ts) {
  const cap = S.tById.get(r.cap); if (ts.length < 2 || r.war || S.time < (r.seatT || 0)) return cap; let b = cap; for (const t of ts) if (t.people.length > b.people.length) b = t; if (b === cap || b.people.length < cap.people.length * 1.5 + 12 || b.loyal < 40 || b.race !== r.race) return cap;
  r.seatT = S.time + YEAR * 40; r.cap = b.id; const k = S.pById.get(r.ruler); if (k && k.town === cap.id && !k.army && !k.trip) for (const q of famOf(k, cap)) moveTo(q, cap, b, ''); addLog('kroon', `${k ? cap1(jobName(k)) + ' ' + k.name : opZin(r.name)} maakt ${b.name} de nieuwe hoofdstad van ${rN(r)}`, b.x, b.y, BIG(3.8), k ? k.id : 0); return b;
}
/* rulers change the faith of the realm rarely, and only when the people already lean that way */
function courtFaith(r, cap) {
  const k = S.pById.get(r.ruler); if (!k || !k.faith || k.faith === r.faith) return; const f = S.fById.get(k.faith); if (!f) return; let n = 0, m = 0; for (const t of townsOf(r)) { n += t.people.length; m += (t.fcount && t.fcount[f.id]) || 0; }
  if (!r.faith) { if (m > n * 0.2 && k.dev > 20) { r.faith = f.id; r.faithT = S.time; addLog('geloof', `${cap1(jobName(k))} ${k.name} maakt ${rN(f)} het geloof van ${rN(r)}`, k.x, k.y, 2, k.id); } return; }
  if (S.time - (r.faithT || 0) < YEAR * 30 || k.dev < 45 || m < n * (has(k, 'vroom') || has(k, 'ambitie') ? 0.35 : 0.5) || !chance(0.05)) return; const o = S.fById.get(r.faith); r.faith = f.id; r.faithT = S.time; addLog('geloof', `${cap1(jobName(k))} ${k.name} breekt met ${o ? rN(o) : 'het oude geloof'} en maakt ${rN(f)} het geloof van ${rN(r)}`, k.x, k.y, BIG(3.2), k.id);
}

/* ---- policy: what a ruler wants for some years ---- */
const POLSAY = { leger: 'laat het leger versterken', rust: 'zweert de oorlog af', belasting: 'verhoogt de belasting', feest: 'laat elk seizoen feest vieren', bomen: 'neemt de bossen in bescherming', kap: 'laat het bos kappen', bouw: 'wil grootse bouwwerken zien', school: 'stuurt het volk naar school', kolonie: 'zoekt nieuw land voor het volk', graan: 'laat de voorraadschuren vullen', handel: 'opent de poorten voor handelaars', dicht: 'sluit de grenzen', dwang: 'duldt nog maar één geloof', vrij: 'geeft ieder zijn eigen geloof' };
const POLNOT = { leger: 'rust', rust: 'leger', bomen: 'kap', kap: 'bomen', handel: 'dicht', dicht: 'handel', dwang: 'vrij', vrij: 'dwang' };
function rulerMind(r, ts, cap) {
  if (S.time < r.polT) return; r.polT = S.time + YEAR * (8 + rnd() * 10); const k = S.pById.get(r.ruler); if (!k || r.pop < 18) return; let food = 0, eat = 0, wood = 0, room = 0, gold = 0, sick = 0; for (const t of ts) { food += t.food; eat += t.eat; wood += t.wood; room += t.cap; gold += t.gold; if (t.fever > S.time) sick++; }
  const h = q => has(k, q) ? 1 : 0, f = S.fById.get(r.faith), d = food / Math.max(1, eat), foe = S.realms.some(o => { const L = o !== r && relIf(r.id, o.id); return L && (L.war || L.v < -40); }), R = r.race, o = [], add = (q, w) => { if (w > 0 && !pol(r, q) && !(POLNOT[q] && pol(r, POLNOT[q]))) o.push([q, w]); };
  add('leger', (foe ? 2 : 0) + h('dapper') + h('wreed') + (R === RACE_ORC ? 1 : 0) - (R === RACE_GNOME ? 3 : 0)); add('rust', h('vrede') * 3 + (r.war ? 1 : 0) - r.aggro); add('belasting', h('ambitie') + h('wreed') + (gold < 8 ? 0.8 : 0) - h('vriend') * 2 - (R === RACE_ELF ? 2 : 0)); add('feest', h('vriend') + h('gulzig') * 2 + (d > 4 ? 0.8 : -1) + (R === RACE_GNOME ? 1 : 0)); add('bomen', h('groen') * 3 + (R === RACE_ELF ? 0.5 : 0) + (f && f.ten.natuur > 0.4 ? 1 : 0)); add('kap', (wood < room * 0.15 ? 1.6 : 0) - h('groen') * 3 - (R === RACE_ELF ? 5 : 0)); add('bouw', h('kunst') + h('ambitie') * 1.4 + (R === RACE_DWARF ? 0.8 : 0) + (wood > room * 0.5 ? 0.5 : 0)); add('school', h('wijs') * 2.4 + (R === RACE_ELF ? 0.6 : 0) - (R === RACE_ORC ? 2 : 0));
  add('kolonie', h('zwerf') * 2 + h('ambitie') + (r.pop > ts.length * 45 ? 1 : -0.5)); add('graan', (d < 2.5 ? 2.2 : 0) + h('zuinig') * 1.5 - (d > 5 ? 1 : 0)); add('handel', h('charm') + (R === RACE_HUMAN || R === RACE_DWARF ? 0.8 : R === RACE_GNOME ? 1.2 : 0)); add('dicht', h('laf') * 1.4 + (sick ? 1.5 : 0) - h('charm')); add('dwang', f ? h('vroom') * 1.2 + Math.max(0, -f.ten.open) * 1.6 - 0.6 : 0); add('vrij', f ? Math.max(0, f.ten.open) * 1.3 + h('twijfel') : 0);
  let s = 0; for (const q of o) s += q[1]; if (s < 1.2) return; let z = rnd() * s, q = o[0]; for (const e of o) { z -= e[1]; if (z <= 0) { q = e; break; } } r.policy[q[0]] = S.time + YEAR * (3 + rnd() * 4); if (q[0] === 'kolonie') r.settle = Math.min(r.settle, S.time + DAY * 2); if (fresh('beleid' + r.id, 12)) addLog('kroon', `${cap1(jobName(k))} ${k.name} van ${rN(r)} ${POLSAY[q[0]]}`, cap.x, cap.y, 2, k.id);
}

/* ------------------------------------------------------------------ two realms, once a day */
function pairDay(r, o, ts) {
  const L = rel(r.id, o.id), os = townsOf(o); if (!os.length) return; let md = 1e9, A1 = null, B1 = null; for (const a of ts) for (const b of os) { const d = dist2(a.x, a.y, b.x, b.y); if (d < md) { md = d; A1 = a; B1 = b; } } md = Math.sqrt(md); L.dist = md; L.reach = G.region[A1.y * G.W + A1.x] === G.region[B1.y * G.W + B1.x];
  if (!L.known) { if (md < 46 + r.era * 18 && (L.reach || md < 26)) { L.known = 1; L.since = S.time; const v = relReasons(r, o).reduce((s, q) => s + q.v, 0); L.v = clamp(v * 0.5, -40, 40); addLog('hand', `${RN(r)} ontmoet ${rN(o)}`, B1.x, B1.y, 2); } else return; }
  const grudge = Math.max(CULT[r.race].grudge, CULT[o.race].grudge); L.border = clamp((A1.rad + B1.rad + 7 - md) / 14, 0, 1); L.trade *= 0.965; for (const m of L.mods) m.v *= m.v < 0 && grudge > 1 ? 1 - (1 - m.d) / grudge : m.d; L.mods = L.mods.filter(m => Math.abs(m.v) > 1);
  L.foe = S.wars.some(w => { const ea = w.a === r.id ? w.b : w.b === r.id ? w.a : 0; return ea && ea !== o.id && S.wars.some(z => (z.a === o.id && z.b === ea) || (z.b === o.id && z.a === ea)); }) ? 1 : 0;
  L.tide = clamp((L.tide || 0) * 0.992 + gauss() * (r.race === o.race ? 3.4 : 2.5), -48, 48);      // friendship and rancour come and go in the course of a generation
  const goal = clamp(relReasons(r, o).reduce((s, q) => s + q.v, 0), -100, 100); L.v = clamp(L.v + (goal - L.v) * 0.12, -100, 100); const R1 = S.pById.get(r.ruler), R2 = S.pById.get(o.ruler);
  if (L.war) { const w = S.wars.find(z => z.id === L.war); if (!w) L.war = 0; else warDay(w); return; } tributeDay(L, r, o);
  // small events keep things moving
  if (chance(0.016)) { if (L.v > 0 && chance(0.6)) { addMod(r.id, o.id, 'geschenken', 9); if (fresh('gift' + L.a + '_' + L.b, 14)) addLog('hand', `${RN(r)} stuurt geschenken naar ${rN(o)}`, A1.x, A1.y, 1); } else if (L.v < 5) { const n = pick(['belediging aan het hof', 'grensincident', 'gestolen vee', 'gebroken belofte']); addMod(r.id, o.id, n, -9); if (fresh('ruzie' + L.a + '_' + L.b, 14)) addLog('ruzie', `${cap1(n)}: ruzie tussen ${rN(r)} en ${rN(o)}`, B1.x, B1.y, 1); } }
  for (const [x, y, X1, Y1] of [[r, o, A1, B1], [o, r, B1, A1]]) manners(x, y, X1, Y1, L, md);
  if (L.v > 34 && R1 && R2 && chance(0.02) && r.race === o.race) { const c1 = R1.kids.map(q => S.pById.get(q.id)).find(q => q && isFree(q)), c2 = c1 && R2.kids.map(q => S.pById.get(q.id)).find(q => q && isFree(q) && q.male !== c1.male && !kin(c1, q)); if (c1 && c2) { addMod(r.id, o.id, 'koninklijk huwelijk', 28, 0.99); addLog('hart', `Koninklijk huwelijk: ${fullName(c1)} en ${fullName(c2)} verbinden ${rN(r)} en ${rN(o)}`, c1.x, c1.y, BIG(3)); marry(c1, c2); } }
  if (!L.ally && L.v > 46 && chance(0.055 * Math.min(CULT[r.race].ally, CULT[o.race].ally))) { L.ally = 1; addLog('hand', `${RN(r)} en ${rN(o)} sluiten een bondgenootschap`, A1.x, A1.y, BIG(2.6)); } if (L.ally && L.v < 10 && chance(0.12)) { L.ally = 0; L.truce = S.time + YEAR * 2; addLog('ruzie', `Het bondgenootschap tussen ${rN(r)} en ${rN(o)} is verbroken`, A1.x, A1.y, 2); }
  // war?
  if (L.v < -30 && !L.ally && !L.trib && S.time > L.truce && L.reach && md < 100 + Math.max(r.era, o.era) * 35 && CN < 3 && S.wars.length < 1 + S.realms.length / 5) for (const [x, y] of chance(0.5) ? [[r, o], [o, r]] : [[o, r], [r, o]]) {
    if (x.adults < 11 || x.war || S.time - x.lastWar < YEAR * 9 || pol(x, 'rust')) continue; const f = S.fById.get(x.faith), str = power(x) / Math.max(4, power(y) + behind(x, y)); if (str < 0.85 - x.aggro * 0.25) continue;
    const shame = y.race === RACE_GNOME && x.race !== RACE_ORC ? 0.12 : 1, pr = 0.034 * CULT[x.race].start * (0.35 + x.aggro) * (-L.v / 45) * (str > 2.4 ? 0.7 : clamp(str, 0.4, 1.8)) * (1 + (f ? f.ten.strijd * 0.6 : 0)) * gov(x, 'war') * shame; if (chance(pr)) { const why = relReasons(r, o).sort((a, b) => a.v - b.v)[0]; declareWar(x, y, why ? why.n : 'machtshonger'); break; }
  }
}
const power = r => (r.sold || 0) * (1 + r.era * 0.2) * 1.5 + (r.adults || 0) * 0.4 * RACES[r.race].str / 10 + (r.arms || 0) * 0.3;
/* the peoples behave in their own way towards their neighbours */
const PRANKS = ['knopen alle schoenveters in {o} aan elkaar', 'laten in {o} alle zwijnen los', 'verstoppen alle lepels van {o}', 'schilderen \'s nachts de deuren van {o} roze', 'zetten in {o} alle schoenen in het water', 'leren de haan van {o} om middernacht kraaien'];
function manners(x, y, X1, Y1, L, md) {
  const race = x.race; if (md > 75 || !L.reach) return;
  if (race === RACE_ELF && L.v > 5 && chance(0.01)) { addMod(x.id, y.id, 'geschenk van de elfen', 10); const n = Math.min(12, X1.food * 0.1); X1.food -= n; give(Y1, 'food', n); if (fresh('elfgift' + L.a + '_' + L.b, 18)) addLog('hand', `Elfen uit ${X1.name} brengen fruit en liederen naar ${Y1.name} en vragen er niets voor terug`, Y1.x, Y1.y, 1); }
  else if (race === RACE_ELF && (Y1.anger || 0) > 12 && !L.ally && S.time > x.raidT) { Y1.anger = 0; x.raidT = S.time + YEAR * (6 + rnd() * 6); sendBand(x, y, X1, Y1, 'hinderlaag'); }
  else if (race === RACE_GNOME && L.v < -12 && chance(0.012)) { for (const p of Y1.people) p.mood = Math.max(5, p.mood - 3); addMod(x.id, y.id, 'kattenkwaad', -3); if (fresh('grap', 9)) addLog('ruzie', `Kabouters uit ${X1.name} ${pick(PRANKS).replace('{o}', Y1.name)}`, Y1.x, Y1.y, 2); }
  else if (race === RACE_ORC && !L.ally && !L.trib && x.adults > 8) {
    const str = power(x) / Math.max(4, power(y)); if (str > 1.5 && L.v < 25 && chance(0.012)) { const p = X1.people.find(q => q.job === 'soldaat' && !q.army && !q.trip && !q.path) || X1.people.find(q => isAdult(q) && !isOld(q) && !q.army && !q.trip && q.job !== 'vorst' && !q.preg); if (p && startTrip(p, 'envoy', Y1, { what: 'schatting', n: 1 })) return; }
    let food = 0, eat = 1; for (const t of townsOf(x)) { food += t.food; eat += t.eat; } if (S.time > x.raidT && str > 0.6 && str < 9 && L.v < 12 && chance(0.02 * (food < eat * 2 ? 3 : 1) * (0.5 + x.aggro) * CULT[race].raid)) { x.raidT = S.time + YEAR * (5 + rnd() * 7); sendBand(x, y, X1, Y1, 'plundertocht'); }
  } else if (CULT[race].raid > 0 && race === RACE_HUMAN && L.v < -30 && !L.trib && S.time > x.raidT && x.adults > 12 && chance(0.006 * x.aggro)) { x.raidT = S.time + YEAR * (12 + rnd() * 10); sendBand(x, y, X1, Y1, 'plundertocht'); }
}
/* a messenger has arrived: tribute is demanded, paid or refused */
function envoyArrive(p, k, a, b) {
  const x = realmOf2(a), y = realmOf2(b); if (!x || !y || x === y) return; const L = rel(x.id, y.id), str = power(x) / Math.max(4, power(y)); if (k.what !== 'schatting' || L.war || L.trib) return; const meek = y.race === RACE_GNOME ? 0.9 : y.race === RACE_DWARF ? 0.15 : y.race === RACE_ELF ? 0.3 : 0.5, of = 'De orks van ';
  if (str > 1.4 && chance(meek * clamp(str / 2.2, 0.4, 1.3))) { L.trib = { to: x.id, from: y.id, until: S.time + YEAR * (10 + rnd() * 14) }; life(p, `eiste schatting in ${b.name} en kreeg die`); addLog('munt', `${of}${a.name} eisen schatting van ${b.name}. Daar betalen ze liever dan te vechten`, b.x, b.y, 2, p.id); }
  else { addMod(x.id, y.id, 'geweigerde schatting', -12); x.raidT = Math.min(x.raidT, S.time + DAY * 2); life(p, `werd uitgelachen in ${b.name}`); addLog('ruzie', `${of}${a.name} eisen schatting van ${b.name}, maar krijgen de deur in hun gezicht`, b.x, b.y, 2, p.id); }
}
function tributeDay(L, r, o) {
  const q = L.trib; if (!q) return; const x = S.rById.get(q.to), y = S.rById.get(q.from); if (!x || !y) { L.trib = null; return; } if (S.time > q.until || power(y) > power(x) * 1.25) { L.trib = null; L.truce = Math.max(L.truce, S.time + DAY * 3); const c = S.tById.get(y.cap); addLog('ruzie', S.time > q.until ? `${RN(y)} hoeft geen schatting meer te betalen aan ${rN(x)}` : `${RN(y)} weigert nog langer schatting te betalen aan ${rN(x)}`, c ? c.x : 0, c ? c.y : 0, 2); if (S.time <= q.until) addMod(x.id, y.id, 'geweigerde schatting', -14); return; }
  if (SN === 2 && r.id === L.a) { const c = S.tById.get(x.cap); if (c) for (const t of townsOf(y)) for (const g of ['food', 'gold', 'tools']) { const n = Math.floor(t[g] * (g === 'food' ? 0.07 : 0.2)); if (n > 0) { t[g] -= n; give(c, g, n); } } }
}
function checkRealm(r) {
  if (!r.alive || S.towns.some(t => t.realm === r.id) || S.treks.some(k => k.realm === r.id && S.time < k.until && !k.town)) return; r.alive = 0; r.ended = S.time; const k = S.pById.get(r.ruler); if (k && k.job === 'vorst') { k.job = k.town ? '' : 'nomad'; k.sched = null; life(k, `verloor de macht over ${rN(r)}`); }
  for (const w of S.wars.slice()) if (w.a === r.id || w.b === r.id) endWar(w, 0); for (const a of S.armies.slice()) if (a.realm === r.id) disband(a); const age = Math.max(1, Math.round((S.time - r.founded) / YEAR)); S.oldRealms.push({ id: r.id, name: r.name, race: r.race, color: r.color, flag: r.flag, faith: r.faith, dyn: r.dyn, from: r.founded, to: S.time, peak: r.peak }); if (S.oldRealms.length > 60) S.oldRealms.shift();
  if (!r.mini) addLog('ruine', `${RN(r)} is niet meer (${age} jaar oud geworden)`, k ? k.x : 0, k ? k.y : 0, BIG(3 + Math.min(4, age / 40 + r.peak / 90))); const i = S.realms.indexOf(r); if (i >= 0) S.realms.splice(i, 1); S.rById.delete(r.id); S.fallen = (S.fallen || 0) + 1; for (const [key, L] of S.rels) if (L.a === r.id || L.b === r.id) S.rels.delete(key); G.dirtyC = true;
}

/* ------------------------------------------------------------------ unrest and independence */
/* how many realms a world of this size wants to have; with fewer, settlers and rebels go their own way more easily */
const realmWish = () => clamp(2 + S.people.length / 330, 2.5, 12), realmsNow = () => { let n = 0; for (const r of S.realms) if (!r.mini) n++; return n; };
const roomForRealm = () => clamp(1.7 - realmsNow() / realmWish(), 0.1, 1.3);
/* a country of a single village may ask a strong and friendly neighbour of the same people to take it in */
function joinIn(r, ts) {
  if (ts.length > 1 || r.pop > 100 || r.war || S.time - r.founded < YEAR * 22 || !chance(0.0016 * clamp(realmsNow() / realmWish(), 0.2, 3))) return false; const t = ts[0]; let b = null, bv = 6;
  for (const o of S.realms) { if (o === r || o.mini || !o.alive || o.race !== r.race || o.war > 1 || o.pop < r.pop * 1.5) continue; const L = relIf(r.id, o.id); if (!L || !L.known || !L.reach || L.war || !(L.dist < 60)) continue; const v = L.v - L.dist * 0.4 + Math.min(16, o.pop / 20) + (o.faith === r.faith ? 5 : 0); if (v > bv) { bv = v; b = o; } } if (!b) return false;
  const k = S.pById.get(r.ruler); r.ruler = 0; if (k && k.town === t.id) { k.job = isOld(k) ? 'oud' : 'leider'; k.sched = null; t.leader = k.id; life(k, `gaf de macht uit handen en bracht ${t.name} bij ${rN(b)}`); }
  addLog('hand', `${RN(r)} sluit zich vrijwillig aan bij ${rN(b)}`, t.x, t.y, BIG(3.2), k ? k.id : 0); t.realm = b.id; t.orig = b.id; t.loyal = 74; t.gr = 0; t.captured = 0; t.era = b.era; G.dirtyC = true; checkRealm(r); return true;
}
/* now and then a village has a reason to be angry with the capital; it wears off in some years */
const GRIEVE = ['mort over de karren graan die naar {c} moeten', 'is boos over een oneerlijk vonnis van het hof', 'wacht al jaren op een beloofde weg', 'voelt zich vergeten door {c}', 'ruziet met {c} over de waterrechten', 'mort over een verdwenen lading graan', 'vindt dat {c} te veel jongeren weglokt'];
function grievance(t, R, c, far, n) {
  t.gr = (t.gr || 0) * 0.972; if (n < 3 || !c || t.people.length < 16 || !chance(0.0034 * (0.6 + far / 45 + Math.max(0, n - 4) * 0.08) * roomForRealm())) return; t.gr += 28 + rnd() * 34; if (fresh('mor' + t.id, 6)) addLog('ruzie', `${t.name} ${pick(GRIEVE).replace('{c}', c.name)}`, t.x, t.y, 1);
}
function loyalty(t, R) {
  if (!R || R.mini) return; const c = S.tById.get(R.cap), far = c ? dist(c.x, c.y, t.x, t.y) : 30, m = t.mood === undefined ? 50 : t.mood, k = S.pById.get(R.ruler), n = R.tn || 1, forced = t.faith && R.faith && t.faith !== R.faith && pol(R, 'dwang'); if (t.id !== R.cap) grievance(t, R, c, far, n);
  const goal = t.id === R.cap ? 88 : 48 + (m - 55) * 0.6 + (R.race === t.race ? 14 : -10) + (R.faith && t.faith ? (R.faith === t.faith ? 9 : -7) : 0) - far * 0.3 - Math.max(0, n - 3) * 2 + (k ? k.cha * 14 - 5 : -8) + (R.war ? 4 : 0) + (doneB(t, 'tower') ? 3 : 0) - (t.captured > S.time ? 14 : 0) - (t.orig && t.orig !== R.id ? 9 : 0) - (forced ? 16 : 0) - (pol(R, 'belasting') ? 8 : 0) + (pol(R, 'vrij') ? 4 : 0) + (pol(R, 'dicht') ? 2 : 0) + gov(R, 'loyal') - (t.gr || 0) + (c && (t.feud || c.feud) ? oldSore(t, c) * 9 : 0);
  t.loyal = clamp(t.loyal + (goal - t.loyal) * 0.08, 0, 100); if (t.id === R.cap || t.siege || t.loyal > 30 || t.people.length < 14 || R.war > 1 || S.time - (S.said.opstand || -1e9) < YEAR * 4 || !chance(0.07)) return; S.said.opstand = S.time; revolt(t, R);
}
function revolt(t, R) {
  const o = t.orig && t.orig !== R.id && S.rById.get(t.orig); if (o && o.alive) { t.realm = o.id; t.loyal = 65; t.captured = 0; addLog('vlag', `${t.name} komt in opstand en keert terug naar ${rN(o)}`, t.x, t.y, BIG(3.6)); addMod(o.id, R.id, 'opstand', -18); G.dirtyC = true; checkRealm(R); return; }
  let c = null; for (const p of t.people) if (isAdult(p) && !isOld(p) && !p.army && !p.trip && !p.prophet && (!c || p.cha + p.brave > c.cha + c.brave)) c = p; if (!c) return; const lost = S.oldRealms.find(q => q.id === t.orig), old = R.name, r = newRealm(t.race, t, c, lost && !S.realms.some(q => q.name === lost.name) ? lost.name : ''); if (lost) { r.color = S.realms.some(q => q !== r && q.color === lost.color) ? r.color : lost.color; r.flag = lost.flag; } r.era = R.era; r.know = Math.max(ERAS[R.era].k, R.know * 0.92); r.faith = c.faith || 0; r.faithT = S.time; t.loyal = 82; t.orig = r.id; t.captured = 0; t.gr = 0; const more = [], far2 = (q, R) => { const c = S.tById.get(R.cap); return c ? dist2(q.x, q.y, c.x, c.y) * 1.3 : 1e9; };
  for (const q of townsOf(R)) if (q.id !== R.cap && q.id !== t.id && q.loyal < 62 && dist2(q.x, q.y, t.x, t.y) < 2500 && dist2(q.x, q.y, t.x, t.y) < far2(q, R) && chance(0.6)) { q.realm = r.id; q.loyal = 72; q.orig = r.id; q.gr = 0; more.push(q.name); } r.pop = realmPop(r); addMod(r.id, R.id, 'aanspraak op het oude land', -20, 0.995); const L = addMod(r.id, R.id, 'afscheiding', -26); L.known = 1; L.v = -26; L.truce = S.time + YEAR * 3; G.dirtyC = true;
  addLog('vlag', lost ? `Opstand! ${t.name} werpt het juk van ${inZin(old)} af. ${RN(r)} herrijst onder leiding van ${fullName(c)}` : `Opstand! ${lijst([t.name].concat(more))} ${more.length ? 'scheiden' : 'scheidt'} zich af van ${inZin(old)} onder leiding van ${fullName(c)}`, t.x, t.y, BIG(4.4), c.id); if (R.adults > 16 && !R.war && chance(0.2 + R.aggro * 0.5)) declareWar(R, r, 'de opstand neerslaan');
}

/* ------------------------------------------------------------------ trade between villages, each people in its own manner */
function findPartners(t) {
  t.partners = []; const R = realmOf2(t); if (pol(R, 'dicht')) return; const kind1 = CULT[t.race].deal === 'snoep';
  for (const o of S.towns) { if (o === t || o.people.length < 5 || o.siege) continue; const d = dist(t.x, t.y, o.x, o.y); if (d > 66 + t.era * 18 || G.region[t.y * G.W + t.x] !== G.region[o.y * G.W + o.x] || t.noway[o.id] > S.time) continue; if (o.realm !== t.realm) { const L = relIf(t.realm, o.realm), Q = realmOf2(o); if (!Q || Q.mini || !L || !L.known || L.war || L.raid > S.time || pol(Q, 'dicht') || L.v < (kind1 || CULT[o.race].deal === 'snoep' ? -70 : -36)) continue; } t.partners.push({ id: o.id, d }); }
  t.partners.sort((a, b) => a.d - b.d); if (t.partners.length > 7) t.partners.length = 7;
}
const PRICE = { food: 1, wood: 1, stone: 1.4, iron: 3, gold: 7, tools: 4 };
function wTrade(p, t) {
  if (!t.partners.length || HN > 15.5 || hardNow() && chance(0.65)) return false; const q = t.partners[Math.min(t.partners.length - 1, (rnd() * rnd() * t.partners.length * 1.3) | 0)], o = S.tById.get(q.id), way = CULT[t.race].deal; if (!o || o.siege) return false; let bk = '', bs = 0.07;
  for (const k in PRICE) { if (k === 'gold') continue; const a = t[k] / t.cap, b = o[k] / o.cap; if (t[k] < 6 || (k === 'food' && t.food < t.eat * 2.2)) continue; const v = (a - b) * (way === 'ding' && (k === 'tools' || k === 'iron' || k === 'stone') ? 2.2 : 1); if (v > bs) { bs = v; bk = k; } }
  if (!bk && way === 'snoep' && t.food > t.eat * 1.5) bk = 'food'; if (!bk) { if (t.gold >= 3 && o.food > o.eat * 5 && t.food < t.eat * 3) bk = 'gold'; else return false; }
  const n = Math.max(2, Math.floor(Math.min(bk === 'gold' ? 3 : way === 'snoep' ? 6 : 18, t[bk] * 0.3))); t[bk] -= n; if (!startTrip(p, 'trade', o, { good: bk, n: 1, amt: n })) { t[bk] += n; return false; } return true;
}
function tradeArrive(p) {
  const k = p.trip, a = S.tById.get(k.from), b = S.tById.get(k.to); k.back = 1; if (!a || !b) return; const way = CULT[a.race].deal, L = a.realm !== b.realm ? rel(a.realm, b.realm) : null, friend = !L || L.v > 30, n = k.amt || 1; give(b, k.good, n); let val = n * PRICE[k.good] * (way === 'ding' ? (friend ? 1 : 1.3) : way === 'ruil' ? 0.85 : 1), gift = way === 'gift' && L && L.v > -5 && chance(0.3);
  if (gift) { val = 0; addMod(a.realm, b.realm, 'geschenk van de elfen', 6); if (chance(0.4)) life(p, `bracht een geschenk naar ${b.name}`); } let bk = '', bs = -9; if (val) for (const g in PRICE) { if (g === k.good || b[g] < 2 || (g === 'food' && b.food < b.eat * 1.5)) continue; const s = b[g] / b.cap - a[g] / a.cap + (g === 'gold' ? (way === 'ding' ? 0.6 : 0.05) : 0); if (s > bs) { bs = s; bk = g; } } k.good2 = bk; k.n2 = bk ? Math.max(1, Math.floor(Math.min(b[bk] * 0.3, val / PRICE[bk]))) : 0; if (bk) b[bk] -= k.n2;
  a.trades++; b.trades++; S.trades = (S.trades || 0) + 1; learnBy(p, 0.04); fx('coin', p.x, p.y); carryFever(a, b); if (way === 'snoep' || CULT[b.race].deal === 'snoep') { near(b.x, b.y, 7, false, q => { q.mood = Math.min(100, q.mood + 2.5); }); if (L) L.v = Math.min(100, L.v + 0.8); }
  if (L) { const A1 = S.rById.get(a.realm), B1 = S.rById.get(b.realm); if (A1 && B1) { L.trade = Math.min(14, L.trade + 1.1 * (gov(A1, 'trade') + gov(B1, 'trade')) / 2 * (way === 'gift' ? 1.5 : 1) * (pol(A1, 'handel') || pol(B1, 'handel') ? 1.5 : 1)); L.trades++; if (L.trades === 1) addLog('munt', `Eerste handel tussen ${rN(A1)} en ${rN(B1)}: ${RES[k.good]} voor ${bk ? RES[bk] : 'een glimlach'}`, b.x, b.y, 2, p.id); const m = Math.max(A1.know, B1.know); A1.know += (m - A1.know) * 0.012; B1.know += (m - B1.know) * 0.012; } }
  if (p.faith) near(p.x, p.y, 4, false, q => { if (q.town === b.id) sway(q, p.faith, 0.04); }); else if (b.faith && chance(0.12)) sway(p, b.faith, 0.5); const q = nearest(p.x, p.y, 4, false, z => z.town === b.id && !z.inside); if (q) bond(p, q, 1);
}
/* a cart arrives: the city pays with tools, weapons and cloth */
function cartArrive(p, k, a, b) {
  k.back = 1; give(b, k.good, k.amt); a.trades++; b.trades++; S.carts = (S.carts || 0) + 1; carryFever(a, b); learnBy(p, 0.03); const q = nearest(p.x, p.y, 4, false, z => z.town === b.id && !z.inside); if (q) bond(p, q, 1);
  if (k.k === 'aid') { if (a.realm !== b.realm) addMod(a.realm, b.realm, 'hulp in nood', 16, 0.993); else b.loyal = Math.min(100, b.loyal + 3); if (fresh('hulp' + b.id, 12)) addLog('hand', `${a.name} stuurt karren vol ${RES[k.good]} naar het hongerige ${b.name}`, b.x, b.y, 2, p.id); if (chance(0.3)) life(p, `bracht eten naar het hongerige ${b.name}`); return; }
  if (needArms(a) && b.arms > 6) k.good2 = 'arms'; else if (b.tools > b.people.length * 0.18 && a.tools < a.people.length * 0.6) k.good2 = 'tools'; if (k.good2) { k.n2 = Math.max(1, Math.floor(Math.min(4, b[k.good2] * 0.2))); b[k.good2] -= k.n2; }
  if ((b.wares || 0) >= 4) { b.wares -= 4; k.cloth = 1; } a.loyal = Math.min(100, a.loyal + 0.4); fx('coin', p.x, p.y); if (fresh('kar' + b.id, 60)) addLog('munt', `Karren uit ${a.name} brengen ${k.what || RES[k.good]} naar ${b.name}`, b.x, b.y, 1, p.id);
}
const needArms = t => { const R = realmOf2(t); return R && (R.war || R.sold > R.arms || pol(R, 'leger')) && t.arms < 30; };
/* once in some years a country sends somebody into the unknown: towards a people nobody has met yet, or to draw a map of the land */
function sendExplorer(r, cap) {
  const reg = G.region[cap.y * G.W + cap.x], R = 130 + r.era * 70; let b = null, bd = R * R; for (const o of S.realms) { if (o === r || o.mini || !o.alive) continue; const L = relIf(r.id, o.id), c = S.tById.get(o.cap); if (L && L.known || !c || G.region[c.y * G.W + c.x] !== reg) continue; const d = dist2(c.x, c.y, cap.x, cap.y) * (0.6 + rnd() * 0.8); if (d < bd) { bd = d; b = c; } }
  let p = null, bv = -1; for (const q of cap.people) { if (!isAdult(q) || isOld(q) || q.army || q.trip || q.preg || q.sick || q.job === 'vorst' || q.job === 'leider' || q.prophet) continue; const v = (has(q, 'zwerf') ? 2 : 0) + (has(q, 'dapper') ? 1 : 0) + (q.wish === 'reis' && !q.wishT ? 1 : 0) - (q.kids.length ? 1 : 0) + rnd(); if (v > bv) { bv = v; p = q; } } if (!p) return false;
  let x, y; if (b) { x = b.x + rint(9) - 4; y = b.y + 6 + rint(5); } else { const a = rnd() * 6.283, d = 40 + rnd() * 60; x = cap.x + Math.cos(a) * d; y = cap.y + Math.sin(a) * d; } x = clampX(x); y = clampY(y); const j = nearestTile(x, y, 12, i => G.cost[i] > 0 && G.cost[i] < 12 && G.region[i] === reg); if (j < 0) return false;
  if (!startTrip(p, 'explore', cap, { x: j % G.W, y: (j / G.W) | 0, n: 1 })) return false; life(p, 'trok het onbekende in'); if (fresh('ontdek' + r.id, 12)) addLog('vlag', `${fullName(p)} uit ${cap.name} trekt het onbekende in`, cap.x, cap.y, 1, p.id); return true;
}
/* explorers look around far from home and bring knowledge back */
function exploreStep(p, k, a) { const R = realmOf(p); if (R) R.know += 1.5; for (const o of S.realms) { if (!R || o === R || o.mini || !o.alive) continue; const c = S.tById.get(o.cap); if (c && dist2(c.x, c.y, p.x, p.y) < 900) { const L = rel(R.id, o.id); if (!L.known) { L.known = 1; L.v = affinity(R.race, o.race); L.since = S.time; addLog('hand', `Verkenner ${fullName(p)} ontdekt ${rN(o)}`, p.x, p.y, 2, p.id); } } } }
/* cutting trees close to an elven village makes the elves angry */
function felled(i, t) { if (t.race === RACE_ELF) return; const x = i % G.W, y = (i / G.W) | 0; for (let z = 0; z < 8; z++) { const X = x + DIR8[z][0] * 7, Y = y + DIR8[z][1] * 7; if (!inb(X, Y)) continue; const o = G.own[Y * G.W + X] && S.tById.get(G.own[Y * G.W + X]); if (o && o.race === RACE_ELF && o.realm !== t.realm) { const L = relIf(o.realm, t.realm); if (L && L.known) addMod(o.realm, t.realm, 'gekapt elfenwoud', -0.9, 0.975); t.anger = (t.anger || 0) + 1; return; } } }

/* ------------------------------------------------------------------ war */
/* an army: {id, k: leger | ontzet | hulp | veld (marches out to meet the enemy a.vs) | mee (goes along with the army a.mid of a friend) | plundertocht | hinderlaag, realm, foe, war, tgt, src, state: muster march siege attack battle home, cx, cy (camp), n0, ppl, path, x, y, loot, bat = battle it is in (35_battle.js), hold = until then it waits for friends} */
const ORDE = ['', '', 'Tweede ', 'Derde ', 'Vierde ', 'Vijfde ', 'Zesde ', 'Zevende '];
function warName(why) { const n = /geloof/.test(why) ? 'Geloofsoorlog' : /grens/.test(why) ? 'Grensoorlog' : /schatting/.test(why) ? 'Schattingsoorlog' : /vee/.test(why) ? 'Veeoorlog' : /woud/.test(why) ? 'Woudoorlog' : /opstand|afscheiding/.test(why) ? 'Opstandsoorlog' : /burger/.test(why) ? 'Burgeroorlog' : /hemel|stem/.test(why) ? 'Hemelse Oorlog' : `Oorlog van het jaar ${yearNow()}`; const k = S.said['wn' + n] = (S.said['wn' + n] || 0) + 1; return (ORDE[k] || (k > 1 ? k + 'e ' : '')) + n; }
const SKYWAR = /hemel|stem/;
function declareWar(a, b, why, o = {}) {
  const L = rel(a.id, b.id); if (L.war || a === b || !a.alive || !b.alive) return null; const w = { id: S.nid++, a: a.id, b: b.id, start: S.time, why, name: o.of ? '' : warName(why), of: o.of || 0, aid: o.of ? 1 : 0, la: 0, lb: 0, ta: 0, tb: 0, fa: 0, fb: 0, lastCap: -1e9 }; L.known = 1; L.war = w.id; L.ally = 0; L.trib = null; L.trade *= 0.3; S.wars.push(w); a.war++; b.war++; b.lastWar = S.time; a.lastWar = S.time; addMod(a.id, b.id, 'oorlog', o.of ? -18 : -30, 0.985); for (const r of [a, b]) if (r.policy) r.policy.rust = 0;
  const c = S.tById.get(b.cap) || { x: 0, y: 0 }; if (!o.of) { addLog('zwaard', `${RN(a)} verklaart de oorlog aan ${rN(b)}. Reden: ${why}`, c.x, c.y, BIG(4.2));
    for (const q of S.realms) { if (q === a || q === b || !q.alive || q.mini || q.adults < 11 || q.war) continue; const la = relIf(q.id, a.id), lb = relIf(q.id, b.id); if (lb && lb.ally && !(la && (la.ally || la.war)) && chance(0.6)) { addLog('zwaard', `${RN(q)} schiet bondgenoot ${rN(b)} te hulp`, c.x, c.y, 2); declareWar(q, a, 'trouw aan een bondgenoot', { of: w.id }); } } }
  if (!o.of && SKYWAR.test(why) && raiseArmy(a, b, w, { k: 'leger', sky: 1 })) w.fa++;       /* what heaven asks for begins at once */
  return w;
}
function warDay(w) {
  const a = S.rById.get(w.a), b = S.rById.get(w.b); if (!a || !b) return endWar(w, 0); const days = (S.time - w.start) / DAY; if (w.of && !S.wars.some(z => z.id === w.of)) return endWar(w, 0);
  for (const [x, y] of [[a, b], [b, a]]) {
    if (S.armies.some(q => q.realm === x.id && q.war === w.id)) continue; if (days < 0.3) continue;
    if (w.aid) { const t = !S.armies.some(q => q.realm === x.id && q.state !== 'home') && S.towns.find(z => { const q = z.siege && S.aById.get(z.siege); return q && q.realm === y.id && z.realm !== x.id && !atWar(z.realm, x.id); }); if (t && chance(0.75)) raiseArmy(x, y, w, { k: 'hulp', tgt: t }); continue; }
    const own = townsOf(x).find(z => z.siege); if (own) { if (townsOf(x).length > 1 && chance(0.7)) raiseArmy(x, y, w, { k: 'ontzet', tgt: own }); continue; }
    const tries = x === a ? w.fa : w.fb; if (S.time - w.lastCap < DAY * 4 || (CN === 3 && (x.race !== RACE_ORC || hardNow())) || tries > 2 || w.aid || !chance(x === a ? SKYWAR.test(w.why) ? 0.9 : 0.65 : 0.15 + x.aggro * 0.3) || power(x) < power(y) * (x === a && SKYWAR.test(w.why) ? 0.25 : 0.6)) continue; if (raiseArmy(x, y, w, { k: 'leger' })) { if (x === a) w.fa++; else w.fb++; }
  }
  const busy = S.armies.some(q => q.war === w.id && q.state !== 'home'), tired = days * 0.018 + (w.la + w.lb) / Math.max(14, a.adults + b.adults) * 1.5 + (w.ta + w.tb) * 0.5 + (w.fa + w.fb) * 0.06 - (a.aggro + b.aggro) * 0.1 + (pol(a, 'rust') || pol(b, 'rust') ? 0.4 : 0); if ((days > 4.5 && !busy && chance(clamp(tired - 0.08, 0.02, 0.5))) || days > 30) endWar(w, 1);
}
function endWar(w, tell) {
  const i = S.wars.indexOf(w); if (i >= 0) S.wars.splice(i, 1); const L = relIf(w.a, w.b); if (L) { L.war = 0; L.raid = 0; L.truce = S.time + YEAR * (8 + rnd() * 12); addMod(w.a, w.b, 'oude oorlogswonden', -20, 0.975); L.mods = L.mods.filter(m => m.n !== 'oorlog'); }
  const a = S.rById.get(w.a), b = S.rById.get(w.b); if (a) a.war = Math.max(0, a.war - 1); if (b) b.war = Math.max(0, b.war - 1); for (const q of S.armies.slice()) if (q.war === w.id) armyTurn(q); for (const q of S.wars.slice()) if (q.of === w.id) endWar(q, 0); const pa = w.va === undefined && w.vb === undefined ? (w.ta - w.tb) * 3 : (w.va || 0) - (w.vb || 0), win = pa >= 1 ? a : pa <= -1 ? b : null; let extra = '';
  if (a && b && !w.of) {
    const lo = win === a ? b : win === b ? a : null, tl = lo && S.tById.get(lo.cap), tw = win && S.tById.get(win.cap); if (tl && tw) { const g = Math.floor(tl.gold * (w.ta === w.tb ? 0.2 : 0.5)); tl.gold -= g; tw.gold += g; }
    if (!win && L && tell) { const str = power(a) / Math.max(4, power(b)), top = str > 1.7 && w.lb > w.la ? a : str < 0.6 && w.la > w.lb ? b : null; if (top && chance(0.6)) { const low = top === a ? b : a; L.trib = { to: top.id, from: low.id, until: S.time + YEAR * (8 + rnd() * 10) }; extra = `. ${RN(low)} betaalt voortaan schatting`; } }
    S.oldWars.push({ name: w.name, a: a.name, b: b.name, ai: a.id, bi: b.id, from: w.start, to: S.time, la: w.la, lb: w.lb, win: win ? win.name : '', why: w.why }); if (S.oldWars.length > 60) S.oldWars.shift();
    if (tell) { const c = S.tById.get(b.cap) || { x: 0, y: 0 }, y = Math.max(1, Math.round((S.time - w.start) / YEAR)), d = w.la + w.lb; addLog('duif', win ? `Vrede: ${rN(win)} wint de ${w.name} van ${rN(win === a ? b : a)}, na ${y} jaar en ${d} gevallenen` : `${RN(a)} en ${rN(b)} sluiten vrede na ${y} jaar strijd en ${d} gevallenen${extra}`, c.x, c.y, BIG(3.4)); }
  }
}
/* who goes along: soldiers first, then the brave */
/* a town that was conquered not long ago does not have to fight for its new lord */
function levy(r, src, n) {
  const c = []; for (const t of townsOf(r)) { if (t !== src && (dist2(t.x, t.y, src.x, src.y) > 2500 || t.siege)) continue; const P = t.past, wary = P && P.k !== 'thuis' && !P.end && S.time - P.t < YEAR * 14; for (const p of t.people) { if (wary && p.race !== r.race || !isAdult(p) || isOld(p) || p.army || p.trip || p.preg || p.sick || p.prophet || p.held || p.foe || p.hp < p.mhp * 0.6 || p.job === 'priest' || p.job === 'leider' || p.job === 'genees' || p.job === 'waard') continue; if (p.job === 'vorst' && !(p.brave > 0.6 || has(p, 'ambitie'))) continue; const v = (p.job === 'soldaat' ? 4 : 0) + p.brave + p.skill * 0.5 + (has(p, 'sterk') ? 0.6 : 0) - (has(p, 'vrede') ? 1.5 : 0) + (p.male ? 0.25 : 0) + (p.job === 'vorst' ? 3 : 0) - (!p.male && p.kids.length ? 0.4 : 0); if (v > 0.5) c.push([v, p]); } }
  return c.sort((a, b) => b[0] - a[0]).slice(0, n).map(q => q[1]);
}
function mkArmy(r, foe, w, k, src, tgt, men, path) {
  const a = { id: S.nid++, k, realm: r.id, foe: foe.id, war: w ? w.id : 0, tgt: tgt.id, src: src.id, mx: src.x, my: src.y, state: 'muster', t0: S.time, t1: S.time, n0: men.length, n: men.length, ppl: [], path, x: src.x, y: src.y, cx: 0, cy: 0, cap: 0, kills: 0, next: 0, loot: {} }; let arm = 0; for (const t of townsOf(r)) arm += t.arms;
  const rg = a.rg = k === 'plundertocht' || k === 'hinderlaag' ? 11 : campRing(tgt); for (let i = path.length - 1; i >= 0; i--) { const x = path[i] % G.W, y = (path[i] / G.W) | 0; if (dist2(x, y, tgt.x, tgt.y) > rg * rg && G.cost[path[i]] < 9) { a.cx = x; a.cy = y; break; } } if (!a.cx) { a.cx = src.x; a.cy = src.y; }
  S.armies.push(a); S.aById.set(a.id, a); for (const p of men) { p.army = a.id; p.foe = p.foeA = 0; dropGoal(p); p.t = rnd(); p.cn = 0; p.ck = ''; p.armed = arm-- > 0 ? 1 : 0; p.loot = 0; p.inside = 0; p.fled = 0; a.ppl.push(p.id); } drill(men, r, foe, k === 'leger'); armyBorn(a, r, src, men); return a;
}
function raiseArmy(r, foe, w, o = {}) {
  const C = []; for (const t of o.tgt ? [o.tgt] : townsOf(foe)) for (const s of townsOf(r)) { if (s === t || s.siege || s.people.length < 8 || !o.tgt && (t.spared || 0) > S.time || G.region[t.y * G.W + t.x] !== G.region[s.y * G.W + s.x]) continue; C.push([dist2(t.x, t.y, s.x, s.y) - s.people.length * 6 + (t.id === foe.cap && !o.tgt ? o.sky || w && warScore(w, r.id) > 2 ? -500 : 250 : 0), t, s]); } if (!C.length) return null;
  /* a general looks at a few villages, reckons what is needed to take each of them, and marches on the first one he thinks he can beat. He does not send more men than he needs, and he may be wrong */
  const n = Math.round(clamp(r.adults * (0.22 + r.aggro * 0.14 + (pol(r, 'leger') ? 0.06 : 0)), 6, 44)), help = o.k === 'ontzet' || o.k === 'hulp' || o.k === 'mee', lo = clamp(Math.round(r.adults * (help ? 0.13 : 0.2)), 9, 40), k0 = S.pById.get(r.ruler), hot = k0 && (has(k0, 'dapper') || has(k0, 'drift')), j = help ? 1 : 0.95 + rnd() * 0.8 + (k0 && has(k0, 'wijs') ? 0.2 : 0) - (hot ? 0.18 : 0), L1 = new Map(), wgt = help ? lineMight : rawMight; C.sort((p, q) => p[0] - q[0]); let tgt = null, src = null, men = [], need = 0, bq = 0;
  for (const [, t, s] of C.slice(0, 7)) { let m = L1.get(s.id); if (!m) { const l = levy(r, s, n); let v = 0; for (const p of l) v += wgt(p, r); L1.set(s.id, m = [l, v]); } if (m[0].length < 6) continue; const e = help && t.siege && S.aById.get(t.siege), w1 = (help ? e ? armyLine(e) : 1 : homeMight(t) * (wallShare(t) > 0.5 ? 0.7 : 1) + (o.tgt ? 0 : friendsNear(t, foe) * 0.22)) * j, q = m[1] / Math.max(1, w1); if (q > bq) { bq = q; tgt = t; src = s; men = m[0]; need = w1; } if (bq >= 1) break; }
  if (men.length < 6 || bq < (o.sky ? 0.15 : help ? 0.5 : hot ? 0.6 : 0.85)) return null;       /* a general who thinks he cannot win stays at home */ if (!help || o.k !== 'mee') { const nd = help ? need * (0.8 + rnd() * 0.5) : need; let m = 0, k = 0; while (k < men.length && (k < lo || m < nd)) m += wgt(men[k++], r); men = men.slice(0, k); }
  const main = o.mid && S.aById.get(o.mid), shut = tgt.shut; if (shut) gatesShut(tgt, 0); const path = routeOf(src, main && S.tById.get(main.src) || tgt); if (shut) gatesShut(tgt, 1); if (!path || path.length < 4) { const L = rel(r.id, foe.id); L.reach = false; return null; }
  addLog('zwaard', o.k === 'mee' ? `${men.length} strijders van ${rN(r)} trekken mee op tegen ${tgt.name}` : o.k === 'hulp' ? `${RN(r)} stuurt ${men.length} strijders om ${tgt.name} te ontzetten` : o.k === 'ontzet' ? `${men.length} strijders uit ${src.name} trekken op om ${tgt.name} te redden` : `Een leger van ${men.length} uit ${src.name} trekt op tegen ${tgt.name}`, src.x, src.y, 1); const a = mkArmy(r, foe, w, o.k || 'leger', src, tgt, men, path.slice()); if (o.mid) a.mid = o.mid; return a;
}
/* before he starts a war a ruler also reckons with the friends of the other: the hot-headed count them for little */
function behind(x, y) { let v = 0; for (const q of S.realms) { if (q === x || q === y || q.mini || !q.alive) continue; const L = relIf(q.id, y.id), M = relIf(q.id, x.id); if (L && L.ally && !(M && M.ally)) v += power(q); } return v * (0.45 - x.aggro * 0.25); }
/* who may come to the rescue: everybody who can fight in the other villages of this realm within two days */
function friendsNear(t, r) { let v = 0; for (const s of townsOf(r)) if (s !== t && !s.siege && dist2(s.x, s.y, t.x, t.y) < 5000) v += homeMight(s); return v; }
/* a small party that grabs what it can and goes home again */
function sendBand(r, foe, src, tgt, k) { if (src.siege || tgt.siege) return null; const men = levy(r, src, Math.round(clamp(r.adults * 0.17, 4, 9))); if (men.length < 4) return null; const path = routeOf(src, tgt); if (!path || path.length < 4) return null; const L = rel(r.id, foe.id); L.raid = S.time + DAY * 3; return mkArmy(r, foe, null, k, src, tgt, men, path.slice()); }
const raider = a => a.k === 'plundertocht' || a.k === 'hinderlaag';
function liftSiege(a) { for (const t of S.towns) if (t.siege === a.id) t.siege = 0; }
function disband(a) { leaveBattle(a); const i = S.armies.indexOf(a); if (i >= 0) S.armies.splice(i, 1); S.aById.delete(a.id); liftSiege(a); for (const id of a.ppl) { const p = S.pById.get(id); if (p && p.army === a.id) { p.army = 0; p.armed = 0; p.foe = p.foeA = 0; p.nap = null; p.path = null; p.g = ''; p.t = 0.3 + rnd(); if (!p.town || !S.tById.has(p.town)) { p.town = 0; p.job = 'nomad'; } p.sched = null; } } const s = S.tById.get(a.src); if (s) { for (const k in a.loot) give(s, k, a.loot[k]); if (a.food > 0) give(s, 'food', a.food); } }
/* the army goes home together */
function armyTurn(a, why) {
  if (a.state === 'home') return; leaveBattle(a); const src = S.tById.get(a.src); liftSiege(a); a.state = 'home'; a.t1 = S.time; if (!src) return disband(a); const back = findPath(a.x, a.y, src.x, src.y, 30000, 3); if (!back || !back.length) return disband(a);
  for (const id of a.ppl) { const p = S.pById.get(id); if (!p || p.army !== a.id) continue; p.foe = p.foeA = 0; p.nap = null; p.inside = 0; const l = dist2(p.x, p.y, a.x, a.y) < 900 ? findPath(p.x, p.y, a.x, a.y, 1200, 2) : null; if (!l) { p.path = null; p.g = ''; p.t = rnd(); continue; } p.path = l.concat(back); p.pi = 0; p.g = 'homeward'; p.gi = 0; p.tx = src.x; p.ty = src.y; p.tn = 4; p.tries = 0; p.act = A.WALK; }
}
function armyHome(p) {
  const a = S.aById.get(p.army); p.army = 0; p.armed = 0; p.sched = null; p.fled = 0; if (!a) return; const w = a.war && (S.wars.find(q => q.id === a.war) || S.oldWars.find(q => q.to > S.time - DAY * 3 && (q.ai === a.realm || q.bi === a.realm))); life(p, raider(a) ? 'keerde terug van een plundertocht' : w && w.name ? `vocht mee in de ${w.name}` : 'keerde terug van de strijd'); if (!p.town || !S.tById.has(p.town)) { p.town = 0; p.job = 'nomad'; }
  a.ppl = a.ppl.filter(id => id !== p.id); if (!a.ppl.length) disband(a);
}
const atWar = (a, b) => { const L = a && b && a !== b && relIf(a, b); return !!(L && L.war); };
function sideOf(p) { if (p.army) { const a = S.aById.get(p.army); return a ? a.realm : 0; } const t = p.town && S.tById.get(p.town); return t ? t.realm : 0; }
/* soldiers only fight people who fight: villagers run and hide. Whoever climbs over a wall cannot be reached until he is up there */
function hostile(p, q) { if (q.dead || q.inside || q.held || q.g === 'over' || !(q.army || q.job === 'soldaat' || q.foe) || q.trip || q.spare > S.time || p.spare > S.time) return false; if (!isAdult(q)) return false; const a = sideOf(p), b = sideOf(q); if (!a || !b || a === b) return false; const L = relIf(a, b); return !!(L && (L.war || L.raid > S.time && (raids(p) || raids(q)))); }
const raids = p => { const a = p.army && S.aById.get(p.army); return !!a && raider(a); };

function armyThink(p) {
  const a = S.aById.get(p.army); if (!a) { p.army = 0; return; } p.sat = Math.max(p.sat, 30); const t = S.tById.get(a.tgt), night = HN > 21.3 || HN < 4.8;
  if (p.hp < p.mhp * 0.3 && a.state !== 'home' && dist2(p.x, p.y, a.cx, a.cy) > 30 && go(p, a.cx, a.cy, 'camp', 0, 2, 4000)) return;
  const up = t && climbs(a), out = t && !within1(a, t, p.x, p.y); if (a.state !== 'home') { const shut1 = out && (up || a.state === 'siege' && wallShare(t) > 0.45), e = nearest(p.x, p.y, a.state === 'attack' ? 11 : 6.5, false, q => hostile(p, q) && !(shut1 && within1(a, t, q.x, q.y))); if (e) { p.foe = e.id; return; } }
  switch (a.state) {
    case 'muster': if (dist2(p.x, p.y, a.mx, a.my) > 20 && go(p, clampX(a.mx + rint(7) - 3), clampY(a.my + rint(7) - 3), 'muster', 0, 1, 5000)) return; p.g = 'muster'; GOALS.muster.at(p); return;
    case 'battle': p.g = 'march'; act(p, A.GUARD, 1); return;       /* he could not reach the field: he waits */
    case 'march': if (a.hold || a.mid && (S.aById.get(a.mid) || {}).hold && a.join) { p.g = 'camp'; GOALS.camp.at(p); return; } if (t && go(p, a.cx, a.cy, 'march', 0, 3, 9000)) return; p.g = 'march'; act(p, A.GUARD, 1); return;
    case 'siege': {
      const r = rnd(); if (night && hash2(p.id, DN) > 0.25) { if (dist2(p.x, p.y, a.cx, a.cy) > 16 && go(p, clampX(a.cx + rint(5) - 2), clampY(a.cy + rint(5) - 2), 'camp', 0, 1, 3000)) return; p.g = 'camp'; GOALS.camp.at(p); return; }
      if (a.sg && a.sg.eng && a.sg.work < 1 && !night && r > 0.74 && (e => go(p, clampX(e.x + rrange(-1.6, 1.6)), clampY(e.y + rrange(-0.8, 1.4)), 'beuk', 0, 1, 2500))(a.sg.k2 && r > 0.89 ? a.sg.k2 : a.sg)) return;       /* the engine has to be pushed and mended */
      if (t && r < 0.16) { const f = t.blds.filter(b => b.type === 'field' && b.st && dist2(b.x, b.y, t.x, t.y) > 30 && !inWall(t, b.x, b.y)); if (f.length) { const b = pick(f); if (go(p, b.x, b.y, 'plunder', b.id, 1, 3000)) return; } }
      if (t && a.sg && a.sg.eng && r < 0.6) { const q = a.sg, on = q.gx !== undefined, X1 = on ? q.gx : a.cx, Y1 = on ? q.gy : a.cy, l = Math.max(0.5, dist(X1, Y1, q.ex, q.ey)), u = (X1 - q.ex) / l, v = (Y1 - q.ey) / l; for (let z = 0; z < 4; z++) { const d = 3.4 + rnd() * 5, k = rrange(-7.5, 7.5), X = clampX(q.ex + u * d - v * k), Y = clampY(q.ey + v * d + u * k); if (!G.cost[Y * G.W + X] || inWall(t, X, Y) > 0) continue; if (go(p, X, Y, 'besiege', 0, 1.2, 2500)) return; break; } }       /* most of them stand before the piece of wall that has to fall */
      if (t && r < 0.62) { const g = Math.atan2(a.cy - t.y, a.cx - t.x) + rrange(-0.8, 0.8), d = (a.rg || 11) - 2.5 + rnd() * 2.5; if (go(p, clampX(t.x + Math.cos(g) * d), clampY(t.y + Math.sin(g) * d), 'besiege', 0, 1.5, 2500)) return; }
      if (go(p, clampX(a.cx + rint(7) - 3), clampY(a.cy + rint(7) - 3), 'camp', 0, 1, 2500)) return; p.g = 'camp'; GOALS.camp.at(p); return;
    }
    case 'attack': if (up && out && ((p.y | 0) !== a.sg.ey || (p.x | 0) !== a.sg.ex) && overWall(p, a.sg, t)) return; if (t) { if (raider(a) && !p.loot) { const b = a.k === 'hinderlaag' ? doneB(t, 'store') : pick([doneB(t, 'store')].concat(t.blds.filter(z => z.type === 'field' && z.st)).filter(Boolean)); if (b && goB2(p, b, 'plunder')) return; } if (dist2(p.x, p.y, t.x, t.y) > 30 && go(p, clampX(t.x + rint(7) - 3), clampY(t.y + rint(7) - 3), 'march', 0, 1, 4000)) return; } p.g = 'march'; act(p, A.GUARD, 0.7 + rnd()); return;
    case 'home': { const s = S.tById.get(a.src); if (!s || dist2(p.x, p.y, s.x, s.y) < 40 || !go(p, s.x, s.y, 'homeward', 0, 4, 9000)) armyHome(p); return; }
  }
  p.army = 0;
}
function plunderStep(p) {
  const a = S.aById.get(p.army), b = S.bById.get(p.gi), t = a && S.tById.get(a.tgt); if (!a || !t) return; p.loot = 1; if (b && b.type === 'field') { if (b.st) { const n = b.st === 2 ? 4 : 1; a.loot.food = (a.loot.food || 0) + n; b.st = CROP[b.kind] && !CROP[b.kind].sow ? 1 : 0; b.gr = 0; b.vis = 1; } return; }
  if (a.k === 'hinderlaag') { t.wood *= 0.75; return; } const n = Math.min(6, Math.floor(t.food * 0.09)); t.food -= n; a.loot.food = (a.loot.food || 0) + n; const g = Math.min(1, Math.floor(t.gold)); t.gold -= g; a.loot.gold = (a.loot.gold || 0) + g; if (t.tools > 3 && chance(0.4)) { t.tools--; a.loot.tools = (a.loot.tools || 0) + 1; }
}
const mightOf = (p, r, e) => clamp(p.hp / p.mhp, 0.2, 1) * (1 + p.skill) * (p.job === 'soldaat' ? 1.3 : 1) * RACES[p.race].str / 10 * (1 + 0.16 * e + (p.armed ? 0.3 : 0)) * (p.hero ? 4 : 1) * unitMight(p);
function armyTick(a, dt) {
  a._dt = (a._dt || 0) + dt; if (a._dt < 0.2) return; dt = a._dt; a._dt = 0;       /* five times a second is often enough, also when the screen draws sixty pictures */
  const R = S.rById.get(a.realm), P = []; let sx = 0, sy = 0, close = 0; for (const id of a.ppl) { const p = S.pById.get(id); if (!p || p.army !== a.id) continue; P.push(p); sx += p.x; sy += p.y; if (dist2(p.x, p.y, a.mx, a.my) < 49) close++; } const n = P.length; if (n !== a.ppl.length) a.ppl = P.map(p => p.id); if (!n || !R) return disband(a); a.x = sx / n; a.y = sy / n; a.n = n;
  if (a.bat) { const b = battleOf(a.bat); if (b) { if (S.time - b.t0 > DAY * 2.5) endBattle(b, -1); else if (battleLead(b) === a.id) battleTick(b, dt); return; } a.bat = 0; } if (a.state === 'battle') a.state = a.bs && a.bs !== 'battle' ? a.bs : 'march'; if (a.state === 'home') { if (S.time - a.t1 > DAY * 4) disband(a); return; }
  const w = a.war && S.wars.find(q => q.id === a.war), t = S.tById.get(a.tgt), raid = raider(a), F1 = S.rById.get(a.foe); if ((a.war && !w) || !t || !F1 || S.time - a.t0 > DAY * 11) return armyTurn(a);
  armyHeart(a, P, dt);
  if (n < (a.nb || a.n0) * breakAt(a, raid)) { const by = S.rById.get(t.realm); if (a.state === 'siege' || a.state === 'attack') { addLog('zwaard', raid ? `${t.name} jaagt de plunderaars uit ${(S.tById.get(a.src) || { name: 'den vreemde' }).name} weg` : `${t.name} houdt stand: het leger van ${rN(R)} slaat op de vlucht`, t.x, t.y, 2); t.feast = Math.max(t.feast, DN + 1); if (by) by.lastWin = S.time; } addMod(a.realm, a.foe, 'verslagen leger', -5); warPoint(w, a.foe, 1); a.mor = Math.min(a.mor, 18); return armyTurn(a); }
  if (a.state === 'muster') { if (a.k === 'leger' && !a.ask && S.time - a.t0 > 1) { a.ask = 1; askFriends(a); } if (close >= n * 0.75 && S.time - a.t0 > 3 || S.time - a.t0 > DAY * 0.6) { a.state = 'march'; for (const p of P) { if (p.foe) continue; const q = findPath(p.x, p.y, a.mx, a.my, 3000, 3); if (!q) continue; p.path = q.concat(a.path); p.pi = 0; p.g = 'march'; p.act = A.WALK; p.inside = 0; p.tx = a.cx; p.ty = a.cy; p.tn = 6; p.tries = 0; } } return; }
  const friend = t.realm !== a.foe && (a.k === 'ontzet' || a.k === 'hulp' || a.k === 'veld' || a.k === 'uitval'), mate = a.k === 'mee' ? S.aById.get(a.mid) : null; if (a.k === 'mee' && (!mate || mate.state === 'home')) return armyTurn(a); if (!friend && t.realm !== a.foe) return armyTurn(a);
  a.scan = (a.scan || 0) - dt;
  if (a.state === 'march') {
    if (HN > 21.3 || HN < 4.6) { for (const p of P) if (p.path && !p.foe && p.path.length - p.pi > 5) nap(p, ((HN > 12 ? 29 - HN : 5 - HN) + rnd() * 0.3) * HOUR); }
    if (a.scan <= 0) {
      a.scan = 0.7; if (seekBattle(a)) return; if (a.k === 'leger' && !a.so && dist2(a.x, a.y, t.x, t.y) < 3600) { a.so = 1; sortie(a, w, t); }
      if (a.k === 'veld') { const e = S.aById.get(a.vs); if (!e || e.state === 'home' || S.time - a.t0 > DAY * 3) return armyTurn(a); if (e.state === 'siege' || e.state === 'attack') { a.k = 'ontzet'; a.cx = t.x; a.cy = t.y; for (const p of P) if (!p.foe) { p.path = null; p.g = ''; p.t = rnd(); } } }       /* the enemy went another way: back to the village */
      if (a.hold && (S.time > a.hold || S.armies.every(q => q.mid !== a.id || q.state === 'home' || q.join))) { a.hold = 0; for (const p of P) if (!p.foe) { p.path = null; p.g = ''; p.t = rnd() * 0.5; } }
      else if (a.hold && dist2(a.x, a.y, a.mx, a.my) > 90) for (const p of P) if (p.path && !p.foe) { p.path = null; p.g = ''; p.t = rnd(); }       /* a little outside the village they wait for their friends */
      for (const p of P) if (!p.foe && p.path) { const e = nearest(p.x, p.y, 6, false, q => hostile(p, q)); if (e) { p.foe = e.id; p.path = null; p.g = ''; } } }
    if (mate && !a.join) { const by = dist2(a.x, a.y, mate.x, mate.y) < 200; if (by || !mate.hold && S.time > (a.next || 0)) { a.next = S.time + 8; if (by) a.join = 1; a.cx = by ? mate.cx : clampX(mate.x); a.cy = by ? mate.cy : clampY(mate.y); for (const p of P) if (!p.foe) { p.path = null; p.g = ''; p.t = rnd(); } } }       /* friends look for each other, and go on together */
    if (a.k === 'veld') return; const far1 = ((a.rg || 11) + 3.7) ** 2; let at = 0; for (const p of P) if (dist2(p.x, p.y, t.x, t.y) < far1) at++; if (at < Math.max(2, n * 0.4)) return; if (mate) { if (mate.state === 'siege' || mate.state === 'attack') { a.state = mate.state; a.t1 = S.time; for (const p of P) if (!p.foe) { p.nap = null; p.path = null; p.g = ''; p.t = rnd(); } } return; } a.t1 = S.time; a.next = S.time + DAY * 0.3;
    if (friend) { a.state = 'attack'; if (!t.siege) return armyTurn(a); if (a.k !== 'uitval') addLog('zwaard', a.k === 'hulp' ? `Hulp voor ${t.name}: de bondgenoten zijn er` : `Het ontzettingsleger bereikt ${t.name}`, t.x, t.y, 2); raiseAlarm(t, 10); const e = S.aById.get(t.siege); if (e && startBattle(a, e)) return; for (const p of P) { p.nap = null; p.path = null; p.g = ''; p.t = rnd() * 0.5; const q = e && nearest(p.x, p.y, 26, false, z => z.army === e.id && !z.inside); if (q) p.foe = q.id; } return; }
    if (raid) { a.state = 'attack'; const s = S.tById.get(a.src), nm = s ? s.name : R.name; addLog('zwaard', a.k === 'hinderlaag' ? `Elfen uit ${nm} verjagen de houthakkers van ${t.name}: het woud is geen brandhout` : R.race === RACE_ORC ? `Orks uit ${nm} plunderen ${t.name}` : `Een bende uit ${nm} plundert ${t.name}`, t.x, t.y, 2); addMod(a.realm, a.foe, a.k === 'hinderlaag' ? 'wraak van het woud' : 'plundering', a.k === 'hinderlaag' ? -5 : -13, 0.98); }
    else { if (t.siege && t.siege !== a.id) { a.state = 'attack'; } else { a.state = 'siege'; t.siege = a.id; a.sg = null; if (fresh('beleg' + t.id, 3)) addLog('zwaard', `${RN(R)} belegert ${t.name}`, t.x, t.y, 2); } }
    if (!raid || a.k !== 'hinderlaag') raiseAlarm(t, raid ? 9 : 6); for (const p of P) { p.nap = null; if (!p.foe) { p.path = null; p.g = ''; p.t = rnd() * 0.6; } } return;
  }
  if (mate) { if (mate.state !== a.state && (mate.state === 'siege' || mate.state === 'attack')) { a.state = mate.state; for (const p of P) if (!p.foe) { p.nap = null; p.path = null; p.g = ''; p.t = rnd() * 0.5; } } if (a.state === 'attack') trapStep(a, t, P, dt); return; }       /* friends do what the army does that they came with */
  if (a.state === 'siege') { siegeTick(a, P, t, R, w, dt); return; }       /* tents, engines, hunger and all the ways it can end (35_siege.js) */
  // storming, plundering or relieving
  trapStep(a, t, P, dt); if (climbs(a)) waveOf(a, P, t);
  let at = 0, done = 0; for (const p of P) { if (dist2(p.x, p.y, t.x, t.y) < 170) at++; if (p.loot) done++; }
  if (friend) { const e = t.siege && S.aById.get(t.siege); if (!e || S.time - a.t1 > DAY * 1.2) { if (!e) warPoint(w, a.realm, 1); return armyTurn(a); } if (a.scan <= 0) { a.scan = 1.5; for (const p of P) if (!p.foe && !p.path) { const q = nearest(p.x, p.y, 24, false, z => z.army === e.id && !z.inside); if (q) p.foe = q.id; } } return; }
  if (at > 0 && a.k !== 'hinderlaag') { t.alarm = Math.max(t.alarm, S.time + 5); S.blow = { k: 'oorlog', t: S.time }; if ((R.race === RACE_ORC || R.aggro > 0.8) && chance((raid ? 0.05 : 0.03) * dt)) { const b = pick(t.blds); if (b && b.type !== 'fire' && b.prog >= 1) ignite((b.y + (b.h >> 1)) * G.W + b.x + (b.w >> 1)); } }
  if (raid) { if (done >= n * 0.8 || S.time - a.t1 > DAY * 0.28) armyTurn(a); return; }
  let def = 0; near(t.x, t.y, 11, false, q => { if (!q.inside && isAdult(q) && q.army !== a.id && !q.held && (q.town === t.id ? (q.job === 'soldaat' || q.foe) : q.army && sideOf(q) === t.realm)) def++; }); if (!def && at >= 2) { a.cap += dt; if (a.cap > 11) capture(t, R, a, w, a.sg && a.sg.how || 'storm'); } else a.cap = Math.max(0, a.cap - dt * 0.5); if (S.time - a.t1 > DAY * 0.9) stormBack(a, t);
}
/* strength of the attackers against that of everybody who can defend the village */
const rawMight = (p, r) => mightOf(p, r, r ? r.era : eraOf(p)) * (p.u ? 1 : Math.sqrt(FOLKEDGE[p.race] * (r ? 1 : HOMEFOLK[p.race])));       /* somebody who has not taken up his weapon yet */
function homeMight(t) { let v = 0; for (const p of t.people) if (!p.army && !p.trip && fighterNow(p, t)) v += rawMight(p, 0) * homeEdge(p); return v; }
function balance(a, P, t, R) { let me = 0, them = homeMight(t); for (const p of P) me += mightOf(p, R, R.era); for (const q of S.armies) if (q.mid === a.id && q.state === a.state) me += armyMight(q); for (const q of S.armies) if (q.realm === t.realm && dist2(q.x, q.y, t.x, t.y) < 300) for (const id of q.ppl) { const p = S.pById.get(id); if (p) them += mightOf(p, 0, t.era); } const k = mixEdge(mixOf(P).r, mixOf(t.people.filter(p => !p.army && p.u && fighterNow(p, t))).r); return [me * k, them]; }
const CAPSOFT = { overgave: [22, 0.12], opstand: [26, 0.1], verraad: [2, 0.36], honger: [8, 0.2], storm: [-6, 0.45], bres: [-6, 0.45], ladder: [-4, 0.45], toren: [-4, 0.45] };       /* how they got in: extra loyalty, and what part of the stores is taken */
function capture(t, R, a, w, how) {
  gateKeep(t, 0); const old = S.rById.get(t.realm), last = old && townsOf(old).length === 1, soft = CAPSOFT[how] || [0, 0.3]; if (w) { w.lastCap = S.time; if (w.a === R.id) w.ta++; else w.tb++; warPoint(w, R.id, 3); } t.siege = 0; t.alarm = 0; fx('done', t.x, t.y); const loot = {}; for (const k of ['food', 'gold', 'iron', 'tools']) { const g = Math.floor(t[k] * soft[1]); t[k] -= g; loot[k] = g; }
  if (a) { for (const k in loot) a.loot[k] = (a.loot[k] || 0) + loot[k]; }
  // a beaten people with a single village often keeps its own chief but pays tribute
  if (last && old && w && how !== 'overgave' && (R.race !== old.race ? chance(0.62) : chance(0.35))) { const L = rel(R.id, old.id); L.trib = { to: R.id, from: old.id, until: S.time + YEAR * (12 + rnd() * 14) }; endWar(w, 0); addLog('vlag', `${RN(old)} onderwerpt zich aan ${rN(R)} en betaalt voortaan schatting`, t.x, t.y, BIG(4)); if (a) armyTurn(a); return; }
  t.realm = R.id; t.captured = S.time + DAY * 10; t.loyal = 30 + soft[0] + (R.race === t.race ? 12 : 0) + (R.faith && R.faith === t.faith ? 10 : 0); addLog('vlag', `${RN(R)} verovert ${t.name}${old ? ' op ' + rN(old) : ''}`, t.x, t.y, BIG(4.5));
  for (const p of t.people.slice()) { if (p.army) continue; if (p.job === 'vorst') { life(p, `werd van de troon gestoten door ${rN(R)}`); if (old && old.ruler === p.id) old.ruler = 0; p.job = ''; p.sched = null; const s = !last && old && S.towns.find(q => q.realm === old.id && q !== t && G.region[q.y * G.W + q.x] === G.region[t.y * G.W + t.x]); if (s) { life(p, `vluchtte uit ${t.name}`); joinTown(p, s, true); } } else if (isAdult(p) && chance(0.4)) life(p, `leefde voortaan onder ${rN(R)}`); }
  t.leader = 0; G.dirtyC = true; if (a) { const stay = a.ppl.map(id => S.pById.get(id)).filter(p => p && p.job === 'soldaat' && !p.spouse).slice(0, 3); for (const p of stay) { p.army = 0; p.armed = 0; p.foe = 0; dropGoal(p); joinTown(p, t, true); p.job = 'soldaat'; life(p, `bleef als bezetter achter in ${t.name}`); } a.ppl = a.ppl.filter(id => !stay.some(p => p.id === id)); aftermath(t, old, R, a, w, how); armyTurn(a); } else aftermath(t, old, R, null, w, how);
  if (old) { if (old.cap === t.id) { const b = townsOf(old).sort((x, y) => y.people.length - x.people.length)[0]; if (b) { old.cap = b.id; if (!old.ruler) succession(old, null); } } checkRealm(old); }
}

/* ------------------------------------------------------------------ the long winters as the peoples remember them */
const TELW = ['', '', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
/* js/31_ages.js calls this when a long time begins */
function ageBegan(k, before, god) {
  const cold = q => q === 'winter' || q === 'nacht', is = cold(k), was = cold(before); if (is && !was) winterFalls(k); else if (was && !is) winterEnds(before); else if (is && S.win && k === 'nacht') S.win.night = 1;
  if (k === 'schemer') for (const r of S.realms) if (r.race === RACE_ORC && !r.mini) r.raidT = Math.min(r.raidT, S.time + DAY * (1 + rnd() * 3));       // orks fetch their winter stock elsewhere
  if (k === 'schemer' || is) for (const a of S.armies.slice()) if (a.state !== 'home' && a.state !== 'attack' && !a.bat && (is || chance(0.5))) armyTurn(a);
  if (is && !was) for (const w of S.wars.slice()) if (!w.of && chance(0.6)) endWar(w, 1);
}
function winterFalls(k) {
  S.win = { t: S.time, y: yearNow(), n: (S.win ? S.win.n : 0) + 1, pop: S.people.length, dead: 0, night: k === 'nacht' ? 1 : 0, r: {} }; for (const r of S.realms) S.win.r[r.id] = [realmPop(r), r.ruler, 0]; for (const t of S.towns) { t.win0 = t.people.length; t.winD = 0; }
}
function winterEnds(before) {
  const W = S.win; if (!W || S.time - W.t < DAY * 1.5) return; const yrs = Math.max(1, Math.round((S.time - W.t) / YEAR)), nm = W.night ? 'de Lange Nacht' : 'de Lange Winter', dy = yrs === 1 ? 'een jaar' : (TELW[yrs] || yrs) + ' jaar'; W.end = S.time; W.left = S.people.length;
  if (!S.winters) S.winters = []; S.winters.push({ y: W.y, yrs, pop: W.pop, left: S.people.length, dead: W.dead, night: W.night }); if (S.winters.length > 40) S.winters.shift();
  if (S.towns.length && W.pop > 6) addLog('sneeuw', `${cap1(nm)} is voorbij. ${W.dead ? `In ${dy} ${W.dead === 1 ? 'stierf er één bewoner' : `stierven er ${W.dead} bewoners`}` : `In ${dy} stierf er niemand`}`, 0, 0, BIG(5));
  const lost = r => { const w0 = W.r[r.id]; let d = 0; for (const t of townsOf(r)) d += t.winD || 0; return w0 && w0[0] > 13 ? d / w0[0] : 0; }, worst = S.realms.filter(r => !r.mini && r.alive).map(r => [r, lost(r)]).sort((a, b) => b[1] - a[1])[0],
    star = S.realms.filter(r => !r.mini && r.alive && W.r[r.id] && (k => k && !k.title && k.id === W.r[r.id][1])(S.pById.get(r.ruler))).sort((a, b) => lost(a) - lost(b) || realmPop(b) - realmPop(a))[0];      // one nickname for a winter: the country that came through best
  for (const r of S.realms) {
    const w0 = W.r[r.id]; if (r.mini || !w0 || w0[0] < 14) continue; let d = 0; for (const t of townsOf(r)) d += t.winD || 0; const loss = d / w0[0], c = S.tById.get(r.cap), k = S.pById.get(r.ruler), same = k && k.id === w0[1]; if (!c) continue;
    if (loss > 0.24) { addLog('sneeuw', `${cap1(nm)} trof ${rN(r)} zwaar: van de ${w0[0]} bewoners stierven er ${d}`, c.x, c.y, BIG(3.4 + loss * 4), k ? k.id : 0); if (same && !k.title) { k.title = pick(['de Onfortuinlijke', 'de Koude']); life(k, `kreeg na ${nm} de bijnaam ${k.title}`); } for (const t of townsOf(r)) if (same) t.loyal = Math.max(0, t.loyal - 12); }
    else if (loss < 0.05 + yrs * 0.012 && same && w0[0] > 25) { r.wl = r.wl && r.wl.id === k.id ? { id: k.id, n: r.wl.n + 1 } : { id: k.id, n: 1 }; const near1 = worst && worst[0] !== r && worst[1] > 0.22 && worst[1] > loss * 4 && (L => L && L.known)(relIf(r.id, worst[0].id)), nw = !k.title && r === star && (r.wl.n > 2 || near1 && chance(0.5)); if (nw) { k.title = r.wl.n > 2 ? pick(k.male ? ['de Winterkoning', 'de Vader van het Volk'] : ['de Winterkoningin', 'de Moeder van het Volk']) : pick(['de Voorzienige', 'de Wijze']); life(k, `kreeg na ${nm} de bijnaam ${k.title}`); } for (const t of townsOf(r)) t.loyal = Math.min(100, t.loyal + 8); if (nw) addLog('kroon', `${r.wl.n > 2 ? `Voor de ${r.wl.n === 3 ? 'derde' : r.wl.n === 4 ? 'vierde' : 'zoveelste'} keer leidt ${k.name} ${rN(r)} door een lange kou` : `${RN(r)} komt bijna ongeschonden door ${nm}, terwijl ${rN(worst[0])} zwaar lijdt`}. Het volk noemt ${jobName(k)} ${k.name} voortaan ${k.title}`, c.x, c.y, BIG(3.2), k.id); }
  }
  for (const p of S.people) { if (!p.town || p.born > W.t) continue; p.wint = (p.wint || 0) + 1; if (p.wint > 1) { const i = p.hist.findIndex(h => /^overleefde /.test(h.text) && /Lange (Winter|Nacht)/.test(h.text)); if (i > 0) p.hist.splice(i, 1); life(p, `overleefde ${TELW[p.wint] || p.wint} Lange Winters`); } else life(p, ageOf(p) < 4 + yrs ? `werd groot in ${nm} van het jaar ${W.y}` : `overleefde ${nm} van het jaar ${W.y}`); }
}
