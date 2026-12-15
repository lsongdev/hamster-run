import test from 'node:test';
import assert from 'node:assert/strict';
import { BPM, STEP_SECONDS, LOOP_STEPS, arrangement } from '../src/music.mjs';

test('four-on-the-floor rhythm and offbeat bass keep their grid',()=>{
  const beat=Array.from({length:16},(_,i)=>arrangement(i));
  assert.equal(BPM,168);
  assert.equal(STEP_SECONDS*16,60/BPM*4);
  assert.deepEqual(beat.filter(b=>b.kick).map(b=>b.step),[0,4,8,12]);
  assert.deepEqual(beat.filter(b=>b.clap).map(b=>b.step),[4,12]);
  assert.ok(beat.every(b=>b.kick ? b.bass===null : Number.isInteger(b.bass)));
});
test('the build, breakdown and drop loop on the beat grid',()=>{
  assert.equal(LOOP_STEPS,20*16);
  for(let i=0;i<LOOP_STEPS;i++)assert.deepEqual(arrangement(i),arrangement(i+LOOP_STEPS));
  assert.equal(arrangement(0).bright,false);
  assert.equal(arrangement(64).bright,true);
  assert.notEqual(arrangement(0).lead,arrangement(64).lead);
  assert.equal(arrangement(128).section,'break');
  assert.equal(arrangement(128).kick,false);
  assert.equal(arrangement(128).bass,null);
  assert.equal(arrangement(192).section,'drop');
  assert.ok(arrangement(192).kick);
  assert.ok(arrangement(193).gate);
});
