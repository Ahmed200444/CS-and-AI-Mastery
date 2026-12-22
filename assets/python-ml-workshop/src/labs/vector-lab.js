// vector-lab: vectorised arithmetic and broadcasting on real morning_visitors values.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, selectField, sliderField, dataTable, codeBlock, calc, f2 } from './kit.js';
import { mean } from '../ml/index.js';

const OPS = {
  scale: { label: 'a * 1.1  (scalar broadcast)', code: 'a * 1.1' },
  centre: { label: 'a - a.mean()  (centre)', code: 'a - a.mean()' },
  standardise: { label: '(a - a.mean()) / a.std()  (standardise)', code: '(a - a.mean()) / a.std()' },
  add: { label: 'a + b  (element by element, b = rain_mm)', code: 'a + b' },
};

function compute(op, a, b) {
  const m = mean(a);
  const sd = Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length);
  const fns = {
    scale: (v) => [v * 1.1, `${v} * 1.1 = ${f2(v * 1.1)}`],
    centre: (v) => [v - m, `${v} - ${f2(m)} = ${f2(v - m)}`],
    standardise: (v) => [(v - m) / sd, `(${v} - ${f2(m)}) / ${f2(sd)} = ${f2((v - m) / sd)}`],
    add: (v, i) => [v + b[i], `${v} + ${b[i]} = ${f2(v + b[i])}`],
  };
  return { m, sd, out: a.map((v, i) => fns[op](v, i)) };
}

function vectorPanel(lab) {
  const usable = lab.rows.filter((r) => r.morning_visitors !== null);
  const state = { op: 'scale', n: 6 };
  const view = el('div', { class: 'lab-result' });
  const render = () => {
    const part = usable.slice(0, state.n);
    const a = part.map((r) => r.morning_visitors);
    const b = part.map((r) => r.rain_mm);
    const { m, sd, out } = compute(state.op, a, b);
    view.replaceChildren(
      dataTable({
        caption: `Result of ${OPS[state.op].code} for the first ${state.n} days`, head: ['Row', 'a (visitors)', 'b (rain mm)', 'Result', 'Arithmetic'],
        rows: out.map(([r, text], i) => [String(i), String(a[i]), String(b[i]), f2(r), text]), numCols: [1, 2, 3],
      }),
      calc([`\`a.mean()\` = ${f2(m)}; \`a.std()\` with ddof=0 (numpy default, also what the scaler later uses) = ${f2(sd)}. pandas \`.std()\` uses ddof=1 and gives a slightly larger number.`]),
    );
    lab.announce(`${OPS[state.op].code}: first result ${f2(out[0][0])}`);
  };
  const sel = selectField({ label: 'Operation', options: Object.entries(OPS).map(([k, o]) => [k, o.label]), value: state.op, onChange: (v) => { state.op = v; render(); lab.touched(); } });
  const sl = sliderField({ label: 'How many days', min: 3, max: 10, value: state.n, onChange: (v) => { state.n = v; render(); lab.touched(); } });
  render();
  return panel('Whole-array arithmetic (real data)', null, row(sel.el, sl.el), view);
}

function broadcastPanel(lab) {
  const col = lab.rows.filter((r) => r.morning_visitors !== null).slice(0, 3).map((r) => r.morning_visitors);
  const rowVals = [0, 10, 20, 30];
  const state = { shown: false };
  const view = el('div', { class: 'lab-result' });
  const render = () => view.replaceChildren(dataTable({
    caption: 'a[:, None] + b[None, :] : shape (3, 1) + shape (1, 4) gives shape (3, 4)', head: ['a \\ b', ...rowVals.map(String)],
    rows: col.map((v) => [String(v), ...rowVals.map((w) => `${v}+${w}=${v + w}`)]), rowHeader: true,
  }));
  const sel = selectField({ label: 'Grid', options: [['on', 'Show the 3 x 4 grid'], ['off', 'Hide it']], value: 'on', onChange: (v) => { state.shown = v === 'off'; view.replaceChildren(); if (!state.shown) render(); lab.touched(); lab.announce(state.shown ? 'Grid hidden' : 'Grid shown'); } });
  render();
  return panel('Broadcasting: a column against a row', null, el('p', { text: 'Column a is the first three visitor counts from the CSV; row b is hand-set (0, 10, 20, 30). NumPy stretches the size-1 axes so every pair meets once.' }), sel.el, view);
}

const CODE = `import numpy as np
a = df["morning_visitors"].head(6).to_numpy()

# loop version: you write the repetition
out = [v * 1.1 for v in a]
# vectorised version: one expression, the loop runs in compiled code
out = a * 1.1
centred = a - a.mean()
z = (a - a.mean()) / a.std()      # numpy std: ddof=0

col = a[:3, None]                 # shape (3, 1)
row = np.array([0, 10, 20, 30])   # shape (4,)
grid = col + row                  # shape (3, 4) by broadcasting`;

export function mount(host, ctx) {
  return mountLab(host, ctx, {
    id: 'vector-lab', title: 'Vector lab',
    note: 'Nothing is trained. Every number is computed live from the real CSV (or hand-set where stated).',
    intro: 'A **vectorised** operation applies to every element at once. **Broadcasting** lets arrays of different shapes combine.',
  }, (body, lab) => body.append(badge('toy'), vectorPanel(lab), broadcastPanel(lab), codeBlock('The same in NumPy', CODE)));
}
