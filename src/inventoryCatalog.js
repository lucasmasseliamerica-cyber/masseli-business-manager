const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const numeric = (value, scale, label, integerDigits) => {
  const text = String(value ?? "").trim();
  const match = /^(\d+)(?:\.(\d+))?$/.exec(text);
  if (!match || !Number.isFinite(Number(text)) || match[1].replace(/^0+/, "").length > integerDigits ||
      (match[2] || "").replace(/0+$/, "").length > scale) {
    throw new Error(label + " must be a non-negative number with at most " + scale + " decimal places.");
  }
  return Number(text);
};
export function validateInventoryDraft(fields, { inventory = [], suppliers = [], locations = [], settings = {}, existing = null } = {}) {
  const name = String(fields.name || "").trim();
  if (!name) throw new Error("Item name is required.");
  const sku = String(fields.sku || "").trim();
  if (sku && inventory.some(i => i.id !== existing?.id && String(i.sku || "").trim().toLowerCase() === sku.toLowerCase())) {
    throw new Error("Another inventory item already uses this SKU. Check active and archived items.");
  }
  const unit = existing?.unit || String(fields.unit || "").trim();
  if (!unit || (!existing && !(settings.units || []).includes(unit))) throw new Error("Select a valid inventory unit.");
  if (fields.supplierId && !suppliers.some(s => s.id === fields.supplierId)) throw new Error("Select a valid supplier.");
  const minQty = numeric(fields.minQty, 3, "Minimum stock", 9);
  const maxQty = numeric(fields.maxQty, 3, "Maximum stock", 9);
  if (maxQty > 0 && minQty > maxQty) throw new Error("Minimum stock can't exceed maximum stock.");
  const result = { name, sku, category: String(fields.category || ""), unit, minQty, maxQty,
    supplierId: fields.supplierId || "", notes: String(fields.notes || ""), active: fields.active !== false };
  if (!existing) {
    if (!locations.some(l => l.id === fields.locationId && l.active !== false)) throw new Error("Select an active storage location.");
    result.locationId = fields.locationId;
    result.qty = numeric(fields.qty, 3, "Starting quantity", 9);
    result.costPerUnit = numeric(fields.costPerUnit, 4, "Cost per unit", 8);
  }
  return result;
}
export function inventoryCatalogPatch(fields, existing, businessId, now = Date.now()) {
  if (!UUID.test(existing?.id || "") || !UUID.test(businessId || "") || !Number.isFinite(Date.parse(existing.updatedAt))) {
    throw new Error("The item version could not be confirmed. Reload before editing.");
  }
  return {
    id: existing.id,
    expected: { business_id: businessId, updated_at: existing.updatedAt },
    patch: { name: fields.name, sku: fields.sku || null, category: fields.category || null,
      min_qty: fields.minQty, max_qty: fields.maxQty, supplier_id: fields.supplierId || null,
      notes: fields.notes || null, active: fields.active !== false,
      updated_at: new Date(Math.max(now, Date.parse(existing.updatedAt) + 1)).toISOString() },
  };
}
export function inventoryWriteUnknown(cause) {
  const error = new Error("The inventory save result is unknown. Reload and check this item and its history before saving again.");
  error.commitUncertain = true; error.cause = cause; return error;
}
export async function sendInventoryCatalogWrite({ send, businessId, expectedFields, id = null, array = false, onUnknown = () => {} }) {
  const unknown = cause => { onUnknown(); return inventoryWriteUnknown(cause); };
  let response;
  try { response = await send(); } catch (cause) { throw unknown(cause); }
  if (response.status === 408 || response.status >= 500) throw unknown();
  let body;
  try { body = await response.json(); } catch (cause) { if (response.ok) throw unknown(cause); }
  if (!response.ok) {
    if (body?.code === "23505") throw new Error("Another inventory item already uses this SKU. Check active and archived items.");
    throw new Error("The server rejected this inventory item. Review its fields before saving again.");
  }
  if (array && Array.isArray(body) && body.length === 0) {
    const error = new Error("This item changed in another session. Reload before saving your changes.");
    error.code = "STALE_EDIT"; throw error;
  }
  const row = array && Array.isArray(body) && body.length === 1 ? body[0] : array ? null : body;
  if (!row || Array.isArray(row) || !UUID.test(row.id || "") || (id && row.id !== id) || row.business_id !== businessId ||
      Object.entries(expectedFields).some(([key, value]) => {
        if (["min_qty", "max_qty"].includes(key)) return !Number.isFinite(Number(row[key])) || Number(row[key]) !== value;
        if (key === "updated_at") return Date.parse(row[key]) !== Date.parse(value);
        return (row[key] ?? null) !== (value ?? null);
      })) throw unknown();
  return row;
}
