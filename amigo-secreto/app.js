(() => {
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const BASE = location.origin + location.pathname;
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const rand = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const first = (n) => String(n).trim().split(/\s+/)[0];
const money = (v) => v ? 'R$ ' + Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) : 'livre';

/* ---------- storage ---------- */
const KEY = 'amigo-secreto:v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { groups: [], joined: [], wishes: {}, mine: {} }; } catch { return { groups: [], joined: [], wishes: {}, mine: {} }; } };
let db = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(db));
const getGroup = (id) => db.groups.find((g) => g.id === id);

/* ---------- link encoding (embaralha para ninguém ler o nome olhando o link) ---------- */
const SALT = [109, 97, 116, 104, 101, 117, 115, 33, 7, 42, 99];
function enc(obj) {
  const b = new TextEncoder().encode(JSON.stringify(obj));
  const x = b.map((v, i) => v ^ SALT[i % SALT.length] ^ (i * 31 & 255));
  let s = ''; x.forEach((v) => (s += String.fromCharCode(v)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function dec(str) {
  try {
    const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    const b = Uint8Array.from(s, (c, i) => c.charCodeAt(0) ^ SALT[i % SALT.length] ^ (i * 31 & 255));
    return JSON.parse(new TextDecoder().decode(b));
  } catch { return null; }
}

/* ---------- ui helpers ---------- */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
const COLORS = ['#d9472b', '#1f3d33', '#c98a1a', '#7a4fb3', '#2f7cc0', '#c2457a', '#3e8a5c', '#8a5a3c'];
const color = (name) => { let n = 0; for (const c of String(name)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return COLORS[n % COLORS.length]; };
const avatar = (name) => `<span class="avatar" style="background:${color(name)}">${h(first(name).slice(0, 1).toUpperCase())}</span>`;
async function copy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  toast('Copiado');
}
const wa = (text, phone) => { const p = String(phone || '').replace(/\D/g, ''); const num = p ? (p.length <= 11 ? '55' + p : p) : ''; return `https://wa.me/${num}?text=${encodeURIComponent(text)}`; };
async function share(text, url) {
  if (navigator.share) { try { await navigator.share({ text, url }); return true; } catch { return false; } }
  copy(url ? text + '\n' + url : text); return true;
}
function daysTo(date) {
  if (!date) return null;
  const d = new Date(date + 'T00:00:00'); const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((d - t) / 864e5);
}
function dateLabel(date, hora) {
  if (!date) return 'a definir';
  const d = new Date(date + 'T12:00:00');
  const s = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replace('.', '');
  return s + (hora ? ' · ' + hora : '');
}
function countdown(date) {
  const n = daysTo(date);
  if (n === null) return '';
  if (n > 1) return `faltam ${n} dias`;
  if (n === 1) return 'é amanhã';
  if (n === 0) return 'é hoje!';
  return 'já aconteceu';
}
const top = (backHref, backLabel = 'Voltar') => `<div class="top">${backHref ? `<a class="back" href="${backHref}">← ${h(backLabel)}</a>` : `<a class="brand" href="#/"><img src="icon.svg" alt="">Amigo secreto</a>`}</div>`;
const dock = (html) => `<div class="dock"><div>${html}</div></div>`;

/* ---------- confetti ---------- */
function confetti() {
  const cv = $('#confetti'); const ctx = cv.getContext('2d');
  const W = (cv.width = innerWidth * devicePixelRatio), H = (cv.height = innerHeight * devicePixelRatio);
  const cols = ['#d9472b', '#f2c14e', '#1f3d33', '#ffffff', '#2f7cc0', '#c2457a'];
  const ps = Array.from({ length: 160 }, () => ({ x: W / 2, y: H * 0.45, vx: (Math.random() - 0.5) * 26, vy: -Math.random() * 30 - 8, r: Math.random() * 7 + 4, c: cols[rand(cols.length)], a: Math.random() * 6, s: Math.random() * 0.3 - 0.15 }));
  let f = 0;
  (function tick() {
    ctx.clearRect(0, 0, W, H);
    ps.forEach((p) => { p.vy += 0.9; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.s; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); });
    if (++f < 150) requestAnimationFrame(tick); else ctx.clearRect(0, 0, W, H);
  })();
  if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
}

/* ---------- draw ---------- */
function sortear(people, excl) {
  const ids = people.map((p) => p.id);
  const bad = new Set(); excl.forEach(([a, b]) => { bad.add(a + '|' + b); bad.add(b + '|' + a); });
  const ok = (a, b) => a !== b && !bad.has(a + '|' + b);
  // 1º tenta uma roda única (a revelação passa de pessoa em pessoa até o fim)
  for (let t = 0; t < 5000; t++) {
    const o = shuffle(ids); let good = true;
    for (let i = 0; i < o.length; i++) if (!ok(o[i], o[(i + 1) % o.length])) { good = false; break; }
    if (good) { const m = {}; o.forEach((id, i) => (m[id] = o[(i + 1) % o.length])); return { pairs: m, cycle: true }; }
  }
  for (let t = 0; t < 20000; t++) {
    const o = shuffle(ids); let good = true;
    for (let i = 0; i < ids.length; i++) if (!ok(ids[i], o[i])) { good = false; break; }
    if (good) { const m = {}; ids.forEach((id, i) => (m[id] = o[i])); return { pairs: m, cycle: false }; }
  }
  return null;
}
function linkFor(g, giver) {
  const to = g.people.find((p) => p.id === g.draw.pairs[giver.id]);
  const payload = { v: 1, g: { id: g.id, n: g.name, d: g.date, h: g.time, val: g.value, loc: g.place, t: g.theme, o: g.notes }, r: g.draw.round, me: giver.name, to: to.name, all: g.people.map((p) => p.name), org: g.people.find((p) => p.id === g.org)?.name || '' };
  return BASE + '#/v/' + enc(payload);
}
function msgFor(g, giver) {
  return `🎁 Amigo secreto ${g.name}\n\n${first(giver.name)}, este é o SEU link secreto. Não mostre pra ninguém:\n${linkFor(g, giver)}\n\n${g.value ? 'Valor: ' + money(g.value) + '\n' : ''}${g.date ? 'Dia: ' + dateLabel(g.date, g.time) + '\n' : ''}${g.place ? 'Local: ' + g.place : ''}`.trim();
}

/* ---------- views ---------- */
function home() {
  const flakes = Array.from({ length: 18 }, () => `<i style="left:${rand(100)}%;animation-duration:${6 + rand(8)}s;animation-delay:-${rand(10)}s;opacity:${0.3 + Math.random() * 0.6}"></i>`).join('');
  const groups = db.groups.slice().reverse();
  const joined = db.joined.slice().reverse();
  app.innerHTML = `
  ${top()}
  <section class="hero fade">
    <div class="snow">${flakes}</div>
    ${giftSvg('gift')}
    <h1>Amigo<br><em>secreto</em><br>sem papelzinho.</h1>
    <p>Sorteio justo pelo celular, link secreto para cada pessoa e lista de desejos. Ninguém vê o resultado, nem você.</p>
    <a class="btn gold" href="#/novo">Criar amigo secreto</a>
  </section>

  ${groups.length ? `<div class="section-title"><h2>Seus grupos</h2><span class="muted small">você organiza</span></div>
  <div class="card">${groups.map((g) => `
    <a class="group-item" href="#/g/${g.id}">
      <span class="em">${g.draw ? '🎁' : '📝'}</span>
      <span class="grow"><b>${h(g.name)}</b><br><span class="muted small">${g.people.length} pessoas · ${h(dateLabel(g.date))}</span></span>
      ${g.draw && !g.stale ? `<span class="pill ok">sorteado</span>` : `<span class="pill warn">${g.stale ? 'refazer' : 'rascunho'}</span>`}
    </a>`).join('')}</div>` : ''}

  ${joined.length ? `<div class="section-title"><h2>Você participa</h2></div>
  <div class="card">${joined.map((j) => `
    <a class="group-item" href="#/v/${j.code}">
      <span class="em">🤫</span>
      <span class="grow"><b>${h(j.name)}</b><br><span class="muted small">${h(countdown(j.date) || 'abrir meu sorteio')}</span></span>
      <span>→</span>
    </a>`).join('')}</div>` : ''}

  <div class="section-title"><h2>Como funciona</h2></div>
  <div class="card"><ol class="steps">
    <li><span><b>Monte o grupo.</b> Nomes, valor, data e quem não pode tirar quem (casais, por exemplo).</span></li>
    <li><span><b>Sorteie.</b> O app sorteia em roda: a revelação passa de um para o outro até fechar.</span></li>
    <li><span><b>Mande os links.</b> Cada um recebe o seu no WhatsApp, raspa e descobre quem tirou.</span></li>
    <li><span><b>Listas de desejos.</b> Cada pessoa manda a sua no grupo e o app ainda sugere presentes no valor.</span></li>
  </ol></div>
  <p class="muted small" style="text-align:center;margin-top:22px">Tudo fica neste celular. Nada vai para servidor.</p>`;
}

function giftSvg(cls) {
  return `<svg class="${cls}" viewBox="0 0 120 120" aria-hidden="true"><rect x="18" y="52" width="84" height="58" rx="6" fill="#d9472b"/><rect x="12" y="38" width="96" height="20" rx="5" fill="#e8553a"/><rect x="54" y="38" width="12" height="72" fill="#f2c14e"/><path d="M60 38c-8-18-30-18-26-5 2 7 15 7 26 5zm0 0c8-18 30-18 26-5-2 7-15 7-26 5z" fill="none" stroke="#f2c14e" stroke-width="6" stroke-linejoin="round"/></svg>`;
}

/* ----- editor ----- */
function editor(id) {
  const g = id ? structuredClone(getGroup(id)) : { id: uid(), name: '', date: '', time: '', value: '', place: '', theme: '', notes: '', people: [], excl: [], org: null, draw: null, sent: {} };
  if (id && !getGroup(id)) return notFound();
  const original = id ? JSON.stringify({ p: getGroup(id).people.map((p) => p.id), e: getGroup(id).excl }) : '';

  function render() {
    const opts = g.people.map((p) => `<option value="${p.id}">${h(p.name)}</option>`).join('');
    app.innerHTML = `
    ${top(id ? '#/g/' + id : '#/', id ? 'Grupo' : 'Início')}
    <div class="stack fade">
      <h1 style="font-size:36px">${id ? 'Editar grupo' : 'Novo amigo secreto'}</h1>
      <div class="card stack">
        <label class="f"><span>Nome do grupo</span><input id="f-name" maxlength="40" placeholder="Ex.: Família Villanova 2026" value="${h(g.name)}"></label>
        <div class="grid2">
          <label class="f"><span>Valor do presente</span><input id="f-value" inputmode="numeric" placeholder="R$ 100" value="${h(g.value)}"></label>
          <label class="f"><span>Tema (opcional)</span><input id="f-theme" maxlength="30" placeholder="Ex.: chocolate" value="${h(g.theme)}"></label>
        </div>
        <div class="grid2">
          <label class="f"><span>Dia da troca</span><input id="f-date" type="date" value="${h(g.date)}"></label>
          <label class="f"><span>Horário</span><input id="f-time" type="time" value="${h(g.time)}"></label>
        </div>
        <label class="f"><span>Local</span><input id="f-place" maxlength="60" placeholder="Ex.: casa da vó" value="${h(g.place)}"></label>
        <label class="f"><span>Recado para todos (opcional)</span><textarea id="f-notes" maxlength="200" placeholder="Ex.: cada um leva um prato">${h(g.notes)}</textarea></label>
      </div>

      <div class="section-title" style="margin-top:22px"><h2>Participantes</h2><span class="pill">${g.people.length}</span></div>
      <div class="card">
        <form id="add" class="row">
          <input id="p-name" class="grow" maxlength="30" placeholder="Nome" autocomplete="off" aria-label="Nome">
          <input id="p-phone" style="width:42%" inputmode="tel" placeholder="WhatsApp (opc.)" aria-label="WhatsApp">
          <button class="icon-btn" style="background:var(--pine);color:#fff;width:52px;height:52px;border-radius:14px" aria-label="Adicionar">＋</button>
        </form>
        <div style="margin-top:8px">${g.people.length ? g.people.map((p) => `
          <div class="person">${avatar(p.name)}
            <div class="grow"><div class="name">${h(p.name)} ${g.org === p.id ? '<span class="pill" style="margin-left:4px">organiza</span>' : ''}</div><div class="sub">${p.phone ? h(p.phone) : 'sem número'}</div></div>
            <button class="icon-btn" data-org="${p.id}" style="opacity:${g.org === p.id ? 1 : .35}" title="Marcar como organizador" aria-label="Marcar ${h(p.name)} como organizador">👑</button>
            <button class="icon-btn" data-del="${p.id}" aria-label="Remover ${h(p.name)}">✕</button>
          </div>`).join('') : `<div class="empty">Adicione pelo menos 3 pessoas. Você também entra na lista.</div>`}</div>
        ${g.people.length > 1 ? `<button class="btn soft sm" id="bulk" style="margin-top:8px">Colar vários nomes</button>` : `<button class="btn soft sm" id="bulk" style="margin-top:8px">Colar lista de nomes</button>`}
      </div>

      <div class="section-title" style="margin-top:22px"><h2>Quem não tira quem</h2></div>
      <div class="card stack">
        <p class="muted small">Casais, quem mora junto ou quem tirou um ao outro no ano passado.</p>
        ${g.people.length >= 2 ? `<div class="row"><select id="x-a" class="grow" aria-label="Pessoa 1">${opts}</select><span>×</span><select id="x-b" class="grow" aria-label="Pessoa 2">${opts.replace('<option ', '<option ') }</select><button class="icon-btn" id="x-add" aria-label="Adicionar restrição">＋</button></div>` : ''}
        <div>${g.excl.map(([a, b], i) => { const A = g.people.find((p) => p.id === a), B = g.people.find((p) => p.id === b); return A && B ? `<div class="excl"><span>${h(A.name)} × ${h(B.name)}</span><button class="icon-btn" data-xdel="${i}" aria-label="Remover restrição">✕</button></div>` : ''; }).join('')}</div>
      </div>
    </div>
    ${dock(`<button class="btn block" id="save">${id ? 'Salvar' : 'Salvar e ir para o sorteio'}</button>`)}`;

    const sync = () => { g.name = $('#f-name').value.trim(); g.value = $('#f-value').value.replace(/\D/g, ''); g.theme = $('#f-theme').value.trim(); g.date = $('#f-date').value; g.time = $('#f-time').value; g.place = $('#f-place').value.trim(); g.notes = $('#f-notes').value.trim(); };
    const addPerson = (name, phone = '') => {
      name = name.trim().replace(/\s+/g, ' ');
      if (!name) return false;
      if (g.people.some((p) => p.name.toLowerCase() === name.toLowerCase())) { toast(name + ' já está na lista'); return false; }
      g.people.push({ id: uid(), name, phone: phone.trim() });
      if (!g.org) g.org = g.people[0].id;
      return true;
    };
    $('#add').onsubmit = (e) => { e.preventDefault(); sync(); if (addPerson($('#p-name').value, $('#p-phone').value)) { render(); $('#p-name').focus(); } };
    $('#bulk').onclick = () => {
      sync();
      const txt = prompt('Cole os nomes, um por linha ou separados por vírgula:');
      if (!txt) return;
      let n = 0; txt.split(/[\n,;]+/).forEach((s) => { if (addPerson(s)) n++; });
      render(); toast(n + ' adicionados');
    };
    $$('[data-del]').forEach((b) => (b.onclick = () => { sync(); const pid = b.dataset.del; g.people = g.people.filter((p) => p.id !== pid); g.excl = g.excl.filter(([a, c]) => a !== pid && c !== pid); if (g.org === pid) g.org = g.people[0]?.id || null; render(); }));
    $$('[data-org]').forEach((b) => (b.onclick = () => { sync(); g.org = b.dataset.org; render(); toast('Organizador marcado'); }));
    $$('[data-xdel]').forEach((b) => (b.onclick = () => { sync(); g.excl.splice(+b.dataset.xdel, 1); render(); }));
    if ($('#x-add')) {
      if (g.people[1]) $('#x-b').value = g.people[1].id;
      $('#x-add').onclick = () => {
        sync(); const a = $('#x-a').value, b = $('#x-b').value;
        if (a === b) return toast('Escolha duas pessoas diferentes');
        if (g.excl.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return toast('Essa já existe');
        g.excl.push([a, b]); render();
      };
    }
    $('#save').onclick = () => {
      sync();
      if (!g.name) { $('#f-name').focus(); return toast('Dê um nome ao grupo'); }
      if (g.people.length < 3) return toast('Precisa de pelo menos 3 pessoas');
      if (g.draw && JSON.stringify({ p: g.people.map((p) => p.id), e: g.excl }) !== original) g.stale = true;
      if (id) db.groups = db.groups.map((x) => (x.id === id ? g : x)); else db.groups.push(g);
      save(); location.hash = '#/g/' + g.id;
    };
  }
  render();
}

/* ----- group ----- */
function group(id) {
  const g = getGroup(id); if (!g) return notFound();
  g.sent = g.sent || {};
  const drawn = g.draw && !g.stale;
  const sentN = drawn ? g.people.filter((p) => g.sent[p.id]).length : 0;
  app.innerHTML = `
  ${top('#/', 'Início')}
  <div class="stack fade">
    <section class="card pine stack">
      <div class="row"><h1 class="grow" style="font-size:34px">${h(g.name)}</h1></div>
      ${g.theme ? `<span class="pill red">tema: ${h(g.theme)}</span>` : ''}
      <div class="facts">
        <div class="fact"><b>${g.people.length}</b><span>pessoas</span></div>
        <div class="fact"><b>${h(money(g.value))}</b><span>valor</span></div>
        <div class="fact"><b>${g.date ? h(String(Math.max(daysTo(g.date), 0))) : '?'}</b><span>${g.date ? 'dias' : 'sem data'}</span></div>
      </div>
      <p class="muted small">${h(dateLabel(g.date, g.time))}${g.place ? ' · ' + h(g.place) : ''}</p>
      ${drawn ? `<div><div class="row small" style="justify-content:space-between;margin-bottom:6px"><span>Links enviados</span><b>${sentN} de ${g.people.length}</b></div><div class="progress"><i style="width:${(sentN / g.people.length) * 100}%"></i></div></div>` : ''}
    </section>

    ${g.stale ? `<div class="card" style="border-color:#f0b47a;background:#fff3e6"><b>A lista mudou depois do sorteio.</b><p class="small muted">Faça um novo sorteio e mande o link novo para todo mundo. O link novo mostra o nº do sorteio, e quem abrir ele não consegue mais usar o antigo.</p></div>` : ''}

    ${drawn ? `
      <div class="section-title"><h2>Mandar os links</h2><span class="muted small">sorteio nº ${g.draw.round}</span></div>
      <div class="card">
        <p class="muted small" style="margin-bottom:6px">Cada link mostra só o nome que aquela pessoa tirou. Toque em enviar e escolha a conversa.</p>
        ${g.people.map((p) => `
        <div class="person">${avatar(p.name)}
          <div class="grow"><div class="name">${h(p.name)}</div><div class="sub">${g.sent[p.id] ? '✓ enviado' : 'ainda não enviado'}</div></div>
          <button class="icon-btn" data-copy="${p.id}" aria-label="Copiar link de ${h(p.name)}">⧉</button>
          <a class="btn wa sm" data-send="${p.id}" href="${wa(msgFor(g, p), p.phone)}" target="_blank" rel="noopener">Enviar</a>
        </div>`).join('')}
      </div>
      <div class="row wrap">
        <a class="btn soft sm" href="#/g/${g.id}/festa">🎉 Modo festa</a>
        <button class="btn soft sm" id="ics">📅 Agenda</button>
        <button class="btn soft sm" id="group-msg">💬 Aviso pro grupo</button>
        <button class="btn soft sm" id="peek">👀 Ver resultado</button>
      </div>` : `
      <div class="section-title"><h2>Participantes</h2></div>
      <div class="card">${g.people.map((p) => `<div class="person">${avatar(p.name)}<div class="grow name">${h(p.name)}</div></div>`).join('')}</div>
      ${g.excl.length ? `<p class="muted small">${g.excl.length} restrição(ões) de quem não tira quem.</p>` : ''}`}

    <div class="row wrap" style="margin-top:8px">
      <a class="btn soft sm" href="#/g/${g.id}/editar">✏️ Editar ou adicionar gente</a>
      <button class="btn soft sm" id="del" style="color:var(--red)">Apagar grupo</button>
    </div>
  </div>
  ${drawn ? dock(`<button class="btn ghost block" id="redo" style="color:var(--pine)">Sortear de novo</button>`) : dock(`<button class="btn block" id="draw">🎲 Sortear agora</button>`)}`;

  const doDraw = () => {
    const r = sortear(g.people, g.excl);
    if (!r) return toast('Restrições demais: não há sorteio possível');
    g.draw = { pairs: r.pairs, cycle: r.cycle, round: (g.draw?.round || 0) + 1, at: Date.now() };
    g.sent = {}; g.stale = false; save();
    drawAnimation(g, () => group(id));
  };
  $('#draw') && ($('#draw').onclick = doDraw);
  $('#redo') && ($('#redo').onclick = () => confirmDialog('Sortear de novo?', 'Vai ter que mandar o link novo para todo mundo e avisar para ignorarem o antigo.', 'Sortear de novo', doDraw));
  $$('[data-send]').forEach((a) => a.addEventListener('click', () => { g.sent[a.dataset.send] = true; save(); setTimeout(() => group(id), 400); }));
  $$('[data-copy]').forEach((b) => (b.onclick = () => { const p = g.people.find((x) => x.id === b.dataset.copy); copy(msgFor(g, p)); g.sent[p.id] = true; save(); setTimeout(() => group(id), 600); }));
  $('#del').onclick = () => confirmDialog('Apagar grupo?', 'Isso apaga o grupo deste celular. Os links já enviados continuam abrindo.', 'Apagar', () => { db.groups = db.groups.filter((x) => x.id !== id); save(); location.hash = '#/'; });
  $('#ics') && ($('#ics').onclick = () => ics({ n: g.name, d: g.date, h: g.time, loc: g.place, val: g.value }));
  $('#group-msg') && ($('#group-msg').onclick = () => {
    const t = `🎁 Sorteio do amigo secreto ${g.name} feito!\n\nCada um vai receber um link só seu no privado. Abra sozinho e raspe pra descobrir quem tirou.\n${g.value ? '\nValor: ' + money(g.value) : ''}${g.date ? '\nDia: ' + dateLabel(g.date, g.time) : ''}${g.place ? '\nLocal: ' + g.place : ''}${g.theme ? '\nTema: ' + g.theme : ''}${g.notes ? '\n\n' + g.notes : ''}\n\nNo seu link dá pra montar a lista de desejos e mandar aqui no grupo 😉`;
    location.href = wa(t);
  });
  $('#peek') && ($('#peek').onclick = () => peek(g));
}

function drawAnimation(g, done) {
  const names = g.people.map((p) => p.name);
  app.innerHTML = `<div class="reveal-wrap fade" style="padding-top:18vh"><p class="muted">Sorteando ${names.length} pessoas…</p><div class="big-name" id="spin" style="color:var(--red)">…</div><p class="muted small">ninguém vai ver o resultado</p></div>`;
  let i = 0; const el = $('#spin');
  const t = setInterval(() => { el.textContent = '🎁 ' + first(names[i++ % names.length]); }, 90);
  setTimeout(() => { clearInterval(t); el.textContent = 'Pronto!'; confetti(); setTimeout(done, 900); }, 1700);
}

function confirmDialog(title, text, ok, fn) {
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="stack"><h3>${h(title)}</h3><p class="muted">${h(text)}</p><div class="row"><button class="btn soft grow" value="no">Cancelar</button><button class="btn grow" value="ok">${h(ok)}</button></div></div>`;
  document.body.append(d); d.showModal();
  d.addEventListener('click', (e) => { if (e.target.value === 'ok') fn(); if (e.target.value || e.target === d) { d.close(); d.remove(); } });
}

function peek(g) {
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="stack"><h3>Ver o resultado inteiro?</h3><p class="muted small">Só para emergência (alguém perdeu o link). Se você também participa, vai estragar a surpresa.</p>
  <button class="btn block hold" id="hold"><i></i><span>Segure para ver</span></button><button class="btn soft block" value="no">Fechar</button><div id="res"></div></div>`;
  document.body.append(d); d.showModal();
  const btn = $('#hold', d), bar = $('i', btn); let t0, raf;
  const stop = () => { cancelAnimationFrame(raf); bar.style.width = '0'; };
  const step = () => { const p = Math.min((Date.now() - t0) / 1500, 1); bar.style.width = p * 100 + '%'; if (p < 1) raf = requestAnimationFrame(step); else { btn.remove(); $('#res', d).innerHTML = `<ul class="result-list">${g.people.map((p) => `<li><span>${h(p.name)}</span><span>→ ${h(g.people.find((x) => x.id === g.draw.pairs[p.id]).name)}</span></li>`).join('')}</ul>`; } };
  btn.addEventListener('pointerdown', () => { t0 = Date.now(); step(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
  d.addEventListener('click', (e) => { if (e.target.value === 'no' || e.target === d) { d.close(); d.remove(); } });
}

/* ----- party mode ----- */
function party(id) {
  const g = getGroup(id); if (!g || !g.draw) return notFound();
  app.innerHTML = `
  ${top('#/g/' + id, 'Grupo')}
  <div class="stack fade reveal-wrap">
    <h1>Hora da<br>revelação</h1>
    <p class="muted">${g.draw.cycle ? 'O sorteio fez uma roda só: quem é revelado continua, até voltar em quem começou.' : 'Quando a roda fechar, quem ainda não foi chamado começa uma nova.'}</p>
    <div class="card pine"><p class="muted small">Quem começa?</p><div class="big-name" id="who">?</div><button class="btn gold" id="spin">Sortear quem começa</button></div>
    <div class="card" style="text-align:left"><h3>Como revelar</h3>
      <ol class="steps" style="margin-top:12px">
        <li><span>Dê 3 dicas sobre a pessoa, da mais difícil para a mais fácil.</span></li>
        <li><span>A roda tenta adivinhar. Errou? Mais uma dica.</span></li>
        <li><span>Entregue o presente, abraço, e quem recebeu continua.</span></li>
      </ol>
    </div>
    <div class="card" style="text-align:left"><h3>Precisa de dica?</h3><p class="muted small" style="margin:6px 0 12px">Toque para sortear um começo de frase.</p><p id="tip" style="font:700 20px var(--display)">${h(tips[0])}</p><button class="btn soft sm" id="tipbtn" style="margin-top:12px">Outra</button></div>
  </div>`;
  $('#spin').onclick = () => {
    const names = shuffle(g.people.map((p) => p.name)); let i = 0, delay = 50; const el = $('#who');
    const go = () => { el.textContent = first(names[i++ % names.length]); delay *= 1.13; if (delay < 420) setTimeout(go, delay); else { el.textContent = names[(i - 1) % names.length]; confetti(); } };
    go();
  };
  $('#tipbtn').onclick = () => { $('#tip').textContent = tips[rand(tips.length)]; };
}
const tips = ['Meu amigo secreto nunca sai de casa sem…', 'Se meu amigo secreto fosse uma comida, seria…', 'Meu amigo secreto já me fez rir quando…', 'Meu amigo secreto é a pessoa mais … do grupo', 'Uma mania do meu amigo secreto é…', 'Meu amigo secreto fala muito a palavra…', 'No karaokê, meu amigo secreto cantaria…', 'Meu amigo secreto chega sempre…', 'Se meu amigo secreto fosse um bicho, seria…', 'A série favorita do meu amigo secreto é…'];

/* ----- reveal (participante) ----- */
function reveal(code) {
  const d = dec(code); if (!d || !d.to) return notFound('Esse link não abriu. Peça para quem organiza mandar de novo.');
  const g = d.g;
  const known = db.joined.find((j) => j.id === g.id && j.me === d.me);
  if (known && known.r > d.r) return notFound(`Este link é de um sorteio antigo (nº ${d.r}). Procure o link mais novo, do sorteio nº ${known.r}.`);
  db.joined = db.joined.filter((j) => !(j.id === g.id && j.me === d.me));
  db.joined.push({ id: g.id, me: d.me, r: d.r, name: g.n, date: g.d, code });
  save();
  const seen = known && known.r === d.r && known.seen;

  app.innerHTML = `
  ${top()}
  <div class="reveal-wrap fade">
    <p class="muted">${h(g.n)}${d.r > 1 ? ` · sorteio nº ${d.r}` : ''}</p>
    <h1 style="font-size:40px;margin-top:6px">Oi, ${h(first(d.me))}!</h1>
    <p class="muted" style="margin-top:8px">${seen ? 'Você já abriu. Raspe de novo se precisar lembrar.' : 'Confira se está sozinho. Abra o presente.'}</p>
    <button class="envelope" id="env" aria-label="Abrir o presente">
      <svg viewBox="0 0 120 120"><rect x="18" y="52" width="84" height="58" rx="6" fill="#d9472b"/><rect x="54" y="52" width="12" height="58" fill="#f2c14e"/>
      <g class="lid"><rect x="12" y="38" width="96" height="20" rx="5" fill="#e8553a"/><rect x="54" y="38" width="12" height="20" fill="#f2c14e"/><path d="M60 38c-8-18-30-18-26-5 2 7 15 7 26 5zm0 0c8-18 30-18 26-5-2 7-15 7-26 5z" fill="none" stroke="#f2c14e" stroke-width="6" stroke-linejoin="round"/></g></svg>
    </button>
    <div id="after" hidden>
      <div class="scratch" id="scratch"><div><p class="muted small">Você tirou</p><div class="who">${h(d.to)}</div></div><canvas id="sc"></canvas></div>
      <p class="hint" id="hint" style="margin-top:10px">Raspe com o dedo ✨ <button class="btn soft sm" id="skip" style="margin-left:6px">Mostrar direto</button></p>
    </div>
  </div>
  <div id="more" hidden class="stack" style="margin-top:22px"></div>`;

  const env = $('#env');
  env.onclick = () => { env.classList.add('open'); if (navigator.vibrate) navigator.vibrate(20); setTimeout(() => { env.hidden = true; $('#after').hidden = false; scratchCard(() => done()); }, 550); };
  $('#skip') && ($('#skip').onclick = () => { $('#sc').classList.add('gone'); done(); });
  let fin = false;
  function done() {
    if (fin) return; fin = true;
    $('#hint').innerHTML = `<b>Segredo guardado.</b> Ninguém mais sabe.`;
    confetti();
    const j = db.joined.find((x) => x.id === g.id && x.me === d.me); j.seen = true; save();
    participantExtras(d, code);
  }
}

function scratchCard(onDone) {
  const box = $('#scratch'), cv = $('#sc'), ctx = cv.getContext('2d');
  const r = box.getBoundingClientRect(), dpr = devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.scale(dpr, dpr);
  const grd = ctx.createLinearGradient(0, 0, r.width, r.height);
  grd.addColorStop(0, '#d8c08a'); grd.addColorStop(0.5, '#f2d98f'); grd.addColorStop(1, '#c9a75a');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, r.width, r.height);
  ctx.fillStyle = 'rgba(80,60,20,.55)'; ctx.font = '700 18px system-ui'; ctx.textAlign = 'center';
  for (let y = 22; y < r.height; y += 34) for (let x = (y / 34) % 2 ? 30 : 0; x < r.width + 40; x += 60) ctx.fillText('🎁', x, y);
  ctx.fillStyle = 'rgba(60,40,10,.8)'; ctx.font = '800 20px system-ui'; ctx.fillText('RASPE AQUI', r.width / 2, r.height / 2 + 7);
  ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 38;
  let down = false, last = null, checks = 0;
  const pos = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointerdown', (e) => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.arc(...last, 19, 0, 7); ctx.fill(); });
  cv.addEventListener('pointermove', (e) => {
    if (!down) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke(); last = p;
    if (++checks % 12 === 0) {
      const data = ctx.getImageData(0, 0, cv.width, cv.height).data; let clear = 0;
      for (let i = 3; i < data.length; i += 64) if (data[i] === 0) clear++;
      if (clear / (data.length / 64) > 0.5) { cv.classList.add('gone'); onDone(); }
    }
  });
  ['pointerup', 'pointercancel'].forEach((ev) => cv.addEventListener(ev, () => (down = false)));
}

function participantExtras(d, code) {
  const g = d.g, more = $('#more'); more.hidden = false;
  const wkey = g.id + '|' + d.me;
  const mine = db.mine[wkey] || { w: ['', '', ''], gosto: '', nao: '', tam: '' };
  const theirs = db.wishes[g.id + '|' + d.to];
  const days = countdown(g.d);
  const sel = new Set(db.interests?.[g.id + '|' + d.to] || []);

  more.innerHTML = `
    <section class="card pine stack">
      <h3>O combinado</h3>
      <div class="facts">
        <div class="fact"><b>${h(money(g.val))}</b><span>valor</span></div>
        <div class="fact"><b style="font-size:16px">${h(dateLabel(g.d))}</b><span>${h(days || 'data')}</span></div>
        <div class="fact"><b style="font-size:16px">${h(g.h || '--')}</b><span>horário</span></div>
      </div>
      ${g.loc ? `<p>📍 ${h(g.loc)}</p>` : ''}${g.t ? `<p>🎀 Tema: <b>${h(g.t)}</b></p>` : ''}${g.o ? `<p class="small">${h(g.o)}</p>` : ''}
      ${g.d ? `<button class="btn gold sm" id="ics" style="align-self:flex-start">📅 Pôr na agenda</button>` : ''}
    </section>

    <section class="card stack">
      <h3>A lista de desejos de ${h(first(d.to))}</h3>
      ${theirs ? wishView(theirs) : `<p class="muted small">Quando ${h(first(d.to))} mandar a lista no grupo, abra o link: ela aparece aqui também.</p>`}
    </section>

    <section class="card stack">
      <h3>Ideias até ${h(money(g.val))}</h3>
      <p class="muted small">Do que ${h(first(d.to))} gosta?</p>
      <div class="chips" id="chips">${Object.entries(window.IDEIAS).map(([k, v]) => `<button class="chip" aria-pressed="${sel.has(k)}" data-k="${h(k)}">${v.e} ${h(k)}</button>`).join('')}</div>
      <div id="ideas"></div>
    </section>

    <section class="card stack">
      <h3>A sua lista de desejos</h3>
      <p class="muted small">Ajude quem te tirou. Monte e mande no grupo: ninguém descobre quem tirou você.</p>
      ${[0, 1, 2].map((i) => `<input data-w="${i}" maxlength="80" placeholder="Desejo ${i + 1}${i === 0 ? ' (ex.: livro de ficção)' : ''}" value="${h(mine.w[i])}">`).join('')}
      <div class="grid2"><input id="w-gosto" maxlength="60" placeholder="Gosto de…" value="${h(mine.gosto)}"><input id="w-nao" maxlength="60" placeholder="Não gosto de…" value="${h(mine.nao)}"></div>
      <input id="w-tam" maxlength="40" placeholder="Tamanhos (roupa, calçado)" value="${h(mine.tam)}">
      <a class="btn wa block" id="w-send" href="#">Mandar minha lista no grupo</a>
    </section>

    <section class="card stack">
      <h3>Ensaie a revelação</h3>
      <p class="muted small">No dia, você dá dicas e a roda adivinha. Comece por:</p>
      <p id="tip" style="font:700 20px var(--display)">${h(tips[rand(tips.length)])}</p>
      <button class="btn soft sm" id="tipbtn" style="align-self:flex-start">Outra dica</button>
    </section>
    <p class="muted small" style="text-align:center">Quem organiza: ${h(d.org || 'o grupo')} · ${d.all.length} pessoas</p>`;

  $('#ics') && ($('#ics').onclick = () => ics(g));
  $('#tipbtn').onclick = () => { $('#tip').textContent = tips[rand(tips.length)]; };
  const renderIdeas = () => {
    const max = Number(g.val) || 9999;
    let list = [];
    const cats = sel.size ? [...sel] : Object.keys(window.IDEIAS);
    cats.forEach((k) => window.IDEIAS[k].itens.forEach(([n, p]) => { if (p <= max * 1.1) list.push({ n, p, e: window.IDEIAS[k].e }); }));
    list = (sel.size ? list.sort((a, b) => Math.abs(max - a.p) - Math.abs(max - b.p)) : shuffle(list)).slice(0, 6);
    $('#ideas').innerHTML = list.length ? list.map((i) => `<div class="idea"><span class="e">${i.e}</span><span class="grow"><b>${h(i.n)}</b><span class="muted small">por volta de ${money(i.p)}</span></span></div>`).join('') : `<p class="muted small">Nada nessa faixa. Tente outro interesse.</p>`;
  };
  $$('#chips .chip').forEach((c) => (c.onclick = () => {
    const k = c.dataset.k; sel.has(k) ? sel.delete(k) : sel.add(k); c.setAttribute('aria-pressed', sel.has(k));
    db.interests = db.interests || {}; db.interests[g.id + '|' + d.to] = [...sel]; save(); renderIdeas();
  }));
  renderIdeas();

  const collect = () => { const m = { w: $$('[data-w]').map((i) => i.value.trim()), gosto: $('#w-gosto').value.trim(), nao: $('#w-nao').value.trim(), tam: $('#w-tam').value.trim() }; db.mine[wkey] = m; save(); return m; };
  $$('#more input').forEach((i) => i.addEventListener('change', collect));
  $('#w-send').onclick = (e) => {
    const m = collect();
    if (!m.w.some(Boolean) && !m.gosto) { e.preventDefault(); return toast('Escreva pelo menos um desejo'); }
    const link = BASE + '#/w/' + enc({ v: 1, gid: g.id, gn: g.n, val: g.val, name: d.me, ...m });
    $('#w-send').href = wa(`🎁 Minha lista de desejos pro amigo secreto ${g.n}:\n${link}`);
  };
}

function wishView(w) {
  const items = (w.w || []).filter(Boolean);
  return `${items.length ? items.map((t, i) => `<div class="wish"><span class="n">${i + 1}</span><span>${h(t)}</span></div>`).join('') : ''}
  ${w.gosto ? `<p>💚 <b>Gosta de:</b> ${h(w.gosto)}</p>` : ''}${w.nao ? `<p>🚫 <b>Não gosta de:</b> ${h(w.nao)}</p>` : ''}${w.tam ? `<p>📏 <b>Tamanhos:</b> ${h(w.tam)}</p>` : ''}`;
}

function wishPage(code) {
  const w = dec(code); if (!w || !w.name) return notFound('Essa lista não abriu.');
  db.wishes[w.gid + '|' + w.name] = w; save();
  const mine = db.joined.find((j) => j.id === w.gid);
  app.innerHTML = `
  ${top()}
  <div class="stack fade">
    <p class="muted">${h(w.gn)}</p>
    <div class="row">${avatar(w.name)}<h1 style="font-size:34px">Lista de ${h(first(w.name))}</h1></div>
    <div class="card">${wishView(w)}</div>
    ${w.val ? `<p class="muted small">Valor combinado: ${h(money(w.val))}</p>` : ''}
    <p class="muted small">Guardada neste celular. ${mine ? 'Se for quem você tirou, ela aparece no seu sorteio.' : ''}</p>
    ${mine ? `<a class="btn block" href="#/v/${mine.code}">Voltar pro meu sorteio</a>` : `<a class="btn soft block" href="#/">Início</a>`}
  </div>`;
}

/* ----- calendar ----- */
function ics(g) {
  if (!g.d) return toast('Sem data definida');
  const day = g.d.replace(/-/g, '');
  const esc = (s) => String(s || '').replace(/[,;\\]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  let when;
  if (g.h) { const st = day + 'T' + g.h.replace(':', '') + '00'; const [hh, mm] = g.h.split(':').map(Number); const e = String(Math.min(hh + 3, 23)).padStart(2, '0') + String(mm).padStart(2, '0') + '00'; when = `DTSTART:${st}\nDTEND:${day}T${e}`; }
  else { const n = new Date(g.d + 'T12:00:00'); n.setDate(n.getDate() + 1); when = `DTSTART;VALUE=DATE:${day}\nDTEND;VALUE=DATE:${n.toISOString().slice(0, 10).replace(/-/g, '')}`; }
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//amigo-secreto//PT', 'BEGIN:VEVENT', 'UID:' + uid() + '@amigo-secreto', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', ...when.split('\n'), 'SUMMARY:' + esc('Amigo secreto: ' + g.n), 'LOCATION:' + esc(g.loc), 'DESCRIPTION:' + esc((g.val ? 'Valor ' + money(g.val) : '') + (g.t ? ' · tema ' + g.t : '')), 'BEGIN:VALARM', 'TRIGGER:-P2D', 'ACTION:DISPLAY', 'DESCRIPTION:Comprar o presente do amigo secreto', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); a.download = 'amigo-secreto.ics'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function notFound(msg = 'Não achei isso por aqui.') {
  app.innerHTML = `${top()}<div class="empty stack fade" style="padding-top:12vh"><div style="font-size:54px">🫥</div><h2>Ops</h2><p>${h(msg)}</p><a class="btn soft" href="#/">Ir para o início</a></div>`;
}

/* ---------- router ---------- */
function route() {
  const hsh = location.hash.slice(1) || '/';
  const parts = hsh.split('/').filter(Boolean);
  scrollTo(0, 0);
  if (!parts.length) return home();
  if (parts[0] === 'novo') return editor();
  if (parts[0] === 'g' && parts[2] === 'editar') return editor(parts[1]);
  if (parts[0] === 'g' && parts[2] === 'festa') return party(parts[1]);
  if (parts[0] === 'g') return group(parts[1]);
  if (parts[0] === 'v') return reveal(parts.slice(1).join('/'));
  if (parts[0] === 'w') return wishPage(parts.slice(1).join('/'));
  notFound();
}
addEventListener('hashchange', () => { db = load(); route(); });
route();
})();
