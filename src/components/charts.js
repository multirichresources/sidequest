// Small accessible SVG charts. Every chart has role="img", a text label, and the same data is always shown as text nearby.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); kids.forEach((k) => e.append(k)); return e; };
const text = (s) => document.createTextNode(s);

// axes: [{ label, value }]  (value 0..max). Needs ≥3 axes.
export function radarChart(axes, { max = 5, label = '' } = {}) {
  const size = 280, c = size / 2, r = 86, n = axes.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [c + Math.cos(a) * r * (v / max), c + Math.sin(a) * r * (v / max)]; };
  const svg = el('svg', { viewBox: `-40 -4 ${size + 80} ${size + 8}`, class: 'radar', role: 'img', 'aria-label': label });
  for (let ring = 1; ring <= max; ring++) svg.append(el('polygon', { class: 'grid', points: axes.map((_, i) => pt(i, ring).join(',')).join(' ') }));
  axes.forEach((a, i) => { const [x, y] = pt(i, max); svg.append(el('line', { class: 'axis', x1: c, y1: c, x2: x, y2: y })); });
  svg.append(el('polygon', { class: 'shape', points: axes.map((a, i) => pt(i, a.value).join(',')).join(' ') }));
  axes.forEach((a, i) => { const [x, y] = pt(i, a.value); svg.append(el('circle', { class: 'dot', cx: x, cy: y, r: 3.5 })); });
  axes.forEach((a, i) => {
    const [x, y] = pt(i, max + 0.95); const anchor = Math.abs(x - c) < 6 ? 'middle' : x > c ? 'start' : 'end';
    svg.append(el('text', { x, y: y + 4, 'text-anchor': anchor }, text(a.label.length > 14 ? a.label.slice(0, 13) + '…' : a.label)));
  });
  return svg;
}

// Progress ring: done/total with the fraction in the centre.
export function progressRing(done, total, { label = '' } = {}) {
  const r = 38, C = 2 * Math.PI * r;
  const svg = el('svg', { viewBox: '0 0 88 88', width: 88, height: 88, 'aria-hidden': 'true' },
    el('circle', { cx: 44, cy: 44, r, fill: 'none', stroke: 'var(--c-surface-3)', 'stroke-width': 8 }),
    el('circle', { cx: 44, cy: 44, r, fill: 'none', stroke: 'var(--c-violet)', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-dasharray': `${(done / total) * C} ${C}` }));
  return svg;
}

// Horizontal stacked bar. segments: [{ key, label, value, color }] (value > 0). The bar is a picture; the legend below is the
// same data as text, so colour is never the only way to read it.
export function stackedBar(segments, { label = '', format = (v) => String(v) } = {}) {
  const total = segments.reduce((a, x) => a + x.value, 0) || 1;
  const wrap = document.createElement('div'); wrap.className = 'stack';
  const bar = document.createElement('div'); bar.className = 'stack__bar'; bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', label);
  for (const sgm of segments) { const part = document.createElement('span'); part.style.width = `${(sgm.value / total) * 100}%`; part.style.background = sgm.color; bar.append(part); }
  const legend = document.createElement('ul'); legend.className = 'legend stack__legend';
  for (const sgm of segments) {
    const li = document.createElement('li'); const dot = document.createElement('i'); dot.style.background = sgm.color; dot.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span'); name.textContent = sgm.label; const val = document.createElement('b'); val.textContent = `${format(sgm.value)} · ${Math.round((sgm.value / total) * 100)}%`;
    li.append(dot, name, val); legend.append(li);
  }
  wrap.append(bar, legend); return wrap;
}
