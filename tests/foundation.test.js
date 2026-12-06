import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));

test('package metadata declares a private ESM application with runnable scripts', async () => {
  const pkg = await readJson('../package.json');
  assert.equal(pkg.private, true);
  assert.equal(pkg.type, 'module');
  for (const script of ['dev', 'build', 'start', 'check', 'test']) {
    assert.equal(typeof pkg.scripts[script], 'string', `missing ${script} script`);
  }
});

test('tracked demo data starts with a valid empty event list', async () => {
  const events = await readJson('../data/events.json');
  assert.deepEqual(events, []);
});
