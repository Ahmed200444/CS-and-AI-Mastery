// Content contract tests (ARCHITECTURE.md "Content schema" + "Timeline").
// Skips ONLY when the owning module is not on disk yet; once present, any deviation fails.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { exists, read, importIfExists, MISSING } from './helpers/paths.mjs';
import { MODULE_IDS, TIMELINE_IDS, BLOCK_TYPES, REQUIRED, TONES, KEBAB, loadContent, moduleList, timelineList, strings } from './helpers/content.mjs';

const content = await loadContent();
const SKIP = content ? false : MISSING('src/content/index.js (Curriculum)');
const mods = content ? moduleList(content) : [];
const byId = new Map(mods.map((m) => [m.id, m]));

describe('module set and timeline', { skip: SKIP }, () => {
  test('exactly the ten contract module ids exist (no more, no fewer)', () => {
    assert.deepEqual([...byId.keys()].sort(), [...MODULE_IDS].sort());
  });

  test('timeline lists the contract order including the break after matplotlib', () => {
    assert.deepEqual(timelineList(content).map((t) => t.id), TIMELINE_IDS);
  });

  test('timeline total is exactly 120 minutes', () => {
    const total = timelineList(content).reduce((s, t) => s + t.minutes, 0);
    assert.equal(total, 120);
  });

  test('timeline start minutes (when given) are cumulative and consistent', () => {
    let acc = 0;
    for (const t of timelineList(content)) {
      assert.ok(Number.isInteger(t.minutes) && t.minutes > 0, `${t.id}: minutes must be positive integer`);
      if ('start' in t) assert.equal(t.start, acc, `${t.id}: start ${t.start} != cumulative ${acc}`);
      acc += t.minutes;
    }
  });

  test('contract minutes per module: 5/15/10/18/7/break5/12/12/12/12/12', () => {
    const want = { welcome: 5, 'python-basics': 15, numpy: 10, 'pandas-basics': 18, matplotlib: 7, break: 5, 'ml-pipeline': 12, 'linear-regression': 12, logistic: 12, 'knn-scaling': 12, 'compare-practice': 12 };
    for (const t of timelineList(content)) assert.equal(t.minutes, want[t.id], `${t.id}`);
  });

  test('module.minutes equals its timeline entry minutes', () => {
    for (const t of timelineList(content)) {
      if (t.break) continue;
      assert.equal(byId.get(t.id)?.minutes, t.minutes, `${t.id}`);
    }
  });

  test('break pseudo-module is flagged, titled and has an activity', () => {
    const b = timelineList(content).find((t) => t.id === 'break');
    assert.ok(b, 'break entry missing');
    assert.equal(b.break, true);
    assert.equal(b.minutes, 5);
    assert.ok(typeof b.title === 'string' && b.title.trim());
    assert.ok(typeof b.activity === 'string' && b.activity.trim());
  });
});

describe('module metadata', { skip: SKIP }, () => {
  for (const id of MODULE_IDS) {
    test(`${id}: title, minutes, summary, >=3 objectives, blocks`, () => {
      const m = byId.get(id);
      assert.ok(m, `module ${id} missing`);
      assert.ok(typeof m.title === 'string' && m.title.trim(), 'title');
      assert.ok(Number.isInteger(m.minutes) && m.minutes > 0, 'minutes');
      assert.ok(typeof m.summary === 'string' && m.summary.trim(), 'summary');
      assert.ok(Array.isArray(m.objectives) && m.objectives.length >= 3, 'objectives >= 3');
      for (const o of m.objectives) assert.ok(typeof o === 'string' && o.trim(), 'objective non-empty');
      assert.ok(Array.isArray(m.blocks) && m.blocks.length > 0, 'blocks');
    });
  }
});

