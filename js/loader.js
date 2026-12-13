/* The loading screen: a tower stacks itself floor by floor while the 3D is prepared behind it. When that is
   done the lights come on, the tower takes off, and the street opens up from where it stood.
   The stacking is plain CSS animation (css/loader.css), so it stays smooth while the page is busy. */
window.LOADER = (function () {
  const box = document.querySelector('.loader'), b = THEME.buildings, FLOORS = 6, rest = [document.querySelector('header'), document.querySelector('main')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
  // The first visit gets the whole show. After that the tower goes up faster.
  let first = true; try { first = !localStorage.getItem('visited'); localStorage.setItem('visited', '1'); } catch { /* private browsing */ }
  const pace = first && !matchMedia('(pointer: coarse)').matches ? 0.2 : first ? 0.14 : 0.12, stacked = still ? 0 : (0.1 + (FLOORS - 1) * pace + 0.86) * 1000, began = performance.now();

  const lights = THEME.windows || ['#ffd196', '#ffe6bd', '#ffbd75'], poly = (points, fill) => `<path fill="${fill}" d="M${points.map(p => p.join(' ')).join('L')}z"/>`;
  // A block seen from the corner. `w` is half its width and `h` its height.
  const block = (w, h, top) => poly([[70, 36 - w / 2], [70 + w, 36], [70, 36 + w / 2], [70 - w, 36]], top)
    + poly([[70 - w, 36], [70, 36 + w / 2], [70, 36 + w / 2 + h], [70 - w, 36 + h]], b.wall) + poly([[70 + w, 36], [70, 36 + w / 2], [70, 36 + w / 2 + h], [70 + w, 36 + h]], b.roof);
  const panes = paint => [0, 1, 2].flatMap(i => [-1, 1].map(s => {
    const a = 11 + i * 19, c = a + 12, at = (d, y) => [70 + s * d, 70 - d / 2 + y];
    return poly([at(a, 7), at(c, 7), at(c, 20), at(a, 20)], paint(i * 2 + (s > 0)));
  })).join('');
  const svg = (inner, name = '') => `<svg class="${name}" viewBox="0 0 140 100" aria-hidden="true">${inner}</svg>`;
  const floor = i => `<div class="floor" style="--i:${i}">${svg(block(68, 27, b.support) + panes(() => b.dark))}${svg(panes(k => lights[(k + i * 2) % lights.length]), 'lit')}</div>`;
  const cap = `<div class="floor cap" style="--i:${FLOORS}">${svg(`<path d="M70 2v34" stroke="${b.paper}" stroke-width="3"/>` + block(34, 16, b.accent))}<i class="beacon"></i></div>`;
  box.style.setProperty('--pace', pace + 's');
  box.insertAdjacentHTML('beforeend', `<div class="cover"></div><div class="halo"></div>
    <div class="site"><div class="pad"></div>${'<i class="smoke"></i>'.repeat(8)}<div class="rocket"><div class="flame"></div><div class="stacked">${Array.from({ length: FLOORS }, (_, i) => floor(i)).join('')}${cap}</div></div>
    <div class="track"><i></i></div></div>`);
  const $ = s => box.querySelector(s), bar = $('.track i');

  // The page underneath can't be reached until it is shown.
  const hold = e => { if (e.type !== 'keydown' || /^(Arrow|Page|Home|End| )/.test(e.key)) e.preventDefault(); };
  for (const n of ['wheel', 'touchmove', 'keydown']) addEventListener(n, hold, { passive: false });
  for (const r of rest) r.inert = true;
  const release = () => { for (const n of ['wheel', 'touchmove', 'keydown']) removeEventListener(n, hold); for (const r of rest) r.inert = false; };

  // The cover with a round hole of radius r at (x, y).
  const hole = (x, y, r) => `polygon(evenodd, 0px 0px, ${innerWidth}px 0px, ${innerWidth}px ${innerHeight}px, 0px ${innerHeight}px, 0px 0px, ${Array.from({ length: 73 }, (_, i) => `${(x + Math.cos(i / 36 * Math.PI) * r).toFixed(1)}px ${(y + Math.sin(i / 36 * Math.PI) * r).toFixed(1)}px`).join(', ')})`;

  /* The line moves the whole time, at the pace loading took last time. What has really been done makes it hurry up or slow down,
     so it neither jumps nor stops. The browser runs it by itself, however busy the page is. */
  let usual = 7000; try { usual = Math.min(15000, Math.max(1500, +localStorage.getItem('loading') || 7000)); } catch { /* private browsing */ }
  const along = Array.from({ length: 25 }, (_, i) => .02 + .96 * (1 - Math.exp(-i / 24 * 5))); // ever slower, so it never arrives before the work is done
  const creep = bar.animate({ transform: along.map(v => `scaleX(${v.toFixed(4)})`) }, { duration: usual * 2.6, fill: 'both' });
  // The first floor sets off when the page behind has been painted for the first time; that takes a phone a moment.
  const beat = () => new Promise(requestAnimationFrame), falling = still ? Promise.resolve() : Promise.race([beat().then(beat).then(beat).then(beat), wait(900)]).then(() => { box.classList.add('lands'); return beat(); });
  let going;
  const api = {
    covered: true, touch: matchMedia('(pointer: coarse)').matches,
    // `stacked`: the tower stands. Most of a second after it is started, the 3D stops everything for a moment. `soon` is early enough
    // to lose little time, and late enough for that moment to come after the last floor has landed.
    soon: falling.then(() => wait(Math.max(0, stacked - 950))), stacked: falling.then(() => wait(stacked)),
    falling,
    // How much of the work is done, from 0 to 1.
    step(v) { creep.updatePlaybackRate(Math.min(2.5, Math.max(.45, 1 + (v - 1 + Math.exp(-creep.effect.getComputedTiming().progress * 5)) * 2))); },
    // `show` is called at the moment the page comes into view, and `during` while the lights come on: the last work before that.
    launch(show = () => {}, during = () => {}) { return going = going || run(show, during); }
  };
  let up = false; api.stacked.then(() => { up = true; });
  async function run(show, during) {
    try { localStorage.setItem('loading', Math.round(performance.now() - began)); } catch { /* private browsing */ }
    const at = new DOMMatrix(getComputedStyle(bar).transform).a; creep.cancel(); bar.animate({ transform: [`scaleX(${at})`, 'scaleX(1)'] }, { duration: 480, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'forwards' });
    const reveal = () => { api.covered = false; box.style.pointerEvents = 'none'; try { show(); } finally { release(); } };
    if (still) { reveal(); await box.animate({ opacity: [1, 0] }, { duration: 300, fill: 'forwards' }).finished; return box.remove(); }
    // Never wait long for `during`. If the tower still has floors to come it starts now, or else once the lights are on their way.
    const work = () => Promise.race([beat().then(beat).then(during).catch(() => {}), wait(document.documentElement.classList.contains('slow') ? 9000 : 2500)]), early = up ? null : work();
    await api.stacked;
    // The top lands, and every light comes on.
    box.classList.add('done'); await Promise.all([wait(420), early || work()]);
    const go = (el, frames, options) => el.animate(frames, { fill: 'forwards', ...options });
    const rocket = $('.rocket'), r = $('.pad').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    go($('.track'), { opacity: [1, 0] }, { duration: 200 });
    go($('.flame'), { transform: ['scale(.4, 0)', 'scale(1, .5)', 'scale(1.1, 1.3)', 'scale(.8, 2)'], opacity: [0, 1, 1, 1] }, { duration: 900 });
    box.querySelectorAll('.smoke').forEach((s, i) => { const side = i % 2 ? 1 : -1, k = 1 + (i >> 1); go(s, [{ transform: 'scale(.2)', opacity: 0 }, { opacity: .75, offset: .25 }, { transform: `translate(${side * k * 42}px, ${-6 - (i % 3) * 12}px) scale(${1.1 + k * .28})`, opacity: 0 }], { duration: 950, delay: 160 + k * 25, easing: 'cubic-bezier(.1,.7,.3,1)' }); });
    // Crouch, then up.
    go(rocket, [{ transform: 'none', easing: 'cubic-bezier(.3,0,.4,1)' }, { transform: 'translateY(5px) scale(1.07,.9)', offset: .3, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: `translateY(${-(y + 320)}px) scale(.94,1.1)` }], { duration: 950 });
    $('.halo').style.left = x + 'px'; $('.halo').style.top = y + 'px';
    await wait(300);
    reveal();
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); // the first pictures take longest
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20, open = { duration: 1050, easing: 'cubic-bezier(.6, 0, .2, 1)' }, halo = $('.halo');
    go($('.pad'), { opacity: [1, 0] }, { duration: 250 });
    // Its bright edge is 120px from the middle. `top` doesn't change, but keeps the ring in step with the hole.
    go(halo, { transform: ['scale(.01)', `scale(${far / 120})`], opacity: [1, 1, 0], ...(api.touch ? {} : { top: [y + 'px', y + 'px'] }) }, open);
    // Cutting the hole means painting the whole screen again every time. A phone lets the sky dissolve behind the ring of light instead.
    await go($('.cover'), api.touch ? { opacity: [1, 1, 0], offset: [0, .12, 1] } : { clipPath: [hole(x, y, 0), hole(x, y, far)] }, api.touch ? { duration: 900, easing: 'ease-in-out' } : open).finished;
    box.remove();
  }
  // Whatever goes wrong, never leave anyone looking at the loading screen.
  setTimeout(() => api.launch(), api.touch ? 30000 : 20000);
  return api;
})();
