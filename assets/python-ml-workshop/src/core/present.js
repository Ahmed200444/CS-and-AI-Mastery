// Presentation mode: one block per slide, keyboard control, notes, ruler clock with optional timer.
import { el, inline } from './dom.js';
import { createScope, renderBlock } from './render.js';
import { renderRuler, clockText, totalMinutes } from './timeline-view.js';
import { replaceHash } from './router.js';

const CLOCK_TICK_MS = 1000;
const KEY_HELP = [
  ['Right arrow, Page Down, Space', 'Next slide'],
  ['Left arrow, Page Up, Shift+Space', 'Previous slide'],
  ['Home, End', 'First, last slide'],
  ['f', 'Toggle full screen'],
  ['n', 'Show or hide speaker notes'],
  ['t', 'Start or pause the timer'],
  ['?', 'Show or hide this help'],
  ['Esc', 'Close help, otherwise leave the presentation'],
];

/** Title slide is synthesised from the module; every block after it is one slide. */
export function buildSlides(mod) {
  return [{ kind: 'title' }, ...(mod.blocks || []).map((block) => ({ kind: 'block', block }))];
}

function createTimer() {
  let acc = 0;
  let since = null;
  return {
    get running() { return since !== null; },
    toggle() {
      if (since === null) since = performance.now();
      else { acc += performance.now() - since; since = null; }
    },
    reset() { acc = 0; since = null; },
    get touched() { return acc > 0 || since !== null; },
    minutes() { return (acc + (since === null ? 0 : performance.now() - since)) / 60000; },
  };
}

function titleSlide(mod, item) {
  const when = item ? `${mod.minutes ?? item.minutes} minutes, minutes ${item.start}–${item.end} of the workshop` : `${mod.minutes ?? 0} minutes`;
  const objectives = Array.isArray(mod.objectives) && mod.objectives.length
    ? el('ul', { class: 'bullets', 'aria-label': 'Objectives' }, mod.objectives.map((o) => el('li', {}, inline(o)))) : null;
  return el('div', { class: 'slide-inner slide-title' },
    el('h1', { class: 'block-title', tabindex: '-1', text: mod.title }),
    mod.summary ? el('p', { class: 'lead' }, inline(mod.summary)) : null, objectives,
    el('p', { class: 'muted', text: when }));
}

function makeButton(label, onclick, extra = {}) {
  return el('button', { type: 'button', class: 'btn btn-small', onclick, ...extra }, label);
}

const isFormField = (t) => Boolean(t && t.closest && t.closest('input, select, textarea, [contenteditable="true"]'));
const isActivatable = (t) => Boolean(t && t.closest && t.closest('button, a, summary'));

