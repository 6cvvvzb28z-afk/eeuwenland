// All scripts share one scope: a name declared twice with const/let/class breaks the page, and of two functions with one name the last one wins without a word. node test/sim_names.js [dir]
const fs = require('fs'), path = require('path'), vm = require('vm'); const dir = process.argv[2] || path.join(__dirname, '..', 'js');
const own = new Map(); let bad = 0;
function tops(src) { // names declared at depth 0, skipping strings, comments, regexes and template texts
  const out = []; let d = 0, i = 0, prev = ''; const n = src.length; let stmt = true;
  while (i < n) {
    const c = src[i], c2 = src[i + 1];
    if (c === '/' && c2 === '/') { while (i < n && src[i] !== '\n') i++; continue; } if (c === '/' && c2 === '*') { i = src.indexOf('*/', i) + 2; continue; }
    if (c === '"' || c === "'") { i++; while (src[i] !== c) { if (src[i] === '\\') i++; i++; } i++; prev = 'x'; continue; }
    if (c === '`') { i++; let q = 0; while (i < n) { if (src[i] === '\\') { i += 2; continue; } if (q === 0 && src[i] === '`') break; if (src[i] === '$' && src[i + 1] === '{') { q++; i += 2; continue; } if (q && src[i] === '{') q++; if (q && src[i] === '}') q--; if (q && src[i] === '`') { i++; while (src[i] !== '`') { if (src[i] === '\\') i++; i++; } } i++; } i++; prev = 'x'; continue; }
    if (c === '/' && /[=(,:;!&|?{}\[+\-*%~^<>]|^$/.test(prev)) { i++; let cls = false; while (src[i] !== '/' || cls) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; i++; } i++; while (/[a-z]/.test(src[i])) i++; prev = 'x'; continue; }
    if ('({['.includes(c)) d++; if (')}]'.includes(c)) d--;
    if (d === 0 && /[A-Za-z_$]/.test(c)) { let w = ''; while (i < n && /[\w$]/.test(src[i])) w += src[i++]; if ((w === 'const' || w === 'let' || w === 'class' || w === 'var' || w === 'function') && prev !== '.') { stmt = w; const m = /^\s*\*?\s*([A-Za-z_$][\w$]*)/.exec(src.slice(i, i + 90)); if (m) out.push([m[1], w]); } prev = 'x'; continue; }
    if (d === 0 && c === ',' && (stmt === 'const' || stmt === 'let')) { const m = /^,\s*([A-Za-z_$][\w$]*)\s*(=|,|;)/.exec(src.slice(i, i + 90)); if (m) out.push([m[1], stmt]); } if (d === 0 && c === ';') stmt = '';
    if (!/\s/.test(c)) prev = c; i++;
  }
  return out;
}
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) for (const [n, k] of tops(fs.readFileSync(path.join(dir, f), 'utf8'))) { const o = own.get(n); if (o && o[0] !== f) { bad++; console.log((k === 'function' && o[1] === 'function' ? 'BOTSING (functie, de laatste wint stil) ' : 'BOTSING ') + n + '  in ' + o[0] + ' en ' + f); } else own.set(n, [f, k]); }
if (process.argv.includes('list')) console.log([...own].filter(e => e[1][0] >= '5').map(e => e[0]).join(' '));
console.log(own.size + ' namen, ' + bad + ' botsingen'); process.exit(bad ? 1 : 0);
