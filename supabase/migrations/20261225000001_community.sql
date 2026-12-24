-- Wrong-price reports, product requests, the admin page, market comparison and official prices.

-- ---------- admins ----------
-- An admin is an ordinary Supabase account (email and password) whose id is in this table.
-- Only the SQL editor can add one: insert into public.admins select id from auth.users where email = '...';
create table public.admins (user_id uuid primary key references auth.users (id) on delete cascade);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create function public.require_admin() returns void
language plpgsql stable set search_path = ''
as $$ begin if not public.is_admin() then raise exception 'NOT_ADMIN'; end if; end $$;

-- ---------- "this price is wrong" ----------
-- Set once an admin has looked at a price. After that, flags no longer hide it.
alter table public.price_reports add column reviewed_at timestamptz;

create table public.report_flags (
  report_id bigint not null references public.price_reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);
create index report_flags_user_idx on public.report_flags (user_id, created_at desc);

-- Three different people hide a price until an admin decides.
create function public.flag_report(p_id bigint) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_report public.price_reports;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  -- Locked, so two flags arriving together are both counted.
  select * into v_report from public.price_reports where id = p_id and not hidden for update;
  if not found then return true; end if;
  if v_report.user_id = v_user then raise exception 'OWN_REPORT'; end if;
  if (select count(*) from public.report_flags
      where user_id = v_user and created_at > now() - interval '1 day') >= 20 then
    raise exception 'FLAG_LIMIT';
  end if;
  insert into public.report_flags (report_id, user_id) values (p_id, v_user) on conflict do nothing;
  if v_report.reviewed_at is null
     and (select count(*) from public.report_flags where report_id = p_id) >= 3 then
    update public.price_reports set hidden = true where id = p_id;
  end if;
  return true;
end $$;

-- ---------- "this product is not listed" ----------
create table public.product_requests (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 2 and 60),
  -- The same name with other spacing or capitals is one request.
  key text not null generated always as (lower(regexp_replace(name, '\s+', '', 'g'))) stored,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index product_requests_open_idx on public.product_requests (key) where closed_at is null;
create index product_requests_user_idx on public.product_requests (user_id, created_at desc);

