/* Demo do tcharam: roda toda no navegador e nao guarda nada. */
const app = $('#app'), ARG = new URLSearchParams(location.search); if (ARG.has('e')) document.documentElement.classList.add('e');
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');
const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = { fala: ic('<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>'), marca: ic('<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/>'), ama: ic('<path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z"/>'), vai: ic('<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>'), sino: ic('<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 20h4"/>'), tons: ic('<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>'), volta: ic('<path d="m14 5-7 7 7 7"/>') };
const X = '<button class="x" aria-label="Fechar"><svg viewBox="0 0 18 18"><path d="M2 2l14 14M16 2 2 16"/></svg></button>';
const AMIGOS = ['caio', 'duda', 'bia', 'teo', 'nina'];
let tAv; const avisa = (t) => { const a = $('#av'); a.textContent = t; a.classList.add('on'); clearTimeout(tAv); tAv = setTimeout(() => a.classList.remove('on'), 1900); };
/* camadas abertas, da mais antiga para a mais nova, com o foco a devolver */
const dono = [];
const abreEm = (id) => { const e = $(id); dono.push([id, document.activeElement]); e.inert = false; e.classList.add('on'); };
const fechaEm = (id) => { const e = $(id); if (!e.classList.contains('on')) return; e.classList.remove('on'); e.inert = true; const i = dono.findLastIndex(([x]) => x === id); if (i >= 0) dono.splice(i, 1)[0][1]?.focus?.({ preventScroll: true }); };
const folha = (h, ba) => { $('#fol').innerHTML = `<div class="fo${ba ? ' ba' : ''}" role="dialog" aria-modal="true">${X}${h}</div>`; void $('#fol').offsetWidth; if (!$('#fol').classList.contains('on')) abreEm('#fol'); $('#fol .x').onclick = () => fechaEm('#fol'); };
$('#fol').addEventListener('click', (e) => { if (e.target === $('#fol')) fechaEm('#fol'); });
const K = (p) => ks.find((k) => k.startsWith(p));
const A = { bug: K('bugonia'), sub: K('a-substancia'), pob: K('pobres'), kb: K('kill'), riv: K('rivais'), ara: K('homem-aranha'), wic: K('wicked'), bar: K('barbie'), age: K('o-agente'), car: K('caramelo'), back: K('backrooms'), seu: K('seu-nome'), est: K('estomago'), dra: K('o-drama'), kung: K('kung'), azul: K('o-ultimo'), hell: K('hellraiser'), jv: K('jogos-vorazes-em') };

/* estado */
const minha = Object.fromEntries(ks.map((k) => [k, F[k].n])), gosta = new Set(), quero = new Set();
const CV = { caio: [['caio', null, 'vi Bugonia de novo'], ['eu', null, 'e aí, mudou alguma coisa?'], ['caio', null, 'agora eu desconfio do chefe também'], ['caio', A.back]], duda: [['eu', A.sub], ['duda', null, 'vi ontem com a mão no rosto'], ['duda', null, 'sábado eu vejo sem']], bia: [['bia', A.seu], ['bia', null, 'esse você já viu, né?']], teo: [], nina: [] };

/* entrada */
$('#ent').innerHTML = `<div class="par" aria-hidden="true">${[0, 1, 2, 3].map((c) => `<div>${ks.slice(c * 9, c * 9 + 9).map((k) => cap(k)).join('')}</div>`).join('')}</div><div class="pe"><div id="lgE"></div><button class="bt" id="vai">Abrir a demo</button><p class="av2">Os 59 filmes e as notas são do Matheus. Os amigos são inventados. <a href="../" target="_top">Página do app</a></p></div>`;
const logo = () => LOGOS.estica[1]();
for (const s of ['#lgE', '#lgL']) { $(s).innerHTML = logo(); anima($(s + ' .lg')); }
$('#lgL .lg').onpointerdown = null;
const entra = () => { $('#ent').classList.add('fora'); $('#ent').inert = true; setTimeout(() => anima($('#lgI .lg')), 250); };
$('#vai').onclick = entra;

