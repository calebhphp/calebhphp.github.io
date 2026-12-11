/* Jogo de reflexo: alvos surgem em volta do jogador por 45 segundos. */
(function () {
  'use strict';

  var DURACAO = 45;
  var CHAVE_RANKING = 'vertice-vr-ranking';
  var MAX_RANKING = 10;
  var MAX_ALVOS = 6;

  var TIPOS = {
    celula: {pontos: 10, vida: [1800, 2700]},
    capsula: {pontos: 25, vida: [1300, 1900]}
  };

  function aleatorio(a, b) { return a + Math.random() * (b - a); }
  function $(id) { return document.getElementById(id); }

  /* ---------- Modelos dos alvos ---------- */
  function criar(tag, attrs, pai) {
    var el = document.createElement(tag);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (pai) pai.appendChild(el);
    return el;
  }

  /* Hemácia: disco bicôncavo, torneado a partir do perfil real da célula. */
  AFRAME.registerComponent('hemacia', {
    init: function () {
      var R = 0.34, T = 0.34, pts = [], i, x, h;
      function meia(x) { return 0.5 * T * Math.sqrt(Math.max(0, 1 - x * x)) * (0.207 + 2.003 * x * x - 1.123 * x * x * x * x); }
      for (i = 0; i <= 24; i++) { x = i / 24; pts.push(new THREE.Vector2(x * R, meia(x))); }
      for (i = 23; i >= 0; i--) { x = i / 24; pts.push(new THREE.Vector2(x * R, -meia(x))); }
      var geo = new THREE.LatheGeometry(pts, 40);
      geo.computeVertexNormals();
      var mat = new THREE.MeshStandardMaterial({color: '#c81f30', roughness: 0.3, metalness: 0.05, emissive: '#5a0a12', emissiveIntensity: 0.7});
      this.el.setObject3D('mesh', new THREE.Mesh(geo, mat));
    },
    remove: function () {
      var m = this.el.getObject3D('mesh');
      if (m) { m.geometry.dispose(); m.material.dispose(); }
      this.el.removeObject3D('mesh');
    }
  });

  function modeloCelula(raiz) {
    var giro = criar('a-entity', {
      animation: 'property: rotation; from: 0 0 0; to: 0 360 0; loop: true; dur: 3200; easing: linear'
    }, raiz);
    criar('a-entity', {hemacia: '', rotation: '70 0 20'}, giro);
    criar('a-entity', {brilho: 'cor: #ff3b52; tamanho: 1.5; forca: 0.4'}, raiz);
  }

  function modeloCapsula(raiz) {
    var giro = criar('a-entity', {
      rotation: '0 0 35',
      animation: 'property: rotation; from: 0 0 35; to: 0 360 35; loop: true; dur: 1800; easing: linear'
    }, raiz);
    criar('a-entity', {modelo: 'src: modelos/capsula.glb; tamanho: 0.6; apoio: centro', rotation: '0 0 90'}, giro);
    criar('a-entity', {brilho: 'cor: #5c9bff; tamanho: 1.5; forca: 0.45'}, raiz);
  }

  /* ---------- Ranking ---------- */
  function lerRanking() {
    var r = VR.ler(CHAVE_RANKING, []);
    return Array.isArray(r) ? r.filter(function (i) {
      return i && typeof i.nome === 'string' && typeof i.pontos === 'number';
    }) : [];
  }

  function desenharRanking(lista, vazio, destaque) {
    var ranking = lerRanking();
    lista.textContent = '';
    ranking.forEach(function (item) {
      var li = document.createElement('li');
      if (destaque && item.quando === destaque) li.className = 'voce';
      var nome = document.createElement('span');
      nome.className = 'nome';
      nome.textContent = item.nome;
      var pts = document.createElement('b');
      pts.textContent = item.pontos + ' pts';
      li.appendChild(nome);
      li.appendChild(pts);
      lista.appendChild(li);
    });
    vazio.hidden = ranking.length > 0;
    lista.hidden = ranking.length === 0;
  }

  /* ---------- Jogo ---------- */
  AFRAME.registerComponent('jogo-reflexo', {
    init: function () {
      var self = this;
      this.estado = 'inicio';
      this.alvos = [];
      this.pontos = 0;
      this.acertos = 0;
      this.capsulas = 0;
      this.escaparam = 0;
      this.tempo = DURACAO;
      this.proximo = 0;
      this.decorrido = 0;
      this.ultimoSegundo = DURACAO;
      this.salvoEm = null;

      this.camadaAlvos = $('alvos');
      this.placar3d = $('placar-3d');
      this.botao3d = $('botao-3d');
      this.camera = $('camera');

      this.montarColunas();
      VR.configurarXR(this.el);

      $('btn-comecar').addEventListener('click', function () { VR.prepararSom(); self.iniciar(); });
      $('btn-de-novo').addEventListener('click', function () { VR.prepararSom(); self.iniciar(); });
      this.botao3d.addEventListener('click', function () {
        if (self.estado !== 'jogando') { VR.prepararSom(); self.iniciar(); }
      });

      var nome = $('nome');
      var consent = $('consentimento');
      var salvar = $('btn-salvar');
      function atualizarSalvar() { salvar.disabled = !(nome.value.trim() && consent.checked); }
      nome.addEventListener('input', atualizarSalvar);
      consent.addEventListener('change', atualizarSalvar);
      $('form-ranking').addEventListener('submit', function (e) {
        e.preventDefault();
        if (salvar.disabled) return;
        self.salvar(nome.value.trim().slice(0, 20));
      });

      var apagar = $('btn-apagar');
      var timerApagar = null;
      apagar.addEventListener('click', function () {
        if (!apagar.dataset.confirmar) {
          apagar.dataset.confirmar = '1';
          apagar.textContent = 'Toque de novo para apagar o ranking';
          timerApagar = setTimeout(function () {
            delete apagar.dataset.confirmar;
            apagar.textContent = 'Apagar ranking deste navegador';
          }, 4000);
          return;
        }
        clearTimeout(timerApagar);
        delete apagar.dataset.confirmar;
        apagar.textContent = 'Apagar ranking deste navegador';
        VR.apagar(CHAVE_RANKING);
        self.salvoEm = null;
        self.desenharRankings();
      });

      this.desenharRankings();
    },

    montarColunas: function () {
      var grupo = $('colunas');
      for (var i = 0; i < 12; i++) {
        var ang = (i / 12) * Math.PI * 2;
        var x = Math.sin(ang) * 6.9;
        var z = Math.cos(ang) * 6.9;
        var h = 2.2 + (i % 3) * 0.6;
        var cor = i % 2 ? '#e63946' : '#4c8dff';
        var coluna = criar('a-entity', {position: x + ' 0 ' + z, rotation: '0 ' + (ang * 180 / Math.PI + 180) + ' 0'}, grupo);
        criar('a-box', {position: '0 ' + (h / 2) + ' 0', width: 0.5, depth: 0.5, height: h, color: '#1b2f57', material: 'roughness: 0.3; metalness: 0.7'}, coluna);
        criar('a-box', {position: '0 ' + (h + 0.05) + ' 0', width: 0.56, depth: 0.56, height: 0.1, color: cor, material: 'shader: flat'}, coluna);
        criar('a-box', {position: '0 ' + (h / 2) + ' 0.255', width: 0.07, depth: 0.01, height: h - 0.3, color: cor, material: 'shader: flat'}, coluna);
        criar('a-entity', {position: '0 ' + (h + 0.1) + ' 0', brilho: 'cor: ' + cor + '; tamanho: 3.4; forca: 0.55'}, coluna);
        criar('a-entity', {position: '0 0.1 0.5', brilho: 'cor: ' + cor + '; tamanho: 2.2; forca: 0.22'}, coluna);
      }
    },

    desenharRankings: function () {
      desenharRanking($('ranking-inicio'), $('ranking-inicio-vazio'), this.salvoEm);
      desenharRanking($('ranking-fim'), $('ranking-fim-vazio'), this.salvoEm);
    },

    atualizarPlacar: function () {
      var t = Math.max(0, Math.ceil(this.tempo));
      $('hud-pontos').textContent = this.pontos;
      $('hud-tempo').textContent = t;
      $('hud-tempo-box').classList.toggle('tempo-baixo', t <= 10);
      this.placar3d.setAttribute('painel', 'texto', 'Pontos ' + this.pontos + '   |   Tempo ' + t + ' s');
    },

    iniciar: function () {
      this.limparAlvos();
      this.estado = 'jogando';
      this.pontos = 0;
      this.acertos = 0;
      this.capsulas = 0;
      this.escaparam = 0;
      this.tempo = DURACAO;
      this.decorrido = 0;
      this.proximo = 400;
      this.ultimoSegundo = DURACAO;
      this.salvoEm = null;

      $('tela-inicio').hidden = true;
      $('tela-fim').hidden = true;
      $('placar').hidden = false;
      this.botao3d.setAttribute('visible', false);
      this.botao3d.classList.remove('clickable');
      var res = $('resultado-3d');
      if (res) res.parentNode.removeChild(res);
      this.atualizarPlacar();
      VR.bip(520, 0.12, 'triangle');
    },

    terminar: function () {
      this.estado = 'fim';
      this.limparAlvos();
      this.tempo = 0;
      this.atualizarPlacar();
      VR.bip(660, 0.15, 'triangle');
      setTimeout(function () { VR.bip(440, 0.3, 'triangle'); }, 160);

      $('fim-pontos').textContent = this.pontos + (this.pontos === 1 ? ' ponto' : ' pontos');
      var resumo = 'Você acertou ' + this.acertos + (this.acertos === 1 ? ' alvo' : ' alvos');
      if (this.capsulas) resumo += ' (' + this.capsulas + (this.capsulas === 1 ? ' cápsula' : ' cápsulas') + ')';
      resumo += ' e ' + this.escaparam + (this.escaparam === 1 ? ' escapou.' : ' escaparam.');
      $('fim-resumo').textContent = resumo;

      $('nome').value = '';
      $('consentimento').checked = false;
      $('btn-salvar').disabled = true;
      $('form-ranking').hidden = false;
      $('msg-salvo').hidden = true;
      this.desenharRankings();
      $('tela-fim').hidden = false;

      var res = criar('a-entity', {
        id: 'resultado-3d',
        position: '0 2.25 -3.2',
        painel: {
          titulo: 'Fim de jogo: ' + this.pontos + ' pontos',
          texto: 'No óculos, tire-o para salvar seu nome no ranking. Ou jogue de novo.',
          largura: 2, altura: 0.7, tamanho: 0.075, corTitulo: '#ffffff', fundo: '#0e1a30', borda: '#2a3f66'
        }
      }, this.el);
      this.botao3d.setAttribute('painel', {titulo: 'Jogar de novo', texto: 'Mire aqui e aperte o gatilho'});
      this.botao3d.setAttribute('visible', true);
      this.botao3d.classList.add('clickable');
    },

    salvar: function (nome) {
      var ranking = lerRanking();
      var quando = Date.now();
      ranking.push({nome: nome, pontos: this.pontos, quando: quando});
      ranking.sort(function (a, b) { return b.pontos - a.pontos || a.quando - b.quando; });
      ranking = ranking.slice(0, MAX_RANKING);
      var ok = VR.gravar(CHAVE_RANKING, ranking);
      this.salvoEm = quando;
      $('form-ranking').hidden = true;
      var msg = $('msg-salvo');
      var entrou = ranking.some(function (i) { return i.quando === quando; });
      msg.textContent = !ok ? 'Não foi possível salvar neste navegador (modo privado ou memória cheia).'
        : (entrou ? 'Pontuação salva neste navegador.' : 'Salvo, mas a pontuação ficou fora do top ' + MAX_RANKING + '.');
      msg.hidden = false;
      this.desenharRankings();
    },

    limparAlvos: function () {
      this.alvos.forEach(function (a) {
        if (a.el.parentNode) a.el.parentNode.removeChild(a.el);
      });
      this.alvos = [];
    },

    posicaoLivre: function () {
      var emVR = VR.emVR(this.el);
      var abertura = emVR ? 115 : 52;
      var base = this.camera.object3D.position;
      for (var tentativa = 0; tentativa < 10; tentativa++) {
        var ang = THREE.MathUtils.degToRad(aleatorio(-abertura, abertura));
        var dist = aleatorio(3.6, 5.2);
        var p = new THREE.Vector3(
          base.x - Math.sin(ang) * dist,
          aleatorio(0.9, 2.7),
          base.z - Math.cos(ang) * dist
        );
        var livre = this.alvos.every(function (a) { return a.el.object3D.position.distanceTo(p) > 1.0; });
        if (livre) return p;
      }
      return null;
    },

    criarAlvo: function () {
      var pos = this.posicaoLivre();
      if (!pos) return;
      var tipo = Math.random() < 0.25 ? 'capsula' : 'celula';
      var self = this;
      var raiz = criar('a-entity', {'class': 'alvo alvo-' + tipo}, null);
      raiz.object3D.position.copy(pos);
      raiz.object3D.scale.set(0.01, 0.01, 0.01);
      if (tipo === 'celula') modeloCelula(raiz); else modeloCapsula(raiz);

      var area = criar('a-sphere', {
        'class': 'clickable',
        radius: 0.48,
        'segments-width': 10,
        'segments-height': 8,
        material: 'opacity: 0; transparent: true; depthWrite: false'
      }, raiz);

      var alvo = {
        el: raiz,
        tipo: tipo,
        idade: 0,
        vida: aleatorio(TIPOS[tipo].vida[0], TIPOS[tipo].vida[1]),
        estado: 'vivo'
      };
      function acertou() { self.acertar(alvo); }
      area.addEventListener('mousedown', acertou);
      area.addEventListener('click', acertou);

      this.camadaAlvos.appendChild(raiz);
      var cam = new THREE.Vector3();
      this.camera.object3D.getWorldPosition(cam);
      raiz.object3D.lookAt(cam);
      this.alvos.push(alvo);
    },

    acertar: function (alvo) {
      if (this.estado !== 'jogando' || alvo.estado !== 'vivo') return;
      alvo.estado = 'acertado';
      alvo.idade = 0;
      var pts = TIPOS[alvo.tipo].pontos;
      this.pontos += pts;
      this.acertos += 1;
      if (alvo.tipo === 'capsula') this.capsulas += 1;
      this.atualizarPlacar();
      VR.bip(alvo.tipo === 'capsula' ? 990 : 760, 0.1, 'sine', 0.07);

      var area = alvo.el.querySelector('.clickable');
      if (area) area.classList.remove('clickable');

      var p = alvo.el.object3D.position;
      var cam = new THREE.Vector3();
      this.camera.object3D.getWorldPosition(cam);
      var texto = criar('a-entity', {
        painel: {
          titulo: '+' + pts, largura: 0.6, altura: 0.3, tamanho: 0.14, opacidade: 0,
          corTitulo: alvo.tipo === 'capsula' ? '#8fb6ff' : '#ff8a95'
        },
        animation: 'property: position; to: ' + p.x + ' ' + (p.y + 0.7) + ' ' + p.z + '; dur: 650; easing: easeOutQuad'
      }, null);
      texto.object3D.position.copy(p);
      this.camadaAlvos.appendChild(texto);
      texto.object3D.lookAt(cam);
      setTimeout(function () { if (texto.parentNode) texto.parentNode.removeChild(texto); }, 700);

      /* Onda de luz no ponto do acerto. */
      var cor = alvo.tipo === 'capsula' ? '#8fb6ff' : '#ff6b7a';
      var onda = criar('a-entity', {
        animation: 'property: scale; from: 0.3 0.3 0.3; to: 2.4 2.4 2.4; dur: 380; easing: easeOutQuad'
      }, null);
      criar('a-ring', {
        'radius-inner': 0.3, 'radius-outer': 0.36, 'segments-theta': 40, color: cor,
        material: 'shader: flat; transparent: true; opacity: 0.9; side: double',
        animation: 'property: material.opacity; from: 0.9; to: 0; dur: 380; easing: easeOutQuad'
      }, onda);
      criar('a-entity', {
        brilho: 'cor: ' + cor + '; tamanho: 1.6; forca: 0.9',
        animation: 'property: brilho.forca; from: 0.9; to: 0; dur: 380; easing: easeOutQuad'
      }, onda);
      onda.object3D.position.copy(p);
      this.camadaAlvos.appendChild(onda);
      onda.object3D.lookAt(cam);
      setTimeout(function () { if (onda.parentNode) onda.parentNode.removeChild(onda); }, 400);
    },

    tick: function (t, dt) {
      if (this.estado !== 'jogando' || !dt) return;
      dt = Math.min(dt, 100);
      this.decorrido += dt;
      this.tempo -= dt / 1000;

      var seg = Math.ceil(this.tempo);
      if (seg !== this.ultimoSegundo) {
        this.ultimoSegundo = seg;
        this.atualizarPlacar();
        if (seg <= 5 && seg > 0) VR.bip(330, 0.06, 'square', 0.03);
      }

      if (this.tempo <= 0) {
        this.terminar();
        return;
      }

      var progresso = this.decorrido / (DURACAO * 1000);
      this.proximo -= dt;
      if (this.proximo <= 0) {
        var vivos = this.alvos.filter(function (a) { return a.estado === 'vivo'; }).length;
        if (vivos < MAX_ALVOS) this.criarAlvo();
        this.proximo = 850 - 380 * progresso;
      }

      var restantes = [];
      var self = this;
      this.alvos.forEach(function (a) {
        a.idade += dt;
        var s;
        if (a.estado === 'vivo') {
          if (a.idade >= a.vida) {
            self.escaparam += 1;
            a.el.parentNode && a.el.parentNode.removeChild(a.el);
            return;
          }
          var entrada = Math.min(1, a.idade / 160);
          var saida = Math.min(1, (a.vida - a.idade) / 260);
          s = Math.max(0.01, Math.min(entrada * (2 - entrada), saida));
        } else {
          if (a.idade >= 180) {
            a.el.parentNode && a.el.parentNode.removeChild(a.el);
            return;
          }
          var k = a.idade / 180;
          s = Math.max(0.01, (1 + k * 0.6) * (1 - k));
        }
        a.el.object3D.scale.set(s, s, s);
        restantes.push(a);
      });
      this.alvos = restantes;
    }
  });
})();
