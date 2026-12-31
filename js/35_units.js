'use strict';
/* Kinds of soldiers: every people has its own, each good at one thing. A person keeps his kind in p.u ('' = none: he fights as an ordinary villager).
   Four kinds beat each other in a ring: swords cut through spears, spears stop riders, riders ride down shooters, shooters hit slow swords. Engines are for walls, support helps the others.
   UNIT: r = role, era = from which age on, need = building the realm must have, beast = or this animal in the village, w = how many of them people like to take along, per = one on so many men, max = largest part of an army,
   vak = only for trained soldiers, next = what it becomes later on, atk and def = blows given and taken (def low is good), rng = reach, spd = pace,
   mount = animal below him, tool = in his hand, sh = shield (1 round, 2 tall), how = way of fighting (HOW in 69_war.js), helm = helmet per level, good and bad = what the player reads, wacht = 1: not in the field yet, waits for its picture */
const ROLE = { zwaard: 'zwaardvolk', speer: 'speren', schut: 'schutters', rij: 'ruiters', bel: 'belegeraars', steun: 'steun' };
const UNIT = {
  m_speer:  { race: 0, r: 'speer', era: 0, w: 4, atk: 0.95, def: 0.95, rng: 1.35, spd: 1, n: ['speerdrager', 'speerdraagster'], many: 'speerdragers', tool: 't_spear', sh: 1, how: 'stoot', good: 'houdt ruiters tegen', bad: 'zwak tegen zwaarden' },
  m_boog:   { race: 0, r: 'schut', era: 0, w: 3, atk: 0.8, def: 1.15, rng: 4.8, spd: 1, n: ['boogschutter', 'boogschutter'], many: 'boogschutters', tool: 't_bow', how: 'schiet', helm: 'hat_ketel', next: 'm_kruis', good: 'raakt traag voetvolk van ver', bad: 'weerloos tegen ruiters' },
  m_zwaard: { race: 0, r: 'zwaard', era: 1, need: 'smith', w: 4, atk: 1.15, def: 0.85, rng: 0.95, spd: 0.95, n: ['zwaardvechter', 'zwaardvechtster'], many: 'zwaardvechters', tool: 't_sword', sh: 1, how: 'slag', good: 'hakt door speren heen', bad: 'kwetsbaar voor schutters' },
  m_ruiter: { race: 0, r: 'rij', era: 1, need: 'stal', w: 2.4, max: 0.26, atk: 1.15, def: 0.9, rng: 1.1, spd: 1.5, mount: 'tampaard', n: ['ruiter', 'ruiter'], many: 'ruiters', tool: 't_spear', how: 'stoot', next: 'm_ridder', good: 'rijdt schutters onder de voet', bad: 'loopt vast op speren' },
  m_kruis:  { race: 0, r: 'schut', era: 3, need: 'barracks', w: 3.4, vak: 1, atk: 1.05, def: 1, rng: 5.4, spd: 0.95, n: ['kruisboogschutter', 'kruisboogschutter'], many: 'kruisboogschutters', tool: 't_kruisboog', how: 'schiet', helm: 'hat_ketel', good: 'schiet dwars door een harnas', bad: 'weerloos tegen ruiters' },
  m_ridder: { race: 0, r: 'rij', era: 3, need: 'stal', w: 2.6, max: 0.26, vak: 1, atk: 1.35, def: 0.72, rng: 1.2, spd: 1.4, mount: 'tampaard', n: ['ridder', 'ridder'], many: 'ridders', tool: 't_lans', sh: 1, how: 'stoot', helm: 'hat_ridder', good: 'breekt elke linie van schutters', bad: 'loopt vast op speren' },
  m_kata:   { race: 0, r: 'bel', era: 2, need: 'barracks', per: 14, vak: 1, wacht: 1, atk: 0.5, def: 1.2, rng: 6.5, spd: 0.7, wall: 1.3, car: 'k_katapult', n: ['katapultmeester', 'katapultmeester'], many: 'katapulten', tool: 't_hammer', how: 'slag', good: 'gooit gaten in muren', bad: 'weerloos van dichtbij' },

  e_woud:   { race: 1, r: 'schut', era: 0, w: 5, atk: 0.95, def: 1.1, rng: 5.4, spd: 1.08, bos: 1.3, n: ['woudloper', 'woudloopster'], many: 'woudlopers', tool: 't_bow', how: 'schiet', good: 'bijna onzichtbaar in het bos', bad: 'weerloos tegen ruiters' },
  e_maan:   { race: 1, r: 'speer', era: 0, w: 2.8, atk: 1, def: 1, rng: 1.45, spd: 1.08, n: ['maanspeer', 'maanspeer'], many: 'maansperen', tool: 't_spear', how: 'stoot', good: 'houdt ruiters tegen', bad: 'zwak tegen bijlen en zwaarden' },
  e_dans:   { race: 1, r: 'zwaard', era: 1, need: 'smith', w: 2.4, atk: 1.3, def: 1, rng: 0.95, spd: 1.15, n: ['klingdanser', 'klingdanseres'], many: 'klingdansers', tool: 't_sword', how: 'slag', good: 'snel tussen de speren', bad: 'draagt geen harnas' },
  e_hert:   { race: 1, r: 'rij', era: 1, beast: 'hert', w: 2.4, max: 0.26, atk: 1.1, def: 0.95, rng: 1.1, spd: 1.6, mount: 'tamhert', n: ['hertenruiter', 'hertenruiter'], many: 'hertenruiters', tool: 't_spear', how: 'stoot', good: 'haalt elke schutter in', bad: 'loopt vast op speren' },
  e_boom:   { race: 1, r: 'bel', era: 2, need: 'temple', per: 16, vak: 1, wacht: 1, atk: 1.2, def: 0.5, rng: 1.6, spd: 0.65, wall: 1.1, car: 'k_boomreus', n: ['boomhoeder', 'boomhoedster'], many: 'lopende bomen', tool: 't_staff', how: 'slag', good: 'duwt muren omver', bad: 'traag, en bang voor vuur' },

  d_bijl:   { race: 2, r: 'zwaard', era: 0, w: 5, atk: 1.1, def: 0.9, rng: 0.95, spd: 0.9, n: ['bijldrager', 'bijldraagster'], many: 'bijldragers', tool: 't_axe', sh: 1, how: 'slag', good: 'hakt door speren heen', bad: 'traag onder een regen van pijlen' },
  d_werp0:  { race: 2, r: 'schut', era: 0, w: 1.8, atk: 0.85, def: 1, rng: 3.4, spd: 0.9, n: ['steenwerper', 'steenwerpster'], many: 'steenwerpers', tool: 't_pick', how: 'werp', next: 'd_werp', good: 'mikt op traag voetvolk', bad: 'werpt niet ver' },
  d_schild: { race: 2, r: 'speer', era: 1, need: 'smith', w: 4, atk: 0.75, def: 0.52, rng: 1.2, spd: 0.75, n: ['schildwacht', 'schildwacht'], many: 'schildwachten', tool: 't_spear', sh: 2, how: 'stoot', good: 'een muur van schilden die niet wijkt', bad: 'erg traag' },
  d_werp:   { race: 2, r: 'schut', era: 2, need: 'smith', w: 2.2, atk: 1.1, def: 0.95, rng: 3.6, spd: 0.9, n: ['hamerwerper', 'hamerwerpster'], many: 'hamerwerpers', tool: 't_hammer', how: 'werp', good: 'breekt zware helmen', bad: 'werpt niet ver' },
  d_mijn:   { race: 2, r: 'bel', era: 1, per: 13, atk: 0.85, def: 0.95, rng: 0.95, spd: 0.85, wall: 0.8, helm: 'hat_miner', n: ['muurgraver', 'muurgraafster'], many: 'muurgravers', tool: 't_pick', how: 'slag', good: 'graaft onder elke muur door', bad: 'geen held in het open veld' },
  d_bom:    { race: 2, r: 'bel', era: 3, need: 'barracks', per: 16, vak: 1, wacht: 1, atk: 0.9, def: 1.1, rng: 7, spd: 0.6, wall: 1.7, car: 'k_bombarde', n: ['bombardier', 'bombardier'], many: 'bombardes', tool: 't_torch', how: 'slag', good: 'schiet muren aan stukken', bad: 'traag en weerloos van dichtbij' },

  o_knots:  { race: 3, r: 'zwaard', era: 0, w: 5, atk: 1.12, def: 1.05, rng: 0.95, spd: 1, n: ['knokkelaar', 'knokkelaarster'], many: 'knokkelaars', tool: 't_knots', how: 'slag', next: 'o_bijl', good: 'slaat speren aan splinters', bad: 'rent dwars door de pijlen' },
  o_bijl:   { race: 3, r: 'zwaard', era: 2, need: 'smith', w: 5, vak: 1, atk: 1.2, def: 0.92, rng: 0.95, spd: 1, n: ['bijlbeul', 'bijlbeul'], many: 'bijlbeulen', tool: 't_axe', sh: 1, how: 'slag', good: 'klieft schild en speer', bad: 'traag onder een regen van pijlen' },
  o_werp:   { race: 3, r: 'schut', era: 0, w: 3, atk: 1, def: 1.05, rng: 3.4, spd: 1.05, spies: 1, n: ['speerwerper', 'speerwerpster'], many: 'speerwerpers', tool: 't_spear', how: 'werp', good: 'gooit ook ruiters uit het zadel', bad: 'werpt niet ver' },
  o_wolf:   { race: 3, r: 'rij', era: 1, beast: 'wolf', w: 3, max: 0.28, atk: 1.15, def: 1, rng: 1, spd: 1.55, mount: 'tamwolf', n: ['wolvenruiter', 'wolvenruiter'], many: 'wolvenruiters', tool: 't_axe', how: 'slag', good: 'verscheurt schutters', bad: 'loopt vast op speren' },
  o_trom:   { race: 3, r: 'steun', era: 1, per: 18, atk: 0.6, def: 1.1, rng: 0.95, spd: 1, moed: 1, n: ['oorlogstrommelaar', 'oorlogstrommelaarster'], many: 'trommelaars', tool: 't_trom', how: 'trom', good: 'geeft de horde moed', bad: 'vecht zelf nauwelijks' },
  o_trol:   { race: 3, r: 'bel', era: 2, need: 'barracks', per: 18, vak: 1, wacht: 1, atk: 1.7, def: 0.45, rng: 1.5, spd: 0.75, wall: 1.2, car: 'k_trol', n: ['trollendrijver', 'trollendrijfster'], many: 'trollen', tool: 't_staff', how: 'slag', good: 'beukt poorten en muren in', bad: 'traag en dom' },

  k_sling:  { race: 4, r: 'schut', era: 0, w: 5, atk: 1.15, def: 1.05, rng: 5, spd: 1.05, n: ['slingeraar', 'slingeraarster'], many: 'slingeraars', tool: 't_slinger', how: 'zwaai', good: 'mikt beter dan wie ook', bad: 'weerloos tegen ruiters' },
  k_vork:   { race: 4, r: 'speer', era: 0, w: 3.4, atk: 1.15, def: 0.95, rng: 1.5, spd: 1, n: ['hooivorkdrager', 'hooivorkdraagster'], many: 'hooivorkdragers', tool: 't_vork', how: 'stoot', good: 'laat ruiters schrikken', bad: 'zwak tegen bijlen en zwaarden' },
  k_hamer:  { race: 4, r: 'zwaard', era: 1, w: 2.4, atk: 1.2, def: 0.95, rng: 0.95, spd: 1, n: ['hamerkabouter', 'hamerkabouter'], many: 'hamerkabouters', tool: 't_hammer', sh: 1, how: 'slag', good: 'duikt onder de speren door', bad: 'een pannendeksel houdt geen pijl tegen' },
  k_bij:    { race: 4, r: 'steun', era: 1, per: 7, atk: 1, def: 1, rng: 3.6, spd: 1, prik: 1, n: ['bijenkorfwerper', 'bijenkorfwerpster'], many: 'bijenkorfwerpers', tool: 't_korf', how: 'werp', good: 'jaagt een hele groep uit elkaar', bad: 'heeft maar een paar korven' },
  k_malle:  { race: 4, r: 'bel', era: 2, need: 'smith', per: 15, vak: 1, wacht: 1, atk: 1.5, def: 0.6, rng: 4, spd: 0.75, wall: 1, car: 'k_malle', n: ['uitvinder', 'uitvindster'], many: 'malle machines', tool: 't_hammer', how: 'slag', good: 'doet van alles, soms zelfs wat de bedoeling was', bad: 'gaat vaak stuk' },
};
const UNITS_OF = [0, 1, 2, 3, 4].map(r => Object.keys(UNIT).filter(k => UNIT[k].race === r && !UNIT[k].wacht));
/* who beats whom: BEATS[attacker][defender], left out = 1 */
const BEATS = {
  zwaard: { speer: 1.45, schut: 0.8, bel: 1.5 }, speer: { zwaard: 0.85, rij: 2, bel: 1.2 }, schut: { zwaard: 2.4, speer: 1.2, rij: 0.62, bel: 0.8 }, rij: { zwaard: 0.95, speer: 0.55, schut: 2, bel: 1.8, steun: 1.6 }, bel: { rij: 0.8 }, steun: {},
};
/* what drill makes of a people: strength and size already count elsewhere, so the small ones get more out of their weapons. GEAR = one age of difference in craft */
const FOLKEDGE = [1.52, 1.48, 0.88, 0.87, 1.5], GEAR = 1.28;
/* who defends his own village knows every tree and every hole in the ground: that counts most for elves and kabouters */
const HOMEFOLK = [1, 1.45, 1, 1, 2.4];
const unitOf = p => p.u ? UNIT[p.u] : undefined;
/* how good his gear is, 0..4: the age of his village, one less for who had to go without a weapon from the smith */
const GEARNAME = ['leer en hout', 'brons', 'ijzer', 'staal', 'staal met goud'], gearOf = p => clamp(eraOf(p) - (p.armed || p.job === 'soldaat' || p.job === 'vorst' ? 0 : 1), 0, 4);
/* the ground and the sky help or hinder: elves among trees, riders in the mud, bows in the rain or the mist */
function groundEdge(p, U) {
  const i = (p.y | 0) * G.W + (p.x | 0), k = G.terr[i], bos = k === T.FOREST || k === T.JUNGLE || isTree(G.feat[i]); let m = 1; if (U.bos && bos) m *= U.bos; if (U.r === 'rij') { if (bos || k === T.SWAMP) m *= 0.7; if (wetHere(p.x, p.y)) m *= 0.75; if (snowHere(p.x, p.y)) m *= 0.85; } if (U.r === 'schut' && U.rng > 3) { if (wetHere(p.x, p.y)) m *= 0.62; if (S.weather.fog > 0.4) m *= 0.65; } return m;
}
/* an army with courage hits harder: 1 = an ordinary mood */
const heartEdge = p => { const a = p.army && S.aById.get(p.army); return a && a.mor !== undefined ? 0.86 + a.mor * 0.0028 : 1; };
/* how much harder a blow of p lands on q because of what they are; 1 = two villagers */
function unitEdge(p, q) {
  const a = unitOf(p), b = unitOf(q); if (!a && !b) return 1; let m = 1; if (a) { m = a.atk * FOLKEDGE[a.race] * groundEdge(p, a) * (p.army ? heartEdge(p) : HOMEFOLK[a.race]); if (b) { m *= (BEATS[a.r][b.r] || 1) * Math.pow(GEAR, eraOf(p) - eraOf(q)); if (a.spies && b.r === 'rij') m *= 1.9; } else m *= 1.1; } if (b) { m *= b.def; if (b.bos && a && a.rng > 3 && groundEdge(q, b) > 1.1) m *= 0.75; } return m;
}
/* worth of one soldier against an average enemy, for the reckoning of the generals */
const unitMight = p => { const U = unitOf(p); return U ? Math.sqrt(U.atk * FOLKEDGE[U.race] * (p.army ? 1 : HOMEFOLK[U.race]) / U.def) * (U.rng > 3 ? 1.08 : 1) * Math.pow(GEAR, eraOf(p) - 1) : 1; };
/* reach; whoever has no kind fights with his fists, or with the bow he hunts with */
const reachOf = (p, bow) => { const U = unitOf(p); return U ? U.rng : bow ? 4.6 : 0.95; };

