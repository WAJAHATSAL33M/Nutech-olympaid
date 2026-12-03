import mysql from 'mysql2/promise';
let mainPool,ratePool;
export function pools(){
 const {DB_HOST,DB_PORT,DB_NAME,DB_USER,DB_PASSWORD,DB_SSL_CA}=process.env;
 if(!DB_HOST||!DB_NAME||!DB_USER||!DB_PASSWORD)throw Error('MySQL configuration is incomplete');
 const config={host:DB_HOST,port:Number(DB_PORT||3306),database:DB_NAME,user:DB_USER,password:DB_PASSWORD,charset:'utf8mb4',ssl:{rejectUnauthorized:true,verifyIdentity:true,...(DB_SSL_CA?{ca:DB_SSL_CA.replace(/\\n/g,'\n')}:{})},connectTimeout:10000,decimalNumbers:true,dateStrings:true,supportBigNumbers:true};
 mainPool??=mysql.createPool({...config,connectionLimit:4,queueLimit:20});
 ratePool??=mysql.createPool({...config,connectionLimit:2,queueLimit:20});
 return {mainPool,ratePool};
}
const translate=sql=>sql.replace(/ON CONFLICT\(code\) DO UPDATE SET cnic_hash=excluded\.cnic_hash,payload=excluded\.payload/,'ON DUPLICATE KEY UPDATE cnic_hash=VALUES(cnic_hash),payload=VALUES(payload)').replace(/ON CONFLICT\(name\) DO UPDATE SET value=excluded\.value/,'ON DUPLICATE KEY UPDATE value=VALUES(value)');
export function prepare(client,sql){return {bind(...values){const execute=()=>client.execute(translate(sql),values);return {first:async()=>(await execute())[0][0]||null,all:async()=>({results:(await execute())[0]}),run:execute}}}}
export function adapter(client){return {withSession(){return this},prepare(sql){return prepare(client,sql)},async batch(stmts){for(const s of stmts)await s.run()}}}
export async function begin(client){await client.beginTransaction();const [rows]=await client.execute('SELECT revision FROM live_revision WHERE id=1 FOR UPDATE');if(rows.length!==1)throw Error('Missing initial live_revision row')}
export async function rate(pool,id,t,window){
 const c=await pool.getConnection();
 try{await c.beginTransaction();await c.execute('INSERT INTO rate_limits(bucket,attempts,expires) VALUES(?,1,?) ON DUPLICATE KEY UPDATE attempts=IF(expires<?,1,attempts+1),expires=IF(expires<?,VALUES(expires),expires)',[id,t+window,t,t]);const [rows]=await c.execute('SELECT attempts FROM rate_limits WHERE bucket=?',[id]);await c.commit();return rows[0]}catch(e){await c.rollback().catch(()=>{});throw e}finally{c.release()}
}
