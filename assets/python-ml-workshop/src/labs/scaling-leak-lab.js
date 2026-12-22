// scaling-leak-lab: a scaler fitted on train only against one fitted on all rows (a leak), with the numeric differences.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, sliderField, numberField, btn, dataTable, codeBlock, calc, textAlt, message, f3, pct } from './kit.js';
import { prepareTabular, fitClassifier, MORNING_FEATURES } from '../ml/index.js';

const opts = (seed, scale) => ({ features: [...MORNING_FEATURES], seed, scale });

function scorePair(rows, seed, k) {
  const good = prepareTabular(rows, opts(seed, 'train'));
  const leak = prepareTabular(rows, opts(seed, 'all'));
  const run = (p, model) => fitClassifier(p, { model, k }).testReport;
  return { good, leak, lr: [run(good, 'logistic'), run(leak, 'logistic')], kn: [run(good, 'knn'), run(leak, 'knn')] };
}

function statsTable(good, leak) {
  return dataTable({ caption: 'Scaler statistics: fitted on training rows only (correct) against fitted on all rows (leak)', head: ['Feature', 'Mean (train only)', 'Mean (all rows)', 'Std (train only)', 'Std (all rows)'], rowHeader: true, numCols: [1, 2, 3, 4],
    rows: MORNING_FEATURES.map((f, j) => [f, f3(good.scaler.mean[j]), f3(leak.scaler.mean[j]), f3(good.scaler.std[j]), f3(leak.scaler.std[j])]) });
}

function rowTable(good, leak) {
  const a = good.Xtest[0]; const b = leak.Xtest[0];
  let worst = 0;
  good.Xtest.forEach((r, i) => r.forEach((v, j) => { worst = Math.max(worst, Math.abs(v - leak.Xtest[i][j])); }));
  return [dataTable({ caption: 'First test day after scaling, both ways', head: ['Feature', 'Raw (imputed)', 'Scaled, correct', 'Scaled, leaky', 'Difference'], rowHeader: true, numCols: [1, 2, 3, 4],
    rows: MORNING_FEATURES.map((f, j) => [f, f3(good.filledTest[0][j]), f3(a[j]), f3(b[j]), f3(b[j] - a[j])]) }),
  calc([`Largest difference in any test cell: ${f3(worst)} standard deviations. The test rows were allowed to move the mean and spread used to scale them.`])];
}

function metricTable(r) {
  const row2 = (name, [g, l]) => [name, pct(g.accuracy), pct(l.accuracy), f3(l.accuracy - g.accuracy), f3(g.f1), f3(l.f1)];
  return dataTable({ caption: 'Test scores with the correct scaler and with the leaky scaler', head: ['Model', 'Accuracy, correct', 'Accuracy, leaky', 'Accuracy change', 'F1, correct', 'F1, leaky'], rowHeader: true, numCols: [1, 2, 3, 4, 5],
    rows: [row2('Logistic', r.lr), row2('KNN', r.kn)] });
}

function seedSweep(rows, k) {
  const out = { lr: [], kn: [] };
  for (let seed = 0; seed < 20; seed += 1) { const r = scorePair(rows, seed, k); out.lr.push(r.lr[1].accuracy - r.lr[0].accuracy); out.kn.push(r.kn[1].accuracy - r.kn[0].accuracy); }
  const sum = (v) => ({ up: v.filter((d) => d > 1e-9).length, same: v.filter((d) => Math.abs(d) <= 1e-9).length, down: v.filter((d) => d < -1e-9).length, mean: v.reduce((a, b) => a + b, 0) / v.length });
  return { lr: sum(out.lr), kn: sum(out.kn) };
}

function build(body, lab) {
  const s = { seed: 42, k: 5 };
  const view = el('div', { class: 'lab-result' });
  const sweep = el('div', { class: 'lab-result' });
  const render = () => {
    const r = scorePair(lab.rows, s.seed, s.k);
    view.replaceChildren(statsTable(r.good, r.leak), ...rowTable(r.good, r.leak), metricTable(r), textAlt('How to read the metric table', calc(['The test numbers here only compare the two pipelines on one split. Do not use them to pick k or a scaler: that would be tuning on the test set.'])));
    lab.announce(`Seed ${s.seed}: KNN accuracy changes by ${f3(r.kn[1].accuracy - r.kn[0].accuracy)} with the leaky scaler`);
  };
  const runSweep = () => {
    const w = seedSweep(lab.rows, s.k);
    const line = (name, x) => [name, String(x.up), String(x.same), String(x.down), f3(x.mean)];
    sweep.replaceChildren(dataTable({ caption: 'Leaky minus correct test accuracy over seeds 0 to 19', head: ['Model', 'Leaky better', 'Same', 'Leaky worse', 'Mean change'], rowHeader: true, numCols: [1, 2, 3, 4], rows: [line('Logistic', w.lr), line('KNN', w.kn)] }),
      message('info', 'The effect on accuracy is small and goes both ways. That is the honest lesson: the leak does not reliably inflate this score, but it breaks the rule that the test rows must stay unseen, and with less data or heavier preprocessing it can matter much more.'));
    lab.announceNow('Seed sweep finished'); lab.touched();
  };
  const set = (key) => (v) => { s[key] = v; render(); lab.touched(); };
  render();
  body.append(badge('trained'), panel('Scale it two ways', null, row(numberField({ label: 'Split seed', min: 0, max: 9999, value: s.seed, onChange: set('seed') }).el, sliderField({ label: 'k for KNN', min: 1, max: 15, value: s.k, onChange: set('k') }).el), view),
    panel('Is it always visible?', null, btn('Repeat for seeds 0 to 19', runSweep), sweep),
    codeBlock('Correct and leaky, in scikit-learn', '# correct: learn the scaler from the training rows only\nscaler = StandardScaler().fit(X_train)\nX_test_s = scaler.transform(X_test)\n\n# leaky: the scaler has seen the test rows\nscaler = StandardScaler().fit(pd.concat([X_train, X_test]))\n\n# safest: put it in a Pipeline so cross-validation refits it each fold\nmodel = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), KNeighborsClassifier(5))'));
}

export function mount(host, ctx) {
  return mountLab(host, ctx, { id: 'scaling-leak-lab', title: 'Scaling leak lab', note: 'Both pipelines are really fitted on this page. Missing values are filled with the training median in both, so only the scaler differs.', intro: 'A **scaler** learns a mean and spread. If it learns them from the test rows too, information leaks from the exam into the preparation.' }, build);
}
