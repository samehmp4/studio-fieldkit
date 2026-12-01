export function analyze({tasks}) {
  if(!Array.isArray(tasks)) throw Error("Provide a tasks array.");
  const left=new Map();
  for(const {id,needs=[]} of tasks) {
    if(typeof id!=="string" || !id.trim() || left.has(id) || !Array.isArray(needs)) throw Error("Use unique task ids and prerequisite arrays.");
    left.set(id,new Set(needs));
  }
  for(const [id,needs] of left) for(const dep of needs) if(!left.has(dep)) throw Error(id+" references missing task "+dep);
  const waves=[];
  while(left.size) {
    const ready=[...left].filter(([,deps])=>deps.size===0).map(([id])=>id).sort();
    if(!ready.length) {
      const path=[],seen=new Map();
      let id=left.keys().next().value;
      while(!seen.has(id)) { seen.set(id,path.length);path.push(id);id=left.get(id).values().next().value; }
      throw Error("Dependency cycle: "+[...path.slice(seen.get(id)),id].join(" -> "));
    }
    waves.push(ready);
    for(const id of ready) left.delete(id);
    for(const deps of left.values()) for(const id of ready) deps.delete(id);
  }
  return {waves};
}
