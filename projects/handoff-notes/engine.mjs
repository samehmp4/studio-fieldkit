const groups = ["shipped","changed","blocked"];
function clean(value) {
  if (typeof value !== "string" || !value.trim()) throw Error("Expected a nonempty text field.");
  return value.trim().replace(/\s+/g," ").replace(/[&<>]/g, ch=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[ch]).replace(/([\\\[\]*_`#|~])/g,"\\$1");
}
export function analyze({release, changes}) {
  if (!Array.isArray(changes)) throw Error("Provide a changes array.");
  const sections = new Map(groups.map(g=>[g,[]]));
  const ids=new Set();
  for(const item of changes) {
    if (!sections.has(item.status)) throw Error("Status must be shipped, changed or blocked.");
    const id=clean(item.id);
    if(ids.has(id)) throw Error("Duplicate change id: "+id);
    ids.add(id);
    const detail = item.status==="blocked" ? " · Next: "+clean(item.next) : "";
    sections.get(item.status).push("- **"+id+"** "+clean(item.summary)+" ("+clean(item.owner)+")"+detail);
  }
  const output=["# Handoff · "+clean(release),"",changes.length+" tracked change"+(changes.length===1?"":"s")];
  for(const [group,rows] of sections) if(rows.length) output.push("","## "+group[0].toUpperCase()+group.slice(1),"",...rows);
  return output.join("\n");
}
