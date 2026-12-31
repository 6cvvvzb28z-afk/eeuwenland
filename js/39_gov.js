'use strict';
/* Who rules, and what the people think of it: forms of government, elections, unrest, coups, revolutions and civil war. */

const GOV = {
  stam:   { n: 'Stam', d: 'Wie het meeste aanzien heeft, beslist.', mul: { war: 1.1, army: 1, trade: 0.9, know: 0.85, loyal: 4, expand: 1.1 }, fit: [0, 0, 0, 0, 0] },
  kroon:  { n: 'Koninkrijk', d: 'De macht gaat over van ouder op kind.', mul: { war: 1.05, army: 1.1, trade: 1, know: 1, loyal: 0, expand: 1.1 }, fit: [-4, 2, -2, 4, 6] },
  raad:   { n: 'Raad van oudsten', d: 'De oudsten beslissen samen en zonder haast.', mul: { war: 0.6, army: 0.85, trade: 1, know: 1.05, loyal: 5, expand: 0.8 }, fit: [3, -6, 0, 12, -4] },
  repub:  { n: 'Republiek', d: 'Vooraanstaande families kiezen elke acht jaar een consul.', term: 8, mul: { war: 0.85, army: 0.95, trade: 1.25, know: 1.15, loyal: -2, expand: 1 }, fit: [-2, 2, 2, 10, 0] },
  demo:   { n: 'Democratie', d: 'Elke volwassene mag stemmen, elke vier jaar.', term: 4, mul: { war: 0.45, army: 0.75, trade: 1.2, know: 1.2, loyal: 6, expand: 0.9 }, fit: [-3, -3, 4, 14, -8] },
  gilde:  { n: 'Gildenstaat', d: 'De rijke gilden kiezen elke tien jaar een meester.', term: 10, mul: { war: 0.7, army: 0.9, trade: 1.4, know: 1.1, loyal: -2, expand: 0.9 }, fit: [2, 8, -6, 10, 4] },
  tempel: { n: 'Priesterstaat', d: 'De hogepriester regeert in naam van het geloof.', mul: { war: 0.95, army: 0.95, trade: 0.8, know: 0.9, loyal: 3, expand: 1 }, fit: [2, 0, 5, 4, 3] },
  heer:   { n: 'Krijgsheerschap', d: 'Wie het leger heeft, heeft de macht.', mul: { war: 1.6, army: 1.5, trade: 0.7, know: 0.85, loyal: -8, expand: 1.2 }, fit: [9, 13, 8, -8, 16] },
};
/* titles [man, vrouw] ; empty = the usual title of that people */
const GOVT = {
  stam: [['stamhoofd', 'stamhoofd'], ['woudhoeder', 'woudhoedster'], ['klanhoofd', 'klanhoofd'], ['krijgsheer', 'krijgsvrouwe'], ['dorpsoudste', 'dorpsoudste']], raad: [['raadsoudste', 'raadsoudste']], repub: [['consul', 'consul']], demo: [['eerste burger', 'eerste burger']], gilde: [['gildemeester', 'gildemeesteres']], tempel: [['hogepriester', 'hogepriesteres']],
  heer: [['generaal', 'generaal'], ['pijlheer', 'pijlvrouwe'], ['hamermeester', 'hamermeesteres'], ['opperkrijgsheer', 'opperkrijgsvrouwe'], ['opperkabouter', 'opperkabouter']],
};
const GOV_HOME = ['kroon', 'raad', 'gilde', 'heer', 'demo'];
const GOV_NAME = { kroon: 'Koninkrijk', repub: 'Republiek', demo: 'Vrije Staat', gilde: 'Gildenstaat', tempel: 'Heilig Rijk', raad: 'Raad van', heer: 'Legerstaat' };
const PREFIX = /^(Koninkrijk|Keizerrijk|Hertogdom|Graafschap|Rijk van|Hof van|Kring van|Klan|Bergrijk|De Hallen van|Stam van|Horde|Gemeenschap|Republiek|Vrije Staat|Heilig Rijk|Legerstaat|Gildenstaat|Raad van|Dorpenbond|Het|De)\s+/;
CAUSE.opstand = 'kwam om tijdens de opstand'; CAUSE.duel = 'verloor het duel om de macht';
DOING.rally = ['loopt naar het protest', 'protesteert op het plein']; A.RALLY = 34;
GOALS.rally = { at(p) { act(p, A.RALLY, 5 + rnd() * 5); }, end(p) { p.mood = Math.min(100, p.mood + 1); } };

