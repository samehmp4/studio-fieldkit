import test from "node:test";
import assert from "node:assert/strict";
import {analyze} from "./engine.mjs";
const c=(id,minutes,impact,likelihood)=>({id,minutes,impact,likelihood});
test("finds the best combination even when the largest single score does not fit with another case",()=>{
 const plan=analyze({budget:10,cases:[c("a",8,5,4),c("b",5,4,3),c("c",5,4,3)]});
 assert.deepEqual(plan,{minutes:10,spare:0,riskScore:24,selected:["b","c"],deferred:["a"]});
});
test("prefers less time at equal score, and cannot repeat a single case",()=>{
 assert.deepEqual(analyze({budget:8,cases:[c("slow",8,4,2),c("fast",4,2,4)]}).selected,["fast"]);
 assert.throws(()=>analyze({budget:0,cases:[]}),/budget/);
});
