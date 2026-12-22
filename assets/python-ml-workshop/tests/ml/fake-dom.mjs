// Minimal fake DOM, just enough to mount the labs in Node and poke their controls.
// tests/helpers/fakes.mjs only fakes storage, so the DOM fake lives here.
class FNode {
  constructor() { this.childNodes = []; this.parentNode = null; this.listeners = {}; }
  get children() { return this.childNodes.filter((c) => c instanceof FElement); }
  append(...nodes) {
    for (const n of nodes) {
      const node = typeof n === 'string' ? new FText(n) : n;
      if (node instanceof FFragment) { this.append(...node.childNodes); continue; }
      node.parentNode = this;
      this.childNodes.push(node);
    }
  }
  focus() {}
  replaceChildren(...nodes) { this.childNodes = []; this.append(...nodes); }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatchEvent(evt) {
    const e = { target: this, preventDefault() {}, key: '', ...evt };
    (this.listeners[e.type] || []).forEach((fn) => fn(e));
  }
  get isConnected() { return true; }
}
class FText extends FNode {
  constructor(t) { super(); this.data = String(t); }
  get textContent() { return this.data; }
  set textContent(v) { this.data = String(v); }
}
class FFragment extends FNode {}
class FElement extends FNode {
  constructor(tag, ns) {
    super(); this.tagName = tag; this.ns = ns; this.attrs = {}; this._value = undefined; this._checked = undefined;
    this.viewBox = { baseVal: { width: 100, height: 100 } };
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  get id() { return this.attrs.id || ''; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; if (v !== '') this.append(new FText(v)); }
  get value() {
    if (this._value !== undefined) return this._value;
    if (this.tagName === 'select') {
      const opts = this.all('option');
      const sel = opts.find((o) => 'selected' in o.attrs) || opts[0];
      return sel ? sel.attrs.value ?? sel.textContent : '';
    }
    return this.attrs.value ?? '';
  }
  set value(v) { this._value = String(v); }
  get checked() { return this._checked !== undefined ? this._checked : 'checked' in this.attrs; }
  set checked(v) { this._checked = !!v; }
  all(tag) {
    const out = [];
    const walk = (n) => n.childNodes.forEach((c) => { if (c instanceof FElement) { if (!tag || c.tagName === tag) out.push(c); walk(c); } });
    walk(this);
    return out;
  }
  click() { this.dispatchEvent({ type: 'click' }); }
}

export function installFakeDom() {
  const body = new FElement('body');
  const doc = {
    body,
    createElement: (t) => new FElement(t),
    createElementNS: (ns, t) => new FElement(t, ns),
    createTextNode: (t) => new FText(t),
    createDocumentFragment: () => new FFragment(),
    getElementById: () => null,
  };
  Object.assign(globalThis, { document: doc, Node: FNode });
  return { body, host: () => new FElement('div') };
}

/** Collect every text in the tree (for assertions). */
export const textOf = (node) => node.textContent;

/** Poke every control: set plausible values and fire events. Throws if a handler throws. */
export function pokeAll(root) {
  for (const input of root.all('input')) {
    const type = input.attrs.type;
    if (type === 'checkbox') { input.checked = !input.checked; input.dispatchEvent({ type: 'change' }); input.checked = !input.checked; input.dispatchEvent({ type: 'change' }); }
    else if (type === 'range') {
      for (const v of [input.attrs.min, input.attrs.max]) { input.value = v; input.dispatchEvent({ type: 'input' }); }
    } else if (type === 'number') {
      for (const v of ['', input.attrs.min ?? '1', input.attrs.max ?? '5', '3']) { input.value = v; input.dispatchEvent({ type: 'input' }); input.dispatchEvent({ type: 'change' }); }
    } else { input.value = '2'; input.dispatchEvent({ type: 'input' }); }
  }
  for (const sel of root.all('select')) {
    for (const o of sel.all('option')) { sel.value = o.attrs.value ?? o.textContent; sel.dispatchEvent({ type: 'change' }); }
  }
  for (const b of root.all('button')) b.click();
}
