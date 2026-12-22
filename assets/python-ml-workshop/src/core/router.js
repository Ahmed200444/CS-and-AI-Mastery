// Hash router. Routes: #/ , #/lesson/<id> , #/present/<id>[/<n>] (n is 1-based) , #/project , #/about
const ID_RE = /^[a-z0-9][a-z0-9-]{0,60}$/;

/** Parse a location hash into {name, id?, n?, hash}. Unknown shapes become name 'notfound'. */
export function parseRoute(hash) {
  const clean = String(hash || '').replace(/^#\/?/, '').replace(/\/+$/, '');
  const parts = clean === '' ? [] : clean.split('/');
  const hashOut = `#/${parts.join('/')}`;
  const [head, id, n, ...extra] = parts;
  if (parts.length === 0) return { name: 'home', hash: '#/' };
  if (extra.length === 0 && (head === 'project' || head === 'about') && parts.length === 1) return { name: head, hash: hashOut };
  if (head === 'lesson' && parts.length === 2 && ID_RE.test(id)) return { name: 'lesson', id, hash: hashOut };
  if (head === 'present' && parts.length <= 3 && ID_RE.test(id || '')) {
    const num = n === undefined ? 1 : Number(n);
    if (Number.isInteger(num) && num >= 1) return { name: 'present', id, n: num, hash: hashOut };
  }
  return { name: 'notfound', hash: hashOut };
}

export const currentRoute = () => parseRoute(window.location.hash);

/** Start listening; handler(route) runs for the current hash and for every change. */
export function start(handler) {
  const run = () => handler(currentRoute());
  window.addEventListener('hashchange', run);
  run();
  return () => window.removeEventListener('hashchange', run);
}

export function navigate(hash) {
  if (window.location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else window.location.hash = hash;
}

/** Update the URL without triggering a route change (used for slide index). */
export function replaceHash(hash) {
  try {
    window.history.replaceState(null, '', hash);
  } catch {
    /* some sandboxes block history updates; the slide still works */
  }
}
