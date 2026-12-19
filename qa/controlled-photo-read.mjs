const UUID="[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PATH=new RegExp("^("+UUID+")/("+UUID+")/"+UUID+"\\.(png|jpg|jpeg|webp)$","i");
const BUCKET="nexalvo-product-images",PREFIX="storage://"+BUCKET+"/";
export function referencedPhotoPaths(rows,businessId) {
  const paths=new Set();
  for(const row of Array.isArray(rows)?rows:[]) {
    if(row?.business_id!==businessId||typeof row.image_url!=="string"||!row.image_url.startsWith(PREFIX))continue;
    const path=row.image_url.slice(PREFIX.length),match=PATH.exec(path);
    if(match&&match[1]===businessId&&match[2]===row.id)paths.add(path);
  }
  return paths;
}
// For the local controlled test dispatcher only. This classifies the application's read-only
// batch signing request before the separate business-write budget. Server Auth/RLS stays active.
export function isScopedPhotoRead(request,{projectOrigin,businessId,profileVerified=false,allowedPaths=new Set()}) {
  let url;try{url=new URL(request.url)}catch{return false}
  if(!profileVerified||request.method!=="POST"||url.origin!==projectOrigin||url.pathname!=="/storage/v1/object/sign/"+BUCKET||url.search)return false;
  const body=request.body;
  if(!body||Array.isArray(body)||typeof body!=="object"||Object.keys(body).some(k=>!["expiresIn","paths"].includes(k))||
     !Number.isInteger(body.expiresIn)||body.expiresIn<1||body.expiresIn>600||!Array.isArray(body.paths)||
     !body.paths.length||body.paths.length>allowedPaths.size||new Set(body.paths).size!==body.paths.length)return false;
  return body.paths.every(path=>{const match=typeof path==="string"?PATH.exec(path):null;return !!match&&match[1]===businessId&&allowedPaths.has(path)});
}
