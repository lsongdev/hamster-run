import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraMotion, introEase } from '../src/camera.mjs';
test('camera banks gradually, then eases back to center without overshoot',()=>{
  let rig={bank:0,pulse:1};
  rig=cameraMotion(rig,{velocity:24,dt:1/60});
  assert.ok(rig.bank>0&&rig.bank<.2);
  for(let i=0;i<18;i++)rig=cameraMotion(rig,{velocity:24,dt:1/60});
  assert.ok(rig.roll<-.05&&rig.roll>-.071);
  for(let i=0;i<50;i++)rig=cameraMotion(rig,{velocity:0,dt:1/60});
  assert.ok(rig.bank>0&&rig.bank<.005);
  assert.ok(rig.pulse<.03);
});
test('pause holds the pose and reduced motion disables banking and accents',()=>{
  const frozen=cameraMotion({bank:.4,pulse:.7},{velocity:-12,dt:.1,running:false});
  assert.equal(frozen.bank,.4);
  assert.equal(frozen.pulse,.7);
  const reduced=cameraMotion(frozen,{velocity:24,dt:.1,reduced:true});
  assert.equal(reduced.roll,0);assert.equal(reduced.offset,0);assert.equal(reduced.zoom,0);
  assert.equal(introEase(-3),0);assert.equal(introEase(.5),.5);assert.equal(introEase(2),1);
});
