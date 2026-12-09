/* Fotos do mandato. Só aparecem fotos com data de 2025 ou 2026.
   Fotos do acervo do mandato (Google Drive "FOTOS E VIDEOS (PETRAS)"), reduzidas para a web e sem os dados de GPS do aparelho.
   Para incluir uma foto:
   1. Coloque o arquivo .jpg em fotos/ (até 1600 px) e uma miniatura quadrada em fotos/mini/ (cerca de 360 px).
   2. Copie um dos itens abaixo e preencha.

   arquivo     caminho da foto, sempre começando por fotos/
   miniatura   caminho da miniatura (opcional; sem ela o mapa usa a foto grande)
   data        AAAA-MM-DD (só 2025 ou 2026)
   legenda     o que a foto mostra, em uma frase
   bairro      bairro oficial ou nome usado nas indicações (ex.: "Abolição III", "Lagoa do Mato"). Opcional.
   lat, lon    posição exata, se você souber. Opcional; vale mais que o bairro.
   proposicao  número da proposição ligada à foto (ex.: "IND 2151", "EIMP 58/2026"). Opcional.
   credito     autor da foto. Opcional.
   retrato     true na foto oficial do vereador: ela aparece ao lado da logo, no topo. Use em uma foto só.
*/
window.FOTOS = [
  { arquivo: 'fotos/2026-05-13-retrato.jpg', data: '2026-05-13', legenda: 'Vereador Petras Vinícius na Câmara Municipal de Mossoró', retrato: true, credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-11-03-comunidade-ouro-negro.jpg', miniatura: 'fotos/mini/2026-11-03-comunidade-ouro-negro.jpg', data: '2026-11-03',
    legenda: 'Visita à Comunidade Ouro Negro, no Aeroporto. No dia seguinte, Petras apresentou cinco indicações para a comunidade',
    proposicao: 'IND 4512', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-06-02-iluminacao-complexo-viario-abolicao.jpg', miniatura: 'fotos/mini/2026-06-02-iluminacao-complexo-viario-abolicao.jpg', data: '2026-06-02',
    legenda: 'Iluminação do complexo viário da Abolição', bairro: 'Abolição', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-04-15-camara-popular-bh-moradores.jpg', miniatura: 'fotos/mini/2026-04-15-camara-popular-bh-moradores.jpg', data: '2026-04-15',
    legenda: 'Câmara Popular no Belo Horizonte: conversa com moradores', bairro: 'Belo Horizonte', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-03-15-complexo-viario-15-de-marco.jpg', miniatura: 'fotos/mini/2026-03-15-complexo-viario-15-de-marco.jpg', data: '2026-03-15',
    legenda: 'Abertura do Complexo Viário 15 de Março, no aniversário de 174 anos de Mossoró, ao lado de uma moradora', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-03-31-praca-alto-da-conceicao.jpg', miniatura: 'fotos/mini/2026-03-31-praca-alto-da-conceicao.jpg', data: '2026-03-31',
    legenda: 'Praça do Alto da Conceição vista do alto, à noite', lat: -5.202939, lon: -37.350331, credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-03-27-rua-marechal-deodoro.jpg', miniatura: 'fotos/mini/2026-03-27-rua-marechal-deodoro.jpg', data: '2026-03-27',
    legenda: 'Rua Marechal Deodoro, no Barrocas, onde Petras pediu a complementação do asfalto', proposicao: 'IND 771', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-03-23-cadeira-de-banho-dom-jaime.jpg', miniatura: 'fotos/mini/2026-03-23-cadeira-de-banho-dom-jaime.jpg', data: '2026-03-23',
    legenda: 'Entrega de cadeira de banho a um morador idoso do Dom Jaime Câmara', bairro: 'Dom Jaime Câmara', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-03-23-visita-idosos-boa-vista.jpg', miniatura: 'fotos/mini/2026-03-23-visita-idosos-boa-vista.jpg', data: '2026-03-23',
    legenda: 'Visita a moradores idosos no Boa Vista', bairro: 'Boa Vista', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-07-04-jovem-do-futuro.jpg', miniatura: 'fotos/mini/2026-07-04-jovem-do-futuro.jpg', data: '2026-07-04',
    legenda: 'Petras na plateia de um encontro do Programa Jovem do Futuro. Ele apresentou emenda de R$ 163.592,80 ao programa no orçamento de 2027',
    proposicao: 'EIMP 59/2026', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-06-29-gabinete-nas-ruas.jpg', miniatura: 'fotos/mini/2026-06-29-gabinete-nas-ruas.jpg', data: '2026-06-29',
    legenda: 'Gabinete nas Ruas: conversa com moradores', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-05-21-sessao-solene-saude.jpg', miniatura: 'fotos/mini/2026-05-21-sessao-solene-saude.jpg', data: '2026-05-21',
    legenda: 'Sessão solene em homenagem aos profissionais da saúde, na Câmara Municipal', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-05-13-camara-bancada.jpg', miniatura: 'fotos/mini/2026-05-13-camara-bancada.jpg', data: '2026-05-13',
    legenda: 'Petras na bancada da Câmara Municipal de Mossoró', credito: 'Acervo do mandato' },

  { arquivo: 'fotos/2026-02-25-gabinete-nas-ruas-mulheres.jpg', miniatura: 'fotos/mini/2026-02-25-gabinete-nas-ruas-mulheres.jpg', data: '2026-02-25',
    legenda: 'Gabinete nas Ruas: encontro com uma moradora', credito: 'Acervo do mandato' },
];
