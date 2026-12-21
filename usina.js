(() => {
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const viagem = $('.viagem'), palco = $('.palco'), tela = $('canvas'), nome = $('.nome');
const falas = $$('.fala'), etqs = $$('.etq'), menu = $$('header > a:not(.fixo)'), marcos = $$('.marco');
const N = falas.length - 1;
[...'Guilherme Guido'].forEach((c, k) => { // letra por letra, para a entrada
  if (c === ' ') return nome.append(' ');
  let w = nome.lastElementChild; if (!w || nome.lastChild.nodeType === 3) { w = document.createElement('span'); w.style.whiteSpace = 'nowrap'; w.ariaHidden = 'true'; nome.append(w); }
  const l = document.createElement('i'); l.textContent = c; l.style.setProperty('--k', k); w.append(l);
});
// Um marco por parada: serve de âncora para o menu e de encaixe para o toque.
marcos.forEach((m, i) => { m.style.top = `calc(var(--passo)*${i})`; });
const gaveta = $('header details'), copia = $('.copia');
gaveta.addEventListener('click', (e) => { if (e.target.closest('a')) gaveta.open = false; });
document.addEventListener('pointerdown', (e) => { if (!gaveta.contains(e.target)) gaveta.open = false; });
copia.addEventListener('click', () => {
  const diz = (t) => { copia.textContent = t; setTimeout(() => { copia.textContent = 'Copiar e-mail'; }, 2200); };
  if (!navigator.clipboard) return diz('Não deu para copiar');
  navigator.clipboard.writeText(copia.previousElementSibling.textContent).then(() => diz('E-mail copiado'), () => diz('Não deu para copiar'));
});
function sem3D() {
  document.documentElement.classList.add('sem3d');
  marcos.forEach((m, i) => { m.remove(); if (m.id) falas[i].id = m.id; });
  falas.forEach((f) => {
    if (!IMG[f.dataset.img]) return;
    const i = new Image(); i.src = IMG[f.dataset.img]; i.alt = 'Tela do ' + f.querySelector('h2').textContent.replace(/\u00ad/g, ''); f.append(i);
  });
}
if (!window.THREE) return sem3D();
let R;
try { R = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true }); } catch (e) { return sem3D(); }

const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fraco = Math.min(screen.width, screen.height) < 600;
R.outputEncoding = THREE.sRGBEncoding;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const cena = new THREE.Scene(); cena.fog = new THREE.Fog('#fff', 45, 130);
const cam = new THREE.PerspectiveCamera(34, 1, .1, 260);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- materiais e peças ---------- */
const mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .75, metalness: 0, ...o });
const M = {
  terra: mat('#C2511F', { roughness: 1 }), piso: mat('#E9E1CC', { roughness: 1 }),
  aco: mat('#EEF3F4', { roughness: .5, metalness: .1, side: THREE.DoubleSide }),
  agua: mat('#0A9BE0', { roughness: .2 }), verde: mat('#00935A', { roughness: .5 }), amarelo: mat('#FFC21A'), preto: mat('#22251F'),
  azul: mat('#0F5BD0', { roughness: .4 }), verm: mat('#E0301A'), parede: mat('#FFE2B4'), telhado: mat('#5F7F96'), cinza: mat('#8B9291'),
  madeira: mat('#D08F45'), vidro: mat('#5E7C88', { emissive: '#FFB84A', emissiveIntensity: 0 })
};
const por = (g, m, x, y, z, pai = cena) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
const caixa = (w, h, d, m, x, y, z, pai) => por(new THREE.BoxGeometry(w, h, d), m, x, y, z, pai);
const cil = (r, h, m, x, y, z, pai, r2 = r, s = 28) => por(new THREE.CylinderGeometry(r2, r, h, s), m, x, y, z, pai);
function cano(pts, r, m) {
  const c = new THREE.CurvePath(), q = pts.map((p) => V(...p)), raio = r * 2.6; let ini = q[0];
  for (let i = 1; i < q.length - 1; i++) {
    const a = q[i].clone().add(q[i - 1].clone().sub(q[i]).setLength(raio)), b = q[i].clone().add(q[i + 1].clone().sub(q[i]).setLength(raio));
    c.add(new THREE.LineCurve3(ini, a)); c.add(new THREE.QuadraticBezierCurve3(a, q[i], b)); ini = b;
  }
  c.add(new THREE.LineCurve3(ini, q[q.length - 1]));
  por(new THREE.TubeGeometry(c, q.length * 40, r, 14), m, 0, 0, 0); return c;
}
function quadro(w, h, desenha) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  return { t, pinta: (...a) => { desenha(x, w, h, ...a); t.needsUpdate = true; } };
}
const luzido = (t, o) => new THREE.MeshBasicMaterial({ map: t, fog: false, ...o });
function foto(n) {
  const t = new THREE.Texture(); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; R.initTexture(t); }; i.src = IMG[n]; return luzido(t);
}
const plano = (w, h, m, x, y, z, pai) => { const o = por(new THREE.PlaneGeometry(w, h), m, x, y, z, pai); o.castShadow = o.receiveShadow = false; return o; };
const f = (n) => `900 ${n}px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif`;

