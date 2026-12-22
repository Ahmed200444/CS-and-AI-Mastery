import test from 'node:test';
import assert from 'node:assert/strict';
import { standardScaler, medianImputer } from '../../src/ml/index.js';
import { near } from './helpers.mjs';

test('standardScaler: hand-computed mean/std (population, ddof=0)', () => {
  const s = standardScaler.fit([[1], [2], [3], [4]]);
  assert.equal(s.mean[0], 2.5);
  assert.ok(near(s.std[0], Math.sqrt(1.25)));
  const z = s.transform([[1], [4]]);
  assert.ok(near(z[0][0], -1.5 / Math.sqrt(1.25)));
  assert.ok(near(z[1][0], 1.5 / Math.sqrt(1.25)));
});

test('standardScaler: train statistics are applied to test (no refit)', () => {
  const s = standardScaler.fit([[0, 10], [2, 30]]); // mean [1,20], std [1,10]
  assert.deepEqual([...s.mean], [1, 20]);
  assert.deepEqual([...s.std], [1, 10]);
  assert.deepEqual(s.transform([[3, 50]]), [[2, 3]]);
});

test('standardScaler: zero-variance column gets std 1 (no NaN)', () => {
  const s = standardScaler.fit([[5, 1], [5, 3]]);
  assert.equal(s.std[0], 1);
  assert.deepEqual(s.transform([[5, 2], [7, 2]])[1], [2, 0]);
});

test('standardScaler: transformed train has mean 0 and std 1', () => {
  const X = [[1, 100], [2, 200], [4, 700], [9, 50]];
  const Z = standardScaler.fit(X).transform(X);
  for (let j = 0; j < 2; j += 1) {
    const col = Z.map((r) => r[j]);
    assert.ok(near(col.reduce((a, b) => a + b, 0) / 4, 0));
    assert.ok(near(Math.sqrt(col.reduce((a, b) => a + b * b, 0) / 4), 1));
  }
});

test('standardScaler: validation and immutability', () => {
  assert.throws(() => standardScaler.fit([[1], [null]]), /not a finite number/);
  assert.throws(() => standardScaler.fit([]), TypeError);
  const s = standardScaler.fit([[1], [3]]);
  assert.throws(() => s.transform([[1, 2]]), /expected 1 columns/);
  const X = [[1], [3]];
  s.transform(X);
  assert.deepEqual(X, [[1], [3]]);
});

test('medianImputer: fills with TRAIN median, including even-count average', () => {
  const imp = medianImputer.fit([[1, null], [3, 10], [null, 20], [100, 40]]);
  assert.deepEqual([...imp.medians], [3, 20]);
  assert.deepEqual(imp.transform([[null, null], [7, 8]]), [[3, 20], [7, 8]]);
  const even = medianImputer.fit([[1], [2], [3], [10]]);
  assert.equal(even.medians[0], 2.5);
});

test('medianImputer: NaN counts as missing, input not mutated, all-missing column throws', () => {
  const X = [[NaN], [4], [6]];
  const imp = medianImputer.fit(X);
  assert.equal(imp.medians[0], 5);
  assert.ok(Number.isNaN(X[0][0]));
  assert.throws(() => medianImputer.fit([[null], [null]]), /no observed values/);
  assert.throws(() => imp.transform([[1, 2]]), TypeError);
});
