// node test/art_time.js : build time per part (median of a few runs)
const L = require('./art_lib'); const E = L.load(); const med = f => { const a = []; for (let i = 0; i < 5; i++) { const t = performance.now(); f(); a.push(performance.now() - t); } return a[0].toFixed(0) + ' first, ' + a.sort((x, y) => x - y)[2].toFixed(0) + ' median'; };
E(`globalThis.__sink=()=>{const h=[];const a=(...q)=>h.push(q);a.alias=()=>{};return a}`);
for (const f of ['artNature', 'artBuildings', 'artBeings']) console.log(f, med(() => E(`${f}(__sink())`)), 'ms'); console.log('buildGround', med(() => E('buildGround()')), 'ms'); console.log('buildAtlas', med(() => E('buildAtlas()')), 'ms');
