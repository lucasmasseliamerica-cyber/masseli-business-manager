const html = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Display only. A receipt never changes a payment, stock, points, or accounting.
export function prepareTerminalRefundReceipt({ sale, refund, businessName = 'NEXALVO', language = 'en-US', labels = {} }) {
  if (sale?.paymentMethod !== 'Stripe Terminal' || refund?.state !== 'refunded' || refund.committed !== true ||
      refund.sale_id !== sale.id || refund.currency !== 'usd' || !Number.isSafeInteger(refund.amount_minor) ||
      refund.amount_minor < 50 || refund.amount_minor !== Math.round(Number(sale.total) * 100) ||
      !/^re_[A-Za-z0-9]+$/.test(refund.refund_id || '')) throw new Error('TERMINAL_REFUND_RECEIPT_UNCONFIRMED');
  const text = { title: 'Refund receipt', order: 'Order', amount: 'Refunded amount', reference: 'Refund reference',
    confirmed: 'Refund confirmed', originalCard: 'Returned to the original card', ...labels };
  const amount = new Intl.NumberFormat(language, { style: 'currency', currency: 'USD' }).format(refund.amount_minor / 100);
  const timestamp = refund.refunded_at && Number.isFinite(Date.parse(refund.refunded_at))
    ? new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(refund.refunded_at)) : null;
  return { title: text.title, html: '<!doctype html><html><head><meta charset="utf-8"><title>' + html(text.title) +
    '</title><style>body{font:14px system-ui,sans-serif;max-width:360px;margin:24px auto;color:#17234a}h1{font-size:22px}hr{border:0;border-top:1px solid #dbe4f5}dl{display:grid;grid-template-columns:1fr 1fr;gap:12px}dd{margin:0;text-align:right}code{overflow-wrap:anywhere}</style></head><body><h1>' +
    html(businessName) + '</h1><h2>' + html(text.title) + '</h2><p>' + html(text.order) + ' #' + html(sale.orderNo) +
    '</p><hr><dl><dt>' + html(text.amount) + '</dt><dd>' + html(amount) + '</dd></dl><p><strong>' + html(text.confirmed) +
    '</strong></p><p>' + html(text.originalCard) + '</p>' + (timestamp ? '<p>' + html(timestamp) + '</p>' : '') +
    '<p>' + html(text.reference) + ':<br><code>' + html(refund.refund_id) + '</code></p></body></html>' };
}
