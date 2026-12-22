// A usina ao fundo, na ordem do processo: cana, moenda, caldeira, evaporação, destilaria e energia.
// Tudo que não se mexe vira uma malha só no fim, para o celular aguentar os detalhes.
window.industria = ({ cena, mat, M, fraco }) => {
const V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), PI = Math.PI;
const U = new THREE.Group(), canos = [];
Object.assign(M, {
  chapa: mat('#D9DDD6'), viga: mat('#3F5B70'), caldeira: mat('#C9472A'), faixa: mat('#F4F1E6'), bagaco: mat('#D9A650', { roughness: 1 }), cana: mat('#8FA03C', { roughness: 1 }),
  vapor: mat('#FFFFFF', { roughness: .5 }), caldo: mat('#D98A1E', { roughness: .5 }), vinho: mat('#A3402F', { roughness: .5 }), ar: mat('#2C7BE5', { roughness: .5 }), inox: mat('#C3CED3', { roughness: .4 }),
  concreto: mat('#CFC8B6', { roughness: 1 }), asfalto: mat('#6E6A66', { roughness: 1 }), grade: mat('#FFC21A'), escuro: mat('#4B4A46'), pele: mat('#9A5F3C'), farda: mat('#1F4FA3'), calca: mat('#2C3340'),
  luz: mat('#FFF3CF', { emissive: '#FFD98A', emissiveIntensity: .15 })
});

/* ---------- peças ---------- */
const por = (g, m, x, y, z, pai = U) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); pai.add(o); return o; };
const caixa = (w, h, d, m, x, y, z, pai) => por(new THREE.BoxGeometry(w, h, d), m, x, y, z, pai);
const cil = (r, h, m, x, y, z, pai, r2 = r, s = r > .7 ? (fraco ? 24 : 32) : r > .2 ? (fraco ? 12 : 18) : fraco ? 6 : 8) => por(new THREE.CylinderGeometry(r2, r, h, s), m, x, y, z, pai);
const grupo = (x, y, z, ry = 0, pai = U) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; pai.add(g); return g; };
function viga(a, b, w, h, m, pai = U) { const o = caixa(w, h, a.distanceTo(b), m, 0, 0, 0, pai); o.position.copy(a).lerp(b, .5); const q = new THREE.Matrix4().lookAt(b, a, Math.abs(b.y - a.y) > a.distanceTo(b) * .999 ? V(0, 0, 1) : Y); o.quaternion.setFromRotationMatrix(q); return o; }
const deita = (o, dir) => { o.quaternion.setFromUnitVectors(Y, dir); return o; };
function vara(a, b, r, m, pai, s) { const d = b.clone().sub(a), o = cil(r, d.length(), m, 0, 0, 0, pai, r, s); o.position.copy(a).addScaledVector(d, .5); return deita(o, d.normalize()); }
// Cano com curvas e flanges. As pontas ficam registradas para o teste que confere se todo cano liga em alguma coisa.
function cano(pts, r, m, flange = true) {
  const q = pts.map((p) => V(...p)), raio = r * 2.6, s = r > .15 ? (fraco ? 10 : 14) : 8, g = new THREE.Group(); let ini = q[0]; U.add(g); g.userData.cano = canos.length; canos.push({ q, r });
  for (let i = 1; i < q.length; i++) {
    const fim = i === q.length - 1, dir = q[i].clone().sub(q[i - 1]).normalize(), a = fim ? q[i] : q[i].clone().addScaledVector(dir, -raio);
    vara(ini, a, r, m, g, s);
    if (flange && ini.distanceTo(a) > 1) [ini, a].forEach((p) => { const o = cil(r * 1.5, .07, m, p.x, p.y, p.z, g, r * 1.5, s); deita(o, dir); });
    if (fim) break;
    const b = q[i].clone().add(q[i + 1].clone().sub(q[i]).setLength(raio)); por(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, q[i], b), 7, r, s), m, 0, 0, 0, g); ini = b;
  }
}
function guarda(pts, fecha) { // guarda-corpo
  const q = pts.map((p) => V(...p)); if (fecha) q.push(q[0]);
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], n = Math.max(1, Math.round(a.distanceTo(b) / 1.3));
    [.5, 1].forEach((h) => vara(a.clone().setY(a.y + h), b.clone().setY(b.y + h), .035, M.grade, U, 6));
    for (let k = 0; k < n; k++) { const p = a.clone().lerp(b, k / n); cil(.035, 1, M.grade, p.x, p.y + .5, p.z, U, .035, 6); }
  }
}
const anel = (x, y, z, r, n = 14) => { cil(r, .1, M.viga, x, y, z, U, r, 28); guarda(Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * 2 * PI) * (r - .06), y, z + Math.sin(k / n * 2 * PI) * (r - .06)]), true); };
function marinheiro(x, z, r, ang, y0, y1, m = M.grade) { // escada vertical com gaiola
  const g = grupo(x + Math.sin(ang) * (r + .16), 0, z + Math.cos(ang) * (r + .16), ang);
  [-.22, .22].forEach((d) => cil(.03, y1 - y0, m, d, (y0 + y1) / 2, 0, g, .03, 5));
  for (let y = y0 + .3; y < y1; y += .36) caixa(.44, .035, .035, m, 0, y, 0, g);
  for (let y = y0 + 2.4; y < y1; y += .95) { const o = por(new THREE.TorusGeometry(.36, .02, 4, 12, PI), m, 0, y, 0, g); o.rotation.x = PI / 2; }
}
function plataforma(x0, x1, z0, z1, y, lados = 'fedt') { // f frente, t trás, e esquerda, d direita
  caixa(x1 - x0, .12, z1 - z0, M.viga, (x0 + x1) / 2, y - .06, (z0 + z1) / 2);
  const l = { f: [[x0, y, z1], [x1, y, z1]], t: [[x0, y, z0], [x1, y, z0]], e: [[x0, y, z0], [x0, y, z1]], d: [[x1, y, z0], [x1, y, z1]] };
  for (const k of lados) guarda(l[k]);
}
function lance(a, b) { // lance de escada
  const p = V(...a), q = V(...b), n = Math.round(Math.abs(q.y - p.y) / .22), lado = V(q.z - p.z, 0, p.x - q.x).normalize().multiplyScalar(.42);
  [-1, 1].forEach((s) => { const e = lado.clone().multiplyScalar(s), c = p.clone().add(e), d = q.clone().add(e); viga(c, d, .06, .2, M.grade); vara(c.setY(c.y + .9), d.setY(d.y + .9), .03, M.grade, U, 6); });
  for (let k = 1; k <= n; k++) { const c = p.clone().lerp(q, k / n); viga(c.clone().add(lado), c.clone().sub(lado), .24, .04, M.viga); }
}
function bomba(x, z, ang, cor = M.azul) { // base, motor e caracol; o bocal fica no centro
  const g = grupo(x, 0, z, ang); caixa(2, .3, .8, M.concreto, -.5, .2, 0, g); deita(cil(.4, .34, M.verde, 0, .75, 0, g), V(0, 0, 1)); deita(cil(.36, .9, cor, -.95, .75, 0, g), V(1, 0, 0)); deita(cil(.4, .1, M.escuro, -1.42, .75, 0, g), V(1, 0, 0));
  deita(cil(.08, .6, M.inox, -.35, .75, 0, g), V(1, 0, 0)); caixa(.3, .26, .3, cor, -.95, 1.18, 0, g); for (let k = 0; k < 4; k++) deita(cil(.4, .03, cor, -.65 - k * .2, .75, 0, g), V(1, 0, 0));
}
function gente(x, y, z, ang, capacete = M.faixa, braco = 0) {
  const g = grupo(x, y, z, ang); [-.11, .11].forEach((d) => { caixa(.17, .8, .2, M.calca, d, .42, 0, g); caixa(.18, .12, .3, M.preto, d, .06, .04, g); });
  caixa(.46, .62, .26, M.farda, 0, 1.12, 0, g); caixa(.47, .08, .27, M.grade, 0, 1.02, 0, g); por(new THREE.SphereGeometry(.15, 12, 10), M.pele, 0, 1.6, 0, g);
  por(new THREE.SphereGeometry(.19, 14, 7, 0, 7, 0, PI / 2), capacete, 0, 1.63, 0, g); cil(.23, .03, capacete, 0, 1.64, .03, g, .23, 14);
  [-1, 1].forEach((l) => { const a = grupo(l * .29, 1.38, 0, 0, g); a.rotation.x = l > 0 ? -braco : -.15; caixa(.12, .58, .14, M.farda, 0, -.26, 0, a); por(new THREE.SphereGeometry(.07, 8, 6), M.pele, 0, -.58, 0, a); });
}
const pocas = []; // onde a luz de cada poste bate no chão
function poste(x, z, ang) { const g = grupo(x, 0, z, ang); pocas.push([x + Math.sin(ang) * 1.5, z + Math.cos(ang) * 1.5, 4.6]); cil(.09, 6.2, M.escuro, 0, 3.1, 0, g, .06); viga(V(0, 6.1, 0), V(0, 6.35, 1.2), .08, .08, M.escuro, g); caixa(.34, .1, .6, M.escuro, 0, 6.38, 1.4, g); caixa(.26, .05, .5, M.luz, 0, 6.31, 1.4, g); }
const nervuras = (x0, x1, y0, y1, z, m, passo = .55) => { for (let x = x0 + passo / 2; x < x1; x += passo) caixa(.07, y1 - y0, .06, m, x, (y0 + y1) / 2, z); };
const nervurasX = (z0, z1, y0, y1, x, m, passo = .55) => { for (let z = z0 + passo / 2; z < z1; z += passo) caixa(.06, y1 - y0, .07, m, x, (y0 + y1) / 2, z); };
// Esteira entre dois pontos: leito, laterais, treliça e o material que anda em cima.
const correias = [];
function esteira(a, b, larg, cor, carga, passo = .5) {
  const p = V(...a), q = V(...b), d = q.clone().sub(p).normalize(), l = V(d.z, 0, -d.x).normalize(), n = d.clone().cross(l).normalize(); if (n.y < 0) n.negate();
  viga(p, q, larg, .08, M.preto);
  [-1, 1].forEach((s) => {
    const e = l.clone().multiplyScalar(s * larg / 2), c = p.clone().add(e), f = q.clone().add(e), tr = p.distanceTo(q), k = Math.round(tr / 1.1);
    viga(c.clone().addScaledVector(n, .18), f.clone().addScaledVector(n, .18), .1, .4, cor); viga(c.clone().addScaledVector(n, -.65), f.clone().addScaledVector(n, -.65), .1, .1, cor);
    for (let i = 0; i < k; i++) viga(c.clone().lerp(f, i / k).addScaledVector(n, i % 2 ? -.65 : 0), c.clone().lerp(f, (i + 1) / k).addScaledVector(n, i % 2 ? 0 : -.65), .06, .06, cor);
  });
  [p, q].forEach((c) => deita(cil(.24, larg + .3, M.escuro, c.x, c.y - .12, c.z), l));
  correias.push({ p: p.addScaledVector(n, .14), q: q.addScaledVector(n, .14), larg, carga, qtd: Math.round(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) ** .5 / passo) * 3, l });
}
const pe = (x, z, y, larg = .9, m = M.viga) => { [-1, 1].forEach((s) => viga(V(x, .05, z + s * (larg / 2 + .25)), V(x, y, z + s * larg / 2), .14, .14, m)); viga(V(x, y * .5, z - larg / 2 - .12), V(x, y * .5, z + larg / 2 + .12), .1, .1, m); };

