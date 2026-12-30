const load = require('./load'); const E = load('49'); const seed = +(process.argv[2] || 1), years = +(process.argv[3] || 30);
E(`newGame({W:224,H:320,seed:${seed}})`);
E(`globalThis.place=(race,n)=>{let b=-1,bs=-1e9;for(let k=0;k<900;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(G.regionSize[Math.max(0,G.region[i])]<3000)continue;if(S.people.some(p=>dist2(p.x,p.y,x,y)<1600))continue;const s=siteScore(race,x,y);if(s>bs){bs=s;b=i}}if(b>=0)godPeople(race,b%G.W,(b/G.W)|0,n);return b}`);
E(`for(const r of [0,1,2,3,4]) place(r,10); place(0,8); place(3,8)`);
E(`globalThis.HL=[]; globalThis.onDeath=p=>{ if(p.why==='honger'){const t=S.tById.get(p.town);HL.push([yearNow(),hourNow().toFixed(1),p.name,ageOf(p).toFixed(1),p.job,'g:'+p.g,'act'+p.act,'t'+(+p.t).toFixed(1),t?t.name+' f'+(t.food|0):'-','trip'+(p.trip?p.trip.k:''),'army'+p.army,'trek'+p.trek,'in'+p.inside,'path'+(p.path?p.path.length:'-'),'d'+(t?dist(p.x,p.y,t.x,t.y)|0:''), JSON.stringify(p.sched)].join(' '))}}`);
E(`for(let k=0,n=Math.round(${years}*YEAR/0.25);k<n;k++) simStep(0.25)`);
console.log(E(`HL.length+' hongerdoden\\n'+HL.slice(0,14).join('\\n')`));
