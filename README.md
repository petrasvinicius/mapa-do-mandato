# Petras Vinícius · o mandato no mapa (2026)

Mapa interativo do trabalho do vereador Petras Vinícius de Sousa na Câmara Municipal de Mossoró em 2026: as 529 indicações (pedidos à Prefeitura) com rua e bairro, as 4 emendas impositivas, as leis aprovadas, os projetos de lei, as homenagens e os requerimentos.

Endereço: **https://petrasvinicius.github.io/mapa-do-mandato/**

Site estático, feito com [Leaflet](https://leafletjs.com/) e publicado pelo GitHub Pages a partir da pasta raiz da branch `main`.

## Arquivos

- `index.html`: a página
- `assets/style.css` e `assets/app.js`: visual e funcionamento
- `data/dados.js`: os dados (objeto `window.DADOS`)
- `data/fotos.js` e `fotos/`: fotos do mandato de 2025 e 2026, do acervo do próprio mandato (instruções dentro de `data/fotos.js`)
- `assets/img/`: logo oficial, ícone e imagem de compartilhamento

## Fontes

- Proposições: [SAPL da Câmara Municipal de Mossoró](https://sistema.mossoro.rn.leg.br/), consultado em 09/12/2026 (dados sob Creative Commons 4.0, atribuição e compartilhamento pela mesma licença)
- Bairros: IBGE, Malha de Bairros do Censo 2022
- Posição das ruas: OpenStreetMap, pela busca do Nominatim (licença ODbL)
- Mapa de fundo: © OpenStreetMap

## Prévia no WhatsApp e nas redes

A linha `og:image` do `index.html` já aponta para `https://petrasvinicius.github.io/mapa-do-mandato/assets/img/compartilhar.png`. Se o endereço do site mudar, troque essa linha também; sem o endereço completo, o WhatsApp não mostra a imagem com a logo.

## Como ler

Indicação é um pedido formal do vereador à Prefeitura e não a obriga a atender; o mapa não mostra se o pedido foi atendido. As 33 indicações retiradas pelo autor em 04/12/2026 ficam escondidas por padrão. Os pontos ficam na rua citada quando ela foi encontrada no OpenStreetMap; quando não, no centro da localidade.
