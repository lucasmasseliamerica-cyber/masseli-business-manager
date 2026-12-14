import test from 'node:test';import assert from 'node:assert/strict';
import {prepareTerminalRefundReceipt} from '../../src/terminalRefundReceipt.mjs';
const sale=Object.freeze({id:'sale-fixture',orderNo:35,total:1,paymentMethod:'Stripe Terminal'});
const refund=Object.freeze({state:'refunded',committed:true,sale_id:sale.id,amount_minor:100,currency:'usd',refund_id:'re_Fixture35',refunded_at:'2026-12-14T12:00:00Z'});
test('Receipt renders original amount, order and Stripe reference without mutating records',()=>{
 const before=JSON.stringify({sale,refund});
 const r=prepareTerminalRefundReceipt({sale,refund,businessName:'<script>unsafe</script>',language:'en-US'});
 assert.equal(r.title,'Refund receipt');assert(r.html.includes('$1.00'));assert(r.html.includes('#35'));assert(r.html.includes('re_Fixture35'));
 assert(!r.html.includes('<script>'));assert(r.html.includes('&lt;script&gt;'));assert.equal(JSON.stringify({sale,refund}),before);
});
test('A pending, uncommitted or mismatched refund cannot produce a confirmed receipt',()=>{
 for(const patch of [{state:'verifying'},{committed:false},{amount_minor:99},{sale_id:'another-sale'},{refund_id:'not-a-refund'}]){
  assert.throws(()=>prepareTerminalRefundReceipt({sale,refund:{...refund,...patch}}),/TERMINAL_REFUND_RECEIPT_UNCONFIRMED/);
 }
});
test('Portuguese labels and USD formatting are preserved in the receipt',()=>{
 const r=prepareTerminalRefundReceipt({sale,refund,language:'pt-BR',labels:{title:'Comprovante de estorno',amount:'Valor estornado'}});
 assert.equal(r.title,'Comprovante de estorno');assert(r.html.includes('Valor estornado'));assert(r.html.includes('1,00'));
});
