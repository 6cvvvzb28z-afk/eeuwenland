'use strict';
/* Sound: everything you hear is worked out here from numbers. There are no recordings and no files.
   1. synth(sr)    arithmetic that fills arrays: an axe on wood, a blackbird, a harp string, nine seconds of brook.
   2. engine(ctx)  mixes loops ("beds"), single sounds and music in one Web Audio graph. It runs the same way in a
                   live AudioContext and in an OfflineAudioContext, so the tests hear exactly what the player hears.
   3. Sound        the small object the game talks to; looks after iOS, the two switches and errors.
   Without Web Audio every call simply does nothing. Never uses the random numbers of the simulation. */

const Sound = (() => {
  const TAU = Math.PI * 2, clip = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => { const t = clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const dB = d => Math.pow(10, d / 20), hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const rng = seed => { let s = (seed | 0) || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ================================================================== 1. synthesis: numbers in, numbers out */
  function synth(sr) {
    const len = s => Math.max(16, Math.round(s * sr)), buf = s => new Float32Array(len(s));

    /* white noise (xorshift: quick, and the same every time) */
    function white(n, r) { const x = new Float32Array(n); let s = (r() * 4294967296) | 1; for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; x[i] = s / 2147483648; } return x; }

    /* one filter over a whole array: lp, hp or bp. f is a number or a function of time in seconds.
       loop = first run once around so that the end flows into the beginning */
    const C = new Float64Array(5);
    function coef(kind, f, q) { const w = TAU * clip(f, 8, sr * 0.47) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), k = 1 / (1 + al); C[3] = -2 * c * k; C[4] = (1 - al) * k; if (kind === 'lp') { C[1] = (1 - c) * k; C[0] = C[2] = C[1] / 2; } else if (kind === 'hp') { C[1] = -(1 + c) * k; C[0] = C[2] = -C[1] / 2; } else { C[0] = al * k; C[1] = 0; C[2] = -C[0]; } }
    function filt(x, kind, f, q = 0.707, loop) {
      const n = x.length, dyn = typeof f === 'function', B = dyn ? 32 : n; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let pass = loop ? 0 : 1; pass < 2; pass++) for (let i = 0; i < n; i += B) {
        coef(kind, dyn ? f(i / sr) : f, q); const b0 = C[0], b1 = C[1], b2 = C[2], a1 = C[3], a2 = C[4], e = Math.min(n, i + B);
        if (pass) for (let k = i; k < e; k++) { const v = x[k], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[k] = y; }
        else for (let k = i; k < e; k++) { const v = x[k], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; }
      }
      return x;
    }
    /* multiply by a loudness curve, a function of time in seconds */
    function env(x, e) { const n = x.length; let a = e(0); for (let i = 0; i < n; i += 16) { const b = e((i + 16) / sr), m = Math.min(16, n - i), d = (b - a) / 16; for (let k = 0; k < m; k++) x[i + k] *= a + d * k; a = b; } return x; }
    const gain = (x, g) => { for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
    const rms = x => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / x.length) || 1e-9; };
    const add = (y, at, x, g = 1) => { const o = Math.round(at * sr), n = Math.min(x.length, y.length - o); for (let i = Math.max(0, -o); i < n; i++) y[o + i] += x[i] * g; return y; };
    const wrap = (y, at, x, g = 1) => { const n = y.length, o = ((Math.round(at * sr) % n) + n) % n; for (let i = 0; i < x.length; i++) { const k = o + i; y[k < n ? k : k % n] += x[i] * g; } return y; };

    const tail = x => { const n = x.length, z = Math.min(len(0.02), (n * 0.15) | 0); for (let i = 0; i < z; i++) x[n - 1 - i] *= i / z; return x; };

    /* loudness curves */
    const hit = (a, d) => t => t < a ? t / a : Math.exp(-(t - a) / d);                                    // sudden, then dying out
    const arc = (s, p = 0.5, k = 1) => t => { const u = t / s; if (u <= 0 || u >= 1) return 0; const v = u < p ? u / p : (1 - u) / (1 - p); return Math.pow(v * v * (3 - 2 * v), k); };   // swells and fades
    const line = (...p) => t => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return mix(p[i - 1][1], p[i][1], (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p[p.length - 1][1]; };
    const curve = (...p) => t => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return mix(p[i - 1][1], p[i][1], ease(p[i - 1][0], p[i][0], t)); return p[p.length - 1][1]; };

    /* a puff of noise with an even loudness g before the curve is applied */
    function puff(y, at, sec, g, e, kind, f, q, r) { const x = filt(white(len(sec), r), kind, f, q); gain(x, g / rms(x)); return add(y, at, tail(env(x, e))); }

    /* struck things: every mode is a sine that dies out: [frequency, loudness, seconds until silent] */
    function ring(y, at, g, modes) {
      const o = Math.round(at * sr);
      for (const m of modes) {
        if (m[0] > sr * 0.45) continue; const w = TAU * m[0] / sr, k = Math.exp(-6.9 / (m[2] * sr)), c = 2 * k * Math.cos(w), d = k * k, n = Math.min(y.length - o, (m[2] * clip((72 + 8.686 * Math.log(m[1] * g + 1e-9)) / 60, 0.05, 1.25) * sr) | 0);
        let a = 0, b = g * m[1] * k * Math.sin(w); for (let i = 0; i < n; i++) { y[o + i] += a; const q = c * b - d * a; a = b; b = q; }
      }
      return y;
    }
    /* a tone with a moving pitch: f(t) and e(t) are functions of time, hs the loudness of its overtones */
    function tone(y, at, sec, g, f, e, hs = [1]) {
      const n = len(sec), o = Math.round(at * sr), K = hs.length, z = Math.min(sec * 0.15, 0.02), E = t => t > sec - z ? e(t) * Math.max(0, (sec - t) / z) : e(t); let ph = 0, a = E(0) * g, w = f(0);
      for (let i = 0; i < n; i += 16) {
        const t = (i + 16) / sr, a2 = E(t) * g, w2 = f(t);
        for (let k = 0; k < 16 && i + k < n; k++) { const j = o + i + k; ph += TAU * (w + (w2 - w) * k / 16) / sr; if (j < 0 || j >= y.length) continue; let s = 0; for (let h = 0; h < K; h++) if (hs[h] && w * (h + 1) < sr * 0.45) s += hs[h] * Math.sin(ph * (h + 1)); y[j] += s * (a + (a2 - a) * k / 16); }
        a = a2; w = w2; if (ph > 6283) ph -= TAU * 1000;
      }
      return y;
    }
    /* whistled notes for birds: [start, length, pitch from, pitch to, loudness, peak position, bend] */
    function tweet(y, at, g, notes, hs = [1, 0.06], wob = 0, wr = 30) {
      for (const [t0, d, f0, f1, l = 1, p = 0.4, b = 1] of notes) { const q = Math.log(f1 / f0); tone(y, at + t0, d, g * l, t => f0 * Math.exp(q * Math.pow(clip(t / d, 0, 1), b)) * (1 + wob * Math.sin(TAU * wr * t)), arc(d, p, 0.7), hs); }
      return y;
    }
    /* a throat: pulses from the vocal cords through moving resonances.
       f(t) pitch, F(t) = [[frequency, width, loudness], ..], a(t) loudness; br breath, jit wobble, rough = growl */
    function throat(sec, f, F, a, r, o = {}) {
      const n = len(sec), y = new Float32Array(n), K = F(0).length, z = new Float64Array(K * 7), jit = o.jit === undefined ? 0.012 : o.jit, br = o.br === undefined ? 0.05 : o.br, rough = o.rough || 0, hiss = white(n, r);
      let ph = r(), per = 1, am = 1, alt = 0, last = 0, f0 = f(0), l0 = a(0), dl = 0, x1 = 0, x2 = 0;
      for (let i = 0; i < n; i++) {
        if (!(i & 31)) {
          const t = i / sr, Q = F(t); f0 = f(t); l0 = a(t); dl = (a((i + 32) / sr) - l0) / 32;
          for (let k = 0; k < K; k++) { const w = TAU * clip(Q[k][0], 20, sr * 0.46) / sr, al = Math.sin(w) * Q[k][1] / (2 * Q[k][0]), q = 1 / (1 + al), j = k * 7; z[j] = al * q * Q[k][2]; z[j + 1] = -2 * Math.cos(w) * q; z[j + 2] = (1 - al) * q; }
        }
        ph += f0 * per / sr; if (ph >= 1) { ph -= 1; per = 1 + (r() - 0.5) * 2 * jit; am = 1 - r() * jit * 6; alt ^= 1; if (alt) am *= 1 - rough; }
        let g = 0; if (ph < 0.42) { const p = ph / 0.42; g = p * p * (3 - 2 * p); } else if (ph < 0.6) { const p = (ph - 0.42) / 0.18; g = 1 - p * p; }
        g *= am; const v = (g - last) * sr / f0 * 0.12 + hiss[i] * br * (0.35 + g), dx = v - x2; last = g; x2 = x1; x1 = v; let s = 0;
        for (let k = 0; k < K; k++) { const j = k * 7, u = z[j] * dx - z[j + 1] * z[j + 3] - z[j + 2] * z[j + 4]; z[j + 4] = z[j + 3]; z[j + 3] = u; s += u; }
        y[i] = s * (l0 + dl * (i & 31));
      }
      return y;
    }
    const VOW = { a: [[760, 110, 1], [1200, 130, 0.55], [2600, 220, 0.16]], e: [[520, 90, 1], [1850, 140, 0.4], [2500, 220, 0.2]], i: [[310, 70, 1], [2250, 160, 0.3], [2950, 240, 0.2]], o: [[540, 90, 1], [860, 110, 0.55], [2450, 220, 0.06]], u: [[340, 80, 1], [820, 110, 0.3], [2300, 220, 0.04]], x: [[500, 100, 1], [1500, 150, 0.35], [2500, 220, 0.12]] };
    const blend = (A, B, t) => A.map((p, k) => [mix(p[0], B[k][0], t), mix(p[1], B[k][1], t), mix(p[2], B[k][2], t)]);

    /* how loud this sounds on a phone: highest 60 ms, low tones count less */
    function loud(chs, low = 170) {
      let m = 0; const w = len(0.06), hop = len(0.015), S = [];
      for (const c of chs) { const x = filt(Float32Array.from(c), 'hp', low), h = filt(Float32Array.from(x), 'hp', 1500); for (let i = 0; i < x.length; i++) x[i] += h[i] * 0.55; S.push(x); }
      const n = chs[0].length; for (let i = 0; i < n; i += hop) { let s = 0, c = 0; for (const x of S) for (let k = i; k < i + w && k < n; k += 2) { s += x[k] * x[k]; c++; } if (c > 8) m = Math.max(m, s / Math.max(c, S.length * w * 0.5)); }
      return Math.sqrt(m) || 1e-9;
    }
    /* finish a single sound: no jump at either end, and a known loudness (0.1 = the reference) */
    function fin(y, a = 0.0006, z = 0.012, low = 170) { let L = Array.isArray(y) ? y : [y], pk = 0, end = 0; for (const c of L) for (const v of c) { const w = Math.abs(v); if (w > pk) pk = w; } for (const c of L) { let i = c.length - 1; while (i > 64 && Math.abs(c[i]) < pk * 4e-4) i--; end = Math.max(end, i); } L = L.map(c => c.slice(0, Math.min(c.length, end + len(0.01)))); const na = len(a), nz = Math.min(len(z), L[0].length >> 1); for (const c of L) { const n = c.length; for (let i = 0; i < na; i++) c[i] *= i / na; for (let i = 0; i < nz; i++) c[n - 1 - i] *= i / nz; } const g = 0.1 / loud(L, low); for (const c of L) gain(c, g); return Array.isArray(y) ? L : L[0]; }
    /* finish a loop: only the loudness */
    function finLoop(L) { let s = 0; for (const c of L) { const x = filt(Float32Array.from(c), 'hp', 170), h = filt(Float32Array.from(x), 'hp', 1500); for (let i = 0; i < x.length; i++) x[i] += h[i] * 0.55; s += rms(x); } const g = 0.1 * L.length / s; for (const c of L) gain(c, g); return L; }
    /* slow waves that fit exactly in a loop of T seconds, between 0 and 1 */
    function swell(T, r, lo, hi) { const p = []; let s = 0; for (let k = lo; k <= hi; k++) { const a = 1 / Math.sqrt(k); p.push([TAU * k / T, r() * TAU, a]); s += a; } return t => { let v = 0; for (const q of p) v += q[2] * Math.sin(q[0] * t + q[1]); return clip(0.5 + v / s * 0.9, 0, 1); }; }
    /* a steady tone; in a loop of T seconds f must be a whole number of times 1/T */
    const hum = (x, f, a, p) => { const w = TAU * f / sr, c = 2 * Math.cos(w); let u = a * Math.sin(p - w), v = a * Math.sin(p); for (let i = 0; i < x.length; i++) { x[i] += v; const q = c * v - u; u = v; v = q; } return x; };
    const pan = (L, R, at, x, g, p) => { const a = (p + 1) * Math.PI / 4; wrap(L, at, x, g * Math.cos(a)); wrap(R, at, x, g * Math.sin(a)); };

    /* fast Fourier transform, in place; used to weave pads that loop without a seam */
    function fft(re, im) {
      const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      const co = new Float64Array(n / 2), si = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) { co[i] = Math.cos(TAU * i / n); si[i] = Math.sin(TAU * i / n); }
      for (let s = 2; s <= n; s <<= 1) { const h = s >> 1, q = n / s; for (let i = 0; i < n; i += s) for (let k = 0; k < h; k++) { const c = co[k * q], d = si[k * q], a = i + k, b = a + h, x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
    }
    /* many players on one note: every overtone is a narrow cloud of frequencies with random phases */
    function* weave(m, amp, cents, r) {
      const n = 1 << Math.round(Math.log2(sr * 5.4)), re = new Float64Array(n), im = new Float64Array(n), f = hz(m), A = new Float64Array(n / 2);
      for (let k = 1; k < 60; k++) { const fk = f * k; if (fk > sr * 0.42 || fk > 6000) break; const a = amp(k, fk); if (a < 1e-4) continue; const bw = Math.max(0.35, fk * (Math.pow(2, cents / 1200) - 1)), c = fk * n / sr, w = bw * n / sr; for (let i = Math.max(1, Math.floor(c - w * 3)); i <= c + w * 3 && i < n / 2; i++) { const q = (i - c) / w; A[i] += a * Math.exp(-q * q) / Math.sqrt(w); } }
      for (let i = 1; i < n / 2; i++) if (A[i]) { let p = r() * TAU; re[i] = A[i] * Math.cos(p); im[i] = A[i] * Math.sin(p); p = r() * TAU; re[n - i] = A[i] * Math.cos(p); im[n - i] = A[i] * Math.sin(p); }
      yield; fft(re, im); yield; return finLoop([Float32Array.from(re), Float32Array.from(im)]);
    }

    /* ---------------------------------------------------------------- single sounds. v = which variant, r = random */
    const one = {
      /* work */
      chop(v, r) { const y = buf(0.3), f = 185 + r() * 75; ring(y, 0, 1, [[f, 1, 0.16], [f * 1.94, 0.8, 0.11], [f * 3.12, 0.5, 0.07], [f * 4.66, 0.3, 0.05], [1900 + r() * 500, 0.16, 0.04]]); puff(y, 0, 0.06, 1.3, hit(0.0008, 0.0055), 'bp', 1300 + r() * 500, 0.7, r); puff(y, 0.012 + r() * 0.012, 0.05, 0.22, hit(0.001, 0.009), 'hp', 2600, 0.7, r); return fin(y); },
      pick(v, r) { const y = buf(0.34), k = 0.92 + r() * 0.16; ring(y, 0, 1, [[1840 * k, 0.35, 0.2], [2970 * k, 0.6, 0.28], [4720 * k, 0.32, 0.17], [6250 * k, 0.15, 0.1], [330, 0.7, 0.05], [610, 0.5, 0.04]]); puff(y, 0, 0.05, 1.0, hit(0.0006, 0.004), 'hp', 1500, 0.7, r); puff(y, 0.02, 0.12, 0.12, hit(0.004, 0.03), 'bp', 2400, 0.6, r); return fin(y); },
      hammer(v, r) { const y = buf(0.2), k = 0.9 + r() * 0.2; ring(y, 0, 1, [[395 * k, 1, 0.09], [810 * k, 0.8, 0.07], [1370 * k, 0.5, 0.05], [2480 * k, 0.22, 0.04], [3350 * k, 0.12, 0.07]]); puff(y, 0, 0.03, 0.9, hit(0.0006, 0.0035), 'bp', 2300, 0.8, r); return fin(y); },
      saw(v, r) { const y = buf(0.85), t1 = 0.34, tooth = 85 + r() * 25; for (const [at, d, f0, f1, g] of [[0, t1, 1300, 2500, 1], [0.42, 0.3, 2300, 1300, 0.6]]) { const x = filt(white(len(d), r), 'bp', t => mix(f0, f1, t / d), 1.1); gain(x, g / rms(x)); const e = arc(d, 0.45, 0.6); env(x, e); for (let i = 0; i < x.length; i++) x[i] *= 0.45 + 0.55 * Math.max(0, Math.sin(TAU * tooth * i / sr)); add(y, at, x); } return fin(y, 0.004, 0.03); },
      anvil(v, r) { const y = buf(1.1), k = 0.96 + v * 0.045, s = v === 2 ? 0.6 : 1; ring(y, 0, 1, [[1190 * k, 0.4, 0.5], [2690 * k, 0.8 * s, 1.0], [2703 * k, 0.4 * s, 0.9], [3630 * k, 0.3, 0.6], [4880 * k, 0.42 * s, 0.6], [6540 * k, 0.16, 0.3], [210, 0.8, 0.07], [430, 0.5, 0.05]]); puff(y, 0, 0.03, 0.6, hit(0.0005, 0.003), 'hp', 1200, 0.7, r); return fin(y); },
      hoe(v, r) { const y = buf(0.34); puff(y, 0, 0.18, 1, hit(0.006, 0.035), 'lp', t => 1100 - 4000 * Math.min(t, 0.15), 0.7, r); ring(y, 0, 0.8, [[120, 1, 0.08], [205, 0.7, 0.07]]); for (let k = 0; k < 16; k++) puff(y, 0.02 + r() * 0.2, 0.012, 0.5 * r() * r(), hit(0.0008, 0.003), 'bp', 1800 + r() * 2200, 1.2, r); return fin(y); },
      scythe(v, r) { const y = buf(0.5); puff(y, 0, 0.46, 1, arc(0.46, 0.55, 1.3), 'bp', curve([0, 1700], [0.24, 3900], [0.46, 2100]), 1.2, r); puff(y, 0.12, 0.34, 0.25, arc(0.34, 0.5), 'hp', 4200, 0.7, r); return fin(y, 0.01, 0.03); },
      creak(v, r) { const y = buf(0.95), k = 0.8 + v * 0.22; let t = 0.02, dt = 0.05; while (t < 0.8) { const g = Math.sin(Math.PI * t / 0.82) * (0.6 + r() * 0.5); ring(y, t, g, [[470 * k, 1, 0.05], [905 * k, 0.6, 0.04], [1480 * k, 0.4, 0.03], [2350 * k, 0.15, 0.02]]); dt = mix(0.042, 0.017, Math.sin(Math.PI * t / 0.85)); t += dt * (0.88 + r() * 0.24); } return fin(y, 0.004, 0.03); },
      step(v, r) { const y = buf(0.12); puff(y, 0, 0.1, 1, hit(0.005, 0.018), 'lp', 900, 0.7, r); puff(y, 0.012, 0.06, 0.25, hit(0.003, 0.012), 'bp', 2600, 0.8, r); return fin(y); },

      /* fights */
      clash(v, r) { const y = buf(0.7), f = 1250 + v * 210 + r() * 90, S = [1, 1.52, 2.03, 2.71, 3.39, 4.23]; const M = []; S.forEach((q, i) => { const d = (0.42 - i * 0.045) * (0.8 + r() * 0.5); M.push([f * q * (1 + (r() - 0.5) * 0.02), [0.5, 0.8, 1, 0.6, 0.4, 0.2][i], d], [f * q * (1.006 + r() * 0.008), 0.35, d * 0.8]); }); ring(y, 0, 1, M); ring(y, 0.045 + r() * 0.03, 0.4, M.map(m => [m[0] * 1.07, m[1], m[2] * 0.6])); puff(y, 0, 0.05, 1.4, hit(0.0006, 0.005), 'hp', 1500, 0.7, r); if (v > 2) puff(y, 0.02, 0.2, 0.7, arc(0.2, 0.25), 'bp', t => 2600 + t * 9000, 4, r); return fin(y); },
      thunk(v, r) { const y = buf(0.3), f = 150 + v * 45; ring(y, 0, 1, [[f, 1, 0.16], [f * 1.7, 0.8, 0.12], [f * 2.9, 0.5, 0.08], [f * 4.4, 0.3, 0.05]]); puff(y, 0, 0.08, 1, hit(0.001, 0.012), 'lp', 1500, 0.7, r); return fin(y); },
      arrow(v, r) { const y = buf(0.42); tone(y, 0, 0.14, 0.7, t => 190 + 60 * Math.exp(-t / 0.02), hit(0.001, 0.03), [1, 0.6, 0.35, 0.2]); puff(y, 0, 0.03, 0.5, hit(0.0008, 0.005), 'bp', 1900, 0.8, r); puff(y, 0.015, 0.3, 0.55, arc(0.3, 0.3), 'bp', t => 3900 * Math.exp(-t * 3.6), 1.6, r); return fin(y); },
      hah(v, r) { const f = [150, 118, 205, 175][v], y = throat(0.3, line([0, f * 1.15], [0.08, f * 1.25], [0.3, f * 0.8]), () => VOW.a, hit(0.02, 0.07), r, { br: 0.5, jit: 0.04 }); return fin(filt(y, 'lp', 2600), 0.004, 0.03); },
      fallen(v, r) { const y = buf(0.6); tone(y, 0, 0.3, 1, t => 62 + 70 * Math.exp(-t / 0.03), hit(0.002, 0.06), [1, 0.5, 0.25]); puff(y, 0, 0.3, 0.9, hit(0.003, 0.035), 'lp', 750, 0.7, r); puff(y, 0.1, 0.3, 0.3, hit(0.01, 0.06), 'bp', 1500, 0.6, r); return fin(y); },

      /* water, trees, weather */
      splash(v, r) { const y = buf(0.8); puff(y, 0, 0.6, 1, hit(0.006, 0.075), 'lp', t => 700 + 3600 * Math.exp(-t / 0.07), 0.7, r); puff(y, 0.03, 0.5, 0.25, hit(0.02, 0.1), 'hp', 2500, 0.7, r); for (let k = 0; k < 9; k++) { const f = 420 + r() * 900, d = 0.03 + r() * 0.04, u = 0.2 + r() * 0.5; tone(y, 0.05 + r() * 0.5, d * 2.2, 0.55 * (0.3 + r()), t => f * (1 + u * t / d), hit(0.002, d * 0.5)); } return fin(y); },
      rustle(v, r) { const y = buf(0.9), x = filt(filt(white(len(0.9), r), 'hp', 1500), 'lp', 6200), g = filt(white(len(0.9), r), 'lp', 16, 1), a = arc(0.9, 0.3); let m = 1e-9; for (const q of g) m = Math.max(m, Math.abs(q)); for (let i = 0; i < x.length; i++) y[i] = x[i] * (0.15 + Math.abs(g[i]) / m) * a(i / sr); return fin(y, 0.01, 0.03); },
      fall(v, r) { const y = buf(2.3), k = v ? 0.84 : 1; let t = 0.02, dt = 0.075; while (t < 0.62) { const g = 0.12 + 0.55 * t / 0.62; ring(y, t, g * (0.6 + r() * 0.6), [[430 * k, 1, 0.06], [840 * k, 0.7, 0.05], [1530 * k, 0.45, 0.035], [2700, 0.2, 0.02]]); dt = mix(0.075, 0.02, t / 0.62); t += dt * (0.8 + r() * 0.4); }
        for (let q = 0; q < 5; q++) { const a = 0.6 + r() * 0.13; ring(y, a, 0.7, [[300 + r() * 160, 1, 0.09], [760 + r() * 200, 0.7, 0.06]]); puff(y, a, 0.04, 0.9 * (0.4 + r()), hit(0.0006, 0.005), 'hp', 1300, 0.7, r); }
        puff(y, 0.65, 0.75, 0.55, arc(0.75, 0.75), 'bp', t => 700 + 2100 * t, 0.7, r); const T = 1.32; tone(y, T, 0.5, 2.0, t => 58 + 75 * Math.exp(-t / 0.035), hit(0.003, 0.11), [1, 0.6, 0.35, 0.18]); puff(y, T, 0.5, 1.5, hit(0.004, 0.07), 'lp', 650, 0.7, r); add(y, T - 0.03, env(filt(filt(white(len(0.95), r), 'hp', 1500), 'lp', 5200), hit(0.02, 0.2)), 2.2); for (let q = 0; q < 9; q++) { const a = T + r() * r() * 0.6; ring(y, a, 0.5 * r(), [[600 + r() * 700, 1, 0.04], [1500 + r() * 900, 0.6, 0.03]]); } return fin(y, 0.002, 0.08); },
      crack(v, r) { const y = buf(0.9); puff(y, 0, 0.08, 3.2, hit(0.0004, 0.007), 'hp', 300, 0.7, r); for (let k = 0; k < 16; k++) { const a = Math.pow(r(), 1.7) * 0.24; puff(y, a, 0.03, 2.4 * (1 - a * 3) * (0.3 + r()), hit(0.0005, 0.0025 + r() * 0.004), 'bp', 900 + r() * 4200, 0.6, r); } puff(y, 0, 0.8, 1.25, hit(0.002, 0.1), 'bp', t => 900 + 3000 * Math.exp(-t / 0.06), 0.5, r); puff(y, 0.005, 0.85, 2.2, hit(0.004, 0.16), 'lp', 420, 0.7, r); return fin(y, 0.0004, 0.1); },
      debris(v, r) { const y = buf(1.7); for (let k = 0; k < 34; k++) { const a = Math.pow(r(), 1.4) * 1.5, g = (1 - a / 1.7) * (0.2 + r() * r()); ring(y, a, g, [[260 + r() * 900, 1, 0.05], [900 + r() * 1700, 0.7, 0.035]]); puff(y, a, 0.02, g * 0.8, hit(0.0006, 0.003), 'bp', 1200 + r() * 2600, 0.8, r); } puff(y, 0, 1.6, 0.18, hit(0.02, 0.4), 'bp', 1700, 0.5, r); return fin(y, 0.001, 0.1); },
      snap(v, r) { const y = buf(0.09); puff(y, 0, 0.06, 1, hit(0.0004, 0.003 + v * 0.0012), 'bp', [1400, 2300, 3300, 900][v], 0.8, r); ring(y, 0, 0.6, [[700 + v * 330, 1, 0.03]]); return fin(y); },
      drip(v, r) { const y = buf(0.16), f = [820, 1150, 640][v]; tone(y, 0, 0.13, 1, t => f * (1 + 2.6 * t), hit(0.0015, 0.022)); tone(y, 0.045, 0.07, 0.35, t => f * 1.7 * (1 + 3 * t), hit(0.0015, 0.012)); return fin(y); },

      /* birds */
      tit(v, r) { const y = buf(1.75), A = v ? 3550 : 4450, B = v ? 4650 : 3350; for (let k = 0; k < 6; k++) { const t = k * 0.275, l = 0.65 + 0.35 * Math.sin(Math.PI * (k + 0.8) / 6.4); tweet(y, t, l, v ? [[0, 0.075, A, A * 0.97], [0.092, 0.055, A * 1.02, A * 0.98, 0.7], [0.158, 0.1, B, B * 0.97, 0.95]] : [[0, 0.1, A, A * 0.965, 0.9], [0.122, 0.13, B, B * 0.975, 1]]); } return fin(y, 0.002, 0.02); },
      chiff(v, r) { const y = buf(2.7); for (let k = 0; k < 7; k++) { const hi = [1, 0, 1, 1, 0, 1, 0][k]; tweet(y, k * 0.375, 0.7 + r() * 0.3, [[0, 0.035, hi ? 6300 : 5500, hi ? 4600 : 3900, 1, 0.25], [0.03, 0.085, hi ? 4650 : 3900, hi ? 4300 : 3650, 0.6, 0.2]]); } return fin(y, 0.002, 0.02); },
      merel(v, r) { const y = buf(2.6); let t = 0.02, f = 1900 + r() * 400; const n = 5 + ((r() * 3) | 0); for (let k = 0; k < n; k++) { const d = 0.1 + r() * r() * 0.26, k2 = r(), g = f * (k2 < 0.4 ? 0.93 + r() * 0.05 : k2 < 0.75 ? 1.1 + r() * 0.16 : 1.0); tweet(y, t, 0.75 + r() * 0.25, [[0, d, f, g, 1, 0.35, 0.6 + r()]], [1, 0.12, 0.03], r() < 0.3 ? 0.012 : 0.003, 24); t += d + 0.015 + r() * 0.07; f = clip(g * (0.78 + r() * 0.48), 1650, 2750); } for (let k = 0; k < 6 && t < 2.45; k++) { const d = 0.03 + r() * 0.04, q = 3300 + r() * 2300; tweet(y, t, 0.16 + r() * 0.1, [[0, d, q, q * (0.8 + r() * 0.5)]]); t += d + 0.012 + r() * 0.03; } return fin(y, 0.002, 0.03); },
      robin(v, r) { const y = buf(2.3); let t = 0.02; while (t < 2.0) { if (r() < 0.45) { const f = 5200 + r() * 1500, d = 0.09 + r() * 0.1; tweet(y, t, 0.5 + r() * 0.3, [[0, d, f, f * (0.96 + r() * 0.05)]]); t += d + 0.03; } else { let f = 4300 + r() * 1200; const n = 3 + ((r() * 5) | 0), q = 0.9 + r() * 0.05; for (let k = 0; k < n && t < 2.15; k++) { tweet(y, t, 0.75, [[0, 0.045, f * 1.06, f * 0.95]]); f *= q; t += 0.058 + r() * 0.012; } t += 0.05; } } return fin(y, 0.002, 0.03); },
      mus(v, r) { const y = buf(0.75); let t = 0.01; const n = 1 + ((r() * 3) | 0); for (let k = 0; k <= n && t < 0.6; k++) { const f = 3300 + r() * 700; tweet(y, t, 0.7 + r() * 0.3, [[0, 0.03, f * 0.95, f * 1.45, 1, 0.6], [0.026, 0.05, f * 1.42, f * 0.86, 0.9, 0.25]], [1, 0.2, 0.05]); t += 0.12 + r() * 0.16; } return fin(y, 0.002, 0.02); },
      koekoek(v, r) { const y = buf(0.85); for (const [at, d, a, b, g] of [[0.01, 0.17, 672, 648, 1], [0.32, 0.29, 548, 520, 0.95]]) { tone(y, at, d, g, t => mix(a, b, t / d), arc(d, 0.3, 0.6), [1, 0.1, 0.04]); puff(y, at, d, g * 0.05, arc(d, 0.3), 'bp', a, 5, r); } return fin(y, 0.003, 0.03); },
      duif(v, r) { const y = buf(2.0); for (const [at, d, a, b, g] of [[0.02, 0.2, 430, 455, 0.6], [0.3, 0.4, 470, 492, 1], [0.8, 0.36, 482, 462, 0.85], [1.28, 0.16, 445, 455, 0.65], [1.52, 0.36, 470, 442, 0.75]]) tone(y, at, d, g, t => mix(a, b, ease(0, d, t)), t => arc(d, 0.4, 0.55)(t) * (0.8 + 0.2 * Math.sin(TAU * 27 * t)), [1, 0.16, 0.07, 0.02]); return fin(filt(y, 'lp', 1500), 0.005, 0.03); },
      specht(v, r) { const y = buf(0.95), n = 15; let t = 0.01; for (let k = 0; k < n; k++) { const g = Math.sin(Math.PI * (k + 2) / (n + 3)); ring(y, t, g, [[880, 1, 0.045], [1390, 0.7, 0.035], [2300, 0.35, 0.02]]); puff(y, t, 0.012, g * 0.5, hit(0.0005, 0.002), 'bp', 2200, 0.8, r); t += 0.058 - k * 0.0009; } return fin(y, 0.001, 0.03); },
      kraai(v, r) { const y = buf(1.5); for (let k = 0; k < 2 + v; k++) { const f = 395 + r() * 30, d = 0.33; add(y, 0.02 + k * 0.47, throat(d, curve([0, f * 0.92], [0.09, f * 1.08], [d, f * 0.82]), () => [[1080, 260, 0.9], [1620, 300, 1], [2700, 420, 0.3]], arc(d, 0.28, 0.7), r, { br: 0.55, jit: 0.07, rough: 0.35 }), 1 - k * 0.12); } return fin(y, 0.004, 0.03); },
      meeuw(v, r) { const y = buf(2.3), S = v === 0 ? [[0, 0.52, 1], [0.62, 0.46, 0.95], [1.16, 0.3, 0.8], [1.5, 0.26, 0.65], [1.82, 0.24, 0.5]] : v === 1 ? [[0, 0.62, 1], [0.8, 0.6, 0.8]] : [[0, 0.2, 0.7], [0.25, 0.2, 0.8], [0.5, 0.2, 0.9], [0.75, 0.22, 0.8], [1.02, 0.5, 1]]; for (const [at, d, g] of S) { const f = 720 + r() * 60; tone(y, at, d, g, curve([0, f * 0.95], [d * 0.28, f * 1.62], [d * 0.6, f * 1.45], [d, f * 1.02]), t => arc(d, 0.3, 0.55)(t) * (0.86 + 0.14 * Math.sin(TAU * 46 * t)), [0.55, 1, 0.62, 0.3, 0.16, 0.08]); } return fin(filt(y, 'lp', 5200), 0.004, 0.04); },
      haan(v, r) { const y = buf(2.2), F = () => [[950, 260, 0.8], [1900, 380, 1], [3100, 500, 0.4]]; for (const [at, d, p] of [[0.02, 0.17, [[0, 560], [0.17, 640]]], [0.24, 0.13, [[0, 690], [0.13, 720]]], [0.42, 0.24, [[0, 740], [0.24, 850]]], [0.72, 1.15, [[0, 800], [0.16, 930], [0.55, 880], [1.15, 520]]]]) add(y, at, throat(d, curve(...p), F, arc(d, d > 1 ? 0.18 : 0.4, 0.55), r, { br: 0.18, jit: 0.02, rough: 0.12 })); return fin(filt(y, 'lp', 4200), 0.004, 0.05); },
      uil(v, r) { const y = buf(v ? 0.9 : 3.6), hoo = (at, d, a, b, g, w = 0) => { tone(y, at, d, g, t => mix(a, b, t / d) * (1 + 0.004 * Math.sin(TAU * 6 * t)), t => arc(d, 0.35, 0.8)(t) * (1 - w * (0.5 + 0.5 * Math.sin(TAU * 11 * t))), [1, 0.07, 0.05]); puff(y, at, d, g * 0.03, arc(d, 0.35), 'bp', a, 4, r); }; if (v) hoo(0.02, 0.75, 790, 760, 1); else { hoo(0.02, 0.62, 800, 765, 0.9); hoo(1.72, 0.12, 770, 760, 0.45); hoo(2.0, 0.5, 765, 790, 0.7, 0.75); hoo(2.48, 1.0, 800, 740, 1, 0.12); } return fin(y, 0.006, 0.05); },
      arend(v, r) { const y = buf(1.5); tone(y, 0.02, 1.3, 1, curve([0, 2300], [0.12, 3150], [0.7, 2750], [1.3, 1900]), t => arc(1.3, 0.15, 0.6)(t) * (0.85 + 0.15 * Math.sin(TAU * 60 * t)), [1, 0.45, 0.2]); puff(y, 0.02, 1.3, 0.16, arc(1.3, 0.15), 'bp', 2800, 2, r); return fin(y, 0.005, 0.05); },
      kikker(v, r) { const y = buf(0.75), f = 1500 + v * 420, d = v ? 0.55 : 0.4; for (let t = 0.01, k = 0; t < d; k++) { const g = Math.sin(Math.PI * Math.min(1, t / d + 0.12)); ring(y, t, g, [[f, 1, 0.022], [f * 0.42, 0.7, 0.03], [f * 1.9, 0.25, 0.012]]); t += (v ? 0.021 : 0.027) * (0.97 + r() * 0.06); } return fin(y, 0.002, 0.03); },

        nachtegaal(v, r) { const y = buf(4.4); let t = 0.02; if (v === 0) { for (let k = 0; k < 7; k++) { tweet(y, t, 0.22 + 0.12 * k, [[0, 0.24, 2950, 2380, 1, 0.3, 0.7]], [1, 0.05]); t += 0.38 - k * 0.012; } t += 0.05; for (let k = 0; k < 11; k++) { tweet(y, t, 0.8, [[0, 0.055, 3900, 1900, 1, 0.3]], [1, 0.12]); t += 0.082; } tweet(y, t + 0.05, 0.7, [[0, 0.16, 2900, 4700, 1, 0.6]]); } else if (v === 1) { for (let k = 0; k < 6; k++) { tweet(y, t, 0.5 + 0.09 * k, [[0, 0.17, 1690, 1640, 1, 0.4]], [1, 0.06]); t += 0.245; } t += 0.09; for (let k = 0; k < 12; k++) { tweet(y, t, 0.75, [[0, 0.05, 2250, 1500, 1, 0.3], [0.045, 0.03, 4300, 3500, 0.5]], [1, 0.1]); t += 0.105; } tweet(y, t, 0.55, [[0, 0.2, 5200, 4700, 1, 0.3]]); } else { for (let k = 0; k < 17; k++) { tweet(y, t, 0.35 + 0.025 * k, [[0, 0.036, 2500, 3000, 1, 0.5]], [1, 0.08]); t += 0.052; } t += 0.22; for (const [f, g, d] of [[3300, 3180, 0.2], [2720, 2660, 0.18], [2700, 2640, 0.18], [2210, 2080, 0.42]]) { tweet(y, t, 0.9, [[0, d, f, g, 1, 0.35]], [1, 0.05]); t += d + 0.06; } for (let k = 0; k < 6; k++) { tweet(y, t, 0.5, [[0, 0.04, 4600, 3300]]); t += 0.07; } } return fin(y, 0.002, 0.04); },
      vink(v, r) { const y = buf(2.3), k0 = v ? 0.94 : 1; let t = 0.02; for (const [n, a, b, d, p, g] of [[4, 5500, 3900, 0.085, 0.128, 0.6], [5, 4700, 3300, 0.07, 0.102, 0.8], [4, 4000, 2750, 0.075, 0.11, 1]]) for (let k = 0; k < n; k++) { tweet(y, t, g * (0.85 + r() * 0.15), [[0, d, a * k0 * (1 - k * 0.012), b * k0, 1, 0.35, 0.8]]); t += p; } tweet(y, t, 1, [[0.01, 0.085, 2600 * k0, 4500 * k0, 0.9, 0.6], [0.11, 0.19, 5300 * k0, 2900 * k0, 1, 0.3]]); return fin(y, 0.002, 0.03); },
      leeuwerik(v, r) { const y = buf(5.2); let t = 0.05; while (t < 4.9) { const n = 3 + ((r() * 6) | 0), f = 3000 + r() * 2300, k = (r() * 4) | 0, d = 0.045 + r() * 0.05, g = (0.5 + r() * 0.5) * Math.min(1, t / 0.8, (5.2 - t) / 1.2), u = 0.82 + r() * 0.1, w = 1.1 + r() * 0.22; for (let q = 0; q < n && t < 5; q++) { tweet(y, t, g, k === 0 ? [[0, d, f * u, f * w]] : k === 1 ? [[0, d, f * w, f * u]] : k === 2 ? [[0, d * 0.55, f, f * w], [d * 0.5, d * 0.55, f * w, f * u]] : [[0, d, f, f * 1.02]], [1, 0.05], k === 3 ? 0.05 : 0, 38); t += d + 0.012 + r() * 0.012; } t += r() * 0.05; } return fin(y, 0.01, 0.05); },
      gans(v, r) { const y = buf(0.5), f = v ? 330 : 415; for (const [at, d, a, b, g] of v ? [[0.01, 0.13, 0.9, 1.1, 0.7], [0.15, 0.24, 1.42, 1.18, 1]] : [[0.01, 0.1, 0.95, 1.1, 0.6], [0.11, 0.2, 1.5, 1.28, 1]]) add(y, at, throat(d, line([0, f * a], [d, f * b]), () => [[1050, 260, 1], [1750, 340, 0.7], [2900, 480, 0.25]], arc(d, 0.3, 0.55), r, { br: 0.2, jit: 0.03, rough: 0.15 }), g); return fin(filt(y, 'lp', 4000), 0.004, 0.03); },
      tropisch(v, r) { const y = buf(2.6); let t = 0.02; if (v === 0) for (let k = 0; k < 7; k++) { const f = 430 + k * 34, d = 0.2 - k * 0.012; tone(y, t, d, 0.4 + k * 0.1, q => f * (1 + 0.28 * Math.sin(Math.PI * clip(q / d, 0, 1))), arc(d, 0.4, 0.6), [1, 0.16, 0.05]); t += 0.36 - k * 0.026; } else if (v === 1) for (let k = 0; k < 3; k++) { tweet(y, t, 1 - k * 0.15, [[0, 0.32, 1450, 2500, 0.8, 0.7], [0.33, 0.42, 2450, 1500, 1, 0.25]], [1, 0.08], 0.01, 9); t += 0.86; } else if (v === 2) for (let k = 0; k < 9; k++) { ring(y, t, 0.6 + 0.4 * Math.sin(k), [[930, 1, 0.07], [1420, 0.6, 0.05], [2500, 0.25, 0.03]]); t += 0.155; } else tweet(y, t, 1, [[0, 1.1, 3150, 2900, 1, 0.3]], [1, 0.1], 0.07, 23); return fin(y, 0.003, 0.04); },
      hommel(v, r) { const d = 3.2, y = buf(d), f = v ? 178 : 158; tone(y, 0, d, 1, t => f * (1 + 0.035 * Math.sin(TAU * 0.9 * t + 1) + 0.02 * Math.sin(TAU * 2.7 * t)) * mix(1.05, 0.93, ease(0.8, 2.3, t)), t => arc(d, 0.45, 1.2)(t) * (0.85 + 0.15 * Math.sin(TAU * 13 * t)), [1, 0.95, 0.75, 0.6, 0.5, 0.36, 0.28, 0.2, 0.14, 0.1]); return fin(y, 0.02, 0.1); },

      /* animals */
      schaap(v, r) { const f = [205, 178, 232, 415][v], d = [0.85, 1.05, 0.7, 0.55][v], w = [8.5, 7.6, 9.4, 11][v], s = v === 3 ? 1.25 : 1; const open = curve([0, 0], [0.09, 1], [d * 0.85, 0.9], [d, 0.4]), y = throat(d, t => f * line([0, 0.9], [0.12, 1.06], [d, 0.88])(t) * (1 + 0.035 * Math.sin(TAU * w * t)), t => blend([[260 * s, 90, 0.7], [1050 * s, 200, 0.1], [2500 * s, 300, 0.04]], [[690 * s, 130, 1], [1680 * s, 190, 0.75], [2650 * s, 260, 0.32]], open(t)), t => arc(d, 0.2, 0.5)(t) * (0.62 + 0.38 * Math.sin(TAU * w * t + 0.8)), r, { br: 0.1, jit: 0.025, rough: 0.12 }); return fin(filt(y, 'lp', 4200), 0.005, 0.05); },
      koe(v, r) { const d = 1.75 - v * 0.25, f = v ? 128 : 108, y = throat(d, t => f * curve([0, 0.82], [0.5, 1.12], [d * 0.7, 1.08], [d, 0.78])(t), t => blend([[240, 70, 1], [700, 130, 0.12], [1900, 260, 0.02]], [[460, 100, 1], [880, 140, 0.7], [2250, 300, 0.12]], curve([0, 0], [0.45, 1], [d * 0.75, 0.75], [d, 0.1])(t)), arc(d, 0.35, 0.5), r, { br: 0.05, jit: 0.015, rough: 0.08 }); return fin(filt(y, 'lp', 2600), 0.02, 0.1); },
      zwijn(v, r) { const y = buf(0.8); let t = 0.01; for (let k = 0; k < 2 + (v & 1); k++) { const d = 0.13 + r() * 0.08; add(y, t, throat(d, line([0, 78 + v * 8], [d, 58]), () => [[430, 130, 1], [1050, 220, 0.6], [1900, 300, 0.2]], arc(d, 0.3, 0.6), r, { br: 0.9, jit: 0.1, rough: 0.5 }), 0.7 + r() * 0.3); t += d + 0.05 + r() * 0.08; } return fin(y, 0.004, 0.03); },
      beer(v, r) { const d = 1.6, y = throat(d, t => 66 * curve([0, 0.8], [0.4, 1.15], [d, 0.7])(t), t => blend([[320, 110, 1], [820, 180, 0.4], [1900, 300, 0.12]], [[520, 140, 1], [1100, 220, 0.6], [2200, 350, 0.2]], arc(d, 0.4)(t)), t => arc(d, 0.35, 0.6)(t) * (0.8 + 0.2 * Math.sin(TAU * 21 * t)), r, { br: 0.5, jit: 0.08, rough: 0.55 }); return fin(filt(y, 'lp', 2400), 0.02, 0.1); },
      hert(v, r) { const d = 1.9, y = throat(d, t => 118 * curve([0, 0.8], [0.5, 1.2], [1.4, 1.1], [d, 0.7])(t), t => blend([[380, 110, 1], [900, 160, 0.5], [2100, 300, 0.1]], [[640, 130, 1], [1180, 200, 0.6], [2300, 320, 0.15]], arc(d, 0.45)(t)), arc(d, 0.3, 0.6), r, { br: 0.3, jit: 0.05, rough: 0.4 }); return fin(filt(y, 'lp', 2200), 0.03, 0.12); },
      wolf(v, r) { const d = [3.4, 2.8, 3.9][v], k = [1, 1.19, 0.86][v], y = buf(d + 0.05); const f = curve([0, 330 * k], [0.45, 585 * k], [d * 0.45, 610 * k], [d * 0.75, 565 * k], [d, 400 * k]); tone(y, 0.01, d, 1, t => f(t) * (1 + 0.006 * Math.sin(TAU * 4.6 * t) * ease(0.5, 1.4, t)), t => arc(d, 0.3, 0.75)(t), [1, 0.34, 0.2, 0.07, 0.03]); puff(y, 0.01, d, 0.03, arc(d, 0.3), 'bp', 620 * k, 3, r); return fin(y, 0.02, 0.1); },
      draak(v, r) { const d = 2.4, y = throat(d, t => 74 * curve([0, 0.75], [0.35, 1.4], [1.3, 1.1], [d, 0.55])(t), t => blend([[260, 120, 1], [700, 200, 0.6], [1700, 400, 0.25]], [[620, 180, 1], [1250, 300, 0.8], [2600, 500, 0.4]], curve([0, 0], [0.35, 1], [1.2, 0.7], [d, 0])(t)), t => arc(d, 0.22, 0.6)(t) * (0.75 + 0.25 * Math.sin(TAU * (24 - 4 * t) * t)), r, { br: 1.1, jit: 0.09, rough: 0.6 }); puff(y, 0, d, 0.1, arc(d, 0.25), 'bp', curve([0, 500], [0.4, 1500], [d, 350]), 0.8, r); puff(y, 0, d, 0.16, arc(d, 0.2), 'lp', 210, 0.8, r); let m = 0; for (const q of y) m = Math.max(m, Math.abs(q)); for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] / m * 2.2); return fin(filt(y, 'lp', 3600), 0.01, 0.2); },
      wiek(v, r) { const y = buf(0.6); puff(y, 0, 0.5, 1, arc(0.5, 0.4, 1.2), 'lp', curve([0, 260], [0.2, 900], [0.5, 240]), 0.8, r); puff(y, 0.05, 0.4, 0.2, arc(0.4, 0.4), 'bp', 1500, 0.6, r); return fin(y, 0.01, 0.04); },

      /* the wide world: short calls that you know at once */
      paard(v, r) { if (v) { const d = 0.75, y = throat(d, line([0, 128], [d, 96]), () => [[420, 130, 1], [1150, 220, 0.5], [2300, 350, 0.15]], t => arc(d, 0.35, 0.6)(t) * (0.45 + 0.55 * Math.max(0, Math.sin(TAU * 17 * t))), r, { br: 0.7, jit: 0.04, rough: 0.25 }); return fin(filt(y, 'lp', 2600), 0.01, 0.05); }
        const d = 1.65, y = throat(d, t => curve([0, 540], [0.13, 1010], [0.5, 900], [1.15, 640], [d, 400])(t) * (1 + 0.055 * Math.sin(TAU * 12.5 * t)), t => blend([[900, 220, 1], [1750, 300, 0.8], [2900, 420, 0.35]], [[640, 200, 1], [1500, 280, 0.6], [2600, 400, 0.2]], t / d), t => arc(d, 0.2, 0.5)(t) * (0.5 + 0.5 * Math.sin(TAU * 12.5 * t + 0.9)), r, { br: 0.22, jit: 0.025, rough: 0.12 }); return fin(filt(y, 'lp', 4600), 0.006, 0.08); },
      zebra(v, r) { const y = buf(1.35); let t = 0.01; for (let k = 0; k < 3; k++) { add(y, t, throat(0.19, line([0, 620], [0.06, 760], [0.19, 430]), () => [[980, 220, 1], [1900, 320, 0.7], [3000, 450, 0.25]], arc(0.19, 0.3, 0.6), r, { br: 0.35, jit: 0.03, rough: 0.25 }), 1 - k * 0.14); add(y, t + 0.2, throat(0.13, line([0, 360], [0.13, 290]), () => [[700, 200, 1], [1500, 300, 0.5]], arc(0.13, 0.4), r, { br: 0.6, jit: 0.05 }), 0.55 - k * 0.08); t += 0.41; } return fin(filt(y, 'lp', 4200), 0.004, 0.04); },
      olifant(v, r) { const d = 1.35, y = buf(d); tone(y, 0, d, 1, t => curve([0, 290], [0.16, 470], [0.7, 560], [1.05, 520], [d, 380])(t) * (1 + 0.012 * Math.sin(TAU * 8 * t)), t => arc(d, 0.3, 0.55)(t) * (0.72 + 0.28 * Math.sin(TAU * 58 * t)), [0.55, 0.9, 1, 0.85, 0.6, 0.42, 0.28, 0.16, 0.08]); puff(y, 0, d, 0.22, arc(d, 0.3), 'bp', curve([0, 900], [0.7, 1900], [d, 1100]), 1, r); return fin(filt(y, 'lp', 4300), 0.012, 0.1); },
      leeuw(v, r) { if (v) { const d = 1.5, y = throat(d, t => 118 * curve([0, 0.85], [0.35, 1.75], [0.9, 1.4], [d, 0.8])(t), t => blend([[380, 120, 1], [900, 190, 0.5], [2000, 340, 0.15]], [[700, 150, 1], [1250, 230, 0.8], [2600, 420, 0.3]], arc(d, 0.35)(t)), t => arc(d, 0.3, 0.55)(t) * (0.8 + 0.2 * Math.sin(TAU * 26 * t)), r, { br: 0.6, jit: 0.06, rough: 0.5 }); return fin(filt(y, 'lp', 3400), 0.02, 0.12); }
        const y = buf(4.1), d = 1.55; add(y, 0, throat(d, t => 92 * curve([0, 0.8], [0.45, 1.65], [1.1, 1.25], [d, 0.75])(t), t => blend([[330, 110, 1], [720, 170, 0.5], [2000, 340, 0.1]], [[610, 150, 1], [1080, 220, 0.8], [2450, 400, 0.25]], arc(d, 0.4)(t)), t => arc(d, 0.4, 0.55)(t) * (0.78 + 0.22 * Math.sin(TAU * 22 * t)), r, { br: 0.7, jit: 0.07, rough: 0.55 })); [1.75, 2.35, 2.9, 3.4].forEach((a, k) => add(y, a, throat(0.36, line([0, 105], [0.1, 118], [0.36, 78]), () => [[430, 130, 1], [860, 190, 0.5], [2000, 340, 0.1]], arc(0.36, 0.25, 0.7), r, { br: 0.6, jit: 0.07, rough: 0.55 }), 0.62 - k * 0.12)); return fin(filt(y, 'lp', 2800), 0.02, 0.12); },
      aap(v, r) { const y = buf(2.1); let t = 0.02; if (v) { for (let k = 0; k < 9; k++) { const f = 1350 + r() * 500; tweet(y, t, 0.6 + r() * 0.4, [[0, 0.05, f, f * 1.35, 1, 0.5], [0.045, 0.045, f * 1.3, f * 0.9, 0.8]], [1, 0.4, 0.25, 0.1]); t += 0.105 + r() * 0.06; } return fin(filt(y, 'lp', 4800), 0.003, 0.03); } for (let k = 0; k < 6; k++) { const d = 0.17 + k * 0.012, f = 330 + k * 46; tone(y, t, d, 0.4 + k * 0.11, q => f * (1 + 0.3 * Math.sin(Math.PI * clip(q / d, 0, 1))), arc(d, 0.45, 0.6), [1, 0.35, 0.18, 0.06]); t += 0.265 - k * 0.012; } for (let k = 0; k < 2; k++) { add(y, t, throat(0.2, line([0, 640], [0.07, 880], [0.2, 560]), () => VOW.a.map(q => [q[0] * 1.35, q[1] * 1.4, q[2]]), arc(0.2, 0.3, 0.6), r, { br: 0.25, rough: 0.2 }), 0.9 - k * 0.2); t += 0.24; } return fin(filt(y, 'lp', 4200), 0.004, 0.04); },
      papegaai(v, r) { const y = buf(1.0), k0 = v ? 0.88 : 1; for (const [a, d, g] of v ? [[0.01, 0.42, 1]] : [[0.01, 0.24, 1], [0.36, 0.3, 0.85]]) add(y, a, throat(d, line([0, 1150 * k0], [d * 0.35, 1650 * k0], [d, 1020 * k0]), () => [[2150, 500, 1], [3300, 700, 0.8], [4600, 900, 0.35]], t => arc(d, 0.25, 0.55)(t) * (0.6 + 0.4 * Math.sin(TAU * 95 * t)), r, { br: 0.5, jit: 0.05, rough: 0.4 }), g); return fin(filt(y, 'lp', 6500), 0.004, 0.03); },
      eend(v, r) { const y = buf(1.5), n = v ? 3 : 5; let t = 0.01; for (let k = 0; k < n; k++) { const d = 0.15 - k * 0.008, f = (v ? 215 : 248) * (1 - k * 0.028); add(y, t, throat(d, line([0, f * 1.08], [d, f * 0.9]), () => [[930, 190, 1], [1720, 260, 0.95], [2850, 420, 0.4]], arc(d, 0.25, 0.5), r, { br: 0.22, jit: 0.02, rough: 0.2 }), (1 - k * 0.15) * (0.9 + r() * 0.1)); t += d + 0.075 + k * 0.012; } return fin(filt(y, 'lp', 4200), 0.003, 0.03); },
      zeehond(v, r) { const y = buf(1.7); let t = 0.01; for (let k = 0; k < (v ? 2 : 3); k++) { const d = 0.33 + r() * 0.08, f = (v ? 165 : 205) * (1 - k * 0.04); add(y, t, throat(d, line([0, f], [d * 0.3, f * 1.22], [d, f * 0.78]), q => blend(VOW.o, VOW.a, arc(d, 0.35)(q) * 0.7), arc(d, 0.25, 0.55), r, { br: 0.4, jit: 0.035, rough: 0.35 }), 1 - k * 0.14); t += d + 0.13 + r() * 0.05; } return fin(filt(y, 'lp', 2800), 0.006, 0.04); },
      walvis(v, r) { if (v) { const y = buf(1.7); puff(y, 0, 1.5, 1, t => Math.min(1, t / 0.05) * Math.exp(-t / 0.42), 'bp', t => 1500 * Math.exp(-t * 0.9) + 420, 0.6, r); puff(y, 0, 0.9, 0.5, hit(0.03, 0.2), 'lp', 420, 0.7, r); puff(y, 0.5, 1.1, 0.16, arc(1.1, 0.3), 'hp', 2400, 0.7, r); return fin(y, 0.01, 0.15); } const d = 4.3, y = buf(d); tone(y, 0, d, 1, t => curve([0, 150], [0.9, 335], [1.9, 285], [2.8, 430], [d, 195])(t) * (1 + 0.008 * Math.sin(TAU * 4.2 * t)), t => arc(d, 0.35, 0.8)(t) * (0.75 + 0.25 * Math.sin(TAU * 0.9 * t + 1)), [1, 0.5, 0.3, 0.16, 0.07]); return fin(y, 0.05, 0.3); },
      ooievaar(v, r) { const y = buf(2.1); let t = 0.01, dt = 0.125; while (t < 1.85) { const g = 0.35 + 0.65 * Math.sin(Math.PI * t / 1.95); ring(y, t, g * (0.85 + r() * 0.3), [[1130, 1, 0.034], [1890, 0.6, 0.024], [3080, 0.3, 0.014], [560, 0.4, 0.03]]); puff(y, t, 0.01, g * 0.3, hit(0.0004, 0.0018), 'bp', 2400, 0.8, r); dt = Math.max(0.062, dt * 0.965); t += dt; } return fin(y, 0.001, 0.03); },
      kip(v, r) { const y = buf(1.6), F = () => [[900, 200, 1], [1750, 300, 0.7], [2900, 420, 0.25]]; let t = 0.01; for (let k = 0; k < (v ? 5 : 3); k++) { const d = 0.055 + r() * 0.02, f = 400 + r() * 70; add(y, t, throat(d, line([0, f * 1.15], [d, f * 0.85]), F, arc(d, 0.25, 0.5), r, { br: 0.2, jit: 0.02 }), 0.45 + r() * 0.2); t += 0.17 + r() * 0.13; } if (!v) add(y, t, throat(0.42, line([0, 420], [0.12, 520], [0.3, 830], [0.42, 640]), F, arc(0.42, 0.55, 0.6), r, { br: 0.18, jit: 0.02, rough: 0.1 })); return fin(filt(y, 'lp', 4200), 0.003, 0.03); },
      hond(v, r) { const y = buf(0.95), k0 = v ? 0.72 : 1; let t = 0.01; for (let k = 0; k < (v ? 2 : 3); k++) { const d = 0.135; add(y, t, throat(d, line([0, 300 * k0], [0.03, 390 * k0], [d, 215 * k0]), () => [[690 * k0, 170, 1], [1380 * k0, 260, 0.75], [2650, 400, 0.25]], arc(d, 0.2, 0.5), r, { br: 0.45, jit: 0.04, rough: 0.3 }), 1 - k * 0.1); t += k === 1 ? 0.34 : 0.2 + r() * 0.05; } return fin(filt(y, 'lp', 4000), 0.002, 0.03); },
      vos(v, r) { const y = buf(1.5); let t = 0.01; for (let k = 0; k < 3; k++) { add(y, t, throat(0.2, line([0, 640], [0.05, 830], [0.2, 520]), () => [[1250, 280, 1], [2150, 380, 0.8], [3300, 550, 0.3]], arc(0.2, 0.25, 0.55), r, { br: 0.7, jit: 0.06, rough: 0.4 }), 1 - k * 0.12); t += 0.42 + r() * 0.05; } return fin(filt(y, 'lp', 4600), 0.004, 0.04); },
      rendier(v, r) { const y = buf(0.9); let t = 0.01; for (let k = 0; k < 2; k++) { add(y, t, throat(0.24, line([0, 104], [0.24, 78]), () => [[400, 130, 1], [930, 200, 0.55], [1800, 320, 0.15]], arc(0.24, 0.3, 0.6), r, { br: 0.5, jit: 0.07, rough: 0.5 }), 1 - k * 0.2); t += 0.33; } for (let k = 0; k < 4; k++) ring(y, 0.1 + k * 0.17, 0.12, [[2700, 1, 0.012], [4100, 0.5, 0.008]]); return fin(filt(y, 'lp', 3400), 0.004, 0.04); },
      slang(v, r) { const y = buf(1.2); puff(y, 0, 1.1, 1, arc(1.1, 0.3, 0.8), 'hp', 3600, 0.7, r); const x = filt(white(len(0.8), r), 'bp', 5200, 1.2); gain(x, 0.6 / rms(x)); env(x, t => arc(0.8, 0.5)(t) * Math.pow(0.5 + 0.5 * Math.sin(TAU * 44 * t), 2)); add(y, 0.25, x); return fin(y, 0.01, 0.06); },

      /* people */
      lach(v, r) { const y = buf(0.95), f = [430, 495, 385][v], n = [4, 5, 3][v]; let t = 0.01; for (let k = 0; k < n; k++) { const d = 0.115, p = f * (1.12 - k * 0.07) * (0.97 + r() * 0.06), V = blend(VOW.a, VOW.e, v * 0.4).map(q => [q[0] * 1.22, q[1] * 1.2, q[2]]); add(y, t, throat(d, line([0, p * 1.04], [d, p * 0.9]), () => V, arc(d, 0.35, 0.8), r, { br: 0.35, jit: 0.02 }), 1 - k * 0.12); puff(y, t + d - 0.02, 0.055, 0.018, arc(0.055), 'bp', 1900, 0.8, r); t += 0.155 + r() * 0.02; } return fin(filt(y, 'lp', 4200), 0.004, 0.03); },
      joep(v, r) { const d = 0.5, f = v ? 470 : 400, y = throat(d, curve([0, f], [0.18, f * 1.5], [d, f * 1.05]), t => blend(VOW.i, VOW.e, t / d).map(q => [q[0] * 1.2, q[1] * 1.3, q[2]]), arc(d, 0.3, 0.6), r, { br: 0.12, jit: 0.012 }); return fin(filt(y, 'lp', 3800), 0.006, 0.05); },
      hee(v, r) { const d = 0.36, y = buf(d + 0.05); for (let k = 0; k < 4; k++) { const f = [140, 165, 215, 255][k] * (0.95 + r() * 0.1); add(y, r() * 0.025, throat(d, curve([0, f * 0.95], [0.1, f * 1.22], [d, f * 0.9]), t => blend(VOW.e, VOW.a, t * 2), arc(d, 0.25, 0.6), r, { br: 0.2 }), 0.5); } return fin(filt(y, 'lp', 3000), 0.006, 0.05); },
      juich(v, r) { const y = buf(2.4); for (let k = 0; k < 9; k++) { const d = 1.1 + r() * 0.9, f = (k & 1 ? 210 : 135) * (0.9 + r() * 0.45), a = r() * 0.35; add(y, a, throat(d, curve([0, f], [d * 0.35, f * 1.35], [d, f * 0.95]), t => blend(VOW.o, VOW.a, ease(0, 0.4, t)), arc(d, 0.3, 0.7), r, { br: 0.25, jit: 0.02 }), 0.4); } for (let k = 0; k < 46; k++) { const a = 0.15 + r() * 1.9; puff(y, a, 0.025, 0.3 * (0.4 + r()) * (1 - a / 2.6), hit(0.0008, 0.005), 'bp', 1100 + r() * 1300, 1.1, r); } return fin(filt(y, 'lp', 3400), 0.02, 0.2); },

      /* somebody who prays: two hummed notes. 0 woman, 1 man: from the first note up to the fifth, a question. 2, 3: the same falling back */
      bid(v, r) { const d = 2.1, low = v % 2, down = v > 1, a = low ? 130.81 : 261.63, b = a * 1.4983, f = down ? [b, a] : [a, b], y = throat(d, t => mix(f[0], f[1], ease(0.78, 0.9, t)) * (1 + 0.007 * ease(1.1, 1.6, t) * Math.sin(TAU * 5.1 * t)), t => blend([[250, 60, 1], [980, 170, 0.07], [2200, 260, 0.02]], [[low ? 330 : 390, 80, 1], [low ? 740 : 880, 120, 0.3], [2400, 260, 0.04]], ease(0.05, 0.4, t) * (1 - 0.5 * ease(1.3, d, t))), t => arc(d, 0.55, 0.5)(t) * (1 - 0.45 * Math.exp(-Math.pow((t - 0.82) / 0.06, 2))) * (down ? 1 - 0.55 * ease(0.9, d, t) : 1), r, { br: 0.2, jit: 0.01 }); return fin(filt(y, 'lp', 2300), 0.03, 0.15); },

      /* bells, metal, signs */
      klok(v, r) { const f = 311, y = buf(5.2), M = []; for (const [q, a, d] of [[0.5, 0.36, 6.5], [1, 0.5, 5.2], [1.19, 0.55, 4.6], [1.5, 0.16, 3], [2, 0.8, 4.2], [2.52, 0.2, 2.2], [3.01, 0.28, 1.9], [4.17, 0.15, 1.1], [5.43, 0.08, 0.6], [6.8, 0.04, 0.35]]) M.push([f * q, a * 0.62, d], [f * q * 1.0016 + 0.25, a * 0.38, d * 0.9]); ring(y, 0, 1, M); puff(y, 0, 0.03, 0.25, hit(0.0006, 0.004), 'bp', 2400, 0.7, r); return fin(y, 0.0008, 0.5); },
      munt(v, r) { const y = buf(0.5), k = 1 + v * 0.06; for (const [at, g] of [[0, 1], [0.075 + r() * 0.03, 0.8]].concat(v ? [[0.17, 0.5]] : [])) ring(y, at, g, [[3350 * k * (1 + r() * 0.05), 0.7, 0.2], [5210 * k, 1, 0.26], [7480 * k, 0.45, 0.16], [9700 * k, 0.2, 0.1]]); return fin(y); },
      ster(v, r) { const y = buf(1.5); for (let k = 0; k < 12; k++) { const f = hz(84 + [0, 2, 4, 7, 9, 12, 14, 16][(r() * 8) | 0]); ring(y, k * 0.075 + r() * 0.04, 0.25 + 0.5 * r(), [[f, 1, 0.5], [f * 2.76, 0.12, 0.12]]); } return fin(y, 0.002, 0.1); },
      ziel(v, r) { const y = buf(2.2), d = 2.1; tone(y, 0, d, 1, t => 523.25 * Math.pow(1.5, ease(0.1, 1.5, t)) * (1 + 0.006 * Math.sin(TAU * 5 * t)), arc(d, 0.4), [1, 0.12]); tone(y, 0.1, d - 0.1, 0.4, t => 784 * Math.pow(1.5, ease(0.2, 1.6, t)) * (1 + 0.006 * Math.sin(TAU * 4.6 * t + 1)), arc(d - 0.1, 0.45)); puff(y, 0, d, 0.28, arc(d, 0.4), 'bp', t => 900 + 900 * ease(0.1, 1.6, t), 2.5, r); return fin(y, 0.02, 0.1); },
      pest(v, r) { const d = 3.0, y = buf(d); for (const [f, g] of [[110, 1], [116.8, 0.9], [156, 0.7], [165.5, 0.45]]) tone(y, 0, d, 0.4 * g, t => f * (1 - 0.06 * ease(0.4, 2.8, t)) * (1 + 0.01 * Math.sin(TAU * 3.1 * t + f)), t => arc(d, 0.35)(t) * (0.8 + 0.2 * Math.sin(TAU * 2.3 * t + f)), [1, 0.6, 0.42, 0.3, 0.2, 0.12, 0.08]); for (let k = 0; k < 5; k++) { const f = 190 + r() * 70, a = r() * 1.6, q = 0.7 + r() * 0.7; tone(y, a, q, 0.12, t => f * (1 + 0.07 * Math.sin(TAU * (1.3 + r() * 0.01) * t + k)), arc(q, 0.5), [0.5, 0.8, 1, 0.8, 0.6, 0.45, 0.3, 0.2]); } puff(y, 0, d, 0.1, arc(d, 0.4), 'bp', 1900, 0.8, r); return fin(filt(y, 'lp', 2600), 0.03, 0.2); },

      sis(v, r) { const d = 1.9, y = buf(d), x = filt(filt(white(len(d), r), 'hp', 1900 + v * 500), 'lp', 7500), g = filt(white(len(d), r), 'lp', 38, 0.8), k = 0.5 / rms(g), a = hit(0.05, 0.5); for (let i = 0; i < x.length; i++) y[i] = x[i] * (0.4 + Math.abs(g[i]) * k) * a(i / sr); for (let q = 0; q < 14; q++) { const f = 150 + r() * 260, u = 0.05 + r() * 0.05; tone(y, 0.05 + r() * 1.3, u * 2, 0.28 * (0.3 + r()), t => f * (1 + 0.9 * t / u), hit(0.004, u * 0.5), [1, 0.3]); } return fin(y, 0.004, 0.2); },
      vuurpijl(v, r) { const y = buf(2.3), f0 = 640 + v * 190, up = 0.78 + v * 0.06; tone(y, 0, up, 0.13, t => f0 + 1500 * Math.pow(t / up, 1.4) + Math.sin(t * 66) * 22, arc(up, 0.72), [1, 0.22]); puff(y, 0, up, 0.10, arc(up, 0.6), 'hp', 2600, 0.6, r); tone(y, up + 0.05, 0.7, 1.05, t => 58 + 95 * Math.exp(-t / 0.04), hit(0.002, 0.14), [1, 0.5, 0.25]); puff(y, up + 0.05, 0.5, 0.8, hit(0.002, 0.06), 'lp', 1700, 0.7, r); if (v) for (let k = 0; k < 24; k++) puff(y, up + 0.2 + r() * 1.05, 0.03, 0.10 + 0.2 * r(), hit(0.001, 0.006), 'bp', 2400 + r() * 4200, 1.2, r); return y; },
      goud(v, r) { const y = buf(1.9); for (let k = 0; k < 34; k++) { const a = 0.02 + Math.pow(r(), 0.8) * 1.25, q = 0.86 + r() * 0.4, g = (0.25 + r() * 0.75) * Math.min(1, a / 0.15, (1.6 - a) / 0.4); ring(y, a, g, [[3350 * q, 0.7, 0.16], [5210 * q, 1, 0.22], [7480 * q, 0.35, 0.12]]); } return fin(y, 0.001, 0.08); },
      puin(v, r) { const y = buf(1.15); for (let k = 0; k < 15; k++) { const a = 0.01 + Math.pow(r(), 1.3) * 0.85, g = (0.35 + 0.65 * r()) * (1 - a * 0.6), f = 420 + r() * 900; ring(y, a, g, [[f, 1, 0.055], [f * 1.83, 0.7, 0.04], [f * 2.9, 0.35, 0.025]]); puff(y, a, 0.05, g * 0.7, hit(0.0008, 0.007), 'bp', 900 + r() * 1800, 0.7, r); } puff(y, 0, 1.0, 0.3, arc(1, 0.25), 'bp', 1100, 0.6, r); tone(y, 0.01, 0.2, 0.7, t => 95 + 50 * Math.exp(-t / 0.03), hit(0.002, 0.05), [1, 0.5]); return fin(y, 0.001, 0.06); },
      /* a voice without a voice: only breath, shaped by the mouth */
      fluister(v, r) { const d = 2.5, n = 8, V = [VOW.x, VOW.i, VOW.e, VOW.a, VOW.o, VOW.u], S = [], A = []; for (let k = 0; k <= n; k++) { S.push(V[(r() * 6) | 0]); A.push(0.45 + r() * 0.55); } const y = buf(d), at = t => clip(t / d * n, 0, n - 0.001), F = t => { const u = at(t), k = u | 0; return blend(S[k], S[k + 1], ease(0.4, 1, u - k)); }, a = t => { const u = at(t), k = u | 0; return A[k] * Math.pow(Math.sin(Math.PI * clip((u - k) * 0.95 + 0.03, 0, 1)), 0.8) * arc(d, 0.4, 0.5)(t); }; for (let k = 0; k < 3; k++) { const x = filt(white(len(d), r), 'bp', t => F(t)[k][0] * 1.12, [5, 7, 7][k]); gain(x, [0.55, 0.85, 0.6][k] / rms(x)); add(y, 0, env(x, a)); } for (let k = 1; k < n; k += 1 + ((r() * 2) | 0)) puff(y, k * d / n - 0.05, 0.12, 0.35 * arc(d, 0.4, 0.5)(k * d / n), arc(0.12, 0.4), 'bp', r() < 0.5 ? 5600 : 3400, 1.1, r); return fin(y, 0.02, 0.1); },

      /* destruction */
      valt(v, r) { const d = 2.7, y = buf(d), f = t => 2050 * Math.pow(0.34, t / d), e = t => (0.12 + 0.88 * Math.pow(t / d, 1.2)) * Math.min(1, t / 0.12); tone(y, 0, d, 1, t => f(t) * (1 + 0.005 * Math.sin(TAU * 6.3 * t)), e, [1, 0.2, 0.07]); puff(y, 0, d, 0.16, e, 'bp', t => f(t) * 1.5, 1.6, r); return fin(y, 0.05, 0.03); },
      knal(v, r) { const y = buf(0.22); puff(y, 0, 0.1, 3, hit(0.0003, 0.006), 'hp', 450, 0.7, r); puff(y, 0.012, 0.08, 1.8, hit(0.0004, 0.004), 'bp', 2700, 0.6, r); puff(y, 0.027, 0.14, 1.5, hit(0.0004, 0.013), 'bp', 850, 0.6, r); ring(y, 0, 1.3, [[290, 1, 0.07], [610, 0.7, 0.05], [1230, 0.4, 0.03]]); return fin(y, 0.0002, 0.02); },
      zuig(v, r) { const d = 3.8, m = d * 0.58, y = buf(d); puff(y, 0, d, 1, arc(d, 0.58, 1.3), 'bp', curve([0, 250], [m, 1050], [d, 380]), 0.9, r); puff(y, 0, d, 0.6, arc(d, 0.55, 1.1), 'lp', 330, 0.7, r); puff(y, 0.4, d - 0.6, 0.2, arc(d - 0.6, 0.6, 1.4), 'hp', 2200, 0.7, r); return fin(y, 0.02, 0.2); },
      zwartgat(v, r) { const d = 3.3, y = buf(d + 0.2), u = t => clip(t / d, 0, 1); puff(y, 0, d, 1, t => Math.pow(u(t), 2.1), 'bp', t => 110 * Math.pow(22, Math.pow(u(t), 1.3)), 1.5, r); tone(y, 0, d, 0.95, t => 40 * Math.pow(12, Math.pow(u(t), 1.5)), t => Math.pow(u(t), 1.7) * (0.72 + 0.28 * Math.sin(TAU * (2 * t + 2.5 * t * t))), [1, 0.7, 0.5, 0.36, 0.24, 0.14]); let m = 0; for (const q of y) m = Math.max(m, Math.abs(q)); for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] / m * 1.7); const o = len(d - 0.004); for (let i = o; i < y.length; i++) y[i] = 0; for (let i = 0; i < len(0.004); i++) y[o - 1 - i] *= i / len(0.004); puff(y, d + 0.035, 0.03, 2.1, hit(0.0002, 0.0022), 'hp', 700, 0.7, r); ring(y, d + 0.035, 1.5, [[1850, 0.7, 0.018], [760, 1, 0.022], [330, 1, 0.03]]); return fin(y, 0.05, 0.004); },
      vries(v, r) { const y = buf(3.0); for (let k = 0; k < 8; k++) { const a = 0.01 + Math.pow(r(), 1.3) * 1.5, g = (k ? 0.35 + r() * 0.65 : 1) * (1 - a * 0.25), lo = 620 + r() * 500, q = 0.009 + r() * 0.007; tone(y, a, 0.12, g, t => lo + 4700 * Math.exp(-t / q), hit(0.0004, 0.02), [1, 0.3, 0.1]); puff(y, a, 0.02, g * 0.9, hit(0.0003, 0.0018), 'hp', 2600, 0.7, r); } for (const [f, p, g] of [[3120, 3.1, 1], [4170, 4.3, 0.8], [5230, 5.2, 0.6], [6310, 3.7, 0.4], [7480, 6.1, 0.25]]) tone(y, 0.1, 2.8, 0.085 * g, t => f * (1 + 0.0012 * Math.sin(TAU * 0.7 * t + f)), t => arc(2.8, 0.36, 0.8)(t) * (0.62 + 0.38 * Math.sin(TAU * p * t + f))); for (let k = 0; k < 90; k++) { const a = 0.15 + r() * 2.1; puff(y, a, 0.006, 0.24 * r() * r() * arc(2.6, 0.4)(a), hit(0.0003, 0.0012), 'bp', 4200 + r() * 4200, 1.4, r); } return fin(y, 0.0004, 0.15); },

      /* a foot in dry snow: it crumbles under the heel, squeaks for a moment, and crumbles again under the toes */
      sneeuwstap(v, r) { const y = buf(0.3); for (const [a, d, g, m] of [[0, 0.075, 1, 22], [0.115 + v * 0.008, 0.07, 0.6, 14]]) for (let k = 0; k < m; k++) puff(y, a + r() * d, 0.01, g * (0.25 + 0.75 * r()), hit(0.0006, 0.0016 + r() * 0.002), 'bp', 1300 + r() * r() * 3600, 0.9, r); const sq = 980 + v * 70; for (let t = 0.05; t < 0.13; t += 0.0078) ring(y, t, 0.09, [[sq, 1, 0.012], [sq * 1.9, 0.5, 0.008]]); puff(y, 0, 0.07, 0.5, hit(0.003, 0.016), 'lp', 330, 0.7, r); return fin(y, 0.001, 0.02); },
      /* a pick in the ice, to fish */
      ijshak(v, r) { const y = buf(0.3), k = 0.92 + v * 0.08; ring(y, 0, 1, [[2420 * k, 0.6, 0.05], [3870 * k, 0.45, 0.04], [5790 * k, 0.2, 0.025], [405, 1, 0.055], [770, 0.6, 0.045]]); puff(y, 0, 0.04, 0.9, hit(0.0005, 0.003), 'hp', 1700, 0.7, r); for (let q = 0; q < 9; q++) puff(y, 0.015 + r() * r() * 0.2, 0.006, 0.35 * r(), hit(0.0004, 0.0013), 'bp', 3400 + r() * 4300, 1.4, r); return fin(y); },
      /* ice: 0 a long groan, 1 a crack that sings away under the ice, 2 a deep dull crack */
      ijskreun(v, r) { const y = buf(v === 0 ? 2.0 : 1.9); if (v === 0) { let t = 0.02, dt = 0.1; while (t < 1.7) { const g = Math.sin(Math.PI * t / 1.75) * (0.5 + r() * 0.6), f = 1 - 0.12 * t; ring(y, t, g, [[196 * f, 1, 0.13], [342 * f, 0.8, 0.1], [590 * f, 0.5, 0.07], [980 * f, 0.25, 0.04]]); dt = mix(0.1, 0.034, Math.sin(Math.PI * t / 1.8)); t += dt * (0.8 + r() * 0.4); } } else if (v === 1) for (const [a, g, k] of [[0.01, 1, 1], [0.19, 0.5, 0.93], [0.36, 0.28, 0.87], [0.54, 0.15, 0.82]]) { tone(y, a, 0.75, g, t => (290 + 3900 * Math.exp(-t / 0.03) + 520 * Math.exp(-t / 0.16)) * k, hit(0.0006, 0.12), [1, 0.35, 0.12]); puff(y, a, 0.02, g * 0.6, hit(0.0004, 0.003), 'hp', 1800, 0.7, r); } else { puff(y, 0, 0.09, 1.4, hit(0.0006, 0.012), 'lp', 1500, 0.7, r); tone(y, 0, 1.2, 1.3, t => 66 + 90 * Math.exp(-t / 0.05), hit(0.002, 0.2), [1, 0.7, 0.45, 0.25]); tone(y, 0.03, 0.8, 0.35, t => 210 + 1500 * Math.exp(-t / 0.05), hit(0.002, 0.13), [1, 0.3]); puff(y, 0.02, 1.2, 0.4, hit(0.01, 0.22), 'bp', 300, 0.7, r); } return fin(y, 0.001, 0.15); },
      /* a great gong that opens slowly */
      gong(v, r) { const y = buf(7.5), f = 98; for (const [q, g, d, b] of [[1, 1, 7.5, 0.012], [1.483, 0.6, 6, 0.05], [1.97, 0.85, 5.6, 0.09], [2.41, 0.5, 4.6, 0.16], [2.94, 0.55, 4, 0.22], [3.51, 0.35, 3.2, 0.3], [4.32, 0.28, 2.6, 0.36], [5.27, 0.16, 2, 0.4]]) for (const w of [1, 1.0021]) tone(y, 0, 7.3, g * 0.5, t => f * q * w + (w - 1) * 90, t => Math.min(1, t / b) * Math.exp(-4 * t / d) * Math.min(1, (7.3 - t) / 1.5)); puff(y, 0, 0.3, 0.12, hit(0.01, 0.05), 'lp', 500, 0.7, r); return fin(y, 0.004, 1); },

      /* big things */
      dreun(v, r) { const y = buf(3.2); tone(y, 0, 2.2, 2.4, t => 34 + 74 * Math.exp(-t / 0.11), hit(0.003, 0.45), [1, 0.35]); puff(y, 0, 2.8, 1.5, hit(0.002, 0.34), 'lp', t => 190 + 4200 * Math.exp(-t / 0.09), 0.8, r); puff(y, 0, 3.0, 1.3, hit(0.03, 0.75), 'lp', t => 420 * Math.exp(-t * 0.5), 0.7, r); let m = 0; for (const q of y) m = Math.max(m, Math.abs(q)); for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] / m * 2.6); return fin(y, 0.0008, 0.4); },
      gier(v, r) { const d = 1.5, y = buf(d + 0.02), e = t => t < 1.38 ? Math.pow(t / 1.38, 2.6) : Math.max(0, 1 - (t - 1.38) / 0.1); puff(y, 0, d, 1, e, 'bp', t => 2700 * Math.pow(0.24, t / d), 1.1, r); puff(y, 0, d, 0.8, e, 'lp', 380, 0.8, r); tone(y, 0, d, 0.35, t => 1850 * Math.pow(0.34, t / d) * (1 + 0.01 * Math.sin(TAU * 17 * t)), e, [1, 0.4, 0.15]); return fin(y, 0.01, 0.05); },
      vlam(v, r) { const d = 0.62, y = buf(d), x = filt(filt(white(len(d), r), 'bp', curve([0, 380], [0.2, 900 + v * 150], [d, 300]), 0.5), 'lp', 2600), g = filt(white(len(d), r), 'lp', 24, 0.9), a = arc(d, 0.35, 0.8); let m = 1e-9; for (const q of g) m = Math.max(m, Math.abs(q)); for (let i = 0; i < x.length; i++) y[i] = x[i] * (0.6 + 0.6 * g[i] / m) * a(i / sr); return fin(y, 0.01, 0.05); },
      hoorn(v, r) { const d = v ? 0.55 : 1.9, f = 146.83, y = buf(d + 0.05), e = v ? arc(d, 0.2, 0.45) : line([0, 0], [0.09, 0.85], [0.5, 0.75], [1.1, 1], [1.5, 0.8], [d, 0]); for (let h = 1; h < 16; h++) { const a = 1 / Math.pow(h, 0.55) * Math.exp(-Math.pow((f * h - 420) / 900, 2) * 0.5) + 0.02 / h; tone(y, 0, d, a, t => f * h * (1 - 0.05 * Math.exp(-t / 0.035)) * (1 + 0.0025 * Math.sin(TAU * 5 * t)), t => Math.pow(e(t), 1 + h * 0.28)); } puff(y, 0, 0.1, 0.05, arc(0.1), 'bp', 700, 1, r); return fin(y, 0.004, 0.05); },

      /* drums */
      trom(v, r) { const f = [66, 98, 148][v], y = buf([1.1, 0.8, 0.5][v]), T = [0.75, 0.5, 0.32][v]; tone(y, 0, T * 1.35, 1.7, t => f * (1 + 0.55 * Math.exp(-t / 0.028)), hit(0.0015, T / 4.2), [1, 0.18]); ring(y, 0, 0.9, [[f * 2.05, 0.8, T * 0.5], [f * 3.02, 0.55, T * 0.36], [f * 4.1, 0.35, T * 0.24], [f * 5.3, 0.22, T * 0.17]]); puff(y, 0, 0.12, 0.8, hit(0.001, 0.014), 'lp', 1100, 0.7, r); return fin(y, 0.0008, 0.06); },
      tak(v, r) { const y = buf(0.2); if (v === 0) { ring(y, 0, 1, [[265, 0.8, 0.1], [540, 0.8, 0.08], [905, 0.5, 0.06], [1500, 0.3, 0.04]]); puff(y, 0, 0.06, 0.9, hit(0.0008, 0.008), 'bp', 1700, 0.7, r); } else if (v === 1) { ring(y, 0, 0.6, [[420, 0.6, 0.05], [980, 0.5, 0.04]]); puff(y, 0, 0.04, 0.7, hit(0.0008, 0.005), 'bp', 2500, 0.8, r); } else { for (const a of [0, 0.009, 0.019]) puff(y, a, 0.09, 0.7, hit(0.0008, a ? 0.012 : 0.004), 'bp', 1250, 1.2, r); } return fin(y); },
      rinkel(v, r) { const y = buf(0.3); for (let k = 0; k < 7; k++) { const f = 5200 + r() * 4200; ring(y, r() * 0.03, 0.5, [[f, 1, 0.09 + r() * 0.08]]); } puff(y, 0, 0.12, 0.35, hit(0.002, 0.02), 'hp', 5500, 0.7, r); return fin(y); },

      /* interface */
      tik(v, r) { const y = buf(0.06); ring(y, 0, 1, [[1180, 1, 0.022], [2350, 0.3, 0.012], [560, 0.6, 0.025]]); return fin(y, 0.0008, 0.01); },
      dof(v, r) { const y = buf(0.2); ring(y, 0, 1, [[196, 1, 0.12], [392, 0.6, 0.08], [610, 0.3, 0.05]]); puff(y, 0, 0.04, 0.25, hit(0.002, 0.008), 'lp', 900, 0.7, r); return fin(y, 0.0015, 0.02); },
      papier(v, r) { const y = buf(0.26); puff(y, 0, 0.24, 1, arc(0.24, v ? 0.6 : 0.3, 0.8), 'bp', v ? t => 3400 - 5200 * t : t => 1900 + 6500 * t, 0.9, r); return fin(y, 0.004, 0.02); },
    };

    /* ---------------------------------------------------------------- strings and bars, one array per pitch */
    const note = {
      /* harp: plucked near the middle, so soft and round; two polarisations that slowly drift apart */
      harp(m, r) { const f = hz(m), T = clip(5.4 * Math.pow(196 / f, 0.62), 1.0, 5.6), y = buf(Math.min(4.2, T * 0.92)), M = []; for (let k = 1; k < 24 && k * f < 6500; k++) { const fk = f * k * Math.sqrt(1 + 0.00009 * k * k), a = (Math.abs(Math.sin(Math.PI * k * 0.41)) * 0.92 + 0.08) / Math.pow(k, 1.12) * Math.exp(-fk / 3300), d = T / (1 + 0.2 * (k - 1) + fk / 5200); M.push([fk, a * 0.64, d * 0.8], [fk * 1.0004 + 0.12, a * 0.36, d * 1.25]); } ring(y, 0, 1, M); ring(y, 0, 0.07, [[108, 1, 0.18], [212, 1, 0.14], [395, 0.8, 0.1]]); puff(y, 0, 0.03, 0.035, hit(0.002, 0.006), 'bp', 1300, 0.8, r); return fin(y, 0.0025, 0.25, 95); },
      /* lute: plucked close to the bridge, brighter and shorter */
      luit(m, r) { const f = hz(m), T = clip(2.6 * Math.pow(196 / f, 0.55), 0.6, 2.8), y = buf(T * 0.8), M = []; for (let k = 1; k < 26 && k * f < 7000; k++) { const fk = f * k * Math.sqrt(1 + 0.0002 * k * k), a = (Math.abs(Math.sin(Math.PI * k * 0.17)) + 0.05) / Math.pow(k, 0.95) * Math.exp(-fk / 3600), d = T / (1 + 0.22 * (k - 1) + fk / 4000); M.push([fk, a * 0.6, d * 0.8], [fk * 1.0006 + 0.2, a * 0.4, d * 1.2]); } ring(y, 0, 1, M); ring(y, 0, 0.14, [[128, 1, 0.1], [245, 1, 0.09], [470, 0.8, 0.06]]); puff(y, 0, 0.03, 0.07, hit(0.001, 0.005), 'bp', 2100, 0.8, r); return fin(y, 0.0012, 0.12, 95); },
      /* celesta: small metal bars above a wooden box */
      cel(m, r) { const f = hz(m), T = clip(2.4 * Math.pow(1046 / f, 0.5), 1.0, 3.2), y = buf(T * 0.9); ring(y, 0, 1, [[f, 0.7, T], [f + 0.6, 0.3, T * 1.1], [f * 2, 0.1, T * 0.4], [f * 2.76, 0.1, T * 0.22], [f * 5.4, 0.05, T * 0.08], [f * 0.5, 0.05, 0.12]]); puff(y, 0, 0.02, 0.03, hit(0.0015, 0.004), 'bp', 1900, 0.8, r); return fin(y, 0.002, 0.2); },
    };

    /* ---------------------------------------------------------------- loops: rendered in slices, stereo, no seam */
    const two = (T, fn) => [fn(buf(T)), fn(buf(T))];
    const loop = {
      /* plain noise, for breath */
      * adem(r) { return finLoop([white(len(2.1), r)]); },
      /* wind close to the ground */
      * wind(r) { const T = 11.3, L = []; for (let c = 0; c < 2; c++) { const x = white(len(T), r); filt(x, 'lp', 520, 0.6, 1); filt(x, 'lp', 760, 0.5, 1); filt(x, 'hp', 90, 0.6, 1); const s = swell(T, r, 1, 9); env(x, t => 0.45 + 0.75 * s(t)); L.push(x); yield; } return finLoop(L); },
      /* wind that whistles around peaks and roofs */
      * fluit(r) { const T = 13.7, L = [buf(T), buf(T)], a = swell(T, r, 1, 4); for (const [f, q, g, w] of [[420, 6, 1, 6], [690, 8, 0.6, 7], [1130, 9, 0.28, 8]]) { const b = swell(T, r, 2, w); for (let c = 0; c < 2; c++) { const x = white(len(T), r), F = t => f * Math.pow(2, (a(t) - 0.5) * 0.7 + (b(t) - 0.5) * 0.22); filt(x, 'bp', F, q, 1); filt(x, 'bp', F, q * 0.5, 1); gain(x, g / rms(x)); env(x, t => Math.pow(0.12 + 0.88 * a(t), 1.7) * (0.55 + 0.6 * b(t))); add(L[c], 0, x); yield; } } return finLoop(L); },
      /* leaves */
      * blad(r) { const T = 9.1, L = []; for (let c = 0; c < 2; c++) { const x = white(len(T), r), g = white(len(T), r); filt(x, 'hp', 1700, 0.6, 1); filt(x, 'lp', 5200, 0.6, 1); filt(g, 'lp', 13, 0.8, 1); const k = 0.5 / rms(g), s = swell(T, r, 1, 8); for (let i = 0; i < x.length; i++) x[i] *= 0.35 + Math.abs(g[i]) * k; L.push(env(x, t => 0.35 + 0.8 * s(t))); yield; } return finLoop(L); },
      /* the sea from afar: long swells that never quite repeat */
      * zee(r) { const T = 23, L = []; for (let c = 0; c < 2; c++) { const x = white(len(T), r); filt(x, 'lp', 480, 0.5, 1); filt(x, 'hp', 70, 0.6, 1); const h = white(len(T), r); filt(h, 'bp', 1100, 0.5, 1); gain(h, 0.55 * rms(x) / rms(h)); const W = [[2.6, 5.2], [8.3, 6.4], [14.1, 5.4], [19.8, 6.2]], e = t => { let v = 0.22; for (const [m, w] of W) { let d = t - m - c * 0.35; if (d > T / 2) d -= T; if (d < -T / 2) d += T; const u = d / (w * (d < 0 ? 0.42 : 0.6)); v += 0.9 * Math.exp(-u * u * 1.6); } return v; }; env(x, t => 0.35 + 0.65 * e(t)); env(h, t => 0.8 * e(t) * e(t)); L.push(add(x, 0, h)); yield; } return finLoop(L); },
      /* a stream: thousands of small bubbles */
      * beek(r) { const T = 9.7, L = two(T, x => { const w = white(x.length, r); filt(w, 'bp', 620, 0.5, 1); return gain(w, 0.16 / rms(w)); }); yield; const n = Math.round(T * 85); for (let k = 0; k < n; k++) { const f = 330 * Math.pow(2, Math.pow(r(), 0.8) * 3.1), d = clip(34 / f, 0.012, 0.075) * (0.6 + r() * 0.9), u = r() * 0.35, x = new Float32Array(len(d * 3)); tone(x, 0, d * 3, 1, t => f * (1 + u * t / d), hit(0.0018, d * 0.55)); pan(L[0], L[1], r() * T, x, (0.12 + 0.88 * r() * r()) * Math.pow(500 / f, 0.35), r() * 1.7 - 0.85); if (k % 120 === 119) yield; } return finLoop(L); },
      /* rain: hiss with drops in it */
      * regen(r) { const T = 7.3, L = two(T, x => { const w = white(x.length, r); filt(w, 'hp', 1100, 0.5, 1); filt(w, 'lp', 6800, 0.5, 1); return gain(w, 0.3 / rms(w)); }); yield; const n = Math.round(T * 95); for (let k = 0; k < n; k++) { const big = r() < 0.12, f = big ? 520 + r() * 900 : 1700 + r() * r() * 4200, d = big ? 0.016 : 0.005 + r() * 0.004, x = new Float32Array(len(d * 5)); tone(x, 0, d * 5, 1, t => f * (big ? 1 + 9 * t : 1), hit(0.0006, d)); pan(L[0], L[1], r() * T, x, (big ? 0.8 : 1.6) * (0.1 + r() * r()), r() * 1.8 - 0.9); if (k % 200 === 199) yield; } return finLoop(L); },
      /* fire: a low flutter and snapping wood */
      * vuur(r) { const T = 8.3, L = []; for (let c = 0; c < 2; c++) { const x = white(len(T), r), g = white(len(T), r); filt(x, 'lp', 420, 0.6, 1); filt(x, 'hp', 60, 0.6, 1); filt(g, 'lp', 9, 0.8, 1); const k = 0.5 / rms(g), q = 0.42 / rms(x); for (let i = 0; i < x.length; i++) x[i] *= q * (0.6 + g[i] * k * 0.6); L.push(x); yield; } const m = Math.round(T * 26); for (let k = 0; k < m; k++) { const e = -Math.log(1 - r() * 0.985) * 0.55, x = new Float32Array(len(0.03)); puff(x, 0, 0.03, 1, hit(0.0004, 0.0012 + r() * 0.003), 'bp', 900 + r() * r() * 4600, 0.8, r); pan(L[0], L[1], r() < 0.4 ? (k / m * T + r() * 0.2) : r() * T, x, e, r() * 1.6 - 0.8); } return finLoop(L); },
      /* crickets: five of them, each with its own pitch, pace and place */
      * krekel(r) { const T = 11.9, L = [buf(T), buf(T)]; for (let c = 0; c < 5; c++) { const f = 3900 + c * 190 + r() * 60, n = Math.round(T / (0.42 + r() * 0.24)), per = T / n, p = [-0.7, 0.6, -0.25, 0.85, 0.1][c], g = [1, 0.7, 0.5, 0.35, 0.28][c], rest = Math.floor(r() * n), pulses = 3 + (c & 1), x = buf(0.2); for (let k = 0; k < pulses; k++) tone(x, k * 0.034, 0.024, 0.6 + 0.4 * k / pulses, t => f * (1 + 0.012 * Math.sin(Math.PI * t / 0.024)), arc(0.024, 0.45, 0.8), [1, 0.05]); for (let k = 0; k < n; k++) { const q = (k + n - rest) % n; if (q < n * (0.06 + c * 0.05)) continue; pan(L[0], L[1], k * per + (r() - 0.5) * 0.02, x, g * (0.8 + r() * 0.2), p); } yield; } return finLoop(L); },
      /* heat: insects in dry grass */
      * hitte(r) { const T = 10.1, L = [buf(T), buf(T)]; for (let c = 0; c < 4; c++) { const f = 5200 + c * 420, x = white(len(T), r), s = swell(T, r, 1, 5), w = Math.round(T * (27 + c * 6)) / T * TAU; filt(x, 'bp', f, 9, 1); gain(x, 1 / rms(x)); env(x, t => Math.pow(0.5 + 0.5 * Math.sin(w * t), 1.5)); env(x, t => ease(0.35, 0.8, s(t))); pan(L[0], L[1], 0, x, [1, 0.7, 0.5, 0.4][c], [-0.6, 0.5, 0.9, -0.2][c]); yield; } return finLoop(L); },
      /* a village talking: twelve throats, far enough away that no word can be made out */
      * praat(r) { const T = 14.3, L = [buf(T), buf(T)], V = [VOW.a, VOW.e, VOW.i, VOW.o, VOW.u, VOW.x]; for (let c = 0; c < 12; c++) { const low = c % 2 === 0, base = low ? 98 + r() * 38 : 172 + r() * 55, s = low ? 1 : 1.16, p = -0.85 + 1.7 * ((c * 5) % 12) / 11, g = 0.4 + r() * 0.6; let t = r() * 2; while (t < T - 0.4) { const n = 3 + ((r() * 7) | 0), sy = 0.15 + r() * 0.07, d = n * sy + 0.05, A = [], P = []; for (let k = 0; k <= n; k++) { A.push([V[(r() * 6) | 0], 0.35 + r() * 0.65]); P.push(1 + (r() - 0.45) * 0.24); } const up = r() < 0.2 ? 0.2 : -0.14; const x = throat(d, q => { const u = clip(q / sy, 0, n - 0.001), k = u | 0; return base * mix(P[k], P[k + 1], u - k) * (1 + up * q / d); }, q => { const u = clip(q / sy, 0, n - 0.001), k = u | 0; return blend(A[k][0], A[k + 1][0], ease(0.55, 1, u - k)).map(z => [z[0] * s, z[1], z[2]]); }, q => { const u = clip(q / sy, 0, n - 0.001), k = u | 0, v = u - k; return A[k][1] * Math.pow(Math.sin(Math.PI * clip(v * 0.92 + 0.04, 0, 1)), 0.7) * (q > d - 0.05 ? 0 : 1); }, r, { br: 0.12, jit: 0.02 }); pan(L[0], L[1], t, x, g, p); t += d + 0.25 + r() * r() * 2.4; } yield; } for (const x of L) { filt(x, 'lp', 1500, 0.6, 1); filt(x, 'hp', 140, 0.6, 1); } return finLoop(L); },
      /* battle in the distance, made from the single blows */
      * strijd(r) { const T = 9.9, L = [buf(T), buf(T)], bank = []; for (let v = 0; v < 5; v++) bank.push(one.clash(v, r)); yield; for (let v = 0; v < 3; v++) bank.push(one.thunk(v, r), one.hah(v, r)); yield; const n = 210; for (let k = 0; k < n; k++) pan(L[0], L[1], (k + r() * 1.6) * T / n, bank[(r() * bank.length) | 0], 0.3 + 0.7 * r() * r(), r() * 1.7 - 0.85); for (const x of L) { filt(x, 'lp', 1700, 0.5, 1); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 2.2); } return finLoop(L); },
      /* earth between the fingers, while the land is being shaped */
      * aarde(r) { const T = 3.7, L = two(T, x => { const w = white(x.length, r); filt(w, 'lp', 520, 0.6, 1); filt(w, 'hp', 110, 0.6, 1); return gain(w, 0.35 / rms(w)); }); yield; const n = Math.round(T * 150); for (let k = 0; k < n; k++) { const x = new Float32Array(len(0.035)); puff(x, 0, 0.035, 1, hit(0.0015, 0.003 + r() * 0.007), 'bp', 320 + r() * r() * 2600, 0.8, r); pan(L[0], L[1], r() * T, x, 0.25 + 1.1 * r() * r(), r() * 1.4 - 0.7); if (k % 140 === 139) yield; } return finLoop(L); },
      /* a sponge rubbing to and fro */
      * wrijf(r) { const T = 3.2, L = []; for (let c = 0; c < 2; c++) { const x = white(len(T), r), w = TAU * 11 / T; filt(x, 'bp', t => 1150 + 420 * Math.sin(w * t), 1.3, 1); env(x, t => 0.1 + 0.9 * Math.pow(Math.abs(Math.sin(w * t)), 0.9)); L.push(x); yield; } return finLoop(L); },
      /* the great bang: what you feel lies at 30 to 90 Hz, what you hear on a phone at 120 to 400 Hz */
      * atoom(r) { const T = 6.4, L = []; for (let c = 0; c < 2; c++) { const y = buf(T); tone(y, 0, 3.4, 1.25, t => 29 + 62 * Math.exp(-t / 0.17), hit(0.004, 0.8), [1, 0.5]); tone(y, 0.003, 2.2, 2.3, t => 124 + 170 * Math.exp(-t / 0.06), hit(0.003, 0.42), [1, 0.8, 0.55, 0.3, 0.15]); yield; puff(y, 0, 3.4, 2.7, hit(0.003, 0.62), 'bp', t => 185 + 460 * Math.exp(-t / 0.25), 0.6, r); puff(y, 0, 0.9, 1.5, hit(0.0015, 0.08), 'lp', t => 350 + 5200 * Math.exp(-t / 0.05), 0.7, r); yield; puff(y, 0.75 + c * 0.05, 5.4, 1.7, hit(0.3, 1.1), 'bp', 240, 0.6, r); let m = 0; for (const q of y) m = Math.max(m, Math.abs(q)); for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] / m * 3.2); filt(y, 'lp', 2600, 0.6); L.push(y); yield; } return fin(L, 0.0008, 1.2); },
      /* a slope coming down */
      * helling(r) { const T = 6.2, L = [buf(T), buf(T)], e = t => Math.pow(ease(0, 1.3, t), 0.9) * Math.pow(clip(1 - (t - 1.7) / 4.2, 0, 1), 1.5); for (let c = 0; c < 2; c++) { puff(L[c], 0, T, 0.55, e, 'bp', t => 200 + 120 * e(t), 0.6, r); puff(L[c], 0, T, 0.24, t => e(Math.max(0, t - 0.2)), 'bp', 620, 0.6, r); puff(L[c], 0.3, T - 0.4, 0.08, t => e(Math.max(0, t - 0.4)), 'hp', 1800, 0.7, r); yield; } for (let k = 0; k < 210; k++) { const a = k < 150 ? 0.1 + Math.pow(r(), 0.85) * 3.4 : 3 + r() * 2.7, g = (0.35 + 2.2 * r() * r()) * (0.2 + e(a)), f = 260 + Math.pow(r(), 1.6) * 1300, x = new Float32Array(len(0.1)); ring(x, 0, 1, [[f, 1, 0.075], [f * 1.71, 0.7, 0.05], [f * 2.84, 0.4, 0.03]]); puff(x, 0, 0.035, 0.6, hit(0.0008, 0.006), 'bp', 700 + r() * 1900, 0.7, r); const p = r() * 1.6 - 0.8, w = (p + 1) * Math.PI / 4; add(L[0], a, x, g * Math.cos(w)); add(L[1], a, x, g * Math.sin(w)); if (k % 50 === 49) yield; } return fin(L, 0.02, 0.3); },
      /* the ground gives way: beams crack, earth slides after them */
      * zinkgat(r) { const T = 4.2, L = [buf(T), buf(T)], s = arc(3.3, 0.34, 0.8); const put = (a, x, g, p) => { const w = (p + 1) * Math.PI / 4; add(L[0], a, x, g * Math.cos(w)); add(L[1], a, x, g * Math.sin(w)); }; let t = 0.01; for (let k = 0; k < 10; k++) { const x = new Float32Array(len(0.2)), f = 230 + r() * 190; ring(x, 0, 1, [[f, 1, 0.13], [f * 2.2, 0.8, 0.09], [f * 3.9, 0.5, 0.05]]); puff(x, 0, 0.05, 1.3, hit(0.0005, 0.006), 'hp', 1000, 0.7, r); put(t, x, 0.55 + 0.5 * r() + k * 0.05, r() * 1.2 - 0.6); t += (0.24 - k * 0.018) * (0.6 + r() * 0.8); } yield; for (let c = 0; c < 2; c++) { puff(L[c], 0.7, 3.3, 0.42, s, 'bp', t => 900 * Math.exp(-t * 0.42), 0.6, r); puff(L[c], 0.7, 3.3, 0.45, s, 'lp', 260, 0.7, r); tone(L[c], 0.95, 1.3, 1.0, t => 46 + 95 * Math.exp(-t / 0.3), arc(1.3, 0.2), [1, 0.6, 0.35]); yield; } for (let k = 0; k < 120; k++) { const a = 0.8 + Math.pow(r(), 0.8) * 3.0, x = new Float32Array(len(0.05)); puff(x, 0, 0.04, 1, hit(0.001, 0.004 + r() * 0.008), 'bp', 380 + r() * 1500, 0.9, r); put(a, x, (0.3 + 1.7 * r() * r()) * (0.25 + s(a - 0.7)), r() * 1.6 - 0.8); } return fin(L, 0.001, 0.25); },
      /* water runs into a crater, swirls, and grows still */
      * kolk(r) { const T = 7.2, L = [buf(T), buf(T)], e = t => Math.min(1, t / 0.18) * Math.pow(clip(1 - (t - 1.4) / 3.6, 0, 1), 1.6); for (let c = 0; c < 2; c++) { puff(L[c], 0, 5.2, 0.34, e, 'bp', t => 480 + 1100 * Math.exp(-t / 1.1), 0.5, r); puff(L[c], 0, 5.2, 0.34, e, 'lp', 360, 0.7, r); yield; } for (let k = 0; k < 330; k++) { const a = Math.pow(r(), 1.35) * 5, big = 1 - a / 6, f = (170 + r() * 420) * (1 + (1 - big) * 0.9), d = clip(30 / f, 0.02, 0.12) * (0.7 + r()), u = 0.2 + r() * 0.5, x = new Float32Array(len(d * 3)); tone(x, 0, d * 3, 1, t => f * (1 + u * t / d), hit(0.003, d * 0.6), [1, 0.12]); const w = r() * Math.PI / 2, g = (0.12 + 0.75 * r() * r()) * (0.12 + e(a)); add(L[0], a, x, g * Math.cos(w)); add(L[1], a, x, g * Math.sin(w)); if (k % 90 === 89) yield; } for (const [a, f, g, p] of [[4.7, 610, 0.13, 0.3], [5.25, 720, 0.1, 1.2], [5.9, 560, 0.085, 0.7], [6.5, 680, 0.05, 1.0]]) { const x = buf(0.3); tone(x, 0, 0.28, 1, t => f * (1 + 1.5 * t), hit(0.003, 0.05), [1, 0.1]); add(L[0], a, x, g * Math.cos(p)); add(L[1], a, x, g * Math.sin(p)); } return fin(L, 0.01, 0.4); },
      /* a beam of light: hum, a thin whine and crackle */
      * laser(r) { const T = 3, L = [buf(T), buf(T)]; for (let c = 0; c < 2; c++) { for (let k = 1; k < 15; k++) { hum(L[c], 110 * k, 0.5 / Math.pow(k, 0.75), r() * TAU); hum(L[c], 110 * k + (k % 3 + 1) / 3, 0.35 / Math.pow(k, 0.8), r() * TAU); } hum(L[c], 1760 + c, 0.12, 0); hum(L[c], 1767 - c, 0.12, 1); hum(L[c], 2640, 0.05, 2); const g = white(len(T), r); filt(g, 'lp', 19, 0.8, 1); const k = 0.4 / rms(g); for (let i = 0; i < g.length; i++) L[c][i] *= 0.75 + 0.25 * clip(g[i] * k, -1.5, 1.5); yield; } for (let k = 0; k < 170; k++) { const x = new Float32Array(len(0.012)); puff(x, 0, 0.012, 1, hit(0.0003, 0.0008 + r() * 0.0022), 'bp', 1600 + r() * 5200, 0.8, r); pan(L[0], L[1], r() * T, x, 0.5 + 3.2 * Math.pow(r(), 3), r() * 1.4 - 0.7); } return finLoop(L); },
      /* locusts: thousands of dry wings */
      * zwerm(r) { const T = 6, L = [buf(T), buf(T)]; for (let k = 0; k < 6; k++) { const x = white(len(T), r), w = TAU * Math.round((33 + k * 5.3) * T) / T, s = swell(T, r, 2, 9); filt(x, 'bp', 2300 + k * 760, 2.4, 1); gain(x, 1 / rms(x)); env(x, t => (0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(w * t + k), 1.6)) * (0.35 + 0.75 * s(t))); pan(L[0], L[1], 0, x, 1 - k * 0.09, [-0.7, 0.6, -0.2, 0.8, -0.5, 0.25][k]); yield; } for (let c = 0; c < 2; c++) { const x = white(len(T), r), g = white(len(T), r); filt(x, 'hp', 1500, 0.6, 1); filt(x, 'lp', 5200, 0.6, 1); filt(g, 'lp', 27, 0.8, 1); const k = 0.9 / rms(g) / rms(x); for (let i = 0; i < x.length; i++) L[c][i] += x[i] * Math.abs(g[i]) * k; yield; } return finLoop(L); },
      /* a storm full of sand */
      * zandwind(r) { const T = 8.3, L = [], s = swell(T, r, 1, 6); for (let c = 0; c < 2; c++) { const x = white(len(T), r), h = white(len(T), r), g = white(len(T), r), F = t => 420 + 520 * s(t); filt(x, 'bp', F, 0.9, 1); gain(x, 1 / rms(x)); filt(h, 'hp', 2300, 0.7, 1); filt(h, 'lp', 7000, 0.6, 1); filt(g, 'lp', 21, 0.8, 1); const k = 0.5 / rms(g), q = 0.5 / rms(h); for (let i = 0; i < h.length; i++) h[i] *= q * (0.4 + Math.abs(g[i]) * k); env(x, t => 0.35 + 0.8 * s(t)); env(h, t => 0.3 + 0.9 * s(t)); L.push(add(x, 0, h)); yield; } return finLoop(L); },
      /* thin wind over ice */
      * vorst(r) { const T = 12.7, L = [], a = swell(T, r, 1, 5), b = swell(T, r, 2, 7); for (let c = 0; c < 2; c++) { const x = white(len(T), r), h = white(len(T), r), F = t => 1250 * Math.pow(2, (a(t) - 0.5) * 1.1 + (b(t) - 0.5) * 0.3); filt(x, 'bp', F, 2.3, 1); filt(x, 'bp', F, 1.3, 1); gain(x, 1 / rms(x)); env(x, t => Math.pow(0.05 + 0.95 * a(t), 2.4)); filt(h, 'hp', 2600, 0.7, 1); filt(h, 'lp', 6500, 0.6, 1); gain(h, 0.16 / rms(h)); env(h, t => 0.25 + 0.75 * Math.pow(b(t), 2)); add(x, 0, h); yield; const w = white(len(T), r); filt(w, 'bp', 330, 0.7, 1); gain(w, 0.4 / rms(w)); L.push(add(x, 0, env(w, t => 0.3 + 0.7 * a(t)))); yield; } return finLoop(L); },
      /* the Long Night: something wide and hollow, very far away */
      * diep(r) { const T = 19, L = []; for (let c = 0; c < 2; c++) { const y = buf(T); for (const [f, q, g, n] of [[84, 2.4, 0.7, 3], [172, 3.2, 0.95, 4], [268, 4, 0.75, 5], [415, 5, 0.42, 7]]) { const x = white(len(T), r), s = swell(T, r, 1, n); filt(x, 'bp', f, q, 1); filt(x, 'bp', f, q, 1); gain(x, g / rms(x)); add(y, 0, env(x, t => 0.12 + 0.88 * Math.pow(s(t), 1.8))); yield; } L.push(y); } return finLoop(L); },
      /* the ground shaking */
      * beving(r) { const T = 6.1, L = []; for (let c = 0; c < 2; c++) { const x = white(len(T), r), g = white(len(T), r); filt(x, 'lp', 170, 0.8, 1); filt(x, 'hp', 32, 0.7, 1); filt(g, 'lp', 8, 1, 1); const k = 0.6 / rms(g), q = 1 / rms(x), h = white(len(T), r); filt(h, 'bp', 420, 0.5, 1); gain(h, 0.3 / rms(h)); for (let i = 0; i < x.length; i++) x[i] = (x[i] * q + h[i]) * (0.35 + Math.abs(g[i]) * k); L.push(x); yield; } const m = Math.round(T * 16); for (let k = 0; k < m; k++) { const x = buf(0.08); ring(x, 0, 1, [[380 + r() * 800, 1, 0.05], [1200 + r() * 900, 0.5, 0.03]]); pan(L[0], L[1], r() * T, x, 1.5 * r() * r(), r() * 1.6 - 0.8); } return finLoop(L); },
      /* pads: warm strings, a humming choir, dark low strings */
      warm: (r, m) => weave(m, (k, f) => Math.pow(k, -1.45) * Math.exp(-Math.pow(f / 1500, 1.6)), 26, r),
      koor: (r, m) => weave(m, (k, f) => Math.pow(k, -0.7) * (Math.exp(-Math.pow((f - 380) / 190, 2)) + 0.32 * Math.exp(-Math.pow((f - 820) / 210, 2)) + 0.05 * Math.exp(-Math.pow((f - 2500) / 420, 2)) + 0.05 / k), 30, r),
      glas: (r, m) => weave(m, (k, f) => ([0, 1, 0.45, 0.62, 0.12, 0.3, 0, 0.12][k] || 0) * Math.exp(-f / 5200), 7, r),
      laag: (r, m) => weave(m, (k, f) => Math.pow(k, -0.95) * Math.exp(-f / 900) * (1 + 0.8 * Math.exp(-Math.pow((f - 310) / 120, 2))), 17, r),
    };

    /* a wave that breaks on the beach */
    one.golf = (v, r) => { const T = 6.6, L = [], pk = 2.0 + v * 0.3, f = curve([0, 260], [pk, 2300 - v * 350], [pk + 0.8, 1500], [T, 520]), e = t => t < pk ? Math.pow(t / pk, 2.4) : Math.pow(clip(1 - (t - pk) / (T - pk), 0, 1), 1.7); for (let c = 0; c < 2; c++) { const y = buf(T), o = c * 0.18; puff(y, 0, T, 1, t => e(Math.max(0, t - o)), 'lp', t => f(Math.max(0, t - o)), 0.55, r); const h = filt(white(len(T), r), 'hp', 2400), g = filt(white(len(T), r), 'lp', 22, 0.8), k = 0.55 / rms(g); gain(h, 0.34 / rms(h)); env(h, t => t < pk - 0.3 ? 0 : Math.pow(ease(pk - 0.3, pk + 0.35, t), 1) * Math.pow(clip(1 - (t - pk) / (T - pk), 0, 1), 1.2)); for (let i = 0; i < h.length; i++) y[i] += h[i] * (0.5 + Math.abs(g[i]) * k); L.push(y); } return fin(L, 0.05, 0.4); };
    /* thunder rolling away */
    one.donder = (v, r) => { const T = 6.4, L = [], B = []; for (let k = 0; k < 9; k++) B.push([k ? 0.15 + Math.pow(r(), 1.2) * 4.2 : 0.12, 0.35 + r() * 0.8, k ? 0.3 + r() * 0.8 : 0.9]); const e = c => t => { let s = 0; for (const [m, w, g] of B) { const d = t - m - c * 0.03; if (d > 0) s += g * Math.min(1, d / 0.09) * Math.exp(-d / w) * Math.exp(-m * 0.32); } return s * ease(T, T - 1.8, t); }; for (let c = 0; c < 2; c++) { const y = buf(T); puff(y, 0, T, 1, e(c), 'lp', t => 230 * Math.exp(-t * 0.16), 0.7, r); puff(y, 0, T, 0.42, e(c), 'bp', t => 520 * Math.exp(-t * 0.2), 0.7, r); L.push(y); } return fin(L, 0.01, 0.6); };
    /* the room: noise that fades, the high part first */
    const room = r => { const T = 2.1, L = []; for (let c = 0; c < 2; c++) { const y = buf(T); for (const [k, f, q, g, d] of [['lp', 380, 0.6, 0.8, 0.36], ['bp', 1200, 0.5, 1, 0.3], ['bp', 3600, 0.6, 0.5, 0.17]]) puff(y, 0.011 + c * 0.003, T - 0.02, g, t => Math.min(1, t / 0.018) * Math.exp(-t / d), k, f, q, r); for (let k = 0; k < 7; k++) { const i = len(0.009 + r() * 0.06); y[i] += (r() < 0.5 ? -1 : 1) * 1.6 * (1 - k * 0.1); } filt(y, 'hp', 170, 0.6); const n = y.length; for (let i = 0; i < n * 0.2; i++) y[n - 1 - i] *= i / (n * 0.2); L.push(y); } return L; };

    return { one, note, loop, room, loud, sr };
  }

  /* what is kept ready: q = 1 full, 2 half, 4 quarter sample rate; n = variants; m = pitches */
  const BANK = {
    adem: { q: 1 }, nachtegaal: { n: 3 }, vink: { n: 2 }, leeuwerik: { n: 2 }, gans: { n: 2, q: 2 }, tropisch: { n: 4, q: 2 }, hommel: { n: 2, q: 2 }, sis: { n: 2 }, goud: { n: 1 }, vuurpijl: { n: 3, q: 2 }, puin: { n: 2, q: 2 }, fluister: { n: 2 }, aarde: { q: 2 }, wrijf: { q: 2 },
    sneeuwstap: { n: 4, q: 2 }, ijshak: { n: 3 }, bid: { n: 4, q: 2 }, paard: { n: 2, q: 2 }, zebra: { q: 2 }, olifant: { q: 2 }, leeuw: { n: 2, q: 2 }, aap: { n: 2, q: 2 }, papegaai: { n: 2 }, eend: { n: 2, q: 2 }, zeehond: { n: 2, q: 2 }, walvis: { n: 2, q: 2 }, ooievaar: { q: 2 }, kip: { n: 2, q: 2 }, hond: { n: 2, q: 2 }, vos: { q: 2 }, rendier: { q: 2 }, slang: {},
    ijskreun: { n: 3, q: 2 }, gong: { q: 2 }, vorst: { q: 2 }, diep: { q: 4 }, glas: { q: 2, m: [70, 77] },
    valt: { q: 2 }, knal: {}, zuig: { q: 2 }, zwartgat: { q: 2 }, vries: { q: 1 }, atoom: { q: 2 }, helling: { q: 2 }, zinkgat: { q: 2 }, kolk: { q: 2 }, laser: { q: 2 }, zwerm: { q: 2 }, zandwind: { q: 2 },
    chop: { n: 4 }, pick: { n: 4 }, hammer: { n: 4 }, saw: { n: 3 }, anvil: { n: 3 }, hoe: { n: 3 }, scythe: { n: 2 }, creak: { n: 3, q: 2 }, step: { n: 3, q: 2 },
    clash: { n: 5 }, thunk: { n: 3, q: 2 }, arrow: { n: 3 }, hah: { n: 4, q: 2 }, fallen: { n: 2, q: 2 },
    splash: { n: 4 }, rustle: { n: 2, q: 2 }, fall: { n: 2 }, crack: { n: 3 }, debris: { n: 1, q: 2 }, snap: { n: 4 }, drip: { n: 3, q: 2 },
    tit: { n: 2 }, chiff: { n: 1 }, merel: { n: 5, q: 2 }, robin: { n: 3 }, mus: { n: 4 }, koekoek: { n: 1, q: 4 }, duif: { n: 1, q: 4 }, specht: { n: 1, q: 2 }, kraai: { n: 2, q: 2 }, meeuw: { n: 3, q: 2 }, haan: { n: 1, q: 2 }, uil: { n: 2, q: 4 }, arend: { n: 1, q: 2 }, kikker: { n: 2, q: 2 },
    schaap: { n: 4, q: 2 }, koe: { n: 2, q: 4 }, zwijn: { n: 3, q: 4 }, beer: { n: 1, q: 4 }, hert: { n: 1, q: 4 }, wolf: { n: 3, q: 4 }, draak: { n: 1, q: 2 }, wiek: { n: 1, q: 4 },
    lach: { n: 3, q: 2 }, joep: { n: 2, q: 2 }, hee: { n: 1, q: 2 }, juich: { n: 1, q: 2 },
    klok: { n: 1, q: 2 }, munt: { n: 3 }, ster: { n: 2 }, ziel: { n: 1, q: 2 }, pest: { n: 1, q: 2 },
    dreun: { n: 1, q: 2 }, gier: { n: 1, q: 2 }, vlam: { n: 3, q: 2 }, hoorn: { n: 2, q: 2 }, trom: { n: 3, q: 2 }, tak: { n: 3 }, rinkel: { n: 2 }, tik: { n: 1 }, dof: { n: 1, q: 2 }, papier: { n: 2 }, golf: { n: 3, q: 2 }, donder: { n: 3, q: 4 },
    harp: { q: 2, m: [41, 45, 49, 53, 57, 61, 65, 69, 73, 77, 81, 85] }, luit: { q: 2, m: [45, 50, 55, 60, 65, 70, 75, 80] }, cel: { m: [72, 77, 82, 87, 92] },
    wind: { q: 4 }, fluit: { q: 4 }, blad: { q: 2 }, zee: { q: 4 }, beek: { q: 2 }, regen: { q: 1 }, vuur: { q: 2 }, krekel: { q: 2 }, hitte: { q: 2 }, praat: { q: 2 }, strijd: { q: 2 }, beving: { q: 4 }, warm: { q: 2, m: [47, 54, 61, 68] }, koor: { q: 2, m: [50, 57, 64] }, laag: { q: 4, m: [38, 45] },
  };

  /* ================================================================== 2a. music: this part only thinks up notes
     A calm piece takes one to two minutes and is followed by silence. Every piece gets its own key, mode, metre, chords
     and motif; the motif returns in changed form, so it sounds composed and not random. A note is
     { t seconds, i instrument, m pitch, v loudness 0..1, d seconds, p left-right }, a flute line has notes: [..] */
  const SCALE = { ion: [0, 2, 4, 5, 7, 9, 11], lyd: [0, 2, 4, 6, 7, 9, 11], mix: [0, 2, 4, 5, 7, 9, 10], dor: [0, 2, 3, 5, 7, 9, 10], aeo: [0, 2, 3, 5, 7, 8, 10], phr: [0, 1, 3, 5, 7, 8, 10], hij: [0, 1, 4, 5, 7, 8, 10] };
  const WALK = {   // chords as steps of the scale; the diminished chord of each mode is left out
    ion: [[0, 3, 0, 4], [0, 5, 3, 4], [0, 2, 3, 0], [0, 4, 5, 3], [3, 0, 4, 0], [0, 1, 3, 0]], lyd: [[0, 1, 0, 1], [0, 1, 5, 4], [0, 4, 1, 0], [0, 5, 1, 4], [0, 2, 1, 0]], mix: [[0, 6, 3, 0], [0, 3, 6, 0], [0, 4, 3, 0], [0, 5, 6, 3], [0, 6, 0, 3]],
    dor: [[0, 3, 0, 6], [0, 6, 3, 0], [0, 2, 3, 6], [0, 4, 3, 0], [0, 6, 2, 3]], aeo: [[0, 5, 2, 6], [0, 6, 5, 6], [0, 3, 6, 2], [0, 5, 3, 4], [0, 2, 6, 0]], phr: [[0, 1, 0, 6], [0, 1, 2, 1], [0, 5, 1, 0]], hij: [[0, 1, 0, 6], [0, 3, 1, 0], [0, 1, 3, 0]],
  };
  const CELL = { 3: [[[0, 2], [2, 1]], [[0, 1], [1, 1], [2, 1]], [[0, 1.5], [1.5, 0.5], [2, 1]], [[0, 1], [1, 2]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1]], [[1, 1], [2, 1]]], 4: [[[0, 2], [2, 1], [3, 1]], [[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 1], [1, 1], [2, 2]], [[0, 3], [3, 1]], [[1, 1], [2, 1], [3, 1]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 2]], [[0, 2], [2, 2]]] };
  const FLOW = { 3: [[0, -1, 2, -1, 3, -1], [0, 1, 2, 3, 2, 1], [0, -1, 2, 3, -1, -1], [0, 1, 3, -1, 2, -1]], 4: [[0, -1, 2, -1, 3, -1, 2, -1], [0, 1, 2, 3, 4, 3, 2, 1], [0, -1, 1, 2, -1, 3, -1, -1], [0, -1, 2, 3, -1, 4, -1, 2]] };
  const STYLE = {
    lente: { mode: { lyd: 3, ion: 3, mix: 1 }, bpm: [64, 74], three: 0.6, lead: { harp: 4, fluit: 5, cel: 0.7 }, pad: 'warm', thin: 0.12, gap: [18, 42] },
    zomer: { mode: { mix: 3, ion: 2, lyd: 1 }, bpm: [56, 66], three: 0.4, lead: { fluit: 5, harp: 4 }, pad: 'warm', thin: 0.2, gap: [22, 50] },
    herfst: { mode: { dor: 4, aeo: 1.2 }, bpm: [54, 64], three: 0.5, lead: { fluit: 4, harp: 4, luit: 1.5 }, pad: 'warm', thin: 0.22, low: 1, gap: [22, 52] },
    winter: { mode: { aeo: 2, dor: 2 }, bpm: [46, 54], three: 0.35, lead: { cel: 4, harp: 3 }, pad: 'koor', thin: 0.45, gap: [30, 65], bare: 1 },
    nacht: { mode: { dor: 2, lyd: 1.4, aeo: 1, ion: 1 }, bpm: [46, 54], three: 0.45, lead: { cel: 3, harp: 4, fluit: 1 }, pad: 'koor', thin: 0.35, gap: [28, 60], bare: 1 },
    zand: { mode: { hij: 3, phr: 1 }, bpm: [54, 62], three: 0.25, lead: { fluit: 4, luit: 4 }, pad: 'laag', thin: 0.4, gap: [25, 55], drone: 1 },
    /* the Long Day: slow, warm, nobody in a hurry */
    loom: { mode: { mix: 3, lyd: 2, ion: 1 }, bpm: [50, 59], three: 0.6, lead: { fluit: 5, harp: 3, luit: 1.5 }, pad: 'warm', thin: 0.3, gap: [22, 50] },
    /* the Long Winter: single notes with much white between them */
    vorst: { mode: { aeo: 3, dor: 1 }, bpm: [40, 47], three: 0.3, lead: { cel: 5, harp: 2 }, pad: 'koor', thin: 0.55, gap: [34, 70], bare: 1 },
    /* the Long Night: a drone, a far voice, and light that moves high up */
    noorden: { mode: { lyd: 2, aeo: 2, dor: 1 }, bpm: [38, 44], three: 0.5, lead: { cel: 3, harp: 2.5, fluit: 1 }, pad: 'koor', thin: 0.5, low: 1, gap: [24, 50], drone: 1, glas: 1 },
    rouw: { mode: { aeo: 3, dor: 1 }, bpm: [44, 50], three: 0.3, lead: { harp: 3, fluit: 3 }, pad: 'koor', thin: 0.4, low: 1, gap: [30, 60], bare: 1 },
  };
  /* what plays in each phrase of four bars: a flowing harp, b bass only, p pad, L first voice, K second voice with the motif number, c close, - silence */
  const FORM = { full: ['a apL1 apL2 pK3 apL1 c', 'p pK1 apL1 apK2 pL3 apL1 c', 'bL1 bpL2 a apK3 apL1 c', 'p bpK1 bpK2 apL3 bpL1 c', 'a aL1 apK2 bpL3 aK1 c'], bare: ['p pL1 p bpL2 c', 'bL1 p bpL2 c', 'p bpL1 a pL2 c', 'L1 p bL2 - pL1 c', 'bL1 - pL2 bpL1 c'], drone: ['p pK1 bpL2 pK3 c', 'bp bpL1 pK2 bpL1 c', 'p bpL1 p pK2 bpL3 c'] };
  const RANGE = { harp: [62, 83], fluit: [67, 84], cel: [72, 90], luit: [57, 76] };

  /* the nearest step that is allowed, preferring small movements over leaps and repeats */
  function lead(x, prev, ok) { let b = x, bc = 99; for (let q = -4; q <= 4; q++) { if (!ok(x + q)) continue; const j = prev === null ? 0 : Math.abs(x + q - prev), c = Math.abs(q) + 0.55 * j + (prev !== null && !j ? 1.7 : 0) + (q > 0 ? 0.05 : 0); if (c < bc) { bc = c; b = x + q; } } return b; }
  function calmPiece(R, m, last) {
    const any = a => a[(R() * a.length) | 0], some = o => { let s = 0; for (const k in o) s += o[k]; s *= R(); for (const k in o) if ((s -= o[k]) <= 0) return k; return Object.keys(o)[0]; };
    const name = m.sad ? 'rouw' : m.age === 'nacht' ? 'noorden' : m.age === 'winter' ? 'vorst' : m.desert > 0.35 ? 'zand' : m.age === 'dag' ? 'loom' : m.snow > 0.35 || m.season === 3 ? 'winter' : m.night > 0.55 ? 'nacht' : ['lente', 'zomer', 'herfst'][m.season] || 'lente', Y = STYLE[name], mode = some(Y.mode), sc = SCALE[mode];
    /* the key wanders in fifths and seconds, never far */
    let root = (last ? last.root : 48 + ((R() * 9) | 0)) + any([5, 7, 5, 7, 2, -2, -3, 3, 0]); while (root > 57) root -= 12; while (root < 46) root += 12;
    const B = R() < Y.three ? 3 : 4, bpm = mix(Y.bpm[0], Y.bpm[1], R()) * (m.night > 0.55 && name !== 'nacht' ? 0.92 : 1), spb = 60 / bpm, chords = any(WALK[mode]), alt = any(WALK[mode]), form = any(FORM[Y.drone ? 'drone' : Y.bare ? 'bare' : 'full']).split(' ');
    const L = some(Y.lead); let K = some(Y.lead); if (K === L) K = L === 'fluit' ? 'harp' : L === 'harp' ? (Y.lead.fluit ? 'fluit' : 'cel') : 'harp';
    const deg = d => root + 12 * Math.floor(d / 7) + sc[((d % 7) + 7) % 7], ev = [], flow = any(FLOW[B]), flow2 = any(FLOW[B]);
    const inChord = (d, c) => { const k = (((d - c) % 7) + 7) % 7; return k === 0 || k === 2 || k === 4; }, snap = (d, c, up) => { for (const q of up ? [0, 1, -1, 2] : [0, -1, 1, -2]) if (inChord(d + q, c)) return d + q; return d; };
    /* a held note may not rub against the chord: no semitone next to one of its tones */
    const rubs = (d, c) => !inChord(d, c) && [0, 2, 4].some(k => { const q = (((deg(d) - deg(c + k)) % 12) + 12) % 12; return q === 1 || q === 11; });
    /* a motif: a rhythm and a line that mostly steps; after a leap it turns back */
    const motif = () => { const cells = [any(CELL[B]), any(CELL[B])]; let p = 0, leap = 0; const line = []; for (let i = 0; i < 9; i++) { line.push(p); let d = leap ? -Math.sign(leap) : any([1, 1, 1, -1, -1, -1, 2, -2, 3]); leap = Math.abs(d) > 2 ? d : 0; p += d; if (p > 4) p -= 2; if (p < -4) p += 2; } return { cells, line }; };
    const MO = { 1: motif(), 2: null, 3: motif() }; MO[2] = { cells: [MO[1].cells[0], any(CELL[B])], line: MO[1].line.map((v, i) => i < 3 ? v : v + (R() < 0.5 ? 1 : -1)) };
    let beat = 0, pads = null; const hum = () => (R() - 0.5) * 0.02, T = b => b * spb;

    const bassOf = c => { let b = deg(c); while (b > 52) b -= 12; while (b < 41) b += 12; return b; };
    function chordPad(c, b, len, v) {   // three voices that move as little as possible
      const cls = [deg(c), deg(c + 4), Y.drone ? deg(c) + 12 : deg(c + 2)], all = []; for (const a of [0, 1, 2, 3]) for (const e of [0, 1, 2, 3]) for (const g of [0, 1, 2, 3]) { const n = [cls[0], cls[1], cls[2]].map((q, i) => ((q % 12) + 12) % 12 + 48 + 12 * [a, e, g][i] - 12).sort((x, y) => x - y); if (n[0] < 50 || n[2] > 71 || n[1] - n[0] < 3 || n[2] - n[1] < 3 || n[2] - n[0] > 17) continue; const cost = pads ? n.reduce((s, q, i) => s + Math.abs(q - pads[i]), 0) : Math.abs(n[1] - 60); all.push([cost + R() * 0.5, n]); }
      if (!all.length) return; all.sort((x, y) => x[0] - y[0]); pads = all[0][1]; const kind = Y.drone ? 'warm' : Y.pad; pads.forEach((q, i) => ev.push({ t: T(b) + i * 0.05, i: kind, m: q, v: v * [0.8, 1, 0.9][i], d: T(len), p: [-0.35, 0.35, 0.05][i] }));
    }
    function harpBar(c, b, pat, v, only) {
      const w = bassOf(c), f = deg(c + 4) - deg(c), h = deg(c + 2) - deg(c), N = [w, w + f, w + 12, w + 12 + h, w + 12 + f, w + 24];
      if (only) { ev.push({ t: T(b) + hum(), i: 'harp', m: w, v: v * 0.95, d: T(B) * 0.95, p: -0.2 }); if (R() < 0.55) ev.push({ t: T(b + (B === 3 ? 1 : 2)) + hum(), i: 'harp', m: N[any([1, 2, 3])], v: v * 0.55, d: T(1.4), p: -0.05 }); return; }
      pat.forEach((n, i) => { if (n < 0 || (i && R() < Y.thin)) return; ev.push({ t: T(b + i / 2) + hum(), i: 'harp', m: N[n], v: v * (i ? 0.42 + R() * 0.16 : 0.85), d: Math.min(T(i ? 1.7 : B * 0.8), T(B - i / 2 + 0.25)), p: -0.3 + n * 0.1 }); });
    }
    function voice(who, mo, ch, b, v, close) {
      const rg = RANGE[who], lo = rg[0] - (Y.low ? 5 : 0), hi = rg[1] - (Y.low ? 5 : 0); let base = 0; while (deg(base) < (lo + hi) / 2 - 3) base++; const notes = []; let prev = null;
      for (let q = 0; q < 4; q++) {
        const c = ch[q], start = b + q * B, cell = mo.cells[q % 2]; if (q === 3) { const h = close || Y.drone ? 0 : c; notes.push([start, B * 0.9, lead(prev === null ? base : prev + any([-1, 1]), prev, z => inChord(z, h) && deg(z) <= hi + 2 && deg(z) >= lo - 3)]); break; }
        if (q === 1 && Y.bare && R() < 0.45) continue; const a = snap(base + (q === 2 ? any([1, 2]) : 0), c, 1);
        cell.forEach(([o, d], i) => {
          let x = a + mo.line[(q % 2 ? 4 : 0) + i]; while (deg(x) > hi) x -= 7; while (deg(x) < lo) x += 7; if (prev !== null) while (Math.abs(x - prev) > 4) x += x > prev ? -7 : 7;
          const h = Y.drone ? 0 : c, fits = z => deg(z) <= hi + 2 && deg(z) >= lo - 3; x = lead(x, prev, d >= 1.5 || o === 0 ? z => fits(z) && inChord(z, h) : T(d) > 0.42 ? z => fits(z) && !rubs(z, h) : fits); notes.push([start + o, d, x]); prev = x;
        });
      }
      const arch = i => 0.72 + 0.28 * Math.sin(Math.PI * (i + 0.6) / (notes.length + 0.2));
      if (who !== 'fluit') { notes.forEach(([o, d, x], i) => { const t = T(o) + hum(), nx = notes[i + 1], half = nx && Math.abs(deg(nx[2]) - deg(x)) === 1; ev.push({ t, i: who, m: deg(x), v: v * arch(i), d: half ? T(nx[0] - o) + 0.05 : Math.max(1.1, T(d) * 1.5), p: 0.18 }); if (who === 'harp' && i === notes.length - 1 && R() < 0.6) ev.push({ t: t + 0.03, i: 'harp', m: deg(x) - 12, v: v * 0.4, d: 2, p: 0 }); }); return; }
      let run = []; const blow = () => { if (run.length) ev.push({ t: run[0][0], i: 'fluit', v, p: 0.22, notes: run }); run = []; };
      notes.forEach(([o, d, x], i) => { const t = T(o), l = T(d); if (run.length && t - (run[run.length - 1][0] + run[run.length - 1][1]) > 0.3) blow(); if (l > 0.7 && R() < (Y.drone ? 0.45 : 0.16)) { run.push([t, 0.075, deg(x + 1), 0.7]); run.push([t + 0.075, l - 0.075, deg(x), arch(i)]); } else run.push([t, l, deg(x), arch(i)]); }); blow();
    }

    form.forEach((f, k) => {
      const ch = /3/.test(f) ? alt : chords, soft = 0.62 + 0.38 * Math.sin(Math.PI * (k + 0.5) / form.length), lastOne = k === form.length - 2;
      if (f === '-') { beat += B * 2; return; }
      if (f === 'c') { const w = bassOf(0), N = [w, w + 7, w + 12, w + 12 + sc[2], w + 19, w + 24, w + 24 + sc[1]], n = 5 + ((R() * 3) | 0); for (let i = 0; i < n; i++) ev.push({ t: T(beat) + 0.42 * spb * i * (1 + i * 0.09) + hum(), i: 'harp', m: N[i], v: 0.55 - i * 0.035, d: 4, p: -0.3 + i * 0.1 }); if (!Y.bare || R() < 0.5) chordPad(0, beat, B * 1.6, 0.6); if (R() < 0.55) ev.push({ t: T(beat + B * 1.4), i: 'cel', m: deg(any([14, 16, 18])), v: 0.32, d: 3, p: 0.3 }); beat += B * 2.6; return; }
      for (let q = 0; q < 4; q++) { const c = lastOne && q === 3 ? 0 : Y.drone && q % 2 ? 0 : ch[q], b = beat + q * B; if (/p/.test(f)) { if (!Y.drone) chordPad(c, b, B, 0.75 * soft); else if (q === 0) { ev.push({ t: T(b), i: 'laag', m: root > 50 ? root - 12 : root, v: 0.8 * soft, d: T(B * 4), p: 0 }); ev.push({ t: T(b) + 0.2, i: Y.glas ? 'koor' : 'warm', m: root + 7, v: 0.45 * soft, d: T(B * 4), p: 0.2 }); if (Y.glas) [[any([14, 16]), 0.12, -0.7], [any([18, 21]), 0.45, 0.7]].forEach(([d, a, p]) => ev.push({ t: T(b + a * B * 4), i: 'glas', m: deg(d), v: 0.5 * soft, d: T(B * (1.4 + R())), p })); } } if (/a/.test(f)) harpBar(c, b, k % 2 ? flow : flow2, 0.55 * soft); else if (/b/.test(f)) harpBar(c, b, null, 0.6 * soft, 1); }
      const v = /([LK])(\d)/.exec(f); if (v) voice(v[1] === 'L' ? L : K, MO[v[2]], ch, beat, 0.8 * (0.8 + 0.2 * soft), lastOne);
      beat += B * 4;
    });
    ev.sort((a, b) => a.t - b.t); return { name, mode, root, sc, spb, B, ev, len: T(beat), rest: mix(Y.gap[0], Y.gap[1], R()) * 0.5 };
  }

  /* a dance for a feast, with a flavour for each people: 0 humans 1 elves 2 dwarves 3 orcs 4 gnomes. Two halves, each played twice */
  const DANCE = [{ n: 6, spb: 0.183, mode: ['mix', 'dor', 'ion'], tune: 'luit', low: 0 }, { n: 6, spb: 0.21, mode: ['lyd', 'dor'], tune: 'harp', low: 0 }, { n: 8, spb: 0.265, mode: ['dor', 'mix'], tune: 'luit', low: -5 }, { n: 8, spb: 0.245, mode: ['phr', 'aeo'], tune: 'luit', low: -7 }, { n: 8, spb: 0.205, mode: ['ion', 'mix'], tune: 'luit', low: 5 }];
  const STEP = { 6: [[2, 1, 2, 1], [1, 1, 1, 1, 1, 1], [3, 2, 1], [1, 1, 1, 3], [2, 1, 3], [1, 1, 1, 2, 1]], 8: [[2, 2, 2, 2], [2, 1, 1, 2, 2], [1, 1, 2, 1, 1, 2], [3, 1, 2, 2], [2, 2, 1, 1, 2], [1, 1, 1, 1, 2, 2]] };
  function dancePiece(R, race, last) {
    const any = a => a[(R() * a.length) | 0], D = DANCE[race] || DANCE[0], n = D.n, mode = any(D.mode), sc = SCALE[mode], ev = [], half = n / 2; let root = last ? last.root + any([0, 5, 7, 2]) : 50; while (root > 56) root -= 12; while (root < 45) root += 12;
    const deg = d => root + 12 * Math.floor(d / 7) + sc[((d % 7) + 7) % 7], s = D.spb * (0.97 + R() * 0.06), weak = mode === 'ion' ? 4 : 6, A = any([[0, weak, 0, weak], [0, 3, weak, 0], [0, 0, weak, 0], [0, weak, 3, weak]]), C = any([[3, 0, weak, 0], [weak, 0, 3, 0], [0, 3, 0, 0], [3, weak, 0, 0]]);
    const inC = (d, c) => { const k = (((d - c) % 7) + 7) % 7; return k === 0 || k === 2 || k === 4; }, near = (d, c) => inC(d, c) ? d : inC(d - 1, c) ? d - 1 : d + 1;
    const bar = (c, from, r) => { const o = []; let p = near(from, c), t = 0, dir = any([1, -1]); r.forEach((l, i) => { if (i) { if (R() < 0.3 || p > 13 || p < 7) dir = p > 13 ? -1 : p < 7 ? 1 : -dir; p = lead(p + dir * any([1, 1, 1, 2]), p, z => z > 5 && z < 15 && (!(l > 1 || t % half === 0) || inC(z, c))); } o.push([t, l, p]); t += l; }); return o; };
    const half8 = (ch, hi) => { const r1 = any(STEP[n]), r2 = any(STEP[n]), m1 = bar(ch[0], hi, r1), m2 = bar(ch[1], hi + any([-1, 1, 2]), r2), m3 = m1.map(([t, l, p], i) => [t, l, i && (l > 1 || t % half === 0) ? near(p, ch[2]) : i ? p : near(p, ch[2])]); return [m1, m2, m3, [[0, 1, near(8, 0)], [1, 1, 8], [2, half - 2 || 1, 9], [half, half, 7]].map(q => q[1] ? q : [q[0], 1, q[2]])]; };
    const X = half8(A, any([7, 9, 11])), Y = half8(C, any([11, 12, 13])); let b = 0; const T = k => k * s;
    [[X, A, 0], [X, A, 1], [Y, C, 0], [Y, C, 1]].forEach(([m, ch, again], part) => { for (let q = 0; q < 4; q++) {
      const c = ch[q], z = b + q * n, run = []; for (const [t, l, p] of m[q]) { let mm = SCALEfix(deg(p) + 12 + D.low, root, sc); while (mm > 81) mm -= 12; ev.push({ t: T(z + t), i: D.tune, m: mm, v: 0.72 + (t % half === 0 ? 0.16 : 0), d: T(l) + 0.35, p: -0.15 }); run.push([T(z + t), Math.max(0.09, T(l) * 0.86), mm + (mm < 70 ? 12 : 0), t % half === 0 ? 1 : 0.8]); }
      if ((again || part > 1) && race !== 3) ev.push({ t: run[0][0], i: 'fluit', v: 0.62, p: 0.25, crisp: 1, notes: run });
      let w = deg(c); while (w > 52) w -= 12; while (w < 40) w += 12; const f = deg(c + 4) - deg(c), h = deg(c + 2) - deg(c);
      for (let k = 0; k < 2; k++) { ev.push({ t: T(z + k * half), i: 'luit', m: k ? w + f : w, v: 0.6, d: 0.5, p: 0.1 }); const off = z + k * half + (n === 6 ? 2 : 2); [w + 12, w + 12 + h, w + 12 + f].forEach((mm, i) => ev.push({ t: T(off) + i * 0.013, i: 'luit', m: mm, v: 0.3, d: 0.3, p: 0.15 })); }
      ev.push({ t: T(z), i: 'trom', m: race === 2 || race === 3 ? 0 : 1, v: 0.8, p: 0 }, { t: T(z + half), i: 'tak', m: 0, v: 0.55, p: 0.05 }); if (race === 3 || race === 2) ev.push({ t: T(z + half + (n === 8 ? 1 : 0)), i: 'trom', m: 1, v: 0.6, p: 0 });
      for (let k = 1; k < n; k++) if (k !== half && R() < (n === 6 ? 0.62 : 0.5)) ev.push({ t: T(z + k), i: 'tak', m: 1, v: 0.2 + 0.12 * R(), p: 0.1 }); if (part % 2) for (let k = n === 6 ? 2 : 1; k < n; k += n === 6 ? 3 : 2) ev.push({ t: T(z + k), i: 'rinkel', m: k % 2, v: 0.28, p: 0.35 }); if (part === 3) for (const k of [0, half]) ev.push({ t: T(z + k), i: 'tak', m: 2, v: 0.4, p: -0.3 });
    } b += 4 * n; });
    if (R() < 0.6) ev.push({ t: T(b - half), i: 'hee', m: 0, v: 0.35, p: -0.1 }); ev.sort((a, c) => a.t - c.t); return { name: 'feest', mode, root, sc, spb: s * half, ev, len: T(b), rest: 0 };
  }
  /* keep a shifted tune inside its scale */
  function SCALEfix(m, root, sc) { for (const q of [0, -1, 1]) if (sc.includes((((m + q - root) % 12) + 12) % 12)) return m + q; return m; }

  /* drums of war: a pattern that grows for eight bars, over a dark drone */
  function warPiece(R, last) {
    const any = a => a[(R() * a.length) | 0], ev = [], s = 60 / (84 + R() * 8) / 4, sc = SCALE.phr; let root = last ? last.root : 50; while (root > 49) root -= 12; while (root < 38) root += 12;
    const P = any([['0..0..1.0..01.1.', '0..0..1.0..0.111'], ['0.....0.1..0..1.', '0.....0.1.11..1.'], ['0...1.0.0...1.12', '0...1.0.0.1.1122']]), T = k => k * s;
    ev.push({ t: 0, i: 'laag', m: root, v: 0.9, d: T(16 * 8), p: -0.1 }, { t: 0.4, i: 'laag', m: root + 7, v: 0.55, d: T(16 * 8), p: 0.2 }); if (R() < 0.7) ev.push({ t: T(64), i: 'laag', m: root + 8, v: 0.4, d: T(60), p: 0.1 });
    for (let b = 0; b < 8; b++) { const p = P[b % 4 === 3 ? 1 : 0], g = 0.62 + 0.05 * b; for (let k = 0; k < 16; k++) if (p[k] !== '.') ev.push({ t: T(b * 16 + k) + (R() - 0.5) * 0.012, i: 'trom', m: +p[k], v: g * (k % 8 === 0 ? 1 : 0.62 + R() * 0.14), p: [-0.12, 0.18, 0.4][+p[k]] }); }
    if (R() < 0.6) { const b = any([32, 96]); ev.push({ t: T(b), i: 'hoorn', m: root + 12, v: 0.5, d: 0, p: -0.4 }, { t: T(b + 10), i: 'hoorn', m: root + 12 + any([1, 3, 7]), v: 0.42, d: 0, p: -0.4 }); }
    ev.sort((a, b) => a.t - b.t); return { name: 'strijd', mode: 'phr', root: root + 12, sc, spb: s * 4, ev, len: T(128), rest: 0 };
  }

  /* ================================================================== 2b. the store: a sound is worked out once, when it is first needed */
  const store = { made: new Map(), want: [], busy: null, synths: {}, bytes: 0, ms: 0 };
  const clock = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
  const seedOf = s => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h; };
  const baseRate = ctx => { let r = ctx.sampleRate; while (r > 50000) r /= 2; return r; };
  function recipe(sr, name, v) { const rate = Math.round(sr / (BANK[name].q || 1)), s = store.synths[rate] || (store.synths[rate] = synth(rate)), r = rng(seedOf(name + v)); return { rate, y: s.one[name] ? s.one[name](v, r) : s.note[name] ? s.note[name](v, r) : s.loop[name](r, v) }; }
  function shelve(ctx, key, rate, y) { const L = Array.isArray(y) ? y : [y], b = ctx.createBuffer(L.length, L[0].length, rate); L.forEach((c, i) => b.getChannelData(i).set(c)); store.made.set(key, b); store.bytes += L.length * L[0].length * 4; return b; }
  /* now = work it out on the spot; otherwise it goes on the list and arrives a moment later */
  function take(ctx, name, v, now) {
    const sr = baseRate(ctx), key = sr + '/' + name + '/' + v, b = store.made.get(key); if (b) return b;
    if (now) { const t = clock(), q = recipe(sr, name, v); let y = q.y; if (y.next) { let z = y.next(); while (!z.done) z = y.next(); y = z.value; } store.ms += clock() - t; return shelve(ctx, key, q.rate, y); }
    if (store.busy && store.busy.key === key) return null; const i = store.want.findIndex(w => w[0] === key); if (i >= 0) store.want.splice(i, 1); store.want.unshift([key, sr, name, v]); return null;   // what is asked for now goes first
  }
  /* a few milliseconds of work at a time, so the picture never stutters */
  function work(ctx, ms) {
    const t0 = clock(); do {
      if (!store.busy) { const w = store.want.shift(); if (!w) return false; if (store.made.has(w[0])) continue; const q = recipe(w[1], w[2], w[3]); if (!q.y.next) { shelve(ctx, w[0], q.rate, q.y); continue; } store.busy = { key: w[0], rate: q.rate, g: q.y }; }
      const z = store.busy.g.next(); if (z.done) { shelve(ctx, store.busy.key, store.busy.rate, z.value); store.busy = null; }
    } while (clock() - t0 < ms); store.ms += clock() - t0; return true;
  }
  const FIRST = [['tik', 0], ['dof', 0], ['papier', 0], ['wind', 0], ['harp', 57], ['harp', 61], ['harp', 65], ['harp', 69], ['harp', 53], ['harp', 49], ['harp', 45], ['harp', 73], ['warm', 54], ['warm', 61], ['zee', 0], ['adem', 0], ['cel', 77], ['cel', 82], ['golf', 0], ['blad', 0], ['merel', 0], ['vink', 0], ['tit', 0], ['warm', 68], ['beek', 0], ['golf', 1], ['harp', 77], ['harp', 81], ['cel', 72], ['cel', 87], ['merel', 1], ['merel', 2], ['chiff', 0], ['leeuwerik', 0], ['fluit', 0], ['krekel', 0], ['koor', 57], ['koor', 64], ['koor', 50], ['harp', 41], ['harp', 85], ['trom', 0], ['trom', 1], ['crack', 0], ['donder', 0], ['dreun', 0]];

  /* ================================================================== 2c. the engine */
  /* tool -> sounds that go with it, prepared as soon as the tool is picked up */
  const READY = [[/atoom|nuke|bom/, ['debris', 'zuig', 'beving', 'donder:2', 'donder:0', 'atoom', 'knal', 'valt']], [/laser|straal/, ['knal', 'laser']], [/zink/, ['zinkgat']], [/zwart|black/, ['zwartgat']], [/sprink|locust|plaag/, ['zwerm']], [/zand|sand/, ['zandwind']], [/vries|ijs|freeze/, ['vries']], [/berg|instort|lawine|krater|crumble|meteoor|gat|atoom/, ['helling', 'kolk']], [/vulkaan|beving|meteoor/, ['donder:1', 'donder:2', 'debris', 'beving', 'dreun', 'gier']], [/draak/, ['draak', 'wiek', 'vlam']], [/vloed/, ['splash:2', 'splash:1', 'golf:2', 'beving', 'golf']]];
  const LEVEL = { harp: -12, luit: -13, cel: -19, fluit: -17, warm: -25, koor: -25, laag: -26, glas: -31, trom: -6, tak: -17, rinkel: -24, hoorn: -13, hee: -17 };
  const CAP = 24;
  function engine(ctx, opt = {}) {
    const R = rng(opt.seed || (Math.random() * 2147483647) | 0), any = a => a[(R() * a.length) | 0], between = (a, b) => a + R() * (b - a), sync = !!opt.sync; let made = 0;
    const amp = (v = 1) => { made++; const g = ctx.createGain(); g.gain.value = v; return g; }, low = (f, q = -3) => { made++; const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; return b; };
    const to = (param, v, tc, at) => param.setTargetAtTime(v, at === undefined ? ctx.currentTime : at, Math.max(0.004, tc));

    /* ---- the desk: buses, a room, a limiter ---- */
    const master = amp(opt.volume === undefined ? 2.1 : opt.volume), comp = ctx.createDynamicsCompressor(), pre = amp(0.5 * 0.77), soft = ctx.createWaveShaper();
    comp.threshold.value = -9; comp.knee.value = 8; comp.ratio.value = 12; comp.attack.value = 0.003; comp.release.value = 0.2;
    { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.66 ? a : 0.66 + 0.28 * Math.tanh((a - 0.66) / 0.28)); } soft.curve = c; }
    master.connect(comp); comp.connect(pre); pre.connect(soft); soft.connect(ctx.destination);
    const sw = { snd: amp(0), sndW: amp(0), mus: amp(0), musW: amp(0) }, air = amp(1), airW = amp(1), hall = ctx.createConvolver(), hallOut = amp(0.62);
    const build = () => { const y = synth(ctx.sampleRate).room(rng(5)), b = ctx.createBuffer(2, y[0].length, ctx.sampleRate); b.getChannelData(0).set(y[0]); b.getChannelData(1).set(y[1]); hall.buffer = b; }; if (opt.lazy) setTimeout(() => { try { build(); } catch (e) { /* then without a room */ } }, 120); else build();
    air.connect(sw.snd); airW.connect(sw.sndW); sw.snd.connect(master); sw.mus.connect(master); sw.sndW.connect(hall); sw.musW.connect(hall); hall.connect(hallOut); hallOut.connect(master);
    const bus = (dry, wet, m) => { const g = amp(1), d = amp(dry); g.connect(d); d.connect(m === 1 ? sw.mus : m ? air : sw.snd); if (wet) { const w = amp(wet); g.connect(w); w.connect(m === 1 ? sw.musW : m ? airW : sw.sndW); } return g; };
    /* still = wind and water, amb = other loops, near/far = life around you (silent when paused), hit/off = events near and far, ui, calm/beat = music */
    const B = { still: bus(1, 0, 2), amb: bus(1, 0, 2), near: bus(1, 0.12, 2), far: bus(0.75, 0.42, 2), hit: bus(1, 0.16), off: bus(0.8, 0.45), ui: bus(1, 0.05), calm: bus(0.86, 0.34, 1), beat: bus(0.95, 0.15, 1), fest: bus(0.8, 0.2) };
    const hush = low(16000); B.amb.disconnect(); { const d = amp(1); B.amb.connect(hush); hush.connect(d); d.connect(air); }

    /* ---- voices: never more than CAP, the least important one makes room ---- */
    let V = [], gone = [], beds = {};
    const drop = v => { for (const n of v.nodes) try { n.disconnect(); } catch (e) { /* already gone */ } };
    function end(v, tc = 0.012) { const t = ctx.currentTime; try { v.g.gain.cancelScheduledValues(t); to(v.g.gain, 0, tc, t); for (const s of v.src) s.stop(t + tc * 7); } catch (e) { /* not started yet */ } v.end = t + tc * 7 + 0.05; v.pri = -1; }
    function room(pri) {
      const t = ctx.currentTime; let n = 0, f = 0, w = null, ws = 1e9; for (const k in beds) n++; for (const v of V) if (v.pri < 0) { if (v.end > t) f++; } else if (v.end > t) { n++; const s = v.pri * 10 + v.lev * 20 * clip((v.end - t) / 2, 0, 1); if (s < ws) { ws = s; w = v; } }
      if (n + f > CAP + 6) return false; if (n < CAP) return true; if (!w || w.pri > pri) return false; end(w); return true;
    }
    function keep(src, g, nodes, at, till, pri, lev, bus) { const v = { src, g, nodes, at, end: till, pri, lev, bus }; V.push(v); return v; }
    function place(out, nodes, o) { let q = out; if (o.lp && o.lp < 15000) { const f = low(o.lp); q.connect(f); q = f; nodes.push(f); } if (o.pan && Math.abs(o.pan) > 0.04 && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); made++; p.pan.value = clip(o.pan, -1, 1); q.connect(p); q = p; nodes.push(p); if (o.glide) p.pan.linearRampToValueAtTime(clip(o.glide, -1, 1), (o.at || ctx.currentTime) + (o.len || 2)); } q.connect(B[o.bus] || o.bus || B.near); }
    /* one sound. o: at, db, pan, rate, bus, lp, pri, cut (seconds until damped), now */
    function play(name, v, o = {}) {
      const lev = dB(o.db || 0); if (lev < 0.0016) return null; const b = take(ctx, name, v, sync || o.now); if (!b) return null; const pri = o.pri === undefined ? 3 : o.pri; if (!room(pri)) return null;
      const t = ctx.currentTime, at = Math.max(t, o.at || t), rate = o.rate || 1, len = b.duration / rate, s = ctx.createBufferSource(), g = amp(lev), nodes = [s, g]; made++;
      s.buffer = b; s.playbackRate.value = rate; s.connect(g); place(g, nodes, o); s.start(at); let till = at + len;
      if (o.cut && o.cut < len - 0.1) { g.gain.setValueAtTime(lev, at); to(g.gain, 0, 0.12, at + o.cut); till = Math.min(till, at + o.cut + 0.85); s.stop(till); }
      return keep([s], g, nodes, at, till + 0.05, pri, lev, o.bus);
    }
    /* a loop that swells and fades: pads, rumbles. o: at, db, att, hold, rel, rate, pan, bus */
    function wash(name, v, o = {}) {
      const b = take(ctx, name, v, sync || o.now); if (!b) return null; const pri = o.pri === undefined ? 6 : o.pri; if (!room(pri)) return null;
      const at = Math.max(ctx.currentTime, o.at || 0), lev = dB(o.db || 0), s = ctx.createBufferSource(), g = amp(0), nodes = [s, g], till = at + o.hold + o.rel * 6; made++;
      s.buffer = b; s.loop = true; s.playbackRate.value = o.rate || 1; s.connect(g); place(g, nodes, o); g.gain.setValueAtTime(0, at); to(g.gain, lev, o.att, at); to(g.gain, 0, o.rel, at + o.hold); s.start(at, R() * b.duration); s.stop(till); return keep([s], g, nodes, at, till + 0.05, pri, lev);
    }
    /* a flute plays a whole phrase in one breath: gliding pitch, late vibrato, a little air */
    let fluteWave = null;
    function flute(off, e, db, o = {}) {
      const air = take(ctx, 'adem', 0, sync); if (!air || !room(6)) return null; if (!fluteWave) fluteWave = ctx.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, 0.34, 0.17, 0.055, 0.03, 0.012, 0.006]));
      const N = e.notes, t0 = Math.max(ctx.currentTime + 0.02, off + N[0][0]), last = N[N.length - 1], till = off + last[0] + last[1] + 0.6, s = ctx.createOscillator(), vib = ctx.createOscillator(), dep = amp(0), n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = amp(0.16), g = amp(0), f = low(2600), lev = dB(db) * 0.135, nodes = [s, vib, dep, n, bp, ng, g, f]; made += 4; if (till < t0 + 0.2) return null;
      s.setPeriodicWave(fluteWave); vib.frequency.value = 4.7 + R() * 0.5; vib.connect(dep); dep.connect(s.detune); n.buffer = air; n.loop = true; bp.type = 'bandpass'; bp.Q.value = 2.2; s.connect(g); n.connect(bp); bp.connect(ng); ng.connect(g); g.connect(f); place(f, nodes, o);
      s.frequency.setValueAtTime(hz(N[0][2]) * 0.985, t0); bp.frequency.setValueAtTime(hz(N[0][2]) * 2, t0); g.gain.setValueAtTime(0, t0); dep.gain.setValueAtTime(0, t0); const crisp = e.crisp;
      N.forEach(([a, d, m, v], i) => {
        const t = Math.max(t0, off + a), w = lev * v, nx = N[i + 1], h = hz(m); to(s.frequency, h, i ? 0.013 : 0.03, t); to(bp.frequency, h * 2, 0.02, t); to(g.gain, w, crisp ? 0.014 : i && N[i - 1][1] < 0.1 ? 0.02 : 0.055, t); to(dep.gain, 0, 0.04, t);
        if (d > 0.75) { to(dep.gain, 8, 0.3, t + 0.32); to(g.gain, w * 1.12, 0.5, t + 0.3); to(g.gain, w * 0.72, 0.5, t + d * 0.72); } if (nx) { if (d > 0.1) to(g.gain, w * (crisp ? 0.1 : 0.42), crisp ? 0.012 : 0.022, t + d - (crisp ? 0.012 : 0.05)); } else to(g.gain, 0, crisp ? 0.03 : 0.1, t + d);
      });
      for (const q of [s, vib, n]) { q.start(t0); q.stop(till); } return keep([s, vib, n], g, nodes, t0, till + 0.05, 6, lev);
    }
    /* a bed is a loop that lasts as long as it is wanted; without a listener it is stopped and costs nothing */
    function bed(name, lev, tc = 0.7, o = {}) {
      let b = beds[name]; const t = ctx.currentTime; if (!(lev > 0.0011)) lev = 0;
      if (!b) { if (!lev) return; const w = take(ctx, name, 0, sync || o.now); if (!w) return; const s = ctx.createBufferSource(), g = amp(0); made++; s.buffer = w; s.loop = true; s.connect(g); g.connect(B[o.bus || 'amb']); g.gain.setValueAtTime(0, t); s.start(t, R() * w.duration); b = beds[name] = { s, g, v: 0, t, r: 1 }; }
      if (o.rate && Math.abs(o.rate - b.r) > 0.02) { to(b.s.playbackRate, o.rate, 1.2, t); b.r = o.rate; }
      if (lev !== b.v && (lev === 0 || Math.abs(lev - b.v) > b.v * 0.05 + 0.0005)) { to(b.g.gain, lev, lev ? tc : Math.min(tc, 0.5), t); b.v = lev; b.t = t; } else if (!lev && t - b.t > Math.min(tc, 0.5) * 7 + 0.2) { try { b.s.stop(); } catch (e) { /* fine */ } drop({ nodes: [b.s, b.g] }); delete beds[name]; }
    }

    /* ---- what is around: shares of land and water, asked of the ground itself when there is one ---- */
    const see = { t: -9, k: '' };
    function survey(I, near, t) {
      if (t - see.t < 0.45 && see.t >= 0) return see; see.t = t; const g = typeof G !== 'undefined' && G && G.terr ? G : null, o = { sea: 0, stroom: 0, meer: 0, land: 0, grass: 0, wood: 0, jungle: 0, heat: 0, marsh: 0, ice: 0, high: 0, lava: 0, volc: 0, twist: 0, dark: 0, mob: 0, vast: 0 }, F0 = +I.frost || 0; let n = 0; o.loc = o.wit = undefined;
      if (g && I.x !== undefined && I.sea === undefined) {
        const W = typeof innerWidth !== 'undefined' && innerWidth ? innerWidth : 390, H = typeof innerHeight !== 'undefined' && innerHeight ? innerHeight : 800, w = W / I.zoom / 2, h = H / I.zoom / 2, lw = typeof localWinter === 'function' ? localWinter : null, ck = typeof coldAt === 'function' ? coldAt : null, ice = typeof iceAt === 'function' ? iceAt : null; let loc = 0, wit = 0, dryN = 0;   // the winter on this very spot, snow on the ground, water that is frozen: the same sums that draw it
        for (let b = -8; b <= 8; b++) for (let a = -5; a <= 5; a++) { const x = Math.round(I.x + a / 5 * w), y = Math.round(I.y + b / 8 * h); if (x < 0 || y < 0 || x >= g.W || y >= g.H) continue; const i = y * g.W + x, k = g.terr[i], f = lw ? lw(i, F0) : F0; n++; loc += f; if (k <= 4 && ice && ice(i)) { o.vast++; wit++; dryN++; } else if (k <= 2) o.sea++; else if (k === 3) o.stroom++; else if (k === 4) o.meer++; else { o.land++; dryN++; if (ck) wit += clip(ck(i, f) / 0.13, 0, 1); if (k === 6 || k === 7) o.grass++; else if (k === 8) o.wood++; else if (k === 9) { o.wood++; o.jungle++; } else if (k === 10 || k === 11) o.heat++; else if (k === 12) o.marsh++; else if (k === 13 || k === 14) o.ice++; else if (k >= 15 && k <= 17) o.high++; else if (k === 18) o.lava++; } }
        for (const k in o) o[k] /= n || 1; o.loc = n ? loc / n : F0; o.wit = ck ? (dryN ? wit / dryN : 0) : undefined;
      } else { const w = +I.water || 0; o.sea = I.sea !== undefined ? +I.sea : w > 0.2 || near < 0.45 ? w : 0; o.stroom = I.river !== undefined ? +I.river : w - o.sea; o.meer = +I.lake || 0; o.land = 1 - Math.min(1, w); o.wood = +I.forest || 0; o.jungle = +I.jungle || 0; o.heat = +I.desert || 0; o.ice = +I.snowland || 0; o.high = +I.hills || 0; o.marsh = +I.swamp || 0; o.lava = +I.lava || 0; o.grass = I.grass !== undefined ? +I.grass : clip(o.land - o.wood - o.heat - o.ice - o.high, 0, 1); const hard = ease(0.92, 1.08, F0); o.vast = hard * (o.sea + o.stroom + o.meer); o.sea *= 1 - hard; o.stroom *= 1 - hard; o.meer *= 1 - hard; }
      o.wood = Math.max(o.wood, +I.forest || 0); o.heat = Math.max(o.heat, +I.desert || 0); o.ice = Math.max(o.ice, +I.snowland || 0); o.high = Math.max(o.high, +I.hills || 0); o.volc = +I.volcano || 0; o.twist = +I.twister || 0; o.dark = I.eclipse ? 1 : 0; o.mob = +I.mob || 0;
      try {   // the game itself knows best; in the tests these names do not exist
        const w = typeof S !== 'undefined' ? S : null; if (w && I.x !== undefined) { const R1 = Math.max(6, 420 / I.zoom), close = L => { let b = 0; for (const v of L || []) if (v.t > 0) b = Math.max(b, clip(1.45 - Math.hypot(v.x - I.x, v.y - I.y) / R1, 0, 1)); return b; }; o.volc = close(w.volcs); o.twist = close(w.twisters); o.dark = w.eclipse > w.time ? 1 : 0; }
        if (typeof SHOW !== 'undefined' && SHOW.acts) o.mob = SHOW.acts[34] || 0;
      } catch (e) { /* then without */ }
      return Object.assign(see, o);
    }

    /* ---- the cast: every bird, woodcutter and frog you hear has its own place, pace and variants ---- */
    const cast = {}; let quiet = 0;
    function crew(role, n, t, make) { const a = cast[role] || (cast[role] = []); n = Math.max(0, Math.round(n)); while (a.length > n) a.pop(); while (a.length < n) { const q = Object.assign({ pan: between(-0.85, 0.85), far: R(), pace: between(0.88, 1.14), left: 0, v: -1, next: t + 0.05 + R() * 0.9 }, make ? make() : null); a.push(q); } return a; }
    function run(role, t, fn) { const L = cast[role]; if (L) for (const a of L) for (let k = 0; k < 3 && a.next < t + 0.3; k++) { const at = Math.max(a.next, t + 0.01); a.next = at + Math.max(0.05, fn(a, at)); } }
    const vary = (name, a) => { const n = BANK[name].n || 1; if (n < 2) return 0; let v = (R() * n) | 0; if (v === a.v) v = (v + 1) % n; a.v = v; return v; };
    /* from an actor in the world: further away is softer, duller and more in the room */
    function from(name, a, at, db, W, o = {}) { const d = clip((1 - W.near) * 0.75 + a.far * 0.35, 0, 1), snowed = W.mute > 0.12 && !o.clear ? 15000 * Math.pow(o.inside ? 0.09 : 0.24, W.mute) : 15000; return play(name, o.v === undefined ? vary(name, a) : o.v, { at, db: db - 15 * d - (o.clear ? 0 : 3.5 * W.mute) + (o.even ? 0 : between(-1.5, 1)), pan: a.pan * (0.35 + 0.65 * W.near), rate: (o.rate || 1) * between(0.985, 1.015), lp: Math.min(d > 0.3 ? 15000 * Math.pow(0.16, d) : 15000, snowed), bus: d > 0.5 || o.far ? 'far' : 'near', pri: o.pri === undefined ? 3 : o.pri, cut: o.cut }); }

    /* who sings, with what pause, how loud, and when: w(c) with c = {wood, grass, village, jungle, high, day, dawn, dusk, night, s = season} */
    const BIRDS = [
      { n: 'merel', gap: [2.6, 6], db: -15, w: c => (c.wood * 0.9 + c.village * 0.5 + c.grass * 0.15) * [1.3, 0.7, 0.12, 0.02][c.s] * (c.day * 0.35 + c.dawn * 1.5 + c.dusk * 1.9) }, { n: 'vink', gap: [5, 10], db: -17, w: c => c.wood * [1, 0.45, 0.05, 0][c.s] * c.day },
      { n: 'tit', gap: [2.4, 5.5], db: -18, w: c => (c.wood * 0.8 + c.village * 0.35) * [1, 0.35, 0.3, 0.4][c.s] * c.day }, { n: 'chiff', gap: [1.5, 5], db: -19, w: c => c.wood * [0.9, 0.5, 0.06, 0][c.s] * c.day },
      { n: 'robin', gap: [3.5, 8], db: -18, w: c => (c.wood * 0.7 + c.grass * 0.1 + 0.05) * [0.5, 0.2, 1, 0.9][c.s] * (c.day * 0.6 + c.dawn + c.dusk) }, { n: 'mus', gap: [0.7, 3.5], db: -19, w: c => (c.village * 1.4 + c.grass * 0.1) * [1, 1, 0.8, 0.6][c.s] * c.day },
      { n: 'duif', gap: [2.4, 3.2], rep: [2, 4], rest: [9, 18], db: -14, w: c => c.wood * [0.5, 1, 0.45, 0.05][c.s] * c.day }, { n: 'koekoek', gap: [1.3, 1.45], rep: [4, 9], rest: [14, 26], db: -15, solo: 1, w: c => c.wood * [0.75, 0.2, 0, 0][c.s] * (c.day + c.dawn) },
      { n: 'specht', gap: [6, 13], db: -17, solo: 1, w: c => c.wood * [0.55, 0.15, 0.15, 0.25][c.s] * c.day }, { n: 'leeuwerik', gap: [0.6, 2.6], db: -20, solo: 1, w: c => c.grass * (1 - c.wood) * [1.5, 1.0, 0, 0][c.s] * c.day },
      { n: 'nachtegaal', gap: [1.6, 4], db: -15, solo: 1, w: c => (c.wood + c.grass * 0.15) * [1.8, 0.25, 0, 0][c.s] * c.night }, { n: 'kraai', gap: [6, 15], db: -18, w: c => (0.1 + c.grass * 0.3 + c.village * 0.2 + c.ice * 0.2) * [0.04, 0.03, 0.35, 0.5][c.s] * c.day }, { n: 'tropisch', gap: [3, 9], db: -16, w: c => c.jungle * 3 * (0.3 + c.day) },
    ];
    function newBird(c, t) { let s = 0; const W = BIRDS.map(b => { const w = b.solo && cast.vogel && cast.vogel.some(a => a.b === b) ? 0 : b.w(c); s += w; return w; }); if (s < 0.02) return null; let r = R() * s; for (let i = 0; i < W.length; i++) if ((r -= W[i]) <= 0) return { b: BIRDS[i], till: t + between(14, 38), left: 0 }; return null; }
    const DIRECT = { chop: 1, mine: 1, build: 1, smith: 1, farm: 1, sail: 1 };
    const DO = {   // each returns the seconds until the next sound of the same person or animal
      vogel: (a, at, W) => { const b = a.b, d = from(b.n, a, at, b.db, W); if (b.rep) { if (!a.left) a.left = Math.round(between(b.rep[0], b.rep[1])); a.left--; if (!a.left) return between(b.rest[0], b.rest[1]); return between(b.gap[0], b.gap[1]); } return (d ? 1.2 : 0.4) + between(b.gap[0], b.gap[1]); },
      chop: (a, at, W) => { from('chop', a, at, -11, W); return 1.24 * a.pace * between(0.95, 1.06) * W.slow; },
      mine: (a, at, W) => { from('pick', a, at, -16, W); return 1.08 * a.pace * between(0.92, 1.08) * W.slow; },
      build: (a, at, W) => { if (a.left <= 0) { a.saw = R() < 0.25; a.left = a.saw ? 3 + ((R() * 3) | 0) : 2 + ((R() * 4) | 0); } a.left--; if (a.saw) { from('saw', a, at, -20, W); return a.left ? 0.86 : between(2, 4) * W.slow; } from('hammer', a, at, -15.5, W); return a.left ? 0.27 * a.pace : between(0.9, 2.4) * W.slow; },
      smith: (a, at, W) => { if (a.left <= 0) a.left = 3; a.left--; from('anvil', a, at, a.left === 2 ? -16 : -20, W, { v: a.left === 2 ? (R() < 0.5 ? 0 : 1) : 2, inside: 1 }); return a.left ? 0.33 * a.pace : between(0.7, 1.3) * W.slow; },
      farm: (a, at, W) => { from(R() < 0.7 ? 'hoe' : 'scythe', a, at, -19, W); return between(1.3, 2.4) * W.slow; },
      sail: (a, at, W) => { from(R() < 0.6 ? 'creak' : 'drip', a, at, -22, W, { rate: 0.8 }); return between(2.2, 6) * W.slow; },
      mob: (a, at, W) => { from('hee', a, at, -17, W, { rate: a.pace * between(0.9, 1.1) }); return between(0.8, 2.4) * W.slow; },
      kind: (a, at, W) => { from(R() < 0.72 ? 'lach' : 'joep', a, at, -21, W); return between(2.2, 7) * W.slow; },
      zwaard: (a, at, W) => { from(R() < 0.62 ? 'clash' : R() < 0.5 ? 'thunk' : 'hah', a, at, -17, W, { pri: 4 }); return between(0.3, 1.1) * W.slow; },
      draak: (a, at, W) => { if (a.left <= 0) { a.left = 7 + ((R() * 6) | 0); from('draak', a, at, 0, W, { pri: 6 }); return 2.2; } a.left--; from('wiek', a, at, -9, W); return 0.82; },
      uil: (a, at, W) => { from('uil', a, at, -16, W, { v: R() < 0.62 ? 0 : 1, far: 1 }); return between(8, 21); }, kikker: (a, at, W) => { if (a.left <= 0) a.left = 2 + ((R() * 7) | 0); a.left--; from('kikker', a, at, -21, W, { v: a.far > 0.5 ? 1 : 0, rate: a.pace }); return a.left ? between(0.5, 1.1) : between(3, 10); },
      meeuw: (a, at, W) => { from('meeuw', a, at, -17, W); a.pan = clip(a.pan + between(-0.4, 0.4), -0.9, 0.9); return between(5, 14); },
      donder: (a, at, W) => { a.pan = between(-0.6, 0.6); play('donder', vary('donder', a), { at, db: between(-13, -5), pan: a.pan, rate: between(0.82, 1.1), bus: 'off', pri: 6 }); quiet = Math.max(quiet, at + 2); return between(6, 18); },
      /* one foot after the other; the one you follow walks in the middle */
      stap: (a, at, W) => { a.left ^= 1; from('sneeuwstap', a, at, a.me ? -20 : -26, W, { clear: 1, even: 1, rate: a.pace * (a.left ? 1.03 : 0.97), pri: 2 }); return 0.53 * a.pace * (W.sp < 0.8 ? 1.6 : W.sp > 1.5 ? 0.7 : 1) * between(0.96, 1.05); },
      wak: (a, at, W) => { if (a.left <= 0) a.left = 4 + ((R() * 3) | 0); a.left--; if (a.left) { from('ijshak', a, at, -17, W, { clear: 1, rate: a.pace }); return 0.44 * a.pace * between(0.92, 1.12) * W.slow; } from('splash', a, at + 0.2, -22, W, { clear: 1, rate: 1.25, cut: 0.45 }); return between(7, 16) * W.slow; },
      vonk: (a, at, W) => { a.pan = between(-0.7, 0.7); from('snap', a, at, between(-25, -16), W); return between(0.12, 0.9); },
    };

    /* ---- animals: one director decides who calls. Never more than one animal and one that answers.
       s = recipe, v = which variants, rate = pitch, rest = seconds before the same kind may call again, by day / in the dark (0 = then silent), answer = chance that another one replies,
       eager = how often it is chosen, close = only when you are close by, morning / dusk / season = only then ---- */
    const CALLS = {
      schaap: { s: 'schaap', v: [0, 1, 2], lam: 3, db: -15, rest: 6, day: 1, dark: 0.1, answer: 0.5 }, geit: { s: 'schaap', v: [2], lam: 3, rate: 1.2, db: -16, rest: 8, day: 1, dark: 0.05, answer: 0.4 }, koe: { s: 'koe', v: [0, 1], db: -14, rest: 11, day: 1, dark: 0.12, answer: 0.3 },
      varken: { s: 'zwijn', rate: 1.25, db: -17, rest: 7, day: 1, dark: 0, answer: 0.3, close: 0.55 }, zwijn: { s: 'zwijn', db: -16, rest: 10, day: 0.5, dark: 0.8, answer: 0.25 }, kip: { s: 'kip', db: -19, rest: 6, day: 1, dark: 0, answer: 0.3, close: 0.55 }, hond: { s: 'hond', db: -17, rest: 14, day: 0.7, dark: 0.45, answer: 0.25 },
      paard: { s: 'paard', v: [0, 1, 1], db: -16, rest: 14, day: 0.8, dark: 0.08, answer: 0.3 }, hert: { s: 'hert', db: -15, rest: 24, day: 0.12, dark: 0.1, dusk: 1, season: 2, answer: 0.35, far: 1 }, rendier: { s: 'rendier', db: -17, rest: 10, day: 0.8, dark: 0.3, answer: 0.45 }, zebra: { s: 'zebra', db: -17, rest: 13, day: 0.9, dark: 0.1, answer: 0.35 },
      olifant: { s: 'olifant', db: -11, rest: 26, day: 0.7, dark: 0.15, answer: 0.25 }, mammoet: { s: 'olifant', rate: 0.72, db: -11, rest: 26, day: 0.7, dark: 0.3, answer: 0.3 }, kameel: { s: 'koe', v: [1], rate: 0.78, db: -16, rest: 20, day: 0.6, dark: 0.05, answer: 0.1 },
      leeuw: { s: 'leeuw', v: [0], db: -9, rest: 75, day: 0.12, dark: 0.7, dusk: 1, answer: 0.2 }, tijger: { s: 'leeuw', v: [1], db: -11, rest: 60, day: 0.25, dark: 0.7, answer: 0 }, beer: { s: 'beer', db: -13, rest: 26, day: 0.6, dark: 0.3, answer: 0 }, ijsbeer: { s: 'beer', rate: 0.82, db: -12, rest: 28, day: 0.6, dark: 0.4, answer: 0 },
      vorstgeest: { s: 'walvis', v: [0, 1, 1], rate: 1.7, db: -17, rest: 11, day: 0.5, dark: 1.6, answer: 0.6, far: 1, high: 1 },          /* a cold wailing in the Long Night */
      wolf: { s: 'wolf', db: -14, rest: 30, day: 0, dark: 1.4, answer: 0.8, far: 1 }, vos: { s: 'vos', db: -18, rest: 22, day: 0, dark: 0.7, dusk: 0.8, answer: 0.15, far: 1 }, poolvos: { s: 'vos', rate: 1.2, db: -19, rest: 24, day: 0.2, dark: 0.6, answer: 0.1, far: 1 }, uil: { s: 'uil', v: [0, 0, 1], db: -15, rest: 12, day: 0, dark: 1.2, answer: 0.3, far: 1 }, sneeuwuil: { s: 'uil', v: [1], rate: 0.62, db: -15, rest: 14, day: 0, dark: 1, answer: 0.15, far: 1 },
      kraai: { s: 'kraai', db: -17, rest: 9, day: 1, dark: 0, answer: 0.4 }, meeuw: { s: 'meeuw', db: -17, rest: 5, day: 1.2, dark: 0, answer: 0.5 }, arend: { s: 'arend', db: -18, rest: 18, day: 0.8, dark: 0, answer: 0.1 }, gier: { s: 'papegaai', v: [1], rate: 0.5, db: -20, rest: 24, day: 0.4, dark: 0, answer: 0.2 }, papegaai: { s: 'papegaai', db: -18, rest: 7, day: 1, dark: 0, answer: 0.5 }, reiger: { s: 'kraai', v: [0], rate: 0.74, db: -18, rest: 22, day: 0.5, dark: 0, answer: 0, cut: 0.4 },
      ooievaar: { s: 'ooievaar', db: -17, rest: 16, day: 1, dark: 0, answer: 0.3 }, zwaluw: { s: 'leeuwerik', rate: 1.16, db: -23, rest: 6, day: 0.8, dark: 0, answer: 0.3, cut: 0.7 }, eend: { s: 'eend', db: -16, rest: 7, day: 1, dark: 0.12, answer: 0.4 }, zwaan: { s: 'gans', v: [1], rate: 0.82, db: -18, rest: 15, day: 0.7, dark: 0.05, answer: 0.6 },
      aap: { s: 'aap', v: [0, 1, 1], db: -16, rest: 9, day: 1, dark: 0, answer: 0.6 }, zeehond: { s: 'zeehond', db: -16, rest: 8, day: 1, dark: 0.25, answer: 0.5 }, walvis: { s: 'walvis', v: [0, 1, 1], db: -13, rest: 17, day: 1, dark: 0.8, answer: 0.15, high: 1 }, slang: { s: 'slang', db: -21, rest: 16, day: 0.6, dark: 0.3, answer: 0, close: 0.75 }, bever: { s: 'splash', v: [1, 2], rate: 0.85, db: -18, rest: 22, day: 0.3, dark: 0.7, answer: 0, close: 0.5 },
    };
    const last = {}, noTurn = {}; let dom = null;
    /* pick a real animal of this kind on the screen: where does the call come from, and is it a young one? */
    function spot(kind, I) {
      try {
        const L = typeof S !== 'undefined' && S && S.animals, w = (typeof innerWidth !== 'undefined' && innerWidth || 390) / I.zoom / 2, h = (typeof innerHeight !== 'undefined' && innerHeight || 800) / I.zoom / 2; let n = 0, b = null; if (!L || I.x === undefined) return null;
        for (const a of L) if (a.k === kind && a.act !== 2 && Math.abs(a.x - I.x) < w && Math.abs(a.y - I.y) < h && R() * ++n < 1) b = a; if (!b) return null; const yr = typeof YEAR !== 'undefined' ? YEAR : 288, sp = typeof SPEC !== 'undefined' && SPEC[kind];
        return { pan: clip((b.x - I.x) / w, -1, 1) * 0.85, far: clip(Math.hypot((b.x - I.x) / w, (b.y - I.y) / h) * 0.8, 0, 1), lam: sp && (S.time - b.born) / yr < sp.adult * 0.6 };
      } catch (e) { return null; }
    }
    function call(kind, at, W, who, softer) { const c = CALLS[kind], young = who.lam, v = young && c.lam !== undefined ? c.lam : c.v ? any(c.v) : undefined, r = (c.rate || 1) * between(0.95, 1.06) * (young && c.lam === undefined ? 1.28 : 1); return from(c.s, { pan: who.pan, far: who.far, v: -1 }, at, c.db - softer, W, { v, rate: r, far: c.far, pri: 4, cut: c.cut }); }
    function animals(t, An, W, I, few) {
      if (t < (T.beast || 0)) return; let sum = 0; const list = [];
      for (const k in An) {
        const c = CALLS[k]; if (!c || !An[k] || t - (last[k] || -99) < c.rest * (0.75 + 0.5 * (noTurn[k] || 0.5)) || W.near < (c.high ? 0.3 : c.close || 0.42) || (c.season !== undefined && c.season !== W.s)) continue;
        const w = (c.day * W.day + c.dark * W.night * (W.night > 0.55 ? 1 : 0) + (c.dusk || 0) * (W.dusk + W.dawn)) * Math.sqrt(Math.min(9, An[k])); if (w > 0.03) { list.push([k, w]); sum += w; }
      }
      if (!list.length) { T.beast = t + 0.8; return; } let r = R() * sum, k = list[0][0]; for (const [q, w] of list) if ((r -= w) <= 0) { k = q; break; }
      const c = CALLS[k], who = spot(k, I) || (typeof S !== 'undefined' && S && S.animals ? null : { pan: between(-0.8, 0.8), far: R() }); last[k] = t; noTurn[k] = R(); if (!who) { T.beast = t + 0.5; return; } if (!call(k, t + 0.05, W, who, 0)) { T.beast = t + 0.7; last[k] = t - c.rest * 0.8; return; }
      if (An[k] > 1 && R() < c.answer) { const o = spot(k, I) || { pan: -who.pan, far: clip(who.far + 0.3, 0, 1) }; call(k, t + between(1, 2.1), W, o, 3 + 3 * R()); }
      T.beast = t + between(4, 11) * clip(sum > 2 ? 0.8 : 1.15, 0.8, 1.15) / clip(few * 1.05, 0.12, 1);
    }

    /* ---- the music player ---- */
    const M = { st: 'rust', till: ctx.currentTime + (opt.wait === undefined ? 1.6 : opt.wait), piece: null, i: 0, t0: 0, last: null, root: 50, sc: SCALE.lyd, war: -99, feast: -99, sad: -999, want: 'kalm', on: false, n: 0 };
    const tone = d => M.root + 12 * Math.floor(d / 7) + M.sc[((d % 7) + 7) % 7];    // step d of the scale that is sounding now: signals always fit the music
    const nearest = (name, m) => { const L = BANK[name].m; let b = L[0]; for (const q of L) if (Math.abs(q - m) < Math.abs(b - m)) b = q; return b; };
    function pluck(name, m, o) { const b = nearest(name, m); return play(name, b, Object.assign({ pri: 5, bus: 'calm' }, o, { rate: Math.pow(2, (m - b) / 12), db: (o.db || 0) + LEVEL[name] })); }
    function sing(e, at, where, boost) {
      const db = 20 * Math.log10(Math.max(0.001, e.v)) + boost;
      if (e.i === 'harp' || e.i === 'luit' || e.i === 'cel') pluck(e.i, e.m, { at, db, pan: e.p, bus: where, cut: e.d });
      else if (e.i === 'fluit') flute(at - e.t, e, db + LEVEL.fluit, { pan: e.p, bus: where });
      else if (e.i === 'warm' || e.i === 'koor' || e.i === 'laag' || e.i === 'glas') { const b = nearest(e.i, e.m), long = e.d > 9 || e.i === 'glas'; wash(e.i, b, { at, rate: Math.pow(2, (e.m - b) / 12), db: db + LEVEL[e.i], pan: e.p, bus: where, att: long ? 2 : clip(e.d * 0.24, 0.5, 1.2), hold: e.d, rel: long ? 2 : 1.05, pri: 6 }); }
      else if (e.i === 'hoorn') play('hoorn', 0, { at, rate: Math.pow(2, (e.m - 50) / 12), db: db + LEVEL.hoorn, pan: e.p, bus: where, lp: 1400, pri: 6 });
      else play(e.i, e.m, { at, db: db + LEVEL[e.i], pan: e.p, bus: where, pri: 5 });
    }
    function begin(P, t) { M.piece = P; M.i = 0; M.t0 = t; M.root = P.root; M.sc = P.sc; if (P.name !== 'strijd') M.last = P; M.n++; }
    function musicTick(t, m) {
      if (!m.live) { if (!M.froze) M.froze = t; return; } if (M.froze) { const d = t - M.froze; M.t0 += d; M.till += d; M.froze = 0; }
      if (t < (M.mute || 0)) return; if (m.war) M.war = t; if (m.feast) M.feast = t; const want = t - M.war < 4.5 ? 'strijd' : t - M.feast < 1.8 ? 'feest' : 'kalm', beatBus = on.m ? 'beat' : 'fest', may = on.m || (want === 'feest' && on.s);
      if (!may) { if (M.piece) { M.piece = null; M.st = 'rust'; for (const v of V) if (v.pri === 5 || v.pri === 6) end(v, 0.1); } M.till = Math.max(M.till, t + 1.5); M.want = want; return; }
      if (want !== M.want) {
        if (want === 'kalm') {   // a last blow or a last chord, applause, and then silence
          const s = M.piece ? M.piece.spb : 0.5, at = M.piece ? M.t0 + Math.ceil((t + 0.08 - M.t0) / s) * s : t + 0.1; to(B.calm.gain, 1, 1.5, t + 1.5);
          if (M.want === 'strijd') { play('trom', 0, { at, db: -8, bus: 'beat', pri: 6 }); M.sad = t; M.till = at + between(7, 13); } else { for (const d of [0, 4, 7, 9]) pluck('luit', tone(d) + (M.root < 48 ? 12 : 0), { at: at + d * 0.004, db: -3, bus: beatBus, pri: 6 }); play('trom', 1, { at, db: -10, bus: beatBus, pri: 6 }); play('juich', 0, { at: at + 0.12, db: -19 - 8 * (1 - m.near), bus: 'near', pri: 5 }); M.till = at + between(11, 22); }
          for (const v of V) if ((v.pri === 5 || v.pri === 6) && v.at > at) end(v, 0.01); M.piece = null; M.st = 'rust';
        } else { to(B.calm.gain, 0, 0.45, t); M.piece = null; M.st = want; M.till = t + 0.15; }
        M.want = want;
      }
      if (want !== 'kalm') to(B[beatBus].gain, want === 'strijd' ? 0.26 + 0.32 * ease(0.3, 0.75, m.near) : (0.17 + 0.5 * ease(0.4, 0.85, m.near)) * (on.m ? 1 : 0.7), 0.8, t);
      if (!M.piece && t >= M.till - 0.4) { if (want === 'kalm') { m.sad = t - M.sad < 100; begin(calmPiece(R, m, M.last), Math.max(t + 0.15, M.till)); M.st = 'kalm'; } else begin(want === 'strijd' ? warPiece(R, M.last) : dancePiece(R, m.race || 0, M.last), Math.max(t + 0.1, M.till)); }
      const P = M.piece; if (!P) return; if (P.ev[M.i] && M.t0 + P.ev[M.i].t < t - 0.12) M.t0 += t - (M.t0 + P.ev[M.i].t) + 0.05;    // the game hesitated: wait along instead of rushing after it
      const where = want === 'kalm' ? 'calm' : beatBus, look = want === 'kalm' ? 1.2 : 0.7; while (M.i < P.ev.length && M.t0 + P.ev[M.i].t < t + look) { const e = P.ev[M.i++]; sing(e, M.t0 + e.t, where, 0); }
      if (M.i >= P.ev.length && t > M.t0 + P.len - 0.5) { M.till = M.t0 + P.len + (want === 'kalm' ? P.rest * (m.near < 0.35 ? 0.6 : 1) : 0); M.piece = null; if (want === 'kalm') M.st = 'rust'; }
    }
    function duck(db, sec) { const t = ctx.currentTime; for (const g of [duckD, duckW]) { g.gain.cancelScheduledValues(t); to(g.gain, dB(db), 0.12, t); to(g.gain, 1, 1.1, t + sec); } }
    const duckD = amp(1), duckW = amp(1); sw.mus.disconnect(); sw.musW.disconnect(); sw.mus.connect(duckD); duckD.connect(master); sw.musW.connect(duckW); duckW.connect(hall);

    /* ---- events ---- */
    const seen = {}; let spawnAt = 0, spawnN = 0, W = { near: 0.5, small: 0.5, thin: 1, slow: 1, sp: 1, day: 1 };
    const at0 = () => ctx.currentTime;
    /* an event at distance d (0..1): k = decibels lost over the full distance */
    function ev(name, v, d, db, s, o = {}) { const k = o.k === undefined ? 20 : o.k; return play(name, v, { at: at0() + (o.after || 0), db: db - k * d + 20 * Math.log10(clip(s, 0.05, 4)), pan: o.pan === undefined ? evPan : o.pan, rate: o.rate, lp: d > 0.15 && !o.open ? 15000 * Math.pow(0.1, d) : 0, bus: d > 0.45 || o.far ? 'off' : 'hit', pri: o.pri === undefined ? 7 : o.pri, cut: o.cut, now: 1 }); }
    const prepare = L => { for (const w of L) { const [n, v] = w.split(':'); take(ctx, n, +v || 0, sync); } };
    let evPan = 0; const pickv = n => (R() * n) | 0, chime = (d, after, db, o) => pluck('cel', tone(d), Object.assign({ at: at0() + after, db, bus: 'hit', pri: 7, now: 1 }, o)), string = (d, after, db, o) => pluck('harp', tone(d), Object.assign({ at: at0() + after, db, bus: 'hit', pri: 7, now: 1 }, o));
    function swell(name, m, after, db, att, hold, rel, o = {}) { const b = nearest(name, m); return wash(name, b, Object.assign({ at: at0() + after, rate: Math.pow(2, (m - b) / 12), db, att, hold, rel, bus: 'off', pri: 7, now: 1 }, o)); }
    const horn = (m, after, db, short, o) => play('hoorn', short ? 1 : 0, Object.assign({ at: at0() + after, rate: Math.pow(2, (m - 50) / 12), db: db - 8, bus: 'off', pri: 8, now: 1 }, o)), up = m => { while (m < 48) m += 12; while (m > 59) m -= 12; return m; };
    /* a sound that lasts as long as the finger keeps calling: shaping land, rubbing out */
    const held = {};
    function hold(name, db, sec, s, att = 0.035, rel = 0.08, rate = 1) {
      const t = ctx.currentTime; let h = held[name];
      if (!h || h.end < t || h.pri < 0) { const b = take(ctx, name, 0, true); if (!room(7)) return null; const src = ctx.createBufferSource(), g = amp(0), nodes = [src, g]; made++; src.buffer = b; src.loop = true; src.playbackRate.value = rate * between(0.96, 1.04); src.connect(g); g.connect(B.hit); g.gain.setValueAtTime(0, t); src.start(t, R() * b.duration); h = held[name] = keep([src], g, nodes, t, t + 60, 7, dB(db)); h.held = 1; h.fresh = 1; } else h.fresh = 0;
      const p = h.g.gain; p.cancelScheduledValues(t); to(p, dB(db) * clip(s, 0.2, 2), att, t); to(p, 0, rel, t + sec); h.end = t + sec + rel * 7 + 0.1; return h;
    }

    /* the world holds its breath: nothing at all for a moment, the wind returns first, birds, people and music only after sec seconds */
    function stun(sec, back) {
      const t = ctx.currentTime; for (const v of V) if (v.pri >= 0) end(v, 0.01); for (const n of [air, airW]) { n.gain.cancelScheduledValues(t); to(n.gain, 0, 0.012, t); to(n.gain, 0.5, 1.6, t + back); to(n.gain, 1, 4, t + back + 6); } hallOut.gain.cancelScheduledValues(t); to(hallOut.gain, 0, 0.012, t); to(hallOut.gain, 0.62, 0.01, t + 0.4);
      quiet = Math.max(quiet, t + sec); T.numb = Math.max(T.numb || 0, t + sec); M.piece = null; M.st = 'rust'; M.mute = t + sec; M.till = t + sec; M.want = 'kalm'; M.sad = t + sec; T.flock = null; for (const b of [B.calm, B.beat, B.fest]) { b.gain.cancelScheduledValues(t); to(b.gain, b === B.calm ? 1 : 0, 0.3, t + 1); }
    }
    /* a long time begins. Every one has its own shape, in the key of the music that sounds now; afterwards the music goes on in the new mood.
       MOMENT[time] = [seconds, what happens]; WINK[time] = the small version for when the years fly by */
    const go = (name, v, after, db, o) => play(name, v, Object.assign({ at: at0() + after, db, bus: 'off', pri: 8, now: 1 }, o)), dim = (level, fall, back, rise) => { const t = ctx.currentTime; for (const n of [air, airW]) { n.gain.cancelScheduledValues(t); to(n.gain, level, fall, t); to(n.gain, n === airW ? T.wet || 1 : 1, rise, t + back); } };
    const MOMENT = {
      /* ice breaks, water runs, light opens from low to high, and the first bird tries again */
      dageraad: [9, () => {
        dim(0.35, 0.3, 4.5, 1.6); go('ijskreun', 1, 0, -15); go('ijskreun', 2, 0.5, -17); go('ijskreun', 1, 1.15, -20, { rate: 1.2, pan: 0.4 }); for (let i = 0; i < 9; i++) go('drip', i % 3, 0.8 + i * 0.36 + R() * 0.2, -21 - R() * 5, { pan: between(-0.7, 0.7), rate: between(0.9, 1.3), bus: 'hit', pri: 6 });
        [[0, 0.7], [4, 1.4], [7, 2.1], [9, 2.8], [11, 3.5]].forEach(([q, a], i) => swell('warm', tone(q), a, -17 - i * 0.6, 1.1, 5.4 - a, 1.4, { pan: (i % 2 ? 1 : -1) * 0.12 * i })); [0, 4, 7, 9, 11, 14, 16, 18].forEach((q, i) => string(q, 1.5 + i * 0.33, -12 + i * 0.9, { bus: 'off', pan: -0.35 + i * 0.1 })); chime(21, 4.3, -8, { bus: 'off' });
        go('merel', 0, 4.7, -16, { pan: -0.5 }); go('vink', 0, 6.3, -21, { pan: 0.6 }); go('merel', 2, 7.4, -18, { pan: -0.45 });
      }],
      /* the sun stays: a broad warm chord that hangs in the air, and insects that start to hum */
      dag: [8, () => {
        [[0, -15], [4, -17], [7, -16], [9, -17], [11, -18], [15, -21]].forEach(([q, db], i) => swell('warm', tone(q), i * 0.16, db, 1.5, 4.6, 1.7, { pan: (i % 2 ? 1 : -1) * 0.13 * i })); horn(up(M.root), 0.25, -13, 0, { lp: 1000 }); horn(up(M.root) + 7, 0.4, -15, 0, { lp: 1100, pan: 0.3 });
        [[18, 1.2], [16, 1.75], [14, 2.3], [11, 2.95], [16, 3.8], [14, 4.5]].forEach(([q, a], i) => string(q, a, -8 - i * 0.5, { bus: 'off', pan: 0.35 - i * 0.12 })); go('ster', 1, 1.0, -20, { pan: 0.3, pri: 7 }); wash('hitte', 0, { at: at0() + 2, db: -20, att: 1.6, hold: 4.2, rel: 1.3, bus: 'hit', pri: 6, now: 1 }); wash('krekel', 0, { at: at0() + 2.6, db: -25, att: 1.4, hold: 3.8, rel: 1.2, bus: 'hit', pri: 6, now: 1 }); go('hommel', 0, 3.4, -20, { pan: -0.8, glide: 0.8, len: 3, bus: 'hit', pri: 6 });
      }],
      /* the sun sinks: a gust through dry leaves, a horn behind the hills, geese that leave, and a line that comes down */
      schemer: [9, () => {
        dim(0.5, 0.5, 5, 1.6); go('zuig', 0, 0, -15, { pan: 0.4 }); go('rustle', 0, 0.8, -16, { pan: -0.4, bus: 'hit' }); go('rustle', 1, 1.7, -17, { pan: 0.4, bus: 'hit' }); go('rustle', 0, 2.7, -20, { pan: 0.1, bus: 'hit', rate: 0.9 }); horn(up(M.root) - 5, 0.7, -11, 0, { lp: 780 }); horn(up(M.root), 2.5, -14, 0, { lp: 700, pan: -0.4 });
        [16, 14, 11, 9, 7, 4, 2, 0].forEach((q, i) => string(q, 1.2 + i * (0.38 + i * 0.02), -6 - i * 0.7, { bus: 'off', pan: 0.35 - i * 0.09 })); swell('laag', up(M.root) - 12, 0.6, -21, 1.4, 4.6, 1.6, { bus: 'hit' }); swell('koor', tone(4), 2.6, -20, 1.2, 3, 1.5); for (let i = 0; i < 8; i++) go('gans', i % 2, 2.6 + i * 0.42 + R() * 0.25, -21 - Math.abs(i - 3), { pan: -0.8 + i * 0.22, rate: between(0.93, 1.08), pri: 6 });
      }],
      /* everything falls silent under snow: icy wind, ice that sets, an open fifth, two small notes */
      winter: [10, () => {
        dim(0.12, 0.45, 6.2, 2); quiet = Math.max(quiet, at0() + 11); wash('vorst', 0, { at: at0(), db: -17, att: 1.5, hold: 3.6, rel: 1.5, rate: 1.06, bus: 'hit', pri: 8, now: 1 }); go('zuig', 0, 0.5, -20, { rate: 0.8, pan: -0.4 }); go('vries', 0, 1.0, -13, { bus: 'hit' }); go('ijskreun', 0, 2.3, -14, { pan: 0.35 }); go('ijskreun', 1, 4.4, -18, { rate: 0.8, pan: -0.5 });
        swell('koor', up(M.root), 1.1, -17, 1.5, 4.4, 1.9, { pan: -0.3 }); swell('koor', up(M.root) + 7, 1.6, -18.5, 1.5, 4.2, 1.9, { pan: 0.3 }); swell('laag', up(M.root) - 12, 1.1, -22, 1.6, 4.2, 1.8, { bus: 'hit' }); chime(18, 5.6, -3, { bus: 'off' }); chime(14, 7.0, -5, { bus: 'off', pan: -0.2 });
      }],
      /* the light goes out. Nothing. Then one great gong, a depth that opens, and very high up something green that moves */
      nacht: [15, () => {
        dim(0, 0.38, 8.5, 3); quiet = Math.max(quiet, at0() + 16); const r = up(M.root) - 12; go('gong', 0, 2.1, -9.5, { rate: Math.pow(2, (r + 5 - 43) / 12) * 0.75, bus: 'hit', pri: 9 }); go('trom', 0, 2.1, -13, { rate: 0.7, bus: 'hit' });
        swell('laag', r, 2.2, -16, 1.6, 8.5, 2.2, { bus: 'hit' }); swell('laag', r + 7, 2.9, -19, 2, 7.4, 2.2, { pan: 0.3 }); swell('laag', r + 8, 5.2, -24, 2, 3.2, 1.6, { pan: -0.4 }); wash('diep', 0, { at: at0() + 2.4, db: -18, att: 2, hold: 8.5, rel: 2, bus: 'hit', pri: 7, now: 1 });
        [[14, 6.2, -0.7], [18, 7.3, 0.7], [16, 9.2, -0.4], [21, 10.1, 0.5]].forEach(([q, a, p]) => swell('glas', tone(q), a, -17, 1.8, 2.7, 1.7, { pan: p })); go('wolf', 2, 11.2, -25, { pan: -0.6, rate: 0.95, pri: 6 }); go('wolf', 0, 12.6, -28, { pan: 0.5, pri: 6 });
      }],
      /* the years get their old pace back: once around */
      gewoon: [5, () => { [0, 4, 7, 9, 11, 9, 7, 4, 7].forEach((q, i) => string(q, i * 0.2, -9 + (i < 5 ? i : 8 - i) * 0.8, { bus: 'off', pan: Math.sin(i * 0.785) * 0.4 })); go('klok', 0, 1.65, -17, { rate: Math.pow(2, (up(M.root) + 12 - 63) / 12) }); swell('warm', tone(7), 0.1, -21, 0.7, 2, 1); swell('warm', tone(9), 0.4, -22, 0.7, 1.8, 1, { pan: 0.3 }); }],
    };
    const WINK = { dageraad: [7, 11, 14], dag: [7, 9, 11, 14], schemer: [14, 11, 7], winter: [18, 14], nacht: [4], gewoon: [7, 11] };
    function turn(k) {
      if (!MOMENT[k]) return false; const t = ctx.currentTime, w = typeof S !== 'undefined' && S && S.age; if (T.ageK === k && t - (T.turned || -99) < 6) return false; T.ageK = k; const god = w ? w.god : !T.mild;
      if (W.sp >= 30 && !god) { if (t - (T.turned || -99) < 14) return false; T.turned = t; WINK[k].forEach((q, i) => { (k === 'winter' || k === 'nacht' ? chime : string)(q, i * 0.13, -10, { bus: 'off' }); }); if (k === 'nacht') go('gong', 0, 0, -17); return true; }
      T.turned = t; for (const v of V) if (v.pri === 5 || v.pri === 6) end(v, 0.35); M.piece = null; M.st = 'rust'; M.till = t + MOMENT[k][0] + between(2, 5); duck(-30, MOMENT[k][0] - 1); MOMENT[k][1](); return true;
    }
    /* the voice of the one who prays, in the key of the music and at the height of that people: humans, elves, dwarves, orcs, gnomes */
    function voice(v, after, db) { const q = T.who || {}, man = q.male ? 1 : 0, goal = [[60, 48], [62, 50], [55, 44], [53, 41], [67, 57]][q.race | 0] || [60, 48], base = man ? 48 : 60; let m = M.root; while (m < goal[man] - 6) m += 12; while (m > goal[man] + 6) m -= 12; return go('bid', v + man, after, db, { rate: Math.pow(2, (m - base) / 12), bus: 'off' }); }
    /* the game keeps a list of open prayers and counts what became of them: that is all we need to know */
    function prayers() {
      const w = typeof S !== 'undefined' && S; if (!w || !w.pleas || (typeof App !== 'undefined' && App.demo)) return; const q = w.pleas[0], H = w.heard || {}, ja = H.ja || 0, st = H.straf || 0, nee = H.nee || 0;
      if (T.pw !== w) { T.pw = w; T.pt = q ? q.t0 : 0; } else { if (ja > T.ja) fx('granted'); else if (st > T.straf) fx('punished'); else if (nee > T.nee) fx('ignored'); else if (q && q.t0 > T.pt) { T.who = q; if (T.live) fx('plea'); } if (q) T.pt = Math.max(T.pt, q.t0); } T.ja = ja; T.straf = st; T.nee = nee;
    }
    /* kind: [smallest gap in seconds, class, what to do(d, s)]. small = fades when you are high above the world and thins out at high speed, big = always, god = the player's own hand, ui */
    const FX = {
      bolt: [0.12, 'big', (d, s) => { const a = pickv(3); ev('crack', a, d, 6, s, { k: 32, pri: 9 }); play('donder', a, { at: at0() + 0.05 + d * 0.9, db: 2 - 9 * d + 20 * Math.log10(s), pan: evPan * 0.6, rate: between(0.88, 1.08), bus: 'off', pri: 8, now: 1 }); quiet = at0() + 5 - 3 * d; duck(-5 * (1 - d * 0.6), 1.2); }],
      boom: [0.4, 'big', (d, s) => { for (const v of V) if (v.tag === 'gier') end(v, 0.02); ev('dreun', 0, d, 7, s, { k: 12, pri: 9 }); ev('debris', 0, d, -5, s, { after: 0.4, k: 18 }); play('donder', pickv(3), { at: at0() + 0.3, db: -1 - 8 * d, rate: 0.72, bus: 'off', pri: 8, now: 1 }); quiet = at0() + 9; duck(-10, 2.5); }],
      quake: [2, 'big', (d, s) => { wash('beving', 0, { db: 1 - 9 * d + 20 * Math.log10(s), att: 0.3, hold: 3.1, rel: 0.75, bus: 'hit', pri: 9, now: 1 }); ev('debris', 0, d, -6, s, { after: 0.9 }); ev('debris', 0, d, -9, s, { after: 2.2, rate: 0.85, pan: 0.5 }); quiet = at0() + 9; duck(-9, 3.4); }],
      meteor: [0.4, 'god', (d, s) => { const v = ev('gier', 0, d * 0.5, -1, s, { k: 10, rate: clip(1.07 * W.sp, 0.55, 3), pri: 9 }); if (v) v.tag = 'gier'; duck(-6, 1.4); }],
      volcano: [4, 'big', (d, s) => { const g = 20 * Math.log10(s) - 9 * d; wash('beving', 0, { db: 1 + g, att: 1.1, hold: 6, rel: 1.1, rate: 0.9, bus: 'hit', pri: 9, now: 1 }); let t = 1.1; [6, -1, 1, -4, -2, -7].forEach((q, i) => { ev('dreun', 0, d, q, s, { after: t, k: 12, rate: i ? between(0.85, 1.35) : 0.85, pan: i ? between(-0.5, 0.5) : 0, pri: i ? 7 : 9 }); if (i % 2 === 0) ev('debris', 0, d, q - 11, s, { after: t + 0.35, pan: between(-0.6, 0.6), rate: between(0.8, 1.1) }); t += between(0.7, 1.4); }); play('donder', 1, { at: at0() + 1.3, db: -2 + g, rate: 0.7, bus: 'off', pri: 8, now: 1 }); play('donder', 2, { at: at0() + 4.2, db: -5 + g, rate: 0.75, bus: 'off', pri: 7, now: 1 }); ev('sis', 0, d, -9, s, { after: 2, rate: 0.7 }); ev('sis', 1, d, -11, s, { after: 4.4, rate: 0.62, pan: -0.4 }); quiet = at0() + 14; duck(-11, 6.5); }],
      lava: [0.4, 'big', (d, s) => ev('sis', pickv(2), d, -11, s, { rate: between(0.85, 1.1), k: 22, pri: 5 })],
      /* a small bomb on its way down */
      bomfluit: [0.12, 'god', (d, s) => { const v = ev('valt', 0, d * 0.6, -17, s * 0.8, { k: 9, pri: 5, rate: clip(2.3 * W.sp, 1.2, 6) * between(0.9, 1.15) }); if (v) v.tag = 'gier'; prepare(['debris']); }],
      nukefall: [0.8, 'god', (d, s) => { const v = ev('valt', 0, d * 0.4, -7, s, { k: 8, pri: 9, rate: clip(W.sp, 0.5, 5) }); if (v) v.tag = 'gier'; duck(-9, 2.6); prepare(READY[0][1]); }],
      /* 0 s flash, crack and blow together, then eight seconds of rolling; at 2.3 s the wind comes back */
      nuke: [1, 'god', (d, s) => {
        stun(20.5, 2.2); s = Math.max(s, 0.62); const g = 20 * Math.log10(s) - 5 * d, F = 0.03, W1 = d * 0.12; for (const v of V) if (v.tag === 'gier') end(v, 0.03); ev('knal', 0, d, 7, s, { after: F, k: 26, pri: 9, pan: 0 }); const at = at0() + F + 0.04 + W1;
        play('atoom', 0, { at, db: 9 + g, bus: 'hit', pri: 9, now: 1 }); play('donder', 0, { at: at + 0.55, db: -5 + g, rate: 0.74, pan: -0.35, bus: 'hit', pri: 9, now: 1 }); play('donder', 2, { at: at + 1.5, db: -7.5 + g, rate: 0.66, pan: 0.4, bus: 'off', pri: 8, now: 1 }); wash('beving', 0, { at: at + 0.1, db: -12 + g, att: 0.2, hold: 4.6, rel: 1.1, rate: 0.9, bus: 'hit', pri: 8, now: 1 });
        play('zuig', 0, { at: at + 1.8, db: -10 + g, pan: 0.75, bus: 'hit', pri: 8, now: 1 }); play('zuig', 0, { at: at + 2.15, db: -11 + g, rate: 0.86, pan: -0.75, bus: 'hit', pri: 8, now: 1 }); ev('debris', 0, d, -12, s, { after: F + 2.1 + W1, rate: 0.8, pan: -0.3 }); ev('debris', 0, d, -17, s, { after: F + 4 + W1, rate: 0.7, pan: 0.5 });
      }],
      laser: [0.04, 'god', (d, s) => { const h = hold('laser', -15 - 9 * d, 0.32, s, 0.018, 0.045); if (h && h.fresh) { ev('knal', 0, d, -13, s, { rate: 1.7, pri: 6 }); duck(-6, 0.8); } }],
      sinkhole: [1, 'god', (d, s) => { ev('zinkgat', 0, d, -2, s, { k: 14, pri: 8, pan: 0 }); quiet = Math.max(quiet, at0() + 6); duck(-7, 2.6); }],
      /* the pull lasts 3.3 s, then the snap */
      blackhole: [1.5, 'god', (d, s) => { const t = at0(); play('zwartgat', 0, { db: -3.5 - 10 * d + 20 * Math.log10(s), pan: evPan * 0.5, bus: 'ui', pri: 9, now: 1 }); for (const n of [air, airW]) { n.gain.cancelScheduledValues(t); to(n.gain, 0.12, 1.1, t + 0.4); to(n.gain, 0, 0.01, t + 3.29); to(n.gain, 1, 1.6, t + 4.1); } quiet = Math.max(quiet, t + 8); duck(-22, 4.2); }],
      locusts: [0.1, 'god', (d, s) => { hold('zwerm', -17 - 14 * d, 1.3, s, 0.45, 0.4); }],
      windveeg: [0.2, 'god', (d, s) => { hold('zandwind', -19 - 12 * d, 1.1, s, 0.35, 0.8); }],
      sandstorm: [0.1, 'god', (d, s) => { hold('zandwind', -16 - 12 * d, 1.5, s, 0.6, 0.6); }],
      freeze: [0.9, 'god', (d, s) => { ev('vries', 0, d, -8, s, { k: 16, pri: 7, open: 1, rate: between(0.94, 1.06) }); quiet = Math.max(quiet, at0() + 3); }],
      crumble: [1.2, 'god', (d, s) => { ev('helling', 0, d, -3, s, { k: 14, pri: 8, pan: 0 }); if (d < 0.7) wash('beving', 0, { db: -15 - 9 * d + 20 * Math.log10(s), att: 0.6, hold: 1.8, rel: 0.7, bus: 'hit', pri: 6, now: 1 }); quiet = Math.max(quiet, at0() + 7); duck(-7, 3.4); }],
      /* a crater fills: seven seconds, from rushing to still */
      crater: [2, 'god', (d, s) => { ev('kolk', 0, d, -9, s, { k: 16, pri: 7, pan: 0 }); duck(-4, 2.5); }],
      wave: [1.5, 'big', (d, s) => { const g = 20 * Math.log10(s) - 10 * d; wash('beving', 0, { db: -7 + g, att: 1.1, hold: 3, rel: 0.8, rate: 0.8, bus: 'hit', pri: 8, now: 1 }); play('golf', 0, { db: 1 + g, rate: 0.84, pan: -0.25, bus: 'hit', pri: 9, now: 1 }); play('golf', 2, { at: at0() + 1.3, db: -2 + g, rate: 0.7, pan: 0.3, bus: 'hit', pri: 8, now: 1 }); ev('splash', 1, d, -5, s, { after: 2.7, rate: 0.7 }); ev('splash', 2, d, -7, s, { after: 3.3, rate: 0.6, pan: 0.4 }); quiet = at0() + 8; duck(-7, 4); }],
      love: [0.5, 'small', (d, s) => { ev('arrow', 1, d, -20, s, { rate: 1.2, cut: 0.3 }); [9, 11, 14].forEach((q, i) => chime(q, 0.26 + i * 0.1, -2 - 12 * d + i, { pan: evPan })); }],
      hero: [1.5, 'god', (d, s) => { const r = up(M.root); for (const [q, a, sh] of [[0, 0, 1], [4, 0.24, 1], [7, 0.42, 0]]) { const m = r + 12 * Math.floor(q / 7) + M.sc[q % 7]; horn(m, a, -6 - 8 * d, sh, { lp: 3200 }); if (!sh) { horn(m - 5, a, -8 - 8 * d, 0, { pan: -0.3, lp: 2400 }); horn(m - 12, a, -7 - 8 * d, 0, { pan: 0.3, lp: 2000 }); } } play('trom', 1, { db: -9, bus: 'hit', pri: 7, now: 1 }); play('trom', 0, { at: at0() + 0.42, db: -7, bus: 'hit', pri: 7, now: 1 }); duck(-6, 1.6); }],
      whisper: [0.8, 'god', () => { play('fluister', 0, { db: -11, pan: -0.55, bus: 'off', pri: 8, now: 1 }); play('fluister', 1, { at: at0() + 0.38, db: -13, pan: 0.6, rate: 0.93, bus: 'off', pri: 8, now: 1 }); swell('koor', tone(7), 0, -25, 0.8, 2, 0.8); swell('koor', tone(11), 0.3, -27, 0.8, 2, 0.8, { pan: 0.3 }); chime(18, 1.1, -7, { bus: 'off' }); duck(-5, 2.2); }],
      pick: [0.1, 'god', () => { string(7, 0, -4, { cut: 0.5 }); string(11, 0.075, -3, { cut: 0.8 }); play('papier', 0, { db: -21, bus: 'hit', pri: 6, now: 1 }); }],
      drop: [0.1, 'god', () => { string(9, 0, -6, { cut: 0.3 }); string(7, 0.07, -4, { cut: 0.7 }); play('dof', 0, { at: at0() + 0.1, db: -14, bus: 'hit', pri: 6, now: 1 }); }],
      paint: [0, 'god', (d, s) => hold('aarde', -18, 0.24, s)],
      erase: [0, 'god', (d, s) => hold('wrijf', -18, 0.24, s)],
      eclipse: [4, 'god', () => { const r = up(M.root) - 12; swell('laag', r, 0, -12, 2.2, 7, 1.6, { bus: 'hit' }); swell('laag', r + 6, 0.8, -17, 2.2, 6, 1.6, { pan: -0.3 }); swell('koor', r + 24, 1.2, -20, 2, 5.4, 1.5, { pan: 0.4 }); swell('koor', r + 25, 1.8, -23, 2, 4.6, 1.5, { pan: -0.4 }); play('trom', 0, { at: at0() + 0.05, db: -13, rate: 0.8, bus: 'off', pri: 7, now: 1 }); play('klok', 0, { at: at0() + 3.4, db: -17, rate: 0.5, bus: 'off', pri: 7, now: 1 }); quiet = at0() + 12; duck(-14, 6.5); }],
      rocket: [0.22, 'small', (d, s) => ev('vuurpijl', pickv(3), d, -12, s, { rate: between(0.9, 1.12), pri: 5 })],
      gold: [0.6, 'god', (d, s) => ev('goud', 0, d, -9, s, { open: 1 })],
      clear: [0.18, 'god', (d, s) => ev('puin', pickv(2), d, -12, s, { rate: between(0.9, 1.15) })],
      bless: [0.6, 'god', d => { const L = [0, 2, 4, 7, 9, 11, 14, 16, 18]; L.forEach((q, i) => string(q, i * 0.07, -11 + i * 0.7 - 6 * d, { pan: -0.5 + i * 0.12 })); for (const [q, p] of [[7, -0.3], [9, 0.3], [11, 0]]) swell('koor', tone(q), 0.1, -19 - 5 * d, 0.5, 1.7, 0.75, { pan: p }); play('ster', pickv(2), { at: at0() + 0.65, db: -21 - 5 * d, bus: 'off', pri: 6, now: 1 }); duck(-5, 2); }],
      holy: [1.6, 'small', (d, s) => { chime(any([7, 9, 11]), 0, 0 - 14 * d + 20 * Math.log10(s), { bus: 'off', pan: evPan }); chime(any([14, 16]), 0.16, -4 - 14 * d, { bus: 'off', pan: evPan }); }],
      heart: [0.7, 'small', d => { chime(9, 0, -2 - 14 * d, { pan: evPan }); chime(11, 0.13, -1 - 14 * d, { pan: evPan }); }],
      coin: [0.5, 'small', (d, s) => ev('munt', pickv(3), d, -13, s, { rate: between(0.95, 1.08), pri: 4 })],
      splash: [0.5, 'small', (d, s) => ev('splash', pickv(4), d, -14, s, { rate: between(0.95, 1.2), pri: 4 })],
      pouring: [0.08, 'small', (d, s) => { hold('beek', -13 - 14 * d, 0.7, s, 0.25, 0.45, 0.7); }],
      fall: [0.9, 'small', (d, s) => ev('fall', pickv(2), d, -9, s, { rate: between(0.92, 1.1), pri: 5 })],
      done: [1.2, 'small', (d, s) => { ev('hammer', 0, d, -13, s); ev('hammer', 1, d, -11, s, { after: 0.15 }); string(7, 0.34, -5 - 12 * d, { pan: evPan }); string(11, 0.43, -4 - 12 * d, { pan: evPan }); chime(14, 0.52, -5 - 12 * d, { pan: evPan }); }],
      spawn: [0, 'god', () => { const t = at0(); if (t - spawnAt > 0.9) spawnN = 0; if (spawnN > 9) return; const a = Math.max(t, spawnAt + 0.065); if (a - t > 0.8) return; chime([7, 9, 11, 14, 16, 18, 21, 18, 16, 14][spawnN], a - t, -4, { pan: -0.4 + 0.09 * spawnN, cut: 0.7 }); if (!spawnN) play('papier', 0, { db: -22, rate: 0.8, bus: 'hit', pri: 6, now: 1 }); spawnN++; spawnAt = a; }],
      plague: [2, 'god', d => { ev('pest', 0, d, -10, 1, { k: 10, far: 1 }); play('kraai', 0, { at: at0() + 1.7, db: -20, rate: 0.85, bus: 'off', pri: 5, now: 1 }); quiet = at0() + 5; duck(-9, 2.6); }],
      dragon: [2.5, 'big', (d, s) => { ev('draak', 0, d, -2, s, { k: 14, rate: between(0.9, 1.05), pri: 9 }); ev('wiek', 0, d, -6, s, { after: 1.9 }); ev('wiek', 0, d, -7, s, { after: 2.7 }); quiet = at0() + 7; duck(-7, 2.2); }],
      flame: [0.24, 'big', (d, s) => ev('vlam', pickv(3), d, -8, s, { rate: between(0.85, 1.15), k: 22, pri: 6 })],
      arrow: [0.14, 'small', (d, s) => ev('arrow', pickv(3), d, -14, s, { rate: between(0.92, 1.1), pri: 4 })],
      hit: [0.13, 'small', (d, s) => { const q = R(); ev(q < 0.6 ? 'clash' : q < 0.86 ? 'thunk' : 'hah', q < 0.6 ? pickv(5) : pickv(3), d, -11, s, { rate: between(0.93, 1.08), pri: 4 }); }],
      slain: [0.35, 'small', (d, s) => { ev('fallen', pickv(2), d, -14, s, { pri: 4 }); if (R() < 0.5) ev('hah', 1, d, -20, s, { rate: 0.8, pri: 4 }); }],
      soul: [1, 'small', (d, s) => ev('ziel', 0, d, -21, s, { rate: Math.pow(2, (up(M.root) + 24 - 72) / 12), far: 1, pri: 4 })],
      dust: [0.5, 'small', (d, s) => ev('puin', pickv(2), d, -22, s, { cut: 0.35, pri: 3 })], leaf: [0.35, 'small', (d, s) => ev('rustle', pickv(2), d, -20, s, { pri: 3 })], chip: [0.5, 'small', (d, s) => { if (!(cast.build && cast.build.length)) ev('hammer', pickv(4), d, -17, s, { pri: 3 }); }],
      tap: [0.03, 'ui', () => play('tik', 0, { db: -16, rate: between(0.97, 1.03), bus: 'ui', pri: 8, now: 1 })],
      open: [0.05, 'ui', () => { play('papier', 0, { db: -20, bus: 'ui', pri: 8, now: 1 }); chime(7, 0, -4, { bus: 'ui', cut: 0.25 }); chime(11, 0.06, -4, { bus: 'ui', cut: 0.35 }); }],
      close: [0.05, 'ui', () => { play('papier', 1, { db: -21, bus: 'ui', pri: 8, now: 1 }); chime(11, 0, -7, { bus: 'ui', cut: 0.15 }); chime(7, 0.055, -6, { bus: 'ui', cut: 0.25 }); }],
      error: [0.15, 'ui', () => { play('dof', 0, { db: -15, bus: 'ui', pri: 8, now: 1 }); play('dof', 0, { at: at0() + 0.13, db: -16, rate: 0.84, bus: 'ui', pri: 8, now: 1 }); }],
      lavaball: [0.35, 'big', (d, s) => ev('vlam', pickv(3), d, -10, s, { rate: between(0.62, 0.85), k: 22, pri: 5 })],
      boomje: [0.25, 'big', (d, s) => { ev('dreun', 0, d, -3, s, { rate: between(1.25, 1.7), cut: 1.1, k: 16, pri: 6 }); if (R() < 0.6) ev('debris', 0, d, -15, s, { after: 0.12, rate: between(0.9, 1.2), cut: 0.7, pri: 4 }); }],
      steam: [0.45, 'big', (d, s) => ev('sis', 1, d, -15, s, { rate: between(1.05, 1.35), k: 22, pri: 4 })],
      /* news about someone you follow: two small warm notes; the same two, low and slow, when they die */
      fav: [1.2, 'ui', () => { [[11, 0], [14, 0.2]].forEach(([q, a]) => { string(q, a, -5, { bus: 'hit', cut: 1.3 }); chime(q, a + 0.008, -9, { bus: 'hit' }); pluck('luit', tone(q - 7), { at: at0() + a, db: -11, bus: 'hit', pri: 7, now: 1, cut: 0.9 }); }); duck(-4, 0.9); }],
      favdead: [1.5, 'ui', () => { [[4, 0], [7, 0.78]].forEach(([q, a]) => { string(q, a, -3, { bus: 'off', cut: 2.6 }); chime(q + 7, a + 0.01, -16, { bus: 'off' }); swell('koor', tone(q), a, -24, 0.5, 1.5, 0.8); }); duck(-9, 2.6); }],
      /* prayers: a question, and what becomes of it */
      plea: [6, 'ui', () => { if (W.sp >= 10 && seen.plea0 !== undefined && at0() - seen.plea0 < 25) return; seen.plea0 = at0(); chime(14, 0, -15, { bus: 'off' }); voice(0, 0.08, -14); duck(-5, 1.8); }],
      granted: [1, 'ui', () => { [7, 9, 11, 14, 16].forEach((q, i) => string(q, i * 0.075, -8 + i * 0.6, { bus: 'off', pan: -0.25 + i * 0.12 })); chime(14, 0.42, -5, { bus: 'off' }); chime(18, 0.62, -7, { bus: 'off', pan: 0.3 }); for (const [q, p] of [[4, -0.3], [7, 0.3], [9, 0]]) swell('warm', tone(q), 0.05, -21, 0.45, 1.5, 0.8, { pan: p }); swell('koor', tone(14), 0.3, -23, 0.5, 1.2, 0.7); duck(-6, 1.9); }],
      punished: [1, 'ui', () => { const r = up(M.root) - 12, a = 2.7; swell('laag', r, a, -13, 0.25, 1.5, 1, { bus: 'hit' }); swell('laag', r + 1, a, -17, 0.25, 1.3, 0.9, { bus: 'hit', pan: -0.3 }); go('klok', 0, a + 0.3, -11, { rate: Math.pow(2, (r + 12 - 63) / 12) * 0.5, bus: 'off' }); go('trom', 0, a + 0.3, -14, { rate: 0.75, bus: 'hit' }); quiet = Math.max(quiet, at0() + 9); duck(-20, 5); }],   // the thunder speaks first, then one toll in the silence
      ignored: [1, 'ui', () => { voice(2, 0, -17); go('zuig', 0, 0.5, -27, { rate: 1.5, pri: 6 }); duck(-4, 1.6); }],
      /* signals for the chronicle */
      alarm: [5, 'nieuws', () => { const r = up(M.root); horn(r, 0, -5, 1, { lp: 1700 }); horn(r, 0.3, -5, 1, { lp: 1700 }); horn(r + 7, 0.52, -4, 0, { lp: 1600, cut: 0.8 }); play('trom', 1, { at: at0(), db: -9, bus: 'hit', pri: 8, now: 1 }); play('trom', 1, { at: at0() + 0.3, db: -10, bus: 'hit', pri: 8, now: 1 }); play('trom', 0, { at: at0() + 0.52, db: -7, bus: 'hit', pri: 8, now: 1 }); duck(-6, 1.4); }],
      mourn: [6, 'nieuws', () => { const r = Math.pow(2, (up(M.root) - 51) / 12); play('klok', 0, { db: -11, rate: r * 0.75, bus: 'off', pri: 8, now: 1 }); play('klok', 0, { at: at0() + 1.9, db: -14, rate: r * 0.75, bus: 'off', pri: 7, now: 1 }); [7, 4, 2].forEach((q, i) => string(q, 0.5 + i * 0.42, -7, { bus: 'off', cut: 1.8 })); duck(-6, 2.6); }],
      faith: [6, 'nieuws', () => { play('klok', 0, { db: -13, rate: Math.pow(2, (up(M.root) + 7 - 63) / 12), bus: 'off', pri: 8, now: 1 }); for (const [q, p] of [[7, -0.35], [11, 0.35], [14, 0]]) swell('koor', tone(q), 0.15, -21, 0.7, 2, 0.8, { pan: p }); chime(16, 0.9, -9, { bus: 'off' }); duck(-6, 2.4); }],
      era: [6, 'nieuws', () => { [0, 4, 7, 9, 11, 14, 16].forEach((q, i) => { string(q, i * 0.1, -8 + i * 0.5, { bus: 'off', pan: -0.4 + i * 0.12 }); }); chime(18, 0.72, -5, { bus: 'off' }); chime(21, 0.86, -5, { bus: 'off' }); swell('warm', tone(7), 0.2, -20, 0.6, 1.8, 0.8); swell('warm', tone(9), 0.2, -21, 0.6, 1.8, 0.8, { pan: 0.3 }); duck(-6, 2); }],
      wedding: [6, 'nieuws', () => { [[14, 0], [11, 0.24], [9, 0.48], [7, 0.72], [14, 1.0], [16, 1.0]].forEach(([q, a]) => chime(q, a, -4, { bus: 'off', pan: (q - 11) * 0.06 })); play('klok', 0, { at: at0() + 1.0, db: -17, rate: Math.pow(2, (up(M.root) + 12 - 63) / 12), bus: 'off', pri: 7, now: 1 }); string(7, 1.0, -8, { bus: 'off' }); duck(-4, 1.6); }],
      news: [5, 'nieuws', () => { any([[7, 11], [4, 7], [9, 14], [7, 9, 11], [11, 9, 14], [4, 9, 11]]).forEach((q, i) => { string(q, i * 0.19, -5, { bus: 'off', cut: 1.6 }); chime(q + 7, i * 0.19 + 0.012, -10, { bus: 'off' }); }); duck(-3, 0.9); }],
      war: [4, 'nieuws', () => { const r = up(M.root); horn(r, 0, -4, 0, { lp: 1700 }); horn(r + 7, 0.02, -9, 0, { pan: 0.35, lp: 1500 }); horn(r + 1, 1.05, -6, 0, { pan: -0.35, lp: 1500 }); [0.0, 0.42, 0.62, 1.05].forEach((a, i) => play('trom', 0, { at: at0() + a, db: -5 - (i % 3), bus: 'hit', pri: 8, now: 1 })); duck(-10, 2.6); }],
      peace: [4, 'nieuws', () => { [0, 4, 7, 9, 11, 14].forEach((q, i) => string(q, i * 0.13, -5 + i * 0.4, { pan: -0.3 + 0.12 * i, bus: 'off' })); for (const [q, p] of [[4, -0.3], [7, 0.3], [9, 0]]) swell('warm', tone(q), 0.1, -19, 0.6, 2.2, 0.9, { pan: p }); play('duif', 0, { at: at0() + 1.5, db: -21, bus: 'off', pri: 6, now: 1 }); duck(-6, 2.4); }],
      crown: [4, 'nieuws', () => { const r = up(M.root), k = q => r + 12 * Math.floor(q / 7) + M.sc[q % 7]; for (const [q, a, sh, db] of any([[[0, 0, 1, -4], [2, 0.2, 1, -4], [4, 0.4, 0, -2]], [[4, 0, 1, -4], [4, 0.3, 1, -5], [7, 0.45, 0, -2]], [[0, 0, 1, -4], [4, 0.27, 1, -4], [2, 0.41, 1, -5], [7, 0.55, 0, -2]]])) { horn(k(q), a, db, sh, { lp: 3000 }); if (!sh) { horn(k(q) - 12, a, -8, 0, { lp: 1800, pan: 0.3 }); play('klok', 0, { at: at0() + a, db: -15, rate: Math.pow(2, (r + 12 - 63) / 12), bus: 'off', pri: 7, now: 1 }); play('ster', 0, { at: at0() + a + 0.1, db: -22, bus: 'off', pri: 6, now: 1 }); } } duck(-7, 2); }],
    };
    let pour = []; const ALIAS = { bede: 'plea', gebed: 'plea', ja: 'granted', verhoord: 'granted', straf: 'punished', nee: 'ignored', atoom: 'nuke', atoombom: 'nuke', zwartgat: 'blackhole', zinkgat: 'sinkhole', sprinkhanen: 'locusts', zandstorm: 'sandstorm', vries: 'freeze', bevries: 'freeze', lawine: 'crumble', avalanche: 'crumble', krater: 'crater', nieuws: 'news', oorlog: 'war', vrede: 'peace', kroon: 'crown', tik: 'tap', klik: 'tap', sluit: 'close', fout: 'error', harvest: 'bless', bom: 'boomje', flood: 'wave', roar: 'dragon', thunder: 'bolt', build: 'done' };
    /* every kind of news has its own signal: look at what was written in the chronicle last */
    function whatNews() { try { const L = typeof S !== 'undefined' && S && S.log; if (L) for (let i = L.length - 1; i >= 0 && i > L.length - 4; i--) { const e = L[i]; if (e.imp < 3) continue; if (e.k === 'zwaard') return /verklaart de oorlog/.test(e.text) ? 'war' : 'alarm'; return { duif: 'peace', kroon: /niet meer|gestorven|valt/.test(e.text) ? 'mourn' : 'crown', geloof: 'faith', boek: 'era', ziel: 'mourn', ruine: 'mourn', schedel: 'mourn', honger: 'mourn', vlag: 'alarm', ruzie: 'alarm', hart: 'wedding', hand: 'wedding' }[e.k] || 'news'; } } catch (e) { /* plain news then */ } return 'news'; }
    function fx(kind, d = 0, s = 1, pan) {
      if (on.s && typeof kind === 'string') { if (kind.startsWith('age_')) return turn(kind.slice(4)); if (!d && T.ageK && (kind === 'bless' || kind === 'gold' || kind === 'freeze' || kind === 'eclipse')) { let a = ''; try { a = typeof ageNow === 'function' && T.world === S ? ageNow() : ''; } catch (e) { /* no world */ } if (a && a !== T.ageK) return turn(a); } }
      kind = ALIAS[kind] || kind; if (kind === 'news') kind = whatNews(); if (kind === 'splash') { if (s >= 1.5) kind = 'crater'; else { const t = ctx.currentTime; pour = pour.filter(q => t - q < 1.1); if (pour.length < 40) pour.push(t); if (pour.length > 5 + W.sp) fx('pouring', d, s, pan); } } const f = FX[kind]; if (!f || !on.s) return false; const t = ctx.currentTime, c = f[1]; d = clip(+d || 0, 0, 1); s = s === undefined ? 1 : +s; if (!(s > 0) || (T.live === false && (c === 'small' || c === 'big'))) return false; if (s < 1) s = Math.pow(s, 0.4);   // the caller already made it smaller for height; keep some of that
      let gap = f[0]; if (c === 'small') { gap /= W.thin; s *= Math.pow(W.small, 0.7); if (s < 0.03) return false; } else if (c === 'big') { gap *= W.sp >= 10 ? 2.5 : 1; s *= 0.48 + 0.22 * ease(0.05, 0.5, W.near); } else if (c === 'nieuws') { gap *= W.sp >= 10 ? 2.4 : 1; if (seen.nieuws !== undefined && t - seen.nieuws < gap) return false; seen.nieuws = t; }
      if (seen[kind] !== undefined && t - seen[kind] < gap) return false; seen[kind] = t; evPan = pan === undefined ? between(-0.5, 0.5) * d : clip(pan, -1, 1) * 0.8; f[2](d, s); return true;
    }

    /* ---- the heartbeat: about five times a second ---- */
    const T = { last: ctx.currentTime, hour: -1, bell: -99, cock: -99, wave: 0, goose: -60, gust: 0.4, gustTo: 0.5, gustAt: 0, race: 0, raceAt: -9, seen: 0 }, on = { s: 0, m: 0 }, S1 = {};
    const glide = (k, v, a) => S1[k] = S1[k] === undefined ? v : S1[k] + (v - S1[k]) * a;
    const hump = (x, a, b, c) => ease(a, b, x) * (1 - ease(b, c, x));
    function tick(I = {}) {
      const t = ctx.currentTime, dt = clip(t - T.last, 0, 1); T.last = t; V = V.filter(v => { if (v.end > t) return true; if (v.held) try { v.src[0].stop(); } catch (e) { /* already stopped */ } drop(v); return false; });
      const z = clip(+I.zoom || 2, 0.5, 200), near = clip(Math.log(z / 1.5) / 3.689, 0, 1), k = 1 - Math.exp(-dt / 0.5), n = glide('near', near, k), sp = I.speed === undefined ? 1 : +I.speed || 0, live = !I.paused && sp > 0, fast = ease(4, 12, sp), s = ((I.season | 0) % 4 + 4) % 4, h = I.hour === undefined ? 10 : +I.hour;
      const age = I.age || '', sun = glide('sun', age === 'dag' ? 1 : 0, k * 0.3), polar = glide('polar', age === 'nacht' ? 1 : 0, k * 0.3), q = survey(I, near, t), cover = glide('wit', q.wit === undefined ? 1 : q.wit, k), cold = q.loc === undefined ? +I.frost || 0 : q.loc, frost = glide('frost', clip(cold * mix(q.wit === undefined ? 1 : q.wit, 1, ease(1.02, 1.1, cold)), 0, 1.5), k), mute = ease(0.3, 1.1, frost) * (0.5 + 0.5 * cover);
      /* an ordinary winter is only heard where snow lies; the Long Winter is everywhere, except on land that a god has warmed */
      /* how light it is comes from the sky itself; at high speed days would flicker, so take the middle of them */
      const dayNow = I.dark === undefined ? ease(4.9, 7.3, h) * (1 - ease(19.2, 21.6, h)) : 1 - clip(+I.dark, 0, 1), usual = { dag: 0.95, nacht: 0.05, winter: 0.42 }[age] || 0.62, turn1 = (1 - polar) * (1 - 0.55 * sun), day = mix(dayNow, usual, fast), dawn = mix(hump(h, 4.6, 6.4, 9.5), 0.12, fast) * turn1, dusk = mix(hump(h, 17.2, 19.6, 21.9), 0.12, fast) * turn1, night = mix(1 - dayNow, (1 - usual) * 0.8, fast);
      const A1 = I.acts || {}, An = I.animals || {}, c = { s, day, dawn, dusk, night, near: n, mute, frost, sun, polar }; for (const w of ['sea', 'stroom', 'meer', 'grass', 'wood', 'jungle', 'heat', 'marsh', 'ice', 'high', 'lava', 'land', 'volc', 'twist', 'vast']) c[w] = glide(w, q[w], k); if (q.dark && live) quiet = Math.max(quiet, t + 1.5);
      c.village = glide('village', clip(+I.village || 0, 0, 1), k); const rain = glide('rain', live ? clip(+I.rain || 0, 0, 1) : 0, k), snow = glide('snow', clip(+I.snow || 0, 0, 1), k), storm = glide('storm', clip(+I.storm || 0, 0, 1), k), white = clip((q.wit === undefined ? c.ice + (s === 3 ? 0.35 : 0) : c.ice * cover + 0.35 * cover) + snow * 0.5, 0, 1);
      const small = ease(0.42, 0.9, n), alt = 1 - ease(0.05, 0.6, n), thin = sp <= 1 ? 1 : sp <= 3 ? 0.75 : sp <= 10 ? 0.35 : sp <= 30 ? 0.16 : 0.1; W = Object.assign(c, { small, thin, sp, slow: sp <= 0.6 ? 1.6 : sp <= 1 ? 1 : sp <= 3 ? 0.78 : 1.6 / thin / 1.6, alt }); const calmNow = t < quiet ? 0 : 1;

      /* the wind has moods of its own */
      if (t > T.gustAt) { T.gustTo = clip(0.12 + R() * 0.75 + storm * 0.4 + ((I.wind === undefined ? 0.4 : +I.wind) - 0.4) * 0.45, 0, 1.3); T.gustAt = t + between(2.2, 7); } T.gust += (T.gustTo - T.gust) * (1 - Math.exp(-dt / 1.6)); const g = T.gust, open = 0.55 + 0.45 * alt + 0.4 * c.high + 0.25 * c.heat + 0.2 * c.ice + 1.1 * storm - 0.2 * c.wood + 1.3 * c.twist;
      const L = live ? 1 : 0, thinAir = mute * (1 - polar); bed('wind', L * dB(-28.5) * open * (0.45 + 0.9 * g) * (1 - 0.6 * thinAir), 1, { bus: 'still', rate: (0.84 + 0.3 * g) * (1 - 0.22 * polar) });
      bed('vorst', L * dB(-30) * mute * (1 - 0.6 * polar) * (0.12 + 1.25 * g * g) * (1 + 0.5 * storm), 1.4, { bus: 'still', rate: 0.88 + 0.2 * g }); bed('diep', L * dB(-27) * polar * (0.75 + 0.35 * alt), 2.4, { bus: 'still', rate: 0.94 + 0.1 * g }); bed('fluit', L * (1 - 0.5 * thinAir) * dB(-28) * clip(0.18 * alt + 0.75 * c.high + 0.55 * white + 0.35 * c.heat + 1.0 * storm + 1.6 * c.twist - 0.1, 0, 2) * Math.max(g * g, c.twist * 0.9), 1.2, { bus: 'still', rate: 0.88 + 0.22 * g });
      /* water */
      const coast = c.sea > 0.015 && c.land > 0.05 ? 1 : 0, sea = Math.pow(clip(c.sea, 0, 1), 0.55); bed('zee', L * dB(-24) * sea * mix(0.62, 0.95, n) * (1 + 0.6 * storm) * (1 - 0.45 * mute), 1.1, { bus: 'still', rate: 1 + 0.12 * storm }); bed('beek', L * (1 - 0.45 * mute) * dB(-24.5) * ease(0, 0.1, c.stroom + c.meer * 0.25) * ease(0.38, 0.85, n), 0.8, { bus: 'still' });
      if (coast && n > 0.28 && on.s && L) { if (T.wave < t - 1) T.wave = t + R() * 1.5; while (T.wave < t + 0.3) { play('golf', pickv(3), { at: Math.max(T.wave, t), db: -28 - 5 * mute + 7 * ease(0.3, 0.9, n) + 3 * clip(c.sea * 2, 0, 1) + between(-3, 1) + 4 * storm, pan: between(-0.45, 0.45), rate: between(0.88, 1.12), bus: 'still', pri: 4 }); T.wave += between(3.1, 6.2) * (1 - 0.3 * storm); } }
      /* leaves, rain, insects, fire, people */
      const dry = 1 - rain; bed('blad', L * (1 - 0.75 * mute) * dB(-20) * c.wood * (s === 3 ? 0.45 : s === 2 ? 1.15 : 1) * (0.12 + 1.1 * g * g + 0.8 * storm) * ease(0.25, 0.75, n), 0.9, { rate: s === 2 ? 1.12 : 1 }); bed('regen', L * dB(-16.5) * Math.pow(rain, 0.8) * mix(0.5, 1, ease(0.1, 0.7, n)), 0.8);
      const warm = (1 - c.ice) * dry * (1 - snow); bed('krekel', L * dB(-28) * [0.35, 1, 0.45, 0][s] * Math.max(night * calmNow, q.dark * 0.7, sun * 0.34 * calmNow) * warm * (1 - ease(0.15, 0.6, frost)) * clip(c.grass + c.heat * 0.8 + c.village * 0.5 + c.wood * 0.55 + c.marsh * 0.5, 0, 1) * ease(0.35, 0.85, n), 1.4); bed('hitte', L * dB(-33) * clip((s === 1 ? 0.8 : 0) * c.grass + c.heat * (s === 3 ? 0.2 : 1) + c.jungle * 0.8, 0, 1) * day * warm * (1 + 0.9 * sun) * (1 - ease(0.15, 0.6, frost)) * ease(0.4, 0.9, n), 1.5);
      const mob = q.mob || 0, numb = t < (T.numb || 0) ? clip(1 - (T.numb - t) / 7, 0, 1) : 1, awake = ease(5.4, 7.6, h) * (1 - ease(20.4, 22.8, h)), crowd = clip(Math.sqrt((+I.people || 0) / 60), 0, 1); bed('praat', L * numb * dB(-23) * Math.pow(clip(c.village * 1.6, 0, 1), 0.7) * (0.25 + 0.75 * crowd) * mix(0.06 + 0.94 * awake, 0.6, fast) * ease(0.36, 0.75, n) * (1 + clip(mob / 8, 0, 1.2)), 1);
      const flames = +I.fire || 0; bed('vuur', L * dB(-19) * clip(Math.sqrt(flames / 14), 0, 1.3) * ease(0.18, 0.75, n), 0.5); const fight = I.war ? Math.max(1, +A1.fight || 0) : +A1.fight || 0; bed('strijd', L * dB(-24) * clip(Math.sqrt(fight / 16), 0, 1.2) * ease(0.3, 0.75, n), 0.6); bed('beving', L * (dB(-20) * clip(c.lava * 8, 0, 1) * ease(0.3, 0.8, n) + dB(-14) * c.volc * mix(0.4, 1, ease(0.05, 0.6, n))), 1);
      const dull = 16000 * Math.pow(0.42, clip(snow * 0.8 + white * 0.25 + 1.15 * mute, 0, 1.9)), wet = polar > 0.5 ? 1.45 : mix(1, 0.45, mute); if (Math.abs(wet - (T.wet || 1)) > 0.06 && t > (T.numb || 0)) { to(airW.gain, wet, 1.5); T.wet = wet; } if (Math.abs(dull - (T.dull || 16000)) > 600) { to(hush.frequency, dull, 0.8); T.dull = dull; }
      /* pause: the world and its music hold still, only the interface can be heard */
      if (live !== T.live) { T.live = live; for (const b of [B.near, B.far]) to(b.gain, live ? 1 : 0, live ? 0.25 : 0.06); if (!live) for (const v of V) if (v.bus !== 'ui') end(v, 0.07); }

      /* everyone who can be heard one by one */
      const few = thin * (on.s && numb > 0.6 ? L : 0), birdN = few * calmNow * dry * (1 - 0.7 * snow) * ease(0.24, 0.6, n) * clip((c.wood + c.grass * 0.4 + c.village * 0.35 + c.high * 0.12 + c.jungle * 0.5) * 1.5, 0, 1) * (dawn * 4.6 + day * 2.6 + dusk * 3 + (s === 0 ? night * 1.6 : 0)) * [1.15, 0.85, 0.6, 0.5][s] * (1 - ease(0.55, 1.02, frost));
      { const L1 = cast.vogel || (cast.vogel = []); for (let i = L1.length - 1; i >= 0; i--) if (t > L1[i].till || L1.length > birdN + 0.8 || L1[i].b.w(c) < 0.012) L1.splice(i, 1); if (L1.length < Math.round(birdN) && R() < dt * 1.6) { const b = newBird(c, t); if (b) crew('vogel', L1.length + 1, t, () => b); } }
      for (const r in DIRECT) { const m = +A1[r] || 0; crew(r, few * small > 0.04 && m ? Math.max(1, Math.min(3, Math.sqrt(m) * 1.1) * Math.min(1, few * 1.4)) : 0, t); } const show = typeof SHOW !== 'undefined' && SHOW.acts || {}, walk = A1.walk === undefined ? show[1] | 0 : A1.walk, hook = A1.fish === undefined ? show[9] | 0 : A1.fish, snowy = q.wit === undefined ? frost > 0.5 || c.ice > 0.6 : cover > 0.5; let me = 0, mine = snowy; try { if (typeof App !== 'undefined' && App.followId && App.followKind !== 'animal') { const p = S.pById.get(App.followId); me = p ? (p.act === 1 && !p.inside ? 1 : -1) : 0; if (me > 0 && q.wit !== undefined) { const i = (p.y | 0) * G.W + (p.x | 0); mine = coldAt(i, typeof localWinter === 'function' ? localWinter(i, +I.frost || 0) : +I.frost || 0) > 0.03; } } } catch (e) { /* nobody is followed */ }
      { const k = on.s && L && calmNow && (me > 0 ? mine : snowy) && sp <= 3 && n > 0.78 ? (me > 0 ? 1 : Math.min(me < 0 ? 1 : 2, walk)) : 0, C = crew('stap', k, t, () => ({ pace: between(0.9, 1.12) })); if (C[0]) { C[0].me = me > 0; if (me > 0) { C[0].pan = 0; C[0].far = 0; } } } { const C = crew('wak', few * small > 0.2 && hook && +I.frost > 0.9 && (T.hole || A1.fish !== undefined) ? 1 : 0, t, () => ({ next: t + between(0.5, 4) })); if (C[0] && T.hole) Object.assign(C[0], T.hole); }
      crew('mob', few * small > 0.1 && mob > 1 ? clip(mob / 4, 1, 3) : 0, t); crew('kind', few * small > 0.1 && A1.play ? Math.min(2, Math.ceil(A1.play / 3)) : 0, t); crew('zwaard', few * small > 0.05 && fight ? Math.min(3, Math.ceil(fight / 4)) : 0, t);
      crew('draak', few * small > 0.05 && An.draak ? 1 : 0, t); if (on.s && live && few * small > 0.02 && calmNow) animals(t, An, W, I, few); const wild = (c.wood + c.high + c.ice) > 0.35 && s >= 2 ? 1 : 0, known = typeof SPEC !== 'undefined'; if (!An.wolf && wild && night > 0.7 && few > 0.7 && R() < dt * 0.011) from('wolf', { pan: between(-0.8, 0.8), far: 1, v: -1 }, t + 0.1, -18, W, { far: 1, rate: between(0.9, 1.1) });
      crew('uil', !An.uil && !An.sneeuwuil && few * night > 0.55 && calmNow && c.wood > 0.1 && n > 0.3 && !(s === 0 && c.wood > 0.3 && cast.vogel.length) ? 1 : 0, t, () => ({ next: t + between(1, 8) })); crew('kikker', few * night > 0.4 && calmNow && s < 2 && c.meer + c.marsh + c.stroom > 0.02 && c.ice < 0.3 ? clip((c.meer + c.marsh * 2 + c.stroom * 0.6) * 14, 1, 4) * ease(0.42, 0.8, n) : 0, t); crew('meeuw', !known && !An.meeuw && few * day > 0.4 && coast && calmNow && n > 0.28 ? (storm > 0.4 ? 0 : 1 + (c.sea > 0.2 ? 1 : 0)) : 0, t, () => ({ next: t + between(0.5, 6) })); crew('donder', storm > 0.3 && live && on.s ? 1 : 0, t, () => ({ next: t + between(0.8, 5) })); crew('vonk', few && flames && small > 0.1 ? clip(flames / 8, 1, 3) : 0, t);
      if (on.s) for (const r in cast) if (cast[r].length && DO[r]) run(r, t, (a, at) => DO[r](a, at, W));

      /* now and then */
      if (few > 0.7 && calmNow) {
        const once = (rate, f) => { if (R() < dt * rate) f(); }, solo = (name, v, db, o) => play(name, v, Object.assign({ at: t + 0.05, db, bus: 'far', pri: 3, pan: between(-0.8, 0.8) }, o));
        if (typeof Birds === 'undefined' && s === 2 && n > 0.12 && n < 0.9 && t - T.goose > 45 && day + dusk > 0.5 && c.heat < 0.4) once(0.03, () => { T.goose = t; const dir = R() < 0.5 ? 1 : -1, len = between(9, 13), m = 12 + ((R() * 9) | 0); T.flock = []; for (let i = 0; i < m; i++) { const u = (i + R() * 0.8) / m; T.flock.push([t + 0.3 + u * len, dir * (u * 2 - 1) * 0.95, -15 - 13 * Math.pow(Math.abs(u * 2 - 1), 1.5) + between(-3, 1), 'gans']); } });
        if (typeof Birds !== 'undefined' && on.s) { if (!Birds.length) T.kind = null; else { if (!T.kind) T.kind = coast && c.sea > 0.1 ? (R() < 0.6 ? 'meeuw' : '-') : s === 2 ? (R() < 0.7 ? 'gans' : '-') : R() < 0.3 ? 'mus' : '-'; if (T.kind !== '-') { const w = (typeof innerWidth !== 'undefined' && innerWidth || 390) / z / 2, rate = T.kind === 'gans' ? 0.42 : T.kind === 'meeuw' ? 0.07 : 0.12; for (const b of Birds) if (R() < dt * rate) { const p = (b.x - (+I.x || 0)) / w; if (Math.abs(p) < 1.5) play(T.kind, pickv(BANK[T.kind].n), { at: t + 0.03 + R() * 0.15, db: (T.kind === 'gans' ? -19 : -21) - 9 * p * p + 4 * (n - 0.5), pan: p * 0.9, rate: between(0.93, 1.08), bus: 'far', pri: 3 }); } } } }
        if (s < 2 && n > 0.72 && day > 0.6 && dry > 0.7 && c.grass + c.wood * 0.4 > 0.2) once(0.045, () => { const p = R() < 0.5 ? 0.9 : -0.9; solo('hommel', pickv(2), -21, { pan: p, glide: -p, len: 3, bus: 'near', rate: between(0.92, 1.1) }); });
        if (c.high > 0.3 && day > 0.6 && n < 0.85 && n > 0.2) once(0.014, () => solo('arend', 0, -21, { rate: between(0.92, 1.05) })); if (mute > 0.55 && n > 0.2) once(0.022 + 0.033 * clip(c.vast * 4, 0, 1), () => { const v = R() < 0.45 ? 0 : R() < 0.6 ? 1 : 2; solo('ijskreun', v, [-24, -27, -23][v] - 4 * R(), { rate: between(0.75, 1.1) }); }); if (c.wood > 0.25 && n > 0.45) { if (mute < 0.3) once(0.03 * g, () => solo('rustle', pickv(2), -23, { bus: 'near' })); once((0.02 + 0.06 * storm) * g, () => solo('creak', pickv(3), -26, { rate: 0.62 })); }
        if (c.stroom + c.meer + c.marsh * (1 - mute) > 0.03 && n > 0.6) once(0.06, () => solo(R() < 0.75 ? 'drip' : 'splash', pickv(3), -24, { bus: 'near' })); if (c.lava > 0.01 && n > 0.4) once(0.4, () => solo('sis', pickv(2), -21, { rate: between(0.6, 0.9) }));
      }
      if (T.flock) { while (T.flock.length && T.flock[0][0] < t + 0.3) { const f = T.flock.shift(); if (live && on.s) play(f[3], pickv(2), { at: f[0], db: f[2], pan: f[1], rate: between(0.93, 1.09), bus: 'far', pri: 3 }); } if (!T.flock.length) T.flock = null; }

      /* a village keeps the hours: a cock at dawn, a bell at prayer, humming */
      if (few && n > 0.36 && c.village > 0.04) {
        const cross = x => T.hour >= 0 && T.hour < x && h >= x && h - T.hour < 5;
        if (cross(5.8) && t - T.cock > 24 && polar < 0.4 && (An.kip || !known) && R() < 0.9) { T.cock = t; play('haan', 0, { at: t + 0.1, db: -20 + 5 * small, pan: between(-0.6, 0.6), rate: between(0.95, 1.05), bus: 'far', pri: 4 }); if (R() < 0.5) play('haan', 0, { at: t + 2.6, db: -27 + 5 * small, pan: between(-0.8, 0.8), rate: between(0.86, 0.95), bus: 'far', pri: 3 }); }
        if (!(dom && sp <= 3) && (cross(6.6) || cross(17.4) || (T.pray < 3 && A1.pray >= 3)) && t - T.bell > 22 * Math.max(1, Math.sqrt(sp))) { T.bell = t; const m = sp > 2 ? 2 : h > 12 ? 5 : 3, r = Math.pow(2, ((((M.root + 7 - 63) % 12) + 12) % 12 - (((M.root + 7 - 63) % 12 + 12) % 12 > 6 ? 12 : 0)) / 12); for (let i = 0; i < m; i++) play('klok', 0, { at: t + 0.1 + i * 1.75, db: -19 + 7 * small - (i ? 0 : 1), rate: r, pan: 0.3, bus: 'far', pri: 5 }); }
        if (A1.pray >= 2 && small > 0.15 && t - (T.hum || -99) > 8) { T.hum = t; swell('koor', up(M.root), 0, -24 + 5 * small, 1.4, 5.2, 1.3, { bus: 'far', now: 0, pri: 4 }); swell('koor', up(M.root) + 7, 0.6, -26 + 5 * small, 1.4, 4.8, 1.3, { bus: 'far', pan: 0.3, now: 0, pri: 4 }); }
      }
      /* the great bell takes the place of the small one. An hour lasts three seconds, so it cannot strike every hour: always at noon, at 1x also in the morning or the evening */
      if (dom && on.s && L && n > 0.2 && sp <= 3 && T.hour >= 0) for (const x of sp < 1.5 ? [6, 12, 18] : [12]) if (T.hour < x && h >= x && h - T.hour < 5 && t - T.bell > (x === 12 && sp < 1.5 ? 17 : 32)) {
        T.bell = t; const deep = Math.pow(2, ((((M.root - 63) % 12) + 12) % 12 - 12) / 12) * (M.root % 12 < 3 ? 1 : 0.94), m = x === 12 ? 5 : 3, g = -13.5 + 5 * ease(0.2, 0.7, n) - 8 * dom.far; for (let i = 0; i < m; i++) { play('klok', 0, { at: t + 0.1 + i * 2, db: g - (i ? 0 : 1), rate: deep, pan: dom.pan, bus: 'far', pri: 5 }); if (i && x === 12) play('klok', 0, { at: t + 1.08 + i * 2, db: g - 7, rate: deep * 1.4983, pan: dom.pan, bus: 'far', pri: 4 }); }
      }
      T.hour = h; T.pray = +A1.pray || 0;

      T.mild = I.mild; if (age) { const w = typeof S !== 'undefined' ? S : 0; if (T.world !== w || !T.ageK) { T.world = w; T.ageK = age; } else if (age !== T.ageK && live && on.s) turn(age); }
      if (on.s) try { prayers(); } catch (e) { /* then without */ }
      if (typeof App !== 'undefined' && App && App.tool && App.tool.k !== T.tool) { T.tool = App.tool.k; for (const [re, L] of READY) if (re.test(String(T.tool))) prepare(L); }
      if (t - T.raceAt > 2) try { T.hole = null; if (hook && +I.frost > 0.9 && A1.fish === undefined && typeof iceAt === 'function') { const w = (typeof innerWidth !== 'undefined' && innerWidth || 390) / z / 2, v = (typeof innerHeight !== 'undefined' && innerHeight || 844) / z / 2; for (const p of S.people) if (p.act === 9 && !p.path && !p.inside && p.gi && Math.abs(p.x - I.x) < w && Math.abs(p.y - I.y) < v && iceAt(p.gi)) { T.hole = { pan: (p.x - I.x) / w * 0.85, far: clip(Math.hypot((p.x - I.x) / w, (p.y - I.y) / v) * 0.8, 0, 1) }; break; } } } catch (e) { T.hole = null; }
      if (t - T.raceAt > 2) try { dom = I.cathedral ? { pan: 0.3, far: 0.2 } : null; const w = typeof S !== 'undefined' && S; if (w && w.towns && I.x !== undefined && n > 0.2 && typeof doneAll === 'function') { const R1 = Math.max(9, 460 / z); let b = 1.1; for (const q of w.towns) { const d = Math.hypot(q.x - I.x, q.y - I.y) / R1; if (d < b) { const k = doneAll(q, 'temple').find(e => e.tier > 1 && e.prog >= 1); if (k) { b = d; dom = { pan: clip((k.x - I.x) / R1, -1, 1) * 0.8, far: clip(d, 0, 1) }; } } } } } catch (e) { dom = null; }
      /* what will be needed here soon is worked out in time, so that the first stroke of a bell or the first step in the snow is not lost */
      if (t - T.raceAt > 2 && live && on.s) prepare([...(n > 0.2 && (dom || n > 0.36 && c.village > 0.04) ? ['klok'] : []), ...(n > 0.6 && (cover > 0.5 && frost > 0.4 || snowy) ? ['sneeuwstap:0', 'sneeuwstap:1', 'sneeuwstap:2', 'sneeuwstap:3'] : []), ...(hook && +I.frost > 0.9 ? ['ijshak:0', 'ijshak:1', 'ijshak:2', 'splash:0'] : [])]);
      if (t - T.raceAt > 2) { T.raceAt = t; T.race = I.race === undefined ? T.race : I.race | 0; try { if (I.race === undefined && typeof S !== 'undefined' && S && S.towns) { let b = 900; for (const w of S.towns) { const d = (w.x - I.x) * (w.x - I.x) + (w.y - I.y) * (w.y - I.y); if (d < b) { b = d; T.race = w.race | 0; } } } } catch (e) { /* not that important */ } }
      musicTick(t, { live, age, season: s, night, desert: c.heat * (n > 0.2 ? 1 : 0.5), snow: c.ice, near: n, war: live && (I.war || fight > 1) && n > 0.3, feast: live && (A1.dance > 1 || (I.feast && I.acts === undefined)) && n > 0.42, race: T.race });
      M.quiet = clip(1 - 0.35 * small * clip(c.village * 2, 0, 1), 0.6, 1); if (M.want === 'kalm' && Math.abs((T.calm || 1) - M.quiet) > 0.04) { T.calm = M.quiet; to(B.calm.gain, M.quiet, 1.5); }
    }
    function set(s, m, tc = 0.12) { on.s = s ? 1 : 0; on.m = m ? 1 : 0; to(sw.snd.gain, on.s, tc); to(sw.sndW.gain, on.s, tc); to(sw.mus.gain, on.m, tc); to(sw.musW.gain, on.m, tc); }
    function stop() { for (const v of V) { end(v, 0.02); drop(v); } for (const k in beds) { try { beds[k].s.stop(); } catch (e) { /* fine */ } drop({ nodes: [beds[k].s, beds[k].g] }); } V = []; beds = {}; try { master.disconnect(); soft.disconnect(); } catch (e) { /* fine */ } }
    const stats = () => ({ voices: V.filter(v => v.at <= ctx.currentTime && v.end > ctx.currentTime).length, planned: V.filter(v => v.at > ctx.currentTime).length, beds: Object.keys(beds).map(k => k + ' ' + beds[k].v.toFixed(4)), cast: Object.keys(cast).filter(k => cast[k].length).map(k => k + ' ' + cast[k].length), made, player: M.st, piece: M.piece && M.piece.name + ' ' + M.piece.mode, pieces: M.n, root: M.root, store: store.made.size, mb: +(store.bytes / 1e6).toFixed(1), want: store.want.length });
    return { ctx, tick, fx, set, stop, stats, FX, V: () => V, M, on, last, T };
  }

  /* ================================================================== 3. what the game talks to */
  let ctx = null, E = null, dead = false, errors = 0, lastError = '', asked = false, born = -1e9, sOn = 1, mOn = 1, seenS, seenM, info = null, lastUpdate = -1e9, lastTick = -1e9, timer = 0, pumping = false, clockWas = -1, movedAt = 0, stuck = 0, nudged = 0, offTimer = 0, tried = 0;
  const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null, page = typeof document !== 'undefined' ? document : null;
  const quietly = p => { if (p && p.catch) p.catch(() => {}); };
  function fail(e) { errors++; lastError = String(e && e.stack || e).slice(0, 400); if (errors > 25 && !dead) { dead = true; try { if (timer) clearInterval(timer); timer = 0; if (E) E.stop(); if (ctx) quietly(ctx.close()); } catch (q) { /* silence is fine */ } E = null; ctx = null; } }
  /* sound may never break the game: whatever goes wrong in here stays in here */
  const safe = f => function (...a) { try { return dead ? undefined : f.apply(null, a); } catch (e) { fail(e); return undefined; } };

  /* only newer iPhones: 'ambient' plays along with your own music and is silent when the phone is on silent; with App.set.loud the game is heard then too, but other music stops */
  function session() { try { if (navigator.audioSession) { const t = typeof App !== 'undefined' && App && App.set && App.set.loud ? 'playback' : 'ambient'; if (navigator.audioSession.type !== t) navigator.audioSession.type = t; } } catch (e) { /* older phone */ } }
  /* After a phone call, another app with sound, the lock screen or other headphones an iPhone may leave a sound engine that never plays again, whatever it says about itself.
     So after such a moment the next touch simply builds a new one. The sounds that were already made are kept, so nobody notices. */
  let fresh = false, hidAt = 0, tryAt = 0;
  function renew() { const old = ctx; if (E) E.stop(); E = null; ctx = null; fresh = false; tryAt = 0; stuck = nudged = 0; try { quietly(old.close()); } catch (e) { /* it was broken anyway */ } }
  function start() {   // only from a touch, iOS insists
    if (ctx || dead || !AC || !(sOn || mOn)) return;
    session();
    try { ctx = new AC({ latencyHint: 'balanced' }); } catch (e) { ctx = new AC(); }
    E = engine(ctx, { lazy: 1 }); E.set(sOn, mOn, 0.3); born = movedAt = clock(); clockWas = -1; stuck = 0; const sr = baseRate(ctx); for (const [n, v] of FIRST) { const key = sr + '/' + n + '/' + v; if (!store.made.has(key)) store.want.push([key, sr, n, v]); }
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 32, ctx.sampleRate); s.connect(ctx.destination); s.start(0);
  }
  function wake(hand) {
    if (!asked || dead || !(sOn || mOn) || (page && page.hidden)) return; const now = clock();
    if (ctx && hand === true) { if (ctx.state === 'running') tryAt = 0; else if (!tryAt) tryAt = now; if (fresh || stuck > 1 || (tryAt && now - tryAt > 450) || ctx.state === 'closed') renew(); }
    if (!ctx) { start(); if (ctx) ctx.onstatechange = safe(() => { if (ctx && ctx.state === 'interrupted') fresh = true; }); } if (!ctx) return; if (ctx.state !== 'running') quietly(ctx.resume()); if (!timer) timer = setInterval(beat, 250);
  }
  function sleep() { hidAt = clock(); if (timer) { clearInterval(timer); timer = 0; } if (ctx && ctx.state === 'running') quietly(ctx.suspend()); }
  /* after a phone call or the lock screen an iPhone sometimes says "running" while its clock stands still. First a nudge, then on the next touch a new context */
  function watch(now) {
    if (ctx.state !== 'running') { movedAt = now; if (now - tried > 2000 && !(page && page.hidden) && (sOn || mOn)) { tried = now; quietly(ctx.resume()); } return; } if (ctx.currentTime !== clockWas) { clockWas = ctx.currentTime; movedAt = now; stuck = 0; nudged = 0; return; }
    if (now - movedAt > 1500 && !nudged) { nudged = now; stuck = 1; const c = ctx; const p = c.suspend(); if (p && p.then) p.then(() => c.resume()).catch(() => {}); } else if (nudged && now - nudged > 2500) stuck = 2;
  }
  const beat = safe(() => { if (!ctx || !E) return; const now = clock(); watch(now); prefs(); pump(); if (ctx.state === 'running' && now - lastUpdate > 700 && now - lastTick > 180) { lastTick = now; E.tick(Object.assign({ zoom: 2, hour: 9, season: 0, water: 0.4, speed: 1 }, info, info && now - lastUpdate > 3000 ? { paused: true } : null)); } });
  function pump() { if (pumping || !(store.want.length || store.busy)) return; pumping = true; const go = safe(() => { pumping = false; if (ctx && work(ctx, 5)) { pumping = true; setTimeout(go, 30); } }); setTimeout(go, 15); }
  function prefs() { const o = typeof App !== 'undefined' && App && App.set; if (!o || (o.sound === seenS && o.music === seenM)) return; seenS = o.sound; seenM = o.music; set(o.sound === undefined ? 1 : o.sound, o.music === undefined ? 1 : o.music); }
  function set(s, m) {
    sOn = s ? 1 : 0; mOn = s && m ? 1 : 0; if (offTimer) { clearTimeout(offTimer); offTimer = 0; } if (E) E.set(sOn, mOn); if (sOn || mOn) { if (asked) wake(); } else if (ctx) offTimer = setTimeout(safe(() => { offTimer = 0; if (!sOn && !mOn) sleep(); }), 900);
  }

  const api = {
    /* call on the first touch; harmless to call on every touch */
    unlock: safe(() => { asked = true; prefs(); wake(true); pump(); }),
    /* after the choice 'also when the phone is on silent' changed */
    loud: safe(() => { session(); fresh = true; wake(true); }),
    /* call about five times a second with what is in view */
    update: safe(i => { info = i || info; const now = clock(); lastUpdate = now; prefs(); if (!E || ctx.state !== 'running' || now - lastTick < 90) return; lastTick = now; E.tick(info); }),
    /* a single event. distance 0..1, strength around 1, pan -1..1 (optional). Unknown kinds are ignored */
    fx: safe((kind, distance, strength, pan) => { if (!E || !sOn || (ctx.state !== 'running' && clock() - born > 1500)) return false; return E.fx(kind, distance, strength, pan); }),
    set: safe((s, m) => { set(s, m); }),
    /* a short tour of the events; returns their names */
    test: safe((list, gap = 1500) => { api.unlock(); const L = Array.isArray(list) ? list : list ? [list] : ['tap', 'open', 'pick', 'drop', 'spawn', 'bless', 'whisper', 'news', 'crown', 'hero', 'peace', 'gold', 'fall', 'splash', 'bolt', 'dragon', 'war', 'eclipse', 'volcano']; L.forEach((k, i) => setTimeout(() => api.fx(k, 0, 1), 250 + i * gap)); return L; }),
    /* for looking inside */
    stats: () => { try { return Object.assign({ state: ctx ? ctx.state : 'none', time: ctx ? ctx.currentTime : 0, sound: sOn, music: mOn, stuck, errors, lastError }, E ? E.stats() : null); } catch (e) { return { state: 'broken', errors, lastError }; } },
    _: { synth, rng, hz, BANK, calmPiece, dancePiece, warPiece, SCALE, engine, store, work, FIRST, live: () => ({ ctx, E }) },
  };
  if (page && page.addEventListener) {
    const touch = safe(() => { if (asked) wake(true); }); for (const k of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(k, touch, { capture: true, passive: true });
    page.addEventListener('visibilitychange', safe(() => { if (page.hidden) sleep(); else { if (hidAt && clock() - hidAt > 4000) fresh = true; wake(); } })); if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', safe(() => { fresh = true; })); window.addEventListener('pagehide', safe(sleep)); window.addEventListener('pageshow', safe(wake)); window.addEventListener('focus', safe(wake));
  }
  return api;
})();
if (typeof window !== 'undefined') window.Sound = Sound;
