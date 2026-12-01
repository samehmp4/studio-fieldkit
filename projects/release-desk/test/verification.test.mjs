import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compare, createCheck, createReview, handoff, mergeRun, packet, readPacket, summarize } from '../model.mjs';
import { readRun } from '../verification.mjs';

function sampleRun(overrides = {}, checks = []) {
  return JSON.stringify({
    format: 'release-desk-run', version: 1, id: 'sample-run', capturedAt: 1000, project: 'Test arcade',
    build: 'Build 18', platform: 'Web', checks: [{
      id: 'unit', title: 'Gameplay tests', required: true, result: 'fail', exitCode: 1,
      reason: 'Command exited with code 1.', durationMs: 1200,
    }, ...checks], ...overrides,
  });
}

test('a failed run holds the gate while keeping manual results, notes, and evidence', () => {
  const review = createReview({ project: 'Test arcade', build: 'Build 18' });
  const manual = createCheck({title: 'Touch playtest'});
  manual.status = 'pass';
  manual.notes = 'Phone recorded the route.';
  review.checks.push(manual);
  const imported = mergeRun({reviews:[review], selectedId:review.id}, readRun(sampleRun()));
  const first = imported.workspace.reviews[0];
  const automated = first.checks.find(check => check.automated);

  const screenshot = {id: 'screen-1', name: 'arcade.png'};
  automated.notes = 'Tracked in #18.';
  automated.evidence.push(screenshot);

  const passed = readRun(sampleRun({id:'retry', capturedAt:2000, checks:[
    {id:'unit', title:'Gameplay tests', required:true, result:'pass', exitCode:0, reason:'Completed.', durationMs:45},
  ]}));
  const retried = mergeRun(imported.workspace, passed);
  assert.deepEqual(retried.workspace.reviews[0].checks[0], manual);
  const updated = retried.workspace.reviews[0].checks[1];
  assert.equal(updated.notes, 'Tracked in #18.');
  assert.deepEqual(updated.evidence, [screenshot]);
  assert.equal(updated.verification.runId, 'retry');
  assert.equal(summarize(first).gate, 'hold');
  assert.equal(summarize(retried.workspace.reviews[0]).gate, 'ready');
  assert.equal(mergeRun(retried.workspace, passed).changed, false);
  assert.throws(() => mergeRun(retried.workspace, readRun(sampleRun())), /newer run/);
});

test('automated check IDs and receipts survive a packet round trip and baseline comparison', () => {
  const base = mergeRun({reviews:[], selectedId:null}, readRun(sampleRun())).workspace;
  const previous = base.reviews[0];
  const next = createReview({ project: previous.project, build: 'Build 19', source: previous });
  assert.equal(next.checks[0].automated, true);
  assert.equal(next.checks[0].verification, undefined);
  assert.equal(next.checks[0].status, 'pending');
  const merged = mergeRun({ reviews: [previous,next], selectedId: next.id }, readRun(sampleRun({
    build:'Build 19', id:'new-build', checks:[
      {id:'unit', title:'Gameplay tests', required:true, result:'pass', durationMs:8, exitCode:0, reason:'Completed.'},
    ],
  }))).workspace;
  const [before, after] = readPacket(packet(merged.reviews));
  assert.equal(after.baseline, before.id);
  assert.equal(compare(after,before).recoveries.length, 1);
  assert.match(handoff(after, before), /Automated run.*new\\-build/);
  assert.match(handoff(after, before), /Runner outcome\*\* Pass · Completed/);
});

test('malformed run inputs and ambiguous matching reviews fail closed', () => {
  assert.throws(() => readRun(sampleRun({capturedAt:-1})), /invalid receipt/);
  assert.throws(() => readRun(sampleRun({checks:[{id:'unit', required: true, result:'pass', exitCode:1, durationMs:9}]})), /valid check title/);
  assert.throws(() => readRun(sampleRun({checks:[{id:'unit', title:'Unit tests', required:true, result:'pass', exitCode:1, durationMs:9, reason:'Passed'}]})), /exit code/);
  const reviews = [1,2].map(() => createReview({project:'Test arcade', build:'Build 18'}));
  assert.throws(() => mergeRun({reviews, selectedId:null}, readRun(sampleRun())), /Select the matching build review/);
});

test('the CLI writes pass, fail, and blocked outcomes, then returns 2 for a required failure', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'release-desk-test-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
  const config = join(dir, 'release-checks.json');
  const receipt = join(dir, 'report.json');
  const invoke = () => spawnSync(process.execPath,[cli,'run','--config',config,'--build','ci-18','--out',receipt],{encoding:'utf8'});
  const check = (id, code, required = true) => ({id, title:id, required, command:[process.execPath,'-e',code]});
  const verification = {
    project: 'Fixture arcade', checks: [
      check('pass','console.log("terminal only")'),
      check('failure','process.exit(4)'),
      {...check('timeout','setInterval(() => {}, 4000)',false), timeoutSeconds:1},
    ],
  };
  await writeFile(config, JSON.stringify(verification));
  const command = invoke();
  assert.equal(command.status, 2, command.stderr);
  assert.match(command.stderr, /terminal only/);
  const report = await readFile(receipt,'utf8');
  assert.doesNotMatch(report,/terminal only/);
  assert.deepEqual(readRun(report).checks.map(check => check.receipt.result), ['pass','fail','blocked']);
  verification.checks[1].required = false;
  verification.checks.pop();
  await writeFile(config, JSON.stringify(verification));
  assert.equal(invoke().status,0);
  assert.equal(readRun(await readFile(receipt,'utf8')).checks.length, 2);
});

test('the executable runs through an npm-style command symlink', {skip:process.platform === 'win32'}, async t => {
  const directory = await mkdtemp(join(tmpdir(), 'release-desk-entry-'));
  t.after(() => rm(directory, {recursive:true, force:true}));
  const executable = join(directory, 'release-desk');
  await symlink(fileURLToPath(new URL('../cli.mjs', import.meta.url)), executable);
  const help = spawnSync(process.execPath, [executable,'--help'], {encoding:'utf8'});
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /release-desk serve/);
});
