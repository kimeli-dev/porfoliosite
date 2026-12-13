/* How the name arrives: it is drawn like a plan. Guide lines shoot across, a point of light traces the outline of each
   letter, the glass is poured in behind it, and the guides draw back. Leaving is something else: see js/shatter.js. */
window.Draft = class {
  constructor(h1) {
    this.h1 = h1; this.last = -1;
    this.svg = this.node('svg', { class: 'draft', 'aria-hidden': 'true' }); h1.append(this.svg);
  }
  node(tag, attrs = {}) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // Measure the lettering. Call again whenever its size changes.
  set() {
    const { h1, svg } = this, lines = [...h1.querySelectorAll('.rim > g text')], size = this.size = parseFloat(lines[0]?.style.fontSize) || 0;
    svg.replaceChildren(); this.letters = []; this.guides = []; this.marks = []; this.last = -1; if (!size) return;
    this.long = size * 4.4; // longer than the outline of any letter
    svg.setAttribute('width', h1.clientWidth); svg.setAttribute('height', h1.clientHeight); svg.style.setProperty('--w', Math.max(1.4, size / 75) + 'px');
    const all = []; let left = Infinity, right = 0;
    for (const n of lines) {
      const y = +n.getAttribute('y');
      [...n.textContent].forEach((ch, i) => { if (ch.trim()) { const a = n.getStartPositionOfChar(i).x, b = n.getEndPositionOfChar(i).x; left = Math.min(left, a); right = Math.max(right, b); all.push({ ch, x: a, y }); } });
    }
    const over = Math.min(size * .55, left - 4);
    lines.forEach((n, i) => {
      const y = +n.getAttribute('y');
      for (const [j, at] of [y, y - size * .69].entries()) {
        const g = this.node('line', { class: 'guide', x1: left - over, x2: right + over, y1: at, y2: at, pathLength: 1 }); svg.append(g); this.guides.push({ g, late: (i * 2 + j) * .12, back: j });
        for (const x of [left, right]) { const m = this.node('path', { class: 'mark', d: `M${x - 7} ${at}h14M${x} ${at - 7}v14` }); m.style.transformOrigin = `${x}px ${at}px`; svg.append(m); this.marks.push({ m, late: x === left ? .15 : .6 }); }
      }
    });
    all.forEach(({ ch, x, y }, i) => {
      const strokes = ['halo', 'ink', 'tip'].map(c => { const t = this.node('text', { class: c, x, y }); t.textContent = ch; t.style.fontSize = size + 'px'; svg.append(t); return t; });
      this.letters.push({ strokes, late: all.length > 1 ? i / (all.length - 1) : 0 });
    });
  }

  // t runs from 0, an empty sky, to 1, finished.
  draw(t) {
    if (t === this.last) return; this.last = t;
    const { h1, svg, long } = this, busy = t < 1, span = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), ease = k => k * k * (3 - 2 * k);
    h1.classList.toggle('drafting', busy); svg.style.display = busy ? '' : 'none'; if (!busy || !this.size) return;
    const pour = ease(span(.46, .9)), done = span(.8, 1);
    h1.style.setProperty('--poured', (pour * 130 - 24).toFixed(1) + '%');
    for (const { g, late, back } of this.guides) {
      const k = 1 - (1 - span(late * .25, .2 + late * .25)) ** 3, off = ease(done); // out from one side, and away at the other
      g.style.strokeDasharray = `${Math.max(0, k - off).toFixed(4)} 2`; g.style.strokeDashoffset = (back ? -(1 - k) : -off).toFixed(4);
    }
    for (const { m, late } of this.marks) { const k = span(.08 + late * .14, .2 + late * .14); m.style.opacity = k * (1 - done); m.style.transform = `rotate(${((1 - k) * -180 + done * 90).toFixed(1)}deg) scale(${(k * (1 - done * .6)).toFixed(3)})`; }
    for (const { strokes: [halo, ink, tip], late } of this.letters) {
      const k = ease(span(.1 + late * .24, .46 + late * .24)), at = k * long, cool = 1 - span(.5 + late * .28, .78 + late * .22);
      halo.style.strokeDasharray = ink.style.strokeDasharray = `${at.toFixed(1)} ${(long * 2).toFixed(1)}`; halo.style.opacity = cool * .34; ink.style.opacity = cool;
      const tail = this.size * .16; tip.style.strokeDasharray = `${Math.min(at, tail).toFixed(1)} ${(long * 2).toFixed(1)}`; tip.style.strokeDashoffset = (-Math.max(0, at - tail)).toFixed(1); tip.style.opacity = k > 0 && k < 1 ? Math.min(1, (1 - k) * 6) : 0;
    }
    return pour;
  }
};