/* ---- who becomes what ---- */
/* what a realm can field now, looked up once a day */
const _can = new Map(); let _canS = null;
function canField(r) {
  if (_canS !== S) { _can.clear(); _canS = S; } let c = _can.get(r.id); if (c && c.day === DN && c.era === r.era) return c; const has1 = {}, beasts = {}; for (const t of S.towns) if (t.realm === r.id) { for (const k of ['smith', 'stal', 'barracks', 'temple']) if (doneB(t, k)) has1[k] = 1; if (t.stock) for (const k in t.stock) beasts[k] = (beasts[k] || 0) + t.stock[k]; }
  c = { day: DN, era: r.era, u: {} }; for (const k of UNITS_OF[r.race]) { const U = UNIT[k]; if (r.era >= U.era && (!U.need || has1[U.need]) && (!U.beast || beasts[U.beast] > 0 || has1.stal)) c.u[k] = 1; } _can.set(r.id, c); return c;
}
/* the shares a commander wants: his own customs, bent towards what the enemy is weak against. A wise ruler does that better */
function wantMix(r, foe) {
  const c = canField(r).u, W = {}; let f = null; if (foe) { f = {}; const m = canField(foe).u; let s = 0; for (const k in m) { const w = UNIT[k].w || 0; f[UNIT[k].r] = (f[UNIT[k].r] || 0) + w; s += w; } for (const k in f) f[k] /= s || 1; }
  const k0 = S.pById.get(r.ruler), wise = k0 && (has(k0, 'wijs') || has(k0, 'ambitie')) ? 1.4 : 0.6; for (const k in c) { const U = UNIT[k]; if (U.per) continue; let m = 0; if (f) for (const q in f) m += f[q] * ((BEATS[U.r][q] || 1) - 1); W[k] = U.w * clamp(1 + m * wise, 0.4, 2.2); } return W;
}
/* gives every man of a group his kind; a trained soldier keeps the kind he has, or learns the better one that came after it. siege = engines come along */
function drill(men, r, foe, siege) {
  const can = canField(r).u, n = men.length, cnt = {}, free = []; for (const p of men) { const lay = p.job !== 'soldaat'; let u = p.race === r.race ? p.u : ''; if (u && UNIT[u] && UNIT[u].next && can[UNIT[u].next]) u = UNIT[u].next; if (u && can[u] && !lay && !UNIT[u].per) { p.u = u; cnt[u] = (cnt[u] || 0) + 1; } else free.push(p); }
  free.sort((a, b) => (b.job === 'soldaat') - (a.job === 'soldaat') || b.skill - a.skill); const own = free.filter(p => p.race === r.race), W = wantMix(r, foe); let s = 0; for (const k in W) s += W[k];
  for (const k in can) { const U = UNIT[k]; if (!U.per || U.r === 'bel' && !siege) continue; let m = Math.min(4, Math.floor(n / U.per + 0.35)); while (m-- > 0 && own.length > 1) (U.vak ? own.shift() : own.pop()).u = k; }
  for (const p of own) {
    const lay = p.job !== 'soldaat'; let bk = '', bv = -1e9; for (const k in W) { const U = UNIT[k]; if (lay ? U.era && (U.vak || U.era >= r.era) : U.next && can[U.next]) continue; if (U.max && (cnt[k] || 0) + 1 > n * U.max + 0.5) continue; const v = W[k] / s * n - (cnt[k] || 0); if (v > bv) { bv = v; bk = k; } }        /* villagers called to arms fight with what soldiers used an age ago */
    if (!bk) bk = UNITS_OF[r.race][0]; p.u = bk; cnt[bk] = (cnt[bk] || 0) + 1;
  }
  for (const p of free) if (p.race !== r.race) { const L = UNITS_OF[p.race].filter(k => !UNIT[k].era); p.u = L[p.id % L.length]; }       /* others in the ranks bring the weapon of their own people */
}
/* the standing soldiers of a realm train for their kind, once a day; villagers put their weapons away. A kind that is new to a realm is news */
function drillDay(r) {
  const L = []; for (const t of S.towns) if (t.realm === r.id) for (const p of t.people) if (!p.army) { if (p.job === 'soldaat') L.push(p); else if (p.u) p.u = ''; } if (r.mini) return; if (L.length) drill(L, r, null, 0);
  const c = canField(r).u, K = r.kinds; if (!K) { r.kinds = Object.keys(c); return; }
  for (const k in c) if (!K.includes(k)) { K.push(k); const U = UNIT[k], t = S.tById.get(r.cap); if (!U.era || !t || !(r.sold > 0 || U.per)) continue; const nw = !S.inv['u' + k]; if (nw) S.inv['u' + k] = { t: S.time, r: r.name }; addLog('zwaard', `${RN(r)} leidt de eerste ${U.many} op`, t.x, t.y, nw ? 2 : 1); break; }
}
/* the enemy stands before the village: whoever wants to fight takes what hangs on the wall, the weapons of an age ago */
function callUp(p, t) { const L = UNITS_OF[p.race].filter(k => { const U = UNIT[k]; return !U.vak && !U.per && !U.mount && (!U.era || U.era < (t.era || 0)); }); p.u = L.length ? L[(hash2(p.id, 19) * L.length) | 0] : ''; }
/* {u: {kind: men}, r: {role: men}} of a group of people */
function mixOf(L) { const u = {}, r = {}; for (const p of L) { const U = unitOf(p); if (!U) continue; u[p.u] = (u[p.u] || 0) + 1; r[U.r] = (r[U.r] || 0) + 1; } return { u, r }; }
const menOf = a => { const o = []; for (const id of a.ppl) { const p = S.pById.get(id); if (p) o.push(p); } return o; }, armyMix = a => mixOf(menOf(a));
/* how well one mixture of roles stands against another: 1 = even */
function mixEdge(A1, B1) { let s = 0, n = 0; for (const a in A1) for (const b in B1) { const w = A1[a] * B1[b]; s += w * Math.sqrt((BEATS[a][b] || 1) / (BEATS[b][a] || 1)); n += w; } return n ? s / n : 1; }
/* for the interface: [{k, n, name, role, roleName, good, bad}], many first */
function mixInfo(u) { return Object.keys(u).sort((x, y) => u[y] - u[x]).map(k => { const U = UNIT[k]; return { k, n: u[k], name: u[k] === 1 ? U.n[0] : U.many, role: U.r, roleName: ROLE[U.r], good: U.good, bad: U.bad }; }); }
/* pace on the road: nobody runs ahead of the slowest, so an army stays together */
function armyPace(a) { if (a.pace && a.paceN === a.ppl.length) return a.pace; let v = 1.1; for (const id of a.ppl) { const p = S.pById.get(id), U = p && unitOf(p); if (U && U.spd < v) v = U.spd; } a.paceN = a.ppl.length; return a.pace = Math.max(0.72, v); }
/* what happens besides the wound: bees sting everybody around the target, who then beats the air for a while */
function unitHit(p, q) { const U = unitOf(p); if (U && U.prik) near(q.x, q.y, 1.8, false, z => { if (!z.dead && (z.army || z.foe) && hostile(p, z)) { z.cd = Math.max(z.cd || 0, 1.6); z.hp = Math.max(1, z.hp - 0.6); } }); }
/* the traps around a kabouter village: whoever attacks steps into a hole, a net or a rake. t.trap = how many are left, laid anew for every army */
function trapStep(a, t, P, dt) {
  if (t.race !== RACE_GNOME || (t.era || 0) < 1) return; if (t.trapA !== a.id) { t.trapA = a.id; t.trap = 4 + Math.min(16, t.people.length / 5 | 0); } if (!(t.trap > 0)) return;
  for (const p of P) if (t.trap > 0 && (p.path || p.foe) && dist2(p.x, p.y, t.x, t.y) < 150 && chance(0.05 * dt)) { t.trap--; p.path = null; p.g = ''; p.act = A.IDLE; p.t = 2.5; p.cd = 2.5; p.hp = Math.max(1, p.hp - p.mhp * 0.3); fx('dust', p.x, p.y); }
}

