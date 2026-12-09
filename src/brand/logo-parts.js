// Single source of truth for the SIDEQUEST logo, rebuilt as vector from the owner-approved artwork
// (docs/brand/approved-logo-reference.png): a bold italic "S" ribbon (blue→violet) with a gold paper-plane arrow,
// wordmark SIDE (white) + QUEST (gold) in heavy italic, violet swoosh under QUEST, optional tagline.
// Pure data: used by the DOM component (src/components/logo.js) and by scripts/build-brand.mjs to write the SVG files.
export const BRAND = { navy: '#0B1030', blue: '#38A3FF', violet: '#9D5CFF', gold: '#FFC933', goldDark: '#F59E0B', white: '#FFFFFF' };

// S centre-line in a 100×100 box; drawn as a thick stroke with square (butt) ends, then skewed so the ends are cut at an angle.
const S_PATH = 'M84 16H52C34 16 22 23 22 33C22 44 34 47 50 50C66 53 78 56 78 67C78 77 66 84 48 84H16';
const SKEW = 'translate(12.4 0) skewX(-14)';
const STROKE = 22;

// Paper-plane arrow pointing up-right, centred in the S.
const rot = (x, y, deg) => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
const poly = (pts, cx, cy, s) => pts.map(([x, y]) => { const [rx, ry] = rot(x * s, y * s, 45); return `${(cx + rx).toFixed(2)},${(cy + ry).toFixed(2)}`; }).join(' ');
const A_ALL = [[0, -1], [0.74, 0.9], [0, 0.4], [-0.74, 0.9]];
const A_LEFT = [[0, -1], [0, 0.4], [-0.74, 0.9]];
const A_RIGHT = [[0, -1], [0.74, 0.9], [0, 0.4]];
const AX = 50, AY = 51, AS = 19;

export function symbolParts(variant = 'color', id = 'sq') {
  const sAttrs = { d: S_PATH, 'stroke-width': STROKE, 'stroke-linejoin': 'round', 'stroke-linecap': 'butt', fill: 'none' };
  if (variant === 'mono') {
    return {
      defs: [{ tag: 'mask', attrs: { id: `${id}-m`, maskUnits: 'userSpaceOnUse', x: -10, y: -10, width: 120, height: 120 }, children: [
        { tag: 'rect', attrs: { x: -10, y: -10, width: 120, height: 120, fill: '#fff' } },
        { tag: 'polygon', attrs: { points: poly(A_ALL, AX, AY, AS), fill: '#000', stroke: '#000', 'stroke-width': 7, 'stroke-linejoin': 'round' } }] }],
      shapes: [
        { tag: 'g', attrs: { transform: SKEW, mask: `url(#${id}-m)` }, children: [{ tag: 'path', attrs: { ...sAttrs, stroke: 'currentColor' } }] },
        { tag: 'polygon', attrs: { points: poly(A_ALL, AX, AY, AS), fill: 'currentColor' } }],
    };
  }
  return {
    defs: [{ tag: 'linearGradient', attrs: { id: `${id}-g`, x1: 8, y1: 0, x2: 96, y2: 0, gradientUnits: 'userSpaceOnUse' }, children: [
      { tag: 'stop', attrs: { offset: 0, 'stop-color': BRAND.blue } }, { tag: 'stop', attrs: { offset: 1, 'stop-color': BRAND.violet } }] }],
    shapes: [
      { tag: 'g', attrs: { transform: SKEW }, children: [{ tag: 'path', attrs: { ...sAttrs, stroke: `url(#${id}-g)` } }] },
      { tag: 'polygon', attrs: { points: poly(A_ALL, AX, AY, AS), fill: BRAND.navy, stroke: BRAND.navy, 'stroke-width': 7, 'stroke-linejoin': 'round' } },
      { tag: 'polygon', attrs: { points: poly(A_LEFT, AX, AY, AS), fill: BRAND.gold } },
      { tag: 'polygon', attrs: { points: poly(A_RIGHT, AX, AY, AS), fill: BRAND.goldDark } }],
  };
}

const attrStr = (a) => Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ');
const nodeStr = (n) => (n.children ? `<${n.tag} ${attrStr(n.attrs)}>${n.children.map(nodeStr).join('')}</${n.tag}>` : `<${n.tag} ${attrStr(n.attrs)}/>`);
const FONT = "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif";

export function symbolSvg({ variant = 'color', tile = true, size = 64 } = {}) {
  const p = symbolParts(variant, 'sq');
  const bg = tile ? `<rect width="100" height="100" rx="22" fill="${BRAND.navy}"/>` : '';
  const body = p.shapes.map(nodeStr).join('');
  // On a tile the (skewed) symbol is inset so its slanted ends never touch the edge.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="SIDEQUEST"><defs>${p.defs.map(nodeStr).join('')}</defs>${bg}${tile ? `<g transform="translate(14 14) scale(.72)">${body}</g>` : body}</svg>`;
}

// Full logo: symbol + wordmark (+ swoosh, + optional tagline). Wordmark text is live <text> (italic 800); install Plus Jakarta Sans for an exact match.
export function fullSvg({ variant = 'color', tagline = false } = {}) {
  const p = symbolParts(variant, 'sq'); const mono = variant === 'mono';
  const side = mono ? 'currentColor' : BRAND.white; const quest = mono ? 'currentColor' : BRAND.gold;
  const w = 560; const h = tagline ? 156 : 112; const sy = tagline ? 14 : 6;
  const swoosh = `<path d="M236 ${sy + 90}C320 ${sy + 77} 430 ${sy + 75} 524 ${sy + 79}" stroke="${mono ? 'currentColor' : BRAND.violet}" stroke-width="4" stroke-linecap="round" fill="none" opacity="${mono ? 1 : 0.9}"/>`;
  const tag = tagline ? `<g stroke="${mono ? 'currentColor' : BRAND.violet}" stroke-width="2" opacity=".9"><path d="M8 138H44"/><path d="M${w - 44} 138H${w - 8}"/></g><text x="${w / 2}" y="143" text-anchor="middle" font-family="${FONT}" font-size="15" font-style="italic" letter-spacing="2" fill="${mono ? 'currentColor' : BRAND.white}">Ubah Kemahiran Anda Jadi Pendapatan</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="SIDEQUEST"><defs>${p.defs.map(nodeStr).join('')}</defs>`
    + (mono ? '' : `<rect width="${w}" height="${h}" rx="22" fill="${BRAND.navy}"/>`)
    + `<g transform="translate(10 ${sy + 4}) scale(.92)">${p.shapes.map(nodeStr).join('')}</g>`
    + `<text x="112" y="${sy + 66}" font-family="${FONT}" font-size="62" font-weight="800" font-style="italic" letter-spacing="-1"><tspan fill="${side}">SIDE</tspan><tspan fill="${quest}">QUEST</tspan></text>${swoosh}${tag}</svg>`;
}
