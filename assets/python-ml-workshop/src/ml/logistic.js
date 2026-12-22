import { shapeOf, assertFiniteMatrix, assertVector, assertBinary, solveLinearSystem } from './matrix.js';

/** Numerically stable logistic function. */
export function sigmoid(z) {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z);
  return e / (1 + e);
}

const softplus = (z) => Math.max(z, 0) + Math.log1p(Math.exp(-Math.abs(z)));

function linearScores(Xa, w) {
  return Xa.map((r) => r.reduce((s, v, j) => s + v * w[j], 0));
}

function negLogLik(Xa, y, w, l2) {
  const z = linearScores(Xa, w);
  const nll = z.reduce((s, zi, i) => s + softplus(zi) - y[i] * zi, 0);
  return nll + 0.5 * l2 * w.slice(1).reduce((s, v) => s + v * v, 0);
}

function gradientAndHessian(Xa, y, w, l2) {
  const q = w.length;
  const p = linearScores(Xa, w).map(sigmoid);
  const g = new Array(q).fill(0);
  const H = Array.from({ length: q }, () => new Array(q).fill(0));
  Xa.forEach((row, i) => {
    const r = p[i] - y[i];
    const s = p[i] * (1 - p[i]);
    for (let a = 0; a < q; a += 1) {
      g[a] += row[a] * r;
      for (let b = a; b < q; b += 1) H[a][b] += s * row[a] * row[b];
    }
  });
  for (let a = 1; a < q; a += 1) { g[a] += l2 * w[a]; H[a][a] += l2; }
  for (let a = 0; a < q; a += 1) {
    H[a][a] += 1e-10; // numerical safety only; far below any visible digit
    for (let b = 0; b < a; b += 1) H[a][b] = H[b][a];
  }
  return { g, H };
}

function newtonStep(Xa, y, w, l2) {
  const { g, H } = gradientAndHessian(Xa, y, w, l2);
  const d = solveLinearSystem(H, g);
  const base = negLogLik(Xa, y, w, l2);
  let t = 1;
  let next = w.map((v, j) => v - d[j]);
  while (negLogLik(Xa, y, next, l2) > base + 1e-12 && t > 1e-6) {
    t /= 2;
    next = w.map((v, j) => v - t * d[j]);
  }
  return { next, stepSize: Math.max(...d.map((v) => Math.abs(t * v))) };
}

/**
 * logisticRegression.fit(X, y, {maxIter: 50, l2: 0, tol: 1e-10}) by Newton / IRLS.
 * The intercept is never penalised. With l2 = 0 this is the MLE (scikit-learn penalty=None).
 * Returns { intercept, coef[], iterations, converged, predictProba(X), predict(X, threshold) }.
 */
export const logisticRegression = {
  fit(X, y, { maxIter = 50, l2 = 0, tol = 1e-10 } = {}) {
    assertFiniteMatrix(X, 'logisticRegression.fit X');
    const { n, p } = shapeOf(X);
    assertVector(y, n, 'logisticRegression.fit y');
    assertBinary(y, 'logisticRegression.fit y');
    if (!(l2 >= 0)) throw new RangeError('logisticRegression.fit: l2 must be >= 0');
    const Xa = X.map((r) => [1, ...r]);
    let w = new Array(p + 1).fill(0);
    let iterations = 0;
    let converged = false;
    while (iterations < maxIter && !converged) {
      const { next, stepSize } = newtonStep(Xa, y, w, l2);
      w = next;
      iterations += 1;
      converged = stepSize < tol;
    }
    return makeModel(w, p, iterations, converged);
  },
};

function makeModel(w, p, iterations, converged) {
  const intercept = w[0];
  const coef = w.slice(1);
  const predictProba = (Z) => {
    assertFiniteMatrix(Z, 'logisticRegression.predictProba X');
    if (Z[0].length !== p) throw new TypeError(`logisticRegression: expected ${p} columns, got ${Z[0].length}`);
    return Z.map((r) => sigmoid(r.reduce((s, v, j) => s + v * coef[j], intercept)));
  };
  const decision = (Z) => Z.map((r) => r.reduce((s, v, j) => s + v * coef[j], intercept));
  const predict = (Z, threshold = 0.5) => {
    if (!(threshold >= 0 && threshold <= 1)) throw new RangeError('threshold must be between 0 and 1');
    return predictProba(Z).map((q) => (q >= threshold ? 1 : 0));
  };
  return Object.freeze({ intercept, coef: Object.freeze(coef), iterations, converged, predictProba, predict, decision });
}
