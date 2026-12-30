const load = require('./load'); const E = load('49'); const seed = +(process.argv[2] || 1), years = +(process.argv[3] || 8);
E(`newGame({W:224,H:320,seed:${seed}})`);
E(`globalThis.place=(race,n)=>{let b=-1,bs=-1e9;for(let k=0;k<900;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(G.regionSize[Math.max(0,G.region[i])]<3000)continue;if(S.people.some(p=>dist2(p.x,p.y,x,y)<1600))continue;const s=siteScore(race,x,y);if(s>bs){bs=s;b=i}}if(b>=0)godPeople(race,b%G.W,(b/G.W)|0,n);return b}`);
E(`for(const r of [0,1,2,3,4]) place(r,10); place(0,8); place(3,8)`);
E(`globalThis.run=(d)=>{for(let k=0,n=Math.round(d*DAY/0.25);k<n;k++) simStep(0.25)}`);
E(`run(4*${years})`);
// activity by hour over one day
console.log(E(`(()=>{const out=[];for(let h=0;h<24;h+=1.5){const c={};for(const p of S.people){if(!p.town||p.job==='kind')continue;const k=p.path?('>'+p.g):p.g||('act'+p.act);c[k]=(c[k]||0)+1}out.push(hourNow().toFixed(1)+' '+Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,9).map(e=>e.join(':')).join(' '));run(1.5/24)}return out.join('\\n')})()`));
console.log(E(`(()=>{let ad=0,mar=0,fem=0,preg=0,fert=0,home=0;for(const p of S.people){if(isAdult(p)){ad++;if(p.spouse)mar++;if(!p.male){fem++;if(p.preg)preg++;if(ageOf(p)<RACES[p.race].life*.56&&p.spouse)fert++}}if(p.home)home++}return JSON.stringify({pop:S.people.length,ad,mar,fem,fert,preg,home,towns:S.towns.map(t=>t.name+' '+t.people.length+' beds'+t.beds+' wed'+t.wed+' b'+t.births+' d'+t.deaths+' '+JSON.stringify(t.people.reduce((a,p)=>(a[p.job]=(a[p.job]||0)+1,a),{})))},null,1)})()`));
console.log(E(`S.log.slice(-25).map(l=>yearOf(l.t)+' '+l.text).join('\\n')`));
console.log(E(`(()=>{const p=S.people.filter(p=>p.town&&isAdult(p))[3];return JSON.stringify([fullName(p),jobName(p),ageOf(p).toFixed(1),p.tr.map(k=>TRAITS[k]),p.sched||makeSched(p),p.hist.map(h=>yearOf(h.t)+': '+h.text),p.bonds])})()`));
