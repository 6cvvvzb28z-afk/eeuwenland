// Shared helpers for looking at the art: loads the art files in one scope, writes PNG sheets and scenes.
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');

function load(over = {}) {
  const names = ['00_core.js', '10_names.js', '50_art.js', '51_buildings.js', '52_beings.js', '53_harbour.js', '54_city.js', '55_blasts.js', '56_flora.js', '56_vloot.js', '56_binnen.js', '56_monsters.js'];
  const dev = process.env.ART_DEV;   // directory with work-in-progress copies
  const src = names.map(n => over[n] || (dev && fs.existsSync(path.join(dev, n)) ? path.join(dev, n) : path.join(ROOT, 'js', n))).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8').replace(/^'use strict';/, '')).join('\n;\n');
  const ctx = vm.createContext({ console, performance });
  vm.runInContext(src + '\n;globalThis.__eval = s => eval(s);', ctx, { filename: 'art-bundle.js' });
  return s => ctx.__eval(s);
}
const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function writePNG(file, im) {
  const { w, h, d } = im, raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(d.buffer, d.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  const chunk = (t, b) => { const o = Buffer.alloc(b.length + 12); o.writeUInt32BE(b.length, 0); o.write(t, 4, 'latin1'); b.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + b.length)), 8 + b.length); return o; };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
function image(w, h, bg = '#6da644') { const c = hex(bg), d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; } return { w, h, d }; }

/* sample colours for material-coded sprites: 0 outline 1 skin 2 hair 3 main 4 second 5 leather 6 metal 7 white 8 wood */
const PEOPLE = {
  human: [['#e6b48a', '#6b4526', '#2f6fd6', '#f2a516'], ['#f1c9a3', '#d9b25a', '#d8433b', '#efe2c0'], ['#a06a42', '#3a2a1e', '#1f9e8a', '#c9c13a']],
  elf: [['#f6dcc4', '#f0e2a0', '#5a9e2f', '#e9e4da'], ['#eccfae', '#b98a4a', '#56c1a7', '#c9c13a'], ['#f6dcc4', '#e9e4da', '#3a3f9f', '#a0a7b5']],
  dwarf: [['#eebd94', '#b5451c', '#4a5a78', '#c77f3a'], ['#dba377', '#d98a2b', '#8f1f2f', '#a0a7b5'], ['#eebd94', '#8a8480', '#7a5230', '#f2a516']],
  orc: [['#7fa043', '#1c1a17', '#8f1f2f', '#7a5230'], ['#688f3a', '#2f2620', '#6b4b35', '#d8433b'], ['#8f9f4c', '#4a2418', '#5f2d6f', '#c77f3a']],
  gnome: [['#f5cda9', '#f4f1ea', '#2f6fd6', '#d8433b'], ['#e8b78d', '#c98a3c', '#5a9e2f', '#d8433b'], ['#f5cda9', '#dcd6c8', '#7d4bc4', '#ef7d32']],
};
const FIXED = { 0: '#2a1c26', 5: '#6e4a30', 6: '#9aa6b2', 7: '#f4f1ea', 8: '#8a6238' };
const RK = ['human', 'elf', 'dwarf', 'orc', 'gnome'];
function matColors(name, k = 0) {
  let m = /^[pc]_(\d)/.exec(name), a;
  if (m) a = PEOPLE[RK[+m[1]]][k % 3]; else a = [['#e6b48a', '#6b4526', '#d8433b', '#f2d06a'], ['#e6b48a', '#6b4526', '#2f6fd6', '#f4f1ea'], ['#e6b48a', '#6b4526', '#1f9e8a', '#2c4f3a']][k % 3];
  const o = []; for (let i = 0; i < 16; i++) o.push(hex(FIXED[i] || '#ff00ff')); o[1] = hex(a[0]); o[2] = hex(a[1]); o[3] = hex(a[2]); o[4] = hex(a[3]); return o;
}
const isMat = n => /^(p|c)_\d/.test(n) || /^flag_/.test(n) || /^banner_/.test(n) || /^(schip|boot)_\d_z/.test(n) || n === 't_shield';

