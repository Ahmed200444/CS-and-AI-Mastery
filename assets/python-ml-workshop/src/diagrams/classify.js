// Diagrams: sigmoid-threshold, confusion-matrix, class-vs-reg. All numbers are computed below.
import { svgRoot, group, text, rect, line, path, S, classMark, fmt2 } from './svg.js';

const sigmoid = (z) => 1 / (1 + Math.exp(-z));

// ---- sigmoid + threshold ----
const DAYS = [['A', -2], ['B', -0.5], ['C', 0.4], ['D', 1.5]];
const THRESHOLDS = [0.5, 0.3];
const SP = { x0: 36, y0: 30, w: 330, h: 190, zMax: 6 };
const zx = (z) => SP.x0 + ((z + SP.zMax) / (2 * SP.zMax)) * SP.w;
const py = (p) => SP.y0 + SP.h - p * SP.h;

/** Predicted class rows for the example days at both thresholds (exported for tests). */
export function sigmoidRows() {
  return DAYS.map(([name, z]) => {
    const p = sigmoid(z);
    return { name, z, p, at50: p >= THRESHOLDS[0] ? 1 : 0, at30: p >= THRESHOLDS[1] ? 1 : 0 };
  });
}

function sigmoidCurve() {
  const pts = Array.from({ length: 61 }, (_, i) => {
    const z = -SP.zMax + (i / 60) * 2 * SP.zMax;
    return `${i === 0 ? 'M' : 'L'}${zx(z).toFixed(1)},${py(sigmoid(z)).toFixed(1)}`;
  });
  return path(pts.join(' '), 'dg-curve');
}

function sigmoidTable(rows) {
  const x = 390;
  const cols = [0, 36, 82, 132, 214];
  const cells = (y, values, cls) => values.map((v, i) => text(x + cols[i], y, v, cls, 12));
  const head = cells(46, ['day', 'z', 'p', 't = 0.5', 't = 0.3'], 'dg-ink dg-mono dg-bold');
  const body = rows.map((r, i) => cells(70 + i * 26, [r.name, String(r.z), r.p.toFixed(2), r.at50 ? 'busy' : 'quiet', r.at30 ? 'busy' : 'quiet'], 'dg-ink dg-mono')).flat();
  const marks = rows.map((r, i) => group(classMark(r.at50, x + 186, 66 + i * 26, 5), classMark(r.at30, x + 268, 66 + i * 26, 5)));
  return group(...head, ...body, ...marks,
    text(x, 186, 'p = 1 / (1 + e^(-z)); busy when p >= t', 'dg-muted dg-mono', 11),
    text(x, 206, 'circle = quiet (0), triangle = busy (1)', 'dg-muted', 12),
    text(x, 226, 'A lower threshold flags more days as busy.', 'dg-ink dg-bold', 12));
}

/** Sigmoid curve with two thresholds and four worked example days. */
export function sigmoidThreshold() {
  const rows = sigmoidRows();
  const dots = rows.map((r) => group(S('circle', { cx: zx(r.z), cy: py(r.p), r: 4, class: 'dg-mark dg-train-dot filled' }), text(zx(r.z) + 6, py(r.p) - 6, r.name, 'dg-ink dg-bold', 12)));
  const thr = THRESHOLDS.map((t, i) => group(line(SP.x0, py(t), SP.x0 + SP.w, py(t), i === 0 ? 'dg-thresh' : 'dg-thresh dg-dash'), text(SP.x0 + 8, py(t) - 5, `t = ${t}`, 'dg-muted dg-mono', 11)));
  return svgRoot(720, 250, 'Sigmoid and decision threshold',
    `The sigmoid turns a score z into a probability p between 0 and 1. A threshold t decides the class: busy when p is at least t. Four days: ${rows.map((r) => `${r.name} has z ${r.z} and p ${r.p.toFixed(2)}`).join('; ')}. With t = 0.5 days ${rows.filter((r) => r.at50).map((r) => r.name).join(' and ')} are busy; with t = 0.3 days ${rows.filter((r) => r.at30).map((r) => r.name).join(', ')} are busy.`,
    rect(SP.x0, SP.y0, SP.w, SP.h, 'dg-plot', 2), sigmoidCurve(), ...thr, ...dots,
    text(SP.x0, 244, 'z (score) from -6 to 6', 'dg-muted', 11), text(4, SP.y0 + 8, '1', 'dg-muted', 11), text(4, SP.y0 + SP.h, '0', 'dg-muted', 11),
    sigmoidTable(rows));
}

// ---- confusion matrix ----
const CM = { tp: 40, fn: 10, fp: 5, tn: 45 };

/** Metrics for the worked confusion matrix (exported for tests). */
export function confusionStats() {
  const { tp, fn, fp, tn } = CM;
  const precision = tp / (tp + fp);
  const recall = tp / (tp + fn);
  return { ...CM, n: tp + fn + fp + tn, accuracy: (tp + tn) / (tp + fn + fp + tn), precision, recall, f1: (2 * precision * recall) / (precision + recall) };
}

