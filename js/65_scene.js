'use strict';
/* One frame: ground, buildings, people, animals, effects, lights, names. */

const Bf = { flat: null, main: null, fx: null };
const SHOW = { };                                    // small per-frame facts for sound and interface
const POSE = [];                                     // action -> [pose A, pose B, beats per second, tool]
POSE[A.CHOP] = ['k0', 'k1', 2.1, 't_axe']; POSE[A.MINE] = ['k0', 'k1', 1.9, 't_pick']; POSE[A.BUILD] = ['k0', 'k1', 2.6, 't_hammer']; POSE[A.FARM] = ['k1', 'a0', 1.3, 't_hoe']; POSE[A.HARVEST] = ['k1', 'a0', 1.7, 't_sickle']; POSE[A.PLANT] = ['k1', 'r0', 1, '']; POSE[A.GATHER] = ['k1', 'a0', 1.2, ''];
POSE[A.FISH] = ['s0', 's0', 1, 't_rod']; POSE[A.HUNT] = ['k1', 'k1', 1, 't_bow']; POSE[A.LOAD] = ['k1', 'a0', 1.5, '']; POSE[A.TALK] = ['a0', 'a0', 1, '']; POSE[A.PRAY] = ['r0', 'r0', 1, '']; POSE[A.PREACH] = ['d0', 'a0', 0.7, 't_staff']; POSE[A.TRAIN] = ['k0', 'k1', 1.7, 't_sword']; POSE[A.FIGHT] = ['k0', 'k1', 2.6, 't_sword']; POSE[A.PLAY] = ['d0', 'a0', 2.4, ''];
POSE[A.SIT] = ['s0', 's0', 1, '']; POSE[A.EAT] = ['s0', 's0', 1, '']; POSE[A.TRADE] = ['a0', 'd0', 0.5, '']; POSE[A.SMITH] = ['k0', 'k1', 2, 't_hammer']; POSE[A.DANCE] = ['d0', 'w1', 2.2, '']; POSE[A.GUARD] = ['a0', 'a0', 1, 't_spear']; POSE[A.HEAL] = ['r0', 'k1', 1, '']; POSE[A.MUSIC] = ['a0', 'a0', 1, 't_lute']; POSE[A.MOURN] = ['r0', 'a0', 0.15, '']; POSE[A.SLEEP] = ['z0', 'z0', 1, '']; POSE[A.DRINK] = ['s0', 's0', 1, 't_mug'];
const BUBB = { [A.TALK]: 'talk', [A.EAT]: 'food', [A.SLEEP]: 'sleep', [A.PRAY]: 'pray', [A.PREACH]: 'pray', [A.FIGHT]: 'fight', [A.BUILD]: 'build', [A.CHOP]: 'wood', [A.TRADE]: 'coin', [A.MUSIC]: 'music', [A.DANCE]: 'music', [A.MOURN]: 'sad', [A.HEAL]: 'sick', [A.LOVE]: 'love' };
const RK = ['0', '1', '2', '3', '4'], WEAP = ['t_sword', 't_spear', 't_axe', 't_axe', 't_hoe'];

/* resolved sprite names are kept, so no strings are built while drawing */
const _names = new Map(); function sp2(a, b) { let m = _names.get(a); if (!m) _names.set(a, m = new Map()); let s = m.get(b); if (s === undefined) { s = Spr[a + b] || null; m.set(b, s); if (!s && !_miss.has(a + b)) { _miss.add(a + b); console.warn('sprite ontbreekt: ' + a + b); } } return s; }
const _bspr = new Map(); function bSprite(b) { const alt = b.type === 'house' && (b.tier === 1 || b.tier === 2) && b.v % 2, k = b.type + '_' + b.race + '_' + b.tier + (alt ? '_b' : ''); let q = _bspr.get(k); if (q === undefined) { const neutral = b.type === 'fire' || b.type === 'well' || b.type === 'statue' || b.type === 'shrine'; let n = 'b_' + b.type + '_' + (neutral ? 0 : b.race) + '_' + (neutral ? 0 : b.tier) + (alt ? '_b' : ''); if (!Spr[n]) n = n.replace('_b', '').replace(/_\d$/, '_0'); q = Spr[n] ? { s: Spr[n], w: Spr[n + '_w'] || null, m: SprM[n] || {} } : null; _bspr.set(k, q); if (!q && !_miss.has(n)) { _miss.add(n); console.warn('sprite ontbreekt: ' + n); } } return q; }

