// Touch areas, measured the way a finger meets them: every point of the screen is asked who would get a tap there.
//   node test/ui_reach.js [874x402] [402x874] [scherm ...]     default: lying down, all screens      FOTO=1 = a picture of every screen
// Rules: every touch area at least 44x44 points (close and back 48), 8 points between areas that do not belong to one row of tiles,
// nothing to tap within 22 points of the top and bottom edge lying down (iOS keeps those for its own swipes; upright 14),
// nothing under the round corners of the glass, and the middle of a cross at least 44 points from the top edge.
const { spawnSync } = require('child_process'), A = process.argv.slice(2), sizes = A.filter(a => /^\d+x\d+k?$/.test(a)), only = A.filter(a => !/^\d+x\d+k?$/.test(a));
if (!process.env.RAAK) { let bad = 0; for (const s of sizes.length ? sizes : ['874x402']) { const [w, h] = s.replace('k', '').split('x'); const r = spawnSync(process.execPath, [__filename, ...only], { env: Object.assign({}, process.env, { RAAK: '1', W: w, H: h, SAFE: '1', STROOK: s.endsWith('k') ? '1' : '', DPR: '1', JAREN: process.env.JAREN || '61' }), encoding: 'utf8', maxBuffer: 1 << 26 }); console.log(`== ${s}\n${r.stdout.split('\n').filter(l => l && !/sprite/.test(l)).join('\n')}${r.stderr ? '\n' + r.stderr.slice(0, 1500) : ''}`); if (r.status) bad++; } process.exit(bad ? 1 : 0); }
const { open, W, H } = require('./ui_shot.js');
/* the picture a finger has of the screen */
const MEET = `(() => {
  const W = innerWidth, H = innerHeight, D = 2, R = 58, EDGE = W > H ? 22 : 14, own = new Map(), hit = e => e && e.closest ? e.closest('#ui button, #ui [role=slider], #ui .slid, #ui .baan, #ui input') : null;
  const out = (x, y) => { if ((x >= R && x <= W - R) || (y >= R && y <= H - R)) return false; const cx = x < R ? R : W - R, cy = y < R ? R : H - R; return Math.hypot(x - cx, y - cy) > R - 4; };
  for (let y = 1; y < H; y += D) for (let x = 1; x < W; x += D) { const e = hit(document.elementFromPoint(x, y)); if (!e) continue; let o = own.get(e); if (!o) own.set(e, o = { e, l: x, t: y, r: x, b: y, hoek: 0 }); if (x < o.l) o.l = x; if (x > o.r) o.r = x; if (y < o.t) o.t = y; if (y > o.b) o.b = y; if (out(x, y)) o.hoek++; }
  const L = [...own.values()], name = e => ((e.className && e.className.baseVal === undefined ? e.className : e.tagName) + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 26) + '"').replace(/\\s+/g, ' ');
  /* cut by the edge of a list that scrolls: not a size of its own */
  const cut = e => { const r = e.getBoundingClientRect(); for (let q = e.parentElement; q && q.id !== 'ui'; q = q.parentElement) { const s = getComputedStyle(q); if (/auto|scroll|hidden/.test(s.overflowX + s.overflowY)) { const z = q.getBoundingClientRect(); if (r.left < z.left - 1 || r.right > z.right + 1 || r.top < z.top - 1 || r.bottom > z.bottom + 1) return true; } } return false; };
  /* one row of tiles: the same parent and the same kind of button */
  const kind = e => (e.className + '').split(' ').filter(c => !/^(aan|druk|vnu|straks|hoek|hoek4|vers|ask|klopt|blij|droef|erg|lang|in1|uit|tnu)$/.test(c)).slice(0, 1).join(), row = (a, b) => a.parentElement === b.parentElement && kind(a) === kind(b) && a.tagName === b.tagName;
  const o = { klein: [], rand: [], hoek: [], dicht: [], kruis: [], rij: 0, n: L.length };
  for (const q of L) { q.w = q.r - q.l + D; q.h = q.b - q.t + D; const e = q.e, min = e.matches('.sluit, .back, .terugb') ? 48 : 44, c = cut(e); if (!c && (q.w < min - 0.5 || q.h < min - 0.5)) o.klein.push(name(e) + ' ' + q.w + 'x' + q.h + (min === 48 ? ' (moet 48)' : '')); if (q.t - 1 < EDGE || q.b + 1 > H - EDGE) o.rand.push(name(e) + (q.t - 1 < EDGE ? ' boven ' + (q.t - 1) : ' onder ' + (H - q.b - 1))); if (q.hoek) o.hoek.push(name(e)); if (e.getAttribute('aria-label') === 'Sluiten') { const r = e.getBoundingClientRect(); if (r.top + r.height / 2 < 44) o.kruis.push('midden van het kruisje op ' + Math.round(r.top + r.height / 2)); } }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue; const dx = Math.max(0, a.l - b.r - D, b.l - a.r - D), dy = Math.max(0, a.t - b.b - D, b.t - a.b - D), g = dx && dy ? Math.hypot(dx, dy) : Math.max(dx, dy); if (g >= 8) continue; if (row(a.e, b.e)) { o.rij++; continue; } o.dicht.push(name(a.e) + ' <' + Math.round(g) + '> ' + name(b.e)); }
  return o; })()`;
(async () => {
  const T = await open(); await T.grown(); await T.ev('AGES_LIVE=true; App.paused=true; UI.clearNews(); if (S.pleas) S.pleas.length = 0'); let bad = 0, n = 0, rows = 0, areas = 0; const tot = { klein: 0, rand: 0, hoek: 0, dicht: 0, kruis: 0 };
  const { V, put } = require('./ui_states.js');
  for (const k in V) { if (only.length && !only.includes(k)) continue; await T.ev(put(k)); await T.rest(700); n++; const o = await T.ev(MEET), out = []; areas += o.n; rows += o.rij;
    for (const [key, word] of [['klein', 'te klein'], ['rand', 'te dicht bij de rand'], ['hoek', 'onder de ronde hoek'], ['kruis', 'kruisje te hoog'], ['dicht', 'te dicht op elkaar']]) { const a = [...new Set(o[key])]; tot[key] += a.length; if (a.length) out.push(`${word}: ${a.slice(0, 9).join(' | ')}${a.length > 9 ? ' … en nog ' + (a.length - 9) : ''}`); }
    if (process.env.FOTO) await T.shot('r' + (W > H ? 'l' : 's') + '_' + k); bad += out.length; console.log(`${k.padEnd(12)} ${String(o.n).padStart(3)} raakvlakken  ${out.length ? '\n      ' + out.join('\n      ') : 'goed'}`); }
  console.log(`${n} schermen, ${areas} raakvlakken: ${tot.klein} te klein, ${tot.rand} te dicht bij de rand, ${tot.hoek} onder een hoek, ${tot.kruis} keer een kruisje te hoog, ${tot.dicht} te dicht op elkaar (en ${rows} keer buren in één rij tegels)`); await T.close(); process.exit(bad ? 1 : 0);
})();
