import test from 'node:test';
import assert from 'node:assert/strict';
import { Run, TYPES, BODY_Z, sweptHit, getWave, random, speedAt } from '../src/run.mjs';

test('unsteered player hits the first truck; retry resets the run',()=>{
  const run=new Run(12);
  for(let i=0;i<600&&!run.hit;i++)run.step(1/120);
  assert.equal(run.hit?.type,1);
  assert.ok(run.forward>55 && run.forward<112);
  assert.deepEqual(new Run(12).cars,new Run(12).cars);
  assert.equal(new Run(5).forward,0);
});
test('continuous collision catches tunneling but not empty adjacent lanes',()=>{
  assert.equal(sweptHit(0,0,9,-9,.9,2),true);
  assert.equal(sweptHit(3.25,3.25,9,-9,.9,2),false);
  assert.equal(sweptHit(0,3.25,9,-9,.9,2),false);
});
test('wave shapes leave a lane free and a gap for far-lane transfers',()=>{
  const rng=random(2026);
  let prior=1;
  for(let i=0;i<700;i++) {
    const t=3+i/2, wave=getWave(t,prior,rng);
    assert.ok(wave.cars.length===1||wave.cars.length===2);
    assert.ok(!wave.cars.some(c=>c.lane===wave.open));
    if(Math.abs(prior-wave.open)===2)assert.ok(wave.gap>=1.61);
    prior=wave.open;
  }
});
test('following a free lane lets the player stay alive and clear the opening truck',()=>{
  const run=new Run(82);
  run.target=3.25;
  for(let i=0;i<385;i++)run.step(1/120);
  assert.ok(!run.hit);assert.ok(run.passed>=1);assert.ok(run.forward>100);
});
test('vehicle and avatar clearances fit the intended game',()=>{
  for(const t of TYPES) assert.ok(t.length/2+BODY_Z<5);
  assert.ok(speedAt(60)>speedAt(0));
  assert.ok(speedAt(600)<83);
});
