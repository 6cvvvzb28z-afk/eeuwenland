const run = require('./shot');
run(async (p, shot) => {
  console.log(await p.evaluate(() => { App.newWorld({ seed: 2, peoples: 'geen' }); App.paused = true; App.speed = 1; const reg = i => G.region[i]; let a = -1; for (let k = 0; k < 4000 && a < 0; k++) { const i = rint(G.N), x = i % G.W, y = (i / G.W) | 0; if (reg(i) > 0 && G.regionSize[reg(i)] > 5000 && siteScore(0, x, y) > 60) a = i; } const ax = a % G.W, ay = (a / G.W) | 0; godPeople(0, ax, ay, 60); let b = -1, bd = 1e9; for (let k = 0; k < 9000; k++) { const i = rint(G.N), x = i % G.W, y = (i / G.W) | 0, d = Math.abs(dist(x, y, ax, ay) - 48); if (reg(i) === reg(a) && siteScore(3, x, y) > 50 && d < bd) { bd = d; b = i; } } godPeople(3, b % G.W, (b / G.W) | 0, 60); for (let k = 0; k < 12 * DAY / 0.25; k++) simStep(0.25); return S.realms.map(r => r.name + ' ' + realmPop(r)).join(' | '); }));
  await p.evaluate(() => { const r = S.realms.find(z => z.race === 0), q = S.realms.find(z => z.race === 3); if (q && r) { realmDay(r); realmDay(q); godWar(r, q); } });
  for (let n = 0; n < 5; n++) {
    const info = await p.evaluate(n => { for (let k = 0; k < (n ? 0.22 : 0.9) * DAY / 0.1; k++) { simStep(0.1); if (S.armies.length && S.armies[0].state === 'attack' && S.people.filter(p => p.foe).length > 4) break; } FXQ.length = 0; const A = S.armies[0]; if (A) { View.x = A.x; View.y = A.y; View.s = [3, 9, 20, 34, 20][n]; } S.time = S.time; return S.armies.map(a => a.state + ' ' + a.ppl.length + '/' + a.n0) + ' vechters ' + S.people.filter(p => p.foe).length + ' uur ' + hourNow().toFixed(1); }, n); console.log(info);
    await p.waitForTimeout(700); await p.evaluate(() => { App.paused = false; }); await p.waitForTimeout(500); await p.evaluate(() => { App.paused = true; }); await shot('war_' + n);
  }
});
