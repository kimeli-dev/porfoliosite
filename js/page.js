/* Builds the page text from content.js, before the 3D library loads. */
(function () {
  const C = window.PORTFOLIO, $ = (s, el = document) => el.querySelector(s);
  // A phone held upright, or a narrow pane. The same test as in the stylesheets.
  const tall = matchMedia('(max-width: 820px) and (max-aspect-ratio: 1/1)'); window.upright = () => tall.matches;
  const root = document.documentElement, asked = THEMES[new URLSearchParams(location.search).get('theme')];
  const first = asked || THEMES[C.theme] || THEMES.indigo, day = THEMES[C.lightTheme] || THEMES.daylight;
  // The corner button swaps between a dark and a light theme. The choice is remembered.
  const pair = first.dark ? { dark: first, light: day } : { dark: THEMES[C.theme]?.dark ? THEMES[C.theme] : THEMES.indigo, light: first };
  const remembered = () => { try { return localStorage.getItem('mode'); } catch { return null; } };
  window.useTheme = (theme, remember) => {
    window.THEME = theme;
    for (const k of ['field', 'ink', 'paper', 'accent', 'support', 'hot']) root.style.setProperty('--' + k, theme[k]);
    const extra = { night: theme.night || theme.ink, shade: theme.shade || theme.ink, finale: theme.finale || theme.accent, letters: theme.letters || theme.ink, spark: theme.spark || theme.accent, sun: theme.sun || '#fff', cloud: theme.cloud || '#fff', warm: theme.warm || theme.hot, horizon: theme.horizon || theme.field, 'on-finale': theme.onFinale || '#fff' };
    for (const k in extra) root.style.setProperty('--' + k, extra[k]);
    root.classList.toggle('dark', !!theme.dark); $('.mode').classList.toggle('dusk', !!theme.dark);
    $('meta[name=theme-color]').content = theme.field;
    $('.mode').setAttribute('aria-label', theme.dark ? 'Switch to light mode' : 'Switch to dark mode'); $('.mode').title = $('.mode').getAttribute('aria-label');
    if (remember) try { localStorage.setItem('mode', theme.dark ? 'dark' : 'light'); } catch { /* private browsing */ }
  };
  window.otherTheme = () => THEME.dark ? pair.light : pair.dark;
  useTheme(asked || pair[remembered()] || first);

  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k in n ? n[k] = v : n.setAttribute(k, v);
    n.append(...kids.filter(k => k != null)); return n;
  };
  const slugs = {};
  C.projects.forEach(p => {
    let s = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
    slugs[s] = (slugs[s] || 0) + 1; if (slugs[s] > 1) s += '-' + slugs[s];
    p.id = 'p-' + s;
  });
  const link = l => el('a', { href: l.url, ...(/^https?:/.test(l.url) ? { target: '_blank', rel: 'noopener' } : {}) }, l.label);

  // Split text into letters that can light up one at a time. Screen readers get the plain sentence.
  const letters = (node, text) => {
    const hidden = el('span', { ariaHidden: 'true' });
    text.split(' ').forEach((w, i) => { if (i) hidden.append(' '); hidden.append(el('span', { className: 'word' }, ...[...w].map(c => el('i', {}, c)))); });
    node.append(el('span', { className: 'sr' }, text), hidden);
  };

  document.title = C.name;
  const words = C.name.trim().split(/\s+/);
  $('.brand').textContent = C.name;
  $('h1').append(el('span', { className: 'sr' }, C.name));
  const sky = new Glass($('h1'));
  $('.intro').textContent = C.intro;
  C.story.slice(0, 3).forEach(t => { const p = el('p'); letters(p, t); $('.stage .story').append(p); });
  (C.plotStory || []).slice(0, 3).forEach(t => { const p = el('p'); letters(p, t); $('.plot .story').append(p); });
  letters($('.statement p'), C.statement);

  $('.projects > h2').textContent = C.projectsTitle;
  $('.float').append(...C.projects.map(p => Screen(p.screen) || el('div', { className: 'screen none' })));
  $('.steps').append(...C.projects.map(() => el('i'))); // how far along the projects, on a phone
  C.projects.forEach((p, i) => {
    $('.labels').append(el('button', { type: 'button', tabIndex: -1 }, p.name));
    // Links go to the marker, because the articles themselves lie on top of one another (see `swift` in css/style.css).
    const stop = el('span', { className: 'stop', id: p.id }), summary = el('p', { className: 'summary' }); stop.style.setProperty('--i', i); letters(summary, p.summary);
    summary.querySelectorAll('i').forEach((c, j) => c.style.setProperty('--c', j));
    $('.list').append(stop, el('article', {},
      el('h3', {}, p.name),
      el('p', { className: 'kind' }, [p.kind, p.role].filter(Boolean).join(', ')),
      summary,
      p.image ? el('img', { src: p.image, alt: 'Screenshot of ' + p.name, loading: 'lazy' }) : null,
      p.details?.length ? el('ul', { className: 'details' }, ...p.details.map(d => el('li', {}, d))) : null,
      p.stack?.length ? el('ul', { className: 'tools', ariaLabel: 'Built with' }, ...p.stack.map(t => el('li', {}, t))) : null,
      p.links?.length ? el('div', { className: 'go' }, ...p.links.map(link)) : null));
  });

  $('.list').style.setProperty('--count', C.projects.length);

  // The stack list is worked out from the projects, most used first.
  $('.stack h2').textContent = C.stackTitle;
  const tools = new Map();
  C.projects.forEach(p => (p.stack || []).forEach(t => tools.set(t, [...(tools.get(t) || []), p])));
  const ranked = [...tools].sort((a, b) => b[1].length - a[1].length), pile = $('.pile');
  const turn = el('div', { className: 'turn' }), both = []; pile.append(turn);
  ranked.forEach(([t, ps], i) => {
    // Each tool is a plate with its logo, and the projects that use it as buttons.
    const known = window.LOGOS?.[t.toLowerCase()], colour = known?.[0] || `hsl(${[...t].reduce((n, c) => n * 31 + c.charCodeAt(0) >>> 0, 7) % 360} 62% 48%)`, logo = el('span', { className: 'logo', ariaHidden: 'true' });
    if (known) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('d', known[1]); s.append(p); logo.append(s); }
    else logo.textContent = t.replace(/[^A-Za-z0-9]/g, '').slice(0, 2);
    const row = el('li', { className: ps.length > 1 ? 'wide' : '' }, logo, el('strong', {}, t), el('div', { className: 'used' }, ...ps.map(p => el('a', { href: '#' + p.id }, p.name))));
    row.style.setProperty('--i', i); row.style.setProperty('--c', colour);
    row.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = row.getBoundingClientRect(); row.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); row.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px'); });
    // The same tool as a slab in the turning stack, with its name on all four sides: the more projects use it, the wider the slab.
    const slab = el('div', { className: 'slab' }, ...['lid', 'face', 'face back', 'flank', 'flank far'].map(c => el('i', { className: c }, c === 'lid' ? '' : t)));
    slab.style.setProperty('--i', i); slab.style.setProperty('--size', .74 + .26 * ps.length / ranked[0][1].length); slab.style.setProperty('--c', colour);
    const light = on => { slab.classList.toggle('lit', on); row.classList.toggle('lit', on); };
    for (const n of [row, slab]) { n.addEventListener('pointerenter', () => { TOOLS.held = true; both.forEach(f => f(false)); light(true); }); n.addEventListener('pointerleave', () => { TOOLS.held = false; light(false); }); }
    row.addEventListener('focusin', () => { TOOLS.held = true; both.forEach(f => f(false)); light(true); }); row.addEventListener('focusout', () => { TOOLS.held = false; light(false); });
    both.push(light); $('.stack ul').append(row); turn.append(slab);
  });
  // Phones show two small plates to a row; an odd one at the end gets a row of its own.
  if (ranked.filter(([, ps]) => ps.length < 2).length % 2) $('.stack ul').lastElementChild.classList.add('lone');
  // On phones the name in the corner leaves as soon as you scroll. A line along the edge shows how far you are, and stands out while you move (css/style.css).
  const line = $('.progress'); let length = 1, still; new ResizeObserver(() => { length = Math.max(1, document.documentElement.scrollHeight - innerHeight); scrolled(); }).observe(document.body);
  const alone = CSS.supports('animation-timeline: scroll()'); // the browser moves it by itself
  const scrolled = () => {
    document.documentElement.classList.toggle('scrolled', scrollY > 12);
    if (alone) return; const k = 100 * Math.max(0, Math.min(1, scrollY / length)); line.style.setProperty('--k', k.toFixed(2));
  };
  addEventListener('scroll', () => {
    scrolled(); root.classList.add('scrolling');
    clearTimeout(still); still = setTimeout(() => root.classList.remove('scrolling'), 900);
  }, { passive: true }); scrolled();
  window.TOOLS = { light: both, held: false }; // js/main.js lights them in turn
  pile.style.setProperty('--n', ranked.length);

  $('.contact h2').textContent = C.contactTitle;
  $('.contact p').textContent = C.contactText;
  const ICONS = {
    whatsapp: [/wa\.me|whatsapp\.com/, 'M17.472 14.382c-.297-.149-1.758-.867-2.030-.967-.273-.099-.471-.148-.670.150-.197.297-.767.966-.940 1.164-.173.199-.347.223-.644.075-.297-.150-1.255-.463-2.390-1.475-.883-.788-1.480-1.761-1.653-2.059-.173-.297-.018-.458.130-.606.134-.133.298-.347.446-.520.149-.174.198-.298.298-.497.099-.198.050-.371-.025-.520-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.500-.669-.510-.173-.008-.371-.010-.570-.010-.198 0-.520.074-.792.372-.272.297-1.040 1.016-1.040 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.200 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.360.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.570-.347m-5.421 7.403h-.004a9.870 9.870 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.860 9.860 0 0 1-1.510-5.260c.001-5.450 4.436-9.884 9.888-9.884 2.640 0 5.122 1.030 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.450-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.050 0C5.495 0 .160 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 0 0-3.480-8.413z'],
    linkedin: [/linkedin\.com/, 'M5.340 7.430a2.060 2.060 0 1 1 0-4.130 2.060 2.060 0 0 1 0 4.130zM3.560 20.450h3.560V9H3.560zM9.350 9v11.450h3.560v-5.600c0-1.500.270-2.900 2.100-2.900 1.800 0 1.850 1.700 1.850 3v5.500h3.560v-6.300c0-3.100-.660-5.450-4.270-5.450-1.730 0-2.900.950-3.370 1.850h-.050V9z'],
    github: [/github\.com/, 'M12 .297c-6.630 0-12 5.373-12 12 0 5.303 3.438 9.800 8.205 11.385.600.113.820-.258.820-.577 0-.285-.010-1.040-.015-2.040-3.338.724-4.042-1.610-4.042-1.610C4.422 18.070 3.633 17.700 3.633 17.700c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.070 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.760-1.605-2.665-.300-5.466-1.332-5.466-5.930 0-1.310.465-2.380 1.235-3.220-.135-.303-.540-1.523.105-3.176 0 0 1.005-.322 3.300 1.230.960-.267 1.980-.399 3-.405 1.020.006 2.040.138 3 .405 2.280-1.552 3.285-1.230 3.285-1.230.645 1.653.240 2.873.120 3.176.765.840 1.230 1.910 1.230 3.220 0 4.610-2.805 5.625-5.475 5.920.420.360.810 1.096.810 2.220 0 1.606-.015 2.896-.015 3.286 0 .315.210.690.825.570C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'],
    email: [/^mailto:/, 'M2 4h20v2.200l-10 6.300L2 6.200zM2 8.600l10 6.300 10-6.300V20H2z'],
    web: [/./, 'M14 3h7v7h-2.700V7.600l-8.400 8.400L8 14.100l8.400-8.400H14zM5 5h6v2.700H5.700v10.600h10.600V13H19v8H3V5z']
  };
  const icon = path => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('d', path); s.append(p); return s; };
  // Each way to get in touch is a solid block with its logo, which turns over when you point at it.
  const cube = (kind, label) => [
    el('span', { className: 'cube', ariaHidden: 'true' }, ...['front', 'top', 'under', 'side'].map(f => el('i', { className: f }, f === 'front' || f === 'under' ? icon(ICONS[kind][1]) : null))),
    el('span', { className: 'who' }, label)];
  const ways = C.links.filter(l => l.url).map(l => {
    const kind = Object.keys(ICONS).find(k => ICONS[k][0].test(l.url)), a = link(l);
    a.className = kind; a.replaceChildren(...cube(kind, l.label)); return { el: a, path: ICONS[kind][1] };
  });
  // The envelope opens the form in js/message.js.
  if (C.message) ways.push({ el: el('button', { type: 'button', className: 'message', ariaHasPopup: 'dialog' }, ...cube('email', C.message.label)), path: ICONS.email[1] });
  $('.ways').append(...ways.map(w => el('li', {}, w.el)));
  window.WAYS = ways; // js/contacts.js makes them part of the closing scene

  // Size the name so it runs from edge to edge, however long it is.
  const fit = window.fitNames = () => {
    const narrow = upright();
    sky.set(narrow && C.name.length > 12 ? words : [C.name], document.documentElement.clientWidth * (narrow ? .84 : .6), innerHeight * (narrow ? .16 : .23));
  };
  fit();
  document.fonts?.ready.then(() => { fit(); dispatchEvent(new Event('resize')); });
})();
