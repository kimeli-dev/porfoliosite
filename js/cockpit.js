/* Inside the car of the opening scene: seats, steering wheel, dashboard and its two screens.
   The big screen lists the projects; the first one opens and the page with the projects comes out of it (see `lay` in js/main.js), while the others
   leave the screen and fly past (js/burst.js).
   Measured like the car itself: metres, driving towards +x, the driver on the right (+z). */
(function () {
  const T = THREE, { clamp, span, ease } = SCENE;
  const WIDE = .4, HIGH = .25, TILT = .08, SIDE = .375; // the big screen, and how far to the right the driver sits
  const pop = t => { const q = clamp(t) - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; };
  const lerp = (a, b, t) => a + (b - a) * t;

  // A box with rounded edges, w along x, h along y, d along z.
  function slab(w, h, d, r = .03, b = .01) {
    const s = new T.Shape(), x = w / 2 - b, y = h / 2 - b; r = Math.min(r, x * .99, y * .99);
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, b - d / 2);
  }

  /* The two screens are drawn in ordinary memory. Drawn on the graphics card, every new picture would have to be fetched back from it
     first, and the car would stutter just as they light up. Phones get smaller ones. */
  const pen = c => c.getContext('2d', { willReadFrequently: true }), size = SCENE.kit.load.touch ? .625 : 1;

  /* ---------- the big screen ---------- */

  // Small white drawings of the buildings, in a box from -50 to 50. `hole` is the colour behind them.
  const icons = {
    clock(g, hole) { g.beginPath(); g.moveTo(-20, -20); g.lineTo(0, -50); g.lineTo(20, -20); g.fill(); g.fillRect(-17, -20, 34, 70); g.fillStyle = hole; g.beginPath(); g.arc(0, -2, 11, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -9); g.lineTo(0, -2); g.lineTo(5, 1); g.stroke(); },
    phone(g, hole) { g.beginPath(); g.roundRect(-25, -48, 50, 96, 10); g.fill(); g.fillStyle = hole; g.fillRect(-18, -37, 36, 70); g.fillStyle = '#fff'; [18, 34, 25, 46].forEach((h, i) => g.fillRect(-14 + i * 8, 27 - h, 5, h)); },
    hostel(g, hole) { g.fillRect(-46, -26, 92, 74); g.fillRect(-12, -42, 24, 20); g.fillStyle = hole; for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) if (x !== 2 || y < 2) g.fillRect(-38 + x * 17, -17 + y * 21, 9, 12); },
    bank(g) { g.beginPath(); g.moveTo(-48, -18); g.lineTo(0, -46); g.lineTo(48, -18); g.fill(); for (let i = 0; i < 4; i++) g.fillRect(-39 + i * 23, -11, 10, 43); g.fillRect(-48, 37, 96, 11); },
    shop(g, hole) { g.fillRect(-42, -8, 84, 56); g.fillRect(-48, -36, 96, 26); g.fillStyle = hole; for (let i = 0; i < 3; i++) g.fillRect(-32 + i * 26, -36, 12, 22); g.fillRect(-32, 6, 30, 26); g.fillRect(10, 6, 20, 42); },
    network(g) { const p = [[0, 0, 13], [-34, -28, 10], [34, -30, 10], [-30, 34, 10], [32, 32, 10]]; g.strokeStyle = '#fff'; g.lineWidth = 5; for (const [x, y, r] of p) { g.beginPath(); g.moveTo(0, 0); g.lineTo(x, y); g.stroke(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } },
    arena(g, hole) { g.beginPath(); g.ellipse(0, 8, 48, 34, 0, 0, 7); g.fill(); g.fillStyle = hole; g.beginPath(); g.ellipse(0, 2, 31, 17, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(-2, -14, 4, 32); for (const x of [-42, 38]) g.fillRect(x, -44, 5, 46); },
    factory(g, hole) { g.beginPath(); g.moveTo(-46, 48); g.lineTo(-46, -6); g.lineTo(-18, -24); g.lineTo(-18, -6); g.lineTo(12, -24); g.lineTo(12, 48); g.fill(); g.fillRect(20, -46, 18, 94); g.fillStyle = hole; for (let i = 0; i < 3; i++) g.fillRect(-38 + i * 16, 12, 9, 13); },
    house(g, hole) { g.beginPath(); g.moveTo(-48, 0); g.lineTo(0, -44); g.lineTo(48, 0); g.fill(); g.fillRect(-34, -2, 68, 50); g.fillStyle = hole; g.fillRect(-10, 14, 20, 34); },
    tower(g, hole) { g.fillRect(-24, -48, 48, 96); g.fillStyle = hole; for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) g.fillRect(-16 + x * 12, -38 + y * 17, 7, 9); }
  };

  class Screen {
    constructor(projects, title, name) {
      this.projects = projects.slice(0, 8); this.title = title; this.name = name; this.last = '';
      this.c = document.createElement('canvas'); this.c.width = 1120 * size; this.c.height = Math.round(700 * size); // drawn on a grid of 1600 by 1000
      this.map = new T.CanvasTexture(this.c); this.map.colorSpace = T.SRGBColorSpace; this.map.anisotropy = 8;
    }
    // How the tiles are laid out, and the first one while it opens: x, y, width and height as parts of the screen, and how far it has grown.
    grid() {
      const n = this.projects.length, cols = n > 4 ? Math.ceil(n / 2) : Math.max(2, n), rows = Math.ceil(n / cols), gap = 32, x0 = 84, y0 = 236;
      return { cols, gap, x0, y0, w: (1600 - x0 * 2 - gap * (cols - 1)) / cols, h: (1000 - y0 - 80 - gap * (rows - 1)) / rows };
    }
    first(open) {
      const { x0, y0, w, h } = this.grid(), k = ease(span(open, .12, 1));
      return { x: lerp(x0 / 1600, 0, k), y: lerp(y0 / 1000, 0, k), w: lerp(w / 1600, 1, k), h: lerp(h / 1000, 1, k), k };
    }
    // Where tile `i` is, as parts of the screen
    spot(i) { const { cols, gap, x0, y0, w, h } = this.grid(); return { x: (x0 + i % cols * (w + gap)) / 1600, y: (y0 + Math.floor(i / cols) * (h + gap)) / 1000, w: w / 1600, h: h / 1000 }; }
    hues(theme) { return [theme.accent, theme.night || theme.accent, theme.buildings.wall, theme.buildings.roof]; }
    // Icon above, name below, on as many lines as it needs. `grow` is how far the tile has opened.
    face(g, i, hue, x, y, tw, th, w, grow = 0) {
      const { projects } = this, font = (w, s) => `${w} ${s}px Archivo, "Arial Narrow", Arial, sans-serif`;
      g.save(); g.translate(x + tw / 2, y + th * .4); const z = Math.min(tw, th) / 100 * .46 * (1 + grow * .25); g.scale(z, z); g.fillStyle = '#fff'; (icons[projects[i].building] || icons.tower)(g, hue); g.restore();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const big = 1 + grow * 2.1; let size = 44; const lines = [''];
      g.font = font(700, size); for (const word of projects[i].name.split(' ')) { const now = lines[lines.length - 1], next = now ? now + ' ' + word : word; if (now && g.measureText(next).width > w - 36) lines.push(word); else lines[lines.length - 1] = next; }
      while (size > 24 && lines.some(l => g.measureText(l).width > w - 28)) g.font = font(700, size -= 2);
      g.font = font(700 + Math.round(grow) * 100, size * big);
      lines.forEach((l, j) => g.fillText(l, x + tw / 2, y + th * (lines.length > 1 ? .78 : .85) + j * size * big * 1.02));
    }
    // A picture of one tile by itself, with a bright rim, for when it has left the screen
    card(i, theme) {
      const { w, h } = this.grid(), c = document.createElement('canvas'), g = c.getContext('2d'), hues = this.hues(theme), hue = hues[i % hues.length]; c.width = Math.round(w); c.height = Math.round(h);
      g.fillStyle = hue; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 44); g.fill(); const shine = g.createLinearGradient(0, 0, w * .8, h); shine.addColorStop(0, 'rgba(255,255,255,.34)'); shine.addColorStop(.45, 'rgba(255,255,255,.04)'); shine.addColorStop(1, 'rgba(255,255,255,.14)'); g.fillStyle = shine; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; g.beginPath(); g.roundRect(3, 3, c.width - 6, c.height - 6, 41); g.stroke(); this.face(g, i, hue, 0, 0, w, h, w); return c;
    }
    // `wake` from 0, switched off, to 1, all tiles there. `open` from 0 to 1 opens the first one until it is the whole screen. `this.dive` says which of the others have left.
    draw(theme, wake, open) {
      const left = this.projects.map((_, i) => i > 0 && (this.dive || 0) > Burst.leave(i) + .004), count = left.filter(Boolean).length;
      const key = [theme.field, wake.toFixed(3), open.toFixed(3), count].join(); if (key === this.last) return;
      if (count === this.count && (open > 0 && open < 1 || wake > 0 && wake < 1) && (this.rest = !this.rest)) return; // every other picture is enough while it all flies past
      this.last = key; this.count = count;
      const { c, projects } = this, g = pen(c), W = 1600, H = 1000, font = (w, s) => `${w} ${s}px Archivo, "Arial Narrow", Arial, sans-serif`;
      g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); g.globalAlpha = 1; g.fillStyle = theme.paper; g.fillRect(0, 0, W, H);
      const haze = g.createRadialGradient(W * .8, H * 1.05, 0, W * .8, H * 1.05, W * .75); haze.addColorStop(0, theme.accent); haze.addColorStop(1, 'transparent');
      g.globalAlpha = .34; g.fillStyle = haze; g.fillRect(0, 0, W, H);

      const text = span(wake, .3, .5), gone = 1 - span(open, .4, .8), { cols, gap, x0, y0, w, h } = this.grid();
      g.textBaseline = 'alphabetic'; g.fillStyle = theme.ink; g.globalAlpha = text * gone;
      g.font = font(800, 104); g.textAlign = 'left'; g.fillText(this.title, 84 - (1 - ease(text)) * 60, 168);
      g.font = font(600, 40); g.textAlign = 'right'; g.fillText(this.name, W - 84, 160);

      const paints = this.hues(theme);
      const tile = i => {
        const k = pop(span(wake, .36 + i * .055, .6 + i * .055)); if (k <= .01) return;
        const first = i === 0, grow = first ? this.first(open).k : 0, dip = first ? Math.sin(Math.PI * span(open, 0, .16)) * .09 : 0, col = i % cols, row = Math.floor(i / cols);
        const s = k * (1 - dip), bx = x0 + col * (w + gap), by = y0 + row * (h + gap);
        const x = lerp(bx + w * (1 - s) / 2, -4, grow), y = lerp(by + h * (1 - s) / 2, -4, grow), tw = lerp(w * s, W + 8, grow), th = lerp(h * s, H + 8, grow);
        const hue = paints[i % paints.length]; g.globalAlpha = first ? 1 : gone; g.fillStyle = hue;
        if (left[i]) { g.strokeStyle = theme.hot; g.lineWidth = 4; g.globalAlpha = gone * .4; g.beginPath(); g.roundRect(x + 4, y + 4, tw - 8, th - 8, 42); g.stroke(); return; } // its empty place
        g.beginPath(); g.roundRect(x, y, tw, th, lerp(44, 0, grow)); g.fill();
        if (grow > 0) { g.globalAlpha = ease(span(open, .5, .9)); g.fillStyle = theme.paper; g.fill(); }
        const show = first ? 1 - span(open, .4, .7) : gone; if (show <= 0) return;
        // Icon above, name below, on as many lines as it needs
        g.globalAlpha = show * clamp(k); this.face(g, i, hue, x, y, tw, th, w, grow);
      };
      for (let i = projects.length - 1; i >= 0; i--) tile(i); // the first one last, because it covers the others
      // The tap that opens it: a ring from the middle of the first tile, across the whole screen
      for (const late of [0, .09]) { const k = span(open, .01 + late, .34 + late); if (k > 0 && k < 1) { g.strokeStyle = '#fff'; g.globalAlpha = (1 - k) ** 1.5 * .9; g.lineWidth = 26 * (1 - k) + 3; g.beginPath(); g.arc(x0 + w / 2, y0 + h / 2, 30 + 1250 * ease(k), 0, 7); g.stroke(); } }
      const tap = span(open, 0, .16); if (tap > 0 && tap < 1) { g.fillStyle = '#fff'; g.globalAlpha = Math.sin(Math.PI * tap) * .55; g.beginPath(); g.arc(x0 + w / 2, y0 + h / 2, 34 + 40 * tap, 0, 7); g.fill(); }
      // Switched off it is black; light spreads from the middle as it wakes.
      const lit = span(wake, 0, .3); if (lit < 1) { g.globalAlpha = 1 - ease(lit); g.fillStyle = '#04050a'; g.fillRect(0, 0, W, H); g.globalAlpha = Math.sin(Math.PI * lit); g.fillStyle = theme.hot; g.fillRect(W / 2 - W / 2 * ease(lit), H / 2 - 3, W * ease(lit), 6); }
      g.globalAlpha = 1; this.map.needsUpdate = true;
    }
  }

  /* ---------- the instruments behind the wheel ---------- */

  class Dials {
    constructor() { this.c = document.createElement('canvas'); this.c.width = 1024 * size; this.c.height = 400 * size; this.map = new T.CanvasTexture(this.c); this.map.colorSpace = T.SRGBColorSpace; this.map.anisotropy = 8; this.last = ''; }
    draw(theme, wake) {
      const key = theme.accent + wake.toFixed(2); if (key === this.last) return; this.last = key;
      const g = pen(this.c), on = span(wake, 0, .25), sweep = wake < .62 ? ease(span(wake, .12, .42)) * (1 - ease(span(wake, .42, .62))) : 0;
      g.setTransform(size, 0, 0, size, 0, 0); g.globalAlpha = 1; g.fillStyle = '#05060b'; g.fillRect(0, 0, 1024, 400); g.globalAlpha = on;
      const dial = (x, y, r, n, rest, label, red) => {
        const A = Math.PI * .78, B = Math.PI * 2.22, at = k => A + (B - A) * k;
        g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
        for (let i = 0; i <= n * 4; i++) { const k = i / (n * 4), big = i % 4 === 0, a = at(k); g.strokeStyle = k > red ? '#ff4b3a' : '#f2f3ff'; g.lineWidth = big ? 6 : 2.5; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .93, y + Math.sin(a) * r * .93); g.lineTo(x + Math.cos(a) * r * (big ? .79 : .86), y + Math.sin(a) * r * (big ? .79 : .86)); g.stroke(); }
        g.fillStyle = '#f2f3ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${r * .2}px Archivo, Arial, sans-serif`;
        if (r > 100) for (let i = 0; i <= n; i++) { const a = at(i / n); g.fillText(i * (label === 'km/h' ? 40 : 1), x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62); }
        g.font = `600 ${r * .17}px Archivo, Arial, sans-serif`; g.fillText(label, x, y + r * .5);
        const a = at(Math.max(rest, sweep)); g.strokeStyle = theme.car || '#ff5a1f'; g.lineWidth = r * .045; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(a) * r * .12, y - Math.sin(a) * r * .12); g.lineTo(x + Math.cos(a) * r * .76, y + Math.sin(a) * r * .76); g.stroke();
        g.fillStyle = '#1a1c26'; g.beginPath(); g.arc(x, y, r * .1, 0, 7); g.fill();
      };
      dial(512, 205, 178, 8, .1, 'rpm', .8); dial(236, 222, 142, 8, 0, 'km/h', 2); dial(788, 222, 142, 6, .5, 'bar', 2);
      g.globalAlpha = 1; this.map.needsUpdate = true;
    }
  }

  /* ---------- the cabin ---------- */

  // Surfaces are worked out point by point: `at(u, v)` gives a place in the car for u and v from 0 to 1.
  function loft(nu, nv, at, uv = (u, v) => [u, v]) {
    const pos = [], tex = [], index = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...at(i / nu, j / nv)); tex.push(...uv(i / nu, j / nv)); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; index.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(tex), 2)); g.setIndex(index); g.computeVertexNormals(); return g;
  }
  // A smooth line through points, t from 0 to 1
  const bend = (p, t) => {
    const k = clamp(t) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(k)), f = k - i, at = j => p[Math.max(0, Math.min(p.length - 1, j))];
    return p[0].map((_, a) => { const w = at(i - 1)[a], x = at(i)[a], y = at(i + 1)[a], z = at(i + 2)[a]; return x + .5 * f * (y - w + f * (2 * w - 5 * x + 4 * y - z + f * (3 * (x - y) + z - w))); });
  };
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  // Tan leather in the coupe; black with yellow thread in the open car, which passes its `name` to `build`.
  const INK = '#1c1c23'; let TAN, THREAD, badge; const trim = open => { [TAN, THREAD] = open ? ['#24252e', '#ffc93c'] : ['#a5532c', '#e9c7a1']; badge = open || '911'; }; trim();
  const grain = (g, w, h, n, k = .05) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${i % 2 ? '255,230,210' : '0,0,0'},${k * Math.random()})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 1 + Math.random() * 2); } };
  const sewn = (g, points, colour = THREAD, wide = 3) => {
    const go = () => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = wide * 2.6; go(); g.strokeStyle = colour; g.lineWidth = wide; g.setLineDash([wide * 3, wide * 2]); go(); g.restore();
  };
  const fold = (g, x0, y, x1, r) => { for (const [d, c] of [[-r, 'rgba(255,220,190,.16)'], [0, 'rgba(0,0,0,.5)'], [r, 'rgba(255,220,190,.1)']]) { g.strokeStyle = c; g.lineWidth = r; g.beginPath(); g.moveTo(x0, y + d); g.lineTo(x1, y + d); g.stroke(); } };

  // The leather of a seat, laid flat: perforated in the middle, with folds across it, smooth bolsters, black edges and stitching.
  const leather = back => picture(512, 768, (g, w, h) => {
    g.fillStyle = TAN; g.fillRect(0, 0, w, h); grain(g, w, h, 5000);
    const L = w * .255, R = w * .745, y = t => h * (1 - t), neck = back ? .7 : 1.1;
    const sides = g.createLinearGradient(0, 0, w, 0); for (const [k, a] of [[0, .5], [.14, .05], [.25, .42], [.3, 0], [.7, 0], [.75, .42], [.86, .05], [1, .5]]) sides.addColorStop(k, `rgba(30,8,0,${a})`);
    g.fillStyle = sides; g.fillRect(0, back ? y(neck) : 0, w, h);
    g.fillStyle = 'rgba(30,10,4,.6)'; for (let j = 0; j < 96; j++) for (let i = 0; i < 34; i++) { const py = j * 8; if (back && py < y(neck - .05)) continue; g.beginPath(); g.arc(L + 10 + (i + (j % 2) / 2) * (R - L - 20) / 34, py, 1.25, 0, 7); g.fill(); }
    for (const t of back ? [.1, .17, .24, .31, .38, .45] : [.36, .45, .54, .63, .72]) fold(g, L, y(t), R, 5);
    if (back) { // the headrest is one piece with the rest, black, with the number pressed into it
      const k = g.createLinearGradient(0, 0, 0, y(neck)); k.addColorStop(0, '#26262f'); k.addColorStop(1, INK); g.fillStyle = k; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, y(.6)); g.quadraticCurveTo(w * .5, y(.84), 0, y(.6)); g.fill();
      const arc = []; for (let i = 0; i <= 30; i++) { const q = i / 30; arc.push([w * q, (1 - q) * (1 - q) * y(.6) + 2 * q * (1 - q) * y(.84) + q * q * y(.6) + 9]); } sewn(g, arc);
      g.font = '800 34px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(badge, w / 2, y(.885)); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillText(badge, w / 2, y(.885) + 2);
    }
    for (const x of [L, R]) sewn(g, [[x, back ? y(neck - .02) : 0], [x, h]]);
    g.fillStyle = INK; g.fillRect(0, 0, w * .06, h); g.fillRect(w * .94, 0, w * .06, h); for (const x of [w * .075, w * .925]) sewn(g, [[x, back ? y(.6) : 0], [x, h]], THREAD, 2.4);
  });
  /* The open car's bucket seats: quilted in the middle, a band of colour down each side of it, smooth bolsters with a seam across,
     and a headrest with the car's name sewn on. With `height` it gives how far each part stands out instead, so that light catches the folds. */
  const bucket = (back, height, size = height ? .5 : 1) => picture(768 * size, 1152 * size, g => {
    const w = 768, h = 1152; g.scale(size, size);
    const L = w * .27, R = w * .73, y = t => h * (1 - t), neck = back ? .7 : 1.1, top = back ? y(neck) : 0, grey = v => `rgb(${v},${v},${v})`;
    g.fillStyle = height ? grey(150) : '#31333f'; g.fillRect(0, 0, w, h); if (!height) grain(g, w, h, 3000, .08);
    // The quilt: diamonds, each a small cushion with thread round it
    g.save(); g.beginPath(); g.rect(L, top, R - L, h - top); g.clip(); g.fillStyle = height ? grey(60) : '#1b1c25'; g.fillRect(L, top, R - L, h);
    const a = (R - L) / 5, b = a * 1.25;
    for (let j = -1; j * b / 2 < h + b; j++) for (let i = -1; i < 7; i++) {
      const cx = L + (i + (j % 2 ? .5 : 0)) * a, cy = j * b / 2, k = g.createRadialGradient(cx, cy, 0, cx, cy, b * .5), shape = s => { g.beginPath(); g.moveTo(cx, cy - b / 2 * s); g.lineTo(cx + a / 2 * s, cy); g.lineTo(cx, cy + b / 2 * s); g.lineTo(cx - a / 2 * s, cy); g.closePath(); };
      if (height) { k.addColorStop(0, grey(215)); k.addColorStop(.55, grey(170)); k.addColorStop(1, grey(60)); } else { k.addColorStop(0, '#353746'); k.addColorStop(.6, '#262833'); k.addColorStop(1, '#14151c'); }
      g.fillStyle = k; shape(1); g.fill(); if (!height) { g.strokeStyle = THREAD; g.globalAlpha = .75; g.lineWidth = 2; g.setLineDash([7, 5]); shape(.93); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    }
    g.restore();
    const line = (points, wide, colour) => { g.strokeStyle = colour; g.lineWidth = wide; g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, q], i) => i ? g.lineTo(x, q) : g.moveTo(x, q)); g.stroke(); };
    // Bolsters: a seam across each, and shade where they fold into the middle
    for (const s of [-1, 1]) {
      const x = s < 0 ? L : R, out = x + s * w * .27;
      if (!height) { const k = g.createLinearGradient(x, 0, out, 0); k.addColorStop(0, 'rgba(0,0,0,.6)'); k.addColorStop(.22, 'rgba(0,0,0,0)'); k.addColorStop(.6, 'rgba(255,255,255,.05)'); k.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = k; g.fillRect(Math.min(x, out), top, Math.abs(out - x), h); }
      for (const t of back ? [.3, .52] : [.5]) { const seam = [[x + s * 26, y(t)], [x + s * w * .14, y(t + .025)], [out, y(t + .02)]]; line(seam, 7, height ? grey(40) : 'rgba(0,0,0,.6)'); if (!height) for (const d of [-9, 9]) sewn(g, seam.map(([q, r]) => [q, r + d]), THREAD, 1.8); }
      // The band of colour beside the quilt
      const band = [[x + s * 11, top], [x + s * 11, h]]; line(band, 30, height ? grey(40) : '#0c0c11'); line(band, 22, height ? grey(225) : '#f0b41c'); if (!height) { line(band.map(([q, r]) => [q - s * 7, r]), 3, 'rgba(255,255,255,.22)'); line(band.map(([q, r]) => [q + s * 8, r]), 4, 'rgba(90,40,0,.35)'); sewn(g, band.map(([q, r]) => [q + s * 25, r]), THREAD, 2.2); }
    }
    if (back) {
      // The headrest, between the two openings for the belts
      const k = g.createLinearGradient(0, 0, 0, y(neck)); k.addColorStop(0, '#2a2c38'); k.addColorStop(1, '#1c1d26'); g.fillStyle = height ? grey(165) : k; g.fillRect(0, 0, w, y(neck)); const edge = [[0, y(neck)], [w, y(neck)]]; line(edge, 9, height ? grey(30) : 'rgba(0,0,0,.7)'); if (!height) sewn(g, [[0, y(neck) - 12], [w, y(neck) - 12]], THREAD, 2.4);
      if (!height) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 74px Archivo, Arial, sans-serif'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(badge, w / 2, y(.868) + 3); g.fillStyle = '#f0b41c'; g.fillText(badge, w / 2, y(.868)); g.font = '700 24px Archivo, Arial, sans-serif'; g.fillText('S P Y D E R', w / 2, y(.822)); }
    }
  });
  const carbon = () => {
    const t = picture(64, 64, g => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const over = (x + y) % 4 < 2, k = over ? g.createLinearGradient(x * 16, 0, x * 16 + 16, 0) : g.createLinearGradient(0, y * 16, 0, y * 16 + 16); k.addColorStop(0, '#101014'); k.addColorStop(.5, over ? '#4a4b55' : '#26272e'); k.addColorStop(1, '#101014'); g.fillStyle = k; g.fillRect(x * 16, y * 16, 16, 16); } });
    t.wrapS = t.wrapT = 1000; /* RepeatWrapping */ t.repeat.set(22, 22); return t;
  };
  const quilt = () => {
    const t = picture(128, 128, (g, w, h) => { g.fillStyle = TAN; g.fillRect(0, 0, w, h); grain(g, w, h, 500); const k = g.createLinearGradient(0, 0, w, 0); for (const [a, c] of [[0, 'rgba(0,0,0,.55)'], [.07, 'rgba(20,5,0,.3)'], [.3, 'rgba(255,215,180,.2)'], [.7, 'rgba(0,0,0,.02)'], [.93, 'rgba(20,5,0,.32)'], [1, 'rgba(0,0,0,.55)']]) k.addColorStop(a, c); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = THREAD; for (let y = 4; y < h; y += 16) g.fillRect(10, y, 3, 9); });
    t.wrapS = t.wrapT = 1000; t.repeat.set(12, 12); t.rotation = .62; return t;
  };
  const mesh = () => picture(256, 256, g => { g.fillStyle = '#0b0b0f'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#6d6f7a'; for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i + (j % 2) / 2) * 10, j * 10, 2.7, 0, 7); g.fill(); } });

  // Glass over the console: switches with light behind them, round the gear selector
  const panel = () => picture(896, 256, (g, w, h) => {
    g.fillStyle = '#050508'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    const turned = (text, x, y, font, colour) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.font = font; g.fillStyle = colour; g.fillText(text, 0, 0); g.restore(); };
    const key = (text, x, y) => { g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 44, y - 34, 88, 68, 12); g.stroke(); turned(text, x, y, '700 19px Archivo, Arial, sans-serif', '#f4f2ff'); };
    [['AUTO', 300], ['A/C', 400], ['MAX', 500]].forEach(([l, x]) => key(l, x, 48)); [['SPORT', 300], ['EXH', 400], ['PSM', 500]].forEach(([l, x]) => key(l, x, 208));
    g.strokeStyle = '#8d90a0'; g.lineWidth = 5; g.beginPath(); g.roundRect(560, 64, 250, 128, 26); g.stroke(); ['D', 'N', 'R', 'P'].forEach((l, i) => turned(l, 600 + i * 34, 94, '800 24px Archivo, Arial, sans-serif', l === 'D' ? '#ff7a3c' : '#c9cbe0'));
    for (const y of [48, 208]) { g.strokeStyle = '#9a9cab'; g.lineWidth = 6; g.beginPath(); g.arc(850, y, 24, 0, 7); g.stroke(); }
  });
  // Switches on the spokes of the wheel
  const thumb = flip => picture(256, 128, (g, w, h) => {
    g.fillStyle = '#0a0a0e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; g.fillStyle = '#eceaff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 36px Archivo, Arial, sans-serif';
    for (const r of [[12, 12, 150, 48, 12], [12, 68, 150, 48, 12], [174, 12, 70, 104, 16]]) { g.beginPath(); g.roundRect(...r); g.stroke(); }
    (flip ? ['+', '−', '◇'] : ['◁', '▷', '☏']).forEach((l, i) => g.fillText(l, [87, 87, 209][i], [38, 94, 66][i]));
  });
  const clock = () => picture(256, 256, g => {
    g.fillStyle = '#07070b'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = '#f6f5ff'; for (let i = 0; i < 60; i++) { g.lineWidth = i % 5 ? 2.5 : 7; g.beginPath(); g.moveTo(0, -116); g.lineTo(0, i % 5 ? -104 : -92); g.stroke(); g.rotate(Math.PI / 30); }
    g.fillStyle = '#f6f5ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 30px Archivo, Arial, sans-serif'; for (const [l, x, y] of [['12', 0, -70], ['3', 72, 0], ['6', 0, 72], ['9', -72, 0]]) g.fillText(l, x, y);
    for (const [a, l, b, c] of [[-1.05, 56, 11, '#f6f5ff'], [.95, 88, 8, '#f6f5ff'], [2.6, 96, 4, '#ff5a2c']]) { g.save(); g.rotate(a); g.fillStyle = c; g.fillRect(-b / 2, -l, b, l + 14); g.restore(); }
    g.fillStyle = '#c9cbe0'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill();
  });
  // Words on a clear ground, lit from behind
  const words = (text, w, h, font, colour = '#fff') => picture(w, h, g => { g.font = font; const k = Math.min(1, w * .94 / g.measureText(text).width); g.translate(w / 2, h / 2); g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = colour; g.shadowBlur = h * .16; g.fillStyle = colour; g.fillText(text, 0, h * .04); });

  window.COCKPIT = {
    WIDE, HIGH, TILT, SPOT: [.489, .845, -.03], EYE: [-.27, 1.1, SIDE], slab,

    // The name in light on the road, upright for someone standing beside the car
    beam(name) {
      const map = picture(1024, 358, (g, w, h) => {
        const k = g.createRadialGradient(w / 2, h, 0, w / 2, h, w / 2); k.addColorStop(0, 'rgba(255,255,255,.36)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.setTransform(1, 0, 0, .35, 0, h * .65); g.fillStyle = k; g.fillRect(0, -w, w, w * 3); g.setTransform(1, 0, 0, 1, 0, 0);
        g.font = '800 150px Archivo, Arial, sans-serif'; const z = Math.min(1, 800 / g.measureText(name).width); g.translate(w / 2, h / 2); g.scale(z, z); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#fff'; g.shadowBlur = 26; g.fillStyle = '#fff'; g.fillText(name, 0, 8);
      });
      const m = new T.Mesh(new T.PlaneGeometry(1.2, .42).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uMap: { value: map }, uOn: { value: 0 } },
        vertexShader: 'varying vec2 vP; void main(){ vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform sampler2D uMap; uniform float uOn; varying vec2 vP; void main(){ gl_FragColor = vec4(1., .97, .92, texture2D(uMap, vP).a * uOn); }' }));
      m.renderOrder = 3; return m;
    },

    /* `make` gives a material that is cut like the rest of the car. Returns the group with everything that stays put;
       the parts for the driver's door go into `door`. The layout follows the cabin of a 911 Turbo S. */
    build(...all) { const steps = this.raise(...all); let s; do s = steps.next(); while (!s.done); return s.value; },
    // The same in steps, with a pause at each `yield`, for when the page is in use
    *raise(make, mats, door, crest, open) {
      trim(open);
      const room = new T.Group(), name = PORTFOLIO.name;
      // Pieces that share a material and never move apart become one mesh. A bin is the group they are collected for.
      const bins = new Map(), add = (g, m, into = room) => { if (!bins.has(into)) bins.set(into, new Map()); const b = bins.get(into); if (!b.has(m)) b.set(m, []); b.get(m).push(g); };
      const pack = () => {
        for (const [into, b] of bins) for (const [m, list] of b) {
          const flat = list.map(g => g.index ? g.toNonIndexed() : g), g = new T.BufferGeometry();
          for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const all = new Float32Array(flat.reduce((s, f) => s + f.attributes.position.count * n, 0)); let i = 0; for (const f of flat) { all.set(f.attributes[k].array, i); i += f.attributes.position.count * n; } g.setAttribute(k, new T.BufferAttribute(all, n)); }
          into.add(new T.Mesh(g, m));
        }
      };
      const two = { side: T.DoubleSide };
      const hide = make({ color: TAN, roughness: .52, envMapIntensity: .6, ...two }), soft = make({ color: 0x1d1e26, roughness: .68, envMapIntensity: .65, ...two }), carpet = make({ color: 0x17171e, roughness: 1, envMapIntensity: .12, ...two }), satin = make({ color: 0x5a5c68, roughness: .45, metalness: .55, envMapIntensity: .9, ...two });
      const stitch = make({ color: THREAD, roughness: .7 }), weave = make({ map: carbon(), roughness: .25, clearcoat: 1, clearcoatRoughness: .05, ...two }), pleat = make({ map: quilt(), roughness: .5, envMapIntensity: .6, ...two }), grille = make({ map: mesh(), roughness: .5, metalness: .4, ...two });
      const bolt = make({ map: leather(true), roughness: .5, envMapIntensity: .6, ...two }), cushion = make({ map: leather(false), roughness: .5, envMapIntensity: .6, ...two }), belt = make({ color: 0x30313c, roughness: .8, ...two }), mark = make({ color: 0xd8481c, roughness: .5, ...two }), looking = make({ color: 0x8c92ad, metalness: 1, roughness: .07, envMapIntensity: 1.1 });
      if (open) for (const [m, back] of [[bolt, true], [cushion, false]]) { m.map.dispose(); m.map = bucket(back); m.bumpMap = bucket(back, true); m.bumpMap.colorSpace = ''; m.bumpScale = 6; m.roughness = .58; }
      const strap = open && make({ color: 0xe6ac1e, roughness: .75, envMapIntensity: .4, ...two });
      const lit = (map, more) => new T.MeshBasicMaterial({ map, fog: false, ...more }), clear = { transparent: true, depthWrite: false };
      const tube = (points, r, m, into, n = 40, closed = false) => add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed), n, r, 8, closed), m, into);
      const flush = (w, h, at) => new T.PlaneGeometry(w, h).rotateY(-Math.PI / 2).translate(...at); // a picture facing the seats

      /* Light that runs round the cabin. uSweep carries it from the driver's door, forwards and across the dashboard to the far side,
         with a bright front; afterwards it breathes. `line` is the tube itself and `wash` what it throws on the surfaces below it. */
      const U = { uColor: { value: new T.Color('#8f88ff') }, uSweep: { value: 0 }, uTime: { value: 0 }, uBright: { value: 1 } };
      const light = (frag, more) => new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; varying vec2 vQ; void main(){ vP = position; vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec3 vP; varying vec2 vQ; uniform vec3 uColor; uniform float uSweep, uTime, uBright;
          void main(){ float d = vP.z > .68 ? .65 - vP.x : 1.4 + (.7 - vP.z) + (vP.z < -.68 ? .65 - vP.x : 0.), head = uSweep * 5.2 - d; vec2 r = vec2(smoothstep(0., .5, head), exp(-pow((head - .12) * 4., 2.)) * step(uSweep, .999)); ${frag} }`, ...more });
      const line = light('gl_FragColor = vec4(mix(uColor * .16, mix(uColor, vec3(1.), .3) * (.94 + .06 * sin(uTime * 1.4 + vP.x * 3.)), r.x) + r.y * 1.2, 1.);');
      const wash = light('float a = pow(vQ.y, 1.8) * smoothstep(0., .12, vQ.x) * smoothstep(1., .88, vQ.x); gl_FragColor = vec4(uColor, a * (r.x * .42 + r.y * .8) * uBright);', { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });

      // Floor, mats, bulkheads, pedals and the small seats at the back
      add(new T.BoxGeometry(1.5, .02, 1.5).translate(0, .235, 0), carpet); add(new T.BoxGeometry(.04, .62, 1.4).translate(.8, .52, 0), carpet); add(new T.BoxGeometry(.05, .62, 1.42).translate(-.82, .56, 0), soft); add(new T.BoxGeometry(.7, .03, 1.24).translate(-1.12, .875, 0), soft);
      for (const z of [-SIDE, SIDE]) { add(slab(.62, .42, .02, .05, .006).rotateX(-Math.PI / 2).translate(.4, .252, z), carpet); tube([[.1, .263, z - .2], [.7, .263, z - .2], [.7, .263, z + .2], [.1, .263, z + .2]], .004, hide, room, 60, true); add(slab(.09, .34, .44, .05, .03).rotateZ(.2).translate(-.755, .62, z), hide); }
      for (const [z, w, h] of [[.28, .05, .1], [.375, .08, .07], [.475, .045, .15]]) { add(slab(w, h, .012, .012, .004).rotateY(-Math.PI / 2).rotateZ(-.55).translate(.69, .37, z), mats.alloy); for (let i = -1; i <= 1; i++) add(new T.BoxGeometry(.006, .006, w * .8).translate(.681 - i * h * .16, .37 + i * h * .25, z), mats.rubber); }

      yield;
      // Sports seats, each in one piece from the hips to the headrest
      const wide = open ? [[.205], [.238], [.246], [.242], [.246], [.254], [.232], [.158], [.122]] : [[.195], [.228], [.24], [.243], [.238], [.215], [.165], [.128], [.112]], deep = open ? 1.35 : 1, rest = open ? -.395 : -.43, lean = t => open ? .12 + .06 * t : .2 + .1 * t, /* the open car's stand more upright, clear of the cover behind them */ seats = {}, across = u => Math.sin((u - .5) * Math.PI);
      for (const z of [-SIDE, SIDE]) {
        yield;
        const seat = seats[z] = new T.Group(); room.add(seat);
        const cap = k => Math.sqrt(Math.max(0, 1 - Math.pow(clamp(k), 2)));
        const back = (s, t, front) => { // s from -1 to 1 across, t up
          const e = cap(1 - t / .05) * cap((t - .93) / .07), w = bend(wide, t)[0] * (.82 + .18 * e), k = Math.abs(s), round = Math.sqrt(Math.max(0, 1 - Math.pow(k, 7))), wings = 1 - smooth(.5, .8, t);
          const x = front ? (.05 + .012 * Math.sin(t * 5) + .085 * deep * wings * smooth(.46, .78, k) + (open ? .06 * smooth(.5, .62, t) * (1 - smooth(.7, .8, t)) * smooth(.45, .8, k) + .03 * smooth(.76, .84, t) : 0) + .012 * (1 - wings)) * round * e : -.055 * Math.sqrt(Math.max(0, 1 - Math.pow(k, 4))) * e, y = t * .82, a = lean(t), c = Math.cos(a), n = Math.sin(a);
          return [rest + x * c - y * n, .42 + y * c + x * n, z + s * w];
        };
        const base = (s, t, top) => { // t from the back to the knees
          const e = cap((t - .86) / .14), w = .243 - .015 * t, k = Math.abs(s), round = Math.sqrt(Math.max(0, 1 - Math.pow(k, 7)));
          const y = top ? (.075 + .02 * Math.sin(t * 3) + .075 * deep * (1 - .55 * smooth(.6, 1, t)) * smooth(.46, .78, k)) * round * (.25 + .75 * e) : -.1 * Math.sqrt(Math.max(0, 1 - Math.pow(k, 6))) * (.5 + .5 * e);
          return [-.47 + .55 * t, .375 + .045 * t + y, z + s * w];
        };
        for (const [f, m] of [[back, bolt], [base, cushion]]) {
          add(loft(44, 56, (u, v) => f(across(u), v, true), (u, v) => [.5 + across(u) / 2, v]), m, seat); add(loft(18, 40, (u, v) => f(across(u), v, false), (u, v) => [u * .5, v]), open ? weave : soft, seat);
          for (const s of [-1, 1]) tube(Array.from({ length: 22 }, (_, i) => f(s, .02 + i / 21 * .95, true)), .0042, stitch, seat, 70);
        }
        add(slab(.5, .07, .4, .03, .015).translate(-.2, .3, z), mats.gloss, seat);
        if (open) {
          // A racing harness: over the shoulders through the openings under the headrest, and up from the hips to one buckle
          const on = (s, t, lift) => { const p = back(s, t, true), q = lean(t); return [p[0] + lift * Math.cos(q), p[1] + lift * Math.sin(q), p[2]]; }, seatTop = (s, t, lift) => { const p = base(s, t, true); return [p[0], p[1] + lift, p[2]]; };
          const ribbon = (path, w, way) => { add(loft(2, 60, (u, v) => { const p = bend(path, v), d = u - .5; return [p[0] + way[0] * d * w, p[1] + way[1] * d * w, p[2] + way[2] * d * w]; }), strap, seat); };
          const buckle = seatTop(0, .38, .022);
          for (const s of [-1, 1]) {
            ribbon([on(s * .47, .715, -.02), on(s * .46, .69, .012), on(s * .42, .6, .012), on(s * .36, .48, .016), on(s * .28, .34, .02), on(s * .19, .21, .03), on(s * .1, .12, .045), [buckle[0], buckle[1], z + s * .012]], .044, [0, 0, 1]);
            ribbon([seatTop(s * .5, .12, -.02), seatTop(s * .46, .18, .006), seatTop(s * .36, .25, .012), seatTop(s * .2, .33, .016), [buckle[0], buckle[1], z + s * .02]], .042, [1, .1, 0]);
            // The opening, with its frame, and the adjuster halfway down
            const hole = on(s * .47, .715, .004); add(slab(.012, .034, .082, .014, .004).rotateZ(.16).translate(...hole), mats.gloss, seat); add(new T.TorusGeometry(.5, .06, 10, 40).rotateY(Math.PI / 2).scale(.07, .042, .09).rotateZ(.16).translate(hole[0] + .006, hole[1], hole[2]), mats.alloy, seat);
            add(slab(.008, .034, .054, .006, .003).rotateZ(.15).translate(...on(s * .36, .48, .022)), mats.alloy, seat);
          }
          add(new T.CylinderGeometry(.034, .036, .016, 36).rotateZ(-.1).translate(buckle[0], buckle[1] + .006, z), mats.gloss, seat); add(new T.CylinderGeometry(.024, .024, .02, 6).rotateZ(-.1).translate(buckle[0], buckle[1] + .008, z), mark, seat);
        }
        // Belt and buckle
        if (open) continue;
        const o = Math.sign(z), run = [[-.52, 1.1, z + o * .235], [-.5, .9, z + o * .262], [-.47, .66, z + o * .275], [-.42, .4, z + o * .27]];
        add(loft(1, 24, (u, v) => { const p = bend(run, v); return [p[0] + (u - .5) * .046, p[1] + (u - .5) * .01, p[2] + .003 * Math.sin(v * 9)]; }), belt); add(slab(.05, .075, .012, .01, .003).translate(-.47, .7, z + o * .282), mats.alloy);
        add(slab(.03, .09, .03, .008, .005).rotateZ(.3).translate(-.36, .5, z - o * .262), mats.gloss, seat); add(new T.BoxGeometry(.022, .006, .022).rotateZ(.3).translate(-.374, .545, z - o * .262), mark, seat);
      }

      yield;
      /* Dashboard. One pad runs from door to door and rises into a hood over the dials and the screen (`hood` is 1 there).
         Below it: the dark panel with the screens, a satin panel for the passenger, carbon, a line of light and the leather lower half. */
      const hood = z => smooth(-.33, -.21, z) * (1 - smooth(.53, .63, z)), Z = v => -.7 + v * 1.4;
      const pad = z => { const p = hood(z), h = .1 * p, i = .02 * smooth(.45, .7, Math.abs(z)); return [[.98, .852], [.87, .884 + .3 * h], [.74, .903 + .75 * h], [.64 - .03 * p, .909 + h], [.575 - .07 * p + i, .902 + h], [.553 - .075 * p + i, .886 + h], [.566 - .055 * p + i, .868 + h], [.62, .862 + h * .9]]; };
      const top = (x, z) => { const p = pad(z); for (let i = 0; i < 60; i++) { const a = bend(p, i / 100); if (a[0] <= x) return a[1]; } return .9; };
      add(loft(96, 34, (u, v) => { const z = Z(u), p = bend(pad(z), v); return [p[0], p[1], z]; }), soft);
      for (const t of [.49, .535]) tube(Array.from({ length: 60 }, (_, i) => { const z = -.68 + i / 59 * 1.36, p = bend(pad(z), t); return [p[0], p[1] + .0012, z]; }), .0016, stitch, room, 140);
      add(loft(60, 4, (u, v) => { const z = Z(u), p = hood(z); return [lerp(.612, .556, v) - .015 * p, lerp(.872 + .1 * p, .7, v), z]; }), soft);
      add(loft(20, 4, (u, v) => [lerp(.585, .549, v), lerp(.872, .738, v), lerp(-.69, -.275, u)]), satin);
      add(new T.BoxGeometry(.018, .032, 1.38).translate(.547, .72, 0), mats.gloss); add(loft(1, 1, (u, v) => [.5365, lerp(.704, .736, v), lerp(-.69, .69, u)], (u, v) => [u * 1.96, v * .0455]), weave);
      add(new T.BoxGeometry(.008, .004, 1.38).translate(.536, .7395, 0), mats.alloy); add(new T.BoxGeometry(.008, .0055, 1.38).translate(.535, .6995, 0), line);
      const low = [[.57, .7], [.535, .69], [.522, .65], [.535, .6], [.585, .55], [.7, .51]]; add(loft(40, 22, (u, v) => { const p = bend(low, v); return [p[0] - .012 * Math.sin(Math.PI * u), p[1], Z(u)]; }), hide);
      for (const y of [.678, .6]) { const x = y > .65 ? .525 : .531; tube([[x, y, -.68], [x - .0085, y, -.34], [x - .012, y, 0], [x - .0085, y, .34], [x, y, .68]], .0015, stitch, room, 60); }
      add(loft(30, 1, (u, v) => [.506 + .02 * Math.abs(u - .5), lerp(.6, .692, v), lerp(-.68, .68, u)]), wash);
      add(slab(.006, .066, .334, .003, .002).translate(.5145, .635, -.43), hide); add(slab(.012, .014, .09, .005, .003).translate(.505, .655, -.43), mats.alloy);
      yield;
      // Metal switches and vents
      add(slab(.02, .026, .2, .006, .004).translate(.508, .678, -.03), mats.gloss); for (let i = 0; i < 5; i++) add(slab(.03, .011, .026, .004, .003).rotateZ(.25).translate(.496, .678, -.1 + i * .035), mats.alloy);
      const vent = (y, z, w, h, n, x) => { add(slab(.026, h, w, .012, .005).translate(x, y, z), mats.gloss); for (let i = 0; i < n; i++) add(slab(.022, .004, w - .02, .002, .001).rotateZ(.2).translate(x - .011, y + (i - (n - 1) / 2) * h / (n + .6), z), mats.alloy); add(slab(.026, h * .34, .008, .003, .002).translate(x - .014, y, z), mats.alloy); };
      vent(.632, -.085, .1, .05, 4, .508); vent(.632, .025, .1, .05, 4, .508); vent(.805, .64, .085, .07, 5, .566); vent(.805, -.635, .085, .07, 5, .556);
      add(flush(.2, .04, [.5475, .772, -.43]), lit(words(name, 640, 128, 'italic 600 76px Archivo, Arial, sans-serif', '#f1efff'), clear));
      // The clock on top, between two speakers
      const cx = .635, cy = top(cx, -.03) + .03, pod = g => g.rotateZ(-.3).translate(cx, cy, -.03);
      add(pod(new T.CylinderGeometry(.036, .043, .05, 40).rotateZ(Math.PI / 2)), soft); add(pod(new T.TorusGeometry(.0345, .0035, 12, 48).rotateY(Math.PI / 2).translate(-.026, 0, 0)), mats.alloy); add(pod(new T.CircleGeometry(.033, 40).rotateY(-Math.PI / 2).translate(-.0262, 0, 0)), lit(clock()));
      for (const s of [-1, 1]) add(loft(6, 6, (u, v) => { const x = lerp(.58, .7, v), z = -.03 + s * lerp(.05, .155, u); return [x, top(x, z) + .0025, z]; }), grille);

      // Console: leather sides, a carbon frame round a glass panel, gear selector, cup holder and armrest
      const SLOPE = .16, deck = (x, up = 0) => .505 + Math.max(0, x - .02) * Math.tan(SLOPE) + up, side = new T.Shape(); side.moveTo(.6, .25); side.lineTo(.6, .598); side.lineTo(.02, .503); side.lineTo(-.4, .5); side.lineTo(-.42, .25); side.closePath();
      add(new T.ExtrudeGeometry(side, { depth: .17, bevelEnabled: true, bevelSize: .012, bevelThickness: .014, bevelSegments: 4 }).translate(0, -.012, -.085), hide);
      for (const s of [-1, 1]) {
        tube([[.5, deck(.5, -.012), s * .1], [.25, deck(.25, -.012), s * .1], [.02, .492, s * .1], [-.36, .488, s * .1]], .0015, stitch); add(slab(.5, .012, .006, .003, .002).rotateZ(SLOPE).translate(.27, deck(.27, .01), s * .083), mats.alloy);
        add(loft(20, 1, (u, v) => { const x = lerp(-.36, .5, u); return [x, lerp(.28, deck(x, -.02), v), s * .1025]; }), wash);
      }
      const bed = new T.PlaneGeometry(.5, .16); for (let i = 0, q = bed.attributes.uv; i < q.count; i++) q.setXY(i, q.getX(i) * .72, q.getY(i) * .23);
      add(bed.rotateX(-Math.PI / 2).rotateZ(SLOPE).translate(.27, deck(.27, .006), 0), weave);
      add(new T.PlaneGeometry(.42, .12).rotateX(-Math.PI / 2).rotateZ(SLOPE).translate(.295, deck(.295, .0085), 0), lit(panel()));
      add(slab(.03, .058, .03, .01, .006).rotateZ(SLOPE + .25).translate(.418, deck(.418, .035), .008), mats.alloy); add(slab(.034, .034, .036, .01, .008).rotateZ(SLOPE + .25).translate(.412, deck(.412, .066), .008), soft);
      add(new T.CylinderGeometry(.042, .038, .03, 40, 1, true).rotateZ(SLOPE).translate(.075, deck(.075, .018), 0), mats.gloss); add(new T.TorusGeometry(.042, .004, 10, 48).rotateX(Math.PI / 2).rotateZ(SLOPE).translate(.073, deck(.075, .033), 0), mats.alloy); add(new T.CircleGeometry(.04, 32).rotateX(-Math.PI / 2).rotateZ(SLOPE).translate(.075, deck(.075, .0125), 0), mats.dark);
      add(slab(.32, .07, .18, .03, .02).translate(-.21, .535, 0), hide); for (const s of [-1, 1]) tube([[-.35, .5695, s * .07], [-.2, .5705, s * .07], [-.07, .5695, s * .07]], .0015, stitch);

      // Steering wheel: a flat-bottomed leather rim with thicker grips, switches on the spokes and the crest
      const wheel = new T.Group(), column = new T.Group(); column.position.set(.27, .835, SIDE); column.rotation.order = 'YXZ'; column.rotation.set(-.38, -Math.PI / 2, 0); room.add(column); column.add(wheel);
      const rim = (a, r = .176, z = 0) => { const y = Math.sin(a) * r, floor = -.864 * r; return [Math.cos(a) * r, y < floor ? floor + (y - floor) * .25 : y, z]; }, arc = (a, b, n, r, z) => Array.from({ length: n + 1 }, (_, i) => rim(a + (b - a) * i / n, r, z)), whole = Math.PI * 2 * 71 / 72;
      tube(arc(0, whole, 71), .0165, soft, wheel, 160, true); for (const a of [.28, Math.PI - .28]) tube(arc(a - .42, a + .42, 14), .0182, soft, wheel, 40); tube(arc(Math.PI / 2 - .07, Math.PI / 2 + .07, 4), .0172, hide, wheel, 12);
      tube(arc(0, whole, 71, .1605, .008), .0012, stitch, wheel, 160, true);
      for (const s of [-1, 1]) {
        add(slab(.112, .05, .014, .014, .004).translate(s * .105, .002, -.006), mats.alloy, wheel); add(slab(.1, .042, .018, .012, .005).translate(s * .104, .002, -.001), mats.gloss, wheel); add(new T.PlaneGeometry(.082, .036).translate(s * .106, .002, .0085), lit(thumb(s > 0)), wheel);
        add(slab(.12, .022, .012, .006, .004).translate(.1, 0, -.005).rotateZ(-Math.PI / 2 + s * .2), mats.alloy, wheel); add(slab(.05, .075, .005, .012, .002).rotateZ(s * -.15).translate(s * .128, .038, -.036), mats.alloy, wheel);
        add(new T.CylinderGeometry(.007, .009, .13, 14).rotateZ(Math.PI / 2 + s * .15).translate(s * .1, .03, -.065), mats.gloss, column);
      }
      add(new T.SphereGeometry(1, 40, 24).scale(.06, .056, .024), soft, wheel); add(new T.TorusGeometry(.058, .0018, 10, 60).scale(1, .94, 1).translate(0, 0, .004), mats.alloy, wheel); add(new T.TorusGeometry(.0215, .0016, 10, 40).translate(0, .002, .0245), mats.alloy, wheel); add(new T.CircleGeometry(.0215, 36).translate(0, .002, .0248), crest, wheel);
      add(new T.CylinderGeometry(.0125, .0135, .016, 28).rotateX(Math.PI / 2).translate(.052, -.05, .006), mats.alloy, wheel); add(new T.CircleGeometry(.0085, 24).translate(.052, -.05, .0143), mark, wheel);
      add(new T.CylinderGeometry(.036, .05, .26, 24).rotateX(Math.PI / 2).translate(0, -.006, -.15), mats.gloss, column);

      // The two screens
      const glass = (w, h, map, at, tilt, r) => { const g = new T.Group(); g.position.set(...at); g.rotation.order = 'YXZ'; g.rotation.y = -Math.PI / 2; g.rotation.x = -tilt; room.add(g); add(slab(w + .014, h + .014, .014, r, .004).translate(0, 0, -.009), mats.gloss, g); add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, fog: false }), g); return g; };
      const screen = new Screen(PORTFOLIO.projects, PORTFOLIO.projectsTitle, name), dials = new Dials();
      screen.place = glass(WIDE, HIGH, screen.map, this.SPOT, TILT, .012); glass(.3, .117, dials.map, [.505, .885, SIDE], .2, .012);

      yield;
      // Doors: one that stays, and the driver's
      for (const s of [-1, 1]) {
        const into = s > 0 ? door : room, lean = z => z * s;
        const sheet = (points, depth, z, m, r = .006) => { const q = new T.Shape(); points.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.closePath(); add(new T.ExtrudeGeometry(q, { depth, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3 }).translate(0, 0, s > 0 ? z : -z - depth), m, into); };
        sheet([[-.26, .275], [.63, .275], [.655, .86], [-.49, .86], [-.47, .52], [-.37, .39]], .05, .742, soft, .008); // cut back below, like the door itself
        sheet([[-.42, .5], [-.34, .425], [.22, .425], [.31, .5], [.43, .685], [-.44, .685]], .02, .724, pleat, .01);
        sheet([[-.24, .3], [.2, .3], [.24, .385], [-.3, .385]], .03, .7, soft, .01); sheet([[-.26, .375], [.215, .375], [.225, .397], [-.28, .397]], .034, .696, hide, .006);
        add(new T.BoxGeometry(1.06, .03, .014).translate(.07, .735, lean(.73)), mats.gloss, into); add(loft(1, 1, (u, v) => [lerp(-.46, .6, u), lerp(.72, .75, v), lean(.7225)], (u, v) => [u * 1.5, v * .0455]), weave, into);
        add(new T.BoxGeometry(1.05, .0035, .006).translate(.07, .753, lean(.722)), mats.alloy, into); add(new T.BoxGeometry(1.05, .006, .006).translate(.07, .713, lean(.728)), line, into);
        add(loft(20, 1, (u, v) => [lerp(-.45, .6, u), lerp(.5, .708, v), lean(.7085)]), wash, into);
        add(slab(1.14, .09, .02, .02, .008).translate(.07, .812, lean(.732)), soft, into); tube([[-.46, .785, lean(.7195)], [.1, .79, lean(.7195)], [.62, .8, lean(.7195)]], .0015, stitch, into);
        // Armrest that sweeps up into the handle, with the window switches on it
        tube([[-.4, .575, lean(.7)], [-.2, .578, lean(.685)], [.05, .585, lean(.682)], [.2, .61, lean(.685)], [.3, .665, lean(.695)], [.35, .715, lean(.715)]], .027, hide, into, 60); add(slab(.15, .012, .032, .005, .003).translate(.0, .612, lean(.684)), mats.gloss, into); for (const x of [-.035, .025]) add(slab(.04, .01, .018, .004, .003).translate(x, .619, lean(.684)), mats.alloy, into);
        add(slab(.15, .05, .014, .02, .004).translate(.34, .815, lean(.722)), mats.gloss, into); add(slab(.115, .018, .016, .007, .005).translate(.345, .815, lean(.712)), mats.alloy, into);
        add(new T.TorusGeometry(.08, .0045, 12, 52).translate(.46, .42, lean(.732)), mats.alloy, into); add(new T.CircleGeometry(.079, 44).rotateY(s > 0 ? Math.PI : 0).translate(.46, .42, lean(.7335)), grille, into); add(new T.TorusGeometry(.085, .003, 8, 52).translate(.46, .42, lean(.733)), line, into);
        add(slab(1.17, .03, .07, .012, .008).translate(.07, .868, lean(.735)), soft, into);
      }
      // Sill plate with the name in lights, which shows as the door opens, the rear-view mirror and the lamp in the roof
      add(slab(1.12, .02, .12, .008, .004).translate(.1, .262, .75), mats.steel); add(new T.BoxGeometry(.9, .004, .006).translate(.1, .274, .702), line); add(new T.PlaneGeometry(.52, .065).rotateX(-Math.PI / 2).translate(.1, .2735, .752), lit(words(name.toUpperCase(), 1024, 128, '800 96px Archivo, Arial, sans-serif', '#f4f2ff'), clear));
      // The mirror: a slim black shell with the glass almost to its edge, on a ball joint
      const head = new T.Group(); head.position.set(.4, 1.168, 0); head.rotation.y = .12; room.add(head); // turned a little towards the driver
      const shell = new T.SphereGeometry(1, 48, 24), q = shell.attributes.position; for (let i = 0; i < q.count; i++) if (q.getX(i) < 0) q.setX(i, 0); shell.computeVertexNormals();
      add(shell.scale(.026, .032, .117), mats.gloss, head); add(slab(.014, .068, .238, .0069, .0065), mats.gloss, head);
      add(new T.SphereGeometry(.011, 20, 14).translate(.026, .008, 0), mats.alloy, head); tube([[.426, 1.178, 0], [.43, 1.205, 0], [.412, 1.25, 0]], .0062, mats.gloss); if (!open) add(slab(.05, .012, .05, .02, .004).translate(.4, 1.254, 0), mats.gloss);
      const mirror = new T.Mesh(CAR911.looking(.232, .062, 6), looking); mirror.position.x = -.0078; head.add(mirror);
      if (!open) { add(slab(.1, .012, .07, .01, .003).translate(.16, 1.272, 0), mats.gloss); add(new T.BoxGeometry(.06, .002, .04).translate(.16, 1.265, 0), line); }

      yield; pack(); yield;
      // Getting in: the wheel swings down and the seat slides forward to meet the driver. k from 0 to 1.
      const settle = k => { column.rotation.x = -.38 - .3 * (1 - k); column.position.y = .835 + .035 * (1 - k); seats[SIDE].position.x = open ? 0 : -.09 * (1 - k); };
      const white = new T.Color('#ffffff'), ambience = (sweep, time, colour, bright) => { U.uSweep.value = sweep; U.uTime.value = time; U.uColor.value.set(colour).lerp(white, .12); U.uBright.value = bright; };
      settle(0); return { room, screen, dials, wheel, mirror, settle, ambience };
    }
  };
})();
