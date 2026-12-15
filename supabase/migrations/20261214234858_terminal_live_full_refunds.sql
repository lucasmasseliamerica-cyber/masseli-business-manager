-- Full refunds of verified NEXALVO LIVE sales. No binding, scope, or flag is enabled here.
begin;
do $preflight$
begin
  if pg_catalog.to_regclass('terminal_live_private.attempts') is null
    or pg_catalog.md5(pg_catalog.pg_get_functiondef('terminal_live_private.guard_sale()'::regprocedure)) <> '4595399acb7f174518cc8c6c31cef57e'
    or pg_catalog.md5(pg_catalog.pg_get_functiondef('public.fn_reverse_sale(uuid)'::regprocedure)) <> 'ce3f22be25a16639e7b14155fa9452a0'
    or pg_catalog.md5(pg_catalog.pg_get_functiondef('public.fn_reverse_loyalty_for_sale(uuid)'::regprocedure)) <> '344e8f1f7129ebf5fd19d308e50c6fcb'
  then raise exception 'TERMINAL_REFUND_CONTRACT_DRIFT'; end if;
  if (select count(*) from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace
    where n.nspname='terminal_live_private' and
      ((t.relname='attempts' and c.conname='attempts_amount_minor_check' and pg_get_constraintdef(c.oid)='CHECK (((amount_minor >= 50) AND (amount_minor <= 200)))')
       or (t.relname='bindings' and c.conname='bindings_max_amount_minor_check' and pg_get_constraintdef(c.oid)='CHECK (((max_amount_minor >= 50) AND (max_amount_minor <= 200)))'))) <> 2
  then raise exception 'TERMINAL_REFUND_CONTRACT_DRIFT'; end if;
end;
$preflight$;

-- Commercial ceiling is prepared only. Existing bindings and the server default keep the pilot limit.
alter table terminal_live_private.attempts drop constraint attempts_amount_minor_check;
alter table terminal_live_private.attempts add constraint attempts_amount_minor_check check(amount_minor between 50 and 50000);
alter table terminal_live_private.bindings drop constraint bindings_max_amount_minor_check;
alter table terminal_live_private.bindings add constraint bindings_max_amount_minor_check check(max_amount_minor between 50 and 50000);

create table terminal_live_private.refunds (
  operation_id uuid primary key,
  payment_operation_id uuid not null references terminal_live_private.attempts(operation_id),
  sale_id uuid not null references public.sales(id),
  business_id uuid not null references public.businesses(id),
  location_id uuid not null references public.locations(id),
  actor_id uuid not null references public.users(id),
  amount_minor integer not null check(amount_minor between 50 and 50000),
  state text not null default 'processing' check(state in ('processing','verifying','confirmed','refunded','failed','canceled')),
  refund_id text unique check(refund_id ~ '^re_[A-Za-z0-9]+$'),
  stripe_status text check(stripe_status in ('pending','requires_action','succeeded','failed','canceled')),
  create_reserved_at timestamptz not null default clock_timestamp(),
  confirmed_at timestamptz,
  committed_at timestamptz,
  finalized_by uuid references public.users(id),
  created_at timestamptz not null default clock_timestamp(),
  check((state='refunded') = (committed_at is not null)),
  check(confirmed_at is null or (stripe_status='succeeded' and refund_id is not null)),
  check(committed_at is null or (confirmed_at is not null and finalized_by is not null))
);
create unique index terminal_live_one_refund_per_sale on terminal_live_private.refunds(sale_id)
  where state not in ('failed','canceled');
create index terminal_live_refund_history on terminal_live_private.refunds(sale_id,created_at desc);
alter table terminal_live_private.attempts add column refund_operation_id uuid references terminal_live_private.refunds(operation_id);
alter table terminal_live_private.attempts add column refunded_at timestamptz;
alter table terminal_live_private.attempts add constraint terminal_refund_receipt_pair
  check(refunded_at is null or refund_operation_id is not null);
alter table terminal_live_private.refunds enable row level security;
revoke all on terminal_live_private.refunds from public, anon, authenticated, service_role;

create table terminal_live_private.refund_authorizations (
  transaction_id xid8 not null,
  operation_id uuid not null references terminal_live_private.refunds(operation_id),
  primary key(transaction_id,operation_id)
);
alter table terminal_live_private.refund_authorizations enable row level security;
revoke all on terminal_live_private.refund_authorizations from public, anon, authenticated, service_role;

create function terminal_live_private.authorize_refund_actor(p_actor uuid) returns uuid
language plpgsql set search_path='' as $$
declare v_business uuid;
begin
  v_business := terminal_live_private.authorize_actor(p_actor);
  if public.user_can('reverseSales') is not true then
    raise exception 'TERMINAL_REFUND_FORBIDDEN' using errcode='42501';
  end if;
  return v_business;
