export function analyze({budget, cases}) {
  if (!Number.isInteger(budget) || budget < 1 || budget > 1440 || !Array.isArray(cases)) throw Error("Provide a 1–1440 minute budget and cases.");
  const ids = new Set();
  for (const c of cases) {
    if (typeof c.id !== "string" || !c.id.trim() || ids.has(c.id) || !Number.isInteger(c.minutes) || c.minutes < 1 || ![c.impact,c.likelihood].every(v=> Number.isInteger(v) && v>=1 && v<=5)) throw Error("Each case needs a unique id, positive integer minutes and impact/likelihood of 1–5.");
    ids.add(c.id);
  }
  const best = Array(budget+1).fill(null);
  best[0] = {score:0, previous:null};
  for (const c of cases) {
    for (let m=budget; m>=c.minutes; m--) {
      const prior = best[m-c.minutes];
      if (!prior) continue;
      const score = prior.score+c.impact*c.likelihood;
      if (!best[m] || score>best[m].score) best[m]={score, id:c.id, previous:prior};
    }
  }
  let minutes=0;
  for(let m=1;m<=budget;m++) if(best[m] && best[m].score>best[minutes].score) minutes=m;
  const selected=[];
  for(let step=best[minutes];step.previous;step=step.previous) selected.unshift(step.id);
  const included=new Set(selected);
  return {minutes, spare:budget-minutes, riskScore:best[minutes].score, selected, deferred:cases.filter(c=>!included.has(c.id)).map(c=>c.id)};
}
