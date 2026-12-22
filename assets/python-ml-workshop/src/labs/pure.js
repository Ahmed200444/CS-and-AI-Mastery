// Pure (DOM-free, testable) helpers used by several labs.
import { linearRegression, polyFeatures, median, mean, completeRowIndices, trainTestSplit, shuffleIndices } from '../ml/index.js';

/* ---------- tiny Python value model for types-lab (a teaching re-implementation, not Python) ---------- */

const ok = (kind, value) => ({ ok: true, kind, value });
const bad = (error) => ({ ok: false, error });

function splitTopLevel(inner) {
  const parts = [];
  let depth = 0;
  let quote = '';
  let cur = '';
  for (const ch of inner) {
    if (quote) { if (ch === quote) quote = ''; cur += ch; continue; }
    if (ch === '"' || ch === "'") quote = ch;
    if (ch === '[') depth += 1;
    if (ch === ']') depth -= 1;
    if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  parts.push(cur);
  return parts;
}

/** parsePyLiteral("3.5") -> { ok, kind:'int'|'float'|'str'|'bool'|'NoneType'|'list', value } | { ok:false, error } */
export function parsePyLiteral(text, depth = 0) {
  const s = String(text).trim();
  if (s === '') return bad('Type a value, for example 3, 2.5, "cafe", True, None or [1, 2].');
  if (/^[+-]?\d+$/.test(s)) return ok('int', Number(s));
  if (/^[+-]?(\d+\.\d*|\.\d+|\d+(?=[eE]))([eE][+-]?\d+)?$/.test(s)) return ok('float', Number(s));
  if (s === 'True' || s === 'False') return ok('bool', s === 'True');
  if (s === 'None') return ok('NoneType', null);
  const q = /^"([^"]*)"$|^'([^']*)'$/.exec(s);
  if (q) return ok('str', q[1] ?? q[2]);
  if (s.startsWith('[') && s.endsWith(']') && depth < 3) return parseList(s.slice(1, -1), depth);
  return bad(`Python reads \`${s}\` as a variable name, not a value. Put quotes around text to make a string, e.g. "${s}".`);
}

function parseList(inner, depth) {
  if (inner.trim() === '') return ok('list', []);
  const items = [];
  for (const part of splitTopLevel(inner)) {
    const r = parsePyLiteral(part, depth + 1);
    if (!r.ok) return r;
    items.push(r);
  }
  return ok('list', items);
}

/** Python-style repr of a parsed value. */
export function pyRepr(v) {
  if (v.kind === 'int') return String(v.value);
  if (v.kind === 'float') return Number.isInteger(v.value) && Math.abs(v.value) < 1e16 ? v.value.toFixed(1) : String(v.value);
  if (v.kind === 'str') return `'${v.value}'`;
  if (v.kind === 'bool') return v.value ? 'True' : 'False';
  if (v.kind === 'NoneType') return 'None';
  return `[${v.value.map(pyRepr).join(', ')}]`;
}

const isNum = (v) => v.kind === 'int' || v.kind === 'float' || v.kind === 'bool';
const numVal = (v) => (v.kind === 'bool' ? Number(v.value) : v.value);
const unsupported = (op, a, b) => bad(`TypeError: unsupported operand type(s) for ${op}: '${a.kind}' and '${b.kind}'`);

function addValues(a, b) {
  if (isNum(a) && isNum(b)) return arith(a, b, numVal(a) + numVal(b));
  if (a.kind === 'str' && b.kind === 'str') return ok('str', a.value + b.value);
  if (a.kind === 'list' && b.kind === 'list') return ok('list', [...a.value, ...b.value]);
  if (a.kind === 'str' || a.kind === 'list') return bad(`TypeError: can only concatenate ${a.kind} (not "${b.kind}") to ${a.kind}`);
  return unsupported('+', a, b);
}

function arith(a, b, value) {
  const bothInt = (a.kind === 'int' || a.kind === 'bool') && (b.kind === 'int' || b.kind === 'bool');
  return ok(bothInt ? 'int' : 'float', value);
}

