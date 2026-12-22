# Guilherme Guido

Meu portfólio: uma usina em 3D que a rolagem da página percorre.

https://guiguidobr.github.io/

- `index.html`: textos e estilo
- `usina.js`: tanque, transmissor, painel, sala, as paradas da câmera e a rolagem
- `industria.js`: a usina em volta (moenda, caldeira, evaporação, destilaria, energia) e a tubulação
- `galeria.js`: as telas de cada projeto
- `three.min.js`: three.js 0.147.0 (licença MIT)

O que está na branch `main` vai para o ar sozinho.

## No computador

```
npm install
npm run abrir   # http://localhost:4173
npm run teste   # canos, versão sem 3D, galeria e rolagem (usa o Chrome instalado)
npm run fotos   # fotos de cada parada em testes/fotos e a img/capa.jpg nova
```

`testes/canos.cjs` confere se todo cano sai de um equipamento e chega em outro sem atravessar nada. Ao mudar um `.js`, aumente o `?v=` dele no `index.html`.
