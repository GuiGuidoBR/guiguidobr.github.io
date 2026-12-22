// Fotos de cada parada em cinco telas, mais a imagem de compartilhamento: node testes/fotos.cjs [só estas paradas, ex. 0,8]
const { serve, chrome } = require('./servidor.cjs');
const so = process.argv[2] && process.argv[2].split(',').map(Number);
(async () => {
  const srv = serve();
  const b = await chrome();
  await Promise.all([[1440, 810, 'pc'], [1280, 640, 'note'], [320, 568, 'mini'], [390, 664, 'cel'], [820, 1180, 'tab']].map(async ([w, h, n]) => {
    const cel = w < 500, c = await b.newContext({ viewport: { width: w, height: h }, isMobile: cel, hasTouch: cel, deviceScaleFactor: cel ? 2 : 1 }), p = await c.newPage();
    p.on('pageerror', (e) => console.log(n, 'ERR', e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForTimeout(2500);
    for (let k = 0; k <= 8; k++) {
      if (so && !so.includes(k)) continue;
      await p.evaluate((k) => scrollTo(0, document.querySelectorAll('.marco')[k].offsetTop), k); await p.waitForTimeout(k ? 3800 : 500); await p.screenshot({ path: `testes/fotos/v-${n}-${k}.png` });
      const m = await p.evaluate((k) => { const f = document.querySelectorAll('.fala')[k], r = f.getBoundingClientRect(); return { alt: Math.round(r.height / innerHeight * 100), topo: Math.round(r.top), vaza: [...f.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > r.right + 1).length, x: document.documentElement.scrollWidth > innerWidth }; }, k);
      if (m.vaza || m.x || m.alt > 68 || m.topo < 0) console.log(n, k, JSON.stringify(m));
    }
  }));
  { const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForTimeout(3000); await p.addStyleTag({ content: 'header,.fala,.barra{display:none!important}' }); await p.waitForTimeout(300); await p.screenshot({ path: 'img/capa.jpg', type: 'jpeg', quality: 88 }); }
  await b.close(); srv.close();
})();
