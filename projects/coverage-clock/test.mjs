import test from "node:test";
import assert from "node:assert/strict";
import engine from "./engine.js";
const {analyze}=engine;
const member=(name,zone,from,to)=>({name,zone,from,to});
test("intersects UTC and an overnight local shift",()=>{
 const r=analyze({date:"2026-01-02",members:[member("A","UTC","23:00","02:00"),member("B","Asia/Kolkata","05:30","07:30")]});
 assert.equal(r.fullOverlapMinutes,120);
 assert.deepEqual(r.segments[0],{start:0,end:120,active:["A","B"]});
});
test("spring-forward skips an hour and fall-back repeats an hour",()=>{
 const members=[member("A","America/New_York","01:00","03:00")];
 assert.equal(analyze({date:"2026-03-08",members}).fullOverlapMinutes,60);
 assert.equal(analyze({date:"2026-11-01",members}).fullOverlapMinutes,180);
});
test("rejects invalid dates and zones",()=>{
 assert.throws(()=>analyze({date:"2026-02-30",members:[]}),/date/);
 assert.throws(()=>analyze({date:"2026-01-01",members:[member("A","Mars/Clock","01:00","02:00")]}),/zone/i);
});