function personSprites(p, B, F, now, s) {
  const child = !isAdult(p), base = child ? 'c_' + RK[p.race] + '_' : 'p_' + RK[p.race] + (p.male ? '_m_' : '_f_'), L = lookOf(p); let pose = 'a0', tool = '', beat = 0, act = p.act;
  if (p.path) { pose = 'w' + ((p.ph * 3.4 | 0) & 3); if (p.army || p.job === 'soldaat') tool = WEAP[p.race]; else if (p.job === 'oud') tool = 't_cane'; else if (p.job === 'priest') tool = 't_staff'; act = A.WALK; }
  else { const q = POSE[act]; if (q) { const ph = now * q[2] + p.id * 0.37; beat = ph - Math.floor(ph); pose = beat < 0.5 ? q[0] : q[1]; tool = q[3]; if (act === A.FIGHT || act === A.TRAIN) tool = p.race === RACE_ELF ? 't_bow' : WEAP[p.race]; } else if (p.army || p.job === 'soldaat') tool = WEAP[p.race]; }
  if (child && !Spr[base + pose]) pose = pose[0] === 'k' ? 'a0' : pose === 'r0' ? 's0' : 'a0';
  const q = sp2(base, pose); if (!q) return; let sc = child ? 0.62 + 0.42 * clamp(ageOf(p) / RACES[p.race].adult, 0, 1) : 0.94 + hash2(p.id, 31) * 0.12; if (p.job === 'vorst') sc *= 1.06; const flip = p.dir < 0, k = flip ? -1 : 1, hop = act === A.DANCE || act === A.PLAY ? Math.abs(Math.sin(now * 7 + p.id)) * 0.12 : p.path ? Math.abs(Math.sin(p.ph * 5.3)) * 0.035 : 0, x = p.x, y = p.y + 0.02;
  // what follows behind: the pack donkey of a trader
  if (p.trip && p.trip.k === 'trade' && s > 7) { const d = sp2('donkey_', (p.path ? (p.ph * 3 | 0) & 3 : 0) + ''); if (d) B.add(d, x - k * 0.95, y - 0.05, 0, 0.9, 0, 0, flip, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); }
  B.add(q, x, y, hop, sc, 0, 1, flip, 0, 255, L.a, L.b, L.c, L.d, 0, BIAS0); if (s < 10) return;
  const M = SprM[base + pose]; if (!M || pose === 'z0') { if (act === A.SLEEP && s > 14 && ((now * 0.6 + p.id) % 3) < 1.4) F.add(sp2('fx_', 'zzz'), x + 0.3 * k, y, 0.5 + ((now * 0.6 + p.id) % 3) * 0.2, 0.7, 0, 2, 0, 0, 200, WHITE, 0, 0, 0, 0, BIAS0); return; }
  const at = (pt, n, r, m, b, c2, c3) => { const t = Spr[n]; if (!t || !pt) return; const lx = (pt[0] - q[4]) * sc / 32, ly = (q[5] - pt[1]) * sc / 32; B.add(t, x + lx * k, y, ly + hop, sc, r, m, flip, 0, 255, m === 1 ? c2 : WHITE, c3 || 0, c2 || 0, c3 || 0, 0, BIAS0 + b); };
  // hats tell you who is who
  if (!child) { const hat = p.job === 'vorst' ? 'hat_crown' : p.army || p.job === 'soldaat' ? 'hat_helm' : p.prophet ? 'hat_wreath' : p.job === 'priest' ? 'hat_hood' : p.race === RACE_GNOME ? '' : p.job === 'boer' ? 'hat_straw' : p.job === 'mijn' ? 'hat_miner' : ''; if (hat) at(M.head, hat, 0, 0, 1); }
  if (tool && !child) { let r = 0; if (act === A.CHOP || act === A.MINE || act === A.BUILD || act === A.SMITH || act === A.FIGHT || act === A.TRAIN) { const t = beat < 0.5 ? beat * 2 : 1 - (beat - 0.5) * 2; r = tool === 't_bow' ? 0 : lerp(1.35, -0.75, t * t * (3 - 2 * t)); } else if (act === A.FARM || act === A.HARVEST) r = 1.9 + Math.sin(beat * 6.28) * 0.35; else if (tool === 't_rod') r = 0.95 + Math.sin(now * 1.4 + p.id) * 0.05; else if (p.path) r = 0.12 + Math.sin(p.ph * 5) * 0.06; at(M.hand, tool, flip ? -r : r, 0, 2); if ((act === A.FIGHT || p.army) && p.race !== RACE_ELF && s > 16) at([q[4] - 4, M.hand[1]], 't_shield', 0, 1, 1, L.c, L.d); }
  const ck = p.cn > 0 ? p.ck : p.bn > 0 ? p.ck : ''; if (ck) { const it = ck === 'food' ? (p.job === 'vis' ? 'i_fish' : p.job === 'jacht' ? 'i_meat' : 'i_food') : 'i_' + ck; at([M.head[0] - 2, M.hand[1] - 2], it, 0, 0, -1); }
  // little balloons: always for the chosen one, now and then for others
  if (s > 17) { const me = App.sel && App.sel.k === 'person' && App.sel.id === p.id, bk = p.foe || p.foeA ? 'fight' : p.sick && !p.path ? 'sick' : p.grief > S.time && !p.path ? 'sad' : p.path && !me ? '' : BUBB[act] || ''; if (bk && (me || hash2(p.id, (now / 5) | 0) < 0.34)) { const b = sp2('bub_', bk); if (b) F.add(b, x + 0.12, y, (q[3] * sc) / 32 + 0.12 + hop, clamp(30 / s, 0.62, 1), 0, 2, 0, 0, 245, WHITE, 0, 0, 0, 0, BIAS0); } }
}