/* ---------- piso ---------- */
const chapao = (w, d, m, x, y, z) => { const o = caixa(w, .1, d, m, x, y, z); o.userData.chao = true; return o; };
chapao(70, 30, M.piso, 7, 0, -20); chapao(45, 16, M.piso, 4.5, 0, 3); chapao(12.4, 14, M.piso, 33.2, 0, 1.9);
for (let x = -26; x < 42; x += 4) chapao(.05, 29.6, M.concreto, x, .012, -20); for (let z = -32; z < -5; z += 4) chapao(69.6, .05, M.concreto, 7, .012, z);
for (let x = -16; x < 27; x += 4) chapao(.05, 15.6, M.concreto, x, .012, 3); for (const z of [-3, 6]) chapao(44.6, .05, M.concreto, 4.5, .012, z);
[-7.3, -5.7].forEach((z) => chapao(z > -6 ? 32 : 38, .12, M.grade, z > -6 ? -2 : 1, .016, z)); // faixa de pedestre ao longo da rua interna

/* ---------- recepção: hilo, mesa e esteira de cana ---------- */
{
  chapao(9, 14, M.concreto, -23.4, .02, -13);
  // mesa alimentadora inclinada, com a cana em cima
  const a = V(-26.2, 1.1, -12), b = V(-21.6, 2.8, -12); viga(a, b, 6, .25, M.viga);
  [-15, -9].forEach((z) => viga(V(-26.2, 1.7, z), V(-21.6, 3.4, z), .16, 1.3, M.grade)); [-26, -23.9, -21.8].forEach((x, i) => [-14.7, -9.3].forEach((z) => caixa(.24, 1 + i * .85, .24, M.viga, x, .5 + i * .42, z)));
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 170; k++) { const u = rnd(), y = 1.25 + u * 1.7 + rnd() * (.5 + Math.sin(u * PI) * 1.3), z = -12 + (rnd() - .5) * 1.4; const o = cil(.07, 3.6 + rnd() * .8, k % 3 ? M.cana : M.bagaco, -26 + u * 4.2, y, z, U, .07, 5); o.rotation.set(PI / 2 + (rnd() - .5) * .2, 0, (rnd() - .5) * .5); }
  // hilo: pórtico que vira a carga do caminhão
  [-15.9, -8.1].forEach((z) => { viga(V(-26.9, .05, z), V(-25.4, 9, z), .34, .34, M.grade); viga(V(-22.9, .05, z), V(-24.4, 9, z), .34, .34, M.grade); [2.8, 5.6].forEach((y) => viga(V(-26.9 + y / 6, y, z), V(-22.9 - y / 6, y, z), .18, .18, M.grade)); });
  viga(V(-24.9, 9, -16.6), V(-24.9, 9, -7.4), .9, .6, M.grade); caixa(1.5, .9, 1.3, M.viga, -24.9, 9.7, -12); [-13.6, -10.4].forEach((z) => vara(V(-24.9, 8.8, z), V(-25.1, 5.2, z), .035, M.preto, U, 5)); viga(V(-25.1, 5.1, -14.2), V(-25.1, 5.1, -9.8), .26, .3, M.verm);
  for (const z of [-13.4, -12, -10.6]) vara(V(-25.1, 5, z), V(-25.1, 4.3, z), .03, M.preto, U, 5);
  esteira([-21.2, 2.2, -12], [-13.2, 6.05, -12], 1.5, M.grade, M.cana, .34); pe(-18.8, -12, 2.7, 1.3); pe(-16.6, -12, 3.8, 1.3);
}

