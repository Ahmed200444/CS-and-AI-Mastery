// compare-lab: logistic against KNN on classification; linear regression on its own regression task.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, sliderField, numberField, dataTable, codeBlock, calc, textAlt, message, f2, f3, pct } from './kit.js';
import { chart, rectEl, textAt } from './charts.js';
import { prepareTabular, prepareValidation, fitClassifier, MORNING_FEATURES, linearRegression, meanBaseline, regressionReport } from '../ml/index.js';
import { regressionData } from './pure.js';

const MODELS = [
  { id: 'majority', label: 'Majority baseline (always the commonest class)', prep: 'scaled', spec: () => ({ model: 'majority' }) },
  { id: 'logistic', label: 'Logistic regression (scaled)', prep: 'scaled', spec: () => ({ model: 'logistic' }) },
  { id: 'knn-raw', label: 'KNN, unscaled', prep: 'raw', spec: (k) => ({ model: 'knn', k }) },
  { id: 'knn-scaled', label: 'KNN, scaled', prep: 'scaled', spec: (k) => ({ model: 'knn', k }) },
];

function bars(results) {
  const c = chart({ width: 560, height: 280, xDomain: [0, results.length], yDomain: [0, 1], xLabel: 'classifier', yLabel: 'score', xTicks: 1, yFormat: (v) => v.toFixed(1),
    title: 'Test accuracy and F1 for each classifier', desc: 'For each classifier a solid bar shows accuracy and a patterned bar shows F1 on the held-out test days. Exact numbers are in the table.' });
  results.forEach((r, i) => {
    c.add(rectEl(c.sx(i + 0.1), c.sy(r.rep.accuracy), c.sx(i + 0.48) - c.sx(i + 0.1), c.sy(0) - c.sy(r.rep.accuracy), 'lab-bar'));
    c.add(rectEl(c.sx(i + 0.52), c.sy(r.rep.f1), c.sx(i + 0.9) - c.sx(i + 0.52), c.sy(0) - c.sy(r.rep.f1), 'lab-bar-alt'));
    c.add(textAt(c.sx(i + 0.5), c.sy(0) + 28, r.short, 'lab-tick', 'middle'));
  });
  return c.node;
}

function classification(lab, s) {
  const base = { features: [...MORNING_FEATURES], seed: s.seed };
  const preps = { raw: prepareTabular(lab.rows, { ...base, scale: 'none' }), scaled: prepareTabular(lab.rows, { ...base, scale: 'train' }) };
  const results = MODELS.map((m) => ({ ...m, short: m.id, rep: fitClassifier(preps[m.prep], m.spec(s.k)).testReport }));
  const vals = { raw: prepareValidation(lab.rows, preps.raw), scaled: prepareValidation(lab.rows, preps.scaled) };
  const ks = [1, 3, 5, 7, 9, 11, 13, 15];
  const kRows = ks.map((k) => [String(k), ...['raw', 'scaled'].map((key) => pct(fitClassifier(vals[key], { model: 'knn', k }).testReport.accuracy))]);
  const table = dataTable({ caption: `Held-out test scores, seed ${s.seed}, k = ${s.k}`, head: ['Model', 'Accuracy', 'Precision', 'Recall', 'F1', 'TP', 'FP', 'TN', 'FN'], rowHeader: true, numCols: [1, 2, 3, 4, 5, 6, 7, 8],
    rows: results.map((r) => [r.label, pct(r.rep.accuracy), r.rep.flags.precisionUndefined ? '0 (undefined)' : pct(r.rep.precision), pct(r.rep.recall), f3(r.rep.f1), ...['tp', 'fp', 'tn', 'fn'].map((q) => String(r.rep.cm[q]))]) });
  const maj = results[0].rep.accuracy;
  return [bars(results), textAlt('Table version of the bar chart', table),
    calc([`The majority baseline gets ${pct(maj)} without looking at any feature; a model must beat that to be worth anything.`, `Every row was fitted on ${preps.raw.trainIdx.length} training days and scored on ${preps.raw.testIdx.length} held-out days. Missing temp_c and morning_visitors were filled with the training median. closing_receipts is excluded: it is only known after closing (leakage).`]),
    dataTable({ caption: 'Validation accuracy of KNN for each k (validation split cut from the training days)', head: ['k', 'KNN unscaled', 'KNN scaled'], rowHeader: true, numCols: [1, 2], rows: kRows })];
}

