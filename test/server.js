// npm start : serves the game on http://localhost:8080 (add "dist" to serve the home screen version)
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', process.argv[2] || ''), port = +(process.env.PORT || 8080);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer((q, r) => {
  let f = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]))); if (!f.startsWith(path.normalize(root))) { r.writeHead(403); return r.end(); }
  if (f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end('niet gevonden'); } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(d); });
}).listen(port, () => console.log(`Eeuwenland draait op http://localhost:${port}`));