/* ---------- moenda: galpão aberto, dá para ver os ternos girando ---------- */
const rolos = [];
{
  const azul = M.viga;
  caixa(17, 7, .2, M.parede, -7, 3.5, -15.9); caixa(.2, 7, 8, M.parede, -15.4, 3.5, -12); caixa(.2, 7, 8, M.parede, 1.4, 3.5, -12).userData.vao = true; [[5.45, -10.3], [6.2, -9.2]].forEach(([y, z]) => { const o = deita(cil(.34, .3, azul, 1.5, y, z), V(1, 0, 0)); o.userData.vao = true; }); // luvas por onde os canos cruzam a parede
  caixa(17, 1.7, .22, M.parede, -7, 6.15, -8.1);
  caixa(2.6, 5.4, .2, M.parede, -14.1, 2.65, -8.1); caixa(2.6, 5.4, .2, M.parede, .1, 2.65, -8.1); caixa(1.7, 3, .1, M.verde, .1, 1.5, -7.98); nervuras(-.75, .95, .1, 2.9, -7.93, mat('#007D4C'), .3);
  nervuras(-15.4, 1.4, 5.35, 7, -7.97, M.faixa); nervuras(-15.4, -12.8, 0, 5.3, -7.97, M.faixa); nervurasX(-15.9, -8.1, 0, 7, 1.52, M.faixa); nervurasX(-15.9, -8.1, 0, 7, -15.52, M.faixa);
  caixa(17.2, .34, .3, azul, -7, 5.38, -8.05); caixa(17.3, .22, .5, M.verde, -7, 7.02, -8.05);
  [-12.8, -10, -7.1, -4.2, -1.2].forEach((x) => { caixa(.3, 5.4, .36, azul, x, 2.65, -8.05); viga(V(x, 4.5, -8.05), V(x + (x < -7.1 ? .7 : x > -7.1 ? -.7 : .7), 5.3, -8.05), .14, .14, azul); });
  for (let i = 0; i < 6; i++) { const x = -13.2 + i * 2.5; caixa(1.6, .8, .08, M.vidro, x, 6.2, -7.96); caixa(1.76, .08, .12, azul, x, 6.64, -7.95); caixa(1.76, .08, .12, azul, x, 5.76, -7.95); caixa(.07, .8, .12, azul, x, 6.2, -7.95); }
  for (let i = 0; i < 4; i++) { // telhado dente de serra, com vidro na face alta
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(4.25, 0); s.lineTo(0, 2.1); s.closePath();
    por(new THREE.ExtrudeGeometry(s, { depth: 8.4, bevelEnabled: false }), M.telhado, -15.5 + i * 4.25, 7, -16.2);
    for (let z = -15.9; z < -7.9; z += .62) viga(V(-15.45 + i * 4.25, 9.13, z), V(-11.3 + i * 4.25, 7.06, z), .08, .07, M.viga);
    for (let k = 0; k < 5; k++) caixa(.06, 1.3, 1.3, M.vidro, -15.53 + i * 4.25, 8, -15.2 + k * 1.6);
    cil(.36, .5, M.inox, -13.2 + i * 4.25, 8.3, -10.3); cil(.5, .16, M.inox, -13.2 + i * 4.25, 8.62, -10.3); // exaustores
  }
  caixa(11.6, .5, 6.4, M.concreto, -7, .25, -11.8); guarda([[-12.7, .5, -8.7], [-1.3, .5, -8.7]]);
  caixa(16.6, .4, .3, M.grade, -7, 4.75, -9.3); caixa(16.6, .4, .3, M.grade, -7, 4.75, -14.6); caixa(.7, .5, 5.6, M.grade, -4.2, 5.05, -12); vara(V(-4.2, 4.8, -10), V(-4.2, 4, -10), .03, M.preto, U, 5); caixa(.24, .3, .16, M.verm, -4.2, 3.9, -10);
  for (let k = 0; k < 4; k++) {
    const x = -11.1 + k * 2.75, z0 = -9.5, z1 = -12;
    for (const z of [z0, z1]) { // castelo do terno
      viga(V(x - 1.12, .5, z), V(x - .5, 3.05, z), .28, .3, M.verde); viga(V(x + 1.12, .5, z), V(x + .5, 3.05, z), .28, .3, M.verde); caixa(1.35, .36, .36, M.verde, x, 3.15, z); caixa(2.6, .3, .4, M.verde, x, .62, z);
      cil(.2, .5, M.verm, x, 3.55, z); cil(.28, .1, M.verm, x, 3.82, z);
    }
    rolos.push([x - .53, 1.3, 1], [x + .53, 1.3, 1], [x, 2.24, -1]);
    if (k < 3) { viga(V(x + .85, 1.55, -10.8), V(x + 2.1, 3.3, -10.8), 1.9, .12, M.preto); viga(V(x + .8, 1.68, -10.8), V(x + 2.05, 3.42, -10.8), 1.6, .16, M.bagaco); viga(V(x + 2.05, 3.42, -10.8), V(x + 2.55, 2.75, -10.8), 1.6, .16, M.bagaco); }
    caixa(1.5, 1.2, 1.4, M.azul, x, 1.1, -13.6); deita(cil(.45, 1.5, M.azul, x, 1.2, -14.9), V(0, 0, 1)); // redutor e motor
  }
  viga(V(-13.2, 5.9, -11.4), V(-11.5, 2.95, -10.8), 1.7, .14, M.inox); viga(V(-13.1, 6.05, -11.4), V(-11.4, 3.1, -10.8), 1.4, .16, M.cana);
  caixa(9.6, .1, 1.6, M.caldo, -6.7, .56, -10.75); cil(.62, 1.7, M.inox, -.4, .9, -10.3); cil(.65, .1, azul, -.4, 1.78, -10.3); viga(V(-2, .56, -10.6), V(-.8, .56, -10.4), .5, .1, M.caldo); // calha e tanque do caldo
  caixa(1.5, .5, 2.2, M.concreto, .4, .3, -12.4); deita(cil(.6, 1.3, M.viga, .4, 1.15, -12.4), V(0, 0, 1)); deita(cil(.36, 2, M.inox, .4, 1.15, -12.4), V(0, 0, 1)); // turbina da moenda
  for (let k = 0; k < 4; k++) { cil(.05, .5, M.preto, -11.1 + k * 2.75, 5.2, -11, U, .05); cil(.32, .2, M.luz, -11.1 + k * 2.75, 4.9, -11, U, .16); }
  gente(-5, .5, -9, .4, M.grade); gente(-9.8, .5, -9.1, -.3, M.faixa, .9);
}

