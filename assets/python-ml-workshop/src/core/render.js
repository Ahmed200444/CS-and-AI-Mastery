// Block renderer (all schema block types) and the lesson view. Content text always goes through inline().
import { el, inline } from './dom.js';
import { renderQuiz } from './quiz.js';
import { renderCode, codeBox } from './code.js';
import { renderRuler, doneModuleIds } from './timeline-view.js';

/** Disposal scope: collect cleanup functions, run them in reverse on route change. */
export function createScope() {
  const fns = [];
  return {
    add(fn) { fns.push(fn); },
    dispose() {
      while (fns.length) {
        try { fns.pop()(); } catch { /* a lab failing to clean up must not block navigation */ }
      }
    },
  };
}

const DEFAULT_TITLES = { quiz: 'Check your understanding', exercise: 'Exercise', diagram: 'Diagram', lab: 'Lab', links: 'Go deeper in the full lessons' };
const INTERACTIVE = new Set(['lab', 'quiz', 'exercise']);
export const blockKey = (moduleId, block) => `${moduleId}/${block.id}`;
export const isInteractive = (block) => INTERACTIVE.has(block.type);

function heading(opts, text, id) {
  const tag = `h${opts.level}`;
  return el(tag, { id, class: 'block-title', tabindex: opts.level === 1 ? '-1' : null, text });
}

