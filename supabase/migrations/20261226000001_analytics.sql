-- Visits, where each price was sent from, and signs of made-up prices. Only the admin can read any of it.
-- An IP address is never stored: the site turns it into a rough place, and here it is kept only as a scrambled code
-- that says "the same connection as that other one" and nothing else.

do $$ begin
  if to_regclass('public.contact_messages') is null then
    raise exception 'Run 20261225000003_messages.sql first, then this file again.';
  end if;
end $$;

-- ---------- where a request came from ----------
-- The place is a guess from the internet connection. Mobile data in particular often shows up as Dhaka.
create table public.page_views (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  visitor uuid not null,
  path text not null check (char_length(path) <= 120),
  -- The site that linked here, such as facebook.com. Null when the address was typed or opened from an app.
  source text check (char_length(source) <= 80),
  device text not null check (device in ('mobile', 'tablet', 'desktop')),
  browser text not null check (char_length(browser) <= 30),
  os text not null check (char_length(os) <= 30),
  country text check (char_length(country) <= 2),
  region text check (char_length(region) <= 3),
  city text check (char_length(city) <= 80),
  -- The district picked on the site.
  district_id text references public.districts (id)
);
create index page_views_at_idx on public.page_views (at desc);
create index page_views_visitor_idx on public.page_views (visitor, at);

create table public.report_origins (
  report_id bigint primary key references public.price_reports (id) on delete cascade,
  at timestamptz not null default now(),
  visitor uuid,
  network text,
  device text not null check (device in ('mobile', 'tablet', 'desktop')),
  browser text not null check (char_length(browser) <= 30),
  os text not null check (char_length(os) <= 30),
  country text check (char_length(country) <= 2),
  region text check (char_length(region) <= 3),
  city text check (char_length(city) <= 80)
);
create index report_origins_visitor_idx on public.report_origins (visitor);
create index report_origins_network_idx on public.report_origins (network, at);

-- Mixed into every scrambled address, so nobody can work one out by trying them all.
create table public.origin_salt (one boolean primary key default true check (one), salt text not null);
insert into public.origin_salt (salt) values (gen_random_uuid()::text || gen_random_uuid()::text);

-- The ISO 3166-2 letters of the eight divisions, which is what the connection's "region" holds.
create table public.division_regions (region text primary key, division_bn text not null unique);
insert into public.division_regions
select v.region, d.division_bn
from (values ('A', 'barishal'), ('B', 'chattogram'), ('C', 'dhaka'), ('D', 'khulna'),
             ('E', 'rajshahi'), ('F', 'rangpur'), ('G', 'sylhet'), ('H', 'mymensingh')) v (region, district)
join public.districts d on d.id = v.district;

create function public.record_visit(
  p_visitor uuid, p_path text, p_source text, p_device text, p_browser text, p_os text,
  p_country text, p_region text, p_city text, p_district text
) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  -- Anyone can call this, so one visitor and one day can only add so much.
  if (select count(*) from public.page_views where visitor = p_visitor and at > now() - interval '1 day') >= 300
     or (select count(*) from public.page_views where at > now() - interval '1 day') >= 100000 then
    return false;
  end if;
  insert into public.page_views (visitor, path, source, device, browser, os, country, region, city, district_id)
  values (p_visitor, left(p_path, 120), left(nullif(p_source, ''), 80), p_device, left(p_browser, 30), left(p_os, 30),
          left(p_country, 2), left(p_region, 3), left(p_city, 80),
          (select d.id from public.districts d where d.id = p_district));
  -- Now and then, visits older than a year are cleared out.
  if random() < 0.002 then delete from public.page_views where at < now() - interval '400 days'; end if;
  return true;
end $$;

-- Written once, right after a price is sent, by the person who sent it.
create function public.record_origin(
  p_report bigint, p_visitor uuid, p_address text, p_device text, p_browser text, p_os text,
  p_country text, p_region text, p_city text
) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.price_reports
                 where id = p_report and user_id = auth.uid() and created_at > now() - interval '10 minutes') then
    return false;
  end if;
  insert into public.report_origins (report_id, visitor, network, device, browser, os, country, region, city)
  values (p_report, p_visitor,
          (select left(encode(sha256(convert_to(s.salt || p_address, 'UTF8')), 'hex'), 16) from public.origin_salt s),
          p_device, left(p_browser, 30), left(p_os, 30), left(p_country, 2), left(p_region, 3), left(p_city, 80))
  on conflict do nothing;
  return true;