/* inicio */
const S = [['caio', A.bug, ['a gente riu no começo', 'depois ninguém mais riu']], ['bia', A.pob, ['a cena da dança eu já sei inteira']], ['teo', A.kb, ['minha mãe entrou na sala', 'bem na hora da luta na neve']], ['nina', A.riv, ['saí querendo jogar tênis']], ['duda', A.back, ['dormi de luz acesa', 'e o corredor aqui é amarelo']]];
const P = [['bia', A.age, 'há 20 min', 'Meu pai reconheceu a rua e contou metade do filme antes do filme.', 4.5, [['teo', 'o meu fez igual no cinema']]], ['teo', A.ara, 'há 1 h', 'Pausei umas trinta vezes só para olhar o fundo.', 5, [['nina', 'a parte da Gwen é a minha preferida'], ['caio', 'trinta é pouco']]], ['nina', A.dra, 'há 3 h', 'Fui sem saber nada. Vá sem saber nada.', 4, [['duda', 'obrigada por não contar']]]];
const ult = P.map((p) => p[5]);
const post = ([g, f, q, t, n], i) => `<article class="po"><header>${av(g)}<p><b>${G[g][0]}</b><br><span class="seg">${q}</span></p></header><button class="qd tq" data-f="${f}" style="--k:${rgb(F[f].c)}">${cena(f)}<span><q>${t}</q><small><span>${F[f].t}${ano(F[f])}</span><b>${nota(n)}</b></small></span></button><div class="ac"><div class="emo">${['❤️', '😭', '😂', '😳'].map((e) => `<button aria-label="Reagir com ${e}" aria-pressed="false">${e}</button>`).join('')}</div><button class="ib" data-co="${i}" aria-label="Comentários">${I.fala}<b>${ult[i].length}</b></button><button class="ib" data-q="${f}" aria-label="Quero ver">${I.marca}</button></div></article>`;
const pra = (t, l) => `<section class="pra"><h2>${t}</h2><div class="fx">${l.map((k) => cap(k, `data-f="${k}" aria-label="${F[k].t}"`, 'button')).join('')}</div></section>`;
$('#ini').innerHTML = `<div class="cab"><span id="lgI">${logo()}</span><span class="dr"><button class="ib nu" id="sino" aria-label="Novidades">${I.sino}<b>3</b></button><button data-ir="per" aria-label="Seu perfil">${av('eu')}</button></span></div><div class="st fx">${S.map(([g, f], i) => `<button data-s="${i}" aria-label="Story de ${G[g][0]}">${cena(f)}${av(g)}<b>${G[g][0]}</b></button>`).join('')}</div>${post(P[0], 0)}${pra('Parecidos com Kill Bill: Volume 1', perto(A.kb, 8))}${post(P[1], 1)}${pra('Parecidos com Wicked', perto(A.wic, 8))}${post(P[2], 2)}${pra('Cinema brasileiro', ks.filter((k) => F[k].br))}`;
$$('.emo button').forEach((b) => { b.onclick = () => { const l = b.classList.contains('on'); $$('button', b.parentNode).forEach((x) => { const s = x === b && !l; x.classList.toggle('on', s); x.setAttribute('aria-pressed', s); }); }; });
const queroVer = (k) => { const s = !quero.has(k); if (s) quero.add(k); else quero.delete(k); $$(`[data-q="${k}"]`).forEach((b) => b.classList.toggle('on', s)); avisa(s ? 'Em Quero ver' : 'Saiu de Quero ver'); };
const comenta = (i) => {
  folha('<h2>Comentários</h2><div id="lc"></div><form class="cmp"><input placeholder="Comentar" aria-label="Comentar" maxlength="200"><button class="bt">Enviar</button></form>');
  const d = () => { $('#lc').innerHTML = ult[i].map(([g]) => `<div class="lin">${av(g)}<p><b>${G[g][0]}</b><br><span class="tx"></span></p></div>`).join(''); $$('#lc .tx').forEach((e, n) => { e.textContent = ult[i][n][1]; }); $(`[data-co="${i}"] b`).textContent = ult[i].length; }; d();
  $('#fol form').onsubmit = (e) => { e.preventDefault(); const c = $('#fol input'), t = c.value.trim(); if (!t) return; ult[i].push(['eu', t]); c.value = ''; d(); };
};
$('#sino').onclick = () => { $('#sino b')?.remove(); folha(`<h2>Novidades</h2>${[['bia', A.seu, 'indicou Seu Nome Gravado em Mim'], ['teo', A.kb, 'também deu 5 para Kill Bill: Volume 1'], ['caio', A.back, 'mandou um filme na conversa']].map(([g, k, t]) => `<button class="lin" data-f="${k}">${av(g)}<p><b>${G[g][0]}</b> ${t}</p>${cap(k, '', 'span')}</button>`).join('')}`); };