function buildScene(now, dt) {
  const v = View, s = v.s, hw = v.w / 2 / s + 2.5, hh = v.h / 2 / s, oy = v.cy / s, X0 = v.x - hw, X1 = v.x + hw, Y0 = v.y - oy - hh - 1.5, Y1 = v.y - oy + hh + 5, B = Bf.main, FL = Bf.flat, F = Bf.fx, L = Bf.lights; B.n = FL.n = F.n = 0; L.length = 0;
  const night = Lit.night, far = s < 6.5, acts = SHOW.acts = {}; let inview = 0, fight = 0, built = 0; SHOW.anim = {};
  // who is awake indoors: their windows are lit
  const lit = Bf.lit; lit.clear(); if (s > 2.4) for (const p of S.people) if (p.inside && p.act !== A.SLEEP) lit.add(p.inside);
  const big = s < 6 ? lerp(1.75, 1, clamp((s - 1.6) / 4.4, 0, 1)) : 1;
  for (const b of S.buildings) {
    const x = b.x + b.w / 2, y = b.y + b.h; if (x < X0 - 1 || x > X1 + 1 || y < Y0 || y > Y1 + 2) continue; built++;
    if (b.type === 'field') { const st = b.prog < 1 || b.st === 0 ? 0 : b.st === 2 ? 4 : 1 + Math.min(2, b.gr * 3 | 0), i = b.y * G.W + b.x, q = Spr['field_' + (coldAt(i, Bf.w) > 0.05 && st < 2 ? 5 : st)]; if (q) FL.add(q, x, y, 0, 1, 0, 0, 0, 0, b.prog < 1 ? 170 : 255, WHITE, 0, 0, 0, 0, BIAS0); continue; }
    const q = bSprite(b); if (!q) continue; const dim = b.w + 'x' + b.h, raw = b.prog < 1 && !b.up; if (raw) { const g = Spr['site_' + dim]; if (g) FL.add(g, x, y, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); }
    if (!raw || b.prog > 0.06) B.add(q.s, x, y - 0.04, 0, big, 0, 0, 0, 0, 255, b.hp < 50 ? 0xff9a9aa8 : WHITE, 0, 0, 0, raw ? clamp(b.prog * 250, 8, 250) | 0 : 0, BIAS0);
    if (b.prog < 1) { const g = Spr['scaffold_' + dim]; if (g && s > 5) B.add(g, x, y, 0, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 2); continue; }
    if (s < 2.4) continue; const on = lit.has(b.id) || (b.type === 'temple' && night > 0.2 && hourNow() > 17 && hourNow() < 21), M = q.m, off = pt => [x + (pt[0] - q.s[4]) * big / 32, (q.s[5] - pt[1]) * big / 32];
    if (on && night > 0.06 && q.w) { F.add(q.w, x, y - 0.04, 0, big, 0, 2, 0, 0, clamp(night * 330, 0, 255) | 0, WHITE, 0, 0, 0, 0, BIAS0); L.push(x, y - 0.35, b.type === 'inn' ? 4.6 : 3.2, 0, 1, 0.70, 0.36, night * (b.type === 'inn' ? 0.42 : 0.30)); }
    if (b.type === 'fire') { const h = hourNow(), fl = night > 0.12 || h > 17 || h < 7.5; if (fl) { const k = sp2('fx_flame_', ((now * 9 + b.id) | 0) % 4 + ''); if (k) B.add(k, x, y - 0.18, 0, big * (0.95 + 0.1 * Math.sin(now * 11)), 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 3); L.push(x, y - 0.5, 6.6 + Math.sin(now * 8 + b.id) * 0.25, 0, 1, 0.60, 0.27, 0.10 + night * 0.40); } if (s > 9 && Math.random() < dt * (fl ? 1.6 : 0.4)) part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, x: x + rr(-0.1, 0.1), y: y - 0.2, z: 0.6, vz: 0.5, vx: 0.18, d: rr(2, 3.4), s: 0.4, s1: 1.1, a: 0.4 }); }
    if (M.chim && s > 9 && (lit.has(b.id) || b.type === 'smith') && Math.random() < dt * 1.1) { const [cx, cz] = off(M.chim); part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, x: cx, y: y, z: cz, vz: 0.42, vx: 0.2, d: rr(2, 3.6), s: 0.35, s1: 1.05, a: 0.45 }); }
    if (b.type === 'smith' && lit.has(b.id)) L.push(x, y - 0.4, 3, 0, 1, 0.55, 0.2, 0.32);
    if (M.hub) { const [cx, cz] = off(M.hub), k = sp2('mill_blades_', ((now * 5 * (0.4 + S.weather.wind) + b.id) | 0) % 4 + ''); if (k) B.add(k, cx, y, cz, big, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0 + 3); }
    if (M.flag && s > 3.4) { const t = S.tById.get(b.town), r = t && S.rById.get(t.realm); let c = r ? col(realmHex(r)) : 0, pt = r ? r.flag || 0 : 0, c2 = r ? col(mixHex(realmHex(r), '#ffffff', 0.72)) : 0; if (b.type === 'temple') { const f = S.fById.get(b.faith); if (f) { c = col('#f1ead8'); c2 = col(f.color); pt = 4; } } if (c) { const [cx, cz] = off(M.flag), k = Spr['flag_' + pt + '_' + (((now * 3 + b.id) | 0) & 1)]; if (k) B.add(k, cx, y, cz, big, 0, 1, 0, 0, 255, 0, 0, c, c2, 0, BIAS0 + 2); } }
  }
  // fires
  for (const f of S.fires) { const x = f.x + 0.5, y = f.y + 0.9; if (x < X0 || x > X1 || y < Y0 || y > Y1) continue; SHOW.fire = (SHOW.fire || 0) + 1; const k = sp2('fx_flame_', ((now * 10 + f.x * 3 + f.y) | 0) % 4 + ''); if (k) F.add(k, x, y, 0, Math.max(1.15, 9 / s), 0, 2, 0, 0, 250, WHITE, 0, 0, 0, 0, BIAS0); if (L.length < 1600) L.push(x, y - 0.4, 4, 0, 1, 0.5, 0.18, 0.26); if (s > 5 && Math.random() < dt * 0.8) part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, c: 0xff777777, x, y, z: 0.8, vz: 0.9, vx: 0.3, d: rr(1.5, 3), s: 0.7, s1: 2, a: 0.5 }); }
  // people
  if (far) { const dot = Spr.fx_dot, z = clamp(1.15 + s * 0.24, 1.4, 2.7) / s * 8; for (const p of S.people) { if (p.inside || p.x < X0 || p.x > X1 || p.y < Y0 || p.y > Y1) continue; inview++; const L2 = lookOf(p), sp = p.army || p.trek || p.trip || p.job === 'vorst'; B.add(dot, p.x, p.y, 0, sp ? z * 1.45 : z, 0, 3, 0, 0, 255, p.trip && p.trip.k === 'trade' ? 0xff59c8f5 : L2.dot, 0, 0, 0, 0, BIAS0 + 6); if (p.foe) fight++; } }
  else for (const p of S.people) { if (p.inside || p.x < X0 || p.x > X1 || p.y < Y0 || p.y > Y1) continue; inview++; acts[p.act] = (acts[p.act] || 0) + 1; if (p.foe) fight++; personSprites(p, B, F, now, s); }
  // animals
  const asc = s < 5 ? clamp(5.5 / s, 1, 2) : 1;
  for (const a of S.animals) {
    if (a.k === 'draak') { const k = sp2('draak_', ((a.ph * 0.9) | 0) % 4 + ''); if (k) { F.add(k, a.x, a.y, 2.3, Math.max(1, 46 / (s * 5.3)), 0, 0, a.dir < 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); FL.add(Spr.shadow_2, a.x, a.y + 0.6, 0, 1.6 * Math.max(1, 46 / (s * 5.3)), 0, 0, 0, 0, 130, WHITE, 0, 0, 0, 0, BIAS0); } continue; }
    if (a.x < X0 || a.x > X1 || a.y < Y0 || a.y > Y1) continue; SHOW.anim[a.k] = (SHOW.anim[a.k] || 0) + 1; if (s < 3.2) continue; const kd = a.k === 'hert' && !a.male ? 'hinde' : a.k, f = a.act === 1 ? 'w' + ((a.ph * 3.2 | 0) & 3) : a.act === 2 ? 'z0' : a.act === 3 ? 'g0' : 'w0', q = sp2('a_' + kd + '_', f); if (!q) continue; const yg = clamp((S.time - a.born) / YEAR / 1.2, 0, 1); B.add(q, a.x, a.y, 0, (0.55 + 0.45 * yg) * asc, 0, 0, a.dir < 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0);
  }
  for (const b of S.boats || []) { if (b.x < X0 || b.x > X1 || b.y < Y0 || b.y > Y1) continue; const q = sp2(b.k === 'visser' ? 'boat_fish_' : 'boat_trade_', ((now * 2 + b.id) | 0) % 2 + ''); if (q) B.add(q, b.x, b.y + Math.sin(now * 1.6 + b.id) * 0.04, 0, s < 5 ? 1.7 : 1, Math.sin(now * 1.1 + b.id) * 0.03, 0, b.dir < 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); }
  for (const w of S.twisters || []) { const q = sp2('fx_twister_', ((now * 10) | 0) % 4 + ''); if (q) F.add(q, w.x, w.y, 0, Math.max(1.1, 30 / (s * 3.4)), 0, 0, 0, 0, 225, WHITE, 0, 0, 0, 0, BIAS0); if (Math.random() < dt * 12) part({ x: w.x, y: w.y, vx: rr(-4, 4), vy: rr(-1, 1), vz: rr(1, 5), g: 4, d: 1, s: rr(0.5, 1.2), c: 0xff6f8a9a }); }
  // markers that keep their size on screen, so the big picture never gets lost
  const mk = Math.max(1, 20 / s * 32 / 18), bob = Math.abs(Math.sin(now * 3)) * 2.5 / s;
  for (const a of S.armies || []) { const R = S.rById.get(a.realm); if (!R || a.x < X0 - 2 || a.x > X1 + 2 || a.y < Y0 - 2 || a.y > Y1 + 4) continue; const q = Spr['banner_' + (R.flag || 0)] || Spr['flag_' + (R.flag || 0) + '_0']; if (q) F.add(q, a.x, a.y - 0.2, 0, Math.max(0.95, 34 / s * 32 / 44), 0, 1, 0, 0, 255, 0, 0, col(realmHex(R)), col(mixHex(realmHex(R), '#ffffff', 0.75)), 0, BIAS0); }
  if (s < 12) for (const t of S.towns) { if (t.x < X0 || t.x > X1 || t.y < Y0 || t.y > Y1 + 3) continue; const k = S.time < t.alarm ? 'fight' : t.hunger > 2 ? 'food' : S.plague && t.people.length && t.sickN > 3 ? 'sick' : t.feast === dayNow() && s > 4 ? 'music' : ''; if (!k) continue; const q = sp2('bub_', k); if (q) F.add(q, t.x + 0.5, t.y, 1.4 * big + bob, mk, 0, 2, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); }
  // the chosen one
  const o = App.sel && App.get(App.sel); if (o) { const ring = Spr.fx_ring; let x = 0, y = 0, z = 1, on = true; if (App.sel.k === 'person' || App.sel.k === 'animal') { on = !o.inside; x = o.x; y = o.y; z = Math.max(0.8, 26 / s * 32 / 44); } else if (App.sel.k === 'building') { x = o.x + o.w / 2; y = o.y + o.h - 0.35; z = Math.max(o.w * 0.9, 26 / s * 32 / 44); } else if (App.sel.k === 'tile' || App.sel.k === 'grave') { x = App.sel.i % G.W + 0.5; y = ((App.sel.i / G.W) | 0) + 0.7; z = Math.max(0.9, 20 / s * 32 / 44); } else on = false; if (on && ring) FL.add(ring, x, y + 0.12, 0, z * (1 + Math.sin(now * 5) * 0.05), 0, 2, 0, 0, 255, 0xff4ea8ff, 0, 0, 0, 0, BIAS0); }
  smallLife(F, L, now, dt, X0, X1, Y0, Y1, s); weatherDraw(F, now, dt, X0, X1, Y0, Y1, s); fxDraw(F, L, dt); SHOW.people = inview; SHOW.fight = fight; SHOW.built = built;
}
/* falling rain and snow in the world itself, birds over the land */
const Rain = []; const Birds = [];
function weatherDraw(F, now, dt, X0, X1, Y0, Y1, s) {
  const w = S.weather, want = s < 3 ? 0 : Math.round((w.rain + (w.snow || 0) * 0.8) * clamp(260 - s * 2, 90, 230)); while (Rain.length < want) Rain.push({ x: rr(X0, X1), y: rr(Y0, Y1), z: rr(0, 7), sn: 0 }); if (Rain.length > want) Rain.length = want; const sn = (w.snow || 0) > w.rain, dr = Spr.fx_drop, fl = Spr.fx_flake, k = clamp(12 / s, 0.42, 2.2);
  for (const d of Rain) { d.z -= dt * (sn ? 1.7 : 13) * (App.paused ? 0 : 1); if (sn) d.x += Math.sin(now * 1.3 + d.y * 3) * dt * 0.5; if (d.z <= 0 || d.x < X0 - 1 || d.x > X1 + 1 || d.y < Y0 - 1 || d.y > Y1 + 1) { if (d.z <= 0 && !sn && s > 14 && Math.random() < 0.25) part({ x: d.x, y: d.y, vx: rr(-0.4, 0.4), vz: rr(0.5, 1), g: 6, d: 0.2, s: 0.3, c: 0xfff0dcc0, a: 0.7 }); d.x = rr(X0, X1); d.y = rr(Y0, Y1); d.z = rr(5, 8); } F.add(sn ? fl : dr, d.x, d.y, d.z, k * (sn ? 0.9 : 0.8), 0, 0, 0, 0, sn ? 220 : 150, WHITE, 0, 0, 0, 0, BIAS0); }
  if (Lit.night < 0.4 && s > 3 && s < 40 && Birds.length < 9 && Math.random() < dt * 0.05) { const left = Math.random() < 0.5, y = rr(Y0, Y1), n = 2 + (Math.random() * 5 | 0); for (let i = 0; i < n; i++) Birds.push({ x: (left ? X0 : X1) + (left ? -1 : 1) * i * rr(0.6, 1.1), y: y + rr(-1.4, 1.4), v: (left ? 1 : -1) * rr(2.4, 3), p: Math.random() * 9 }); }
  for (let i = Birds.length - 1; i >= 0; i--) { const b = Birds[i]; b.x += b.v * dt; if (b.x < X0 - 9 || b.x > X1 + 9) { Birds.splice(i, 1); continue; } const q = sp2('bird_', ((now * 6 + b.p) | 0) & 1); if (q) F.add(q, b.x, b.y, 2.4, clamp(14 / s, 0.7, 2.4), 0, 0, b.v < 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); }
}

