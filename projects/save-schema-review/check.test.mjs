import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewSchema } from './check.mjs';

const int = {type: 'integer'};
const number = {type: 'number'};
const str = {type: 'string'};
const record = (properties, required = [], allowExtra = false) => ({type: 'object', properties, required, allowExtra});

test('allows widening an integer and adding optional keys to a previously closed object', () => {
  assert.deepEqual(reviewSchema(record({a: int}), record({a: number, b: str})), {compatible: true, findings: []});
});

test('finds required properties, array child type changes, and removed fields', () => {
  const before = record({old: str, 'a/b': {type: 'array', items: int}, name: str});
  const after = record({'a/b': {type: 'array', items: str}, name: str}, ['name']);
  assert.deepEqual(reviewSchema(before, after).findings.map(item => item.path), ['/name', '/old', '/a~1b/*']);
});

test('a new typed field in a previously open object may reject saved data', () => {
  assert.equal(reviewSchema(record({}, [], true), record({level: str}, [], true)).compatible, false);
  assert.throws(() => reviewSchema(record({}), {type: 'string', enum: []}), /Unknown schema/);
});
