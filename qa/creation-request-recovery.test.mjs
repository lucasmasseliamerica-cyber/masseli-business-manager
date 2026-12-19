import fs from'node:fs';import path from'node:path';import assert from'node:assert/strict';import crypto from'node:crypto';import{fileURLToPath,pathToFileURL}from'node:url';
const mod=await import(new URL('../src/creationRequests.js',import.meta.url));
const checks=[];function pass(name){checks.push({name,status:'PASS'});}
const uuid=()=>crypto.randomUUID(),biz=uuid(),actor=uuid(),loc=uuid(),supplier=uuid(),item=uuid(),date='2026-12-18';
function store(){const m=new Map();return{m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
function locks(){let tail=Promise.resolve();return(_key,job)=>{const p=tail.then(job);tail=p.catch(()=>{});return p;};}
function setup(kind='expense'){
 const storage=store(),scope=mod.creationScope(kind,biz,actor),lock=locks(),keys=new Map();let effects=0,requests=0,uncertain=null,fault=null;
 const fields=kind==='expense'?{amount:1.25,date,category:'QA42',vendor:'QA',paymentMethod:'Other',locationId:loc,recurring:false,description:'QA42'}:{supplierId:supplier,locationId:loc,orderDate:date,expectedDate:date,status:'Draft',paymentMethod:'Other',notes:'QA42',discount:0,tax:0,items:[{itemId:item,qty:1,unit:'unit',unitCost:1.25}]};
 const name=kind==='expense'?'fn_create_expense_idempotent':'fn_create_purchase_order_idempotent';
 const create=async x=>{const args=mod.creationArgs(kind,biz,x);return mod.sendCreationRpc(name,args,{uncertain,onUnknown:u=>uncertain=u,onConfirmed:s=>{if(uncertain?.signature===s)uncertain=null;},send:async()=>{
 requests++;if(fault==='deny'){fault=null;return{status:403,ok:false,json:async()=>({})};}
 let row=keys.get(x.requestId);
 if(!row){effects++;row=kind==='expense'?{id:uuid(),business_id:biz,location_id:loc,amount:args.p_amount,expense_date:date,category:args.p_category,vendor:args.p_vendor,description:args.p_notes,recurring:false,payment_method:'Other'}:{id:uuid(),business_id:biz,location_id:loc,supplier_id:supplier,order_date:date,expected_date:date,status:'Draft',po_number:1001,discount:0,tax:0,notes:'QA42'};keys.set(x.requestId,row);}
 const mode=fault;fault=null;
 if(mode==='drop')throw Error('lost acknowledgement');
 if(mode==='502')return{status:502,ok:false,json:async()=>({})};
 if(mode==='truncated')return{status:200,ok:true,json:async()=>{throw Error('truncated');}};
 if(mode==='wrong-tenant')return{status:200,ok:true,json:async()=>({...row,business_id:uuid()})};
 return{status:200,ok:true,json:async()=>row};
 }});};
 const run=values=>mod.performCreation(scope,values,create,{storage,lock,newId:uuid});
 return{scope,storage,fields,run,create,lock,get effects(){return effects;},get requests(){return requests;},get uncertain(){return uncertain;},set uncertain(v){uncertain=v;},set fault(v){fault=v;}};
}
for(const kind of['expense','purchase']){
 const t=setup(kind);t.fault='drop';await assert.rejects(t.run(t.fields),e=>e.commitUncertain);assert.equal(t.effects,1);
 const before=mod.loadPendingCreation(t.scope,{storage:t.storage}).record;assert.ok(before);
 t.uncertain=null;const row=await t.run(null);assert.ok(row.id);assert.equal(t.effects,1);assert.equal(t.requests,2);assert.equal(mod.loadPendingCreation(t.scope,{storage:t.storage}).record,null);pass(kind+': lost acknowledgement survives page state reset and confirms same request without a second effect');
}
for(const fault of['502','truncated','wrong-tenant']){
 const t=setup();t.fault=fault;await assert.rejects(t.run(t.fields),e=>e.commitUncertain);assert.ok(mod.loadPendingCreation(t.scope,{storage:t.storage}).record);await t.run(null);assert.equal(t.effects,1);pass(fault+': uncertain response retains exact pending request and recovery deduplicates');
}
{
 const t=setup();t.fault='drop';await assert.rejects(t.run(t.fields));const requests=t.requests;await assert.rejects(t.run({...t.fields,amount:99}),/saved request/);assert.equal(t.requests,requests);assert.equal(t.effects,1);pass('Changed fields cannot overwrite or dispatch an uncertain saved request');
}
{
 const t=setup();t.uncertain={fnName:'fn_transfer_inventory',at:1};await assert.rejects(t.run(t.fields),e=>e.commitUncertain);assert.equal(t.requests,0);assert.equal(t.uncertain.fnName,'fn_transfer_inventory');pass('Unrelated uncertain operation is never bypassed or cleared');
}
{
 const t=setup();t.fault='deny';await assert.rejects(t.run(t.fields),e=>e.definiteRejection);assert.equal(mod.loadPendingCreation(t.scope,{storage:t.storage}).record,null);assert.equal(t.effects,0);await t.run({...t.fields,amount:2});assert.equal(t.effects,1);pass('First definitive rejection clears only the unsaved request and permits corrected input');
}
{
 const t=setup();t.fault='drop';await assert.rejects(t.run(t.fields));t.uncertain=null;t.fault='deny';await assert.rejects(t.run(null));assert.ok(mod.loadPendingCreation(t.scope,{storage:t.storage}).record);assert.equal(t.effects,1);pass('A denial after reload cannot discard an earlier unknown commit');
}
{
 const t=setup();t.storage.setItem=()=>{throw Error('quota');};await assert.rejects(t.run(t.fields),/No request was sent/);assert.equal(t.requests,0);pass('Storage failure aborts before dispatch');
}
{
 const t=setup();t.storage.setItem=()=>{};await assert.rejects(t.run(t.fields),/No request was sent/);assert.equal(t.requests,0);pass('Unconfirmed persistence aborts before dispatch');
}
{
 const t=setup();t.storage.getItem=()=>'{bad';assert.ok(mod.loadPendingCreation(t.scope,{storage:t.storage}).error);await assert.rejects(t.run(t.fields));assert.equal(t.requests,0);pass('Corrupt local journal fails closed without sending');
}
{
 const t=setup();t.storage.removeItem=()=>{throw Error('quota');};await assert.rejects(t.run(t.fields),e=>e.rpcSucceeded);assert.equal(t.effects,1);assert.ok(mod.loadPendingCreation(t.scope,{storage:t.storage}).record);t.storage.removeItem=k=>t.storage.m.delete(k);await t.run(null);assert.equal(t.effects,1);pass('Local cleanup failure is reported as saved and recovery still uses the original key');
}
{
 const t=setup();let first=true;const create=async x=>{const row=await t.create(x);if(first){first=false;const e=new Error('reload failed');e.rpcSucceeded=true;e.result=row;throw e;}return row;};
 await assert.rejects(mod.performCreation(t.scope,t.fields,create,{storage:t.storage,lock:t.lock,newId:uuid}),e=>e.rpcSucceeded);assert.equal(t.effects,1);assert.equal(mod.loadPendingCreation(t.scope,{storage:t.storage}).record,null);pass('Confirmed database write with failed UI refresh cannot remain a create failure');
}
{
 const t=setup();t.fault='drop';const results=await Promise.allSettled([t.run(t.fields),t.run(t.fields)]);assert.equal(results[0].status,'rejected');assert.equal(results[1].status,'fulfilled');assert.equal(t.effects,1);pass('Serialized concurrent recovery uses one durable key after a lost response');
}
{
 const t=setup();t.fault='drop';await assert.rejects(t.run(t.fields));for(const scope of[mod.creationScope('expense',uuid(),actor),mod.creationScope('expense',biz,uuid()),mod.creationScope('purchase',biz,actor)])assert.equal(mod.loadPendingCreation(scope,{storage:t.storage}).record,null);pass('Pending requests are isolated by company, signed-in actor and operation kind');
}
{
 assert.throws(()=>mod.creationArgs('expense',biz,{requestId:'temporary'}));assert.throws(()=>mod.canonicalJson({amount:Infinity}));pass('Invalid request IDs and non-finite durable payloads are rejected locally');
}
const report={case:'QA_IDEMPOTENCY_20261219_42',result:'PASS',new_checks:checks,historical_accepted_suites_reexecuted:0,production_connections:0,real_transactions:0};
console.log(JSON.stringify(report));