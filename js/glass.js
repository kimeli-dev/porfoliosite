/* Frosted glass lettering. The text becomes a window: whatever is behind it shows through, blurred,
   with a bright rim around each letter. */
window.Glass = class {
  static made = 0;
  constructor(box) {
    const id = 'glass-' + Glass.made++;
    this.pane = document.createElement('div'); this.pane.className = 'pane'; this.pane.style.clipPath = `url(#${id})`;
    const svg = this.svg = this.node('svg', { class: 'rim', 'aria-hidden': 'true' }), defs = this.node('defs');
    const fade = this.node('linearGradient', { id: id + '-rim', x1: 0, y1: 0, x2: 0.35, y2: 1 });
    [[0, 0.95], [0.4, 0.25], [0.7, 0.12], [1, 0.7]].forEach(([at, o]) => fade.append(this.node('stop', { offset: at, 'stop-color': '#fff', 'stop-opacity': o })));
    this.clip = this.node('clipPath', { id, clipPathUnits: 'userSpaceOnUse' });
    this.edge = this.node('g', { fill: 'none', stroke: `url(#${id}-rim)` });
    this.shade = this.node('g');
    const back = this.node('svg', { class: 'shade', 'aria-hidden': 'true' }); back.append(this.shade); this.back = back;
    defs.append(fade, this.clip); svg.append(defs, this.edge); box.append(back, this.pane, svg); this.box = box;
  }
  node(tag, attrs = {}) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  // Set the lines as large as `width` and `tallest` allow. Returns the letter size used.
  set(lines, width, tallest, align = 'middle') {
    const make = () => lines.map(t => { const n = this.node('text', { 'text-anchor': align }); n.textContent = t; return n; });
    this.clip.replaceChildren(...make()); this.edge.replaceChildren(...make()); this.shade.replaceChildren(...make());
    this.edge.style.fontSize = '100px';
    const widest = Math.max(...[...this.edge.children].map(n => n.getComputedTextLength()));
    const size = Math.min(100 * width / widest, tallest), full = this.box.clientWidth, height = size * (0.96 + 0.8 * (lines.length - 1));
    const x = align === 'middle' ? full / 2 : 0;
    for (const group of [this.clip, this.edge, this.shade]) {
      group.style.fontSize = size + 'px';
      [...group.children].forEach((n, i) => { n.style.fontSize = size + 'px'; n.setAttribute('x', x); n.setAttribute('y', size * (0.74 + i * 0.8)); });
    }
    this.edge.setAttribute('stroke-width', Math.max(1.3, size / 70));
    for (const s of [this.svg, this.back]) { s.setAttribute('width', full); s.setAttribute('height', height); }
    this.box.style.height = height + 'px';
    return size;
  }
};
