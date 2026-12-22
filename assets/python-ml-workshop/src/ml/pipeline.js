// Tabular preparation shared by the labs, the cross-check export and the tests.
// Every function is pure: rows are never modified.
import { trainTestSplit } from './split.js';
import { standardScaler, medianImputer } from './preprocess.js';

/** Features known by opening time / morning. closing_receipts is deliberately NOT in this list (target leakage). */
export const MORNING_FEATURES = Object.freeze(['temp_c', 'rain_mm', 'promo', 'event', 'is_weekend', 'morning_visitors']);
export const LEAKY_FEATURE = 'closing_receipts';
export const NUMERIC_COLUMNS = Object.freeze(['is_weekend', 'temp_c', 'rain_mm', 'promo', 'event', 'morning_visitors', 'sales_eur', 'busy', 'closing_receipts']);

const isMissing = (v) => v === null || v === undefined || Number.isNaN(v);

export function columnValues(rows, name) {
  return rows.map((r) => r[name]);
}

/** missingCounts(rows, columns) -> { col: count } */
export function missingCounts(rows, columns) {
  const out = {};
  for (const c of columns) out[c] = rows.reduce((s, r) => s + (isMissing(r[c]) ? 1 : 0), 0);
  return out;
}

/** Indices of rows where every listed column is observed. */
export function completeRowIndices(rows, cols) {
  const out = [];
  rows.forEach((r, i) => { if (cols.every((c) => !isMissing(r[c]))) out.push(i); });
  return out;
}

export function matrixFrom(rows, indices, features) {
  return indices.map((i) => features.map((f) => (isMissing(rows[i][f]) ? null : rows[i][f])));
}

function checkFeatures(rows, features, target) {
  if (!Array.isArray(rows) || rows.length < 4) throw new TypeError('prepareTabular: rows must be an array with at least 4 rows');
  if (!Array.isArray(features) || features.length === 0) throw new Error('Pick at least one feature.');
  for (const f of [...features, target]) {
    if (!(f in rows[0])) throw new Error(`Unknown column "${f}".`);
  }
  if (features.includes(target)) throw new Error(`"${target}" is the target and cannot also be a feature.`);
}

function applyScaling(mode, filledTrain, filledTest) {
  if (mode === 'none') return { scaler: null, Xtrain: filledTrain, Xtest: filledTest };
  const scaler = standardScaler.fit(mode === 'all' ? [...filledTrain, ...filledTest] : filledTrain);
  return { scaler, Xtrain: scaler.transform(filledTrain), Xtest: scaler.transform(filledTest) };
}

/**
 * prepareTabular(rows, { features, target='busy', seed=42, testFraction=0.25, missing='impute'|'drop', scale='train'|'all'|'none' })
 * missing='impute': split ALL rows first, then fit the median on TRAIN only and apply it to both parts.
 * missing='drop':   keep only rows complete for the chosen features, then split.
 * scale='train' is correct; scale='all' fits the scaler on train+test (leakage, kept only to demonstrate it).
 * Row indices in the result refer to positions in `rows`.
 */
export function prepareTabular(rows, opts) {
  const { features, target = 'busy', seed = 42, testFraction = 0.25, missing = 'impute', scale = 'train' } = opts;
  checkFeatures(rows, features, target);
  const need = missing === 'drop' ? [...features, target] : [target];
  const base = completeRowIndices(rows, need);
  if (base.length < 4) throw new Error('Too few complete rows left after dropping missing values.');
  const split = trainTestSplit(base.length, testFraction, seed);
  const trainIdx = split.train.map((i) => base[i]);
  const testIdx = split.test.map((i) => base[i]);
  const rawTrain = matrixFrom(rows, trainIdx, features);
  const rawTest = matrixFrom(rows, testIdx, features);
  const imputer = missing === 'impute' ? medianImputer.fit(rawTrain) : null;
  const filledTrain = imputer ? imputer.transform(rawTrain) : rawTrain;
  const filledTest = imputer ? imputer.transform(rawTest) : rawTest;
  const { scaler, Xtrain, Xtest } = applyScaling(scale, filledTrain, filledTest);
  return {
    features: [...features], target, seed, testFraction, missing, scale, nRows: base.length,
    trainIdx, testIdx, rawTrain, rawTest, filledTrain, filledTest, Xtrain, Xtest,
    ytrain: trainIdx.map((i) => rows[i][target]), ytest: testIdx.map((i) => rows[i][target]),
    imputer, scaler,
  };
}

/** Number of missing cells that were filled, per split, for display. */
export function countFilled(prep) {
  const cnt = (M) => M.reduce((s, r) => s + r.filter(isMissing).length, 0);
  return { train: cnt(prep.rawTrain), test: cnt(prep.rawTest) };
}

/**
 * prepareValidation(rows, prep, innerSeed=7, valFraction=0.25) -> a prepareTabular result built from the TRAIN rows of `prep` only.
 * Its "test" part is a validation split: use it to tune k, thresholds and feature choices so the real test split stays untouched.
 */
export function prepareValidation(rows, prep, innerSeed = 7, valFraction = 0.25) {
  const trainRows = prep.trainIdx.map((i) => rows[i]);
  return prepareTabular(trainRows, { features: prep.features, target: prep.target, seed: innerSeed, testFraction: valFraction, missing: prep.missing, scale: prep.scale });
}
