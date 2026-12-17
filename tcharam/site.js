const K = (p) => ks.find((k) => k.startsWith(p)), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* o mesmo numero publico que o site ja usa */
$$('[data-convite]').forEach((a) => { a.href = 'https://wa.me/5511915281100?text=' + encodeURIComponent('Olá, Matheus! Quero um convite para o beta do tcharam.'); a.target = '_blank'; a.rel = 'noopener'; });
F[K('kill')].v = '#ffd400'; /* o amarelo do cartaz */
const aoVer = (el, f, m = '0px 0px -25% 0px') => { const o = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: m }); o.observe(el); };
const naTela = (el) => { const s = { v: false }; new IntersectionObserver(([e]) => { s.v = e.isIntersecting; }).observe(el); return s; };
/* preto ou branco, o que ler melhor em cima da cor */
const luz = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
const cel = matchMedia('(max-width:820px)').matches;
const tinta = (h) => (luz(h) > .179 ? '#000' : '#fff');
const marca = (g, b) => $$('button', g).forEach((x) => x.setAttribute('aria-pressed', x === b));

/* fundo da pagina: cada parte diz a sua cor, vale a que esta no meio da tela */
const COR = {}; let onde = 'topo';
const pinta = (id, c) => { if (c) COR[id] = c; if (id === onde) document.body.style.backgroundColor = COR[id] || '#0b0b0d'; };
{
  const o = new IntersectionObserver((l) => l.forEach((e) => { if (!e.isIntersecting) return; onde = e.target.id; pinta(onde); $$('.barra nav a').forEach((a) => a.classList.toggle('on', a.hash === '#' + onde)); }), { rootMargin: '-50% 0px -50% 0px' });
  $$('main>section').forEach((s) => o.observe(s));
}

/* logo */
$('.barra .mar').innerHTML = LOGOS.estica[1](); $('#lgT').innerHTML = LOGOS.estica[1]();
$('#lgT .sv').setAttribute('role', 'img'); $('#lgT .sv').setAttribute('aria-label', 'tcharam'); $('#lgT .sv').removeAttribute('aria-hidden'); anima($('#lgT .lg'));

