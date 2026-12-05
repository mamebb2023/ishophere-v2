-- ============================================================
-- Tofik Store — customer languages and multilingual catalog content
-- Run after 0013_checkout_fee.sql.
--
-- Adds:
--   1. profiles.language (null until the customer chooses a language)
--   2. Arabic/Amharic product and category fields with English fallback
--   3. Structured notification data so order-status messages can be
--      rendered in the customer's language
-- ============================================================

-- 1. Customer language preference ------------------------------
-- Null means "not chosen yet". The app falls back to English and seeds
-- the account from the device choice on the next sign-in.
alter table public.profiles
  add column if not exists language text
  check (language is null or language in ('en', 'ar', 'am'));

comment on column public.profiles.language is
  'UI language preference: en, ar, or am. Null until the customer chooses.';

-- profiles only grants column-level insert/update so email stays protected.
grant insert (language) on public.profiles to authenticated;
grant update (language) on public.profiles to authenticated;

-- 2. Multilingual catalog content ------------------------------
-- English stays in the existing name/description columns and is the
-- fallback whenever the matching translation is null or blank.
alter table public.categories
  add column if not exists name_ar text,
  add column if not exists name_am text;

alter table public.items
  add column if not exists name_ar text,
  add column if not exists name_am text,
  add column if not exists description_ar text,
  add column if not exists description_am text;

comment on column public.categories.name_ar is
  'Arabic category name. Falls back to name when blank.';
comment on column public.categories.name_am is
  'Amharic category name. Falls back to name when blank.';
comment on column public.items.name_ar is
  'Arabic product name. Falls back to name when blank.';
comment on column public.items.name_am is
  'Amharic product name. Falls back to name when blank.';
comment on column public.items.description_ar is
  'Arabic product description. Falls back to description when blank.';
comment on column public.items.description_am is
  'Amharic product description. Falls back to description when blank.';

-- 3. Localizable notification data -----------------------------
-- Existing rows keep their English title/body as a safe fallback.
alter table public.notifications
  add column if not exists data jsonb;

comment on column public.notifications.data is
  'Structured notification fields used for localized rendering and push.';

-- Store the previous and current order status so the app and the push
-- function can build localized status messages.
create or replace function public.notify_customer_order_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is not null and new.status is distinct from old.status then
    insert into public.notifications (user_id, order_id, type, title, body, data)
    values (
      new.user_id,
      new.id,
      'order_status',
      'Order #' || upper(left(new.id::text, 8)) || ' is ' || new.status,
      'Your order status changed from ' || old.status || ' to ' || new.status || '.',
      jsonb_build_object(
        'previousStatus', old.status,
        'status', new.status
      )
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_customer_order_status() from public;

-- Keep the notification row id in the push payload so the Edge Function
-- can resolve the user's language and structured data.
create or replace function public.dispatch_push_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://vupxaswkpdkhydztxosh.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || coalesce(
        (select value from public.app_config where key = 'send_push_secret'),
        ''
      )
    ),
    body := jsonb_build_object(
      'userId', new.user_id,
      'title', new.title,
      'body', new.body,
      'orderId', new.order_id,
      'type', new.type,
      'data', new.data
    )
  );
  return new;
end;
$$;

revoke all on function public.dispatch_push_notification() from public;
