/* The floating app screens. Each project in content.js can have a `screen`; `type` picks the layout.
     schedule  rows of { time, text, note }, the first one is highlighted
     bars      a column chart: values and labels, plus an optional `meter` { text, value }
     rooms     a grid of cells from 0 (empty) to 1 (full)
     split     horizontal bars { text, amount, value }, plus an optional `trend` line
     receipt   lines of { text, amount } and a total
     links     facts as [thing, relation, thing]
     cubes     a playable launch button: speed, variation, colors                                              */
window.Screen = (function () {
  const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids.filter(k => k != null && k !== '')); return n; };
  const set = (n, vars) => { for (const k in vars) n.style.setProperty(k, vars[k]); return n; };
  const list = (cls, items, draw) => el('div', cls, ...items.map((x, i) => set(draw(x, i), { '--i': i })));

  const layouts = {
    schedule: s => [
      list('rows', s.rows, r => el('div', 'row', el('b', '', r.time), el('span', '', r.text, el('small', '', r.note || '')))),
      s.action ? el('div', 'act', s.action) : null],
    bars: s => {
      const top = Math.max(...s.values);
      return [
        list('bars', s.values, (v, i) => el('div', v === top ? 'top' : '', set(el('i'), { '--v': v / top }), el('small', '', s.labels[i] || ''))),
        s.meter ? el('div', 'meter', el('span', '', s.meter.text), el('u', '', set(el('i'), { '--v': s.meter.value }))) : null];
    },
    rooms: s => [
      list('cells', s.cells, v => el('i', v >= 1 ? 'full' : v > 0 ? 'part' : '')),
      el('div', 'key', el('span', 'full', 'Full'), el('span', 'part', 'Has space'), el('span', '', 'Empty'))],
    split: s => {
      const kids = [list('split', s.rows, r => el('div', '', el('span', '', r.text), el('b', '', r.amount), el('u', '', set(el('i'), { '--v': r.value }))))];
      if (s.trend) {
        const w = 220, h = 52, top = Math.max(...s.trend), at = s.trend.map((v, i) => [i * w / (s.trend.length - 1), h - 4 - v / top * (h - 10)]);
        const path = p => 'M' + p.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L'), n = at.length;
        const box = el('div', 'trend');
        box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path pathLength="1" d="${path(at.slice(0, n - 1))}"/><path class="next" d="${path(at.slice(n - 2))}"/></svg>`;
        box.append(el('small', '', s.trendText || '')); kids.push(box);
      }
      return kids;
    },
    receipt: s => [
      list('lines', s.lines, r => el('div', '', el('span', '', r.text), el('b', '', r.amount))),
      el('div', 'total', el('span', '', 'Total'), el('b', '', s.total))],
    links: s => [list('facts', s.facts, f => el('div', '', el('b', '', f[0]), el('small', '', f[1]), el('b', '', f[2])))]
  };

  /* A small playable version of Applause Cubes: same launch speed and variation as the Unity game. */
  let audio;
  function applaud(strength) {
    // Dozens of short noise bursts under a swell, the same idea the game uses for its backup sound.
    audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
    const rate = audio.sampleRate, long = 2.2, buf = audio.createBuffer(2, rate * long, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let c = 0; c < 46; c++) {
        let t = Math.random() * 0.25; const gap = 0.16 + Math.random() * 0.12, loud = 0.25 + Math.random() * 0.5;
        while (t < long - 0.05) {
          const at = Math.floor(t * rate), n = Math.floor(rate * 0.012), swell = Math.min(1, t * 6) * Math.pow(1 - t / long, 1.4); let low = 0;
          for (let i = 0; i < n; i++) { const v = Math.random() * 2 - 1; low += (v - low) * 0.45; d[at + i] += (v - low) * loud * swell * Math.exp(-i / n * 5) * 0.4; }
          t += gap * (0.85 + Math.random() * 0.3);
        }
      }
    }
    const src = audio.createBufferSource(), vol = audio.createGain(); src.buffer = buf; vol.gain.value = 0.22 + strength * 0.2; src.connect(vol).connect(audio.destination); src.start();
    const thud = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime; thud.frequency.setValueAtTime(150, now); thud.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    g.gain.setValueAtTime(0.5, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.25); thud.connect(g).connect(audio.destination); thud.start(); thud.stop(now + 0.26);
  }
  layouts.cubes = s => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cube = i => { const c = el('div', 'gc-cube', ...Array.from({ length: 6 }, () => el('i'))); c.style.setProperty('--c', s.colors[i]); return c; };
    const a = cube(0), b = cube(1), sparks = Array.from({ length: 16 }, (_, i) => { const x = el('i', 'gc-spark'); x.style.background = s.colors[i % 2]; return x; });
    const shout = el('strong', 'gc-shout', 'Applause!'), ring = el('div', 'gc-ring', ...sparks, a, b, shout), count = el('b', '', '0'), last = el('b', '', '0.0');
    const unit = el('span', '', ' hits');
    const stats = el('div', 'gc-stats', el('span', '', count, unit), el('span', '', last, ' m/s')), go = el('button', 'gc-go', s.action || 'Launch'); go.type = 'button';
    let hits = 0, busy = false;
    const launch = async sound => {
      if (busy) return; busy = true;
      const vary = () => s.speed * (1 - s.variation + Math.random() * 2 * s.variation), speed = vary() + vary(), w = ring.clientWidth, spin = () => 160 + Math.random() * 200;
      const path = (side, r1, r2) => [
        { transform: 'translate3d(0,0,0) rotateX(-18deg) rotateY(28deg)', easing: 'cubic-bezier(.35,.1,.7,.9)' },
        { transform: `translate3d(${side * w * 0.15}px,-34px,0) rotateX(${r1 * 0.6}deg) rotateY(${r2 * 0.6}deg)`, offset: 0.17, easing: 'linear' },
        { transform: `translate3d(${side * (w * 0.5 - 52)}px,-38px,0) rotateX(${r1}deg) rotateY(${r2}deg)`, offset: 0.34, easing: 'cubic-bezier(.1,.6,.5,1)' },
        { transform: `translate3d(${side * w * 0.16}px,-14px,0) rotateX(${r1 * 1.5}deg) rotateY(${r2 * 1.4}deg)`, offset: 0.55, easing: 'ease-in' },
        { transform: `translate3d(${side * w * 0.12}px,0,0) rotateX(${r1 * 1.6}deg) rotateY(${r2 * 1.5}deg)`, offset: 0.68, easing: 'ease-in-out' },
        { transform: 'translate3d(0,0,0) rotateX(-18deg) rotateY(28deg)' }];
      const time = still ? 0 : 1900;
      if (!still) { a.animate(path(1, spin(), spin()), time); b.animate(path(-1, -spin(), -spin()), time); await new Promise(r => setTimeout(r, time * 0.34)); }
      count.textContent = ++hits; unit.textContent = hits === 1 ? ' hit' : ' hits'; last.textContent = speed.toFixed(1);
      if (sound) try { applaud((speed - 15) / 4); } catch (e) { /* no audio: the hit still counts */ }
      if (!still) {
        sparks.forEach((x, i) => { const t = i / 16 * 6.283 + Math.random() * 0.4, r = 50 + Math.random() * 60; x.animate([{ transform: 'translate(0,0) scale(1.4)', opacity: 1 }, { transform: `translate(${Math.cos(t) * r}px,${Math.sin(t) * r * 0.7}px) scale(0)`, opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.1,.8,.4,1)' }); });
        shout.animate([{ transform: 'translateX(-50%) scale(.5)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.1)', opacity: 1, offset: 0.2 }, { transform: 'translateX(-50%) scale(1)', opacity: 1, offset: 0.75 }, { transform: 'translateX(-50%) scale(1)', opacity: 0 }], 1300);
        await new Promise(r => setTimeout(r, time * 0.66));
      }
      busy = false;
    };
    go.addEventListener('click', () => launch(true));
    // Play one silent round whenever the screen swings in.
    let seen = false;
    new MutationObserver(() => { const on = !!ring.closest('.show'); if (on && !seen && !still) setTimeout(() => launch(false), 900); seen = on; }).observe(ring.ownerDocument.body, { subtree: true, attributeFilter: ['class'] });
    return [ring, stats, go];
  };

  return s => {
    if (!s || !layouts[s.type]) return null;
    const n = el('div', 'screen is-' + s.type, el('div', 'head', el('span', '', s.title), s.big ? el('strong', '', s.big) : null), ...layouts[s.type](s));
    if (s.type !== 'cubes') n.setAttribute('aria-hidden', 'true');
    return n;
  };
})();
