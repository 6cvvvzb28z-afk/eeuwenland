'use strict';
/* Eeuwenland – art part 2: buildings of the five peoples.
   A building is put together from surfaces (walls, roof slopes, round towers, domes). Each surface has a tone from its
   direction to the light and a material that shifts the tone per brick, tile, plank or straw bundle.
   Glass and openings have colours of their own; the night light layer (<name>_w) is read back from those. */

/* ------------------------------------------------------------------ colours */
const ARB = {
  timber: artRamp('#2b1c2b #452c33 #63413a #855b42 #aa7c50 #cfa56b'), oak: artRamp('#38222c #5b3a37 #805643 #a67851 #c99c68 #e6c48c'), plank: artRamp('#3b2a33 #5c4342 #7f6051 #a18063 #c2a27c #dfc59c'), dark: artRamp('#1f1624 #33232d #4a3336 #664840 #85614c #a88260'),
  pale: artRamp('#4f3f4c #7b665f #a88f77 #cfb997 #ecdcb8 #fbf5de'), plaster: artRamp('#7a6a78 #a5938e #cbb7a0 #e8d7b8 #f8eed5 #fffaea'), thatch: artRamp('#46302f #6f4f36 #9a7640 #c29d50 #e0c16c #f4e097'), thatch2: artRamp('#3d2f36 #5f4a42 #846a50 #a88c62 #c9ae7c #e4cf9f'),
  red: artRamp('#471b2e #74272f #a33a30 #c95a3a #e58150 #f8ae76'), brown: artRamp('#3a2130 #5f3434 #87503c #ac6f49 #cd945f #eabd84'), blue: artRamp('#222845 #333f66 #485c86 #657ca3 #8ba2bf #b8cad8'), slate: artRamp('#252a40 #3a435c #55617a #73819a #96a5b8 #bccad4'),
  stone: artRamp('#36303f #57505b #7a7174 #9b9189 #bcb29f #dad1b8'), blockst: artRamp('#2a2f45 #434b64 #5f6a82 #7f8b9f #a2afbb #c9d3d5'), copper: artRamp('#3a1f2c #68332f #995037 #c57746 #e7a262 #fbd395'), patina: artRamp('#1c3a42 #2c5c5a #44836f #6cab88 #9dcda4 #cfe8c4'), silver: artRamp('#47506e #6b7a96 #94a5b9 #bccbd4 #dfe9ea #ffffff'),
  leaf: artRamp('#1e3f38 #2f6440 #4d8b45 #7ab14f #abd162 #d9ec90'), leafy: artRamp('#24473f #3a6f52 #5d9666 #8bbb7c #badb9a #e4f4c4'), hide: artRamp('#3b2430 #60403a #886048 #ae845b #cfa977 #ead09f'), hide2: artRamp('#33232d #523a39 #755547 #967358 #b7966f #d6bb92'), bone: artRamp('#5b4b55 #8c7a74 #bba98f #ddcfae #f3ead0 #fffaea'), rust: artRamp('#3d1628 #6b212c #9c332e #c44e35 #e07548 #f5a26c'),
  gold: artRamp('#5a331f #9a5f20 #d29a2c #f3cb4c #fdeb96 #ffffff'), iron: artRamp('#22202f #393a4c #575a6b #7d818e #a9adb4 #d6d9da'), cream: artRamp('#7e6c72 #ac9a8c #d6c5a7 #f0e4c6 #fdf6e2 #ffffff'), capred: artRamp('#4c1530 #8b2135 #c83636 #ec5b45 #fd8d69 #ffc49c'), capbrown: artRamp('#3b2030 #693b36 #985d3f #c38852 #e5b478 #f9dba8'), capyel: artRamp('#5a3326 #97611f #d1962b #f3c446 #fde484 #fff7c6'), stem: artRamp('#6d5c68 #a08d88 #cdbca3 #ebdfc2 #faf4e0 #ffffff'), spot: artRamp('#b28d98 #cfb8b4 #eee1d3 #fff9ee #ffffff #ffffff'),
  soil: artRamp('#3d2830 #5c4038 #7d5b45 #9d7955 #bd9a6d #d9bc8c'),
};
const ART_GLASS = [pxHex('#2e3a58'), pxHex('#48618a'), pxHex('#7ea6c4'), pxHex('#c5e4ea')], ART_GAP = pxHex('#2a1826'), ART_GAP2 = pxHex('#3d2430'), ART_GLOWC = [pxHex('#ffd877'), pxHex('#ffb84d')];

/* ------------------------------------------------------------------ materials: (u,v) along the surface -> tone shift */
const artBrick = (bw, bh, o = {}) => (u, v) => { const r = Math.floor(v / bh), x = u + (r & 1 ? bw / 2 : 0) + (o.jit ? (hash2(r, 77) * bw) : 0), c = Math.floor(x / bw), iy = v - r * bh, ix = x - c * bw, h = hash2(c * 3 + 5, r * 7 + (o.s || 1)); if (iy >= bh - 1 || ix >= bw - 1) return -(o.gap === undefined ? 1.3 : o.gap); return (h - 0.5) * (o.v === undefined ? 1.1 : o.v) + (iy < 1 ? 0.55 : 0) + (ix < 1 ? 0.3 : 0); };
const artTile = (w, h, o = {}) => (u, v) => { const r = Math.floor(v / h), x = u + (r & 1 ? w / 2 : 0), c = Math.floor(x / w), iy = v - r * h, ix = x - c * w, k = hash2(c * 5 + 1, r * 3 + (o.s || 2)); let t = (k - 0.5) * (o.v === undefined ? 1.2 : o.v); if (k > 0.93) t += 0.7; if (iy >= h - 1) t -= 1.15; else if (iy < 1) t -= 0.35; else t += 0.25; if (ix < 1) t += 0.2; if (ix >= w - 1) t -= 0.55; return t; };
const artScale = (w, h, o = {}) => (u, v) => { const r = Math.floor(v / h), x = u + (r & 1 ? w / 2 : 0), c = Math.floor(x / w), ix = (x - c * w) / w * 2 - 1, iy = (v - r * h) / h, k = hash2(c * 5 + 1, r * 3 + (o.s || 4)), e = 1 - Math.pow(Math.abs(ix), 1.7) * 0.62; let t = (k - 0.5) * (o.v === undefined ? 0.9 : o.v); if (iy > e) return -1.3; if (iy > e - 0.2) t += 0.75; if (Math.abs(ix) < 0.18) t -= 0.35; if (iy < 0.25) t -= 0.55; return t; };
const artPlank = (w, o = {}) => (u, v) => { const c = Math.floor(u / w), ix = u - c * w, h = hash2(c * 7 + (o.s || 3), 5), j = Math.floor(v / (o.len || 19) + h * 3), q = hash2(c * 3 + 1, j + 9); if (ix >= w - 1) return -1.25; if (o.len && Math.floor(v + h * 3 * o.len) % o.len === 0) return -1.1; return (q - 0.5) * 1 + (ix < 1 ? 0.4 : 0) + (hash2(Math.floor(u) + c * 9, Math.floor(v / 5) + 3) > 0.84 ? -0.55 : 0); };
const artPlankH = (h, o = {}) => { const f = artPlank(h, o); return (u, v) => f(v, u); };
const artLog = h => (u, v) => { const r = Math.floor(v / h), iy = (v - r * h) / h; return (iy < 0.28 ? 0.9 : iy < 0.62 ? 0 : iy < 0.86 ? -0.8 : -1.8) + (hash2(Math.floor(u / 7) + r * 5, r) > 0.75 ? -0.35 : 0); };
const artStraw = (h, s = 1) => { const f = artField(1.7, 7, 0.45, 41), W = f.W; return (u, v) => { const U = ((Math.floor(u) + s * 19) % W + W) % W, V = ((Math.floor(v) + s * 7) % W + W) % W, k = f.rr[V * W + U], r = Math.floor((v + (k - 0.5) * 3.4) / h), iy = (v + (k - 0.5) * 3.4) - r * h; return (k - 0.5) * 1.6 + (iy > h - 1.6 ? -1.2 : iy < 2 ? -0.3 : 0.25); }; };
const artPlain = (sx = 6, sy = 5, k = 0.8, s = 1) => { const f = artField(sx, sy, 0.45, 43), W = f.W; return (u, v) => (f.rr[((Math.floor(v) + s * 13) % W + W) % W * W + ((Math.floor(u) + s * 29) % W + W) % W] - 0.5) * k; };
const artRubble = (sx = 6, sy = 5, s = 1, gap = 1.4) => { const f = artField(sx, sy, 0.36, 45), W = f.W; return (u, v) => { const x = ((Math.floor(u) + s * 23) % W + W) % W, y = ((Math.floor(v) + s * 31) % W + W) % W, k = y * W + x, id = f.id[k]; if (f.id[y * W + (x + 1) % W] !== id || f.id[((y + 1) % W) * W + x] !== id) return -gap; return (f.rr[k] - 0.5) * 1.5 + (f.id[((y + W - 1) % W) * W + x] !== id ? 0.6 : 0); }; };
const artSeam = (w, o = {}) => (u, v) => { const c = Math.floor(u / w), ix = u - c * w; let t = (hash2(c, Math.floor(v / (o.h || 11)) + 3) - 0.5) * 0.8; if (ix < 1) t += 1; else if (ix < 2) t -= 0.7; if (o.h && Math.floor(v) % o.h === 0) t -= 0.6; return t; };

