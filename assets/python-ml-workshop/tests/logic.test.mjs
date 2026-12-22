// DOM-free behavioural tests of pure logic: store schema validation, router parsing, quiz scoring, dom helpers.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { exists, importIfExists, MISSING } from './helpers/paths.mjs';
import { importWithStorage, memoryStorage, blockedStorage, quotaStorage, storeApi, pick, STORE_KEY } from './helpers/fakes.mjs';

const HAS_STORE = exists('src/core/store.js');
const GOOD = { v: 1, done: { 'numpy/intro': true }, quiz: { 'numpy/q1': { picked: [0, 2], correct: 1 } }, labs: { 'vector-lab': true }, last: '#/lesson/numpy' };
const isPlain = (o) => o && typeof o === 'object' && !Array.isArray(o);
const DEFAULT_SHAPE = (s) => isPlain(s) && s.v === 1 && isPlain(s.done) && isPlain(s.quiz) && isPlain(s.labs);

/** Load state through whichever entry the module exposes. */
async function stateFrom(storage) {
  const mod = await importWithStorage('src/core/store.js', storage);
  const api = storeApi(mod);
  let s;
  if (api.load) s = api.load();
  if (!isPlain(s) && api.get) s = api.get();
  return { mod, api, state: s };
}

describe('store.js: testability contract', { skip: HAS_STORE ? false : MISSING('src/core/store.js (Frontend)') }, () => {
  test('exports a load or validate function (REQUIRED so schema logic is testable without a browser)', async () => {
    const mod = await importWithStorage('src/core/store.js', memoryStorage());
    const api = storeApi(mod);
    assert.ok(api.load || api.validate, `store.js must export init()/loadState() and/or sanitize(raw): found exports [${Object.keys(mod).join(', ')}]`);
  });
  test('importing with blocked storage (SecurityError on every access) does not throw', async () => {
    await importWithStorage('src/core/store.js', blockedStorage());
  });
});

