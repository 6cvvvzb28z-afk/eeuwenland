// loads the game's simulation files in one shared scope for Node tests. Strict, as in the browser: a name that was never declared is an error here too
const fs = require('fs'), path = require('path'), Module = require('module');
module.exports = function (upto = '49', loose) {
  const dir = path.join(__dirname, '..', 'js');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js') && f.slice(0, 2) <= upto).sort();
  let src = files.map(f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/^'use strict';/, '')).join('\n;\n');
  if (!files.some(f => f.startsWith('30'))) src += '\nlet S=null; const BT={};';
  // compiled as one function instead of in a separate vm context: names are then as fast as in the browser
  const m = new Module('eeuwenland-bundle.js'); m.filename = 'eeuwenland-bundle.js'; m.paths = []; m._compile((loose ? '' : "'use strict';\n") + src + '\n;module.exports = s => eval(s);', 'eeuwenland-bundle.js');
  return m.exports;
};
