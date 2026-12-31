const load = require('./load'); const E = load('49');
E(`newGame({W:224,H:320,seed:5}); globalThis.seedP=(r,n)=>{let b=-1,bs=-1e9;for(let k=0;k<900;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(G.regionSize[Math.max(0,G.region[i])]<3000)continue;if(S.people.some(p=>dist2(p.x,p.y,x,y)<1600))continue;const s=siteScore(r,x,y);if(s>bs){bs=s;b=i}}godPeople(r,b%G.W,(b/G.W)|0,n)}; for(const r of [0,1,2,3,4])seedP(r,20); for(let k=0;k<14000;k++)simStep(0.25); for(const a of S.realms)for(const b of S.realms)if(a!==b)rel(a.id,b.id).known=1;`);
(async () => {
  const rs = JSON.parse(E(`JSON.stringify(S.realms.map(r=>[r.id,r.race,r.name]))`)); const seen = new Set();
  for (const [id, race, name] of rs) { if (seen.has(race)) continue; seen.add(race); console.log('\n== ' + name + ' ==\n' + E(`Audience.open(${id}).greet`), ' ontzag', E(`Audience.awe(S.rById.get(${id})).toFixed(2)`)); const op = JSON.parse(E(`JSON.stringify(Audience.options(${id}))`)); for (const o of op) { const a = await E(`Audience.whisper(${id},'${o.k}',${o.arg}).then(x=>JSON.stringify(x))`); const q = JSON.parse(a); console.log('> ' + o.label + '\n   ' + q.text + '\n   [' + (q.ok ? 'ja' : 'nee') + '] ' + q.effect); E(`{const r=S.rById.get(${id}); if(r) r.nag=0}`); } }
  E(`for(let k=0;k<3000;k++)simStep(0.25)`); console.log('verder:', E(`S.people.length`));
})();
