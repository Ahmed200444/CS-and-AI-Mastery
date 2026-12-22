// Diagrams: bias-variance (three polynomial fits, errors computed here) and mse-residuals (hand-set toy line).
import { svgRoot, group, text, rect, line, path, S, fmt2 } from './svg.js';

// Made-up points: y = 3 + 0.8x + 2.2 sin(0.7x) plus a fixed wiggle. Train and test are separate points.
const f = (x) => 3 + 0.8 * x + 2.2 * Math.sin(0.7 * x);
const TRAIN_X = [0.2, 1.3, 2.5, 3.6, 5.0, 6.2, 7.4, 8.8];
const TRAIN_E = [0.6, -0.9, 0.8, -0.5, 0.7, -0.8, 0.5, -0.6];
const TEST_X = [0.8, 1.9, 3.0, 4.3, 5.6, 6.8, 8.1];
const TEST_E = [-0.4, 0.7, -0.6, 0.5, -0.7, 0.6, -0.5];
const X_MAX = 9;
const DEGREES = [1, 3, 7];
const NAMES = ['Underfit', 'Balanced', 'Overfit'];

const train = TRAIN_X.map((x, i) => ({ x, y: f(x) + TRAIN_E[i] }));
const test = TEST_X.map((x, i) => ({ x, y: f(x) + TEST_E[i] }));

function solve(a, b) {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c += 1) {
    let p = c;
    for (let r = c + 1; r < n; r += 1) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = c + 1; r < n; r += 1) {
      const k = m[r][c] / m[c][c];
      for (let j = c; j <= n; j += 1) m[r][j] -= k * m[c][j];
    }
  }
  const out = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    out[i] = (m[i][n] - m[i].slice(i + 1, n).reduce((s, v, j) => s + v * out[i + 1 + j], 0)) / m[i][i];
  }
  return out;
}

/** Least-squares polynomial fit on x/9 (for conditioning). Returns a predict function. */
export function polyFit(points, degree) {
  const cols = degree + 1;
  const rows = points.map((p) => Array.from({ length: cols }, (_, k) => (p.x / X_MAX) ** k));
  const ata = Array.from({ length: cols }, (_, i) => Array.from({ length: cols }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0)));
  const aty = Array.from({ length: cols }, (_, i) => rows.reduce((s, r, k) => s + r[i] * points[k].y, 0));
  const coef = solve(ata, aty);
  return (x) => coef.reduce((s, c, k) => s + c * (x / X_MAX) ** k, 0);
}

const mse = (pred, pts) => pts.reduce((s, p) => s + (p.y - pred(p.x)) ** 2, 0) / pts.length;

/** Computed errors for each polynomial degree (exported so tests can check the narrative). */
export function fitStats() {
  return DEGREES.map((degree) => {
    const pred = polyFit(train, degree);
    return { degree, pred, trainMse: mse(pred, train), testMse: mse(pred, test) };
  });
}

const PLOT = { w: 210, h: 140, top: 34 };
const ys = [...train, ...test].map((p) => p.y);
const Y_LO = Math.floor(Math.min(...ys) - 1);
const Y_HI = Math.ceil(Math.max(...ys) + 1);
const sx = (x0, x) => x0 + (x / X_MAX) * PLOT.w;
const sy = (y) => PLOT.top + PLOT.h - ((Math.min(Y_HI, Math.max(Y_LO, y)) - Y_LO) / (Y_HI - Y_LO)) * PLOT.h;

function curve(x0, pred) {
  const steps = 60;
  const pts = Array.from({ length: steps + 1 }, (_, i) => {
    const x = (i / steps) * X_MAX;
    return `${i === 0 ? 'M' : 'L'}${sx(x0, x).toFixed(1)},${sy(pred(x)).toFixed(1)}`;
  });
  return path(pts.join(' '), 'dg-curve');
}

function panel(stat, i) {
  const x0 = 12 + i * 240;
  const trainDots = train.map((p) => S('circle', { cx: sx(x0, p.x), cy: sy(p.y), r: 4.5, class: 'dg-mark dg-train-dot filled' }));
  const testDots = test.map((p) => S('rect', { x: sx(x0, p.x) - 4, y: sy(p.y) - 4, width: 8, height: 8, class: 'dg-mark dg-test-dot hollow' }));
  return group(
    text(x0, 18, `${NAMES[i]}: degree ${stat.degree}`, 'dg-ink dg-bold', 14),
    rect(x0, PLOT.top, PLOT.w, PLOT.h, 'dg-plot', 2), curve(x0, stat.pred), ...trainDots, ...testDots,
    text(x0, 200, `Train MSE ${fmt2(stat.trainMse)}`, 'dg-ink dg-mono', 12),
    text(x0, 220, `Test MSE ${fmt2(stat.testMse)}`, 'dg-ink dg-mono', 12));
}

