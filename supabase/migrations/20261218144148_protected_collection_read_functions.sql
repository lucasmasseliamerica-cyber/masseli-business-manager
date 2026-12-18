-- Accepted TEST read contracts; retain table and RLS restrictions.
BEGIN;
DO $preflight$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname IN ('fn_read_employees_secure','fn_read_inventory_stock_secure','fn_read_inventory_transactions_secure','fn_read_purchase_order_items_secure','fn_read_sale_items_secure','fn_read_waste_transactions_secure')) THEN RAISE EXCEPTION 'Protected read functions already exist; reconcile deployment first'; END IF;
END $preflight$;
CREATE OR REPLACE FUNCTION public.fn_read_employees_secure()
 RETURNS SETOF employees
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  WITH actor AS (
    SELECT u.business_id, u.employee_id, u.role,
           public.user_can('manageUsers') AS can_manage_users,
           public.user_can('viewFinancials') AS can_view_financials
    FROM public.users AS u
    JOIN public.businesses AS b ON b.id = u.business_id
    WHERE u.id = auth.uid() AND u.active = true AND b.platform_status = 'ACTIVE'
  )
  SELECT e.id, e.business_id, e.name, e.job_title,
         CASE WHEN a.can_view_financials THEN e.hourly_rate ELSE NULL END AS hourly_rate,
         e.location_id, e.manager_id, e.active, e.notes, e.created_at, e.updated_at
  FROM public.employees AS e
  JOIN actor AS a ON a.business_id = e.business_id
  WHERE a.role = 'OWNER' OR a.can_manage_users OR e.id = a.employee_id
     OR (a.role = 'MANAGER' AND e.manager_id = a.employee_id);
$function$;
REVOKE ALL ON FUNCTION public.fn_read_employees_secure() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_read_employees_secure() TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.fn_read_inventory_stock_secure()
 RETURNS SETOF inventory_stock
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 SELECT s.id,s.inventory_item_id,s.location_id,s.qty,
 CASE WHEN public.user_can('manageRecipesAndCosts') THEN s.avg_cost_per_unit ELSE NULL END AS avg_cost_per_unit,
 CASE WHEN public.user_can('manageRecipesAndCosts') THEN s.last_purchase_cost ELSE NULL END AS last_purchase_cost,
 CASE WHEN public.user_can('manageRecipesAndCosts') THEN s.last_purchase_date ELSE NULL END AS last_purchase_date,
 s.created_at,s.updated_at
 FROM public.inventory_stock s JOIN public.inventory_items i ON i.id=s.inventory_item_id
 WHERE i.business_id=public.current_business_id()
$function$;
REVOKE ALL ON FUNCTION public.fn_read_inventory_stock_secure() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_read_inventory_stock_secure() TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.fn_read_inventory_transactions_secure()
 RETURNS SETOF inventory_transactions
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ SELECT t.id,t.business_id,t.inventory_item_id,t.location_id,t.type,t.qty_change,t.unit,
CASE WHEN public.user_can('manageRecipesAndCosts') THEN t.unit_cost ELSE NULL END,
CASE WHEN public.user_can('manageRecipesAndCosts') THEN t.total_cost ELSE NULL END,
t.sale_id,t.purchase_order_id,t.related_transaction_id,
CASE WHEN public.user_can('manageRecipesAndCosts') THEN t.prev_avg_cost ELSE NULL END,
CASE WHEN public.user_can('manageRecipesAndCosts') THEN t.new_avg_cost ELSE NULL END,
t.note,t.created_by,t.created_at
FROM public.inventory_transactions t WHERE t.business_id=public.current_business_id() $function$;
REVOKE ALL ON FUNCTION public.fn_read_inventory_transactions_secure() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_read_inventory_transactions_secure() TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.fn_read_purchase_order_items_secure()
 RETURNS SETOF purchase_order_items
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ SELECT pi.id,pi.purchase_order_id,pi.inventory_item_id,pi.qty_ordered,pi.unit,
CASE WHEN public.user_can('managePurchases') OR public.user_can('manageRecipesAndCosts') THEN pi.unit_cost ELSE NULL END,
pi.received_qty FROM public.purchase_order_items pi JOIN public.purchase_orders po ON po.id=pi.purchase_order_id WHERE po.business_id=public.current_business_id() $function$;
REVOKE ALL ON FUNCTION public.fn_read_purchase_order_items_secure() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_read_purchase_order_items_secure() TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.fn_read_sale_items_secure()
 RETURNS SETOF sale_items
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ SELECT si.id,si.sale_id,si.product_id,si.product_name_snapshot,si.qty,si.unit_price,
CASE WHEN public.user_can('manageRecipesAndCosts') THEN si.unit_cost_snapshot ELSE NULL END
FROM public.sale_items si JOIN public.sales s ON s.id=si.sale_id WHERE s.business_id=public.current_business_id() $function$;
REVOKE ALL ON FUNCTION public.fn_read_sale_items_secure() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_read_sale_items_secure() TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.fn_read_waste_transactions_secure()
 RETURNS SETOF waste_transactions
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 SELECT w.id,w.business_id,w.inventory_item_id,w.location_id,w.qty,w.unit,w.reason,
 CASE WHEN public.user_can('manageRecipesAndCosts') THEN w.cost ELSE NULL END,
 w.notes,w.inventory_transaction_id,w.created_by,w.created_at
 FROM public.waste_transactions w WHERE w.business_id=public.current_business_id()
$function$;
REVOKE ALL ON FUNCTION public.fn_read_waste_transactions_secure() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_read_waste_transactions_secure() TO authenticated, service_role;
COMMIT;
