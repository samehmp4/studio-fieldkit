import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

function flatten(object, path = [], output = new Map()) {
  if (!object || Array.isArray(object) || typeof object !== 'object') {
    throw new Error('Expected an object at ' + (path.join('.') || 'the catalog root'));
  }
  for (const [key, value] of Object.entries(object)) {
    const next = [...path, key];
    if (!key.trim()) throw new Error('Catalog keys must be nonempty.');
    if (typeof value === 'string') output.set(JSON.stringify(next), { path: next, value });
    else flatten(value, next, output);
  }
  return output;
}

function placeholders(value) {
  return [...value.matchAll(/(?<!\{)\{([A-Za-z_][A-Za-z0-9_]*)\}(?!\})/g)].map(match => match[1]).sort();
}

function missingPlaceholders(expected, actual) {
  const counts = new Map();
  for (const item of actual) counts.set(item, (counts.get(item) ?? 0) + 1);
  return expected.filter(item => {
    const remaining = counts.get(item) ?? 0;
    if (remaining) counts.set(item, remaining - 1);
    return remaining === 0;
  });
}

export function reviewLocale(source, translation) {
  const base = flatten(source);
  const locale = flatten(translation);
  const issues = [];
  for (const [key, {path, value}] of base) {
    if (!locale.has(key)) {
      issues.push({path, issue: 'missing'});
      continue;
    }
    const translated = locale.get(key).value;
    if (value.trim() && !translated.trim()) {
      issues.push({path, issue: 'blank'});
      continue;
    }
    const needed = placeholders(value);
    const present = placeholders(translated);
    const missing = missingPlaceholders(needed, present);
    const extra = missingPlaceholders(present, needed);
    if (missing.length || extra.length) issues.push({path, issue: 'placeholders', missing, extra});
  }
  for (const [key, {path}] of locale) {
    if (!base.has(key)) issues.push({path, issue: 'extra'});
  }
  return { sourceStrings: base.size, translatedStrings: locale.size, issues };
}

async function parseFile(filename) {
  try {
    return JSON.parse(await readFile(filename, 'utf8'));
  } catch (error) {
    throw new Error(String(filename) + ': ' + error.message);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const args = process.argv.slice(2);
    const demo = args.length === 1 && args[0] === 'demo';
    if (!demo && args.length !== 2) throw new Error('Usage: node review.mjs demo | <source.json> <translation.json>');
    const files = demo ? ['en', 'fr'].map(locale => new URL('./example/' + locale + '.json', import.meta.url)) : args;
    const report = reviewLocale(...await Promise.all(files.map(parseFile)));
    console.log(JSON.stringify(report, null, 2));
    if (report.issues.length && !demo) process.exitCode = 2;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
