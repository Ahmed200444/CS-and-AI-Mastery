import test from 'node:test';
import assert from 'node:assert/strict';
import {
  linearRegression, polyFeatures, mae, mse, rmse, r2, solveLinearSystem, meanBaseline,
} from '../../src/ml/index.js';
import { near } from './helpers.mjs';

test('solveLinearSystem: pivoting handles a zero leading pivot, singular throws', () => {
  const x = solveLinearSystem([[0, 2], [1, 1]], [4, 3]);
  assert.ok(near(x[0], 1) && near(x[1], 2));
  assert.throws(() => solveLinearSystem([[1, 2], [2, 4]], [1, 2]), /singular/);
});

test('linearRegression recovers y = 3x + 2 exactly on noise-free data', () => {
  const X = [[0], [1], [2], [5], [9]];
  const y = X.map(([v]) => 3 * v + 2);
  const m = linearRegression.fit(X, y);
  assert.ok(near(m.intercept, 2, 1e-9));
  assert.ok(near(m.coef[0], 3, 1e-9));
  assert.ok(near(r2(y, m.predict(X)), 1, 1e-12));
  assert.ok(near(rmse(y, m.predict(X)), 0, 1e-9));
});

test('linearRegression recovers two-feature plane y = 1 + 2a - 3b', () => {
  const X = [[0, 0], [1, 0], [0, 1], [2, 3], [4, 1], [3, 5]];
  const y = X.map(([a, b]) => 1 + 2 * a - 3 * b);
  const m = linearRegression.fit(X, y);
  assert.ok(near(m.intercept, 1) && near(m.coef[0], 2) && near(m.coef[1], -3));
});

test('linearRegression: hand-computed noisy example', () => {
  // x=1,2,3,4 y=2,4,5,9: slope=(Sxy/Sxx)=(13)/(5)=2.6? Sxy=sum((x-2.5)(y-5))=(-1.5*-3)+(-.5*-1)+(.5*0)+(1.5*4)=11, Sxx=5 -> 2.2
  const m = linearRegression.fit([[1], [2], [3], [4]], [2, 4, 5, 9]);
  assert.ok(near(m.coef[0], 2.2));
  assert.ok(near(m.intercept, 5 - 2.2 * 2.5));
});

test('linearRegression: polynomial features recover a quadratic exactly', () => {
  const x = [-2, -1, 0, 1, 2, 3];
  const y = x.map((v) => 1 + 2 * v - 0.5 * v * v);
  const m = linearRegression.fit(polyFeatures(x, 2), y);
  assert.ok(near(m.intercept, 1, 1e-8) && near(m.coef[0], 2, 1e-8) && near(m.coef[1], -0.5, 1e-8));
});

test('linearRegression: errors are clear', () => {
  assert.throws(() => linearRegression.fit([[1], [1], [1]], [1, 2, 3]), /singular/);
  assert.throws(() => linearRegression.fit([[1, 2]], [1]), /at least 3 rows/);
  assert.throws(() => linearRegression.fit([[1], [2]], [1]), TypeError);
  assert.throws(() => linearRegression.fit([[1], [NaN], [3]], [1, 2, 3]), /not a finite/);
  const m = linearRegression.fit([[1], [2]], [1, 2]);
  assert.throws(() => m.predict([[1, 2]]), /expected 1 columns/);
});

test('polyFeatures shape and validation', () => {
  assert.deepEqual(polyFeatures([2, 3], 3), [[2, 4, 8], [3, 9, 27]]);
  assert.throws(() => polyFeatures([1], 0), RangeError);
  assert.throws(() => polyFeatures([NaN], 1), TypeError);
});

test('regression metrics: hand-computed values', () => {
  const y = [3, 5, 7];
  const p = [2, 5, 10];
  assert.ok(near(mae(y, p), (1 + 0 + 3) / 3));
  assert.ok(near(mse(y, p), (1 + 0 + 9) / 3));
  assert.ok(near(rmse(y, p), Math.sqrt(10 / 3)));
  // SST = (3-5)^2+(0)^2+(7-5)^2 = 8 ; SSE = 10 ; R2 = 1 - 10/8
  assert.ok(near(r2(y, p), -0.25));
});

test('r2: perfect = 1, mean predictor = 0, constant y rule, length mismatch throws', () => {
  assert.equal(r2([1, 2, 3], [1, 2, 3]), 1);
  assert.ok(near(r2([1, 2, 3], [2, 2, 2]), 0));
  assert.equal(r2([4, 4], [4, 4]), 1);
  assert.equal(r2([4, 4], [4, 5]), 0);
  assert.throws(() => mae([1, 2], [1]), TypeError);
  assert.throws(() => mse([], []), TypeError);
});

test('meanBaseline predicts the training mean (R2 on train is 0)', () => {
  const y = [2, 4, 9];
  const b = meanBaseline.fit(y);
  assert.equal(b.mean, 5);
  assert.ok(near(r2(y, b.predict([[0], [0], [0]])), 0));
});