function mulValues(a, b) {
  if (isNum(a) && isNum(b)) return arith(a, b, numVal(a) * numVal(b));
  const seq = a.kind === 'str' || a.kind === 'list' ? a : b;
  const other = seq === a ? b : a;
  if ((seq.kind === 'str' || seq.kind === 'list') && (other.kind === 'int' || other.kind === 'bool')) {
    const times = Math.max(0, numVal(other));
    return seq.kind === 'str' ? ok('str', seq.value.repeat(times)) : ok('list', Array.from({ length: times }, () => seq.value).flat());
  }
  if (seq.kind === 'str' || seq.kind === 'list') return bad(`TypeError: can't multiply sequence by non-int of type '${other.kind}'`);
  return unsupported('*', a, b);
}

/** pyBinaryOp(a, '+', b) on parsed values -> { ok, kind, value } | { ok:false, error } */
export function pyBinaryOp(a, op, b) {
  if (op === '+') return addValues(a, b);
  if (op === '*') return mulValues(a, b);
  if (!isNum(a) || !isNum(b)) return unsupported(op, a, b);
  if (op === '-') return arith(a, b, numVal(a) - numVal(b));
  if (op === '/') return numVal(b) === 0 ? bad('ZeroDivisionError: division by zero') : ok('float', numVal(a) / numVal(b));
  return bad(`Unknown operator ${op}`);
}

/* ---------- pandas-ish masks, groupby, missing values ---------- */

const COMPARE = {
  '>': (a, b) => a > b, '>=': (a, b) => a >= b, '<': (a, b) => a < b,
  '<=': (a, b) => a <= b, '==': (a, b) => a === b, '!=': (a, b) => a !== b,
};
export const MASK_OPS = Object.freeze(Object.keys(COMPARE));

/** Boolean mask like `df[col] > value`. Missing (NaN) compares False for everything except != (as in pandas). */
export function maskFor(rows, { col, op, value }) {
  const cmp = COMPARE[op];
  if (!cmp) throw new Error(`Unknown comparison "${op}".`);
  return rows.map((r) => (r[col] === null || r[col] === undefined ? op === '!=' : cmp(r[col], value)));
}

export function combineMasks(a, b, how) {
  if (how === 'none') return [...a];
  return a.map((v, i) => (how === 'and' ? v && b[i] : v || b[i]));
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** groupSummary(rows, by) -> [{key, n, meanSales, busyRate, meanVisitors}] ordered naturally. */
export function groupSummary(rows, by) {
  const groups = new Map();
  rows.forEach((r) => {
    const k = r[by];
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  });
  const keys = [...groups.keys()].sort((a, b) => (by === 'weekday' ? WEEKDAYS.indexOf(a) - WEEKDAYS.indexOf(b) : a - b));
  return keys.map((key) => {
    const g = groups.get(key);
    const vis = g.map((r) => r.morning_visitors).filter((v) => v !== null);
    return {
      key, n: g.length, meanSales: mean(g.map((r) => r.sales_eur)),
      busyRate: g.reduce((s, r) => s + r.busy, 0) / g.length, meanVisitors: vis.length ? mean(vis) : null,
    };
  });
}

export const FILL_POLICIES = Object.freeze(['leave', 'drop', 'mean', 'median', 'weekday-median']);

/** fillSummary(rows, col, policy) -> { used, filled, value, mean, std } describing the column after the policy. */
export function fillSummary(rows, col, policy) {
  const seen = rows.map((r) => r[col]).filter((v) => v !== null);
  let values = seen;
  let fillValue = null;
  if (policy === 'mean') fillValue = mean(seen);
  if (policy === 'median') fillValue = median(seen);
  if (fillValue !== null) values = rows.map((r) => (r[col] === null ? fillValue : r[col]));
  if (policy === 'weekday-median') values = weekdayFilled(rows, col);
  const m = mean(values);
  const sd = Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / values.length);
  return { used: values.length, filled: values.length - seen.length, value: fillValue, mean: m, std: sd };
}

