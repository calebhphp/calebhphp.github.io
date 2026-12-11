// Face filters: masks that follow the face, like the ones in social apps.
// The face is tracked in this browser (MediaPipe Face Landmarker, loaded only when this mode is opened).
// No image leaves the device. Everything is drawn in "photo space": 1280 x 960, already mirrored like the preview.
const Filtros = (() => {
  const W = 1280;
  const H = 960;
  const LISTA = [
    ['nenhum', 'Sem filtro'],
    ['cirurgiao', 'Centro cirúrgico'],
    ['protecao', 'Óculos de proteção'],
    ['plantao', 'Plantão'],
    ['coracao', 'Coração'],
    ['nariz', 'Doutor palhaço'],
  ];
  const ARTE = { protecao: 'oculos-protecao', espelho: 'espelho', estetoscopio: 'estetoscopio', coracao: 'oculos-coracao', gravata: '../aderecos/gravata' };

  // MediaPipe landmark indices.
  const QUEIXO = [234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454];
  const BORDA_MASCARA = [234, 116, 197, 345, 454];
  const TESTA = [127, 162, 21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251, 389, 356];

  let canvas = null;
  let ctx = null;
  let fonte = null; // () => ({ el, camera, cabeca })
  let aviso = null;
  let atual = 'nenhum';
  let ligado = false;
  let raf = 0;
  let rastreador = null;
  let carregando = null;
  let falhou = false;
  let rosto = null; // last face, in photo space
  let semRosto = 0;
  let ultimoTempo = -1;
  let coracoes = [];
  const imagens = {};

  function img(nome) {
    if (!imagens[nome]) {
      const i = new Image();
      i.src = `img/filtros/${ARTE[nome]}.svg`;
      imagens[nome] = i;
    }
    return imagens[nome];
  }

  function carregar() {
    if (carregando) return carregando;
    carregando = (async () => {
      const visao = await import('../vendor/mediapipe/vision_bundle.mjs');
      const arquivos = await visao.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm', document.baseURI).href);
      const opcoes = (delegate) => ({
        baseOptions: { modelAssetPath: new URL('vendor/mediapipe/face_landmarker.task', document.baseURI).href, delegate },
        runningMode: 'VIDEO',
        numFaces: 1,
      });
      try {
        rastreador = await visao.FaceLandmarker.createFromOptions(arquivos, opcoes('GPU'));
      } catch {
        rastreador = await visao.FaceLandmarker.createFromOptions(arquivos, opcoes('CPU'));
      }
    })().catch(() => { falhou = true; });
    return carregando;
  }

  const P = (x, y) => ({ x, y });
  const mix = (a, b, k) => P(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
  const mais = (a, v, k) => P(a.x + v.x * k, a.y + v.y * k);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // Landmarks (0..1 of the video frame) to photo space: same cover crop and mirror as Compor.shot.
  function daCamera(pontos, video) {
    const w = video.videoWidth;
    const h = video.videoHeight;
    const escala = Math.max(W / w, H / h);
    const ox = (w - W / escala) / 2;
    const oy = (h - H / escala) / 2;
    const p = (i) => P(W - (pontos[i].x * w - ox) * escala, (pontos[i].y * h - oy) * escala);
    let a = mix(p(33), p(133), 0.5);
    let b = mix(p(362), p(263), 0.5);
    let ca = p(33);
    let cb = p(263);
    if (a.x > b.x) { [a, b] = [b, a]; [ca, cb] = [cb, ca]; }
    return montar({
      olhoA: a, olhoB: b, cantoA: ca, cantoB: cb, nariz: p(4), queixoP: p(152), topo: p(10),
      queixo: QUEIXO.map(p), borda: BORDA_MASCARA.map(p), testa: TESTA.map(p),
    });
  }

  // The drawn sample has no real face: build one from the known head position of the drawing.
  function doExemplo(cabeca) {
    const s = cabeca.s;
    const cx = cabeca.x;
    const ey = cabeca.eyes;
    const arco = (n, rx, ry, cy, a0, a1) => Array.from({ length: n }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / (n - 1);
      return P(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    });
    return montar({
      olhoA: P(cx - 40 * s, ey), olhoB: P(cx + 40 * s, ey), cantoA: P(cx - 64 * s, ey), cantoB: P(cx + 64 * s, ey),
      nariz: P(cx, ey + 34 * s), queixoP: P(cx, ey + 104 * s), topo: P(cx, ey - 78 * s),
      queixo: arco(21, 86 * s, 96 * s, ey + 8 * s, Math.PI, 0),
      borda: [P(cx - 86 * s, ey + 8 * s), P(cx - 50 * s, ey + 20 * s), P(cx, ey + 12 * s), P(cx + 50 * s, ey + 20 * s), P(cx + 86 * s, ey + 8 * s)],
      testa: arco(15, 88 * s, 86 * s, ey + 8 * s, Math.PI, Math.PI * 2),
    });
  }

  function montar(f) {
    const dx = f.olhoB.x - f.olhoA.x;
    const dy = f.olhoB.y - f.olhoA.y;
    f.giro = Math.atan2(dy, dx);
    f.d = dist(f.cantoA, f.cantoB); // outer eye corner to outer eye corner
    f.centro = mix(f.olhoA, f.olhoB, 0.5);
    f.lado = P(Math.cos(f.giro), Math.sin(f.giro));
    f.baixo = P(-Math.sin(f.giro), Math.cos(f.giro));
    if (f.queixo[0].x > f.queixo[f.queixo.length - 1].x) { f.queixo.reverse(); f.borda.reverse(); f.testa.reverse(); }
    return f;
  }

  // Smooths the jitter of the tracker without making the mask lag behind the face.
  function suavizar(novo) {
    if (!rosto) return novo;
    const k = 0.55;
    const s = (a, b) => { a.x += (b.x - a.x) * k; a.y += (b.y - a.y) * k; };
    ['olhoA', 'olhoB', 'cantoA', 'cantoB', 'nariz', 'queixoP', 'topo'].forEach((n) => s(rosto[n], novo[n]));
    ['queixo', 'borda', 'testa'].forEach((n) => rosto[n].forEach((p, i) => s(p, novo[n][i])));
    return montar(rosto);
  }

  function curva(pontos, fechar) {
    ctx.moveTo(pontos[0].x, pontos[0].y);
    for (let i = 1; i < pontos.length - 1; i += 1) {
      const m = mix(pontos[i], pontos[i + 1], 0.5);
      ctx.quadraticCurveTo(pontos[i].x, pontos[i].y, m.x, m.y);
    }
    const u = pontos[pontos.length - 1];
    ctx.lineTo(u.x, u.y);
    if (fechar) ctx.closePath();
  }

  function arte(nome, centro, largura, giro, alfa = 1) {
    const i = img(nome);
    if (!i.complete || !i.naturalWidth) return;
    const altura = largura * (i.naturalHeight / i.naturalWidth);
    ctx.save();
    ctx.translate(centro.x, centro.y);
    ctx.rotate(giro);
    ctx.globalAlpha = alfa;
    ctx.drawImage(i, -largura / 2, -altura / 2, largura, altura);
    ctx.restore();
  }

  // ---------- The filters ----------
  function mascara(f) {
    const d = f.d;
    // Top edge sits on the nose bridge and cheekbones, bottom edge follows the jaw and goes a little under the chin.
    const topo = f.borda.map((p, i) => (i === 2 ? mais(p, f.baixo, -0.02 * d) : p));
    const base = f.queixo.map((p) => mais(p, f.baixo, 0.05 * d));
    const amostra = (lista, n) => Array.from({ length: n }, (_, i) => {
      const t = (i / (n - 1)) * (lista.length - 1);
      const a = Math.floor(t);
      return a >= lista.length - 1 ? lista[lista.length - 1] : mix(lista[a], lista[a + 1], t - a);
    });
    const N = 21;
    const cima = amostra(topo, N);
    const embaixo = amostra(base, N);

    // Ear loops first, behind the mask.
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#eaf6fb';
    ctx.lineWidth = Math.max(2, d * 0.022);
    [[cima[0], embaixo[2], -1], [cima[N - 1], embaixo[N - 3], 1]].forEach(([a, b, lado]) => {
      const orelha = mais(mix(a, b, 0.5), f.lado, lado * d * 0.2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(orelha.x, orelha.y - d * 0.12, orelha.x, orelha.y);
      ctx.quadraticCurveTo(orelha.x, orelha.y + d * 0.12, b.x, b.y);
      ctx.stroke();
    });

    const grad = ctx.createLinearGradient(f.centro.x - f.lado.x * d * 0.8, f.centro.y - f.lado.y * d * 0.8, f.centro.x + f.lado.x * d * 0.8, f.centro.y + f.lado.y * d * 0.8);
    grad.addColorStop(0, '#6bb8d6');
    grad.addColorStop(0.5, '#a9def0');
    grad.addColorStop(1, '#6bb8d6');
    ctx.beginPath();
    curva(cima.concat(embaixo.slice().reverse()), true);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = Math.max(2, d * 0.02);
    ctx.strokeStyle = '#4a98b8';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Pleats and the nose wire.
    ctx.strokeStyle = 'rgba(40, 110, 140, 0.45)';
    ctx.lineWidth = Math.max(1.5, d * 0.012);
    [0.3, 0.52, 0.74].forEach((k) => {
      ctx.beginPath();
      curva(cima.map((p, i) => mix(p, embaixo[i], k)).slice(2, N - 2));
      ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = Math.max(2, d * 0.02);
    ctx.beginPath();
    curva(cima.slice(7, 14).map((p) => mais(p, f.baixo, 0.035 * d)));
    ctx.stroke();
  }

  function touca(f) {
    const d = f.d;
    // The band sits on the middle of the forehead; the cap bulges up and out over the hair.
    const meio = (f.testa.length - 1) / 2;
    const faixa = f.testa.map((p, i) => mix(p, mais(f.centro, f.baixo, -0.35 * d), 0.1 + 0.22 * (1 - Math.abs(i - meio) / meio)));
    const a = mais(faixa[0], f.lado, -0.1 * d);
    const b = mais(faixa[faixa.length - 1], f.lado, 0.1 * d);
    const alto = mais(f.topo, f.baixo, -0.82 * d);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    faixa.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(b.x, b.y);
    const c1 = mais(mais(b, f.lado, 0.34 * d), f.baixo, -0.7 * d);
    const c2 = mais(alto, f.lado, 0.85 * d);
    const c3 = mais(alto, f.lado, -0.85 * d);
    const c4 = mais(mais(a, f.lado, -0.34 * d), f.baixo, -0.7 * d);
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, alto.x, alto.y);
    ctx.bezierCurveTo(c3.x, c3.y, c4.x, c4.y, a.x, a.y);
    ctx.closePath();
    const grad = ctx.createLinearGradient(alto.x, alto.y, f.centro.x, f.centro.y);
    grad.addColorStop(0, '#3fb6ad');
    grad.addColorStop(1, '#1f8a86');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = Math.max(2, d * 0.02);
    ctx.strokeStyle = '#166a68';
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Band.
    ctx.beginPath();
    curva([a].concat(faixa, [b]));
    ctx.strokeStyle = '#d9f3f0';
    ctx.lineWidth = d * 0.085;
    ctx.lineCap = 'butt';
    ctx.stroke();
    // A soft highlight on the dome.
    ctx.beginPath();
    const h1 = mais(mais(alto, f.lado, -0.42 * d), f.baixo, 0.2 * d);
    const h2 = mais(mais(alto, f.lado, -0.05 * d), f.baixo, 0.08 * d);
    ctx.moveTo(h1.x, h1.y);
    ctx.quadraticCurveTo(mais(h1, f.baixo, -0.16 * d).x, mais(h1, f.baixo, -0.16 * d).y, h2.x, h2.y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = d * 0.035;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function coracao(x, y, r, alfa) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 16, r / 16);
    ctx.globalAlpha = alfa;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-18, -2, -10, -16, 0, -6);
    ctx.bezierCurveTo(10, -16, 18, -2, 0, 12);
    ctx.fillStyle = '#ff4d6d';
    ctx.fill();
    ctx.restore();
  }

  function nariz(f) {
    const r = f.d * 0.2;
    const c = f.nariz;
    const grad = ctx.createRadialGradient(c.x - r * 0.35, c.y - r * 0.4, r * 0.1, c.x, c.y, r);
    grad.addColorStop(0, '#ff8a8a');
    grad.addColorStop(0.45, '#e11d2e');
    grad.addColorStop(1, '#8f0d1a');
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(c.x - r * 0.35, c.y - r * 0.42, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
  }

  function desenhar(f, t) {
    const d = f.d;
    if (atual === 'cirurgiao') {
      touca(f);
      mascara(f);
    } else if (atual === 'protecao') {
      arte('protecao', mais(f.centro, f.baixo, 0.03 * d), d * 1.98, f.giro);
    } else if (atual === 'plantao') {
      arte('estetoscopio', mais(f.queixoP, f.baixo, 0.95 * d), d * 1.9, f.giro);
      arte('espelho', mais(f.topo, f.baixo, 0.12 * d), d * 1.72, f.giro);
    } else if (atual === 'coracao') {
      if (coracoes.length < 14 && Math.random() < 0.16) {
        coracoes.push({ x: (Math.random() * 2 - 1) * 0.9, y: 0, v: 0.5 + Math.random() * 0.6, r: 0.14 + Math.random() * 0.14, f: Math.random() * 6, n: t });
      }
      coracoes = coracoes.filter((c) => t - c.n < 2600);
      coracoes.forEach((c) => {
        const k = (t - c.n) / 2600;
        const base = mais(mais(f.topo, f.lado, (c.x + Math.sin(k * 6 + c.f) * 0.08) * d), f.baixo, -(0.15 + k * c.v * 1.6) * d);
        coracao(base.x, base.y, c.r * d * (0.6 + k * 0.6), Math.min(1, (1 - k) * 1.6));
      });
      arte('coracao', mais(f.centro, f.baixo, 0.04 * d), d * 1.72, f.giro);
    } else if (atual === 'nariz') {
      arte('gravata', mais(f.queixoP, f.baixo, 0.5 * d), d * 0.95, f.giro);
      nariz(f);
    }
  }

  function quadro(agora) {
    raf = ligado ? requestAnimationFrame(quadro) : 0;
    if (!ligado) return;
    const { el, camera, cabeca } = fonte();
    ctx.clearRect(0, 0, W, H);
    if (atual === 'nenhum') { mensagem(''); return; }
    if (!camera) {
      rosto = doExemplo(cabeca);
      mensagem('');
    } else if (falhou) {
      mensagem('Os filtros não carregaram neste navegador. A foto sai sem filtro.');
      return;
    } else if (!rastreador) {
      carregar();
      mensagem('Carregando os filtros, só na primeira vez.', true);
      return;
    } else if (el.videoWidth && el.readyState >= 2) {
      // The tracker needs timestamps that always grow.
      const tempo = Math.max(ultimoTempo + 1, Math.round(agora));
      ultimoTempo = tempo;
      let resultado = null;
      try { resultado = rastreador.detectForVideo(el, tempo); } catch { resultado = null; }
      const pontos = resultado && resultado.faceLandmarks && resultado.faceLandmarks[0];
      if (pontos) {
        rosto = suavizar(daCamera(pontos, el));
        semRosto = 0;
      } else {
        semRosto += 1;
        if (semRosto > 12) rosto = null;
      }
      mensagem(rosto || semRosto < 40 ? '' : 'Não achei um rosto. Fique de frente para a câmera, com o rosto iluminado.');
    }
    if (rosto) desenhar(rosto, agora);
  }

  let textoAtual = null;
  function mensagem(texto, girando = false) {
    if (texto === textoAtual) return;
    textoAtual = texto;
    aviso.hidden = !texto;
    aviso.innerHTML = texto ? `${girando ? '<span class="spinner"></span>' : ''}<span></span>` : '';
    if (texto) aviso.querySelector('span:last-child').textContent = texto;
  }

  return {
    LISTA,
    iniciar(opcoes) {
      canvas = opcoes.canvas;
      ctx = canvas.getContext('2d');
      fonte = opcoes.fonte;
      aviso = opcoes.aviso;
      Object.keys(ARTE).forEach(img);
    },
    escolher(nome) {
      atual = LISTA.some(([n]) => n === nome) ? nome : 'nenhum';
      coracoes = [];
    },
    get atual() { return atual; },
    // on = the live overlay should be running (filter mode, camera or countdown on screen).
    sincronizar(on) {
      if (on === ligado) return;
      ligado = on;
      canvas.hidden = !on;
      if (on) {
        rosto = null;
        raf = requestAnimationFrame(quadro);
      } else {
        cancelAnimationFrame(raf);
        ctx.clearRect(0, 0, W, H);
        mensagem('');
      }
    },
    // Puts what is on the overlay right now into a shot (a 1280 x 960 canvas).
    aplicar(shot) {
      if (atual === 'nenhum' || !rosto) return shot;
      shot.getContext('2d').drawImage(canvas, 0, 0);
      return shot;
    },
    // For tests: is the tracker loaded, and where is the face.
    estado: () => ({ pronto: !!rastreador, falhou, rosto: rosto ? { x: Math.round(rosto.centro.x), y: Math.round(rosto.centro.y), d: Math.round(rosto.d) } : null }),
  };
})();
