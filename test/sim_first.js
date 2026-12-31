// the first sixty years of five people on their own, for every people: node test/sim_first.js [seeds] [years] [dt] [races]
const E = require('./load')('49'), [, , seeds = '1,2', years = 60, dt = 0.5, races = '0,1,2,3,4'] = process.argv, marks = [2, 5, 11, 20, 30, 40, 50, 60, 80, 100].filter(y => y <= years); const sum = {};
console.log('volk  zaad | mensen (dorpen) in jaar ' + marks.join(', ') + ' | geboren, doodsoorzaken | tijden');
for (const r of races.split(',').map(Number)) for (const s of seeds.split(',').map(Number)) {
  E(`newGame({W:224,H:224,seed:${s}});{let b=-1,bs=-1e9;const mx=Math.max(...G.regionSize);for(let k=0;k<260;k++){const i=rint(G.N);if(!G.cost[i]||G.region[i]<1||G.regionSize[G.region[i]]<mx*0.4)continue;const q=siteScore(${r},i%G.W,(i/G.W)|0);if(q>bs){bs=q;b=i}} godPeople(${r},b%G.W,(b/G.W)|0,5)}`);
  const o = []; let y0 = 0; for (const y of marks) { E(`for(let k=0;k<${(y - y0)}*YEAR/${dt};k++)simStep(${dt})`); y0 = y; const [n, t] = JSON.parse(E('JSON.stringify([S.people.length,S.towns.filter(t=>t.people.length>3).length])')); o.push(n + ' (' + t + ')'); const k = r + '_' + y; (sum[k] = sum[k] || []).push([n, t]); }
  console.log(E(`RACES[${r}].key`).padEnd(9), s, '|', o.join('  '), '|', E(`S.born+' geboren, '+Object.entries(S.why).map(([k,n])=>n+' '+k).join(', ')`), '|', E(`S.ageLog.slice(0,5).map(a=>a[0]+' '+(a[1]/YEAR+1).toFixed(0)).join(', ')`));
}
console.log('\ngemiddeld'); for (const r of races.split(',')) console.log(E(`RACES[${r}].key`).padEnd(9), marks.map(y => { const a = sum[r + '_' + y]; return (a.reduce((q, z) => q + z[0], 0) / a.length).toFixed(0) + ' (' + (a.reduce((q, z) => q + z[1], 0) / a.length).toFixed(1) + ')'; }).join('  '));