/* ---- tame wolves run along with the orks. a.mee = the army an animal follows; tameThink in 40_animals.js asks wolfAtWar first ---- */
function wolvesAlong(a, src) {
  if (src.race !== RACE_ORC || !src.stock || !(src.stock.wolf > 2)) return; let m = Math.min(5, src.stock.wolf - 2, Math.ceil(a.n0 / 6)); near(src.x, src.y, 26, true, b => { if (m > 0 && b.own === src.id && b.k === 'wolf' && !b.mom && !b.held && !b.mee && (S.time - b.born) / YEAR > b._s.adult) { b.mee = a.id; b.tx = -1; b._p = null; b.st = 0; b.w = 0; rouse(b); m--; } });
}
/* true = it knows what to do */
function wolfAtWar(b, s) {
  const a = S.aById.get(b.mee), t = S.tById.get(b.own); if (!a || !t || a.state === 'home' && dist2(b.x, b.y, t.x, t.y) < 260) { b.mee = 0; return false; } const p = S.pById.get(a.ppl[b.id % a.ppl.length]); if (!p) { b.mee = 0; return false; }
  if (a.state !== 'home' && a.state !== 'muster' && !(a.bat && (battleOf(a.bat) || {}).ph < 3)) { const q = nearest(b.x, b.y, 7, false, z => hostile(p, z)); if (q) { startChase(b, q, 1, 7); return true; } }
  const d = dist2(b.x, b.y, p.x, p.y); if (d > 400) { b.x = p.x + rrange(-1.4, 1.4); b.y = p.y + rrange(-1, 1); b.tx = -1; } if (d > 5 && !walkTo(b, s, p.x + rrange(-1.5, 1.5), p.y + rrange(-1.1, 1.1), 1.25)) return true; b.act = p.act === A.SLEEP ? 2 : 0; b.w = S.time + 0.6 + rnd(); return true;
}
