const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RPC_KIND = { fn_create_expense_idempotent: "expense", fn_create_purchase_order_idempotent: "purchase" };
const pendingMessage = "This saved request still needs confirmation. Check it before starting another one.";
export function canonicalJson(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (value && Object.getPrototypeOf(value) === Object.prototype) return "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + canonicalJson(value[k])).join(",") + "}";
  throw new Error("The saved request contains invalid values.");
}
export function creationScope(kind, businessId, actorId) {
  if (!["expense", "purchase"].includes(kind) || !UUID.test(businessId || "") || !UUID.test(actorId || "")) throw new Error("The account for this request could not be confirmed.");
  return { kind, businessId, actorId };
}
function key(scope) { return "nexalvo:pending-creation:v1:" + scope.businessId + ":" + scope.actorId + ":" + scope.kind; }
function storageOrDefault(storage) { return storage || globalThis.localStorage; }
function read(scope, storage) {
  const raw = storage.getItem(key(scope));
  if (raw === null) return null;
  const r = JSON.parse(raw);
  if (!r || r.version !== 1 || r.kind !== scope.kind || r.businessId !== scope.businessId || r.actorId !== scope.actorId || !UUID.test(r.requestId || "") || !r.fields || Array.isArray(r.fields) || typeof r.fields !== "object") throw new Error(pendingMessage);
  canonicalJson(r.fields);
  return r;
}
export function loadPendingCreation(scope, { storage } = {}) {
  try { return { record: read(scope, storageOrDefault(storage)), error: "" }; }
  catch { return { record: null, error: "The saved request could not be read. Keep this browser data and check the history before continuing." }; }
}
async function browserLock(name, job) {
  if (!globalThis.navigator?.locks?.request) throw new Error("This browser cannot safely protect this request. Use an updated browser.");
  return globalThis.navigator.locks.request(name, { mode: "exclusive" }, job);
}
export async function performCreation(scope, fields, create, { storage, lock = browserLock, newId = () => globalThis.crypto.randomUUID(), onState = () => {} } = {}) {
  const s = storageOrDefault(storage);
  if (!s) throw new Error("This browser cannot save the request safely. No request was sent.");
  return lock(key(scope), async () => {
    let existing;
    try { existing = read(scope, s); } catch { throw new Error(pendingMessage); }
    if (existing && fields !== null && canonicalJson(existing.fields) !== canonicalJson(fields)) {
      onState({ record: existing, error: "" }); throw new Error(pendingMessage);
    }
    if (!existing && fields === null) throw new Error("There is no saved request to confirm.");
    const record = existing || { version: 1, ...scope, requestId: newId(), fields: JSON.parse(canonicalJson(fields)) };
    if (!UUID.test(record.requestId)) throw new Error("The request could not be protected. No request was sent.");
    try { s.setItem(key(scope), JSON.stringify(record)); if (canonicalJson(read(scope, s)) !== canonicalJson(record)) throw new Error("changed"); }
    catch { throw new Error("This browser cannot save the request safely. No request was sent."); }
    onState({ record, error: "" });
    const clear = () => {
      const current = read(scope, s);
      if (!current || current.requestId !== record.requestId) throw new Error("changed");
      s.removeItem(key(scope));
      if (s.getItem(key(scope)) !== null) throw new Error("not removed");
      onState({ record: null, error: "" });
    };
    try {
      const result = await create({ ...record.fields, requestId: record.requestId });
      try { clear(); } catch {
        const e = new Error("The request was saved, but its local confirmation could not be cleared. Check the saved request before starting another one.");
        e.rpcSucceeded = true; e.result = result; throw e;
      }
      return result;
    } catch (e) {
      if (e?.rpcSucceeded) { try { if (read(scope, s)?.requestId === record.requestId) clear(); } catch {} }
      else if (!existing && e?.definiteRejection) { try { clear(); } catch {} }
      throw e;
    }
  });
}
export function isCreationRpc(name) { return !!RPC_KIND[name]; }
export function creationArgs(kind, businessId, x) {
  if (!UUID.test(x.requestId || "")) throw new Error("The request could not be protected. No request was sent.");
  if (kind === "expense") return { p_request_id: x.requestId, p_business_id: businessId, p_location_id: x.locationId, p_expense_date: x.date, p_category: x.category, p_vendor: x.vendor || null, p_amount: Number(x.amount), p_payment_method: x.paymentMethod || null, p_recurring: !!x.recurring, p_notes: x.description || null };
  return { p_request_id: x.requestId, p_business_id: businessId, p_supplier_id: x.supplierId, p_location_id: x.locationId, p_order_date: x.orderDate, p_expected_date: x.expectedDate || null, p_status: x.status, p_payment_method: x.paymentMethod || null, p_notes: x.notes || null, p_discount: Number(x.discount || 0), p_tax: Number(x.tax || 0), p_items: (x.items || []).map(it => ({ inventory_item_id: it.itemId, qty: Number(it.qty), unit: it.unit, unit_cost: Number(it.unitCost) })) };
}
export function validCreationReceipt(name, row, args) {
  if (!row || Array.isArray(row) || !UUID.test(row.id || "") || row.business_id !== args.p_business_id || row.location_id !== args.p_location_id) return false;
  if (RPC_KIND[name] === "expense") return Number.isFinite(Number(row.amount)) && Number(row.amount) === args.p_amount && row.expense_date === args.p_expense_date && row.category === args.p_category && (row.vendor || null) === args.p_vendor && (row.description || null) === args.p_notes && row.recurring === args.p_recurring && row.payment_method?.trim().toLowerCase() === args.p_payment_method?.trim().toLowerCase();
  return row.supplier_id === args.p_supplier_id && row.order_date === args.p_order_date && (row.expected_date || null) === args.p_expected_date && ["Draft","Ordered","Partially Received","Received","Cancelled","Reversed"].includes(row.status) && Number.isFinite(Number(row.po_number)) && Number(row.po_number) > 0 && Number(row.discount) === args.p_discount && Number(row.tax) === args.p_tax && (row.notes || null) === args.p_notes;
}
export async function sendCreationRpc(name, args, { send, uncertain, onUnknown, onConfirmed }) {
  const signature = canonicalJson({ name, args });
  if (uncertain && uncertain.signature !== signature) { const e = new Error("A previous operation could not be confirmed. Refresh and check the history before making another change."); e.commitUncertain = true; throw e; }
  const unknown = cause => { onUnknown({ fnName: name, signature, at: Date.now() }); const e = new Error("The result is not confirmed. Check this saved request; it will keep the same details."); e.commitUncertain = true; e.cause = cause; return e; };
  let response;
  try { response = await send(); } catch (cause) { throw unknown(cause); }
  if (response.status === 408 || response.status >= 500) throw unknown();
  let body;
  try { body = await response.json(); } catch (cause) { if (response.ok) throw unknown(cause); }
  if (!response.ok) { const e = new Error("The server rejected this request. Review the details before continuing."); e.definiteRejection = !uncertain; e.status = response.status; throw e; }
  if (!validCreationReceipt(name, body, args)) throw unknown();
  onConfirmed(signature);
  return body;
}
