// Kiosk screens of the demo. A browser-only port of public/*.php and public/app.js
// of the real app: same markup, same CSS, same rules, with core.js in place of the server.
(function () {
  'use strict';

  var D = window.Demo;
  var S = D.SETTINGS;
  var root = document.documentElement;
  var body = document.body;
  var page = root.getAttribute('data-page');
  var deck = D.pageTheme;
  var TH = D.THEMES[deck];
  var pixel = deck === 'pixel';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var calm = reduce;
  var EASE_OUT = 'cubic-bezier(.23, 1, .32, 1)';

  // ---- helpers ------------------------------------------------------------------
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var PATHS = {
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    pairs: '<rect x="3" y="6" width="11" height="14" rx="2"/><path d="M8 6V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3.5 3.5 0 0 0 3.6 4M16 6h3.5a3.5 3.5 0 0 1-3.6 4M12 14v4M8 20h8"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-5.5 8-5.5s6.5 1.5 8 5.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    repeat: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>',
    chart: '<path d="M4 20V4M4 20h16M9 16v-5M13.5 16V8M18 16v-8"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    logout: '<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>'
  };
  function icon(name, size) {
    size = size || 24;
    return '<svg class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor"' +
      ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + PATHS[name] + '</svg>';
  }
  function clockText(seconds) { return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'); }
  function decimal(n) { return String(n).replace('.', ','); }
  function go(url) { window.location.href = url; }
  function faceHtml(card) {
    return '<img src="' + esc(card.image) + '" alt=""><span class="card-title">' + esc(card.title) + '</span>';
  }
  function firstName(game, db) {
    var p = D.findPlayer(db, game.playerId);
    return D.Game.maskName(p ? p.name : '').split(' ')[0];
  }

  // ---- demo bar (not part of the real app) ----------------------------------------
  function demoBar() {
    var links = [['index.html', 'Jogo', ['index', 'cadastro', 'jogo', 'resultado']], ['ranking.html', 'Ranking', ['ranking']], ['equipe.html', 'Painel da equipe', ['equipe']]];
    return '<div class="dbar" role="region" aria-label="Barra da demonstração">' +
      '<p class="dbar-note"><strong>Demonstração:</strong> dados fictícios, ficam só neste navegador</p>' +
      '<nav class="dbar-links" aria-label="Telas da demonstração">' + links.map(function (l) {
        return '<a href="' + l[0] + '"' + (l[2].indexOf(page) !== -1 ? ' aria-current="page"' : '') + '>' + l[1] + '</a>';
      }).join('') + '</nav>' +
      '<span class="dbar-pin">PIN da equipe: <b>' + S.pin + '</b></span>' +
      '<div class="dbar-theme" role="group" aria-label="Evento"' + (Object.keys(D.THEMES).length < 2 ? ' hidden' : '') + '>' + Object.keys(D.THEMES).map(function (k) {
        return '<button type="button" data-theme-key="' + k + '" aria-pressed="' + (k === deck) + '">' + esc(D.THEMES[k].label) + '</button>';
      }).join('') + '</div>' +
      '<button type="button" class="dbar-reset" id="dbar-reset">Recomeçar demo</button></div>';
  }
  function wireDemoBar() {
    var bar = document.querySelector('.dbar');
    var sync = function () { root.style.setProperty('--dbar-h', bar.offsetHeight + 'px'); };
    sync();
    window.addEventListener('resize', sync);
    bar.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-theme-key]');
      if (btn) {
        if (btn.dataset.themeKey === deck) { return; }
        D.setTheme(btn.dataset.themeKey);
        // A game belongs to its event: switching sends the kiosk back to the start.
        if (page === 'jogo' || page === 'resultado') { go('index.html'); } else { window.location.reload(); }
        return;
      }
      if (event.target.closest('#dbar-reset')) {
        D.reset();
        go('index.html');
      }
    });
  }

  function header(right) {
    return '<header class="bar"><div class="brand"><strong>' + esc(TH.event) + '</strong><span>' + esc(TH.host) + '</span></div>' + (right || '') + '</header>';
  }
  var IDLE = '<div class="idle" id="idle" role="alertdialog" aria-modal="true" aria-labelledby="idle-title" hidden>' +
    '<div class="idle-box"><h2 id="idle-title">Ainda está aí?</h2>' +
    '<p>O jogo volta para o início em <strong id="idle-count">10</strong> segundos.</p>' +
    '<button type="button" class="btn btn-primary" id="idle-stay">Continuar jogando</button></div></div>';

  function mount(headerRight, main, idle) {
    body.innerHTML = demoBar() + header(headerRight) + main + IDLE;
    if (idle) { body.dataset.idle = String(S.idleSeconds); }
    wireDemoBar();
  }

  // Changes made in another tab (a game ends, the theme changes, the demo restarts).
  function onOtherTab(callback) {
    window.addEventListener('storage', function (event) {
      if (event.key === null || event.key === D.KEY) { callback(); }
    });
  }
  function themeChanged() { return D.load().theme !== deck; }

  function toast(text) {
    var el = document.createElement('p');
    el.className = 'toast is-out';
    el.setAttribute('role', 'status');
    el.textContent = text;
    body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove('is-out'); }); });
    setTimeout(function () { el.classList.add('is-out'); }, 3200);
    setTimeout(function () { el.remove(); }, 3600);
  }
  function bump(el) {
    if (calm || !el || !el.animate) { return; }
    el.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 320, easing: EASE_OUT });
  }
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- particles: match bursts and the win confetti ----------------------------------
  var fx = (function () {
    var canvas = null;
    var ctx = null;
    var parts = [];
    var running = false;
    var rand = seeded(27);
    var colors = pixel ? ['#39ff88', '#3de0ff', '#ff3d9a', '#ffd23f', '#eef3ff'] : ['#c2703f', '#d9a441', '#0f4c45', '#e9b9a0', '#b9a3dc', '#8fcdb9'];
    function size() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
    function ensure() {
      if (canvas) { return; }
      canvas = document.createElement('canvas');
      canvas.id = 'fx';
      canvas.setAttribute('aria-hidden', 'true');
      body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      size();
      window.addEventListener('resize', function () { size(); draw(); });
    }
    function advance() {
      parts = parts.filter(function (p) {
        p.vy += p.g; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.spin += p.turn; p.life -= 1;
        return p.life > 0 && p.y < canvas.height + 40;
      });
    }
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach(function (p) {
        ctx.globalAlpha = Math.min(1, p.life / 24);
        ctx.fillStyle = p.color;
        if (pixel) {
          ctx.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, p.size, p.size);
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.spin);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.6, p.size * (p.petal ? 0.28 : 0.6), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
      ctx.globalAlpha = 1;
    }
    function loop() {
      advance();
      draw();
      if (parts.length) { requestAnimationFrame(loop); } else { running = false; }
    }
    return {
      burst: function (x, y, count, o) {
        if (reduce) { return; }
        ensure();
        o = o || {};
        for (var i = 0; i < count; i++) {
          var angle = (o.angle === undefined ? -Math.PI / 2 : o.angle) + (rand() - 0.5) * (o.spread === undefined ? Math.PI * 2 : o.spread);
          var speed = (o.speed || 6) * (0.45 + rand() * 0.75);
          parts.push({
            x: x + (rand() - 0.5) * (o.width || 0), y: y,
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            g: o.gravity === undefined ? 0.22 : o.gravity,
            size: pixel ? (rand() < 0.4 ? 12 : 8) : 5 + rand() * 7,
            petal: rand() < 0.6, spin: rand() * 6, turn: (rand() - 0.5) * 0.3,
            color: colors[Math.floor(rand() * colors.length)],
            life: (o.life || 50) * (0.7 + rand() * 0.6)
          });
        }
        if (!running) { running = true; requestAnimationFrame(loop); }
      }
    };
  })();

  function confetti() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    fx.burst(w * 0.08, h + 10, 70, { angle: -Math.PI * 0.36, spread: 0.7, speed: 26, gravity: 0.34, life: 150 });
    fx.burst(w * 0.92, h + 10, 70, { angle: -Math.PI * 0.64, spread: 0.7, speed: 26, gravity: 0.34, life: 150 });
  }

  // ================================================================================
  // Start screen (index.php)
  // ================================================================================
  function rankListHtml(db) {
    var top = D.leaderboard(db, deck, 3);
    if (!top.length) { return '<p>Ninguém jogou hoje ainda. O primeiro lugar está livre.</p>'; }
    return '<ol>' + top.map(function (row, i) {
      return '<li><span class="pos">' + (i + 1) + 'º</span><span class="who">' + esc(row.name) + '</span><span class="pts">' + row.score + ' pts</span></li>';
    }).join('') + '</ol>';
  }

  function pageAttract() {
    D.abandonCurrent();
    var db = D.load();
    var cards = D.CARDS[deck].slice(0, 2);
    var fan = '<span class="card fan-a"><span class="card-inner"><span class="card-back"><span class="card-num">1</span></span><span class="card-face"></span></span></span>' +
      cards.map(function (card, i) {
        return '<span class="card is-open fan-' + (i === 0 ? 'b' : 'c') + '"><span class="card-inner"><span class="card-back"><span class="card-num">' + (i + 2) + '</span></span><span class="card-face">' + faceHtml(card) + '</span></span></span>';
      }).join('') +
      '<span class="card fan-d"><span class="card-inner"><span class="card-back"><span class="card-num">4</span></span><span class="card-face"></span></span></span>';

    mount('', '<main class="attract">' +
      '<div class="attract-copy"><h1>' + esc(TH.headline) + '</h1><p class="lead">' + esc(TH.pitch) + '</p>' +
      '<a class="btn btn-primary btn-xl" href="cadastro.html">' + icon('play', 32) + 'Toque para jogar</a></div>' +
      '<div class="attract-stage" aria-hidden="true"><div class="fan" id="fan">' + fan + '</div></div>' +
      '<section class="attract-rank" aria-labelledby="rank-title"><h2 id="rank-title">' + icon('trophy', 28) + 'Melhores de hoje</h2>' +
      '<div class="rank-slot" id="rank-slot">' + rankListHtml(db) + '</div>' +
      '<a class="btn btn-quiet" href="ranking.html">Ver o ranking de hoje' + icon('arrow') + '</a></section></main>', false);

    onOtherTab(function () {
      if (themeChanged()) { window.location.reload(); return; }
      document.getElementById('rank-slot').innerHTML = rankListHtml(D.load());
    });
    background();
    secretCode();
  }

  // The start screen paints its own moving background, which answers to the pointer.
  function background() {
    var canvas = document.createElement('canvas');
    canvas.id = 'bg';
    canvas.setAttribute('aria-hidden', 'true');
    body.insertBefore(canvas, body.firstChild);
    var ctx = canvas.getContext('2d');
    var fan = document.getElementById('fan');
    var rand = seeded(2027);
    var w = 0;
    var h = 0;
    var pointer = { x: 0, y: 0, at: -1e9 };
    var soft = { x: 0, y: 0 };
    var ripples = [];
    var CELL = 32;
    var cols = 0;
    var rows = 0;
    var energy = new Float32Array(0);
    var stars = [];
    var blobs = [
      { c: '246, 201, 168', x: 0.86, y: 0.10, r: 0.46, sp: 0.21, ph: 0.0 },
      { c: '191, 230, 216', x: 0.08, y: 0.92, r: 0.50, sp: 0.17, ph: 1.7 },
      { c: '217, 200, 240', x: 0.62, y: 0.96, r: 0.40, sp: 0.26, ph: 3.1 },
      { c: '243, 226, 169', x: 0.40, y: 0.02, r: 0.30, sp: 0.19, ph: 4.4 }
    ];
    function size() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      cols = Math.ceil(w / CELL);
      rows = Math.ceil(h / CELL);
      energy = new Float32Array(cols * rows);
      stars = [];
      for (var i = 0; i < 40; i++) {
        stars.push({ x: Math.floor(rand() * w / 4) * 4, y: rand() * h, v: 18 + rand() * 60, c: rand() < 0.5 ? '#3de0ff' : '#eef3ff' });
      }
    }
    function target(now) {
      if (now - pointer.at < 2600) { return pointer; }
      var t = now / 1000;
      return { x: w * (0.56 + 0.34 * Math.sin(t * 0.45)), y: h * (0.46 + 0.3 * Math.sin(t * 0.7 + 1)) };
    }
    function paint(color, x, y, r, alpha) {
      if (!(r > 0)) { return; }
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + color + ', ' + alpha + ')');
      g.addColorStop(1, 'rgba(' + color + ', 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function drawAurora(now) {
      var t = now / 1000;
      var unit = Math.max(w, h);
      ctx.clearRect(0, 0, w, h);
      blobs.forEach(function (b) {
        paint(b.c, w * (b.x + 0.09 * Math.sin(t * b.sp + b.ph)), h * (b.y + 0.11 * Math.cos(t * b.sp * 1.3 + b.ph)), unit * b.r, 0.8);
      });
      paint('250, 206, 150', soft.x, soft.y, unit * 0.2, 0.7);
      paint('255, 250, 240', soft.x, soft.y, unit * 0.07, 0.9);
      ripples.forEach(function (r) {
        var p = (now - r.at) / 1100;
        [0, 0.18].forEach(function (lag) {
          var q = p - lag;
          if (q <= 0 || q >= 1) { return; }
          ctx.beginPath();
          ctx.arc(r.x, r.y, 20 + 300 * (1 - Math.pow(1 - q, 3)), 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(164, 80, 44, ' + (0.55 * (1 - q)) + ')';
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      });
    }
    var NEON = ['57, 255, 136', '61, 224, 255', '255, 61, 154'];
    function drawPixel(now, dt) {
      var i;
      for (i = 0; i < energy.length; i++) { energy[i] *= 0.93; }
      var px = soft.x / CELL;
      var py = soft.y / CELL;
      for (var cy = Math.max(0, Math.floor(py - 3)); cy < Math.min(rows, py + 3); cy++) {
        for (var cx = Math.max(0, Math.floor(px - 3)); cx < Math.min(cols, px + 3); cx++) {
          var d = Math.hypot(cx + 0.5 - px, cy + 0.5 - py);
          if (d < 2.4) { energy[cy * cols + cx] = Math.max(energy[cy * cols + cx], 1 - d / 2.4); }
        }
      }
      ripples.forEach(function (r) {
        var radius = (now - r.at) * 0.016;
        for (var y = 0; y < rows; y++) {
          for (var x = 0; x < cols; x++) {
            var dist = Math.max(Math.abs(x + 0.5 - r.x / CELL), Math.abs(y + 0.5 - r.y / CELL));
            if (Math.abs(dist - radius) < 0.5) { energy[y * cols + x] = 1; }
          }
        }
      });
      if (energy.length) {
        for (i = 0; i < 2; i++) { energy[Math.floor(rand() * energy.length)] = 0.7; }
      }
      ctx.clearRect(0, 0, w, h);
      for (i = 0; i < energy.length; i++) {
        var e = energy[i];
        if (e < 0.03) { continue; }
        var x0 = (i % cols) * CELL;
        var y0 = Math.floor(i / cols) * CELL;
        var color = NEON[((i % cols) * 7 + Math.floor(i / cols) * 13) % 3];
        ctx.fillStyle = 'rgba(' + color + ', ' + (e * 0.22) + ')';
        ctx.fillRect(x0 + 2, y0 + 2, CELL - 2, CELL - 2);
        if (e > 0.5) {
          ctx.fillStyle = 'rgba(' + color + ', ' + (e * 0.7) + ')';
          ctx.fillRect(x0 + 13, y0 + 13, 8, 8);
        }
      }
      stars.forEach(function (s) {
        s.y = h > 0 ? (s.y + s.v * dt / 1000) % h : 0;
        ctx.fillStyle = s.c;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(s.x, Math.round(s.y / 4) * 4, 4, 4);
      });
      ctx.globalAlpha = 1;
    }
    function frame(now, dt) {
      var goal = target(now);
      soft.x += (goal.x - soft.x) * 0.12;
      soft.y += (goal.y - soft.y) * 0.12;
      ripples = ripples.filter(function (r) { return now - r.at < 1400; });
      if (pixel) { drawPixel(now, dt); } else { drawAurora(now); }
      if (fan && !calm && w > 0 && h > 0) {
        fan.style.transform = 'rotateX(' + ((0.5 - soft.y / h) * 12).toFixed(2) + 'deg) rotateY(' + ((soft.x / w - 0.5) * 16).toFixed(2) + 'deg)';
      }
    }
    function compose() {
      size();
      soft.x = w * 0.7;
      soft.y = h * 0.4;
      ripples = [];
      for (var step = 0; step < 70; step++) {
        if (step === 44) { ripples.push({ x: w * 0.74, y: h * 0.4, at: 4000 + step * 16 }); }
        frame(4000 + step * 16, 16);
      }
    }
    if (calm) {
      compose();
      window.addEventListener('resize', compose);
      return;
    }
    size();
    soft.x = w * 0.7;
    soft.y = h * 0.4;
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', function (event) {
      pointer.x = event.clientX; pointer.y = event.clientY; pointer.at = performance.now();
    }, { passive: true });
    window.addEventListener('pointerdown', function (event) {
      pointer.x = event.clientX; pointer.y = event.clientY; pointer.at = performance.now();
      ripples.push({ x: event.clientX, y: event.clientY, at: performance.now() });
    }, { passive: true });
    var last = performance.now();
    (function loop(now) {
      if (!document.hidden) { frame(now, Math.min(50, now - last)); }
      last = now;
      requestAnimationFrame(loop);
    })(last);
  }

  // A classic sequence, by keyboard or by swipes and taps, unlocks a secret card back.
  function secretCode() {
    var CODE = 'UUDDLRLRTT';
    var typed = '';
    var KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', b: 'T', a: 'T', B: 'T', A: 'T' };
    var start = null;
    function feed(token) {
      typed = (typed + token).slice(-CODE.length);
      if (typed !== CODE || root.classList.contains('has-secret')) { return; }
      D.setTab({ secret: 1 });
      root.classList.add('has-secret');
      toast('Verso secreto liberado para a próxima partida.');
      fx.burst(window.innerWidth * 0.72, window.innerHeight * 0.45, 60, { speed: 9, life: 70 });
    }
    document.addEventListener('keydown', function (event) { if (KEYS[event.key]) { feed(KEYS[event.key]); } });
    document.addEventListener('pointerdown', function (event) {
      start = event.target.closest('a, button, .dbar') ? null : { x: event.clientX, y: event.clientY };
    });
    document.addEventListener('pointerup', function (event) {
      if (!start) { return; }
      var dx = event.clientX - start.x;
      var dy = event.clientY - start.y;
      start = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) { feed('T'); return; }
      feed(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    });
  }

  // ================================================================================
  // Sign-up (register.php)
  // ================================================================================
  function pageRegister() {
    var values = { name: '', email: '', privacy: false, marketing: false };
    var errors = {};

    function fieldError(name) {
      return errors[name] ? '<p class="field-error" id="' + name + '-error">' + icon('alert', 20) + esc(errors[name]) + '</p>' : '';
    }
    function invalid(name) {
      return errors[name] ? ' aria-invalid="true" aria-describedby="' + name + '-error"' : '';
    }
    function mainHtml() {
      return '<main class="register">' +
        '<div class="register-copy"><h1>Quem vai jogar?</h1>' +
        '<p class="lead">Preencha seu nome e e-mail para entrar no ranking de hoje.</p>' +
        '<ul class="rules">' +
        '<li>' + icon('pairs', 32) + '<span>Encontre os ' + S.pairs + ' pares de cartas.</span></li>' +
        '<li>' + icon('clock', 32) + '<span>Você tem ' + S.timeLimit + ' segundos.</span></li>' +
        '<li>' + icon('x', 32) + '<span>O jogo termina no ' + S.maxErrors + 'º erro.</span></li></ul></div>' +
        '<form class="form" id="register" novalidate autocomplete="off">' +
        '<div class="field"><label for="name">Nome e sobrenome</label>' +
        '<input id="name" name="name" type="text" maxlength="80" required autocomplete="off" autocapitalize="words" value="' + esc(values.name) + '"' + invalid('name') + '>' + fieldError('name') + '</div>' +
        '<div class="field"><label for="email">E-mail</label>' +
        '<input id="email" name="email" type="email" maxlength="160" required autocomplete="off" inputmode="email" value="' + esc(values.email) + '"' + invalid('email') + '>' + fieldError('email') + '</div>' +
        '<label class="check"><input type="checkbox" name="privacy" required' + (values.privacy ? ' checked' : '') + invalid('privacy') + '>' +
        '<span class="box">' + icon('check', 24) + '</span>' +
        '<span>Concordo com o uso do meu nome e e-mail para participar do jogo. <small>No ranking aparece só o primeiro nome e uma inicial. O e-mail nunca aparece na tela.</small></span></label>' +
        fieldError('privacy') +
        '<label class="check"><input type="checkbox" name="marketing"' + (values.marketing ? ' checked' : '') + '>' +
        '<span class="box">' + icon('check', 24) + '</span>' +
        '<span>Quero receber contato do ' + esc(TH.host) + ' depois do evento. <small>Opcional. Dá para jogar sem marcar.</small></span></label>' +
        '<button class="btn btn-primary btn-xl" type="submit">Começar o jogo' + icon('arrow', 28) + '</button>' +
        '</form></main>';
    }
    function render() {
      document.querySelector('main').outerHTML = mainHtml();
      wire();
    }
    function wire() {
      document.getElementById('register').addEventListener('submit', function (event) {
        event.preventDefault();
        var form = event.target;
        values = {
          name: form.elements.namedItem('name').value.replace(/\s+/g, ' ').trim(),
          email: form.elements.namedItem('email').value.trim(),
          privacy: form.elements.namedItem('privacy').checked,
          marketing: form.elements.namedItem('marketing').checked
        };
        errors = {};
        if (values.name.length < 2 || values.name.length > 80) { errors.name = 'Escreva seu nome, com pelo menos 2 letras.'; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email) || values.email.length > 160) { errors.email = 'Confira o e-mail. Exemplo: nome@empresa.com'; }
        if (!values.privacy) { errors.privacy = 'Para jogar, marque que concorda com o uso dos dados.'; }
        if (Object.keys(errors).length) {
          render();
          var first = document.querySelector('[aria-invalid="true"]');
          if (first) { first.focus(); }
          return;
        }
        D.register(values.name, values.email, values.marketing, deck);
        go('jogo.html');
      });
    }

    mount('<a class="btn btn-quiet" href="index.html">' + icon('back') + 'Voltar</a>', mainHtml(), true);
    wire();
    onOtherTab(function () { if (themeChanged()) { window.location.reload(); } });
  }

  // ================================================================================
  // Board (play.php)
  // ================================================================================
  function pageGame() {
    var db = D.load();
    var game = D.current(db);
    if (!game) { window.location.replace('index.html'); return; }
    if (game.status !== 'playing') { window.location.replace('resultado.html'); return; }
    if (D.tab().secret) { root.classList.add('has-secret'); }

    var state = game.state;
    var total = game.pairsTotal;
    var found = state.matched.length;
    var left = D.secondsLeft(game);
    var latest = found ? D.cardById(state.matched[found - 1]) : null;

    var pips = '';
    for (var i = 0; i < state.maxErrors; i++) { pips += '<span class="pip' + (i < state.errors ? ' is-used' : '') + '">' + icon('x', 14) + '</span>'; }
    var hud = '<div class="hud">' +
      '<div class="hud-item">' + icon('user') + '<span class="hud-label">Jogando</span><strong>' + esc(firstName(game, db)) + '</strong></div>' +
      '<div class="hud-item" id="hud-time">' + icon('clock') + '<span class="hud-label">Tempo</span><strong id="clock">' + clockText(left) + '</strong></div>' +
      '<div class="hud-item">' + icon('x') + '<span class="hud-label">Erros</span><strong><span id="errors">' + state.errors + '</span> de ' + state.maxErrors + '</strong><span class="pips" id="pips" aria-hidden="true">' + pips + '</span></div>' +
      '<div class="hud-item">' + icon('pairs') + '<span class="hud-label">Pares</span><strong><span id="found">' + found + '</span> de ' + total + '</strong></div>' +
      '</div>';

    var cards = state.deck.map(function (pairId, pos) {
      var matched = state.matched.indexOf(pairId) !== -1;
      var isOpen = matched || (!state.mismatch && state.open.indexOf(pos) !== -1);
      var card = isOpen ? D.cardById(pairId) : null;
      var label = card ? 'Carta ' + (pos + 1) + (matched ? ', par encontrado: ' : ', aberta: ') + card.title : 'Carta ' + (pos + 1) + ', fechada';
      return '<button type="button" class="card' + (isOpen ? ' is-open' : '') + (matched ? ' is-matched' : '') + '" data-pos="' + pos + '" aria-label="' + esc(label) + '"' + (matched ? ' aria-disabled="true"' : '') + '>' +
        '<span class="card-inner"><span class="card-back"><span class="card-num">' + (pos + 1) + '</span></span>' +
        '<span class="card-face">' + (card ? faceHtml(card) : '') + '</span></span>' +
        '<span class="card-badge badge-ok">' + icon('check', 18) + 'Par</span>' +
        '<span class="card-badge badge-miss">' + icon('x', 18) + 'Não é par</span></button>';
    }).join('');

    mount(hud, '<main class="play" id="game">' +
      '<h1 class="sr-only">Jogo da memória</h1>' +
      '<div class="board board-' + state.deck.length + '" id="board">' + cards + '</div>' +
      '<aside class="rail" aria-labelledby="rail-title">' +
      '<div class="rail-head"><h2 id="rail-title">' + esc(TH.rail) + '</h2>' +
      '<p class="streak" id="streak"' + (state.streak >= 2 ? '' : ' hidden') + '>Sequência <b>&times;<span id="streak-n">' + state.streak + '</span></b></p></div>' +
      '<div class="latest' + (latest ? '' : ' is-empty') + '" id="latest" aria-live="polite">' +
      (latest ? faceHtml(latest) + '<p>' + esc(latest.fact) + '</p>' : '<p>Vire duas cartas iguais. O que você encontrar fica aberto aqui.</p>') + '</div>' +
      '<ol class="found" id="found-list">' + state.matched.map(function (id) {
        return '<li>' + icon('check', 20) + '<span>' + esc(D.cardById(id).title) + '</span></li>';
      }).join('') + '</ol>' +
      (TH.disclaimer ? '<p class="fine">' + esc(TH.disclaimer) + '</p>' : '') +
      '</aside><p class="sr-only" id="announcer" role="status" aria-live="assertive"></p></main>', true);

    var board = document.getElementById('board');
    var announcer = document.getElementById('announcer');
    var clock = document.getElementById('clock');
    var streak = document.getElementById('streak');
    var missPair = null;
    var missTimer = null;
    var over = false;

    var cardAt = function (pos) { return board.querySelector('[data-pos="' + pos + '"]'); };
    var label = function (card, text) { card.setAttribute('aria-label', 'Carta ' + (parseInt(card.dataset.pos, 10) + 1) + text); };
    var open = function (card, data) {
      card.querySelector('.card-face').innerHTML = faceHtml(data);
      card.classList.add('is-open');
      label(card, ', aberta: ' + data.title);
    };
    var close = function (card) {
      card.classList.remove('is-open', 'is-miss');
      label(card, ', fechada');
      setTimeout(function () { if (!card.classList.contains('is-open')) { card.querySelector('.card-face').innerHTML = ''; } }, 300);
    };
    var settleMiss = function () {
      if (!missPair) { return; }
      clearTimeout(missTimer);
      missPair.forEach(close);
      missPair = null;
    };
    var finish = function (won) {
      over = true;
      if (won) { setTimeout(function () { board.classList.add('is-won'); }, 500); }
      setTimeout(function () { go('resultado.html'); }, won ? 1700 : 1400);
    };
    var updateHud = function (data) {
      var errors = document.getElementById('errors');
      var foundEl = document.getElementById('found');
      if (errors.textContent !== String(data.errors)) { errors.textContent = data.errors; bump(errors); }
      if (foundEl.textContent !== String(data.found)) { foundEl.textContent = data.found; bump(foundEl); }
      document.querySelectorAll('#pips .pip').forEach(function (pip, n) { pip.classList.toggle('is-used', n < data.errors); });
      if (data.outcome === 'match' || data.outcome === 'miss') {
        streak.hidden = data.streak < 2;
        document.getElementById('streak-n').textContent = data.streak;
        if (data.streak >= 2) { bump(streak); }
      }
    };
    var showFact = function (card) {
      var el = document.getElementById('latest');
      el.classList.remove('is-empty');
      el.innerHTML = faceHtml(card);
      var fact = document.createElement('p');
      fact.textContent = card.fact;
      el.appendChild(fact);
      if (!calm && el.animate) {
        el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE_OUT });
      }
      var item = document.createElement('li');
      item.innerHTML = icon('check', 20);
      var name = document.createElement('span');
      name.textContent = card.title;
      item.appendChild(name);
      document.getElementById('found-list').appendChild(item);
    };
    var celebrate = function (pair, combo) {
      pair.forEach(function (card) {
        card.classList.add('just-matched');
        setTimeout(function () { card.classList.remove('just-matched'); }, 1300);
      });
      setTimeout(function () {
        pair.forEach(function (card) {
          var box = card.getBoundingClientRect();
          fx.burst(box.left + box.width / 2, box.top + box.height / 2, 10 + Math.min(combo, 5) * 5, { speed: 5 + Math.min(combo, 5), life: 42 });
        });
      }, 330);
    };

    var flip = function (card) {
      if (over || card.classList.contains('is-matched')) { return; }
      var wasMiss = card.classList.contains('is-miss');
      settleMiss();
      if (card.classList.contains('is-open') && !wasMiss) { return; }
      var data = D.flip(parseInt(card.dataset.pos, 10));
      if (data.status === 'gone') { go('index.html'); return; }
      if (data.card) { open(card, data.card); }
      updateHud(data);
      if (data.outcome === 'match') {
        var pair = data.positions.map(cardAt);
        pair.forEach(function (matched) {
          matched.classList.add('is-matched');
          matched.setAttribute('aria-disabled', 'true');
          label(matched, ', par encontrado: ' + data.card.title);
        });
        celebrate(pair, data.streak);
        showFact(data.card);
        announcer.textContent = 'Par encontrado: ' + data.card.title + '. ' + data.card.fact;
      } else if (data.outcome === 'miss') {
        missPair = data.positions.map(cardAt);
        missPair.forEach(function (missed) { missed.classList.add('is-miss'); });
        announcer.textContent = data.status === 'lost' ? 'Não é par. Os erros acabaram.' : 'Não é par. As cartas vão fechar.';
        missTimer = setTimeout(settleMiss, 1200);
      }
      if (data.status !== 'playing') { finish(data.status === 'won'); }
    };

    board.addEventListener('click', function (event) {
      var card = event.target.closest('.card');
      if (card) { flip(card); }
    });

    var tick = function () {
      if (over) { return; }
      left = D.secondsLeft(game);
      clock.textContent = clockText(left);
      document.getElementById('hud-time').classList.toggle('is-low', left <= 15);
      if (left === 0) {
        over = true;
        D.timeOut();
        go('resultado.html');
      }
    };
    var timer = setInterval(function () { tick(); if (over) { clearInterval(timer); } }, 1000);

    onOtherTab(function () {
      // The demo was restarted in another tab: this game no longer exists.
      if (!D.current()) { over = true; go('index.html'); }
    });
  }

  // ================================================================================
  // Result (result.php)
  // ================================================================================
  function pageResult() {
    var db = D.load();
    var game = D.current(db);
    if (!game || game.status === 'abandoned') { window.location.replace('index.html'); return; }
    if (game.status === 'playing') { window.location.replace('jogo.html'); return; }
    D.setTab({ secret: null }); // the secret card back lasts one game

    var won = game.status === 'won';
    var state = game.state;
    var timedOut = !won && state.errors < state.maxErrors;
    var rank = D.rankOf(db, game);
    var name = firstName(game, db);
    var quiz = D.QUIZ[game.deck];

    mount('', '<main class="result ' + (won ? 'is-won' : 'is-lost') + '">' +
      '<section class="result-main">' +
      '<p class="result-state">' + icon(won ? 'trophy' : (timedOut ? 'clock' : 'x'), 36) + (won ? 'Todos os pares encontrados' : (timedOut ? 'O tempo acabou' : 'Os erros acabaram')) + '</p>' +
      '<h1>' + (won ? 'Muito bem, ' + esc(name) + '!' : 'Foi por pouco, ' + esc(name) + '.') + '</h1>' +
      '<div class="score"><strong id="score">' + game.score + '</strong><span>pontos</span></div>' +
      '<dl class="facts">' +
      '<div><dt>' + icon('pairs') + 'Pares</dt><dd>' + game.pairsFound + ' de ' + game.pairsTotal + '</dd></div>' +
      '<div><dt>' + icon('clock') + 'Tempo</dt><dd>' + clockText(game.duration || 0) + '</dd></div>' +
      '<div><dt>' + icon('x') + 'Erros</dt><dd>' + game.errors + ' de ' + state.maxErrors + '</dd></div>' +
      '<div><dt>' + icon('trophy') + 'Posição hoje</dt><dd>' + rank + 'º</dd></div></dl>' +
      '<div class="actions"><a class="btn btn-primary btn-xl" href="index.html">' + icon('repeat', 28) + 'Encerrar e passar a vez</a>' +
      '<a class="btn btn-quiet" href="ranking.html">Ver o ranking de hoje' + icon('arrow') + '</a></div></section>' +
      '<aside class="result-side">' +
      '<section class="quiz" id="quiz" data-answer="' + quiz.answer + '" aria-labelledby="quiz-title"><h2 id="quiz-title">Uma pergunta antes de sair</h2>' +
      '<p class="quiz-q">' + esc(quiz.question) + '</p><div class="quiz-options">' +
      quiz.options.map(function (option, n) {
        return '<button type="button" class="quiz-option" data-index="' + n + '"><span class="mark mark-ok">' + icon('check') + '</span><span class="mark mark-no">' + icon('x') + '</span><span>' + esc(option) + '</span></button>';
      }).join('') + '</div>' +
      '<p class="quiz-feedback" id="quiz-feedback" role="status"></p></section>' +
      (state.matched.length ? '<section aria-labelledby="recap-title"><h2 id="recap-title">' + esc(TH.rail) + '</h2><ul class="recap">' +
        state.matched.map(function (id) { return '<li>' + icon('check', 18) + esc(D.cardById(id).title) + '</li>'; }).join('') + '</ul></section>' : '') +
      '</aside></main>', true);

    var score = document.getElementById('score');
    var totalScore = game.score;
    if (!calm && totalScore > 0) {
      var began = performance.now();
      score.textContent = '0';
      (function count(now) {
        var p = Math.min(1, Math.max(0, (now - began) / 1100));
        score.textContent = Math.round(totalScore * (1 - Math.pow(1 - p, 3)));
        if (p < 1) { requestAnimationFrame(count); }
      })(began);
    }
    if (won) { setTimeout(confetti, 350); }

    var quizEl = document.getElementById('quiz');
    quizEl.addEventListener('click', function (event) {
      var option = event.target.closest('.quiz-option');
      if (!option || quizEl.classList.contains('is-answered')) { return; }
      var answer = quizEl.dataset.answer;
      var feedback = document.getElementById('quiz-feedback');
      quizEl.classList.add('is-answered');
      quizEl.querySelectorAll('.quiz-option').forEach(function (button) {
        button.classList.toggle('is-right', button.dataset.index === answer);
        button.classList.toggle('is-wrong', button === option && button.dataset.index !== answer);
        button.setAttribute('aria-disabled', 'true');
      });
      var right = option.dataset.index === answer;
      feedback.textContent = right ? 'Resposta certa.' : 'A resposta certa é: ' + quiz.options[quiz.answer] + '.';
      if (right) {
        var box = option.getBoundingClientRect();
        fx.burst(box.left + 40, box.top + box.height / 2, 18, { speed: 6, life: 40 });
      }
    });
  }

  // ================================================================================
  // Daily leaderboard (ranking.php), live: it redraws when another tab saves a game.
  // ================================================================================
  function pageRanking() {
    function tableHtml() {
      var db = D.load();
      var rows = D.leaderboard(db, deck, 8);
      var mine = D.tab().game || 0;
      if (!rows.length) { return '<p class="empty">Ninguém jogou hoje ainda. O primeiro lugar está livre.</p>'; }
      return '<div class="rank-wrap"><table class="rank-table"><caption class="sr-only">Ranking de hoje</caption>' +
        '<thead><tr><th scope="col">Posição</th><th scope="col">Nome</th><th scope="col" class="col-result">Resultado</th><th scope="col" class="num">Tempo</th><th scope="col" class="num">Pontos</th></tr></thead><tbody>' +
        rows.map(function (row, i) {
          var isMine = row.id === mine;
          return '<tr' + (isMine ? ' class="is-mine"' : '') + '><td class="pos">' + (i + 1) + 'º</td>' +
            '<th scope="row">' + esc(row.name) + (isMine ? ' <span class="you">você</span>' : '') + '</th>' +
            '<td class="col-result">' + (row.status === 'won' ? icon('check', 20) + 'Completou' : row.pairsFound + ' de ' + row.pairsTotal + ' pares') + '</td>' +
            '<td class="num">' + clockText(row.duration || 0) + '</td><td class="num pts">' + row.score + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    var today = new Date();
    var date = String(today.getDate()).padStart(2, '0') + '/' + String(today.getMonth() + 1).padStart(2, '0');

    mount('<a class="btn btn-quiet" href="index.html">' + icon('back') + 'Início</a>', '<main class="ranking">' +
      '<div class="ranking-head"><h1>Ranking de hoje</h1>' +
      '<p class="lead">Partidas de ' + date + '. O ranking recomeça todo dia.</p>' +
      '<p class="fine">Mostramos só o primeiro nome e uma inicial.</p>' +
      '<p class="fine live-note">' + icon('chart', 18) + 'Ao vivo: deixe esta tela aberta em outra aba e jogue. A tabela se atualiza sozinha.</p>' +
      '<a class="btn btn-primary btn-xl" href="cadastro.html">' + icon('play', 28) + 'Jogar agora</a></div>' +
      '<div id="rank-slot">' + tableHtml() + '</div></main>', true);

    onOtherTab(function () {
      if (themeChanged()) { window.location.reload(); return; }
      document.getElementById('rank-slot').innerHTML = tableHtml();
    });
  }

  // ---- inactivity reset ---------------------------------------------------------------
  function idleReset() {
    var seconds = parseInt(body.dataset.idle || '0', 10);
    if (!(seconds > 0)) { return; }
    var overlay = document.getElementById('idle');
    var count = document.getElementById('idle-count');
    var idleTimer;
    var countdown;
    var arm = function () {
      clearTimeout(idleTimer);
      clearInterval(countdown);
      overlay.hidden = true;
      idleTimer = setTimeout(function () {
        var remaining = 10;
        count.textContent = remaining;
        overlay.hidden = false;
        document.getElementById('idle-stay').focus();
        countdown = setInterval(function () {
          remaining -= 1;
          count.textContent = remaining;
          if (remaining <= 0) { clearInterval(countdown); go('index.html'); }
        }, 1000);
      }, seconds * 1000);
    };
    ['pointerdown', 'keydown', 'input'].forEach(function (type) { document.addEventListener(type, arm, true); });
    arm();
  }

  // Five quick taps on the event name: a shower of confetti. Any screen.
  function brandTaps() {
    var brand = document.querySelector('.brand');
    var taps = [];
    if (!brand) { return; }
    brand.addEventListener('pointerdown', function () {
      var now = Date.now();
      taps = taps.filter(function (t) { return now - t < 2500; });
      taps.push(now);
      if (taps.length >= 5) {
        taps = [];
        fx.burst(window.innerWidth / 2, -10, 140, { angle: Math.PI / 2, spread: 1.6, speed: 9, gravity: 0.12, width: window.innerWidth, life: 170 });
      }
    });
  }

  // ================================================================================
  // Staff panel (admin/index.php): PIN, then the live numbers of the current event.
  // ================================================================================
  function pageStaff() {
    function login(error) {
      body.className = 'login';
      body.innerHTML = demoBar() + '<main><form class="panel login-box" id="pin-form" novalidate>' +
        '<h1>' + icon('lock', 28) + 'Acesso da equipe</h1>' +
        '<label for="pin">PIN</label>' +
        '<input id="pin" name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" required' + (error ? ' aria-invalid="true" aria-describedby="pin-error"' : '') + '>' +
        (error ? '<p class="flash flash-error" id="pin-error" role="alert">' + icon('alert', 20) + '<span>PIN incorreto.</span></p>' : '') +
        '<p class="note">Nesta demonstração o PIN é ' + S.pin + '.</p>' +
        '<button class="btn">Entrar</button></form></main>';
      wireDemoBar();
      var input = document.getElementById('pin');
      input.focus();
      document.getElementById('pin-form').addEventListener('submit', function (event) {
        event.preventDefault();
        if (input.value === S.pin) { D.setTab({ staff: 1 }); panel(); } else { login(true); }
      });
    }

    function statsHtml() {
      var db = D.load();
      var s = D.stats(db, deck);
      var tiles = [
        ['Partidas', String(s.plays), s.playingNow + ' em andamento agora'],
        ['Taxa de conclusão', s.completionRate === null ? 'Sem dados' : decimal(s.completionRate) + '%', s.won + ' completas, ' + s.lost + ' perdidas, ' + s.abandoned + ' abandonadas'],
        ['Tempo médio', s.avgWinSeconds === null ? 'Sem dados' : clockText(s.avgWinSeconds), 'Só partidas completas'],
        ['Par mais difícil', s.hardest ? s.hardest.title : 'Sem dados', s.hardest ? decimal(s.hardest.perGame) + ' erros por partida' : 'Ainda não há partidas.']
      ];
      var hours = Object.keys(s.byHour).sort();
      var chart = '<p class="note">Ainda não há partidas.</p>';
      if (hours.length) {
        var maxHour = Math.max.apply(null, [1].concat(hours.map(function (h) { return s.byHour[h]; })));
        var slot = 520 / Math.max(hours.length, 6);
        chart = '<svg class="chart" viewBox="0 0 520 190" role="img" aria-label="Partidas de hoje, por hora"><line x1="0" y1="160" x2="520" y2="160" class="axis"/>' +
          hours.map(function (hour, i) {
            var plays = s.byHour[hour];
            var h = Math.round(plays / maxHour * 130);
            var x = i * slot + slot * 0.2;
            var mid = (x + slot * 0.3).toFixed(1);
            return '<rect x="' + x.toFixed(1) + '" y="' + (160 - h) + '" width="' + (slot * 0.6).toFixed(1) + '" height="' + h + '" rx="3" class="bar"/>' +
              '<text x="' + mid + '" y="' + (152 - h) + '" text-anchor="middle" class="val">' + plays + '</text>' +
              '<text x="' + mid + '" y="180" text-anchor="middle" class="tick">' + hour + 'h</text>';
          }).join('') + '</svg>';
      }
      var maxMiss = Math.max.apply(null, [0.01].concat(s.pairs.map(function (p) { return p.perGame; })));
      var pairs = !s.pairs.length ? '<p class="note">Ainda não há partidas.</p>' :
        '<table class="bars"><thead><tr><th scope="col">Título</th><th scope="col" colspan="2">Erros por partida</th></tr></thead><tbody>' +
        s.pairs.map(function (p) {
          return '<tr><th scope="row">' + esc(p.title) + '</th><td class="track"><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect width="' + (p.perGame / maxMiss * 100).toFixed(1) + '" height="10" rx="2" class="bar"/></svg></td>' +
            '<td class="num">' + decimal(p.perGame.toFixed(2)) + '</td></tr>';
        }).join('') + '</tbody></table>';

      return '<h1>Números ao vivo</h1>' +
        '<p class="sub">' + esc(D.THEMES[deck].event) + '. Esta página se atualiza sozinha quando uma partida termina, inclusive em outra aba.</p>' +
        '<div class="tiles">' + tiles.map(function (t) {
          return '<div class="panel tile"><h2>' + t[0] + '</h2><p class="value">' + esc(t[1]) + '</p><p class="note">' + t[2] + '</p></div>';
        }).join('') + '</div>' +
        '<div class="cols"><section class="panel"><h2>Partidas de hoje, por hora</h2>' + chart + '</section>' +
        '<section class="panel"><h2>Dificuldade de cada par</h2>' + pairs + '</section></div>' +
        '<section class="panel export"><div><h2>Cadastros para o patrocinador</h2>' +
        '<p>' + s.optedIn.length + ' de ' + s.signups + ' pessoas aceitaram receber contato. O arquivo traz só essas.</p></div>' +
        '<button type="button" class="btn" id="export">' + icon('download', 20) + 'Baixar CSV</button></section>';
    }

    function exportCsv() {
      var s = D.stats(D.load(), deck);
      var cell = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
      var lines = ['nome;email;cadastro'].concat(s.optedIn.map(function (p) {
        var d = new Date(p.createdAt);
        var when = d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        return [cell(p.name), cell(p.email), cell(when)].join(';');
      }));
      var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'cadastros-' + deck + '-demo.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function panel() {
      body.className = 'staff';
      body.innerHTML = demoBar() + '<div class="shell"><nav class="side" aria-label="Bastidores do jogo">' +
        '<div class="side-brand"><strong>Bastidores do jogo</strong><span>' + esc(D.THEMES[deck].event) + '</span></div>' +
        '<ul><li><a href="equipe.html" aria-current="page">' + icon('chart', 20) + '<span>Números ao vivo</span></a></li></ul>' +
        '<div class="side-foot"><p class="demo-note">' + icon('alert', 18) + '<span>Demonstração: aqui só aparecem os números. Edição de cartas, configurações e gerador de cartas ficam na versão instalada no evento.</span></p>' +
        '<button type="button" class="link" id="logout">' + icon('logout', 20) + '<span>Sair</span></button>' +
        '<a href="index.html">' + icon('play', 20) + '<span>Abrir o jogo</span></a></div></nav>' +
        '<main class="main" id="stats">' + statsHtml() + '</main></div>';
      wireDemoBar();
      document.getElementById('logout').addEventListener('click', function () { D.setTab({ staff: null }); login(false); });
      document.getElementById('stats').addEventListener('click', function (event) {
        if (event.target.closest('#export')) { exportCsv(); }
      });
      var refresh = function () {
        if (themeChanged()) { window.location.reload(); return; }
        var main = document.getElementById('stats');
        if (main) { main.innerHTML = statsHtml(); }
      };
      if (!live) {
        live = true;
        onOtherTab(refresh);
        setInterval(refresh, 20000);
      }
    }

    var live = false;
    if (D.tab().staff) { panel(); } else { login(false); }
  }

  var pages = { index: pageAttract, cadastro: pageRegister, jogo: pageGame, resultado: pageResult, ranking: pageRanking, equipe: pageStaff };
  if (pages[page]) {
    pages[page]();
    if (document.querySelector('.bar')) {
      brandTaps();
      idleReset();
    }
  }
})();
