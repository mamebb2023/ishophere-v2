-- ============================================================
-- Tofik Store — WhatsApp phone verification for new sign-ups
-- Run after 0017_brown_brand_colors.sql.
--
-- Codes are hashed by the send-whatsapp-otp Edge Function with a server-side
-- pepper. Neither anon nor authenticated roles may read this table; only the
-- service role used by the Edge Functions touches it.
-- ============================================================

alter table public.profiles
  add column if not exists phone_verified_at timestamptz;

comment on column public.profiles.phone_verified_at is
  'When the customer confirmed ownership of profiles.phone over WhatsApp.';

-- Only new sign-ups are asked to verify. Grandfather phones that were already
-- on file so existing customers are not prompted or blocked.
update public.profiles
set phone_verified_at = now()
where phone is not null
  and phone_verified_at is null;

-- A customer may change their phone from the account page. The new number is
-- not the one that was confirmed, so clear the timestamp until it is verified.
create or replace function public.reset_phone_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.phone is distinct from old.phone then
    new.phone_verified_at := null;
  end if;
  return new;
end;
$$;

revoke all on function public.reset_phone_verification() from public;

drop trigger if exists profiles_reset_phone_verification on public.profiles;
create trigger profiles_reset_phone_verification
  before update of phone on public.profiles
  for each row execute function public.reset_phone_verification();

create table if not exists public.phone_verification_codes (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  purpose text not null default 'signup',
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint phone_verification_codes_phone_format check (
    phone ~ '^\+[1-9][0-9]{6,14}$'
  ),
  constraint phone_verification_codes_purpose check (
    purpose in ('signup')
  ),
  constraint phone_verification_codes_attempts check (attempts >= 0)
);

comment on table public.phone_verification_codes is
  'Hashed one-time codes sent over WhatsApp. Service-role only.';
comment on column public.phone_verification_codes.code_hash is
  'HMAC-SHA-256 of the phone number and code; the code itself is never stored.';

create index if not exists phone_verification_codes_lookup_idx
  on public.phone_verification_codes (phone, purpose, created_at desc);

alter table public.phone_verification_codes enable row level security;

revoke all on public.phone_verification_codes from anon, authenticated;
grant all on public.phone_verification_codes to service_role;
