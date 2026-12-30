// loads the game's simulation files in one shared scope for Node tests
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function (upto = '49') {
  const dir = path.join(__dirname, '..', 'js');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js') && f.slice(0, 2) <= upto).sort();
  let src = files.map(f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/^'use strict';/, '')).join('\n;\n');
  if (!files.some(f => f.startsWith('30'))) src += '\nlet S=null; const BT={};';
  src += '\n;globalThis.__eval = s => eval(s);';
  const ctx = vm.createContext({ console, performance, setTimeout, btoa, atob });
  vm.runInContext(src, ctx, { filename: 'eeuwenland-bundle.js' });
  return s => ctx.__eval(s);
};
