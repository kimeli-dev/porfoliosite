/* The two cars that take turns in the opening scene, in metres, driving towards +x: a coupe modelled on the Porsche 911 and
   an open one after the 918 Spyder, with doors that swing up. Between the axles they are the same, so they share the cabin.
   Its line is one sweep from the windscreen to the tail, between wings that stand above the bonnet.
   Paint, wheels and lamps work as in js/car.js, which it borrows its parts from.
   The names and shapes belong to Porsche AG; this is a fan tribute, not an official model. */
(function () {
  const T = THREE, { curve, parts: P } = CAR, { SCALE, TYRE } = P;
  const AXLES = [1.245, -1.205], ARCH = .386;

  /* ---------- shape ---------- */

  // Lower body, tail to nose: centre line, top of the wings, half width, underside.
  const TAIL = -2.25, NOSE = 2.205;
  const deck = curve([[-2.25, .69], [-2.22, .77], [-2.14, .826], [-2, .862], [-1.75, .9], [-1.4, .93], [-.8, .925], [0, .9], [.7, .885], [1.02, .862], [1.4, .795], [1.7, .712], [1.93, .622], [2.08, .54], [2.17, .462], [2.205, .4]]);
  const wing = curve([[-2.25, .68], [-2.21, .755], [-2.1, .822], [-1.9, .882], [-1.55, .932], [-1.2, .945], [-.8, .908], [-.35, .868], [.2, .856], [.75, .868], [1.1, .895], [1.38, .9], [1.6, .868], [1.8, .794], [1.95, .7], [2.08, .585], [2.17, .48], [2.205, .415]]);
  const width = curve([[-2.25, .58], [-2.215, .705], [-2.13, .8], [-1.98, .868], [-1.7, .92], [-1.205, .936], [-.75, .89], [-.2, .86], [.4, .86], [.85, .886], [1.245, .91], [1.6, .894], [1.82, .842], [1.98, .764], [2.1, .65], [2.18, .505], [2.205, .4]]);
  const under = curve([[-2.25, .27], [-2.19, .235], [-2, .195], [-1.6, .165], [-1.2, .155], [0, .145], [1.5, .145], [2.02, .15], [2.15, .175], [2.205, .22]]);
  // Cabin: one arc, highest just above the driver, falling all the way to the tail.
  const roof = curve([[-2.16, .79], [-2, .872], [-1.75, .968], [-1.4, 1.088], [-1.05, 1.188], [-.65, 1.268], [-.28, 1.308], [.02, 1.316], [.25, 1.295], [.46, 1.216], [.72, 1.06], [1.02, .87]]);
  const waist = curve([[-2.16, .46], [-1.7, .585], [-1.25, .665], [-.7, .73], [-.1, .757], [.36, .746], [.76, .694], [1.02, .57]]);
  const crown = curve([[-2.16, .4], [-1.7, .46], [-1.25, .5], [-.6, .552], [0, .575], [.36, .566], [.76, .535], [1.02, .48]]);

  // The open car: a lower nose, wider hips and a flat tail that flicks up at the end
  const COUPE = { deck, wing, width }, SPYDER = {
    deck: curve([[-2.25, .72], [-2.23, .83], [-2.16, .9], [-2, .888], [-1.75, .898], [-1.4, .918], [-.8, .922], [0, .9], [.7, .885], [1.02, .85], [1.4, .765], [1.7, .668], [1.93, .572], [2.08, .49], [2.17, .42], [2.205, .37]]),
    wing: curve([[-2.25, .71], [-2.22, .82], [-2.12, .892], [-1.9, .918], [-1.55, .95], [-1.2, .955], [-.8, .91], [-.35, .868], [.2, .856], [.75, .868], [1.1, .893], [1.38, .893], [1.6, .85], [1.8, .765], [1.95, .665], [2.08, .55], [2.17, .445], [2.205, .385]]),
    width: curve([[-2.25, .66], [-2.215, .78], [-2.13, .86], [-1.98, .918], [-1.7, .955], [-1.205, .962], [-.75, .9], [-.2, .86], [.4, .86], [.85, .89], [1.245, .925], [1.6, .912], [1.82, .866], [1.98, .794], [2.1, .68], [2.18, .53], [2.205, .42]])
  };
  const bodySection = (x, { deck, wing, width } = COUPE) => {
    const d = deck(x), s = wing(x), w = width(x), u = under(x), h = s - u;
    return [[w * .9, u], [w * .965, u + h * .07], [w * .985, u + h * .3], [w, u + h * .56], [w * .985, u + h * .76], [w * .935, u + h * .915], [w * .835, s], [w * .7, s * .96 + d * .04], [w * .55, s * .4 + d * .6], [w * .4, d + .002], [w * .2, d + .007], [0, d + .009]];
  };
  // How high the open car's body is at a point seen from above
  function skinAt(x, z) { const p = bodySection(x, SPYDER), a = Math.abs(z); for (let i = 6; i < p.length; i++) if (a >= p[i][0]) { const [z0, y0] = p[i - 1], [z1, y1] = p[i]; return y1 + (y0 - y1) * (a - z1) / Math.max(1e-6, z0 - z1); } return p[6][1]; }
  // Its cover behind the seats: a fairing behind each headrest that runs out towards the tail
  const COWL = [-1.56, -.6], hump = x => .2 * Math.pow(Math.sin(Math.PI / 2 * Math.min(1, (x - COWL[0]) / .74)), 1.5);
  const cowlSection = x => Array.from({ length: 13 }, (_, i) => { const z = .735 * (1 - i / 12), edge = Math.min(1, (.735 - z) / .1); return [z, skinAt(x, z) - .012 + .018 * edge + hump(x) * Math.exp(-Math.pow((z - .375) / .17, 2)) * edge]; });
  function cabinSection(x) {
    const r = roof(x), a = waist(x), b = crown(x), y = Math.min(wing(x), deck(x)) - .05, h = Math.max(.01, r - y);
    return [[a, y], [a * .985, y + h * .2], [a * .68 + b * .32, y + h * .5], [a * .24 + b * .76, y + h * .79], [b * .91, y + h * .915], [b * .64, y + h * .975], [b * .32, y + h * .997], [0, y + h]];
  }

  /* ---------- markings ---------- */

  // The round headlamps sit in the front of the wings and lean back.
  const tools = `
    uniform float uSpy;
    float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    float dOuter(vec3 m){ return rbox(vec2(abs(m.z) - .56 + (m.y - .33) * .25, m.y - .325), vec2(.175, .082), .04); }
    float dMiddle(vec3 m){ return rbox(vec2(m.z, m.y - .262), vec2(.31, .04), .028); }
    float fill(float d, float px){ return 1. - smoothstep(0., px, d); }
    vec3 lamp(vec3 m){ vec3 LAMP = mix(vec3(1.83, .722, .622), vec3(1.8300, 0.7495, 0.6600), uSpy), LN = normalize(mix(vec3(.8205, .5222, .2327), vec3(0.5001, 0.8651, -0.0390), uSpy)), q = vec3(m.xy, abs(m.z)) - LAMP, r = normalize(cross(vec3(0., 1., 0.), LN)), t = cross(LN, r); return vec3(dot(q, r) / mix(.112, .098, uSpy), dot(q, t) / mix(.138, .172, uSpy), dot(q, LN)); }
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
      h += .008 * (1. - smoothstep(-.006, .004, rbox(m.xy - vec2(-.3, .748), vec2(.104, .016), .014))) * side;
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
      // Black blades with a bright edge over a dark shaft, which shows between them
      vec2 gr = grille(m); float open = step(.8, m.y) * fill(gr.x, px), fine = smoothstep(.004, .016, px), blade = mix(smoothstep(.34, .42, gr.y), .7, fine), rim = exp(-pow((gr.y - .46) / .07, 2.)) * (1. - fine), sunk = smoothstep(0., -.02, gr.x);
      trim = max(trim, open); paint = mix(paint, (vec3(.004) + vec3(.034, .035, .042) * blade + vec3(.16, .165, .19) * rim) * 20. * mix(.35, 1., sunk), open);`;
  /* With a cabin inside, the car comes apart: uPart 1 is the body without the driver's door and with the cabin hollowed out,
     2 is the door alone and 3 the lining seen from inside. 0 is the whole car. */
  const body = `
      if (uPart > .5) {
        float y = m.y, hinge = .74 - .07 * smoothstep(.3, .85, y), latch = -.5 - .05 * smoothstep(.35, .86, y) + .2 * (1. - smoothstep(.25, .52, y));
        float door = step(0., m.z) * step(.66, az) * step(.255, y) * step(y, .95) * step(latch, m.x) * step(m.x, hinge), hollow = step(.6, y) * step(az, .7) * step(-1.4, m.x) * step(m.x, .72);
        if (uPart > 1.5 && uPart < 2.5 ? door < .5 : max(door, hollow) > .5) discard;
      }
      for (int i = 0; i < 2; i++) { float ax = i == 0 ? ${AXLES[0].toFixed(3)} : ${AXLES[1].toFixed(3)}; if (az > .5 && length(m.xy - vec2(ax, ${TYRE})) < ${ARCH}) discard; }
      float side = step(.68, az), front = step(1.7, m.x), back = step(m.x, -1.9);
      float gap = 1. - smoothstep(.0016, .0022 + px * .6, seams(m)); gap *= 1. - .45 * smoothstep(.006, .03, px);
      float handle = fill(rbox(m.xy - vec2(-.3, .748), vec2(.1, .014), .012), px) * side, under = fill(rbox(m.xy - vec2(-.3, .729), vec2(.092, .005), .004), px) * side;
      float sill = 1. - smoothstep(.205, .205 + px, m.y);

      // Nose: two wide intakes with a daytime running light along the top, and a slim one between them
      float outer = front * fill(dOuter(m), px), middle = front * fill(dMiddle(m), px);
      // Look into them: three blades with a light upper edge, an upright in the middle of each, and further back the fins of the radiator
      vec3 ray = normalize(m - vC), d1 = m + ray * .03 / max(.3, -ray.x), d2 = m + ray * .075 / max(.3, -ray.x); float calmer = smoothstep(.005, .014, px);
      float by = fract((d1.y - .262) / .038 + .5) - .5, slab = fill(abs(by) - .2, px / .038), lid = fill(abs(by - .14) - .07, px / .038), post = fill(abs(abs(d1.z) - .56) - .007, px), fins = mix(step(.45, fract(d2.z / .011)), .5, calmer);
      vec3 pit = max(vec3(.02, .021, .026) * fins * step(min(dOuter(d2), dMiddle(d2)), 0.), (vec3(.035, .036, .043) * max(slab, post) + vec3(.1, .105, .125) * lid) * step(min(dOuter(d1), dMiddle(d1)), 0.)) + .004;
      float strip = front * fill(rbox(vec2(az - .565 + (m.y - .33) * .25, m.y - .392), vec2(.145, .0085), .008), px);

      // Tail: one band of light from wing to wing, slim outlets at the corners and a black diffuser
      float band = step(m.x, -1.84) * step(.6, m.y) * fill(abs(m.y - .728 - .012 * smoothstep(.5, .85, az)) - .031, px);
      float core = fill(abs(m.y - .728 - .012 * smoothstep(.5, .85, az)) - .0105, px) * band;
      float df = .41 - .17 * smoothstep(-2.2, -1.95, m.x), diffuser = back * (1. - smoothstep(df, df + px, m.y));
      float outlet = back * fill(rbox(vec2(az - .7 - (m.y - .5) * .12, m.y - .515), vec2(.02, .062), .012), px);
      float mirror = back * fill(rbox(vec2(az - .56, m.y - .455), vec2(.075, .009), .006), px);

      trim = max(max(sill, under), max(max(outer, middle), max(diffuser, outlet)));
      paint *= 1. - .95 * gap; trim = max(trim, gap); paint *= 1. - .2 * handle;
      paint = mix(paint, pit * 20., max(outer, middle)); // trim takes a twentieth of it
      ${slats}
      glass = max(glass, band);
      glow += vec3(1., .03, .025) * band * (core * (4.4 + 4. * uStop) + .1 + uStop * .55 + exp(-abs(m.y - .728) * 60.) * .5) + vec3(.6, .01, .01) * mirror;
      glow += uLamp * strip * 3.2; trim = max(trim, strip);

      // Headlamps: a clear round lens in a thin ring, with four points of light around the projector
      if (uPart > 2.5) { trim = glass = chrome = 0.; paint = diffuseColor.rgb; glow = vec3(0.); }
      float le = uPart > 2.5 ? 9. : lampEdge(m);
      if (le < .12) {
        vec2 q = lamp(m).xy; float p2 = px * 9., r = length(q), lens = 1. - smoothstep(0., p2, le), rim = lens * smoothstep(-.075 - p2, -.075, le);
        glass = max(glass, lens); chrome = max(chrome, rim * .85); trim = max(trim, (1. - smoothstep(.0, .035 + p2, abs(le - .02))) * (1. - lens));
        vec2 c = abs(q) - .44; float dots = 1. - smoothstep(.0, p2, rbox(c, vec2(.17, .115), .07));
        float bulb = length(q), ring = 1. - smoothstep(.0, p2 + .02, abs(bulb - .25) - .02);
        glow += uLamp * lens * (1. - rim) * (dots * 4. + (1. - smoothstep(.08, .2, bulb)) * 3.4 + ring * .5 + exp(-max(rbox(c, vec2(.17, .115), .07), 0.) * 9.) * .22 + .05);
      }`;
  const cabinMarks = `
      px += fwidth(v);
      // Windscreen, the long side window that narrows to a point over the rear wheel, and the rear screen
      float screen = smoothstep(.53, .53 + px, v) * smoothstep(.36 - .12 * az, .36 - .12 * az + px, m.x);
      float rear = smoothstep(.62, .62 + px, v) * (1. - smoothstep(-.74, -.74 + px, m.x)) * smoothstep(-1.46, -1.46 + px, m.x) * (1. - smoothstep(.43, .43 + px, az));
      float top = .5 - .38 * pow(clamp((-.3 - m.x) / .85, 0., 1.), 1.5) - .05 * smoothstep(.25, .75, m.x), low = .1 + .04 * smoothstep(-.6, -1.15, m.x);
      float side = smoothstep(low, low + px, v) * (1. - smoothstep(top, top + px, v)) * smoothstep(-1.13, -1.13 + px, m.x) * (1. - smoothstep(.78, .78 + px, m.x));
      float edge = smoothstep(low - .03, low - .03 + px, v) * (1. - smoothstep(top + .028, top + .028 + px, v)) * smoothstep(-1.17, -1.17 + px, m.x) * (1. - smoothstep(.82, .82 + px, m.x));
      float post = side * (1. - smoothstep(.022, .022 + px, abs(m.x + .5 + (m.y - .95) * .3)));
      glass = max(max(screen, rear), side); trim = max(edge - side, post); paint *= 1. - .85 * (1. - smoothstep(0., .014, v));
      if (uPart > .5) {
        float door = step(0., m.z) * step(v, top + .028) * step(-.5 - (m.y - .95) * .3, m.x) * step(m.x, .78);
        if (uPart > 1.5 && uPart < 2.5 ? door < .5 : door > .5) discard;
        if (uPart > 2.5) { if (max(max(screen, rear), side * (1. - post)) > .5) discard; trim = glass = 0.; paint = diffuseColor.rgb; }
      }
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
        t = (.42 - m.x) / ray.x; if (t > 0. && t < far) { vec3 q = m + ray * t; cabinLight += vec3(.03) * (1. - smoothstep(.014, .024, abs(length(q.yz - vec2(.9, .34)) - .15))); }
        glow += cabinLight * glass * (1. - post);
      }
      // The third brake light, at the top of the rear screen
      glow += vec3(1., .04, .03) * rear * uStop * 5. * fill(rbox(vec2(az, m.x + .775), vec2(.12, .006), .005), px);`;
  const own = { tools, pressed: body, key: 'car911-' };

  /* ---------- small parts ---------- */

  // A shield for the bonnet and the wheel caps: gold, with red and black bars.
  function crest(name) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256;
    g.fillStyle = '#14141a'; g.fillRect(0, 0, 256, 256);
    const shield = k => { g.beginPath(); g.moveTo(128 - 78 * k, 128 - 92 * k); g.quadraticCurveTo(128, 128 - 108 * k, 128 + 78 * k, 128 - 92 * k); g.bezierCurveTo(128 + 84 * k, 128 + 20 * k, 128 + 52 * k, 128 + 78 * k, 128, 128 + 108 * k); g.bezierCurveTo(128 - 52 * k, 128 + 78 * k, 128 - 84 * k, 128 + 20 * k, 128 - 78 * k, 128 - 92 * k); g.closePath(); };
    shield(1.08); g.fillStyle = '#f2d98a'; g.fill(); g.save(); shield(.98); g.clip(); g.fillStyle = '#d9ad45'; g.fillRect(0, 0, 256, 256);
    for (const [x, y] of [[128, 62], [0, 134]]) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#16161c' : '#b3202a'; g.fillRect(x, y + i * 12, 128, 12); }
    g.fillStyle = '#d9ad45'; g.fillRect(40, 30, 176, 30); g.fillStyle = '#16161c'; g.font = '800 27px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128, 48); g.restore();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  // The same shield as a shape of its own, for the bonnet
  function emblem(high) {
    const s = new T.Shape(), k = high / 216, at = (x, y) => [(x - 128) * k, (128 - y) * k], q = 1.04, X = v => 128 + (v - 128) * q;
    s.moveTo(...at(X(50), X(36))); s.quadraticCurveTo(...at(128, X(20)), ...at(X(206), X(36))); s.bezierCurveTo(...at(X(212), X(148)), ...at(X(180), X(206)), ...at(128, X(236))); s.bezierCurveTo(...at(X(76), X(206)), ...at(X(44), X(148)), ...at(X(50), X(36)));
    const g = new T.ExtrudeGeometry(s, { depth: .003, bevelEnabled: true, bevelSize: .0014, bevelThickness: .0022, bevelSegments: 3, curveSegments: 18 }), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / k / 256, .5 + p.getY(i) / k / 256); return g;
  }

  // Where a rounded rectangle of 2 by 2 has its edge, in the direction `a`. The higher n, the squarer.
  const round = (a, n) => { const f = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / n); return [f(Math.cos(a)), f(Math.sin(a))]; };
  // Mirror glass, facing the tail, with the picture the right way round for a mirror. aEdge runs from 0 in the middle to 1 at the rim.
  function looking(w, h, n, slant = 0) {
    const pos = [0, 0, 0], uv = [.5, .5], edge = [0], nor = [-1, 0, 0], index = [], N = 72;
    for (let i = 0; i < N; i++) { const [z, y] = round(i / N * Math.PI * 2, n); pos.push(0, y * h / 2 * (1 + slant * z), z * w / 2); uv.push(.5 - z / 2, .5 + y / 2); edge.push(1); nor.push(-1, 0, 0); index.push(0, i + 1, (i + 1) % N + 1); }
    const g = new T.BufferGeometry(); for (const [k, v, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aEdge', edge, 1]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(v), s));
    g.setIndex(index); return g;
  }
  /* The housing of a door mirror: a soft rectangle at the back, drawn out to a rounded nose that is swept towards the door.
     `s` is the side of the car, and a0 to a1 the part of the way round, so that cap and base can have their own colour. */
  const POD = { w: .108, h: .058, long: .165, n: 2.9, slant: .13 };
  function podAt(s, t, a, grow = 1) {
    const k = Math.pow(1 - Math.pow(t, 2.5), .56) * grow, [c, y] = round(a, POD.n - t * .9);
    return [t * POD.long * (1 - .2 * Math.max(0, c)) - .012 * c * (1 - t), y * k * POD.h * (1 + POD.slant * c) + t * t * .006, s * (c * k * POD.w - t * t * .022)];
  }
  function pod(s, a0, a1) {
    const pos = [], index = [], R = 26, C = 44;
    for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) pos.push(...podAt(s, Math.sin(i / R * Math.PI / 2), a0 + (a1 - a0) * j / C));
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; s > 0 ? index.push(a, b, a + 1, b, b + 1, a + 1) : index.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(index); g.computeVertexNormals(); return g;
  }

  // A sheet of nu by nv squares; `f` gives its points for u from -1 to 1 and v from 0 to 1
  const grid = (nu, nv, f) => { const pos = [], index = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu * 2 - 1, j / nv)); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; index.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(index); g.computeVertexNormals(); return g; };

  // What only the open car has: a low windscreen, the cover's bulkhead, two exhausts that come out on top, a wing, and seats to see from afar.
  function spyder({ add, mats, make, car, shell, aero }) {
    const at = (u, v) => { const x = 1 - .29 * u * u + (.39 - .1 * u * u - (1 - .29 * u * u)) * v, z = u * (.7 - .13 * v); return [x, (skinAt(1 - .29 * u * u, u * .7) - .015) * (1 - v) + (1.228 - .05 * u * u) * v + .05 * Math.sin(Math.PI * v), z]; };
    const tube = (points, r, m, n = 60) => add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'centripetal'), n, r, 10), m);
    car.pane = add(grid(28, 10, at), make({ color: 0x9fb6e8, metalness: .2, roughness: .03, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, envMapIntensity: 2.2 })); car.pane.userData.clear = true; car.pane.renderOrder = 2;
    const edge = []; for (let i = 0; i <= 8; i++) edge.push(at(-1, i / 8)); for (let i = 1; i < 14; i++) edge.push(at(-1 + i / 7, 1)); for (let i = 8; i >= 0; i--) edge.push(at(1, i / 8)); tube(edge, .0165, mats.gloss, 140);
    // Closes the cover towards the seats
    const face = cowlSection(COWL[1]), ring = [...face, ...face.slice(0, -1).reverse().map(([z, y]) => [-z, y])], s = new T.Shape(); s.moveTo(ring[0][0], .6); for (const [z, y] of ring) s.lineTo(z, y - .002); s.lineTo(-ring[0][0], .6); s.closePath();
    add(new T.ExtrudeGeometry(s, { depth: .002, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(COWL[1] - .003, 0, 0), mats.dark);
    tube(ring.map(([z, y]) => [COWL[1], y, z]), .009, mats.gloss, 120);
    for (const z of [-.13, .13]) {
      const y = skinAt(-1.16, z) + .035, pipe = g => g.rotateZ(Math.PI / 2 - .5).translate(-1.2, y + .012, z);
      add(pipe(new T.CylinderGeometry(.052, .046, .2, 28, 1, true)), mats.pipe); add(pipe(new T.TorusGeometry(.052, .0065, 10, 36).rotateX(Math.PI / 2).translate(0, .1, 0)), mats.alloy); add(pipe(new T.CircleGeometry(.05, 24).rotateX(-Math.PI / 2).translate(0, .03, 0)), mats.dark);
      const leg = new T.Shape(); [[-1.9, .74], [-2.02, .74], [-2.13, 1.03], [-2.0, 1.045]].forEach(([x, y], i) => i ? leg.lineTo(x, y) : leg.moveTo(x, y)); add(new T.ExtrudeGeometry(leg, { depth: .012, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 2 }).translate(0, 0, z * 3.6 - .006), mats.gloss, aero);
    }
    // The wing, a thin blade that is deeper in the middle
    add(grid(30, 14, (u, v) => { const a = v * Math.PI * 2, c = .15 * (1 - .25 * u * u); return [-2.07 + .06 * u * u + Math.cos(a) * c, 1.05 - .02 * u * u + Math.sin(a) * .013 - Math.cos(a) * .03, -u * .84]; }), mats.paint, aero);
    for (const z of [-.85, .85]) { const end = new T.Shape(); end.moveTo(-1.84, 1.06); end.quadraticCurveTo(-1.86, .985, -1.95, .965); end.lineTo(-2.2, .955); end.quadraticCurveTo(-2.225, 1.02, -2.2, 1.095); end.closePath(); add(new T.ExtrudeGeometry(end, { depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 2 }).translate(0, 0, z - .004), mats.gloss, aero); }
    // Air intakes on the hips
    for (const z of [-1, 1]) add(new T.BoxGeometry(.3, .022, .09).rotateZ(-.04).translate(-.78, skinAt(-.78, .8) - .004, z * .805), mats.gloss);
    const far = car.far = new T.Group(), tan = make({ color: 0x2b2c36, roughness: .6, side: T.DoubleSide }), black = make({ color: 0x121218, roughness: .9, side: T.BackSide }), slab = COCKPIT.slab; shell.add(far);
    add(new T.BoxGeometry(1.36, .62, 1.42).translate(.06, .56, 0), black, far); add(slab(.16, .13, 1.3, .05, .02).translate(.6, .87, 0), mats.dark, far);
    // Seats like the ones inside, with few triangles: a cushion and a back with bolsters that narrow into the headrest
    const wide = [[0, .2], [.12, .235], [.6, .235], [.72, .2], [.82, .13], [.97, .12], [1, .1]], at1 = (list, t) => { let i = 1; while (i < list.length - 1 && t > list[i][0]) i++; const [a, b] = [list[i - 1], list[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); };
    for (const z of [-.375, .375]) {
      const shape = (u, v, front) => { const w = at1(wide, v), k = Math.abs(u), up = .42 + v * .8, lean = -.4 - v * .13; return [lean + (front ? .05 + .09 * Math.pow(k, 3) * (1 - v) * (k < .98 ? 1 : .4) : -.05 * (1 - k * k * k)), up, z + u * w]; };
      add(grid(10, 12, (u, v) => shape(u, v, true)), tan, far); add(grid(8, 10, (u, v) => shape(u, v, false)), tan, far);
      add(grid(10, 8, (u, v) => [-.46 + .54 * v, .44 + .03 * v + .075 * Math.pow(Math.abs(u), 3) * (1 - .5 * v) - .06 * Math.pow(Math.max(0, v - .8) * 5, 2), z + u * .24]), tan, far); add(slab(.54, .1, .47, .04, .03).translate(-.19, .39, z), tan, far);
    }
    add(new T.TorusGeometry(.17, .016, 8, 32).rotateY(Math.PI / 2).rotateZ(-.38).translate(.27, .84, .375), mats.gloss, far); P.weld(far);
  }

  const shapes = {};
  // The frame round the glass of such a mirror
  const rim = s => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => new T.Vector3(...podAt(s, 0, i / 48 * Math.PI * 2, .985))), true), 120, .0052, 8, true);

  window.CAR911 = {
    looking, pod, rim, // also for the mirrors of js/car.js
    // A phone gets a little more than half the triangles; on a screen that small nobody can tell.
    // `cabin` is what stands on the body: the roof with its windows, or the cover behind the seats of the open car.
    shapes(open = false, fine = SCENE.kit.load.touch ? .74 : 1) {
      return shapes[open] = shapes[open] || { body: P.skin(x => bodySection(x, open ? SPYDER : COUPE), TAIL, NOSE, Math.round(130 * fine), 2 * Math.round(26 * fine), true),
        cabin: open ? P.skin(cowlSection, ...COWL, Math.round(40 * fine), 2 * Math.round(24 * fine), false) : P.skin(cabinSection, -2.16, 1.02, Math.round(90 * fine), 2 * Math.round(18 * fine), false) };
    },
    /* The same arguments and the same controls as CAR.build. With `cabin` there is also an inside (js/cockpit.js):
       car.enter(true) shows it, car.door(0 to 1) opens the driver's door and car.inside has the screens.
       `open` makes it the open one. */
    build(...all) { const steps = this.raise(...all); let s; do s = steps.next(); while (!s.done); return s.value; },
    // The same in steps, with a pause at each `yield`, for when the page is in use
    *raise(u, theme, env, lineMat, cabin, open = false) {
      const tone = theme => open ? theme.spyder || '#ffc400' : theme.car || theme.accent, calm = theme => open ? '#b7e51c' : theme.caliper || '#1f63ff', name = open ? '918' : '911';
      const car = new T.Group(), shell = new T.Group(); car.add(shell); shell.scale.setScalar(SCALE);
      const night = { value: 1 }, stop = { value: 0 }, split = { value: open ? 1 : 0 }, make = (o, marks, part = split) => P.material({ envMap: env, envMapIntensity: 1.25, ...o }, u, marks, marks && { uLamp: { value: new T.Color('#eaf1ff') }, uNight: night, uStop: stop, uPart: part, uSpy: { value: open ? 1 : 0 } }, own);
      const paint = { color: tone(theme), metalness: open ? .35 : .6, roughness: .33, clearcoat: 1, clearcoatRoughness: .025 };
      const mats = {
        rubber: make({ color: 0x0c0c0e, roughness: .86 }), alloy: make({ color: 0xdfe2ea, metalness: .95, roughness: .24 }), gun: make({ color: 0x23242b, metalness: .8, roughness: .34 }),
        dark: make({ color: 0x08080a, roughness: .55, side: T.DoubleSide }), steel: make({ color: 0x9a9ca4, metalness: 1, roughness: .34 }), gloss: make({ color: 0x07070a, roughness: .2, clearcoat: 1 }), well: make({ color: 0x030304, roughness: 1, side: T.DoubleSide, envMapIntensity: .05 }),
        caliper: make({ color: calm(theme), roughness: .35, clearcoat: 1 }), paint: make(paint), pipe: make({ color: 0x8d9099, metalness: 1, roughness: .22, side: T.DoubleSide }), script: make({ color: 0xe3e7f2, metalness: .3, roughness: .3, side: T.DoubleSide }), badge: make({ map: crest(name), roughness: .25, clearcoat: 1 })
      };
      const { body: hull, cabin: top } = CAR911.shapes(open), coats = [mats.paint, make(paint, body), open ? mats.paint : make(paint, cabinMarks)];
      const add = (g, m, into = shell) => { const o = new T.Mesh(g, m); into.add(o); return o; };
      add(hull.g, coats[1]); add(top.g, coats[2]);
      // Everything fixed to the driver's door goes in `door`, which keeps the car's own measurements but turns about the hinge.
      const hinge = new T.Group(), door = new T.Group(), AXIS = open ? [.715, .862, .8] : [.68, 0, .83]; hinge.rotation.order = 'YXZ'; hinge.position.set(...AXIS); door.position.set(...AXIS.map(v => -v)); hinge.add(door); shell.add(hinge);

      // Lay something flat on the bodywork, wherever the ray from `from` along `way` meets it.
      const target = new T.Mesh(hull.g, new T.MeshBasicMaterial({ side: T.DoubleSide })), ray = new T.Raycaster();
      const meet = (from, way) => { ray.set(new T.Vector3(...from), new T.Vector3(...way)); return ray.intersectObject(target)[0]; };
      const stick = (g, m, from, way, lift) => {
        const hit = meet(from, way); if (!hit) return;
        const n = hit.face.normal.clone(); if (n.dot(ray.ray.direction) > 0) n.negate(); n.z = 0; n.normalize();
        const right = new T.Vector3(0, 1, 0).cross(n).normalize(), o = add(g, m); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, n.clone().cross(right), n)); o.position.copy(hit.point).addScaledVector(n, lift);
      };
      stick(emblem(.088), mats.badge, [1.985, 2, 0], [0, -1, 0], open ? .004 : .001);
      const plateMat = make({ map: P.plate('DEV ' + name), roughness: .5 });
      stick(new T.PlaneGeometry(.46, .108), plateMat, [-4, .575, 0], [1, 0, 0], .012); stick(new T.PlaneGeometry(.38, .08), plateMat, [4, .352, 0], [-1, 0, 0], .02);

      yield;
      // Wheel wells and floor, so nothing shows through the arches
      const skin = P.surface(x => bodySection(x, open ? SPYDER : COUPE)); P.arches(skin, AXLES, ARCH, add, mats.paint, mats.well); yield;
      add(new T.BoxGeometry(1.75, .05, 1.46).translate(.02, .19, 0), mats.dark); add(new T.BoxGeometry(.85, .06, .9).translate(1.5, .19, 0), mats.dark); add(new T.BoxGeometry(.85, .06, .9).translate(-1.55, .25, 0), mats.dark);

      // Door mirrors: a painted cap over a black base, a strip of indicator light round the outside, and the glass set back in its frame
      const amber = make({ color: 0x3a1a06, roughness: .25, clearcoat: 1, emissive: '#ff7a12', emissiveIntensity: 0 }), polished = make({ color: 0x8c92ad, metalness: 1, roughness: .07, envMapIntensity: 1.1 });
      car.mirrors = [];
      for (const s of [-1, 1]) {
        const on = s > 0 ? door : shell, X = .53, Y = .99, Z = s * .905, put = (g, m) => add(g.translate(X, Y, Z), m, on), way = points => new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
        const seam = -.32, turn = Math.PI * 2;
        put(pod(s, seam, Math.PI - seam), mats.paint); put(pod(s, Math.PI - seam, turn + seam), mats.gloss);
        put(rim(s), mats.gloss);
        put(new T.TubeGeometry(way(Array.from({ length: 16 }, (_, i) => podAt(s, .06 + i / 15 * .82, seam * .8, 1.012))), 40, .0036, 8), amber);
        // The foot: one slim arm that widens towards the door
        add(new T.TubeGeometry(way([[0, .872, s * .775], [0, .9, s * .81], [0, .925, s * .85], [0, .95, s * .885]]), 24, .0115, 12).scale(2.5, 1, 1).translate(.6 - 0, 0, 0), mats.gloss, on);
        const glass = add(looking(POD.w * 1.9, POD.h * 1.88, POD.n, s * POD.slant), polished, on); glass.position.set(X - .001, Y, Z); glass.rotation.y = s * .1;
        car.mirrors.push({ glass, wide: 512, high: 272, fov: 23, turn: 0 });
        // Splitter, side blade, oval exhaust and windscreen wiper
        add(new T.BoxGeometry(1.66, .022, .07).translate(.02, .15, s * .845), mats.gloss);
        add(new T.CylinderGeometry(.05, .05, .16, 32, 1, true).rotateZ(Math.PI / 2).scale(1, .82, 1.45).translate(-2.24, .335, s * .34), mats.pipe);
        add(new T.TorusGeometry(.05, .006, 10, 40).rotateY(Math.PI / 2).scale(1, .82, 1.45).translate(-2.32, .335, s * .34), mats.alloy); add(new T.CircleGeometry(.05, 28).rotateY(-Math.PI / 2).scale(1, .82, 1.45).translate(-2.275, .335, s * .34), mats.dark);
      }
      add(new T.BoxGeometry(.3, .014, 1.2).translate(1.97, .162, 0), mats.gloss);
      for (let i = -2; i <= 2; i++) add(new T.BoxGeometry(.2, .14, .011).translate(-2.21, .315, i * .085), mats.gloss);
      // The name of the maker between the band of light and the number plate
      const rump = P.facing(hull.g, -1, 1.95); add(P.lettering('PORSCHE', .03, .034, .0068, (across, up, out) => [rump(.648 + up, across) - .0012 - .0035 * out, .648 + up, across]), mats.script);
      // Wipers
      if (!open) { const glassTop = P.surface(cabinSection).top; for (const s of [0, 1]) P.wiper(add, mats, glassTop, [.79 + s * .045, .6 - s * .55], [.85 - s * .02, .03 - s * .5], [.905, .46 - s * .54]); }
      // The trailing edge of the spoiler
      const lip = []; for (let i = 0; i <= 18; i++) { const z = (i / 9 - 1) * .66, x = -2.1 + z * z * .2; lip.push(new T.Vector3(x, skin.top(x, z) + .008, z)); }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(lip), 40, .014, 8), mats.paint);

      yield;
      const wheels = [], wheel = P.wheelSet(mats, open ? { pairs: 7, start: .1, fan: .78, lock: true } : { pairs: 5, start: .14, fan: .5, lock: true });
      for (const x of AXLES) for (const s of [-1, 1]) {
        const hub = new T.Group(); hub.position.set(x, TYRE, s * (x > 0 ? .768 : .785)); if (s < 0) hub.rotation.y = Math.PI;
        const w = wheel(); w.userData.way = s; hub.add(w);
        for (const g of P.caliper(x > 0, s)) add(g, mats.caliper, hub); P.weld(hub, { keep: [w] });
        // The rear wheels don't steer, so whatever looks the same at every turn stays with the body, where it is drawn together with the rest.
        if (x < 0) for (const o of [...hub.children, ...w.children]) if (o !== w && [mats.rubber, mats.steel, mats.dark, mats.caliper].includes(o.material)) { o.position.copy(hub.position); o.rotation.copy(hub.rotation); shell.add(o); }
        shell.add(hub); wheels.push(w); if (x > 0) (car.steering = car.steering || []).push(hub);
      }

      // Contours for the blueprint view
      const ring = []; for (const x of AXLES) for (const z of [-.9, .9]) for (const r of [TYRE, .27, .05]) for (let i = 0; i < 28; i++) for (const k of [i, i + 1]) ring.push(x + Math.cos(k * Math.PI / 14) * r, TYRE + Math.sin(k * Math.PI / 14) * r, z);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([...hull.line, ...top.line, ...ring]), 3));
      car.lines = new T.LineSegments(g, lineMat); shell.add(car.lines);

      P.headlights(car, 3.05, 1.05, .95);
      yield;
      // The part that rises at speed: the wing of the open car, or the blade in the tail of the coupe. `k` from 0 to 1.
      const aero = new T.Group(); shell.add(aero);
      if (open) spyder({ add, mats, make, car, shell, aero });
      else {
        const skinned = skin.top; add(grid(28, 10, (u, v) => { const a = v * Math.PI * 2, z = u * .6, x = -2.025 + .035 * u * u + Math.cos(a) * .068; return [x, skinned(x, z) + .0015 + Math.sin(a) * .006, -z]; }), mats.paint, aero);
        for (const z of [-.3, .3]) add(new T.BoxGeometry(.05, .09, .014).translate(-2, skinned(-2, z) - .058, z), mats.gloss, aero);
      }
      car.aero = k => { aero.position.y = open ? -.07 * (1 - k) : .075 * k; aero.rotation.z = 0; };
      yield;
      shell.traverse(o => { if (o.isMesh && !wheels.includes(o.parent)) o.castShadow = !o.userData.clear; }); { const keep = [...car.mirrors.map(m => m.glass), ...(car.far ? [car.far, car.pane] : [])]; P.weld(shell, { keep }); P.weld(door, { keep }); P.weld(aero); }
      /* Everything that shows once a door of the open car is up: painted edges on the door and round the opening, a rubber seal, the hinge arm,
         a gas strut that draws out as the door rises, and a handle that comes out of its slot first. */
      const raised = () => {
        const { room } = car.inside, ease = x => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, coat = make({ ...paint, side: T.DoubleSide }); coats.push(coat);
        // Round the door, from its top front corner down, back along the sill and up: the same line as in `body` above
        const front = y => .74 - .07 * ease((y - .3) / .55), latch = y => -.5 - .05 * ease((y - .35) / .51) + .2 * (1 - ease((y - .25) / .27)), low = .257, high = .862, path = [];
        for (let i = 0; i <= 16; i++) { const y = high + (low - high) * i / 16; path.push([front(y), y]); } for (let i = 1; i < 8; i++) path.push([front(low) + (latch(low) - front(low)) * i / 8, low]); for (let i = 0; i <= 24; i++) { const y = low + (high - low) * i / 24; path.push([latch(y), y]); }
        // Only the skin round the door is measured; the whole body would take ten times as long.
        const near = new T.Mesh(new T.BufferGeometry(), target.material), all = hull.g.attributes.position, order = hull.g.index, some = [];
        for (let i = 0; i < order.count; i += 3) { const a = order.getX(i); if (all.getZ(a) > .7 && all.getX(a) > -.7 && all.getX(a) < .9) some.push(a, order.getX(i + 1), order.getX(i + 2)); }
        near.geometry.setAttribute('position', all); near.geometry.setIndex(some);
        const measure = (x, y) => { ray.set(new T.Vector3(x, y, 3), new T.Vector3(0, 0, -1)); return ray.intersectObject(near)[0]?.point.z ?? .86; };
        const skin = path.map(([x, y]) => measure(x, y) - .004), mid = [.07, .57];
        const strip = (m, into, ...rows) => { const pos = [], index = [], n = path.length; rows.forEach((row, j) => path.forEach((p, i) => { pos.push(...row(p, i)); if (i && j) { const b = j * n + i, a = b - n; index.push(a - 1, a, b - 1, a, b, b - 1); } })); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(index); g.computeVertexNormals(); return add(g, m, into); };
        const inward = ([x, y], d) => { const l = Math.hypot(mid[0] - x, mid[1] - y); return [x + (mid[0] - x) / l * d, y + (mid[1] - y) / l * d]; };
        strip(coat, door, (p, i) => [...inward(p, .003), skin[i]], p => [...inward(p, .003), .765], p => [...inward(p, .012), .757], p => [...inward(p, .13), .754]);
        strip(coat, room, (p, i) => [...inward(p, -.003), skin[i] - .002], p => [...inward(p, -.003), .722], p => [...inward(p, .008), .712], p => [...inward(p, .008), .69]);
        add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p => new T.Vector3(...inward(p, .012), .715))), 160, .0085, 8), mats.rubber, room);
        // Latch on the door's back edge and the pin it closes on
        add(COCKPIT.slab(.014, .085, .04, .008, .004).translate(latch(.6) + .006, .6, .79), mats.steel, door); add(new T.CylinderGeometry(.007, .007, .05, 16).rotateZ(Math.PI / 2).translate(latch(.6) + .006, .6, .775), mats.alloy, room); add(COCKPIT.slab(.008, .07, .05, .01, .003).translate(latch(.6) - .002, .6, .772), mats.steel, room);
        // Hinge: a drum on the body, an arm on the door
        const [hx, hy] = AXIS; add(new T.CylinderGeometry(.034, .034, .07, 40).rotateX(Math.PI / 2).translate(hx - .02, hy - .02, .745), mats.gun, room); add(new T.CylinderGeometry(.017, .017, .085, 28).rotateX(Math.PI / 2).translate(hx - .02, hy - .02, .745), mats.alloy, room);
        add(COCKPIT.slab(.3, .05, .022, .02, .005).rotateZ(.62).translate(hx - .13, hy - .105, .742), mats.gun, door); for (const k of [.07, .17, .24]) add(new T.CylinderGeometry(.008, .008, .03, 6).rotateX(Math.PI / 2).translate(hx - .02 - k * .81, hy - .025 - k * .58, .738), mats.alloy, door);
        // The strut: its ends stay where they are fixed, the rod slides out of the tube
        const foot = new T.Vector3(.69, .4, .735), fixed = new T.Vector3(.4, .63, .735), tip = new T.Vector3(), way = new T.Vector3(), up = new T.Vector3(0, 1, 0), strut = new T.Group(), rod = new T.Group(); room.add(strut); strut.add(rod);
        add(new T.CylinderGeometry(.0145, .0145, .33, 24).translate(0, .175, 0), mats.gloss, strut); add(new T.CylinderGeometry(.016, .016, .02, 24).translate(0, .335, 0), mats.alloy, strut); add(new T.SphereGeometry(.02, 20, 14), mats.steel, strut);
        add(new T.CylinderGeometry(.0075, .0075, .42, 20).translate(0, -.21, 0), mats.alloy, rod); add(new T.SphereGeometry(.018, 20, 14), mats.steel, rod); strut.position.copy(foot);
        // Handle
        const grip = new T.Group(), gz = measure(-.3, .749); door.add(grip);
        add(COCKPIT.slab(.192, .025, .02, .011, .006).translate(-.3, .7485, gz - .009), coat, grip); for (const x of [-.36, -.24]) add(new T.BoxGeometry(.012, .012, .06).translate(x, .7485, gz - .045), mats.alloy, grip);
        const glow = add(new T.BoxGeometry(.17, .005, .004).translate(-.3, .7485, gz + .0015), new T.MeshBasicMaterial({ color: '#eef0ff' }), door);
        car.unlock = k => { grip.position.z = .03 * k; glow.visible = k > .02; };
        car.door = k => {
          // First it lets go and moves out a little, then it rises, goes slightly too far and settles.
          const free = ease(k / .16), rise = ease((k - .08) / .8), spring = Math.sin(Math.PI * Math.min(1, Math.max(0, (k - .8) / .2))) * .045;
          hinge.rotation.set(rise * .17, free * .075 + rise * .09, -(free * .02 + rise * 1.4 + spring)); hinge.updateMatrix();
          tip.copy(fixed).sub(hinge.position).applyMatrix4(hinge.matrix); way.copy(tip).sub(foot); rod.position.y = way.length(); strut.quaternion.setFromUnitVectors(up, way.normalize()); strut.visible = k > .01;
        };
        car.unlock(0); car.door(0);
      };
      if (cabin) {
        const skins = new T.Group(), lining = { color: 0x24252f, roughness: .85, clearcoat: .01, envMapIntensity: .35, side: T.BackSide }, three = { value: 3 }, two = { value: 2 };
        // (the markings need a trace of clearcoat, or their shader does not compile)
        const inside = car.inside = yield* COCKPIT.raise(make, mats, skins, mats.badge, open && name); shell.add(inside.room); door.add(skins);
        add(hull.g, make(lining, body, three), inside.room); if (!open) add(top.g, make(lining, cabinMarks, three), inside.room);
        for (const [g, marks] of open ? [[hull.g, body]] : [[hull.g, body], [top.g, cabinMarks]]) { const m = make(paint, marks, two); coats.push(m); add(g, m, skins); }
        // The frame round the windscreen, seen from inside: up one pillar, along the roof and down the other
        if (!open) {
        const half = [];
        for (let i = 0; i <= 8; i++) { const x = .98 - i * .07, [, , , a, b] = cabinSection(x); half.push([x, a[1] * .55 + b[1] * .45 - .01, a[0] * .55 + b[0] * .45 - .012]); }
        for (const [x, i] of [[.3, 4], [.317, 5], [.338, 6]]) { const [z, y] = cabinSection(x)[i]; half.push([x, y - .014, z - (i === 4 ? .006 : 0)]); }
        const frame = [...half, [.345, roof(.345) - .014, 0], ...half.slice().reverse().map(([x, y, z]) => [x, y, -z])].map(p => new T.Vector3(...p));
        add(new T.TubeGeometry(new T.CatmullRomCurve3(frame, false, 'centripetal'), 120, .021, 10), mats.dark, inside.room);
        }
        car.mirrors.push({ glass: inside.mirror, wide: 640, high: 160, fov: 13, inside: true });
        // The open car can be looked into from anywhere. From far away a few plain shapes stand in for the cabin.
        car.enter = on => { split.value = on || open ? 1 : 0; inside.room.visible = on; skins.visible = on || open; if (open) car.far.visible = !on; };
        // The open car's doors move out a little and swing up in front of the windscreen.
        // They turn about the top front corner, so that the raised door stands clear of the wing and leaves the way in free.
        yield;
        if (open) raised(); else car.door = k => { hinge.rotation.y = k * 1.12; };
        // A lamp under the door writes the name on the road. `k` is how bright.
        const sign = COCKPIT.beam(PORTFOLIO.name); sign.position.set(-.3, .035, 1.17); shell.add(sign);
        car.beam = k => { sign.visible = k > .003; sign.material.uniforms.uOn.value = k; };
        car.beam(0);
        car.enter(false);
      }
      car.shell = shell; car.open = open;
      car.recolour = theme => { night.value = theme.dark ? 1 : .8; car.brightness(theme.dark ? 1 : .6); mats.caliper.color.set(calm(theme)); for (const m of coats) m.color.set(tone(theme)); };
      car.wheels = wheels; car.roll = d => { for (const w of wheels) w.rotation.z -= w.userData.way * d / (TYRE * SCALE); };
      car.steer = a => { for (const h of car.steering) h.rotation.y = (h.position.z < 0 ? Math.PI : 0) + a; };
      car.stop = k => { stop.value = k; }; car.aero(1);
      car.signal = k => { amber.emissiveIntensity = k * 3.2; };
      car.brightness = v => { for (const m of car.glare) m.uniforms.uOn.value = v; };
      car.recolour(theme); return car;
    }
  };
})();
