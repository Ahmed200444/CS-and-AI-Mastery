// Diagrams: pipeline, split-bar.
import { svgRoot, group, text, rect, arrow, line } from './svg.js';

const ROWS = 300;
const TEST_FRACTION = 0.25;
const N_TEST = Math.ceil(TEST_FRACTION * ROWS);
const N_TRAIN = ROWS - N_TEST;

const STAGES = [
  ['1. Raw table', `${ROWS} days`, 'Rows and columns'],
  ['2. Split', `${N_TRAIN} train / ${N_TEST} test`, 'Seeded shuffle, then cut'],
  ['3. Fit', `on ${N_TRAIN} train rows`, 'Learn from train only'],
  ['4. Predict', `${N_TEST} test rows`, 'Inputs only, no answers'],
  ['5. Score', `${N_TEST} true answers`, 'Compare and report'],
];

function stageBox(i, [title, big, small]) {
  const x = 10 + i * 142;
  return group(rect(x, 40, 128, 104, i === 4 ? 'dg-box dg-box-accent' : 'dg-box'),
    text(x + 64, 66, title, 'dg-ink dg-bold dg-mid', 14),
    text(x + 64, 94, big, 'dg-accent dg-bold dg-mid', 12),
    text(x + 64, 122, small, 'dg-muted dg-mid', 11));
}

/** The supervised-learning pipeline with the row counts of this workshop's data. */
export function pipeline() {
  const arrows = [0, 1, 2, 3].map((i) => arrow(10 + i * 142 + 128, 92, 10 + (i + 1) * 142, 92));
  return svgRoot(730, 200, 'The machine learning pipeline',
    `Five steps left to right. A table of ${ROWS} days is split into ${N_TRAIN} training rows and ${N_TEST} test rows. The model is fitted on the training rows only, predicts the ${N_TEST} test rows, and is scored against their true answers.`,
    text(10, 24, `Example with a ${Math.round(TEST_FRACTION * 100)}% test share: ${N_TRAIN} + ${N_TEST} = ${ROWS}`, 'dg-muted', 12),
    ...STAGES.map((s, i) => stageBox(i, s)), ...arrows,
    line(10, 166, 720, 166, 'dg-line'),
    text(10, 188, 'The test rows are touched only in steps 4 and 5, never in step 3.', 'dg-ink dg-bold', 12));
}

const EX_N = 12;
const EX_TEST = Math.ceil(TEST_FRACTION * EX_N);
const EX_ORDER = [7, 2, 11, 0, 5, 9, 3, 10, 1, 6, 4, 8];

function bar(x, w, label, cls, count) {
  return group(rect(x, 44, w, 40, cls, 4), text(x + w / 2, 69, `${label}: ${count} rows`, 'dg-ink dg-bold dg-mid', 13));
}

function exampleCells() {
  return EX_ORDER.map((day, i) => {
    const isTest = i < EX_TEST;
    return group(rect(10 + i * 58, 152, 52, 34, isTest ? 'dg-box dg-test' : 'dg-box dg-train', 4),
      text(10 + i * 58 + 26, 174, `day ${day}`, 'dg-ink dg-mid', 12));
  });
}

/** The split as a proportional bar plus a 12-day worked example. */
export function splitBar() {
  const width = 700;
  const trainW = (N_TRAIN / ROWS) * width;
  return svgRoot(730, 230, 'Train and test split',
    `A bar of ${ROWS} days: ${N_TRAIN} training rows (${100 - TEST_FRACTION * 100} percent, solid) and ${N_TEST} test rows (${TEST_FRACTION * 100} percent, dashed outline). Below, an illustration with 12 days in a made-up shuffled order: the first ${EX_TEST} of the shuffle are test, the other ${EX_N - EX_TEST} are train.`,
    text(10, 28, `All ${ROWS} days`, 'dg-muted', 12),
    bar(10, trainW, 'Train', 'dg-box dg-train', N_TRAIN), bar(10 + trainW, width - trainW, 'Test', 'dg-box dg-test', N_TEST),
    text(10, 120, `Illustration: ${EX_N} days in a made-up shuffled order. nTest = ceil(${TEST_FRACTION} x ${EX_N}) = ${EX_TEST}`, 'dg-ink', 12),
    text(10, 142, 'The first ones in the shuffle are test (dashed), the rest are train (solid).', 'dg-muted', 12),
    ...exampleCells());
}