describe('store.js: schema validation and resilience', { skip: HAS_STORE ? false : MISSING('src/core/store.js (Frontend)') }, () => {
  test('empty storage yields the default {v:1, done, quiz, labs} state', async () => {
    const { state } = await stateFrom(memoryStorage());
    assert.ok(DEFAULT_SHAPE(state), `unexpected default state: ${JSON.stringify(state)}`);
    assert.deepEqual(Object.keys(state.done), []);
  });

  test('prototype-named keys in saved progress are dropped', async () => {
    const { sanitize } = await importIfExists('src/core/store.js');
    const raw = JSON.parse('{"v":1,"done":{"constructor":true},"quiz":{"__proto__":{"picked":[1],"correct":3}}}');
    const clean = sanitize(raw);
    assert.equal(clean.quiz['any/quiz'], undefined);
    assert.equal(Object.getPrototypeOf(clean.quiz), Object.prototype);
    assert.deepEqual(Object.keys(clean.done), []);
    assert.equal(clean.quiz.picked, undefined);
  });
  test('valid persisted state under key csai_pyml_workshop_v1 round-trips', async () => {
    const { state } = await stateFrom(memoryStorage({ [STORE_KEY]: JSON.stringify(GOOD) }));
    assert.equal(state.done['numpy/intro'], true);
    assert.equal(state.labs['vector-lab'], true);
    assert.deepEqual(state.quiz['numpy/q1'].picked, [0, 2]);
  });

  for (const [name, raw] of [['truncated JSON', '{"v":1,"done":{'], ['not JSON', 'hello'], ['JSON null', 'null'], ['JSON array', '[1,2,3]'], ['JSON number', '42'], ['empty string', ''], ['wrong version', JSON.stringify({ ...GOOD, v: 2 })], ['version string', JSON.stringify({ ...GOOD, v: '1' })]]) {
    test(`corrupt storage (${name}) falls back to a clean default and does not throw`, async () => {
      const { state } = await stateFrom(memoryStorage({ [STORE_KEY]: raw }));
      assert.ok(DEFAULT_SHAPE(state), `state after ${name}: ${JSON.stringify(state)}`);
      assert.equal(Object.keys(state.done).length, 0);
    });
  }

  test('__proto__ / constructor / prototype keys cannot pollute Object.prototype', async () => {
    const evil = '{"v":1,"done":{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},"ok/block":true},"quiz":{"__proto__":{"polluted":true}},"labs":{"__proto__":{"polluted":true}}}';
    const { state } = await stateFrom(memoryStorage({ [STORE_KEY]: evil }));
    assert.equal({}.polluted, undefined, 'Object.prototype polluted');
    assert.equal(Object.prototype.polluted, undefined);
    assert.equal(state.done.polluted, undefined);
    assert.equal(Object.hasOwn(state.done, '__proto__'), false, '__proto__ survived as own key');
    assert.equal(Object.hasOwn(state.done, 'constructor'), false, 'constructor survived as own key');
  });

  test('wrong-typed members are dropped or coerced, never kept as-is', async () => {
    const bad = { v: 1, done: { a: 'yes', b: 1, c: true, d: { x: 1 } }, quiz: { q1: { picked: 'zero', correct: 'many' }, q2: 'oops', q3: { picked: [0, 1], correct: 1 } }, labs: { l1: 'true', l2: true }, last: { x: 1 } };
    const { state } = await stateFrom(memoryStorage({ [STORE_KEY]: JSON.stringify(bad) }));
    for (const v of Object.values(state.done)) assert.equal(v, true, `non-boolean in done: ${JSON.stringify(state.done)}`);
    for (const v of Object.values(state.labs)) assert.equal(v, true, 'non-boolean in labs');
    for (const q of Object.values(state.quiz)) { assert.ok(Array.isArray(q.picked), 'quiz.picked must be array'); assert.ok(Number.isInteger(q.correct), 'quiz.correct must be integer'); }
    assert.ok(state.last == null || typeof state.last === 'string' || typeof state.last?.route === 'string', `last must be a route string or null, got ${JSON.stringify(state.last)}`);
  });

  test('unknown top-level keys and oversized/long keys are not carried into state', async () => {
    const big = { ...GOOD, evil: '<script>alert(1)</script>', done: { ...GOOD.done, ['x'.repeat(5000)]: true } };
    const { state } = await stateFrom(memoryStorage({ [STORE_KEY]: JSON.stringify(big) }));
    assert.equal(state.evil, undefined, 'unknown key kept');
    assert.ok(Object.keys(state.done).every((k) => k.length < 200), 'absurdly long key kept');
  });

  test('blocked storage (SecurityError) falls back to in-memory state', async () => {
    const { api, state } = await stateFrom(blockedStorage());
    assert.ok(DEFAULT_SHAPE(state));
    if (api.markDone) { api.markDone('numpy/intro'); const after = api.get ? api.get() : null; if (isPlain(after)) assert.equal(after.done['numpy/intro'], true, 'in-memory fallback must keep working'); }
  });

  test('quota error on write does not throw and the in-memory value is kept', async () => {
    const { api } = await stateFrom(quotaStorage({ [STORE_KEY]: JSON.stringify(GOOD) }));
    if (!(api.markDone || api.save)) return;
    assert.doesNotThrow(() => { if (api.markDone) api.markDone('numpy/new-block'); else api.save(GOOD); });
    if (api.markDone && api.get) { const s = api.get(); if (isPlain(s)) assert.equal(s.done['numpy/new-block'], true); }
  });

  test('reset clears progress in state and storage', async (t) => {
    const storage = memoryStorage({ [STORE_KEY]: JSON.stringify(GOOD) });
    const { api } = await stateFrom(storage);
    if (!api.reset) return t.skip('store.js exports no reset function (resetProgress) - required by "Reset progress" button');
    api.reset();
    const raw = storage.getItem(STORE_KEY);
    if (raw !== null) assert.equal(Object.keys(JSON.parse(raw).done || {}).length, 0, 'reset left done entries in storage');
    if (api.get) { const s = api.get(); if (isPlain(s)) assert.equal(Object.keys(s.done).length, 0); }
  });

  test('no personal data: persisted JSON has only the contract keys', async () => {
    const storage = memoryStorage();
    const { api } = await stateFrom(storage);
    if (api.markDone) api.markDone('numpy/intro');
    const raw = storage.getItem(STORE_KEY);
    if (raw) assert.ok(Object.keys(JSON.parse(raw)).every((k) => ['v', 'done', 'quiz', 'labs', 'last', 'theme'].includes(k)), `unexpected keys in ${raw}`);
  });
});

