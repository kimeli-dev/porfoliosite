/* The car: a BMW-style M coupe, modelled in metres and scaled up to suit the street.
   The body is one smooth skin stretched over cross-sections, the way real car bodies are drawn.
   Creases, shut lines, glass, grilles and lamps are added in the shader, so they stay sharp up close.
   It drives towards +x with its wheels on y = 0. Change its paint with `car` in js/themes.js.
   BMW's name and roundel belong to BMW AG; this is a fan tribute, not an official model. */
(function () {
  const T = THREE, SCALE = 1.54, AXLES = [1.5, -1.357], TYRE = 0.345, ARCH = 0.392;

  // A smooth curve through [x, value] points that never overshoots them.
  function curve(points) {
    const n = points.length, slope = [], m = [];
    for (let i = 0; i < n - 1; i++) slope.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? slope[0] : i === n - 1 ? slope[n - 2] : slope[i - 1] * slope[i] <= 0 ? 0 : 2 * slope[i - 1] * slope[i] / (slope[i - 1] + slope[i]));
    return x => {
      if (x <= points[0][0]) return points[0][1];
      if (x >= points[n - 1][0]) return points[n - 1][1];
      let i = 0; while (x > points[i + 1][0]) i++;
      const h = points[i + 1][0] - points[i][0], t = (x - points[i][0]) / h, a = t * t * t, b = t * t;
      return (2 * a - 3 * b + 1) * points[i][1] + (a - 2 * b + t) * h * m[i] + (3 * b - 2 * a) * points[i + 1][1] + (a - b) * h * m[i + 1];
    };
  }

  // Lower body, tail to nose: centre line, shoulder line, half width, underside.
  const TAIL = -2.44, NOSE = 2.35;
  const deck = curve([[-2.44, .915], [-2.39, .985], [-2.28, 1.005], [-2, .99], [-1.3, .975], [-.6, .95], [.3, .93], [1.05, .92], [1.5, .89], [1.9, .83], [2.14, .772], [2.28, .715], [2.35, .655]]);
  const shoulder = curve([[-2.44, .87], [-2.36, .925], [-2.1, .94], [-1.6, .95], [-1.3, .945], [-.8, .9], [-.3, .875], [.4, .867], [1.05, .88], [1.5, .875], [1.85, .815], [2.1, .752], [2.28, .69], [2.35, .635]]);
  const width = curve([[-2.44, .74], [-2.35, .84], [-2.12, .9], [-1.75, .93], [-1.357, .955], [-.85, .915], [-.1, .895], [.7, .905], [1.5, .945], [1.83, .93], [2.03, .878], [2.17, .785], [2.28, .63], [2.35, .42]]);
  const under = curve([[-2.44, .225], [-2.36, .2], [-2, .175], [-1, .15], [1, .145], [2, .145], [2.25, .155], [2.35, .185]]);
  // Cabin: roof line, half width at the waist and at the roof.
  const roof = curve([[-2.05, .975], [-1.78, 1.035], [-1.38, 1.182], [-.97, 1.308], [-.5, 1.378], [-.1, 1.385], [.2, 1.345], [.5, 1.232], [.82, 1.07], [1.12, .91]]);
  const waist = curve([[-2.05, .5], [-1.7, .66], [-1.2, .755], [-.5, .795], [.2, .795], [.6, .768], [.9, .705], [1.12, .56]]);
  const crown = curve([[-2.05, .42], [-1.7, .5], [-1.2, .555], [-.5, .59], [.1, .6], [.5, .59], [.9, .56], [1.12, .48]]);

  // Cross-sections from the sill (0) up and over to the centre line (1), as [z, y].
  function bodySection(x) {
    const d = deck(x), s = Math.min(shoulder(x), d + .03), w = width(x), u = under(x), h = s - u;
    return [[w * .9, u], [w * .96, u + h * .08], [w * .972, u + h * .34], [w, u + h * .64], [w * .99, u + h * .85], [w * .94, s - h * .03], [w * .84, s + .004],
      [w * .6, s * .42 + d * .58], [w * .3, d - .004], [0, d]];
  }
  function cabinSection(x) {
    const r = roof(x), a = waist(x), b = crown(x), y = Math.min(shoulder(x), deck(x)) - .04, h = Math.max(.01, r - y);
    return [[a, y], [a * .985, y + h * .18], [a * .66 + b * .34, y + h * .48], [a * .2 + b * .8, y + h * .8], [b * .9, y + h * .925], [b * .62, y + h * .98], [b * .3, y + h * .998], [0, y + h]];
  }
  // Stretch a skin over the sections. uv.y runs from 0 at the sill to 1 at the centre line.
  function skin(section, from, to, rows, cols, capped) {
    const pos = [], uv = [], index = [], line = [], across = cols * 2 + 1;
    const ring = x => {
      const p = section(x), out = [];
      const spline = new T.CatmullRomCurve3(p.map(([z, y]) => new T.Vector3(0, y, z)), false, 'centripetal');
      for (let j = 0; j <= cols; j++) out.push(spline.getPoint(j / cols));
      return out;
    };
    for (let i = 0; i <= rows; i++) {
      // More slices towards the ends, where the shape turns quickly.
      const t = i / rows, x = from + (to - from) * (t * .35 + .65 * (t - Math.sin(t * Math.PI * 2) / (Math.PI * 2))), r = ring(x);
      for (let j = 0; j < across; j++) { const k = j <= cols ? j : cols * 2 - j, q = r[k]; pos.push(x, q.y, j <= cols ? q.z : -q.z); uv.push(t, k / cols); }
    }
    const at = (i, j) => i * across + j;
    for (let i = 0; i < rows; i++) for (let j = 0; j < across - 1; j++) index.push(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    if (capped) for (const i of [0, rows]) {
      // Close the nose and tail with a panel that bulges slightly, joined to the skin along its edge.
      const sign = i ? 1 : -1, n = 12, y0 = pos[at(i, 0) * 3 + 1], y1 = pos[at(i, cols) * 3 + 1], x = pos[at(i, 0) * 3], half = Math.max(...Array.from({ length: cols + 1 }, (_, j) => pos[at(i, j) * 3 + 2]));
      const row = j => {
        const a = at(i, j), b = at(i, across - 1 - j), out = [a], y = pos[a * 3 + 1], z = pos[a * 3 + 2], h = (y - y0) / (y1 - y0) * 2 - 1;
        for (let q = 1; q < n; q++) { const w = z * (1 - 2 * q / n); out.push(pos.length / 3); pos.push(x + sign * .042 * (1 - (w / half) ** 2) * (1 - h ** 4), y, w); uv.push(i ? 1 : 0, j / cols); }
        return out.push(b), out;
      };
      let low = row(0);
      for (let j = 1; j <= cols; j++) {
        const high = row(j);
        for (let q = 0; q < n; q++) i ? index.push(low[q], low[q + 1], high[q], low[q + 1], high[q + 1], high[q]) : index.push(low[q], high[q], low[q + 1], low[q + 1], high[q], high[q + 1]);
        low = high;
      }
    }
    // Contour lines for the blueprint view.
    const seg = (a, b) => line.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    for (let i = 0; i <= rows; i += 5) for (let j = 0; j < across - 1; j++) seg(at(i, j), at(i, j + 1));
    for (let j = 0; j < across; j += 6) for (let i = 0; i < rows; i++) seg(at(i, j), at(i + 1, j));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(index); g.computeVertexNormals();
    return { g, line };
  }

  /* Where the bodywork is, worked out from its sections instead of by sending rays at it, which takes far longer:
     how far out the side is at (x, y), how high the top is at (x, z), and where the skin ends below. */
  function surface(section) {
    const kept = new Map(), ring = k => { if (!kept.has(k)) kept.set(k, new T.CatmullRomCurve3(section(k / 100).map(([z, y]) => new T.Vector3(0, y, z)), false, 'centripetal').getPoints(48)); return kept.get(k); };
    const between = f => (x, v) => { const k = Math.floor(x * 100), t = x * 100 - k; return f(ring(k), v) * (1 - t) + f(ring(k + 1), v) * t; };
    return {
      side: between((p, y) => { for (let i = 1; i < p.length; i++) if (p[i].y >= y) return p[i - 1].z + (p[i].z - p[i - 1].z) * Math.max(0, (y - p[i - 1].y) / (p[i].y - p[i - 1].y || 1)); return p[p.length - 1].z; }),
      top: between((p, z) => { const a = Math.abs(z); for (let i = p.length - 1; i > 0; i--) if (p[i - 1].z >= a) return p[i].y + (p[i - 1].y - p[i].y) * (a - p[i].z) / (p[i - 1].z - p[i].z || 1); return p[0].y; }),
      low: between(p => p[0].y)
    };
  }
  // How far forward (way 1) or back (way -1) the skin is at (y, z). Its triangles are sorted by height first.
  function facing(geometry, way, from) {
    const spots = geometry.attributes.position, order = geometry.index, rows = new Map(), row = y => Math.floor(y * 100);
    for (let i = 0; i < order.count; i += 3) {
      const t = [0, 1, 2].map(n => { const a = order.getX(i + n); return [spots.getX(a), spots.getY(a), spots.getZ(a)]; }); if (Math.max(t[0][0] * way, t[1][0] * way, t[2][0] * way) < from) continue;
      const low = row(Math.min(t[0][1], t[1][1], t[2][1])), high = row(Math.max(t[0][1], t[1][1], t[2][1])); for (let r = low; r <= high; r++) { if (!rows.has(r)) rows.set(r, []); rows.get(r).push(t); }
    }
    return (y, z) => {
      let best = -1;
      for (const [a, b, c] of rows.get(row(y)) || []) {
        const d = (b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1]); if (!d) continue;
        const v = ((z - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (y - a[1])) / d, w = ((b[2] - a[2]) * (y - a[1]) - (z - a[2]) * (b[1] - a[1])) / d;
        if (v >= -1e-6 && w >= -1e-6 && v + w <= 1 + 1e-6) best = Math.max(best, way * (a[0] + v * (b[0] - a[0]) + w * (c[0] - a[0])));
      }
      return way * (best < 0 ? 2.3 : best);
    };
  }
  const mesh = (pos, index) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); if (index) g.setIndex(index); g.computeVertexNormals(); return g; };

  // The wheel arches: a rolled edge that follows the bodywork, and a liner from there to the inner wall, down to the sill and no further.
  function arches(skin, axles, radius, add, edge, liner, inner = .46) {
    for (const ax of axles) {
      const round = []; for (let i = 0; i <= 56; i++) { const a = -.6 + (Math.PI + 1.2) * i / 56, x = ax + Math.cos(a) * radius, y = TYRE + Math.sin(a) * radius; if (y > skin.low(x) + .004) round.push([x, y, skin.side(x, y)]); }
      for (const s of [-1, 1]) {
        const pos = [], index = []; round.forEach(([x, y, z], i) => { pos.push(x, y, s * (z - .002), x, y, s * inner); if (i) { const q = i * 2; index.push(q - 2, q, q - 1, q, q + 1, q - 1); } }); add(mesh(pos, index), liner);
        const wall = [ax, TYRE + .1, s * inner], fan = []; round.forEach(([x, y], i) => { wall.push(x, y, s * inner); if (i) fan.push(0, i, i + 1); }); fan.push(0, round.length, 1); add(mesh(wall, fan), liner);
        add(new T.TubeGeometry(new T.CatmullRomCurve3(round.map(([x, y, z]) => new T.Vector3(ax + (x - ax) * .992, TYRE + (y - TYRE) * .992, s * (z - .0035)))), 72, .0075, 6), edge);
      }
    }
  }

  // Raised letters, drawn with strokes on a square of 1 by 1 and laid on the car by `at(across, up)`, which gives a point and how far it stands out.
  const loop = [[.14, 0], [.46, 0], [.6, .14], [.6, .86], [.46, 1], [.14, 1], [0, .86], [0, .14], [.14, 0]], bow = [[0, 0], [0, 1], [.44, 1], [.6, .88], [.6, .6], [.44, .47], [0, .47]];
  const STROKES = {
    P: [bow], R: [bow, [[.32, .47], [.6, 0]]], O: [loop], C: [[[.6, .82], [.46, 1], [.14, 1], [0, .86], [0, .14], [.14, 0], [.46, 0], [.6, .18]]], H: [[[0, 0], [0, 1]], [[.6, 0], [.6, 1]], [[0, .5], [.6, .5]]], E: [[[.56, 1], [0, 1], [0, 0], [.56, 0]], [[0, .5], [.5, .5]]],
    S: [[[.6, .84], [.46, 1], [.14, 1], [0, .86], [0, .64], [.14, .53], [.46, .47], [.6, .36], [.6, .14], [.46, 0], [.14, 0], [0, .16]]], M: [[[0, 0], [0, 1], [.42, .28], [.84, 1], [.84, 0]]], 1: [[[.1, .78], [.36, 1], [.36, 0]]], 9: [[[.04, .12], [.16, 0], [.46, 0], [.6, .14], [.6, .86], [.46, 1], [.14, 1], [0, .86], [0, .6], [.14, .45], [.6, .45]]],
    8: [[[.14, .53], [0, .66], [0, .87], [.14, 1], [.46, 1], [.6, .87], [.6, .66], [.46, .53], [.14, .53]], [[.14, .53], [0, .4], [0, .14], [.14, 0], [.46, 0], [.6, .14], [.6, .4], [.46, .53]]]
  };
  function lettering(text, high, gap, bold, at) {
    const wide = [...text].map(c => Math.max(...STROKES[c].flat().map(p => p[0])) * high), total = wide.reduce((a, b) => a + b + gap, -gap), pos = []; let x = -total / 2;
    [...text].forEach((c, n) => {
      for (const line of STROKES[c]) {
        const rows = line.map(([a, b], i) => {
          // Corners are mitred, so a stroke is equally wide all along
          const p = line[i - 1], q = line[i + 1], d = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; }, e = p ? d(p, line[i]) : d(line[i], q), f = q ? d(line[i], q) : e, m = [-(e[1] + f[1]), e[0] + f[0]], l = Math.hypot(...m) || 1, k = bold / 2 / Math.max(.55, (-e[1] * m[0] + e[0] * m[1]) / l);
          return [1, -1].flatMap(s => { const u = x + a * high + s * m[0] / l * k, v = b * high + s * m[1] / l * k; return [at(u, v, 1), at(u, v, 0)]; });
        });
        for (let i = 1; i < rows.length; i++) { const [a, b, c2, d] = rows[i - 1], [e, f, g, h] = rows[i]; for (const [p, q, r, s] of [[a, e, c2, g], [b, f, a, e], [c2, g, d, h]]) pos.push(...p, ...q, ...r, ...q, ...s, ...r); }
      }
      x += wide[n] + gap;
    });
    return mesh(pos);
  }

  // A wiper at rest at the foot of the windscreen: blade, arm and spindle. `up(x, z)` is how high the glass is, and [x, z] where each end lies.
  function wiper(add, mats, up, [x0, z0], [x1, z1], [px, pz]) {
    const on = (x, z, lift) => new T.Vector3(x, up(x, z) + lift, z), along = k => [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k], line = lift => Array.from({ length: 12 }, (_, i) => on(...along(i / 11), lift));
    add(new T.TubeGeometry(new T.CatmullRomCurve3(line(.006)), 40, .0035, 5), mats.rubber); add(new T.TubeGeometry(new T.CatmullRomCurve3(line(.013)), 40, .0048, 6), mats.gloss);
    const [mx, mz] = along(.46), pivot = new T.Vector3(px, up(px, pz) + .012, pz); add(new T.TubeGeometry(new T.CatmullRomCurve3([pivot, new T.Vector3((px + mx) / 2, up((px + mx) / 2, (pz + mz) / 2) + .03, (pz + mz) / 2), on(mx, mz, .02)]), 20, .0058, 6), mats.gloss);
    add(new T.CylinderGeometry(.013, .015, .022, 20).translate(pivot.x, pivot.y, pz), mats.gloss);
  }

  // A number plate, pressed, with its border and screws
  function plate(text) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), w = c.width = 512, h = c.height = 120; const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#f4f6fc'); k.addColorStop(1, '#d5d9e6'); g.fillStyle = k; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#14141f'; g.lineWidth = 5; g.beginPath(); g.roundRect(7, 7, w - 14, h - 14, 12); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 88px Archivo, Arial, sans-serif'; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(text, w / 2 + 2, h / 2 + 8); g.fillStyle = '#10101c'; g.fillText(text, w / 2, h / 2 + 6);
    for (const x of [28, w - 28]) { g.fillStyle = '#8d93a6'; g.beginPath(); g.arc(x, h / 2, 7, 0, 7); g.fill(); g.strokeStyle = '#4a4e5e'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 4, h / 2 - 4); g.lineTo(x + 4, h / 2 + 4); g.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  /* ---------- what the shader adds to the skin ----------
     `m` is the position in metres, `az` the distance from the centre line, `v` the height around the section. */

  const tools = `
    float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    float fill(float d, float px){ return 1. - smoothstep(0., px, d); }
    // Distance to the nearest gap between panels
    float seams(vec3 m){
      float az = abs(m.z), d = 1.;
      if (az > .7 && m.y > .232 && m.y < .95) { d = min(d, abs(m.x - .84 + .1 * smoothstep(.3, .85, m.y))); d = min(d, abs(m.x + .46 + .13 * smoothstep(.35, .9, m.y))); }
      if (az > .7 && m.x > -.47 && m.x < .85) d = min(d, abs(m.y - .235));
      if (m.x > .95 && m.x < 2.13 && m.y > .7) d = min(d, abs(az - .735 + .075 * smoothstep(1.2, 2.1, m.x)));
      if (az < .665 && m.y > .69) d = min(d, abs(m.x - 2.2 + az * az * .2));
      if (az < .66 && m.y > .9) d = min(d, abs(m.x + 1.98));
      if (az < .67 && m.x < -2.2) d = min(d, abs(m.y - .575));
      if (m.x < -1.98 && m.y > .575) d = min(d, abs(az - .665));
      return d;
    }
    // Height of the pressed metal above the plain skin: creases, domes and gaps
    float relief(vec3 m){
      float az = abs(m.z), side = smoothstep(.62, .78, az), h = 0.;
      float y1 = .795 - .012 * m.x; h += .0105 * exp(-abs(m.y - y1) / .03) * side * smoothstep(-2.15, -1.5, m.x) * (1. - smoothstep(.9, 1.5, m.x));
      float y2 = .37 - .05 * m.x; h -= .02 * exp(-pow((m.y - y2) / .085, 2.)) * side * smoothstep(-.95, -.55, m.x) * (1. - smoothstep(.75, 1.1, m.x));
      float top = smoothstep(.69, .75, m.y) * smoothstep(1., 1.25, m.x), run = clamp((m.x - 1.) / 1.25, 0., 1.);
      h += .011 * exp(-abs(az - mix(.5, .25, run * run)) / .045) * top;
      h += .006 * exp(-pow(az / .1, 2.)) * top;
      h += .007 * (1. - smoothstep(-.006, .004, rbox(m.xy - vec2(-.37, .745), vec2(.097, .012), .011))) * side;
      float d = seams(m); h -= .0045 * exp(-d * d / .00003);
      return h;
    }
    float dMouth(vec3 m){ return rbox(vec2(abs(m.z), m.y - .272), vec2(.46 + (m.y - .272) * .5, .066), .03); }
    float dDuct(vec3 m){ float y = m.y - .335; return rbox(vec2(abs(m.z) - .675 - (y - .005) * .38, y), vec2(.085, .105), .03); }
    float seat(vec2 p, float lean){ p.x += (p.y - .6) * lean; float back = rbox(p - vec2(0., .84), vec2(.075, .22), .05), head = rbox(p - vec2(.005, 1.14), vec2(.045, .065), .035); return min(back, head); }`;

  // The kidneys in the nose, left and right: middle (from the centre line, height), half size, corner, and how far they lean outwards
  const KIDNEY = { z: .18, y: .548, w: .152, h: .1, r: .066, lean: .16 };

  // The boot lid: everything behind the hinge line, between the rear wings and above the bumper.
  const HINGE = [-1.98, .985];
  const markings = {
    body: `
      if (uPart > .5) { float lid = step(m.x, -1.98) * step(az, .665) * step(.575, m.y); if (uPart > 1.5 ? lid < .5 : lid > .5) discard; }
      for (int i = 0; i < 2; i++) { float ax = i == 0 ? ${AXLES[0].toFixed(3)} : ${AXLES[1].toFixed(3)}; if (az > .5 && length(m.xy - vec2(ax, ${TYRE})) < ${ARCH}) discard; }
      float side = step(.7, az), front = step(2.02, m.x), back = step(m.x, -2.14);
      float gap = 1. - smoothstep(.0016, .0022 + px * .8, seams(m));
      // Door handle, side gill and black lower trim
      float handle = fill(rbox(m.xy - vec2(-.37, .745), vec2(.095, .011), .01), px) * side;
      float gill = fill(rbox(vec2(m.x - 1.0 + (m.y - .62) * .35, m.y - .62), vec2(.02, .085), .012), px) * side;
      float sill = 1. - smoothstep(.2, .2 + px, m.y);

      // Nose: wide centre intake, brake ducts in the corners, then the kidneys
      float intake = front * fill(dMouth(m), px), duct = front * fill(dDuct(m), px);
      // Look into them: a net of hexagons some way back, dark walls round it, and one blade across each duct
      vec3 ray = normalize(m - vC), d1 = m + ray * .035 / max(.3, -ray.x), d2 = m + ray * .06 / max(.3, -ray.x);
      vec2 hx = vec2(d1.z, d1.y) / .026, ha = mod(hx, vec2(1., 1.732)) - vec2(.5, .866), hb = mod(hx - vec2(.5, .866), vec2(1., 1.732)) - vec2(.5, .866), hc = abs(dot(ha, ha) < dot(hb, hb) ? ha : hb);
      float net = mix(smoothstep(.36, .46, max(hc.x, dot(hc, vec2(.5, .866)))), .35, smoothstep(.005, .014, px)), blade = fill(abs(d2.y - .335 - (abs(d2.z) - .675) * .25) - .012, px);
      vec3 pit = vec3(.085, .09, .105) * (intake > duct ? net * step(dMouth(d1), 0.) : max(blade, .25 * net) * step(dDuct(d2), 0.)) + .006;
      vec2 kp = vec2(az - ${KIDNEY.z} - (m.y - ${KIDNEY.y}) * ${KIDNEY.lean}, m.y - ${KIDNEY.y}); float kd = rbox(kp, vec2(${KIDNEY.w}, ${KIDNEY.h}), ${KIDNEY.r}); if (front > .5 && kd < -.004) discard; // open: the grille itself is js, see kidneys()
      float surround = front * fill(kd - .016, px);

      // Tail: black diffuser and slim reflectors
      float df = .4 - .24 * smoothstep(-2.36, -2.14, m.x); float diffuser = back * (1. - smoothstep(df, df + px, m.y));
      float mirror = back * fill(rbox(vec2(az - .74, m.y - .47), vec2(.035, .012), .006), px);
      trim = max(max(sill, gill), max(max(intake, duct), diffuser));
      trim = max(trim, surround);
      paint *= 1. - .95 * gap; trim = max(trim, gap); paint *= 1. - .25 * handle;
      paint = mix(paint, pit * 20., max(intake, duct)); // trim takes a twentieth of it

      // Headlamps: smoked lens, twin light rings and a bright projector in each
      vec2 lp = vec2(az - .645, m.y - .625 - (az - .645) * .17);
      float lens = front * fill(rbox(lp, vec2(.225, .043 + lp.x * .035), .016), px); glass = max(glass, lens);
      for (int i = 0; i < 2; i++) {
        vec2 q = lp - vec2(i == 0 ? -.108 : .065, -.001); float r = abs(rbox(q, vec2(.07, .028), .012)) - .003;
        float open = 1. - step(.008, q.y) * step(abs(q.x), .05);
        glow += uLamp * lens * (fill(r, px) * open * 3.4 + (1. - smoothstep(.006, .015, length(q))) * 4. + exp(-max(r, 0.) * 60.) * .16);
      }
      // Tail lamps: smoked lens with the L-shaped light
      vec2 tp = vec2(az - .66, m.y - .79); float reach = smoothstep(-2.3, -2.12, m.x); float tail = back * fill(rbox(tp - vec2(0., .02 * reach), vec2(.275, .062 * (1. - reach)), .02 * (1. - reach)), px); glass = max(glass, tail);
      float ell = max(fill(abs(tp.y + .03) - .0085, px) * step(-.235, tp.x), fill(abs(tp.x - .1 - tp.y * .5) - .012, px) * step(-.035, tp.y) * step(tp.y, .045));
      glow += vec3(1., .03, .025) * tail * (ell * (4.2 + 3. * uStop) + .16 + exp(-abs(tp.y + .03) * 34.) * .55 + uStop * (.5 + 2.6 * fill(rbox(tp - vec2(-.05, .012), vec2(.12, .012), .008), px)));
      glow += vec3(.6, .01, .01) * mirror;
      if (!gl_FrontFacing) { trim = 1.; glass = chrome = 0.; glow = vec3(0.); }`,
    cabin: `
      px += fwidth(v);
      // Windscreen, side windows with the kink at the rear corner, and rear screen
      float screen = smoothstep(.55, .55 + px, v) * smoothstep(.33 - .1 * az, .33 - .1 * az + px, m.x);
      float rear = smoothstep(.6, .6 + px, v) * (1. - smoothstep(-.9, -.9 + px, m.x)) * smoothstep(-1.83, -1.83 + px, m.x);
      float top = .5 - .3 * smoothstep(-.6, -1.3, m.x) - .05 * smoothstep(.25, .8, m.x), kink = -1.27 + .2 * (1. - smoothstep(.06, .22, v));
      float side = smoothstep(.06, .06 + px, v) * (1. - smoothstep(top, top + px, v)) * smoothstep(kink, kink + px, m.x) * (1. - smoothstep(.85, .85 + px, m.x));
      float edge = smoothstep(.03, .03 + px, v) * (1. - smoothstep(top + .03, top + .03 + px, v)) * smoothstep(kink - .035, kink - .035 + px, m.x) * (1. - smoothstep(.89, .89 + px, m.x));
      float post = side * (1. - smoothstep(.024, .024 + px, abs(m.x + .56 + (m.y - .95) * .25)));
      glass = max(max(screen, rear), side); trim = max(edge - side, post); paint *= 1. - .85 * (1. - smoothstep(0., .014, v));
      if (glass > 0.) {
        // Look through the glass: seats, steering wheel and a line of light along the dashboard
        vec3 ray = normalize(m - vC), cabinLight = vec3(0.); float far = 9.;
        for (int i = 0; i < 2; i++) {
          float z0 = i == 0 ? .36 : -.36, t = (z0 - m.z) / ray.z;
          if (abs(ray.z) > .12 && t > 0. && t < 2.2) { vec3 q = m + ray * t; float s = fill(seat(vec2(q.x + .3, q.y), -.32), .012); if (s > .5 && t < far) { far = t; cabinLight = vec3(.03, .024, .026) * smoothstep(.5, 1.3, q.y); } }
          t = (-.34 - m.x) / ray.x;
          if (abs(ray.x) > .25 && t > 0. && t < 2.6) { vec3 q = m + ray * t; float s = fill(min(rbox(vec2(q.z - z0, q.y - .82), vec2(.2, .24), .09), rbox(vec2(q.z - z0, q.y - 1.13), vec2(.1, .065), .04)), .012); if (s > .5 && t < far) { far = t; cabinLight = vec3(.034, .027, .028) * smoothstep(.5, 1.3, q.y); } }
        }
        float t = (.6 - m.x) / ray.x; if (t > 0. && t < far) { vec3 q = m + ray * t; cabinLight += vec3(.25, .4, 1.) * (1. - smoothstep(.004, .016, abs(q.y - .93))) * step(abs(q.z), .62) * .3 * uNight; }
        t = (.42 - m.x) / ray.x; if (t > 0. && t < far) { vec3 q = m + ray * t; cabinLight += vec3(.03) * (1. - smoothstep(.014, .024, abs(length(q.yz - vec2(.93, -.36)) - .16))); }
        glow += cabinLight * glass * (1. - post);
      }
      // The third brake light, at the top of the rear screen
      glow += vec3(1., .04, .03) * rear * uStop * 5. * fill(rbox(vec2(az, m.x + .955), vec2(.13, .006), .005), px);`
  };

  // Another car can bring its own markings: `own` is { tools, pressed, key }, where `pressed` are the markings with creases.
  /* How far a point is from being solid. Two ways: along a flat plane, or, when uDir is zero, outwards from where the car will stop.
     The second way has no edge: the street is put together from small blocks, each with its own moment, low ones first. */
  const FRONT = `
    float front(vec3 w){
      if (dot(uDir, uDir) > .5) return dot(w, uDir);
      if (uCut > 900.) return 0.;
      vec3 size = w.y < .12 ? vec3(1.5, 9., 1.5) : vec3(.8, .6, .8), c = floor((w + vec3(.013, .017, .011)) / size), m = (c + .5) * size;
      float luck = fract(sin(dot(c, vec3(12.99, 78.23, 37.72))) * 43758.5);
      return length(m.xz - vec2(0., 8.7)) + max(m.y, 0.) * .9 + luck * luck * 9.;
    }`;
  function material(options, u, marks, extra, own) {
    const m = new T.MeshPhysicalMaterial(options); m.userData.studio = true;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, extra);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vM, vC; varying vec2 vV;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vM = position;' + (marks ? 'vV = uv; vC = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;' : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vM, vC; varying vec2 vV; uniform vec3 uDir; uniform float uCut;' + FRONT + (marks ? ' uniform vec3 uLamp; uniform float uNight, uPart, uStop; uniform mat3 normalMatrix;' + (own ? own.tools : tools) : ''))
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (front(vW) > uCut) discard;');
      if (!marks) return;
      s.fragmentShader = s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 m = vM, paint = diffuseColor.rgb, glow = vec3(0.); float v = vV.y, az = abs(m.z), trim = 0., glass = 0., chrome = 0.;
          float px = fwidth(m.x) + fwidth(m.y) + fwidth(m.z) + .0006;
          { ${marks} }
          float bare = (1. - trim) * (1. - glass) * (1. - chrome);
          diffuseColor.rgb = mix(mix(mix(paint, max(paint * .05, vec3(.01)), trim), vec3(.006, .007, .011), glass), vec3(.78, .8, .84), chrome);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(mix(roughnessFactor, .5, trim), .035, glass), .16, chrome);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor * bare, 1., chrome);')
        // Press the creases into the surface normal, then scatter metallic flake under the lacquer.
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          ${marks === (own ? own.pressed : markings.body) ? `float e = .0014, h0 = relief(m); vec3 slope = vec3(relief(m + vec3(e, 0., 0.)) - h0, relief(m + vec3(0., e, 0.)) - h0, relief(m + vec3(0., 0., e)) - h0) / e;
          slope = normalMatrix * slope / length(normalMatrix[0]); slope -= normal * dot(slope, normal);
          normal = normalize(normal - slope * (1. - glass) * (1. - smoothstep(.02, .07, px)));` : ''}
          vec3 coat = normal; vec3 cell = floor(m * 420.); float near = 1. - smoothstep(.0012, .005, px);
          normal = normalize(normal + (fract(sin(vec3(dot(cell, vec3(12.9, 78.2, 37.7)), dot(cell, vec3(39.3, 11.1, 83.2)), dot(cell, vec3(73.1, 52.2, 9.1)))) * 43758.5) - .5) * .13 * near * mix(.22, 1., smoothstep(.0013, .0034, px)) * bare);`)
        .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal = coat;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= (1. - trim * .75) * (1. - chrome);');
    };
    m.customProgramCacheKey = () => own && marks ? own.key + (marks === own.pressed) : marks === markings.body ? 'car-body' : marks ? 'car-cabin' : 'car-part';
    return m;
  }

  /* ---------- small parts ---------- */

  // The roundel, for the bonnet, the boot and the wheel caps.
  function roundel() {
    const c = document.createElement('canvas'), n = 256, g = c.getContext('2d'), o = n / 2; c.width = c.height = n * 2; g.scale(2, 2);
    const disc = (r, fill) => { g.beginPath(); g.arc(o, o, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); };
    disc(127, '#e8ebf2'); disc(119, '#0b0c10'); disc(72, '#e8ebf2');
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(o, o); g.arc(o, o, 66, i * Math.PI / 2, (i + 1) * Math.PI / 2); g.closePath(); g.fillStyle = i % 2 ? '#ffffff' : '#0f7fd6'; g.fill(); }
    g.fillStyle = '#ffffff'; g.font = '800 46px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['B', -0.72], ['M', 0], ['W', 0.74]].forEach(([l, a]) => { g.save(); g.translate(o, o); g.rotate(a); g.fillText(l, 0, -94); g.restore(); });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  /* `style` sets the wheels of the cars apart: how many pairs of spokes, how far the two of a pair stand apart at the hub and at the rim,
     and whether one big nut holds the wheel instead of five bolts. */
  function wheel(mats, { pairs = 5, start = .17, fan = .62, lock = false } = {}) {
    const spin = new T.Group(), p = (r, z) => new T.Vector2(r, z), lathe = (pts, m) => { const o = new T.Mesh(new T.LatheGeometry(pts, 64).rotateX(Math.PI / 2), m); spin.add(o); return o; };
    // Low-profile tyre with rounded shoulders and grooves
    lathe([p(.275, -.125), p(.3, -.136), p(.328, -.128), p(.343, -.106), p(.345, -.06), p(.338, -.057), p(.338, -.047), p(.345, -.044), p(.345, -.006), p(.338, -.004), p(.338, .004), p(.345, .006), p(.345, .044), p(.338, .047), p(.338, .057), p(.345, .06), p(.343, .106), p(.334, .121), p(.3305, .1235), p(.327, .1275), p(.322, .1285), p(.312, .134), p(.308, .1325), p(.304, .1365), p(.29, .134), p(.275, .125)], mats.rubber);
    // Rim: polished lip, then a dark barrel behind the spokes
    lathe([p(.259, .066), p(.264, .112), p(.273, .13), p(.282, .128), p(.284, .104)], mats.alloy);
    lathe([p(.268, .104), p(.255, .03), p(.25, -.115)], mats.dark);
    // Brake disc with its bell
    lathe([p(.085, -.002), p(.2, -.002), p(.2, -.03), p(.085, -.03)], mats.steel); lathe([p(.001, .02), p(.08, .018), p(.088, -.004)], mats.dark);
    // The disc is drilled, in curved rows
    for (let i = 0; i < 14; i++) for (let k = 0; k < 4; k++) { const a = i * Math.PI / 7 + k * .13, r = .108 + k * .0235; spin.add(new T.Mesh(new T.CircleGeometry(.0052, 8).translate(Math.cos(a) * r, Math.sin(a) * r, -.0012), mats.dark)); }
    // Double spokes that fan out towards the rim: polished faces, dark sides
    for (let i = 0; i < pairs; i++) for (const s of [-1, 1]) {
      const a = r => s * (start + (r - .04) * fan), at = (r, w) => [Math.cos(a(r)) * r - Math.sin(a(r)) * w, Math.sin(a(r)) * r + Math.cos(a(r)) * w], shape = new T.Shape();
      const rs = [.036, .09, .15, .21, .268], slim = Math.sqrt(5 / pairs), edge = [...rs.map(r => at(r, (.0105 + r * .022) * slim)), ...rs.slice().reverse().map(r => at(r, (-.0105 - r * .022) * slim))];
      edge.forEach(([x, y], j) => j ? shape.lineTo(x, y) : shape.moveTo(x, y)); shape.closePath();
      const g = new T.ExtrudeGeometry(shape, { depth: .02, bevelEnabled: true, bevelSize: .0035, bevelThickness: .005, bevelSegments: 2 }), q = g.attributes.position;
      for (let k = 0; k < q.count; k++) { const r = Math.hypot(q.getX(k), q.getY(k)); q.setZ(k, q.getZ(k) + .052 + .42 * r * r); }
      g.rotateZ(i * Math.PI * 2 / pairs + Math.PI / 2); g.computeVertexNormals(); spin.add(new T.Mesh(g, [mats.alloy, mats.gun]));
    }
    // Hub, five bolts and the small roundel on the cap
    lathe([p(.0001, .088), p(.036, .088), p(.041, .084), p(.05, .07), p(.056, .05)], mats.gun);
    if (lock) { spin.add(new T.Mesh(new T.CylinderGeometry(.043, .047, .016, 6).rotateX(Math.PI / 2).translate(0, 0, .079), mats.alloy)); spin.add(new T.Mesh(new T.TorusGeometry(.0345, .0022, 8, 40).translate(0, 0, .0885), mats.alloy)); }
    else for (let i = 0; i < 5; i++) spin.add(new T.Mesh(new T.CylinderGeometry(.0075, .0075, .03, 6).rotateX(Math.PI / 2).translate(Math.cos(i * 1.2566 + .942) * .062, Math.sin(i * 1.2566 + .942) * .062, .062), mats.steel));
    spin.add(new T.Mesh(new T.CircleGeometry(.033, 32).translate(0, 0, .0888), mats.badge));
    spin.add(new T.Mesh(new T.CylinderGeometry(.0032, .004, .03, 8).rotateX(Math.PI / 2 - .5).translate(0, -.247, .085), mats.gun)); // valve
    return spin;
  }

  /* The grille: two open kidneys with a polished frame, a thin line of light inside it, upright blades and the radiator behind.
     `face(y, z)` gives how far forward the bodywork is at that spot. */
  function kidneys(mats, add, face, light) {
    const { z, y, w, h, r, lean } = KIDNEY, v = (s, u, k, out) => new T.Vector3(face(y + k, z + u + k * lean) + out, y + k, s * (z + u + k * lean));
    // Round the outline, `inset` in from the edge
    const outline = (s, inset, out) => { const p = [], a = w - inset, b = h - inset, c = r - inset; for (const [q, [x, k]] of [[a - c, b - c], [c - a, b - c], [c - a, c - b], [a - c, c - b]].entries()) for (let i = 0; i <= 8; i++) { const n = (q + i / 8) * Math.PI / 2; p.push(v(s, x + Math.cos(n) * c, k + Math.sin(n) * c, out)); } return new T.CatmullRomCurve3(p, true, 'centripetal'); };
    for (const s of [-1, 1]) {
      const ring = (inset, out, thick, m) => add(new T.TubeGeometry(outline(s, inset, out), 140, thick, 12, true), m);
      ring(-.002, .004, .0135, mats.chrome); ring(.013, -.004, .008, mats.gloss); ring(.0185, .001, .0032, light);
      // A dark sleeve leads back to the radiator
      const front = outline(s, .004, 0).getPoints(80), pos = [], index = []; front.forEach((p, i) => { pos.push(p.x, p.y, p.z, 2.2, p.y, p.z); if (i) { const q = i * 2; index.push(q - 2, q, q - 1, q, q + 1, q - 1); } });
      const sleeve = new T.BufferGeometry(); sleeve.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); sleeve.setIndex(index); sleeve.computeVertexNormals(); add(sleeve, mats.dark);
      // Blades: thin, deep and rounded in front
      for (let i = -4; i <= 4; i++) {
        const u = i * .0305, reach = Math.abs(u) > w - r ? h - r + Math.sqrt(Math.max(0, r * r - (Math.abs(u) - w + r) ** 2)) : h, tip = [], n = 12; for (let j = 0; j <= n; j++) tip.push([-1 + 2 * j / n].map(k => v(s, u, k * (reach - .012), -.012))[0]);
        add(new T.TubeGeometry(new T.CatmullRomCurve3(tip), 24, .0052, 8), mats.chrome);
        const blade = [], tie = []; tip.forEach((p, j) => { blade.push(p.x, p.y, p.z, p.x - .05, p.y, p.z); if (j) { const q = j * 2; tie.push(q - 2, q, q - 1, q, q + 1, q - 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(blade), 3)); g.setIndex(tie); g.computeVertexNormals(); add(g, mats.vane);
      }
    }
    add(new T.BoxGeometry(.02, .24, .72).translate(2.2, y, 0), mats.dark); for (let i = -4; i <= 4; i++) add(new T.BoxGeometry(.006, .004, .7).translate(2.212, y + i * .022, 0), mats.gun);
  }

  /* Joins the pieces in `group` that share a material into one, because each piece is an order of its own for the graphics card, up to
     three times a frame: for the picture, its shadow and its reflection. Pieces that move by themselves, or are in `keep`, stay apart.
     With `deep` it also does the groups inside. */
  function weld(group, { keep = [], deep = false } = {}) {
    const bags = new Map(), done = new Map();
    for (const o of [...group.children]) {
      if (deep && o.isGroup) weld(o, { keep, deep });
      if (!o.isMesh || o.children.length || !o.visible || keep.includes(o)) continue;
      const { geometry: g } = o, ms = [o.material].flat(), n = g.index ? g.index.count : g.attributes.position.count; o.updateMatrix();
      for (const part of ms.length > 1 ? g.groups : [{ start: 0, count: n, materialIndex: 0 }]) { const m = ms[part.materialIndex]; if (!bags.has(m)) bags.set(m, []); bags.get(m).push({ o, g, start: part.start, count: Math.min(part.count, n - part.start) }); }
    }
    for (const [m, list] of bags) {
      const first = list[0].o; if (list.length < 2 && !Array.isArray(first.material)) continue;
      let verts = 0, total = 0; const at = list.map(p => { const v = verts; verts += p.g.attributes.position.count; total += p.count; return v; });
      const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), uv = new Float32Array(verts * 2), index = new Uint32Array(total), geo = new T.BufferGeometry(); let k = 0;
      list.forEach(({ o, g, start, count }, i) => {
        const b = new T.BufferGeometry(); b.setAttribute('position', g.attributes.position.clone()); b.setAttribute('normal', g.attributes.normal.clone()); b.applyMatrix4(o.matrix);
        pos.set(b.attributes.position.array, at[i] * 3); nor.set(b.attributes.normal.array, at[i] * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, at[i] * 2);
        for (let j = start; j < start + count; j++) index[k++] = at[i] + (g.index ? g.index.getX(j) : j);
        done.set(o, true);
      });
      geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(new T.BufferAttribute(index, 1));
      const one = new T.Mesh(geo, m); one.castShadow = first.castShadow; one.receiveShadow = first.receiveShadow; one.renderOrder = first.renderOrder; group.add(one);
    }
    for (const o of done.keys()) group.remove(o);
    return group;
  }

  // A brake caliper that reaches over the disc: a bevelled block along the arc, with its pistons, a rib and the bolts
  function caliper(front, side) {
    const a = front ? .62 : .5, at = (r, t) => [Math.cos(t) * r, Math.sin(t) * r], s = new T.Shape(), n = 14, line = []; for (let i = 0; i <= n; i++) line.push(at(.212, -a + 2 * a * i / n)); for (let i = n; i >= 0; i--) line.push(at(.124 + .012 * Math.cos((i / n - .5) * 9), -a * .9 + 1.8 * a * i / n));
    line.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); const bits = [new T.ExtrudeGeometry(s, { depth: .062, bevelEnabled: true, bevelSize: .007, bevelThickness: .009, bevelSegments: 3 }).translate(0, 0, -.046)];
    for (let i = 0; i < (front ? 3 : 2); i++) { const [x, y] = at(.168, (i - (front ? 1 : .5)) * .36); bits.push(new T.CylinderGeometry(.019, .022, .012, 24).rotateX(Math.PI / 2).translate(x, y, .03)); }
    for (const t of [-a * .86, a * .86]) { const [x, y] = at(.19, t); bits.push(new T.CylinderGeometry(.008, .008, .014, 6).rotateX(Math.PI / 2).translate(x, y, .03)); }
    return bits.map(g => g.rotateZ(front === side > 0 ? Math.PI : 0)); // in front of the rear axle and behind the front one
  }

  // Four wheels from one, so they are built once. Only what gives the shadow its shape casts one.
  function wheelSet(mats, style) {
    const one = weld(wheel(mats, style)); one.traverse(o => { if (o.isMesh) o.castShadow = [mats.rubber, mats.alloy, mats.gun].includes(o.material); });
    return () => one.clone();
  }

  /* What there is to see from below, for a car that leaves the ground: trays with ribs and bolts, a brace, the exhaust from end to end,
     and the arms, springs and shafts at the wheels. Everything of one material is joined into one mesh. */
  function* underbody(mats, add) {
    const bags = new Map(), put = (m, g) => { if (!bags.has(m)) bags.set(m, []); bags.get(m).push(g); };
    const box = (m, w, h, d, x, y, z, turn = 0) => put(m, new T.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z));
    const tray = (m, points, y, deep = .012) => { const s = new T.Shape(); points.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); s.closePath(); put(m, new T.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, y, 0)); };
    const tube = (m, points, r, n = 10) => put(m, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 8, r, n));
    const bolt = (x, z, y = .127) => put(mats.steel, new T.CylinderGeometry(.013, .015, .014, 6).translate(x, y, z));
    for (const s of [-1, 1]) {
      yield; // Four long trays, two a side, with pressed ribs
      for (const [a, b] of [[-.9, .03], [.07, 1.02]]) {
        tray(mats.tray, [[a, s * .15], [b, s * .15], [b, s * .8], [a, s * .8]], .15);
        for (const z of [.27, .4, .53, .66]) box(mats.tray, b - a - .2, .012, .035, (a + b) / 2, .129, s * z);
        for (const x of [a + .05, (a + b) / 2, b - .05]) for (const z of [.2, .75]) bolt(x, s * z);
      }
      for (const x of [-.82, .94]) box(mats.gloss, .1, .03, .05, x, .122, s * .835); // jacking points
      // The brace: flat bars that meet under the tunnel
      const bar = (x0, z0, x1, z1) => box(mats.alloyed, Math.hypot(x1 - x0, z1 - z0), .014, .05, (x0 + x1) / 2, .112, s * (z0 + z1) / 2, -Math.atan2(s * (z1 - z0), x1 - x0));
      bar(.98, .62, .3, .03); bar(-.86, .62, -.2, .03); for (const [x, z] of [[.98, .62], [.3, .05], [-.86, .62], [-.2, .05]]) bolt(x, s * z, .1);
      yield; // Exhaust: two pipes down the tunnel, apart round the differential, into the silencer and out to the four tips
      tube(mats.steel, [[1.1, .16, s * .16], [.85, .135, s * .062], [.2, .13, s * .058], [-.8, .13, s * .058], [-1.1, .15, s * .2], [-1.55, .16, s * .27], [-1.86, .19, s * .27]], .034);
      for (const q of [.4, .525]) tube(mats.steel, [[-2.1, .2, s * .42], [-2.25, .25, s * q], [-2.4, .285, s * q]], .03);
      for (const x of [.75, .5, -.62]) put(mats.steel, new T.TorusGeometry(.038, .007, 8, 20).rotateY(Math.PI / 2).translate(x, .13, s * .058));
      for (const ax of AXLES) {
        yield; const f = ax > 0 ? 1 : -1;
        // Lower arm, track rod, damper and coil spring
        tube(mats.alloyed, [[ax + .2, .17, s * .3], [ax + .07, .18, s * .56], [ax, .2, s * .72]], .022); tube(mats.alloyed, [[ax - .2, .17, s * .3], [ax - .07, .18, s * .56], [ax, .2, s * .72]], .022);
        tube(mats.steel, [[ax + f * .14, .23, s * .3], [ax + f * .11, .235, s * .7]], .012, 8);
        tube(mats.steel, [[ax, .22, s * .6], [ax, .52, s * .54]], .022);
        const coil = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 9; coil.push([ax + Math.cos(a) * .05, .27 + i / 60 * .24, s * (.59 - i / 60 * .05) + Math.sin(a) * .05]); }
        put(mats.caliper, new T.TubeGeometry(new T.CatmullRomCurve3(coil.map(p => new T.Vector3(...p))), 180, .009, 6));
        put(mats.rubber, new T.CylinderGeometry(.034, .046, .1, 16).rotateX(s * Math.PI / 2).translate(ax, .24, s * .63));
      }
      tube(mats.steel, [[AXLES[1], .25, s * .1], [AXLES[1], .25, s * .7]], .02); // half shaft
      box(mats.gloss, .22, .07, .012, 1.98, .125, s * .46); box(mats.gloss, .16, .05, .012, 1.2, .13, s * .47); // small fences ahead of the wheels
    }
    yield; // Close the bumpers underneath, from edge to edge of the bodywork
    for (const [a, b] of [[1.915, 2.35], [-2.44, -1.775]]) {
      const pos = [], index = [], n = 16; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; for (const s of [-1, 1]) pos.push(x, under(x) + .004, s * width(x) * .905); if (i) { const q = i * 2; index.push(q - 2, q, q - 1, q, q + 1, q - 1); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(index); g.computeVertexNormals(); put(mats.dark, g);
    }
    // Nose: a tray with cooling slots and a polished skid plate
    tray(mats.tray, [[1.08, -.45], [1.86, -.45], [1.96, -.62], [2.16, -.6], [2.26, -.36], [2.26, .36], [2.16, .6], [1.96, .62], [1.86, .45], [1.08, .45]], .152);
    tray(mats.alloyed, [[1.18, -.2], [1.62, -.27], [1.8, -.27], [1.8, .27], [1.62, .27], [1.18, .2]], .136, .008);
    for (let i = 0; i < 5; i++) box(mats.dark, .022, .006, .3, 1.36 + i * .075, .121, 0); for (let i = -3; i <= 3; i++) box(mats.dark, .12, .006, .05, 2.03, .132, i * .13);
    for (const z of [-.23, .23]) for (const x of [1.66, 1.76]) bolt(x, z, .12); for (const z of [-.4, .4]) for (const x of [1.14, 1.5, 1.82]) bolt(x, z, .134);
    yield; // Tunnel with its centre silencer; subframes; differential; rear silencer
    put(mats.steel, new T.CylinderGeometry(1, 1, .46, 28).rotateZ(Math.PI / 2).scale(1, .045, .115).translate(-.05, .135, 0));
    for (const ax of AXLES) box(mats.alloyed, .09, .045, .84, ax + (ax > 0 ? -.27 : .27), .155, 0); box(mats.alloyed, .09, .045, .84, AXLES[1] - .24, .175, 0);
    put(mats.alloyed, new T.SphereGeometry(1, 24, 16).scale(.15, .085, .12).translate(AXLES[1], .225, 0)); for (let i = -2; i <= 2; i++) box(mats.alloyed, .24, .012, .012, AXLES[1], .145, i * .035);
    put(mats.steel, new T.CylinderGeometry(1, 1, 1.02, 32).rotateX(Math.PI / 2).scale(.15, .07, 1).translate(-1.99, .2, 0)); for (const z of [-.36, .36]) put(mats.alloyed, new T.CylinderGeometry(1, 1, .03, 32).rotateX(Math.PI / 2).scale(.157, .077, 1).translate(-1.99, .2, z));
    for (const [m, list] of bags) {
      const flat = list.map(g => g.index ? g.toNonIndexed() : g), g = new T.BufferGeometry();
      for (const [key, n] of [['position', 3], ['normal', 3]]) { const to = new Float32Array(flat.reduce((c, o) => c + o.attributes[key].array.length, 0)); let at = 0; for (const o of flat) { to.set(o.attributes[key].array, at); at += o.attributes[key].array.length; } g.setAttribute(key, new T.BufferAttribute(to, n)); }
      add(g, m);
    }
  }

  // What the lamps add around a car: light on the road, flares at (x, y, ±z) and the shadow underneath.
  function headlights(car, x, y, z) {
    // Headlamp light: a pool on the road, and a soft flare in front of each lamp
    const soft = (frag, color) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uColor: { value: new T.Color(color) }, uOn: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uColor; uniform float uOn; varying vec2 vP; void main(){ ' + frag + ' }' });
    const flare = (color) => { const m = soft('float d = length(vP - .5) * 2.; float a = pow(max(0., 1. - d), 3.) * .34 + exp(-d * 16.) * .5; gl_FragColor = vec4(uColor, a * (1. - smoothstep(.8, 1., d)) * vK * uOn);', color); m.fragmentShader = 'varying float vK; ' + m.fragmentShader;
      m.vertexShader = 'uniform float uOn; varying vec2 vP; varying float vK; void main(){ vP = uv; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); vec3 f = normalize((modelViewMatrix * vec4(1., 0., 0., 0.)).xyz); float k = smoothstep(.05, .85, dot(f, normalize(-c.xyz))); vK = k; c.xy += position.xy * (.35 + k * .9); gl_Position = projectionMatrix * c; }'; return m; };
    car.lights = new T.Group(); car.add(car.lights);
    const pool = soft(`vec2 q = vec2(vP.x, (vP.y - .5)); float a = 0.;
      for (int i = 0; i < 2; i++) { float c = (i == 0 ? -1. : 1.) * (.085 + q.x * .05), w = .05 + q.x * .24; a += exp(-pow((q.y - c) / w, 2.) * 2.2); }
      gl_FragColor = vec4(uColor, a * smoothstep(0., .05, q.x) * pow(1. - q.x, 1.7) * .62 * uOn);`, '#dfe8ff');
    car.lights.add(new T.Mesh(new T.PlaneGeometry(15, 9).rotateX(-Math.PI / 2).translate(11, .07, 0), pool));
    const red = soft('float d = length((vP - .5) * vec2(2., 2.)); gl_FragColor = vec4(uColor, pow(max(0., 1. - d), 2.) * .55 * uOn);', '#ff1a1a');
    car.lights.add(new T.Mesh(new T.PlaneGeometry(4.4, 5).rotateX(-Math.PI / 2).translate(-4.6, .065, 0), red));
    const white = flare('#dce6ff'); white.depthTest = false;
    for (const s of [-1, 1]) { const f = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), white); f.position.set(x, y, s * z); f.renderOrder = 5; car.lights.add(f); }
    car.glare = [pool, red, white];
    // A soft contact shadow pins it to the road
    const under = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOn: { value: 1 } }, vertexShader: 'varying vec2 vP; void main(){ vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vP; void main(){ vec2 q = abs(vP - .5) * 2.; float a = (1. - smoothstep(.55, 1., q.x)) * (1. - smoothstep(.45, 1., q.y)); gl_FragColor = vec4(0., 0., .01, a * .8); }' });
    car.shade = new T.Mesh(new T.PlaneGeometry(8.6, 4).rotateX(-Math.PI / 2).translate(0, .05, 0), under); car.add(car.shade);
  }

  let shapes;
  // Reflections, kept for each canvas and theme so that changing the colours is quick.
  const skies = new WeakMap();

  window.CAR = { FRONT,
    curve,
    parts: { SCALE, TYRE, AXLES, skin, material, wheelSet, weld, headlights, surface, facing, arches, lettering, wiper, plate, caliper }, // also used by js/car911.js
    // The shapes are the same for every car, so they are only worked out once.
    shapes: (fine = SCENE.kit.load.touch ? .74 : 1) => shapes = shapes || { body: skin(bodySection, TAIL, NOSE, Math.round(120 * fine), 2 * Math.round(24 * fine), true), cabin: skin(cabinSection, -2.05, 1.12, Math.round(84 * fine), 2 * Math.round(18 * fine), false) },
    /* `u` holds uDir and uCut, the plane that divides solid from blueprint. `env` is what the paint reflects.
       With `boot` the lid is a part of its own: car.open(0 to 1) lifts it, and car.shine(where, how bright, time) makes the badge on it sparkle. */
    build(...all) { const steps = this.raise(...all); let s; do s = steps.next(); while (!s.done); return s.value; },
    // The same in steps, with a pause at each `yield`, for when the page is in use
    *raise(u, theme, env, lineMat, boot) {
      const car = new T.Group(), shell = new T.Group(); car.add(shell); shell.scale.setScalar(SCALE);
      const all = { envMap: env, envMapIntensity: 1.25 }, night = { value: 1 }, stop = { value: 0 }, make = (o, marks, part = 0) => material({ ...all, ...o }, u, marks, marks && { uLamp: { value: new T.Color('#eaf1ff') }, uNight: night, uStop: stop, uPart: { value: part } });
      const paint = { color: theme.car || theme.accent, metalness: .6, roughness: .33, clearcoat: 1, clearcoatRoughness: .025 };
      const mats = {
        rubber: make({ color: 0x0c0c0e, roughness: .86 }), alloy: make({ color: 0xdfe2ea, metalness: .95, roughness: .24 }), gun: make({ color: 0x23242b, metalness: .8, roughness: .34 }),
        dark: make({ color: 0x08080a, roughness: .55, side: T.DoubleSide }), steel: make({ color: 0x9a9ca4, metalness: 1, roughness: .34 }), gloss: make({ color: 0x07070a, roughness: .2, clearcoat: 1 }),
        caliper: make({ color: theme.caliper || '#1f63ff', roughness: .35, clearcoat: 1 }), paint: make(paint), pipe: make({ color: 0x8d9099, metalness: 1, roughness: .22, side: T.DoubleSide }), badge: make({ map: roundel(), roughness: .16, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.7 })
      };
      mats.script = make({ color: 0xe3e7f2, metalness: .3, roughness: .3, side: T.DoubleSide });
      if (boot) { mats.tray = make({ color: 0x3a3d48, metalness: .35, roughness: .55, clearcoat: .2, clearcoatRoughness: .4 }); mats.alloyed = make({ color: 0xb4bac8, metalness: .75, roughness: .36 }); }
      const { body, cabin } = CAR.shapes();
      const add = (g, m, into = shell) => { const o = new T.Mesh(g, m); into.add(o); return o; };
      const coats = [mats.paint, make(paint, markings.body, boot ? 1 : 0), make(paint, markings.cabin)]; add(body.g, coats[1]); add(cabin.g, coats[2]);
      // Whatever is fixed to the lid goes in `lid`, which keeps the car's own measurements but turns about the hinge.
      let lid = shell, pivot;
      if (boot) {
        pivot = new T.Group(); pivot.position.set(HINGE[0], HINGE[1], 0); shell.add(pivot); lid = new T.Group(); lid.position.set(-HINGE[0], -HINGE[1], 0); pivot.add(lid);
        coats.push(make({ ...paint, side: T.DoubleSide }, markings.body, 2)); add(body.g, coats[3], lid);
      }

      // Lay something flat on the bodywork, wherever the ray from `from` along `way` meets it.
      const target = new T.Mesh(body.g, new T.MeshBasicMaterial({ side: T.DoubleSide })), ray = new T.Raycaster();
      const stick = (g, m, from, way, lift = .004, into = shell) => {
        ray.set(new T.Vector3(...from), new T.Vector3(...way)); const hit = ray.intersectObject(target)[0]; if (!hit) return;
        const n = hit.face.normal.clone(); if (n.dot(ray.ray.direction) > 0) n.negate(); n.z = 0; n.normalize();
        const right = new T.Vector3(0, 1, 0).cross(n).normalize(), o = add(g, m, into); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, n.clone().cross(right), n));
        o.position.copy(hit.point).addScaledVector(n, lift); return o;
      };
      stick(new T.CircleGeometry(.04, 36), mats.badge, [2.265, 2, 0], [0, -1, 0]);
      // The badge on the boot is domed, with a polished rim
      const R = .054, dome = new T.CircleGeometry(R, 64, 0, Math.PI * 2), curved = new T.SphereGeometry(R * 1.9, 48, 16, 0, Math.PI * 2, 0, Math.asin(1 / 1.9)).rotateX(Math.PI / 2), cp = curved.attributes.position, cu = curved.attributes.uv; dome.dispose();
      curved.translate(0, 0, -R * 1.9 * Math.cos(Math.asin(1 / 1.9))); for (let i = 0; i < cp.count; i++) cu.setXY(i, cp.getX(i) / R / 2 + .5, cp.getY(i) / R / 2 + .5);
      const badge = stick(curved, mats.badge, [-4, .846, 0], [1, 0, 0], .004, lid);
      add(new T.TorusGeometry(R, .0042, 14, 72), mats.alloy, badge).position.z = .001;
      yield;
      const face = facing(body.g, 1, 1.7), rump = facing(body.g, -1, 2.1), hull = surface(bodySection), top = surface(cabinSection);
      mats.chrome = make({ color: 0xe9ecf4, metalness: 1, roughness: .09, envMapIntensity: 1.6 }); mats.vane = make({ color: 0x2a2c34, metalness: .7, roughness: .3, side: T.DoubleSide });
      const halo = new T.MeshBasicMaterial({ color: '#dfe9ff' }); yield; kidneys(mats, add, face, halo); yield;
      const plateMat = make({ map: plate('DEV 001'), roughness: .5 });
      stick(new T.PlaneGeometry(.46, .108), plateMat, [-4, .7, 0], [1, 0, 0], .012, lid); stick(new T.PlaneGeometry(.4, .085), plateMat, [4, .392, 0], [-1, 0, 0], .02);

      // Wheel wells and floor, so nothing shows through the arches
      arches(hull, AXLES, ARCH, add, mats.paint, mats.dark); yield;
      add(new T.BoxGeometry(2.02, .05, 1.5).translate(.07, .19, 0), mats.dark); add(new T.BoxGeometry(.9, .06, .94).translate(1.7, .19, 0), mats.dark); add(new T.BoxGeometry(.95, .06, .94).translate(-1.7, .23, 0), mats.dark);

      yield; if (boot) yield* underbody(mats, add); yield;

      // Door mirrors on double arms: a painted cap over a black base, with the glass set in its frame
      for (const s of [-1, 1]) {
        const X = .63, Y = .995, Z = s * .93, { pod, rim, looking } = CAR911; for (const g of [pod(s, -.32, Math.PI + .32)]) add(g.translate(X, Y, Z), mats.paint); add(pod(s, Math.PI + .32, Math.PI * 2 - .32).translate(X, Y, Z), mats.gloss); add(rim(s).translate(X, Y, Z), mats.gloss);
        add(looking(.2, .108, 2.9, s * .13).rotateY(s * .1).translate(X - .001, Y, Z), mats.chrome);
        for (const dy of [0, .035]) add(new T.BoxGeometry(.045, .011, .16).rotateX(s * -.3).translate(.69, .925 + dy, s * .83), mats.gloss);
      }
      for (const s of [0, 1]) wiper(add, mats, top.top, [.86 + s * .05, .62 - s * .56], [.93 - s * .03, .02 - s * .5], [.985, .5 - s * .56]);
      // Its type on the boot, right of the badge
      const back = (u, y0) => (across, up, out) => [rump(y0 + up, u + across) - .0012 - .0035 * out, y0 + up, u + across]; add(lettering('M8', .042, .014, .0085, back(.49, .868)), mats.script, lid);
      // Front lip, side blades, boot spoiler, roof fin and four exhausts
      add(new T.BoxGeometry(.34, .014, 1.26).translate(2.1, .142, 0), mats.gloss);
      for (const s of [-1, 1]) {
        add(new T.BoxGeometry(1.95, .022, .08).translate(.07, .148, s * .875), mats.gloss);
        add(new T.BoxGeometry(.2, .09, .012).translate(2.06, .185, s * .64), mats.gloss);
        for (const q of [.4, .525]) {
          add(new T.CylinderGeometry(.052, .052, .16, 28, 1, true).rotateZ(Math.PI / 2).translate(-2.44, .285, s * q), mats.pipe);
          add(new T.TorusGeometry(.05, .006, 10, 32).rotateY(Math.PI / 2).translate(-2.52, .285, s * q), mats.alloy); add(new T.CircleGeometry(.05, 24).rotateY(-Math.PI / 2).translate(-2.47, .285, s * q), mats.dark);
        }
      }
      for (let i = -2; i <= 2; i++) add(new T.BoxGeometry(.2, .13, .012).translate(-2.4, .24, i * .12), mats.gloss);
      const lip = []; for (let i = 0; i <= 16; i++) { const z = (i / 8 - 1) * .68; const x = -2.385 + z * z * .2; lip.push(new T.Vector3(x, hull.top(x, z) + .008, z)); }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(lip), 40, .013, 8), mats.gloss, lid);
      const fin = new T.Shape(); fin.moveTo(-.09, 0); fin.lineTo(.08, 0); fin.lineTo(-.055, .058); fin.lineTo(-.085, .05); fin.closePath();
      add(new T.ExtrudeGeometry(fin, { depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 2 }).translate(-.98, roof(-.98) - .008, -.006), mats.paint);

      yield; const wheels = [], wheel = wheelSet(mats); yield;
      for (const x of AXLES) for (const s of [-1, 1]) {
        const hub = new T.Group(); hub.position.set(x, TYRE, s * .8); if (s < 0) hub.rotation.y = Math.PI;
        const w = wheel(); w.userData.way = s; hub.add(w);
        for (const g of caliper(x > 0, s)) add(g, mats.caliper, hub); weld(hub, { keep: [w] });
        shell.add(hub); wheels.push(w); if (x > 0) (car.steering = car.steering || []).push(hub);
      }

      yield;
      // Contours for the blueprint view
      if (lineMat) {
        const ring = []; for (const x of AXLES) for (const z of [-.93, .93]) for (const r of [TYRE, .27, .05]) for (let i = 0; i < 28; i++) for (const k of [i, i + 1]) ring.push(x + Math.cos(k * Math.PI / 14) * r, TYRE + Math.sin(k * Math.PI / 14) * r, z);
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([...body.line, ...cabin.line, ...ring]), 3));
        car.lines = new T.LineSegments(g, lineMat); shell.add(car.lines);
      }

      headlights(car, 3.35, .96, .98); yield;

      shell.traverse(o => { if (o.isMesh && !wheels.includes(o.parent)) o.castShadow = o.material !== halo; }); weld(shell); if (boot) weld(lid);
      if (boot) {
        // Inside: a carpeted tub, a strip of light down each side and one under the lid, and struts that hold it up
        const tub = new T.Group(), lamp = new T.MeshBasicMaterial({ color: '#ffe3ba' }); shell.add(tub); tub.visible = false;
        add(new T.BoxGeometry(.8, .4, 1.36).translate(-2, .74, 0), make({ color: 0x23232c, roughness: .95, envMapIntensity: .3, side: T.BackSide }), tub);
        for (const s of [-1, 1]) { const pos = [], index = []; for (let i = 0; i <= 12; i++) { const y = .56 + i * .035, q = i * 2; pos.push(Math.min(-2.3, rump(y, s * .67) + .003), y, s * .668, -2.29, y, s * .668); if (i) index.push(q - 2, q, q - 1, q, q + 1, q - 1); } add(mesh(pos, index), mats.dark, tub); }
        add(new T.BoxGeometry(.17, .01, 1.34).translate(-2.38, .562, 0), mats.dark, tub); // from the tub to the edge of the opening
        add(new T.BoxGeometry(.05, .07, 1.34).translate(-1.965, .945, 0), mats.gloss, tub); add(new T.BoxGeometry(.05, .022, 1.2).translate(-2.4, .578, 0), mats.steel, tub);
        for (const s of [-1, 1]) add(new T.BoxGeometry(.6, .012, .01).translate(-2.02, .86, s * .64), lamp, tub);
        add(new T.BoxGeometry(.012, .012, .9).translate(-1.64, .87, 0), lamp, tub);
        add(new T.BoxGeometry(.3, .02, 1.16).translate(-2.15, .955, 0), mats.dark, lid); const strip = add(new T.BoxGeometry(.014, .012, .8).translate(-2.2, .942, 0), lamp, lid);
        const light = new T.PointLight('#ffd9a0', 0, 7, 1.6); light.position.set(-2.25, .78, 0); shell.add(light);
        const struts = [-1, 1].map(s => { const o = add(new T.CylinderGeometry(.009, .009, 1, 10), mats.steel, tub); o.userData.z = s * .6; return o; });
        const a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0);
        car.open = k => {
          const turn = k * 1.4; pivot.rotation.z = -turn; tub.visible = strip.visible = k > .002; light.intensity = 4.5 * Math.min(1, k * 2);
          const c = Math.cos(turn), s = Math.sin(turn);
          for (const o of struts) { a.set(-1.8, .8, o.userData.z); b.set(HINGE[0] - .2 * c - .03 * s, HINGE[1] + .2 * s - .03 * c, o.userData.z); o.position.copy(a).add(b).multiplyScalar(.5); b.sub(a); o.scale.y = b.length(); o.quaternion.setFromUnitVectors(up, b.normalize()); }
        };
        // Light that runs across the badge, and a star where it catches the rim
        const spark = frag => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uG: { value: 0 }, uK: { value: 0 } },
          vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uG, uK; varying vec2 vP; void main(){ float a; ' + frag + ' gl_FragColor = vec4(vec3(1., .98, .94), min(a * uK, 1.)); }' });
        const sweep = spark('float d = (vP.x + vP.y * .6) - mix(-1.9, 1.9, uG); a = (exp(-d * d * 26.) * .85 + exp(-pow((d + .34) / .06, 2.)) * .4) * (1. - smoothstep(.96, 1., length(vP)));');
        const star = spark('vec2 q = abs(vP); float r = length(vP), f = pow(max(0., 1. - r), 2.); a = (exp(-q.y * 70.) + exp(-q.x * 70.) + (exp(-abs(q.x - q.y) * 60.)) * .35 * step(r, .5)) * f + exp(-r * 13.) * 1.1; a *= 1. - smoothstep(.8, 1., r);');
        add(new T.CircleGeometry(R, 48), sweep, badge).position.z = .034;
        const stars = [[-.7, .7, .34, 0], [.82, -.5, .2, .35]].map(([x, y, size, late]) => { const m = star.clone(), o = add(new T.PlaneGeometry(size, size), m, badge); o.position.set(x * R, y * R, .045); o.userData.late = late; return o; });
        car.shine = (g, k, time) => {
          sweep.uniforms.uG.value = g; sweep.uniforms.uK.value = k; badge.children[1].visible = k > 0;
          for (const o of stars) { const p = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (g - .15 - o.userData.late) / .5)))); o.visible = k * p > .004; o.material.uniforms.uK.value = k * p; o.scale.setScalar(.35 + .65 * p); o.rotation.z = time * .35; }
        };
        car.open(0); car.shine(0, 0, 0);
      }
      car.shell = shell;
      car.recolour = theme => { night.value = theme.dark ? 1 : 0.8; halo.color.set(theme.dark ? '#e6eeff' : '#aeb9d6'); car.brightness(theme.dark ? 1 : 0.6); mats.caliper.color.set(theme.caliper || '#1f63ff'); for (const m of coats) m.color.set(theme.car || theme.accent); };
      // Move forward by `d`: turns the wheels by the matching amount.
      car.roll = d => { for (const w of wheels) w.rotation.z -= w.userData.way * d / (TYRE * SCALE); };
      car.steer = a => { for (const h of car.steering) h.rotation.y = (h.position.z < 0 ? Math.PI : 0) + a; };
      car.stop = k => { stop.value = k; };
      car.brightness = v => { for (const m of car.glare) m.uniforms.uOn.value = v; };
      car.recolour(theme); return car;
    },

    /* What shiny things reflect: a dark sky with long soft lights, like a car under street lamps. */
    // The car always reflects the dark studio: the contrast is what makes the paint look deep and wet, by day too.
    studio: renderer => CAR.surroundings(renderer, THEMES.indigo),
    has: (renderer, theme) => !!skies.get(renderer)?.made.has(theme),
    surroundings(renderer, theme) {
      const { maker, made } = reflector(renderer); if (made.has(theme)) return made.get(theme);
      const s = room(theme), t = maker.fromScene(s, .012).texture; made.set(theme, t); clear(s);
      return t;
    },
    /* Lets the browser compile what `surroundings` needs in the background, so that making the first one doesn't stall.
       It goes through the steps of PMREMGenerator (three.js 0.187) without drawing. */
    async warm(renderer, theme) {
      const { maker } = reflector(renderer), s = room(theme), draw = maker._renderCube;
      try {
        maker._setSize(256); const to = maker._allocateTarget(), from = maker._getSourceTarget(true), seen = new Set();
        renderer.setRenderTarget(from); renderer.compile(s, maker._cubeCamera.children[0]);
        maker._renderCube = (target, level, m) => { if (seen.has(m)) return; seen.add(m); renderer.setRenderTarget(to); maker._compileMaterial(m); };
        maker._blur(to, .012); maker._applyPMREM(to); renderer.setRenderTarget(null); to.dispose();
        const end = performance.now() + 8000;
        while (performance.now() < end && !renderer.info.programs.every(p => p.isReady())) await new Promise(r => setTimeout(r, 15));
      } catch (e) { console.warn('Reflections could not be prepared early.', e); } finally { maker._renderCube = draw; renderer.setRenderTarget(null); }
    }
  };

  const reflector = renderer => { if (!skies.has(renderer)) skies.set(renderer, { maker: new T.PMREMGenerator(renderer), made: new Map() }); return skies.get(renderer); };
  const clear = s => s.traverse(o => { o.geometry?.dispose(); });
  function room(theme) {
      const s = new T.Scene(), dark = theme.dark, R = theme.reflect || {};
      const box = (w, h, d, color, k, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) })); o.position.set(x, y, z); o.lookAt(0, 0, 0); s.add(o); };
      s.add(new T.Mesh(new T.SphereGeometry(60, 24, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: new T.Color(R.sky || (dark ? '#0c0b2c' : '#cfe0ef')) }, b: { value: new T.Color(R.horizon || (dark ? '#4c46c8' : '#ffffff')) }, c: { value: new T.Color(R.ground || (dark ? '#050510' : '#8d8a80')) } },
        vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform vec3 a, b, c; varying vec3 p; void main(){ float h = normalize(p).y; gl_FragColor = vec4(h > 0. ? mix(b, a, pow(min(1., h * 2.4), .55)) : mix(b * .35, c, min(1., -h * 5.)), 1.); }' })));
      const key = dark ? 1 : .7;
      box(34, 3.2, .2, '#f4f6ff', 9 * key, 0, 22, 14); box(34, 1.6, .2, '#cfd3ff', 6 * key, 0, 24, -12); box(5, 9, .2, '#ffffff', 5 * key, 30, 12, 10); box(4, 8, .2, '#8d88ff', 6 * key, -30, 10, 12);
      for (let i = 0; i < 9; i++) box(2.2, 1.2 + (i * 7 % 5), .2, i % 3 ? '#ffc583' : '#b9c2ff', 2.6 * key, -32 + i * 8, 3.2, 26 + (i % 2) * 3);
      return s;
  }
})();
