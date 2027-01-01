'use strict';
/* Turns the state of the world into pictures: camera, zoom levels, seasons, day and night, people at work, effects, names. */

/* ------------------------------------------------------------------ camera */
const View = {
  x: 112, y: 160, s: 3, w: 390, h: 800, dpr: 2, min: 1.2, max: 96, vx: 0, vy: 0, f: null, cx: 0, cy: 0,       // s = css px per tile, cx and cy = shift for covered screen parts
  fly(x, y, s) { this.f = { x0: this.x, y0: this.y, s0: this.s, x1: x + 0.5, y1: y + 0.5 - liftAt(x + 0.5, y + 0.5), s1: clamp(s || Math.max(this.s, 16), this.min, this.max), t: 0, d: clamp(0.35 + dist(this.x, this.y, x, y) * 0.004, 0.4, 0.9) }; this.vx = this.vy = 0; },
  fit() { this.min = Math.min(this.w / G.W, this.h / G.H) * 0.96; this.s = Math.max(this.w / G.W, Math.min(this.h / G.H, this.w / G.W * 1.35)); this.x = G.W / 2; this.y = G.H / 2; },
  sx(x) { return (x - this.x) * this.s + this.w / 2 + this.cx; }, sy(y) { return (y - this.y) * this.s + this.h / 2 + this.cy; },
  wx(px) { return (px - this.w / 2 - this.cx) / this.s + this.x; }, wy(py) { return (py - this.h / 2 - this.cy) / this.s + this.y; },       // flat map position
  gy(px, py) { return groundY(this.wx(px), this.wy(py)); }, ly(x, y) { return this.sy(y - liftAt(x, y)); },                        // gy: the land really seen at a point of the screen; ly: where on the screen a spot on the land is drawn
  clampPos() { const mx = this.w / 2 / this.s, my = this.h / 2 / this.s, px = Math.max(0, G.W / 2 - mx), py = Math.max(0, G.H / 2 - my), ex = Math.min(mx * 0.7, 14), ey = Math.min(my * 0.7, 20); this.x = clamp(this.x, G.W / 2 - px - ex, G.W / 2 + px + ex); this.y = clamp(this.y, G.H / 2 - py - ey, G.H / 2 + py + ey); },
};

/* ------------------------------------------------------------------ colours */
const _colC = new Map();
function col(hex) { let v = _colC.get(hex); if (v === undefined) { const n = parseInt(hex.slice(1), 16); v = ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; _colC.set(hex, v); } return v; }
function mixHex(a, b, t) { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), m = (s) => Math.round(((p >> s) & 255) * (1 - t) + ((q >> s) & 255) * t); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); }
const DYES = ['#8a5a3b', '#6f7f4a', '#a8743a', '#5d6f8f', '#94504a', '#7a6a9a', '#4f7f78', '#b08d57', '#6b5a4a', '#9a8f7a', '#7f9a5a', '#a5605f'];
const realmHex = r => r ? REALM_COLORS[r.color] : '#9a9488';
/* the four colours of a person: skin, hair, clothes, trim */
const _look = new Map();
function lookOf(p) {
  const t = p.town ? S.tById.get(p.town) : null, r = t ? S.rById.get(t.realm) : p.army ? realmOf(p) : null, old = ageOf(p) / RACES[p.race].life, key = (r ? r.color : 99) * 1000 + (p.job === 'vorst' ? 1 : p.job === 'soldaat' || p.army ? 2 : p.job === 'priest' ? 3 + p.faith * 7 : 0) + (old > 0.72 ? 0.5 : old > 0.6 ? 0.25 : 0);
  let L = _look.get(p.id); if (L && L.k === key) return L; const R = RACES[p.race], rh = realmHex(r); let hair = R.hairs[p.ha % R.hairs.length]; if (old > 0.6) hair = mixHex(hair, '#d9d5cc', old > 0.72 ? 0.85 : 0.45);
  let cloth = DYES[(hash2(p.id, 12) * DYES.length) | 0]; if (r) cloth = mixHex(cloth, rh, 0.28); let trim = r ? rh : '#b9ad95'; if (p.job === 'vorst') { cloth = rh; trim = '#f0c64a'; } else if (p.job === 'soldaat' || p.army) { cloth = mixHex(rh, '#4a4a52', 0.18); trim = mixHex(rh, '#ffffff', 0.25); } else if (p.job === 'priest') { const f = S.fById.get(p.faith); cloth = '#ece6d6'; trim = f ? f.color : rh; } if (p.race === RACE_GNOME && p.job !== 'vorst' && p.job !== 'priest') trim = r ? mixHex(rh, '#e2402f', hash2(p.id, 3) < 0.5 ? 0.6 : 0.1) : '#d8432f';
  L = { k: key, a: col(R.skins[p.sk % R.skins.length]), b: col(hair), c: col(cloth), d: col(trim), hex: [R.skins[p.sk % R.skins.length], hair, cloth, trim], dot: col(r ? mixHex(rh, '#ffffff', 0.12) : '#f3ead2') }; _look.set(p.id, L); if (_look.size > 6000) _look.clear(); return L;
}