end;
$$;
revoke all on function terminal_live_private.authorize_refund_actor(uuid) from public,anon,authenticated,service_role;

create function public.fn_terminal_live_refund_context(p_actor uuid,p_sale uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_business uuid; v_payment jsonb; v_refund jsonb;
begin
  v_business:=terminal_live_private.authorize_refund_actor(p_actor);
  select to_jsonb(a) into v_payment from terminal_live_private.attempts a
    join public.sales s on s.id=a.sale_id and s.business_id=a.business_id and s.location_id=a.location_id
    where a.sale_id=p_sale and a.business_id=v_business and a.state='approved' and a.committed_at is not null
      and a.stripe_confirmed and a.payment_intent_id is not null and s.payment_method='Stripe Terminal'
      and s.total*100=a.amount_minor;
  if v_payment is null then raise exception 'TERMINAL_REFUND_NOT_ELIGIBLE'; end if;
  select to_jsonb(r) into v_refund from terminal_live_private.refunds r
    where r.sale_id=p_sale and r.business_id=v_business order by r.created_at desc,r.operation_id desc limit 1;
  return jsonb_build_object('payment',v_payment,'refund',v_refund);
end;
$$;

create function public.fn_terminal_live_refund_reserve(p_actor uuid,p_request jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_business uuid; v_sale public.sales; v_payment terminal_live_private.attempts; v_refund terminal_live_private.refunds;
  v_operation uuid; v_sale_id uuid;
begin
  v_business:=terminal_live_private.authorize_refund_actor(p_actor);
  v_operation:=(p_request->>'operation_id')::uuid;
  v_sale_id:=(p_request->>'sale_id')::uuid;
  if v_operation is null or v_sale_id is null or p_request->'restock_confirmed' is distinct from 'true'::jsonb then
    raise exception 'TERMINAL_REFUND_REQUEST_INVALID';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_sale_id::text,0));
  select * into v_sale from public.sales s where s.id=v_sale_id and s.business_id=v_business for update;
  if not found then raise exception 'TERMINAL_REFUND_NOT_ELIGIBLE'; end if;
  select * into v_payment from terminal_live_private.attempts a where a.sale_id=v_sale_id and a.business_id=v_business;
  if not found or v_payment.state<>'approved' or v_payment.committed_at is null or not v_payment.stripe_confirmed
    or v_payment.payment_intent_id is null or v_sale.total*100 is distinct from v_payment.amount_minor
    or v_sale.payment_method is distinct from 'Stripe Terminal' or v_sale.location_id is distinct from v_payment.location_id then
    raise exception 'TERMINAL_REFUND_NOT_ELIGIBLE';
  end if;
  select * into v_refund from terminal_live_private.refunds r where r.operation_id=v_operation;
  if found then
    if v_refund.business_id<>v_business or v_refund.sale_id<>v_sale_id or v_refund.actor_id<>p_actor then
      raise exception 'TERMINAL_REFUND_OPERATION_CONFLICT';
    end if;
    return jsonb_build_object('created',false,'payment',to_jsonb(v_payment),'refund',to_jsonb(v_refund));
  end if;
  select * into v_refund from terminal_live_private.refunds r where r.sale_id=v_sale_id and r.state not in ('failed','canceled') for update;
  if found then
    return jsonb_build_object('created',false,'payment',to_jsonb(v_payment),'refund',to_jsonb(v_refund));
  end if;
  if v_sale.status is distinct from 'completed' then raise exception 'TERMINAL_REFUND_NOT_ELIGIBLE'; end if;
  insert into terminal_live_private.refunds(operation_id,payment_operation_id,sale_id,business_id,location_id,actor_id,amount_minor)
    values(v_operation,v_payment.operation_id,v_sale_id,v_business,v_sale.location_id,p_actor,v_payment.amount_minor)
    returning * into v_refund;
  update terminal_live_private.attempts set refund_operation_id=v_operation
    where operation_id=v_payment.operation_id and refund_operation_id is null and refunded_at is null
    returning * into v_payment;
  if not found then raise exception 'TERMINAL_REFUND_PAYMENT_MISMATCH'; end if;
  return jsonb_build_object('created',true,'payment',to_jsonb(v_payment),'refund',to_jsonb(v_refund));
end;
$$;

