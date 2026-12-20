-- Reviewed against TEST and production catalogs. No ledger rows, owner or ACL changes.
DO $guard$
BEGIN
  IF md5(pg_get_functiondef('public.fn_open_cash_register(uuid,uuid,numeric,text)'::regprocedure)) NOT IN ('04b91d92ade7da986cd5e6797638b5d4','cd4e3943b0adc5856e89c15152f95e02') THEN RAISE EXCEPTION 'Reviewed cash function changed: fn_open_cash_register(uuid,uuid,numeric,text)'; END IF;
  IF md5(pg_get_functiondef('public.fn_record_cash_movement(uuid,text,numeric,text,text)'::regprocedure)) NOT IN ('39688cba8b793bc3482925483cb03db2') THEN RAISE EXCEPTION 'Reviewed cash function changed: fn_record_cash_movement(uuid,text,numeric,text,text)'; END IF;
  IF md5(pg_get_functiondef('public.fn_close_cash_register(uuid,numeric,text,text)'::regprocedure)) NOT IN ('9f75ff4da987a80defb730d0c582531d','abc12e6f24daac827c1fea828377e7a0') THEN RAISE EXCEPTION 'Reviewed cash function changed: fn_close_cash_register(uuid,numeric,text,text)'; END IF;
END
$guard$;

CREATE OR REPLACE FUNCTION public.fn_open_cash_register(p_business_id uuid, p_location_id uuid, p_opening_cash numeric, p_notes text)
 RETURNS cash_registers
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_existing public.cash_registers;
  v_register public.cash_registers;
  v_audit_rows integer;
BEGIN
  IF p_business_id IS DISTINCT FROM public.current_business_id() THEN
    RAISE EXCEPTION 'business_id mismatch';
  END IF;
  IF public.user_can('manageCashRegister') IS NOT TRUE THEN
    RAISE EXCEPTION 'permission denied: manageCashRegister required';
  END IF;
  IF p_opening_cash IS NULL
     OR pg_catalog.lower(p_opening_cash::text) IN ('nan', 'infinity', '-infinity')
     OR p_opening_cash < 0 THEN
    RAISE EXCEPTION 'opening cash must be zero or a positive finite amount';
  END IF;

  -- Lock the tenant-owned location before checking for an existing register. This both validates
  -- ownership before mutation and serializes concurrent opens for the same location.
  PERFORM 1
  FROM public.locations
  WHERE id = p_location_id AND business_id = p_business_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'location not found';
  END IF;

  SELECT * INTO v_existing
  FROM public.cash_registers
  WHERE business_id = p_business_id
    AND location_id = p_location_id
    AND status = 'open'
  ORDER BY opened_at DESC
  LIMIT 1
  FOR UPDATE;
  IF v_existing.id IS NOT NULL THEN
    RETURN v_existing;
  END IF;

  INSERT INTO public.cash_registers
    (business_id, location_id, opened_by, opening_cash, expected_cash, notes)
  VALUES
    (p_business_id, p_location_id, auth.uid(), p_opening_cash, p_opening_cash, p_notes)
  RETURNING * INTO v_register;

  IF p_opening_cash > 0 THEN
    INSERT INTO public.cash_flow
      (business_id, location_id, type, category, amount, payment_method, description,
       related_cash_register_id, created_by)
    VALUES
      (p_business_id, p_location_id, 'opening_balance', 'Cash Register - Opening',
       p_opening_cash, 'Cash', 'Register opened', v_register.id, auth.uid());
  END IF;

  INSERT INTO public.audit_logs
    (business_id, user_id, user_name_snapshot, role_snapshot, action, details)
  SELECT p_business_id, u.id, u.name, u.role,
         'Cash Register Opened', '$' || pg_catalog.round(p_opening_cash, 2)
  FROM public.users AS u
  WHERE u.id = auth.uid() AND u.business_id = p_business_id;
  GET DIAGNOSTICS v_audit_rows = ROW_COUNT;
  IF v_audit_rows <> 1 THEN
    RAISE EXCEPTION 'cash register audit identity is unavailable';
  END IF;

  RETURN v_register;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_record_cash_movement(p_register_id uuid, p_movement_type text, p_amount numeric, p_reason text, p_notes text)
 RETURNS cash_flow
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_register cash_registers; v_category text; v_cash_type text; v_entry cash_flow; v_available numeric;
BEGIN

 IF p_amount IS NOT NULL AND p_amount::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'p_amount must be finite'; END IF;
 if not user_can('manageCashRegister') then raise exception 'permission denied: manageCashRegister required'; end if;
 select * into v_register from cash_registers where id=p_register_id for update;
 if v_register.id is null or v_register.business_id is distinct from current_business_id() then raise exception 'register not found'; end if;
 if v_register.status!='open' then raise exception 'this register is closed'; end if;
 if p_amount<=0 then raise exception 'amount must be greater than zero'; end if;
 if p_reason is null or trim(p_reason)='' then raise exception 'a reason is required'; end if;
 v_category:=case p_movement_type when 'addition' then 'Cash Addition' when 'withdrawal' then 'Cash Withdrawal' when 'drop' then 'Cash Drop / Safe Drop' else null end;
 v_cash_type:=case p_movement_type when 'addition' then 'income' else 'expense' end;
 if v_category is null then raise exception 'unknown movement type'; end if;
 if v_cash_type='expense' then
 -- Count physical cash by ledger type, never by an editable category label.
 select v_register.opening_cash + coalesce(sum(case when cf.type = 'income' then cf.amount else -cf.amount end), 0)
 into v_available from public.cash_flow cf
 where cf.related_cash_register_id = p_register_id
 and cf.business_id = v_register.business_id and cf.location_id = v_register.location_id
 and cf.type in ('income', 'expense')
 and pg_catalog.lower(pg_catalog.regexp_replace(cf.payment_method, '^[[:space:]]+|[[:space:]]+$', '', 'g')) = 'cash';
 if p_amount>v_available then raise exception 'insufficient cash in register: available $%, movement $%',round(v_available,2),round(p_amount,2); end if;
 end if;
 insert into cash_flow(business_id,location_id,type,category,amount,payment_method,description,related_cash_register_id,created_by)
 values(v_register.business_id,v_register.location_id,v_cash_type,v_category,p_amount,'Cash',p_reason,p_register_id,auth.uid()) returning * into v_entry;
 insert into audit_logs(business_id,user_id,user_name_snapshot,role_snapshot,action,details)
 select v_register.business_id,u.id,u.name,u.role,v_category||' Recorded','$'||round(p_amount,2)||' · '||p_reason from users u where u.id=auth.uid();
 return v_entry;
