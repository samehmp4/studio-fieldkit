const members=document.querySelector("#members");
const date=document.querySelector("#date");
const result=document.querySelector("#result");
date.value=new Date().toISOString().slice(0,10);
function addMember(values) {
  const row=document.createElement("fieldset");
  for(const [index,label] of ["Member","Time zone","From","Until"].entries()) {
    const title=document.createElement("label"),input=document.createElement("input");
    input.type=index>1?"time":"text";
    input.required=true;
    input.value=values[index];
    title.append(label,input);
    row.append(title);
  }
  const remove=document.createElement("button");
  remove.type="button";remove.textContent="Remove";
  remove.onclick=()=>{row.remove();result.textContent="Calculate again to update the schedule.";};
  row.append(remove);members.append(row);
}
function calculate() {
  const shifts=[...members.children].map(row=>{
    const [name,zone,from,to]=[...row.querySelectorAll("input")].map(i=>i.value.trim());
    return {name,zone,from,to};
  });
  try {
    const report=analyze({date:date.value,members:shifts});
    const title=document.createElement("h2");
    title.textContent=report.fullOverlapMinutes+" minutes together";
    const track=document.createElement("div");track.className="track";track.setAttribute("aria-hidden","true");
    const list=document.createElement("ol");
    const clock=t=>String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
    for(const segment of report.segments) {
      const bar=document.createElement("i");
      const full=segment.active.length===shifts.length;
      bar.style.flex=String(segment.end-segment.start);
      bar.className=full?"full":segment.active.length?"some":"";
      track.append(bar);
      const item=document.createElement("li"),hours=document.createElement("strong");
      hours.textContent=clock(segment.start)+"–"+clock(segment.end)+" UTC";
      item.append(hours,segment.active.join(", ") || "Off shift");
      if(full)item.className="all";
      list.append(item);
    }
    result.replaceChildren(title,track,list);
  } catch(error) {result.textContent=error.message;}
}
addMember(["Fern","Europe/London","09:00","17:00"]);
addMember(["Lake","America/New_York","09:00","17:00"]);
document.querySelector("#add").onclick=()=>{addMember(["","UTC","09:00","17:00"]);result.textContent="Calculate again to update the schedule.";members.lastChild.querySelector("input").focus();};
document.querySelector("form").oninput=()=>{result.textContent="Calculate again to update the schedule.";};
document.querySelector("form").onsubmit=e=>{e.preventDefault();calculate();};
calculate();