/* ---------- bagaço, caldeira, lavador e chaminé ---------- */
{
  esteira([-1.9, 2.5, -13.4], [8.9, 10.9, -17.6], 1.1, M.grade, M.bagaco, .36); pe(2.7, -15.18, 5.5, .9); pe(6.9, -16.8, 8.8, .9);
  const x0 = 8.2, x1 = 12, z0 = -20.8, z1 = -15.8, cx = 10.1;
  caixa(3.8, 9.4, 5, M.caldeira, cx, 5.3, -18.3); caixa(4.2, .7, 5.4, M.concreto, cx, .35, -18.3); nervuras(x0, x1, .8, 10, z1 + .02, M.caldeira, .42); nervurasX(z0, z1, .8, 10, x1 + .02, M.caldeira, .42); nervurasX(z0, z1, .8, 10, x0 - .02, M.caldeira, .42);
  [3.4, 6.4, 9.4].forEach((y) => caixa(4, .26, 5.2, M.viga, cx, y - .25, -18.3));
  for (const x of [7.8, 10.1, 12.4]) for (const z of [-21.1, -18.3, -14.5]) { if (x === 10.1 && z === -18.3) continue; caixa(.26, 11.2, .26, M.viga, x, 5.6, z); }
  for (const y of [3.4, 6.4, 9.4]) { plataforma(7.7, 12.5, -15.75, -14.4, y, 'fed'); }
  for (const [x, a, b] of [[7.8, -21.1, -18.3], [7.8, -18.3, -14.5], [12.4, -21.1, -18.3], [12.4, -18.3, -14.5]]) for (const y of [.4, 6.5]) viga(V(x, y, a), V(x, y + 2.8, b), .12, .12, M.viga);
  lance([8.3, .05, -13.9], [11.7, 3.4, -13.9]); lance([11.7, 3.4, -13.9], [8.3, 6.4, -13.9]); lance([8.3, 6.4, -13.9], [11.7, 9.4, -13.9]);
  [[9, 1.9], [11.2, 1.9]].forEach(([x, y]) => { caixa(1, .9, .16, M.preto, x, y, -15.72); caixa(.7, .5, .06, M.luz, x, y, -15.62); }); // bocas da fornalha
  caixa(4.8, .9, 1.5, M.chapa, cx, 10.4, -17.6); caixa(1.6, .9, 1.4, M.inox, 9, 10.6, -17.6); // moega de bagaço
  const tub = deita(cil(.8, 4.4, M.inox, cx, 11.75, -19.6), V(1, 0, 0)); [-1, 1].forEach((l) => por(new THREE.SphereGeometry(.8, 24, 14), M.inox, cx + l * 2.2, 11.75, -19.6)); [8.9, 11.3].forEach((x) => caixa(.3, 1.6, 1.2, M.viga, x, 10.8, -19.6)); // tubulão
  for (let k = 0; k < 7; k++) vara(V(8.6 + k * .5, 11.2, -19.9), V(8.6 + k * .5, 9.8, -20.9), .07, M.inox);
  plataforma(7.7, 12.5, -21.3, -18.5, 10.25, 'edt');
  // gases: caldeira, lavador, chaminé
  caixa(1.7, 1.5, 1.5, M.inox, 7.6, 6.2, -19); cil(1.05, 7.2, M.inox, 6, 3.7, -19); por(new THREE.ConeGeometry(1.07, .9, 32), M.inox, 6, 7.75, -19); [1.6, 5].forEach((y) => cil(1.09, .14, M.viga, 6, y, -19)); marinheiro(6, -19, 1.05, .6, .1, 7.3);
  { const a = V(5.8, 2.6, -18.6), b = V(4.6, 3.4, -13.6); viga(a, b, 1.3, 1.5, M.inox); [.3, .62].forEach((t) => { const c = a.clone().lerp(b, t), d = b.clone().sub(a).setLength(.07); viga(c, c.clone().add(d), 1.46, 1.66, M.viga); }); } caixa(1.6, 1.8, .9, M.inox, 4.55, 3.4, -13.9);
  const X = 4.4, Z = -13, R = (y) => 1.15 - .35 * y / 19;
  cil(1.75, .7, M.concreto, X, .35, Z, U, 1.6); cil(1.15, 19, M.faixa, X, 9.5, Z, U, .8, 40);
  for (const [y, h, m] of [[17.7, 1.1, M.verm], [15.6, 1.1, M.verm], [19, .35, M.preto], [3.2, .12, M.viga], [6.6, .12, M.viga], [9.4, .12, M.viga]]) cil(R(y - h / 2) + .03, h, m, X, y, Z, U, R(y + h / 2) + .03, 40);
  anel(X, 12.6, Z, 1.65, 12); marinheiro(X, Z, 1, -.75, .7, 13.6); [0, 2.1, 4.2].forEach((a) => por(new THREE.SphereGeometry(.13, 8, 8), M.luz, X + Math.cos(a) * .95, 14.6, Z + Math.sin(a) * .95));
  gente(10.8, 3.4, -14.95, .2, M.grade); gente(11.2, 6.4, -14.9, -.2);
  // pilha de bagaço atrás, alimentada pela segunda esteira
  const pilha = por(new THREE.ConeGeometry(6.2, 5.4, 26, 5), M.bagaco, -1.4, 2.7, -26.5), v = pilha.geometry.attributes.position;
  for (let i = 0; i < v.count; i++) { const n = 1 + Math.sin(v.getX(i) * 2.1 + v.getY(i) * 3) * .05 + Math.cos(v.getZ(i) * 1.7) * .05; v.setX(i, v.getX(i) * n); v.setZ(i, v.getZ(i) * n); } pilha.geometry.computeVertexNormals();
  esteira([8.6, 10.1, -20.4], [-.9, 6.9, -26.3], .9, M.grade, M.bagaco, .4); pe(3.4, -23.6, 7.9, .8);
}

