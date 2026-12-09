/* Mapa do mandato – Vereador Petras Vinícius (Mossoró/RN, 2026) */
(function () {
  'use strict';

  var D = window.DADOS;
  var V = null;
  var INTERNO = !!V;

  // ---------- utilidades ----------
  var fmt = function (n) { return (n || 0).toLocaleString('pt-BR'); };
  var pct = function (x, casas) { return (x * 100).toLocaleString('pt-BR', { minimumFractionDigits: casas == null ? 1 : casas, maximumFractionDigits: casas == null ? 1 : casas }) + '%'; };
  var brl = function (v) { return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sem = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  var titulo = function (s) {
    var min = ['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'na', 'no', 'em', 'com', 'ao', 'à', 'para'];
    return String(s || '').toLowerCase().split(' ').map(function (w, i) {
      if (/^(i|ii|iii|iv|v|ubs|uern|niac|aia|cgm|tea)$/i.test(w)) return w.toUpperCase();
      if (i > 0 && min.indexOf(w) >= 0) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  };
  var SAPL = function (cod) { return 'https://sistema.mossoro.rn.leg.br/consultas/materia/materia_mostrar_proc?cod_materia=' + cod; };
  var $ = function (sel) { return document.querySelector(sel); };

  var TEMAS = D.temas, TEMA = {};
  TEMAS.forEach(function (t) { TEMA[t.id] = t; (t.subs || []).forEach(function (sb) { t['_' + sb.id] = sb; }); });
  var ORDEM_TEMAS = TEMAS.map(function (t) { return t.id; });
  var GRUPOS_LEGENDA = [['Pavimentação', '#005cff'], ['Limpeza urbana', '#00b84d'], ['Iluminação', '#ffc800'], ['Outros temas', '#3aa6a8']];
  var corTema = function (id) { return TEMA[id] ? TEMA[id].cor : '#3aa6a8'; };
  var nomeSub = function (i) { var t = TEMA[i.tema]; return i.sub && t && t['_' + i.sub] ? t['_' + i.sub].nome : ''; };
  var ESCALA = ['#eef6f3', '#cfe9e1', '#a2d6c6', '#69b9aa', '#36968f', '#1c6e7c', '#0b4a63'];
  var ESCALA_L = ['#fff3e6', '#fde0bf', '#fbc58f', '#f8a55e', '#ff7b00', '#d86f12', '#a9500a'];
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var plural = function (n, um, varios) { return fmt(n) + ' ' + (n === 1 ? um : varios); };
  var nomeBairro = function (id) { return id == null ? 'Sem bairro definido' : (BAIRRO[id] ? BAIRRO[id].nome : id); };

  // índices auxiliares
  var BAIRRO = {}; D.bairros.features.forEach(function (f) { BAIRRO[f.properties.id] = f.properties; });
  var REGIAO = {}; D.regioes.forEach(function (r) { REGIAO[r.id] = r; });
  var LOCAL = {}; D.localidades.forEach(function (l) { LOCAL[l.nome] = l; });
  var IND = {}; D.indicacoes.forEach(function (i) { IND[i.cod] = i; });

  // tudo o que pertence a um tema
  var GRUPOS_CIDADE = ['leis_aprovadas', 'projetos', 'resolucoes', 'homenagens', 'requerimentos'];
  function itensTema(id) {
    var o = { indicacoes: D.indicacoes.filter(function (i) { return i.tema === id; }), emendas: D.emendas.filter(function (e) { return e.tema_id === id; }) };
    GRUPOS_CIDADE.forEach(function (g) { o[g] = D.cidade[g].filter(function (p) { return p.tema_id === id; }); });
    return o;
  }
  function mixTema(it) {
    var partes = [];
    if (it.emendas.length) partes.push(plural(it.emendas.length, 'emenda', 'emendas'));
    if (it.leis_aprovadas.length) partes.push(plural(it.leis_aprovadas.length, 'lei aprovada', 'leis aprovadas'));
    if (it.projetos.length) partes.push(plural(it.projetos.length, 'projeto de lei', 'projetos de lei'));
    if (it.resolucoes.length) partes.push(plural(it.resolucoes.length, 'resolução', 'resoluções'));
    if (it.homenagens.length) partes.push(plural(it.homenagens.length, 'homenagem', 'homenagens'));
    if (it.requerimentos.length) partes.push(plural(it.requerimentos.length, 'requerimento', 'requerimentos'));
    if (it.indicacoes.length) partes.push(plural(it.indicacoes.length, 'indicação', 'indicações'));
    return partes.join(' · ');
  }

  // ---------- estado ----------
  var estado = {
    aba: 'temas',
    sub: null,
    emendas: true,
    colorir: 'indicacoes',
    busca: '',
    camadaExtra: null,
    sel: null
  };

  // ---------- mapa ----------
  var choro = { valores: {}, br: [], escala: ESCALA, rotulo: '', fmt: fmt };
  var mapa = L.map('mapa', { zoomControl: true, preferCanvas: true, minZoom: 9 }).setView([-5.19, -37.345], 13);
  var claro = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, className: 'tiles-claros',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);
  var osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  mapa.createPane('bairros'); mapa.getPane('bairros').style.zIndex = 390;
  mapa.createPane('pontos'); mapa.getPane('pontos').style.zIndex = 620;
  mapa.createPane('rotulos'); mapa.getPane('rotulos').style.zIndex = 640;

  L.geoJSON(D.municipio, { pane: 'bairros', interactive: false, style: { color: '#0b3954', weight: 1.5, dashArray: '4 4', fill: false } }).addTo(mapa);

  var camadaBairros = L.geoJSON(D.bairros, {
    pane: 'bairros',
    style: estiloBairro,
    onEachFeature: function (f, layer) {
      layer.bindTooltip(f.properties.nome, { sticky: true, className: 'tt-bairro' });
      layer.on('click', function () {
        if (estado.aba === 'regioes' && f.properties.regiao && f.properties.id !== 'rural') selecionar('regiao', f.properties.regiao);
        else selecionar('bairro', f.properties.id);
      });
      layer.on('mouseover', function () { layer.setStyle({ weight: 2.5, color: '#ff7b00' }); });
      layer.on('mouseout', function () { camadaBairros.resetStyle(layer); });
    }
  }).addTo(mapa);

  var camadaInd = L.layerGroup().addTo(mapa);
  var camadaEmendas = L.layerGroup().addTo(mapa);
  var camadaLocais = L.layerGroup();
  var marcadorInd = {};

  L.control.layers({ 'Mapa claro': claro, 'Mapa colorido': osm }, null, { position: 'topright', collapsed: true }).addTo(mapa);
  var legenda = L.control({ position: 'bottomright' });
  legenda.onAdd = function () { this._div = L.DomUtil.create('div', 'legenda'); L.DomEvent.disableClickPropagation(this._div); return this._div; };
  legenda.addTo(mapa);
  var avisoCidade = L.DomUtil.create('div', 'cidade-toda', document.getElementById('mapa'));
  avisoCidade.textContent = 'Estas proposições valem para a cidade toda e não têm um ponto no mapa';

  mapa.fitBounds(L.geoJSON(D.bairros.features.filter(function (f) { return f.properties.id !== 'rural'; })).getBounds(), { padding: [10, 10] });

  // rótulos das localidades (aparecem com zoom)
  D.localidades.forEach(function (l) {
    if (l.lat == null) return;
    var m = L.marker([l.lat, l.lon], { pane: 'rotulos', interactive: true, icon: L.divIcon({ className: 'rotulo-loc', html: esc(l.nome), iconSize: null }) });
    m.on('click', function () { selecionar('localidade', l.nome); });
    camadaLocais.addLayer(m);
  });
  mapa.on('zoomend', function () {
    camadaBairros.setStyle(estiloBairro);
    if (mapa.getZoom() >= 15) { if (!mapa.hasLayer(camadaLocais)) camadaLocais.addTo(mapa); }
    else if (mapa.hasLayer(camadaLocais)) mapa.removeLayer(camadaLocais);
  });

  // ---------- filtros e agregações ----------
  function temaAtivo() { return estado.sel && estado.sel.tipo === 'tema' ? estado.sel.id : null; }
  function filtradas() {
    var b = sem(estado.busca), t = temaAtivo();
    return D.indicacoes.filter(function (i) {
      if (t && i.tema !== t) return false;
      if (t && estado.sub && i.sub !== estado.sub) return false;
      if (b && sem(i.texto + ' ' + i.localidade + ' ' + i.num + ' ' + (BAIRRO[i.bairro] || {}).nome + ' ' + (TEMA[i.tema] || {}).nome).indexOf(b) < 0) return false;
      return true;
    });
  }
  function contarPor(lista, chave) {
    var c = {}; lista.forEach(function (i) { var k = i[chave]; c[k] = (c[k] || 0) + 1; }); return c;
  }
  function emendasPorBairro() {
    var c = {}; D.emendas.forEach(function (e) { if (e.bairro) c[e.bairro] = (c[e.bairro] || 0) + e.valor; }); return c;
  }
  function quebras(valores, n) {
    var v = valores.filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; });
    if (!v.length) return [];
    var q = []; for (var k = 1; k < n; k++) q.push(v[Math.min(v.length - 1, Math.floor(k * v.length / n))]);
    return q;
  }
  function corPor(valor, br, escala) {
    if (!valor) return '#f4f7f9';
    for (var k = 0; k < br.length; k++) if (valor < br[k]) return escala[k + 1] || escala[escala.length - 1];
    return escala[escala.length - 1];
  }

  function calcularChoro() {
    var modo = estado.colorir;
    if (modo === 'emendas') {
      choro.valores = emendasPorBairro(); choro.escala = ESCALA_L; choro.rotulo = 'Valor de emendas no bairro'; choro.fmt = brl;
    } else {
      var t = temaAtivo();
      choro.valores = contarPor(filtradas(), 'bairro'); choro.escala = ESCALA; choro.fmt = fmt;
      choro.rotulo = t ? 'Pedidos de ' + TEMA[t].nome.toLowerCase() + ' no bairro' : (estado.busca ? 'Pedidos encontrados na busca' : 'Indicações no bairro');
    }
    choro.br = quebras(Object.keys(choro.valores).filter(function (k) { return k !== 'rural'; }).map(function (k) { return choro.valores[k]; }), 6);
  }
  function estiloBairro(f) {
    var p = f.properties, sel = estado.sel;
    var selecionado = sel && ((sel.tipo === 'bairro' && sel.id === p.id) || (sel.tipo === 'regiao' && p.regiao === sel.id) || (sel.tipo === 'localidade' && LOCAL[sel.id] && LOCAL[sel.id].bairro === p.id));
    var fill;
    if (estado.aba === 'regioes') fill = p.id !== 'rural' && p.regiao && REGIAO[p.regiao] && REGIAO[p.regiao].cor ? REGIAO[p.regiao].cor : '#eef1f3';
    else fill = corPor(choro.valores[p.id], choro.br, choro.escala);
    if (p.id === 'rural') fill = '#dfe8ed';
    return {
      fillColor: fill, fillOpacity: p.id === 'rural' ? 0.22 : (mapa && mapa.getZoom && mapa.getZoom() >= 15 ? 0.32 : 0.72),
      color: selecionado ? '#ff7b00' : '#ffffff', weight: selecionado ? 3 : 1.2, opacity: 1
    };
  }

  // ---------- desenho das camadas ----------
  function desenharIndicacoes() {
    camadaInd.clearLayers(); marcadorInd = {};
    if (estado.aba === 'cidade') return;
    filtradas().forEach(function (i) {
      if (i.lat == null) return;
      var m = L.circleMarker([i.lat, i.lon], { pane: 'pontos', radius: 4.5, weight: 1, color: '#ffffff', fillColor: corTema(i.tema), fillOpacity: 0.92 });
      m.bindPopup(function () { return popupInd(i); }, { maxWidth: 300 });
      camadaInd.addLayer(m); marcadorInd[i.cod] = m;
    });
  }
  function popupInd(i) {
    var sb = nomeSub(i);
    return '<h4>IND ' + i.num + '/2026 · ' + esc(TEMA[i.tema].nome) + '</h4>' +
      (sb ? '<div class="pop-linha">' + esc(sb) + '</div>' : '') +
      '<div>' + esc(titulo(i.texto)) + '</div>' +
      '<div class="pop-linha">' + esc(i.localidade) + (BAIRRO[i.bairro] && BAIRRO[i.bairro].nome !== i.localidade ? ' · bairro oficial: ' + esc(BAIRRO[i.bairro].nome) : '') + '</div>' +
      '<div class="pop-linha">Apresentada em ' + esc(i.data) + ' · ' + statusBadge(i) + '</div>' +
      '<div class="pop-linha">Posição no mapa: ' + (i.precisao === 'rua' ? 'na rua citada' : i.precisao === 'zona' ? 'aproximada: só se sabe que fica na zona rural' : 'aproximada, no centro da localidade') + '</div>' +
      '<div style="margin-top:6px"><a href="' + SAPL(i.cod) + '" target="_blank" rel="noopener">Ver no sistema da Câmara ↗</a></div>';
  }
  function statusBadge(i) {
    if (/Encaminhada/.test(i.status)) return '<span class="badge ok">enviada à Prefeitura</span>';
    return '<span class="badge">' + esc(i.status.toLowerCase()) + '</span>';
  }
  function desenharEmendas() {
    camadaEmendas.clearLayers();
    if (!estado.emendas) return;
    var t = temaAtivo();
    D.emendas.forEach(function (e) {
      if (e.lat == null || (t && e.tema_id !== t)) return;
      var m = L.marker([e.lat, e.lon], { pane: 'rotulos', icon: L.divIcon({ className: '', html: '<div class="pin-emenda">R$ ' + (e.valor / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil</div>', iconSize: null, iconAnchor: [34, 12] }) });
      m.bindPopup(popupEmenda(e), { maxWidth: 300 });
      camadaEmendas.addLayer(m);
    });
  }
  function popupEmenda(e) {
    return '<h4>' + esc(e.numero) + ' · Emenda impositiva</h4><div><b>' + esc(e.titulo) + '</b></div>' +
      '<div class="pop-linha">' + brl(e.valor) + ' no orçamento de 2027 · ' + esc(TEMA[e.tema_id].nome) + '</div>' +
      '<div class="pop-linha">' + esc(e.local) + '</div>' +
      '<div class="pop-linha">Situação: ' + esc(e.situacao) + '</div>' +
      '<div style="margin-top:6px"><a href="' + SAPL(e.cod) + '" target="_blank" rel="noopener">Ver no sistema da Câmara ↗</a></div>';
  }
  function desenharCamadasExtras() {}

  function desenharLegenda() {
    var h = '';
    if (estado.aba === 'regioes') {
      h += '<b>Regiões da planilha</b>';
      D.regioes.forEach(function (r) { if (r.cor) h += '<div class="linha"><span class="pt" style="background:' + r.cor + ';border-radius:3px"></span>' + esc(r.nome) + '</div>'; });
    } else {
      h += '<b>' + esc(choro.rotulo) + '</b><div class="escala">' + choro.escala.slice(1).map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</div>';
      if (choro.br.length) h += '<div class="esc-rot"><span>menos</span><span>mais</span></div>';
    }
    if (estado.aba !== 'cidade') {
      var t = temaAtivo();
      h += '<b style="margin-top:8px">Indicações (pedidos)</b>';
      if (t) h += '<div class="linha"><span class="pt" style="background:' + corTema(t) + '"></span>' + esc(TEMA[t].nome) + (estado.sub ? ': ' + esc(TEMA[t]['_' + estado.sub].nome.toLowerCase()) : '') + '</div>';
      else GRUPOS_LEGENDA.forEach(function (g) { h += '<div class="linha"><span class="pt" style="background:' + g[1] + '"></span>' + g[0] + '</div>'; });
    }
    if (estado.emendas) h += '<div class="linha"><span class="pin-emenda" style="font-size:10px;padding:0 5px">R$</span>Emenda impositiva</div>';
    legenda._div.innerHTML = h;
  }

  function atualizar(opts) {
    calcularChoro();
    camadaBairros.setStyle(estiloBairro);
    desenharIndicacoes();
    desenharEmendas();
    desenharCamadasExtras();
    desenharLegenda();
    avisoCidade.style.display = estado.aba === 'cidade' ? 'block' : 'none';
    if (!opts || opts.painel !== false) renderPainel();
  }

  // ---------- seleção ----------
  function selecionar(tipo, id, voar) {
    if (tipo !== 'tema') estado.sub = null;
    estado.sel = { tipo: tipo, id: id };
    if (tipo === 'tema') estado.aba = 'temas';
    if (tipo === 'regiao') estado.aba = 'regioes';
    if (tipo === 'bairro' || tipo === 'localidade') estado.aba = 'bairros';
    marcarAba();
    atualizar();
    if (voar !== false) {
      var feats = [];
      if (tipo === 'bairro') feats = D.bairros.features.filter(function (f) { return f.properties.id === id; });
      if (tipo === 'regiao') feats = D.bairros.features.filter(function (f) { return f.properties.regiao === id && f.properties.id !== 'rural'; });
      if (tipo === 'localidade' && LOCAL[id] && LOCAL[id].lat != null) { mapa.flyTo([LOCAL[id].lat, LOCAL[id].lon], 16, { duration: .6 }); }
      if (tipo === 'tema') {
        var pts = filtradas().filter(function (i) { return i.lat != null; }).map(function (i) { return [i.lat, i.lon]; });
        D.emendas.forEach(function (e) { if (e.tema_id === id && e.lat != null) pts.push([e.lat, e.lon]); });
        if (pts.length) mapa.flyToBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 15, duration: .6 });
      }
      if (feats.length) mapa.flyToBounds(L.geoJSON(feats).getBounds(), { padding: [30, 30], duration: .6, maxZoom: 15 });
    }
    abrirPainel();
    painel.scrollTop = 0;
  }
  function limparSel() { estado.sel = null; estado.sub = null; atualizar(); painel.scrollTop = 0; }
  function irParaInd(cod) {
    var i = IND[cod]; if (!i) return;
    var t = temaAtivo();
    if ((t && i.tema !== t) || (estado.sub && i.sub !== estado.sub)) { estado.sub = null; if (t && i.tema !== t) estado.sel = null; }
    atualizar({ painel: false });
    if (!marcadorInd[cod] && estado.busca) { estado.busca = ''; atualizar({ painel: false }); }
    if (i.lat == null) return;
    mapa.flyTo([i.lat, i.lon], 17, { duration: .6 });
    setTimeout(function () { var m = marcadorInd[cod]; if (m) m.openPopup(); }, 700);
  }

  // ---------- painel ----------
  var painel = $('#painel-conteudo');
  function marcarAba() {
    document.querySelectorAll('.abas button').forEach(function (b) { b.classList.toggle('ativa', b.dataset.aba === estado.aba); });
  }
  function renderPainel() {
    var s = estado.sel, h = '';
    if (s && s.tipo === 'tema' && estado.aba === 'temas') h = detalheTema(s.id);
    else if (s && s.tipo === 'bairro' && estado.aba === 'bairros') h = detalheBairro(s.id);
    else if (s && s.tipo === 'localidade' && estado.aba === 'bairros') h = detalheLocalidade(s.id);
    else if (s && s.tipo === 'regiao' && estado.aba === 'regioes') h = detalheRegiao(s.id);
    else if (estado.aba === 'temas') h = abaTemas();
    else if (estado.aba === 'bairros') h = abaBairros();
    else if (estado.aba === 'regioes') h = abaRegioes();
    else if (estado.aba === 'cidade') h = abaCidade();
    else if (estado.aba === 'sobre') h = abaSobre();
    painel.innerHTML = h;
    ligarEventos();
  }

  function temasDe(lista) {
    var c = contarPor(lista, 'tema');
    return ORDEM_TEMAS.filter(function (k) { return c[k]; }).sort(function (a, b) { return c[b] - c[a]; }).map(function (k) { return [k, c[k]]; });
  }
  function cartoes(lista) {
    var top = temasDe(lista);
    var h = '<div class="cards"><div class="card"><b>' + fmt(lista.length) + '</b><span>' + (lista.length === 1 ? 'indicação' : 'indicações') + '</span></div>';
    top.slice(0, 2).forEach(function (x, k) { h += '<div class="card' + (k === 0 ? ' v' : '') + '"><b>' + fmt(x[1]) + '</b><span>de ' + esc(TEMA[x[0]].nome.toLowerCase()) + '</span></div>'; });
    return h + '</div>';
  }
  function graficoMeses(lista) {
    var c = new Array(12).fill(0); lista.forEach(function (i) { c[i.mes - 1]++; });
    var max = Math.max.apply(null, c.concat([1]));
    return '<div class="meses">' + c.map(function (n, k) { return '<div title="' + MESES[k] + ': ' + n + '" style="height:' + (100 * n / max) + '%"></div>'; }).join('') + '</div>' +
      '<div class="meses-rot">' + MESES.map(function (m) { return '<span>' + m.charAt(0).toUpperCase() + '</span>'; }).join('') + '</div>';
  }
  function listaInd(lista, limite, semTema) {
    var ord = lista.slice().sort(function (a, b) { return b.num - a.num; });
    var mostrar = limite ? ord.slice(0, limite) : ord;
    var h = '<ul class="lista">' + mostrar.map(function (i) {
      var sb = nomeSub(i);
      return '<li class="ind"><div class="cab"><span class="dot" style="background:' + corTema(i.tema) + '"></span><b>IND ' + i.num + '</b><span>' + esc(i.data) + '</span><span>' + esc(i.localidade) + '</span></div>' +
        '<div class="txt">' + esc(titulo(i.texto)) + '</div>' +
        '<div class="rod">' + (semTema ? '' : '<span class="mut">' + esc(sb || TEMA[i.tema].nome) + '</span>') + statusBadge(i) +
        (i.lat != null ? '<button class="loc" data-ind="' + i.cod + '">ver no mapa</button>' : '') +
        '<a href="' + SAPL(i.cod) + '" target="_blank" rel="noopener">Câmara ↗</a></div></li>';
    }).join('') + '</ul>';
    if (limite && ord.length > limite) h += '<p class="nota">Mostrando ' + limite + ' de ' + fmt(ord.length) + '. Refine a busca ou abra um tema para ver o resto.</p>';
    return h;
  }
  function grupo(titulo, n, corpo, aberto, cor) {
    return '<details class="grupo"' + (aberto ? ' open' : '') + '><summary>' + (cor ? '<span class="pt" style="background:' + cor + '"></span>' : '') + '<span class="g-nome">' + titulo + '</span><span class="g-n">' + fmt(n) + '</span></summary><div class="g-corpo">' + corpo + '</div></details>';
  }
  function blocosPorTema(lista) {
    var top = temasDe(lista), abrir = lista.length <= 12 || top.length === 1;
    return top.map(function (x) {
      return grupo(esc(TEMA[x[0]].nome), x[1], listaInd(lista.filter(function (i) { return i.tema === x[0]; })), abrir, corTema(x[0]));
    }).join('');
  }
  function blocosPorBairro(lista) {
    var c = contarPor(lista, 'bairro');
    var ids = Object.keys(c).sort(function (a, b) { return (a === 'null') - (b === 'null') || c[b] - c[a] || nomeBairro(a).localeCompare(nomeBairro(b)); });
    var abrir = lista.length <= 12;
    return ids.map(function (k) {
      var id = k === 'null' ? null : k;
      return grupo(esc(nomeBairro(id)), c[k], listaInd(lista.filter(function (i) { return i.bairro === id; }), null, false), abrir);
    }).join('');
  }
  function opcoesColorir() {
    var o = [['indicacoes', 'Número de indicações'], ['emendas', 'Valor das emendas']];
    return '<select class="sel" id="colorir">' + o.map(function (x) { return '<option value="' + x[0] + '"' + (estado.colorir === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>';
  }

  function abaTemas() {
    var h = '<div class="busca"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
      '<input id="busca" type="search" placeholder="Buscar rua, bairro ou número da indicação" value="' + esc(estado.busca) + '"></div>';
    if (estado.busca) {
      var f = filtradas();
      var bairrosAch = D.bairros.features.filter(function (x) { return sem(x.properties.nome).indexOf(sem(estado.busca)) >= 0; });
      var locAch = D.localidades.filter(function (l) { return sem(l.nome).indexOf(sem(estado.busca)) >= 0; });
      var temAch = TEMAS.filter(function (t) { return sem(t.nome).indexOf(sem(estado.busca)) >= 0; });
      if (bairrosAch.length || locAch.length || temAch.length) {
        h += '<h3>Lugares e temas</h3><ul class="lista">' +
          temAch.map(function (t) { return '<li><button class="item" data-tema="' + t.id + '"><span class="pt" style="width:11px;height:11px;border-radius:50%;background:' + t.cor + ';flex:0 0 auto"></span><span class="nome">' + esc(t.nome) + '<span class="sub">tema</span></span></button></li>'; }).join('') +
          bairrosAch.map(function (x) { return '<li><button class="item" data-bairro="' + x.properties.id + '"><span class="nome">' + esc(x.properties.nome) + '<span class="sub">bairro oficial</span></span></button></li>'; }).join('') +
          locAch.map(function (l) { return '<li><button class="item" data-loc="' + esc(l.nome) + '"><span class="nome">' + esc(l.nome) + '<span class="sub">localidade citada nas indicações</span></span><span class="val">' + l.n + '</span></button></li>'; }).join('') + '</ul>';
      }
      h += '<h3>' + plural(f.length, 'indicação encontrada', 'indicações encontradas') + '</h3>' + listaInd(f, 40);
      return h;
    }
    h += '<h3>Escolha um tema</h3><div class="temas-grade">' + TEMAS.map(function (t) {
      return '<button class="tema-card" data-tema="' + t.id + '"><span class="t-nome"><span class="pt" style="background:' + t.cor + '"></span>' + esc(t.nome) + '</span><span class="t-mix">' + esc(mixTema(itensTema(t.id))) + '</span></button>';
    }).join('') + '</div>';
    h += '<h3>No mapa</h3><label class="toggle"><input type="checkbox" id="t-em"' + (estado.emendas ? ' checked' : '') + '> Mostrar as emendas com endereço (' + brl(D.emendas.filter(function (e) { return e.lat != null; }).reduce(function (a, e) { return a + e.valor; }, 0)) + ')</label>';
    h += '<div class="rotulo-sel">Colorir os bairros por</div>' + opcoesColorir();
    h += '<h3>Indicações por mês de 2026</h3>' + graficoMeses(D.indicacoes);
    h += '<p class="nota">Cada ponto é uma indicação; clique nele para ler o pedido e abrir o registro na Câmara. Clique num bairro para ver tudo o que foi pedido para ele.</p>';
    return h;
  }

  function itemEmenda(e) {
    return '<li class="ind"><div class="cab"><span class="dot" style="background:var(--laranja-500)"></span><b>' + esc(e.numero) + '</b><span>' + esc(TEMA[e.tema_id].nome) + '</span></div><div class="txt"><b>' + brl(e.valor) + '</b> · ' + esc(e.titulo) + '</div><div class="rod">' + badgeSit(e.situacao) + '<span class="mut">' + esc(e.local) + '</span>' + (e.lat != null ? '<button class="loc" data-emenda="' + e.cod + '">ver no mapa</button>' : '') + '<a href="' + SAPL(e.cod) + '" target="_blank" rel="noopener">Câmara ↗</a></div></li>';
  }
  function porRotulo(lista) {
    var g = {}; lista.forEach(function (p) { (g[p.tema] = g[p.tema] || []).push(p); });
    return Object.keys(g).sort(function (a, b) { return g[b].length - g[a].length; }).map(function (k) { return grupo(esc(k), g[k].length, '<ul class="lista">' + g[k].map(itemProp).join('') + '</ul>', false); }).join('');
  }
  function detalheTema(id) {
    var t = TEMA[id]; if (!t) return abaTemas();
    var it = itensTema(id), ind = it.indicacoes;
    var indF = estado.sub ? ind.filter(function (i) { return i.sub === estado.sub; }) : ind;
    var valor = it.emendas.reduce(function (a, e) { return a + e.valor; }, 0);
    var nProp = it.indicacoes.length + it.emendas.length + it.projetos.length + it.resolucoes.length + it.homenagens.length + it.requerimentos.length;
    var nBairros = Object.keys(contarPor(ind.filter(function (i) { return i.bairro && i.bairro !== 'rural'; }), 'bairro')).length;
    var h = '<button class="voltar" data-limpar="1">← Todos os temas</button><h2><span class="pt-tit" style="background:' + t.cor + '"></span>' + esc(t.nome) + '</h2><p class="nota">' + esc(t.desc) + '</p>';
    h += '<div class="cards"><div class="card"><b>' + fmt(nProp) + '</b><span>' + (nProp === 1 ? 'proposição de 2026' : 'proposições de 2026') + '</span></div>';
    if (valor) h += '<div class="card l"><b>' + brl(valor).replace(',00', '') + '</b><span>em emendas para 2027</span></div>';
    if (ind.length) h += '<div class="card v"><b>' + fmt(nBairros) + '</b><span>' + (nBairros === 1 ? 'bairro com pedido' : 'bairros com pedidos') + '</span></div>';
    else if (it.leis_aprovadas.length) h += '<div class="card v"><b>' + fmt(it.leis_aprovadas.length) + '</b><span>' + (it.leis_aprovadas.length === 1 ? 'lei aprovada' : 'leis aprovadas') + '</span></div>';
    h += '</div>';
    if (it.emendas.length) h += '<h3>Emendas impositivas (orçamento de 2027)</h3><ul class="lista">' + it.emendas.map(itemEmenda).join('') + '</ul>';
    if (it.leis_aprovadas.length) h += '<h3>Leis aprovadas em 2026</h3><ul class="lista">' + it.leis_aprovadas.map(itemProp).join('') + '</ul>';
    if (it.projetos.length) h += '<h3>Projetos de lei</h3><ul class="lista">' + it.projetos.map(itemProp).join('') + '</ul>';
    if (it.resolucoes.length) h += '<h3>Projetos de resolução</h3><ul class="lista">' + it.resolucoes.map(itemProp).join('') + '</ul>';
    if (it.homenagens.length) h += '<h3>Homenagens</h3>' + porRotulo(it.homenagens);
    if (it.requerimentos.length) h += '<h3>Requerimentos</h3>' + (it.requerimentos.length > 4 ? porRotulo(it.requerimentos) : '<ul class="lista">' + it.requerimentos.map(itemProp).join('') + '</ul>');
    if (ind.length) {
      h += '<h3>' + (ind.length === 1 ? '1 indicação' : fmt(ind.length) + ' indicações') + '</h3>';
      if (t.subs) h += '<div class="chips" style="margin-bottom:10px"><button class="chip' + (!estado.sub ? ' on' : '') + '" data-sub="">Todas <span class="n">' + fmt(ind.length) + '</span></button>' + t.subs.map(function (sb) {
        return '<button class="chip' + (estado.sub === sb.id ? ' on' : '') + '" data-sub="' + sb.id + '">' + esc(sb.nome) + ' <span class="n">' + fmt(sb.n) + '</span></button>';
      }).join('') + '</div>';
      if (indF.length >= 12) h += '<div class="rotulo-sel">Por mês</div>' + graficoMeses(indF);
      h += '<div class="rotulo-sel" style="margin-top:10px">Por bairro</div>' + blocosPorBairro(indF);
    }
    return h;
  }

  function abaBairros() {
    var c = contarPor(D.indicacoes, 'bairro');
    var em = emendasPorBairro();
    var feats = D.bairros.features.map(function (f) { return f.properties; }).sort(function (a, b) { return (c[b.id] || 0) - (c[a.id] || 0) || a.nome.localeCompare(b.nome); });
    var max = c[feats[0].id] || 1;
    var h = '<h2>Os 27 bairros oficiais</h2><p class="nota">Bairros oficiais do IBGE (Censo 2022). Os nomes populares citados nas indicações, como Abolição I a V, Santa Júlia e Vingt Rosado, ficam dentro deles: clique num bairro para ver os pedidos separados por tema.</p>';
    h += '<ul class="lista">' + feats.map(function (p) {
      var n = c[p.id] || 0;
      return '<li><button class="item" data-bairro="' + p.id + '"><span class="nome">' + esc(p.nome) + '<span class="sub">' + (p.localidades && p.localidades.length ? esc(p.localidades.slice(0, 4).join(', ')) + (p.localidades.length > 4 ? '…' : '') : 'sem indicações em 2026') + (em[p.id] ? ' · emenda ' + brl(em[p.id]) : '') + '</span><span class="barra"><i style="width:' + (100 * n / max) + '%;background:var(--verde-500)"></i></span></span><span class="val">' + fmt(n) + '</span></button></li>';
    }).join('') + '</ul>';
    return h;
  }


  function detalheBairro(id) {
    var p = BAIRRO[id]; if (!p) return abaBairros();
    var lista = D.indicacoes.filter(function (i) { return i.bairro === id; });
    var em = D.emendas.filter(function (e) { return e.bairro === id; });
    var h = '<button class="voltar" data-limpar="1">← Todos os bairros</button><h2>' + esc(p.nome) + '</h2>';
    h += '<p class="nota">' + (id === 'rural' ? 'Área do município fora dos 27 bairros oficiais do IBGE: a zona rural e conjuntos mais novos, como Santa Júlia, Nova Mossoró e Cidade Oeste, que ficam além do limite dos bairros.' : 'Bairro oficial (IBGE).') + (p.regiao ? ' Região na planilha: <a href="#" data-regiao="' + esc(p.regiao) + '">' + esc(REGIAO[p.regiao] ? REGIAO[p.regiao].nome : p.regiao) + '</a>.' : '') + '</p>';
    h += cartoes(lista);
    if (em.length) h += '<h3>Emendas impositivas</h3><ul class="lista">' + em.map(itemEmenda).join('') + '</ul>';
    if (lista.length) h += '<h3>' + plural(lista.length, 'indicação', 'indicações') + ', por tema</h3>' + blocosPorTema(lista);
    else h += '<p class="nota">Nenhuma indicação com endereço neste bairro em 2026.</p>';
    var locs = D.localidades.filter(function (l) { return l.bairro === id; }).sort(function (a, b) { return b.n - a.n; });
    if (locs.length) h += '<h3>Localidades citadas nas indicações</h3><ul class="lista">' + locs.map(function (l) {
      return '<li><button class="item" data-loc="' + esc(l.nome) + '"><span class="nome">' + esc(l.nome) + '<span class="sub">' + esc(REGIAO[l.regiao] ? REGIAO[l.regiao].nome : '') + '</span></span><span class="val">' + l.n + '</span></button></li>';
    }).join('') + '</ul>';
    return h;
  }

  function detalheLocalidade(nome) {
    var l = LOCAL[nome]; if (!l) return abaBairros();
    var lista = D.indicacoes.filter(function (i) { return i.localidade === nome; });
    var h = '<button class="voltar" data-bairro-voltar="' + esc(l.bairro || '') + '">← ' + esc(BAIRRO[l.bairro] ? BAIRRO[l.bairro].nome : 'Bairros') + '</button><h2>' + esc(nome) + '</h2>';
    h += '<p class="nota">Nome usado nas indicações. Fica no bairro oficial <b>' + esc(BAIRRO[l.bairro] ? BAIRRO[l.bairro].nome : '—') + '</b>' + (l.regiao ? ', região ' + esc(REGIAO[l.regiao] ? REGIAO[l.regiao].nome : l.regiao) : '') + '.</p>';
    h += cartoes(lista);
    h += '<h3>' + plural(lista.length, 'indicação', 'indicações') + ', por tema</h3>' + blocosPorTema(lista);
    return h;
  }

  function abaRegioes() {
    var h = '<h2>As 9 regiões</h2><p class="nota">Agrupamento usado na planilha do mandato, por proximidade no mapa e CEP. Não é divisão oficial da Prefeitura. No mapa, cada bairro oficial aparece com a cor da região onde está a maior parte dos seus pedidos.</p>';
    var max = Math.max.apply(null, D.regioes.map(function (r) { return r.indicacoes; }));
    h += '<ul class="lista">' + D.regioes.map(function (r) {
      return '<li><button class="item" data-regiao="' + esc(r.id) + '"><span class="pt" style="width:12px;height:12px;border-radius:3px;background:' + (r.cor || '#ccc') + ';flex:0 0 auto"></span><span class="nome">' + esc(r.nome) + '<span class="sub">' + esc(r.resumo_bairros) + '</span><span class="barra"><i style="width:' + (100 * r.indicacoes / max) + '%;background:var(--azul-500)"></i></span></span><span class="val">' + fmt(r.indicacoes) + '</span></button></li>';
    }).join('') + '</ul>';
    return h;
  }
  function detalheRegiao(id) {
    var r = REGIAO[id]; if (!r) return abaRegioes();
    var lista = D.indicacoes.filter(function (i) { return i.regiao === id; });
    var em = D.emendas.filter(function (e) { return e.regiao === id; });
    var h = '<button class="voltar" data-limpar="1">← Todas as regiões</button><h2>' + esc(r.nome) + '</h2><p class="nota">Localidades: ' + esc(r.localidades.join(', ')) + '.</p>';
    h += cartoes(lista);
    if (em.length) h += '<h3>Emendas impositivas</h3><ul class="lista">' + em.map(itemEmenda).join('') + '</ul>';
    h += '<h3>' + plural(lista.length, 'indicação', 'indicações') + ', por tema</h3>' + blocosPorTema(lista);
    var locs = D.localidades.filter(function (l) { return l.regiao === id; }).sort(function (a, b) { return b.n - a.n; });
    h += '<h3>Localidades</h3><ul class="lista">' + locs.map(function (l) { return '<li><button class="item" data-loc="' + esc(l.nome) + '"><span class="nome">' + esc(l.nome) + '</span><span class="val">' + l.n + '</span></button></li>'; }).join('') + '</ul>';
    return h;
  }

  function itemProp(p) {
    return '<li class="ind"><div class="cab"><b>' + esc(p.numero) + '</b><span>' + esc(p.data || '') + '</span>' + (p.tema ? '<span>' + esc(p.tema) + '</span>' : '') + '</div><div class="txt" style="margin-left:0">' + esc(p.titulo) + '</div>' +
      '<div class="rod" style="margin-left:0">' + badgeSit(p.situacao) + (p.nota ? '<span class="mut">' + esc(p.nota) + '</span>' : '') + (p.cod ? '<a href="' + SAPL(p.cod) + '" target="_blank" rel="noopener">Câmara ↗</a>' : '') + '</div></li>';
  }
  function badgeSit(s) {
    s = s || '';
    if (/Promulgad|Sancionad|Aprovad|Lei/i.test(s)) return '<span class="badge ok">' + esc(s) + '</span>';
    if (/Retirad/i.test(s)) return '<span class="badge cinza">' + esc(s) + '</span>';
    if (/Sanção|sanção/.test(s)) return '<span class="badge l">' + esc(s) + '</span>';
    return '<span class="badge">' + esc(s) + '</span>';
  }
  function abaCidade() {
    var C = D.cidade, h = '<h2>O que vale para a cidade toda</h2><p class="nota">Leis, emendas, homenagens e requerimentos não têm endereço. Para ver tudo de um assunto junto, use a aba Temas.</p>';
    var total = D.emendas.reduce(function (a, e) { return a + e.valor; }, 0);
    h += '<div class="cards"><div class="card l"><b>' + brl(total).replace(',00', '') + '</b><span>em 4 emendas para 2027</span></div><div class="card v"><b>' + C.leis_aprovadas.length + '</b><span>leis aprovadas em 2026</span></div><div class="card"><b>' + C.projetos.length + '</b><span>projetos de lei em 2026</span></div></div>';
    h += '<h3>Emendas impositivas (orçamento de 2027)</h3><ul class="lista">' + D.emendas.map(itemEmenda).join('') + '</ul>';
    h += '<h3>Leis aprovadas em 2026</h3><p class="nota">Projetos apresentados em 2025 que viraram lei, ou foram aprovados e enviados para sanção, em 2026.</p><ul class="lista">' + C.leis_aprovadas.map(itemProp).join('') + '</ul>';
    h += '<h3>Projetos de lei de 2026, por tema</h3>' + porTemaMapa(C.projetos);
    h += '<h3>Projetos de resolução</h3><ul class="lista">' + C.resolucoes.map(itemProp).join('') + '</ul>';
    if (C.indicacoes_sem_bairro.length) h += '<h3>Pedidos sem bairro</h3><ul class="lista">' + C.indicacoes_sem_bairro.map(function (i) {
      return '<li class="ind"><div class="cab"><span class="dot" style="background:' + corTema(i.tema) + '"></span><b>IND ' + i.num + '</b><span>' + esc(i.data) + '</span><span>' + esc(TEMA[i.tema].nome) + '</span></div><div class="txt">' + esc(titulo(i.texto)) + '</div><div class="rod">' + statusBadge(i) + '<a href="' + SAPL(i.cod) + '" target="_blank" rel="noopener">Câmara ↗</a></div></li>';
    }).join('') + '</ul>';
    h += '<h3>Homenagens</h3>' + porRotulo(C.homenagens);
    h += '<h3>Requerimentos</h3>' + porRotulo(C.requerimentos);
    return h;
  }
  function porTemaMapa(lista) {
    var g = {}; lista.forEach(function (p) { (g[p.tema_id] = g[p.tema_id] || []).push(p); });
    return Object.keys(g).sort(function (a, b) { return g[b].length - g[a].length; }).map(function (k, n) {
      return grupo('<button class="lnk" data-tema="' + k + '">' + esc(TEMA[k].nome) + '</button>', g[k].length, '<ul class="lista">' + g[k].map(itemProp).join('') + '</ul>', n === 0, corTema(k));
    }).join('');
  }


  function abaSobre() {
    var h = '<h2>Como ler este mapa</h2>';
    h += '<p>O mapa mostra o trabalho do vereador Petras Vinícius de Sousa na Câmara Municipal de Mossoró em 2026: <b>' + fmt(D.resumo.total) + ' proposições</b>, das quais ' + fmt(D.resumo.indicacoes) + ' são indicações.</p>';
    h += '<h3>O que é cada coisa</h3><p class="nota"><b>Indicação</b> é um pedido formal do vereador à Prefeitura, como calçar uma rua ou limpar um terreno. A Prefeitura não é obrigada a atender, e este mapa não mostra se o pedido foi atendido.</p>' +
      '<p class="nota"><b>Emenda impositiva</b> é dinheiro do orçamento municipal que o vereador direciona para uma obra ou programa. A de 2026 vale para o orçamento de 2027 e ainda depende da votação final do orçamento.</p>';
    h += '<h3>Temas</h3><p class="nota">A Câmara classifica as indicações em só quatro tipos (pavimentação, limpeza, iluminação e outros). Os temas deste mapa saem da leitura do texto de cada pedido e juntam também as emendas, leis, projetos, homenagens e requerimentos sobre o mesmo assunto.</p>' +
      '<p class="nota">O mapa conta as indicações que seguem valendo. Não entram as 33 que o próprio vereador retirou em 04/12/2026.</p>';
    h += '<h3>Onde fica cada ponto</h3><p class="nota">Cada indicação foi posta no mapa pela rua citada no texto, com o endereço procurado no OpenStreetMap. Quando a rua não foi encontrada, o ponto fica no centro da localidade, e o aviso aparece ao clicar. ' + fmt(D.resumo.na_rua) + ' das ' + fmt(D.resumo.com_endereco) + ' indicações com endereço estão na rua.</p>' +
      '<p class="nota">Os <b>bairros</b> são os 27 bairros oficiais do IBGE. Os nomes populares usados nas indicações (Abolição I a V, Vingt Rosado, Liberdade I e outros) ficam dentro deles. Conjuntos mais novos, como Santa Júlia, Nova Mossoró e Cidade Oeste, ficam além do limite dos bairros e aparecem na área “Fora dos bairros oficiais”. Cada pedido conta no bairro escrito na indicação. As <b>regiões</b> são o agrupamento da planilha do mandato, não uma divisão oficial.</p>';
    h += '<h3>Fontes</h3><ul class="nota">' + D.meta.fontes.map(function (f) { return '<li>' + (f.url ? '<a href="' + esc(f.url) + '" target="_blank" rel="noopener">' + esc(f.nome) + '</a>' : esc(f.nome)) + (f.nota ? ' — ' + esc(f.nota) : '') + '</li>'; }).join('') + '</ul>';
    h += '<p class="nota mut">Dados consultados em ' + esc(D.meta.consultado_em) + '.</p>';
    return h;
  }

  // ---------- eventos ----------
  function ligarEventos() {
    var b = $('#busca');
    if (b) {
      b.addEventListener('input', debounce(function () {
        estado.busca = b.value; atualizar(); var nb = $('#busca'); nb.focus(); nb.setSelectionRange(nb.value.length, nb.value.length);
        if (estado.busca.length >= 3) {
          var pts = filtradas().filter(function (i) { return i.lat != null; }).map(function (i) { return [i.lat, i.lon]; });
          if (pts.length && pts.length <= 300) mapa.flyToBounds(L.latLngBounds(pts), { padding: [60, 60], maxZoom: 16, duration: .6 });
        }
      }, 300));
    }
    painel.querySelectorAll('[data-tema]').forEach(function (el) { el.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); estado.busca = ''; selecionar('tema', el.dataset.tema); }; });
    painel.querySelectorAll('[data-sub]').forEach(function (el) {
      el.onclick = function () { var y = painel.scrollTop; estado.sub = el.dataset.sub || null; atualizar(); painel.scrollTop = y; };
    });
    var te = $('#t-em'); if (te) te.onchange = function () { estado.emendas = te.checked; atualizar(); };
    var co = $('#colorir'); if (co) co.onchange = function () { estado.colorir = co.value; atualizar(); };
    painel.querySelectorAll('[data-bairro]').forEach(function (el) { el.onclick = function () { selecionar('bairro', el.dataset.bairro); }; });
    painel.querySelectorAll('[data-loc]').forEach(function (el) { el.onclick = function () { selecionar('localidade', el.dataset.loc); }; });
    painel.querySelectorAll('[data-regiao]').forEach(function (el) { el.onclick = function (ev) { ev.preventDefault(); estado.aba = 'regioes'; selecionar('regiao', el.dataset.regiao); }; });
    painel.querySelectorAll('[data-limpar]').forEach(function (el) { el.onclick = limparSel; });
    painel.querySelectorAll('[data-bairro-voltar]').forEach(function (el) { el.onclick = function () { if (el.dataset.bairroVoltar) selecionar('bairro', el.dataset.bairroVoltar); else limparSel(); }; });
    painel.querySelectorAll('[data-ind]').forEach(function (el) { el.onclick = function () { irParaInd(el.dataset.ind); }; });
    painel.querySelectorAll('[data-emenda]').forEach(function (el) {
      el.onclick = function () {
        var e = D.emendas.filter(function (x) { return x.cod === el.dataset.emenda; })[0]; if (!e) return;
        estado.emendas = true; if (temaAtivo() && temaAtivo() !== e.tema_id) estado.sel = null; atualizar({ painel: false });
        mapa.flyTo([e.lat, e.lon], 16, { duration: .6 });
        setTimeout(function () { camadaEmendas.eachLayer(function (m) { var ll = m.getLatLng(); if (Math.abs(ll.lat - e.lat) < 1e-6 && Math.abs(ll.lng - e.lon) < 1e-6) m.openPopup(); }); }, 700);
      };
    });
    painel.querySelectorAll('[data-aba-ir]').forEach(function (el) { el.onclick = function () { irAba(el.dataset.abaIr); }; });
  }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); var a = arguments; t = setTimeout(function () { fn.apply(null, a); }, ms); }; }
  function irAba(aba) { estado.aba = aba; estado.sel = null; estado.sub = null; marcarAba(); atualizar(); painel.scrollTop = 0; abrirPainel(); }
  document.querySelectorAll('.abas button').forEach(function (b) { b.onclick = function () { irAba(b.dataset.aba); }; });
  var elPainel = $('.painel');
  function abrirPainel() { elPainel.classList.remove('recolhido'); }
  var alt = $('.alternar'); if (alt) alt.onclick = function () { elPainel.classList.toggle('recolhido'); setTimeout(function () { mapa.invalidateSize(); }, 250); };

  // ---------- topo ----------
  var R = D.resumo;
  $('#kpis').innerHTML =
    '<div class="kpi"><b>' + fmt(R.total) + '</b><span>proposições</span></div>' +
    '<div class="kpi"><b>' + fmt(R.indicacoes) + '</b><span>indicações</span></div>' +
    '<div class="kpi destaque"><b>' + brl(R.emendas_valor).replace(',00', '') + '</b><span>em emendas</span></div>' +
    '<div class="kpi"><b>' + R.leis_aprovadas + '</b><span>leis aprovadas</span></div>' +
    '<div class="kpi"><b>' + R.bairros_com_pedido + ' de 27</b><span>bairros com pedidos</span></div>';

  atualizar();
})();
