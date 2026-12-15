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
test('eight bars loop without drifting and the second half adds a brighter layer',()=>{
  assert.equal(LOOP_STEPS,8*16);
  for(let i=0;i<LOOP_STEPS;i++)assert.deepEqual(arrangement(i),arrangement(i+LOOP_STEPS));
  assert.equal(arrangement(0).bright,false);
  assert.equal(arrangement(64).bright,true);
  assert.notEqual(arrangement(0).lead,arrangement(64).lead);
});