/* small life that you only notice up close: butterflies, falling leaves, fireflies, jumping fish; and clouds from high up */
const Clouds = []; const Bfly = [];
function smallLife(F, L, now, dt, X0, X1, Y0, Y1, s) {
  const se = seasonNow(), w = S.weather, calm = !App.paused && App.speed <= 10;
  if (s > 13 && calm) {
    for (let k = 0; k < 3; k++) {
      const x = rr(X0, X1), y = rr(Y0, Y1); if (!inb(x | 0, y | 0)) continue; const i = (y | 0) * G.W + (x | 0), f = G.feat[i], t = G.terr[i];
      if (se === 2 && (f === F_OAK || f === F_BIRCH || f === F_WILLOW) && G.grow[i] > 120 && Math.random() < dt * 9) part({ n: 'fx_leaf', m: 0, x, y: y + 0.6, z: rr(0.8, 1.6), vx: rr(0.1, 0.5), vz: -rr(0.25, 0.45), vr: rr(-2, 2), d: rr(2.5, 4), s: rr(0.6, 0.9), c: [0xff3f8df0, 0xff2f5fd8, 0xff4fc4f4][(Math.random() * 3) | 0] });
      if (Lit.night > 0.6 && se < 2 && w.rain < 0.1 && (t === T.FOREST || t === T.SWAMP || t === T.MEADOW || f === F.REED) && Math.random() < dt * 7) part({ n: 'fx_dot', m: 3, x, y, z: rr(0.2, 0.9), vx: rr(-0.25, 0.25), vy: rr(-0.1, 0.1), vz: rr(-0.06, 0.1), d: rr(2, 4.5), s: 0.42, c: 0xff8ff5ff, glow: 1 });
      if (isWater(t) && Lit.night < 0.7 && s > 20 && Math.random() < dt * 0.35) for (let q = 0; q < 5; q++) part({ n: 'fx_drop', m: 0, x, y, vx: rr(-0.6, 0.6), vz: rr(0.8, 1.7), g: 6, d: 0.45, s: 0.5 });
    }
    if (Lit.night < 0.3 && se < 2 && w.rain < 0.1 && Bfly.length < 7 && Math.random() < dt * 1.2) { const x = rr(X0, X1), y = rr(Y0, Y1); if (inb(x | 0, y | 0)) { const i = (y | 0) * G.W + (x | 0); if (G.feat[i] === F.FLOWER || G.terr[i] === T.MEADOW) Bfly.push({ x, y, t: rr(6, 14), a: rr(0, 6.28), c: pick2([0xffffffff, 0xff6fd0ff, 0xffe8a0b0, 0xff7f9fff]) }); } }
  }
  for (let i = Bfly.length - 1; i >= 0; i--) { const b = Bfly[i]; b.t -= dt; b.a += rr(-4, 4) * dt; b.x += Math.cos(b.a) * 0.7 * dt; b.y += Math.sin(b.a) * 0.5 * dt; if (b.t < 0 || s < 12 || b.x < X0 - 2 || b.x > X1 + 2) { Bfly.splice(i, 1); continue; } const q = sp2('bfly_', ((now * 8 + b.t) | 0) & 1); if (q) F.add(q, b.x, b.y, 0.5 + Math.sin(now * 3 + b.t) * 0.15, 0.8, 0, 0, Math.cos(b.a) < 0, 0, 255, b.c, 0, 0, 0, 0, BIAS0); }
  // clouds are only drawn from high up and stay thin, so they never hide a village
  const want = s < 5.5 && !App.tool ? Math.round((w.cloud || 0) * 7) : 0, al = clamp((5.5 - s) / 2.2, 0, 1) * 0.34; while (Clouds.length < want) Clouds.push({ x: rr(-10, G.W + 10), y: rr(0, G.H), k: (Math.random() * 3) | 0, s: rr(3.4, 6.5), v: rr(0.8, 1.6), a: 0 });
  for (let i = Clouds.length - 1; i >= 0; i--) { const c = Clouds[i]; c.x += c.v * dt * (App.paused ? 0.2 : 1); c.a += clamp((i < want ? 1 : 0) - c.a, -dt * 0.5, dt * 0.5); if (c.a <= 0.01 && i >= want) { Clouds.splice(i, 1); continue; } if (c.x > G.W + 24) c.x = -24; const q = Spr['fx_cloud_' + c.k]; if (q && al > 0) F.add(q, c.x, c.y, 0, c.s, 0, 0, 0, 0, (al * c.a * 255) | 0, WHITE, 0, 0, 0, 0, BIAS0); }
}
const pick2 = a => a[(Math.random() * a.length) | 0], F_OAK = 1, F_BIRCH = 2, F_WILLOW = 7;

