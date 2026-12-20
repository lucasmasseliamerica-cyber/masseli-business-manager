const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMIT=100000,PAGE_SIZE=500;
const failed=()=>new Error("The complete history could not be confirmed. Refresh before using totals.");
function compare(order){
 const fields=(order||"").split(",").filter(Boolean).map(part=>{const m=/^([a-z_][a-z0-9_]*)(?:\.(asc|desc))?(?:\.(nullsfirst|nullslast))?$/.exec(part);if(!m)throw failed();return{key:m[1],desc:m[2]==="desc",nullFirst:m[3]?m[3]==="nullsfirst":m[2]==="desc"}});
 return(a,b)=>{for(const f of fields){const x=a[f.key],y=b[f.key];if(x===y)continue;if(x==null)return f.nullFirst?-1:1;if(y==null)return f.nullFirst?1:-1;const n=x<y?-1:x>y?1:0;if(n)return f.desc?-n:n}return a.id.toLowerCase().localeCompare(b.id.toLowerCase())};
}
export async function readCompleteCollection(query,readPage,{maxRows=LIMIT}={}){
 const original=new URLSearchParams(query),sort=compare(original.get("order")),base=new URLSearchParams(original);base.delete("limit");base.delete("offset");base.set("order","id.asc");base.set("limit",String(PAGE_SIZE));
 const rows=[];let cursor="";
 for(;;){
  const pageQuery=new URLSearchParams(base);
  if(cursor){const and=pageQuery.getAll("and").map(value=>{if(!value.startsWith("(")||!value.endsWith(")"))throw failed();return value.slice(1,-1)});pageQuery.delete("and");pageQuery.set("and","("+and.concat("id.gt."+cursor).join(",")+")")}
  const page=await readPage(pageQuery.toString());if(!Array.isArray(page))throw failed();if(!page.length)return rows.sort(sort);
  for(const row of page){if(!row||!UUID.test(row.id||""))throw failed();const id=row.id.toLowerCase();if(id<=cursor)throw failed();cursor=id;rows.push(row);if(rows.length>maxRows)throw new Error("This history is larger than the screen can safely display.")}
  // A shorter page can be the server's own row cap. Only an empty next page proves completion.
 }
}
export async function readRelatedCollection(column,ids,query,readPage,{chunkSize=50,maxRows=LIMIT}={}){
 if(!/^[a-z_][a-z0-9_]*$/.test(column)||!Array.isArray(ids)||ids.some(id=>!UUID.test(id||""))||!Number.isInteger(chunkSize)||chunkSize<1||chunkSize>50)throw failed();
 const parents=[...new Set(ids.map(id=>id.toLowerCase()))],rows=[],seen=new Set(),sort=compare(new URLSearchParams(query).get("order"));
 for(let offset=0;offset<parents.length;offset+=chunkSize){
  const chunk=parents.slice(offset,offset+chunkSize),allowed=new Set(chunk),params=new URLSearchParams(query);params.set(column,"in.("+chunk.join(",")+")");
  const page=await readCompleteCollection(params.toString(),readPage,{maxRows:maxRows-rows.length});
  for(const row of page){if(!allowed.has(String(row[column]||"").toLowerCase())||seen.has(row.id.toLowerCase()))throw failed();seen.add(row.id.toLowerCase());rows.push(row)}
 }
 return rows.sort(sort);
}