/** Presentation view. Returns {title, root, destroy} or null for an unknown module. */
export function renderPresent(route, env) {
  const mod = env.getModule(route.id);
  if (!mod) return null;
  const slides = buildSlides(mod);
  const idx = env.schedule.findIndex((s) => s.id === mod.id);
  const item = env.schedule[idx];
  const total = totalMinutes(env.schedule);
  const timer = createTimer();
  const scope = createScope();
  let slideScope = createScope();
  let index = Math.min(Math.max((route.n || 1) - 1, 0), slides.length - 1);

  const ruler = renderRuler(env.schedule, { compact: true, currentId: mod.id, label: `Workshop clock. ${mod.title}, minutes ${item?.start ?? 0} to ${item?.end ?? 0} of ${total}.` });
  const counter = el('span', { class: 'slide-counter' });
  const clock = el('p', { class: 'clock', role: 'timer' });
  const stage = el('div', { class: 'stage', tabindex: '-1', 'aria-label': `${mod.title} slides` });
  const notes = el('aside', { class: 'notes', 'aria-label': 'Speaker notes', hidden: true });
  const help = el('section', { class: 'present-help', 'aria-label': 'Keyboard shortcuts', hidden: true },
    el('h2', { text: 'Keyboard shortcuts' }),
    el('dl', {}, KEY_HELP.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])),
    makeButton('Close help', () => toggle(help, helpBtn)));
  const prev = makeButton('Previous', () => go(index - 1), { 'aria-label': 'Previous slide' });
  const next = makeButton('Next', () => go(index + 1), { 'aria-label': 'Next slide' });
  const timerBtn = makeButton('Start timer', () => { timer.toggle(); paintClock(); }, { 'aria-pressed': 'false' });
  const notesBtn = makeButton('Notes', () => toggle(notes, notesBtn), { 'aria-pressed': 'false', 'aria-keyshortcuts': 'n' });
  const helpBtn = makeButton('Help', () => toggle(help, helpBtn), { 'aria-pressed': 'false', 'aria-keyshortcuts': '?' });
  const fsBtn = makeButton('Full screen', () => toggleFullscreen(), { 'aria-pressed': 'false', 'aria-keyshortcuts': 'f' });

  function toggle(panel, button) {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-pressed', String(!panel.hidden));
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (root.requestFullscreen) await root.requestFullscreen();
      else env.announce('Full screen is not supported here. The slide already fills the window.');
    } catch {
      env.announce('Full screen was blocked. The slide already fills the window.');
    }
  }

  function plannedMinute() {
    const span = item ? item.minutes : 0;
    return (item?.start ?? 0) + (slides.length > 1 ? (index / (slides.length - 1)) * span : 0);
  }

  function paintClock() {
    const planned = plannedMinute();
    ruler.setMarker('planned', planned);
    const parts = [`Plan ${clockText(planned)}`];
    if (timer.touched) {
      const actual = (item?.start ?? 0) + timer.minutes();
      ruler.setMarker('elapsed', Math.min(actual, total));
      const delta = actual - planned;
      parts.push(`Timer ${clockText(timer.minutes())}`, Math.abs(delta) < 0.5 ? 'on schedule' : `${clockText(Math.abs(delta))} ${delta > 0 ? 'behind' : 'ahead'}`);
    } else ruler.setMarker('elapsed', null);
    clock.textContent = parts.join(' · ');
    timerBtn.textContent = timer.running ? 'Pause timer' : timer.touched ? 'Resume timer' : 'Start timer';
    timerBtn.setAttribute('aria-pressed', String(timer.running));
  }

  function slideNode(slide) {
    if (slide.kind === 'title') return titleSlide(mod, item);
    return renderBlock(slide.block, { mode: 'slide', level: 1, moduleId: mod.id, fallbackTitle: mod.title }, env, slideScope);
  }

  function paintNotes() {
    const text = slides[index].kind === 'block' ? slides[index].block.notes : '';
    notes.replaceChildren(el('h2', { text: 'Speaker notes' }), text ? el('div', { class: 'prose' }, String(text).split(/\n{2,}/).map((p) => el('p', {}, inline(p)))) : el('p', { class: 'muted', text: 'No speaker notes for this slide.' }));
  }

  function show(announceChange) {
    const lostFocus = stage.contains(document.activeElement);
    slideScope.dispose();
    slideScope = createScope();
    stage.replaceChildren(el('div', { class: 'slide-inner' }, slideNode(slides[index])));
    stage.scrollTop = 0;
    counter.textContent = `Slide ${index + 1} of ${slides.length}`;
    prev.disabled = index === 0;
    next.textContent = index === slides.length - 1 ? 'Finish' : 'Next';
    paintNotes();
    paintClock();
    env.store.setLast(`#/present/${mod.id}`);
    replaceHash(`#/present/${mod.id}/${index + 1}`);
    const h1 = stage.querySelector('h1');
    if (lostFocus && h1) h1.focus({ preventScroll: true });
    else if (announceChange) env.announce(`${counter.textContent}${h1 ? `: ${h1.textContent}` : ''}`);
  }

  function go(target) {
    if (target >= slides.length) { window.location.hash = `#/lesson/${mod.id}`; return; }
    const clamped = Math.max(0, target);
    if (clamped === index) return;
    index = clamped;
    show(true);
  }

  const keyActions = {
    ArrowRight: () => go(index + 1), PageDown: () => go(index + 1), ArrowLeft: () => go(index - 1), PageUp: () => go(index - 1),
    Home: () => go(0), End: () => go(slides.length - 1),
    f: toggleFullscreen, n: () => toggle(notes, notesBtn), t: () => { timer.toggle(); paintClock(); }, '?': () => toggle(help, helpBtn),
  };

  function onKey(ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.defaultPrevented) return;
    if (isFormField(ev.target)) return; // Esc closes an open list, arrows move a slider
    if (ev.key === 'Escape') {
      if (!help.hidden) { toggle(help, helpBtn); ev.preventDefault(); } else if (!document.fullscreenElement) window.location.hash = `#/lesson/${mod.id}`;
      return;
    }
    if (ev.key === ' ' && !isActivatable(ev.target)) { ev.preventDefault(); go(index + (ev.shiftKey ? -1 : 1)); return; }
    const action = keyActions[ev.key];
    if (action) { ev.preventDefault(); action(); }
  }

  const headerRow = el('div', { class: 'present-bar' },
    el('a', { class: 'btn btn-small', href: `#/lesson/${mod.id}` }, 'Exit', el('span', { class: 'sr-only', text: ' presentation' })),
    el('p', { class: 'present-title', text: mod.title }), clock, timerBtn, notesBtn, helpBtn, fsBtn);
  const root = el('div', { class: 'present', role: 'region', 'aria-roledescription': 'presentation', 'aria-label': `${mod.title} presentation` },
    el('header', { class: 'present-head' }, headerRow, ruler.node),
    el('div', { class: 'present-body' }, stage, notes, help),
    el('footer', { class: 'present-foot' }, prev, counter, next));

  const onFs = () => fsBtn.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
  document.addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', onFs);
  const tick = setInterval(() => { if (timer.running) paintClock(); }, CLOCK_TICK_MS);
  scope.add(() => { document.removeEventListener('keydown', onKey); document.removeEventListener('fullscreenchange', onFs); clearInterval(tick); });
  scope.add(() => slideScope.dispose());
  scope.add(() => { if (document.fullscreenElement === root) document.exitFullscreen().catch(() => {}); });
  show(false);
  return { title: `Presenting: ${mod.title}`, root, destroy: () => scope.dispose() };
}
