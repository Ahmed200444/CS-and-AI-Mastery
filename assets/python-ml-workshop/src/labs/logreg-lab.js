// logreg-lab: a hand-set sigmoid (toy) and a logistic model trained on the training split (trained).
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, sliderField, btn, dataTable, confusionTable, codeBlock, calc, textAlt, message, f2, f3, pct } from './kit.js';
import { chart, marker, polyline, legend, segment } from './charts.js';
import { sigmoid, prepareTabular, prepareValidation, fitClassifier, classificationReport, MORNING_FEATURES, logisticRegression } from '../ml/index.js';

function sigmoidPanel(lab) {
  const s = { w: 1, b: 0, x: 1 };
  const view = el('div', { class: 'lab-result' });
  const render = () => {
    const z = s.w * s.x + s.b; const p = sigmoid(z);
    const xs = Array.from({ length: 101 }, (_, i) => -6 + i * 0.12);
    const c = chart({ xDomain: [-6, 6], yDomain: [0, 1], xLabel: 'x', yLabel: 'sigmoid(w\u00b7x + b)', yFormat: (v) => v.toFixed(1),
      title: 'Hand-set sigmoid curve', desc: `Sigmoid of ${s.w} times x plus ${s.b}. At x = ${s.x} the output is ${f3(p)}.` });
    c.add(segment(c.sx(-6), c.sy(0.5), c.sx(6), c.sy(0.5), 'lab-threshold'));
    c.add(polyline(xs.map((x) => [c.sx(x), c.sy(sigmoid(s.w * x + s.b))]), 'lab-line-fit'));
    c.add(marker({ cx: c.sx(s.x), cy: c.sy(p), cls: 1, filled: true, size: 5 }));
    const table = dataTable({ caption: 'Hand-set sigmoid at five inputs', head: ['x', 'z = w\u00b7x + b', 'p = 1 / (1 + e^-z)'], numCols: [0, 1, 2], rows: [-4, -2, 0, 2, 4].map((x) => [String(x), f2(s.w * x + s.b), f3(sigmoid(s.w * x + s.b))]) });
    view.replaceChildren(c.node, calc([`z = ${s.w} \u00d7 ${s.x} + ${s.b} = ${f2(z)}`, `e^-z = ${f3(Math.exp(-z))}, so p = 1 / (1 + ${f3(Math.exp(-z))}) = ${f3(p)}`, 'The horizontal line marks p = 0.5, the usual threshold.']), textAlt('Table version of this chart', table));
    lab.announce(`z ${f2(z)}, probability ${f3(p)}`);
  };
  const set = (k) => (v) => { s[k] = v; render(); lab.touched(); };
  render();
  return panel('1. A hand-set sigmoid', null, badge('toy'), el('p', { text: 'You choose w and b. Nothing is learned; this only shows how a score z becomes a probability p between 0 and 1.' }),
    row(sliderField({ label: 'Weight w', min: -3, max: 3, step: 0.1, value: s.w, onChange: set('w') }).el, sliderField({ label: 'Bias b', min: -5, max: 5, step: 0.1, value: s.b, onChange: set('b') }).el, sliderField({ label: 'Input x', min: -6, max: 6, step: 0.5, value: s.x, onChange: set('x') }).el), view);
}

function probStrip(prep, proba, threshold) {
  const c = chart({ xDomain: [0, 1], yDomain: [0, 1], xLabel: 'predicted probability of busy', yLabel: 'actual class (0 low, 1 high)', yTicks: 1, xFormat: (v) => v.toFixed(1),
    title: 'Predicted probabilities for validation days', desc: `Each marker is one validation day placed by the model's probability. Circles are actually quiet days, triangles actually busy. The vertical line is the threshold ${threshold}.` });
  proba.forEach((p, i) => c.add(marker({ cx: c.sx(p), cy: c.sy(prep.ytest[i] === 1 ? 0.75 : 0.25) + ((i * 7) % 11) - 5, cls: prep.ytest[i], filled: false, size: 3.6 })));
  c.add(segment(c.sx(threshold), c.sy(0), c.sx(threshold), c.sy(1), 'lab-threshold'));
  return c.node;
}

