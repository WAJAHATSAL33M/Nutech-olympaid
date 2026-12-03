import fs from 'node:fs/promises';
import pg from 'pg';
const url=process.env.DATABASE_URL||process.env.POSTGRES_URL;
if(!url)throw Error('Set DATABASE_URL to your PostgreSQL connection string.');
const c=new pg.Client({connectionString:url});
try{await c.connect();await c.query('BEGIN');await c.query(await fs.readFile(new URL('../schema.sql',import.meta.url),'utf8'));await c.query('COMMIT');console.log('Database schema installed. Existing rows preserved.')}catch(e){await c.query('ROLLBACK').catch(()=>{});console.error('Schema setup failed:',e.code||e.name);process.exitCode=1}finally{await c.end()}