/* buscar */
const lim = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); let gen = '';
const gens = Object.keys(GEN).map((g) => [g, ks.filter((k) => F[k].g.includes(g)).length]).filter(([, n]) => n > 3).sort((a, b) => b[1] - a[1]);
$('#bus').innerHTML = `<div class="cab"><h1>Buscar</h1></div><label class="bu"><svg viewBox="0 0 20 20"><circle cx="9" cy="9" r="6"/><path d="m14 14 4 4"/></svg><input placeholder="Filme, direção ou pessoa" aria-label="Buscar"></label><div class="fil fx">${gens.map(([g]) => `<button class="ch" data-g="${g}" aria-pressed="false">${GEN[g]}</button>`).join('')}</div><div id="rp"></div><div class="gr" id="rf"></div><p id="rn" class="seg" hidden>Nada com esse nome nestes 59 filmes.</p>`;
const acha = () => {
  const q = lim($('#bus input').value.trim()), f = ks.filter((k) => (!gen || F[k].g.includes(gen)) && lim(`${F[k].t} ${F[k].d} ${F[k].a}`).includes(q)).sort((a, b) => F[b].n - F[a].n), g = q ? AMIGOS.filter((k) => lim(G[k][0]).includes(q)) : [];
  $('#rf').innerHTML = f.map((k) => cap(k, `data-f="${k}" aria-label="${F[k].t}"`, 'button')).join('');
  $('#rp').innerHTML = g.map((k) => `<button class="lin" data-cv="${k}">${av(k)}<p><b>${G[k][0]}</b><span class="seg">Segue você</span></p></button>`).join('');
  $('#rn').hidden = f.length + g.length > 0;
};
$('#bus input').oninput = acha;
$$('[data-g]').forEach((b) => { b.onclick = () => { gen = gen === b.dataset.g ? '' : b.dataset.g; $$('[data-g]').forEach((x) => { const s = x.dataset.g === gen; x.classList.toggle('on', s); x.setAttribute('aria-pressed', s); }); acha(); }; }); acha();