/* ---------- ponte de tubos ---------- */
for (const x of [3.2, 7.2, 11.4, 16.2, 20.4, 24.2]) {
  [-10.9, -8.7].forEach((z) => { caixa(.24, 6, .24, M.viga, x, 3, z); caixa(.5, .24, .5, M.concreto, x, .12, z); }); [4.4, 5.2, 5.92].forEach((y) => caixa(.2, .16, 2.4, M.viga, x, y, -9.8)); viga(V(x, 1.2, -10.9), V(x, 4.2, -8.7), .1, .1, M.viga);
}
[-10.9, -8.7].forEach((z) => caixa(21.2, .16, .14, M.viga, 13.7, 5.92, z));

/* ---------- evaporação: quatro efeitos em série ---------- */
{
  const Z = -15, xs = [15.2, 17.6, 20, 22.4];
  plataforma(14, 23.6, -16.4, -13.6, 2.5, 'fd'); plataforma(14, 23.6, -13.9, -13, 6.1, 'fed');
  for (const x of [14.1, 16.4, 18.8, 21.2, 23.5]) { for (const z of [-16.3, -13.1]) caixa(.24, z > -14 ? 6 : 2.4, .24, M.viga, x, z > -14 ? 3 : 1.2, z); }
  xs.forEach((x, i) => {
    cil(.98, 4.6, M.inox, x, 5, Z); por(new THREE.SphereGeometry(.98, 28, 10, 0, 7, 0, PI / 2), M.inox, x, 7.3, Z).scale.y = .7; cil(.25, 1.1, M.inox, x, 2.15, Z, U, .98, 28);
    [3, 4.6, 6.7].forEach((y) => cil(1.02, .1, M.viga, x, y, Z)); cil(1, .8, i % 2 ? M.azul : M.verde, x, 3.8, Z);
    [5.2, 5.9].forEach((y) => { const o = deita(cil(.17, .1, M.preto, x - .3, y, Z + .96), V(0, 0, 1)); deita(cil(.12, .12, M.luz, x - .3, y, Z + .97), V(0, 0, 1)); });
    // o vapor de um efeito aquece o próximo
    if (i < 3) cano([[x, 7.5, Z], [x, 8.9, Z], [x + 1.2, 8.9, Z], [x + 1.2, 3.4, Z], [x + 2.4, 3.4, Z]], .2, M.vapor);
  });
  marinheiro(22.4, Z, .98, PI / 2, .1, 6.1); gente(18.8, 6.1, -13.4, .3, M.faixa);
  // condensador barométrico
  cil(.62, 2.2, M.azul, 24.9, 8, Z - .8); cil(.62, .7, M.azul, 24.9, 9.4, Z - .8, U, .2); cil(.15, .8, M.azul, 24.9, 6.6, Z - .8, U, .62); [-.7, .7].forEach((d) => [-.7, .7].forEach((e) => caixa(.12, 7.4, .12, M.viga, 24.9 + d, 3.7, Z - .8 + e))); [2.5, 5, 7.3].forEach((y) => { [-.7, .7].forEach((d) => { caixa(1.5, .1, .1, M.viga, 24.9, y, Z - .8 + d); caixa(.1, .1, 1.5, M.viga, 24.9 + d, y, Z - .8); }); });
  cano([[22.4, 7.5, Z], [22.4, 10.6, Z], [24.9, 10.6, Z - .8], [24.9, 9.5, Z - .8]], .24, M.vapor); caixa(1.5, .9, 1.2, M.concreto, 24.9, .5, Z - .8); cano([[24.9, 6.6, Z - .8], [24.9, .7, Z - .8]], .16, M.verde);
}

/* ---------- decantador de caldo, dornas, destilaria e etanol ---------- */
{
  cil(2.5, 4, M.verde, 29, 3.2, -14.5, U, 2.5, 44); cil(.5, 1, M.verde, 29, .75, -14.5, U, 2.5, 44); por(new THREE.ConeGeometry(2.6, .8, 44), M.telhado, 29, 5.6, -14.5); [1.9, 4.6].forEach((y) => cil(2.55, .16, M.viga, 29, y, -14.5, U, 2.55, 44)); for (let k = 0; k < 8; k++) caixa(.22, 1.6, .22, M.viga, 29 + Math.cos(k * PI / 4) * 2.3, .8, -14.5 + Math.sin(k * PI / 4) * 2.3);
  caixa(.7, .5, .7, M.azul, 29, 6.2, -14.5); marinheiro(29, -14.5, 2.5, .5, .1, 5.3);
  [27.2, 30.6, 34].forEach((x, i) => { cil(1.45, 4.6, M.chapa, x, 3.6, -22); cil(.3, 1.2, M.chapa, x, .75, -22, U, 1.45, 32); por(new THREE.ConeGeometry(1.5, .7, 32), M.telhado, x, 6.25, -22); [2, 5].forEach((y) => cil(1.49, .3, M.vinho, x, y, -22)); for (let k = 0; k < 4; k++) caixa(.16, 1.6, .16, M.viga, x + Math.cos(k * PI / 2 + .8) * 1.3, .8, -22 + Math.sin(k * PI / 2 + .8) * 1.3); if (i) cano([[x - 3.4, 4.2, -22], [x, 4.2, -22]], .14, M.vinho); });
  plataforma(26, 35.4, -20.6, -19.8, 5.2, 'fedt'); [26.2, 29, 32, 35.2].forEach((x) => caixa(.18, 5.1, .18, M.viga, x, 2.55, -20.2));
  // colunas
  const col = [[33.4, -14, .8, 13], [36.4, -14, .65, 11], [39.1, -14, .52, 9]];
  col.forEach(([x, z, r, h], i) => { cil(r + .3, .8, M.concreto, x, .4, z); cil(r, h, M.inox, x, h / 2 + .6, z); por(new THREE.SphereGeometry(r, 24, 10, 0, 7, 0, PI / 2), M.inox, x, h + .6, z); for (let y = 1.6; y < h; y += 1.1) cil(r + .04, .08, M.viga, x, y, z); [h * .42 + .6, h * .82 + .6].forEach((y) => anel(x, y, z, r + .62, 9)); marinheiro(x, z, r, .5, .8, h * .82 + 1.6); });
  deita(cil(.5, 2.2, M.azul, 39.4, 11.6, -16.6), V(1, 0, 0)); [38.7, 40.1].forEach((x) => { [-17, -16.2].forEach((z) => caixa(.16, 11, .16, M.viga, x, 5.5, z)); caixa(.16, .16, 1, M.viga, x, 11, -16.6); }); [3, 6, 9].forEach((y) => { [-17, -16.2].forEach((z) => caixa(1.4, .1, .1, M.viga, 39.4, y, z)); });
  cano([[33.4, 13.4, -14], [33.4, 14.8, -14], [35, 14.8, -15.9], [35, 3, -15.9], [36.4, 3, -14]], .16, M.vapor); cano([[36.4, 11.4, -14], [36.4, 12.7, -14], [37.8, 12.7, -15.7], [37.8, 2.6, -15.7], [39.1, 2.6, -14]], .14, M.vapor); cano([[39.1, 9.4, -14], [39.1, 11.6, -14], [39.1, 11.6, -16.6]], .13, M.vapor);
  // tanques de etanol dentro do dique
  [32.2, 38].forEach((x) => { cil(2.4, 4.8, M.faixa, x, 2.45, -29.5, U, 2.4, 44); por(new THREE.ConeGeometry(2.45, .6, 44), M.telhado, x, 5.15, -29.5); cil(2.43, .5, M.azul, x, 4, -29.5, U, 2.43, 44); marinheiro(x, -29.5, 2.4, .4, .1, 5.4); });
  [[35.1, .9, 12.4, .2, -26.3], [35.1, .9, 12.4, .2, -32.9]].forEach(([x, h, w, d, z]) => caixa(w, h, d, M.concreto, x, h / 2, z)); [28.9, 41.3].forEach((x) => caixa(.2, .9, 6.6, M.concreto, x, .45, -29.6));
}

