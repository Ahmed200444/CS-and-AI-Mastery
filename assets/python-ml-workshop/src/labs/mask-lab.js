// mask-lab: pandas-style boolean masks on the real cafe table.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, selectField, decimalField, checkField, dataTable, codeBlock, calc, stats, pct, f2 } from './kit.js';
import { maskFor, combineMasks, MASK_OPS } from './pure.js';
import { mean } from '../ml/index.js';

const COLS = ['weekday', 'is_weekend', 'temp_c', 'rain_mm', 'promo', 'event', 'morning_visitors', 'sales_eur', 'busy'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function condEditor(initial, onChange, label) {
  const c = { ...initial };
  const holder = el('div', { class: 'lab-row' });
  const rebuild = (refocus = false) => {
    const col = selectField({ label: `${label}: column`, options: COLS.map((x) => [x, x]), value: c.col, onChange: (v) => { c.col = v; c.value = v === 'weekday' ? 'Sat' : 0; if (v === 'weekday') c.op = '=='; rebuild(true); onChange(); } });
    const ops = c.col === 'weekday' ? ['==', '!='] : MASK_OPS;
    const op = selectField({ label: `${label}: comparison`, options: ops.map((x) => [x, x]), value: c.op, onChange: (v) => { c.op = v; onChange(); } });
    const val = c.col === 'weekday'
      ? selectField({ label: `${label}: value`, options: DAYS.map((d) => [d, d]), value: c.value, onChange: (v) => { c.value = v; onChange(); } })
      : decimalField({ label: `${label}: value`, value: c.value, onChange: (v) => { c.value = v; onChange(); } });
    holder.replaceChildren(col.el, op.el, val.el);
    if (refocus) col.select.focus(); // the old select was replaced; keep keyboard users where they were
  };
  rebuild();
  return { cond: c, el: holder };
}

const pyCond = (c) => `(df["${c.col}"] ${c.op} ${c.col === 'weekday' ? `"${c.value}"` : c.value})`;

function resultView(rows, mask, conds, how) {
  const picked = rows.filter((_, i) => mask[i]);
  const rest = rows.filter((_, i) => !mask[i]);
  const missingUsed = conds.map((c) => rows.filter((r) => r[c.col] === null).length);
  const shownCols = [...new Set(conds.map((c) => c.col))];
  const first = rows.slice(0, 10).map((r, i) => [String(i), ...shownCols.map((c) => (r[c] === null ? 'NaN' : String(r[c]))), mask[i] ? 'True' : 'False']);
  return [
    stats([['Rows kept', `${picked.length} of ${rows.length}`], ['Share', pct(picked.length / rows.length)],
      ['Mean sales kept', picked.length ? `${f2(mean(picked.map((r) => r.sales_eur)))} EUR` : 'no rows'],
      ['Mean sales not kept', rest.length ? `${f2(mean(rest.map((r) => r.sales_eur)))} EUR` : 'no rows'],
      ['Busy rate kept', picked.length ? pct(picked.reduce((s, r) => s + r.busy, 0) / picked.length) : 'no rows']]),
    dataTable({ caption: 'The mask for the first 10 rows (this column of True/False is the mask)', head: ['Row', ...shownCols, 'mask'], rows: first, numCols: shownCols.map((_, j) => j + 1) }),
    calc([`Missing cells in the columns you used: ${conds.map((c, i) => `${c.col} = ${missingUsed[i]}`).join(', ')}. A missing value (NaN) compares **False** with every operator except \`!=\`, so those rows silently drop out of a \`>\` mask.`, how === 'none' ? 'One condition only.' : `Conditions combined with ${how === 'and' ? '`&` (both True)' : '`|` (either True)'}; each condition needs its own parentheses.`]),
  ];
}

function build(body, lab) {
  const out = el('div', { class: 'lab-result' });
  const code = el('div', {});
  const state = { how: 'and', second: true };
  const c1 = condEditor({ col: 'temp_c', op: '>', value: 15 }, () => render(), 'Condition 1');
  const c2 = condEditor({ col: 'promo', op: '==', value: 1 }, () => render(), 'Condition 2');
  function render(fromUser = true) {
    const conds = state.second ? [c1.cond, c2.cond] : [c1.cond];
    const m1 = maskFor(lab.rows, c1.cond);
    const mask = state.second ? combineMasks(m1, maskFor(lab.rows, c2.cond), state.how) : m1;
    out.replaceChildren(...resultView(lab.rows, mask, conds, state.second ? state.how : 'none'));
    const expr = state.second ? `${pyCond(c1.cond)} ${state.how === 'and' ? '&' : '|'} ${pyCond(c2.cond)}` : pyCond(c1.cond);
    code.replaceChildren(codeBlock('The same in pandas', `mask = ${expr}\nkept = df[mask]\nprint(len(kept), kept["sales_eur"].mean())`));
    lab.announce(`${mask.filter(Boolean).length} of ${lab.rows.length} rows match`);
    if (fromUser) lab.touched();
  }
  const useSecond = checkField({ label: 'Add a second condition', checked: true, onChange: (v) => { state.second = v; c2.el.hidden = !v; render(); } });
  const how = selectField({ label: 'Combine with', options: [['and', 'and  (&)'], ['or', 'or  (|)']], value: 'and', onChange: (v) => { state.how = v; render(); } });
  render(false);
  body.append(badge('toy'), panel('Build a mask', null, c1.el, useSecond.el, c2.el, how.el, el('div', { class: 'lab-result' }, out), code));
}

export function mount(host, ctx) {
  return mountLab(host, ctx, {
    id: 'mask-lab', title: 'Mask lab',
    note: 'Nothing is trained. Counts and means are computed live from all 300 rows.',
    intro: 'A **boolean mask** is a column of True/False; indexing with it keeps the True rows. Change a condition and watch the counts.',
  }, build);
}
