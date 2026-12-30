'use strict';
/* The heartbeat: one simulation step, statistics, a fresh world, saving and loading. */

function newGame(o) {
  S = null; genWorld(o); seedRnd((o.seed * 2654435761) | 0); S = newState(o.seed); S.opt = o; S.pending = []; S.twisters = []; S.cap = o.cap || Math.round(1300 * G.N / 71680); S.title = o.title || ''; GR.t = -1; GR.head = null; for (let i = 0; i < G.N; i++) calcCost(i); seedAnimals(); animalsDaily(); S.nextHist = S.time; return S;
}
let _fieldT = 0;
function simStep(dt) {
  S.time += dt; const h = hourNow(), day = dayNow();
  if (G.regionDirty) buildRegions();
  const P = S.people; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (p) stepPerson(p, dt); }
  const N = S.animals; for (let i = N.length - 1; i >= 0; i--) { const a = N[i]; if (a) stepAnimal(a, dt); }
  for (let i = S.towns.length - 1; i >= 0; i--) { const t = S.towns[i]; if (!t) continue; if (t.day !== day && h >= 4.4 + (t.id % 14) * 0.09) townDay(t); else if (S.time > t.plan) planBuild(t); }
  for (let i = S.realms.length - 1; i >= 0; i--) { const r = S.realms[i]; if (r && r.day !== day && h >= 2.6 + (r.id % 11) * 0.1) realmDay(r); }
  for (let i = S.armies.length - 1; i >= 0; i--) { const a = S.armies[i]; if (a) armyTick(a, dt); }
  natureTick(dt); weatherTick(dt); fireTick(dt); eventsTick(dt); _fieldT += dt; if (_fieldT > 1.2) { fieldsTick(_fieldT); _fieldT = 0; }
  if (S.dday !== day && h > 1) { S.dday = day; faithDay(); animalsDaily(); S.treks = S.treks.filter(k => S.time < k.until + DAY); histPoint(); }
}
function histPoint() {
  const rc = [0, 0, 0, 0, 0], rl = {}; for (const p of S.people) { rc[p.race]++; const t = p.town && S.tById.get(p.town); if (t && t.realm) rl[t.realm] = (rl[t.realm] || 0) + 1; } const names = {}; for (const r of S.realms) if (rl[r.id]) names[r.id] = [r.name, r.color];
  S.hist.push({ t: S.time, n: S.people.length, rc, rl, a: S.animals.length, w: S.wars.length }); S.rn = Object.assign(S.rn || {}, names); if (S.hist.length > 480) { const H = S.hist; for (let i = 1; i < H.length - 120; i++) H.splice(i, 1); }
}

/* ---- save and load ---- */
const ARRS = ['terr', 'elev', 'temp', 'moist', 'feat', 'grow', 'wear', 'road', 'scorch', 'flow'];
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function saveString() {
  const skip = { pById: 1, bById: 1, tById: 1, rById: 1, fById: 1, acount: 1 }, o = {}; for (const k in S) if (!skip[k]) o[k] = S[k];
  o.rels = [...S.rels.values()]; o.graves = [...S.graves.entries()]; o.names = [...S.names]; o.towns = S.towns.map(t => Object.assign({}, t, { people: t.people.map(p => p.id), blds: t.blds.map(b => b.id), fcount: undefined }));
  o.people = S.people.map(p => { const q = Object.assign({}, p); q.path = null; q.sched = null; q.x = Math.round(p.x * 100) / 100; q.y = Math.round(p.y * 100) / 100; if (p.g !== 'sleep') { q.g = ''; q.t = 0.3; if (q.act === A.WALK) q.act = 0; } delete q.v0; return q; });
  const g = {}; for (const k of ARRS) if (G[k]) g[k] = b64(G[k]); const own = new Uint8Array(G.own.buffer.slice(0)); g.own = b64(own); return JSON.stringify({ v: 1, W: G.W, H: G.H, seed: G.seed, g, riv: G.riv || [], s: o, rs: _rs }, (k, v) => k.charCodeAt(0) === 95 ? undefined : v);   // names that start with _ are helpers of the renderer
}
function loadString(str) {
  const d = JSON.parse(str); if (d.v !== 1) throw new Error('onbekende versie'); S = null; const g = newGround(d.W, d.H, d.seed); G = g; for (const k of ARRS) if (d.g[k]) { const u = unb64(d.g[k]); if (g[k]) g[k].set(u); else g[k] = u; } if (d.g.own) g.own.set(new Uint16Array(unb64(d.g.own).buffer)); g.riv = d.riv || []; g.dirtyR = true;
  const o = d.s; o.rels = new Map(o.rels.map(r => [relKey(r.a, r.b), r])); o.graves = new Map(o.graves); o.names = new Set(o.names); o.pById = new Map(o.people.map(p => [p.id, p])); o.bById = new Map(o.buildings.map(b => [b.id, b])); o.rById = new Map(o.realms.map(r => [r.id, r])); o.fById = new Map(o.faiths.map(f => [f.id, f])); for (const t of o.towns) { t.people = t.people.map(id => o.pById.get(id)).filter(Boolean); t.blds = t.blds.map(id => o.bById.get(id)).filter(Boolean); } o.tById = new Map(o.towns.map(t => [t.id, t])); o.pending = o.pending || []; o.twisters = o.twisters || []; o.fires = o.fires || [];
  S = o; for (const b of S.buildings) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) g.bld[(b.y + y) * g.W + b.x + x] = b.id; for (const f of S.fires) g.burn[f.y * g.W + f.x] = 1; for (const p of S.people) { p.rs = -1; } for (let i = 0; i < g.N; i++) calcCost(i); buildRegions(); GR.t = -1; GR.head = null; _rs = d.rs || 1; animalsDaily(); return S;
}
