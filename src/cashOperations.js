const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CASH_RPCS=new Set(["fn_open_cash_register","fn_record_cash_movement","fn_close_cash_register"]);
const MOVEMENTS={addition:["income","Cash Addition"],withdrawal:["expense","Cash Withdrawal"],drop:["expense","Cash Drop / Safe Drop"]};
const finite=value=>value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value));
const cents=value=>Math.round(Number(value)*100);
const date=value=>typeof value==="string"&&Number.isFinite(Date.parse(value));
export const isCashRpc=name=>CASH_RPCS.has(name);
export function parseCashAmount(value,{allowZero=false}={}){
 const text=String(value??"").trim(),parts=/^(\d+)(?:\.(\d+))?$/.exec(text),n=Number(text);
 if(!text||!parts||!Number.isFinite(n)||n<0||(parts[2]||"").replace(/0+$/,"").length>2)throw Error("Enter a cash amount using at most 2 decimal places.");
 if(n>99999999.99)throw Error("Cash amount exceeds the supported range.");
 if(!allowZero&&n===0)throw Error("Amount must be greater than zero.");
 return n;
}
export function validCashReceipt(name,row,args,{businessId,locationId}={}){
 if(!isCashRpc(name)||!UUID.test(businessId||"")||!UUID.test(locationId||"")||!row||Array.isArray(row)||!UUID.test(row.id||"")||row.business_id!==businessId||row.location_id!==locationId)return false;
 if(name==="fn_record_cash_movement"){
  const definition=MOVEMENTS[args.p_movement_type];
  return !!definition&&UUID.test(args.p_register_id||"")&&row.related_cash_register_id===args.p_register_id&&row.type===definition[0]&&row.category===definition[1]&&
   finite(row.amount)&&Number(row.amount)===args.p_amount&&Number(row.amount)>0&&row.payment_method==="Cash"&&row.description===args.p_reason;
 }
 if(!finite(row.opening_cash)||Number(row.opening_cash)<0||!date(row.opened_at))return false;
 // Open/close return an already-existing register without replacing its recorded amounts.
 if(name==="fn_open_cash_register")return args.p_business_id===businessId&&args.p_location_id===locationId&&row.status==="open";
 return row.id===args.p_register_id&&row.status==="closed"&&date(row.closed_at)&&finite(row.actual_cash)&&Number(row.actual_cash)>=0&&finite(row.expected_cash)&&finite(row.difference)&&cents(row.difference)===cents(row.actual_cash)-cents(row.expected_cash);
}
export async function sendCashRpc(name,args,{context,send,onUnknown=()=>{}}){
 if(!isCashRpc(name)||!UUID.test(context?.businessId||"")||!UUID.test(context?.locationId||""))throw Error("The cash register context is unavailable. Refresh before continuing.");
 const unknown=cause=>{onUnknown({fnName:name,at:Date.now()});const error=Error("The cash operation result is unknown. Reload and check register history and balance before another cash operation.");error.commitUncertain=true;error.cause=cause;return error};
 let response;try{response=await send()}catch(cause){throw unknown(cause)}
 if(response.status===408||response.status>=500)throw unknown();
 let row;try{row=await response.json()}catch(cause){if(response.ok)throw unknown(cause)}
 if(!response.ok)throw Error("The server rejected this cash operation. Refresh and review the register balance, amount and reason.");
 if(!validCashReceipt(name,row,args,context))throw unknown();
 return row;
}