/* conversas */
const fim = (g) => { const m = CV[g].at(-1); return !m ? 'Escolher um filme' : (m[0] === 'eu' ? 'Você: ' : '') + (m[1] ? F[m[1]].t : m[2]); };
const lista = () => { $('#con').innerHTML = `<div class="cab"><h1>Conversas</h1></div>${AMIGOS.map((g) => `<button class="lin" data-cv="${g}">${av(g)}<p><b>${G[g][0]}</b><span class="seg"></span></p></button>`).join('')}`; $$('#con .seg').forEach((e, i) => { e.textContent = fim(AMIGOS[i]); }); }; lista();
const FILA = [A.kung, A.back, A.kb, A.bar, A.jv, A.est, A.ara, A.hell, A.car, A.sub, A.azul, A.wic], BATE = [A.back, A.bar, A.ara, A.car, A.wic], RESP = ['boa', 'esse eu quero', 'sexta?', 'vi faz tempo, quero rever', 'manda mais'];
let nr = 0;
const conversa = (g, aba = 1) => {
  const c = $('#cv'), m0 = CV[g];
  c.innerHTML = `<div class="tp"><button class="ib nu" id="vt" aria-label="Voltar">${I.volta}</button>${av(g)}<span>${G[g][0]}</span></div><div class="sgm"><i></i><button data-x="0">Escolher filme</button><button data-x="1">Conversa</button></div><div class="esc"><div class="mz"></div><div class="dc"><button class="bt v">Hoje não</button><button class="bt">Quero</button></div></div><div class="pap"><div class="msg"></div><form class="cmp"><button type="button" class="ib" id="mais" aria-label="Mandar um filme">+</button><input placeholder="Mensagem" aria-label="Mensagem" maxlength="300"><button class="bt">Enviar</button></form></div>`;
  const ms = $('.msg', c);
  const poe = (novo) => {
    ms.innerHTML = m0.map(([q, k], i) => { const cl = (q === 'eu' ? ' eu2' : '') + (novo && i === m0.length - 1 ? ' ult' : ''); return k ? `<button class="mf${cl}" data-f="${k}">${cap(k, '', 'span')}${F[k].t}</button>` : `<p class="mm${cl}" data-i="${i}"></p>`; }).join('');
    $$('.mm', ms).forEach((e) => { e.textContent = m0[e.dataset.i][2]; }); ms.scrollTop = 1e6;
    const k = m0.findLast((m) => m[1])?.[1]; c.style.setProperty('--c', k ? F[k].c : '#000');
  };
  const manda = (m) => { m0.push(m); if (c.dataset.g === g) poe(1); lista(); if (m[0] === 'eu') setTimeout(() => manda([g, null, RESP[nr++ % RESP.length]]), 1100); };
  c.dataset.g = g; poe();
  const vai = (a) => { $('.sgm', c).classList.toggle('b', a === 1); $('.esc', c).hidden = a === 1; $('.pap', c).hidden = a === 0; $$('.sgm button', c).forEach((b, i) => b.setAttribute('aria-pressed', i === a)); if (a) ms.scrollTop = 1e6; };
  $$('.sgm button', c).forEach((b) => { b.onclick = () => vai(+b.dataset.x); }); vai(aba);
  const joga = cartas($('.mz', c), FILA, (k) => { if (BATE.includes(k)) bateu(k, g, manda, vai); }, (k) => titulo(k));
  $$('.dc .bt', c).forEach((b, i) => { b.onclick = () => joga(i ? 1 : -1); });
  $('#vt').onclick = () => fechaEm('#cv');
  $('form', c).onsubmit = (e) => { e.preventDefault(); const i = $('form input', c), t = i.value.trim(); if (t) { i.value = ''; manda(['eu', null, t]); } };
  $('#mais').onclick = () => { folha(`<h2>Mandar um filme</h2><div class="gr">${ks.slice().sort((a, b) => F[b].n - F[a].n).slice(0, 30).map((k) => cap(k, `data-m="${k}" aria-label="${F[k].t}"`, 'button')).join('')}</div>`); $$('[data-m]').forEach((b) => { b.onclick = () => { fechaEm('#fol'); manda(['eu', b.dataset.m]); }; }); };
  if (!c.classList.contains('on')) abreEm('#cv');
};
const bateu = (k, g, manda, vai) => { const b = $('#bat'); b.innerHTML = `${cena(k)}<div><div class="du">${av('eu')}${av(g)}</div><h2>Vocês dois querem</h2><p>${F[k].t}${ano(F[k])}</p><button class="bt" id="ch">É esse</button><button class="bt v" id="co">Continuar escolhendo</button></div>`; void b.offsetWidth; abreEm('#bat'); $('#co').onclick = () => fechaEm('#bat'); $('#ch').onclick = () => { fechaEm('#bat'); vai(1); manda(['eu', k]); }; };

