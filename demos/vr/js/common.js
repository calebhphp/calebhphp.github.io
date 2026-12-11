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
      this.material = new THREE.MeshBasicMaterial({map: this.textura, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, toneMapped: false});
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

  /* ---------- Gráficos: céu, reflexos, sombras e texturas, tudo gerado no navegador ---------- */
  function sorteio(semente) {
    var s = semente;
    return function () {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  }

  function novoCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function texturaDe(canvas, repetir) {
    var t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repetir) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repetir.x, repetir.y);
    }
    return t;
  }

  /* Cores do céu de cada cena, do topo ao chão. O horizonte bate com a cor da névoa. */
  var CEUS = {
    noite: {cores: ['#03060f', '#0a1230', '#231a4a', '#0b1426', '#0b1426'], estrelas: 900, visivel: true,
      luzes: [['#ff5566', 5, 0, 2, -12, 10, 3], ['#4c8dff', 5, 12, 4, 6, 3, 8], ['#ffffff', 3, 0, 14, 0, 6, 6]]},
    pavilhao: {cores: ['#090d18', '#111a2e', '#1a2236', '#1a2236', '#232c40'], estrelas: 0, visivel: true,
      luzes: [['#ffffff', 9, 0, 12, -4, 10, 6], ['#ffe2c4', 5, -10, 8, 6, 5, 5], ['#cfe0ff', 4, 12, 6, -8, 4, 6]]},
    sala: {cores: ['#fff6e6', '#f1e9da', '#d9cdb8', '#a8987f', '#8a7a66'], estrelas: 0, visivel: false,
      luzes: [['#fff2dc', 10, -4, 12, -3, 2, 8], ['#fff2dc', 10, 4, 12, -3, 2, 8]]},
    estudio: {cores: ['#050a18', '#0c1836', '#1b2f5c', '#0d1830', '#0a1226'], estrelas: 0, visivel: true,
      luzes: [['#ffffff', 12, 5, 9, 8, 5, 5], ['#8fb6ff', 6, -10, 4, -2, 4, 8], ['#ff8a95', 4, 0, -6, -4, 8, 8]]}
  };

  function canvasCeu(cfg, estrelas) {
    var c = novoCanvas(estrelas ? 2048 : 16, estrelas ? 1024 : 256);
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, c.height);
    var paradas = [0, 0.28, 0.46, 0.5, 1];
    cfg.cores.forEach(function (cor, i) { grad.addColorStop(paradas[i], cor); });
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    if (estrelas) {
      var r = sorteio(7);
      for (var i = 0; i < estrelas; i++) {
        var y = r() * c.height * 0.46;
        var tam = r() < 0.08 ? 2.2 : (0.6 + r() * 0.9);
        g.globalAlpha = (0.35 + r() * 0.65) * (1 - y / (c.height * 0.5));
        g.fillStyle = r() < 0.2 ? '#bcd4ff' : (r() < 0.1 ? '#ffd9c9' : '#ffffff');
        g.beginPath();
        g.arc(r() * c.width, y, tam, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    return c;
  }

  var texBrilho = null;
  function texturaBrilho() {
    if (texBrilho) return texBrilho;
    var c = novoCanvas(128, 128);
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    texBrilho = texturaDe(c);
    return texBrilho;
  }

  /* Desenhos das superfícies. Cada um devolve o canvas de cor e, se houver, o das linhas que brilham. */
  var DESENHOS = {
    grade: function () {
      var c = novoCanvas(256, 256);
      var g = c.getContext('2d');
      g.fillStyle = '#101d3a';
      g.fillRect(0, 0, 256, 256);
      var l = novoCanvas(256, 256);
      var gl = l.getContext('2d');
      gl.fillStyle = '#000000';
      gl.fillRect(0, 0, 256, 256);
      [[14, 'rgba(76,141,255,0.16)'], [5, 'rgba(110,165,255,0.5)'], [1.5, '#cfe0ff']].forEach(function (p) {
        gl.strokeStyle = p[1];
        gl.lineWidth = p[0];
        gl.strokeRect(0, 0, 256, 256);
      });
      g.drawImage(l, 0, 0);
      return {cor: c, luz: l};
    },
    concreto: function () {
      var c = novoCanvas(512, 512);
      var g = c.getContext('2d');
      var r = sorteio(11);
      g.fillStyle = '#4a5368';
      g.fillRect(0, 0, 512, 512);
      for (var i = 0; i < 60; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.02)';
        g.beginPath();
        g.ellipse(r() * 512, r() * 512, 30 + r() * 90, 20 + r() * 60, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
      for (var k = 0; k < 5000; k++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
        g.fillRect(r() * 512, r() * 512, 1.5, 1.5);
      }
      g.strokeStyle = 'rgba(0,0,0,0.28)';
      g.lineWidth = 3;
      g.strokeRect(0, 0, 512, 512);
      return {cor: c};
    },
    madeira: function () {
      var c = novoCanvas(512, 512);
      var g = c.getContext('2d');
      var r = sorteio(23);
      var tons = ['#b58a5c', '#a87d51', '#bd9467', '#9f7448', '#b08357', '#c09a6e'];
      for (var f = 0; f < 8; f++) {
        var y = f * 64;
        var corte = Math.floor(r() * 512);
        [[0, corte], [corte, 512]].forEach(function (t) {
          g.fillStyle = tons[Math.floor(r() * tons.length)];
          g.fillRect(t[0], y, t[1] - t[0], 64);
          for (var v = 0; v < 26; v++) {
            g.strokeStyle = r() < 0.5 ? 'rgba(70,40,15,0.10)' : 'rgba(255,230,190,0.07)';
            g.lineWidth = 0.6 + r() * 1.2;
            var yy = y + r() * 64;
            g.beginPath();
            g.moveTo(t[0], yy);
            g.bezierCurveTo(t[0] + (t[1] - t[0]) * 0.3, yy + (r() - 0.5) * 6, t[0] + (t[1] - t[0]) * 0.7, yy + (r() - 0.5) * 6, t[1], yy);
            g.stroke();
          }
        });
        g.fillStyle = 'rgba(40,22,8,0.45)';
        g.fillRect(0, y, 512, 1.5);
        g.fillRect(corte, y, 1.5, 64);
      }
      return {cor: c};
    },
    carpete: function () {
      var c = novoCanvas(256, 256);
      var g = c.getContext('2d');
      var r = sorteio(31);
      g.fillStyle = '#8a2d3a';
      g.fillRect(0, 0, 256, 256);
      for (var k = 0; k < 9000; k++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.10)';
        g.fillRect(r() * 256, r() * 256, 1.2, 1.2);
      }
      return {cor: c};
    },
    /* Parede: mais escura junto ao teto e ao rodapé, como numa sala de verdade. */
    parede: function () {
      var c = novoCanvas(8, 256);
      var g = c.getContext('2d');
      var grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#b9b3a6');
      grad.addColorStop(0.12, '#ebe6dc');
      grad.addColorStop(0.75, '#e6e0d5');
      grad.addColorStop(1, '#a89f8f');
      g.fillStyle = grad;
      g.fillRect(0, 0, 8, 256);
      return {cor: c};
    }
  };

  /* Chão ou parede com textura desenhada: plano ou círculo. */
  AFRAME.registerComponent('superficie', {
    schema: {
      forma: {default: 'plano'},
      largura: {default: 1},
      altura: {default: 1},
      raio: {default: 1},
      tipo: {default: 'concreto'},
      repetir: {type: 'vec2', default: {x: 1, y: 1}},
      rugosidade: {default: 0.8},
      metal: {default: 0},
      brilho: {default: 1}
    },
    init: function () {
      var d = this.data;
      var des = DESENHOS[d.tipo]();
      var mat = new THREE.MeshStandardMaterial({map: texturaDe(des.cor, d.repetir), roughness: d.rugosidade, metalness: d.metal});
      if (des.luz) {
        mat.emissive = new THREE.Color('#ffffff');
        mat.emissiveMap = texturaDe(des.luz, d.repetir);
        mat.emissiveIntensity = d.brilho;
      }
      var geo = d.forma === 'circulo' ? new THREE.CircleGeometry(d.raio, 64) : new THREE.PlaneGeometry(d.largura, d.altura);
      this.el.setObject3D('mesh', new THREE.Mesh(geo, mat));
    }
  });

  /* Halo de luz que sempre olha para a câmera (lâmpadas, alvos, anéis). */
  AFRAME.registerComponent('brilho', {
    schema: {cor: {type: 'color', default: '#ffffff'}, tamanho: {default: 1}, forca: {default: 0.6}, frente: {default: false}},
    init: function () {
      var mat = new THREE.SpriteMaterial({
        map: texturaBrilho(), color: this.data.cor, opacity: this.data.forca, transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false, depthTest: !this.data.frente, toneMapped: false, fog: false
      });
      var s = new THREE.Sprite(mat);
      s.raycast = function () {};
      this.el.setObject3D('brilho', s);
    },
    update: function () {
      var s = this.el.getObject3D('brilho');
      s.material.color.set(this.data.cor);
      s.material.opacity = this.data.forca;
      s.scale.set(this.data.tamanho, this.data.tamanho, 1);
    },
    remove: function () {
      var s = this.el.getObject3D('brilho');
      if (s) s.material.dispose();
      this.el.removeObject3D('brilho');
    }
  });

  /* Modelo 3D (arquivo .glb) ajustado para o tamanho pedido, apoiado no chão ou centrado. */
  AFRAME.registerComponent('modelo', {
    schema: {src: {type: 'string'}, tamanho: {default: 1}, apoio: {default: 'base'}},
    init: function () {
      var el = this.el;
      var d = this.data;
      el.addEventListener('model-loaded', function () {
        var m = el.getObject3D('mesh');
        var pai = m.parent;
        pai.remove(m);
        m.updateMatrixWorld(true);
        var caixa = new THREE.Box3().setFromObject(m);
        var tam = caixa.getSize(new THREE.Vector3());
        var centro = caixa.getCenter(new THREE.Vector3());
        var k = d.tamanho / Math.max(tam.x, tam.y, tam.z);
        m.scale.multiplyScalar(k);
        m.position.set(-centro.x * k, d.apoio === 'base' ? -caixa.min.y * k : -centro.y * k, -centro.z * k);
        pai.add(m);
        el.emit('modelo-pronto', null, false);
        el.emit('object3dset', {type: 'mesh'});
      });
      el.setAttribute('gltf-model', 'url(' + d.src + ')');
    }
  });

  /* Na cena: tom de cor, céu, reflexos nos materiais, poeira no ar e sombras. */
  AFRAME.registerComponent('visual', {
    schema: {
      ceu: {default: 'noite'},
      reflexo: {default: 1},
      exposicao: {default: 1},
      particulas: {default: 0},
      corParticulas: {type: 'color', default: '#9fc0ff'},
      centro: {type: 'vec3', default: {x: 0, y: 2, z: 0}},
      alcance: {type: 'vec3', default: {x: 12, y: 4, z: 12}}
    },

    init: function () {
      var self = this;
      this.sujo = true;
      this.ultimaMarca = 0;
      this.el.addEventListener('object3dset', function () { self.sujo = true; });
      if (this.el.renderer) this.montar();
      else this.el.addEventListener('render-target-loaded', function () { self.montar(); });
    },

    montar: function () {
      var d = this.data;
      var cfg = CEUS[d.ceu];
      var renderer = this.el.renderer;
      var cena = this.el.object3D;
      renderer.toneMapping = THREE.NeutralToneMapping || THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = d.exposicao;

      /* Reflexos: um ambiente pequeno, só com o céu e algumas luzes, vira mapa de reflexo. */
      var amb = new THREE.Scene();
      var descartar = [];
      function malha(geo, mat) {
        var m = new THREE.Mesh(geo, mat);
        descartar.push(geo, mat);
        amb.add(m);
        return m;
      }
      var texAmb = texturaDe(canvasCeu(cfg, 0));
      descartar.push(texAmb);
      malha(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({map: texAmb, side: THREE.BackSide}));
      cfg.luzes.forEach(function (l) {
        var m = malha(new THREE.BoxGeometry(l[5], 0.5, l[6]), new THREE.MeshBasicMaterial({color: new THREE.Color(l[0]).multiplyScalar(l[1])}));
        m.position.set(l[2], l[3], l[4]);
        m.lookAt(0, 0, 0);
        m.rotateX(Math.PI / 2);
      });
      var pmrem = new THREE.PMREMGenerator(renderer);
      cena.environment = pmrem.fromScene(amb, 0.03).texture;
      cena.environmentIntensity = d.reflexo;
      pmrem.dispose();
      descartar.forEach(function (o) { o.dispose(); });

      if (cfg.visivel) {
        var ceu = new THREE.Mesh(
          new THREE.SphereGeometry(120, 48, 24),
          new THREE.MeshBasicMaterial({map: texturaDe(canvasCeu(cfg, cfg.estrelas)), side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false})
        );
        ceu.renderOrder = -1;
        cena.add(ceu);
      }

      if (d.particulas > 0) {
        var r = sorteio(5);
        var pos = new Float32Array(d.particulas * 3);
        for (var i = 0; i < d.particulas; i++) {
          pos[i * 3] = (r() * 2 - 1) * d.alcance.x;
          pos[i * 3 + 1] = (r() * 2 - 1) * d.alcance.y;
          pos[i * 3 + 2] = (r() * 2 - 1) * d.alcance.z;
        }
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        this.poeira = new THREE.Points(geo, new THREE.PointsMaterial({
          map: texturaBrilho(), color: d.corParticulas, size: 0.07, transparent: true, opacity: 0.55,
          blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
        }));
        this.poeira.position.set(d.centro.x, d.centro.y, d.centro.z);
        this.poeira.raycast = function () {};
        cena.add(this.poeira);
      }
    },

    /* Só o que é sólido projeta e recebe sombra. Vidro, áreas de clique e painéis de texto ficam de fora. */
    marcarSombras: function () {
      var renderer = this.el.renderer;
      if (!renderer) return;
      renderer.shadowMap.enabled = !porSoftware;
      this.el.object3D.traverse(function (o) {
        if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
        var m = o.material;
        if (m.isMeshBasicMaterial && m.toneMapped) {
          m.toneMapped = false;
          m.needsUpdate = true;
        }
        var solido = !!m.isMeshStandardMaterial && !m.transparent;
        var fora = o.el && o.el.closest && o.el.closest('.sem-sombra');
        o.castShadow = solido && !fora;
        o.receiveShadow = solido;
        /* Material criado antes de as sombras ligarem precisa ser recompilado uma vez. */
        if (solido && !porSoftware && !m.userData.comSombra) {
          m.userData.comSombra = true;
          m.needsUpdate = true;
        }
      });
    },

    tick: function (t, dt) {
      if (this.sujo && t - this.ultimaMarca > 200) {
        this.sujo = false;
        this.ultimaMarca = t;
        this.marcarSombras();
      }
      if (this.poeira && dt) {
        this.poeira.rotation.y += Math.min(dt, 100) * 0.00003;
        this.poeira.position.y = this.data.centro.y + Math.sin(t * 0.0002) * 0.25;
      }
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
