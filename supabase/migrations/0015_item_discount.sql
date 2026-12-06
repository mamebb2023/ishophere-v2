-- ============================================================
-- Tofik Store — display discount percentage for items
-- Run after 0014_i18n.sql.
--
-- The customer always pays items.price_cents. discount_percent is used
-- only to derive the crossed-out "original" price shown in the shop:
--   compare-at = round(price_cents * (100 + discount_percent) / 100)
-- For example, a 100.00 item with 10 shows 110.00 crossed out.
-- Set it to 0 to hide the crossed-out price for an item.
-- ============================================================

alter table public.items
  add column if not exists discount_percent integer not null default 10
  check (discount_percent between 0 and 100);

comment on column public.items.discount_percent is
  'Storefront-only percentage used to derive the crossed-out original price. 10 shows a 100.00 item as 110.00. The charged price remains price_cents.';
