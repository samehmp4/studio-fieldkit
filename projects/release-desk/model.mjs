import { readReceipt } from './verification.mjs';

export const statusLabels = {
  pending: 'Not run',
  pass: 'Pass',
  fail: 'Fail',
  blocked: 'Blocked',
};

export const templates = {
  roblox: {
    label: 'Roblox playtest',
    platform: 'Roblox Studio',
    checks: [
      ['spawn', 'Join and spawn', 'Join from a clean client. Confirm the player spawns in the intended location.'],
      ['flow', 'First playable loop', 'Complete the first objective using the on-screen instructions.'],
      ['controls', 'Controls and camera', 'Try movement, camera, and interactions on the supported inputs.'],
      ['respawn', 'Reset and rejoin', 'Reset, then leave and rejoin. Confirm progress follows the expected rules.'],
      ['multiplayer', 'Two-player session', 'Join with two clients. Confirm both players see critical changes.'],
      ['performance', 'Performance check', 'Run the busiest scene on a representative lower-spec device.', false],
    ],
  },
  web: {
    label: 'Web release',
    platform: 'Web',
    checks: [
      ['launch', 'Launch the app', 'Open the build in a clean browser session. Confirm the entry point loads.'],
      ['primary', 'Primary workflow', 'Complete the main workflow and confirm the expected result.'],
      ['mobile', 'Phone layout', 'Use the main workflow at phone width with a touch input.'],
      ['keyboard', 'Keyboard navigation', 'Complete the workflow without a mouse. Check visible focus and dialogs.'],
      ['reload', 'Reload and recover', 'Reload mid-workflow. Confirm the expected recovery or saved state.'],
    ],
  },
  empty: { label: 'Empty checklist', platform: '', checks: [] },
};

export const maxReviews = 60;
export const maxChecks = 100;
export const maxAttachments = 4;
export const maxImageBytes = 2 * 1024 * 1024;
export const maxTraceBytes = 1024 * 1024;
const maxEvidenceCharacters = 24 * 1024 * 1024;
export const maxPacketBytes = 30 * 1024 * 1024;
const statuses = Object.keys(statusLabels);
const idPattern = /^[a-zA-Z0-9_-]{1,72}$/;
const keyboardCodes = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
const pointerDevices = new Set(['touch', 'mouse', 'pen', 'pointer']);

function field(value, name, max, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    throw new Error(`Enter a valid ${name} of up to ${max} characters.`);
  }
  return value.trim();
}

function identifier(value) {
  if (typeof value !== 'string' || !idPattern.test(value)) throw new Error('A record identifier is invalid.');
  return value;
}

function ensureUnique(items, name) {
  if (new Set(items.map(item => item.id)).size !== items.length) {
    throw new Error(`The ${name} has duplicate identifiers.`);
  }
}

function readList(value, max, message) {
  if (!Array.isArray(value) || value.length > max) throw new Error(message);
  return value;
}

function now() {
  return Date.now();
}

export function newId() {
  return crypto.randomUUID();
}

export function createCheck({ title, steps = '', required = true }, id = newId()) {
  return {
    id, title: field(title, 'check title', 100, true), steps: field(steps, 'expected result', 3000),
    notes: '', status: 'pending', required: Boolean(required), evidence: [],
  };
}

export function createReview({ project, build, platform = '', template = 'empty', source = null }) {
  if (!Object.hasOwn(templates, template)) throw new Error('Choose a checklist template.');
  const checks = source
    ? source.checks.map(check => ({
      ...createCheck(check, check.id), ...(check.automated ? {automated: true} : {}),
    }))
    : templates[template].checks.map(([id, title, steps, required]) => createCheck({ title, steps, required }, id));
  return {
    id: newId(), ...reviewDetails({ project, build, platform }), createdAt: now(),
    baseline: source?.id ?? null, checks,
  };
}

export function reviewDetails({ project, build, platform }) {
  return {
    project: field(project, 'project name', 72, true), build: field(build, 'build name', 64, true),
    platform: field(platform, 'environment', 72),
  };
}

export function checkDetails({ title, steps, notes, status, required }) {
  if (!statuses.includes(status)) throw new Error('Choose a result.');
  return {
    title: field(title, 'check title', 100, true), steps: field(steps, 'expected result', 3000),
    notes: field(notes, 'observation', 3000), status, required: Boolean(required),
  };
}

