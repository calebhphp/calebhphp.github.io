// Start screen background. It is alive on its own and answers to touch:
// arena    -> a halftone dot field; dots swell under the finger and a tap sends a ring through them
// canhamo  -> a field of stalks in a light breeze; they lean away from the finger and a tap is a gust
// vertice  -> heartbeat traces crossing the screen; they beat harder under the finger and a tap is a strong beat
// It only draws. Every tap still reaches the page, so the start button is never delayed.
const Attract = (() => {
  let paused = false;
  const canvas = document.getElementById('field');
  const ctx = canvas.getContext('2d');
  const theme = document.body.dataset.theme;
  const calm = Fx.calm();
  const pointer = { x: -9999, y: -9999 };
  const rings = [];
  let w = 0;
  let h = 0;
  let items = [];

  // Fixed seed: the field is the same on every load (and in every screenshot).
  let seed = 20270;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  function build() {
    seed = 20270;
    items = [];
    if (theme === 'arena') {
      const step = 34;
      for (let row = 0, y = step / 2; y < h + step; y += step * 0.866, row += 1) {
        for (let x = (row % 2) * (step / 2); x < w + step; x += step) {
          // Halftone ramp: almost nothing behind the text on the left, full dots on the right.
          const ramp = Math.max(0, Math.min(1, (x / w) * 1.5 + (y / h) * 0.35 - 0.62));
          items.push({ x, y, ramp, grow: 0 });
        }
      }
    } else if (theme === 'vertice') {
      for (let i = 0; i < 5; i += 1) items.push({ y: h * (0.2 + 0.15 * i), phase: rand(), speed: 0.1 + rand() * 0.06, force: 0 });
    } else {
      const gap = 30;
      for (let x = -10; x < w + 20; x += gap) {
        const lean = (x / w) ** 1.6; // taller toward the right, away from the text
        items.push({
          x: x + (rand() - 0.5) * 20,
          len: h * (0.12 + 0.2 * rand() + 0.38 * lean),
          phase: rand() * 6.28,
          nodes: 3 + Math.floor(rand() * 3),
          bend: 0,
          glow: 0,
        });
      }
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  // 0..1 strength of every tap ring at this point.
  function ringAt(x, y, now) {
    let total = 0;
    for (const ring of rings) {
      const age = (now - ring.t) / 1000;
      const d = Math.hypot(x - ring.x, y - ring.y) - age * 720;
      total += Math.exp(-(d * d) / 3600) * Math.max(0, 1 - age / 1.5);
    }
    return Math.min(1, total);
  }

  function dots(now) {
    const t = now / 1000;
    for (const dot of items) {
      const near = Math.max(0, 1 - Math.hypot(dot.x - pointer.x, dot.y - pointer.y) / 230);
      const ring = ringAt(dot.x, dot.y, now);
      const target = near * near + ring;
      dot.grow += (target - dot.grow) * 0.2;
      const wave = calm ? 0 : Math.sin(t * 0.9 + (dot.x + dot.y * 1.4) * 0.011) * 1.3;
      const r = 1.2 + dot.ramp * 7.5 + wave * dot.ramp + dot.grow * 10;
      if (r < 0.6) continue;
      ctx.fillStyle = dot.grow > 0.12 ? '#ff4b3e' : '#00b3d8';
      ctx.globalAlpha = Math.min(1, 0.22 + dot.ramp * 0.5 + dot.grow);
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, r, 0, 6.2832);
      ctx.fill();
    }
  }

  function stalks(now) {
    const t = now / 1000;
    ctx.lineCap = 'round';
    for (const s of items) {
      const tipX = s.x;
      const tipY = h - s.len;
      const dx = tipX - pointer.x;
      const near = Math.max(0, 1 - Math.hypot(dx, (tipY + s.len * 0.3) - pointer.y) / 280);
      const ring = ringAt(tipX, tipY, now);
      const push = (dx >= 0 ? 1 : -1) * (near * near * 90 + ring * 60);
      const breeze = calm ? Math.sin(s.phase) * 8 : Math.sin(t * 0.8 + s.phase + s.x * 0.004) * 14;
      s.bend += (breeze + push - s.bend) * 0.07;
      s.glow += (Math.min(1, near * 1.6 + ring) - s.glow) * 0.1;

      const bx = s.x;
      const by = h + 4;
      const cx = s.x + s.bend * 0.25;
      const cy = h - s.len * 0.55;
      const ex = s.x + s.bend;
      const ey = tipY + Math.abs(s.bend) * 0.12;
      const at = (k) => [
        (1 - k) * (1 - k) * bx + 2 * (1 - k) * k * cx + k * k * ex,
        (1 - k) * (1 - k) * by + 2 * (1 - k) * k * cy + k * k * ey,
      ];

      ctx.strokeStyle = s.glow > 0.08 ? '#d9b061' : '#3f5f4c';
      ctx.globalAlpha = 0.55 + s.glow * 0.45;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      // Narrow leaves in alternate pairs, shorter toward the tip.
      for (let n = 1; n <= s.nodes; n += 1) {
        const k = n / (s.nodes + 1);
        const [x, y] = at(k * 0.9 + 0.08);
        const size = (1 - k) * 26 + 10;
        const side = n % 2 ? 1 : -1;
        const tilt = s.bend * 0.006;
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + side * size * 0.3, y - size * 0.45, x + side * size * Math.cos(0.7 - tilt * side), y - size * Math.sin(0.7 - tilt * side));
      }
      ctx.stroke();
      ctx.fillStyle = '#d9b061';
      ctx.globalAlpha = 0.35 + s.glow * 0.65;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.6 + s.glow * 1.6, 0, 6.2832);
      ctx.fill();
    }
  }

  // One heartbeat, 0..1 along the cycle: small bump, sharp spike down and up, slow bump.
  function beat(p) {
    const bump = (c, wd, a) => a * Math.exp(-((p - c) * (p - c)) / (wd * wd));
    return bump(0.18, 0.035, 0.16) - bump(0.31, 0.012, 0.22) + bump(0.345, 0.014, 1) - bump(0.38, 0.014, 0.3) + bump(0.58, 0.06, 0.26);
  }
  function pulse(now) {
    const t = calm ? 0 : now / 1000;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const line of items) {
      const near = Math.max(0, 1 - Math.abs(line.y - pointer.y) / 160) * (pointer.x > -999 ? 1 : 0);
      line.force += (near + ringAt(w * 0.7, line.y, now) - line.force) * 0.1;
      const amp = h * 0.07 * (1 + line.force * 1.6);
      ctx.strokeStyle = line.force > 0.12 ? '#ff5a68' : '#2f4a80';
      ctx.lineWidth = 2 + line.force * 1.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        // Fainter behind the text on the left, full on the right.
        const ramp = Math.max(0.12, Math.min(1, (x / w) * 1.5 - 0.25));
        const p = ((x / 420 - t * line.speed * 2.2 + line.phase) % 1 + 1) % 1;
        const y = line.y - beat(p) * amp * ramp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.globalAlpha = 0.5 + line.force * 0.5;
      ctx.stroke();
    }
  }

  function frame(now) {
    ctx.clearRect(0, 0, w, h);
    (theme === 'arena' ? dots : theme === 'vertice' ? pulse : stalks)(now);
    ctx.globalAlpha = 1;
    while (rings.length && now - rings[0].t > 1500) rings.shift();
    running = !calm && !document.hidden && !paused;
    if (running) requestAnimationFrame(frame);
  }
  let running = false;
  const kick = () => { if (!running && !calm && !document.hidden && !paused) { running = true; requestAnimationFrame(frame); } };

  resize();
  window.addEventListener('resize', () => { if (paused) return; resize(); if (calm) frame(0); });
  document.addEventListener('visibilitychange', kick);
  if (calm) {
    for (let i = 0; i < 40; i += 1) frame(0); // let the eased values settle, then stop
  } else {
    kick();
    window.addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      rings.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    }, { passive: true });
    const leave = () => { pointer.x = -9999; pointer.y = -9999; };
    window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') leave(); }, { passive: true });
    window.addEventListener('pointercancel', leave, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
  }

  // Easter egg: hold a finger still on the background for a moment.
  function egg(message) {
    let timer;
    let start;
    const stop = () => clearTimeout(timer);
    window.addEventListener('pointerdown', (e) => {
      stop();
      if (paused || !e.target.closest('.attract') || e.target.closest('a, button')) return;
      start = { x: e.clientX, y: e.clientY };
      timer = setTimeout(() => {
        Fx.confetti(start.x, start.y);
        Fx.toast(message);
        for (let i = 0; i < 3; i += 1) rings.push({ x: start.x, y: start.y, t: performance.now() + i * 160 });
      }, 1600);
    }, { passive: true });
    window.addEventListener('pointermove', (e) => { if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 24) stop(); }, { passive: true });
    ['pointerup', 'pointercancel'].forEach((type) => window.addEventListener(type, stop, { passive: true }));
  }

  // The demo keeps the start screen in the same page as the booth: stop drawing while it is hidden.
  function pause() { paused = true; }
  function resume() { paused = false; resize(); if (calm) { for (let i = 0; i < 40; i += 1) frame(0); } else kick(); }

  return { egg, pause, resume };
})();
