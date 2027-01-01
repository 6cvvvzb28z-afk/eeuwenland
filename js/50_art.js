'use strict';
/* Eeuwenland – art part 1: pixel toolkit, colours, trees, rocks, mountains, ground textures, atlas packer.
   Everything is drawn by code into typed arrays; no files, no DOM. Light always comes from the upper left.
   A colour is one packed number (little-endian RGBA). 32 art pixels = 1 tile. */

/* ------------------------------------------------------------------ small tools */
function artRng(seed) { let s = (seed | 0) || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pxRGB = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
/* the same waves as Noise in 00_core.js, written out flat: the mountains ask for them a hundred thousand times */
const ART_GX = [1, 1, -1, -1, 1.414, -1.414, 0, 0], ART_GY = [1, -1, 1, -1, 0, 0, 1.414, -1.414];
class ArtNoise {
  constructor(seed) { this.p = new Noise(seed).p; }
  at(x, y) {
    const p = this.p, xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, X = xi & 255, Y = yi & 255, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), P = p[X] + Y, Q = p[X + 1] + Y, h0 = p[P] & 7, h1 = p[Q] & 7, h2 = p[P + 1] & 7, h3 = p[Q + 1] & 7;
    const A = ART_GX[h0] * a + ART_GY[h0] * b, B = ART_GX[h1] * (a - 1) + ART_GY[h1] * b, C = ART_GX[h2] * a + ART_GY[h2] * (b - 1), D = ART_GX[h3] * (a - 1) + ART_GY[h3] * (b - 1), E = A + (B - A) * u; return E + (C + (D - C) * u - E) * v;
  }
  fbm(x, y, o = 4, gain = 0.5, lac = 2) { let a = 1, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * this.at(x, y); n += a; a *= gain; x = x * lac + 17.3; y = y * lac + 9.1; } return s / n; }
}
const PX_HEXES = new Map();
const pxHex = s => { let c = PX_HEXES.get(s); if (c === undefined) { const v = parseInt(s.slice(1), 16); c = pxRGB(v >> 16, v >> 8 & 255, v & 255); PX_HEXES.set(s, c); } return c; };
const pxMix = (a, b, t) => pxRGB((a & 255) + ((b & 255) - (a & 255)) * t + 0.5 | 0, (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * t + 0.5 | 0, (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * t + 0.5 | 0);
const pxAlpha = (c, a) => ((c & 0xffffff) | (a << 24)) >>> 0;
const ART_RAMPS = new Map();
const artRamp = s => { let r = ART_RAMPS.get(s); if (!r) ART_RAMPS.set(s, r = Uint32Array.from(s.split(' ').map(pxHex))); return r; };
const PX_INK = pxHex('#2a1c30'), PX_SHADE = pxHex('#2b2145');

/* ------------------------------------------------------------------ canvas */
const PX_POOL = new Map();
class PxCanvas {
  constructor(w, h) { w = Math.ceil(w); h = Math.ceil(h); this.w = w; this.h = h; const p = PX_POOL.get(w * h);   /* whole pixels only: a broken size would never be cropped */ this.d = p && p.length ? p.pop() : new Uint32Array(w * h); }
  /* hand the pixels back for the next picture (all zero again) */
  free() { const n = this.d.length; if (n < 4000) return; this.d.fill(0); let p = PX_POOL.get(n); if (!p) PX_POOL.set(n, p = []); p.push(this.d); this.d = null; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]; }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  rect(x, y, w, h, c) { for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.d[j * this.w + i] = c; return this; }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0, o = (t - 1) >> 1;
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * (n ? i / n : 0)), y = Math.round(y0 + (y1 - y0) * (n ? i / n : 0)); if (t === 1) this.set(x, y, c); else this.rect(x - o, y - o, t, t, c); } return this;
  }
  /* c may be a colour or a function (x,y) -> colour (0 = leave as it is) */
  poly(p, c) {
    let a = 1e9, b = -1e9; for (const q of p) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); }
    const f = typeof c === 'function', n = p.length, xs = [];
    for (let y = Math.max(0, Math.floor(a)); y <= Math.min(this.h - 1, Math.ceil(b)); y++) {
      const Y = y + 0.5; xs.length = 0;
      for (let i = 0; i < n; i++) { const P = p[i], Q = p[(i + 1) % n]; if ((P[1] <= Y) !== (Q[1] <= Y)) xs.push(P[0] + (Y - P[1]) / (Q[1] - P[1]) * (Q[0] - P[0])); }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x <= Math.min(this.w - 1, Math.ceil(xs[k + 1] - 0.5) - 1); x++) { const v = f ? c(x, y) : c; if (v) this.d[y * this.w + x] = v; }
    } return this;
  }
  ell(cx, cy, rx, ry, c) {
    const f = typeof c === 'function';
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(this.h - 1, Math.ceil(cy + ry)); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(this.w - 1, Math.ceil(cx + rx)); x++) {
      const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry; if (u * u + v * v > 1) continue; const q = f ? c(x, y, u, v) : c; if (q) this.d[y * this.w + x] = q;
    } return this;
  }
  /* copy another canvas on top (or only behind what is already there) */
  blit(s, X, Y, flip, under) {
    for (let y = 0; y < s.h; y++) { const ty = y + Y; if (ty < 0 || ty >= this.h) continue; for (let x = 0; x < s.w; x++) { const c = s.d[y * s.w + x]; if (!c) continue; const tx = X + (flip ? s.w - 1 - x : x); if (tx < 0 || tx >= this.w) continue; const i = ty * this.w + tx; if (under && this.d[i] >>> 24 === 255) continue; this.d[i] = c; } } return this;
  }
  /* pixel map: array of strings, pal = {char: colour}; '.' and ' ' are empty */
  map(rows, pal, X = 0, Y = 0, flip) { for (let y = 0; y < rows.length; y++) { const r = rows[y]; for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c) this.set(X + (flip ? r.length - 1 - x : x), Y + y, c); } } return this; }
  each(f) { for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i++) { const c = this.d[i]; if (c) { const q = f(c, x, y); if (q !== undefined) this.d[i] = q; } } return this; }
  /* dark rim just outside the shape, in a dark version of the colour it touches; softer on the lit side */
  outline(k = 0.62, lit = 0.42, tint = PX_INK) {
    const { w, h, d } = this, o = [], S = 4278190080;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      if (d[i] >= S) continue; const up = y ? d[i - w] : 0, lf = x ? d[i - 1] : 0, dn = y < h - 1 ? d[i + w] : 0, rt = x < w - 1 ? d[i + 1] : 0; if (!up && !lf && !dn && !rt) continue;
      if (up >= S) o.push(i, pxMix(up, tint, k)); else if (lf >= S) o.push(i, pxMix(lf, tint, k)); else if (dn >= S) o.push(i, pxMix(dn, tint, lit)); else if (rt >= S) o.push(i, pxMix(rt, tint, lit));
    }
    for (let i = 0; i < o.length; i += 2) d[o[i]] = o[i + 1]; return this;
  }
  /* flat cast shadow on the ground, only where nothing is drawn yet */
  shadow(cx, cy, rx, ry, a = 84) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, q = u * u + v * v; if (q <= 1 && !this.get(x, y)) this.set(x, y, pxAlpha(PX_SHADE, q < 0.62 ? a : a >> 1)); } return this; }
}

/* ------------------------------------------------------------------ atlas packer: a grid of 4 px, 2 px or more between the pictures */
/* bounding box of everything drawn on one or two canvases, and a compact copy */
function artBounds(src) {
  let x0 = src[0].w, y0 = src[0].h, x1 = -1, y1 = -1; for (const b of src) { const { w, h, d } = b; let t = 0, u = h - 1; const full = y => { for (let i = y * w, e = i + w; i < e; i++) if (d[i] > 16777215) return true; return false; }; while (t < h && !full(t)) t++; if (t === h) continue; while (!full(u)) u--; if (t < y0) y0 = t; if (u > y1) y1 = u; for (let y = t; y <= u; y++) { const r = y * w; for (let x = 0; x < x0; x++) if (d[r + x] > 16777215) { x0 = x; break; } for (let x = w - 1; x > x1; x--) if (d[r + x] > 16777215) { x1 = x; break; } } }
  return x1 < 0 ? [0, 0, 2, 2] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
function artCrop(cv, x0, y0, w, h) { const o = new Uint32Array(w * h), d = cv.d, W = cv.w; for (let y = 0; y < h; y++) o.set(d.subarray((y + y0) * W + x0, (y + y0) * W + x0 + w), y * w); return o; }
/* Puts all pictures in one texture of width W, the tallest first, each in the highest free corner where it fits. The height follows
   from what there is to put in (the game adds pictures of its own), so it can never be too full and is never higher than needed.
   Every picture starts on a multiple of 4 px and has at least 2 px of nothing beside it: tried out (4, 3 and 2), at a quarter of the
   size 2 px leak into 0.2 % of the spots and at an eighth into 2 %, which nobody sees, and it saves 300 of 3700 rows. */
function artPack(list, W) {
  const R = {}, M = {}, items = list.filter(s => !s.alias), at = []; items.sort((a, b) => ((b.h + 5) >> 2) - ((a.h + 5) >> 2) || b.w - a.w);
  const inn = (a, c) => a[0] >= c[0] && a[1] >= c[1] && a[0] + a[2] <= c[0] + c[2] && a[1] + a[3] <= c[1] + c[3]; let free = [[1, 1, (W >> 2) - 1, 1e6]], top = 0;   // free rectangles, in cells of 4 px; they may overlap
  for (const it of items) {
    const w = (it.w + 5) >> 2, h = (it.h + 5) >> 2; let bi = -1, s1 = 1e9, s2 = 1e9; for (let i = 0; i < free.length; i++) { const f = free[i]; if (w > f[2] || h > f[3]) continue; const a = f[1] + h, c = Math.min(f[2] - w, f[3] - h); if (a < s1 || a === s1 && c < s2) { s1 = a; s2 = c; bi = i; } }
    if (bi < 0) throw new Error('picture is wider than the atlas: ' + it.name); const X = free[bi][0], Y = free[bi][1], x1 = X + w, y1 = Y + h, keep = [], N = []; at.push(X * 4, Y * 4); if (y1 > top) top = y1;
    for (const f of free) { const fx = f[0] + f[2], fy = f[1] + f[3]; if (X >= fx || x1 <= f[0] || Y >= fy || y1 <= f[1]) { keep.push(f); continue; } if (X > f[0]) N.push([f[0], f[1], X - f[0], f[3]]); if (x1 < fx) N.push([x1, f[1], fx - x1, f[3]]); if (Y > f[1]) N.push([f[0], f[1], f[2], Y - f[1]]); if (y1 < fy) N.push([f[0], y1, f[2], fy - y1]); }
    free = keep.concat(N.filter((a, i) => !keep.some(c => inn(a, c)) && !N.some((c, k) => k !== i && inn(a, c) && (!inn(c, a) || k < i))));
  }
  const used = top * 4, H = Math.ceil(used / 32) * 32, px = new Uint8Array(W * H * 4), d = new Uint32Array(px.buffer);
  items.forEach((it, k) => { const X = at[k * 2], Y = at[k * 2 + 1]; for (let y = 0; y < it.h; y++) d.set(it.d.subarray(y * it.w, (y + 1) * it.w), (Y + y) * W + X); R[it.name] = [X, Y, it.w, it.h, it.ax, it.ay]; if (it.meta) M[it.name] = it.meta; });
  for (const s of list) if (s.alias) { R[s.name] = R[s.alias]; if (M[s.alias]) M[s.name] = M[s.alias]; }
  return { W, H, px, R, M, used };
}

/* ------------------------------------------------------------------ the atlas
   buildAtlas() does it all at once. buildAtlasSteps() is a generator that does the same in about 25 short steps and
   yields how far it is (0..1), so a loading screen stays alive: for (const p of it) ... ; the return value is the atlas. */
function* buildAtlasSteps() {
  const list = [], have = new Set();
  const add = (name, cv, ax, ay, meta, lit) => {   // lit = optional canvas with only the window light
    if (have.has(name)) throw new Error('twice: ' + name); have.add(name); if (cv.roof) artRoofAlpha(cv); const [x0, y0, w, h] = artBounds([cv]); let m = null; if (meta) { m = {}; for (const k in meta) m[k] = Array.isArray(meta[k][0]) ? meta[k].map(q => [q[0] - x0, q[1] - y0, ...q.slice(2)]) : [meta[k][0] - x0, meta[k][1] - y0]; }
    list.push({ name, d: artCrop(cv, x0, y0, w, h), w, h, ax: ax - x0, ay: ay - y0, meta: m }); if (lit) { const [X, Y, u, v] = artBounds([lit]); have.add(name + '_w'); list.push({ name: name + '_w', d: artCrop(lit, X, Y, u, v), w: u, h: v, ax: ax - X, ay: ay - Y }); lit.free(); } cv.free();   // the light has its own, smaller box
  };
  add.alias = (name, of) => { have.add(name); list.push({ name, alias: of }); };
  const jobs = [...artNature(add), ...artBuildings(add), ...artBeings(add)]; for (let i = 0; i < jobs.length; i++) { jobs[i](); yield (i + 1) / (jobs.length + 1); }
  PX_POOL.clear(); return artPack(list, 2048);
}
function buildAtlas() { const it = buildAtlasSteps(); for (;;) { const r = it.next(); if (r.done) return r.value; } }
/* The finished pictures in a form that can be kept on the phone (IndexedDB takes it as it is), so that only the first
   start has to draw: put(artFreeze(atlas, ground)) and later artThaw(kept) -> { atlas, ground }, or null when the art has
   changed since. ART_VERSION is a fingerprint of the three art files; node test/art_version.js writes it. */
const ART_VERSION = '251dc6d941';
const artFreeze = (at, ground) => ({ v: ART_VERSION, W: at.W, H: at.H, used: at.used, px: at.px.slice(0, at.W * at.used * 4), R: at.R, M: at.M, ground });
function artThaw(o) { if (!o || o.v !== ART_VERSION || !o.px || !o.ground) return null; const px = new Uint8Array(o.W * o.H * 4); px.set(o.px); return { atlas: { W: o.W, H: o.H, px, R: o.R, M: o.M, used: o.used }, ground: o.ground }; }

/* ------------------------------------------------------------------ leaf cells
   A field cuts the plane in small leaf-like cells. Tone is decided per cell, not per pixel,
   so light and shade break along little leaf shapes, the way one places clusters by hand. */
const ART_FIELD = new Map();
function artField(sx, sy, jit = 0.42, seed = 1, skew = 0, rep = 1) {   // rep 3: the pattern repeats every 32 px, for seamless tiles
  const key = [sx, sy, jit, seed, skew, rep].join(); let f = ART_FIELD.get(key); if (f) return f;
  const nx = Math.max(4, Math.round(96 / sx / rep)) * rep, ny = Math.max(4, Math.round(96 / sy / rep) & ~1) * rep, W = 96, gx = W / nx, gy = W / ny, r = artRng(seed * 7919 + 13), px = new Float32Array(nx * ny), py = new Float32Array(nx * ny), pr = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, bi = i % (nx / rep), bj = j % (ny / rep); if (bi < i || bj < j) { const q = bj * nx + bi; px[k] = px[q] + (i - bi) * gx; py[k] = py[q] + (j - bj) * gy; pr[k] = pr[q]; continue; } px[k] = (i + 0.5 + (j & 1) * 0.5 + (r() - 0.5) * 2 * jit) * gx; py[k] = (j + 0.5 + (r() - 0.5) * 2 * jit) * gy; pr[k] = r(); }
  const dx = new Float32Array(W * W), dy = new Float32Array(W * W), rr = new Float32Array(W * W), id = new Uint16Array(W * W);
  /* points once more with a wrapped border around them, so the inner loop needs no modulo */
  const Nx = nx + 4, Ny = ny + 2, qx = new Float32Array(Nx * Ny), qy = new Float32Array(Nx * Ny), qk = new Uint16Array(Nx * Ny), ix = 1 / gx, iy = 1 / gy;
  for (let j = 0; j < Ny; j++) for (let i = 0; i < Nx; i++) { const J = j - 1, I = i - 2, k = ((J + ny) % ny) * nx + (I + nx) % nx, q = j * Nx + i; qk[q] = k; qx[q] = px[k] + Math.floor(I / nx) * W; qy[q] = py[k] + Math.floor(J / ny) * W; }
  for (let y = 0; y < W; y++) { const Y = y + 0.5, cj = (Y * iy) | 0; for (let x = 0; x < W; x++) {
    const X = x + 0.5, ci = (X * ix) | 0; let b = 1e9, bk = 0;
    for (let j = cj; j < cj + 3; j++) for (let q = j * Nx + ci, e = q + 4; q < e; q++) { const oy = qy[q] - Y, u = (qx[q] - X + oy * skew) * ix, v = oy * iy, d = u * u + v * v; if (d < b) { b = d; bk = q; } }
    const q = y * W + x; dx[q] = qx[bk] - X; dy[q] = qy[bk] - Y; rr[q] = pr[qk[bk]]; id[q] = qk[bk];
  } }
  f = { W, dx, dy, rr, id }; ART_FIELD.set(key, f); return f;
}

/* crown of overlapping leaf clumps. blobs = [[x,y,rx,ry,(tone shift),(ramp no.)]], later ones lie in front */
const ART_FOLI = new Map();
function artFoliage(cv, blobs, ramps, o = {}) {
  const multi = Array.isArray(ramps) ? ramps : [ramps]; let M = o.key && ART_FOLI.get(o.key); if (!M) { M = artFoliageMap(cv, blobs, multi[0].length, o); if (o.key) ART_FOLI.set(o.key, M); }
  const { X0, Y0, w, h, out, rn } = M, d = cv.d, W = cv.w; for (let y = 0, k = 0; y < h; y++) for (let x = 0, i = (y + Y0) * W + X0; x < w; x++, k++, i++) { const t = out[k]; if (t >= 0) d[i] = multi[rn[k]][t]; }
  return cv;
}
function artFoliageMap(cv, blobs, nr, o) {
  const f = o.field || artField(3.4, 3), W = f.W, sd = o.seed || 0, ox = (sd * 37) % 96, oy = (sd * 53) % 96, base = o.base === undefined ? 2.35 : o.base, kb = o.kb === undefined ? 2.5 : o.kb, kw = o.kw === undefined ? 0.95 : o.kw, kr = o.kr === undefined ? 1 : o.kr, rag = o.rag === undefined ? 0.2 : o.rag;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const b of blobs) { x0 = Math.min(x0, b[0] - b[2]); x1 = Math.max(x1, b[0] + b[2]); y0 = Math.min(y0, b[1] - b[3]); y1 = Math.max(y1, b[1] + b[3]); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, X0 = Math.max(0, Math.floor(x0 - 5)), X1 = Math.min(cv.w - 1, Math.ceil(x1 + 5)), Y0 = Math.max(0, Math.floor(y0 - 5)), Y1 = Math.min(cv.h - 1, Math.ceil(y1 + 5)), w = X1 - X0 + 1, h = Y1 - Y0 + 1;
  const tn = new Int8Array(w * h).fill(-1), rn = new Uint8Array(w * h), nb = blobs.length, mw = w + 16, mk = new Uint16Array(mw * (h + 16)), mt = new Int8Array(mk.length), mr = new Uint8Array(mk.length), id = f.id;   // mk..mr: result per leaf cell, kept at the middle of the cell
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    const q = ((y + oy) % W) * W + (x + ox) % W, X = x + 0.5 + f.dx[q], Y = y + 0.5 + f.dy[q], r = f.rr[q], g = 1 + (r - 0.5) * 2 * rag, mc = (Math.floor(Y) - Y0 + 8) * mw + Math.floor(X) - X0 + 8, cid = id[q] + 1; if (mk[mc] === cid) { if (mt[mc] >= 0) { const k = (y - Y0) * w + x - X0; tn[k] = mt[mc]; rn[k] = mr[mc]; } continue; } const fresh = mk[mc] === 0; if (fresh) { mk[mc] = cid; mt[mc] = -1; } let hit = -1, u = 0, v = 0, s = 0;
    for (let i = nb - 1; i >= 0; i--) { const b = blobs[i]; u = (X - b[0]) / b[2]; v = (Y - b[1]) / b[3]; s = u * u + v * v; if (s < g) { hit = i; break; } }
    if (hit < 0) continue; const b = blobs[hit], z = Math.sqrt(Math.max(0, 1 - s));
    let t = base + kb * (-0.5 * u - 0.62 * v + 0.6 * z - 0.18) + kw * (-0.5 * (X - cx) / rx - 0.68 * (Y - cy) / ry) + (r - 0.5) * kr + (b[4] || 0);
    /* shadow that a clump in front throws on this one, just below and right of it */
    for (let i = hit + 1; i < nb; i++) { const e = blobs[i], a = (X - 2.2 - e[0]) / e[2], c = (Y - 3.2 - e[1]) / e[3]; if (a * a + c * c < 1.02) { t -= 0.95; break; } }
    const k = (y - Y0) * w + x - X0; tn[k] = clamp(Math.round(t), 0, nr - 1); rn[k] = b[5] || 0; if (fresh) { mt[mc] = tn[k]; mr[mc] = rn[k]; }
  }
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : tn[y * w + x], out = new Int8Array(tn);
  /* tidy up single stray pixels, then draw the selective rim */
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x, t = tn[k]; const a = at(x - 1, y), b = at(x + 1, y), c = at(x, y - 1), d = at(x, y + 1); if (t < 0) { if (a >= 0 && b >= 0 && c >= 0 && d >= 0) out[k] = 1; continue; } if (a < 0 && b < 0 && (c < 0 || d < 0)) { out[k] = -1; continue; } if (a !== t && b !== t && c !== t && d !== t && a >= 0 && a === b) out[k] = a; }
  tn.set(out);
  /* holes that the outside cannot reach become dark leaves (small ones, or all of them) */
  if (o.hole !== 0) { const st = [], seen = new Uint8Array(w * h); for (let x = 0; x < w; x++) st.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) st.push(y * w, y * w + w - 1); const flood = L => { const reg = []; while (L.length) { const k = L.pop(); if (seen[k] || tn[k] >= 0) continue; seen[k] = 1; reg.push(k); const x = k % w; if (x) L.push(k - 1); if (x < w - 1) L.push(k + 1); if (k >= w) L.push(k - w); if (k < w * (h - 1)) L.push(k + w); } return reg; }; flood(st); for (let k = 0; k < w * h; k++) if (tn[k] < 0 && !seen[k]) { const reg = flood([k]); if (reg.length <= (o.hole || 999)) for (const q of reg) { tn[q] = 1; out[q] = 1; } } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x, t = tn[k]; if (t < 0) continue; if (at(x + 1, y) < 0 || at(x, y + 1) < 0) out[k] = 0; else if (at(x - 1, y) < 0 || at(x, y - 1) < 0) out[k] = Math.max(1, t - 2); }
  return { X0, Y0, w, h, out, rn };
}

/* throw away loose crumbs smaller than n pixels */
function artCrumbs(cv, n = 8) { const { w, h, d } = cv, seen = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) { if (!d[k] || seen[k]) continue; const reg = [k]; seen[k] = 1; for (let i = 0; i < reg.length; i++) { const q = reg[i], x = q % w; for (const e of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w, x ? q - w - 1 : -1, x < w - 1 ? q - w + 1 : -1, x ? q + w - 1 : -1, x < w - 1 ? q + w + 1 : -1]) if (e >= 0 && e < w * h && d[e] && !seen[e]) { seen[e] = 1; reg.push(e); } } if (reg.length < n) for (const q of reg) d[q] = 0; } }

