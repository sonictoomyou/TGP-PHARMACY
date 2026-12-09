import {createServer} from 'node:net';
import {once} from 'node:events';

export const campaignDeadline=Date.parse('2026-12-11T15:59:59Z');
const sevenDays=7*86400000;

// Inputs are expiry times from signature-verified artifacts. The caller must
// verify the full database attestation before using this decision.
export function planRenewal({now,current,staged,attested,railway}){
 if(now>=campaignDeadline)return {action:'ended'};
 if(!Number.isFinite(current)||current>campaignDeadline||
    (staged!==undefined&&(!Number.isFinite(staged)||staged<=current||staged>campaignDeadline))||
    !['current','staged'].includes(attested)||!['current','staged'].includes(railway)||
    ((attested==='staged'||railway==='staged')&&staged===undefined))throw Error('Unexpected renewal state');
 if(attested==='staged'){
  if(staged>now)return {action:'resume',target:new Date(staged).toISOString()};
  if(railway==='staged')return {action:'promote-expired'};
  throw Error('Expired committed cutover requires reconciliation');
 }
 if(railway!=='current')throw Error('Railway manifest is ahead of attestation');
 if(current>now)return {action:'wait'};
 return {
  action:'renew',
  discardExpiredStage:staged!==undefined&&staged<=now,
  target:new Date(staged>now?staged:Math.min(now+sevenDays,campaignDeadline)).toISOString(),
 };
}

export async function withRenewalLock(address,work){
 const lock=createServer(socket=>socket.destroy());
 lock.listen(address);
 await once(lock,'listening');
 try{return await work();}
 finally{await new Promise(resolve=>lock.close(resolve));}
}