export function summarize(review) {
  const counts = { pending: 0, pass: 0, fail: 0, blocked: 0 };
  for (const check of review.checks) counts[check.status]++;
  const required = review.checks.filter(check => check.required);
  const gate = required.some(check => check.status === 'fail' || check.status === 'blocked') ? 'hold'
    : required.length && required.every(check => check.status === 'pass') ? 'ready'
    : 'testing';
  return { counts, gate, required: required.length, passedRequired: required.filter(check => check.status === 'pass').length };
}

export const gateLabels = { hold: 'Needs attention', ready: 'Ready for review', testing: 'In progress' };

export function compare(review, baseline) {
  if (!baseline) return { regressions: [], recoveries: [], added: [], removed: [] };
  const previous = new Map(baseline.checks.map(check => [check.id, check]));
  const current = new Map(review.checks.map(check => [check.id, check]));
  return {
    regressions: review.checks.filter(check => previous.get(check.id)?.status === 'pass' && ['fail', 'blocked'].includes(check.status)),
    recoveries: review.checks.filter(check => ['fail', 'blocked'].includes(previous.get(check.id)?.status) && check.status === 'pass'),
    added: review.checks.filter(check => !previous.has(check.id)),
    removed: baseline.checks.filter(check => !current.has(check.id)),
  };
}

export function seedWorkspace() {
  const project = 'Sample · Skyline Relay';
  const previous = createReview({ project, build: 'Build 17', platform: 'Roblox Studio', template: 'roblox' });
  previous.checks = previous.checks.map(check => ({ ...check, status: check.required ? 'pass' : 'pending' }));
  const review = createReview({ project, build: 'Build 18', platform: 'Roblox Studio', source: previous });
  Object.assign(review.checks[0], { status: 'pass', notes: 'Fresh profile spawned at the station on the first attempt.' });
  Object.assign(review.checks[1], { status: 'pass', notes: 'Completed the delivery tutorial from a clean profile.' });
  Object.assign(review.checks[2], { status: 'fail', notes: '1. Join on a touch device.\n2. Open settings and close it.\n3. Try to rotate the camera. The camera stays locked.' });
  Object.assign(review.checks[4], { status: 'blocked', notes: 'A second device is needed to finish the session.' });
  return { reviews: [previous, review], selectedId: review.id };
}

