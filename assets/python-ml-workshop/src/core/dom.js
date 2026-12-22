// Shared DOM helpers (lead-owned). No HTML strings anywhere in this file.
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Create an element. attrs: class, text, data-*, aria-*, on<Event> handlers (functions), booleans. */
export function el(tag, attrs = {}, ...children) {
  const node = tag.startsWith('svg:') ? document.createElementNS(SVG_NS, tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'text') node.textContent = String(v);
    else if (k === 'class') node.setAttribute('class', String(v));
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

/** Render limited inline markup: `code` and **bold**, escaped first. Returns a DocumentFragment (no HTML strings). */
export function inline(text) {
  const frag = document.createDocumentFragment();
  const parts = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  for (const p of parts) {
    if (!p) continue;
    if (p.startsWith('`') && p.endsWith('`') && p.length > 2) frag.append(el('code', { text: p.slice(1, -1) }));
    else if (p.startsWith('**') && p.endsWith('**') && p.length > 4) frag.append(el('strong', { text: p.slice(2, -2) }));
    else frag.append(document.createTextNode(p));
  }
  return frag;
}

const BADGES = {
  trained: ['Trained here', 'Real fit on this page\u2019s training split'],
  toy: ['Toy', 'A small demonstration; no model is trained'],
  static: ['Static', 'Output precomputed by running Python'],
};
/** Honesty badge: kind = 'trained' | 'toy' | 'static'. */
export function badge(kind) {
  const [label, detail] = BADGES[kind] || BADGES.toy;
  return el('p', { class: `badge badge-${kind}`, role: 'note' }, el('strong', { text: label }), ' \u2013 ' + detail);
}

let liveRegion = null;
/** Announce to the polite live region (created on first use). */
export function announce(msg) {
  if (!liveRegion) {
    liveRegion = document.getElementById('live') || el('div', { id: 'live', class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
    if (!liveRegion.isConnected) document.body.append(liveRegion);
  }
  liveRegion.textContent = '';
  setTimeout(() => { liveRegion.textContent = String(msg); }, 30);
}

/** Format a number with up to d decimals, trimming trailing zeros: fmt(2) -> '2', fmt(10) -> '10', fmt(2.5) -> '2.5'. */
export function fmt(x, d = 3) {
  if (x == null || Number.isNaN(x)) return '\u2014';
  const fixed = Number(x).toFixed(d);
  const trimmed = fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
  return trimmed === '-0' ? '0' : trimmed;
}
