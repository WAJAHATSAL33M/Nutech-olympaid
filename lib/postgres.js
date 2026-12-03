import pg from 'pg';
import {put,get,del} from '@vercel/blob';
const {Pool,types}=pg;
types.setTypeParser(20,v=>{const n=Number(v);return Number.isSafeInteger(n)?n:v});
// A separate small pool keeps rate-limit writes independent of business rollback.
let mainPool,ratePool;
export function pools(){
 const connectionString=process.env.DATABASE_URL||process.env.POSTGRES_URL;
 if(!connectionString)throw Error('DATABASE_URL is missing');
 mainPool??=new Pool({connectionString,max:4,connectionTimeoutMillis:10000,idleTimeoutMillis:10000});
 ratePool??=new Pool({connectionString,max:2,connectionTimeoutMillis:10000,idleTimeoutMillis:10000});
 return {mainPool,ratePool};
}
export function prepare(client,sql){let i=0;const text=sql.replace(/\?/g,()=>'$'+(++i));return {bind(...values){return {first:async()=>(await client.query(text,values)).rows[0]||null,all:async()=>({results:(await client.query(text,values)).rows}),run:async()=>client.query(text,values)}}}}
export function adapter(client){return {withSession(){return this},prepare(sql){return prepare(client,sql)},async batch(stmts){for(const s of stmts)await s.run()}}}
export async function rate(pool,id,t,window){return (await pool.query(`INSERT INTO rate_limits(bucket,attempts,expires) VALUES($1,1,$2)
 ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN rate_limits.expires<$3 THEN 1 ELSE rate_limits.attempts+1 END,expires=CASE WHEN rate_limits.expires<$3 THEN excluded.expires ELSE rate_limits.expires END RETURNING attempts`,[id,t+window,t])).rows[0]}
export const evidence={
 async put(key,bytes){await put(key,Buffer.from(bytes),{access:'private',contentType:'application/octet-stream',addRandomSuffix:false,allowOverwrite:false})},
 async get(key){const r=await get(key,{access:'private'});if(!r||r.statusCode!==200)return null;return {arrayBuffer:()=>new Response(r.stream).arrayBuffer()}},
 async delete(key){await del(key)}
};
