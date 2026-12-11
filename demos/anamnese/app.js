// Ficha de saúde do visitante: versão de demonstração do projeto "Anamnese Digital".
// O sistema real salva cada passo no servidor e envia a ficha pronta por webhook.
// Aqui tudo fica no localStorage (uma chave só) e nada sai deste navegador.
(function () {
  'use strict';

  var KEY = 'demo-anamnese-v1';
  var STAFF_KEY = 'demo-anamnese-equipe';
  var PIN = '1234';
  var EVENT = 'Congresso Vértice de Cardiologia 2027';
  var BRAND = 'Lumivia';
  var root = document.documentElement;
  var page = root.getAttribute('data-page');

  var SIM_NAO = [['sim', 'Sim'], ['nao', 'Não']];
  var SIM_NAO_NS = [['sim', 'Sim'], ['nao', 'Não'], ['nao_sei', 'Não sei']];

  // Os 9 passos com perguntas. O passo 10 é a revisão com o consentimento.
  var STEPS = [
    { title: 'Dados pessoais', intro: 'Para a equipe saber quem está chegando ao estande.', fields: [
      { name: 'nome', label: 'Qual é o seu nome completo?', type: 'text', req: true, auto: 'name' },
      { name: 'nascimento', label: 'Qual é a sua data de nascimento?', type: 'date', req: true },
      { name: 'sexo', label: 'Qual é o seu sexo?', type: 'select', req: true, opts: [['feminino', 'Feminino'], ['masculino', 'Masculino'], ['outro', 'Outro'], ['prefiro_nao_dizer', 'Prefiro não dizer']] },
      { name: 'perfil', label: 'Como você participa do congresso?', type: 'select', req: true, opts: [['medico', 'Médico ou médica'], ['residente', 'Residente ou estudante'], ['enfermagem', 'Enfermagem'], ['outro_saude', 'Outro profissional de saúde'], ['visitante', 'Visitante ou expositor']] }
    ] },
    { title: 'Interesse no estande', intro: 'Assim a equipe já deixa tudo pronto para você.', fields: [
      { name: 'interesse', label: 'O que você quer fazer no estande?', type: 'checks', req: true, hint: 'Pode marcar mais de uma opção.', opts: [['pressao', 'Medir a pressão'], ['imc', 'Medir peso e altura'], ['material', 'Receber o material do estande'], ['conversa', 'Conversar com a equipe']] },
      { name: 'assunto', label: 'Tem algum assunto que você quer ver no estande?', type: 'textarea', ph: 'Ex.: materiais para pacientes, novidades do congresso...' }
    ] },
    { title: 'Histórico de saúde', intro: 'Responda só o que você souber. Não existe resposta errada.', fields: [
      { name: 'pressao_alta', label: 'Algum profissional de saúde já disse que você tem pressão alta?', type: 'select', req: true, opts: SIM_NAO_NS },
      { name: 'diabetes', label: 'Algum profissional de saúde já disse que você tem diabetes?', type: 'select', req: true, opts: SIM_NAO_NS },
      { name: 'familia', label: 'Alguém da sua família próxima tem ou teve doença do coração?', type: 'select', req: true, opts: SIM_NAO_NS },
      { name: 'outras_condicoes', label: 'Quer contar mais alguma coisa sobre a sua saúde?', type: 'textarea' }
    ] },
    { title: 'Remédios e alergias', fields: [
      { name: 'medicamento', label: 'Você toma algum remédio todos os dias?', type: 'select', req: true, opts: SIM_NAO },
      { name: 'quais_medicamentos', label: 'Quais remédios?', type: 'textarea', req: true, showIf: ['medicamento', 'sim'], ph: 'Escreva os nomes que você lembrar.' },
      { name: 'alergias', label: 'Tem alguma alergia? Qual?', type: 'textarea' }
    ] },
    { title: 'Hábitos', fields: [
      { name: 'atividade', label: 'Quantas vezes por semana você faz atividade física?', type: 'select', req: true, opts: [['nenhuma', 'Não pratico'], ['1_2', '1 a 2 vezes'], ['3_4', '3 a 4 vezes'], ['5_mais', '5 vezes ou mais']] },
      { name: 'fuma', label: 'Você fuma?', type: 'select', req: true, opts: [['nao', 'Não'], ['parei', 'Parei de fumar'], ['sim', 'Sim']] },
      { name: 'sono', label: 'Quantas horas você dorme por noite, em média?', type: 'number', req: true, min: 1, max: 24, step: '0.5', unit: 'h', ph: 'Ex.: 7' }
    ] },
    { title: 'Alimentação', fields: [
      { name: 'refeicoes', label: 'Quantas refeições você faz por dia?', type: 'number', req: true, min: 1, max: 10, step: '1', ph: 'Ex.: 4' },
      { name: 'agua', label: 'Quantos copos de água você bebe por dia?', type: 'select', req: true, opts: [['ate_3', 'Até 3 copos'], ['4_7', 'De 4 a 7 copos'], ['8_mais', '8 copos ou mais']] },
      { name: 'alcool', label: 'Você costuma beber álcool?', type: 'select', req: true, opts: [['nao', 'Não bebo'], ['ocasioes', 'Só em ocasiões'], ['semana', 'Toda semana'], ['diario', 'Todos os dias']] }
    ] },
    { title: 'Peso e altura', intro: 'Escreva o que você lembra. A equipe mede de novo no estande.', fields: [
      { name: 'peso', label: 'Peso (kg)', type: 'number', req: true, min: 20, max: 300, step: '0.1', unit: 'kg', ph: 'Ex.: 70,5' },
      { name: 'altura', label: 'Altura (cm)', type: 'number', req: true, min: 100, max: 230, step: '1', unit: 'cm', ph: 'Ex.: 170' }
    ] },
    { title: 'Antes da medição', intro: 'Perguntas rápidas sobre a última meia hora.', fields: [
      { name: 'cafe', label: 'Tomou café, chá preto ou energético nos últimos 30 minutos?', type: 'select', req: true, opts: SIM_NAO },
      { name: 'fumou', label: 'Fumou nos últimos 30 minutos?', type: 'select', req: true, opts: SIM_NAO },
      { name: 'esforco', label: 'Fez esforço físico nos últimos 30 minutos, como subir escadas ou correr?', type: 'select', req: true, opts: SIM_NAO },
      { name: 'braco', label: 'Em qual braço você prefere medir a pressão?', type: 'select', req: true, opts: [['direito', 'Direito'], ['esquerdo', 'Esquerdo'], ['tanto_faz', 'Tanto faz']] }
    ] },
    { title: 'Contato', fields: [
      { name: 'conheceu', label: 'Como você chegou ao estande?', type: 'select', req: true, opts: [['passando', 'Passei em frente'], ['programa', 'Vi no programa do congresso'], ['indicacao', 'Indicação de colega'], ['redes', 'Redes sociais'], ['convite', 'Convite da equipe'], ['outro', 'Outro']] },
      { name: 'quer_material', label: 'Quero receber o material do estande por e-mail', type: 'check' },
      { name: 'email', label: 'Seu e-mail', type: 'email', auto: 'email', ph: 'nome@exemplo.com', reqIf: ['quer_material', true], hint: 'Só é obrigatório se você quiser receber o material.' },
      { name: 'recado', label: 'Quer deixar um recado para a equipe?', type: 'textarea' }
    ] }
  ];
  var TOTAL = STEPS.length + 1;
  var REVIEW_TITLE = 'Revisão e envio';

  // ---------- armazenamento ----------
  var memory = null;
  function read() {
    try { var raw = window.localStorage.getItem(KEY); if (raw) { return JSON.parse(raw); } } catch (e) { if (memory) { return memory; } }
    return null;
  }
  function write(db) {
    memory = db;
    try { window.localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* navegador sem armazenamento: fica na memória */ }
  }
  function load() {
    var db = read();
    if (!db || db.v !== 1) { db = { v: 1, theme: null, font: 'medium', draft: null, seq: 105, subs: seed() }; write(db); }
    return db;
  }
  function session(value) {
    try {
      if (value === undefined) { return window.sessionStorage.getItem(STAFF_KEY) === '1'; }
      if (value) { window.sessionStorage.setItem(STAFF_KEY, '1'); } else { window.sessionStorage.removeItem(STAFF_KEY); }
    } catch (e) { /* sem sessionStorage */ }
    return !!value;
  }

  // Fichas de exemplo, todas fictícias (e-mails no domínio reservado example.com).
  function seed() {
    var now = Date.now();
    function ficha(code, minutesAgo, a) {
      var when = new Date(now - minutesAgo * 60000).toISOString();
      return { codigo: code, enviada_em: when, exemplo: true, consentimento: { aceito: true, em: when }, respostas: group(a) };
    }
    return [
      ficha('LV-104', 12, { nome: 'Helena Prado', nascimento: '1984-03-18', sexo: 'feminino', perfil: 'medico', interesse: ['pressao', 'material'], assunto: '', pressao_alta: 'nao', diabetes: 'nao', familia: 'sim', outras_condicoes: '', medicamento: 'nao', quais_medicamentos: '', alergias: '', atividade: '3_4', fuma: 'nao', sono: '7', refeicoes: '4', agua: '4_7', alcool: 'ocasioes', peso: '64', altura: '166', cafe: 'sim', fumou: 'nao', esforco: 'nao', braco: 'esquerdo', conheceu: 'programa', quer_material: true, email: 'helena.prado@example.com', recado: '' }),
      ficha('LV-103', 31, { nome: 'Otávio Reis', nascimento: '1971-11-02', sexo: 'masculino', perfil: 'medico', interesse: ['pressao', 'imc'], assunto: 'Materiais para entregar aos pacientes', pressao_alta: 'sim', diabetes: 'nao', familia: 'sim', outras_condicoes: '', medicamento: 'sim', quais_medicamentos: 'Remédio para pressão, um comprimido de manhã', alergias: '', atividade: '1_2', fuma: 'parei', sono: '6', refeicoes: '3', agua: 'ate_3', alcool: 'semana', peso: '88.5', altura: '178', cafe: 'nao', fumou: 'nao', esforco: 'sim', braco: 'direito', conheceu: 'indicacao', quer_material: false, email: '', recado: 'Volto depois do almoço para medir com calma.' }),
      ficha('LV-102', 58, { nome: 'Bianca Moura', nascimento: '1998-07-25', sexo: 'feminino', perfil: 'residente', interesse: ['imc', 'conversa'], assunto: '', pressao_alta: 'nao_sei', diabetes: 'nao', familia: 'nao_sei', outras_condicoes: '', medicamento: 'nao', quais_medicamentos: '', alergias: 'Alergia a esparadrapo', atividade: '5_mais', fuma: 'nao', sono: '6.5', refeicoes: '5', agua: '8_mais', alcool: 'nao', peso: '58', altura: '162', cafe: 'sim', fumou: 'nao', esforco: 'nao', braco: 'tanto_faz', conheceu: 'redes', quer_material: true, email: 'bianca.moura@example.com', recado: '' }),
      ficha('LV-101', 96, { nome: 'Sérgio Antunes', nascimento: '1965-01-09', sexo: 'masculino', perfil: 'visitante', interesse: ['pressao'], assunto: '', pressao_alta: 'nao', diabetes: 'sim', familia: 'nao', outras_condicoes: '', medicamento: 'sim', quais_medicamentos: 'Remédio para diabetes', alergias: '', atividade: 'nenhuma', fuma: 'sim', sono: '5', refeicoes: '3', agua: '4_7', alcool: 'ocasioes', peso: '92', altura: '174', cafe: 'nao', fumou: 'sim', esforco: 'nao', braco: 'direito', conheceu: 'passando', quer_material: false, email: '', recado: '' })
    ];
  }

  // Mesmo formato do sistema real: uma chave por passo (step_1, step_2, ...).
  function group(answers) {
    var out = {};
    STEPS.forEach(function (step, i) {
      var block = {};
      step.fields.forEach(function (f) { if (isShown(f, answers)) { block[f.name] = answers[f.name] === undefined ? '' : answers[f.name]; } });
      out['step_' + (i + 1)] = block;
    });
    return out;
  }
  function flat(sub) {
    var out = {};
    Object.keys(sub.respostas).forEach(function (k) { Object.keys(sub.respostas[k]).forEach(function (n) { out[n] = sub.respostas[k][n]; }); });
    return out;
  }

  // ---------- utilidades ----------
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(date) { return pad(date.getHours()) + ':' + pad(date.getMinutes()); }
  function isShown(f, answers) { return !f.showIf || answers[f.showIf[0]] === f.showIf[1]; }
  function isRequired(f, answers) { return !!f.req || (!!f.reqIf && answers[f.reqIf[0]] === f.reqIf[1]); }
  function isEmpty(v) { return v === undefined || v === null || v === false || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0); }
  function optLabel(f, v) { var hit = f.opts.filter(function (o) { return o[0] === v; })[0]; return hit ? hit[1] : v; }
  function display(f, v) {
    if (f.type === 'check') { return v ? 'Sim' : 'Não'; }
    if (isEmpty(v)) { return 'Não informado'; }
    if (f.type === 'select') { return optLabel(f, v); }
    if (f.type === 'checks') { return v.map(function (x) { return optLabel(f, x); }).join(', '); }
    if (f.type === 'date') { var p = String(v).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : v; }
    if (f.type === 'number') { return String(v).replace('.', ',') + (f.unit ? ' ' + f.unit : ''); }
    return String(v);
  }
  function shortLabel(f) { return f.label.replace(/\s*\(.*\)$/, ''); }

  // ---------- tema e tamanho da letra ----------
  var db = load();
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function currentTheme() { return db.theme || (media && media.matches ? 'dark' : 'light'); }
  function applyTheme() {
    var theme = currentTheme();
    root.setAttribute('data-theme', theme);
    var btn = $('#theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      $('span', btn).textContent = theme === 'dark' ? 'Tema claro' : 'Tema escuro';
    }
  }
  function applyFont() {
    root.classList.remove('font-small', 'font-medium', 'font-large');
    root.classList.add('font-' + db.font);
    $all('[data-font]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-font') === db.font ? 'true' : 'false'); });
  }
  applyTheme();
  applyFont();
  if (media && media.addEventListener) { media.addEventListener('change', function () { if (!db.theme) { applyTheme(); } }); }

  // ---------- partes comuns ----------
  function demoBar() {
    var links = [['index.html', 'Ficha', 'ficha'], ['equipe.html', 'Painel da equipe', 'equipe']];
    return '<div class="dbar" role="region" aria-label="Barra da demonstração">' +
      '<p class="dbar-note"><strong>Demonstração:</strong> dados fictícios, ficam só neste navegador</p>' +
      '<nav class="dbar-links" aria-label="Telas da demonstração">' + links.map(function (l) {
        return '<a href="' + l[0] + '"' + (l[2] === page ? ' aria-current="page"' : '') + '>' + l[1] + '</a>';
      }).join('') + '</nav>' +
      '<span class="dbar-pin">PIN da equipe: <b>' + PIN + '</b></span>' +
      '<button type="button" class="dbar-reset" id="dbar-reset">Recomeçar demo</button></div>';
  }
  function topBar() {
    return '<header class="top"><div class="brand">' +
      '<svg class="brand-mark" viewBox="0 0 38 38" aria-hidden="true"><rect width="38" height="38" rx="10"/><path d="M8 20h5l3-8 5 14 3-6h6" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<div class="brand-text"><strong>' + BRAND + '</strong><span>' + EVENT + '</span></div></div>' +
      '<div class="controls">' +
      '<button type="button" class="ctl" id="theme-toggle" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/></svg><span>Tema escuro</span></button>' +
      '<div class="font-ctl" role="group" aria-label="Tamanho da letra">' +
      '<button type="button" data-font="small" aria-label="Letra pequena">A-</button>' +
      '<button type="button" data-font="medium" aria-label="Letra média">A</button>' +
      '<button type="button" data-font="large" aria-label="Letra grande">A+</button></div>' +
      '</div></header>';
  }
  function syncBar() { var bar = $('.dbar'); if (bar) { root.style.setProperty('--dbar-h', bar.offsetHeight + 'px'); } }
  function wireCommon() {
    syncBar();
    window.addEventListener('resize', syncBar);
    document.addEventListener('click', function (event) {
      var t = event.target;
      if (t.closest('#dbar-reset')) {
        try { window.localStorage.removeItem(KEY); } catch (e) { /* nada a apagar */ }
        memory = null;
        session(false);
        window.location.href = 'index.html';
        return;
      }
      if (t.closest('#theme-toggle')) {
        db = load();
        db.theme = currentTheme() === 'dark' ? 'light' : 'dark';
        write(db);
        applyTheme();
        return;
      }
      var fontBtn = t.closest('[data-font]');
      if (fontBtn) {
        db = load();
        db.font = fontBtn.getAttribute('data-font');
        write(db);
        applyFont();
        syncBar();
      }
    });
    applyTheme();
    applyFont();
  }

  // ---------- ficha (os 10 passos) ----------
  function fieldHtml(f) {
    var id = 'f-' + f.name;
    var tag = f.req ? '' : (f.reqIf || f.type === 'check' ? '' : ' <span class="opt-tag">(opcional)</span>');
    var hint = f.hint ? '<p class="hint" id="h-' + f.name + '">' + esc(f.hint) + '</p>' : '';
    var described = f.hint ? ' aria-describedby="h-' + f.name + '"' : '';
    var required = f.req ? ' aria-required="true"' : '';
    var body;
    if (f.type === 'checks') {
      return '<fieldset class="field" data-field="' + f.name + '" id="' + id + '"' + described + '><legend>' + esc(f.label) + tag + '</legend>' +
        f.opts.map(function (o) { return '<label class="opt"><input type="checkbox" name="' + f.name + '" value="' + o[0] + '"><span>' + esc(o[1]) + '</span></label>'; }).join('') + hint + '</fieldset>';
    }
    if (f.type === 'check') {
      return '<div class="field" data-field="' + f.name + '"><label class="opt"><input type="checkbox" id="' + id + '" name="' + f.name + '"><span>' + esc(f.label) + '</span></label></div>';
    }
    if (f.type === 'select') {
      body = '<select id="' + id + '" name="' + f.name + '"' + required + described + '><option value="">Escolha uma opção...</option>' +
        f.opts.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    } else if (f.type === 'textarea') {
      body = '<textarea id="' + id + '" name="' + f.name + '" rows="3" maxlength="500"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + required + described + '></textarea>';
    } else {
      var extra = '';
      if (f.type === 'number') { extra = ' inputmode="decimal" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '"'; }
      if (f.type === 'date') { var t = new Date(); extra = ' min="1900-01-01" max="' + t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()) + '"'; }
      if (f.type === 'text') { extra = ' maxlength="120"'; }
      body = '<input type="' + f.type + '" id="' + id + '" name="' + f.name + '"' + extra + (f.auto ? ' autocomplete="' + f.auto + '"' : '') + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + required + described + '>';
    }
    return '<div class="field" data-field="' + f.name + '"><label for="' + id + '">' + esc(f.label) + tag + '</label>' + body + hint + '</div>';
  }

  function renderForm() {
    var steps = STEPS.map(function (step, i) {
      return '<section class="step" data-step="' + (i + 1) + '" hidden><h2 tabindex="-1">' + esc(step.title) + '</h2>' +
        '<p class="step-intro">' + esc(step.intro || 'Só as perguntas marcadas como opcional podem ficar em branco.') + '</p>' +
        step.fields.map(fieldHtml).join('') + '</section>';
    }).join('');
    var review = '<section class="step" data-step="' + TOTAL + '" hidden><h2 tabindex="-1">' + REVIEW_TITLE + '</h2>' +
      '<p class="step-intro">Confira as respostas. Para mudar alguma, toque em Editar.</p><div id="review"></div>' +
      '<div class="field consent" data-field="consentimento"><label class="opt"><input type="checkbox" id="f-consentimento" name="consentimento" aria-required="true">' +
      '<span>Li e concordo com o uso dos meus dados somente para o atendimento neste estande, conforme a Lei Geral de Proteção de Dados (LGPD). Posso pedir para apagar os dados quando quiser.</span></label></div></section>';

    $('#app').innerHTML = demoBar() + '<main class="wrap">' + topBar() +
      '<div class="card"><div class="card-head"><span class="eyebrow">Estande ' + BRAND + '</span><h1>Ficha de saúde do visitante</h1>' +
      '<p>Preencha no celular antes da medição de pressão, peso e altura no estande.</p></div>' +
      '<div class="card-body" id="form-view">' +
      '<div class="progress" id="progress" role="progressbar" aria-label="Progresso da ficha" aria-valuemin="1" aria-valuemax="' + TOTAL + '" aria-valuenow="1"><div class="progress-bar" id="progress-bar"></div></div>' +
      '<div class="step-indicator"><span><strong id="step-now">Passo 1</strong> de ' + TOTAL + '</span><span class="saved" id="saved" role="status" aria-live="polite"></span></div>' +
      '<form id="wizard" novalidate>' + steps + review +
      '<div class="nav"><button type="button" class="btn btn-ghost" id="prev">Voltar</button><button type="submit" class="btn" id="next">Próximo</button></div></form></div>' +
      '<div class="card-body" id="done-view" hidden></div></div>' +
      '<p class="fine">Esta ficha é só um formulário. Não é consulta, não dá diagnóstico e não substitui a orientação de um profissional de saúde.</p>' +
      '</main>';
  }

  function initForm() {
    renderForm();
    wireCommon();
    var form = $('#wizard');
    var step = 1;
    var allFields = [];
    STEPS.forEach(function (s) { s.fields.forEach(function (f) { allFields.push(f); }); });

    function getValue(f) {
      if (f.type === 'checks') { return $all('input[name="' + f.name + '"]:checked', form).map(function (i) { return i.value; }); }
      var el = form.elements[f.name];
      if (f.type === 'check') { return el.checked; }
      return el.value.trim();
    }
    function setValue(f, v) {
      if (v === undefined || v === null) { return; }
      if (f.type === 'checks') { $all('input[name="' + f.name + '"]', form).forEach(function (i) { i.checked = v.indexOf(i.value) !== -1; }); return; }
      var el = form.elements[f.name];
      if (f.type === 'check') { el.checked = !!v; } else { el.value = v; }
    }
    function collect() { var a = {}; allFields.forEach(function (f) { a[f.name] = getValue(f); }); return a; }
    function wrapOf(name) { return $('[data-field="' + name + '"]', form); }

    function syncConditionals() {
      var a = collect();
      allFields.forEach(function (f) {
        if (f.showIf) { wrapOf(f.name).hidden = !isShown(f, a); }
        if (f.reqIf) { form.elements[f.name].setAttribute('aria-required', isRequired(f, a) ? 'true' : 'false'); }
      });
    }

    function clearError(name) {
      var wrap = wrapOf(name);
      var old = $('.error', wrap);
      if (old) { old.remove(); }
      $all('[aria-invalid]', wrap).concat(wrap.hasAttribute('aria-invalid') ? [wrap] : []).forEach(function (el) {
        el.removeAttribute('aria-invalid');
        var d = (el.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== 'e-' + name; });
        if (d.length) { el.setAttribute('aria-describedby', d.join(' ')); } else { el.removeAttribute('aria-describedby'); }
      });
    }
    function setError(name, message) {
      clearError(name);
      var wrap = wrapOf(name);
      var target = wrap.tagName === 'FIELDSET' ? wrap : $('input, select, textarea', wrap);
      var p = document.createElement('p');
      p.className = 'error';
      p.id = 'e-' + name;
      p.textContent = message;
      wrap.appendChild(p);
      target.setAttribute('aria-invalid', 'true');
      target.setAttribute('aria-describedby', ((target.getAttribute('aria-describedby') || '') + ' e-' + name).trim());
    }

    // As mesmas regras do sistema real (obrigatório por passo), mais faixa de número, data e e-mail.
    function check(f, a) {
      var v = a[f.name];
      if (!isShown(f, a)) { return ''; }
      if (isEmpty(v)) {
        if (!isRequired(f, a)) { return ''; }
        if (f.type === 'checks') { return 'Marque pelo menos uma opção.'; }
        if (f.type === 'select') { return 'Escolha uma opção.'; }
        if (f.type === 'date') { return 'Informe uma data válida.'; }
        if (f.type === 'number') { return 'Informe um número de ' + f.min + ' a ' + f.max + '.'; }
        if (f.type === 'email') { return 'Informe o e-mail para receber o material.'; }
        return 'Este campo é obrigatório.';
      }
      if (f.type === 'text' && v.length < 3) { return 'Escreva o nome completo.'; }
      if (f.type === 'number') { var n = Number(v); if (isNaN(n) || n < f.min || n > f.max) { return 'Informe um número de ' + f.min + ' a ' + f.max + '.'; } }
      if (f.type === 'date') {
        var d = new Date(v + 'T00:00:00');
        if (isNaN(d.getTime()) || d.getFullYear() < 1900 || d.getTime() > Date.now()) { return 'Informe uma data válida, que já passou.'; }
      }
      if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { return 'Este e-mail parece incompleto. Exemplo: nome@exemplo.com'; }
      return '';
    }
    function validateStep(n) {
      var a = collect();
      var first = null;
      if (n === TOTAL) {
        clearError('consentimento');
        if (!form.elements.consentimento.checked) { setError('consentimento', 'Marque a caixa para enviar a ficha.'); first = form.elements.consentimento; }
      } else {
        STEPS[n - 1].fields.forEach(function (f) {
          var el = f.type === 'checks' ? null : form.elements[f.name];
          // Número digitado fora do padrão vira texto vazio no navegador: avisar em vez de aceitar.
          var bad = el && el.validity && el.validity.badInput;
          var message = bad ? (f.type === 'date' ? 'Informe uma data válida.' : 'Informe só números.') : check(f, a);
          if (message) { setError(f.name, message); if (!first) { first = el || $('input', wrapOf(f.name)); } } else { clearError(f.name); }
        });
      }
      if (first) { first.focus(); }
      return !first;
    }
    function firstInvalidStep() {
      var a = collect();
      for (var i = 0; i < STEPS.length; i++) {
        if (STEPS[i].fields.some(function (f) { return check(f, a) !== ''; })) { return i + 1; }
      }
      return 0;
    }

    function save(flash) {
      db = load();
      var now = new Date();
      db.draft = { step: step, answers: collect(), savedAt: now.toISOString() };
      write(db);
      var el = $('#saved');
      el.textContent = 'Salvo às ' + hhmm(now);
      if (flash) { el.classList.add('flash'); window.setTimeout(function () { el.classList.remove('flash'); }, 1200); }
    }

    function renderReview() {
      var a = collect();
      $('#review').innerHTML = STEPS.map(function (s, i) {
        return '<div class="review-group"><div class="review-head"><h3>' + (i + 1) + '. ' + esc(s.title) + '</h3>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-goto="' + (i + 1) + '" aria-label="Editar ' + esc(s.title) + '">Editar</button></div><dl>' +
          s.fields.filter(function (f) { return isShown(f, a); }).map(function (f) {
            return '<div class="kv"><dt>' + esc(shortLabel(f)) + '</dt><dd>' + esc(display(f, a[f.name])) + '</dd></div>';
          }).join('') + '</dl></div>';
      }).join('');
    }

    function show(n, focus) {
      step = n;
      $all('.step', form).forEach(function (s) { s.hidden = Number(s.getAttribute('data-step')) !== n; });
      if (n === TOTAL) { renderReview(); }
      $('#progress-bar').style.width = ((n - 1) / (TOTAL - 1) * 100) + '%';
      $('#progress').setAttribute('aria-valuenow', String(n));
      $('#progress').setAttribute('aria-valuetext', 'Passo ' + n + ' de ' + TOTAL);
      $('#step-now').textContent = 'Passo ' + n;
      $('#prev').disabled = n === 1;
      $('#next').textContent = n === TOTAL ? 'Enviar ficha' : 'Próximo';
      if (focus) {
        $('.step[data-step="' + n + '"] h2', form).focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }
    }

    function submit() {
      var missing = firstInvalidStep();
      if (missing) { show(missing, true); validateStep(missing); return; }
      if (!validateStep(TOTAL)) { return; }
      db = load();
      var now = new Date().toISOString();
      var sub = { codigo: 'LV-' + db.seq, enviada_em: now, consentimento: { aceito: true, em: now }, respostas: group(collect()) };
      db.seq += 1;
      db.subs.unshift(sub);
      db.draft = null;
      write(db);
      done(sub);
    }

    function done(sub) {
      $('#form-view').hidden = true;
      var view = $('#done-view');
      view.hidden = false;
      view.innerHTML = '<div class="done">' +
        '<svg class="done-icon" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="36"/><path d="M22 37l10 10 19-21" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<h2 tabindex="-1">Ficha enviada</h2>' +
        '<p>Obrigado, ' + esc(flat(sub).nome.split(' ')[0]) + '. Mostre este código para a equipe do estande:</p>' +
        '<p class="code" id="done-code">' + esc(sub.codigo) + '</p>' +
        '<div class="done-actions"><button type="button" class="btn" id="new-form">Preencher nova ficha</button>' +
        '<a class="btn btn-ghost" href="equipe.html">Ver no painel da equipe</a></div>' +
        '<p class="real-note">No sistema real, a ficha pronta é enviada na hora para as ferramentas do próprio cliente, como planilha, sistema de cadastro ou e-mail. Nesta demonstração ela aparece no painel da equipe.</p></div>';
      $('h2', view).focus({ preventScroll: true });
      window.scrollTo(0, 0);
      $('#new-form').addEventListener('click', function () { window.location.reload(); });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (step === TOTAL) { submit(); return; }
      if (!validateStep(step)) { return; }
      show(step + 1, true);
      save(true);
    });
    $('#prev').addEventListener('click', function () { if (step > 1) { show(step - 1, true); save(true); } });
    form.addEventListener('click', function (event) {
      var go = event.target.closest('[data-goto]');
      if (go) { show(Number(go.getAttribute('data-goto')), true); save(true); }
    });
    function onEdit(event) {
      var wrap = event.target.closest('[data-field]');
      if (!wrap) { return; }
      var name = wrap.getAttribute('data-field');
      if ($('.error', wrap)) { clearError(name); }
      syncConditionals();
      if (name !== 'consentimento') { save(false); }
    }
    form.addEventListener('input', onEdit);
    form.addEventListener('change', onEdit);

    // Retomar de onde parou.
    var draft = db.draft;
    if (draft && draft.answers) {
      allFields.forEach(function (f) { setValue(f, draft.answers[f.name]); });
      syncConditionals();
      show(Math.min(Math.max(1, draft.step || 1), TOTAL), false);
      $('#saved').textContent = 'Continuando de onde você parou';
    } else {
      syncConditionals();
      show(1, false);
    }
  }

  // ---------- painel da equipe ----------
  function download(name, mime, text) {
    var url = URL.createObjectURL(new Blob([text], { type: mime }));
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function csvCell(value) {
    var s = String(value);
    if (/^[=+\-@\t\r]/.test(s)) { s = "'" + s; } // não deixar a planilha tratar texto como fórmula
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function toCsv(subs) {
    var fields = [];
    STEPS.forEach(function (s) { s.fields.forEach(function (f) { fields.push(f); }); });
    var head = ['Código', 'Enviada em', 'Consentimento'].concat(fields.map(shortLabel));
    var rows = subs.map(function (sub) {
      var a = flat(sub);
      return [sub.codigo, new Date(sub.enviada_em).toLocaleString('pt-BR'), sub.consentimento && sub.consentimento.aceito ? 'Sim' : 'Não']
        .concat(fields.map(function (f) { return isShown(f, a) && !(f.type !== 'check' && isEmpty(a[f.name])) ? display(f, a[f.name]) : ''; }));
    });
    return '﻿' + [head].concat(rows).map(function (r) { return r.map(csvCell).join(';'); }).join('\r\n') + '\r\n';
  }

  function initStaff() {
    var open = {};
    function login(error) {
      $('#app').innerHTML = demoBar() + '<main class="wrap">' + topBar() +
        '<div class="card login-box"><div class="card-head"><span class="eyebrow">Área da equipe</span><h1>Painel da equipe</h1><p>Digite o PIN para ver as fichas enviadas.</p></div>' +
        '<div class="card-body"><form id="pin-form" novalidate><div class="field"><label for="pin">PIN da equipe</label>' +
        '<input id="pin" name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"' + (error ? ' aria-invalid="true" aria-describedby="pin-error"' : '') + '>' +
        (error ? '<p class="error" id="pin-error" role="alert">PIN incorreto. Tente de novo.</p>' : '') +
        '<p class="hint">Nesta demonstração o PIN é ' + PIN + '.</p></div>' +
        '<button type="submit" class="btn">Entrar</button></form></div></div></main>';
      applyTheme();
      applyFont();
      syncBar();
      var input = $('#pin');
      input.focus();
      $('#pin-form').addEventListener('submit', function (event) {
        event.preventDefault();
        if (input.value === PIN) { session(true); panel(); } else { login(true); }
      });
    }

    function detail(sub) {
      var a = flat(sub);
      return '<div class="detail-grid">' + STEPS.map(function (s) {
        return '<h3>' + esc(s.title) + '</h3>' + s.fields.filter(function (f) { return isShown(f, a); }).map(function (f) {
          return '<div class="kv"><dt>' + esc(shortLabel(f)) + '</dt><dd>' + esc(display(f, a[f.name])) + '</dd></div>';
        }).join('');
      }).join('') + '</div>';
    }

    function panel() {
      db = load();
      var subs = db.subs;
      var count = function (test) { return subs.filter(function (s) { return test(flat(s)); }).length; };
      var has = function (key) { return function (a) { return (a.interesse || []).indexOf(key) !== -1; }; };
      var tiles = [
        [subs.length, 'Fichas enviadas'],
        [count(has('pressao')), 'Querem medir a pressão'],
        [count(has('imc')), 'Querem medir peso e altura'],
        [count(function (a) { return a.quer_material === true; }), 'Pediram material por e-mail']
      ];
      var interestField = STEPS[1].fields[0];
      var profileField = STEPS[0].fields[3];
      var rows = subs.map(function (sub) {
        var a = flat(sub);
        var isOpen = !!open[sub.codigo];
        return '<tr><td class="code-cell">' + esc(sub.codigo) + '</td><td>' + hhmm(new Date(sub.enviada_em)) + '</td>' +
          '<td>' + esc(a.nome) + '</td><td class="col-hide">' + esc(display(profileField, a.perfil)) + '</td>' +
          '<td class="col-hide">' + esc(display(interestField, a.interesse)) + '</td>' +
          '<td><button type="button" class="btn btn-ghost btn-sm" data-open="' + esc(sub.codigo) + '" aria-expanded="' + isOpen + '" aria-label="' + (isOpen ? 'Fechar' : 'Ver') + ' ficha de ' + esc(a.nome) + '">' + (isOpen ? 'Fechar' : 'Ver ficha') + '</button></td></tr>' +
          (isOpen ? '<tr class="detail"><td colspan="6">' + detail(sub) + '</td></tr>' : '');
      }).join('');

      $('#app').innerHTML = demoBar() + '<main class="wrap wrap-wide">' + topBar() +
        '<div class="panel-head"><div><h1>Painel da equipe</h1><p>Fichas enviadas pelos visitantes do estande. Atualiza sozinho quando chega uma nova.</p></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="logout">Sair</button></div>' +
        '<div class="tiles">' + tiles.map(function (t) { return '<div class="tile"><span class="value">' + t[0] + '</span><span class="label">' + t[1] + '</span></div>'; }).join('') + '</div>' +
        '<div class="card"><div class="card-body">' +
        '<div class="toolbar"><a class="btn btn-sm" href="index.html">Abrir a ficha</a><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="export-json"' + (subs.length ? '' : ' disabled') + '>Baixar JSON</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="export-csv"' + (subs.length ? '' : ' disabled') + '>Baixar CSV</button></div>' +
        (subs.length ? '<div class="table-wrap"><table><caption class="sr-only">Fichas enviadas, da mais nova para a mais antiga</caption><thead><tr><th scope="col">Código</th><th scope="col">Hora</th><th scope="col">Nome</th><th scope="col" class="col-hide">Participa como</th><th scope="col" class="col-hide">Quer no estande</th><th scope="col">Ficha</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          : '<p class="empty">Nenhuma ficha enviada ainda.</p>') +
        '<p class="real-note">No sistema real, cada ficha pronta é enviada na hora para as ferramentas do próprio cliente, como planilha, sistema de cadastro ou e-mail. Aqui os botões de baixar fazem esse papel. As fichas LV-101 a LV-104 são exemplos fictícios.</p>' +
        '</div></div></main>';
      applyTheme();
      applyFont();
      syncBar();
    }

    $('#app').innerHTML = demoBar();
    if (session()) { panel(); } else { login(false); }
    wireCommon();
    document.addEventListener('click', function (event) {
      var t = event.target;
      var btn = t.closest('[data-open]');
      if (btn) {
        var code = btn.getAttribute('data-open');
        open[code] = !open[code];
        panel();
        var again = $('[data-open="' + code + '"]');
        if (again) { again.focus(); }
        return;
      }
      if (t.closest('#logout')) { session(false); login(false); return; }
      if (t.closest('#export-json')) {
        var data = { evento: 'ficha.concluida', origem: EVENT + ', estande ' + BRAND + ' (dados fictícios)', exportado_em: new Date().toISOString(), total: load().subs.length, fichas: load().subs };
        download('fichas-estande.json', 'application/json', JSON.stringify(data, null, 2));
        return;
      }
      if (t.closest('#export-csv')) { download('fichas-estande.csv', 'text/csv;charset=utf-8', toCsv(load().subs)); }
    });
    // Outra aba enviou uma ficha: atualizar a lista.
    window.addEventListener('storage', function (event) { if (event.key === KEY && session() && $('#logout')) { panel(); } });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (page === 'equipe') { initStaff(); } else { initForm(); }
  });
}());
