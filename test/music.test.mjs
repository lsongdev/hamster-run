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

test('Am–F–C–G harmony, rolling sixteenths and offbeat open hats',()=>{
  const triads=[[0,4,9],[0,5,9],[0,4,7],[2,7,11]], roots=[9,5,0,7];
  for(let bar=0;bar<20;bar++){
    const steps=Array.from({length:16},(_,i)=>arrangement(bar*16+i));
    const breaking=bar>=8&&bar<12;
    assert.deepEqual(steps[0].chord.map(n=>n%12).sort((a,b)=>a-b),triads[bar%4]);
    assert.deepEqual(steps.filter(b=>b.openHat).map(b=>b.beat),breaking?[]:[2,6,10,14]);
    assert.deepEqual(steps.filter(b=>b.kick).map(b=>b.beat),breaking?[]:[0,4,8,12]);
    assert.deepEqual(steps.filter(b=>b.clap).map(b=>b.beat),breaking?[]:[4,12]);
    for(const b of steps){
      if(breaking||b.beat%4===0)assert.equal(b.bass,null);
      else assert.equal(b.bass%12,roots[bar%4]);
      if(!breaking)assert.ok(b.chord.some(n=>n%12===b.arp%12));
    }
  }
  assert.equal(arrangement(191).build,1);
  assert.ok(arrangement(184).sweep);
  assert.ok(arrangement(192).crash&&arrangement(192).kick);
  assert.deepEqual(arrangement(-1),arrangement(LOOP_STEPS-1));
});
