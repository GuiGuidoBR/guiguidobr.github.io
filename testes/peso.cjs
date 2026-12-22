// Compara o tempo por quadro com a versão publicada, sem placa de vídeo (pior caso): node testes/peso.cjs
const { serve } = require('./servidor.cjs'), { chromium } = require('playwright-core');
(async () => {
  const s = serve(); await new Promise((ok) => s.once('listening', ok));
  for (const u of ['https://guiguidobr.github.io/', `http://127.0.0.1:${s.address().port}/`]) for (const args of [['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync']]) {
    const b = await chromium.launch({ channel: 'chrome', args }), c = await b.newContext({ viewport: { width: 390, height: 780 }, screen: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), p = await c.newPage(); const t0 = Date.now(); await p.goto(u); await p.waitForTimeout(4000);
    console.log(u, args[0], await p.evaluate(() => new Promise((ok) => { let n = 0, t = performance.now(); const f = () => { n++; const d = performance.now() - t; if (d > 5000) ok((d / n).toFixed(1) + ' ms por quadro'); else requestAnimationFrame(f); }; f(); }))); await b.close();
  }
  s.close();
})();
