import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, Grid3x3, ShoppingCart, X } from "lucide-react";
import "./sales-pos.css";

export function SalesPosShell({ title, onClose, children, translateUI }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const keydown = (event) => {
      if (event.key === "Escape") { event.preventDefault(); onCloseRef.current(); return; }
      if (event.key !== "Tab") return;
      const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, a[href], [tabindex="0"]')]
        .filter(element => element.getClientRects().length > 0);
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (!first) return;
      if (event.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", keydown);
    return () => { document.body.style.overflow = overflow; document.removeEventListener("keydown", keydown); previousFocus?.focus?.(); };
  }, []);
  return <div className="sales-pos-overlay" ref={dialogRef} role="dialog" aria-modal="true" aria-label={title}>
    <aside className="pos-rail" aria-label="NEXALVO">
      <div className="pos-monogram" aria-hidden="true">N</div>
      <div className="pos-rail-active" title={translateUI("Point of sale")}><ShoppingCart size={23} /><span>POS</span></div>
      <button type="button" className="pos-rail-back" onClick={onClose} aria-label={translateUI("Sales history")}><ArrowLeft size={21} /></button>
    </aside>
    <div className="pos-main">
      <header className="pos-topbar">
        <div className="pos-brand"><span>NEXALVO</span><span className="pos-brand-divider" /><span className="pos-topbar-title">{translateUI("Point of sale")}</span></div>
        <div className="pos-topbar-actions"><span className="pos-draft-label">{translateUI("New Sale")}</span>
          <button type="button" ref={closeRef} className="pos-close" onClick={onClose} aria-label={translateUI("Close")}><X size={19} /></button>
        </div>
      </header>
      <div className="pos-body">{children}</div>
    </div>
  </div>;
}

export function SalesPosWorkspace({ cart, catalog, itemCount, total, translateUI }) {
  const [panel, setPanel] = useState("catalog");
  return <div className="pos-workspace" data-mobile-panel={panel}>
    <div className="pos-mobile-tabs" role="group" aria-label={translateUI("Point of sale")}>
      <button type="button" aria-pressed={panel === "catalog"} onClick={() => setPanel("catalog")}><Grid3x3 size={17} />{translateUI("Products")}</button>
      <button type="button" aria-pressed={panel === "cart"} onClick={() => setPanel("cart")}><ShoppingCart size={17} />{translateUI("Current sale")}<span>{itemCount}</span></button>
    </div>
    <section className="pos-cart-panel" aria-label={translateUI("Current sale")}>{cart}</section>
    <section className="pos-catalog-panel" aria-label={translateUI("Product catalog")}>{catalog}
      <button type="button" className="pos-mobile-review" onClick={() => setPanel("cart")}><ShoppingCart size={18} />{translateUI("Review sale")}<strong>{total}</strong></button>
    </section>
  </div>;
}
