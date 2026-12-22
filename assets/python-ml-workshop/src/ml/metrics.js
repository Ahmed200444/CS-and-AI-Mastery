import { assertVector } from './matrix.js';

function pair(yTrue, yPred, name) {
  if (!Array.isArray(yTrue) || !Array.isArray(yPred) || yTrue.length !== yPred.length || yTrue.length === 0) {
    throw new TypeError(`${name}: yTrue and yPred must be non-empty arrays of equal length`);
  }
  assertVector(yTrue, yTrue.length, 'yTrue');
  assertVector(yPred, yPred.length, 'yPred');
  return yTrue.length;
}

/** Regression metrics. */
export function mae(yTrue, yPred) {
  const n = pair(yTrue, yPred, 'mae');
  return yTrue.reduce((s, y, i) => s + Math.abs(y - yPred[i]), 0) / n;
}
export function mse(yTrue, yPred) {
  const n = pair(yTrue, yPred, 'mse');
  return yTrue.reduce((s, y, i) => s + (y - yPred[i]) ** 2, 0) / n;
}
export const rmse = (yTrue, yPred) => Math.sqrt(mse(yTrue, yPred));
/** R2 = 1 - SSE/SST. Constant yTrue: 1 if predictions are exact, else 0 (same rule as scikit-learn). */
export function r2(yTrue, yPred) {
  const n = pair(yTrue, yPred, 'r2');
  const m = yTrue.reduce((s, y) => s + y, 0) / n;
  const sse = yTrue.reduce((s, y, i) => s + (y - yPred[i]) ** 2, 0);
  const sst = yTrue.reduce((s, y) => s + (y - m) ** 2, 0);
  if (sst === 0) return sse === 0 ? 1 : 0;
  return 1 - sse / sst;
}

/** confusionMatrix(yTrue, yPred) -> {tp, fp, tn, fn}; class 1 is "positive". */
export function confusionMatrix(yTrue, yPred) {
  pair(yTrue, yPred, 'confusionMatrix');
  const cm = { tp: 0, fp: 0, tn: 0, fn: 0 };
  yTrue.forEach((t, i) => {
    if (t !== 0 && t !== 1) throw new TypeError('confusionMatrix: labels must be 0 or 1');
    if (yPred[i] !== 0 && yPred[i] !== 1) throw new TypeError('confusionMatrix: predictions must be 0 or 1');
    if (t === 1) cm[yPred[i] === 1 ? 'tp' : 'fn'] += 1;
    else cm[yPred[i] === 1 ? 'fp' : 'tn'] += 1;
  });
  return cm;
}

const total = (cm) => cm.tp + cm.fp + cm.tn + cm.fn;
const ratio = (a, b) => (b === 0 ? 0 : a / b);

/** Each of these takes a confusion matrix. Zero division returns 0; use classificationReport to see the flags. */
export const accuracy = (cm) => ratio(cm.tp + cm.tn, total(cm));
export const precision = (cm) => ratio(cm.tp, cm.tp + cm.fp);
export const recall = (cm) => ratio(cm.tp, cm.tp + cm.fn);
export function f1(cm) {
  const p = precision(cm);
  const r = recall(cm);
  return ratio(2 * p * r, p + r);
}

/** classificationReport(yTrue, yPred) -> {cm, accuracy, precision, recall, f1, flags:{precisionUndefined, recallUndefined, f1Undefined}} */
export function classificationReport(yTrue, yPred) {
  const cm = confusionMatrix(yTrue, yPred);
  const precisionUndefined = cm.tp + cm.fp === 0;
  const recallUndefined = cm.tp + cm.fn === 0;
  const p = precision(cm);
  const r = recall(cm);
  return {
    cm,
    accuracy: accuracy(cm),
    precision: p,
    recall: r,
    f1: f1(cm),
    flags: { precisionUndefined, recallUndefined, f1Undefined: p + r === 0 },
  };
}

export function regressionReport(yTrue, yPred) {
  return { mae: mae(yTrue, yPred), mse: mse(yTrue, yPred), rmse: rmse(yTrue, yPred), r2: r2(yTrue, yPred) };
}