/* a limb: curve through points with a width that runs from wa to wb, lit from the left/top */
const ART_LX = new Float64Array(2048), ART_LY = new Float64Array(2048);
function artLimb(cv, p, wa, wb, ramp, o = {}) {   // o.ret: give back the points of the centre line
  const LX = ART_LX, LY = ART_LY, L0 = p.length; let N = 0;
  for (let i = 0; i + 1 < L0; i++) { const a = p[i ? i - 1 : 0], b = p[i], c = p[i + 1], d = p[i + 2 < L0 ? i + 2 : L0 - 1], bx = b[0], by = b[1], cx = c[0], cy = c[1], n = Math.max(2, Math.ceil(Math.hypot(cx - bx, cy - by) * 1.5)), e = n + (i + 2 === L0 ? 1 : 0), x1 = cx - a[0], y1 = cy - a[1], x2 = 2 * a[0] - 5 * bx + 4 * cx - d[0], y2 = 2 * a[1] - 5 * by + 4 * cy - d[1], x3 = 3 * bx - a[0] - 3 * cx + d[0], y3 = 3 * by - a[1] - 3 * cy + d[1]; for (let k = 0; k < e && N < 2048; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; LX[N] = 0.5 * (2 * bx + x1 * t + x2 * t2 + x3 * t3); LY[N++] = 0.5 * (2 * by + y1 * t + y2 * t2 + y3 * t3); } }
  const hi = o.hi === undefined ? 3 : o.hi, lo = o.lo === undefined ? 1 : o.lo, c3 = ramp[hi], c2 = ramp[(hi + lo) >> 1], c1 = ramp[lo], c0 = ramp[o.thin === undefined ? 1 : o.thin], keep = o.keep, D = cv.d, W = cv.w, H = cv.h;
  for (let i = 0; i < N; i++) {
    const x = LX[i], y = LY[i], w = wa + (wb - wa) * (N > 1 ? i / (N - 1) : 0); if (w <= 1.3) { const X = Math.floor(x), Y = Math.floor(y); if (X >= 0 && Y >= 0 && X < W && Y < H) D[Y * W + X] = c0; continue; }
    const q = i < N - 1 ? i + 1 : N - 1, v = i ? i - 1 : 0, dx = LX[q] - LX[v], dy = LY[q] - LY[v], L = Math.sqrt(dx * dx + dy * dy) || 1; let nx = -dy / L, ny = dx / L; if (nx * 0.75 + ny * 0.66 > 0) { nx = -nx; ny = -ny; }   // n points to the light
    const h = w / 2; for (let s = -h; s <= h; s += 0.5) { const e = s / h, X = Math.floor(x + nx * s), Y = Math.floor(y + ny * s); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (e < -0.35) { if (!keep || !D[j]) D[j] = c1; } else D[j] = e > 0.55 ? c3 : c2; }
  }
  if (!o.ret) return; const S = []; for (let i = 0; i < N; i++) S.push([LX[i], LY[i]]); return S;
}

/* standing trunk with root flare and bark in upright strips. returns the centre line */
function artTrunk(cv, x, yb, yt, wb, wt, ramp, o = {}) {
  const f = artField(o.bx || 2.2, o.by || 6, 0.45, 5), W = f.W, h = yb - yt, sd = o.seed || 0, lean = o.lean || 0, bend = o.bend || 0, flare = o.flare === undefined ? 0.7 : o.flare, C = [];
  for (let y = yb; y >= yt; y--) {
    const t = (yb - y) / h, c = x + lean * t + bend * Math.sin(t * Math.PI), w = wb + (wt - wb) * t + flare * wb * Math.pow(Math.max(0, 1 - t * h / 5), 2), a = c - w / 2, b = c + w / 2; C.push([c, y, w]);
    for (let X = Math.round(a); X < Math.round(b); X++) { const q = ((y + sd * 11) % W + W) % W * W + ((X + sd * 17) % W + W) % W, u = (X + 0.5 - a) / w; let T = 3.7 - u * 3.2 + (f.rr[q] - 0.5) * 1.7; if (o.shade && y - yt < o.shade) T -= 1.4; if (u < 0.16) T -= 0.5; if (y === yb) T -= 1; cv.set(X, y, ramp[clamp(Math.round(T), 0, ramp.length - 1)]); }
  }
  return C;
}

/* ------------------------------------------------------------------ stone */
const ART_ROCK = artRamp('#2f2938 #4c4552 #6c6469 #8c837f #ada498 #d0c7b4'), ART_ROCK_MOSS = artRamp('#2b3a34 #3f5840 #5a7a47 #7d9c50 #a6bf62 #cbd98a'), ART_SAND = artRamp('#4a2838 #7d4239 #ad6641 #d08f58 #e9b97e #fae0ad'), ART_IRON = artRamp('#3a1a2a #6b2a2e #a3432f #d0683b #ef9b5e #ffcf98'), ART_GOLD = artRamp('#57331f #a0641d #dba02a #f7d450 #fff3a6 #ffffff');
const PX_L = [-0.53, -0.62, 0.58];

/* chiselled stone: the common body of a set of cut planes, each plane one tone */
function artStone(cv, cx, yb, rx, ry, ramp, seed, o = {}) {
  const r = artRng(seed * 613 + 17), P = [], ns = o.sides || 7, cy = yb - ry * (o.sink === undefined ? 0.72 : o.sink), a0 = r() * 6;
  for (let i = 0; i < ns; i++) { const a = a0 + (i + (r() - 0.5) * 0.6) / ns * Math.PI * 2, e = 0.15 + r() * 0.4; P.push([Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e), 0.82 + r() * 0.2]); }
  for (let i = 0; i < (o.tops || 4); i++) { const a = a0 + 1 + i * 2.1 + r() * 0.8, e = 0.8 + r() * 0.45; P.push([Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e), 0.74 + r() * 0.16]); }
  const x0 = Math.max(0, Math.floor(cx - rx * 1.3)), x1 = Math.min(cv.w - 1, Math.ceil(cx + rx * 1.3)), y0 = Math.max(0, Math.floor(cy - ry * 1.3)), w = x1 - x0 + 1, h = yb - y0 + 1, id = new Int8Array(w * h).fill(-1), f = artField(3, 2.6, 0.45, 15), W = f.W;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + x0 + 0.5 - cx) / rx, v = (y + y0 + 0.5 - cy) / ry; let z = 9, k = -1; for (let i = 0; i < P.length; i++) { const p = P[i], q = (p[3] - p[0] * u - p[1] * v) / p[2]; if (q < z) { z = q; k = i; } } if (z > 0) id[y * w + x] = k; }
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : id[y * w + x], tn = P.map(p => { const l = p[0] * PX_L[0] + p[1] * PX_L[1] + p[2] * PX_L[2]; return Math.max(1.35, 1.1 + l * 3.6 + (r() - 0.5) * 0.4); });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = at(x, y); if (k < 0) continue; const q = ((y + seed * 13) % W) * W + (x + seed * 7) % W; let T = tn[k] + (f.rr[q] - 0.5) * 0.9; const R = at(x + 1, y), D = at(x, y + 1), U = at(x, y - 1), L = at(x - 1, y);
    if (R >= 0 && R !== k && tn[R] < tn[k] - 0.7 || D >= 0 && D !== k && tn[D] < tn[k] - 0.7) T += 0.8; if (y > h - 3) T -= 0.7;
    if (R < 0 || D < 0) T = 0; else if (U < 0 || L < 0) T = Math.min(T, 3.4) - 0.9; const c = o.moss && T > 2.6 && f.rr[q] > 1 - o.moss && P[k][1] < 0.1 ? ART_ROCK_MOSS : ramp; cv.set(x + x0, y + y0, c[clamp(Math.round(T), 0, 5)]);
  }
}
/* rounded cap (mushroom, dome). top height ry, front rim hangs rb below the centre line */
function artDome(cv, cx, cy, rx, ry, rb, ramp, o = {}) {
  const K = o.tone === undefined ? 2.6 : o.tone, sr = o.spotRamp || ramp, pw = o.pow || 2, base = o.k === undefined ? 2.5 : o.k, n = ramp.length - 1, sq = (o.squash || 0.9) * (rx / (ry + rb) * 2), sp = (o.spots || []).map(p => [p[0], p[1], 1 / (p[2] * Math.sqrt(Math.max(0.12, 1 - p[0] * p[0]))), 1 / (p[2] * sq * Math.sqrt(Math.max(0.2, 1 - p[1] * p[1] * 0.75)))]), ns = sp.length, row = new Uint8Array(ns), rb2 = new Float64Array(ns);
  const y0 = Math.max(0, Math.floor(cy - ry - 1)), y1 = Math.min(cv.h - 1, Math.floor(cy + rb + 1)), hw = new Float64Array(y1 - y0 + 8).fill(-1); for (let y = y0 - 1; y <= y1 + 4; y++) { const dy = y + 0.5 - cy, v = Math.abs(dy < 0 ? dy / ry : dy / rb); if (v <= 1) hw[y - y0 + 1] = rx * (pw === 2 ? Math.sqrt(1 - v * v) : Math.pow(1 - Math.pow(v, pw), 1 / pw)); }
  for (let y = y0; y <= y1; y++) {
    const H = hw[y - y0 + 1]; if (H < 0) continue; const V = clamp((y + 0.5 - (cy - ry)) / (ry + rb), 0, 1) * 2 - 1, up = hw[y - y0], dn = hw[y - y0 + 2], low = o.lip && y > cy ? hw[y - y0 + 3 + (o.lip > 1 ? 1 : 0)] : 1e9;
    let m = 0; for (let k = 0; k < ns; k++) { const b = (V - sp[k][1]) * sp[k][3]; if (b > -1 && b < 1) { row[m] = k; rb2[m++] = b * b; } }   // spots that this row crosses
    for (let x = Math.max(0, Math.ceil(cx - H - 0.5)), xe = Math.min(cv.w - 1, Math.floor(cx + H - 0.5)); x <= xe; x++) {
      const ax = Math.abs(x + 0.5 - cx); let c; if (ax > dn || Math.abs(x + 1.5 - cx) > H) c = ramp[0]; else if (Math.abs(x - 0.5 - cx) > H || ax > up) c = ramp[1]; else if (ax > low) c = o.lipC;
      else { const u = (x + 0.5 - cx) / rx, z = Math.sqrt(Math.max(0.02, 1 - Math.min(1, u * u * 0.9 + V * V * 0.8))); let T = K + base * (u * -0.53 + V * -0.62 + (z - 0.55) * 0.62), R = ramp; for (let k = 0; k < m; k++) { const p = sp[row[k]], a = (u - p[0]) * p[2]; if (a * a + rb2[k] < 1) { R = sr; T += 0.3; break; } } if (o.tex) T += o.tex(x, y, u, V); T = Math.round(T); c = R[T < 0 ? 0 : T > R.length - 1 ? R.length - 1 : T]; }
      cv.d[y * cv.w + x] = c;
    }
  }
}

/* ------------------------------------------------------------------ small things in the field */
function artStump(v) {
  const cv = new PxCanvas(26, 20), B = ART_BARK, x = 12, yb = 15; artTrunk(cv, x, yb, 8, v ? 9 : 10, v ? 8 : 9, B, { seed: 20 + v, flare: 0.25, by: 5 }); artRoots(cv, x, yb, 10, B, 3, 0.8);
  cv.ell(x, 7.5, v ? 4.4 : 5, 2.6, (X, Y, a, b) => { const q = Math.sqrt(a * a + b * b); return pxHex(q > 0.82 ? '#b98a58' : ((q * 3.4) | 0) & 1 ? '#d9b27a' : '#f0d39b'); }); cv.set(x, 7, pxHex('#b98a58'));
  if (v) { cv.rect(x + 1, 4, 2, 3, B[3]); cv.set(x + 2, 3, B[2]); cv.set(x + 1, 3, B[4]); for (const [a, b] of [[4, 13], [5, 12], [19, 13]]) { cv.set(a, b, pxHex('#d8564a')); cv.set(a, b + 1, pxHex('#f1e3c4')); } } else { cv.rect(18, 13, 4, 1, B[4]); cv.rect(19, 14, 4, 1, B[3]); cv.set(3, 14, B[4]); cv.set(2, 15, B[3]); }
  cv.outline(0.6, 0.35); artShade(cv, x + 2, yb + 1, 11, 3, 5 + v, 70); return [cv, x, yb];
}
function artBush(ripe, winter) {
  const cv = new PxCanvas(36, 30), R = artRamp(winter === 2 ? '#2a2f2c #434a3c #5f6547 #7f7f55 #a19b6a #c3b98a' : winter ? '#1d3338 #2c4a48 #40645a #5b8069 #7f9f80 #a9c0a0' : '#1b3a32 #2a5a38 #3f7d3b #5fa040 #8cc14e #bcdd70'), b = [[10, 19, 7, 6, -0.3], [25, 19, 7, 6, -0.6], [17, 21, 9, 5, -0.5], [12, 12, 7, 6], [23, 13, 7, 6], [17, 10, 7, 6], [18, 16, 8, 6]];
  artFoliage(cv, b, R, { field: artField(3, 2.6, 0.45, 2), seed: 31 }); const r = artRng(ripe * 7 + winter + 3);
  if (winter === 2) artTurned(cv, R, artRamp('#33262a #523d36 #75593f #967550 #b69867 #d2b98a'), 0.5, 11 + ripe);
  if (winter === 1) for (let x = 0; x < 36; x++) for (let y = 0; y < 26; y++) if (cv.get(x, y)) { const n = 2 + hash2(x >> 1, 7) * 3 | 0; for (let k = 0; k < n; k++) if (cv.get(x, y + k)) cv.set(x, y + k, ART_SNOW[x > 23 ? 2 : k === n - 1 ? 3 : 4]); break; }
  const C = winter === 2 ? artRamp(ripe ? '#4a2430 #7a3a3e #a8605a' : '#3c3a2e #5a563e #7a7452') : ripe ? artRamp('#7d1f38 #d8344a #ff8f80') : artRamp('#4a6a3a #7fa050 #b8cf74'); const P = [[8, 12], [13, 9], [19, 8], [25, 11], [28, 17], [22, 17], [16, 15], [10, 18], [15, 21], [20, 22], [26, 21], [12, 14], [21, 13]];
  for (let i = 0; i < (ripe ? 13 : 5); i++) { const [x, y] = P[ripe ? i : i * 2 + 1]; cv.set(x, y, C[1]); cv.set(x + 1, y, C[1]); cv.set(x, y + 1, C[1]); cv.set(x + 1, y + 1, C[0]); cv.set(x, y, C[2]); }
  artShade(cv, 20, 24, 14, 3.4, 6, 78); return [cv, 17, 25];
}
function artMush(v) {
  const cv = new PxCanvas(32, 34), S = artRamp('#6b5a62 #a08c84 #cfbda4 #eddfc3 #fbf4df #ffffff'), red = artRamp('#4f1730 #8c2235 #c93a37 #ea5f45 #fb9068 #ffc39a'), br = artRamp('#3c2230 #6b3d36 #9a603f #c48a53 #e5b679 #f8dba6'), yb = 28;
  const stem = (x, y0, y1, w) => { for (let y = y0; y <= y1; y++) { const t = (y - y0) / (y1 - y0), W = w * (0.82 + 0.32 * t); for (let X = Math.round(x - W / 2); X < Math.round(x + W / 2); X++) { const u = (X + 0.5 - x) / W + 0.5; cv.set(X, y, S[clamp(Math.round(4.6 - u * 3.4 - (y - y0 < 3 ? 1.6 : 0)), 0, 5)]); } } };
  if (v === 0) { stem(12, 14, yb, 7); artDome(cv, 12, 13, 11, 10, 4, red, { spots: [[-0.35, -0.35, 0.22], [0.25, -0.55, 0.2], [0.5, 0.15, 0.2], [-0.1, 0.25, 0.22], [-0.72, 0.3, 0.17]], spotRamp: artRamp('#b08a94 #cdb4b0 #efe0d2 #fff8ec #ffffff #ffffff') }); stem(25, 22, yb, 4); artDome(cv, 25, 21, 5.4, 4.6, 2.2, red, { spots: [[-0.2, -0.2, 0.3], [0.55, 0.2, 0.25]], spotRamp: artRamp('#b08a94 #cdb4b0 #efe0d2 #fff8ec #ffffff #ffffff') }); }
  else { stem(19, 13, yb, 8); artDome(cv, 19, 13, 11, 8, 4, br, { pow: 2.3 }); stem(6, 20, yb, 4.4); artDome(cv, 6.5, 20, 6, 5, 2.4, br); cv.set(14, 9, br[5]); cv.set(15, 9, br[5]); cv.set(14, 10, br[5]); }
  cv.outline(0.62, 0.42); artShade(cv, 18, yb, 13, 3.2, 8 + v, 76); return [cv, 15, yb];
}
function artOre(kind, v) {
  const cv = new PxCanvas(38, 30), yb = 25, sd = 40 + v * 3 + kind * 9;
  if (v === 0) { artStone(cv, 26, yb - 1, 7, 8, ART_ROCK, sd + 1); artStone(cv, 15, yb, 12, 14, ART_ROCK, sd + 2, { sides: 8 }); } else { artStone(cv, 10, yb - 1, 8, 10, ART_ROCK, sd + 4); artStone(cv, 22, yb, 11, 15, ART_ROCK, sd + 5, { sides: 8 }); artStone(cv, 32, yb + 1, 4, 4, ART_ROCK, sd + 6); }
  if (kind < 0) return cv; const R = kind ? ART_GOLD : ART_IRON, P = v === 0 ? [[10, 13, 3.4], [17, 9, 2.6], [18, 18, 3.6], [8, 20, 2.4], [26, 18, 2.6]] : [[17, 11, 2.8], [24, 14, 3.6], [19, 20, 3], [28, 21, 2.4], [9, 18, 2.8]];
  for (const [x, y, q] of P) artStone(cv, x, y + q * 0.8, q, q * 0.9, R, sd + x, { sides: 5, tops: 3 });
  if (kind) for (const [x, y] of v === 0 ? [[9, 11], [19, 16]] : [[25, 12], [17, 9]]) { cv.set(x, y, ART_GOLD[5]); cv.set(x - 1, y, ART_GOLD[4]); cv.set(x + 1, y, ART_GOLD[4]); cv.set(x, y - 1, ART_GOLD[4]); cv.set(x, y + 1, ART_GOLD[4]); }
  else { const r = artRng(sd); for (let i = 0; i < 9; i++) { const x = 6 + r() * 26 | 0, y = yb - r() * 6 | 0; if (cv.get(x, y)) { cv.set(x, y, ART_IRON[2]); if (r() < 0.6) cv.set(x, y - 1, ART_IRON[3]); } } }
  artShade(cv, 21, yb, 17, 3.6, 10 + v, 80); return [cv, 18, yb];
}
function artBoulder(v) { const cv = new PxCanvas(38, 32), yb = 26; if (v === 0) { artStone(cv, 17, yb, 13, 13, ART_ROCK, 3, { sides: 8, moss: 0.35 }); artStone(cv, 30, yb + 1, 4.4, 4, ART_ROCK, 5); } else if (v === 1) { artStone(cv, 25, yb - 2, 9, 10, ART_ROCK, 21, { moss: 0.2 }); artStone(cv, 12, yb, 10, 9, ART_ROCK, 13); artStone(cv, 21, yb + 2, 4, 3.6, ART_ROCK, 9); } else { artStone(cv, 19, yb, 11, 17, ART_ROCK, 31, { sides: 6, moss: 0.25 }); artStone(cv, 7, yb + 1, 5.4, 5, ART_ROCK, 14); artStone(cv, 31, yb, 3.6, 3, ART_ROCK, 16); } artShade(cv, 21, yb, 17, 3.6, 13 + v, 80); return [cv, 18, yb]; }
function artReed(v, dead) {
  if (dead) return artDeadReed(v);
  const cv = new PxCanvas(30, 34), R = artRamp('#2f4a34 #4c6d3c #759a47 #a3bf58 #cfdc84'), T = artRamp('#4a2a2c #7a4a34 #a8703f'), r = artRng(v * 5 + 77), yb = 29, n = 11;
  for (let i = 0; i < n; i++) { const x = 5 + i * 1.9 + r() * 1.2, h = 14 + r() * 11 - Math.abs(i - n / 2) * 0.8, l = (i / (n - 1) - 0.5) * 7 + (r() - 0.5) * 3, c = 1 + (r() * 3 | 0); for (let k = 0; k <= h; k++) { const t = k / h, X = Math.floor(x + l * t * t); cv.set(X, yb - k, R[clamp(c + (t > 0.6 ? 1 : 0) - (i > 7 ? 1 : 0) - (k < 3 ? 1 : 0), 0, 4)]); } if (i % 3 === (v ? 0 : 1)) { const X = Math.floor(x + l), Y = yb - Math.round(h); cv.rect(X, Y - 5, 2, 6, T[1]); cv.rect(X, Y - 5, 1, 5, T[2]); cv.set(X + 1, Y, T[0]); cv.set(X, Y - 6, R[2]); } }
  cv.outline(0.5, 0.2); for (let i = 0; i < 5; i++) { const x = 3 + i * 5 + (r() * 3 | 0), w = 3 + (r() * 3 | 0); for (let k = 0; k < w; k++) if (!cv.get(x + k, yb + 1 + (i & 1))) cv.set(x + k, yb + 1 + (i & 1), pxAlpha(pxHex('#c9ecf4'), 150)); } return [cv, 15, yb];
}
/* the same reed bed in winter: straw, some stems broken, snow on the heads and on the ice at the foot */
function artDeadReed(v) {
  const cv = new PxCanvas(30, 34), R = artRamp('#4b3a33 #766045 #a48c5c #cbb580 #eadbae'), T = artRamp('#4a2f2e #74503f #9a7257'), S = ART_SNOW, r = artRng(v * 5 + 177), yb = 29, n = 11, heads = [];
  for (let i = 0; i < n; i++) {
    const x = 5 + i * 1.9 + r() * 1.2, h = 13 + r() * 10 - Math.abs(i - n / 2) * 0.8, l = (i / (n - 1) - 0.5) * 9 + (r() - 0.5) * 4, c = 1 + (r() * 3 | 0), kink = r() < 0.34 ? 0.45 + r() * 0.25 : 2, side = l < 0 ? -1 : 1; let X = 0, Y = 0;
    for (let k = 0; k <= h; k++) { const t = k / h, q = t > kink ? (t - kink) * h : 0; X = Math.floor(x + l * t * t + side * q * 0.8); Y = Math.floor(yb - k + q * 1.35); cv.set(X, Y, R[clamp(c + (t > 0.6 ? 1 : 0) - (i > 7 ? 1 : 0) - (k < 3 ? 1 : 0), 0, 4)]); }
    if (kink > 1 && i % 3 === (v ? 0 : 1)) { cv.rect(X, Y - 5, 2, 6, T[1]); cv.rect(X, Y - 5, 1, 5, T[2]); cv.set(X + 1, Y, T[0]); heads.push([X, Y - 6, 3]); } else if (kink > 1 && r() < 0.5) heads.push([X, Y - 1, 1]);
  }
  cv.outline(0.5, 0.2); for (const [x, y, w] of heads) { if (!(cv.get(x, y + 1) >>> 24)) continue; cv.set(x, y, S[4]); if (w > 1) { cv.set(x + 1, y, S[3]); cv.set(x, y - 1, S[4]); cv.set(x - 1, y + 1, S[3]); } }
  for (let x = 2; x < 28; x++) { const h = 1 + Math.round(1.6 * Math.sin((x - 2) / 26 * Math.PI) + hash2(x >> 1, v + 3) * 1.4); for (let j = 0; j < h; j++) { const y = yb + 1 - j; if (j < h - 1 || !cv.get(x, y) || hash2(x, 5 + v) < 0.5) cv.set(x, y, S[j === h - 1 ? 4 : 3]); } cv.set(x, yb + 2, hash2(x, v) < 0.7 ? S[1] : S[2]); }
  return [cv, 15, yb];
}
function artFlower(v) {
  const cv = new PxCanvas(26, 20), C = [['#a8324a', '#ee5a62', '#ffb0a0', '#f7d95c'], ['#c07a1e', '#f5bd35', '#ffe98a', '#8a4a22'], ['#4a3f9e', '#7f78dc', '#b9b4f7', '#f7e27a'], ['#a9a3b8', '#e9e6ee', '#ffffff', '#f5c53b']][v].map(pxHex), G = artRamp('#2f5a36 #4a7f3a #72a845'), r = artRng(v * 9 + 4), P = [[5, 10], [10, 6], [14, 11], [19, 7], [22, 12], [8, 14], [17, 15]];
  P.forEach(([x, y], i) => { for (let k = 1; k <= 4; k++) cv.set(x + (k > 2 ? 0 : 0), y + k, G[k < 2 ? 1 : 0]); cv.set(x + (i & 1 ? 1 : -1), y + 3, G[2]); cv.set(x + (i & 1 ? -1 : 1), y + 4, G[1]); });
  P.forEach(([x, y], i) => { if (v === 3) { cv.set(x, y, C[3]); cv.set(x - 1, y, C[2]); cv.set(x + 1, y, C[1]); cv.set(x, y - 1, C[2]); cv.set(x, y + 1, C[1]); } else if (v === 0) { cv.rect(x - 1, y - 1, 3, 2, C[1]); cv.set(x - 1, y - 1, C[2]); cv.set(x, y + 1, C[0]); cv.set(x + 1, y, C[0]); if (i % 2) cv.set(x, y - 1, C[3]); } else if (v === 1) { cv.set(x, y, C[3]); cv.set(x - 1, y, C[2]); cv.set(x + 1, y, C[1]); cv.set(x, y - 1, C[2]); cv.set(x, y + 1, C[0]); cv.set(x - 1, y - 1, C[1]); cv.set(x + 1, y - 1, C[1]); } else { cv.set(x, y - 2, C[2]); cv.rect(x - 1, y - 1, 3, 1, C[1]); cv.rect(x - 1, y, 3, 1, C[1]); cv.set(x - 1, y - 1, C[2]); cv.set(x + 1, y, C[0]); cv.set(x, y + 1, C[0]); } });
  for (let i = 0; i < 9; i++) { const x = 3 + r() * 20 | 0, y = 11 + r() * 7 | 0; if (!cv.get(x, y)) { cv.set(x, y, G[1]); if (!cv.get(x, y - 1)) cv.set(x, y - 1, G[2]); } } return [cv, 13, 18];
}
const ART_GRAVES = [
  ['...444443....', '..45555432...', '.4544444321..', '.4433333321..', '.4433333321..', '.4422222321..', '.4433333321..', '.4422223221..', '.4333333221..', '.4322222221..', '.4333333221..', '.4333332221..', '.3333332211..', 'gb33322211bg.', 'dbbbdddbbbddg', '.gddbbbddddg.'],
  ['.....443.....', '.....433.....', '.....432.....', '.4444433332..', '.3333332221..', '..222432211..', '.....432.....', '.....432.....', '.....432.....', '.....422.....', '.....432.....', '.....431.....', '....g432g....', '..gbb322bbg..', '.gddbbbbdddg.', '..gdddddddg..'],
  ['....44443....', '...4555432...', '..45444432...', '..44433332...', '..44333321...', '..433332.....', '..4222321....', '..433332.....', '..4222321....', '..43333321...', '..43333221...', '..m3333221...', '..mm332211...', '.gbm33222bbg.', 'gddbbbbdddddg', '.ggdddddddgg.'],
];
function artGrave(v) { const cv = new PxCanvas(20, 24), R = artRamp('#2d3044 #4a5064 #6b7384 #8f98a5 #b4bcc3 #d8dcdb'), p = { g: pxHex('#5a8a3c'), b: pxHex('#8a6446'), d: pxHex('#6a4a3a'), m: pxHex('#6f9a48') }; for (let i = 0; i < 6; i++) p[i] = R[i]; cv.map(ART_GRAVES[v], p, 3, 4); cv.outline(0.62, 0.45); artShade(cv, 11, 19, 9, 2.4, 20 + v, 60); return [cv, 9, 19]; }
/* fallen walls: courses of blocks with a broken top line, charred beams, rubble */
function artRuin(v) {
  const cv = new PxCanvas(42, 34), yb = 28, R = artRamp('#2f2b3a #4e4856 #706a70 #948c86 #b7ae9f #d8cfba'), r = artRng(v * 71 + 8), W = ART_BARK, top = v === 0 ? [15, 16, 14, 10, 9, 10, 13, 17, 19, 22] : v === 1 ? [22, 19, 12, 9, 9, 13, 20, 22, 18, 14] : [12, 9, 9, 13, 18, 21, 22, 19, 15, 17];
  const wall = (x0, x1, off, dark) => { for (let y = 6; y <= yb; y++) for (let x = x0; x <= x1; x++) { const row = (yb - y) / 5 | 0, bx = ((x + (row & 1 ? 4 : 0) + off) / 8) | 0, inx = (x + (row & 1 ? 4 : 0) + off) % 8, iny = (yb - y) % 5, h = hash2(bx + off * 7, row + v * 9), tp = top[clamp(((x - 4) / 3.4) | 0, 0, 9)] + (h * 3 | 0); if (yb - row * 5 - 4 < tp - 2 && y < tp) continue; if (yb - row * 5 < tp) continue; let T = 3 + (h - 0.5) * 1.6 - dark; if (iny === 4) T += 1; if (inx === 0) T += 0.6; if (iny === 0 || inx === 7) T = 1 - dark * 0.3; cv.set(x, y, R[clamp(Math.round(T), 0, 5)]); } };
  wall(4, 37, 2, 0); cv.rect(v === 2 ? 25 : 13, yb - 11, 7, 12, 0); if (v !== 2) { const x = 13; for (let y = yb - 10; y <= yb; y++) for (let i = 0; i < 6; i++) if (cv.get(x - 1, y) || i) cv.set(x + i, y, pxHex('#2c2438')); } 
  const B = v === 0 ? [[24, 27, 36, 9, 3]] : v === 1 ? [[6, 26, 17, 8, 3], [22, 27, 33, 20, 3]] : [[20, 27, 31, 12, 3], [35, 27, 30, 16, 2]]; for (const [a, b, c, d, w] of B) artLimb(cv, [[a, b], [c, d]], w, w, W, { hi: 3, lo: 0 });
  for (const [x, y, q] of [[8, yb + 1, 3], [20, yb + 2, 3.4], [30, yb + 1, 3], [36, yb, 2.4], [14, yb + 2, 2]]) artStone(cv, x + v, y, q, q * 0.9, R, 90 + x + v, { sides: 6, tops: 3 });
  for (let i = 0; i < 12; i++) { const x = 4 + r() * 34 | 0, y = 8 + r() * 18 | 0; if (cv.get(x, y) && !cv.get(x, y - 1)) { cv.set(x, y, ART_ROCK_MOSS[4]); if (cv.get(x + 1, y)) cv.set(x + 1, y, ART_ROCK_MOSS[3]); if (r() < 0.5) cv.set(x, y + 1, ART_ROCK_MOSS[2]); } }
  cv.outline(0.6, 0.42); artShade(cv, 22, yb, 20, 4, 24 + v, 78); return [cv, 21, yb];
}

