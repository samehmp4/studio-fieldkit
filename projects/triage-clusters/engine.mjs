const ignore = new Set("the a an and on in at to of after when with is".split(" "));
const tokens = text => new Set(text.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]+/gu)?.filter(t => !ignore.has(t)) ?? []);
export function analyze({reports, threshold = .55}) {
  if (!Array.isArray(reports) || !Number.isFinite(threshold) || threshold <= 0 || threshold > 1) throw Error("Provide reports and a threshold in (0,1].");
  const ids = new Set();
  const prepared = reports.map(({id, title, area}) => {
    if (![id,title,area].every(v => typeof v === "string" && v.trim()) || ids.has(id)) throw Error("Each report needs a unique id, title and area.");
    ids.add(id);
    return {id, area:area.toLowerCase().trim(), words:tokens(title)};
  });
  const matches = [];
  for (let i=0; i<prepared.length; i++) {
    const a = prepared[i];
    for (const b of prepared.slice(i+1)) {
      if (a.area !== b.area) continue;
      const shared = [...a.words].filter(word => b.words.has(word)).sort();
      const score = shared.length / new Set([...a.words,...b.words]).size;
      if (score >= threshold) matches.push({pair:[a.id,b.id].sort(), similarity:Number(score.toFixed(4)), shared});
    }
  }
  return matches.sort((a,b) => b.similarity-a.similarity || a.pair.join().localeCompare(b.pair.join()));
}
