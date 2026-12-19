const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STOCK_RPCS = new Set(["fn_receive_manual_stock", "fn_adjust_inventory_count", "fn_record_waste", "fn_transfer_inventory"]);
// Same stock rounding helper already used by the accepted C1 interface; monetary rounding stays separate.
export const roundStockQty = (n) => Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;
export function parseStockQuantity(value, { allowZero = false } = {}) {
  const text = String(value ?? "").trim();
  if (!text || !Number.isFinite(Number(text))) throw new Error("Enter a valid stock quantity.");
  const n = Number(text);
  if (n < 0) throw new Error("Stock quantity cannot be negative.");
  const parts = /^(\d+)(?:\.(\d+))?$/.exec(text);
  if (!parts || (parts[2] || "").replace(/0+$/, "").length > 3) throw new Error("Stock quantities support up to 3 decimal places.");
  if (n > 999999999.999) throw new Error("Stock quantity exceeds the supported range.");
  if (!allowZero && n === 0) throw new Error("Enter a quantity greater than zero.");
  return n;
}
const finite = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
export const isStockRpc = name => STOCK_RPCS.has(name);
export function validStockReceipt(name, row, args) {
  if (!isStockRpc(name) || !row || Array.isArray(row) || !UUID.test(row.id || "") ||
      row.business_id !== args.p_business_id || row.inventory_item_id !== args.p_inventory_item_id ||
      row.location_id !== (name === "fn_transfer_inventory" ? args.p_from_location_id : args.p_location_id) || typeof row.unit !== "string" || !row.unit.trim()) return false;
  // The unchanged server function atomically creates both linked legs and returns TRANSFER_OUT.
  if (name === "fn_transfer_inventory") return [args.p_business_id, args.p_inventory_item_id, args.p_from_location_id, args.p_to_location_id].every(id => UUID.test(id || "")) && finite(args.p_qty) && Number(args.p_qty) > 0 && args.p_to_location_id !== args.p_from_location_id &&
    row.type === "TRANSFER_OUT" && finite(row.qty_change) && Number(row.qty_change) === -args.p_qty &&
    finite(row.unit_cost) && Number(row.unit_cost) >= 0 && finite(row.total_cost) && Number(row.total_cost) <= 0;
  if (name === "fn_record_waste") return finite(row.qty) && Number(row.qty) === args.p_qty &&
    finite(row.cost) && Number(row.cost) >= 0 && UUID.test(row.inventory_transaction_id || "") &&
    row.reason === args.p_reason && (row.notes || null) === (args.p_notes || null);
  if (row.type !== "ADJUSTMENT" || !finite(row.qty_change) || !finite(row.unit_cost) || !finite(row.total_cost)) return false;
  if (name === "fn_receive_manual_stock") return Number(row.qty_change) === args.p_qty;
  // Absolute counts lock and calculate their delta on the server; another operator may have changed the starting stock.
  return true;
}
export async function sendStockRpc(name, args, { send, onUnknown = () => {} }) {
  const unknown = cause => {
    onUnknown({ fnName: name, at: Date.now() });
    const error = new Error("The stock operation result is unknown. Reload and check this item's balance and history before making another change.");
    error.commitUncertain = true; error.cause = cause; return error;
  };
  let response;
  try { response = await send(); } catch (cause) { throw unknown(cause); }
  if (response.status === 408 || response.status >= 500) throw unknown();
  let row;
  try { row = await response.json(); } catch (cause) { if (response.ok) throw unknown(cause); }
  if (!response.ok) throw new Error("The server rejected this stock operation. Review the quantity and current stock before continuing.");
  if (!validStockReceipt(name, row, args)) throw unknown();
  return row;
}

export function validTransferAuditReceipt(row, { businessId, userId, details }) {
  return !!row && !Array.isArray(row) && UUID.test(row.id || "") && UUID.test(businessId || "") && UUID.test(userId || "") &&
    row.business_id === businessId && row.user_id === userId &&
    ["Stock Transferred", "Client: Stock Transferred"].includes(row.action) && row.details === details;
}
