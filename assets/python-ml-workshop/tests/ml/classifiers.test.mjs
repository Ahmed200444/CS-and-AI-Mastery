import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sigmoid, logisticRegression, knnClassifier, majorityBaseline,
  confusionMatrix, accuracy, precision, recall, f1, classificationReport,
} from '../../src/ml/index.js';
import { near } from './helpers.mjs';

test('sigmoid: hand-computed values and stability at extremes', () => {
  assert.equal(sigmoid(0), 0.5);
  assert.ok(near(sigmoid(1), 0.7310585786300049, 1e-15));
  assert.ok(near(sigmoid(-1), 0.2689414213699951, 1e-15));
  assert.ok(near(sigmoid(2), 0.8807970779778823, 1e-15));
  assert.equal(sigmoid(1000), 1);
  assert.equal(sigmoid(-1000), 0);
  assert.ok(near(sigmoid(3) + sigmoid(-3), 1, 1e-15));
});

const X1 = [[1], [2], [3], [4], [5], [6]];
const y1 = [0, 0, 1, 0, 1, 1];

test('logisticRegression matches scikit-learn (penalty=None) on a small overlapping set', () => {
  const m = logisticRegression.fit(X1, y1);
  assert.ok(m.converged);
  assert.ok(near(m.intercept, -4.249096486163099, 1e-6));
  assert.ok(near(m.coef[0], 1.2140275677766876, 1e-6));
});

test('logisticRegression: score equations hold at the optimum (gradient ~ 0)', () => {
  const m = logisticRegression.fit(X1, y1);
  const p = m.predictProba(X1);
  const g0 = p.reduce((s, q, i) => s + (q - y1[i]), 0);
  const g1 = p.reduce((s, q, i) => s + (q - y1[i]) * X1[i][0], 0);
  assert.ok(Math.abs(g0) < 1e-8 && Math.abs(g1) < 1e-8);
});

test('logisticRegression: probabilities equal sigmoid of the linear score', () => {
  const m = logisticRegression.fit(X1, y1);
  const z = m.intercept + m.coef[0] * 4;
  assert.ok(near(m.predictProba([[4]])[0], sigmoid(z), 1e-15));
  assert.ok(near(m.decision([[4]])[0], z, 1e-15));
});

test('logisticRegression: threshold changes predictions, not probabilities', () => {
  const m = logisticRegression.fit(X1, y1);
  const loose = m.predict(X1, 0.2).reduce((a, b) => a + b, 0);
  const strict = m.predict(X1, 0.9).reduce((a, b) => a + b, 0);
  assert.ok(loose >= strict);
  assert.throws(() => m.predict(X1, 1.5), RangeError);
});

test('logisticRegression: well separated data is classified perfectly and does not blow up', () => {
  const X = [[-3], [-2], [-1.5], [1.5], [2], [3], [0.2], [-0.2]];
  const y = [0, 0, 0, 1, 1, 1, 1, 0];
  const m = logisticRegression.fit(X, y);
  assert.deepEqual(m.predict(X), y);
  assert.ok(Number.isFinite(m.coef[0]) && m.coef[0] > 0);
});

test('logisticRegression: ridge shrinks the coefficient; validation errors', () => {
  const free = logisticRegression.fit(X1, y1);
  const ridge = logisticRegression.fit(X1, y1, { l2: 5 });
  assert.ok(Math.abs(ridge.coef[0]) < Math.abs(free.coef[0]));
  assert.throws(() => logisticRegression.fit(X1, [0, 1, 2, 0, 1, 0]), /0 or 1/);
  assert.throws(() => logisticRegression.fit(X1, y1, { l2: -1 }), RangeError);
  assert.throws(() => logisticRegression.fit([[1], [NaN]], [0, 1]), TypeError);
});

test('knn: k=3 majority vote on a hand-built set, with neighbour details', () => {
  const X = [[0, 0], [0, 1], [1, 0], [5, 5], [5, 6], [6, 5]];
  const y = [0, 0, 0, 1, 1, 1];
  const m = knnClassifier.fit(X, y, { k: 3 });
  const v = m.vote([0.4, 0.4]);
  assert.deepEqual(v.neighbors.map((n) => n.index), [0, 1, 2]);
  assert.ok(near(v.neighbors[0].distance, Math.sqrt(0.32)));
  assert.equal(v.label, 0);
  assert.deepEqual(m.predict([[5.5, 5.5], [0, 0]]), [1, 0]);
  assert.deepEqual(m.predictProba([[5.5, 5.5]]), [1]);
});

