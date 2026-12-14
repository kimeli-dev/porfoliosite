/* The leap in the closing scene. The sign on the roof throws off a streak of light, which dives down the front of the building
   and away down the road. Where it goes out of sight the headlamps of the car come on: it races up, leaps towards the camera,
   passes over it nose first, lands, slides and stops in its place.
   Everything is worked out from the time in the story (see js/site.js), so it can be wound backwards too. */
(function () {
  const T = THREE, { clamp, span, ease } = SCENE, { curve, parts: { SCALE, TYRE, AXLES } } = CAR;
  const FALL = [.716, .785], UP = .775, LAND = .885, REST = .985; // the light falls; the car is in the air, touches the road, stands still
  const Z = 10.4;

  // Where the car is: time, x, z, turned (0 is along the road), nose up, leaning
  const WAY = [
    [UP, -66, 10.3, 0, 0, 0],
    [.795, -42, 10.3, 0, .05, 0],
    [.806, -31, 10.3, .01, .28, .03],
    [.82, -19.5, 10.4, .05, .25, .2],
    [.834, -14.2, 10.5, .13, .14, .27],  // at its slowest it rolls from one side to the other
    [.85, -10.8, 10.4, -.04, .05, -.14],
    [.866, -8.2, 10.2, -.07, .0, -.12],
    [LAND, -4.6, 9.85, -.11, -.07, -.02],
    [.912, -.3, 10.05, -.11, 0, 0],
    [.94, 2.4, 10.36, .05, 0, 0],
    [.965, 3.36, Z, 0, 0, 0],
    [REST, 3.5, Z, 0, 0, 0]
  ];
  // Its height, only as far as the road, so that it hits it at full speed
  const HIGH = curve([[UP, 0], [.797, .05], [.81, 2.2], [.826, 4.2], [.841, 4.6], [.862, 3.4], [LAND, 0]]);
  const [X, AT, YAW, NOSE, LEAN] = [1, 2, 3, 4, 5].map(i => curve(WAY.map(k => [k[0], k[i]])));
  // The light: along the letters, over the edge, down to the road and off
  const DIVE = new T.CatmullRomCurve3([[3.6, 20.6, 4], [0, 22.4, 5], [-4, 20.6, 6], [-7.6, 13.6, 8.2], [-13, 6.4, 10.4], [-23, 2.8, 10.8], [-44, 2.4, 10.5]].map(p => new T.Vector3(...p)), false, 'centripetal');
  const fallen = curve([[FALL[0], 0], [.733, .13], [.75, .32], [.768, .62], [FALL[1], 1]]);
  const hop = t => .3 * Math.sin(Math.PI * span(t, LAND + .004, LAND + .024)); // it bounces once
  const high = t => t < LAND ? HIGH(t) : hop(t);
  // How far it has rolled, for the wheels
  const N = 240, rolled = [0]; for (let i = 1; i <= N; i++) { const a = UP + (REST - UP) * (i - 1) / N, b = UP + (REST - UP) * i / N; rolled.push(rolled[i - 1] + Math.hypot(X(b) - X(a), AT(b) - AT(a), high(b) - high(a))); }
  const far = t => { const k = span(t, UP, REST) * N, i = Math.min(N - 1, Math.floor(k)); return rolled[i] + (rolled[i + 1] - rolled[i]) * (k - i); };

  const shader = (uniforms, vertexShader, fragmentShader) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms, vertexShader, fragmentShader });
  const geometry = data => { const g = new T.BufferGeometry(); for (const k in data) g.setAttribute(k, new T.BufferAttribute(new Float32Array(data[k][0]), data[k][1])); return g; };

  window.Leap = class {
    static UP = UP; static LAND = LAND; static REST = REST;
    static light(t, v) { return DIVE.getPointAt(fallen(t), v); }
    static falling(t) { return t > FALL[0] && t < FALL[1]; }
    // What to look at: the light on its way down and along the road, then the car
    static place(t, v) {
      Leap.light(t, v); const k = ease(span(t, .774, .8)), nose = 1.6 * (1 - span(t, LAND, .91));
      return v.set(v.x * (1 - k) + (X(t) + nose) * k, v.y * (1 - k) + (high(t) * .95 + 1) * k, v.z * (1 - k) + AT(t) * k);
    }

    constructor(car, random) {
      this.car = car; this.group = new T.Group(); this.was = null; car.rotation.order = 'YZX';
      this.hubs = []; car.shell.traverse(o => { if (o.userData.way) this.hubs.push(o.parent); });
      const add = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; this.group.add(o); return o; };

      // Two ribbons of light behind the tail lamps
      const pose = new T.Group(), p = new T.Vector3(); pose.rotation.order = 'YZX';
      this.ribbons = shader({ uHead: { value: 0 }, uK: { value: 0 }, uColor: { value: new T.Color('#ff2a1c') }, uGlow: { value: 1 } }, 'varying vec2 vP; void main(){ vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        `uniform float uHead, uK, uGlow; uniform vec3 uColor; varying vec2 vP;
        void main(){ float d = uHead - vP.x; if (d < 0.) discard; float a = exp(-d * 7.) * smoothstep(0., .012, d) * uK; gl_FragColor = vec4(mix(uColor, vec3(1., .75, .6), exp(-d * 40.) * .6 * uGlow), a); }`);
      for (const s of [-1, 1]) {
        const points = []; for (let i = 0; i <= 90; i++) { const t = UP + (REST - UP) * i / 90; this.pose(pose, t); pose.updateMatrix(); points.push(p.set(-2.42 * SCALE, .8 * SCALE, s * .68 * SCALE).applyMatrix4(pose.matrix).clone()); }
        const path = new T.CatmullRomCurve3(points), tube = new T.TubeGeometry(path, 220, .06, 6), uv = tube.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, Math.floor(i / 7) / 220);
        // The tube is cut by length, the head moves by time: match the two up.
        this.length = path.getLengths(90); add(tube, this.ribbons);
      }

      // The streak of light from the sign: a ribbon, and a bright head with a star in it
      this.streak = this.ribbons.clone(); add(new T.TubeGeometry(DIVE, 260, .075, 6), this.streak);
      this.head = add(new T.PlaneGeometry(1, 1), shader({ uK: { value: 0 }, uColor: { value: new T.Color('#fff') } }, 'varying vec2 vP; void main(){ vP = position.xy * 2.; vec4 v = modelViewMatrix * vec4(0., 0., 0., 1.); v.xy += position.xy * 5.5; gl_Position = projectionMatrix * v; }',
        'uniform float uK; uniform vec3 uColor; varying vec2 vP; void main(){ float d = length(vP), f = pow(max(0., 1. - d), 2.); vec2 q = abs(vP); float core = exp(-d * 15.), a = f * .42 + core * 1.3 + (exp(-q.y * 60.) + exp(-q.x * 60.)) * f * .7; gl_FragColor = vec4(mix(uColor, vec3(1.), core), min(1., a) * uK); }'));

      // Long flares across the lens, while the headlamps point at it
      this.flares = [-1, 1].map(side => { const o = add(new T.PlaneGeometry(1, 1), shader({ uK: { value: 0 }, uWide: { value: 1 }, uColor: { value: new T.Color('#8fa8ff') } }, 'uniform float uWide; varying vec2 vP; void main(){ vP = position.xy * 2.; vec4 v = modelViewMatrix * vec4(0., 0., 0., 1.); v.xy += position.xy * vec2(uWide, uWide * .16); gl_Position = projectionMatrix * v; }',
        'uniform float uK; uniform vec3 uColor; varying vec2 vP; void main(){ float x = abs(vP.x), fade = pow(max(0., 1. - x), 1.6), a = exp(-abs(vP.y) * 42.) * fade * .8 + exp(-abs(vP.y + .34) * 60.) * pow(max(0., 1. - x * 1.5), 2.) * .22 + exp(-length(vP * vec2(9., 1.5)) * 3.6) * .7; gl_FragColor = vec4(mix(uColor, vec3(1.), exp(-length(vP * vec2(12., 2.)) * 3.)), a * uK); }'));
        o.material.depthTest = false; o.renderOrder = 6; o.userData.side = side; return o; });

      // Air rushing past on the way down
      const at = [], side = []; for (let i = 0; i < 90; i++) { const a = random() * 6.283, r = 3 + random() * 8, x = Math.cos(a) * r, z = Math.sin(a) * r, y = random(), w = random(); for (const [q, e] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { at.push(x, y, z); side.push(q, e, w); } }
      this.wind = shader({ uFlow: { value: 0 }, uK: { value: 0 }, uColor: { value: new T.Color('#fff') } }, `attribute vec3 aSide; uniform float uFlow; varying vec2 vP; varying float vW;
        void main(){ vP = aSide.xy; vW = aSide.z; float y = fract(position.y + uFlow * (.7 + aSide.z * .6)) * 30. - 15.; vec4 v = modelViewMatrix * vec4(position.x, y + aSide.y * (1.2 + aSide.z * 2.4), position.z, 1.); v.x += aSide.x * (.012 + aSide.z * .022); gl_Position = projectionMatrix * v; }`,
        'uniform float uK; uniform vec3 uColor; varying vec2 vP; varying float vW; void main(){ gl_FragColor = vec4(uColor, uK * (1. - vP.y * vP.y) * (1. - abs(vP.x)) * (.35 + vW * .65)); }');
      this.air = add(geometry({ position: [at, 3], aSide: [side, 3] }), this.wind);

      // The landing: a ring of light across the road, sparks and dust
      this.ring = add(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shader({ uR: { value: 0 }, uK: { value: 0 }, uColor: { value: new T.Color('#fff') } }, 'varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        'uniform float uR, uK; uniform vec3 uColor; varying vec2 vP; void main(){ float d = length(vP), w = d - uR; gl_FragColor = vec4(uColor, uK * (exp(-w * w * 900.) + .3 * exp(-abs(w) * 14.) * step(d, uR)) * (1. - smoothstep(.9, 1., d))); }'));
      this.ring.position.set(X(LAND), .09, AT(LAND)); this.ring.scale.set(34, 1, 34);
      const puffs = (count, make, vertex, frag) => { const pos = [], go = []; for (let i = 0; i < count; i++) { const [a, b] = make(i); pos.push(...a); go.push(...b); if (b.length < 4) go.push(random()); } const m = shader({ uT: { value: 0 }, uScale: { value: 500 }, uK: { value: 1 }, uColor: { value: new T.Color('#fff') } }, 'attribute vec4 aGo; uniform float uT, uScale; varying float vA, vR; void main(){ vR = aGo.w; vec3 p = position; ' + vertex + ' }', 'uniform vec3 uColor; uniform float uK; varying float vA, vR; void main(){ ' + frag + ' }'); const o = new T.Points(geometry({ position: [pos, 3], aGo: [go, 4] }), m); o.frustumCulled = false; this.group.add(o); return o; };
      const wheel = i => [X(LAND) + (i & 1 ? 2.2 : -2.1), .1, AT(LAND) + (i & 2 ? 1.25 : -1.25)];
      this.sparks = puffs(280, i => [wheel(i), [-3 - random() * 13, 2 + random() * 8, (random() - .5) * 13]], `float life = .45 + vR * .55, k = uT / life; p += aGo.xyz * uT * (1. - .25 * k) * 1.3 - vec3(0., 13. * uT * uT, 0.); p.y = abs(p.y) * (p.y < 0. ? .35 : 1.) + .04; vA = k < 1. && uT > 0. ? 1. - k * k : 0.; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(2., .3 * uScale / -v.z * (1. - k * .6)) * step(.001, vA);`,
        'float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(uColor, vec3(1., .95, .8), exp(-d * 4.)), uK * vA * (pow(max(0., 1. - d), 2.2) + exp(-d * 9.)));');
      this.dust = puffs(110, i => { const a = random() * 6.283, w = wheel(i); return [w, [Math.cos(a) * 4 - 1.5, .5 + random() * 1.6, Math.sin(a) * 4]]; }, 'float k = uT * (.75 + vR * .4), q = 1. - exp(-k * 3.); p += aGo.xyz * q; p.y += k * .5; vA = uT > 0. ? smoothstep(0., .05, k) * pow(max(0., 1. - k), 1.6) : 0.; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = (.7 + q * 2.8 + vR) * uScale / -v.z * step(.001, vA);',
        'float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uColor, uK * vA * .42 * pow(max(0., 1. - d), 1.5));');
      // Water off the tyres as it leaves the wet road. Each drop has its own moment, so in the slow part they hang in the air.
      const rise = new T.Group(); rise.rotation.order = 'YZX';
      this.drops = puffs(420, i => { const w = random() ** 1.6, t = .799 + .05 * w; this.pose(rise, t); rise.updateMatrix(); const a = random() * 6.283; p.set((i & 1 ? AXLES[0] : AXLES[1]) + Math.cos(a) * TYRE, TYRE + Math.sin(a) * TYRE - .05, (i & 2 ? 1 : -1) * (.72 + random() * .2)).multiplyScalar(SCALE).applyMatrix4(rise.matrix); return [[p.x, p.y, p.z], [3 + random() * 7, (random() - .25) * 3.4, (random() - .5) * 3.2, w]]; },
        'float age = (uT - .799 - .05 * vR) * 26.; p += aGo.xyz * age - vec3(0., 5.5 * age * age, 0.); vA = age > 0. && p.y > .03 ? smoothstep(0., .04, age) * (1. - smoothstep(.45, .95, age)) : 0.; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp((.03 + .05 * fract(vR * 91.7)) * uScale / -v.z * 1.6, 1.5, 8.) * step(.001, vA);',
        'float d = length(gl_PointCoord * 2. - 1.); gl_FragColor = vec4(uColor, (smoothstep(1., .2, d) * .55 + exp(-d * 5.) * .6) * uK * vA);');
      // Rubber on the road
      this.marks = shader({ uTo: { value: 0 }, uK: { value: 0 } }, 'varying vec2 vP; varying vec3 vL; void main(){ vP = uv; vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', 'uniform float uTo, uK; varying vec2 vP; varying vec3 vL; void main(){ float a = step(vL.x, uTo) * smoothstep(0., .25, vP.y) * smoothstep(1., .75, vP.y) * smoothstep(0., .08, vP.x); gl_FragColor = vec4(.01, .01, .03, a * uK * (.35 + .25 * step(.5, fract(vP.y * 5.)))); }');
      for (const s of [-1, 1]) { const g = new T.PlaneGeometry(9.6, .34, 40, 1).rotateX(-Math.PI / 2).translate(-3.3, .052, 0), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), t = LAND + (REST - LAND) * span(x, -8.1, 1.5) * .6; q.setZ(i, q.getZ(i) + AT(t) + Math.sin(-YAW(t)) * -2.1 + s * 1.23); } add(g, this.marks); }
      this.group.visible = false;
    }

    tint(theme) {
      const dark = !!theme.dark, blend = dark ? T.AdditiveBlending : 1, warm = theme.warm || '#ffffff';
      for (const m of [this.ribbons, this.streak, this.head.material, this.wind, this.ring.material, this.sparks.material, ...this.flares.map(o => o.material)]) m.blending = blend;
      this.ribbons.uniforms.uGlow.value = dark ? 1 : 0; const spark = theme.sign || warm; this.streak.uniforms.uGlow.value = dark ? 1 : 0; this.streak.uniforms.uColor.value.set(spark); this.head.material.uniforms.uColor.value.set(spark); this.wind.uniforms.uColor.value.set(dark ? theme.hot : '#ffffff'); this.ring.material.uniforms.uColor.value.set(dark ? warm : '#ffffff');
      this.sparks.material.uniforms.uColor.value.set(dark ? '#ff9a3c' : '#ff6a1a'); this.dust.material.uniforms.uColor.value.set(dark ? '#8f8ae0' : '#ffffff'); this.dust.material.uniforms.uK.value = dark ? .8 : 1.6; this.drops.material.uniforms.uColor.value.set(dark ? '#cfdcff' : '#5f78c8'); this.drops.material.uniforms.uK.value = dark ? .95 : .7; this.dark = dark;
    }
    resize(pixels) { for (const o of [this.sparks, this.dust, this.drops]) o.material.uniforms.uScale.value = pixels; }

    pose(o, t) { o.position.set(X(t), high(t), AT(t)); o.rotation.set(LEAN(t), YAW(t), NOSE(t)); }

    // How much light there is under the car while it is off the ground, from 0 to 1, and where it comes from
    static glow(t, v) { v.set(X(t) + 2.6, Math.max(.5, high(t) - 2.9), AT(t) + .5); return span(t, .8, .815) * (1 - span(t, .868, LAND)); }

    // How hard the landing still shakes everything, from 1 to 0
    static shock(t) { return t < LAND ? 0 : Math.exp(-(t - LAND) * 48); }

    update(t, still) {
      const { car } = this, up = t > UP && t < LAND, u = (t - LAND) * 14; // u: roughly seconds since it landed
      car.visible = t > UP; this.pose(car, t);
      const d = far(t); if (this.was !== null) car.roll(d - this.was); this.was = d;
      // The springs: stretched in the air, squashed by the landing, then they settle
      const hang = span(t, UP, UP + .02) * (1 - span(t, LAND - .004, LAND)), sag = t < LAND ? 0 : Math.exp(-u * 3.2) * Math.sin(u * 13 + .35) * .17 * span(t, LAND, LAND + .003);
      car.shell.position.y = -sag; for (const h of this.hubs) h.position.y = TYRE + (sag - hang * .13) / SCALE;
      car.shell.rotation.z = t < LAND ? 0 : -.05 * Math.exp(-u * 2.6) * Math.sin(u * 9) - .012 * Math.sin(Math.PI * span(t, .93, REST)); // it rocks, then the nose dips under braking
      car.steer(t < LAND ? .12 * hang : -.42 * Math.sin(Math.PI * span(t, LAND, .95))); // steering into the slide
      car.stop(still ? 0 : span(t, LAND + .006, LAND + .012) * (1 - span(t, REST + .02, REST + .05))); // on the brakes from the landing until it stands
      // The glow of the headlamps moves with the body on its springs
      for (const i of [2, 3]) { const o = car.lights.children[i]; car.shell.updateMatrix(); o.position.set(3.35 / SCALE, .96 / SCALE, (i === 2 ? -.98 : .98) / SCALE).applyMatrix4(car.shell.matrix); }
      const low = t >= LAND || still; car.shade.visible = low; car.lights.children.forEach((o, i) => { o.visible = i > 1 || low; });

      const s = this.group.visible = !still && t > FALL[0] && t < 1.2; if (!s) return;
      const down = fallen(t), lit = span(t, FALL[0], FALL[0] + .006); Leap.light(t, this.head.position); this.head.visible = Leap.falling(t); this.head.material.uniforms.uK.value = lit * (.85 + .15 * Math.sin(t * 900));
      // The headlamps come on in a burst where the light went, and burn until it has landed and turned away
      const beam = span(t, UP, UP + .006) * (1 - span(t, LAND, .905)), burst = Math.exp(-Math.max(0, t - UP - .006) * 130);
      for (const o of this.flares) { o.visible = beam > 0; if (!o.visible) continue; o.position.set(2.27, .62, .645 * o.userData.side); car.updateMatrixWorld(); car.shell.localToWorld(o.position); o.material.uniforms.uK.value = beam * (this.dark ? .62 + .38 * burst : .5); o.material.uniforms.uWide.value = 9 + 16 * burst; }
      this.streak.uniforms.uHead.value = down; this.streak.uniforms.uK.value = lit * (1 - span(t, FALL[1], FALL[1] + .022));
      // Ribbons fade once it stands still
      const L = this.length, k = span(t, UP, REST) * 90, i = Math.min(89, Math.floor(k)); this.ribbons.uniforms.uHead.value = (L[i] + (L[i + 1] - L[i]) * (k - i)) / L[90]; this.ribbons.uniforms.uK.value = span(t, UP, UP + .01) * (1 - span(t, .93, .99)) * .95;
      const rush = span(t, .728, .75) * (1 - span(t, .772, .792)); this.air.visible = rush > 0; this.air.position.copy(this.head.position); this.wind.uniforms.uK.value = rush * (this.dark ? .55 : .8); this.wind.uniforms.uFlow.value = -this.head.position.y * .05;
      const hit = span(t, LAND, LAND + .05); this.ring.visible = hit > 0 && hit < 1; this.ring.material.uniforms.uR.value = .06 + .86 * (1 - Math.pow(1 - hit, 2.4)); this.ring.material.uniforms.uK.value = Math.pow(1 - hit, 1.5);
      this.sparks.visible = u > 0 && u < 1.1; this.sparks.material.uniforms.uT.value = u; this.dust.visible = u > 0 && u < 2; this.dust.material.uniforms.uT.value = u * .62;
      this.drops.visible = t > .799 && t < .93; this.drops.material.uniforms.uT.value = t;
      this.marks.uniforms.uTo.value = X(t) - 2; this.marks.uniforms.uK.value = span(t, LAND, LAND + .003) * (1 - span(t, 1.12, 1.2));
    }
  };
})();
