import * as postgres from './postgres.js';
import * as mysql from './mysql.js';
export const evidence=postgres.evidence;
export function backend(){
 const engine=process.env.DB_ENGINE||'postgres';
 if(engine==='mysql')return {...mysql,connect:p=>p.getConnection(),commit:c=>c.commit(),rollback:c=>c.rollback(),query:async(c,s,v=[])=>({rows:(await c.execute(s.replace(/\$\d+/g,'?'),v))[0]})};
 if(engine!=='postgres')throw Error('Invalid DB_ENGINE');
 return {...postgres,connect:p=>p.connect(),begin:async c=>{await c.query('BEGIN');await c.query("SET LOCAL lock_timeout='10s'");await c.query("SET LOCAL statement_timeout='30s'");await c.query('SELECT pg_advisory_xact_lock(20261203,7)')},commit:c=>c.query('COMMIT'),rollback:c=>c.query('ROLLBACK'),query:(c,s,v=[])=>c.query(s,v)};
}