function weekdayFilled(rows, col) {
  const med = {};
  for (const d of WEEKDAYS) {
    const v = rows.filter((r) => r.weekday === d && r[col] !== null).map((r) => r[col]);
    med[d] = v.length ? median(v) : null;
  }
  return rows.map((r) => (r[col] === null ? med[r.weekday] : r[col]));
}

/* ---------- numbers for charts ---------- */

/** niceTicks(min, max, count) -> ascending tick values on round numbers inside [min, max]. */
export function niceTicks(min, max, count = 5) {
  if (!(max > min)) return [min];
  const raw = (max - min) / Math.max(1, count);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  const out = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

/** padDomain(values, frac) -> [lo, hi] with a little padding; never zero width. */
export function padDomain(values, frac = 0.05) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = (hi - lo || Math.abs(hi) || 1) * frac;
  return [lo - pad, hi + pad];
}

/** histogram(values, bins) -> [{lo, hi, count}], last bin includes its upper edge. */
export function histogram(values, bins) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const w = (hi - lo) / bins || 1;
  const out = Array.from({ length: bins }, (_, i) => ({ lo: lo + i * w, hi: lo + (i + 1) * w, count: 0 }));
  for (const v of values) out[Math.min(bins - 1, Math.floor((v - lo) / w))].count += 1;
  return out;
}

/* ---------- polynomial least squares (fit-lab) ---------- */

/** polyModel(x, y, degree): least squares on x rescaled to [-1, 1] (keeps the normal equation well conditioned). */
export function polyModel(x, y, degree) {
  const lo = Math.min(...x);
  const hi = Math.max(...x);
  const mid = (lo + hi) / 2;
  const half = (hi - lo) / 2 || 1;
  const scale = (v) => (v - mid) / half;
  const fit = linearRegression.fit(polyFeatures(x.map(scale), degree), y);
  return {
    degree, intercept: fit.intercept, coef: [...fit.coef], mid, half,
    predict: (xs) => fit.predict(polyFeatures(xs.map(scale), degree)),
  };
}

/** inferDtype(values) -> the pandas dtype name a column of parsed CSV cells would get. */
export function inferDtype(values) {
  const seen = values.filter((v) => v !== null && v !== undefined);
  if (seen.some((v) => typeof v === 'string')) return 'object';
  const hasMissing = seen.length < values.length;
  if (!hasMissing && seen.every((v) => Number.isInteger(v))) return 'int64';
  return 'float64';
}

/** Pearson correlation of two equal-length numeric arrays (0 if either is constant). */
export function pearson(x, y) {
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0; let sxx = 0; let syy = 0;
  x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sxx += (v - mx) ** 2; syy += (y[i] - my) ** 2; });
  return sxx === 0 || syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
}

/* ---------- loop tracing (loop-trace): loops, conditions, a function call ---------- */

export const BUSY_VISITORS = 120; // hand-set threshold used only by the function example

export const LOOP_TASKS = Object.freeze({
  sum: {
    label: 'Loop: add up the visitors', vars: ['visitors', 'total'],
    lines: ['total = 0', 'for visitors in first_days:', '    total = total + visitors', 'print(total)'],
  },
  max: {
    label: 'Condition: find the busiest morning', vars: ['visitors', 'best'],
    lines: ['best = 0', 'for visitors in first_days:', '    if visitors > best:', '        best = visitors', 'print(best)'],
  },
  func: {
    label: `Function call: label each day (threshold ${BUSY_VISITORS})`, vars: ['visitors', 'label'],
    lines: [`threshold = ${BUSY_VISITORS}`, 'def label(visitors):', '    if visitors >= threshold:', '        return "busy"', '    return "quiet"',
      'for visitors in first_days:', '    print(visitors, label(visitors))'],
  },
});

const step = (line, note, vars) => ({ line, note, vars });