/* abertura: cilindro visto por dentro, 3 fileiras de 20 */
{
  const VOTO = { kill: ['teo', 'vi pela quinta vez'], wicked: ['nina', 'cantei baixinho'], 'o-agente': ['bia', 'meu pai reconheceu a rua'], barbie: ['duda', 'chorei, sim'], longlegs: ['caio', 'não durmo hoje'], 'tudo-em': ['bia', 'nota 5'], caramelo: ['duda', 'alguém me avisa do cachorro?'], 'me-chame': ['nina', 'vi de novo'], backrooms: ['caio', 'alguém vai comigo?'], estomago: ['teo', 'vi com fome, erro'] };
  const N = 20, G1 = 360 / N, ordem = Array.from({ length: 59 }, (_, i) => ks[(i * 23) % 59]);
  Object.keys(VOTO).map(K).forEach((k, i) => { const de = ordem.indexOf(k), para = N + i * 2; [ordem[de], ordem[para]] = [ordem[para], ordem[de]]; });
  const pa = $('#parede'), ro = $('#roda'), voto = (k) => Object.entries(VOTO).find(([p]) => k.startsWith(p))?.[1];
  ro.innerHTML = Array.from({ length: 60 }, (_, i) => { const k = ordem[i < 59 ? i : 10], v = i >= N && i < 2 * N && voto(k); return `<div class="vaga" style="--i:${(i % N < 10 ? i % N : N - i % N) + (i / N | 0)}">${cap(k, `href="demo/?t=ini&f=${k}" tabindex="-1" draggable="false"`, 'a')}${v ? `<div class="voto">${av(v[0])}<p>${v[1]}</p></div>` : ''}</div>`; }).join('');
  const vs = $$('.vaga', ro), vo = vs.slice(N, 2 * N).map((v) => $('.voto', v)), GS = 3.6; let cabe = 82, diz = 27, ang = 0, vel = 0, mao = false, solto = false, vis = true, andou = 0, ult = 0, atual = -1, h = [], an = [];
  /* cartaz fora da vista fica parado */
  const corre = () => !calmo && vis && !mao && !solto, tempo = () => ((ang % 360) + 360) % 360 / GS * 1000;
  const ve = () => {
    let c = 0, m = 999;
    for (let i = 0; i < N; i++) {
      const a = Math.abs(((ang - i * G1) % 360 + 540) % 360 - 180), d = a < cabe ? '' : 'hidden', fala = a < diz; if (a < m) { m = a; c = i; }
      for (const r of [0, N, 2 * N]) if (vs[i + r].style.visibility !== d) { vs[i + r].style.visibility = d; const x = an[i + r]; if (d) x.pause(); else if (corre()) { x.currentTime = tempo(); x.play(); } }
      if (vo[i] && vo[i].classList.contains('ve') !== fala) { vo[i].classList.toggle('ve', fala); vs[i + N].style.zIndex = fala ? 2 : ''; }
    }
    if (c !== atual) { atual = c; const f = F[ordem[N + c]]; pinta('topo', `color-mix(in srgb,${f.c} 50%,#060607)`); $('#fone').style.setProperty('--luz', f.v + '55'); }
  };
  const poe = () => { ve(); const t = tempo(); an.forEach((x, i) => { if (vs[i].style.visibility !== 'hidden') x.currentTime = t; }); };
  /* o angulo de agora, lido de um cartaz que esta andando */
  const le = () => { const x = an.find((y) => y.playState === 'running'); if (x) ang = x.currentTime / 1000 * GS; };
  const anda = () => { if (corre()) { poe(); an.forEach((x, i) => { if (vs[i].style.visibility !== 'hidden') x.play(); }); } };
  /* o giro roda fora do JavaScript: cada cartaz tem a conta inteira e so o angulo muda. Dentro de uma camada 3D so, o Safari pode achatar */
  const mede = () => {
    const W = vs[0].offsetWidth, R = W * 1.07 / (2 * Math.tan(Math.PI / N)), e = innerWidth < 700, T = (i, g) => `perspective(${W * 4.55}px) translateZ(${R * .55}px) rotateY(${g - (i % N) * G1}deg) translateY(${((i / N | 0) - 1) * W * 1.6}px) translateZ(${-R}px)`;
    diz = e ? 12 : 27; cabe = e ? 50 : 84; an.forEach((x) => x.cancel()); an = vs.map((v, i) => v.animate([{ transform: T(i, 0) }, { transform: T(i, 360) }], { duration: 360e3 / GS, iterations: Infinity })); an.forEach((x) => x.pause()); poe(); anda();
  };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) anda(); else { le(); an.forEach((x) => x.pause()); } }).observe(pa);
  let lar = innerWidth; mede(); addEventListener('resize', () => { if (innerWidth !== lar || !cel) { lar = innerWidth; mede(); } }); requestAnimationFrame(() => pa.classList.add('pronta'));
  setInterval(() => { if (corre() && !document.hidden) { le(); ve(); } }, 200);
  const roda = (t) => { if (mao || !solto) return; const s = Math.min(.04, Math.max(0, t - ult) / 1000); ult = t; vel *= Math.exp(-s * 2.2); ang += (vel + (calmo ? 0 : GS)) * s; poe(); if (Math.abs(vel) < .6) { solto = false; anda(); return; } requestAnimationFrame(roda); };
  const gr = () => 70 / innerWidth;
  pa.addEventListener('pointerdown', (e) => { if (!solto) le(); mao = true; solto = false; andou = 0; h = [[e.timeStamp, e.clientX]]; an.forEach((x) => x.pause()); });
  addEventListener('pointermove', (e) => { if (!mao) return; const d = e.clientX - h.at(-1)[1]; andou += Math.abs(d); h.push([e.timeStamp, e.clientX]); h = h.slice(-5); ang -= d * gr(); poe(); });
  const solta = () => { if (!mao) return; mao = false; const a = h[0], b = h.at(-1); vel = andou < 6 ? 0 : prende(-(b[1] - a[1]) / Math.max(8, b[0] - a[0]) * 1000 * gr(), -160, 160); solto = true; ult = performance.now(); requestAnimationFrame(roda); };
  addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  pa.addEventListener('click', (e) => { if (andou > 6) e.preventDefault(); }, true);
}

