-- Shop currency used when formatting prices.
alter table public.settings
  add column if not exists currency text not null default 'SAR'
    check (currency in ('SAR', 'USD', 'EUR'));
