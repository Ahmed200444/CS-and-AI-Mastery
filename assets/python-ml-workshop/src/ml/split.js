import { shuffleIndices } from './random.js';

/**
 * trainTestSplit(n, testFraction, seed) -> { train, test } (both sorted ascending).
 * nTest = ceil(testFraction * n); the first nTest shuffled indices are the test set.
 */
export function trainTestSplit(n, testFraction, seed = 42) {
  if (!Number.isInteger(n) || n < 2) throw new RangeError('trainTestSplit: n must be an integer >= 2');
  if (!(testFraction > 0 && testFraction < 1)) throw new RangeError('trainTestSplit: testFraction must be between 0 and 1 (exclusive)');
  const nTest = Math.ceil(testFraction * n);
  if (nTest >= n) throw new RangeError('trainTestSplit: test set would leave no training rows');
  const order = shuffleIndices(n, seed);
  const byNumber = (a, b) => a - b;
  return {
    train: order.slice(nTest).sort(byNumber),
    test: order.slice(0, nTest).sort(byNumber),
  };
}

/** Number of test rows the split rule produces, without shuffling. */
export function testSize(n, testFraction) {
  return Math.ceil(testFraction * n);
}
