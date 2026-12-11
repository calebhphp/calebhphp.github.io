// Demo data layer. Replaces the PHP server and the SQLite database of the real app:
// everything lives in localStorage (one key) and stays in this browser.
// Loaded in <head> without defer, so the theme is set before the first paint.
(function () {
  'use strict';

  var KEY = 'mv-demo-memoria:v1';
  var TAB = 'mv-demo-memoria:tab'; // sessionStorage: the game and the staff login of this tab

  var SETTINGS = { pairs: 8, maxErrors: 6, timeLimit: 90, idleSeconds: 60, pin: '1234' };

  var THEMES = {
    aurora: {
      label: 'Aurora',
      event: 'Simpósio Aurora de Dermatologia 2027',
      host: 'Estande Laboratório Lúmen',
      headline: 'Ache os pares e relembre os cuidados com a pele',
      pitch: 'Cada par encontrado abre um lembrete de cuidado diário. Leva menos de dois minutos.',
      rail: 'Lembretes abertos',
      disclaimer: 'Conteúdo educativo. Não substitui a consulta com dermatologista.'
    },
    pixel: {
      label: 'Pixel Play',
      event: 'Pixel Play Festival 2027',
      host: 'Arcade da Praça Central',
      headline: 'Ache os pares antes do fim de jogo',
      pitch: 'Cada par libera uma atração da feira. Os melhores do dia entram no placar.',
      rail: 'Atrações liberadas',
      disclaimer: ''
    }
  };

  // Same fictional sample content as database/seed.sql of the real app.
  var CARDS = {
    aurora: [
      ['protetor', 'Protetor solar', 'Use FPS 30 ou mais todos os dias, mesmo com o céu nublado.'],
      ['reaplicacao', 'Reaplicação', 'Ao ar livre, reaplique o protetor a cada 2 horas e depois de nadar ou suar.'],
      ['hidratacao', 'Hidratação', 'Passe o hidratante com a pele ainda úmida, logo depois do banho.'],
      ['sono', 'Sono', 'Adultos precisam de 7 a 9 horas de sono por noite.'],
      ['sombra', 'Sombra', 'Entre 10h e 16h o sol é mais forte. Prefira a sombra.'],
      ['chapeu', 'Chapéu', 'Chapéu de aba larga protege o rosto, as orelhas e a nuca.'],
      ['banho', 'Banho morno', 'Banhos mornos e rápidos ressecam menos a pele do que banhos quentes.'],
      ['pintas', 'Pintas', 'Pinta que muda de cor, forma ou tamanho pede uma consulta com dermatologista.']
    ],
    pixel: [
      ['joystick', 'Joystick', 'Arcade livre: 20 máquinas de estúdios independentes no Galpão A.'],
      ['coracao', 'Coração', 'Game jam relâmpago: 3 horas para criar um jogo. Sábado, 10h.'],
      ['ficha', 'Ficha', 'Cada demo jogada vale uma ficha para o sorteio das 19h.'],
      ['cartucho', 'Cartucho', 'Feira de troca de cartuchos e jogos usados no Galpão B.'],
      ['nave', 'Nave', 'Campeonato de jogos de nave: eliminatórias no domingo, 14h.'],
      ['gosma', 'Gosma', 'Oficina de pixel art para iniciantes: sábado, 16h.'],
      ['chave', 'Chave', 'Demos inéditas são liberadas a cada hora cheia no Palco Central.'],
      ['trofeu', 'Troféu', 'O melhor resultado do dia leva o troféu Pixel de Ouro.']
    ]
  };
  Object.keys(CARDS).forEach(function (deck) {
    CARDS[deck] = CARDS[deck].map(function (c) {
      return { id: deck + '-' + c[0], title: c[1], fact: c[2], image: 'art/' + deck + '-' + c[0] + (deck === 'aurora' ? '.jpg' : '.png') };
    });
  });

  var QUIZ = {
    aurora: { question: 'Ao ar livre, de quanto em quanto tempo o protetor deve ser reaplicado?', options: ['A cada 2 horas', 'Uma vez por dia', 'Só depois do almoço'], answer: 0 },
    pixel: { question: 'Onde fica o arcade livre?', options: ['No Galpão A', 'No Galpão B', 'No Palco Central'], answer: 0 }
  };

  // Fictional visitors (same list as bin/demo-data.php). E-mails use the reserved example.com domain.
  var NAMES = ['Mariana Souza', 'Rafael Antunes', 'Beatriz Lemos', 'Caio Figueira', 'Larissa Moura', 'Tiago Bessa', 'Priscila Nardi', 'Otávio Reis',
    'Camila Duarte', 'Felipe Garrido', 'Renata Alvim', 'Diego Paranhos', 'Sofia Mattos', 'Bruno Calado', 'Lívia Sampaio', 'Heitor Vasques',
    'Natália Frota', 'Gustavo Peçanha', 'Aline Teles', 'Murilo Zanetti', 'Isadora Pires', 'Vinícius Lobo', 'Paula Queiroga', 'André Salles'];
  // The pair the simulated visitors get wrong more often, so the staff panel has a clear answer.
  var HARDEST = { aurora: 'aurora-sombra', pixel: 'pixel-chave' };

  // ---- storage that never throws (blocked storage falls back to memory) ----------
  var memory = {};
  function store(area) {
    return {
      get: function (k) { try { return window[area].getItem(k); } catch (e) { return Object.prototype.hasOwnProperty.call(memory, area + k) ? memory[area + k] : null; } },
      set: function (k, v) { try { window[area].setItem(k, v); } catch (e) { memory[area + k] = v; } },
      drop: function (k) { try { window[area].removeItem(k); } catch (e) { delete memory[area + k]; } }
    };
  }
  var local = store('localStorage');
  var session = store('sessionStorage');

  function seeded(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randomInt(rand, min, max) { return min + Math.floor(rand() * (max - min + 1)); }
  function midnight(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function cryptoRand() {
    try { var a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); }
  }

  // ---- the rules (port of src/Game.php) -------------------------------------------
  var Game = {
    deal: function (ids, rand) {
      var deck = ids.concat(ids);
      for (var i = deck.length - 1; i > 0; i--) {
        var j = Math.floor(rand() * (i + 1));
        var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
      }
      return deck;
    },
    flip: function (state, pos) {
      if (state.status !== 'playing' || pos < 0 || pos >= state.deck.length) { return { outcome: 'ignored' }; }
      if (state.mismatch) { state.open = []; state.mismatch = false; }
      var pair = state.deck[pos];
      if (state.matched.indexOf(pair) !== -1 || state.open.indexOf(pos) !== -1) { return { outcome: 'ignored' }; }
      state.open.push(pos);
      if (state.open.length === 1) { return { outcome: 'first', pair: pair }; }
      var positions = state.open.slice();
      var first = state.deck[positions[0]];
      if (first === pair) {
        state.matched.push(pair);
        state.streak += 1;
        state.open = [];
        if (state.matched.length * 2 === state.deck.length) { state.status = 'won'; }
        return { outcome: 'match', pair: pair, positions: positions };
      }
      state.mismatch = true;
      state.errors += 1;
      state.streak = 0;
      [first, pair].forEach(function (id) { state.misses[id] = (state.misses[id] || 0) + 1; });
      if (state.errors >= state.maxErrors) { state.status = 'lost'; }
      return { outcome: 'miss', pair: pair, positions: positions };
    },
    // 100 points per pair. A win adds 2 per second left and 25 per error not used.
    score: function (found, errors, maxErrors, secondsLeft, won) {
      var s = found * 100;
      if (won) { s += Math.max(0, secondsLeft) * 2 + Math.max(0, maxErrors - errors) * 25; }
      return s;
    },
    maskName: function (name) {
      var parts = String(name).trim().split(/\s+/).filter(Boolean);
      if (!parts.length) { return ''; }
      var first = parts[0].charAt(0).toLocaleUpperCase('pt-BR') + parts[0].slice(1).toLocaleLowerCase('pt-BR');
      if (parts.length === 1) { return first; }
      return first + ' ' + parts[parts.length - 1].charAt(0).toLocaleUpperCase('pt-BR') + '.';
    }
  };

  // ---- database -------------------------------------------------------------------
  function emptyDb(now) { return { v: 1, theme: 'aurora', dayStart: midnight(now), nextId: 1, players: [], games: [] }; }

  function addPlayer(db, name, email, marketing, at) {
    var p = { id: db.nextId++, name: name, email: email, marketing: !!marketing, createdAt: at };
    db.players.push(p);
    return p;
  }

  function startGame(db, playerId, deck, at, rand) {
    var ids = CARDS[deck].slice(0, SETTINGS.pairs).map(function (c) { return c.id; });
    var g = {
      id: db.nextId++, deck: deck, playerId: playerId, startedAt: at, finishedAt: null, status: 'playing',
      timeLimit: SETTINGS.timeLimit, pairsTotal: ids.length, pairsFound: 0, errors: 0, score: 0, duration: null,
      state: { deck: Game.deal(ids, rand), open: [], mismatch: false, matched: [], errors: 0, streak: 0, maxErrors: SETTINGS.maxErrors, misses: {}, status: 'playing' }
    };
    db.games.push(g);
    return g;
  }

  // Saves the state into the game row and closes it when it ends (port of Repo::save).
  function settle(g, at) {
    var st = g.state;
    g.status = st.status;
    g.pairsFound = st.matched.length;
    g.errors = st.errors;
    if (st.status !== 'playing') {
      var duration = Math.min(g.timeLimit, Math.max(0, Math.round((at - g.startedAt) / 1000)));
      g.duration = duration;
      g.finishedAt = at;
      g.score = Game.score(g.pairsFound, st.errors, st.maxErrors, g.timeLimit - duration, st.status === 'won');
    }
  }

  function flipAt(g, pos, at) {
    if (g.status === 'playing' && at - g.startedAt > (g.timeLimit + 2) * 1000) {
      g.state.status = 'lost';
      settle(g, at);
      return { outcome: 'timeout' };
    }
    var result = Game.flip(g.state, pos);
    settle(g, at);
    return result;
  }

  // Fictional booth day: the same simulation as bin/demo-data.php, with a fixed seed.
  function seed() {
    var now = Date.now();
    var db = emptyDb(now);
    var rand = seeded(2027);
    var open = db.dayStart + 9 * 3600e3;
    var close = Math.min(now - 10 * 60e3, db.dayStart + (17 * 60 + 40) * 60e3);
    if (close - open < 2 * 3600e3) { open = db.dayStart; close = Math.max(db.dayStart + 30 * 60e3, now - 5 * 60e3); }

    ['aurora', 'pixel'].forEach(function (deck) {
      NAMES.forEach(function (name, i) {
        var start = Math.round(open + (close - open) * (i + rand() * 0.9) / NAMES.length);
        var email = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com';
        var p = addPlayer(db, name, email, randomInt(rand, 1, 10) <= 6, start - 30e3);
        var g = startGame(db, p.id, deck, start, rand);
        if (i % 9 === 8) { // some visitors walk away
          g.status = 'abandoned';
          g.finishedAt = start + 25e3;
          return;
        }
        var skill = randomInt(rand, 45, 80);
        var clock = start;
        while (g.status === 'playing') {
          var st = g.state;
          var closed = st.deck.map(function (id, pos) { return pos; }).filter(function (pos) { return st.matched.indexOf(st.deck[pos]) === -1; });
          var first = closed[randomInt(rand, 0, closed.length - 1)];
          var twin = closed.filter(function (pos) { return pos !== first && st.deck[pos] === st.deck[first]; })[0];
          var others = closed.filter(function (pos) { return pos !== first && pos !== twin; });
          var chance = st.deck[first] === HARDEST[deck] ? skill - 25 : skill;
          var second = (!others.length || randomInt(rand, 1, 100) <= chance) ? twin : others[randomInt(rand, 0, others.length - 1)];
          clock += randomInt(rand, 2, 4) * 1000;
          flipAt(g, first, clock);
          if (g.status !== 'playing') { break; }
          clock += randomInt(rand, 2, 4) * 1000;
          flipAt(g, second, clock);
        }
      });
    });
    return db;
  }

  // The demo is always "today": when the seed is from an earlier day, every date moves forward.
  function keepToday(db) {
    var today = midnight(Date.now());
    if (db.dayStart >= today) { return false; }
    var delta = today - db.dayStart;
    db.games.forEach(function (g) {
      g.startedAt += delta;
      if (g.finishedAt) { g.finishedAt += delta; }
    });
    db.players.forEach(function (p) { p.createdAt += delta; });
    db.dayStart = today;
    return true;
  }

  // A tab closed mid-game leaves the game open: after the time limit it counts as abandoned.
  function closeStale(db) {
    var now = Date.now();
    var changed = false;
    db.games.forEach(function (g) {
      if (g.status === 'playing' && now - g.startedAt > (g.timeLimit + 30) * 1000) {
        g.status = 'abandoned';
        g.finishedAt = now;
        changed = true;
      }
    });
    return changed;
  }

  function valid(db) {
    return db && db.v === 1 && Array.isArray(db.games) && Array.isArray(db.players) && THEMES[db.theme];
  }

  function load() {
    var db = null;
    try { db = JSON.parse(local.get(KEY) || 'null'); } catch (e) { db = null; }
    if (!valid(db)) {
      db = seed();
      save(db);
      return db;
    }
    var moved = keepToday(db);
    if (closeStale(db) || moved) { save(db); }
    return db;
  }
  function save(db) { local.set(KEY, JSON.stringify(db)); }

  function findGame(db, id) {
    for (var i = 0; i < db.games.length; i++) { if (db.games[i].id === id) { return db.games[i]; } }
    return null;
  }
  function findPlayer(db, id) {
    for (var i = 0; i < db.players.length; i++) { if (db.players[i].id === id) { return db.players[i]; } }
    return null;
  }
  function cardById(id) {
    var deck = String(id).split('-')[0];
    var list = CARDS[deck] || [];
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }
  function isToday(ms) { return ms && midnight(ms) === midnight(Date.now()); }

  function tab() {
    try { return JSON.parse(session.get(TAB) || '{}') || {}; } catch (e) { return {}; }
  }
  function setTab(patch) {
    var t = tab();
    Object.keys(patch).forEach(function (k) { if (patch[k] === null) { delete t[k]; } else { t[k] = patch[k]; } });
    session.set(TAB, JSON.stringify(t));
  }

  var api = {
    KEY: KEY,
    SETTINGS: SETTINGS,
    THEMES: THEMES,
    CARDS: CARDS,
    QUIZ: QUIZ,
    Game: Game,
    load: load,
    save: save,
    findGame: findGame,
    findPlayer: findPlayer,
    cardById: cardById,
    isToday: isToday,
    tab: tab,
    setTab: setTab,

    reset: function () {
      local.drop(KEY);
      session.drop(TAB);
      save(seed());
    },

    setTheme: function (key) {
      if (!THEMES[key]) { return; }
      var db = load();
      db.theme = key;
      save(db);
    },

    // The game of this tab, or null.
    current: function (db) {
      var id = tab().game;
      return id ? findGame(db || load(), id) : null;
    },

    // Arriving at the start screen ends the previous visit, like index.php.
    abandonCurrent: function () {
      var db = load();
      var g = api.current(db);
      if (g && g.status === 'playing') {
        g.status = 'abandoned';
        g.finishedAt = Date.now();
        save(db);
      }
      setTab({ game: null });
    },

    register: function (name, email, marketing, deck) {
      var db = load();
      var now = Date.now();
      var p = addPlayer(db, name, email, marketing, now);
      var g = startGame(db, p.id, deck, now, cryptoRand);
      save(db);
      setTab({ game: g.id });
      return g;
    },

    secondsLeft: function (g) {
      return Math.max(0, g.timeLimit - Math.floor((Date.now() - g.startedAt) / 1000));
    },

    // Port of api.php: one flip, saved, with the card content only for the card flipped.
    flip: function (pos) {
      var db = load();
      var g = api.current(db);
      if (!g) { return { status: 'gone' }; }
      var result = g.status === 'playing' ? flipAt(g, pos, Date.now()) : { outcome: 'ignored' };
      save(db);
      var response = {
        outcome: result.outcome,
        positions: result.positions || [],
        status: g.status,
        errors: g.state.errors,
        found: g.state.matched.length,
        streak: g.state.streak
      };
      if (result.pair) { response.card = cardById(result.pair); }
      return response;
    },

    timeOut: function () {
      var db = load();
      var g = api.current(db);
      if (g && g.status === 'playing') {
        g.state.status = 'lost';
        settle(g, Math.max(Date.now(), g.startedAt + g.timeLimit * 1000));
        save(db);
      }
    },

    // Finished games of today for one event, best first. Names are masked here.
    leaderboard: function (db, deck, limit) {
      return db.games
        .filter(function (g) { return g.deck === deck && (g.status === 'won' || g.status === 'lost') && isToday(g.finishedAt); })
        .sort(function (a, b) { return (b.score - a.score) || (a.duration - b.duration) || (a.id - b.id); })
        .slice(0, limit)
        .map(function (g) {
          var p = findPlayer(db, g.playerId);
          return { id: g.id, name: Game.maskName(p ? p.name : ''), score: g.score, duration: g.duration, status: g.status, pairsFound: g.pairsFound, pairsTotal: g.pairsTotal };
        });
    },

    rankOf: function (db, game) {
      return db.games.filter(function (g) {
        return g.deck === game.deck && (g.status === 'won' || g.status === 'lost') && isToday(g.finishedAt) &&
          (g.score > game.score || (g.score === game.score && g.duration < game.duration));
      }).length + 1;
    },

    // Aggregates for the staff panel (port of Repo::stats). Counts only.
    stats: function (db, deck) {
      var games = db.games.filter(function (g) { return g.deck === deck; });
      var count = function (s) { return games.filter(function (g) { return g.status === s; }).length; };
      var won = count('won');
      var lost = count('lost');
      var abandoned = count('abandoned');
      var ended = won + lost + abandoned;
      var wins = games.filter(function (g) { return g.status === 'won'; });
      var avgWin = wins.length ? Math.round(wins.reduce(function (s, g) { return s + g.duration; }, 0) / wins.length) : null;

      var pairs = CARDS[deck].map(function (card) {
        var dealt = 0;
        var misses = 0;
        games.forEach(function (g) {
          if (g.state.deck.indexOf(card.id) !== -1) { dealt += 1; misses += g.state.misses[card.id] || 0; }
        });
        return { title: card.title, dealt: dealt, misses: misses, perGame: dealt ? Math.round(misses / dealt * 100) / 100 : 0 };
      }).filter(function (p) { return p.dealt > 0; })
        .sort(function (a, b) { return (b.perGame - a.perGame) || a.title.localeCompare(b.title, 'pt-BR'); });

      var byHour = {};
      games.forEach(function (g) {
        if (!isToday(g.startedAt)) { return; }
        var h = String(new Date(g.startedAt).getHours()).padStart(2, '0');
        byHour[h] = (byHour[h] || 0) + 1;
      });

      var people = {};
      games.forEach(function (g) { var p = findPlayer(db, g.playerId); if (p) { people[p.id] = p; } });
      var list = Object.keys(people).map(function (k) { return people[k]; });

      return {
        plays: games.length,
        playingNow: count('playing'),
        won: won, lost: lost, abandoned: abandoned,
        completionRate: ended ? Math.round(won / ended * 1000) / 10 : null,
        avgWinSeconds: avgWin,
        hardest: pairs.length && pairs[0].misses > 0 ? pairs[0] : null,
        pairs: pairs,
        byHour: byHour,
        signups: list.length,
        optedIn: list.filter(function (p) { return p.marketing; })
      };
    }
  };

  window.Demo = api;

  // Theme before the first paint. The board and the result keep the event of their own game.
  var root = document.documentElement;
  var page = root.getAttribute('data-page');
  var db = load();
  var themeKey = db.theme;
  if (page === 'jogo' || page === 'resultado') {
    var g = api.current(db);
    if (g) { themeKey = g.deck; }
  }
  if (page !== 'equipe') { root.setAttribute('data-theme', themeKey); }
  api.pageTheme = themeKey;
})();