function traceAccumulate(values, task) {
  const acc = task === 'sum' ? 'total' : 'best';
  const steps = [step(0, `Create \`${acc}\` and set it to 0.`, { visitors: null, [acc]: 0 })];
  let cur = 0;
  for (const v of values) {
    steps.push(step(1, `The loop takes the next value: \`visitors = ${v}\`.`, { visitors: v, [acc]: cur }));
    if (task === 'sum') {
      steps.push(step(2, `\`total = ${cur} + ${v}\` = ${cur + v}.`, { visitors: v, total: cur + v }));
      cur += v;
    } else {
      const larger = v > cur;
      steps.push(step(2, `Is ${v} > ${cur}? ${larger ? 'True' : 'False'}.`, { visitors: v, best: cur }));
      if (larger) { steps.push(step(3, `\`best = ${v}\`.`, { visitors: v, best: v })); cur = v; }
    }
  }
  steps.push(step(task === 'sum' ? 3 : 4, `\`print(${acc})\` shows ${cur}.`, { visitors: values[values.length - 1] ?? null, [acc]: cur }));
  return steps;
}

function traceFunction(values) {
  const steps = [
    step(0, `Create \`threshold\` = ${BUSY_VISITORS}.`, { visitors: null, label: null }),
    step(1, 'Define `label`. Defining a function does not run its body; it only stores it.', { visitors: null, label: null }),
  ];
  for (const v of values) {
    const result = v >= BUSY_VISITORS ? 'busy' : 'quiet';
    steps.push(step(5, `The loop takes the next value: \`visitors = ${v}\`.`, { visitors: v, label: null }));
    steps.push(step(6, `Call \`label(${v})\`: Python jumps into the function with its parameter \`visitors = ${v}\`.`, { visitors: v, label: null }));
    steps.push(step(2, `Is ${v} >= ${BUSY_VISITORS}? ${v >= BUSY_VISITORS ? 'True' : 'False'}.`, { visitors: v, label: null }));
    steps.push(step(result === 'busy' ? 3 : 4, `The function returns "${result}" and control goes back to the caller.`, { visitors: v, label: result }));
    steps.push(step(6, `\`print\` shows: ${v} ${result}.`, { visitors: v, label: result }));
  }
  return steps;
}

/** traceLoop(values, 'sum'|'max'|'func') -> [{ line, note, vars }] one entry per executed line. */
export function traceLoop(values, task) {
  if (!LOOP_TASKS[task]) throw new Error(`Unknown loop task "${task}".`);
  if (!Array.isArray(values) || values.length === 0) throw new Error('traceLoop needs at least one value.');
  return task === 'func' ? traceFunction(values) : traceAccumulate(values, task);
}

/* ---------- type sorter (types-lab) ---------- */

export const SORTER_TYPES = Object.freeze(['int', 'float', 'str', 'bool', 'NoneType', 'list']);
export const SORTER_ITEMS = Object.freeze(['7', '7.0', '"7"', 'False', 'None', '[7, 8]', '"temp_c"', '-0.5', "'True'", '[]']);

/** sortAnswers(): the correct type of each sorter item according to parsePyLiteral. */
export function sortAnswers() {
  return SORTER_ITEMS.map((text) => ({ text, kind: parsePyLiteral(text).kind }));
}

/* ---------- regression task: morning_visitors -> sales_eur ---------- */

/** regressionData(rows, seed, testFraction) -> {train, test} each {idx, x, y}, over rows with both columns observed. */
export function regressionData(rows, seed = 42, testFraction = 0.25) {
  const used = completeRowIndices(rows, ['morning_visitors', 'sales_eur']);
  const split = trainTestSplit(used.length, testFraction, seed);
  const part = (positions) => {
    const idx = positions.map((i) => used[i]);
    return { idx, x: idx.map((i) => rows[i].morning_visitors), y: idx.map((i) => rows[i].sales_eur) };
  };
  return { used: used.length, train: part(split.train), test: part(split.test) };
}

/** Deterministic subset of `idx` positions: the first n of a seeded shuffle. */
export function subsample(length, n, seed) {
  return shuffleIndices(length, seed).slice(0, Math.min(n, length)).sort((a, b) => a - b);
}