/* ---------- casa de força, transformadores e linha ---------- */
{
  caixa(8.4, 6, 6, M.parede, 18.4, 3, -26); caixa(8.8, .3, 6.4, M.telhado, 18.4, 6.1, -26); nervuras(14.2, 22.6, 0, 5.9, -22.96, M.faixa); nervurasX(-29, -23, 0, 5.9, 14.16, M.faixa); caixa(8.5, .5, .1, M.azul, 18.4, 5.4, -22.9); for (let k = 0; k < 4; k++) caixa(1.4, .9, .08, M.vidro, 15.4 + k * 2, 4.4, -22.9); caixa(1.3, 2.4, .1, M.azul, 21.3, 1.25, -22.9);
  [-1, 1].forEach((d) => { cil(.6, 1, M.inox, 18.4 + d * 2.4, 6.7, -26.5); });
  for (const z of [-24.6, -27.4]) { // transformadores
    caixa(1.5, .3, 1.9, M.concreto, 24.4, .2, z); caixa(1.1, 1.5, 1.3, M.viga, 24.4, 1.1, z); for (let k = 0; k < 5; k++) caixa(.4, 1.2, .08, M.viga, 25.1, 1.1, z - .5 + k * .25); deita(cil(.24, 1.1, M.viga, 24.4, 2.3, z), V(0, 0, 1));
    [-.4, 0, .4].forEach((d) => { cil(.09, .7, M.vinho, 24.1, 2.2, z + d); vara(V(24.1, 2.5, z + d), V(24.1, 5.3, -31 + d * 3), .025, M.preto, U, 4); });
    cano([[22.6, .6, z], [24.4, .6, z]], .1, M.escuro, false);
  }
  const torre = (x, z, h, g) => { const p = (y) => (1 - y / h * .8) * 1.1; for (const a of [-1, 1]) for (const b of [-1, 1]) viga(V(x + a * 1.1, 0, z + b * 1.1), V(x + a * .22, h, z + b * .22), g, g, M.viga); for (let y = 0, k = 0; y < h - 1; y += h / 7, k++) { const c = p(y), d = p(y + h / 7); for (const b of [-1, 1]) { viga(V(x - c, y, z + b * c), V(x + d, y + h / 7, z + b * d), g * .6, g * .6, M.viga); viga(V(x + c, y, z + b * c), V(x - d, y + h / 7, z + b * d), g * .6, g * .6, M.viga); } } [h - .3, h - 2.4].forEach((y) => { viga(V(x - 2.6, y, z), V(x + 2.6, y, z), g, g, M.viga); }); };
  [21.9, 26.3].forEach((x) => caixa(.26, 5.6, .26, M.viga, x, 2.8, -31)); caixa(4.8, .26, .3, M.viga, 24.1, 5.5, -31);
  const T = [[22, -48, 13], [-4, -56, 13], [-32, -58, 13], [-62, -60, 13]]; T.forEach(([x, z, h]) => torre(x, z, h, .17));
  const fio = (a, b, f) => { let ant = a; for (let k = 1; k <= 10; k++) { const t = k / 10, c = a.clone().lerp(b, t); c.y -= Math.sin(t * PI) * f; vara(ant, c, .035, M.preto, U, 4); ant = c; } };
  T.forEach(([x, z, h], i) => { [-2.4, 2.4].forEach((d) => { if (!i) fio(V(24.1 + d * .6, 5.6, -31), V(x + d, h - 2.4, z), .6); else [h - .3, h - 2.4].forEach((y) => fio(V(T[i - 1][0] + d, y, T[i - 1][1]), V(x + d, y, z), 1.5)); }); });
}

/* ---------- armazém de açúcar ---------- */
{
  const g = grupo(-20.5, 0, -27); caixa(11, 4, 10, M.parede, 0, 2, 0, g);
  por(new THREE.CylinderGeometry(5.7, 5.7, 10.4, 40, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2), M.telhado, 0, 3.9, 0, g).scale.y = .62;
  caixa(3.6, 3.2, .12, M.verde, 0, 1.65, 5.05, g); for (let k = 0; k < 6; k++) caixa(3.6, .05, .06, M.faixa, 0, .5 + k * .5, 5.12, g); [-3.7, 3.7].forEach((x) => caixa(1.5, 1, .08, M.vidro, x, 2.6, 5.04, g));
}

/* ---------- torre de resfriamento ---------- */
const helices = [];
{
  const X = 31, Z = -3.6; caixa(8.4, 1, 4.2, M.concreto, X, .5, Z); caixa(8, .1, 3.8, M.agua, X, 1.02, Z); for (const x of [-3.9, -1.3, 1.3, 3.9]) for (const z of [-1.8, 1.8]) caixa(.2, 1.4, .2, M.viga, X + x, 1.6, Z + z);
  caixa(8.2, 2.8, 4, M.azul, X, 3.5, Z); for (let k = 0; k < 6; k++) caixa(8.3, .12, 4.12, M.faixa, X, 2.3 + k * .44, Z); caixa(8.4, .16, 4.2, M.viga, X, 4.95, Z); guarda([[X - 4.1, 5, Z - 2], [X + 4.1, 5, Z - 2], [X + 4.1, 5, Z + 2], [X - 4.1, 5, Z + 2]], true);
  [-2.7, 0, 2.7].forEach((d) => { const c = por(new THREE.CylinderGeometry(1.15, 1, .9, 28, 1, true), mat('#F4F1E6', { side: THREE.DoubleSide }), X + d, 5.45, Z); c.userData.solto = true; helices.push([X + d, 5.6, Z]); });
  marinheiro(X - 2.7, Z + 1.95, .1, 0, .1, 5.9);
}