const govOf = r => (r.gov && GOV[r.gov.k]) || GOV.stam;
const govMul = (r, k) => { if (!r || !r.gov) return 1; const v = govOf(r).mul[k]; return v === undefined ? 1 : v; };
function govTitle(p) { const t = p.town && S.tById.get(p.town), r = t && S.rById.get(t.realm); if (!r || r.ruler !== p.id || !r.gov) return ''; const a = GOVT[r.gov.k]; if (!a) return ''; const q = a[p.race] || a[0]; return q[p.male ? 0 : 1]; }
function govInit(r) { if (!r.gov) r.gov = { k: 'stam', since: S.time, term: 0, unrest: 12, last: -1e9 }; }
function govInfo(r) { govInit(r); const G0 = govOf(r), u = unrestWhy(r); return { k: r.gov.k, name: G0.n, desc: G0.d, unrest: Math.round(r.gov.unrest), reasons: u, since: yearOf(r.gov.since), next: G0.term ? yearOf(r.gov.term) : 0, rising: !!r.gov.up }; }

/* what makes people angry or content; shown to the player too */
function unrestWhy(r) {
  const o = [], add = (n, v) => { v = Math.round(v); if (v) o.push({ n, v }); }, g = r.gov, ts = townsOf(r), k = S.pById.get(r.ruler); let m = 0, n = 0, hun = 0, cap = 0, bare = 0, sick = 0, other = 0, bad = 0;
  for (const t of ts) { for (const p of t.people) { m += p.mood; n++; if (!p.home && isAdult(p)) bare++; if (p.sick) sick++; if (r.faith && p.faith && p.faith !== r.faith) other++; } if (t.hunger > 0 || t.food < t.eat * 0.5) hun++; if (t.captured > S.time) cap++; if (t.crop && t.crop.v < 0 && t.crop.until > S.time) bad++; } m = n ? m / n : 50; n = Math.max(1, n);
  add(m < 58 ? 'somber volk' : 'tevreden volk', clamp((60 - m) * 0.6, -11, 30)); if (hun) add('honger', 26 * hun / ts.length + 6); if (bad) add('mislukte oogst', 14 * bad / ts.length + 3); if (bare > 2 && bare / n > 0.12) add('mensen zonder dak boven hun hoofd', Math.min(16, 60 * bare / n)); if (sick / n > 0.08) add('ziekte in het land', Math.min(14, 60 * sick / n)); if (cap) add('veroverde dorpen', 14 * cap / ts.length + 4);
  const pl = q => r.policy && r.policy[q] > S.time; if (pl('belasting')) add('zware belasting', 17); if (pl('dwang')) add('geloofsdwang', 9); if (pl('feest')) add('volksfeesten', -10); if (pl('graan')) add('zuinige maaltijden', 5); if (pl('vrij')) add('vrijheid van geloof', -4); if (other / n > 0.3 && !pl('vrij')) add('onenigheid over het geloof', (g.k === 'tempel' ? 26 : 13) * other / n + 2);
  const w = S.wars.filter(z => z.a === r.id || z.b === r.id); for (const z of w) { const lost = z.a === r.id ? z.la : z.lb, d = (S.time - z.start) / DAY; if (lost > 2) add('gevallenen in de oorlog', Math.min(16, lost * 1.1)); if (d > 5) add('de oorlog duurt lang', Math.min(12, d)); }
  // the longer few people decide and the more everyone knows, the more they want a say
  const yrs = (S.time - g.since) / YEAR, few = g.k === 'kroon' || g.k === 'heer' || g.k === 'tempel'; if (few && r.era >= 1) add('het volk wil meebeslissen', (r.era * 4 + Math.min(9, yrs / 9)) * (g.k === 'kroon' ? 1 : 1.25)); else if (yrs > 70) add('alles blijft altijd hetzelfde', Math.min(10, (yrs - 70) / 8)); if (ts.length > 4) add('verre dorpen voelen zich vergeten', Math.min(14, (ts.length - 4) * 2.6));
  if (g.scan && g.scan.until > S.time) add(g.scan.n, 26 * clamp((g.scan.until - S.time) / (YEAR * 3), 0.25, 1));
  if (k) { const a = ageOf(k) / RACES[k.race].life; if (has(k, 'wreed')) add(`${k.name} is meedogenloos`, 13); if (has(k, 'lui')) add(`${k.name} doet weinig`, 8); if (a > 0.92) add(`${k.name} is erg oud`, 6); if (a < 0.3 && few) add(`${k.name} is nog jong`, 6); if (has(k, 'wijs')) add(`${k.name} is wijs`, -7); if (has(k, 'charm') || has(k, 'vriend')) add(`${k.name} is geliefd`, -7); if (k.hero) add('een halfgod aan de macht', -15); if (yrs < 3) add('nieuw begin', -10); } else add('niemand regeert', 18);
  add(`${govOf(r).n.toLowerCase()} ${govOf(r).fit[r.race] > 0 ? 'past niet bij dit volk' : 'past bij dit volk'}`, govOf(r).fit[r.race]); if (g.stir > S.time) add('opruiende stemmen', 34); if (g.calm > S.time) add('hemelse kalmte', -34); return o;
}
/* now and then a ruler does something that nobody forgets for years */
const SCHANDAAL = [['goud dat uit de schatkist verdween', k => `Er is goud verdwenen uit de schatkist van ${k}`], ['een onterechte straf', k => `Een onschuldige is gestraft in ${k}. Het volk is woedend`], ['vriendjes op mooie posten', k => `De beste posten in ${k} gaan naar vrienden van de macht`], ['een beloofd feest dat nooit kwam', k => `Het beloofde feest in ${k} gaat niet door`], ['een geheime afspraak met de buren', k => `Een geheime afspraak met de buren lekt uit in ${k}`]];
function scandal(r, cap) { const k = S.pById.get(r.ruler); if (!k || S.time - r.gov.since < YEAR * 4) return; const pr = 0.0013 * (has(k, 'lui') || has(k, 'wreed') || has(k, 'ambitie') ? 2.2 : has(k, 'wijs') || k.hero ? 0.35 : 1); if (!chance(pr)) return; const q = pick(SCHANDAAL); r.gov.scan = { n: q[0], until: S.time + YEAR * (3 + rnd() * 3) }; addLog('ruzie', q[1](rN(r)), cap.x, cap.y, 2, k.id); life(k, `kwam in opspraak om ${q[0]}`); }

