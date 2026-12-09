import assert from 'node:assert/strict';
import { test } from 'node:test';
import { motionConfig } from '../src/lib/motion-config.js';
import { claimIntro, introDuration, motionAllowed, mountPublicMotion } from '../src/public-motion.js';

test('intro claims a session once and safely skips unavailable storage', () => {
  const values=new Map();const storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
  assert.equal(claimIntro(storage),true);assert.equal(claimIntro(storage),false);
  assert.equal(claimIntro({getItem(){throw Error('blocked');}}),false);
  assert.equal(claimIntro(null),false);
});
test('intro duration never exceeds 2500ms and invalid values use a safe default', () => {
  assert.ok(introDuration(motionConfig)<=2500);
  assert.equal(introDuration({introMs:9000}),2500);
  assert.equal(introDuration({introMs:-1}),0);
  assert.equal(introDuration({introMs:NaN}),2000);
});
test('configuration, reduced motion and low-power preference override decoration', () => {
  assert.equal(motionAllowed({config:motionConfig}),true);
  for(const options of [{reduced:true},{disabled:true},{lowPower:true},{config:{enabled:false}}])assert.equal(motionAllowed(options),false);
});
test('mounting a center workspace does not access browser animation APIs', () => {
  assert.equal(typeof mountPublicMotion({matches:()=>false}),'function');
});