function regression(lab, s) {
  const d = regressionData(lab.rows, s.seed);
  const X = (part) => part.x.map((v) => [v]);
  const lr = linearRegression.fit(X(d.train), d.train.y);
  const base = meanBaseline.fit(d.train.y);
  const lrRep = regressionReport(d.test.y, lr.predict(X(d.test)));
  const baseRep = regressionReport(d.test.y, base.predict(X(d.test)));
  return [dataTable({ caption: `Regression on held-out test days (${d.test.x.length} days), sales in EUR`, head: ['Model', 'MAE (EUR)', 'RMSE (EUR)', 'R\u00b2'], rowHeader: true, numCols: [1, 2, 3],
    rows: [['Mean baseline (always the training mean)', f2(baseRep.mae), f2(baseRep.rmse), f3(baseRep.r2)], ['Linear regression on morning_visitors', f2(lrRep.mae), f2(lrRep.rmse), f3(lrRep.r2)]] }),
  calc([`Fitted: sales = ${f2(lr.intercept)} + ${f2(lr.coef[0])} \u00d7 visitors, using ${d.train.x.length} training days (${d.used} rows have both columns).`])];
}

function build(body, lab) {
  const s = { seed: 42, k: 5 };
  const cls = el('div', { class: 'lab-result' });
  const reg = el('div', { class: 'lab-result' });
  const render = () => {
    cls.replaceChildren(...classification(lab, s));
    reg.replaceChildren(...regression(lab, s));
    lab.announce(`Seed ${s.seed}, k ${s.k}: tables updated`);
  };
  const set = (key) => (v) => { s[key] = v; render(); lab.touched(); };
  render();
  body.append(badge('trained'),
    panel('Task 1: classify busy or quiet', null, message('warn', 'Do not choose k by watching the test table change. Using the test score to pick k is leakage; pick k from the validation table below the chart, then look at test once.'),
      row(numberField({ label: 'Split seed', min: 0, max: 9999, value: s.seed, onChange: set('seed') }).el, sliderField({ label: 'k for KNN', min: 1, max: 15, value: s.k, onChange: set('k') }).el), cls),
    panel('Task 2: predict sales in EUR (a different task)', null, el('p', { text: 'Linear regression predicts a number, so it is scored with error measures in euros and R\u00b2. Those cannot be compared with accuracy or F1, so it is not ranked against the classifiers.' }), reg),
    codeBlock('The same in scikit-learn', 'from sklearn.dummy import DummyClassifier, DummyRegressor\nfrom sklearn.linear_model import LogisticRegression, LinearRegression\nfrom sklearn.neighbors import KNeighborsClassifier\nfrom sklearn.metrics import classification_report, mean_absolute_error, r2_score\n\nfor model in [DummyClassifier(strategy="most_frequent"), LogisticRegression(), KNeighborsClassifier(5)]:\n    model.fit(X_train_scaled, y_train)\n    print(type(model).__name__, model.score(X_test_scaled, y_test))\n\nreg = LinearRegression().fit(visitors_train, sales_train)\nprint(mean_absolute_error(sales_test, reg.predict(visitors_test)), r2_score(sales_test, reg.predict(visitors_test)))'));
}

export function mount(host, ctx) {
  return mountLab(host, ctx, { id: 'compare-lab', title: 'Compare lab', note: 'Every model is really fitted on this page from the training split of the seed you choose.', intro: 'Compare models fairly: same split, same features, and a baseline that does no learning.' }, build);
}
