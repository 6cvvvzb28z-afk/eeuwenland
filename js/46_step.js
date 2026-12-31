'use strict';
/* The heartbeat: one simulation step, statistics, a fresh world, saving and loading. */

/* how many people a world can hold at most: more land, more people */
const worldCap = () => Math.min(G.N > 1e6 ? 6000 : 4400, Math.round(1600 * G.N / 71680));
function newGame(o) {
  S = null; genWorld(o); seedRnd((o.seed * 2654435761) | 0); S = newState(o.seed); S.bodem = 1; S.opt = o; S.pending = []; S.twisters = []; S.cap = o.cap || worldCap();       /* how many people the world can carry; a Giga world a little more */ S.title = o.title || ''; GR.t = -1; GR.head = null; RT.clear(); RTV++; WADE.clear(); tickClock(); for (let i = 0; i < G.N; i++) calcCost(i); seedAnimals(); animalsDaily(); S.nextHist = S.time; S.lastSeason = DN; return S;
}
let _fieldT = 0;
function simStep(dt) {
  S.time += dt; tickClock(); const h = HN, day = DN;
  if (G.regionDirty) { buildRegions(); RT.clear(); RTV++; }
  if (S.lastSeason !== day) { S.lastSeason = day; seasonTurn(); }
  const P = S.people; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (p) stepPerson(p, dt); }
  animalsStep(dt);
  for (let i = S.towns.length - 1; i >= 0; i--) { const t = S.towns[i]; if (!t) continue; if (t.day !== day && h >= 4.4 + (t.id % 14) * 0.09) townDay(t); else if (S.time > t.plan) planBuild(t); }
  for (let i = S.realms.length - 1; i >= 0; i--) { const r = S.realms[i]; if (r && r.day !== day && h >= 2.6 + (r.id % 11) * 0.1) realmDay(r); }
  for (let i = S.armies.length - 1; i >= 0; i--) { const a = S.armies[i]; if (a) armyTick(a, dt); }
  if (chance(dt * (S.people.length > 60 ? 0.06 : 0.13))) tale(); if (typeof linesTick === 'function' && (S.time > (S.lineTk || 0) || S.lineTk > S.time + 5)) { S.lineTk = S.time + 0.9; linesTick(); } natureTick(dt); weatherTick(dt); fireTick(dt); eventsTick(dt); _fieldT += dt; if (_fieldT > 1.2) { fieldsTick(_fieldT); _fieldT = 0; }
  if (S.dday !== day && h > 1) { S.dday = day; if (day % 4 === 0) dryUp(); faithDay(); animalsDaily(); for (const k of S.treks) if (S.time >= k.until + DAY) S.kById.delete(k.id); S.treks = S.treks.filter(k => S.time < k.until + DAY); histPoint(); }
}
function histPoint() {
  const rc = [0, 0, 0, 0, 0], rl = {}; for (const p of S.people) { rc[p.race]++; const t = p.town && S.tById.get(p.town); if (t && t.realm) rl[t.realm] = (rl[t.realm] || 0) + 1; } const names = {}; for (const r of S.realms) if (rl[r.id]) names[r.id] = [r.name, r.color]; S.rcount = rc.slice();
  S.hist.push({ t: S.time, n: S.people.length, rc, rl, a: S.animals.length, w: S.wars.length }); S.rn = Object.assign(S.rn || {}, names); if (S.hist.length > 480) { const H = S.hist; for (let i = 1; i < H.length - 120; i++) H.splice(i, 1); }
}

