import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ignored = new Set(['.git', '.DS_Store', 'node_modules']);
const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;

async function describe(path, relative) {
  const initial = await lstat(path, { bigint: true });
  if (!initial.isFile()) throw new Error('File changed during scan: ' + relative);
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  const actual = await lstat(path, { bigint: true });
  if (!actual.isFile() || initial.size !== actual.size || initial.mtimeNs !== actual.mtimeNs ||
      initial.ino !== actual.ino || initial.dev !== actual.dev) {
    throw new Error('File changed during scan: ' + relative);
  }
  const bytes = Number(actual.size);
  if (!Number.isSafeInteger(bytes)) throw new Error('File size exceeds the supported limit: ' + relative);
  return { path: relative, bytes, sha256: hash.digest('hex') };
}

export async function inventory(root) {
  if (!(await lstat(root)).isDirectory()) throw new Error('Scan a directory.');
  const files = [];
  async function walk(directory, prefix) {
    const items = await readdir(directory, { withFileTypes: true });
    for (const item of items) {
      if (ignored.has(item.name) || item.isSymbolicLink()) continue;
      const path = join(directory, item.name);
      const relative = prefix + item.name;
      if (item.isDirectory()) await walk(path, relative + '/');
      if (item.isFile()) files.push(await describe(path, relative));
    }
  }
  await walk(root, '');
  files.sort((left, right) => order(left.path, right.path));
  return { version: 1, files };
}

function entries(manifest) {
  if (manifest?.version !== 1 || !Array.isArray(manifest.files)) throw new Error('Expected a version 1 inventory.');
  const files = new Map();
  for (const file of manifest.files) {
    if (typeof file?.path !== 'string' || file.path.split('/').some(segment => !segment || segment === '.' || segment === '..') ||
        !Number.isSafeInteger(file.bytes) || file.bytes < 0 || typeof file.sha256 !== 'string' ||
        !/^[0-9a-f]{64}$/.test(file.sha256) || files.has(file.path)) {
      throw new Error('The inventory contains an invalid or duplicate file entry.');
    }
    files.set(file.path, file);
  }
  return files;
}

export function compareInventories(before, after) {
  const oldFiles = entries(before);
  const newFiles = entries(after);
  const result = { added: [], removed: [], changed: [], unchanged: 0 };
  for (const path of [...new Set([...oldFiles.keys(), ...newFiles.keys()])].sort(order)) {
    const previous = oldFiles.get(path);
    const current = newFiles.get(path);
    if (!previous) result.added.push(current);
    else if (!current) result.removed.push(previous);
    else if (previous.sha256 !== current.sha256 || previous.bytes !== current.bytes) {
      result.changed.push({ path, previous, current, byteDelta: current.bytes - previous.bytes });
    } else {
      result.unchanged++;
    }
  }
  return result;
}

async function main([mode, ...args]) {
  if (mode === 'demo' && args.length === 0) {
    const here = fileURLToPath(new URL('./example/', import.meta.url));
    const before = await inventory(join(here, 'before'));
    const after = await inventory(join(here, 'after'));
    return compareInventories(before, after);
  }
  if (mode === 'scan' && args.length === 1) return inventory(args[0]);
  if (mode === 'compare' && args.length === 2) {
    return compareInventories(...await Promise.all(args.map(async path => JSON.parse(await readFile(path, 'utf8')))));
  }
  throw new Error('Usage: node inventory.mjs demo | scan <directory> | compare <before.json> <after.json>');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    console.log(JSON.stringify(await main(process.argv.slice(2)), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