/* ------------------------------------------------------------------ data pictures for the ground shader */
const Tex = { a: null, b: null, c: null, tb: 0, tc: 0, rv: null };
function texUp(tex, w, h, data, fmt, unit) { const gl = GL.gl; gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (fmt === 1) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data); else if (fmt === 2) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, w, h, 0, gl.RG, gl.UNSIGNED_BYTE, data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); }
/* only the piece of land that people are working on: G.aBox = [x0, y0, x1, y1] (43_works.js) */
function upABox() { const g = G, q = g.aBox, W = g.W; g.aBox = null; if (!q || !Tex.a || Tex.a.length !== g.N * 4) return upA(); const x0 = clamp(q[0], 0, W - 1), y0 = clamp(q[1], 0, g.H - 1), x1 = clamp(q[2] + 1, x0 + 1, W), y1 = clamp(q[3] + 1, y0 + 1, g.H), a = Tex.a, gl = GL.gl, K = g.kad; for (let y = y0; y < y1; y++) for (let i = y * W + x0, o = i * 4, e = y * W + x1; i < e; i++, o += 4) a[o] = g.terr[i] + (K ? K[i] * 32 : 0); gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D, GL.tA); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0, y1 - y0, gl.RGBA, gl.UNSIGNED_BYTE, a, (y0 * W + x0) * 4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); }
function upA() { const g = G, N = g.N, K = g.kad; g.aBox = null; if (!Tex.a || Tex.a.length !== N * 4) Tex.a = new Uint8Array(N * 4); const a = Tex.a; for (let i = 0, o = 0; i < N; i++, o += 4) { a[o] = g.terr[i] + (K ? K[i] * 32 : 0); a[o + 1] = g.temp[i]; a[o + 2] = g.moist[i]; a[o + 3] = 128 - (g.heat ? g.heat[i] : 0); } texUp(GL.tA, g.W, g.H, a); g.dirtyA = false; }
/* which way does a bridge lead: along the shortest way to land on both sides */
function bridgeWay(i) { const g = G, run = d => { let a = i, b = i, c = 1; while (g.terr[a - d] === T.RIVER && c < 9) { a -= d; c++; } while (g.terr[b + d] === T.RIVER && c < 9) { b += d; c++; } return isWater(g.terr[a - d]) || isWater(g.terr[b + d]) ? 20 + c : c; }, h = run(1), v = run(g.W); if (h !== v) return h < v ? 3 : 6; return (g.road[i - 1] === 3 ? 1 : 0) + (g.road[i + 1] === 3 ? 1 : 0) >= (g.road[i - g.W] === 3 ? 1 : 0) + (g.road[i + g.W] === 3 ? 1 : 0) ? 3 : 6; }
/* bridges are pictures (brug_<0 wood, 1 stone>_<h west to east, v north to south>_<0 begin, 1 middle, 2 end>); every run of bridge tiles is looked up again when a road has changed */
const Br = { list: [], g: null, t: -9 };
function findBridges() {
  const g = G, W = g.W, seen = new Set(), L = [], way = i => bridgeWay(i) === 3; for (let i = W; i < g.N - W; i++) {
    if (g.road[i] !== 3 || seen.has(i) || typeof pierAt === 'function' && pierAt(i)) continue; const h = way(i), d = h ? 1 : W; let a = i, b = i; while (g.road[a - d] === 3 && !seen.has(a - d) && way(a - d) === h) a -= d; while (g.road[b + d] === 3 && !seen.has(b + d) && way(b + d) === h) b += d;
    for (let j = a; j <= b; j += d) seen.add(j); L.push([a % W, (a / W) | 0, (b - a) / d + 1, h ? 1 : 0, g.road[a - d] === 2 || g.road[b + d] === 2 ? 1 : 0, liftAt(a % W + 0.5, ((a / W) | 0) + 1), a]);
  } Br.list = L; Br.g = g;
}
function drawBridges(B, FL, X0, X1, Y0, Y1, now) {
  if (Br.g !== G || (Br.n !== (G.roadN || 0) && Math.abs(now - Br.t) > 1.2)) { Br.n = G.roadN || 0; Br.t = now; findBridges(); } if (!Spr.brug_0_h_1) return; const cold = winterNow() > 0.05;
  for (const [x, y, n, h, m, lift, i0] of Br.list) {
    if (x > X1 + 1 || y > Y1 + 1 || x + (h ? n : 0) < X0 - 2 || y + (h ? 0 : n) < Y0 - 2) continue; const key = 'brug_' + m + (h ? '_h_' : '_v_'), bias = BIAS0 | (cold ? roofSnow(i0) << 8 : 0);
    for (let k = -1; k <= n; k++) { const tx = h ? x + k : x, ty = h ? y : y + k, p = k < 0 ? 0 : k === n ? 2 : 1; if (!inb(tx, ty)) continue; const q = Spr[key + p], f = h && Spr[key + p + '_f'], z = lift - liftAt(tx + 0.5, ty + 1); if (q) FL.add(q, tx + 0.5, ty + 1, z, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bias); if (f) B.add(f, tx + 0.5, ty + 1, z, 1, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, bias); }
  }
}
/* roads for the shader: green = surface (1 mud, 2 stone, 3 bridge west to east, 4 gravel, 5 footpath, 6 bridge north to south), blue = 1 when a road is near, plus twice the width class */
function roadWide(i) { const k = G.str ? G.str[i] : 2; return G.road[i] === 5 || k === 1 ? 0 : k === 4 ? 3 : k === 3 ? 2 : 1; }
function upB(part) {
  const g = G, W = g.W, H = g.H, N = g.N, gl = GL.gl; if (!Tex.b || Tex.b.length !== N * 4) { Tex.b = new Uint8Array(N * 4); part = false; } let x0 = 0, y0 = 0, x1 = W, y1 = H; if (part) { const v = View, hw = (v.w / 2 + Math.abs(v.cx)) / v.s + 3, hh = v.h / v.s * 0.75 + 3; x0 = clamp(Math.floor(v.x - hw), 0, W - 1); x1 = clamp(Math.ceil(v.x + hw), x0 + 1, W); y0 = clamp(Math.floor(v.y - hh), 0, H - 1); y1 = clamp(Math.ceil(v.y + hh), y0 + 1, H); }
  const a = Tex.b, road = g.road; for (let y = y0; y < y1; y++) for (let i = y * W + x0, o = i * 4, e = y * W + x1; i < e; i++, o += 4) { const r = road[i]; a[o] = g.terr[i] === T.RIVER ? 0 : g.wear[i]; if (r) { a[o + 1] = r === 3 ? bridgeWay(i) : r; a[o + 2] = 1 | roadWide(i) << 1; } else { a[o + 1] = 0; a[o + 2] = 0; } a[o + 3] = g.scorch[i]; }
  for (let y = Math.max(1, y0 - 1), y2 = Math.min(H - 1, y1 + 1); y < y2; y++) for (let i = y * W + Math.max(1, x0 - 1), e = y * W + Math.min(W - 1, x1 + 1); i < e; i++) if (road[i]) { let o = (i - W - 1) * 4 + 2; a[o] |= 1; a[o + 4] |= 1; a[o + 8] |= 1; o += W * 4; a[o] |= 1; a[o + 8] |= 1; o += W * 4; a[o] |= 1; a[o + 4] |= 1; a[o + 8] |= 1; }
  if (!part) { texUp(GL.tB, W, H, a); g.dirtyB = false; return; } gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D, GL.tB); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0, y1 - y0, gl.RGBA, gl.UNSIGNED_BYTE, a, (y0 * W + x0) * 4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
}
function upC() {
  const g = G, N = g.N; if (!Tex.c || Tex.c.length !== N * 4) Tex.c = new Uint8Array(N * 4); const a = Tex.c, m = new Map(), P = App.picks; a.fill(0); for (const t of S.towns) { const r = S.rById.get(t.realm), f = t.faith ? S.faiths.findIndex(q => q.id === t.faith) + 1 : 0; m.set(t.id, [r ? P ? P.a.includes(r.id) ? 61 : P.b.includes(r.id) ? 62 : 36 + r.color : r.color + 1 : 0, f, t.race + 1]); } const own = typeof landOf === 'function' ? landOf() : g.own; let lw = 0, q = null; for (let i = 0, o = 0; i < N; i++, o += 4) { const w = own[i]; if (!w) continue; if (w !== lw) { lw = w; q = m.get(w); } if (q) { a[o] = q[0]; a[o + 1] = q[1]; a[o + 2] = q[2]; a[o + 3] = 255; } } texUp(GL.tC, g.W, g.H, a);
  const pal = new Uint8Array(64 * 3 * 4), put = (row, i, hex) => { const n = parseInt(hex.slice(1), 16), o = (row * 64 + i) * 4; pal[o] = n >> 16; pal[o + 1] = (n >> 8) & 255; pal[o + 2] = n & 255; pal[o + 3] = 255; }; REALM_COLORS.forEach((c, i) => { put(0, i + 1, c); put(0, i + 36, mixHex(c, '#d9d5ca', 0.62)); }); put(0, 61, '#ff6a13'); put(0, 62, '#1f63ff'); S.faiths.slice(0, 60).forEach((f, i) => put(1, i + 1, f.color)); RACE_HEX.forEach((c, i) => put(2, i + 1, c)); texUp(GL.tPal, 64, 3, pal); g.dirtyC = false;
}
const RACE_HEX = ['#d9883a', '#4fae6a', '#7f8fa8', '#a8433a', '#b06fc4'];
/* High land stands up on the screen (see the ground shader). Rel.e0: the height where that starts, Rel.k: tiles of lift per height unit, Rel.max: the most there is.
   Tex.em holds for every tile the highest lift that land to the south of it can throw over it: the shader only searches where that is more than nothing. */
