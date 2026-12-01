import test from "node:test";
import assert from "node:assert/strict";
import {analyze} from "./engine.mjs";
const report=(id,title,area="dock")=>({id,title,area});
test("same-area overlap includes threshold and ignores case and repeated words",()=>{
 const matches=analyze({reports:[report("b","Gate gate OPEN"),report("a","gate"),report("c","Gate open","lab")],threshold:.5});
 assert.deepEqual(matches,[{pair:["a","b"],similarity:.5,shared:["gate"]}]);
});
test("empty vocabulary does not match and duplicate ids fail",()=>{
 assert.deepEqual(analyze({reports:[report("a","the"),report("b","and")]}),[]);
 assert.throws(()=>analyze({reports:[report("a","one"),report("a","two")]}),/unique/);
});