function metricsView(rep) {
  const r = rep;
  return [confusionTable(r.cm), calc([
    `accuracy = (TP + TN) / all = (${r.cm.tp} + ${r.cm.tn}) / ${r.cm.tp + r.cm.tn + r.cm.fp + r.cm.fn} = ${pct(r.accuracy)}`,
    `precision = TP / (TP + FP) = ${r.cm.tp} / ${r.cm.tp + r.cm.fp} = ${r.flags.precisionUndefined ? '0 (undefined: nothing predicted busy)' : pct(r.precision)}`,
    `recall = TP / (TP + FN) = ${r.cm.tp} / ${r.cm.tp + r.cm.fn} = ${r.flags.recallUndefined ? '0 (undefined: no busy days)' : pct(r.recall)}`,
    `F1 = 2PR / (P + R) = ${r.flags.f1Undefined ? '0 (undefined)' : f3(r.f1)}`])];
}

function trainedPanel(lab) {
  const prep = prepareTabular(lab.rows, { features: [...MORNING_FEATURES], seed: 42 });
  const val = prepareValidation(lab.rows, prep);
  const fitted = logisticRegression.fit(val.Xtrain, val.ytrain);
  const s = { t: 0.5 };
  const view = el('div', { class: 'lab-result' });
  const testView = el('div', { class: 'lab-result' });
  let testLooks = 0;
  const render = () => {
    const proba = fitted.predictProba(val.Xtest);
    const rep = classificationReport(val.ytest, proba.map((p) => (p >= s.t ? 1 : 0)));
    view.replaceChildren(probStrip(val, proba, s.t), ...metricsView(rep));
    lab.announce(`Validation at threshold ${s.t}: precision ${pct(rep.precision)}, recall ${pct(rep.recall)}`);
  };
  const scoreTest = () => {
    testLooks += 1;
    const full = fitClassifier(prep, { model: 'logistic', threshold: s.t });
    testView.replaceChildren(message('warn', `Test look number ${testLooks}. If you now change the threshold to improve this score, you are tuning on the test set and the score stops being honest. Choose the threshold on the validation numbers above, then look once.`), ...metricsView(full.testReport));
    lab.announceNow(`Held-out test accuracy ${pct(full.testReport.accuracy)}`); lab.touched();
  };
  const sl = sliderField({ label: 'Decision threshold', min: 0.05, max: 0.95, step: 0.05, value: s.t, format: (v) => v.toFixed(2), onChange: (v) => { s.t = v; render(); lab.touched(); } });
  render();
  const first = val.Xtest[0]; const z = fitted.intercept + fitted.coef.reduce((a, w, j) => a + w * first[j], 0);
  const coefTable = dataTable({ caption: 'Fitted coefficients (features standardised with training statistics)', head: ['Term', 'Coefficient'], numCols: [1], rowHeader: true, rows: [['intercept', f3(fitted.intercept)], ...MORNING_FEATURES.map((f, j) => [f, f3(fitted.coef[j])])] });
  return panel('2. A trained logistic model', null, badge('trained'),
    el('p', { text: `Fitted by Newton's method on this page using ${val.Xtrain.length} training days (${fitted.iterations} iterations, converged: ${fitted.converged}). The 6 features are known by morning; missing temp_c and morning_visitors are filled with the training median, then standardised. closing_receipts is NOT used: it is only known after closing (leakage).` }),
    message('info', 'The numbers below come from a validation split cut out of the training days. Tune the threshold here. The held-out test split is only touched when you press the button at the bottom.'),
    sl.el, view, textAlt('Fitted coefficients', coefTable),
    calc([`One validation day by hand: z = ${f3(fitted.intercept)} + \u03a3 coef \u00d7 feature = ${f3(z)}, p = sigmoid(z) = ${f3(sigmoid(z))} (the model says ${sigmoid(z) >= s.t ? 'busy' : 'quiet'} at threshold ${s.t.toFixed(2)}).`]),
    btn('Score once on the held-out test set', scoreTest, { variant: 'primary' }), testView);
}

export function mount(host, ctx) {
  return mountLab(host, ctx, { id: 'logreg-lab', title: 'Logistic regression lab', note: 'This lab mixes a hand-set sigmoid and a trained model; each panel is labelled separately.', intro: 'A logistic model turns a score into a probability with the **sigmoid**, then a **threshold** turns the probability into a yes/no prediction.' },
    (body, lab) => body.append(sigmoidPanel(lab), trainedPanel(lab), codeBlock('The same in scikit-learn', 'from sklearn.linear_model import LogisticRegression\nfrom sklearn.metrics import confusion_matrix, precision_score, recall_score\nm = LogisticRegression(C=1e10).fit(X_train_scaled, y_train)\np = m.predict_proba(X_val_scaled)[:, 1]\npred = (p >= 0.5).astype(int)\nprint(confusion_matrix(y_val, pred), precision_score(y_val, pred), recall_score(y_val, pred))')));
}