end;$function$;

CREATE OR REPLACE FUNCTION public.fn_close_cash_register(p_register_id uuid, p_actual_cash numeric, p_difference_reason text, p_notes text)
 RETURNS cash_registers
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_register cash_registers;
  v_expected numeric;
  v_difference numeric;
BEGIN

 IF p_actual_cash IS NOT NULL AND p_actual_cash::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'p_actual_cash must be finite'; END IF;
  if not user_can('manageCashRegister') then raise exception 'permission denied: manageCashRegister required'; end if;
  select * into v_register from cash_registers where id = p_register_id for update;
  if v_register.id is null or v_register.business_id is distinct from current_business_id() then raise exception 'register not found'; end if;
  if v_register.status = 'closed' then return v_register; end if;
  if p_actual_cash is null or p_actual_cash < 0 then raise exception 'enter a valid actual cash amount'; end if;

  -- Opening cash is added once. The ledger type distinguishes opening balances
  -- from income and expenses with a user-defined category of the same name.
  select v_register.opening_cash
         + coalesce(sum(case when cf.type = 'income' then cf.amount else -cf.amount end), 0)
    into v_expected
    from public.cash_flow cf
    where cf.related_cash_register_id = p_register_id
      and cf.business_id = v_register.business_id
      and cf.location_id = v_register.location_id
      and cf.type in ('income', 'expense')
      and pg_catalog.lower(pg_catalog.regexp_replace(
        cf.payment_method, '^[[:space:]]+|[[:space:]]+$', '', 'g'
      )) = 'cash';
  v_difference := round(p_actual_cash - v_expected, 2);
  if v_difference != 0 and (p_difference_reason is null or trim(p_difference_reason) = '') then
    raise exception 'a reason is required when actual cash does not match expected cash';
  end if;

  update cash_registers set status = 'closed', closed_by = auth.uid(), closed_at = now(),
    expected_cash = v_expected, actual_cash = p_actual_cash, difference = v_difference,
    difference_reason = case when v_difference != 0 then trim(p_difference_reason) else null end,
    notes = case when p_notes is not null then coalesce(notes || ' — ', '') || p_notes else notes end
    where id = p_register_id returning * into v_register;

  insert into audit_logs (business_id, user_id, user_name_snapshot, role_snapshot, action, details)
  select v_register.business_id, u.id, u.name, u.role, 'Cash Register Closed',
    '$' || round(p_actual_cash, 2) || ' actual vs ' || '$' || round(v_expected, 2) || ' expected'
  from users u where u.id = auth.uid();

  return v_register;
end;
$function$;
