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

  var TIPOS = {
    pavimentacao: { nome: 'Pavimentação', cor: '#005cff', desc: 'calçamento, asfalto, tapa-buracos e piso intertravado' },
    limpeza: { nome: 'Limpeza', cor: '#00b84d', desc: 'limpeza e varrição de ruas e canteiros' },
    iluminacao: { nome: 'Iluminação', cor: '#ffc800', desc: 'iluminação pública' },
    outros: { nome: 'Outros pedidos', cor: '#3aa6a8', desc: 'praças, escolas, UBS, redutores de velocidade, lixeiras' }
  };
  var ORDEM_TIPOS = ['pavimentacao', 'limpeza', 'iluminacao', 'outros'];
  var ESCALA = ['#eef6f3', '#cfe9e1', '#a2d6c6', '#69b9aa', '#36968f', '#1c6e7c', '#0b4a63'];
  var ESCALA_L = ['#fff3e6', '#fde0bf', '#fbc58f', '#f8a55e', '#ff7b00', '#d86f12', '#a9500a'];
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  // índices auxiliares
  var BAIRRO = {}; D.bairros.features.forEach(function (f) { BAIRRO[f.properties.id] = f.properties; });
  var REGIAO = {}; D.regioes.forEach(function (r) { REGIAO[r.id] = r; });
  var LOCAL = {}; D.localidades.forEach(function (l) { LOCAL[l.nome] = l; });
  var IND = {}; D.indicacoes.forEach(function (i) { IND[i.cod] = i; });

  // ---------- fotos do mandato (só 2025 e 2026) ----------
  var FOTOS = (window.FOTOS || []).filter(function (f) { return f && f.arquivo && f.legenda && /^(2025|2026)-\d\d-\d\d/.test(f.data || ''); });
  var FOTO = {};
  var dataBR = function (d) { var p = String(d).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  function dentroAnel(lat, lon, anel) {
    var dentro = false;
    for (var a = 0, b = anel.length - 1; a < anel.length; b = a++) {
      var xi = anel[a][0], yi = anel[a][1], xj = anel[b][0], yj = anel[b][1];
      if (((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) dentro = !dentro;
    }
    return dentro;
  }
  function dentroGeom(lat, lon, g) {
    var polis = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    return polis.some(function (pl) { return dentroAnel(lat, lon, pl[0]) && !pl.slice(1).some(function (furo) { return dentroAnel(lat, lon, furo); }); });
  }
  function bairroDoPonto(lat, lon) {
    var f = D.bairros.features.filter(function (x) { return x.properties.id !== 'rural' && dentroGeom(lat, lon, x.geometry); })[0];
    return f ? f.properties.id : 'rural';
  }
  FOTOS.forEach(function (f, k) {
    f._k = k; FOTO[k] = f;
    var prop = String(f.proposicao || '').toUpperCase().replace(/\s+/g, ' ').trim();
    if (prop) {
      var mi = prop.match(/^IND\.?\s*(\d+)/);
      var ind = mi ? D.indicacoes.filter(function (i) { return i.num === +mi[1]; })[0] : null;
      if (ind) { f._ind = ind.cod; f._cod = ind.cod; f._bairro = ind.bairro; f._loc = ind.localidade; if (ind.lat != null) { f._lat = ind.lat; f._lon = ind.lon; } }
      var em = D.emendas.filter(function (e) { return e.numero.toUpperCase() === prop; })[0];
      if (em) { f._em = em.cod; f._cod = em.cod; f._bairro = em.bairro; if (em.lat != null) { f._lat = em.lat; f._lon = em.lon; } }
      ['leis_aprovadas', 'projetos', 'resolucoes', 'homenagens', 'requerimentos'].forEach(function (g) {
        D.cidade[g].forEach(function (p) { if (p.numero.toUpperCase() === prop) f._cod = p.cod; });
      });
    }
    if (f.lat != null && f.lon != null) { f._lat = +f.lat; f._lon = +f.lon; f._bairro = bairroDoPonto(f._lat, f._lon); }
    var nb = sem(f.bairro || '');
    if (nb && !f._bairro) {
      var b = D.bairros.features.filter(function (x) { return sem(x.properties.nome) === nb; })[0];
      var l = D.localidades.filter(function (x) { return sem(x.nome) === nb; })[0];
      if (l) { f._loc = l.nome; f._bairro = l.bairro; if (f._lat == null && l.lat != null) { f._lat = l.lat; f._lon = l.lon; f._aprox = true; } }
      else if (b) { f._bairro = b.properties.id; if (f._lat == null && b.properties.id !== 'rural') { f._lat = b.properties.centro[0]; f._lon = b.properties.centro[1]; f._aprox = true; } }
    }
    f._regiao = f._loc && LOCAL[f._loc] ? LOCAL[f._loc].regiao : (f._bairro && BAIRRO[f._bairro] ? BAIRRO[f._bairro].regiao : null);
    f._lugar = f._loc || (f._bairro && BAIRRO[f._bairro] ? BAIRRO[f._bairro].nome : 'Cidade toda');
  });
  FOTOS.sort(function (a, b) { return b.data.localeCompare(a.data); });
  var mini = function (f) { return f.miniatura || f.arquivo; };
  var RETRATOS = FOTOS.filter(function (f) { return f.retrato; });
  FOTOS = FOTOS.filter(function (f) { return !f.retrato; });
  function galeria(lista, titulo) {
    if (!lista.length) return '';
    var ks = lista.map(function (f) { return f._k; }).join(',');
    return (titulo ? '<h3>' + titulo + '</h3>' : '') + '<div class="galeria">' + lista.map(function (f) {
      return '<button data-foto="' + f._k + '" data-grupo="' + ks + '" title="' + esc(f.legenda) + '"><img loading="lazy" src="' + esc(mini(f)) + '" alt="' + esc(f.legenda) + '"><span class="data">' + dataBR(f.data).slice(3) + '</span></button>';
    }).join('') + '</div>';
  }
  function miniFoto(lista) {
    if (!lista.length) return '';
    var ks = lista.map(function (f) { return f._k; }).join(',');
    return '<img class="pop-foto" data-foto="' + lista[0]._k + '" data-grupo="' + ks + '" src="' + esc(mini(lista[0])) + '" alt="' + esc(lista[0].legenda) + '" title="Ver foto' + (lista.length > 1 ? 's (' + lista.length + ')' : '') + '">';
  }
  var lb = document.getElementById('lightbox'), lbImg = document.getElementById('lb-img'), lbCap = document.getElementById('lb-cap'), lbLista = [], lbPos = 0;
  function abrirFoto(k, grupo) { lbLista = grupo && grupo.length ? grupo : [k]; lbPos = Math.max(0, lbLista.indexOf(k)); mostrarFoto(); lb.hidden = false; }
  function mostrarFoto() {
    var f = FOTO[lbLista[lbPos]]; if (!f) return;
    lbImg.src = f.arquivo; lbImg.alt = f.legenda;
    lbCap.innerHTML = esc(f.legenda) + '<br><span class="mut">' + dataBR(f.data) + ' · ' + esc(f._lugar) + (f.credito ? ' · Foto: ' + esc(f.credito) : '') + '</span>' +
      (f._cod ? ' · <a href="' + SAPL(f._cod) + '" target="_blank" rel="noopener">' + esc(f.proposicao) + ' na Câmara ↗</a>' : '') +
      (lbLista.length > 1 ? '<br><span class="mut">' + (lbPos + 1) + ' de ' + lbLista.length + '</span>' : '');
    lb.querySelector('.lb-ant').style.display = lb.querySelector('.lb-prox').style.display = lbLista.length > 1 ? '' : 'none';
  }
  function passo(d) { lbPos = (lbPos + d + lbLista.length) % lbLista.length; mostrarFoto(); }
  lb.querySelector('.lb-fechar').onclick = function () { lb.hidden = true; };
  lb.querySelector('.lb-ant').onclick = function (e) { e.stopPropagation(); passo(-1); };
  lb.querySelector('.lb-prox').onclick = function (e) { e.stopPropagation(); passo(1); };
  lb.addEventListener('click', function (e) { if (e.target === lb) lb.hidden = true; });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') lb.hidden = true; else if (e.key === 'ArrowLeft') passo(-1); else if (e.key === 'ArrowRight') passo(1);
  });
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-foto]') : null; if (!el) return;
    e.preventDefault(); abrirFoto(+el.dataset.foto, (el.dataset.grupo || '').split(',').filter(Boolean).map(Number));
  });
  var retrato = RETRATOS[0];
  if (retrato) { var rt = document.getElementById('retrato'); rt.src = retrato.arquivo; rt.alt = retrato.legenda; rt.title = retrato.legenda; rt.hidden = false; rt.style.cursor = 'zoom-in'; rt.dataset.foto = retrato._k; }

  // ---------- estado ----------
  var estado = {
    aba: 'explorar',
    tipos: { pavimentacao: true, limpeza: true, iluminacao: true, outros: true },
    retiradas: false,
    repetidas: false,
    emendas: true,
    colorir: 'indicacoes',
    busca: '',
    fotos: true,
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
  var camadaFotos = L.layerGroup().addTo(mapa);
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
  function filtradas() {
    var b = sem(estado.busca);
    return D.indicacoes.filter(function (i) {
      if (!estado.tipos[i.tipo]) return false;
      if (i.retirada && !estado.retiradas) return false;
      if (b && sem(i.texto + ' ' + i.localidade + ' ' + i.num + ' ' + (BAIRRO[i.bairro] || {}).nome).indexOf(b) < 0) return false;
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
      choro.valores = contarPor(filtradas(), 'bairro'); choro.escala = ESCALA; choro.rotulo = 'Indicações no bairro (filtro atual)'; choro.fmt = fmt;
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
      var t = TIPOS[i.tipo];
      var rep = estado.repetidas && i.repete;
      var m = L.circleMarker([i.lat, i.lon], {
        pane: 'pontos', radius: rep ? 6 : 4.5, weight: rep ? 2.5 : 1,
        color: rep ? '#ff7b00' : (i.retirada ? '#8a99a3' : '#ffffff'),
        fillColor: i.retirada ? '#c3ccd2' : t.cor, fillOpacity: i.retirada ? 0.6 : 0.92
      });
      m.bindPopup(function () { return popupInd(i); }, { maxWidth: 300 });
      camadaInd.addLayer(m); marcadorInd[i.cod] = m;
    });
  }
  function popupInd(i) {
    var t = TIPOS[i.tipo];
    return '<h4>IND ' + i.num + '/2026 · ' + esc(t.nome) + '</h4>' +
      miniFoto(FOTOS.filter(function (f) { return f._ind === i.cod; })) +
      '<div>' + esc(titulo(i.texto)) + '</div>' +
      '<div class="pop-linha">' + esc(i.localidade) + (BAIRRO[i.bairro] && BAIRRO[i.bairro].nome !== i.localidade ? ' · bairro oficial: ' + esc(BAIRRO[i.bairro].nome) : '') + '</div>' +
      '<div class="pop-linha">Apresentada em ' + esc(i.data) + ' · ' + statusBadge(i) + (i.repete ? ' <span class="badge l">repete a IND ' + i.repete + '</span>' : '') + '</div>' +
      '<div class="pop-linha">Posição no mapa: ' + (i.precisao === 'rua' ? 'na rua citada' : i.precisao === 'zona' ? 'aproximada: só se sabe que fica na zona rural' : 'aproximada, no centro da localidade') + '</div>' +
      '<div style="margin-top:6px"><a href="' + SAPL(i.cod) + '" target="_blank" rel="noopener">Ver no sistema da Câmara ↗</a></div>';
  }
  function statusBadge(i) {
    if (i.retirada) return '<span class="badge cinza">retirada pelo autor</span>';
    if (/Encaminhada/.test(i.status)) return '<span class="badge ok">enviada à Prefeitura</span>';
    return '<span class="badge">' + esc(i.status.toLowerCase()) + '</span>';
  }
  function desenharEmendas() {
    camadaEmendas.clearLayers();
    if (!estado.emendas) return;
    D.emendas.forEach(function (e) {
      if (e.lat == null) return;
      var m = L.marker([e.lat, e.lon], { pane: 'rotulos', icon: L.divIcon({ className: '', html: '<div class="pin-emenda">R$ ' + (e.valor / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil</div>', iconSize: null, iconAnchor: [34, 12] }) });
      m.bindPopup(popupEmenda(e), { maxWidth: 300 });
      camadaEmendas.addLayer(m);
    });
  }
  function desenharFotos() {
    camadaFotos.clearLayers();
    if (!estado.fotos || estado.aba === 'cidade') return;
    FOTOS.forEach(function (f) {
      if (f._lat == null) return;
      var grupo = FOTOS.filter(function (g) { return g._bairro && g._bairro === f._bairro; }).map(function (g) { return g._k; });
      var m = L.marker([f._lat, f._lon], { pane: 'rotulos', title: f.legenda, icon: L.divIcon({ className: '', html: '<div class="pin-foto"><img src="' + esc(mini(f)) + '" alt=""></div>', iconSize: [40, 40], iconAnchor: f._em ? [20, 58] : [20, 20] }) });
      m.on('click', function () { abrirFoto(f._k, grupo.length ? grupo : [f._k]); });
      camadaFotos.addLayer(m);
    });
  }
  function popupEmenda(e) {
    return '<h4>' + esc(e.numero) + ' · Emenda impositiva</h4>' + miniFoto(FOTOS.filter(function (f) { return f._em === e.cod; })) + '<div><b>' + esc(e.titulo) + '</b></div>' +
      '<div class="pop-linha">' + brl(e.valor) + ' no orçamento de 2027 · ' + esc(e.tema) + '</div>' +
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
      h += '<b style="margin-top:8px">Indicações (pedidos)</b>';
      ORDEM_TIPOS.forEach(function (k) { if (estado.tipos[k]) h += '<div class="linha"><span class="pt" style="background:' + TIPOS[k].cor + '"></span>' + TIPOS[k].nome + '</div>'; });
      if (estado.retiradas) h += '<div class="linha"><span class="pt" style="background:#c3ccd2;border:1px solid #8a99a3"></span>Retiradas pelo autor</div>';
      if (estado.repetidas) h += '<div class="linha"><span class="pt" style="border:2px solid #f28c28"></span>Repete pedido anterior</div>';
    }
    if (FOTOS.length && estado.fotos) h += '<div class="linha"><span class="pt" style="border:2px solid #ff7b00;background:#fff"></span>Foto do mandato</div>';
    if (estado.emendas) h += '<div class="linha"><span class="pin-emenda" style="font-size:10px;padding:0 5px">R$</span>Emenda impositiva</div>';
    legenda._div.innerHTML = h;
  }

  function atualizar(opts) {
    calcularChoro();
    camadaBairros.setStyle(estiloBairro);
    desenharIndicacoes();
    desenharEmendas();
    desenharFotos();
    desenharCamadasExtras();
    desenharLegenda();
    avisoCidade.style.display = estado.aba === 'cidade' ? 'block' : 'none';
    if (!opts || opts.painel !== false) renderPainel();
  }

  // ---------- seleção ----------
  function selecionar(tipo, id, voar) {
    estado.sel = { tipo: tipo, id: id };
    if (tipo === 'regiao' && estado.aba !== 'regioes') estado.aba = 'regioes';
    if ((tipo === 'bairro' || tipo === 'localidade') && ['explorar', 'bairros'].indexOf(estado.aba) < 0) estado.aba = 'bairros';
    marcarAba();
    atualizar();
    if (voar !== false) {
      var feats = [];
      if (tipo === 'bairro') feats = D.bairros.features.filter(function (f) { return f.properties.id === id; });
      if (tipo === 'regiao') feats = D.bairros.features.filter(function (f) { return f.properties.regiao === id && f.properties.id !== 'rural'; });
      if (tipo === 'localidade' && LOCAL[id] && LOCAL[id].lat != null) { mapa.flyTo([LOCAL[id].lat, LOCAL[id].lon], 16, { duration: .6 }); }
      if (feats.length) mapa.flyToBounds(L.geoJSON(feats).getBounds(), { padding: [30, 30], duration: .6, maxZoom: 15 });
    }
    abrirPainel();
  }
  function limparSel() { estado.sel = null; atualizar(); }
  function irParaInd(cod) {
    var i = IND[cod]; if (!i) return;
    if (!estado.tipos[i.tipo]) { estado.tipos[i.tipo] = true; }
    if (i.retirada && !estado.retiradas) estado.retiradas = true;
    atualizar({ painel: false });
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
    if (s && s.tipo === 'bairro' && ['explorar', 'bairros'].indexOf(estado.aba) >= 0) h = detalheBairro(s.id);
    else if (s && s.tipo === 'localidade' && ['explorar', 'bairros'].indexOf(estado.aba) >= 0) h = detalheLocalidade(s.id);
    else if (s && s.tipo === 'regiao' && estado.aba === 'regioes') h = detalheRegiao(s.id);
    else if (estado.aba === 'explorar') h = abaExplorar();
    else if (estado.aba === 'bairros') h = abaBairros();
    else if (estado.aba === 'regioes') h = abaRegioes();
    else if (estado.aba === 'cidade') h = abaCidade();
    else if (estado.aba === 'sobre') h = abaSobre();
    painel.innerHTML = h;
    ligarEventos();
  }

  function cartoes(lista) {
    var ativas = lista.filter(function (i) { return !i.retirada; });
    return '<div class="cards">' +
      '<div class="card"><b>' + fmt(ativas.length) + '</b><span>indicações ativas</span></div>' +
      '<div class="card v"><b>' + fmt(contarPor(ativas, 'tipo').pavimentacao || 0) + '</b><span>de pavimentação</span></div>' +
      '<div class="card"><b>' + fmt(contarPor(ativas, 'tipo').limpeza || 0) + '</b><span>de limpeza</span></div></div>';
  }
  function barrasTipo(lista) {
    var c = contarPor(lista, 'tipo'), max = Math.max(1, Math.max.apply(null, ORDEM_TIPOS.map(function (k) { return c[k] || 0; })));
    return '<div class="tipo-barras">' + ORDEM_TIPOS.map(function (k) {
      return '<span>' + TIPOS[k].nome + '</span><span><i class="b" style="display:block;width:' + (100 * (c[k] || 0) / max) + '%;background:' + TIPOS[k].cor + '"></i></span><span class="n">' + fmt(c[k] || 0) + '</span>';
    }).join('') + '</div>';
  }
  function graficoMeses(lista) {
    var c = new Array(12).fill(0); lista.forEach(function (i) { c[i.mes - 1]++; });
    var max = Math.max.apply(null, c.concat([1]));
    return '<div class="meses">' + c.map(function (n, k) { return '<div title="' + MESES[k] + ': ' + n + '" style="height:' + (100 * n / max) + '%"></div>'; }).join('') + '</div>' +
      '<div class="meses-rot">' + MESES.map(function (m) { return '<span>' + m.charAt(0).toUpperCase() + '</span>'; }).join('') + '</div>';
  }
  function listaInd(lista, limite) {
    var ord = lista.slice().sort(function (a, b) { return b.num - a.num; });
    var mostrar = limite ? ord.slice(0, limite) : ord;
    var h = '<ul class="lista">' + mostrar.map(function (i) {
      return '<li class="ind' + (i.retirada ? ' retirada' : '') + '"><div class="cab"><span class="dot" style="background:' + TIPOS[i.tipo].cor + '"></span><b>IND ' + i.num + '</b><span>' + esc(i.data) + '</span><span>' + esc(i.localidade) + '</span></div>' +
        '<div class="txt">' + esc(titulo(i.texto)) + '</div>' +
        '<div class="rod">' + statusBadge(i) + (i.repete ? '<span class="badge l">repete a IND ' + i.repete + '</span>' : '') +
        (i.lat != null ? '<button class="loc" data-ind="' + i.cod + '">ver no mapa</button>' : '') +
        '<a href="' + SAPL(i.cod) + '" target="_blank" rel="noopener">Câmara ↗</a></div></li>';
    }).join('') + '</ul>';
    if (limite && ord.length > limite) h += '<p class="nota">Mostrando ' + limite + ' de ' + fmt(ord.length) + '. Use a busca ou clique num bairro para ver o resto.</p>';
    return h;
  }
  function chipsTipos() {
    var base = D.indicacoes.filter(function (i) { return estado.retiradas || !i.retirada; });
    var c = contarPor(base, 'tipo');
    return '<div class="chips">' + ORDEM_TIPOS.map(function (k) {
      return '<button class="chip' + (estado.tipos[k] ? ' on' : '') + '" data-tipo="' + k + '"><span class="pt" style="background:' + TIPOS[k].cor + '"></span>' + TIPOS[k].nome + ' <span class="n">' + fmt(c[k] || 0) + '</span></button>';
    }).join('') + '</div>';
  }
  function opcoesColorir() {
    var o = [['indicacoes', 'Número de indicações (filtro atual)'], ['emendas', 'Valor das emendas']];
    return '<select class="sel" id="colorir">' + o.map(function (x) { return '<option value="' + x[0] + '"' + (estado.colorir === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>';
  }

  function abaExplorar() {
    var f = filtradas();
    var h = '<div class="busca"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
      '<input id="busca" type="search" placeholder="Buscar rua, bairro ou número da indicação" value="' + esc(estado.busca) + '"></div>';
    h += '<h3>Indicações por assunto</h3>' + chipsTipos();
    h += '<label class="toggle"><input type="checkbox" id="t-ret"' + (estado.retiradas ? ' checked' : '') + '> Mostrar as ' + D.resumo.retiradas + ' indicações retiradas pelo autor</label>';
    h += '<label class="toggle"><input type="checkbox" id="t-rep"' + (estado.repetidas ? ' checked' : '') + '> Destacar as ' + D.resumo.repetidas + ' que repetem um pedido anterior</label>';
    h += '<h3>Emendas impositivas</h3><label class="toggle"><input type="checkbox" id="t-em"' + (estado.emendas ? ' checked' : '') + '> Mostrar no mapa as emendas com endereço (' + brl(D.emendas.filter(function (e) { return e.lat != null; }).reduce(function (a, e) { return a + e.valor; }, 0)) + ')</label>';
    h += '<button class="chip" data-aba-ir="cidade">Ver as 4 emendas e o que pagam →</button>';
    if (FOTOS.length) {
      h += '<h3>Fotos do mandato</h3><label class="toggle"><input type="checkbox" id="t-fotos"' + (estado.fotos ? ' checked' : '') + '> Mostrar no mapa as ' + FOTOS.length + ' fotos de 2025 e 2026</label>';
      h += galeria(FOTOS.slice(0, 6));
    }
    h += '<h3>Colorir os bairros por</h3>' + opcoesColorir();
    if (estado.busca) {
      var bairrosAch = D.bairros.features.filter(function (x) { return sem(x.properties.nome).indexOf(sem(estado.busca)) >= 0; });
      var locAch = D.localidades.filter(function (l) { return sem(l.nome).indexOf(sem(estado.busca)) >= 0; });
      if (bairrosAch.length || locAch.length) {
        h += '<h3>Lugares</h3><ul class="lista">' + bairrosAch.map(function (x) { return '<li><button class="item" data-bairro="' + x.properties.id + '"><span class="nome">' + esc(x.properties.nome) + '<span class="sub">bairro oficial</span></span></button></li>'; }).join('') +
          locAch.map(function (l) { return '<li><button class="item" data-loc="' + esc(l.nome) + '"><span class="nome">' + esc(l.nome) + '<span class="sub">localidade citada nas indicações</span></span><span class="val">' + l.n + '</span></button></li>'; }).join('') + '</ul>';
      }
      h += '<h3>' + fmt(f.length) + ' indicações encontradas</h3>' + listaInd(f, 40);
      return h;
    }
    h += '<h3>Resumo do filtro</h3>' + cartoes(f) + '<div style="margin-top:10px">' + barrasTipo(f) + '</div>';
    h += '<h3>Indicações por mês de 2026</h3>' + graficoMeses(f);
    var c = contarPor(f, 'bairro');
    var top = Object.keys(c).filter(function (k) { return k !== 'null'; }).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 8);
    var max = c[top[0]] || 1;
    h += '<h3>Bairros com mais pedidos</h3><ul class="lista">' + top.map(function (k) {
      return '<li><button class="item" data-bairro="' + k + '"><span class="nome">' + esc((BAIRRO[k] || {}).nome || k) + '<span class="barra"><i style="width:' + (100 * c[k] / max) + '%;background:var(--azul-500)"></i></span></span><span class="val">' + fmt(c[k]) + '</span></button></li>';
    }).join('') + '</ul>';
    h += '<p class="nota">Clique num bairro no mapa para ver todos os pedidos dele. Cada ponto é uma indicação; clique nele para ler o texto e abrir o registro na Câmara.</p>';
    return h;
  }

  function abaBairros() {
    var todas = D.indicacoes.filter(function (i) { return !i.retirada; });
    var c = contarPor(todas, 'bairro');
    var em = emendasPorBairro();
    var feats = D.bairros.features.map(function (f) { return f.properties; }).sort(function (a, b) { return (c[b.id] || 0) - (c[a.id] || 0) || a.nome.localeCompare(b.nome); });
    var max = c[feats[0].id] || 1;
    var h = '<h2>Os 27 bairros oficiais</h2><p class="nota">Bairros oficiais do IBGE (Censo 2022). Os nomes populares citados nas indicações, como Abolição I a V, Santa Júlia e Vingt Rosado, ficam dentro deles: clique num bairro para ver.</p>';
    h += '<ul class="lista">' + feats.map(function (p) {
      var n = c[p.id] || 0;
      return '<li><button class="item" data-bairro="' + p.id + '"><span class="nome">' + esc(p.nome) + '<span class="sub">' + (p.localidades && p.localidades.length ? esc(p.localidades.slice(0, 4).join(', ')) + (p.localidades.length > 4 ? '…' : '') : 'sem indicações em 2026') + (em[p.id] ? ' · emenda ' + brl(em[p.id]) : '') + '</span><span class="barra"><i style="width:' + (100 * n / max) + '%;background:var(--verde-500)"></i></span></span><span class="val">' + fmt(n) + '</span></button></li>';
    }).join('') + '</ul>';
    return h;
  }


  function detalheBairro(id) {
    var p = BAIRRO[id]; if (!p) return abaBairros();
    var lista = D.indicacoes.filter(function (i) { return i.bairro === id; });
    var ativas = lista.filter(function (i) { return !i.retirada; });
    var em = D.emendas.filter(function (e) { return e.bairro === id; });
    var h = '<button class="voltar" data-limpar="1">← Todos os bairros</button><h2>' + esc(p.nome) + '</h2>';
    h += '<p class="nota">' + (id === 'rural' ? 'Área do município fora dos 27 bairros oficiais do IBGE: a zona rural e conjuntos mais novos, como Santa Júlia, Nova Mossoró e Cidade Oeste, que ficam além do limite dos bairros.' : 'Bairro oficial (IBGE).') + (p.regiao ? ' Região na planilha: <a href="#" data-regiao="' + esc(p.regiao) + '">' + esc(REGIAO[p.regiao] ? REGIAO[p.regiao].nome : p.regiao) + '</a>.' : '') + '</p>';
    h += cartoes(lista) + '<div style="margin-top:10px">' + barrasTipo(ativas) + '</div>';
    var retiradas = lista.length - ativas.length, rep = ativas.filter(function (i) { return i.repete; }).length;
    if (retiradas || rep) h += '<p class="nota">' + (retiradas ? retiradas + (retiradas === 1 ? ' foi retirada' : ' foram retiradas') + ' pelo autor. ' : '') + (rep ? rep + (rep === 1 ? ' repete' : ' repetem') + ' um pedido anterior.' : '') + '</p>';
    h += galeria(FOTOS.filter(function (f) { return f._bairro === id; }), 'Fotos no bairro');
    if (em.length) h += '<h3>Emendas impositivas</h3>' + em.map(function (e) { return '<div class="info"><b>' + esc(e.titulo) + '</b><br>' + brl(e.valor) + ' · ' + esc(e.numero) + ' · ' + esc(e.situacao) + '</div>'; }).join('');
    var locs = D.localidades.filter(function (l) { return l.bairro === id; }).sort(function (a, b) { return b.n - a.n; });
    if (locs.length) h += '<h3>Localidades citadas nas indicações</h3><ul class="lista">' + locs.map(function (l) {
      return '<li><button class="item" data-loc="' + esc(l.nome) + '"><span class="nome">' + esc(l.nome) + '<span class="sub">' + esc(REGIAO[l.regiao] ? REGIAO[l.regiao].nome : '') + '</span></span><span class="val">' + l.n + '</span></button></li>';
    }).join('') + '</ul>';
    h += '<h3>' + fmt(lista.length) + ' indicações</h3>' + (lista.length ? listaInd(lista) : '<p class="nota">Nenhuma indicação com endereço neste bairro em 2026.</p>');
    return h;
  }

  function detalheLocalidade(nome) {
    var l = LOCAL[nome]; if (!l) return abaBairros();
    var lista = D.indicacoes.filter(function (i) { return i.localidade === nome; });
    var h = '<button class="voltar" data-bairro-voltar="' + esc(l.bairro || '') + '">← ' + esc(BAIRRO[l.bairro] ? BAIRRO[l.bairro].nome : 'Bairros') + '</button><h2>' + esc(nome) + '</h2>';
    h += '<p class="nota">Nome usado nas indicações. Fica no bairro oficial <b>' + esc(BAIRRO[l.bairro] ? BAIRRO[l.bairro].nome : '—') + '</b>' + (l.regiao ? ', região ' + esc(REGIAO[l.regiao] ? REGIAO[l.regiao].nome : l.regiao) : '') + '.</p>';
    h += cartoes(lista) + '<div style="margin-top:10px">' + barrasTipo(lista.filter(function (i) { return !i.retirada; })) + '</div>';
    h += galeria(FOTOS.filter(function (f) { return f._loc === nome; }), 'Fotos');
    h += '<h3>' + fmt(lista.length) + ' indicações</h3>' + listaInd(lista);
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
    h += cartoes(lista) + '<div style="margin-top:10px">' + barrasTipo(lista.filter(function (i) { return !i.retirada; })) + '</div>';
    if (lista.some(function (i) { return i.retirada; })) h += '<p class="nota">' + lista.filter(function (i) { return i.retirada; }).length + ' indicações retiradas pelo autor em 04/12/2026.</p>';
    h += galeria(FOTOS.filter(function (f) { return f._regiao === id; }), 'Fotos na região');
    if (em.length) h += '<h3>Emendas impositivas</h3>' + em.map(function (e) { return '<div class="info"><b>' + esc(e.titulo) + '</b><br>' + brl(e.valor) + ' · ' + esc(e.local) + '</div>'; }).join('');
    var locs = D.localidades.filter(function (l) { return l.regiao === id; }).sort(function (a, b) { return b.n - a.n; });
    h += '<h3>Localidades</h3><ul class="lista">' + locs.map(function (l) { return '<li><button class="item" data-loc="' + esc(l.nome) + '"><span class="nome">' + esc(l.nome) + '</span><span class="val">' + l.n + '</span></button></li>'; }).join('') + '</ul>';
    h += '<h3>' + fmt(lista.length) + ' indicações</h3>' + listaInd(lista, 60);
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
    var C = D.cidade, h = '<h2>O que vale para a cidade toda</h2><p class="nota">Leis, emendas, homenagens e requerimentos não têm endereço. Clique num tema para abrir.</p>';
    var total = D.emendas.reduce(function (a, e) { return a + e.valor; }, 0);
    h += '<div class="cards"><div class="card l"><b>' + brl(total).replace(',00', '') + '</b><span>em 4 emendas para 2027</span></div><div class="card v"><b>' + C.leis_aprovadas.length + '</b><span>leis aprovadas em 2026</span></div><div class="card"><b>' + C.projetos.length + '</b><span>projetos de lei em 2026</span></div></div>';
    h += galeria(FOTOS.filter(function (f) { return !f._bairro; }), 'Fotos do mandato pela cidade');
    h += '<h3>Emendas impositivas (orçamento de 2027)</h3><ul class="lista">' + D.emendas.map(function (e) {
      return '<li class="ind"><div class="cab"><span class="dot" style="background:var(--laranja-500)"></span><b>' + esc(e.numero) + '</b><span>' + esc(e.tema) + '</span></div><div class="txt">' + miniFoto(FOTOS.filter(function (f) { return f._em === e.cod; })) + '<b>' + brl(e.valor) + '</b> · ' + esc(e.titulo) + '</div><div class="rod">' + badgeSit(e.situacao) + '<span class="mut">' + esc(e.local) + '</span>' + (e.lat != null ? '<button class="loc" data-emenda="' + e.cod + '">ver no mapa</button>' : '') + '<a href="' + SAPL(e.cod) + '" target="_blank" rel="noopener">Câmara ↗</a></div></li>';
    }).join('') + '</ul>';
    h += '<h3>Leis aprovadas em 2026</h3><p class="nota">Projetos apresentados em 2025 que viraram lei, ou foram aprovados e enviados para sanção, em 2026.</p><ul class="lista">' + C.leis_aprovadas.map(itemProp).join('') + '</ul>';
    var temas = {}; C.projetos.forEach(function (p) { (temas[p.tema] = temas[p.tema] || []).push(p); });
    h += '<h3>Projetos de lei de 2026, por tema</h3>';
    Object.keys(temas).sort(function (a, b) { return temas[b].length - temas[a].length; }).forEach(function (t) {
      h += '<details' + (t === 'Inclusão e autismo' ? ' open' : '') + '><summary><b>' + esc(t) + '</b> <span class="mut">(' + temas[t].length + ')</span></summary><ul class="lista">' + temas[t].map(itemProp).join('') + '</ul></details>';
    });
    h += '<details><summary><b>Projetos de resolução</b> <span class="mut">(' + C.resolucoes.length + ')</span></summary><ul class="lista">' + C.resolucoes.map(itemProp).join('') + '</ul></details>';
    h += '<h3>Pedidos sem bairro</h3><ul class="lista">' + C.indicacoes_sem_bairro.map(function (i) {
      return '<li class="ind"><div class="cab"><span class="dot" style="background:' + TIPOS.outros.cor + '"></span><b>IND ' + i.num + '</b><span>' + esc(i.data) + '</span></div><div class="txt">' + esc(titulo(i.texto)) + '</div><div class="rod">' + statusBadge(i) + '<a href="' + SAPL(i.cod) + '" target="_blank" rel="noopener">Câmara ↗</a></div></li>';
    }).join('') + '</ul>';
    var grupos = {}; C.homenagens.forEach(function (p) { (grupos[p.tema] = grupos[p.tema] || []).push(p); });
    h += '<h3>Homenagens</h3>';
    Object.keys(grupos).forEach(function (g) { h += '<details><summary><b>' + esc(g) + '</b> <span class="mut">(' + grupos[g].length + ')</span></summary><ul class="lista">' + grupos[g].map(itemProp).join('') + '</ul></details>'; });
    var rq = {}; C.requerimentos.forEach(function (p) { (rq[p.tema] = rq[p.tema] || []).push(p); });
    h += '<h3>Requerimentos</h3>';
    Object.keys(rq).forEach(function (g) { h += '<details><summary><b>' + esc(g) + '</b> <span class="mut">(' + rq[g].length + ')</span></summary><ul class="lista">' + rq[g].map(itemProp).join('') + '</ul></details>'; });
    return h;
  }


  function abaSobre() {
    var h = '<h2>Como ler este mapa</h2>';
    h += '<p>O mapa mostra o trabalho do vereador Petras Vinícius de Sousa na Câmara Municipal de Mossoró em 2026: <b>' + fmt(D.resumo.total) + ' proposições</b>, das quais ' + fmt(D.resumo.indicacoes) + ' são indicações.</p>';
    h += '<h3>O que é cada coisa</h3><p class="nota"><b>Indicação</b> é um pedido formal do vereador à Prefeitura, como calçar uma rua ou limpar um terreno. A Prefeitura não é obrigada a atender, e este mapa não mostra se o pedido foi atendido.</p>' +
      '<p class="nota"><b>Emenda impositiva</b> é dinheiro do orçamento municipal que o vereador direciona para uma obra ou programa. A de 2026 vale para o orçamento de 2027 e ainda depende da votação final do orçamento.</p>' +
      '<p class="nota"><b>Retiradas</b>: ' + D.resumo.retiradas + ' indicações foram retiradas pelo próprio autor em 04/12/2026 (memorando nº 80/2026). Ficam escondidas, mas dá para mostrá-las na aba Explorar.</p>' +
      '<p class="nota"><b>Repetidas</b>: ' + D.resumo.repetidas + ' indicações pedem a mesma coisa, na mesma rua, que um pedido anterior do vereador. Em geral é cobrança de um pedido ainda não atendido.</p>';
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
    painel.querySelectorAll('[data-tipo]').forEach(function (el) { el.onclick = function () { var k = el.dataset.tipo; estado.tipos[k] = !estado.tipos[k]; if (!ORDEM_TIPOS.some(function (t) { return estado.tipos[t]; })) estado.tipos[k] = true; atualizar(); }; });
    var tr = $('#t-ret'); if (tr) tr.onchange = function () { estado.retiradas = tr.checked; atualizar(); };
    var tp = $('#t-rep'); if (tp) tp.onchange = function () { estado.repetidas = tp.checked; atualizar(); };
    var te = $('#t-em'); if (te) te.onchange = function () { estado.emendas = te.checked; atualizar(); };
    var tf = $('#t-fotos'); if (tf) tf.onchange = function () { estado.fotos = tf.checked; atualizar(); };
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
        estado.emendas = true; estado.aba = 'explorar'; marcarAba(); atualizar();
        mapa.flyTo([e.lat, e.lon], 16, { duration: .6 });
        setTimeout(function () { camadaEmendas.eachLayer(function (m) { var ll = m.getLatLng(); if (Math.abs(ll.lat - e.lat) < 1e-6 && Math.abs(ll.lng - e.lon) < 1e-6) m.openPopup(); }); }, 700);
      };
    });
    painel.querySelectorAll('[data-aba-ir]').forEach(function (el) { el.onclick = function () { irAba(el.dataset.abaIr); }; });
  }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); var a = arguments; t = setTimeout(function () { fn.apply(null, a); }, ms); }; }
  function irAba(aba) { estado.aba = aba; estado.sel = null; marcarAba(); atualizar(); painel.scrollTop = 0; abrirPainel(); }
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
