import test from "node:test";
import assert from "node:assert/strict";
import {analyze} from "./engine.mjs";
const e=(session,ms,name)=>({session,ms,name});
test("orders sessions, ignores retries and excludes early second steps",()=>{
 const result=analyze({steps:["a","b"],events:[e("x",2,"b"),e("x",1,"a"),e("y",1,"b"),e("y",2,"a"),e("x",3,"b"),e("z",1,"other")]});
 assert.deepEqual(result.stages,[{step:"a",reached:2,lost:1,conversion:.6667},{step:"b",reached:1,lost:1,conversion:.5}]);
});
test("input order breaks timing ties and empty denominator is null",()=>{
 assert.equal(analyze({steps:["a","b"],events:[e("x",1,"b"),e("x",1,"a")]}).stages[1].reached,0);
 assert.equal(analyze({steps:["a"],events:[]}).stages[0].conversion,null);
});
