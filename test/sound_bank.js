// node test/sound_bank.js [outdir] [regex] : renders every sound of the synthesiser (no browser needed) to WAV and measures the time it takes
const fs = require('fs'), path = require('path');
const out = process.argv[2] || '/tmp/snd', re = new RegExp(process.argv[3] || '.'), SR = +(process.argv[4] || 48000);
const Sound = new Function(fs.readFileSync(path.join(__dirname, '..', 'js', '70_sound.js'), 'utf8') + ';return Sound;')();   // not in a vm context: that makes Math very slow
const { synth, rng } = Sound._; fs.mkdirSync(out, { recursive: true });
function wav(file, chs, sr) { const n = chs[0].length, c = chs.length, b = Buffer.alloc(44 + n * c * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 4, 28); b.writeUInt16LE(c * 4, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * c * 4, 40); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeFloatLE(chs[k][i], 44 + (i * c + k) * 4); fs.writeFileSync(file, b); }
const run = g => { if (g && g.next) { let q = g.next(), worst = 0; while (!q.done) { const t = performance.now(); q = g.next(); worst = Math.max(worst, performance.now() - t); } return [q.value, worst]; } return [g, 0]; };
const S = { 1: synth(SR), 2: synth(SR / 2), 4: synth(SR / 4) }, B = Sound._.BANK, rows = []; let total = 0, mem = 0;
const seed = s => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h; };
for (const kind of ['one', 'note', 'loop']) for (const name in S[1][kind]) {
  if (!re.test(name)) continue; const d = B[name] || {}, q = d.q || 1, vs = kind === 'note' ? (d.m || [57]) : kind === 'loop' && d.m ? d.m : [...Array(d.n || 1).keys()];
  let ms = 0, slice = 0, sec = 0, pk = 0; for (const v of vs) { const r = rng(seed(name + v)), t = performance.now(); let [y, w] = run(kind === 'one' ? S[q].one[name](v, r) : kind === 'note' ? S[q].note[name](v, r) : S[q].loop[name](r, v)); ms += performance.now() - t; slice = Math.max(slice, w); if (!Array.isArray(y)) y = [y]; sec = y[0].length / (SR / q); mem += y.length * y[0].length * 4; for (const c of y) for (const a of c) { if (!(Math.abs(a) < 1e6)) throw new Error('bad number in ' + name); pk = Math.max(pk, Math.abs(a)); } wav(path.join(out, `${kind}_${name}_${v}.wav`), y, SR / q); }
  total += ms; rows.push([kind, name, vs.length, sec.toFixed(2) + 's', 'q' + q, 'peak ' + pk.toFixed(2), ms.toFixed(0) + ' ms', slice ? 'slice ' + slice.toFixed(0) : ''].join('\t'));
}
if (re.test('room')) { const t = performance.now(), y = S[1].room(rng(5)); total += performance.now() - t; wav(path.join(out, 'room.wav'), y, SR); mem += y[0].length * 8; }
console.log(rows.join('\n')); console.log('total', total.toFixed(0), 'ms', (mem / 1e6).toFixed(1), 'MB');
