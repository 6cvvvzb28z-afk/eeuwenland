// Shared helpers for the sound tests: a small local server, headless Chrome and offline rendering of scenes to WAV.
// A scene is { name, sec, every?, info(t) -> info for Sound.update, fx: [[t, kind, distance, strength, pan], ..], sound?, music?, seed?, wait? }; info runs inside the page.
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(ROOT, 'shots');
async function open(o = {}) {
  const saved = {}; const srv = http.createServer((q, a) => {
    const u = new URL(q.url, 'http://x'); if (q.method === 'POST') { const c = []; q.on('data', d => c.push(d)); q.on('end', () => { const f = path.join(o.out || SHOTS, u.searchParams.get('f')); fs.writeFileSync(f, Buffer.concat(c)); saved[u.searchParams.get('f')] = f; a.end('ok'); }); return; }
    if (u.pathname === '/') { a.setHeader('content-type', 'text/html'); a.end('<!doctype html><meta charset=utf-8><title>sound</title><body>' + (o.game ? '' : '<script src="/js/70_sound.js"></script>')); return; }
    if (u.pathname === '/favicon.ico') { a.statusCode = 204; a.end(); return; } const f = path.join(ROOT, u.pathname); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { a.statusCode = 404; a.end(); return; } a.setHeader('content-type', { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream'); a.end(fs.readFileSync(f));
  }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: [o.strict ? '--autoplay-policy=document-user-activation-required' : '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--no-first-run', '--disable-features=OptimizationHints,MediaRouter', ...(o.args || [])] });
  const page = await (await browser.newContext({ hasTouch: true, isMobile: !!o.strict, viewport: { width: 390, height: 844 } })).newPage(); const log = []; page.on('pageerror', e => log.push('pageerror ' + e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') log.push(m.type() + ' ' + m.text()); }); await page.goto(url);
  await page.evaluate(() => {
    window.wavOf = (chs, sr) => { const n = chs[0].length, c = chs.length, b = new ArrayBuffer(44 + n * c * 4), d = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); }; w(0, 'RIFF'); d.setUint32(4, 36 + n * c * 4, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 3, true); d.setUint16(22, c, true); d.setUint32(24, sr, true); d.setUint32(28, sr * c * 4, true); d.setUint16(32, c * 4, true); d.setUint16(34, 32, true); w(36, 'data'); d.setUint32(40, n * c * 4, true); const f = new Float32Array(b, 44); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) f[i * c + k] = chs[k][i]; return b; };
    window.renderScene = async (sc, sr) => {
      const info = new Function('t', 'return (' + sc.info + ')(t)'), step = sc.every || 0.2, o = new OfflineAudioContext(2, Math.ceil(sc.sec * sr), sr), E = Sound._.engine(o, { sync: true, seed: sc.seed || 1, wait: sc.wait, volume: sc.volume }); E.set(sc.sound === undefined ? 1 : sc.sound, sc.music === undefined ? 1 : sc.music, 0.005);
      const fxs = (sc.fx || []).slice(), log = []; let js = 0, ticks = 0, maxV = 0, slow = 0; const err = [];
      const run = t => { const a = performance.now(); try { while (fxs.length && fxs[0][0] <= t + 1e-6) { const f = fxs.shift(); E.fx(f[1], f[2], f[3], f[4]); } const i = info(t); if (sc.set && sc.set[0] <= t && !E.done) { E.done = 1; E.set(sc.set[1], sc.set[2]); } E.tick(i); } catch (e) { err.push(t.toFixed(1) + ' ' + e.stack); } const d = performance.now() - a; js += d; slow = Math.max(slow, d); ticks++; const v = E.V().length; maxV = Math.max(maxV, v); if (Math.round(t / step) % 25 === 0) log.push([+t.toFixed(1), v, E.stats().beds.length, E.stats().made]); };
      run(0); for (let t = step; t < sc.sec - 0.01; t += step) o.suspend(t).then(() => { run(t); o.resume(); });
      const a = performance.now(), b = await o.startRendering(), ms = performance.now() - a, st = E.stats();
      await fetch('/save?f=' + encodeURIComponent('sound_' + sc.name + '.wav'), { method: 'POST', body: wavOf([b.getChannelData(0), b.getChannelData(1)], sr) }); return { name: sc.name, sec: sc.sec, renderMs: Math.round(ms), jsMs: Math.round(js), slowestTick: +slow.toFixed(1), ticks, maxV, log, stats: st, err: err.slice(0, 3) };
    };
  });
  return { page, browser, url, log, saved, render: (sc, sr = 48000) => page.evaluate(([q, r]) => renderScene(q, r), [Object.assign({}, sc, { info: String(sc.info) }), sr]), close: async () => { await browser.close(); srv.close(); } };
}
module.exports = { open, ROOT, SHOTS };
