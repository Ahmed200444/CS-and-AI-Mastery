import { assertVector, assertBinary } from './matrix.js';

/** majorityBaseline.fit(y) -> { label, predict(X) }. Ties go to class 0. Ignores the features entirely. */
export const majorityBaseline = {
  fit(y) {
    if (!Array.isArray(y) || y.length === 0) throw new TypeError('majorityBaseline.fit: y must be a non-empty array');
    assertVector(y, y.length, 'majorityBaseline.fit y');
    assertBinary(y, 'majorityBaseline.fit y');
    const ones = y.reduce((s, v) => s + v, 0);
    const label = ones > y.length - ones ? 1 : 0;
    return Object.freeze({
      label,
      predict(X) {
        if (!Array.isArray(X)) throw new TypeError('majorityBaseline.predict: X must be an array of rows');
        return X.map(() => label);
      },
    });
  },
};

/** meanBaseline.fit(y) -> { mean, predict(X) }: the regression analogue (always predict the training mean). */
export const meanBaseline = {
  fit(y) {
    if (!Array.isArray(y) || y.length === 0) throw new TypeError('meanBaseline.fit: y must be a non-empty array');
    assertVector(y, y.length, 'meanBaseline.fit y');
    const m = y.reduce((s, v) => s + v, 0) / y.length;
    return Object.freeze({ mean: m, predict: (X) => X.map(() => m) });
  },
};
