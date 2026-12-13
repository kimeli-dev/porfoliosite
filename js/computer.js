/* The desktop computer in the top room: a wide screen, a glass-sided tower with lit fans, a keyboard and a mouse.
   The screen runs a terminal. It types a command, prints the heading in blocks, and the ways to get in touch land under it
   as the answer (js/contacts.js). Pointing at one of them types its command at the prompt. */
(function () {
  const T = THREE, { clamp, span, kit: K } = SCENE;
  const MONO = '"Cascadia Code", "Cascadia Mono", Consolas, Menlo, "SF Mono", "DejaVu Sans Mono", monospace';
  const AT = [-.87, 1.81, .44], SCREEN = [3.56, 2.2], DESK = .5; // the middle of the screen and its distance from the wall, its size, and the height of the desk
  const TOWER = [1.83, .82], CASE = [.8, 2.2, 1.3], TURN = .72; // the tower: x and distance from the wall, its size, and how far it is turned to show its side
  // Heights on the screen of the command, the heading and the prompt; where lines start; the size of a line. Then, in points of the picture:
  // the margin round the window, the height of its title bar and the size of the words in it. On a phone everything written is larger.
  const USUAL = { ASK: .77, HEAD: .465, FOOT: -.87, LEFT: -1.5, LINE: .15, edge: 44, bar: 78, small: 34 };
  const LARGE = { ASK: .735, HEAD: .4, FOOT: -.885, LEFT: -1.6, LINE: .205, edge: 20, bar: 104, small: 58 };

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
      const { uTime } = shared; this.title = title; this.ways = ways; this.look = USUAL;
      this.user = name.trim().toLowerCase().split(/\s+/).slice(0, 2).join('@');
      this.command = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      this.colours = { uA: { value: new T.Vector3() }, uB: { value: new T.Vector3() }, uC: { value: new T.Vector3() }, uDark: { value: 1 } };
      this.seatY = -.14; this.usable = SCREEN[0] - .5; this.width = SCREEN[0] + .1; this.x = AT[0]; this.y = AT[1]; this.z = wall + AT[2];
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
      box(all, 5.4, .07, 1.56, this.wood, -.02, DESK - .035, wall + .78); for (const x of [-2.1, 2.06]) box(all, 1, .31, 1.25, black, x, DESK - .225, wall + .64);
      add(all, new T.PlaneGeometry(5.36, .022), light('void main(){ gl_FragColor = vec4(mix(cycle(vUv.x * .8 - uTime * .08), vec3(1.), .25), 1.); }'), -.02, DESK - .082, wall + 1.565);

      // Keyboard and mouse. The keys are one picture, lit from below.
      const board = new T.Group(); board.position.set(this.x - .05, DESK + .03, wall + 1.12); board.rotation.x = .07; all.add(board);
      box(board, 1.62, .05, .4, shell);
      add(board, new T.PlaneGeometry(1.56, .35), light(`void main(){ vec2 g = vec2(vUv.x * 15., vUv.y * 4.); float row = floor(g.y); if (row < 1. && g.x > 4. && g.x < 10.) g.x = 4.5 + clamp((g.x - 4.) / 6. - .5, -.46, .46) * .92 ; else if (row > 0.) g.x += mod(row, 2.) * .3;
          vec2 q = abs(fract(g) - .5); float key = 1. - smoothstep(.36, .43, max(q.x, q.y)); vec3 c = cycle(vUv.x * .7 - uTime * .12);
          float press = pow(max(0., sin(uTime * 2. + floor(g.x) * 12.9 + row * 78.2)), 24.);
          gl_FragColor = vec4(mix(c * 1.1, mix(vec3(.045, .04, .1), c, .12 + .5 * press), key), 1.); }`, {}, { transparent: false, depthWrite: true }), 0, .027).rotation.x = -Math.PI / 2;
      const mouse = add(all, new T.SphereGeometry(.1, 20, 12), shell, this.x + 1.12, DESK + .02, wall + 1.14); mouse.scale.set(.8, .55, 1.3);

      this.build(all, { wall, env, shell, black, add, box, light, soft });

      // The lines of text. Each is a picture that is uncovered one letter at a time.
      const text = () => { const m = add(s, new T.PlaneGeometry(1, 1), light('uniform sampler2D uMap; uniform float uShow, uSteps; void main(){ if (vUv.x > floor(uShow * uSteps + .001) / uSteps) discard; vec4 c = texture2D(uMap, vUv); if (c.a < .004) discard; gl_FragColor = c;\n#include <colorspace_fragment>\n}', { uMap: { value: null }, uShow: { value: 0 }, uSteps: { value: 1 } }), 0, 0, .006); m.visible = false; return m; };
      this.ask = [text(), text()]; this.foot = text(); this.heading = text(); this.answers = ways.map(text); this.shown = ways.map(() => 0);
      this.cursor = add(s, new T.PlaneGeometry(.52, .98), new T.MeshBasicMaterial({ fog: false, transparent: true, depthWrite: false }), 0, 0, .007);
    }

    /* The tower, laid out like a real one seen through its glass side: the board on the far panel, a block cooler with the memory
       next to it, the graphics card standing up to face the glass, the power supply under a cover along the bottom, and fans at the front and back. */
    build(all, { wall, env, shell, black, add, box, light, soft }) {
      const [cw, ch, cd] = CASE, t = this.tower = new T.Group(), L = -cw / 2; t.position.set(TOWER[0], DESK + .06 + ch / 2, wall + TOWER[1]); t.rotation.y = TURN; all.add(t);
      for (const y of [-1, 1]) { box(t, cw, .06, cd, shell, 0, y * (ch / 2 - .03), 0); for (const z of [-1, 1]) box(t, .05, ch - .1, .06, shell, L + .025, 0, z * (cd / 2 - .03)); }
      box(t, .04, ch, cd, shell, cw / 2 - .02); box(t, cw, ch, .04, shell, 0, 0, -cd / 2 + .02); box(t, .05, ch - .1, .06, shell, cw / 2 - .025, 0, cd / 2 - .03);
      for (const x of [-1, 1]) for (const z of [-1, 1]) box(t, .13, .06, .22, black, x * (cw / 2 - .1), -ch / 2 - .03, z * (cd / 2 - .2));

      // Everything solid inside is one mesh. Each corner carries its colour, and how much it shines by itself.
      const data = { position: [], normal: [], tone: [] };
      const part = (g, colour, x = 0, y = 0, z = 0, shine = 0) => {
        g = g.index ? g.toNonIndexed() : g; const c = new T.Color(colour).getHex(), p = g.attributes.position, n = g.attributes.normal;
        for (let i = 0; i < p.count; i++) { data.position.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); data.normal.push(n.getX(i), n.getY(i), n.getZ(i)); data.tone.push((c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, shine); }
      };
      const cube = (w, h, d, colour, x, y, z, shine) => part(new T.BoxGeometry(w, h, d), colour, x, y, z, shine), round = (r, w, colour, x, y, z, shine) => part(new T.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2), colour, x, y, z, shine);
      const cable = (points, r, colour) => part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q => new T.Vector3(...q))), 18, r, 6), colour);
      // Cooler: a stack of fins on copper pipes, with a brushed cover and a fan behind it
      const cy = .5, cz = -.14;
      for (let i = 0; i < 11; i++) cube(.011, .5, .3, i % 2 ? '#a9acc4' : '#8d90ac', -.17 + i * .034, cy, cz);
      for (const [y, z] of [[-.15, -.07], [-.15, .07], [.15, -.07], [.15, .07]]) round(.018, .5, '#d98a57', 0, cy + y, cz + z);
      cube(.02, .53, .33, '#34344c', -.195, cy, cz); cube(.006, .012, .33, '#ffffff', -.207, cy + .2, cz, 1); cube(.006, .012, .33, '#ffffff', -.207, cy - .2, cz, 1);
      cube(.46, .54, .07, '#15152a', .02, cy, cz - .215); cube(.47, .018, .075, '#ffffff', .02, cy + .27, cz - .215, 1); cube(.47, .018, .075, '#ffffff', .02, cy - .27, cz - .215, 1); cube(.016, .54, .04, '#ffffff', -.212, cy, cz - .215, 1);
      // Four sticks of memory with a light along the top
      for (let i = 0; i < 4; i++) { const z = .1 + i * .056; cube(.2, .56, .024, i % 2 ? '#3b3b56' : '#50506f', .17, .52, z); cube(.012, .54, .026, '#ffffff', .066, .52, z, 1); }
      // Graphics card, standing on a bracket: board, cooler, shroud, the plate at the back with its sockets, and its power cables
      const gy = -.14, gz = -.1, gl = .98, gh = .54, gx = -.09;
      cube(.03, gh - .02, gl, '#101022', gx + .05, gy, gz); for (let i = 0; i < 30; i++) cube(.12, gh - .06, .01, '#8c8fa8', gx - .02, gy, gz - gl / 2 + .04 + i * (gl - .08) / 29);
      cube(.06, gh, gl, '#2a2a3e', gx - .12, gy, gz); cube(.2, .03, gl, '#3d3d57', gx - .05, gy + gh / 2, gz); cube(.2, .03, gl, '#232336', gx - .05, gy - gh / 2, gz);
      cube(.012, .02, gl * .62, '#ffffff', gx - .152, gy + gh / 2 + .004, gz + .06, 1); cube(.28, gh + .12, .014, '#c4c6d8', gx, gy + .02, gz - gl / 2 - .015); cube(.1, .05, gl * .8, '#1b1b2c', gx + .02, gy - gh / 2 - .04, gz);
      for (let i = 0; i < 6; i++) { const z = gz + .22 + i * .021; cable([[gx - .02, gy + gh / 2 - .02, z], [gx - .04, gy + gh / 2 + .09, z + .01], [.02, gy + gh / 2 + .12, z + .1], [.2, gy + gh / 2 + .05, .45 + i * .006], [.31, gy + gh / 2 + .02, .46 + i * .006]], .0085, i % 2 ? '#e9e9ff' : '#8f86ff'); }
      for (let i = 0; i < 8; i++) { const y = .62 - i * .024; cable([[.27, y, .34], [.16, y, .4], [.15, y - .02, .46], [.31, y - .05, .5]], .0095, i % 3 ? '#e9e9ff' : '#8f86ff'); }
      // The cover over the power supply, the cage of the front fans, and a light under the roof
      const py = -.8, ph = .5; cube(cw - .1, .03, cd - .12, '#33334c', 0, py + ph / 2, 0); cube(.03, ph, cd - .12, '#26263a', L + .07, py, 0);
      for (let i = 0; i < 3; i++) { const y = (1 - i) * .68; cube(.46, .66, .07, '#17172b', .06, y, cd / 2 - .13); cube(.012, .6, .022, '#ffffff', -.176, y, cd / 2 - .13, 1); }
      cube(.02, .022, cd - .2, '#ffffff', L + .09, ch / 2 - .085, 0, 1);
      const g = new T.BufferGeometry(); for (const k in data) g.setAttribute(k, new T.BufferAttribute(new Float32Array(data[k]), k === 'tone' ? 4 : 3));
      add(t, g, light(`varying vec3 vP, vN; varying vec4 vTone; void main(){ vec3 n = normalize(vN), c = cycle(vP.y * .22 + vP.z * .2 + uTime * .1), up = vec3(-.2, 1.05, .1) - vP;
          float key = max(dot(n, normalize(vec3(-.75, .45, .55))), 0.), top = max(dot(n, normalize(up)), 0.) / (.5 + dot(up, up)), edge = pow(1. - abs(dot(n, normalize(vec3(-.88, .05, .47)))), 2.);
          vec3 k = vTone.rgb * (.32 + .8 * key + (c * 1.1 + .35) * top) + c * edge * .1 * vTone.rgb; gl_FragColor = vec4(mix(k, mix(c, vec3(1.), .42), vTone.a), 1.); }`, {}, { transparent: false, depthWrite: true,
        vertexShader: 'attribute vec4 tone; varying vec3 vP, vN; varying vec4 vTone; void main(){ vP = position; vN = normal; vTone = tone; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }' }));

      // A fan: curved blades, lighter at their leading edge, round a hub. Case fans shine, the ones on the card stay dark in front of its fins.
      const fan = (late, dark, blades) => light(`uniform float uLate; void main(){ vec2 p = (vUv * 2. - 1.) * 1.06; float r = length(p), a = atan(p.y, p.x), px = fwidth(r) + .003;
          vec3 c = cycle(a / 6.2832 + uTime * .12 + uLate), back, k; float n = ${blades.toFixed(1)}, s = fract((a + 1.25 * pow(r, 1.4) - uTime * ${dark ? '1.7' : '2.1'}) * n / 6.2832), w = px * n / max(r, .2) * .35 + .03;
          float blade = smoothstep(0., w, s) * smoothstep(.8, .8 - w, s) * smoothstep(.27, .3, r) * smoothstep(.9, .9 - px * 2., r), lit = mix(1., .35, s / .8) * (.75 + .25 * r);
          ${dark ? `back = vec3(.035, .035, .06) + .07 * step(.5, fract(p.x * 13.)); k = mix(back, vec3(.2, .2, .29) * lit * 1.5 + c * .13 * r, blade);
          float rim = smoothstep(.035 + px, .02, abs(r - .95)), hub = smoothstep(.3 + px, .3 - px, r); k = mix(k, mix(c, vec3(1.), .35), rim); k = mix(k, vec3(.13, .13, .2), hub); k = mix(k, mix(c, vec3(1.), .4), smoothstep(.02 + px, .008, abs(r - .2)));`
        : `back = vec3(.025, .022, .06) + c * .12; k = mix(back, mix(c, vec3(1.), .38) * lit * .95, blade);
          float halo = smoothstep(.17, 0., abs(r - .95)), rim = smoothstep(.05 + px, .03, abs(r - .95)), hub = smoothstep(.29 + px, .29 - px, r); k += c * halo * .45; k = mix(k, mix(c, vec3(1.), .72), rim); k = mix(k, vec3(.07, .065, .13), hub); k = mix(k, mix(c, vec3(1.), .5), smoothstep(.025 + px, .01, abs(r - .21)));
          vec2 q = abs(p); float out1 = smoothstep(1. - px, 1. + px, r); k = mix(k, vec3(.075, .07, .14) + c * .12 * smoothstep(1.35, 1., r), out1); k = mix(k, vec3(.5, .5, .62), smoothstep(.06 + px, .06 - px, length(q - .93)));`}
          gl_FragColor = vec4(k, ${dark ? 'smoothstep(1., 1. - px * 2., r)' : '1.'}); }`, { uLate: { value: late } }, dark ? {} : { transparent: false, depthWrite: true });
      for (let i = 0; i < 3; i++) add(t, new T.PlaneGeometry(.665, .665), fan(i * .2, false, 9), 0, (1 - i) * .68, cd / 2 - .035);
      const side = (w, h, material, x, y, z) => { const m = add(t, new T.PlaneGeometry(w, h), material, x, y, z); m.rotation.y = -Math.PI / 2; return m; }; // facing out through the glass
      add(t, new T.PlaneGeometry(.5, .5), fan(.45, false, 9), .06, .52, -cd / 2 + .05);

      // Pictures: the board on the far panel, the face of the card and the cover below it
      const art = (w, h, draw) => { const [c, g] = canvas(w, h); draw(g, w, h); const m = picture(c); m.colorSpace = ''; return light('uniform sampler2D uMap; void main(){ vec4 k = texture2D(uMap, vUv); vec3 c = cycle(vUv.x * .3 + vUv.y * .3 + uTime * .1); gl_FragColor = vec4(k.rgb * (.86 + c * .34), 1.); }', { uMap: { value: m } }, { transparent: false, depthWrite: true }); };
      const shape = (g, colour, points) => { g.fillStyle = colour; g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
      const bar = (g, x, y, w, h, a, b, r = 4) => { const f = g.createLinearGradient(x, y, x + (w > h ? 0 : w), y + (w > h ? h : 0)); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
      side(cd - .08, ch - .1, art(760, 1240, (g, w, h) => {
        const rnd = K.random(12); bar(g, 0, 0, w, h, '#26263c', '#191929', 0);
        for (const y of [90, 270, 450]) { bar(g, 606, y, 52, 130, '#0a0a14', '#12121f', 20); bar(g, 690, y - 30, 14, 190, '#6f6bd8', '#4a45a8', 7); } // openings for the cables
        bar(g, 40, 40, 530, 820, '#1a1b33', '#12132a', 8); g.save(); g.beginPath(); g.rect(40, 40, 530, 820); g.clip(); // the board itself
        g.strokeStyle = 'rgba(128,132,220,.4)'; g.lineWidth = 1.6; for (let i = 0; i < 70; i++) { let x = 40 + rnd() * 530, y = 40 + rnd() * 820; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 3; j++) { const d = 20 + rnd() * 70, k = j % 2; x += k ? d * (i % 2 ? 1 : -1) : 0; y += d; g.lineTo(x, y); } g.stroke(); }
        for (let i = 0; i < 90; i++) { const x = 60 + rnd() * 490, y = 60 + rnd() * 780; g.fillStyle = ['#caa96a', '#8488a8', '#34365a'][i % 3]; g.fillRect(x, y, 5 + rnd() * 9, 4 + rnd() * 5); }
        g.restore(); bar(g, 48, 60, 74, 330, '#7c7f9c', '#42445e', 8); bar(g, 140, 50, 270, 64, '#8b8eab', '#484a66', 8); g.strokeStyle = 'rgba(10,10,25,.6)'; g.lineWidth = 4; for (let i = 1; i < 11; i++) { g.beginPath(); g.moveTo(48, 60 + i * 30); g.lineTo(122, 60 + i * 30); g.stroke(); }
        for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(140 + i * 27, 50); g.lineTo(140 + i * 27, 114); g.stroke(); }
        bar(g, 180, 170, 220, 220, '#3c3e5c', '#22233c', 10); for (let i = 0; i < 4; i++) bar(g, 428 + i * 31, 70, 15, 350, '#565a80', '#2c2e4c', 3);
        for (const y of [520, 640, 760]) { bar(g, 70, y, 360, 22, '#b9bcd2', '#5a5d7c', 5); g.fillStyle = '#14152a'; g.fillRect(78, y + 9, 344, 4); } shape(g, '#5f6284', [[450, 560], [560, 640], [560, 800], [450, 800]]); shape(g, '#7b7ea2', [[450, 560], [560, 640], [560, 656], [450, 576]]);
        for (let i = 0; i < 8; i++) { g.fillStyle = '#d2b06c'; g.beginPath(); g.arc(76 + (i % 4) * 30, 440 + (i >> 2) * 34, 11, 0, 7); g.fill(); g.fillStyle = '#3a3b55'; g.beginPath(); g.arc(76 + (i % 4) * 30, 440 + (i >> 2) * 34, 7, 0, 7); g.fill(); }
      }), cw / 2 - .05, 0, 0);
      side(.27, .27, light(`void main(){ vec2 p = vUv * 2. - 1.; p.x = abs(p.x); float px = fwidth(p.x) + .01, h = max(p.x * .866 + abs(p.y) * .5, abs(p.y)); vec3 c = cycle(uTime * .1 + .2); float line = smoothstep(.07 + px, .05, abs(h - .72)), v = smoothstep(.09 + px, .06, abs(p.y + .28 - p.x * 1.1)) * step(h, .6); gl_FragColor = vec4(mix(c, vec3(1.), .55), max(line, v)); }`), -.212, cy, cz); // the badge on the cooler
      side(gl, gh, art(980, 540, (g, w, h) => {
        bar(g, 0, 0, w, h, '#4a4a66', '#24243a', 0); shape(g, '#5f6082', [[0, 0], [w, 0], [w - 60, 46], [60, 46]]); shape(g, '#1d1d30', [[0, h], [w, h], [w - 70, h - 46], [70, h - 46]]);
        for (const x of [w / 3, w * 2 / 3]) { shape(g, '#6d6f94', [[x - 36, 0], [x + 10, 0], [x + 36, h], [x - 10, h]]); shape(g, '#9b9dc4', [[x - 36, 0], [x - 28, 0], [x - 2, h], [x - 10, h]]); }
        shape(g, '#7577a0', [[0, 0], [46, 0], [0, 130]]); shape(g, '#7577a0', [[w, h], [w - 46, h], [w, h - 130]]); for (const [x, y] of [[24, h - 24], [w - 24, 24], [w / 3, h / 2], [w * 2 / 3, h / 2]]) { g.fillStyle = '#c9cbe0'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#33344c'; g.fillRect(x - 6, y - 1.5, 12, 3); }
      }), gx - .152, gy, gz);
      for (let i = 0; i < 3; i++) side(.335, .335, fan(i * .16 + .1, true, 11), gx - .158, gy, gz + (i - 1) * gl / 3);
      side(cd - .12, ph, art(1180, 500, (g, w, h) => {
        bar(g, 0, 0, w, h, '#3a3a56', '#212134', 0); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 0, w, 5);
        for (let i = 0; i < 5; i++) bar(g, 880, 92 + i * 68, 240, 34, '#0b0b16', '#15152a', 17);
        const label = this.user.replace('@', ' ').toUpperCase(); let size = 70; g.font = `800 ${size}px Archivo, Arial, sans-serif`; size *= Math.min(1, 740 / g.measureText(label).width); g.font = `800 ${size}px Archivo, Arial, sans-serif`;
        g.textBaseline = 'middle'; g.fillStyle = '#8f8db4'; g.fillText(label, 70, h / 2 + 4);
      }), L + .053, py, 0);

      // The glass, with a slanted reflection and a screw in each corner
      const pane = new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .05, roughness: .04, clearcoat: 1, envMap: env, envMapIntensity: .9, depthWrite: false });
      const glass = side(cd - .02, ch - .02, pane, L - .006, 0, 0); glass.castShadow = false; glass.renderOrder = 2;
      const sheen = side(cd - .02, ch - .02, light('void main(){ float b = vUv.x + vUv.y * .55, a = smoothstep(.5, .56, b) * smoothstep(.86, .7, b) * .075 + smoothstep(.93, .95, b) * smoothstep(1.02, 1., b) * .05; vec2 e = min(vUv, 1. - vUv) * vec2(1., 1.7); a += smoothstep(.012, .004, min(e.x, e.y)) * .35; gl_FragColor = vec4(1., 1., 1., a); }'), L - .008, 0, 0); sheen.renderOrder = 3;
      for (const y of [-1, 1]) for (const z of [-1, 1]) { const k = add(t, new T.CylinderGeometry(.028, .028, .03, 16), shell, L - .02, y * (ch / 2 - .07), z * (cd / 2 - .07)); k.rotation.z = Math.PI / 2; }
      const pool = add(all, new T.PlaneGeometry(2.2, 1.5), light(`void main(){ ${soft} gl_FragColor = vec4(cycle(uTime * .12), a * mix(.25, .6, uDark)); }`), TOWER[0], DESK + .006, wall + .86); pool.rotation.x = -Math.PI / 2;
    }

    // Puts a drawn picture on one of the lines, `high` units tall, with its left or middle at x.
    put(mesh, c, steps, high, x, y, middle) {
      const u = mesh.material.uniforms, w = high * c.width / c.height; u.uMap.value?.dispose(); u.uMap.value = picture(c); u.uSteps.value = steps;
      mesh.scale.set(w, high, 1); mesh.position.x = middle ? x : x + w / 2; mesh.position.y = y; mesh.wide = w; return w;
    }
    line(mesh, words, colour, x, y) {
      const size = this.look === LARGE ? 72 : 48, font = `600 ${size}px ${MONO}`; let [c, g] = canvas(1, 1); g.font = font; const wide = g.measureText(words).width;
      [c, g] = canvas(wide, size * 1.5); g.font = font; g.textBaseline = 'middle'; g.fillStyle = colour; g.fillText(words, 0, size * .78); return this.put(mesh, c, words.length, this.look.LINE * 1.2, x, y);
    }

    tint(theme) {
      const dark = !!theme.dark, css = v => '#' + new T.Color(v).getHexString(), tone = (v, s, l) => { const c = new T.Color(v), k = {}; c.getHSL(k); return '#' + c.setHSL(k.h, Math.max(k.s, s), l).getHexString(); };
      const accent = tone(theme.accent, .8, .68), hot = css(theme.warm || theme.hot);
      this.colours.uA.value.copy(K.rgb(tone(theme.accent, .9, .6))); this.colours.uB.value.copy(K.rgb(tone(theme.dark ? theme.spark : '#4fc3ff', .95, .62))); this.colours.uC.value.copy(K.rgb('#e05cff')); this.colours.uDark.value = dark ? 1 : 0;
      this.shell.color.set(dark ? '#2b2850' : '#f3f3fb'); this.shell.metalness = dark ? .6 : .15; this.wood.color.set(dark ? '#1b1840' : '#ffffff');
      this.set = [accent, hot, theme]; this.draw();
    }

    // Larger writing for small screens
    enlarge(on) { const look = on ? LARGE : USUAL; if (look !== this.look) { this.look = look; this.draw(); } }

    draw() {
      if (!this.set) return;
      const { ASK, HEAD, FOOT, LEFT, LINE, edge: m, bar, small } = this.look; this.cursor.scale.set(LINE, LINE, 1);
      const [accent, hot, theme] = this.set, W = 1780, H = 1100, u = W / SCREEN[0], [c, g] = canvas(W, H), dark = !!theme.dark;
      // The desktop: a soft sky of colour, with the terminal window over it
      const blob = (x, y, r, colour) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, colour); f.addColorStop(1, colour + '00'); g.fillStyle = f; g.fillRect(0, 0, W, H); };
      g.fillStyle = dark ? '#1c1670' : '#a9a6ff'; g.fillRect(0, 0, W, H);
      blob(120, 80, 900, dark ? '#5b4dff' : '#ffffff'); blob(W - 60, 160, 800, dark ? '#c13dff' : '#ffb8f0'); blob(W * .3, H, 800, dark ? '#1d9bff' : '#7fd0ff'); blob(W, H, 700, dark ? '#ff7a3c' : '#ffd08a');
      g.save(); g.shadowColor = 'rgba(4,2,30,.6)'; g.shadowBlur = 50; g.shadowOffsetY = 16; g.fillStyle = '#0b0920'; g.beginPath(); g.roundRect(m, m, W - m * 2, H - m * 2, 26); g.fill(); g.restore();
      g.save(); g.beginPath(); g.roundRect(m, m, W - m * 2, H - m * 2, 26); g.clip();
      const f = g.createLinearGradient(0, m, 0, H); f.addColorStop(0, '#141033'); f.addColorStop(1, '#080616'); g.fillStyle = f; g.fillRect(m, m, W, H);
      g.fillStyle = '#211c4a'; g.fillRect(m, m, W, bar); g.restore();
      g.strokeStyle = 'rgba(190,185,255,.35)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(m, m, W - m * 2, H - m * 2, 26); g.stroke();
      ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(m + small * (1.35 + i * 1.3), m + bar / 2, small * .41, 0, 7); g.fill(); });
      g.font = `600 ${small}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#b9b4ee'; g.fillText(`${this.user}: ~`, W / 2, m + bar / 2 + 2);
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
      const { ASK, FOOT, LINE } = this.look, typed = span(t, done - .17, done - .115), head = span(t, done - .11, done - .03), ready = t >= done;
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
