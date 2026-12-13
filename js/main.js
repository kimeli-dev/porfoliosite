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
    if (scenes[name].theme !== THEME) scenes[name].recolour(THEME);
    return scenes[name];
  };
  // In steps, so the page can be scrolled and clicked in between.
  const pause = () => new Promise(r => setTimeout(r));
  try {
    const gl = SCENE.kit.makeRenderer($('#street'), SCENE.kit.small() ? 1024 : 2048), warm = CAR.warm(gl, THEME);
    CAR911.shapes(); await warm;
    // Both halves of the switch, so that even the first press is answered at once.
    for (const t of [THEME, otherTheme()]) { CAR.surroundings(gl, t); await pause(); }
    CAR.studio(gl); await pause();
  } catch { /* dealt with in `need` */ }
  need('street'); await pause();

  const opening = $('.opening'), stage = $('.stage'), h1 = $('h1'), sun = $('.sun'), sky = $('.sky'), clouds = $('.clouds'), intro = $('.intro'), skip = $('.skip');
  const script = (where, times) => $$(where + ' .story p').map((el, i) => ({ el, chars: [...el.querySelectorAll('i')], at: times[i] }));
  const story = script('.stage', [[.17, .25, .36, .4], [.5, .62, .7, .74], [.79, .87, .97, 1.01]]), plotStory = script('.plot', [[.02, .07, .14, .17], [.22, .31, .46, .5], [.64, .69, .75, .79]]);
  const statement = $('.statement'), said = [...statement.querySelectorAll('i')];
  const labels = $$('.labels button'), articles = $$('article'), field = $('.field'), panel = $('.panel');
  const plot = $('.plot'), contact = $('.contact'), pile = $('.pile'), stack = $('.stack'), ring = $('.ring'), title = $('.title'), float = $('.float'), screens = $$('.screen');
  if (!calm) panel.addEventListener('pointermove', e => {
    const r = panel.getBoundingClientRect();
    float.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 22 + 'deg'); float.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 16 + 'deg');
  });
  const plate = plain ? null : new Glass(title);
  const shatter = plain ? null : new Shatter(h1);
  const setTitle = () => plate?.set([projects[Math.max(0, active)].name], title.clientWidth * .995, Math.min(innerWidth <= 820 ? 58 : 112, panel.clientHeight * .2), 'start');
  if (!calm) root.classList.add('moving');

  // Light letters up in order; the newest few carry the highlight colour.
  const reveal = (chars, t, hot, floor) => {
    const n = t * (chars.length + 8);
    chars.forEach((c, i) => { const k = clamp((n - i) / 8); c.style.opacity = floor + (1 - floor) * k; c.style.color = k > 0 && k < 1 ? hot : ''; });
  };

  const resize = () => { fitNames(); shatter?.set(); for (const k in scenes) scenes[k]?.resize(); setTitle(); };
  let timer, active = -1;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 60); });

  labels.forEach((b, i) => b.addEventListener('click', () => articles[i].scrollIntoView()));
  let near = -1;
  if (!plain) {
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      near = p < .42 ? scenes.street.pick(e.clientX - r.left, e.clientY - r.top) : -1;
      stage.style.cursor = near >= 0 ? 'pointer' : '';
    });
    stage.addEventListener('click', e => {
      if (e.target.closest('a, button') || p > .42) return;
      const r = stage.getBoundingClientRect(), i = scenes.street.pick(e.clientX - r.left, e.clientY - r.top);
      if (i >= 0) articles[i].scrollIntoView();
    });
  }

  // The ways to get in touch lie over their blocks in the closing scene. Before they have landed, reaching one by keyboard scrolls there.
  const ways = $('.ways');
  WAYS.forEach(({ el }, i) => {
    const hover = on => { if (scenes.site) scenes.site.contacts.items[i].hover = on; };
    el.addEventListener('pointerenter', () => hover(true)); el.addEventListener('pointerleave', () => hover(false));
    el.addEventListener('focus', () => {
      if (!el.matches(':focus-visible')) return;
      hover(true); if (ways.classList.contains('aloft')) requestAnimationFrame(() => { hurry = true; $('#contact').scrollIntoView(); });
    });
    el.addEventListener('blur', () => hover(false));
  });

  let p = 0, then = 0, built = calm ? 1 : 0, began = false, ticked = 0, hurry = false;
  $$('a[href="#contact"]').forEach(a => a.addEventListener('click', () => { hurry = true; }));
  for (const type of ['wheel', 'touchmove']) addEventListener(type, () => { hurry = false; }, { passive: true });
  const seen = r => r.bottom > 0 && r.top < innerHeight;

  // Show the lines of a story at their moments, letter by letter.
  const tell = (lines, t, hot) => {
    for (const { el, chars, at } of lines) {
      const on = t > at[0] && t < at[3]; el.style.visibility = on ? 'visible' : '';
      if (on) { reveal(chars, span(t, at[0], at[1]), hot(el), 0); el.style.opacity = 1 - span(t, at[2], at[3]); }
    }
  };

  function paint(dt) {
    const vh = innerHeight, o = opening.getBoundingClientRect();

    if (seen(o)) {
      const street = need('street');
      const goal = calm ? 0 : clamp(-o.top / Math.max(1, o.height - vh));
      p = Math.abs(goal - p) > .35 ? goal : p + (goal - p) * (1 - Math.exp(-dt * 9));
      if (Math.abs(goal - p) < .0002) p = goal;
      if (street?.ready) {
        street.update(p, calm ? 0 : dt);
        const show = calm || (p > .12 && p < .36);
        labels.forEach((b, i) => {
          const s = street.place(i), on = (show || near === i) && s.x > 50 && s.x < street.w - 50 && s.y > 140;
          b.classList.toggle('on', on); b.classList.toggle('near', near === i);
          if (on) b.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, calc(-100% - 16px))`;
        });
      }
      // The name comes together from shards at the start. Scrolling cracks it, and it blows away while the street grows behind it.
      shatter?.draw(Math.max(span(p, .012, .17), ease(clamp(entry))), dt, THEME);
      h1.style.setProperty('--shine', (75 - p * 900).toFixed(1) + '%');
      clouds.style.opacity = 1 - span(p, .08, .17); clouds.style.visibility = p > .17 ? 'hidden' : '';
      sun.style.transform = `translateY(${(span(p, 0, .3) * vh * .5).toFixed(1)}px)`; sun.style.visibility = p > .35 ? 'hidden' : '';
      skip.style.visibility = p > .93 ? 'hidden' : '';
      stage.style.backgroundColor = p > .6 ? THEME.night || THEME.ink : '';
      intro.style.opacity = 1 - span(p, .05, .12); intro.style.visibility = p > .12 ? 'hidden' : '';
      if (street?.ready) sky.style.setProperty('--low', (street.horizon() * 100).toFixed(1) + '%');
      sky.style.opacity = 1 - span(p, .42, .6);
      tell(story, p, el => el === story[0].el ? THEME.accent : THEME.hot);
    }

    const s = statement.getBoundingClientRect();
    if (seen(s)) reveal(said, calm ? 1 : span(vh - s.top, vh * .35, vh * .55 + s.height * .62), THEME.accent, .28);

    const w = panel.getBoundingClientRect();
    const exhibit = seen(w) && need('exhibit');
    if (exhibit) {
      const line = innerWidth <= 820 ? vh * .72 : vh * .5;
      let next = articles.findIndex(a => a.getBoundingClientRect().bottom > line);
      if (next < 0) next = articles.length - 1;
      if (next !== active) {
        active = next; setTitle();
        articles.forEach((a, i) => a.classList.toggle('now', i === active));
        if (!calm) plate?.pane.animate([{ backgroundPosition: '0% 0, 0 0' }, { backgroundPosition: '100% 0, 0 0' }], { duration: 1500, delay: 2300, easing: 'ease-in-out' });
        if (!calm) title.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 750, delay: 250, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.25,1)' });
        $('#exhibit').ariaLabel = `3D model standing for ${projects[active].name}. Use the left and right arrow keys to turn it.`; }
      const b = exhibit.ready ? exhibit.update(active, dt) : 0, tones = THEME.panels || [THEME.field, THEME.support];
      field.style.backgroundColor = tones[exhibit.shown % tones.length];
      field.style.clipPath = `circle(${(b * 125).toFixed(2)}% at 50% 74%)`;
      ring.style.clipPath = `circle(${(b > 0 ? b * 125 + 9 * Math.sin(b * Math.PI) : 0).toFixed(2)}% at 50% 74%)`;
      panel.classList.toggle('lit', b > .45);
      const ready = exhibit.ready && exhibit.shown === active && exhibit.blast === 0 && exhibit.built > .62;
      screens.forEach((s, i) => s.classList.toggle('show', ready && i === active));
    }

    const g = plot.getBoundingClientRect();
    const site = seen(g) && need('site');
    if (site) {
      const goal = calm ? 1 : span(-g.top, 0, g.height - vh);
      const next = Math.abs(goal - built) > .45 ? goal : built + (goal - built) * (1 - Math.exp(-dt * 7));
      // Going forwards, the last part keeps its own time, in real seconds however slow the computer is. The menu goes straight to the end.
      const tick = performance.now(), real = Math.min(.25, (tick - ticked) / 1000); ticked = tick;
      built = calm || hurry || !began || next <= built ? next : Site.pace(built, next, real); began = true;
      if (built > .995) hurry = false;
      if (site.ready) {
        site.update(built, calm ? 0 : dt);
        if (!ways.classList.contains('aloft')) { ways.classList.add('aloft'); $('.stick').append(ways); }
        WAYS.forEach(({ el }, i) => {
          const s = site.place(i); el.classList.toggle('on', s.on);
          el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`; el.style.setProperty('--size', s.size.toFixed(0) + 'px');
        });
      }
      contact.style.opacity = calm ? '' : span(Site.at(built), 1.78, 1.94); // the words wait until the camera is in the room
      tell(plotStory, Site.at(built), () => THEME.dark ? THEME.warm || THEME.hot : THEME.accent);
    }
  }
  // Screens don't deliver frames evenly. A late one is made up for over the next few, so the car never jumps.
  let usual = 1 / 60, owed = 0, entry = 0;
  const even = dt => { usual += (dt - usual) * .05; owed += dt; const step = usual + (owed - usual) * .15; owed -= step; return step; };
  const frame = now => {
    const dt = Math.min(.05, (now - then) / 1000 || .016); then = now;
    // The scenes hold still for the moment the colours change, so the ring runs smoothly.
    if (!LOADER.covered && !hold) { entry = Math.max(0, entry - dt / 1.7); keepUp(dt); paint(even(dt)); } // resizing empties the canvas, so it comes before drawing
    requestAnimationFrame(frame);
  };
  // When the computer can't keep up, draw the scene in view with fewer pixels until it can.
  // It stays sharp enough to look right: never under 0.9 of the screen's own points.
  let slow = -1, shown = null;
  const keepUp = dt => {
    slow += ((dt > .021 ? 1 : 0) - slow) * .02;
    const s = [[stage, 'street'], [plot, 'site'], [panel, 'exhibit']].find(([el]) => seen(el.getBoundingClientRect())), view = s && scenes[s[1]];
    if (view !== shown) { shown = view; slow = -1; }
    const ratio = view?.ready ? view.renderer.getPixelRatio() : 0; if (slow < .5 || ratio <= .9) return;
    view.renderer.setPixelRatio(Math.max(.9, ratio * .8)); view.resize(); slow = -1;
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
  let warming;
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1));
  // Building a scene can hold everything up for a moment, so that is kept for when the car is out of sight.
  const driving = () => !calm && scenes.street?.ready && p < .4 && seen(stage.getBoundingClientRect()) && Math.abs(scenes.street.car.position.x) < scenes.street.half + 7;
  function warmUp(wait = 500) {
    clearTimeout(warming);
    warming = setTimeout(() => idle(() => {
      if (plain) return;
      const all = Object.values(scenes);
      if (performance.now() - moved < 400 || turning || driving() || all.some(s => s && !s.ready)) return warmUp();
      const late = Object.keys(scenes).find(k => !scenes[k] || scenes[k].theme !== THEME);
      if (late) { need(late); return warmUp(); }
      const bare = all.find(s => !CAR.has(s.renderer, otherTheme()));
      if (bare) { CAR.surroundings(bare.renderer, otherTheme()); warmUp(60); }
    }), wait);
  }
  let moved = 0; addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });

  // The stack of tools drops into place when it comes into view, and leans with the pointer.
  if (calm) stack.classList.add('in');
  else {
    new IntersectionObserver(es => es.forEach(e => stack.classList.toggle('in', e.isIntersecting)), { rootMargin: '0px 0px -30%' }).observe(stack);
    stack.addEventListener('pointermove', e => { pile.style.setProperty('--lean', ((e.clientX / innerWidth - .5) * 26).toFixed(1) + 'deg'); });
  }

  // Mark the current section in the menu.
  const menu = $$('nav a'), watch = new IntersectionObserver(es => es.forEach(e => {
    const a = menu.find(m => m.hash === '#' + e.target.id);
    if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -50%' });
  $$('#projects, #stack, #contact').forEach(x => watch.observe(x));

  resize();
  requestAnimationFrame(frame);

  // Behind the loading screen, get every scene ready, so that nothing has to stop for it later.
  const start = performance.now(), patience = 3500;
  const ready = async name => { const s = need(name); await pause(); while (s && !s.ready && performance.now() - start < 15000) await new Promise(r => setTimeout(r, 30)); };
  LOADER.step(.3); await ready('street'); paint(0);
  let done = .55;
  for (const name of ['exhibit', 'site']) { LOADER.step(done); if (!plain && performance.now() - start < patience) await ready(name); done += .2; }
  LOADER.step(done); // and the reflections for the other half of the switch
  for (const s of Object.values(scenes)) if (!plain && s?.ready && performance.now() - start < patience && !CAR.has(s.renderer, otherTheme())) { CAR.surroundings(s.renderer, otherTheme()); await pause(); }
  await LOADER.launch(() => { entry = calm ? 0 : 1.3; then = performance.now(); paint(0); });
  warmUp();
})();
