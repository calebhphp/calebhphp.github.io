/* Sala de exposição: o visitante anda pelo ambiente e toca nos objetos para ver a história de cada um. */
(function () {
  'use strict';

  var ITENS = [
    {
      nome: 'Estetoscópio',
      quando: '1816, França',
      quem: 'René Laennec',
      texto: 'Para ouvir o coração de uma paciente sem encostar o ouvido no peito, Laennec enrolou folhas de papel num tubo. Funcionou tão bem que ele construiu um tubo de madeira: o primeiro estetoscópio.',
      pos: [-3.4, -4.6]
    },
    {
      nome: 'Microscópio',
      quando: 'Década de 1670, Holanda',
      quem: 'Antonie van Leeuwenhoek',
      texto: 'Comerciante de tecidos, ele polia as próprias lentes e foi o primeiro a descrever seres vivos pequenos demais para o olho nu, que chamou de "animálculos". Hoje sabemos que eram bactérias e outros micróbios.',
      pos: [3.4, -4.6]
    },
    {
      nome: 'Termômetro clínico',
      quando: '1867, Inglaterra',
      quem: 'Thomas Clifford Allbutt',
      texto: 'Os termômetros da época eram longos e levavam cerca de 20 minutos para medir a febre. Allbutt criou um modelo de bolso, com uns 15 centímetros, que dava a leitura em cerca de 5 minutos.',
      pos: [-3.4, -1.4]
    },
    {
      nome: 'Raio X',
      quando: '1895, Alemanha',
      quem: 'Wilhelm Röntgen',
      texto: 'Estudando tubos de vácuo, Röntgen percebeu uma radiação que atravessava papel e pele. Uma das primeiras imagens mostra os ossos da mão da esposa dele, com o anel. A descoberta lhe deu o primeiro Nobel de Física, em 1901.',
      pos: [3.4, -1.4]
    },
    {
      nome: 'Vacina',
      quando: '1796, Inglaterra',
      quem: 'Edward Jenner',
      texto: 'Jenner notou que quem pegava a varíola bovina, uma doença leve, não pegava a varíola humana. Ele usou esse material para proteger um menino. A palavra vacina vem do latim vacca, vaca.',
      pos: [-3.4, 1.8]
    },
    {
      nome: 'Penicilina',
      quando: '1928, Inglaterra',
      quem: 'Alexander Fleming',
      texto: 'Ao voltar de férias, Fleming viu que um fungo tinha contaminado uma placa com bactérias, e em volta dele as bactérias tinham sumido. Desse fungo, o Penicillium, veio o primeiro antibiótico usado em larga escala.',
      pos: [3.4, 1.8]
    }
  ];

  var CHAVE = 'mv-demo-vr-explorar:v1';
  var LIMITE = {xMin: -6.2, xMax: 6.2, zMin: -7.2, zMax: 5.6};
  var ALTURA_TOPO = 1.0;

  function $(id) { return document.getElementById(id); }
  function criar(tag, attrs, pai) {
    var el = document.createElement(tag);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (pai) pai.appendChild(el);
    return el;
  }
  function limitar(v) {
    v.x = Math.min(LIMITE.xMax, Math.max(LIMITE.xMin, v.x));
    v.z = Math.min(LIMITE.zMax, Math.max(LIMITE.zMin, v.z));
    return v;
  }

  AFRAME.registerComponent('limite-sala', {
    tick: function () { limitar(this.el.object3D.position); }
  });

  AFRAME.registerComponent('olhar-camera', {
    init: function () { this.alvo = new THREE.Vector3(); },
    tick: function () {
      var cam = this.el.sceneEl.camera;
      if (!cam) return;
      cam.getWorldPosition(this.alvo);
      this.alvo.y = this.el.object3D.getWorldPosition(new THREE.Vector3()).y;
      this.el.object3D.lookAt(this.alvo);
    }
  });

  /* Chapa de raio X desenhada em canvas: ossos de uma mão, sem imagem externa. */
  AFRAME.registerComponent('chapa-raio-x', {
    init: function () {
      var c = document.createElement('canvas');
      c.width = 256; c.height = 320;
      var g = c.getContext('2d');
      var fundo = g.createRadialGradient(128, 170, 20, 128, 170, 200);
      fundo.addColorStop(0, '#2c4a6e'); fundo.addColorStop(1, '#0a1424');
      g.fillStyle = fundo; g.fillRect(0, 0, 256, 320);
      g.fillStyle = 'rgba(190, 220, 255, 0.18)';
      g.beginPath(); g.ellipse(128, 215, 70, 95, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#e8f2ff'; g.lineCap = 'round';
      function osso(x1, y1, x2, y2, w) { g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
      osso(110, 318, 112, 268, 16); osso(146, 318, 144, 268, 14);
      [[92, 230], [112, 226], [132, 226], [152, 230], [102, 248], [122, 246], [142, 248]].forEach(function (p) {
        g.fillStyle = '#e8f2ff'; g.beginPath(); g.arc(p[0], p[1], 8, 0, Math.PI * 2); g.fill();
      });
      var dedos = [[84, 220, -0.42, 3, 26], [100, 214, -0.12, 3, 30], [122, 210, 0, 3, 32], [144, 212, 0.12, 3, 30], [164, 220, 0.3, 3, 24]];
      dedos.forEach(function (d, i) {
        var x = d[0], y = d[1], ang = d[2];
        var comp = i === 0 ? [34, 22, 18] : [40, d[4], d[4] * 0.7, d[4] * 0.55];
        comp.forEach(function (l, k) {
          var nx = x + Math.sin(ang) * l, ny = y - Math.cos(ang) * l;
          osso(x, y, nx, ny, k === 0 ? 8 : 6.5);
          x = nx + Math.sin(ang) * 4; y = ny - Math.cos(ang) * 4;
        });
        if (i === 3) { g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.beginPath(); g.ellipse(149, 160, 9, 4, 0.1, 0, Math.PI * 2); g.stroke(); g.strokeStyle = '#e8f2ff'; }
      });
      var tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.malha = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.625), new THREE.MeshBasicMaterial({map: tex}));
      this.el.setObject3D('mesh', this.malha);
    }
  });

  /* Modelos simples de cada objeto, feitos só com formas básicas. */
  var MODELOS = [
    function estetoscopio(p) {
      criar('a-torus', {radius: 0.17, 'radius-tubular': 0.014, arc: 230, rotation: '0 0 -25', position: '0 0.3 0', 'segments-tubular': 48, color: '#2b2f38', material: 'roughness: 0.35'}, p);
      criar('a-cylinder', {radius: 0.012, height: 0.22, position: '0 0.12 0', color: '#2b2f38'}, p);
      criar('a-cylinder', {radius: 0.06, height: 0.03, position: '0 0.02 0.02', color: '#c9d1dc', material: 'metalness: 0.8; roughness: 0.25'}, p);
      criar('a-sphere', {radius: 0.02, position: '-0.155 0.42 0', color: '#c9d1dc', material: 'metalness: 0.8; roughness: 0.25'}, p);
      criar('a-sphere', {radius: 0.02, position: '0.17 0.36 0', color: '#c9d1dc', material: 'metalness: 0.8; roughness: 0.25'}, p);
    },
    function microscopio(p) {
      var metal = 'metalness: 0.6; roughness: 0.35';
      criar('a-box', {width: 0.24, height: 0.04, depth: 0.2, position: '0 0.02 0', color: '#20324f', material: 'roughness: 0.3; metalness: 0.5'}, p);
      criar('a-box', {width: 0.05, height: 0.36, depth: 0.06, position: '0 0.2 -0.07', color: '#20324f', material: 'roughness: 0.3; metalness: 0.5'}, p);
      criar('a-box', {width: 0.16, height: 0.02, depth: 0.14, position: '0 0.15 0.02', color: '#11182a'}, p);
      criar('a-cylinder', {radius: 0.035, height: 0.26, rotation: '-25 0 0', position: '0 0.34 0', color: '#d8dee8', material: metal}, p);
      criar('a-cylinder', {radius: 0.02, height: 0.06, position: '0 0.21 0.03', color: '#9aa6b8', material: metal}, p);
      criar('a-cylinder', {radius: 0.025, height: 0.05, rotation: '-25 0 0', position: '0 0.47 -0.06', color: '#11182a'}, p);
    },
    function termometro(p) {
      var g = criar('a-entity', {rotation: '0 0 62', position: '0 0.12 0'}, p);
      criar('a-cylinder', {radius: 0.018, height: 0.4, color: '#dff1ff', material: 'opacity: 0.45; transparent: true; roughness: 0.05'}, g);
      criar('a-cylinder', {radius: 0.007, height: 0.24, position: '0 -0.06 0', color: '#e63946', material: 'emissive: #e63946; emissiveIntensity: 0.4'}, g);
      criar('a-sphere', {radius: 0.026, position: '0 -0.2 0', color: '#e63946', material: 'emissive: #e63946; emissiveIntensity: 0.4'}, g);
      criar('a-box', {width: 0.3, height: 0.02, depth: 0.12, position: '0 0.01 0', color: '#20324f'}, p);
    },
    function raioX(p) {
      criar('a-box', {width: 0.58, height: 0.7, depth: 0.05, position: '0 0.38 0', color: '#cfd6e2', material: 'roughness: 0.25; metalness: 0.7'}, p);
      criar('a-entity', {position: '0 0.38 0.06', brilho: 'cor: #7fb0ff; tamanho: 1.1; forca: 0.3'}, p);
      criar('a-entity', {'chapa-raio-x': '', position: '0 0.38 0.027'}, p);
      criar('a-box', {width: 0.08, height: 0.06, depth: 0.12, position: '0 0.03 0', color: '#20324f'}, p);
    },
    function vacina(p) {
      var s = criar('a-entity', {rotation: '0 0 75', position: '0.02 0.1 0'}, p);
      criar('a-cylinder', {radius: 0.03, height: 0.22, color: '#eef6ff', material: 'opacity: 0.5; transparent: true; roughness: 0.05'}, s);
      criar('a-cylinder', {radius: 0.024, height: 0.12, position: '0 -0.03 0', color: '#4c8dff', material: 'opacity: 0.8; transparent: true'}, s);
      criar('a-cylinder', {radius: 0.008, height: 0.14, position: '0 0.17 0', color: '#9aa6b8', material: 'metalness: 0.8; roughness: 0.25'}, s);
      criar('a-cylinder', {radius: 0.045, height: 0.01, position: '0 0.24 0', color: '#9aa6b8', material: 'metalness: 0.8; roughness: 0.25'}, s);
      criar('a-cylinder', {radius: 0.002, height: 0.1, position: '0 -0.16 0', color: '#d8dee8', material: 'metalness: 0.9; roughness: 0.2'}, s);
      criar('a-cylinder', {radius: 0.035, height: 0.09, position: '-0.16 0.045 0.04', color: '#eef6ff', material: 'opacity: 0.6; transparent: true'}, p);
      criar('a-cylinder', {radius: 0.037, height: 0.025, position: '-0.16 0.1 0.04', color: '#e63946'}, p);
    },
    function penicilina(p) {
      criar('a-cylinder', {radius: 0.2, height: 0.035, position: '0 0.02 0', 'segments-radial': 48, color: '#eef6ff', material: 'opacity: 0.35; transparent: true; roughness: 0.05'}, p);
      criar('a-cylinder', {radius: 0.185, height: 0.012, position: '0 0.012 0', color: '#e9d48a'}, p);
      criar('a-cylinder', {radius: 0.09, height: 0.014, position: '0.03 0.014 -0.02', color: '#f6ecc4'}, p);
      [[0.03, -0.02, 0.045], [0.06, 0.0, 0.025], [0.0, -0.04, 0.02]].forEach(function (c) {
        criar('a-sphere', {radius: c[2], scale: '1 0.35 1', position: c[0] + ' 0.022 ' + c[1], color: '#4f8a52'}, p);
      });
      [[-0.12, 0.08], [-0.1, -0.1], [0.13, 0.1], [-0.15, 0.0], [0.1, -0.13], [0.0, 0.14]].forEach(function (c) {
        criar('a-sphere', {radius: 0.012, scale: '1 0.4 1', position: c[0] + ' 0.02 ' + c[1], color: '#c9a34a'}, p);
      });
    }
  ];

  AFRAME.registerComponent('sala-exposicao', {
    init: function () {
      var self = this;
      this.camera = $('camera');
      this.rig = $('rig');
      this.cartao3d = $('cartao-3d');
      this.vistos = VR.ler(CHAVE, []);
      if (!Array.isArray(this.vistos)) this.vistos = [];
      this.atual = -1;
      this.voo = null;
      this.pedestais = [];

      VR.configurarXR(this.el);
      this.montar();
      this.atualizarContador();
      this.ligarChao();

      $('info-fechar').addEventListener('click', function () { self.fechar(); });
      $('info-proximo').addEventListener('click', function () { self.irPara(self.proximoNaoVisto()); });
      $('fim-fechar').addEventListener('click', function () { $('fim').hidden = true; });
      $('fim-zerar').addEventListener('click', function () {
        VR.apagar(CHAVE);
        location.reload();
      });
      this.cartao3d.addEventListener('click', function () { self.fechar(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') self.fechar(); });
      this.el.addEventListener('exit-vr', function () { self.fechar(); });
    },

    montar: function () {
      var self = this;
      var raiz = $('itens');
      var lista = $('lista-itens');
      ITENS.forEach(function (it, i) {
        var base = criar('a-entity', {position: it.pos[0] + ' 0 ' + it.pos[1]}, raiz);
        criar('a-cylinder', {radius: 0.42, height: ALTURA_TOPO, position: '0 ' + ALTURA_TOPO / 2 + ' 0', 'segments-radial': 48, color: '#eef1f6', material: 'roughness: 0.35; metalness: 0.05'}, base);
        criar('a-cylinder', {radius: 0.5, height: 0.06, position: '0 0.03 0', 'segments-radial': 48, color: '#3b3a3f', material: 'roughness: 0.4; metalness: 0.4'}, base);
        criar('a-cylinder', {radius: 0.4, height: 0.012, position: '0 ' + (ALTURA_TOPO + 0.004) + ' 0', 'segments-radial': 48, color: '#1c2333', material: 'roughness: 0.15; metalness: 0.6'}, base);
        var halo = criar('a-entity', {position: '0 ' + (ALTURA_TOPO + 0.12) + ' 0', brilho: 'cor: #4c8dff; tamanho: 1.7; forca: 0.28'}, base);
        var anel = criar('a-torus', {
          radius: 0.42, 'radius-tubular': 0.018, rotation: '90 0 0', position: '0 ' + ALTURA_TOPO + ' 0',
          'segments-tubular': 48, color: '#4c8dff', material: 'emissive: #4c8dff; emissiveIntensity: 0.6'
        }, base);
        var giro = criar('a-entity', {position: '0 ' + (ALTURA_TOPO + 0.02) + ' 0'}, base);
        var modelo = criar('a-entity', {scale: '1.5 1.5 1.5'}, giro);
        MODELOS[i](modelo);

        var placa = criar('a-entity', {position: '0 0.62 0.43', rotation: '-12 0 0'}, base);
        criar('a-box', {width: 0.56, height: 0.2, depth: 0.02, color: '#13233f'}, placa);
        criar('a-entity', {
          position: '0 0 0.012',
          painel: {titulo: it.nome, texto: it.quando, largura: 0.54, altura: 0.18, tamanho: 0.032, fundo: '#13233f', opacidade: 1, corTitulo: '#ffffff', cor: '#a9b6cc', raio: 0.01}
        }, placa);

        var dica = criar('a-entity', {
          position: '0 ' + (ALTURA_TOPO + 1.05) + ' 0', visible: false, 'olhar-camera': '',
          painel: {titulo: 'Toque para ver', largura: 0.62, altura: 0.14, tamanho: 0.045, fundo: '#e63946', opacidade: 0.95, corTitulo: '#ffffff', raio: 0.07}
        }, base);

        var area = criar('a-box', {
          'class': 'clickable', width: 0.9, height: 1.9, depth: 0.9, position: '0 0.95 0',
          material: 'opacity: 0; transparent: true; depthWrite: false'
        }, base);
        area.addEventListener('click', function () { self.abrir(i); });
        area.addEventListener('mouseenter', function () {
          dica.setAttribute('visible', true);
          anel.setAttribute('material', 'emissiveIntensity', 1.4);
          halo.setAttribute('brilho', 'forca', 0.55);
          modelo.object3D.scale.set(1.68, 1.68, 1.68);
          document.body.classList.add('apontando');
        });
        area.addEventListener('mouseleave', function () {
          dica.setAttribute('visible', false);
          anel.setAttribute('material', 'emissiveIntensity', 0.6);
          halo.setAttribute('brilho', 'forca', 0.28);
          modelo.object3D.scale.set(1.5, 1.5, 1.5);
          document.body.classList.remove('apontando');
        });

        self.pedestais.push({base: base, anel: anel, giro: giro, halo: halo});
        if (self.vistos.indexOf(i) >= 0) self.marcarVisto(i);

        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<span class="marca" aria-hidden="true"></span>';
        b.appendChild(document.createTextNode(it.nome));
        b.addEventListener('click', function () { self.irPara(i); });
        li.appendChild(b);
        lista.appendChild(li);
      });
      this.marcarLista();
    },

    marcarVisto: function (i) {
      var p = this.pedestais[i];
      p.anel.setAttribute('color', '#3ecf8e');
      p.anel.setAttribute('material', 'emissive', '#3ecf8e');
      p.halo.setAttribute('brilho', 'cor', '#3ecf8e');
    },

    marcarLista: function () {
      var self = this;
      document.querySelectorAll('#lista-itens button').forEach(function (b, i) {
        b.setAttribute('aria-current', i === self.atual ? 'true' : 'false');
        b.classList.toggle('visto', self.vistos.indexOf(i) >= 0);
      });
    },

    atualizarContador: function () {
      $('contador').textContent = this.vistos.length + ' de ' + ITENS.length;
      $('barra-progresso').style.width = (100 * this.vistos.length / ITENS.length) + '%';
    },

    proximoNaoVisto: function () {
      for (var k = 1; k <= ITENS.length; k++) {
        var j = (this.atual + k) % ITENS.length;
        if (this.vistos.indexOf(j) < 0) return j;
      }
      return (this.atual + 1) % ITENS.length;
    },

    abrir: function (i) {
      var it = ITENS[i];
      var novo = this.vistos.indexOf(i) < 0;
      this.atual = i;
      if (novo) {
        this.vistos.push(i);
        VR.gravar(CHAVE, this.vistos);
        this.marcarVisto(i);
        this.atualizarContador();
      }
      this.marcarLista();
      VR.prepararSom();
      VR.bip(novo ? 660 : 520, 0.12, 'sine', 0.06);

      /* O objeto sobe e gira enquanto a explicação está aberta. */
      this.pedestais.forEach(function (p, k) {
        p.giro.removeAttribute('animation__gira');
        p.giro.removeAttribute('animation__sobe');
        p.giro.object3D.rotation.y = 0;
        p.giro.object3D.position.y = ALTURA_TOPO + 0.02;
        if (k === i) {
          p.giro.setAttribute('animation__sobe', {property: 'position', to: '0 ' + (ALTURA_TOPO + 0.18) + ' 0', dur: 500, easing: 'easeOutCubic'});
          p.giro.setAttribute('animation__gira', {property: 'rotation', from: '0 0 0', to: '0 360 0', dur: 9000, loop: true, easing: 'linear'});
        }
      });

      var titulo = it.nome;
      var meta = it.quando + ' · ' + it.quem;
      if (VR.emVR(this.el)) {
        this.cartao3d.setAttribute('painel', {titulo: titulo, texto: meta + '\n\n' + it.texto + '\n\n(mire aqui para fechar)'});
        var pos = this.pedestais[i].base.object3D.position;
        this.cartao3d.object3D.position.set(pos.x * 0.72, 1.75, pos.z + 0.2);
        var cam = new THREE.Vector3();
        this.el.camera.getWorldPosition(cam);
        this.cartao3d.object3D.lookAt(cam);
        this.cartao3d.setAttribute('visible', true);
        this.cartao3d.classList.add('clickable');
      } else {
        $('info-titulo').textContent = titulo;
        $('info-meta').textContent = meta;
        $('info-texto').textContent = it.texto;
        $('info-proximo').hidden = this.vistos.length >= ITENS.length;
        $('info').hidden = false;
      }
      if (novo && this.vistos.length === ITENS.length) {
        var self = this;
        setTimeout(function () {
          if (VR.emVR(self.el)) return;
          $('fim').hidden = false;
          VR.bip(880, 0.25, 'triangle', 0.06);
        }, 1400);
      }
    },

    fechar: function () {
      $('info').hidden = true;
      this.cartao3d.setAttribute('visible', false);
      this.cartao3d.classList.remove('clickable');
      this.atual = -1;
      this.marcarLista();
      this.pedestais.forEach(function (p) {
        p.giro.removeAttribute('animation__gira');
        p.giro.removeAttribute('animation__sobe');
        p.giro.setAttribute('animation__desce', {property: 'position', to: '0 ' + (ALTURA_TOPO + 0.02) + ' 0', dur: 400, easing: 'easeOutCubic'});
      });
    },

    /* Clique no chão: anda até o ponto. Arrastar para olhar não conta como clique. */
    ligarChao: function () {
      var self = this;
      var chao = $('chao');
      var marcador = $('marcador');
      var inicio = null;
      var arrastou = false;
      window.addEventListener('pointerdown', function (e) { inicio = {x: e.clientX, y: e.clientY}; arrastou = false; }, true);
      window.addEventListener('pointermove', function (e) {
        if (inicio && Math.abs(e.clientX - inicio.x) + Math.abs(e.clientY - inicio.y) > 8) arrastou = true;
      }, true);
      chao.addEventListener('mouseenter', function () { marcador.setAttribute('visible', true); });
      chao.addEventListener('mouseleave', function () { marcador.setAttribute('visible', false); });
      chao.addEventListener('raycaster-intersected-cleared', function () { marcador.setAttribute('visible', false); });
      this.marcador = marcador;
      chao.addEventListener('click', function (e) {
        if (arrastou && !VR.emVR(self.el)) return;
        var d = e.detail && e.detail.intersection;
        /* No mouse e no toque, recalcula: depois de andar, a interseção guardada pode ser da posição antiga. */
        if (!VR.emVR(self.el)) {
          var r = self.el.components.raycaster;
          r.checkIntersections();
          d = r.getIntersection(chao) || d;
        }
        if (!d) return;
        self.andarAte(d.point.x, d.point.z);
      });
    },

    andarAte: function (x, z) {
      var alvo = limitar(new THREE.Vector3(x, 0, z));
      /* Não para dentro de um pedestal. */
      this.pedestais.forEach(function (p) {
        var b = p.base.object3D.position;
        var dx = alvo.x - b.x, dz = alvo.z - b.z;
        var dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 0.9) {
          var k = dist > 0.001 ? 0.9 / dist : 0;
          alvo.x = b.x + (k ? dx * k : 0.9);
          alvo.z = b.z + (k ? dz * k : 0);
        }
      });
      if (VR.emVR(this.el)) {
        var local = this.camera.object3D.position;
        this.rig.object3D.position.set(alvo.x - local.x, 0, alvo.z - local.z);
        return;
      }
      this.voo = {t: 0, dur: 650, de: this.camera.object3D.position.clone(), para: new THREE.Vector3(alvo.x, 1.6, alvo.z)};
    },

    /* Pela lista: vai até a frente do objeto, olha para ele e abre a explicação. */
    irPara: function (i) {
      var it = ITENS[i];
      var lado = it.pos[0] < 0 ? 1 : -1;
      var destino = new THREE.Vector3(it.pos[0] + lado * 0.5, 1.6, it.pos[1] + 1.8);
      var lc = this.camera.components['look-controls'];
      var dx = it.pos[0] - destino.x, dz = it.pos[1] - destino.z;
      var yaw = Math.atan2(-dx, -dz);
      var pitch = Math.atan2(ALTURA_TOPO + 0.35 - 1.6, Math.sqrt(dx * dx + dz * dz));
      var yaw0 = lc ? lc.yawObject.rotation.y : 0;
      var dif = yaw - yaw0;
      while (dif > Math.PI) dif -= Math.PI * 2;
      while (dif < -Math.PI) dif += Math.PI * 2;

      if (VR.emVR(this.el)) {
        var local = this.camera.object3D.position;
        this.rig.object3D.position.set(destino.x - local.x, 0, destino.z - local.z);
      } else {
        this.rig.object3D.position.set(0, 0, 0);
        this.voo = {
          t: 0, dur: 800, de: this.camera.object3D.position.clone(), para: destino,
          yaw0: yaw0, yaw1: yaw0 + dif,
          pitch0: lc ? lc.pitchObject.rotation.x : 0, pitch1: pitch
        };
      }
      this.abrir(i);
    },

    tick: function (t, dt) {
      if (this.marcador && this.marcador.getAttribute('visible')) {
        var r = this.el.components.raycaster;
        var hit = r && r.getIntersection($('chao'));
        if (hit) this.marcador.object3D.position.set(hit.point.x, 0.02, hit.point.z);
      }
      if (!this.voo || !dt) return;
      var v = this.voo;
      v.t += Math.min(dt, 100);
      var k = Math.min(1, v.t / v.dur);
      var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.camera.object3D.position.lerpVectors(v.de, v.para, e);
      var lc = this.camera.components['look-controls'];
      if (lc && v.yaw1 !== undefined) {
        lc.yawObject.rotation.y = v.yaw0 + (v.yaw1 - v.yaw0) * e;
        lc.pitchObject.rotation.x = v.pitch0 + (v.pitch1 - v.pitch0) * e;
      }
      if (k >= 1) this.voo = null;
    }
  });
})();
