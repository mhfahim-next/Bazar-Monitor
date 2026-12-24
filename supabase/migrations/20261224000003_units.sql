-- Some things are sold by the piece in one market and by the kilo in the next.
-- products.unit_bn stays the usual unit; product_units lists the other ways a product is sold.
-- A piece cannot be converted to kilos, so every price keeps its unit and units are never mixed.

create table public.product_units (
  product_id text not null references public.products (id),
  unit_bn text not null,
  min_price numeric(10, 2) not null check (min_price > 0),
  max_price numeric(10, 2) not null,
  primary key (product_id, unit_bn),
  check (max_price > min_price)
);
alter table public.product_units enable row level security;
revoke all on public.product_units from anon, authenticated;

-- "typical" is a rough guess that only sets the accepted range, as in the products list.
insert into public.product_units (product_id, unit_bn, min_price, max_price)
select v.id, v.unit_bn, v.typical / 5.0, v.typical * 5.0
from (values
('fulkopi','কেজি',50),
('badhakopi','কেজি',35),
('lau','কেজি',40),
('lal-shak','কেজি',50),
('palong-shak','কেজি',60),
('lebu','কেজি',100),
('kola','কেজি',80),
('mishti-kumra','পিস',100),
('kacha-pepe','পিস',35),
('shosha','পিস',10),
('rui','পিস',600),
('katla','পিস',800),
('ilish','পিস',1300),
('broiler','পিস',320),
('sonali','পিস',280),
('deshi-murgi','পিস',550),
('peyara','পিস',15),
('apel','পিস',50),
('malta','পিস',45)
) as v (id, unit_bn, typical);

-- Every price so far was given in the product's usual unit.
alter table public.price_reports add column unit_bn text;
update public.price_reports pr set unit_bn = p.unit_bn from public.products p where p.id = pr.product_id;
alter table public.price_reports alter column unit_bn set not null;

drop index public.price_reports_product_idx;
create index price_reports_product_idx
  on public.price_reports (product_id, unit_bn, bought_on desc, district_id) include (unit_price) where not hidden;
drop index public.price_reports_district_idx;
create index price_reports_district_idx
  on public.price_reports (district_id, bought_on desc, product_id) include (unit_bn, unit_price) where not hidden;

-- Replaced rather than overloaded: two versions of one name would be ambiguous to the API.
drop function public.list_products();
drop function public.price_overview(text, int);
drop function public.district_prices(text, int);
drop function public.price_history(text, text, int);
drop function public.recent_reports(text, text, int);
drop function public.submit_price(text, text, numeric, numeric, date, text);
drop function public.my_reports(int);

create function public.list_products()
returns table (id text, name_bn text, name_en text, unit_bn text, category_id text, category_bn text, other_units text[])
language sql stable security definer set search_path = ''
as $$
  select p.id, p.name_bn, p.name_en, p.unit_bn, c.id, c.name_bn,
         array(select u.unit_bn from public.product_units u where u.product_id = p.id order by u.unit_bn)
  from public.products p join public.categories c on c.id = p.category_id
  where p.active order by c.sort, p.sort
$$;

-- One row per product and unit. Otherwise as before.
create function public.price_overview(p_district text default null, p_days int default 7)
returns table (product_id text, unit_bn text, median float8, low float8, high float8, reports int, prev_median float8,
               last_price float8, last_on text)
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
         to_char(max(r.last_on), 'YYYY-MM-DD')
  from r group by r.product_id, r.unit_bn
$$;

-- p_unit null means the product's usual unit, here and in the functions below.
create function public.district_prices(p_product text, p_days int default 7, p_unit text default null)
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
    and pr.unit_bn = coalesce(p_unit, (select p.unit_bn from public.products p where p.id = p_product))
    and pr.bought_on > public.bd_today() - least(greatest(p_days, 1), 365)
  group by pr.district_id order by 2
$$;

