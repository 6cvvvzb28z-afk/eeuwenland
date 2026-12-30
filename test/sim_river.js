// river lines: hand-made rivers, saving and loading
const load = require('./load'); const E = load('49'); const assert = require('assert');
E(`newGame({W:224,H:320,seed:3})`); E(`G.dirtyR=false`);
const n0 = E('G.riv.length'); assert(n0 > 0, 'rivers were made');
E(`globalThis.spot=(()=>{for(let k=0;k<9999;k++){const i=rint(G.N);if(G.terr[i]===T.GRASS&&G.region[i]>0)return i}})()`);
E(`godLand('bos',spot%G.W,(spot/G.W)|0,3)`); assert.strictEqual(E('!!G.dirtyR'), false, 'forest does not touch rivers');
E(`godLand('rivier',spot%G.W,(spot/G.W)|0,1)`); assert(E('G.dirtyR'), 'flag after making a river'); const n1 = E('G.riv.length'); assert(n1 > n0); assert.strictEqual(E('G.riv[G.riv.length-1].length'), 6);
E(`G.dirtyR=false; godLand('hoger',spot%G.W,(spot/G.W)|0,1)`); assert(E('G.dirtyR'), 'flag after filling a river'); E(`for(let k=0;k<9;k++){godLand('rivier',spot%G.W,(spot/G.W)|0,1);godLand('hoger',spot%G.W,(spot/G.W)|0,1)}`); assert(E('G.riv.length') <= n1 + 9, 'no pile of double dots');
E(`G.dirtyR=false; godLand('rivier',spot%G.W,(spot/G.W)|0,3)`); assert(E('G.riv.length') <= n1 + 9, 'a lake adds no dots');
E(`S._tmp={a:1}; G._x=5; S.animals[0]._look=[1,2]`); const riv = E('JSON.stringify(G.riv)'); E(`globalThis.sv=saveString()`); assert(!/"_/.test(E('sv').replace(/"[A-Za-z0-9+/=]{200,}"/g, '""')), 'no helper fields in the save'); E(`loadString(sv)`);
assert.strictEqual(E('JSON.stringify(G.riv)'), riv); assert(E('G.dirtyR')); E(`{const d=JSON.parse(sv); delete d.riv; loadString(JSON.stringify(d))}`); assert.strictEqual(E('G.riv.length'), 0); E(`for(let k=0;k<200;k++)simStep(0.25)`);
console.log('rivers ok', n0, '->', n1);
