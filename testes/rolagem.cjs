const { serve, chrome } = require('./servidor.cjs');
(async () => {
  const srv = serve();
  const b = await chrome();
  const u = process.argv[2] || `http://127.0.0.1:${srv.address().port}/`;
  const abre = async (n, o) => { const c = await b.newContext(o), p = await c.newPage();p.setDefaultTimeout(6000); p.on('pageerror', (e) => console.log(n, 'ERR', e.message)); p.on('console', (x) => x.type() === 'error' && console.log(n, x.text())); p.on('response', (r) => r.status() >= 400 && console.log(n, r.status(), r.url())); await p.goto(u); await p.waitForTimeout(2500); return p; };
  const onde = (p) => p.evaluate(() => (scrollY / document.querySelectorAll('.marco')[1].offsetTop).toFixed(2) + ' ' + [...document.querySelectorAll('.fala')].filter((f) => f.style.visibility === 'visible').map((f) => f.innerText.slice(0, 16).replace(/\s+/g, ' ')));
  const cel = { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const celular = async () => {
  let p = await abre('cel', cel); const s = await p.context().newCDPSession(p);
  const gesto = async (dist, speed) => { const y0 = dist < 0 ? 650 : 130, n = Math.max(3, Math.round(Math.abs(dist) / speed * 1000 / 12)), P = (y) => [{ x: 190, y, id: 1 }];
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(y0) });
    for (let i = 1; i <= n; i++) { await p.waitForTimeout(8); await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: P(y0 + dist * i / n) }); }
    await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(2400); return onde(p); };
  await p.screenshot({ path: 'testes/fotos/s-0.png' });
  for (let i = 1; i <= 10; i++) { console.log('rápido', i, await gesto(-400, 9000)); if (i < 10) await p.screenshot({ path: `testes/fotos/s-${i}.png` }); }
  console.log('volta rápido', await gesto(400, 9000)); console.log('volta rápido', await gesto(400, 9000)); console.log('curto rápido', await gesto(-130, 3000)); console.log('lento curto', await gesto(-90, 200));
  await p.evaluate(() => { location.hash = 'chave'; }); await p.waitForTimeout(1500);
  console.log('antes do menu', await onde(p), await p.evaluate(() => [scrollY, document.querySelector('header').className, innerHeight, document.documentElement.scrollHeight].join(' ')));
  await p.tap('summary'); await p.waitForTimeout(300); await p.screenshot({ path: 'testes/fotos/s-menu.png' }); await p.tap('details a[href="#hart"]'); await p.waitForTimeout(2500); console.log('menu HART', await onde(p), await p.evaluate(() => document.querySelector('details').open));
  await p.tap('.fixo'); await p.waitForTimeout(2000); console.log('contato visível', await p.evaluate(() => { const r = document.querySelector('.copia').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }));
  };
  const computador = async () => {
  let p = await abre('pc', { viewport: { width: 1440, height: 810 } });
  for (let i = 0; i < 2; i++) { await p.keyboard.press('PageDown'); await p.waitForTimeout(2200); } console.log('PC PageDown x2', await onde(p));
  const W = async (nome, l, dt) => { for (const d of l) { await p.mouse.wheel(0, d); await p.waitForTimeout(dt); } await p.waitForTimeout(1800); console.log('PC', nome, await onde(p)); };
  await p.keyboard.press('Home'); await p.waitForTimeout(2500);
  await W('1 clique da roda', [100], 0); await W('5 cliques rápidos', [100, 100, 100, 100, 100], 25);
  const inercia = [4, 20, 60, 110, 90, 75, 62, 51, 42, 35, 29, 24, 20, 17, 14, 12, 10, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1];
  await W('touchpad com inércia longa', inercia.flatMap((d) => [d, d]), 20); await W('touchpad de novo', inercia, 16); await W('volta', [-100], 0);
  for (let i = 0; i < 7; i++) { await W('desce', [100], 0); if (i === 2) { await p.screenshot({ path: 'testes/fotos/s-bot.png' }); } } await W('no fim, livre', [100, 100], 200); await W('sobe', [-100, -100, -100], 200); await W('sobe', [-100], 0); await W('sobe', [-100], 0);
  await p.click('header > a[href="#pcm"]'); await p.waitForTimeout(3500); await p.mouse.move(1200, 300); await p.waitForTimeout(9000); await p.screenshot({ path: 'testes/fotos/s-pcm.png' });
  };
  await Promise.all([celular(), computador()]);
  await b.close(); srv.close();
})();