/* ------------------------------------------------------------------ surfaces */
/* polygon with an affine map to material space: u,v = M * (x - ox, y - oy) */
function artFace(cv, pts, m, mat, ramp, tone, o = {}) {
  const [ox, oy, a, b, c, d] = m, fn = typeof tone === 'function', n = ramp.length - 1;
  cv.poly(pts, (x, y) => { const X = x + 0.5 - ox, Y = y + 0.5 - oy, u = a * X + b * Y, v = c * X + d * Y; return ramp[clamp(Math.round((fn ? tone(x, y, u, v) : tone) + mat(u + 200, v + (o.v0 || 0))), o.min || 0, n)]; });
}
/* upright rectangle, darker just under the eaves and on the ground line, a touch lighter at the left */
function artWall(cv, x, y, w, h, mat, ramp, tone = 3.4, o = {}) {
  const n = ramp.length - 1, ao = o.ao === undefined ? 3 : o.ao;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let T = tone + mat(i + 0.5 + (o.u || 0), j + 0.5 + (o.v || 0)) - (i / w - 0.4) * (o.side === undefined ? 0.8 : o.side); if (j < ao) T -= 1.1 - j * 0.25; if (j >= h - 2) T -= 0.5; if (i === 0) T += 0.3; if (i === w - 1) T -= 0.7; cv.set(x + i, y + j, ramp[clamp(Math.round(T), 0, n)]); }
}
/* roof slope that faces us: rows run level, edges may lean in towards the ridge */
function artSlope(cv, xl, xr, yE, yR, inl, inr, mat, ramp, tone = 3.2, o = {}) {   // eave line yE (xl..xr), ridge line yR (inset inl, inr)
  const n = ramp.length - 1, h = yE - yR; for (let y = yR; y < yE; y++) { const t = (y + 0.5 - yR) / h, a = xl + inl * (1 - t), b = xr - inr * (1 - t), sag = o.sag ? Math.sin(t * Math.PI) * o.sag : 0, A = Math.round(a + sag), B = Math.round(b - sag); for (let x = A; x < B; x++) { let T = tone + mat(x + 200, (yE - y) * -1 + 400 + (o.v0 || 0)) - ((x - xl) / (xr - xl) - 0.45) * (o.side === undefined ? 1.1 : o.side) + (t < 0.12 ? 0.5 : 0); if (x === A) T += 0.7; if (x === B - 1) T -= 1; cv.set(x, y, ramp[clamp(Math.round(T), 0, n)]); } }
  if (o.lip !== 0) for (let x = Math.round(xl); x < Math.round(xr); x++) { cv.set(x, yE, ramp[1]); if (o.lip > 1) cv.set(x, yE + 1, ramp[0]); }
}
/* thatch: eave(x) lifts the lower edge, for instance over a door */
function artThatch(cv, xl, xr, yE, yR, inl, inr, ramp, o = {}) {
  const m = artStraw(o.row || 8, o.s || 2), H = yE - yR, wv = o.eave || (() => 0);
  for (let x = Math.floor(xl); x < xr; x++) {
    const up = wv(x), e = yE - up + Math.round((hash2(x, 3 + (o.s || 0)) - 0.4) * 1.6), t0 = x < xl + inl ? (xl + inl - x) / inl : x >= xr - inr ? (x + 1 - (xr - inr)) / inr : 0, top = Math.round(yR + H * Math.pow(clamp(t0, 0, 1), 1.25)); if (top >= e) continue;
    for (let y = top; y <= e + 1; y++) { const v = e - y, t = (y - top) / (e - top + 1); let T = (o.tone || 3.3) + m(x + 200, 400 - v) - ((x - xl) / (xr - xl) - 0.45) * 1.7 + (t < 0.1 ? 0.6 : 0); if (v < 0) T = 0; else if (v < 2) T -= 1.4; if (t0 > 0 && y < top + 2) T += x < xl + inl ? 0.8 : -1; cv.set(x, y, ramp[clamp(Math.round(T), 0, 5)]); }
  }
  for (let x = Math.round(xl + inl) - 1; x <= xr - inr; x++) { const k = (x - Math.round(xl)) % 7; cv.set(x, yR - 2, ramp[4]); cv.set(x, yR - 1, ramp[k < 3 ? 2 : 5]); cv.set(x, yR, ramp[k < 3 ? 1 : 4]); cv.set(x, yR + 1, ramp[k < 3 ? 1 : 2]); }
}
/* gabled roof with its triangle to the front: two slopes run back (up the screen). returns the corner points */
function artGableRoof(cv, cx, yE, half, rise, depth, mat, ramp, o = {}) {
  const yA = yE - rise, L = Math.hypot(half, rise), tl = o.tl === undefined ? 4.1 : o.tl, tr = o.tr === undefined ? 1.9 : o.tr, cu = o.curve || 0;
  const slope = (s, tone) => { const pts = [[cx, yA], [cx + s * half, yE], [cx + s * half, yE - depth], [cx, yA - depth]]; if (cu) { const m = [cx + s * half * 0.5, yA + rise * 0.5 + cu]; pts.splice(1, 0, m); pts.splice(4, 0, [m[0], m[1] - depth]); } const k = s * half / L, q = rise / L; /* v = distance down the slope, u = distance back */ artFace(cv, pts, [cx, yA, -rise / half * s * -1, -1, L / half * s, 0], mat, ramp, (x, y, u, v) => tone + (u < 2 ? 0.5 : 0) - (v > L - 2 ? 0.6 : 0) + (v < 2 ? 0.6 : 0) - (o.fade === 0 ? 0 : v / L * 0.5)); };
  slope(1, tr); slope(-1, tl); const R = o.ridge || ramp; for (let y = Math.round(yA - depth); y < yA; y++) { cv.set(cx - 1, y, R[5]); cv.set(cx, y, R[(y & 3) === 0 ? 2 : 4]); }
  return { yA, yE, cx, half };
}
/* front triangle of a gable, filled with wall material */
function artGableFront(cv, cx, yE, half, rise, mat, ramp, tone = 3.4) { artFace(cv, [[cx, yE - rise], [cx + half, yE], [cx - half, yE]], [cx - half, yE, 1, 0, 0, 1], mat, ramp, (x, y) => { const d = (y - (yE - rise)) * half / rise - Math.abs(x + 0.5 - cx); return tone - ((x - cx) / half) * 0.4 - (d < 2.4 ? 1.2 : 0); }, { v0: 300 }); }
/* boards along the gable edge */
function artBarge(cv, cx, yE, half, rise, ramp, t = 2, o = {}) { for (let i = 0; i <= half; i++) { const y = Math.round(yE - rise + i * rise / half); for (let k = 0; k < t; k++) { cv.set(cx - 1 - i, y + k, ramp[k === 0 ? 5 : 3]); cv.set(cx + i, y + k, ramp[k === 0 ? 3 : 2]); } } if (o.cross) { for (let k = 0; k < 4; k++) { cv.set(cx - 1 + k, yE - rise - k, ramp[4]); cv.set(cx - k, yE - rise - k, ramp[5]); } } }
/* round tower: rows bend with the wall */
function artRound(cv, cx, yb, yt, r, mat, ramp, tone = 3, o = {}) {
  const n = ramp.length - 1, cu = o.cu === undefined ? 0.28 : o.cu, k = o.k === undefined ? 2.6 : o.k, r1 = o.r1 === undefined ? r : o.r1, H = yb - yt;
  for (let x = Math.floor(cx - Math.max(r, r1) - 1); x <= cx + Math.max(r, r1) + 1; x++) for (let y = yt; y <= yb + r * cu; y++) { const t = clamp((yb - y) / H, 0, 1), R = r + (r1 - r) * t, u = (x + 0.5 - cx) / R; if (Math.abs(u) >= 1) continue; const z = Math.sqrt(1 - u * u), dy = z * R * cu; if (y > yb + dy || (!o.flat && y < yt + dy)) continue; const s = Math.asin(u) * R; let T = tone - u * k * 0.75 + (z - 0.7) * 0.6 + mat(s + 200, y - dy + 300); if (y - dy < yt + 2.5 && o.ao !== 0) T -= 0.9; if (y > yb + dy - 1.5) T -= 0.6; cv.set(x, y, ramp[clamp(Math.round(T), 0, n)]); }
}
/* pointed roof on a round tower; curve bends the outline in (>0) or out (<0) */
function artCone(cv, cx, yE, yA, r, mat, ramp, tone = 3, o = {}) {
  const n = ramp.length - 1, cu = o.cu === undefined ? 0.28 : o.cu, H = yE - yA, p = o.p || 1, pr = o.prof, tab = new Float32Array(H + 2); for (let i = 0; i <= H + 1; i++) { const t = clamp(i / H, 0, 1); tab[i] = r * (pr ? pr(t) : Math.pow(t, p)); } const rad = y => tab[clamp(Math.round(y - yA), 0, H)];
  for (let y = yA; y <= yE + r * cu; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) { const a = Math.abs(x + 0.5 - cx); if (a >= r) continue; let R, z, Y; { /* the ring that passes this pixel */ let lo = yA, hi = yE; if (a >= rad(yE)) continue; Y = y; for (let i = 0; i < 4; i++) { R = Math.max(0.6, rad(Math.min(yE, Y))); z = a < R ? Math.sqrt(1 - a * a / (R * R)) : 0; Y = y - z * R * cu; } if (Y > yE || a >= R) continue; } const u = (x + 0.5 - cx) / R, s = Math.asin(clamp(u, -1, 1)) * R; let T = tone - u * 2.5 + (z - 0.7) * 0.5 + mat(s + 200, Y - yA + 300); if (Y > yE - 1.2) T -= 1; cv.set(x, y, ramp[clamp(Math.round(T), 0, n)]); }
}