const Rel = { e0: 132, k: 0.034, max: 6.6, amp: 78, ramp: 34 };
function upE() {
  const g = G, W = g.W, H = g.H, N = g.N, E = g.elev; Rel.e0 = (typeof landBands === 'function' ? landBands()[0] : 135) - 3; if (!Tex.em || Tex.em.length !== N) Tex.em = new Uint8Array(N); const M = Tex.em, e0 = Rel.e0, k = Rel.k, sc = 255 / Rel.max;
  // first the highest of three neighbours in a row, then look south as far as a lift can reach
  if (!Tex.em2 || Tex.em2.length !== N) Tex.em2 = new Uint8Array(N); const R = Tex.em2; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { let m = E[i]; if (x > 0 && E[i - 1] > m) m = E[i - 1]; if (x < W - 1 && E[i + 1] > m) m = E[i + 1]; R[i] = m; }
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { let m = 0; for (let d = -1; d <= 7; d++) { const Y = y + d; if (Y < 0 || Y >= H) continue; const e = R[i + d * W]; if (e <= e0) continue; const a = clamp((e - e0) / Rel.ramp, 0, 1), l = (e - e0 + a * a * (3 - 2 * a) * Rel.amp * 0.88) * k; if (l >= d - 1.2 && l > m) m = l; } M[i] = m > 0 ? Math.min(255, Math.ceil(m * sc) + 1) : 0; }
  /* beside the height: how far a tile of water is from the coast, in sixteenths of a tile, for the waves that roll in. On a very large map that is not worked out again at every spadeful */
  if (Tex.cg !== g || N < 3e5 || performance.now() - Tex.ct > 2500) { Tex.cd = coastDist(g, Tex.cd, 1); Tex.cg = g; Tex.ct = performance.now(); } if (!Tex.e2 || Tex.e2.length !== N * 2) Tex.e2 = new Uint8Array(N * 2); const e2 = Tex.e2, cd = Tex.cd; for (let i = 0, o = 0; i < N; i++, o += 2) { e2[o] = E[i]; e2[o + 1] = cd[i] > 15.9 ? 255 : cd[i] * 16; }
  texUp(GL.tE, W, H, e2, 2); texUp(GL.tEm, W, H, M, 1); g.dirtyE = false;
}
/* how far the land at a spot is lifted on the screen, in tiles */
function liftAt(x, y) { if (!G || x < 0.5 || y < 0.5 || x > G.W - 0.5 || y > G.H - 0.5) return 0; const e = landHeight(x, y); return e > Rel.e0 ? Math.max(0, reliefAt(x, y) - Rel.e0) * Rel.k : 0; }
/* the spot on the land that is seen at a flat map position: the same walk from the south as the shader makes */
function groundY(x, yf) {
  const g = G, M = Tex.em; if (!M || !g || x < 0 || x >= g.W || yf < 0 || yf >= g.H) return yf; const mx = M[(yf | 0) * g.W + (x | 0)] / 255 * Rel.max; if (mx < 0.04) return yf;
  let yy = yf + mx; const dy = mx / 22; for (let i = 0; i < 22; i++) { const y2 = yy - dy; if (y2 - yf - liftAt(x, y2) <= 0) { let lo = y2, hi = yy; for (let j = 0; j < 5; j++) { const m = (lo + hi) / 2; if (m - yf - liftAt(x, m) <= 0) lo = m; else hi = m; } return (lo + hi) / 2; } yy = y2; } return yf;
}
function upRiver() {
  const g = G, R = g.N > 1.6e6 ? 3 : 4, w = g.W * R, h = g.H * R, m = new Uint8Array(w * h);
  for (const L of g.riv || []) for (let k = 0; k + 5 < L.length; k += 3) {
    const ax = L[k], ay = L[k + 1], ar = L[k + 2], bx = L[k + 3], by = L[k + 4], br = L[k + 5], q = Math.max(ar, br) + 0.55, x0 = Math.max(0, Math.floor((Math.min(ax, bx) - q) * R)), x1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + q) * R)), y0 = Math.max(0, Math.floor((Math.min(ay, by) - q) * R)), y1 = Math.min(h - 1, Math.ceil((Math.max(ay, by) + q) * R)), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-6;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const cx = (x + 0.5) / R - ax, cy = (y + 0.5) / R - ay, t = clamp((cx * dx + cy * dy) / l2, 0, 1), d = Math.hypot(cx - dx * t, cy - dy * t), v = 0.5 + (ar + (br - ar) * t) - d; if (v > 0) { const z = v > 1 ? 255 : v * 255, o = y * w + x; if (z > m[o]) m[o] = z; } }
  }
  texUp(GL.tRv, w, h, m, 1); g.dirtyR = false;
}
function upAll() { upA(); upB(); upC(); upE(); upRiver(); G.chunkDirty.fill(1); }

