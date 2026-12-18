/* Usado pela demo e pela pagina de lancamento. BASE e o caminho ate /tcharam/. */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], ks = Object.keys(F);
const prende = (v, a, b) => Math.max(a, Math.min(b, v)), nota = (n) => String(n).replace('.', ',');
const GEN = { drama: 'Drama', comedia: 'Comédia', romance: 'Romance', suspense: 'Suspense', terror: 'Terror', acao: 'Ação', aventura: 'Aventura', ficcao: 'Ficção científica', fantasia: 'Fantasia', animacao: 'Animação', documentario: 'Documentário', crime: 'Crime', misterio: 'Mistério', musica: 'Música', historia: 'História', familia: 'Família' };
const TEM = { crescer: 'crescer dói', familia: 'coisas de família', amizade: 'amizade', luto: 'luto', estrada: 'estrada', desigualdade: 'desigualdade', politica: 'política', trabalho: 'trabalho', vinganca: 'vingança', memoria: 'memória', arte: 'arte', distopia: 'futuro torto', solidao: 'solidão', verdade: 'história real', sobrevivencia: 'sobrevivência', reviravolta: 'reviravolta' };
const G = { eu: ['Matheus', '#fff', '#000'], caio: ['Caio', '#ff5a36', '#000'], duda: ['Duda', '#3f5bff', '#fff'], bia: ['Bia', '#ffc21a', '#000'], teo: ['Téo', '#12b886', '#000'], nina: ['Nina', '#ff8ac2', '#000'] };
const av = (g, est = '', tag = 'span') => `<${tag} class="av" style="background:${G[g][1]};color:${G[g][2]};${est}">${G[g][0][0]}</${tag}>`;
const url = (k, t) => `${BASE}${t}/${k}.webp`;
const cena = (k) => `<div class="cap" style="background-image:url(${url(k, 'c')});background-position:${F[k].x ?? 50}% 50%"></div>`;
const cap = (k, x = '', t = 'div') => `<${t} class="cap" style="background-image:url(${url(k, 'p')})" ${x}></${t}>`;
const ano = (f) => (f.a ? `, ${f.a}` : '');
/* parecidos: tema vale 3, genero 2, mesma direcao 4 */
const perto = (k, n = 6) => ks.filter((o) => o !== k).map((o) => [o, F[o].m.filter((m) => TEM[m] && F[k].m.includes(m)).length * 3 + F[o].g.filter((g) => F[k].g.includes(g)).length * 2 + (F[o].d === F[k].d ? 4 : 0) + F[o].n / 10]).sort((a, b) => b[1] - a[1]).slice(0, n).map(([o]) => o);
/* os quatro jeitos do perfil. c = capas, pos = posicao continua, u = largura da capa */
const arruma = (c, pos, modo, u) => c.forEach((e, i) => {
  const d = i - pos, a = prende(d, -1, 1), m = Math.abs(d); let t, b = 1, z = 20 - Math.round(m * 3);
  if (modo === 'pilha') { const f = d < 0; t = `translate(${f ? d * u * 1.5 : d * u * .06}px,${f ? 0 : -d * u * .055}px) rotate(${f ? d * 16 : d * 5}deg) scale(${f ? 1 : 1 - d * .035})`; z = 20 - i; b = f ? 1 : 1 - Math.min(.5, d * .13); }
  else if (modo === 'fila') { t = `translateX(${d * u * .84}px) scale(${.78 + .1 * Math.max(0, 1 - m)})`; }
  else if (modo === 'parede') { const p = [[-.3, -.38], [.3, -.38], [-.58, .4], [0, .4], [.58, .4]][i], g = i === Math.round(pos); t = `translate(${p[0] * u}px,${p[1] * u}px) scale(${g ? .56 : .5})`; z = g ? 30 : 10; b = g ? 1 : .72; }
  else t = `translateX(${a * u * .775 + (d - a) * u * .27}px) translateZ(${-Math.min(1, m) * u * .5 - m * u * .12}px) rotateY(${a * -38}deg)`, b = 1 - Math.min(.5, m * .3);
  e.style.transform = t; e.style.zIndex = z; e.style.filter = `brightness(${b})`;
});
/* mola que arrasta, solta com a velocidade do dedo e para na capa mais perto */
const disco = (el, aoMudar, aoTocar, modo0 = 'gira') => {
  const c = $$('.cap', el), fim = c.length - 1; let pos = 0, alvo = 0, vel = 0, raf = 0, at = -1, modo = modo0, x0, p0, h = [], on = false, mov = false;
  const des = () => { arruma(c, pos, modo, c[0].offsetWidth); const n = prende(Math.round(pos), 0, fim); if (n !== at) { at = n; c.forEach((e, i) => e.setAttribute('aria-current', i === n)); aoMudar(n); } };
  const gira = () => { cancelAnimationFrame(raf); if (matchMedia('(prefers-reduced-motion:reduce)').matches) { pos = alvo; vel = 0; des(); return; } let u = performance.now(); const p = (t) => { const s = prende((t - u) / 1000, 0, .032); u = t; vel += ((alvo - pos) * 150 - vel * 21) * s; pos += vel * s; if (Math.abs(alvo - pos) < .001 && Math.abs(vel) < .01) { pos = alvo; vel = 0; des(); return; } des(); raf = requestAnimationFrame(p); }; raf = requestAnimationFrame(p); };
  const passo = () => c[0].offsetWidth * .62;
  el.addEventListener('pointerdown', (e) => { on = true; mov = false; x0 = e.clientX; p0 = pos; h = [[e.timeStamp, x0]]; cancelAnimationFrame(raf); });
  addEventListener('pointermove', (e) => { if (!on) return; const d = e.clientX - x0; if (Math.abs(d) > 6) mov = true; if (!mov) return; h.push([e.timeStamp, e.clientX]); h = h.slice(-5); pos = p0 - d / passo(); if (pos < 0) pos *= .35; if (pos > fim) pos = fim + (pos - fim) * .35; des(); });
  const solta = () => { if (!on) return; on = false; const a = h[0], b = h.at(-1); vel = mov ? prende(-(b[1] - a[1]) / Math.max(8, b[0] - a[0]) * 1000 / passo(), -14, 14) : 0; alvo = prende(prende(Math.round(pos + vel * .12), Math.round(p0) - 2, Math.round(p0) + 2), 0, fim); gira(); };
  addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  c.forEach((e, i) => { e.onclick = () => { if (mov) return; if (i === at && aoTocar) aoTocar(i); else { alvo = i; gira(); } }; e.onfocus = () => { if (e.matches(':focus-visible')) { alvo = i; gira(); } }; });
  addEventListener('resize', des); des();
  return { vai: (i) => { alvo = prende(i, 0, fim); gira(); }, em: () => at, jeito: (m) => { modo = m; el.dataset.modo = m; c.forEach((e) => { e.style.transition = 'transform .6s cubic-bezier(.32,.72,0,1),filter .4s'; }); des(); setTimeout(() => c.forEach((e) => { e.style.transition = ''; }), 640); }, ocupado: () => on };
};
/* regua de nota: os amigos ficam onde votaram e voce arrasta a sua bolinha */
const regua = (el, votos, ini, aoMudar) => {
  el.innerHTML = `<u></u>${votos.map(([g, n]) => av(g, `left:${n * 20}%;`)).join('')}<span class="av m" tabindex="0" role="slider" aria-label="Sua nota" aria-valuemin="0" aria-valuemax="5" style="background:#fff;color:#000">M</span><s></s>`;
  const m = $('.m', el), s = $('s', el), u = $('u', el); let seg = false, v = ini;
  const poe = (n, vivo) => { const r = Math.round(n * 2) / 2; v = r; m.style.left = s.style.left = (vivo ? n : r) * 20 + '%'; u.style.width = `calc(${(vivo ? n : r) * 20}% + 22px)`; m.setAttribute('aria-valuenow', r); m.setAttribute('aria-valuetext', nota(r)); s.textContent = nota(r); const p = votos.find(([, x]) => x === r); aoMudar(r, p && p[0]); };
  const de = (e) => { const b = el.getBoundingClientRect(); return prende((e.clientX - b.left) / b.width * 5, 0, 5); };
  el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); seg = true; m.classList.add('pg'); poe(de(e), 1); };
  el.onpointermove = (e) => { if (seg) poe(de(e), 1); };
  el.onpointerup = el.onpointercancel = (e) => { if (!seg) return; seg = false; m.classList.remove('pg'); poe(de(e)); };
  m.onkeydown = (e) => { const d = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5 }[e.key]; if (d) { e.preventDefault(); poe(prende(v + d, 0, 5)); } };
  poe(ini); return poe;
};
/* cartas de escolher filme */
const cartas = (mz, fila, aoQuerer, aoTocar) => {
  let fi = 0;
  const monta = () => { mz.innerHTML = [2, 1, 0].map((i) => { const k = fila[(fi + i) % fila.length]; return `<div class="ct" data-k="${k}" style="transform:translateY(${i * -18}px) scale(${1 - i * .055});filter:brightness(${1 - i * .3})">${cena(k)}<em class="s">Quero</em><em class="n">Hoje não</em><p><b class="nm">${F[k].t}</b>${F[k].g.slice(0, 2).map((g) => GEN[g]).join(', ')}</p></div>`; }).join(''); pega(mz.lastElementChild); };
  const solta = (c, d) => { c.style.transition = 'transform .42s cubic-bezier(.2,.7,.3,1)'; c.style.transform = `translateX(${d * (mz.offsetWidth * 1.5)}px) rotate(${d * 22}deg)`; c.style.pointerEvents = 'none'; const k = c.dataset.k; setTimeout(() => { fi++; monta(); }, 230); setTimeout(() => (d > 0 ? aoQuerer(k) : mz.dispatchEvent(new Event('carta-nao'))), 320); };
  const pega = (c) => {
    let x0, t0, x = 0, on = false;
    const p = (v) => { c.style.transform = `translateX(${v}px) rotate(${v / 19}deg)`; $('.s', c).style.opacity = prende(v / 90, 0, 1); $('.n', c).style.opacity = prende(-v / 90, 0, 1); };
    c.onpointerdown = (e) => { on = true; x = 0; x0 = e.clientX; t0 = e.timeStamp; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; };
    c.onpointermove = (e) => { if (on) { x = e.clientX - x0; p(x); } };
    c.onpointerup = c.onpointercancel = (e) => { if (!on) return; on = false; const v = x / Math.max(1, e.timeStamp - t0), foi = e.type === 'pointerup'; if (foi && (Math.abs(x) > 105 || (Math.abs(v) > .5 && Math.abs(x) > 30))) solta(c, Math.sign(x)); else { c.style.transition = 'transform .5s cubic-bezier(.3,1.35,.5,1)'; p(0); if (foi && Math.abs(x) < 5 && aoTocar) aoTocar(c.dataset.k); } };
  };
  monta(); return (d) => { const c = mz.lastElementChild; if (c.style.pointerEvents === 'none') return; $(d > 0 ? '.s' : '.n', c).style.opacity = 1; solta(c, d); };
};
/* story da avaliacao: estrelas, comentario ou tudo */
const ESTRELA = 'M50.0 13.0 62.9 35.2 88.0 40.6 70.9 59.8 73.5 85.4 50.0 75.0 26.5 85.4 29.1 59.8 12.0 40.6 37.1 35.2Z', MEIA = 'M43 22.0 43 72.0 26.5 85.4 29.1 59.8 12.0 40.6 37.1 35.2Z';
/* a regua do app em miniatura: estrelas pequenas na cor do filme e o rosto parado em cima da nota */
const ests = (v, g, cor) => `<div class="ests" style="color:${cor};--p:${Math.max(0, Math.ceil(v) - 1) / 4}">${av(g)}${[1, 2, 3, 4, 5].map((i) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${ESTRELA}" class="va"/>${v >= i - .5 ? `<path d="${v >= i ? ESTRELA : MEIA}"/>` : ''}</svg>`).join('')}</div>`;
const limpa = (x) => x.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/* fundo: nada (a cena do filme), um endereço de imagem, ou três para a colagem */
const stoAva = (m, k, g, v, txt, est = '', fundo = null) => { const f = F[k], n = f.t.split(':')[0], so = m === 'estrelas'; return `<div class="sto s-ava s-${m}" style="--c:${f.c};${est}" role="img" aria-label="Story de ${G[g][0]} com ${so ? 'as estrelas' : m === 'comentario' ? 'o comentário' : 'as estrelas e o comentário'} sobre ${n}">${!fundo ? cena(k) : Array.isArray(fundo) ? `<div class="col3">${fundo.map((u) => `<i style="background-image:url(${u})"></i>`).join('')}</div>` : `<div class="cap" style="background-image:url(${fundo});background-position:50% 30%"></div>`}<div class="es"></div><div class="ba">${so ? `<b${n.length > 15 ? ' class="lo"' : ''}>${n}</b>` : `<p class="fr${txt.length > 60 ? ' lo' : ''}">${limpa(txt)}</p>`}${m === 'comentario' ? '' : ests(v, g, f.v)}${so ? '' : `<div class="qm">${cap(k)}<span>${n}${ano(f)}<span>${m === 'comentario' ? av(g) : ''}${G[g][0]}</span></span></div>`}</div>${svgL(876, 140, linha('tcharam', MAX)[1])}</div>`; };
