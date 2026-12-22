// loop-trace: step through loops, conditions and a function call, line by line, over real morning_visitors values.
// mount() returns { destroy() }.
import { el, badge, mountLab, panel, row, btn, selectField, sliderField, dataTable, calc, inline } from './kit.js';
import { LOOP_TASKS, traceLoop } from './pure.js';

function codeView(lines, active) {
  const code = el('code', {});
  lines.forEach((text, i) => {
    const on = i === active;
    code.append(el('span', { class: on ? 'lab-line lab-hl' : 'lab-line' }, `${on ? '> ' : '  '}${text}\n`));
  });
  return el('figure', { class: 'lab-code' }, el('figcaption', { text: 'Python (the line marked > is the one just executed)' }), el('pre', { tabindex: '0' }, code));
}

const show = (v) => (v === null || v === undefined ? '(not set yet)' : String(v));

function traceView(state, steps) {
  const task = LOOP_TASKS[state.task];
  const cur = steps[state.step];
  const done = steps.slice(0, state.step + 1);
  return [
    codeView(task.lines, cur.line),
    el('p', { class: 'lab-step-note' }, el('strong', { text: `Step ${state.step + 1} of ${steps.length}: ` }), inline(cur.note)),
    dataTable({
      caption: 'Trace table: variable values after each executed line',
      head: ['Step', 'Line', ...task.vars],
      rows: done.map((s, i) => [String(i + 1), String(s.line + 1), ...task.vars.map((v) => show(s.vars[v]))]),
      numCols: [0, 1],
    }),
  ];
}

function build(body, lab) {
  const values = lab.rows.filter((r) => r.morning_visitors !== null).map((r) => r.morning_visitors);
  const state = { task: 'sum', n: 4, step: 0 };
  const view = el('div', { class: 'lab-result' });
  const steps = () => traceLoop(values.slice(0, state.n), state.task);
  const render = () => view.replaceChildren(...traceView(state, steps()));
  const go = (to) => {
    state.step = Math.max(0, Math.min(steps().length - 1, to));
    render();
    lab.touched();
    lab.announceNow(`Step ${state.step + 1}: ${steps()[state.step].note.replace(/`/g, '')}`);
  };
  const restart = () => { state.step = 0; render(); };
  const taskSel = selectField({ label: 'Program', options: Object.entries(LOOP_TASKS).map(([k, t]) => [k, t.label]), value: state.task, onChange: (v) => { state.task = v; restart(); lab.touched(); } });
  const nSlider = sliderField({ label: 'How many days to loop over', min: 2, max: 6, value: state.n, onChange: (v) => { state.n = v; restart(); lab.touched(); } });
  const buttons = el('div', { class: 'lab-btnrow' },
    btn('Back', () => go(state.step - 1)), btn('Next step', () => go(state.step + 1), { variant: 'primary' }),
    btn('Run to the end', () => go(steps().length - 1)), btn('Start over', () => { restart(); lab.announceNow('Back at the start'); lab.touched(); }));
  render();
  body.append(badge('toy'),
    panel('Step through the program', null, row(taskSel.el, nSlider.el), buttons, view,
      calc(['The values are the first non-missing `morning_visitors` in the real CSV. The threshold 120 in the function example is hand-set.'])),
    panel('What to notice', null, calc([
      'A **loop** repeats its block once per item; each pass changes a variable.',
      'A **condition** (`if`) decides whether a line runs at all: step through the busiest-morning program and watch line 4 get skipped.',
      'A **function call** jumps into the function, binds the parameter, runs the body and returns a value to where it was called.',
      'Later, `numpy` and `pandas` do this repetition for you without writing the loop (see the vector lab).'])));
}

export function mount(host, ctx) {
  return mountLab(host, ctx, {
    id: 'loop-trace', title: 'Loop trace',
    note: 'Nothing is trained. The numbers are real values from the CSV; the stepper replays the program in JavaScript so you can see every variable.',
    intro: 'Press **Next step** to run one line at a time and watch the variables change.',
  }, build);
}
