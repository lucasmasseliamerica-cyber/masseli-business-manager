// Server-side fixture paging for controlled GETs only; mutation receipts stay untouched.
export function mockHistoryPage(body,request){
 if(request.method()!=="GET"||!Array.isArray(body))return body;
 const params=new URL(request.url()).searchParams;if(params.get("order")!=="id.asc")return body;
 const cursor=/\bid\.gt\.([0-9a-f-]+)/.exec(params.get("and")||"")?.[1]||"";
 const scope=[...params].filter(([key,value])=>/^[a-z_]+_id$/.test(key)&&value.startsWith("in.(")).map(([key,value])=>[key,new Set(value.slice(4,-1).split(","))]);
 return body.filter(row=>scope.every(([key,ids])=>ids.has(row[key]))&&(!cursor||String(row.id).toLowerCase()>cursor)).slice().sort((a,b)=>String(a.id).toLowerCase().localeCompare(String(b.id).toLowerCase())).slice(0,Number(params.get("limit")||500));
}
