import { shapeOf, assertFiniteMatrix, mean, median } from './matrix.js';

const isMissing = (v) => v === null || v === undefined || Number.isNaN(v);

/** standardScaler.fit(X) -> { mean, std, transform(X) }. Population std (ddof=0); zero variance -> std 1. */
export const standardScaler = {
  fit(X) {
    assertFiniteMatrix(X, 'standardScaler.fit X');
    const { n, p } = shapeOf(X);
    const means = [];
    const stds = [];
    for (let j = 0; j < p; j += 1) {
      const col = X.map((r) => r[j]);
      const m = mean(col);
      const sd = Math.sqrt(col.reduce((s, v) => s + (v - m) ** 2, 0) / n);
      means.push(m);
      stds.push(sd === 0 ? 1 : sd);
    }
    return Object.freeze({
      mean: Object.freeze(means),
      std: Object.freeze(stds),
      transform(Z) {
        assertFiniteMatrix(Z, 'standardScaler.transform X');
        if (Z[0].length !== p) throw new TypeError(`standardScaler.transform: expected ${p} columns, got ${Z[0].length}`);
        return Z.map((r) => r.map((v, j) => (v - means[j]) / stds[j]));
      },
    });
  },
};

/** medianImputer.fit(X) -> { medians, transform(X) }. null/NaN/undefined count as missing. */
export const medianImputer = {
  fit(X) {
    const { p } = shapeOf(X, 'medianImputer.fit X');
    const medians = [];
    for (let j = 0; j < p; j += 1) {
      const seen = X.map((r) => r[j]).filter((v) => !isMissing(v));
      if (seen.length === 0) throw new Error(`medianImputer.fit: column ${j} has no observed values`);
      medians.push(median(seen));
    }
    return Object.freeze({
      medians: Object.freeze(medians),
      transform(Z) {
        if (shapeOf(Z, 'medianImputer.transform X').p !== p) throw new TypeError(`medianImputer.transform: expected ${p} columns`);
        return Z.map((r) => r.map((v, j) => (isMissing(v) ? medians[j] : v)));
      },
    });
  },
};