/* ------------------------------------------------------------------ openings */
/* window with glass; st: frame ramp, bars, arch, sill, shutters (ramp), box (flowers) */
function artWin(cv, x, y, w, h, F, o = {}) {
  const arch = o.arch || 0, ins = (i, j) => { if (!arch) return true; const r = w / 2, u = (i + 0.5 - r) / r; if (arch === 2) { const v = (j + 0.5 - h / 2) / (h / 2); return u * u + v * v <= 1.02; } return j + 0.5 >= r * (1 - Math.sqrt(Math.max(0, 1 - u * u))) * (arch === 3 ? 1.6 : 1); };
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { const inn = i >= 0 && j >= 0 && i < w && j < h && ins(i, j); if (inn) continue; let near = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < w && J < h && ins(I, J)) near = true; } if (near) cv.set(x + i, y + j, F[o.fr === undefined ? (j < 0 ? 1 : i < 0 ? 2 : 1) : o.fr]); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (ins(i, j)) { const bar = o.bars && ((o.bars & 1 && w > 3 && i === w >> 1) || (o.bars & 2 && h > 4 && j === (h >> 1))); cv.set(x + i, y + j, bar ? F[2] : ART_GLASS[i + j < 2 ? 3 : i + j < Math.max(3, (w + h) * 0.36) ? 2 : i + j > (w + h) * 0.7 ? 0 : 1]); }
  if (o.sill) { for (let i = -2; i < w + 2; i++) { cv.set(x + i, y + h, F[4]); cv.set(x + i, y + h + 1, F[1]); } }
  if (o.shut) { const S = o.shut, sw = o.sw || Math.max(2, w >> 1); for (let j = 0; j < h; j++) for (let i = 0; i < sw; i++) { cv.set(x - 2 - i, y + j, S[j === 0 ? 4 : (j & 1) ? 3 : 2]); cv.set(x + w + 1 + i, y + j, S[j === 0 ? 3 : (j & 1) ? 2 : 1]); } }
  if (o.box) { const C = o.box; for (let i = -1; i <= w; i++) { cv.set(x + i, y + h + 1, F[3]); cv.set(x + i, y + h + 2, F[1]); const k = hash2(x + i, y); cv.set(x + i, y + h, k < 0.45 ? C : k < 0.75 ? ARB.leaf[3] : ARB.leaf[2]); if (k > 0.6) cv.set(x + i, y + h - 1, k > 0.8 ? C : ARB.leaf[3]); } }
}
/* door: yb = threshold row; arch 0 straight, 1 round top, 2 full circle */
function artDoor(cv, x, yb, w, h, D, o = {}) {
  const F = o.frame || ARB.timber, y0 = yb - h, arch = o.arch || 0, r = w / 2, ins = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= h) return false; const u = (i + 0.5 - r) / r; if (arch === 2) { const v = (j + 0.5 - h / 2) / (h / 2); return u * u + v * v <= 1.03; } if (arch === 1) return j + 0.5 >= r * (1 - Math.sqrt(Math.max(0, 1 - u * u))); if (arch === 3) return j + 0.5 >= r * 1.7 * Math.pow(Math.abs(u), 1.5) * 0.9; return true; };
  const t = o.ft || 1; for (let j = -t; j < h + (arch === 2 ? t : 0); j++) for (let i = -t; i < w + t; i++) { if (ins(i, j)) continue; let near = false; for (let b = -t; b <= t && !near; b++) for (let a = -t; a <= t; a++) if (Math.abs(a) + Math.abs(b) <= t + (t > 1 ? 1 : 0) && ins(i + a, j + b)) { near = true; break; } if (near) cv.set(x + i, y0 + j, F[i < 1 && j > 2 ? 3 : j <= 2 && i < w * 0.7 ? 4 : 2]); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (ins(i, j)) { let c; if (o.open) c = j > h - 3 ? ART_GAP2 : ART_GAP; else { const p = (i + (o.pw ? 0 : 1)) % (o.pw || 3); let T = 3 - i / w * 1.1 + (p === 0 ? -1.2 : 0); if (j < 2) T -= 0.8; if (o.band && (j === Math.round(h * 0.28) || j === Math.round(h * 0.74))) T = -1; c = T < 0 ? ARB.iron[i < 2 ? 3 : 2] : D[clamp(Math.round(T), 0, 5)]; } cv.set(x + i, y0 + j, c); }
  if (!o.open) { cv.set(x + w - 3, y0 + (h * 0.55 | 0), ARB.gold[3]); if (o.pane) { const c = x + (w >> 1); for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) if (!(j === 0 && i)) cv.set(c + i, y0 + 3 + j, ART_GLASS[i < 0 ? 2 : 1]); } }
  if (o.step !== 0) for (let i = -1; i <= w; i++) { cv.set(x + i, yb, ARB.stone[4]); cv.set(x + i, yb + 1, ARB.stone[2]); }
}

/* ------------------------------------------------------------------ props */
function artChimney(cv, x, yb, w, h, ramp = ARB.stone, o = {}) { const m = artBrick(4, 3, { s: 9 }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let T = 3.6 + m(i, j) - i / w * 1.9; if (j < 2) T += 0.7; if (j === 2) T -= 1; cv.set(x + i, yb - h + j, ramp[clamp(Math.round(T), 0, 5)]); } for (let i = -1; i <= w; i++) cv.set(x + i, yb - h, ramp[i < w * 0.6 ? 5 : 3]); for (let i = -1; i <= w; i++) cv.set(x + i, yb - h + 1, ramp[i < w * 0.6 ? 3 : 1]); for (let i = 1; i < w - 1; i++) cv.set(x + i, yb - h, ramp[0]); if (o.pot) { cv.rect(x + (w >> 1) - 1, yb - h - 3, 3, 3, ARB.red[3]); cv.rect(x + (w >> 1) + 1, yb - h - 3, 1, 3, ARB.red[1]); cv.set(x + (w >> 1), yb - h - 3, ARB.red[0]); } return [x + (w >> 1), yb - h - (o.pot ? 3 : 0)]; }
const ART_BARREL = ['.13331.', '1344321', '2555542', '1344321', '0444320', '1344321', '2555542', '1344321', '.12210.'], ART_CRATE = ['44444443', '43333332', '34222432', '32422332', '32242232', '32224232', '32222432', '21111111'];
function artBarrel(cv, x, yb, o = {}) { const B = o.ramp || ARB.oak, p = {}; for (let i = 0; i < 5; i++) p[i] = B[i]; p[5] = ARB.iron[3]; cv.map(ART_BARREL, p, x, yb - 9); if (o.open) { cv.rect(x + 1, yb - 9, 5, 1, B[4]); cv.rect(x + 2, yb - 8, 3, 1, o.open); } }
function artCrate(cv, x, yb, o = {}) { const B = o.ramp || ARB.plank, p = {}; for (let i = 0; i < 6; i++) p[i] = B[i]; cv.map(ART_CRATE, p, x, yb - 8); if (o.fill) for (let i = 0; i < 8; i++) { cv.set(x + i, yb - 9, o.fill[i % 3 === 0 ? 1 : 0]); if (i % 3 === 1) cv.set(x + i, yb - 10, o.fill[0]); } }
function artSack(cv, x, yb, R = ARB.hide) { cv.map(['..42..', '..31..', '.3443.', '344432', '344332', '233321', '.2221.'], { 1: R[1], 2: R[2], 3: R[3], 4: R[4] }, x, yb - 7); }
function artLogs(cv, x, yb, n = 4) { for (let r = 0; r < 3; r++) for (let i = 0; i < n - r; i++) { const X = x + i * 4 + r * 2, Y = yb - 4 - r * 3; cv.map(['.34.', '3543', '2431', '.11.'], { 1: ARB.timber[1], 2: ARB.timber[2], 3: ARB.oak[3], 4: ARB.oak[4], 5: ARB.oak[5] }, X, Y); } }
function artLantern(cv, x, y, F = ARB.iron) { cv.set(x, y - 1, F[2]); cv.rect(x - 1, y, 3, 1, F[1]); cv.set(x - 1, y + 1, F[2]); cv.set(x + 1, y + 1, F[1]); cv.set(x - 1, y + 2, F[2]); cv.set(x + 1, y + 2, F[1]); cv.set(x, y + 1, ART_LAMP); cv.set(x, y + 2, ART_LAMP); cv.rect(x - 1, y + 3, 3, 1, F[1]); }
const ART_LAMP = pxHex('#ffe29a');
/* leaves that climb a wall or hang from an edge */
function artIvy(cv, x, y, w, h, seed, R = ARB.leaf, dens = 0.6) { const f = artField(2.6, 2.4, 0.42, 2), W = f.W; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!cv.get(x + i, y + j)) continue; const q = ((y + j + seed * 7) % W) * W + (x + i + seed * 13) % W, k = f.rr[q], e = Math.min(i, w - 1 - i) / w * 1.4 + Math.min(j + h * 0.4, h - 1 - j) / h; if (k < dens * (0.35 + e)) cv.set(x + i, y + j, R[clamp(Math.round(1.4 + k * 4.4 - i / w), 0, 5)]); } }
function artFence(cv, x, yb, w, R = ARB.plank) { for (let i = 0; i < w; i++) { cv.set(x + i, yb - 6, R[4]); cv.set(x + i, yb - 5, R[2]); cv.set(x + i, yb - 3, R[3]); cv.set(x + i, yb - 2, R[1]); if (i % 5 === 0) { cv.rect(x + i, yb - 8, 1, 9, R[4]); cv.rect(x + i + 1, yb - 7, 1, 8, R[2]); } } }

/* ------------------------------------------------------------------ finishing */
/* the light layer: every glass, lamp or opening pixel that is still visible */
function artLight(cv, gaps = true) { const l = new PxCanvas(cv.w, cv.h), is = c => c === ART_GLASS[0] || c === ART_GLASS[1] || c === ART_GLASS[2] || c === ART_GLASS[3] || c === ART_LAMP || (gaps && (c === ART_GAP || c === ART_GAP2)); for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) if (is(cv.get(x, y))) { const e = !is(cv.get(x - 1, y)) + !is(cv.get(x + 1, y)) + !is(cv.get(x, y - 1)) + !is(cv.get(x, y + 1)); l.set(x, y, ART_GLOWC[e >= 2 ? 1 : 0]); } return l; }
/* new building sheet: ground line y = gy, footprint centre x = cx */
const artSheet = (w = 100, h = 128, cx = 50, gy = 116) => { const c = new PxCanvas(w, h); c.cx = cx; c.gy = gy; c.meta = {}; return c; };
function artMirror(cv) { const o = artSheet(cv.w, cv.h, cv.w - cv.cx, cv.gy); for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) o.d[y * cv.w + x] = cv.d[y * cv.w + cv.w - 1 - x]; for (const k in cv.meta) o.meta[k] = [cv.w - 1 - cv.meta[k][0], cv.meta[k][1]]; return o; }
function artDone(cv, sh, sd = 1, o = {}) { cv.outline(o.k || 0.66, 0.5); const w = sh || 30; if (w > 0) artShade(cv, cv.cx + w * 0.12, cv.gy - (o.sy || 2), w * 1.02, o.sr || 5, sd, 74); return cv; }
/* ------------------------------------------------------------------ humans: timber frame, plaster, thatch and red tiles */
const ART_H = { straw: artStraw(9, 1), straw2: artStraw(9, 4), tile: artTile(4.4, 4), plaster: artPlain(6, 5, 0.7, 2), stone: artRubble(6, 4.6, 2), plank: artPlank(4, { s: 5 }), brick: artBrick(6, 4, { s: 3, v: 0.8, gap: 1 }) };
/* half-timbered wall: posts, rails and braces over plaster on a stone foot */
function artFrame(cv, x, y, w, h, o = {}) {
  const B = o.beam || ARB.timber, foot = o.foot === undefined ? 4 : o.foot; artWall(cv, x, y, w, h, ART_H.plaster, o.pl || ARB.plaster, 3.6);
  if (foot) artWall(cv, x, y + h - foot, w, foot, ART_H.stone, ARB.stone, 3, { ao: 0, u: x }); const bm = (a, b, c, d) => { for (let j = 0; j < d; j++) for (let i = 0; i < c; i++) cv.set(a + i, b + j, B[c > d ? (j ? 2 : 3) : (i ? 2 : 3)]); };
  for (const p of o.posts || [0, w - 2]) bm(x + p, y, 2, h - foot); bm(x, y, w, 2); bm(x, y + h - foot - 2, w, 2); if (o.mid) bm(x, y + o.mid, w, 2);
  for (const [a, b, c, d] of o.brace || []) cv.line(x + a, y + b, x + c, y + d, B[2], 1), cv.line(x + a + 1, y + b, x + c + 1, y + d, B[1], 1);
}
/* framing of a gable triangle */
function artGableBeams(cv, cx, yE, half, rise, B = ARB.timber) { for (let i = 2; i < half - 2; i++) { const y = Math.round(yE - rise + i * rise / half) + 3; } const y1 = Math.round(yE - rise * 0.42), hw = Math.round(half * 0.55); for (let i = -hw; i < hw; i++) { cv.set(cx + i, y1, B[3]); cv.set(cx + i, y1 + 1, B[1]); } for (let y = Math.round(yE - rise + 5); y < yE; y++) if (y > y1 + 1 || y < y1) { cv.set(cx - 1, y, B[3]); cv.set(cx, y, B[1]); } for (const s of [-1, 1]) cv.line(cx + s * hw * 0.35, y1 + 2, cx + s * hw * 1.05, yE - 1, B[2]); for (let i = -half + 3; i < half - 3; i++) { cv.set(cx + i, yE - 1, B[3]); cv.set(cx + i, yE, B[1]); } }

