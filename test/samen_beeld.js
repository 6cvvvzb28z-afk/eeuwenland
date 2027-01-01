// a picture of a town in which two peoples live: node test/samen_beeld.js world.json [name of the town or -] [zoom] [out] [hour]
const run = require('./shot'), fs = require('fs'), path = require('path'); const [, , file, want = '-', zoom = 15, out = 'samen', hour = 11] = process.argv;
run(async (p, shot) => {
  const info = await p.evaluate(([d, want, z, hour]) => {
    App.demo = true; loadString(d); App.paused = true; if (CN === 3 || S.frost > 0.2) { ageSet('dag', 6, true); for (let k = 0; k < 420; k++) simStep(0.5); S.weather.snow = 0; } S.time = Math.floor(S.time / DAY) * DAY + hour * HOUR; tickClock(); FXQ.length = 0; Fx.length = 0; upAll(); G.chunkDirty.fill(1); G.dirtyA = G.dirtyB = G.dirtyC = true; _look.clear && _look.clear(); document.getElementById('ui').style.display = 'none'; const lb = document.getElementById('labels'); if (lb) lb.style.display = 'none';
    const L = S.towns.filter(t => t.sam && (want === '-' || t.name === want)).map(t => [t, Object.keys(t.sam).sort((a, b) => t.sam[b].n - t.sam[a].n)[0]]).filter(q => q[1]).sort((a, b) => b[0].sam[b[1]].n * Math.min(150, b[0].people.length) - a[0].sam[a[1]].n * Math.min(150, a[0].people.length)), q = L[0]; if (!q) return 'geen stad'; const t = q[0], s = t.sam[q[1]];
    View.x = (t.x + (s.x < 0 ? t.x : s.x)) / 2 + 0.5; View.y = (t.y + (s.y < 0 ? t.y : s.y)) / 2 + 0.5; View.s = +z; View.clampPos && View.clampPos(); return t.name + ' ' + t.people.length + ' ' + quarterTest(t) + ' | plein ' + t.x + ',' + t.y + ' wijk ' + s.x + ',' + s.y;
  }, [fs.readFileSync(file, 'utf8'), want, zoom, hour]); console.log(info); await p.waitForTimeout(2600); await shot(out);
}, { w: +(process.env.W || 844), h: +(process.env.H || 640), dpr: 2 });
