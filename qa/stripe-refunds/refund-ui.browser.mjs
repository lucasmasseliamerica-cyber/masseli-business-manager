// New SaleDetail refund controls using the actual component and request function, with synthetic transports.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const evidence=path.resolve(root,'..');
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.NEXALVO_REFUND_PLAYWRIGHT_MODULE||'playwright');
const source=fs.readFileSync(path.join(root,'src/App.jsx'),'utf8');
const component=source.slice(source.indexOf('function SaleDetailModal('),source.indexOf('\nfunction NewSaleCustomerCreate('));
assert(component.startsWith('function SaleDetailModal('));assert(component.includes('createRefundController'));
const request=source.slice(source.indexOf('async function requestTerminalPayment('),source.indexOf('\nconst terminalClosed'));
assert(request.includes('TERMINAL_LIVE_REFUNDS_UI_DISABLED'));
const hook=source.slice(source.indexOf('const terminalClosed'),source.indexOf('// Thin wrapper over PostgREST'));
assert(hook.includes('function useStripeTerminalCheckout'));
const generated=path.join(root,'qa/stripe-refunds/.refund-ui.generated.jsx');
const fixture=`
import React,{useState,useEffect,useRef,useMemo,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import {LanguageProvider,useLanguage,currentLanguage} from '../../src/i18n.jsx';
import {createRefundController} from '../../src/terminalRefundClient.mjs';
import {prepareTerminalRefundReceipt} from '../../src/terminalRefundReceipt.mjs';
import {Receipt,ScrollText,Wallet,Check,Undo2} from 'lucide-react';
const query=new URLSearchParams(location.search);
localStorage.setItem('nexalvo.ui.language.v1',query.get('lang')||'en');
const STRIPE_TERMINAL_LIVE_SCOPE=true,STRIPE_TERMINAL_UI_ENABLED=['payment-state','refunded-payment'].includes(query.get('scenario'));
const STRIPE_TERMINAL_UNAVAILABLE='Reader unavailable';
const STRIPE_TERMINAL_REFUNDS_UI_ENABLED=query.get('enabled')!=='false';
const SUPABASE_URL='https://fixture-refund.invalid',SUPABASE_ANON_KEY='fixture-public';
const _supabaseSession={accessToken:'fixture-token'},ensureFreshSession=async()=>{};
const supabaseAuth={hasSession:()=>true},newDbId=()=>crypto.randomUUID();
const sale={id:'40000000-0000-4000-8000-000000000001',orderNo:35,status:'completed',date:'2026-12-14T12:00:00Z',
 paymentMethod:'Stripe Terminal',fulfillmentStatus:'Completed',items:[{name:'Synthetic item',qty:1,unitPrice:1}],subtotal:1,discount:0,tax:0,total:1,locationId:'fixture-location',channel:'Retail'};
window.fixture={writes:0,checks:0,manualReversals:0,refreshes:0,record:null,toasts:[]};
const f=window.fixture;
window.fetch=async(url,init)=>{
 if(url!==SUPABASE_URL+'/functions/v1/terminal-live-payment')throw Error('Unexpected network');
 const b=JSON.parse(init.body);
 if(b.action==='readiness')return new Response(JSON.stringify({ready:true,pending:[],max_amount_minor:200}),{status:200});
 if(b.action==='start'){f.paymentWrites=(f.paymentWrites||0)+1;f.paymentOperation=b.operation_id;return new Response(JSON.stringify({operation_id:b.operation_id,sale_id:b.sale_id,state:query.get('scenario')==='refunded-payment'?'verifying':'creation_rejected',refund_pending:query.get('scenario')==='refunded-payment',currency:'usd',amount_minor:100,can_cancel:false}),{status:200});}
 if(b.action==='status')return new Response(JSON.stringify({operation_id:f.paymentOperation,sale_id:sale.id,state:'refunded',refund_pending:false,refunded_at:'2026-12-14T12:00:00Z',currency:'usd',amount_minor:100,can_cancel:false}),{status:200});
 if(b.action==='refund_start'){
  f.writes++;f.record={state:query.get('mode')==='pending'?'verifying':'refunded',sale_id:sale.id,operation_id:b.operation_id,
   amount_minor:100,currency:'usd',refund_id:'re_FixtureUi35',committed:query.get('mode')!=='pending'};
  if(query.get('mode')==='lost')throw Error('Synthetic lost response');
 }else if(b.action==='refund_status'){f.checks++;}
 else throw Error('Unexpected financial operation');
 return new Response(JSON.stringify(f.record||{state:'none'}),{status:200,headers:{'content-type':'application/json'}});
};
${request}
${hook}
f.forceStart=()=>requestTerminalPayment({action:'refund_start',sale_id:sale.id,operation_id:newDbId(),restock_confirmed:true});
const CARD_PAYMENT_METHODS=["Credit Card","Debit Card"];
const C={surfaceDark:'#221336',bgLight:'#f5f2fa',borderDark:'#3a2456',borderLight:'#e4dcf2',textMutedDark:'#b6a6d1',textMutedLight:'#6b5c85',white:'#fff',black:'#000'};
const fmtMoney=n=>'$'+Number(n).toFixed(2),dateStr=()=> 'Dec 14',timeStr=()=> '12:00',locationLabel=()=> 'Fixture store';
const nextFulfillmentStatus=()=> 'Completed',FULFILLMENT_TONE={Completed:'good'},ORDER_STATUS_META={Completed:{label:'Completed'}};
const getPaymentStatus=()=> 'paid';
const GhostButton=({children,onClick,disabled,style})=><button disabled={disabled} onClick={onClick} style={style}>{children}</button>;
const PrimaryButton=GhostButton,Row=({label,value})=><div>{label}: {value}</div>,Badge=({children})=><span>{children}</span>;
const Modal=({title,children})=><main role="dialog" aria-label={title}><h1>{title}</h1>{children}</main>;
const ConfirmDialog=({title,message,confirmLabel,onConfirm,onCancel})=><section role="alertdialog"><h2>{title}</h2><p>{message}</p><button onClick={onConfirm}>{confirmLabel}</button><button onClick={onCancel}>Back</button></section>;
const PrintPreviewModal=({title})=><section role="alertdialog">{title}</section>;
const printingService={prepareCustomerReceipt:()=>({title:'Customer receipt'}),prepareKitchenTicket:()=>({title:'Kitchen ticket'}),preparePaymentReceipt:()=>({title:'Payment receipt'})};
${component}
const refresh=async()=>{f.refreshes++;};
const props={dark:false,sale,onClose:()=>{},products:[],inventory:[],setInventory:()=>{},sales:[sale],
 persistSales:async()=>{f.manualReversals++;},cashTx:[],persistCash:()=>{},invTx:[],setInvTx:()=>{},locations:[],employees:[],customers:[],settings:{},
 loyaltyTransactions:[],setLoyaltyTransactions:()=>{},reloadLoyalty:refresh,businessAlerts:[],setBusinessAlerts:()=>{},currentUser:{id:'fixture-owner'},
 can:p=>p!=='reverseSales'||query.get('role')!=='denied',auditLog:[],setAuditLog:()=>{},showToast:m=>f.toasts.push(m),reportLoadError:()=>{},reloadInventory:refresh,reloadSales:refresh,reloadCash:refresh};
function PaymentProbe(){
 const checkout=useStripeTerminalCheckout({enabled:true,businessId:'10000000-0000-4000-8000-000000000001',locationId:'30000000-0000-4000-8000-000000000001',onApproved:()=>{f.approved=(f.approved||0)+1;}});
 return <div><output data-testid="card-limit">{checkout.maxAmountMinor}</output><p>{checkout.message}</p><output data-testid="refund-pending">{String(!!checkout.attempt?.refund_pending)}</output><button onClick={()=>checkout.run('inspect')}>Check payment</button><button disabled={!checkout.ready||checkout.busy} onClick={()=>checkout.run('start',{action:'start',location_id:'30000000-0000-4000-8000-000000000001',operation_id:newDbId(),sale_id:sale.id})}>Start payment</button></div>;
}
createRoot(document.getElementById('root')).render(<React.StrictMode><LanguageProvider>{['payment-state','refunded-payment'].includes(query.get('scenario'))?<PaymentProbe/>:<SaleDetailModal {...props}/>}</LanguageProvider></React.StrictMode>);
`;
fs.writeFileSync(generated,fixture);
let server,browser,lastPage;
const checks=[];
try{
 server=await createServer({root,configFile:false,optimizeDeps:{entries:['qa/stripe-refunds/.refund-ui.generated.jsx']},
  plugins:[react(),{name:'refund-fixture',configureServer(srv){
   srv.middlewares.use('/__refund-fixture',async(req,res,next)=>{try{
    res.setHeader('Content-Type','text/html');
    res.end(await srv.transformIndexHtml('/__refund-fixture','<div id="root"></div><script type="module" src="/qa/stripe-refunds/.refund-ui.generated.jsx"></script>'));
   }catch(error){next(error);}});
  }}],server:{host:'127.0.0.1',port:0,strictPort:true}});
 await server.listen();const port=server.httpServer.address().port,base='http://127.0.0.1:'+port+'/__refund-fixture';
 browser=await chromium.launch({headless:true,executablePath:process.env.NEXALVO_REFUND_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const open=async qs=>{
  const page=await browser.newPage();lastPage=page;page.on('pageerror',e=>{checks.push({browser_error:e.message});console.log(JSON.stringify({browser_error:e.message}));});
  await page.goto(base+'?'+qs);
  await page.getByRole('button',{name:qs.includes('lang=pt-BR')?'Verificar estorno':'Check refund',exact:true}).waitFor({timeout:10000});
  return page;
 };
 if(process.argv[2]==='payment-state'){
  const page=await browser.newPage();lastPage=page;
  await page.goto(base+'?lang=en&scenario=payment-state');
  await page.getByRole('button',{name:'Start payment',exact:true}).click();
  await page.getByText('Payment was not created. Check the reader before trying again.',{exact:true}).waitFor();
  assert.equal(await page.getByTestId('card-limit').innerText(),'200');
  assert.equal(await page.evaluate(()=>fixture.paymentWrites),1);
  assert.equal(await page.evaluate(()=>fixture.approved||0),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('nexalvo.terminal.live.operation.v1:10000000-0000-4000-8000-000000000001:30000000-0000-4000-8000-000000000001')),null);
  fs.writeFileSync(path.join(evidence,'payment-state-ui-results.json'),JSON.stringify({passed:1,failed:0,synthetic_only:true,pilot_limit_minor:200,creation_rejected_closed_without_retry:true},null,2));
  console.log(JSON.stringify({passed:1,failed:0,scenario:'current backend creation rejection and server pilot limit'}));await page.close();
 }else if(process.argv[2]==='refunded-payment'){
  const page=await browser.newPage();lastPage=page;await page.goto(base+'?lang=en&scenario=refunded-payment');
  await page.getByRole('button',{name:'Start payment',exact:true}).click();
  await page.getByTestId('refund-pending').getByText('true',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Check payment',exact:true}).click();
  await page.getByText('This payment was refunded.',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>fixture.paymentWrites),1);assert.equal(await page.evaluate(()=>fixture.approved||0),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('nexalvo.terminal.live.operation.v1:10000000-0000-4000-8000-000000000001:30000000-0000-4000-8000-000000000001')),null);
  fs.writeFileSync(path.join(evidence,'refunded-payment-ui-results.json'),JSON.stringify({passed:1,failed:0,synthetic_only:true,refunded_payment_not_approved:true},null,2));
  console.log(JSON.stringify({passed:1,failed:0,scenario:'old payment pointer observes pending and confirmed refund'}));await page.close();
 }else if(process.argv[2]==='receipt'){
  const page=await open('lang=en&mode=success');lastPage=page;
  await page.getByRole('button',{name:'Refund full amount',exact:true}).click();
  await page.getByRole('alertdialog').getByRole('button',{name:'Refund full amount',exact:true}).click();
  await page.getByText('Refund confirmed',{exact:true}).waitFor();
  const before=await page.evaluate(()=>({writes:fixture.writes,checks:fixture.checks}));
  await page.getByRole('button',{name:'Refund receipt',exact:true}).click();
  await page.getByRole('alertdialog').getByText('Refund receipt',{exact:true}).waitFor();
  const after=await page.evaluate(()=>({writes:fixture.writes,checks:fixture.checks}));
  assert.deepEqual(after,before);assert.equal(after.writes,1);
  fs.writeFileSync(path.join(evidence,'refund-receipt-ui-results.json'),JSON.stringify({passed:1,failed:0,receipt_reprint_has_no_provider_calls:true,synthetic_only:true},null,2));
  console.log(JSON.stringify({passed:1,failed:0,scenario:'read-only refund receipt'}));await page.close();
 }else{
 let page=await open('lang=en&mode=pending');
 await page.getByRole('button',{name:'Refund full amount',exact:true}).click();
 await page.getByRole('alertdialog').getByRole('heading',{name:'Refund $1.00 to the original card?',exact:true}).waitFor();
 await page.getByRole('alertdialog').getByText(/Confirm all items are returned to inventory/).waitFor();
 await page.getByRole('alertdialog').getByRole('button',{name:'Refund full amount',exact:true}).click();
 await page.getByText('Verifying refund',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>fixture.writes),1);
 assert.equal(await page.getByRole('button',{name:'Refund full amount',exact:true}).isDisabled(),true);
 await page.evaluate(()=>{fixture.record.state='refunded';fixture.record.committed=true;});
 await page.getByRole('button',{name:'Check refund',exact:true}).click();
 await page.getByText('Refund confirmed',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>fixture.manualReversals),0);assert.equal(await page.evaluate(()=>fixture.refreshes),4);
 await page.screenshot({path:path.join(evidence,'refund-ui-en.png'),fullPage:true});await page.close();checks.push({scenario:'EN confirm/pending/reconcile',passed:true});

 page=await open('lang=pt-BR&mode=lost');
 await page.getByRole('button',{name:'Estornar valor integral',exact:true}).click();
 await page.getByRole('alertdialog').getByRole('heading',{name:'Estornar $1.00 para o cartão original?',exact:true}).waitFor();
 await page.getByRole('alertdialog').getByRole('button',{name:'Estornar valor integral',exact:true}).click();
 await page.getByText('Verificando estorno',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Verificar estorno',exact:true}).click();
 await page.getByText('Estorno confirmado',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>fixture.writes),1);assert.equal(await page.evaluate(()=>fixture.manualReversals),0);
 await page.screenshot({path:path.join(evidence,'refund-ui-pt.png'),fullPage:true});await page.close();checks.push({scenario:'PT lost response/reconcile',passed:true});

 page=await open('lang=en&enabled=false');
 assert.equal(await page.getByRole('button',{name:'Refund full amount',exact:true}).isDisabled(),true);
 assert.equal(await page.evaluate(async()=>{try{await fixture.forceStart();return false;}catch(e){return e.message==='TERMINAL_LIVE_REFUNDS_UI_DISABLED';}}),true);
 assert.equal(await page.evaluate(()=>fixture.writes),0);await page.close();checks.push({scenario:'disabled feature gate',passed:true});

 page=await browser.newPage();await page.goto(base+'?lang=en&role=denied');
 await page.getByText("You don't have permission to reverse sales.",{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Refund full amount',exact:true}).count(),0);
 assert.equal(await page.evaluate(()=>fixture.writes),0);await page.close();checks.push({scenario:'permission denied UI',passed:true});
 assert.equal(checks.some(x=>x.browser_error),false,JSON.stringify(checks));
 fs.writeFileSync(path.join(evidence,'refund-ui-results.json'),JSON.stringify({passed:4,failed:0,checks,synthetic_only:true,production_login:false},null,2));
 console.log(JSON.stringify({passed:4,failed:0,checks}));
 }
}catch(error){
 const failure={error:error.message,checks,body:lastPage&&!lastPage.isClosed()?await lastPage.locator('body').innerText().catch(()=>null):null};
 fs.writeFileSync(path.join(evidence,'refund-ui-failure.json'),JSON.stringify(failure,null,2));
 console.log(JSON.stringify({error:error.message,checks,body:failure.body?.slice(0,1500)}));throw error;
}finally{
 await browser?.close();await server?.close();if(fs.existsSync(generated))fs.unlinkSync(generated);
}