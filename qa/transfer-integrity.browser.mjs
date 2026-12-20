import{appLocalApiImports}from"./app-api-imports.mjs";import{mockHistoryPage}from"./mock-history-page.mjs";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
const checkout=path.resolve(path.dirname(fileURLToPath(import.meta.url)),".."),root=path.dirname(checkout);
const require=createRequire(path.join(checkout,"package.json"));
const qaRequire=createRequire(process.env.NEXALVO_PLAYWRIGHT_PACKAGE_JSON||require.resolve("playwright/package.json"));
const {parse}=require("@babel/parser"),esbuild=require("esbuild"),{chromium}=qaRequire("playwright");
const source=fs.readFileSync(path.join(checkout,"src/App.jsx"),"utf8").replace(/\r\n/g,"\n");
const ast=parse(source,{sourceType:"module",plugins:["jsx"]});
function get(name){const n=ast.program.body.find(n=>n.id?.name===name||n.declarations?.some(d=>d.id.name===name));assert.ok(n,name);return source.slice(n.start,n.end)}
const iconImport=ast.program.body.filter(n=>n.type==="ImportDeclaration"&&n.source.value==="lucide-react").map(n=>source.slice(n.start,n.end)).join("\n");
const biz="11111111-1111-4111-8111-111111111111",item="22222222-2222-4222-8222-222222222222",from="33333333-3333-4333-8333-333333333333",to="55555555-5555-4555-8555-555555555555",actor="44444444-4444-4444-8444-444444444444";
const imports=file=>JSON.stringify(path.join(checkout,"src",file).replaceAll("\\","/"));
const runtimeApiImports=appLocalApiImports(fs.readFileSync(path.join(checkout,"src/App.jsx"),"utf8"),checkout);
const contents=[
 runtimeApiImports,
'import React,{useState,useEffect,useCallback,useMemo}from"react";import{createRoot}from"react-dom/client";',
iconImport,
'const useLanguage=()=>({translateUI:x=>x,interpolateUI:(x,a)=>x.replace(/\\{(\\d+)\\}/g,(_,i)=>a[i])});const nowISO=()=>new Date().toISOString(),uid=()=>crypto.randomUUID();const supabaseAuth={hasSession:()=>true};let _unconfirmedRpcWrite=null;const noOp=()=>{};async function supabaseFetch(p,o={}){return fetch("/mock-api"+p,{...o,headers:{"Content-Type":"application/json",...o.headers}})}',
'const Modal=({title,children,onClose})=><section role="dialog" aria-label={title}><h1>{title}</h1><button onClick={onClose}>Close modal</button>{children}</section>;const Input=p=>{const{dark,...rest}=p;return<input {...rest}/>},Select=p=>{const{dark,...rest}=p;return<select {...rest}/>},TextArea=p=>{const{dark,...rest}=p;return<textarea {...rest}/>};const Field=({label,children})=><label>{label}{React.Children.map(children,c=>React.isValidElement(c)&&[Input,Select,TextArea].includes(c.type)?React.cloneElement(c,{"aria-label":label}):c)}</label>;const PrimaryButton=p=>{const{dark,full,...rest}=p;return<button {...rest}/>};',
...["supabaseRest","inventoryTxTypeLabel","useSupabaseInventory","useSupabaseAudit","logAudit","InventoryTransferModal"].map(get),
'const biz='+JSON.stringify(biz)+',actor='+JSON.stringify(actor)+',locations=[{id:'+JSON.stringify(from)+',name:"Source45",active:true},{id:'+JSON.stringify(to)+',name:"Destination45",active:true}];const user={id:actor,name:"Synthetic owner",role:"Owner"};function Harness(){const[open,setOpen]=useState(true),[notice,setNotice]=useState("");const[inventory,,invTx,inventoryOps]=useSupabaseInventory(biz,locations,noOp,noOp);const[auditLog,setAuditLog]=useSupabaseAudit(biz,noOp,noOp);return<><button onClick={()=>setOpen(true)}>Reopen transfer</button><p role="status">{notice}</p>{inventory&&auditLog&&open&&<InventoryTransferModal dark={false} item={inventory[0]} locations={locations} inventoryOps={inventoryOps} can={()=>true} currentUser={user} auditLog={auditLog} setAuditLog={setAuditLog} onClose={()=>setOpen(false)} showToast={setNotice}/>}<pre data-testid="inventory">{JSON.stringify(inventory)}</pre><pre data-testid="ledger">{JSON.stringify(invTx)}</pre><pre data-testid="audit">{JSON.stringify(auditLog)}</pre></>};createRoot(document.getElementById("root")).render(<Harness/>);'
].join("\n");
const built=await esbuild.build({stdin:{contents,resolveDir:checkout,sourcefile:"transfer-integrity45.jsx",loader:"jsx"},bundle:true,write:false,format:"iife",platform:"browser",logLevel:"silent"});
const server=http.createServer((req,res)=>{if(req.url==="/bundle.js"){res.setHeader("Content-Type","text/javascript");res.end(built.outputFiles[0].text)}else{res.setHeader("Content-Type","text/html");res.end('<div id="root"></div><script src="/bundle.js"></script>')}});
await new Promise((resolve,reject)=>server.once("error",reject).listen(0,"127.0.0.1",resolve));
const origin="http://127.0.0.1:"+server.address().port,browser=await chromium.launch({channel:"chrome",headless:true}),contexts=[],escaped=[],checks=[];
let page;
async function setup(options={}){
 const state={qty:.057,destinationQty:0,calls:[],movements:[],audits:[],errors:[],...options};
 const context=await browser.newContext();contexts.push(context);const p=await context.newPage();p.setDefaultTimeout(7000);p.on("pageerror",e=>state.errors.push(e.message));
 await p.route("**/*",async route=>{
  const req=route.request(),u=new URL(req.url());if(u.origin!==origin){escaped.push(u.origin);return route.abort()}
  if(!u.pathname.startsWith("/mock-api/"))return route.continue();
  const reply=(body,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(mockHistoryPage(body,req))});
  if(req.method()==="GET"){
   if(state.inventoryRefreshFailure&&u.pathname.endsWith("/inventory_items")){state.inventoryRefreshFailure=false;return reply({message:"synthetic inventory refresh failure"},500)}
   if(state.auditRefreshFailure&&u.pathname.endsWith("/audit_logs")){state.auditRefreshFailure=false;return reply({message:"synthetic audit refresh failure"},500)}
   if(u.pathname.endsWith("/inventory_items"))return reply([{id:item,business_id:biz,name:"Transfer45 item",unit:"Liters",active:state.active!==false,updated_at:"2026-12-19T00:00:00Z"}]);
   if(u.pathname.includes("inventory_stock"))return reply([{id:"88888888-8888-4888-8888-888888888881",inventory_item_id:item,location_id:from,qty:state.qty,avg_cost_per_unit:.2},{id:"88888888-8888-4888-8888-888888888882",inventory_item_id:item,location_id:to,qty:state.destinationQty,avg_cost_per_unit:.2}]);
   if(u.pathname.includes("inventory_transactions"))return reply(state.movements);
   if(u.pathname.endsWith("/audit_logs"))return reply(state.audits);
   throw new Error("Unexpected read "+u.pathname);
  }
  const fn=u.pathname.split("/").pop(),args=req.postDataJSON();state.calls.push({fn,args});
  if(fn==="fn_transfer_inventory"){
   assert.deepEqual(args,{p_business_id:biz,p_inventory_item_id:item,p_from_location_id:from,p_to_location_id:to,p_qty:.019,p_notes:"receipt45"});
   state.qty=Number((state.qty-args.p_qty).toFixed(3));state.destinationQty=Number((state.destinationQty+args.p_qty).toFixed(3));
   const row={id:crypto.randomUUID(),business_id:biz,inventory_item_id:item,location_id:from,type:"TRANSFER_OUT",unit:"Liters",qty_change:-args.p_qty,unit_cost:.2,total_cost:0,created_at:new Date().toISOString()};
   state.movements.unshift({...row,id:crypto.randomUUID(),location_id:to,type:"TRANSFER_IN",qty_change:args.p_qty,related_transaction_id:row.id},row);
   if(state.stockResponse==="lost")return route.abort("connectionreset");
   if(state.stockResponse==="503")return reply({},503);
   if(state.stockResponse==="truncated")return route.fulfill({status:200,contentType:"application/json",body:'{"id":'});
   if(state.stockResponse==="wrong")return reply({...row,business_id:item});
   if(state.stockResponse==="refresh")state.inventoryRefreshFailure=true;
   return reply(row);
  }
  assert.equal(fn,"fn_write_audit");
  assert.equal(args.p_action,"Stock Transferred");
  assert.equal(args.p_details,"Transfer45 item 0.019 Liters · Source45 → Destination45 · receipt45");
  const row={id:crypto.randomUUID(),business_id:biz,user_id:actor,action:(state.prefix?"Client: ":"")+args.p_action,details:args.p_details,occurred_at:new Date().toISOString(),user_name_snapshot:"Synthetic owner",role_snapshot:"Owner"};
  state.audits.unshift(row);
  if(state.auditResponse==="503")return reply({},503);
  if(state.auditResponse==="wrong")return reply({...row,user_id:item});
  if(state.auditResponse==="truncated")return route.fulfill({status:200,contentType:"application/json",body:'{"id":'});
  if(state.auditResponse==="refresh")state.auditRefreshFailure=true;
  return reply(row);
 });
 await p.goto(origin);await p.getByRole("dialog").waitFor();await p.getByTestId("audit").filter({hasText:"[]"}).waitFor();
 return{p,state};
}
async function submit(p,qty="0.019"){await p.getByLabel("Quantity (Liters) - available 0.057",{exact:true}).fill(qty);await p.getByLabel("Notes",{exact:true}).fill("receipt45");await p.getByRole("button",{name:"Transfer Stock",exact:true}).click()}
function checkCalls(s,stock,audit){assert.equal(s.calls.filter(c=>c.fn==="fn_transfer_inventory").length,stock);assert.equal(s.calls.filter(c=>c.fn==="fn_write_audit").length,audit);assert.deepEqual(s.errors,[])}
try{
 for(const prefix of[false,true]){
  let{p,state}=await setup({prefix});page=p;await submit(p);
  await p.getByRole("status").filter({hasText:/^Stock transferred$/}).waitFor();
  assert.equal(await p.getByRole("dialog").count(),0);checkCalls(state,1,1);
  assert.equal(state.movements.length,2);assert.equal(state.movements[0].related_transaction_id,state.movements[1].id);
  assert.equal(state.qty,.038);assert.equal(state.destinationQty,.019);
  assert.deepEqual(state.calls.map(c=>c.fn),["fn_transfer_inventory","fn_write_audit"]);
  checks.push("actual transfer and audit hooks confirm one linked pair and one "+(prefix?"TEST-prefixed":"production-legacy")+" audit receipt");
 }
 for(const stockResponse of["lost","503","truncated","wrong"]){
  const{p,state}=await setup({stockResponse});page=p;await submit(p);
  await p.getByRole("alert").filter({hasText:/stock operation result is unknown/}).waitFor();
  assert.equal(await p.getByRole("button",{name:"Refresh required",exact:true}).isDisabled(),true);checkCalls(state,1,0);
  await p.getByRole("button",{name:"Close modal",exact:true}).click();await p.getByRole("button",{name:"Reopen transfer",exact:true}).click();await submit(p);
  await p.getByRole("alert").filter({hasText:/previous operation could not be confirmed/}).waitFor();checkCalls(state,1,0);
  checks.push(stockResponse+": actual transfer form freezes uncertainty, skips audit and blocks another send after reopening");
 }
 {const{p,state}=await setup({stockResponse:"refresh"});page=p;await submit(p);
  await p.getByRole("status").filter({hasText:"transfer was recorded, but the screen could not refresh"}).waitFor();
  assert.equal(await p.getByRole("dialog").count(),0);checkCalls(state,1,1);
  checks.push("confirmed transfer with failed inventory reload still appends one audit and warns without resending stock");
 }
 for(const auditResponse of["503","wrong","truncated","refresh"]){
  const{p,state}=await setup({auditResponse});page=p;await submit(p);
  await p.getByRole("status").filter({hasText:"Stock transferred, but its audit entry could not be confirmed"}).waitFor();
  assert.equal(await p.getByRole("dialog").count(),0);checkCalls(state,1,1);
  checks.push(auditResponse+": saved transfer with unconfirmed audit closes with a specific warning and never replays stock");
 }
 {const{p,state}=await setup();page=p;await submit(p,"0.0001");
  await p.getByRole("alert").filter({hasText:"Stock quantities support up to 3 decimal places."}).waitFor();checkCalls(state,0,0);
  await p.getByLabel("Quantity (Liters) - available 0.057",{exact:true}).fill("0.019");await p.getByLabel("To Location",{exact:true}).selectOption(from);
  await p.getByRole("button",{name:"Transfer Stock",exact:true}).click();await p.getByRole("alert").filter({hasText:"Select different active source and destination locations."}).waitFor();checkCalls(state,0,0);
  checks.push("transfer-specific precision and same-location rejection stay local before either write");
 }
 {const{p,state}=await setup({active:false});page=p;await submit(p);await p.getByRole("alert").filter({hasText:"Select an active inventory item."}).waitFor();checkCalls(state,0,0);
  checks.push("archived inventory is rejected before transfer and audit");
 }
 assert.deepEqual(escaped,[]);
 const previous=spawnSync("git",["show","3d0d9e4b1adb063ce35e5aeb7bb8ee7489c9a2c3:src/App.jsx"],{cwd:checkout,encoding:"utf8",windowsHide:true});assert.equal(previous.status,0);
 const base=previous.stdout.replace(/\r\n/g,"\n"),baseAst=parse(base,{sourceType:"module",plugins:["jsx"]}),changed=new Set(["logAudit","InventoryTransferModal","InventoryView","useSupabaseAudit"]);let preserved=0;
 for(const n of baseAst.program.body)if(n.type==="FunctionDeclaration"&&!changed.has(n.id.name)){assert.equal(get(n.id.name),base.slice(n.start,n.end),n.id.name);preserved++}
 const accepted=JSON.parse(fs.readFileSync(path.join(root,"accepted-transfer-ui-source45.json"),"utf8"));
 assert.equal(get("logAudit"),accepted.functions.logAudit.source);
 const report={result:"PASS",new_browser_checks:checks,untargeted_functions_preserved:preserved,historical_log_audit_reused_exactly:true,external_requests:escaped.length,real_business_writes:0,historical_c1_c2_cycles_repeated:0};
 fs.writeFileSync(path.join(root,"new-transfer-browser45.json"),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}catch(e){fs.writeFileSync(path.join(root,"transfer-browser-diagnostic45.json"),JSON.stringify({error:e.message,body:page?await page.locator("body").innerText().catch(()=>""):""},null,2));throw e}
finally{for(const c of contexts)await c.close();await browser.close();await new Promise(r=>server.close(r))}
