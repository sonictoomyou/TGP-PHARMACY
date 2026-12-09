import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignDeadline,planRenewal,withRenewalLock} from '../academic/scheduled-renewal-state.mjs';

const now=Date.parse('2026-12-08T12:00:00Z');
const state={now,current:now-1,attested:'current',railway:'current'};
const end='2026-12-11T15:59:59.000Z';

test('starts from the attested expiry and caps new grants at seven days and the campaign deadline',()=>{
 assert.deepEqual(planRenewal({...state,current:now+1}),{action:'wait'});
 assert.deepEqual(planRenewal(state),{action:'renew',discardExpiredStage:false,target:end});
 const earlier=now-10*86400000;
 assert.equal(Date.parse(planRenewal({...state,now:earlier,current:earlier-1}).target)-earlier,7*86400000);
 assert.deepEqual(planRenewal({...state,now:campaignDeadline}),{action:'ended'});
 assert.throws(()=>planRenewal({...state,current:campaignDeadline+1}));
});

test('recovery keeps a valid successor and archives only an expired uncommitted candidate',()=>{
 assert.deepEqual(planRenewal({...state,staged:campaignDeadline}),{action:'renew',discardExpiredStage:false,target:end});
 for(const railway of ['current','staged']){
  assert.deepEqual(planRenewal({...state,staged:campaignDeadline,attested:'staged',railway}),{action:'resume',target:end});
 }
 const expired={...state,current:now-2,staged:now-1};
 assert.deepEqual(planRenewal(expired),{action:'renew',discardExpiredStage:true,target:end});
 assert.deepEqual(planRenewal({...expired,attested:'staged',railway:'staged'}),{action:'promote-expired'});
 assert.throws(()=>planRenewal({...expired,attested:'staged'}));
 assert.throws(()=>planRenewal({...expired,railway:'staged'}));
 assert.throws(()=>planRenewal({...state,attested:'unknown'}));
 assert.throws(()=>planRenewal({...state,staged:campaignDeadline+1,attested:'staged'}));
});

test('single-run lock rejects overlap and releases after failure',async()=>{
 const address={host:'127.0.0.1',port:0};
 // Use a unique named pipe on Windows, the same locking primitive as the runner.
 if(process.platform==='win32'){
  const pipe='\\\\.\\pipe\\tgp-renewal-test-'+process.pid;
  await assert.rejects(withRenewalLock(pipe,async()=>{
   await assert.rejects(withRenewalLock(pipe,()=>assert.fail('duplicate executed')), {code:'EADDRINUSE'});
   throw Error('work failed');
  }),/work failed/);
  await withRenewalLock(pipe,()=>{});
 }else{
  await assert.rejects(withRenewalLock(address,()=>{throw Error('work failed');}),/work failed/);
 }
});
