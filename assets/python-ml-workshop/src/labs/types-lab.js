// types-lab: Python values and types. A small JavaScript re-implementation of Python's literal and operator rules.
import { el, badge, mountLab, panel, row, textField, btn, selectField, numberField, codeBlock, dataTable, calc, message } from './kit.js';
import { parsePyLiteral, pyRepr, pyBinaryOp, inferDtype, sortAnswers, SORTER_TYPES } from './pure.js';

const EXAMPLES = ['3', '3.0', '"3"', 'True', 'None', '[110, 128]', '2.5e3'];
const OPS = [['+', '+  add'], ['-', '-  subtract'], ['*', '*  multiply'], ['/', '/  divide']];

const CODE = `type(3)            # <class 'int'>
type(3.0)          # <class 'float'>
type("3")          # <class 'str'>
type(True)         # <class 'bool'>
type(None)         # <class 'NoneType'>
type([110, 128])   # <class 'list'>

3 + 3.0            # 6.0   (int + float -> float)
"3" + "3"          # '33'  (str + str joins text)
"3" + 3            # TypeError: can only concatenate str (not "int") to str
3 * "ab"           # 'ababab'`;

function typePanel(lab) {
  const result = el('div', { class: 'lab-result' });
  const update = (text) => {
    const r = parsePyLiteral(text);
    if (!r.ok) { result.replaceChildren(message('warn', r.error)); return; }
    const shown = `type(${text.trim()})  ->  <class '${r.kind}'>`;
    result.replaceChildren(calc([`\`${shown}\``, `Python shows this value as \`${pyRepr(r)}\`.`]));
    lab.announce(`${text.trim()} is of type ${r.kind}`);
    lab.touched();
  };
  const field = textField({ label: 'A Python value', value: '3', onInput: update, hint: 'Try text in quotes, True, None, or a list in square brackets.' });
  const buttons = el('div', { class: 'lab-btnrow', role: 'group', 'aria-label': 'Example values' }, EXAMPLES.map((ex) => btn(ex, () => field.set(ex))));
  update('3');
  return panel('1. What type is this value?', null, field.el, buttons, result);
}

function opPanel(lab) {
  const result = el('div', { class: 'lab-result' });
  let a = '"3"'; let b = '3'; let op = '+';
  const update = () => {
    const pa = parsePyLiteral(a); const pb = parsePyLiteral(b);
    if (!pa.ok || !pb.ok) { result.replaceChildren(message('warn', (pa.ok ? pb : pa).error)); return; }
    const r = pyBinaryOp(pa, op, pb);
    const expr = `${pyRepr(pa)} ${op} ${pyRepr(pb)}`;
    if (!r.ok) { result.replaceChildren(calc([`\`${expr}\``, message('bad', r.error)])); lab.announce(r.error); return; }
    result.replaceChildren(calc([`\`${expr}\``, `result: \`${pyRepr(r)}\`, of type \`${r.kind}\``]));
    lab.announce(`${expr} gives ${pyRepr(r)}, type ${r.kind}`);
    lab.touched();
  };
  const fa = textField({ label: 'Left value', value: a, onInput: (v) => { a = v; update(); } });
  const fb = textField({ label: 'Right value', value: b, onInput: (v) => { b = v; update(); } });
  const fo = selectField({ label: 'Operator', options: OPS, value: op, onChange: (v) => { op = v; update(); } });
  update();
  return panel('2. What happens when you combine two values?', null, row(fa.el, fo.el, fb.el), result);
}

function whyDtype(rows, col, dtype) {
  const wholeOnly = rows.every((r) => r[col] === null || Number.isInteger(r[col]));
  if (dtype === 'float64' && wholeOnly) return 'The values are whole numbers, but the column has missing cells and NaN is a float, so pandas stores the whole column as float64.';
  if (dtype === 'float64') return 'The column has decimal values (or missing cells), so pandas stores it as float64.';
  if (dtype === 'object') return 'The column holds text, which pandas stores with dtype object.';
  return 'Whole numbers with no missing cells, so pandas can use int64.';
}

function cellPanel(lab) {
  const cols = lab.ctx.data.columns;
  const out = el('div', { class: 'lab-result' });
  let col = 'morning_visitors'; let rowNo = 0;
  const update = () => {
    const raw = lab.rows[rowNo][col];
    const dtype = inferDtype(lab.rows.map((r) => r[col]));
    const shown = raw === null ? 'NaN (missing: an empty cell in the CSV)' : String(raw);
    out.replaceChildren(dataTable({ caption: `Row ${rowNo}, column ${col}`, head: ['What', 'Value'], rows: [
      ['Cell value', shown], ['Whole column dtype in pandas', dtype],
      ['Why', whyDtype(lab.rows, col, dtype)],
    ], rowHeader: true }));
    lab.announce(`Column ${col} is ${dtype}`);
    lab.touched();
  };
  const sel = selectField({ label: 'Column', options: cols.map((c) => [c, c]), value: col, onChange: (v) => { col = v; update(); } });
  const num = numberField({ label: 'Row number (0 to 299)', min: 0, max: lab.rows.length - 1, value: 0, onChange: (v) => { rowNo = v; update(); } });
  update();
  return panel('3. A real cell from cafe_days.csv', null, row(sel.el, num.el), out);
}

const REASON = {
  int: 'a whole number with no decimal point', float: 'a number with a decimal point (or an exponent)',
  str: 'anything inside quotes is text, even if it looks like a number', bool: 'only True and False, spelled exactly like that',
  NoneType: 'None is Python\u2019s "nothing here" value', list: 'square brackets make a list',
};

function sorterPanel(lab) {
  const answers = sortAnswers();
  const picks = answers.map(() => '');
  const verdict = el('div', { class: 'lab-result' });
  const selects = answers.map((a, i) => selectField({
    label: `What type is ${a.text} ?`, value: '',
    options: [['', 'choose a type'], ...SORTER_TYPES.map((k) => [k, k])],
    onChange: (v) => { picks[i] = v; },
  }));
  const check = () => {
    const rows = answers.map((a, i) => [a.text, picks[i] || '(not chosen)', a.kind, picks[i] === a.kind ? 'correct' : 'not yet', REASON[a.kind]]);
    const right = rows.filter((r) => r[3] === 'correct').length;
    verdict.replaceChildren(dataTable({ caption: `Type sorter result: ${right} of ${answers.length} correct`, head: ['Value', 'Your pick', 'Python says', 'Result', 'Why'], rows, rowHeader: true }));
    lab.announceNow(`${right} of ${answers.length} correct`);
    lab.touched();
  };
  return panel('4. Type sorter: put each value in its type', null,
    el('div', { class: 'lab-grid-fields' }, selects.map((s) => s.el)), btn('Check my sorting', check, { variant: 'primary' }), verdict);
}

export function mount(host, ctx) {
  // mount() returns { destroy() }.
  return mountLab(host, ctx, {
    id: 'types-lab', title: 'Types lab', kind: 'toy',
    note: 'Nothing is trained. This is a small JavaScript re-implementation of Python\u2019s rules for teaching; the code below is what real Python prints.',
    intro: 'Every value has a **type**, and the type decides what operations make sense. Change the values and watch the type and the error messages.',
  }, (body, lab) => {
    body.append(badge('toy'), typePanel(lab), opPanel(lab), cellPanel(lab), sorterPanel(lab), codeBlock('The same checks in Python', CODE));
  });
}