/* ---- once a day ---- */
function govDay(r) {
  govInit(r); const g = r.gov, ts = townsOf(r); if (!ts.length) return; if (g.up) return; const cap = S.tById.get(r.cap); if (!cap) return;
  const goal = clamp(22 + unrestWhy(r).reduce((s, q) => s + q.v, 0), 0, 100); g.unrest = clamp(g.unrest + (goal - g.unrest) * 0.085, 0, 100);
  if (g.k === 'stam' && (r.pop >= 55 || ts.length > 1)) { let to = GOV_HOME[r.race]; if (r.race === RACE_HUMAN && chance(0.18)) to = 'repub'; if (r.race === RACE_DWARF && chance(0.4)) to = 'kroon'; if (r.race === RACE_GNOME && chance(0.35)) to = 'raad'; if (r.race === RACE_ELF && chance(0.3)) to = 'kroon'; setGov(r, to, ''); const k = S.pById.get(r.ruler); addLog('kroon', to === 'kroon' ? `${RN(r)} is geboren${k ? `: ${fullName(k)} laat zich kronen tot ${jobName(k)}` : ''}` : `De stam groeit uit tot ${rN(r)}${k ? `, met ${fullName(k)} als ${jobName(k)}` : ''}`, cap.x, cap.y, 2, k ? k.id : 0); return; }
  const G0 = govOf(r); if (G0.term && S.time > g.term && !r.war) election(r);
  // slow, peaceful change
  if (r.era >= 2 && g.unrest < 30 && S.time - g.since > YEAR * 30 && chance(0.0016)) { const k = S.pById.get(r.ruler); const to = g.k === 'kroon' ? (chance(0.5) ? 'demo' : 'repub') : g.k === 'repub' ? 'demo' : g.k === 'heer' ? 'kroon' : ''; if (to && govOf({ gov: { k: to } }).fit[r.race] < 9) { const was = r.name; setGov(r, to, ''); addLog('kroon', k ? `${fullName(k)} geeft vrijwillig macht aan het volk: ${inZin(was)} wordt ${rN(r)}` : `${opZin(was)} wordt ${rN(r)}`, cap.x, cap.y, 3); if (govOf(r).term) election(r); return; } }
  if (cap.fshare > 0.85 && g.k !== 'tempel' && g.k !== 'stam' && S.time - g.since > YEAR * 25 && chance(0.0014)) { const f = S.fById.get(cap.faith), pr = priestOf(r); if (f && pr && f.ten.open < 0) { const was = r.name; setGov(r, 'tempel', ''); crownNew(r, pr); addLog('geloof', `De tempel neemt de macht over in ${inZin(was)}. ${fullName(pr)} regeert voortaan in naam van ${f.god}`, cap.x, cap.y, 3, pr.id); return; } }
  scandal(r, cap);
  if (g.unrest > 55 && S.time - g.last > YEAR * 5 && chance(0.09)) { g.last = S.time; const why = unrestWhy(r).sort((a, b) => b.v - a.v)[0]; addLog('ruzie', `Onrust in ${rN(r)}: ${why ? why.n : 'het volk mort'}`, cap.x, cap.y, 2); rally(cap, 0.4); }
  if (g.unrest > 72 && !(r.war > 1) && r.pop > 14 && chance((g.unrest - 66) / 170)) uprising(r, cap);
}
function rally(t, part) { for (const p of t.people) if (isAdult(p) && !isOld(p) && !p.army && !p.trip && !p.foe && p.act !== A.SLEEP && p.mood < 70 && chance(part)) { p.path = null; p.g = ''; p.cn = 0; if (!goPlaza(p, t, 'rally')) p.t = 0.3; } }

