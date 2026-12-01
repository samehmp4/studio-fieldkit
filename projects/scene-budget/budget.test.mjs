import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewScene } from './budget.mjs';

test('accounts for repeated instances and locates zone hotspots by metric', () => {
  const report = reviewScene({
    objects: [
      { zone: 'Bay', count: 3, triangles: 10, lights: 1 },
      { zone: 'Atrium', triangles: 50, lights: 1 },
      { zone: 'Atrium', triangles: 12 },
    ],
    profiles: [{ name: 'Mobile', limits: { triangles: 76, lights: 4 } },
      { name: 'Desktop', limits: { triangles: 92 } }],
  });
  assert.deepEqual(report.totals, {instances: 5, triangles: 92, lights: 4, textureBytes: 0});
  assert.deepEqual(report.profiles[0].exceeded, [
    {metric: 'triangles', actual: 92, limit: 76, over: 16, hotspots: [
      {zone: 'Atrium', amount: 62}, {zone: 'Bay', amount: 30},
    ]},
  ]);
  assert.equal(report.profiles[1].withinBudget, true);
});

test('rejects integer overflow and unsupported metrics', () => {
  const profile = { name: 'Mobile', limits: { triangles: 20 } };
  assert.throws(() => reviewScene({
    objects: [{ zone: 'Bay', count: 2, triangles: Number.MAX_SAFE_INTEGER }], profiles: [profile],
  }), /zone total/);
  assert.throws(() => reviewScene({ objects: [], profiles: [{name: 'x', limits: {meshes: 10}}] }), /Unknown metrics/);
});
