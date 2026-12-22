// Cross-check export: runs the JS ML library on the real CSV and writes tests/crosscheck/js_results.json.
// python/crosscheck.py loads that file, fits scikit-learn on the SAME row indices and asserts agreement.
//
// Run:  node tests/crosscheck/export_js.mjs
//
// ROW INDICES are 0-based positions in data/cafe_days.csv (equal to day_id). Seed 42, test fraction 0.25.
//
// WHICH ROWS (documented exactly):
//   splits.all     n=300. Every row. Used by logistic and knn. Missing temp_c / morning_visitors are filled
//                  with the TRAIN median inside the model pipeline (SimpleImputer(strategy="median") fitted on train).
//   splits.linear  n=291. Only rows where morning_visitors AND sales_eur are observed (9 rows dropped). The shuffle is
//                  done over those 291 rows (positions 0..290 of `rows`) and mapped back to CSV row indices.
//   Both use nTest = ceil(0.25 * n): 75 of 300, 73 of 291.
//   NOTE: sklearn's train_test_split(random_state=42) uses a different shuffle, so its index sets differ by design;
//   python/crosscheck.py must use these indices, not call train_test_split.
//
// SCHEMA (schema_version 1; keep stable):
// {
//   schema_version: 1, generator: string, csv: "data/cafe_days.csv", seed: 42, test_fraction: 0.25,
//   splits: {
//     all:    { n: 300, train: int[225], test: int[75] },
//     linear: { n: 291, rows: int[291], train: int[218], test: int[73] }
//   },
//   linear: { features: ["morning_visitors"], target: "sales_eur", intercept, coef: [slope],
//             metrics: { train: {mae,mse,rmse,r2}, test: {mae,mse,rmse,r2} }, predictions_test: number[73] },
//   logistic: { features: [6 names], target: "busy", threshold: 0.5, impute_medians: number[6],
//               scaler: { mean: number[6], std: number[6] }, intercept, coef: number[6], iterations, converged,
//               metrics: { train: M, test: M }, proba_test: number[75], pred_test: (0|1)[75] },
//   knn: { k: 5, features: [same 6], scaler: { mean, std }, impute_medians, pred_test: (0|1)[75],
//          proba_test: number[75], metrics: { train: M, test: M } },
//   baseline: { label: 0|1, metrics: { test: M } }
// }
// where M = { tp, fp, tn, fn, accuracy, precision, recall, f1 }.
// Suggested tolerances: linear/logistic coefficients and metrics 1e-6 / 1e-4; knn pred_test identical.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  parseCsv, trainTestSplit, completeRowIndices, prepareTabular, fitClassifier, linearRegression,
  regressionReport, MORNING_FEATURES, majorityBaseline, classificationReport,
} from '../../src/ml/index.js';

const SEED = 42;
const TEST_FRACTION = 0.25;
const csvPath = fileURLToPath(new URL('../../data/cafe_days.csv', import.meta.url));
const outPath = fileURLToPath(new URL('./js_results.json', import.meta.url));
const { rows } = parseCsv(readFileSync(csvPath, 'utf8'));

function linearSection() {
  const used = completeRowIndices(rows, ['morning_visitors', 'sales_eur']);
  const split = trainTestSplit(used.length, TEST_FRACTION, SEED);
  const train = split.train.map((i) => used[i]);
  const test = split.test.map((i) => used[i]);
  const X = (idx) => idx.map((i) => [rows[i].morning_visitors]);
  const y = (idx) => idx.map((i) => rows[i].sales_eur);
  const model = linearRegression.fit(X(train), y(train));
  const predTest = model.predict(X(test));
  return {
    splits: { n: used.length, rows: used, train, test },
    linear: {
      features: ['morning_visitors'], target: 'sales_eur', intercept: model.intercept, coef: [...model.coef],
      metrics: { train: regressionReport(y(train), model.predict(X(train))), test: regressionReport(y(test), predTest) },
      predictions_test: predTest,
    },
  };
}

const flat = (r) => ({ ...r.cm, accuracy: r.accuracy, precision: r.precision, recall: r.recall, f1: r.f1 });

function classifierSections() {
  const prep = prepareTabular(rows, { features: [...MORNING_FEATURES], target: 'busy', seed: SEED, testFraction: TEST_FRACTION });
  const lr = fitClassifier(prep, { model: 'logistic', threshold: 0.5 });
  const kn = fitClassifier(prep, { model: 'knn', k: 5 });
  const maj = fitClassifier(prep, { model: 'majority' });
  const common = { features: [...MORNING_FEATURES], impute_medians: [...prep.imputer.medians], scaler: { mean: [...prep.scaler.mean], std: [...prep.scaler.std] } };
  return {
    splitAll: { n: prep.nRows, train: prep.trainIdx, test: prep.testIdx },
    logistic: {
      ...common, target: 'busy', threshold: 0.5, intercept: lr.model.intercept, coef: [...lr.model.coef],
      iterations: lr.model.iterations, converged: lr.model.converged,
      metrics: { train: flat(lr.trainReport), test: flat(lr.testReport) },
      proba_test: lr.testProba, pred_test: lr.testPred,
    },
    knn: {
      k: 5, features: common.features, scaler: common.scaler, impute_medians: common.impute_medians,
      pred_test: kn.testPred, proba_test: kn.testProba, metrics: { train: flat(kn.trainReport), test: flat(kn.testReport) },
    },
    baseline: { label: maj.model.label, metrics: { test: flat(classificationReport(prep.ytest, majorityBaseline.fit(prep.ytrain).predict(prep.Xtest))) } },
  };
}

const lin = linearSection();
const cls = classifierSections();
const out = {
  schema_version: 1,
  generator: 'tests/crosscheck/export_js.mjs',
  csv: 'data/cafe_days.csv',
  seed: SEED,
  test_fraction: TEST_FRACTION,
  splits: { all: cls.splitAll, linear: lin.splits },
  linear: lin.linear,
  logistic: cls.logistic,
  knn: cls.knn,
  baseline: cls.baseline,
};
writeFileSync(outPath, `${JSON.stringify(out, null, 1)}\n`);
process.stdout.write(`wrote ${outPath}\n`);
