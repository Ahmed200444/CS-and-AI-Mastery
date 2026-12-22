// Diagrams: leakage, broadcast, mask-filter, df-anatomy, groupby-flow. Worked numbers are computed here.
import { svgRoot, group, text, rect, line, arrow, fmt2 } from './svg.js';

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const popStd = (a) => Math.sqrt(mean(a.map((v) => (v - mean(a)) ** 2)));
const zScore = (v, a) => (v - mean(a)) / popStd(a);

// ---- leakage ----
const TRAIN = [2, 4, 6];
const TEST_VALUE = 10;

/** z-score of the test value with an honest scaler (train only) and a leaky one (train + test). */
export function leakageStats() {
  const everything = [...TRAIN, TEST_VALUE];
  return { honest: zScore(TEST_VALUE, TRAIN), leaky: zScore(TEST_VALUE, everything), trainMean: mean(TRAIN), trainStd: popStd(TRAIN), allMean: mean(everything), allStd: popStd(everything) };
}

function lane(y, title, steps, cls, detail) {
  return group(text(10, y, title, `${cls} dg-bold`, 14),
    ...steps.map((s, i) => group(rect(10 + i * 232, y + 12, 214, 46, 'dg-box'), text(10 + i * 232 + 107, y + 41, s, 'dg-ink dg-mid', 12))),
    arrow(224, y + 35, 242, y + 35), arrow(456, y + 35, 474, y + 35), text(10, y + 82, detail, 'dg-ink dg-mono', 12));
}

/** Wrong order (scale then split) next to the right order (split, fit scaler on train, apply to test). */
export function leakage() {
  const st = leakageStats();
  return svgRoot(720, 270, 'Data leakage through scaling',
    `Wrong: scale all rows, then split. Right: split, fit the scaler on the training rows only, then apply it to the test rows. With training values ${TRAIN.join(', ')} and one test value ${TEST_VALUE}, the honest z-score of the test value is ${fmt2(st.honest)} while the leaky one is ${fmt2(st.leaky)}.`,
    lane(22, 'Wrong: the test rows help set the scale', ['scale ALL rows', 'then split', 'fit and score'], 'dg-bad',
      `mean ${fmt2(st.allMean)}, std ${fmt2(st.allStd)}  ->  z(${TEST_VALUE}) = ${fmt2(st.leaky)}   (test data leaked in)`),
    lane(142, 'Right: only train sets the scale', ['split first', 'fit scaler on train', 'apply to test'], 'dg-good',
      `mean ${fmt2(st.trainMean)}, std ${fmt2(st.trainStd)}  ->  z(${TEST_VALUE}) = ${fmt2(st.honest)}   (train = ${TRAIN.join(', ')})`));
}

// ---- broadcast ----
const GRID = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]];
const colMeans = GRID[0].map((_, j) => mean(GRID.map((r) => r[j])));

function matrix(x, y, rows, cls = 'dg-box', ghost = false) {
  const cells = rows.flatMap((r, i) => r.map((v, j) => group(rect(x + j * 40, y + i * 32, 38, 30, ghost ? 'dg-box dg-ghost' : cls, 3),
    text(x + j * 40 + 19, y + i * 32 + 20, fmt2(v).replace(/\.00$/, ''), ghost ? 'dg-muted dg-mid' : 'dg-ink dg-mid', 13))));
  return group(...cells);
}