/* cut one sprite out of the atlas as {w,h,d,ax,ay}; material sprites are coloured with sample set k */
function cut(at, name, k = 0) {
  const r = at.R[name]; if (!r) return null; const [x, y, w, h, ax, ay] = r, d = new Uint8Array(w * h * 4), mc = isMat(name) ? matColors(name, k) : null;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const s = ((y + j) * at.W + x + i) * 4, t = (j * w + i) * 4; let a = at.px[s], b = at.px[s + 1], c = at.px[s + 2]; const al = at.px[s + 3];
    if (mc && al) { const m = mc[(b / 16) | 0], f = a / 128; a = Math.min(255, m[0] * f); b = Math.min(255, m[1] * f); c = Math.min(255, m[2] * f); }
    d[t] = a; d[t + 1] = b; d[t + 2] = c; d[t + 3] = al;
  }
  return { w, h, d, ax, ay };
}
function flip(s) { const o = { ...s, d: new Uint8Array(s.d.length), ax: s.w - s.ax }; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) for (let k = 0; k < 4; k++) o.d[(y * s.w + x) * 4 + k] = s.d[(y * s.w + s.w - 1 - x) * 4 + k]; return o; }
/* premultiplied box filter to 1/f */
function shrink(s, f) {
  const w = Math.ceil(s.w / f), h = Math.ceil(s.h / f), d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, g = 0, b = 0, a = 0; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) { const X = x * f + i, Y = y * f + j; if (X >= s.w || Y >= s.h) continue; const p = (Y * s.w + X) * 4, A = s.d[p + 3]; r += s.d[p] * A; g += s.d[p + 1] * A; b += s.d[p + 2] * A; a += A; } const t = (y * w + x) * 4; if (a) { d[t] = r / a; d[t + 1] = g / a; d[t + 2] = b / a; d[t + 3] = a / (f * f); } }
  return { w, h, d, ax: s.ax / f, ay: s.ay / f };
}
function put(im, s, X, Y, sc = 1, alpha = 1, add = false) {
  X = Math.round(X); Y = Math.round(Y);
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
    const p = (j * s.w + i) * 4, a = s.d[p + 3] / 255 * alpha; if (!a) continue;
    for (let v = 0; v < sc; v++) { const y = Y + j * sc + v; if (y < 0 || y >= im.h) continue; for (let u = 0; u < sc; u++) { const x = X + i * sc + u; if (x < 0 || x >= im.w) continue; const t = (y * im.w + x) * 4; for (let k = 0; k < 3; k++) im.d[t + k] = add ? Math.min(255, im.d[t + k] + s.d[p + k] * a) : im.d[t + k] * (1 - a) + s.d[p + k] * a; } }
  }
}
const FONT = { a: '757', b: '656', c: '747' }; // tiny 3x5 font
const F35 = { '0': 'fbf|b|b|b|f', }; 
const GL = { a: [2, 5, 7, 5, 5], b: [6, 5, 6, 5, 6], c: [3, 4, 4, 4, 3], d: [6, 5, 5, 5, 6], e: [7, 4, 6, 4, 7], f: [7, 4, 6, 4, 4], g: [3, 4, 5, 5, 3], h: [5, 5, 7, 5, 5], i: [7, 2, 2, 2, 7], j: [1, 1, 1, 5, 2], k: [5, 5, 6, 5, 5], l: [4, 4, 4, 4, 7], m: [5, 7, 7, 5, 5], n: [6, 5, 5, 5, 5], o: [2, 5, 5, 5, 2], p: [6, 5, 6, 4, 4], q: [2, 5, 5, 6, 3], r: [6, 5, 6, 5, 5], s: [3, 4, 2, 1, 6], t: [7, 2, 2, 2, 2], u: [5, 5, 5, 5, 7], v: [5, 5, 5, 5, 2], w: [5, 5, 7, 7, 5], x: [5, 5, 2, 5, 5], y: [5, 5, 2, 2, 2], z: [7, 1, 2, 4, 7], 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [6, 1, 2, 4, 7], 3: [6, 1, 2, 1, 6], 4: [5, 5, 7, 1, 1], 5: [7, 4, 6, 1, 6], 6: [3, 4, 6, 5, 2], 7: [7, 1, 2, 2, 2], 8: [2, 5, 2, 5, 2], 9: [2, 5, 3, 1, 6], _: [0, 0, 0, 0, 7], '-': [0, 0, 7, 0, 0], ' ': [0, 0, 0, 0, 0] };
function text(im, s, X, Y, col = [20, 20, 20], sc = 1) { for (const ch of String(s).toLowerCase()) { const g = GL[ch]; if (g) for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (g[y] >> (2 - x) & 1) for (let v = 0; v < sc; v++) for (let u = 0; u < sc; u++) { const t = ((Y + y * sc + v) * im.w + X + x * sc + u) * 4; if (t >= 0 && t < im.d.length) { im.d[t] = col[0]; im.d[t + 1] = col[1]; im.d[t + 2] = col[2]; } } X += 4 * sc; } }