test('knn: distance ties are broken by lower index', () => {
  const m = knnClassifier.fit([[1], [-1], [1], [3]], [1, 0, 1, 0], { k: 1 });
  assert.equal(m.neighbors([0])[0].index, 0); // indices 0 and 1 are both at distance 1
});

test('knn: vote ties go to class 0 (even k, one of each class)', () => {
  const m = knnClassifier.fit([[0], [2]], [1, 0], { k: 2 });
  const v = m.vote([1]);
  assert.deepEqual(v.votes, { 0: 1, 1: 1 });
  assert.equal(v.label, 0);
});

test('knn: scaling changes who the neighbours are', () => {
  const X = [[0, 0], [10, 1], [1, 9]];
  const q = [1, 1];
  assert.equal(knnClassifier.fit(X, [0, 1, 0], { k: 1 }).neighbors(q)[0].index, 0);
  const wide = [[0, 0], [100, 0.1], [1, 1]];
  assert.equal(knnClassifier.fit(wide, [0, 1, 0], { k: 1 }).neighbors([60, 0.9])[0].index, 1);
});

test('knn: validation', () => {
  assert.throws(() => knnClassifier.fit([[1], [2]], [0, 1], { k: 0 }), RangeError);
  assert.throws(() => knnClassifier.fit([[1], [2]], [0, 1], { k: 3 }), RangeError);
  assert.throws(() => knnClassifier.fit([[1], [2]], [0, 2], { k: 1 }), TypeError);
  const m = knnClassifier.fit([[1], [2]], [0, 1], { k: 1 });
  assert.throws(() => m.predict([[1, 2]]), /query must be 1/);
});

test('confusion matrix and metrics: hand-computed', () => {
  const yt = [1, 1, 1, 0, 0, 0, 0, 1];
  const yp = [1, 1, 0, 0, 0, 1, 0, 1];
  const cm = confusionMatrix(yt, yp);
  assert.deepEqual(cm, { tp: 3, fp: 1, tn: 3, fn: 1 });
  assert.equal(accuracy(cm), 6 / 8);
  assert.equal(precision(cm), 3 / 4);
  assert.equal(recall(cm), 3 / 4);
  assert.equal(f1(cm), 0.75);
});

test('metrics: zero division returns 0 and is flagged', () => {
  const none = classificationReport([0, 0, 1], [0, 0, 0]); // never predicts positive
  assert.equal(none.precision, 0);
  assert.equal(none.flags.precisionUndefined, true);
  assert.equal(none.recall, 0);
  assert.equal(none.flags.recallUndefined, false);
  assert.equal(none.f1, 0);
  assert.equal(none.flags.f1Undefined, true);
  const noPositives = classificationReport([0, 0], [1, 0]);
  assert.equal(noPositives.recall, 0);
  assert.equal(noPositives.flags.recallUndefined, true);
  assert.equal(accuracy({ tp: 0, fp: 0, tn: 0, fn: 0 }), 0);
});

test('confusionMatrix: rejects non-binary labels and length mismatch', () => {
  assert.throws(() => confusionMatrix([0, 2], [0, 1]), /0 or 1/);
  assert.throws(() => confusionMatrix([0, 1], [0, 0.5]), /0 or 1/);
  assert.throws(() => confusionMatrix([0], [0, 1]), TypeError);
});

test('majorityBaseline: majority label, ties to 0, ignores features, accuracy = majority share', () => {
  const b = majorityBaseline.fit([1, 1, 0]);
  assert.equal(b.label, 1);
  assert.deepEqual(b.predict([[9], [8], [7]]), [1, 1, 1]);
  assert.equal(majorityBaseline.fit([1, 0]).label, 0);
  const rep = classificationReport([1, 1, 0], b.predict([[0], [0], [0]]));
  assert.ok(near(rep.accuracy, 2 / 3));
  assert.throws(() => majorityBaseline.fit([]), TypeError);
});