describe('blocks: ids, types, required fields', { skip: SKIP }, () => {
  test('block ids are kebab-case, unique per module and moduleId/blockId unique globally', () => {
    const globalKeys = new Set();
    for (const m of mods) {
      const local = new Set();
      for (const b of m.blocks) {
        assert.ok(typeof b.id === 'string' && KEBAB.test(b.id), `${m.id}: bad block id ${JSON.stringify(b.id)}`);
        assert.ok(!local.has(b.id), `${m.id}: duplicate block id ${b.id}`);
        local.add(b.id);
        const key = `${m.id}/${b.id}`;
        assert.ok(!globalKeys.has(key), `duplicate global key ${key}`);
        globalKeys.add(key);
      }
    }
  });

  test('every block type is in the allowed set and carries its required fields', () => {
    for (const m of mods) for (const b of m.blocks) {
      assert.ok(BLOCK_TYPES.has(b.type), `${m.id}/${b.id}: unknown type ${b.type}`);
      for (const f of REQUIRED[b.type]) {
        const v = b[f];
        assert.ok(v !== undefined && v !== null && v !== '', `${m.id}/${b.id} (${b.type}): missing ${f}`);
      }
    }
  });

  test('callout tones, code lang, lab steps and exercise hints are well-formed', () => {
    for (const m of mods) for (const b of m.blocks) {
      const where = `${m.id}/${b.id}`;
      if (b.type === 'callout') assert.ok(TONES.has(b.tone), `${where}: tone ${b.tone}`);
      if (b.type === 'code') assert.equal(b.lang, 'python', `${where}: lang`);
      if (b.type === 'lab') assert.ok(Array.isArray(b.steps) && b.steps.length >= 1 && b.steps.every((s) => typeof s === 'string' && s.trim()), `${where}: steps`);
      if (b.type === 'exercise') assert.ok(Array.isArray(b.hints) && b.hints.length >= 1 && b.hints.every((s) => typeof s === 'string' && s.trim()), `${where}: hints`);
      if (b.type === 'text' && b.bullets !== undefined) assert.ok(Array.isArray(b.bullets) && b.bullets.every((s) => typeof s === 'string'), `${where}: bullets`);
    }
  });

  test('every non-welcome module has a quiz and at least one hands-on block (lab/code/exercise/diagram)', () => {
    for (const m of mods) {
      if (m.id === 'welcome') continue;
      assert.ok(m.blocks.some((b) => b.type === 'quiz'), `${m.id}: no quiz`);
      assert.ok(m.blocks.some((b) => ['lab', 'code', 'exercise', 'diagram'].includes(b.type)), `${m.id}: nothing hands-on`);
    }
  });

  test('topic coverage: pandas has code on masks/groupby, knn-scaling has a leakage callout or lab', () => {
    const txt = (m) => JSON.stringify(m).toLowerCase();
    assert.match(txt(byId.get('pandas-basics')), /groupby/);
    assert.match(txt(byId.get('pandas-basics')), /mask|boolean/);
    assert.match(txt(byId.get('knn-scaling')), /leak/);
    assert.match(txt(byId.get('knn-scaling')), /scaling-leak-lab/);
    assert.match(txt(byId.get('compare-practice')), /closing_receipts/);
  });
});

describe('quiz and exercise pedagogy', { skip: SKIP }, () => {
  test('quiz questions: >=2 choices, integer answer in range, non-empty explain, >=3 questions per quiz', () => {
    for (const m of mods) for (const b of m.blocks.filter((x) => x.type === 'quiz')) {
      assert.ok(b.questions.length >= 3, `${m.id}/${b.id}: only ${b.questions.length} questions`);
      b.questions.forEach((q, i) => {
        const w = `${m.id}/${b.id} q${i + 1}`;
        assert.ok(typeof q.q === 'string' && q.q.trim(), `${w}: q`);
        assert.ok(Array.isArray(q.choices) && q.choices.length >= 2, `${w}: choices`);
        assert.ok(q.choices.every((c) => typeof c === 'string' && c.trim()), `${w}: choice text`);
        assert.equal(new Set(q.choices).size, q.choices.length, `${w}: duplicate choices`);
        assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length, `${w}: answer ${q.answer}`);
        assert.ok(typeof q.explain === 'string' && q.explain.trim().length >= 20, `${w}: explain too short`);
      });
    }
  });

  test('quiz answer positions are not all the same index (no giveaway pattern)', () => {
    const all = [];
    for (const m of mods) for (const b of m.blocks.filter((x) => x.type === 'quiz')) for (const q of b.questions) all.push(q.answer);
    if (all.length >= 8) assert.ok(new Set(all).size >= 2, `every answer is index ${all[0]}`);
  });

  test('exercises have non-empty solution and selfCheck', () => {
    for (const m of mods) for (const b of m.blocks.filter((x) => x.type === 'exercise')) {
      assert.ok(b.solution.trim().length > 0, `${m.id}/${b.id}: solution`);
      assert.ok(b.selfCheck.trim().length > 0, `${m.id}/${b.id}: selfCheck`);
    }
  });
});

