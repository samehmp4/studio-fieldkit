import test from "node:test";
import assert from "node:assert/strict";
import {analyze} from "./engine.mjs";
test("groups parallel work and waits for all prerequisites",()=>{
 assert.deepEqual(analyze({tasks:[{id:"done",needs:["a","b"]},{id:"b"},{id:"a"}]}).waves,[["a","b"],["done"]]);
});
test("names concrete cycle excluding downstream blocked tasks",()=>{
 assert.throws(()=>analyze({tasks:[{id:"later",needs:["b"]},{id:"b",needs:["c"]},{id:"c",needs:["b"]}]}),/cycle: b -> c -> b/);
 assert.throws(()=>analyze({tasks:[{id:"a",needs:["missing"]}]}),/missing task missing/);
});