const paragraphs = (body) => String(body || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  .map((p) => el('p', {}, inline(p)));

function textBlock(block, opts, hid) {
  const title = block.title || (opts.mode === 'slide' ? opts.fallbackTitle : '');
  const useBullets = opts.mode === 'slide' && Array.isArray(block.bullets) && block.bullets.length > 0;
  return el('div', { class: 'prose' },
    title ? heading(opts, title, hid) : null,
    useBullets ? el('ul', { class: 'bullets' }, block.bullets.map((b) => el('li', {}, inline(b)))) : paragraphs(block.body));
}

const TONE_LABEL = { tip: 'Tip', warn: 'Watch out', why: 'Why' };
function calloutBlock(block, opts, hid) {
  const tone = TONE_LABEL[block.tone] ? block.tone : 'tip';
  const head = heading({ ...opts, level: opts.mode === 'slide' ? 1 : opts.level + 1 }, '', hid);
  head.append(el('span', { class: 'callout-tag', text: TONE_LABEL[tone] }), ' ', block.title || '');
  return el('aside', { class: `callout callout-${tone}`, 'aria-labelledby': hid }, head, paragraphs(block.body));
}

function notice(text) {
  return el('p', { class: 'notice', role: 'note', text });
}

function diagramBlock(block, opts, hid, env) {
  const make = env.diagrams?.[block.name];
  const figure = el('figure', { class: 'diagram' });
  let drawnTitle = '';
  if (typeof make !== 'function') {
    figure.append(notice(`The diagram "${block.name}" is not available yet.`));
  } else {
    try {
      const drawing = make({});
      drawnTitle = drawing.querySelector('title')?.textContent || '';
      figure.append(drawing);
    } catch { figure.append(notice('This diagram could not be drawn.')); }
  }
  if (block.caption) figure.append(el('figcaption', {}, inline(block.caption)));
  if (block.alt) figure.append(el('details', { class: 'alt-text' }, el('summary', { text: 'Text description of this diagram' }), el('p', {}, inline(block.alt))));
  return el('div', {}, heading(opts, block.title || drawnTitle || DEFAULT_TITLES.diagram, hid), figure);
}

function exerciseBlock(block, opts, hid, env) {
  const key = opts.key;
  const hints = (block.hints || []).map((h, i) => el('details', { class: 'reveal' }, el('summary', { text: `Hint ${i + 1}` }), el('p', {}, inline(h))));
  const solution = el('details', { class: 'reveal reveal-solution' }, el('summary', { text: 'Show solution' }),
    codeBox(block.solution || '', { announce: env.announce, label: 'Solution code' }),
    block.selfCheck ? el('p', { class: 'self-check' }, el('strong', { text: 'Self-check: ' }), inline(block.selfCheck)) : null);
  solution.addEventListener('toggle', () => { if (solution.open) env.store.markDone(key); });
  return el('div', { class: 'exercise' }, heading(opts, DEFAULT_TITLES.exercise, hid),
    el('div', { class: 'prose' }, paragraphs(block.prompt)),
    block.starter ? el('div', {}, el('p', { class: 'code-output-label', text: 'Starter code' }), codeBox(block.starter, { announce: env.announce, label: 'Starter code' })) : null,
    hints, solution);
}

function friendlyLabMessage(host, text, retry) {
  host.replaceChildren(notice(text), retry ? el('button', { type: 'button', class: 'btn btn-small', onclick: retry }, 'Try again') : null);
  host.removeAttribute('aria-busy');
}

/** Lazy-load a lab and mount it; destroyed through the scope. */
export async function mountLab(host, labId, env, scope) {
  let alive = true;
  scope.add(() => { alive = false; });
  const entry = env.labs?.[labId];
  if (!entry || typeof entry.load !== 'function') return friendlyLabMessage(host, `The lab "${labId}" is not available yet.`);
  const attempt = async () => {
    host.setAttribute('aria-busy', 'true');
    host.replaceChildren(el('p', { class: 'muted', text: 'Loading lab…' }));
    try {
      const [mod, ctx] = await Promise.all([entry.load(), env.getCtx(labId)]);
      if (!alive) return;
      host.replaceChildren();
      host.removeAttribute('aria-busy');
      const handle = mod.mount(host, ctx);
      if (handle && typeof handle.destroy === 'function') scope.add(() => handle.destroy());
    } catch {
      if (alive) friendlyLabMessage(host, 'This lab could not start. The data or the lab code did not load.', attempt);
    }
  };
  return attempt();
}

function labBlock(block, opts, hid, env, scope) {
  const host = el('div', { class: 'lab-host', 'data-lab': block.labId });
  mountLab(host, block.labId, env, scope);
  return el('div', { class: 'lab' }, heading(opts, block.title || DEFAULT_TITLES.lab, hid),
    block.intro ? el('p', {}, inline(block.intro)) : null,
    Array.isArray(block.steps) && block.steps.length ? el('ol', { class: 'lab-steps' }, block.steps.map((s) => el('li', {}, inline(s)))) : null,
    host,
    block.expect ? el('p', { class: 'lab-expect' }, el('strong', { text: 'What you should notice: ' }), inline(block.expect)) : null);
}

function quizBlock(block, opts, hid, env) {
  return renderQuiz(block, { key: opts.key, head: heading(opts, block.title || DEFAULT_TITLES.quiz, hid), store: env.store, announce: env.announce });
}

function codeBlock(block, opts, hid, env) {
  return renderCode(block, { head: heading(opts, block.title || 'Code', hid), announce: env.announce, loadCsv: env.loadCsv });
}

const SAFE_ID = /^[a-z0-9-]+$/;
/** Address of an existing lesson on the site, or null when an id is malformed. */
export const lessonHref = (course, lesson) => (SAFE_ID.test(course) && SAFE_ID.test(lesson) ? `../courses/${course}.html#${lesson}` : null);

function linksBlock(block, opts, hid) {
  const items = (block.items || []).filter((i) => lessonHref(i.course, i.lesson));
  return el('div', { class: 'links-block' }, heading(opts, block.title || DEFAULT_TITLES.links, hid),
    el('ul', { class: 'links-list' }, items.map((i) => el('li', {}, el('a', { href: lessonHref(i.course, i.lesson) }, i.label), el('p', {}, inline(i.why || ''))))));
}

const RENDERERS = { text: textBlock, callout: calloutBlock, code: codeBlock, lab: labBlock, diagram: diagramBlock, quiz: quizBlock, exercise: exerciseBlock, links: linksBlock };

/**
 * Render one block. opts: {mode:'lesson'|'slide', level, moduleId, fallbackTitle}.
 * Returns an element; unknown block types give a friendly notice instead of throwing.
 */
export function renderBlock(block, opts, env, scope) {
  const render = RENDERERS[block?.type];
  const hid = `h-${opts.moduleId}-${block?.id || 'x'}`;
  const full = { level: 2, mode: 'lesson', ...opts, key: blockKey(opts.moduleId, block || {}) };
  const tag = full.mode === 'slide' ? 'div' : 'section';
  const attrs = { class: `block block-${block?.type || 'unknown'}`, id: full.mode === 'slide' ? null : `b-${block?.id}`, 'aria-labelledby': full.mode === 'slide' ? null : hid };
  try {
    if (!render) return el(tag, attrs, notice(`This block type (${block?.type}) is not supported.`));
    return el(tag, attrs, render(block, full, hid, env, scope));
  } catch {
    return el(tag, attrs, notice('This block could not be displayed.'));
  }
}

function lessonProgress(mod, store) {
  const acts = mod.blocks.filter(isInteractive);
  if (store.isDone(`mod:${mod.id}`)) return { done: acts.length, total: acts.length, fraction: 1 };
  const finished = (b) => (b.type === 'lab' ? store.labDone(b.labId) : store.isDone(blockKey(mod.id, b)));
  const done = acts.filter(finished).length;
  return { done, total: acts.length, fraction: acts.length ? done / acts.length : 0 };
}

function lessonBar(mod, env, idx) {
  const { schedule, store } = env;
  const item = schedule[idx];
  const ruler = renderRuler(schedule, { compact: true, currentId: mod.id, label: `Workshop timeline. ${mod.title} runs minutes ${item?.start ?? 0} to ${item?.end ?? 0}.` });
  const status = el('span', { class: 'lesson-status' });
  const refresh = () => {
    const p = lessonProgress(mod, store);
    ruler.update({ currentId: mod.id, fraction: p.fraction, doneIds: doneModuleIds(schedule, store) });
    status.textContent = store.isDone(`mod:${mod.id}`) ? 'Module completed' : p.total ? `Activities done: ${p.done} of ${p.total}` : 'No activities in this module';
  };
  refresh();
  const bar = el('div', { class: 'lesson-bar' },
    el('div', { class: 'lesson-bar-row' },
      el('p', { class: 'lesson-where' }, el('a', { href: '#/' }, 'Timeline'), ` / ${mod.title}`),
      status,
      el('a', { class: 'btn btn-small', href: `#/present/${mod.id}` }, 'Present')),
    ruler.node);
  return { node: bar, refresh };
}

function moduleNav(schedule, idx) {
  const prev = schedule[idx - 1];
  const next = schedule[idx + 1];
  const link = (item, dir) => (item ? (item.isBreak
    ? el('span', { class: 'muted', text: `${dir}: ${item.title} (break)` })
    : el('a', { class: 'btn', href: `#/lesson/${item.id}` }, `${dir}: ${item.title}`)) : null);
  return el('nav', { class: 'module-nav', 'aria-label': 'Module navigation' }, link(prev, 'Previous'), link(next, 'Next'));
}

function completeButton(mod, env) {
  const { store, announce } = env;
  const button = el('button', { type: 'button', class: 'btn btn-primary' });
  const paint = () => {
    const done = store.isDone(`mod:${mod.id}`);
    button.textContent = done ? '✓ Module completed' : 'Mark module complete';
    button.setAttribute('aria-pressed', done ? 'true' : 'false');
  };
  paint();
  button.addEventListener('click', () => {
    store.markDone(`mod:${mod.id}`);
    paint();
    announce(`${mod.title} marked complete.`);
  });
  return button;
}

/** Lesson view for a module (or break pseudo-module). Returns {title, root, destroy} or null when unknown. */
export function renderLesson(route, env) {
  const mod = env.getModule(route.id);
  if (!mod) return null;
  const scope = createScope();
  const idx = env.schedule.findIndex((s) => s.id === mod.id);
  const bar = lessonBar(mod, env, idx);
  scope.add(env.store.subscribe(bar.refresh));
  const item = env.schedule[idx];
  const objectives = Array.isArray(mod.objectives) && mod.objectives.length
    ? el('div', { class: 'objectives' }, el('h2', { text: 'By the end you can' }), el('ul', {}, mod.objectives.map((o) => el('li', {}, inline(o))))) : null;
  const blocks = (mod.blocks || []).map((b) => renderBlock(b, { mode: 'lesson', level: 2, moduleId: mod.id }, env, scope));
  const root = el('article', { class: 'lesson' }, bar.node,
    el('header', { class: 'lesson-head' },
      el('h1', { tabindex: '-1', text: mod.title }),
      el('p', { class: 'lesson-meta', text: `${mod.minutes ?? item?.minutes ?? 0} minutes${item ? `, minutes ${item.start}–${item.end} of the workshop` : ''}` }),
      mod.summary ? el('p', { class: 'lead' }, inline(mod.summary)) : null, objectives),
    el('div', { class: 'lesson-blocks' }, blocks),
    el('footer', { class: 'lesson-foot' }, mod.blocks?.length ? completeButton(mod, env) : null, moduleNav(env.schedule, idx)));
  return { title: mod.title, root, destroy: () => scope.dispose() };
}
