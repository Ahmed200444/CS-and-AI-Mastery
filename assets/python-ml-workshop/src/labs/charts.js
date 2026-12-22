// Chart helpers (inline vector graphics). Static structure + attributes only; every chart gets <title> and <desc>.
import { el } from '../core/dom.js';
import { niceTicks } from './pure.js';
import { uid } from './kit.js';

const MARGIN = { t: 14, r: 16, b: 46, l: 56 };

function axisLayer(g, o, sx, sy) {
  const { margin: m, width, height, xDomain, yDomain } = o;
  for (const v of niceTicks(xDomain[0], xDomain[1], o.xTicks)) {
    g.append(el('svg:line', { class: 'lab-grid', x1: sx(v), x2: sx(v), y1: m.t, y2: height - m.b }));
    g.append(el('svg:text', { class: 'lab-tick', x: sx(v), y: height - m.b + 16, 'text-anchor': 'middle', text: o.xFormat(v) }));
  }
  for (const v of niceTicks(yDomain[0], yDomain[1], o.yTicks)) {
    g.append(el('svg:line', { class: 'lab-grid', x1: m.l, x2: width - m.r, y1: sy(v), y2: sy(v) }));
    g.append(el('svg:text', { class: 'lab-tick', x: m.l - 6, y: sy(v) + 4, 'text-anchor': 'end', text: o.yFormat(v) }));
  }
  g.append(el('svg:line', { class: 'lab-axis', x1: m.l, x2: width - m.r, y1: height - m.b, y2: height - m.b }));
  g.append(el('svg:line', { class: 'lab-axis', x1: m.l, x2: m.l, y1: m.t, y2: height - m.b }));
  g.append(el('svg:text', { class: 'lab-axis-label', x: (m.l + width - m.r) / 2, y: height - 6, 'text-anchor': 'middle', text: o.xLabel }));
  g.append(el('svg:text', { class: 'lab-axis-label', x: 14, y: (m.t + height - m.b) / 2, 'text-anchor': 'middle', transform: `rotate(-90 14 ${(m.t + height - m.b) / 2})`, text: o.yLabel }));
}

/**
 * chart({ width, height, xDomain, yDomain, xLabel, yLabel, title, desc, xFormat, yFormat })
 * -> { svg, sx, sy, add(node), addTop(node), inner:{x0,x1,y0,y1} }
 */
export function chart(opts) {
  const o = { width: 560, height: 340, margin: MARGIN, xTicks: 6, yTicks: 6, xFormat: String, yFormat: String, ...opts };
  const { width, height, margin: m } = o;
  const sx = (v) => m.l + ((v - o.xDomain[0]) / (o.xDomain[1] - o.xDomain[0])) * (width - m.l - m.r);
  const sy = (v) => height - m.b - ((v - o.yDomain[0]) / (o.yDomain[1] - o.yDomain[0])) * (height - m.t - m.b);
  const tid = uid('svgt');
  const did = uid('svgd');
  const grid = el('svg:g', {});
  const clipId = uid('clip');
  const clip = el('svg:clipPath', { id: clipId }, el('svg:rect', { x: m.l, y: m.t, width: width - m.l - m.r, height: height - m.t - m.b }));
  const data = el('svg:g', { 'clip-path': `url(#${clipId})` });
  const top = el('svg:g', { 'clip-path': `url(#${clipId})` });
  axisLayer(grid, o, sx, sy);
  const svg = el('svg:svg', { viewBox: `0 0 ${width} ${height}`, class: 'lab-svg', role: 'img', 'aria-labelledby': `${tid} ${did}`, focusable: 'false' },
    el('svg:title', { id: tid, text: o.title }), el('svg:desc', { id: did, text: o.desc }), clip, grid, data, top);
  return {
    node: svg, sx, sy, width, height,
    add: (n) => data.append(n),
    addTop: (n) => top.append(n),
    inner: { x0: m.l, x1: width - m.r, y0: m.t, y1: height - m.b },
  };
}

/** Marker: class 0 = circle, class 1 = triangle; filled = training data, hollow = test data. */
export function marker({ cx, cy, cls, filled = true, size = 4.5, label }) {
  const common = { class: `lab-m lab-c${cls} ${filled ? 'lab-fill' : 'lab-hollow'}` };
  const node = cls === 1
    ? el('svg:path', { ...common, d: `M ${cx} ${cy - size * 1.2} L ${cx + size * 1.1} ${cy + size * 0.85} L ${cx - size * 1.1} ${cy + size * 0.85} Z` })
    : el('svg:circle', { ...common, cx, cy, r: size });
  if (label) node.append(el('svg:title', { text: label }));
  return node;
}

export const segment = (x1, y1, x2, y2, cls) => el('svg:line', { class: cls, x1, y1, x2, y2 });
export const textAt = (x, y, text, cls = 'lab-note-text', anchor = 'start') => el('svg:text', { class: cls, x, y, 'text-anchor': anchor, text });
export const rectEl = (x, y, w, h, cls) => el('svg:rect', { class: cls, x, y, width: Math.max(0, w), height: Math.max(0, h) });

export function polyline(points, cls) {
  return el('svg:polyline', { class: cls, points: points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' '), fill: 'none' });
}

/** Legend as an HTML list (not colour-only: each item carries a shape + words). */
export function legend(items) {
  return el('ul', { class: 'lab-legend' }, items.map((it) => {
    const icon = el('svg:svg', { viewBox: '0 0 16 16', class: 'lab-legend-icon', 'aria-hidden': 'true', focusable: 'false' },
      it.line ? el('svg:line', { x1: 1, x2: 15, y1: 8, y2: 8, class: it.cls }) : marker({ cx: 8, cy: 8, cls: it.cls, filled: it.filled !== false, size: 4 }));
    return el('li', {}, icon, el('span', { text: it.label }));
  }));
}

/** Convert a pointer event to chart coordinates (viewBox units). */
export function eventToPoint(node, evt) {
  const r = node.getBoundingClientRect();
  const vb = node.viewBox.baseVal;
  return { x: ((evt.clientX - r.left) / r.width) * vb.width, y: ((evt.clientY - r.top) / r.height) * vb.height };
}
