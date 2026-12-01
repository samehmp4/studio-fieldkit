import assert from 'node:assert/strict';
import test from 'node:test';
import { applyCaseAction, movePost, recordResults, totalImpressions } from '../workflows.mjs';

test('case actions retain a timeline through review and resolution', () => {
  const original = { state: 'Open', assigned: false, history: ['Sample report opened'] };
  assert.throws(() => applyCaseAction(original, 'resolve'), /claimed case/);
  const claimed = applyCaseAction(original, 'claim');
  assert.throws(() => applyCaseAction(claimed, 'claim'), /already claimed/);
  const requested = applyCaseAction(claimed, 'escalate');
  assert.throws(() => applyCaseAction(requested, 'resolve'), /pending review/);
  const reviewed = applyCaseAction(requested, 'review');
  const resolved = applyCaseAction(reviewed, 'resolve');

  assert.equal(resolved.state, 'Resolved');
  assert.deepEqual(resolved.history, [
    'Sample report opened', 'Case claimed', 'Second review requested', 'Second review recorded', 'Case resolved',
  ]);
  assert.throws(() => applyCaseAction(resolved, 'release'), /resolved/);
  assert.deepEqual(original.history, ['Sample report opened']);
});

test('releasing a claimed case returns it to the queue', () => {
  const entry = { state: 'Open', assigned: true, history: ['Case claimed'] };
  assert.deepEqual(applyCaseAction(entry, 'release'), {
    ...entry, assigned: false, history: ['Case claimed', 'Returned to the queue'],
  });
});

test('campaign posts follow the review sequence including requested changes', () => {
  const draft = { state: 'Draft' };
  assert.throws(() => movePost(draft, 'publish'), /current stage/);
  assert.throws(() => movePost(draft, 'toString'), /workflow action/);
  const changes = movePost(movePost(draft, 'submit'), 'return');
  assert.equal(changes.state, 'Changes requested');
  const approved = movePost(movePost(changes, 'submit'), 'approve');
  assert.equal(movePost(approved, 'publish').state, 'Published');
});

test('metric validation preserves zero and distinguishes an unmeasured result', () => {
  const post = { state: 'Published' };
  assert.throws(() => recordResults(post, {}), /at least one/);
  for (const invalid of ['-1', '2.5', '1e2', '12345678901']) {
    assert.throws(() => recordResults(post, { impressions: invalid }), /whole numbers/);
  }
  assert.throws(() => recordResults({ state: 'Draft' }, { impressions: '1' }), /published/);
  assert.deepEqual(recordResults(post, { impressions: '2400', clicks: '0' }).results, {
    impressions: 2400, clicks: 0, conversions: null,
  });
});

test('campaign totals count published impressions only', () => {
  const published = { state: 'Published' };
  assert.equal(totalImpressions([
    recordResults(published, { impressions: '1200' }),
    recordResults(published, { impressions: '0' }),
    { state: 'Draft', results: { impressions: 700 } },
    published,
  ]), 1200);
});
