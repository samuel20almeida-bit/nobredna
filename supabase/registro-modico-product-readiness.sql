-- Registro Módico prices by packed weight, not package dimensions.
-- Alternative shipping providers still require dimensions at application level.
alter table public.store_products
 drop constraint complete_active_product,
 add constraint complete_active_product check (status <> 'active' or (
   price_cents is not null and length(trim(description)) > 0 and cover_url is not null
   and weight_g is not null
 ));
