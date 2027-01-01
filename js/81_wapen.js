'use strict';
/* Coats of arms of the royal houses (js/39_huizen.js). houseShield(house, its number, or arms, size) = a picture for a screen, shieldArt(arms) = the same as a canvas.
   Every people has its own shape of shield. The sign is a picture of the interface (js/80_icons.js), or an animal of the game when there is no picture of it */
const Wapen = (() => {
  const W = 30, H = 34, c = 14.5;
  /* how wide half the shield is in row y, per people: a knight's shield, a leaf, a cut plate, a hacked round one, an egg */
  const VORM = [
    y => y < 1 ? 0 : y < 17 ? 13.5 : 13.5 * Math.sqrt(Math.max(0, 1 - ((y - 17) / 16.2) ** 2)), y => 14 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow((y + 0.5) / H, 0.82))), 0.62), y => y < 1 || y > 32 ? 0 : Math.min(13.5, 8.5 + (y - 1) * 1.2, 7 + (32 - y) * 0.95),
    y => { const d = (y - 16.5) / 15.6; return Math.abs(d) > 1 ? 0 : 14.2 * Math.sqrt(1 - d * d) + [0, -0.9, 0.6, -1.3, 0.4, -0.5, 0.8][(y * 5 + 2) % 7]; }, y => { const d = y < 19 ? (y - 19) / 18 : (y - 19) / 14; return Math.abs(d) > 1 ? 0 : 13.8 * Math.pow(1 - d * d, 0.56); },
  ];
  const memo = new Map();
  /* the sign as rows of '#', '+', '-', 'w' and '.', and whether it is a line drawing */
  function teken(name) {
    let q = memo.get(name); if (q) return q; if (hasIcon(name)) q = { r: iconRows(name), lijn: 1 };
    else {
      const s = typeof SPEC !== 'undefined' && SPEC[name], at = typeof GL !== 'undefined' && GL.atlas, z = s && at && at.px && (at.R['a_' + name + '_' + ({ zwaluw: 'fly_0', arend: 'fly_0', walvis: 'w1' }[name] || (s.fly ? 'sit' : 'w0'))] || at.R['a_' + name + '_w0']); if (!z) return { r: iconRows('kroon'), lijn: 1 };
      const [x0, y0, w, h] = z, V = [], L = []; for (let y = 0; y < h; y++) { V.push([]); for (let x = 0; x < w; x++) { const i = ((y0 + y) * at.W + x0 + x) * 4, l = at.px[i + 3] < 110 ? -1 : at.px[i] * 0.3 + at.px[i + 1] * 0.59 + at.px[i + 2] * 0.11; V[y].push(l); if (l >= 0) L.push(l); } }
      L.sort((a, b) => a - b); const lo = L[(L.length * 0.04) | 0] || 0, hi = Math.max(lo + 30, L[(L.length * 0.97) | 0] || 255); q = { r: V.map(r => r.map(l => l < 0 ? '.' : l < lo + (hi - lo) * 0.24 ? '#' : l < lo + (hi - lo) * 0.56 ? '+' : l < lo + (hi - lo) * 0.86 ? '-' : 'w').join('')), lijn: 0 };
    }
    /* without the empty edges */
    let a = 99, b = 0, t = 99, o = 0; q.r.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') { a = Math.min(a, x); b = Math.max(b, x); t = Math.min(t, y); o = Math.max(o, y); } }); q.r = q.r.slice(t, o + 1).map(r => r.slice(a, b + 1)); memo.set(name, q); return q;
  }
  function kunst(arms, race, k = 3) {
    const cv = document.createElement('canvas'), x = cv.getContext('2d'), F = arms.field, I = arms.ink, D = '#0b1020', vorm = VORM[race] || VORM[0], on = (i, j) => j >= 0 && j < H && Math.abs(i - c) <= vorm(j); cv.width = W * k; cv.height = H * k; const dot = (i, j, v) => { x.fillStyle = v; x.fillRect(i * k, j * k, k, k); };
    const rand = Thema.donker ? hexMix(F, '#f5ead0', 0.7) : hexMix(F, D, 0.74), glans = hexMix(F, '#ffffff', 0.38), schaduw = hexMix(F, D, 0.24);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (!on(i, j)) continue; const e = !on(i - 1, j) || !on(i + 1, j) || !on(i, j - 1) || !on(i, j + 1), e2 = !e && (!on(i - 2, j) || !on(i, j - 2)), e3 = !e && (!on(i + 2, j) || !on(i, j + 2)); dot(i, j, e ? rand : e2 ? glans : e3 ? schaduw : F); }
    const q = teken(arms.icon), h = q.r.length, w = q.r[0].length, s = Math.max(w, h) < 11 ? 2 : Math.min(1, 19 / w, 19 / h), w1 = Math.round(w * s), h1 = Math.round(h * s), X = Math.round(c + 0.5 - w1 / 2), Y = Math.round((race === 4 ? 18 : race === 0 ? 14.5 : 16.5) - h1 / 2);
    const P = q.lijn ? { '#': I, '+': hexMix(I, F, 0.35), '-': hexMix(I, F, 0.68), w: hexMix(F, '#ffffff', 0.25) } : { '#': hexMix(I, D, 0.62), '+': hexMix(I, D, 0.22), '-': hexMix(I, '#ffffff', 0.1), w: hexMix(I, '#ffffff', 0.45) };
    for (let j = 0; j < h1; j++) for (let i = 0; i < w1; i++) { const v = P[q.r[Math.min(h - 1, Math.floor((j + 0.5) / s))][Math.min(w - 1, Math.floor((i + 0.5) / s))]]; if (v && on(X + i, Y + j) && on(X + i - 1, Y + j) && on(X + i + 1, Y + j)) dot(X + i, Y + j, v); } return cv;
  }
  const van = h => { const q = typeof h === 'number' ? houseInfo(h) : h && h.arms ? h : h && h.a ? houseInfo(h.id) : null; return q || { race: 0, arms: { field: '#a7b0c2', ink: '#f6f3ea', icon: 'kroon' } }; };
  return { kunst, schild(h, size = 28) { const q = van(h), a = q.arms; return picEl(`w/${q.race}/${a.field}${a.ink}${a.icon}`, () => kunst(a, q.race).toDataURL(), Math.round(size * W / H), size, 'ic sh'); } };
})();
const houseShield = (h, size) => Wapen.schild(h, size), shieldArt = (arms, race, k) => Wapen.kunst(arms, race, k);