function setGov(r, k, name) {
  const g = r.gov, old = g.k; g.k = k; g.since = S.time; g.term = S.time + (GOV[k].term || 0) * YEAR; g.unrest = Math.min(g.unrest, 26); g.up = null; if (old !== k || name) { const base = r.name.replace(PREFIX, '').replace(PREFIX, '') || (S.tById.get(r.cap) || { name: r.name }).name, b0 = cap1(base); let nm = r.name;
    if (r.race === RACE_ORC && k === 'heer') nm = /horde/i.test(r.name) ? r.name : 'Horde ' + b0; else if (r.race === RACE_GNOME && k === 'demo') nm = 'Dorpenbond ' + b0; else if (r.race === RACE_ELF && k === 'raad') nm = /^(Hof|Kring|Het)/.test(r.name) ? r.name : 'Kring van ' + b0; else if (k === 'kroon' && /^(Koninkrijk|Hertogdom|Graafschap|Rijk|Bergrijk|Hof|Het |De Hallen)/.test(r.name)) nm = r.name; else if (GOV_NAME[k]) nm = `${GOV_NAME[k]} ${b0}`; if (name) nm = name; if (!S.realms.some(q => q !== r && q.name === nm)) r.name = nm; }
}
function crownNew(r, p) { const o = r.ruler && S.pById.get(r.ruler); if (o && o !== p) { o.job = isOld(o) ? 'oud' : o.town ? '' : 'nomad'; o.sched = null; } const c = S.tById.get(r.cap); if (c && p.town !== c.id) joinTown(p, c, true); r.dyn = p.fam; crown(r, p); }
const canRule = (r, p) => isAdult(p) && !p.army && !p.trip && !p.trek && (!p.prophet || r.gov.k === 'tempel');
function realmFolk(r) { const o = []; for (const t of townsOf(r)) for (const p of t.people) o.push(p); return o; }
function priestOf(r) { let b = null, bv = -1; for (const p of realmFolk(r)) if (isAdult(p) && !p.army && !p.trip && p.faith && (p.job === 'priest' || p.prophet)) { const v = p.dev + (p.prophet ? 60 : 0) + p.cha * 30 + (p.faith === r.faith ? 25 : 0); if (v > bv) { bv = v; b = p; } } return b; }