describe('router parse function', { skip: exists('src/core/router.js') ? false : MISSING('src/core/router.js (Frontend)') }, () => {
  const load = async () => { const m = await importIfExists('src/core/router.js'); return pick(m, ['parseRoute', 'parseHash', 'parseLocation', 'parse', 'matchRoute']); };
  test('parses lesson, present (with slide index), project, about, home, and survives garbage', async (t) => {
    const parse = await load();
    if (!parse) return t.skip('router.js exports no pure parse function: export parseRoute(hash) -> {name, moduleId?, slide?}');
    const j = (h) => JSON.stringify(parse(h));
    assert.match(j('#/lesson/numpy'), /lesson/); assert.match(j('#/lesson/numpy'), /numpy/);
    assert.match(j('#/present/numpy/3'), /present/); assert.match(j('#/present/numpy/3'), /3/);
    assert.match(j('#/project'), /project/); assert.match(j('#/about'), /about/);
    for (const h of ['', '#', '#/', '#/nope', '#/lesson/', '#/lesson/__proto__', '#/lesson/../../etc/passwd', '#/present/numpy/-1', '#/present/numpy/abc', '#/lesson/<script>alert(1)</script>', '#/lesson/' + 'a'.repeat(10000)]) assert.doesNotThrow(() => parse(h), `parse(${h.slice(0, 30)})`);
    assert.equal({}.polluted, undefined);
    assert.ok(!/\.\./.test(j('#/lesson/../../etc/passwd')) || /not|home|404|unknown/i.test(j('#/lesson/../../etc/passwd')), 'path traversal segment should not be echoed as a module id');
  });
});

describe('quiz scoring', { skip: exists('src/core/quiz.js') ? false : MISSING('src/core/quiz.js (Frontend)') }, () => {
  test('pure scoring function marks the right/wrong choice and counts correct answers', async (t) => {
    const m = await importIfExists('src/core/quiz.js');
    const grade = pick(m, ['gradeQuestion', 'isCorrect', 'checkAnswer', 'grade']);
    const score = pick(m, ['scoreQuiz', 'score', 'tally']);
    if (!grade && !score) return t.skip('quiz.js exports no pure scorer: export gradeQuestion(question, pickedIndex)->boolean and scoreQuiz(questions, picked[])->{correct,total}');
    const qs = [{ q: 'a', choices: ['x', 'y', 'z'], answer: 1, explain: 'e' }, { q: 'b', choices: ['x', 'y'], answer: 0, explain: 'e' }];
    if (grade) { assert.ok(grade(qs[0], 1)); assert.ok(!grade(qs[0], 0)); assert.ok(!grade(qs[0], 7)); assert.ok(!grade(qs[0], -1)); assert.ok(!grade(qs[0], undefined)); }
    if (score) { const r = score(qs, [1, 1]); assert.equal(JSON.stringify(r).match(/1/) !== null, true); }
  });
});

describe('dom.js pure helpers (lead-owned)', () => {
  test('fmt() formats numbers without trailing dot or lost digits', async () => {
    const { fmt } = await importIfExists('src/core/dom.js');
    const cases = [[2, undefined, '2'], [1.5, undefined, '1.5'], [100, undefined, '100'], [10, 0, '10'], [0, undefined, '0'], [1200, undefined, '1200'], [0.1234567, 3, '0.123'], [0.5, 2, '0.5'], [-3.1, undefined, '-3.1'], [null, undefined, '\u2014'], [NaN, undefined, '\u2014']];
    for (const [x, d, want] of cases) assert.equal(d === undefined ? fmt(x) : fmt(x, d), want, `fmt(${x}${d === undefined ? '' : ', ' + d})`);
  });
});
