'use strict';
/* What you see of the wind (js/45_wind.js): white streaks that run over the land, trees, flags and smoke that lean with it, mills, leaves and snow that fly along, waves and cloud shadows that travel its way, and the sweep of the finger itself.
   WindG is worked out once for every picture, from the clock that stands still in a pause: px, py = how far the wind has blown (clouds and waves are shifted by that), dx, dy = the direction of the long swell and of the gusts through the woods (they first die down and then start
   again the new way), am = how strong those are now, sw, ph = height and phase of the swell, lean = how far trees bend, mill, fl = the turning of the sails and the beat of the flags, f = 1 when flags fly to the left, sx, sy = the drift of smoke */
const WindG = { t: 0, v: 0.3, c: 1, px: 0, py: 0, dx: 1, dy: 0, am: 1, sw: 1, ph: 0, lean: 0, mill: 0, fl: 0, f: 0, sx: 0.2, sy: 0, L: [], show: 0 };
function windFrame(now, dt) {
  const W = WindG, a = windAt(), c = Math.cos(a), s = Math.sin(a), v = W.v = windNow(); W.t = now; W.c = c; W.px += c * dt * (0.12 + v * 1.15); W.py += s * dt * (0.12 + v * 1.15);
  if (W.dx * c + W.dy * s < 0.94) { W.am = Math.max(0, W.am - dt * 2.4); if (W.am <= 0) { W.dx = c; W.dy = s; } } else W.am = Math.min(1, W.am + dt * 1.3);
  W.sw = W.am * (0.25 + 1.85 * Math.min(1.3, v)); W.ph += dt * (0.25 + 1.8 * v); W.lean += (c * v * 4.4 - W.lean) * Math.min(1, dt * 4); W.mill += dt * (v < 0.08 ? 0.1 : Math.min(15, 5 * (0.15 + 1.55 * v))); W.fl += dt * (1.1 + Math.min(8, v * 5));
  if (Math.abs(c) > 0.12) W.f = c < 0 ? 1 : 0; W.sx = c * (0.08 + v * 0.85); W.sy = s * (0.04 + v * 0.45); W.show = Math.max(0, W.show - dt);
}
/* the picture of a flag now: two frames of waving, or slack along the pole */
const flagF = id => WindG.v < 0.12 ? 's' : ((WindG.fl + id) | 0) & 1;
{ const f = buildScene; buildScene = function (now, dt) { windFrame(now, dt); return f(now, dt); }; }

function windDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt) {
  const W = WindG, v = W.v, a = windAt(), c = Math.cos(a), sn = Math.sin(a), lit = lerp(1, 0.55, Lit.night), flip = c < 0 ? 1 : 0, rot = flip ? turnTo(0, a - Math.PI, 9) : turnTo(0, a, 9);
  /* streaks: always a few in a storm, and many for a while after the god has swept. They keep the same size on the screen */
  const want = W.show > 0 && v > 0.15 ? 9 + v * 9 : v > 0.8 ? (v - 0.7) * 14 : 0; if (dt > 0) { for (const q of W.L) q.t += dt; W.L = W.L.filter(q => q.t < q.d); while (W.L.length < Math.min(30, want)) { const d = rr(0.9, 1.7), sp = (120 + 190 * v) / s; W.L.push({ x: rr(X0, X1) - c * sp * d * 0.5, y: rr(Y0, Y1) - sn * sp * d * 0.5, t: want > 9 && W.L.length > 4 ? rr(0, d * 0.7) : 0, d, sp, k: Math.random() < 0.4 ? 1 : 0, z: rr(0.6, 2.6), l: rr(0.75, 1.25), h: Math.random() * 6 }); } }
  for (const q of W.L) { const p = Spr['bl_veeg_' + q.k]; if (!p) break; const u = q.t / q.d, al = Math.sin(Math.PI * u) * (105 + 75 * Math.min(1, v)) * lit, bob = Math.sin(q.t * 3 + q.h) * 9 / s; F.add(p, q.x + c * q.sp * q.t - sn * bob, q.y + sn * q.sp * q.t + c * bob, q.z * 0.4, (q.l * (120 + 55 * v)) / p[2] * 32 / s, rot, 2, flip, 0, clamp(al, 0, 255) | 0, WHITE, 0, 0, 0, 0, BIAS0); }
  /* leaves from the trees, snow from the ground and sand from the desert fly along */
  if (dt > 0 && s > 7 && v > 0.65 && Fx.length < 700) for (let k = 0; k < 5; k++) {
    if (Math.random() > dt * 9 * v) continue; const x = rr(X0 - 2 * c, X1 - 2 * c), y = rr(Y0, Y1); if (!inb(x | 0, y | 0)) continue; const i = (y | 0) * G.W + (x | 0), t = G.terr[i], cold = coldAt(i, Bf.w) > 0.02 && !isWater(t), tree = isTree(G.feat[i]), sp = v * rr(2.2, 4.4), up = tree ? 1.7 : 0, o = { m: 0, x, y: y + up, z: tree ? up + rr(0.9, 2.1) : rr(0.1, 0.5),          /* a tile and a half nearer and as much higher: in front of the trees */
      vx: c * sp, vy: sn * sp, vz: rr(-0.1, 0.45), d: rr(1.1, 2.4), vr: rr(-6, 6) };
    if (cold) part(Object.assign(o, { n: 'fx_flake', s: rr(0.6, 1.1) * clamp(16 / s, 0.7, 1.6), a: 0.9 })); else if (tree) part(Object.assign(o, { n: 'bl_blad', s: rr(0.95, 1.6) * clamp(30 / s, 1, 2.6), c: CN === 2 ? [0xff6ad8ff, 0xff4a9cff, 0xff9ceaff][k % 3] : k & 1 ? 0xff8ae8a8 : 0xff6cc67a })); else if (t === T.DESERT || t === T.BEACH) part(Object.assign(o, { n: 'bl_puff_' + k % 3, c: 0xffa4d4f0, s: 0.12, s1: 0.5, vr: 0, a: 0.4 }));
  }
  /* the finger that sweeps: an arrow that grows with the wind. In a pause it stays where it is, until time runs again */
  if (Veeg.on && Touch.mode !== 'paint') Veeg.on = 0; const g = S.wind, wait = App.paused && Veeg.last && g && g.g > S.time && g.gv > 0; if (!App.paused) Veeg.last = null; const q = Veeg.on ? Veeg : wait ? Veeg.last : null; if (!q) return;
  const dx = q.x - q.x0, dy = q.y - q.y0, l = Math.hypot(dx, dy) * s; if (l < SWEEPMIN) return; const k = sweepV(l), e = Math.atan2(dy, dx), w = (3.2 + 6.5 * k) / s, n = Math.ceil(l / 5), d = Spr.fx_dot, al = Veeg.on ? 235 : 170, dot = (x, y, z, m, ca, a2) => F.add(d, x, y, 0, z * 8, 0, 3, 0, 0, a2, ca, 0, 0, 0, 0, BIAS0), wob = u => Math.sin(u * 7 - now * 5) * 3 / s * Math.sin(u * 3.1416) * k, H = [15, 24][k > 0.5 ? 1 : 0] / s;
  for (const [ca, x, a2] of [[0xff50301a, 2.4 / s, al * 0.45 | 0], [WHITE, 0, al | 0]]) { for (let i = 0; i <= n; i++) { const u = i / n, b = wob(u); dot(q.x0 + dx * u - Math.sin(e) * b, q.y0 + dy * u + Math.cos(e) * b, w * (0.35 + 0.65 * u) + x, 0, ca, a2); } for (const z of [2.5, -2.5]) for (let i = 1; i < 7; i++) dot(q.x + Math.cos(e + z) * H * i / 6, q.y + Math.sin(e + z) * H * i / 6, w * 0.95 + x, 0, ca, a2); }
}
{ const f = scarsDraw; let last = 0; scarsDraw = function (B, FL, F, L, X0, X1, Y0, Y1, s, now) { f(B, FL, F, L, X0, X1, Y0, Y1, s, now); const dt = clamp(now - last, 0, 0.1); last = now; windDraw(B, FL, F, L, X0, X1, Y0, Y1, s, now, dt); }; }

/* ---- the finger: the sweep of one finger, like painting land (66_input.js). Two fingers go on moving the map, and that also calls the sweep off ---- */
const Veeg = { on: 0, x0: 0, y0: 0, x: 0, y: 0, last: null }, SWEEPMIN = 20, sweeping = () => App.tool && App.tool.k === 'waai';
/* how hard for a sweep of l points on the glass: a good half of the short side of the screen is all the wind there is */
const sweepV = l => clamp((l - SWEEPMIN) / Math.max(120, Math.min(View.w, View.h) * 0.52 - SWEEPMIN), 0, 1);
{ const f = paintAt; paintAt = function (px, py) { if (!sweeping()) return f(px, py); const x = View.wx(px), y = View.gy(px, py); if (!Veeg.on || !Touch.lp) { Veeg.on = 1; Veeg.x0 = x; Veeg.y0 = y; } Veeg.x = x; Veeg.y = y; Touch.lp = [x, y]; }; }
{ const f = touchUp; touchUp = function (id, off) {
  const on = Veeg.on && sweeping() && Touch.mode === 'paint' && Touch.pts.has(id) && Touch.pts.size === 1; f(id, off); if (!on) return; Veeg.on = 0; if (off) return; const q = Veeg, l = Math.hypot(q.x - q.x0, q.y - q.y0) * View.s; if (l < SWEEPMIN) { App.use(View.sx(q.x0), View.ly(q.x0, q.y0)); return; }
  sweepWind(q.x0, q.y0, q.x, q.y, sweepV(l)); Veeg.last = { x0: q.x0, y0: q.y0, x: q.x, y: q.y }; App.touched = 1; if (window.UI && UI.toast) UI.toast(windSay()); }; }
