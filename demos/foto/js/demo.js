// Shared core of the static demo: themes, texts, icons, the photo store (IndexedDB, only in this browser),
// the cross-tab signal (BroadcastChannel with a storage-event fallback) and the fixed demo bar.
// Nothing here talks to a server: every photo stays in this browser.
const Demo = (() => {
  const PIN = '4827';
  const KEY = 'cabineDemo.';

  const THEMES = {
    vertice: {
      event: 'Congresso Vértice de Cardiologia 2027',
      short: 'Congresso Vértice 2027',
      slug: 'congresso-vertice-2027',
      frame: 'frames/vertice.svg',
      secret: 'frames/vertice-secret.svg',
      copy: {
        'attract.title': 'Leve a sua foto do congresso',
        'attract.lead': 'Uma foto com a moldura do Congresso Vértice, pronta em menos de um minuto. Experimente os filtros de rosto.',
        'cam.title': 'Fique dentro da moldura',
        'review.title': 'Gostou da foto?',
        'wall.title': 'Quem passou pelo estande',
        'snap.word': '',
      },
    },
    arena: {
      event: 'Arena Pop 2027',
      short: 'Arena Pop 2027',
      slug: 'arena-pop-2027',
      frame: 'frames/arena.svg',
      secret: 'frames/arena-secret.svg',
      copy: {
        'attract.title': 'Entre no quadrinho',
        'attract.lead': 'Faça a pose, a capa da Arena Pop entra na foto e ela vai com você para casa. Leva menos de um minuto.',
        'cam.title': 'Faça a sua melhor pose',
        'review.title': 'Ficou épica?',
        'wall.title': 'Galeria da Arena',
        'snap.word': 'Clique!',
      },
    },
    canhamo: {
      event: 'Expo Cânhamo Brasil 2027',
      short: 'Expo Cânhamo 2027',
      slug: 'expo-canhamo-2027',
      frame: 'frames/canhamo.svg',
      secret: 'frames/canhamo-secret.svg',
      copy: {
        'attract.title': 'Leve um retrato da feira',
        'attract.lead': 'Um retrato com a moldura da Expo Cânhamo Brasil, pronto em menos de um minuto.',
        'attract.privacy': 'Feira de negócios para maiores de 18 anos. Usamos seu nome e e-mail só para entregar a foto.',
        'cam.title': 'Fique dentro da moldura',
        'review.title': 'Gostou do retrato?',
        'wall.title': 'Retratos da feira',
        'snap.word': '',
      },
    },
  };

  const TEXT = {
    'app.title': 'Cabine de foto',
    'step.1': 'Cadastro',
    'step.2': 'Foto',
    'step.3': 'Entrega',
    'action.restart': 'Recomeçar',
    'attract.title': 'Leve a sua foto do evento para casa',
    'attract.lead': 'Você posa, a moldura do evento entra na foto e ela vai com você. Leva menos de um minuto.',
    'attract.start': 'Tocar para começar',
    'attract.privacy': 'Usamos seu nome e e-mail só para entregar a foto.',
    'attract.photo_alt': 'Exemplo ilustrado de foto com a moldura do evento',
    'reg.title': 'Para onde enviamos a foto?',
    'reg.name': 'Nome',
    'reg.email': 'E-mail',
    'reg.state': 'Estado',
    'reg.optional': 'opcional',
    'reg.required': 'obrigatório',
    'reg.state_none': 'Prefiro não dizer',
    'reg.consents': 'Seus dados e a sua foto',
    'reg.privacy': 'Concordo que meu nome, e-mail e foto sejam usados para me enviar a foto. Posso pedir para apagar tudo quando quiser.',
    'reg.marketing': 'Quero receber novidades do organizador por e-mail.',
    'reg.wall': 'Quero que a minha foto apareça no telão do estande, sem o meu nome.',
    'reg.wall_off': 'Uma pessoa da equipe aprova cada foto antes de ela aparecer.',
    'reg.submit': 'Continuar para a foto',
    'reg.errors': 'Falta acertar {n} item(ns):',
    'err.name': 'Escreva o seu nome (até 80 letras).',
    'err.email': 'Escreva um e-mail válido, como nome@exemplo.com.',
    'err.privacy': 'Marque a primeira caixa para podermos enviar a sua foto.',
    'booth.hello': 'Olá, {name}.',
    'cam.title': 'Fique dentro da moldura',
    'cam.lead': 'Escolha a interação e toque no botão. A contagem dá 3 segundos para a pose.',
    'cam.shoot': 'Tirar foto',
    'cam.starting': 'Ligando a câmera',
    'count.title': 'Olhe para a câmera',
    'count.lead': 'A foto sai quando a contagem chegar a zero.',
    'count.say': 'Foto em {n}',
    'review.title': 'Ficou boa?',
    'review.retake': 'Tirar outra',
    'sent.title': 'Foto pronta',
    'sent.next': 'Próxima pessoa',
    'nocam.title': 'A câmera não ligou',
    'nocam.retry': 'Tentar ligar de novo',
    'egg.frame': 'Moldura secreta liberada',
    'egg.frame_off': 'Moldura original de volta',
    'egg.attract': 'Você achou um segredo. Agora vá tirar a sua foto!',
    'wall.title': 'Quem passou pelo estande',
    'wall.cta': 'Tire a sua na cabine ao lado',
    'wall.empty': 'As fotos aprovadas aparecem aqui.',
    'wall.empty_lead': 'Tire a sua na cabine, marque a opção do telão e aprove na Moderação.',
    'wall.photo_alt': 'Foto de visitante com a moldura do evento',
    'wall.live': 'Ao vivo',
    'wall.new': 'Acabou de chegar',
    'wall.note': 'Só aparecem fotos de quem autorizou. Sem nomes.',
    'staff.title': 'Área da equipe',
    'staff.pin': 'PIN da equipe',
    'staff.enter': 'Entrar',
    'staff.wrong': 'PIN incorreto. Nesta demonstração o PIN aparece na barra do topo.',
    'staff.logout': 'Sair',
    'mod.title': 'Aprovação do telão',
    'mod.mode': 'Verificação automática',
    'mod.mode_off': 'desligada: a equipe aprova cada foto',
    'mod.all': 'Todas',
    'mod.pending': 'Aguardando',
    'mod.approved': 'No telão',
    'mod.rejected': 'Fora do telão',
    'mod.approve': 'Aprovar',
    'mod.reject': 'Tirar do telão',
    'mod.reject_pending': 'Rejeitar',
    'mod.restore': 'Pôr no telão',
    'mod.by_human': 'Equipe',
    'mod.by_none': 'Ainda sem análise',
    'mod.human_reason': 'Decisão de uma pessoa da equipe.',
    'mod.none_reason': 'Esperando a decisão da equipe.',
    'mod.empty_all': 'Nenhuma foto com autorização para o telão ainda.',
    'mod.empty_pending': 'Nenhuma foto esperando. Tudo em dia.',
    'mod.empty_approved': 'Nenhuma foto aprovada ainda.',
    'mod.empty_rejected': 'Nenhuma foto rejeitada.',
    'mod.photo_alt': 'Foto do código {code}',
    'mod.source_kiosk': 'Cabine',
    'mod.source_photographer': 'Fotógrafo',
    'mod.open_wall': 'Abrir o telão',
  };

  const ICONS = {
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    'camera-off': '<path d="M9.5 5H15l2 3h3v9M17 19H4V8h2"/><path d="M9.6 10.6a3.5 3.5 0 0 0 4.8 4.8"/><path d="M3 3l18 18"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    retake: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>',
    lock: '<path d="M5 11h14v10H5z"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/>',
    wall: '<path d="M3 4h18v12H3z"/><path d="M8 20h8M12 16v4"/>',
    arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    image: '<path d="M4 5h16v14H4z"/><circle cx="9" cy="10" r="2"/><path d="M4 17l5-4 4 3 3-2 4 3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
  };

  function icon(name, size = 28) {
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;
  }

  // Storage helpers that never throw (blocked storage, private windows).
  const local = {
    get(name) { try { return localStorage.getItem(KEY + name); } catch { return null; } },
    set(name, value) { try { localStorage.setItem(KEY + name, value); } catch { /* storage off: keep going */ } },
    remove(name) { try { localStorage.removeItem(KEY + name); } catch { /* ignore */ } },
  };
  const session = {
    get(name) { try { return sessionStorage.getItem(KEY + name); } catch { return null; } },
    set(name, value) { try { sessionStorage.setItem(KEY + name, value); } catch { /* ignore */ } },
    remove(name) { try { sessionStorage.removeItem(KEY + name); } catch { /* ignore */ } },
  };

  // Theme: ?tema=canhamo wins, then the last choice, then the congress theme.
  const asked = new URLSearchParams(location.search).get('tema');
  let themeName = THEMES[asked] ? asked : (THEMES[local.get('theme')] ? local.get('theme') : 'vertice');
  if (THEMES[asked]) local.set('theme', asked);
  const theme = THEMES[themeName];
  document.body.dataset.theme = themeName;

  function t(key, vars = {}) {
    let text = theme.copy[key] ?? TEXT[key] ?? key;
    for (const [name, value] of Object.entries(vars)) text = text.split(`{${name}}`).join(String(value));
    return text;
  }

  // Fills every [data-t] element with its text.
  function fill(root = document) {
    root.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    root.querySelectorAll('[data-icon]').forEach((el) => {
      if (!el.querySelector(':scope > svg.icon')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon, Number(el.dataset.size) || 28));
    });
  }

  // ---------- Photo store ----------
  // Records: { id, theme, kind, blob | url, status: pending|approved|rejected, by: human|none, code, source, createdAt }
  const memory = new Map(); // used only when IndexedDB is not available
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        if (!('indexedDB' in window)) { resolve(null); return; }
        const req = indexedDB.open('cabine-demo', 1);
        req.onupgradeneeded = () => { req.result.createObjectStore('fotos', { keyPath: 'id' }); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = (e) => { e.preventDefault(); resolve(null); };
        req.onblocked = () => resolve(null);
      } catch { resolve(null); }
    });
    return dbPromise;
  }

  async function tx(mode, work) {
    const db = await openDb();
    if (!db) return work(null);
    return new Promise((resolve) => {
      try {
        const transaction = db.transaction('fotos', mode);
        const store = transaction.objectStore('fotos');
        let result;
        Promise.resolve(work(store)).then((r) => { result = r; });
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = (e) => { e.preventDefault(); resolve(undefined); };
        transaction.onabort = () => resolve(undefined);
      } catch { resolve(work(null)); }
    });
  }

  const request = (req) => new Promise((resolve) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = (e) => { e.preventDefault(); resolve(undefined); };
  });

  const store = {
    async all() {
      const list = await tx('readonly', (s) => (s ? request(s.getAll()) : [...memory.values()]));
      return Array.isArray(list) ? list : [];
    },
    async put(record) {
      await tx('readwrite', (s) => { if (s) s.put(record); else memory.set(record.id, record); });
    },
    async update(id, patch) {
      const list = await store.all();
      const record = list.find((r) => r.id === id);
      if (!record) return;
      await store.put({ ...record, ...patch });
    },
    async clear() {
      await tx('readwrite', (s) => { if (s) s.clear(); else memory.clear(); });
    },
  };

  // Sample photos for the wall and the queue, so the demo is never empty. Drawn people, made-up codes.
  const SEED = [
    ['approved', 'human', 'KM47', 'kiosk', 52], ['approved', 'human', 'R2TX', 'photographer', 44],
    ['approved', 'human', 'B8QF', 'kiosk', 37], ['approved', 'human', 'HS3N', 'kiosk', 30],
    ['approved', 'human', 'LM6P', 'photographer', 24], ['rejected', 'human', 'CV9D', 'kiosk', 18],
    ['pending', 'none', 'TW4J', 'kiosk', 9], ['pending', 'none', 'NP7E', 'kiosk', 4],
  ];

  async function ensureSeed() {
    const now = Date.now();
    const list = await store.all();
    const have = new Set(list.map((r) => r.id));
    for (const name of Object.keys(THEMES)) {
      for (const [i, [status, by, code, source, minutes]] of SEED.entries()) {
        const id = `exemplo-${name}-${i}`;
        if (have.has(id)) continue;
        await store.put({ id, theme: name, kind: 'foto', url: `img/mural/${name}-${i}.jpg`, status, by, code, source, createdAt: now - minutes * 60000 });
      }
    }
  }

  // Object URLs for stored blobs, made once per record.
  const urls = new Map();
  function srcOf(record) {
    if (record.url) return record.url;
    if (!record.blob) return '';
    if (!urls.has(record.id)) urls.set(record.id, URL.createObjectURL(record.blob));
    return urls.get(record.id);
  }
  function forget(id) {
    if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); }
  }

  // ---------- Cross-tab signal ----------
  const listeners = [];
  let channel = null;
  try { if ('BroadcastChannel' in window) channel = new BroadcastChannel('cabine-demo'); } catch { channel = null; }
  const emit = (msg) => listeners.forEach((fn) => { try { fn(msg); } catch (err) { console.warn(err); } });
  if (channel) channel.onmessage = (e) => emit(e.data);
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY + 'ping' || !e.newValue || channel) return;
    try { emit(JSON.parse(e.newValue).msg); } catch { /* ignore */ }
  });
  function notify(type) {
    const msg = { type, at: Date.now() };
    try { if (channel) channel.postMessage(msg); } catch { /* ignore */ }
    local.set('ping', JSON.stringify({ msg, r: Math.random() }));
  }
  function onChange(fn) { listeners.push(fn); }

  // Other tabs follow a theme change or a demo restart.
  onChange((msg) => {
    if (msg.type === 'theme' || msg.type === 'reset') location.reload();
  });

  async function restart() {
    await store.clear();
    urls.forEach((url) => URL.revokeObjectURL(url));
    urls.clear();
    ['guest', 'staff', 'mode'].forEach((name) => session.remove(name));
    notify('reset');
    location.href = 'index.html';
  }

  function setTheme(name) {
    if (!THEMES[name] || name === themeName) return;
    local.set('theme', name);
    notify('theme');
    const url = new URL(location.href);
    url.searchParams.delete('tema');
    location.replace(url.href);
  }

  // ---------- Demo bar ----------
  function bar(current) {
    const links = [['cabine', 'index.html', 'Cabine', 'demo-cabine'], ['mural', 'mural.html', 'Mural', 'demo-mural'], ['moderacao', 'moderacao.html', 'Moderação', 'demo-moderacao']];
    const el = document.createElement('div');
    el.className = 'demo-bar';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Barra da demonstração');
    el.innerHTML = `
      <p class="demo-bar__note">${icon('shield', 18)}<span><b>Demonstração:</b> fotos ficam só neste navegador</span></p>
      <nav class="demo-bar__nav" aria-label="Telas da demonstração">
        ${links.map(([id, href, label, target]) => `<a href="${href}" target="${target}"${id === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
      </nav>
      <p class="demo-bar__pin">PIN da equipe: <b>${PIN}</b></p>
      <label class="demo-bar__theme"><span>Tema</span>
        <select id="demo-theme">
          ${Object.entries(THEMES).map(([name, th]) => `<option value="${name}"${name === themeName ? ' selected' : ''}>${th.short}</option>`).join('')}
        </select>
      </label>
      <button type="button" class="demo-bar__reset" id="demo-reset">${icon('retake', 18)}Recomeçar demo</button>`;
    document.body.prepend(el);
    el.querySelector('#demo-theme').addEventListener('change', (e) => setTheme(e.target.value));
    el.querySelector('#demo-reset').addEventListener('click', () => { restart(); });
    const size = () => document.documentElement.style.setProperty('--demo', `${el.offsetHeight}px`);
    size();
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(el);
    else window.addEventListener('resize', size);
    // Named tabs: the bar links reuse the same tab for each screen.
    window.name = `demo-${current}`;
  }

  // ---------- Small helpers ----------
  function save(blob, filename) {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  const toBlob = (canvas, type = 'image/jpeg', quality = 0.9) => new Promise((resolve) => {
    try { canvas.toBlob((b) => resolve(b), type, quality); } catch { resolve(null); }
  });

  const loadImage = (src) => new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

  const clock = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  // Logs anything unexpected as a warning, so a surprise never turns into an unhandled rejection.
  window.addEventListener('unhandledrejection', (e) => { e.preventDefault(); console.warn('Demo:', e.reason); });

  return { PIN, THEMES, theme, themeName, t, fill, icon, local, session, store, ensureSeed, srcOf, forget, notify, onChange, bar, restart, save, toBlob, loadImage, clock };
})();

// Confetti and a short toast, from the real app (fx.js). Both ignore touch and respect reduced motion.
const Fx = (() => {
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function confetti(x, y) {
    if (calm()) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    document.body.append(canvas);
    const ctx = canvas.getContext('2d');
    const colors = getComputedStyle(document.body).getPropertyValue('--confetti').split(',').map((c) => c.trim());
    const parts = Array.from({ length: 110 }, (_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 250 + Math.random() * 750;
      return {
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 380,
        w: 8 + Math.random() * 10, h: 5 + Math.random() * 6,
        spin: Math.random() * 6, vspin: (Math.random() - 0.5) * 14, color: colors[i % colors.length],
      };
    });
    const life = 2;
    let last = performance.now();
    let age = 0;
    requestAnimationFrame(function step(now) {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      age += dt;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = Math.max(0, Math.min(1, (life - age) * 2));
      for (const p of parts) {
        p.vy += 1500 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.spin += p.vspin * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.spin * 1.3)) + 1);
        ctx.restore();
      }
      if (age < life) requestAnimationFrame(step); else canvas.remove();
    });
  }

  function toast(text) {
    document.querySelector('.toast')?.remove();
    const el = document.createElement('p');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = text;
    document.body.append(el);
    setTimeout(() => el.remove(), 3600);
  }

  return { calm, confetti, toast };
})();
