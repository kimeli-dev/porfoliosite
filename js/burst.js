/* Out of the car's screen: what flies through the car while the projects open (the page itself is moved in js/main.js).
   The other apps leave the dashboard's screen and shoot past the camera, the page lifts off with a ring of light, and streaks
   rush by. Everything is worked out from `dive`, from 0 to 1, so it can be played backwards too. */
window.Burst = (function () {
  const { clamp, span, ease } = SCENE, PASS = .36; // how long one app is on its way, as a part of the dive

  /* The one projection that takes a flat box of w by h to four points, clockwise from the top left. For `matrix3d`. */
  const pin = (w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => {
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
    const a = (dx3 * dy2 - dx2 * dy3) / d, b = (dx1 * dy3 - dx3 * dy1) / d;
    return [(x1 - x0 + a * x1) / w, (y1 - y0 + a * y1) / w, 0, a / w, (x3 - x0 + b * x3) / h, (y3 - y0 + b * y3) / h, 0, b / h, 0, 0, 1, 0, x0, y0, 0, 1];
  };
  const css = m => `matrix3d(${m.map(v => v.toFixed(9)).join()})`;

  return class {
    static pin = pin; static css = css;
    // When app `i` leaves the screen. The first one stays: it is the one that opens.
    static leave(i) { return .075 + .026 * (i * 5 % 7); }

    constructor() {
      this.box = document.createElement('div'); this.box.className = 'burst'; this.box.setAttribute('aria-hidden', 'true'); this.box.hidden = true;
      this.canvas = document.createElement('canvas'); this.ctx = this.canvas.getContext('2d'); this.box.append(this.canvas); document.body.append(this.box);
      this.cards = []; this.v = new THREE.Vector3(); this.eye = new THREE.Vector3(); this.q = new THREE.Vector3();
      let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
      this.rays = Array.from({ length: 64 }, () => ({ a: rnd() * 6.283, at: rnd(), far: .25 + rnd() * .9, wide: .6 + rnd() * 1.8, hot: rnd() > .6 }));
      this.turns = Array.from({ length: 8 }, (_, i) => ({ a: i * 2.4 + .6, r: .15 + rnd() * .07, x: (rnd() - .5) * 2.6, y: (rnd() - .5) * 3, z: (rnd() - .5) * 1.5 }));
    }

    // Pictures of the apps, drawn again when the colours change.
    paint(screen, theme) {
      if (this.theme === theme && this.screen === screen) return; this.theme = theme; this.screen = screen;
      for (const c of this.cards) c?.remove(); this.cards = screen.projects.map((_, i) => { if (!i) return null; const c = screen.card(i, theme); c.className = 'flyer'; this.box.append(c); return c; });
    }

    /* `street` is the opening scene, `quad` the four corners of the page or null while it isn't there yet. */
    draw(dive, street, quad, theme, W, H) {
      const busy = dive > .02 && dive < 1; if (this.box.hidden === busy) this.box.hidden = !busy; if (!busy) return;
      const screen = street.car.inside.screen; this.paint(screen, theme);
      const at = screen.place, cam = street.camera, { v, eye, q } = this, { WIDE, HIGH } = COCKPIT; at.updateWorldMatrix(true, false); cam.updateMatrixWorld();
      at.worldToLocal(eye.copy(cam.position));

      // The apps: from their place on the screen, round the head of whoever is watching
      this.cards.forEach((c, i) => {
        if (!c) return; const from = Burst.leave(i), k = span(dive, from, from + PASS), on = k > 0 && k < 1; let hide = !on;
        if (on) {
          const t = screen.spot(i), turn = this.turns[i % this.turns.length], e = Math.pow(k, 1.9), up = Math.sin(Math.PI * Math.min(1, k * 1.25)), a = turn.a;
          const x = (t.x + t.w / 2 - .5) * WIDE, y = (.5 - t.y - t.h / 2) * HIGH, mix = (a, b) => a + (b - a) * e;
          const cx = mix(x, eye.x + Math.cos(a) * turn.r), cy = mix(y, eye.y + Math.sin(a) * turn.r) + up * .03, cz = mix(0, eye.z + .05) + up * .035;
          const [A, B, C] = [turn.x * e, turn.y * e, turn.z * e], [ca, sa, cb, sb, cc, sc] = [Math.cos(A), Math.sin(A), Math.cos(B), Math.sin(B), Math.cos(C), Math.sin(C)], quad = [];
          for (const [sx, sy] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
            const px = sx * t.w * WIDE / 2 * (1 + e * .5), py = sy * t.h * HIGH / 2 * (1 + e * .5), x1 = px * cc - py * sc, y1 = px * sc + py * cc, y2 = y1 * ca, z2 = y1 * sa;
            v.set(cx + x1 * cb + z2 * sb, cy + y2, cz - x1 * sb + z2 * cb).applyMatrix4(at.matrixWorld);
            if (q.copy(v).applyMatrix4(cam.matrixWorldInverse).z > -.06) hide = true;
            v.project(cam); quad.push([(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]);
          }
          if (!hide) { c.style.transform = css(pin(c.width, c.height, quad)); c.style.opacity = Math.min(1, k * 14) * (1 - span(k, .88, 1)); c.style.zIndex = Math.round(e * 100); }
        }
        c.style.visibility = hide ? 'hidden' : 'visible';
      });

      // Light: round the page as it comes off the glass, a ring from where it left, and streaks rushing outwards
      const { canvas, ctx: g } = this; if (canvas.width !== Math.round(W) || canvas.height !== Math.round(H)) { canvas.width = Math.round(W); canvas.height = Math.round(H); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); if (!quad) return;
      const mid = [0, 1].map(n => quad.reduce((s, c) => s + c[n], 0) / 4), wide = Math.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1]), glow = theme.spark || theme.hot, dark = theme.dark;
      g.globalCompositeOperation = dark ? 'lighter' : 'source-over'; g.lineCap = 'round'; g.lineJoin = 'round';
      const edge = Math.sin(Math.PI * span(dive, .4, .97)); if (edge > 0) {
        g.beginPath(); quad.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.strokeStyle = glow;
        for (const [w, a] of [[46, .05], [26, .09], [12, .2], [4, .5]]) { g.lineWidth = w * (.3 + wide / W); g.globalAlpha = a * edge; g.stroke(); }
        g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.globalAlpha = .8 * edge; g.stroke();
      }
      for (const [start, size] of [[.5, 1], [.57, .72]]) {
        const k = span(dive, start, start + .3); if (k <= 0 || k >= 1) continue; const r = wide * (.35 + size * 1.5 * (1 - (1 - k) ** 2.4));
        g.strokeStyle = glow; for (const [w, a] of [[30, .1], [9, .22], [2, .7]]) { g.globalAlpha = a * (1 - k) ** 1.4; g.lineWidth = w; g.beginPath(); g.ellipse(mid[0], mid[1], r, r * .62, -.08, 0, 7); g.stroke(); }
      }
      const rush = Math.sin(Math.PI * span(dive, .44, .95)), far = Math.hypot(W, H) * .62; if (rush > 0) for (const s of this.rays) {
        const k = (s.at + dive * 3.2) % 1, r = far * (.22 + k * k * .95), long = far * s.far * .28 * k * rush, c = Math.cos(s.a), n = Math.sin(s.a);
        g.strokeStyle = s.hot ? '#fff' : glow; g.globalAlpha = rush * k * (1 - k) * 2.2 * (dark ? .6 : .8); g.lineWidth = s.wide * (.5 + k * 1.6); g.beginPath(); g.moveTo(mid[0] + c * r, mid[1] + n * r); g.lineTo(mid[0] + c * (r + long), mid[1] + n * (r + long)); g.stroke();
      }
      g.globalAlpha = 1;
    }
  };
})();
