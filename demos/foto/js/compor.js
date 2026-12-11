// Everything that turns shots into pictures, all on canvas in this browser:
// the framed photo, the GIF loop (a small GIF89a encoder), the photo strip and the 4:3 card used on the wall.
const Compor = (() => {
  const W = 1280;
  const H = 960;

  function canvas(w = W, h = H) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // One shot: crop the source to 4:3 and mirror it so the photo matches the preview.
  // pose = [zoom, degrees, dx] moves a still sample a little, so a burst of the sample still feels alive.
  function shot(source, pose = [1, 0, 0]) {
    const c = canvas();
    const ctx = c.getContext('2d');
    const w = source.videoWidth || source.naturalWidth || W;
    const h = source.videoHeight || source.naturalHeight || H;
    const scale = Math.max(W / w, H / h);
    const sw = W / scale;
    const sh = H / scale;
    const [zoom, deg, dx] = pose;
    ctx.fillStyle = '#17131f';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2 + dx, H / 2);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.scale(-zoom, zoom);
    ctx.drawImage(source, (w - sw) / 2, (h - sh) / 2, sw, sh, -W / 2, -H / 2, W, H);
    ctx.restore();
    return c;
  }

  // Props: [{ img, x, y, w, r }] with x, y as the center (0..1 of the photo), w as width (0..1), r in degrees.
  function framed(base, frame, props = []) {
    const c = canvas();
    const ctx = c.getContext('2d');
    ctx.drawImage(base, 0, 0, W, H);
    for (const p of props) {
      if (!p.img) continue;
      const pw = p.w * W;
      const ph = pw * (p.img.naturalHeight / p.img.naturalWidth || 1);
      ctx.save();
      ctx.translate(p.x * W, p.y * H);
      ctx.rotate((p.r * Math.PI) / 180);
      ctx.drawImage(p.img, -pw / 2, -ph / 2, pw, ph);
      ctx.restore();
    }
    if (frame) ctx.drawImage(frame, 0, 0, W, H);
    return c;
  }

  function scaled(source, w) {
    const h = Math.round((w * source.height) / source.width);
    const c = canvas(w, h);
    c.getContext('2d').drawImage(source, 0, 0, w, h);
    return c;
  }

  const look = {
    arena: { paper: '#fff1d0', ink: '#17131f', accent: '#ffd60a', edge: 8, title: 'italic 92px Impact, Haettenschweiler, "Arial Narrow Bold", "Arial Black", sans-serif', sub: '700 26px "Segoe UI", system-ui, sans-serif' },
    vertice: { paper: '#f2f5fb', ink: '#0b1426', accent: '#e63946', fundo: '#13233f', edge: 2, title: '800 54px "Segoe UI", system-ui, -apple-system, sans-serif', sub: '700 22px "Segoe UI", system-ui, sans-serif' },
    canhamo: { paper: '#f1ead9', ink: '#14241c', accent: '#d9b061', edge: 2, title: '64px Constantia, "Palatino Linotype", "Book Antiqua", Georgia, serif', sub: '600 22px "Segoe UI", system-ui, sans-serif' },
  };

  // Photo strip, the kind a booth prints: shots stacked, event name at the foot.
  function strip(images, themeName, eventName, note) {
    const L = look[themeName] || look.arena;
    const pw = 640;
    const ph = 480;
    const pad = 40;
    const gap = 28;
    const foot = 190;
    const c = canvas(pw + pad * 2, pad + images.length * ph + (images.length - 1) * gap + foot);
    const ctx = c.getContext('2d');
    ctx.fillStyle = L.paper;
    ctx.fillRect(0, 0, c.width, c.height);
    images.forEach((img, i) => {
      const y = pad + i * (ph + gap);
      if (themeName === 'arena') {
        ctx.fillStyle = L.ink;
        ctx.fillRect(pad + 10, y + 10, pw, ph);
      }
      ctx.drawImage(img, pad, y, pw, ph);
      ctx.lineWidth = L.edge;
      ctx.strokeStyle = themeName === 'arena' ? L.ink : L.accent;
      ctx.strokeRect(pad + L.edge / 2, y + L.edge / 2, pw - L.edge, ph - L.edge);
    });
    const fy = c.height - foot;
    if (themeName === 'arena') {
      ctx.save();
      ctx.translate(c.width / 2, fy + 92);
      ctx.rotate(-0.03);
      ctx.fillStyle = L.ink;
      ctx.fillRect(-300 + 10, -62 + 10, 600, 124);
      ctx.fillStyle = L.accent;
      ctx.fillRect(-300, -62, 600, 124);
      ctx.lineWidth = 7;
      ctx.strokeStyle = L.ink;
      ctx.strokeRect(-300, -62, 600, 124);
      ctx.fillStyle = L.ink;
      ctx.font = L.title;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(eventName.toUpperCase(), 0, 6, 560);
      ctx.restore();
    } else {
      ctx.fillStyle = L.ink;
      ctx.fillRect(0, fy + 20, c.width, foot - 20);
      ctx.fillStyle = L.paper;
      ctx.font = L.title;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(eventName, c.width / 2, fy + 108, c.width - 60);
      ctx.fillStyle = L.accent;
      ctx.font = L.sub;
      ctx.fillText(note.toUpperCase(), c.width / 2, fy + 152, c.width - 60);
    }
    return c;
  }

  // The 4:3 card for the wall and the review screen: three small prints on the event backdrop, under the frame.
  function collage(shots, frame, themeName) {
    const c = canvas();
    const ctx = c.getContext('2d');
    const L = look[themeName] || look.arena;
    ctx.fillStyle = themeName === 'arena' ? '#7fd4e8' : (L.fundo || '#2a4636');
    ctx.fillRect(0, 0, W, H);
    if (themeName === 'arena') {
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      for (let y = 20; y < H; y += 34) for (let x = (y / 34) % 2 ? 17 : 0; x < W; x += 34) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.283); ctx.fill(); }
    }
    const spots = [[220, 440, -7], [640, 410, 2], [1060, 450, 7]];
    shots.forEach((img, i) => {
      const [x, y, deg] = spots[i % 3];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((deg * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0,0,0,.35)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#fbf8f1';
      ctx.fillRect(-180, -160, 360, 340);
      ctx.shadowColor = 'transparent';
      ctx.drawImage(img, -165, -145, 330, 248);
      if (themeName === 'arena') {
        ctx.lineWidth = 6;
        ctx.strokeStyle = L.ink;
        ctx.strokeRect(-180, -160, 360, 340);
      }
      ctx.restore();
    });
    if (frame) ctx.drawImage(frame, 0, 0, W, H);
    return c;
  }

  // ---------- GIF89a encoder ----------
  // Fixed 252-color palette (6 red x 7 green x 6 blue) with ordered dithering, LZW per frame, endless loop.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);

  function indexes(data, w, h) {
    const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        const d = BAYER[(y & 3) * 4 + (x & 3)];
        const r = Math.max(0, Math.min(5, Math.round(data[i * 4] / 51 + d)));
        const g = Math.max(0, Math.min(6, Math.round(data[i * 4 + 1] / 42.5 + d)));
        const b = Math.max(0, Math.min(5, Math.round(data[i * 4 + 2] / 51 + d)));
        out[i] = r * 42 + g * 6 + b;
      }
    }
    return out;
  }

  function lzw(pixels, bytes) {
    const CLEAR = 256;
    const END = 257;
    let size = 9;
    let next = 258;
    let dict = new Map();
    let acc = 0;
    let bits = 0;
    let block = [];
    const flushBlock = () => { bytes.push(block.length, ...block); block = []; };
    const put = (code) => {
      acc |= code << bits;
      bits += size;
      while (bits >= 8) {
        block.push(acc & 255);
        if (block.length === 255) flushBlock();
        acc >>>= 8;
        bits -= 8;
      }
    };
    bytes.push(8); // minimum code size
    put(CLEAR);
    let prefix = pixels[0];
    for (let i = 1; i < pixels.length; i += 1) {
      const k = pixels[i];
      const key = prefix * 256 + k;
      const found = dict.get(key);
      if (found !== undefined) { prefix = found; continue; }
      put(prefix);
      if (next < 4096) {
        dict.set(key, next);
        next += 1;
        if (next > 1 << size && size < 12) size += 1;
      } else {
        put(CLEAR);
        dict = new Map();
        size = 9;
        next = 258;
      }
      prefix = k;
    }
    put(prefix);
    if (next === 1 << size && size < 12) size += 1; // the decoder grows one entry after the last code
    put(END);
    if (bits > 0) { block.push(acc & 255); if (block.length === 255) flushBlock(); }
    if (block.length) flushBlock();
    bytes.push(0);
  }

  function gif(frames, delayCs = 20) {
    const w = frames[0].width;
    const h = frames[0].height;
    const bytes = [];
    const word = (v) => bytes.push(v & 255, (v >> 8) & 255);
    const text = (s) => { for (const ch of s) bytes.push(ch.charCodeAt(0)); };
    text('GIF89a');
    word(w);
    word(h);
    bytes.push(0xf7, 0, 0); // global palette of 256 colors
    for (let i = 0; i < 256; i += 1) {
      if (i < 252) bytes.push(Math.floor(i / 42) * 51, Math.round((Math.floor(i / 6) % 7) * 42.5), (i % 6) * 51);
      else bytes.push(0, 0, 0);
    }
    bytes.push(0x21, 0xff, 11);
    text('NETSCAPE2.0');
    bytes.push(3, 1, 0, 0, 0); // loop forever
    const work = canvas(w, h);
    const ctx = work.getContext('2d', { willReadFrequently: true });
    for (const frame of frames) {
      ctx.drawImage(frame, 0, 0, w, h);
      const pixels = indexes(ctx.getImageData(0, 0, w, h).data, w, h);
      bytes.push(0x21, 0xf9, 4, 0x04);
      word(delayCs);
      bytes.push(0, 0);
      bytes.push(0x2c);
      word(0); word(0); word(w); word(h);
      bytes.push(0);
      const chunk = [];
      lzw(pixels, chunk);
      for (let i = 0; i < chunk.length; i += 8192) bytes.push(...chunk.slice(i, i + 8192));
    }
    bytes.push(0x3b);
    return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
  }

  return { W, H, canvas, shot, framed, scaled, strip, collage, gif };
})();
