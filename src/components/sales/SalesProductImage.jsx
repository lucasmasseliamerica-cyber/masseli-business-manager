import React, { useEffect, useState } from "react";
import { Package } from "lucide-react";

export function normalizeSalesCatalogSearch(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
function safeProductImage(value) {
  if (typeof value !== "string" || value.length > 2048) return "";
  try { const url = new URL(value); return url.protocol === "https:" ? url.href : ""; } catch { return ""; }
}
export function SalesProductImage({ product, size = 48, catalog = false, localPreviewUrl = "" }) {
  const localPreview = typeof localPreviewUrl === "string" && localPreviewUrl.startsWith("blob:") ? localPreviewUrl : "";
  const source = localPreview || safeProductImage(product?.imageDisplayUrl || product?.image || product?.imageUrl || "");
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [source]);
  return <div className="shrink-0 overflow-hidden flex items-center justify-center" style={{
    width: catalog ? "100%" : size, height: catalog ? "auto" : size,
    aspectRatio: catalog ? "4 / 3" : undefined, borderRadius: catalog ? 9 : Math.max(12, Math.round(size * 0.24)),
    background: "#f3f6fb", border: "1px solid #e5ebf3",
  }}>
    {source && !failed ? <img src={source} alt={product?.name || ""} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="w-full h-full object-cover" /> : <Package size={Math.max(18, Math.round(size * 0.42))} color="#8293ac" aria-hidden="true" />}
  </div>;
}