/* ---------- terreno e canavial ---------- */
const chao = por(new THREE.PlaneGeometry(400, 400), M.terra, 0, 0, 0); chao.rotation.x = -Math.PI / 2; chao.castShadow = false;
caixa(42, .1, 27, M.piso, 6, 0, -2.5);
const vento = { value: 0 };
{
  const p = [], n = [], ix = [];
  for (let k = 0; k < 4; k++) { // folhas arqueadas em volta do colmo
    const a = k * 1.57 + .4, dx = Math.cos(a), dz = Math.sin(a), b = p.length / 3;
    for (let j = 0; j <= 3; j++) {
      const t = j / 3, r = t * t * .75, y = t * (2.7 - k * .25) - t * t * t * .55, l = .1 * (1 - t * .92);
      p.push(dx * r - dz * l, y, dz * r + dx * l, dx * r + dz * l, y, dz * r - dx * l);
      n.push(dx * .4, .9, dz * .4, dx * .4, .9, dz * .4);
      if (j) { const q = b + j * 2; ix.push(q - 2, q - 1, q, q - 1, q + 1, q); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix);
  const m = mat('#fff', { side: THREE.DoubleSide, roughness: .9 });
  m.onBeforeCompile = (s) => {
    s.uniforms.vento = vento;
    s.vertexShader = 'uniform float vento;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float fz=instanceMatrix[3].x*.35+instanceMatrix[3].z*.2; transformed.x+=sin(vento+fz)*.05*position.y*position.y;');
  };
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lug = [], passoZ = fraco ? 1.5 : 1.15, passoX = fraco ? .95 : .7;
  for (let z = -62; z < 60; z += passoZ) for (let x = -62; x < 74; x += passoX) {
    if (x > -17 && x < 29 && z > -18 && z < 14) continue; // pátio
    if (x > -27.4 && x < -14 && z > -6 && z < 20) continue; // beira da estrada, onde fica o celular do bot
    if (x > 5 && x < 25 && z > 0 && z < 27) continue; // frente do painel e da sala
    if (Math.abs(z - 34) < 1.6 || Math.abs(x - 40) < 2 || Math.abs(x + 30) < 2.6) continue; // carreadores
    lug.push([x + rnd() * .4, z + rnd() * .3, rnd()]);
  }
  const c = new THREE.InstancedMesh(g, m, lug.length), o = new THREE.Object3D(), cor = new THREE.Color();
  lug.forEach(([x, z, r], i) => {
    o.position.set(x, 0, z); o.rotation.y = r * 6.3; o.scale.setScalar(.8 + r * .5); o.updateMatrix(); c.setMatrixAt(i, o.matrix);
    c.setColorAt(i, cor.setHSL(.24 + r * .06, .72, .3 + (r * 7 % 1) * .14));
  });
  c.frustumCulled = false; c.receiveShadow = true; cena.add(c);
}

/* ---------- usina ao fundo ---------- */
caixa(17, 7, 8, M.parede, -7, 3.5, -12);
for (let i = 0; i < 4; i++) { // telhado dente de serra
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(4.25, 0); s.lineTo(0, 2.1); s.closePath();
  por(new THREE.ExtrudeGeometry(s, { depth: 8.4, bevelEnabled: false }), M.telhado, -15.5 + i * 4.25, 7, -16.2);
}
for (let i = 0; i < 6; i++) caixa(1.7, 1.5, .1, M.vidro, -14 + i * 2.8, 4.6, -7.98);
caixa(3.2, 3.4, .12, M.verde, -12.4, 1.7, -7.97);
cil(1.15, 19, M.parede, 4.4, 9.5, -13, cena, .8); cil(.88, 1.5, M.verm, 4.4, 16.6, -13, cena, .84); cil(.83, .3, M.preto, 4.4, 19, -13);
[[10.5, 2.7, 6], [16.6, 2.7, 6]].forEach(([x, r, h]) => { cil(r, h, M.aco, x, h / 2, -12.4); por(new THREE.ConeGeometry(r + .1, .9, 32), M.telhado, x, h + .45, -12.4); });
{ const e = caixa(13, .9, 1.3, M.amarelo, -20.5, 5.2, -12); e.rotation.z = .42; caixa(.3, 4.2, .9, M.cinza, -21.5, 2.1, -12); caixa(.3, 2.4, .9, M.cinza, -25, 1.2, -12); }
cano([[1.5, 4, -9], [8, 4, -9], [8, 4, -12.4]], .2, M.cinza);
const fumaca = Array.from({ length: 11 }, () => { const o = por(new THREE.IcosahedronGeometry(1, 2), mat('#fff', { transparent: true, roughness: 1 }), 0, 0, 0); o.castShadow = o.receiveShadow = false; return o; });

/* ---------- tanque em corte ---------- */
const TR = 2.2, TH = 6, base = .35;
cil(TR + .25, .35, M.piso, 0, .2, 0, cena, TR + .25, 48);
{
  const abre = 1.9; // a abertura olha para +z
  por(new THREE.CylinderGeometry(TR, TR, TH, 64, 1, true, abre / 2, Math.PI * 2 - abre), M.aco, 0, base + TH / 2, 0);
  por(new THREE.CylinderGeometry(.35, TR + .08, .7, 64), M.aco, 0, base + TH + .35, 0);
  [1, -1].forEach((l) => caixa(.12, TH, .16, M.verm, l * TR * Math.sin(abre / 2), base + TH / 2, TR * Math.cos(abre / 2)));
  const arco = por(new THREE.TorusGeometry(TR - .03, .05, 10, 60, abre), M.amarelo, 0, base + TH * .6, 0); arco.rotation.set(Math.PI / 2, 0, Math.PI / 2 - abre / 2);
}
const regua = quadro(128, 1024, (x, w, h) => {
  x.fillStyle = '#F6F6F1'; x.fillRect(0, 0, w, h); x.fillStyle = '#1B1D1A'; x.textAlign = 'right'; x.font = f(58);
  for (let i = 0; i <= 20; i++) { const y = h - 8 - i / 20 * (h - 16); x.fillRect(w - (i % 2 ? 22 : 40), y - 3, 40, 6); if (i % 4 === 0 && i && i < 20) x.fillText(i * 5, w - 46, y + 20); }
});
plano(.75, TH, new THREE.MeshStandardMaterial({ map: regua.t, roughness: .8 }), -2.24, base + TH / 2, 1.42);
const agua = cil(TR - .06, 1, M.agua, 0, 0, 0, cena, TR - .06, 64);
const espuma = por(new THREE.TorusGeometry(TR - .08, .035, 8, 64), mat('#CDEAF1'), 0, 0, 0); espuma.rotation.x = Math.PI / 2;
// Água em tubo verde, como manda a NBR 6493.
cano([[-16, 1.2, -1], [-4, 1.2, -1], [-4, 7.6, -1], [0, 7.6, -1], [0, 6.4, -1]], .2, M.verde);
cano([[1.8, .75, 0], [5, .75, 0], [5, .75, -8]], .2, M.verde);
for (const x of [-10, -7.4]) caixa(.16, 1.1, .5, M.cinza, x, .55, -1);
const jato = cil(.13, 1, M.agua, 0, 0, -1);
// válvula
[1, -1].forEach((l) => { const c = por(new THREE.ConeGeometry(.42, .55, 24), M.azul, -6 + l * .26, 1.2, -1); c.rotation.z = l * Math.PI / 2; });
cil(.06, 1, M.aco, -6, 1.8, -1); cil(.55, .3, M.azul, -6, 2.45, -1, cena, .5); por(new THREE.SphereGeometry(.5, 24, 10, 0, 6.3, 0, 1.57), M.azul, -6, 2.6, -1);
const haste = caixa(.34, .08, .34, M.amarelo, -6, 1.8, -1);
const pvalv = quadro(320, 170, (x, w, h, v) => { x.fillStyle = '#FFC21A'; x.fillRect(0, 0, w, h); x.fillStyle = '#1B1D1A'; x.textAlign = 'center'; x.font = f(48); x.fillText('VÁLVULA', w / 2, 52); x.font = f(110); x.fillText(v + '%', w / 2, 148); });
caixa(1.35, .74, .06, M.preto, -6, 3.75, -1); plano(1.3, .69, luzido(pvalv.t, { fog: true }), -6, 3.75, -.96); caixa(.06, .4, .06, M.preto, -6, 3.25, -1);

/* ---------- transmissor ---------- */
const lit = new THREE.Group(); lit.position.set(-2.55, 1.75, 2.35); lit.rotation.y = -.12; cena.add(lit);
{
  const deita = (r, h, m, z) => { const o = cil(r, h, m, 0, 0, z, lit, r, 36); o.rotation.x = Math.PI / 2; };
  deita(.46, .62, M.azul, 0); deita(.52, .14, M.azul, .3); deita(.43, .02, M.preto, .38);
  cil(.15, .4, M.azul, 0, -.6, 0, lit); caixa(.6, .42, .5, M.aco, 0, -.98, 0, lit);
  const e = cil(.12, .34, M.cinza, .56, 0, 0, lit); e.rotation.z = Math.PI / 2;
}
const lcd = quadro(300, 190, (x, w, h, v) => { x.fillStyle = '#C9D6B4'; x.fillRect(0, 0, w, h); x.fillStyle = '#1B1D1A'; x.textAlign = 'center'; x.font = f(150); x.fillText(v, w / 2, 132); x.font = f(42); x.fillText('NÍVEL  %', w / 2, 176); });
plano(.62, .39, luzido(lcd.t), 0, 0, .4, lit);
cano([[-2.55, .77, 2.35], [-2, .77, 1.9], [-1.3, .77, 1.2]], .08, M.aco);
caixa(.12, .8, .12, M.cinza, -2.55, .4, 2.2);
const cabo = cano([[-1.9, 1.75, 2.27], [-1.7, 1.75, 2.27], [-1.7, .12, 3.3], [7, .12, 3.3], [7, .12, 1], [12.4, .12, 1], [12.4, .12, 3], [15.5, .12, 3], [15.5, .12, -1]], .05, M.preto);
const pulsos = Array.from({ length: 9 }, () => { const o = por(new THREE.SphereGeometry(.1, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFC21A' }), 0, 0, 0); o.castShadow = false; return o; });

/* ---------- painel elétrico: atrás das portas, o SimuEletrica ---------- */
const portas = [];
{
  const X = 9.2, Z = 1, W = 3.5, H = 2.19, porta = mat('#DDE0DB');
  caixa(W + .2, H + .5, .7, mat('#C9CDC8'), X, H / 2 + .4, Z); caixa(W + .3, .2, .8, M.preto, X, .15, Z);
  plano(W, H, foto('simu'), X, H / 2 + .4, Z + .36);
  const raio = quadro(256, 230, (x) => {
    const pol = (c, ...q) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < q.length; i += 2) x.lineTo(q[i], q[i + 1]); x.fill(); };
    pol('#FFC21A', 128, 8, 250, 222, 6, 222); pol('#1B1D1A', 146, 62, 92, 150, 126, 150, 108, 208, 166, 122, 132, 122);
  });
  raio.pinta();
  [-1, 1].forEach((l) => {
    const g = new THREE.Group(); g.position.set(X + l * (W / 2 + .08), H / 2 + .4, Z + .4); cena.add(g); portas.push([g, l]);
    caixa(W / 2 + .06, H + .4, .07, porta, -l * (W / 4 + .03), 0, 0, g); caixa(.07, .34, .1, M.preto, -l * (W / 2 - .12), 0, .07, g);
    if (l < 0) plano(.5, .45, new THREE.MeshStandardMaterial({ map: raio.t, transparent: true }), W / 4, .35, .045, g);
  });
}

/* ---------- sala de controle ---------- */
{
  const X = 19, Z = -2;
  caixa(8, .2, 6, M.cinza, X, .1, Z); caixa(8, 4.2, .2, mat('#39434A'), X, 2.1, Z - 3);
  caixa(.2, 4.2, 6, M.parede, X - 4, 2.1, Z); caixa(.2, 4.2, 6, M.parede, X + 4, 2.1, Z); caixa(8.8, .3, 6.8, M.telhado, X, 4.3, Z); caixa(8, .5, .25, M.verde, X, 3.95, Z + 3.1);
  caixa(5.2, .12, 1.3, M.madeira, X, 1, Z - 1.6); [-2.4, 2.4].forEach((d) => caixa(.12, .9, 1.1, M.preto, X + d, .5, Z - 1.6));
  caixa(3.5, 2.05, .1, M.preto, X, 2.4, Z - 1.9); caixa(.3, .4, .2, M.preto, X, 1.25, Z - 1.95); caixa(1.2, .05, .4, M.preto, X, 1.09, Z - 1.2);
}
const luzSala = new THREE.PointLight('#CFE6FF', .7, 9); luzSala.position.set(19, 3.7, -1.2); cena.add(luzSala);
const sup = quadro(1200, 690, (x, w, h) => {
  x.fillStyle = '#D5D9DA'; x.fillRect(0, 0, w, h); x.fillStyle = '#1B1D1A'; x.textAlign = 'left'; x.font = f(64); x.fillText('NÍVEL DO TANQUE', 44, 78);
  const px = (i) => 44 + i * 8.6, py = (v) => 590 - (v - 35) * 14.5;
  x.strokeStyle = '#B4BBBD'; x.lineWidth = 2; x.fillStyle = '#50595D'; x.font = '600 30px "Sofia Sans",sans-serif';
  [40, 50, 60].forEach((v) => { x.beginPath(); x.moveTo(44, py(v)); x.lineTo(px(100), py(v)); x.stroke(); x.fillText(v + '%', 48, py(v) + (v === 40 ? 36 : -12)); });
  const linha = (c, fn) => { x.strokeStyle = c; x.lineWidth = 8; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= 100; i++) x.lineTo(px(i), py(fn(i))); x.stroke(); };
  const s = (i) => { const t = Math.min(1, Math.max(0, (i - 32) / 50)); return t * t * (3 - 2 * t); };
  linha('#0B4F9E', (i) => 60 + (Math.sin(i * .9) + Math.sin(i * 2.3 + 1)) * .16); linha('#B8321A', (i) => 50 - 6.7 * s(i) + (Math.sin(i * 1.3) + Math.sin(i * 2.9)) * .13);
  const lado = (c, n, v, y) => { x.fillStyle = c; x.font = f(56); x.fillText(n, px(100) + 24, y - 12); x.font = f(120); x.fillText(v, px(100) + 24, y + 84); };
  lado('#0B4F9E', 'NÍVEL', '60%', py(60)); lado('#B8321A', 'VÁLVULA', '43%', py(43.3));
});
plano(3.3, 1.9, luzido(sup.t), 19, 2.4, -3.84);

/* ---------- bancada: celular e notebook ---------- */
{
  const b = new THREE.Group(); b.position.set(-8.4, 0, 6.6); b.rotation.y = -.72; cena.add(b);
  caixa(4.7, .12, 1.5, M.madeira, 0, 1, 0, b); caixa(4.2, .08, 1.2, M.madeira, 0, .35, 0, b);
  [[-2.1, -.6], [2.1, -.6], [-2.1, .6], [2.1, .6]].forEach(([x, z]) => caixa(.12, 1, .12, M.verde, x, .5, z, b));
  const cel = new THREE.Group(); cel.position.set(-1.5, 1.74, .1); cel.rotation.x = -.14; b.add(cel);
  caixa(.84, 1.4, .07, M.preto, 0, 0, 0, cel); plano(.77, 1.266, foto('crono'), 0, 0, .037, cel); caixa(.6, .5, .4, M.verm, -1.5, 1.3, -.3, b);
  const nb = new THREE.Group(); nb.position.set(1.1, 1.06, 0); b.add(nb);
  caixa(1.9, .07, 1.15, M.cinza, 0, .04, .2, nb); caixa(1.7, .02, .55, M.preto, 0, .085, .05, nb);
  const tp = new THREE.Group(); tp.position.set(0, .08, -.36); tp.rotation.x = -.16; nb.add(tp);
  caixa(1.9, 1.24, .06, M.preto, 0, .62, 0, tp); plano(1.8, 1.125, foto('hart'), 0, .62, .032, tp);
}
cano([[-6.9, 1.15, 5.7], [-6.2, 1.15, 5], [-6.2, .12, 4.4], [-2.55, .12, 3.4], [-2.55, .7, 2.6]], .035, M.verm);

/* ---------- celular do bot, na beira da estrada ---------- */
const zap = quadro(620, 1180, (x, w, h) => {
  const t = (s, px, py, c = '#1B1D1A', q = '600 34px') => { x.fillStyle = c; x.font = q + ' "Sofia Sans",sans-serif'; x.textAlign = 'left'; x.fillText(s, px, py); };
  const balao = (c, bx, by, bw, bh) => { x.fillStyle = c; x.beginPath(); const r = 22; x.moveTo(bx + r, by); x.arcTo(bx + bw, by, bx + bw, by + bh, r); x.arcTo(bx + bw, by + bh, bx, by + bh, r); x.arcTo(bx, by + bh, bx, by, r); x.arcTo(bx, by, bx + bw, by, r); x.fill(); };
  x.fillStyle = '#E9E2D6'; x.fillRect(0, 0, w, h); x.fillStyle = '#0B6B45'; x.fillRect(0, 0, w, 150);
  t('Grupo da usina', 40, 80, '#fff', '700 46px'); t('Bot, Moenda, Elétrica', 40, 122, '#CDE6DA', '400 30px');
  balao('#fff', 28, 190, 520, 270); t('CHEGOU CANA!', 58, 256, '#1B1D1A', '700 50px'); t('O estoque estava zerado', 58, 316, undefined, '400 38px'); t('e agora há cana', 58, 364, undefined, '400 38px'); t('disponível.', 58, 412, undefined, '400 38px');
  balao('#CFEFC2', 352, 500, 240, 92); t('moenda', 392, 560, '#1B1D1A', '400 42px');
  balao('#fff', 28, 632, 540, 330); t('Informações Moenda', 58, 696, '#1B1D1A', '700 44px'); t('1ª turbina, caldo primário,', 58, 756, undefined, '400 38px'); t('caldo secundário e', 58, 804, undefined, '400 38px'); t('embebição.', 58, 852, undefined, '400 38px'); t('Moagem normal', 58, 922, '#0B6B45', '700 42px');
  balao('#fff', 28, 1050, 564, 92); t('Mensagem', 62, 1108, '#7B7F78', '400 38px');
});
{
  const g = new THREE.Group(); g.position.set(-23, 2.35, 6.5); g.rotation.y = .5; cena.add(g);
  caixa(1.32, 2.46, .12, M.preto, 0, 0, 0, g); plano(1.22, 2.32, luzido(zap.t), 0, 0, .065, g);
  caixa(.16, 1.3, .16, M.amarelo, 0, -1.75, -.06, g); caixa(.9, .14, .7, M.piso, 0, -2.3, -.06, g);
}

/* ---------- treminhão de cana no carreador ---------- */
const farol = mat('#FFF3CF', { emissive: '#FFE9A8', emissiveIntensity: .2 }), lanterna = mat('#C23A1E', { emissive: '#FF2A10', emissiveIntensity: .1 });
const treminhao = new THREE.Group(); treminhao.position.x = -30; cena.add(treminhao);
{
  const carga = mat('#8C7A3E', { roughness: 1 }), roda = (z) => [-1, 1].forEach((l) => { const r = cil(.55, .4, M.preto, l * 1.05, .55, z, treminhao, .55, 18); r.rotation.z = Math.PI / 2; });
  caixa(2.4, 2.3, 2, M.verm, 0, 1.9, 7.6, treminhao); caixa(2.1, .85, .1, M.preto, 0, 2.35, 8.62, treminhao); caixa(2, .3, 17, M.preto, 0, .85, -.6, treminhao);
  [-.75, .75].forEach((x) => { caixa(.4, .3, .1, farol, x, 1.15, 8.63, treminhao); caixa(.35, .25, .1, lanterna, x, 1.2, -9.12, treminhao); });
  [2.2, -5].forEach((z) => {
    caixa(2.5, .2, 6.6, M.amarelo, 0, 1.15, z, treminhao);
    [-1.2, 1.2].forEach((x) => { for (let k = -3; k <= 3; k += 1.5) caixa(.1, 2.6, .14, M.amarelo, x, 2.4, z + k, treminhao); });
    caixa(2.2, 2.3, 6.3, carga, 0, 2.4, z, treminhao);
    for (let k = 0; k < 26; k++) { const c = cil(.09, 5.4 + (k % 4) * .4, carga, Math.sin(k * 7) * .95, 3.55 + (k % 5) * .1, z + Math.sin(k * 3) * .4, treminhao, .09, 6); c.rotation.set(Math.PI / 2 + Math.sin(k) * .06, 0, Math.sin(k * 5) * .12); }
  });
  [7.4, 4.4, 3.2, .2, -2.8, -4, -7].forEach(roda);
}
const estrelas = (() => {
  const v = []; for (let k = 0; k < 420; k++) { const a = k * 2.39996, y = .04 + (k % 97) / 97 * .75, r = Math.sqrt(1 - y * y); v.push(Math.cos(a) * r * 190, y * 190, Math.sin(a) * r * 190); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const o = new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFF4D6', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); o.frustumCulled = false; cena.add(o); return o;
})();

/* ---------- luz e céu, uma cor por parada ---------- */
const hemi = new THREE.HemisphereLight('#E4F0FF', '#D98A5C', .75), sol = new THREE.DirectionalLight('#fff', 1.1);
cena.add(hemi, sol, sol.target); sol.target.position.set(4, 0, -2); sol.castShadow = true;
sol.shadow.mapSize.setScalar(fraco ? 1536 : 2560); Object.assign(sol.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 5, far: 110 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .04;
const cores = (l) => l.map((c) => new THREE.Color(c));
const CEU = cores(['#FFB23E', '#8ADCFF', '#FF8A5C', '#8ADCFF', '#8ADCFF', '#FFC35A', '#FFA24A', '#FF8152', '#33407E']);
const ALTO = cores(['#FF6A1F', '#1597EA', '#C4170A', '#1597EA', '#1597EA', '#FF8420', '#F4561C', '#C92A3A', '#080E2A']); // alto do céu
const SOL = cores(['#FFD9A8', '#FFF6E6', '#FFF6E6', '#FFF6E6', '#FFF6E6', '#FFD2A0', '#FFBE86', '#FFB48C', '#8EA6E0']);
const FORCA = [.98, .92, .92, .92, .92, .96, .98, .94, .42], AMB = [.4, .44, .36, .44, .44, .4, .36, .38, .42];

/* ---------- paradas da câmera ---------- */
// a: alvo. d: de onde se olha. t: o que precisa caber [largura no PC, altura, largura no celular]
const PAR = [
  { a: [-3.5, 6.6, -6], d: [.02, .1, 1], t: [40, 19, 19] },
  { a: [-1.6, 3.6, 0], d: [-.1, .1, 1], t: [11, 8.6, 10] },
  { a: [-1.15, 2.6, 1.6], d: [-.22, .08, 1], t: [5.2, 4.6, 4.6] },
  { a: [9.2, 1.5, 1.4], d: [0, .06, 1], t: [4.3, 3.2, 3.7] },
  { a: [19, 2.4, -3.8], d: [-.04, 0, 1], t: [3.9, 2.6, 3.5] },
  { a: [-9.6, 1.72, 5.7], d: [-.66, .1, .75], t: [2.4, 1.75, 1.7] },
  { a: [-7.05, 2.25, 6.25], d: [-.74, .16, .72], t: [3, 2.7, 2.7] },
  { a: [-23.4, 2.35, 6.75], d: [.54, .06, .84], t: [4.6, 3.1, 2.3] },
  { a: [5, 2, -3], d: [-.3, .5, 1], t: [48, 26, 34] }
].map((s) => ({ a: V(...s.a), d: V(...s.d).normalize(), t: s.t }));
const DESVIO = { 4: V(4, 7, 19) }; // sai da sala por cima, sem atravessar parede
let W, H, cel, poses, qualidade = 1;
const nitidez = () => { R.setPixelRatio(Math.min(devicePixelRatio || 1, cel ? 2 : 1.75) * qualidade); R.setSize(W, H, false); };
function mede() {
  W = palco.clientWidth; H = palco.clientHeight; cel = W <= 760;
  nitidez();
  cam.aspect = W / H; const tg = Math.tan(cam.fov * Math.PI / 360);
  poses = PAR.map((s, i) => {
    let x, y, w, h; // parte da tela que o texto não cobre
    if (!i) [x, y, w, h] = cel ? [0, .3, 1, falas[0].offsetTop / H - .31] : [0, .2, 1, .8];
    else if (cel) { const topo = 64 / H; x = .02; y = topo; w = .96; h = Math.max(.25, falas[i].offsetTop / H - .02 - topo); }
    else { x = (falas[i].offsetLeft + falas[i].offsetWidth) / W + .02; y = .1; w = .98 - x; h = .84; }
    const dist = Math.max(s.t[1] / (2 * tg * h), (cel ? s.t[2] : s.t[0]) / (2 * tg * cam.aspect * w));
    return { p: s.a.clone().addScaledVector(s.d, dist), a: s.a, ox: .5 - (x + w / 2), oy: .5 - (y + h / 2) };
  });
  const [n1, n2] = nome.children;
  if (!cel && n2) { // a chaminé sobe no espaço entre o nome e o sobrenome
    cam.clearViewOffset(); cam.position.copy(poses[0].p); cam.lookAt(poses[0].a); cam.updateMatrixWorld();
    const c = V(4.4, 15, -13).project(cam).x / 2 + .5 - (n1.offsetLeft + n1.offsetWidth + n2.offsetLeft) / 2 / W;
    if (Math.abs(c) < .12) poses[0].ox = c;
  }
}
const mist = (a, b, t) => a + (b - a) * t, lim = (v) => Math.min(1, Math.max(0, v)), suave = (t) => t * t * (3 - 2 * t);
const olho = V(0, 0, 0), alvo = V(0, 0, 0), ceu = new THREE.Color(), alto = new THREE.Color(), pj = V(0, 0, 0);
const discoSol = $('.sol'); // fica atrás do nome, por isso não é parte da cena
const contas = falas.map((q) => [...q.querySelectorAll('[data-ate]')].map((e) => ({ e, de: +e.dataset.de, ate: +e.dataset.ate, casas: (e.dataset.ate.split('.')[1] || '').length, t0: null })));
let visto = {};
const muda = (k, v, fn) => { if (visto[k] !== v) { visto[k] = v; fn(v); } };

function quadroEm(p, seg) {
  const i = Math.min(N - 1, Math.floor(p)), r = p - i;
  // a câmera descansa perto de cada parada, mas nunca para de vez
  const t = calmo ? +(r > .5) : mist(r, suave(suave(lim((r - .12) / .76))), .93), A = poses[i], B = poses[i + 1];
  if (DESVIO[i]) { const u = 1 - t; olho.set(0, 0, 0).addScaledVector(A.p, u * u).addScaledVector(DESVIO[i], 2 * u * t).addScaledVector(B.p, t * t); }
  else olho.lerpVectors(A.p, B.p, t);
  alvo.lerpVectors(A.a, B.a, t); cam.position.copy(olho); cam.lookAt(alvo);
  const dist = olho.distanceTo(alvo); cam.translateX(mira.x * dist * .035); cam.translateY(-mira.y * dist * .02); cam.lookAt(alvo); // acompanha o mouse
  cam.setViewOffset(W, H, mist(A.ox, B.ox, t) * W, mist(A.oy, B.oy, t) * H, W, H);

  ceu.copy(CEU[i]).lerp(CEU[i + 1], t); cena.fog.color.copy(ceu); alto.copy(ALTO[i]).lerp(ALTO[i + 1], t);
  muda('ceu', `linear-gradient(#${alto.getHexString()} 5%,#${ceu.getHexString()} 62%)`, (v) => { palco.style.background = v; });
  const longe = olho.distanceTo(alvo); cena.fog.near = 38 + longe * .8; cena.fog.far = 95 + longe * 1.3;
  sol.color.copy(SOL[i]).lerp(SOL[i + 1], t); sol.intensity = mist(FORCA[i], FORCA[i + 1], t); hemi.intensity = mist(AMB[i], AMB[i + 1], t);
  const ang = mist(-.9, 1.1, p / N); sol.position.set(4 + Math.sin(ang) * 42, 27 - Math.abs(ang) * 8, 38);
  const noite = lim((p - 7.3) / .6); M.vidro.emissiveIntensity = noite * 1.4; luzSala.intensity = .7 + noite * 1.6;
  farol.emissiveIntensity = .2 + noite * 2; lanterna.emissiveIntensity = .1 + noite * 1.5; estrelas.material.opacity = noite; estrelas.visible = noite > 0;
  const tz = (seg * 6 + 40) % 136 - 58; const chega = lim((p - 6.15) / .85), sai2 = lim((p - 7) / .9), guiado = chega > 0 && sai2 < 1; // na parada do bot, o caminhão chega com a rolagem
  treminhao.position.z = guiado ? -44 + 35 * (1 - (1 - chega) ** 2) + 74 * sai2 * sai2 : tz; treminhao.scale.setScalar(guiado ? 1 : Math.max(.01, lim((tz + 58) / 7)));

  const some = lim(2 - p); discoSol.style.visibility = some ? 'visible' : 'hidden';
  if (some) { pj.set(-9, 15, -95).project(cam); const r = 20 * H / (Math.tan(cam.fov * Math.PI / 360) * V(-9, 15, -95).distanceTo(olho)) / 200; discoSol.style.transform = `translate(${(pj.x + 1) / 2 * W}px,${(1 - pj.y) / 2 * H + (1 - some) * H * .6}px) scale(${r})`; }

  // processo: o erro cresce devagar na parada 2 e some na parada 6
  const erro = suave(lim((p - 1.5) / .45)) * (1 - suave(lim((p - 5.6) / .42)));
  const nivel = 60 - 15 * erro, valv = Math.round(50 * Math.sqrt(nivel / 60)), hh = TH * nivel / 100;
  agua.scale.y = hh; agua.position.y = base + hh / 2; espuma.position.y = base + hh + .01;
  jato.scale.y = 6.4 - base - hh; jato.position.y = (6.4 + base + hh) / 2; haste.position.y = 1.55 + valv * .009;
  muda('nivel', Math.round(nivel), (v) => { $('#real').textContent = v + '%'; });
  muda('valv', valv, (v) => pvalv.pinta(v));
  const ab = suave(lim((p - 2.45) / .45)) * (1 - suave(lim((p - 4.3) / .4))) * 1.95; portas.forEach(([g, l]) => { g.rotation.y = l * ab; });

  vento.value = seg * 1.5;
  pulsos.forEach((o, k) => cabo.getPointAt((k / pulsos.length + seg * .035) % 1, o.position));
  fumaca.forEach((o, k) => { const u = (k / fumaca.length + seg * .045) % 1; o.position.set(4.4 + u * u * 9, 19.4 + u * 8, -13 - u * 2); o.scale.setScalar(.6 + u * 2.4); o.material.opacity = (cel ? .28 : .85) * (1 - u) * lim(u * 8); });

  const sai = lim(p / .55); nome.style.transform = `translateY(${-sai * sai * 90}vh)`; nome.style.visibility = sai < 1 ? 'visible' : 'hidden';
  falas.forEach((q, k) => {
    const d = p - k, m = lim((Math.abs(d) - .3) / .16), on = m < 1;
    q.style.visibility = on ? 'visible' : 'hidden';
    contas[k].forEach((c) => { // os números correm quando a parada chega
      if (calmo || Math.abs(d) > .34) { c.t0 = null; return; }
      if (c.t0 === null) c.t0 = seg;
      const u = lim((seg - c.t0) / 1.3), v = mist(c.de, c.ate, 1 - (1 - u) ** 3), s = v.toFixed(c.casas).replace('.', ',');
      if (c.e.textContent !== s) c.e.textContent = s;
    });
    if (on) q.style.transform = calmo ? '' : `translateY(${suave(m) * (d < 0 || cel ? 1 : -1) * (cel ? H - q.offsetTop : H)}px)`;
  });
  menu.forEach((a, k) => a.classList.toggle('aqui', Math.abs(p - k - 3) < .5));
  const fim = p > N - .22;
  [[9.2, 3.3, 1], [19, 4.8, -2], [-8.4, 2.2, 6.6]].forEach((q, k) => {
    const e = etqs[k]; e.style.visibility = fim ? 'visible' : 'hidden'; if (!fim) return;
    pj.set(...q).project(cam); const w = e.offsetWidth;
    e.style.transform = `translate(${Math.min(W - w - 6, Math.max(6, (pj.x + 1) / 2 * W - w / 2))}px,${(1 - pj.y) / 2 * H - 70}px)`;
  });
  R.render(cena, cam);
}
const meta = () => lim(-viagem.getBoundingClientRect().top / marcos[N].offsetTop) * N;
const mira = { x: 0, y: 0, ax: 0, ay: 0 };
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calmo) addEventListener('pointermove', (e) => { mira.ax = e.clientX / innerWidth * 2 - 1; mira.ay = e.clientY / innerHeight * 2 - 1; });
// Uma parada por gesto também na roda do mouse, no touchpad e no teclado. No fim da página a rolagem é livre.
const topoDe = (k) => viagem.offsetTop + (k > N ? viagem.offsetHeight : marcos[k].offsetTop);
const ritmo = matchMedia('(pointer:coarse)').matches ? .5 : .75; // paradas por segundo
let destino = 0, partida = -1e4, ultRoda = -1e4, forcaRoda = 0;
function anda(sentido, agora) {
  const y = agora - partida < 1300 ? topoDe(destino) : scrollY;
  let k = sentido > 0 ? 0 : N + 1;
  if (sentido > 0) while (k < N + 1 && topoDe(k) <= y + 4) k++; else while (k > 0 && topoDe(k) >= y - 4) k--;
  destino = k; partida = agora; scrollTo({ top: topoDe(k), behavior: calmo ? 'auto' : 'smooth' });
}
const naViagem = (sentido) => scrollY < topoDe(N + 1) - 4 || (sentido < 0 && scrollY <= topoDe(N + 1) + 4);
addEventListener('wheel', (e) => {
  if (e.ctrlKey || document.querySelector('dialog[open]') || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
  const agora = performance.now(), d = Math.abs(e.deltaY), s = Math.sign(e.deltaY), pausa = agora - ultRoda, antes = forcaRoda, preso = agora - partida < 800;
  ultRoda = agora; forcaRoda = d;
  if (!naViagem(s)) {
    if (preso && destino > N) return e.preventDefault(); // sobra do gesto que trouxe até o fim
    if (s < 0 && scrollY - d < topoDe(N + 1)) { e.preventDefault(); destino = N + 1; partida = agora; scrollTo({ top: topoDe(N + 1), behavior: calmo ? 'auto' : 'smooth' }); }
    return;
  }
  e.preventDefault();
  // a inércia do touchpad só enfraquece; gesto novo vem depois de uma pausa ou com mais força
  const roda = d === antes && (d >= 90 || e.deltaMode > 0);
  if (!preso && (pausa > 150 || roda || d > antes * 1.25 + 2)) anda(s, agora);
}, { passive: false });
addEventListener('keydown', (e) => {
  const s = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (!s || document.querySelector('dialog[open]') || e.ctrlKey || e.altKey || e.metaKey || (e.key === ' ' && e.target.closest('a,button,summary')) || !naViagem(s)) return;
  e.preventDefault(); const agora = performance.now(); if (agora - partida > (e.repeat ? 800 : 250)) anda(s, agora);
});
// Aparelho lento: baixa a nitidez até a rolagem ficar lisa.
let soma = 0, conta = 0;
function vigia(ms) {
  if (ms > 200) return; soma += ms; if (++conta < 45) return;
  if (soma / conta > 25 && qualidade > .5) { qualidade *= .8; nitidez(); } soma = conta = 0;
}
const barra = $('.barra');
function telas() { regua.pinta(); lcd.pinta('60'); zap.pinta(); sup.pinta(); visto = {}; }
mede(); telas(); R.compile(cena, cam);
let p = meta(), ant = 0;
addEventListener('resize', () => { if (palco.clientWidth !== W || palco.clientHeight !== H) mede(); });
if (document.fonts) Promise.all([document.fonts.load(f(40), 'NÍVEL'), document.fonts.load('600 20px "Sofia Sans"')]).then(() => { telas(); mede(); }).catch(() => {});
function roda(ms) {
  const dt = Math.min(.05, (ms - ant) / 1000), m = meta(); vigia(ms - ant); ant = ms;
  const falta = Math.abs(m - p), teto = (ritmo + Math.max(0, falta - 1) * 1.5) * dt; // a câmera tem ritmo próprio, não importa a força do gesto
  p += calmo ? m - p : Math.max(-teto, Math.min(teto, (m - p) * (1 - Math.exp(-dt * 7))));
  mira.x += (mira.ax - mira.x) * dt * 3; mira.y += (mira.ay - mira.y) * dt * 3; barra.style.transform = `scaleX(${p / N})`; if (Math.abs(m - p) < .0004) p = m;
  const resta = viagem.getBoundingClientRect().bottom;
  if (resta > 0) quadroEm(p, calmo ? 0 : ms / 1000);
  muda('fora', resta < 80, (v) => { $('header').classList.toggle('fora', v); if (v) menu.forEach((a) => a.classList.remove('aqui')); });
  requestAnimationFrame(roda);
}
requestAnimationFrame(roda);
})();
