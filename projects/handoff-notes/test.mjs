import test from "node:test";
import assert from "node:assert/strict";
import {analyze} from "./engine.mjs";
const change={id:"D1",summary:"Review <gate>\nagain",owner:"Fin",status:"blocked",next:"Recheck"};
test("escapes embedded markup and includes actionable blocked work",()=>{
 const md=analyze({release:"R1",changes:[change]});
 assert.match(md,/Review &lt;gate&gt; again \(Fin\) · Next: Recheck/);
 assert.doesNotMatch(md,/## Shipped/);
});
test("rejects duplicate items and missing follow-up",()=>{
 assert.throws(()=>analyze({release:"R1",changes:[change,change]}),/Duplicate/);
 assert.throws(()=>analyze({release:"R1",changes:[{...change,next:""}]}),/text/);
});