function artHumanHouse(t, alt) {
  const cv = artSheet(), g = cv.gy, cx = cv.cx;
  if (t === 0) {   // canvas tent on poles
    const R = ARB.cream, m = artSeam(9), P = artPlain(5, 6, 0.9, 5); artGableRoof(cv, cx, g - 2, 24, 31, 9, (u, v) => m(u, v) * 0.6 + P(u, v), R, { tl: 4.1, tr: 2.1, fade: 0, curve: 1.4 });
    artFace(cv, [[cx, g - 33], [cx + 22, g], [cx - 22, g]], [cx, g, 1, 0, 0, 1], P, R, (x, y) => 3.6 - (x - cx) / 40); cv.poly([[cx + 1, g - 27], [cx + 10, g], [cx - 7, g]], (x, y) => y > g - 4 ? ART_GAP2 : ART_GAP);
    cv.poly([[cx + 1, g - 27], [cx - 7, g], [cx - 12, g - 1], [cx - 4, g - 19]], (x, y) => R[(x + (y >> 2)) & 1 ? 4 : 5]); cv.poly([[cx + 1, g - 27], [cx + 10, g], [cx + 15, g - 2], [cx + 6, g - 18]], () => R[2]);
    artLimb(cv, [[cx - 4, g - 38], [cx + 1, g - 31], [cx + 11, g]], 1.6, 1.6, ARB.oak, { hi: 4, lo: 2 }); artLimb(cv, [[cx + 5, g - 38], [cx, g - 31], [cx - 12, g]], 1.6, 1.6, ARB.oak, { hi: 5, lo: 3 });
    for (const [a, b] of [[-22, -30], [23, 30]]) { cv.line(cx + a, g - 6, cx + b, g - 1, ARB.hide[3]); cv.rect(cx + b, g - 2, 1, 3, ARB.oak[3]); } cv.rect(cx - 19, g - 13, 5, 4, ARB.red[3]); cv.rect(cx - 19, g - 13, 5, 1, ARB.red[4]); cv.set(cx - 18, g - 10, ARB.red[2]);
    artLogs(cv, cx + 14, g + 1, 3); artSack(cv, cx - 28, g + 2); return artDone(cv, 28, 3);
  }
  if (t === 1) {   // wattle hut under a thick thatch that lifts over the door
    const st = alt ? ARB.thatch2 : ARB.thatch, X = (a, w = 1) => alt ? cx - a - w : cx + a, dx = X(-9, 12);
    artFrame(cv, cx - 23, g - 23, 46, 23, { posts: alt ? [0, 14, 33, 44] : [0, 11, 28, 44], brace: alt ? [[36, 18, 43, 7]] : [[3, 7, 10, 18]], foot: 3 });
    artDoor(cv, dx, g, 12, 20, ARB.oak, { frame: ARB.timber, arch: 1, pane: 1 }); artWin(cv, X(9, 8), g - 15, 8, 7, ARB.timber, { bars: 3, shut: alt ? ARB.leaf : ARB.blue, sw: 2, box: pxHex(alt ? '#f27a8a' : '#f6d25c') });
    artThatch(cv, cx - 28, cx + 28, g - 18, g - 45, 9, 9, st, { eave: x => Math.round(5 * Math.exp(-Math.pow((x - dx - 5.5) / 8, 2))), s: alt ? 5 : 2 }); cv.meta.chim = artChimney(cv, X(8, 7), g - 36, 7, 15);
    artLogs(cv, X(-29, 14), g + 1, 3); cv.map(['..5..', '.3.3.', '31313'], { 1: ARB.leaf[2], 3: ARB.leaf[3], 5: pxHex('#f27a8a') }, X(20, 5), g - 3); return artDone(cv, 29, 5);
  }
  if (t === 2) {   // proper house: tall gable, side wing
    const rf = alt ? ARB.brown : ARB.red, gx = alt ? cx + 9 : cx - 9, X = (a, w = 1) => alt ? gx - a - w : gx + a, bl = pxHex(alt ? '#f6d25c' : '#ee6a7c');
    artFrame(cv, X(17, 23), g - 18, 23, 18, { posts: [0, 21], foot: 4 }); artWin(cv, X(25, 7), g - 13, 7, 6, ARB.timber, { bars: 3, shut: alt ? ARB.blue : ARB.leaf, box: bl }); artSlope(cv, X(14, 29), X(14, 29) + 29, g - 16, g - 42, alt ? 5 : 0, alt ? 0 : 5, ART_H.tile, rf, alt ? 3.5 : 2.9, { lip: 2 });
    cv.meta.chim = artChimney(cv, X(28, 7), g - 32, 7, 19, ARB.stone, { pot: 1 });
    artGableRoof(cv, gx, g - 24, 23, 24, 23, ART_H.tile, rf); artFrame(cv, gx - 19, g - 25, 38, 25, { posts: [0, 12, 24, 36], brace: alt ? [[2, 15, 11, 4]] : [[26, 15, 35, 4]] }); artGableFront(cv, gx, g - 24, 20, 21, ART_H.plaster, ARB.plaster, 3.7); artGableBeams(cv, gx, g - 24, 20, 21);
    artBarge(cv, gx, g - 23, 24, 25, ARB.oak, 3); artWin(cv, gx - 3, g - 35, 6, 7, ARB.timber, { bars: 3, arch: 1 }); artDoor(cv, X(1, 11), g, 11, 19, ARB.oak, { arch: 1, frame: ARB.stone, pane: 1 }); artWin(cv, X(-15, 9), g - 17, 9, 8, ARB.timber, { bars: 3, box: bl });
    artBarrel(cv, X(34, 7), g + 1); artIvy(cv, X(-20, 7), g - 22, 7, 20, 3); return artDone(cv, 32, 7);
  }
  /* rich house: stone ground floor, jettied timber storey, turret */
  const rf = ARB.red, gx = cx + 6; artRound(cv, cx - 21, g - 2, g - 52, 9, ART_H.brick, ARB.stone, 3.3); 
  artGableRoof(cv, gx, g - 43, 27, 27, 17, ART_H.tile, rf); artWall(cv, gx - 21, g - 22, 42, 22, ART_H.brick, ARB.stone, 3.4); artFrame(cv, gx - 23, g - 44, 46, 23, { foot: 0, posts: [0, 11, 22, 33, 44], brace: [[2, 18, 10, 8], [36, 8, 43, 18]] });
  for (let i = 0; i < 46; i++) { cv.set(gx - 23 + i, g - 22, ARB.timber[i % 6 < 3 ? 3 : 1]); cv.set(gx - 23 + i, g - 21, ARB.timber[i % 6 < 3 ? 1 : 0]); }
  artGableFront(cv, gx, g - 43, 24, 24, ART_H.plaster, ARB.plaster, 3.7); artGableBeams(cv, gx, g - 43, 24, 24); artBarge(cv, gx, g - 42, 28, 28, ARB.oak, 3);
  artWin(cv, gx - 4, g - 56, 8, 8, ARB.timber, { bars: 3, arch: 1 }); for (const x of [-20, -8, 14]) artWin(cv, gx + x, g - 38, 7, 9, ARB.timber, { bars: 3, box: x === -8 ? 0 : pxHex('#f27a8a') }); artWin(cv, gx + 3, g - 38, 7, 9, ARB.timber, { bars: 3 });
  artDoor(cv, gx - 6, g, 12, 19, ARB.oak, { arch: 1, frame: ARB.stone, ft: 2, band: 1 }); artWin(cv, gx - 18, g - 16, 7, 8, ARB.stone, { bars: 3, arch: 1 }); artWin(cv, gx + 11, g - 16, 7, 8, ARB.stone, { bars: 3, arch: 1 });
  artLantern(cv, gx - 9, g - 15); artLantern(cv, gx + 8, g - 15); cv.meta.chim = artChimney(cv, gx + 13, g - 58, 7, 20, ARB.stone, { pot: 1 }); for (let y = g - 58; y < g - 50; y++) for (let x = gx + 12; x < gx + 21; x++) { }
  artCone(cv, cx - 21, g - 51, g - 80, 12, artTile(4, 4), ARB.blue, 3); cv.rect(cx - 22, g - 86, 1, 7, ARB.gold[3]); cv.set(cx - 21, g - 85, ARB.gold[4]); cv.set(cx - 23, g - 84, ARB.gold[2]); artWin(cv, cx - 24, g - 44, 5, 8, ARB.stone, { arch: 1, bars: 2 }); artWin(cv, cx - 24, g - 24, 5, 8, ARB.stone, { arch: 1, bars: 2 });
  artIvy(cv, cx - 30, g - 34, 10, 34, 4); return artDone(cv, 32, 9);
}

