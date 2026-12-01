import {demo, validate, sample} from './track.mjs';
const $ = selector => document.querySelector(selector);
const fields = $('#fields'), pick = $('#pick'), slider = $('#time');
const frames = demo.map(f => ({...f}));
let selected = 0, time = 0, playing = false, request;
const duration = () => frames.at(-1).t;

function seek(value) {
  time = Math.max(0, Math.min(value, duration()));
  const {x,y,zoom} = sample(frames,time);
  const w = 120/zoom, h = 72/zoom;
  const box = $('#framing');
  for (const [key,v] of Object.entries({x:x-w/2,y:y-h/2,width:w,height:h})) box.setAttribute(key,v);
  slider.value = time;
  $('#clock').textContent = time.toFixed(2)+' s';
  $('#readout').textContent = 'Camera center ('+x.toFixed(1)+', '+y.toFixed(1)+') · Zoom '+zoom.toFixed(2)+'×';
}
function stop() {
  cancelAnimationFrame(request);
  playing = false;
  $('#play').textContent = 'Play';
}
function refresh() {
  stop();
  pick.replaceChildren(...frames.map((f,i) => new Option('Keyframe '+(i+1)+' · '+f.t+' s', i)));
  pick.value = selected;
  const frame = frames[selected];
  for (const [key,v] of Object.entries(frame)) fields.elements[key].value = v;
  fields.elements.t.readOnly = selected === 0;
  $('#remove').disabled = selected === 0 || frames.length === 2;
  $('#add').disabled = frames.length === 100 || duration() >= 600;
  slider.max = duration();
  $('#path').setAttribute('points',frames.map(f=>[f.x,f.y].join(',')).join(' '));
  $('#points').replaceChildren(...frames.map((f,i)=>{
    const circle = document.createElementNS('http://www.w3.org/2000/svg','circle');
    circle.setAttribute('cx',f.x); circle.setAttribute('cy',f.y);
    circle.setAttribute('r',i===selected ? 6 : 4); circle.setAttribute('fill','#ffdc87');
    return circle;
  }));
  seek(frame.t);
}
pick.onchange = () => { selected = Number(pick.value); $('#message').textContent = ''; refresh(); };
fields.onsubmit = event => {
  event.preventDefault();
  const candidate = {...frames[selected]};
  for(const key of ['t','x','y','zoom']) candidate[key] = fields.elements[key].valueAsNumber;
  candidate.ease = fields.elements.ease.value;
  const updated = frames.slice(); updated[selected] = candidate;
  try { validate(updated); } catch(error) { $('#message').textContent=error.message; return; }
  frames[selected] = candidate; refresh(); $('#message').textContent='Keyframe updated.';
};
$('#add').onclick = () => {
  frames.push({...frames.at(-1), t:Math.min(600,duration()+1)});
  selected=frames.length-1; refresh(); $('#message').textContent='New keyframe appended.';
};
$('#remove').onclick = () => { frames.splice(selected,1); selected--; refresh(); $('#message').textContent='Keyframe removed.'; };
slider.oninput = () => { stop(); seek(slider.valueAsNumber); };
$('#play').onclick = () => {
  if (playing) { stop(); return; }
  if (time>=duration()) seek(0);
  const origin = performance.now()-time*1000;
  playing=true; $('#play').textContent='Pause';
  function step(now){
    seek((now-origin)/1000);
    if(time>=duration()) stop();
    else request=requestAnimationFrame(step);
  }
  request=requestAnimationFrame(step);
};
$('#export').onclick = () => {
  const url=URL.createObjectURL(new Blob([JSON.stringify(frames,null,2)+'\n'],{type:'application/json'}));
  const link=document.createElement('a'); link.href=url; link.download='camera-track.json'; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
refresh();
