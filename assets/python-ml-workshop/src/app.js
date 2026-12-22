// Workshop app bootstrap: load content defensively, build the shared env, route to views.
import { el, announce, badge } from './core/dom.js';
import * as store from './core/store.js';
import { initTheme } from './core/theme.js';
import { start } from './core/router.js';
import { diagrams } from './diagrams/index.js';
import { buildSchedule, renderHome } from './core/timeline-view.js';
import { renderLesson, renderBlock, createScope, lessonHref } from './core/render.js';
import coverage from './content/coverage.js';
import { renderPresent } from './core/present.js';

const DATA_URL = new URL('../data/cafe_days.csv', import.meta.url);
const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

async function optionalImport(load, fallback) {
  try { return await load(); } catch { return fallback; }
}

async function loadContent() {
  const mod = await optionalImport(() => import('./content/index.js'), null);
  const modules = Array.isArray(mod?.modules) ? mod.modules : Object.values(mod?.modules || {});
  const clean = modules.filter((m) => m && typeof m.id === 'string').map((m) => ({ ...m, blocks: Array.isArray(m.blocks) ? m.blocks : [] }));
  return { modules: clean, timeline: mod?.timeline || [], error: mod ? '' : 'The lesson content could not be loaded.' };
}

function createDataLoader() {
  let cached = null;
  return () => {
    if (!cached) {
      cached = (async () => {
        const res = await fetch(DATA_URL);
        if (!res.ok) throw new Error(`data request failed: ${res.status}`);
        const { parseCsv } = await import('./ml/csv.js');
        const text = await res.text();
        return { text, table: parseCsv(text) };
      })();
      cached.catch(() => { cached = null; });
    }
    return cached;
  };
}

async function createEnv() {
  const content = await loadContent();
  const registry = await optionalImport(() => import('./labs/registry.js'), { labs: {} });
  const schedule = buildSchedule(content.modules, content.timeline);
  const byId = new Map(content.modules.map((m) => [m.id, m]));
  const loadRaw = createDataLoader();
  const loadData = async () => (await loadRaw()).table;
  const loadCsv = async () => (await loadRaw()).text;
  const getModule = (id) => {
    if (byId.has(id)) return byId.get(id);
    const item = schedule.find((s) => s.id === id);
    return item ? { id, title: item.title, minutes: item.minutes, summary: item.activity || item.summary, objectives: [], blocks: [] } : null;
  };
  const getCtx = async (labId) => ({
    data: await loadData(), announce, reducedMotion: reducedQuery.matches, markDone: () => store.markLab(labId),
  });
  return { modules: content.modules, schedule, labs: registry.labs || {}, diagrams, store, announce, getModule, getCtx, loadData, loadCsv, contentError: content.error };
}

function infoView(title, ...children) {
  return { title, root: el('div', { class: 'page' }, el('h1', { tabindex: '-1', text: title }), ...children), destroy() {} };
}

function notFoundView() {
  return infoView('Page not found',
    el('p', { class: 'lead', text: 'That address does not match a page in this workshop.' }),
    el('p', {}, el('a', { class: 'btn btn-primary', href: '#/', text: 'Back to the timeline' })));
}

function projectView(env) {
  const scope = createScope();
  const mod = env.getModule('compare-practice');
  const parts = [el('p', { class: 'lead', text: 'The practice classifier: predict whether a cafe day is busy using only what is known by the morning.' })];
  if (!mod || mod.blocks.length === 0) parts.push(el('p', { class: 'notice', text: 'The project content is not loaded yet.' }));
  else {
    const wanted = mod.blocks.filter((b) => (b.type === 'lab' && b.labId === 'practice-lab') || b.type === 'exercise');
    wanted.forEach((b) => parts.push(renderBlock(b, { mode: 'lesson', level: 2, moduleId: mod.id }, env, scope)));
    parts.push(el('p', {}, el('a', { href: `#/lesson/${mod.id}` }, `Open the full "${mod.title}" lesson`)));
  }
  const view = infoView('Mini-project: practice classifier', ...parts);
  return { ...view, destroy: () => scope.dispose() };
}

const KEYS = [
  ['Slides: next, previous', 'Right and left arrow, Page Down and Page Up, Space'],
  ['Slides: first, last', 'Home, End'],
  ['Slides: full screen, notes, timer, help', 'f, n, t, ?'],
  ['Leave a presentation', 'Esc'],
];