/* ------------------------------------------------------------------ elves: grown pale wood, leaf and silver roofs, living trees */
const artGrown = (s = 1) => { const f = artField(2.4, 11, 0.45, 47), W = f.W; return (u, v) => { const U = ((Math.floor(u + Math.sin(v * 0.13 + s) * 1.4) + s * 17) % W + W) % W, V = ((Math.floor(v) + s * 11) % W + W) % W, k = V * W + U; return (f.rr[k] - 0.5) * 1.1 - (f.id[V * W + (U + 1) % W] !== f.id[k] ? 0.55 : 0); }; };
const ART_E = { wood: artGrown(1), leaf: artScale(5, 5), silver: artScale(4.6, 4.6, { v: 0.6, s: 8 }), big: (u, v) => { const c = Math.floor(u / 9.5), x = u - c * 9.5 - 4.75, a = Math.abs(x), d = v - a * 1.25, r = ((d % 5) + 5) % 5; return (hash2(c, 3) - 0.5) * 0.5 + (a < 0.6 ? 1 : a > 4.2 ? -1.3 : 0) + (r < 1 ? -0.7 : 0.1); } };
const ART_ELEAF = artRamp('#1f4038 #2f6541 #4e8f49 #7cb655 #b0d86c #e0f09c'), ART_EBLOS = artRamp('#6f5f8f #a68fb8 #d6b9d4 #f1dcea #fdf3f8 #ffffff'), ART_CRYS = artRamp('#2f4f8a #4a86bd #74c3de #b0ebf0 #e8ffff #ffffff');
/* tall roofs that sweep out at the eave */
const artSweep = t => Math.min(1, Math.pow(t, 0.9) * 0.74 + Math.pow(t, 3.4) * 0.26 + 0.02), artOnion = t => t < 0.36 ? 0.06 + t * 0.55 : 0.26 + 0.74 * Math.sin((t - 0.36) / 0.64 * Math.PI * 0.5);
function artFinial(cv, x, y, R = ARB.silver, o = {}) { cv.rect(x, y - 5, 1, 6, R[3]); cv.set(x, y - 6, R[5]); cv.set(x - 1, y - 2, R[4]); cv.set(x + 1, y - 2, R[2]); if (o.leaf) { cv.set(x + 1, y - 5, o.leaf[4]); cv.set(x + 2, y - 6, o.leaf[4]); cv.set(x + 2, y - 5, o.leaf[3]); cv.set(x - 1, y - 4, o.leaf[4]); } if (o.gem) cv.map(['.4.', '453', '343', '.2.'], { 2: ART_CRYS[1], 3: ART_CRYS[2], 4: ART_CRYS[3], 5: ART_CRYS[4] }, x - 1, y - 9); }
/* lantern on a curling branch */
function artBranchLamp(cv, x, y, d, h, B = ARB.pale) { artLimb(cv, [[x, y], [x + d * 1, y - h * 0.7], [x + d * 5, y - h], [x + d * 8, y - h + 3]], 2, 1, B, { hi: 4, lo: 2, thin: 2 }); const X = x + d * 8, Y = y - h + 4; cv.set(X, Y, B[1]); cv.map(['.g.', 'gyg', 'yyy', 'gyg'], { g: ARB.silver[2], y: ART_LAMP }, X - 1, Y + 1); }
function artElfTree(cv, x, yb, yt, blobs, ramp, o = {}) { artTrunk(cv, x, yb, yt, o.w || 7, o.wt || 4, o.bark || ARB.pale, { seed: o.s || 3, lean: o.lean || 0, bend: o.bend || 0, flare: 0.6 }); artRoots(cv, x, yb, o.w || 7, o.bark || ARB.pale, 3, 0.7); for (const b of blobs) if (!b[6]) artLimb(cv, [[x + (o.lean || 0) * 0.7, yt + 8], [(x + b[0]) / 2, (yt + b[1]) / 2 + 4], [b[0], b[1]]], 2.6, 1.4, o.bark || ARB.pale, { hi: 3, lo: 1, keep: 1 }); artFoliage(cv, blobs, ramp, { field: artField(3, 2.7, 0.45, 2), seed: o.s || 5, base: 2.5, hole: 6 }); }
/* pointed window, tall and slim */
const artElfWin = (cv, x, y, w, h, o = {}) => artWin(cv, x, y, w, h, ARB.pale, { arch: 3, bars: h > 8 ? 2 : 0, fr: 1, ...o });
function artElfDoor(cv, x, yb, w, h, o = {}) { artDoor(cv, x, yb, w, h, o.ramp || ARB.leafy, { arch: 3, frame: ARB.pale, ft: 2, pw: 4, ...o }); }