/* ------------------------------------------------------------------ mountains
   A mountain is a fan of ridge lines that run down from the summit. Height at a point is the highest roof
   that any ridge spreads there, which gives sharp crests with a lit and a shaded side and gullies between them. */
const ART_MT = [artRamp('#332c40 #4b4357 #69606a #8a817b #ada291 #d1c6ac #efe6ca'), artRamp('#332c40 #4b4357 #69606a #8a817b #ada291 #d1c6ac #efe6ca'), artRamp('#4b2541 #743a48 #9d5748 #c27b52 #dba16b #efc791 #fde4b9'), artRamp('#221a29 #382e3d #524652 #6e6168 #8d7f7d #ad9f93 #cbbda8')];
const ART_MSNOW = artRamp('#55669a #7a8fc2 #a6bade #cddcee #ebf2f9 #ffffff #ffffff'), ART_MMOSS = artRamp('#2f383d #414d41 #57634a #6e7852 #878d60 #a3a673 #bdbd8a');
const ART_MSIZE = [{ w: 48, h: 34, H: 25, D: 7, cell: [3.2, 3.6], rough: 1.5 }, { w: 100, h: 80, H: 61, D: 14, cell: [4, 5], rough: 2.8 }, { w: 160, h: 134, H: 103, D: 23, cell: [4.6, 6], rough: 4 }];
/* per variant: summit x, then shoulder peaks [x, z, height] (parts of the half width and height) */
const ART_MPEAK = [{ x: -0.06, s: [[0.5, 0.02, 0.62], [-0.56, 0.12, 0.4]], a: [1.75, 3.0, 0.1, 0.95, 2.45] }, { x: 0.14, s: [[-0.36, 0, 0.7], [0.62, 0.1, 0.38]], a: [1.35, 3.25, 0, 0.7, 2.15] }, { x: -0.2, s: [[0.3, -0.04, 0.83], [0.68, 0.12, 0.42], [-0.66, 0.1, 0.36]], a: [1.6, 3.1, -0.1, 0.8, 2.4] }];
function artMountGeo(z, v, S0, PK0) {   // S0, PK0: a mountain of its own size and shape
  const S = S0 || ART_MSIZE[z], r = artRng(z * 1000 + v * 77 + 11), ns = new ArtNoise(z * 31 + v * 7 + 3), W = S.w, RX = W / 2 - 1, RZ = RX * 0.8, cx = W / 2, H = S.H, PK = PK0 || ART_MPEAK[v], seg = [];
  const ridge = (x, zz, h, ang, len, bump, bend, lv, n) => {   // one crest line, with side ridges when lv > 0
    let px = x, pz = zz, ph = h, a; for (let i = 1; i <= n; i++) {
      const t = i / n; a = ang + bend * Math.sin(t * 2.6) + (i & 1 ? 0.24 : -0.24) * (r() + 0.4); const l = len / n, nx = px + Math.cos(a) * l, nz = pz + Math.sin(a) * l; let nh = h * Math.pow(1 - t, 0.95) + bump * H * Math.sin(t * Math.PI) * (0.3 + r()); nh = i === n ? 0 : Math.min(nh, ph * 0.99); seg.push([px, pz, ph, nx, nz, nh]);
      if (lv > 0 && i < n && nh > H * 0.14) for (const q of lv > 1 ? [1, -1] : [r() < 0.5 ? 1 : -1]) if (r() < 0.85) ridge(nx, nz, nh * 0.96, a + q * (0.7 + r() * 0.3), len * (1 - t) * (0.6 + r() * 0.35), 0.02, -q * 0.3, 0, 3); px = nx; pz = nz; ph = nh;
    }
  };
  const tx = PK.x * RX, tz = -RZ * 0.12; for (const a of [...PK.a, -0.9, -2.2]) { const ex = Math.cos(a) * RX, ez = Math.sin(a) * RZ; ridge(tx, tz, H, Math.atan2(ez - tz, ex - tx), Math.hypot(ex - tx, ez - tz), 0.07, (r() - 0.5) * 0.5, a < -0.5 ? 0 : z, z ? 5 : 3); }
  for (const [sx, sz, sh] of z ? PK.s : PK.s.slice(0, 1)) { const n = z === 2 ? 5 : 4, a0 = 0.5 + r() * 0.5; for (let i = 0; i < n; i++) ridge(sx * RX, sz * RZ, sh * H, a0 + i / n * Math.PI * 2 + (r() - 0.5) * 0.4, RX * (0.3 + sh * 0.3), 0.03, (r() - 0.5) * 0.5, z === 2 && sh > 0.55 ? 1 : 0, 3); }
  const kk = H / RX * 1.5, k0 = kk * 0.6; for (const g of seg) { g[6] = Math.max(g[2], g[5]); g[7] = (g[0] + g[3]) / 2; g[8] = (g[1] + g[4]) / 2; g[9] = Math.hypot(g[3] - g[0], g[4] - g[1]) / 2; } seg.sort((a, b) => b[6] - a[6]);
  const NZ = Math.ceil(RZ * 2 / [1.2, 1.9, 2.1][z]), dz = RZ * 2 / (NZ - 1), hm = new Float32Array(W * NZ), nseg = seg.length;
  /* slow bends of the ridges come from a coarse grid */
  const gs = z === 0 ? 2 : 4, GW = Math.ceil(W / gs) + 2, GH = Math.ceil(NZ / 3) + 2, wx = new Float32Array(GW * GH), wz = new Float32Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const X0 = i * gs + 0.5 - cx, Z0 = -RZ + j * 3 * dz; wx[j * GW + i] = ns.fbm(X0 * 0.05, Z0 * 0.05, 2) * S.rough * 2; wz[j * GW + i] = ns.fbm(X0 * 0.05 + 40, Z0 * 0.05 + 9, 2) * S.rough * 2; }
  const warp = (a, i, j) => { const u = i / gs, v = j / 3, iu = u | 0, iv = v | 0, fu = u - iu, fv = v - iv, k = iv * GW + iu; return (a[k] * (1 - fu) + a[k + 1] * fu) * (1 - fv) + (a[k + GW] * (1 - fu) + a[k + GW + 1] * fu) * fv; };
  /* Ridges as flat numbers. One point in four looks at all of them; the points in between only at the ridges that won
     at their neighbours, which gives the same mountain for a quarter of the work. */
  const sg = new Float64Array(nseg * 10), bs = new Int16Array(W * NZ).fill(-1); seg.forEach((q, k) => sg.set(q, k * 10)); let won = 0;
  const one = (o, X, Z) => { const gx = sg[o], gz = sg[o + 1], gh = sg[o + 2], ax = sg[o + 3] - gx, az = sg[o + 4] - gz; let t = ((X - gx) * ax + (Z - gz) * az) / (ax * ax + az * az); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = X - gx - ax * t, ez = Z - gz - az * t, base = gh + (sg[o + 5] - gh) * t; return base - Math.sqrt(ex * ex + ez * ez) * kk * (0.6 + 0.6 * base / H); };
  const all = (X, Z) => { let m = one(won * 10, X, Z); for (let k = 0, o = 0; k < nseg; k++, o += 10) { const top = sg[o + 6]; if (top <= m) break; const bx = X - sg[o + 7], bz = Z - sg[o + 8], lim = (top - m) / k0 + sg[o + 9]; if (bx * bx + bz * bz > lim * lim) continue; const v = one(o, X, Z); if (v > m) { m = v; won = k; } } return m; };
  const sx2 = z === 0 ? 1 : 2, st2 = sx2 * 2; for (let pass = 0; pass < 2; pass++) for (let j = 0; j < NZ; j++) for (let i = 0; i < W + sx2 - 1; i += sx2) {
    if (i >= W) i = W - 1; const main = i % st2 === 0 && (j & 1) === 0; if (main === (pass === 1)) continue; const X0 = i + 0.5 - cx, Z0 = -RZ + j * dz, rho = Math.sqrt(X0 * X0 / (RX * RX) + Z0 * Z0 / (RZ * RZ)), k = j * W + i; if (rho > (pass ? 1.02 : 1.16)) { hm[k] = -9; continue; }
    const X = X0 + warp(wx, i, j), Z = Z0 + warp(wz, i, j); let m = -9; if (!pass) { m = all(X, Z); bs[k] = won; } else { const i0 = i - i % st2, i1 = Math.min(i0 + st2, Math.floor((W - 1) / st2) * st2), j0 = j & ~1, j1 = Math.min(j0 + 2, (NZ - 1) & ~1), a = bs[j0 * W + i0], b = bs[j0 * W + i1], c = bs[j1 * W + i0], d = bs[j1 * W + i1]; if (a >= 0) m = one(a * 10, X, Z); if (b >= 0 && b !== a) m = Math.max(m, one(b * 10, X, Z)); if (c >= 0 && c !== a && c !== b) m = Math.max(m, one(c * 10, X, Z)); if (d >= 0 && d !== a && d !== b && d !== c) m = Math.max(m, one(d * 10, X, Z)); }
    if (rho > 1.02) { hm[k] = -9; continue; }
    m += ns.at(X0 * 0.14 + 5, Z0 * 0.14) * S.rough * 0.8;
    /* taper to an uneven foot */
    const e = 1 - rho * (1 + ns.at(X0 * 0.07 + 11, Z0 * 0.07 + 3) * 0.16); hm[k] = Math.min(m, e <= 0 ? -9 : H * (S.tf || 1.35) * Math.pow(e, S.tp || 1.12));
  }
  if (sx2 > 1) for (let j = 0; j < NZ; j++) for (let i = 1; i < W - 1; i += 2) hm[j * W + i] = (hm[j * W + i - 1] + hm[j * W + i + 1]) / 2;
  return { S, W, h: S.h, NZ, dz, hm, H, RZ, RX, ns };
}
/* sandstone: the same mountain cut in steps, cliffs and ledges */
function artMountMesa(g, z) { const hm = Float32Array.from(g.hm), st = g.H * [0.36, 0.25, 0.19][z]; for (let i = 0; i < hm.length; i++) { const m = hm[i]; if (m <= 0) continue; const x = i % g.W, y = (i / g.W) | 0, q = m / st + g.ns.at(x * 0.035, y * 0.05) * 0.3, f = Math.floor(q), u = q - f; hm[i] = Math.max(0.4, (f + smooth(0.25, 0.8, u) * 0.45 + u * 0.55) * st); } return { ...g, hm }; }
/* look at it from the front, slightly above: nearer slopes cover what lies behind */
function artMountView(g) { const { W, h, NZ, dz, hm, RZ, S } = g, yc = h - 4 - S.D, zi = new Int16Array(W * h).fill(-1); for (let i = 0; i < W; i++) { let ymin = h; for (let j = NZ - 1; j >= 0; j--) { const m = hm[j * W + i]; if (m <= 0.2) continue; const y = Math.max(0, Math.round(yc + (-RZ + j * dz) / RZ * S.D - m)), y2 = Math.min(ymin, Math.round(yc + (-RZ + j * dz) / RZ * S.D) + 1); if (y < ymin) { for (let q = y; q < y2; q++) zi[q * W + i] = j; ymin = y; } } } g.zi = zi; return g; }
function artMountLight(z, v, g) {   // per picture point: light, height, steepness, gully, cell random and ground position
  const { S, W, h, NZ, dz, hm, zi, H } = g, fl = artField(S.cell[0], S.cell[1], 0.42, 21, 0.55), fr = artField(S.cell[0], S.cell[1], 0.42, 22, -0.55), N = W * h, li = new Float32Array(N), ee = new Float32Array(N), st = new Float32Array(N), gu = new Float32Array(N), rn = new Float32Array(N), ix = new Int16Array(N), jx = new Int16Array(N), first = new Int32Array(N), step = z === 0 ? 1 : 2, i1 = 1 / (2 * step), i2 = 1 / (2 * dz);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x, j0 = zi[p]; if (j0 < 0) continue; const R0 = j0 * W, F = hm[R0 + Math.min(W - 1, x + 2)] > hm[R0 + Math.max(0, x - 2)] ? fl : fr, q = ((y + v * 23) % 96) * 96 + (x + v * 37 + z * 11) % 96; let i = Math.round(x + F.dx[q]), yy = Math.round(y + F.dy[q]);
    if (i < 0 || i >= W || yy < 0 || yy >= h || zi[yy * W + i] < 0 || Math.abs(zi[yy * W + i] - j0) * dz > 7) { i = x; yy = y; } const j = zi[yy * W + i], r = j * W, m = hm[r + i];
    const c = yy * W + i, f0 = first[c] - 1; rn[p] = F.rr[q]; ix[p] = i; jx[p] = j; if (f0 >= 0) { li[p] = li[f0]; ee[p] = ee[f0]; st[p] = st[f0]; gu[p] = gu[f0]; continue; } first[c] = p + 1;   // a leaf cell is worked out once
    const gx = (Math.max(0, hm[r + Math.min(W - 1, i + step)]) - Math.max(0, hm[r + Math.max(0, i - step)])) * i1, gz = (Math.max(0, hm[Math.min(NZ - 1, j + 1) * W + i]) - Math.max(0, hm[Math.max(0, j - 1) * W + i])) * i2, sl = gx * gx + gz * gz, G = (hm[r + Math.max(0, i - 5)] + hm[r + Math.min(W - 1, i + 5)]) / 2 - m;
    li[p] = (gx * 0.74 + gz * 0.12 + 0.42) / Math.sqrt(sl + 1); ee[p] = m / H; st[p] = Math.sqrt(sl); gu[p] = G < -4 ? -4 : G > 4 ? 4 : G;
  }
  return g.light = { li, ee, st, gu, rn, ix, jx };
}
function artMount(z, v, c, geo) {
  const { S, W, h, dz, zi, ns } = geo, { li, ee, st, gu, rn, ix, jx } = geo.light || artMountLight(z, v, geo), cv = new PxCanvas(W + 12, h + 6), R = ART_MT[c], tn = new Float32Array(W * h).fill(-9), sn = new Uint8Array(W * h), line = geo.line || [0.5, 0.5, 0.46][z];
  for (let p = 0, N = W * h; p < N; p++) {
    if (zi[p] < 0) continue; const e = ee[p], l = li[p], rr = rn[p], gully = gu[p]; let T = 2.5 + l * 3.5 + (rr - 0.5) * 0.9 + (e - 0.4) * 0.8 - gully * 0.16;
    if (c === 1) { const s = (e - line) * 7.5 + clamp(gully, -2, 2) * 0.55 - (st[p] - 1.6) * 0.45 + (rr - 0.5) * 1.5; if (s > -1.7) { if (s + ns.at(ix[p] * 0.08, jx[p] * 0.12) * 1.6 > 0) { sn[p] = 1; T = 3 + l * 2.9 + (rr - 0.5) * 0.7 - gully * 0.1; } } }
    if (c === 0 && z > 0 && e < 0.26 && rr > 0.5 + e * 1.9 && T < 5) { sn[p] = 2; T -= 0.15; } tn[p] = T < 0 ? 0 : T > 6 ? 6 : T;
  }
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= h ? -9 : tn[y * W + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    let T = at(x, y); if (T < 0) continue; const R1 = at(x + 1, y), R2 = at(x + 2, y), U = at(x, y - 1), Lf = at(x - 1, y), j = zi[y * W + x], s = sn[y * W + x]; let q = Math.round(T);
    if (R1 >= 0 && R2 >= 0 && T - R2 > 1.6 && T - Lf < 1) q = Math.min(6, q + 1);              // light catches the crest
    const jr = x + 1 < W ? zi[y * W + x + 1] : -1, jd = y + 1 < h ? zi[(y + 1) * W + x] : -1; if (jr >= 0 && (jr - j) * dz > 7 || jd >= 0 && (jd - j) * dz > 9) q = Math.max(0, q - 2);   // slope that drops behind a nearer one
    if (R1 < 0) q = 0; else if (U < 0 || Lf < 0) q = Math.max(1, Math.min(q - 1, s === 1 ? 2 : 3)); const C = s === 1 ? ART_MSNOW : s === 2 ? ART_MMOSS : R; cv.set(x + 6, y, C[q]);
  }
  /* loose rocks in groups and scree along the foot */
  const r = artRng(z * 91 + v * 13 + 7), RR = ART_MT[c], foot = x => { for (let y = h - 1; y > h * 0.3; y--) if (zi[y * W + x] >= 0) return y; return -1; }, B = [];
  for (let k = 0; k < [3, 5, 8][z]; k++) { const gx = (k + 0.2 + r() * 0.6) / [3, 5, 8][z] * W, n = 1 + (r() * (z + 1.6) | 0); for (let i = 0; i < n; i++) { const x = clamp(Math.round(gx + (r() - 0.5) * (6 + z * 6)), 2, W - 3), y = foot(x); if (y < 0) continue; B.push([x + 6, Math.min(h + 4, y + 1 + r() * 2.6 - (r() < 0.25 ? 5 + z * 3 : 0)), 1.7 + z * 0.3 + r() * r() * (z + 0.6) * 2.6]); } }
  B.sort((a, b) => a[1] - b[1]); for (const [x, y, q] of B) artStone(cv, x, Math.round(y), q * 1.2, q, RR, (x * 7 + y) | 0, { sides: 6, tops: 3 });
  for (let k = 0; k < 10 + z * 14; k++) { const x = 3 + r() * (W - 6) | 0, y = foot(x); if (y < 0) continue; const Y = Math.min(h + 4, y + 1 + (r() * 3 | 0)); if (!cv.get(x + 6, Y)) { cv.set(x + 6, Y, RR[3 + (r() * 2 | 0)]); if (!cv.get(x + 7, Y)) cv.set(x + 7, Y, RR[1]); } }
  artShade(cv, 6 + W * 0.54, h - 4 - S.D * 0.55, W * 0.49, S.D * 0.75 + 2, v + z, 70); return [cv, 6 + (W >> 1), h - 4];
}

/* ------------------------------------------------------------------ sandstone: mesas and buttes
   Blocks with a wavy ground plan and sloping, uneven sides. The front of the plan gives the fluted cliff,
   bands of hard and soft rock run round it, and scree piles up against every foot. */
