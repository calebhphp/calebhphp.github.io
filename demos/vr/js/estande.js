/* Tour 360 do estande: pontos clicáveis que explicam cada ativação. */
(function () {
  'use strict';

  var PONTOS = [
    {
      titulo: 'Tela de boas-vindas',
      texto: 'Tela grande com vídeo da marca, agenda de palestras do estande e o ranking dos jogos ao vivo. Chama a atenção de quem passa no corredor.',
      ponto: [-1.25, 2.5, -7.05],
      vista: [0, -2.4]
    },
    {
      titulo: 'Balcão de atendimento',
      texto: 'Recepção com leitura do QR code do crachá. O visitante só entra na lista de interessados se aceitar o termo de consentimento (LGPD).',
      ponto: [2.2, 1.55, -3.4],
      vista: [1.7, -1.0]
    },
    {
      titulo: 'Totem de pedido',
      texto: 'Tela touch para pedir café ou retirar brinde. O pedido sai com número e o balcão chama na hora: menos fila e mais tempo de conversa com o visitante.',
      ponto: [-2.75, 2.25, -3.5],
      vista: [-2.2, -1.2]
    },
    {
      titulo: 'Cabine de foto',
      texto: 'Foto com a moldura do evento e do patrocinador, entregue por QR code no celular do visitante. A foto vai embora com ele e leva a marca junto.',
      ponto: [-2.3, 2.1, -5.5],
      vista: [0.2, -2.7]
    },
    {
      titulo: 'Jogo da memória',
      texto: 'Partida de 60 segundos com cartas sobre o produto, em tela touch. O ranking na tela atrai fila e faz o visitante ficar mais tempo no estande.',
      ponto: [2.4, 1.45, -6.1],
      vista: [1.0, -4.2]
    },
    {
      titulo: 'Espaço VR',
      texto: 'Área de 2 x 2 metros para o óculos standalone, com a visão do jogador espelhada numa tela para quem está na fila. É onde rodaria o jogo de reflexo desta demonstração.',
      ponto: [0, 1.5, -4.9],
      vista: [-0.7, -2.6]
    }
  ];

  var LIMITE = {xMin: -9, xMax: 9, zMin: -12, zMax: 7};

  function $(id) { return document.getElementById(id); }

  function criar(tag, attrs, pai) {
    var el = document.createElement(tag);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (pai) pai.appendChild(el);
    return el;
  }

  /* Mantém o visitante dentro do pavilhão. */
  AFRAME.registerComponent('limite-area', {
    tick: function () {
      var p = this.el.object3D.position;
      p.x = Math.min(LIMITE.xMax, Math.max(LIMITE.xMin, p.x));
      p.z = Math.min(LIMITE.zMax, Math.max(LIMITE.zMin, p.z));
    }
  });

  /* Gira o elemento para sempre ficar de frente para a câmera. */
  AFRAME.registerComponent('olhar-camera', {
    init: function () { this.alvo = new THREE.Vector3(); },
    tick: function () {
      var cam = this.el.sceneEl.camera;
      if (!cam) return;
      cam.getWorldPosition(this.alvo);
      this.el.object3D.lookAt(this.alvo);
    }
  });

  AFRAME.registerComponent('tour-estande', {
    init: function () {
      var self = this;
      this.atual = -1;
      this.voo = null;
      this.camera = $('camera');
      this.rig = $('rig');
      this.cartao3d = $('cartao-3d');

      /* Tela em pé (celular): começa mais longe para o estande inteiro caber. */
      if (window.innerWidth < window.innerHeight) this.camera.object3D.position.z = 6;

      VR.configurarXR(this.el);
      this.montarTabuleiro();
      this.montarPontos();

      $('info-fechar').addEventListener('click', function () { self.fechar(); });
      $('info-proximo').addEventListener('click', function () {
        self.irPara((self.atual + 1) % PONTOS.length);
      });
      this.cartao3d.addEventListener('click', function () { self.fechar(); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') self.fechar();
      });
      this.el.addEventListener('exit-vr', function () { self.cartao3d.setAttribute('visible', false); self.cartao3d.classList.remove('clickable'); });
    },

    montarTabuleiro: function () {
      var tab = $('tabuleiro');
      var cores = ['#e63946', '#4c8dff', '#3ecf8e', '#f2c14e'];
      for (var l = 0; l < 3; l++) {
        for (var c = 0; c < 4; c++) {
          var virada = (l * 4 + c) % 5 === 0;
          criar('a-box', {
            position: (-0.42 + c * 0.28) + ' ' + (0.18 - l * 0.18) + ' 0.03',
            width: 0.22, height: 0.14, depth: 0.02,
            color: virada ? cores[(l + c) % 4] : '#eef2f8'
          }, tab);
        }
      }
    },

    montarPontos: function () {
      var self = this;
      var grupo = $('hotspots');
      var lista = $('lista-pontos');
      PONTOS.forEach(function (p, i) {
        var raiz = criar('a-entity', {position: p.ponto.join(' '), 'olhar-camera': ''}, grupo);
        criar('a-circle', {radius: 0.13, color: '#e63946', material: 'shader: flat', position: '0 0 0.002'}, raiz);
        criar('a-entity', {
          position: '0 0 0.004',
          painel: {titulo: String(i + 1), largura: 0.2, altura: 0.2, tamanho: 0.1, opacidade: 0, corTitulo: '#ffffff'}
        }, raiz);
        criar('a-ring', {
          'radius-inner': 0.16, 'radius-outer': 0.2, color: '#ffffff', material: 'shader: flat; transparent: true; opacity: 0.9',
          animation: 'property: scale; from: 1 1 1; to: 1.35 1.35 1.35; dir: alternate; loop: true; dur: 900; easing: easeInOutSine'
        }, raiz);
        var area = criar('a-circle', {
          'class': 'clickable', radius: 0.3, position: '0 0 0.006',
          material: 'opacity: 0; transparent: true; depthWrite: false'
        }, raiz);
        area.addEventListener('click', function () { self.abrir(i); });
        area.addEventListener('mouseenter', function () { raiz.object3D.scale.set(1.2, 1.2, 1.2); });
        area.addEventListener('mouseleave', function () { raiz.object3D.scale.set(1, 1, 1); });

        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        var n = document.createElement('span');
        n.className = 'num';
        n.textContent = i + 1;
        b.appendChild(n);
        b.appendChild(document.createTextNode(p.titulo));
        b.addEventListener('click', function () { self.irPara(i); });
        li.appendChild(b);
        lista.appendChild(li);
      });
    },

    marcarLista: function () {
      var atual = this.atual;
      document.querySelectorAll('#lista-pontos button').forEach(function (b, i) {
        b.setAttribute('aria-current', i === atual ? 'true' : 'false');
      });
    },

    abrir: function (i) {
      var p = PONTOS[i];
      this.atual = i;
      this.marcarLista();
      if (VR.emVR(this.el)) {
        this.cartao3d.setAttribute('painel', {titulo: p.titulo, texto: p.texto + '\n\n(mire aqui para fechar)'});
        this.cartao3d.object3D.position.set(p.ponto[0], p.ponto[1] + 0.65, p.ponto[2] + 0.15);
        var cam = new THREE.Vector3();
        this.el.camera.getWorldPosition(cam);
        this.cartao3d.object3D.lookAt(cam);
        this.cartao3d.setAttribute('visible', true);
        this.cartao3d.classList.add('clickable');
      } else {
        $('info-titulo').textContent = (i + 1) + '. ' + p.titulo;
        $('info-texto').textContent = p.texto;
        $('info').hidden = false;
      }
    },

    fechar: function () {
      $('info').hidden = true;
      this.cartao3d.setAttribute('visible', false);
      this.cartao3d.classList.remove('clickable');
    },

    /* Leva a câmera até a vista do ponto e abre a explicação. */
    irPara: function (i) {
      var p = PONTOS[i];
      var destino = new THREE.Vector3(p.vista[0], 0, p.vista[1]);
      var alvo = new THREE.Vector3(p.ponto[0], p.ponto[1], p.ponto[2]);

      if (VR.emVR(this.el)) {
        var local = this.camera.object3D.position;
        this.rig.object3D.position.set(destino.x - local.x, 0, destino.z - local.z);
        this.abrir(i);
        return;
      }

      var cam = this.camera.object3D.position;
      var lc = this.camera.components['look-controls'];
      var dx = alvo.x - destino.x;
      var dz = alvo.z - destino.z;
      var dy = alvo.y - 1.6;
      var yaw = Math.atan2(-dx, -dz);
      var pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
      var yaw0 = lc ? lc.yawObject.rotation.y : 0;
      var dif = yaw - yaw0;
      while (dif > Math.PI) dif -= Math.PI * 2;
      while (dif < -Math.PI) dif += Math.PI * 2;

      this.rig.object3D.position.set(0, 0, 0);
      this.voo = {
        t: 0,
        dur: 700,
        de: cam.clone(),
        para: new THREE.Vector3(destino.x, 1.6, destino.z),
        yaw0: yaw0,
        yaw1: yaw0 + dif,
        pitch0: lc ? lc.pitchObject.rotation.x : 0,
        pitch1: pitch,
        indice: i
      };
      this.abrir(i);
    },

    tick: function (t, dt) {
      if (!this.voo || !dt) return;
      var v = this.voo;
      v.t += Math.min(dt, 100);
      var k = Math.min(1, v.t / v.dur);
      var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.camera.object3D.position.lerpVectors(v.de, v.para, e);
      var lc = this.camera.components['look-controls'];
      if (lc) {
        lc.yawObject.rotation.y = v.yaw0 + (v.yaw1 - v.yaw0) * e;
        lc.pitchObject.rotation.x = v.pitch0 + (v.pitch1 - v.pitch0) * e;
      }
      if (k >= 1) this.voo = null;
    }
  });
})();
