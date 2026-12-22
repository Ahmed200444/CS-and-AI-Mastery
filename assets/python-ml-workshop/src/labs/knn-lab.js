// knn-lab: pick a query day, change k, and compare scaled against unscaled distance on real days.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, sliderField, selectField, checkField, btn, dataTable, codeBlock, calc, textAlt, message, f2, pct } from './kit.js';
import { chart, marker, legend, segment, eventToPoint } from './charts.js';
import { knnClassifier, prepareTabular, prepareValidation, fitClassifier } from '../ml/index.js';
import { padDomain } from './pure.js';

const FEATURES = ['morning_visitors', 'rain_mm'];

function plot(active, q, vote, k, onPick) {
  const pts = [...active.Xtrain, ...active.Xtest];
  const c = chart({ xDomain: padDomain(pts.map((p) => p[0])), yDomain: padDomain(pts.map((p) => p[1])), xLabel: `${FEATURES[0]}${active.scaler ? ' (scaled)' : ''}`, yLabel: `${FEATURES[1]}${active.scaler ? ' (scaled)' : ''}`,
    title: `Nearest ${k} training days to the chosen test day`, desc: 'Filled markers are training days, hollow markers are test days. Circles are quiet days, triangles busy days. The large ringed marker is the query; lines join it to its neighbours. The table below lists them.' });
  active.Xtest.forEach((p, i) => { if (i !== q) c.add(marker({ cx: c.sx(p[0]), cy: c.sy(p[1]), cls: active.ytest[i], filled: false, size: 3 })); });
  active.Xtrain.forEach((p, i) => c.add(marker({ cx: c.sx(p[0]), cy: c.sy(p[1]), cls: active.ytrain[i], filled: true, size: 3 })));
  const qp = active.Xtest[q];
  vote.neighbors.forEach((n) => { const p = active.Xtrain[n.index]; c.add(segment(c.sx(qp[0]), c.sy(qp[1]), c.sx(p[0]), c.sy(p[1]), 'lab-nbr-line')); });
  c.add(marker({ cx: c.sx(qp[0]), cy: c.sy(qp[1]), cls: active.ytest[q], filled: false, size: 7 }));
  c.node.addEventListener('click', (evt) => {
    const pt = eventToPoint(c.node, evt);
    let best = 0; let bd = Infinity;
    active.Xtest.forEach((p, i) => { const d = (c.sx(p[0]) - pt.x) ** 2 + (c.sy(p[1]) - pt.y) ** 2; if (d < bd) { bd = d; best = i; } });
    onPick(best);
  });
  return c.node;
}

function neighbourTable(active, rows, q, vote) {
  const qp = active.Xtest[q];
  const f = (v) => f2(v);
  return dataTable({ caption: `The ${vote.neighbors.length} nearest training days`, head: ['Rank', 'Day', 'Class', ...FEATURES, 'Distance = sqrt(d1\u00b2 + d2\u00b2)'], numCols: [0, 1, 3, 4, 5],
    rows: vote.neighbors.map((n, r) => {
      const p = active.Xtrain[n.index];
      return [String(r + 1), String(rows[active.trainIdx[n.index]].day_id), n.label ? 'busy (1)' : 'quiet (0)', f(p[0]), f(p[1]),
        `sqrt((${f(p[0])} - ${f(qp[0])})\u00b2 + (${f(p[1])} - ${f(qp[1])})\u00b2) = ${f2(n.distance)}`];
    }) });
}

