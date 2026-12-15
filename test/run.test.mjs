import test from 'node:test';
import assert from 'node:assert/strict';
import { Run, TYPES, BODY_Z, LANE, STEP, sweptHit, getWave, random, speedAt, dragSensitivity } from '../src/run.mjs';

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

test('a touch lane change responds faster without changing keyboard speed',()=>{
  const touch=new Run(5),keyboard=new Run(5);
  touch.dragSteering=true;
  touch.target=keyboard.target=LANE;
  for(let i=0;i<18;i++){touch.step(STEP);keyboard.step(STEP);}
  assert.ok(touch.x>LANE*.95);
  assert.ok(keyboard.x<LANE*.62);
  touch.target=-LANE;
  const start=touch.x;touch.step(STEP);
  assert.ok(touch.x<start);
});
test('render samples interpolate the last two physics ticks without overshooting',()=>{
  const run=new Run(5);run.target=LANE;
  run.step(STEP);run.step(STEP);
  const p=run.sample(0), mid=run.sample(.5), now=run.sample(1);
  for(const key of ['x','forward','time'])assert.equal(mid[key],(p[key]+now[key])/2);
  assert.equal(run.sample(1.5).x,run.x);
  assert.ok(dragSensitivity(320)>dragSensitivity(430));
});