/* perfil */
const LET = { padrao: ['Padrão', 'inherit', 1, 700], drama: ['Drama', "'Bodoni Moda'", .95, 700], noir: ['Noir', 'Limelight', .86, 400], setenta: ['Anos 70', 'Shrikhand', .86, 400], terror: ['Terror', 'Creepster', 1.1, 400], vhs: ['VHS', 'VT323', 1.25, 400] };
const JEI = { gira: 'Girando', pilha: 'Pilha', parede: 'Parede', fila: 'Lado a lado' }, FUN = { filme: 'Cor do filme', cena: 'Cena', listras: 'Listras', liso: 'Liso' }, CAN = { c14: 'Suaves', c0: 'Retos', c30: 'Redondos' };
const est = { jeito: 'gira', fundo: 'filme', letra: 'padrao', canto: 'c14' }; let filtro = 0;
$('#per').innerHTML = `<div class="fun" aria-hidden="true">${PRE.map((k) => `<i style="background-image:url(${url(k, 'c')});background-position:${F[k].x ?? 50}% 50%"></i>`).join('')}</div><div class="eu"><h1>Matheus</h1><button class="ib" id="per2" aria-label="Personalizar o perfil">${I.tons}</button></div><div class="disco" role="group" aria-label="Os cinco preferidos do Matheus">${PRE.map((k) => cap(k, `aria-label="${F[k].t}"`, 'button')).join('')}</div><div class="diz"><b></b><p></p></div><div class="ab"><button class="bt" id="meu">Ver em story</button><button class="bt v" id="pe2">Personalizar</button></div><p class="num"><span><b>${ks.length}</b> filmes</span><span><b>${ks.filter((k) => F[k].br).length}</b> brasileiros</span><span><b>${ks.filter((k) => F[k].n === 5).length}</b> com nota 5</span></p><div class="fil fx" id="fn">${[0, 5, 4.5, 4, 3.5, 3, 2.5, 1].map((n) => `<button class="ch" data-n="${n}" aria-pressed="false">${n ? 'Nota ' + nota(n) : 'Todos'}</button>`).join('')}</div><div class="mes" id="ms"></div>`;
const grade = () => { $$('#fn .ch').forEach((b) => { const s = +b.dataset.n === filtro; b.classList.toggle('on', s); b.setAttribute('aria-pressed', s); }); $('#ms').innerHTML = ks.filter((k) => !filtro || minha[k] === filtro).sort((a, b) => minha[b] - minha[a]).map((k) => `<button class="tq" data-f="${k}" aria-label="${F[k].t}, nota ${nota(minha[k])}">${cap(k)}${nota(minha[k])}</button>`).join(''); };
$$('#fn .ch').forEach((b) => { b.onclick = () => { filtro = +b.dataset.n; grade(); }; }); grade();
$('#per').style.setProperty('--lis', `linear-gradient(90deg,${PRE.map((k, i) => `${F[k].v}b0 ${i * 20}% ${i * 20 + 20}%`).join(',')})`);
const dk = disco($('#per .disco'), (n) => { const k = PRE[n]; $$('#per .fun i').forEach((x, i) => x.classList.toggle('on', i === n)); $('#per').style.setProperty('--c', F[k].c); $('.diz b').textContent = F[k].t; $('.diz p').textContent = `${F[k].a}. Nota ${nota(F[k].n)}`; }, (i) => titulo(PRE[i]));
const veste = () => { const p = $('#per'), l = LET[est.letra]; p.dataset.fundo = est.fundo; p.style.setProperty('--fn', l[1]); p.style.setProperty('--fe', l[2]); p.style.setProperty('--fp', l[3]); p.style.setProperty('--canto', est.canto.slice(1) + 'px'); dk.jeito(est.jeito); };
let fontes; const personaliza = () => {
  if (!fontes) { fontes = document.createElement('link'); fontes.rel = 'stylesheet'; fontes.href = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:wght@700&family=Creepster&family=Limelight&family=Shrikhand&family=VT323&display=swap'; document.head.append(fontes); }
  const op = (c, o) => `<div class="ops" role="group">${Object.entries(o).map(([k, n]) => `<button class="ch${est[c] === k ? ' on' : ''}" aria-pressed="${est[c] === k}" data-e="${c}" data-o="${k}"${c === 'letra' ? ` style="font-family:${LET[k][1]}"` : ''}>${Array.isArray(n) ? n[0] : n}</button>`).join('')}</div>`;
  folha(`<h2>Seu perfil</h2><h3 style="margin-top:0">Capas</h3>${op('jeito', JEI)}<h3>Fundo</h3>${op('fundo', FUN)}<h3>Letra do nome</h3>${op('letra', LET)}<h3>Cantos</h3>${op('canto', CAN)}`, 1);
  $('#per').scrollTo({ top: 0, behavior: 'smooth' });
  $$('#fol [data-e]').forEach((b) => { b.onclick = () => { est[b.dataset.e] = b.dataset.o; $$(`#fol [data-e="${b.dataset.e}"]`).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); veste(); }; });
};
$('#per2').onclick = $('#pe2').onclick = personaliza; veste();

