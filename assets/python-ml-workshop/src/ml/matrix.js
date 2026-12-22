// Small validated matrix helpers shared by the ML modules. All pure.

/** Validate a rectangular numeric-ish matrix (array of equal-length arrays). Returns {n, p}. */
export function shapeOf(X, name = 'X') {
  if (!Array.isArray(X) || X.length === 0) throw new TypeError(`${name} must be a non-empty array of rows`);
  const p = Array.isArray(X[0]) ? X[0].length : -1;
  if (p < 1) throw new TypeError(`${name} must be a matrix (array of arrays) with at least one column`);
  for (let i = 0; i < X.length; i += 1) {
    if (!Array.isArray(X[i]) || X[i].length !== p) throw new TypeError(`${name} row ${i} has the wrong width (expected ${p})`);
  }
  return { n: X.length, p };
}

export function assertFiniteMatrix(X, name = 'X') {
  const { n, p } = shapeOf(X, name);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < p; j += 1) {
      if (!Number.isFinite(X[i][j])) throw new TypeError(`${name}[${i}][${j}] is not a finite number (missing values must be imputed first)`);
    }
  }
}

export function assertVector(y, n, name = 'y') {
  if (!Array.isArray(y) || y.length !== n) throw new TypeError(`${name} must be an array of length ${n}`);
  for (let i = 0; i < n; i += 1) {
    if (!Number.isFinite(y[i])) throw new TypeError(`${name}[${i}] is not a finite number`);
  }
}

export function assertBinary(y, name = 'y') {
  for (let i = 0; i < y.length; i += 1) {
    if (y[i] !== 0 && y[i] !== 1) throw new TypeError(`${name}[${i}] must be 0 or 1`);
  }
}

export const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;

/** Median; average of the two middle values for even length (same as numpy.median). */
export function median(v) {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Solve A x = b by Gaussian elimination with partial pivoting. A and b are not modified. */
export function solveLinearSystem(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col += 1) {
    let piv = col;
    for (let r = col + 1; r < n; r += 1) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-12) throw new Error('singular matrix: features may be constant or perfectly collinear');
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = col + 1; r < n; r += 1) {
      const f = M[r][col] / M[col][col];
      for (let c = col; c <= n; c += 1) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j += 1) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}
