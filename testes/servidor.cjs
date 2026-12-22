// Servidor local do site. Sozinho: node testes/servidor.cjs [porta]
const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
fs.mkdirSync(path.join(__dirname, 'fotos'), { recursive: true });
const serve = (porta = 0) => http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(raiz, u === '/' ? 'index.html' : path.normalize(u)); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain', 'cache-control': 'no-store' }); r.end(d); }); }).listen(porta, '127.0.0.1');
module.exports = { serve, chrome: () => require('playwright-core').chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }) };
if (require.main === module) { const p = +process.argv[2] || 4173; serve(p); console.log(`Site em http://localhost:${p}`); }
