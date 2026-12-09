// Operator-only scheduled cutover for the approved 2026 academic demo window.
import {execFileSync} from 'node:child_process';
import {appendFile, mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {parse} from 'dotenv';
import {runOperator} from './operator.mjs';
import {historicalSettings} from './renewal.mjs';
import {canonical,readAcademicConfig} from '../src/academic/manifest.js';
import {academicPool} from '../src/academic/pool.js';
import {verifyAcademicDatabase} from '../src/academic/capabilities.js';
import {tlsVerified,usesAcademicOwner} from './preflight.mjs';
import {campaignDeadline,planRenewal,withRenewalLock} from './scheduled-renewal-state.mjs';

const dir='academic/private/';
const currentFile=dir+'.env.railway', stagedFile=dir+'.env.railway-renewed';
const checkpoint=dir+'.env.cloud-initialized';
const origin='https://tgp-pharmacy-production.up.railway.app';
const packageHash='06e1ff80a4c09ba052bb581192c088996481e798c7d28a969a85ef45686b5d98';
const scope=['-s','d73e44f0-88e7-4ae9-9e36-49dbb302fbc0','-e','26422cd2-56ce-4f79-9753-4efbadf43d1a','-p','fa2f4d16-2344-418e-99cb-eca3a8a207db'];
const db='ACADEMIC_DEMO_DATABASE_URL',manifest='ACADEMIC_DEMO_MANIFEST_B64';
const [railway,archive,mode]=process.argv.slice(2);
const logFile=dir+'scheduled-renewal.log';
let phase='startup';
function check(ok){if(!ok)throw Error('check refused');}
async function log(status){await appendFile(logFile,JSON.stringify({at:new Date().toISOString(),phase,status})+'\n',{mode:0o600});}
async function notifyFailure(){
 const message={at:new Date().toISOString(),phase,status:'failed'};
 await appendFile(dir+'scheduled-renewal-alerts.jsonl',JSON.stringify(message)+'\n',{mode:0o600}).catch(()=>{});
 console.error('Academic renewal failed at '+phase+'. See the private scheduled-renewal log.');
}
function cli(args,input){
 return execFileSync(railway,args,{input,encoding:'utf8',stdio:[input===undefined?'ignore':'pipe','pipe','ignore'],timeout:30000,maxBuffer:4e6});
}
const vars=()=>JSON.parse(cli(['variable','list',...scope,'--json']));
const latest=()=>JSON.parse(cli(['deployment','list',...scope,'--limit','1','--json']))[0];
const settings=async file=>parse(await readFile(file,'utf8'));

function checkScope(live,expected){
 for(const key of [db,'ACADEMIC_DEMO_PUBLIC_KEY_B64','ACADEMIC_DEMO_HTTPS_MODE','CLIENT_ORIGIN','ACADEMIC_DEMO_ENABLED','JWT_SECRET'])check(live[key]===expected[key]);
 check(!live.DATABASE_URL&&!live.TEST_DATABASE_URL&&expected.CLIENT_ORIGIN===origin);
}
function checkDeployment(deployment){
 check(deployment?.meta?.serviceManifest?.deploy?.startCommand==='node src/academic-server.js');
}
async function checkPackage(){
 const bytes=await readFile(archive);
 check(createHash('sha256').update(bytes).digest('hex')===packageHash);
 return bytes;
}
async function deployReviewedPackage(){
 const root=await mkdtemp(join(tmpdir(),'tgp-academic-upload-'));
 const source=join(root,'source');
 const zip=join(root,'release.zip');
 try{
  await mkdir(source);
  await writeFile(zip,await checkPackage(),{flag:'wx'});
  execFileSync('tar.exe',['-xf',zip,'-C',source],{stdio:'ignore',timeout:20000});
  cli(['up',source,'--path-as-root',...scope,'--detach','--message','Reviewed academic release cfbf41a']);
 }finally{
  // mkdtemp creates this directory directly below the known temporary root.
  check(dirname(resolve(root))===resolve(tmpdir())&&resolve(root).startsWith(resolve(tmpdir(),'tgp-academic-upload-')));
  await rm(root,{recursive:true,force:true});
 }
}
async function attestedArtifact(input,old,next){
 check(usesAcademicOwner(input.target,input));
 for(const config of [old,next].filter(Boolean)){
  const payload=config.document.payload;
  check(config.origin===input.origin&&config.url===new URL(input.runtimeUrl).href&&config.publicKey===input.publicKeyB64&&
   payload.demoId===input.demoId&&payload.seedId===input.seedId&&
   Object.entries(input.target).every(([key,value])=>canonical(value)===canonical(payload[key])));
 }
 const pool=academicPool(old);
 try{
  const client=await pool.connect();
  try{
   tlsVerified(client,new URL(old.url).hostname);
   await client.query('BEGIN READ ONLY');
   const {rows:[row]}=await client.query("SELECT shobj_description(oid,'pg_database') AS marker FROM pg_database WHERE datname=current_database()");
   await client.query('ROLLBACK');
   if(row?.marker===canonical(old.document)){
    await verifyAcademicDatabase(client,old);
    return 'current';
   }
   check(next&&row?.marker===canonical(next.document));
   await verifyAcademicDatabase(client,next);
   return 'staged';
  }finally{client.release();}
 }finally{await pool.end();}
}
async function promote(expires){
 const backup=currentFile+'.archive-'+String(Date.parse(expires));
 const previous=await readFile(currentFile);
 try{await writeFile(backup,previous,{flag:'wx',mode:0o600});}
 catch(error){if(error.code!=='EEXIST')throw error;check(previous.equals(await readFile(backup)));}
 await rename(stagedFile,currentFile);
}
function request(path,options={}){
 return fetch(origin+path,{...options,redirect:'error',signal:AbortSignal.timeout(25000)});
}
async function verifyPublic(passwords){
 const login=await request('/login');
 check(login.status===200&&login.headers.get('content-type')?.includes('text/html'));
 const asset=(await login.text()).match(/<script[^>]+src="(\/assets\/[^"]+\.js)"/)?.[1];
 check(asset&&(await request(asset)).ok);
 const health=await request('/api/health');
 check(health.ok&&(await health.json()).academic_demo===true);
 for(const role of ['admin','manager','employee']){
  const mutationHeaders={Origin:origin,'Content-Type':'application/json','X-TGP-Request':'1'};
  phase='verify-sign-in-'+role;
  const signedIn=await request('/api/auth/login',{method:'POST',headers:mutationHeaders,body:JSON.stringify({username:'demo_'+role,password:passwords[role]})});
  check(signedIn.ok&&(await signedIn.json()).user?.role===role);
  const cookie=signedIn.headers.getSetCookie().find(value=>value.startsWith('__Secure-tgp_session='))?.split(';')[0];
  check(cookie);
  const headers={...mutationHeaders,Cookie:cookie};
  phase='verify-session-'+role;
  const me=await request('/api/auth/me',{headers});
  check(me.ok&&(await me.json()).user?.role===role);
  const dashboard=await request('/api/auth/dashboard/'+role,{headers});
  check(dashboard.ok);
  const logout=await request('/api/auth/logout',{method:'POST',headers,body:'{}'});
  check(logout.ok);
 }
}
async function renew(){
 phase='inspect';
 if(Date.now()>=campaignDeadline){check(mode!=='--check');await log('campaign-ended');return;}
 execFileSync('git',['check-ignore','--quiet',checkpoint],{stdio:'ignore',timeout:10000});
 const input=JSON.parse(await readFile(checkpoint,'utf8'));
 const current=await settings(currentFile), old=historicalSettings(current);
 const expires=old.document.payload.expiresAt;
 const live=vars(), deployment=latest();
 checkScope(live,current);
 checkDeployment(deployment);
 let staged;
 try{staged=await settings(stagedFile);}catch(error){if(error.code!=='ENOENT')throw error;}
 if(staged)check(canonical({...staged,[manifest]:current[manifest]})===canonical(current));
 const successor=staged&&historicalSettings(staged);
 const published=live[manifest]===current[manifest]?'current':staged&&live[manifest]===staged[manifest]?'staged':null;
 check(published);
 phase='verify-attestation';
 const attested=await attestedArtifact(input,old,successor);
 const plan=planRenewal({now:Date.now(),current:Date.parse(expires),
  staged:successor?Date.parse(successor.document.payload.expiresAt):undefined,attested,railway:published});
 if(mode==='--check'){
  check(plan.action==='wait'&&attested===published&&deployment.status==='SUCCESS');
  await checkPackage();
  const response=await request('/api/health');
  check(response.ok&&(await response.json()).academic_demo===true);
  phase='scheduler-check';
  await log('scheduler-access-verified');return;
 }
 if(plan.action==='wait'||plan.action==='ended'){await log(plan.action);return;}
 await checkPackage();
 if(plan.action==='promote-expired'){
  await promote(expires);
  return renew();
 }
 const {target}=plan;
 if(plan.discardExpiredStage)await rename(stagedFile,stagedFile+'.archive-'+Date.now());
 phase='renew-review';
 await runOperator('renew-review',checkpoint,{expiresAt:target});
 phase='renew-apply';
 const result=await runOperator('renew-apply',checkpoint,{expiresAt:target});
 check(result.verified);
 staged=await settings(stagedFile);
 const next=readAcademicConfig(staged);
 check(next.document.payload.expiresAt===target);
 phase='stage-railway-manifest';
 if(live[manifest]!==staged[manifest])cli(['variable','set',...scope,'--skip-deploys','--stdin',manifest],staged[manifest]);
 const installed=vars();
 checkScope(installed,staged);
 check(installed[manifest]===staged[manifest]);
 phase='deploy-reviewed-package';
 const active=latest();
 checkDeployment(active);
 let healthy=false;
 if(active.status==='SUCCESS'){
  try{healthy=(await request('/login')).ok;}catch{/* Allow redeploy on an unavailable old grant. */}
 }
 if(!healthy&&['SUCCESS','FAILED','CRASHED','REMOVED'].includes(active.status))await deployReviewedPackage();
 const until=Date.now()+120000;
 while(Date.now()<until){
  const state=latest();
  checkDeployment(state);
  if(state.status==='SUCCESS'){
   const response=await request('/login').catch(()=>null);
   if(response?.ok){healthy=true;break;}
  }
  await delay(5000);
 }
 check(healthy);
 phase='verify-public';
 await verifyPublic(input.passwords);
 phase='promote-private-manifest';
 await promote(expires);
 await log('renewed-until-'+target);
}

try{
 check(process.platform==='win32'&&process.versions.node.startsWith('24.')&&railway&&archive&&(!mode||mode==='--check'));
 await withRenewalLock('\\\\.\\pipe\\tgp-academic-scheduled-renewal',async()=>{
 const attempts=mode?1:3;
 for(let attempt=1;attempt<=attempts;attempt++){
  try{await renew();break;}
  catch{
   await log('attempt-'+attempt+'-failed');
   if(attempt===attempts){await notifyFailure();process.exitCode=1;break;}
   await delay(60000);
  }
 }
 });
}catch{
 await log('runner-unavailable').catch(()=>{});
 await notifyFailure();
 process.exitCode=1;
}

