// Todo cano precisa sair de um equipamento e chegar em outro, sem atravessar nada no caminho.
const { serve, chrome } = require('./servidor.cjs');
(async () => {
  const s = serve(), b = await chrome(), p = await b.newPage({ viewport: { width: 900, height: 600 } }); let erro = 0; p.on('pageerror', (e) => { erro++; console.log('ERR', e.message); });
  await p.goto(`http://127.0.0.1:${s.address().port}/#confere`); await p.waitForFunction(() => window.usina && window.usina.info);
  const r = await p.evaluate(() => {
    const { canos, pecas, cena } = window.usina, extra = []; cena.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.name && o.geometry.type !== 'PlaneGeometry' && o.geometry.type !== 'TubeGeometry' && !o.material.transparent && !o.userData.enfeite) extra.push(o); }); cena.updateMatrixWorld(true);
    const S = pecas.concat(extra).map((o) => { o.geometry.computeBoundingBox(); return { o, b: o.geometry.boundingBox, i: o.matrixWorld.clone().invert(), g: o.geometry.parameters || {} }; });
    const valvula = (x) => { const m = x.o.matrixWorld.elements; return Math.abs(m[12] + 6) < .4 && m[14] === -1; }; // o cano passa mesmo por dentro da válvula
    const dentro = (q, x, f) => { const l = q.clone().applyMatrix4(x.i); if (!x.b.clone().expandByScalar(f).containsPoint(l)) return false; if (x.o.geometry.type !== 'CylinderGeometry' && x.o.geometry.type !== 'ConeGeometry') return true; const h = x.g.height || 1, t = Math.min(1, Math.max(0, l.y / h + .5)), R = x.o.geometry.type === 'ConeGeometry' ? x.g.radius * (1 - t) : x.g.radiusBottom + (x.g.radiusTop - x.g.radiusBottom) * t; return Math.hypot(l.x, l.z) < R + f; };
    const reta = (q, a, c) => { const d = c.clone().sub(a), t = Math.min(1, Math.max(0, q.clone().sub(a).dot(d) / d.lengthSq())); return q.distanceTo(a.clone().addScaledVector(d, t)); };
    const perto = (q, k, f) => canos.some((c, j) => j !== k && c.q.slice(1).some((e, i) => reta(q, c.q[i], e) < c.r + f)), n = (v) => v.toArray().map((x) => +x.toFixed(1)).join(','), soltos = [], choques = new Set();
    canos.forEach((c, k) => {
      const fim = c.q.length - 1, pontas = [c.q[0], c.q[fim]];
      pontas.forEach((q) => { if (!S.some((x) => dentro(q, x, .06)) && !perto(q, k, .02)) soltos.push(`cano ${k} termina no ar em ${n(q)}`); });
      const donos = S.filter((x) => pontas.some((q) => dentro(q, x, c.r + .35)));
      for (let i = 1; i <= fim; i++) { const L = c.q[i].distanceTo(c.q[i - 1]), m = Math.ceil(L / .15); for (let j = 0; j <= m; j++) { const q = c.q[i - 1].clone().lerp(c.q[i], j / m); if (pontas.some((e) => e.distanceTo(q) < .7)) continue;
        S.forEach((x) => { if (!donos.includes(x) && !x.o.userData.vao && !valvula(x) && dentro(q, x, c.r * .55)) choques.add(`cano ${k} em ${n(c.q[i - 1])} > ${n(c.q[i])} passa por ${x.o.geometry.type} ${n(new x.o.position.constructor().setFromMatrixPosition(x.o.matrixWorld))} ${x.b.max.clone().sub(x.b.min).toArray().map((v) => +v.toFixed(1))}`); });
        if (perto(q, k, c.r * .6)) choques.add(`cano ${k} encosta em outro perto de ${n(q)}`); } }
    });
    return { total: canos.length, tri: (() => { let t = 0; cena.traverse((o) => { if (o.isMesh) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }); return Math.round(t); })(), malhas: (() => { let t = 0; cena.traverse((o) => { t += +!!o.isMesh; }); return t; })(), soltos, choques: [...choques] };
  });
  console.log(`${r.total} canos, ${r.soltos.length} pontas soltas, ${r.choques.length} batidas; ${r.malhas} malhas, ${r.tri} triângulos`); [...r.soltos, ...r.choques].forEach((x) => console.log(' ', x));
  await b.close(); s.close(); process.exit(r.soltos.length || r.choques.length || erro ? 1 : 0);
})();
