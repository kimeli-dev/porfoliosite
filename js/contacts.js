/* The ways to get in touch, as solid blocks in the closing scene. They are lying in the boot of the car when it opens,
   float out and wait above it, then wind up round the building one after another with a ribbon of light behind them,
   go in through the front of the top room and click into place on the screen of the computer there (js/computer.js).
   The real links lie on top of them (see js/main.js), so they can be clicked, tabbed to and read aloud. */
(function () {
  const T = THREE, { clamp, span, ease, kit: K } = SCENE;
  const PACKED = .46, HELD = .58, ALOFT = 1.8, STEPS = 220, FLY = .42, GAP = .035; // sizes in the boot, above it and in flight; points along a path, time in the air, time between take-offs
  const THIN = .24; // how thin they press themselves on the screen
  const additive = dark => dark ? T.AdditiveBlending : 1;

  // A flat square frame with round corners, `a` wide outside and `b` inside. `r` is the size of the corners.
  function frame(a, b, r) {
    const pos = [], index = [], n = 8, around = (w, c, i) => { const q = Math.floor(i / (n + 1)), t = (q + (i % (n + 1)) / n) * Math.PI / 2, h = w / 2 - c; return [(q === 0 || q === 3 ? h : -h) + Math.cos(t) * c, (q < 2 ? h : -h) + Math.sin(t) * c, 0]; };
    const all = 4 * (n + 1);
    for (let i = 0; i < all; i++) { pos.push(...around(a, r * a, i), ...around(b, r * a - (a - b) / 2, i)); const j = i * 2, k = (i + 1) % all * 2; index.push(j, k, j + 1, j + 1, k, k + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(index); return g;
  }

  // A box of size 1 with rounded edges and a whole picture on every side.
  function block(r = 0.2) {
    const at = [-.5, r * .7 - .5, r * .35 - .5, r - .5, 0, .5 - r, .5 - r * .35, .5 - r * .7, .5].sort((a, b) => a - b), n = at.length - 1;
    const g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, uv = g.attributes.uv, nor = g.attributes.normal, q = new T.Vector3(), c = new T.Vector3();
    const pick = v => at[Math.round((v + .5) * n)];
    for (let i = 0; i < p.count; i++) {
      q.set(pick(p.getX(i)), pick(p.getY(i)), pick(p.getZ(i))); c.copy(q).clampScalar(r - .5, .5 - r); q.sub(c).normalize();
      nor.setXYZ(i, q.x, q.y, q.z); p.setXYZ(i, c.x + q.x * r, c.y + q.y * r, c.z + q.z * r); uv.setXY(i, pick(uv.getX(i) - .5) + .5, pick(uv.getY(i) - .5) + .5);
    }
    return g;
  }

  // One side of a block: its colour, light falling on it from above, and the logo. `glow` is the same picture with only the parts that shine.
  function face(way, colour, glow) {
    const c = document.createElement('canvas'), n = c.width = c.height = 512, g = c.getContext('2d'), base = new T.Color(colour);
    const css = (l, s = 0) => '#' + base.clone().offsetHSL(0, s, l).getHexString();
    const fill = g.createLinearGradient(0, 0, n * .5, n);
    fill.addColorStop(0, css(glow ? -.06 : .15, .05)); fill.addColorStop(.55, css(glow ? -.16 : .01)); fill.addColorStop(1, css(glow ? -.22 : -.09)); g.fillStyle = fill; g.fillRect(0, 0, n, n);
    if (!glow) { g.shadowColor = css(-.24); g.shadowBlur = 26; g.shadowOffsetY = 12; }
    const size = n * .54; g.translate((n - size) / 2, (n - size) / 2); g.scale(size / 24, size / 24); g.fillStyle = '#fff'; g.fill(new Path2D(way.path));
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  window.Contacts = class {
    /* `from` is the floor of the boot of the car, `wait` the spot above it where they gather, `room` the top floor of the building and `wall` the z of its back wall. */
    constructor(ways, { from, wait, room, wall, env, shared, title = 'Contact', name = 'Dev' }) {
      this.group = new T.Group(); this.group.visible = false;
      const box = block(), n = ways.length, { uTime } = shared, always = { ...shared, uCut: { value: 999 } };
      this.gap = n > 1 ? Math.min(GAP, .08 / (n - 1)) : 0; this.v = new T.Vector3();

      // The screen they land on belongs to the room, so the crane lifts it in with the rest.
      const pc = this.computer = new Computer({ room: room.g, wall, env, shared, title, name, ways }), ROW = pc.seatY;
      const wide = this.wide = Math.min(1.14, (pc.usable + .25) / n); this.size = Math.min(.4, wide * .4); this.board = pc.screen; this.deep = pc.z; this.high = room.y + pc.y;

      this.items = ways.map((way, i) => {
        const u = { uTime, uHead: { value: 0 }, uTail: { value: .52 }, uFade: { value: 1 }, uDark: { value: 1 }, uColor: { value: new T.Vector3() }, uScale: { value: 800 } };
        const it = { way, u, i, side: i % 2 ? -1 : 1, seat: (i - (n - 1) / 2) * wide, home: new T.Vector3(pc.x + (i - (n - 1) / 2) * wide, this.high + ROW, this.deep + this.size * .17), over: 0, hover: false, land: 0,
          start: new T.Vector3(wait.x, wait.y, wait.z + (i - (n - 1) / 2) * 1.02), inside: new T.Vector3(from.x + [0, .07, -.03][i % 3], from.y + PACKED / 2, from.z + (i - (n - 1) / 2) * Math.min(.6, 1.7 / n)), askew: [.16, -.1, .24][i % 3] };
        it.mat = new T.MeshPhysicalMaterial({ roughness: .5, specularIntensity: .5, clearcoat: .2, clearcoatRoughness: .3, envMap: env, emissive: 0xffffff });
        it.box = new T.Mesh(box, it.mat); it.box.castShadow = true;
        // Glass over the logo once it is on the board: a bright edge, strongest at the top, and a streak of light that crosses the row now and then
        it.shine = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
          transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime, uLit: { value: 0 }, uOver: { value: 0 }, uLate: { value: i * .16 } },
          vertexShader: 'varying vec2 vP; void main(){ vP = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `uniform float uTime, uLit, uOver, uLate; varying vec2 vP;
            void main(){ vec2 q = abs(vP) - .28; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .2, px = fwidth(d) + 1e-4, inside = smoothstep(px, -px, d);
              float edge = smoothstep(.022 + px, .006, abs(d + .016)) * mix(.16, .8, smoothstep(-.35, .5, vP.y - vP.x * .5));
              float s = fract(uTime / 5.5 - uLate / 5.5) * 5.5 - .7, b = (vP.x + vP.y * .45) - s * 1.5 + .2, streak = exp(-b * b * 90.) * .42;
              float gloss = smoothstep(-.02, .5, vP.y + vP.x * vP.x * .5) * .13;
              gl_FragColor = vec4(vec3(1.), (edge + streak + gloss + uOver * .1) * inside * uLit); }`
        })); it.shine.position.z = .503; it.box.add(it.shine);

        // The path, and a ribbon along it that always faces the camera
        const path = [], pos = [], way2 = [], edge = [], index = [];
        for (let j = 0; j <= STEPS; j++) path.push(this.path(it, j / STEPS, new T.Vector3()));
        for (let j = 0; j <= STEPS; j++) {
          const a = path[Math.max(0, j - 1)], b = path[Math.min(STEPS, j + 1)];
          for (const s of [-1, 1]) { pos.push(...path[j].toArray()); way2.push(b.x - a.x, b.y - a.y, b.z - a.z); edge.push(s, j / STEPS); }
          if (j < STEPS) { const k = j * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
        }
        const set = data => { const g = new T.BufferGeometry(); for (const k in data) g.setAttribute(k, new T.BufferAttribute(new Float32Array(data[k][0]), data[k][1])); return g; };
        const strip = set({ position: [pos, 3], along: [way2, 3], edge: [edge, 2] }); strip.setIndex(index);
        it.ribbon = new T.Mesh(strip, new T.ShaderMaterial({
          transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u,
          vertexShader: `attribute vec3 along; attribute vec2 edge; uniform float uHead, uTail; varying float vS, vB, vNear;
            void main(){ vB = (uHead - edge.y) / uTail; vS = edge.x; float w = .62 * pow(clamp(1. - vB, 0., 1.), .7) * smoothstep(-.02, .06, vB);
              vec4 p = modelViewMatrix * vec4(position, 1.); vNear = smoothstep(3., 9., -p.z); vec3 t = normalize((modelViewMatrix * vec4(along, 0.)).xyz + 1e-5), s = cross(t, normalize(p.xyz));
              p.xyz += s / max(length(s), .25) * edge.x * w; gl_Position = projectionMatrix * p; }`,
          fragmentShader: `uniform vec3 uColor; uniform float uFade, uDark, uTime; varying float vS, vB, vNear;
            void main(){ if (vB < 0. || vB > 1.) discard; float a = 1. - abs(vS), core = smoothstep(.62, 1., a), fade = pow(1. - vB, 1.5);
              float silk = .72 + .28 * sin(vS * 9. + vB * 26. - uTime * 5.);
              gl_FragColor = vec4(mix(uColor, vec3(1.), core * mix(.35, .85, uDark) * fade), (pow(a, 1.6) * .7 * silk + core * .7) * mix(1., 1.25, uDark) * fade * uFade * vNear); }`
        }));

        // Sparks shaken off along the way, which sink slowly
        const dots = [], born = [], rnd = K.random(31 + i * 7);
        for (let j = 0; j < 240; j++) { const k = rnd(), p = path[Math.round(k * STEPS)]; dots.push(p.x + (rnd() - .5) * 1.5, p.y + (rnd() - .5) * 1.5, p.z + (rnd() - .5) * 1.5); born.push(k, rnd()); }
        it.sparks = new T.Points(set({ position: [dots, 3], born: [born, 2] }), new T.ShaderMaterial({
          transparent: true, depthWrite: false, uniforms: u,
          vertexShader: `attribute vec2 born; uniform float uHead, uTail, uTime, uScale; varying float vA, vR;
            void main(){ float b = (uHead - born.x) / (uTail * 1.7); vR = born.y; vec3 q = position; q.y -= max(b, 0.) * (1. + 3. * born.y); q.x += sin(uTime + born.y * 40.) * .2;
              vA = step(0., b) * smoothstep(0., .05, b) * max(0., 1. - b) * (.45 + .55 * sin(uTime * (3. + 5. * born.y) + born.y * 60.));
              vec4 p = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * p; vA *= smoothstep(2., 6., -p.z); gl_PointSize = (.2 + .3 * born.y) * uScale / max(-p.z, 1.); }`,
          fragmentShader: `uniform vec3 uColor; uniform float uFade, uDark; varying float vA, vR;
            void main(){ float d = length(gl_PointCoord - .5) * 2., a = (pow(max(0., 1. - d), 2.) + exp(-d * 9.)) * vA * uFade; if (a < .01) discard; gl_FragColor = vec4(mix(uColor, vec3(1.), vR * .7 * uDark), min(a, 1.)); }`
        }));

        // Its place on the board: a frame of light, and a glow that spills onto the glass around it
        it.socket = new T.Mesh(frame(this.size * 1.27, this.size * 1.225, .26), new T.MeshBasicMaterial({ transparent: true, fog: false, side: T.DoubleSide })); it.socket.position.set(it.seat, ROW, .012);
        it.spill = new T.Mesh(new T.PlaneGeometry(this.size * 3, this.size * 3), new T.ShaderMaterial({
          transparent: true, depthWrite: false, uniforms: { uColor: u.uColor, uLit: { value: 0 }, uDark: u.uDark },
          vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: 'uniform vec3 uColor; uniform float uLit, uDark; varying vec2 vP; void main(){ gl_FragColor = vec4(uColor, pow(max(0., 1. - length(vP)), 1.6) * uLit * mix(.5, .8, uDark)); }'
        })); it.spill.position.set(it.seat, ROW, .006);
        this.board.add(it.socket, it.spill);
        // and one more frame that spreads out at the moment it arrives
        it.ring = new T.Mesh(frame(1.04, 1, .26), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide }));
        it.ring.position.set(it.seat, ROW, .02); this.board.add(it.ring);
        it.halo = K.halos([[0, 0, 0]], always, '#ffffff', 5);
        this.group.add(it.box, it.ribbon, it.sparks, it.halo); return it;
      });
      this.group.traverse(o => { o.frustumCulled = false; });
    }

    // Where a block is at moment k of its flight. Once round the building as it climbs, the way the camera goes, then straight in at the front of the top room.
    path(it, k, out) {
      const from = it.start, round = ease(span(k, 0, .8)), climb = ease(span(k, 0, .76)), enter = ease(span(k, .66, 1));
      const a = Math.atan2(from.x, from.z) * (1 - round) - round * Math.PI * 2, far = Math.hypot(from.x, from.z) - 1.6 * climb;
      const y = from.y + (it.home.y - from.y) * climb + 1.1 * Math.sin(Math.PI * span(k, .1, .7)) * (it.i % 2 ? 1 : -.4); // not all at the same height
      return out.set(Math.sin(a) * far * (1 - enter) + it.home.x * enter, y, Math.cos(a) * far * (1 - enter) + it.home.z * enter);
    }

    tint(theme) {
      const dark = !!theme.dark; this.dark = dark;
      this.computer.tint(theme);
      for (const it of this.items) {
        const colour = getComputedStyle(it.way.el).getPropertyValue('--c').trim() || theme.accent, bright = new T.Color(colour).offsetHSL(0, .05, dark ? .22 : .04);
        it.mat.map?.dispose(); it.mat.emissiveMap?.dispose();
        it.mat.map = face(it.way, colour); it.mat.emissiveMap = face(it.way, colour, true); it.mat.needsUpdate = true;
        it.u.uColor.value.copy(K.rgb('#' + bright.getHexString())); it.u.uDark.value = dark ? 1 : 0;
        it.halo.material.uniforms.uColor.value.copy(bright); it.ring.material.color.copy(bright); it.socket.material.color.copy(bright);
        for (const o of [it.sparks]) o.material.blending = additive(dark); // light added to blue would turn the green ribbon cyan
      }
    }

    resize(pixels) { for (const it of this.items) it.u.uScale.value = pixels; for (const { halo } of this.items) halo.material.uniforms.uScale.value = pixels; }

    // `there` once the boot starts to open. `rise` from 0 to 1 brings them out of it. t runs from 0, all waiting above it, upwards. They face the camera at `eye`.
    update(there, rise, t, dt, time, still, eye) {
      this.computer.update(t, (this.items.length - 1) * this.gap + FLY + .02, dt, time, still, this.items.map(it => it.hover));
      this.group.visible = there; const look = Math.atan2(eye.x, eye.z);
      for (const it of this.items) {
        const raw = span(t, it.i * this.gap, it.i * this.gap + FLY), k = ease(raw), { box, u } = it, home = ease(span(k, .78, 1));
        it.land = raw;
        // Pointing at one makes it swell and come forward.
        const goal = it.hover ? 1 : 0; it.over = still ? goal : it.over + (goal - it.over) * (1 - Math.exp(-dt * 7));
        const lit = span(t, it.i * this.gap + FLY * .94, it.i * this.gap + FLY + .02);
        it.spill.material.uniforms.uLit.value = lit * (.85 + .15 * Math.sin(time * 1.6 + it.i * 1.9)) + it.over * .35; it.spill.visible = lit > 0;
        it.socket.material.opacity = .18 + .5 * lit + .32 * it.over;
        it.shine.material.uniforms.uLit.value = still ? 1 : lit; it.shine.material.uniforms.uOver.value = it.over; it.shine.visible = lit > 0;
        const wave = span(t, it.i * this.gap + FLY * .95, it.i * this.gap + FLY + .07); it.ring.visible = wave > 0 && wave < 1;
        it.ring.scale.setScalar(this.size * (1.27 + 1.2 * (1 - Math.pow(1 - wave, 3)))); it.ring.material.opacity = (1 - wave) * .9;
        if (!there) continue;

        this.path(it, k, box.position);
        // In the boot it lies still. Then out over the bumper, and up.
        const out = still ? 1 : ease(span(rise, it.i * .16, it.i * .16 + .64)), hang = still ? 0 : out * (1 - span(raw, 0, .06));
        if (out < 1) { const a = it.inside, c = it.start, q = 1 - out; box.position.set(q * q * a.x + 2 * q * out * (c.x - 1.1) + out * out * c.x, q * q * a.y + 2 * q * out * (a.y + .5) + out * out * c.y, q * q * a.z + 2 * q * out * c.z + out * out * c.z); }
        box.position.y += Math.sin(time * 1.7 + it.i * 1.3) * .07 * hang;
        box.position.z += it.over * .16 * home; box.position.y += still ? 0 : Math.sin(time * 1.3 + it.i * 1.1) * .012 * home;
        // Larger in the air, where it is far away, and the size of its place on the board by the time it is indoors. It lands with a small bounce.
        const size = PACKED + (HELD - PACKED) * out + (ALOFT - HELD) * ease(span(raw, 0, .22)) + (this.size - ALOFT) * ease(span(k, .55, .84));
        box.scale.setScalar(size * (1 + .13 * Math.sin(Math.PI * span(raw, .93, 1)) + it.over * .12)); box.scale.z *= 1 + (THIN - 1) * home;
        const here = Math.atan2(eye.x - box.position.x, eye.z - box.position.z), face = look + Math.atan2(Math.sin(here - look), Math.cos(here - look)) * (1 - span(k, 0, .5));
        const sway = Math.sin(time * 1.1 + it.i) * .16 * hang, free = (face - .42 + Math.PI * 2 * it.side + sway) * out + (it.askew - Math.PI / 2) * (1 - out); // in the boot the logo looks out at the back
        const turn = free + it.side * k * Math.PI * 2, rest = Math.round(turn / (Math.PI * 2)) * Math.PI * 2 + Math.sin(time * .7 + it.i * 2.1) * .05 * (still ? 0 : 1) + .12 * it.over;
        box.rotation.set((.16 * out * (1 - home)) + (1 - home) * k * Math.PI * 2, turn + (rest - turn) * home, 0, 'YXZ');
        it.mat.emissiveIntensity = this.dark ? .3 + .32 * out + .3 * it.over + .9 * (1 - home) * span(raw, 0, .12) : .05 + .12 * it.over;
        u.uHead.value = k; u.uFade.value = 1 - span(t, it.i * this.gap + FLY, it.i * this.gap + FLY + .05);
        it.ribbon.visible = it.sparks.visible = raw > 0 && u.uFade.value > 0;
        it.halo.position.copy(box.position); it.halo.visible = this.dark && raw > 0 && home < 1; it.halo.material.uniforms.uAlpha.value = .85 * (1 - home) * span(raw, 0, .1);
      }
    }

    // Where the link for block i belongs on the screen, how big it is, and whether it has arrived.
    place(i, camera, w, h) {
      const { box, land } = this.items[i], away = this.v.copy(box.position).distanceTo(camera.position), p = this.v.copy(box.position).project(camera);
      return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, size: box.scale.x * h / (2 * Math.tan(camera.fov * Math.PI / 360) * away), on: land > .97 };
    }
  };
})();
