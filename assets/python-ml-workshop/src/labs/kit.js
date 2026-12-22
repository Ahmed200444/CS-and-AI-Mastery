// Shared DOM building blocks for the labs. Text goes in through textContent and el() only, never as markup.
import { el, badge, inline, fmt } from '../core/dom.js';

export { el, inline, fmt, badge };

let counter = 0;
export const uid = (prefix = 'lab') => `${prefix}-${(counter += 1)}`;

export function debounce(fn, ms) {
  let t = null;
  const wrapped = (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  wrapped.cancel = () => clearTimeout(t);
  return wrapped;
}

/** Percent with one decimal, e.g. 0.9067 -> "90.7%". */
export const pct = (x) => (x == null ? '\u2014' : `${(x * 100).toFixed(1)}%`);
export const f2 = (x) => fmt(x, 2);
export const f3 = (x) => fmt(x, 3);

/* ---------- messages ---------- */

const PREFIX = { bad: 'Problem: ', warn: 'Careful: ', good: 'Good: ', info: '' };
export function message(tone, ...children) {
  return el('div', { class: `lab-msg lab-msg-${tone}`, role: 'note' }, el('strong', { text: PREFIX[tone] ?? '' }), ...children);
}
export const errorBox = (text) => message('bad', text);

/* ---------- mounting ---------- */

const hasData = (ctx) => ctx && ctx.data && Array.isArray(ctx.data.rows) && ctx.data.rows.length > 0;

/**
 * mountLab(host, ctx, { id, title, kind, note?, intro? }, build(body, lab)) -> { destroy() }
 * lab = { ctx, rows, onCleanup(fn), say(msg) (debounced announce), say now: sayNow(msg), touched() (markDone once) }.
 * Each lab file adds its own honesty badge(s) so the label is visible next to the code that earns it.
 */
export function mountLab(host, ctx, opts, build) {
  host.replaceChildren();
  const cleanups = [];
  const root = el('div', { class: `lab lab-${opts.id}`, role: 'group', 'aria-label': opts.title });
  if (opts.note) root.append(el('p', { class: 'lab-note', text: opts.note }));
  if (opts.intro) root.append(el('p', { class: 'lab-intro' }, inline(opts.intro)));
  const body = el('div', { class: 'lab-body' });
  root.append(body);
  host.append(root);
  const say = debounce((msg) => ctx.announce && ctx.announce(msg), 500);
  let marked = false;
  let ready = false; // the first draw is not learner activity: no completion mark, no announcement
  const lab = {
    ctx,
    rows: hasData(ctx) ? ctx.data.rows : [],
    onCleanup: (fn) => cleanups.push(fn),
    announce: (msg) => { if (ready) say(msg); },
    announceNow: (msg) => ctx.announce && ctx.announce(msg),
    touched: () => { if (ready && !marked) { marked = true; if (ctx.markDone) ctx.markDone(); } },
  };
  cleanups.push(say.cancel);
  if (!hasData(ctx)) {
    body.append(errorBox('The cafe data did not load, so this lab cannot run. Reload the page; if it keeps happening, check that data/cafe_days.csv is being served.'));
  } else {
    try { build(body, lab); } catch (e) { body.append(errorBox(`This lab hit a problem and stopped: ${e.message}`)); }
  }
  ready = true;
  return { destroy() { cleanups.forEach((fn) => fn()); host.replaceChildren(); } };
}

/** Run render(); on failure show a friendly message in `out` instead of throwing. */
export function safeRender(out, render) {
  try {
    const nodes = render();
    out.replaceChildren(...[nodes].flat().filter(Boolean));
  } catch (e) {
    out.replaceChildren(errorBox(e.message));
  }
}

/* ---------- layout ---------- */

export function panel(title, kind, ...children) {
  const id = uid('pnl');
  return el('section', { class: 'lab-panel', 'aria-labelledby': id },
    el('h3', { class: 'lab-h', id, text: title }), kind ? badge(kind) : null, ...children);
}

export const row = (...children) => el('div', { class: 'lab-row' }, ...children);

export function stats(pairs) {
  return el('dl', { class: 'lab-stats' }, pairs.map(([k, v]) => el('div', { class: 'lab-stat' }, el('dt', { text: k }), el('dd', { text: String(v) }))));
}

export function textAlt(summary, ...nodes) {
  return el('details', { class: 'lab-alt' }, el('summary', { text: summary }), el('div', { class: 'lab-alt-body' }, ...nodes));
}

export function calc(lines) {
  return el('ol', { class: 'lab-calc' }, lines.map((l) => el('li', {}, l instanceof Node ? l : inline(l))));
}

export function codeBlock(title, code) {
  return el('figure', { class: 'lab-code' }, el('figcaption', { text: title }), el('pre', { tabindex: '0' }, el('code', { text: code })));
}

/** table: head = string[]; rows = Array<Array<string|number|Node>>; numCols = column indexes to right-align. */
export function dataTable({ caption, head, rows, numCols = [], rowHeader = false }) {
  const isNum = (j) => numCols.includes(j);
  const thead = el('thead', {}, el('tr', {}, head.map((h, j) => el('th', { scope: 'col', class: isNum(j) ? 'lab-num' : null, text: h }))));
  const tbody = el('tbody', {}, rows.map((r) => el('tr', {}, r.map((c, j) => {
    const tag = rowHeader && j === 0 ? 'th' : 'td';
    return el(tag, { scope: tag === 'th' ? 'row' : null, class: isNum(j) ? 'lab-num' : null }, c);
  }))));
  const table = el('table', { class: 'lab-table' }, el('caption', { text: caption }), thead, tbody);
  return el('div', { class: 'lab-table-wrap', role: 'region', 'aria-label': caption, tabindex: '0' }, table);
}

/** 2x2 confusion matrix as a labelled table. */
export function confusionTable(cm, caption = 'Confusion matrix (class 1 = busy)') {
  return dataTable({
    caption,
    head: ['', 'Predicted 0 (quiet)', 'Predicted 1 (busy)'],
    rows: [
      ['Actually 0 (quiet)', `TN = ${cm.tn}`, `FP = ${cm.fp}`],
      ['Actually 1 (busy)', `FN = ${cm.fn}`, `TP = ${cm.tp}`],
    ],
    rowHeader: true,
    numCols: [1, 2],
  });
}

/* ---------- controls ---------- */

function fieldWrap(id, label, control, hint) {
  const hintId = hint ? `${id}-hint` : null;
  if (hintId) control.setAttribute('aria-describedby', hintId);
  return el('div', { class: 'lab-field' }, el('label', { for: id, text: label }), control, hint ? el('small', { id: hintId, class: 'lab-hint', text: hint }) : null);
}

export function sliderField({ label, min, max, step = 1, value, format = String, onChange, hint }) {
  const id = uid('rng');
  const out = el('output', { for: id, class: 'lab-out', text: format(value) });
  const input = el('input', { type: 'range', id, min, max, step, value, class: 'lab-range' });
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = format(v);
    onChange(v);
  });
  const wrap = fieldWrap(id, label, el('div', { class: 'lab-field-row' }, input, out), hint);
  return { el: wrap, input, set(v) { input.value = String(v); out.textContent = format(v); } };
}

