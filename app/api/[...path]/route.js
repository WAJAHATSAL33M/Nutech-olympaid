import {handle} from '../../../lib/api.js';
import {backend,evidence} from '../../../lib/database.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const noStore={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'};
const error=(status,message)=>Response.json({error:message},{status,headers:noStore});
async function dispatch(req){
 const envVars=process.env;
 if(!/^https:\/\/[a-zA-Z0-9.-]+(?::[0-9]+)?$/.test(envVars.APP_ORIGIN||'')||!/^[a-f0-9]{64}$/i.test(envVars.ENCRYPTION_KEY||''))return error(503,'Server configuration unavailable.');
 if(req.method==='POST'&&req.headers.get('Origin')!==envVars.APP_ORIGIN)return error(403,'Invalid request origin.');
 let client,storage;const write=req.method==='POST';
 try{
  storage=backend();const {mainPool,ratePool}=storage.pools();
  client=await storage.connect(mainPool);
  if(write)await storage.begin(client);
  const db=storage.adapter(client);
  const env={APP_ORIGIN:envVars.APP_ORIGIN,ENCRYPTION_KEY:envVars.ENCRYPTION_KEY,SETUP_TOKEN:envVars.SETUP_TOKEN,DB:db,EVIDENCE:evidence,rate:(id,t,w)=>storage.rate(ratePool,id,t,w),rateGlobal:async()=>{const t=Math.floor(Date.now()/1000),r=await storage.rate(ratePool,'global-upload-v1',t,3600);const cap=Number(envVars.UPLOAD_HOURLY_LIMIT||5000);if(!Number.isInteger(cap)||cap<1||r.attempts>cap)throw Object.assign(Error('Upload capacity reached. Try again later.'),{status:429})}};
  const res=await handle(req,env,write);
  if(write)await (res.ok?storage.commit(client):storage.rollback(client));
  return res;
 }catch(e){if(client&&write)try{await storage.rollback(client)}catch{}console.error('Olympiad API request failed',e.code||e.name);return error(e.code==='55P03'?503:500,'Service unavailable. Please try again.')}
 finally{client?.release()}
}
export const GET=dispatch;
export const POST=dispatch;