/* contact sheet of named sprites: big, then 1x, 1/2, 1/4, 1/8 */
function sheet(at, names, file, o = {}) {
  const sc = o.scale || 4, W = o.width || 1500, bg = o.bg || '#6da644', small = o.small !== false, pad = 10, cells = [];
  names.forEach((n, i) => { const s = cut(at, n, o.k !== undefined ? o.k : (isMat(n) ? (o.vary ? i : 0) : 0)); if (!s) { cells.push({ n, s: null, w: 60, h: 40 }); return; } const sw = small ? s.w + 6 : 0; cells.push({ n, s, w: Math.max(s.w * sc + sw + (small ? 4 : 0), n.length * 4 + 4), h: Math.max(s.h * sc, small ? s.h * 1.9 + 12 : 0) + 9 }); });
  let x = pad, y = pad, rh = 0; for (const c of cells) { if (x + c.w > W - pad) { x = pad; y += rh + pad; rh = 0; } c.x = x; c.y = y; x += c.w + pad; rh = Math.max(rh, c.h); } const H = Math.ceil(y + rh + pad), im = image(W, H, bg);
  const dark = hex(bg)[0] + hex(bg)[1] + hex(bg)[2] < 330, tc = dark ? [235, 235, 235] : [20, 30, 20];
  for (const c of cells) { text(im, c.n, c.x, c.y, tc); if (!c.s) { text(im, 'missing', c.x, c.y + 8, [220, 0, 0], 2); continue; } const Y = c.y + 9; put(im, c.s, c.x, Y, sc); if (small) { let yy = Y; const xx = c.x + c.s.w * sc + 6; put(im, c.s, xx, yy); yy += c.s.h + 4; const a = shrink(c.s, 2); put(im, a, xx, yy); yy += a.h + 4; const b = shrink(c.s, 4); put(im, b, xx, yy); yy += b.h + 4; put(im, shrink(c.s, 8), xx, yy); } }
  writePNG(file, im); return im;
}
/* enlarge an image */
function zoom(im, f) { const o = { w: im.w * f, h: im.h * f, d: new Uint8Array(im.w * f * im.h * f * 4) }; const s = new Uint32Array(im.d.buffer, im.d.byteOffset, im.w * im.h), t = new Uint32Array(o.d.buffer); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) t[y * o.w + x] = s[((y / f) | 0) * im.w + ((x / f) | 0)]; return o; }
module.exports = { load, writePNG, image, cut, flip, shrink, put, text, sheet, zoom, hex, isMat, ROOT };
