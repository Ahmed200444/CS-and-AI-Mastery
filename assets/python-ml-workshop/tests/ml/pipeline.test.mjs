import test from 'node:test';
import assert from 'node:assert/strict';
import {
  prepareTabular, fitClassifier, countFilled, missingCounts, completeRowIndices,
  MORNING_FEATURES, trainTestSplit, medianImputer, standardScaler,
} from '../../src/ml/index.js';
import { cafe, near } from './helpers.mjs';

const opts = { features: [...MORNING_FEATURES], seed: 42, testFraction: 0.25 };

test('missingCounts / completeRowIndices on the real data', () => {
  assert.deepEqual(missingCounts(cafe.rows, ['temp_c', 'morning_visitors', 'busy']), { temp_c: 18, morning_visitors: 9, busy: 0 });
  assert.equal(completeRowIndices(cafe.rows, ['morning_visitors']).length, 291);
});

test('prepareTabular (impute): splits all 300 rows 225/75, imputes with TRAIN median only', () => {
  const p = prepareTabular(cafe.rows, opts);
  assert.equal(p.trainIdx.length, 225);
  assert.equal(p.testIdx.length, 75);
  const trainTemps = p.trainIdx.map((i) => cafe.rows[i].temp_c).filter((v) => v !== null);
  const sorted = [...trainTemps].sort((a, b) => a - b);
  const m = sorted.length >> 1;
  const trainMedian = sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
  assert.ok(near(p.imputer.medians[0], trainMedian));
  assert.ok(p.filledTrain.every((r) => r.every(Number.isFinite)) && p.filledTest.every((r) => r.every(Number.isFinite)));
  const filled = countFilled(p);
  assert.equal(filled.train + filled.test, 18 + 9);
});

test('prepareTabular: scaler uses TRAIN statistics, so train columns are mean 0 / std 1', () => {
  const p = prepareTabular(cafe.rows, opts);
  for (let j = 0; j < 6; j += 1) {
    const col = p.Xtrain.map((r) => r[j]);
    assert.ok(near(col.reduce((a, b) => a + b, 0) / col.length, 0, 1e-9));
  }
  const test0 = p.Xtest[0][5];
  assert.ok(near(test0, (p.filledTest[0][5] - p.scaler.mean[5]) / p.scaler.std[5]));
});

test('prepareTabular: scale="all" fits on train+test (the leak) and differs from scale="train"', () => {
  const good = prepareTabular(cafe.rows, opts);
  const leaky = prepareTabular(cafe.rows, { ...opts, scale: 'all' });
  assert.notDeepEqual([...good.scaler.mean], [...leaky.scaler.mean]);
  const all = [...leaky.filledTrain, ...leaky.filledTest];
  assert.deepEqual([...leaky.scaler.mean], [...standardScaler.fit(all).mean]);
  assert.deepEqual(good.trainIdx, leaky.trainIdx);
});

test('prepareTabular (drop): only complete rows are split, indices point to original rows', () => {
  const p = prepareTabular(cafe.rows, { ...opts, missing: 'drop' });
  const complete = completeRowIndices(cafe.rows, [...MORNING_FEATURES, 'busy']);
  assert.equal(p.nRows, complete.length);
  assert.ok([...p.trainIdx, ...p.testIdx].every((i) => complete.includes(i)));
  assert.equal(p.imputer, null);
});

test('prepareTabular matches a manual trainTestSplit + medianImputer pipeline', () => {
  const p = prepareTabular(cafe.rows, opts);
  const s = trainTestSplit(300, 0.25, 42);
  assert.deepEqual(p.trainIdx, s.train);
  const raw = s.train.map((i) => MORNING_FEATURES.map((f) => cafe.rows[i][f]));
  assert.deepEqual([...p.imputer.medians], [...medianImputer.fit(raw).medians]);
});

test('prepareTabular: friendly errors', () => {
  assert.throws(() => prepareTabular(cafe.rows, { ...opts, features: [] }), /at least one feature/);
  assert.throws(() => prepareTabular(cafe.rows, { ...opts, features: ['nope'] }), /Unknown column/);
  assert.throws(() => prepareTabular(cafe.rows, { ...opts, features: ['busy'] }), /target/);
  assert.throws(() => prepareTabular([], opts), TypeError);
});

test('fitClassifier: majority, logistic and knn run end to end on the real split', () => {
  const p = prepareTabular(cafe.rows, opts);
  const maj = fitClassifier(p, { model: 'majority' });
  const lr = fitClassifier(p, { model: 'logistic' });
  const kn = fitClassifier(p, { model: 'knn', k: 5 });
  assert.equal(maj.model.label, 0); // 45% busy overall, so class 0 is the majority
  assert.ok(lr.model.converged);
  assert.ok(lr.testReport.accuracy > maj.testReport.accuracy);
  assert.ok(kn.testReport.accuracy > 0.5);
  assert.equal(lr.testPred.length, 75);
  assert.throws(() => fitClassifier(p, { model: 'tree' }), /Unknown model/);
});

test('fitClassifier: leakage feature closing_receipts gives a near-perfect score', () => {
  const p = prepareTabular(cafe.rows, { ...opts, features: ['closing_receipts'] });
  const lr = fitClassifier(p, { model: 'logistic' });
  assert.ok(lr.testReport.accuracy > 0.9, `accuracy ${lr.testReport.accuracy}`);
});
