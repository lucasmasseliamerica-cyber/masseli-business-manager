// New refund scenarios only. Provider/Auth are synthetic; PostgreSQL is an isolated loopback cluster.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import { execFileSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID, createHmac } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { terminalHttp } from '../../supabase/functions/_shared/terminal-live-http.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const fixtures=path.join(root,'qa/fixtures/stripe-refunds');
const pgDir=process.env.NEXALVO_REFUND_PG_BIN || 'C:/Program Files/PostgreSQL/17/bin';
const pg=name=>path.join(pgDir,name+(process.platform==='win32'?'.exe':''));
const run=(name,args,options={})=>execFileSync(pg(name),args,{encoding:'utf8',windowsHide:true,maxBuffer:4*1024*1024,timeout:45000,...(name==='pg_ctl'?{stdio:'ignore'}:{}),...options});
const B='10000000-0000-4000-8000-000000000001', O='20000000-0000-4000-8000-000000000001';
const O2='20000000-0000-4000-8000-000000000002', E='20000000-0000-4000-8000-000000000003';
const X='20000000-0000-4000-8000-000000000004', L='30000000-0000-4000-8000-000000000001';
const S='40000000-0000-4000-8000-000000000001', A='50000000-0000-4000-8000-000000000001';
const P='60000000-0000-4000-8000-000000000001', I='70000000-0000-4000-8000-000000000001';
const C='80000000-0000-4000-8000-000000000001', ACCOUNT='acct_1RChJIAxUgIf3rQ1';
const quote=v=>"'"+String(v).replaceAll("'","''")+"'";
const json=v=>quote(JSON.stringify(v))+'::jsonb';
let port, scratch, stopped=false;
const args=()=>['-X','-qAt','-h','127.0.0.1','-p',String(port),'-U','postgres','-d','refund_case35','-v','ON_ERROR_STOP=1'];
const sql=q=>run('psql',[...args(),'-c','set client_min_messages=warning;'+q]).trim();
const rpcSql=(name,input)=>{
 const map={refund_context:['p_actor','p_sale'],refund_reserve:['p_actor','p_request'],refund_attempt:['p_operation'],
   refund_observe:['p_operation','p_snapshot'],refund_finalize:['p_operation','p_actor'],
 context:['p_actor','p_location','p_operation'],attempt:['p_operation'],observe:['p_operation','p_snapshot','p_reader_idle'],
 finalize:['p_operation'],event:['p_operation','p_event','p_record']};
 assert(map[name],'unexpected RPC');
 return 'set role service_role; select public.fn_terminal_live_'+name+'('+map[name].map(k=>input[k]==null?'null':k==='p_request'||k==='p_snapshot'?json(input[k]):['p_reader_idle','p_record'].includes(k)?String(input[k])+'::boolean':k==='p_event'?quote(input[k]):quote(input[k])+'::uuid').join(',')+');';
};
function position() {
 return JSON.parse(sql("select json_build_object('sale',(select status from sales where id='"+S+"'),'stock',(select qty from inventory_stock where inventory_item_id='"+I+"'),'refunds',(select count(*) from terminal_live_private.refunds),'reversals',(select count(*) from inventory_transactions where type='REVERSAL'),'expenses',(select count(*) from cash_flow where type='expense'),'points',(select count(*) from loyalty_transactions where type='reversal'),'markers',(select count(*) from terminal_live_private.refund_authorizations));"));
}
function seed() {
 sql("do $$ declare r record;begin for r in select schemaname,tablename from pg_tables where schemaname in ('public','terminal_live_private') loop execute format('truncate table %I.%I cascade',r.schemaname,r.tablename);end loop;end;$$;");
 sql(`insert into businesses values('${B}','USD',true,0,false),('10000000-0000-4000-8000-000000000002','USD',false,0,false);
 insert into users(id,business_id,role,name,active) values('${O}','${B}','OWNER','Owner A',true),('${O2}','${B}','OWNER','Owner B',true),
 ('${E}','${B}','EMPLOYEE','Employee',true),('${X}','10000000-0000-4000-8000-000000000002','OWNER','Other tenant',true);
 insert into role_default_permissions values('EMPLOYEE','manageSales',true),('EMPLOYEE','reverseSales',false);
 insert into locations values('${L}','${B}',true); insert into customers values('${C}','${B}',true);
 insert into products values('${P}','${B}','Fixture product',1,true);
 insert into inventory_items values('${I}','${B}','unit',true); insert into product_recipes values('${P}','${I}',1);
 insert into inventory_stock(inventory_item_id,location_id,qty,avg_cost_per_unit) values('${I}','${L}',10,0.25);
 insert into business_settings_lists values('${B}','channel','Retail',true);
 insert into terminal_live_private.attempts(operation_id,sale_id,business_id,location_id,actor_id,binding,request_hash,quote,amount_minor,state,payment_intent_id,stripe_status,stripe_confirmed,create_reserved_at)
 values('${A}','${S}','${B}','${L}','${O}',
 '{"stripe_account_id":"${ACCOUNT}","reader_id":"tmr_Fixture35","stripe_location_id":"tml_Fixture35","device_type":"verifone_v660p","serial_number":"713-201-437","network":"wifi"}',
 'fixture','{"items":[{"product_id":"${P}","qty":1,"unit_price":1}],"discount":0,"tax":0,"channel":"Retail","fulfillment_status":"Completed","customer_id":"${C}"}',100,'verifying','pi_RefundCase35','succeeded',true,now());
 select public.fn_terminal_live_finalize('${A}');
 insert into loyalty_transactions(business_id,customer_id,type,points,reason,sale_id,created_by) values('${B}','${C}','earn',10,'Fixture earn','${S}','${O}');
 update product_recipes set qty_per_unit=3;`);
 assert.deepEqual(position(),{sale:'completed',stock:9,refunds:0,reversals:0,expenses:0,points:0,markers:0});
}
function provider(options={}) {
 const state={refunds:[],writes:0,reads:0,mode:options.mode||'succeeded',hidden:false,actor:O,wrong:null};
 const reply=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json'}});
 const intent={id:'pi_RefundCase35',livemode:true,amount:100,amount_received:100,currency:'usd',status:'succeeded',
   metadata:{business_id:B,sale_id:S,operation_id:A}};
 const fetchImpl=async(url,init={})=>{
   const u=new URL(url);
   if(u.origin==='https://ebhlfghbdfqgrgmtzpti.supabase.co'){
     if(u.pathname==='/auth/v1/user')return reply({id:state.actor,role:'authenticated',is_anonymous:false});
     const m=u.pathname.match(/^\/rest\/v1\/rpc\/fn_terminal_live_([a-z_]+)$/);
     assert(m,'Unexpected backend endpoint '+u.pathname);
     try{const value=sql(rpcSql(m[1],JSON.parse(init.body)));return reply(value==='t'?true:value==='f'?false:JSON.parse(value));}
     catch(e){const code=String(e.stderr||e.message).match(/TERMINAL_[A-Z_]+/)?.[0]||'REFUND_FIXTURE_SQL_ERROR';return reply({message:code},409);}
   }
   assert.equal(u.origin,'https://api.stripe.com','Real network is forbidden in this suite');
   if(u.pathname==='/v1/account')return reply({id:ACCOUNT,country:'US',default_currency:'usd',charges_enabled:true});
   if(u.pathname==='/v1/payment_intents/pi_RefundCase35')return reply(intent);
   if(u.pathname==='/v1/refunds'&&init.method==='POST'){
     state.writes++;
     const q=new URLSearchParams(init.body);
     assert.equal(q.get('payment_intent'),intent.id);assert.equal(q.get('amount'),'100');
     assert.match(init.headers['Idempotency-Key'],/^terminal-live-refund:/);
     if(state.mode==='unknown-no-object')throw new Error('Synthetic lost request');
     const r={id:'re_Fixture35'+state.writes,object:'refund',payment_intent:intent.id,amount:100,currency:'usd',
       status:state.mode==='pending'?'pending':state.mode==='failed'?'failed':'succeeded',
       metadata:Object.fromEntries(['refund_operation_id','payment_operation_id','business_id','sale_id'].map(k=>[k,q.get('metadata['+k+']')]))};
     state.refunds.push(r);
     if(state.mode==='lost-response'){state.hidden=true;throw new Error('Synthetic lost response');}
     if(state.mode==='revoke-initiator')sql("update users set active=false where id='"+O+"';");
     return reply(r);
   }
   if(u.pathname==='/v1/refunds'){
     state.reads++;assert.equal(u.searchParams.get('payment_intent'),intent.id);
     return reply({object:'list',has_more:false,data:state.hidden?[]:state.refunds});
   }
   if(u.pathname.startsWith('/v1/refunds/')){
     const r=structuredClone(state.refunds.find(r=>r.id===u.pathname.split('/').at(-1)));
     assert(r,'Refund not found in fake');
     if(state.wrong==='amount')r.amount=99;
     if(state.wrong==='tenant')r.metadata.business_id='10000000-0000-4000-8000-000000000002';
     return reply(r);
   }
   throw new Error('Unmocked URL '+u.pathname);
 };
 const cfg={supabaseUrl:'https://ebhlfghbdfqgrgmtzpti.supabase.co',publicKey:'fixture-public',serviceKey:'fixture-service',
   stripeSecret:'sk_live_SYNTHETIC',stripeAccountId:ACCOUNT,webhookSecret:'whsec_SyntheticRefundCase35',
   allowedOrigins:'https://fixture.invalid',allowCharges:false,allowRefunds:options.enabled!==false};
 const call=async(body,overrides={})=>{
   const h=terminalHttp({...cfg,...overrides},{fetchImpl});
   const r=await h(new Request('https://fixture.invalid/function',{method:'POST',headers:{origin:'https://fixture.invalid',
     authorization:'Bearer a.b.c','content-type':'application/json'},body:JSON.stringify(body)}));
   return {http:r.status,...await r.json()};
 };
 const start=(operation=randomUUID())=>call({action:'refund_start',sale_id:S,operation_id:operation,restock_confirmed:true});
 const status=overrides=>call({action:'refund_status',sale_id:S},overrides);
 const event=async(type='refund.updated')=>{
   const body=JSON.stringify({id:'evt_FixtureRefund35',type,livemode:true,data:{object:type.startsWith('payment_intent.')?intent:state.refunds[0]}});
   const time=Math.floor(Date.now()/1000),signature=createHmac('sha256',cfg.webhookSecret).update(time+'.'+body).digest('hex');
   const h=terminalHttp(cfg,{webhook:true,fetchImpl});
   return h(new Request('https://fixture.invalid/webhook',{method:'POST',headers:{'content-type':'application/json',
     'stripe-signature':'t='+time+',v1='+signature},body}));
 };
 return {state,start,status,event,call};
}

