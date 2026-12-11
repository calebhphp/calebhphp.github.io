/* Tela da demonstração: conversa, fontes, citações e leitor de documentos.
   A busca está em busca.js e os documentos em dados.js. Nada sai do navegador. */
(function () {
  'use strict';

  var CHAVE = 'assistente.demo.v1';
  var SUGESTOES = [
    'Que horas abre o credenciamento?',
    'Quando posso montar o meu estande?',
    'Onde é o simpósio da Lumivia?',
    'Como recebo o certificado?',
    'Qual é a senha do Wi-Fi?'
  ];
  var RECUSA = 'Não encontrei isso nos documentos do congresso. Aqui eu só respondo com o que está escrito nos 3 documentos. Tente perguntar sobre programação, estandes, credenciamento, certificados ou serviços do evento.';

  var BASE = window.BASE;
  var indice = window.Busca.criarIndice(BASE);
  var docs = {};
  BASE.documentos.forEach(function (d) { docs[d.id] = d; });

  var $ = function (id) { return document.getElementById(id); };
  var lista = $('lista'), campo = $('pergunta'), botao = $('perguntar'), anuncio = $('anuncio');
  var leitor = $('leitor'), folha = $('leitor-folha');

  var conversa = ler();
  var ocupado = false;
  var rodada = 0; // muda quando a conversa é apagada, para parar a escrita em andamento
  var semAnimacao = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ler() {
    try {
      var dados = JSON.parse(localStorage.getItem(CHAVE) || '[]');
      return Array.isArray(dados) ? dados : [];
    } catch (e) { return []; }
  }
  function gravar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(conversa)); } catch (e) { /* navegador sem armazenamento */ }
  }

  function el(tag, classe, texto) {
    var no = document.createElement(tag);
    if (classe) no.className = classe;
    if (texto != null) no.textContent = texto;
    return no;
  }
  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function descer() { lista.scrollTop = lista.scrollHeight; }

  /* ---------- Conversa ---------- */

  function vazio() {
    var caixa = el('div', 'vazio');
    caixa.appendChild(el('p', null, 'Faça uma pergunta sobre o congresso ou escolha uma das sugestões abaixo.'));
    caixa.appendChild(el('p', null, 'As fontes aparecem primeiro. Depois a resposta é escrita, com um número em cada frase. Toque no número para abrir o documento na página certa.'));
    return caixa;
  }

  function botaoCitacao(fonte, n) {
    var b = el('button', 'cita', '[' + n + ']');
    b.type = 'button';
    b.dataset.doc = fonte.doc;
    b.dataset.pagina = fonte.pagina;
    b.dataset.frase = fonte.frase;
    b.setAttribute('aria-label', 'Fonte ' + n + ': ' + fonte.documento + ', página ' + fonte.pagina + '. Abrir o documento.');
    return b;
  }

  function blocoFontes(fontes) {
    var det = el('details', 'fontes');
    det.open = true;
    det.appendChild(el('summary', null, 'Fontes (' + fontes.length + ')'));
    var ol = el('ol');
    fontes.forEach(function (f, i) {
      var li = el('li');
      var b = el('button', 'fonte', '[' + (i + 1) + '] ' + f.documento + ', p. ' + f.pagina);
      b.type = 'button';
      b.dataset.doc = f.doc;
      b.dataset.pagina = f.pagina;
      b.dataset.frase = f.frase;
      b.setAttribute('aria-label', 'Abrir ' + f.documento + ', página ' + f.pagina + ', no trecho citado');
      li.appendChild(b);
      var trecho = el('p', 'trecho');
      trecho.appendChild(el('mark', null, f.trecho));
      li.appendChild(trecho);
      ol.appendChild(li);
    });
    det.appendChild(ol);
    return det;
  }

  function parteCompleta(balao, parte, fontes) {
    balao.appendChild(el('span', 'frase', parte.texto));
    balao.appendChild(document.createTextNode(' '));
    balao.appendChild(botaoCitacao(fontes[parte.fonte], parte.fonte + 1));
    balao.appendChild(document.createTextNode(' '));
  }

  function textoFalado(m) {
    if (m.recusa) return RECUSA;
    return m.partes.map(function (p) { return p.texto + ' Fonte ' + (p.fonte + 1) + '.'; }).join(' ');
  }

  /* Desenha uma mensagem já pronta (usada ao recarregar a página). */
  function desenhar(m) {
    if (m.tipo === 'u') {
      var u = el('div', 'msg usuario');
      u.appendChild(el('div', 'balao', m.texto));
      lista.appendChild(u);
      return u;
    }
    var a = el('div', 'msg bot');
    a.dataset.estado = 'pronta';
    a.dataset.recusa = m.recusa ? 'sim' : 'nao';
    var balao = el('div', 'balao');
    if (m.recusa) balao.textContent = RECUSA;
    else m.partes.forEach(function (p) { parteCompleta(balao, p, m.fontes); });
    a.appendChild(balao);
    if (!m.recusa) {
      a.appendChild(el('p', 'selo', 'Resposta montada com frases dos documentos, sem IA.'));
      a.appendChild(blocoFontes(m.fontes));
    }
    lista.appendChild(a);
    return a;
  }

  function redesenhar() {
    lista.textContent = '';
    if (!conversa.length) lista.appendChild(vazio());
    else conversa.forEach(desenhar);
    descer();
  }

  /* Mostra a resposta por etapas: procurando, fontes, texto palavra por palavra. */
  async function escrever(m) {
    var minha = rodada;
    var a = el('div', 'msg bot');
    a.dataset.estado = 'procurando';
    a.dataset.recusa = m.recusa ? 'sim' : 'nao';
    var balao = el('div', 'balao');
    balao.appendChild(el('span', 'pensando', 'Procurando nos documentos…'));
    a.appendChild(balao);
    lista.appendChild(a);
    descer();

    await espera(semAnimacao ? 0 : 450);
    if (minha !== rodada) return;

    if (m.recusa) {
      balao.textContent = RECUSA;
    } else {
      a.appendChild(el('p', 'selo', 'Resposta montada com frases dos documentos, sem IA.'));
      a.appendChild(blocoFontes(m.fontes));
      a.dataset.estado = 'escrevendo';
      descer();
      await espera(semAnimacao ? 0 : 500);
      if (minha !== rodada) return;
      balao.textContent = '';
      for (var i = 0; i < m.partes.length; i++) {
        var parte = m.partes[i];
        var frase = el('span', 'frase');
        balao.appendChild(frase);
        if (semAnimacao) frase.textContent = parte.texto;
        else {
          var palavras = parte.texto.split(' ');
          for (var j = 0; j < palavras.length; j++) {
            frase.textContent += (j ? ' ' : '') + palavras[j];
            descer();
            await espera(26);
            if (minha !== rodada) return;
          }
        }
        balao.appendChild(document.createTextNode(' '));
        balao.appendChild(botaoCitacao(m.fontes[parte.fonte], parte.fonte + 1));
        balao.appendChild(document.createTextNode(' '));
      }
    }
    a.dataset.estado = 'pronta';
    anuncio.textContent = textoFalado(m);
    descer();
  }

  async function enviar(texto) {
    var pergunta = String(texto || '').trim();
    if (!pergunta || ocupado) return;
    ocupado = true;
    botao.disabled = true;
    campo.value = '';
    if (!conversa.length) lista.textContent = '';

    var resultado = window.Busca.responder(indice, pergunta);
    var u = { tipo: 'u', texto: pergunta };
    var a = { tipo: 'a', recusa: resultado.recusa, partes: resultado.partes, fontes: resultado.fontes };
    conversa.push(u, a);
    gravar();

    desenhar(u);
    await escrever(a);
    ocupado = false;
    botao.disabled = false;
  }

  /* ---------- Leitor de documentos ---------- */

  var aberto = { doc: null, pagina: 1, frase: null };

  function mostrarPagina() {
    var doc = docs[aberto.doc];
    var pag = doc.paginas[aberto.pagina - 1];
    $('leitor-titulo').textContent = doc.titulo;
    $('leitor-pagina').textContent = 'Página ' + aberto.pagina + ' de ' + doc.paginas.length;
    $('leitor-anterior').disabled = aberto.pagina <= 1;
    $('leitor-proxima').disabled = aberto.pagina >= doc.paginas.length;
    $('leitor-aviso').hidden = aberto.frase == null;
    leitor.dataset.doc = doc.id;
    leitor.dataset.pagina = aberto.pagina;

    folha.textContent = '';
    folha.appendChild(el('p', 'folha-doc', BASE.evento + ' · ' + doc.titulo));
    folha.appendChild(el('h3', null, pag.titulo));
    var n = 0, alvo = null;
    pag.blocos.forEach(function (bloco) {
      if (bloco.t) folha.appendChild(el('h4', null, bloco.t));
      var caixa = el(bloco.lista ? 'ul' : 'p');
      bloco.f.forEach(function (texto) {
        var citada = n === aberto.frase;
        var no = el(citada ? 'mark' : 'span', null, texto);
        no.dataset.frase = n;
        if (citada) alvo = no;
        if (bloco.lista) { var li = el('li'); li.appendChild(no); caixa.appendChild(li); }
        else { caixa.appendChild(no); caixa.appendChild(document.createTextNode(' ')); }
        n++;
      });
      folha.appendChild(caixa);
    });
    folha.appendChild(el('p', 'folha-pe', 'Página ' + aberto.pagina));
    folha.scrollTop = 0;
    if (alvo) alvo.scrollIntoView({ block: 'center' });
  }

  function abrirLeitor(doc, pagina, frase) {
    aberto = { doc: doc, pagina: pagina, frase: frase };
    mostrarPagina();
    if (!leitor.open) leitor.showModal();
    if (aberto.frase != null) {
      var alvo = folha.querySelector('mark');
      if (alvo) alvo.scrollIntoView({ block: 'center' });
    }
  }

  function mudarPagina(passo) {
    aberto.pagina += passo;
    aberto.frase = null;
    mostrarPagina();
  }

  /* ---------- Ligações ---------- */

  SUGESTOES.forEach(function (texto) {
    var li = el('li');
    var b = el('button', null, texto);
    b.type = 'button';
    b.addEventListener('click', function () { enviar(texto); campo.focus(); });
    li.appendChild(b);
    $('sugestoes').appendChild(li);
  });

  BASE.documentos.forEach(function (d) {
    var li = el('li');
    var b = el('button', 'doc');
    b.type = 'button';
    b.dataset.doc = d.id;
    b.appendChild(el('strong', null, d.titulo));
    b.appendChild(el('span', null, d.resumo));
    b.appendChild(el('span', 'doc-pag', d.paginas.length + ' páginas'));
    b.addEventListener('click', function () { abrirLeitor(d.id, 1, null); });
    li.appendChild(b);
    $('docs').appendChild(li);
  });

  $('envio').addEventListener('submit', function (evento) {
    evento.preventDefault();
    enviar(campo.value);
    campo.focus();
  });

  lista.addEventListener('click', function (evento) {
    var b = evento.target.closest('.cita, .fonte');
    if (b) abrirLeitor(b.dataset.doc, Number(b.dataset.pagina), Number(b.dataset.frase));
  });

  $('leitor-fechar').addEventListener('click', function () { leitor.close(); });
  $('leitor-anterior').addEventListener('click', function () { mudarPagina(-1); });
  $('leitor-proxima').addEventListener('click', function () { mudarPagina(1); });
  leitor.addEventListener('click', function (evento) { if (evento.target === leitor) leitor.close(); });

  $('recomecar').addEventListener('click', function () {
    rodada++;
    conversa = [];
    try { localStorage.removeItem(CHAVE); } catch (e) { /* navegador sem armazenamento */ }
    ocupado = false;
    botao.disabled = false;
    campo.value = '';
    anuncio.textContent = 'Conversa apagada.';
    redesenhar();
    campo.focus();
  });

  redesenhar();
})();
