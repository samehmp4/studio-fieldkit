const keys = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'Space'];
const devices = new Set(['mouse', 'touch', 'pen', 'pointer']);

export const keyLabels = Object.freeze(Object.fromEntries(keys.map((code, index) => [code, ['←', '↑', '↓', '→', 'Space'][index]])));

export function readTrace(trace) {
  if (trace?.version !== 1 || !Number.isSafeInteger(trace.durationMs) ||
      trace.durationMs < 0 || !Array.isArray(trace.events) || trace.events.length > 8000) {
    throw new Error('Choose a version 1 Playtest Trace JSON file with up to 8,000 events.');
  }
  let lastTime = 0;
  const events = trace.events.map((event, index) => {
    const position = index + 1;
    const { ms, type, code, device, x, y } = event ?? {};
    if (!Number.isSafeInteger(ms) || ms < lastTime || ms > trace.durationMs) {
      throw new Error('Event ' + position + ' has an invalid time.');
    }
    lastTime = ms;
    if ((type === 'press' || type === 'release') && keys.includes(code)) return {ms, type, code};
    if (type === 'pointer' && devices.has(device) &&
        [x, y].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) return {ms, type, device, x, y};
    throw new Error('Event ' + position + ' uses an unsupported input.');
  });
  return { durationMs: trace.durationMs, events };
}

export function stateAt(events, timeMs) {
  const held = new Set();
  let pointer = null;
  let received = 0;
  for (const event of events) {
    if (event.ms > timeMs) break;
    if (event.type === 'press') held.add(event.code);
    if (event.type === 'release') held.delete(event.code);
    if (event.type === 'pointer') pointer = event;
    received++;
  }
  return { held, pointer, received };
}

export const sample = readTrace({
  version: 1, durationMs: 5000, events: [
    {ms: 340, type: 'press', code: 'ArrowRight'},
    {ms: 960, type: 'release', code: 'ArrowRight'},
    {ms: 1280, type: 'pointer', device: 'touch', x: 0.28, y: 0.36},
    {ms: 1800, type: 'press', code: 'Space'},
    {ms: 2100, type: 'release', code: 'Space'},
    {ms: 2520, type: 'pointer', device: 'touch', x: 0.54, y: 0.48},
    {ms: 3250, type: 'press', code: 'ArrowUp'},
    {ms: 3880, type: 'release', code: 'ArrowUp'},
    {ms: 4330, type: 'pointer', device: 'touch', x: 0.82, y: 0.67},
  ],
});
