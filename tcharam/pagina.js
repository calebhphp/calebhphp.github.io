const K = (p) => ks.find((k) => k.startsWith(p)), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* o mesmo numero publico que o site ja usa */
$$('[data-convite]').forEach((a) => { a.href = 'https://wa.me/5511915281100?text=' + encodeURIComponent('Olá, Matheus! Quero um convite para o beta do tcharam.'); a.target = '_blank'; a.rel = 'noopener'; });
const aoVer = (el, f, m = '0px 0px -25% 0px') => { const o = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: m }); o.observe(el); };

/* abertura: a cena troca e o logo estica */
for (const id of ['#lgT', '#lgF']) { $(id).innerHTML = LOGOS.estica[1](); }
$('#lgT .sv').setAttribute('role', 'img'); $('#lgT .sv').setAttribute('aria-label', 'tcharam'); $('#lgT .sv').removeAttribute('aria-hidden');
anima($('#lgT .lg')); aoVer($('#lgF'), () => anima($('#lgF .lg')));
{
  const l = ['seu-nome', 'homem-aranha', 'hellraiser-renascido-do-inferno-1987', 'wicked', 'a-morte-do', 'caramelo'].map(K), f = $('.fundos'); let i = 0, vendo = true;
  new IntersectionObserver(([e]) => { vendo = e.isIntersecting; }).observe($('#topo'));
  if (!calmo) addEventListener('load', () => setInterval(() => { if (!vendo || document.hidden) return; const n = i++ % (l.length + 1); let c = f.children[n + 1 > l.length ? 0 : n + 1]; if (!c) { f.insertAdjacentHTML('beforeend', cena(l[n])); c = f.lastElementChild; } const im = new Image(); im.onload = () => { [...f.children].forEach((x) => x.classList.toggle('on', x === c)); }; im.src = getComputedStyle(c).backgroundImage.slice(5, -2); }, 4200));
  /* a demo de verdade dentro do telefone, so em tela grande */
  const t = $('#fone'), mede = () => t.style.setProperty('--e', t.offsetHeight / 800); mede(); addEventListener('resize', mede);
  addEventListener('load', () => { if (!t.offsetHeight) return; const q = document.createElement('iframe'); q.src = 'demo/?e=1&t=per'; q.title = 'Demo do tcharam'; q.onload = () => q.classList.add('on'); t.append(q); });
}

