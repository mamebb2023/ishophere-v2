-- Items can belong to multiple categories. `items.category_id` is kept as the
-- primary (first selected) category for backwards compatibility and SEO.

create table public.item_categories (
  item_id uuid not null references public.items(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  position integer not null default 0,
  primary key (item_id, category_id)
);

create index item_categories_category_idx on public.item_categories (category_id);

-- Carry over every existing single-category assignment.
insert into public.item_categories (item_id, category_id, position)
select id, category_id, 0
from public.items
where category_id is not null
on conflict (item_id, category_id) do nothing;

-- ============================================================
-- RLS: public read, admin-only writes (mirrors public.items)
-- ============================================================

alter table public.item_categories enable row level security;

create policy item_categories_public_read on public.item_categories
  for select to anon, authenticated using (true);

create policy item_categories_admin_insert on public.item_categories
  for insert to authenticated with check (public.is_admin());

create policy item_categories_admin_update on public.item_categories
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy item_categories_admin_delete on public.item_categories
  for delete to authenticated using (public.is_admin());

-- ============================================================
-- Atomic replacement of an item's category list.
-- SECURITY INVOKER: RLS plus the explicit admin check apply.
-- ============================================================

create or replace function public.replace_item_categories(
  p_item_id uuid,
  p_category_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;

  if p_item_id is null or not exists (
    select 1 from public.items where id = p_item_id
  ) then
    raise exception 'Item not found';
  end if;

  delete from public.item_categories where item_id = p_item_id;

  insert into public.item_categories (item_id, category_id, position)
  select p_item_id, t.category_id, t.pos - 1
  from unnest(coalesce(p_category_ids, '{}'::uuid[])) with ordinality as t(category_id, pos)
  where t.category_id is not null
  on conflict (item_id, category_id) do update
    set position = excluded.position;

  update public.items i
  set category_id = (
    select ic.category_id
    from public.item_categories ic
    where ic.item_id = p_item_id
    order by ic.position, ic.category_id
    limit 1
  )
  where i.id = p_item_id;
end;
$$;

revoke all on function public.replace_item_categories(uuid, uuid[]) from public;
grant execute on function public.replace_item_categories(uuid, uuid[]) to authenticated;
