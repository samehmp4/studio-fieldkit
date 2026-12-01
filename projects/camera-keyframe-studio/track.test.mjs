import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,sample,demo} from './track.mjs';

test('frame boundaries and duration clamp',()=>{
  validate(demo);
  assert.equal(sample(demo,-1).x,demo[0].x);
  assert.equal(sample(demo,2).zoom,1.7);
  assert.deepEqual(sample(demo,90),demo.at(-1));
});
test('linear, smooth and hold interpolate distinct outgoing segments',()=>{
  const pair = [{...demo[0],x:0},{...demo[1],x:100}];
  for(const [ease,expected] of [['smooth',15.625],['linear',25],['hold',0]]){
    pair[0].ease=ease;
    assert.equal(sample(pair,.5).x,expected);
    assert.equal(sample(pair,2).x,100);
  }
});
test('reject overlapping times, offstage positions and zero zoom',()=>{
  for(const change of [{t:0},{x:601},{zoom:0},{ease:'other'}])
    assert.throws(()=>validate([demo[0],{...demo[1],...change}]));
});
