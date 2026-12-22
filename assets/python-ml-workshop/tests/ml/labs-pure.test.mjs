import test from 'node:test';
import assert from 'node:assert/strict';
import { cafe, near } from './helpers.mjs';
import {
  parsePyLiteral, pyBinaryOp, maskFor, combineMasks, groupSummary, fillSummary, FILL_POLICIES,
  niceTicks, padDomain, histogram, polyModel, inferDtype, pearson, traceLoop, LOOP_TASKS, sortAnswers,
  regressionData, subsample,
} from '../../src/labs/pure.js';

const rows = cafe.rows;

test('parsePyLiteral recognises the six types and rejects junk', () => {
  assert.equal(parsePyLiteral('3').kind, 'int');
  assert.equal(parsePyLiteral('3.0').kind, 'float');
  assert.equal(parsePyLiteral('"3"').kind, 'str');
  assert.equal(parsePyLiteral('True').kind, 'bool');
  assert.equal(parsePyLiteral('None').kind, 'NoneType');
  assert.equal(parsePyLiteral('[1, 2]').kind, 'list');
  assert.equal(parsePyLiteral('').ok, false);
  assert.equal(parsePyLiteral('banana').ok, false);
});

test('pyBinaryOp mirrors Python results and error text', () => {
  const p = (s) => parsePyLiteral(s);
  assert.equal(pyBinaryOp(p('3'), '+', p('3.0')).kind, 'float');
  assert.equal(pyBinaryOp(p('"3"'), '+', p('"3"')).value, '33');
  assert.match(pyBinaryOp(p('"3"'), '+', p('3')).error, /TypeError: can only concatenate str \(not "int"\) to str/);
  assert.match(pyBinaryOp(p('3'), '/', p('0')).error, /ZeroDivisionError/);
  assert.equal(pyBinaryOp(p('3'), '/', p('2')).kind, 'float');
});

test('maskFor treats missing as False except for !=, and combineMasks and/or', () => {
  const data = [{ a: 1 }, { a: null }, { a: 5 }];
  assert.deepEqual(maskFor(data, { col: 'a', op: '>', value: 0 }), [true, false, true]);
  assert.deepEqual(maskFor(data, { col: 'a', op: '!=', value: 1 }), [false, true, true]);
  assert.deepEqual(combineMasks([true, false], [true, true], 'and'), [true, false]);
  assert.deepEqual(combineMasks([true, false], [false, false], 'or'), [true, false]);
});

test('groupSummary counts every row exactly once and orders weekdays Mon to Sun', () => {
  const g = groupSummary(rows, 'weekday');
  assert.deepEqual(g.map((x) => x.key), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  assert.equal(g.reduce((s, x) => s + x.n, 0), rows.length);
});

test('fillSummary: filling keeps the mean for mean-fill, shrinks the std, and "leave"/"drop" fill nothing', () => {
  const leave = fillSummary(rows, 'temp_c', 'leave');
  const mean = fillSummary(rows, 'temp_c', 'mean');
  assert.ok(near(leave.mean, mean.mean, 1e-9));
  assert.ok(mean.std < leave.std);
  assert.equal(mean.used, rows.length);
  assert.equal(leave.filled, 0);
  for (const p of FILL_POLICIES) assert.ok(Number.isFinite(fillSummary(rows, 'morning_visitors', p).mean));
});

test('niceTicks, padDomain and histogram behave', () => {
  assert.deepEqual(niceTicks(0, 10, 5), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(niceTicks(3, 3), [3]);
  const [lo, hi] = padDomain([5, 5]);
  assert.ok(lo < 5 && hi > 5);
  const h = histogram([1, 2, 3, 4, 10], 3);
  assert.equal(h.reduce((s, b) => s + b.count, 0), 5);
  assert.equal(h[2].count, 1);
});

test('polyModel recovers an exact quadratic', () => {
  const x = [-3, -2, -1, 0, 1, 2, 3, 4];
  const y = x.map((v) => 2 + 3 * v - 0.5 * v * v);
  const m = polyModel(x, y, 2);
  m.predict([0, 1, 5]).forEach((p, i) => assert.ok(near(p, [2, 4.5, 4.5][i], 1e-6)));
});

test('inferDtype and pearson', () => {
  assert.equal(inferDtype([1, 2, 3]), 'int64');
  assert.equal(inferDtype([1, null, 3]), 'float64');
  assert.equal(inferDtype(['a', 1]), 'object');
  assert.ok(near(pearson([1, 2, 3], [2, 4, 6]), 1));
  assert.equal(pearson([1, 1, 1], [1, 2, 3]), 0);
});

test('traceLoop covers loop, condition and function call', () => {
  const sum = traceLoop([3, 5, 2], 'sum');
  assert.equal(sum[sum.length - 1].vars.total, 10);
  const max = traceLoop([3, 9, 2], 'max');
  assert.equal(max[max.length - 1].vars.best, 9);
  const fn = traceLoop([100, 130, 90], 'func');
  assert.ok(fn.length > 3);
  assert.ok(fn.every((s) => s.line >= 0 && s.line < LOOP_TASKS.func.lines.length));
  assert.throws(() => traceLoop([], 'sum'));
  assert.throws(() => traceLoop([1], 'nope'));
});

test('sortAnswers gives one valid type per item', () => {
  const a = sortAnswers();
  assert.equal(a.length, 10);
  assert.equal(a.find((x) => x.text === "'True'").kind, 'str');
  assert.equal(a.find((x) => x.text === '[]').kind, 'list');
});

test('regressionData splits disjointly and subsample is deterministic', () => {
  const d = regressionData(rows, 42);
  assert.equal(d.train.idx.length + d.test.idx.length, d.used);
  assert.equal(d.train.idx.filter((i) => d.test.idx.includes(i)).length, 0);
  assert.deepEqual(subsample(50, 10, 3), subsample(50, 10, 3));
  assert.equal(subsample(5, 10, 3).length, 5);
});
