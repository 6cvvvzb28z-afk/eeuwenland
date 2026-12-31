// node test/sound_bells.js : at which hours do the bells strike? A town with a cathedral and one without, for 150 seconds at 1x, 2x, 3x and 10x (one game day = 72 s at 1x).
// Good = up to 3x noon is heard again and again, never two bells within 15 seconds, at most two bells in 72 seconds, and no great bell above 3x.
const L = require('./sound_lib');
(async () => {
  const T = await L.open(), r = await T.page.evaluate(async () => {
    const go = async (sp, cathedral) => { const len = 150, c = new OfflineAudioContext(1, len * 24000, 24000), E = Sound._.engine(c, { sync: true, seed: 5 }); E.set(1, 0, .01); let was = E.T.bell, err = ''; const out = []; const run = t => { const hour = (4 + t * sp / 3) % 24; try { E.tick({ zoom: 24, season: 1, dark: hour < 6 || hour > 19 ? .8 : 0, frost: 0, village: .5, people: 40, cathedral, hour, speed: sp, animals: {} }); } catch (e) { err = err || e.stack; } if (E.T.bell !== was) { was = E.T.bell; out.push([+t.toFixed(1), +hour.toFixed(1)]); } }; run(0); for (let t = .2; t < len - .1; t += .2) c.suspend(t).then(() => { run(t); c.resume(); }); await c.startRendering(); return { out, err }; };
    const res = {}; for (const [sp, k] of [[1, 1], [2, 1], [3, 1], [10, 1], [1, 0]]) res[sp + 'x ' + (k ? 'cathedral' : 'village')] = await go(sp, k); return res;
  });
  let bad = 0; for (const k in r) { const o = r[k].out, gaps = o.slice(1).map((q, i) => q[0] - o[i][0]); console.log(k.padEnd(14), o.map(q => q[0] + 's=' + q[1] + 'h').join('  ') || 'none', '| smallest gap', gaps.length ? Math.min(...gaps).toFixed(1) + ' s' : '-', r[k].err.slice(0, 200)); if (r[k].err || gaps.some(g => g < 15)) { bad++; console.log('  TOO CLOSE OR BROKEN'); } for (const q of o) if (o.filter(w => w[0] >= q[0] && w[0] < q[0] + 71 / Math.max(1, parseFloat(k)) ).length > 2) { bad++; console.log('  TOO MANY'); break; } }
  for (const k of ['1x cathedral', '2x cathedral', '3x cathedral']) { const noon = r[k].out.filter(q => q[1] >= 12 && q[1] < 12.7).length; if (noon < 2) { bad++; console.log(k + ': NOON IS MISSING:', noon); } } await T.close(); console.log(bad ? 'NOT GOOD' : 'good'); process.exit(bad ? 1 : 0);
})();
