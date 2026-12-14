import { TerminalRequestError, STRIPE_TERMINAL_API_VERSION } from './terminal-live-stripe.mjs';
import { terminalUuid } from './terminal-live-service.mjs';

const refundEvents = new Set(['refund.created', 'refund.updated', 'refund.failed']);
const finished = new Set(['refunded', 'failed', 'canceled']);
const fail = (code, status = 409) => { throw new TerminalRequestError(code, status); };
const keys = (v, allowed) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(k => allowed.includes(k));

export function parseRefundRequest(input) {
  if (!terminalUuid(input?.sale_id)) fail('TERMINAL_REFUND_REQUEST_INVALID', 400);
  if (input.action === 'refund_status' && keys(input, ['action', 'sale_id'])) return input;
  if (input.action !== 'refund_start' || !keys(input, ['action', 'sale_id', 'operation_id', 'restock_confirmed']) ||
      !terminalUuid(input.operation_id) || input.restock_confirmed !== true) fail('TERMINAL_REFUND_REQUEST_INVALID', 400);
  return input;
}

function originalPayment(payment, snapshot) {
  const p = snapshot?.intent;
  if (!payment || payment.state !== 'approved' || !payment.committed_at ||
      snapshot?.accountId !== payment.binding?.stripe_account_id || p?.livemode !== true ||
      p.id !== payment.payment_intent_id || p.status !== 'succeeded' ||
      p.currency !== 'usd' || p.amount !== payment.amount_minor || p.amount_received !== payment.amount_minor ||
      p.metadata?.business_id !== payment.business_id || p.metadata?.sale_id !== payment.sale_id ||
      p.metadata?.operation_id !== payment.operation_id) fail('TERMINAL_REFUND_PAYMENT_MISMATCH');
}

export function refundFields(r) {
  return { id: r?.id, object: r?.object, payment_intent: r?.payment_intent, amount: r?.amount,
    currency: r?.currency, status: r?.status, metadata: {
      refund_operation_id: r?.metadata?.refund_operation_id, payment_operation_id: r?.metadata?.payment_operation_id,
      business_id: r?.metadata?.business_id, sale_id: r?.metadata?.sale_id,
    } };
}

function refundSnapshot(payment, row, value) {
  if (!/^re_[A-Za-z0-9]+$/.test(value?.id || '') || value.object !== 'refund' ||
      value.payment_intent !== payment.payment_intent_id || value.amount !== row.amount_minor || value.currency !== 'usd' ||
      !['pending', 'requires_action', 'succeeded', 'failed', 'canceled'].includes(value.status) ||
      value.metadata?.refund_operation_id !== row.operation_id || value.metadata?.payment_operation_id !== payment.operation_id ||
      value.metadata?.business_id !== payment.business_id || value.metadata?.sale_id !== payment.sale_id ||
      (row.refund_id && row.refund_id !== value.id)) fail('TERMINAL_REFUND_SNAPSHOT_MISMATCH');
  return { account_id: payment.binding.stripe_account_id, refund: refundFields(value) };
}

