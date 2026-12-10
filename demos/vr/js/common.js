/* Utilidades compartilhadas das demos VR (precisa do A-Frame carregado antes). */
(function () {
  'use strict';

  var VR = window.VR = {};

  /* ---------- Sem WebGL: mostra aviso em vez de tela vazia ---------- */
  var renderizador = '';
  var temWebGL = (function () {
    try {
      var c = document.createElement('canvas');
      var gl = window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'));
      if (!gl) return false;
      renderizador = String(gl.getParameter(gl.RENDERER) || '');
      if (/^WebKit/i.test(renderizador)) {
        var info = gl.getExtension('WEBGL_debug_renderer_info');
        if (info) renderizador = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) || '');
      }
      return true;
    } catch (e) {
      return false;
    }
  })();
  /* Renderização por software (sem placa de vídeo): desliga o antisserrilhado, que pesa e gera avisos. */
  var porSoftware = /swiftshader|llvmpipe|software/i.test(renderizador);
  VR.temWebGL = temWebGL;
  if (!temWebGL) {
    document.documentElement.classList.add('sem-webgl');
    /* Não inicia a cena: sem WebGL ela só geraria erros. */
    if (window.AFRAME) {
      [AFRAME.AScene, AFRAME.AEntity].forEach(function (Classe) {
        if (!Classe) return;
        Classe.prototype.connectedCallback = function () {};
        Classe.prototype.doConnectedCallback = function () {};
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    /* ---------- Barra de demonstração ---------- */
    document.querySelectorAll('[data-recomecar]').forEach(function (b) {
      b.addEventListener('click', function () { location.reload(); });
    });

    if (porSoftware) {
      document.querySelectorAll('a-scene').forEach(function (cena) {
        cena.setAttribute('renderer', 'antialias: false');
      });
    }

    if (!temWebGL) {
      var aviso = document.createElement('div');
      aviso.className = 'overlay aviso-webgl';
      aviso.innerHTML = '<div class="cartao"><h1>Este navegador não exibe 3D</h1>' +
        '<p>A aceleração gráfica (WebGL) está desligada ou indisponível neste aparelho. ' +
        'Tente abrir no Chrome, Edge ou Firefox atualizados, ou em outro computador ou celular.</p>' +
        '<div class="acoes"><a class="btn" href="./index.html">Voltar ao início</a></div></div>';
      document.body.appendChild(aviso);
    }
  });

  /* ---------- Texto em textura de canvas (sem fontes externas) ---------- */
  function quebrarLinhas(ctx, texto, larguraMax) {
    var saida = [];
    String(texto).split('\n').forEach(function (paragrafo) {
      var palavras = paragrafo.split(' ');
      var linha = '';
      palavras.forEach(function (p) {
        var teste = linha ? linha + ' ' + p : p;
        if (ctx.measureText(teste).width > larguraMax && linha) {
          saida.push(linha);
          linha = p;
        } else {
          linha = teste;
        }
      });
      saida.push(linha);
    });
    return saida;
  }

  function retanguloArredondado(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  var FONTE = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  var PX_POR_METRO = 400;

  /* Painel plano com fundo arredondado, título opcional e texto com quebra de linha. */
  AFRAME.registerComponent('painel', {
    schema: {
      titulo: {default: ''},
      texto: {default: ''},
      largura: {default: 1.6},
      altura: {default: 0.5},
      tamanho: {default: 0.08},
      fundo: {default: '#10213a'},
      opacidade: {default: 0.94},
      cor: {default: '#ffffff'},
      corTitulo: {default: '#ff6b7a'},
      borda: {default: ''},
      raio: {default: 0.05},
      alinhar: {default: 'center'}
    },

    init: function () {
      this.canvas = document.createElement('canvas');
      this.textura = new THREE.CanvasTexture(this.canvas);
      this.textura.colorSpace = THREE.SRGBColorSpace;
      this.textura.anisotropy = 4;
      this.material = new THREE.MeshBasicMaterial({map: this.textura, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide});
      this.malha = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material);
      this.el.setObject3D('mesh', this.malha);
    },

    update: function () {
      var d = this.data;
      var escala = Math.min(PX_POR_METRO, 2048 / Math.max(d.largura, d.altura));
      var w = Math.max(16, Math.round(d.largura * escala));
      var h = Math.max(16, Math.round(d.altura * escala));
      var c = this.canvas;
      c.width = w;
      c.height = h;
      /* Canvas na CPU: o envio para a textura fica simples e evita cópias entre GPU. */
      var ctx = c.getContext('2d', {willReadFrequently: true});
      ctx.clearRect(0, 0, w, h);

      var r = d.raio * escala;
      if (d.opacidade > 0) {
        ctx.globalAlpha = d.opacidade;
        ctx.fillStyle = d.fundo;
        retanguloArredondado(ctx, 0, 0, w, h, r);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (d.borda) {
        var lw = Math.max(2, escala * 0.012);
        ctx.lineWidth = lw;
        ctx.strokeStyle = d.borda;
        retanguloArredondado(ctx, lw / 2, lw / 2, w - lw, h - lw, Math.max(0, r - lw / 2));
        ctx.stroke();
      }

      var margem = escala * Math.max(0.05, d.tamanho * 0.6);
      var tam = d.tamanho * escala;
      var tamTitulo = tam * 1.25;
      var larguraUtil = w - margem * 2;
      ctx.textBaseline = 'middle';
      ctx.textAlign = d.alinhar;

      ctx.font = '700 ' + tamTitulo + 'px ' + FONTE;
      var titulo = String(d.titulo).replace(/\\n/g, '\n');
      var texto = String(d.texto).replace(/\\n/g, '\n');
      var linhasTitulo = titulo ? quebrarLinhas(ctx, titulo, larguraUtil) : [];
      ctx.font = '400 ' + tam + 'px ' + FONTE;
      var linhasTexto = texto ? quebrarLinhas(ctx, texto, larguraUtil) : [];

      var alturaLinhaT = tamTitulo * 1.2;
      var alturaLinha = tam * 1.3;
      var espaco = (linhasTitulo.length && linhasTexto.length) ? tam * 0.45 : 0;
      var total = linhasTitulo.length * alturaLinhaT + espaco + linhasTexto.length * alturaLinha;
      var y = (h - total) / 2;
      var x = d.alinhar === 'left' ? margem : (d.alinhar === 'right' ? w - margem : w / 2);

      ctx.font = '700 ' + tamTitulo + 'px ' + FONTE;
      ctx.fillStyle = d.corTitulo;
      linhasTitulo.forEach(function (l) {
        ctx.fillText(l, x, y + alturaLinhaT / 2);
        y += alturaLinhaT;
      });
      y += espaco;
      ctx.font = '400 ' + tam + 'px ' + FONTE;
      ctx.fillStyle = d.cor;
      linhasTexto.forEach(function (l) {
        ctx.fillText(l, x, y + alturaLinha / 2);
        y += alturaLinha;
      });

      this.textura.needsUpdate = true;
      this.malha.scale.set(d.largura, d.altura, 1);
    },

    remove: function () {
      this.el.removeObject3D('mesh');
      this.malha.geometry.dispose();
      this.material.dispose();
      this.textura.dispose();
    }
  });

  /* Liga o raio do controle só quando um controle de VR conecta. */
  AFRAME.registerComponent('laser-quando-conectar', {
    init: function () {
      var el = this.el;
      el.setAttribute('raycaster', 'enabled', false);
      el.addEventListener('controllerconnected', function () { el.setAttribute('raycaster', 'enabled', true); });
      el.addEventListener('controllerdisconnected', function () { el.setAttribute('raycaster', 'enabled', false); });
    }
  });

  /* ---------- Botão "Entrar em VR" e mira por olhar ---------- */
  VR.configurarXR = function (cena) {
    var botao = document.getElementById('btn-vr');
    var mira = document.getElementById('mira');

    if (botao && navigator.xr && typeof navigator.xr.isSessionSupported === 'function') {
      navigator.xr.isSessionSupported('immersive-vr').then(function (ok) {
        if (ok) botao.hidden = false;
      }).catch(function () { /* sem WebXR: segue no modo tela */ });
      botao.addEventListener('click', function () {
        try {
          var p = cena.enterVR();
          if (p && typeof p.catch === 'function') p.catch(function () { botao.hidden = true; });
        } catch (e) {
          botao.hidden = true;
        }
      });
    }

    cena.addEventListener('enter-vr', function () {
      if (!cena.is('vr-mode')) return;
      document.body.classList.add('em-vr');
      if (mira) {
        mira.setAttribute('visible', true);
        mira.setAttribute('raycaster', 'enabled', true);
      }
    });
    cena.addEventListener('exit-vr', function () {
      document.body.classList.remove('em-vr');
      if (mira) {
        mira.setAttribute('visible', false);
        mira.setAttribute('raycaster', 'enabled', false);
      }
    });
  };

  VR.emVR = function (cena) {
    return !!(cena && cena.is && cena.is('vr-mode'));
  };

  /* ---------- Som curto gerado no navegador (sem arquivos) ---------- */
  var audio = null;
  VR.prepararSom = function () {
    if (audio) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    var ativo = navigator.userActivation ? navigator.userActivation.isActive : true;
    if (!ativo) return;
    try { audio = new Ctx(); } catch (e) { audio = null; }
  };
  VR.bip = function (freq, dur, tipo, volume) {
    if (!audio || audio.state !== 'running') {
      if (audio && audio.state === 'suspended') audio.resume().catch(function () {});
      if (!audio || audio.state !== 'running') return;
    }
    var t = audio.currentTime;
    var o = audio.createOscillator();
    var g = audio.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(volume || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.12));
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + (dur || 0.12) + 0.02);
  };

  /* ---------- localStorage com proteção (modo privado, cota cheia) ---------- */
  VR.ler = function (chave, padrao) {
    try {
      var v = localStorage.getItem(chave);
      return v ? JSON.parse(v) : padrao;
    } catch (e) {
      return padrao;
    }
  };
  VR.gravar = function (chave, valor) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
      return true;
    } catch (e) {
      return false;
    }
  };
  VR.apagar = function (chave) {
    try { localStorage.removeItem(chave); } catch (e) { /* nada a fazer */ }
  };
})();
