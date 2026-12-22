import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { installFakeDom, pokeAll } from './fake-dom.mjs';
import { cafe } from './helpers.mjs';

const dom = installFakeDom();
const registryPath = fileURLToPath(new URL('../../src/labs/registry.js', import.meta.url));
const { labs } = existsSync(registryPath) ? await import('../../src/labs/registry.js') : { labs: {} };

const makeCtx = (extra = {}) => ({ data: cafe, announce() {}, reducedMotion: false, markDone() {}, ...extra });
const ids = Object.keys(labs);

test('registry has the 14 contract labs', () => {
  assert.equal(ids.length, 14);
});

for (const id of ids) {
  test(`${id}: mounts, shows its honesty badge, survives every control, destroys cleanly`, async () => {
    const mod = await labs[id].load();
    const host = dom.host();
    let done = 0;
    const handle = mod.mount(host, makeCtx({ markDone: () => { done += 1; } }));
    assert.equal(typeof handle.destroy, 'function');
    const text = host.textContent;
    assert.match(text, /Trained here|Toy|Static/, `${id}: no badge text`);
    assert.doesNotMatch(text, /This lab hit a problem/, `${id}: error on first render`);
    pokeAll(host);
    assert.doesNotMatch(host.textContent, /This lab hit a problem/, `${id}: crashed after interaction`);
    assert.ok(done >= 1, `${id}: markDone never called after interaction`);
    handle.destroy();
    assert.equal(host.childNodes.length, 0);
  });

  test(`${id}: friendly error when data is missing`, async () => {
    const mod = await labs[id].load();
    const host = dom.host();
    const handle = mod.mount(host, { data: null, announce() {}, markDone() {} });
    assert.match(host.textContent, /did not load/);
    handle.destroy();
  });
}

test('lab files have no innerHTML, eval, console, absolute URL or local path', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = fileURLToPath(new URL('../../src/labs/', import.meta.url));
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const s = readFileSync(dir + f, 'utf8');
    assert.ok(!/innerHTML|\beval\(|new Function|console\.|localStorage/.test(s), `${f}: forbidden API`);
    assert.ok(!/https?:\/\/|[A-Z]:\\|\/Users\//.test(s), `${f}: URL or local path`);
    assert.ok(s.split('\n').length < 800, `${f}: too long`);
  }
});