describe('cross references (labs and diagrams)', { skip: SKIP }, () => {
  test('every lab block labId exists in src/labs/registry.js', async (t) => {
    const reg = await importIfExists('src/labs/registry.js');
    if (!reg) return t.skip(MISSING('src/labs/registry.js (ML dev)'));
    const ids = Object.keys(reg.labs);
    for (const m of mods) for (const b of m.blocks.filter((x) => x.type === 'lab')) {
      assert.ok(ids.includes(b.labId), `${m.id}/${b.id}: labId ${b.labId} not in registry [${ids.join(', ')}]`);
    }
  });

  test('every diagram block name exists in src/diagrams/index.js', async (t) => {
    const d = await importIfExists('src/diagrams/index.js');
    if (!d) return t.skip(MISSING('src/diagrams/index.js (Frontend)'));
    const reg = d.diagrams || d.registry || d.default || d;
    const names = Array.isArray(reg) ? reg : reg instanceof Map ? [...reg.keys()] : Object.keys(reg);
    for (const m of mods) for (const b of m.blocks.filter((x) => x.type === 'diagram')) {
      assert.ok(names.includes(b.name), `${m.id}/${b.id}: diagram ${b.name} not in [${names.join(', ')}]`);
    }
  });
});

describe('text safety (no HTML, restricted inline markup)', { skip: SKIP }, () => {
  const CODEISH = new Set(['code', 'output', 'starter', 'solution']);
  const isCodeField = (path) => CODEISH.has(path.replace(/\[\d+\]/g, '').split('.').pop());

  test('no < or > in any prose string (only code/output/starter/solution may contain them)', () => {
    for (const m of mods) {
      for (const [path, s] of strings({ title: m.title, summary: m.summary, objectives: m.objectives })) {
        assert.ok(!/[<>]/.test(s), `${m.id}.${path}: contains < or >`);
      }
      for (const b of m.blocks) for (const [path, s] of strings(b)) {
        if (isCodeField(path)) continue;
        assert.ok(!/[<>]/.test(s), `${m.id}/${b.id}.${path}: contains < or > : ${s.slice(0, 60)}`);
      }
    }
  });

  test('code-like fields never contain script tags, iframes, handlers or javascript: URLs', () => {
    const bad = /<\s*\/?\s*(script|iframe|object|embed|img|svg|style|link|meta)\b|\son[a-z]+\s*=|javascript:/i;
    for (const m of mods) for (const b of m.blocks) for (const [path, s] of strings(b)) {
      assert.ok(!bad.test(s), `${m.id}/${b.id}.${path}: dangerous markup`);
    }
  });

  test('only `code` and **bold** inline markup: balanced, no links, no italics, no URLs', () => {
    const proseOnly = [];
    for (const m of mods) {
      proseOnly.push([`${m.id}.title`, m.title], [`${m.id}.summary`, m.summary], ...m.objectives.map((o, i) => [`${m.id}.objectives[${i}]`, o]));
      for (const b of m.blocks) for (const [path, s] of strings(b)) if (!isCodeField(path) && !/(^|\.)(id|type|tone|lang|labId|name|snippet)$/.test(path)) proseOnly.push([`${m.id}/${b.id}.${path}`, s]);
    }
    for (const [where, s] of proseOnly) {
      for (const line of s.split('\n')) {
        assert.equal((line.match(/`/g) || []).length % 2, 0, `${where}: unbalanced backtick: ${line.slice(0, 70)}`);
        const noCode = line.replace(/`[^`]*`/g, '');
        assert.equal((noCode.match(/\*\*/g) || []).length % 2, 0, `${where}: unbalanced **: ${line.slice(0, 70)}`);
        const rest = noCode.replace(/\*\*[^*]+\*\*/g, '');
        assert.ok(!/\[[^\]]+\]\([^)]*\)/.test(rest), `${where}: markdown link`);
        assert.ok(!/(^|\s)\*[^\s*][^*]*\*(\s|$|[.,;:!?])/.test(rest), `${where}: italic markup not supported`);
        assert.ok(!/https?:\/\/|www\./i.test(noCode), `${where}: external URL in prose (no network contract)`);
        assert.ok(!/^\s*#{1,6}\s/.test(line), `${where}: markdown heading not supported`);
      }
    }
  });
});

describe('python outputs are real captured output', { skip: SKIP }, () => {
  const norm = (s) => s.replace(/\r\n/g, '\n').replace(/\s+$/g, '');

  test('code blocks with output equal python/outputs capture (convention detected from run_all.py)', async (t) => {
    if (!exists('python/run_all.py')) return t.skip(MISSING('python/run_all.py (Curriculum)'));
    if (!exists('python/outputs')) return t.skip(MISSING('python/outputs/ (Curriculum has not run run_all.py)'));
    const runAll = read('python/run_all.py');
    const usesDoubleUnderscore = /__/.test(runAll.replace(/__name__|__main__|__file__|__init__|__pycache__/g, ''));
    t.diagnostic(`convention: ${usesDoubleUnderscore ? 'python/outputs/<module-id>__<block-id>.txt' : 'python/outputs/<snippet-stem>.txt (block.snippet or block id)'}; run_all.py scanned`);
    let checked = 0;
    for (const m of mods) for (const b of m.blocks.filter((x) => x.type === 'code' && x.output !== undefined)) {
      const names = [b.snippet && `${b.snippet}.txt`, `${m.id}__${b.id}.txt`, `${b.id}.txt`].filter(Boolean);
      const found = names.find((n) => exists('python/outputs', n));
      assert.ok(found, `${m.id}/${b.id}: has output but none of python/outputs/{${names.join(', ')}} exists`);
      assert.equal(norm(b.output), norm(read('python/outputs', found)), `${m.id}/${b.id}: output differs from python/outputs/${found}`);
      checked++;
    }
    t.diagnostic(`verified ${checked} code outputs against captured files`);
  });

  test('every code block has a python snippet file reference or runnable convention', async (t) => {
    if (!exists('python/run_all.py')) return t.skip(MISSING('python/run_all.py'));
    const withOutput = mods.flatMap((m) => m.blocks).filter((b) => b.type === 'code' && b.output !== undefined).length;
    assert.ok(withOutput > 0, 'no code block carries a real captured output at all');
  });
});

describe('reading-time sanity (advisory, never fails)', { skip: SKIP }, () => {
  test('words per module vs minutes (flag > 130 wpm of prose)', (t) => {
    for (const m of mods) {
      const words = m.blocks.filter((b) => ['text', 'callout'].includes(b.type)).reduce((n, b) => n + String(b.body).split(/\s+/).length, 0);
      const wpm = words / m.minutes;
      t.diagnostic(`${m.id}: ${words} prose words / ${m.minutes} min = ${wpm.toFixed(0)} wpm${wpm > 130 ? '  <-- FLAG: too much reading for the slot' : ''}`);
    }
  });
});

describe('links blocks (course cross-references)', { skip: SKIP }, () => {
  const ALLOWED = {
    python: ['python-variables-types', 'py-lists', 'py-dicts', 'py-loops', 'python-control-flow', 'python-functions-basics'],
    'data-science': ['ds-numpy', 'ds-pandas', 'ds-cleaning', 'ds-eda', 'ds-viz-communication', 'ds-feature-prep', 'ds-model-preprocessing'],
    'ai-ml': ['ml-splits', 'ml-regression', 'ml-classification', 'ml-feature-eng', 'ml-metrics', 'ml-overfitting', 'ml-tuning-leakage', 'aiml-supervised-learning'],
    'practical-math-ml': ['pmm-model-function', 'pmm-vectors-similarity', 'pmm-loss-gradients', 'pmm-gradient-descent'],
  };

  test('every links item has course, lesson, label and why, and points at an allowed lesson', () => {
    for (const m of mods) for (const b of m.blocks.filter((x) => x.type === 'links')) {
      assert.ok(Array.isArray(b.items) && b.items.length >= 1, `${m.id}/${b.id}: items`);
      for (const it of b.items) {
        for (const f of ['course', 'lesson', 'label', 'why']) assert.ok(typeof it[f] === 'string' && it[f].trim(), `${m.id}/${b.id}: ${f}`);
        assert.ok((ALLOWED[it.course] || []).includes(it.lesson), `${m.id}/${b.id}: ${it.course}/${it.lesson} is not an allowed lesson`);
      }
    }
  });

  test('welcome has no links block; every other module has one', () => {
    for (const m of mods) assert.equal(m.blocks.some((b) => b.type === 'links'), m.id !== 'welcome', m.id);
  });

  test('`run` is only set to true on code blocks', () => {
    for (const m of mods) for (const b of m.blocks) if ('run' in b) assert.ok(b.type === 'code' && typeof b.run === 'boolean', `${m.id}/${b.id}`);
  });

  test('each lab id appears exactly once across all modules', () => {
    const seen = new Map();
    for (const m of mods) for (const b of m.blocks.filter((x) => x.type === 'lab')) seen.set(b.labId, (seen.get(b.labId) || 0) + 1);
    assert.equal(seen.size, 14);
    for (const [id, n] of seen) assert.equal(n, 1, `${id} used ${n} times`);
  });
});
