-- ============================================================
-- Tofik Store — switch default brand colors from green to brown
-- Run after 0016_store_details.sql.
-- ============================================================

alter table public.settings
  alter column primary_color set default '#5b3a1e',
  alter column secondary_color set default '#6b4a2f';

update public.settings
set primary_color = '#5b3a1e',
    secondary_color = '#6b4a2f'
where id = 1
  and primary_color = '#1e5b3a'
  and secondary_color = '#2f6b4f';

alter table public.categories
  alter column color set default '#5b3a1e';

update public.categories
set color = '#5b3a1e'
where color = '#1e5b3a';
