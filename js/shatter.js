/* The name breaks up as you scroll: a crack runs through the glass from left to right, and behind it the
   shards come loose, tumble and blow away. Everything is worked out from the scroll position, so a small
   scroll back puts the pieces back. Once it has gone completely, it is drawn afresh instead: see js/draft.js. */
window.Shatter = class {
  // Moments in the break-up, from 0 to 1: the crack crosses the name, each shard holds on a little, then flies.
  static CROSS = 0.5; static CRACK = 0.05; static HOLD = 0.13; static FLY = 0.32;

  constructor(h1) {
    this.h1 = h1;
    this.canvas = document.createElement('canvas'); this.canvas.className = 'shards'; this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d'); this.letters = document.createElement('canvas');
    this.shards = []; this.time = 0; this.clean = true;
    h1.after(this.canvas);
  }

  // Cut the lettering into shards. Call again whenever its size changes.
  set() {
    const { h1, canvas, letters } = this, stage = canvas.parentNode, W = stage.clientWidth, H = stage.clientHeight;
    const lines = [...h1.querySelectorAll('.rim > g text')], size = parseFloat(lines[0]?.style.fontSize);
    if (!W || !H || !size) return;
    const { touch } = SCENE.kit.load, dpr = this.dpr = Math.min(devicePixelRatio || 1, touch ? 1 : 1.5), left = h1.offsetLeft, top = h1.offsetTop;
    for (const c of [canvas, letters]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    this.w = W; this.h = H; this.size = size; this.clean = true; canvas.style.display = 'none';
    // Without frosted glass a plain cut does the same as fading each layer of the name, and nothing has to be painted again for it.
    this.sharp = touch && !/blur/.test(getComputedStyle(h1.querySelector('.pane')).backdropFilter); h1.classList.toggle('sharp', this.sharp); h1.style.clipPath = '';

    // A picture of the letters, to cut from. Each line is stretched to the width the real one has.
    const g = letters.getContext('2d', { willReadFrequently: true }); g.scale(dpr, dpr); g.textAlign = 'center';
    this.from = W; this.to = 0; let low = 0;
    for (const n of lines) {
      const wide = n.getComputedTextLength(), x = left + +n.getAttribute('x'), y = top + +n.getAttribute('y');
      g.save(); g.font = `850 extra-condensed ${size}px Archivo, 'Arial Narrow', Arial, sans-serif`;
      g.translate(x, y); g.scale(wide / g.measureText(n.textContent).width, 1); g.fillText(n.textContent, 0, 0); g.restore();
      this.from = Math.min(this.from, x - wide / 2); this.to = Math.max(this.to, x + wide / 2); low = Math.max(low, y + size * 0.25);
    }
    const data = g.getImageData(0, 0, letters.width, letters.height).data;
    // The same picture where the graphics card can reach it: `letters` is kept ready for reading, and would be sent over again every time.
    const copy = this.stencil = document.createElement('canvas'); copy.width = letters.width; copy.height = letters.height; copy.getContext('2d').drawImage(letters, 0, 0);
    const inside = (x, y) => { const i = Math.round(x * dpr), j = Math.round(y * dpr); return i >= 0 && j >= 0 && i < letters.width && j < letters.height && data[(j * letters.width + i) * 4 + 3] > 90; };

    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const cell = Math.max(7, size / (touch ? 11 : 15)), cols = Math.ceil((this.to - this.from) / cell) + 2, rows = Math.ceil((low - top) / cell) + 2, grid = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) grid.push([this.from + (i - 1 + (rnd() - 0.5) * 0.75) * cell, top + (j - 1 + (rnd() - 0.5) * 0.75) * cell]);
    const span = Math.max(1, this.to - this.from), { CROSS, CRACK, HOLD } = Shatter;
    this.shards = [];
    const cut = (a, b, c) => {
      const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3;
      if (![[x, y], ...[a, b, c].map(q => [(q[0] + x) / 2, (q[1] + y) / 2])].some(q => inside(...q))) return;
      const crack = Math.min(1, Math.max(0, (x - this.from) / span)) * CROSS;
      this.shards.push({
        x, y, pts: [a[0] - x, a[1] - y, b[0] - x, b[1] - y, c[0] - x, c[1] - y],
        crack, at: crack + CRACK + rnd() * HOLD, tone: rnd(), depth: rnd() ** 3, spin: (rnd() - 0.5) * 7, flip: 4 + rnd() * 9,
        far: 0.7 + rnd() * 2.1, rise: 0.35 + rnd() * 1.5, sway: rnd() * 6.283
      });
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * (cols + 1) + i, a = grid[k], b = grid[k + 1], c = grid[k + cols + 1], d = grid[k + cols + 2];
      if (rnd() < 0.5) { cut(a, b, c); cut(b, d, c); } else { cut(a, b, d); cut(a, d, c); }
    }
  }

  // t runs from 0, whole, to 1, gone.
  draw(t, dt, theme) {
    const { h1, ctx, dpr } = this, { CROSS, CRACK, FLY } = Shatter, busy = t > 0 && t < 1;
    h1.classList.toggle('breaking', busy);
    h1.style.visibility = t >= 1 ? 'hidden' : '';
    if (!busy) {
      if (!this.clean) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); this.clean = true; this.canvas.style.display = 'none'; if (this.sharp) h1.style.clipPath = ''; }
      return;
    }
    if (this.clean) this.canvas.style.display = ''; this.clean = false; this.time += dt;
    // The real glass goes where the crack has passed; the shards take over there.
    const across = v => this.from - h1.offsetLeft + v / CROSS * (this.to - this.from);
    if (this.sharp) h1.style.clipPath = `inset(-60px -60px -60px ${across(t - CRACK / 2).toFixed(1)}px)`;
    else h1.style.setProperty('--gone', across(t - CRACK).toFixed(1) + 'px'), h1.style.setProperty('--whole', across(t).toFixed(1) + 'px');

    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const tint = theme.letters || theme.ink, glint = '#fff', spark = theme.spark || theme.accent;
    // Shards of the same colour and strength are drawn together, which is many times faster than one by one.
    let groups = new Map();
    const add = (p, x, y, a, b, c, d, color, alpha) => {
      const strength = Math.round(alpha * 12); if (!strength) return;
      const key = color + strength; let g = groups.get(key); if (!g) groups.set(key, g = { color, alpha: strength / 12, path: new Path2D() });
      // A shard seen from behind is traced the other way round, so overlapping ones don't cancel out.
      const [i, j] = a * d - b * c < 0 ? [4, 2] : [2, 4], at = n => [a * p[n] + c * p[n + 1] + x, b * p[n] + d * p[n + 1] + y];
      g.path.moveTo(...at(0)); g.path.lineTo(...at(i)); g.path.lineTo(...at(j)); g.path.closePath();
    };
    const flush = () => { for (const g of groups.values()) { ctx.globalAlpha = g.alpha; ctx.fillStyle = g.color; ctx.fill(g.path); } ctx.globalAlpha = 1; groups = new Map(); };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Cracked, but still in place
    for (const s of this.shards) {
      if (t <= s.crack || t >= s.at) continue;
      add(s.pts, s.x, s.y, 1, 0, 0, 1, s.tone > 0.86 ? glint : tint, Math.min(1, (t - s.crack) / CRACK) * (0.5 + s.tone * 0.4));
    }
    if (groups.size) { flush(); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(this.stencil, 0, 0, this.letters.width / dpr, this.letters.height / dpr); ctx.globalCompositeOperation = 'source-over'; }

    // Loose: lifted by the wind, turning over and catching the light
    for (const s of this.shards) {
      const k = (t - s.at) / FLY; if (k <= 0 || k >= 1) continue;
      const go = k * k * (1.6 - 0.6 * k), drift = Math.sin(s.sway + k * 5 + this.time * 0.9) * k * this.size * 0.16;
      const x = s.x + go * s.far * this.size + drift, y = s.y - go * s.rise * this.size + Math.cos(s.sway + k * 4 + this.time * 0.7) * k * this.size * 0.12;
      const turn = s.spin * go, over = Math.cos(s.flip * go + this.time * k * 0.8), scale = (1 - 0.65 * k) * (1 + s.depth * 2.6 * k);
      const c = Math.cos(turn) * scale, n = Math.sin(turn) * scale;
      const shine = Math.max(0, Math.sin(s.flip * go * 1.3 + s.sway)) ** 8 * Math.min(1, k * 6);
      add(s.pts, x, y, c, n, -n * over, c * over, shine > 0.45 || s.tone > 0.86 ? glint : s.tone < 0.16 ? spark : tint, (1 - k * k) * Math.min(1, 0.5 + s.tone * 0.4 + shine * 0.5));
    }
    flush();
  }
};
