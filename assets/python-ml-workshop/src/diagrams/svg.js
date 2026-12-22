// Small SVG helpers shared by all diagrams. Colours come from CSS classes (dg-*) that use CSS variables only.
import { el } from '../core/dom.js';

let counter = 0;

/** Root <svg> with <title> and <desc> wired up through aria-labelledby. */
export function svgRoot(width, height, title, desc, ...children) {
  const id = `dg${++counter}`;
  return el('svg:svg', {
    viewBox: `0 0 ${width} ${height}`, class: 'dg', role: 'img', 'aria-labelledby': `${id}t ${id}d`, preserveAspectRatio: 'xMidYMid meet',
  }, el('svg:title', { id: `${id}t`, text: title }), el('svg:desc', { id: `${id}d`, text: desc }), ...children);
}

export const S = (tag, attrs, ...kids) => el(`svg:${tag}`, attrs, ...kids);
export const group = (...kids) => S('g', {}, ...kids);

/** Text. cls: dg-ink|dg-muted|dg-accent|dg-good|dg-bad|dg-warn plus optional dg-bold dg-mono dg-mid dg-end. */
export const text = (x, y, str, cls = 'dg-ink', size = 13) => S('text', { x, y, class: `dg-text ${cls}`, 'font-size': size }, String(str));

export const rect = (x, y, w, h, cls = 'dg-box', rx = 6) => S('rect', { x, y, width: w, height: h, rx, class: cls });
export const line = (x1, y1, x2, y2, cls = 'dg-stroke') => S('line', { x1, y1, x2, y2, class: cls });
export const path = (d, cls = 'dg-stroke') => S('path', { d, class: cls });

/** Arrow from (x1,y1) to (x2,y2) with a triangular head drawn as a polygon. */
export function arrow(x1, y1, x2, y2, cls = 'dg-stroke') {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const head = 8;
  const left = `${(x2 - head * Math.cos(ang - 0.45)).toFixed(1)},${(y2 - head * Math.sin(ang - 0.45)).toFixed(1)}`;
  const right = `${(x2 - head * Math.cos(ang + 0.45)).toFixed(1)},${(y2 - head * Math.sin(ang + 0.45)).toFixed(1)}`;
  return group(line(x1, y1, x2 - 2 * Math.cos(ang), y2 - 2 * Math.sin(ang), cls), S('polygon', { points: `${x2.toFixed(1)},${y2.toFixed(1)} ${left} ${right}`, class: 'dg-head' }));
}

/** Class 0 = circle, class 1 = triangle. filled=true for train points, false (hollow) for test points. */
export function classMark(cls, cx, cy, r = 6, filled = true) {
  const fill = filled ? 'filled' : 'hollow';
  if (cls === 0) return S('circle', { cx, cy, r, class: `dg-mark dg-c0 ${fill}` });
  const pts = `${cx},${cy - r - 1} ${cx + r + 1},${cy + r - 1} ${cx - r - 1},${cy + r - 1}`;
  return S('polygon', { points: pts, class: `dg-mark dg-c1 ${fill}` });
}

export const fmt2 = (v) => (Math.round(v * 100) / 100).toFixed(2);
