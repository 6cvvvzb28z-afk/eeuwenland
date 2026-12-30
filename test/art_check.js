// node test/art_check.js : builds everything, checks names, gutters, alignment and build time
const L = require('./art_lib'); const E = L.load();
let t = performance.now(); const at = E('buildAtlas()'), t1 = performance.now() - t; t = performance.now(); const gr = E('buildGround()'), t2 = performance.now() - t;
const want = require('./art_names')().map(a => a[0]), opt = want.filter(n => n.endsWith('_w'));
const miss = want.filter(n => !at.R[n]), extra = Object.keys(at.R).filter(n => !want.includes(n));
let bad = 0, area = 0; const seen = new Set();
for (const n in at.R) { const [x, y, w, h, ax, ay] = at.R[n]; const k = [x, y].join(); if (x % 4 || y % 4) { bad++; console.log('not aligned', n); } if (seen.has(k)) continue; seen.add(k); area += w * h; for (let i = -3; i < w + 3; i++) for (const j of [-3, -2, -1, h, h + 1, h + 2]) if (at.px[((y + j) * at.W + x + i) * 4 + 3]) { bad++; if (bad < 10) console.log('gutter', n); } for (let j = 0; j < h; j++) for (const i of [-3, -2, -1, w, w + 1, w + 2]) if (at.px[((y + j) * at.W + x + i) * 4 + 3]) { bad++; if (bad < 10) console.log('gutter', n); } }
console.log('sprites', Object.keys(at.R).length, 'missing', miss.length, miss.slice(0, 20).join(' '), '| not on the list', extra.length, '| bad', bad);
console.log('atlas', at.W + 'x' + at.H, 'used height', at.used, 'fill', (area / at.W / at.H * 100).toFixed(1) + '%', '| build', t1.toFixed(0), '+', t2.toFixed(0), 'ms');
{ const o = E('artThaw(artFreeze(buildAtlas(),buildGround()))'); if (!o || Buffer.compare(Buffer.from(o.atlas.px), Buffer.from(at.px)) || Object.keys(o.atlas.R).length !== Object.keys(at.R).length) console.log('artFreeze / artThaw do not give the same atlas back'); }
if (gr.layers !== 20 || gr.px.length !== gr.size * gr.size * 80) console.log('ground has the wrong shape');
const [now, old] = require('./art_version')(); if (now !== old) console.log('ART_VERSION is out of date: run node test/art_version.js');
