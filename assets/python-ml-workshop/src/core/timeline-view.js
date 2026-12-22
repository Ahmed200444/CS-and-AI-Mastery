// The 120-minute ruler: schedule model, ruler widget (home timeline, lesson progress, presentation clock) and the home view.
import { el, inline } from './dom.js';

const TOTAL_FALLBACK = 120;
const LABEL_STEP = 15;

/** Normalise modules + timeline into [{id,title,minutes,start,end,isBreak,activity,summary}]. */
export function buildSchedule(modules, timeline) {
  const byId = new Map(modules.map((m) => [m.id, m]));
  const entries = Array.isArray(timeline) && timeline.length ? timeline : modules.map((m) => m.id);
  let cursor = 0;
  return entries.map((entry) => {
    const e = typeof entry === 'string' ? { id: entry } : entry || {};
    const mod = byId.get(e.id);
    const minutes = Number(e.minutes ?? mod?.minutes ?? 0) || 0;
    const given = e.start ?? e.startMinute ?? e.startMin;
    const start = Number.isFinite(given) ? given : cursor;
    cursor = start + minutes;
    return {
      id: String(e.id), title: e.title ?? mod?.title ?? String(e.id), minutes, start, end: start + minutes,
      isBreak: Boolean(e.break), activity: e.activity || '', summary: e.summary ?? mod?.summary ?? '',
    };
  });
}

export const totalMinutes = (schedule) => schedule.reduce((sum, s) => Math.max(sum, s.end), 0) || TOTAL_FALLBACK;