/* ---------- reservatório, água do tanque e caldeira ---------- */
{
  cil(2, .4, M.concreto, -19.6, .2, -1.6); cil(1.8, 4.4, M.azul, -19.6, 2.5, -1.6); por(new THREE.ConeGeometry(1.86, .6, 36), M.faixa, -19.6, 5, -1.6); cil(1.83, .5, M.faixa, -19.6, 3.7, -1.6); [1.2, 2.6].forEach((y) => cil(1.83, .08, M.viga, -19.6, y, -1.6)); marinheiro(-19.6, -1.6, 1.8, -.7, .3, 5);
  bomba(-15.4, -1.6, PI); cano([[-19.6, .75, -1.6], [-15.4, .75, -1.6]], .2, M.verde);
  // Água em tubo verde, como manda a NBR 6493.
  cano([[-15.4, .9, -1.6], [-15.4, 2.3, -1.6], [-13.6, 2.3, -1.6], [-13.6, 1.2, -1.6], [-12.4, 1.2, -1], [-4, 1.2, -1], [-4, 7.6, -1], [0, 7.6, -1], [0, 6.4, -1]], .2, M.verde);
  cano([[1.8, .75, 0], [4.8, .75, 0], [4.8, .75, -3]], .2, M.verde); bomba(4.8, -3, 0);
  cano([[4.8, .9, -3], [4.8, 4.7, -3], [4.8, 4.7, -9.2], [9.4, 4.7, -9.2], [9.4, 4.7, -16]], .18, M.verde);
  for (const x of [-10, -7.4]) { caixa(.16, 1, .5, M.cinza, x, .55, -1); } caixa(.12, 4.2, .12, M.viga, 4.8, 2.1, -6.2); caixa(.7, .12, .12, M.viga, 4.8, 4.45, -6.2); caixa(.12, .3, .12, M.viga, 4.8, 4.3, -6.2);
  // caldo: moenda, decantador, evaporação e dorna
  cano([[-.4, 1.4, -10.3], [-.4, 5.45, -10.3], [27.4, 5.45, -10.3], [27.4, 5.45, -13.6]], .15, M.caldo); cano([[27.8, 4.65, -13], [27.8, 4.65, -9.9], [15.2, 4.65, -9.9], [15.2, 4.65, -14.4]], .15, M.caldo); cano([[27.2, 3, -15.4], [27.2, 3, -21.2]], .15, M.caldo);
  cano([[34, 2.6, -21.4], [34, 2.6, -18], [33.4, 2.6, -14.4]], .14, M.vinho); cano([[39.4, 11.3, -16.6], [39.4, 1.5, -16.6], [39.4, 1.5, -28.2]], .13, M.inox); cano([[32.2, 1.2, -29.5], [38, 1.2, -29.5]], .13, M.inox); caixa(.14, 1.4, .14, M.viga, 39.4, .7, -20); caixa(.14, 1.4, .14, M.viga, 39.4, .7, -24);
  // vapor da caldeira: moenda e casa de força; o escape volta para a evaporação
  cano([[11.6, 12.3, -19.4], [11.6, 13, -19.4], [13.1, 13, -19.4], [13.1, 6.2, -19.4], [13.1, 6.2, -9.2], [.4, 6.2, -9.2], [.4, 6.2, -12.4], [.4, 1.4, -12.4]], .2, M.vapor); cano([[10.4, 12.3, -19.9], [10.4, 13.6, -19.9], [13.4, 13.6, -21.8], [13.4, 7.4, -21.8], [15.6, 7.4, -24.4], [15.6, 6, -24.4]], .2, M.vapor); cano([[17, 3, -23.2], [17, 3, -18.6], [15.2, 3, -18.6], [15.2, 3, -15.6]], .24, M.vapor);
  caixa(.16, 2.8, .16, M.viga, 17, 1.4, -20.6);
  // água fria da torre para o condensador e de volta
  cano([[27.2, .6, -4.6], [25.9, .6, -4.6], [25.9, .6, -15.8], [25.9, 8.4, -15.8], [24.9, 8.4, -15.8]], .16, M.verde); cano([[24.9, .6, -15.4], [24.9, .6, -2.6], [27.4, .6, -2.6]], .16, M.verde);
  // ar comprimido da válvula de controle
  cil(.55, 1.8, M.ar, -9, 1.15, -6.7); por(new THREE.SphereGeometry(.55, 20, 8, 0, 7, 0, PI / 2), M.ar, -9, 2.05, -6.7); [0, 2.1, 4.2].forEach((a) => caixa(.1, .4, .1, M.escuro, -9 + Math.cos(a) * .45, .2, -6.7 + Math.sin(a) * .45)); cano([[-9, 1.6, -6.7], [-6, 1.6, -6.7], [-6, 2.7, -6.7], [-6, 2.7, -1.2]], .05, M.ar, false);
}
gente(-17.2, .05, .9, 1.9, M.faixa, .8); gente(-20.8, .05, -8.3, -2.2, M.grade, 1.2); gente(6.2, .05, -4.6, -1, M.grade, .7); gente(7.4, .05, -6.4, 1.4); gente(13.4, .05, -5.4, -1.2); gente(27.4, .05, -7.4, .4, M.faixa, .9);
poste(-17.4, -6.6, 0); poste(3, -7, PI * .9); poste(13.2, -6.4, 0); poste(26.4, 2.6, -.8); poste(-26.6, -4, 1.2); poste(28, -18, 0); poste(-13, -19, PI);

