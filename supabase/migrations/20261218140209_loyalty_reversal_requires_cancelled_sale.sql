-- Loyalty reversal follows an actual sale cancellation; preserve existing grants and locks.
BEGIN;
DO $preflight$ BEGIN
 IF md5(pg_get_functiondef('public.fn_reverse_loyalty_for_sale(uuid)'::regprocedure)) <> '344e8f1f7129ebf5fd19d308e50c6fcb' THEN
  RAISE EXCEPTION 'Loyalty reversal function changed since review';
 END IF;
END $preflight$;
CREATE OR REPLACE FUNCTION public.fn_reverse_loyalty_for_sale(p_sale_id uuid)
 RETURNS SETOF loyalty_transactions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_sale sales; v_earn loyalty_transactions; v_redeem loyalty_transactions;
begin
 if not user_can('reverseSales') then raise exception 'permission denied: reverseSales required'; end if;
 select * into v_sale from sales where id=p_sale_id for update;
 if v_sale.id is null or v_sale.business_id is distinct from current_business_id() then raise exception 'sale not found'; end if;
 if v_sale.status is distinct from 'cancelled' then raise exception 'cannot reverse loyalty before sale cancellation'; end if;
 if v_sale.customer_id is null then return; end if;
 perform 1 from public.customers where id=v_sale.customer_id and business_id=v_sale.business_id for update;
 select * into v_earn from loyalty_transactions where sale_id=p_sale_id and type='earn';
 if v_earn.id is not null then
   insert into loyalty_transactions(business_id,customer_id,type,points,reason,sale_id,created_by)
   values(v_sale.business_id,v_sale.customer_id,'reversal',v_earn.points,'Reversal: Order #'||v_sale.order_no||' canceled',p_sale_id,auth.uid())
   on conflict(sale_id,type) where sale_id is not null and type in ('earn','redeem','reversal','restore') do nothing;
 end if;
 select * into v_redeem from loyalty_transactions where sale_id=p_sale_id and type='redeem';
 if v_redeem.id is not null then
   insert into loyalty_transactions(business_id,customer_id,type,points,reason,sale_id,created_by)
   values(v_sale.business_id,v_sale.customer_id,'restore',v_redeem.points,'Restored: Order #'||v_sale.order_no||' canceled',p_sale_id,auth.uid())
   on conflict(sale_id,type) where sale_id is not null and type in ('earn','redeem','reversal','restore') do nothing;
 end if;
 return query select * from loyalty_transactions where sale_id=p_sale_id and type in ('reversal','restore');
end;$function$
;
COMMIT;