/* ---- elections ---- */
function election(r, snap) {
  const g = r.gov, now = S.pById.get(r.ruler), full = now && g.who === now.id && g.terms >= 3, all = realmFolk(r).filter(p => (canRule(r, p) && !isOld(p) && p !== now) || (p === now && !full)), k = g.k; /* three terms is enough */ if (!all.length) return false; const val = p => p.cha * 1.4 + (has(p, 'ambitie') ? 0.5 : 0) + (has(p, 'charm') ? 0.4 : 0) + (has(p, 'wijs') ? 0.35 : 0) + (p.hero ? 1.5 : 0) + (k === 'gilde' ? (['smid', 'handel', 'mijn'].includes(p.job) ? 0.7 + p.skill : 0) : k === 'repub' ? Math.min(0.6, ageOf(p) / RACES[p.race].life) + (p.fam === r.dyn ? 0.3 : 0) : Math.min(0.3, p.bonds.length * 0.05)) + (p === now ? (55 - g.unrest) / 70 : 0) + hash2(p.id, dayNow()) * 0.5;
  all.sort((a, b) => val(b) - val(a)); const c = all.slice(0, 3), w = c.map(p => Math.pow(Math.max(0.1, val(p)), 2) * (0.7 + rnd() * 0.7)); let bi = 0; for (let i = 1; i < c.length; i++) if (w[i] > w[bi]) bi = i; const win = c[bi], pct = Math.round(w[bi] / w.reduce((a, b) => a + b, 0) * 100), cap = S.tById.get(r.cap); g.term = S.time + GOV[k].term * YEAR; g.votes = c.map((p, i) => ({ n: fullName(p), v: Math.round(w[i] / w.reduce((a, b) => a + b, 0) * 100), id: p.id })); if (cap) { rally(cap, 0.25); cap.feast = Math.max(cap.feast, dayNow()); }
  if (win === now) g.terms = g.who === win.id ? (g.terms || 1) + 1 : 2; else g.terms = 1; g.who = win.id;
  if (win === now) { addLog('kroon', `${fullName(win)} is herkozen in ${rN(r)} (${pct}%)`, win.x, win.y, 1, win.id); life(win, `werd herkozen als ${jobName(win)}`); return true; } const o = now ? now.name : ''; crownNew(r, win); addLog('kroon', snap ? `${RN(r)} kiest ${fullName(win)} tot ${jobName(win)}` : `Verkiezingen: ${fullName(win)} wint met ${pct}%${o ? ` en volgt ${o} op als ${jobName(win)} van ${rN(r)}` : ` in ${rN(r)}`}`, win.x, win.y, 2, win.id); return true;
}