create function public.price_history(
  p_product text, p_district text default null, p_days int default 30, p_unit text default null)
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
    and pr.unit_bn = coalesce(p_unit, (select p.unit_bn from public.products p where p.id = p_product))
    and (p_district is null or pr.district_id = p_district)
    and pr.bought_on > public.bd_today() - least(greatest(p_days, 1), 365)
  group by pr.bought_on order by pr.bought_on
$$;

create function public.recent_reports(p_product text default null, p_district text default null, p_limit int default 10)
returns table (id bigint, product_id text, district_id text, market_name text, unit_bn text, unit_price float8, bought_on text)
language sql stable security definer set search_path = ''
as $$
  select pr.id, pr.product_id, pr.district_id, pr.market_name, pr.unit_bn, pr.unit_price::float8,
         to_char(pr.bought_on, 'YYYY-MM-DD')
  from public.price_reports pr
  where not pr.hidden
    and (p_product is null or pr.product_id = p_product)
    and (p_district is null or pr.district_id = p_district)
  order by pr.bought_on desc, pr.id desc
  limit least(greatest(p_limit, 1), 50)
$$;

create function public.submit_price(
  p_product text, p_district text, p_quantity numeric, p_total numeric,
  p_bought_on date default null, p_market text default null, p_unit text default null
) returns bigint
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_day date := coalesce(p_bought_on, public.bd_today());
  v_market text := nullif(btrim(regexp_replace(p_market, '\s+', ' ', 'g')), '');
  v_unit text;
  v_min numeric;
  v_max numeric;
  v_id bigint;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  select unit_bn, min_price, max_price into v_unit, v_min, v_max
  from public.products where id = p_product and active;
  if not found then raise exception 'UNKNOWN_PRODUCT'; end if;
  if p_unit <> v_unit then
    select unit_bn, min_price, max_price into v_unit, v_min, v_max
    from public.product_units where product_id = p_product and unit_bn = p_unit;
    if not found then raise exception 'UNKNOWN_UNIT'; end if;
  end if;
  if not exists (select 1 from public.districts where id = p_district) then
    raise exception 'UNKNOWN_DISTRICT';
  end if;
  if p_quantity is null or p_total is null
     or not (p_quantity >= 0.05 and p_quantity <= 1000)
     or not (p_total > 0 and p_total <= 1000000) then
    raise exception 'BAD_NUMBER';
  end if;
  if not (p_total / p_quantity between v_min and v_max) then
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
    (product_id, unit_bn, district_id, user_id, market_name, quantity, total_price, bought_on)
  values (p_product, v_unit, p_district, v_user, v_market, p_quantity, p_total, v_day)
  returning id into v_id;
  return v_id;
end $$;

create function public.my_reports(p_limit int default 100)
returns table (id bigint, product_id text, district_id text, market_name text, unit_bn text, quantity float8,
               total_price float8, unit_price float8, bought_on text)
language sql stable security definer set search_path = ''
as $$
  select pr.id, pr.product_id, pr.district_id, pr.market_name, pr.unit_bn, pr.quantity::float8,
         pr.total_price::float8, pr.unit_price::float8, to_char(pr.bought_on, 'YYYY-MM-DD')
  from public.price_reports pr
  where pr.user_id = auth.uid()
  order by pr.bought_on desc, pr.id desc
  limit least(greatest(p_limit, 1), 200)
$$;

revoke execute on function
  public.list_products(), public.price_overview(text, int), public.district_prices(text, int, text),
  public.price_history(text, text, int, text), public.recent_reports(text, text, int),
  public.submit_price(text, text, numeric, numeric, date, text, text), public.my_reports(int)
  from public, anon, authenticated;
grant execute on function
  public.list_products(), public.price_overview(text, int), public.district_prices(text, int, text),
  public.price_history(text, text, int, text), public.recent_reports(text, text, int)
  to anon, authenticated;
grant execute on function
  public.submit_price(text, text, numeric, numeric, date, text, text), public.my_reports(int)
  to authenticated;

-- Tell the API about the new functions right away.
notify pgrst, 'reload schema';
