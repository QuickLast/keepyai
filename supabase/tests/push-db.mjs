// Run with PGLITE_MODULE=/path/to/node_modules/@electric-sql/pglite/dist/index.js node supabase/tests/push-db.mjs
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE).href);
const db=await PGlite.create();
const a='11111111-1111-4111-8111-111111111111', b='22222222-2222-4222-8222-222222222222';
const ep='https://web.push.apple.com/ABC_123456789';
const keys={p256dh:'fake',auth:'fake'};
const now=new Date(Date.now()-1000).toISOString();
await db.exec(`create role anon;create role authenticated;create role service_role;
create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${a}'),('${b}');`);
await db.exec(await readFile(new URL('../migrations/202612160001_keepyai_push.sql',import.meta.url),'utf8'));
async function command(u,action,data={},target=ep){return (await db.query('select public.keepyai_push_client($1,$2,$3,$4) r',[u,action,target,JSON.stringify(data)])).rows[0].r}
await db.exec('set role authenticated');
await assert.rejects(command(a,'subscribe',keys),/permission denied/);
await assert.rejects(db.exec('select * from keepyai_private.push_device'),/permission denied/);
await db.exec('reset role; set role service_role');
assert.deepEqual(await command(a,'subscribe',keys),{ok:true});
assert.equal((await command(b,'subscribe',keys)).code,'missing');
assert.equal((await command(b,'test')).code,'missing');
assert.equal((await command(b,'sync',[])).code,'missing');
assert.deepEqual(await command(b,'unsubscribe'),{ok:true}); // Cannot delete A's endpoint
assert.deepEqual((await command(a,'test')).keys,keys);
assert.equal((await command(a,'test')).code,'rate');
const jobs=[{id:'one',at:now,body:'one'},{id:'two',at:now,body:'two'}];
assert.deepEqual(await command(a,'sync',jobs),{ok:true});
let claim=(await db.query('select * from public.keepyai_push_claim()')).rows;
assert.equal(claim.length,2);
assert.equal((await db.query('select * from public.keepyai_push_claim()')).rows.length,0);
const one=claim.find(x=>x.id==='one'),two=claim.find(x=>x.id==='two');
async function finish(row,result){await db.query('select public.keepyai_push_finish($1,$2,$3,$4,$5)',[row.endpoint,row.id,row.lease,result,JSON.stringify(row.keys)])}
await finish(one,'accepted');await finish(two,'retry');
assert.deepEqual(await command(a,'sync',[jobs[0]]),{ok:true});
assert.equal((await db.query('select * from public.keepyai_push_claim()')).rows.length,0); // Full replace removes two; receipt blocks replay of one.
assert.deepEqual(await command(a,'unsubscribe'),{ok:true});
assert.equal((await command(a,'sync',[])).code,'missing');
await db.close();
console.log('PASS SQL actual Postgres engine: no direct reads, service-only RPC, no cross-user mutation, rate, lease and full replacement, dedupe, unsubscribe');