/* ---- save and load ---- */
const ARRS = ['terr', 'elev', 'temp', 'moist', 'feat', 'grow', 'wear', 'road', 'scorch', 'flow', 'str', 'pit', 'kad'];
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
/* everything but the map arrays, ready to be written down; names that start with _ are helpers of the renderer */
const noHelpers = (k, v) => k.charCodeAt(0) === 95 ? undefined : v;
function saveObj() {
  const o = {}; for (const k in S) if (!LOOKUPS[k] && k !== 'acount' && k !== 'rcount') o[k] = S[k];
  o.rels = [...S.rels.values()]; o.graves = [...S.graves.entries()]; o.names = [...S.names]; o.towns = S.towns.map(t => Object.assign({}, t, { people: t.people.map(p => p.id), blds: t.blds.map(b => b.id), fcount: undefined, spots: undefined, nice: undefined }));
  o.people = S.people.map(p => { const q = Object.assign({}, p); q.path = null; q.sched = null; q.nap = null; q.held = 0; q.x = Math.round(p.x * 100) / 100; q.y = Math.round(p.y * 100) / 100; if (p.bn && p.ck) { q.cn = p.bn; q.bn = 0; } if (p.g !== 'sleep') { q.g = ''; q.t = 0.3; if (q.act === A.WALK) q.act = 0; } return q; });
  return { v: 1, W: G.W, H: G.H, seed: G.seed, riv: G.riv || [], s: o, rs: _rs };
}
/* as one text (for the cloud), or in parts: the arrays as they are, which is ten times faster and good enough for the phone's own storage */
function saveString() { const d = saveObj(), g = {}; for (const k of ARRS) if (G[k]) g[k] = b64(G[k]); g.own = b64(new Uint8Array(G.own.buffer.slice(0))); d.g = g; return JSON.stringify(d, noHelpers); }
function saveParts() { const a = {}; for (const k of ARRS) if (G[k]) a[k] = G[k].slice(); a.own = G.own.slice(); return { json: JSON.stringify(saveObj(), noHelpers), a }; }
/* worlds saved by an older version get the fields that did not exist yet */
const OLD_P = { gp: [], luck: 0, imm: 0, bn: 0, pack: 0, love: 0, dates: 0, loveT: 0, wish: '', wishT: 0, fails: 0 }, OLD_T = { ripe: 0, mess: 0, rebuild: [], hurt: null, wei: 0, herd: 0, ease: 0, fun: 0, fever: 0, feverT: 0, sickN: 0, cold: 0, crop: null, siege: 0, sober: 0, wantW: 30, hunger: 0 }, OLD_R = { policy: {}, mini: 0, faithT: -1e9 }, OLD_S = { heat: 0, heatT: 0, said: {}, oldRealms: [], oldWars: [], inv: {}, trades: 0, fallen: 0, pending: [], twisters: [], fires: [], boats: [], treks: [], armies: [] };
const fillIn = (o, d) => { for (const k in d) if (o[k] === undefined) o[k] = d[k] && typeof d[k] === 'object' ? JSON.parse(JSON.stringify(d[k])) : d[k]; };
function loadString(str) { const d = JSON.parse(str), a = {}; for (const k in d.g) a[k] = unb64(d.g[k]); return loadObj(d, a); }
function loadParts(q) { return loadObj(JSON.parse(q.json), q.a); }
function loadObj(d, a) {
  if (d.v !== 1) throw new Error('onbekende versie'); S = null; const g = newGround(d.W, d.H, d.seed); G = g; for (const k of ARRS) if (a[k]) { if (g[k]) g[k].set(a[k]); else g[k] = a[k]; } if (a.own) { const u = a.own; g.own.set(u.BYTES_PER_ELEMENT > 1 ? u : u.length === g.N * 2 ? new Uint16Array(u.buffer) : new Int32Array(u.buffer)); } g.riv = d.riv || []; g.dirtyR = true;
  const o = d.s; fillIn(o, OLD_S); if (!o.year) o.year = { k: 'gewoon', n: 0 }; for (const p of o.people) fillIn(p, OLD_P); o.people = o.people.map(p => Object.assign(blankPerson(), p)); o.buildings = o.buildings.map(b => Object.assign(blankB(), b)); for (const r of o.realms) { fillIn(r, OLD_R); r.know = Math.max(r.know || 0, ERAS[r.era || 0].k); if (r.since === undefined) r.since = r.founded; if (r.polT === undefined) r.polT = o.time + YEAR * 5; if (r.raidT === undefined) r.raidT = o.time + YEAR * 5; } for (const t of o.towns) fillIn(t, OLD_T); for (const a of o.armies) { if (!a.loot) a.loot = {}; if (!a.k) { a.k = 'leger'; a.t1 = a.t0; a.cx = a.mx; a.cy = a.my; } }
  for (const a of o.animals) a.held = 0; o.rels = new Map(o.rels.map(r => [relKey(r.a, r.b), r])); o.graves = new Map(o.graves); o.names = new Set(o.names); for (const k in LOOKUPS) o[k] = new Map(o[LOOKUPS[k]].map(q => [q.id, q])); for (const b of o.buildings) if (b.type === 'field' && !b.kind) b.kind = 'graan'; for (const t of o.towns) { t.people = t.people.map(id => o.pById.get(id)).filter(Boolean); t.blds = t.blds.map(id => o.bById.get(id)).filter(Boolean); }
  S = o; if (!(S.opt && S.opt.cap)) S.cap = Math.max(S.cap || 0, worldCap()); tickClock(); for (const b of S.buildings) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) g.bld[(b.y + y) * g.W + b.x + x] = b.id; for (const f of S.fires) g.burn[f.y * g.W + f.x] = 1; for (const p of S.people) p.rs = -1; for (const t of S.towns) { t.spots = meetingSpots(t); t.nice = null; } for (let i = 0; i < g.N; i++) calcCost(i); buildRegions(); GR.t = -1; GR.head = null; RT.clear(); RTV++; WADE.clear(); if (S.lastSeason === undefined) S.lastSeason = DN; _rs = d.rs || 1; animalsDaily(); const rc = [0, 0, 0, 0, 0]; for (const p of S.people) rc[p.race]++; S.rcount = rc; cityOldWorld(); if (!S.bodem) { S.bodem = 1; seaFloor(g); g.dirtyE = true; } return S;
}
