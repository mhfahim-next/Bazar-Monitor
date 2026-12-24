-- বাজার মনিটর: tables, access rules and the functions the web (and later the app) calls.
-- Clients never touch the tables directly. Everything goes through the functions below,
-- so user ids are never exposed and every price passes the same checks.

create table public.districts (
  id text primary key,
  name_bn text not null,
  name_en text not null,
  division_bn text not null,
  sort int not null
);

create table public.categories (
  id text primary key,
  name_bn text not null,
  sort int not null
);

create table public.products (
  id text primary key,
  name_bn text not null,
  name_en text not null,
  category_id text not null references public.categories (id),
  unit_bn text not null,
  -- Prices per unit outside this range are treated as typing mistakes and refused.
  min_price numeric(10, 2) not null check (min_price > 0),
  max_price numeric(10, 2) not null,
  sort int not null,
  active boolean not null default true,
  check (max_price > min_price)
);

create table public.price_reports (
  id bigint generated always as identity primary key,
  product_id text not null references public.products (id),
  district_id text not null references public.districts (id),
  user_id uuid references auth.users (id) on delete set null,
  market_name text check (char_length(market_name) <= 60),
  quantity numeric(10, 3) not null check (quantity > 0),
  total_price numeric(10, 2) not null check (total_price > 0),
  unit_price numeric(10, 2) generated always as (round(total_price / quantity, 2)) stored,
  bought_on date not null,
  -- Moderators can hide a bad report without losing it.
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index price_reports_product_idx
  on public.price_reports (product_id, bought_on desc, district_id) include (unit_price) where not hidden;
create index price_reports_district_idx
  on public.price_reports (district_id, bought_on desc, product_id) include (unit_price) where not hidden;
create index price_reports_day_idx
  on public.price_reports (bought_on desc) where not hidden;
create index price_reports_user_idx
  on public.price_reports (user_id, created_at desc);

-- RLS on with no policies: the API roles get nothing except through the functions.
alter table public.districts enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.price_reports enable row level security;
revoke all on public.districts, public.categories, public.products, public.price_reports
  from anon, authenticated;

create function public.bd_today() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Dhaka')::date $$;

-- ---------- public reads ----------

create function public.list_districts()
returns table (id text, name_bn text, name_en text, division_bn text)
language sql stable security definer set search_path = ''
as $$ select d.id, d.name_bn, d.name_en, d.division_bn from public.districts d order by d.sort $$;

create function public.list_products()
returns table (id text, name_bn text, name_en text, unit_bn text, category_id text, category_bn text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.name_bn, p.name_en, p.unit_bn, c.id, c.name_bn
  from public.products p join public.categories c on c.id = p.category_id
  where p.active order by c.sort, p.sort
$$;

-- Middle price per product for the last p_days, next to the p_days before that.
-- low/high are the 10th and 90th percentile, so one odd entry does not stretch the range.
-- last_price/last_on is the newest day with any price in the past 90 days, for quiet weeks.
create function public.price_overview(p_district text default null, p_days int default 7)
returns table (product_id text, median float8, low float8, high float8, reports int, prev_median float8,
               last_price float8, last_on text)
language sql stable security definer set search_path = ''
as $$
  with span as (
    select public.bd_today() as today, least(greatest(p_days, 1), 365) as n
  ), r as (
    select pr.product_id, pr.unit_price::float8 as price, pr.bought_on,
           pr.bought_on > s.today - s.n as is_now,
           pr.bought_on > s.today - 2 * s.n and pr.bought_on <= s.today - s.n as is_prev,
           max(pr.bought_on) over (partition by pr.product_id) as last_on
    from public.price_reports pr cross join span s
    where not pr.hidden
      and pr.bought_on > s.today - greatest(2 * s.n, 90)
      and (p_district is null or pr.district_id = p_district)
  )
  select r.product_id,
         percentile_cont(0.5) within group (order by r.price) filter (where r.is_now),
         percentile_cont(0.1) within group (order by r.price) filter (where r.is_now),
         percentile_cont(0.9) within group (order by r.price) filter (where r.is_now),
         (count(*) filter (where r.is_now))::int,
         percentile_cont(0.5) within group (order by r.price) filter (where r.is_prev),
         percentile_cont(0.5) within group (order by r.price) filter (where r.bought_on = r.last_on),
         to_char(max(r.last_on), 'YYYY-MM-DD')
  from r group by r.product_id
$$;

create function public.district_prices(p_product text, p_days int default 7)
returns table (district_id text, median float8, low float8, high float8, reports int)
language sql stable security definer set search_path = ''
as $$
  select pr.district_id,
         percentile_cont(0.5) within group (order by pr.unit_price::float8),
         percentile_cont(0.1) within group (order by pr.unit_price::float8),
         percentile_cont(0.9) within group (order by pr.unit_price::float8),
         count(*)::int
  from public.price_reports pr
  where not pr.hidden and pr.product_id = p_product
    and pr.bought_on > public.bd_today() - least(greatest(p_days, 1), 365)
  group by pr.district_id order by 2
$$;

create function public.price_history(p_product text, p_district text default null, p_days int default 30)
returns table (day text, median float8, low float8, high float8, reports int)
language sql stable security definer set search_path = ''
as $$
  select to_char(pr.bought_on, 'YYYY-MM-DD'),
         percentile_cont(0.5) within group (order by pr.unit_price::float8),
         percentile_cont(0.1) within group (order by pr.unit_price::float8),
         percentile_cont(0.9) within group (order by pr.unit_price::float8),
         count(*)::int
  from public.price_reports pr
  where not pr.hidden and pr.product_id = p_product
    and (p_district is null or pr.district_id = p_district)
    and pr.bought_on > public.bd_today() - least(greatest(p_days, 1), 365)
  group by pr.bought_on order by pr.bought_on
$$;

create function public.recent_reports(p_product text default null, p_district text default null, p_limit int default 10)
returns table (id bigint, product_id text, district_id text, market_name text, unit_price float8, bought_on text)
language sql stable security definer set search_path = ''
as $$
  select pr.id, pr.product_id, pr.district_id, pr.market_name, pr.unit_price::float8,
         to_char(pr.bought_on, 'YYYY-MM-DD')
  from public.price_reports pr
  where not pr.hidden
    and (p_product is null or pr.product_id = p_product)
    and (p_district is null or pr.district_id = p_district)
  order by pr.bought_on desc, pr.id desc
  limit least(greatest(p_limit, 1), 50)
$$;

-- ---------- signed-in (including anonymous sign-in) ----------

create function public.submit_price(
  p_product text, p_district text, p_quantity numeric, p_total numeric,
  p_bought_on date default null, p_market text default null
) returns bigint
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_day date := coalesce(p_bought_on, public.bd_today());
  v_market text := nullif(btrim(regexp_replace(p_market, '\s+', ' ', 'g')), '');
  v_product public.products;
  v_id bigint;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  select * into v_product from public.products where id = p_product and active;
  if not found then raise exception 'UNKNOWN_PRODUCT'; end if;
  if not exists (select 1 from public.districts where id = p_district) then
    raise exception 'UNKNOWN_DISTRICT';
  end if;
  if p_quantity is null or p_total is null
     or not (p_quantity >= 0.05 and p_quantity <= 1000)
     or not (p_total > 0 and p_total <= 1000000) then
    raise exception 'BAD_NUMBER';
  end if;
  if not (p_total / p_quantity between v_product.min_price and v_product.max_price) then
    raise exception 'PRICE_OUT_OF_RANGE';
  end if;
  if v_day > public.bd_today() or v_day < public.bd_today() - 30 then
    raise exception 'BAD_DATE';
  end if;
  -- The market name is shown publicly: no links, no phone numbers.
  if char_length(v_market) > 60 or v_market ~* '[0-9০-৯][0-9০-৯ -]{4,}|https?:|www\.' then
    raise exception 'BAD_MARKET';
  end if;

  -- One submission at a time per person, so the limits below cannot be raced.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if (select count(*) from public.price_reports
      where user_id = v_user and created_at > now() - interval '1 day') >= 60 then
    raise exception 'DAILY_LIMIT';
  end if;
  if (select count(*) from public.price_reports
      where user_id = v_user and product_id = p_product and bought_on = v_day) >= 3 then
    raise exception 'PRODUCT_LIMIT';
  end if;

  insert into public.price_reports
    (product_id, district_id, user_id, market_name, quantity, total_price, bought_on)
  values (p_product, p_district, v_user, v_market, p_quantity, p_total, v_day)
  returning id into v_id;
  return v_id;
end $$;

create function public.my_reports(p_limit int default 100)
returns table (id bigint, product_id text, district_id text, market_name text, quantity float8,
               total_price float8, unit_price float8, bought_on text)
language sql stable security definer set search_path = ''
as $$
  select pr.id, pr.product_id, pr.district_id, pr.market_name, pr.quantity::float8,
         pr.total_price::float8, pr.unit_price::float8, to_char(pr.bought_on, 'YYYY-MM-DD')
  from public.price_reports pr
  where pr.user_id = auth.uid()
  order by pr.bought_on desc, pr.id desc
  limit least(greatest(p_limit, 1), 200)
$$;

create function public.delete_my_report(p_id bigint) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from public.price_reports where id = p_id and user_id = auth.uid();
  return found;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.bd_today(), public.list_districts(), public.list_products(),
  public.price_overview(text, int), public.district_prices(text, int),
  public.price_history(text, text, int), public.recent_reports(text, text, int)
  to anon, authenticated;
grant execute on function
  public.submit_price(text, text, numeric, numeric, date, text),
  public.my_reports(int), public.delete_my_report(bigint)
  to authenticated;
