// node test/art_version.js : writes a fingerprint of the art files into js/50_art.js, so that a kept atlas is drawn again after a change
const fs = require('fs'), path = require('path'), crypto = require('crypto'); const dir = process.env.ART_DEV || path.join(__dirname, '..', 'js'), re = /const ART_VERSION = '[^']*';/;
function mark() { const t = ['50_art.js', '51_buildings.js', '52_beings.js', '53_harbour.js', '54_city.js', '55_blasts.js', '56_flora.js', '56_vloot.js'].map(f => fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : ''); return [crypto.createHash('md5').update(t.join('').replace(re, '')).digest('hex').slice(0, 10), re.exec(t[0])[0].slice(21, -2), t[0]]; }
module.exports = mark;
if (require.main === module) { const [now, old, src] = mark(); if (now !== old) fs.writeFileSync(path.join(dir, '50_art.js'), src.replace(re, `const ART_VERSION = '${now}';`)); console.log('ART_VERSION', old, now === old ? '(up to date)' : '-> ' + now); }
