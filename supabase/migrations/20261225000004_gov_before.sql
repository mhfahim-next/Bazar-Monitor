-- The official prices of about a week before the newest ones, for the arrows on the price list.
-- Two days, because one of them can be half filled in. The website works without this function: it then compares with the day before.
create function public.gov_before(p_place text default 'all', p_days int default 7) returns table (on_date text, goods jsonb)
language sql stable security definer set search_path = ''
as $$
  with newest as (
    select max(g.on_date) as day from public.gov_days g
    where g.place = p_place and g.goods <> '[]' and g.on_date > public.bd_today() - 8
  )
  select to_char(g.on_date, 'YYYY-MM-DD'), g.goods from public.gov_days g, newest n
  where g.place = p_place and g.goods <> '[]'
    and g.on_date <= n.day - greatest(p_days, 1) and g.on_date > n.day - greatest(p_days, 1) - 8
  order by g.on_date desc limit 2
$$;

revoke execute on function public.gov_before(text, int) from public, anon, authenticated;
grant execute on function public.gov_before(text, int) to anon, authenticated;
