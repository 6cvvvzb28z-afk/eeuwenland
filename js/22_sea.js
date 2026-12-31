'use strict';
/* The floor of the sea. Along a coast lies a flat shelf where the sand shines through, here a narrow one and there a wide one. Behind it the ground falls away to
   the deep, where there are hills, a few mounts that nearly reach the light, and long trenches. The shader (seaCol in 62_gl.js) shows it, so you can see how deep it is.
   G.elev under water: 97 is the level of the sea, the lower the deeper, 5 is the bottom of the deepest trench. A new world gets it from genWorld, a world that was
   saved before there was a floor gets it once when it is opened (S.bodem). */
/* d = 0 at the places to measure from and very large everywhere else; two sweeps over the map are enough to know every distance nearly exactly, in tiles */
function sweepDist(d, W, H) {
  const N = W * H, R2 = 1.414;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { let m = d[i]; if (!m) continue; if (x && d[i - 1] + 1 < m) m = d[i - 1] + 1; if (y) { const j = i - W; if (d[j] + 1 < m) m = d[j] + 1; if (x && d[j - 1] + R2 < m) m = d[j - 1] + R2; if (x < W - 1 && d[j + 1] + R2 < m) m = d[j + 1] + R2; } d[i] = m; }
  for (let y = H - 1, i = N - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) { let m = d[i]; if (!m) continue; if (x < W - 1 && d[i + 1] + 1 < m) m = d[i + 1] + 1; if (y < H - 1) { const j = i + W; if (d[j] + 1 < m) m = d[j] + 1; if (x < W - 1 && d[j + 1] + R2 < m) m = d[j + 1] + R2; if (x && d[j - 1] + R2 < m) m = d[j - 1] + R2; } d[i] = m; }
  return d;
}
/* how far is every tile of sea or lake from the land (0 = land)? A lake that lies as low as the sea has a floor as well.
   calm: for the waves that roll in; where a quay or a dam is nearer than a real shore the water is still, and the distance is large */
function coastDist(g, d, calm) {
  const N = g.N, E = g.elev, Z = g.terr, K = g.kad; if (!d || d.length !== N) d = new Float32Array(N); let made = 0; for (let i = 0; i < N; i++) { d[i] = Z[i] <= T.SHALLOW || Z[i] === T.LAKE && E[i] < 97 ? 1e4 : 0; if (K && K[i] && !d[i]) made = 1; } sweepDist(d, g.W, g.H);
  if (calm && made) { const q = new Float32Array(N); for (let i = 0; i < N; i++) q[i] = K[i] && !d[i] ? 0 : 1e4; sweepDist(q, g.W, g.H); for (let i = 0; i < N; i++) if (d[i] && q[i] < d[i] + 1.6) d[i] = 1e4; } return d;
}
function seaFloor(g) {
  const W = g.W, H = g.H, E = g.elev, Z = g.terr, K = g.kad; { const q = []; for (let i = 0; i < g.N; i++) if (Z[i] === T.LAKE && E[i] < 97) q.push(i); for (let z = 0; z < q.length; z++) for (const o of [1, -1, W, -W]) { const j = q[z] + o; if (j >= 0 && j < g.N && Z[j] === T.LAKE && E[j] >= 97 && E[j] < 108) { E[j] = 94; q.push(j); } } }      /* one lake has one level */
  const d = coastDist(g), a = new Noise(g.seed * 3 + 101), b = new Noise(g.seed * 5 + 211);
  const made = (x, y) => { if (!K) return false; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < W && Y < H && K[Y * W + X]) return true; } return false; };       /* harbours keep the depth they were dug to */
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const q = d[i]; if (!q || made(x, y)) continue; const shelf = clamp(5.2 + a.fbm(x * 0.024, y * 0.024, 3) * 13, 1.8, 13), fall = 7 + a.at(x * 0.05 + 40, y * 0.05) * 5, off = smooth(shelf, shelf + fall, q), far = smooth(shelf + fall, shelf + fall + 30, q);
    let h = 95 - 8.5 * Math.pow(Math.min(1, q / shelf), 0.85) - 41 * off - 19 * far + a.at(x * 0.31, y * 0.31) * 1.6;
    h += b.fbm(x * 0.075, y * 0.075, 3) * 20 * off;                                                                                    /* hills and hollows */
    const m = b.at(x * 0.052 + 40, y * 0.052 + 70); if (m > 0.42) h += (m - 0.42) * 150 * off;                                          /* a mount under water */
    const r = Math.abs(b.fbm(x * 0.013 + 9, y * 0.013 + 4, 2)); if (r < 0.06) h -= 24 * smooth(0.06, 0.012, r) * far;                    /* a trench */
    h -= 26 * smooth(15, 1, Math.min(x, y, W - 1 - x, H - 1 - y) + a.at(x * 0.11, y * 0.11) * 6) * off;                                 /* deep at the edge of the world */
    if (Z[i] === T.LAKE) h = 95 - (95 - h) * 0.72; E[i] = clamp(h, 5, 95);
  }
}
