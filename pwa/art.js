// node pwa/art.js [out dir] : draws all pictures here and packs them into one file, so that a phone never has to draw them itself.
// The file: 'EWA1', the length of the JSON (uint32), the JSON, and then the pieces of raw bytes it points at; all of it gzipped. drawAll in js/99_main.js reads it.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
function pack(o) {
  const parts = []; let at = 0; const walk = v => { if (v && typeof v === 'object') { if (ArrayBuffer.isView(v)) { const b = Buffer.from(v.buffer, v.byteOffset, v.byteLength), t = v.constructor.name, q = { $: t, at, n: b.length }; parts.push(b); const pad = (4 - b.length % 4) % 4; if (pad) parts.push(Buffer.alloc(pad)); at += b.length + pad; return q; } if (Array.isArray(v)) return v.map(walk); const r = {}; for (const k in v) r[k] = walk(v[k]); return r; } return v; };
  const tree = walk(o); let j = Buffer.from(JSON.stringify(tree)); if (j.length % 4) j = Buffer.concat([j, Buffer.alloc(4 - j.length % 4, 32)]); const head = Buffer.alloc(8); head.write('EWA1', 0, 'latin1'); head.writeUInt32LE(j.length, 4); return zlib.gzipSync(Buffer.concat([head, j, ...parts]), { level: 9 });
}
module.exports = function (out) {
  require('child_process').execFileSync('node', [path.join(__dirname, '..', 'test', 'art_version.js')]); const E = require('../test/art_lib').load(), name = `art-${E('ART_VERSION')}.bin`, old = path.join(process.env.TMPDIR || '/tmp', name);   // the fingerprint of the art files is the name
  if (!fs.existsSync(old)) { const t = Date.now(), b = pack(E('artFreeze(buildAtlas(), buildGround())')); fs.writeFileSync(old + '.deel', b); fs.renameSync(old + '.deel', old); console.log('plaatjes getekend in', ((Date.now() - t) / 1000).toFixed(1), 's'); }
  fs.copyFileSync(old, path.join(out, name)); console.log(name, (fs.statSync(old).size / 1e6).toFixed(2), 'MB'); return name;
};
if (require.main === module) module.exports(process.argv[2] || '.');