const ART_BAND = [[0.35, 1], [-0.5, -1], [0.1, 0], [0.5, 1], [-0.75, -1], [0, 0], [0.4, 1], [-0.3, 0], [0.15, 0]];
/* one or more tones darker, for pixels that carry a colour of this ramp */
function artDarken(cv, x, y, R, n = 1) { const c = cv.get(x, y); if (!c) return; const k = R.indexOf(c); if (k > 0) cv.set(x, y, R[Math.max(0, k - n)]); }
function artBlock(cv, cx, yb, w, D, h0, h1, sd, o = {}) {   // block between heights h0 and h1, half width w, half depth D
  const R = o.ramp || ART_MT[2], ns = o.ns, hh = h1 - h0, wob = o.wob === undefined ? 2.6 : o.wob, bw = o.bw || 4.2, sk = (o.skirt === undefined ? 8 : o.skirt), bat = o.bat === undefined ? 0.2 : o.bat, off = o.off || 0;
  const side = (ht, s) => { const t = clamp((ht - h0) / hh, 0, 1), b = Math.floor(ht / bw), B = ART_BAND[(b + off) % 9]; return w * (1 - bat * t) + ns.at(ht * 0.12 + sd * 3.1, s * 7.7 + sd) * w * 0.16 + B[1] * 0.9; };
  const sideT = [-1, 1].map(s => { const t = []; for (let i = 0; i <= (h1 + hh * 0.4 + 12) * 2; i++) t.push(side(i / 2, s)); return t; });
  const front = x => { const u = clamp((x + 0.5 - cx) / w, -1, 1), e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4))); return D * e + (ns.at(x * 0.1 + sd * 9.1, sd * 3.3) * 1.7 + ns.at(x * 0.25 + 7, sd * 5.7) * 0.9) * wob * Math.min(1, e * 1.7); };
  const rise = x => Math.round(ns.at(x * 0.075 + sd * 5.3, sd * 2.1) * 2.3) * Math.max(1.5, hh * 0.055) - Math.max(0, Math.abs(x + 0.5 - cx) / w - 0.62) * hh * 0.16;   // broken top line
  const f = artField(3, 9, 0.42, 31), g = artField(5, 2.8, 0.45, 32), s = artField(3.6, 3, 0.42, 33, 0.6), W = 96, q = (F, x, y) => ((y + 960 + sd * 17) % W) * W + (x + 960 + sd * 31) % W;
  /* shadow that falls to the right on what stands there already */
  if (h0 > 0 || o.cast) for (let y = Math.floor(yb - h0 - D * 0.9); y < yb - h0 + D * 1.5; y++) for (let x = Math.floor(cx); x < cx + w + hh * 0.42; x++) { const u = (x - cx) / (w + hh * 0.42), v = (y - (yb - h0 + D * 0.2)) / (D * 1.2); if (u * u + v * v < 1) artDarken(cv, x, y, R, 1); }
  /* scree skirt */
  if (sk > 0) { const t = sk * 0.95, W2 = w + t, D2 = D + t * 0.55; for (let x = Math.floor(cx - W2); x <= cx + W2; x++) { const u = (x + 0.5 - cx) / W2; if (Math.abs(u) >= 1) continue; const e = Math.sqrt(1 - Math.pow(Math.abs(u), 2.2)), a = Math.abs(x + 0.5 - cx), yF = yb - h0 + D2 * e + ns.at(x * 0.16, sd) * 1.8, up = a < w * 0.8 ? sk * Math.max(0.25, 0.75 + ns.at(x * 0.13 + 3, sd * 1.7) * 1.4) : sk * (0.72 + ns.at(x * 0.1 + 3, sd * 1.7) * 0.3), yT = a < w ? yb - h0 + front(x) - up : yb - h0 - up * Math.max(0, 1 - (a - w) / t) + 1; for (let y = Math.floor(yT); y <= yF; y++) { const k = q(s, x, y); let T = 3.7 - u * 2.2 + (s.rr[k] - 0.5) * 1.5 - (y > yF - 2 ? 1 : 0) + (y < yT + 1.5 ? 0.4 : 0); cv.set(x, y, R[clamp(Math.round(T), 1, 5)]); } } }
  const n = Math.ceil(w * 1.2) + 3;
  for (let x = Math.floor(cx - n); x <= cx + n; x++) {
    const a = Math.abs(x + 0.5 - cx), sg = x + 0.5 < cx ? -1 : 1, fr = front(x), sl = (front(x + 1.5) - front(x - 1.5)) / 3, edge = a > w * 0.93, nx = edge ? sg * 0.75 : -sl / Math.sqrt(1 + sl * sl), H1 = h1 + rise(x), yT = yb - H1 + fr, H = H1 - h0, u = (x + 0.5 - cx) / w, wave = ns.at(x * 0.04, sd) * 2, sT = sideT[sg < 0 ? 0 : 1]; let first = -1;
    const col = (x + 960 + sd * 31) % W, base = 3.15 - nx * 2.5 - u * 0.75; if (x >= 0 && x < cv.w) for (let k = 0; k < H; k++) {
      const y = Math.floor(yT + k); let ht = H1 - k + wave; if (ht < 0) ht = 0; if (a > (sT[Math.round(ht * 2)] || 0)) continue; if (first < 0) first = k; const b = Math.floor(ht / bw), c = k - first;
      let T = base + ART_BAND[(b + off) % 9][0] * 0.8 + (f.rr[((y + 960 + sd * 17) % W) * W + col] - 0.5) * 0.8; if (c < 3) T += 0.75; else if (c < 5) T -= 0.8; if (ht - b * bw < 0.9) T -= 0.45; if (k > H - 3) T -= 0.3; T = Math.round(T); if (y >= 0 && y < cv.h) cv.d[y * cv.w + x] = R[T < 0 ? 0 : T > 6 ? 6 : T];
    }
    /* the top, bright, with wind-worn patches */
    const wt = side(h1, sg); if (a < wt && first >= 0) { const e = Math.sqrt(1 - Math.pow(a / wt, 2.2)), bk = (D * 0.7 + ns.at(x * 0.12, sd * 4.4) * 2.4) * e; for (let y = Math.floor(yb - H1 - bk); y < yT + first; y++) { const i = q(g, x, y), T = 5.1 - u * 0.7 + (g.rr[i] - 0.5) * 1.4 - (y < yb - H1 - bk + 1 ? 1.5 : 0) + (y > yT - 1.5 ? 0.4 : 0); cv.set(x, y, R[clamp(Math.round(T), 3, 6)]); } }
  }
}
const ART_MESA = [
  [[[23, 20, 5, 0, 13, { skirt: 7 }], [28, 13, 4, 11, 23, { skirt: 4, wob: 1.6 }]], [[28, 13, 5, 0, 22, { skirt: 8 }], [14, 8, 4, 0, 13, { skirt: 6 }]], [[24, 19, 5, 0, 11, { skirt: 7 }], [17, 8, 4, 9, 24, { skirt: 4, wob: 1.4 }], [33, 6, 3, 8, 17, { skirt: 4, wob: 1 }]]],
  [[[52, 39, 11, 0, 25, { skirt: 14 }], [46, 28, 8, 22, 45, { skirt: 11 }], [40, 15, 6, 40, 62, { skirt: 8 }], [80, 11, 5, 8, 40, { skirt: 9, wob: 1.6 }]], [[50, 41, 11, 0, 20, { skirt: 13 }], [36, 22, 7, 16, 46, { skirt: 12 }], [66, 15, 6, 17, 62, { skirt: 12, wob: 2 }]], [[50, 40, 11, 0, 18, { skirt: 13 }], [31, 17, 7, 15, 62, { skirt: 12, wob: 2 }], [59, 13, 6, 14, 47, { skirt: 11, wob: 1.8 }], [79, 9, 4, 10, 31, { skirt: 9, wob: 1.2 }]]],
  [[[82, 63, 17, 0, 36, { skirt: 20 }], [74, 46, 13, 32, 70, { skirt: 16 }], [62, 26, 9, 64, 102, { skirt: 12 }], [126, 17, 7, 20, 68, { skirt: 16, wob: 2 }], [97, 12, 6, 62, 84, { skirt: 9, wob: 1.6 }]], [[80, 66, 17, 0, 30, { skirt: 19 }], [60, 43, 13, 26, 68, { skirt: 17 }], [104, 24, 9, 26, 103, { skirt: 18 }], [44, 16, 7, 62, 88, { skirt: 11, wob: 1.6 }]], [[80, 65, 17, 0, 28, { skirt: 19 }], [50, 28, 10, 24, 103, { skirt: 19 }], [98, 23, 9, 24, 82, { skirt: 17 }], [130, 15, 7, 16, 56, { skirt: 14, wob: 1.8 }]]],
];
function artMesa(z, v) {
  const S = ART_MSIZE[z], W = S.w, h = S.h + [8, 6, 8][z], cv = new PxCanvas(W + 16, h + 8), yb = h - 5 - [6, 12, 18][z], ns = new ArtNoise(z * 7 + v * 3 + 90), RR = ART_MT[2], r = artRng(z * 37 + v * 5 + 3), L = ART_MESA[z][v];
  L.forEach((b, i) => artBlock(cv, b[0] + 8, yb + (b[3] === 0 && i ? b[2] * 0.7 + 2 : 0), b[1], b[2], b[3], b[4], i + v * 5 + z * 11 + 1, { ns, bw: [3, 3.8, 4.8][z], off: (b[4] * 2 + i) % 5, ...b[5] }));
  const foot = x => { for (let y = cv.h - 1; y > h * 0.3; y--) if (cv.get(x, y)) return y; return -1; }, B = []; for (let k = 0; k < [3, 7, 12][z]; k++) { const x = clamp(Math.round((k + r()) / [3, 7, 12][z] * W) + 8, 11, W + 4), y = foot(x); if (y > 0) B.push([x, Math.min(h + 4, y + 1 + r() * 2 - (r() < 0.4 ? 3 + r() * 6 : 0)), 1.7 + z * 0.3 + r() * r() * (z + 0.6) * 2.2]); }
  B.sort((a, b) => a[1] - b[1]); for (const [x, y, q] of B) artStone(cv, x, Math.round(y), q * 1.2, q, RR, (x * 7 + y) | 0, { sides: 6, tops: 3 });
  for (let k = 0; k < 8 + z * 12; k++) { const x = 10 + r() * (W - 6) | 0, y = foot(x); if (y < 0) continue; const Y = Math.min(h + 5, y + 1 + (r() * 3 | 0)); if (!cv.get(x, Y)) { cv.set(x, Y, RR[3]); if (!cv.get(x + 1, Y)) cv.set(x + 1, Y, RR[1]); } }
  /* selective rim */
  const o = [], A = (x, y) => cv.get(x, y); for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) { const c = A(x, y); if (!c) continue; if (!A(x + 1, y)) o.push(x, y, RR[0]); else if (!A(x - 1, y) || !A(x, y - 1)) o.push(x, y, RR[A(x, y - 1) ? 2 : 3]); } for (let i = 0; i < o.length; i += 3) cv.set(o[i], o[i + 1], o[i + 2]);
  artShade(cv, 8 + W * 0.54, h - 4 - S.D * 0.55, W * 0.49, S.D * 0.75 + 2, v + z, 70); return [cv, 8 + (W >> 1), h - 4];
}

/* ------------------------------------------------------------------ scatter: small finds on every kind of ground */
const ART_DPAL = (() => { const p = {}, put = (s, r) => [...s].forEach((c, i) => { p[c] = r[i]; }); put('KklL', artRamp('#3f7239 #5b9442 #84b953 #b2d86c')); put('QqoO', artRamp('#4a3038 #7a5340 #a87b52 #d3aa74')); put('ZzmM', artRamp('#544c56 #7f7777 #a59c93 #cec4b1')); put('AasS', artRamp('#7a6236 #ab8d45 #d2b55f #f0dc94')); put('NnbB', artRamp('#39477a #5a74b4 #8ba6dc #c3d6f4')); put('TtrR', artRamp('#7d2034 #bb3a3a #e4674e #f7a184')); put('FfgG', artRamp('#9a5f20 #d99a2c #f4c74a #fce998')); put('EeP', artRamp('#a83a62 #ea7a9a #fbc0cf')); put('XxVv', artRamp('#5a3f94 #8a6cc8 #b9a0ea #e0d2fa')); put('YyWw', artRamp('#a9a3ad #cfc8c4 #efe8d8 #fffcf2')); put('IiuU', artRamp('#e9f6fc #b9dcee #86b4d6 #5a84b4')); put('HhjJ', artRamp('#d9a878 #b98058 #8f5c45 #643c38')); put('123', artRamp('#2b2530 #453d46 #6a6266')); put('45', artRamp('#e2622a #ffc04a')); put('678', artRamp('#2f5452 #44736e #6b9c92')); return p; })();
const ART_DECO = {
  gras: ['..L.....|.lL..L..|.kl.lL..|.kl.l.lL|Kkl.kkl.|KKkKkk..', '...w....|..wgw...|...w..L.|L.k..l..|.lk.kl..|KkKKkK..', '.LL..LL.|LlLlLllL|.llk.lk.|..k.Ll..|.LlLllL.|..lk.k..', '...MM...|..MmmZ..|ZmmzZ.M.|..ZZ.mzZ', '.gG..gG.|.fg..fg.|..k.gG..|.lk.fg..|.lkkkl..|..KkK...', '..S...S.|.s...s..|.sL.Ls..|.lL.lL..|..llkl..|.KkkkK..'],
  weide: ['.rR...rR..|rtRr.rtRr.|.tr...tr..|..k.rR.k..|.lk.tr.kl.|.lKk.kKkl.|..KKkKKk..', '.Bb..Bb...|bBnb.nBb..|.n.Bb.n...|.k.bnb.k..|.klLk.lk..|..KkKkK...', '..G...G...|.GgG.GgG..|..f.G.f.L.|.lkGgGk.l.|.lk.f.k.l.|.KlkkklkK.|..KKkKKK..', '.w...w....|wgw.wgw.w.|.w.w.w.wgw|.kwgw.k.w.|.lk.w.lk..|..KkkKkK..', '.PP...PP..|Pee..Peee.|eeE..eeEE.|.E.PP.E...|.lkPeeEkl.|.lK.E.Kkl.|..KkKkKK..', '...v......|..vV..v...|..Vx.vVx..|.vVx..Vx..|..Xx.vVx..|..k.l.Xx..|..kL.lk...|.Kkl.lkK..'],
  bos: ['....L..l...|.L.ll.lk.L.|..llLlll...|L.lkllklL.L|.lkl.k.lkl.|..k.lkl.k..|....KkK....', '...rr.....|..rRrr....|.rRwrrt...|.trrwtT...|..TWYT.rr.|...WY.rRwt|...WY.tTTt|..kWYk.WY.', '.....O......|.O..oq...o..|..oqoqqOoq..|OoqqQQQqqoqQ|..QQ....Q...', '...Rr.fg....|.HrthfgsRr..|HhjtTafarttO|.JjTJAAJTTqQ', '...lL.....|.LlllkMm..|MmkllmmmzZ|mmmzkmzzzZ|.ZzzzZZZZ.', '..Ll..lL..|.lbBl.lbl.|lkbnkLklkl|.kllkbBkk.|..KkKkbnK.|...KKKK...'],
  oerwoud: ['.L..l....l..L.|..lL.L..L.Ll..|L..lL.lL.lL..L|.lLklllllklLl.|..lklkllklkl..|L.lk.lkkl.kl.L|.lk..kKKk..kl.|......KK......', '...LL.....|.LLllk.LL.|LlllkKLllk|.LkkK.LlkK|..LLlkLkK.|.LlllkkK..|..kkkKK...', '...eP.....|..ePPe.eP.|..EeeEePPe|...Ef.EeeE|...k...Ef.|.Ll.k..k..|LllkkKk...|.KkkKK....', '..4.......|.45r..4...|4rR..45r..|.xk.4rR...|..k..xk...|.lkL.k.lL.|.lkkkkkl..|..KKKK....', '..oO.........|.oqqO...oOo..|oq..qoooqqqO.|Qq...QQQ..QqO|.Q.........QQ', '.LLl.LL...|LllkLLllk.|LkL.llkLkL|.llkkLlkk.|..kLK.kLK.|...k..k...|...KkK....'],
  savanne: ['..S..S..S.|.sS.s.Ss..|.a.ss.sa.S|S.sas.as.s|.sasa.sas.|..aAasaAa.|...AAAA...', '....hH....|...hHhj...|..hHhjj...|..HhhjJ...|.hHjhhjJ..|.HhhjjjJ..|hHhjhjjJJ.|hhhjjjJJJJ', '.....wW...|WYw.wwWWY.|..YwW1WW1Y|....WwWWWY|..W..WYW..|.wYWwYwY..', '.o..O..o..|..oqo.oO..|.O.oqoq.O.|..oqqoqo..|...Qqoq...|....QqQ...', '..hH......|.hHhj..hH.|.HhhjJhHhj|..jJJ.JjJJ', '.G...G.G..|.s.G.s.s..|.sSs.sSs..|..sas.sa..|..aasaaa..|...AAAA...'],
  woestijn: ['..Hh......|.HhhjJ..Hh|.jjJJ..HhJ|...Hh...JJ', 'w........w|wW.WwW.Ww.|.WYwwwWY..|..w1ww1W..|...WwWY...|...w1WY...|....WY....', '...O....o.|O..oq..oq.|.oq.oqoq..|..oqqoq...|...Qoq....|....Qq....', '...e.....|..ePe....|..lLlk...|.LlklkK..|.lLlkkK..|.LklklK..|..lkkK...', '..HHhhhh...|.HhhhjhhhJ.|HhhhjJhhhjJ|.JjJJJjjJJ.', '...oOo....|.oqOqoO...|oOoqoqOqo.|OqoqOqoqO.|oqOqoqQqQ.|.QoqQqoQ..|..QqQQQ...'],
  moeras: ['...O......O...|..Oq..k..Oq...|...k..kl..k...|.8.k.kl.lk.88.|877kk77lkk7788|.7776666677778|..877766677 8.', '..q...q....|..Q.q.Q....|..q.Q.q..q.|..k.q.k..Q.|.lk.k.kl.q.|.lkLkLkl.k.|..kkkkkk.k.|..KKkKKKkK.', '..77777....|.7lLl77777.|77LllLl7777|7777lkl7lL7|.77667777k7.|...777777..', '.O.........|.oq...O..o.|..oq.oq.oq.|..QoooooqO.|OooqQQqqqoo|.QQQ..QQQQ.', '....LL....|..LllLlL..|.LllkllkL.|LllkKlkkkl|.kkKKkKKk.', '...ww.....|..wWWY.w..|.wWWYYwWY.|..YvVY.VY.|...vV..vV.|..kvVkkvK.'],
  toendra: ['..e..E.e..|.eEe.eEe.e|.EeE.EeEeE|..EkeEkE..|.kEkKkEkK.|..KqKqKK..', '...lMm....|.MMlllmz..|MmfmllmmzZ|mmmmfmmzzZ|.zZzZzZZZ.', '..S.S.S...|.s.sSs.S..|..sasas...|.sasaas...|..AaAA....', '.w...w....|wWw.wWw.w.|.W...W.wWw|.a.w.a..W.|.awWwa.a..|..aWaaa...|..AAAA....', '..r..R.r..|.rtRr.tR..|.trtRtrt..|..tTtTt...|...QqQ....', '..MMm.....|.MmmmzZ.M.|MmmmzzZMmz|.zzZZZ.zZZ'],
  sneeuw: ['....II....|..IIiii...|.IiiIiuu..|IiiiuiuuU.|IiuiuuuUU.|.uuUUUUU..', '...wwww....|.wwwwwwwi..|wwwwwwiiuu.|.iiuuuuuu..', '.S....S...|.s.S..s.S.|..sa.sas..|..aAwwaAw.|.wwwiwwii.', '...I......|..Ii..I...|..Iiu.Ii..|.IIiu.IiU.|.IiiuIIiuU|IIiuuIiuUU|.uUUUuUUU.', '...www....|.wwwwwwi..|wwmmmzwiZ.|mmmmzzzzZ.|.ZzzZZZZ..', '.w....w...|.o.w.wo..w|w.owo.ow.o|.owoqwoqo.|..QqqQqQ..'],
  heuvel: ['....MMm....|..MMmmmz...|.MmmmzmzzZ.|MmmzmmmzzZZ|mmzzmzzZzZZ|.ZZzZZZZZZ.', '.e.E..e.e.|eEeEeEeEe.|.EkEeEkE..|.kKkEkKkk.|..KqKKqK..', '..L..L.L..|.lL.L.l.L.|.l.lLl.l..|..klklkl..|..kKkKkk..|...KKKK...', '..Mm...Mm.|.MmzZ.MmzZ|.zZZ...ZZ.|...MmzZ...', '....e.....|...eEe....|...EVE..e.|....k..eEe|.L.kL..VE.|.lkkkl.k..|..KkKkkK..', '...lLl.....|.MlllklMm..|MmmkllmmmzZ|mzmmmkmzzzZ|.ZZzZZzZZZ.'],
  strand: ['....wW....|..wWwWP...|.wWPwPWe..|.WPwPwPe..|..PePee...', '....r.....|...rRr....|.rrRRrrr..|..rRrRt...|..rrtrt...|.rt...rt..', '........yY..|.yW..yWWYm..|WWWYyWWYYmmz|.YYmmYYmmzZ.|..zZ..zz....', '..Mm..Bb..|.MmzZbnnN.|..ZZ.Hh...|....HhjJ..', '...S...S..|.S.s.S.s.S|..s.sS.s.s|..asa.sas.|...asasa..|..AaAaAA..', '..k.l..k..|.kl.kl.kl.|..lk.lk.k.|.k.lkl.kl.|..kKkKkk..'],
  rots: ['..Mm......|.MmzZ..Mm.|..ZZ.MmzZ.|.Mm...ZZ..|.ZZ.......', '...MMMm...|..MmmmzZ..|.MmmmzzZZ.|MmmmzmzzZ.|mzmzzzZZZ.|.ZZZZZZZ..', '....I.....|...Iiu....|.I.IiuU.I.|.IiIiuUIiu|mIiIiuUiuU|MmzzZzzZZ.', '.....L....|..L.lk.L..|..lk.klk..|MmklkkkMm.|mzzZkZmzzZ|.ZZ.ZZ.ZZ.', '..MMm..Mm.|.MmmzZ.mzZ|.mzzZ...ZZ|..ZZ......', '.MMMMMMMm..|MmmmmmmmzZ.|.zzzzzzzZZZ|.MMmmmmmzzZ|MmmzzzzzzZZ|.ZZZZZZZZZ.'],
  as: ['...1......|..1452.1..|.12411.142|..11..1.11', '..2....1..|..12..12..|...12.1...|1..121.12.|.12221122.|...1111...', '...3333...|.33322233.|333222223.|.2221111..', '...2.1....|..323.21..|..3221....|..32121...|..32211...|.1322111..|..111.1...', '....45....|...4541...|..143411..|.11411121.|..11.111..', '..3..W....|.W3WYW.3..|..YWY33W..|..2W3YYW..|...22222..'],
};
function artDeco(add) { for (const k in ART_DECO) ART_DECO[k].forEach((s, v) => { const m = s.split('|'), w = Math.max(...m.map(r => r.length)), cv = new PxCanvas(w + 4, m.length + 4); cv.map(m, ART_DPAL, 2, 2); if (/sneeuw|strand|woestijn/.test(k)) cv.outline(0.5, 0.2); add(`deco_${k}_${v}`, cv, 2 + (w >> 1), 1 + m.length); }); }