/* ------------------------------------------------------------------ things that stand still: trees, rocks, mountains */
const TREEK = { [F.OAK]: 'eik', [F.BIRCH]: 'berk', [F.PINE]: 'den', [F.PALM]: 'palm', [F.JUNGLE]: 'woudreus', [F.ACACIA]: 'acacia', [F.WILLOW]: 'wilg', [F.CACTUS]: 'cactus' };
let Spr = null;       // name -> [x,y,w,h,ax,ay]
let SprM = null;
const _miss = new Set();
function spr(n) { const s = Spr[n]; if (!s && !_miss.has(n)) { _miss.add(n); console.warn('sprite ontbreekt: ' + n); } return s; }
/* how wintry it is right now: 0 .. 1 */
function winterNow() { return S.frost === undefined ? yearFrost() : S.frost; }       // ordinary winters and the long ones: see 31_ages.js
/* how thick the snow lies on a roof, 0 .. 255: a little in an ordinary winter, thick in the Long Winter, everything white in the Long Night */
function roofSnow(i) { const c = coldAt(i, winterNow()); return c <= -0.04 ? 0 : (clamp((c + 0.04) * 2.7, 0, 0.5) + clamp((c - 0.15) * 0.9, 0, 0.5)) * 255 | 0; }
function coldAt(i, w) { return snowAt(i, w); }       /* above 0 there is snow: in an ordinary winter up to the middle of the world, in a Long Winter all but the warmest south, in the Long Night everywhere */
const RELIEF = true;      // mountains are real land with a height, drawn by the ground itself; the old loose mountain pictures are no longer placed
function buildChunk(ci, B) {
  const g = G, cx = ci % g.cw, cy = (ci / g.cw) | 0, x0 = cx * CH, y0 = cy * CH, x1 = Math.min(g.W, x0 + CH), y1 = Math.min(g.H, y0 + CH), w = winterNow(), [s, pr] = seasonLook(); B.n = 0;
  // two rounds: first what you must see from far away, then the second and third tree of every tile, which are left out when the whole world is in view
  for (let far2 = 0; far2 < 2; far2++) { if (far2) B.nf = B.n; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * g.W + x, t = g.terr[i], f = g.feat[i]; if (far2 && (!f || f > F.CACTUS)) continue;
    if (!far2 && !RELIEF && t >= T.HILL && t <= T.PEAK) {
      const h = hash2(x, y * 3 + 1), road = g.road[i] || g.wear[i] > 130 || g.bld[i]; if (!road) {
        const cold = coldAt(i, w), desert = g.temp[i] > 178 && g.moist[i] < 128, c = desert ? 2 : cold > -0.06 || (t === T.PEAK && g.temp[i] < 175) ? 1 : 0; let sz = -1;
        if (t === T.PEAK && (x + (y >> 1) * 2) % 3 === 0 && y % 2 === 0) sz = 2; else if (t === T.PEAK && h < 0.3) sz = 1; else if (t === T.MOUNTAIN && (x + (y >> 1)) % 2 === 0 && y % 2 === 0) sz = h < 0.12 ? 2 : 1; else if (t === T.MOUNTAIN && h < 0.16) sz = 0; else if (t === T.HILL && !f && h < 0.09) sz = 0;
        if (sz >= 0) { const q = Spr['mount_' + sz + '_' + ((hash2(x + 7, y) * 3) | 0) + '_' + c]; if (q) B.add(q, x + 0.5 + (hash2(x, y + 9) - 0.5) * 0.9, y + 0.9 + (hash2(x + 3, y) - 0.5) * 0.7, 0, (sz === 0 ? 0.85 : 0.86) + hash2(x + 1, y + 5) * 0.32, 0, 0, h > 0.5 && false, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); }
      }
    }
    if (!f) continue; const v = hash2(x + 11, y + 23), gr = g.grow[i]; let n = '', sc = 1, sw = 0, dx = 0.55, dy = 0.4;
    if (f <= F.CACTUS) {
      // one forest tile carries two or three trees: many small trees read as a real wood next to houses and people
      const kd = TREEK[f], cold = coldAt(i, w), leaf = f === F.OAK || f === F.BIRCH || f === F.WILLOW, tp = g.temp[i], solo = f === F.CACTUS || f === F.ACACIA, wood = t === T.FOREST || t === T.JUNGLE, num = gr < 60 ? 1 : solo ? 1 : gr > 165 && wood ? 3 : gr > 95 ? 2 : 1;
      for (let k = far2 ? 1 : 0; k < (far2 ? num : 1); k++) {
        const h1 = hash2(x * 7 + k * 31, y * 3 + k), h2 = hash2(x * 3 + k, y * 7 + k * 17), h3 = hash2(x + k * 101, y + 23), z = h3 < pr ? s : (s + 3) % 4; let ss = z; const cn = cold + (hash2(x >> 1, y >> 1) - 0.5) * 0.09 + (h1 - 0.5) * 0.06; if (cn > 0.02) ss = 3; else if (!leaf) ss = f !== F.PINE && w > 0.3 && cn > -0.11 ? 4 : 1; else if (w > 0.3 && cn > -0.11) ss = cn < -0.07 && h3 < 0.6 ? 2 : 4; else if (tp > 182) ss = z === 0 ? 0 : 1; else if (ss === 3) ss = tp > 172 ? 2 : 4; /* winter without snow, or a tree that has yet to turn green: bare branches */
        let kk = kd; if (wood && num > 1 && h1 < 0.13) kk = f === F.OAK ? 'berk' : f === F.BIRCH ? 'eik' : kd; let m; if (gr < 60) { m = 'sapling_' + (f === F.PINE ? 'naald' : 'loof') + '_' + (ss === 4 ? 2 : ss); sc = 0.6 + gr / 180; } else { m = 'tree_' + kk + '_' + ((h3 * 2.999) | 0) + '_' + ss; sc = (solo ? 0.62 : 0.5) + gr / 255 * 0.13 + h2 * 0.13; }
        const q = Spr[m]; if (q) B.add(q, x + (num === 1 ? 0.5 + (h1 - 0.5) * 0.6 : (k + 0.5) / num + (h1 - 0.5) * 0.34), y + (num === 1 ? 0.72 + (h2 - 0.5) * 0.4 : [0.42, 0.95, 0.68][k] + (h2 - 0.5) * 0.3), 0, sc, 0, 0, 0, f === F.CACTUS ? 0 : f === F.PALM ? 34 : 18, 255, WHITE, 0, 0, 0, 0, BIAS0);
      }
      continue;
    }
    if (f === F.STUMP) { if (gr > 120) { n = 'sapling_loof_' + (coldAt(i, w) > 0.02 ? 3 : s); sc = 0.6; } else { for (let k = 0; k < 2; k++) { const q = Spr['stump_' + (hash2(x + k, y) < 0.5 ? 0 : 1)]; if (q) B.add(q, x + 0.28 + k * 0.42 + (hash2(x * 7 + k * 31, y * 3 + k) - 0.5) * 0.3, y + 0.5 + k * 0.32 + (hash2(x * 3 + k, y * 7) - 0.5) * 0.25, 0, 0.5, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); } continue; } }
    else if (f === F.BUSH) { const cb = coldAt(i, w) + (v - 0.5) * 0.08; const so = struikSoort(t, hash2(x * 13 + 5, y * 7 + 3)); n = (so === 'bush' ? 'bush_' : 'struik_' + so + '_') + (gr > 150 ? 1 : 0) + '_' + (cb > 0.02 ? 1 : w > 0.3 && cb > -0.08 && Spr.bush_0_2 ? 2 : 0); sc = so === 'bush' ? 0.62 + v * 0.18 : 0.56 + v * 0.3; dx = 0.9; dy = 0.7; sw = 8; }
    else if (f === F.ROCK) { n = 'rock_' + ((v * 3) | 0); sc = 0.66 + v * 0.3; } else if (f === F.IRON) { n = 'iron_' + (v < 0.5 ? 0 : 1); sc = 0.8; } else if (f === F.GOLD) { n = 'gold_' + (v < 0.5 ? 0 : 1); sc = 0.8; } else if (f === F.REED) { n = 'reed_' + (v < 0.5 ? 0 : 1) ; if (Spr.reed_2 && coldAt(i, w) > -0.03) n = 'reed_' + (v < 0.5 ? 2 : 3); sw = 40; sc = 0.72; } else if (f === F.MUSH) { if (coldAt(i, w) > -0.02) continue; n = 'mush_' + (v < 0.5 ? 0 : 1); sc = 0.4 + gr / 900; } else if (f === F.GRAVE) { const q = S.graves && S.graves.get(i), z = (v * 3) | 0; n = q && q.r && Spr['graf_' + q.r + '_' + z] ? 'graf_' + q.r + '_' + z : 'grave_' + z; dx = 0.1; dy = 0.1; sc = 0.85; } else if (f === F.RUIN) { n = 'ruin_' + ((v * 3) | 0); sc = 0.9; } else if (f === F.FLOWER) { if (coldAt(i, w) > 0) continue; n = 'flower_' + ((v * 4) | 0); sc = 0.75; } else if (f === F.BURNT) { for (let k = 0; k < 2; k++) { const q = Spr['burnt_' + ((hash2(x + k * 9, y) * 3) | 0)]; if (q) B.add(q, x + 0.28 + k * 0.42 + (hash2(x * 7 + k * 31, y * 3 + k) - 0.5) * 0.3, y + 0.5 + k * 0.34, 0, 0.7 + hash2(x, y + k) * 0.25, 0, 0, 0, 0, 255, WHITE, 0, 0, 0, 0, BIAS0); } continue; }
    const q = Spr[n]; if (q) B.add(q, x + 0.5 + (hash2(x * 5 + 1, y) - 0.5) * dx, y + 0.72 + (hash2(x, y * 5 + 2) - 0.5) * dy, 0, sc, 0, 0, 0, sw, 255, WHITE, 0, 0, 0, 0, BIAS0);
  } }
}
/* tufts, pebbles, shells and flowers on open ground: a second, finer layer that is only drawn when you are close */
const DECO = { [T.GRASS]: ['gras', 0.62], [T.MEADOW]: ['weide', 0.85], [T.FOREST]: ['bos', 0.7], [T.JUNGLE]: ['oerwoud', 0.9], [T.SAVANNA]: ['savanne', 0.6], [T.DESERT]: ['woestijn', 0.24], [T.SWAMP]: ['moeras', 0.6], [T.TUNDRA]: ['toendra', 0.5], [T.SNOW]: ['sneeuw', 0.2], [T.HILL]: ['heuvel', 0.55], [T.BEACH]: ['strand', 0.3], [T.MOUNTAIN]: ['rots', 0.4], [T.ASH]: ['as', 0.5] };
function buildDeco(ci, B) {
  const g = G, cx = ci % g.cw, cy = (ci / g.cw) | 0, x0 = cx * CH, y0 = cy * CH, x1 = Math.min(g.W, x0 + CH), y1 = Math.min(g.H, y0 + CH), w = winterNow(); B.n = 0; if (!Spr.deco_gras_0) return;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * g.W + x, D = DECO[g.terr[i]];
    if (w > 0.8 && isWater(g.terr[i])) { // cracks in the ice of lakes, rivers and the shore, and loose floes on the cold sea
      if (!iceAt(i)) continue; const tt = g.terr[i], h = hash2(x * 7 + 3, y * 13 + 5), open = tt === T.SEA || tt === T.DEEP;
      if (!open) { const q = Spr['ice_crack_' + (h * 1e4 & 1)]; if (h < (tt === T.RIVER ? 0.03 : 0.018) && q) B.add(q, x + 0.5, y + 0.9, 0, 0.8 + h * 6, 0, 0, h * 1e5 & 1, 0, 215, WHITE, 0, 0, 0, 0, 0); continue; }
      if (h > 0.16) continue; let n = 0; for (const d of [g.W, 2 * g.W, 3 * g.W, -g.W, -2 * g.W, -2, 2, -1, 1]) { const t2 = g.terr[i + d]; if (t2 !== undefined && t2 !== T.SEA && t2 !== T.DEEP) n++; }
      const q = h < (n ? 0.16 : 0.022) && Spr['ice_floe_' + (h * 1e4 % 3 | 0)]; if (q) B.add(q, x + 0.2 + (h * 1e3 % 1) * 0.6, y + 0.8, 0, 0.65 + (h * 1e5 % 1) * 0.55, 0, 0, h * 1e5 & 1, 0, 255, WHITE, 0, 0, 0, 0, 0); continue;
    }
    if (!D || g.bld[i] || g.road[i] || g.kad && g.kad[i] || g.wear[i] > 60 || g.scorch[i] > 60) continue; const cold = coldAt(i, w) > 0.03 && g.terr[i] !== T.ASH, nm = cold ? 'sneeuw' : D[0], dn = cold ? 0.16 : D[1]; const patch = 0.55 + hash2(x >> 2, y >> 2) * 0.9;
    for (let k = 0; k < 3; k++) { const h = hash2(x * 13 + k * 57, y * 11 + k * 29); if (h > dn * patch * (k ? 0.62 : 1)) continue; const v = (hash2(x * 5 + k, y * 17 + k * 3) * 5.999) | 0, q = Spr['deco_' + nm + '_' + v]; if (q) B.add(q, x + hash2(x * 3 + k * 7, y * 5 + 1), y + 0.15 + hash2(x * 9 + 2, y * 3 + k * 5) * 0.85, 0, 0.72 + h * 0.3, 0, 0, hash2(x + k, y * 2) < 0.5, 10, 255, WHITE, 0, 0, 0, 0, BIAS0); }
  }
}
const _cb = { B: null };
function chunksUpdate(max) {
  const gl = GL.gl, g = G, n = g.cw * g.ch; if (!GL.chunks || GL.chunks.length !== n) { if (GL.chunks) for (const c of GL.chunks.concat(GL.deco || [])) { gl.deleteBuffer(c.b); gl.deleteVertexArray(c.v); } GL.chunks = []; GL.deco = []; for (let i = 0; i < n; i++) { GL.chunks.push(glBatchVAO(gl)); GL.deco.push(glBatchVAO(gl)); } g.chunkDirty.fill(1); _cb.B = new Batch(4200); }
  // season steps: a sixth of the trees changes colour at a time
  const key = seasonLook()[2]; if (key !== GL.seasonKey) { GL.seasonKey = key; GL.stale = n; GL.staleI = 0; }
  const make = i => { buildChunk(i, _cb.B); glUploadBatch(GL.chunks[i], _cb.B, gl.STATIC_DRAW); g.chunkDirty[i] = 0; GL.chunks[i].key = key; GL.deco[i].key = -1; }; let k = 0; const vis = visChunks(); for (const i of vis) { if (k >= max) break; if (g.chunkDirty[i]) { make(i); k++; } } for (const i of vis) { if (k >= max) break; if (GL.chunks[i].key !== key) { make(i); k++; } }
  if (View.s > DECO_S) for (const i of vis) { if (k >= max + 4) break; if (GL.deco[i].key !== key) { buildDeco(i, _cb.B); glUploadBatch(GL.deco[i], _cb.B, gl.STATIC_DRAW); GL.deco[i].key = key; k++; } }
}
const DECO_S = 11;
function visChunks() { const v = View, hw = v.w / 2 / v.s, hh = v.h / 2 / v.s, ox = v.cx / v.s, oy = v.cy / v.s, a = Math.max(0, Math.floor((v.x - ox - hw - 3) / CH)), b = Math.min(G.cw - 1, Math.floor((v.x - ox + hw + 3) / CH)), c = Math.max(0, Math.floor((v.y - oy - hh - 1) / CH)), d = Math.min(G.ch - 1, Math.floor((v.y - oy + hh + 5 + Rel.max) / CH)), o = []; for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) o.push(y * G.cw + x); return o; }

