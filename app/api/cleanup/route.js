import {timingSafeEqual} from 'node:crypto';
import {pools,evidence} from '../../../lib/postgres.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(req){
 const s=process.env.CRON_SECRET||'',a=req.headers.get('authorization')||'',b='Bearer '+s;
 if(s.length<32||Buffer.byteLength(a)!==Buffer.byteLength(b)||!timingSafeEqual(Buffer.from(a),Buffer.from(b)))return new Response('Unauthorized',{status:401});
 let c,count=0;
 try{c=await pools().mainPool.connect();await c.query('BEGIN');await c.query("SET LOCAL lock_timeout='10s'");await c.query('SELECT pg_advisory_xact_lock(20261203,7)');const {rows}=await c.query('SELECT token_hash,object_key FROM evidence_uploads WHERE expires<$1 ORDER BY expires LIMIT 100',[Math.floor(Date.now()/1000)]);for(const r of rows){await evidence.delete(r.object_key);await c.query('DELETE FROM evidence_uploads WHERE token_hash=$1',[r.token_hash]);count++}await c.query('DELETE FROM rate_limits WHERE expires<$1',[Math.floor(Date.now()/1000)-86400]);await c.query('DELETE FROM sessions WHERE expires<$1',[Math.floor(Date.now()/1000)]);await c.query('COMMIT');return Response.json({cleaned:count},{headers:{'Cache-Control':'no-store'}})}catch(e){if(c)try{await c.query('ROLLBACK')}catch{}console.error('Cleanup failed',e.code||e.name);return new Response('Cleanup failed',{status:500})}finally{c?.release()}
}