test('New integrated full-refund financial scenarios', {timeout:240000}, async t=>{
 const server=net.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));port=server.address().port;
 await new Promise(r=>server.close(r));assert.notEqual(port,5432);
 scratch=fs.mkdtempSync(path.join(os.tmpdir(),'nexalvo-refund35-pg-'));
 const data=path.join(scratch,'data');
 try{
   run('initdb',['-D',data,'-U','postgres','-A','trust','--encoding=UTF8','--no-locale']);
   run('pg_ctl',['-D',data,'-l',path.join(scratch,'postgres.log'),'-o','-h 127.0.0.1 -p '+port,'-w','start']);
   run('createdb',['-h','127.0.0.1','-p',String(port),'-U','postgres','refund_case35']);
   sql(fs.readFileSync(path.join(fixtures,'production-minimal-postgres.sql'),'utf8'));
   sql("create table public.loyalty_transactions(id uuid primary key default gen_random_uuid(),business_id uuid,customer_id uuid,type text,points numeric,reason text,sale_id uuid,created_by uuid); create unique index loyalty_fixture_once on public.loyalty_transactions(sale_id,type) where sale_id is not null and type in ('earn','redeem','reversal','restore');");
   const contracts=JSON.parse(fs.readFileSync(path.join(fixtures,'production-sale-contracts.json'),'utf8'));
   for(const f of contracts.functions)sql(f.definition+';');
   sql("do $$ declare r record;begin for r in select p.oid,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' loop execute format('revoke all on function %s from public,anon,authenticated,service_role',r.oid::regprocedure);execute format('grant execute on function %s to service_role',r.oid::regprocedure);if r.proname not in ('fn_next_order_no','fn_record_inventory_movement') then execute format('grant execute on function %s to authenticated',r.oid::regprocedure);end if;end loop;for r in select tablename from pg_tables where schemaname='public' loop execute format('alter table public.%I enable row level security',r.tablename);end loop;end;$$;revoke create on schema public from public,anon,authenticated,service_role;");
   sql(fs.readFileSync(path.join(fixtures,'installed-live-baseline.sql'),'utf8'));
   for(const f of JSON.parse(fs.readFileSync(path.join(fixtures,'current-live-contracts.json'),'utf8')))sql(f.definition+';');
   sql(fs.readFileSync(path.join(root,'supabase/migrations/20261214224501_terminal_live_full_refunds.sql'),'utf8'));

   await t.test('Successful full refund restores original ledger quantities and points once',async()=>{
     seed();const f=provider();assert.equal((await f.start()).state,'refunded');
     assert.deepEqual(position(),{sale:'cancelled',stock:10,refunds:1,reversals:1,expenses:1,points:1,markers:0});
     assert.equal((await f.start()).state,'refunded');assert.equal(f.state.writes,1);
     assert.equal((await f.call({action:'status',location_id:L,operation_id:A})).state,'refunded');
     assert.equal((await f.event('payment_intent.succeeded')).status,200);
     assert.equal((await f.call({action:'cancel',location_id:L,operation_id:A})).state,'refunded');
     assert.equal((await f.event('refund.created')).status,200);assert.equal((await f.event()).status,200);
     assert.equal(position().reversals,1);assert.equal(position().expenses,1);assert.equal(position().points,1);
   });
   await t.test('Disabled refunds do not reserve or call provider writes',async()=>{
     seed();const f=provider({enabled:false});const r=await f.start();assert.equal(r.http,503);assert.equal(r.code,'TERMINAL_REFUNDS_DISABLED');
     assert.equal(position().refunds,0);assert.equal(f.state.writes,0);
   });
   await t.test('Pending refund leaves sale, stock, money and points unchanged until succeeded',async()=>{
     seed();const f=provider({mode:'pending'});assert.equal((await f.start()).state,'verifying');assert.equal(position().sale,'completed');
     assert.equal(position().stock,9);assert.equal(position().expenses,0);assert.equal(position().points,0);
     const original=await f.call({action:'status',location_id:L,operation_id:A});
     assert.equal(original.state,'verifying');assert.equal(original.refund_pending,true);
     assert.equal((await f.event('payment_intent.succeeded')).status,200);
     f.state.refunds[0].status='succeeded';assert.equal((await f.status()).state,'refunded');assert.equal(f.state.writes,1);
   });
   await t.test('Lost response recovers after reload with refunds and charges disabled, without another write',async()=>{
     seed();const f=provider({mode:'lost-response'});assert.equal((await f.start()).state,'verifying');
     f.state.hidden=false;assert.equal((await f.status({allowRefunds:false,allowCharges:false,maxAmountMinor:null})).state,'refunded');
     assert.equal(f.state.writes,1);assert.equal(position().expenses,1);
   });
   await t.test('Unknown write with no object stays verifying on repeated explicit starts',async()=>{
     seed();const f=provider({mode:'unknown-no-object'});assert.equal((await f.start()).state,'verifying');
     assert.equal((await f.start()).state,'verifying');assert.equal((await f.status()).state,'verifying');
     assert.equal(f.state.writes,1);assert.equal(position().stock,9);assert.equal(position().expenses,0);
   });
   await t.test('A failed refund releases only its own pointer; a late failure cannot clear a later successful refund',async()=>{
     seed();const f=provider({mode:'failed'});assert.equal((await f.start()).state,'failed');
     assert.equal((await f.call({action:'status',location_id:L,operation_id:A})).state,'approved');
     assert.equal(position().expenses,0);
     f.state.mode='succeeded';assert.equal((await f.start()).state,'refunded');
     assert.equal((await f.event('refund.failed')).status,200);
     assert.equal((await f.call({action:'status',location_id:L,operation_id:A})).state,'refunded');
     assert.equal(f.state.writes,2);assert.equal(position().expenses,1);assert.equal(position().stock,10);
   });
   await t.test('Existing external or partial refund blocks a new full refund before reservation',async()=>{
     seed();const f=provider();f.state.refunds.push({id:'re_External',object:'refund',payment_intent:'pi_RefundCase35',amount:20,currency:'usd',status:'pending',metadata:{}});
     const r=await f.start();assert.equal(r.code,'TERMINAL_REFUND_EXTERNAL_REVIEW_REQUIRED');assert.equal(position().refunds,0);assert.equal(f.state.writes,0);
   });
   await t.test('Employee and a different tenant cannot refund the sale',async()=>{
     seed();const f=provider();f.state.actor=E;assert.equal((await f.start()).http,403);
     f.state.actor=X;assert.equal((await f.start()).code,'TERMINAL_REFUND_NOT_ELIGIBLE');
     assert.equal(position().refunds,0);assert.equal(f.state.writes,0);
   });
   await t.test('Wrong amount and tenant in provider snapshots cannot reverse accounting',async()=>{
     for(const wrong of ['amount','tenant']){
       seed();const f=provider();f.state.wrong=wrong;const r=await f.start();assert.equal(r.state,'verifying');
       assert.equal(position().sale,'completed');assert.equal(position().reversals,0);assert.equal(position().expenses,0);
     }
   });
   await t.test('Accounting failure rolls back inventory, money and sale; later status finishes the same refund',async()=>{
     seed();sql("create function public.fixture_loyalty_failure() returns trigger language plpgsql as $$begin if new.type='reversal' then raise exception 'Synthetic ledger failure'; end if;return new;end;$$;create trigger fixture_loyalty_failure before insert on loyalty_transactions for each row execute function public.fixture_loyalty_failure();");
     const f=provider();const r=await f.start();assert.equal(r.state,'verifying');assert.equal(r.code,'TERMINAL_REFUND_ACCOUNTING_PENDING');
     assert.equal(position().sale,'completed');assert.equal(position().stock,9);assert.equal(position().expenses,0);assert.equal(position().markers,0);
     sql("drop trigger fixture_loyalty_failure on loyalty_transactions;drop function public.fixture_loyalty_failure();");
     assert.equal((await f.status()).state,'refunded');assert.equal(f.state.writes,1);assert.equal(position().expenses,1);
   });
   await t.test('Two concurrent operation IDs share one creation reservation',async()=>{
     seed();const exec=promisify(execFile);
     const reserves=[randomUUID(),randomUUID()].map(operation=>rpcSql('refund_reserve',{p_actor:O,p_request:{sale_id:S,operation_id:operation,restock_confirmed:true}}));
     const values=await Promise.all(reserves.map(q=>exec(pg('psql'),[...args(),'-c',q],{encoding:'utf8',windowsHide:true})));
     const rows=values.map(x=>JSON.parse(x.stdout.trim()));assert.equal(rows.filter(x=>x.created).length,1);
     assert.equal(new Set(rows.map(x=>x.refund.operation_id)).size,1);assert.equal(position().refunds,1);
   });
   await t.test('A late reservation and refund finalization share a lock order without deadlock',async()=>{
     seed();const f=provider({mode:'revoke-initiator'});assert.equal((await f.start()).state,'verifying');
     sql("update users set active=true where id='"+O+"';");
     const operation=sql("select operation_id from terminal_live_private.refunds;");
     const exec=promisify(execFile);
     const reserve=rpcSql('refund_reserve',{p_actor:O,p_request:{sale_id:S,operation_id:randomUUID(),restock_confirmed:true}});
     const holder=exec(pg('psql'),[...args(),'-c',"begin;set local application_name='nexalvo_refund_lock_fixture';set local deadlock_timeout='100ms';select pg_advisory_xact_lock(hashtextextended('"+S+"',0));select pg_sleep(1);"+reserve+"commit;"],{encoding:'utf8',windowsHide:true});
     let locked=false;
     for(let n=0;n<40;n++){
       locked=sql("select count(*) from pg_stat_activity where application_name='nexalvo_refund_lock_fixture' and wait_event='PgSleep';")==='1';
       if(locked)break;await new Promise(r=>setTimeout(r,20));
     }
     assert(locked,'Reservation fixture acquired the sale lock');
     const finalize=exec(pg('psql'),[...args(),'-c',rpcSql('refund_finalize',{p_operation:operation,p_actor:O})],{encoding:'utf8',windowsHide:true});
     await Promise.all([holder,finalize]);
     assert.equal(position().sale,'cancelled');assert.equal(position().expenses,1);assert.equal(position().stock,10);
     assert.equal(f.state.writes,1);
   });
   await t.test('A confirmed refund can be reconciled by another authorized owner after initiator revocation',async()=>{
     seed();const f=provider({mode:'revoke-initiator'});const r=await f.start();assert.equal(r.code,'TERMINAL_REFUND_ACCOUNTING_PENDING');
     assert.equal(position().sale,'completed');f.state.actor=O2;assert.equal((await f.status()).state,'refunded');
     assert.equal(sql("select finalized_by from terminal_live_private.refunds;"),O2);assert.equal(f.state.writes,1);
   });
   await t.test('Commercial binding accepts USD 500, rejects a cent above, and does not enable real provider transport',async()=>{
     seed();
     sql(`insert into terminal_live_private.scopes(business_id,stripe_account_id,enabled,reviewed_by,reviewed_at) values('${B}','${ACCOUNT}',true,'${O}',now());
       insert into terminal_live_private.bindings values('${L}','${B}','${ACCOUNT}','tml_Fixture35','tmr_Fixture35','verifone_v660p','713-201-437','wifi',50000,true);
       update products set price=500;`);
     const input={operation_id:randomUUID(),sale_id:randomUUID(),location_id:L,channel:'Retail',fulfillment_status:'Completed',
       items:[{product_id:P,qty:1}],expected_amount_minor:50000,discount_minor:0};
     const out=JSON.parse(sql("set role service_role;select public.fn_terminal_live_reserve("+quote(O)+","+json(input)+");"));
     assert.equal(out.created,true);assert.equal(out.attempt.amount_minor,50000);
     sql("update products set price=500.01;");
     assert.throws(()=>sql("set role service_role;select public.fn_terminal_live_reserve("+quote(O)+","+json({...input,operation_id:randomUUID(),sale_id:randomUUID(),expected_amount_minor:50001})+");"),/TERMINAL_QUOTE_CHANGED/);
     assert.equal(sql("select max_amount_minor from terminal_live_private.bindings;"),'50000');
   });
   await t.test('The new refund guard preserves ordinary non-Terminal reversals',async()=>{
     seed();const manual=randomUUID();
     sql(`select set_config('request.jwt.claim.sub','${O}',false);
       select public.fn_create_sale('${manual}','${B}','${L}','Retail','Zelle',null,null,0,0,null,'Completed',
         '[{"product_id":"${P}","qty":1,"unit_price":1}]'::jsonb);
       select public.fn_reverse_sale('${manual}');`);
     assert.equal(position().sale,'completed');assert.equal(position().stock,9);assert.equal(position().expenses,1);
     assert.equal(sql("select status from sales where id="+quote(manual)+";"),'cancelled');
   });
   await t.test('Manual reversal and browser RPC access remain blocked for a Terminal sale',async()=>{
     seed();assert.throws(()=>sql("select set_config('request.jwt.claim.sub','"+O+"',false);select public.fn_reverse_sale('"+S+"');"),/TERMINAL_REFUND_REQUIRED/);
     assert.equal(position().stock,9);assert.equal(position().expenses,0);
     for(const role of ['anon','authenticated']){
       assert.equal(sql("select bool_and(not has_function_privilege('"+role+"',p.oid,'EXECUTE')) from pg_proc p where p.proname like 'fn_terminal_live_refund_%';"),'t');
       assert.equal(sql("select has_schema_privilege('"+role+"','terminal_live_private','USAGE');"),'f');
     }
   });
 }finally{
   if(fs.existsSync(path.join(data,'postmaster.pid')))run('pg_ctl',['-D',data,'-m','fast','-w','stop']);
   stopped=!fs.existsSync(path.join(data,'postmaster.pid'));
   assert(path.basename(scratch).startsWith('nexalvo-refund35-pg-'));fs.rmSync(scratch,{recursive:true,force:true});
   const receipt={cluster_stopped:stopped,temporary_cluster_removed:!fs.existsSync(scratch),port,host:'127.0.0.1',real_provider_requests:0,old_suites_repeated:false};
   fs.writeFileSync(path.resolve(root,'../refund-cluster-cleanup.json'),JSON.stringify(receipt,null,2));
   t.diagnostic(JSON.stringify(receipt));
 }
});