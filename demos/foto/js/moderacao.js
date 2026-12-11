// Wall approval queue. Same screen as the real admin.php: a PIN, filters, and approve or take down.
// Each decision is saved in this browser and the wall in the other tab updates right away.
(async () => {
  const { t } = Demo;
  const $ = (id) => document.getElementById(id);
  Demo.bar('moderacao');
  Demo.fill();
  document.title = `${t('mod.title')} | ${Demo.theme.event}`;
  document.querySelectorAll('[data-short]').forEach((el) => { el.textContent = Demo.theme.short; });
  $('pin-hint').textContent = Demo.PIN;

  const FILTERS = ['all', 'pending', 'approved', 'rejected'];
  const STATUS_ICON = { all: 'wall', pending: 'clock', approved: 'check', rejected: 'x' };
  const KIND = { foto: 'Foto', gif: 'GIF', tirinha: 'Tirinha', aderecos: 'Adereços', filtros: 'Efeito de câmera', secreta: 'Moldura secreta' };
  let filter = 'all';

  function gate() {
    const inside = Demo.session.get('staff') === '1';
    $('pin').hidden = inside;
    $('queue').hidden = !inside;
    document.body.dataset.screen = inside ? 'admin' : 'pin';
    if (inside) render(); else $('pin-input').focus();
  }

  $('pin-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if ($('pin-input').value.trim() === Demo.PIN) {
      Demo.session.set('staff', '1');
      $('pin-error').hidden = true;
      $('pin-input').value = '';
      gate();
      return;
    }
    $('pin-error').hidden = false;
    $('pin-input').select();
  });

  $('logout').addEventListener('click', () => { Demo.session.remove('staff'); gate(); });

  async function decide(id, approve) {
    await Demo.store.update(id, approve
      ? { status: 'approved', by: 'human', approvedAt: Date.now() }
      : { status: 'rejected', by: 'human' });
    Demo.notify('photos');
    render();
  }

  let rendering = false;
  let again = false;
  async function render() {
    if ($('queue').hidden) return;
    if (rendering) { again = true; return; }
    rendering = true;
    try {
      const all = (await Demo.store.all())
        .filter((r) => r.theme === Demo.themeName)
        .sort((a, b) => b.createdAt - a.createdAt);
      const counts = { all: all.length, pending: 0, approved: 0, rejected: 0 };
      all.forEach((r) => { counts[r.status] += 1; });

      $('filters').innerHTML = FILTERS.map((f) => `
        <button type="button" class="tabs__item" data-filter="${f}"${f === filter ? ' aria-current="page"' : ''}>
          ${Demo.icon(STATUS_ICON[f], 22)}${t(`mod.${f}`)} <span class="count-pill">${counts[f]}</span>
        </button>`).join('');

      const list = filter === 'all' ? all : all.filter((r) => r.status === filter);
      const cards = $('cards');
      cards.innerHTML = '';
      if (!list.length) {
        cards.innerHTML = `<p class="empty">${Demo.icon('check', 40)}${t(`mod.empty_${filter}`)}</p>`;
        return;
      }
      for (const r of list) {
        const card = document.createElement('article');
        card.className = 'card';
        const by = r.by === 'human' ? 'human' : 'none';
        const actions = [];
        if (r.status !== 'approved') actions.push(`<button type="button" class="btn btn--primary" data-id="${r.id}" data-decision="approve">${Demo.icon('check')}${t(r.status === 'pending' ? 'mod.approve' : 'mod.restore')}</button>`);
        if (r.status !== 'rejected') actions.push(`<button type="button" class="btn" data-id="${r.id}" data-decision="reject">${Demo.icon('x')}${t(r.status === 'pending' ? 'mod.reject_pending' : 'mod.reject')}</button>`);
        card.innerHTML = `
          <img alt="" loading="lazy">
          <div class="card__body">
            <p class="status status--${r.status}">${Demo.icon(STATUS_ICON[r.status], 22)}${t(`mod.${r.status}`)}</p>
            <p class="card__reason"><b>${t(`mod.by_${by}`)}</b>${t(by === 'human' ? 'mod.human_reason' : 'mod.none_reason')}</p>
            <p class="card__meta"></p>
          </div>
          <div class="card__actions">${actions.join('')}</div>`;
        const img = card.querySelector('img');
        img.src = Demo.srcOf(r);
        img.alt = t('mod.photo_alt', { code: r.code });
        card.querySelector('.card__meta').textContent = `${r.code}, ${t(`mod.source_${r.source}`)}, ${KIND[r.kind] || 'Foto'}, ${Demo.clock(r.createdAt)}${r.url ? ', exemplo' : ''}`;
        cards.append(card);
      }
    } finally {
      rendering = false;
      if (again) { again = false; render(); }
    }
  }

  $('filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (!b) return;
    filter = b.dataset.filter;
    render();
  });
  $('cards').addEventListener('click', (e) => {
    const b = e.target.closest('[data-decision]');
    if (!b) return;
    b.disabled = true;
    decide(b.dataset.id, b.dataset.decision === 'approve');
  });

  await Demo.ensureSeed();
  Demo.onChange((msg) => { if (msg.type === 'photos') render(); });
  gate();
})();
