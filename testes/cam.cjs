// Foto de qualquer ponto da usina: node testes/cam.cjs nome:x,y,z:alvoX,alvoY,alvoZ[:noite] ...
const { serve, chrome } = require('./servidor.cjs');
(async () => {
  const s = serve(), b = await chrome(), p = await b.newPage({ viewport: { width: 1400, height: 800 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/#confere`); await p.waitForTimeout(2500);
  for (const a of process.argv.slice(2)) { const [n, o, t, k] = a.split(':'); await p.evaluate(([o, t, k]) => { window.usina.olhar = [o, t]; }, [o.split(',').map(Number), t.split(',').map(Number)]); await p.waitForTimeout(500); await p.screenshot({ path: `testes/fotos/cam-${n}.png` }); }
  console.log(await p.evaluate(() => JSON.stringify(window.usina.info()))); await b.close(); s.close();
})();
