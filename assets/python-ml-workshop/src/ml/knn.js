import { shapeOf, assertFiniteMatrix, assertVector, assertBinary } from './matrix.js';

function distance(a, b) {
  let s = 0;
  for (let j = 0; j < a.length; j += 1) s += (a[j] - b[j]) ** 2;
  return Math.sqrt(s);
}

/**
 * knnClassifier.fit(Xtr, ytr, {k}) -> { k, neighbors(x), vote(x), predict(X), predictProba(X) }.
 * Euclidean distance. Distance ties: lower training index wins. Vote ties: class 0 (like scikit-learn for even k).
 */
export const knnClassifier = {
  fit(Xtr, ytr, { k = 5 } = {}) {
    assertFiniteMatrix(Xtr, 'knnClassifier.fit X');
    const { n, p } = shapeOf(Xtr);
    assertVector(ytr, n, 'knnClassifier.fit y');
    assertBinary(ytr, 'knnClassifier.fit y');
    if (!Number.isInteger(k) || k < 1 || k > n) throw new RangeError(`knnClassifier.fit: k must be an integer between 1 and ${n}`);
    const X = Xtr.map((r) => [...r]);
    const y = [...ytr];
    const neighbors = (x) => {
      if (!Array.isArray(x) || x.length !== p || x.some((v) => !Number.isFinite(v))) throw new TypeError(`knn: query must be ${p} finite numbers`);
      return X.map((r, index) => ({ index, distance: distance(r, x), label: y[index] }))
        .sort((a, b) => a.distance - b.distance || a.index - b.index)
        .slice(0, k);
    };
    const vote = (x) => {
      const nb = neighbors(x);
      const ones = nb.filter((q) => q.label === 1).length;
      const zeros = nb.length - ones;
      return { neighbors: nb, votes: { 0: zeros, 1: ones }, label: ones > zeros ? 1 : 0 };
    };
    const predict = (Z) => Z.map((x) => vote(x).label);
    const predictProba = (Z) => Z.map((x) => vote(x).votes[1] / k);
    return Object.freeze({ k, neighbors, vote, predict, predictProba });
  },
};