export function numberField({ label, min, max, step = 1, value, onChange, hint }) {
  const id = uid('num');
  const input = el('input', { type: 'number', id, min, max, step, value, class: 'lab-input' });
  const err = el('small', { class: 'lab-field-error', id: `${id}-err` });
  const handle = () => {
    const v = Number(input.value);
    const valid = input.value.trim() !== '' && Number.isInteger(v) && v >= min && v <= max;
    input.setAttribute('aria-invalid', valid ? 'false' : 'true');
    err.textContent = valid ? '' : `Enter a whole number from ${min} to ${max}.`;
    if (valid) onChange(v);
  };
  input.addEventListener('change', handle);
  input.addEventListener('input', handle);
  return { el: fieldWrap(id, label, el('div', { class: 'lab-field-col' }, input, err), hint), input };
}

export function selectField({ label, options, value, onChange, hint }) {
  const id = uid('sel');
  const select = el('select', { id, class: 'lab-select' }, options.map(([v, text]) => el('option', { value: v, selected: v === value, text })));
  select.addEventListener('change', () => onChange(select.value));
  return { el: fieldWrap(id, label, select, hint), select };
}

export function checkField({ label, checked, onChange, hint }) {
  const id = uid('chk');
  const input = el('input', { type: 'checkbox', id, checked: !!checked });
  input.addEventListener('change', () => onChange(input.checked));
  const hintEl = hint ? el('small', { class: 'lab-hint', text: hint }) : null;
  return { el: el('div', { class: 'lab-check' }, input, el('label', { for: id, text: label }), hintEl), input };
}

export function btn(text, onClick, { variant = 'plain', disabled = false } = {}) {
  const b = el('button', { type: 'button', class: `lab-btn lab-btn-${variant}`, disabled, text });
  b.addEventListener('click', onClick);
  return b;
}

export function textField({ label, value, onInput, hint, maxlength = 80 }) {
  const id = uid('txt');
  const input = el('input', { type: 'text', id, value, maxlength, class: 'lab-input lab-mono', autocomplete: 'off', spellcheck: 'false' });
  input.addEventListener('input', () => onInput(input.value));
  return { el: fieldWrap(id, label, input, hint), input, set(v) { input.value = v; onInput(v); } };
}

/** Any finite decimal number (e.g. a threshold value for a mask). */
export function decimalField({ label, value, onChange, hint }) {
  const id = uid('dec');
  const input = el('input', { type: 'number', id, step: 'any', value, class: 'lab-input' });
  const err = el('small', { class: 'lab-field-error', id: `${id}-err` });
  const handle = () => {
    const v = Number(input.value);
    const valid = input.value.trim() !== '' && Number.isFinite(v);
    input.setAttribute('aria-invalid', valid ? 'false' : 'true');
    err.textContent = valid ? '' : 'Enter a number.';
    if (valid) onChange(v);
  };
  input.addEventListener('input', handle);
  input.addEventListener('change', handle);
  return { el: fieldWrap(id, label, el('div', { class: 'lab-field-col' }, input, err), hint), input };
}