/** mm:ss clock text for a (fractional) minute value. */
export function clockText(minute) {
  const secs = Math.max(0, Math.round(minute * 60));
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

function segmentNode(item, total) {
  const fill = el('span', { class: 'ruler-fill' });
  const seg = el('li', { class: `ruler-seg${item.isBreak ? ' is-break' : ''}`, 'data-id': item.id, title: `${item.title}, ${item.minutes} min` },
    fill, el('span', { class: 'ruler-label', text: item.title }));
  seg.style.setProperty('flex-grow', String(item.minutes || 1));
  return seg;
}

function scaleNode(total) {
  const labels = [];
  for (let m = 0; m <= total; m += LABEL_STEP) {
    const tick = el('span', { class: 'ruler-num', text: String(m) });
    tick.style.setProperty('left', `${(m / total) * 100}%`);
    labels.push(tick);
  }
  return el('div', { class: 'ruler-scale', 'aria-hidden': 'true' }, labels);
}

function markerNode(kind) {
  const node = el('span', { class: `ruler-marker marker-${kind}`, hidden: true }, el('span', { class: 'marker-shape' }));
  return node;
}

/**
 * Ruler widget. opts: {currentId, fraction (0..1 fill of current module), label (accessible name), hidden, onSegment(id)}
 * Returns {node, update({currentId, fraction, doneIds}), setMarker(kind, minute|null)}.
 */
export function renderRuler(schedule, opts = {}) {
  const total = totalMinutes(schedule);
  const segs = schedule.map((item) => segmentNode(item, total));
  const track = el('ol', { class: 'ruler-track' }, segs);
  const markers = { planned: markerNode('planned'), elapsed: markerNode('elapsed') };
  const attrs = opts.hidden ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': opts.label || 'Workshop timeline, 120 minutes' };
  const node = el('div', { class: `ruler${opts.compact ? ' ruler-compact' : ''}`, ...attrs }, track, scaleNode(total), markers.planned, markers.elapsed);
  if (opts.onSegment) track.addEventListener('click', (ev) => {
    const li = ev.target.closest('.ruler-seg');
    if (li) opts.onSegment(li.dataset.id);
  });
  const update = ({ currentId, fraction = 0, doneIds = new Set() }) => {
    schedule.forEach((item, i) => {
      const seg = segs[i];
      seg.classList.toggle('is-current', item.id === currentId);
      seg.classList.toggle('is-done', doneIds.has(item.id));
      const pct = item.id === currentId ? fraction : doneIds.has(item.id) ? 1 : 0;
      seg.firstChild.style.setProperty('width', `${Math.round(pct * 100)}%`);
    });
  };
  const setMarker = (kind, minute) => {
    const m = markers[kind];
    m.hidden = minute == null;
    if (minute != null) m.style.setProperty('left', `${Math.min(100, Math.max(0, (minute / total) * 100))}%`);
  };
  update({ currentId: opts.currentId, fraction: opts.fraction || 0, doneIds: opts.doneIds || new Set() });
  return { node, update, setMarker };
}

/** Which module ids are complete (module-level done key "mod:<id>"). */
export const doneModuleIds = (schedule, store) => new Set(schedule.filter((s) => store.isDone(`mod:${s.id}`)).map((s) => s.id));

function scheduleItem(item, store) {
  const done = store.isDone(`mod:${item.id}`);
  const when = `Minute ${item.start}–${item.end}`;
  if (item.isBreak) {
    return el('li', { class: 'sched-item is-break' },
      el('p', { class: 'sched-when', text: when }),
      el('div', { class: 'sched-body' }, el('h3', { class: 'sched-title', text: `${item.title} (${item.minutes} min)` }),
        item.activity ? el('p', { class: 'sched-sum' }, inline(item.activity)) : null));
  }
  return el('li', { class: `sched-item${done ? ' is-done' : ''}` },
    el('p', { class: 'sched-when', text: when }),
    el('div', { class: 'sched-body' },
      el('h3', { class: 'sched-title' }, el('a', { href: `#/lesson/${item.id}` }, item.title), ` (${item.minutes} min)`),
      item.summary ? el('p', { class: 'sched-sum' }, inline(item.summary)) : null,
      el('p', { class: 'sched-meta' }, el('span', { class: 'status' }, done ? '✓ Completed' : 'Not completed'), ' · ',
        el('a', { href: `#/present/${item.id}` }, 'Present', el('span', { class: 'sr-only', text: ` ${item.title}` })))));
}

function continueTarget(env) {
  const last = env.store.getLast();
  const m = /^#\/(lesson|present)\/([a-z0-9-]+)/.exec(last || '');
  const item = m && env.schedule.find((s) => s.id === m[2]);
  if (item) return { href: `#/lesson/${item.id}`, label: `Continue: ${item.title}` };
  const first = env.schedule.find((s) => !s.isBreak);
  return first ? { href: `#/lesson/${first.id}`, label: `Start with ${first.title}` } : null;
}

/** Home view. Returns {title, root, destroy}. */
export function renderHome(env) {
  const { schedule, store } = env;
  const done = doneModuleIds(schedule, store);
  const real = schedule.filter((s) => !s.isBreak);
  const total = totalMinutes(schedule);
  const target = continueTarget(env);
  const ruler = renderRuler(schedule, { hidden: true, doneIds: done, onSegment: (id) => { window.location.hash = `#/lesson/${id}`; } });
  const root = el('div', { class: 'home' },
    el('h1', { tabindex: '-1', text: `${total} minutes of Python and machine learning` }),
    el('p', { class: 'lead', text: 'Work through the ruler from left to right, or jump to any module. Every lab runs in this page, with the numbers shown.' }),
    target ? el('p', { class: 'cta-row' }, el('a', { class: 'btn btn-primary', href: target.href, text: target.label }),
      el('span', { class: 'muted', text: `${done.size} of ${real.length} modules completed` })) : null,
    ruler.node,
    schedule.length ? el('ol', { class: 'schedule', 'aria-label': 'Workshop schedule' }, schedule.map((s) => scheduleItem(s, store)))
      : el('p', { class: 'notice', text: env.contentError || 'No lessons are loaded yet.' }));
  return { title: 'Timeline', root, destroy() {} };
}