/* a demo de verdade dentro do telefone, so em tela grande */
{
  const t = $('#fone'), mede = () => t.style.setProperty('--e', t.offsetHeight / 800), TE = [['Início', 'ini'], ['Buscar', 'bus'], ['Conversas', 'con'], ['Perfil', 'per']]; mede(); addEventListener('resize', mede);
  $('#telas').innerHTML = TE.map(([n], i) => `<button aria-pressed="${!i}">${n}</button>`).join('');
  /* no celular as quatro telas passam sozinhas; tocar num nome para nela */
  if (!$('#telas').offsetHeight) {
    const a = $('a', t), im = ['inicio', 'bus', 'con', 'per'], pts = $('#pts'), vis = naTela(t); let i = 0, parou = calmo;
    const vai = (n) => { i = n; $$('img', a).forEach((x, j) => x.classList.toggle('on', j === n)); marca(pts, $$('button', pts)[n]); a.href = `demo/?t=${TE[n][1]}${n === 2 ? '&com=caio&aba=0' : ''}`; };
    pts.innerHTML = TE.map(([n]) => `<button>${n}</button>`).join(''); $$('button', pts).forEach((b, n) => { b.onclick = () => { parou = true; vai(n); }; });
    $('img', a).classList.add('on'); aoVer(t, () => { im.slice(1).forEach((n, j) => a.insertAdjacentHTML('beforeend', `<img src="tela-${n}.webp" width="393" height="800" alt="Tela ${TE[j + 1][0]} do tcharam">`)); vai(0); setInterval(() => { if (!parou && vis.v && !document.hidden) vai((i + 1) % 4); }, 2600); }, '300px'); vai(0);
    let x0 = null, andou = false; t.addEventListener('pointerdown', (e) => { x0 = e.clientX; andou = false; }); t.addEventListener('pointerup', (e) => { const d = e.clientX - (x0 ?? e.clientX); x0 = null; if (Math.abs(d) < 34) return; andou = true; parou = true; vai((i + (d < 0 ? 1 : 3)) % 4); }); t.addEventListener('click', (e) => { if (andou) e.preventDefault(); }, true);
  }
  aoVer(t, () => {
    if (!$('#telas').offsetHeight) return; const q = document.createElement('iframe'); q.src = 'demo/?e=1&t=ini'; q.title = 'Demo do tcharam'; q.onload = () => { q.classList.add('on'); $('a', t).tabIndex = -1; }; t.append(q);
    $$('#telas button').forEach((b, i) => { b.onclick = () => { marca($('#telas'), b); q.contentWindow.location.replace(`demo/?e=1&t=${TE[i][1]}`); }; });
  }, '600px');
}

