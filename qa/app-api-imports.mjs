import path from"node:path";import{createRequire}from"node:module";
const require=createRequire(import.meta.url),{parse}=require("@babel/parser");
export function appLocalApiImports(source,checkout){
 return parse(source,{sourceType:"module",plugins:["jsx"]}).program.body.filter(n=>n.type==="ImportDeclaration"&&/^\.\/(?:historyReads|cashOperations|stockOperations|creationRequests|inventoryCatalog)\.js$/.test(n.source.value)).map(n=>"import {"+n.specifiers.map(s=>s.imported.name+(s.local.name===s.imported.name?"":" as "+s.local.name)).join(",")+"} from "+JSON.stringify(path.join(checkout,"src",n.source.value).replaceAll("\\","/"))+";").join("\n");
}