create function public.fn_terminal_live_refund_attempt(p_operation uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_refund terminal_live_private.refunds; v_payment terminal_live_private.attempts;
begin
  select * into v_refund from terminal_live_private.refunds r where r.operation_id=p_operation;
  if not found then return null; end if;
  select * into v_payment from terminal_live_private.attempts a where a.operation_id=v_refund.payment_operation_id;
  return jsonb_build_object('refund',to_jsonb(v_refund),'payment',to_jsonb(v_payment));
end;
$$;

create function public.fn_terminal_live_refund_observe(p_operation uuid,p_snapshot jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_refund terminal_live_private.refunds; v_payment terminal_live_private.attempts;
  v_value jsonb; v_status text; v_id text;
begin
  select * into v_refund from terminal_live_private.refunds r where r.operation_id=p_operation for update;
  if not found then raise exception 'TERMINAL_REFUND_NOT_ELIGIBLE'; end if;
  select * into v_payment from terminal_live_private.attempts a where a.operation_id=v_refund.payment_operation_id;
  v_value:=p_snapshot->'refund'; v_status:=v_value->>'status'; v_id:=v_value->>'id';
  if jsonb_typeof(v_value) is distinct from 'object' or coalesce(v_id,'') !~ '^re_[A-Za-z0-9]+$'
    or v_value->>'object' is distinct from 'refund' or v_status is null
    or v_status not in ('pending','requires_action','succeeded','failed','canceled')
    or p_snapshot->>'account_id' is distinct from v_payment.binding->>'stripe_account_id'
    or v_value->>'payment_intent' is distinct from v_payment.payment_intent_id
    or (v_value->>'amount')::numeric is distinct from v_refund.amount_minor
    or v_value->>'currency' is distinct from 'usd'
    or v_value->'metadata'->>'refund_operation_id' is distinct from v_refund.operation_id::text
    or v_value->'metadata'->>'payment_operation_id' is distinct from v_refund.payment_operation_id::text
    or v_value->'metadata'->>'business_id' is distinct from v_refund.business_id::text
    or v_value->'metadata'->>'sale_id' is distinct from v_refund.sale_id::text
    or (v_refund.refund_id is not null and v_refund.refund_id<>v_id) then
    raise exception 'TERMINAL_REFUND_SNAPSHOT_MISMATCH';
  end if;
  if v_refund.committed_at is not null or v_refund.confirmed_at is not null then
    if v_status<>'succeeded' then raise exception 'TERMINAL_REFUND_SNAPSHOT_MISMATCH'; end if;
    return to_jsonb(v_refund);
  end if;
  if v_refund.state in ('failed','canceled') and v_status is distinct from v_refund.stripe_status then
    raise exception 'TERMINAL_REFUND_SNAPSHOT_MISMATCH';
  end if;
  update terminal_live_private.refunds set refund_id=v_id,stripe_status=v_status,
    state=case v_status when 'succeeded' then 'confirmed' when 'failed' then 'failed' when 'canceled' then 'canceled' else 'verifying' end,
    confirmed_at=case when v_status='succeeded' then clock_timestamp() else null end
    where operation_id=p_operation returning * into v_refund;
  if v_refund.state in ('failed','canceled') then
    update terminal_live_private.attempts set refund_operation_id=null
      where operation_id=v_refund.payment_operation_id and refund_operation_id=p_operation and refunded_at is null;
  end if;
  return to_jsonb(v_refund);
end;
$$;

create function public.fn_terminal_live_refund_finalize(p_operation uuid,p_actor uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_refund terminal_live_private.refunds; v_sale public.sales; v_actor uuid; v_business uuid;
begin
  -- Share the reservation lock order: sale advisory lock before refund/sale row locks.
  select * into v_refund from terminal_live_private.refunds r where r.operation_id=p_operation;
  if not found then raise exception 'TERMINAL_REFUND_NOT_CONFIRMED'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_refund.sale_id::text,0));
  select * into v_refund from terminal_live_private.refunds r where r.operation_id=p_operation for update;
  if not found or v_refund.confirmed_at is null or v_refund.stripe_status is distinct from 'succeeded' then
    raise exception 'TERMINAL_REFUND_NOT_CONFIRMED';
  end if;
  if v_refund.committed_at is not null then return to_jsonb(v_refund); end if;
  v_actor:=coalesce(p_actor,v_refund.actor_id);
  v_business:=terminal_live_private.authorize_refund_actor(v_actor);
  if v_business is distinct from v_refund.business_id then raise exception 'TERMINAL_REFUND_FORBIDDEN' using errcode='42501'; end if;
  select * into v_sale from public.sales s where s.id=v_refund.sale_id for update;
  if not found or v_sale.status is distinct from 'completed' or v_sale.business_id<>v_refund.business_id
    or v_sale.location_id<>v_refund.location_id or v_sale.total*100 is distinct from v_refund.amount_minor
    or v_sale.payment_method is distinct from 'Stripe Terminal' then raise exception 'TERMINAL_REFUND_SALE_MISMATCH'; end if;
  insert into terminal_live_private.refund_authorizations values(pg_current_xact_id(),p_operation);
  v_sale:=public.fn_reverse_sale(v_refund.sale_id);
  perform public.fn_reverse_loyalty_for_sale(v_refund.sale_id);
  if v_sale.status is distinct from 'cancelled' then raise exception 'TERMINAL_REFUND_SALE_MISMATCH'; end if;
  delete from terminal_live_private.refund_authorizations where transaction_id=pg_current_xact_id() and operation_id=p_operation;
  update terminal_live_private.refunds set state='refunded',committed_at=clock_timestamp(),finalized_by=v_actor
    where operation_id=p_operation returning * into v_refund;
  update terminal_live_private.attempts set refund_operation_id=p_operation,refunded_at=v_refund.committed_at
    where operation_id=v_refund.payment_operation_id and state='approved' and refund_operation_id=p_operation and refunded_at is null;
  if not found then raise exception 'TERMINAL_REFUND_PAYMENT_MISMATCH'; end if;
  return to_jsonb(v_refund);
end;
$$;

CREATE OR REPLACE FUNCTION terminal_live_private.guard_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_attempt terminal_live_private.attempts;
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended(new.id::text, 0));
    select * into v_attempt from terminal_live_private.attempts a where a.sale_id = new.id;
    if (v_attempt.operation_id is not null or lower(trim(new.payment_method)) = 'stripe terminal') and not exists (
      select 1 from terminal_live_private.sale_authorizations g where g.transaction_id = pg_current_xact_id_if_assigned()
      and g.operation_id = v_attempt.operation_id and v_attempt.business_id = new.business_id
      and v_attempt.location_id = new.location_id and v_attempt.actor_id = new.created_by
      and v_attempt.amount_minor = new.total * 100 and new.payment_method = 'Stripe Terminal'
    ) then raise exception 'TERMINAL_SALE_REQUIRES_VERIFIED_PAYMENT' using errcode = '42501'; end if;
  else
    select * into v_attempt from terminal_live_private.attempts a where a.sale_id = old.id;
    if tg_op = 'UPDATE' and lower(trim(new.payment_method)) = 'stripe terminal' and new.payment_method is distinct from old.payment_method then
      raise exception 'TERMINAL_SALE_REQUIRES_VERIFIED_PAYMENT' using errcode = '42501';
    end if;
    if v_attempt.state = 'approved' and (tg_op = 'DELETE' or new.status is distinct from old.status or new.total is distinct from old.total
        or new.subtotal is distinct from old.subtotal or new.discount is distinct from old.discount or new.tax is distinct from old.tax
        or new.payment_method is distinct from old.payment_method or new.business_id is distinct from old.business_id
        or new.location_id is distinct from old.location_id or new.id is distinct from old.id) then
      if tg_op='UPDATE' and old.status='completed' and new.status='cancelled'
        and new.id is not distinct from old.id and new.business_id is not distinct from old.business_id
        and new.location_id is not distinct from old.location_id and new.total is not distinct from old.total
        and new.subtotal is not distinct from old.subtotal and new.discount is not distinct from old.discount
        and new.tax is not distinct from old.tax and new.payment_method is not distinct from old.payment_method
        and exists(select 1 from terminal_live_private.refund_authorizations g
          join terminal_live_private.refunds r on r.operation_id=g.operation_id
          where g.transaction_id=pg_current_xact_id_if_assigned() and r.sale_id=old.id
            and r.payment_operation_id=v_attempt.operation_id and r.business_id=old.business_id
            and r.location_id=old.location_id and r.amount_minor=old.total*100 and r.state='confirmed'
            and r.confirmed_at is not null and r.stripe_status='succeeded' and r.committed_at is null)
      then null;
      else raise exception 'TERMINAL_REFUND_REQUIRED' using errcode='42501';
      end if;
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$function$;


do $acl$
declare v_signature text;
begin
  foreach v_signature in array array[
    'public.fn_terminal_live_refund_context(uuid,uuid)',
    'public.fn_terminal_live_refund_reserve(uuid,jsonb)',
    'public.fn_terminal_live_refund_attempt(uuid)',
    'public.fn_terminal_live_refund_observe(uuid,jsonb)',
    'public.fn_terminal_live_refund_finalize(uuid,uuid)'
  ] loop
    execute format('revoke all on function %s from public,anon,authenticated,service_role',v_signature);
    execute format('grant execute on function %s to service_role',v_signature);
  end loop;
end;
$acl$;
commit;