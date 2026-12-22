// linreg-lab: a hand-set line (toy) against the least-squares line (trained), with residuals and metrics.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, sliderField, selectField, btn, dataTable, codeBlock, calc, textAlt, f2, f3 } from './kit.js';
import { chart, marker, polyline, legend, segment } from './charts.js';
import { linearRegression, regressionReport } from '../ml/index.js';
import { regressionData, padDomain } from './pure.js';

const line = (a, b) => (x) => a + b * x;

function mainChart(train, hand, best) {
  const xs = train.x; const lo = Math.min(...xs); const hi = Math.max(...xs);
  const c = chart({ xDomain: padDomain(xs), yDomain: padDomain([...train.y, hand(lo), hand(hi)], 0.08), xLabel: 'morning_visitors', yLabel: 'sales_eur',
    title: 'Sales against morning visitors with two lines', desc: `${xs.length} training days. The dashed line is the hand-set line; the solid line is the least-squares best fit. Thin vertical segments show the first 40 residuals for the hand-set line.` });
  train.x.slice(0, 40).forEach((x, i) => c.add(segment(c.sx(x), c.sy(train.y[i]), c.sx(x), c.sy(hand(x)), 'lab-resid')));
  train.x.forEach((x, i) => c.add(marker({ cx: c.sx(x), cy: c.sy(train.y[i]), cls: 1, filled: true, size: 3.4 })));
  c.add(polyline([[c.sx(lo), c.sy(hand(lo))], [c.sx(hi), c.sy(hand(hi))]], 'lab-line-hand'));
  c.add(polyline([[c.sx(lo), c.sy(best(lo))], [c.sx(hi), c.sy(best(hi))]], 'lab-line-fit'));
  return c.node;
}

function metricRows(train, test, hand, best) {
  const m = (part, f) => regressionReport(part.y, part.x.map(f));
  const cols = [m(train, hand), m(test, hand), m(train, best), m(test, best)];
  return ['mae', 'mse', 'rmse', 'r2'].map((k) => [k === 'r2' ? 'R\u00b2' : k.toUpperCase(), ...cols.map((c) => f3(c[k]))]);
}

function arithmetic(train, f, name, a, b) {
  const rows = train.x.slice(0, 5).map((x, i) => {
    const pred = f(x); const res = train.y[i] - pred;
    return [String(i), String(x), f2(train.y[i]), `${f2(a)} + ${f2(b)}\u00d7${x} = ${f2(pred)}`, f2(res), f2(Math.abs(res)), f2(res * res)];
  });
  const res = train.y.map((y, i) => y - f(train.x[i]));
  const sse = res.reduce((s, r) => s + r * r, 0);
  const my = train.y.reduce((s, v) => s + v, 0) / train.y.length;
  const sst = train.y.reduce((s, v) => s + (v - my) ** 2, 0);
  return [dataTable({ caption: `Arithmetic for the first 5 training rows, ${name}`, head: ['Row', 'x', 'y actual', 'prediction = a + b\u00d7x', 'residual y - pred', '|residual|', 'residual\u00b2'], rows, numCols: [0, 1, 2, 4, 5, 6] }),
    calc([`Over all ${train.x.length} training rows: SSE = \u03a3 residual\u00b2 = ${f2(sse)}; SST = \u03a3 (y - mean y)\u00b2 = ${f2(sst)}.`, `MSE = SSE / n = ${f2(sse / train.x.length)}; RMSE = \u221aMSE = ${f2(Math.sqrt(sse / train.x.length))}; R\u00b2 = 1 - SSE / SST = ${f3(1 - sse / sst)}.`])];
}

function build(body, lab) {
  const data = regressionData(lab.rows, 42);
  const fit = linearRegression.fit(data.train.x.map((v) => [v]), data.train.y);
  const best = (x) => fit.intercept + fit.coef[0] * x;
  const s = { slope: 5, icpt: 100, which: 'hand' };
  const view = el('div', { class: 'lab-result' });
  const sl = sliderField({ label: 'Slope: EUR per extra visitor', min: 0, max: 10, step: 0.1, value: s.slope, onChange: (v) => { s.slope = v; render(); lab.touched(); } });
  const ic = sliderField({ label: 'Intercept: EUR at zero visitors', min: -200, max: 600, step: 5, value: s.icpt, onChange: (v) => { s.icpt = v; render(); lab.touched(); } });
  function render() {
    const hand = line(s.icpt, s.slope);
    const useHand = s.which === 'hand';
    view.replaceChildren(mainChart(data.train, hand, best),
      legend([{ label: 'training day', cls: 1, filled: true }, { label: 'your line (dashed)', cls: 'lab-line-hand', line: true }, { label: 'best-fit line (solid)', cls: 'lab-line-fit', line: true }]),
      textAlt('Table version of the metrics', dataTable({ caption: 'Regression metrics in EUR (R\u00b2 has no unit)', head: ['Metric', 'Your line, train', 'Your line, test', 'Best fit, train', 'Best fit, test'], rowHeader: true, numCols: [1, 2, 3, 4], rows: metricRows(data.train, data.test, hand, best) })),
      ...arithmetic(data.train, useHand ? hand : best, useHand ? 'your line' : 'the best-fit line', useHand ? s.icpt : fit.intercept, useHand ? s.slope : fit.coef[0]));
    lab.announce(`Your line RMSE on train ${f2(regressionReport(data.train.y, data.train.x.map(hand)).rmse)}; best fit ${f2(regressionReport(data.train.y, data.train.x.map(best)).rmse)}`);
  }
  const which = selectField({ label: 'Show the arithmetic for', options: [['hand', 'your hand-set line'], ['best', 'the best-fit line']], value: s.which, onChange: (v) => { s.which = v; render(); lab.touched(); } });
  const snap = btn('Snap sliders to the best fit', () => { s.slope = Math.round(fit.coef[0] * 10) / 10; s.icpt = Math.round(fit.intercept / 5) * 5; sl.set(s.slope); ic.set(s.icpt); render(); lab.touched(); lab.announceNow('Sliders moved to the rounded best-fit values'); });
  render();
  body.append(
    panel('Your line', null, badge('toy'), el('p', { text: 'The slope and intercept are hand-set by you. Nothing is learned here; it is a guess you can score.' }), row(sl.el, ic.el), snap),
    panel('The best-fit line', null, badge('trained'), calc([`Fitted on this page by the normal equation using ${data.train.x.length} training days (seed 42; ${data.used} rows have both columns): intercept ${f2(fit.intercept)}, slope ${f3(fit.coef[0])}. The ${data.test.x.length} test days are never used for the fit.`]), which.el, view),
    codeBlock('The same in scikit-learn', 'from sklearn.linear_model import LinearRegression\nfrom sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score\nm = LinearRegression().fit(X_train, y_train)   # X: morning_visitors\npred = m.predict(X_test)\nprint(m.intercept_, m.coef_)\nprint(mean_absolute_error(y_test, pred), mean_squared_error(y_test, pred) ** 0.5, r2_score(y_test, pred))'));
}

export function mount(host, ctx) {
  return mountLab(host, ctx, { id: 'linreg-lab', title: 'Linear regression lab', note: 'This lab mixes a hand-set line and a trained line; each panel is labelled separately.', intro: 'Residual = actual minus predicted. The best-fit line is the one with the smallest sum of squared residuals.' }, build);
}