end $$;

-- ---------- signs of a made-up price ----------
-- No sign proves anything. Each adds to a score, and a person decides.
--   abroad 3     sent from outside Bangladesh
--   price 3      more than double, or less than half, the usual price
--   districts 3  the same person bought in three or more districts on one day
--   accounts 3   the same device, or the same connection, used several accounts for this product within a day
--   far 2        the connection is in another division; far_dhaka 1 when it says Dhaka, which mobile data often does
--   burst 2      15 or more prices from one person within ten minutes
--   flags 2      someone pressed "this price is wrong"
--   history 2    an admin removed another price of this person
--   no_origin 1  sent around the site, not through it
create function public.report_signs(p_days int)
returns table (report_id bigint, signs text[], score int, usual float8)
language sql stable security definer set search_path = ''
as $$
  with recent as (
    select pr.* from public.price_reports pr where pr.created_at > now() - make_interval(days => p_days)
  ), usual as (
    select pr.product_id, pr.unit_bn, percentile_cont(0.5) within group (order by pr.unit_price::float8) as price
    from public.price_reports pr
    where not pr.hidden and pr.bought_on > public.bd_today() - 30
    group by pr.product_id, pr.unit_bn having count(*) >= 3
  ), spread as (
    select r.user_id, r.bought_on from recent r where r.user_id is not null
    group by r.user_id, r.bought_on having count(distinct r.district_id) >= 3
  ), paced as (
    select r.id, count(*) over (partition by r.user_id order by r.created_at
                                range between interval '10 minutes' preceding and interval '10 minutes' following) as n
    from recent r where r.user_id is not null
  ), sent as (
    select r.id, r.product_id, r.user_id, (r.created_at at time zone 'Asia/Dhaka')::date as day, o.visitor, o.network
    from recent r join public.report_origins o on o.report_id = r.id
  ), shared_device as (
    select s.visitor, s.product_id, s.day from sent s where s.visitor is not null
    group by 1, 2, 3 having count(distinct s.user_id) >= 2
  ), shared_network as (
    -- Many phones share one connection on mobile data, so this takes more people than a shared device does.
    select s.network, s.product_id, s.day from sent s where s.network is not null
    group by 1, 2, 3 having count(distinct s.user_id) >= 4
  ), removed as (
    select pr.user_id, count(*) as n from public.price_reports pr
    where pr.hidden and pr.reviewed_at is not null and pr.user_id is not null group by pr.user_id
  ), started as (
    select min(o.at) as at from public.report_origins o
  ), found as (
    select r.id, u.price as usual, array_remove(array[
      case when o.country <> 'BD' then 'abroad' end,
      case when r.unit_price > u.price * 2 or r.unit_price < u.price / 2 then 'price' end,
      case when sp.user_id is not null then 'districts' end,
      case when sd.visitor is not null or sn.network is not null then 'accounts' end,
      case when o.country = 'BD' and dr.division_bn <> d.division_bn
           then case when o.region = 'C' then 'far_dhaka' else 'far' end end,
      case when pc.n >= 15 then 'burst' end,
      case when exists (select 1 from public.report_flags f where f.report_id = r.id) then 'flags' end,
      case when rm.n - (r.hidden and r.reviewed_at is not null)::int > 0 then 'history' end,
      case when o.report_id is null and r.user_id is not null and r.created_at > st.at then 'no_origin' end
    ], null) as signs
    from recent r
    cross join started st
    join public.districts d on d.id = r.district_id
    left join public.report_origins o on o.report_id = r.id
    left join public.division_regions dr on dr.region = o.region
    left join usual u on u.product_id = r.product_id and u.unit_bn = r.unit_bn
    left join spread sp on sp.user_id = r.user_id and sp.bought_on = r.bought_on
    left join paced pc on pc.id = r.id
    left join sent s on s.id = r.id
    left join shared_device sd on sd.visitor = s.visitor and sd.product_id = s.product_id and sd.day = s.day
    left join shared_network sn on sn.network = s.network and sn.product_id = s.product_id and sn.day = s.day
    left join removed rm on rm.user_id = r.user_id
  )
  select f.id, f.signs,
         (select coalesce(sum(case when x in ('abroad', 'price', 'districts', 'accounts') then 3
                                   when x in ('far', 'burst', 'flags', 'history') then 2 else 1 end), 0)::int
          from unnest(f.signs) x),
         f.usual
  from found f
