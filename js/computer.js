/* The desktop computer in the top room: a wide screen, a glass-sided tower with lit fans, a keyboard and a mouse.
   The screen runs a terminal. It types a command, prints the heading in blocks, and the ways to get in touch land under it
   as the answer (js/contacts.js). Pointing at one of them types its command at the prompt. */
(function () {
  const T = THREE, { clamp, span, kit: K } = SCENE;
  const MONO = '"Cascadia Code", "Cascadia Mono", Consolas, Menlo, "SF Mono", "DejaVu Sans Mono", monospace';
  const AT = [-.64, 1.81, .44], SCREEN = [3.56, 2.2], DESK = .5; // the middle of the screen and its distance from the wall, its size, and the height of the desk
  const TOWER = [1.83, .6], CASE = [.64, 1.86, .9], TURN = .62; // the tower: x and distance from the wall, its size, and how far it is turned to show its side
  const ASK = .77, HEAD = .465, FOOT = -.87, LEFT = -1.5, LINE = .15; // heights on the screen of the command, the heading and the prompt; where lines start; the size of a line

  // Letters of five by seven blocks, one number per row
  const FONT = { A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 14],
    H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
    P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17],
    X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], ' ': [0, 0, 0, 0, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], '.': [0, 0, 0, 0, 0, 0, 4], "'": [4, 4, 0, 0, 0, 0, 0], '’': [4, 4, 0, 0, 0, 0, 0], '-': [0, 0, 0, 14, 0, 0, 0], '&': [12, 18, 20, 8, 21, 18, 13] };

  const picture = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext('2d')]; };
  // A flat slab with round corners, its front at z = 0.
  function slab(w, h, r, depth, bevel = .012) {
    const s = new T.Shape(), x = w / 2 - bevel, y = h / 2 - bevel;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    return new T.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -depth - bevel);
  }
  const PASS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

  window.Computer = class {
    constructor({ room, wall, env, shared, title, name, ways }) {
      const { uTime } = shared; this.title = title; this.ways = ways;
      this.user = name.trim().toLowerCase().split(/\s+/).slice(0, 2).join('@');
      this.command = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      this.colours = { uA: { value: new T.Vector3() }, uB: { value: new T.Vector3() }, uC: { value: new T.Vector3() }, uDark: { value: 1 } };
      this.seatY = -.17; this.usable = SCREEN[0] - .5; this.x = AT[0]; this.y = AT[1]; this.z = wall + AT[2];
      const all = this.g = new T.Group(); room.add(all);
      const shell = this.shell = new T.MeshPhysicalMaterial({ roughness: .38, metalness: .55, envMap: env, envMapIntensity: .8 });
      const black = new T.MeshPhysicalMaterial({ color: '#07060f', roughness: .3, metalness: .3, envMap: env, envMapIntensity: .6 });
      const add = (to, geometry, material, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geometry, material); m.position.set(x, y, z); if (material.isMeshPhysicalMaterial) m.castShadow = m.receiveShadow = true; to.add(m); return m; };
      const box = (to, w, h, d, material, x, y, z) => add(to, new T.BoxGeometry(w, h, d), material, x, y, z);
      const light = (fragment, uniforms = {}, more = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime, ...this.colours, ...uniforms }, vertexShader: PASS,
        fragmentShader: `uniform float uTime, uDark; uniform vec3 uA, uB, uC; varying vec2 vUv;
          vec3 cycle(float k){ k = fract(k) * 3.; return k < 1. ? mix(uA, uB, smoothstep(0., 1., k)) : k < 2. ? mix(uB, uC, smoothstep(0., 1., k - 1.)) : mix(uC, uA, smoothstep(0., 1., k - 2.)); }
          ${fragment}`, ...more });

      // The screen, with light from it on the wall behind and on the desk in front
      const s = this.screen = new T.Group(); s.position.set(this.x, this.y, this.z); all.add(s);
      const [w, h] = SCREEN; add(s, slab(w + .1, h + .1, .07, .07), black, 0, 0, -.012); add(s, slab(w * .62, h * .6, .12, .08), shell, 0, 0, -.09);
      this.back = add(s, new T.PlaneGeometry(w, h), light(`uniform sampler2D uMap; uniform float uOn;
        void main(){ vec3 c = texture2D(uMap, vUv).rgb; float sweep = exp(-pow((vUv.y - 1.2 + fract(uTime * .09) * 1.5) * 9., 2.));
          c += c * sweep * .22; c *= .97 + .03 * sin(vUv.y * 700.); vec2 e = min(vUv, 1. - vUv); c *= .82 + .18 * smoothstep(0., .12, min(e.x * 1.6, e.y));
          gl_FragColor = vec4(c * uOn, 1.);
          #include <colorspace_fragment>
        }`, { uMap: { value: null }, uOn: { value: 1 } }, { transparent: false, depthWrite: true }), 0, 0, .002);
      const soft = 'vec2 p = abs(vUv * 2. - 1.); float a = pow(max(0., 1. - p.x * p.x), 1.6) * pow(max(0., 1. - p.y * p.y), 1.6);';
      add(all, new T.PlaneGeometry(6.6, 3.1), light(`void main(){ ${soft} gl_FragColor = vec4(cycle(vUv.x * .35 + uTime * .03), a * mix(.28, .62, uDark)); }`), this.x + .3, 1.66, wall + .012);
      add(all, new T.PlaneGeometry(4.6, .98), light(`void main(){ ${soft} gl_FragColor = vec4(cycle(vUv.x * .35 + uTime * .03), a * mix(.12, .4, uDark)); }`), this.x, DESK + .004, wall + .62).rotation.x = -Math.PI / 2;

      // Its stand, and the desk: a top on two drawers, with a line of light under its edge
      box(all, .34, .5, .07, shell, this.x, DESK + .22, wall + .25); add(all, slab(1.15, .52, .1, .025), shell, this.x, DESK + .03, wall + .42).rotation.x = -Math.PI / 2;
      this.wood = new T.MeshPhysicalMaterial({ roughness: .45, metalness: .1, envMap: env, envMapIntensity: .5 });
      box(all, 5, .07, 1.2, this.wood, .02, DESK - .035, wall + .6); for (const x of [-1.88, 1.92]) box(all, 1, .31, .95, black, x, DESK - .225, wall + .5);
      add(all, new T.PlaneGeometry(4.96, .022), light('void main(){ gl_FragColor = vec4(mix(cycle(vUv.x * .8 - uTime * .08), vec3(1.), .25), 1.); }'), .02, DESK - .082, wall + 1.19);

      // Keyboard and mouse. The keys are one picture, lit from below.
      const board = new T.Group(); board.position.set(this.x - .05, DESK + .03, wall + .97); board.rotation.x = .07; all.add(board);
      box(board, 1.62, .05, .4, shell);
      add(board, new T.PlaneGeometry(1.56, .35), light(`void main(){ vec2 g = vec2(vUv.x * 15., vUv.y * 4.); float row = floor(g.y); if (row < 1. && g.x > 4. && g.x < 10.) g.x = 4.5 + clamp((g.x - 4.) / 6. - .5, -.46, .46) * .92 ; else if (row > 0.) g.x += mod(row, 2.) * .3;
          vec2 q = abs(fract(g) - .5); float key = 1. - smoothstep(.36, .43, max(q.x, q.y)); vec3 c = cycle(vUv.x * .7 - uTime * .12);
          float press = pow(max(0., sin(uTime * 2. + floor(g.x) * 12.9 + row * 78.2)), 24.);
          gl_FragColor = vec4(mix(c * 1.1, mix(vec3(.045, .04, .1), c, .12 + .5 * press), key), 1.); }`, {}, { transparent: false, depthWrite: true }), 0, .027).rotation.x = -Math.PI / 2;
      const mouse = add(all, new T.SphereGeometry(.1, 20, 12), shell, this.x + 1.12, DESK + .02, wall + .99); mouse.scale.set(.8, .55, 1.3);

      // The tower: an open frame with glass on one side, parts inside and three fans in front
      const [cw, ch, cd] = CASE, t = this.tower = new T.Group(); t.position.set(TOWER[0], DESK + .05 + ch / 2, wall + TOWER[1]); t.rotation.y = TURN; all.add(t);
      const inside = new T.MeshPhysicalMaterial({ color: '#1d1a40', roughness: .45, metalness: .4, envMap: env, envMapIntensity: .7 });
      for (const y of [-1, 1]) { box(t, cw, .05, cd, shell, 0, y * (ch / 2 - .025), 0); for (const z of [-1, 1]) box(t, .05, ch - .1, .05, shell, -cw / 2 + .025, 0, z * (cd / 2 - .025)); }
      box(t, .04, ch, cd, shell, cw / 2 - .02); box(t, cw, ch, .04, shell, 0, 0, -cd / 2 + .02); box(t, cw - .06, ch - .1, .03, inside, .01, 0, cd / 2 - .05);
      box(t, .02, ch - .1, cd - .1, inside, cw / 2 - .06); for (const x of [-1, 1]) for (const z of [-1, 1]) box(t, .1, .05, .1, black, x * .2, -ch / 2 - .025, z * .32);
      const fan = late => light(`uniform float uLate; void main(){ vec2 p = vUv * 2. - 1.; float r = length(p), a = atan(p.y, p.x), px = fwidth(r) + .004; if (r > 1.) discard;
          vec3 c = cycle(a / 6.2832 + uTime * .16 + uLate); float ring = smoothstep(.2, 0., abs(r - .84)), line = smoothstep(.05 + px, .03, abs(r - .84));
          float blade = smoothstep(.05, .5, sin((a + r * 1.5 - uTime * 5.) * 7.)) * smoothstep(.24, .3, r) * smoothstep(.8, .72, r), hub = smoothstep(.22 + px, .22 - px, r);
          vec3 k = vec3(.02, .018, .05) + c * (blade * .3 + ring * .55 + .1 * smoothstep(1., .2, r)) + mix(c, vec3(1.), .65) * line; k = mix(k, c * .35 + .04, hub);
          gl_FragColor = vec4(k, smoothstep(1., 1. - px * 2., r)); }`, { uLate: { value: late } });
      for (let i = 0; i < 3; i++) add(t, new T.PlaneGeometry(.55, .55), fan(i * .22), .01, (1 - i) * .58, cd / 2 - .03);
      const strip = k => light(`void main(){ gl_FragColor = vec4(mix(cycle(vUv.x * .5 + uTime * .16 + ${k.toFixed(2)}), vec3(1.), .3), 1.); }`, {}, { transparent: false, depthWrite: true, side: T.DoubleSide });
      const side = (geometry, material, y, z, x = cw / 2 - .08) => { const m = add(t, geometry, material, x, y, z); m.rotation.y = -Math.PI / 2; return m; }; // facing out through the glass
      side(new T.PlaneGeometry(.78, 1.5), light(`float line(vec2 p, float n){ vec2 g = abs(fract(p * n) - .5); return smoothstep(.47, .5, max(g.x, g.y)); }
        void main(){ float a = line(vUv * vec2(1., 1.9), 7.) * .5 + line(vUv * vec2(1., 1.9) + .04, 3.) * .5; vec3 c = cycle(vUv.y * .5 + uTime * .1); gl_FragColor = vec4(vec3(.04, .03, .1) + c * (a * .5 + .42 * smoothstep(1., .1, distance(vUv, vec2(.5, .62)) * 1.8)), 1.); }`, {}, { transparent: false, depthWrite: true }), 0, 0);
      box(t, .16, .4, .4, inside, .16, .34, -.04); side(new T.PlaneGeometry(.4, .4), fan(.5), .34, -.04, .075);                  // cooler
      for (let i = 0; i < 4; i++) { box(t, .12, .42, .03, inside, .18, .34, .23 + i * .048); side(new T.PlaneGeometry(.026, .42), strip(i * .07), .34, .23 + i * .048, .115); } // memory
      box(t, .34, .15, .76, inside, .08, -.12, 0); side(new T.PlaneGeometry(.72, .03), strip(.1), -.1, 0, -.094); side(new T.PlaneGeometry(.4, .014), strip(.4), -.15, -.1, -.094);   // graphics card
      box(t, .44, .36, .8, black, .04, -.68, 0); side(new T.PlaneGeometry(.74, .018), strip(.7), -.52, 0, -.184);                   // power supply
      for (const [a, b] of [[.52, -.12], [.46, -.2]]) { const pipe = new T.CatmullRomCurve3([[.1, .42, b + .02], [-.04, .6, b], [-.04, .78, .05], [.08, .84, .25]].map(p => new T.Vector3(p[0], p[1] + (a - .5) * .5, p[2]))); add(t, new T.TubeGeometry(pipe, 24, .018, 8), strip(a)); }
      const pane = this.pane = new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .1, roughness: .04, metalness: 0, clearcoat: 1, envMap: env, envMapIntensity: 1.2, depthWrite: false });
      const glass = add(t, new T.PlaneGeometry(cd - .04, ch - .04), pane, -cw / 2 - .004); glass.rotation.y = -Math.PI / 2; glass.castShadow = false; glass.renderOrder = 2;
      const pool = add(all, new T.PlaneGeometry(1.5, 1.1), light(`void main(){ ${soft} gl_FragColor = vec4(cycle(uTime * .16), a * mix(.25, .6, uDark)); }`), TOWER[0] - .1, DESK + .006, wall + .72); pool.rotation.x = -Math.PI / 2;

      // The lines of text. Each is a picture that is uncovered one letter at a time.
      const text = () => { const m = add(s, new T.PlaneGeometry(1, 1), light('uniform sampler2D uMap; uniform float uShow, uSteps; void main(){ if (vUv.x > floor(uShow * uSteps + .001) / uSteps) discard; vec4 c = texture2D(uMap, vUv); if (c.a < .004) discard; gl_FragColor = c;\n#include <colorspace_fragment>\n}', { uMap: { value: null }, uShow: { value: 0 }, uSteps: { value: 1 } }), 0, 0, .006); m.visible = false; return m; };
      this.ask = [text(), text()]; this.foot = text(); this.heading = text(); this.answers = ways.map(text); this.shown = ways.map(() => 0);
      this.cursor = add(s, new T.PlaneGeometry(LINE * .52, LINE * .98), new T.MeshBasicMaterial({ fog: false, transparent: true, depthWrite: false }), 0, 0, .007);
    }

    // Puts a drawn picture on one of the lines, `high` units tall, with its left or middle at x.
    put(mesh, c, steps, high, x, y, middle) {
      const u = mesh.material.uniforms, w = high * c.width / c.height; u.uMap.value?.dispose(); u.uMap.value = picture(c); u.uSteps.value = steps;
      mesh.scale.set(w, high, 1); mesh.position.x = middle ? x : x + w / 2; mesh.position.y = y; mesh.wide = w; return w;
    }
    line(mesh, words, colour, x, y) {
      const size = 48, font = `600 ${size}px ${MONO}`; let [c, g] = canvas(1, 1); g.font = font; const wide = g.measureText(words).width;
      [c, g] = canvas(wide, size * 1.5); g.font = font; g.textBaseline = 'middle'; g.fillStyle = colour; g.fillText(words, 0, size * .78); return this.put(mesh, c, words.length, LINE * 1.2, x, y);
    }

    tint(theme) {
      const dark = !!theme.dark, css = v => '#' + new T.Color(v).getHexString(), tone = (v, s, l) => { const c = new T.Color(v), k = {}; c.getHSL(k); return '#' + c.setHSL(k.h, Math.max(k.s, s), l).getHexString(); };
      const accent = tone(theme.accent, .8, .68), hot = css(theme.warm || theme.hot);
      this.colours.uA.value.copy(K.rgb(tone(theme.accent, .9, .6))); this.colours.uB.value.copy(K.rgb(tone(theme.dark ? theme.spark : '#4fc3ff', .95, .62))); this.colours.uC.value.copy(K.rgb('#e05cff')); this.colours.uDark.value = dark ? 1 : 0;
      this.shell.color.set(dark ? '#2b2850' : '#f3f3fb'); this.shell.metalness = dark ? .6 : .15; this.wood.color.set(dark ? '#1b1840' : '#ffffff');
      this.set = [accent, hot, theme]; this.draw();
    }

    draw() {
      if (!this.set) return;
      const [accent, hot, theme] = this.set, W = 1780, H = 1100, u = W / SCREEN[0], [c, g] = canvas(W, H), dark = !!theme.dark;
      // The desktop: a soft sky of colour, with the terminal window over it
      const blob = (x, y, r, colour) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, colour); f.addColorStop(1, colour + '00'); g.fillStyle = f; g.fillRect(0, 0, W, H); };
      g.fillStyle = dark ? '#1c1670' : '#a9a6ff'; g.fillRect(0, 0, W, H);
      blob(120, 80, 900, dark ? '#5b4dff' : '#ffffff'); blob(W - 60, 160, 800, dark ? '#c13dff' : '#ffb8f0'); blob(W * .3, H, 800, dark ? '#1d9bff' : '#7fd0ff'); blob(W, H, 700, dark ? '#ff7a3c' : '#ffd08a');
      const m = 44, top = 92; g.save(); g.shadowColor = 'rgba(4,2,30,.6)'; g.shadowBlur = 50; g.shadowOffsetY = 16; g.fillStyle = '#0b0920'; g.beginPath(); g.roundRect(m, m, W - m * 2, H - m * 2, 26); g.fill(); g.restore();
      g.save(); g.beginPath(); g.roundRect(m, m, W - m * 2, H - m * 2, 26); g.clip();
      const f = g.createLinearGradient(0, m, 0, H); f.addColorStop(0, '#141033'); f.addColorStop(1, '#080616'); g.fillStyle = f; g.fillRect(m, m, W, H);
      g.fillStyle = '#211c4a'; g.fillRect(m, m, W, top - 14); g.restore();
      g.strokeStyle = 'rgba(190,185,255,.35)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(m, m, W - m * 2, H - m * 2, 26); g.stroke();
      ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(m + 46 + i * 44, m + 39, 14, 0, 7); g.fill(); });
      g.font = `600 34px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#b9b4ee'; g.fillText(`${this.user}: ~`, W / 2, m + 41);
      const back = this.back.material.uniforms; back.uMap.value?.dispose(); back.uMap.value = picture(c);

      const green = '#5ef2a0', who = `${this.user} ~ $ `;
      const a = this.line(this.ask[0], who, green, LEFT, ASK); this.askX = LEFT + a; this.line(this.ask[1], this.command, '#ffffff', this.askX, ASK);
      this.line(this.foot, who, green, LEFT, FOOT); this.footX = LEFT + a; this.ways.forEach((way, i) => this.line(this.answers[i], 'open ' + (way.el.textContent || '').trim().toLowerCase(), '#ffffff', this.footX, FOOT));
      this.cursor.material.color.set(hot);

      // The heading in blocks. A title with other letters in it is set in type instead.
      const letters = [...this.title.trim().toUpperCase()], cell = 22, blocks = letters.every(l => FONT[l]), pad = 40; let hc, hg, wide;
      const paint = x => { const k = hg.createLinearGradient(pad, 0, x - pad, 0); k.addColorStop(0, '#7fe9ff'); k.addColorStop(.5, '#b9b0ff'); k.addColorStop(1, '#ff9bf0'); return k; };
      if (blocks) {
        wide = (letters.length * 6 - 1) * cell; [hc, hg] = canvas(wide + pad * 2, 7 * cell + pad * 2);
        const each = draw => letters.forEach((l, i) => FONT[l].forEach((row, y) => { for (let x = 0; x < 5; x++) if (row >> (4 - x) & 1) draw(pad + (i * 6 + x) * cell, pad + y * cell); }));
        hg.fillStyle = 'rgba(112,96,255,.5)'; each((x, y) => hg.fillRect(x + 7, y + 7, cell, cell)); // a step behind, like the old banners
        hg.shadowColor = accent; hg.shadowBlur = 26; hg.fillStyle = paint(hc.width); each((x, y) => hg.fillRect(x, y, cell - .5, cell - .5));
        hg.shadowBlur = 0; each((x, y) => hg.fillRect(x, y, cell - .5, cell - .5)); hg.fillStyle = 'rgba(255,255,255,.35)'; each((x, y) => hg.fillRect(x, y, cell - .5, 4));
      } else {
        const font = '800 190px Archivo, Arial, sans-serif'; [hc, hg] = canvas(1, 1); hg.font = font; wide = hg.measureText(this.title).width; [hc, hg] = canvas(wide + pad * 2, 234);
        hg.font = font; hg.textBaseline = 'middle'; hg.shadowColor = accent; hg.shadowBlur = 26; hg.fillStyle = paint(hc.width); hg.fillText(this.title, pad, 124);
      }
      this.put(this.heading, hc, blocks ? letters.length * 6 : 60, Math.min(.5, (this.usable + .1) * hc.height / hc.width), 0, HEAD, true);
    }

    // `t` as in Contacts.update: the command is typed as the camera comes in, and the prompt returns when the last block is down at `done`.
    update(t, done, dt, time, still, over) {
      const typed = span(t, done - .17, done - .115), head = span(t, done - .11, done - .03), ready = t >= done;
      const show = (m, k) => { m.material.uniforms.uShow.value = k; m.visible = k > 0; };
      show(this.ask[0], 1); show(this.ask[1], typed); show(this.heading, head); show(this.foot, ready ? 1 : 0);
      let end = null; over.forEach((on, i) => { const goal = on && ready ? 1 : 0; this.shown[i] = still ? goal : clamp(this.shown[i] + (goal ? dt * 4.5 : -dt * 9), 0, 1); });
      const first = this.shown.indexOf(Math.max(...this.shown)); this.answers.forEach((m, i) => { show(m, i === first ? this.shown[i] : 0); if (i === first && this.shown[i] > 0) end = m; });
      const at = (m, k) => { const n = m.material.uniforms.uSteps.value; return m.wide * Math.floor(k * n + .001) / n; }, c = this.cursor;
      if (ready) c.position.set(this.footX + (end ? at(end, this.shown[first]) : 0) + LINE * .3, FOOT, .007); else c.position.set(this.askX + at(this.ask[1], typed) + LINE * .3, ASK, .007);
      c.material.opacity = still || (typed > 0 && typed < 1) || end || (time * 1.1) % 1 < .55 ? .95 : 0; c.visible = ready || typed < 1 || head <= 0;
    }
  };
})();
