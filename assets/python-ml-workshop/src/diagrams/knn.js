// Diagram: knn-vote. Distances and the vote are computed from the points below.
import { svgRoot, group, text, rect, line, S, classMark } from './svg.js';

const QUERY = { x: 5, y: 5 };
const K = 5;
const POINTS = [
  { x: 5.6, y: 5.3, c: 0 }, { x: 4.2, y: 4.0, c: 1 }, { x: 3.8, y: 5.6, c: 1 }, { x: 6.0, y: 6.2, c: 1 }, { x: 5.3, y: 3.4, c: 0 },
  { x: 6.8, y: 4.4, c: 0 }, { x: 1.5, y: 2.5, c: 0 }, { x: 2.5, y: 7.5, c: 0 }, { x: 8.5, y: 2.0, c: 0 }, { x: 8.8, y: 6.5, c: 1 },
  { x: 1.8, y: 5.0, c: 1 }, { x: 7.5, y: 8.5, c: 1 },
];

/** Neighbours sorted by Euclidean distance (ties: lower index first) plus the votes (exported for tests). */
export function knnResult() {
  const ranked = POINTS.map((p, i) => ({ ...p, i, d: Math.hypot(p.x - QUERY.x, p.y - QUERY.y) }))
    .sort((a, b) => a.d - b.d || a.i - b.i);
  const top = ranked.slice(0, K);
  const ones = top.filter((p) => p.c === 1).length;
  return { ranked, top, ones, zeros: K - ones, predK: ones > K - ones ? 1 : 0, pred1: ranked[0].c };
}

const P = { x0: 14, y0: 14, size: 290, max: 10 };
const px = (x) => P.x0 + (x / P.max) * P.size;
const py = (y) => P.y0 + P.size - (y / P.max) * P.size;
const name = (c) => (c === 1 ? 'triangle (busy)' : 'circle (quiet)');

function plot(res) {
  const lines = res.top.map((p) => line(px(QUERY.x), py(QUERY.y), px(p.x), py(p.y), 'dg-resid'));
  const rings = res.top.map((p) => S('circle', { cx: px(p.x), cy: py(p.y), r: 12, class: 'dg-ring' }));
  const marks = POINTS.map((p) => classMark(p.c, px(p.x), py(p.y), 6));
  const query = S('polygon', { points: `${px(QUERY.x)},${py(QUERY.y) - 9} ${px(QUERY.x) + 9},${py(QUERY.y)} ${px(QUERY.x)},${py(QUERY.y) + 9} ${px(QUERY.x) - 9},${py(QUERY.y)}`, class: 'dg-query' });
  return group(rect(P.x0, P.y0, P.size, P.size, 'dg-plot', 2), ...lines, ...rings, ...marks, query,
    text(px(QUERY.x) - 16, py(QUERY.y) + 5, 'new day', 'dg-ink dg-bold dg-end', 12));
}

function ranking(res) {
  const x = 340;
  const rows = res.top.map((p, i) => text(x, 62 + i * 24, `${i + 1}. distance ${p.d.toFixed(2)}  ${p.c === 1 ? 'triangle' : 'circle'}`, 'dg-ink dg-mono', 12));
  const marks = res.top.map((p, i) => classMark(p.c, x + 214, 58 + i * 24, 5));
  return group(text(x, 34, `The ${K} nearest days (ringed)`, 'dg-ink dg-bold', 14), ...rows, ...marks,
    text(x, 200, `Vote with k=${K}: ${res.ones} triangle, ${res.zeros} circle`, 'dg-accent dg-bold', 13),
    text(x, 222, `Prediction: ${name(res.predK)}`, 'dg-accent dg-bold', 13),
    text(x, 252, `With k=1 only the nearest counts: ${name(res.pred1)}`, 'dg-ink', 12),
    text(x, 274, 'Distance is straight-line, so scale the features first.', 'dg-muted', 12));
}

/** One new point, its k nearest neighbours, distances and the majority vote. */
export function knnVote() {
  const res = knnResult();
  return svgRoot(720, 320, 'k-nearest neighbours vote',
    `A new day (diamond) among ${POINTS.length} labelled days. Its ${K} nearest neighbours are ringed, with distances ${res.top.map((p) => p.d.toFixed(2)).join(', ')}. The vote is ${res.ones} triangles to ${res.zeros} circles, so the prediction is ${name(res.predK)}. With k=1 the prediction would be ${name(res.pred1)}.`,
    plot(res), ranking(res));
}
