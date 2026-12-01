export const demo = [
  {t:0, x:135, y:198, zoom:1, ease:'smooth'},
  {t:2, x:290, y:102, zoom:1.7, ease:'smooth'},
  {t:5, x:465, y:148, zoom:1.2, ease:'linear'}
];

export function validate(frames) {
  if (!Array.isArray(frames) || frames.length < 2 || frames.length > 100)
    throw Error('Use 2–100 keyframes.');
  for (const [i, f] of frames.entries()) {
    if (!f || ![f.t,f.x,f.y,f.zoom].every(Number.isFinite)) throw Error('Enter a number for every value.');
    if (i === 0 && f.t !== 0) throw Error('The first keyframe must start at 0 seconds.');
    if (i > 0 && f.t <= frames[i-1].t) throw Error('Keyframe times must increase.');
    if (f.t > 600 || f.x < 0 || f.x > 600 || f.y < 0 || f.y > 300 || f.zoom < .5 || f.zoom > 4)
      throw Error('Use time ≤ 600 s, X 0–600, Y 0–300, and zoom 0.5–4.');
    if (!['linear','smooth','hold'].includes(f.ease)) throw Error('Unknown easing.');
  }
}

export function sample(frames, time) {
  const next = frames.findIndex(f => f.t > time);
  if (next < 1) return {...frames[next === 0 ? 0 : frames.length-1]};
  const a = frames[next-1], b = frames[next];
  let part = (time-a.t)/(b.t-a.t);
  if (a.ease === 'hold') part = 0;
  if (a.ease === 'smooth') part = part*part*(3-2*part);
  const lerp = key => a[key] + (b[key]-a[key])*part;
  return {x:lerp('x'), y:lerp('y'), zoom:lerp('zoom')};
}