/* ------------------------------------------------------------------ light of the hour */
const DAYL = [[0, .30, .36, .64], [4.6, .32, .38, .66], [6, .74, .60, .64], [7.4, 1.0, .90, .80], [9.5, 1.03, 1.0, .96], [16, 1.03, 1.0, .95], [18.2, 1.04, .84, .64], [19.6, .80, .58, .62], [21, .44, .46, .70], [22.5, .32, .38, .66], [24, .30, .36, .64]];
const Lit = { r: 1, g: 1, b: 1, sun: 1, night: 0, sx: 0, sy: 0.4 };
function daylAt(h, o) { let k = 0; while (k < DAYL.length - 2 && DAYL[k + 1][0] <= h) k++; const a = DAYL[k], b = DAYL[k + 1], t = (h - a[0]) / (b[0] - a[0]); o[0] = lerp(a[1], b[1], t); o[1] = lerp(a[2], b[2], t); o[2] = lerp(a[3], b[3], t); return o; }
const _dl = [0, 0, 0], LOWSUN = [1.0, 0.85, 0.68], LONGNIGHT = [0.33, 0.39, 0.70];
function lightNow() {
  const h = hourNow(), sky = S.sky || 0; let r, g, bl, lowsun = 0;
  if (sky >= 0) { daylAt(h, _dl); lowsun = (1 - dayLight(h, 0)) * sky; r = lerp(_dl[0], LOWSUN[0], lowsun); g = lerp(_dl[1], LOWSUN[1], lowsun); bl = lerp(_dl[2], LOWSUN[2], lowsun); }         // the Long Day: at night the sun hangs low and golden
  else { const sh = -sky * 8, a0 = 4.6 + sh, a1 = 7.4 + sh, b0 = 18.2 - sh, up = clamp((h - a0) / 2.8, 0, 1), dn = clamp((22.5 - sh - h) / 4.3, 0, 1), L = Math.min(up, dn); daylAt(L >= 1 ? 7.4 + (h - a1) / Math.max(0.01, b0 - a1) * 10.8 : up <= dn ? 4.6 + L * 2.8 : 22.5 - L * 4.3, _dl); const n = clamp(-sky, 0, 1) * (1 - L); r = lerp(_dl[0], LONGNIGHT[0], n * 0.5); g = lerp(_dl[1], LONGNIGHT[1], n * 0.5); bl = lerp(_dl[2], LONGNIGHT[2], n * 0.5); }   // shorter days, and in the Long Night only a glow at noon
  const w = S.weather, dim = 1 - 0.16 * (w.cloud || 0) * 0.6 - 0.16 * w.rain; r *= dim; g *= dim; bl *= dim * 1.02;
  // at high speed the days would flicker: keep it light
  const calm = App.paused ? 0 : App.speed >= 60 ? 1 : App.speed >= 30 ? 0.8 : App.speed >= 10 ? 0.25 : 0; Lit.calm = Lit.calm === undefined ? calm : lerp(Lit.calm, calm, 0.06); const c = Math.max(Lit.calm, clamp((7 - View.s) / 5, 0, 1) * 0.42), nk = Math.pow(clamp(-sky, 0, 1), 1.25); Lit.r = lerp(r, lerp(1, 0.36, nk), c); Lit.g = lerp(g, lerp(0.99, 0.42, nk), c); Lit.b = lerp(bl, lerp(0.95, 0.74, nk), c);       /* seen fast or from far the light is that of the time we live in: bright, or the blue of the Long Night */
  if (S.eclipse > S.time) { const q = Math.sin(clamp((S.time - S.eclipse0) / (S.eclipse - S.eclipse0), 0, 1) * Math.PI), e = clamp(q * 1.7, 0, 1); Lit.r = lerp(Lit.r, 0.30, e); Lit.g = lerp(Lit.g, 0.26, e); Lit.b = lerp(Lit.b, 0.42, e); }
  Lit.night = clamp((0.86 - (Lit.r + Lit.g) / 2) / 0.42, 0, 1); let sun = clamp(Math.sin((h - 5.6) / 14 * Math.PI) * 2.2, 0, 1); if (sky > 0) sun = Math.max(sun, lowsun * 0.8); else if (sky < 0) sun *= dayLight(h, sky); const day = 1 - nk; Lit.sun = lerp(sun * (1 - 0.7 * (w.cloud || 0) * 0.5 - 0.3 * w.rain), 0.8 * day, c); Lit.sx = lerp(lowsun > 0.3 ? Math.sin((h - 12.6) / 24 * 6.2832) * 1.35 : clamp((h - 12.6) / 6.4, -1, 1) * 1.25, 0.55, c); Lit.sy = lerp(lowsun > 0.3 ? 0.5 : 0.30 + 0.12 * Math.abs(h - 12.6) / 6, 0.36, c);
}

