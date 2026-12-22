// split-lab: a seeded train/test split with the ceil rule, strip view and checks.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, sliderField, numberField, dataTable, codeBlock, calc, textAlt, pct, stats } from './kit.js';
import { chart, marker, legend } from './charts.js';
import { trainTestSplit, testSize } from '../ml/index.js';

const COLS = 20;
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

function strip(n, split) {
  const rowsN = Math.ceil(n / COLS);
  const c = chart({ width: 560, height: 40 + rowsN * 18, margin: { t: 8, r: 8, b: 8, l: 8 }, xDomain: [0, COLS], yDomain: [0, rowsN], xTicks: 1, yTicks: 1,
    xLabel: '', yLabel: '', title: `Rows ${0} to ${n - 1} by split`, desc: `Each marker is one day. Filled circles are training rows, hollow triangles are test rows. ${split.test.length} test rows, ${split.train.length} training rows.` });
  const test = new Set(split.test);
  for (let i = 0; i < n; i += 1) {
    const isTest = test.has(i);
    c.add(marker({ cx: c.sx((i % COLS) + 0.5), cy: c.sy(rowsN - Math.floor(i / COLS) - 0.5), cls: isTest ? 1 : 0, filled: !isTest, size: 4.5, label: `row ${i}: ${isTest ? 'test' : 'train'}` }));
  }
  return c.node;
}

function details(rows, split, seed, frac) {
  const n = rows.length;
  const again = trainTestSplit(n, frac, seed);
  const other = trainTestSplit(n, frac, seed + 1);
  const rate = (idx) => idx.reduce((s, i) => s + rows[i].busy, 0) / idx.length;
  const overlap = split.test.filter((i) => other.test.includes(i)).length;
  return [
    calc([`\`n_test = ceil(${frac} \u00d7 ${n}) = ${testSize(n, frac)}\`, so ${split.train.length} rows train and ${split.test.length} rows test.`,
      `Same seed twice gives identical sets: **${same(split.test, again.test) && same(split.train, again.train) ? 'yes' : 'NO'}**. Train and test share no row: **${split.train.every((i) => !split.test.includes(i)) ? 'yes' : 'NO'}**. Together they cover ${new Set([...split.train, ...split.test]).size} of ${n} rows.`,
      `Seed ${seed + 1} instead would share ${overlap} test rows with this split, so a different seed means a different exam.`]),
    textAlt('Table version of the split', dataTable({ caption: 'Split summary', head: ['Part', 'Rows', 'Busy rate', 'First indices'], rowHeader: true, numCols: [1, 2],
      rows: [['Train', String(split.train.length), pct(rate(split.train)), split.train.slice(0, 8).join(', ')], ['Test', String(split.test.length), pct(rate(split.test)), split.test.slice(0, 8).join(', ')]] })),
  ];
}

function build(body, lab) {
  const s = { seed: 42, frac: 0.25 };
  const view = el('div', { class: 'lab-result' });
  const render = () => {
    const split = trainTestSplit(lab.rows.length, s.frac, s.seed);
    view.replaceChildren(stats([['Seed', s.seed], ['Test fraction', s.frac], ['Train rows', split.train.length], ['Test rows', split.test.length]]),
      strip(lab.rows.length, split), legend([{ label: 'training row (filled circle)', cls: 0, filled: true }, { label: 'test row (hollow triangle)', cls: 1, filled: false }]),
      ...details(lab.rows, split, s.seed, s.frac));
    lab.announce(`Seed ${s.seed}: ${split.train.length} train rows, ${split.test.length} test rows`);
  };
  const seed = numberField({ label: 'Random seed', min: 0, max: 99999, value: s.seed, onChange: (v) => { s.seed = v; render(); lab.touched(); }, hint: 'Whole number. Try 42, then 43.' });
  const frac = sliderField({ label: 'Test fraction', min: 0.1, max: 0.5, step: 0.05, value: s.frac, format: (v) => v.toFixed(2), onChange: (v) => { s.frac = v; render(); lab.touched(); } });
  render();
  body.append(badge('toy'), panel('Split the 300 days', null, row(seed.el, frac.el), view),
    codeBlock('The same idea in scikit-learn', 'from sklearn.model_selection import train_test_split\ntrain, test = train_test_split(df, test_size=0.25, random_state=42)\nprint(len(train), len(test))   # 225 75\n# Note: scikit-learn shuffles differently from this page, so the exact rows differ; the sizes and the rule are the same.'));
}

export function mount(host, ctx) {
  return mountLab(host, ctx, {
    id: 'split-lab', title: 'Split lab',
    note: 'Nothing is trained here: the page only shuffles row numbers with a seeded generator and cuts them in two.',
    intro: 'The **test set** is kept aside until the end so its score is an honest estimate. A **seed** makes the shuffle repeatable.',
  }, build);
}
