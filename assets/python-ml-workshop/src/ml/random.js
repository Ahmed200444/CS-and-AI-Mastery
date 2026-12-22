// Seeded randomness: mulberry32 PRNG and a Fisher-Yates shuffle that uses it.

function checkSeed(seed) {
  if (!Number.isInteger(seed)) throw new TypeError('seed must be an integer');
}

/** mulberry32(seed) -> () => float in [0, 1). Same seed, same sequence. */
export function mulberry32(seed) {
  checkSeed(seed);
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** shuffleIndices(n, seed) -> a permutation of 0..n-1 (Fisher-Yates, i from n-1 down to 1). */
export function shuffleIndices(n, seed) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('shuffleIndices: n must be a non-negative integer');
  const rand = mulberry32(seed);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}
