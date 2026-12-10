import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),".."),output=path.dirname(root);
const sourceRepo="C:/Users/lucas/Documents/NEXALVO-P005-ISOLATED";
const {chromium}=await import(pathToFileURL(sourceRepo+"/node_modules/playwright/index.mjs").href);
const appFile=path.join(root,"App.jsx").replaceAll("\\","/");
const directory=path.join(output,"integration-dist");
process.chdir(root);
// This is a new production-base wiring check. It never imports or executes the case30,
// terminal, payment or previously completed browser test suites.
await build({root,configFile:false,envFile:false,publicDir:false,logLevel:"warn",
 plugins:[{name:"production-base-sales-fixture-export",enforce:"pre",transform(code,id){
  if(id.split("?")[0].replaceAll("\\","/")===appFile)return {code:code+"\nexport { SalesView };",map:null};
 }},react()],
 build:{outDir:directory,rollupOptions:{input:path.join(root,"qa/sales-release-integration-fixture/index.html")}}
});
const server=http.createServer((req,res)=>{
 try{const u=new URL(req.url,"http://127.0.0.1"),file=path.resolve(directory,"."+decodeURIComponent(u.pathname));if(!file.startsWith(directory+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 const type={".js":"text/javascript",".css":"text/css",".html":"text/html"}[path.extname(file)]||"application/octet-stream";res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store"});fs.createReadStream(file).pipe(res);}catch{res.writeHead(400);res.end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const base="http://127.0.0.1:"+server.address().port,errors=[],blocked=[],checks=[];
const browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-first-run","--disable-extensions"]});
try{
 const context=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await context.newPage();page.on("pageerror",error=>errors.push(error.message));
 await page.route("**/*",async route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();
  if(u.hostname==="images.unsplash.com")return route.fulfill({contentType:"image/jpeg",body:fs.readFileSync("C:/Users/lucas/Documents/Codex/2026-11-02/co/outputs/nexalvo-sales-pos-layout-20261210/QA_SALES_POS_LAYOUT_20261210_30/fixture-photos/coffee.jpg")});
  blocked.push(u.origin+u.pathname);return route.abort();
 });
 await page.goto(base+"/qa/sales-release-integration-fixture/index.html");
 await page.getByText("Order #3801 · In Store",{exact:true}).waitFor();
 await page.getByRole("button",{name:"New Sale",exact:true}).click();
 await page.getByRole("dialog",{name:"New Sale",exact:true}).waitFor();
 await page.locator(".pos-product").first().waitFor();
 checks.push({name:"The production Sales history opens the integrated POS through its existing New Sale action",result:"PASS"});
 assert.equal(await page.locator(".pos-product").count(),2);
 await page.getByRole("button",{name:"Add Release fixture coffee",exact:true}).getByText("$6.75",{exact:true}).waitFor();
 assert.equal(await page.getByRole("button",{name:"Add Inactive fixture product",exact:true}).count(),0);
 assert.equal(await page.locator(".pos-cart-line").count(),0);
 assert.equal(await page.locator(".pos-product img").getAttribute("src"),"https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=440&h=330&q=80");
 checks.push({name:"Production-shaped product fields bind to the catalog; inactive products stay excluded; initial cart is deliberately empty",result:"PASS"});
 const customer=page.getByRole("combobox",{name:"Customer",exact:true});assert.equal(await customer.locator("option").count(),2);
 await customer.selectOption("release-customer");assert.equal(await customer.inputValue(),"release-customer");
 await page.locator(".pos-sale-details summary").click();
 const location=page.getByRole("combobox",{name:"Location",exact:true});assert.equal(await location.locator("option").count(),2);
 await location.selectOption("release-location-2");assert.equal(await location.inputValue(),"release-location-2");
 await page.getByRole("combobox",{name:"Employee",exact:true}).selectOption("release-employee");
 assert.deepEqual(await page.getByRole("combobox",{name:"Payment Method",exact:true}).locator("option").evaluateAll(options=>options.map(option=>option.value)),["Other","Cash","Credit Card"]);
 checks.push({name:"Existing customer, active location, employee and payment-method collections remain wired through the production component props",result:"PASS"});
 await page.screenshot({path:path.join(output,"screenshots","production-base-integrated-layout.png")});
 await page.getByRole("button",{name:"Close",exact:true}).click();
 await page.getByText("Order #3801 · In Store",{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>window.__releaseWrites),0);assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
 checks.push({name:"Closing returns to existing Sales history without service requests or data mutation",result:"PASS"});
 await context.close();
 const result={result:"PASS",utc:new Date().toISOString(),case:"QA_SALES_RELEASE_20261210_31",base:"9e0b8183501519ff7c1d4112d38bdec61aeb45d9",checks,passed:checks.length,
 fixture:"New compiled production-base SalesView integration with synthetic records, not the case30 NewSaleModal suite",real_service_calls:0,real_logins:0,payments:0,production_writes:0,
 previous_layout_suite_executions:0,previous_stripe_suite_executions:0,page_errors:errors,blocked_service_requests:blocked};
 fs.writeFileSync(path.join(output,"production-integration-results.json"),JSON.stringify(result,null,2)+"\n",{flag:"wx"});console.log(JSON.stringify(result));
}catch(error){fs.writeFileSync(path.join(output,"production-integration-failure.json"),JSON.stringify({message:error.message,stack:error.stack,checks,errors,blocked},null,2));console.error(error);process.exitCode=1;}
finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
