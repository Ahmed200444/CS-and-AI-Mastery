import { shapeOf, assertFiniteMatrix, assertVector, solveLinearSystem } from './matrix.js';

/** polyFeatures(x, degree) -> matrix with columns x, x^2, ..., x^degree (no constant column). */
export function polyFeatures(x, degree) {
  if (!Array.isArray(x) || x.some((v) => !Number.isFinite(v))) throw new TypeError('polyFeatures: x must be an array of finite numbers');
  if (!Number.isInteger(degree) || degree < 1) throw new RangeError('polyFeatures: degree must be an integer >= 1');
  return x.map((v) => Array.from({ length: degree }, (_, k) => v ** (k + 1)));
}

function normalEquation(X, y, n, p) {
  const q = p + 1;
  const A = Array.from({ length: q }, () => new Array(q).fill(0));
  const rhs = new Array(q).fill(0);
  for (let i = 0; i < n; i += 1) {
    const row = [1, ...X[i]];
    for (let a = 0; a < q; a += 1) {
      rhs[a] += row[a] * y[i];
      for (let b = a; b < q; b += 1) A[a][b] += row[a] * row[b];
    }
  }
  for (let a = 0; a < q; a += 1) for (let b = 0; b < a; b += 1) A[a][b] = A[b][a];
  return solveLinearSystem(A, rhs);
}

/** linearRegression.fit(X, y) -> { intercept, coef[], predict(X) }. Ordinary least squares via the normal equation. */
export const linearRegression = {
  fit(X, y) {
    assertFiniteMatrix(X, 'linearRegression.fit X');
    const { n, p } = shapeOf(X);
    assertVector(y, n, 'linearRegression.fit y');
    if (n < p + 1) throw new Error(`linearRegression.fit: need at least ${p + 1} rows for ${p} feature(s), got ${n}`);
    const beta = normalEquation(X, y, n, p);
    const intercept = beta[0];
    const coef = beta.slice(1);
    return Object.freeze({
      intercept,
      coef: Object.freeze(coef),
      predict(Z) {
        assertFiniteMatrix(Z, 'linearRegression.predict X');
        if (Z[0].length !== p) throw new TypeError(`linearRegression.predict: expected ${p} columns, got ${Z[0].length}`);
        return Z.map((r) => r.reduce((s, v, j) => s + v * coef[j], intercept));
      },
    });
  },
};
