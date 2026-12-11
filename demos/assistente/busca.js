/* Busca da demonstração. Roda inteira no navegador, sem IA e sem servidor.
   1. Quebra a pergunta em termos (sem acento, sem palavras vazias, com radical simples).
   2. Dá nota a cada página com BM25.
   3. Nas melhores páginas, dá nota a cada frase e escolhe as melhores.
   4. A resposta é feita só com essas frases, copiadas do documento.
   Se a pergunta fica pouco coberta pelos documentos, a busca recusa. */
(function (root) {
  'use strict';

  var VAZIAS = lista(
    'a o as os um uma uns umas de do da dos das em no na nos nas por para pra pro com sem sob sobre ate entre ' +
    'e ou mas que se como quando onde qual quais quem quanto quanta quantos quantas porque ' +
    'eu me meu minha meus minhas seu sua seus suas nosso nossa ele ela eles elas isso isto esse essa este esta ' +
    'aquele aquela ao aos pelo pela pelos pelas la ja nao sim so tambem muito mais menos ' +
    'ser era foi sao estao estar ter tem tenho temos ha vai vou vao ir fazer faco faz feito feita ' +
    'posso pode podem podemos preciso precisa precisam devo deve devem quero queria gostaria saber dizer diga ' +
    'existe existem algum alguma alguns algumas tipo coisa hora horas horario horarios dia dias ' +
    'fica ficam ficar acontece acontecem vez partir cada todo toda todos todas durante antes depois ' +
    'dr dra oi ola obrigado obrigada favor mim voce voces tempo fala falar falam palestra palestrante levar trazer leve congresso evento vertice'
  );

  /* Palavras diferentes que pedem a mesma coisa. O valor já é o radical final. */
  var IGUAIS = {
    abrir: 'abre', abrem: 'abre', aberto: 'abre', aberta: 'abre',
    comeca: 'comec', comecam: 'comec', comecar: 'comec', inicia: 'comec', iniciam: 'comec', inicio: 'comec',
    fecham: 'fecha', fechar: 'fecha',
    termina: 'termi', terminam: 'termi', terminar: 'termi', acaba: 'termi', acabam: 'termi', acabar: 'termi',
    encerra: 'termi', encerram: 'termi',
    montar: 'monta', montagem: 'monta', monto: 'monta',
    desmontar: 'desmo', desmontagem: 'desmo',
    caminhao: 'veicu', carro: 'veicu', van: 'veicu',
    tomada: 'energ', eletricidade: 'energ', eletrica: 'energ', luz: 'energ',
    comida: 'alime', comer: 'alime', lanche: 'alime', refeicao: 'alime',
    almocar: 'almoc', almoco: 'almoc',
    pegar: 'retir', pego: 'retir', buscar: 'retir', retiro: 'retir',
    perdi: 'perdi', perder: 'perdi', esqueci: 'perdi',
    recebo: 'receb', ganha: 'receb', ganho: 'receb',
    pedir: 'pedir', peco: 'pedir', pedido: 'pedir', pedida: 'pedir', pedidas: 'pedir', pedidos: 'pedir', solicitar: 'pedir',
    valor: 'preco', custa: 'preco', custo: 'preco', pagar: 'preco', precos: 'preco',
    tamanho: 'largu', medida: 'largu', medidas: 'largu', dimensao: 'largu',
    sai: 'dispo', sair: 'dispo', saem: 'dispo',
    caes: 'cao', cachorro: 'cao', pet: 'cao',
    barulho: 'som', volume: 'som', musica: 'som',
    cadeirante: 'cadei',
    banheiro: 'banhe', sanitario: 'banhe',
    medico: 'medic', ambulatorio: 'medic', enfermaria: 'medic',
    poster: 'poste', posteres: 'poste', banner: 'poste',
    quinta: 'quint', sexta: 'sexta', sabado: 'sabad',
    internet: 'inter', wifi: 'wifi', rede: 'rede',
    mochila: 'mala', bolsa: 'mala', malas: 'mala'
  };

  function lista(texto) {
    var mapa = {};
    texto.split(' ').forEach(function (p) { mapa[p] = true; });
    return mapa;
  }

  function semAcento(texto) {
    return String(texto).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  /* Deixa horários e dias do congresso em um formato só, na pergunta e nos documentos. */
  function preparar(texto) {
    var t = semAcento(texto);
    t = t.replace(/wi[\s-]?fi/g, 'wifi');
    t = t.replace(/coffee[\s-]?breaks?/g, 'coffee break cafe');
    t = t.replace(/\b(\d{1,2})\s?(?:hs?|horas?)\s?(\d{2})?\b/g, function (_, h, m) { return ' ' + Number(h) + 'h' + (m || '00') + ' '; });
    t = t.replace(/\b(\d{1,2}):(\d{2})\b/g, function (_, h, m) { return ' ' + Number(h) + 'h' + m + ' '; });
    t = t.replace(/\bquinta\b/g, 'quinta dia 1').replace(/\bsexta\b/g, 'sexta dia 2').replace(/\bsabado\b/g, 'sabado dia 3');
    t = t.replace(/\b(?:tres dias|todos os dias)\b/g, ' dia1 dia2 dia3 ');
    t = t.replace(/\bdias (\d) e (\d)\b/g, ' dia$1 dia$2 ');
    t = t.replace(/\bdia (\d)\b/g, ' dia$1 ');
    t = t.replace(/\bprimeiro dia\b/g, ' dia1 ').replace(/\bsegundo dia\b/g, ' dia2 ').replace(/\b(?:terceiro|ultimo) dia\b/g, ' dia3 ');
    return t;
  }

  function radical(p) {
    if (/\d/.test(p)) return p;
    if (IGUAIS[p]) return IGUAIS[p];
    if (p.length > 4) {
      if (/(oes|aes)$/.test(p)) p = p.slice(0, -3) + 'ao';
      else if (/ais$/.test(p)) p = p.slice(0, -2) + 'l';
      else if (/s$/.test(p)) p = p.slice(0, -1);
      if (IGUAIS[p]) return IGUAIS[p];
    }
    return p.length > 5 ? p.slice(0, 5) : p;
  }

  function termos(texto) {
    var saida = [];
    preparar(texto).split(/[^a-z0-9]+/).forEach(function (p) {
      if (!p || VAZIAS[p]) return;
      if (p.length < 2 && !/\d/.test(p)) return;
      saida.push(radical(p));
    });
    return saida;
  }

  function conjunto(itens) {
    var mapa = {};
    itens.forEach(function (i) { mapa[i] = (mapa[i] || 0) + 1; });
    return mapa;
  }

  /* Monta o índice: uma entrada por página, com as frases numeradas. */
  function criarIndice(base) {
    var paginas = [];
    base.documentos.forEach(function (doc) {
      doc.paginas.forEach(function (pag, i) {
        var frases = [];
        pag.blocos.forEach(function (bloco) {
          bloco.f.forEach(function (texto) {
            frases.push({ texto: texto, termos: conjunto(termos(texto)) });
          });
        });
        var titulo = conjunto(termos(doc.titulo + ' ' + pag.titulo));
        var tudo = termos(doc.titulo + ' ' + pag.titulo + ' ' + frases.map(function (f) { return f.texto; }).join(' '));
        paginas.push({ doc: doc.id, docTitulo: doc.titulo, pagina: i + 1, pagTitulo: pag.titulo, frases: frases, titulo: titulo, tf: conjunto(tudo), tamanho: tudo.length });
      });
    });
    var df = {};
    var soma = 0;
    paginas.forEach(function (p) {
      soma += p.tamanho;
      Object.keys(p.tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
    });
    var n = paginas.length;
    return {
      paginas: paginas,
      n: n,
      media: soma / n,
      df: df,
      idf: function (t) { var d = df[t] || 0; return Math.log(1 + (n - d + 0.5) / (d + 0.5)); }
    };
  }

  var K1 = 1.4, B = 0.6;
  var PESO_TITULO = 0.4;   // termo que só aparece no título da página conta menos na frase
  var COBERTURA_MIN = 0.6;  // parte da pergunta que a melhor frase precisa cobrir
  var CORTE_FRASE = 0.85;  // outras frases entram se chegam a 80% da melhor
  var MAX_FRASES = 3;

  function notaPagina(ind, pag, consulta) {
    var nota = 0;
    consulta.forEach(function (t) {
      var f = pag.tf[t];
      if (!f) return;
      nota += ind.idf(t) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * pag.tamanho / ind.media));
    });
    return nota;
  }

  function responder(ind, pergunta) {
    var consulta = Object.keys(conjunto(termos(pergunta)));
    var vazio = { recusa: true, partes: [], fontes: [], consulta: consulta, cobertura: 0 };
    if (!consulta.length) return vazio;

    var ordem = ind.paginas.map(function (p) { return { pag: p, nota: notaPagina(ind, p, consulta) }; })
      .filter(function (x) { return x.nota > 0; })
      .sort(function (a, b) { return b.nota - a.nota; })
      .slice(0, 3);
    if (!ordem.length) return vazio;

    var total = 0;
    consulta.forEach(function (t) { total += ind.idf(t); });

    var candidatas = [];
    ordem.forEach(function (x, posicao) {
      x.pag.frases.forEach(function (frase, i) {
        var direto = 0, nota = 0;
        consulta.forEach(function (t) {
          if (frase.termos[t]) { direto += ind.idf(t); nota += ind.idf(t); }
          else if (x.pag.titulo[t]) nota += ind.idf(t) * PESO_TITULO;
        });
        if (!direto) return;
        candidatas.push({ pag: x.pag, frase: i, texto: frase.texto, nota: nota + 0.05 * x.nota / ordem[0].nota, cobre: nota / total, posicao: posicao });
      });
    });
    candidatas.sort(function (a, b) { return b.nota - a.nota || a.posicao - b.posicao || a.frase - b.frase; });
    if (!candidatas.length || candidatas[0].cobre < COBERTURA_MIN) {
      vazio.cobertura = candidatas.length ? candidatas[0].cobre : 0;
      return vazio;
    }

    var escolhidas = candidatas.filter(function (c) { return c.nota >= candidatas[0].nota * CORTE_FRASE; }).slice(0, MAX_FRASES);
    return {
      recusa: false,
      consulta: consulta,
      cobertura: candidatas[0].cobre,
      partes: escolhidas.map(function (c, i) { return { texto: c.texto, fonte: i }; }),
      fontes: escolhidas.map(function (c) {
        return { doc: c.pag.doc, documento: c.pag.docTitulo, pagina: c.pag.pagina, frase: c.frase, trecho: c.texto };
      })
    };
  }

  var api = { termos: termos, criarIndice: criarIndice, responder: responder };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Busca = api;
})(typeof window !== 'undefined' ? window : this);