$$;

-- ---------- admin ----------

-- p_kind: suspect (at least two points and not looked at yet) or anything else for all, newest first.
create function public.admin_origins(p_kind text default 'suspect', p_limit int default 100)
returns table (id bigint, product_id text, district_id text, market_name text, unit_bn text, unit_price float8, bought_on text,
               quantity float8, total_price float8, usual float8, hidden boolean, kind_bn text, sent_at timestamptz,
               sender text, sender_reports int, country text, region_bn text, city text,
               device text, browser text, os text, signs text[], score int)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select pr.id, pr.product_id, pr.district_id, pr.market_name, pr.unit_bn, pr.unit_price::float8, to_char(pr.bought_on, 'YYYY-MM-DD'),
         pr.quantity::float8, pr.total_price::float8, g.usual, pr.hidden, k.name_bn, pr.created_at,
         -- A short name for one account, so its prices can be told apart without showing the account itself.
         upper(left(md5(pr.user_id::text), 6)),
         (select count(*)::int from public.price_reports x where x.user_id = pr.user_id),
         o.country, dr.division_bn, o.city,
         o.device, o.browser, o.os, g.signs, g.score
  from public.report_signs(30) g
  join public.price_reports pr on pr.id = g.report_id
  left join public.product_kinds k on k.id = pr.kind_id
  left join public.report_origins o on o.report_id = pr.id
  left join public.division_regions dr on dr.region = o.region and o.country = 'BD'
  where p_kind <> 'suspect' or (g.score >= 2 and pr.reviewed_at is null)
  order by case when p_kind = 'suspect' then g.score else 0 end desc, pr.id desc
  limit least(greatest(p_limit, 1), 200);
end $$;

-- Removes every price of the person who sent this one. Each can still be brought back by itself.
create function public.admin_remove_sender(p_id bigint) returns int
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid;
  v_count int;
begin
  perform public.require_admin();
  select user_id into v_user from public.price_reports where id = p_id;
  if v_user is null then return 0; end if;
  update public.price_reports set hidden = true, reviewed_at = now() where user_id = v_user and not hidden;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- Everything the visitors page shows, for the last p_days days and today.
create function public.admin_traffic(p_days int default 30) returns table (data jsonb)
language plpgsql stable security definer set search_path = ''
as $$
declare
  n int := least(greatest(p_days, 1), 365);
  first date := public.bd_today() - n + 1;
  since timestamptz := first::timestamp at time zone 'Asia/Dhaka';
begin
  perform public.require_admin();
  return query
  with v as materialized (
    select pv.*, (pv.at at time zone 'Asia/Dhaka') as local from public.page_views pv where pv.at >= since
  ), top as (
    select x.kind, x.name, count(distinct v.visitor)::int as visitors, count(*)::int as views,
           row_number() over (partition by x.kind order by count(distinct v.visitor) desc, count(*) desc, x.name) as place
    from v cross join lateral (values
      ('paths', v.path), ('sources', coalesce(v.source, '')), ('devices', v.device), ('browsers', v.browser), ('systems', v.os),
      ('countries', coalesce(v.country, '')), ('chosen', coalesce(v.district_id, '')),
      ('divisions', case when v.country = 'BD' then (select dr.division_bn from public.division_regions dr where dr.region = v.region) end),
      ('cities', case when v.country = 'BD' then v.city end)
    ) x (kind, name)
    where x.name is not null
    group by x.kind, x.name
  )
  select jsonb_build_object(
    'visitors', (select count(distinct v.visitor) from v),
    'views', (select count(*) from v),
    'newcomers', (select count(*) from (select distinct v.visitor from v) x
                  where not exists (select 1 from public.page_views old where old.visitor = x.visitor and old.at < since)),
    'senders', (select count(distinct pr.user_id) from public.price_reports pr where pr.created_at >= since),
    'reports', (select count(*) from public.price_reports pr where pr.created_at >= since),
    'before', (select jsonb_build_object('visitors', count(distinct pv.visitor), 'views', count(*))
               from public.page_views pv where pv.at >= since - make_interval(days => n) and pv.at < since),
    'now', (select count(distinct v.visitor) from v where v.at > now() - interval '5 minutes'),
    'days', (select jsonb_agg(jsonb_build_object('day', to_char(d.day, 'YYYY-MM-DD'), 'visitors', coalesce(c.visitors, 0),
                                                 'views', coalesce(c.views, 0), 'reports', coalesce(p.reports, 0)) order by d.day)
             from (select first + i as day from generate_series(0, n - 1) i) d
             left join (select v.local::date as day, count(distinct v.visitor) as visitors, count(*) as views from v group by 1) c on c.day = d.day
             left join (select (pr.created_at at time zone 'Asia/Dhaka')::date as day, count(*) as reports
                        from public.price_reports pr where pr.created_at >= since group by 1) p on p.day = d.day),
    'hours', (select jsonb_agg(coalesce(c.views, 0) order by h.hour)
              from generate_series(0, 23) h (hour)
              left join (select extract(hour from v.local)::int as hour, count(*) as views from v group by 1) c on c.hour = h.hour),
    'top', (select coalesce(jsonb_object_agg(t.kind, t.rows), '{}') from (
              select top.kind, jsonb_agg(jsonb_build_object('name', top.name, 'visitors', top.visitors, 'views', top.views) order by top.place) as rows
              from top where top.place <= 12 group by top.kind) t)
  );
