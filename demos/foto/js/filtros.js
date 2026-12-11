// Camera effects, all computed in this browser with MediaPipe (loaded only when this mode is opened):
//   - virtual background and background blur: the person is cut out by a body segmentation model
//   - surgical mask: drawn over the face landmarks, so it follows the jaw and the nose
// No image leaves the device. Everything is drawn in "photo space": 1280 x 960, already mirrored like the preview.
const Filtros = (() => {
  const W = 1280;
  const H = 960;
  // name, label, what it needs
  const LISTA = [
    ['nenhum', 'Sem efeito', ''],
    ['pavilhao', 'Fundo: pavilhão', 'recorte'],
    ['auditorio', 'Fundo: auditório', 'recorte'],
    ['desfoque', 'Fundo desfocado', 'recorte'],
    ['mascara', 'Máscara cirúrgica', 'rosto'],
  ];
  const FUNDOS = { pavilhao: 'img/fundos/pavilhao.jpg', auditorio: 'img/fundos/auditorio.jpg' };

  // MediaPipe face landmark indices: jaw from ear to ear, and the top edge of a mask over the nose bridge.
  const QUEIXO = [234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454];
  const BORDA = [234, 116, 197, 345, 454];

  let canvas = null;
  let ctx = null;
  let fonte = null; // () => ({ el, camera })
  let aviso = null;
  let atual = 'nenhum';
  let ligado = false;
  let raf = 0;
  let base = null; // promise of { visao, arquivos }
  const tarefa = { rosto: null, recorte: null }; // loaded MediaPipe tasks
  const pedido = { rosto: null, recorte: null };
  let falhou = false;
  let rosto = null; // last face, in photo space
  let semRosto = 0;
  let tempo = 0;
  let ultimaFoto = ''; // a still sample is processed until it works, not on every frame
  let tentativas = 0;
  let pronto = false; // something valid is on the overlay
  const imagens = {};
  const pessoa = document.createElement('canvas'); // the cut-out person
  pessoa.width = W;
  pessoa.height = H;
  const pg = pessoa.getContext('2d');
  const mascaraC = document.createElement('canvas'); // the segmentation mask, at the size the model returns
  const mg = mascaraC.getContext('2d');
  const pequeno = document.createElement('canvas'); // small copy of the frame, for a cheap strong blur
  pequeno.width = 320;
  pequeno.height = 240;
  const qg = pequeno.getContext('2d');
  let trama = null; // fine noise, so the mask does not look like flat paint

  function fundo(nome) {
    if (!imagens[nome]) {
      const i = new Image();
      i.src = FUNDOS[nome];
      imagens[nome] = i;
    }
    return imagens[nome];
  }

  function carregar(qual) {
    if (pedido[qual]) return pedido[qual];
    if (!base) {
      base = (async () => {
        const visao = await import('../vendor/mediapipe/vision_bundle.mjs');
        const arquivos = await visao.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm', document.baseURI).href);
        return { visao, arquivos };
      })();
    }
    const modelo = (arquivo) => new URL(`vendor/mediapipe/${arquivo}`, document.baseURI).href;
    pedido[qual] = base.then(async ({ visao, arquivos }) => {
      const criar = (delegate) => (qual === 'rosto'
        ? visao.FaceLandmarker.createFromOptions(arquivos, { baseOptions: { modelAssetPath: modelo('face_landmarker.task'), delegate }, runningMode: 'VIDEO', numFaces: 1 })
        : visao.ImageSegmenter.createFromOptions(arquivos, { baseOptions: { modelAssetPath: modelo('selfie_segmenter.tflite'), delegate }, runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false }));
      try { tarefa[qual] = await criar('GPU'); } catch { tarefa[qual] = await criar('CPU'); }
    }).catch(() => { falhou = true; });
    return pedido[qual];
  }

  // Where the source lands in photo space: same cover crop and mirror as Compor.shot.
  function medida(el) {
    const w = el.videoWidth || el.naturalWidth;
    const h = el.videoHeight || el.naturalHeight;
    const escala = Math.max(W / w, H / h);
    return { w, h, escala, sw: W / escala, sh: H / escala, ox: (w - W / escala) / 2, oy: (h - H / escala) / 2 };
  }
  // Draws the source (or anything laid out like it, such as its mask) into a 1280 x 960 context, mirrored.
  function espelhar(g, imagem, m, kx = 1, ky = 1, largura = W, altura = H) {
    g.save();
    g.translate(largura, 0);
    g.scale(-1, 1);
    g.drawImage(imagem, m.ox * kx, m.oy * ky, m.sw * kx, m.sh * ky, 0, 0, largura, altura);
    g.restore();
  }

  // ---------- Background effects ----------
  function recortar(el, agora) {
    let resultado = null;
    try { resultado = tarefa.recorte.segmentForVideo(el, agora); } catch { resultado = null; }
    const mapa = resultado && resultado.confidenceMasks && resultado.confidenceMasks[resultado.confidenceMasks.length - 1];
    if (!mapa) { if (resultado && resultado.close) resultado.close(); return false; }
    const mw = mapa.width;
    const mh = mapa.height;
    const valores = mapa.getAsFloat32Array();
    if (mascaraC.width !== mw || mascaraC.height !== mh) { mascaraC.width = mw; mascaraC.height = mh; }
    const dados = mg.createImageData(mw, mh);
    for (let i = 0; i < valores.length; i += 1) {
      // A soft step around 50 %: hair and shoulders keep a clean edge without a halo.
      const v = Math.min(1, Math.max(0, (valores[i] - 0.35) / 0.3));
      dados.data[i * 4 + 3] = v * v * (3 - 2 * v) * 255;
    }
    mg.putImageData(dados, 0, 0);
    resultado.close();

    const m = medida(el);
    pg.globalCompositeOperation = 'source-over';
    pg.clearRect(0, 0, W, H);
    espelhar(pg, el, m);
    pg.globalCompositeOperation = 'destination-in';
    pg.filter = 'blur(3px)';
    espelhar(pg, mascaraC, m, mw / m.w, mh / m.h);
    pg.filter = 'none';
    pg.globalCompositeOperation = 'source-over';
    return true;
  }

  function pintarFundo(el) {
    if (atual === 'desfoque') {
      // Blur a small copy and stretch it: much cheaper than blurring the full frame, and softer.
      espelhar(qg, el, medida(el), 1, 1, 320, 240);
      ctx.filter = 'blur(10px)';
      ctx.drawImage(pequeno, -16, -12, W + 32, H + 24);
      ctx.filter = 'none';
      return true;
    }
    const i = fundo(atual);
    if (!i.complete || !i.naturalWidth) return false;
    ctx.drawImage(i, 0, 0, W, H);
    return true;
  }

  // ---------- Surgical mask ----------
  const P = (x, y) => ({ x, y });
  const mix = (a, b, k) => P(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
  const mais = (a, v, k) => P(a.x + v.x * k, a.y + v.y * k);

  function doRosto(pontos, el) {
    const m = medida(el);
    const p = (i) => P(W - (pontos[i].x * m.w - m.ox) * m.escala, (pontos[i].y * m.h - m.oy) * m.escala);
    const f = { a: p(33), b: p(263), queixo: QUEIXO.map(p), borda: BORDA.map(p) };
    if (f.a.x > f.b.x) { [f.a, f.b] = [f.b, f.a]; }
    if (f.queixo[0].x > f.queixo[f.queixo.length - 1].x) { f.queixo.reverse(); f.borda.reverse(); }
    return f;
  }
  function suavizar(novo) {
    if (!rosto) return novo;
    const k = 0.55;
    const s = (a, b) => { a.x += (b.x - a.x) * k; a.y += (b.y - a.y) * k; };
    s(rosto.a, novo.a);
    s(rosto.b, novo.b);
    rosto.queixo.forEach((q, i) => s(q, novo.queixo[i]));
    rosto.borda.forEach((q, i) => s(q, novo.borda[i]));
    return rosto;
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

  function desenharMascara(f) {
    const giro = Math.atan2(f.b.y - f.a.y, f.b.x - f.a.x);
    const d = Math.hypot(f.b.x - f.a.x, f.b.y - f.a.y);
    const lado = P(Math.cos(giro), Math.sin(giro));
    const baixo = P(-Math.sin(giro), Math.cos(giro));
    const centro = mix(f.queixo[0], f.queixo[f.queixo.length - 1], 0.5);
    const amostra = (lista, n) => Array.from({ length: n }, (_, i) => {
      const t = (i / (n - 1)) * (lista.length - 1);
      const a = Math.floor(t);
      return a >= lista.length - 1 ? lista[lista.length - 1] : mix(lista[a], lista[a + 1], t - a);
    });
    const N = 21;
    const cima = amostra(f.borda.map((p, i) => (i === 2 ? mais(p, baixo, -0.03 * d) : p)), N);
    const embaixo = amostra(f.queixo.map((p) => mais(p, baixo, 0.06 * d)), N);
    const contorno = cima.concat(embaixo.slice().reverse());

    // Elastic loops, behind the mask.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(236, 244, 248, 0.92)';
    ctx.lineWidth = Math.max(1.5, d * 0.016);
    [[cima[0], embaixo[2], -1], [cima[N - 1], embaixo[N - 3], 1]].forEach(([a, b, s]) => {
      const orelha = mais(mix(a, b, 0.5), lado, s * d * 0.17);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(orelha.x, orelha.y - d * 0.14, orelha.x, orelha.y);
      ctx.quadraticCurveTo(orelha.x, orelha.y + d * 0.14, b.x, b.y);
      ctx.stroke();
    });

    // A faint contact shadow under the lower edge, on the neck.
    ctx.save();
    ctx.filter = `blur(${Math.max(2, d * 0.035)}px)`;
    ctx.beginPath();
    curva(embaixo.slice(3, N - 3).map((p) => mais(p, baixo, 0.035 * d)));
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = d * 0.05;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    curva(contorno, true);
    ctx.clip();
    // The cloth wraps around the face: lighter in the middle, darker toward the ears.
    const esq = mais(centro, lado, -0.92 * d);
    const dir = mais(centro, lado, 0.92 * d);
    const volta = ctx.createLinearGradient(esq.x, esq.y, dir.x, dir.y);
    volta.addColorStop(0, '#5f9fb8');
    volta.addColorStop(0.22, '#8cc5da');
    volta.addColorStop(0.5, '#b7e0ee');
    volta.addColorStop(0.78, '#8cc5da');
    volta.addColorStop(1, '#5f9fb8');
    ctx.fillStyle = volta;
    ctx.fillRect(0, 0, W, H);
    // Light from above: the top is brighter, the chin falls into shade.
    const alto = mais(centro, baixo, -0.5 * d);
    const fundoM = mais(centro, baixo, 0.95 * d);
    const luz = ctx.createLinearGradient(alto.x, alto.y, fundoM.x, fundoM.y);
    luz.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
    luz.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    luz.addColorStop(1, 'rgba(10, 40, 60, 0.3)');
    ctx.fillStyle = luz;
    ctx.fillRect(0, 0, W, H);
    // Pleats: each fold is a thin shadow with a highlight right above it.
    [0.3, 0.5, 0.7].forEach((k) => {
      const dobra = cima.map((p, i) => mix(p, embaixo[i], k));
      ctx.beginPath();
      curva(dobra);
      ctx.strokeStyle = 'rgba(20, 70, 95, 0.3)';
      ctx.lineWidth = Math.max(1.5, d * 0.014);
      ctx.stroke();
      ctx.beginPath();
      curva(dobra.map((p) => mais(p, baixo, -0.016 * d)));
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = Math.max(1, d * 0.01);
      ctx.stroke();
    });
    // Non-woven cloth has a fine grain.
    if (!trama) {
      const t = document.createElement('canvas');
      t.width = 96;
      t.height = 96;
      const tg = t.getContext('2d');
      const px = tg.createImageData(96, 96);
      let s = 7;
      for (let i = 0; i < px.data.length; i += 4) {
        s = (s * 1664525 + 1013904223) % 4294967296;
        const v = s / 4294967296 > 0.5 ? 255 : 0;
        px.data[i] = v; px.data[i + 1] = v; px.data[i + 2] = v; px.data[i + 3] = 16;
      }
      tg.putImageData(px, 0, 0);
      trama = ctx.createPattern(t, 'repeat');
    }
    ctx.fillStyle = trama;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Stitched hems on top and bottom, and the bent nose wire.
    ctx.strokeStyle = 'rgba(232, 246, 251, 0.95)';
    ctx.lineWidth = Math.max(2, d * 0.028);
    ctx.beginPath();
    curva(cima);
    ctx.stroke();
    ctx.beginPath();
    curva(embaixo);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40, 105, 135, 0.55)';
    ctx.lineWidth = Math.max(1, d * 0.008);
    ctx.beginPath();
    curva(contorno, true);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = Math.max(1.5, d * 0.012);
    ctx.beginPath();
    curva(cima.slice(7, 14).map((p) => mais(p, baixo, 0.045 * d)));
    ctx.stroke();
  }

  // ---------- Frame loop ----------
  function quadro(agora) {
    raf = ligado ? requestAnimationFrame(quadro) : 0;
    if (!ligado) return;
    const { el, camera } = fonte();
    const precisa = (LISTA.find(([n]) => n === atual) || [])[2];
    if (!precisa) { ctx.clearRect(0, 0, W, H); pronto = false; mensagem(''); return; }
    if (falhou) {
      ctx.clearRect(0, 0, W, H);
      pronto = false;
      mensagem('Os efeitos não carregaram neste navegador. A foto sai sem efeito.');
      return;
    }
    if (!tarefa[precisa]) {
      carregar(precisa);
      ctx.clearRect(0, 0, W, H);
      pronto = false;
      mensagem('Carregando os efeitos, só na primeira vez.', true);
      return;
    }
    const temQuadro = camera ? (el.videoWidth && el.readyState >= 2) : (el.complete && el.naturalWidth);
    if (!temQuadro) return;
    const chave = `${el.src}|${atual}`;
    if (!camera && chave !== ultimaFoto) { ultimaFoto = chave; tentativas = 0; pronto = false; rosto = null; }
    // A still photo is done once it worked; the camera is processed on every frame.
    if (!camera && pronto) { mensagem(''); return; }
    if (!camera && tentativas >= 40) return;
    tentativas += 1;
    tempo = Math.max(tempo + 1, Math.round(agora)); // the models need timestamps that always grow

    if (precisa === 'recorte') {
      if (!recortar(el, tempo)) return;
      ctx.clearRect(0, 0, W, H);
      if (!pintarFundo(el)) { pronto = false; return; }
      ctx.drawImage(pessoa, 0, 0);
      pronto = true;
      mensagem('');
      return;
    }

    let resultado = null;
    try { resultado = tarefa.rosto.detectForVideo(el, tempo); } catch { resultado = null; }
    const pontos = resultado && resultado.faceLandmarks && resultado.faceLandmarks[0];
    if (pontos) {
      rosto = camera ? suavizar(doRosto(pontos, el)) : doRosto(pontos, el);
      semRosto = 0;
    } else {
      semRosto += 1;
      if (semRosto > 12) rosto = null;
    }
    ctx.clearRect(0, 0, W, H);
    pronto = !!rosto;
    if (rosto) desenharMascara(rosto);
    mensagem(rosto || (camera ? semRosto < 40 : tentativas < 40) ? '' : 'Não achei um rosto. Fique de frente para a câmera, com o rosto iluminado.');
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
    FUNDOS,
    iniciar(opcoes) {
      canvas = opcoes.canvas;
      ctx = canvas.getContext('2d');
      fonte = opcoes.fonte;
      aviso = opcoes.aviso;
    },
    escolher(nome) {
      atual = LISTA.some(([n]) => n === nome) ? nome : 'nenhum';
      ultimaFoto = '';
      if (FUNDOS[atual]) fundo(atual);
    },
    get atual() { return atual; },
    // on = the live overlay should be running (effects mode, camera or countdown on screen).
    sincronizar(on) {
      if (on === ligado) return;
      ligado = on;
      canvas.hidden = !on;
      if (on) {
        rosto = null;
        ultimaFoto = '';
        pronto = false;
        raf = requestAnimationFrame(quadro);
      } else {
        cancelAnimationFrame(raf);
        ctx.clearRect(0, 0, W, H);
        mensagem('');
      }
    },
    // Puts what is on the overlay right now into a shot (a 1280 x 960 canvas).
    aplicar(shot) {
      if (atual === 'nenhum' || !pronto) return shot;
      shot.getContext('2d').drawImage(canvas, 0, 0);
      return shot;
    },
    // For tests: what is loaded and whether the effect is on screen.
    estado: () => ({ rosto: !!tarefa.rosto, recorte: !!tarefa.recorte, falhou, pronto, atual }),
  };
})();
