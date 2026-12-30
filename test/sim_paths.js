// which goals cost the most path finding: node test/sim_paths.js seed years
const load = require('./load'); const E = load('49'); const seed = +(process.argv[2] || 1), years = +(process.argv[3] || 30);
E(`newGame({W:224,H:320,seed:${seed}})`);
E(`globalThis.place=(race,n)=>{let b=-1,bs=-1e9;for(let k=0;k<900;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(G.regionSize[Math.max(0,G.region[i])]<3000)continue;if(S.people.some(p=>dist2(p.x,p.y,x,y)<1600))continue;const s=siteScore(race,x,y);if(s>bs){bs=s;b=i}}if(b>=0)godPeople(race,b%G.W,(b/G.W)|0,n);return b}`);
E(`for(const r of [0,1,2,3,4]) place(r,10); place(0,8); place(3,8)`);
E(`globalThis.PS={}; { const o=go; go=function(p,x,y,g,gi,near,limit){const n0=PF.nodes,c0=PF.calls;const r=o(p,x,y,g,gi,near,limit);const q=PS[g]=PS[g]||{n:0,calls:0,nodes:0,fail:0,failn:0};q.n++;q.calls+=PF.calls-c0;q.nodes+=PF.nodes-n0;if(!r){q.fail++;q.failn+=PF.nodes-n0}return r}; const o2=repath; repath=function(p){const n0=PF.nodes;const g=p.g;const r=o2(p);const q=PS['re:'+g]=PS['re:'+g]||{n:0,calls:0,nodes:0,fail:0,failn:0};q.n++;q.nodes+=PF.nodes-n0;return r}}`);
E(`for(let k=0,n=Math.round(${years}*YEAR/0.25);k<n;k++) simStep(0.25)`);
console.log('people', E('S.people.length'), 'calls', E('PF.calls'), 'nodes', E('PF.nodes'));
console.log(E(`Object.entries(PS).sort((a,b)=>b[1].nodes-a[1].nodes).slice(0,30).map(e=>e[0].padEnd(14)+' go '+String(e[1].n).padStart(7)+' astar '+String(e[1].calls).padStart(7)+' nodes '+String(e[1].nodes).padStart(9)+' fail '+String(e[1].fail).padStart(6)+' failnodes '+e[1].failn).join('\\n')`));