/* ---- the ruler has died or left ---- */
function govSuccession(r, old) {
  govInit(r); const k = r.gov.k; if (GOV[k].term) { return election(r, true); } const all = realmFolk(r).filter(p => canRule(r, p)); if (!all.length) return false; const put = (p, txt, imp = 2) => { crownNew(r, p); if (old) addLog('kroon', txt, p.x, p.y, imp, p.id); return true; };
  if (k === 'raad') { const p = all.slice().sort((a, b) => (ageOf(b) / RACES[b.race].life + (has(b, 'wijs') ? 0.3 : 0) + b.cha * 0.2) - (ageOf(a) / RACES[a.race].life + (has(a, 'wijs') ? 0.3 : 0) + a.cha * 0.2))[0]; return put(p, `De oudsten van ${rN(r)} wijzen ${fullName(p)} aan als ${GOVT.raad[0][0]}`); }
  if (k === 'tempel') { const p = priestOf(r); if (p) return put(p, `${fullName(p)} wordt ${GOVT.tempel[0][p.male ? 0 : 1]} van ${rN(r)}`); r.gov.k = 'kroon'; return false; }
  if (k === 'heer') { const s = all.sort((a, b) => (b.skill + b.brave + (b.job === 'soldaat' ? 0.8 : 0) + (b.hero ? 3 : 0)) - (a.skill + a.brave + (a.job === 'soldaat' ? 0.8 : 0) + (a.hero ? 3 : 0))); const a = s[0], b = s[1]; if (b && old && chance(0.55)) { b.hp = 0; put(a, `${fullName(a)} verslaat ${fullName(b)} in een duel en grijpt de macht in ${rN(r)}`, 3); die(b, 'duel', a); return true; } return put(a, `${fullName(a)} neemt het bevel over ${rN(r)}`); }
  if (k === 'kroon' && old) { // heirs who fight each other
    const ks = old.kids.map(q => S.pById.get(q.id)).filter(q => q && canRule(r, q) && q.town && S.tById.get(q.town) && S.tById.get(q.town).realm === r.id).sort((x, y) => x.born - y.born), ts = townsOf(r); if (ks.length > 1 && ts.length > 2 && chance(0.22)) { const [a, b] = ks; put(a, `${fullName(a)}, ${a.male ? 'zoon' : 'dochter'} van ${old.name}, bestijgt de troon van ${rN(r)}`, 2); civilWar(r, b, `${b.male ? 'Broer' : 'Zus'} ${fullName(b)} erkent dat niet`); return true; } }
  return false;
}