/* ------------------------------------------------------------------ effects */
const Fx = []; let shake = 0, flash = 0;
function part(o) { if (Fx.length > 900) Fx.shift(); Fx.push(Object.assign({ n: 'fx_dot', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, t: 0, d: 1, s: 1, s1: null, r: 0, vr: 0, c: WHITE, m: 3, a: 1, fade: 1 }, o)); }
const rr = (a, b) => a + Math.random() * (b - a);
function fxTake() {
  const v = View, near1 = v.s > 6, hw = (v.w / 2 + Math.abs(v.cx)) / v.s + 3, hh = (v.h / 2 + Math.abs(v.cy)) / v.s + 3;
  for (const [k, x, y, a, b] of FXQ) {
    if (typeof blastFx === 'function' && blastFx(k, x, y, a, b)) continue;          // the great powers (68_blasts.js)
    if (k === 'age') { // a long time begins: something drifts over the whole view, wherever the player is looking
      const n = AGE_KEYS[a], Z = Math.max(0.35, 13 / v.s), P = { dageraad: ['fx_leaf', 0, 0xffc8a8ff, 1], dag: ['fx_spark', 2, 0xff8fe4ff, 1.2], schemer: ['fx_leaf', 0, 0xff2f7be8, 1.2], winter: ['fx_flake', 0, WHITE, 1.5], nacht: ['fx_star', 2, 0xffffd9b0, 0.8], gewoon: ['fx_spark', 2, WHITE, 0.8] }[n]; if (!P) continue;
      if (window.Sound && Sound.fx) Sound.fx('age_' + n, 0, 1); if (n === 'nacht') flash = -0.4;
      const m = 110 * P[3]; for (let i = 0; i < m; i++) part({ n: Spr[P[0]] ? P[0] : 'fx_spark', m: P[1], c: P[2], x: v.x + rr(-hw, hw), y: v.y + rr(-hh, hh) + hh * 0.3, z: rr(0.2, 0.9) * hh, vx: rr(20, 90) / v.s, vz: -rr(8, 46) / v.s, g: 0, d: rr(2.4, 5), s: Z * rr(0.7, 1.5), px: v.s, vr: rr(-2, 2), t: -rr(0, 2.2), a: 0.95 }); continue;
    }
    const seen = Math.abs(x - v.x) < hw && Math.abs(y - v.y) < hh; if (window.Sound && seen && Sound.fx) sndFx(k, x, y);
    if (k === 'quake') { shake = 1; continue; } if (k === 'bolt') { flash = seen ? 0.5 : 0.15; part({ n: 'fx_bolt_' + ((Math.random() * 3) | 0), x, y, m: 2, d: 0.28, fade: 1, s: 0.9, light: [1.6, 9] }); for (let i = 0; i < 10; i++) part({ x, y, vx: rr(-3, 3), vy: rr(-1.5, 1.5), vz: rr(2, 5), g: 9, d: rr(0.3, 0.8), s: rr(0.5, 1), c: 0xff9ee8ff }); continue; }
    if (k === 'meteor') { part({ n: 'fx_meteor', x, y, vx: -7, vz: -11, x0: 1, m: 2, d: 1.3 / Math.max(1, App.speed), s: 1.1, z: 14, fade: 0, fall: 1, light: [1.4, 7] }); continue; }
    if (k === 'boom') { shake = 1.2; flash = seen ? 0.7 : 0.2; for (let i = 0; i < 46; i++) { const q = rr(0, 6.28), w = rr(1, 7); part({ x, y, vx: Math.cos(q) * w, vy: Math.sin(q) * w * 0.6, vz: rr(2, 9), g: 9, d: rr(0.6, 1.8), s: rr(0.8, 2.4), c: Math.random() < 0.5 ? 0xff3a8cff : 0xff2a2f3a }); } for (let i = 0; i < 16; i++) part({ n: 'fx_smoke_' + (i % 3), m: 0, x: x + rr(-2, 2), y: y + rr(-1, 1), vz: rr(0.6, 2), vx: rr(-0.6, 0.6), d: rr(1.5, 3.4), s: rr(1, 2), s1: rr(2.5, 4), a: 0.7 }); continue; }
    if (k === 'bless' || k === 'hero') { const R = a || 4; for (let i = 0; i < 26; i++) { const q = rr(0, 6.28), w = Math.sqrt(Math.random()) * R; part({ n: i % 4 ? 'fx_spark' : 'fx_star', m: 2, x: x + Math.cos(q) * w, y: y + Math.sin(q) * w * 0.75, z: rr(0, 0.6), vz: rr(0.5, 1.5), d: rr(0.9, 2), s: rr(0.6, 1.1), t: -rr(0, 0.5) }); } part({ n: 'fx_glow', m: 2, x, y, z: 0.4, d: 1.5, s: R * 0.5, s1: R * 0.72, a: 0.5, c: 0xff9fe9ff, light: [1.1, R + 3] }); continue; }
    if (k === 'plague') { for (let i = 0; i < 22; i++) { const q = rr(0, 6.28), w = Math.sqrt(Math.random()) * (a || 4); part({ n: 'fx_smoke_' + (i % 3), m: 0, c: 0xff66b27a, x: x + Math.cos(q) * w, y: y + Math.sin(q) * w * 0.75, vz: rr(0.1, 0.5), d: rr(1, 2.4), s: rr(0.5, 1), s1: rr(1, 1.7), a: 0.6 }); } continue; }
    if (k === 'volcano') { shake = 1.6; flash = seen ? 0.35 : 0.1; continue; }
    if (k === 'lavaball') { part({ n: Spr.fx_lavaball_0 ? 'fx_lavaball_' + ((Math.random() * 2) | 0) : 'fx_flame_0', m: 2, x, y, z: 4, vx: (a - x) / 1.1, vy: (b - y) / 1.1, vz: 5.4, g: 16.5, d: 1.1, fade: 0, s: 1.1, vr: 4, light: [0.7, 3] }); continue; }
    if (k === 'boomje') { for (let i = 0; i < 12; i++) part({ x, y, vx: rr(-2.5, 2.5), vy: rr(-1, 1), vz: rr(1.5, 5), g: 9, d: rr(0.4, 1), s: rr(0.6, 1.5), c: Math.random() < 0.5 ? 0xff2f86ff : 0xff333a48 }); part({ n: 'fx_smoke_1', m: 0, c: 0xff777777, x, y, vz: 0.8, d: 1.6, s: 0.8, s1: 2.2, a: 0.6, light: [0.8, 3.5] }); continue; }
    if (k === 'gold') { for (let i = 0; i < 40; i++) part({ n: 'fx_coin', m: 0, x: x + rr(-3.5, 3.5), y: y + rr(-2.4, 2.4), z: rr(5, 10), vz: -rr(3, 5), g: 2, d: rr(1.2, 2.4), s: 0.9, vr: rr(-5, 5), t: -rr(0, 1.2), fade: 0 }); continue; }
    if (k === 'steam') { part({ n: 'fx_smoke_' + ((Math.random() * 3) | 0), m: 0, x, y, vz: 1.4, vx: rr(-0.3, 0.3), d: 1.8, s: 0.9, s1: 2.4, a: 0.7 }); continue; }
    if (k === 'eclipse' || k === 'wave') continue;
    if (!seen || !near1) continue; const fast = App.speed > 10 && !App.paused; if (fast && Math.random() < 0.7) continue;
    switch (k) {
      case 'fall': for (let i = 0; i < 9; i++) part({ n: 'fx_leaf', m: 0, x: x + rr(-0.7, 0.7), y: y + rr(-0.2, 0.2), z: rr(0.4, 1.7), vx: rr(-0.5, 0.5), vz: rr(-0.4, 0.3), g: 0.8, d: rr(0.7, 1.4), vr: rr(-3, 3), s: 0.9 }); break;
      case 'chip': case 'dust': for (let i = 0; i < (k === 'chip' ? 4 : 8); i++) part({ x: x + rr(-0.3, 0.3), y, z: 0.3, vx: rr(-1.2, 1.2), vz: rr(0.8, 2.2), g: 6, d: rr(0.3, 0.6), s: rr(0.35, 0.7), c: k === 'chip' ? 0xff5f8fc4 : 0xff8f9aa3 }); break;
      case 'splash': for (let i = 0; i < 6; i++) part({ n: 'fx_drop', m: 0, x, y, vx: rr(-0.9, 0.9), vz: rr(1, 2.4), g: 6, d: rr(0.3, 0.6), s: 0.7 }); break;
      case 'heart': case 'love': for (let i = 0; i < (k === 'love' ? 5 : 2); i++) part({ n: 'fx_heart', m: 2, x: x + rr(-0.4, 0.4), y, z: 0.9, vz: rr(0.4, 0.9), vx: rr(-0.15, 0.15), d: rr(1, 1.8), s: rr(0.7, 1), t: -i * 0.12 }); break;
      case 'holy': { const f = S.fById.get(a); for (let i = 0; i < 4; i++) part({ n: 'fx_star', m: 2, x: x + rr(-0.4, 0.4), y, z: 0.8, vz: rr(0.3, 0.8), d: rr(0.8, 1.4), s: 0.7, c: f ? col(f.color) : WHITE }); break; }
      case 'coin': for (let i = 0; i < 3; i++) part({ n: 'fx_coin', m: 0, x, y, z: 0.8, vx: rr(-0.5, 0.5), vz: rr(1, 1.8), g: 3, d: 0.9, s: 0.8 }); break;
      case 'arrow': { const d = Math.max(0.12, dist(x, y, a, b) / 14); part({ n: 'fx_arrow', m: 0, x, y, z: 0.45, vx: (a - x) / d, vy: (b - y) / d, r: Math.atan2(b - y, a - x), d, fade: 0, s: 0.9 }); break; }
      case 'hit': for (let i = 0; i < 3; i++) part({ n: 'fx_spark', m: 2, x, y, z: 0.45, vx: rr(-1.5, 1.5), vz: rr(0, 1.5), g: 3, d: 0.22, s: 0.7 }); break;
      case 'slain': part({ n: 'fx_smoke_0', m: 0, x, y, z: 0.2, vz: 0.3, d: 0.8, s: 0.5, s1: 1, a: 0.6 }); break;
      case 'soul': part({ n: 'fx_star', m: 2, x, y, z: 0.5, vz: 0.7, d: 1.6, s: 0.8, a: 0.8 }); break;
      case 'spawn': for (let i = 0; i < 6; i++) part({ n: 'fx_spark', m: 2, x: x + rr(-0.3, 0.3), y: y + rr(-0.1, 0.1), z: rr(0, 0.9), vz: rr(0.2, 0.8), d: rr(0.4, 0.9), s: 0.8 }); break;
      case 'done': for (let i = 0; i < 14; i++) part({ n: 'fx_star', m: 2, x: x + rr(-1, 1), y: y + rr(-0.4, 0.4), z: rr(0.3, 1.6), vz: rr(0.4, 1.2), d: rr(0.7, 1.5), s: 0.8 }); break;
      case 'clear': for (let i = 0; i < 6; i++) part({ x: x + rr(-(a || 1), a || 1), y: y + rr(-(a || 1), a || 1) * 0.7, z: 0.2, vx: rr(-0.6, 0.6), vz: rr(0.5, 1.6), g: 4, d: rr(0.4, 0.8), s: rr(0.4, 0.9), c: 0xff8f9fb0 }); break;
      case 'pick': case 'drop': for (let i = 0; i < 6; i++) part({ n: 'fx_spark', m: 2, x: x + rr(-0.4, 0.4), y, z: rr(0, 0.6), vz: k === 'pick' ? 1 : -0.4, d: 0.5, s: 0.8 }); break;
      case 'leaf': for (let i = 0; i < 3; i++) part({ n: 'fx_leaf', m: 0, x, y, z: 0.6, vx: rr(-3, 3), vz: rr(1, 4), vr: 5, d: 0.9, s: 0.9 }); break;
      case 'flame': for (let i = 0; i < 5; i++) part({ n: 'fx_flame_' + ((Math.random() * 4) | 0), m: 2, x, y, z: 0.6, vx: (a - x) * 1.6 + rr(-0.6, 0.6), vy: (b - y) * 1.2, vz: -0.6, d: 0.55, t: -i * 0.04, s: 0.8, s1: 1.5 }); break;
    }
  }
  FXQ.length = 0;
}
function sndFx(k, x, y) { const d = clamp(dist(x, y, View.x, View.y) / (View.h / View.s), 0, 1); if (View.s < 7 && !['bolt', 'boom', 'quake', 'meteor', 'bless', 'hero', 'plague', 'volcano', 'wave', 'eclipse', 'gold', 'nuke', 'nukefall', 'blackhole', 'sinkhole', 'crumble', 'sandstorm', 'locusts', 'laser', 'crater', 'freeze'].includes(k)) return; Sound.fx(k, d, clamp(View.s / 30, 0.15, 1)); }
function fxDraw(B, L, dt) {
  for (let i = Fx.length - 1; i >= 0; i--) {
    const p = Fx[i]; p.t += dt; if (p.t < 0) continue; if (p.t >= p.d) { Fx[i] = Fx[Fx.length - 1]; Fx.pop(); continue; } const k = p.t / p.d; let x, y, z; if (p.fall) { z = 13 * (1 - k); x = p.x + 8 * (1 - k); y = p.y; } else { p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= p.g * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.3; p.vx *= 0.6; } p.r += p.vr * dt; x = p.x; y = p.y; z = p.z; }
    const s = Spr[p.n]; if (!s) continue; let a = p.a * (p.fade ? Math.min(1, (1 - k) * 2.2) : 1); if (p.glow) { a *= Math.min(1, k * 5) * (0.55 + 0.45 * Math.sin(p.t * 5)); if (L.length < 1200) L.push(x, y - z, 1.1, 0, 0.75, 1, 0.4, 0.16 * a); } B.add(s, x, y, z, (p.s1 === null ? p.s : lerp(p.s, p.s1, k)) * (p.px ? Math.min(1, p.px / View.s) : 1), p.r, p.m, 0, 0, (a * 255) | 0, p.c, 0, 0, 0, 0, BIAS0); if (p.light) L.push(x, y - z * 0.5, p.light[1], 0, 1, 0.86, 0.66, p.light[0] * (1 - k * 0.6));
  }
}
