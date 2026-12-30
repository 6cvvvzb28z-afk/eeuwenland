const run = require('./shot'); const yrs = +(process.argv[2] || 14), seed = +(process.argv[3] || 2), tag = process.argv[4] || 'zoom';
run(async (p, shot) => {
  await p.evaluate(`document.body.style.margin=0; App.newWorld({seed:${seed}}); App.paused=true; for(let k=0;k<${yrs}*YEAR/0.25;k++) simStep(0.25); const h=(S.time%DAY)/HOUR; for(let k=0;k<((10-h+24)%24)*HOUR/0.25;k++) simStep(0.25); FXQ.length=0; S.log.length`);
  await p.waitForTimeout(1500); await shot(tag + '_1');
  await p.evaluate(`{const t=S.towns.slice().sort((a,b)=>b.people.length-a.people.length)[0]; View.x=t.x;View.y=t.y;View.s=8}`); await p.waitForTimeout(900); await shot(tag + '_2');
  await p.evaluate(`View.s=22`); await p.waitForTimeout(900); await shot(tag + '_3');
  await p.evaluate(`{const q=S.people.filter(p=>p.town&&!p.inside&&p.path==null)[0]||S.people[0]; View.x=q.x;View.y=q.y;View.s=52}`); await p.waitForTimeout(900); await shot(tag + '_4');
  await p.evaluate(`{for(let k=0;k<11.3*HOUR/0.25;k++) simStep(0.25); const t=S.towns.slice().sort((a,b)=>b.people.length-a.people.length)[0]; View.x=t.x;View.y=t.y;View.s=20}`); await p.waitForTimeout(900); await shot(tag + '_5');
  console.log(await p.evaluate(`JSON.stringify({pop:S.people.length,towns:S.towns.length,ft:Loop.ft,cpu:Loop.cpu,inst:Bf.main.n})`));
});
