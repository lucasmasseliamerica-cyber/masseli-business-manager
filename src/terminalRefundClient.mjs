// A refund status can be re-read freely. A financial write requires an explicit start.
export function createRefundController({ request, saleId, amountMinor, newOperationId, onState, onCommitted }) {
  let current = { state: 'loading', busy: false, code: null };
  let running = null, disposed = false, notified = false;
  const emit = patch => { current = { ...current, ...patch }; if (!disposed) onState?.({ ...current }); };
  const safeBeforeWrite = new Set(['TERMINAL_REFUNDS_DISABLED', 'TERMINAL_REFUND_FORBIDDEN',
    'TERMINAL_REFUND_NOT_ELIGIBLE', 'TERMINAL_REFUND_REQUEST_INVALID', 'TERMINAL_REFUND_PERMISSION_REQUIRED',
    'TERMINAL_REFUND_EXTERNAL_REVIEW_REQUIRED', 'TERMINAL_LIVE_REFUNDS_UI_DISABLED']);
  function validate(value, action) {
    if (value?.state === 'none' && action === 'refund_status') return value;
    if (!['processing','verifying','refunded','failed','canceled'].includes(value?.state) || value.sale_id !== saleId ||
        value.amount_minor !== amountMinor || value.currency !== 'usd' ||
        (value.state === 'refunded' && (value.committed !== true || !/^re_[A-Za-z0-9]+$/.test(value.refund_id || '')))) {
      throw new Error('TERMINAL_REFUND_UNCONFIRMED');
    }
    return value;
  }
  async function run(action) {
    if (disposed) return current;
    if (running) return running;
    if (action === 'refund_start' && !['none','failed','canceled'].includes(current.state)) return current;
    const task = (async () => {
      emit({ busy: true, code: null });
      try {
        const body = { action, sale_id: saleId };
        if (action === 'refund_start') Object.assign(body, { operation_id: newOperationId(), restock_confirmed: true });
        const value = validate(await request(body), action);
        emit({ ...value, code: value.code || null });
        if (value.state === 'refunded' && !notified && !disposed) {
          notified = true;
          try { await onCommitted?.(value); }
          catch { emit({ stale: true }); } // Payment is already refunded; a screen reload must never create another write.
        }
      } catch (error) {
        emit({ state: action === 'refund_start' && safeBeforeWrite.has(error.message) ? 'none' : 'verifying',
          code: error.message || 'TERMINAL_REFUND_UNCONFIRMED' });
      } finally { emit({ busy: false }); }
      return current;
    })();
    running = task;
    try { return await task; } finally { if (running === task) running = null; }
  }
  return { inspect: () => run('refund_status'), start: () => run('refund_start'), dispose: () => { disposed = true; } };
}
