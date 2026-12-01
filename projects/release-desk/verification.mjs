const idPattern = /^[a-z0-9][a-z0-9_-]{0,48}$/;
const runIdPattern = /^[a-zA-Z0-9_-]{1,72}$/;
const results = new Set(['pass', 'fail', 'blocked']);
const maxTimestamp = 8640000000000000;
export const maxRunBytes = 512 * 1024;

function text(value, name, maximum, required = false) {
  if (typeof value !== 'string' || value.length > maximum || (required && !value.trim())) {
    throw new Error('Enter a valid ' + name + ' of up to ' + maximum + ' characters.');
  }
  return value.trim();
}

function whole(value, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(value) && value >= 0 && value <= max;
}

export function readReceipt(receipt) {
  if (!receipt || typeof receipt.runId !== 'string' || !runIdPattern.test(receipt.runId) ||
      !whole(receipt.capturedAt, maxTimestamp) || !whole(receipt.durationMs) || !results.has(receipt.result)) {
    throw new Error('This verification result has an invalid receipt.');
  }
  const {runId, capturedAt, durationMs, result, exitCode} = receipt;
  const validExitCode = result === 'blocked' ? exitCode === null
    : whole(exitCode) && (result === 'pass' ? exitCode === 0 : exitCode > 0);
  if (!validExitCode) throw new Error('The verification result and process exit code do not agree.');
  return {runId, capturedAt, durationMs, result, exitCode, reason: text(receipt.reason, 'verification reason', 200, true)};
}

export function readRun(textValue) {
  if (typeof textValue !== 'string' || new TextEncoder().encode(textValue).length > maxRunBytes) {
    throw new Error('Choose a verification run smaller than 512 KiB.');
  }
  let value;
  try {
    value = JSON.parse(textValue);
  } catch {
    throw new Error('Choose a valid Release Desk verification JSON file.');
  }
  if (value?.format !== 'release-desk-run' || value.version !== 1 ||
      !Array.isArray(value.checks) || !value.checks.length || value.checks.length > 100) {
    throw new Error('Choose a Release Desk verification run with 1 to 100 checks.');
  }
  const seen = new Set();
  const checks = value.checks.map(check => {
    if (typeof check?.id !== 'string' || !idPattern.test(check.id) || seen.has(check.id) ||
        typeof check.required !== 'boolean') {
      throw new Error('The run has an invalid or duplicate check ID.');
    }
    seen.add(check.id);
    return {
      id: check.id, title: text(check.title, 'check title', 100, true), required: check.required,
      receipt: readReceipt({...check, runId: value.id, capturedAt: value.capturedAt}),
    };
  });
  return {
    id: value.id, capturedAt: value.capturedAt, project: text(value.project, 'project name', 72, true),
    build: text(value.build, 'build name', 64, true), platform: text(value.platform ?? '', 'environment', 72),
    checks,
  };
}

