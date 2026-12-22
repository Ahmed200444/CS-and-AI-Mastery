// practice-lab: choose features and a model, tune on a validation split, then score once on the held-out test split.
// No leaderboard and nothing is stored. Choosing closing_receipts is refused. mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, sliderField, selectField, checkField, btn, dataTable, confusionTable, codeBlock, calc, message, safeRender, f3, pct } from './kit.js';
import { prepareTabular, prepareValidation, fitClassifier, countFilled, MORNING_FEATURES, LEAKY_FEATURE } from '../ml/index.js';

const FEATURE_OPTIONS = [...MORNING_FEATURES, LEAKY_FEATURE];
const MODEL_LABEL = { majority: 'Majority baseline (no learning)', logistic: 'Logistic regression', knn: 'K-nearest neighbours' };

const LEAK_TEXT = 'closing_receipts is counted when the cafe closes, after sales are known, and it is almost a rescaled copy of sales_eur (correlation 0.985). busy is defined from sales_eur, so a model given this column is reading the answer, not predicting it. It would score brilliantly here and be useless on a real morning, when the column does not exist yet. Training is refused: untick it and the other features will run.';

function metricRows(train, other, otherName) {
  const r = (name, rep) => [name, pct(rep.accuracy), rep.flags.precisionUndefined ? '0 (undefined)' : pct(rep.precision), pct(rep.recall), f3(rep.f1)];
  return [r('Training days', train), r(otherName, other)];
}

function gapNotes(train, other, base, name) {
  const notes = [];
  if (train.accuracy - other.accuracy > 0.08) notes.push(`Accuracy is ${pct(train.accuracy)} on the training days but ${pct(other.accuracy)} on ${name}: a gap this large suggests overfitting.`);
  if (other.accuracy <= base.accuracy + 1e-9) notes.push(`This does not beat the majority baseline (${pct(base.accuracy)}); the model has learned nothing useful for ${name}.`);
  return notes;
}

function code(cfg) {
  const feats = cfg.features.map((f) => `"${f}"`).join(', ');
  const model = { majority: 'DummyClassifier(strategy="most_frequent")', logistic: `LogisticRegression()  # predict_proba >= ${cfg.threshold.toFixed(2)}`, knn: `KNeighborsClassifier(n_neighbors=${cfg.k})` }[cfg.model];
  const steps = [cfg.impute ? 'SimpleImputer(strategy="median")' : null, cfg.scale ? 'StandardScaler()' : null, model].filter(Boolean).join(',\n    ');
  return `features = [${feats}]\ndf_ok = df${cfg.impute ? '' : '.dropna(subset=features)'}\nX_train, X_test, y_train, y_test = train_test_split(df_ok[features], df_ok["busy"], test_size=0.25, random_state=42)\nmodel = make_pipeline(\n    ${steps},\n)\nmodel.fit(X_train, y_train)      # imputer and scaler learn from X_train only\nprint(model.score(X_val, y_val))  # tune on a validation split cut from X_train`;
}