function cmCell(x, y, label, count, note, good) {
  return group(rect(x, y, 150, 86, good ? 'dg-box dg-box-good' : 'dg-box dg-box-bad'),
    text(x + 75, y + 30, label, 'dg-ink dg-bold dg-mid', 14), text(x + 75, y + 56, String(count), 'dg-ink dg-bold dg-mid', 22), text(x + 75, y + 76, note, 'dg-muted dg-mid', 11));
}

/** 2x2 confusion matrix with accuracy, precision, recall and F1 worked out. */
export function confusionMatrix() {
  const st = confusionStats();
  const x = 130;
  return svgRoot(720, 300, 'Confusion matrix',
    `Of ${st.n} days: ${st.tp} true positives, ${st.fn} false negatives, ${st.fp} false positives, ${st.tn} true negatives. Accuracy ${fmt2(st.accuracy)}, precision ${fmt2(st.precision)}, recall ${fmt2(st.recall)}, F1 ${fmt2(st.f1)}.`,
    text(x + 160, 22, 'Predicted', 'dg-ink dg-bold dg-mid', 13), text(x + 80, 44, 'busy', 'dg-muted dg-mid', 12), text(x + 240, 44, 'quiet', 'dg-muted dg-mid', 12),
    text(4, 120, 'Actual busy', 'dg-ink dg-bold', 12), text(4, 218, 'Actual quiet', 'dg-ink dg-bold', 12),
    cmCell(x, 54, 'TP', st.tp, 'busy, said busy: right', true), cmCell(x + 160, 54, 'FN', st.fn, 'busy, said quiet: miss', false),
    cmCell(x, 150, 'FP', st.fp, 'quiet, said busy: false alarm', false), cmCell(x + 160, 150, 'TN', st.tn, 'quiet, said quiet: right', true),
    text(470, 70, `accuracy  = (${st.tp}+${st.tn}) / ${st.n} = ${fmt2(st.accuracy)}`, 'dg-ink dg-mono', 12),
    text(470, 98, `precision = ${st.tp} / (${st.tp}+${st.fp}) = ${fmt2(st.precision)}`, 'dg-ink dg-mono', 12),
    text(470, 126, `recall    = ${st.tp} / (${st.tp}+${st.fn}) = ${fmt2(st.recall)}`, 'dg-ink dg-mono', 12),
    text(470, 154, `F1        = ${fmt2(st.f1)}`, 'dg-ink dg-mono', 12),
    text(470, 190, 'Precision: of the days we called busy,', 'dg-muted', 12), text(470, 208, 'how many really were.', 'dg-muted', 12),
    text(470, 232, 'Recall: of the really busy days,', 'dg-muted', 12), text(470, 250, 'how many we caught.', 'dg-muted', 12));
}

// ---- classification vs regression ----
const SALES = [650, 720, 790, 810, 910, 1020];
const BUSY_AT = 800;

function salesAxis(x0, w, y) {
  const lo = 600;
  const hi = 1100;
  const sx = (v) => x0 + ((v - lo) / (hi - lo)) * w;
  return { sx, base: line(x0, y, x0 + w, y, 'dg-stroke') };
}

/** Same six days as a regression target (a number) and a classification target (a label). */
export function classVsReg() {
  const w = 300;
  const left = salesAxis(20, w, 130);
  const right = salesAxis(390, w, 130);
  const marks = SALES.map((v) => classMark(v >= BUSY_AT ? 1 : 0, left.sx(v), 130 - 14, 6));
  const nums = SALES.map((v, i) => text(right.sx(v) - 12, 130 + 18 + (i % 2) * 16, String(v), 'dg-ink dg-mono', 11));
  const dots = SALES.map((v) => S('circle', { cx: right.sx(v), cy: 116, r: 5, class: 'dg-mark dg-train-dot filled' }));
  return svgRoot(720, 230, 'Classification versus regression',
    `The same six days with sales of ${SALES.join(', ')} euros. Classification predicts a label: busy when sales are at least ${BUSY_AT}, shown as a triangle, otherwise a circle. Regression predicts the number itself.`,
    text(20, 24, 'Classification: predict a label', 'dg-ink dg-bold', 14), text(20, 46, `busy = 1 if sales_eur >= ${BUSY_AT}, else 0`, 'dg-muted dg-mono', 12),
    left.base, ...marks, line(left.sx(BUSY_AT), 70, left.sx(BUSY_AT), 150, 'dg-thresh dg-dash'), text(left.sx(BUSY_AT) - 20, 168, `${BUSY_AT}`, 'dg-muted dg-mono', 11),
    text(20, 196, 'circle = quiet (0), triangle = busy (1)', 'dg-muted', 12),
    text(390, 24, 'Regression: predict a number', 'dg-ink dg-bold', 14), text(390, 46, 'target = sales_eur (euros)', 'dg-muted dg-mono', 12),
    right.base, ...dots, ...nums, text(390, 196, 'every day gets its own number, not a side', 'dg-muted', 12));
}
