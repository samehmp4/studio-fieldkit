import { keyLabels, readTrace, sample, stateAt } from './trace.mjs';

const byId = id => document.getElementById(id);
const field = byId('field');
const context = field.getContext('2d');
const play = byId('play');
const time = byId('time');
const seek = byId('seek');
const speed = byId('speed');
const count = byId('count');
const eventList = byId('events');
const held = byId('held');
const position = byId('position');
const keyItems = new Map();
const clock = ms => (ms / 1000).toFixed(2) + ' s';
let trace = sample;
let now = 0;
let frame = null;
let started;
let offset;
let previousItem;

for (const [code, label] of Object.entries(keyLabels)) {
  const item = document.createElement('li');
  item.textContent = label;
  keyItems.set(code, item);
  held.append(item);
}

function draw(pointer) {
  const {width, height} = field;
  context.clearRect(0, 0, width, height);
  context.strokeStyle = '#29404d';
  context.beginPath();
  for (let column = 1; column < 15; column++) {
    const x = column / 15 * width;
    context.moveTo(x, 0);
    context.lineTo(x, height);
  }
  for (let row = 1; row < 9; row++) {
    const y = row / 9 * height;
    context.moveTo(0, y);
    context.lineTo(width, y);
  }
  context.stroke();
  if (!pointer) return;
  const x = 16 + pointer.x * (width - 32);
  const y = 16 + pointer.y * (height - 32);
  context.beginPath();
  context.arc(x, y, 11, 0, Math.PI * 2);
  context.fillStyle = '#a5e7c4';
  context.fill();
}

function update() {
  const state = stateAt(trace.events, now);
  draw(state.pointer);
  for (const [code, label] of Object.entries(keyLabels)) {
    const active = state.held.has(code);
    const item = keyItems.get(code);
    item.toggleAttribute('data-active', active);
    item.setAttribute('aria-label', label + (active ? ', held' : ', released'));
  }
  const pointer = state.pointer;
  position.textContent = pointer
    ? pointer.device + ' · X ' + Math.round(pointer.x * 100) + '% · Y ' + Math.round(pointer.y * 100) + '%'
    : 'No pointer contact yet.';
  seek.value = Math.round(now);
  time.value = clock(now) + ' / ' + clock(trace.durationMs);
  seek.setAttribute('aria-valuetext', time.value);
  count.textContent = state.received + ' of ' + trace.events.length + ' events reached';
  const item = eventList.children[state.received - 1]?.firstElementChild;
  if (item !== previousItem) {
    previousItem?.removeAttribute('aria-current');
    item?.setAttribute('aria-current', 'true');
    previousItem = item;
  }
}

function pause() {
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;
  play.textContent = 'Play';
}

function tick(when) {
  now = Math.min(trace.durationMs, offset + (when - started) * Number(speed.value));
  update();
  if (now >= trace.durationMs) pause();
  else frame = requestAnimationFrame(tick);
}

function load(next) {
  pause();
  trace = next;
  now = 0;
  previousItem = undefined;
  play.disabled = trace.durationMs === 0;
  seek.disabled = trace.durationMs === 0;
  seek.max = trace.durationMs;
  eventList.replaceChildren(...trace.events.map(event => {
    const row = document.createElement('li');
    const jump = document.createElement('button');
    jump.type = 'button';
    const name = document.createElement('span');
    name.textContent = event.type === 'pointer' ? event.device + ' contact' : keyLabels[event.code] + ' ' + event.type;
    const moment = document.createElement('time');
    moment.textContent = clock(event.ms);
    jump.append(name, moment);
    jump.addEventListener('click', () => { pause(); now = event.ms; update(); });
    row.append(jump);
    return row;
  }));
  update();
}

play.addEventListener('click', () => {
  if (frame !== null) { pause(); return; }
  if (now >= trace.durationMs) now = 0;
  offset = now;
  started = performance.now();
  play.textContent = 'Pause';
  frame = requestAnimationFrame(tick);
});
byId('restart').addEventListener('click', () => { pause(); now = 0; update(); });
seek.addEventListener('input', () => { pause(); now = Number(seek.value); update(); });
speed.addEventListener('change', () => { offset = now; started = performance.now(); });
let selectedFile = 0;
byId('file').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  const selection = ++selectedFile;
  const message = byId('message');
  try {
    if (file.size > 1024 * 1024) throw new Error('Choose a trace smaller than 1 MB.');
    const next = readTrace(JSON.parse(await file.text()));
    if (selection !== selectedFile) return;
    load(next);
    message.textContent = 'Loaded ' + file.name;
    message.classList.remove('error');
  } catch (error) {
    if (selection !== selectedFile) return;
    message.textContent = error instanceof SyntaxError ? 'Choose a valid Playtest Trace JSON file.' : error.message;
    message.classList.add('error');
  }
});
load(sample);