/* ------------------------------------------------------------------ after the fire */
function artBurnt(v) {
  const cv = new PxCanvas(44, 60), R = artRamp('#17131b #29222b #3e353d #5b5054 #837778 #aaa09c'), yb = 50, x = 22, ln = [1, -2, 0][v], h = [36, 30, 40][v]; artTrunk(cv, x, yb, yb - h, 8, 3.4, R, { seed: v + 12, lean: ln, bend: [1.5, -1.5, 2][v], flare: 0.4 }); artRoots(cv, x, yb, 9, R, 3, 1);
  const B = [[[-1, 0.5, -9, -7], [1, 0.62, 9, -9], [-1, 0.8, -6, -9]], [[1, 0.45, 10, -5], [-1, 0.66, -10, -8], [1, 0.86, 5, -8]], [[-1, 0.4, -9, -4], [1, 0.56, 10, -8], [-1, 0.74, -8, -9], [1, 0.88, 5, -7]]][v]; for (const [s, t, dx, dy] of B) { const X = x + ln * t, Y = yb - h * t, S = artLimb(cv, [[X, Y], [X + dx * 0.55, Y + dy * 0.3], [X + dx, Y + dy]], 2.6, 1.2, R, { hi: s < 0 ? 4 : 3, lo: 1, thin: 2, ret: 1 }), e = S[S.length >> 1]; artLimb(cv, [e, [e[0] + dx * 0.15, e[1] - 5]], 1, 1, [R[1], R[2], R[2], R[2]]); }
  cv.set(x + ln, yb - h - 1, R[2]); cv.set(x + ln - 1, yb - h - 2, R[1]); const r = artRng(v + 90), g = artRamp('#8f3524 #e2622a #ffc04a'); for (let i = 0; i < 9; i++) { const X = x - 4 + r() * 8 | 0, Y = yb - 3 - r() * h * 0.7 | 0; if (cv.get(X, Y) && cv.get(X + 1, Y)) { cv.set(X, Y, g[1 + (r() * 2 | 0)]); if (r() < 0.5) cv.set(X, Y + 1, g[0]); } }
  cv.outline(0.5, 0.3); for (let i = 0; i < 26; i++) { const X = x - 13 + r() * 28 | 0, Y = yb - 2 + r() * 6 | 0; if (!cv.get(X, Y)) cv.set(X, Y, R[2 + (r() * 3 | 0)]); } artShade(cv, x + 3, yb, 13, 3.6, v + 51, 80); return [cv, x, yb];
}
function artDebris(v) {
  const cv = new PxCanvas(56, 40), R = artRamp('#17131b #29222b #3e353d #5b5054 #837778 #aaa09c'), yb = 32, r = artRng(v * 9 + 71), f = artField(4, 3, 0.45, 9); cv.ell(28, yb - 5, 20, 7, (x, y, a, b) => { const q = (y % 96) * 96 + x % 96, k = f.rr[q]; return a * a + b * b > 0.74 + k * 0.3 ? 0 : R[clamp(Math.round(2.6 - a * 0.7 - b * 0.7 + (k - 0.5) * 2.2), 0, 4)]; });
  for (const [a, b, c, d, w] of [[[10, 31, 27, 12, 3], [46, 31, 30, 14, 3], [16, 24, 42, 20, 3], [30, 31, 36, 8, 2.6]], [[8, 28, 34, 16, 3], [22, 31, 14, 9, 3], [44, 30, 26, 22, 3], [38, 28, 46, 13, 2.6]], [[12, 30, 20, 8, 3], [14, 12, 40, 16, 3], [40, 31, 36, 13, 3], [22, 30, 44, 24, 2.6]]][v]) { artLimb(cv, [[a, b], [c, d]], w, w, R, { hi: 3, lo: 0 }); cv.set(c, d, R[4]); }
  for (const [x, y, q] of [[12, 33, 3], [24, 34, 2.6], [40, 33, 3.2], [47, 32, 2.2]]) artStone(cv, x + v, y, q, q, ART_ROCK, 400 + x + v, { sides: 6, tops: 3 }); const g = artRamp('#8f3524 #e2622a #ffc04a'); for (let i = 0; i < 13; i++) { const X = 12 + r() * 32 | 0, Y = yb - 2 - r() * 9 | 0; if (cv.get(X, Y)) { cv.set(X, Y, g[1 + (r() * 1.6 | 0)]); cv.set(X + 1, Y, g[0]); } } cv.outline(0.5, 0.35); artShade(cv, 31, yb, 23, 4.6, v + 55, 84); return [cv, 28, yb];
}

/* ------------------------------------------------------------------ the volcano: the same kind of height field, but a hollow cone */
const ART_VOLC = { S: { w: 200, h: 156, H: 114, D: 27, cell: [4.6, 6], rough: 4 }, rc: 0.2 };
function artVolcanoGeo() {
  const S = ART_VOLC.S, rc = ART_VOLC.rc, W = S.w, H = S.H, RX = W / 2 - 1, RZ = RX * 0.8, cx = W / 2, ns = new ArtNoise(77), NZ = Math.ceil(RZ * 2 / 2), dz = RZ * 2 / (NZ - 1), hm = new Float32Array(W * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < W + 1; i += 2) {
    if (i >= W) i = W - 1; const X = i + 0.5 - cx, Z = -RZ + j * dz, u = X / RX, v = Z / RZ, rho0 = Math.sqrt(u * u + v * v); if (rho0 > 1.2) { hm[j * W + i] = -9; continue; } const th = Math.atan2(v, u), c = Math.cos(th), s = Math.sin(th), rho = rho0 * (1 + ns.at(c * 2.2 + 5, s * 2.2 + 3) * 0.13 * rho0), k = j * W + i; if (rho > 1) { hm[k] = -9; continue; }
    const a = th * 6 + ns.at(rho * 5 + 2, c * 2.4 + s * 1.7) * 2.4 + ns.at(c * 3, s * 3) * 2, rib = 1 - Math.abs(Math.sin(a)), t = clamp((rho - rc) / (1 - rc), 0, 1), rim = H * (0.99 + ns.at(c * 1.9 + 9, s * 1.9 + 1) * 0.07 - 0.1 * Math.exp(-Math.pow((th - 1.35) / 0.55, 2)));
    let h = H * 1.33 * Math.pow(1 - rho, 1.28) + (rib - 0.45) * 15 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.8) + ns.at(X * 0.13, Z * 0.13) * 3.4 * Math.min(1, t * 6 + 0.12); h = Math.min(h, rim); if (rho < rc) h = rim - 34 * (1 - Math.pow(rho / rc, 2.4)); hm[k] = Math.max(h, rho > 0.97 ? 0.3 : 0.6);
  }
  for (let j = 0; j < NZ; j++) for (let i = 1; i < W - 1; i += 2) hm[j * W + i] = (hm[j * W + i - 1] + hm[j * W + i + 1]) / 2;
  return artMountView({ S, W, h: S.h, NZ, dz, hm, H, RZ, RX, ns });
}
/* streams: [angle, half width, how far down (0..1), wobble] */
const ART_LAVAWAY = [[1.32, 5, 0.97, 1], [2.25, 3.2, 0.8, 2], [0.62, 3.4, 0.86, 3], [1.78, 2.6, 0.6, 4], [2.85, 2.4, 0.55, 5]];
function artVolcano(g, awake) {
  const [c0, ax, ay] = g.pic || (g.pic = artMount(2, 1, 3, g)), cv = new PxCanvas(c0.w, c0.h).blit(c0, 0, 0), { W, h, zi, dz, RZ, RX, hm } = g, rc = ART_VOLC.rc, lit = new PxCanvas(cv.w, cv.h), f = artField(3.4, 4.6, 0.42, 91), F = artRamp('#7a1c26 #c43322 #f0672a #ffa83a #ffe06e #fffadc');
  /* where the streams run, worked out once per distance from the crater */
  const NR = 256, way = awake ? ART_LAVAWAY.map(([a, w, far, s]) => { const C = new Float32Array(NR), O = new Float32Array(NR); for (let i = 0; i < NR; i++) { const r = i / (NR - 1); C[i] = a + Math.sin(r * 8 + s * 2) * 0.1 + Math.sin(r * 17 + s) * 0.05; O[i] = r > far ? 0 : w * (0.75 + r * 0.55) * (r > far - 0.12 ? Math.max(0.15, (far - r) / 0.12) : 1); } return [C, O]; }) : [], c1 = pxHex('#1a1220'), c2 = pxHex('#c2432a'), c3 = pxHex('#8a3028'), c4 = pxHex('#a83a26'), c5 = pxHex('#d9552c');
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const j = zi[y * W + x]; if (j < 0) continue; const u = (x + 0.5 - W / 2) / RX, v = (-RZ + j * dz) / RZ, r2 = u * u + v * v; if (!awake && r2 >= rc * rc) continue; const rho = Math.sqrt(r2), k = f.rr[(y % 96) * 96 + x % 96] - 0.5, at = y * cv.w + x + 6, P = cv.d[at]; if (P >>> 24 < 255) continue;
    if (rho < rc) { const d = 1 - rho / rc; if (awake) { const c = F[clamp(Math.round(1.6 + d * 5 + k * 1.4), 0, 5)]; cv.d[at] = c; lit.d[at] = c; } else cv.d[at] = pxMix(P, c1, 0.35 + d * 0.5); continue; }
    const th = Math.atan2(v, u), i = Math.min(NR - 1, Math.round(rho * (NR - 1))); let best = 9, w0 = 1; if (th > -0.3) for (let q = 0; q < way.length; q++) { const ww = way[q][1][i]; if (!ww) continue; const r = Math.abs(th - way[q][0][i]) * rho * RX / ww; if (r < best) { best = r; w0 = ww; } }
    if (best < 1) { const c = F[clamp(Math.round(4.9 - best * 3.1 - rho * 1.5 + k * 1.5), 0, 5)]; cv.d[at] = c; lit.d[at] = c; } else if (best * w0 < w0 + 7) { const e = 1 - (best * w0 - w0) / 7; cv.d[at] = pxMix(P, e > 0.6 ? c2 : c3, e > 0.6 ? 0.55 : 0.3); if (e > 0.72) lit.d[at] = c4; } else if (rho < rc * 1.5) cv.d[at] = pxMix(P, c5, 0.4); }
  return [cv, ax, ay, lit];
}

/* ------------------------------------------------------------------ colours of plants */
const ART_LEAF = {
  eik: [['#1f4034 #2f6338 #4c8b3c #74b344 #a3d054 #d4e97f', '#24443a #356b3f #559542 #80bd4b #aed65c #def09a', '#1f4034 #2f6338 #4c8b3c #74b344 #a3d054 #d4e97f'],
    ['#19362f #265235 #38733a #529439 #78b445 #a6d059', '#1b3a30 #295836 #3f7c39 #5c9c3b #84bb48 #b2d65f', '#18342f #234d36 #336b3a #4a8b39 #6eac43 #9cc957'],
    ['#46203a #7d3030 #b24f28 #dc772c #f3a13e #fcca69', '#401a37 #73252f #a5342c #cf4f2d #ea773a #f8a75a', '#4a2637 #7f4627 #b17226 #da9c2f #f2c247 #fbe182']],
  berk: [['#2d5239 #4a7d3e #74aa45 #a2cb52 #cbe272 #ebf5a8'], ['#27473a #3a6b3c #588f3f #7fb046 #a5c955 #cfe27c'], ['#5a3440 #8f5b2c #c08a2c #e3b437 #f6d558 #fdf09a']],
  wilg: [['#2c4a38 #466f3d #6c9a44 #96bd50 #bfd76c #e2ee9f'], ['#27423a #3a6039 #578140 #7aa04a #a0bc5c #c8d983'], ['#4c3a3a #75602f #a08636 #c6ab43 #dfca62 #f2e695']],
  den: ['#173632 #22563f #337646 #52954b #7fb856 #b4d873', '#142c2e #1b4238 #265a3f #387445 #57914c #83b062'],
  palm: ['#1d3f33 #2a6438 #43893c #68ab43 #9ac955 #cfe47e'], woudreus: ['#112c2b #184433 #246138 #3a803a #5ca243 #8dc357', '#14312b #1d4d32 #2c6b36 #468b3a #6cab45 #a0cc5e', '#10292d #163f37 #1f5a3d #327840 #529a48 #82bb5a'], acacia: ['#333a2c #4b5b30 #6d8038 #949f43 #bcbd57 #dedb84'],
};
const ART_BARK = artRamp('#2b1c2e #4a3036 #6d4a3d #92694a #b78d60 #d8b685'), ART_BARK_GREY = artRamp('#2b2233 #4a3d48 #6f5f5e #948373 #b8a68c #d9ccae'), ART_BARK_BIRCH = artRamp('#453b4c #8a8290 #bdb8bc #dfdbd4 #f3f0e6 #fffdf4'), ART_BARK_PALM = artRamp('#3a2832 #604338 #876346 #ad865b #cfab78 #e9cf9d');
const ART_BARK_COLD = artRamp('#372a3a #564248 #775f5a #997e6d #baa088 #dac6aa'), ART_SNOW = artRamp('#7b8fb8 #a3b7d8 #c9d9ec #e6f0f8 #fbfeff'), ART_CACTUS = artRamp('#1b3b3a #29604a #3f8350 #62a45b #92c26e #c8df97');

/* ragged cast shadow on the ground, only where nothing stands yet */
function artShade(cv, cx, cy, rx, ry, seed = 0, a = 82) {
  const f = artField(3.6, 2.6, 0.45, 9), W = f.W, w = cv.w, d = cv.d, x0 = Math.max(0, Math.floor(cx - rx - 4)), x1 = Math.min(w - 1, cx + rx + 4), c0 = pxAlpha(PX_SHADE, a), c1 = pxAlpha(PX_SHADE, a * 0.62 | 0);
  for (let y = Math.max(0, Math.floor(cy - ry - 3)), y1 = Math.min(cv.h - 1, cy + ry + 3); y <= y1; y++) { const v0 = (y + 0.5 - cy) / ry; if (v0 * v0 > 6) continue; for (let x = x0, i = y * w + x0, r = ((y + seed * 29) % W) * W, m = (x0 + seed * 41) % W; x <= x1; x++, i++, m = m === W - 1 ? 0 : m + 1) {
    if (d[i]) continue; const q = r + m, u = (x + 0.5 + f.dx[q] - cx) / rx, v = (y + 0.5 + f.dy[q] - cy) / ry, s = u * u + v * v + (f.rr[q] - 0.5) * 0.3;
    if (s < 1) d[i] = s < 0.55 ? c0 : c1;
  } }
}
/* roots that grip the soil */
function artRoots(cv, x, y, w, ramp, n = 3, spread = 1) { const r = w / 2; if (n > 2) artLimb(cv, [[x + 0.5, y - 3], [x + 1, y - 1], [x + 1.6, y + 1.6]], 3, 1.6, ramp, { hi: 3, lo: 1 }); artLimb(cv, [[x + r - 1.6, y - 4], [x + r + 0.6 * spread, y - 1.6], [x + r + 3.4 * spread, y]], 3, 1.6, ramp, { hi: 2, lo: 0 }); artLimb(cv, [[x - r + 1.6, y - 4], [x - r - 0.8 * spread, y - 1.4], [x - r - 3.6 * spread, y + 0.4]], 3, 1.6, ramp, { hi: 4, lo: 2 }); }

/* bare crown for winter: a limb to every clump, twigs that fill it, snow along what lies flat */
function artBare(cv, blobs, x, yj, yt, ramp, sd, o = {}) {
  const r = artRng(sd * 977 + 5), snow = []; let cy = 0; for (const b of blobs) cy += b[1] / blobs.length;
  const mark = (S, w, p) => { if (r() > p) return; for (let i = 1; i + 1 < S.length; i++) { const dx = S[i + 1][0] - S[i - 1][0], dy = S[i + 1][1] - S[i - 1][1]; if (Math.abs(dx) > Math.abs(dy) * 0.6) snow.push([Math.floor(S[i][0]), Math.floor(S[i][1] - w / 2 - 0.5), w]); } };
  const lim = []; for (const b of blobs) { const up = clamp((yj - b[1]) / (yj - yt + 1), 0, 1), sy = yj - (yj - yt) * up * 0.55; lim.push([b, sy]); }
  lim.sort((p, q) => p[0][1] - q[0][1]); const tw = o.tw || [ramp[1], ramp[2]];
  for (const [b, sy] of lim) {
    const dx = b[0] - x, sx = x + clamp(dx * 0.06, -1.5, 1.5), dark = r() < 0.35 ? 1 : 0, w0 = o.w || 3;
    const S = artLimb(cv, [[sx, sy], [x + dx * 0.45, sy - (sy - b[1]) * 0.28 - 1], [b[0] - Math.sign(dx) * b[2] * 0.25, b[1] + b[3] * 0.3]], w0, 1.6, ramp, { hi: 3 - dark, lo: 1 - dark, keep: 1, ret: 1 }); mark(S, 2, 0.9);
    const e = S[S.length - 1], out = Math.atan2(b[1] - cy - 7, dx || 0.1), n = o.twigs || 4;
    for (let k = 0; k < n; k++) {
      const a = out + (k / (n - 1) - 0.5) * 2.5 + (r() - 0.5) * 0.4, L = Math.min(b[2], b[3]) * (0.8 + r() * 0.5), p = S[S.length - 1 - (r() * S.length * 0.3 | 0)] || e, q = [p[0] + Math.cos(a) * L * 1.1, p[1] + Math.sin(a) * L + (o.droop || 0) * L * 0.5], m = [(p[0] + q[0]) / 2 + (r() - 0.5) * 2, (p[1] + q[1]) / 2 - 1];
      const c = tw[r() < 0.5 ? 0 : 1], T = artLimb(cv, [p, m, q], 1, 1, [c, c, c, c], { ret: 1 }); mark(T, 1, 0.55);
      for (let j = 0; j < 2; j++) { if (r() < 0.3) continue; const g = T[(T.length * (0.4 + r() * 0.45)) | 0], h = a + (j ? 0.8 : -0.8) + (r() - 0.5) * 0.4, l = 2 + r() * 2.6; artLimb(cv, [g, [g[0] + Math.cos(h) * l, g[1] + Math.sin(h) * l + (o.droop || 0) * 2]], 1, 1, [c, c, c, c]); }
    }
  }
  if (o.snow !== false) for (const [X, Y, w] of snow) if (!cv.get(X, Y) && cv.get(X, Y + 1)) cv.set(X, Y, ART_SNOW[w > 1 && !cv.get(X, Y - 1) ? 4 : 3]);
}
/* little heap of snow at the foot of a trunk */
function artSnowFoot(cv, x, y, w, sd = 0) { for (let i = -w; i <= w; i++) { const h = Math.round((1 - (i / w) * (i / w)) * 2.4 + hash2(i, sd) * 1.2 - 0.4); for (let j = 0; j <= h; j++) cv.set(x + i, y + 1 - j, ART_SNOW[j === h ? 4 : j === 0 ? 2 : 3]); } }

/* oak: broad crown on a sturdy trunk */
const ART_OAK = [
  { blobs: [[22, 43, 9, 7, -0.4], [43, 43, 9, 7, -0.5], [33, 46, 10, 6, -0.6], [15, 35, 8, 7], [49, 35, 8, 7], [31, 37, 10, 8], [14, 26, 8, 8], [50, 26, 8, 8], [23, 29, 9, 8], [41, 30, 9, 8], [22, 18, 9, 8], [42, 18, 9, 8], [32, 13, 9, 8], [32, 23, 10, 8]], lean: 0 },
  { blobs: [[25, 46, 10, 6, -0.5], [41, 46, 9, 6, -0.6], [16, 39, 8, 7], [47, 39, 8, 7], [32, 40, 10, 8], [13, 30, 8, 7], [50, 31, 8, 7], [23, 33, 9, 8], [40, 33, 9, 8], [18, 22, 9, 8], [46, 23, 9, 8], [32, 26, 10, 8], [25, 14, 9, 8], [39, 13, 9, 8]], lean: 1 },
  { blobs: [[18, 43, 9, 6, -0.5], [32, 46, 10, 6, -0.6], [46, 43, 9, 6, -0.6], [12, 35, 7, 7], [52, 35, 7, 7], [24, 37, 10, 8], [41, 37, 10, 8], [15, 26, 9, 8], [49, 26, 9, 8], [32, 29, 11, 8], [24, 19, 10, 8], [41, 19, 10, 8], [33, 12, 9, 7]], lean: -1 },
];
/* scatter small blossoms or fruits over the lit part of a crown */
function artBlossom(cv, sd, n, cols, y1 = 48, big = 0) { const r = artRng(sd * 131 + 9); let k = 0; for (let g = 0; g < n * 14 && k < n; g++) { const x = r() * cv.w | 0, y = r() * y1 | 0; if (!cv.get(x, y) || !cv.get(x - 1, y) || !cv.get(x + 2, y) || !cv.get(x, y - 2) || !cv.get(x, y + 2)) continue; const d = (x / cv.w * 0.45 + y / y1 * 0.6); if (r() < d - 0.25) continue; k++; const L = d < 0.55 ? 2 : 1; cv.set(x, y, cols[L]); if (r() < 0.75) cv.set(x + 1, y, cols[1]); if (big || r() < 0.4) { cv.set(x, y + 1, cols[1]); if (big) { cv.set(x + 1, y + 1, cols[0]); if (r() < 0.5) cv.set(x - 1, y, cols[2]); if (r() < 0.4) cv.set(x, y - 1, cols[2]); } } } }
/* fallen leaves round the foot */
function artFallen(cv, x0, yb, c, sd) { const r = artRng(sd); for (let i = 0; i < 14; i++) { const x = x0 + (r() - 0.5) * 38 | 0, y = yb - 3 + r() * 8 | 0; if (!cv.get(x, y)) { cv.set(x, y, c[3 + (r() * 2 | 0)]); if (r() < 0.5) cv.set(x + 1, y, c[2]); } } }
function artOak(v, s) {
  const bald = s === 4; if (bald) s = 3; const cv = new PxCanvas(64, 80), O = ART_OAK[v], yb = 68;
  const BK = s === 3 && !bald ? ART_BARK_COLD : ART_BARK; artTrunk(cv, 32, yb, s === 3 ? 30 : 40, 8, s === 3 ? 4.5 : 7, BK, { seed: v, lean: O.lean, shade: s === 3 ? 0 : 14, flare: 0.3 }); artRoots(cv, 32, yb, 9, BK, 3, v === 1 ? 1.2 : 1);
  if (s === 3) { artBare(cv, O.blobs, 32 + O.lean * 0.7, 48, 30, bald ? ART_BARK : ART_BARK_COLD, v + 1, { snow: !bald }); if (!bald) artSnowFoot(cv, 29, yb + 1, 6, v); else artFallen(cv, 32, yb, artRamp(ART_LEAF.eik[2][v]), v + 77); }
  else {
    artLimb(cv, [[31, 52], [25, 45], [21, 38]], 4, 3, ART_BARK, { hi: 2, lo: 0 }); artLimb(cv, [[33, 52], [40, 46], [44, 38]], 4, 3, ART_BARK, { hi: 2, lo: 0 });
    artFoliage(cv, O.blobs, artRamp(ART_LEAF.eik[s][v]), { seed: v * 5 + 3, key: 'eik' + v });
    if (s === 0) v === 1 ? artBlossom(cv, 7, 70, artRamp('#d98bb0 #f6c3d6 #fff1f4'), 50, 1) : artBlossom(cv, v + 3, 16, artRamp('#e9e2a4 #f8f4cf #fffef0'));
    if (s === 2) artFallen(cv, 32, yb, artRamp(ART_LEAF.eik[2][v]), v + 77);
  }
  artShade(cv, 36, yb, s === 3 ? 14 : 18, s === 3 ? 4 : 5.4, v, s === 3 ? 60 : 82); return cv;
}

/* birch: slender white stem, airy crown of small leaves */
const ART_BIRCH = [
  { st: [[32, 70, 33, 14, 5, 2.4, 1.5]], blobs: [[24, 46, 7, 6, -0.4], [41, 47, 7, 6, -0.5], [18, 38, 7, 6], [46, 38, 7, 6], [32, 42, 8, 7, -0.2], [21, 29, 8, 7], [44, 29, 8, 7], [32, 32, 9, 7], [25, 19, 8, 7], [40, 20, 7, 7], [33, 11, 7, 7], [32, 23, 8, 7]] },
  { st: [[30, 70, 23, 20, 4.6, 2.2, -1], [33, 70, 43, 18, 4.4, 2.2, 1.5]], blobs: [[18, 45, 7, 6, -0.3], [46, 44, 7, 6, -0.5], [32, 45, 7, 6, -0.6], [14, 35, 7, 7], [50, 34, 7, 7], [27, 36, 8, 7], [39, 34, 8, 7], [17, 25, 7, 7], [47, 23, 8, 7], [25, 19, 8, 7], [36, 23, 8, 7], [41, 14, 7, 7]] },
  { st: [[32, 70, 30, 10, 5.2, 2.2, -1.5]], blobs: [[25, 50, 7, 6, -0.4], [39, 50, 7, 5, -0.6], [18, 42, 7, 6], [45, 41, 7, 7], [31, 44, 8, 6, -0.2], [20, 32, 8, 7], [42, 31, 8, 7], [31, 34, 8, 7], [23, 22, 8, 7], [39, 21, 8, 7], [30, 12, 8, 8], [31, 25, 7, 6]] },
];
function artBirch(v, s) {
  const bald = s === 4; if (bald) s = 3; const cv = new PxCanvas(64, 80), O = ART_BIRCH[v];
  for (const [x, yb, xt, yt, wb, wt, bend] of O.st) {
    const C = artTrunk(cv, x, yb, yt, wb, wt, ART_BARK_BIRCH, { seed: v + 2, lean: xt - x, bend, flare: 0.5, bx: 3, by: 9, shade: 0 }), r = artRng(v * 7 + x);
    for (let i = 3; i < C.length; i += 3 + (r() * 4 | 0)) { const [c, y, w] = C[i], a = Math.round(c - w / 2), n = Math.max(1, Math.round(w * (0.3 + r() * 0.4))), k = r() < 0.5 ? a : a + Math.round(w) - n; for (let j = 0; j < n; j++) cv.set(k + j, y, pxHex(i < 6 ? '#4a3d48' : '#5a4f5c')); if (r() < 0.3) cv.set(k + (n > 1 ? 1 : 0), y - 1, pxHex('#7a7080')); }
    if (s === 3) continue; for (let i = 0; i < 5; i++) { const [c, y] = C[Math.min(C.length - 1, 22 + i * 7)]; const d = i & 1 ? 1 : -1; artLimb(cv, [[c, y], [c + d * 5, y - 5], [c + d * 10, y - 7]], 1, 1, artRamp('#4a3d48 #5a4f5c #5a4f5c #5a4f5c')); }
  }
  if (s === 3) { const [x, , xt] = O.st[0]; artBare(cv, O.blobs, (x + xt) / 2, 50, 14, artRamp('#3a2f40 #5f5563 #8d8590 #c9c3c4'), v + 11, { w: 1.9, twigs: 5, droop: 0.7, snow: !bald }); if (!bald) artSnowFoot(cv, 31, 71, 5, v + 3); else artFallen(cv, 32, 70, artRamp(ART_LEAF.berk[2][0]), v + 60); }
  else { artFoliage(cv, O.blobs, artRamp(ART_LEAF.berk[s][0]), { field: artField(2.7, 2.5, 0.45, 3), seed: v * 3 + 1, kr: 1.5, rag: 0.5, base: 2.5, hole: 9, key: 'berk' + v }); if (s === 0) { const r = artRng(v + 5); for (let i = 0; i < 16; i++) { const x = 14 + r() * 36 | 0, y = 14 + r() * 36 | 0; if (cv.get(x, y) && cv.get(x, y + 3)) { cv.set(x, y, pxHex('#e9d98a')); cv.set(x, y + 1, pxHex('#c9b25a')); } } } }
  artShade(cv, 35, 70, s === 3 ? 10 : 15, s === 3 ? 3.4 : 4.6, v + 4, s === 3 ? 58 : 76); return cv;
}

