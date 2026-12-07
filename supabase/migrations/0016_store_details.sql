-- Store contact details shown on admin order receipts, plus the language
-- used when the owner downloads a single order as a PDF.
alter table public.settings
  add column if not exists shop_phone text
    check (shop_phone is null or char_length(shop_phone) <= 32),
  add column if not exists shop_email text
    check (shop_email is null or char_length(shop_email) <= 120),
  add column if not exists shop_address text
    check (shop_address is null or char_length(shop_address) <= 300),
  add column if not exists receipt_language text not null default 'en'
    check (receipt_language in ('en', 'ar', 'am'));
