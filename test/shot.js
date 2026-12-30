// node test/shot.js <out> [js to run in page] [viewport w h] : opens the game in Chrome at iPhone size and saves a picture
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
module.exports = async function (fn, o = {}) {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0].split('#')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }); await new Promise(s => srv.listen(0, s)); const port = srv.address().port;
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 2, hasTouch: true, isMobile: true }), p = await c.newPage(); await p.route(/fonts\.g/, r => r.abort()); const logs = []; p.on('console', m => { const t = m.text(); if (!/ERR_FAILED|404/.test(t)) logs.push(m.type() + ': ' + t); }); p.on('pageerror', e => logs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  await p.goto(`http://localhost:${port}/index.html${o.hash === undefined ? '#test' : o.hash}`); await p.waitForTimeout(o.wait || 2500);
  try { await fn(p, async (name, clip) => { await p.screenshot({ path: path.join(root, 'shots', name + '.png'), clip }); }); } finally { const u = [...new Set(logs)]; console.log(u.slice(0, 30).join('\n')); await b.close(); srv.close(); }
};
if (require.main === module) { const [, , out = 'game', js = ''] = process.argv; module.exports(async (p, shot) => { if (js) console.log(await p.evaluate(js)); await p.waitForTimeout(700); await shot(out); }); }
