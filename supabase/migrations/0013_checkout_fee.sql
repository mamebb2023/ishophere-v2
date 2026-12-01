-- Flat checkout fee added to every order. Keep in sync with
-- CHECKOUT_FEE_CENTS in src/lib/checkout-fee.ts.
alter table public.orders
  add column if not exists fee_cents integer not null default 0
    check (fee_cents >= 0);

-- Replace the 3-argument version so clients that have not been updated yet
-- keep their old totals (the fee is opt-in until they ship the new checkout).
drop function if exists public.place_order(text, text, text);

create or replace function public.place_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text default null,
  p_apply_checkout_fee boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_order_id uuid;
  v_subtotal integer := 0;
  v_fee_cents integer := 0;
  r record;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if p_customer_name is null
     or btrim(p_customer_name) = ''
     or char_length(p_customer_name) > 120
     or p_customer_phone is null
     or btrim(p_customer_phone) = ''
     or char_length(p_customer_phone) > 32
     or (p_customer_address is not null and char_length(p_customer_address) > 500)
  then
    raise exception 'Invalid customer details';
  end if;

  -- Lock cart rows and item rows in a deterministic order to avoid deadlocks.
  for r in
    select ci.item_id, ci.quantity, i.name, i.price_cents, i.stock
    from public.cart_items ci
    join public.items i on i.id = ci.item_id
    where ci.user_id = v_uid
    order by ci.item_id
    for update of ci, i
  loop
    if r.stock < r.quantity then
      raise exception 'Insufficient stock for "%"', r.name;
    end if;
    v_subtotal := v_subtotal + r.quantity * r.price_cents;
  end loop;

  if v_subtotal = 0 then
    raise exception 'Cart is empty';
  end if;

  if p_apply_checkout_fee then
    v_fee_cents := 2500;
  end if;

  insert into public.orders (
    user_id,
    customer_name,
    customer_phone,
    customer_address,
    fee_cents,
    total_cents
  )
  values (
    v_uid,
    btrim(p_customer_name),
    btrim(p_customer_phone),
    nullif(btrim(p_customer_address), ''),
    v_fee_cents,
    v_subtotal + v_fee_cents
  )
  returning id into v_order_id;

  insert into public.order_items (order_id, item_id, quantity, unit_price_cents)
  select v_order_id, ci.item_id, ci.quantity, i.price_cents
  from public.cart_items ci
  join public.items i on i.id = ci.item_id
  where ci.user_id = v_uid;

  update public.items i
  set stock = i.stock - ci.quantity
  from public.cart_items ci
  where ci.user_id = v_uid and i.id = ci.item_id;

  delete from public.cart_items where user_id = v_uid;

  return v_order_id;
end;
$$;

revoke all on function public.place_order(text, text, text, boolean) from public;
grant execute on function public.place_order(text, text, text, boolean) to authenticated;
