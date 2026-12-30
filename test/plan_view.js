// Photographs villages grown by plan_grow.js, all in one browser: node test/plan_view.js <out> <tag_size,tag_size,...> [width height] [zoom, 0 = fits]
const run = require('./shot'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const out = process.argv[2] || 'plan', tags = (process.argv[3] || '').split(','), w = +(process.argv[4] || 640), h = +(process.argv[5] || 640), z0 = +(process.argv[6] || 0), dir = process.env.PLANDIR || '/tmp/plan', off = (process.env.OFF || '0,0').split(',').map(Number), night = +(process.env.UUR || 0);
const FIT = { 10: 24, 25: 18, 60: 14.5, 150: 12, 400: 10 };
run(async (p, shot) => {
  const files = []; await p.evaluate(`document.getElementById('ui').style.display='none'; document.getElementById('labels').style.display='none'; App.paused=true;`);
  for (const t of tags) {
    const f = path.join(dir, t + '.json'); if (!fs.existsSync(f)) { console.log('ontbreekt', t); continue; } const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    const n = await p.evaluate(([d, z, off, night]) => { App.demo = true; loadString(d.str); App.paused = true; if (night) { S.time = Math.floor(S.time / DAY) * DAY + night * HOUR; } FXQ.length = 0; Fx.length = 0; upAll(); G.chunkDirty.fill(1); GL.chunks && GL.chunks.forEach(c => { c.key = -1; }); GL.deco && GL.deco.forEach(c => { c.key = -1; }); View.x = d.x + 0.5 + off[0]; View.y = d.y + 0.5 + off[1]; View.s = z; return S.people.length; }, [d, z0 || (FIT[d.n] || Math.max(9.5, 26 - Math.log2(d.n) * 1.9)) * Math.min(w, h) / 640, off, night]);
    for (let k = 0; k < 40; k++) { await p.waitForTimeout(250); const left = await p.evaluate(`visChunks().filter(i=>G.chunkDirty[i]||GL.chunks[i].key!==GL.seasonKey).length`); if (!left) break; } await p.waitForTimeout(500);
    await shot(`${out}_${t}`); files.push(path.join(__dirname, '..', 'shots', `${out}_${t}.png`));
  }
  if (files.length > 1) spawnSync('montage', [...files, '-tile', `${Math.min(files.length, 5)}x`, '-geometry', '+4+4', path.join(__dirname, '..', 'shots', `${out}.png`)]);
}, { w, h, dpr: 1 });
