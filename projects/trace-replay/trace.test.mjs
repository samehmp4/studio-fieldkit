import assert from 'node:assert/strict';
import test from 'node:test';
import { readTrace, sample, stateAt } from './trace.mjs';

test('seeking reconstructs held keys and the last pointer contact', () => {
  const mid = stateAt(sample.events, 1900);
  assert.deepEqual([...mid.held], ['Space']);
  assert.equal(mid.received, 4);
  assert.equal(mid.pointer.x, 0.28);
  assert.equal(stateAt(sample.events, 5000).held.size, 0);
  assert.equal(stateAt(sample.events, 5000).pointer.x, 0.82);
});

test('simultaneous events retain order', () => {
  const trace = readTrace({version: 1, durationMs: 8, events: [
    {ms: 8, type: 'press', code: 'Space'}, {ms: 8, type: 'release', code: 'Space'},
  ]});
  assert.deepEqual([...stateAt(trace.events, 8).held], []);
});

test('rejects decreasing time and unexpected input types', () => {
  assert.throws(() => readTrace({version: 1, durationMs: 9, events: [
    {ms: 8, type: 'press', code: 'Space'}, {ms: 7, type: 'release', code: 'Space'},
  ]}), /invalid time/);
  assert.throws(() => readTrace({version: 1, durationMs: 9, events: [
    {ms: 1, type: 'press', code: 'KeyZ'},
  ]}), /unsupported input/);
});