export function createRefundStripe({ paymentStripe, secret, fetchImpl = fetch }) {
  async function request(payment, suffix = '', params, idempotencyKey) {
    originalPayment(payment, await paymentStripe.snapshot(payment.binding, payment.payment_intent_id));
    let response;
    try {
      response = await fetchImpl('https://api.stripe.com/v1/refunds' + suffix, {
        method: params ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(12000),
        headers: { Authorization: 'Bearer ' + secret, 'Stripe-Version': STRIPE_TERMINAL_API_VERSION,
          ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': idempotencyKey } : {}) },
        body: params ? new URLSearchParams(params) : undefined,
      });
      if (!response.ok) {
        if (!params && response.status === 403) fail('TERMINAL_REFUND_PERMISSION_REQUIRED', 503);
        throw new Error('PROVIDER_HTTP');
      }
      return await response.json();
    } catch (error) {
      if (error instanceof TerminalRequestError) throw error;
      fail(params ? 'TERMINAL_REFUND_WRITE_UNCONFIRMED' : 'TERMINAL_REFUND_READ_UNAVAILABLE', 503);
    }
  }
  return {
    async payment(payment) {
      const snapshot = await paymentStripe.snapshot(payment.binding, payment.payment_intent_id);
      originalPayment(payment, snapshot);
    },
    async list(payment) {
      if (!/^pi_[A-Za-z0-9]+$/.test(payment.payment_intent_id || '')) fail('TERMINAL_REFUND_PAYMENT_MISMATCH');
      const result = await request(payment, '?payment_intent=' + payment.payment_intent_id + '&limit=100');
      if (result?.object !== 'list' || result.has_more !== false || !Array.isArray(result.data) || result.data.length > 100) {
        fail('TERMINAL_REFUND_HISTORY_REVIEW_REQUIRED');
      }
      if (result.data.some(r => r?.payment_intent !== payment.payment_intent_id)) fail('TERMINAL_REFUND_SNAPSHOT_MISMATCH');
      return result.data.map(refundFields);
    },
    async create(payment, row) {
      return request(payment, '', { payment_intent: payment.payment_intent_id, amount: String(row.amount_minor),
        'metadata[refund_operation_id]': row.operation_id, 'metadata[payment_operation_id]': payment.operation_id,
        'metadata[business_id]': payment.business_id, 'metadata[sale_id]': payment.sale_id,
      }, 'terminal-live-refund:' + payment.business_id + ':' + row.operation_id);
    },
    async retrieve(payment, id) {
      if (!/^re_[A-Za-z0-9]+$/.test(id || '')) fail('TERMINAL_REFUND_SNAPSHOT_MISMATCH');
      return refundFields(await request(payment, '/' + id));
    },
  };
}

function view(row, extra = {}) {
  return row ? { operation_id: row.operation_id, sale_id: row.sale_id, amount_minor: row.amount_minor, currency: 'usd',
    state: row.state === 'confirmed' ? 'verifying' : row.state,
    refund_id: row.refund_id || null, committed: Boolean(row.committed_at), refunded_at: row.committed_at || null, ...extra } : { state: 'none' };
}

export function createRefundService({ db, stripe, allowRefunds = false }) {
  async function recover(payment, row, actor = null, hint = null) {
    if (row.committed_at) return view(row);
    try {
      let id = row.refund_id || hint;
      if (!id) {
        const matches = (await stripe.list(payment)).filter(r => r.metadata?.refund_operation_id === row.operation_id);
        if (matches.length > 1) fail('TERMINAL_REFUND_HISTORY_REVIEW_REQUIRED');
        id = matches[0]?.id;
      }
      if (!id) return view(row, { state: 'verifying' });
      const snapshot = refundSnapshot(payment, row, await stripe.retrieve(payment, id));
      row = await db.refundObserve(row.operation_id, snapshot);
      if (row.state === 'confirmed') {
        try { row = await db.refundFinalize(row.operation_id, actor); }
        catch { return view(row, { state: 'verifying', code: 'TERMINAL_REFUND_ACCOUNTING_PENDING' }); }
      }
      return view(row);
    } catch (error) {
      return view(row, { state: 'verifying', code: error instanceof TerminalRequestError ?
        error.code : 'TERMINAL_REFUND_UNCONFIRMED' });
    }
  }

  return {
    async execute(actor, input) {
      const context = await db.refundContext(actor, input.sale_id);
      const payment = context?.payment;
      if (!payment) fail('TERMINAL_REFUND_NOT_ELIGIBLE');
      if (input.action === 'refund_status') return context.refund ? recover(payment, context.refund, actor) : view(null);
      if (!allowRefunds) fail('TERMINAL_REFUNDS_DISABLED', 503);
      if (context.refund && !['failed', 'canceled'].includes(context.refund.state)) {
        return recover(payment, context.refund, actor);
      }
      await stripe.payment(payment);
      const previous = await stripe.list(payment);
      if (previous.some(r => !['failed', 'canceled'].includes(r.status))) fail('TERMINAL_REFUND_EXTERNAL_REVIEW_REQUIRED');
      const reservation = await db.refundReserve(actor, input);
      const row = reservation.refund;
      // The reservation is durable before the first provider write. Never replay that write,
      // even if the first response was lost or the browser sends a different operation ID.
      if (!reservation.created) return recover(reservation.payment, row, actor);
      let hint;
      try { hint = (await stripe.create(reservation.payment, row))?.id; } catch { /* Reconcile by authenticated reads. */ }
      return recover(reservation.payment, row, actor, /^re_[A-Za-z0-9]+$/.test(hint || '') ? hint : null);
    },
    async webhook(event) {
      if (event?.livemode !== true || !refundEvents.has(event.type) || !/^evt_[A-Za-z0-9]+$/.test(event.id || '')) return;
      const operation = event.data?.object?.metadata?.refund_operation_id;
      if (!terminalUuid(operation)) return;
      const context = await db.refundAttempt(operation);
      if (!context?.refund || !context.payment) return;
      if (event.account && event.account !== context.payment.binding?.stripe_account_id) fail('TERMINAL_REFUND_EVENT_SCOPE', 400);
      const result = await recover(context.payment, context.refund, null, event.data?.object?.id);
      if (!finished.has(result.state)) fail('TERMINAL_REFUND_RECONCILIATION_PENDING', 503);
    },
  };
}
