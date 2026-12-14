/* Ties scrolling to the scenes and the text. */
(async function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const { Street, Exhibit, clamp, span, ease } = SCENE, projects = PORTFOLIO.projects, root = document.documentElement;
  let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) root.classList.add('calm');

  // The 3D scenes. Each is built when first needed, and repainted when the colours have changed.
  const scenes = { street: null, exhibit: null, site: null };
  const recipes = {
    street: c => new Street(c, projects, THEME),
    exhibit: c => new Exhibit(c, projects, THEME, calm),
    site: c => new Site(c, THEME, PORTFOLIO.plotSign || PORTFOLIO.contactTitle, calm, WAYS)
  };
  let plain = false;
  const need = name => {
    if (!plain && !scenes[name]) try { scenes[name] = recipes[name]($('#' + name)); } catch (e) {
      // No WebGL: the page still reads as a normal portfolio.
      console.warn('3D is unavailable, showing the plain version.', e);
      root.classList.add('flat', 'calm'); plain = calm = true;
    }
    if (plain) return null;
    scenes[name].finish?.(); // the closing scene may still be half built
    if (scenes[name].theme !== THEME) scenes[name].recolour(THEME);
    return scenes[name];
  };
  // In steps, so the page can be scrolled and clicked in between.
  const pause = () => new Promise(r => setTimeout(r));
  try {
    if (SCENE.kit.load.touch && !calm) { CAR911.shapes(Street.first === 1); await LOADER.soon; } // the one long sum that doesn't need the graphics card
    const gl = SCENE.kit.makeRenderer($('#street'), SCENE.kit.small() ? 1024 : 2048), warm = CAR.warm(gl, THEME);
    CAR911.shapes(Street.first === 1); await warm;
    // Both halves of the switch, so that even the first press is answered at once.
    for (const t of [THEME, otherTheme()]) { CAR.surroundings(gl, t); await pause(); }
    CAR.studio(gl); await pause();
  } catch { /* dealt with in `need` */ }
  need('street'); await pause();

  const opening = $('.opening'), stage = $('.stage'), h1 = $('h1'), sun = $('.sun'), sky = $('.sky'), clouds = $('.clouds'), intro = $('.intro'), skip = $('.skip');
  const script = (where, times) => $$(where + ' .story p').map((el, i) => ({ el, chars: [...el.querySelectorAll('i')], at: times[i] }));
  const story = script('.stage', [[.17, .25, .34, .37], [.39, .46, .51, .54], [.545, .575, .612, .64]]), plotStory = script('.plot', [[.02, .07, .14, .17], [.22, .31, .46, .5], [.59, .63, .69, .712]]);
  const statement = $('.statement'), said = [...statement.querySelectorAll('i')];
  const labels = $$('.labels button'), articles = $$('article'), stops = $$('.stop'), field = $('.field'), panel = $('.panel');
  const page = $('.projects'), glint = $('.glint'), plot = $('.plot'), contact = $('.contact'), pile = $('.pile'), stack = $('.stack'), ring = $('.ring'), title = $('.title'), float = $('.float'), screens = $$('.screen'), steps = $$('.steps i');
  if (!calm) panel.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const r = panel.getBoundingClientRect();
    float.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 22 + 'deg'); float.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 16 + 'deg');
  });
  const plate = plain ? null : new Glass(title);
  const shatter = plain ? null : new Shatter(h1), draft = plain || calm ? null : new Draft(h1);
  const setTitle = () => plate?.set([projects[Math.max(0, active)].name], title.clientWidth * .995, Math.min(upright() ? 58 : 112, panel.clientHeight * .2), 'start');
  if (!calm) root.classList.add('moving');

  // Light letters up in order; the newest few carry the highlight colour.
  const reveal = (chars, t, hot, floor) => {
    const n = t * (chars.length + 8);
    chars.forEach((c, i) => { const k = clamp((n - i) / 8); c.style.opacity = floor + (1 - floor) * k; c.style.color = k > 0 && k < 1 ? hot : ''; });
  };

  // The projects share one screen and change places after a short scroll. Where the words don't fit on it, they follow each other down the page instead.
  let swift = false, pitch = 1, ride = 1, lead = 0; // ride: the scroll as far as the dashboard, lead: from there to the first project
  const arrange = () => {
    root.classList.toggle('swift', swift = !calm && !plain);
    // Positions before any movement: from the top of the first line to the bottom of the last
    const tall = a => { const k = [...a.children].filter(c => c.tagName !== 'H3'), end = k[k.length - 1]; return end.offsetTop + end.offsetHeight - k[0].offsetTop; };
    const space = a => { const c = getComputedStyle(a); return a.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom); };
    if (swift && articles.some(a => tall(a) > space(a) + 1)) root.classList.toggle('swift', swift = false);
    if (swift) pitch = stops.length > 1 ? stops[1].offsetTop - stops[0].offsetTop : 1;
    ride = Math.max(1, page.offsetTop - opening.offsetTop); lead = stops[0].offsetTop;
  };
  // Phones hide and show their address bar while you scroll, which counts as a resize each time. Only a real one is worth rebuilding for.
  const { load } = SCENE.kit; let steady = 0, last = '';
  const resize = () => {
    steady = load.touch ? stage.offsetHeight : 0; const size = [innerWidth, steady || innerHeight, panel.clientWidth, panel.clientHeight].join();
    if (size !== last) { last = size; refit(); }
  };
  let emptied = false; // the canvases were just emptied and need drawing once
  const refit = () => { emptied = true; fitNames(); shatter?.set(); draft?.set(); arrange(); for (const k in scenes) if (!scenes[k]?.steps) scenes[k]?.resize(); setTitle(); fitCards(); };
  // On a small screen each app card takes the space between the menu and the project's name, and no more.
  const fitCards = () => {
    const short = upright() || innerHeight <= 500, tight = upright() && panel.clientHeight < 280; root.classList.toggle('fitted', short); root.classList.toggle('tight', tight);
    float.style.top = ''; if (!short) return;
    const roof = 60, floor = panel.clientHeight - parseFloat(getComputedStyle(title).bottom) - Math.min(upright() ? 58 : 112, panel.clientHeight * .2) * .96;
    float.style.top = (roof + floor) / 2 + 'px'; screens.forEach(s => s.style.setProperty('--k', Math.max(.45, Math.min(1, (floor - roof) / (s.offsetHeight || 1) * .97) * (upright() ? .86 : 1)).toFixed(3)));
  };
  let timer, active = -1, way = 1, rolling = 0;
  // The name on the panel: the old letters roll away, the new ones roll in.
  const roll = () => {
    if (calm || !plate) return setTitle();
    const turn = ++rolling, start = performance.now(), first = !plate.edge.childElementCount, from = way; let fresh = first; if (first) setTitle();
    const step = now => {
      if (turn !== rolling) return;
      const t = now - start, out = first ? 1 : clamp(t / 170);
      if (out < 1) plate.roll(out, from, true);
      else { if (!fresh) { fresh = true; setTitle(); } plate.roll(clamp((t - (first ? 0 : 170)) / 560), from, false); if (t > (first ? 560 : 730)) return; }
      requestAnimationFrame(step);
    };
    step(start);
  };
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 60); });

  // A phone doesn't scroll through everything on the way to a far section: it goes straight to just before it, and glides in from there.
  const leapTo = el => {
    if (!load.touch || calm || !el) return; const y = el.getBoundingClientRect().top + (el === page ? lead : 0), near = innerHeight * .8;
    if (Math.abs(y) > near * 2) scrollBy({ top: y - Math.sign(y) * near, behavior: 'instant' });
  };
  labels.forEach((b, i) => b.addEventListener('click', () => { errand = true; leapTo(stops[i]); stops[i].scrollIntoView(); }));
  // Reaching a project by keyboard brings it up.
  articles.forEach((a, i) => a.addEventListener('focusin', () => { if (swift && (i !== active || dive < 1)) { errand = true; stops[i].scrollIntoView(); } }));
  let near = -1;
  if (!plain) {
    stage.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = stage.getBoundingClientRect();
      near = p < .42 ? scenes.street.pick(e.clientX - r.left, e.clientY - r.top) : -1;
      stage.style.cursor = near >= 0 ? 'pointer' : '';
    });
    stage.addEventListener('click', e => {
      if (e.target.closest('a, button') || p > .42) return;
      const r = stage.getBoundingClientRect(), i = scenes.street.pick(e.clientX - r.left, e.clientY - r.top);
      if (i >= 0) { errand = true; leapTo(stops[i]); stops[i].scrollIntoView(); }
    });
  }

  // The ways to get in touch lie over their blocks in the closing scene. Before they have landed, reaching one by keyboard scrolls there.
  const ways = $('.ways');
  WAYS.forEach(({ el }, i) => {
    const hover = on => { const c = scenes.site?.contacts; if (c) c.items[i].hover = on; };
    el.addEventListener('pointerenter', () => hover(true)); el.addEventListener('pointerleave', () => hover(false));
    el.addEventListener('focus', () => {
      if (!el.matches(':focus-visible')) return;
      hover(true); if (ways.classList.contains('aloft')) requestAnimationFrame(() => { hurry = true; $('#contact').scrollIntoView(); });
    });
    el.addEventListener('blur', () => hover(false));
  });

  let odd = false, spare = 0, cover = 0;
  let p = 0, then = 0, built = calm ? 1 : 0, ticked = 0, hurry = false;
  $$('a[href="#contact"]').forEach(a => a.addEventListener('click', () => { hurry = true; }));
  const film = $('.stick'), tale = {}; // where the closing scene is, see Site.follow
  for (const type of ['wheel', 'touchmove']) addEventListener(type, () => { hurry = false; }, { passive: true });
  const seen = r => r.bottom > 0 && r.top < innerHeight;

  // Show the lines of a story at their moments, letter by letter.
  const tell = (lines, t, hot) => {
    for (const { el, chars, at } of lines) {
      const on = t > at[0] && t < at[3]; el.style.visibility = on ? 'visible' : '';
      if (on) { reveal(chars, span(t, at[0], at[1]), hot(el), 0); el.style.opacity = 1 - span(t, at[2], at[3]); }
    }
  };

  /* Into the car's screen. Once the dashboard is there, the next bit of scrolling sets off the dive, which plays by itself: the first
     project opens on the screen, the page with the projects comes out of it, lying exactly on the glass, and grows until it fills the
     window. Scrolling back plays it the other way round. While it plays, the scroll position is put where the dive will end. */
  let dive = 0, inside = false, edge = 0, errand = false, fresh = true, haste = 1, hand = -9e9, clock = 0, landed = -9e9; // errand: on the way to somewhere in particular; hand: when the visitor last scrolled
  $$('a[href^="#"], .labels button').forEach(a => a.addEventListener('click', e => {
    errand = true; if (!a.hash || !load.touch || calm) return;
    // The button lights up first; drawing the new section, which takes longer, waits for the next picture.
    e.preventDefault(); const to = $(a.hash); requestAnimationFrame(() => setTimeout(() => { leapTo(to); to.scrollIntoView(); history.pushState(null, '', a.hash); }));
  }));
  const turn = on => { inside = on; edge = -opening.getBoundingClientRect().top - ride; };
  const moves = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '];
  // One scroll is enough; the rest of it would run on into the projects. The page is only held while that matters, because
  // a listener that may stop a scroll slows down all of them.
  const stop = e => { if (e.cancelable && (dive < 1 || e.deltaY > 0)) e.preventDefault(); }; let held = false;
  const grip = () => {
    const now = performance.now(), on = !calm && !errand && (dive > 0 && dive < 1 || inside && now - landed < 600 && now - hand < 120); if (on === held) return; held = on;
    if (load.touch) root.classList.toggle('grip', on); else if (on) addEventListener('wheel', stop, { passive: false }); else removeEventListener('wheel', stop);
  };
  for (const type of ['wheel', 'touchmove', 'keydown']) addEventListener(type, e => {
    if (type === 'keydown') { if (e.key === 'Home' || e.key === 'End') errand = true; if (!moves.includes(e.key)) return; }
    hand = performance.now(); if (errand || dive <= 0 || dive >= 1) { errand = false; return; }
    if (type === 'keydown') e.preventDefault();
    const by = e.deltaY || 0; if (Math.abs(by) > 4 && by > 0 !== inside) turn(by > 0);
  }, { passive: type !== 'keydown' });
  // While it plays the page doesn't follow a finger, so the swipe itself counts: the other way turns it round, a second one the same way hurries it.
  let from0 = 0, begun = 0;
  addEventListener('touchstart', e => { from0 = e.touches[0].clientY; begun = dive; if (dive >= 1) landed = -9e9; }, { passive: true });
  addEventListener('touchmove', e => {
    if (dive <= 0 || dive >= 1 || calm) return; const by = from0 - e.touches[0].clientY; if (Math.abs(by) < 24) return;
    if (by > 0 !== inside) { turn(by > 0); haste = 1.6; from0 = e.touches[0].clientY; } else if (begun > 0 && begun < 1) haste = 2.6;
  }, { passive: true });
  const jump = y => scrollTo({ top: ride + opening.offsetTop + y, behavior: 'instant' });
  // Moves the dive on, and returns how far the page is past the dashboard.
  const plunge = (dt, vh) => {
    let s = -opening.getBoundingClientRect().top - ride;
    if (calm) { dive = 1; return s; }
    const least = vh * .05;
    if (inside) { edge = Math.max(edge, s); if (s < Math.min(lead * .7, edge - least)) turn(false); }
    else { edge = Math.min(edge, s); if (s > Math.max(least, edge + least)) turn(true); }
    if (fresh) { fresh = false; dive = inside ? 1 : 0; return s; } // opened in the middle of the page
    // In real seconds, slower in than out. A scroll by hand is held at the first project; a jump to elsewhere hurries the dive along.
    const now = performance.now(), real = dt && Math.min(.1, (now - clock) / 1000), held = !errand && now - hand < 4000, before = dive, goal = inside ? lead : 0; clock = now;
    const over = held && inside ? 0 : inside ? s - lead - pitch * 2 : -s - vh * .1;
    if (dive <= 0 || dive >= 1) haste = 1;
    dive = clamp(dive + (inside ? real / 2.7 : -real / 1.9) * (errand && load.touch ? 3 : haste) * (1 + 10 * Math.max(0, over) / vh)); if (inside && !held && s > vh * 1.3) dive = 1; // the stage is only pinned for 1.4 screens past the dashboard (.opening in style.css)
    if (dive === 1 && before < 1) landed = now;
    if (held && before !== dive && (inside || dive < .3 && s > 0) && Math.abs(s - goal) > 1) { jump(goal); edge = s = goal; }
    return s;
  };
  /* Lays the page over the part of the car's screen that the first project takes up. From there it lifts off, swings round
     to face the window and fills it. Returns where its corners are. */
  const burst = plain || calm ? null : new Burst();
  // On a phone the projects and the stack of tools sleep while the street is in view (css/style.css). Waking them all at once would hold the
  // page up, so only the project that is coming wakes straight away. The others follow one by one, and go back to sleep the same way.
  const beds = [$('.tower'), ...articles]; let napped = 0;
  const nap = far => {
    const now = performance.now(), due = now - napped > 90, next = articles[Math.max(0, active)];
    if (far) { if (LOADER.covered) beds.forEach(b => b.classList.add('asleep')); else if (due && !busy()) { napped = now; beds.find(b => !b.classList.contains('asleep'))?.classList.add('asleep'); } return; }
    if (next.classList.contains('asleep')) { napped = now; next.classList.remove('asleep'); }
    else if (dive >= 1 && due) { napped = now; beds.find(b => b.classList.contains('asleep'))?.classList.remove('asleep'); }
  };
  const lay = (street, s, vh) => {
    const show = span(dive, .3, .46); nap(load.touch && dive <= 0 && s < -vh * .25); articles.forEach((a, i) => a.classList.toggle('hush', dive < .8 && (!swift || i === Math.max(0, active)))); page.classList.toggle('away', show <= 0); page.classList.toggle('diving', show > 0 && dive < 1);
    if (show <= 0 || dive >= 1 || !street?.ready) { if (page.style.transform) page.style.cssText = ''; return null; }
    const w = root.clientWidth, t = street.opening(p), out = span(dive, .5, 1), k = ease(1 - (1 - out) ** 1.6), mix = (a, b) => a + (b - a) * k;
    // As large as it must be to cover that part, in its own proportions; what sticks out is cut off.
    const wide = t.w * COCKPIT.WIDE, high = t.h * COCKPIT.HIGH, size = Math.max(wide / w, high / vh), a = w * size / COCKPIT.WIDE, b = vh * size / COCKPIT.HIGH;
    const q = street.onScreen({ x: t.x + (t.w - a) / 2, y: t.y + (t.h - b) / 2, w: a, h: b });
    // Where it is going: the window, seen turned aside and a little too near until it arrives
    const bow = Math.sin(Math.PI * Math.pow(out, .8)) * (1 - out * .35), ry = .95 * bow, rx = -.26 * bow, big = 1 - .14 * bow, deep = w * 1.5;
    const end = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => { const x = sx * w / 2 * big, y = sy * vh / 2 * big, z = x * Math.sin(ry) + y * Math.sin(rx), f = deep / (deep - z); return [w / 2 + x * Math.cos(ry) * f, vh / 2 + y * Math.cos(rx) * f]; });
    const at = q.map((c, i) => [mix(c[0], end[i][0]), mix(c[1], end[i][1])]), m = Burst.pin(w, vh, at);
    const cx = (w - wide / size) / 2 * (1 - k), cy = (vh - high / size) / 2 * (1 - k), round = .0275 * COCKPIT.WIDE / size * (1 - t.k);
    glint.style.transform = `translate(${(-75 + 150 * ease(span(dive, .42, .95))).toFixed(1)}%, ${s}px)`;
    page.style.transformOrigin = `0 ${s}px`; page.style.transform = Burst.css(m); page.style.opacity = show;
    page.style.clipPath = `inset(${s + cy}px ${cx}px ${page.offsetHeight - s - vh + cy}px ${cx}px round ${round}px)`;
    // The corners of what is left to see, for the light round its edge
    return [[cx, cy], [w - cx, cy], [w - cx, vh - cy], [cx, vh - cy]].map(([x, y]) => { const z = m[3] * x + m[7] * y + 1; return [(m[0] * x + m[4] * y + m[12]) / z, (m[1] * x + m[5] * y + m[13]) / z]; });
  };

  /* The name is drawn in light and filled with glass when it arrives (js/draft.js). Scrolling cracks it, and it blows away while the
     street grows behind it (js/shatter.js). Coming back to it after that, it is drawn afresh. `ink` is how far the drawing is, in real
     time; `from` is the scroll at which it was finished, which is where the breaking starts. */
  let ink = 1, from = 0, gone = false; const pane = $('h1 .pane');
  const name = dt => {
    const t = span(p, .012, .17);
    if (t >= 1) gone = true; else if (gone && t < .66) { gone = false; ink = draft ? 0 : 1; from = t; }
    let pour = 1;
    if (!gone && ink < 1) {
      ink = Math.min(1, ink + dt / 2.3 * (t > from + .03 ? 4 : 1)); from = Math.min(from, t); pour = draft.draw(clamp(ink)) ?? 1; // scrolling on before it is done hurries it
      if (ink === 1) from = t;
    } else { if (gone) draft?.draw(1); from = Math.min(from, t); }
    shatter?.draw(gone ? 1 : ink < 1 ? 0 : (t - from) / (1 - from), dt, THEME);
    // Only the glass itself needs to know, and only while it can be seen. On a phone the light stays still while scrolling, so the glass isn't painted again.
    if (!gone) pane?.style.setProperty('--shine', (75 - (load.touch ? 0 : p * 900) + 70 * (1 - pour)).toFixed(1) + '%');
  };

  // Until the car is there the closing scene waits at the lit sign. Someone who jumped to the end sees that too, and goes straight to the room afterwards.
  const follow = (at, whole, dt, real) => !whole && at > .98 && tale.t === undefined ? Site.follow({}, .98, dt, real, hurry) : Site.follow(tale, whole ? at : Math.min(at, .98), dt, real, hurry);

  function paint(dt) {
    const vh = steady || innerHeight, past = plunge(dt, vh);
    // Everything is measured first and changed after that. The other way round the browser works out the whole page again for each measurement.
    const [o, s, w, g] = [opening, statement, panel, plot].map(el => el.getBoundingClientRect());

    if (seen(o)) {
      const street = need('street');
      const goal = calm ? 0 : clamp(-o.top / ride) * Street.HOLD;
      if (!calm && dive > 0) p = Street.HOLD + (Street.THROUGH - Street.HOLD) * (dive * .45 + ease(dive) * .55);
      else p = Math.abs(goal - p) > .5 ? goal : p + (goal - p) * (1 - Math.exp(-dt * 9));
      if (Math.abs(goal - p) < .0002) p = goal;
      const through = !calm && dive >= 1; stage.classList.toggle('through', through); // the projects cover it
      if (street?.ready) {
        if (!calm) { const { screen } = street.car.inside; screen.dive = dive; if (p > .95) burst.paint(screen, THEME); } // which apps have left the screen; their pictures are made on the way into the car
        if (!through) street.update(p, calm ? 0 : dt);
        const show = calm || (p > .12 && p < .36);
        labels.forEach((b, i) => {
          const s = street.place(i), on = (show || near === i) && s.x > 50 && s.x < street.w - 50 && s.y > 140;
          b.classList.toggle('on', on); b.classList.toggle('near', near === i);
          if (on) b.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, calc(-100% - 16px))`;
        });
      }
      name(dt);
      clouds.style.opacity = 1 - span(p, .08, .17); clouds.style.display = p > .17 ? 'none' : '';
      sun.style.transform = `translateY(${(span(p, 0, .3) * vh * .5).toFixed(1)}px)`; sun.style.display = p > .35 ? 'none' : '';
      skip.style.visibility = p > Street.HOLD ? 'hidden' : '';
      const plan = street?.plan || 0; stage.style.backgroundColor = through ? THEME.paper : plan > .5 ? THEME.night || THEME.ink : '';
      intro.style.opacity = 1 - span(p, .05, .12); intro.style.visibility = p > .12 ? 'hidden' : '';
      if (street?.ready) { const low = street.horizon() * 100 / 3; sky.style.transform = `translateY(${load.touch ? Math.round(low * 2) / 2 : low.toFixed(2)}%)`; } // in small steps on a phone: nobody sees them, and moving it makes the browser sort its layers again
      sky.style.opacity = 1 - plan;
      tell(story, p, el => el === story[0].el ? THEME.accent : THEME.hot);
    }
    if (!calm) { const edge = lay(scenes.street, past, vh); if (scenes.street?.ready) burst?.draw(dive, scenes.street, edge, THEME, root.clientWidth, vh); grip(); }

    if (seen(s)) reveal(said, calm ? 1 : span(vh - s.top, vh * .35, vh * .55 + s.height * .62), THEME.accent, .28);

    if (!plain && (dive >= 1 ? seen(w) : dive > .3)) {
      const exhibit = arriving('exhibit'); let next; // the words don't wait for the model
      if (dive < 1 && !errand) next = 0;
      else if (swift) {
        // Each project has its own stretch of the scroll. It has to be clearly left before the next one comes, so they never flicker.
        const at = (past - lead) / pitch;
        next = active >= 0 && Math.abs(at - active) < .58 ? active : Math.round(clamp(at / (articles.length - 1)) * (articles.length - 1));
      } else {
        const line = upright() ? vh * .72 : vh * .5; next = articles.findIndex(a => a.getBoundingClientRect().bottom > line);
        if (next < 0) next = articles.length - 1;
      }
      if (next !== active) {
        way = next >= active ? 1 : -1; active = next; roll();
        articles.forEach((a, i) => { a.classList.toggle('now', i === active); a.classList.toggle('past', i < active); }); steps.forEach((s, i) => s.classList.toggle('on', i <= active));
        if (!calm) plate?.pane.animate([{ backgroundPosition: '0% 0, 0 0' }, { backgroundPosition: '100% 0, 0 0' }], { duration: 1100, delay: 800, easing: 'ease-in-out' });
        $('#exhibit').ariaLabel = `3D model standing for ${projects[active].name}. Use the left and right arrow keys to turn it.`; }
      if (exhibit) {
        // A phone has two scenes to draw during the dive, so this one takes every other frame.
        const turns = load.touch && dive < 1, skip = turns && (odd = !odd); spare = skip ? spare + dt : spare;
        if (!skip) { cover = exhibit.ready ? exhibit.update(active, dt + spare) : 0; spare = 0; }
        const b = cover, tones = THEME.panels || [THEME.field, THEME.support];
        field.style.backgroundColor = tones[exhibit.shown % tones.length];
        field.style.clipPath = `circle(${(b * 125).toFixed(2)}% at 50% 74%)`;
        ring.style.clipPath = `circle(${(b > 0 ? b * 125 + 9 * Math.sin(b * Math.PI) : 0).toFixed(2)}% at 50% 74%)`;
        panel.classList.toggle('lit', b > .45);
        const ready = exhibit.ready && exhibit.shown === active && exhibit.blast === 0 && exhibit.built > .62 && (calm || dive > .84);
        screens.forEach((s, i) => s.classList.toggle('show', ready && i === active));
      }
    }

    begin(); const site = seen(g) && finale();
    if (site) {
      // The end of the page is the lit sign on the roof. The rest plays by itself, in real seconds however slow the computer is.
      const tick = performance.now(), real = Math.min(.25, (tick - ticked) / 1000); ticked = tick;
      built = calm ? 1 : follow(span(-g.top, 0, g.height - vh), site.whole, dt, real);
      if (built > .995) hurry = false;
      if (calm ? site.whole : site.ready) {
        site.update(built, calm ? 0 : dt);
        if (site.whole && !ways.classList.contains('aloft')) { ways.classList.add('aloft'); $('.stick').append(ways); }
        if (site.whole) WAYS.forEach(({ el }, i) => {
          const s = site.place(i); el.classList.toggle('on', s.on);
          el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`; el.style.setProperty('--size', s.size.toFixed(0) + 'px');
        });
      }
      contact.style.opacity = calm ? '' : span(Site.at(built), 1.78, 1.94); // the words wait until the camera is in the room
      film.style.setProperty('--film', calm ? 0 : Site.film(Site.at(built)).toFixed(3));
      tell(plotStory, Site.at(built), () => THEME.dark ? THEME.warm || THEME.hot : THEME.accent);
    }
  }
  // Screens don't deliver frames evenly. A late one is made up for over the next few, so the car never jumps.
  let usual = 1 / 60, owed = 0;
  const even = dt => { usual += (dt - usual) * .05; owed += dt; const step = usual + (owed - usual) * .15; owed -= step; return step; };
  const frame = now => {
    requestAnimationFrame(frame); // asked for first, so that one bad frame can't stop the page
    // Phones: 60 pictures a second at most, also on faster screens, and 30 on a slow one. Evenly spaced looks smoother than as many as possible.
    if (load.touch && now - then < (load.slow ? 26 : 12) && now >= then) return;
    const dt = clamp((now - then) / 1000 || .016, 0, load.slow ? .07 : .05); then = now;
    // The scenes hold still for the moment the colours change, so the ring runs smoothly, and behind the message form.
    if (!LOADER.covered && !hold && (emptied || !root.classList.contains('writing'))) { emptied = false; keepUp(dt); const t = performance.now(); paint(even(dt)); work += (performance.now() - t - work) * .1; } // resizing empties the canvas, so it comes before drawing
  };
  // When the computer can't keep up, draw the scene in view with fewer pixels until it can.
  // It stays sharp enough to look right: never under 0.9 of the screen's own points.
  let slow = -1, shown = null, work = 0; // work: how long the script takes for a frame. When that is what holds things up, fewer pixels don't help.
  const keepUp = dt => {
    const { touch } = load; if (performance.now() - chore < 300) return; // late because something was being prepared, not because it can't keep up
    slow += ((dt > (load.slow ? .042 : touch ? .024 : .021) ? 1 : 0) - slow) * (touch ? .05 : .02);
    const s = [[stage, 'street'], [plot, 'site'], [panel, 'exhibit']].find(([el]) => !(el === stage && dive >= 1) && seen(el.getBoundingClientRect())), view = s && scenes[s[1]];
    if (view !== shown) { shown = view; slow = -1; }
    if (!view?.ready || slow < .5) return;
    if (view.usual) { view.relax(); slow = -1; return; } // resting on the computer, where the words must stay sharp
    // First leave out what nobody notices. Resizing takes a moment, so it waits until the car isn't in the middle of something.
    if (touch && !load.slow && load.level > 1) { load.ease(); slow = -1; return; }
    if (!load.slow && load.level < 3) { load.level++; slow = touch ? -.5 : -1; return; }
    const ratio = view.renderer.getPixelRatio(); if (load.slow && !load.bare && (work > 16 || ratio <= .9)) { load.bare = true; slow = -1; return; }
    if (ratio <= .9 || work > (load.slow ? 24 : 9) || dive > 0 && dive < 1 || touch && busy()) return; // not in the middle of a scroll: changing the size takes a moment
    for (const s of touch ? Object.values(scenes) : [view]) if (s?.ready && s.renderer.getPixelRatio() > .9) { s.renderer.setPixelRatio(Math.max(.9, ratio * .8)); s.resize(); }
    slow = -1;
  };

  // Dark and light. Repainting the scenes takes a moment, so the new sky sets off from the button at once and covers the page while that happens.
  const mode = $('.mode'), wave = $('.wave');
  const recolour = () => {
    useTheme(otherTheme(), true); mode.classList.remove('new');
    $$('.statement i, .story i').forEach(c => { c.style.color = ''; });
    if (scenes.street && THEME.dark && !calm) scenes.street.wake = 0; // the street lights up after the ring has passed
    paint(0); then = performance.now(); warmUp(); // scenes out of sight follow when there is time
  };
  let turning = false, hold = false, again = false;
  const press = async () => {
    if (calm) return recolour();
    mode.classList.toggle('dusk'); // the switch itself answers straight away
    if (turning) { again = !again; return; }
    turning = true;
    do {
      again = false; hold = true;
      const r = mode.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), next = otherTheme();
      wave.style.left = x + 'px'; wave.style.top = y + 'px'; wave.style.setProperty('--sky', next.field); wave.style.setProperty('--glow', next.warm || next.hot); wave.hidden = false;
      // The sky is drawn 300px wide and is solid up to 117px from the middle.
      const out = wave.animate({ transform: ['scale(.3)', `scale(${far / 112})`] }, { duration: 260, easing: 'cubic-bezier(.3, .2, .5, 1)', fill: 'both' });
      await out.finished; const dusk = mode.classList.contains('dusk'); recolour(); mode.classList.toggle('dusk', dusk); hold = false;
      await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
      const clear = wave.animate({ opacity: [1, 0] }, { duration: 280, easing: 'ease-out', fill: 'both' });
      await clear.finished; wave.hidden = true; out.cancel(); clear.cancel();
    } while (again);
    turning = false;
  };
  // A mouse button counts as soon as it goes down. Touch and the keyboard come through as a click.
  let mouse = false;
  mode.addEventListener('pointerdown', e => { mouse = e.pointerType === 'mouse'; if (mouse && e.button === 0) press(); });
  mode.addEventListener('click', e => { if (!mouse || e.detail === 0) press(); }); // a click from the keyboard has no count
  // Until someone has used the switch, it calls for attention now and then.
  try { mode.classList.toggle('new', !localStorage.getItem('mode')); } catch { /* private browsing */ }

  // Get the rest ready while nothing else is happening: scenes further down, and the colours not in use.
  let warming, chore = 0; const trial = [.2, .6, .83, .9, 1.1, 1.5, 1.9, 0].map(t => t / Site.at(1));
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1));
  // A scene that is built in steps, with a moment for the page in between. Whoever needs it earlier finishes it at once (`need`).
  const works = {}, build = name => works[name] = works[name] || (async () => { if (plain) return; scenes[name] = scenes[name] || recipes[name]($('#' + name)); while (scenes[name].steps) { await pause(); scenes[name].step?.(); } })();
  // For someone who gets to a scene before it is there: nothing yet, and the page moves on while it is built.
  const arriving = name => { const s = scenes[name]; if (plain || s && !s.steps) return need(name); build(name).catch(() => need(name)); return null; };
  // Building a scene can hold everything up for a moment, so that is kept for when the car is out of sight.
  const driving = () => !calm && scenes.street?.ready && p < .4 && seen(stage.getBoundingClientRect()) && Math.abs(scenes.street.car.position.x) < scenes.street.half + 7;
  function warmUp(wait = 500) {
    clearTimeout(warming);
    warming = setTimeout(() => idle(() => {
      if (plain) return;
      const all = Object.values(scenes);
      if (busy() || driving()) return warmUp();
      chore = performance.now();
      if (all.some(s => s && !s.ready)) return warmUp();
      if (p < .57 && scenes.street?.alone) { scenes.street.second(quiet).then(() => warmUp(60)); return; } // the other car, in time for its turn
      // A slow phone starts on the closing scene once the first page is behind it: there nothing moves by itself that could be held up.
      const early = load.slow && (dive < 1 || seen(stage.getBoundingClientRect())), late = Object.keys(scenes).find(k => (!scenes[k] || scenes[k].theme !== THEME) && !(early && k === 'site'));
      if (early && !late) return warmUp(1200);
      if (late === 'site' && !scenes.site) { rush().then(() => warmUp(60)); return; }
      if (late === 'exhibit' && !scenes.exhibit) { build(late).catch(() => need(late)).then(() => warmUp()); return; }
      if (late) { need(late); return warmUp(); }
      if (scenes.street.alone) { scenes.street.second(quiet).then(() => warmUp(60)); return; }
      const bare = all.find(s => !CAR.has(s.renderer, otherTheme()));
      if (bare) { CAR.surroundings(bare.renderer, otherTheme()); warmUp(60); }
    }), wait);
  }
  // Nothing is prepared while a finger is on the screen or the page moves, so that every touch is answered at once.
  let moved = 0, fingers = 0; addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(type, e => { moved = performance.now(); fingers = e.touches.length; }, { passive: true });
  const busy = () => fingers > 0 || turning || performance.now() - moved < 400;
  function quiet() { return new Promise(r => { const look = () => busy() ? setTimeout(look, 120) : idle(() => r()); setTimeout(look, 24); }); }
  /* The closing scene takes seconds to get ready, so it is started as soon as someone scrolls, and goes on while they do: one small step, then
     a pause of a few times as long, so the page stays smooth. Once its place comes into view it goes as fast as the page allows. */
  let rushing = null;
  const finale = () => { const s = scenes.site; if (plain || s && !s.steps) return need('site'); rush(); return null; };
  const begin = () => { if (!rushing && !plain && !LOADER.covered && (load.slow ? dive >= 1 : p > .015 || dive > 0)) rush(); };
  const rush = () => rushing = rushing || finish().catch(() => { need('site'); });
  async function finish() {
    const near = () => plot.getBoundingClientRect().top < innerHeight * 1.5, rest = ms => new Promise(r => setTimeout(r, ms));
    const step = async act => { const t = performance.now(); chore = t; act(); await rest(near() ? 8 : Math.min(160, 12 + (performance.now() - t) * (load.slow ? 1.2 : 2.5))); while (!near() && (turning || !calm && dive > 0 && dive < 1)) await rest(60); };
    // Its shaders are compiled in the background first, then it is built step by step.
    const gl = SCENE.kit.makeRenderer($('#site'), SCENE.kit.small() ? 1024 : 2048); await rest(0); await CAR.warm(gl, THEME);
    await step(() => { if (!scenes.site) scenes.site = recipes.site($('#site')); });
    const some = once => { const t = performance.now(); let done; do done = once(); while (!done && performance.now() - t < (load.slow ? 30 : 6)); return done; }; // the small ones together
    let last = !scenes.site.steps; while (!last) await step(() => { last = some(() => { scenes.site.step(); return !scenes.site.steps; }); });
    // Play through it once, a picture at a time. The first time is always the slowest, and this way nobody sees it.
    while (!scenes.site.ready) await rest(40);
    const more = scenes.site.furnish(); last = false; while (!last) await step(() => { last = some(() => more.next().done); });
    if (!calm) for (const t of trial) { if (seen(plot.getBoundingClientRect())) return; await step(() => scenes.site.update(t, 0)); if (!near()) await rest(320); }
  }

  // The stack of tools drops into place when it comes into view, and leans with the pointer.
  if (calm) stack.classList.add('in');
  else {
    new IntersectionObserver(es => es.forEach(e => stack.classList.toggle('in', e.isIntersecting)), { rootMargin: '0px 0px -30%' }).observe(stack);
    // While nobody points at one, the tools light up in turn: the slab in the stack and its plate together.
    let lit = -1; setInterval(() => {
      const { light, held } = TOOLS; if (held) { lit = -1; return; }
      if (lit >= 0) light[lit](false); if (!stack.classList.contains('in') || document.hidden) { lit = -1; return; }
      lit = (lit + 1) % light.length; light[lit](true);
    }, 2200);
    stack.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') pile.style.setProperty('--lean', ((e.clientX / innerWidth - .5) * 26).toFixed(1) + 'deg'); });
  }

  // Mark the current section in the menu. One that is pressed lights up at once and stays lit on the way there.
  const menu = $$('nav a'), here = new Set(); let aim = null, late;
  const mark = () => menu.forEach(a => (aim ? a === aim : here.has(a.hash)) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  const watch = new IntersectionObserver(es => { es.forEach(e => { const at = '#' + e.target.id; e.isIntersecting ? here.add(at) : here.delete(at); }); if (aim && here.has(aim.hash)) aim = null; mark(); }, { rootMargin: '-45% 0px -50%' });
  const free = () => { if (aim) { aim = null; mark(); } };
  menu.forEach(a => a.addEventListener('click', () => { aim = here.has(a.hash) ? null : a; mark(); clearTimeout(late); late = setTimeout(free, 2500); }));
  for (const type of ['wheel', 'touchmove']) addEventListener(type, free, { passive: true });
  $$('#projects, #stack, #contact').forEach(x => watch.observe(x));

  resize();
  requestAnimationFrame(frame);

  // Behind the loading screen, get the street and the projects ready. The rest follows when there is a quiet moment (warmUp).
  const start = performance.now(), patience = load.touch ? 6000 : 3500;
  const ready = async name => {
    if (name === 'exhibit' && !plain) await build('exhibit').catch(() => {});
    const s = need(name); await pause(); while (s && !s.ready && performance.now() - start < 15000) await new Promise(r => setTimeout(r, 30)); };
  // Play a few moments of a scene behind the loading screen. The first time is always the slowest, and this way nobody sees it.
  const rehearse = async (name, moments) => { const s = scenes[name]; if (plain || calm || !s?.ready) return; for (const m of moments) { if (performance.now() - start > patience || !LOADER.covered) return; s.update(m, 0); await new Promise(r => setTimeout(r, load.touch ? 24 : 0)); } };
  LOADER.step(.3); await ready('street'); await rehearse('street', [.3, .5, .68, .95, 1.1, 1.25, Street.HOLD, 1.5, 0]); paint(0);
  if (load.touch && !calm && !plain && scenes.street?.ready && (!LOADER.covered || scenes.street.gauge()) && !load.slow) load.ease();
  // (A loading screen that has given up waiting says enough: that phone is slow. And what is on show is left alone.)
  // The name breaks up once behind the loading screen, so that the first real scroll doesn't have to wait for it.
  if (load.touch && !calm && !plain && LOADER.covered) { for (const t of [.2, .5]) { shatter.draw(t, 0, THEME); await new Promise(r => setTimeout(r, 40)); } shatter.draw(0, 0, THEME); }
  LOADER.step(.85);
  // The projects are built while the tower's lights come on, so that nobody waits for them.
  await LOADER.launch(() => { ink = draft ? -.12 : 1; then = performance.now(); paint(0); }, () => ready('exhibit'));
  warmUp();
})();
