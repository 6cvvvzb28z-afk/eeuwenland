// The news of the last versions, taken from LOGBOEK.md, for the screen "Wat is er nieuw" in the app: [{ v, d, i, p: [[title, text], ...] }, ...]. Used by build.js; `node pwa/nieuws.js` prints it.
const fs = require('fs'), path = require('path');
module.exports = function (n = 6) {
  const md = fs.readFileSync(path.join(__dirname, '..', 'LOGBOEK.md'), 'utf8'), out = []; for (const part of md.split(/^## /m).slice(1)) {
    const L = part.split('\n'), h = /^(\S+)\s*\((.+)\)/.exec(L[0]); if (!h) continue; const e = { v: h[1], d: h[2], i: '', p: [] }; for (const l of L.slice(1)) { const t = l.trim(); if (!t) continue; const b = /^- \*\*(.+?)\*\*\s*(.*)$/.exec(t); if (b) e.p.push([b[1].replace(/\.$/, ''), b[2]]); else if (t.startsWith('- ')) e.p.push(['', t.slice(2)]); else if (!e.p.length) e.i += (e.i ? ' ' : '') + t; } out.push(e); if (out.length >= n) break; } return out;
};
if (require.main === module) for (const e of module.exports()) { console.log(e.v, e.d, '|', e.i); for (const [a, b] of e.p) console.log('   *', a, '|', b.slice(0, 80)); }