/* spruce: skirts of needles, each one shaded by the one above */
const ART_PINE = [{ n: 7, w: 21, h: 60, x: 32, tilt: 0 }, { n: 6, w: 22, h: 54, x: 32, tilt: 1 }, { n: 8, w: 20, h: 66, x: 32, tilt: -1 }];
const ART_SKIRT = new Map();
function artSkirts(cv, o, ramp, snow, sd) {
  let K = ART_SKIRT.get(sd); if (!K) {
    const f = artField(2.5, 3.6, 0.45, 4), W = f.W, { n, w: HW, h: H, x: X0, yb } = o, A = cv.w * cv.h, lay = new Int8Array(A).fill(-1), tf = new Float32Array(A), vf = new Float32Array(A), rf = new Float32Array(A), uf = new Float32Array(A);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), hw = HW * Math.pow(1 - t, 0.86) + 3.2, bot = yb - 9 - (H - 14) * t, th = (H / n) * 1.75 + 2, top = bot - th, cx = X0 + (o.tilt || 0) * t * 1.6 + (hash2(i, sd + 40) - 0.5) * 1.6;
      for (let y = Math.max(0, Math.floor(top)); y <= Math.min(cv.h - 1, bot + 6); y++) for (let x = Math.max(0, Math.floor(cx - hw - 3)); x <= Math.min(cv.w - 1, cx + hw + 3); x++) {
        const q = ((y + sd * 31 + i * 7) % W) * W + (x + sd * 19 + i * 11) % W, X = x + 0.5 + f.dx[q], u = (X - cx) / hw, a = Math.abs(u); if (a > 1.04) continue; const Y = y + 0.5 + f.dy[q], r = f.rr[q];
        const low = bot + Math.cos(a * 1.45) * 3.2 + (r - 0.5) * 3.4 + ((Math.floor((X - cx) / 4.2 + 50) & 1) ? 1.1 : -0.6); if (Y > low) continue; const hi = top + Math.pow(a, 1.15) * th * 0.95; if (Y < hi) continue;
        const k = y * cv.w + x, v = clamp((Y - hi) / Math.max(3, low - hi), 0, 1); lay[k] = i; vf[k] = v; rf[k] = r; uf[k] = u; tf[k] = i === n - 1 ? 3.4 - u * 1.8 + (r - 0.5) : 0.75 + v * 3 - u * 1.25 + (r - 0.5) * 1.1;
      }
    }
    K = { lay, tf, vf, rf, uf }; ART_SKIRT.set(sd, K);
  }
  const { lay, tf, vf, rf, uf } = K, w = cv.w, h = cv.h, L = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : lay[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, l = lay[k]; if (l < 0) continue; let T = tf[k]; if (snow && vf[k] > 0.4 && rf[k] > 0.16 && T > 0.7) T = 10 + clamp(Math.round(2.9 - uf[k] * 1.9 + (vf[k] - 0.7) * 1.2 + (rf[k] - 0.5) * 1.2), 0, 4); else T = clamp(Math.round(T), 0, 5);
    const dn = L(x, y + 1); if (dn < 0 || L(x + 1, y) < 0 || dn < l) T = 0; else if (L(x - 1, y) < 0 || L(x, y - 1) < 0) T = T >= 10 ? T : Math.max(1, T - 1); cv.d[k] = T >= 10 ? ART_SNOW[T - 10] : ramp[T];
  }
  artCrumbs(cv, 40);
}
function artPine(v, s) {
  const cv = new PxCanvas(64, 84), O = { ...ART_PINE[v], yb: 74 }; artTrunk(cv, 32, 74, 56, 6, 4, ART_BARK, { seed: v + 4, shade: 12, flare: 0.5 }); artRoots(cv, 32, 74, 5, ART_BARK, 2, 0.7);
  artSkirts(cv, O, artRamp(ART_LEAF.den[s ? 1 : 0]), s === 3, v + 1);
  if (s === 3) artSnowFoot(cv, 31, 75, 5, v + 6); artShade(cv, 35, 74, 15, 4.6, v + 7, s === 3 ? 60 : 84); return cv;
}

/* ---- warm trees in the cold. s = 3: under snow, s = 4: chilled but without snow: dull, limp leaves ---- */
const ART_CHILL = { woudreus: ['#1f2b2c #34433f #4f5e4a #6d7755 #8d9163 #b0ad7c', '#2a2026 #463532 #674f3f #876c4d #a78a60 #c6ab7e'], palm: ['#303a34 #4b5743 #6b7250 #8d8f60 #aea977 #ccc597', '#3c2c2a #604834 #866843 #a88755 #c7a873 #dfc699'], acacia: ['#322f2c #4e4737 #6e6547 #8f835a #afa274 #ccc196', '#33262a #523d36 #765a45 #977957 #b69a70 #d2ba92'], ice: ['#ffffff', '#d3eafa', '#9fc8e8', '#7aa5d2'].map(pxHex) };
/* some of the leaves turn to the second colour, in patches */
function artTurned(cv, A, B, part, seed) { const f = artField(9, 7, 0.45, 40 + seed), g = artField(3.4, 3, 0.45, 9), M = new Map(); A.forEach((c, k) => M.set(c, k)); for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) { const i = y * cv.w + x, k = M.get(cv.d[i]); if (k === undefined) continue; const q = y % 96 * 96 + x % 96; if (f.rr[q] * 0.75 + g.rr[q] * 0.25 < part) cv.d[i] = B[k]; } }
/* snow on a crown that is already drawn in the ramps RS: what catches the light carries snow, high up nearly everything, low down only the tops of the clumps */
function artSnowCrown(cv, RS, y0, y1, hi, lo, seed) {
  const M = new Map(), f = artField(3, 2.4, 0.45, 21), { w, h, d } = cv; for (const R of RS) R.forEach((c, k) => M.set(c, k)); const on = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, k = M.get(d[i]); if (k === undefined) continue; const r = f.rr[(y + seed * 13) % 96 * 96 + (x + seed * 29) % 96] - 0.5, th = lerp(hi, lo, clamp((y - y0) / (y1 - y0), 0, 1)) + r * 1.3; if (k < th) continue; on[i] = 1; d[i] = ART_SNOW[clamp(Math.round(k * 0.72 + 0.85 + r * 0.9 - (y - y0) / (y1 - y0) * 0.5), 1, 4)]; }
  for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!on[i] || d[i - w]) continue; d[i - w] = ART_SNOW[4]; d[i] = ART_SNOW[4]; if (y > 1 && y < (y0 * 2 + y1) / 3 && hash2(x >> 1, seed) < 0.6) d[i - 2 * w] = ART_SNOW[4]; }
  const snowy = c => c === ART_SNOW[4] || c === ART_SNOW[3] || c === ART_SNOW[2], ed = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, k = M.get(d[i]); if (k === undefined || k > 2 || (d[i - 1] && d[i + 1] && d[i - w] && d[i + w])) continue; let n = 0; for (let a = -2; a < 3; a++) for (let b = -1; b < 3; b++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h && snowy(d[Y * w + X])) n++; } if (n > 3) ed.push(i, n > 7 ? 2 : 1); }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, k = M.get(d[i]); if (k === undefined || k > 2) continue; let n = 0; for (const a of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) if (snowy(d[i + a])) n++; if (n > 4) ed.push(i, 2); }
  for (let k = 0; k < ed.length; k += 2) d[ed[k]] = ART_SNOW[ed[k + 1]]; for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; if (snowy(d[i]) && (!d[i + 1] || !d[i + w])) d[i] = ART_SNOW[1]; }
}
/* an icicle, thick at the top */
function artIcicle(cv, x, y, l, wide) { const C = ART_CHILL.ice; for (let k = 0; k < l; k++) { const t = k / l; cv.set(x, y + k, C[t < 0.35 ? 0 : t < 0.75 ? 1 : 2]); if (wide && t < 0.55 && !cv.get(x + 1, y + k)) cv.set(x + 1, y + k, C[2]); } }
/* a cap of snow on everything that is flat at the top */
function artSnowCap(cv, n, seed, y1 = 999) { const o = [], top = (x, y) => { for (let j = y - 4; j <= y + 4; j++) if (cv.get(x, j) >>> 24 === 255 && !(cv.get(x, j - 1) >>> 24)) return j; return null; }; for (let y = 1; y < Math.min(cv.h, y1); y++) for (let x = 1; x < cv.w - 1; x++) { if (cv.get(x, y) >>> 24 !== 255 || cv.get(x, y - 1)) continue; const a = top(x - 1, y), b = top(x + 1, y), sl = Math.max(a === null ? 9 : Math.abs(a - y), b === null ? 9 : Math.abs(b - y)); if (sl > 2 && (a === null) === (b === null)) continue; o.push([x, y, sl]); } for (const [x, y, sl] of o) { const m = n - (sl > 1 ? 1 : 0) + (hash2(x >> 1, seed) < 0.4 ? 1 : 0); if (sl < 2) cv.set(x, y - 1, ART_SNOW[4]); for (let k = 0; k < m; k++) if (cv.get(x, y + k) >>> 24 === 255) cv.set(x, y + k, ART_SNOW[k === m - 1 ? 2 : k > m - 3 ? 3 : 4]); } }

/* palm: ringed stem, arching fronds with a saw-toothed lower edge */
const ART_PALM = [
  { p: [[27, 72], [26, 56], [30, 40], [37, 26]], f: [[-62, 21, 0.95, 1], [-118, 21, 0.95, 1], [-90, 15, 0.9, 1], [-160, 25, 0.62], [-22, 24, 0.66], [-138, 23, 1.2], [-44, 23, 1.2], [165, 18, 0.9], [18, 18, 0.95], [-112, 13, 2.1]] },
  { p: [[36, 72], [38, 58], [35, 42], [27, 28]], f: [[-70, 20, 0.9, 1], [-124, 21, 0.95, 1], [-96, 14, 0.8, 1], [-155, 23, 0.7], [-18, 25, 0.6], [-134, 21, 1.3], [-46, 24, 1.15], [172, 17, 0.95], [10, 19, 0.9], [-70, 13, 2.1]] },
  { p: [[31, 72], [33, 56], [33, 38], [31, 20]], f: [[-58, 20, 0.95, 1], [-122, 20, 0.95, 1], [-92, 13, 0.8, 1], [-163, 24, 0.68], [-17, 24, 0.66], [-140, 23, 1.15], [-40, 23, 1.15], [168, 19, 1.0], [12, 19, 1.0], [-104, 12, 2.3], [-78, 12, 2.3]] },
];
function artFrond(cv, x, y, deg, L, g, ramp, back, o = {}) {
  const a = deg * Math.PI / 180, N = Math.ceil(L * 1.5), side = Math.cos(a) < -0.05 ? -1 : 1, lit = side < 0 ? 0.6 : -0.1, P = []; for (let i = 0; i <= N; i++) { const t = i / N; P.push([x + Math.cos(a) * L * t * (1 - 0.12 * t * t), y + (Math.sin(a) * 0.85 * t + g * t * t) * L]); }
  for (let i = N; i >= 1; i--) {
    const t = i / N, [X, Y] = P[i], dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dy) || 1; let nx = -dy / l * side, ny = dx / l * side; if (ny < 0) { nx = -nx; ny = -ny; } nx = nx * 0.6 + side * 0.25; ny = ny * 0.75 + 0.45;
    const saw = (Math.floor(i * L / N / 1.5) & 1) ? 1 : 0.62, W = (Math.sin(Math.pow(t, 0.62) * Math.PI * 0.97) * L * 0.27 * (o.wide || 1) + 0.9) * saw;
    for (let k = 0; k <= W; k += 0.5) { const T = (back ? 1.4 : 3.1) + lit - k / (L * 0.27) * 2.1 - (saw < 1 && k > W * 0.55 ? 0.6 : 0); cv.set(Math.floor(X + nx * k), Math.floor(Y + ny * k), ramp[clamp(Math.round(T), 0, 5)]); }
    if (t > 0.06 && t < 0.92) cv.set(Math.floor(X - nx * 0.6), Math.floor(Y - 1), ramp[clamp((back ? 2 : 4) + (side < 0 ? 1 : 0) - (t > 0.6 ? 1 : 0), 0, 5)]);
    if (o.snow && t < 0.9) { const X0 = Math.floor(X), Y0 = Math.floor(Y), n = (t < 0.15 ? 2 : t < 0.7 ? 3 : 2) - (back ? 1 : 0), dn = back ? 1 : 0; for (let k = 0; k < n; k++) cv.set(X0, Y0 - n + 1 + k, ART_SNOW[clamp((k === 0 ? 4 : k === n - 1 ? 3 : 4) - dn - (side > 0 && k ? 1 : 0), 0, 4)]); if (hash2(i, L) < 0.45 && t > 0.15) cv.set(X0 + (side > 0 ? 0 : 1), Y0 + 1, ART_SNOW[2 - dn]); }
  }
}
function artPalm(v, s = 0) {
  const cv = new PxCanvas(80, 84), O = ART_PALM[v], R = artRamp(s ? ART_CHILL.palm[0] : ART_LEAF.palm[0]), R2 = s ? artRamp(ART_CHILL.palm[1]) : R, P = O.p.map(p => [p[0] + 7, p[1]]), top = P[3], fr = (f, i, back) => artFrond(cv, top[0], top[1], f[0], f[1] * (s ? 0.94 : 1), s ? f[2] * 0.95 + (s === 3 ? 0.34 : 0.5) : f[2], (i + v) % 5 < (s === 4 ? 3 : 1) ? R2 : R, back, s ? { snow: s === 3, wide: s === 4 ? 0.8 : 0.9 } : {});
  const S = artLimb(cv, P, 5.6, 3.4, ART_BARK_PALM, { hi: 4, lo: 1, ret: 1 }); for (let i = 4; i < S.length; i += 6) { const [x, y] = S[i], w = 5.6 - 2.2 * i / S.length; for (let k = -Math.ceil(w / 2); k <= w / 2; k++) if (cv.get(Math.floor(x + k), Math.floor(y))) cv.set(Math.floor(x + k), Math.floor(y), ART_BARK_PALM[k < -w * 0.2 ? 2 : k < w * 0.2 ? 1 : 0]); }
  artRoots(cv, P[0][0], P[0][1], 6, ART_BARK_PALM, 3, 0.6);
  O.f.forEach((f, i) => { if (f[3]) fr(f, i, 1); });
  for (const [dx, dy] of [[-3, 3], [2.6, 3], [0, 5]]) cv.ell(top[0] + dx, top[1] + dy, 2.2, 2.2, (x, y, a, b) => pxHex(a + b < -0.4 ? '#c08a58' : a + b > 0.5 ? '#3a2430' : '#7d5542'));
  O.f.forEach((f, i) => { if (!f[3]) fr(f, i, 0); });
  if (s === 3) { cv.ell(top[0], top[1] - 2, 5, 2.8, (x, y, a, b) => ART_SNOW[a + b < 0.2 ? 4 : 3]); artSnowFoot(cv, P[0][0] - 1, 73, 6, v + 8); }
  artRim(cv, 60, 0.6); artShade(cv, P[0][0] + 5, 72, 16, 4.4, v + 9, 76); return [cv, P[0][0], 72];
}
/* thin dark rim on the lower and right side only */
function artRim(cv, y1 = 999, k = 0.55) { const o = []; for (let y = 0; y < Math.min(cv.h, y1); y++) for (let x = 0; x < cv.w; x++) { if (cv.get(x, y)) continue; const a = cv.get(x, y - 1), b = cv.get(x - 1, y), c = a >>> 24 === 255 ? a : b >>> 24 === 255 ? b : 0; if (c) o.push(x, y, pxMix(c, PX_INK, k)); } for (let i = 0; i < o.length; i += 3) cv.set(o[i], o[i + 1], o[i + 2]); }

/* jungle giant: pale stem on buttress roots, high crown, lianas and bright flowers */
const ART_GIANT = [
  { x: 32, lean: 1, blobs: [[20, 34, 9, 6, -0.6], [44, 35, 9, 6, -0.7], [32, 37, 10, 6, -0.8], [13, 26, 8, 7], [51, 26, 8, 7], [31, 29, 11, 7], [18, 18, 10, 8], [46, 18, 10, 8], [32, 21, 11, 8], [26, 11, 10, 7], [39, 11, 9, 7]] },
  { x: 32, lean: -1, blobs: [[23, 37, 9, 6, -0.6], [42, 38, 9, 6, -0.8], [14, 30, 8, 7], [50, 31, 8, 7], [32, 32, 11, 7], [20, 23, 10, 7], [45, 23, 10, 8], [31, 17, 11, 8], [22, 13, 8, 6], [41, 12, 9, 7]] },
  { x: 32, lean: 0, blobs: [[17, 32, 9, 6, -0.5], [47, 32, 9, 6, -0.8], [32, 36, 11, 6, -0.8], [11, 24, 7, 6], [53, 24, 7, 6], [24, 26, 11, 8], [41, 26, 11, 8], [18, 16, 9, 7], [46, 16, 9, 7], [32, 14, 12, 8]] },
];
function artGiant(v, s = 0) {
  const cv = new PxCanvas(64, 88), O = ART_GIANT[v], R = artRamp(s ? ART_CHILL.woudreus[0] : ART_LEAF.woudreus[v]), R2 = artRamp(ART_CHILL.woudreus[1]), B = s === 3 ? ART_BARK_COLD : ART_BARK_GREY, r = artRng(v * 17 + 3);
  artTrunk(cv, 32, 76, 30, 8, 6, B, { seed: v + 6, lean: O.lean, shade: 18, flare: 0.6, by: 8 });
  for (const [a, b, c] of [[-1, 9, 14], [1, 9, 13], [0.3, 3, 10]]) for (let k = 0; k < 3; k++) artLimb(cv, [[32 + a * 2.5, 76 - c + k * 3], [32 + a * (4 + k), 72 - 2], [32 + a * (b + 1 - k * 0.5), 76 + (Math.abs(a) < 0.5 ? 2 : 0.5)]], 2.4, 1.8, B, { hi: a < 0 ? 4 : 3, lo: a < 0 ? 2 : 1 });
  artLimb(cv, [[32, 44], [24, 37], [18, 30]], 3.4, 2.4, B, { hi: 2, lo: 0 }); artLimb(cv, [[33, 45], [41, 38], [47, 31]], 3.4, 2.4, B, { hi: 1, lo: 0 });
  artFoliage(cv, O.blobs, R, { field: artField(4.4, 3.4, 0.42, 6), seed: v * 7 + 2, kr: 1.3 });
  if (s) { artTurned(cv, R, R2, s === 4 ? 0.52 : 0.26, v); if (s === 3) artSnowCrown(cv, [R, R2], 8, 40, 0.7, 3.4, v); }
  if (s) for (let x = 7; x < 58; x++) { let y = 46; while (y > 14 && !(cv.get(x, y) >>> 24)) y--; if (y < 20 || y > 44 || Math.abs(x - 32) < 6) continue; const q = hash2(x, v + 50); if (s === 3) { if (q < 0.34) artIcicle(cv, x, y + 1, 2 + (q * 12 | 0), q < 0.16); } else if (q < 0.42) { const l = 2 + (q * 11 | 0); for (let k = 1; k <= l; k++) if (!cv.get(x, y + k)) cv.set(x, y + k, (q < 0.24 ? R2 : R)[k === l ? 3 : k & 1 ? 1 : 2]); } }
  for (let i = 0; i < 7; i++) { const x = 13 + i * 6 + (r() * 4 | 0); let y = 26; while (y < 60 && (cv.get(x, y) >>> 24)) y++; if (y > 50) continue; const l = 5 + r() * 13 | 0; for (let k = 0; k < l; k++) { const X = x + (Math.sin(k * 0.5 + i) > 0.72 ? 1 : 0), Q = s ? R2 : R; if (!cv.get(X, y + k)) cv.set(X, y + k, Q[k > l - 3 ? 3 : 1]); if (k % 4 === 2 && !cv.get(X + 1, y + k)) cv.set(X + 1, y + k, s === 3 ? ART_CHILL.ice[1] : Q[2]); } if (s === 3) artIcicle(cv, x, y + l, 4 + (i % 3), 1); }
  if (s === 3) artSnowFoot(cv, 31, 77, 11, v + 2); if (!s) artBlossom(cv, v + 21, 7, v === 1 ? artRamp('#a8437a #e06aa0 #f9b3cf') : v ? artRamp('#c8622c #f29a3c #fbd36a') : artRamp('#a52a3c #e04848 #f98a70'), 36, 0);
  artShade(cv, 37, 76, 19, 5.4, v + 12, 86); return cv;
}

/* acacia: flat layered umbrella on forked limbs */
const ART_ACACIA = [
  { blobs: [[20, 30, 12, 4.2, -0.6], [46, 29, 11, 4.4, -0.7], [33, 26, 15, 5, -0.2], [16, 23, 10, 5, -0.1], [47, 20, 11, 5.2], [25, 18, 13, 5.2], [37, 14, 13, 5.4]], fork: 50, l: [[18, 28], [27, 23], [38, 21], [47, 27]] },
  { blobs: [[43, 33, 11, 4, -0.6], [18, 30, 12, 4.4, -0.5], [47, 24, 11, 4.8], [30, 25, 13, 4.8, -0.2], [19, 20, 12, 5], [35, 15, 14, 5.6]], fork: 52, l: [[17, 29], [26, 24], [38, 23], [46, 31]] },
  { blobs: [[20, 31, 10, 4, -0.6], [38, 29, 12, 4.4, -0.6], [51, 25, 8, 4], [14, 23, 9, 4.6], [30, 22, 14, 5, -0.1], [45, 18, 11, 5], [26, 15, 13, 5.4]], fork: 48, l: [[17, 28], [29, 24], [40, 22], [50, 25]] },
];
function artAcacia(v, s = 0) {
  const cv = new PxCanvas(72, 72), O = ART_ACACIA[v], R = artRamp(s ? ART_CHILL.acacia[0] : ART_LEAF.acacia[0]), R2 = artRamp(ART_CHILL.acacia[1]), B = s === 3 ? ART_BARK_COLD : ART_BARK, ln = [1, -2, 2][v]; artTrunk(cv, 32, 60, O.fork, 6, 5, B, { seed: v + 9, lean: ln * 0.3, flare: 0.5 }); artRoots(cv, 32, 60, 6, B, 3, 0.8);
  for (const [x, y] of O.l) artLimb(cv, [[32 + ln * 0.3, O.fork + 1], [32 + (x - 32) * 0.4, O.fork - (O.fork - y) * 0.55], [x, y]], 3.2, 1.8, B, { hi: x < 32 ? 4 : 3, lo: 1, keep: 1 });
  artFoliage(cv, O.blobs, R, { field: artField(3.6, 2.2, 0.45, 8), seed: v * 9 + 4, kr: 1.4, rag: s === 4 ? 0.7 : 0.4, kb: 2.7, hole: s === 4 ? 0 : 999 });
  if (s) { artTurned(cv, R, R2, s === 4 ? 0.5 : 0.3, v + 5); if (s === 3) { artSnowCrown(cv, [R, R2], 8, 36, 0.9, 2.9, v + 3); for (let x = 6; x < 62; x++) { let y = 42; while (y > 10 && !(cv.get(x, y) >>> 24)) y--; const q = hash2(x, v + 70); if (q < 0.2 && y > 12 && y < 38) artIcicle(cv, x, y + 1, 2 + (q * 12 | 0), 0); } artSnowFoot(cv, 31, 61, 7, v + 4); } }
  artShade(cv, 36, 60, 19, 5, v + 15, 70); return cv;
}

