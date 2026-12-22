// Pins the reference numbers quoted in tests/QA-PLAN.md section F to the real library output,
// so the manual browser matrix cannot drift from what src/ml computes.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { exists, read, importIfExists, MISSING } from './helpers/paths.mjs';

const ml = await importIfExists('src/ml/index.js');
const SKIP = ml && exists('data/cafe_days.csv') ? false : MISSING('src/ml/index.js or data/cafe_days.csv');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

describe('QA-PLAN reference numbers', { skip: SKIP }, () => {
  const rows = ml ? ml.parseCsv(read('data/cafe_days.csv')).rows : [];
  const run = (features, spec, opts = {}) => {
    const prep = ml.prepareTabular(rows, { features: [...features], target: 'busy', missing: 'impute', scale: 'train', ...opts });
    return { prep, r: ml.fitClassifier(prep, spec) };
  };

  test('dataset shape and missing counts: 300 rows, temp_c 18, morning_visitors 9', () => {
    assert.equal(rows.length, 300);
    assert.deepEqual(ml.missingCounts(rows, ['temp_c', 'morning_visitors']), { temp_c: 18, morning_visitors: 9 });
  });

  test('seed 42 / 25% split: 225 train, 75 test, disjoint, covers all, first test indices 0,2,6,10,12', () => {
    const s = ml.trainTestSplit(300, 0.25, 42);
    assert.equal(s.train.length, 225); assert.equal(s.test.length, 75);
    assert.deepEqual(s.test.slice(0, 5), [0, 2, 6, 10, 12]);
    assert.equal(new Set([...s.train, ...s.test]).size, 300);
    assert.deepEqual(ml.trainTestSplit(300, 0.25, 42), s);
    assert.notDeepEqual(ml.trainTestSplit(300, 0.25, 43).test, s.test);
  });

  test('linear regression visitors -> sales (drop missing): 291 rows, 218/73, slope 4.9696, R2 0.8555', () => {
    const prep = ml.prepareTabular(rows, { features: ['morning_visitors'], target: 'sales_eur', missing: 'drop', scale: 'none' });
    assert.equal(prep.nRows, 291); assert.equal(prep.trainIdx.length, 218); assert.equal(prep.testIdx.length, 73);
    const m = ml.linearRegression.fit(prep.Xtrain, prep.ytrain); const p = m.predict(prep.Xtest);
    near(m.intercept, 109.4419, 1e-3, 'intercept'); near(m.coef[0], 4.9696, 1e-3, 'slope');
    near(ml.r2(prep.ytest, p), 0.8555, 1e-3, 'r2'); near(ml.rmse(prep.ytest, p), 77.2269, 1e-2, 'rmse'); near(ml.mae(prep.ytest, p), 58.7625, 1e-2, 'mae');
  });

  test('logistic regression thresholds 0.5 / 0.3 / 0.7 match the plan, majority baseline 0.52', () => {
    const F = ml.MORNING_FEATURES;
    const a = run(F, { model: 'logistic' }).r.testReport;
    assert.deepEqual(a.cm, { tp: 29, fp: 0, tn: 39, fn: 7 });
    near(a.accuracy, 0.9067, 1e-3, 'acc@0.5'); near(a.recall, 0.8056, 1e-3, 'recall@0.5');
    near(run(F, { model: 'logistic', threshold: 0.3 }).r.testReport.accuracy, 0.92, 1e-3, 'acc@0.3');
    near(run(F, { model: 'logistic', threshold: 0.7 }).r.testReport.accuracy, 0.8533, 1e-3, 'acc@0.7');
    near(run(F, { model: 'majority' }).r.testReport.accuracy, 0.52, 1e-9, 'baseline');
    const filled = ml.countFilled(run(F, { model: 'majority' }).prep);
    assert.deepEqual(filled, { train: 20, test: 7 });
  });

  test('kNN k=1/5/15 test accuracy and train accuracy at k=1 equals 1', () => {
    const F = ml.MORNING_FEATURES;
    near(run(F, { model: 'knn', k: 1 }).r.testReport.accuracy, 0.8667, 1e-3, 'k1');
    near(run(F, { model: 'knn', k: 5 }).r.testReport.accuracy, 0.84, 1e-3, 'k5');
    near(run(F, { model: 'knn', k: 15 }).r.testReport.accuracy, 0.8667, 1e-3, 'k15');
    assert.equal(run(F, { model: 'knn', k: 1 }).r.trainReport.accuracy, 1);
  });

  test('leakage: scaler fit on all rows differs in mean from train-only; closing_receipts lifts logistic to 0.96; corr 0.985', () => {
    const F = ml.MORNING_FEATURES;
    const tr = run(F, { model: 'knn', k: 5 }, { scale: 'train' }).prep.scaler.mean;
    const all = run(F, { model: 'knn', k: 5 }, { scale: 'all' }).prep.scaler.mean;
    near(tr[0], 16.614, 1e-3, 'train mean temp'); near(all[0], 16.564, 1e-3, 'all mean temp');
    assert.notEqual(tr[0], all[0]);
    near(run([...F, ml.LEAKY_FEATURE], { model: 'logistic' }).r.testReport.accuracy, 0.96, 1e-3, 'acc with leak');
    const s = rows.map((r) => r.sales_eur), c = rows.map((r) => r.closing_receipts), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const ms = mean(s), mc = mean(c);
    const corr = s.reduce((t, x, i) => t + (x - ms) * (c[i] - mc), 0) / Math.sqrt(s.reduce((t, x) => t + (x - ms) ** 2, 0) * c.reduce((t, x) => t + (x - mc) ** 2, 0));
    near(corr, 0.985, 1e-3, 'corr');
  });

  test('scaling does NOT raise kNN accuracy on this split (QA-PLAN warning: lessons must not claim it does)', () => {
    const F = ml.MORNING_FEATURES;
    const scaled = run(F, { model: 'knn', k: 5 }, { scale: 'train' }).r.testReport.accuracy;
    const unscaled = run(F, { model: 'knn', k: 5 }, { scale: 'none' }).r.testReport.accuracy;
    assert.ok(scaled <= unscaled, `scaled ${scaled} unscaled ${unscaled}`);
  });
});
