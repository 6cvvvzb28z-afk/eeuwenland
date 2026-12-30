// A world as a file: save it, open it again, and nothing may be lost.   node pwa/build.js && node test/export.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'dist'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
(async () => {
  const srv = http.createServer((q, r) => { let u = q.url.split('?')[0]; if (u === '/' || u === '/eeuwenland/') u = '/eeuwenland/index.html'; const f = path.join(root, decodeURIComponent(u).replace(/^\/eeuwenland/, '')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1 }), p = await c.newPage(); const logs = []; p.on('pageerror', e => logs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') logs.push('console: ' + m.text()); });
  await p.goto(`http://localhost:${port}/eeuwenland/`); await p.waitForFunction('typeof App!=="undefined"&&App.started', null, { timeout: 90000 });
  const out = await p.evaluate(async () => {
    const r = {}; App.newWorld({ seed: 7, W: 224, H: 320, peoples: [0, 3], title: 'Proefland: één & twee' }); for (let k = 0; k < 6000; k++) simStep(0.5); landDig(60.5, 60.5, 4, 30); App.fav(S.people[0].id);
    const sig = () => S.people.length + ' mensen, ' + S.towns.length + ' dorpen, jaar ' + yearNow() + ', kuilen ' + (S.pits || []).length + ', lievelingen ' + (S.favs || []).length + ', land ' + Array.from(G.terr.subarray(0, 4000)).reduce((a, v) => (a * 31 + v) % 1000003, 7) + ', eigendom ' + Array.from(G.own.subarray(0, 60000)).reduce((a, v) => (a * 31 + v) % 1000003, 7);
    r.before = sig(); await App.save(true); const slot = App.slot; const f = await App.exportWorld(); r.name = f.name; r.kb = Math.round(f.size / 1024);
    App.newWorld({ seed: 9, W: 224, H: 320, peoples: [] }); r.other = sig(); const f2 = await App.exportWorld(slot); r.kb2 = Math.round(f2.size / 1024);
    const m = await App.importWorld(f2); r.after = sig(); r.meta = JSON.stringify(m); r.newSlot = App.slot !== slot; for (let k = 0; k < 600; k++) simStep(0.5); r.alive = S.people.length;
    const m1 = await App.importWorld(f); r.after1 = sig(); r.list = (await App.listSaves()).length; let bad = ''; try { await App.importWorld(new File(['hallo'], 'x.txt')); } catch (e) { bad = e.message; } r.bad = bad; return r;
  });
  console.log(out); const ok = out.before === out.after && out.before === out.after1 && out.newSlot && out.alive > 0 && /geen wereld/.test(out.bad) && out.list >= 3 && /\.eeuwenland$/.test(out.name);
  console.log(logs.length ? logs.join('\n') : 'geen fouten'); console.log(ok && !logs.length ? 'goed: wereld als bestand bewaard en weer geopend' : 'FOUT: TypeError (zie hierboven)'); await b.close(); srv.close(); process.exit(ok && !logs.length ? 0 : 1);
})();
