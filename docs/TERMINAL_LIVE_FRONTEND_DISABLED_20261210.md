# Terminal LIVE frontend release: creation disabled

The existing blue and white Sales interface now uses the reviewed LIVE client and payment lifecycle. New card-charge creation stays disabled by VITE_STRIPE_TERMINAL_ENABLED=false. Inspection and reconciliation controls remain available for recovery. Cash and other existing methods retain their current processing.

Only App.jsx, src/App.jsx and src/i18n.jsx were ported from the approved case32 candidate; all other application files stay on published commit 2179bbb0bc3763a1a7d72e015314daef7895c834. Case32 build and three integration checks are reused, without replaying completed suites. Vercel must build from source with its existing real public Supabase configuration; synthetic local output is not an upload artifact.

Production configuration: VITE_CARD_PAYMENT_MODE=stripe_terminal; VITE_STRIPE_TERMINAL_SCOPE=live; VITE_STRIPE_TERMINAL_ENABLED=false. Never place Stripe or Supabase service credentials in VITE variables.

The separately installed backend migration terminal_live_disabled_pilot version 20261210173406 and two LIVE Edge Functions are installed with zero scopes or reader bindings. No activation, Stripe write, payment, reader pairing, schema migration or credential rotation is part of this frontend release.

Next: protected LIVE credentials/webhook configuration, read-only verification of the real business/location/reader, and a separately scoped activation. Refund integration, commercial limits and a full backup-restore drill remain open. Do not claim full operational acceptance. Preserve inspection and reconciliation during any future rollback if pending attempts exist.
