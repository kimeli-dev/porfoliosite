/* The closing scene: an empty plot for the visitor's own project. As you scroll, a crane lifts each floor
   into place over the blueprint and the sign lights up. A streak of light drops from it to the road, where the car comes leaping at the camera (js/leap.js). As it lands the camera swings round behind it
   for the badge, and the boot opens on the ways to get in touch. They float out, wind up round the building with the camera
   behind them, and go in through the open front of the top room to take their places on the screen of its computer (js/contacts.js, js/computer.js).
   Scrolling tells the story up to the lit sign, which is the end of the page. From the leap on it plays by itself.
   Everything is worked out from one number, the time in the story, so it also runs backwards. */
(function () {
  const T = THREE, { clamp, span, ease, kit: K } = SCENE, { scenery, kit } = BUILDINGS;
  const W = 9, D = 6.6, LOBBY = 2.9, FLOOR = 2.25, FLOORS = 6, ROOM = 3.4; // ROOM is the height of the top floor
  const MAST = [-10, -6], JIB = 29, YARD = [-13.5, 5.5], ROAD = 9.2;
  const BUILD = [0.03, 0.62], LIGHTS = [0.63, 0.75], SIGN = [0.63, 0.7], SHINE = [1.0, 1.06, 1.17, 1.24], OPEN = [1.16, 1.27], SHUT = [1.54, 1.64], RISE = [1.24, 1.37], LAUNCH = 1.43, END = 2.02;
  const BOOT = [-0.26, 10.4]; // where the tail of the parked car is, x and z
  // What plays by itself, from the lit sign to the top room: seconds, and how far the story is by then. It is slowest at the top of the leap.
  const START = 0.712, PLAY = [[0, START], [0.4, 0.728], [1.2, 0.765], [1.6, 0.785], [2.15, 0.803], [2.7, 0.818], [3.6, 0.832], [4.5, 0.846], [5.2, 0.861], [5.75, 0.885], [6.7, 0.93], [7.8, 1.03], [8.8, 1.16], [10, 1.43], [10.8, 1.56], [12.7, 1.88], [13.8, END]], LONG = 13.8, play = CAR.curve(PLAY);
  /* One continuous flight: under the blueprint, past the crane's load, all the way round as the floors go up,
     over the roof for the sign, down to the street to meet the car, round to its boot, then up
     round the building behind the contacts and into the top room with them.
     time, angle around the building, distance, height, looking at x y z, lens */
  const FLIGHT = [
    [0.00, -30, 30, 1.5, -3, 12, 0, 46],
    [0.09, -56, 30, 4, -5, 7.5, 2, 45],
    [0.21, -116, 32, 8, -1, 6.5, 0, 43],
    [0.34, -184, 33, 14, 0, 8.5, 0, 42],
    [0.47, -250, 31, 23, 0, 12.5, 0, 42],
    [0.57, -294, 21, 36, 0, 17, 0, 45],
    [0.65, -334, 18, 20.5, 0, 19.8, 2, 46],  // the sign
    [0.72, -340, 14.5, 17.6, -0.6, 20.6, 2, 46],  // close, and from below
    [0.745, -346, 17.5, 16.5, -3, 17, 5, 48],  // over the edge after the light
    [0.77, -343, 13.4, 5, -12, 4.5, 10, 46],
    [0.79, -340, 11.6, 1.2, -13, 2.4, 10.4, 34],  // down on the road, looking along it: the headlamps come on at the far end
    [0.81, -342, 11, 0.8, -13, 4.4, 10.4, 23],
    [0.832, -348, 10.8, 0.7, -12, 4.6, 10.4, 23],  // slow now: the camera drifts across in front of it
    [0.856, -336, 11.4, 0.75, -12, 4.6, 10.4, 23],  // it leaps at the camera: nose, lamps and everything underneath
    [0.885, -332, 12.7, 1, -4, 1.4, 10.4, 40],  // it lands
    [0.93, -380, 19.5, 1.5, 1, 1.4, 10.3, 41],  // and the camera swings round it
    [0.98, -390, 15.2, 2.1, 0.3, 1.5, 10.3, 36],  // behind the car
    [1.07, -370.7, 10.8, 1.42, -0.3, 1.28, 10.4, 20],  // the badge
    [1.15, -371.3, 10.85, 1.5, -0.3, 1.28, 10.4, 20],
    [1.25, -387, 13.7, 2.9, -0.5, 2.1, 10.4, 37],  // the boot opens
    [1.43, -385.8, 13.3, 2.8, -0.5, 2.5, 10.4, 37],
    [1.52, -394, 17, 2.4, -0.4, 5.2, 8, 48],  // low, looking up as they lift off
    [1.60, -432, 23, 6, 0, 8.5, 2, 50],  // round the building after them
    [1.68, -532, 25, 13.5, 0, 12.5, 0, 47],
    [1.76, -640, 23, 19, 0, 15.5, 0, 45],  // over the sign
    [1.84, -707, 15.5, 16.9, 0, 15.9, 0, 44],
    [1.92, -719, 7.4, 15.8, 0, 15.8, -2, 46],  // in through the window
    [2.02, -720, 3.3, 15.7, 0, 15.7, -2.7, 46]
  ];

  // The building, piece by piece from the ground up. Each piece stands on y = 0 until it is placed.
  function pieces() {
    const list = [], piece = (height, draw) => { const k = kit(); draw(k); list.push({ parts: k.parts, height }); };
    const glazing = (k, h, y, open) => { // `open` leaves the middle of the front without windows
      for (let i = 0; i < 6; i++) { if (!open || i % 5 === 0) k.box(1.28, h, 0.1, 'glass', -3.6 + i * 1.44, y, D / 2 - 0.12); k.box(1.28, h, 0.1, 'glass', -3.6 + i * 1.44, y, -D / 2 + 0.12); }
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(0.1, h, 1.28, 'glass', s * (W / 2 - 0.12), y, -2.25 + i * 1.5);
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) if (!open || s < 0 || i < 2 || i > 4) k.box(0.13, h, 0.2, 'dark', -4.32 + i * 1.44, y, s * (D / 2 - 0.08));
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(0.2, h, 0.13, 'dark', s * (W / 2 - 0.08), y, -3 + i * 1.5);
    };
    const transom = (k, y) => { for (const s of [-1, 1]) { k.box(W - 0.3, 0.07, 0.16, 'dark', 0, y, s * (D / 2 - 0.08)); k.box(0.16, 0.07, D - 0.3, 'dark', s * (W / 2 - 0.08), y, 0); } };
    piece(LOBBY, k => {
      k.box(W + 1.6, 0.3, D + 1.8, 'stone'); k.box(W - 0.6, LOBBY - 0.5, D - 0.6, 'dark', 0, 0.3);
      glazing(k, LOBBY - 0.6, 0.3);
      k.box(3, 0.16, 1.7, 'stone', 0, 2.2, D / 2 + 0.7); for (const s of [-1, 1]) k.cyl(0.07, 1.9, 'stone', s * 1.3, 0.3, D / 2 + 1.35, 12);
      k.box(W + 0.3, 0.3, D + 0.3, 'stone', 0, LOBBY - 0.3);
    });
    for (let f = 0; f < FLOORS - 1; f++) piece(FLOOR, k => {
      k.box(W - 0.6, FLOOR - 0.3, D - 0.6, 'dark', 0, 0);
      glazing(k, FLOOR - 0.3, 0); transom(k, 1.45);
      // Balconies swap sides from floor to floor
      const s = f % 2 ? 1 : -1;
      k.box(3.1, 0.14, 1.1, 'stone', s * 2.85, 0, D / 2 + 0.5); k.box(3.1, 0.62, 0.05, 'accent', s * 2.85, 0.14, D / 2 + 1.02);
      for (let i = 0; i < 3; i++) k.add(new T.IcosahedronGeometry(0.2, 1), 'leaf', s * 2.85 - 1 + i, 0.5, D / 2 + 0.75);
      k.box(1.5, FLOOR - 0.3, 0.3, 'wall', -s * 3.6, 0, D / 2 - 0.02);
      k.box(W + 0.3, 0.3, D + 0.3, 'stone', 0, FLOOR - 0.3);
    });
    // The top floor is a real room, open at the front, with a desk and a computer at the back (js/computer.js).
    piece(ROOM, k => {
      const h = ROOM - 0.3; glazing(k, h, 0, true);
      k.box(W - 0.3, 0.12, D - 0.3, 'roof'); k.box(W - 0.6, h, 0.25, 'support', 0, 0, -D / 2 + 0.35); k.box(W - 0.6, 0.08, D - 0.6, 'dark', 0, h - 0.08);
      for (const s of [-1, 1]) { k.box(0.1, h, D - 0.6, 'wall', s * (W / 2 - 0.26), 0); k.box(0.07, 0.05, 4.6, 'field', s * 1.7, h - 0.13, 0.1); }
      k.box(4.6, 0.03, 2.6, 'accent', 0, 0.12, -0.5);
      for (const x of [-3.5, 3.5]) { k.cyl(0.26, 0.42, 'paper', x, 0.12, -2.2, 16); k.add(new T.IcosahedronGeometry(0.46, 1), 'leaf', x, 0.95, -2.2); k.add(new T.IcosahedronGeometry(0.32, 1), 'leaf', x + 0.12, 1.45, -2.25); }
      k.box(6.6, 0.14, 1.2, 'stone', 0, 0, D / 2 + 0.55); k.box(6.6, 0.5, 0.05, 'accent', 0, 0.14, D / 2 + 1.12);
      k.box(W + 0.3, 0.3, D + 0.3, 'stone', 0, h);
    });
    piece(1.3, k => {
      k.box(W + 0.3, 0.45, 0.16, 'stone', 0, 0, D / 2 + 0.07); k.box(W + 0.3, 0.45, 0.16, 'stone', 0, 0, -D / 2 - 0.07);
      for (const s of [-1, 1]) k.box(0.16, 0.45, D + 0.3, 'stone', s * (W / 2 + 0.07), 0, 0);
      k.box(2.6, 1.3, 2.2, 'wall', -2.4, 0, -1.4); k.box(0.7, 1, 0.1, 'glass', -2.4, 0.1, -0.28);
      for (const [x, z, r] of [[1.2, 0.6, 0.5], [2.3, -0.4, 0.62], [3.3, 0.9, 0.45], [0.2, -1.4, 0.4]]) { k.cyl(r * 0.8, 0.3, 'dark', x, 0, z, 10); k.add(new T.IcosahedronGeometry(r, 1), 'leaf', x, 0.3 + r * 0.8, z); }
    });
    piece(2.5, k => { for (const x of [-3, -1, 1, 3]) { k.rod([x, 0, 0], [x, 2.2, 0], 0.07, 'crane'); k.rod([x, 0, -1.2], [x, 1.9, 0], 0.05, 'crane'); } k.rod([-3.8, 0.62, 0], [3.8, 0.62, 0], 0.06, 'crane'); k.rod([-3.8, 2.1, 0], [3.8, 2.1, 0], 0.06, 'crane'); });
    return list;
  }

  // Lattice beam along +y or +x, the way tower cranes are made.
  function lattice(k, from, length, size, axis, colour) {
    const at = (u, a, b) => axis === 'y' ? [from[0] + a, from[1] + u, from[2] + b] : [from[0] + u, from[1] + a, from[2] + b];
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(c => c.map(v => v * size / 2)), n = Math.round(Math.abs(length) / (size * 1.25)), step = length / n;
    for (const [a, b] of corners) k.rod(at(0, a, b), at(length, a, b), size * 0.06, colour);
    for (let i = 0; i < n; i++) corners.forEach(([a, b], j) => {
      const [c, d] = corners[(j + 1) % 4]; k.rod(at(i * step, a, b), at(i * step, c, d), size * 0.035, colour);
      k.rod(at((i + (j + i) % 2) * step, a, b), at((i + 1 - (j + i) % 2) * step, c, d), size * 0.035, colour);
    });
  }

  window.Site = class {
    /* Built in steps with a pause at each `yield`, so that it can be done little by little while the page is in use: call `step` until `steps` is gone.
       `finish` does the rest at once. */
    constructor(...all) { this.steps = this.raise(...all); this.step(); }
    step() { if (this.steps?.next().done) this.steps = null; }
    finish() { while (this.steps) this.step(); return this; }
    *raise(canvas, theme, text, still, ways = []) {
      const pal = K.paletteOf(theme), rnd = K.random(5), crane = 'crane';
      this.canvas = canvas; this.still = still; this.theme = theme;
      this.renderer = K.makeRenderer(canvas, K.small() ? 1024 : 2048);
      this.scene = new T.Scene(); this.scene.fog = new T.Fog(theme.horizon || theme.finale || theme.field, 50, 170);
      this.camera = new T.PerspectiveCamera(32, 1, 0.5, 260);
      yield;
      this.env = CAR.surroundings(this.renderer, theme); this.mirror = new K.Mirror(theme.wet || 0);
      yield;
      const shared = { uDir: { value: new T.Vector3(0, 1, 0) }, uCut: { value: 999 }, uTime: { value: 0 }, uInk: { value: K.rgb(theme.night || theme.ink) }, uHot: { value: K.rgb(theme.hot) } };
      K.tintShared(shared, theme);
      const city = { ...shared, uPower: { value: 1 } }, home = this.home = { ...shared, uPower: { value: 0 } };
      const solid = (m, u, live) => { const o = new T.Mesh(K.solidOf(m), K.cutMaterial(u, { env: this.env })); K.cutShadow(o, u); o.receiveShadow = true; (live || this.scene).add(o); return o; };
      this.shared = shared;

      // The sky is part of the scene here, because the camera flies all the way round.
      const linear = c => { const k = new T.Color(c); return new T.Vector3(k.r, k.g, k.b); };
      this.sky = new T.Mesh(new T.SphereGeometry(220, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uTop: { value: linear(theme.finale || theme.accent) }, uLow: { value: linear(theme.horizon || theme.finale || theme.field) }, uStars: { value: theme.dark ? 1 : 0 } },
        vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform vec3 uTop, uLow; uniform float uStars; varying vec3 p;
          float hash(vec3 q){ return fract(sin(dot(q, vec3(41.3, 289.1, 97.7))) * 43758.5); }
          void main(){ vec3 d = normalize(p); float h = max(d.y, 0.); vec3 c = mix(uLow, uTop, pow(min(1., h * 1.9), .6));
            vec3 q = d * 90., cell = floor(q); float s = hash(cell); c += uStars * step(.985, s) * (1. - smoothstep(.06, .2, length(fract(q) - .5))) * smoothstep(.08, .4, h) * (.35 + hash(cell + 3.) * .8);
            gl_FragColor = vec4(c, 1.);
            #include <colorspace_fragment>
          }` }));
      this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.scene.add(this.sky);

      // Surroundings: road, kerbs, lamps, trees, skyline
      const all = { pos: [], nor: [], col: [], edges: [], mat: [], runs: [] }, put = (parts, x = 0, z = 0) => { const m = K.compile(parts, pal, x, z); for (const k in all) for (const v of m[k]) all[k].push(v); };
      // The cranes are made of hundreds of small bars, so they are put together a handful at a time.
      const slowly = function* (parts) { const m = { pos: [], nor: [], col: [], edges: [], mat: [], runs: [] }; for (let i = 0; i < parts.length; i += 40) { const some = K.compile(parts.slice(i, i + 40), pal); for (const k in m) for (const v of some[k]) m[k].push(v); yield; } return m; };
      const lamps = [];
      for (const x of [-18, -5.6, 7.4, 20]) { put(scenery.lamp(), x, 5); lamps.push([x, 4.32, 6.05]); }
      for (const [x, z, s] of [[-21, -2, 1.3], [10.5, 1.5, 1.25], [15, -4, 1.6], [20, 1, 1.2], [26, -3, 1.7], [12, -9, 1.5]]) put(scenery.acacia(s), x, z);
      // City blocks all the way round, further off behind the last camera position
      let blocks = 0;
      for (let a = 0; a < 360; a += 4.6 + rnd() * 2.6) for (const ring of [0, 1]) {
        if (++blocks % 16 === 0) yield;
        const front = Math.cos(a * Math.PI / 180) > 0.45, r = (front ? 92 : 50) + ring * 15 + rnd() * 9, w = 5 + rnd() * 5;
        put(scenery.far(w, 6 + ring * 5 + rnd() * rnd() * 24).map(p => { p.g.scale(1, 1, 2.4); return p; }), Math.sin(a * Math.PI / 180) * r, Math.cos(a * Math.PI / 180) * r);
      }
      yield;
      put([ROAD - 3.04, ROAD + 3.04].map(z => ({ g: new T.BoxGeometry(240, 0.14, 0.26).translate(0, 0.07, z), c: 'stone' })));
      // Left on site: steel beams and traffic cones
      const yard = kit();
      for (let i = 0; i < 5; i++) yard.box(4.6, 0.22, 0.24, i % 2 ? 'accent' : 'stone', -7.2 + (i % 2) * 0.1, (i >> 1) * 0.24, 2.6 + (i % 2) * 0.36);
      for (const x of [-9.6, -8.2, 6.3]) { yard.box(0.5, 0.05, 0.5, 'dark', x, 0, 4.9); yard.cyl(0.19, 0.62, 'car', x, 0.05, 4.9, 16, 0.04); yard.cyl(0.135, 0.12, 'paper', x, 0.28, 4.9, 16, 0.11); }
      put(yard.parts); yield; solid(all, city); yield;
      const base = kit(); base.box(3, 0.5, 3, 'stone', MAST[0], 0, MAST[1]); lattice(base, [MAST[0], 0.5, MAST[1]], JIB - 0.5, 1.3, 'y', crane); yield; solid(yield* slowly(base.parts), city);

      yield;
      const ground = new T.Mesh(new T.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), K.cutMaterial(city, { ground: theme.ground, mirror: this.mirror }));
      const road = new T.Mesh(new T.PlaneGeometry(500, 5.8).rotateX(-Math.PI / 2).translate(0, 0.02, ROAD), K.cutMaterial(city, { ground: theme.road, mirror: this.mirror, road: [ROAD, 2.9] }));
      ground.receiveShadow = road.receiveShadow = true; this.scene.add(ground, road); this.flat = [ground, road];

      // Upper crane: turns as one, with a trolley running along the jib
      const top = kit(); lattice(top, [-8, 0.9, 0], 32, 0.95, 'x', crane);
      top.box(1.9, 1.5, 1.6, 'dark', 0, -0.4, 0); top.box(1.4, 1, 0.1, 'glass', 0.6, -0.3, 1.2); top.box(1.5, 1.4, 1.1, crane, 0.6, -0.5, 0.75);
      top.box(2.6, 1.9, 1.5, 'stone', -7, 0.2, 0); top.rod([0, 1.4, 0], [0, 5, 0], 0.12, crane); top.rod([0, 5, 0], [15, 1.4, 0], 0.05, crane); top.rod([0, 5, 0], [-7.4, 1.4, 0], 0.05, crane); top.rod([0, 5, 0], [8, 1.4, 0], 0.05, crane);
      this.jib = new T.Group(); this.jib.position.set(MAST[0], JIB, MAST[1]); this.scene.add(this.jib); yield; solid(yield* slowly(top.parts), city, this.jib);
      yield; const metal = this.metal = new T.MeshStandardMaterial({ color: theme.buildings.dark, roughness: 0.4, metalness: 0.6, envMap: this.env });
      this.trolley = new T.Mesh(new T.BoxGeometry(1.1, 0.35, 1.2), metal); this.trolley.position.y = 0.3; this.jib.add(this.trolley);
      this.cable = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1, 6).translate(0, -0.5, 0), metal);
      this.hook = new T.Mesh(new T.BoxGeometry(0.5, 0.7, 0.36), metal); this.hook.castShadow = true;
      const sling = []; for (const x of [-1, 1]) for (const z of [-1, 1]) sling.push(0, 2.2, 0, x * W * 0.4, 0, z * D * 0.4);
      const slingMesh = new T.Group(), up = new T.Vector3(0, 1, 0);
      for (let i = 0; i < sling.length; i += 6) { const a = new T.Vector3(...sling.slice(i, i + 3)), b = new T.Vector3(...sling.slice(i + 3, i + 6)), d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, d.length(), 5), metal); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(up, d.normalize()); slingMesh.add(o); }
      this.sling = slingMesh; this.scene.add(this.cable, this.hook, this.sling);

      yield;
      // The floors themselves, and the blueprint they are lowered into
      const plan = []; let y = 0;
      this.floors = []; const list = pieces();
      for (const [i, p] of list.entries()) {
        yield;
        const m = K.compile(p.parts, pal), g = new T.Group(); this.scene.add(g);
        for (let j = 2; j < m.mat.length; j += 3) m.mat[j] = (m.mat[j] + i * 0.2137) % 1;
        solid(m, home, g);
        for (let j = 0; j < m.edges.length; j += 3) plan.push(m.edges[j], m.edges[j + 1] + y, m.edges[j + 2] + (i === list.length - 1 ? D / 2 - 0.4 : 0));
        const f = { g, y, z: i === list.length - 1 ? D / 2 - 0.4 : 0, height: p.height }; y += p.height; this.floors.push(f);
      }
      yield;
      this.total = y; this.roof = this.floors[this.floors.length - 2].y;
      this.planCut = { value: 0 };
      this.plan = new T.LineSegments(K.linesOf({ edges: plan }), K.lineMaterial({ ...shared, uCut: this.planCut }, K.rgb(theme.plan || theme.line))); this.scene.add(this.plan);

      // A line of light runs round each joint as a piece lands
      const weld = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
      this.weld = new T.Group(); this.scene.add(this.weld);
      for (const s of [-1, 1]) { this.weld.add(new T.Mesh(new T.BoxGeometry(W + 0.7, 0.13, 0.13).translate(0, 0, s * (D / 2 + 0.3)), weld), new T.Mesh(new T.BoxGeometry(0.13, 0.13, D + 0.7).translate(s * (W / 2 + 0.3), 0, 0), weld)); }

      // The sign on the roof, one solid letter at a time
      this.sign = new T.Group(); this.sign.position.set(0, 0.35, 0.62); this.floors[this.floors.length - 1].g.add(this.sign);
      this.text = text; document.fonts?.load('800 40px Archivo').then(() => this.write());

      yield;
      // By day the lamps are there but off.
      this.glow = [K.halos(lamps, city, '#ffffff', 3.2), K.pools(lamps, city, '#ffffff', 3.6)]; this.scene.add(...this.glow);
      this.lamps = lamps.map(([x, ly, z]) => { const l = new T.PointLight('#ffffff', 0, 13, 1.7); l.position.set(x, ly - 0.3, z); this.scene.add(l); return l; });
      this.door = new T.PointLight('#ffffff', 0, 16, 1.5); this.door.position.set(0, 2, D / 2 + 2.4); this.scene.add(this.door);
      this.sun = K.makeSun(this.scene, K.small() ? 1024 : 2048, 30, theme.light); this.sun.position.set(-20, 34, 32);
      // The car has a light in its boot. While the car isn't there this one takes its place, because with another number of lights every surface has to be compiled again.
      this.standIn = new T.PointLight('#ffffff', 0, 7, 1.6); this.scene.add(this.standIn);
      this.time = 0; this.whole = false; this.plans = { city, rnd, ways }; this.tint(theme); yield; this.resize(); yield; yield* K.compiling(this); K.prepare(this);
    }

    /* The second half, once the building can be seen: the car, what it brings and the computer upstairs. None of it shows before the sign is lit (START),
       and the story waits there until `whole`. In steps as well; js/main.js goes through them. */
    *furnish() {
      const { scene, renderer, camera, shared, theme } = this, { city, rnd, ways } = this.plans;
      CAR.studio(renderer); yield; CAR.shapes(); yield;
      const lineMat = this.lineMat = K.lineMaterial({ ...shared, uCut: { value: 999 } }, K.rgb(theme.line));
      const car = yield* CAR.raise(city, theme, CAR.studio(renderer), lineMat, true); car.visible = car.lines.visible = false; car.position.z = ROAD + 1.2; yield;
      const leap = new Leap(car, rnd); yield;
      const contacts = new Contacts(ways, { from: new T.Vector3(BOOT[0] + 0.42, 0.86, BOOT[1]), wait: new T.Vector3(BOOT[0] - 0.75, 3.15, BOOT[1]), room: this.floors[FLOORS], wall: -D / 2 + 0.475, env: this.env, shared, title: window.PORTFOLIO?.boardTitle || 'Contact', name: window.PORTFOLIO?.name || 'Dev' });
      yield; const desk = contacts.computer.g, late = [car, leap.group, contacts.group, desk], list = []; desk.visible = false;
      Object.assign(this, { car, leap, contacts }); scene.add(car, leap.group, contacts.group); K.nearFirst(this); this.furnished(this.theme); yield;
      if (this.theme !== theme) { this.recolour(this.theme); yield; }
      this.frame(); yield;
      // Compile a few at a time, wait until the browser is done with them, then draw each once on a single point of the picture.
      for (const g of late) g.traverse(o => { if (o.material && !list.includes(o)) list.push(o); });
      for (let i = 0; i < list.length; i++) { renderer.compile(list[i], camera, scene); if (i % 8 === 7) yield; }
      yield; while (!renderer.info.programs.every(p => p.isReady())) yield;
      const mine = new Set(list);
      for (let i = 0; i < list.length; i += 20) {
        const part = new Set(list.slice(i, i + 20)), shown = [...late, this.floors[FLOORS].g], was = shown.map(g => g.visible), kept = [];
        scene.traverse(o => { if (!o.geometry) return; kept.push([o, o.layers.mask, o.frustumCulled]); if (part.has(o)) o.frustumCulled = false; else o.layers.mask = 0; });
        for (const g of shown) g.visible = true; this.standIn.visible = false;
        renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); renderer.setViewport(0, 0, 1, 1); renderer.render(scene, camera);
        renderer.setScissorTest(false); renderer.setViewport(0, 0, this.w, this.h);
        shown.forEach((g, j) => { g.visible = was[j]; }); this.standIn.visible = true; for (const [o, mask, culled] of kept) { o.layers.mask = mask; o.frustumCulled = culled; } this.beat = -1; yield;
      }
      desk.visible = true; this.whole = true;
    }
    furnished(theme) { if (!this.car) return; this.lineMat.uniforms.uColor.value.copy(K.rgb(theme.line)); this.car.recolour(theme); this.contacts.tint(theme); this.leap.tint(theme); }

    recolour(theme) { K.tintShared(this.shared, theme); K.recolour(this, theme, theme.wet || 0); this.tint(theme); }

    // Everything here whose colour isn't handled by K.recolour.
    tint(theme) {
      const warm = theme.warm || '#ffffff', dark = !!theme.dark, sky = this.sky.material.uniforms, weld = this.weld.children[0].material, [ground, road] = this.flat;
      const low = theme.horizon || theme.finale || theme.field, linear = (v, c) => { const k = new T.Color(c); v.set(k.r, k.g, k.b); };
      this.scene.fog.color.set(low); linear(sky.uTop.value, theme.finale || theme.accent); linear(sky.uLow.value, low); sky.uStars.value = dark ? 1 : 0;
      ground.material.color.set(theme.ground); road.material.color.set(theme.road); this.metal.color.set(theme.buildings.dark);
      this.plan.material.uniforms.uColor.value.copy(K.rgb(theme.plan || theme.line));
      weld.color.set(dark ? warm : theme.accent); weld.blending = dark ? T.AdditiveBlending : 1;
      for (const o of this.glow) { o.visible = dark; o.material.uniforms.uColor.value.set(warm); }
      for (const l of this.lamps) { l.color.set(warm); l.intensity = dark ? 30 : 0; }
      this.door.color.set(warm); this.furnished(theme); this.write();
    }

    // Lettering with depth: each letter is a lit face on a stack of darker copies. Letters are drawn once, on small canvases.
    write() {
      const { text, theme } = this, font = '900 200px Archivo, "Arial Narrow", Arial, sans-serif', tint = theme.sign || theme.warm || '#ffffff', H = 2.35, K = H / 168, PAD = 56;
      this.sign.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); this.sign.clear(); this.letters = [];
      const probe = document.createElement('canvas').getContext('2d'); probe.font = font;
      const gap = 14, wide = [...text].map(c => probe.measureText(c).width), total = wide.reduce((s, w) => s + w + gap, -gap), fit = Math.min(1, 8.4 / (total * K)); let x = -total / 2;
      for (const [i, ch] of [...text].entries()) {
        const w = wide[i], middle = x + w / 2; x += w + gap; if (!ch.trim()) continue;
        const draw = paint => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.ceil(w) + PAD * 2; c.height = 168 + PAD * 2; g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; paint(g, c.width / 2, PAD + 156); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
        const face = draw((g, a, b) => { g.fillStyle = '#fff'; g.fillText(ch, a, b); }), glow = draw((g, a, b) => { if (!theme.sign) { g.shadowColor = tint; g.shadowBlur = 44; g.fillStyle = tint; g.fillText(ch, a, b); g.shadowBlur = 20; g.fillText(ch, a, b); } g.shadowBlur = 0; g.fillStyle = theme.sign || '#fff6e6'; g.fillText(ch, a, b); g.lineWidth = 5; g.strokeStyle = theme.sign ? '#ffffff' : tint; g.globalAlpha = .55; g.strokeText(ch, a, b); });
        const letter = new T.Group(), sheet = new T.PlaneGeometry((Math.ceil(w) + PAD * 2) * K * fit, (168 + PAD * 2) * K * fit).translate(0, H * fit / 2, 0); letter.position.x = middle * K * fit;
        const edge = new T.MeshBasicMaterial({ map: face, alphaTest: .5, side: T.DoubleSide, color: new T.Color(tint).lerp(new T.Color(theme.night || theme.ink), theme.dark ? .62 : .45) }), dull = new T.MeshBasicMaterial({ map: face.clone(), alphaTest: .5, side: T.DoubleSide, color: new T.Color(theme.buildings.support) });
        dull.map.needsUpdate = true;
        const stack = new T.Group(); for (let d = 1; d <= 9; d++) { const o = new T.Mesh(sheet, edge); o.position.z = -d * .045; stack.add(o); } letter.add(...CAR.parts.weld(stack).children);
        letter.add(new T.Mesh(sheet, dull)); const lit = new T.Mesh(sheet, new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false })); lit.position.z = .012; lit.renderOrder = 2; letter.add(lit);
        this.sign.add(letter); this.letters.push({ letter, lit, edge, tone: edge.color.clone(), x: letter.position.x });
      }
    }

    resize() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
      const ratio = this.renderer.getPixelRatio(); this.w = w; this.h = h;
      this.renderer.setSize(w, h, false); this.mirror.resize(w * ratio, h * ratio); this.beat = this.turn = -1;
      this.glow[0].material.uniforms.uScale.value = h * ratio; this.frame();
    }
    // Everything that depends on the shape of the window
    frame() {
      const { w, h } = this, pixels = h * this.renderer.getPixelRatio(); if (!w) return; this.contacts?.resize(pixels); this.leap?.resize(pixels);
      this.camera.aspect = w / h; this.tall = w / h < 0.9;
      // Tall, narrow screens need the camera further back. Close to the car it stays where it is and uses a wider lens.
      const far = this.tall ? 1.36 : clamp(1.72 / this.camera.aspect, 1, 1.5), air = t => ease(span(t, 0.75, 0.785)) * (1 - ease(span(t, 0.885, 0.925))), near = t => Math.max(air(t), ease(span(t, 0.935, 0.98)) * (1 - ease(span(t, 1.44, 1.56))));
      // In the top room it steps back until the whole desk fits. A phone is too narrow for that: there the computer's screen fills the width, seen from in front of the window.
      const pc = this.contacts?.computer || { x: 0, z: -2.6, width: 3, enlarge() {} }, reach = pc.z + pc.width / .88 / (2 * Math.tan(23 * Math.PI / 180) * this.camera.aspect); this.middle = this.tall ? pc.x : 0; pc.enlarge(this.tall || h < 500);
      const inside = t => ease(span(t, 1.8, 2)), back = this.tall ? reach / 3.3 : (6.95 * Math.max(far, 1.72 / this.camera.aspect) - 2.7) / 3.3 * (this.still ? 1.16 : 1);
      const fit = [0, 0, t => { const wide = this.tall ? 0.42 * (ease(span(t, 0.6, 0.65)) * (1 - ease(span(t, 0.94, 0.98)))) * (1 - air(t)) : 0, k = far + wide + (1 - far) * near(t); // room for the whole sign, and for the car side on
         return k + (back - k) * inside(t); }, 0, 0, 0, 0, t => 1 + ((this.tall ? 1.7 : far) - 1) * near(t)];
      this.fly = [1, 2, 3, 4, 5, 6, 7].map(i => CAR.curve(FLIGHT.map(s => [s[0], s[i] * (fit[i] ? fit[i](s[0]) : 1)])));
    }

    // Phones draw with fewer points than they have, to keep up with the flight. Once the camera rests on the computer hardly anything moves,
    // so then every letter is drawn sharply, but only on every second frame (`pace`). `usual` is the number of points to go back to.
    crisp(on) {
      on = on && SCENE.kit.load.touch; if (on === !!this.usual) return;
      this.best = this.best || Math.min(devicePixelRatio || 1, 2); this.pace = this.pace || (SCENE.kit.load.slow ? 1 : 2);
      const now = this.renderer.getPixelRatio(); if (on && now >= this.best) return;
      this.points(on ? this.best : this.usual); this.usual = on ? now : 0;
    }
    points(ratio) { this.renderer.setPixelRatio(ratio); this.glow[0].material.uniforms.uScale.value = this.h * ratio; this.contacts.resize(this.h * ratio); this.turn = -1; }
    // Still too much: draw less often, then with somewhat fewer points, but never so few that the words blur.
    relax() { if (this.pace < 3) this.pace++; else if (this.best > 1.5) this.points(this.best = Math.max(1.5, this.best * .85)); }

    // How far the story has come, from 0 to END, at a scroll position from 0 to 1.
    static at(scroll) { return scroll * END; }
    /* How far the story is, from 0 to 1, with the page scrolled to `at` (0 to 1). `s` keeps { t, played } between calls.
       `dt` is the smoothed frame time, `real` the true one. `hurry` is for the menu, which doesn't linger. */
    static follow(s, at, dt, real, hurry) {
      const start = START, end = at > .985;
      if (s.t === undefined || (s.played && at < .5)) { s.played = end ? LONG : 0; s.t = end ? END : at * start; } // opened here, or jumped away
      else if (s.played || (end && s.t >= start)) {
        // Scrolling back up winds it back, quicker than it came. A small nudge doesn't.
        s.played = clamp(s.played + real * (at > .95 ? (hurry ? 5.4 : 1) : -4.2), 0, LONG); s.t = play(s.played);
      } else {
        const goal = end ? start + .05 : at * start, next = Math.min(start, Math.abs(goal - s.t) > .9 ? goal : s.t + (goal - s.t) * (1 - Math.exp(-dt * 7)));
        s.t = next;
      }
      return s.t / END;
    }
    // Black bars above and below, as in the cinema, while the car is in the air. From 0 to 1.
    static film(t) { return ease(span(t, START + 0.002, 0.75)) * (1 - ease(span(t, 0.95, 1.03))); }
    // Where the link for each contact belongs on the screen.
    place(i) { return this.contacts.place(i, this.camera, this.w, this.h); }

    update(scroll, dt) {
      const t = Site.at(scroll); if (dt || this.still) this.crisp(t > END - 0.004);
      if (this.usual) { if (++this.turn % this.pace) { this.spare = (this.spare || 0) + dt; return; } dt += this.spare || 0; } this.spare = 0;
      this.time += dt; this.shared.uTime.value = this.time;
      const { floors } = this, n = floors.length, [turn, away, height, tx, ty, tz, lens] = this.fly.map(f => f(t));
      const round = turn * Math.PI / 180, drift = this.still ? 0 : 0.12 * Math.sin(Math.PI * span(t, 0, 0.9));
      this.camera.position.set(Math.sin(round) * away + Math.sin(this.time * 0.7) * drift, height + Math.sin(this.time * 0.9 + 1) * drift, Math.cos(round) * away);
      const beside = this.middle * ease(span(t, 1.8, 1.97)); this.camera.position.x += beside;
      // It follows the light down, then the car, a moment behind them. The landing shakes it.
      const eye = this.still ? 0 : ease(span(t, 0.722, 0.75)) * (1 - ease(span(t, 0.9, 0.985))), jolt = this.still ? 0 : Leap.shock(t), seen = Leap.place(t - 0.004, this.seen = this.seen || new T.Vector3());
      this.camera.position.x += Math.sin(t * 1150) * 0.14 * jolt; this.camera.position.y += Math.sin(t * 1500 + 1) * 0.3 * jolt;
      this.camera.lookAt(tx + beside + (seen.x - tx) * eye, ty + (seen.y - ty) * eye, tz + (seen.z - tz) * eye);
      this.camera.rotateZ(this.still ? 0 : 0.17 * Math.sin(Math.PI * span(t, 0.724, 0.79)) + 0.05 * Math.sin(Math.PI * span(t, 0.8, 0.885)) + Math.sin(t * 980) * 0.02 * jolt); this.camera.fov = lens + (this.still ? 0 : 10 * Math.sin(Math.PI * span(t, 0.728, 0.795)) ); this.sky.position.set(this.camera.position.x, 0, this.camera.position.z);
      // Make room for the words as they arrive.
      const aside = ease(span(t, 1.76, 1.96));
      this.camera.setViewOffset(this.w, this.h, this.tall ? 0 : -this.w * 0.21 * aside, this.tall ? this.h * 0.095 * aside : 0, this.w, this.h);

      // One slot per piece: swing back to the yard, hoist, slew across, lower.
      const work = span(t, ...BUILD) * n, now = Math.min(n - 1, Math.floor(work)), q = work >= n ? 1 : work - now;
      const polar = (x, z) => [Math.atan2(z - MAST[1], x - MAST[0]), Math.hypot(x - MAST[0], z - MAST[1])];
      const f = floors[now], home = polar(0, f.z), yard = polar(...YARD), cruise = this.total + 1.4;
      const fetch = now ? ease(span(q, 0, 0.24)) : 1, carry = ease(span(q, 0.36, 0.74)), slew = q < 0.24 ? 1 - fetch : carry;
      const angle = yard[0] + (home[0] - yard[0]) * slew, reach = yard[1] + (home[1] - yard[1]) * slew;
      const x = MAST[0] + Math.cos(angle) * reach, z = MAST[1] + Math.sin(angle) * reach;
      const lift = ease(span(q, 0.24, 0.42)), drop = ease(span(q, 0.7, 0.97)), high = Math.max(f.y + 2.2, Math.min(cruise, f.y + 5));
      const load = q < 0.24 ? 0 : lift * high + (f.y - high) * drop, sway = this.still ? 0 : Math.sin(this.time * 1.5) * 0.05 * (1 - drop) * lift;
      floors.forEach((o, j) => {
        o.g.visible = j < now || (j === now && (q > 0.12 || !now)); if (!o.g.visible) return;
        if (j < now || work >= n) { o.g.position.set(0, o.y, o.z); o.g.rotation.y = 0; o.g.scale.setScalar(1); }
        else { o.g.position.set(x + sway, load, z); o.g.rotation.y = (1 - carry) * -0.5 + sway * 0.3; const grow = now ? ease(span(q, 0.12, 0.24)) : 1; o.g.scale.set(1, Math.max(0.01, grow), 1); }
      });
      const done = work >= n, held = !done && q > 0.24 && q < 0.985, above = q < 0.24 ? (now ? floors[now - 1].y + floors[now - 1].height : 0) * (1 - fetch) + f.height * fetch : load + f.height;
      const rest = ease(span(t, BUILD[1], BUILD[1] + 0.1)), hookY = Math.min(JIB - 1.5, above + 2.5 + (done ? rest * 5 : q < 0.24 ? Math.sin(q / 0.24 * Math.PI) * 4 : 0));
      this.jib.rotation.y = -(angle - rest * 0.9); this.trolley.position.x = reach;
      const hx = MAST[0] + Math.cos(angle - rest * 0.9) * reach, hz = MAST[1] + Math.sin(angle - rest * 0.9) * reach;
      this.hook.position.set(hx + sway, hookY, hz); this.cable.position.set(hx + sway * 0.5, JIB + 0.3, hz); this.cable.scale.y = JIB + 0.3 - hookY;
      this.sling.visible = held; this.sling.position.set(hx + sway, hookY - 2.5, hz); this.sling.rotation.y = f.g.rotation.y;
      if (now === n - 1) this.sling.scale.set(0.8, 1, 0.1); else this.sling.scale.set(1, 1, 1);

      // Blueprint lines show only above what has been built.
      this.planCut.value = done ? 999 : q > 0.97 ? f.y + f.height * span(q, 0.97, 1) : f.y;
      this.plan.visible = !done; this.plan.material.uniforms.uAlpha.value = 0.75 * (1 - span(t, 0.5, BUILD[1]));
      const flash = now && !done ? 1 - span(q, 0, 0.3) : done ? 1 - span(t, BUILD[1], BUILD[1] + 0.03) : 0;
      this.weld.visible = flash > 0 && flash < 1; this.weld.position.y = done ? f.y : floors[Math.max(0, now - 1)].y; this.weld.children[0].material.opacity = flash; this.weld.scale.set(1 + (1 - flash) * 0.12, 1, 1 + (1 - flash) * 0.12);

      const power = this.still ? 1 : span(t, ...LIGHTS); this.home.uPower.value = power * (1 - 0.7 * jolt * (Math.sin(t * 900) > 0 ? 1 : 0.2)); // the lights blink when the car lands
      // The letters flicker on one after another, and each rises into place. The light rocks them as it leaves.
      const wake = this.still ? 0 : span(t, 0.715, 0.724) * Math.exp(-Math.max(0, t - 0.724) * 60);
      this.letters?.forEach((o, i, all) => {
        const step = (SIGN[1] - SIGN[0]) / (all.length + 1), k = this.still ? 1 : span(t, SIGN[0] + i * step, SIGN[0] + (i + 2) * step), on = k < 0.35 ? 0 : k > 0.85 ? 1 : Math.sin(k * 70) > 0 ? 1 : 0.15, q = k - 1, up = k <= 0 ? 0 : 1 + 2.7 * q * q * q + 1.7 * q * q;
        o.letter.visible = k > 0; o.letter.scale.set(1, Math.max(0.01, up), 1); o.letter.rotation.x = (1 - Math.min(1, up)) * -0.9 + wake * 0.2 * Math.sin(t * 420 + i * 0.9); o.letter.rotation.z = wake * 0.07 * Math.sin(t * 360 + i * 1.7);
        o.lit.material.opacity = on; o.edge.color.copy(o.tone).multiplyScalar(0.3 + 0.7 * on);
      });
      // One warm lamp: over the front door, then in the top room once the camera is on its way there.
      const upstairs = t > 1.5, room = floors[FLOORS];
      this.door.position.set(upstairs ? -3.9 : 0, upstairs ? room.y + 2.1 : 2, upstairs ? 2 : D / 2 + 2.4);
      this.door.intensity = upstairs ? (this.theme.dark ? 22 : 10) * ease(span(t, 1.55, 1.75)) : this.theme.dark ? 45 * power : 0;

      if (this.whole) this.leap.update(t, this.still); this.standIn.visible = !this.car?.visible;
      if (!this.still && Leap.falling(t)) { Leap.light(t, this.door.position); this.door.intensity = this.theme.dark ? 60 : 14; } // the falling light shines on the building
      const lit = this.still ? 0 : Leap.glow(t, this.below = this.below || new T.Vector3()); if (lit) { this.door.position.copy(this.below); this.door.intensity = (this.theme.dark ? 55 : 30) * lit; } // and this shows the underside of the car
      this.door.color.set(lit ? '#e2e8ff' : this.theme.warm || '#ffffff');

      if (this.whole) this.unload(t, dt, upstairs);

      const wet = this.mirror.wet > 0;
      if (wet && K.due(this)) this.mirror.draw(this.renderer, this.scene, this.camera, [...this.flat, this.plan, this.glow[1], ...(this.car ? [this.car.lights, this.car.shade, this.leap.group] : [])]);
      this.renderer.shadowMap.autoUpdate = !wet; this.renderer.render(this.scene, this.camera); this.renderer.shadowMap.autoUpdate = true;
    }

    // What happens at the back of the car, and on the desk upstairs
    unload(t, dt, upstairs) {
      // At the back of the car: light plays over the badge, then the lid goes up. It shuts again once they have gone.
      const shine = this.still ? 0 : span(t, SHINE[0], SHINE[1]) * (1 - span(t, SHINE[2], SHINE[3])), raise = span(t, ...OPEN);
      this.car.shine((this.time * 0.62) % 1.35, shine, this.time);
      this.car.open(this.still ? 0 : (1 - Math.pow(1 - raise, 3) + 0.05 * Math.sin(raise * Math.PI) * raise) * (1 - ease(span(t, ...SHUT))));

      this.camera.updateMatrixWorld();
      this.contacts.update(t >= OPEN[0], this.still ? 1 : span(t, ...RISE), this.still ? 9 : t - LAUNCH, dt, this.time, this.still, this.camera.position);

      // The desk upstairs only throws shadows once the camera is on its way in.
      if (upstairs !== this.near) { this.near = upstairs; this.contacts.computer.g.traverse(o => { o.userData.casts ??= o.castShadow; o.castShadow = upstairs && o.userData.casts; }); }
    }
  };
})();
