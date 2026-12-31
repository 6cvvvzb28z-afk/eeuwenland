'use strict';
/* Fireworks as a gift: for a while rockets go up over a village. People come outside, look up and dance; the animals do not like it at all.
   S.vuurw = [{ x, y, r, t0, until }]. The rockets themselves are only drawn (69_vuurwerk.js) */
POWER_INFO.vuurwerk = { n: 'Vuurwerk', uitleg: 'Vuurpijlen boven een dorp. Iedereen komt naar buiten om te kijken. Het mooist in het donker.', reach: true, tel: ['mens kijkt omhoog', 'mensen kijken omhoog'], leeg: 'Er kijkt niemand, maar mooi is het wel.' };
if (typeof POWER_RING !== 'undefined') POWER_RING.vuurwerk = R => byReach(R, [3.5, 5, 8, 13, 20]);
JOY.vuurwerk = { ring: 12, w: [6, 0, 3, 3, 4], tell: 0.3, doe: 'keek naar het vuurwerk boven het dorp' };
POWER.vuurwerk = (x, y, R, t) => {
  const r = byReach(R, [3.5, 5, 8, 13, 20]), v = clamp(tempo(), 1, 8); (S.vuurw || (S.vuurw = [])).push({ x, y, r, t0: S.time, until: S.time + (14 + r * 0.7) * v }); if (S.vuurw.length > 12) S.vuurw.shift();
  let n = 0; near(x, y, r + 9, false, p => { if (!p.army) p.mood = Math.min(100, p.mood + 7); n++; }); if (n) joyNear(x, y, r + 9, 'vuurwerk', 90); near(x, y, r + 5, true, a => { if (a.k !== 'draak' && chance(0.6)) scare(a, x, y); });
  const q = t || townsIn(x, y, Math.max(7, r))[0]; if (q && fresh('vuurwerk' + q.id, 5)) addLog('ster', `Boven ${q.name} gaan vuurpijlen de lucht in. Niemand weet wie ze afsteekt`, x, y, 2); return n || -1;
};
TICKS.push(() => { const L = S.vuurw; if (L && L.length && L[0].until < S.time) S.vuurw = L.filter(w => w.until > S.time); });
