// node test/art_kijk.js : looks at the real game with the eyes of somebody who plays for the first time, in three of the long times -> shots/art_kijk_*.png
const shot = require('./shot'); shot(async (p, snap) => {
  const run = js => p.evaluate(js); await run(`document.getElementById('ui').style.display='none';document.getElementById('labels').style.display='none';1`);
  await run(`App.newWorld({seed:11,W:224,H:320,peoples:[0,1,2,3,4]}); App.paused=true; for(let k=0;k<200;k++)simStep(0.5); 1`);
  const T = await run(`S.towns.concat(S.treks||[]).map(t=>[t.x,t.y,t.race]).slice(0,5)`), at = (x, y, s) => run(`View.x=${x};View.y=${y};View.s=${s};View.clampPos();1`), hour = h => run(`S.time=Math.floor(S.time/DAY)*DAY+${h}*HOUR;tickClock();G.dirtyA=G.dirtyB=true;1`), take = async n => { await run(`GL.seasonKey=-1;1`); await p.waitForTimeout(1700); await snap('art_kijk_' + n); };
  const age = (k, n) => run(`ageSet('${k}',20,true); for(let k=0;k<${n};k++)simStep(0.5); 1`), big = r => run(`(()=>{const t=S.towns.filter(t=>${r}<0||t.race===${r}).sort((a,b)=>b.people.length-a.people.length)[0];return t?[t.x,t.y,t.people.length]:null})()`);
  await hour(12); await run(`View.s=View.min||1.8;View.clampPos();1`); await take('1_kaart'); if (T[0]) { await at(T[0][0], T[0][1], 13); await take('2_eerste_dag'); }
  await age('dag', 9000); await hour(13); let q = await big(0) || await big(-1); console.log('mensen', JSON.stringify(q)); await at(q[0], q[1], 13); await take('3_dag_dorp'); await at(q[0], q[1], 30); await take('4_dag_dichtbij'); await at(q[0], q[1], 5.5); await take('5_dag_ver');
  const e = await big(1); if (e) { await at(e[0], e[1], 15); await take('6_dag_elfen'); } const o = await big(3); if (o) { await at(o[0], o[1], 15); await take('7_dag_orks'); }
  await age('schemer', 1500); await hour(17.5); await at(q[0], q[1], 13); await take('8_schemer_dorp'); await run(`(()=>{let b=-1,c=0;for(let i=0;i<G.N;i+=7){const x=i%G.W,y=(i/G.W)|0;if(x<20||y<20||x>G.W-20||y>G.H-20)continue;let n=0,w=0;for(let d=-8;d<=8;d+=2)for(let e=-8;e<=8;e+=2){const j=i+d+e*G.W;if(isTree(G.feat[j]))n++;if(isWater(G.terr[j]))w++;}if(Math.min(n,w*2)>c){c=Math.min(n,w*2);b=i}}View.x=b%G.W;View.y=(b/G.W)|0;View.s=12;View.clampPos();return 1})()`); await take('9_schemer_natuur');
  await age('nacht', 1500); await hour(22); await at(q[0], q[1], 13); await take('10_nacht_dorp'); await at(q[0], q[1], 26); await take('11_nacht_dichtbij');
  console.log('klaar');
}, { w: 430, h: 300, dpr: 2, wait: 1200 });
