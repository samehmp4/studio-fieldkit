import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const types = new Set(['object', 'array', 'string', 'boolean', 'number', 'integer', 'null']);

function object(node) {
  return node !== null && typeof node === 'object' && !Array.isArray(node);
}

function format(path) {
  return path.length ? '/' + path.map(key => key.replaceAll('~', '~0').replaceAll('/', '~1')).join('/') : '/';
}

function validate(node, path = []) {
  if (!object(node) || !types.has(node.type)) throw new Error('Invalid schema node at ' + format(path));
  const allowed = node.type === 'object' ? ['type', 'properties', 'required', 'allowExtra']
    : node.type === 'array' ? ['type', 'items'] : ['type'];
  if (Object.keys(node).some(key => !allowed.includes(key))) throw new Error('Unknown schema field at ' + format(path));
  if (node.type === 'array') validate(node.items, [...path, '*']);
  if (node.type === 'object') {
    const { properties, required = [], allowExtra = true } = node;
    if (!object(properties) || !Array.isArray(required) || typeof allowExtra !== 'boolean' ||
        required.some(key => typeof key !== 'string' || !Object.hasOwn(properties, key)) ||
        new Set(required).size !== required.length) {
      throw new Error('Invalid object schema at ' + format(path));
    }
    for (const [key, schema] of Object.entries(properties)) validate(schema, [...path, key]);
  }
}

// Checks whether every value accepted by the old schema is accepted by the new one.
export function reviewSchema(before, after) {
  validate(before);
  validate(after);
  const findings = [];
  const add = (path, reason) => findings.push({path: format(path), reason});

  function walk(oldNode, newNode, path) {
    if (oldNode.type !== newNode.type) {
      if (!(oldNode.type === 'integer' && newNode.type === 'number')) {
        add(path, 'Type changed from ' + oldNode.type + ' to ' + newNode.type);
      }
      return;
    }
    if (oldNode.type === 'array') walk(oldNode.items, newNode.items, [...path, '*']);
    if (oldNode.type !== 'object') return;

    const oldRequired = new Set(oldNode.required ?? []);
    const allowsUnknown = oldNode.allowExtra ?? true;
    for (const key of newNode.required ?? []) {
      if (!oldRequired.has(key)) add([...path, key], 'Property became required');
    }
    if (allowsUnknown && newNode.allowExtra === false) add(path, 'Unlisted properties are now rejected');
    for (const [key, oldChild] of Object.entries(oldNode.properties)) {
      if (Object.hasOwn(newNode.properties, key)) walk(oldChild, newNode.properties[key], [...path, key]);
      else if (newNode.allowExtra === false) add([...path, key], 'Previously accepted property is now rejected');
    }
    if (allowsUnknown) {
      for (const key of Object.keys(newNode.properties)) {
        if (!Object.hasOwn(oldNode.properties, key)) add([...path, key], 'Previously unrestricted property now has a type');
      }
    }
  }

  walk(before, after, []);
  return { compatible: findings.length === 0, findings };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const args = process.argv.slice(2);
    const demo = args.length === 1 && args[0] === 'demo';
    if (!demo && args.length !== 2) throw new Error('Usage: node check.mjs demo | <old-schema.json> <new-schema.json>');
    const files = demo ? ['before', 'after'].map(name => new URL('./example/' + name + '.json', import.meta.url)) : args;
    const result = reviewSchema(...await Promise.all(files.map(async file => JSON.parse(await readFile(file, 'utf8')))));
    console.log(JSON.stringify(result, null, 2));
    if (!demo && !result.compatible) process.exitCode = 2;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