/* ------------------------------------------------------------------ draw everything */
function lightSize(cw, ch) { const gl = GL.gl, w = Math.max(8, Math.ceil(cw / 3)), h = Math.max(8, Math.ceil(ch / 3)); if (GL.lw === w && GL.lh === h) return; GL.lw = w; GL.lh = h; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, GL.tL); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, GL.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, GL.tL, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
let _tUpB = 0, _tUpC = 0, _lf = new Float32Array(4096);
function drawFrame(now, dt) {
  const gl = GL.gl, v = View, cw = gl.canvas.width, ch = gl.canvas.height, px = cw / v.w, uS = v.s * px, g = G; if (!Bf.main) { Bf.main = new Batch(4096); Bf.flat = new Batch(1024); Bf.fx = new Batch(2048); Bf.lights = []; Bf.lit = new Set(); }
  Spr = GL.atlas.R; SprM = GL.atlas.M; SHOW.fire = 0; Bf.w = winterNow(); lightNow();
  if (g.dirtyA) { upA(); } if (g.dirtyE) upE(); if (g.dirtyR) upRiver(); if (g.dirtyB && now - _tUpB > 0.16) { _tUpB = now; upB(); } if (g.dirtyC && now - _tUpC > 0.3) { _tUpC = now; upC(); }
  chunksUpdate(App.speed > 10 ? 9 : 16); fxTake(); buildScene(now, dt);
  glUploadBatch(GL.dyn, Bf.main, gl.DYNAMIC_DRAW); glUploadBatch(GL.dynFlat, Bf.flat, gl.DYNAMIC_DRAW); glUploadBatch(GL.dynFx, Bf.fx, gl.DYNAMIC_DRAW);
  const sh = shake > 0.01 ? shake : 0; shake *= Math.pow(0.04, dt); flash *= Math.pow(0.004, dt); const camX = v.x + (sh ? (Math.random() - 0.5) * sh * 10 / v.s : 0), camY = v.y - v.cy / v.s + (sh ? (Math.random() - 0.5) * sh * 8 / v.s : 0), y0 = camY - v.h / 2 / v.s - 6, y1 = camY + v.h / 2 / v.s + 8;
  const vis = visChunks(), P = GL.sprite, bind = (u, t, tg = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(tg, t); };
  const amb = [Lit.r + flash, Lit.g + flash, Lit.b + flash * 1.1], wind = 0.5 + S.weather.wind + S.weather.rain * 1.5 + (S.weather.k === 'storm' ? 2 : 0);
  const setS = shadow => { gl.useProgram(P.p); gl.uniform2f(P.u.uCam, camX, camY); gl.uniform2f(P.u.uAtlas, GL.atlas.W, GL.atlas.H); gl.uniform1f(P.u.uTime, now % 1000); gl.uniform1f(P.u.uY0, y0); gl.uniform1f(P.u.uY1, y1); gl.uniform1f(P.u.uWind, wind); gl.uniform1i(P.u.uT, 0); gl.uniform1i(P.u.uL, 1); gl.uniform3f(P.u.uAmb, amb[0], amb[1], amb[2]); gl.uniform1f(P.u.uRain, S.weather.rain); gl.uniform2f(P.u.uRes, shadow ? GL.lw : cw, shadow ? GL.lh : ch); gl.uniform1f(P.u.uS, shadow ? uS * GL.lw / cw : uS); if (shadow) gl.uniform4f(P.u.uShadow, Lit.sx, Lit.sy, 1, 0.62); else gl.uniform4f(P.u.uShadow, 0, 0, 0, 0); };
  const draw = o => { if (o.n) { gl.bindVertexArray(o.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.n); } };
  // 1. light and shadow in a small picture
  lightSize(cw, ch); bind(1, GL.tPal); gl.bindFramebuffer(gl.FRAMEBUFFER, GL.fbo); gl.viewport(0, 0, GL.lw, GL.lh); gl.disable(gl.DEPTH_TEST); gl.clearColor(clamp(amb[0] / 2, 0, 1), clamp(amb[1] / 2, 0, 1), clamp(amb[2] / 2, 0, 1), 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND);
  if (Lit.sun > 0.05 && uS > 9) { setS(true); bind(0, GL.tAtlas); gl.colorMask(false, false, false, true); gl.blendEquation(gl.MIN); gl.blendFunc(gl.ONE, gl.ONE); for (const i of vis) draw(GL.chunks[i]); draw(GL.dyn); gl.blendEquation(gl.FUNC_ADD); }
  if (Bf.lights.length) { const n = Bf.lights.length / 8; if (_lf.length < Bf.lights.length) _lf = new Float32Array(Bf.lights.length * 2); _lf.set(Bf.lights); gl.colorMask(true, true, true, false); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(GL.light.p); gl.uniform2f(GL.light.u.uCam, camX, camY); gl.uniform2f(GL.light.u.uRes, GL.lw, GL.lh); gl.uniform1f(GL.light.u.uS, uS * GL.lw / cw); gl.bindVertexArray(GL.lvao); gl.bindBuffer(gl.ARRAY_BUFFER, GL.lbuf); gl.bufferData(gl.ARRAY_BUFFER, _lf.subarray(0, Bf.lights.length), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch);
  // 2. the ground
  const q = GL.ground; gl.useProgram(q.p); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(false);
  bind(0, GL.tA); bind(1, GL.tL); bind(2, GL.tB); bind(3, GL.tC); bind(4, GL.tE); bind(5, GL.tRv); bind(6, GL.tPal); bind(7, GL.tDet, gl.TEXTURE_2D_ARRAY); const u = q.u; gl.uniform1i(u.uA, 0); gl.uniform1i(u.uL, 1); gl.uniform1i(u.uB, 2); gl.uniform1i(u.uC, 3); gl.uniform1i(u.uE, 4); gl.uniform1i(u.uRv, 5); gl.uniform1i(u.uPal, 6); gl.uniform1i(u.uDet, 7);
  gl.uniform2f(u.uCam, camX, camY); gl.uniform2f(u.uRes, cw, ch); gl.uniform2f(u.uWorld, g.W, g.H); gl.uniform1f(u.uS, uS); gl.uniform1f(u.uTime, now % 2000); gl.uniform1f(u.uWinter, Bf.w); gl.uniform1f(u.uQ, 1 / Math.min(32, Math.pow(2, Math.floor(Math.log2(Math.max(1, uS * 0.8)))))); gl.uniform1f(u.uRain, S.weather.rain); gl.uniform1f(u.uCloud, S.weather.cloud === undefined ? 0.2 : S.weather.cloud); gl.uniform1f(u.uThin, clamp((9 - v.s) / 9, 0, 1) * 0.17); gl.uniform1f(u.uSun, Lit.sun); gl.uniform1f(u.uFog, S.weather.fog || 0); gl.uniform1f(u.uSnowing, S.weather.snow || 0); gl.uniform3f(u.uAmb, amb[0], amb[1], amb[2]);
  const sd = dayNow() % 4 + (S.time % DAY) / DAY, GC = [[1.0, 1.05, 0.93], [0.97, 1.0, 0.90], [1.13, 0.98, 0.80], [1.03, 0.99, 0.93]], a = Math.floor(sd) % 4, c0 = GC[a], c1 = GC[(a + 1) % 4], t = smooth(0.35, 1, sd - Math.floor(sd)); gl.uniform3f(u.uGrass, lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t));
  gl.uniform1i(u.uMode, App.mode === 'rijk' ? 1 : App.mode === 'geloof' ? 2 : App.mode === 'volk' ? 3 : 0); gl.uniform1f(u.uLines, clamp((30 - v.s) / 14, 0, 1) * 0.72); gl.bindVertexArray(GL.tri); gl.drawArrays(gl.TRIANGLES, 0, 3);
  // 3. everything that stands on it
  bind(7, GL.tPal); setS(false); bind(0, GL.tAtlas); bind(1, GL.tL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); draw(GL.dynFlat); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); for (const i of vis) draw(GL.chunks[i]); draw(GL.dyn); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); draw(GL.dynFx); gl.depthMask(true); gl.bindVertexArray(null);
}

