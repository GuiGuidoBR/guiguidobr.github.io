const { serve, chrome } = require('./servidor.cjs');
(async () => {
  const srv = serve();
  const b = await chrome();
  const u = process.argv[2] || `http://127.0.0.1:${srv.address().port}/`;
  const roda = async (n, vp, cel) => {
    const c = await b.newContext({ viewport: vp, deviceScaleFactor: cel ? 2 : 1, isMobile: cel, hasTouch: cel }), p = await c.newPage(), s = await c.newCDPSession(p);
    p.on('pageerror', (e) => console.log(n, 'ERR', e.message)); p.on('response', (r) => r.status() >= 400 && console.log(n, r.status(), r.url()));
    await p.goto(u); await p.waitForTimeout(1500);
    const est = () => p.evaluate(() => { const f = document.querySelector('.faixa'), c = innerWidth / 2; return { aberto: document.querySelector('.telas').open, y: Math.round(scrollY), fig: [...f.children].findIndex((x) => { const r = x.getBoundingClientRect(); return r.left <= c && r.right >= c; }) + 1, cabe: document.querySelector('.telas').className, corta: [...f.querySelectorAll('figure')].filter((x) => x.classList.contains('rola')).length, larg: document.documentElement.scrollWidth > innerWidth }; });
    for (const [id, k] of [['simueletrica', 'simu'], ['chave', 'chave'], ['hart', 'hart']]) {
      await p.evaluate((h) => { location.hash = h; }, id); await p.waitForFunction((k) => document.querySelector(`[data-ver=${k}]`).closest('.fala').style.visibility === 'visible', k); await p.waitForTimeout(1600);
      await p.screenshot({ path: `testes/fotos/g-${n}-${k}-0.png` });
      const bt = p.locator(`[data-ver=${k}]`); cel ? await bt.tap() : await bt.click(); await p.waitForTimeout(900);
      const L = [await est()]; await p.screenshot({ path: `testes/fotos/g-${n}-${k}-1.png` });
      if (cel) { for (let q = 0; q < 3; q++) { const P = (x) => [{ x, y: 400, id: 1 }]; await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(vp.width - 40) }); for (let i = 1; i < 6; i++) { await p.waitForTimeout(8); await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: P(vp.width - 40 - i * 45) }); } await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(1100); L.push(await est()); await p.screenshot({ path: `testes/fotos/g-${n}-${k}-${q + 2}.png` }); } }
      else { await p.mouse.move(700, 400); await p.mouse.wheel(0, 100); await p.waitForTimeout(900); L.push(await est()); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(900); L.push(await est()); await p.keyboard.press('PageDown'); await p.waitForTimeout(700); L.push(await est()); await p.screenshot({ path: `testes/fotos/g-${n}-${k}-2.png` }); }
      cel ? await p.locator('.fecha').tap() : await p.keyboard.press('Escape'); await p.waitForTimeout(500); L.push(await est());
      console.log(n, k, L.map((e) => `${e.aberto ? 'aberto' : 'fechado'} fig${e.fig} y${e.y}${e.corta ? ' rola' + e.corta : ''}${e.larg ? ' LARGO' : ''} ${e.cabe.slice(6)}`).join(' | '));
    }
  };
  await Promise.all([roda('cel', { width: 390, height: 780 }, true), roda('mini', { width: 320, height: 568 }, true), roda('pc', { width: 1440, height: 810 }, false), roda('note', { width: 1280, height: 640 }, false)]);
  await b.close(); srv.close();
})();
