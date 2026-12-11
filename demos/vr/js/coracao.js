/* Coração 3D interativo: gira, aproxima, bate e mostra o nome de cada parte. */
(function () {
  'use strict';

  var PARTES = {
    ve: {nome: 'Ventrículo esquerdo', cor: '#a3212f',
      texto: 'Câmara com a parede mais grossa. Bombeia o sangue rico em oxigênio para o corpo inteiro, pela aorta.'},
    vd: {nome: 'Ventrículo direito', cor: '#c5384a',
      texto: 'Envia o sangue com pouco oxigênio para os pulmões, pela artéria pulmonar.'},
    ad: {nome: 'Átrio direito', cor: '#8e3b5e',
      texto: 'Recebe o sangue que volta do corpo pelas veias cavas e passa para o ventrículo direito.'},
    ae: {nome: 'Átrio esquerdo', cor: '#b84a5a',
      texto: 'Recebe o sangue oxigenado que chega dos pulmões e passa para o ventrículo esquerdo.'},
    aorta: {nome: 'Aorta', cor: '#d33a3a',
      texto: 'A maior artéria do corpo. Sai do ventrículo esquerdo, faz um arco e distribui o sangue oxigenado.'},
    pulmonar: {nome: 'Artéria pulmonar', cor: '#3d6fd6',
      texto: 'Leva o sangue do ventrículo direito até os pulmões, onde ele recebe oxigênio.'},
    cavas: {nome: 'Veias cavas', cor: '#3355aa',
      texto: 'A superior e a inferior trazem de volta ao átrio direito o sangue que já circulou pelo corpo.'},
    pulmonares: {nome: 'Veias pulmonares', cor: '#c4515f',
      texto: 'Trazem o sangue oxigenado dos pulmões para o átrio esquerdo.'},
    coronarias: {nome: 'Artérias coronárias', cor: '#f0a04b',
      texto: 'Correm pela superfície do coração e levam oxigênio ao próprio músculo cardíaco.'}
  };
  var ORDEM = ['ve', 'vd', 'ad', 'ae', 'aorta', 'pulmonar', 'cavas', 'pulmonares', 'coronarias'];

  /* Trajetos das coronárias, no sistema do grupo dos ventrículos. */
  var CORONARIAS = [
    [[0.0, 0.36, 0.2], [0.02, 0.17, 0.3], [0.04, -0.08, 0.31], [0.08, -0.3, 0.22], [0.11, -0.44, 0.06]],
    [[-0.04, 0.37, 0.19], [-0.2, 0.31, 0.23], [-0.34, 0.18, 0.17], [-0.41, 0.0, 0.03]]
  ];

  var ZOOM_MIN = 0.7;
  var ZOOM_MAX = 2.4;
  var TELA_BAIXA = window.innerHeight < 500 && window.innerWidth > window.innerHeight;
  var ZOOM_PADRAO = window.innerWidth < window.innerHeight ? 0.95 : (TELA_BAIXA ? 1.0 : 1.3);
  var ALTURA_PIVO = TELA_BAIXA ? 1.75 : 1.5;

  function $(id) { return document.getElementById(id); }

  /* Tubo seguindo uma curva (usado nas coronárias). */
  AFRAME.registerComponent('tubo', {
    schema: {pontos: {type: 'string'}, raio: {default: 0.016}, cor: {default: '#f0a04b'}},
    init: function () {
      var pts = JSON.parse(this.data.pontos).map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
      var curva = new THREE.CatmullRomCurve3(pts);
      var geo = new THREE.TubeGeometry(curva, 32, this.data.raio, 8, false);
      var mat = new THREE.MeshStandardMaterial({color: this.data.cor, roughness: 0.3});
      this.el.setObject3D('mesh', new THREE.Mesh(geo, mat));
    },
    remove: function () {
      var m = this.el.getObject3D('mesh');
      if (m) { m.geometry.dispose(); m.material.dispose(); }
      this.el.removeObject3D('mesh');
    }
  });

  AFRAME.registerComponent('coracao-interativo', {
    init: function () {
      var self = this;
      this.pivo = $('pivo');
      this.zoomEl = $('zoom');
      this.rotulo = $('rotulo-3d');
      this.ventriculos = $('ventriculos');
      this.atrios = $('atrios');
      this.aura = $('aura');

      this.rotY = -0.35;
      this.rotX = 0.1;
      this.zoom = ZOOM_PADRAO;
      this.girar = false;
      this.pausado = false;
      this.bpm = 70;
      this.fase = 0;
      this.selecionada = null;
      this.sobre = null;
      this.arrastou = false;
      this.ponteiros = {};
      this.distPinca = 0;
      this.tmp = new THREE.Vector3();
      this.tmpCam = new THREE.Vector3();

      VR.configurarXR(this.el);
      this.montarCoronarias();
      this.montarPartes();
      this.montarControles();
      this.pivo.object3D.position.y = ALTURA_PIVO;
      this.aplicarTransformacao();

      this.el.addEventListener('enter-vr', function () {
        if (!VR.emVR(self.el)) return;
        self.pivo.object3D.position.set(0, 1.4, -1.4);
        self.definirGiro(true);
      });
      this.el.addEventListener('exit-vr', function () {
        self.pivo.object3D.position.set(0, ALTURA_PIVO, -2.2);
      });

      if (this.el.canvas) this.ligarPonteiro();
      else this.el.addEventListener('render-target-loaded', function () { self.ligarPonteiro(); });
    },

    montarCoronarias: function () {
      var grupo = $('coronarias');
      CORONARIAS.forEach(function (pts) {
        var t = document.createElement('a-entity');
        t.setAttribute('class', 'clickable');
        t.setAttribute('tubo', {pontos: JSON.stringify(pts), raio: 0.017, cor: PARTES.coronarias.cor});
        grupo.appendChild(t);
      });
    },

    montarPartes: function () {
      var self = this;
      var lista = $('lista-partes');
      ORDEM.forEach(function (id) {
        var p = PARTES[id];
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.dataset.parte = id;
        b.setAttribute('aria-pressed', 'false');
        var cor = document.createElement('span');
        cor.className = 'cor';
        cor.style.background = p.cor;
        b.appendChild(cor);
        b.appendChild(document.createTextNode(p.nome));
        b.addEventListener('click', function () { self.selecionar(id); });
        li.appendChild(b);
        lista.appendChild(li);
      });

      document.querySelectorAll('[data-parte]').forEach(function (grupo) {
        if (grupo.tagName === 'BUTTON') return;
        var id = grupo.dataset.parte;
        grupo.addEventListener('click', function () {
          if (self.arrastou) return;
          self.selecionar(id);
        });
        grupo.addEventListener('mouseenter', function () { self.sobre = id; self.atualizarBrilho(); });
        grupo.addEventListener('mouseleave', function () {
          if (self.sobre === id) self.sobre = null;
          self.atualizarBrilho();
        });
      });
    },

    montarControles: function () {
      var self = this;
      $('btn-pausa').addEventListener('click', function () {
        self.pausado = !self.pausado;
        this.textContent = self.pausado ? 'Continuar' : 'Pausar';
        this.setAttribute('aria-pressed', String(self.pausado));
      });
      $('btn-ritmo').addEventListener('click', function () {
        var esforco = self.bpm === 70;
        self.bpm = esforco ? 120 : 70;
        $('bpm-valor').textContent = self.bpm;
        this.textContent = esforco ? 'Ritmo de repouso' : 'Ritmo de esforço';
        this.setAttribute('aria-pressed', String(esforco));
      });
      $('btn-girar').addEventListener('click', function () { self.definirGiro(!self.girar); });
      $('btn-mais').addEventListener('click', function () { self.definirZoom(self.zoom * 1.2); });
      $('btn-menos').addEventListener('click', function () { self.definirZoom(self.zoom / 1.2); });
      $('btn-centro').addEventListener('click', function () {
        self.rotY = -0.35;
        self.rotX = 0.1;
        self.definirZoom(ZOOM_PADRAO);
        self.definirGiro(false);
      });
    },

    definirGiro: function (v) {
      this.girar = v;
      var b = $('btn-girar');
      b.setAttribute('aria-pressed', String(v));
      b.textContent = v ? 'Parar giro' : 'Girar sozinho';
    },

    definirZoom: function (z) {
      this.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
      this.aplicarTransformacao();
    },

    aplicarTransformacao: function () {
      this.pivo.object3D.rotation.set(this.rotX, this.rotY, 0);
      this.zoomEl.object3D.scale.setScalar(this.zoom);
    },

    /* Arrastar para girar, roda ou pinça para aproximar. */
    ligarPonteiro: function () {
      var self = this;
      var canvas = this.el.canvas;
      var ultimo = null;
      var origem = null;

      canvas.addEventListener('pointerdown', function (e) {
        self.ponteiros[e.pointerId] = {x: e.clientX, y: e.clientY};
        if (Object.keys(self.ponteiros).length === 1) {
          ultimo = {x: e.clientX, y: e.clientY};
          origem = {x: e.clientX, y: e.clientY};
          self.arrastou = false;
        } else {
          self.distPinca = self.distanciaPinca();
          self.arrastou = true;
        }
      });

      canvas.addEventListener('pointermove', function (e) {
        if (!self.ponteiros[e.pointerId]) return;
        self.ponteiros[e.pointerId] = {x: e.clientX, y: e.clientY};
        var n = Object.keys(self.ponteiros).length;
        if (n >= 2) {
          var d = self.distanciaPinca();
          if (self.distPinca > 0 && d > 0) self.definirZoom(self.zoom * (d / self.distPinca));
          self.distPinca = d;
          return;
        }
        if (!ultimo) return;
        var dx = e.clientX - ultimo.x;
        var dy = e.clientY - ultimo.y;
        ultimo = {x: e.clientX, y: e.clientY};
        if (Math.abs(e.clientX - origem.x) + Math.abs(e.clientY - origem.y) > 6) self.arrastou = true;
        self.rotY += dx * 0.009;
        self.rotX = Math.max(-1.1, Math.min(1.1, self.rotX + dy * 0.007));
        self.aplicarTransformacao();
      });

      function soltar(e) {
        delete self.ponteiros[e.pointerId];
        if (Object.keys(self.ponteiros).length === 0) ultimo = null;
        self.distPinca = self.distanciaPinca();
      }
      canvas.addEventListener('pointerup', soltar);
      canvas.addEventListener('pointercancel', soltar);
      canvas.addEventListener('pointerleave', soltar);

      canvas.addEventListener('wheel', function (e) {
        e.preventDefault();
        self.definirZoom(self.zoom * Math.exp(-e.deltaY * 0.0012));
      }, {passive: false});
    },

    distanciaPinca: function () {
      var ids = Object.keys(this.ponteiros);
      if (ids.length < 2) return 0;
      var a = this.ponteiros[ids[0]];
      var b = this.ponteiros[ids[1]];
      return Math.hypot(a.x - b.x, a.y - b.y);
    },

    selecionar: function (id) {
      var p = PARTES[id];
      if (!p) return;
      this.selecionada = id;
      $('legenda-titulo').textContent = p.nome;
      $('legenda-texto').textContent = p.texto;
      document.querySelectorAll('#lista-partes button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.parte === id));
      });
      this.rotulo.setAttribute('painel', 'titulo', p.nome);
      this.rotulo.setAttribute('visible', true);
      this.posicionarRotulo();
      this.atualizarBrilho();
    },

    atualizarBrilho: function () {
      var sel = this.selecionada;
      var sobre = this.sobre;
      document.querySelectorAll('a-entity[data-parte]').forEach(function (grupo) {
        var id = grupo.dataset.parte;
        var forca = id === sel ? 0.45 : (id === sobre ? 0.22 : 0);
        grupo.object3D.traverse(function (o) {
          if (o.isMesh && o.material && o.material.emissive) {
            o.material.emissive.set(forca ? '#ff4d5e' : '#000000');
            o.material.emissiveIntensity = forca;
          }
        });
      });
    },

    /* Rótulo flutua acima da parte escolhida, de frente para quem olha. */
    posicionarRotulo: function () {
      if (!this.selecionada) return;
      var grupo = document.querySelector('a-entity[data-parte="' + this.selecionada + '"]');
      if (!grupo) return;
      var caixa = new THREE.Box3().setFromObject(grupo.object3D);
      caixa.getCenter(this.tmp);
      this.el.camera.getWorldPosition(this.tmpCam);
      var dir = this.tmpCam.clone().sub(this.tmp).normalize();
      var r = this.rotulo.object3D;
      r.position.copy(this.tmp).addScaledVector(dir, 0.5);
      /* Teto: partes do alto (aorta, cavas) jogavam o rótulo para fora da tela. */
      r.position.y = Math.min(caixa.max.y + 0.1, this.pivo.object3D.position.y + 0.55);
      r.lookAt(this.tmpCam);
    },

    tick: function (t, dt) {
      if (!dt) return;
      dt = Math.min(dt, 100);
      if (this.girar) {
        this.rotY += dt * 0.0005;
        this.aplicarTransformacao();
      }

      if (!this.pausado) {
        this.fase = (this.fase + dt / (60000 / this.bpm)) % 1;
      }
      var f = this.fase;
      var a = f < 0.14 ? Math.sin(Math.PI * f / 0.14) : 0;
      var v = (f >= 0.14 && f < 0.48) ? Math.sin(Math.PI * (f - 0.14) / 0.34) : 0;
      this.atrios.object3D.scale.setScalar(1 - 0.08 * a);
      this.ventriculos.object3D.scale.setScalar(1 - 0.07 * v);
      $('bpm-luz').style.transform = 'scale(' + (1 + 0.6 * v) + ')';
      /* A luz atrás do coração pulsa junto com a batida. */
      this.aura.setAttribute('brilho', 'forca', 0.22 + 0.3 * v);

      if (this.selecionada) this.posicionarRotulo();
    }
  });
})();