/* willow: gnarled stem under curtains of hanging twigs */
const ART_WILLOW = [{ dom: [[20, 22, 11, 9], [44, 23, 11, 9], [32, 16, 13, 10]], w: 23, lo: 58 }, { dom: [[18, 24, 10, 9], [45, 21, 11, 10], [30, 17, 12, 9]], w: 23, lo: 60 }, { dom: [[21, 20, 12, 9], [46, 25, 10, 8], [34, 15, 12, 9]], w: 23, lo: 56 }];
function artWillow(v, s) {
  const bald = s === 4; if (bald) s = 3; const cv = new PxCanvas(64, 80), O = ART_WILLOW[v], B = ART_BARK_GREY, r = artRng(v * 23 + 2), yb = 68, R = artRamp(ART_LEAF.wilg[s === 3 ? 1 : s][0]);
  const strand = (x, y0, y1, k, ph) => { for (let y = y0; y <= y1; y++) { const X = Math.round(x + Math.sin((y - y0) * 0.13 + ph) * 0.8), t = (y - y0) / (y1 - y0 + 1), T = k - (x - 32) / 23 * 0.9 - t * 0.7 + (((y + ph * 9 | 0) % 5) < 2 ? 0.7 : -0.2); cv.set(X, y, R[clamp(Math.round(T), 0, 5)]); if (((y + ph * 7 | 0) % 4) < 2 && y < y1 - 1) cv.set(X + 1, y, R[clamp(Math.round(T - 0.9), 0, 5)]); } };
  const domeY = x => { let m = 99; for (const [a, b, c, d] of O.dom) { const u = (x - a) / c; if (Math.abs(u) < 1) m = Math.min(m, b - d * Math.sqrt(1 - u * u)); } return m; };
  if (s < 3) for (let i = 0; i < 26; i++) { const x = 32 + (i / 25 - 0.5) * 2 * (O.w - 1) + r() - 0.5; if (Math.abs(x - 32) < 4.5) continue; strand(x, Math.max(20, domeY(x) + 6) | 0, O.lo - 6 - r() * 8 - (Math.abs(x - 32) < 10 ? 6 : 0) | 0, 0.9, r() * 6); }
  artTrunk(cv, 32, yb, s === 3 ? 34 : 24, 10, 8, B, { seed: v + 3, lean: [1, -1.5, 1.5][v], bend: [-1.5, 1.5, -1][v], shade: s === 3 ? 0 : 22, flare: 0.3 }); artRoots(cv, 32, yb, 11, B, 3, 1.1); cv.ell(33, 54, 1.6, 2.4, B[0]);
  if (s === 3) {
    const tw = artRamp('#5d4c4a #7d6a58 #9a855f #b39d6c'), str = (x, y0, y1, c, ph) => { for (let y = y0; y <= y1; y++) { const X = Math.round(x + Math.sin((y - y0) * 0.13 + ph) * 0.9); if (!cv.get(X, y)) cv.set(X, y, c); } };
    for (const [x, y, w] of [[12, 27, 2.6], [20, 17, 3], [30, 12, 2.6], [41, 14, 3], [52, 25, 2.6], [26, 21, 2.2], [46, 22, 2.2]]) { const S = artLimb(cv, [[32, 40], [32 + (x - 32) * 0.35, y + 11], [x, y]], w + 0.8, 1.4, B, { hi: x < 32 ? 4 : 3, lo: 1, keep: 1, thin: 2, ret: 1 }); S.forEach(([X, Y], i) => { if (i < 5) return; const q = Math.floor(X), p = Math.floor(Y - 1.7 + i / S.length); if (!bald && !cv.get(q, p) && cv.get(q, p + 1)) cv.set(q, p, ART_SNOW[4]); }); }
    for (let i = 0; i < 34; i++) { const x = 32 + (i / 33 - 0.5) * 46 + (r() - 0.5) * 1.6, m = Math.abs(x - 32), y0 = Math.max(12, domeY(x) + 1 + (i % 3) * 4), y1 = (m < 9 ? 30 + r() * 8 : O.lo - 2 - r() * 16); if (y0 > 45) continue; str(x, y0 | 0, y1 | 0, tw[clamp((r() * 2 | 0) + (x < 30 ? 1 : 0) + (i % 3 ? 0 : 1), 0, 3)], r() * 6); if ((i % 3 === 0 || r() < 0.4) && !bald) { cv.set(Math.round(x), (y0 | 0) - 1, ART_SNOW[4]); cv.set(Math.round(x) + 1, y0 | 0, ART_SNOW[3]); } }
    if (!bald) artSnowFoot(cv, 29, yb + 1, 7, v + 5);
  } else {
    artFoliage(cv, O.dom, R, { field: artField(2.5, 6, 0.45, 12), seed: v * 4 + 6, kr: 1.3, kb: 2.2, rag: 0.15, key: 'wilg' + v });
    for (let i = 0; i < 24; i++) { const x = 32 + (i / 23 - 0.5) * 2 * O.w + (r() - 0.5) * 1.4, y0 = Math.max(14, domeY(x) + 3 + r() * 6), m = Math.abs(x - 32); if (y0 > 60) continue; strand(x, y0 | 0, (m < 9 ? 34 + r() * 9 : O.lo - r() * 12) | 0, 3 + r() * 1.2, r() * 6); }
  }
  artRim(cv, 66, 0.5); artShade(cv, 36, yb, 20, 5.4, v + 18, s === 3 ? 56 : 80); return cv;
}

/* cacti: a column with arms, a cluster of barrels, a prickly pear */
function artCactus(v, s = 0) {
  const cv = new PxCanvas(36, 46), R = s === 3 ? artRamp('#1f3a42 #305a58 #4a7d6a #72a284 #a2c69e #d2e5c6') : s ? artRamp('#2f2c36 #4a4a48 #676b58 #868565 #a69e78 #c4b896') : ART_CACTUS, yb = 40, pink = artRamp('#a83a6e #e8679a #ffc3d8');
  const col = (pts, w) => { const N = 60; for (let i = 0; i <= N; i++) { const t = i / N * (pts.length - 1), k = Math.min(pts.length - 2, t | 0), f = t - k, x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f; cv.ell(x, y, w / 2, w / 2, (X, Y) => { const u = (X + 0.5 - x) / (w / 2); return R[clamp(Math.round(3.1 - u * 1.9 - ((X & 1) ? 0.7 : 0)), 0, 5)]; }); } };
  if (v === 0) { col([[9, 25], [9, 18]], 5); col([[17, 28], [11, 28], [9, 25]], 4); col([[27, 21], [27, 13]], 5); col([[18, 25], [25, 25], [27, 21]], 4); col([[18, yb - 3], [18, 8]], 8); for (const [x, y] of [[15, 14], [18, 19], [15, 24], [19, 30], [16, 34], [20, 12], [9, 20], [27, 17]]) cv.set(x, y, R[5]); if (!s) { cv.set(18, 4, pink[2]); cv.set(17, 4, pink[1]); cv.set(19, 4, pink[1]); cv.set(18, 3, pink[1]); } }
  else if (v === 1) { const bar = (x, y, rx, ry) => cv.ell(x, y, rx, ry, (X, Y, a, b) => { const rib = Math.sin((a / Math.sqrt(Math.max(0.15, 1 - b * b * 0.8))) * 6.5); return R[clamp(Math.round(2.6 - a * 1.5 - b * 1.1 + (rib > 0.35 ? 0.8 : rib < -0.45 ? -0.9 : 0)), 0, 5)]; }); bar(24, 31, 7, 7.5); bar(11, 30, 8, 9); bar(19, 37, 5, 4.6); if (!s) for (const [x, y] of [[11, 21], [24, 24], [18, 33]]) { cv.set(x, y - 1, pink[2]); cv.set(x - 1, y, pink[1]); cv.set(x + 1, y, pink[1]); cv.set(x, y, pink[0]); } }
  else { const pad = (x, y, rx, ry, k) => { cv.ell(x, y, rx, ry, (X, Y, a, b) => R[clamp(Math.round(2.9 + k - a * 1.3 - b * 1 + (((X * 3 + Y * 5) % 7) === 0 ? 1.3 : 0)), 0, 5)]); }; pad(18, 34, 6, 7, -0.4); pad(9, 25, 5.4, 6.4, 0); pad(26, 24, 5.6, 6.6, -0.5); pad(17, 20, 5.6, 6.6, 0.2); pad(25, 12, 4.6, 5.6, 0); pad(8, 14, 4.4, 5.4, 0.3); const red = s ? artRamp('#33262e #5a4440 #7a6050') : artRamp('#7a2140 #c43a4a #f28a6a'); if (s !== 3) for (const [x, y] of [[8, 8], [12, 9], [25, 6], [29, 8], [17, 13], [30, 18]]) { cv.set(x, y, red[2]); cv.set(x, y + 1, red[1]); cv.set(x + 1, y + 1, red[0]); cv.set(x + 1, y, red[1]); } }
  if (s === 4) { const T = artField(5, 4, 0.45, 33); for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) { const c = cv.get(x, y), k = R.indexOf(c); if (k >= 0 && T.rr[(y + v * 20) % 96 * 96 + x] < 0.4) cv.set(x, y, pxMix(c, pxHex('#7a4a58'), 0.38)); } }
  if (s === 3) artSnowCap(cv, 3, v);
  cv.outline(0.6, 0.35); if (s === 3) artSnowFoot(cv, 17, yb + 1, v === 1 ? 13 : 8, v + 9); artShade(cv, 20, yb, 12, 3.4, v + 30, 70); return cv;
}

/* young trees */
const ART_YOUNGFIR = ['......0', '.....040', '.....0310', '....04320', '....043210', '...0044320', '....0332100', '...04432210', '..0444332110', '...003322100', '..04443322110', '.0444433221110', '..00300330000', '......ab', '......ab', '.....aabb'];
const ART_SNOWFIR = ['......w', '.....0w0', '.....wvu0', '....0wvu0', '....043210', '...0wwvu20', '....0wvvu00', '...04332210', '..0wwwvvuu10', '...0wwvvu100', '..04433322110', '.0wwwwvvvuuu10', '..00w0vv00u00', '......ab', '......ab', '....wwwvvu'];
function artSapling(kind, s) {
  const bald = s === 4; if (bald) s = 3; const cv = new PxCanvas(24, 26), yb = 21;
  if (kind) { const f = artRamp(ART_LEAF.den[s ? 1 : 0]), M = s === 3 ? ART_SNOWFIR : ART_YOUNGFIR, p = { a: ART_BARK[3], b: ART_BARK[1], w: ART_SNOW[4], v: ART_SNOW[3], u: ART_SNOW[1] }; for (let i = 0; i < 6; i++) p[i] = f[i]; cv.map(M, p, 5, yb - 16); }
  else { artLimb(cv, [[12, yb], [12, yb - 6], [12.4, yb - 12]], 1.8, 1, ART_BARK, { hi: 3, lo: 1, thin: 2 }); if (s === 3) { for (const [a, b] of [[8, 9], [16, 8], [10, 6], [14, 5]]) { artLimb(cv, [[12, 13], [(12 + a) / 2, b + 2], [a, b]], 1, 1, [ART_BARK[1], ART_BARK[2], ART_BARK[2], ART_BARK[2]]); if (!bald) cv.set(a, b - 1, ART_SNOW[4]); } } else artFoliage(cv, [[9, 12, 4, 3.6], [15, 12, 4, 3.6], [12, 7, 4.6, 4.4]], artRamp(ART_LEAF.eik[s][s === 2 ? 0 : 1]), { field: artField(2.6, 2.4, 0.42, 2), seed: 3 + s, kr: 1.1 }); }
  if (s === 3 && !bald) artSnowFoot(cv, 11, yb + 1, 3, s); artShade(cv, 13, yb, 6, 2, 3, 66); return cv;
}

/* the work in small steps, so a loading bar can move in between */
function artNature(add) {
  const put = (n, a) => add(n, a[0], a[1], a[2]), J = [];
  for (let v = 0; v < 3; v++) J.push(() => {
    for (let s = 0; s < 5; s++) { add(`tree_eik_${v}_${s}`, artOak(v, s), 32, 68); add(`tree_berk_${v}_${s}`, artBirch(v, s), 32, 70); add(`tree_wilg_${v}_${s}`, artWillow(v, s), 32, 68); if (s === 2 || s === 4) add.alias(`tree_den_${v}_${s}`, `tree_den_${v}_1`); else add(`tree_den_${v}_${s}`, artPine(v, s), 32, 74); }
    put(`tree_palm_${v}_0`, artPalm(v)); add(`tree_woudreus_${v}_0`, artGiant(v), 32, 76); add(`tree_acacia_${v}_0`, artAcacia(v), 32, 60); add(`tree_cactus_${v}_0`, artCactus(v), 18, 40);
    for (const k of ['palm', 'woudreus', 'acacia', 'cactus']) for (let s = 1; s < 3; s++) add.alias(`tree_${k}_${v}_${s}`, `tree_${k}_${v}_0`);
    for (const s of [3, 4]) { put(`tree_palm_${v}_${s}`, artPalm(v, s)); add(`tree_woudreus_${v}_${s}`, artGiant(v, s), 32, 76); add(`tree_acacia_${v}_${s}`, artAcacia(v, s), 32, 60); add(`tree_cactus_${v}_${s}`, artCactus(v, s), 18, 40); }
  });
  J.push(() => {
    for (let s = 0; s < 5; s++) { add(`sapling_loof_${s}`, artSapling(0, s), 12, 21); if (s < 4) add(`sapling_naald_${s}`, artSapling(1, s), 12, 21); } add.alias('sapling_naald_4', 'sapling_naald_1');
    for (let i = 0; i < 2; i++) { put('stump_' + i, artStump(i)); put('mush_' + i, artMush(i)); put('iron_' + i, artOre(0, i)); put('gold_' + i, artOre(1, i)); put('reed_' + i, artReed(i)); put('reed_' + (i + 2), artReed(i, 1)); for (let j = 0; j < 3; j++) put(`bush_${i}_${j}`, artBush(i, j)); }
    for (let i = 0; i < 3; i++) { put('rock_' + i, artBoulder(i)); put('grave_' + i, artGrave(i)); put('ruin_' + i, artRuin(i)); put('burnt_' + i, artBurnt(i)); put('debris_' + i, artDebris(i)); } for (let i = 0; i < 4; i++) put('flower_' + i, artFlower(i)); artDeco(add);
  });
  for (let z = 0; z < 3; z++) J.push(() => { for (let v = 0; v < 3; v++) { const g = artMountView(artMountGeo(z, v)); for (let c = 0; c < 2; c++) put(`mount_${z}_${v}_${c}`, artMount(z, v, c, g)); put(`mount_${z}_${v}_2`, artMesa(z, v)); } });
  J.push(() => { const g = artVolcanoGeo(), a = artVolcano(g, 0), b = artVolcano(g, 1); put('volcano_0', a); add('volcano_1', b[0], b[1], b[2], null, b[3]); }); return J;
}

/* ------------------------------------------------------------------ ground textures
   256 x 256 art pixels (8 x 8 tiles) per kind of ground, seamless. First quiet patches in a few close tones with
   organic edges, then small hand-shaped marks: blades, leaves, ripples, pebbles, cracks. */
