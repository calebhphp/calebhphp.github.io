// Photo wall, made for a TV. Same behavior as the real wall.js, but the photos come from this browser:
// it reloads when another tab says something changed (BroadcastChannel) and also every 8 s.
// A new photo takes the big tile and the others slide to make room; when nothing new arrives,
// the big tile trades places with a small one so the wall never looks frozen.
(async () => {
  Demo.bar('mural');
  Demo.fill();
  document.title = `${Demo.t('wall.title')} | ${Demo.theme.event}`;
  document.querySelectorAll('[data-event]').forEach((el) => { el.textContent = Demo.theme.event; });

  const grid = document.getElementById('grid');
  const empty = document.getElementById('empty');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tiles = new Map();
  const records = new Map();
  let server = null; // ids, newest first
  let quietRounds = 0;
  let featured = 0;

  function tile(id) {
    const figure = document.createElement('figure');
    figure.dataset.id = id;
    const img = new Image();
    img.src = Demo.srcOf(records.get(id));
    img.alt = Demo.t('wall.photo_alt');
    figure.append(img);
    return figure;
  }

  function show(order, fresh = []) {
    const before = new Map();
    tiles.forEach((figure, id) => before.set(id, figure.getBoundingClientRect()));
    tiles.forEach((figure, id) => {
      if (!order.includes(id)) { figure.remove(); tiles.delete(id); Demo.forget(id); }
    });
    order.forEach((id) => {
      if (!tiles.has(id)) tiles.set(id, tile(id));
      grid.insertBefore(tiles.get(id), empty);
    });
    empty.hidden = order.length > 0;

    fresh.forEach((id) => {
      const figure = tiles.get(id);
      figure.dataset.new = Demo.t('wall.new');
      figure.classList.add('is-new');
      setTimeout(() => figure.classList.remove('is-new'), 12000);
    });
    if (calm) return;

    order.forEach((id, i) => {
      const figure = tiles.get(id);
      const from = before.get(id);
      const to = figure.getBoundingClientRect();
      if (!from) {
        figure.animate(
          [{ opacity: 0, transform: 'scale(.82) rotate(-3deg)' }, { opacity: 1, transform: 'none' }],
          { duration: 800, easing: 'cubic-bezier(.2,.9,.3,1.2)', delay: 250, fill: 'backwards' },
        );
        return;
      }
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      const scale = from.width / to.width;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(scale - 1) < 0.01) return;
      figure.style.zIndex = scale < 1 ? 2 : 1;
      figure.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: 'none' }],
        { duration: 1000, easing: 'cubic-bezier(.22,1,.36,1)', delay: i * 45, fill: 'backwards' },
      ).finished.then(() => { figure.style.zIndex = ''; }, () => {});
    });
  }

  async function approved() {
    const list = (await Demo.store.all())
      .filter((r) => r.theme === Demo.themeName && r.status === 'approved')
      .sort((a, b) => (b.approvedAt || b.createdAt) - (a.approvedAt || a.createdAt))
      .slice(0, 7);
    list.forEach((r) => records.set(r.id, r));
    return list.map((r) => r.id);
  }

  let busy = false;
  let again = false;
  async function refresh(changed) {
    if (busy) { again = again || changed; return; }
    busy = true;
    try {
      const ids = await approved();
      if (server === null || ids.join() !== server.join()) {
        const fresh = server === null ? [] : ids.filter((id) => !server.includes(id));
        server = ids;
        quietRounds = 0;
        featured = 0;
        show(server, fresh);
        return;
      }
      if (changed) return;
      quietRounds += 1;
      if (calm || server.length < 2 || quietRounds % 2) return;
      featured = (featured + 1) % server.length;
      const order = [...server];
      [order[0], order[featured]] = [order[featured], order[0]];
      show(order);
    } finally {
      busy = false;
      if (again) { again = false; refresh(true); }
    }
  }

  await Demo.ensureSeed();
  await refresh(true);
  Demo.onChange((msg) => { if (msg.type === 'photos') refresh(true); });
  setInterval(() => refresh(false), 8000);
})();
