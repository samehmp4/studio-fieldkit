import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewLocale } from './review.mjs';

test('reordered placeholders and escaped braces work', () => {
  assert.deepEqual(reviewLocale({
    'menu.tip': '{name} took {item}; {{literal}}',
    menu: { tip: 'Welcome {name}' },
  }, {
    'menu.tip': '{item} appartient à {name}',
    menu: { tip: 'Bienvenue {name}' },
  }).issues, []);
});

test('detects duplicate placeholder loss, blank strings, missing and extra paths', () => {
  const report = reviewLocale({ title: 'Title', line: '{x} / {x}', retry: 'Retry' },
    { title: ' ', line: '{x} / {new}', removed: 'Legacy' });
  assert.deepEqual(report.issues, [
    {path: ['title'], issue: 'blank'},
    {path: ['line'], issue: 'placeholders', missing: ['x'], extra: ['new']},
    {path: ['retry'], issue: 'missing'}, {path: ['removed'], issue: 'extra'},
  ]);
});

test('rejects unsupported leaf types', () => {
  assert.throws(() => reviewLocale({ heading: ['one', 'two'] }, {}), /Expected an object at heading/);
});
