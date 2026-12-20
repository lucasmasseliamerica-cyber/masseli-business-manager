import{createRequire}from"node:module";
const require=createRequire(import.meta.url),{parse}=require("@babel/parser"),traverse=require("@babel/traverse").default;
export function appSourceClosure(source,roots,overrides=[]){
 const ast=parse(source,{sourceType:"module",plugins:["jsx"]}),edges=new Map(),ignored=new Set(overrides);let program;
 const top=p=>{while(p.parentPath&&!p.parentPath.isProgram())p=p.parentPath;return p};
 traverse(ast,{Program(p){program=p.scope},ReferencedIdentifier(p){const b=p.scope.getBinding(p.node.name);if(!b||b.scope!==program)return;const owner=top(p).node.start;if(!edges.has(owner))edges.set(owner,new Set());edges.get(owner).add(p.node.name)}});
 const selected=new Map(),imports=new Map(),selectedNames=new Set();
 function add(name){if(ignored.has(name)||selectedNames.has(name))return;const binding=program.getBinding(name);if(!binding)throw Error("Unresolved app binding "+name);selectedNames.add(name);const statement=top(binding.path).node;
  if(statement.type==="ImportDeclaration"){if(!imports.has(statement))imports.set(statement,new Set());imports.get(statement).add(name);return}
  if(selected.has(statement.start))return;selected.set(statement.start,statement);for(const dependency of edges.get(statement.start)||[])add(dependency);
 }
 roots.forEach(add);
 const importSource=[...imports].map(([node,names])=>{const defaults=[],named=[];for(const specifier of node.specifiers.filter(s=>names.has(s.local.name))){if(specifier.type==="ImportDefaultSpecifier")defaults.push(specifier.local.name);else if(specifier.type==="ImportNamespaceSpecifier")defaults.push("* as "+specifier.local.name);else named.push((specifier.imported.name||specifier.imported.value)+(specifier.imported.name===specifier.local.name?"":" as "+specifier.local.name))}const clause=defaults.concat(named.length?"{"+named.join(",")+"}":[]).join(",");return"import "+clause+" from "+JSON.stringify(node.source.value)+";"});
 return{imports:importSource.join("\n"),declarations:[...selected.values()].sort((a,b)=>a.start-b.start).map(n=>source.slice(n.start,n.end)).join("\n"),names:[...selectedNames].sort()};
}
