// what do people do per hour: node test/sim_day.js seed years
const load = require('./load'); const E = load('49'); const seed = +(process.argv[2] || 1), years = +(process.argv[3] || 30), kind = process.argv[4] || 'continent';
E(`newGame({W:224,H:320,seed:${seed},kind:'${kind}'})`);
E(`globalThis.place=(race,n)=>{let b=-1,bs=-1e9;for(let k=0;k<900;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(G.regionSize[Math.max(0,G.region[i])]<3000)continue;if(S.people.some(p=>dist2(p.x,p.y,x,y)<1600))continue;const s=siteScore(race,x,y);if(s>bs){bs=s;b=i}}if(b>=0)godPeople(race,b%G.W,(b/G.W)|0,n);return b}`);
E(`for(const r of [0,1,2,3,4]) place(r,10); place(0,8); place(3,8)`);
E(`globalThis.run=(d)=>{for(let k=0,n=Math.round(d*DAY/0.25);k<n;k++) simStep(0.25)}`);
E(`run(4*${years}+(1-((S.time/DAY)%1)))`);
// share of time per activity and hour, averaged over a year, for groups of people
console.log(E(`(()=>{const nm=Object.fromEntries(Object.entries(A).map(e=>[e[1],e[0]])),grp={volwassen:p=>isAdult(p)&&!['oud','soldaat','priest','kind'].includes(p.job),kind:p=>p.job==='kind',oud:p=>p.job==='oud',soldaat:p=>p.job==='soldaat',priester:p=>p.job==='priest'};const C={};for(const g in grp)C[g]=Array.from({length:24},()=>({}));
for(let k=0;k<4*24*2;k++){const h=Math.floor(hourNow());for(const p of S.people){if(!p.town)continue;for(const g in grp)if(grp[g](p)){const a=p.path?'loopt':nm[p.act];C[g][h][a]=(C[g][h][a]||0)+1;}}run(1/48)}
const out=[];for(const g in C){out.push('== '+g);for(let h=0;h<24;h+=1){const c=C[g][h],s=Object.values(c).reduce((a,b)=>a+b,0);if(!s)continue;out.push(String(h).padStart(2,'0')+'u '+Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,9).map(e=>e[0].toLowerCase()+' '+Math.round(e[1]/s*100)+'%').join('  '))}}return out.join('\\n')})()`));
