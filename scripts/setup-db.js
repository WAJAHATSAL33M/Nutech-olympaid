import fs from 'node:fs/promises';
import pg from 'pg';
if(process.env.DB_ENGINE==='mysql'){
 const {pools}=await import('../lib/mysql.js');
 const {mainPool,ratePool}=pools();
 const c=await mainPool.getConnection();
 try{
  const [existing]=await c.execute("SELECT COLUMN_NAME,DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='registrations' AND COLUMN_NAME='payload'");
  if(existing.length&&existing[0].DATA_TYPE!=='longtext')throw Error('Legacy schema detected. Use a fresh database or migrate first.');
  const schema=await fs.readFile(new URL('../schema-mysql.sql',import.meta.url),'utf8');
  for(const statement of schema.replace(/^--.*$/gm,'').split(';').map(x=>x.trim()).filter(Boolean))await c.query(statement);
  console.log('MySQL schema installed.');
 }finally{c.release();await mainPool.end();await ratePool.end()}
 process.exit(0);
}
const url=process.env.DATABASE_URL||process.env.POSTGRES_URL;
if(!url)throw Error('Set DATABASE_URL to your PostgreSQL connection string.');
const c=new pg.Client({connectionString:url});
try{await c.connect();await c.query('BEGIN');await c.query(await fs.readFile(new URL('../schema.sql',import.meta.url),'utf8'));await c.query('COMMIT');console.log('Database schema installed. Existing rows preserved.')}catch(e){await c.query('ROLLBACK').catch(()=>{});console.error('Schema setup failed:',e.code||e.name);process.exitCode=1}finally{await c.end()}
