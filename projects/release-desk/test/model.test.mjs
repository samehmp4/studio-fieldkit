import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compare, createCheck, createReview, evidenceFromFile, handoff, importReviews,
  packet, readPacket, seedWorkspace, summarize,
} from '../model.mjs';

test('release gate blocks on required failures or blocked results and ignores optional results', () => {
  const review = createReview({ project: 'Relay', build: '1' });
  assert.equal(summarize(review).gate, 'testing');

  const required = createCheck({ title: 'Spawns' });
  const optional = createCheck({ title: 'Ambient audio', required: false });
  optional.status = 'fail';
  review.checks.push(required, optional);
  assert.equal(summarize(review).gate, 'testing');
  for (const status of ['fail', 'blocked']) {
    required.status = status;
    assert.equal(summarize(review).gate, 'hold');
  }
  required.status = 'pass';
  assert.deepEqual(summarize(review), {
    gate: 'ready', counts: { pending: 0, pass: 1, fail: 1, blocked: 0 }, required: 1, passedRequired: 1,
  });
});

test('copying preserves check identities and expected results and clears this build’s evidence', () => {
  const source = seedWorkspace().reviews[1];
  source.checks[2].evidence.push({ id: 'attachment', data: 'fixture' });
  const next = createReview({ project: source.project, build: '19', source });
  assert.equal(next.baseline, source.id);
  assert.notEqual(next.id, source.id);
  for (const [index, check] of next.checks.entries()) {
    const prior = source.checks[index];
    assert.deepEqual(check, { ...prior, notes: '', status: 'pending', evidence: [] });
  }
  assert.equal(source.checks[2].status, 'fail');
});

test('baseline comparison recognizes matched checks even when their labels change', () => {
  const [baseline, review] = seedWorkspace().reviews;
  baseline.checks[0].status = 'fail';
  review.checks[2].title = 'Touch camera';
  review.checks.pop();
  review.checks.push(createCheck({ title: 'New check' }));
  const differences = compare(review, baseline);
  assert.deepEqual(differences.regressions.map(check => check.id), ['controls', 'multiplayer']);
  assert.equal(differences.recoveries[0].id, 'spawn');
  assert.equal(differences.added[0].title, 'New check');
  assert.equal(differences.removed[0].id, 'performance');
  assert.ok(!differences.regressions.some(check => check.id === 'respawn'));
});

test('reimporting a workspace remaps the incoming baseline and preserves existing reviews', () => {
  const saved = seedWorkspace();
  const imported = readPacket(packet(saved.reviews));
  const merged = importReviews(saved, imported);
  assert.deepEqual(merged.reviews.slice(0, 2), saved.reviews);
  assert.equal(merged.reviews.length, 4);
  assert.equal(new Set(merged.reviews.map(review => review.id)).size, 4);
  assert.equal(merged.reviews[3].baseline, merged.reviews[2].id);
  assert.equal(merged.selectedId, merged.reviews[3].id);
  const partial = importReviews(saved, [imported[1]]);
  assert.equal(partial.reviews[2].baseline, saved.reviews[0].id);
});

test('packets reject malformed JSON, duplicate checks, and unsupported attachment formats', () => {
  assert.throws(() => readPacket('{'), /valid Release Desk/);
  const [original] = seedWorkspace().reviews;
  const duplicate = structuredClone(original);
  duplicate.checks.push(duplicate.checks[0]);
  assert.throws(() => readPacket(packet([duplicate])), /duplicate identifiers/);
  original.checks[0].evidence.push({ id: 'photo', kind: 'image', name: 'logo.png', data: btoa('<svg/>') });
  assert.throws(() => readPacket(packet([original])), /PNG, JPEG, or WebP/);
});

test('Playtest Trace ingestion accepts allowlisted fields and rejects invalid events', async () => {
  const trace = {
    version: 1, durationMs: 500, outsideScope: 'ignored',
    events: [{ ms: 20, type: 'press', code: 'ArrowDown', outsideScope: 'ignored' },
      { ms: 25, type: 'pointer', device: 'touch', x: 0.6, y: 0.2 }],
  };
  const file = value => new File([JSON.stringify(value)], 'playtest-trace.json', { type: 'application/json' });
  const evidence = await evidenceFromFile(file(trace));
  assert.equal(evidence.eventCount, 2);
  assert.deepEqual(JSON.parse(evidence.data), {
    version: 1, durationMs: 500,
    events: [{ ms: 20, type: 'press', code: 'ArrowDown' }, { ms: 25, type: 'pointer', device: 'touch', x: 0.6, y: 0.2 }],
  });
  await assert.rejects(evidenceFromFile(file({ ...trace, events: trace.events.toReversed() })), /event time/);
  await assert.rejects(evidenceFromFile(file({
    ...trace, events: [{ ms: 1, type: 'press', code: 'KeyA' }],
  })), /unsupported event/);
});

test('handoff includes the release gate, reproduction lines, and evidence filenames', () => {
  const [baseline, review] = seedWorkspace().reviews;
  review.project = 'Relay <draft>';
  review.checks[2].evidence.push({ name: 'camera.png' });
  const report = handoff(review, baseline);
  assert.match(report, /^# Relay &lt;draft&gt; · Build 18/m);
  assert.match(report, /Needs attention \(2\/5 required checks passed\)/);
  assert.match(report, /Regressions 2 · Controls and camera, Two\\-player session/);
  assert.match(report, /> 1\. Join on a touch device\.\n> 2\. Open settings and close it\./);
  assert.match(report, /Attachments in JSON packet\*\* camera.png/);
  assert.ok(report.indexOf('### Fail') < report.indexOf('### Pass'));
});