/** A (3,4) array minus a (4,) array of column means: the row is stretched down, never copied in memory. */
export function broadcast() {
  const result = GRID.map((r) => r.map((v, j) => v - colMeans[j]));
  const stretched = GRID.map((_, i) => (i === 0 ? colMeans : colMeans));
  return svgRoot(720, 230, 'Broadcasting a row across a table',
    `A 3 by 4 array a with rows 1 to 4, 5 to 8 and 9 to 12. Its column means are ${colMeans.join(', ')}, a shape (4,) vector. Broadcasting stretches that vector down the 3 rows, so a minus the means gives rows ${result.map((r) => `[${r.join(', ')}]`).join(' and ')}.`,
    text(10, 22, 'a  shape (3, 4)', 'dg-ink dg-bold', 13), matrix(10, 34, GRID),
    text(188, 78, '-', 'dg-ink dg-bold dg-mid', 22),
    text(208, 22, 'means  shape (4,)', 'dg-ink dg-bold', 13), matrix(208, 34, [colMeans]), matrix(208, 66, stretched.slice(1), 'dg-box', true),
    text(208, 168, 'stretched to (3, 4)', 'dg-muted', 12),
    text(396, 78, '=', 'dg-ink dg-bold dg-mid', 22),
    text(418, 22, 'a - means  shape (3, 4)', 'dg-ink dg-bold', 13), matrix(418, 34, result, 'dg-box dg-box-accent'),
    text(10, 200, 'Rule: compare shapes from the right; sizes must match or be 1. (3,4) with (4,) works.', 'dg-muted', 12));
}

// ---- mask filter ----
const MASK_SALES = [650, 820, 910, 780, 800, 1020];
const THRESHOLD = 800;

/** Boolean mask and filtered rows for sales >= 800 (exported for tests). */
export function maskResult() {
  const mask = MASK_SALES.map((v) => v >= THRESHOLD);
  return { mask, kept: MASK_SALES.filter((_, i) => mask[i]) };
}

/** A boolean mask picks rows: sales_eur >= 800 keeps the True rows. */
export function maskFilter() {
  const { mask, kept } = maskResult();
  const rows = MASK_SALES.map((v, i) => group(rect(10, 52 + i * 34, 340, 30, mask[i] ? 'dg-box dg-box-good' : 'dg-box', 3),
    text(24, 72 + i * 34, `row ${i}  sales_eur ${v}`, 'dg-ink dg-mono', 12), text(200, 72 + i * 34, `${v} >= ${THRESHOLD}  ${mask[i] ? '✓ True' : '✗ False'}`, 'dg-ink dg-mono dg-bold', 12)));
  const out = kept.map((v, i) => group(rect(450, 52 + i * 34, 200, 30, 'dg-box dg-box-good', 3), text(464, 72 + i * 34, `sales_eur ${v}`, 'dg-ink dg-mono', 12)));
  return svgRoot(720, 270, 'Boolean mask filtering',
    `Six rows with sales ${MASK_SALES.join(', ')}. The mask sales_eur >= ${THRESHOLD} is ${mask.map((m) => (m ? 'True' : 'False')).join(', ')}. Keeping the True rows leaves ${kept.length} rows: ${kept.join(', ')}.`,
    text(10, 22, `mask = df["sales_eur"] >= ${THRESHOLD}`, 'dg-ink dg-mono dg-bold', 13), text(10, 42, 'one True/False per row', 'dg-muted', 12), ...rows,
    arrow(360, 150, 440, 150), text(368, 140, 'df[mask]', 'dg-ink dg-mono', 12),
    text(450, 42, `${kept.length} rows kept (True)`, 'dg-ink dg-bold', 13), ...out);
}

// ---- dataframe anatomy ----
const COLS = ['day_id', 'weekday', 'temp_c', 'morning_visitors', 'sales_eur', 'busy'];
const TABLE = [[0, 'Mon', 9.2, 110, 719.93, 0], [1, 'Tue', 11.2, 128, 745.43, 0], [2, 'Wed', 3.3, 119, 610.98, 0]];
const COL_W = [64, 76, 74, 150, 100, 60];

function tableCells() {
  const xs = COL_W.reduce((acc, w, i) => [...acc, acc[i] + w], [20]);
  const head = COLS.map((c, i) => group(rect(xs[i], 40, COL_W[i], 30, 'dg-box dg-box-accent', 2), text(xs[i] + 6, 60, c, 'dg-ink dg-mono dg-bold', 11)));
  const body = TABLE.flatMap((r, ri) => r.map((v, i) => group(rect(xs[i], 70 + ri * 30, COL_W[i], 30, i === 4 ? 'dg-box dg-box-good' : 'dg-box', 2), text(xs[i] + 6, 90 + ri * 30, String(v), 'dg-ink dg-mono', 12))));
  return { head, body, xs };
}