/* ------------------------------------------------------------------ names on the map */
const Lab = { pool: new Map(), root: null, t: 0 };
function labelsUpdate(now) {
  if (!Lab.root) Lab.root = document.getElementById('labels'); const v = View, s = v.s, keep = new Set(), used = []; const put = (key, x, y, txt, cls, color, pr) => {
    const w = txt.length * (cls === 'pn' ? 6.4 : 8) + 26, h = 20; if (x < -60 || y < 20 || x > v.w + 60 || y > v.h + 10) return; for (const q of used) if (Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < h) return; used.push([x, y, w]); keep.add(key); let e = Lab.pool.get(key); if (!e) { e = document.createElement('div'); e.innerHTML = '<i></i><b></b>'; Lab.root.appendChild(e); Lab.pool.set(key, e); } if (e._c !== cls) e.className = e._c = cls; if (e._t !== txt) { e._t = txt; e.lastChild.textContent = txt; } if (e._k !== color) { e._k = color; e.firstChild.style.background = color; } e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`; };
  if (App.set.names) {
    const ts = S.towns.slice().sort((a, b) => (b.people.length + (capOf(b) ? 60 : 0)) - (a.people.length + (capOf(a) ? 60 : 0))), n = s < 2.6 ? 9 : s < 5 ? 16 : 40; let k = 0; if (s < 46) for (const t of ts) { if (k++ >= n) break; const r = S.rById.get(t.realm); put('t' + t.id, v.sx(t.x + 0.5), v.sy(t.y) - (s < 8 ? 9 : s * 2.1), t.name, 'tn' + (capOf(t) ? ' cap' : ''), realmHex(r), 1); }
    if (s >= 36) { const a = []; for (const p of S.people) if (!p.inside) { const d = dist2(p.x, p.y, v.x, v.y); if (d < 160) a.push([d, p]); } a.sort((p, q) => p[0] - q[0]); for (const [, p] of a.slice(0, 14)) put('p' + p.id, v.sx(p.x), v.sy(p.y) - s * 1.0 - 4, p.name, 'pn', lookOf(p).hex[2], 0); }
  }
  for (const [k, e] of Lab.pool) if (!keep.has(k)) { e.remove(); Lab.pool.delete(k); }
}
const capOf = t => { const r = S.rById.get(t.realm); return r && r.cap === t.id; };

/* ------------------------------------------------------------------ small pictures for the interface */
function drawSpriteTo(name, cv, o = {}) {
  const at = GL.atlas, s = at && at.R[name]; if (!s) return false; const w = s[2], h = s[3], im = new ImageData(w, h), d = im.data, P = at.px, W = at.W, m = o.mat ? o.mat.map(c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }) : null, fx2 = [null, null, null, null, null, [117, 84, 59], [199, 209, 219], [245, 237, 224], [140, 97, 59]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((s[1] + y) * W + s[0] + x) * 4, j = (y * w + (o.flip ? w - 1 - x : x)) * 4; if (m) { if (P[i + 3] < 128) continue; const k = Math.round(P[i + 1] / 16), q = k >= 1 && k <= 4 ? m[k - 1] : fx2[k] || [43, 32, 33], sh = P[i] / 128; d[j] = Math.min(255, q[0] * sh); d[j + 1] = Math.min(255, q[1] * sh); d[j + 2] = Math.min(255, q[2] * sh); d[j + 3] = 255; } else { d[j] = P[i]; d[j + 1] = P[i + 1]; d[j + 2] = P[i + 2]; d[j + 3] = P[i + 3]; } }
  const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(im, 0, 0); const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; if (o.clear !== false) c.clearRect(0, 0, cv.width, cv.height); const k = o.scale || Math.max(1, Math.floor(Math.min(cv.width / w, cv.height / h))), dx = o.x === undefined ? Math.round((cv.width - w * k) / 2) : o.x - s[4] * k, dy = o.y === undefined ? Math.round((cv.height - h * k) / 2) : o.y - s[5] * k; c.drawImage(t, dx, dy, w * k, h * k); return [dx, dy, k];
}
App.drawSprite = drawSpriteTo;
App.portrait = function (p, cv) {
  if (!GL.atlas) return; const child = !isAdult(p), n = child ? 'c_' + p.race + '_a0' : `p_${p.race}_${p.male ? 'm' : 'f'}_a0`, L = lookOf(p), s = GL.atlas.R[n]; if (!s) return; const k = Math.max(1, Math.floor(Math.min((cv.width - 4) / (s[2] + 4), (cv.height - 2) / (s[3] + 7)))), x = Math.round(cv.width / 2), y = cv.height - Math.round(k * 2); drawSpriteTo(n, cv, { mat: L.hex, scale: k, x, y });
  const M = GL.atlas.M[n]; if (M && !child) { const hat = p.job === 'vorst' ? 'hat_crown' : p.army || p.job === 'soldaat' ? 'hat_helm' : p.prophet ? 'hat_wreath' : p.job === 'priest' ? 'hat_hood' : p.race === RACE_GNOME ? '' : p.job === 'boer' ? 'hat_straw' : p.job === 'mijn' ? 'hat_miner' : ''; if (hat) drawSpriteTo(hat, cv, { clear: false, scale: k, x: x + (M.head[0] - s[4]) * k, y: y + (M.head[1] - s[5]) * k }); }
};
/* a flat map of the land, for the start screen and the overview */
App.thumb = function (cv, g = G) { const w = g.W, h = g.H, im = new ImageData(w, h), d = im.data, pal = TERR.map(t => { const n = parseInt(t.map.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }); for (let i = 0; i < g.N; i++) { const c = pal[g.terr[i]], x = i % w, y = (i / w) | 0; let s = 1; if (!isWater(g.terr[i]) && x && y) s = clamp(1 + (g.elev[i] - g.elev[i - 1 - w]) * 0.022, 0.62, 1.3); const tr = isTree(g.feat[i]) ? 0.74 : 1; d[i * 4] = Math.min(255, c[0] * s * tr); d[i * 4 + 1] = Math.min(255, c[1] * s * (tr < 1 ? 0.84 : 1)); d[i * 4 + 2] = Math.min(255, c[2] * s * tr); d[i * 4 + 3] = 255; } const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(im, 0, 0); const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; const k = Math.min(cv.width / w, cv.height / h); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(t, (cv.width - w * k) / 2, (cv.height - h * k) / 2, w * k, h * k); };
