-- Active catalog identities are unique within each company.
-- Existing inactive historical duplicates are preserved.
BEGIN;
CREATE UNIQUE INDEX products_active_name_unique
 ON public.products (business_id, lower(btrim(name)))
 WHERE active IS NOT FALSE AND nullif(btrim(name), '') IS NOT NULL;
CREATE UNIQUE INDEX products_active_sku_unique
 ON public.products (business_id, lower(btrim(sku)))
 WHERE active IS NOT FALSE AND nullif(btrim(sku), '') IS NOT NULL;
COMMIT;
