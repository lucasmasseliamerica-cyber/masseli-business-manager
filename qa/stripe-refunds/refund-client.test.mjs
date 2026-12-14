import test from 'node:test';
import assert from 'node:assert/strict';
import { createRefundController } from '../../src/terminalRefundClient.mjs';
const saleId='40000000-0000-4000-8000-000000000001';
const result=state=>({sale_id:saleId,amount_minor:100,currency:'usd',operation_id:'50000000-0000-4000-8000-000000000001',
  refund_id:'re_Fixture',state,committed:state==='refunded'});
function controller(request,onCommitted=()=>{}) {
 const states=[];let ids=0;
 const c=createRefundController({request,saleId,amountMinor:100,newOperationId:()=> 'new-operation-'+(++ids),onState:s=>states.push(s),onCommitted});
 return {c,states};
}
test('Double click dispatches one start and status reads never dispatch starts',async()=>{
 let writes=0,finish;const pending=new Promise(r=>{finish=r;});
 const {c}=controller(async b=>b.action==='refund_status'?{state:'none'}:(writes++,await pending));
 await c.inspect();const a=c.start(),b=c.start();finish(result('refunded'));await Promise.all([a,b]);assert.equal(writes,1);
 await c.start();assert.equal(writes,1);
});
test('Lost response blocks new writes until explicit status reconciliation',async()=>{
 let writes=0,hasRefund=false;
 const {c,states}=controller(async b=>{if(b.action==='refund_status')return hasRefund?result('refunded'):{state:'none'};
   writes++;hasRefund=true;throw Error('NETWORK_LOST');});
 await c.inspect();await c.start();assert.equal(states.at(-1).state,'verifying');
 await c.start();assert.equal(writes,1);await c.inspect();assert.equal(states.at(-1).state,'refunded');assert.equal(writes,1);
});
test('A forged or incomplete receipt cannot mark the sale refunded',async()=>{
 for(const value of [{...result('refunded'),committed:false},{...result('refunded'),amount_minor:99},{state:'none'}]){
  let notified=0;const {c,states}=controller(async b=>b.action==='refund_status'?{state:'none'}:value,()=>{notified++;});
  await c.inspect();await c.start();assert.equal(states.at(-1).state,'verifying');assert.equal(notified,0);
 }
});
test('A failed screen reload preserves the confirmed refund and cannot resend it',async()=>{
 let writes=0;const {c,states}=controller(async b=>b.action==='refund_status'?{state:'none'}:(writes++,result('refunded')),()=>{throw Error('RELOAD_FAILED');});
 await c.inspect();await c.start();assert.equal(states.at(-1).state,'refunded');assert.equal(states.at(-1).stale,true);
 await c.start();assert.equal(writes,1);
});
test('Disposed view ignores late responses and cannot create writes',async()=>{
 let finish,notified=0;const updates=[];const p=new Promise(r=>finish=r);
 const c=createRefundController({request:()=>p,saleId,amountMinor:100,newOperationId:()=>'',onState:s=>updates.push(s),onCommitted:()=>notified++});
 const run=c.inspect();c.dispose();const before=updates.length;finish(result('refunded'));await run;
 assert.equal(updates.length,before);assert.equal(notified,0);await c.start();assert.equal(updates.length,before);
});
test('A confirmed failure permits only a new explicit start, with a different operation ID',async()=>{
 const writes=[];let value={state:'none'};
 const {c}=controller(async b=>{if(b.action==='refund_status')return value;writes.push(b.operation_id);value=result(writes.length===1?'failed':'refunded');return value;});
 await c.inspect();await c.start();await c.inspect();assert.equal(writes.length,1);
 await c.start();assert.equal(writes.length,2);assert.notEqual(writes[0],writes[1]);
});
