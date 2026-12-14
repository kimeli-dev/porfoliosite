/* The two 3D views: Street (the opening) and Exhibit (the project panel). */
(function () {
  const T = THREE, { forms, scenery, alive } = BUILDINGS, { FRONT } = CAR;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const span = (v, a, b) => clamp((v - a) / (b - a));
  const ease = t => t * t * (3 - 2 * t);
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return new T.Vector3((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
  const random = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  /* ---------- geometry ---------- */

  // How the shader treats each paint: 1 = laid in courses, 2 = window, 3 = distant block with windows, 4 = light, 5 = smooth and shiny.
  const SURFACES = { wall: 1, support: 1, glass: 2, far: 3, field: 4, stone: 5, paper: 5, dark: 5 };

  // The colour and brightness of a paint. At night windows are lit from inside, each in its own shade.
  const tone = new T.Color();
  function mix(c, luck, palette) {
    tone.set(palette[c] || c); let lit = 0;
    if (palette.glow) {
      if (c === 'glass') { const w = palette.windows; if (w) tone.set(w[Math.floor(luck * 97) % w.length]); lit = 0.75 + luck * 0.35; }
      if (c === 'field') { tone.set(palette.warm || '#fff'); lit = palette.glow; }
    }
    return lit;
  }

  // Merge parts into one flat-coloured mesh and one set of edges, offset to (x, z).
  function compile(parts, palette, x = 0, z = 0) {
    const pos = [], nor = [], col = [], edges = [], mid = [], tag = [], mat = [], runs = [];
    parts.forEach(({ g, c }, i) => {
      g.computeBoundingBox(); const at = g.boundingBox.getCenter(new T.Vector3()), luck = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const f = g.index ? g.toNonIndexed() : g;
      f.computeVertexNormals();
      const p = f.attributes.position.array, n = f.attributes.normal.array, surface = [mix(c, luck, palette), SURFACES[c] || 0, luck], k = tone;
      runs.push(c, luck, p.length / 3);
      for (let i = 0; i < p.length; i += 3) {
        pos.push(p[i] + x, p[i + 1], p[i + 2] + z); nor.push(n[i], n[i + 1], n[i + 2]); col.push(k.r, k.g, k.b); mid.push(at.x, at.y, at.z); tag.push(g.boundingBox.min.y, luck); mat.push(...surface);
      }
      const e = new T.EdgesGeometry(g, 24).attributes.position.array;
      for (let i = 0; i < e.length; i += 3) edges.push(e[i] + x, e[i + 1], e[i + 2] + z);
    });
    return { pos, nor, col, edges, mid, tag, mat, runs };
  }
  // Give a finished mesh the colours of another palette. `runs` lists which vertices have which paint.
  function repaint(g, palette) {
    const { color, surface } = g.attributes, c = color.array, s = surface.array, { runs } = g.userData;
    for (let r = 0, i = 0; r < runs.length; r += 3) {
      const lit = mix(runs[r], runs[r + 1], palette);
      for (const end = i + runs[r + 2] * 3; i < end; i += 3) { c[i] = tone.r; c[i + 1] = tone.g; c[i + 2] = tone.b; s[i] = lit; }
    }
    color.needsUpdate = surface.needsUpdate = true;
  }
  const buffer = data => {
    const g = new T.BufferGeometry();
    for (const [name, [array, size]] of Object.entries(data)) g.setAttribute(name, new T.BufferAttribute(array instanceof Float32Array ? array : new Float32Array(array), size));
    return g;
  };
  const solidOf = m => { const g = buffer({ position: [m.pos, 3], normal: [m.nor, 3], color: [m.col, 3], surface: [m.mat, 3] }); g.userData.runs = m.runs; return g; };
  const linesOf = m => buffer({ position: [m.edges, 3] });

  // Scatter points evenly along the edges.
  function sample(edges, count, rnd) {
    const sums = []; let total = 0;
    for (let i = 0; i < edges.length; i += 6) sums.push(total += Math.hypot(edges[i + 3] - edges[i], edges[i + 4] - edges[i + 1], edges[i + 5] - edges[i + 2]));
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const at = rnd() * total; let lo = 0, hi = sums.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; sums[mid] < at ? lo = mid + 1 : hi = mid; }
      const s = lo * 6, t = rnd();
      for (let a = 0; a < 3; a++) out[i * 3 + a] = edges[s + a] + (edges[s + 3 + a] - edges[s + a]) * t;
    }
    return out;
  }

  /* ---------- materials ----------
     One cut divides solid from blueprint: the solid shows where front(p) < uCut, the lines show on the other side.
     It is a plane facing uDir, or with uDir at zero a wave that spreads from where the car stops (see FRONT in js/car.js). */

  // The light of that wave, `d` behind its front: white where a block has just landed, then blue, then violet. Nothing for the plane.
  const AURA = `
    vec3 aura(float d, vec3 hot){ if (dot(uDir, uDir) > .5 || d < 0. || d > 16.) return vec3(0.);
      return hot * exp(-d * 2.6) * .9 + vec3(.1, .62, 1.) * exp(-d * .8) * .5 + vec3(.5, .16, 1.) * exp(-d * .36) * .3; }`;

  // In the project panel every part of a building can also fly: uBuild drops the parts into place
  // from the ground up, uBlast throws them outwards.
  const flightHead = 'attribute vec3 aMid; attribute vec2 aTag; uniform float uBuild, uBlast;\n';
  const flight = `
    float t = clamp(uBuild * 3.2 - aTag.x * 2.2, 0., 1.), q = t - 1., e = 1. + 2.1 * q * q * q + 1.1 * q * q;
    vec3 local = transformed - aMid;
    float a = uBlast * (aTag.y - .5) * 9. + (1. - e) * (aTag.y - .5) * 4.;
    local.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * local.xz;
    local.yz = mat2(cos(a * .6), sin(a * .6), -sin(a * .6), cos(a * .6)) * local.yz;
    vec3 away = normalize(aMid - vec3(0., 3.5, 0.) + vec3(aTag.y - .5, .3, .5 - aTag.y) * 2.);
    transformed = aMid + local * smoothstep(0., .3, t) * (1. - uBlast * uBlast)
      + (1. - e) * vec3(aMid.x * .9, 6.5, aMid.z * .9 + 1.5) + away * uBlast * (5. + aTag.y * 9.);
  `;
  const noise = `
    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }`;
  // `ground` is a colour for flat ground, which also takes the blueprint grid and, with a mirror, wet reflections.
  // `road` gives the z of the centre line and the half width, for lane markings.
  // `plain` is a colour for simple parts with no window or brick pattern.
  function cutMaterial(u, { ground, flies, mirror, road, env, plain } = {}) {
    const m = new T.MeshStandardMaterial({ vertexColors: !ground && !plain, side: T.DoubleSide, color: ground || plain || 0xffffff, roughness: ground ? 0.9 : 0.62, envMap: env || null, envMapIntensity: ground ? 0.25 : 0.55 });
    const wet = ground && mirror, marked = !ground && !plain;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); if (wet) Object.assign(s.uniforms, mirror.uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + (marked ? 'attribute vec3 surface; varying vec3 vL, vO, vS;' : '') + (flies ? flightHead : ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (marked ? 'vL = position; vO = normal; vS = surface;' : '') + (flies ? flight : '') + 'vW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec3 uDir, uInk, uHot; uniform float uCut, uTime, uPower, uCity;' + (marked ? 'varying vec3 vL, vO, vS;' : '') + (wet ? 'uniform sampler2D tMirror; uniform mat4 uMirror; uniform float uWet;' : '') + noise + FRONT + AURA);
      if (ground) {
        if (road) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            float rz = vW.z - ${road[0].toFixed(2)}, rw = fwidth(vW.z) + .01;
            float dash = (1. - smoothstep(.06, .06 + rw, abs(rz))) * step(abs(fract(vW.x / 4.2) - .5), .25);
            float edge = 1. - smoothstep(.05, .05 + rw, abs(abs(rz) - ${(road[1] - 0.28).toFixed(2)}));
            diffuseColor.rgb = mix(diffuseColor.rgb * (.82 + .3 * noise(vW.xz * 6.)), uHot, max(dash, edge * .45) * .55);`);
        if (wet) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
            vec4 mp = uMirror * vec4(vW, 1.); vec2 mq = mp.xy / mp.w; vec3 shine = vec3(0.);
            float rip = noise(vW.xz * 3.1) - .5, pool = smoothstep(.3, .72, noise(vW.xz * .34 + 7.) * .75 + noise(vW.xz * 1.7) * .25);
            float spread = mix(.034, .006, pool);
            for (int i = 0; i < 7; i++) { float k = float(i) / 6. - .5; shine += min(pow(texture2D(tMirror, mq + vec2(rip * .008 * (1.4 - pool), k * spread + rip * .006)).rgb, vec3(2.2)), vec3(1.6)); }
            float grazing = 1. - abs(normalize(cameraPosition - vW).y);
            outgoingLight += shine / 7. * uWet * ${road ? 'mix(.24, .9, pool)' : 'mix(.12, .6, pool)'} * mix(.25, 1., grazing * grazing * grazing);
            #include <opaque_fragment>`);
        s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `
            float d = front(vW) - uCut;
            vec2 q = abs(fract(vW.xz / 4. - .5) - .5) * 4.;
            vec2 w = fwidth(vW.xz) * 1.1;
            float line = max(1. - smoothstep(0., w.x, q.x), 1. - smoothstep(0., w.y, q.y));
            line *= 1. - smoothstep(26., 60., length(vW.xz));
            vec3 under = uInk + line * .085;
            gl_FragColor.rgb = mix(gl_FragColor.rgb, under, step(0., d));
            if (dot(uDir, uDir) > .5) gl_FragColor.rgb = mix(gl_FragColor.rgb, uHot, 1. - smoothstep(.05, .16, abs(d)));
            else if (uCut < 900.) {
              // Tiles light up as they land. One clean ring runs ahead over the plan, and softer ones follow behind.
              float r = length(vW.xz - vec2(0., 8.7)) - uCut, far = fwidth(r) + .02; vec2 cell = abs(fract((vW.xz + .012) / 1.5) - .5); float seam = smoothstep(.44, .5, max(cell.x, cell.y));
              gl_FragColor.rgb += aura(-d, uHot) * (.35 + seam * 1.1);
              float ring = (1. - smoothstep(.05, .05 + far, abs(r - .6))) + exp(-abs(r - .6) * 1.3) * .35 + (1. - smoothstep(.02, .02 + far, abs(r - 2.6))) * .4;
              gl_FragColor.rgb += uHot * ring * smoothstep(0., 3., uCut) * .8 * exp(-max(uCut - 30., 0.) * .04);
            }`);
        return;
      }
      s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (front(vW) > uCut) discard;')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb += aura(uCut - front(vW), uHot);');
      if (marked) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          float kind = floor(vS.y + .5), lit = vS.x, upright = step(abs(vO.y), .5); vec3 tone = diffuseColor.rgb;
          vec2 face = abs(vO.x) > .6 ? vL.zy : vL.xy;
          if (kind == 1. && upright > 0.) {
            vec2 b = face / vec2(.62, .27); b.x += mod(floor(b.y), 2.) * .5; vec2 f = abs(fract(b) - .5), w = fwidth(face) / vec2(.62, .27) + .001;
            float joint = max(smoothstep(.48 - w.x * 1.2, .5, f.x), smoothstep(.465 - w.y * 1.2, .5, f.y)) * (1. - smoothstep(.16, .5, max(w.x, w.y)));
            tone *= (1. - .3 * joint) * (.93 + .14 * mix(hash(floor(b)), .5, smoothstep(.2, .6, max(w.x, w.y))));
          }
          if (kind == 2. && lit > 0.) {
            // A few rooms are dark, and now and then someone flicks a switch.
            float on = step(.17, fract(vS.z * 13.7 + floor(uTime * .11 + vS.z * 9.) * .317)) * step(fract(vS.z * 5.3), uPower);
            lit *= mix(.06, .82 + .3 * fract(vL.y * .45), on); tone *= mix(.25, 1., on);
          }
          if (kind == 3. && upright > 0.) {
            vec2 c = face / vec2(.52, .62), f = abs(fract(c) - .5); float h = hash(floor(c) + floor(vS.z * 50.)), near = 1. - smoothstep(.2, .9, fwidth(face.x) / .52);
            lit = step(.74, h) * step(f.x, .27) * step(f.y, .3) * near * uCity; tone = mix(tone, vec3(1., .74, .42), step(.001, lit) * .9);
          }
          if (kind == 4.) lit *= step(.02, uPower);
          // Corners near the ground catch less light.
          if (lit <= 0.) tone *= mix(.6, 1., smoothstep(-.2, 2.6, vW.y));
          diffuseColor.rgb = tone * (lit > 0. ? .25 : 1.);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (kind == 2.) roughnessFactor = .12; else if (kind == 5.) roughnessFactor = .42;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += tone * lit;');
    };
    m.customProgramCacheKey = () => [!!ground, !!flies, !!wet, road, marked].join();
    return m;
  }

  // Slow phones reflect only what is large or shines. Those parts, and the lights, are on layer 2 as well.
  const mainParts = scene => scene.traverse(o => {
    const g = o.geometry, n = g ? (g.index || g.attributes.position).count / 3 : 0;
    if (o.isLight || g && (n > 1500 || !o.isMesh || o.material.isShaderMaterial)) o.layers.enable(2);
  });

  // Draws the scene upside down into a texture, which wet ground then samples.
  class Mirror {
    constructor(wet) {
      // Holds the same colours as the screen, so the shaders made for the screen are used here too instead of compiling a second set.
      this.target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, colorSpace: T.SRGBColorSpace }); this.target.isXRRenderTarget = true;
      this.camera = new T.PerspectiveCamera(); this.camera.up.set(0, -1, 0); this.at = new T.Vector3(); this.wet = wet;
      this.uniforms = { tMirror: { value: this.target.texture }, uMirror: { value: new T.Matrix4() }, uWet: { value: wet } };
    }
    resize(w, h) { const k = load.touch ? 0.3 : small() ? 0.35 : 0.5; this.target.setSize(Math.max(4, Math.round(w * k)), Math.max(4, Math.round(h * k))); }
    draw(renderer, scene, camera, hide) {
      camera.updateMatrixWorld();
      const c = this.camera, at = camera.getWorldDirection(this.at);
      c.position.set(camera.position.x, -camera.position.y, camera.position.z);
      c.lookAt(c.position.x + at.x, c.position.y - at.y, c.position.z + at.z); c.updateMatrixWorld();
      c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrix.elements[8] *= -1; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      this.uniforms.uMirror.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      if (load.slow && !this.main) { this.main = scene; mainParts(scene); } c.layers.mask = this.main ? 4 : 1;
      const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; });
      renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(null);
      hide.forEach((o, i) => { o.visible = was[i]; });
    }
  }

  /* The glass of a car mirror, with a live view of what is behind. A small camera sits in the mirror and looks back;
     the sky is not part of the scene, so it is filled in here. */
  class RearView {
    constructor({ glass, wide, high, fov, inside }, u, theme) {
      this.glass = glass; this.inside = !!inside; this.drawn = false;
      this.target = new T.WebGLRenderTarget(wide, high, { type: T.HalfFloatType, colorSpace: T.SRGBColorSpace }); this.target.isXRRenderTarget = true;
      this.camera = new T.PerspectiveCamera(fov, wide / high, 0.06, 300); this.size = high * Math.tan(14 * Math.PI / 180) / Math.tan(fov * Math.PI / 360); this.q = new T.Quaternion(); this.way = new T.Vector3();
      glass.material = new T.ShaderMaterial({
        uniforms: { uDir: u.uDir, uCut: u.uCut, tView: { value: this.target.texture }, uLow: { value: new T.Vector3() }, uHigh: { value: new T.Vector3() }, uInside: { value: inside ? 1 : 0 } },
        vertexShader: 'attribute float aEdge; varying vec2 vP; varying float vE; varying vec3 vW; void main(){ vP = uv; vE = aEdge; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform sampler2D tView; uniform vec3 uDir, uLow, uHigh; uniform float uCut, uInside; varying vec2 vP; varying float vE; varying vec3 vW; ${FRONT}
          void main(){
            if (front(vW) > uCut) discard;
            // Door mirrors are curved, so they squeeze in more towards the edge
            vec2 c = vP - .5, q = .5 + c * (1. - (1. - uInside) * .16 * (1. - dot(c, c) * 2.)) * .98;
            vec4 t = texture2D(tView, q); vec3 col = t.rgb + mix(uLow, uHigh, smoothstep(.48, 1.05, q.y)) * (1. - clamp(t.a, 0., 1.));
            // In the cabin the street shows through the rear window, between the headrests
            vec2 b = abs(vec2(c.x * 1.9, (c.y + .03) * 1.05)) - vec2(.84 - c.y * -.35, .38) + .2; float d = length(max(b, 0.)) - .2;
            vec2 h = abs(vec2(abs(c.x) - .27, c.y + .42)) - vec2(.05, .2) + .045; float e = fwidth(c.y) + .004;
            float room = max(smoothstep(-e, e, d), 1. - smoothstep(-.01, .01, length(max(h, 0.)) - .045)); col = mix(col, col * .06 + vec3(.022, .02, .026), room * uInside);
            col *= vec3(.9, .96, 1.); col += .05 * smoothstep(.16, 0., abs(c.x * .8 - c.y + .34)); // a little of the light on the glass itself
            float w = fwidth(vE), rim = smoothstep(.955 - w, .955, vE); col = mix(col * (1. - .35 * smoothstep(.75, .96, vE)), vec3(.5, .54, .62) * (.35 + .65 * vP.y), rim * .75);
            gl_FragColor = vec4(col, 1.);
          }` });
      this.recolour(theme);
    }
    recolour(theme) { const { uLow, uHigh } = this.glass.material.uniforms; uLow.value.copy(rgb(theme.horizon || theme.field)); uHigh.value.copy(rgb(theme.field)); }
    draw(renderer, scene, hide, glow, wet) {
      const c = this.camera; this.glass.updateWorldMatrix(true, false); c.position.setFromMatrixPosition(this.glass.matrixWorld);
      this.way.set(-1, this.inside ? -0.035 : -0.05, 0).applyQuaternion(this.glass.getWorldQuaternion(this.q)); if (this.inside) { this.way.set(-1, -0.05, 0); c.position.x -= 3; }
      c.lookAt(this.way.add(c.position)); c.updateMatrixWorld();
      const was = hide.map(o => o.visible), scale = glow.uScale.value, shine = wet.value, auto = renderer.shadowMap.autoUpdate;
      hide.forEach(o => { o.visible = false; }); glow.uScale.value = this.size; wet.value = 0; renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(null);
      hide.forEach((o, i) => { o.visible = was[i]; }); glow.uScale.value = scale; wet.value = shine; renderer.shadowMap.autoUpdate = auto;
    }
  }

  // Soft glows around lamps: one point each, brighter in the middle.
  function halos(points, u, color, size) {
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...u, uColor: { value: new T.Color(color) }, uSize: { value: size }, uScale: { value: 500 }, uAlpha: { value: 1 } },
      vertexShader: 'uniform float uSize, uScale; varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; vec4 v = modelViewMatrix * vec4(position, 1.); v.z += .3; gl_Position = projectionMatrix * v; gl_PointSize = uSize * uScale / -v.z; }',
      fragmentShader: 'uniform vec3 uColor, uDir; uniform float uCut, uAlpha; varying vec3 vW;' + FRONT + ' void main(){ if (front(vW) > uCut) discard; float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 2.6) * .55 + exp(-d * 13.) * .5; gl_FragColor = vec4(uColor, a * uAlpha * (1. - smoothstep(.85, 1., d))); }' });
    const p = new T.Points(buffer({ position: [points.flat(), 3] }), m); p.frustumCulled = false; return p;
  }
  // Round pools of light on the ground beneath them.
  function pools(points, u, color, r) {
    const pos = [], uv = [];
    for (const [x, , z] of points) for (const [a, b] of [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) { pos.push(x + a * r, 0.045, z + b * r); uv.push(a, b); }
    return new T.Mesh(buffer({ position: [pos, 3], uv: [uv, 2] }), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { ...u, uColor: { value: new T.Color(color) }, uAlpha: { value: 1 } },
      vertexShader: 'varying vec2 vP; varying vec3 vW; void main(){ vP = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform vec3 uColor, uDir; uniform float uCut, uAlpha; varying vec2 vP; varying vec3 vW;' + FRONT + ' void main(){ if (front(vW) > uCut) discard; gl_FragColor = vec4(uColor, pow(max(0., 1. - length(vP)), 1.8) * .42 * uAlpha); }' }));
  }

  // Materials for the moving pieces on each building (see `alive` in js/buildings.js).
  const liveMaterials = (u, theme, env) => {
    const set = {};
    for (const name of ['gold', 'light', 'cool', 'dark', 'accent']) {
      const m = set[name] = cutMaterial(u, { plain: '#ffffff', env }); m.roughness = 0.28; m.metalness = name === 'gold' ? 0.75 : 0; m.envMapIntensity = 1;
    }
    tintLive(set, theme); return set;
  };
  function tintLive(set, theme) {
    const b = theme.buildings, warm = theme.warm || b.support;
    for (const [name, color, glow] of [['gold', warm, 0.35], ['light', warm, 1.5], ['cool', theme.spark || b.support, 1.1], ['dark', b.dark, 0.1], ['accent', b.accent, 0.5]]) {
      set[name].color.set(color); set[name].emissive.set(color); set[name].emissiveIntensity = theme.dark ? glow : glow * 0.2;
    }
  }
  const paletteOf = theme => ({ ...theme.buildings, glow: theme.glow, windows: theme.windows, warm: theme.warm, crane: theme.crane || theme.warm || theme.accent, car: theme.car || theme.accent });
  // The uniforms every material in a view shares that depend on the theme.
  const tintShared = (u, theme) => { u.uInk.value.copy(rgb(theme.night || theme.ink)); u.uHot.value.copy(rgb(theme.hot)); (u.uCity = u.uCity || { value: 0 }).value = theme.dark ? 0.5 : 0; return u; };
  // What every view does when the colours change. Nothing is rebuilt, so it takes a few milliseconds.
  function recolour(view, theme, wet) {
    const pal = paletteOf(theme), env = CAR.surroundings(view.renderer, theme);
    view.theme = theme; view.beat = -1; view.mirror.wet = view.mirror.uniforms.uWet.value = wet;
    view.scene.traverse(o => {
      if (o.geometry?.userData.runs) repaint(o.geometry, pal);
      for (const m of [o.material].flat()) if (m?.envMap && !m.userData.studio) m.envMap = env;
    });
    tintSun(view.sun, theme.light);
  }

  const lineMaterial = (u, color) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...u, uColor: { value: color }, uAlpha: { value: 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform vec3 uDir, uColor, uHot; uniform float uCut, uAlpha; ${FRONT}
      void main(){ float d = front(vW) - uCut; if (d < 0.) discard;
        gl_FragColor = vec4(mix(uHot, uColor, smoothstep(0., 3., d)), uAlpha * .8); }`
  });

  // Shadow casting has to respect the same cut, or blueprints would throw solid shadows.
  function cutShadow(mesh, u, flies) {
    mesh.castShadow = true;
    const m = new T.ShaderMaterial({
      uniforms: u, side: T.DoubleSide,
      vertexShader: (flies ? flightHead : '') + 'varying vec3 vW; void main(){ vec3 transformed = position;' + (flies ? flight : '') + ' vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: '#include <packing>\nvarying vec3 vW; uniform vec3 uDir; uniform float uCut;' + FRONT + ' void main(){ if (front(vW) > uCut) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }'
    });
    mesh.customDepthMaterial = m;
  }

  // One renderer per canvas, kept when the colours change so that nothing has to be compiled twice.
  const renderers = new WeakMap();
  function makeRenderer(canvas, shadowSize) {
    if (renderers.has(canvas)) return renderers.get(canvas);
    const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.debug.checkShaderErrors = false; // this check stalls the first frames
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, shadowSize > 1024 ? 2 : load.touch ? (canvas.id === 'exhibit' ? 1.5 : 1.35) : 1.6));
    renderers.set(canvas, r); return r;
  }

  /* Compiling the shaders can take seconds on a slow machine. This lets the browser do it in the background.
     Then each of the `acts` is drawn once, out of sight and one at a time, so nothing stalls when it is first needed.
     After that the view is marked ready and faded in. */
  // The same, ahead of `prepare` and in pieces, for a scene that is built while the page is in use. Whatever holds lights is left to `prepare`.
  function* compiling({ renderer, scene, camera }) {
    for (const o of [...scene.children]) { let lit = false, any = false; o.traverse(c => { lit = lit || c.isLight; any = any || !!c.material; }); if (any && !lit) { renderer.compile(o, camera, scene); yield; } }
  }
  function prepare(view, acts = []) {
    const { renderer, scene, camera, canvas } = view, bits = load.touch || !window.LOADER?.covered;
    renderer.compile(scene, camera);
    // Draw everything, also what the camera doesn't see yet, so that all of it is on the graphics card before it is needed.
    // Every part once. On a phone a few pieces at a time, so that the loading screen keeps moving meanwhile.
    const all = async (from = scene) => {
      const list = [], rest = [];
      if (from !== scene) { scene.traverse(o => { if (o.geometry) rest.push([o, o.layers.mask]); }); from.traverse(o => { if (o.geometry) rest.splice(rest.findIndex(r => r[0] === o), 1); }); for (const [o] of rest) o.layers.mask = 0; }
      from.traverse(o => { if (o.geometry) { list.push([o, o.frustumCulled, o.layers.mask]); o.frustumCulled = false; } });
      const n = bits ? 40 : list.length;
      if (bits) for (const [o] of list) o.layers.mask = 0;
      for (let i = 0; i < list.length; i += n) {
        const part = list.slice(i, i + n); if (bits) for (const [o, , mask] of part) o.layers.mask = mask;
        renderer.render(scene, camera); if (bits) { for (const [o] of part) o.layers.mask = 0; await new Promise(r => setTimeout(r, window.LOADER?.covered ? 0 : 16)); }
      }
      for (const [o, mask] of rest) o.layers.mask = mask;
      for (const [o, culled, mask] of list) { o.frustumCulled = culled; o.layers.mask = mask; }
    };
    const wait = () => renderer.info.programs.every(p => p.isReady()) ? next(0) : setTimeout(wait, 30);
    const next = async i => {
      if (!i) await all();
      if (i === acts.length) { view.ready = true; return canvas.classList.add('ready'); }
      acts[i].visible = true; await all(acts[i]); acts[i].visible = false; setTimeout(next, 0, i + 1);
    };
    wait();
  }
  function makeSun(scene, size, reach, light) {
    const sun = new T.DirectionalLight();
    sun.castShadow = true; sun.shadow.mapSize.set(size, size); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 160 });
    sun.hemi = new T.HemisphereLight(); tintSun(sun, light); scene.add(sun, sun.target, sun.hemi);
    return sun;
  }
  function tintSun(sun, light) {
    const L = { color: 0xfff4d6, sun: 3, sky: 0xffffff, floor: 0xd8c690, hemi: 1.5, ...light };
    sun.color.set(L.color); sun.intensity = L.sun; sun.hemi.color.set(L.sky); sun.hemi.groundColor.set(L.floor); sun.hemi.intensity = L.hemi;
  }
  const small = () => Math.min(innerWidth, innerHeight) < 700;
  /* How much is left out to keep things moving: 0 nothing, up to 3. Phones start at 1, and js/main.js raises it when frames come late.
     The reflections and the car's mirrors are redrawn less often; each draws most of the scene once more. */
  const load = { touch: matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 900, level: 0 }; if (load.touch) load.level = 1;
  /* Slow phones (`slow`) draw 30 pictures a second, evenly, with fewer lights and one car instead of two. Whether a phone is one shows in its
     memory, in how long a picture takes behind the loading screen, or later when pictures keep coming late (js/main.js). It is remembered for a week. */
  load.slow = load.bare = false;
  load.ease = (keep = true) => {
    load.slow = true; load.level = 2; document.documentElement.classList.add('slow');
    if (keep) try { localStorage.setItem('slow', Date.now()); } catch { /* private browsing */ }
  };
  if (load.touch) try { if (navigator.deviceMemory <= 4 || Date.now() - localStorage.getItem('slow') < 6048e5) load.ease(false); } catch { /* private browsing */ }
  // With `bare`, the last resort, the ground is dry and only the shadows are renewed now and then.
  const due = (view, every = 1 + load.level) => {
    const now = (view.beat = (view.beat || 0) + 1) % every === 0; if (!load.bare) return now;
    view.mirror.uniforms.uWet.value = 0; if (now) view.renderer.shadowMap.needsUpdate = true; return false;
  };

  // The car hides much of the street, and its cabin hides much of the car. Drawn in that order, with the ground last, what is hidden costs next to nothing.
  const nearFirst = ({ car, flat }) => {
    const solid = o => o.isMesh && ![o.material].flat().some(m => m.transparent);
    car.shell.traverse(o => { if (solid(o)) o.renderOrder = -2; }); car.inside?.room.traverse(o => { if (solid(o)) o.renderOrder = -3; }); for (const o of flat) o.renderOrder = 1;
  };

  /* ---------- the street ---------- */

  /* The opening scene, told by `p`: along the street, up and over while it turns into a blueprint and back, down to the car
     as it pulls up and in through the driver's door. Scrolling goes as far as HOLD, with the projects on the dashboard's screen.
     From there to THROUGH, into that screen, it plays by itself (js/main.js). */
  const ARRIVE = [0.6, 0.84], UNLOCK = [0.845, 0.895], DOOR = [0.89, 1.05], SHUT = [1.16, 1.28], WAKE = [1.16, 1.32], HOLD = 1.34, DRIVE = [1.35, 1.66], INTO = [1.35, 1.57], THROUGH = 1.65, LANE = 8.7;
  class Street {
    static HOLD = HOLD; static THROUGH = THROUGH;
    // Two cars take turns: 0 is the 911, 1 the open one with doors that swing up. Each visit starts with the other one.
    static first = (() => { try { const i = +localStorage.getItem('car') === 1 ? 1 : 0; localStorage.setItem('car', 1 - i); return i; } catch { return 0; } })();
    constructor(canvas, projects, theme) {
      const pal = paletteOf(theme), rnd = random(7);
      this.canvas = canvas; this.theme = theme;
      this.renderer = makeRenderer(canvas, small() ? 1024 : 2048);
      this.scene = new T.Scene();
      this.scene.fog = new T.Fog(theme.horizon || theme.field, 70, 190);
      this.camera = new T.PerspectiveCamera(28, 1, 0.5, 400);
      this.u = { uDir: { value: new T.Vector3(-1, 0, 0) }, uCut: { value: 999 }, uTime: { value: 0 }, uPower: { value: 1 }, uInk: { value: rgb(theme.night || theme.ink) }, uHot: { value: rgb(theme.hot) } };

      tintShared(this.u, theme);
      this.env = CAR.surroundings(this.renderer, theme); this.mirror = new Mirror(theme.wet || 0);
      const lamps = []; this.live = []; this.paints = [];

      // Lay the projects out left to right, with trees and lamps in the gaps.
      const sets = projects.map(p => {
        const parts = (forms[p.building] || forms.tower)(), box = new T.Box3();
        parts.forEach(({ g }) => { g.computeBoundingBox(); box.union(g.boundingBox); });
        return { parts, box, w: box.max.x - box.min.x };
      });
      const gap = 2.6, total = sets.reduce((s, b) => s + b.w + gap, -gap);
      const all = { pos: [], nor: [], col: [], edges: [], mat: [], runs: [] };
      const put = m => { for (const k in all) for (let i = 0; i < m[k].length; i++) all[k].push(m[k][i]); };
      let x = -total / 2;
      this.spots = sets.map((b, i) => {
        const cx = x + b.w / 2; x += b.w + gap;
        put(compile(b.parts, pal, cx, 0));
        const live = alive[projects[i].building];
        if (live) { const g = new T.Group(); g.position.x = cx; this.scene.add(g); const paint = liveMaterials(this.u, theme, this.env); this.paints.push(paint); this.live.push(live(g, paint)); }
        if (i < sets.length - 1) {
          put(compile(scenery.acacia(0.85 + rnd() * 0.3), pal, x - gap / 2, 0.6 + rnd()));
          put(compile(scenery.lamp(), pal, x - gap / 2, 3.2)); lamps.push([x - gap / 2, 4.32, 4.25]);
        }
        const box = b.box.clone().translate(new T.Vector3(cx, 0, 0));
        return { box, x: cx, top: new T.Vector3(cx, b.box.max.y + 0.35, 0) };
      });
      this.half = total / 2;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(compile(scenery.acacia(1 + rnd() * 0.6), pal, s * (this.half + 3 + i * 4.5), -1 - rnd() * 5));
      for (let fx = -this.half - 34; fx < this.half + 34; ) {
        const w = 2.6 + rnd() * 4; put(compile(scenery.far(w, 2.5 + rnd() * rnd() * 11), pal, fx + w / 2, -16 - rnd() * 8)); fx += w + 0.3 + rnd() * 2;
      }

      const solid = new T.Mesh(solidOf(all), cutMaterial(this.u, { env: this.env })); cutShadow(solid, this.u); solid.receiveShadow = true;
      const ground = new T.Mesh(new T.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), cutMaterial(this.u, { ground: theme.ground, mirror: this.mirror })); ground.receiveShadow = true;
      const road = new T.Mesh(new T.PlaneGeometry(700, 5.8).rotateX(-Math.PI / 2).translate(0, 0.02, 7.4), cutMaterial(this.u, { ground: theme.road, mirror: this.mirror, road: [7.4, 2.9] })); road.receiveShadow = true;
      this.lines = new T.LineSegments(linesOf(all), lineMaterial(this.u, rgb(theme.line)));

      // Kerbs on both sides of the road
      const kerb = compile([4.36, 10.44].map(z => ({ g: new T.BoxGeometry(240, 0.14, 0.26).translate(0, 0.07, z), c: 'stone' })), pal);
      const kerbs = new T.Mesh(solidOf(kerb), solid.material); kerbs.receiveShadow = true; this.scene.add(kerbs);

      this.cars = []; const steps = this.garage(Street.first); let s; do s = steps.next(); while (!s.done); this.use(s.value);
      // Lamp light, and a few real lights so the car and the shopfronts pick it up as it passes. By day they are there but off.
      this.glow = [halos(lamps, this.u, theme.warm || '#ffffff', 3.2), pools(lamps, this.u, theme.warm || '#ffffff', 3.4)]; this.scene.add(...this.glow);
      this.wake = 1;
      this.bulbs = (load.slow ? lamps.slice(1, 3) : lamps.slice(0, 5)).map(([x, y, z]) => { const l = new T.PointLight(theme.warm || '#ffffff', 26, 11, 1.7); l.position.set(x, y - 0.3, z); l.userData.home = l.position.clone(); this.scene.add(l); return l; });
      this.flat = [ground, road]; nearFirst({ car: this.car, flat: this.flat });
      // Sparks that rise where the wave passes as the street comes back
      const dots = [], luck = []; for (let i = 0; i < 1500; i++) { const a = rnd() * Math.PI * 2, r = 1.5 + Math.sqrt(rnd()) * 42; dots.push(Math.cos(a) * r, 0.1, LANE + Math.sin(a) * r); luck.push(rnd()); }
      this.sparks = new T.Points(buffer({ position: [dots, 3], luck: [luck, 1] }), new T.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { uCut: this.u.uCut, uHot: this.u.uHot, uTime: this.u.uTime, uScale: { value: 500 }, uDark: { value: 1 } },
        vertexShader: `attribute float luck; uniform float uCut, uTime, uScale; varying float vA, vL;
          void main(){ float t = (uCut - length(position.xz - vec2(0., 8.7)) - luck * 3.) / (9. + 9. * luck); vL = luck; vA = step(0., t) * step(t, 1.) * smoothstep(0., .06, t) * pow(1. - clamp(t, 0., 1.), 1.5);
            vec3 q = position; q.y += (1. - pow(1. - clamp(t, 0., 1.), 2.)) * (2. + 8. * luck * luck); q.x += sin(uTime * 1.5 + luck * 50.) * .25;
            vec4 v = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * v; gl_PointSize = vA <= 0. ? 0. : (.2 + .42 * fract(luck * 7.)) * uScale / -v.z; }`,
        fragmentShader: `uniform vec3 uHot; uniform float uDark; varying float vA, vL; void main(){ float d = length(gl_PointCoord - .5) * 2., a = (pow(max(0., 1. - d), 2.) + exp(-d * 8.)) * vA; if (a < .01) discard;
          vec3 c = mix(vec3(.25, .7, 1.), vec3(.62, .35, 1.), step(.5, fract(vL * 13.))); gl_FragColor = vec4(mix(c, mix(c, vec3(1.), .6), exp(-d * 5.) * uDark), min(a * 1.3, 1.)); }` }));
      this.sparks.frustumCulled = false; this.sparks.visible = false; this.sparks.material.blending = theme.dark ? T.AdditiveBlending : 1; this.scene.add(this.sparks);

      this.scene.add(ground, road, solid, this.lines);
      this.sun = makeSun(this.scene, small() ? 1024 : 2048, this.half + 12, theme.light);
      this.ray = new T.Raycaster(); this.v = new T.Vector3(); this.time = 0;
      this.car.spare = true; this.resize(); prepare(this, [this.car.inside.room, this.sparks]);
    }

    // Builds one of the cars, out of sight and in steps.
    *garage(i) {
      const car = yield* CAR911.raise(this.u, this.theme, CAR.studio(this.renderer), this.lines.material, true, i === 1);
      yield; car.recolour(this.theme); this.cars[i] = car;
      car.views = car.mirrors.map(m => new RearView(m, this.u, this.theme)); car.position.set(-200, 0, LANE); car.visible = false; this.scene.add(car);
      car.inside.screen.draw(this.theme, 0, 0); car.inside.dials.draw(this.theme, 0); return car;
    }
    use(car) { if (this.car) this.car.visible = false; this.car = car; car.visible = true; this.views = car.views; if (this.w) this.course(); }
    // The second car follows when there is time, in steps. All of it is drawn once before anyone sees it, so that it doesn't stop the picture later.
    get alone() { return this.ready && !this.coming && !load.slow; }
    // `quiet` gives a promise for the next moment at which nobody is touching or scrolling.
    async second(quiet) {
      this.coming = true; const i = 1 - Street.first, pause = ms => new Promise(r => setTimeout(r, ms));
      await quiet(); CAR911.shapes(i === 1); const steps = this.garage(i); let s; do { await quiet(); s = steps.next(); } while (!s.done);
      await quiet(); const car = s.value, { renderer, scene, camera } = this; nearFirst({ car, flat: [] }); renderer.compile(car, camera, scene);
      do await pause(60); while (!renderer.info.programs.every(p => p.isReady()));
      const list = [], rest = []; car.traverse(o => { if (o.geometry) list.push(o); }); const mine = new Set(list); scene.traverse(o => { if (o.geometry && !mine.has(o)) rest.push([o, o.layers.mask]); });
      const n = load.touch ? 25 : 60;
      for (let k = 0; k < list.length; k += n) {
        const part = list.slice(k, k + n).map(o => [o, o.frustumCulled]), dull = new Set(list.slice(k, k + n)), was = this.car.visible;
        for (const r of rest) r[0].layers.mask = 0; for (const o of list) o.layers.mask = dull.has(o) ? 1 : 0; for (const [o] of part) o.frustumCulled = false;
        car.visible = true; car.enter(true); this.car.visible = false; renderer.shadowMap.autoUpdate = false; renderer.render(scene, camera); renderer.shadowMap.autoUpdate = true;
        car.visible = false; car.enter(false); this.car.visible = was; for (const [o, c] of part) o.frustumCulled = c; for (const [o, m] of rest) o.layers.mask = m; for (const o of list) o.layers.mask = 1;
        await quiet();
      }
      car.spare = true; this.beat = -1;
    }
    // Whether a picture takes this phone too long: more than 7ms for the script alone, or 20 with the graphics card. Reading a point back waits for the card.
    gauge() {
      const gl = this.renderer.getContext(), dot = new Uint8Array(4), took = [];
      for (let i = 0; i < 7; i++) { const a = performance.now(); this.update(0, 0); const b = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); took.push([b - a, performance.now() - a]); }
      const mid = i => took.map(t => t[i]).sort((x, y) => x - y)[3]; this.took = [mid(0), mid(1)]; if (mid(0) > 30 || mid(1) > 60) load.bare = true; return mid(0) > 7 || mid(1) > 20;
    }

    recolour(theme) {
      this.sparks.material.blending = theme.dark ? T.AdditiveBlending : 1; this.sparks.material.uniforms.uDark.value = theme.dark ? 1 : 0;
      tintShared(this.u, theme); recolour(this, theme, theme.wet || 0);
      const warm = theme.warm || '#ffffff', line = rgb(theme.line), [ground, road] = this.flat;
      this.scene.fog.color.set(theme.horizon || theme.field); ground.material.color.set(theme.ground); road.material.color.set(theme.road);
      this.lines.material.uniforms.uColor.value.copy(line);
      for (const o of this.glow) o.material.uniforms.uColor.value.set(warm);
      for (const l of this.bulbs) l.color.set(warm);
      for (const p of this.paints) tintLive(p, theme);
      for (const car of this.cars) if (car) { car.recolour(theme); for (const v of car.views) v.recolour(theme); }
    }

    resize() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
      this.w = w; this.h = h;
      const ratio = this.renderer.getPixelRatio(); this.renderer.setSize(w, h, false); this.mirror.resize(w * ratio, h * ratio); this.beat = -1;
      this.glow[0].material.uniforms.uScale.value = this.sparks.material.uniforms.uScale.value = h * ratio;
      const aspect = this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
      this.tall = aspect < 0.9;
      // Far enough back to frame the whole street; phones frame the left half and then travel.
      const tan = Math.tan(14 * Math.PI / 180), half = this.half + 2;
      const d = this.tall ? Math.max(44, half * 0.5 / (tan * aspect)) : Math.max(54, half / (tan * aspect));
      const s = this.half / 22, t = this.tall;
      this.fogNear = d + 12;
      this.scene.fog.near = d + 8; this.scene.fog.far = d + 110;
      const shift = t ? -half * 0.48 : 0;
      this.path = [
        [0.00, [shift, 2.4, d], [shift, t ? d * tan * 0.28 : d * tan * 0.42, 0]],
        [0.10, [shift, 2.8, d * 0.97], [shift, t ? d * tan * 0.26 : d * tan * 0.38, 0]],
        [0.28, [-9 * s, t ? 11 : 8.2, t ? 52 : 37 * Math.max(1, s)], [t ? -5 : -3, 3.4, 0]],
        [0.47, [-21 * s, t ? 46 : 31, t ? 50 : 34 * Math.max(1, s)], [-1, t ? -6 : -0.5, 3]],
        [0.62, [4 * s, t ? 44 : 25, t ? 46 : 33 * Math.max(1, s)], [2 * s, t ? -4 : 0.5, 2]]
      ];
      this.course();
    }

    // The way in, from where the blueprint ends to the dashboard and on into its screen
    course() {
      const t = this.tall, aspect = this.camera.aspect, open = this.car.open;
      // From there one unbroken move: position, what it looks at, lens. The car stands at x = 0.
      const K = CAR.parts.SCALE, at = ([x, y, z]) => [x * K, y * K, LANE + z * K], { WIDE, HIGH, TILT, SPOT, EYE } = COCKPIT, spot = at(SPOT), eye = at(EYE), LENS = 30;
      const lens = v => t ? Math.min(92, 2 * Math.atan(Math.tan(v * Math.PI / 360) * 1.75) * 180 / Math.PI) : v;
      const away = Math.min(HIGH, WIDE / aspect) * K * 0.95 / 2 / Math.tan(LENS * Math.PI / 360), last = this.path[4];
      const keys = [
        [0.62, ...last[1], ...last[2], 28], [0.635, ...last[1], ...last[2], 28],
        [0.80, 8.6, 2.3, 18.4, -0.4, 1.5, LANE, lens(30)],
        [0.90, 0.6, 2, 16.6, 0, 1.25, LANE + 0.6, lens(30)],
        // Into the open car it goes from above, over the side, so that it keeps clear of the raised door.
        ...open ? [[1.00, -2.3, 3.1, 12.9, 0.2, 0.95, LANE + 0.4, lens(40)], [1.09, -0.8, 2.4, 10.25, 0.75, 1.05, LANE + 0.15, lens(52)]]
          : [[1.00, -1.5, 2.95, 13.3, 0.1, 0.95, LANE + 0.6, lens(38)], [1.09, -0.45, 1.66, 10.6, 0.85, 1.12, LANE + 0.12, lens(50)]],
        [1.19, eye[0] - 0.08, eye[1] + 0.04, eye[2] + 0.04, 1, 1.2, LANE + 0.2, lens(60)],
        [HOLD, eye[0], eye[1], eye[2] - 0.2, 1, 1.24, LANE + 0.06, lens(54)],
        [1.39, eye[0] - 0.05, eye[1] + 0.02, eye[2] - 0.22, 1, 1.24, LANE + 0.05, lens(62)], // it draws back for a moment before it dives
        [1.56, spot[0] - Math.cos(TILT) * away * 1.5, spot[1] + Math.sin(TILT) * away * 1.5 + 0.02, spot[2] + 0.05, ...spot, LENS * 1.25],
        [THROUGH, spot[0] - Math.cos(TILT) * away, spot[1] + Math.sin(TILT) * away, spot[2], ...spot, LENS]
      ];
      this.route = [1, 2, 3, 4, 5, 6, 7].map(i => CAR.curve(keys.map(k => [k[0], k[i]])));
    }

    // How far the car has gone since you got in. It pulls away as the screen comes nearer.
    driven(p) { return 44 * Math.pow(span(p, ...DRIVE), 2); }

    update(p, dt) {
      this.time += dt;
      const path = this.path, cam = this.camera; let lens = 28;
      if (p > 0.62) {
        const [x, y, z, tx, ty, tz, f] = this.route.map(f => f(p)), on = this.driven(p); cam.position.set(x + on, y, z); cam.lookAt(tx + on, ty, tz); lens = f;
      } else {
        let i = 0; while (i < path.length - 2 && p > path[i + 1][0]) i++;
        const [a, A, At] = path[i], [b, B, Bt] = path[i + 1], t = ease(span(p, a, b)), mix = (m, n, k) => m[k] + (n[k] - m[k]) * t;
        cam.position.set(mix(A, B, 0), mix(A, B, 1), mix(A, B, 2)); cam.lookAt(mix(At, Bt, 0), mix(At, Bt, 1), mix(At, Bt, 2));
      }
      const close = p > 1.04 ? 0.04 : p > 0.9 ? 0.15 : 0.5; // how near things may come before they are cut off
      if (cam.fov !== lens || cam.near !== close) { cam.fov = lens; cam.near = close; cam.updateProjectionMatrix(); }

      // The sun climbs as you scroll, so the shadows shorten.
      const day = span(p, 0, 0.4);
      this.sun.position.set(-46 + day * 22, 15 + day * 26, 30 - day * 4);

      // Blueprint: it spreads from left to right behind a straight line. Then the street is put together again, block by block, in a wave from where the car will stop.
      const edge = this.half + 46, gone = span(p, 0.36, 0.5), back = span(p, 0.575, 0.74), wave = p > 0.54;
      this.u.uDir.value.set(wave ? 0 : -1, 0, 0); this.sparks.visible = back > 0 && back < 1;
      this.u.uCut.value = p < 0.36 || back === 1 ? 999 : gone < 1 ? edge - gone * edge * 2 : back > 0 ? 62 * Math.pow(back, 1.35) + 130 * Math.pow(back, 7) - 1 : -999;
      this.plan = gone * (1 - back);
      this.lines.visible = this.car.lines.visible = gone > 0 && back < 1;
      this.u.uTime.value = this.time; for (const tick of this.live) tick(this.time);
      // At dusk the lights come on one window at a time: `wake` runs from 0 to 1.
      const dark = !!this.theme.dark, on = clamp(this.wake = Math.min(1, this.wake + dt / 1.5)); this.u.uPower.value = dark ? on : 1;
      this.car.lights.visible = this.car.shade.visible = this.plan === 0;
      for (const o of this.glow) { o.visible = dark; o.material.uniforms.uAlpha.value = on; }
      for (const l of this.bulbs) l.intensity = dark ? 26 * on * (1 - this.plan) : 0;
      // The car drives past over and over. As the camera rises it speeds away, then comes back to stop in front of it.
      const run = this.half + 20, speed = 5.2, parked = p > 0.57, ride = span(p, ...ARRIVE);
      // Each time it has gone by, the other car takes its place, as soon as it can do so out of sight.
      const way = this.time * speed + run * 0.72, lap = Math.floor(way / (run * 2)), next = this.cars[this.car === this.cars[0] ? 1 : 0];
      if (lap !== this.lap) { this.swap = this.lap !== undefined; this.lap = lap; }
      if (this.swap && next?.spare && p < 0.4 && way % (run * 2) < 10) { this.swap = false; this.car.lines.visible = false; this.use(next); }
      const car = this.car;
      const x = parked ? -54 * Math.pow(1 - ride, 2.4) + this.driven(p) : (way % (run * 2)) - run + 130 * Math.pow(span(p, 0.4, 0.57), 2);
      car.roll(parked ? (this.was === undefined ? 0 : x - this.was) : dt * speed); this.was = parked ? x : undefined;
      car.position.x = x; this.ride(car, x, parked, dt, p);
      // It unlocks with two blinks of the lamps and the strips on the mirrors, which blink again as it pulls out
      const blink = Math.pow(Math.sin(Math.PI * 2 * span(p, ...UNLOCK)), 2); car.brightness((dark ? 1 : 0.6) * (1 + 2.2 * blink));
      car.signal(Math.max(blink, p > SHUT[1] && p < DRIVE[1] - 0.1 ? Math.round(this.time * 1.5 % 1) : 0));

      // Its door, the light inside and the two screens
      const inside = p > 0.85, wake = span(p, ...WAKE), lamp = this.bulbs[this.bulbs.length - 1];
      car.enter(inside || car.open && parked); car.unlock?.(ease(span(p, 0.85, 0.885)) * (1 - ease(span(p, 1.0, 1.04)))); car.door(ease(span(p, ...DOOR)) * (1 - ease(span(p, ...SHUT)))); car.beam(span(p, 0.93, 1.02) * (1 - span(p, 1.06, 1.14)) * (dark ? 0.95 : 0.6));
      if (inside) {
        // The lamp in the roof comes on with the door and dims once it is shut, when the light round the cabin takes over.
        lamp.position.set(-0.1 + this.driven(p), 1.78, LANE); lamp.intensity = (dark ? 4.6 : 3.4) * span(p, 0.88, 0.96) * (1 - 0.55 * span(p, 1.25, 1.38)); lamp.distance = 5;
        car.inside.settle(ease(span(p, 1.14, 1.3))); car.inside.ambience(span(p, 1.0, 1.3), this.time, this.theme.accent, dark ? 1 : 0.7);
        car.inside.screen.draw(this.theme, wake, span(p, ...INTO)); car.inside.dials.draw(this.theme, span(p, 1.14, 1.33));
      } else if (lamp) { lamp.position.copy(lamp.userData.home); lamp.distance = 11; }
      const wet = this.mirror.wet > 0 && this.plan < 1 && p < 1.48;
      // Seen through the windscreen, the reflections can be a few frames old.
      this.turn = (this.turn || 0) + 1;
      const spare = load.level > 0 && p > HOLD, fresh = wet && !spare && (p < 1.1 || load.bare ? due(this) : this.turn % (p < DRIVE[0] ? 4 + load.level * 2 : 2) === 0);
      if (fresh) this.mirror.draw(this.renderer, this.scene, this.camera, [...this.flat, this.lines, this.car.lights, this.car.shade, this.glow[1]]);
      // The car's own mirrors take turns, one small picture every other frame
      if (p > 0.74 && p < 1.48 && !spare && (load.level ? this.turn % (2 + load.level * 2) === 1 : this.turn % 2 || p > DRIVE[0])) {
        const list = this.views.filter(v => v.inside ? p > 1.04 : true), view = list[(this.next = (this.next || 0) + 1) % list.length];
        view?.draw(this.renderer, this.scene, [...this.views.map(v => v.glass), this.car.lights, this.car.shade, this.lines, ...(view.inside ? [this.car] : [])], this.glow[0].material.uniforms, this.mirror.uniforms.uWet);
      }
      // On slow phones the small parts of the wheels are left out as long as the car is far away.
      if (load.slow && (this.plainer !== this.car || this.away !== p < .6)) { this.plainer = this.car; this.away = p < .6; for (const w of this.car.wheels) for (const m of w.children) if (!m.castShadow) m.visible = !this.away; }
      this.renderer.shadowMap.autoUpdate = (!wet && p < 1.1 || p > SHUT[0]) && ((!load.level || this.turn % (1 + load.level) === 0)); // while you get in, nothing that casts a shadow moves
      this.renderer.render(this.scene, this.camera); this.renderer.shadowMap.autoUpdate = true;
    }

    /* How the body sits on its springs. Its nose dips as the car brakes and lifts as it pulls away, and it settles with one soft swing.
       The brake lights, the spoiler and the front wheels follow too. Only differences between pictures count, so it stays calm however jumpily someone scrolls. */
    ride(car, x, parked, dt, p) {
      const S = this.sway, swap = S?.car !== car || S.parked !== parked; if (swap) this.sway = { car, parked, x, v: parked ? 0 : 5.2, push: 0, nose: 0, turn: 0, stop: S ? S.stop : 0, wing: S && S.car === car ? S.wing : parked ? 0 : 1 };
      const s = this.sway; if (dt <= 0) { car.stop(s.stop); car.aero(s.wing); return; }
      const toward = (a, b, rate) => a + (b - a) * (1 - Math.exp(-dt * rate)), v = parked ? toward(s.v, clamp((x - s.x) / dt, -60, 60), 9) : 5.2, push = clamp((v - s.v) / dt, -22, 22); s.x = x; s.v = v;
      s.push = toward(s.push, push, 10);
      for (let i = 0; i < 2; i++) { const h = dt / 2; s.turn += ((s.push * .0007 - s.nose) * 95 - s.turn * 11) * h; s.nose += s.turn * h; } // a damped spring, in two steps to stay steady
      car.shell.rotation.z = clamp(s.nose, -.013, .013) * (1 - ease(span(p, 1.4, 1.52))); // level again by the time the camera meets the screen
      car.shell.position.y = parked ? 0 : Math.sin(this.time * 7) * 0.008;
      // Braking shows while it slows down, and for a moment after it has stopped
      const held = parked && p < .9 && (s.push < -1.2 || Math.abs(v) < 2.5 && span(p, ...ARRIVE) > .5 && p < .85); car.stop(s.stop = toward(s.stop, held ? 1 : 0, held ? 16 : 5));
      car.aero(s.wing = toward(s.wing, Math.abs(v) > 4 ? 1 : 0, 2.2));
      // Parked with the front wheels turned a little; they are straight again before it sets off
      car.steer(parked ? .3 * ease(span(p, .72, .85)) * (1 - ease(span(p, SHUT[0], SHUT[1]))) : 0);
    }

    // How far down the screen the horizon is, from 0 to 1, so the sky behind can meet it.
    horizon() {
      const d = this.camera.getWorldDirection(this.v); d.y = 0; d.normalize().multiplyScalar(300).add(this.camera.position); d.y = 0;
      return clamp((1 - d.project(this.camera).y) / 2);
    }

    // Where a part of the dashboard's screen is in the window: its four corners, clockwise from the top left. x, y, w and h from 0 to 1.
    onScreen({ x, y, w, h }) {
      const { WIDE, HIGH } = COCKPIT, at = this.car.inside.screen.place; at.updateWorldMatrix(true, false);
      return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => { const v = this.v.set((a - .5) * WIDE, (.5 - b) * HIGH, 0).applyMatrix4(at.matrixWorld).project(this.camera); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; });
    }
    // The first project on that screen, as it opens
    opening(p) { return this.car.inside.screen.first(span(p, ...INTO)); }

    // Screen position of a building's roof, for its label.
    place(i) {
      const v = this.v.copy(this.spots[i].top).project(this.camera);
      return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h };
    }
    pick(x, y) {
      this.ray.setFromCamera(new T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera);
      let best = -1, near = Infinity;
      this.spots.forEach((s, i) => { const hit = this.ray.ray.intersectBox(s.box, this.v); if (hit) { const d = hit.distanceTo(this.camera.position); if (d < near) { near = d; best = i; } } });
      return best;
    }
  }

  /* ---------- the project panel ---------- */

  class Exhibit {
    /* Built in steps, so that the page can move in between: call `step` until `steps` is gone. `finish` does the rest at once. */
    constructor(...all) { this.steps = this.raise(...all); this.step(); }
    step() { if (this.steps?.next().done) this.steps = null; }
    finish() { while (this.steps) this.step(); return this; }
    *raise(canvas, projects, theme, still) {
      const rnd = random(21);
      this.canvas = canvas; this.still = still; this.theme = theme; this.paints = []; this.depth = theme.dark ? 0.6 : 0.3;
      this.renderer = makeRenderer(canvas, small() ? 1024 : 2048);
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(26, 1, 0.5, 200);
      this.u = { uDir: { value: new T.Vector3(0, 1, 0) }, uCut: { value: 999 }, uBuild: { value: 0 }, uBlast: { value: 0 }, uTime: { value: 0 }, uPower: { value: 1 }, uInk: { value: rgb(theme.night || theme.ink) }, uHot: { value: rgb(theme.hot) } };
      tintShared(this.u, theme);
      yield; this.env = CAR.surroundings(this.renderer, theme); this.mirror = new Mirror(theme.dark ? 0.85 : 0.2); yield;
      this.pivot = new T.Group(); this.scene.add(this.pivot);
      this.podium(theme);
      this.count = small() ? 3500 : 7000;
      const lineMat = lineMaterial({ ...this.u, uCut: { value: -999 } }, rgb(theme.line));
      this.items = [];
      for (const p of projects) {
        yield; const parts = (forms[p.building] || forms.tower)(), box = new T.Box3();
        parts.forEach(({ g }) => { g.computeBoundingBox(); box.union(g.boundingBox); });
        const size = box.getSize(new T.Vector3()), k = Math.min(8.7 / size.y, 8.2 / size.x);
        const mid = box.getCenter(new T.Vector3());
        parts.forEach(({ g }) => g.translate(-mid.x, 0, -mid.z).scale(k, k, k));
        yield; const m = compile(parts, paletteOf(theme)); yield; const g = new T.Group(), geo = solidOf(m);
        for (let i = 0; i < m.tag.length; i += 2) m.tag[i] = clamp(m.tag[i] / (size.y * k) * 0.88 + m.tag[i + 1] * 0.12);
        geo.setAttribute('aMid', new T.BufferAttribute(new Float32Array(m.mid), 3)); geo.setAttribute('aTag', new T.BufferAttribute(new Float32Array(m.tag), 2));
        const solid = new T.Mesh(geo, cutMaterial(this.u, { flies: true, env: this.env })), lines = new T.LineSegments(linesOf(m), lineMat);
        cutShadow(solid, this.u, true); solid.receiveShadow = true; solid.frustumCulled = false; g.add(solid, lines); g.lines = lines; g.visible = false; this.pivot.add(g);
        yield; // The moving pieces appear once the building is up.
        const moving = new T.Group(); moving.position.set(-mid.x * k, 0, -mid.z * k); g.add(moving);
        const paint = liveMaterials(this.u, theme, this.env); this.paints.push(paint);
        const tick = alive[p.building]?.(moving, paint); moving.traverse(o => { if (o.isMesh) o.castShadow = true; });
        yield; this.items.push({ g, moving, tick, k, height: size.y * k, points: sample(m.edges, this.count, rnd) });
      }
      yield;
      this.lineMat = lineMat;
      this.pos = new Float32Array(this.count * 3); this.rate = new Float32Array(this.count);
      for (let i = 0; i < this.count; i++) {
        this.rate[i] = 2.6 + rnd() * 5;
        const a = rnd() * 6.283, r = 3 + rnd() * 7; this.pos.set([Math.cos(a) * r, rnd() * 11, Math.sin(a) * r], i * 3);
      }
      this.dust = new T.Points(buffer({ position: [this.pos, 3] }), new T.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { uColor: { value: rgb(theme.line) }, uAlpha: { value: 1 }, uSize: { value: 2 } },
        vertexShader: 'uniform float uSize; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(1.2, uSize / -v.z); }',
        fragmentShader: 'uniform vec3 uColor; uniform float uAlpha; void main(){ if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = vec4(uColor, uAlpha); }'
      }));
      this.dust.frustumCulled = false; this.pivot.add(this.dust);
      this.floor = new T.Mesh(new T.PlaneGeometry(80, 80).rotateX(-Math.PI / 2).translate(0, -0.52, 0), new T.ShadowMaterial({ color: theme.shade || theme.ink, opacity: 0.28 }));
      this.floor.receiveShadow = true; this.scene.add(this.floor);
      this.sun = makeSun(this.scene, small() ? 1024 : 2048, 16, theme.light); this.sun.position.set(-18, 24, 20);
      this.active = this.shown = 0; this.built = this.cover = still ? 1 : 0; this.blast = this.energy = 0; this.way = 1; this.wait = 0.9; this.turn = -0.5; this.spin = 0; this.time = 0;
      if (still) this.pos.set(this.items[0].points);
      this.drag(); yield;
      this.resize(); yield; prepare(this, this.items.map(it => it.g));
    }

    recolour(theme) {
      tintShared(this.u, theme); recolour(this, theme, theme.dark ? 0.85 : 0.2);
      const light = theme.spark || theme.accent, [haze, top, wall, ring] = this.stand.children;
      haze.material.uniforms.uColor.value.set(light); haze.material.uniforms.uAlpha.value = theme.dark ? 0.5 : 0.12;
      top.material.color.set(theme.ground); wall.material.color.set(theme.ground); ring.material.color.set(light).multiplyScalar(1.5);
      for (const o of this.orbit.children) o.material.color.set(theme.hot);
      this.lineMat.uniforms.uColor.value.copy(rgb(theme.line)); this.dust.material.uniforms.uColor.value.copy(rgb(theme.line));
      this.floor.material.color.set(theme.shade || theme.ink); this.depth = theme.dark ? 0.6 : 0.3;
      for (const p of this.paints) tintLive(p, theme);
    }

    // A dark, polished turntable with a ring of light around its edge.
    podium(theme) {
      const R = 5.5, light = theme.spark || theme.accent, bright = (color, k) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) });
      const top = new T.Mesh(new T.CircleGeometry(R, 72).rotateX(-Math.PI / 2).translate(0, -0.01, 0), cutMaterial(this.u, { ground: theme.ground, mirror: this.mirror, env: this.env }));
      top.receiveShadow = true; top.material.roughness = 0.5;
      const wall = new T.Mesh(new T.CylinderGeometry(R, R + 0.12, 0.5, 72, 1, true).translate(0, -0.27, 0), new T.MeshStandardMaterial({ color: theme.ground, roughness: 0.35, metalness: 0.4, envMap: this.env }));
      const ring = new T.Mesh(new T.TorusGeometry(R + 0.02, 0.032, 8, 120).rotateX(Math.PI / 2), bright(light, 1.5));
      this.orbit = new T.Group(); this.orbit.position.y = -0.42;
      for (let i = 0; i < 3; i++) this.orbit.add(new T.Mesh(new T.TorusGeometry(R + 0.85, 0.028, 6, 60, 1.35).rotateX(Math.PI / 2).rotateY(i * 2.0944), bright(theme.hot, 1)));
      const haze = new T.Mesh(new T.CircleGeometry(R + 5, 64).rotateX(-Math.PI / 2).translate(0, -0.5, 0), new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uColor: { value: new T.Color(light) }, uAlpha: { value: theme.dark ? 0.5 : 0.12 } },
        vertexShader: 'varying vec2 vP; void main(){ vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform vec3 uColor; uniform float uAlpha; varying vec2 vP; void main(){ float d = length(vP - .5) * 2.; gl_FragColor = vec4(uColor, pow(max(0., 1. - d), 1.5) * uAlpha); }'
      }));
      this.stand = new T.Group(); this.stand.add(haze, top, wall, ring, this.orbit); this.scene.add(this.stand);
    }

    drag() {
      let last = null;
      this.canvas.addEventListener('pointerdown', e => { last = e.clientX; this.canvas.setPointerCapture(e.pointerId); });
      this.canvas.addEventListener('pointermove', e => { if (last === null) return; this.spin = (e.clientX - last) * 0.009; this.turn += this.spin; last = e.clientX; this.held = true; });
      for (const n of ['pointerup', 'pointercancel']) this.canvas.addEventListener(n, () => { last = null; this.held = false; });
      this.canvas.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { this.spin = d * 0.07; e.preventDefault(); } });
    }

    resize() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
      const ratio = this.renderer.getPixelRatio(); this.renderer.setSize(w, h, false); this.mirror.resize(w * ratio, h * ratio); this.beat = -1;
      this.camera.aspect = w / h;
      const phone = upright(), d = Math.max(phone ? 46 : 36, (phone ? 34 : 33) / Math.min(1, w / h));
      // Leave room on the left for the app screen.
      this.camera.setViewOffset(w, h, -w * (phone ? 0.22 : 0.17), h * (phone ? 0.01 : 0.03), w, h);
      this.camera.position.set(0, 9.5, d); this.camera.lookAt(0, 4.6, 0); this.camera.updateProjectionMatrix();
      this.dust.material.uniforms.uSize.value = h * this.renderer.getPixelRatio() * 0.085;
    }

    // Leaving: the building bursts into its parts. Between: the dust spins like a storm.
    // Arriving: a blueprint forms, then the parts drop into it from the ground up.
    update(active, real) {
      const dt = real * 2.7; // how fast one building makes way for the next: about a second
      this.time += real;
      if (active !== this.active) { this.way = active > this.active ? 1 : -1; this.active = active; }
      if (this.still) { this.shown = active; this.built = this.cover = 1; }
      else if (this.shown !== this.active) {
        if (this.blast === 0) { this.energy = 1; if (this.built > 0.5) this.pos.set(this.items[this.shown].points); }
        this.blast = Math.min(1, this.blast + dt * (this.built > 0 ? 2 : 5));
        if (this.blast === 1 && this.cover < 0.01) { this.shown = this.active; this.blast = this.built = 0; this.wait = 0.42; }
      } else if (this.blast > 0) this.blast = Math.max(0, this.blast - dt * 3);
      else if ((this.wait -= dt) < 0) this.built = Math.min(1, this.built + dt * 0.62);

      const leaving = this.shown !== this.active;
      if (!this.still) this.cover = clamp(this.cover + dt * (leaving ? -2.6 : this.built > 0.22 ? 1.5 : 0));
      if (!leaving) this.energy *= Math.exp(-dt * 2.6);

      if (this.built < 1 || leaving) {
        const target = this.items[this.active].points, pos = this.pos, rate = this.rate, pull = leaving ? 0.25 : 1, push = leaving ? 1 + dt * 1.5 : 1;
        for (let i = 0, n = this.count; i < n; i++) {
          const j = i * 3, k = 1 - Math.exp(-rate[i] * pull * dt), a = this.way * this.energy * dt * (3 + rate[i] * 1.1), c = Math.cos(a), s = Math.sin(a);
          const x = pos[j] * push, z = pos[j + 2] * push, rx = x * c - z * s, rz = x * s + z * c;
          pos[j] = rx + (target[j] - rx) * k; pos[j + 2] = rz + (target[j + 2] - rz) * k;
          pos[j + 1] += (target[j + 1] - pos[j + 1]) * k + Math.sin(i + this.time * 4) * this.energy * dt * 3;
        }
        this.dust.geometry.attributes.position.needsUpdate = true;
      }

      this.items.forEach((it, i) => { it.g.visible = i === this.shown; it.g.lines.visible = !leaving && this.built < 1; });
      this.u.uBuild.value = this.built; this.u.uBlast.value = this.blast; this.u.uTime.value = this.time;
      // The lights come on and the moving pieces pop up as the last parts land.
      this.u.uPower.value = this.still ? 1 : span(this.built, 0.75, 1);
      const here = this.items[this.shown], pop = this.still ? 1 : span(this.built, 0.8, 1) * (1 - span(this.blast, 0, 0.25)), q = pop - 1;
      here.moving.visible = pop > 0; here.moving.scale.setScalar(Math.max(0.001, here.k * (1 + 2.7 * q * q * q + 1.7 * q * q))); here.tick?.(this.time);
      const rise = ease(span(this.cover, 0.1, 0.8)); this.stand.visible = rise > 0; this.stand.scale.set(0.7 + rise * 0.3, 1, 0.7 + rise * 0.3); this.stand.position.y = (rise - 1) * 1.5; this.orbit.rotation.y = this.time * 0.16;
      const ready = span(-this.wait, -0.3, 0.1);
      this.lineMat.uniforms.uAlpha.value = ready * (1 - span(this.built, 0.6, 1)) * 0.8;
      this.dust.material.uniforms.uAlpha.value = leaving ? span(this.blast, 0, 0.2) : 0.95 * (1 - span(this.built, 0.15, 0.7));
      this.dust.visible = !this.still && (leaving || this.built < 0.7);
      this.floor.material.opacity = this.depth * span(this.cover, 0.5, 1);

      if (!this.held) { this.turn += this.spin; this.spin *= Math.exp(-real * 4); }
      // One full turn of the storm, easing back to the front as the parts land.
      this.pivot.rotation.y = this.turn + (this.still ? 0 : Math.sin(this.time * 0.35) * 0.22) + this.way * this.energy * 2.4 * (leaving ? ease(this.blast) : 1);
      const zoom = 1 - 0.16 * this.energy * (leaving ? ease(this.blast) : 1);
      if (Math.abs(zoom - this.camera.zoom) > 0.0005) { this.camera.zoom = zoom; this.camera.updateProjectionMatrix(); }
      const wet = rise > 0.6;
      if (wet && due(this)) this.mirror.draw(this.renderer, this.scene, this.camera, [this.stand, this.floor, this.dust]);
      this.renderer.shadowMap.autoUpdate = !wet; this.renderer.render(this.scene, this.camera); this.renderer.shadowMap.autoUpdate = true;
      return ease(this.cover);
    }
  }

  window.SCENE = { Street, Exhibit, clamp, span, ease, kit: { compile, solidOf, linesOf, cutMaterial, cutShadow, lineMaterial, Mirror, halos, pools, paletteOf, tintShared, recolour, makeRenderer, prepare, compiling, makeSun, small, load, due, nearFirst, rgb, random } };
})();
