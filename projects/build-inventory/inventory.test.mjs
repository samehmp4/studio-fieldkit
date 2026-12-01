import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, symlink, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compareInventories, inventory } from './inventory.mjs';

test('finds edits of the same size and additions/removals in a real staged build', async t => {
  const root = await mkdtemp(join(tmpdir(), 'inventory-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, '.git'));
  await writeFile(join(root, '.git', 'metadata'), 'ignored');
  await writeFile(join(root, 'a'), 'old');
  await writeFile(join(root, 'keep'), 'unchanged');
  await writeFile(join(root, 'remove'), 'old');
  await symlink('keep', join(root, 'alias'));
  const before = await inventory(root);
  assert.deepEqual(before.files.map(file => file.path), ['a', 'keep', 'remove']);
  await writeFile(join(root, 'a'), 'new');
  await writeFile(join(root, 'add'), 'new');
  await rm(join(root, 'remove'));
  const result = compareInventories(before, await inventory(root));
  assert.deepEqual(result.added.map(file => file.path), ['add']);
  assert.deepEqual(result.removed.map(file => file.path), ['remove']);
  assert.equal(result.changed[0].byteDelta, 0);
  assert.equal(result.changed[0].path, 'a');
  assert.equal(result.unchanged, 1);
});

test('rejects ambiguous manifests', () => {
  const file = {path: 'one', bytes: 0, sha256: 'a'.repeat(64)};
  assert.throws(() => compareInventories({version: 1, files: [file, file]}, {version: 1, files: []}), /duplicate/);
});
