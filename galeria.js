// Galeria "Ver mais telas": uma faixa que anda de lado, por cima da usina.
(() => {
const TELAS = {
  simu: ['SimuEletrica', [
    ['O painel, o motor e o multímetro. O defeito está em algum lugar daqui.'],
    ['Encoste as pontas nos bornes e leia a tensão.'],
    ['Também tem painel com inversor WEG CFW11.'],
    ['No fim, o laudo: qual era o defeito e a sua nota.']]],
  chave: ['Chave', [
    ['Folha do dia: marco o que terminei em várias OS e aponto tudo de uma vez.'],
    ['Quanto falta para acabar a entressafra, e se o ritmo dá.'],
    ['As horas do mês, dia por dia.'],
    ['O avanço de outro setor.']]],
  hart: ['HART Workbench', [
    ['Conectado: pressão, corrente e temperatura ao vivo.'],
    ['Primeiro ele mede como o transmissor chegou.'],
    ['Chegou reprovado: 2,89% de erro. O programa diz por onde começar o ajuste.'],
    ['Ajustado e medido de novo: 0,02%.']]],
};
const TAM = {"simu1": [1600, 1000], "simu1c": [780, 1688], "simu2": [1600, 1000], "simu2c": [780, 1688], "simu3": [1440, 1000], "simu3c": [780, 1328], "simu4": [1120, 954], "simu4c": [780, 1688], "chave1": [360, 1000], "chave2": [360, 922], "chave3": [360, 922], "chave4": [360, 1000], "hart1": [1440, 900], "hart1c": [768, 960], "hart2": [1440, 900], "hart2c": [768, 1089], "hart3": [1440, 900], "hart3c": [768, 1014], "hart4": [1440, 900], "hart4c": [768, 1204]};
const d = document.querySelector('.telas'), faixa = d.querySelector('.faixa'), titulo = d.querySelector('h2'), [volta, segue] = d.querySelectorAll('nav button');
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
let atual = 0;
const figs = () => [...faixa.children];
const centro = (f) => f.offsetLeft + f.offsetWidth / 2 - faixa.clientWidth / 2;
function marca() {
  const max = faixa.scrollWidth - faixa.clientWidth, x = faixa.scrollLeft;
  d.classList.toggle('cabe', max < 8);
  atual = figs().reduce((m, f, i, l) => Math.abs(centro(f) - x) < Math.abs(centro(l[m]) - x) ? i : m, 0);
  figs().forEach((f) => f.classList.toggle('rola', f.scrollHeight > f.clientHeight + 1));
  volta.disabled = x < 8; segue.disabled = x > max - 8;
}
function vai(s) {
  const i = Math.max(0, Math.min(figs().length - 1, atual + s));
  faixa.scrollTo({ left: centro(figs()[i]), behavior: calmo ? 'auto' : 'smooth' });
}
document.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.ver, [nome, l] = TELAS[k];
  titulo.textContent = nome;
  faixa.replaceChildren(...l.map(([texto], i) => {
    const n = k + (i + 1), f = document.createElement('figure'), p = document.createElement('picture'), g = new Image(), c = document.createElement('figcaption');
    const poe = (e, t) => { e.width = TAM[t][0]; e.height = TAM[t][1]; };
    if (TAM[n + 'c']) { const s = document.createElement('source'); s.media = '(max-width:760px)'; s.srcset = `img/g/${n}c.webp`; poe(s, n + 'c'); p.append(s); }
    poe(g, n); g.alt = texto; g.src = `img/g/${n}.webp`; c.textContent = texto;
    p.append(g); f.append(c, p); f.style.setProperty('--r', TAM[n][0] / TAM[n][1]); f.classList.toggle('pe', TAM[n][0] < TAM[n][1]); return f;
  }));
  d.showModal(); faixa.scrollLeft = 0; marca();
}));
faixa.addEventListener('scroll', marca, { passive: true }); addEventListener('resize', () => { if (d.open) marca(); });
volta.addEventListener('click', () => vai(-1)); segue.addEventListener('click', () => vai(1));
d.querySelector('.fecha').addEventListener('click', () => d.close());
d.addEventListener('click', (e) => { if (e.target === d || e.target === faixa) d.close(); });
d.addEventListener('keydown', (e) => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); vai(s); } });
// A roda do mouse passa as telas, uma por gesto, sem mexer na usina atrás.
let ult = -1e4;
d.addEventListener('wheel', (e) => {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const f = e.target.closest('figure.rola'), y = f && f.scrollTop;
  if (f && (e.deltaY > 0 ? y < f.scrollHeight - f.clientHeight - 1 : y > 0)) { ult = performance.now(); return; } // foto comprida: rola ela primeiro
  e.preventDefault(); const t = performance.now(), novo = t - ult > 150; ult = t; if (novo && e.deltaY) vai(Math.sign(e.deltaY));
}, { passive: false });
})();