create function public.request_product(p_name text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;
  if char_length(v_name) not between 2 and 60
     or v_name ~* '[0-9০-৯][0-9০-৯ -]{4,}|https?:|www\.' then
    raise exception 'BAD_NAME';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if (select count(*) from public.product_requests
      where user_id = v_user and created_at > now() - interval '1 day') >= 5 then
    raise exception 'REQUEST_LIMIT';
  end if;
  insert into public.product_requests (user_id, name) values (v_user, v_name);
  return true;
end $$;

-- ---------- products ----------
-- A product added from the admin page borrows the picture of a similar one.
alter table public.products add column picture text;

drop function public.list_products();
create function public.list_products()
returns table (id text, name_bn text, name_en text, unit_bn text, category_id text, category_bn text,
               other_units text[], picture text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.name_bn, p.name_en, p.unit_bn, c.id, c.name_bn,
         array(select u.unit_bn from public.product_units u where u.product_id = p.id order by u.unit_bn),
         coalesce(p.picture, p.id)
  from public.products p join public.categories c on c.id = p.category_id
  where p.active order by c.sort, p.sort
$$;

-- As before, plus how many prices the earlier period had: a change from a single price means nothing.
drop function public.price_overview(text, int);
create function public.price_overview(p_district text default null, p_days int default 7)
returns table (product_id text, unit_bn text, median float8, low float8, high float8, reports int, prev_median float8,
               last_price float8, last_on text, prev_reports int)
language sql stable security definer set search_path = ''
as $$
  with span as (
    select public.bd_today() as today, least(greatest(p_days, 1), 365) as n
  ), r as (
    select pr.product_id, pr.unit_bn, pr.unit_price::float8 as price, pr.bought_on,
           pr.bought_on > s.today - s.n as is_now,
           pr.bought_on > s.today - 2 * s.n and pr.bought_on <= s.today - s.n as is_prev,
           max(pr.bought_on) over (partition by pr.product_id, pr.unit_bn) as last_on
    from public.price_reports pr cross join span s
    where not pr.hidden
      and pr.bought_on > s.today - greatest(2 * s.n, 90)
      and (p_district is null or pr.district_id = p_district)
  )
  select r.product_id, r.unit_bn,
         percentile_cont(0.5) within group (order by r.price) filter (where r.is_now),
         percentile_cont(0.1) within group (order by r.price) filter (where r.is_now),
         percentile_cont(0.9) within group (order by r.price) filter (where r.is_now),
         (count(*) filter (where r.is_now))::int,
         percentile_cont(0.5) within group (order by r.price) filter (where r.is_prev),
         percentile_cont(0.5) within group (order by r.price) filter (where r.bought_on = r.last_on),
         to_char(max(r.last_on), 'YYYY-MM-DD'),
         (count(*) filter (where r.is_prev))::int
  from r group by r.product_id, r.unit_bn
$$;

-- ---------- markets ----------
-- People type market names by hand, so spacing, capitals and punctuation are ignored when grouping.
create function public.market_key(p_name text) returns text
language sql immutable set search_path = ''
as $$ select lower(regexp_replace(p_name, '[\s.,()''-]+', '', 'g')) $$;

create function public.market_prices(p_product text, p_district text, p_days int default 30, p_unit text default null)
returns table (market_name text, median float8, low float8, high float8, reports int)
language sql stable security definer set search_path = ''
as $$
  select mode() within group (order by pr.market_name),
         percentile_cont(0.5) within group (order by pr.unit_price::float8),
         percentile_cont(0.1) within group (order by pr.unit_price::float8),
         percentile_cont(0.9) within group (order by pr.unit_price::float8),
         count(*)::int
  from public.price_reports pr
  where not pr.hidden and pr.product_id = p_product and pr.district_id = p_district
    and pr.unit_bn = coalesce(p_unit, (select p.unit_bn from public.products p where p.id = p_product))
    and pr.bought_on > public.bd_today() - least(greatest(p_days, 1), 365)
    and pr.market_name is not null and public.market_key(pr.market_name) <> ''
  group by public.market_key(pr.market_name) order by 2 limit 50
$$;

-- Suggested while typing. Only names that two different people have used.
create function public.list_markets(p_district text)
returns table (market_name text)
language sql stable security definer set search_path = ''
as $$
  select mode() within group (order by pr.market_name)
  from public.price_reports pr
  where not pr.hidden and pr.district_id = p_district and pr.market_name is not null
    and pr.bought_on > public.bd_today() - 180
  group by public.market_key(pr.market_name)
  having count(distinct pr.user_id) >= 2
  order by count(*) desc limit 50
$$;

-- ---------- official prices ----------
-- TCB publishes a daily retail list for Dhaka city as a PDF. An admin copies the prices from it.
create table public.official_prices (
  product_id text not null references public.products (id),
  unit_bn text not null,
  on_date date not null,
  low numeric(10, 2) not null check (low > 0),
  high numeric(10, 2) not null,
  primary key (product_id, unit_bn, on_date),
  check (high >= low)
);

create function public.official_latest(p_product text default null)
returns table (product_id text, unit_bn text, low float8, high float8, on_date text)
language sql stable security definer set search_path = ''
as $$
  select distinct on (o.product_id, o.unit_bn)
         o.product_id, o.unit_bn, o.low::float8, o.high::float8, to_char(o.on_date, 'YYYY-MM-DD')
  from public.official_prices o
  where p_product is null or o.product_id = p_product
  order by o.product_id, o.unit_bn, o.on_date desc
$$;

-- ---------- admin page ----------

-- p_kind: flagged (waiting for a decision), odd (far from the usual price), hidden, or anything else for all.
create function public.admin_reports(p_kind text default 'flagged', p_limit int default 50)
returns table (id bigint, product_id text, district_id text, market_name text, unit_bn text, unit_price float8,
               bought_on text, quantity float8, total_price float8, flags int, usual float8, hidden boolean)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  with usual as (
    select pr.product_id, pr.unit_bn, count(*) as n,
           percentile_cont(0.5) within group (order by pr.unit_price::float8) as price
    from public.price_reports pr
    where not pr.hidden and pr.bought_on > public.bd_today() - 30
    group by pr.product_id, pr.unit_bn
  ), r as (
    select pr.*, u.price as usual_price, u.n as usual_n,
           (select count(*) from public.report_flags f where f.report_id = pr.id)::int as flag_count
    from public.price_reports pr
    left join usual u on u.product_id = pr.product_id and u.unit_bn = pr.unit_bn
    where case p_kind
            when 'flagged' then pr.reviewed_at is null
              and exists (select 1 from public.report_flags f where f.report_id = pr.id)
            when 'odd' then not pr.hidden and pr.reviewed_at is null and u.n >= 3
              and pr.bought_on > public.bd_today() - 30
              and (pr.unit_price > u.price * 2 or pr.unit_price < u.price / 2)
            when 'hidden' then pr.hidden
            else true
          end
  )
  select r.id, r.product_id, r.district_id, r.market_name, r.unit_bn, r.unit_price::float8,
         to_char(r.bought_on, 'YYYY-MM-DD'), r.quantity::float8, r.total_price::float8, r.flag_count,
         case when r.usual_n >= 3 then r.usual_price end, r.hidden
  from r order by case when p_kind = 'flagged' then r.flag_count else 0 end desc, r.id desc
  limit least(greatest(p_limit, 1), 200);
end $$;

create function public.admin_review(p_id bigint, p_hide boolean) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.price_reports set hidden = p_hide, reviewed_at = now() where id = p_id;
  return found;
end $$;

create function public.admin_requests()
returns table (key text, name text, people int, last_on text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select q.key, mode() within group (order by q.name), count(distinct q.user_id)::int,
         to_char(max(q.created_at) at time zone 'Asia/Dhaka', 'YYYY-MM-DD')
  from public.product_requests q where q.closed_at is null
  group by q.key order by 3 desc, max(q.created_at) desc limit 200;
end $$;

create function public.admin_close_request(p_key text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.product_requests q set closed_at = now() where q.key = p_key and q.closed_at is null;
  return found;
end $$;

-- One row per product and unit, hidden products too. "typical" is the middle of the accepted range.
create function public.admin_products()
returns table (id text, name_bn text, category_id text, picture text, active boolean, unit_bn text,
               typical float8, min_price float8, max_price float8)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select p.id, p.name_bn, p.category_id, coalesce(p.picture, p.id), p.active, u.unit_bn,
         sqrt(u.min_price * u.max_price)::float8, u.min_price::float8, u.max_price::float8
  from public.products p
  join public.categories c on c.id = p.category_id
  join lateral (
    select p.unit_bn, p.min_price, p.max_price, 0 as n
    union all
    select x.unit_bn, x.min_price, x.max_price, 1 from public.product_units x where x.product_id = p.id
  ) u on true
  order by c.sort, p.sort, u.n, u.unit_bn;
end $$;

-- "typical" is a rough price per unit. A fifth of it to five times it is accepted, as in the first lists.
create function public.admin_add_product(
  p_id text, p_name_bn text, p_name_en text, p_category text, p_unit text, p_typical numeric, p_picture text,
  p_other_unit text default null, p_other_typical numeric default null
) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_picture text;
begin
  perform public.require_admin();
  if p_id is null or p_id !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(p_id) > 40
     or char_length(btrim(coalesce(p_name_bn, ''))) not between 2 and 40
     or char_length(btrim(coalesce(p_name_en, ''))) not between 2 and 40
     or char_length(coalesce(p_unit, '')) not between 1 and 12 then
    raise exception 'BAD_PRODUCT';
  end if;
  if p_typical is null or not (p_typical between 0.1 and 100000)
     or (p_other_unit is not null and (p_other_unit = p_unit or char_length(p_other_unit) not between 1 and 12
         or p_other_typical is null or not (p_other_typical between 0.1 and 100000))) then
    raise exception 'BAD_NUMBER';
  end if;
  if exists (select 1 from public.products where id = p_id or name_bn = btrim(p_name_bn)) then
    raise exception 'PRODUCT_EXISTS';
  end if;
  if not exists (select 1 from public.categories where id = p_category) then raise exception 'BAD_PRODUCT'; end if;
  select coalesce(picture, id) into v_picture from public.products where id = p_picture;
  if v_picture is null then raise exception 'BAD_PRODUCT'; end if;

  insert into public.products (id, name_bn, name_en, category_id, unit_bn, min_price, max_price, sort, picture)
  values (p_id, btrim(p_name_bn), btrim(p_name_en), p_category, p_unit, p_typical / 5, p_typical * 5,
          (select max(sort) + 1 from public.products), v_picture);
  if p_other_unit is not null then
    insert into public.product_units values (p_id, p_other_unit, p_other_typical / 5, p_other_typical * 5);
  end if;
  return true;
end $$;

create function public.admin_set_typical(p_id text, p_unit text, p_typical numeric) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  if p_typical is null or not (p_typical between 0.1 and 100000) then raise exception 'BAD_NUMBER'; end if;
  update public.products set min_price = p_typical / 5, max_price = p_typical * 5 where id = p_id and unit_bn = p_unit;
  if found then return true; end if;
  update public.product_units set min_price = p_typical / 5, max_price = p_typical * 5
  where product_id = p_id and unit_bn = p_unit;
  return found;
end $$;

-- Hidden products keep their prices and can come back.
create function public.admin_set_active(p_id text, p_active boolean) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.products set active = p_active where id = p_id;
  return found;
end $$;

create function public.admin_save_official(p_product text, p_unit text, p_day date, p_low numeric, p_high numeric)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  if not exists (select 1 from public.products where id = p_product and unit_bn = p_unit
                 union all select 1 from public.product_units where product_id = p_product and unit_bn = p_unit) then
    raise exception 'UNKNOWN_UNIT';
  end if;
  if p_low is null or p_high is null or not (p_low > 0 and p_high >= p_low and p_high <= 100000) then
    raise exception 'BAD_NUMBER';
  end if;
  if p_day is null or p_day > public.bd_today() or p_day < public.bd_today() - 365 then raise exception 'BAD_DATE'; end if;
  insert into public.official_prices values (p_product, p_unit, p_day, p_low, p_high)
  on conflict (product_id, unit_bn, on_date) do update set low = excluded.low, high = excluded.high;
  return true;
end $$;

create function public.admin_delete_official(p_product text, p_unit text, p_day date) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  delete from public.official_prices where product_id = p_product and unit_bn = p_unit and on_date = p_day;
  return found;
end $$;

-- ---------- access ----------
alter table public.admins enable row level security;
alter table public.report_flags enable row level security;
alter table public.product_requests enable row level security;
alter table public.official_prices enable row level security;
revoke all on public.admins, public.report_flags, public.product_requests, public.official_prices
  from anon, authenticated;

revoke execute on function
  public.is_admin(), public.require_admin(), public.market_key(text),
  public.flag_report(bigint), public.request_product(text),
  public.list_products(), public.price_overview(text, int),
  public.market_prices(text, text, int, text), public.list_markets(text), public.official_latest(text),
  public.admin_reports(text, int), public.admin_review(bigint, boolean),
  public.admin_requests(), public.admin_close_request(text), public.admin_products(),
  public.admin_add_product(text, text, text, text, text, numeric, text, text, numeric),
  public.admin_set_typical(text, text, numeric), public.admin_set_active(text, boolean),
  public.admin_save_official(text, text, date, numeric, numeric), public.admin_delete_official(text, text, date)
  from public, anon, authenticated;
grant execute on function
  public.list_products(), public.price_overview(text, int),
  public.market_prices(text, text, int, text), public.list_markets(text), public.official_latest(text)
  to anon, authenticated;
-- The admin functions can be called by anyone signed in, and refuse everyone who is not in public.admins.
grant execute on function
  public.is_admin(), public.flag_report(bigint), public.request_product(text),
  public.admin_reports(text, int), public.admin_review(bigint, boolean),
  public.admin_requests(), public.admin_close_request(text), public.admin_products(),
  public.admin_add_product(text, text, text, text, text, numeric, text, text, numeric),
  public.admin_set_typical(text, text, numeric), public.admin_set_active(text, boolean),
  public.admin_save_official(text, text, date, numeric, numeric), public.admin_delete_official(text, text, date)
  to authenticated;

notify pgrst, 'reload schema';