function dataCard(env) {
  const body = el('p', { class: 'muted', text: 'Reading the dataset…' });
  env.loadData().then((d) => {
    body.textContent = `The cafe dataset is invented. It has ${d.rows.length} days and ${d.columns.length} columns (${d.columns.join(', ')}). Missing values are shown as empty cells and handled in the lessons.`;
  }).catch(() => { body.textContent = 'The dataset could not be read right now. The lessons that need it will say so.'; });
  return body;
}

function coverageTable(env) {
  const row = (c) => el('tr', {}, el('th', { scope: 'row', text: c.concept }),
    el('td', {}, el('a', { href: `#/lesson/${c.module}` }, env.getModule(c.module)?.title || c.module)),
    el('td', {}, c.lessons.length ? el('ul', { class: 'plain-list' }, c.lessons.map((l) => el('li', {}, el('a', { href: lessonHref(l.course, l.lesson) }, l.label)))) : '\u2014'));
  return el('div', { class: 'table-scroll', tabindex: '0', role: 'region', 'aria-label': 'Where each idea is taught' },
    el('table', {}, el('thead', {}, el('tr', {}, ['Idea', 'Practise it here', 'Full lessons'].map((t) => el('th', { scope: 'col', text: t })))), el('tbody', {}, coverage.map(row))));
}

function aboutView(env) {
  const reset = el('button', { type: 'button', class: 'btn', onclick: () => {
    if (window.confirm('Clear all saved progress on this device?')) { store.reset(); announce('Progress cleared.'); }
  } }, 'Reset progress');
  const storage = store.isPersistent() ? 'Progress is saved in this browser only, under the key "csai_pyml_workshop_v1". It is separate from your course progress.' : 'Your browser blocks storage, so progress is kept only until you close this tab.';
  return infoView('About this workshop',
    el('h2', { text: 'How to read the labels' }),
    el('div', { class: 'badges' }, badge('trained'), badge('toy'), badge('static')),
    el('h2', { text: 'Where each idea is taught' }), coverageTable(env),
    el('h2', { text: 'The data' }), dataCard(env),
    el('h2', { text: 'Privacy' }),
    el('p', { text: `${storage} Your answers and code stay in this browser. The first time you run Python, the site downloads its Python libraries.` }), reset,
    el('h2', { text: 'Keyboard' }),
    el('dl', { class: 'keys' }, KEYS.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])));
}

const VIEWS = {
  home: (_r, env) => renderHome(env),
  lesson: (r, env) => renderLesson(r, env),
  present: (r, env) => renderPresent(r, env),
  project: (_r, env) => projectView(env),
  about: (_r, env) => aboutView(env),
};

function markNav(route) {
  document.querySelectorAll('.pmw .site-nav a').forEach((a) => {
    const active = a.dataset.nav === route.name;
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function mountView(main, route, env, current) {
  current?.destroy();
  let view = null;
  try { view = (VIEWS[route.name] || (() => null))(route, env); } catch { view = null; }
  const result = view || notFoundView();
  document.querySelector('.pmw').classList.toggle('is-presenting', route.name === 'present' && Boolean(view));
  main.replaceChildren(result.root);
  document.title = `${result.title}: Python & ML Workshop, CS & AI Mastery`;
  markNav(route);
  if (route.name === 'lesson' && view) env.store.setLast(route.hash);
  if (route.name !== 'present') window.scrollTo(0, 0);
  const h1 = main.querySelector('h1');
  if (h1) h1.focus({ preventScroll: true }); else main.focus({ preventScroll: true });
  return result;
}

async function boot() {
  const main = document.getElementById('pmw-main');
  store.init();
  initTheme(document.querySelector('.pmw [data-theme-toggle]'));
  // The router owns the hash, so the skip link moves focus itself instead of changing the address.
  document.querySelector('.pmw [data-skip]')?.addEventListener('click', (ev) => { ev.preventDefault(); main.focus(); });
  try {
    const env = await createEnv();
    let current = null;
    start((route) => { current = mountView(main, route, env, current); });
  } catch {
    main.replaceChildren(el('p', { class: 'notice', text: 'Something went wrong while starting. Please reload the page.' }));
  }
}

boot();
