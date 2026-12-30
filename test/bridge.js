// looks at the bridges up close: node test/bridge.js [years] [seed]
const run = require('./shot'); const yrs = +(process.argv[2] || 40), seed = +(process.argv[3] || 5);
run(async (p, shot) => {
  const n = await p.evaluate(`App.newWorld({seed:${seed},demo:true}); App.paused=true; for(let k=0;k<${yrs}*YEAR/0.5;k++) simStep(0.5); const h=(S.time%DAY)/HOUR; for(let k=0;k<((11-h+24)%24)*HOUR/0.25;k++) simStep(0.25); FXQ.length=0; globalThis.BR=[]; for(let i=0;i<G.N;i++) if(G.road[i]===3) BR.push(i); BR.length`); console.log('brugvakken', n); if (!n) return;
  for (let k = 0; k < 3; k++) { await p.evaluate(`{const i=BR[Math.floor(BR.length*${k}/3)]; View.x=i%G.W+.5; View.y=(i/G.W|0)+.5; View.s=${[34, 22, 34][k]}}`); await p.waitForTimeout(900); await shot('brug_' + (k + 1), { x: 0, y: 120, width: 390, height: 560 }); }
});
