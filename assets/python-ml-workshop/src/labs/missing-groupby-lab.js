// missing-groupby-lab: counting missing values, comparing fill policies, and groupby summaries.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, selectField, dataTable, codeBlock, calc, textAlt, pct, f2 } from './kit.js';
import { chart, rectEl, textAt } from './charts.js';
import { missingCounts, columnValues } from '../ml/index.js';
import { fillSummary, FILL_POLICIES, groupSummary } from './pure.js';

const POLICY_TEXT = {
  leave: 'Leave NaN (pandas skips it in .mean())', drop: 'Drop rows with NaN (.dropna())', mean: 'Fill with the column mean',
  median: 'Fill with the column median', 'weekday-median': 'Fill with the median of that weekday',
};

function missingPanel(lab) {
  const cols = lab.ctx.data.columns;
  const counts = missingCounts(lab.rows, cols);
  const state = { col: 'temp_c' };
  const view = el('div', { class: 'lab-result' });
  const render = () => {
    const nums = columnValues(lab.rows, state.col).filter((v) => v !== null);
    view.replaceChildren(dataTable({
      caption: `Each policy applied to ${state.col} (all 300 rows)`, head: ['Policy', 'Rows used', 'Cells filled', 'Fill value', 'Mean after', 'Std after'],
      rows: FILL_POLICIES.map((p) => { const s = fillSummary(lab.rows, state.col, p); return [POLICY_TEXT[p], String(s.used), String(s.filled), s.value === null ? '\u2014' : f2(s.value), f2(s.mean), f2(s.std)]; }),
      rowHeader: true, numCols: [1, 2, 3, 4, 5],
    }), calc([`${nums.length} observed values in \`${state.col}\`. Filling pulls the standard deviation down because the filled cells all sit at one value.`,
      'In a model, never compute the fill value on all rows: learn it from the **training** rows only and reuse it on the test rows (see the split lab and the scaling lab).']));
    lab.announce(`${state.col}: ${counts[state.col]} missing values`);
  };
  const sel = selectField({ label: 'Column with missing values', options: [['temp_c', 'temp_c'], ['morning_visitors', 'morning_visitors']], value: state.col, onChange: (v) => { state.col = v; render(); lab.touched(); } });
  render();
  const table = dataTable({ caption: 'Missing cells per column', head: ['Column', 'Missing'], rows: cols.map((c) => [c, String(counts[c])]), numCols: [1], rowHeader: true });
  return panel('1. Missing values', null, table, sel.el, view);
}

function barChart(groups, by) {
  const maxV = Math.max(...groups.map((g) => g.meanSales));
  const c = chart({ width: 520, height: 260, xDomain: [0, groups.length], yDomain: [0, maxV * 1.1], xLabel: by, yLabel: 'mean sales (EUR)', xTicks: 1, title: `Mean sales by ${by}`, desc: `Bars show mean sales_eur for each ${by} group; the table below has the exact numbers.`, yFormat: (v) => String(Math.round(v)) });
  groups.forEach((g, i) => {
    c.add(rectEl(c.sx(i + 0.15), c.sy(g.meanSales), c.sx(i + 0.85) - c.sx(i + 0.15), c.sy(0) - c.sy(g.meanSales), 'lab-bar'));
    c.add(textAt(c.sx(i + 0.5), c.sy(0) + 28, String(g.key), 'lab-tick', 'middle'));
  });
  return c.node;
}

function groupPanel(lab) {
  const state = { by: 'weekday' };
  const view = el('div', { class: 'lab-result' });
  const render = () => {
    const g = groupSummary(lab.rows, state.by);
    const table = dataTable({ caption: `Summary by ${state.by}`, head: [state.by, 'Days', 'Mean sales (EUR)', 'Busy rate', 'Mean visitors'], rowHeader: true, numCols: [1, 2, 3, 4],
      rows: g.map((x) => [String(x.key), String(x.n), f2(x.meanSales), pct(x.busyRate), x.meanVisitors === null ? '\u2014' : f2(x.meanVisitors)]) });
    view.replaceChildren(barChart(g, state.by), textAlt('Table version of this chart', table),
      codeBlock('The same in pandas', `df.groupby("${state.by}").agg(\n    days=("day_id", "count"),\n    mean_sales=("sales_eur", "mean"),\n    busy_rate=("busy", "mean"),\n    mean_visitors=("morning_visitors", "mean"),\n)`));
    lab.announce(`Grouped by ${state.by}: ${g.length} groups`);
  };
  const sel = selectField({ label: 'Group by', options: ['weekday', 'is_weekend', 'promo', 'event'].map((c) => [c, c]), value: state.by, onChange: (v) => { state.by = v; render(); lab.touched(); } });
  render();
  return panel('2. groupby', null, sel.el, view);
}

export function mount(host, ctx) {
  return mountLab(host, ctx, {
    id: 'missing-groupby-lab', title: 'Missing values and groupby',
    note: 'Nothing is trained. Every figure is computed live from the 300 real rows.',
    intro: 'First see what each way of handling **missing values** does to a column, then summarise the table with **groupby**.',
  }, (body, lab) => body.append(badge('toy'), missingPanel(lab), groupPanel(lab)));
}
