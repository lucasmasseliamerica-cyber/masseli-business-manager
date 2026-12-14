import test from 'node:test';
import assert from 'node:assert/strict';
import { configuredTerminalLimit } from '../../supabase/functions/_shared/terminal-live-limits.mjs';
import { parseTerminalRequest, createTerminalService } from '../../supabase/functions/_shared/terminal-live-service.mjs';
import { newTerminalAttempt } from '../../supabase/functions/_shared/terminal-live-online-core.mjs';
const business='10000000-0000-4000-8000-000000000001',actor='20000000-0000-4000-8000-000000000001';
const location='30000000-0000-4000-8000-000000000001',account='acct_1RChJIAxUgIf3rQ1';
const request=amount=>({action:'start',location_id:location,operation_id:'50000000-0000-4000-8000-000000000001',
 sale_id:'40000000-0000-4000-8000-000000000001',items:[{product_id:'60000000-0000-4000-8000-000000000001',qty:1}],
 channel:'Retail',fulfillment_status:'Completed',discount_minor:0,expected_amount_minor:amount});
test('Missing setting keeps the USD 2 pilot; malformed and above-USD-500 limits fail closed',()=>{
 assert.equal(configuredTerminalLimit(undefined),200);assert.equal(configuredTerminalLimit(null),200);
 assert.equal(configuredTerminalLimit('50000'),50000);
 for(const v of ['', 'NaN', 'Infinity', '-1', '49', '50001','50000.5',' 50000'])assert.equal(configuredTerminalLimit(v),null);
});
test('Protocol and domain accept USD 500 exactly and reject a cent above it',()=>{
 assert.equal(parseTerminalRequest(request(50000)).expected_amount_minor,50000);
 assert.throws(()=>parseTerminalRequest(request(50001)),/TERMINAL_REQUEST_INVALID/);
 const a={businessId:business,saleId:request(1).sale_id,operationId:request(1).operation_id,readerId:'tmr_Fixture',
  stripeAccountId:account,currency:'usd',amountMinor:50000};
 assert.equal(newTerminalAttempt(a).amountMinor,50000);
 assert.throws(()=>newTerminalAttempt({...a,amountMinor:50001}),/TERMINAL_INVALID_AMOUNT/);
});
test('The server pilot limit blocks USD 500 before any reservation or provider dispatch',async()=>{
 let reserves=0,reads=0;
 const binding={business_id:business,stripe_account_id:account,reader_id:'tmr_Fixture',max_amount_minor:50000};
 const db={context:async(a,l,op)=>op?{attempt:null}:{binding,pending:[]},reserve:async()=>{reserves++;}};
 const stripe={readiness:async()=>{reads++;}};
 for(const maxAmountMinor of [200,null,50001]){
  const service=createTerminalService({db,stripe,allowCharges:true,maxAmountMinor});
  await assert.rejects(service.execute(actor,request(50000)),maxAmountMinor===200?/TERMINAL_AMOUNT_LIMIT/:/TERMINAL_AMOUNT_LIMIT_NOT_CONFIGURED/);
 }
 assert.equal(reserves,0);assert.equal(reads,0);
});
test('An explicit USD 500 server limit reaches only the reservation boundary after fresh readiness',async()=>{
 let reserves=0,reads=0;
 const binding={business_id:business,stripe_account_id:account,reader_id:'tmr_Fixture',max_amount_minor:50000};
 const db={context:async(a,l,op)=>op?{attempt:null}:{binding,pending:[]},reserve:async()=>{reserves++;throw Error('TEST_RESERVATION_BOUNDARY');}};
 const stripe={readiness:async()=>{reads++;return {checkedAt:Date.now(),stripeAccountId:account,readerId:binding.reader_id,
  readerStatus:'online',readerBusy:false,network:'wifi',modelSupportsNetwork:true,livemode:true,offlineEnabled:false,backendStripeAuthenticated:true};}};
 const service=createTerminalService({db,stripe,allowCharges:true,maxAmountMinor:50000});
 await assert.rejects(service.execute(actor,request(50000)),/TEST_RESERVATION_BOUNDARY/);
 assert.equal(reserves,1);assert.equal(reads,1);
});
