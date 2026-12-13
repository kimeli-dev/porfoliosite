/* The car in the opening scene: a coupe modelled on the Porsche 911, in metres, driving towards +x.
   Its line is one sweep from the windscreen to the tail, between wings that stand above the bonnet.
   Paint, wheels and lamps work as in js/car.js, which it borrows its parts from.
   The 911's name and shape belong to Porsche AG; this is a fan tribute, not an official model. */
(function () {
  const T = THREE, { curve, parts: P } = CAR, { SCALE, TYRE } = P;
  const AXLES = [1.245, -1.205], ARCH = .386;

  /* ---------- shape ---------- */

  // Lower body, tail to nose: centre line, top of the wings, half width, underside.
  const TAIL = -2.25, NOSE = 2.205;
  const deck = curve([[-2.25, .69], [-2.22, .77], [-2.14, .826], [-2, .862], [-1.75, .9], [-1.4, .93], [-.8, .925], [0, .9], [.7, .885], [1.02, .862], [1.4, .795], [1.7, .712], [1.93, .622], [2.08, .54], [2.17, .462], [2.205, .4]]);
  const wing = curve([[-2.25, .68], [-2.21, .755], [-2.1, .822], [-1.9, .882], [-1.55, .932], [-1.2, .945], [-.8, .908], [-.35, .868], [.2, .856], [.75, .868], [1.1, .895], [1.38, .9], [1.6, .868], [1.8, .794], [1.95, .7], [2.08, .585], [2.17, .48], [2.205, .415]]);
  const width = curve([[-2.25, .58], [-2.215, .705], [-2.13, .8], [-1.98, .868], [-1.7, .92], [-1.205, .936], [-.75, .89], [-.2, .86], [.4, .86], [.85, .886], [1.245, .91], [1.6, .894], [1.82, .842], [1.98, .764], [2.1, .65], [2.18, .505], [2.205, .4]]);
  const under = curve([[-2.25, .46], [-2.18, .36], [-2, .25], [-1.6, .18], [-1.2, .155], [0, .145], [1.5, .145], [2.02, .15], [2.15, .175], [2.205, .22]]);
  // Cabin: one arc, highest just above the driver, falling all the way to the tail.
  const roof = curve([[-2.16, .79], [-2, .872], [-1.75, .968], [-1.4, 1.088], [-1.05, 1.188], [-.65, 1.268], [-.28, 1.308], [.02, 1.316], [.25, 1.295], [.46, 1.216], [.72, 1.06], [1.02, .87]]);
  const waist = curve([[-2.16, .46], [-1.7, .585], [-1.25, .665], [-.7, .73], [-.1, .757], [.36, .746], [.76, .694], [1.02, .57]]);
  const crown = curve([[-2.16, .4], [-1.7, .46], [-1.25, .5], [-.6, .552], [0, .575], [.36, .566], [.76, .535], [1.02, .48]]);

  function bodySection(x) {
    const d = deck(x), s = wing(x), w = width(x), u = under(x), h = s - u;
    return [[w * .9, u], [w * .965, u + h * .07], [w * .985, u + h * .3], [w, u + h * .56], [w * .985, u + h * .76], [w * .935, u + h * .915], [w * .835, s], [w * .7, s * .96 + d * .04], [w * .55, s * .4 + d * .6], [w * .4, d + .002], [w * .2, d + .007], [0, d + .009]];
  }
  function cabinSection(x) {
    const r = roof(x), a = waist(x), b = crown(x), y = Math.min(wing(x), deck(x)) - .05, h = Math.max(.01, r - y);
    return [[a, y], [a * .985, y + h * .2], [a * .68 + b * .32, y + h * .5], [a * .24 + b * .76, y + h * .79], [b * .91, y + h * .915], [b * .64, y + h * .975], [b * .32, y + h * .997], [0, y + h]];
  }

  /* ---------- markings ---------- */

  // The round headlamps sit in the front of the wings and lean back.
  const tools = `
    float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    float fill(float d, float px){ return 1. - smoothstep(0., px, d); }
    const vec3 LAMP = vec3(1.83, .722, .622), LN = vec3(.8205, .5222, .2327);
    vec3 lamp(vec3 m){ vec3 q = vec3(m.xy, abs(m.z)) - LAMP, r = normalize(cross(vec3(0., 1., 0.), LN)), t = cross(LN, r); return vec3(dot(q, r) / .112, dot(q, t) / .138, dot(q, LN)); }
    float lampEdge(vec3 m){ vec3 l = lamp(m); return abs(l.z) < .2 && m.x > 1.6 ? length(l.xy) - 1. : 9.; }
    float bonnet(vec3 m){ float az = abs(m.z), w = mix(.6, .4, smoothstep(1., 1.95, m.x)); return m.y > .5 && m.x > .9 ? max(az - w, m.x - 1.9 + az * az * .5) : 9.; }
    float seams(vec3 m){
      float az = abs(m.z), d = 1.;
      if (az > .66 && m.y > .25 && m.y < .93) {
        d = min(d, abs(m.x - .74 + .07 * smoothstep(.3, .85, m.y)));
        float back = -.5 - .05 * smoothstep(.35, .86, m.y) + .2 * (1. - smoothstep(.25, .52, m.y)); d = min(d, abs(m.x - back));
        if (m.x > -.5 && m.x < .74) d = min(d, abs(m.y - .255));
      }
      if (m.x > .95) d = min(d, abs(bonnet(m)));
      // Bumper joints, front and rear
      if (az > .7 && m.x > 1.6) d = min(d, abs(m.y - .545 - (2. - m.x) * .06) + .0008);
      if (az > .8 && m.x < -1.58) d = min(d, abs(m.y - .6) + .0008);
      // Engine cover, and the spoiler that rises out of it
      if (m.x < -1.46 && m.x > -2.16 && m.y > .8) { if (m.x > -1.94) d = min(d, abs(az - .535)); if (az < .535) d = min(d, abs(m.x + 1.94)); }
      if (m.z < 0. && az > .6) d = min(d, abs(length(m.xy - vec2(1.0, .765)) - .062));
      return d;
    }
    float relief(vec3 m){
      float az = abs(m.z), side = smoothstep(.6, .76, az), h = 0.;
      // The doors draw in gently above the sill; the bonnet has two soft folds
      h -= .016 * exp(-pow((m.y - .4 + .04 * m.x) / .09, 2.)) * side * smoothstep(-.75, -.35, m.x) * (1. - smoothstep(.55, .85, m.x));
      h += .006 * exp(-abs(m.y - .79) / .035) * side * smoothstep(-1., -.5, m.x) * (1. - smoothstep(.5, 1., m.x));
      float top = smoothstep(.95, 1.15, m.x) * (1. - smoothstep(1.75, 1.95, m.x)) * step(.5, m.y);
      h -= .007 * exp(-pow((az - mix(.34, .22, smoothstep(1., 1.95, m.x))) / .05, 2.)) * top;
      float l = lampEdge(m); h += .016 * sqrt(max(0., -l)) - .006 * exp(-l * l / .004);
      float d = seams(m); h -= .0045 * exp(-d * d / .00003);
      return h;
    }
    // Air intake in the engine cover: slats along the car
    vec2 grille(vec3 m){
      float az = abs(m.z), box = rbox(vec2(m.x + 1.68, m.z), vec2(.16, .42), .05);
      return vec2(box, abs(fract(az / .058) - .5) * 2.);
    }
    float seat(vec2 p, float lean){ p.x += (p.y - .6) * lean; float back = rbox(p - vec2(0., .82), vec2(.075, .21), .05), head = rbox(p - vec2(.005, 1.07), vec2(.045, .06), .035); return min(back, head); }`;

  const slats = `
      vec2 gr = grille(m); float open = step(.8, m.y) * fill(gr.x, px), slat = open * smoothstep(.3, .45, gr.y);
      trim = max(trim, open); chrome = max(chrome, slat * .3);`;
  const body = `
      for (int i = 0; i < 2; i++) { float ax = i == 0 ? ${AXLES[0].toFixed(3)} : ${AXLES[1].toFixed(3)}; if (az > .5 && length(m.xy - vec2(ax, ${TYRE})) < ${ARCH}) discard; }
      float side = step(.68, az), front = step(1.7, m.x), back = step(m.x, -1.9);
      float gap = 1. - smoothstep(.0016, .0022 + px * .6, seams(m)); gap *= 1. - .45 * smoothstep(.006, .03, px);
      float handle = fill(rbox(m.xy - vec2(-.3, .748), vec2(.1, .014), .012), px) * side, under = fill(rbox(m.xy - vec2(-.3, .729), vec2(.092, .005), .004), px) * side;
      float sill = 1. - smoothstep(.205, .205 + px, m.y);

      // Nose: two wide intakes with a daytime running light along the top, and a slim one between them
      float outer = front * fill(rbox(vec2(az - .56 + (m.y - .33) * .25, m.y - .325), vec2(.175, .082), .04), px);
      float middle = front * fill(rbox(vec2(az, m.y - .262), vec2(.31, .04), .028), px);
      float bars = smoothstep(.55, .75, abs(fract(m.y / .034) - .5) * 2.);
      float strip = front * fill(rbox(vec2(az - .565 + (m.y - .33) * .25, m.y - .392), vec2(.145, .0085), .008), px);

      // Tail: one band of light from wing to wing, slim outlets at the corners and a black diffuser
      float band = step(m.x, -1.84) * step(.6, m.y) * fill(abs(m.y - .728 - .012 * smoothstep(.5, .85, az)) - .031, px);
      float core = fill(abs(m.y - .728 - .012 * smoothstep(.5, .85, az)) - .0105, px) * band;
      float df = .41 - .17 * smoothstep(-2.2, -1.95, m.x), diffuser = back * (1. - smoothstep(df, df + px, m.y));
      float outlet = back * fill(rbox(vec2(az - .7 - (m.y - .5) * .12, m.y - .515), vec2(.02, .062), .012), px);
      float mirror = back * fill(rbox(vec2(az - .56, m.y - .455), vec2(.075, .009), .006), px);

      trim = max(max(sill, under), max(max(outer, middle), max(diffuser, outlet)));
      paint *= 1. - .95 * gap; trim = max(trim, gap); paint *= 1. - .2 * handle;
      paint = mix(paint, vec3(.5, .52, .56) * bars * .25, max(outer, middle));
      ${slats}
      glass = max(glass, band);
      glow += vec3(1., .03, .025) * band * (core * 4.4 + .1 + exp(-abs(m.y - .728) * 60.) * .5) + vec3(.6, .01, .01) * mirror;
      glow += uLamp * strip * 3.2; trim = max(trim, strip);

      // Headlamps: a clear round lens in a thin ring, with four points of light around the projector
      float le = lampEdge(m);
      if (le < .12) {
        vec2 q = lamp(m).xy; float p2 = px * 9., r = length(q), lens = 1. - smoothstep(0., p2, le), rim = lens * smoothstep(-.075 - p2, -.075, le);
        glass = max(glass, lens); chrome = max(chrome, rim * .85); trim = max(trim, (1. - smoothstep(.0, .035 + p2, abs(le - .02))) * (1. - lens));
        vec2 c = abs(q) - .44; float dots = 1. - smoothstep(.0, p2, rbox(c, vec2(.17, .115), .07));
        float bulb = length(q), ring = 1. - smoothstep(.0, p2 + .02, abs(bulb - .25) - .02);
        glow += uLamp * lens * (1. - rim) * (dots * 4. + (1. - smoothstep(.08, .2, bulb)) * 3.4 + ring * .5 + exp(-max(rbox(c, vec2(.17, .115), .07), 0.) * 9.) * .22 + .05);
      }`;
  const cabin = `
      px += fwidth(v);
      // Windscreen, the long side window that narrows to a point over the rear wheel, and the rear screen
      float screen = smoothstep(.53, .53 + px, v) * smoothstep(.36 - .12 * az, .36 - .12 * az + px, m.x);
      float rear = smoothstep(.62, .62 + px, v) * (1. - smoothstep(-.74, -.74 + px, m.x)) * smoothstep(-1.46, -1.46 + px, m.x) * (1. - smoothstep(.43, .43 + px, az));
      float top = .5 - .38 * pow(clamp((-.3 - m.x) / .85, 0., 1.), 1.5) - .05 * smoothstep(.25, .75, m.x), low = .1 + .04 * smoothstep(-.6, -1.15, m.x);
      float side = smoothstep(low, low + px, v) * (1. - smoothstep(top, top + px, v)) * smoothstep(-1.13, -1.13 + px, m.x) * (1. - smoothstep(.78, .78 + px, m.x));
      float edge = smoothstep(low - .03, low - .03 + px, v) * (1. - smoothstep(top + .028, top + .028 + px, v)) * smoothstep(-1.17, -1.17 + px, m.x) * (1. - smoothstep(.82, .82 + px, m.x));
      float post = side * (1. - smoothstep(.022, .022 + px, abs(m.x + .5 + (m.y - .95) * .3)));
      glass = max(max(screen, rear), side); trim = max(edge - side, post); paint *= 1. - .85 * (1. - smoothstep(0., .014, v));
      ${slats}
      if (glass > 0.) {
        // Look through the glass: seats, steering wheel and a line of light along the dashboard
        vec3 ray = normalize(m - vC), cabinLight = vec3(0.); float far = 9.;
        for (int i = 0; i < 2; i++) {
          float z0 = i == 0 ? .34 : -.34, t = (z0 - m.z) / ray.z;
          if (abs(ray.z) > .12 && t > 0. && t < 2.2) { vec3 q = m + ray * t; float s = fill(seat(vec2(q.x + .22, q.y), -.32), .012); if (s > .5 && t < far) { far = t; cabinLight = vec3(.03, .024, .026) * smoothstep(.5, 1.25, q.y); } }
          t = (-.26 - m.x) / ray.x;
          if (abs(ray.x) > .25 && t > 0. && t < 2.6) { vec3 q = m + ray * t; float s = fill(min(rbox(vec2(q.z - z0, q.y - .8), vec2(.2, .23), .09), rbox(vec2(q.z - z0, q.y - 1.06), vec2(.1, .06), .04)), .012); if (s > .5 && t < far) { far = t; cabinLight = vec3(.034, .027, .028) * smoothstep(.5, 1.25, q.y); } }
        }
        float t = (.58 - m.x) / ray.x; if (t > 0. && t < far) { vec3 q = m + ray * t; cabinLight += vec3(.25, .4, 1.) * (1. - smoothstep(.004, .016, abs(q.y - .9))) * step(abs(q.z), .6) * .3 * uNight; }
        t = (.42 - m.x) / ray.x; if (t > 0. && t < far) { vec3 q = m + ray * t; cabinLight += vec3(.03) * (1. - smoothstep(.014, .024, abs(length(q.yz - vec2(.9, -.34)) - .15))); }
        glow += cabinLight * glass * (1. - post);
      }`;
  const own = { tools, pressed: body, key: 'car911-' };

  /* ---------- small parts ---------- */

  // A shield for the bonnet and the wheel caps: gold, with red and black bars.
  function crest() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256;
    g.fillStyle = '#14141a'; g.fillRect(0, 0, 256, 256);
    const shield = k => { g.beginPath(); g.moveTo(128 - 78 * k, 128 - 92 * k); g.quadraticCurveTo(128, 128 - 108 * k, 128 + 78 * k, 128 - 92 * k); g.bezierCurveTo(128 + 84 * k, 128 + 20 * k, 128 + 52 * k, 128 + 78 * k, 128, 128 + 108 * k); g.bezierCurveTo(128 - 52 * k, 128 + 78 * k, 128 - 84 * k, 128 + 20 * k, 128 - 78 * k, 128 - 92 * k); g.closePath(); };
    shield(1.08); g.fillStyle = '#f2d98a'; g.fill(); g.save(); shield(.98); g.clip(); g.fillStyle = '#d9ad45'; g.fillRect(0, 0, 256, 256);
    for (const [x, y] of [[128, 62], [0, 134]]) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#16161c' : '#b3202a'; g.fillRect(x, y + i * 12, 128, 12); }
    g.fillStyle = '#d9ad45'; g.fillRect(40, 30, 176, 30); g.fillStyle = '#16161c'; g.font = '800 27px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('911', 128, 48); g.restore();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  let shapes;
  window.CAR911 = {
    shapes: () => shapes = shapes || { body: P.skin(bodySection, TAIL, NOSE, 130, 52, true), cabin: P.skin(cabinSection, -2.16, 1.02, 90, 36, false) },
    // The same arguments and the same controls as CAR.build.
    build(u, theme, env, lineMat) {
      const car = new T.Group(), shell = new T.Group(); car.add(shell); shell.scale.setScalar(SCALE);
      const night = { value: 1 }, make = (o, marks) => P.material({ envMap: env, envMapIntensity: 1.25, ...o }, u, marks, marks && { uLamp: { value: new T.Color('#eaf1ff') }, uNight: night, uPart: { value: 0 } }, own);
      const paint = { color: theme.car || theme.accent, metalness: .6, roughness: .33, clearcoat: 1, clearcoatRoughness: .025 };
      const mats = {
        rubber: make({ color: 0x0c0c0e, roughness: .86 }), alloy: make({ color: 0xdfe2ea, metalness: .95, roughness: .24 }), gun: make({ color: 0x23242b, metalness: .8, roughness: .34 }),
        dark: make({ color: 0x08080a, roughness: .55, side: T.DoubleSide }), steel: make({ color: 0x9a9ca4, metalness: 1, roughness: .34 }), gloss: make({ color: 0x07070a, roughness: .2, clearcoat: 1 }), well: make({ color: 0x030304, roughness: 1, side: T.DoubleSide, envMapIntensity: .05 }),
        caliper: make({ color: theme.caliper || '#1f63ff', roughness: .35, clearcoat: 1 }), paint: make(paint), pipe: make({ color: 0x8d9099, metalness: 1, roughness: .22, side: T.DoubleSide }), badge: make({ map: crest(), roughness: .25, clearcoat: 1 })
      };
      const { body: hull, cabin: top } = CAR911.shapes(), coats = [mats.paint, make(paint, body), make(paint, cabin)];
      const add = (g, m, into = shell) => { const o = new T.Mesh(g, m); into.add(o); return o; };
      add(hull.g, coats[1]); add(top.g, coats[2]);

      // Lay something flat on the bodywork, wherever the ray from `from` along `way` meets it.
      const target = new T.Mesh(hull.g, new T.MeshBasicMaterial({ side: T.DoubleSide })), ray = new T.Raycaster();
      const meet = (from, way) => { ray.set(new T.Vector3(...from), new T.Vector3(...way)); return ray.intersectObject(target)[0]; };
      const stick = (g, m, from, way, lift) => {
        const hit = meet(from, way); if (!hit) return;
        const n = hit.face.normal.clone(); if (n.dot(ray.ray.direction) > 0) n.negate(); n.z = 0; n.normalize();
        const right = new T.Vector3(0, 1, 0).cross(n).normalize(), o = add(g, m); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, n.clone().cross(right), n)); o.position.copy(hit.point).addScaledVector(n, lift);
      };
      stick(new T.CircleGeometry(.036, 36), mats.badge, [2.0, 2, 0], [0, -1, 0], .004);
      const tag = document.createElement('canvas'); tag.width = 256; tag.height = 60;
      const c = tag.getContext('2d'); c.fillStyle = '#e9ecf5'; c.fillRect(0, 0, 256, 60); c.fillStyle = '#10101c'; c.font = '800 46px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DEV 911', 128, 33);
      const plate = new T.CanvasTexture(tag); plate.colorSpace = T.SRGBColorSpace; const plateMat = make({ map: plate, roughness: .5 });
      stick(new T.PlaneGeometry(.46, .108), plateMat, [-4, .575, 0], [1, 0, 0], .012); stick(new T.PlaneGeometry(.38, .08), plateMat, [4, .352, 0], [-1, 0, 0], .02);

      // Wheel wells and floor, so nothing shows through the arches
      for (const x of AXLES) for (const s of [-1, 1]) {
        add(new T.CylinderGeometry(ARCH + .004, ARCH + .004, .46, 44, 1, true, Math.PI * .5 - .25, Math.PI + .5).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, TYRE, s * .675), mats.well);
        add(new T.CircleGeometry(ARCH + .02, 32).translate(x, TYRE, s * .46), mats.well);
      }
      add(new T.BoxGeometry(1.75, .05, 1.46).translate(.02, .19, 0), mats.dark); add(new T.BoxGeometry(.85, .06, .9).translate(1.5, .19, 0), mats.dark); add(new T.BoxGeometry(.85, .06, .9).translate(-1.55, .25, 0), mats.dark);

      // Teardrop door mirrors on a slim foot
      for (const s of [-1, 1]) {
        const g = new T.SphereGeometry(1, 30, 20), q = g.attributes.position;
        for (let i = 0; i < q.count; i++) { const k = q.getX(i); if (k > 0) q.setX(i, k * 1.35); } // drawn out towards the front
        g.computeVertexNormals();
        add(g.clone().scale(.06, .05, .1).translate(.585, .985, s * .895), mats.paint); add(g.scale(.061, .02, .094).translate(.585, .948, s * .893), mats.gloss);
        add(new T.CircleGeometry(1, 28).scale(.088, .042, 1).rotateY(-Math.PI / 2).translate(.528, .985, s * .895), mats.steel);
        add(new T.BoxGeometry(.05, .014, .17).rotateX(s * -.42).translate(.6, .915, s * .815), mats.gloss);
        // Splitter, side blade, oval exhaust and windscreen wiper
        add(new T.BoxGeometry(1.66, .022, .07).translate(.02, .15, s * .845), mats.gloss);
        add(new T.CylinderGeometry(.05, .05, .16, 32, 1, true).rotateZ(Math.PI / 2).scale(1, .82, 1.45).translate(-2.14, .36, s * .34), mats.pipe);
        add(new T.TorusGeometry(.05, .006, 10, 40).rotateY(Math.PI / 2).scale(1, .82, 1.45).translate(-2.22, .36, s * .34), mats.alloy); add(new T.CircleGeometry(.05, 28).rotateY(-Math.PI / 2).scale(1, .82, 1.45).translate(-2.1, .36, s * .34), mats.dark);
      }
      add(new T.BoxGeometry(.3, .014, 1.2).translate(1.97, .162, 0), mats.gloss);
      for (let i = -2; i <= 2; i++) add(new T.BoxGeometry(.2, .09, .012).translate(-2.06, .33, i * .085), mats.gloss);
      // The trailing edge of the spoiler
      const lip = []; for (let i = 0; i <= 18; i++) { const z = (i / 9 - 1) * .66, x = -2.1 + z * z * .2, hit = meet([x, 2, z], [0, -1, 0]); if (hit) lip.push(new T.Vector3(x, hit.point.y + .008, z)); }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(lip), 40, .014, 8), mats.paint);

      const wheels = [];
      for (const x of AXLES) for (const s of [-1, 1]) {
        const hub = new T.Group(); hub.position.set(x, TYRE, s * (x > 0 ? .768 : .785)); if (s < 0) hub.rotation.y = Math.PI;
        const w = P.wheel(mats); w.userData.way = s; hub.add(w);
        add(new T.TorusGeometry(.172, .034, 10, 18, 1.05).rotateZ(x > 0 ? 2.6 : -.55).scale(1, 1, 1.25), mats.caliper, hub).position.z = .014;
        shell.add(hub); wheels.push(w); if (x > 0) (car.steering = car.steering || []).push(hub);
      }

      // Contours for the blueprint view
      const ring = []; for (const x of AXLES) for (const z of [-.9, .9]) for (const r of [TYRE, .27, .05]) for (let i = 0; i < 28; i++) for (const k of [i, i + 1]) ring.push(x + Math.cos(k * Math.PI / 14) * r, TYRE + Math.sin(k * Math.PI / 14) * r, z);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([...hull.line, ...top.line, ...ring]), 3));
      car.lines = new T.LineSegments(g, lineMat); shell.add(car.lines);

      P.headlights(car, 3.05, 1.05, .95);
      shell.traverse(o => { if (o.isMesh) o.castShadow = true; });
      car.shell = shell;
      car.recolour = theme => { night.value = theme.dark ? 1 : .8; car.brightness(theme.dark ? 1 : .6); mats.caliper.color.set(theme.caliper || '#1f63ff'); for (const m of coats) m.color.set(theme.car || theme.accent); };
      car.roll = d => { for (const w of wheels) w.rotation.z -= w.userData.way * d / (TYRE * SCALE); };
      car.steer = a => { for (const h of car.steering) h.rotation.y = (h.position.z < 0 ? Math.PI : 0) + a; };
      car.brightness = v => { for (const m of car.glare) m.uniforms.uOn.value = v; };
      car.recolour(theme); return car;
    }
  };
})();
