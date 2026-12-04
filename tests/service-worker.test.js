import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
function worker() {
  const events = {};
  const deleted = [];
  const added = [];
  const self = { registration: { scope: 'https://example.test/hydroghost/' }, addEventListener: (name, handler) => { events[name] = handler; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  const cache = { addAll: async paths => added.push(...paths), match: async () => undefined };
  const caches = { keys: async () => ['health-water-v5', 'other-cache', 'hydroghost-old', 'hydroghost-shell-v2'], delete: async name => { deleted.push(name); return true; }, open: async () => cache };
  vm.runInNewContext(source, { self, caches, URL, Set, Promise, Response, fetch: async () => new Response('network') });
  return { events, deleted, added };
}
test('activation deletes only older HydroGhost caches', async () => {
  const run = worker();
  let done;
  run.events.activate({ waitUntil: promise => { done = promise; } });
  await done;
  assert.deepEqual(run.deleted, ['hydroghost-old']);
});
test('install caches only relative application-shell assets', async () => {
  const run = worker();
  let done;
  run.events.install({ waitUntil: promise => { done = promise; } });
  await done;
  assert.ok(run.added.includes('./index.html'));
  assert.ok(run.added.includes('./domain.js'));
  assert.ok(run.added.every(path => path.startsWith('./')));
});
test('fetch ignores sibling apps, other origins, unknown assets and writes', () => {
  const run = worker();
  for (const request of [
    { url: 'https://example.test/health-water-app/', method: 'GET', mode: 'navigate' },
    { url: 'https://other.test/hydroghost/', method: 'GET', mode: 'navigate' },
    { url: 'https://example.test/hydroghost/unknown.json', method: 'GET', mode: 'cors' },
    { url: 'https://example.test/hydroghost/index.html', method: 'POST', mode: 'navigate' }
  ]) {
    let handled = false;
    run.events.fetch({ request, respondWith() { handled = true; } });
    assert.equal(handled, false);
  }
});
