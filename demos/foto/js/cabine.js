// The kiosk, in one page: start screen -> registration -> camera -> countdown -> review -> sent.
// Same flow and texts as the real booth; the photo is composed on canvas and never leaves this browser.
(() => {
  const { t, theme, themeName } = Demo;
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
  const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

  Demo.bar('cabine');
  Demo.fill();
  document.title = `${t('app.title')} | ${theme.event}`;
  document.querySelectorAll('[data-event]').forEach((el) => { el.textContent = theme.event; });
  Demo.ensureSeed();

  const video = $('video');
  const sample = $('sample');
  const canvas = $('shot');
  const frameEl = $('frame');
  const stage = $('stage');
  const count = $('count');
  const live = $('live');

  function replay(el, name) {
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  }

  // ---------- Start screen ----------
  $('reel').innerHTML = [0, 5, 3, 6, 0, 5, 3, 6]
    .map((v) => `<div class="print"><img src="img/pessoas/${themeName}-${v}.svg" alt=""><img src="${theme.frame}" alt=""></div>`)
    .join('');
  Attract.egg(t('egg.attract'));
  if (t('snap.word')) { $('snap').textContent = t('snap.word'); $('snap').hidden = false; }

  // Frames and props are drawn on canvas, so they are loaded once up front.
  const frames = { normal: null, secret: null };
  const framesReady = Promise.all([Demo.loadImage(theme.frame), Demo.loadImage(theme.secret)])
    .then(([normal, secret]) => { frames.normal = normal; frames.secret = secret; });

  const PROPS = [
    ['oculos', 'Óculos'], ['chapeu', 'Chapéu de festa'], ['bigode', 'Bigode'], ['coroa', 'Coroa'],
    ['balao', 'Balão de fala'], ['gravata', 'Gravata-borboleta'], ['coracao', 'Coração'], ['estrela', 'Estrela'],
  ];
  const propImages = {};
  PROPS.forEach(([name]) => { Demo.loadImage(`img/aderecos/${name}.svg`).then((img) => { propImages[name] = img; }); });

  // ---------- Views ----------
  let view = '';
  function show(next) {
    view = next;
    document.body.dataset.view = next;
    document.body.dataset.screen = next === 'attract' ? 'attract' : next === 'reg' ? 'registration' : 'booth';
    document.querySelectorAll('[data-view-of]').forEach((el) => { el.hidden = el.dataset.viewOf !== next; });
    $('kiosk-bar').hidden = next === 'attract';
    if (next === 'attract') Attract.resume(); else Attract.pause();
    setStep(next === 'reg' ? 1 : 2);
    window.scrollTo(0, 0);
  }

  function setStep(step) {
    document.querySelectorAll('.steps__item').forEach((li) => {
      const n = Number(li.dataset.step);
      li.className = `steps__item${n === step ? ' is-current' : n < step ? ' is-done' : ''}`;
      if (n === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      li.querySelector('.steps__n').innerHTML = n < step ? Demo.icon('check', 18) : String(n);
    });
    $('steps').setAttribute('aria-label', `Etapa ${step} de 3`);
  }

  // ---------- Registration ----------
  $('state').innerHTML = `<option value="">${t('reg.state_none')}</option>${UFS.map((uf) => `<option>${uf}</option>`).join('')}`;

  let guest = null;
  try { guest = JSON.parse(Demo.session.get('guest') || 'null'); } catch { guest = null; }

  const mask = (email) => {
    const [user, domain] = email.split('@');
    return `${user.slice(0, 1)}•••@${domain}`;
  };
  const newCode = () => Array.from({ length: 4 }, () => 'ACDEFHJKLMNPRTVWXY347'[Math.floor(Math.random() * 21)]).join('');

  $('start').addEventListener('click', () => { show('reg'); $('name').focus(); });
  $('fill-example').addEventListener('click', () => {
    $('name').value = 'Juliana Prado';
    $('email').value = 'juliana@exemplo.com';
    $('state').value = 'SP';
    $('privacy').checked = true;
    $('wall').checked = true;
  });

  function fieldError(id, message) {
    const input = $(id);
    const note = $(`${id}-erro`);
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', `${id}-erro`);
      note.innerHTML = `${Demo.icon('alert', 20)}<span></span>`;
      note.querySelector('span').textContent = message;
      note.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      note.hidden = true;
    }
  }

  $('reg-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('name').value.trim();
    const email = $('email').value.trim();
    const errors = [];
    const nameBad = name === '' || name.length > 80;
    const emailBad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190;
    if (nameBad) errors.push(t('err.name'));
    if (emailBad) errors.push(t('err.email'));
    if (!$('privacy').checked) errors.push(t('err.privacy'));
    fieldError('name', nameBad ? t('err.name') : '');
    fieldError('email', emailBad ? t('err.email') : '');
    $('privacy').toggleAttribute('aria-invalid', !$('privacy').checked);
    const box = $('erros');
    if (errors.length) {
      box.innerHTML = `${Demo.icon('alert')}<div><span></span><ul></ul></div>`;
      box.querySelector('span').textContent = t('reg.errors', { n: errors.length });
      errors.forEach((text) => { const li = document.createElement('li'); li.textContent = text; box.querySelector('ul').append(li); });
      box.hidden = false;
      box.focus();
      return;
    }
    box.hidden = true;
    guest = { name, email, state: $('state').value, wall: $('wall').checked, marketing: $('marketing').checked, code: newCode() };
    Demo.session.set('guest', JSON.stringify(guest));
    enterBooth();
  });

  // ---------- Booth ----------
  let state = '';
  let srcKind = 'camera';
  let stream = null;
  let camToken = 0;
  let sampleVariant = 0;
  let eggSecret = false;
  let mode = Demo.session.get('mode') || 'foto';
  let shots = [];
  let runId = 0;
  let gifTimer = 0;
  let review = null; // what the review shows: { canvas, frames }
  let outputs = []; // downloads on the sent screen

  const ABOUT = {
    foto: 'A foto clássica da cabine: uma pose, a moldura do evento por cima.',
    gif: 'Quatro fotos seguidas viram um GIF que se mexe. Dá para baixar o GIF e a tirinha.',
    tirinha: 'Três poses, uma contagem para cada. Sai uma tirinha como a das cabines de shopping.',
    aderecos: 'Ponha óculos, chapéu, bigode e balão por cima da imagem e arraste para ajustar.',
    filtros: 'Máscaras que acompanham o rosto, como nos aplicativos de foto. O rosto é reconhecido aqui no aparelho: nenhuma imagem é enviada.',
    secreta: 'A moldura escondida da cabine. Na cabine real ela aparece com 5 toques rápidos no selo do canto da moldura.',
  };
  const SHOTS = { foto: 1, secreta: 1, aderecos: 1, filtros: 1, gif: 4, tirinha: 3 };

  const source = () => (srcKind === 'camera' ? video : sample);
  const activeFrame = () => (mode === 'secreta' || eggSecret ? frames.secret : frames.normal);
  const frameSrc = () => (mode === 'secreta' || eggSecret ? theme.secret : theme.frame);

  function setMode(next) {
    if (!SHOTS[next]) next = 'foto';
    mode = next;
    Demo.session.set('mode', next);
    document.body.dataset.mode = next;
    document.querySelectorAll('input[name="mode"]').forEach((input) => { input.checked = input.value === next; });
    $('mode-about').textContent = ABOUT[next];
    frameEl.src = frameSrc();
    if (next === 'secreta') replay(frameEl, 'swap');
    syncProps();
  }

  function setState(next) {
    state = next;
    document.body.dataset.state = next;
    document.querySelectorAll('[data-panel]').forEach((panel) => { panel.hidden = panel.dataset.panel !== next; });
    const showsShot = ['review', 'sending', 'sent'].includes(next);
    canvas.hidden = !showsShot;
    video.hidden = showsShot || next === 'nocamera' || srcKind !== 'camera';
    sample.hidden = showsShot || next === 'nocamera' || srcKind !== 'sample';
    $('stage-nocam').hidden = next !== 'nocamera';
    if (next !== 'camera') $('stage-starting').hidden = true;
    frameEl.hidden = next === 'nocamera';
    $('stamp').hidden = next !== 'sent';
    count.hidden = next !== 'countdown';
    $('burst').hidden = next !== 'countdown' || SHOTS[mode] === 1;
    $('modes').disabled = next !== 'camera';
    if (next !== 'review') stopGif();
    if (next === 'sent') setStep(3); else setStep(2);
    syncProps();
    const heading = document.querySelector(`[data-panel="${next}"] h1`);
    heading.focus({ preventScroll: true });
    live.textContent = heading.textContent;
  }

  async function enterBooth() {
    show('booth');
    $('hello').textContent = t('booth.hello', { name: guest.name.split(' ')[0] });
    setMode(mode);
    if (srcKind === 'sample') useSample(); else startCamera();
  }

  function stopCamera() {
    camToken += 1;
    if (stream) stream.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
  }

  const NOCAM = {
    NotAllowedError: 'O navegador bloqueou a câmera desta página. Para liberar, clique no ícone de câmera ou de cadeado na barra de endereço e permita o acesso.',
    SecurityError: 'O navegador bloqueou a câmera desta página. Para liberar, clique no ícone de câmera ou de cadeado na barra de endereço e permita o acesso.',
    NotFoundError: 'Não achamos nenhuma câmera neste aparelho.',
    OverconstrainedError: 'Não achamos uma câmera que funcione neste aparelho.',
    NotReadableError: 'A câmera está em uso por outro programa, como uma chamada de vídeo. Feche o outro programa e tente de novo.',
    AbortError: 'A câmera não respondeu. Tente de novo em alguns segundos.',
    NotSupportedError: 'Este navegador não oferece acesso à câmera nesta página.',
    unsupported: 'Este navegador não oferece acesso à câmera nesta página.',
  };

  function noCamera(reason) {
    stopCamera();
    $('nocam-lead').textContent = NOCAM[reason] || 'O navegador não liberou a câmera deste aparelho.';
    setState('nocamera');
  }

  async function startCamera() {
    srcKind = 'camera';
    $('sample-tools').hidden = true;
    $('use-sample').hidden = false;
    $('shoot').disabled = true;
    setState('camera');
    $('stage-starting').hidden = false;
    const token = ++camToken;
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') { noCamera('unsupported'); return; }
    let media;
    try {
      media = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: 'user' }, audio: false });
    } catch (err) {
      if (token === camToken) noCamera(err && err.name);
      return;
    }
    if (token !== camToken) { media.getTracks().forEach((track) => track.stop()); return; }
    stream = media;
    video.srcObject = media;
    try { await video.play(); } catch { /* autoplay is muted, the frames still arrive */ }
    if (!video.videoWidth) {
      await new Promise((resolve) => {
        const done = () => { video.removeEventListener('loadeddata', done); resolve(); };
        video.addEventListener('loadeddata', done);
        setTimeout(done, 4000);
      });
    }
    if (token !== camToken) return;
    if (!video.videoWidth) { noCamera('AbortError'); return; }
    $('stage-starting').hidden = true;
    if (state === 'camera') $('shoot').disabled = false;
  }

  async function useSample() {
    stopCamera();
    srcKind = 'sample';
    $('use-sample').hidden = true;
    $('sample-tools').hidden = false;
    sample.style.transform = '';
    sample.src = `img/pessoas/${themeName}-${sampleVariant}.svg`;
    setState('camera');
    $('shoot').disabled = true;
    try { await sample.decode(); } catch { /* onload below still covers it */ }
    $('shoot').disabled = false;
  }

  // ---------- Props ----------
  const layer = $('props');
  let placed = []; // { el, name, x, y, w, r }
  let selected = null;

  // Where each prop starts. With the drawn sample the head position is known; with a camera, a usual webcam framing.
  function head() {
    if (srcKind === 'sample') {
      const pairs = { 2: [410, 1.3], 5: [440, 1.38] };
      const [px, s] = pairs[sampleVariant] || [600 + (sampleVariant % 3) * 50, 1.36 + (sampleVariant % 2) * 0.12];
      return { x: 1280 - px, eyes: 960 - 296 * s, s };
    }
    return { x: 640, eyes: 400, s: 1.3 };
  }
  function startSpot(name) {
    const h = head();
    const y = (k) => (h.eyes + (296 - k) * h.s) / 960;
    const x = (dx) => Math.min(0.9, Math.max(0.1, (h.x + dx * h.s) / 1280));
    const w = (px) => (px * h.s) / 1280;
    return {
      oculos: [x(0), y(300), w(200)], bigode: [x(0), y(262), w(120)], chapeu: [x(10), y(470), w(130)], coroa: [x(0), y(440), w(180)],
      balao: [x(-250), y(440), w(260)], gravata: [x(0), y(168), w(130)], coracao: [x(190), y(380), w(90)], estrela: [x(-200), y(200), w(100)],
    }[name];
  }

  function paintProp(p) {
    p.el.style.left = `${p.x * 100}%`;
    p.el.style.top = `${p.y * 100}%`;
    p.el.style.width = `${p.w * 100}%`;
    p.el.style.transform = `translate(-50%, -50%) rotate(${p.r}deg)`;
    p.el.classList.toggle('is-selected', p === selected);
  }

  function select(p) {
    selected = p;
    placed.forEach(paintProp);
    ['prop-smaller', 'prop-bigger', 'prop-turn', 'prop-remove'].forEach((id) => { $(id).disabled = !p; });
  }

  function addProp(name, label) {
    const existing = placed.find((p) => p.name === name);
    if (existing) { select(existing); existing.el.focus(); return; }
    const [x, y, w] = startSpot(name);
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'prop';
    el.setAttribute('aria-label', `${label}: arraste para mover. Setas movem, mais e menos mudam o tamanho, Delete tira.`);
    el.innerHTML = `<img src="img/aderecos/${name}.svg" alt="" draggable="false">`;
    const p = { el, name, x, y, w, r: 0 };
    placed.push(p);
    layer.append(el);
    wireProp(p);
    select(p);
    el.animate?.([{ scale: '0.3', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.35)' });
    updateTray();
  }

  function removeProp(p) {
    if (!p) return;
    p.el.remove();
    placed = placed.filter((q) => q !== p);
    select(placed[placed.length - 1] || null);
    updateTray();
  }

  function updateTray() {
    $('tray-props').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(placed.some((p) => p.name === b.dataset.prop))));
  }

  function wireProp(p) {
    let drag = null;
    p.el.addEventListener('pointerdown', (e) => {
      if (!['camera', 'review'].includes(state)) return;
      e.preventDefault();
      select(p);
      const box = layer.getBoundingClientRect();
      drag = { id: e.pointerId, dx: e.clientX - (box.left + p.x * box.width), dy: e.clientY - (box.top + p.y * box.height) };
      try { p.el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });
    p.el.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const box = layer.getBoundingClientRect();
      p.x = Math.min(1, Math.max(0, (e.clientX - drag.dx - box.left) / box.width));
      p.y = Math.min(1, Math.max(0, (e.clientY - drag.dy - box.top) / box.height));
      paintProp(p);
    });
    const end = () => { drag = null; };
    p.el.addEventListener('pointerup', end);
    p.el.addEventListener('pointercancel', end);
    p.el.addEventListener('wheel', (e) => { e.preventDefault(); resize(p, e.deltaY < 0 ? 1.08 : 1 / 1.08); }, { passive: false });
    p.el.addEventListener('focus', () => select(p));
    p.el.addEventListener('keydown', (e) => {
      const step = 0.01;
      const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) {
        e.preventDefault();
        p.x = Math.min(1, Math.max(0, p.x + moves[e.key][0]));
        p.y = Math.min(1, Math.max(0, p.y + moves[e.key][1]));
        paintProp(p);
      } else if (e.key === '+' || e.key === '=') resize(p, 1.08);
      else if (e.key === '-') resize(p, 1 / 1.08);
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeProp(p); }
    });
  }

  function resize(p, k) {
    if (!p) return;
    p.w = Math.min(0.9, Math.max(0.05, p.w * k));
    paintProp(p);
  }

  $('tray-props').innerHTML = PROPS.map(([name, label]) => `<button type="button" class="tray__prop" data-prop="${name}" aria-pressed="false" title="${label}"><img src="img/aderecos/${name}.svg" alt="${label}"></button>`).join('');
  $('tray-props').addEventListener('click', (e) => {
    const b = e.target.closest('[data-prop]');
    if (!b || !['camera', 'review'].includes(state)) return;
    const existing = placed.find((p) => p.name === b.dataset.prop);
    if (existing) removeProp(existing);
    else addProp(b.dataset.prop, b.title);
  });
  $('prop-smaller').addEventListener('click', () => resize(selected, 1 / 1.12));
  $('prop-bigger').addEventListener('click', () => resize(selected, 1.12));
  $('prop-turn').addEventListener('click', () => { if (selected) { selected.r = (selected.r + 15) % 360; paintProp(selected); } });
  $('prop-remove').addEventListener('click', () => removeProp(selected));
  layer.addEventListener('pointerdown', (e) => { if (e.target === layer) select(null); });

  function syncProps() {
    const on = mode === 'aderecos' && ['camera', 'countdown', 'review'].includes(state);
    layer.hidden = !on;
    $('tray').hidden = !on;
    document.body.classList.toggle('has-tray', on);
    layer.classList.toggle('is-locked', state === 'countdown');
    const fx = mode === 'filtros' && ['camera', 'countdown'].includes(state);
    $('tray-fx').hidden = !fx;
    if (fx) document.body.classList.add('has-tray');
    Filtros.sincronizar(fx);
  }

  // ---------- Face filters ----------
  Filtros.iniciar({ canvas: $('fx'), aviso: $('fx-msg'), fonte: () => ({ el: source(), camera: srcKind === 'camera', cabeca: head() }) });
  const FX_ICON = {
    nenhum: '<circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" stroke-width="4"/><path d="M13 35L35 13" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    cirurgiao: '<path d="M9 20c10-4 20-4 30 0v9c0 9-7 14-15 14S9 38 9 29z" fill="#8fd0e8" stroke="#3d8fb0" stroke-width="2.5"/><path d="M13 27h22M14 33h20" stroke="#3d8fb0" stroke-width="2" stroke-linecap="round"/><path d="M11 17c0-9 6-13 13-13s13 4 13 13z" fill="#2f9f9a" stroke="#166a68" stroke-width="2.5"/>',
    protecao: '<path d="M6 16h36c2 0 4 2 4 5v5c0 6-4 9-9 9h-5c-3 0-5-3-6-5h-4c-1 2-3 5-6 5h-5c-5 0-9-3-9-9v-5c0-3 2-5 4-5z" fill="#cfeeff" stroke="#1b7fb8" stroke-width="3.5" stroke-linejoin="round"/>',
    plantao: '<circle cx="24" cy="13" r="10" fill="#d7e2ee" stroke="#55657a" stroke-width="3"/><circle cx="24" cy="13" r="2.5" fill="#27303c"/><path d="M12 26c0 10 5 13 12 13s12-3 12-13" fill="none" stroke="#27303c" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="41" r="4.5" fill="#cfd8e3" stroke="#55657a" stroke-width="2.5"/>',
    coracao: '<path d="M24 41C10 31 6 23 6 17c0-6 4-10 9-10 4 0 7 2 9 5 2-3 5-5 9-5 5 0 9 4 9 10 0 6-4 14-18 24z" fill="#ff4d6d" stroke="#b0183a" stroke-width="2.5" stroke-linejoin="round"/>',
    nariz: '<circle cx="24" cy="24" r="14" fill="#e11d2e" stroke="#8f0d1a" stroke-width="2.5"/><ellipse cx="19" cy="18" rx="4" ry="2.5" fill="#fff" opacity=".85" transform="rotate(-30 19 18)"/>',
  };
  $('tray-filtros').innerHTML = Filtros.LISTA.map(([name, label]) => `<button type="button" class="tray__prop tray__prop--fx" data-fx="${name}" aria-pressed="false"><svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">${FX_ICON[name]}</svg><span>${label}</span></button>`).join('');
  function setFilter(name) {
    Filtros.escolher(name);
    Demo.session.set('fx', Filtros.atual);
    $('tray-filtros').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fx === Filtros.atual)));
  }
  $('tray-filtros').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fx]');
    if (b && state === 'camera') setFilter(b.dataset.fx);
  });
  setFilter(Demo.session.get('fx') || 'cirurgiao');

  function clearProps() {
    placed.forEach((p) => p.el.remove());
    placed = [];
    select(null);
    updateTray();
  }

  // ---------- Shooting ----------
  const POSES = {
    gif: [[1, 0, 0], [1.06, -4, -30], [1.12, 3, 24], [1.04, 6, -12]],
    tirinha: [[1, 0, 0], [1.12, -6, -70], [1.06, 7, 70]],
  };
  function pose(i) {
    if (srcKind !== 'sample' || !POSES[mode]) return [1, 0, 0];
    return POSES[mode][i % POSES[mode].length];
  }
  function showPose(p) {
    if (srcKind !== 'sample') return;
    const [zoom, deg, dx] = p;
    sample.style.transform = `translateX(${(dx / 1280) * 100}%) rotate(${deg}deg) scale(${-zoom}, ${zoom})`;
  }

  function tick(n, id) {
    return new Promise((resolve) => {
      let left = n;
      const paint = () => {
        $('count-n').textContent = left;
        count.dataset.n = left;
        replay(count, 'tick');
        replay(stage, 'beat');
        live.textContent = t('count.say', { n: left });
      };
      paint();
      const step = () => {
        if (id !== runId) { resolve(false); return; }
        left -= 1;
        if (left > 0) { paint(); setTimeout(step, 1000); return; }
        stage.classList.remove('beat');
        resolve(true);
      };
      setTimeout(step, 1000);
    });
  }

  function flash(last) {
    replay($('flash'), 'go');
    replay(stage, 'kick');
    if (last && t('snap.word')) replay($('snap'), 'go');
  }

  async function shoot() {
    if (state !== 'camera' || $('shoot').disabled) return;
    const total = SHOTS[mode];
    const id = ++runId;
    shots = [];
    select(null);
    setState('countdown');
    for (let i = 0; i < total; i += 1) {
      $('burst').textContent = `Foto ${i + 1} de ${total}`;
      $('count-lead').textContent = total === 1 ? t('count.lead')
        : mode === 'gif' ? 'Depois do 1 saem 4 fotos seguidas. Mude a pose entre elas!'
        : `Foto ${i + 1} de ${total}. Cada foto tem a sua contagem.`;
      count.hidden = false;
      if (mode === 'gif' && i > 0) {
        count.hidden = true;
        showPose(pose(i));
        await wait(700);
        if (id !== runId) return;
      } else {
        showPose(pose(i));
        const ok = await tick(3, id);
        if (!ok) return;
      }
      const shot = Compor.shot(source(), pose(i));
      shots.push(mode === 'filtros' ? Filtros.aplicar(shot) : shot);
      flash(i === total - 1);
      if (i < total - 1 && mode !== 'gif') await wait(700);
    }
    if (id !== runId) return;
    sample.style.transform = '';
    await framesReady;
    if (id !== runId) return;
    buildReview();
  }

  function stopGif() {
    clearInterval(gifTimer);
    gifTimer = 0;
  }

  function buildReview() {
    const frame = activeFrame();
    const ctx = canvas.getContext('2d');
    if (mode === 'gif') {
      const list = shots.map((s) => Compor.framed(s, frame));
      review = { frames: list };
      const order = [0, 1, 2, 3, 2, 1];
      let i = 0;
      ctx.drawImage(list[0], 0, 0);
      stopGif();
      gifTimer = setInterval(() => { i = (i + 1) % order.length; ctx.drawImage(list[order[i]], 0, 0); }, 220);
    } else if (mode === 'tirinha') {
      review = { canvas: Compor.collage(shots, frame, themeName) };
      ctx.drawImage(review.canvas, 0, 0);
    } else if (mode === 'aderecos') {
      review = { canvas: shots[0] }; // props stay live on top until the photo is kept
      ctx.drawImage(shots[0], 0, 0);
    } else {
      review = { canvas: Compor.framed(shots[0], frame) };
      ctx.drawImage(review.canvas, 0, 0);
    }
    const masked = mask(guest.email);
    $('review-lead').textContent = mode === 'aderecos'
      ? 'Ainda dá para arrastar, aumentar ou tirar os adereços. Eles entram na foto quando você tocar em "Usar esta foto".'
      : mode === 'gif' ? `Estas 4 fotos viram um GIF. Na cabine real ele iria para ${masked}.`
        : `Na cabine real é esta foto que vai para ${masked}.`;
    setState('review');
    replay(canvas, 'develop');
  }

  async function keep() {
    if (state !== 'review') return;
    const id = runId;
    stopGif();
    setState('sending');
    await wait(60); // let the spinner paint before the heavier work
    const frame = activeFrame();
    const slug = theme.slug;
    outputs = [];
    let wall = null;
    if (mode === 'gif') {
      const small = review.frames.map((f) => Compor.scaled(f, 480));
      const gifBlob = Compor.gif([0, 1, 2, 3, 2, 1].map((i) => small[i]), 22);
      const stripBlob = await Demo.toBlob(Compor.strip(review.frames, themeName, theme.event, 'GIF da cabine'), 'image/jpeg', 0.9);
      outputs.push(['Baixar o GIF', gifBlob, `${slug}-gif.gif`, 'download'], ['Baixar a tirinha das 4 fotos', stripBlob, `${slug}-tirinha-gif.jpg`, 'image']);
      wall = gifBlob;
      canvas.getContext('2d').drawImage(review.frames[0], 0, 0);
    } else if (mode === 'tirinha') {
      const stripBlob = await Demo.toBlob(Compor.strip(shots.map((s) => Compor.scaled(s, 640)), themeName, theme.event, 'Tirinha da cabine'), 'image/jpeg', 0.9);
      outputs.push(['Baixar a tirinha', stripBlob, `${slug}-tirinha.jpg`, 'download']);
      wall = await Demo.toBlob(Compor.scaled(review.canvas, 960), 'image/jpeg', 0.85);
    } else {
      const props = mode === 'aderecos' ? placed.map((p) => ({ img: propImages[p.name], x: p.x, y: p.y, w: p.w, r: p.r })) : [];
      const final = Compor.framed(shots[0], frame, props);
      canvas.getContext('2d').drawImage(final, 0, 0);
      const photo = await Demo.toBlob(final, 'image/jpeg', 0.92);
      outputs.push(['Baixar a foto', photo, `${slug}-foto.jpg`, 'download']);
      wall = await Demo.toBlob(Compor.scaled(final, 960), 'image/jpeg', 0.85);
    }
    if (guest.wall && wall) {
      await Demo.store.put({
        id: `foto-${Date.now()}`, theme: themeName, kind: mode, blob: wall, status: 'pending', by: 'none',
        code: guest.code, source: 'kiosk', createdAt: Date.now(),
      });
      Demo.notify('photos');
    }
    await wait(700);
    if (id !== runId || state !== 'sending') return;
    showSent();
  }

  function showSent() {
    $('downloads').innerHTML = '';
    outputs.forEach(([label, blob, filename, iconName], i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn${i === 0 ? ' btn--primary' : ''}`;
      b.dataset.download = filename;
      b.innerHTML = `${Demo.icon(iconName)}<span></span>`;
      b.querySelector('span').textContent = label;
      b.disabled = !blob;
      b.addEventListener('click', () => Demo.save(blob, filename));
      $('downloads').append(b);
    });
    $('sent-lead').textContent = `Na cabine real ela chega no e-mail ${mask(guest.email)} em menos de um minuto. Nesta demonstração nada sai do navegador: baixe aqui.`;
    $('sent-wall').textContent = guest.wall
      ? `Ela entrou na fila do telão. Aprove na Moderação (PIN ${Demo.PIN}) e veja no Mural.`
      : 'Você não marcou a opção do telão, então esta foto não vai para o mural.';
    setState('sent');
  }

  function retake() {
    runId += 1;
    stopGif();
    setState('camera');
    $('shoot').disabled = srcKind === 'camera' ? !video.videoWidth : false;
    if (srcKind === 'camera' && !stream) startCamera();
  }

  function leave() {
    runId += 1;
    stopGif();
    stopCamera();
    clearProps();
    eggSecret = false;
    srcKind = 'camera';
    guest = null;
    Demo.session.remove('guest');
    $('reg-form').reset();
    $('erros').hidden = true;
    fieldError('name', '');
    fieldError('email', '');
    state = '';
    show('attract');
  }

  // ---------- Wiring ----------
  document.querySelectorAll('input[name="mode"]').forEach((input) => input.addEventListener('change', () => setMode(input.value)));
  $('shoot').addEventListener('click', shoot);
  $('use-sample').addEventListener('click', useSample);
  $('nocam-sample').addEventListener('click', useSample);
  $('cam-retry').addEventListener('click', startCamera);
  $('use-camera').addEventListener('click', startCamera);
  $('next-sample').addEventListener('click', () => {
    sampleVariant = (sampleVariant + 1) % 8;
    sample.src = `img/pessoas/${themeName}-${sampleVariant}.svg`;
  });
  $('retake').addEventListener('click', retake);
  $('keep').addEventListener('click', () => { keep(); });
  $('next-person').addEventListener('click', leave);
  $('restart').addEventListener('click', leave);

  // Easter egg from the real booth: five quick taps on the sticker in the top right corner swap in a hidden frame.
  let cornerTaps = [];
  stage.addEventListener('pointerdown', (e) => {
    if (state !== 'camera' || e.target.closest('.prop')) return;
    const box = stage.getBoundingClientRect();
    if (e.clientX < box.right - box.width * 0.26 || e.clientY > box.top + box.height * 0.3) return;
    const now = performance.now();
    cornerTaps = cornerTaps.filter((time) => now - time < 2500).concat(now);
    if (cornerTaps.length < 5) return;
    cornerTaps = [];
    eggSecret = !eggSecret;
    frameEl.src = frameSrc();
    replay(frameEl, 'swap');
    if (eggSecret) Fx.confetti(e.clientX, e.clientY);
    Fx.toast(eggSecret ? t('egg.frame') : t('egg.frame_off'));
  });

  window.addEventListener('pagehide', stopCamera);

  // A reload in the middle of the flow (or a theme change) brings the guest back to the camera.
  if (guest && guest.name && guest.email) enterBooth();
  else show('attract');
})();