function build(body, lab) {
  const cfg = { features: [...MORNING_FEATURES], model: 'logistic', k: 5, threshold: 0.5, scale: true, impute: true };
  const view = el('div', { class: 'lab-result' });
  const testOut = el('div', { class: 'lab-result' });
  const codeOut = el('div', { class: 'lab-result' });
  const state = { looks: 0 };
  const prepare = () => prepareTabular(lab.rows, { features: cfg.features, seed: 42, missing: cfg.impute ? 'impute' : 'drop', scale: cfg.scale ? 'train' : 'none' });
  const spec = () => ({ model: cfg.model, k: cfg.k, threshold: cfg.threshold });
  const blocked = () => cfg.features.includes(LEAKY_FEATURE);

  function renderValidation() {
    testOut.replaceChildren();
    if (cfg.features.length === 0) { view.replaceChildren(message('warn', 'Pick at least one feature.')); return; }
    if (blocked()) { view.replaceChildren(message('bad', LEAK_TEXT)); lab.announceNow('closing_receipts is leakage. Training refused.'); return; }
    safeRender(view, () => {
      const prep = prepare(); const val = prepareValidation(lab.rows, prep);
      const fit = fitClassifier(val, spec()); const base = fitClassifier(val, { model: 'majority' });
      const filled = countFilled(prep);
      lab.announce(`Validation accuracy ${pct(fit.testReport.accuracy)}, F1 ${f3(fit.testReport.f1)}`);
      return [dataTable({ caption: 'Training against validation (the validation days are cut from the training split)', head: ['Part', 'Accuracy', 'Precision', 'Recall', 'F1'], rowHeader: true, numCols: [1, 2, 3, 4], rows: metricRows(fit.trainReport, fit.testReport, 'Validation days') }),
        confusionTable(fit.testReport.cm, 'Validation confusion matrix (class 1 = busy)'),
        calc([`Majority baseline on validation days: ${pct(base.testReport.accuracy)}.`, `${prep.nRows} days used; ${cfg.impute ? `${filled.train + filled.test} missing cells filled with the training median` : 'rows with a missing chosen feature were dropped'}.`, ...gapNotes(fit.trainReport, fit.testReport, base.testReport, 'the validation days')]),
        message('info', 'Tune k, the threshold and the feature list on these validation numbers. The held-out test split below is for one final look.')];
    });
  }

  function scoreTest() {
    if (blocked() || cfg.features.length === 0) { testOut.replaceChildren(message('bad', blocked() ? LEAK_TEXT : 'Pick at least one feature.')); return; }
    state.looks += 1;
    safeRender(testOut, () => {
      const prep = prepare(); const fit = fitClassifier(prep, spec()); const base = fitClassifier(prep, { model: 'majority' });
      lab.announceNow(`Held-out test accuracy ${pct(fit.testReport.accuracy)}, F1 ${f3(fit.testReport.f1)}`); lab.touched();
      return [message('warn', `Test look number ${state.looks}. Changing k, the threshold or the features because of this score is tuning on the test set; the number would then flatter you. Nothing here is saved or ranked.`),
        dataTable({ caption: 'Training against held-out test', head: ['Part', 'Accuracy', 'Precision', 'Recall', 'F1'], rowHeader: true, numCols: [1, 2, 3, 4], rows: metricRows(fit.trainReport, fit.testReport, 'Held-out test days') }),
        confusionTable(fit.testReport.cm, 'Test confusion matrix (class 1 = busy)'),
        calc([`Majority baseline on the test days: ${pct(base.testReport.accuracy)}.`, ...gapNotes(fit.trainReport, fit.testReport, base.testReport, 'the test days')])];
    });
  }

  const refresh = () => { renderValidation(); codeOut.replaceChildren(blocked() ? el('p', { text: 'No code is shown while a leaking feature is selected.' }) : codeBlock('Equivalent scikit-learn pipeline', code(cfg))); };
  const change = (fn) => (v) => { fn(v); refresh(); lab.touched(); };
  const boxes = FEATURE_OPTIONS.map((f) => checkField({ label: f === LEAKY_FEATURE ? `${f} (only known after closing)` : f, checked: cfg.features.includes(f),
    onChange: change((on) => { cfg.features = on ? [...cfg.features, f] : cfg.features.filter((x) => x !== f); }) }));
  refresh();
  body.append(badge('trained'),
    panel('1. Choose features', null, el('p', { text: 'Features known by the morning are fine. closing_receipts is a trap; tick it to see why training is refused.' }), el('div', { class: 'lab-grid-fields' }, boxes.map((b) => b.el))),
    panel('2. Choose a model and settings', null, row(
      selectField({ label: 'Model', options: Object.entries(MODEL_LABEL), value: cfg.model, onChange: change((v) => { cfg.model = v; }) }).el,
      sliderField({ label: 'k (KNN only)', min: 1, max: 25, value: cfg.k, onChange: change((v) => { cfg.k = v; }) }).el,
      sliderField({ label: 'Threshold (logistic only)', min: 0.05, max: 0.95, step: 0.05, value: cfg.threshold, format: (v) => v.toFixed(2), onChange: change((v) => { cfg.threshold = v; }) }).el),
    row(checkField({ label: 'Standardise features (scaler fitted on training days only)', checked: true, onChange: change((v) => { cfg.scale = v; }) }).el,
      checkField({ label: 'Fill missing values with the training median (off: drop those rows)', checked: true, onChange: change((v) => { cfg.impute = v; }) }).el)),
    panel('3. Validation score: tune here', null, view),
    panel('4. Final check on the held-out test days', null, btn('Score on the held-out test days', scoreTest, { variant: 'primary' }), testOut),
    codeOut);
}

export function mount(host, ctx) {
  return mountLab(host, ctx, { id: 'practice-lab', title: 'Practice classifier', note: 'Every model is really fitted on this page, scored locally on days it never trained on. No leaderboard, no saving.', intro: 'Predict whether a day is **busy** using only what is known in the morning.' }, build);
}
