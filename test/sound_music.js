// node test/sound_music.js [n] [out.json] : checks the notes themselves (no audio): scales, clashes, leaps, density, silence, variety
const fs = require('fs'), path = require('path');
const Sound = new Function(fs.readFileSync(path.join(__dirname, '..', 'js', '70_sound.js'), 'utf8') + ';return Sound;')();
const { rng, calmPiece, dancePiece, warPiece } = Sound._, n = +(process.argv[2] || 200), out = process.argv[3];
const RING = { harp: 1.3, cel: 1.2, luit: 0.6 }, stat = {}, keep = []; let last = null, bad = 0; const seen = new Map(), pairs = {};
function flat(P) { const o = []; for (const e of P.ev) if (e.notes) for (const q of e.notes) o.push({ t: q[0], d: q[1], m: q[2], i: 'fluit', v: e.v * q[3], lead: 1 }); else if (e.m > 20) o.push({ t: e.t, d: Math.min(e.d || 1, RING[e.i] || 99), m: e.m, i: e.i, v: e.v, lead: e.p === 0.18 }); return o; }
for (let k = 0; k < n; k++) {
  const R = rng(1000 + k * 7), mood = { season: k % 4, night: k % 5 === 4 ? 1 : 0, desert: k % 11 === 10 ? 1 : 0, snow: 0, sad: k % 17 === 16 };
  const P = k % 10 === 7 ? dancePiece(R, k % 5, last) : k % 10 === 9 ? warPiece(R, last) : calmPiece(R, mood, last); if (P.name !== 'strijd') last = P;
  const N = flat(P), s = stat[P.name] || (stat[P.name] = { n: 0, len: 0, rest: 0, notes: 0, off: 0, clash: 0, clashT: 0, step: 0, leap: 0, big: 0, rep: 0, lo: 999, hi: 0, lead: 0, modes: {}, maxv: 0, poly: 0 });
  s.n++; s.len += P.len; s.rest += P.rest; s.notes += N.length; s.modes[P.mode] = (s.modes[P.mode] || 0) + 1;
  for (const a of N) { if (!P.sc.includes((((a.m - P.root) % 12) + 12) % 12) && a.i !== 'hoorn') s.off++; if (!(a.t >= -0.05) || !(a.m > 25 && a.m < 100) || !(a.v > 0 && a.v <= 1.01)) { bad++; console.log('strange note', P.name, JSON.stringify(a)); } s.maxv = Math.max(s.maxv, a.v); }
  // two notes a semitone (or minor ninth) apart that sound together for longer than a third of a second
  N.sort((a, b) => a.t - b.t); for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length && N[j].t < N[i].t + N[i].d; j++) { const d = Math.abs(N[i].m - N[j].m) % 12, o = Math.min(N[i].t + N[i].d, N[j].t + N[j].d) - N[j].t; if ((d === 1 || (d === 11 && Math.abs(N[i].m - N[j].m) < 14)) && o > 0.35 && Math.min(N[i].v, N[j].v) > 0.25) { s.clash++; s.clashT += o; const k = [N[i].i + (N[i].lead ? '*' : ''), N[j].i + (N[j].lead ? '*' : '')].sort().join('/'); pairs[P.name + ' ' + k] = (pairs[P.name + ' ' + k] || 0) + 1; } }
  const L = N.filter(a => a.lead); s.lead += L.length; for (let i = 1; i < L.length; i++) { const d = Math.abs(L[i].m - L[i - 1].m); if (!d) s.rep++; else if (d <= 2) s.step++; else if (d <= 5) s.leap++; else s.big++; } for (const a of L) { s.lo = Math.min(s.lo, a.m); s.hi = Math.max(s.hi, a.m); }
  const sig = L.slice(0, 8).map((a, i) => i ? a.m - L[0].m : 0).join(','); if (L.length > 5) seen.set(sig, (seen.get(sig) || 0) + 1); if (out && k < 24) keep.push({ name: P.name, mode: P.mode, len: P.len, N });
}
for (const k in stat) { const s = stat[k], mv = s.step + s.leap + s.big + s.rep || 1; console.log(k.padEnd(7), 'pieces', String(s.n).padStart(3), '| length', (s.len / s.n).toFixed(0) + 's rest', (s.rest / s.n).toFixed(0) + 's | notes/min', (s.notes / s.len * 60).toFixed(0), 'lead/min', (s.lead / s.len * 60).toFixed(0), '| outside scale', s.off, '| clashes/min', (s.clash / s.len * 60).toFixed(2), '| step', (s.step / mv * 100 | 0) + '% leap', (s.leap / mv * 100 | 0) + '% big', (s.big / mv * 100 | 0) + '% repeat', (s.rep / mv * 100 | 0) + '% | range', s.lo + '-' + s.hi, JSON.stringify(s.modes)); }
console.log('who rubs:', Object.entries(pairs).sort((a, b) => b[1] - a[1]).slice(0, 12).map(e => e.join(' ')).join(', '));
console.log('melodies that start the same:', [...seen.values()].filter(v => v > 1).length, 'of', seen.size, '| strange', bad); if (out) fs.writeFileSync(out, JSON.stringify(keep)); process.exit(bad ? 1 : 0);