const AGS = 256, AGM = 255;
/* smooth random hills that wrap around, n bumps across, values 0..1 */
function artHills(n, seed) {
  const r = artRng(seed * 97 + 3), g = new Float32Array(n * n), o = new Float32Array(AGS * AGS), k = n / AGS, xi = new Uint16Array(AGS), xj = new Uint16Array(AGS), xt = new Float32Array(AGS); for (let i = 0; i < g.length; i++) g[i] = r();
  for (let x = 0; x < AGS; x++) { const f = x * k, i = Math.floor(f), t = f - i; xi[x] = i % n; xj[x] = (i + 1) % n; xt[x] = t * t * (3 - 2 * t); }
  for (let y = 0; y < AGS; y++) { const a = xi[y] * n, b = xj[y] * n, v = xt[y]; for (let x = 0; x < AGS; x++) { const i = xi[x], j = xj[x], u = xt[x], p = g[a + i] + (g[a + j] - g[a + i]) * u, q = g[b + i] + (g[b + j] - g[b + i]) * u; o[y * AGS + x] = p + (q - p) * v; } }
  return o;
}
/* two sizes of hills added up, so no square grid shows through */
function artHills2(n, m, seed) { const a = artHills(n, seed), b = artHills(m, seed + 20), o = new Float32Array(AGS * AGS); for (let i = 0; i < o.length; i++) { const v = (a[i] - 0.5) * 0.85 + (b[(i + 9293) & (AGS * AGS - 1)] - 0.5) * 0.7 + 0.5; o[i] = v < 0 ? 0 : v > 1 ? 1 : v; } return o; }
/* leaf cells on the 256 grid: id border flags, random per cell and the index of the cell centre */
const ART_GCELL = new Map();
function artGCells(sx, sy, jit, seed) {   // small cells are made on a quarter of the tile and laid four times: nobody sees that, and it saves time
  const key = [sx, sy, jit, seed].join(); let c = ART_GCELL.get(key); if (c) return c; const P = sx > 9 ? AGS : AGS / 2, nx = Math.round(P / sx), ny = Math.round(P / sy) & ~1, gx = P / nx, gy = P / ny, r = artRng(seed * 7919 + 13), Nx = nx + 4, N = Nx * (ny + 2), px = new Float32Array(nx * ny), py = new Float32Array(nx * ny), pr = new Float32Array(nx * ny), qx = new Float32Array(N), qy = new Float32Array(N), qk = new Uint16Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; px[k] = (i + 0.5 + (j & 1) * 0.5 + (r() - 0.5) * 2 * jit) * gx; py[k] = (j + 0.5 + (r() - 0.5) * 2 * jit) * gy; pr[k] = r(); }
  for (let j = 0; j < ny + 2; j++) for (let i = 0; i < Nx; i++) { const J = j - 1, I = i - 2, k = ((J + ny) % ny) * nx + (I + nx) % nx, q = j * Nx + i; qk[q] = k; qx[q] = px[k] + Math.floor(I / nx) * P; qy[q] = py[k] + Math.floor(J / ny) * P; }
  const rep = AGS / P, nc = nx * ny, id = new Uint16Array(AGS * AGS), q0 = new Int32Array(nc * rep * rep), rr = new Float32Array(nc * rep * rep), ix = 1 / gx, iy = 1 / gy;
  for (let oy = 0, m = 0; oy < rep; oy++) for (let ox = 0; ox < rep; ox++, m++) for (let k = 0; k < nc; k++) { q0[m * nc + k] = ((Math.floor(py[k]) + oy * P & AGM) << 8) | (Math.floor(px[k]) + ox * P & AGM); rr[m * nc + k] = pr[k]; }
  for (let y = 0; y < P; y++) { const Y = y + 0.5, cj = (Y * iy) | 0; for (let x = 0; x < P; x++) { const X = x + 0.5, c0 = (X * ix) | 0; let b = 1e9, bk = 0; for (let j = cj; j < cj + 3; j++) for (let q = j * Nx + c0, e = q + 4; q < e; q++) { const u = (qx[q] - X) * ix, v = (qy[q] - Y) * iy, d = u * u + v * v; if (d < b) { b = d; bk = q; } } const K = qk[bk], ex = qx[bk] >= P ? 1 : qx[bk] < 0 ? -1 : 0, ey = qy[bk] >= P ? 1 : qy[bk] < 0 ? -1 : 0; for (let oy = 0; oy < rep; oy++) for (let ox = 0; ox < rep; ox++) id[((y + oy * P) << 8) | (x + ox * P)] = ((oy + ey + rep) % rep * rep + (ox + ex + rep) % rep) * nc + K; } }
  c = { id, q: q0, rr, n: q0.length }; ART_GCELL.set(key, c); return c;
}
function buildGround() {
  const size = AGS, layers = 20, A = AGS * AGS, px = new Uint8Array(A * 4 * layers), all = new Uint32Array(px.buffer), big = artHills2(4, 7, 1), mid = artHills2(11, 18, 2), fin = artHills(34, 3), C1 = artGCells(4.6, 3.6, 0.45, 1), C2 = artGCells(3, 2.6, 0.45, 2);
  let d, r, L; const set = (x, y, c) => { d[((y & AGM) << 8) | (x & AGM)] = c; }, get = (x, y) => d[((y & AGM) << 8) | (x & AGM)];
  /* paint whole cells: f(centre, random) gives a colour, or 0 to leave it */
  const tab = new Uint32Array(20000), cells = (c, f) => { let some = 0; for (let k = 0; k < c.n; k++) { tab[k] = f(c.q[k], c.rr[k]); if (!tab[k]) some = 1; } const id = c.id; if (some) { for (let i = 0; i < A; i++) { const v = tab[id[i]]; if (v) d[i] = v; } } else for (let i = 0; i < A; i++) d[i] = tab[id[i]]; };
  /* quiet base: tone from slow hills, decided per cell */
  const base = (l, ramp, o = {}) => { L = l; d = all.subarray(l * A, (l + 1) * A); r = artRng(l * 331 + 17); const c = o.cell || C1, R = artRamp(ramp), n = R.length - 1, off = (l * 7919) & (A - 1), a = o.a === undefined ? 1.5 : o.a, b = o.b === undefined ? 1.2 : o.b, k = o.k === undefined ? 0.7 : o.k, m = o.m === undefined ? n / 2 : o.m; cells(c, (q, k2) => { const T = m + (big[(q + off) & (A - 1)] - 0.5) * a * 2 + (mid[(q + off * 3) & (A - 1)] - 0.5) * b * 2 + (k2 - 0.5) * k; return R[T < 0 ? 0 : T > n ? n : Math.round(T)]; }); return R; };
  /* scatter f over the tile on a jittered grid; dens (0..1) may depend on the slow hills so marks gather in groups */
  const strew = (gap, dens, f, clump = 0) => { const n = Math.round(AGS / gap), g = AGS / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + r()) * g) | 0, y = ((j + r()) * g) | 0, w = clump ? clamp((mid[((y & AGM) << 8) | (x & AGM)] - 0.5) * 2 * clump + 0.5, 0, 1) * 2 : 1; if (r() < dens * w) f(x, y); } };
  const pick2 = a => a[(r() * a.length) | 0], cols = s => artRamp(s), line = (x, y, dx, dy, n, c) => { for (let i = 0; i < n; i++) set(Math.round(x + dx * i), Math.round(y + dy * i), c); };
  /* tuft of blades: dark foot, light tips */
  const tuft = (x, y, h, R, w = 2) => { for (let b = -w; b <= w; b++) { if (r() < 0.2) continue; const n = Math.max(2, Math.round(h * (1 - Math.abs(b) / (w + 2)) + r() * 1.4 - 0.4)), l = b * 0.28; for (let k = 0; k < n; k++) set(Math.round(x + b * 0.9 + l * k * k * 0.22), y - k, R[k === 0 ? 0 : k >= n - 1 ? 2 : 1]); } };
  const pebble = (x, y, R, s = 1) => { if (s > 1) { set(x + 1, y - 1, R[2]); set(x, y - 1, R[2]); set(x + 2, y, R[1]); set(x, y, R[2]); set(x + 1, y, R[1]); set(x - 1, y, R[1]); set(x, y + 1, R[0]); set(x + 1, y + 1, R[0]); set(x + 2, y + 1, R[0]); } else { set(x, y, R[2]); set(x + 1, y, R[1]); set(x, y + 1, R[0]); set(x + 1, y + 1, R[0]); } };
  const wave = (x, y, n, c, c2) => { const b = r() * 1.4 + 0.6; for (let i = 0; i < n; i++) { const t = i / (n - 1), Y = Math.round(y - Math.sin(t * Math.PI) * b); set(x + i, Y, c); if (c2 && t > 0.25 && t < 0.75) set(x + i, Y + 1, c2); } };
  /* wind or water ripples: rows that bend with the hills, broken here and there */
  const ripples = (gap, amp, c, cl, keep = 0.62) => { const n = Math.round(AGS / gap); for (let j = 0; j < n; j++) for (let x = 0; x < AGS; x++) { const h = big[((j * 37 & AGM) << 8) | x], y0 = j * AGS / n, y = Math.round(y0 + (big[((Math.round(y0) & AGM) << 8) | x] - 0.5) * amp * 2 + (mid[((Math.round(y0) & AGM) << 8) | x] - 0.5) * amp * 0.6); if (fin[((y & AGM) << 8) | (x + j * 31 & AGM)] * 0.6 + h * 0.4 > keep) continue; set(x, y, c); if (cl) set(x, y - 1, cl); } };

  /* ---- water: long lazy swells, lighter ripples ---- */
  base(0, '#1b4b82 #1e528b #215893 #255f9b', { a: 1.3, b: 0.8, k: 0.3 }); strew(15, 0.5, (x, y) => wave(x, y, 5 + r() * 7 | 0, pxHex('#2c69a5'), 0), 0.7);
  base(1, '#28689f #2b6da7 #2f73ae #3479b4', { a: 1.3, b: 0.9, k: 0.3 }); strew(12, 0.55, (x, y) => wave(x, y, 5 + r() * 6 | 0, pick2(cols('#3e86bf #4b92c9')), 0), 0.7); strew(40, 0.4, (x, y) => wave(x, y, 5, pxHex('#7db6dc')));
  base(2, '#469abc #4c9fc1 #54a7c7 #63b2cc', { a: 1.3, b: 1, k: 0.5 }); { const c = artGCells(13, 9, 0.42, 5), id = c.id; for (let y = 0; y < AGS; y++) for (let x = 0; x < AGS; x++) { const i = (y << 8) | x; if ((id[i] !== id[(y << 8) | (x + 1 & AGM)] || id[i] !== id[((y + 1 & AGM) << 8) | x]) && fin[(i + 999) & (A - 1)] < 0.62) d[i] = pxHex(mid[i] > 0.6 ? '#83c9d8' : '#68b7ce'); } } strew(30, 0.5, (x, y) => pebble(x, y, cols('#3f8fae #58a3b8 #86bfc0')));
  base(3, '#4295c1 #4799c6 #4ea2cd #59abd2', { a: 1.2, b: 1, k: 0.4 }); strew(11, 0.6, (x, y) => wave(x, y, 6 + r() * 8 | 0, pick2(cols('#5fb0d8 #6bbade')), 0), 0.6); strew(26, 0.5, (x, y) => wave(x, y, 5, pxHex('#a7dcef')));
  base(4, '#3a85b6 #3d8abb #4190c1 #4897c6', { a: 1.4, b: 0.8, k: 0.3 }); strew(14, 0.5, (x, y) => wave(x, y, 6 + r() * 7 | 0, pxHex('#55a2cd'), 0), 0.7); strew(44, 0.45, (x, y) => wave(x, y, 5, pxHex('#93cbe4')));

  /* ---- beach: ripple marks, grains, shells ---- */
  base(5, '#dcc888 #e5d194 #ead79c #efdda6 #f4e5b3', { a: 1.5, b: 1.1, k: 0.6 }); ripples(9, 7, pxHex('#d8c182'), pxHex('#f3e4b2'), 0.5); strew(5, 0.45, (x, y) => set(x, y, pick2(cols('#cdb273 #f8ecc4 #d9c389')))); strew(26, 0.6, (x, y) => pebble(x, y, cols('#b59a68 #cdb283 #e2cfa4')));
  strew(34, 0.5, (x, y) => { if (r() < 0.5) { set(x, y, pxHex('#fbf3de')); set(x + 1, y, pxHex('#f0dcc8')); set(x + 2, y, pxHex('#fbf3de')); set(x, y + 1, pxHex('#d8a994')); set(x + 1, y + 1, pxHex('#e9c4b0')); set(x + 1, y - 1, pxHex('#fbf3de')); } else { set(x, y, pxHex('#a98d5e')); set(x + 1, y - 1, pxHex('#a98d5e')); set(x + 2, y - 1, pxHex('#b99c6a')); } });

  /* ---- grass ---- */
  { base(6, '#5d8a45 #65924a #6d9a4e #75a153 #7eaa59', { a: 1.7, b: 1.3, k: 0.8 }); const DK = cols('#4f7a3f #598744 #64914a'), MD = cols('#5b8944 #6a984d #7daa5a'), LT = cols('#65924a #7eac59 #9abf6c'); strew(8, 0.62, (x, y) => tuft(x, y, 3, DK, 1), 0.9); strew(9, 0.6, (x, y) => tuft(x, y, 3, MD, 2)); strew(12, 0.6, (x, y) => tuft(x, y, 4, LT, 2), 0.8); strew(4.4, 0.35, (x, y) => { set(x, y, pick2(cols('#5b9042 #84b95b'))); if (r() < 0.5) set(x, y - 1, pxHex('#79ae52')); });
    strew(32, 0.5, (x, y) => { for (const [a, b] of [[0, 0], [2, 1], [-1, 2], [3, -1]]) { if (r() < 0.25) continue; const c = pxHex('#4f8740'), e = pxHex('#6fa84f'); set(x + a, y + b, c); set(x + a + 1, y + b, e); set(x + a, y + b - 1, e); } }); strew(38, 0.5, (x, y) => { const n = 1 + (r() * 3 | 0); for (let i = 0; i < n; i++) { const X = x + (r() * 8 | 0), Y = y + (r() * 6 | 0); set(X, Y, pxHex('#f7f3e4')); if (r() < 0.6) { set(X + 1, Y, pxHex('#f3d667')); set(X + 2, Y, pxHex('#f7f3e4')); set(X + 1, Y - 1, pxHex('#f7f3e4')); set(X + 1, Y + 1, pxHex('#dfe0c4')); } } }); strew(50, 0.5, (x, y) => pebble(x, y, cols('#5c7a4a #8b9478 #b1b59a'))); }

  /* ---- meadow: longer grass and many small flowers ---- */
  { base(7, '#6d9a4d #77a452 #80ac58 #8ab45f #96bd68', { a: 1.6, b: 1.3, k: 0.8 }); const A1 = cols('#5b8f42 #6da34a #8dbf5d'), B1 = cols('#6a9f48 #8abc5a #b1d778'); strew(7.4, 0.65, (x, y) => tuft(x, y, 4, A1, 2), 0.7); strew(9, 0.65, (x, y) => tuft(x, y, 5, B1, 2)); const F1 = [['#fdf9ec', '#f3d255'], ['#f6d047', '#c98a2a'], ['#f095ab', '#c2566f'], ['#a99be8', '#6e5fbf'], ['#f2795e', '#b4433a']]; strew(14, 0.6, (x, y) => { const [a, b] = F1[(big[((y & AGM) << 8) | (x & AGM)] * 9 + r() * 2 | 0) % 5].map(pxHex), n = 2 + (r() * 4 | 0); for (let i = 0; i < n; i++) { const X = x + (r() * 11 | 0) - 5, Y = y + (r() * 8 | 0) - 4; set(X, Y, a); set(X + 1, Y, a); set(X, Y + 1, b); if (r() < 0.5) set(X, Y - 1, a); set(X, Y + 2, pxHex('#5b8f42')); } }, 1); strew(6, 0.25, (x, y) => set(x, y, pick2(cols('#fdf9ec #f6e07a #c5b8f2')))); }

  /* ---- forest floor: litter, twigs, moss, roots ---- */
  { base(8, '#3f6632 #476f35 #4f783a #58803f #648a47', { a: 1.6, b: 1.4, k: 0.9 }); const c = C2, mo = cols('#5f8f44 #74a44f #8cb75c'); cells(c, (q, k) => { const v = mid[(q + 4096) & (A - 1)]; return v > 0.66 && k > 0.35 ? mo[k > 0.9 ? 2 : k > 0.66 ? 1 : 0] : v < 0.3 && k > 0.4 ? pxHex(k > 0.8 ? '#72623f' : k > 0.55 ? '#655739' : '#595138') : 0; }); const lf = [cols('#5c4a2c #846438 #9d7a45'), cols('#54422c #755534 #8f6c40'), cols('#5f5630 #85783f #a39250'), cols('#5f402b #855236 #a06a44')]; strew(6.6, 0.55, (x, y) => { const R = pick2(lf); set(x, y, R[2]); set(x + 1, y, R[1]); set(x, y + 1, R[1]); if (r() < 0.55) set(x + 1, y + 1, R[0]); if (r() < 0.4) set(x - 1, y, R[1]); }, 0.5); strew(11, 0.5, (x, y) => tuft(x, y, 4, cols('#345a30 #4b7c39 #77a94f'), 2), 0.8); strew(24, 0.55, (x, y) => { const dx = r() < 0.5 ? 1 : -1, n = 5 + (r() * 6 | 0), s = (r() - 0.5) * 0.9; line(x, y + 1, dx, s, n, pxHex('#4a3828')); line(x, y, dx, s, n, pxHex('#8a6a48')); if (r() < 0.6) line(Math.round(x + dx * n * 0.5), Math.round(y + s * n * 0.5), dx * 0.7, -0.8, 3, pxHex('#7a5c3f')); }); strew(46, 0.55, (x, y) => { set(x, y, pxHex('#d9604a')); set(x + 1, y, pxHex('#b8432f')); set(x, y - 1, pxHex('#f0876a')); set(x + 1, y - 1, pxHex('#fbeed8')); set(x, y + 1, pxHex('#efe2c6')); }); strew(30, 0.4, (x, y) => pebble(x, y, cols('#3d4a3c #6f7466 #979a86'), 2)); }

  /* ---- jungle floor: ferns and broad leaves ---- */
  { base(9, '#2c5a2f #336533 #3b6f37 #44793b #508542', { a: 1.5, b: 1.4, k: 0.9 }); const fern = (x, y, s, R) => { for (let k = 0; k < 9; k++) { const X = x + s * k, Y = y - Math.round(k * 0.7 - k * k * 0.075); set(X, Y, R[1]); if (k % 2 === 0) { const n = k < 2 ? 2 : k < 6 ? 3 : 2; for (let j = 1; j <= n; j++) { set(X - (s * j >> 1), Y - j, R[2]); set(X - (s * j >> 1), Y + j, R[0]); } } } }, broad = (x, y, R) => { const m = ['..aab..', '.aabbc.', 'aabbbcc', '.abbcc.', '..bcc..']; for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const c = m[j][i]; if (c !== '.') set(x + i, y + j, R[c === 'a' ? 2 : c === 'b' ? 1 : 0]); } line(x, y + 2, 1, 0, 7, R[0]); }; strew(15, 0.6, (x, y) => fern(x, y, r() < 0.5 ? 1 : -1, pick2([cols('#285428 #3f7f38 #6aa74a'), cols('#2a5a34 #458a45 #7cb758')])), 0.6); strew(17, 0.5, (x, y) => broad(x, y, pick2([cols('#23502c #37753a #58994a'), cols('#295a2f #42823f #6fae52')]))); strew(8, 0.4, (x, y) => { set(x, y, pxHex('#5b4a30')); set(x + 1, y, pxHex('#74603c')); set(x, y + 1, pxHex('#463a2a')); }); strew(10, 0.45, (x, y) => tuft(x, y, 4, cols('#244d29 #3c7a38 #66a34a'), 2)); strew(44, 0.55, (x, y) => { const R = pick2([cols('#b03a5a #ef6f8c'), cols('#c87a1f #f7c045'), cols('#7b4fc0 #b48df0')]); set(x, y, R[1]); set(x + 1, y, R[1]); set(x, y + 1, R[0]); set(x + 1, y - 1, R[1]); }); }

  /* ---- savanna: dry tufts on warm earth ---- */
  { base(10, '#a89848 #b3a34e #bcac55 #c5b65f #cfc16c', { a: 1.6, b: 1.3, k: 0.8 }); const c = C2; cells(c, (q, k) => mid[(q + 9999) & (A - 1)] < 0.34 && k > 0.25 ? pxHex(k > 0.75 ? '#c09a5c' : k > 0.5 ? '#b58f54' : '#a9844e') : 0); strew(8, 0.62, (x, y) => tuft(x, y, 5, cols('#8a7a38 #b9a34a #e2cf78'), 2), 0.6); strew(11, 0.55, (x, y) => tuft(x, y, 6, cols('#96823c #cdb356 #efdd92'), 2)); strew(7, 0.35, (x, y) => { set(x, y, pxHex('#968644')); set(x + 1, y, pxHex('#d3c573')); }); strew(28, 0.5, (x, y) => pebble(x, y, cols('#86713f #a99264 #cbb88a'), 2)); strew(20, 0.4, (x, y) => tuft(x, y, 3, cols('#6f7f3a #8b9a48 #a9b45c'), 1)); }

  /* ---- desert: wind ripples, pebbles, cracks ---- */
  { base(11, '#d0ab66 #d9b570 #e1bf79 #e8c984 #efd493', { a: 1.6, b: 1, k: 0.5 }); ripples(7.4, 11, pxHex('#d2ac68'), pxHex('#efd596'), 0.6); strew(5, 0.35, (x, y) => set(x, y, pick2(cols('#c79f5e #f4dfa8')))); strew(24, 0.55, (x, y) => pebble(x, y, cols('#9f7746 #bd9560 #dcb987'), r() < 0.4 ? 2 : 1)); strew(52, 0.6, (x, y) => { let X = x, Y = y; for (let i = 0; i < 14; i++) { set(X, Y, pxHex('#b98f55')); if (r() < 0.4) set(X, Y + 1, pxHex('#f1daa0')); X += 1; Y += r() < 0.35 ? 1 : r() < 0.45 ? -1 : 0; if (i === 6) line(X, Y, 0.6, 1, 5, pxHex('#b98f55')); } }); strew(60, 0.5, (x, y) => tuft(x, y, 4, cols('#8b7340 #b0954f #d8c07c'), 2)); }

  /* ---- swamp: mud, dark pools, moss ---- */
  { base(12, '#4a5c3b #536540 #5b6e45 #65784c #728555', { a: 1.5, b: 1.4, k: 0.9 }); const c = C1, S = cols('#2f4a4a #37575a #44696a'); cells(c, (q, k) => { const v = mid[(q + 7777) & (A - 1)] * 0.7 + big[(q + 1234) & (A - 1)] * 0.3; return v < 0.36 ? S[v < 0.29 ? 0 : v < 0.335 ? 1 : 2] : v < 0.405 ? pxHex(k > 0.5 ? '#5f5238' : '#54482f') : v > 0.66 && k > 0.4 ? pxHex(k > 0.75 ? '#8fa552' : '#7a9349') : 0; }); const wet = (x, y) => { const p = get(x, y); return p === S[0] || p === S[1] || p === S[2]; }; strew(10, 0.7, (x, y) => { if (wet(x, y)) wave(x, y, 4 + r() * 4 | 0, pick2(cols('#5c8584 #7fa79c'))); else tuft(x, y, 5, pick2([cols('#3d5233 #5f7a41 #8fa654'), cols('#4f5a32 #7a8443 #a8ab5e')]), 2); }); strew(9, 0.4, (x, y) => { if (!wet(x, y)) { set(x, y, pxHex('#6b5a3c')); set(x + 1, y, pxHex('#83714b')); } else if (r() < 0.4) { set(x, y, pxHex('#7fae5a')); set(x + 1, y, pxHex('#97c26a')); set(x, y + 1, pxHex('#5d8c4c')); set(x + 2, y, pxHex('#7fae5a')); } }); }

  /* ---- tundra: lichen, stones, short pale grass ---- */
  { base(13, '#8c9574 #969f7d #a0a886 #aab190 #b7bd9d', { a: 1.6, b: 1.3, k: 0.8 }); const c = C2; cells(c, (q, k) => { const v = mid[(q + 5555) & (A - 1)], w = fin[(q + 333) & (A - 1)]; return v > 0.64 && k > 0.4 ? pxHex(k > 0.8 ? '#cdd3b4' : '#bcc6a4') : v < 0.33 && w > 0.4 && k > 0.35 ? pxHex(k > 0.75 ? '#a98a62' : k > 0.55 ? '#9b7f5e' : '#8d7a5a') : 0; }); strew(9, 0.6, (x, y) => tuft(x, y, 3, pick2([cols('#74805e #96a173 #c3c896'), cols('#7f7a55 #a99f6c #cfc490')]), 2), 0.6); strew(17, 0.55, (x, y) => pebble(x, y, cols('#6d6f6c #99998f #c5c4b4'), r() < 0.5 ? 2 : 1)); strew(26, 0.45, (x, y) => { for (let i = 0; i < 5; i++) set(x + (r() * 6 | 0), y + (r() * 4 | 0), pick2(cols('#a8546a #c77a86 #8f5c86'))); }); }

  /* ---- snow: drifts with blue shade, sparkles ---- */
  { base(14, '#d3dfec #dce6f0 #e5edf4 #eef4f8 #f7fafc', { a: 1.9, b: 1.1, k: 0.4 }); ripples(17, 10, pxHex('#cbd9e9'), pxHex('#fbfdfe'), 0.46); strew(9, 0.4, (x, y) => { const n = 3 + r() * 5 | 0; wave(x, y, n, pxHex('#d2deeb')); }); strew(13, 0.5, (x, y) => set(x, y, pxHex('#ffffff'))); strew(30, 0.45, (x, y) => { set(x, y, pxHex('#ffffff')); set(x - 1, y, pxHex('#f3f8fc')); set(x + 1, y, pxHex('#f3f8fc')); set(x, y - 1, pxHex('#f3f8fc')); set(x, y + 1, pxHex('#c3d3e6')); }); strew(48, 0.5, (x, y) => tuft(x, y, 3, cols('#a7a78c #c0b991 #d9d0a6'), 1)); strew(54, 0.4, (x, y) => pebble(x, y, cols('#9aa8bb #b4c0cd #eaf0f5'), 2)); }

  /* ---- hills: thin grass with rock showing through ---- */
  { base(15, '#7a8353 #848c5a #8d9561 #979f6a #a5ac77', { a: 1.5, b: 1.3, k: 0.8 }); const c = artGCells(7, 5.4, 0.42, 7), R = cols('#77715f #89836f #99937d #aca68e'); for (let i = 0; i < A; i++) { const ck = c.id[i], q = c.q[ck], v = mid[(q + 2222) & (A - 1)] * 0.75 + fin[(q + 50) & (A - 1)] * 0.25; if (v > 0.655) { const x = i & AGM, y = i >> 8, e = c.id[(y << 8) | (x + 1 & AGM)] !== c.id[i] || c.id[((y + 1 & AGM) << 8) | x] !== c.id[i], u = c.id[((y + AGM & AGM) << 8) | x] !== c.id[i]; d[i] = e ? pxHex('#68644f') : u ? R[3] : R[c.rr[ck] > 0.6 ? 2 : c.rr[ck] > 0.25 ? 1 : 0]; } } strew(9, 0.6, (x, y) => tuft(x, y, 4, pick2([cols('#62693f #828b4f #abb06c'), cols('#6d7c43 #8b9c52 #b4bf74')]), 2), 0.4); strew(14, 0.5, (x, y) => pebble(x, y, cols('#625c56 #8f897e #b9b2a2'), r() < 0.5 ? 2 : 1)); strew(6, 0.3, (x, y) => set(x, y, pick2(cols('#717a4b #b0b680')))); }

  /* ---- bare rock: slabs, cracks, layers ---- */
  const rock = (l, tones, crack, lite, moss) => { base(l, tones, { a: 1.2, b: 1, k: 0.6 }); const R = cols(tones), n = R.length - 1, c = artGCells(17, 11, 0.44, 11), c3 = artGCells(6, 4, 0.44, 12), o2 = l * 4001; for (let y = 0; y < AGS; y++) for (let x = 0; x < AGS; x++) { const i = (y << 8) | x, q = c.q[c.id[i]], T = (c.rr[c.id[i]] - 0.5) * 2.3 + (c3.rr[c3.id[i]] - 0.5) * 0.8 + (big[(q + o2) & (A - 1)] - 0.5) * 2 + n / 2, k = c.id[i], e = c.id[(y << 8) | (x + 1 & AGM)] !== k || c.id[((y + 1 & AGM) << 8) | x] !== k, u = c.id[((y + AGM & AGM) << 8) | x] !== k || c.id[(y << 8) | (x + AGM & AGM)] !== k; const w = mid[(i + 77) & (A - 1)] * 0.6 + fin[(i + 177) & (A - 1)] * 0.4; d[i] = e && w < 0.43 ? crack : u && w < 0.4 ? lite : R[clamp(Math.round(T), 0, n)]; }
    for (let j = 0; j < 22; j++) { let X = r() * AGS, Y = r() * AGS; const m = 14 + r() * 26, sl = 0.25 + r() * 0.3; for (let i = 0; i < m; i++) { if (r() < 0.86) { set(X | 0, Y | 0, crack); if (r() < 0.6) set(X | 0, (Y | 0) - 1, lite); } X += 1; Y += r() < sl ? 1 : r() < 0.08 ? -1 : 0; } } strew(12, 0.45, (x, y) => pebble(x, y, [crack, R[n - 1], lite])); strew(30, 0.5, (x, y) => { let X = x, Y = y; for (let i = 0; i < 9; i++) { set(X, Y, crack); X += r() < 0.7 ? 1 : 0; Y += 1; } }); if (moss) strew(17, 0.4, (x, y) => { for (let i = 0; i < 5; i++) { const X = x + (r() * 6 | 0), Y = y + (r() * 4 | 0); set(X, Y, pick2(moss)); set(X + 1, Y, moss[0]); } }, 0.8); };
  rock(16, '#706862 #7a726b #837b73 #8d857b #99907f', pxHex('#5a525a'), pxHex('#aaa08f'), cols('#6f7a50 #87915f #7b8557')); rock(17, '#bcc6d2 #c8d1da #d4dbe1 #e0e6ea #edf1f3', pxHex('#97a5bb'), pxHex('#ffffff'), 0);

  /* ---- lava: dark crust, glowing cracks ---- */
  { base(18, '#4a1f26 #5a2526 #6b2c27', { a: 1, b: 1, k: 1 }); const c = artGCells(15, 11, 0.44, 15), c3 = C2, H = cols('#7f2a22 #b8391f #e2561c #f58a2a #ffc64d #fff0a8'); for (let y = 0; y < AGS; y++) for (let x = 0; x < AGS; x++) { const i = (y << 8) | x, k = c.id[i]; let e = 9; for (const [a, b, w] of [[1, 0, 1], [0, 1, 1], [-1, 0, 1], [0, -1, 1], [2, 0, 2], [0, 2, 2], [-2, 0, 2], [0, -2, 2], [3, 0, 3], [0, 3, 3], [-3, 0, 3], [0, -3, 3]]) if (w < e && c.id[((y + b & AGM) << 8) | (x + a & AGM)] !== k) e = w; const heat = mid[(i + 4321) & (A - 1)] + (c3.rr[c3.id[i]] - 0.5) * 0.3; if (e < 9) { const T = (4 - e) * 1.1 + (heat - 0.5) * 5.5 - 0.2; if (T > 0.6) d[i] = H[clamp(Math.round(T), 0, 5)]; } else if (heat > 0.72) d[i] = H[heat > 0.86 ? 3 : 2]; } strew(9, 0.4, (x, y) => { set(x, y, pxHex('#33181f')); set(x + 1, y, pxHex('#7a3329')); }); strew(16, 0.45, (x, y) => { set(x, y, H[4]); set(x, y - 1, H[3]); }); }

  /* ---- ash: grey drifts, cinders ---- */
  { base(19, '#454145 #4d494c #565152 #605b5a #6d6764', { a: 1.6, b: 1.3, k: 0.8 }); ripples(15, 9, pxHex('#423e43'), pxHex('#746e6b'), 0.42); strew(8, 0.5, (x, y) => pebble(x, y, cols('#2f2b32 #46414a #7d7774'))); strew(5, 0.35, (x, y) => set(x, y, pick2(cols('#39353b #8a8480 #a39c96')))); strew(27, 0.6, (x, y) => { set(x, y, pxHex('#e2622a')); set(x + 1, y, pxHex('#8f3524')); set(x, y + 1, pxHex('#5a2726')); if (r() < 0.4) set(x, y - 1, pxHex('#f7a044')); }); strew(38, 0.45, (x, y) => { line(x, y, 1, (r() - 0.5) * 0.8, 6, pxHex('#2c2730')); line(x, y - 1, 1, 0, 3, pxHex('#5f5a60')); }); }
  return { size, layers, px };
}
