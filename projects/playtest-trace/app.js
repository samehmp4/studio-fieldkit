"use strict";
const element = id => document.getElementById(id);
const pad = element("pad");
const timeline = element("timeline");
const keys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"]);
let events = [], start = 0, duration = 0, recording = false;
let position = [0.5, 0.5];

function move(x, y) {
  position = [x, y].map(value => Math.max(0, Math.min(1, value)));
  const marker = element("marker");
  marker.style.left = position[0] * 100 + "%";
  marker.style.top = position[1] * 100 + "%";
}

function append(event) {
  if (!events.length) timeline.replaceChildren();
  events.push(event);
  const row = document.createElement("div");
  row.className = "event";
  const time = document.createElement("time");
  time.textContent = (event.ms / 1000).toFixed(3) + " s";
  row.append(event.type === "press" ? event.code + " ↓" : event.type === "release" ? event.code + " ↑" : event.device + " · " + Math.round(event.x * 100) + "%, " + Math.round(event.y * 100) + "%", time);
  timeline.append(row);
  timeline.scrollTop = timeline.scrollHeight;
  element("count").textContent = events.length + (events.length === 1 ? " event" : " events");
}

function reset() {
  events = [];
  duration = 0;
  timeline.innerHTML = '<p class="empty">Recorded inputs appear here.</p>';
  element("count").textContent = "0 events";
  element("save").disabled = true;
  move(0.5, 0.5);
}

function stop() {
  if (!recording) return;
  recording = false;
  duration = Math.round(performance.now() - start);
  element("record").textContent = "Start recording";
  element("sample").disabled = false;
  element("save").disabled = !events.length;
  element("state").textContent = "Stopped";
}

function replaceSession() {
  return !events.length || window.confirm("Replace the current timeline? Export it first to keep a copy.");
}

// Prevent a mouse press on Stop from blurring the surface before click arrives.
element("record").addEventListener("mousedown", event => {
  if (recording) event.preventDefault();
});
element("record").onclick = () => {
  if (recording) { stop(); return; }
  if (!replaceSession()) return;
  reset();
  start = performance.now();
  recording = true;
  element("sample").disabled = true;
  element("state").textContent = "Recording";
  element("record").textContent = "Stop recording";
  pad.focus();
};
pad.addEventListener("blur", stop);
window.addEventListener("blur", stop);
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });

function keyInput(event) {
  if (!recording || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.code === "Escape") { stop(); return; }
  if (!keys.has(event.code)) return;
  event.preventDefault();
  if (event.repeat) return;
  const down = event.type === "keydown";
  append({ms: Math.round(performance.now() - start), type: down ? "press" : "release", code: event.code});
  if (down) {
    const [x, y] = position;
    move(x + .05 * ((event.code === "ArrowRight") - (event.code === "ArrowLeft")), y + .05 * ((event.code === "ArrowDown") - (event.code === "ArrowUp")));
  }
}
pad.addEventListener("keydown", keyInput);
pad.addEventListener("keyup", keyInput);
pad.addEventListener("pointerdown", event => {
  if (!recording) return;
  const rect = pad.getBoundingClientRect();
  move((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  const [x, y] = position.map(value => Number(value.toFixed(4)));
  append({ms: Math.round(performance.now() - start), type:"pointer", device:event.pointerType || "pointer", x, y});
});
element("sample").onclick = () => {
  if (!replaceSession()) return;
  reset();
  append({ms:120, type:"press", code:"ArrowRight"});
  append({ms:340, type:"release", code:"ArrowRight"});
  append({ms:560, type:"pointer", device:"touch", x:.72, y:.35});
  move(.72, .35);
  duration = 725;
  element("state").textContent = "Sample";
  element("save").disabled = false;
};
element("save").onclick = () => {
  const data = {version:1, durationMs:duration, events};
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:"application/json"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "playtest-trace.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
reset();
