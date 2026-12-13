/* The building library. Each form is a function that returns a list of coloured parts.
   Units are roughly metres/1.2. Origin: centre of the footprint, ground at y = 0, front faces +z.
   To add a form: write a function here, then use its name as `building` in content.js. */
(function () {
  const T = THREE;

  function kit() {
    const parts = [];
    const add = (g, c, x = 0, y = 0, z = 0, rz = 0, ry = 0) => {
      if (rz) g.rotateZ(rz);
      if (ry) g.rotateY(ry);
      g.translate(x, y, z);
      parts.push({ g, c });
    };
    // Boxes and cylinders are placed by the middle of their base.
    const box = (w, h, d, c, x = 0, y = 0, z = 0) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z);
    const cyl = (r, h, c, x = 0, y = 0, z = 0, seg = 12, top = r) => add(new T.CylinderGeometry(top, r, h, seg), c, x, y + h / 2, z);
    const pyramid = (w, h, c, x = 0, y = 0, z = 0) => add(new T.ConeGeometry(w / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4), c, x, y + h / 2, z);
    const gable = (w, h, d, c, x = 0, y = 0, z = 0) => {
      const s = new T.Shape();
      s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
      add(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), c, x, y, z);
    };
    const windows = (cols, rows, x0, y0, dx, dy, w, h, z, c = 'glass') => {
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) box(w, h, 0.12, c, x0 + i * dx, y0 + j * dy, z);
    };
    // A bar between two points, for lattices and links.
    const rod = (a, b, r, c) => {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
      const g = new T.CylinderGeometry(r, r, d.length(), 5);
      g.rotateX(Math.PI / 2); g.lookAt(d);
      add(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    };
    return { parts, add, box, cyl, pyramid, gable, windows, rod };
  }

  const forms = {
    /* A clock tower. The hands show the visitor's own time. */
    clock() {
      const k = kit(), now = new Date();
      k.box(4.2, 0.3, 4.2, 'stone');
      k.box(3.6, 2.6, 3.6, 'wall', 0, 0.3);
      k.box(3.9, 0.25, 3.9, 'stone', 0, 2.9);
      k.box(1.1, 1.8, 0.14, 'dark', 0, 0.3, 1.82);
      k.box(2.5, 5.6, 2.5, 'wall', 0, 3.15);
      for (let i = 0; i < 3; i++) k.box(0.45, 1.1, 0.12, 'glass', 0, 3.7 + i * 1.65, 1.27);
      for (const s of [-1, 1]) k.box(0.3, 5.6, 0.12, 'stone', s * 1.05, 3.15, 1.28);
      k.box(2.9, 0.25, 2.9, 'stone', 0, 8.75);
      k.box(2.7, 2.5, 2.7, 'wall', 0, 9);
      k.box(3.1, 0.25, 3.1, 'stone', 0, 11.5);
      k.pyramid(2.9, 2.4, 'roof', 0, 11.75);
      k.cyl(0.06, 0.9, 'dark', 0, 14.1, 0, 5);
      const h = (now.getHours() % 12 + now.getMinutes() / 60) / 12, m = now.getMinutes() / 60;
      k.add(new T.CylinderGeometry(1.05, 1.05, 0.14, 24).rotateX(Math.PI / 2), 'paper', 0, 10.25, 1.4);
      const hand = (turn, len, w) => {
        const g = new T.BoxGeometry(w, len, 0.08).translate(0, len / 2 - 0.08, 0);
        k.add(g, 'dark', 0, 10.25, 1.52, -turn * Math.PI * 2);
      };
      hand(h, 0.6, 0.16); hand(m, 0.88, 0.1);
      for (const s of [-1, 1]) k.add(new T.CylinderGeometry(1.05, 1.05, 0.14, 24).rotateZ(Math.PI / 2), 'paper', s * 1.4, 10.25, 0);
      return k.parts;
    },

    /* A phone standing on a plinth, with a chart on its screen. */
    phone() {
      const k = kit(), w = 4, h = 8, r = 0.55;
      const s = new T.Shape();
      s.moveTo(-w / 2 + r, 0); s.lineTo(w / 2 - r, 0); s.quadraticCurveTo(w / 2, 0, w / 2, r);
      s.lineTo(w / 2, h - r); s.quadraticCurveTo(w / 2, h, w / 2 - r, h);
      s.lineTo(-w / 2 + r, h); s.quadraticCurveTo(-w / 2, h, -w / 2, h - r);
      s.lineTo(-w / 2, r); s.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
      k.box(5, 0.5, 2.2, 'stone');
      k.add(new T.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.45), 'dark', 0, 0.5);
      k.box(3.5, 7.1, 0.06, 'paper', 0, 0.95, 0.47);
      k.box(1, 0.16, 0.1, 'dark', 0, 7.65, 0.5);
      k.box(3, 1.5, 0.12, 'leaf', 0, 5.8, 0.52);
      k.box(1.5, 0.28, 0.14, 'paper', -0.5, 6.5, 0.55);
      [0.8, 1.5, 1.1, 2.2, 1.7, 2.7].forEach((v, i) => k.box(0.36, v, 0.22, i === 5 ? 'field' : 'accent', -1.28 + i * 0.51, 2.5, 0.56));
      k.box(3, 0.4, 0.1, 'stone', 0, 1.75, 0.52);
      k.box(3, 0.4, 0.1, 'stone', 0, 1.2, 0.52);
      k.box(0.1, 0.9, 0.3, 'stone', w / 2 + 0.03, 5.6, 0);
      return k.parts;
    },

    /* A four-storey residential block with balconies and a roof tank. */
    hostel() {
      const k = kit();
      k.box(8.6, 0.25, 4.2, 'stone');
      k.box(8, 6.4, 3.4, 'support', 0, 0.25);
      k.box(1.5, 7.6, 3.76, 'wall', 0, 0.25);
      k.box(0.8, 1.5, 0.12, 'dark', 0, 0.25, 1.88);
      for (let j = 1; j < 4; j++) k.box(0.7, 0.8, 0.12, 'glass', 0, 0.6 + j * 1.6, 1.88);
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 3; i++) k.box(0.62, 0.95, 0.12, 'glass', s * (1.35 + i * 1.03), 0.7 + j * 1.55, 1.73);
        if (j) { k.box(3.1, 0.12, 0.7, 'stone', s * 2.4, 0.35 + j * 1.55, 2); k.box(3.1, 0.07, 0.07, 'dark', s * 2.4, 0.95 + j * 1.55, 2.3);
          for (let i = 0; i < 5; i++) k.box(0.05, 0.5, 0.05, 'dark', s * (0.95 + i * 0.73), 0.47 + j * 1.55, 2.3); }
      }
      k.box(8.3, 0.3, 3.7, 'stone', 0, 6.65);
      for (const s of [-1, 1]) k.box(0.1, 1, 0.1, 'dark', 2.6 + s * 0.5, 6.95, 0);
      k.cyl(0.85, 1.2, 'dark', 2.6, 7.9, 0, 14);
      k.cyl(0.95, 0.25, 'roof', 2.6, 9.1, 0, 14, 0.2);
      return k.parts;
    },

    /* A colonnaded bank with three towers behind it. */
    bank() {
      const k = kit();
      k.box(6.6, 0.25, 4.6, 'stone'); k.box(6.1, 0.25, 4.1, 'stone', 0, 0.25);
      k.box(5.4, 2.8, 2.4, 'paper', 0, 0.5, -0.2);
      k.box(1, 1.9, 0.12, 'dark', 0, 0.5, 1.02);
      for (let i = 0; i < 6; i++) if (i !== 6) k.cyl(0.2, 2.8, 'stone', -2.5 + i, 0.5, 1.6, 10);
      k.box(6, 0.4, 4, 'stone', 0, 3.3, 0);
      k.gable(6, 1.2, 4, 'wall', 0, 3.7, 0);
      [[-1.9, 5.6, 'leaf'], [0, 7.4, 'support'], [1.9, 9.6, 'wall']].forEach(([x, h, c]) => {
        k.box(1.6, h, 1.6, c, x, 0, -2.6); k.box(1.75, 0.18, 1.75, 'stone', x, h, -2.6);
        for (let y = 5; y < h - 0.6; y += 0.85) for (const s of [-1, 1]) k.box(0.42, 0.45, 0.1, 'glass', x + s * 0.36, y, -1.78);
      });
      return k.parts;
    },

    /* A corner shop: striped awning, sign, crates of produce. */
    shop() {
      const k = kit();
      k.box(6.2, 0.2, 4.4, 'stone');
      k.box(5.6, 3.6, 3.4, 'paper', 0, 0.2, -0.3);
      k.box(5.9, 0.25, 3.7, 'dark', 0, 3.8, -0.3);
      k.box(5, 0.95, 0.25, 'accent', 0, 4.05, 1.1);
      k.box(3.4, 0.28, 0.1, 'paper', 0, 4.38, 1.26);
      k.box(2.2, 1.5, 0.12, 'glass', -1.35, 0.85, 1.42);
      k.box(1.1, 2.1, 0.12, 'dark', 1.5, 0.2, 1.42);
      for (let i = 0; i < 8; i++) {
        const g = new T.BoxGeometry(0.7, 0.1, 1.5).rotateX(0.42);
        k.add(g, i % 2 ? 'paper' : 'accent', -2.45 + i * 0.7, 2.75, 2.05);
      }
      [[-2.1, 'leaf'], [-1.2, 'field'], [-0.3, 'accent']].forEach(([x, c]) => {
        k.box(0.78, 0.5, 0.7, 'roof', x, 0.2, 2.05);
        for (let i = 0; i < 4; i++) k.add(new T.IcosahedronGeometry(0.19, 0), c, x - 0.18 + (i % 2) * 0.36, 0.78, 1.9 + (i >> 1) * 0.3);
      });
      return k.parts;
    },

    /* A hall with a branching network of nodes growing out of its roof. */
    network() {
      const k = kit();
      k.box(5.2, 0.25, 3.8, 'stone');
      k.box(4.6, 2.2, 3, 'leaf', 0, 0.25);
      k.windows(4, 1, -1.65, 0.8, 1.1, 1, 0.6, 1, 1.52);
      k.box(4.9, 0.25, 3.3, 'stone', 0, 2.45);
      const n = [[0, 4.4, 0], [-1.7, 6, 0.6], [1.6, 5.9, -0.5], [0.1, 6.9, 0.2], [-2.6, 7.9, -0.2], [-1, 8.5, 0.8], [2.5, 7.8, 0.4], [1.2, 8.8, -0.6]];
      [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [2, 7], [3, 5], [3, 7]].forEach(([a, b]) => k.rod(n[a], n[b], 0.07, 'dark'));
      k.rod([0, 2.7, 0], n[0], 0.14, 'dark');
      n.forEach((p, i) => k.add(new T.IcosahedronGeometry(i ? (i < 4 ? 0.5 : 0.38) : 0.68, 1), i ? (i < 4 ? 'support' : 'paper') : 'accent', ...p));
      return k.parts;
    },

    /* A round arena: two cubes meeting in mid-air in front of a crowd. */
    arena() {
      const k = kit();
      k.cyl(4.1, 0.35, 'stone', 0, 0, 0, 28); k.cyl(3.5, 0.3, 'wall', 0, 0.35, 0, 28); k.cyl(2.3, 0.12, 'dark', 0, 0.65, 0.5, 28);
      // Stands curve around the back, each row higher than the last.
      for (let row = 0; row < 3; row++) for (let i = 0; i < 11; i++) {
        const a = Math.PI * (0.06 + i / 10 * 0.88), r = 2.75 + row * 0.62, x = Math.cos(a) * r, z = -Math.sin(a) * r + 0.5;
        k.add(new T.BoxGeometry(0.98 + row * 0.16, 0.6 + row * 0.75, 0.6).rotateY(a + Math.PI / 2), row % 2 ? 'support' : 'wall', x, 0.65 + (0.6 + row * 0.75) / 2, z);
        k.add(new T.IcosahedronGeometry(0.24, 1), (i + row) % 3 ? 'paper' : 'accent', x, 1.5 + row * 0.75, z);
      }
      const cube = (c, x, y, rx, rz) => k.add(new T.BoxGeometry(1.9, 1.9, 1.9).rotateX(rx).rotateY(rx * 0.8), c, x, y, 0.7, rz);
      cube('#00e6ff', -1.42, 5.6, 0.5, 0.42); cube('#ff2ed1', 1.42, 5.9, -0.45, -0.36);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = 1.75 + (i % 3) * 0.5; k.add(new T.IcosahedronGeometry(0.1 + (i % 2) * 0.07, 0), i % 2 ? 'glass' : 'paper', Math.cos(a) * r * 0.45, 5.75 + Math.sin(a) * r * 1.15, 0.7 + Math.sin(a * 2) * 0.5); }
      for (const s of [-1, 1]) { k.cyl(0.1, 6.4, 'dark', s * 3.7, 0.3, 0.9, 6); k.box(1.1, 0.5, 0.35, 'dark', s * 3.5, 6.7, 0.9); for (const d of [-0.28, 0.28]) k.box(0.36, 0.34, 0.1, 'glass', s * 3.5 + d, 6.78, 1.1); }
      return k.parts;
    },

    /* General-purpose forms, free for your next projects. */
    tower() {
      const k = kit();
      k.box(4.2, 0.3, 4.2, 'stone'); k.box(3.5, 8.6, 3.5, 'support', 0, 0.3); k.box(2.5, 2.6, 2.5, 'support', 0, 8.9);
      k.windows(4, 9, -1.2, 1.5, 0.8, 0.8, 0.5, 0.5, 1.77); k.windows(3, 2, -0.75, 9.3, 0.75, 1, 0.45, 0.6, 1.27);
      k.box(1.3, 0.9, 0.14, 'dark', 0, 0.3, 1.8); k.box(3.7, 0.16, 3.7, 'stone', 0, 8.85); k.box(2.7, 0.16, 2.7, 'stone', 0, 11.5);
      k.cyl(0.06, 2, 'dark', 0.5, 11.6, 0, 5);
      return k.parts;
    },
    factory() {
      const k = kit();
      k.box(7.4, 0.2, 4.2, 'stone'); k.box(7, 2.8, 3.6, 'wall', 0, 0.2);
      for (let i = 0; i < 3; i++) {
        const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(2.33, 0); s.lineTo(0, 1.5); s.closePath();
        k.add(new T.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }).translate(0, 0, -1.8), 'roof', -3.5 + i * 2.33, 3, 0);
      }
      k.windows(5, 1, -2.7, 1.4, 0.95, 1, 0.65, 0.9, 1.82); k.box(1.2, 1.9, 0.14, 'dark', 2.6, 0.2, 1.82);
      k.cyl(0.45, 7.6, 'stone', -2.6, 0.2, -2.4, 12, 0.34); k.cyl(0.42, 0.5, 'accent', -2.6, 6.9, -2.4, 12, 0.4);
      return k.parts;
    },
    house() {
      const k = kit();
      k.box(4.8, 0.2, 4, 'stone'); k.box(4.2, 2.6, 3.2, 'paper', 0, 0.2); k.gable(4.9, 1.9, 3.8, 'accent', 0, 2.8);
      k.box(0.9, 1.7, 0.14, 'dark', 0, 0.2, 1.62); k.windows(2, 1, -1.4, 1.1, 2.8, 1, 0.8, 0.9, 1.62); k.box(0.5, 1.6, 0.5, 'stone', 1.4, 3.4, -0.6);
      return k.parts;
    }
  };

  /* Scenery between the buildings. */
  const scenery = {
    acacia(s = 1) {
      const k = kit();
      k.rod([0, 0, 0], [0.15, 1.6 * s, 0], 0.1 * s, 'roof');
      k.rod([0.15, 1.6 * s, 0], [-0.8 * s, 2.7 * s, 0.2], 0.06 * s, 'roof');
      k.rod([0.15, 1.6 * s, 0], [0.9 * s, 2.8 * s, -0.2], 0.06 * s, 'roof');
      k.cyl(1.7 * s, 0.42 * s, 'leaf', 0.1, 2.65 * s, 0, 9, 1.15 * s);
      k.cyl(1 * s, 0.35 * s, 'leaf', -0.5 * s, 3.05 * s, 0.2, 8, 0.55 * s);
      return k.parts;
    },
    lamp() {
      const k = kit();
      k.cyl(0.16, 0.3, 'dark', 0, 0, 0, 10, 0.1); k.cyl(0.075, 4.3, 'dark', 0, 0.2, 0, 8, 0.05);
      k.rod([0, 4.45, 0], [0, 4.6, 0.55], 0.045, 'dark'); k.rod([0, 4.6, 0.55], [0, 4.5, 1.15], 0.045, 'dark');
      k.box(0.3, 0.09, 0.7, 'dark', 0, 4.42, 1.05); k.box(0.22, 0.04, 0.56, 'field', 0, 4.385, 1.05);
      return k.parts;
    },
    far(w, h) { const k = kit(); k.box(w, h, 2, 'far'); return k.parts; }
  };

  /* Moving pieces, drawn on top of a form of the same name. Each function adds meshes to `g` and returns
     a function of time. `m` holds the materials: gold, light, cool, dark, accent. */
  const mesh = (g, geo, mat, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
  // A coin with a raised rim and a raised middle
  const coin = r => new T.LatheGeometry([[0, .1], [.3, .1], [.36, .06], [.74, .06], [.8, .13], [.96, .13], [1, .09], [1, -.09], [.96, -.13], [.8, -.13], [.74, -.06], [.36, -.06], [.3, -.1], [0, -.1]].map(([x, y]) => new T.Vector2(x * r, y * r)), 36).rotateX(Math.PI / 2);
  const alive = {
    // A ticking second hand, and the day's sessions circling the tower
    clock(g, m) {
      const hand = new T.Group(); hand.position.set(0, 10.25, 1.6); g.add(hand);
      mesh(hand, new T.BoxGeometry(0.05, 1.05, 0.04).translate(0, 0.4, 0), m.light); mesh(hand, new T.CylinderGeometry(0.1, 0.1, 0.08, 16).rotateX(Math.PI / 2), m.gold);
      const tilt = new T.Group(), ring = new T.Group(); tilt.position.y = 6.6; tilt.rotation.set(0.22, 0, 0.12); tilt.add(ring); g.add(tilt);
      mesh(ring, new T.TorusGeometry(3.1, 0.022, 6, 90).rotateX(Math.PI / 2), m.cool);
      const beads = [0, 1.1, 2.6, 4.4].map((a, i) => mesh(ring, new T.SphereGeometry(i ? 0.13 : 0.24, 18, 12), i ? m.cool : m.light, Math.cos(a) * 3.1, 0, Math.sin(a) * 3.1));
      return t => { const s = Date.now() / 1000 % 60; hand.rotation.z = -(Math.floor(s) + Math.min(1, s % 1 * 6) - 1) / 30 * Math.PI; ring.rotation.y = t * 0.4; beads[0].scale.setScalar(1 + 0.18 * Math.sin(t * 4)); };
    },
    // Coins leave the screen and drift up
    phone(g, m) {
      const coins = [0, 1, 2, 3].map(() => mesh(g, coin(0.42), m.gold));
      return t => coins.forEach((c, i) => {
        const q = (t * 0.16 + i / 4 + 0.1) % 1; c.position.set(Math.sin(i * 2.4 + q * 2) * 1.9, 2.6 + q * 7, 1.1 + Math.sin(q * Math.PI) * 1.2);
        c.rotation.y = t * 2 + i; c.scale.setScalar(Math.max(0.001, Math.min(1, q * 5, (1 - q) * 5)));
      });
    },
    // The lift goes up and down, and a key turns above the roof
    hostel(g, m) {
      const lift = mesh(g, new T.BoxGeometry(0.16, 0.5, 0.06), m.light, -0.58, 1, 1.9), key = new T.Group(); key.position.set(-2.2, 9.2, 0); g.add(key);
      mesh(key, new T.TorusGeometry(0.46, 0.12, 12, 32), m.gold, 0, 0.5);
      for (const [w, h, x, y] of [[0.18, 1.35, 0, -0.65], [0.42, 0.16, 0.25, -1.2], [0.32, 0.16, 0.2, -0.85]]) mesh(key, new T.BoxGeometry(w, h, 0.14), m.gold, x, y);
      return t => { lift.position.y = 3.9 + Math.sin(t * 0.6) * 3; key.rotation.y = t * 0.9; key.position.y = 9.2 + Math.sin(t * 1.4) * 0.15; };
    },
    // A coin for each account, over its tower
    bank(g, m) {
      const coins = [[-1.9, 6.7], [0, 8.5], [1.9, 10.7]].map(([x, y]) => [mesh(g, coin(0.54), m.gold, x, y, -2.6), y]);
      return t => coins.forEach(([c, y], i) => { c.rotation.y = t * 1.5 + i * 0.9; c.position.y = y + Math.sin(t * 1.6 - i * 0.9) * 0.16; });
    },
    // Neon around the sign, and fruit juggled over the roof
    shop(g, m) {
      for (const y of [4.02, 5.04]) mesh(g, new T.BoxGeometry(5.1, 0.06, 0.06), m.light, 0, y, 1.26);
      for (const x of [-2.53, 2.53]) mesh(g, new T.BoxGeometry(0.06, 1.06, 0.06), m.light, x, 4.53, 1.26);
      const fruit = [m.gold, m.cool, m.accent].map(k => mesh(g, new T.SphereGeometry(0.34, 20, 14), k));
      return t => fruit.forEach((f, i) => { const a = t * 0.8 + i * 2.094; f.position.set(Math.cos(a) * 1.5, 6.4 + Math.sin(t * 1.5 + i * 2) * 0.25, Math.sin(a) * 1.5 - 0.3); });
    },
    // Facts travelling along the links
    network(g, m) {
      const n = [[0, 2.7, 0], [0, 4.4, 0], [-1.7, 6, 0.6], [1.6, 5.9, -0.5], [0.1, 6.9, 0.2], [-2.6, 7.9, -0.2], [-1, 8.5, 0.8], [2.5, 7.8, 0.4], [1.2, 8.8, -0.6]].map(p => new T.Vector3(...p));
      const ways = [[0, 1, 2, 5], [0, 1, 3, 7], [0, 1, 4, 6], [0, 1, 2, 6], [0, 1, 3, 8], [0, 1, 4, 8]], sparks = ways.map((w, i) => mesh(g, new T.SphereGeometry(0.17, 14, 10), i % 2 ? m.cool : m.light));
      const rings = [1, 5, 8].map(i => mesh(g, new T.TorusGeometry(i === 1 ? 1.05 : 0.66, 0.025, 6, 48), m.cool, ...n[i].toArray()));
      return t => {
        sparks.forEach((s, i) => { const q = (t * 0.3 + i / 6) % 1 * 3, k = Math.min(2, Math.floor(q)); s.position.lerpVectors(n[ways[i][k]], n[ways[i][k + 1]], q - k); });
        rings.forEach((r, i) => r.rotation.set(t * 0.7 + i, t * 0.5, 0));
      };
    }
  };

  window.BUILDINGS = { forms, scenery, alive, kit };
})();
