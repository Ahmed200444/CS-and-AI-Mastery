// plot-lab: matplotlib-style charts of the cafe data, each with a table version.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, selectField, sliderField, dataTable, codeBlock, textAlt, f2, f3 } from './kit.js';
import { chart, marker, polyline, rectEl, legend, textAt } from './charts.js';
import { padDomain, histogram, pearson, groupSummary } from './pure.js';

const NUM = ['temp_c', 'rain_mm', 'morning_visitors', 'sales_eur', 'closing_receipts', 'day_id'];
const KINDS = [['scatter', 'Scatter (two columns)'], ['line', 'Line (a column over day_id)'], ['hist', 'Histogram (one column)'], ['bar', 'Bar (mean by weekday)']];

function scatter(lab, s) {
  const pts = lab.rows.filter((r) => r[s.x] !== null && r[s.y] !== null);
  const xs = pts.map((r) => r[s.x]); const ys = pts.map((r) => r[s.y]);
  const c = chart({ xDomain: padDomain(xs), yDomain: padDomain(ys), xLabel: s.x, yLabel: s.y, title: `${s.y} against ${s.x}`, desc: `Scatter of ${pts.length} days; circles are quiet days and triangles are busy days. Correlation ${f3(pearson(xs, ys))}.` });
  pts.forEach((r) => c.add(marker({ cx: c.sx(r[s.x]), cy: c.sy(r[s.y]), cls: r.busy, size: 3.2 })));
  const table = dataTable({ caption: 'First 10 plotted points', head: ['day_id', s.x, s.y, 'busy'], rows: pts.slice(0, 10).map((r) => [String(r.day_id), String(r[s.x]), String(r[s.y]), String(r.busy)]), numCols: [0, 1, 2, 3] });
  return { node: c.node, extra: [legend([{ label: 'quiet day (class 0)', cls: 0 }, { label: 'busy day (class 1)', cls: 1 }])], table, note: `${pts.length} points (rows with a missing value in either column are skipped); correlation ${f3(pearson(xs, ys))}.`,
    code: `plt.scatter(df["${s.x}"], df["${s.y}"], c=df["busy"])\nplt.xlabel("${s.x}")\nplt.ylabel("${s.y}")\nplt.show()` };
}

function lineChart(lab, s) {
  const pts = lab.rows.filter((r) => r[s.y] !== null).slice(0, 80);
  const c = chart({ xDomain: [pts[0].day_id, pts[pts.length - 1].day_id], yDomain: padDomain(pts.map((r) => r[s.y])), xLabel: 'day_id', yLabel: s.y, title: `${s.y} over the first ${pts.length} days`, desc: 'Line chart in day order.' });
  c.add(polyline(pts.map((r) => [c.sx(r.day_id), c.sy(r[s.y])]), 'lab-line-fit'));
  const table = dataTable({ caption: 'First 10 values', head: ['day_id', s.y], rows: pts.slice(0, 10).map((r) => [String(r.day_id), String(r[s.y])]), numCols: [0, 1] });
  return { node: c.node, extra: [], table, note: `${pts.length} days shown.`, code: `df["${s.y}"].head(80).plot(x=df["day_id"].head(80))\nplt.show()` };
}

function histChart(lab, s) {
  const vals = lab.rows.map((r) => r[s.x]).filter((v) => v !== null);
  const bins = histogram(vals, s.bins);
  const top = Math.max(...bins.map((b) => b.count));
  const c = chart({ xDomain: [bins[0].lo, bins[bins.length - 1].hi], yDomain: [0, top * 1.1], xLabel: s.x, yLabel: 'days', title: `Histogram of ${s.x}`, desc: `${vals.length} values in ${s.bins} equal-width bins.` });
  bins.forEach((b) => c.add(rectEl(c.sx(b.lo) + 1, c.sy(b.count), c.sx(b.hi) - c.sx(b.lo) - 2, c.sy(0) - c.sy(b.count), 'lab-bar')));
  const table = dataTable({ caption: 'Bin counts', head: ['From', 'To', 'Days'], rows: bins.map((b) => [f2(b.lo), f2(b.hi), String(b.count)]), numCols: [0, 1, 2] });
  return { node: c.node, extra: [], table, note: `${vals.length} non-missing values.`, code: `plt.hist(df["${s.x}"].dropna(), bins=${s.bins})\nplt.xlabel("${s.x}")\nplt.show()` };
}

function barChart(lab, s) {
  const g = groupSummary(lab.rows, 'weekday');
  const c = chart({ width: 520, xDomain: [0, g.length], yDomain: [0, Math.max(...g.map((x) => x.meanSales)) * 1.1], xLabel: 'weekday', yLabel: 'mean sales (EUR)', xTicks: 1, title: 'Mean sales by weekday', desc: 'One bar per weekday.' });
  g.forEach((x, i) => { c.add(rectEl(c.sx(i + 0.15), c.sy(x.meanSales), c.sx(i + 0.85) - c.sx(i + 0.15), c.sy(0) - c.sy(x.meanSales), 'lab-bar')); c.add(textAt(c.sx(i + 0.5), c.sy(0) + 28, x.key, 'lab-tick', 'middle')); });
  const table = dataTable({ caption: 'Mean sales by weekday', head: ['Weekday', 'Days', 'Mean sales (EUR)'], rows: g.map((x) => [x.key, String(x.n), f2(x.meanSales)]), numCols: [1, 2], rowHeader: true });
  return { node: c.node, extra: [], table, note: 'Weekday order is Monday to Sunday.', code: 'df.groupby("weekday")["sales_eur"].mean().reindex(order).plot.bar()\nplt.ylabel("mean sales (EUR)")\nplt.show()' };
}

const DRAW = { scatter, line: lineChart, hist: histChart, bar: barChart };

function build(body, lab) {
  const s = { kind: 'scatter', x: 'morning_visitors', y: 'sales_eur', bins: 12 };
  const view = el('div', { class: 'lab-result' });
  const render = () => {
    const r = DRAW[s.kind](lab, s);
    view.replaceChildren(r.node, ...r.extra, el('p', { class: 'lab-note', text: r.note }), textAlt('Table version of this chart', r.table), codeBlock('The same in matplotlib', r.code));
    lab.announce(`${KINDS.find((k) => k[0] === s.kind)[1]} drawn`);
  };
  const upd = (key) => (v) => { s[key] = v; render(); lab.touched(); };
  const opts = NUM.map((c) => [c, c]);
  const controls = row(
    selectField({ label: 'Chart type', options: KINDS, value: s.kind, onChange: upd('kind') }).el,
    selectField({ label: 'x column (scatter, histogram)', options: opts, value: s.x, onChange: upd('x') }).el,
    selectField({ label: 'y column (scatter, line)', options: opts, value: s.y, onChange: upd('y') }).el,
    sliderField({ label: 'Histogram bins', min: 3, max: 30, value: s.bins, onChange: upd('bins') }).el);
  render();
  body.append(badge('toy'), panel('Draw a chart', null, controls, view));
}

export function mount(host, ctx) {
  return mountLab(host, ctx, {
    id: 'plot-lab', title: 'Plot lab',
    note: 'Nothing is trained. Charts are drawn from the real CSV; each has a table with the same information.',
    intro: 'Pick a chart type and columns. Shape, not colour, separates quiet days (circles) from busy days (triangles).',
  }, build);
}