/* perfil: quatro pessoas, cada uma com a sua pagina */
{
  const LET = { Padrão: ['inherit', 1, 700], Drama: ["'Bodoni Moda'", .95, 700], Noir: ['Limelight', .84, 400], 'Anos 70': ['Shrikhand', .84, 400], Terror: ['Creepster', 1.08, 400] };
  const CAP = { Girando: 'gira', Pilha: 'pilha', Parede: 'parede', 'Lado a lado': 'fila' }, FUN = { 'Cor do filme': 'filme', Cena: 'cena', Listras: 'listras', Liso: 'liso' }, CAN = { Suaves: '18px', Retos: '0px', Redondos: '44px' };
  const P = [
    { n: 'Matheus', l: PRE, Capas: 'Girando', Fundo: 'Cor do filme', Letra: 'Padrão', Cantos: 'Suaves' },
    { n: 'Caio', l: ['hellraiser-renascido-do-inferno-1987', 'longlegs', 'a-substancia', 'backrooms', 'mama'].map(K), Capas: 'Pilha', Fundo: 'Cena', Letra: 'Terror', Cantos: 'Retos' },
    { n: 'Duda', l: ['barbie', 'me-chame', 'rivais', 'apenas', 'hoje-eu'].map(K), Capas: 'Lado a lado', Fundo: 'Listras', Letra: 'Anos 70', Cantos: 'Redondos' },
    { n: 'Bia', l: ['o-agente', 'estomago', 'caramelo', 'feito', 'pixote'].map(K), Capas: 'Parede', Fundo: 'Cor do filme', Letra: 'Drama', Cantos: 'Suaves' }];
  const s = $('#perfil'), no = $('#nomes'), gs = $('.gs', s), os = $('#ops'); let q = P[0], g = 'Capas', mexeu = calmo;
  no.innerHTML = P.map((p) => `<button>${p.n}</button>`).join(''); gs.innerHTML = ['Capas', 'Fundo', 'Letra', 'Cantos'].map((n) => `<button data-g="${n}">${n}</button>`).join('');
  $('.disco', s).innerHTML = PRE.map((k) => cap(k, '', 'button')).join('');
  const letra = (b, p) => { const [a, e, w] = LET[p.Letra]; b.style.setProperty('--fn', a); b.style.setProperty('--fe', e); b.style.setProperty('--fp', w); };
  const muda = (n) => { const k = q.l[n]; $$('.fun .cap', s).forEach((c, i) => c.classList.toggle('on', i === n)); pinta('perfil', F[k].c); $('#leg1').textContent = `${F[k].t}${ano(F[k])}${q === P[0] ? `. Nota ${nota(F[k].n)}` : ''}`; };
  const d = disco($('.disco', s), muda);
  const aplica = () => { s.dataset.fundo = FUN[q.Fundo]; s.style.setProperty('--canto', CAN[q.Cantos]); letra($$('button', no)[P.indexOf(q)], q); };
  const opcoes = () => { marca(gs, $(`[data-g="${g}"]`, gs)); const O = { Capas: CAP, Fundo: FUN, Letra: LET, Cantos: CAN }[g]; os.innerHTML = Object.keys(O).map((n) => `<button class="ch" data-n="${n}" aria-pressed="${q[g] === n}"${g === 'Letra' ? ` style="font-family:${LET[n][0]}"` : ''}>${n}</button>`).join(''); $$('.ch', os).forEach((b) => { b.onclick = () => { q[g] = b.dataset.n; marca(os, b); if (g === 'Capas') d.jeito(CAP[q.Capas]); else aplica(); }; }); };
  const abre = (p) => {
    q = p; marca(no, $$('button', no)[P.indexOf(p)]); $('.fun', s).innerHTML = p.l.map(cena).join('');
    $$('.disco .cap', s).forEach((c, i) => { c.style.backgroundImage = `url(${url(p.l[i], 'p')})`; c.setAttribute('aria-label', F[p.l[i]].t); });
    s.style.setProperty('--lis', `linear-gradient(90deg,${p.l.map((k, i) => `color-mix(in srgb,${F[k].v} 50%,#000) ${i * 20}% ${i * 20 + 20}%`).join(',')})`);
    aplica(); opcoes(); d.jeito(CAP[p.Capas]); muda(d.em()); d.vai(p.Capas === 'Pilha' || p.Capas === 'Parede' ? 0 : 2);
  };
  P.forEach((p, i) => letra($$('button', no)[i], p)); $$('button', no).forEach((b, i) => { b.onclick = () => abre(P[i]); }); $$('button', gs).forEach((b) => { b.onclick = () => { g = b.dataset.g; opcoes(); }; });
  s.addEventListener('pointerdown', () => { mexeu = true; }); s.addEventListener('keydown', () => { mexeu = true; }); abre(P[0]);
  aoVer(s, () => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:wght@700&family=Creepster&family=Limelight&family=Shrikhand&display=swap'; document.head.append(l); }, '900px');
  /* passa pelos quatro uma vez, ate alguem mexer */
  aoVer($('.palco'), () => [1, 2, 3, 0].forEach((n, i) => setTimeout(() => { if (!mexeu && onde === 'perfil') abre(P[n]); }, (i + 1) * 2600)), '0px 0px -40% 0px');
}

/* escolher a dois: voce passa a sua, o Caio passa a dele */
{
  const s = $('#escolher'), fila = ['kung', 'barbie', 'estomago', 'homem-aranha', 'hellraiser', 'caramelo', 'backrooms', 'jogos-vorazes-em'].map(K), quer = new Set(['barbie', 'homem-aranha', 'caramelo', 'backrooms'].map(K)), T = $('#esT').textContent, TP = $('#esP').textContent; let i = 0;
  const q2 = (t) => { $('#q2').innerHTML = `${av('caio')}<span>Caio<br>${t}</span>`; }, ele = () => { $('#mz2').innerHTML = [1, 0].map((n) => `<i>${cena(fila[(i + n) % fila.length])}</i>`).join(''); };
  $('#q1').innerHTML = `${av('eu')}<span>Você</span>`; q2('escolhendo'); ele(); pinta('escolher', F[fila[0]].c);
  const bt = $$('.dc .bt', s), bateu = (v) => { s.classList.toggle('bateu', v); bt[0].hidden = bt[1].hidden = v; bt[2].hidden = !v; };
  const proxima = () => { i++; $('#mz2').lastElementChild.classList.add('foi'); setTimeout(ele, 420); pinta('escolher', F[fila[i % fila.length]].c); };
  const joga = cartas($('#mz'), fila, (k) => {
    if (!quer.has(k)) { proxima(); return; }
    /* a carta que bateu volta para a frente */
    $('#mz').lastElementChild.insertAdjacentHTML('beforeend', `<div class="par ct" style="z-index:3">${cena(k)}<p><b class="nm">${F[k].t}</b></p></div>`);
    $('.fun', s).innerHTML = cena(k); void s.offsetWidth; bateu(true); pinta('escolher', F[k].c); $('#esT').textContent = 'Vocês dois querem'; $('#esP').textContent = `${F[k].t}${ano(F[k])}`; q2('também quer');
  });
  bt[0].onclick = () => joga(-1); bt[1].onclick = () => joga(1); $('#mz').addEventListener('carta-nao', proxima);
  /* no celular a carta mostra que se arrasta */
  if (cel && !calmo) aoVer($('#mz'), () => setTimeout(() => { const c = $('#mz').lastElementChild, o = { duration: 1300, easing: 'cubic-bezier(.45,0,.2,1)' }; if (s.classList.contains('bateu')) return; c.animate([{}, { transform: 'translateX(64px) rotate(5deg)', offset: .32 }, { transform: 'translateX(-44px) rotate(-4deg)', offset: .7 }, {}], o); $('.s', c).animate([{ opacity: 0 }, { opacity: 1, offset: .32 }, { opacity: 0, offset: .5 }, { opacity: 0 }], o); }, 500), '0px 0px -30% 0px');
  bt[2].onclick = () => { $('.par', s)?.remove(); bateu(false); $('#esT').textContent = T; $('#esP').textContent = TP; q2('escolhendo'); proxima(); bt[1].focus({ preventScroll: true }); };
}

/* nota: o numero enche a tela e o amigo mais perto fala */
{
  const k = K('o-agente'), V = [['nina', 3, 'O meio me perdeu. O final me trouxe de volta.'], ['caio', 3.5, 'Queria mais tempo com a vizinhança toda.'], ['bia', 4.5, 'Meu pai reconheceu a rua e contou metade do filme antes do filme.'], ['teo', 5, 'Vi duas vezes na mesma semana.']]; let dita = '';
  $('#nota>.cap').style.backgroundImage = `url(${url(k, 'c')})`; pinta('nota', F[k].c);
  const diz = (r) => { const p = V.reduce((a, b) => (Math.abs(b[1] - r) < Math.abs(a[1] - r) ? b : a)); if (p[0] === dita) return; dita = p[0]; $('#fala').style.setProperty('--p', `${p[1] * 20}%`); $('#fala').innerHTML = `<span>${G[p[0]][0]}: ${p[2]}</span>`; $$('#triN .av:not(.m)').forEach((a, i) => a.classList.toggle('fl', V[i] === p)); };
  let pegou = false; $('#triN').addEventListener('pointerdown', () => { pegou = true; });
  const poe = regua($('#triN'), V, 4.5, (r, p) => { $('#num1').textContent = nota(r); $('#diN').textContent = p ? `Você e ${G[p][0]} deram ${nota(r)}` : `Você deu ${nota(r)}`; diz(r); });
  /* no celular a bolinha anda uma vez, parando em cada amigo */
  if (cel && !calmo) aoVer($('#triN'), () => { const de = performance.now(), P = [2, 3, 3.5, 4.5]; poe(P[0]); const anda = (t) => { if (pegou) return; const x = Math.min(P.length - 1, (t - de) / 1000), i = Math.floor(x), f = x - i, e = f < .5 ? 2 * f * f : 1 - (2 - 2 * f) ** 2 / 2, n = P[i] + ((P[i + 1] ?? P[i]) - P[i]) * e; if (x >= P.length - 1) { poe(4.5); return; } poe(n, 1); requestAnimationFrame(anda); }; requestAnimationFrame(anda); }, '0px 0px -12% 0px');
}

/* conversa: mandar um filme troca a cor, a resposta e os parecidos */
{
  const R = { kill: 'nunca vi', wicked: 'só se puder cantar', barbie: 'vou de rosa', longlegs: 'com a luz acesa então', caramelo: 'se o cachorro morrer eu saio', hellraiser: 'você tá bem?', 'me-chame': 'vou chorar na sua frente', estomago: 'peço comida antes', 'homem-aranha': 'já vi, vejo de novo', 'a-substancia': 'sem pipoca nesse', pobres: 'esse eu quero', 'tudo-em': 'até que enfim' }, s = $('#conversa'), p = $('#papo'); let viu = calmo;
  const manda = (k) => {
    s.style.setProperty('--v', F[k].v); s.style.setProperty('--t', tinta(F[k].v)); pinta('conversa', F[k].c);
    const r = Object.entries(R).find(([a]) => k.startsWith(a))?.[1] || 'esse eu não vi';
    p.innerHTML = ['<p>tô sem ideia pra sexta</p>', cap(k, `role="img" aria-label="${F[k].t}"`), '<p class="eu2">esse aqui</p>', `<p>${r}</p>`, '<p class="eu2">então é sexta às 21h</p>'].join(''); [...p.children].forEach((e, i) => e.style.setProperty('--i', viu ? Math.max(0, i - 1) : i));
    $('#prT').textContent = `Parecidos com ${F[k].t}`; const f = $('#pr1'); f.innerHTML = perto(k, 14).map((o) => cap(o, `data-k="${o}" aria-label="Mandar ${F[o].t}"`, 'button')).join(''); f.scrollLeft = 0; $$('button', f).forEach((b) => { b.onclick = () => manda(b.dataset.k); });
  };
  manda(K('kill')); if (!calmo) { p.classList.add('fora'); aoVer(p, () => { p.classList.remove('fora'); viu = true; }, '0px 0px -35% 0px'); }
}

/* stories: os modelos que o app monta, com o filme que voce escolher */
{
  const lg = () => svgL(876, 140, linha('tcharam', MAX)[1]), FS = ['pobres', 'wicked', 'longlegs', 'backrooms', 'homem-aranha', 'me-chame', 'o-agente', 'kill', 'barbie', 'a-substancia', 'caramelo', 'tudo-em'].map(K), caixa = $('#stF');
  const DIZ = { pobres: ['bia', 4.5, 'Queria ter aprendido a dançar com ela.'], wicked: ['nina', 5, 'Cantei baixinho. A fileira da frente também.'], longlegs: ['caio', 3.5, 'Dormi de luz acesa e não me arrependo.'], backrooms: ['caio', 4.5, 'Saí do cinema contando as portas.'], 'homem-aranha': ['teo', 5, 'Dá para pausar em qualquer quadro e virar papel de parede.'], 'me-chame': ['nina', 5, 'A cena final, sem corte, acabou comigo.'], 'o-agente': ['bia', 4.5, 'Meu pai reconheceu a rua e contou metade do filme antes do filme.'], kill: ['teo', 5, 'Quinta vez, e ainda fico tenso na luta da neve.'], barbie: ['duda', 4, 'Fui de rosa e voltei pensando na minha mãe.'], 'a-substancia': ['caio', 4, 'Fiquei uma semana sem comer camarão.'], caramelo: ['duda', 4.5, 'Avisem do cachorro antes.'], 'tudo-em': ['bia', 5, 'Chorei por causa de duas pedras.'] };
  const faz = (k) => {
    const f = F[k], dz = Object.entries(DIZ).find(([a]) => k.startsWith(a))[1], n = f.t.split(':')[0], fs = `--fs:${n.length > 26 ? 9 : n.length > 15 ? 11 : 13.5}cqw`, mix = (p, b) => `<i style="background:color-mix(in srgb,${f.v} ${p}%,${b})"></i>`; let i = 3; pinta('stories', f.c);
    const st = (cl, h, cor = f.c, t = '#fff') => `<div class="sto ${cl}" style="--c:${cor};color:${t};--i:${i++};${fs}" role="img" aria-label="Modelo de story com ${f.t}">${h}${lg()}</div>`;
    $('#leque').innerHTML = ['estrelas', 'comentario', 'tudo'].map((m, j) => stoAva(m, k, ...dz, `--i:${j}`)).join('') + st('s-cena', `${cena(k)}<div class="es"></div><div class="tx"><b>${n}</b><span>${f.a ? f.a + ', ' : ''}${f.d}</span></div>`)
      + st('s-cartaz', `<div class="p2 cap" style="background-image:url(${url(k, 'p')})"></div><div class="tx"><b>${n}</b></div>`, f.v, tinta(f.v))
      + st('s-nota', `${cena(k)}<div class="es"></div><b class="gn">${nota(f.n)}</b><div class="tx"><b>${n}</b></div>`)
      + st('s-cores', `${cena(k)}${mix(100, f.c)}${mix(60, f.c)}${mix(0, f.c)}${mix(0, '#000')}<div class="tx"><b>${n}</b></div>`)
      + st('s-cinco', `<b>Meus cinco</b><div class="cinco">${PRE.map((x) => cap(x)).join('')}</div>`, f.v, tinta(f.v));
  };
  /* com o mouse, arrastar rola a fileira */
  { const q = $('#leque'); let x = null, s0 = 0; q.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; x = e.clientX; s0 = q.scrollLeft; q.style.scrollSnapType = 'none'; }); addEventListener('pointermove', (e) => { if (x !== null) q.scrollLeft = s0 + x - e.clientX; }); addEventListener('pointerup', () => { if (x === null) return; x = null; q.style.scrollSnapType = ''; }); }
  caixa.innerHTML = FS.map((k, i) => cap(k, `data-k="${k}" aria-pressed="${!i}" aria-label="${F[k].t}"`, 'button')).join(''); $$('button', caixa).forEach((b) => { b.onclick = () => { marca(caixa, b); faz(b.dataset.k); }; }); faz(FS[0]);
}

/* letterboxd: os mesmos 59 cartazes se separam por nota, ano ou genero */
{
  const m = $('#mont'), ANOS = [['até 2010', 0, 2010], ['2011 a 15', 2011, 2015], ['2016 a 20', 2016, 2020], ['2021 a 23', 2021, 2023], ['2024', 2024, 2024], ['2025', 2025, 2025], ['2026', 2026, 9999]], em = (k) => F[k].a || 9999;
  const por = {
    Nota: () => [...new Set(ks.map((k) => F[k].n))].sort((a, b) => a - b).map((n) => [nota(n), ks.filter((k) => F[k].n === n)]),
    Ano: () => ANOS.map(([t, a, b]) => [t, ks.filter((k) => em(k) >= a && em(k) <= b)]).filter(([, l]) => l.length),
    Gênero: () => { const c = {}; ks.forEach((k) => (c[F[k].g[0]] ||= []).push(k)); const l = Object.entries(c).sort((a, b) => b[1].length - a[1].length), t = l.slice(0, 6).map(([g, x]) => [(GEN[g] || 'Outros').split(' ')[0], x]), o = l.slice(6).flatMap(([, x]) => x); return (o.length ? [...t, ['Outros', o]] : t).sort((a, b) => a[1].length - b[1].length); },
  };
  const peca = Object.fromEntries(ks.map((k) => { const e = document.createElement('div'); e.className = 'cap'; e.style.backgroundImage = `url(${url(k, 'p')})`; e.dataset.k = k; return [k, e]; }));
  const poe = (n) => { const l = por[n](); m.classList.toggle('pal', n !== 'Nota'); m.style.setProperty('--nc', l.length); m.replaceChildren(...l.map(([t, f]) => { const c = document.createElement('div'), s = document.createElement('span'); c.className = 'col'; s.textContent = t; c.append(...f.map((k) => peca[k]), s); return c; })); };
  const troca = (n) => { const a = ks.map((k) => peca[k].getBoundingClientRect()), h = m.offsetHeight; m.style.height = ''; poe(n); m.style.height = Math.max(h, m.offsetHeight) + 'px'; if (calmo) return; ks.forEach((k, i) => { const y = peca[k].getBoundingClientRect(); peca[k].animate([{ transform: `translate(${a[i].left - y.left}px,${a[i].top - y.top}px)` }, { transform: 'none' }], { duration: 720, delay: i * 5, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' }); }); };
  addEventListener('resize', () => { m.style.height = ''; });
  $('#seg').innerHTML = Object.keys(por).map((n, i) => `<button aria-pressed="${!i}">${n}</button>`).join(''); $$('#seg button').forEach((b) => { b.onclick = () => { if (b.getAttribute('aria-pressed') === 'true') return; marca($('#seg'), b); troca(b.textContent); }; }); poe('Nota'); pinta('letterboxd', '#0b1a20');
  if (!calmo) { m.style.visibility = 'hidden'; aoVer(m, () => { m.style.visibility = ''; $$('.col', m).forEach((c, j) => [...c.querySelectorAll('.cap')].reverse().forEach((e, i) => e.animate([{ transform: 'translateY(-110vh)' }, { transform: 'none' }], { duration: 750, delay: (i + j) * 34, easing: 'cubic-bezier(.25,.9,.35,1.04)', fill: 'backwards' }))); }, '0px 0px -15% 0px'); }
  const q = $('#qual'), diz = (e) => { const k = e.target.dataset?.k; if (k) q.textContent = `${F[k].t}${ano(F[k])}. Nota ${nota(F[k].n)}`; }; m.addEventListener('pointerover', diz); m.addEventListener('pointerdown', diz);
  /* passar o dedo de lado levanta os cartazes, como o mouse faz */
  let alto = null; const ergue = (e) => { if (e.pointerType === 'mouse') return; const x = document.elementFromPoint(e.clientX, e.clientY), k = x?.dataset?.k; if (x === alto) return; alto?.classList.remove('alto'); alto = k ? x : null; if (k) { x.classList.add('alto'); diz({ target: x }); } }; m.addEventListener('pointerdown', ergue); m.addEventListener('pointermove', ergue); for (const n of ['pointerup', 'pointercancel']) m.addEventListener(n, () => setTimeout(() => { alto?.classList.remove('alto'); alto = null; }, 900));
}

/* fim: as cenas passam por dentro do logo */
{
  const v = $('#vitral'), l = ['homem-aranha', 'barbie', 'pobres', 'kill', 'wicked', 'hellraiser-renascido-do-inferno-1987'].map(K), [w, d] = linha('tcharam', MAX), vis = naTela(v); let i = 0;
  v.style.setProperty('--logo', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -40 ${w} 140" preserveAspectRatio="none"><path fill-rule="evenodd" d="${d}"/></svg>`)}")`);
  aoVer(v, () => { v.innerHTML = l.map(cena).join(''); v.children[0].classList.add('on'); if (!calmo) setInterval(() => { if (!vis.v) return; v.children[i].classList.remove('on'); i = (i + 1) % l.length; v.children[i].classList.add('on'); }, 2600); }, '500px');
}