function build(body, lab) {
  const base = { features: FEATURES, missing: 'drop', seed: 42 };
  const preps = { raw: prepareTabular(lab.rows, { ...base, scale: 'none' }), scaled: prepareTabular(lab.rows, { ...base, scale: 'train' }) };
  const vals = { raw: prepareValidation(lab.rows, preps.raw), scaled: prepareValidation(lab.rows, preps.scaled) };
  const s = { k: 5, scaled: true, q: 0 };
  const view = el('div', { class: 'lab-result' });
  const scores = el('div', { class: 'lab-result' });
  const testOut = el('div', { class: 'lab-result' });
  const picker = selectField({ label: 'Query: which test day to classify', options: preps.raw.testIdx.map((ri, i) => [String(i), `Test day ${i + 1}: day_id ${lab.rows[ri].day_id}, visitors ${lab.rows[ri].morning_visitors}, rain ${lab.rows[ri].rain_mm} mm`]), value: '0', onChange: (v) => pick(Number(v)) });
  function pick(i) { s.q = Math.max(0, Math.min(preps.raw.testIdx.length - 1, i)); picker.select.value = String(s.q); render(); lab.touched(); }
  function render() {
    const active = s.scaled ? preps.scaled : preps.raw;
    const model = knnClassifier.fit(active.Xtrain, active.ytrain, { k: s.k });
    const vote = model.vote(active.Xtest[s.q]);
    const actual = active.ytest[s.q];
    const wrap = el('div', { class: 'lab-plot', tabindex: '0', role: 'group', 'aria-label': 'Distance plot. Left and right arrow keys choose the previous or next query day.' }, plot(active, s.q, vote, s.k, pick));
    wrap.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault(); // otherwise the presentation would also change slide
      pick(s.q + step);
      view.firstElementChild?.focus(); // render() replaced the focused plot
    });
    view.replaceChildren(wrap, legend([{ label: 'quiet day (circle)', cls: 0 }, { label: 'busy day (triangle)', cls: 1 }, { label: 'training = filled, test = hollow', cls: 0, filled: false }]),
      textAlt('Table version of this chart', neighbourTable(active, lab.rows, s.q, vote)),
      calc([`Vote among k = ${s.k}: ${vote.votes[1]} busy, ${vote.votes[0]} quiet \u2192 predict **${vote.label ? 'busy' : 'quiet'}**; the day was actually **${actual ? 'busy' : 'quiet'}** (${vote.label === actual ? 'correct' : 'wrong'}). Ties go to quiet.`,
        s.scaled ? `Distances use standardised features (training mean and standard deviation: visitors ${f2(active.scaler.mean[0])} / ${f2(active.scaler.std[0])}, rain ${f2(active.scaler.mean[1])} / ${f2(active.scaler.std[1])}). One standard deviation of either counts the same.`
          : 'Distances use raw units: one visitor and one millimetre of rain count the same, and visitors vary over a far wider range, so rain barely matters. The plot is stretched vertically; the real distances are almost entirely horizontal.']));
    scoreView();
    lab.announce(`k ${s.k}, ${s.scaled ? 'scaled' : 'unscaled'}: ${vote.votes[1]} busy and ${vote.votes[0]} quiet votes, predicted ${vote.label ? 'busy' : 'quiet'}`);
  }
  function scoreView() {
    const acc = (key) => fitClassifier(vals[key], { model: 'knn', k: s.k }).testReport.accuracy;
    scores.replaceChildren(dataTable({ caption: `Validation accuracy at k = ${s.k} (cut from the training days; use this to choose k)`, head: ['Features', 'Validation accuracy'], rowHeader: true, numCols: [1], rows: [['unscaled', pct(acc('raw'))], ['scaled (fit on training part only)', pct(acc('scaled'))]] }));
  }
  const testScore = () => {
    const a = (key) => fitClassifier(preps[key], { model: 'knn', k: s.k }).testReport.accuracy;
    testOut.replaceChildren(message('warn', 'Held-out test accuracy. Do not slide k to push this number up: choosing k by the test score is leakage. Pick k on validation, then look once.'),
      dataTable({ caption: `Test accuracy at k = ${s.k}`, head: ['Features', 'Test accuracy'], rowHeader: true, numCols: [1], rows: [['unscaled', pct(a('raw'))], ['scaled', pct(a('scaled'))]] }));
    lab.announceNow(`Test accuracy unscaled ${pct(a('raw'))}, scaled ${pct(a('scaled'))}`); lab.touched();
  };
  const kS = sliderField({ label: 'k (number of neighbours)', min: 1, max: 25, value: s.k, onChange: (v) => { s.k = v; render(); lab.touched(); } });
  const sc = checkField({ label: 'Scale features (fit the scaler on training days only)', checked: true, onChange: (v) => { s.scaled = v; render(); lab.touched(); } });
  render();
  body.append(badge('trained'),
    panel('Classify one day', null, el('p', { text: `K-nearest neighbours has no weights to learn: "fitting" stores the ${preps.raw.Xtrain.length} training days (and, when scaled, their mean and standard deviation). ${preps.raw.nRows} days have both features; 9 with missing visitors are dropped. Only visitors and rain are used here so the picture is 2-D.` }),
      row(picker.el, btn('Previous test day', () => pick(s.q - 1)), btn('Next test day', () => pick(s.q + 1))), row(kS.el, sc.el), view),
    panel('Choosing k and scaling honestly', null, scores, btn('Score once on the held-out test days', testScore), testOut),
    codeBlock('The same in scikit-learn', 'from sklearn.neighbors import KNeighborsClassifier\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.pipeline import make_pipeline\nknn = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5))\nknn.fit(X_train[["morning_visitors", "rain_mm"]], y_train)   # scaler learns mean/std from TRAIN only\nprint(knn.score(X_val[["morning_visitors", "rain_mm"]], y_val))'));
}

export function mount(host, ctx) {
  return mountLab(host, ctx, { id: 'knn-lab', title: 'KNN lab', note: 'A real KNN classifier built on this page from the training split. Click the plot, use the arrow keys on it, or use the controls to choose the query day.', intro: 'KNN classifies a day by a **vote** among the k closest training days. "Closest" depends on how the features are scaled.' }, build);
}
