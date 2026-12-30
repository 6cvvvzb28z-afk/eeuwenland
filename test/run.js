// headless run: node test/run.js seed years [kind]
const load = require('./load'); const E = load('49');
const seed = +(process.argv[2] || 1), years = +(process.argv[3] || 60), kind = process.argv[4] || 'continent', dt = +(process.argv[5] || 0.25);
E(`newGame({W:224,H:320,seed:${seed},kind:'${kind}'})`);
E(`globalThis.place=(race,n)=>{let b=-1,bs=-1e9;for(let k=0;k<900;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(G.regionSize[Math.max(0,G.region[i])]<3000)continue;if(S.people.some(p=>dist2(p.x,p.y,x,y)<1600))continue;const s=siteScore(race,x,y);if(s>bs){bs=s;b=i}}if(b>=0)godPeople(race,b%G.W,(b/G.W)|0,n);return b}`);
E(`for(const r of [0,1,2,3,4]) place(r,10); place(0,8); place(3,8)`);
const t0 = Date.now(); let last = Date.now();
const YEAR = E('YEAR');
for (let y = 0; y < years; y++) {
  try { E(`for(let k=0,n=Math.round(YEAR/${dt});k<n;k++) simStep(${dt})`); } catch (e) { console.log('ERROR in year', y + 1, e.stack.split('\n').slice(0, 6).join('\n')); process.exit(1); }
  if ((y + 1) % Math.max(1, Math.round(years / 12)) === 0) {
    const ms = Date.now() - last; last = Date.now();
    console.log(E(`(()=>{const rc=[0,0,0,0,0];for(const p of S.people)rc[p.race]++;const jobs={};for(const p of S.people)jobs[p.job||'-']=(jobs[p.job||'-']||0)+1;const f=S.towns.reduce((a,t)=>a+t.food,0),e=S.towns.reduce((a,t)=>a+t.eat,0);let mood=0;for(const p of S.people)mood+=p.mood;return 'jaar '+yearNow()+' pop '+S.people.length+' ['+rc.join(',')+'] dorpen '+S.towns.length+' rijken '+S.realms.length+' geloven '+S.faiths.length+' oorlog '+S.wars.length+' gebouwen '+S.buildings.length+' dieren '+S.animals.length+' eten/dag '+(f/Math.max(1,e)).toFixed(1)+' humeur '+(mood/Math.max(1,S.people.length)|0)+' geb '+S.born+' dood '+S.dead+' gesneuveld '+S.killed+' handel '+(S.trades||0)})()`), ms + 'ms');
  }
}
console.log('total', ((Date.now() - t0) / 1000).toFixed(1) + 's', 'paths', E('PF.calls'), 'nodes', E('PF.nodes'));
console.log(E(`JSON.stringify(S.towns.slice(0,14).map(t=>[t.name,RACES[t.race].key,t.people.length,'f'+(t.food|0),'w'+(t.wood|0),'s'+(t.stone|0),'i'+(t.iron|0),'t'+(t.tools|0),'era'+t.era,'loy'+(t.loyal|0),t.blds.filter(b=>b.prog>=1).length+'/'+t.blds.length].join(' ')),null,0)`).replace(/","/g, '"\n"'));
if (process.argv.includes('log')) console.log(E(`S.log.filter(l=>l.imp>1).slice(-70).map(l=>yearOf(l.t)+' '+l.text).join('\\n')`));
console.log('doodsoorzaken', E(`JSON.stringify(S.why)`));
