// makes a grown world and stores it: node test/sim_grow.js seed years file
const load = require('./load'); const E = load('49'); const [, , seed, years, file] = process.argv;
E(`newGame({W:224,H:320,seed:${seed}})`);
E(`globalThis.place=(race,n)=>{let b=-1,bs=-1e9;for(let k=0;k<900;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(G.regionSize[Math.max(0,G.region[i])]<3000)continue;if(S.people.some(p=>dist2(p.x,p.y,x,y)<1600))continue;const s=siteScore(race,x,y);if(s>bs){bs=s;b=i}}if(b>=0)godPeople(race,b%G.W,(b/G.W)|0,n);return b}`);
E(`for(const r of [0,1,2,3,4]) place(r,10); place(0,8); place(3,8)`); E(`for(let k=0,n=Math.round(${years}*YEAR/0.25);k<n;k++) simStep(0.25)`); require('fs').writeFileSync(file, E('saveString()')); console.log(E('S.people.length+" mensen, "+S.towns.length+" dorpen"'), (require('fs').statSync(file).size / 1e6).toFixed(1) + ' MB');
