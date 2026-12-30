// node test/art_sheet.js <regex> <out.png> [scale] [width] [bg] [nosmall] : contact sheet of matching sprites
const L = require('./art_lib'), path = require('path');
const [, , re = '.', out = 'art_sheet.png', scale = 4, width = 1500, bg = '#6da644', ns] = process.argv;
const E = L.load(), t0 = performance.now(), at = E('buildAtlas()'), ms = (performance.now() - t0) | 0;
const names = Object.keys(at.R).filter(n => new RegExp(re).test(n));
L.sheet(at, names, path.join(L.ROOT, 'shots', out), { scale: +scale, width: +width, bg, small: ns !== 'nosmall' });
console.log(names.length, 'sprites', ms + ' ms build');