/* perfil */
{
  const s = $('#perfil'), LET = { Padrão: ['inherit', 1, 700], Drama: ["'Bodoni Moda'", .95, 700], Noir: ['Limelight', .86, 400], 'Anos 70': ['Shrikhand', .86, 400], Terror: ['Creepster', 1.1, 400] };
  $('.fun', s).innerHTML = PRE.map(cena).join(''); $('.disco', s).innerHTML = PRE.map((k) => cap(k, `aria-label="${F[k].t}"`, 'button')).join('');
  s.style.setProperty('--lis', `linear-gradient(90deg,${PRE.map((k, i) => `color-mix(in srgb,${F[k].v} 55%,#000) ${i * 20}% ${i * 20 + 20}%`).join(',')})`); s.dataset.fundo = 'filme';
  const d = disco($('.disco', s), (n) => { const k = PRE[n]; $$('.fun .cap', s).forEach((c, i) => c.classList.toggle('on', i === n)); s.style.setProperty('--c', F[k].c); $('#leg1').textContent = `${F[k].t}, ${F[k].a}. Nota ${nota(F[k].n)}`; });
  const OPS = { Capas: { Girando: () => d.jeito('gira'), Pilha: () => d.jeito('pilha'), Parede: () => d.jeito('parede'), 'Lado a lado': () => d.jeito('fila') }, Fundo: { 'Cor do filme': () => { s.dataset.fundo = 'filme'; }, Cena: () => { s.dataset.fundo = 'cena'; }, Listras: () => { s.dataset.fundo = 'listras'; }, Liso: () => { s.dataset.fundo = 'liso'; } }, Letra: Object.fromEntries(Object.entries(LET).map(([n, [a, b, c]]) => [n, () => { const p = $('#nomeP').style; p.setProperty('--fn', a); p.setProperty('--fe', b); p.setProperty('--fp', c); }])), Cantos: { Suaves: () => s.style.setProperty('--canto', '18px'), Retos: () => s.style.setProperty('--canto', '0px'), Redondos: () => s.style.setProperty('--canto', '44px') } };
  $('#ops').innerHTML = Object.entries(OPS).map(([g, o]) => `<div class="op" role="group" aria-label="${g}"><b>${g}</b>${Object.keys(o).map((n, i) => `<button class="ch" aria-pressed="${!i}" data-g="${g}" data-n="${n}"${g === 'Letra' ? ` style="font-family:${LET[n][0]}"` : ''}>${n}</button>`).join('')}</div>`).join(''); OPS.Cantos.Suaves();
  let mexeu = calmo; $('.disco', s).addEventListener('pointerdown', () => { mexeu = true; });
  $$('.ch', s).forEach((b) => { b.onclick = () => { mexeu = true; $$(`[data-g="${b.dataset.g}"]`, s).forEach((x) => x.setAttribute('aria-pressed', x === b)); OPS[b.dataset.g][b.dataset.n](); }; });
  aoVer(s, () => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:wght@700&family=Creepster&family=Limelight&family=Shrikhand&display=swap'; document.head.append(l); }, '400px');
  /* gira uma vez quando aparece, para mostrar que e de mexer */
  aoVer($('.palco'), () => [1, 2, 3].forEach((n) => setTimeout(() => { if (!mexeu) d.vai(n); }, n * 900)));
}

/* escolher a dois */
{
  const s = $('#escolher'), fila = ['kung', 'barbie', 'estomago', 'homem-aranha', 'hellraiser', 'caramelo', 'backrooms', 'jogos-vorazes-em'].map(K), quer = new Set(['barbie', 'homem-aranha', 'caramelo', 'backrooms'].map(K)), T = $('#esT').textContent, P = $('#esP').textContent;
  $('.du', s).innerHTML = av('eu') + av('caio');
  const volta = () => { s.classList.remove('bateu'); $('#esT').textContent = T; $('#esP').textContent = P; $('#esV').hidden = true; };
  const joga = cartas($('#mz'), fila, (k) => { if (!quer.has(k)) return; $('.fun', s).innerHTML = cena(k); void s.offsetWidth; s.classList.add('bateu'); $('#esT').textContent = 'Vocês dois querem'; $('#esP').textContent = `${F[k].t}, ${F[k].a}`; $('#esV').hidden = false; });
  $('#mz').addEventListener('pointerdown', volta); $('#esV').onclick = volta;
  $$('.dc .bt', s).forEach((b, i) => { b.onclick = () => { volta(); joga(i ? 1 : -1); }; });
}

/* nota: o numero enche a tela */
{
  const k = K('o-agente'), s = $('#nota'); $(':scope>.cap', s).style.backgroundImage = `url(${url(k, 'c')})`;
  regua($('#triN'), [['nina', 3], ['caio', 3.5], ['bia', 4.5], ['teo', 5]], F[k].n, (r, p) => { $('#num1').textContent = nota(r); $('#diN').textContent = p ? `Você e ${G[p][0]} deram ${nota(r)}` : `Você deu ${nota(r)}`; });
}

/* conversa */
{
  const kb = K('kill'), p = $('#papo'); p.innerHTML = ['<p>tô sem ideia pra sexta</p>', cap(kb, `role="img" aria-label="${F[kb].t}"`), '<p class="eu2">esse aqui</p>', '<p>nunca vi</p>', '<p class="eu2">então é sexta às 21h</p>'].join(''); [...p.children].forEach((e, i) => e.style.setProperty('--i', i));
  if (!calmo) { p.classList.add('vem'); aoVer(p, () => p.classList.add('ja'), '0px 0px -35% 0px'); }
  for (const [id, f] of [['#pr1', kb], ['#pr2', K('wicked')]]) $(id).innerHTML = perto(f, 12).map((k) => cap(k, `href="demo/?t=ini&f=${k}" aria-label="${F[k].t}"`, 'a')).join('');
}

/* stories: os modelos que o app monta */
{
  const lg = () => svgL(876, 140, linha('tcharam', MAX)[1]), st = (cl, k, h, cor = F[k].c) => `<div class="sto ${cl}" style="--c:${cor}" role="img" aria-label="Modelo de story com ${F[k].t}">${h}${lg()}</div>`, a = K('longlegs'), b = K('wicked'), c = K('pobres'), d = K('backrooms');
  $('#leque').innerHTML = st('s-cena', c, `${cena(c)}<div class="es"></div><div class="tx"><b>${F[c].t}</b><span>${F[c].a}, de ${F[c].d}</span></div>`)
    + st('s-cartaz', b, `<div class="p2 cap" style="background-image:url(${url(b, 'p')})"></div><div class="tx"><b style="font-size:11cqw">${F[b].t}</b></div>`, '#0f6b3c')
    + st('s-nota', a, `${cena(a)}<div class="es"></div><b class="gn">4</b><div class="tx"><b>Longlegs</b></div>`)
    + st('s-cinco', PRE[1], `<b>Meus cinco</b><div class="cinco">${PRE.map((k) => cap(k)).join('')}</div>`, '#ffd400;color:#000')
    + st('s-cena', d, `${cena(d)}<div class="es"></div><div class="tx"><b>${F[d].t.split(':')[0]}</b><span>Nota 5</span></div>`);
}

/* letterboxd: os 59 cartazes caem na coluna da nota */
{
  const m = $('#mont'), ns = [...new Set(ks.map((k) => F[k].n))].sort((a, b) => a - b); let i = 0;
  m.innerHTML = ns.map((n) => { const l = ks.filter((k) => F[k].n === n); return `<div class="col">${l.map((k) => cap(k, `data-k="${k}"`)).join('')}<span>${nota(n)}</span></div>`; }).join('');
  $$('.col', m).forEach((c) => [...c.querySelectorAll('.cap')].reverse().forEach((e, j) => { e.style.setProperty('--i', j + i); if (j === 0) i += 1; }));
  if (!calmo) { m.classList.add('cai'); aoVer(m, () => { m.classList.add('ja'); setTimeout(() => m.classList.remove('cai', 'ja'), 2400); }, '0px 0px -15% 0px'); }
  const q = $('#qual'), diz = (e) => { const k = e.target.dataset?.k; if (k) q.textContent = `${F[k].t}, nota ${nota(F[k].n)}`; }; m.addEventListener('pointerover', diz); m.addEventListener('pointerdown', diz);
}
