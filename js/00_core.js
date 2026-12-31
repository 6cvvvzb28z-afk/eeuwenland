'use strict';
/* Eeuwenland – core: constants, random numbers, noise, small helpers.
   All files share one global scope and are loaded in numeric order. */

const TILE = 16;                 // art pixels per tile
const DAY = 72;                  // seconds of simulation per day (at 1x speed)
const HOUR = DAY / 24;
const DAYS_PER_YEAR = 4;         // every day is one season
const YEAR = DAY * DAYS_PER_YEAR;
const SEASON_NAMES = ['Lente', 'Zomer', 'Herfst', 'Winter'];

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const dist = (ax, ay, bx, by) => Math.sqrt(dist2(ax, ay, bx, by));

/* ---- simulation random (seeded, reproducible) ---- */
let _rs = 1;
function seedRnd(s) { _rs = (s | 0) || 1; }
function rnd() {
  _rs = (_rs + 0x6D2B79F5) | 0;
  let t = Math.imul(_rs ^ (_rs >>> 15), 1 | _rs);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rint = n => (rnd() * n) | 0;
const rrange = (a, b) => a + rnd() * (b - a);
const pick = a => a[(rnd() * a.length) | 0];
const chance = p => rnd() < p;
function gauss() { return (rnd() + rnd() + rnd() + rnd() - 2) * 1.0; }   // about -2..2, centre 0
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* ---- stable hash for looks (never touches the simulation random) ---- */
function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* ---- gradient noise ---- */
const GRX = new Float64Array([1, 1, -1, -1, 1.414, -1.414, 0, 0]), GRY = new Float64Array([1, -1, 1, -1, 0, 0, 1.414, -1.414]);
class Noise {
  constructor(seed) {
    const p = new Uint8Array(256); for (let i = 0; i < 256; i++) p[i] = i;
    let s = (seed | 0) || 7;
    const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
    this.p = new Uint8Array(512); for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
  }
  at(x, y) {
    const p = this.p, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255, x1 = xf - 1, y1 = yf - 1;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10), A = p[X] + Y, B = p[X + 1] + Y;
    const a = p[A] & 7, b = p[B] & 7, c = p[A + 1] & 7, d = p[B + 1] & 7, l = GRX[a] * xf + GRY[a] * yf, m = GRX[c] * xf + GRY[c] * y1, n = l + (GRX[b] * x1 + GRY[b] * yf - l) * u;
    return n + (m + (GRX[d] * x1 + GRY[d] * y1 - m) * u - n) * v;
  }
  fbm(x, y, o = 4, gain = 0.5, lac = 2) { let a = 1, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * this.at(x, y); n += a; a *= gain; x = x * lac + 17.3; y = y * lac + 9.1; } return s / n; }
  ridged(x, y, o = 4) { let a = 1, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(this.at(x, y)) * 1.6); n += a; a *= 0.5; x = x * 2 + 31.7; y = y * 2 + 11.9; } return s / n; }
}

/* ---- binary min-heap on typed arrays, for path finding and flooding ---- */
class Heap {
  constructor(cap) { this.k = new Float32Array(cap); this.v = new Int32Array(cap); this.n = 0; this.cap = cap; }
  clear() { this.n = 0; }
  push(key, val) {
    if (this.n >= this.cap) return;
    const k = this.k, v = this.v; let i = this.n++;
    while (i > 0) { const q = (i - 1) >> 1; if (k[q] <= key) break; k[i] = k[q]; v[i] = v[q]; i = q; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v, top = v[0], n = --this.n;
    if (n > 0) {
      const key = k[n], val = v[n]; let i = 0;
      for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= key) break; k[i] = k[c]; v[i] = v[c]; i = c; }
      k[i] = key; v[i] = val;
    }
    return top;
  }
}

/* spiral offsets sorted by distance, shared by all "nearest tile" searches */
const makeRing = R => {
  const a = [];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.sqrt(x * x + y * y); if (d <= R) a.push([x, y, d]); }
  a.sort((p, q) => p[2] - q[2]);
  const n = a.length, dx = new Int8Array(n), dy = new Int8Array(n), cnt = new Int32Array(R + 2);
  for (let i = 0; i < n; i++) { dx[i] = a[i][0]; dy[i] = a[i][1]; cnt[Math.min(R + 1, Math.ceil(a[i][2]) + 1)] = i + 1; }
  for (let i = 1; i < cnt.length; i++) if (cnt[i] < cnt[i - 1]) cnt[i] = cnt[i - 1];
  return { dx, dy, n, upto: r => cnt[Math.min(R + 1, Math.ceil(r) + 1)], R };
};
const RING = makeRing(30);
/* a wider one, for the farmland around a big city; only made when somebody needs it */
let _ringB = null; const ringWide = () => _ringB || (_ringB = makeRing(50));

const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const fmt = n => Math.round(n).toLocaleString('nl-NL');
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
