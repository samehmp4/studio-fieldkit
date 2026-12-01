"use strict";
function analyze({date, members}) {
  if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date)) throw Error("Choose a UTC date.");
  const start=Date.parse(date+"T00:00:00Z");
  if (!Number.isFinite(start)||new Date(start).toISOString().slice(0,10)!==date) throw Error("Invalid date.");
  if(!Array.isArray(members)||!members.length||members.length>24) throw Error("Provide 1–24 members.");
  const names=new Set();
  function minute(value) {
    if(typeof value!=="string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw Error("Use 24-hour HH:MM times.");
    return Number(value.slice(0,2))*60+Number(value.slice(3));
  }
  const shifts=members.map(m=>{
    if(typeof m.name!=="string"||!m.name.trim()||names.has(m.name)||typeof m.zone!=="string"||!m.zone) throw Error("Each member needs a unique name and time zone.");
    names.add(m.name);
    const format=new Intl.DateTimeFormat("en-GB",{timeZone:m.zone,hourCycle:"h23",hour:"2-digit",minute:"2-digit"});
    const from=minute(m.from), to=minute(m.to);
    if(from===to) throw Error("Start and end must differ.");
    return {name:m.name,format,from,to};
  });
  const segments=[];
  for(let i=0;i<1440;i++) {
    const instant=start+i*60000;
    const active=shifts.filter(s=>{
      const t=minute(s.format.format(instant));
      return s.from<s.to ? t>=s.from&&t<s.to : t>=s.from||t<s.to;
    }).map(s=>s.name);
    const last=segments.at(-1);
    if(last && last.active.length===active.length && last.active.every((n,j)=>n===active[j])) last.end=i+1;
    else segments.push({start:i,end:i+1,active});
  }
  return {date,segments,fullOverlapMinutes:segments.filter(s=>s.active.length===members.length).reduce((n,s)=>n+s.end-s.start,0)};
}
if(typeof module!=="undefined") module.exports={analyze};