end $$;

-- What waits for the admin, and today next to yesterday.
create function public.admin_overview() returns table (data jsonb)
language plpgsql stable security definer set search_path = ''
as $$
declare
  today timestamptz := public.bd_today()::timestamp at time zone 'Asia/Dhaka';
begin
  perform public.require_admin();
  return query
  select jsonb_build_object(
    'flagged', (select count(*) from public.price_reports pr where pr.reviewed_at is null
                and exists (select 1 from public.report_flags f where f.report_id = pr.id)),
    'suspect', (select count(*) from public.report_signs(30) g join public.price_reports pr on pr.id = g.report_id
                where g.score >= 2 and pr.reviewed_at is null),
    'messages', (select count(*) from public.contact_messages m where m.closed_at is null),
    'requests', (select count(distinct q.key) from public.product_requests q where q.closed_at is null),
    'today', (select jsonb_build_object('visitors', count(distinct pv.visitor), 'views', count(*)) from public.page_views pv where pv.at >= today)
             || (select jsonb_build_object('reports', count(*), 'senders', count(distinct pr.user_id)) from public.price_reports pr where pr.created_at >= today),
    -- Up to the same time of day, so a morning is not compared with a whole day.
    'yesterday', (select jsonb_build_object('visitors', count(distinct pv.visitor), 'views', count(*)) from public.page_views pv
                  where pv.at >= today - interval '1 day' and pv.at < now() - interval '1 day')
                 || (select jsonb_build_object('reports', count(*), 'senders', count(distinct pr.user_id)) from public.price_reports pr
                     where pr.created_at >= today - interval '1 day' and pr.created_at < now() - interval '1 day')
  );
end $$;

-- ---------- access ----------
alter table public.page_views enable row level security;
alter table public.report_origins enable row level security;
alter table public.origin_salt enable row level security;
alter table public.division_regions enable row level security;
revoke all on public.page_views, public.report_origins, public.origin_salt, public.division_regions from anon, authenticated;

revoke execute on function
  public.record_visit(uuid, text, text, text, text, text, text, text, text, text),
  public.record_origin(bigint, uuid, text, text, text, text, text, text, text),
  public.report_signs(int), public.admin_origins(text, int), public.admin_remove_sender(bigint),
  public.admin_traffic(int), public.admin_overview()
  from public, anon, authenticated;
grant execute on function public.record_visit(uuid, text, text, text, text, text, text, text, text, text) to anon, authenticated;
-- The admin functions can be called by anyone signed in, and refuse everyone who is not in public.admins.
grant execute on function
  public.record_origin(bigint, uuid, text, text, text, text, text, text, text),
  public.admin_origins(text, int), public.admin_remove_sender(bigint), public.admin_traffic(int), public.admin_overview()
  to authenticated;

notify pgrst, 'reload schema';