/* filme */
const VOT = [['nina', 3], ['caio', 3.5], ['duda', 4.5], ['teo', 5]];
const disse = {};
const titulo = (k) => {
  const f = F[k], t = $('#tit'), v = VOT.map(([g, n], i) => [g, n - ((k.length + i) % 2) * .5]); t.style.setProperty('--c', f.c);
  const dur = f.min ? `${Math.floor(f.min / 60)}h${String(f.min % 60).padStart(2, '0')}` : '';
  t.innerHTML = `${X}<div class="he">${cena(k)}<div><h2>${f.t}</h2><p>${[f.a, f.d && 'de ' + f.d, dur].filter(Boolean).join(', ')}</p></div></div><div class="fil fx">${f.g.map((g) => `<button class="ch" data-gg="${g}">${GEN[g] ?? g}</button>`).join('')}</div><p class="sin"></p><div class="tr3"><button data-ama>${I.ama}Favoritar</button><button data-ind>${I.vai}Indicar</button><button data-q="${k}" class="${quero.has(k) ? 'on' : ''}">${I.marca}Quero ver</button></div>${f.y ? `<button class="vid" aria-label="Ver o trailer">${cena(k)}<span class="bt">Trailer</span></button>` : ''}<div class="rg"><h3>Nota</h3><p aria-live="polite"></p><div class="tri"></div><textarea rows="2" maxlength="140" aria-label="Seu comentário" placeholder="Uma frase, se quiser"></textarea><button class="bt" data-sto>Postar nos stories</button></div><div class="pra"><h2>Parecidos</h2><div class="fx">${perto(k, 8).map((o) => cap(o, `data-f="${o}" aria-label="${F[o].t}"`, 'button')).join('')}</div></div>`;
  $('.sin', t).textContent = f.s.length > 260 ? f.s.slice(0, 260).replace(/[\s,.;]+\S*$/, '') + '…' : f.s;
  regua($('.tri', t), v, minha[k], (r, p) => { minha[k] = r; $('.rg p', t).textContent = p ? `Você e ${G[p][0]} deram ${nota(r)}` : `Você deu ${nota(r)}`; });
  const tx = $('.rg textarea', t); tx.value = disse[k] ?? ''; tx.oninput = () => { disse[k] = tx.value; };
  $('[data-sto]', t).onclick = () => {
    const nt = minha[k] ?? 0, x = tx.value.trim(), M = [['estrelas', 'Estrelas'], ...(x ? [['comentario', 'Comentário'], ['tudo', 'Os dois']] : [])]; let m = x ? 'tudo' : 'estrelas', fd = 0, foto = '';
    const faz = () => { folha(`<h2>Postar nos stories</h2><div class="trio" role="group" aria-label="O que mostrar">${M.map(([i, n]) => `<button data-m="${i}" aria-pressed="${i === m}">${n}</button>`).join('')}</div><div class="pre">${stoAva(m, k, 'eu', nt, x, '', fd === 1 ? url(k, 'p') : fd === 2 ? foto : null)}</div><div class="fds" role="group" aria-label="Fundo do story"><button data-fd="0" aria-pressed="${fd === 0}" aria-label="Cena" style="background-image:url(${url(k, 'c')})"></button><button data-fd="1" aria-pressed="${fd === 1}" aria-label="Cartaz" style="background-image:url(${url(k, 'p')})"></button><label class="${fd === 2 ? 'on' : ''}">Sua foto<input type="file" accept="image/*" aria-label="Usar uma foto sua de fundo"></label></div>${x ? '' : '<p>Escreva um comentário na página do filme para ele aparecer aqui.</p>'}<button class="bt">Postar</button>`); $$('#fol [data-m]').forEach((b) => { b.onclick = () => { m = b.dataset.m; faz(); $(`#fol [data-m="${m}"]`).focus({ preventScroll: true }); }; }); $$('#fol [data-fd]').forEach((b) => { b.onclick = () => { fd = +b.dataset.fd; faz(); }; }); $('#fol .fds input').onchange = (e) => { const a = e.target.files[0]; if (!a) return; if (foto) URL.revokeObjectURL(foto); foto = URL.createObjectURL(a); fd = 2; faz(); }; $('#fol .fo>.bt').onclick = () => { fechaEm('#fol'); avisa('Na demo a imagem não é postada'); }; $('#fol .fo').classList.add('alto'); }; faz();
  };
  const a = $('[data-ama]', t), pa = () => { a.classList.toggle('on', gosta.has(k)); a.setAttribute('aria-pressed', gosta.has(k)); }; pa();
  a.onclick = () => { if (gosta.has(k)) gosta.delete(k); else gosta.add(k); pa(); };
  $('[data-ind]', t).onclick = () => { folha(`<h2>Indicar para</h2>${AMIGOS.map((g) => `<button class="lin" data-i="${g}">${av(g)}<p><b>${G[g][0]}</b></p></button>`).join('')}`); $$('#fol [data-i]').forEach((b) => { b.onclick = () => { const g = b.dataset.i; CV[g].push(['eu', k]); lista(); fechaEm('#fol'); avisa(`${G[g][0]} recebeu na conversa`); }; }); };
  const vd = $('.vid', t); if (vd) vd.onclick = () => { const d = document.createElement('div'); d.className = 'vid'; d.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${f.y}?autoplay=1&playsinline=1" title="Trailer" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe>`; vd.replaceWith(d); };
  $$('[data-gg]', t).forEach((b) => { b.onclick = () => { gen = ''; $('#bus input').value = ''; fechaTit(); fechaEm('#cv'); const c = $(`[data-g="${b.dataset.gg}"]`); if (c) c.click(); else acha(); ir('bus'); }; });
  t.scrollTop = 0; if (!t.classList.contains('on')) abreEm('#tit'); $('.x', t).onclick = fechaTit;
};
const fechaTit = () => { $('#tit iframe')?.remove(); fechaEm('#tit'); grade(); };

/* stories: a cena se monta em faixas e a frase entra como legenda */
let sp = 0, sq = 0, tq = 0, rf = 0, uq = 0, par = false, LS = S; const DUR = 4600, sto = $('#sto');
const fecha = () => { cancelAnimationFrame(rf); fechaEm('#sto'); };
const quadro = () => {
  const [g, f, ls] = LS[sp], n = 6; tq = 0;
  sto.innerHTML = `<div class="zo"><div class="fi">${Array.from({ length: n }, (_, i) => `<i style="animation-delay:${i * 45}ms;--y:${i % 2 ? 100 : -100}%${sq ? ';animation:none' : ''}"></i>`).join('')}</div></div><div class="so"></div><div class="bar">${ls.map((_, i) => `<i style="--v:${i < sq ? 1 : 0}"></i>`).join('')}</div><header>${av(g)}<p><b>${G[g][0]}</b><br>${F[f].t}</p></header>${X}<p class="leg${g === 'eu' ? ' bx' : ''}">${ls[sq].split(' ').map((w) => `<span>${w}</span>`).join(' ')}</p>${g === 'eu' ? '' : `<div class="res"><div><button class="bt v" data-r>Quero ver</button><button class="bt v" data-r>Concordo</button><button class="bt v" data-r>Discordo</button></div><input placeholder="Responder ${G[g][0]}" aria-label="Responder ${G[g][0]}" maxlength="200"></div>`}`;
  /* a cena e paisagem: cada faixa mostra o seu pedaco do corte vertical */
  const W = sto.offsetWidth, H = sto.offsetHeight, iw = H * 16 / 9, x = (iw - W) * (F[f].x ?? 50) / 100;
  $$('.fi i', sto).forEach((e, i) => { e.style.backgroundImage = `url(${url(f, 'c')})`; e.style.backgroundSize = `${iw}px ${H}px`; e.style.backgroundPosition = `${-x - i * W / n}px 0`; });
  $('.x', sto).onclick = fecha; $$('[data-r]', sto).forEach((b) => { b.onclick = () => { if (b.classList.toggle('on') && b.textContent === 'Quero ver' && !quero.has(f)) queroVer(f); }; });
  const i = $('input', sto); if (i) { i.onfocus = () => { par = true; }; i.onblur = () => { par = false; }; i.onkeydown = (e) => { const t = i.value.trim(); if (e.key === 'Enter' && t) { CV[g].push(['eu', null, t]); lista(); i.value = ''; i.blur(); avisa('Enviado na conversa'); } }; }
};
const anda = (d) => { if (d > 0) { if (sq < LS[sp][2].length - 1) sq++; else if (sp < LS.length - 1) { sp++; sq = 0; } else { fecha(); return; } } else if (sq > 0) sq--; else if (sp > 0) { sp--; sq = 0; } quadro(); };
const roda = (t) => { const s = prende(t - uq, 0, 60); uq = t; if (!par) { tq += s; $$('.bar i', sto)[sq]?.style.setProperty('--v', Math.min(1, tq / DUR)); $$('.leg span', sto).forEach((w, i) => { if (tq > (sq ? 120 : 620) + i * 170) w.classList.add('on'); }); if (tq >= DUR) { anda(1); if (!sto.classList.contains('on')) return; } } rf = requestAnimationFrame(roda); };
const abre = (i, b, l = S) => {
  LS = l; sp = i; sq = 0; par = false; const a = app.getBoundingClientRect(), r = b.getBoundingClientRect();
  sto.style.setProperty('--de', `inset(${Math.max(0, r.top - a.top)}px ${Math.max(0, a.right - r.right)}px ${Math.max(0, a.bottom - r.bottom)}px ${Math.max(0, r.left - a.left)}px round 16px)`);
  quadro(); void sto.offsetWidth; abreEm('#sto'); b.classList.add('vi'); uq = performance.now(); cancelAnimationFrame(rf); rf = requestAnimationFrame(roda);
};
{
  let t0, y0, x0, ok;
  sto.addEventListener('pointerdown', (e) => { ok = !e.target.closest('button,input'); if (!ok) return; t0 = e.timeStamp; y0 = e.clientY; x0 = e.clientX; par = true; });
  sto.addEventListener('pointerup', (e) => { if (!ok) return; ok = false; par = false; if (e.clientY - y0 > 70) { fecha(); return; } if (e.timeStamp - t0 < 260) { const a = app.getBoundingClientRect(); anda((x0 - a.left) / a.width < .32 ? -1 : 1); } });
  sto.addEventListener('pointercancel', () => { par = false; });
}
$$('[data-s]').forEach((b) => { b.onclick = () => abre(+b.dataset.s, b); });
$('#meu').onclick = () => { const n = dk.em(); abre(n, $$('#per .disco .cap')[n], PRE.map((k) => ['eu', k, [`${F[k].t}, nota ${nota(minha[k])}`]])); };

/* abas e toques */
const ir = (a) => { $$('.tela').forEach((t) => t.classList.toggle('on', t.id === a)); $$('#abas button').forEach((b) => { const s = b.dataset.a === a; b.classList.toggle('on', s); if (s) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); $('#abas i').style.transform = `translateX(${['ini', 'bus', 'con', 'per'].indexOf(a) * 100}%)`; };
$$('#abas button').forEach((b) => { b.onclick = () => { const t = $('#' + b.dataset.a); if (t.classList.contains('on')) t.scrollTo({ top: 0, behavior: 'smooth' }); ir(b.dataset.a); }; });
app.addEventListener('click', (e) => { const b = e.target.closest('[data-f],[data-ir],[data-q],[data-co],[data-cv]'); if (!b) return; const d = b.dataset; if (d.ir) ir(d.ir); else if (d.q) queroVer(d.q); else if (d.co) comenta(+d.co); else if (d.cv) conversa(d.cv, CV[d.cv].length ? 1 : 0); else { fechaEm('#fol'); titulo(d.f); } });
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const t = dono.at(-1)?.[0]; if (t === '#sto') fecha(); else if (t === '#tit') fechaTit(); else if (t) fechaEm(t); });
/* a pagina de lancamento abre a demo ja numa tela: ?t=per, ?t=con&com=caio&aba=0 */
if (ARG.has('t')) { $('#ent').style.transition = 'none'; entra(); ir(ARG.get('t')); if (ARG.has('com')) conversa(ARG.get('com'), +(ARG.get('aba') ?? 1)); if (F[ARG.get('f')]) titulo(ARG.get('f')); }
