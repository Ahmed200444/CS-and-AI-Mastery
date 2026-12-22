import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, mulberry32, shuffleIndices, trainTestSplit, testSize } from '../../src/ml/index.js';
import { cafe } from './helpers.mjs';

test('parseCsv reads the real CSV: 300 rows, 11 columns', () => {
  assert.equal(cafe.rows.length, 300);
  assert.equal(cafe.columns.length, 11);
  assert.equal(cafe.columns[0], 'day_id');
  assert.equal(cafe.rows[0].weekday, 'Mon');
  assert.equal(cafe.rows[0].morning_visitors, 110);
});

test('parseCsv counts missing values: 18 temp_c, 9 morning_visitors', () => {
  assert.equal(cafe.rows.filter((r) => r.temp_c === null).length, 18);
  assert.equal(cafe.rows.filter((r) => r.morning_visitors === null).length, 9);
});

test('parseCsv: busy rate is 135 of 300', () => {
  assert.equal(cafe.rows.reduce((s, r) => s + r.busy, 0), 135);
});

test('parseCsv: empty cells are null, quotes and CRLF handled, numbers parsed', () => {
  const out = parseCsv('a,b,c\r\n1,,"x,y"\r\n2.5,-3e2,"say ""hi"""\r\n');
  assert.deepEqual(out.columns, ['a', 'b', 'c']);
  assert.deepEqual({ ...out.rows[0] }, { a: 1, b: null, c: 'x,y' });
  assert.deepEqual({ ...out.rows[1] }, { a: 2.5, b: -300, c: 'say "hi"' });
});

test('parseCsv: clear errors', () => {
  assert.throws(() => parseCsv(''), /empty/);
  assert.throws(() => parseCsv(5), TypeError);
  assert.throws(() => parseCsv('a,a\n1,2'), /duplicate/);
  assert.throws(() => parseCsv('a,b\n1'), /line 2 has 1 fields/);
  assert.throws(() => parseCsv('a\n"oops'), /unterminated/);
});

test('parseCsv output is frozen', () => {
  assert.ok(Object.isFrozen(cafe.rows));
  assert.ok(Object.isFrozen(cafe.rows[0]));
});

test('mulberry32 is deterministic and in [0,1)', () => {
  const a = mulberry32(7);
  const b = mulberry32(7);
  const xs = Array.from({ length: 50 }, () => a());
  assert.deepEqual(xs, Array.from({ length: 50 }, () => b()));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
  assert.notDeepEqual(xs.slice(0, 5), Array.from({ length: 5 }, mulberry32(8)));
});

test('mulberry32 known first values for seed 42 (regression guard)', () => {
  const r = mulberry32(42);
  const first = [r(), r(), r()];
  assert.deepEqual(first, [0.6011037519201636, 0.44829055899754167, 0.8524657934904099]);
});

test('shuffleIndices is a permutation, deterministic, seed-sensitive', () => {
  const p = shuffleIndices(20, 3);
  assert.deepEqual([...p].sort((x, y) => x - y), Array.from({ length: 20 }, (_, i) => i));
  assert.deepEqual(p, shuffleIndices(20, 3));
  assert.notDeepEqual(p, shuffleIndices(20, 4));
  assert.deepEqual(shuffleIndices(0, 1), []);
  assert.throws(() => shuffleIndices(-1, 1), RangeError);
  assert.throws(() => shuffleIndices(5, 1.5), TypeError);
});

test('trainTestSplit: sizes follow ceil(f*n), sorted, disjoint, complete', () => {
  const { train, test } = trainTestSplit(300, 0.25, 42);
  assert.equal(test.length, 75);
  assert.equal(train.length, 225);
  assert.deepEqual(test, [...test].sort((a, b) => a - b));
  assert.deepEqual(train, [...train].sort((a, b) => a - b));
  const all = new Set([...train, ...test]);
  assert.equal(all.size, 300);
  assert.equal(train.filter((i) => test.includes(i)).length, 0);
});

test('trainTestSplit: ceil rule on awkward sizes', () => {
  assert.equal(trainTestSplit(10, 0.25, 1).test.length, 3); // ceil(2.5)
  assert.equal(trainTestSplit(291, 0.25, 1).test.length, 73); // ceil(72.75)
  assert.equal(testSize(7, 0.1), 1);
  assert.equal(trainTestSplit(2, 0.1, 1).test.length, 1);
});

test('trainTestSplit: same seed identical, different seed differs', () => {
  assert.deepEqual(trainTestSplit(100, 0.2, 5), trainTestSplit(100, 0.2, 5));
  assert.notDeepEqual(trainTestSplit(100, 0.2, 5).test, trainTestSplit(100, 0.2, 6).test);
});

test('trainTestSplit: validates inputs', () => {
  assert.throws(() => trainTestSplit(1, 0.5, 1), RangeError);
  assert.throws(() => trainTestSplit(10, 0, 1), RangeError);
  assert.throws(() => trainTestSplit(10, 1, 1), RangeError);
  assert.throws(() => trainTestSplit(10, NaN, 1), RangeError);
  assert.throws(() => trainTestSplit(3, 0.99, 1), RangeError); // would leave no train rows
});