/** Underfit, balanced and overfit polynomial fits with training and test error. */
export function biasVariance() {
  const stats = fitStats();
  return svgRoot(740, 290, 'Underfitting and overfitting',
    `Three panels fit the same ${train.length} training points (filled circles) with polynomials of degree ${DEGREES.join(', ')}. Test points are hollow squares. Training MSE: ${stats.map((s) => fmt2(s.trainMse)).join(', ')}. Test MSE: ${stats.map((s) => fmt2(s.testMse)).join(', ')}. The most flexible curve has the lowest training error but not the lowest test error.`,
    ...stats.map(panel),
    S('circle', { cx: 20, cy: 255, r: 4.5, class: 'dg-mark dg-train-dot filled' }), text(32, 259, 'train point', 'dg-ink', 12),
    S('rect', { x: 126, y: 251, width: 8, height: 8, class: 'dg-mark dg-test-dot hollow' }), text(142, 259, 'test point', 'dg-ink', 12),
    line(240, 255, 266, 255, 'dg-curve'), text(274, 259, 'fitted curve (made-up data; errors computed from it)', 'dg-muted', 12));
}

// Residuals: hand-set toy line y_hat = 2x on six toy points (not fitted).
const RX = [1, 2, 3, 4, 5, 6];
const RY = [3, 3, 8, 7, 9, 13];
const slope = 2;

/** Residual statistics for the toy line, computed from the six points. */
export function residualStats() {
  const resid = RY.map((y, i) => y - slope * RX[i]);
  const n = resid.length;
  const meanY = RY.reduce((s, v) => s + v, 0) / n;
  const ssRes = resid.reduce((s, e) => s + e * e, 0);
  const ssTot = RY.reduce((s, y) => s + (y - meanY) ** 2, 0);
  return { resid, mae: resid.reduce((s, e) => s + Math.abs(e), 0) / n, mse: ssRes / n, rmse: Math.sqrt(ssRes / n), r2: 1 - ssRes / ssTot, ssRes, ssTot };
}

const RP = { x0: 14, y0: 30, w: 300, h: 220, xMax: 7, yMax: 14 };
const rsx = (x) => RP.x0 + (x / RP.xMax) * RP.w;
const rsy = (y) => RP.y0 + RP.h - (y / RP.yMax) * RP.h;

function residualPlot(st) {
  const bars = RX.map((x, i) => line(rsx(x), rsy(RY[i]), rsx(x), rsy(slope * x), 'dg-resid'));
  const dots = RX.map((x, i) => S('circle', { cx: rsx(x), cy: rsy(RY[i]), r: 5, class: 'dg-mark dg-train-dot filled' }));
  const labels = RX.map((x, i) => text(rsx(x) + 7, (rsy(RY[i]) + rsy(slope * x)) / 2 + 4, `e=${st.resid[i] > 0 ? '+' : ''}${st.resid[i]}`, 'dg-bad dg-mono', 11));
  return group(rect(RP.x0, RP.y0, RP.w, RP.h, 'dg-plot', 2), line(rsx(0), rsy(0), rsx(7), rsy(14), 'dg-curve'), ...bars, ...dots, ...labels,
    text(RP.x0, 22, 'Toy line y_hat = 2x (hand-set, not fitted)', 'dg-ink dg-bold', 13));
}

function residualTable(st) {
  const x = 350;
  const rows = RX.map((xv, i) => text(x, 76 + i * 22, `x=${xv}  y=${String(RY[i]).padStart(2, ' ')}  y_hat=${slope * xv}  e=${String(st.resid[i]).padStart(2, ' ')}  e^2=${st.resid[i] ** 2}`, 'dg-ink dg-mono', 12));
  return group(text(x, 52, 'residual e = y - y_hat', 'dg-ink dg-bold', 13), ...rows,
    text(x, 226, `MSE  = ${st.ssRes} / ${RX.length} = ${fmt2(st.mse)}`, 'dg-accent dg-mono dg-bold', 13),
    text(x, 248, `RMSE = sqrt(${fmt2(st.mse)}) = ${fmt2(st.rmse)}`, 'dg-accent dg-mono dg-bold', 13),
    text(x, 270, `MAE  = ${st.resid.reduce((s, e) => s + Math.abs(e), 0)} / ${RX.length} = ${fmt2(st.mae)}`, 'dg-accent dg-mono dg-bold', 13),
    text(x, 292, `R^2  = 1 - ${st.ssRes} / ${fmt2(st.ssTot)} = ${fmt2(st.r2)}`, 'dg-accent dg-mono dg-bold', 13));
}

/** Residuals as vertical gaps, with MSE, RMSE, MAE and R squared worked out. */
export function mseResiduals() {
  const st = residualStats();
  return svgRoot(740, 310, 'Residuals and error metrics',
    `Six points and the hand-set line y_hat = 2x. Each residual is the vertical gap y minus y_hat: ${st.resid.join(', ')}. Squared and averaged this gives MSE ${fmt2(st.mse)}, RMSE ${fmt2(st.rmse)}, MAE ${fmt2(st.mae)} and R squared ${fmt2(st.r2)}.`,
    residualPlot(st), residualTable(st));
}
