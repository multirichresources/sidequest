// Small inline SVG icon set (24×24, 2px stroke). Always decorative (aria-hidden); the label is real text beside it.
const NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  home: [['path', 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10']],
  skills: [['path', 'M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.5 6 20.9l1.3-6.7-5-4.7 6.8-.8z']],
  ideas: [['path', 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z']],
  offer: [['path', 'M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z'], ['circle', 7.5, 7.5, 1]],
  pricing: [['rect', 5, 3, 14, 18, 2], ['path', 'M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01']],
  portfolio: [['rect', 3, 7, 18, 13, 2], ['path', 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18']],
  finder: [['path', 'M22 2L11 13M22 2l-7 20-4-9-9-4z']],
  tracker: [['path', 'M9 6h12M9 12h12M9 18h12M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2']],
  data: [['ellipse', 12, 5, 9, 3], ['path', 'M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3']],
  check: [['path', 'M20 6L9 17l-5-5']],
  chevronRight: [['path', 'M9 6l6 6-6 6']],
  chevronDown: [['path', 'M6 9l6 6 6-6']],
  alert: [['path', 'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z']],
  info: [['circle', 12, 12, 10], ['path', 'M12 16v-4M12 8h.01']],
  plus: [['path', 'M12 5v14M5 12h14']],
  calendar: [['rect', 3, 4, 18, 18, 2], ['path', 'M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4']],
};

export function icon(name, size = 20) {
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false', class: 'icon' })) svg.setAttribute(k, v);
  for (const [type, ...a] of ICONS[name] ?? []) {
    const el = document.createElementNS(NS, type);
    const attrs = { path: ['d'], circle: ['cx', 'cy', 'r'], rect: ['x', 'y', 'width', 'height', 'rx'], ellipse: ['cx', 'cy', 'rx', 'ry'] }[type];
    attrs.forEach((k, i) => el.setAttribute(k, a[i]));
    svg.append(el);
  }
  return svg;
}
export const hasIcon = (name) => name in ICONS;
