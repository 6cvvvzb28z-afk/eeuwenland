// one world for a long time: people, villages, countries, wars and causes of death at fixed years. node test/sim_long.js seed [marks] [WxH] [per people] [dt]
const E = require('./load')('49'), [, , seed = 1, marks = '11,25,50,100,150', size = '224x320', n = 5, dt = 0.5] = process.argv, [W, H] = size.split('x').map(Number);
E(`newGame({W:${W},H:${H},seed:${seed}});for(const r of [0,1,2,3,4]){let b=-1,bs=-1e9;const mx=Math.max(...G.regionSize);for(let k=0;k<240;k++){const i=rint(G.N);if(!G.cost[i]||G.region[i]<1||G.regionSize[G.region[i]]<mx*0.4||S.people.some(p=>dist2(p.x,p.y,i%G.W,(i/G.W)|0)<1600))continue;const s=siteScore(r,i%G.W,(i/G.W)|0);if(s>bs){bs=s;b=i}} godPeople(r,b%G.W,(b/G.W)|0,${n})}`);
let y0 = 0, t0 = Date.now(), wars = 0; E(`globalThis.WAR=0;{const f=declareWar;declareWar=function(...a){const r=f(...a);WAR++;return r}}`);
for (const y of marks.split(',').map(Number)) {
  const c0 = process.cpuUsage().user; E(`for(let k=0;k<${y - y0}*YEAR/${dt};k++)simStep(${dt})`); const ms = (process.cpuUsage().user - c0) / 1000 / ((y - y0) * 288); y0 = y;
  console.log(`zaad ${seed} jaar ${y}: ${E('S.people.length')} mensen [${E("RACES.map((r,i)=>r.key+' '+S.people.filter(p=>p.race===i).length).join(', ')")}], ${E('S.towns.filter(t=>t.people.length>3).length')} dorpen, grootste ${E('Math.max(...S.towns.map(t=>t.people.length))')}, ${E('S.realms.filter(r=>r.alive&&!r.mini).length')} rijken, ${E('WAR')} oorlogen, dood ${E(`Object.entries(S.why).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>n+' '+k).join(', ')`)}, ${ms.toFixed(1)} ms/s`);
}
console.log('tijden ' + E(`S.ageLog.map(a=>a[0]+' '+(a[1]/YEAR+1).toFixed(0)).join(', ')`) + ' | ' + E(`S.lines?S.lines.length+' verhaallijnen':''`));