function artElfHouse(t, alt) {
  const cv = artSheet(), g = cv.gy, cx = cv.cx, W = ARB.pale, m = ART_E, X = (a, w = 1) => alt ? cx - a - w : cx + a, d = alt ? -1 : 1, LF = ART_ELEAF;
  if (t === 0) {   // tent of one folded leaf
    for (const [x, r, h, k] of [[-19, 9, 15, 0], [20, 9, 13, 1]]) artCone(cv, cx + x, g - 1, g - 1 - h, r, m.big, LF, 2.9 - k * 0.6, { p: 0.6, cu: 0.2 });
    artCone(cv, cx, g - 3, g - 40, 21, m.big, LF, 3.2, { p: 0.66, cu: 0.16 }); artLimb(cv, [[cx, g - 38], [cx + 2, g - 43], [cx + 6, g - 43]], 1.8, 1, LF, { hi: 4, lo: 2, thin: 3 });
    cv.poly([[cx, g - 26], [cx + 5, g - 14], [cx + 8, g + 1], [cx - 8, g + 1], [cx - 5, g - 14]], (x, y) => y > g - 4 ? ART_GAP2 : ART_GAP); for (const s of [-1, 1]) { artLimb(cv, [[cx, g - 28], [cx + s * 6, g - 14], [cx + s * 9, g]], 2, 2, LF, { hi: 5, lo: s < 0 ? 4 : 3 }); }
    artBranchLamp(cv, cx + 22, g, 1, 21); artMushTuft(cv, cx - 27, g); return artDone(cv, 26, 3);
  }
  if (t === 1) {   // hut grown out of one trunk
    const gx = X(-3), R = alt ? ART_EBLOS : LF; artElfTree(cv, X(20), g - 5, g - 34, [[X(13), g - 42, 8, 7, -0.3], [X(26), g - 41, 8, 7, -0.3], [X(20), g - 49, 9, 7]], R, { s: 4 + alt, w: 6, wt: 4 });
    artRound(cv, gx, g - 4, g - 30, 17, m.wood, W, 3.4, { r1: 14.5, cu: 0.22 }); artRoots(cv, gx, g, 31, W, 2, 1); artCone(cv, gx, g - 24, g - 53, 23, m.leaf, LF, 3.1, { prof: artSweep, cu: 0.24 }); artFinial(cv, gx, g - 52, LF, { leaf: LF });
    artElfDoor(cv, gx - 6, g + 1, 11, 19); artElfWin(cv, X(-15, 4), g - 16, 4, 7); artElfWin(cv, X(5, 4), g - 16, 4, 7); artLantern(cv, gx + d * 19, g - 20, ARB.silver); artMushTuft(cv, X(-25, 6), g); return artDone(cv, 28, 5);
  }
  if (t === 2) {   // two halls around a living tree
    const gx = X(-10), ax = X(15), R = alt ? ART_EBLOS : LF; artElfTree(cv, X(4), g - 14, g - 54, [[X(-6), g - 58, 9, 7, -0.4], [X(16), g - 57, 10, 8, -0.4], [X(26), g - 50, 7, 6, -0.5], [X(6), g - 63, 10, 8]], R, { s: 6 + alt, w: 8, wt: 5 });
    artRound(cv, ax, g - 3, g - 25, 14, m.wood, W, 3.2, { r1: 12.5, cu: 0.22 }); artCone(cv, ax, g - 20, g - 42, 18, m.leaf, LF, 3, { prof: artSweep, cu: 0.24 }); artFinial(cv, ax, g - 41, LF, { leaf: LF });
    artRound(cv, gx, g - 4, g - 40, 15.5, m.wood, W, 3.5, { r1: 13.5, cu: 0.22 }); artCone(cv, gx, g - 35, g - 66, 21, m.leaf, ARB.leafy, 3.1, { prof: artSweep, cu: 0.24 }); artFinial(cv, gx, g - 65, ARB.silver, { gem: 1 });
    artElfDoor(cv, gx - 5, g + 1, 11, 20); artElfWin(cv, gx - 2, g - 34, 5, 9, { sill: 1 }); for (const s of [-11, 8]) artElfWin(cv, gx + s, g - 32, 3, 8); artElfWin(cv, ax - 6, g - 15, 4, 8); artElfWin(cv, ax + 3, g - 15, 4, 8);
    artLantern(cv, gx - 9, g - 18, ARB.silver); artLantern(cv, gx + 10, g - 18, ARB.silver); artIvy(cv, X(24, 7), g - 20, 7, 20, 5, LF, 0.7); artMushTuft(cv, X(-31, 6), g); return artDone(cv, 32, 7);
  }
  /* tier 3: crystal house, a slim silver tower between two leaf halls */
  artElfTree(cv, cx + 27, g - 8, g - 46, [[cx + 19, g - 53, 8, 7, -0.4], [cx + 31, g - 50, 8, 7, -0.6], [cx + 26, g - 59, 8, 7]], ART_EBLOS, { s: 9, w: 6 }); artElfTree(cv, cx - 28, g - 8, g - 38, [[cx - 32, g - 44, 7, 6, -0.3], [cx - 21, g - 46, 8, 7, -0.3], [cx - 27, g - 51, 7, 6]], LF, { s: 7, w: 6 });
  artRound(cv, cx + 18, g - 3, g - 27, 13, m.wood, W, 3.1, { r1: 12, cu: 0.22 }); artCone(cv, cx + 18, g - 22, g - 44, 17, m.silver, ARB.silver, 2.9, { prof: artSweep, cu: 0.24 }); artFinial(cv, cx + 18, g - 43);
  artRound(cv, cx - 18, g - 3, g - 23, 13, m.wood, W, 3.6, { r1: 12, cu: 0.22 }); artCone(cv, cx - 18, g - 18, g - 40, 17, m.silver, ARB.silver, 3.3, { prof: artSweep, cu: 0.24 }); artFinial(cv, cx - 18, g - 39);
  artRound(cv, cx, g - 3, g - 58, 14, m.wood, W, 3.5, { r1: 10.5, cu: 0.22 }); artRound(cv, cx, g - 40, g - 44, 13.5, m.wood, ARB.silver, 3, { cu: 0.3 }); artCone(cv, cx, g - 54, g - 82, 16, m.silver, ARB.silver, 3.2, { prof: artSweep, cu: 0.24 }); artFinial(cv, cx, g - 80, ARB.silver, { gem: 1 });
  artElfDoor(cv, cx - 6, g + 1, 12, 22, { ramp: ARB.blue, frame: ARB.silver }); artElfWin(cv, cx - 3, g - 35, 6, 10, { bars: 3 }); artElfWin(cv, cx - 7, g - 53, 3, 8); artElfWin(cv, cx - 1, g - 54, 4, 9); artElfWin(cv, cx + 5, g - 53, 3, 8); for (const s of [-24, -15, 13, 21]) artElfWin(cv, cx + s, g - 15, 4, 8);
  for (const [x, y] of [[-28, 0], [29, 1]]) { cv.map(['..4..', '.453.', '.443.', '44332', '43322', '.322.'], { 2: ART_CRYS[1], 3: ART_CRYS[2], 4: ART_CRYS[3], 5: ART_CRYS[4] }, cx + x, g - 5 + y); } artLantern(cv, cx - 10, g - 20, ARB.silver); artLantern(cv, cx + 10, g - 20, ARB.silver); return artDone(cv, 32, 9);
}
/* tuft of grass with a tiny flower */
function artMushTuft(cv, x, y, c = '#f3f1ff') { cv.map(['..c...', '.3c.4.', '.3.34.', '231323'], { 2: ARB.leaf[1], 3: ARB.leaf[2], 4: ARB.leaf[3], 1: ARB.leaf[1], c: pxHex(c) }, x, y - 3); }
/* ------------------------------------------------------------------ dwarves: heavy blue-grey stone, copper and slate, round doors */
const ART_D = { block: artBrick(9, 6, { s: 4, v: 0.9, gap: 1.2 }), small: artBrick(6, 4, { s: 6, v: 0.8, gap: 1 }), slate: artTile(5.4, 4.6, { s: 5 }), seam: artSeam(6, { h: 10 }), rub: artRubble(6.5, 5, 4) };
/* wall that is wider at the foot */
function artBatter(cv, xc, yb, wb, wt, h, mat, ramp, tone = 3.1, o = {}) { artFace(cv, [[xc - wt / 2, yb - h], [xc + wt / 2, yb - h], [xc + wb / 2, yb], [xc - wb / 2, yb]], [xc - wb / 2, yb - h, 1, 0, 0, 1], mat, ramp, (x, y, u, v) => { const L = (wb - wt) / 2 * (1 - v / h); return tone - (x - xc) / wb * 1.1 - (v < 3 && o.ao !== 0 ? 1.2 - v * 0.3 : 0) - (v > h - 2 ? 0.5 : 0) + (u < L + 1.5 ? 0.8 : 0) - (u > wb - L - 2 ? 1 : 0); }); if (o.quoin !== 0) for (let y = 0; y < h - 1; y++) { const r = Math.floor((h - 1 - y) / 6), L = Math.round((wb - wt) / 2 * (1 - y / h)), n = r & 1 ? 4 : 6; if ((h - 1 - y) % 6 === 5) continue; for (let i = 0; i < n; i++) { cv.set(Math.round(xc - wb / 2) + L + i, yb - h + y, ramp[i === n - 1 ? 2 : (h - 1 - y) % 6 === 4 ? 5 : 4]); cv.set(Math.round(xc + wb / 2) - L - 1 - i, yb - h + y, ramp[i === 0 ? 1 : (h - 1 - y) % 6 === 4 ? 4 : 3]); } } }
/* chiselled zigzag band */
function artZig(cv, x, y, w, R, o = {}) { const h = o.h || 5; for (let i = 0; i < w; i++) { const k = Math.abs(((i + (o.off || 0)) % (h * 2 - 2)) - (h - 1)); for (let j = 0; j < h; j++) { const d = j - k; cv.set(x + i, y + j, R[d === 0 ? 5 : d > 0 ? 3 : 1]); } cv.set(x + i, y - 1, R[4]); cv.set(x + i, y + h, R[1]); } }
const artRoundDoor = (cv, xc, yb, d, D, o = {}) => artDoor(cv, xc - (d >> 1), yb, d, d + 1, D, { arch: 2, frame: ARB.stone, ft: 2, band: 1, ...o });
const artDwWin = (cv, x, y, w = 6, h = 6, F = ARB.copper) => { artWin(cv, x, y, w, h, F, { bars: 3, fr: 3 }); for (let i = -2; i < w + 2; i++) { cv.set(x + i, y - 2, ARB.blockst[5]); cv.set(x + i, y - 1, ARB.blockst[3]); } };
function artBrazier(cv, x, yb) { cv.map(['..f..', '.fyf.', 'fyyof', '55543', '.432.', '..2..', '..2..', '.432.'], { f: pxHex('#f2812c'), o: pxHex('#d9482a'), y: ART_LAMP, 2: ARB.iron[1], 3: ARB.iron[2], 4: ARB.iron[3], 5: ARB.copper[4] }, x - 2, yb - 8); }
/* emblem: a hammer */
const ART_HAMMER = ['.55555.', '.44443.', '...3...', '...3...', '..434..', '..222..'];
function artDwarfHouse(t, alt) {
  const cv = artSheet(), g = cv.gy, cx = cv.cx, B = ARB.blockst, m = ART_D, X = (a, w = 1) => alt ? cx - a - w : cx + a;
  if (t === 0) {   // den under a pile of boulders
    artStone(cv, cx + 15, g - 2, 15, 19, B, 61, { sides: 8 }); artStone(cv, cx - 14, g - 1, 15, 20, B, 64, { sides: 8 }); artStone(cv, cx + 2, g - 16, 17, 16, B, 67, { sides: 9 }); artStone(cv, cx - 24, g + 1, 6, 6, B, 68); artStone(cv, cx + 25, g + 1, 5, 5, B, 69);
    artIvy(cv, cx - 14, g - 36, 34, 12, 2, ART_ROCK_MOSS, 0.75); artRoundDoor(cv, cx + 1, g + 1, 15, ARB.oak, { frame: ARB.timber }); cv.meta.chim = artChimney(cv, cx + 10, g - 29, 6, 9, B); artBarrel(cv, cx - 24, g + 2); return artDone(cv, 27, 11);
  }
  if (t === 1) {   // squat hut
    const rf = alt ? ARB.copper : ARB.slate, rm = alt ? m.seam : m.slate; artBatter(cv, cx, g, 54, 50, 23, m.block, B, 3.2); artRoundDoor(cv, cx, g + 1, 15, ARB.oak, { frame: ARB.copper }); artDwWin(cv, X(-20, 6), g - 14); artDwWin(cv, X(14, 6), g - 14);
    artSlope(cv, cx - 29, cx + 29, g - 20, g - 40, 9, 9, rm, rf, 3.2, { lip: 2, side: 1.4 }); for (let i = -20; i < 20; i++) { cv.set(cx + i, g - 42, B[5]); cv.set(cx + i, g - 41, B[i % 6 === 0 ? 1 : 3]); cv.set(cx + i, g - 40, B[1]); }
    cv.meta.chim = artChimney(cv, X(8, 11), g - 32, 11, 19, B); artBarrel(cv, X(21, 7), g + 2); return artDone(cv, 30, 13);
  }
  if (t === 2) {   // house with a carved front
    const rf = alt ? ARB.patina : ARB.copper; cv.meta.chim = artChimney(cv, X(15, 11), g - 42, 11, 20, B); artSlope(cv, cx - 31, cx + 31, g - 26, g - 50, 10, 10, m.seam, rf, 3.2, { lip: 2, side: 1.4 }); for (let i = -21; i < 21; i++) { cv.set(cx + i, g - 52, B[5]); cv.set(cx + i, g - 51, B[i % 7 === 0 ? 1 : 3]); }
    artBatter(cv, cx, g, 58, 54, 28, m.block, B, 3.2); artZig(cv, cx - 25, g - 26, 50, B); artGableRoof(cv, cx, g - 26, 21, 17, 15, m.seam, rf, { tl: 4, tr: 2.1 }); artGableFront(cv, cx, g - 26, 18, 15, m.small, B, 3.6); artBarge(cv, cx, g - 25, 22, 18, B, 3);
    cv.map(ART_HAMMER, { 2: ARB.copper[1], 3: ARB.copper[3], 4: ARB.copper[4], 5: ARB.copper[5] }, cx - 4, g - 34); artRoundDoor(cv, cx, g + 1, 17, ARB.oak, { frame: ARB.copper }); artDwWin(cv, cx - 23, g - 15, 7, 7); artDwWin(cv, cx + 16, g - 15, 7, 7);
    artLantern(cv, cx - 12, g - 17, ARB.copper); artLantern(cv, cx + 12, g - 17, ARB.copper); return artDone(cv, 32, 15);
  }
  /* tier 3: stone hall in two terraces */
  cv.meta.chim = artChimney(cv, cx + 15, g - 62, 10, 21, B); artChimney(cv, cx - 24, g - 58, 9, 17, B); artSlope(cv, cx - 25, cx + 25, g - 58, g - 78, 11, 11, m.seam, ARB.copper, 3.3, { lip: 2, side: 1.4 }); for (let i = -15; i < 15; i++) { cv.set(cx + i, g - 80, ARB.gold[4]); cv.set(cx + i, g - 79, ARB.gold[i % 5 === 0 ? 1 : 3]); }
  artBatter(cv, cx, g - 34, 46, 44, 25, m.block, B, 3.3); artZig(cv, cx - 20, g - 57, 40, ARB.copper); for (const x of [-16, -4, 9]) artWin(cv, cx + x, g - 48, 7, 9, ARB.copper, { arch: 1, bars: 3, fr: 3 });
  for (let i = -31; i < 31; i++) for (let j = 0; j < 8; j++) cv.set(cx + i, g - 36 + j, B[j === 0 ? 5 : j < 3 ? 4 : 3]); for (let i = -31; i < 31; i++) if (((i + 31) % 8) < 5) for (let j = 0; j < 4; j++) cv.set(cx + i, g - 40 + j, B[j === 0 ? 5 : ((i + 31) % 8) === 4 ? 2 : 4]);
  artBatter(cv, cx, g, 62, 60, 30, m.block, B, 3.1); artZig(cv, cx - 28, g - 28, 56, B); for (const x of [-27, -15, 11, 23]) { for (let y = g - 21; y < g; y++) for (let i = 0; i < 5; i++) cv.set(cx + x + i, y, B[i === 0 ? 5 : i < 3 ? 4 : i === 3 ? 3 : 1]); cv.rect(cx + x - 1, g - 22, 7, 2, B[5]); cv.rect(cx + x - 1, g - 2, 7, 2, B[3]); cv.rect(cx + x + 5, g - 21, 1, 21, B[1]); }
  artRoundDoor(cv, cx, g + 1, 19, ARB.oak, { frame: ARB.gold }); artWin(cv, cx - 21, g - 17, 5, 9, ARB.copper, { arch: 1, bars: 2, fr: 3 }); artWin(cv, cx + 17, g - 17, 5, 9, ARB.copper, { arch: 1, bars: 2, fr: 3 }); artBrazier(cv, cx - 29, g + 2); artBrazier(cv, cx + 30, g + 2); return artDone(cv, 34, 17);
}
/* ------------------------------------------------------------------ orcs: hides, bone, dark timber, spikes, rust-red cloth */
const artHide = (s = 1, big = 10) => { const f = artField(big, big * 0.85, 0.42, 49), W = f.W; return (u, v) => { const U = ((Math.floor(u) + s * 21) % W + W) % W, V = ((Math.floor(v) + s * 33) % W + W) % W, k = V * W + U, e = f.id[V * W + (U + 1) % W] !== f.id[k] || f.id[((V + 1) % W) * W + U] !== f.id[k]; return (f.rr[k] - 0.5) * 1.9 + (e ? ((U + V) & 3) < 2 ? -1.5 : 0.5 : 0); }; };
const ART_O = { hide: artHide(1), hide2: artHide(3, 8), log: artLog(5), plank: artPlank(5, { s: 9, len: 17 }) };
const ART_SKULL = ['..4555..', '.455554.', '45555543', '40054003', '40054003', '.455543.', '..4043..', '..3333..'];
function artSkull(cv, x, y, horns, R = ARB.bone) { cv.map(ART_SKULL, { 0: pxHex('#3a2230'), 3: R[2], 4: R[3], 5: R[4] }, x - 4, y); if (horns) { const n = horns; artLimb(cv, [[x - 3, y + 3], [x - 5 - n, y + 2], [x - 6 - n, y - 3 - n * 0.5]], 2.6, 1.2, R, { hi: 5, lo: 3, thin: 5 }); artLimb(cv, [[x + 3, y + 3], [x + 5 + n, y + 2], [x + 6 + n, y - 3 - n * 0.5]], 2.6, 1.2, R, { hi: 4, lo: 2, thin: 4 }); } }
function artSpike(cv, x, yb, h, R = ARB.bone, l = 0) { for (let i = 0; i < h; i++) { const w = i < h * 0.5 ? 1 : 2, X = x + Math.round(l * (1 - i / h)); cv.set(X, yb - h + i, R[5]); if (w > 1) cv.set(X + 1, yb - h + i, R[3]); if (i > h * 0.75) cv.set(X + 2, yb - h + i, R[2]); } }
/* torn cloth with a claw mark */
function artRag(cv, x, y, w, h, s = 1, R = ARB.rust) { for (let i = 0; i < w; i++) { const n = h - (hash2(x + i, s) * 4 | 0) - ((i & 3) === 1 ? 2 : 0); for (let j = 0; j < n; j++) cv.set(x + i, y + j, R[clamp(3 - (i / w * 1.4 | 0) + (j === 0 ? 1 : 0) - ((i % 4) === 3 ? 1 : 0), 0, 5)]); } if (w > 6 && h > 10) for (let k = 0; k < 3; k++) cv.line(x + 2 + k * 2, y + 3, x + 1 + k * 2, y + 7, ARB.bone[4]); }
function artTorch(cv, x, yb, h = 13) { cv.rect(x, yb - h, 2, h, ARB.dark[3]); cv.rect(x + 1, yb - h, 1, h, ARB.dark[1]); cv.map(['..f.', '.ff.', 'fyyf', 'oyyo', '.33.'], { f: pxHex('#f2812c'), o: pxHex('#d9482a'), y: ART_LAMP, 3: ARB.iron[2] }, x - 1, yb - h - 5); }
/* row of sharpened logs */
function artPalisade(cv, x, yb, w, h, o = {}) { const R = o.ramp || ARB.dark, lw = 5; for (let i = 0; i < w; i++) { const k = Math.floor(i / lw), ix = i - k * lw, H = h + (hash2(k, x + 3) * 4 | 0) - Math.abs(ix - 2) * 1.6 | 0; for (let j = 0; j < H; j++) { const tie = j === Math.round(h * 0.68) || j === Math.round(h * 0.68) - 1; let T = [3.6, 4.4, 3.4, 2.4, 0.8][ix] - i / w * 0.8 + (hash2(k * 3 + ix, (j / 5) | 0) - 0.5) * 0.8; if (j > H - 4) T += 1; if (tie) T = 5.4 - ix * 0.3; cv.set(x + i, yb - 1 - j, (tie ? ARB.hide : R)[clamp(Math.round(T), 0, 5)]); } } }
function artOrcHouse(t, alt) {
  const cv = artSheet(), g = cv.gy, cx = cv.cx, m = ART_O, X = (a, w = 1) => alt ? cx - a - w : cx + a, d = alt ? -1 : 1, bo = ARB.bone;
  if (t === 0) {   // tent of stitched hides
    for (const [a, b] of [[-7, 5], [8, -6], [-2, 1]]) artLimb(cv, [[cx + a, g - 45], [cx + b * 0.4, g - 34]], 1.8, 2, ARB.timber, { hi: 4, lo: 2 }); artCone(cv, cx, g - 4, g - 38, 24, m.hide, ARB.hide, 3.1, { p: 0.95, cu: 0.2 });
    cv.poly([[cx + 1, g - 25], [cx + 7, g + 1], [cx - 7, g + 1]], (x, y) => y > g - 4 ? ART_GAP2 : ART_GAP); cv.poly([[cx + 1, g - 25], [cx + 7, g + 1], [cx + 14, g - 1], [cx + 7, g - 16]], (x) => ARB.hide2[x & 3 ? 3 : 2]); artRag(cv, cx - 4, g - 30, 9, 6, 2);
    artLimb(cv, [[cx - 27, g + 1], [cx - 27, g - 17]], 2, 2, ARB.timber, { hi: 4, lo: 1 }); artSkull(cv, cx - 27, g - 22, 2); for (const x of [18, 23, 28]) artSpike(cv, cx + x, g + 1, 7, ARB.timber, -2); return artDone(cv, 28, 19);
  }
  if (t === 1) {   // hide dome held by great ribs
    const R = alt ? ARB.hide2 : ARB.hide; artRound(cv, cx, g - 4, g - 13, 24, m.hide2, R, 2.9, { cu: 0.2, ao: 0 }); artDome(cv, cx, g - 14, 25, 31, 6, R, { tone: 2.8, k: 2.4, tex: (x, y) => m.hide(x, y) });
    for (const [a, k] of [[-24, 0], [-13, 1], [14, 1], [25, 0]]) artLimb(cv, [[cx + a * 1.06, g - 1], [cx + a * 1.12, g - 18], [cx + a * 0.75, g - 36 - k * 4], [cx + a * 0.12, g - 45 - k]], 4, 1.8, bo, { hi: a < 0 ? 5 : 4, lo: a < 0 ? 3 : 2 });
    cv.poly([[cx - 6, g - 21], [cx + 6, g - 21], [cx + 8, g + 1], [cx - 8, g + 1]], (x, y) => y > g - 4 ? ART_GAP2 : ART_GAP); artLimb(cv, [[cx - 9, g + 1], [cx - 8, g - 14], [cx - 5, g - 23]], 3, 2, bo, { hi: 5, lo: 3 }); artLimb(cv, [[cx + 8, g + 1], [cx + 7, g - 14], [cx + 4, g - 23]], 3, 2, bo, { hi: 4, lo: 2 }); artRag(cv, cx - 6, g - 21, 12, 8, 4 + alt); artSkull(cv, cx, g - 29, 3);
    artTorch(cv, X(-29, 2), g + 2, 15); for (const x of [22, 27]) artSpike(cv, X(x, 2), g + 2, 8, ARB.timber, d); cv.meta.chim = [cx, g - 46]; return artDone(cv, 30, 21);
  }
  if (t === 2) {   // longhouse, roof almost down to the ground
    const R = alt ? ARB.hide2 : ARB.hide; artGableRoof(cv, cx, g - 8, 30, 39, 19, m.hide, R, { tl: 3.7, tr: 2, ridge: ARB.dark, curve: -1.5 }); for (let i = 0; i < 4; i++) artSpike(cv, cx - 1, g - 47 - i * 5, 5, bo);
    artWall(cv, cx - 26, g - 9, 52, 9, m.log, ARB.dark, 3.2, { ao: 0 }); artFace(cv, [[cx, g - 44], [cx + 26, g - 8], [cx - 26, g - 8]], [cx - 26, g - 8, 1, 0, 0, 1], m.plank, ARB.dark, (x, y) => 3.4 - (x - cx) / 40); for (const s of [-1, 1]) artLimb(cv, [[cx + s * 31, g - 5], [cx, g - 47], [cx - s * 7, g - 56]], 3.4, 2.4, ARB.timber, { hi: s > 0 ? 3 : 5, lo: 1 });
    artLimb(cv, [[cx - 7, g - 55], [cx - 11, g - 59], [cx - 11, g - 64]], 2.4, 1, bo, { hi: 5, lo: 3, thin: 5 }); artLimb(cv, [[cx + 7, g - 55], [cx + 11, g - 59], [cx + 11, g - 64]], 2.4, 1, bo, { hi: 4, lo: 2, thin: 4 });
    artDoor(cv, cx - 7, g + 1, 14, 22, ARB.timber, { open: 1, frame: ARB.timber, ft: 2 }); artRag(cv, cx - 7, g - 21, 14, 9, 6); artSkull(cv, cx, g - 33, 4); artWin(cv, cx - 18, g - 14, 4, 5, ARB.timber, {}); artWin(cv, cx + 14, g - 14, 4, 5, ARB.timber, {});
    artTorch(cv, cx - 14, g + 2, 13); artTorch(cv, cx + 13, g + 2, 13); artRag(cv, cx - 25, g - 12, 6, 12, 7); artRag(cv, cx + 19, g - 12, 6, 12, 8); cv.meta.chim = [cx, g - 64]; return artDone(cv, 32, 23);
  }
  /* tier 3: stronghold of logs */
  const tw = X(-13); artPalisade(cv, tw - 13, g - 30, 26, 32); artCone(cv, tw, g - 56, g - 82, 18, m.hide, ARB.hide, 3, { p: 0.95, cu: 0.2 }); for (const [a, b] of [[-5, 3], [5, -3]]) artLimb(cv, [[tw + a, g - 88], [tw + b * 0.3, g - 79]], 1.8, 2, ARB.timber, { hi: 4, lo: 2 }); artWin(cv, tw - 7, g - 49, 5, 6, ARB.timber, {}); artWin(cv, tw + 3, g - 49, 5, 6, ARB.timber, {}); artRag(cv, tw - 5, g - 40, 10, 14, 11);
  artSlope(cv, X(-1, 32), X(-1, 32) + 32, g - 26, g - 50, 3, 3, m.hide, ARB.hide, 2.9, { lip: 2 }); for (let i = 0; i < 5; i++) artSpike(cv, X(2 + i * 6, 2), g - 49, 6, bo);
  artPalisade(cv, cx - 31, g, 62, 29); artDoor(cv, cx - 9, g + 1, 18, 23, ARB.timber, { arch: 1, frame: ARB.timber, ft: 2, band: 1, pw: 4 }); artSkull(cv, cx, g - 33, 7); artRag(cv, cx - 25, g - 21, 9, 16, 12); artRag(cv, cx + 16, g - 21, 9, 16, 13); artTorch(cv, cx - 14, g + 2, 17); artTorch(cv, cx + 13, g + 2, 17);
  for (const s of [-1, 1]) { artSpike(cv, cx + s * 30, g + 3, 11, bo, s * 3); artSpike(cv, cx + s * 26, g + 3, 8, bo, s * 2); } cv.meta.chim = [X(20), g - 52]; return artDone(cv, 34, 25);
}
/* ------------------------------------------------------------------ kabouters: houses in mushrooms */
const ART_SPOTS = [[[-0.42, -0.42, 0.2], [0.18, -0.62, 0.19], [0.56, -0.05, 0.17], [-0.05, 0.02, 0.2], [-0.72, 0.22, 0.15], [0.3, 0.52, 0.14], [-0.36, 0.55, 0.13], [0.84, 0.4, 0.11]], [[-0.3, -0.55, 0.19], [0.42, -0.36, 0.2], [-0.62, 0.02, 0.18], [0.08, 0.1, 0.19], [0.74, 0.22, 0.14], [-0.18, 0.62, 0.12], [0.44, 0.6, 0.12]], [[0, -0.5, 0.22], [-0.55, -0.12, 0.19], [0.52, -0.1, 0.19], [-0.2, 0.34, 0.16], [0.28, 0.42, 0.14]]];
const ART_CAPS = { red: ARB.capred, brown: ARB.capbrown, yellow: ARB.capyel, blue: artRamp('#262a5c #3a4c93 #5278c4 #7fa9e2 #b4d3f4 #e6f3ff'), pink: artRamp('#5a2148 #94386a #cf5c8b #ee8cae #fcbccd #ffe4ea') };
const artStemMat = (s => { const f = artField(2.6, 12, 0.45, 51), W = f.W; return (u, v) => (f.rr[((Math.floor(v) + s) % W + W) % W * W + ((Math.floor(u) + s) % W + W) % W] - 0.5) * 0.9; })(5);
/* one mushroom: stem with a cap. c = cap colour name */
function artShroom(cv, x, yb, rs, hs, rx, ry, c, sp = 0, o = {}) {
  const rb = o.rb || Math.round(ry * 0.34 + 1), yt = yb - hs; artRound(cv, x, yb, yt - 4, rs * 1.06, artStemMat, ARB.stem, 3.5, { r1: rs * 0.92, cu: 0.24, ao: 0 });
  for (let y = yt - 2; y < yt + rb + 4; y++) for (let X = Math.floor(x - rs); X <= x + rs; X++) { const q = ARB.stem.indexOf(cv.get(X, y)); if (q > 0 && y < yt + rb * Math.sqrt(Math.max(0, 1 - Math.pow((X - x) / rx, 2))) + 3) cv.set(X, y, ARB.stem[Math.max(0, q - 2)]); }   // shade of the cap
  artDome(cv, x, yt, rx, ry, rb, ART_CAPS[c], { spots: c === 'brown' && !o.sp ? [] : ART_SPOTS[sp], spotRamp: ARB.spot, tone: 2.75, k: 2.7, pow: 2.15, squash: 0.95 });
  if (c === 'brown') { const R = ART_CAPS.brown; for (const [a, b, n] of [[-0.5, -0.45, 5], [-0.62, -0.2, 3], [-0.25, -0.68, 4]]) for (let i = 0; i < n; i++) cv.set(Math.round(x + a * rx + i), Math.round(yt + b * ry), R[5]); }
}
const artTinyWin = (cv, x, y, d = 6, o = {}) => artWin(cv, x, y, d, d, ARB.oak, { arch: 2, bars: 3, fr: 3, ...o });
const artTinyDoor = (cv, x, yb, w, h, D, o = {}) => artDoor(cv, x, yb, w, h, D, { arch: 1, frame: ARB.oak, ft: 2, pane: 1, pw: 3, ...o });
/* crooked stove pipe */
function artPipe(cv, x, y, h = 9, s = 1) { const R = ARB.stone; for (let j = 0; j < h; j++) { const X = x + (j < h * 0.45 ? s : 0); for (let i = 0; i < 5; i++) cv.set(X + i, y - h + j, R[clamp([4, 4, 3, 2, 1][i] + (j % 4 === 3 ? -1 : 0), 0, 5)]); } for (let i = -1; i < 6; i++) { cv.set(x + s + i, y - h, R[i < 3 ? 5 : 3]); cv.set(x + s + i, y - h + 1, R[i < 3 ? 3 : 1]); } cv.rect(x + s + 1, y - h, 3, 1, R[0]); return [x + s + 2, y - h - 1]; }
function artToadlet(cv, x, yb, c = 'red', s = 1) { const R = ART_CAPS[c]; cv.map(s > 1 ? ['..444..', '.45w43.', '4w4433w', '3333222', '..fe...', '..fe...'] : ['.44.', '4w32', '.fe.'], { 2: R[1], 3: R[2], 4: R[3], 5: R[4], w: ARB.spot[3], f: ARB.stem[4], e: ARB.stem[2] }, x, yb - (s > 1 ? 5 : 2)); }
/* little wooden balcony round a stem */
function artRail(cv, xc, y, r) { for (let i = -r; i <= r; i++) { cv.set(xc + i, y, ARB.oak[4]); cv.set(xc + i, y + 1, ARB.oak[2]); if ((i + 99) % 3 === 0) cv.rect(xc + i, y - 4, 1, 4, ARB.oak[4]); cv.set(xc + i, y - 4, ARB.oak[5]); } }
function artGnomeHouse(t, alt) {
  const cv = artSheet(), g = cv.gy, cx = cv.cx, X = (a, w = 1) => alt ? cx - a - w : cx + a;
  if (t === 0) { artShroom(cv, cx, g - 2, 12, 17, 23, 20, 'red', 0); artTinyDoor(cv, cx - 5, g + 1, 9, 14, ARB.leafy); artTinyWin(cv, cx + 6, g - 14, 4, { bars: 0 }); artMushTuft(cv, cx - 21, g + 1, '#f6d25c'); artToadlet(cv, cx + 17, g + 2, 'red', 2); return artDone(cv, 20, 27); }
  if (t === 1) {
    artShroom(cv, cx, g - 3, 16, 22, 27, 25, alt ? 'yellow' : 'red', alt ? 1 : 0); cv.meta.chim = artPipe(cv, X(11, 5), g - 41, 9, alt ? -1 : 1); artTinyDoor(cv, cx - 5, g + 1, 11, 17, alt ? ARB.blue : ARB.leafy); artTinyWin(cv, cx - 14, g - 16, 6); artTinyWin(cv, cx + 9, g - 16, 6);
    artMushTuft(cv, X(-25, 6), g + 1, '#f27a8a'); artToadlet(cv, X(20, 7), g + 2, alt ? 'red' : 'brown', 2); artToadlet(cv, X(27, 4), g + 2, alt ? 'red' : 'brown'); return artDone(cv, 27, 29);
  }
  if (t === 2) {   // two caps grown together
    const a = X(-9), b = X(16); artShroom(cv, b, g - 3, 12, 14, 18, 15, alt ? 'red' : 'yellow', 2); artShroom(cv, a, g - 4, 15, 36, 24, 24, alt ? 'brown' : 'red', alt ? 1 : 0); cv.meta.chim = artPipe(cv, X(1, 5), g - 55, 9, alt ? -1 : 1);
    artTinyDoor(cv, a - 5, g + 1, 11, 17, alt ? ARB.leafy : ARB.blue); artTinyWin(cv, a - 3, g - 33, 7); artTinyWin(cv, a - 13, g - 18, 5); artTinyWin(cv, a + 9, g - 18, 5); artTinyWin(cv, b - 6, g - 13, 6); artTinyWin(cv, b + 4, g - 13, 5);
    artRail(cv, a, g - 24, 9); artMushTuft(cv, X(-30, 6), g + 1, '#f6d25c'); artToadlet(cv, X(27, 4), g + 2); artLantern(cv, a + (alt ? -9 : 9), g - 10); return artDone(cv, 32, 31);
  }
  artShroom(cv, cx - 20, g - 4, 11, 18, 16, 14, 'yellow', 2); artShroom(cv, cx + 21, g - 4, 11, 24, 16, 14, 'brown', 1); artShroom(cv, cx, g - 4, 17, 46, 30, 29, 'red', 0);
  /* dormer in the big cap */
  artGableRoof(cv, cx + 1, g - 57, 9, 9, 8, ART_H.tile, ARB.brown); artWall(cv, cx - 6, g - 58, 14, 8, artPlain(), ARB.stem, 3.6); artFace(cv, [[cx + 1, g - 66], [cx + 9, g - 57], [cx - 7, g - 57]], [0, 0, 1, 0, 0, 1], artPlain(), ARB.stem, 3.5); artBarge(cv, cx + 1, g - 56, 10, 10, ARB.oak, 2); artTinyWin(cv, cx - 2, g - 60, 7); cv.meta.chim = artPipe(cv, cx + 13, g - 66, 10, 1);
  artTinyDoor(cv, cx - 6, g + 1, 13, 19, ARB.leafy, { band: 1 }); for (const [x, y, d] of [[-14, -20, 6], [9, -20, 6], [-12, -40, 6], [-3, -41, 7], [7, -40, 6], [-24, -18, 6], [18, -25, 6], [21, -12, 5], [-26, -9, 4]]) artTinyWin(cv, cx + x, g + y, d);
  artRail(cv, cx, g - 28, 13); artLantern(cv, cx - 10, g - 14); artLantern(cv, cx + 10, g - 14); artMushTuft(cv, cx - 31, g + 1, '#f27a8a'); artMushTuft(cv, cx + 26, g + 1, '#f6d25c'); artToadlet(cv, cx - 14, g + 3); return artDone(cv, 34, 33);
}
function artBuildings(add) {
  const put = (n, cv, gaps) => add(n, cv, cv.cx, cv.gy, cv.meta, artLight(cv, gaps));
  const H = [artHumanHouse, artElfHouse].concat(typeof artDwarfHouse === 'function' ? [artDwarfHouse] : [], typeof artOrcHouse === 'function' ? [artOrcHouse] : [], typeof artGnomeHouse === 'function' ? [artGnomeHouse] : []);
  H.forEach((f, r) => { for (let t = 0; t < 4; t++) { put(`b_house_${r}_${t}`, f(t, 0)); if (t === 1 || t === 2) put(`b_house_${r}_${t}_b`, f(t, 1)); } });
}
