/* Letras desenhadas em bloco: altura x = 100, haste sobe 40, fendas finas. Cada função devolve [largura, caminho]. */
const FD = 9; // espessura das fendas
const ret = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
const LT = {
  t: (x) => [74, `M${x} -32h48v32h26v30h-26v32q0 8 8 8h18v30h-34q-40 0-40-38z`],
  c: (x) => [92, `M${x + 46} 0h46v42h-40q-8 0-8 8t8 8h40v42h-46q-46 0-46-50t46-50z`],
  h: (x) => [102, `M${x} -40h46v40h14q42 0 42 42v58h-${(102 - FD) / 2}v-56h-${FD}v56h-${(102 - FD) / 2}z`],
  a: (x, w = 102) => [w, `M${x} 0h${w - 42}q42 0 42 42v58h${-(w - 34)}q-34 0-34-32t34-32h${w - 80}v-${FD}h${-(w - 46)}z` + ret(x + 40, 63, w - 80, FD)],
  r: (x) => [70, `M${x} 0h70v42h-14q-10 0-10 12v46h-46z`],
  m: (x) => [150, `M${x} 0h108q42 0 42 42v58h-44v-56h-${FD}v56h-${150 - 88 - 2 * FD}v-56h-${FD}v56h-44z`],
};
/* "a" com o miolo aberto: a tela */
const aTela = (x, w) => [w, `M${x} 0h${w - 40}q40 0 40 40v60h${-(w - 30)}q-30 0-30-30v-8q0-28 30-28h${w - 70}v-8h${-(w - 46)}z`];
const TELA = (x, w) => [x + 22, 46, w - 60, 42];
const MAX = 250;
/* compõe uma linha: larg = largura do último "a"; tela = abre o miolo dele */
const linha = (txt, larg = 102, tela) => { let d = '', x = 0, fim, alvo = txt.lastIndexOf('a'); [...txt].forEach((c, i) => { const [w, p] = i === alvo ? (tela ? aTela(x, larg) : LT.a(x, larg)) : LT[c](x); if (i === alvo) fim = x; d += p; x += w + 6; }); return [x - 6, d, fim]; };
const svgL = (w, h, d, y = -40) => `<svg class="sv" viewBox="0 ${y} ${w} ${h}" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`;
const filmes5 = (fs, x, y, w, h) => fs.map((f, i) => `<image class="tr" href="${f}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" style="animation-delay:${i * 1.6}s"/>`).join('');
const uid = () => 'l' + Math.random().toString(36).slice(2, 8);
const LOGOS = {
  estica: ['Estica', () => { const [w, d] = linha('tcharam', MAX); return `<span class="lg" data-el="estica">${svgL(w, 140, d)}</span>`; }],
  tela: ['Tela', (fs) => { const [w, d, x] = linha('tcharam', MAX, 1), id = uid(), [tx, ty, tw, th] = TELA(x, MAX); return `<span class="lg" data-el="tela"><svg class="sv" viewBox="0 -40 ${w} 140" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/><clipPath id="${id}"><rect class="jan" x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="10"/></clipPath><g clip-path="url(#${id})"><rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="#222"/>${filmes5(fs, tx, ty - 60, tw, th + 130)}</g></svg></span>`; }],
  bloco: ['Bloco', () => { const [w, a] = linha('tcha'), [, b] = linha('ram', w - 70 - 150 - 12); return `<span class="lg bloco"><svg class="sv" viewBox="0 -40 ${w} 246" aria-hidden="true"><path fill-rule="evenodd" d="${a}"/><path fill-rule="evenodd" transform="translate(0 106)" d="${b}"/></svg></span>`; }],
  janela: ['Janela', (fs) => { const [w, d] = linha('tcharam', 130), id = uid(); return `<span class="lg"><svg class="sv" viewBox="0 -40 ${w} 140" aria-hidden="true"><clipPath id="${id}"><path clip-rule="evenodd" d="${d}"/></clipPath><g clip-path="url(#${id})"><rect y="-40" width="${w}" height="140" fill="#fff"/><g class="viva">${filmes5(fs, 0, -300, w, w)}</g></g></svg></span>`; }],
};
/* estica o "a" com mola; arrastar o logo também estica */
const anima = (el) => {
  const tipo = el.dataset.el, p = el.querySelector('path'), j = el.querySelector('.jan'); if (!tipo || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  let w = 100, v = 0, alvo = MAX, raf = 0, u = performance.now(), x0 = null;
  const poe = () => { const [, d, x] = linha('tcharam', w, tipo === 'tela'); p.setAttribute('d', d); if (j) { const [a, , b] = TELA(x, w); j.setAttribute('x', a); j.setAttribute('width', Math.max(0, b)); } };
  const roda = (t) => { if (!el.isConnected) return; const s = Math.min(.032, (t - u) / 1000); u = t; v += ((alvo - w) * 110 - v * 13) * s; w += v * s; if (Math.abs(alvo - w) < .1 && Math.abs(v) < 1) { w = alvo; v = 0; poe(); return; } poe(); raf = requestAnimationFrame(roda); };
  const solta = () => { cancelAnimationFrame(raf); u = performance.now(); raf = requestAnimationFrame(roda); };
  poe(); setTimeout(solta, 350);
  el.onpointerdown = (e) => { x0 = e.clientX; el.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); w = MAX; v = 0; };
  el.onpointermove = (e) => { if (x0 === null) return; const d = (e.clientX - x0) * 2; w = Math.max(84, MAX + (d > 0 ? d * .12 : d)); poe(); };
  el.onpointerup = el.onpointercancel = (e) => { if (x0 === null) return; if (Math.abs(e.clientX - x0) < 5) w = 100; x0 = null; solta(); };
};
const ICO = {
  estica: () => { const [w, p] = LT.a(0, 170); return `<span class="ic">${svgL(w, 100, p, 0)}</span>`; },
  tela: (f) => { const [w, p] = aTela(0, 150), id = uid(), [x, y, a, b] = TELA(0, 150); return `<span class="ic"><svg class="sv" viewBox="0 0 ${w} 100"><path fill-rule="evenodd" d="${p}"/><clipPath id="${id}"><rect x="${x}" y="${y}" width="${a}" height="${b}" rx="8"/></clipPath><image clip-path="url(#${id})" href="${f}" x="${x}" y="${y - 40}" width="${a}" height="150" preserveAspectRatio="xMidYMid slice"/></svg></span>`; },
  bloco: () => { const [a, p] = LT.t(0), [b, q] = LT.c(80); return `<span class="ic">${svgL(a + 6 + b, 140, p + q)}</span>`; },
  janela: (f) => `<span class="ic" style="background:#000 url(${f}) center/cover">${svgL(74, 140, LT.t(0)[1])}</span>`,
};