function imageType(binary) {
  if (binary.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (binary.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (binary.startsWith('RIFF') && binary.slice(8, 12) === 'WEBP') return 'image/webp';
  throw new Error('Choose a PNG, JPEG, or WebP screenshot.');
}

function parseTrace(content) {
  if (content.length > maxTraceBytes || new TextEncoder().encode(content).length > maxTraceBytes) {
    throw new Error('The trace file is larger than 1 MB.');
  }
  let trace;
  try {
    trace = JSON.parse(content);
  } catch {
    throw new Error('Choose a valid Playtest Trace JSON file.');
  }
  if (trace?.version !== 1 || !Number.isSafeInteger(trace.durationMs) || trace.durationMs < 0 ||
      !Array.isArray(trace.events) || trace.events.length > 8000) {
    throw new Error('Choose a version 1 Playtest Trace export.');
  }
  let previous = 0;
  const events = trace.events.map(event => {
    const { ms, type, code, device, x, y } = event ?? {};
    if (!Number.isSafeInteger(ms) || ms < previous || ms > trace.durationMs) {
      throw new Error('The trace contains an invalid event time.');
    }
    previous = ms;
    if (['press', 'release'].includes(type) && keyboardCodes.has(code)) return { ms, type, code };
    if (type === 'pointer' && pointerDevices.has(device) &&
        [x, y].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
      return { ms, type, device, x, y };
    }
    throw new Error('The trace contains an unsupported event.');
  });
  return { version: 1, durationMs: trace.durationMs, events };
}

export async function evidenceFromFile(file) {
  const name = field(file.name, 'evidence filename', 120, true);
  if (/\.json$/i.test(name)) {
    if (file.size > maxTraceBytes) throw new Error('The trace file is larger than 1 MB.');
    return readEvidence({ id: newId(), name, kind: 'trace', data: await file.text() });
  }
  if (file.size > maxImageBytes) throw new Error('The screenshot is larger than 2 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return { id: newId(), name, kind: 'image', mime: imageType(binary), data: btoa(binary) };
}

function readEvidence(evidence) {
  const id = identifier(evidence?.id);
  const name = field(evidence?.name, 'evidence filename', 120, true);
  const { kind, data } = evidence;
  if (typeof data !== 'string' || !data.length) throw new Error('Evidence data is missing.');
  if (kind === 'trace') {
    const trace = parseTrace(data);
    const text = JSON.stringify(trace);
    if (text.length > maxTraceBytes) throw new Error('The trace file is larger than 1 MB.');
    return { id, name, kind, data: text, eventCount: trace.events.length };
  }
  if (kind !== 'image' || data.length > Math.ceil(maxImageBytes / 3) * 4 ||
      data.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) throw new Error('Screenshot data is invalid.');
  const binary = atob(data);
  if (binary.length > maxImageBytes) throw new Error('The screenshot is larger than 2 MB.');
  return { id, name, kind, mime: imageType(binary), data };
}

function readReview(review) {
  const id = identifier(review?.id);
  const baseline = review.baseline === null ? null : identifier(review.baseline);
  if (baseline === id) throw new Error('A review cannot be its own baseline.');
  if (!Number.isSafeInteger(review.createdAt) || review.createdAt < 0 || review.createdAt > 8640000000000000) {
    throw new Error('A review timestamp is invalid.');
  }
  const checks = readList(review.checks, maxChecks, 'A review can contain up to 100 checks.').map(check => {
    if (!check || typeof check.required !== 'boolean') throw new Error('A check has an invalid release-gate setting.');
    const evidence = readList(check.evidence, maxAttachments, 'A check can contain up to four attachments.').map(readEvidence);
    ensureUnique(evidence, 'evidence list');
    const automated = check.automated === true || check.verification !== undefined;
    return {
      id: identifier(check.id), ...checkDetails(check), evidence,
      ...(automated ? {automated: true} : {}),
      ...(check.verification !== undefined ? {verification: readReceipt(check.verification)} : {}),
    };
  });
  ensureUnique(checks, 'checklist');
  return { id, ...reviewDetails(review), createdAt: review.createdAt, baseline, checks };
}

export function ensureCapacity(workspace) {
  if (workspace.reviews.length > maxReviews) {
    throw new Error('The workspace holds up to 60 reviews. Export and remove old reviews to free space.');
  }
  const total = workspace.reviews.reduce((size, review) => size +
    review.checks.reduce((subtotal, check) => subtotal +
      check.evidence.reduce((sum, evidence) => sum + evidence.data.length, 0), 0), 0);
  if (total > maxEvidenceCharacters) {
    throw new Error('The workspace is out of attachment space. Export old reviews before removing their evidence.');
  }
  if (new TextEncoder().encode(packet(workspace.reviews)).length > maxPacketBytes) {
    throw new Error('The workspace is over the 30 MB backup limit. Export and remove old reviews to free space.');
  }
}

export function readPacket(text) {
  if (text.length > maxPacketBytes) throw new Error('The packet is larger than 30 MB.');
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('Choose a valid Release Desk JSON packet.');
  }
  if (!value || value.format !== 'release-desk' || value.version !== 1) {
    throw new Error('Choose a version 1 Release Desk packet.');
  }
  const reviews = readList(value.reviews, maxReviews, 'The packet has an invalid review list.').map(readReview);
  if (!reviews.length) throw new Error('The packet contains no reviews.');
  ensureUnique(reviews, 'review list');
  ensureCapacity({ reviews });
  return reviews;
}

function sameName(a, b) {
  return a.toLocaleLowerCase('en-US') === b.toLocaleLowerCase('en-US');
}

export function mergeRun(workspace, run) {
  const candidates = workspace.reviews.filter(item => sameName(item.project, run.project) && item.build === run.build);
  const active = candidates.find(item => item.id === workspace.selectedId);
  if (!active && candidates.length > 1) throw new Error('Select the matching build review, then import this run again.');
  let review = active ?? candidates[0];
  const created = !review;
  if (created) review = createReview({project: run.project, build: run.build, platform: run.platform});
  const known = new Map(review.checks.map(check => [check.id, check]));
  const latest = Math.max(0, ...review.checks.map(check => check.verification?.capturedAt ?? 0));
  if (run.capturedAt < latest) throw new Error('A newer run is saved in this review.');
  let changed = false;
  for (const {id, title, required, receipt} of run.checks) {
    const key = 'verification-' + id;
    const check = known.get(key);
    if (check?.verification?.runId === run.id) continue;
    if (check && !check.verification && !check.automated) {
      throw new Error('A manual check conflicts with the automated check ' + title + '.');
    }
    known.set(key, {
      ...(check ?? createCheck({title, required}, key)), title, required,
      status: receipt.result, automated: true, verification: receipt,
    });
    changed = true;
  }
  if (known.size > maxChecks) throw new Error('This run would put more than 100 checks in the review.');
  const next = {...review, checks: [...known.values()]};
  return {
    changed, created,
    workspace: {
      reviews: created ? [...workspace.reviews, next] : workspace.reviews.map(item => item.id === next.id ? next : item),
      selectedId: next.id,
    },
  };
}

export function importReviews(workspace, imported) {
  const seen = new Set(workspace.reviews.map(review => review.id));
  const remapped = new Map(imported.map(review => [review.id, seen.has(review.id) ? newId() : review.id]));
  const reviews = imported.map(review => ({
    ...review, id: remapped.get(review.id), baseline: remapped.get(review.baseline) ?? review.baseline,
  }));
  const result = { reviews: [...workspace.reviews, ...reviews], selectedId: reviews.at(-1).id };
  ensureCapacity(result);
  return result;
}

export function packet(reviews) {
  return JSON.stringify({ format: 'release-desk', version: 1, reviews }, null, 2);
}

function markdown(value) {
  return value.replace(/[&<>]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char])
    .replace(/[\\`*_{}\[\]#|~>+-]/g, '\\$&')
    .replace(/\s*\n\s*/g, ' ');
}

export function handoff(review, baseline) {
  const { gate, counts, required, passedRequired } = summarize(review);
  const changes = compare(review, baseline);
  const lines = [
    `# ${markdown(review.project)} · ${markdown(review.build)}`, '',
    `**Release gate** ${gateLabels[gate]} (${passedRequired}/${required} required checks passed)`,
    `**Results** ${counts.pass} passed · ${counts.fail} failed · ${counts.blocked} blocked · ${counts.pending} not run`,
  ];
  if (review.platform) lines.push(`**Environment** ${markdown(review.platform)}`);
  if (baseline) {
    lines.push(`**Baseline** ${markdown(baseline.build)}`, '', '## Changes from baseline', '');
    for (const [label, checks] of [
      ['Regressions', changes.regressions], ['Recoveries', changes.recoveries],
      ['Added', changes.added], ['Removed', changes.removed],
    ]) {
      lines.push(`- ${label} ${checks.length}${checks.length ? ' · ' + checks.map(check => markdown(check.title)).join(', ') : ''}`);
    }
  }
  lines.push('', '## Checklist', '');
  for (const status of ['fail', 'blocked', 'pending', 'pass']) {
    for (const check of review.checks.filter(item => item.status === status)) {
      lines.push(`### ${statusLabels[status]} · ${markdown(check.title)}`, '');
      if (check.required) lines.push('Required for release review.', '');
      if (check.steps) lines.push(`**Expected** ${markdown(check.steps)}`, '');
      if (check.notes) {
        lines.push('**Observed**', '');
        for (const note of check.notes.split('\n')) lines.push(`> ${markdown(note)}`);
        lines.push('');
      }
      if (check.verification) {
        const receipt = check.verification;
        lines.push(
          `**Automated run** ${markdown(receipt.runId)} · ${new Date(receipt.capturedAt).toISOString()} · ${receipt.durationMs} ms`,
          `**Runner outcome** ${statusLabels[receipt.result]} · ${markdown(receipt.reason)}`, '',
        );
      }
      if (check.evidence.length) lines.push(`**Attachments in JSON packet** ${check.evidence.map(item => markdown(item.name)).join(', ')}`, '');
    }
  }
  return lines.join('\n') + '\n';
}
