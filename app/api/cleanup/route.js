import {timingSafeEqual} from 'node:crypto';
import {backend,evidence} from '../../../lib/database.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(req){
 const s=process.env.CRON_SECRET||'',a=req.headers.get('authorization')||'',b='Bearer '+s;
 if(s.length<32||Buffer.byteLength(a)!==Buffer.byteLength(b)||!timingSafeEqual(Buffer.from(a),Buffer.from(b)))return new Response('Unauthorized',{status:401});
 let c,storage,count=0;
 try{storage=backend();c=await storage.connect(storage.pools().mainPool);await storage.begin(c);const {rows}=await storage.query(c,'SELECT token_hash,object_key FROM evidence_uploads WHERE expires<$1 ORDER BY expires LIMIT 100',[Math.floor(Date.now()/1000)]);for(const r of rows){await evidence.delete(r.object_key);await storage.query(c,'DELETE FROM evidence_uploads WHERE token_hash=$1',[r.token_hash]);count++}await storage.query(c,'DELETE FROM rate_limits WHERE expires<$1',[Math.floor(Date.now()/1000)-86400]);await storage.query(c,'DELETE FROM sessions WHERE expires<$1',[Math.floor(Date.now()/1000)]);await storage.commit(c);return Response.json({cleaned:count},{headers:{'Cache-Control':'no-store'}})}catch(e){if(c)try{await storage.rollback(c)}catch{}console.error('Cleanup failed',e.code||e.name);return new Response('Cleanup failed',{status:500})}finally{c?.release()}
}