/** DataFrame anatomy using the first three real rows of cafe_days.csv. */
export function dfAnatomy() {
  const { head, body, xs } = tableCells();
  return svgRoot(720, 250, 'Anatomy of a DataFrame',
    `The first three rows of the cafe table with six of its columns: ${COLS.join(', ')}. A column such as sales_eur is a Series. A row is one day. The row label on the left is the index. A single cell is df.loc[row, column].`,
    text(20, 22, 'df.head(3)  (first rows of cafe_days.csv, 6 of 11 columns)', 'dg-ink dg-mono dg-bold', 12), ...head, ...body,
    text(20, 176, '^ column names: df.columns', 'dg-ink', 12), text(20, 196, 'each row = one day (a record);  df.shape gives (rows, columns)', 'dg-ink', 12),
    arrow(xs[4] + 50, 218, xs[4] + 50, 166, 'dg-stroke'), text(xs[4] - 70, 236, 'one column = a Series: df["sales_eur"]', 'dg-ink dg-bold', 12),
    text(20, 216, 'one cell: df.loc[0, "sales_eur"] is 719.93', 'dg-ink', 12));
}

// ---- groupby ----
const TOY = [['Mon', 500], ['Sat', 900], ['Mon', 540], ['Sat', 960], ['Mon', 520], ['Sat', 840]];

/** Group means for the toy table (exported for tests). */
export function groupMeans() {
  const keys = [...new Set(TOY.map((r) => r[0]))];
  return keys.map((k) => { const vals = TOY.filter((r) => r[0] === k).map((r) => r[1]); return { key: k, vals, mean: mean(vals) }; });
}

/** Split, apply, combine on a made-up six-row table. */
export function groupbyFlow() {
  const groups = groupMeans();
  const src = TOY.map((r, i) => group(rect(10, 52 + i * 28, 140, 26, 'dg-box', 3), text(20, 70 + i * 28, `${r[0]}   ${r[1]}`, 'dg-ink dg-mono', 12)));
  const parts = groups.map((g, gi) => group(rect(250, 52 + gi * 96, 180, 86, 'dg-box', 3), text(260, 72 + gi * 96, `${g.key}: ${g.vals.join(', ')}`, 'dg-ink dg-mono', 12),
    text(260, 98 + gi * 96, `mean = ${fmt2(g.mean).replace(/\.00$/, '')}`, 'dg-accent dg-mono dg-bold', 12)));
  const out = groups.map((g, gi) => group(rect(520, 70 + gi * 40, 180, 34, 'dg-box dg-box-good', 3), text(530, 92 + gi * 40, `${g.key}   ${fmt2(g.mean).replace(/\.00$/, '')}`, 'dg-ink dg-mono dg-bold', 12)));
  return svgRoot(720, 260, 'Group by: split, apply, combine',
    `A made-up table of six days with weekday and sales. Split by weekday into ${groups.map((g) => `${g.key} with ${g.vals.join(', ')}`).join(' and ')}. Apply mean to each group: ${groups.map((g) => `${g.key} ${g.mean}`).join(', ')}. Combine into a small result table.`,
    text(10, 24, 'df.groupby("weekday")["sales"].mean()', 'dg-ink dg-mono dg-bold', 13),
    text(10, 44, 'toy table', 'dg-muted', 11), ...src, text(250, 44, '1. split by key', 'dg-ink dg-bold', 12), ...parts, text(520, 58, '3. combine', 'dg-ink dg-bold', 12), ...out,
    arrow(155, 130, 245, 130), arrow(435, 130, 515, 130), text(436, 120, '2. apply mean', 'dg-ink', 11), line(10, 236, 710, 236, 'dg-line'),
    text(10, 254, 'Each group is processed separately, then the answers are stacked.', 'dg-muted', 12));
}
