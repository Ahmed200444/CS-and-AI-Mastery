// fit-lab: polynomial degree against training and test error, with real least-squares fits.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, sliderField, numberField, dataTable, codeBlock, calc, textAlt, message, f2 } from './kit.js';
import { chart, marker, polyline, legend, segment } from './charts.js';
import { rmse } from '../ml/index.js';
import { polyModel, regressionData, subsample, padDomain } from './pure.js';

const MAX_DEGREE = 9;

function fitAll(train, test, maxDeg) {
  const out = [];
  for (let d = 1; d <= MAX_DEGREE; d += 1) {
    if (d >= train.x.length) { out.push({ d, ok: false }); continue; }
    const m = polyModel(train.x, train.y, d);
    out.push({ d, ok: true, model: m, train: rmse(train.y, m.predict(train.x)), test: rmse(test.y, m.predict(test.x)) });
  }
  return out;
}

function scatterWithCurve(train, test, model, allX, allY) {
  const c = chart({ xDomain: padDomain(allX), yDomain: padDomain(allY, 0.1), xLabel: 'morning_visitors', yLabel: 'sales_eur',
    title: `Polynomial degree ${model.degree} fitted to ${train.x.length} training days`,
    desc: `Filled circles are training days used for the fit, hollow circles are held-out test days. The curve is the degree ${model.degree} least-squares fit.` });
  test.x.forEach((x, i) => c.add(marker({ cx: c.sx(x), cy: c.sy(test.y[i]), cls: 0, filled: false, size: 3.6 })));
  const lo = Math.min(...allX); const hi = Math.max(...allX);
  const xs = Array.from({ length: 121 }, (_, i) => lo + ((hi - lo) * i) / 120);
  const ys = model.predict(xs);
  c.add(polyline(xs.map((x, i) => [c.sx(x), c.sy(ys[i])]), 'lab-line-fit'));
  train.x.forEach((x, i) => c.add(marker({ cx: c.sx(x), cy: c.sy(train.y[i]), cls: 1, filled: true, size: 4 })));
  return c.node;
}

function errorChart(fits) {
  const okFits = fits.filter((f) => f.ok);
  const all = okFits.flatMap((f) => [f.train, f.test]);
  const top = Math.min(Math.max(...all), 4 * Math.min(...okFits.map((f) => f.test)) + 50);
  const c = chart({ xDomain: [0.5, MAX_DEGREE + 0.5], yDomain: [0, top * 1.05], xLabel: 'polynomial degree', yLabel: 'RMSE (EUR)', xTicks: 9,
    title: 'Training and test error against degree', desc: 'Training error (filled) can only fall as the degree rises; test error (hollow) falls and then climbs when the curve starts memorising noise. Values are in the table below.', xFormat: (v) => String(Math.round(v)) });
  c.add(polyline(okFits.map((f) => [c.sx(f.d), c.sy(Math.min(f.train, top))]), 'lab-line-train'));
  c.add(polyline(okFits.map((f) => [c.sx(f.d), c.sy(Math.min(f.test, top))]), 'lab-line-test'));
  okFits.forEach((f) => { c.add(marker({ cx: c.sx(f.d), cy: c.sy(Math.min(f.train, top)), cls: 1, filled: true, size: 3.8 })); c.add(marker({ cx: c.sx(f.d), cy: c.sy(Math.min(f.test, top)), cls: 0, filled: false, size: 3.8 })); });
  return c.node;
}

function build(body, lab) {
  const s = { degree: 2, n: 30, seed: 42 };
  const view = el('div', { class: 'lab-result' });
  const render = () => {
    const data = regressionData(lab.rows, s.seed);
    const pos = subsample(data.train.x.length, s.n, s.seed + 1);
    const train = { x: pos.map((i) => data.train.x[i]), y: pos.map((i) => data.train.y[i]) };
    const fits = fitAll(train, data.test);
    const cur = fits[s.degree - 1];
    if (!cur.ok) { view.replaceChildren(message('warn', `Degree ${s.degree} needs at least ${s.degree + 1} training points; you have ${train.x.length}. Add points or lower the degree.`)); return; }
    const best = fits.filter((f) => f.ok).reduce((a, b) => (b.test < a.test ? b : a));
    const table = dataTable({ caption: 'Train and test RMSE for every degree (EUR)', head: ['Degree', 'Train RMSE', 'Test RMSE', 'Note'], numCols: [0, 1, 2], rowHeader: true,
      rows: fits.map((f) => [String(f.d), f.ok ? f2(f.train) : '\u2014', f.ok ? f2(f.test) : '\u2014', [f.d === s.degree ? 'selected' : '', f.d === best.d ? 'lowest test error' : '', f.ok ? '' : 'too few points'].filter(Boolean).join('; ')]) });
    view.replaceChildren(
      scatterWithCurve(train, data.test, cur.model, [...train.x, ...data.test.x], [...train.y, ...data.test.y]),
      legend([{ label: 'training day (used to fit)', cls: 1, filled: true }, { label: 'test day (held out)', cls: 0, filled: false }, { label: 'fitted curve', cls: 'lab-line-fit', line: true }]),
      calc([`Degree ${s.degree}: train RMSE ${f2(cur.train)} EUR, test RMSE ${f2(cur.test)} EUR (gap ${f2(cur.test - cur.train)}).`,
        `Training error never rises with degree, but test error is lowest at degree ${best.d} (${f2(best.test)} EUR). That is **overfitting** once the degree goes past it.`,
        `Fitted on ${train.x.length} of ${data.train.x.length} training rows; the test rows (${data.test.x.length}) never touch the fit. Choosing the degree by looking at test error would itself leak the test set: in practice pick it on a validation split.`]),
      errorChart(fits), legend([{ label: 'train RMSE (filled)', cls: 1, filled: true }, { label: 'test RMSE (hollow)', cls: 0, filled: false }]), textAlt('Table version of the error chart', table));
    lab.announce(`Degree ${s.degree}: train RMSE ${f2(cur.train)}, test RMSE ${f2(cur.test)}`);
  };
  const set = (k) => (v) => { s[k] = v; render(); lab.touched(); };
  render();
  body.append(badge('trained'), panel('Choose a curve', null,
    row(sliderField({ label: 'Polynomial degree', min: 1, max: MAX_DEGREE, value: s.degree, onChange: set('degree') }).el,
      sliderField({ label: 'Training points used', min: 8, max: 80, value: s.n, onChange: set('n') }).el,
      numberField({ label: 'Split seed', min: 0, max: 9999, value: s.seed, onChange: set('seed') }).el), view),
  codeBlock('The same in NumPy / scikit-learn', 'from sklearn.preprocessing import PolynomialFeatures, StandardScaler\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.linear_model import LinearRegression\n\nmodel = make_pipeline(StandardScaler(), PolynomialFeatures(degree=3), LinearRegression())\nmodel.fit(X_train, y_train)          # X_train: morning_visitors, shape (n, 1)\nprint(model.score(X_test, y_test))   # R^2 on held-out days'));
}

export function mount(host, ctx) {
  return mountLab(host, ctx, {
    id: 'fit-lab', title: 'Fit lab',
    note: 'Every curve here is a real least-squares fit computed on this page from the training days only. The x values are rescaled to -1..1 first so high degrees stay numerically stable.',
    intro: 'Raise the **degree** and the curve bends to follow the training points more closely. Watch what happens to the held-out error.',
  }, build);
}