/* ---------- junta tudo ---------- */
const pecas = [];
// Funde as peças de um grupo em poucas malhas, com a cor gravada nos vértices. Os materiais em `acesos` ficam separados porque mudam à noite.
function junta(G, destino, acesos) {
  const lotes = new Map(), nm = new THREE.Matrix3(), mx = new THREE.Matrix4(), v = V(0, 0, 0), c = new THREE.Color(), soltos = [], fundidos = []; let sem = 5;
  G.updateMatrixWorld(true); const volta = destino.matrixWorld.clone().invert();
  G.traverse((o) => {
    if (!o.isMesh) return; if (o.userData.solto) return soltos.push(o);
    const g = o.geometry, m = o.material, P = g.attributes.position, Nn = g.attributes.normal, vivo = acesos.includes(m), chao = !!o.userData.chao, chave = chao ? 'chao' : vivo ? m : m.roughness < .6 ? 'liso' : 'fosco';
    if (G === U && o.parent.userData.cano === undefined && !chao) pecas.push(o); fundidos.push(o);
    if (!lotes.has(chave)) lotes.set(chave, { p: [], n: [], c: [], i: [] }); const l = lotes.get(chave), b = l.p.length / 3;
    mx.multiplyMatrices(volta, o.matrixWorld); nm.getNormalMatrix(mx); sem = (sem * 16807) % 2147483647; const tom = chao ? 1 : .96 + sem / 2147483647 * .08;
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).applyMatrix4(mx); l.p.push(v.x, v.y, v.z); const y = v.y; v.fromBufferAttribute(Nn, k).applyMatrix3(nm).normalize(); l.n.push(v.x, v.y, v.z);
      if (!vivo) { c.copy(m.color).multiplyScalar(chao ? 1 : tom * (.7 + .3 * Math.min(1, y / 1.6)) * (v.y < -.5 ? .8 : 1)); l.c.push(c.r, c.g, c.b); } // mais escuro perto do chão
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) l.i.push(b + g.index.getX(k)); else for (let k = 0; k < P.count; k++) l.i.push(b + k);
  });
  lotes.forEach((l, k) => {
    const g = new THREE.BufferGeometry(), vivo = typeof k !== 'string'; g.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(l.n, 3)); if (!vivo) g.setAttribute('color', new THREE.Float32BufferAttribute(l.c, 3)); g.setIndex(l.i);
    const o = new THREE.Mesh(g, vivo ? k : mat('#fff', { vertexColors: true, roughness: k === 'liso' ? .42 : .85, metalness: k === 'liso' ? .06 : 0 })); o.castShadow = k !== 'chao'; o.receiveShadow = true; o.name = 'junta'; destino.add(o);
  });
  soltos.forEach((o) => { o.castShadow = o.receiveShadow = true; destino.attach(o); });
  if (G === destino) fundidos.forEach((o) => { o.parent.remove(o); o.geometry.dispose(); });
}
junta(U, cena, [M.vidro, M.luz]);
if (location.hash === '#confere') window.usina = { canos, pecas, cena };

/* ---------- o que se mexe ---------- */
const O = new THREE.Object3D(), cor = new THREE.Color(), lote = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; cena.add(o); return o; };
const eixo = (g) => { g.rotateX(PI / 2); return g; };
const camisa = lote(eixo(new THREE.CylinderGeometry(.5, .5, 2.1, 12)), mat('#AEB9BE', { roughness: .4, flatShading: true }), 12), raios = lote(new THREE.BoxGeometry(.8, .1, 2.13), M.viga, 24), cubo = lote(eixo(new THREE.CylinderGeometry(.17, .17, 2.8, 14)), M.amarelo, 12);
const pas = lote(new THREE.BoxGeometry(1.9, .05, .26), M.escuro, 6);
const cargas = correias.map((c) => {
  const cana = c.carga === M.cana, o = lote(cana ? eixo(new THREE.CylinderGeometry(.06, .06, .9, 6)) : new THREE.IcosahedronGeometry(.17, 0), mat('#fff', { roughness: 1 }), c.qtd);
  for (let k = 0; k < c.qtd; k++) o.setColorAt(k, cor.copy(k % 4 ? c.carga.color : M.bagaco.color).multiplyScalar(.8 + (k * 37 % 10) / 25)); return { ...c, o, cana };
});
const brilho = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,205,120,1)'); g.addColorStop(.35, 'rgba(255,180,90,.45)'); g.addColorStop(1, 'rgba(255,160,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); })();
const clarao = lote(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), brilho, pocas.length + 3); clarao.castShadow = clarao.receiveShadow = false;
[...pocas, [-7, -6.4, 6], [10.1, -13.4, 4], [18.8, -12, 5]].forEach(([x, z, r], k) => { O.position.set(x, .09, z); O.rotation.set(0, 0, 0); O.scale.set(r, 1, r); O.updateMatrix(); clarao.setMatrixAt(k, O.matrix); });
const lampada = new THREE.PointLight('#FFB866', 0, 13); lampada.position.set(-7, 4.4, -9.6); cena.add(lampada);
const nuvem = (n) => Array.from({ length: n }, () => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), mat('#fff', { transparent: true, roughness: 1, depthWrite: false })); cena.add(o); return o; });
const fumaca = nuvem(11), respiro = nuvem(fraco ? 6 : 12);
return { junta, move: (seg, noite, cel) => {
  rolos.forEach(([x, y, s], k) => {
    const a = seg * .7 * s + k; O.scale.setScalar(1); O.position.set(x, y, -10.75); O.rotation.set(0, 0, a); O.updateMatrix(); camisa.setMatrixAt(k, O.matrix); cubo.setMatrixAt(k, O.matrix);
    raios.setMatrixAt(k * 2, O.matrix); O.rotation.z += PI / 2; O.updateMatrix(); raios.setMatrixAt(k * 2 + 1, O.matrix);
  });
  helices.forEach(([x, y, z], k) => [0, 1].forEach((j) => { O.position.set(x, y, z); O.rotation.set(0, seg * 4 + k + j * PI / 2, 0); O.updateMatrix(); pas.setMatrixAt(k * 2 + j, O.matrix); }));
  cargas.forEach(({ p, q, larg, l, qtd, o, cana }) => {
    for (let k = 0; k < qtd; k++) { const t = (k / qtd + seg * .05) % 1, d = ((k * 53 % 17) / 16 - .5) * (larg - .5); O.position.lerpVectors(p, q, t).addScaledVector(l, d); O.position.y += (k * 29 % 7) * .02; O.rotation.set(k, cana ? k * 1.3 : k * 2, cana ? 0 : k); if (cana) O.rotation.set(0, k * 1.3, 0); O.scale.setScalar(Math.min(1, t * 25, (1 - t) * 25) + .001); O.updateMatrix(); o.setMatrixAt(k, O.matrix); }
    o.instanceMatrix.needsUpdate = true;
  });
  [camisa, raios, cubo, pas].forEach((o) => { o.instanceMatrix.needsUpdate = true; });
  M.vidro.emissiveIntensity = noite * 1.4; M.luz.emissiveIntensity = .15 + noite * 2.4; brilho.opacity = noite * .75; clarao.visible = noite > 0; lampada.intensity = noite * 2.2;
  fumaca.forEach((o, k) => { const u = (k / fumaca.length + seg * .045) % 1; o.position.set(4.4 + u * u * 9, 19.4 + u * 8, -13 - u * 2); o.scale.setScalar(.6 + u * 2.4); o.material.opacity = (cel ? .28 : .85) * (1 - u) * Math.min(1, u * 8); });
  respiro.forEach((o, k) => { const b = k % 3, u = (Math.floor(k / 3) / Math.ceil(respiro.length / 3) + b * .13 + seg * .09) % 1, h = helices[b]; o.position.set(h[0] + u * u * 2.2, h[1] + .5 + u * 4.5, h[2]); o.scale.setScalar(.5 + u * 1.1); o.material.opacity = .32 * (1 - u) * Math.min(1, u * 6); });
} };
};