/* ---- when it boils over ---- */
function uprising(r, cap) {
  const g = r.gov, k = S.pById.get(r.ruler), folk = cap.people.filter(p => isAdult(p) && !isOld(p) && !p.army && !p.trip && p !== k); if (folk.length < 6) return; const why = unrestWhy(r).sort((a, b) => b.v - a.v)[0], sold = folk.filter(p => p.job === 'soldaat'), ts = townsOf(r);
  if (ts.length > 3 && chance(0.4)) { const far = ts.filter(t => t !== cap).sort((a, b) => a.loyal - b.loyal)[0], lead = far && far.people.filter(p => canRule(r, p)).sort((a, b) => b.cha + b.brave - a.cha - a.brave)[0]; if (lead) { civilWar(r, lead, `${fullName(lead)} roept de dorpen op tot opstand`); return; } }
  const pr = priestOf(r); let kind = 'volk', lead = null; if (sold.length > 3 && g.k !== 'heer' && chance(0.38)) { kind = 'leger'; lead = sold.sort((a, b) => b.cha + b.brave + (has(b, 'ambitie') ? 1 : 0) - a.cha - a.brave - (has(a, 'ambitie') ? 1 : 0))[0]; } else if (pr && cap.fshare > 0.6 && g.k !== 'tempel' && chance(0.3)) { kind = 'tempel'; lead = pr; } if (!lead) lead = folk.filter(p => !p.prophet).sort((a, b) => b.cha + b.brave * 0.6 + (100 - b.mood) / 90 - a.cha - a.brave * 0.6 - (100 - a.mood) / 90)[0]; if (!lead) return;
  const rebels = folk.filter(p => p !== lead && (kind === 'leger' ? p.job === 'soldaat' || chance(0.15) : p.job !== 'soldaat' && p.mood < 62 && chance(0.55))).slice(0, 26), guards = folk.filter(p => p !== lead && !rebels.includes(p) && (p.job === 'soldaat' || (p.mood > 60 && p.brave > 0.55))).slice(0, 18), pairs = Math.min(6, rebels.length, guards.length); for (let i = 0; i < pairs; i++) { const a = rebels[i], b = guards[i]; for (const [p, q] of [[a, b], [b, a]]) { p.path = null; p.g = ''; p.foe = q.id; p.foeA = 0; p.inside = 0; p.cn = 0; } b.x = clamp(b.x, 1, G.W - 2); if (dist2(a.x, a.y, b.x, b.y) > 120) { a.foe = b.foe = 0; } }
  rally(cap, 0.7); cap.alarm = S.time + 6; const force = rebels.length * 1 + (kind === 'leger' ? 6 : 0) + (kind === 'tempel' ? 4 : 0), hold = guards.length * 1.5 + (k ? k.cha * 4 : 0) + 2; g.up = { until: S.time + DAY * 0.3, kind, lead: lead.id, p: clamp(0.18 + force / (force + hold) * 0.72 + (g.unrest - 70) / 160, 0.12, 0.92) };
  addLog('zwaard', kind === 'leger' ? `Staatsgreep in ${rN(r)}! ${fullName(lead)} omsingelt het raadhuis met soldaten` : kind === 'tempel' ? `Priesters en gelovigen keren zich tegen de macht in ${rN(r)}` : `Revolutie in ${cap.name}! ${why ? cap1(why.n) + ': het volk pikt het niet langer' : 'Het volk pikt het niet langer'}`, cap.x, cap.y, 3, lead.id); S.pending.push({ at: g.up.until, k: 'opstand', r: r.id }); S.risings = (S.risings || 0) + 1;
}
function risingEnds(id) {
  const r = S.rById.get(id); if (!r || !r.gov || !r.gov.up) return; const g = r.gov, u = g.up, lead = S.pById.get(u.lead), k = S.pById.get(r.ruler), cap = S.tById.get(r.cap); g.up = null; if (!cap) return; for (const p of cap.people) if (p.foe) { p.foe = 0; p.g = ''; p.path = null; p.t = 0.4; }
  if (!lead || lead.town !== cap.id || !chance(u.p)) { g.unrest = 44; g.last = S.time; addLog('zwaard', `De opstand in ${cap.name} is neergeslagen${lead ? `. ${fullName(lead)} moet vluchten` : ''}`, cap.x, cap.y, 3); if (lead && lead.town) { life(lead, 'leidde een mislukte opstand'); leaveTown(lead); lead.wait = S.time + 3; lead.land = S.time; } if (k && (has(k, 'wreed') || chance(0.4))) { r.policy = r.policy || {}; r.policy.leger = S.time + YEAR * 5; } return; }
  const was = r.name, on = k ? `${jobName(k)} ${k.name}` : 'de oude heersers'; let to = u.kind === 'leger' ? 'heer' : u.kind === 'tempel' ? 'tempel' : ''; if (!to) { const w = { repub: 3 + r.era, demo: 1 + r.era * 1.6, raad: 2.5, gilde: 1.5, kroon: g.k === 'heer' || g.k === 'tempel' ? 4 : 0.8 }; let s = 0; for (const q in w) { if (q === g.k) w[q] = 0; w[q] = Math.max(0, w[q] - GOV[q].fit[r.race] * 0.28); s += w[q]; } let z = rnd() * s; to = 'repub'; for (const q in w) { z -= w[q]; if (z <= 0) { to = q; break; } } }
  let fate = ''; if (k) { const f = rnd(); if (f < 0.24) { fate = `${on} vindt de dood`; k.hp = 0; r.ruler = 0; } else if (f < 0.62) fate = `${on} wordt verbannen`; else fate = `${on} moet voortaan zelf op het veld werken`; life(k, 'werd verdreven door een opstand'); } const dead = k && k.hp <= 0; setGov(r, to, ''); crownNew(r, lead); life(lead, `leidde de opstand en werd ${jobName(lead)}`); if (dead) die(k, 'opstand'); else if (k && /verbannen/.test(fate) && k.town) { leaveTown(k); k.wait = S.time + 3; k.land = S.time; } g.unrest = 22; g.last = S.time; if (r.policy) { r.policy.belasting = 0; if (u.kind === 'volk') r.policy.dwang = 0; }
  addLog('kroon', `${opZin(was)} wordt ${rN(r)}: ${fullName(lead)} regeert als ${jobName(lead)}${fate ? `, ${fate}` : ''}`, cap.x, cap.y, 3, lead.id); for (const p of cap.people) p.mood = Math.min(100, p.mood + 12); cap.feast = dayNow(); G.dirtyC = true;
}
/* part of the realm follows someone else and fights for it */
function civilWar(r, lead, txt) {
  const ts = townsOf(r), cap = S.tById.get(r.cap), home = S.tById.get(lead.town); let mine = ts.filter(t => t !== cap && (t === home || t.loyal < 46 || chance(0.35))); if (home && home === cap) { mine = ts.filter(t => t !== cap).sort((a, b) => a.loyal - b.loyal).slice(0, Math.max(1, (ts.length / 2) | 0)); } if (!mine.length || mine.length >= ts.length) return; const seat = mine.includes(home) ? home : mine.sort((a, b) => b.people.length - a.people.length)[0]; if (lead.town !== seat.id) joinTown(lead, seat, true); const old = r.name, q = newRealm(r.race, seat, lead); govInit(q); q.era = r.era; q.know = r.know * 0.95; q.faith = lead.faith || r.faith; q.gov.k = 'stam'; setGov(q, chance(0.5) ? GOV_HOME[r.race] : 'repub', ''); for (const t of mine) { t.realm = q.id; t.loyal = 72; t.orig = q.id; t.captured = 0; } q.pop = realmPop(q); G.dirtyC = true; r.gov.unrest = 34; const L = addMod(r.id, q.id, 'burgeroorlog', -42); L.known = 1; L.v = -60; L.reach = true;
  addLog('zwaard', `Burgeroorlog in ${inZin(old)}! ${txt}. ${mine.length === 1 ? seat.name + ' gaat' : numG(mine.length) + ' dorpen gaan'} verder als ${q.name}`, seat.x, seat.y, 3, lead.id); declareWar(r, q, 'de burgeroorlog'); S.risings = (S.risings || 0) + 1;
}
const numG = n => cap1(['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'][n] || String(n));
function godStir(r, up) { govInit(r); if (up) { r.gov.stir = S.time + DAY * 9; r.gov.calm = 0; r.gov.unrest = Math.min(96, r.gov.unrest + 42); const c = S.tById.get(r.cap); if (c) { addLog('ruzie', `Overal in ${rN(r)} klinken opruiende woorden`, c.x, c.y, 2); rally(c, 0.5); } } else { r.gov.calm = S.time + DAY * 9; r.gov.stir = 0; r.gov.unrest = Math.max(4, r.gov.unrest - 45); const c = S.tById.get(r.cap); if (c) addLog('duif', `Een diepe rust daalt neer over ${rN(r)}`, c.x, c.y, 2); } S.gods++; return 1; }
/* a ruler changes the form by choice (whispered by the god) */
function govChange(r, to) { govInit(r); if (r.gov.k === to) return false; const was = r.name, k = S.pById.get(r.ruler), cap = S.tById.get(r.cap); setGov(r, to, ''); if (GOV[to].term) election(r, true); else if (to === 'tempel') { const p = priestOf(r); if (p) crownNew(r, p); } if (cap) addLog('kroon', `${k ? fullName(k) + ' verandert alles: ' + inZin(was) : opZin(was)} wordt ${rN(r)}`, cap.x, cap.y, 3); return true; }

/* hooks: only installed when the simulation files do not call us themselves */
if (!/govDay/.test(String(realmDay))) { const f = realmDay; realmDay = function (r) { f(r); if (r.alive && S.rById.has(r.id)) govDay(r); }; }
if (!/govInit/.test(String(newRealm))) { const f = newRealm; newRealm = function (race, t, p, name) { const r = f(race, t, p, name); govInit(r); return r; }; }
if (!/govSuccession/.test(String(succession))) { const f = succession; succession = function (r, old) { if (r.alive && govSuccession(r, old)) return; f(r, old); }; }
if (!/govTitle/.test(String(jobName))) { const f = jobName; jobName = function (p) { return (p.job === 'vorst' && govTitle(p)) || f(p); }; }
