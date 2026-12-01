export function analyze({steps, events}) {
  if (!Array.isArray(steps) || !steps.length || steps.some(s=>typeof s!=="string"||!s.trim()) || new Set(steps).size!==steps.length || !Array.isArray(events)) throw Error("Provide unique ordered steps and an events array.");
  const sessions = new Map();
  for(const [order,e] of events.entries()) {
    if(typeof e.session!=="string"||!e.session.trim()||typeof e.name!=="string"||!Number.isFinite(e.ms)||e.ms<0) throw Error("Invalid session, event name or millisecond time.");
    if(!sessions.has(e.session)) sessions.set(e.session,[]);
    sessions.get(e.session).push({...e,order});
  }
  const counts=steps.map(()=>0);
  for(const session of sessions.values()) {
    session.sort((a,b)=>a.ms-b.ms||a.order-b.order);
    let next=0;
    for(const event of session) if(next<steps.length && event.name===steps[next]) counts[next++]++;
  }
  return {sessions:sessions.size, stages:steps.map((step,i)=>{
    const prior=i?counts[i-1]:sessions.size;
    return {step,reached:counts[i],lost:prior-counts[i], conversion:prior?Number((counts[i]/prior).toFixed(4)):null};
  })};
}
